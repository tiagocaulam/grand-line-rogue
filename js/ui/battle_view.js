import { ISLAND_LIST } from '../data/islands.js';
import { CREW_POOL, ENEMY_POOL } from '../data/characters.js';
import { CONSUMABLES } from '../data/items.js';
import { FRUITS } from '../data/fruits.js';
import { computeCrewSynergies, grantRogueBuff } from '../core/state.js';
import {
  stepBattle,
  finalizeBattleToRun,
  getTypeMultiplier,
  getHeroAvailableActions,
  previewActionTargets
} from '../sim/battle_engine.js?v=11';
import { playAttackVfx, spawnZoanTransformPoof, spawnConquerorHakiWave } from './battle_vfx.js?v=11';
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
  formatNumber,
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
  ice: '#7dd3fc',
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
  if (battle.isImuRaid) return '👑 RAID FINAL — TODO O BANDO VS. IMU!';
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
  blackbeard: 1.20,
  imu_boss: 2.15
};

function clampScale(val) {
  return Math.max(0.34, Math.min(2.35, val));
}

function getImuRaidAllyScale(totalCount) {
  if (totalCount <= 5) return 0.68;
  if (totalCount <= 8) return 0.56;
  if (totalCount <= 10) return 0.48;
  return 0.42;
}

function computeImuRaidAllyPositions(allies = []) {
  const coords = new Map();
  const n = allies.length;
  const cols = n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const rows = Math.max(1, Math.ceil(n / cols));
  allies.forEach((u, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const xBase = cols === 1 ? 26 : 9 + (col / (cols - 1)) * 34;
    const xStagger = (row % 2 === 1 ? 2.8 : -1.2);
    const yBase = rows === 1 ? 74 : 52 + (row / (rows - 1)) * 38;
    coords.set(u.uid, {
      x: Math.max(6, Math.min(46, Math.round((xBase + xStagger) * 10) / 10)),
      y: Math.max(48, Math.min(93, Math.round(yBase * 10) / 10))
    });
  });
  return coords;
}

