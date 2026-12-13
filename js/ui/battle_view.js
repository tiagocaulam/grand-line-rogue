import { ISLAND_LIST } from '../data/islands.js';
import { CONSUMABLES } from '../data/items.js';
import { FRUITS } from '../data/fruits.js';
import { computeCrewSynergies } from '../core/state.js';
import {
  stepBattle,
  finalizeBattleToRun,
  getTypeMultiplier
} from '../sim/battle_engine.js';
import {
  playClick,
  playHit,
  playSpecial,
  playHeal,
  playVictory,
  playDefeat
} from '../audio/sfx.js';
import {
  esc,
  formatBerries,
  getTypeMeta,
  getPortraitAttrs,
  itemIconHtml,
  attackSpriteSvg
} from './helpers.js';
import {
  getUnitBattleSpriteUrl,
  getTrimmedSpriteUrl
} from './sprite_trim.js';

const SPEED_DELAYS = {
  1: 860,
  2: 430,
  4: 200
};

const DMG_COLORS = {
  impact: '#ff4d4d',
  slash: '#48e5ff',
  pierce: '#ffd166',
  fire: '#ff7b29',
  explosive: '#ff8c29',
  electric: '#ffe64d',
  dark: '#b76cff',
  heal: '#4be384'
};

const STATUS_LABELS = {
  burn: 'QUEIM',
  bleed: 'SANG',
  stun: 'ATOR',
  sleep: 'SONO',
  slow: 'LENTO',
  chill: 'FRIO'
};

const ALLY_FRONT_SLOTS = {
  1: [{ x: 35, y: 74 }],
  2: [{ x: 36, y: 67 }, { x: 32, y: 81 }],
  3: [{ x: 35, y: 63 }, { x: 39, y: 74 }, { x: 31, y: 83 }]
};

const ALLY_BACK_SLOTS = {
  1: [{ x: 15, y: 74 }],
  2: [{ x: 17, y: 66 }, { x: 12, y: 80 }]
};

function getHpColorClass(ratio) {
  if (ratio > 0.5) return 'hp-high';
  if (ratio > 0.25) return 'hp-mid';
  return 'hp-low';
}

function getBattleTitle(battle) {
  const lead = battle.enemies.find((e) => e.isBoss) || battle.enemies[0];
  if (!lead) return 'Combate no Mar!';
  if (lead.isBoss) return `${lead.name} quer batalhar!`;
  if (battle.enemies.length > 1) return `${lead.shortName} e bando querem batalhar!`;
  return `${lead.name} quer batalhar!`;
}

function getUnitBattleScale(unit) {
  if (typeof unit?.battleScale === 'number' && unit.battleScale > 0) {
    return unit.battleScale;
  }
  if (unit?.side === 'enemy') {
    if (unit.isBoss) return 1.24;
    if (unit.isElite) return 1.10;
    if (unit.isGeneric) return 0.86;
    return 1.04;
  }
  return 1.0;
}

function shouldFlipUnit(unit) {
  const isAlly = unit.side === 'ally';
  if (unit.battleFacing === 'left') return isAlly;
  if (unit.battleFacing === 'right') return !isAlly;
  return !isAlly;
}

function computeSideSlotPositions(units, side) {
  const coordsByUid = new Map();
  const frontUnits = (units || []).filter((u) => u.row !== 'back');
  const backUnits = (units || []).filter((u) => u.row === 'back');

  // Se houver boss na frente dos inimigos com 3 unidades, centraliza o boss no slot de destaque (indice 1)
  if (side === 'enemy' && frontUnits.length === 3) {
    const bossIdx = frontUnits.findIndex((u) => u.isBoss);
    if (bossIdx !== -1 && bossIdx !== 1) {
      const [boss] = frontUnits.splice(bossIdx, 1);
      frontUnits.splice(1, 0, boss);
    }
  }

  const fCount = Math.min(3, Math.max(1, frontUnits.length));
  const fTable = ALLY_FRONT_SLOTS[fCount] || ALLY_FRONT_SLOTS[3];
  frontUnits.forEach((u, idx) => {
    const base = fTable[idx] || fTable[fTable.length - 1];
    coordsByUid.set(u.uid, {
      x: side === 'enemy' ? 100 - base.x : base.x,
      y: base.y
    });
  });

  const bCount = Math.min(2, Math.max(1, backUnits.length));
  const bTable = ALLY_BACK_SLOTS[bCount] || ALLY_BACK_SLOTS[2];
  backUnits.forEach((u, idx) => {
    const base = bTable[idx] || bTable[bTable.length - 1];
    coordsByUid.set(u.uid, {
      x: side === 'enemy' ? 100 - base.x : base.x,
      y: base.y
    });
  });

  return coordsByUid;
}

