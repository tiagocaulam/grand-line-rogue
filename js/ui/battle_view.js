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
  iconSvg,
  itemIconHtml,
  attackSpriteSvg
} from './helpers.js';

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

export function renderBattleView(container, run, node, battle, actions) {
  let destroyed = false;
  let timerId = null;
  let speed = actions.getSpeed ? actions.getSpeed() : 1;
  const autoSpecial = true;
  let queuedAction = null;
  let selectedTargetUid = null;
  let awaitingManualSpecialUid = null;
  let bagOpen = false;
  let pendingAllyItemId = null;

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

  function renderCombatantCardHtml(unit) {
    const typeMeta = getTypeMeta(unit.type);
    const fruit = unit.fruitId ? FRUITS[unit.fruitId] : null;
    const isAlly = unit.side === 'ally';

    return `
      <div class="combatant-card ${isAlly ? 'is-ally' : 'is-enemy'}" data-uid="${esc(unit.uid)}">
        <div class="combatant-sprite-col">
          <img
            class="combatant-sprite"
            ${getPortraitAttrs(unit.images?.thumb || unit.images?.full, unit.shortName, unit.type)}
            alt="${esc(unit.shortName)}"
          />
          <span class="type-pill type-pill-xs" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
        </div>
        <div class="combatant-main-col">
          <div class="combatant-header-row">
            <span class="combatant-name">${esc(unit.shortName)}</span>
            <span class="combatant-lvl">Nv.${unit.level}</span>
          </div>

          <div class="combatant-bars">
            <div class="hp-bar-track">
              <div class="hp-bar-fill hp-high" data-role="hp-fill" style="width:100%"></div>
            </div>
            <div class="combatant-hp-text" data-role="hp-text">${unit.hp}/${unit.maxHp}</div>

            <div class="will-bar-track">
              <div class="will-bar-fill" data-role="will-fill" style="width:0%"></div>
            </div>
          </div>

          <div class="combatant-badges-row" data-role="badges">
            ${fruit ? `<span class="status-badge badge-fruit" title="${esc(fruit.name)}">FRUTA</span>` : ''}
          </div>
          <div class="combatant-ready-banner" data-role="ready-banner"></div>
        </div>
      </div>
    `;
  }

  const autoTriggers = Object.entries(battle.consumables || {})
    .filter(([id, qty]) => qty > 0 && CONSUMABLES[id]?.autoBattle)
    .map(([id, qty]) => ({ id, qty, item: CONSUMABLES[id] }));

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
        <div class="battle-panels" style="background-image: linear-gradient(rgba(8,18,32,0.72), rgba(8,18,32,0.84)), url('${esc(island.mapBg)}');">
          <div class="battle-side-panel battle-side-allies">
            <div class="battle-side-heading">SEU BANDO</div>
            <div class="combatants-col" data-role="allies-col">
              ${battle.allies.map(renderCombatantCardHtml).join('')}
            </div>
          </div>

          <div class="battle-side-panel battle-side-enemies">
            <div class="battle-side-heading">INIMIGO</div>
            <div class="combatants-col" data-role="enemies-col">
              ${battle.enemies.map(renderCombatantCardHtml).join('')}
            </div>
          </div>
        </div>

        <div class="battle-vfx-layer" data-role="vfx-layer"></div>
      </div>

      <div class="battle-bag-drawer pixel-panel is-hidden" data-role="bag-drawer"></div>
      <div class="battle-result-slot" data-role="result-slot"></div>
    </div>
  `;

  const stageWrap = container.querySelector('[data-role="stage-wrap"]');
  const vfxLayer = container.querySelector('[data-role="vfx-layer"]');
  const feedLine = container.querySelector('[data-role="feed-line"]');
  const basicAttackBtn = container.querySelector('[data-basic-attack="1"]');
  const bagDrawer = container.querySelector('[data-role="bag-drawer"]');
  const resultSlot = container.querySelector('[data-role="result-slot"]');

  // Cache refs de todos os cards uma unica vez
  container.querySelectorAll('.combatant-card').forEach((cardEl) => {
    const uid = cardEl.dataset.uid;
    cardRefs.set(uid, {
      cardEl,
      spriteEl: cardEl.querySelector('.combatant-sprite'),
      hpFill: cardEl.querySelector('[data-role="hp-fill"]'),
      hpText: cardEl.querySelector('[data-role="hp-text"]'),
      willFill: cardEl.querySelector('[data-role="will-fill"]'),
      badgesEl: cardEl.querySelector('[data-role="badges"]'),
      readyBanner: cardEl.querySelector('[data-role="ready-banner"]')
    });
  });

  function syncBattleCards() {
    const nextUid = battle.status === 'ongoing' ? battle.turnQueue?.[0] : null;
    const allUnits = [...battle.allies, ...battle.enemies];

    for (const u of allUnits) {
      const ref = cardRefs.get(u.uid);
      if (!ref) continue;
      const maxHp = Math.max(1, u.maxHp);
      const hpRatio = Math.max(0, Math.min(1, u.hp / maxHp));
      const hpPct = Math.round(hpRatio * 100);
      const willPct = Math.max(0, Math.min(100, Math.round(u.will || 0)));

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
      ref.readyBanner.textContent = isReadyManual ? 'Especial Pronto! Clique para usar' : '';

      // Badges de status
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

  function getCardCenter(uid) {
    const ref = cardRefs.get(uid);
    if (!ref || !stageWrap) return null;
    const stageRect = stageWrap.getBoundingClientRect();
    const cardRect = ref.cardEl.getBoundingClientRect();
    return {
      x: cardRect.left - stageRect.left + cardRect.width * 0.5,
      y: cardRect.top - stageRect.top + cardRect.height * 0.45
    };
  }

  function spawnFloatingText(uid, text, kind = 'damage', offsetY = 0) {
    const center = getCardCenter(uid);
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

  function spawnProjectile(fromUid, toUid, dmgKind, actorType = 'STR', actorRole = '') {
    const from = getCardCenter(fromUid);
    const to = getCardCenter(toUid);
    if (!from || !to || !vfxLayer) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const flipX = dx < 0 ? -1 : 1;
    const proj = document.createElement('div');
    proj.className = `vfx-projectile vfx-sprite-projectile vfx-kind-${dmgKind || 'impact'}`;
    proj.innerHTML = attackSpriteSvg(dmgKind, actorType, actorRole, 30);
    proj.style.left = `${from.x}px`;
    proj.style.top = `${from.y}px`;
    vfxLayer.appendChild(proj);

    const travelMs = Math.max(160, Math.min(360, SPEED_DELAYS[speed] * 0.48));

    if (typeof proj.animate === 'function') {
      const anim = proj.animate(
        [
          { transform: `translate(-50%, -50%) scaleX(${flipX}) scale(0.8)`, opacity: 0.95 },
          { transform: `translate(${dx}px, ${dy}px) translate(-50%, -50%) scaleX(${flipX}) scale(1.22)`, opacity: 1 }
        ],
        { duration: travelMs, easing: 'ease-out', fill: 'forwards' }
      );
      anim.onfinish = () => proj.remove();
    } else {
      setTimeout(() => proj.remove(), travelMs);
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
        spawnFloatingText(hit.targetUid, `+${hit.healAmount} HP`, 'heal', -8);
        return;
      }
      if (hit.logiaImmune) {
        spawnFloatingText(hit.targetUid, 'INTANGÍVEL LOGIA!', 'tag', -6);
        return;
      }
      if (hit.dodged) {
        spawnFloatingText(hit.targetUid, 'ESQUIVA!', 'tag', -6);
        return;
      }

      const dmgText = hit.crit ? `-${hit.damage} CRIT!` : `-${hit.damage}`;
      spawnFloatingText(hit.targetUid, dmgText, hit.crit ? 'crit' : 'damage', -4);

      if (hit.tags && hit.tags.length > 0) {
        spawnFloatingText(hit.targetUid, hit.tags[0], 'tag', -24);
      } else if (actorType) {
        const targetUnit = [...battle.allies, ...battle.enemies].find((u) => u.uid === hit.targetUid);
        if (targetUnit) {
          const mult = getTypeMultiplier(actorType, targetUnit.type);
          if (mult > 1.05) {
            spawnFloatingText(hit.targetUid, 'SUPER EFETIVO!', 'super', -24);
          }
        }
      }
    }, delayShow);
  }

  function renderBagDrawer() {
    if (!bagOpen) {
      bagDrawer.classList.add('is-hidden');
      bagDrawer.innerHTML = '';
      return;
    }

    const items = Object.entries(battle.consumables || {})
      .filter(([id, qty]) => qty > 0 && CONSUMABLES[id]?.usableInBattle);

    if (pendingAllyItemId) {
      const item = CONSUMABLES[pendingAllyItemId];
      const canRevive = Boolean(item?.effect?.revive);
      const validAllies = battle.allies.filter((a) => canRevive || a.hp > 0);
      bagDrawer.classList.remove('is-hidden');
      bagDrawer.innerHTML = `
        <div class="bag-drawer-head">
          <strong>Usar ${esc(item?.name || pendingAllyItemId)} em quem?</strong>
          <button type="button" class="btn btn-xs btn-secondary" data-cancel-target="1">Voltar</button>
        </div>
        <div class="bag-target-grid">
          ${validAllies.map((a) => `
            <button type="button" class="btn btn-xs ${a.hp <= 0 ? 'btn-danger' : 'btn-gold'}" data-pick-ally="${esc(a.uid)}">
              ${esc(a.shortName)} (${a.hp <= 0 ? 'Desmaiado' : `${a.hp}/${a.maxHp}`})
            </button>
          `).join('')}
        </div>
      `;

      bagDrawer.querySelector('[data-cancel-target]')?.addEventListener('click', () => {
        pendingAllyItemId = null;
        renderBagDrawer();
      });
      bagDrawer.querySelectorAll('[data-pick-ally]').forEach((btn) => {
        btn.addEventListener('click', () => {
          queuedAction = {
            type: 'consumable',
            itemId: pendingAllyItemId,
            targetUid: btn.dataset.pickAlly
          };
          pendingAllyItemId = null;
          bagOpen = false;
          renderBagDrawer();
          feedLine.textContent = `Item ${item.name} preparado para o próximo turno aliado!`;
          if (awaitingManualSpecialUid) {
            runNextStep(queuedAction);
            queuedAction = null;
          }
        });
      });
      return;
    }

    bagDrawer.classList.remove('is-hidden');
    bagDrawer.innerHTML = `
      <div class="bag-drawer-head">
        <strong>Bolsa de Batalha</strong>
        <button type="button" class="btn btn-xs btn-secondary" data-close-bag="1">Fechar</button>
      </div>
      ${items.length > 0
        ? `<div class="battle-bag-grid">
            ${items.map(([id, qty]) => {
              const item = CONSUMABLES[id];
              return `
                <button type="button" class="battle-bag-item" data-use-battle-item="${esc(id)}">
                  <div class="battle-bag-item-top">
                    <span class="battle-bag-item-name">${itemIconHtml('consumable', id, 22)}<strong>${esc(item.name)}</strong></span>
                    <span>x${qty}</span>
                  </div>
                  <span class="battle-bag-item-desc">${esc(item.shortEffect)}</span>
                </button>
              `;
            }).join('')}
          </div>`
        : `<p class="muted-note">Nenhum consumível utilizável em batalha restante.</p>`
      }
    `;

    bagDrawer.querySelector('[data-close-bag]')?.addEventListener('click', () => {
      bagOpen = false;
      renderBagDrawer();
    });

    bagDrawer.querySelectorAll('[data-use-battle-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.useBattleItem;
        const item = CONSUMABLES[itemId];
        if (!item) return;
        playClick();
        if (item.effect?.target === 'ally') {
          pendingAllyItemId = itemId;
          renderBagDrawer();
          return;
        }
        queuedAction = { type: 'consumable', itemId };
        bagOpen = false;
        renderBagDrawer();
        feedLine.textContent = `${item.name} preparado para o próximo turno aliado!`;
        if (awaitingManualSpecialUid) {
          runNextStep(queuedAction);
          queuedAction = null;
        }
      });
    });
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
        ? (run.islandIndex >= ISLAND_LIST.length - 1 ? 'Ver Conquista do East Blue!' : 'Navegar para a Próxima Ilha!')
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
    if (!actionToUse && queuedAction) {
      const nextUid = battle.turnQueue?.[0];
      const nextUnit = battle.allies.find((a) => a.uid === nextUid);
      if (nextUnit && nextUnit.hp > 0) {
        actionToUse = queuedAction;
        queuedAction = null;
      }
    }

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
      const actorRef = cardRefs.get(step.actor.uid);
      if (actorRef && !step.skipped) {
        actorRef.cardEl.classList.remove('is-attacking');
        void actorRef.cardEl.offsetWidth;
        actorRef.cardEl.classList.add('is-attacking');
        setTimeout(() => actorRef.cardEl.classList.remove('is-attacking'), 300);
      }

      // Som e VFX
      if (step.dmgKind === 'heal') {
        playHeal();
      } else if (step.hits.length > 0) {
        const isSpecialMove = step.actor.specialMove && step.moveName === step.actor.specialMove.name;
        if (isSpecialMove) {
          playSpecial();
        } else {
          playHit(step.dmgKind);
        }
      }

      for (const tick of step.statusTicks || []) {
        if (tick.healAmount) {
          spawnFloatingText(tick.uid, `+${tick.healAmount}`, 'heal', -12);
        } else if (tick.damage) {
          spawnFloatingText(tick.uid, `-${tick.damage}`, 'dot', -12);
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

    // Se Auto-Especial OFF e aliado tem will >= 100 (e nao ha item na fila), aguarda clique
    if (!autoSpecial && nextAlly && nextAlly.will >= 100 && !queuedAction) {
      awaitingManualSpecialUid = nextAlly.uid;
      syncBattleCards();
      feedLine.textContent = `${nextAlly.shortName} está com Especial pronto! Clique no card ou use Ataque Básico.`;
      basicAttackBtn.classList.remove('is-hidden');
      return;
    }

    const delay = SPEED_DELAYS[speed] || 860;
    timerId = setTimeout(() => {
      runNextStep(null);
    }, delay);
  }

  // Click nos cards: aliado para disparar especial manual; inimigo para focar alvo
  container.querySelectorAll('.combatant-card').forEach((cardEl) => {
    cardEl.addEventListener('click', () => {
      const uid = cardEl.dataset.uid;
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

  container.querySelector('[data-open-battle-bag="1"]')?.addEventListener('click', () => {
    playClick();
    bagOpen = !bagOpen;
    pendingAllyItemId = null;
    renderBagDrawer();
  });

  // Inicializa UI e exibe disparos automáticos de abertura (Bala de Canhão / Cobertura de Atirador)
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