function getUnitBattleScale(unit, battle = null) {
  if (unit?.isImu) return 2.15;
  if (battle?.isImuRaid && unit?.side === 'ally') {
    return clampScale(getImuRaidAllyScale((battle.allies || []).length));
  }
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

function computeSideSlotPositions(units, side, isImuRaid = false) {
  if (isImuRaid) {
    if (side === 'ally') return computeImuRaidAllyPositions(units || []);
    const map = new Map();
    if (units && units[0]) map.set(units[0].uid, { x: 76, y: 80 });
    return map;
  }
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

const MANUAL_HERO_STORAGE_KEY = 'glr_manual_hero_battle';

function readManualHeroPref() {
  try {
    const val = localStorage.getItem(MANUAL_HERO_STORAGE_KEY);
    return val !== '0';
  } catch {
    return true;
  }
}

function writeManualHeroPref(enabled) {
  try {
    localStorage.setItem(MANUAL_HERO_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function getActionScopeClass(action) {
  if (!action) return 'scope-single';
  if (action.isAllyTarget) return 'scope-heal';
  if (action.targetMode === 'all') return 'scope-aoe';
  if (action.targetMode === 'front' || action.targetMode === 'two') return 'scope-multi';
  return 'scope-single';
}

export function renderBattleView(container, run, node, battle, actions) {
  let destroyed = false;
  let timerId = null;
  let speed = actions.getSpeed ? actions.getSpeed() : 1;
  const autoSpecial = true;
  let selectedTargetUid = null;
  let awaitingManualSpecialUid = null;

  const isImuRaid = Boolean(battle.isImuRaid);
  const imuUnitInit = isImuRaid ? (battle.enemies || [])[0] || null : null;
  const hasCustomHero = (battle.allies || []).some((u) => u.charId === 'custom_hero');
  let manualHeroControl = hasCustomHero && readManualHeroPref();
  let awaitingHeroUid = null;
  let heroActions = [];
  let selectedActionId = 'basic';
  let hoveredActionId = null;
  let lockedTargetUid = null;
  let hoveredTargetUid = null;
  let lastPointerType = 'mouse';
  let lastHeroPreview = null;

  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const cardRefs = new Map();

  function clearTimer() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function renderArenaUnitHtml(unit, idx, slot, sideOrder = 0) {
    const isAlly = unit.side === 'ally';
    const scale = getUnitBattleScale(unit, battle);
    const spriteUrl = getUnitBattleSpriteUrl(unit);
    const flipClass = shouldFlipUnit(unit) ? 'is-flipped' : '';
    const idleDelay = ((idx * 0.31) % 1.8).toFixed(2);
    const enterDelay = (sideOrder * (isImuRaid ? 60 : 120)).toFixed(0);
    const zIndex = Math.round(slot.y) + (unit.isImu ? 20 : unit.isBoss ? 2 : 0);

    return `
      <div
        class="arena-unit is-entering ${isAlly ? 'is-ally' : 'is-enemy'} ${unit.isBoss ? 'is-boss' : ''} ${unit.isImu ? 'is-imu' : ''} ${isImuRaid && isAlly ? 'is-imu-ally' : ''} ${unit.row === 'back' ? 'is-backrow' : 'is-frontrow'}"
        data-uid="${esc(unit.uid)}"
        data-side="${isAlly ? 'ally' : 'enemy'}"
        style="left:${slot.x}%;top:${slot.y}%;z-index:${zIndex};--unit-scale:${scale.toFixed(2)};--enter-delay:${enterDelay}ms;"
      >
        <div class="arena-target-overlay" data-role="target-overlay" aria-hidden="true"></div>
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

  function renderBottomHudCardHtml(unit, compact = false) {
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
        class="battle-hud-card ${isAlly ? 'is-ally' : 'is-enemy'} ${unit.isBoss ? 'is-boss' : ''} ${compact ? 'is-imu-compact' : ''}"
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
            ${roleIconHtml(unit.role, compact ? 10 : 12, { isBoss: unit.isBoss })}
          </span>
          <span class="battle-hud-ko">KO</span>
        </div>
        <div class="battle-hud-meta">
          <div class="battle-hud-top-row">
            <span class="battle-hud-name">${esc(unit.shortName)}</span>
            <span class="battle-hud-lvl">Nv.${unit.level || 1}</span>
            ${!compact && hakiTag ? `<span class="battle-hud-haki">${hakiTag}</span>` : ''}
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

  const allySlots = computeSideSlotPositions(battle.allies, 'ally', isImuRaid);
  const enemySlots = computeSideSlotPositions(battle.enemies, 'enemy', isImuRaid);

  const alliesHtml = battle.allies
    .map((u, idx) => renderArenaUnitHtml(u, idx, allySlots.get(u.uid) || { x: 18, y: 75 }, idx))
    .join('');
  const enemiesHtml = battle.enemies
    .map((u, idx) => renderArenaUnitHtml(u, idx + battle.allies.length, enemySlots.get(u.uid) || { x: 82, y: 75 }, idx))
    .join('');
  const alliesHudHtml = battle.allies.map((u) => renderBottomHudCardHtml(u, isImuRaid)).join('');
  const enemiesHudHtml = isImuRaid ? '' : battle.enemies.map((u) => renderBottomHudCardHtml(u, false)).join('');
  const imuBgStyle = isImuRaid
    ? `background-image: linear-gradient(180deg, rgba(10,4,18,0.86) 0%, rgba(28,8,34,0.58) 55%, rgba(16,4,16,0.92) 100%), url('${esc(island.arenaBg || island.mapBg)}');`
    : `background-image: url('${esc(island.arenaBg || island.mapBg)}');`;

  container.innerHTML = `
    <div class="battle-screen ${isImuRaid ? 'is-imu-raid' : ''}" data-role="battle-screen">
      <header class="battle-header">
        <h1 class="pixel-yellow-title battle-title">${esc(getBattleTitle(battle))}</h1>
        <div class="battle-controls-bar">
          ${hasCustomHero ? `
            <button
              type="button"
              class="btn btn-xs ${manualHeroControl ? 'btn-gold' : 'btn-secondary'}"
              data-toggle-manual="1"
              title="Alternar controle manual do seu personagem"
            >${manualHeroControl ? '⚔ Manual' : 'Auto'}</button>
          ` : ''}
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

      <div class="battle-stage-wrap ${isImuRaid ? 'is-imu-stage' : ''}" data-role="stage-wrap">
        ${isImuRaid && imuUnitInit ? `
          <div class="imu-raid-boss-hud" data-role="imu-hud">
            <div class="imu-boss-hud-top">
              <strong class="imu-boss-name">👑 IMU — SOBERANO DO MUNDO</strong>
              <div class="imu-boss-metrics">
                ${battle.fleetHorde?.maxCount > 0 ? `<span class="imu-metric-pill" data-role="imu-horde">⚓ ${battle.fleetHorde.count}/${battle.fleetHorde.maxCount} ${esc(battle.fleetHorde.label)}</span>` : ''}
                <span class="imu-metric-pill is-dmg" data-role="imu-dmg">Dano: 0</span>
                <span class="imu-metric-pill" data-role="imu-turn">Turno ${battle.turnCount || 1}</span>
                <span class="imu-metric-pill is-rage" data-role="imu-rage">Ira 0x</span>
              </div>
            </div>
            <div class="imu-boss-hp-track">
              <div class="imu-boss-hp-fill" data-role="imu-hp-fill" style="width:100%"></div>
              <span class="imu-boss-hp-text" data-role="imu-hp-text">${esc(formatNumber(imuUnitInit.hp))} / ${esc(formatNumber(imuUnitInit.maxHp))}</span>
            </div>
          </div>
        ` : ''}
        <div class="battle-arena-stage ${isImuRaid ? 'is-imu-arena' : ''}" style="${imuBgStyle}">
          <div class="battle-arena-vignette" aria-hidden="true"></div>
          ${!isImuRaid ? `
            <div class="battle-arena-labels" aria-hidden="true">
              <span class="arena-side-tag is-ally">SEU BANDO</span>
              <span class="arena-side-tag is-enemy">${esc(island.name.toUpperCase())}</span>
            </div>
          ` : ''}
          <div class="battle-arena-actors" data-role="arena-actors">
            ${alliesHtml}
            ${enemiesHtml}
          </div>
        </div>

        <div class="battle-vfx-layer" data-role="vfx-layer"></div>
      </div>

      <div class="hero-command-dock pixel-panel is-hidden" data-role="hero-command-dock" aria-label="Comandos do herói"></div>

      <div class="battle-hud-dock pixel-panel ${isImuRaid ? 'is-imu-raid' : ''}" data-role="hud-dock">
        <div class="battle-hud-side is-allies ${isImuRaid ? 'is-full-width' : ''}">
          <div class="battle-hud-side-label is-ally">${isImuRaid ? `TODO O BANDO (${battle.allies.length} COMBATENTES)` : 'SEU BANDO'}</div>
          <div class="battle-hud-list ${isImuRaid ? 'is-imu-grid' : ''}">${alliesHudHtml}</div>
        </div>
        ${!isImuRaid ? `
          <div class="battle-hud-divider" aria-hidden="true"><span>VS</span></div>
          <div class="battle-hud-side is-enemies">
            <div class="battle-hud-side-label is-enemy">INIMIGOS</div>
            <div class="battle-hud-list">${enemiesHudHtml}</div>
          </div>
        ` : ''}
      </div>

      <div class="battle-prompt-strip battle-prompt-bottom" data-role="prompt-strip">
        <span class="battle-feed-line" data-role="feed-line">${isImuRaid ? 'O Trono Vazio se abre! Cause o máximo de dano a Imu!' : `Preparando confronto em ${esc(island.name)}...`}</span>
        <button type="button" class="btn btn-xs btn-secondary is-hidden" data-basic-attack="1">Ataque Básico</button>
      </div>

      <div class="battle-result-slot" data-role="result-slot"></div>
    </div>
  `;

  const battleScreenEl = container.querySelector('[data-role="battle-screen"]');
  const stageWrap = container.querySelector('[data-role="stage-wrap"]');
  const vfxLayer = container.querySelector('[data-role="vfx-layer"]');
  const heroCommandDock = container.querySelector('[data-role="hero-command-dock"]');
  const hudDock = container.querySelector('[data-role="hud-dock"]');
  const promptStrip = container.querySelector('[data-role="prompt-strip"]');
  const feedLine = container.querySelector('[data-role="feed-line"]');
  const basicAttackBtn = container.querySelector('[data-basic-attack="1"]');
  const resultSlot = container.querySelector('[data-role="result-slot"]');
  const toggleManualBtn = container.querySelector('[data-toggle-manual="1"]');
  const imuHpFill = container.querySelector('[data-role="imu-hp-fill"]');
  const imuHpText = container.querySelector('[data-role="imu-hp-text"]');
  const imuDmgText = container.querySelector('[data-role="imu-dmg"]');
  const imuTurnText = container.querySelector('[data-role="imu-turn"]');
  const imuRageText = container.querySelector('[data-role="imu-rage"]');
  const imuHordeText = container.querySelector('[data-role="imu-horde"]');

  container.querySelectorAll('.arena-unit').forEach((unitEl) => {
    const uid = unitEl.dataset.uid;
    const escapedUid = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(uid) : uid;
    const hudEl = container.querySelector(`.battle-hud-card[data-hud-uid="${escapedUid}"]`);
    const spriteEl = unitEl.querySelector('.arena-unit-sprite');
    cardRefs.set(uid, {
      cardEl: unitEl,
      hudEl,
      overlayEl: unitEl.querySelector('[data-role="target-overlay"]'),
      bodyEl: unitEl.querySelector('.arena-unit-body'),
      spriteEl,
      baseSpriteUrl: spriteEl?.getAttribute('src') || '',
      transformSpriteUrl: null,
      transformTimer: null,
      hpFill: hudEl?.querySelector('[data-role="hp-fill"]') || null,
      shieldFill: hudEl?.querySelector('[data-role="shield-fill"]') || null,
      willFill: hudEl?.querySelector('[data-role="will-fill"]') || null,
      hpText: hudEl?.querySelector('[data-role="hp-text"]') || null,
      badgesEl: hudEl?.querySelector('[data-role="badges"]') || null
    });
  });

  // Auto-trim assincrono das artes full/transparent + preload das transformacoes Akuma no Mi
  for (const unit of [...battle.allies, ...battle.enemies]) {
    const rawUrl = getUnitBattleSpriteUrl(unit);
    if (rawUrl) {
      getTrimmedSpriteUrl(rawUrl).then((trimmedUrl) => {
        if (destroyed || !trimmedUrl || trimmedUrl === rawUrl) return;
        const ref = cardRefs.get(unit.uid);
        if (ref) {
          ref.baseSpriteUrl = trimmedUrl;
          if (ref.spriteEl && !ref.cardEl.classList.contains('is-transformed')) {
            ref.spriteEl.src = trimmedUrl;
            ref.spriteEl.classList.add('is-trimmed');
          }
        }
      });
    }
    const fruit = unit.fruitId ? FRUITS[unit.fruitId] : null;
    if (fruit?.transformSprite) {
      const tRaw = `assets/sprites/${fruit.transformSprite}.png?v=10`;
      const ref = cardRefs.get(unit.uid);
      if (ref) ref.transformSpriteUrl = tRaw;
      getTrimmedSpriteUrl(tRaw).then((trimmed) => {
        if (destroyed || !trimmed) return;
        const r = cardRefs.get(unit.uid);
        if (r) r.transformSpriteUrl = trimmed;
      });
    }
  }

  function syncBattleCards() {
    const nextUid = battle.status === 'ongoing' ? battle.turnQueue?.[0] : null;
    const allUnits = [...battle.allies, ...battle.enemies];
    const currentAllySlots = computeSideSlotPositions(battle.allies, 'ally', isImuRaid);
    const currentEnemySlots = computeSideSlotPositions(battle.enemies, 'enemy', isImuRaid);

    if (isImuRaid && battle.enemies?.[0]) {
      const imu = battle.enemies[0];
      const pct = Math.max(0, Math.min(100, (imu.hp / Math.max(1, imu.maxHp)) * 100));
      if (imuHpFill) imuHpFill.style.width = `${pct.toFixed(4)}%`;
      if (imuHpText) imuHpText.textContent = `${formatNumber(Math.max(0, Math.round(imu.hp)))} / ${formatNumber(imu.maxHp)}`;
      if (imuDmgText) imuDmgText.textContent = `Dano: ${formatNumber(Math.round(battle.imuDamageDealt || battle.totalAllyDamage || 0))}`;
      if (imuTurnText) imuTurnText.textContent = `Turno ${battle.turnCount || 1}`;
      if (imuRageText) imuRageText.textContent = `Ira ${imu.imuRageStacks || 0}x`;
      if (imuHordeText && battle.fleetHorde) {
        const h = battle.fleetHorde;
        const debuffTag = [
          h.stunnedCount > 0 ? `😨 ${h.stunnedCount}` : '',
          h.damageDebuffPct > 0 ? `-${Math.round(h.damageDebuffPct * 100)}% ATQ` : ''
        ].filter(Boolean).join(' · ');
        imuHordeText.textContent = h.count > 0
          ? `⚓ ${h.count}/${h.maxCount} ${h.label}${debuffTag ? ` (${debuffTag})` : ''}`
          : `💀 0/${h.maxCount} ${h.label}`;
      }
    }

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
        const zVal = String(Math.round(slot.y) + (u.isImu ? 20 : u.isBoss ? 2 : 0));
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
      const isTargeted = !awaitingHeroUid && u.uid === selectedTargetUid && u.hp > 0;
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

  function spawnFloatingText(uid, text, kind = 'damage', offsetY = 0, offsetX = 0) {
    const center = getUnitVisualCenter(uid);
    if (!center || !vfxLayer) return;
    const nodeEl = document.createElement('div');
    nodeEl.className = `vfx-float vfx-float-${kind}`;
    nodeEl.textContent = text;
    nodeEl.style.left = `${center.x + offsetX}px`;
    nodeEl.style.top = `${center.y + offsetY}px`;
    vfxLayer.appendChild(nodeEl);
    setTimeout(() => {
      nodeEl.remove();
    }, 1050);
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
    const dur = Math.max(240, Math.min(440, SPEED_DELAYS[speed] * 0.52));
    setTimeout(() => actorRef.cardEl.classList.remove('is-attacking'), dur + 50);

    const isMelee = (dmgKind === 'impact' || dmgKind === 'slash') && actor.row !== 'back';
    if (
      firstHit?.targetUid &&
      firstHit.targetUid !== actor.uid &&
      typeof actorRef.bodyEl.animate === 'function'
    ) {
      const from = getUnitVisualCenter(actor.uid);
      const to = getUnitVisualCenter(firstHit.targetUid);
      if (from && to) {
        const lungeRatio = isMelee ? 0.78 : 0.16;
        const dx = (to.x - from.x) * lungeRatio;
        const dy = (to.y - from.y) * lungeRatio;
        const prevZ = actorRef.cardEl.style.zIndex;
        if (isMelee) {
          actorRef.cardEl.classList.add('is-dashing');
          actorRef.cardEl.style.zIndex = '180';
        }
        const dashAnim = actorRef.bodyEl.animate(
          [
            { transform: 'translate(0, 0) scale(1)' },
            { transform: `translate(${dx}px, ${dy}px) scale(${isSpecial ? 1.14 : 1.07})`, offset: isMelee ? 0.44 : 0.35 },
            { transform: 'translate(0, 0) scale(1)' }
          ],
          { duration: isMelee ? dur : Math.round(dur * 0.8), easing: 'ease-in-out' }
        );
        dashAnim.onfinish = () => {
          if (isMelee) {
            actorRef.cardEl.classList.remove('is-dashing');
            actorRef.cardEl.style.zIndex = prevZ;
          }
        };
        return;
      }
    }

    if (typeof actorRef.bodyEl.animate === 'function') {
      const lungeX = actor.side === 'ally' ? 24 : -24;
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
    const { isSpecialMove = false, isMultiHit = false, hitIndex = 0 } = options;
    const targetRef = cardRefs.get(hit.targetUid);
    const fanX = isMultiHit ? ((hitIndex % 3) - 1) * 20 : 0;
    const fanY = isMultiHit ? -(hitIndex % 4) * 16 : 0;

    if (hit.dodged) {
      if (targetRef) {
        targetRef.cardEl.classList.remove('is-dodging');
        void targetRef.cardEl.offsetWidth;
        targetRef.cardEl.classList.add('is-dodging');
        setTimeout(() => targetRef.cardEl.classList.remove('is-dodging'), 320);
      }
    } else if (!hit.healAmount && !(hit.damage === 0 && hit.tags && hit.tags.length > 0 && !hit.logiaImmune)) {
      if (targetRef) {
        targetRef.cardEl.classList.remove('is-hit');
        void targetRef.cardEl.offsetWidth;
        targetRef.cardEl.classList.add('is-hit');
        setTimeout(() => targetRef.cardEl.classList.remove('is-hit'), 280);
      }
    }

    const isRangedKind = ['fire', 'ice', 'dark', 'pierce', 'explosive'].includes(dmgKind);
    const delayShow = (dmgKind === 'electric' || actorUid === hit.targetUid) ? 25 : (isRangedKind ? 155 : 115);
    setTimeout(() => {
      if (destroyed) return;
      if (hit.healAmount > 0) {
        spawnImpactBurst(hit.targetUid, 'heal');
        spawnFloatingText(hit.targetUid, `+${hit.healAmount} HP`, 'heal', -12 + fanY, fanX);
        return;
      }
      if (hit.damage === 0 && hit.tags && hit.tags.length > 0 && !hit.dodged && !hit.logiaImmune) {
        spawnImpactBurst(hit.targetUid, 'heal');
        spawnFloatingText(hit.targetUid, hit.tags[0], 'super', -12 + fanY, fanX);
        return;
      }
      if (hit.logiaImmune) {
        spawnFloatingText(hit.targetUid, 'INTANGÍVEL LOGIA!', 'tag', -10 + fanY, fanX);
        return;
      }
      if (hit.dodged) {
        spawnFloatingText(hit.targetUid, 'ESQUIVA!', 'tag', -10 + fanY, fanX);
        return;
      }

      spawnImpactBurst(hit.targetUid, dmgKind);

      if ((hit.crit || isSpecialMove) && hit.damage > 0) {
        triggerScreenShake(isSpecialMove ? 280 : 190);
      }

      const dmgText = hit.crit ? `-${hit.damage} CRIT!` : `-${hit.damage}`;
      spawnFloatingText(hit.targetUid, dmgText, hit.crit ? 'crit' : 'damage', -8 + fanY, fanX);

      if (hit.tags && hit.tags.length > 0) {
        spawnFloatingText(hit.targetUid, hit.tags[0], 'tag', -28 + fanY, fanX);
      } else if (actorType) {
        const targetUnit = [...battle.allies, ...battle.enemies].find((u) => u.uid === hit.targetUid);
        if (targetUnit) {
          const mult = getTypeMultiplier(actorType, targetUnit.type);
          if (mult > 1.05) {
            spawnFloatingText(hit.targetUid, 'SUPER EFETIVO!', 'super', -28 + fanY, fanX);
          }
        }
      }
    }, delayShow);
  }

  function getHeroUnit(uid) {
    if (!uid) return null;
    return battle.allies.find((u) => u.uid === uid && u.charId === 'custom_hero' && u.hp > 0) || null;
  }

  function clearTargetPreview() {
    for (const ref of cardRefs.values()) {
      ref.cardEl.classList.remove(
        'is-valid-target',
        'is-preview-hit',
        'is-preview-primary',
        'is-preview-heal',
        'is-out-of-range',
        'is-target-rejected'
      );
      if (ref.hudEl) {
        ref.hudEl.classList.remove(
          'is-valid-target',
          'is-preview-hit',
          'is-preview-primary',
          'is-preview-heal',
          'is-out-of-range'
        );
      }
      if (ref.overlayEl) {
        ref.overlayEl.innerHTML = '';
      }
    }
  }

  function exitHeroCommandMode() {
    awaitingHeroUid = null;
    hoveredActionId = null;
    hoveredTargetUid = null;
    lastHeroPreview = null;
    if (heroCommandDock) {
      heroCommandDock.classList.add('is-hidden');
      heroCommandDock.innerHTML = '';
    }
    if (battleScreenEl) {
      battleScreenEl.classList.remove('is-awaiting-command');
    }
    clearTargetPreview();
  }

  function shouldPauseForHero(uid) {
    if (!manualHeroControl || battle.status !== 'ongoing') return false;
    const hero = getHeroUnit(uid);
    if (!hero) return false;
    if (hero.statuses?.stun > 0 || hero.statuses?.sleep > 0) return false;
    return true;
  }

  function renderOverlayBadgeHtml(detail, isPrimary) {
    if (!detail) return '';
    if (detail.role === 'heal' || detail.effectiveness === 'heal') {
      return `
        <span class="target-pill is-heal">+CURA</span>
        <span class="target-reticle-arrow is-heal">▼</span>
      `;
    }
    if (detail.role === 'buff' || detail.role === 'self' || detail.effectiveness === 'buff') {
      const txt = detail.role === 'self' ? 'GUARDA' : '+BUFF';
      return `
        <span class="target-pill is-heal">${txt}</span>
        <span class="target-reticle-arrow is-heal">▼</span>
      `;
    }
    const label = detail.role === 'splash'
      ? 'RESPINGO'
      : (isPrimary ? 'ALVO' : 'ACERTA!');
    const effHtml = detail.effectiveness === 'super'
      ? `<span class="target-pill is-super">SUPER ×${detail.typeMult.toFixed(2)}</span>`
      : detail.effectiveness === 'weak'
        ? `<span class="target-pill is-weak">FRACO ×${detail.typeMult.toFixed(2)}</span>`
        : '';
    return `
      ${effHtml}
      <span class="target-pill ${isPrimary ? 'is-primary' : 'is-secondary'}">${label}</span>
      <span class="target-reticle-arrow">▼</span>
    `;
  }

  function getActiveActionObj() {
    const id = hoveredActionId || selectedActionId;
    return heroActions.find((a) => a.id === id)
      || heroActions.find((a) => a.id === selectedActionId)
      || heroActions.find((a) => a.usable)
      || null;
  }

  function updateTargetPreview() {
    clearTargetPreview();
    const hero = getHeroUnit(awaitingHeroUid);
    if (!hero) return;
    const action = getActiveActionObj();
    if (!action) return;

    const preview = previewActionTargets(battle, hero, action, hoveredTargetUid || lockedTargetUid);
    lastHeroPreview = preview;
    const validSet = new Set(preview.validTargetUids || []);
    const outSet = new Set(preview.outOfRangeUids || []);
    const affectedSet = new Set(preview.affectedUids || []);

    for (const [uid, ref] of cardRefs.entries()) {
      const isValid = validSet.has(uid);
      const isOut = outSet.has(uid);
      const isAffected = affectedSet.has(uid);
      const isPrimary = uid === preview.primaryTargetUid;

      if (isValid) {
        ref.cardEl.classList.add('is-valid-target');
        ref.hudEl?.classList.add('is-valid-target');
      }
      if (isOut) {
        ref.cardEl.classList.add('is-out-of-range');
        ref.hudEl?.classList.add('is-out-of-range');
        if (ref.overlayEl) {
          ref.overlayEl.innerHTML = `<span class="target-pill is-blocked">RETAGUARDA</span>`;
        }
      }
      if (isAffected) {
        ref.cardEl.classList.add(preview.isAllyTarget ? 'is-preview-heal' : 'is-preview-hit');
        ref.hudEl?.classList.add(preview.isAllyTarget ? 'is-preview-heal' : 'is-preview-hit');
        if (isPrimary) {
          ref.cardEl.classList.add('is-preview-primary');
          ref.hudEl?.classList.add('is-preview-primary');
        }
        if (ref.overlayEl) {
          ref.overlayEl.innerHTML = renderOverlayBadgeHtml(preview.affectedDetails?.[uid], isPrimary);
        }
      }
    }

    const summaryEl = heroCommandDock?.querySelector('[data-role="target-summary"]');
    if (summaryEl) {
      summaryEl.textContent = preview.summaryText || 'Escolha um alvo';
      summaryEl.classList.toggle('is-heal', Boolean(preview.isAllyTarget));
    }

    const confirmBtn = heroCommandDock?.querySelector('[data-confirm-action="1"]');
    if (confirmBtn) {
      const selectedObj = heroActions.find((a) => a.id === selectedActionId) || action;
      const canConfirm = Boolean(selectedObj?.usable && (preview.affectedUids?.length > 0 || selectedObj.type === 'hold'));
      confirmBtn.disabled = !canConfirm;
      if (!selectedObj?.usable) {
        confirmBtn.textContent = selectedObj?.disabledReason || 'Indisponível';
      } else if (action.type === 'hold') {
        confirmBtn.textContent = 'Manter Guarda';
      } else if (action.isAllyTarget) {
        confirmBtn.textContent = `Usar ${action.name}`;
      } else if (preview.requiresTargetPick && preview.primaryTargetUid && lastPointerType === 'touch') {
        const targetObj = [...battle.allies, ...battle.enemies].find((u) => u.uid === preview.primaryTargetUid);
        confirmBtn.textContent = targetObj ? `Atacar ${targetObj.shortName}!` : `Usar ${action.name}!`;
      } else {
        confirmBtn.textContent = `Usar ${action.name}!`;
      }
    }
  }

  function renderHeroCommandDock(heroUnit) {
    if (!heroCommandDock || !heroUnit) return;
    const actionsHtml = heroActions.map((act, idx) => {
      const isSelected = act.id === selectedActionId;
      const scopeClass = getActionScopeClass(act);
      const isFruitSpecial = act.type === 'fruit_special';
      const isReadySpecial = (act.type === 'special' || isFruitSpecial) && act.usable;
      const footerText = !act.usable
        ? act.disabledReason
        : act.willCost > 0
          ? `Custa ${act.willCost} Vont`
          : act.willGain > 0
            ? `+${act.willGain} Vontade`
            : 'Pronto';
      const cdNote = act.usable && act.cooldownMax > 0 ? ` · Rec.${act.cooldownMax}t` : '';
      return `
        <button
          type="button"
          class="hero-action-btn ${isSelected ? 'is-selected' : ''} ${isFruitSpecial ? 'is-fruit-special' : ''} ${isReadySpecial ? 'is-special-ready' : ''} ${act.usable ? '' : 'is-disabled'}"
          data-action-id="${esc(act.id)}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
          ${act.usable ? '' : 'aria-disabled="true"'}
          title="${esc(act.description || act.name)}"
        >
          <span class="hero-action-icon">${attackSpriteSvg(act.dmgKind, heroUnit.type, heroUnit.role, 22)}</span>
          <span class="hero-action-body">
            <span class="hero-action-top">
              <span class="hero-action-key">${idx + 1}</span>
              <span class="hero-action-kind">${esc(act.label)}</span>
              <span class="hero-scope-pill ${scopeClass}">${esc(act.scopeLabel)}</span>
              ${act.ranged && !act.isAllyTarget ? `<span class="hero-scope-pill scope-ranged">DIST.</span>` : ''}
            </span>
            <span class="hero-action-name">${esc(act.name)}</span>
            <span class="hero-action-foot">${esc(footerText)}${esc(cdNote)}</span>
          </span>
        </button>
      `;
    }).join('');

    heroCommandDock.innerHTML = `
      <div class="hero-command-head">
        <div class="hero-command-title-wrap">
          <span class="hero-command-title">Turno de ${esc(heroUnit.shortName)}</span>
          <span class="hero-target-summary" data-role="target-summary">Escolha um ataque e clique no alvo</span>
        </div>
        <button type="button" class="btn btn-gold hero-confirm-btn" data-confirm-action="1">Atacar!</button>
      </div>
      <div class="hero-action-grid" role="group" aria-label="Ataques disponíveis">
        ${actionsHtml}
      </div>
    `;

    heroCommandDock.querySelectorAll('.hero-action-btn').forEach((btn) => {
      const actionId = btn.dataset.actionId;
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch' || !awaitingHeroUid) return;
        const actObj = heroActions.find((a) => a.id === actionId);
        if (!actObj?.usable) return;
        hoveredActionId = actionId;
        updateTargetPreview();
      });
      btn.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch' || !awaitingHeroUid) return;
        if (hoveredActionId === actionId) {
          hoveredActionId = null;
          updateTargetPreview();
        }
      });
      btn.addEventListener('click', () => {
        if (!awaitingHeroUid) return;
        const actObj = heroActions.find((a) => a.id === actionId);
        if (!actObj) return;
        if (!actObj.usable) {
          feedLine.textContent = `${actObj.name}: ${actObj.disabledReason || 'indisponível neste turno.'}`;
          return;
        }
        playClick();
        selectedActionId = actionId;
        hoveredActionId = null;
        const nextPreview = previewActionTargets(battle, heroUnit, actObj, lockedTargetUid);
        if (!nextPreview.validTargetUids.includes(lockedTargetUid)) {
          lockedTargetUid = nextPreview.primaryTargetUid;
        }
        heroCommandDock.querySelectorAll('.hero-action-btn').forEach((b) => {
          const active = b.dataset.actionId === selectedActionId;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        updateTargetPreview();
      });
    });

    heroCommandDock.querySelector('[data-confirm-action="1"]')?.addEventListener('click', () => {
      if (!awaitingHeroUid) return;
      commitHeroAction(selectedActionId, lockedTargetUid);
    });
  }

  function enterHeroCommandTurn(heroUnit) {
    clearTimer();
    awaitingHeroUid = heroUnit.uid;
    heroActions = getHeroAvailableActions(battle, heroUnit);
    hoveredActionId = null;
    hoveredTargetUid = null;

    const prevUsable = heroActions.find((a) => a.id === selectedActionId && a.usable && a.type !== 'special' && a.type !== 'fruit_special');
    if (prevUsable) {
      selectedActionId = prevUsable.id;
    } else if (heroActions.some((a) => a.id === 'basic' && a.usable)) {
      selectedActionId = 'basic';
    } else {
      const firstUsable = heroActions.find((a) => a.usable);
      selectedActionId = firstUsable ? firstUsable.id : 'basic';
    }

    const activeAct = heroActions.find((a) => a.id === selectedActionId);
    const initPreview = previewActionTargets(battle, heroUnit, activeAct, lockedTargetUid);
    lockedTargetUid = initPreview.validTargetUids.includes(lockedTargetUid)
      ? lockedTargetUid
      : initPreview.primaryTargetUid;

    if (battleScreenEl) battleScreenEl.classList.add('is-awaiting-command');
    if (heroCommandDock) heroCommandDock.classList.remove('is-hidden');
    syncBattleCards();
    renderHeroCommandDock(heroUnit);
    updateTargetPreview();
    feedLine.textContent = `Sua vez! Escolha um ataque e clique em um alvo destacado (ou no botão Usar).`;
  }

  function commitHeroAction(actionId, targetUid) {
    if (!awaitingHeroUid) return;
    const actObj = heroActions.find((a) => a.id === actionId);
    if (!actObj || !actObj.usable) {
      if (actObj?.disabledReason) {
        feedLine.textContent = `${actObj.name}: ${actObj.disabledReason}`;
      }
      return;
    }
    const hero = getHeroUnit(awaitingHeroUid);
    const resolvedPreview = hero ? previewActionTargets(battle, hero, actObj, targetUid) : null;
    const finalTargetUid = resolvedPreview?.primaryTargetUid || targetUid || undefined;
    playClick();
    exitHeroCommandMode();
    runNextStep({ type: actObj.type, targetUid: finalTargetUid });
  }

  function onKeyDown(e) {
    if (destroyed || !awaitingHeroUid) return;
    const tag = (e.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key >= '1' && e.key <= '6') {
      const idx = Number(e.key) - 1;
      const act = heroActions[idx];
      if (!act) return;
      e.preventDefault();
      if (!act.usable) {
        feedLine.textContent = `${act.name}: ${act.disabledReason || 'indisponível.'}`;
        return;
      }
      playClick();
      selectedActionId = act.id;
      hoveredActionId = null;
      const hero = getHeroUnit(awaitingHeroUid);
      if (hero) {
        const nextPreview = previewActionTargets(battle, hero, act, lockedTargetUid);
        if (!nextPreview.validTargetUids.includes(lockedTargetUid)) {
          lockedTargetUid = nextPreview.primaryTargetUid;
        }
      }
      heroCommandDock?.querySelectorAll('.hero-action-btn').forEach((b) => {
        const active = b.dataset.actionId === selectedActionId;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      updateTargetPreview();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commitHeroAction(selectedActionId, lockedTargetUid);
    }
  }

  function destroy() {
    destroyed = true;
    clearTimer();
    for (const ref of cardRefs.values()) {
      if (ref.transformTimer) {
        clearTimeout(ref.transformTimer);
        ref.transformTimer = null;
      }
    }
    window.removeEventListener('keydown', onKeyDown);
  }

  function triggerTransformSpriteIfNeeded(actor, usedMoveSlot, moveFruitId, holdMs) {
    if (!actor || !usedMoveSlot) return false;
    const fruitId = moveFruitId || actor.fruitId;
    const fruit = fruitId ? FRUITS[fruitId] : null;
    if (!fruit?.transformSprite) return false;
    if (!Array.isArray(fruit.transformOn) || !fruit.transformOn.includes(usedMoveSlot)) return false;
    const ref = cardRefs.get(actor.uid);
    if (!ref?.spriteEl || !ref.transformSpriteUrl) return false;
    if (ref.transformTimer) clearTimeout(ref.transformTimer);
    const aura = fruit.transformAuraColor || '#facc15';
    const center = getUnitVisualCenter(actor.uid);
    if (center && vfxLayer) {
      spawnZoanTransformPoof(vfxLayer, center, aura, false);
    }
    ref.spriteEl.src = ref.transformSpriteUrl;
    ref.cardEl.classList.add('is-transformed');
    ref.cardEl.style.setProperty('--transform-scale', String(fruit.transformScale || 1.28));
    ref.cardEl.style.setProperty('--transform-aura', aura);
    ref.transformTimer = setTimeout(() => {
      if (destroyed || !ref.spriteEl) return;
      const revertCenter = getUnitVisualCenter(actor.uid);
      if (revertCenter && vfxLayer) {
        spawnZoanTransformPoof(vfxLayer, revertCenter, aura, true);
      }
      ref.spriteEl.src = ref.baseSpriteUrl || ref.spriteEl.src;
      ref.cardEl.classList.remove('is-transformed');
      ref.transformTimer = null;
    }, Math.max(840, holdMs));
    return true;
  }

  function showBattleOutcome() {
    exitHeroCommandMode();
    if (hudDock) hudDock.classList.add('is-hidden');
    if (promptStrip) promptStrip.classList.add('is-hidden');
    const result = finalizeBattleToRun(run, battle);

    if (battle.isImuRaid || result?.isImuRaid) {
      playSpecial();
      if (actions.onVictorySync) actions.onVictorySync(node, result);
      const rec = result?.imuRecord || run.imuRecord || { damageDealt: 0, turnsSurvived: battle.turnCount || 1, imuHpPctLeft: 100 };
      const mvp = [...(battle.allies || [])].sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0))[0] || null;
      const rogueChoices = (!rec.defeatedImu && Array.isArray(result?.pendingRogueChoices)) ? result.pendingRogueChoices : [];
      const rogueChoiceHtml = rogueChoices.length > 0 ? `
        <div class="rogue-choice-box" data-role="rogue-choice-box">
          <div class="rogue-choice-title">✨ DERROTA PARA IMU — ESCOLHA 1 BÊNÇÃO PERMANENTE PARA A PRÓXIMA RUN</div>
          <div class="rogue-choice-grid">
            ${rogueChoices.map((b) => `
              <button type="button" class="rogue-choice-card" data-pick-rogue="${esc(b.id)}">
                <span class="rogue-choice-cat">${esc(b.icon)} ${esc(b.category)}</span>
                <strong class="rogue-choice-name">${esc(b.name)}</strong>
                <span class="rogue-choice-desc">${esc(b.description)}</span>
              </button>
            `).join('')}
          </div>
          <div class="rogue-choice-status" data-role="rogue-choice-status"></div>
        </div>
      ` : '';
      resultSlot.innerHTML = `
        <div class="battle-result-panel pixel-panel is-victory is-imu-result">
          <div class="imu-result-kicker">👑 FIM DA RAID CONTRA O TRONO VAZIO</div>
          <h2 class="result-title">${rec.defeatedImu ? 'MILAGRE! IMU CAIU!' : 'Batalha Lendária Registrada!'}</h2>
          <div class="imu-result-hero-dmg">
            <span>DANO TOTAL CAUSADO A IMU</span>
            <strong>${esc(formatNumber(rec.damageDealt || 0))}</strong>
          </div>
          <div class="result-rewards-grid is-compact imu-result-grid">
            <div class="reward-box">
              <span class="reward-label">Turnos Sobrevividos</span>
              <strong class="reward-val">${rec.turnsSurvived || 1}</strong>
            </div>
            <div class="reward-box">
              <span class="reward-label">HP Restante de Imu</span>
              <strong class="reward-val">${Number(rec.imuHpPctLeft ?? 100).toFixed(2)}%</strong>
            </div>
            ${mvp ? `
              <div class="reward-box">
                <span class="reward-label">MVP da Raid</span>
                <strong class="reward-val">${esc(mvp.shortName)} (${esc(formatNumber(mvp.damageDealt || 0))})</strong>
              </div>
            ` : ''}
          </div>
          ${rogueChoiceHtml}
          <p class="muted-note">Seu recorde foi gravado no Ranking de Dano ao Imu.</p>
          <div class="result-actions">
            <button type="button" class="btn btn-gold" data-battle-continue="1" ${rogueChoices.length > 0 ? 'disabled' : ''}>${rec.defeatedImu ? '🏆 Abrir o Baú do One Piece!' : 'Ver Resumo Final & Ranking'}</button>
          </div>
        </div>
      `;
      resultSlot.querySelectorAll('[data-pick-rogue]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.pickRogue;
          const granted = grantRogueBuff(id);
          if (!granted.ok) return;
          playSpecial();
          resultSlot.querySelectorAll('[data-pick-rogue]').forEach((b) => {
            b.disabled = true;
            b.classList.toggle('is-picked', b === btn);
          });
          const statusEl = resultSlot.querySelector('[data-role="rogue-choice-status"]');
          if (statusEl) {
            statusEl.textContent = `✅ Bênção "${granted.buff.name}" (Nv ${granted.count}) ativa permanentemente para as próximas runs!`;
          }
          const contBtn = resultSlot.querySelector('[data-battle-continue="1"]');
          if (contBtn) contBtn.disabled = false;
        });
      });
      resultSlot.querySelector('[data-battle-continue="1"]')?.addEventListener('click', () => {
        playClick();
        destroy();
        actions.onFinish(true, true);
      });
      return;
    }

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
          ${ev.gainedStatPoints > 0 ? `
            <div class="result-statpts-chip">⭐ +${ev.gainedStatPoints} PTS</div>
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
          ? (island?.id === 'egghead' ? 'Preparar Raid vs. Imu!' : 'Carta Náutica!')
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
      const isSpecialMove = Boolean(
        step.isSpecialMove ||
        step.usedMoveSlot === 'special' ||
        step.usedMoveSlot === 'fruit_special' ||
        (step.actor.specialMove && step.moveName === step.actor.specialMove.name)
      );
      const hits = step.hits || [];
      const isMultiHit = hits.length > 1;
      const hitStepMs = isMultiHit ? Math.max(60, Math.round((SPEED_DELAYS[speed] || 860) * (isImuRaid ? 0.14 : 0.22))) : 0;
      if (isMultiHit) {
        extraDelayMs = Math.min(isImuRaid ? 620 : 1200, (hits.length - 1) * hitStepMs);
      }

      let transformLeadMs = 0;
      if (step.backlineHold) {
        spawnFloatingText(step.actor.uid, 'SEM ALCANCE', 'tag', -10);
      } else if (!step.skipped) {
        const didTransform = triggerTransformSpriteIfNeeded(
          step.actor,
          step.usedMoveSlot,
          step.moveFruitId,
          (SPEED_DELAYS[speed] || 860) + extraDelayMs + 380
        );
        if (didTransform) {
          transformLeadMs = 420;
          extraDelayMs += transformLeadMs;
        }
        const launchAttackAnim = () => {
          if (destroyed) return;
          animateActorAttack(step.actor, hits[0], step.dmgKind, isSpecialMove);
          if (hits.length > 0 && step.dmgKind !== 'heal') {
            playAttackVfx(
              { vfxLayer, stageWrap, getUnitVisualCenter, triggerScreenShake },
              {
                actor: step.actor,
                hits,
                moveName: step.moveName,
                dmgKind: step.dmgKind,
                usedMoveSlot: step.usedMoveSlot,
                moveFruitId: step.moveFruitId,
                isSpecialMove
              }
            );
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
        };
        if (transformLeadMs > 0) {
          setTimeout(launchAttackAnim, transformLeadMs);
        } else {
          launchAttackAnim();
        }
      } else if (step.dmgKind === 'heal') {
        playHeal();
      }

      for (const tick of step.statusTicks || []) {
        if (tick.healAmount) {
          spawnFloatingText(tick.uid, `+${tick.healAmount}`, 'heal', -14);
        } else if (tick.damage) {
          spawnFloatingText(tick.uid, `-${tick.damage}`, 'dot', -14);
        }
      }

      hits.forEach((hit, hitIdx) => {
        const hitDelay = transformLeadMs + hitIdx * hitStepMs;
        if (hitDelay === 0) {
          triggerHitEffects(step.actor.uid, hit, step.dmgKind, step.actor.type, step.actor.role, { isSpecialMove, isMultiHit, hitIndex: hitIdx });
        } else {
          setTimeout(() => {
            if (destroyed) return;
            if (step.dmgKind !== 'heal' && hitIdx > 0 && hitIdx <= 3) {
              if (isSpecialMove) {
                playSpecial();
              } else {
                playHit(step.dmgKind);
              }
            }
            triggerHitEffects(step.actor.uid, hit, step.dmgKind, step.actor.type, step.actor.role, { isSpecialMove, isMultiHit, hitIndex: hitIdx });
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

    startOrScheduleTurn(extraDelayMs, false);
  }

  function startOrScheduleTurn(extraDelayMs = 0, immediate = false) {
    clearTimer();
    if (destroyed || battle.status !== 'ongoing') return;

    const nextUid = battle.turnQueue?.[0];
    if (shouldPauseForHero(nextUid)) {
      const hero = getHeroUnit(nextUid);
      if (hero) {
        const pauseDelay = extraDelayMs > 0 ? Math.min(480, extraDelayMs + 160) : 0;
        if (pauseDelay > 0) {
          timerId = setTimeout(() => {
            if (!destroyed && battle.status === 'ongoing') {
              enterHeroCommandTurn(hero);
            }
          }, pauseDelay);
        } else {
          enterHeroCommandTurn(hero);
        }
        return;
      }
    }

    const nextAlly = battle.allies.find((a) => a.uid === nextUid && a.hp > 0);
    if (!autoSpecial && nextAlly && nextAlly.will >= 100) {
      awaitingManualSpecialUid = nextAlly.uid;
      syncBattleCards();
      feedLine.textContent = `${nextAlly.shortName} está com Especial pronto! Clique no pirata ou use Ataque Básico.`;
      basicAttackBtn.classList.remove('is-hidden');
      return;
    }

    if (immediate) {
      runNextStep(null);
      return;
    }

    const delay = (SPEED_DELAYS[speed] || 860) + extraDelayMs;
    timerId = setTimeout(() => {
      runNextStep(null);
    }, delay);
  }

  const onUnitPointerEnter = (uid, e) => {
    if (!awaitingHeroUid || e.pointerType === 'touch') return;
    if (!lastHeroPreview?.validTargetUids?.includes(uid)) return;
    hoveredTargetUid = uid;
    updateTargetPreview();
  };

  const onUnitPointerLeave = (uid, e) => {
    if (!awaitingHeroUid || e.pointerType === 'touch') return;
    if (hoveredTargetUid === uid) {
      hoveredTargetUid = null;
      updateTargetPreview();
    }
  };

  const onUnitOrHudClick = (uid) => {
    if (awaitingHeroUid) {
      const hero = getHeroUnit(awaitingHeroUid);
      const actObj = heroActions.find((a) => a.id === selectedActionId);
      if (hero && actObj?.usable) {
        const preview = previewActionTargets(battle, hero, actObj, uid);
        if (!preview.validTargetUids.includes(uid)) {
          if (preview.outOfRangeUids.includes(uid)) {
            feedLine.textContent = 'Inimigo na retaguarda! Derrube a linha de frente ou use um golpe à distância/área.';
            const ref = cardRefs.get(uid);
            if (ref) {
              ref.cardEl.classList.remove('is-target-rejected');
              void ref.cardEl.offsetWidth;
              ref.cardEl.classList.add('is-target-rejected');
              setTimeout(() => ref.cardEl.classList.remove('is-target-rejected'), 300);
            }
          }
          return;
        }
        if (!preview.requiresTargetPick) {
          commitHeroAction(actObj.id, uid);
          return;
        }
        if (lastPointerType === 'touch' && lockedTargetUid !== uid) {
          playClick();
          lockedTargetUid = uid;
          hoveredTargetUid = null;
          updateTargetPreview();
          feedLine.textContent = `${preview.summaryText} — toque de novo ou aperte o botão para confirmar!`;
          return;
        }
        commitHeroAction(actObj.id, uid);
        return;
      }
      return;
    }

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
    const uid = unitEl.dataset.uid;
    unitEl.addEventListener('pointerdown', (e) => { lastPointerType = e.pointerType || 'mouse'; });
    unitEl.addEventListener('pointerenter', (e) => onUnitPointerEnter(uid, e));
    unitEl.addEventListener('pointerleave', (e) => onUnitPointerLeave(uid, e));
    unitEl.addEventListener('click', () => onUnitOrHudClick(uid));
  });
  container.querySelectorAll('.battle-hud-card').forEach((hudEl) => {
    const uid = hudEl.dataset.hudUid;
    hudEl.addEventListener('pointerdown', (e) => { lastPointerType = e.pointerType || 'mouse'; });
    hudEl.addEventListener('pointerenter', (e) => onUnitPointerEnter(uid, e));
    hudEl.addEventListener('pointerleave', (e) => onUnitPointerLeave(uid, e));
    hudEl.addEventListener('click', () => onUnitOrHudClick(uid));
  });

  if (toggleManualBtn) {
    toggleManualBtn.addEventListener('click', () => {
      playClick();
      manualHeroControl = !manualHeroControl;
      writeManualHeroPref(manualHeroControl);
      toggleManualBtn.textContent = manualHeroControl ? '⚔ Manual' : 'Auto';
      toggleManualBtn.className = `btn btn-xs ${manualHeroControl ? 'btn-gold' : 'btn-secondary'}`;
      if (!manualHeroControl && awaitingHeroUid) {
        exitHeroCommandMode();
        syncBattleCards();
        startOrScheduleTurn(0, true);
      } else if (manualHeroControl) {
        feedLine.textContent = 'Controle manual ativado: você comandará seu personagem no próximo turno!';
      }
    });
  }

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

  window.addEventListener('keydown', onKeyDown);

  syncBattleCards();
  const maxTeamLen = Math.max(battle.allies.length, battle.enemies.length);
  const entranceDurationMs = maxTeamLen * 120 + 480;

  setTimeout(() => {
    if (destroyed) return;
    container.querySelectorAll('.arena-unit.is-entering').forEach((el) => el.classList.remove('is-entering'));
  }, entranceDurationMs);

  const conqList = Array.isArray(battle.conquerorOpenings) ? battle.conquerorOpenings : [];
  const conqDurationMs = conqList.length > 0 ? conqList.length * 750 : 0;

  if (conqList.length > 0) {
    conqList.forEach((conqEv, idx) => {
      setTimeout(() => {
        if (destroyed) return;
        const from = getUnitVisualCenter(conqEv.actorUid);
        if (from && vfxLayer) {
          spawnConquerorHakiWave(vfxLayer, stageWrap, from, conqEv.actorName, conqEv.canceled);
        }
        feedLine.textContent = conqEv.canceled
          ? `👑 HAKI DO REI! ${conqEv.actorName} (Nv.${conqEv.level}) colidiu com o Haki do Rei adversário e foi anulado!`
          : `👑 HAKI DO REI! ${conqEv.actorName} (Nv.${conqEv.level}) varreu a arena!`;
        if (!conqEv.canceled && Array.isArray(conqEv.hits)) {
          for (const h of conqEv.hits) {
            triggerHitEffects(conqEv.actorUid, h, 'haki', null);
          }
        }
      }, entranceDurationMs + idx * 750);
    });
  }

  if (battle.openingHits && battle.openingHits.length > 0) {
    if (conqList.length === 0) {
      feedLine.textContent = battle.log[0] || `${battle.openingHits[0].moveName}!`;
    }
    battle.openingHits.forEach((openEv, idx) => {
      setTimeout(() => {
        if (destroyed) return;
        const hitList = Array.isArray(openEv.hits) ? openEv.hits : (openEv.hit ? [openEv.hit] : []);
        for (const h of hitList) {
          triggerHitEffects(openEv.actorUid, h, openEv.dmgKind || 'pierce', null);
        }
      }, entranceDurationMs + conqDurationMs + idx * 220);
    });
  }

  if (battle.status !== 'ongoing') {
    setTimeout(() => {
      if (!destroyed) showBattleOutcome();
    }, entranceDurationMs + conqDurationMs);
  } else {
    timerId = setTimeout(() => {
      startOrScheduleTurn(0, true);
    }, entranceDurationMs + conqDurationMs + 140);
  }

  return { destroy };
}
