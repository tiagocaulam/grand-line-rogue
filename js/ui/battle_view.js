import { ISLAND_LIST } from '../data/islands.js';
import { CREW_POOL, ENEMY_POOL } from '../data/characters.js';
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
  roleIconHtml,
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
  poison: 'VEN',
  stun: 'ATOR',
  sleep: 'SONO',
  slow: 'LENTO',
  chill: 'FRIO'
};

const ALLY_FRONT_SLOTS = {
  1: [{ x: 24, y: 76 }],
  2: [{ x: 26, y: 67 }, { x: 21, y: 86 }],
  3: [{ x: 24, y: 61 }, { x: 29, y: 76 }, { x: 19, y: 90 }]
};

const ALLY_BACK_SLOTS = {
  1: [{ x: 9, y: 76 }],
  2: [{ x: 11, y: 65 }, { x: 7, y: 87 }]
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

const CHAR_BATTLE_SCALE = {
  // Small
  chopper: 0.72,
  mansherry: 0.68,
  gaimon: 0.84,
  kaya: 0.92,
  nami: 0.96,
  vivi: 0.96,
  perona_ally: 0.92,
  perona_enemy: 0.92,
  // Tall / Muscular / Admirals
  franky: 1.15,
  brook: 1.14,
  jinbe: 1.18,
  doflamingo: 1.16,
  aokiji_ally: 1.14,
  akainu_ally: 1.14,
  kizaru_ally: 1.14,
  fujitora: 1.16,
  enel_ally: 1.12,
  enel: 1.12,
  crocodile_ally: 1.12,
  crocodile: 1.12,
  katakuri: 1.22,
  oden: 1.16,
  zeff: 1.28,
  arlong_ally: 1.14,
  arlong: 1.14,
  // Giants / Yonko / Huge Warlords
  whitebeard: 1.30,
  kaido_ally: 1.32,
  kaido: 1.32,
  big_mom: 1.30,
  kuma: 1.28,
  moria_ally: 1.26,
  gecko_moria: 1.26,
  oars: 1.38,
  dorry_enemy: 1.36,
  blackbeard: 1.20
};

function clampScale(val) {
  return Math.max(0.64, Math.min(1.42, val));
}

function getUnitBattleScale(unit) {
  if (typeof unit?.battleScale === 'number' && unit.battleScale > 0) {
    return clampScale(unit.battleScale);
  }
  const key = unit?.charId || unit?.id;
  const charScale = key ? CHAR_BATTLE_SCALE[key] : undefined;
  let scale = typeof charScale === 'number' ? charScale : 1.0;

  if (unit?.side === 'enemy') {
    if (unit.isBoss) {
      scale = typeof charScale === 'number' ? Math.max(charScale, 1.18) : 1.24;
    } else if (unit.isElite) {
      scale = typeof charScale === 'number' ? Math.max(charScale, 1.08) : 1.10;
    } else if (unit.isGeneric) {
      scale = typeof charScale === 'number' ? charScale * 0.9 : 0.86;
    } else if (typeof charScale !== 'number') {
      scale = 1.04;
    }
  }
  return clampScale(scale);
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

  function renderArenaUnitHtml(unit, idx, slot, sideOrder = 0) {
    const isAlly = unit.side === 'ally';
    const scale = getUnitBattleScale(unit);
    const spriteUrl = getUnitBattleSpriteUrl(unit);
    const flipClass = shouldFlipUnit(unit) ? 'is-flipped' : '';
    const idleDelay = ((idx * 0.31) % 1.8).toFixed(2);
    const enterDelay = (sideOrder * 120).toFixed(0);
    const zIndex = Math.round(slot.y) + (unit.isBoss ? 2 : 0);

    return `
      <div
        class="arena-unit is-entering ${isAlly ? 'is-ally' : 'is-enemy'} ${unit.isBoss ? 'is-boss' : ''} ${unit.row === 'back' ? 'is-backrow' : 'is-frontrow'}"
        data-uid="${esc(unit.uid)}"
        data-side="${isAlly ? 'ally' : 'enemy'}"
        style="left:${slot.x}%;top:${slot.y}%;z-index:${zIndex};--unit-scale:${scale.toFixed(2)};--enter-delay:${enterDelay}ms;"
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
      </div>
    `;
  }

  function renderBottomHudCardHtml(unit) {
    const typeMeta = getTypeMeta(unit.type);
    const isAlly = unit.side === 'ally';
    const thumbUrl = unit.images?.thumb || getUnitBattleSpriteUrl(unit);
    const hakiTag = unit.hasArmamentHaki && unit.hasObservationHaki
      ? 'HAKI×2'
      : unit.hasArmamentHaki
        ? 'ARM'
        : unit.hasObservationHaki
          ? 'OBS'
          : '';

    return `
      <div
        class="battle-hud-card ${isAlly ? 'is-ally' : 'is-enemy'} ${unit.isBoss ? 'is-boss' : ''}"
        data-hud-uid="${esc(unit.uid)}"
        data-side="${isAlly ? 'ally' : 'enemy'}"
      >
        <div class="battle-hud-portrait-box" style="border-color:${typeMeta.color};">
          <img
            class="battle-hud-portrait"
            ${getPortraitAttrs(thumbUrl, unit.shortName, unit.type)}
            alt="${esc(unit.shortName)}"
          />
          <span class="battle-hud-role-pin" style="background:${typeMeta.bg};border-color:${typeMeta.color};" title="${esc(unit.role || unit.type)}">
            ${roleIconHtml(unit.role, 12, { isBoss: unit.isBoss })}
          </span>
          <span class="battle-hud-ko">KO</span>
        </div>
        <div class="battle-hud-meta">
          <div class="battle-hud-top-row">
            <span class="battle-hud-name">${esc(unit.shortName)}</span>
            <span class="battle-hud-lvl">Nv.${unit.level || 1}</span>
            ${hakiTag ? `<span class="battle-hud-haki">${hakiTag}</span>` : ''}
          </div>
          <div class="battle-hud-hp-row">
            <div class="hp-bar-track battle-hud-hp-track">
              <div class="hp-bar-fill hp-high" data-role="hp-fill" style="width:100%"></div>
              <div class="arena-shield-fill" data-role="shield-fill" style="width:0%"></div>
            </div>
            <span class="battle-hud-hp-val" data-role="hp-text">${unit.hp}/${unit.maxHp}</span>
          </div>
          <div class="will-bar-track battle-hud-will-track">
            <div class="will-bar-fill" data-role="will-fill" style="width:0%"></div>
          </div>
          <div class="battle-hud-badges" data-role="badges"></div>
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
    .map((u, idx) => renderArenaUnitHtml(u, idx, allySlots.get(u.uid) || { x: 18, y: 75 }, idx))
    .join('');
  const enemiesHtml = battle.enemies
    .map((u, idx) => renderArenaUnitHtml(u, idx + battle.allies.length, enemySlots.get(u.uid) || { x: 82, y: 75 }, idx))
    .join('');
  const alliesHudHtml = battle.allies.map((u) => renderBottomHudCardHtml(u)).join('');
  const enemiesHudHtml = battle.enemies.map((u) => renderBottomHudCardHtml(u)).join('');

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
          ${autoTriggers.map(({ id, qty, item }) => `<span class="auto-item-pill" title="${esc(item.shortEffect)}">${itemIconHtml('consumable', id, 16)}<span>${esc(item.name)} x${qty}</span></span>`).join('')}
        </div>
      ` : ''}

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

      <div class="battle-hud-dock pixel-panel" data-role="hud-dock">
        <div class="battle-hud-side is-allies">
          <div class="battle-hud-side-label is-ally">SEU BANDO</div>
          <div class="battle-hud-list">${alliesHudHtml}</div>
        </div>
        <div class="battle-hud-divider" aria-hidden="true"><span>VS</span></div>
        <div class="battle-hud-side is-enemies">
          <div class="battle-hud-side-label is-enemy">INIMIGOS</div>
          <div class="battle-hud-list">${enemiesHudHtml}</div>
        </div>
      </div>

      <div class="battle-prompt-strip battle-prompt-bottom" data-role="prompt-strip">
        <span class="battle-feed-line" data-role="feed-line">Preparando confronto em ${esc(island.name)}...</span>
        <button type="button" class="btn btn-xs btn-secondary is-hidden" data-basic-attack="1">Ataque Básico</button>
      </div>

      <div class="battle-result-slot" data-role="result-slot"></div>
    </div>
  `;

  const stageWrap = container.querySelector('[data-role="stage-wrap"]');
  const vfxLayer = container.querySelector('[data-role="vfx-layer"]');
  const hudDock = container.querySelector('[data-role="hud-dock"]');
  const promptStrip = container.querySelector('[data-role="prompt-strip"]');
  const feedLine = container.querySelector('[data-role="feed-line"]');
  const basicAttackBtn = container.querySelector('[data-basic-attack="1"]');
  const resultSlot = container.querySelector('[data-role="result-slot"]');

  container.querySelectorAll('.arena-unit').forEach((unitEl) => {
    const uid = unitEl.dataset.uid;
    const escapedUid = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(uid) : uid;
    const hudEl = container.querySelector(`.battle-hud-card[data-hud-uid="${escapedUid}"]`);
    const spriteEl = unitEl.querySelector('.arena-unit-sprite');
    cardRefs.set(uid, {
      cardEl: unitEl,
      hudEl,
      bodyEl: unitEl.querySelector('.arena-unit-body'),
      spriteEl,
      hpFill: hudEl?.querySelector('[data-role="hp-fill"]') || null,
      shieldFill: hudEl?.querySelector('[data-role="shield-fill"]') || null,
      willFill: hudEl?.querySelector('[data-role="will-fill"]') || null,
      hpText: hudEl?.querySelector('[data-role="hp-text"]') || null,
      badgesEl: hudEl?.querySelector('[data-role="badges"]') || null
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
      const shieldPct = u.shield > 0 ? Math.min(100, Math.max(4, Math.round((u.shield / maxHp) * 100))) : 0;
      const willPct = Math.max(0, Math.min(100, Math.round(u.will || 0)));

      // Atualiza posicao caso a retaguarda tenha avancado para a linha de frente
      const slot = (u.side === 'ally' ? currentAllySlots : currentEnemySlots).get(u.uid);
      if (slot) {
        ref.cardEl.style.left = `${slot.x}%`;
        ref.cardEl.style.top = `${slot.y}%`;
        const zVal = String(Math.round(slot.y) + (u.isBoss ? 2 : 0));
        if (!ref.cardEl.classList.contains('is-dashing')) {
          ref.cardEl.style.zIndex = zVal;
        }
      }
      ref.cardEl.classList.toggle('is-backrow', u.row === 'back');
      ref.cardEl.classList.toggle('is-frontrow', u.row !== 'back');

      if (ref.hpFill) {
        ref.hpFill.style.width = `${hpPct}%`;
        ref.hpFill.className = `hp-bar-fill ${getHpColorClass(hpRatio)}`;
      }
      if (ref.shieldFill) {
        ref.shieldFill.style.width = `${shieldPct}%`;
      }
      if (ref.willFill) {
        ref.willFill.style.width = `${willPct}%`;
      }
      if (ref.hpText) {
        ref.hpText.textContent = `${Math.max(0, Math.round(u.hp))}/${maxHp}`;
      }

      const isDead = u.hp <= 0;
      const isActiveActor = u.uid === nextUid && u.hp > 0;
      const isTargeted = u.uid === selectedTargetUid && u.hp > 0;
      const isReadyManual = u.side === 'ally' && u.uid === awaitingManualSpecialUid && u.hp > 0;

      ref.cardEl.classList.toggle('is-dead', isDead);
      ref.cardEl.classList.toggle('is-active-actor', isActiveActor);
      ref.cardEl.classList.toggle('is-targeted', isTargeted);
      ref.cardEl.classList.toggle('is-special-ready', isReadyManual);

      if (ref.hudEl) {
        ref.hudEl.classList.toggle('is-dead', isDead);
        ref.hudEl.classList.toggle('is-active-actor', isActiveActor);
        ref.hudEl.classList.toggle('is-targeted', isTargeted);
        ref.hudEl.classList.toggle('is-special-ready', isReadyManual || (willPct >= 100 && !isDead));
      }

      if (ref.badgesEl) {
        const badges = [];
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

  function spawnSkyLightning(targetUid) {
    const center = getUnitVisualCenter(targetUid);
    if (!center || !vfxLayer) return;

    const skyFlash = document.createElement('div');
    skyFlash.className = 'vfx-sky-flash';
    vfxLayer.appendChild(skyFlash);
    setTimeout(() => skyFlash.remove(), 260);

    const boltH = Math.max(90, Math.round(center.y));
    const boltW = 54;
    const pts = [];
    const segments = 7;
    for (let i = 0; i <= segments; i++) {
      const py = Math.round((i / segments) * boltH);
      let px = boltW / 2;
      if (i > 0 && i < segments) {
        const jitter = (i % 2 === 0 ? -1 : 1) * (10 + Math.random() * 10);
        px = Math.max(6, Math.min(boltW - 6, Math.round(boltW / 2 + jitter)));
      }
      pts.push(`${px},${py}`);
    }
    const polyPoints = pts.join(' ');

    const bolt = document.createElement('div');
    bolt.className = 'vfx-sky-lightning';
    bolt.style.left = `${center.x - boltW / 2}px`;
    bolt.style.top = '0px';
    bolt.style.width = `${boltW}px`;
    bolt.style.height = `${boltH}px`;
    bolt.innerHTML = `
      <svg viewBox="0 0 ${boltW} ${boltH}" width="${boltW}" height="${boltH}" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${polyPoints}" fill="none" stroke="#ffbe0b" stroke-width="10" stroke-linejoin="miter" opacity="0.55" />
        <polyline points="${polyPoints}" fill="none" stroke="#ffe64d" stroke-width="5" stroke-linejoin="miter" />
        <polyline points="${polyPoints}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="miter" />
      </svg>
    `;
    vfxLayer.appendChild(bolt);
    setTimeout(() => bolt.remove(), 300);

    const sparks = document.createElement('div');
    sparks.className = 'vfx-electric-sparks';
    sparks.style.left = `${center.x}px`;
    sparks.style.top = `${center.y}px`;
    sparks.innerHTML = `
      <span class="spark-ray" style="--ang:0deg"></span>
      <span class="spark-ray" style="--ang:60deg"></span>
      <span class="spark-ray" style="--ang:120deg"></span>
      <span class="spark-ray" style="--ang:180deg"></span>
      <span class="spark-ray" style="--ang:240deg"></span>
      <span class="spark-ray" style="--ang:300deg"></span>
    `;
    vfxLayer.appendChild(sparks);
    setTimeout(() => sparks.remove(), 320);
  }

  function spawnSlashArc(targetUid) {
    const center = getUnitVisualCenter(targetUid);
    if (!center || !vfxLayer) return;
    const arc = document.createElement('div');
    arc.className = 'vfx-slash-arc';
    arc.style.left = `${center.x}px`;
    arc.style.top = `${center.y}px`;
    arc.style.setProperty('--slash-rot', `${-38 + Math.round((Math.random() - 0.5) * 18)}deg`);
    arc.innerHTML = `
      <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">
        <path d="M12,84 Q42,40 84,12 Q56,48 16,88 Z" fill="#48e5ff" opacity="0.88" />
        <path d="M18,80 Q44,44 78,16 Q54,48 22,82 Z" fill="#ffffff" />
      </svg>
    `;
    vfxLayer.appendChild(arc);
    setTimeout(() => arc.remove(), 290);
  }

  function spawnPunchBurst(targetUid) {
    const center = getUnitVisualCenter(targetUid);
    if (!center || !vfxLayer) return;
    const burst = document.createElement('div');
    burst.className = 'vfx-punch-burst';
    burst.style.left = `${center.x}px`;
    burst.style.top = `${center.y}px`;
    vfxLayer.appendChild(burst);
    setTimeout(() => burst.remove(), 280);
  }

  function triggerScreenShake(durationMs = 180) {
    if (!stageWrap) return;
    stageWrap.classList.remove('is-shaking');
    void stageWrap.offsetWidth;
    stageWrap.classList.add('is-shaking');
    setTimeout(() => {
      if (!destroyed && stageWrap) {
        stageWrap.classList.remove('is-shaking');
      }
    }, durationMs);
  }

  function spawnProjectile(fromUid, toUid, dmgKind, actorType = 'STR', actorRole = '') {
    if (dmgKind === 'electric') {
      return;
    }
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

  function triggerHitEffects(actorUid, hit, dmgKind, actorType, actorRole = '', options = {}) {
    const { isSpecialMove = false, isMultiHit = false } = options;
    const targetRef = cardRefs.get(hit.targetUid);

    if (dmgKind === 'electric' && !hit.healAmount && !(hit.damage === 0 && hit.tags && hit.tags.length > 0 && !hit.dodged && !hit.logiaImmune)) {
      spawnSkyLightning(hit.targetUid);
    } else if (actorUid && hit.targetUid && actorUid !== hit.targetUid) {
      spawnProjectile(actorUid, hit.targetUid, dmgKind, actorType, actorRole);
    }

    if (hit.dodged) {
      if (targetRef) {
        targetRef.cardEl.classList.remove('is-dodging');
        void targetRef.cardEl.offsetWidth;
        targetRef.cardEl.classList.add('is-dodging');
        setTimeout(() => targetRef.cardEl.classList.remove('is-dodging'), 300);
      }
    } else if (!hit.healAmount && !(hit.damage === 0 && hit.tags && hit.tags.length > 0 && !hit.logiaImmune)) {
      if (targetRef) {
        targetRef.cardEl.classList.remove('is-hit');
        void targetRef.cardEl.offsetWidth;
        targetRef.cardEl.classList.add('is-hit');
        setTimeout(() => targetRef.cardEl.classList.remove('is-hit'), 260);
      }
    }

    const delayShow = (dmgKind === 'electric' || actorUid === hit.targetUid) ? 20 : 110;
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

      if (dmgKind === 'slash' && isMultiHit) {
        spawnSlashArc(hit.targetUid);
      } else if (dmgKind === 'impact' && isMultiHit) {
        spawnPunchBurst(hit.targetUid);
      }
      spawnImpactBurst(hit.targetUid, dmgKind);

      if ((hit.crit || isSpecialMove) && hit.damage > 0) {
        triggerScreenShake(180);
      }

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
    if (hudDock) hudDock.classList.add('is-hidden');
    if (promptStrip) promptStrip.classList.add('is-hidden');
    const result = finalizeBattleToRun(run, battle);
    const isVictory = Boolean(result?.victory);

    if (isVictory) {
      playVictory();
      if (actions.onVictorySync) actions.onVictorySync(node, result);
    } else {
      playDefeat();
      if (actions.onDefeatSync) actions.onDefeatSync(result);
    }

    const dropList = result?.drops || [];
    const dropOffset = 3;
    const xpOffset = dropOffset + dropList.length;

    const levelUpHtml = (result?.levelUps || []).map((ev, idx) => {
      const up = ev.newLevel > ev.oldLevel;
      const tpl = CREW_POOL[ev.charId];
      const oldPct = ev.oldXpNext ? Math.min(100, Math.round(((ev.oldXp || 0) / ev.oldXpNext) * 100)) : 0;
      const newPct = ev.newXpNext ? Math.min(100, Math.round(((ev.newXp || 0) / ev.newXpNext) * 100)) : 0;
      const startPct = up ? 0 : oldPct;
      const delayIdx = xpOffset + idx;
      return `
        <div class="result-xp-tile stagger-item ${up ? 'is-level-up' : ''}" style="--stagger-idx:${delayIdx}">
          <div class="result-xp-avatar-wrap">
            <img class="result-xp-avatar" ${getPortraitAttrs(tpl?.images?.thumb, ev.name, tpl?.type)} alt="${esc(ev.name)}" />
            ${ev.isBench ? `<span class="result-xp-bench-tag">NAV</span>` : ''}
          </div>
          <div class="result-xp-bar-track">
            <div class="result-xp-bar-fill" data-xp-start="${startPct}" data-xp-end="${newPct}" style="width:${startPct}%"></div>
          </div>
          <div class="result-xp-meta">
            <span class="result-lvl-tag ${up ? 'is-up' : ''}">${up ? `Nv.${ev.newLevel}!` : `Nv.${ev.newLevel}`}</span>
          </div>
          ${ev.unlockedMoveName ? `
            <div class="result-move-chip" title="Novo Golpe: ${esc(ev.unlockedMoveName)}">★ ${esc(ev.unlockedMoveName)}</div>
          ` : ''}
        </div>
      `;
    }).join('');

    const dropsHtml = dropList.length > 0
      ? `<div class="result-drops">
          ${dropList.map((d, idx) => `<span class="drop-pill stagger-drop" style="--stagger-idx:${dropOffset + idx}">${itemIconHtml(d.kind, d.id, 22)}<span>${esc(d.name)}</span></span>`).join('')}
        </div>`
      : '';

    const cookPctVal = Math.round(((result?.cookHealPct ?? computeCrewSynergies(run.crew, run.bench).summary.cookHealPct) || 0.10) * 100);
    const shipRep = result?.shipReport || null;
    const shipStatusHtml = shipRep
      ? (shipRep.shipBroken
          ? `<div class="ship-breach-alert">
              <strong>(${shipRep.attacksCount || 1}) ataques - Casco quebrou! (-${shipRep.hullDamage} HP · ${shipRep.hullHp}/${shipRep.hullMaxHp} HP)</strong>
              ${shipRep.losses?.length
                ? `<ul>${shipRep.losses.map((l) => `<li>${esc(l.text)}</li>`).join('')}</ul>`
                : ''}
            </div>`
          : `<div class="ship-attack-alert-box is-inline">
              <strong>(${shipRep.attacksCount || 1}) ataques ao navio</strong>
              <span>Perdeu <b>${shipRep.hullDamage}</b> HP · Casco ${shipRep.hullHp}/${shipRep.hullMaxHp}</span>
            </div>`)
      : '';
    const isBoss = node?.type === 'boss';
    const isChronicle = run.mode === 'chronicle';
    const nextBtnLabel = !isVictory
      ? 'Ver Resumo'
      : isBoss
        ? (isChronicle
          ? (island?.id === 'egghead' ? 'Conquista Final!' : 'Carta Náutica!')
          : (run.islandIndex >= ISLAND_LIST.length - 1 ? 'Conquista Final!' : 'Próxima Ilha!'))
        : 'Mapa';

    const captureHtml = result?.captureReport ? `
      <div class="marine-capture-report">
        <div class="marine-capture-head">
          <strong>⚖ Relatório de Captura da Marinha</strong>
          <span>+${result.captureReport.totalRenown} Renome · +${esc(formatBerries(result.captureReport.totalCaptureBerries))}</span>
        </div>
        <div class="marine-capture-list">
          ${result.captureReport.captured.slice(0, 6).map((c) => `
            <span class="marine-capture-chip">${esc(c.name)} <b>+${esc(formatBerries(c.berries))}</b></span>
          `).join('')}
        </div>
      </div>
    ` : '';

    const promoHtml = result?.marinePromotion?.promoted ? `
      <div class="marine-promo-banner">
        ⭐ <strong>PROMOÇÃO OFICIAL!</strong> Você agora é <strong>${esc(result.marinePromotion.toRank.title)}</strong>!
        ${result.marinePromotion.newlyUnlocked?.length ? `<div class="marine-promo-unlock">Novo uniforme desbloqueado no Guarda-Roupa!</div>` : ''}
      </div>
    ` : '';

    resultSlot.innerHTML = `
      <div class="battle-result-panel pixel-panel ${isVictory ? 'is-victory' : 'is-defeat'}">
        <h2 class="result-title">${isVictory ? 'Vitória!' : 'Derrota...'}</h2>

        ${isVictory ? `
          <div class="result-rewards-grid is-compact">
            <div class="reward-box stagger-item" style="--stagger-idx:0">
              <span class="reward-label">Berries</span>
              <strong class="reward-val">+${esc(formatBerries(result.berriesGained))}</strong>
            </div>
            <div class="reward-box stagger-item" style="--stagger-idx:1">
              <span class="reward-label">XP</span>
              <strong class="reward-val">+${result.xpGained} XP</strong>
            </div>
          </div>

          ${promoHtml}
          ${captureHtml}
          ${result.cookHealApplied ? `<p class="cook-heal-note">Cozinha: +${cookPctVal}% HP</p>` : ''}
          ${result.doctorCuredDots ? `<p class="doctor-cure-note">Enfermaria: status limpos</p>` : ''}
          ${shipStatusHtml}
          ${dropsHtml}
          <div class="result-xp-grid">${levelUpHtml}</div>
        ` : `
          <p class="defeat-summary">Seu bando caiu em ${esc(island.name)}.</p>
        `}

        <div class="result-actions">
          <button type="button" class="btn btn-gold" data-battle-continue="1">${esc(nextBtnLabel)}</button>
        </div>
      </div>
    `;

    // Anima preenchimento horizontal das barras de XP
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (destroyed) return;
        resultSlot.querySelectorAll('.result-xp-bar-fill[data-xp-end]').forEach((bar) => {
          bar.style.width = `${bar.dataset.xpEnd}%`;
        });
      }, 90);
    });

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

    let extraDelayMs = 0;
    const step = stepBattle(battle, actionToUse);
    if (step.actor) {
      const isSpecialMove = Boolean(step.actor.specialMove && step.moveName === step.actor.specialMove.name);
      const hits = step.hits || [];
      const isMultiHit = hits.length > 1;
      const hitStepMs = isMultiHit ? Math.max(70, Math.round((SPEED_DELAYS[speed] || 860) * 0.22)) : 0;
      if (isMultiHit) {
        extraDelayMs = (hits.length - 1) * hitStepMs;
      }

      if (step.backlineHold) {
        spawnFloatingText(step.actor.uid, 'SEM ALCANCE', 'tag', -10);
      } else if (!step.skipped) {
        animateActorAttack(step.actor, hits[0], step.dmgKind, isSpecialMove);
      }

      if (step.dmgKind === 'heal') {
        playHeal();
      } else if (hits.length > 0) {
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

      hits.forEach((hit, hitIdx) => {
        const hitDelay = hitIdx * hitStepMs;
        if (hitDelay === 0) {
          triggerHitEffects(step.actor.uid, hit, step.dmgKind, step.actor.type, step.actor.role, { isSpecialMove, isMultiHit });
        } else {
          setTimeout(() => {
            if (destroyed) return;
            if (step.dmgKind !== 'heal') {
              if (isSpecialMove) {
                playSpecial();
              } else {
                playHit(step.dmgKind);
              }
            }
            triggerHitEffects(step.actor.uid, hit, step.dmgKind, step.actor.type, step.actor.role, { isSpecialMove, isMultiHit });
          }, hitDelay);
        }
      });

      const lastLog = battle.log[battle.log.length - 1] || `${step.actor.shortName} usou ${step.moveName}!`;
      feedLine.textContent = lastLog;
    }

    syncBattleCards();

    if (step.battleEnded || battle.status !== 'ongoing') {
      setTimeout(() => {
        if (!destroyed) showBattleOutcome();
      }, 420 + extraDelayMs);
      return;
    }

    scheduleNextTurn(extraDelayMs);
  }

  function scheduleNextTurn(extraDelayMs = 0) {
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

    const delay = (SPEED_DELAYS[speed] || 860) + extraDelayMs;
    timerId = setTimeout(() => {
      runNextStep(null);
    }, delay);
  }

  const onUnitOrHudClick = (uid) => {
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
  };

  container.querySelectorAll('.arena-unit').forEach((unitEl) => {
    unitEl.addEventListener('click', () => onUnitOrHudClick(unitEl.dataset.uid));
  });
  container.querySelectorAll('.battle-hud-card').forEach((hudEl) => {
    hudEl.addEventListener('click', () => onUnitOrHudClick(hudEl.dataset.hudUid));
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
  const maxTeamLen = Math.max(battle.allies.length, battle.enemies.length);
  const entranceDurationMs = maxTeamLen * 120 + 480;

  setTimeout(() => {
    if (destroyed) return;
    container.querySelectorAll('.arena-unit.is-entering').forEach((el) => el.classList.remove('is-entering'));
  }, entranceDurationMs);

  if (battle.openingHits && battle.openingHits.length > 0) {
    feedLine.textContent = battle.log[0] || `${battle.openingHits[0].moveName}!`;
    battle.openingHits.forEach((openEv, idx) => {
      setTimeout(() => {
        if (destroyed) return;
        const hitList = Array.isArray(openEv.hits) ? openEv.hits : (openEv.hit ? [openEv.hit] : []);
        for (const h of hitList) {
          triggerHitEffects(openEv.actorUid, h, openEv.dmgKind || 'pierce', null);
        }
      }, entranceDurationMs + idx * 220);
    });
  }

  if (battle.status !== 'ongoing') {
    setTimeout(() => {
      if (!destroyed) showBattleOutcome();
    }, entranceDurationMs);
  } else {
    timerId = setTimeout(() => {
      runNextStep(null);
    }, entranceDurationMs + 140);
  }

  return { destroy };
}