export function renderBattleView(container, run, node, battle, actions) {
  let destroyed = false;
  let timerId = null;
  let speed = actions.getSpeed ? actions.getSpeed() : 1;
  const autoSpecial = true;
  let selectedTargetUid = null;
  let awaitingManualSpecialUid = null;

  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const cardRefs = new Map();

  function clearTimer() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function destroy() {
    destroyed = true;
    clearTimer();
  }

  function renderArenaUnitHtml(unit, idx, slot) {
    const typeMeta = getTypeMeta(unit.type);
    const fruit = unit.fruitId ? FRUITS[unit.fruitId] : null;
    const isAlly = unit.side === 'ally';
    const scale = getUnitBattleScale(unit);
    const spriteUrl = getUnitBattleSpriteUrl(unit);
    const flipClass = shouldFlipUnit(unit) ? 'is-flipped' : '';
    const idleDelay = ((idx * 0.31) % 1.8).toFixed(2);
    const zIndex = Math.round(slot.y) + (unit.isBoss ? 2 : 0);

    return `
      <div
        class="arena-unit ${isAlly ? 'is-ally' : 'is-enemy'} ${unit.isBoss ? 'is-boss' : ''} ${unit.row === 'back' ? 'is-backrow' : 'is-frontrow'}"
        data-uid="${esc(unit.uid)}"
        data-side="${isAlly ? 'ally' : 'enemy'}"
        style="left:${slot.x}%;top:${slot.y}%;z-index:${zIndex};--unit-scale:${scale.toFixed(2)};"
      >
        <div class="arena-unit-ring" aria-hidden="true"></div>
        <div class="arena-unit-shadow" aria-hidden="true"></div>
        <div class="arena-unit-body" style="--idle-delay:${idleDelay}s;">
          <img
            class="arena-unit-sprite ${flipClass}"
            ${getPortraitAttrs(spriteUrl, unit.shortName, unit.type)}
            alt="${esc(unit.shortName)}"
          />
        </div>
        <div class="arena-unit-hud">
          <div class="arena-hud-top">
            <span class="type-pill type-pill-xxs" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
            <span class="arena-unit-name">${esc(unit.shortName)}</span>
            <span class="arena-unit-lvl">Nv.${unit.level}</span>
          </div>
          <div class="hp-bar-track arena-hp-track">
            <div class="hp-bar-fill hp-high" data-role="hp-fill" style="width:100%"></div>
          </div>
          <div class="will-bar-track arena-will-track">
            <div class="will-bar-fill" data-role="will-fill" style="width:0%"></div>
          </div>
          <div class="arena-hud-meta">
            <span class="arena-hp-text" data-role="hp-text">${unit.hp}/${unit.maxHp}</span>
            <span class="arena-badges-row" data-role="badges">
              ${fruit ? `<span class="status-badge badge-fruit" title="${esc(fruit.name)}">FRUTA</span>` : ''}
            </span>
          </div>
          <div class="combatant-ready-banner" data-role="ready-banner"></div>
        </div>
      </div>
    `;
  }

  const autoTriggers = Object.entries(battle.consumables || {})
    .filter(([id, qty]) => qty > 0 && CONSUMABLES[id]?.autoBattle)
    .map(([id, qty]) => ({ id, qty, item: CONSUMABLES[id] }));

  const allySlots = computeSideSlotPositions(battle.allies, 'ally');
  const enemySlots = computeSideSlotPositions(battle.enemies, 'enemy');

  const alliesHtml = battle.allies
    .map((u, idx) => renderArenaUnitHtml(u, idx, allySlots.get(u.uid) || { x: 25, y: 75 }))
    .join('');
  const enemiesHtml = battle.enemies
    .map((u, idx) => renderArenaUnitHtml(u, idx + battle.allies.length, enemySlots.get(u.uid) || { x: 75, y: 75 }))
    .join('');

  container.innerHTML = `
    <div class="battle-screen">
      <header class="battle-header">
        <h1 class="pixel-yellow-title battle-title">${esc(getBattleTitle(battle))}</h1>
        <div class="battle-controls-bar">
          <div class="speed-group" role="group" aria-label="Velocidade da batalha">
            <button type="button" class="btn btn-xs ${speed === 1 ? 'btn-gold' : 'btn-secondary'}" data-speed="1">1x</button>
            <button type="button" class="btn btn-xs ${speed === 2 ? 'btn-gold' : 'btn-secondary'}" data-speed="2">2x</button>
            <button type="button" class="btn btn-xs ${speed === 4 ? 'btn-gold' : 'btn-secondary'}" data-speed="4">4x</button>
          </div>
        </div>
      </header>

      ${(autoTriggers.length > 0 || (battle.autoTriggersFired || []).length > 0) ? `
        <div class="battle-auto-items-bar">
          ${(battle.autoTriggersFired || []).map((name) => `<span class="auto-item-pill is-fired">${esc(name)} ativada!</span>`).join('')}
          ${autoTriggers.map(({ id, qty, item }) => `<span class="auto-item-pill" title="${esc(item.shortEffect)}">${itemIconHtml('consumable', id, 16)}<span>${esc(item.name)} x${qty} (Auto)</span></span>`).join('')}
        </div>
      ` : ''}

      <div class="battle-prompt-strip" data-role="prompt-strip">
        <span class="battle-feed-line" data-role="feed-line">Preparando confronto em ${esc(island.name)}...</span>
        <button type="button" class="btn btn-xs btn-secondary is-hidden" data-basic-attack="1">Ataque Básico</button>
      </div>

      <div class="battle-stage-wrap" data-role="stage-wrap">
        <div class="battle-arena-stage" style="background-image: url('${esc(island.arenaBg || island.mapBg)}');">
          <div class="battle-arena-vignette" aria-hidden="true"></div>
          <div class="battle-arena-labels" aria-hidden="true">
            <span class="arena-side-tag is-ally">SEU BANDO</span>
            <span class="arena-side-tag is-enemy">${esc(island.name.toUpperCase())}</span>
          </div>
          <div class="battle-arena-actors" data-role="arena-actors">
            ${alliesHtml}
            ${enemiesHtml}
          </div>
        </div>

        <div class="battle-vfx-layer" data-role="vfx-layer"></div>
      </div>

      <div class="battle-result-slot" data-role="result-slot"></div>
    </div>
  `;

  const stageWrap = container.querySelector('[data-role="stage-wrap"]');
  const vfxLayer = container.querySelector('[data-role="vfx-layer"]');
  const feedLine = container.querySelector('[data-role="feed-line"]');
  const basicAttackBtn = container.querySelector('[data-basic-attack="1"]');
  const resultSlot = container.querySelector('[data-role="result-slot"]');

  container.querySelectorAll('.arena-unit').forEach((unitEl) => {
    const uid = unitEl.dataset.uid;
    cardRefs.set(uid, {
      cardEl: unitEl,
      bodyEl: unitEl.querySelector('.arena-unit-body'),
      spriteEl: unitEl.querySelector('.arena-unit-sprite'),
      hpFill: unitEl.querySelector('[data-role="hp-fill"]'),
      hpText: unitEl.querySelector('[data-role="hp-text"]'),
      willFill: unitEl.querySelector('[data-role="will-fill"]'),
      badgesEl: unitEl.querySelector('[data-role="badges"]'),
      readyBanner: unitEl.querySelector('[data-role="ready-banner"]')
    });
  });

  // Auto-trim assincrono das artes full/transparent para ancorar pes no chao
  for (const unit of [...battle.allies, ...battle.enemies]) {
    const rawUrl = getUnitBattleSpriteUrl(unit);
    if (!rawUrl) continue;
    getTrimmedSpriteUrl(rawUrl).then((trimmedUrl) => {
      if (destroyed || !trimmedUrl || trimmedUrl === rawUrl) return;
      const ref = cardRefs.get(unit.uid);
      if (ref?.spriteEl) {
        ref.spriteEl.src = trimmedUrl;
        ref.spriteEl.classList.add('is-trimmed');
      }
    });
  }

  function syncBattleCards() {
    const nextUid = battle.status === 'ongoing' ? battle.turnQueue?.[0] : null;
    const allUnits = [...battle.allies, ...battle.enemies];
    const currentAllySlots = computeSideSlotPositions(battle.allies, 'ally');
    const currentEnemySlots = computeSideSlotPositions(battle.enemies, 'enemy');

    for (const u of allUnits) {
      const ref = cardRefs.get(u.uid);
      if (!ref) continue;
      const maxHp = Math.max(1, u.maxHp);
      const hpRatio = Math.max(0, Math.min(1, u.hp / maxHp));
      const hpPct = Math.round(hpRatio * 100);
      const willPct = Math.max(0, Math.min(100, Math.round(u.will || 0)));

      // Atualiza posicao caso a retaguarda tenha avancado para a linha de frente
      const slot = (u.side === 'ally' ? currentAllySlots : currentEnemySlots).get(u.uid);
      if (slot) {
        ref.cardEl.style.left = `${slot.x}%`;
        ref.cardEl.style.top = `${slot.y}%`;
        if (!ref.cardEl.classList.contains('is-dashing')) {
          ref.cardEl.style.zIndex = String(Math.round(slot.y) + (u.isBoss ? 2 : 0));
        }
      }
      ref.cardEl.classList.toggle('is-backrow', u.row === 'back');
      ref.cardEl.classList.toggle('is-frontrow', u.row !== 'back');

      ref.hpFill.style.width = `${hpPct}%`;
      ref.hpFill.className = `hp-bar-fill ${getHpColorClass(hpRatio)}`;
      ref.hpText.textContent = u.shield > 0
        ? `${u.hp}/${maxHp} (+${u.shield})`
        : `${u.hp}/${maxHp}`;
      ref.willFill.style.width = `${willPct}%`;

      ref.cardEl.classList.toggle('is-dead', u.hp <= 0);
      ref.cardEl.classList.toggle('is-active-actor', u.uid === nextUid && u.hp > 0);
      ref.cardEl.classList.toggle('is-targeted', u.uid === selectedTargetUid && u.hp > 0);

      const isReadyManual = u.side === 'ally' && u.uid === awaitingManualSpecialUid && u.hp > 0;
      ref.cardEl.classList.toggle('is-special-ready', isReadyManual);
      ref.readyBanner.textContent = isReadyManual ? 'Especial!' : '';

      const badges = [];
      if (u.fruitId) {
        badges.push(`<span class="status-badge badge-fruit">FRUTA</span>`);
      }
      if (u.shield > 0) {
        badges.push(`<span class="status-badge badge-shield">ESCUDO</span>`);
      }
      if (u.tempBuffTurns > 0) {
        badges.push(`<span class="status-badge badge-buff">BUFF</span>`);
      }
      for (const [st, turns] of Object.entries(u.statuses || {})) {
        if (turns > 0) {
          const lbl = STATUS_LABELS[st] || st.toUpperCase();
          badges.push(`<span class="status-badge badge-${esc(st)}">${esc(lbl)}</span>`);
        }
      }
      ref.badgesEl.innerHTML = badges.join('');
    }
  }

  function getUnitVisualCenter(uid) {
    const ref = cardRefs.get(uid);
    if (!ref || !stageWrap) return null;
    const stageRect = stageWrap.getBoundingClientRect();
    const targetEl = ref.spriteEl || ref.bodyEl || ref.cardEl;
    const rect = targetEl.getBoundingClientRect();
    return {
      x: rect.left - stageRect.left + rect.width * 0.5,
      y: rect.top - stageRect.top + rect.height * 0.48
    };
  }

  function spawnFloatingText(uid, text, kind = 'damage', offsetY = 0) {
    const center = getUnitVisualCenter(uid);
    if (!center || !vfxLayer) return;
    const nodeEl = document.createElement('div');
    nodeEl.className = `vfx-float vfx-float-${kind}`;
    nodeEl.textContent = text;
    nodeEl.style.left = `${center.x}px`;
    nodeEl.style.top = `${center.y + offsetY}px`;
    vfxLayer.appendChild(nodeEl);
    setTimeout(() => {
      nodeEl.remove();
    }, 950);
  }

  function spawnImpactBurst(uid, dmgKind) {
    const center = getUnitVisualCenter(uid);
    if (!center || !vfxLayer) return;
    const color = DMG_COLORS[dmgKind] || '#ffffff';
    const burst = document.createElement('div');
    burst.className = 'vfx-impact-burst';
    burst.style.left = `${center.x}px`;
    burst.style.top = `${center.y}px`;
    burst.style.setProperty('--burst-color', color);
    vfxLayer.appendChild(burst);
    setTimeout(() => {
      burst.remove();
    }, 290);
  }

  function spawnProjectile(fromUid, toUid, dmgKind, actorType = 'STR', actorRole = '') {
    const from = getUnitVisualCenter(fromUid);
    const to = getUnitVisualCenter(toUid);
    if (!from || !to || !vfxLayer) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const flipX = dx < 0 ? -1 : 1;
    const proj = document.createElement('div');
    proj.className = `vfx-projectile vfx-sprite-projectile vfx-kind-${dmgKind || 'impact'}`;
    proj.innerHTML = attackSpriteSvg(dmgKind, actorType, actorRole, 32);
    proj.style.left = `${from.x}px`;
    proj.style.top = `${from.y}px`;
    vfxLayer.appendChild(proj);

    const travelMs = Math.max(150, Math.min(340, SPEED_DELAYS[speed] * 0.45));

    if (typeof proj.animate === 'function') {
      const anim = proj.animate(
        [
          { transform: `translate(-50%, -50%) scaleX(${flipX}) scale(0.85)`, opacity: 0.95 },
          { transform: `translate(${dx}px, ${dy}px) translate(-50%, -50%) scaleX(${flipX}) scale(1.25)`, opacity: 1 }
        ],
        { duration: travelMs, easing: 'ease-out', fill: 'forwards' }
      );
      anim.onfinish = () => proj.remove();
    } else {
      setTimeout(() => proj.remove(), travelMs);
    }
  }

  function animateActorAttack(actor, firstHit, dmgKind, isSpecial = false) {
    const actorRef = cardRefs.get(actor.uid);
    if (!actorRef?.bodyEl) return;

    actorRef.cardEl.classList.remove('is-attacking');
    void actorRef.cardEl.offsetWidth;
    actorRef.cardEl.classList.add('is-attacking');
    const dur = Math.max(190, Math.min(340, SPEED_DELAYS[speed] * 0.44));
    setTimeout(() => actorRef.cardEl.classList.remove('is-attacking'), dur + 40);

    const isMelee = dmgKind === 'impact' || dmgKind === 'slash';
    if (
      isMelee &&
      actor.row !== 'back' &&
      firstHit?.targetUid &&
      firstHit.targetUid !== actor.uid &&
      typeof actorRef.bodyEl.animate === 'function'
    ) {
      const from = getUnitVisualCenter(actor.uid);
      const to = getUnitVisualCenter(firstHit.targetUid);
      if (from && to) {
        const dx = (to.x - from.x) * 0.62;
        const dy = (to.y - from.y) * 0.62;
        const prevZ = actorRef.cardEl.style.zIndex;
        actorRef.cardEl.classList.add('is-dashing');
        actorRef.cardEl.style.zIndex = '180';
        const dashAnim = actorRef.bodyEl.animate(
          [
            { transform: 'translate(0, 0) scale(1)' },
            { transform: `translate(${dx}px, ${dy}px) scale(${isSpecial ? 1.12 : 1.06})`, offset: 0.45 },
            { transform: 'translate(0, 0) scale(1)' }
          ],
          { duration: dur, easing: 'ease-in-out' }
        );
        dashAnim.onfinish = () => {
          actorRef.cardEl.classList.remove('is-dashing');
          actorRef.cardEl.style.zIndex = prevZ;
        };
        return;
      }
    }

    if (typeof actorRef.bodyEl.animate === 'function') {
      const lungeX = actor.side === 'ally' ? 20 : -20;
      actorRef.bodyEl.animate(
        [
          { transform: 'translateX(0) scale(1)' },
          { transform: `translateX(${lungeX}px) scale(${isSpecial ? 1.1 : 1.04})`, offset: 0.4 },
          { transform: 'translateX(0) scale(1)' }
        ],
        { duration: dur, easing: 'ease-out' }
      );
    }
  }

  function triggerHitEffects(actorUid, hit, dmgKind, actorType, actorRole = '') {
    const targetRef = cardRefs.get(hit.targetUid);
    if (actorUid && hit.targetUid && actorUid !== hit.targetUid) {
      spawnProjectile(actorUid, hit.targetUid, dmgKind, actorType, actorRole);
    }

    if (targetRef) {
      targetRef.cardEl.classList.remove('is-hit');
      void targetRef.cardEl.offsetWidth;
      targetRef.cardEl.classList.add('is-hit');
      setTimeout(() => targetRef.cardEl.classList.remove('is-hit'), 260);
    }

    const delayShow = actorUid === hit.targetUid ? 20 : 110;
    setTimeout(() => {
      if (destroyed) return;
      if (hit.healAmount > 0) {
        spawnImpactBurst(hit.targetUid, 'heal');
        spawnFloatingText(hit.targetUid, `+${hit.healAmount} HP`, 'heal', -12);
        return;
      }
      if (hit.damage === 0 && hit.tags && hit.tags.length > 0 && !hit.dodged && !hit.logiaImmune) {
        spawnImpactBurst(hit.targetUid, 'heal');
        spawnFloatingText(hit.targetUid, hit.tags[0], 'super', -12);
        return;
      }
      if (hit.logiaImmune) {
        spawnFloatingText(hit.targetUid, 'INTANGÍVEL LOGIA!', 'tag', -10);
        return;
      }
      if (hit.dodged) {
        spawnFloatingText(hit.targetUid, 'ESQUIVA!', 'tag', -10);
        return;
      }

      spawnImpactBurst(hit.targetUid, dmgKind);
      const dmgText = hit.crit ? `-${hit.damage} CRIT!` : `-${hit.damage}`;
      spawnFloatingText(hit.targetUid, dmgText, hit.crit ? 'crit' : 'damage', -8);

      if (hit.tags && hit.tags.length > 0) {
        spawnFloatingText(hit.targetUid, hit.tags[0], 'tag', -28);
      } else if (actorType) {
        const targetUnit = [...battle.allies, ...battle.enemies].find((u) => u.uid === hit.targetUid);
        if (targetUnit) {
          const mult = getTypeMultiplier(actorType, targetUnit.type);
          if (mult > 1.05) {
            spawnFloatingText(hit.targetUid, 'SUPER EFETIVO!', 'super', -28);
          }
        }
      }
    }, delayShow);
  }

  function showBattleOutcome() {
    const result = finalizeBattleToRun(run, battle);
    const isVictory = Boolean(result?.victory);

    if (isVictory) {
      playVictory();
      if (actions.onVictorySync) actions.onVictorySync(node, result);
    } else {
      playDefeat();
      if (actions.onDefeatSync) actions.onDefeatSync(result);
    }

    const levelUpHtml = (result?.levelUps || []).map((ev) => {
      const up = ev.newLevel > ev.oldLevel;
      return `
        <div class="result-xp-row ${up ? 'is-level-up' : ''}">
          <span>${esc(ev.name)}</span>
          <span>+${ev.xpGained} XP</span>
          <span class="result-lvl-tag">${up ? `SUBIU PARA NV. ${ev.newLevel}!` : `Nv. ${ev.newLevel}`}</span>
          ${ev.unlockedMoveName ? `<span class="result-move-tag">Nova técnica: ${esc(ev.unlockedMoveName)}!</span>` : ''}
        </div>
      `;
    }).join('');

    const dropsHtml = (result?.drops || []).length > 0
      ? `<div class="result-drops">
          <strong>Espólios Obtidos:</strong>
          ${result.drops.map((d) => `<span class="drop-pill">${itemIconHtml(d.kind, d.id, 22)}<span>${esc(d.name)}</span></span>`).join('')}
        </div>`
      : '';

    const cookPctVal = Math.round(((result?.cookHealPct ?? computeCrewSynergies(run.crew, run.bench).summary.cookHealPct) || 0.10) * 100);
    const isBoss = node?.type === 'boss';
    const nextBtnLabel = !isVictory
      ? 'Ver Resumo da Viagem'
      : isBoss
        ? (run.islandIndex >= ISLAND_LIST.length - 1 ? 'Ver Conquista da Grand Line!' : 'Navegar para a Próxima Ilha!')
        : 'Voltar ao Mapa';

    resultSlot.innerHTML = `
      <div class="battle-result-panel pixel-panel ${isVictory ? 'is-victory' : 'is-defeat'}">
        <h2 class="result-title">${isVictory ? 'Vitória Pirata!' : 'Derrota no Mar...'}</h2>

        ${isVictory ? `
          <div class="result-rewards-grid">
            <div class="reward-box">
              <span class="reward-label">Berries</span>
              <strong class="reward-val">+${esc(formatBerries(result.berriesGained))}</strong>
            </div>
            <div class="reward-box">
              <span class="reward-label">XP Base</span>
              <strong class="reward-val">+${result.xpGained} XP</strong>
            </div>
            <div class="reward-box reward-box-navy">
              <span class="reward-label">Avaliação da Marinha</span>
              <span class="reward-navy-note">Recompensa ฿ sobe ao conquistar a ilha pela força de cada pirata</span>
            </div>
          </div>

          ${result.cookHealApplied ? `<p class="cook-heal-note">Cozinheiro de Bordo restaurou +${cookPctVal}% de HP da equipe!</p>` : ''}
          ${result.doctorCuredDots ? `<p class="doctor-cure-note">Médico do Bando tratou queimaduras e sangramentos da equipe!</p>` : ''}
          ${dropsHtml}
          <div class="result-xp-list">${levelUpHtml}</div>
        ` : `
          <p class="defeat-summary">Seu bando caiu diante dos inimigos de ${esc(island.name)}. Confira sua pontuação e recompensa alcançada!</p>
        `}

        <div class="result-actions">
          <button type="button" class="btn btn-gold" data-battle-continue="1">${esc(nextBtnLabel)}</button>
        </div>
      </div>
    `;

    resultSlot.querySelector('[data-battle-continue="1"]')?.addEventListener('click', () => {
      playClick();
      destroy();
      actions.onFinish(isVictory, isBoss);
    });
  }

  function runNextStep(explicitOverride = null) {
    if (destroyed || battle.status !== 'ongoing') return;
    awaitingManualSpecialUid = null;
    basicAttackBtn.classList.add('is-hidden');

    let actionToUse = explicitOverride;
    if (!actionToUse && selectedTargetUid) {
      const targetAlive = battle.enemies.some((e) => e.uid === selectedTargetUid && e.hp > 0);
      if (targetAlive) {
        actionToUse = {
          type: autoSpecial ? 'auto' : 'basic',
          autoSpecial,
          targetUid: selectedTargetUid
        };
      } else {
        selectedTargetUid = null;
      }
    } else if (!actionToUse && !autoSpecial) {
      actionToUse = { type: 'basic', autoSpecial: false };
    }

    const step = stepBattle(battle, actionToUse);
    if (step.actor) {
      const isSpecialMove = Boolean(step.actor.specialMove && step.moveName === step.actor.specialMove.name);

      if (step.backlineHold) {
        spawnFloatingText(step.actor.uid, 'SEM ALCANCE', 'tag', -10);
      } else if (!step.skipped) {
        animateActorAttack(step.actor, step.hits?.[0], step.dmgKind, isSpecialMove);
      }

      if (step.dmgKind === 'heal') {
        playHeal();
      } else if (step.hits.length > 0) {
        if (isSpecialMove) {
          playSpecial();
        } else {
          playHit(step.dmgKind);
        }
      }

      for (const tick of step.statusTicks || []) {
        if (tick.healAmount) {
          spawnFloatingText(tick.uid, `+${tick.healAmount}`, 'heal', -14);
        } else if (tick.damage) {
          spawnFloatingText(tick.uid, `-${tick.damage}`, 'dot', -14);
        }
      }

      for (const hit of step.hits || []) {
        triggerHitEffects(step.actor.uid, hit, step.dmgKind, step.actor.type, step.actor.role);
      }

      const lastLog = battle.log[battle.log.length - 1] || `${step.actor.shortName} usou ${step.moveName}!`;
      feedLine.textContent = lastLog;
    }

    syncBattleCards();

    if (step.battleEnded || battle.status !== 'ongoing') {
      setTimeout(() => {
        if (!destroyed) showBattleOutcome();
      }, 420);
      return;
    }

    scheduleNextTurn();
  }

  function scheduleNextTurn() {
    clearTimer();
    if (destroyed || battle.status !== 'ongoing') return;

    const nextUid = battle.turnQueue?.[0];
    const nextAlly = battle.allies.find((a) => a.uid === nextUid && a.hp > 0);

    if (!autoSpecial && nextAlly && nextAlly.will >= 100) {
      awaitingManualSpecialUid = nextAlly.uid;
      syncBattleCards();
      feedLine.textContent = `${nextAlly.shortName} está com Especial pronto! Clique no pirata ou use Ataque Básico.`;
      basicAttackBtn.classList.remove('is-hidden');
      return;
    }

    const delay = SPEED_DELAYS[speed] || 860;
    timerId = setTimeout(() => {
      runNextStep(null);
    }, delay);
  }

  container.querySelectorAll('.arena-unit').forEach((unitEl) => {
    unitEl.addEventListener('click', () => {
      const uid = unitEl.dataset.uid;
      if (awaitingManualSpecialUid && uid === awaitingManualSpecialUid) {
        playClick();
        const target = selectedTargetUid && battle.enemies.some((e) => e.uid === selectedTargetUid && e.hp > 0)
          ? selectedTargetUid
          : undefined;
        runNextStep({ type: 'special', targetUid: target });
        return;
      }
      const enemy = battle.enemies.find((e) => e.uid === uid && e.hp > 0);
      if (enemy && battle.status === 'ongoing') {
        playClick();
        selectedTargetUid = selectedTargetUid === uid ? null : uid;
        syncBattleCards();
      }
    });
  });

  basicAttackBtn.addEventListener('click', () => {
    if (!awaitingManualSpecialUid) return;
    playClick();
    const target = selectedTargetUid && battle.enemies.some((e) => e.uid === selectedTargetUid && e.hp > 0)
      ? selectedTargetUid
      : undefined;
    runNextStep({ type: 'basic', targetUid: target });
  });

  container.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      speed = Number(btn.dataset.speed || 1);
      if (actions.setSpeed) actions.setSpeed(speed);
      container.querySelectorAll('[data-speed]').forEach((b) => {
        const active = Number(b.dataset.speed) === speed;
        b.className = `btn btn-xs ${active ? 'btn-gold' : 'btn-secondary'}`;
      });
    });
  });

  syncBattleCards();
  if (battle.openingHits && battle.openingHits.length > 0) {
    feedLine.textContent = battle.log[0] || `${battle.openingHits[0].moveName}!`;
    battle.openingHits.forEach((openEv, idx) => {
      setTimeout(() => {
        if (destroyed) return;
        const hitList = Array.isArray(openEv.hits) ? openEv.hits : (openEv.hit ? [openEv.hit] : []);
        for (const h of hitList) {
          triggerHitEffects(openEv.actorUid, h, openEv.dmgKind || 'pierce', null);
        }
      }, 160 + idx * 240);
    });
  }

  if (battle.status !== 'ongoing') {
    setTimeout(() => {
      if (!destroyed) showBattleOutcome();
    }, 500);
  } else {
    timerId = setTimeout(() => {
      runNextStep(null);
    }, 620);
  }

  return { destroy };
}
