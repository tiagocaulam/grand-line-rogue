import { CREW_POOL, ENEMY_POOL, STARTER_IDS, STORY_CREW_IDS, MAYHEM_CREW_IDS } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { SHIP_TIERS, SHIP_STATIONS, FIGUREHEADS } from '../data/ships.js';
import { FLEET_TEMPLATES, FLEET_TEMPLATE_LIST, MAX_FLEET_RANK } from '../data/fleet.js';
import { ROGUE_BUFFS, ROGUE_BUFF_BY_ID } from '../data/rogue_buffs.js';
import { PROTAGONIST_CLASSES } from '../data/classes.js?v=10';
import {
  MAX_MARINE_SHICHIBUKAI,
  isCrewAllowedForFaction,
  isPirateCrewId,
  countMarineShichibukai,
  getMarineRankForRenown,
  applyMarineRenown
} from '../data/factions.js';
import {
  WORLD_NODES,
  createInitialWorldState,
  getAvailableWorldIslandIds,
  getChronicleEffectiveIslandIndex,
  getIslandRevisitCount,
  isSeaUnlocked
} from '../data/world_graph.js';
import {
  DEFAULT_PROTAGONIST_APPEARANCE,
  getCosmeticById,
  getStarterOwnedCosmeticIds,
  getWeaponIdForClass,
  computeProtagonistWardrobeStats
} from '../data/customizer_catalog.js?v=10';
import { createFallbackAvatar } from '../data/assets.js';
import { generateIslandMap } from './map_gen.js';

export const SAVE_KEY = 'glr_save_v1';
export const CHRONICLE_SAVE_KEY = 'glr_save_chronicle_v1';
export const SAVE_VERSION = 1;
export const BOUNTY_RANK_KEY = 'glr_bounty_rank_v1';
export const IMU_RANK_KEY = 'glr_imu_rank_v1';
export const MAYHEM_STARTERS_KEY = 'glr_mayhem_starters_v1';
export const MAX_ACTIVE_CREW = 5;
export const FRONT_LINE_SIZE = 3;
export const BACK_LINE_SIZE = 2;
export const RANGED_DMG_KINDS = new Set(['pierce', 'fire', 'explosive', 'electric', 'dark', 'ice']);

export const SKILL_SLOTS = ['basic', 'tactical', 'fruitBasic', 'classSpecial', 'fruitSpecial'];
export const MAX_SKILL_TIER = 4;
export const SKILL_UPGRADE_COSTS = [120, 220, 360, 560];

export const MAX_EQUIP_UPGRADE_LEVEL = 5;
export const EQUIP_UPGRADE_COSTS = [110, 200, 340, 540, 820];

export const STAT_POINTS_PER_LEVEL = 3;
export const STAT_POINT_GAINS = {
  hp: 18,
  atk: 3.5,
  def: 2.5,
  spd: 2.0,
  wil: 3.0,
  hpTradeoff: { atk: -2.0, def: 4.0, spd: -1.5, wil: -1.5 }
};

export const MAYHEM_RARITY_WEIGHTS = {
  Comum: 48,
  Rara: 30,
  'Épica': 15,
  'Ultra Rara': 5.5,
  'Lendária': 1.5
};

export const MOVE_LEVEL_MILESTONES = [
  { level: 10, tier: 1 },
  { level: 20, tier: 2 },
  { level: 32, tier: 3 },
  { level: 46, tier: 4 }
];

const MOVE_TIER_COSTS = [320, 680, 1250, 2100];
const HAKI_COSTS = {
  armament: 650,
  observation: 650,
  conqueror: 2500
};

export const CONQUEROR_HAKI_REQS = {
  minLevel: 50,
  minTotalDamage: 65000,
  minLevel5Skills: 3
};

let uidCounter = 1;

function nextUid(prefix) {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 10000).toString(36)}`;
}

function getTemplate(charId) {
  return CREW_POOL[charId] || ENEMY_POOL[charId] || null;
}

function normRole(r) {
  return String(r || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function isFighterTemplate(tpl) {
  if (!tpl) return false;
  const r = normRole(tpl.role);
  const c = normRole(tpl.className);
  return r === 'lutador' || c === 'lutador' || r === 'capitao' || r === 'timoneiro' || tpl.id === 'luffy' || tpl.id === 'sanji';
}

function findMemberEntry(run, memberUid) {
  if (!run) return null;
  const crewIdx = (run.crew || []).findIndex((m) => m.uid === memberUid);
  if (crewIdx !== -1) return { list: run.crew, index: crewIdx, member: run.crew[crewIdx], zone: 'crew' };
  const benchIdx = (run.bench || []).findIndex((m) => m.uid === memberUid);
  if (benchIdx !== -1) return { list: run.bench, index: benchIdx, member: run.bench[benchIdx], zone: 'bench' };
  return null;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function xpToNext(level) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  return Math.round(30 * Math.pow(safeLevel, 1.32));
}

/**
 * Verifica se um equipamento possui afinidade com o papel ou classe do personagem.
 * @param {object|string} charOrId Template do personagem, instancia ou id
 * @param {object|string} equipOrId Objeto de equipamento ou id
 * @returns {boolean}
 */
export function isEquipAffinityMatch(charOrId, equipOrId) {
  const char =
    typeof charOrId === 'string'
      ? getTemplate(charOrId)
      : charOrId?.charId
        ? getTemplate(charOrId.charId)
        : charOrId;
  const equip = typeof equipOrId === 'string' ? EQUIPMENTS[equipOrId] : equipOrId;

  if (!char || !equip || !Array.isArray(equip.preferredRoles) || equip.preferredRoles.length === 0) {
    return false;
  }

  const charRoles = new Set([normRole(char.role), normRole(char.className)].filter(Boolean));
  if (isFighterTemplate(char)) {
    charRoles.add('lutador');
  }

  return equip.preferredRoles.some((pref) => charRoles.has(normRole(pref)));
}

export function getEquipCategory(equipOrId) {
  const equip = typeof equipOrId === 'string' ? EQUIPMENTS[equipOrId] : equipOrId;
  if (!equip) return 'armor';
  if (equip.equipCategory === 'weapon' || equip.equipCategory === 'armor') {
    return equip.equipCategory;
  }
  return equip.slot === 'arma' ? 'weapon' : 'armor';
}

export function getEquipCompatibility(charOrId, equipOrId) {
  const equip = typeof equipOrId === 'string' ? EQUIPMENTS[equipOrId] : equipOrId;
  if (!equip) return 'neutral';
  if (isEquipAffinityMatch(charOrId, equip)) return 'affinity';
  const cat = getEquipCategory(equip);
  if (cat === 'weapon' && Array.isArray(equip.preferredRoles) && equip.preferredRoles.length > 0) {
    return 'incompatible';
  }
  return 'neutral';
}

export function getShipSpec(runOrTier = 0) {
  const tier = typeof runOrTier === 'number' ? runOrTier : (runOrTier?.ship?.tier || 0);
  const clamped = clamp(Math.floor(tier || 0), 0, SHIP_TIERS.length - 1);
  return SHIP_TIERS[clamped] || SHIP_TIERS[0];
}

export function getShipCapacity(run) {
  return getShipSpec(run).maxCrew;
}

export function getTotalCrewCount(run) {
  return (run?.crew?.length || 0) + (run?.bench?.length || 0);
}

export function canRecruitIntoShip(run) {
  return getTotalCrewCount(run) < getShipCapacity(run);
}

export function ensureShipState(run) {
  if (!run) return null;
  if (!run.ship || typeof run.ship !== 'object') {
    run.ship = { tier: 0, name: 'Canoa do Bando', figurehead: 'ram', assignments: {}, lastAttackReport: null };
  }
  const spec = getShipSpec(run.ship.tier || 0);
  const targetMaxHp = Math.max(40, Number(spec.maxHullHp || 70));
  if (typeof run.ship.maxHp !== 'number' || run.ship.maxHp <= 0) {
    run.ship.maxHp = targetMaxHp;
  }
  if (typeof run.ship.hp !== 'number' || Number.isNaN(run.ship.hp)) {
    run.ship.hp = run.ship.maxHp;
  } else {
    run.ship.hp = clamp(Math.round(run.ship.hp), 0, run.ship.maxHp);
  }
  if (!run.ship.assignments || typeof run.ship.assignments !== 'object') {
    run.ship.assignments = {};
  }
  if (run.ship.lastAttackReport === undefined) {
    run.ship.lastAttackReport = null;
  }
  return run.ship;
}

export function autoAssignShipStations(run) {
  if (!run) return {};
  ensureShipState(run);
  const spec = getShipSpec(run.ship.tier || 0);
  const unlocked = spec.stations || [];

  const benchList = Array.isArray(run.bench) ? run.bench : [];
  const benchUids = new Set(benchList.map((m) => m.uid));
  const nextAssignments = {};
  const assignedUids = new Set();

  // Mantem atribuicoes validas ja feitas em estacoes desbloqueadas
  for (const stId of unlocked) {
    const uid = run.ship.assignments[stId];
    const member = uid ? benchList.find((m) => m.uid === uid) : null;
    if (member && !member.pinNeutralDeck && !assignedUids.has(uid)) {
      nextAssignments[stId] = uid;
      assignedUids.add(uid);
    }
  }

  // Passo 1: preenche estacoes livres priorizando reservas com papel preferido
  for (const stId of unlocked) {
    if (nextAssignments[stId]) continue;
    const st = SHIP_STATIONS[stId];
    if (!st) continue;
    const preferred = benchList.find((m) => {
      if (m.pinNeutralDeck || assignedUids.has(m.uid)) return false;
      const tpl = getTemplate(m.charId);
      const r = normRole(tpl?.role);
      return (st.preferredRoles || []).some((pr) => normRole(pr) === r);
    });
    if (preferred) {
      nextAssignments[stId] = preferred.uid;
      assignedUids.add(preferred.uid);
    }
  }

  // Passo 2: preenche eventuais estacoes ainda livres com qualquer reserva livre (exceto fixado no conves neutro)
  for (const stId of unlocked) {
    if (nextAssignments[stId]) continue;
    const anyFree = benchList.find((m) => !m.pinNeutralDeck && !assignedUids.has(m.uid) && benchUids.has(m.uid));
    if (anyFree) {
      nextAssignments[stId] = anyFree.uid;
      assignedUids.add(anyFree.uid);
    }
  }

  run.ship.assignments = nextAssignments;
  return nextAssignments;
}

export function assignBenchToStation(run, memberUid, stationId) {
  if (!run?.ship) autoAssignShipStations(run);
  const member = (run.bench || []).find((m) => m.uid === memberUid);
  if (!member) {
    return { ok: false, reason: 'Somente reservas do navio podem ocupar uma cabine.' };
  }

  const unlocked = getShipSpec(run.ship.tier || 0).stations || [];
  for (const key of Object.keys(run.ship.assignments || {})) {
    if (run.ship.assignments[key] === memberUid) {
      delete run.ship.assignments[key];
    }
  }

  if (!stationId || stationId === 'deck') {
    member.pinNeutralDeck = true;
    return { ok: true, stationId: null };
  }

  if (!unlocked.includes(stationId) || !SHIP_STATIONS[stationId]) {
    return { ok: false, reason: 'Cabine ainda não desbloqueada neste navio.' };
  }

  member.pinNeutralDeck = false;
  run.ship.assignments[stationId] = memberUid;
  return { ok: true, stationId };
}

export function getShipStationBonuses(run) {
  const out = {
    healAfterBattlePct: 0,
    atkPct: 0,
    defPct: 0,
    spdPct: 0,
    hpPct: 0,
    critBonus: 0,
    evasionBonus: 0,
    berriesPct: 0,
    willStart: 0,
    skillPowerBonus: 0,
    shipDefPct: 0,
    cureDots: false,
    activeStations: []
  };
  if (!run?.ship) return out;
  const unlocked = getShipSpec(run.ship.tier || 0).stations || [];
  const assignments = run.ship.assignments || {};
  const benchList = Array.isArray(run.bench) ? run.bench : [];

  for (const stId of unlocked) {
    const uid = assignments[stId];
    const member = uid ? benchList.find((m) => m.uid === uid) : null;
    const st = SHIP_STATIONS[stId];
    if (!member || !st) continue;
    const tpl = getTemplate(member.charId);
    const r = normRole(tpl?.role);
    const matched = (st.preferredRoles || []).some((pr) => normRole(pr) === r);
    const mult = matched ? 1.0 : 0.45;
    const b = st.bonus || {};
    if (b.healAfterBattlePct) out.healAfterBattlePct += b.healAfterBattlePct * mult;
    if (b.atkPct) out.atkPct += b.atkPct * mult;
    if (b.defPct) out.defPct += b.defPct * mult;
    if (b.spdPct) out.spdPct += b.spdPct * mult;
    if (b.hpPct) out.hpPct += b.hpPct * mult;
    if (b.critBonus) out.critBonus += b.critBonus * mult;
    if (b.evasionBonus) out.evasionBonus += b.evasionBonus * mult;
    if (b.berriesPct) out.berriesPct += b.berriesPct * mult;
    if (b.willStart) out.willStart += Math.round(b.willStart * mult);
    if (b.skillPowerBonus) out.skillPowerBonus += b.skillPowerBonus * mult;
    if (b.shipDefPct) out.shipDefPct += b.shipDefPct * mult;
    if (b.cureDots && matched) out.cureDots = true;
    out.activeStations.push({
      stationId: stId,
      memberUid: uid,
      memberName: tpl?.shortName || tpl?.name || member.charId,
      memberRole: tpl?.role || 'Pirata',
      memberLevel: member.level || 1,
      matched,
      mult,
      shortBonus: st.shortBonus || '',
      description: st.description || ''
    });
  }
  return out;
}

const SHIP_DEF_ROLE_MULT = {
  timoneiro: 1.45,
  lutador: 1.30,
  espadachim: 1.30,
  capitao: 1.30,
  atirador: 1.20
};

export function computeShipDefense(run) {
  if (!run) {
    return {
      defensePower: 0,
      threatExpected: 40,
      mitigationPct: 0,
      defenderCount: 0,
      defenders: [],
      statusLabel: 'Desprotegido'
    };
  }
  ensureShipState(run);
  const benchList = Array.isArray(run.bench) ? run.bench : [];
  const synergies = computeCrewSynergies(run.crew || [], benchList);
  const shipBonuses = getShipStationBonuses(run);
  const defenders = [];
  let rawDefensePower = 0;

  for (const member of benchList) {
    const tpl = getTemplate(member.charId);
    const stats = computeCharacterStats(member, { crew: run.crew || [], bench: benchList, synergies, shipBonuses });
    const roleKey = normRole(tpl?.role);
    const roleMult = SHIP_DEF_ROLE_MULT[roleKey] || 1.0;
    const basePower = stats.atk * 1.4 + stats.def * 1.2 + stats.maxHp * 0.18;
    const power = Math.round(basePower * roleMult);
    rawDefensePower += power;
    defenders.push({
      uid: member.uid,
      name: tpl?.shortName || tpl?.name || member.charId,
      role: tpl?.role || 'Pirata',
      level: member.level || 1,
      power
    });
  }

  defenders.sort((a, b) => b.power - a.power);
  const stationDefPct = Number(shipBonuses.shipDefPct || 0);
  const helmsmanBonus = Number(synergies.summary?.shipHullMitigationBonus || 0);
  const defensePower = Math.round(rawDefensePower * (1 + stationDefPct));
  const threatExpected = 40 + (run.islandIndex || 0) * 18;
  const baseMitigation = defensePower > 0 ? (defensePower / (defensePower + threatExpected)) * 0.78 : 0;
  const mitigationPct = clamp(baseMitigation + stationDefPct * 0.35 + helmsmanBonus * 0.60, 0, 0.75);

  let statusLabel = 'Desprotegido';
  if (mitigationPct >= 0.55) statusLabel = 'Fortaleza Naval';
  else if (mitigationPct >= 0.32) statusLabel = 'Protegido';
  else if (mitigationPct >= 0.14) statusLabel = 'Vulnerável';

  return {
    defensePower,
    threatExpected,
    mitigationPct,
    defenderCount: defenders.length,
    defenders,
    statusLabel
  };
}

export function getShipRepairCost(run) {
  if (!run) return 0;
  const ship = ensureShipState(run);
  const missingHp = Math.max(0, (ship.maxHp || 70) - (ship.hp || 0));
  if (missingHp <= 0) return 0;
  const synergies = computeCrewSynergies(run.crew || [], run.bench || []);
  const tierMult = 1 + (ship.tier || 0) * 0.30;
  const roleMult = synergies.helmsman ? 3.4 : 5.0;
  return Math.max(120, Math.round(missingHp * roleMult * tierMult));
}

export function repairShipHull(run) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  const ship = ensureShipState(run);
  const missing = Math.max(0, (ship.maxHp || 70) - (ship.hp || 0));
  if (missing <= 0) {
    return { ok: false, reason: 'O casco do navio já está em 100%.' };
  }
  const cost = getShipRepairCost(run);
  if ((run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${cost} ฿).` };
  }
  run.berries -= cost;
  ship.hp = ship.maxHp;
  ship.lastAttackReport = null;
  return { ok: true, restored: missing, cost, hp: ship.hp, maxHp: ship.maxHp };
}

export function upgradeShip(run) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  ensureShipState(run);
  const curTier = run.ship.tier || 0;
  const nextSpec = SHIP_TIERS[curTier + 1];
  if (!nextSpec) {
    return { ok: false, reason: 'Seu navio já está no nível máximo!' };
  }
  if ((run.berries || 0) < nextSpec.price) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${nextSpec.price} ฿).` };
  }
  run.berries -= nextSpec.price;
  run.ship.tier = nextSpec.tier;
  run.ship.maxHp = nextSpec.maxHullHp || 110;
  run.ship.hp = run.ship.maxHp;
  run.ship.lastAttackReport = null;
  autoAssignShipStations(run);
  return { ok: true, ship: nextSpec, cost: nextSpec.price };
}

export function customizeShip(run, { name, figurehead } = {}) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  if (!run.ship) autoAssignShipStations(run);
  if (typeof name === 'string') {
    const clean = name.replace(/\s+/g, ' ').trim().slice(0, 26);
    if (clean) run.ship.name = clean;
  }
  if (figurehead && FIGUREHEADS[figurehead]) {
    run.ship.figurehead = figurehead;
  }
  return { ok: true, ship: run.ship };
}

export function getShipFleetCapacity(run) {
  const tier = Math.max(0, Math.min(SHIP_TIERS.length - 1, Math.floor(run?.ship?.tier || 0)));
  return SHIP_TIERS[tier]?.maxFleet || 0;
}

export function ensureFleetState(run) {
  if (!run) return [];
  if (!Array.isArray(run.fleet)) run.fleet = [];
  return run.fleet;
}

export function recruitFleetUnit(run, templateId, { free = false } = {}) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  ensureShipState(run);
  const fleet = ensureFleetState(run);
  const cap = getShipFleetCapacity(run);
  if (cap <= 0) {
    return { ok: false, reason: 'Evolua o navio até o Galeão Real (Nível 5) para liberar frotas de capangas.' };
  }
  if (fleet.length >= cap) {
    return { ok: false, reason: `Frota cheia (${fleet.length}/${cap}). Evolua o navio ou dispense um esquadrão.` };
  }
  const tpl = FLEET_TEMPLATES[templateId] || FLEET_TEMPLATE_LIST[0];
  if (!tpl) return { ok: false, reason: 'Esquadrão inválido.' };
  const cost = free ? 0 : (tpl.cost || 1200);
  if (!free && (run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${cost} ฿).` };
  }
  if (!free) run.berries -= cost;
  const unit = {
    uid: nextUid('fleet'),
    templateId: tpl.id,
    name: tpl.name,
    shortName: tpl.shortName,
    role: tpl.role,
    type: tpl.type,
    spriteId: tpl.spriteId,
    rank: 1
  };
  fleet.push(unit);
  return { ok: true, unit, cost };
}

export function upgradeFleetUnit(run, uid) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  const fleet = ensureFleetState(run);
  const unit = fleet.find((f) => f.uid === uid);
  if (!unit) return { ok: false, reason: 'Esquadrão não encontrado.' };
  const curRank = Math.max(1, unit.rank || 1);
  if (curRank >= MAX_FLEET_RANK) {
    return { ok: false, reason: 'Esquadrão já está no rank máximo!' };
  }
  const cost = 850 * curRank;
  if ((run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${cost} ฿).` };
  }
  run.berries -= cost;
  unit.rank = curRank + 1;
  return { ok: true, unit, cost };
}

export function dismissFleetUnit(run, uid) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  const fleet = ensureFleetState(run);
  const idx = fleet.findIndex((f) => f.uid === uid);
  if (idx < 0) return { ok: false, reason: 'Esquadrão não encontrado.' };
  const [removed] = fleet.splice(idx, 1);
  return { ok: true, removed };
}

export function getFleetPassiveBonuses(run) {
  const fleet = Array.isArray(run?.fleet) ? run.fleet : [];
  if (!fleet.length) return { count: 0, totalRank: 0, atkPct: 0, hpPct: 0 };
  const totalRank = fleet.reduce((sum, f) => sum + Math.max(1, f.rank || 1), 0);
  return {
    count: fleet.length,
    totalRank,
    atkPct: Math.min(0.24, totalRank * 0.015),
    hpPct: Math.min(0.24, totalRank * 0.015)
  };
}

export function tryRecruitFleetFromBoss(run, rng = Math.random) {
  if (!run) return null;
  const fleet = ensureFleetState(run);
  const cap = getShipFleetCapacity(run);
  if (cap <= 0 || fleet.length >= cap) return null;
  const roll = typeof rng === 'function' ? rng() : Math.random();
  if (roll > 0.65) return null;
  const tpl = FLEET_TEMPLATE_LIST[Math.floor((typeof rng === 'function' ? rng() : Math.random()) * FLEET_TEMPLATE_LIST.length)];
  if (!tpl) return null;
  const res = recruitFleetUnit(run, tpl.id, { free: true });
  return res.ok ? res.unit : null;
}

const FLEET_HORDE_PRICES = [25000, 45000, 75000, 115000, 165000, 225000, 295000];

export function getFleetHordeCount(run) {
  return Math.max(0, Math.floor(Number(run?.fleetHordeTier || 0))) * 100;
}

export function getFleetHordeLabel(run) {
  return run?.faction === 'marine' ? 'Marinheiros' : 'Capangas';
}

export function getNextFleetHordeUpgrade(run) {
  const curTier = Math.max(0, Math.floor(Number(run?.fleetHordeTier || 0)));
  const nextTier = curTier + 1;
  const basePrice = curTier < FLEET_HORDE_PRICES.length
    ? FLEET_HORDE_PRICES[curTier]
    : 295000 + (nextTier - FLEET_HORDE_PRICES.length) * 80000;
  const discountMult = computeRogueBuffBonuses(run).hordeDiscountMult || 1;
  const price = Math.max(1000, Math.round(basePrice * discountMult));
  return {
    curTier,
    nextTier,
    curCount: curTier * 100,
    nextCount: nextTier * 100,
    added: 100,
    price,
    label: getFleetHordeLabel(run)
  };
}

export function upgradeFleetHorde(run) {
  if (!run) return { ok: false, reason: 'Run inválida.' };
  ensureShipState(run);
  const maxShipTier = SHIP_TIERS.length - 1;
  if ((run.ship?.tier || 0) < maxShipTier) {
    return { ok: false, reason: `Alcance primeiro o navio máximo (${SHIP_TIERS[maxShipTier].name}).` };
  }
  const next = getNextFleetHordeUpgrade(run);
  if ((run.berries || 0) < next.price) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${next.price} ฿).` };
  }
  run.berries -= next.price;
  run.fleetHordeTier = next.nextTier;
  return { ok: true, tier: next.nextTier, count: next.nextCount, cost: next.price, label: next.label };
}

/**
 * Calcula as sinergias ativas de toda a tripulacao do navio (titulares + reserva do conves).
 * Retorna um Array de sinergias ativas com propriedades booleanas e `.summary` anexados.
 * @param {Array} activeCrew Lista de tripulantes titulares
 * @param {Array} bench Lista de tripulantes na reserva do conves
 */
export function computeCrewSynergies(activeCrew = [], bench = []) {
  const activeListMembers = Array.isArray(activeCrew) ? activeCrew.filter(Boolean) : [];
  const benchListMembers = Array.isArray(bench) ? bench.filter(Boolean) : [];

  const counts = {
    navigator: { active: 0, bench: 0 },
    helmsman: { active: 0, bench: 0 },
    cook: { active: 0, bench: 0 },
    doctor: { active: 0, bench: 0 },
    sniper: { active: 0, bench: 0 },
    swordsmen: { active: 0, bench: 0 },
    fighters: { active: 0, bench: 0 },
    strawhats: { active: 0, bench: 0 },
    armament: { active: 0, bench: 0 },
    observation: { active: 0, bench: 0 },
    conqueror: { active: 0, bench: 0 }
  };

  const countCrewMember = (member, zone) => {
    const tpl = getTemplate(member.charId);
    if (!tpl) return;
    const role = normRole(tpl.role);
    if (role === 'navegador') counts.navigator[zone] += 1;
    if (role === 'timoneiro') counts.helmsman[zone] += 1;
    if (role === 'cozinheiro') counts.cook[zone] += 1;
    if (role === 'medico') counts.doctor[zone] += 1;
    if (role === 'atirador') counts.sniper[zone] += 1;
    if (role === 'espadachim') counts.swordsmen[zone] += 1;
    if (isFighterTemplate(tpl)) counts.fighters[zone] += 1;
    if (tpl.isStrawHat) counts.strawhats[zone] += 1;
    if (member?.haki?.armament) counts.armament[zone] += 1;
    if (member?.haki?.observation) counts.observation[zone] += 1;
    if (member?.haki?.conqueror) counts.conqueror[zone] += 1;
  };

  for (const m of activeListMembers) countCrewMember(m, 'active');
  for (const m of benchListMembers) countCrewMember(m, 'bench');

  const navCount = counts.navigator.active + counts.navigator.bench;
  const helmsmanCount = counts.helmsman.active + counts.helmsman.bench;
  const cookCount = counts.cook.active + counts.cook.bench;
  const doctorCount = counts.doctor.active + counts.doctor.bench;
  const sniperCount = counts.sniper.active + counts.sniper.bench;
  const swordsmanCount = counts.swordsmen.active + counts.swordsmen.bench;
  const fighterCount = counts.fighters.active + counts.fighters.bench;
  const strawHatCount = counts.strawhats.active + counts.strawhats.bench;
  const armamentCount = counts.armament.active + counts.armament.bench;
  const observationCount = counts.observation.active + counts.observation.bench;
  const conquerorCount = counts.conqueror.active + counts.conqueror.bench;

  const summary = {
    cook: cookCount >= 1,
    navigator: navCount >= 1,
    helmsman: helmsmanCount >= 1,
    doctor: doctorCount >= 1,
    sniper: sniperCount >= 1,
    swordsmen: swordsmanCount >= 2,
    fighters: fighterCount >= 2,
    strawhats: strawHatCount >= 2,
    cookCount,
    navigatorCount: navCount,
    helmsmanCount,
    doctorCount,
    sniperCount,
    swordsmanCount,
    fighterCount,
    strawHatCount,
    armamentCount,
    observationCount,
    conquerorCount,
    berriesBonusPct: navCount >= 1 ? 0.25 : 0,
    spdBonusPct: (navCount >= 1 ? 0.08 : 0) + (helmsmanCount >= 1 ? 0.08 : 0),
    shipHullMitigationBonus: helmsmanCount >= 1 ? 0.25 : 0,
    cookHealPct: cookCount >= 2 ? 0.07 : cookCount >= 1 ? 0.04 : 0,
    tavernDiscountPct: cookCount >= 2 ? 0.20 : cookCount >= 1 ? 0.10 : 0,
    healMult: doctorCount >= 1 ? 1.15 : 1.0,
    hpBonusPct: doctorCount >= 1 ? 0.10 : 0,
    cureDotsAfterBattle: doctorCount >= 1,
    evasionBonus: (sniperCount >= 1 ? 0.03 : 0) + (helmsmanCount >= 1 ? 0.03 : 0),
    swordsmanCritBonus: swordsmanCount >= 2 ? 0.08 : swordsmanCount === 1 ? 0.04 : 0,
    swordsmanAtkPct: swordsmanCount >= 2 ? 0.08 : 0,
    fighterHpPct: fighterCount >= 2 ? 0.08 : 0,
    willGainPct: fighterCount >= 2 ? 0.15 : 0,
    strawHatAllPct: strawHatCount >= 4 ? 0.12 : strawHatCount >= 2 ? 0.08 : 0,
    // Sinergias avançadas de Build (Endgame / Imu)
    lifestealPct: doctorCount >= 3 ? 0.14 : 0,
    bleedBonusMult: swordsmanCount >= 3 ? 1.55 : 1.0,
    bleedExtraChance: swordsmanCount >= 3 ? 0.08 : 0,
    fighterArmorPenPct: fighterCount >= 3 ? 0.15 : 0,
    critDamageBonus: sniperCount >= 3 ? 0.22 : 0,
    observationEvasionBonus: observationCount >= 3 ? 0.08 : 0,
    observationCritBonus: observationCount >= 3 ? 0.08 : 0,
    bossDamageMult: armamentCount >= 3 ? 1.18 : 1.0
  };

  const activeList = [];

  if (summary.cook) {
    activeList.push({
      id: 'cook',
      name: cookCount >= 2 ? 'Cozinha do Baratie (2+)' : 'Cozinheiro de Bordo',
      description:
        cookCount >= 2
          ? 'Restaura +7% de HP apos batalhas e garante desconto na Taverna.'
          : 'Restaura +4% de HP da equipe ao fim de cada batalha e desconto na Taverna.',
      active: true,
      count: cookCount,
      fromBench: counts.cook.bench > 0
    });
  }
  if (summary.navigator) {
    activeList.push({
      id: 'navigator',
      name: 'Olhar de Navegadora',
      description: 'Concede +25% Berries em batalhas/eventos e +8% VEL para todo o bando.',
      active: true,
      count: navCount,
      fromBench: counts.navigator.bench > 0
    });
  }
  if (summary.helmsman) {
    activeList.push({
      id: 'helmsman',
      name: 'Timoneiro Mestre',
      description: '+8% VEL, +3% Esquiva e reduz em 25% o dano sofrido pelo casco do navio.',
      active: true,
      count: helmsmanCount,
      fromBench: counts.helmsman.bench > 0
    });
  }
  if (summary.doctor) {
    activeList.push({
      id: 'doctor',
      name: 'Médico do Bando',
      description: '+15% eficácia em curas no Especial, +10% HP máximo e limpa queimadura/sangramento pós-luta.',
      active: true,
      count: doctorCount,
      fromBench: counts.doctor.bench > 0
    });
  }
  if (summary.sniper) {
    activeList.push({
      id: 'sniper',
      name: 'Cobertura de Atirador',
      description: 'Disparo gratuito na abertura do combate e +3% esquiva para todo o bando.',
      active: true,
      count: sniperCount,
      fromBench: counts.sniper.bench > 0
    });
  }
  if (swordsmanCount >= 1) {
    activeList.push({
      id: 'swordsmen',
      name: swordsmanCount >= 2 ? 'Dupla de Espadachins' : 'Corte de Espadachim',
      description:
        swordsmanCount >= 2
          ? 'Espadachins recebem +8% chance critica e +8% ATQ.'
          : 'Espadachins recebem +4% chance critica (+8% e +8% ATQ com 2+ espadachins).',
      active: true,
      count: swordsmanCount,
      fromBench: counts.swordsmen.bench > 0
    });
  }
  if (summary.fighters) {
    activeList.push({
      id: 'fighters',
      name: 'Espirito de Lutadores',
      description: 'Lutadores recebem +8% HP maximo e +15% ganho de Vontade por golpe.',
      active: true,
      count: fighterCount,
      fromBench: counts.fighters.bench > 0
    });
  }
  if (summary.strawhats) {
    activeList.push({
      id: 'strawhats',
      name: strawHatCount >= 4 ? 'Bando do Chapeu de Palha (4+)' : 'Lacos do Chapeu de Palha',
      description: `Concede +${Math.round(summary.strawHatAllPct * 100)}% em todos os atributos base da tripulacao.`,
      active: true,
      count: strawHatCount,
      fromBench: counts.strawhats.bench > 0
    });
  }
  if (doctorCount >= 3) {
    activeList.push({
      id: 'build_doctors_3',
      name: 'Pacto Médico (3+)',
      description: 'Build Endgame: toda a tripulação ganha +14% de Roubo de Vida (Lifesteal) em qualquer ataque.',
      active: true,
      count: doctorCount,
      fromBench: counts.doctor.bench > 0
    });
  }
  if (swordsmanCount >= 3) {
    activeList.push({
      id: 'build_swordsmen_3',
      name: 'Lâminas Sanguinárias (3+)',
      description: 'Build Endgame: +55% dano de Sangramento e +8% chance extra de causar Sangramento.',
      active: true,
      count: swordsmanCount,
      fromBench: counts.swordsmen.bench > 0
    });
  }
  if (fighterCount >= 3) {
    activeList.push({
      id: 'build_fighters_3',
      name: 'Vontade Indomável (3+)',
      description: 'Build Endgame: golpes da tripulação ignoram 15% da DEF inimiga.',
      active: true,
      count: fighterCount,
      fromBench: counts.fighters.bench > 0
    });
  }
  if (sniperCount >= 3) {
    activeList.push({
      id: 'build_snipers_3',
      name: 'Artilharia Pesada (3+)',
      description: 'Build Endgame: +22% multiplicador de dano Crítico para toda a tripulação.',
      active: true,
      count: sniperCount,
      fromBench: counts.sniper.bench > 0
    });
  }
  if (observationCount >= 3) {
    activeList.push({
      id: 'build_observation_3',
      name: 'Visão do Futuro (3+ Obs.)',
      description: 'Build Haki: +8% Esquiva e +8% Crítico para todo o bando.',
      active: true,
      count: observationCount,
      fromBench: counts.observation.bench > 0
    });
  }
  if (armamentCount >= 3) {
    activeList.push({
      id: 'build_armament_3',
      name: 'Punhos de Aço Negro (3+ Arm.)',
      description: 'Build Haki: +18% de dano contra Chefes e contra Imu.',
      active: true,
      count: armamentCount,
      fromBench: counts.armament.bench > 0
    });
  }

  activeList.summary = summary;
  activeList.cook = summary.cook;
  activeList.navigator = summary.navigator;
  activeList.helmsman = summary.helmsman;
  activeList.doctor = summary.doctor;
  activeList.sniper = summary.sniper;
  activeList.swordsmen = summary.swordsmen;
  activeList.fighters = summary.fighters;
  activeList.strawhats = summary.strawhats;
  return activeList;
}

function resolveSynergySummary(crewOrOpts = null, benchArg = []) {
  if (!crewOrOpts) return {};
  if (Array.isArray(crewOrOpts)) {
    return computeCrewSynergies(crewOrOpts, benchArg).summary;
  }
  if (typeof crewOrOpts === 'object') {
    if (crewOrOpts.synergies) {
      const syn = crewOrOpts.synergies;
      return syn.summary || syn;
    }
    if (Array.isArray(crewOrOpts.crew) || Array.isArray(crewOrOpts.bench)) {
      return computeCrewSynergies(crewOrOpts.crew || [], crewOrOpts.bench || []).summary;
    }
    if (crewOrOpts.summary) {
      return crewOrOpts.summary;
    }
    // Compatibilidade com objeto legado { strawHatActive, swordsmenActive } ou summary direto
    if (
      'strawHatAllPct' in crewOrOpts ||
      'hpBonusPct' in crewOrOpts ||
      'swordsmanCritBonus' in crewOrOpts
    ) {
      return crewOrOpts;
    }
    const strawHatActive = Boolean(crewOrOpts.strawHatActive || crewOrOpts.strawhats);
    const swordsmenActive = Boolean(crewOrOpts.swordsmenActive || crewOrOpts.swordsmen);
    return {
      strawHatAllPct: strawHatActive ? 0.08 : 0,
      swordsmanAtkPct: swordsmenActive ? 0.08 : 0,
      swordsmanCritBonus: swordsmenActive ? 0.15 : 0
    };
  }
  return {};
}

/**
 * Calcula atributos efetivos de um tripulante somando nivel, Akuma no Mi, equipamento (e afinidade), Haki e sinergias.
 * Aceita `(member, run.crew, run.bench)`, `(member, { crew, bench, synergies })` ou `(member, run.crew)`.
 * @param {object} member Instancia do tripulante
 * @param {Array|object|null} crewOrOpts Contexto da tripulacao ou opcoes
 * @param {Array} benchArg Reserva do conves opcional
 */
export function getEquipUpgradeLevel(_run, _equipId) {
  return 0;
}

export function getEquipUpgradeCost(level = 0) {
  const safe = Math.max(0, Math.floor(Number(level || 0)));
  if (safe >= MAX_EQUIP_UPGRADE_LEVEL) return null;
  return EQUIP_UPGRADE_COSTS[safe] ?? 820;
}

export function getScaledEquipmentStats(eq, level = 0) {
  const base = eq?.stats || {};
  const lvl = clamp(Math.floor(Number(level || 0)), 0, MAX_EQUIP_UPGRADE_LEVEL);
  if (lvl <= 0) {
    return { ...base };
  }
  const mult = 1 + 0.16 * lvl;
  const out = {};
  for (const [k, v] of Object.entries(base)) {
    if (typeof v === 'number' && /(Flat|Pct|Bonus|Power|Splash)$/.test(k)) {
      if (k.endsWith('Flat')) {
        out[k] = Math.round(v * mult);
      } else {
        out[k] = Number((v * mult).toFixed(4));
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function syncEquipBonusesToMembers(run) {
  if (!run) return;
  const all = [...(run.crew || []), ...(run.bench || [])];
  for (const m of all) {
    m.weaponLevel = m.weaponId ? getEquipUpgradeLevel(run, m.weaponId) : 0;
    m.armorLevel = m.armorId ? getEquipUpgradeLevel(run, m.armorId) : 0;
    if (m.charId === 'custom_hero' && run.protagonist?.appearance) {
      m.wardrobeGearStats = computeProtagonistWardrobeStats(
        run.protagonist.appearance,
        run.protagonistWeaponLevel || 0
      );
    }
  }
}

export function ensureMemberSkillLevels(member) {
  if (!member || typeof member !== 'object') {
    return { basic: 0, tactical: 0, fruitBasic: 0, classSpecial: 0, fruitSpecial: 0 };
  }
  const baseClassTier = clamp(Math.floor(member.moveTier || 0), 0, MAX_SKILL_TIER);
  if (!member.skillLevels || typeof member.skillLevels !== 'object') {
    member.skillLevels = {
      basic: 0,
      tactical: 0,
      fruitBasic: 0,
      classSpecial: baseClassTier,
      fruitSpecial: 0
    };
  } else {
    member.skillLevels.basic = clamp(Math.floor(member.skillLevels.basic || 0), 0, MAX_SKILL_TIER);
    member.skillLevels.tactical = clamp(Math.floor(member.skillLevels.tactical || 0), 0, MAX_SKILL_TIER);
    member.skillLevels.fruitBasic = clamp(Math.floor(member.skillLevels.fruitBasic || 0), 0, MAX_SKILL_TIER);
    member.skillLevels.classSpecial = clamp(
      Math.max(baseClassTier, Math.floor(member.skillLevels.classSpecial || 0)),
      0,
      MAX_SKILL_TIER
    );
    member.skillLevels.fruitSpecial = clamp(Math.floor(member.skillLevels.fruitSpecial || 0), 0, MAX_SKILL_TIER);
  }
  member.moveTier = member.skillLevels.classSpecial;
  return member.skillLevels;
}

export function computeCharacterStats(member, crewOrOpts = null, benchArg = []) {
  const tpl = getTemplate(member?.charId);
  if (!tpl) {
    return {
      maxHp: 50,
      atk: 10,
      def: 8,
      spd: 10,
      wil: 10,
      critChance: 0.05,
      evasion: 0.03,
      hasHaki: false,
      hasArmamentHaki: false,
      hasObservationHaki: false,
      seastoneAttack: false,
      berryBonus: 0,
      skillPowerBonus: 0,
      splashPct: 0,
      equipAffinityActive: false,
      willGainBonusPct: 0,
      healBonusPct: 0,
      dmgKind: 'impact',
      fruit: null,
      item: null
    };
  }

  const runCtx = crewOrOpts && !Array.isArray(crewOrOpts) && (crewOrOpts.equipLevels || crewOrOpts.protagonist)
    ? crewOrOpts
    : null;
  const synSummary = resolveSynergySummary(crewOrOpts, benchArg);
  const shipBonuses =
    crewOrOpts?.shipBonuses ||
    (crewOrOpts?.ship ? getShipStationBonuses(crewOrOpts) : null) ||
    {};
  const level = Math.max(1, Number(member.level || 1));
  const fruit = member.fruitId ? FRUITS[member.fruitId] || null : null;

  // Suporta slots duplos (weaponId + armorId) e objeto legado (equipId)
  const legacyEquip = member.equipId ? EQUIPMENTS[member.equipId] || null : null;
  const legacyCat = legacyEquip ? getEquipCategory(legacyEquip) : null;
  const weapon = member.weaponId
    ? EQUIPMENTS[member.weaponId] || null
    : (legacyCat === 'weapon' ? legacyEquip : null);
  const armor = member.armorId
    ? EQUIPMENTS[member.armorId] || null
    : (legacyCat === 'armor' ? legacyEquip : null);

  const wLvl = weapon
    ? (runCtx ? getEquipUpgradeLevel(runCtx, weapon.id) : clamp(Math.floor(member.weaponLevel || 0), 0, MAX_EQUIP_UPGRADE_LEVEL))
    : 0;
  const aLvl = armor
    ? (runCtx ? getEquipUpgradeLevel(runCtx, armor.id) : clamp(Math.floor(member.armorLevel || 0), 0, MAX_EQUIP_UPGRADE_LEVEL))
    : 0;

  const fp = fruit?.passive || {};
  const ws = weapon ? getScaledEquipmentStats(weapon, wLvl) : {};
  const as = armor ? getScaledEquipmentStats(armor, aLvl) : {};
  const weaponCompat = weapon ? getEquipCompatibility(tpl, weapon) : 'neutral';
  const armorCompat = armor ? getEquipCompatibility(tpl, armor) : 'neutral';
  const wcb = weaponCompat === 'affinity' ? weapon?.classBonus || {} : {};
  const acb = armorCompat === 'affinity' ? armor?.classBonus || {} : {};
  const equipAffinityActive = weaponCompat === 'affinity' || armorCompat === 'affinity';

  let hp = tpl.baseStats.hp + (level - 1) * tpl.growth.hp;
  let atk = tpl.baseStats.atk + (level - 1) * tpl.growth.atk;
  let def = tpl.baseStats.def + (level - 1) * tpl.growth.def;
  let spd = tpl.baseStats.spd + (level - 1) * tpl.growth.spd;
  let wil = tpl.baseStats.wil + (level - 1) * tpl.growth.wil;

  // Pontos de atributo alocados (manuais para custom_hero; automáticos por classe para demais tripulantes)
  if (member.allocatedStats) {
    const al = member.allocatedStats;
    const tr = STAT_POINT_GAINS.hpTradeoff || {};
    const hpFromPts = Math.max(0, Number(al.hp || 0)) * STAT_POINT_GAINS.hp;
    const hpTrade =
      Math.max(0, Number(al.atk || 0)) * (tr.atk || 0) +
      Math.max(0, Number(al.def || 0)) * (tr.def || 0) +
      Math.max(0, Number(al.spd || 0)) * (tr.spd || 0) +
      Math.max(0, Number(al.wil || 0)) * (tr.wil || 0);
    const minBaseHp = Math.max(30, Math.round(hp * 0.45));
    hp = Math.max(minBaseHp, hp + hpFromPts + hpTrade);
    atk += Math.max(0, Number(al.atk || 0)) * STAT_POINT_GAINS.atk;
    def += Math.max(0, Number(al.def || 0)) * STAT_POINT_GAINS.def;
    spd += Math.max(0, Number(al.spd || 0)) * STAT_POINT_GAINS.spd;
    wil += Math.max(0, Number(al.wil || 0)) * STAT_POINT_GAINS.wil;
  }

  // Multiplicadores de Akuma no Mi
  hp *= fp.hpMult || 1;
  atk *= fp.atkMult || 1;
  def *= fp.defMult || 1;
  spd *= fp.spdMult || 1;
  wil *= fp.wilMult || 1;

  // Bonus planos de Arma + Vestimenta + afinidades de classe
  hp += (ws.hpFlat || 0) + (wcb.hpFlat || 0) + (as.hpFlat || 0) + (acb.hpFlat || 0);
  atk += (ws.atkFlat || 0) + (wcb.atkFlat || 0) + (as.atkFlat || 0) + (acb.atkFlat || 0);
  def += (ws.defFlat || 0) + (wcb.defFlat || 0) + (as.defFlat || 0) + (acb.defFlat || 0);
  spd += (ws.spdFlat || 0) + (wcb.spdFlat || 0) + (as.spdFlat || 0) + (acb.spdFlat || 0);
  wil += (ws.wilFlat || 0) + (wcb.wilFlat || 0) + (as.wilFlat || 0) + (acb.wilFlat || 0);

  // Bonus de trajes e arma do Alfaiate para o protagonista criado
  if (member.charId === 'custom_hero') {
    const wg = runCtx?.protagonist?.appearance
      ? computeProtagonistWardrobeStats(runCtx.protagonist.appearance, 0)
      : (member.wardrobeGearStats || null);
    if (wg) {
      hp += wg.hp || 0;
      atk += wg.atk || 0;
      def += wg.def || 0;
      spd += wg.spd || 0;
      wil += wg.wil || 0;
    }
  }

  // Debuff por arma incompativel com a classe (ex.: espada em nao-espadachim)
  if (weaponCompat === 'incompatible') {
    atk *= 0.85;
    spd *= 0.88;
  }

  // Haki treinado
  const hasArmament = Boolean(member?.haki?.armament);
  const hasObservation = Boolean(member?.haki?.observation);
  const hasConqueror = Boolean(member?.haki?.conqueror);
  if (hasArmament) {
    atk *= 1.14;
    def *= 1.10;
  }
  if (hasObservation) {
    spd *= 1.12;
  }
  if (hasConqueror) {
    hp *= 1.10;
    atk *= 1.22;
    wil *= 1.18;
  }

  // Sinergias do bando
  const strawHatAllPct = Number(synSummary.strawHatAllPct || 0);
  if (strawHatAllPct > 0) {
    const mult = 1 + strawHatAllPct;
    hp *= mult;
    atk *= mult;
    def *= mult;
    spd *= mult;
    wil *= mult;
  }
  if (synSummary.hpBonusPct) {
    hp *= 1 + synSummary.hpBonusPct;
  }
  if (synSummary.fighterHpPct && isFighterTemplate(tpl)) {
    hp *= 1 + synSummary.fighterHpPct;
  }
  if (synSummary.spdBonusPct) {
    spd *= 1 + synSummary.spdBonusPct;
  }
  if (synSummary.swordsmanAtkPct && normRole(tpl.role) === 'espadachim') {
    atk *= 1 + synSummary.swordsmanAtkPct;
  }

  // Cabines / Estacoes do Navio
  if (shipBonuses.hpPct) hp *= 1 + shipBonuses.hpPct;
  if (shipBonuses.atkPct) atk *= 1 + shipBonuses.atkPct;
  if (shipBonuses.defPct) def *= 1 + shipBonuses.defPct;
  if (shipBonuses.spdPct) spd *= 1 + shipBonuses.spdPct;

  // Bônus passivo de Patente da Marinha (Modo Crônica - Marinheiro)
  const marinePct = Number(member?.marineRankBonusPct || 0);
  if (marinePct > 0) {
    const mm = 1 + marinePct;
    hp *= mm;
    atk *= mm;
    def *= mm;
    spd *= mm;
    wil *= mm;
  }

  const maxHp = Math.max(1, Math.round(hp));
  const finalAtk = Math.max(1, Math.round(atk));
  const finalDef = Math.max(1, Math.round(def));
  const finalSpd = Math.max(1, Math.round(spd));
  const finalWil = Math.max(1, Math.round(wil));

  const swordsmanCrit = normRole(tpl.role) === 'espadachim' ? Number(synSummary.swordsmanCritBonus || 0) : 0;
  const wilCrit = (finalWil / (finalWil + 95)) * 0.13;
  const critChance = clamp(
    0.05 +
      wilCrit +
      (fp.critBonus || 0) +
      (ws.critBonus || 0) +
      (wcb.critBonus || 0) +
      (as.critBonus || 0) +
      (acb.critBonus || 0) +
      (hasObservation ? 0.07 : 0) +
      (hasConqueror ? 0.08 : 0) +
      Number(synSummary.observationCritBonus || 0) +
      swordsmanCrit +
      Number(shipBonuses.critBonus || 0),
    0.02,
    0.50
  );
  const spdDiff = Math.max(0, finalSpd - 10);
  const spdEv = (spdDiff / (spdDiff + 115)) * 0.11;
  const evasion = clamp(
    0.02 +
      spdEv +
      (fp.evasion || 0) +
      (ws.evasionBonus || 0) +
      (wcb.evasionBonus || 0) +
      (as.evasionBonus || 0) +
      (acb.evasionBonus || 0) +
      (hasObservation ? 0.06 : 0) +
      Number(synSummary.observationEvasionBonus || 0) +
      Number(synSummary.evasionBonus || 0) +
      Number(shipBonuses.evasionBonus || 0),
    0,
    0.34
  );

  const willGainBonusPct =
    Number(ws.willGainBonusPct || 0) +
    Number(wcb.willGainBonusPct || 0) +
    Number(as.willGainBonusPct || 0) +
    Number(acb.willGainBonusPct || 0) +
    (isFighterTemplate(tpl) ? Number(synSummary.willGainPct || 0) : 0);

  const healBonusPct =
    Number(ws.healBonusPct || 0) +
    Number(wcb.healBonusPct || 0) +
    Number(as.healBonusPct || 0) +
    Number(acb.healBonusPct || 0);

  const armorPenPct = Math.min(0.65, Number(synSummary.fighterArmorPenPct || 0) + (hasConqueror ? 0.25 : 0));
  const bossDamageMult = Number(synSummary.bossDamageMult || 1.0) * (hasConqueror ? 1.15 : 1.0);

  return {
    maxHp,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    wil: finalWil,
    critChance,
    evasion,
    hasHaki: Boolean(ws.hasHaki || wcb.hasHaki || as.hasHaki || acb.hasHaki || tpl.hasHaki || hasArmament || hasConqueror),
    hasArmamentHaki: hasArmament,
    hasObservationHaki: hasObservation,
    hasConquerorHaki: hasConqueror,
    armorPenPct,
    bossDamageMult,
    lifestealPct: Number(synSummary.lifestealPct || 0),
    bleedBonusMult: Number(synSummary.bleedBonusMult || 1.0),
    bleedExtraChance: Number(synSummary.bleedExtraChance || 0),
    critDamageBonus: Number(synSummary.critDamageBonus || 0),
    seastoneAttack: Boolean(ws.seastoneAttack || wcb.seastoneAttack || as.seastoneAttack || acb.seastoneAttack),
    berryBonus:
      Number(ws.berriesBonusPct || 0) +
      Number(wcb.berriesBonusPct || 0) +
      Number(as.berriesBonusPct || 0) +
      Number(acb.berriesBonusPct || 0),
    skillPowerBonus:
      Number(ws.skillPowerBonus || 0) +
      Number(wcb.skillPowerBonus || 0) +
      Number(as.skillPowerBonus || 0) +
      Number(acb.skillPowerBonus || 0) +
      Number(shipBonuses.skillPowerBonus || 0),
    splashPct:
      Number(fp.splashPct || 0) +
      Number(ws.splashPct || 0) +
      Number(wcb.splashPct || 0) +
      Number(as.splashPct || 0) +
      Number(acb.splashPct || 0),
    equipAffinityActive,
    weaponCompatibility: weaponCompat,
    armorCompatibility: armorCompat,
    weapon,
    armor,
    weaponLevel: wLvl,
    armorLevel: aLvl,
    willGainBonusPct,
    healBonusPct,
    dmgKind: fp.dmgKindOverride || tpl.basicMove?.dmgKind || 'impact',
    fruit,
    item: weapon || armor
  };
}

/**
 * Calcula a pontuacao real de poder de um tripulante considerando atributos, nivel,
 * golpe evoluido, Akuma no Mi, equipamento e Haki.
 */
export function computeMemberPowerScore(member, crewOrRun = null) {
  if (!member) return 0;
  let stats;
  if (crewOrRun && !Array.isArray(crewOrRun) && (Array.isArray(crewOrRun.crew) || Array.isArray(crewOrRun.bench))) {
    stats = computeCharacterStats(member, { ...crewOrRun, crew: crewOrRun.crew, bench: crewOrRun.bench, synergies: crewOrRun.synergies });
  } else {
    stats = computeCharacterStats(member, crewOrRun);
  }

  const sl = ensureMemberSkillLevels(member);
  const totalSkillLevels = sl.basic + sl.tactical + sl.fruitBasic + sl.classSpecial + sl.fruitSpecial;
  const equipLvlBonus = ((stats.weaponLevel || 0) + (stats.armorLevel || 0)) * 12;

  const score =
    stats.maxHp * 0.45 +
    stats.atk * 3.1 +
    stats.def * 2.2 +
    stats.spd * 2.0 +
    stats.wil * 2.4 +
    (member.level || 1) * 14 +
    totalSkillLevels * 22 +
    (member.moveTier || 0) * 16 +
    equipLvlBonus +
    (member.fruitId ? 45 : 0) +
    (member.equipId ? 25 : 0) +
    (member.haki?.armament ? 55 : 0) +
    (member.haki?.observation ? 55 : 0);

  return Math.round(score);
}

// ---------------------------------------------------------------------------
// Sistema v10 de 5 Habilidades Independentes + Up de Akuma no Mi + Forja
// ---------------------------------------------------------------------------
export function getMemberBasicMove(member) {
  const char = getTemplate(member?.charId);
  const sl = ensureMemberSkillLevels(member);
  const tier = sl.basic;
  const base = char?.basicMove || { name: 'Ataque Básico', dmgKind: 'impact', power: 1.0 };
  const fruit = member?.fruitId ? FRUITS[member.fruitId] || null : null;
  const dmgKind = fruit?.passive?.dmgKindOverride || base.dmgKind || 'impact';
  return {
    ...base,
    dmgKind,
    slot: 'basic',
    tier,
    power: Number(((base.power || 1.0) * (1 + tier * 0.12)).toFixed(2))
  };
}

export function getMemberTacticalMove(member) {
  const char = getTemplate(member?.charId);
  const sl = ensureMemberSkillLevels(member);
  const tier = sl.tactical;
  const base = char?.tacticalMove || char?.areaMove || null;
  if (!base) return null;
  return {
    ...base,
    slot: 'tactical',
    tier,
    power: Number(((base.power || 0.72) * (1 + tier * 0.13)).toFixed(2))
  };
}

export function getMemberFruitBasicMove(member) {
  const fruit = member?.fruitId ? FRUITS[member.fruitId] || null : null;
  if (!fruit?.fruitMove) return null;
  const sl = ensureMemberSkillLevels(member);
  const tier = sl.fruitBasic;
  return {
    ...fruit.fruitMove,
    slot: 'fruitBasic',
    fruitId: fruit.id,
    tier,
    power: Number(((fruit.fruitMove.power || 0.74) * (1 + tier * 0.14)).toFixed(2))
  };
}

export function getMemberClassSpecial(member) {
  const char = getTemplate(member?.charId);
  const sl = ensureMemberSkillLevels(member);
  const tree = char?.moveTree;
  const hasTree = Array.isArray(tree) && tree.length > 0;
  const tier = sl.classSpecial;
  const fruit = member?.fruitId ? FRUITS[member.fruitId] || null : null;
  const hasNonNativeFruit = Boolean(fruit?.specialMove && member.fruitId !== char?.nativeFruitId);
  if (hasTree) {
    const idx = clamp(tier, 0, tree.length - 1);
    const chosen = tree[idx] || char?.specialMove || { name: 'Técnica Especial', dmgKind: 'impact', power: 1.5, target: 'single' };
    if (hasNonNativeFruit && idx >= 1) {
      return {
        ...chosen,
        slot: 'classSpecial',
        tier: idx,
        fruitBoosted: true,
        power: Number(((chosen.power || 1.5) * (1 + idx * 0.10)).toFixed(2))
      };
    }
    return {
      ...chosen,
      slot: 'classSpecial',
      tier: idx
    };
  }
  const base = char?.specialMove || { name: 'Técnica Especial', dmgKind: 'impact', power: 1.5, target: 'single' };
  const boosted = hasNonNativeFruit && tier >= 1;
  const basePower = (base.power || 1.5) * (1 + tier * 0.15) * (boosted ? (1 + tier * 0.10) : 1);
  return {
    ...base,
    slot: 'classSpecial',
    tier,
    ...(boosted ? { fruitBoosted: true } : {}),
    power: Number(basePower.toFixed(2))
  };
}

export function getMemberFruitSpecial(member) {
  const fruit = member?.fruitId ? FRUITS[member.fruitId] || null : null;
  if (!fruit?.specialMove) return null;
  const sl = ensureMemberSkillLevels(member);
  const tier = sl.fruitSpecial;
  return {
    ...fruit.specialMove,
    slot: 'fruitSpecial',
    fruitId: fruit.id,
    fromFruit: true,
    tier,
    power: Number(((fruit.specialMove.power || 1.65) * (1 + tier * 0.16)).toFixed(2))
  };
}

/**
 * Compatibilidade retroativa: retorna o Especial de Classe do tripulante.
 * O Especial da Akuma no Mi agora fica separado em getMemberFruitSpecial(member).
 */
export function getMemberActiveSpecial(member) {
  return getMemberClassSpecial(member);
}

const SKILL_SLOT_META = {
  basic: { label: 'Ataque Básico', icon: '⚔', badge: 'BÁSICO', getter: getMemberBasicMove },
  tactical: { label: 'Tático / Área', icon: '💥', badge: 'ÁREA', getter: getMemberTacticalMove },
  fruitBasic: { label: 'Golpe Akuma', icon: '🍇', badge: 'FRUTA', getter: getMemberFruitBasicMove },
  classSpecial: { label: 'Especial Classe', icon: '★', badge: 'ESP. CLASSE', getter: getMemberClassSpecial },
  fruitSpecial: { label: 'Especial Akuma', icon: '🔥', badge: 'ESP. AKUMA', getter: getMemberFruitSpecial }
};

function getSkillMaxTier(member, skillSlot) {
  if (skillSlot === 'classSpecial') {
    const tree = getTemplate(member?.charId)?.moveTree;
    if (Array.isArray(tree) && tree.length > 0) return Math.min(MAX_SKILL_TIER, tree.length - 1);
  }
  return MAX_SKILL_TIER;
}

function getSkillMoveAtTier(member, skillSlot, tier) {
  const sl = ensureMemberSkillLevels(member);
  const saved = { ...sl };
  const fake = { ...member, skillLevels: { ...saved, [skillSlot]: tier }, moveTier: skillSlot === 'classSpecial' ? tier : saved.classSpecial };
  const getter = SKILL_SLOT_META[skillSlot]?.getter || getMemberClassSpecial;
  return getter(fake);
}

export function getNextMoveUpgrade(member, skillSlot = 'classSpecial') {
  if (!member) return null;
  const slot = SKILL_SLOT_META[skillSlot] ? skillSlot : 'classSpecial';
  const curMove = SKILL_SLOT_META[slot].getter(member);
  if (!curMove) return null;

  const sl = ensureMemberSkillLevels(member);
  const currentTier = sl[slot] || 0;
  const maxTier = getSkillMaxTier(member, slot);
  if (currentTier >= maxTier) return null;

  const nextTier = currentTier + 1;
  const nextMove = getSkillMoveAtTier(member, slot, nextTier);
  const cost = slot === 'classSpecial'
    ? (MOVE_TIER_COSTS[currentTier] ?? 560)
    : (SKILL_UPGRADE_COSTS[currentTier] ?? 560);

  return {
    skillSlot: slot,
    slotLabel: SKILL_SLOT_META[slot].label,
    currentTier,
    nextTier,
    maxTier,
    currentMove: curMove,
    nextMove,
    cost
  };
}

export function getMemberUpgradeableSkills(member) {
  if (!member) return [];
  const sl = ensureMemberSkillLevels(member);
  const out = [];
  for (const slot of SKILL_SLOTS) {
    const meta = SKILL_SLOT_META[slot];
    const currentMove = meta.getter(member);
    if (!currentMove) continue;
    const maxTier = getSkillMaxTier(member, slot);
    const tier = sl[slot] || 0;
    const upgrade = getNextMoveUpgrade(member, slot);
    out.push({
      skillSlot: slot,
      label: meta.label,
      badge: meta.badge,
      icon: meta.icon,
      tier,
      maxTier,
      level: tier + 1,
      maxLevel: maxTier + 1,
      currentMove,
      nextMove: upgrade?.nextMove || null,
      cost: upgrade?.cost ?? null,
      canUpgrade: Boolean(upgrade)
    });
  }
  return out;
}

export function upgradeMemberMove(run, memberUid, skillSlotOrOpts = 'classSpecial', maybeOpts = {}) {
  let skillSlot = 'classSpecial';
  let opts = {};
  if (typeof skillSlotOrOpts === 'string') {
    skillSlot = skillSlotOrOpts;
    opts = maybeOpts || {};
  } else if (skillSlotOrOpts && typeof skillSlotOrOpts === 'object') {
    skillSlot = skillSlotOrOpts.skillSlot || 'classSpecial';
    opts = skillSlotOrOpts;
  }
  const free = Boolean(opts.free);

  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  const upgrade = getNextMoveUpgrade(found.member, skillSlot);
  if (!upgrade) {
    return { ok: false, reason: 'Esta habilidade ja atingiu o nivel maximo ou nao esta disponivel.' };
  }
  const cost = free ? 0 : upgrade.cost;
  if (!free && (run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (necessario ${cost} Berries).` };
  }
  if (!free) {
    run.berries -= cost;
  }
  const sl = ensureMemberSkillLevels(found.member);
  sl[upgrade.skillSlot] = upgrade.nextTier;
  if (upgrade.skillSlot === 'classSpecial') {
    found.member.moveTier = upgrade.nextTier;
  }
  checkAutoConquerorHaki(run);
  return {
    ok: true,
    member: found.member,
    skillSlot: upgrade.skillSlot,
    nextMove: upgrade.nextMove,
    tier: upgrade.nextTier,
    cost
  };
}

export function upgradeEquipment(run, equipId) {
  if (!run || !equipId || !EQUIPMENTS[equipId]) {
    return { ok: false, reason: 'Equipamento inválido.' };
  }
  const ownedInBag = (run.bag?.equips || []).includes(equipId);
  const ownedEquipped = [...(run.crew || []), ...(run.bench || [])].some(
    (m) => m.weaponId === equipId || m.armorId === equipId || m.equipId === equipId
  );
  if (!ownedInBag && !ownedEquipped) {
    return { ok: false, reason: 'Você não possui este equipamento.' };
  }
  const curLevel = getEquipUpgradeLevel(run, equipId);
  const cost = getEquipUpgradeCost(curLevel);
  if (cost === null) {
    return { ok: false, reason: 'Este equipamento já está no nível máximo (+5).' };
  }
  if ((run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${cost} ฿).` };
  }
  run.berries -= cost;
  run.equipLevels ??= {};
  run.equipLevels[equipId] = curLevel + 1;
  syncEquipBonusesToMembers(run);
  for (const m of [...(run.crew || []), ...(run.bench || [])]) {
    if (m.weaponId === equipId || m.armorId === equipId || m.equipId === equipId) {
      syncMemberMaxHp(m, run.crew, run.bench, true);
    }
  }
  return {
    ok: true,
    equipId,
    level: curLevel + 1,
    cost,
    scaledStats: getScaledEquipmentStats(EQUIPMENTS[equipId], curLevel + 1)
  };
}

export function upgradeProtagonistWeapon(run) {
  if (!run || run.mode !== 'chronicle' || !run.protagonist) {
    return { ok: false, reason: 'Disponível apenas para o protagonista criado no Modo Crônica.' };
  }
  const curLevel = clamp(Math.floor(run.protagonistWeaponLevel || 0), 0, MAX_EQUIP_UPGRADE_LEVEL);
  const cost = getEquipUpgradeCost(curLevel);
  if (cost === null) {
    return { ok: false, reason: 'A arma do protagonista já atingiu o nível máximo (+5).' };
  }
  if ((run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (precisa de ${cost} ฿).` };
  }
  run.berries -= cost;
  run.protagonistWeaponLevel = curLevel + 1;
  syncEquipBonusesToMembers(run);
  const hero = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  if (hero) {
    syncMemberMaxHp(hero, run.crew, run.bench, true);
  }
  return {
    ok: true,
    level: run.protagonistWeaponLevel,
    cost,
    wardrobeStats: computeProtagonistWardrobeStats(run.protagonist.appearance, run.protagonistWeaponLevel)
  };
}

export function allocateHeroStatPoint(run, statKey, amount = 1) {
  if (!run || !STAT_POINT_GAINS[statKey]) {
    return { ok: false, reason: 'Atributo inválido.' };
  }
  const hero = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  if (!hero) {
    return { ok: false, reason: 'Protagonista criado não encontrado.' };
  }
  const available = Math.max(0, Math.floor(hero.statPoints || 0));
  const spend = Math.min(available, Math.max(1, Math.floor(amount || 1)));
  if (spend <= 0) {
    return { ok: false, reason: 'Sem pontos de atributo disponíveis.' };
  }
  hero.allocatedStats ??= { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 };
  hero.allocatedStats[statKey] = Math.max(0, Math.floor(hero.allocatedStats[statKey] || 0)) + spend;
  hero.statPoints = available - spend;
  const stats = syncMemberMaxHp(hero, run.crew, run.bench, true);
  return { ok: true, statKey, spent: spend, remaining: hero.statPoints, allocatedStats: { ...hero.allocatedStats }, stats };
}

export function resetHeroStatPoints(run) {
  const hero = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  if (!hero) {
    return { ok: false, reason: 'Protagonista criado não encontrado.' };
  }
  const al = hero.allocatedStats || {};
  const refunded = ['hp', 'atk', 'def', 'spd', 'wil'].reduce((s, k) => s + Math.max(0, Math.floor(al[k] || 0)), 0);
  if (refunded <= 0) {
    return { ok: false, reason: 'Nenhum ponto alocado para redefinir.' };
  }
  hero.allocatedStats = { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 };
  hero.statPoints = Math.max(0, Math.floor(hero.statPoints || 0)) + refunded;
  const stats = syncMemberMaxHp(hero, run.crew, run.bench, true);
  return { ok: true, refunded, statPoints: hero.statPoints, stats };
}

export function getHakiCost(kind) {
  return HAKI_COSTS[kind] ?? null;
}

export function canUnlockConquerorHaki(run, member) {
  if (!member) {
    return { eligible: false, checks: [] };
  }
  const lvl = Number(member.level || 1);
  const hasArm = Boolean(member.haki?.armament);
  const hasObs = Boolean(member.haki?.observation);
  const totalDmg = Number(run?.stats?.totalDamage || 0);
  const sl = member.skillLevels || { classSpecial: member.moveTier || 0 };
  const level5Skills = ['basic', 'tactical', 'classSpecial', 'fruitBasic', 'fruitSpecial']
    .filter((k) => Number(sl[k] || 0) >= MAX_SKILL_TIER).length;

  const checks = [
    { label: `Nível ${CONQUEROR_HAKI_REQS.minLevel}+ (atual: ${lvl})`, met: lvl >= CONQUEROR_HAKI_REQS.minLevel },
    { label: 'Dominar Haki do Armamento e da Observação', met: hasArm && hasObs },
    { label: `${CONQUEROR_HAKI_REQS.minTotalDamage.toLocaleString('pt-BR')} dano acumulado (atual: ${totalDmg.toLocaleString('pt-BR')})`, met: totalDmg >= CONQUEROR_HAKI_REQS.minTotalDamage },
    { label: `${CONQUEROR_HAKI_REQS.minLevel5Skills} técnicas no nível 5 (atual: ${level5Skills})`, met: level5Skills >= CONQUEROR_HAKI_REQS.minLevel5Skills }
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks
  };
}

export function checkAutoConquerorHaki(run) {
  if (!run) return [];
  const awakened = [];
  for (const member of [...(run.crew || []), ...(run.bench || [])]) {
    if (!member || member.haki?.conqueror) continue;
    const gate = canUnlockConquerorHaki(run, member);
    if (gate.eligible) {
      if (!member.haki || typeof member.haki !== 'object') {
        member.haki = { armament: false, observation: false, conqueror: false };
      }
      member.haki.conqueror = true;
      syncMemberMaxHp(member, run.crew, run.bench, true);
      awakened.push(member);
    }
  }
  return awakened;
}

export function learnHaki(run, memberUid, kind, { free = false } = {}) {
  if (kind !== 'armament' && kind !== 'observation' && kind !== 'conqueror') {
    return { ok: false, reason: 'Tipo de Haki invalido.' };
  }
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  if (!found.member.haki || typeof found.member.haki !== 'object') {
    found.member.haki = { armament: false, observation: false, conqueror: false };
  }
  if (found.member.haki[kind]) {
    return { ok: false, reason: 'Este tripulante ja domina esse tipo de Haki.' };
  }

  if (kind === 'conqueror' && !free) {
    const gate = canUnlockConquerorHaki(run, found.member);
    if (!gate.eligible) {
      const missing = gate.checks.filter((c) => !c.met).map((c) => c.label).join('; ');
      return { ok: false, reason: `Requisitos do Haki do Rei não cumpridos: ${missing}.` };
    }
  }

  const cost = free ? 0 : getHakiCost(kind);
  if (!free && (run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (necessario ${cost} Berries).` };
  }
  if (!free) {
    run.berries -= cost;
  }
  found.member.haki[kind] = true;
  const stats = syncMemberMaxHp(found.member, run.crew, run.bench, true);
  checkAutoConquerorHaki(run);
  return {
    ok: true,
    member: found.member,
    kind,
    cost,
    stats
  };
}

function syncMemberMaxHp(member, activeCrew = null, bench = [], scaleHp = true) {
  let resolvedBench = bench;
  let resolvedScale = scaleHp;
  if (typeof bench === 'boolean') {
    resolvedScale = bench;
    resolvedBench = [];
  }
  const prevMax = Math.max(1, member.maxHp || 1);
  const stats = computeCharacterStats(member, activeCrew, resolvedBench);
  member.maxHp = stats.maxHp;
  if (member.hp <= 0) {
    member.hp = 0;
  } else if (resolvedScale) {
    const ratio = member.hp / prevMax;
    member.hp = clamp(Math.round(stats.maxHp * ratio), 1, stats.maxHp);
  } else {
    member.hp = clamp(member.hp, 1, stats.maxHp);
  }
  return stats;
}

const ROLE_AUTO_STAT_CYCLE = {
  Lutador: ['atk', 'hp', 'def'],
  Espadachim: ['atk', 'hp', 'def'],
  Atirador: ['atk', 'spd', 'wil'],
  Navegador: ['spd', 'wil', 'hp'],
  Médico: ['hp', 'wil', 'def'],
  Cozinheiro: ['hp', 'wil', 'def']
};

export function autoAllocateRoleStatPoints(member, points) {
  if (!member || points <= 0) return 0;
  const tpl = CREW_POOL[member.charId];
  const cycle = ROLE_AUTO_STAT_CYCLE[tpl?.role] || ['hp', 'atk', 'spd'];
  member.allocatedStats ??= { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 };
  const spent = ['hp', 'atk', 'def', 'spd', 'wil'].reduce((s, k) => s + Math.max(0, Math.floor(member.allocatedStats[k] || 0)), 0);
  for (let i = 0; i < points; i += 1) {
    const key = cycle[(spent + i) % cycle.length];
    member.allocatedStats[key] = Math.max(0, Math.floor(member.allocatedStats[key] || 0)) + 1;
  }
  return points;
}

export function createCrewMember(charId, level = 1) {
  const char = CREW_POOL[charId];
  if (!char) {
    throw new Error(`Personagem desconhecido: ${charId}`);
  }
  const resolvedLevel = Math.max(1, Math.floor(level || 1));
  const member = {
    uid: nextUid(charId),
    charId,
    level: resolvedLevel,
    xp: 0,
    hp: 1,
    maxHp: 1,
    bounty: 0,
    damageDealt: 0,
    moveTier: 0,
    skillLevels: {
      basic: 0,
      tactical: 0,
      fruitBasic: 0,
      classSpecial: 0,
      fruitSpecial: 0
    },
    weaponLevel: 0,
    armorLevel: 0,
    haki: { armament: Boolean(char.hasHaki), observation: false },
    fruitId: char.nativeFruitId || null,
    weaponId: null,
    armorId: null,
    equipId: null,
    pinNeutralDeck: false,
    statPoints: 0,
    allocatedStats: { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 },
    statPointsGrantedLevel: resolvedLevel
  };
  if (charId === 'custom_hero') {
    member.wardrobeGearStats = null;
  } else if (resolvedLevel > 1) {
    autoAllocateRoleStatPoints(member, (resolvedLevel - 1) * STAT_POINTS_PER_LEVEL);
  }
  const stats = computeCharacterStats(member);
  member.maxHp = stats.maxHp;
  member.hp = stats.maxHp;
  return member;
}

function pickWeightedChars(pool, count, rng = Math.random, islandIdx = 0) {
  const remaining = [...pool];
  const picked = [];
  const idxBoost = Math.max(0, Number(islandIdx || 0));
  while (picked.length < count && remaining.length > 0) {
    let totalW = 0;
    const weights = remaining.map((c) => {
      const rar = c.rarity || 'Comum';
      let w = MAYHEM_RARITY_WEIGHTS[rar] || 25;
      if (rar === 'Ultra Rara') w += 0.35 * idxBoost;
      if (rar === 'Lendária') w += 0.18 * idxBoost;
      totalW += w;
      return w;
    });
    let roll = rng() * totalW;
    let chosenIdx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }
    const [chosen] = remaining.splice(chosenIdx, 1);
    picked.push(chosen);
  }
  return picked;
}

export function syncCustomHeroTemplate(protagonist, images = null) {
  if (!protagonist) return null;
  const cls = PROTAGONIST_CLASSES[protagonist.classId] || PROTAGONIST_CLASSES.lutador;
  const cleanName = String(protagonist.name || '').trim() || 'Viajante';
  const shortName = cleanName.split(/\s+/)[0].slice(0, 14) || 'Herói';
  const faction = protagonist.faction === 'marine' ? 'marine' : 'pirate';
  const type = ['STR', 'DEX', 'QCK', 'PSY', 'INT'].includes(protagonist.type)
    ? protagonist.type
    : cls.defaultType;
  const fallbackSvg = createFallbackAvatar(shortName, type);
  const resolvedImages = images && images.full && images.thumb
    ? images
    : (CREW_POOL.custom_hero?.images?.full && !CREW_POOL.custom_hero?.images?.isFallback
      ? CREW_POOL.custom_hero.images
      : { full: fallbackSvg, thumb: fallbackSvg, isFallback: true });

  CREW_POOL.custom_hero = {
    id: 'custom_hero',
    isCustomHero: true,
    name: cleanName,
    shortName,
    epithet: String(protagonist.epithet || '').trim() || (faction === 'marine' ? 'Recruta da Justiça' : 'Novato dos Mares'),
    type,
    role: cls.role,
    classId: cls.id,
    className: faction === 'marine' ? `${cls.name} da Marinha` : cls.className,
    faction,
    rarity: 'Especial',
    minIsland: 1,
    recruitCost: 0,
    baseStats: { ...cls.baseStats },
    growth: { ...cls.growth },
    boardPassive: cls.boardPassive,
    basicMove: { ...cls.basicMove },
    tacticalMove: cls.tacticalMove ? { ...cls.tacticalMove } : null,
    moveTree: cls.moveTree.map((mv) => ({ ...mv })),
    specialMove: { ...cls.moveTree[0] },
    quote: cls.quote,
    images: resolvedImages
  };
  return CREW_POOL.custom_hero;
}

export function clearCustomHeroTemplate() {
  if (CREW_POOL.custom_hero) {
    delete CREW_POOL.custom_hero;
  }
}

export function rollMayhemStarters(rng = Math.random) {
  const pool = Object.values(CREW_POOL).filter((c) => !c.isCustomHero);
  const picked = pickWeightedChars(pool, 3, rng);
  return picked.map((c) => c.id);
}

export function loadOrInitMayhemStarters(rng = Math.random) {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(MAYHEM_STARTERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3 && parsed.every((id) => Boolean(CREW_POOL[id] && !CREW_POOL[id].isCustomHero))) {
          return parsed;
        }
      }
    } catch {
      // ignora cache corrompido
    }
  }
  const rolled = rollMayhemStarters(rng);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MAYHEM_STARTERS_KEY, JSON.stringify(rolled));
    } catch {
      // ignore storage quota
    }
  }
  return rolled;
}

export function clearMayhemStarters() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(MAYHEM_STARTERS_KEY);
  } catch {
    // ignore
  }
}

export function createNewRun(starterId = 'luffy', rngOrOpts = Math.random, maybeOpts = {}) {
  const rng = typeof rngOrOpts === 'function' ? rngOrOpts : Math.random;
  const opts = (rngOrOpts && typeof rngOrOpts === 'object') ? rngOrOpts : (maybeOpts || {});
  const mode = opts.mode === 'chronicle' ? 'chronicle' : (opts.mode === 'mayhem' ? 'mayhem' : 'story');

  if (mode === 'chronicle') {
    const rawProt = opts.protagonist || {};
    const cls = PROTAGONIST_CLASSES[rawProt.classId] || PROTAGONIST_CLASSES.lutador;
    const faction = rawProt.faction === 'marine' ? 'marine' : 'pirate';
    const protagonist = {
      name: String(rawProt.name || '').trim() || (faction === 'marine' ? 'Recruta' : 'Viajante'),
      epithet: String(rawProt.epithet || '').trim() || (faction === 'marine' ? 'Justiça nas Águas' : 'Sem Bandeira'),
      faction,
      classId: cls.id,
      type: ['STR', 'DEX', 'QCK', 'PSY', 'INT'].includes(rawProt.type) ? rawProt.type : cls.defaultType,
      appearance: {
        ...DEFAULT_PROTAGONIST_APPEARANCE,
        ...(rawProt.appearance || {}),
        weaponId: rawProt.appearance?.weaponId || getWeaponIdForClass(cls.id, 0)
      }
    };
    const heroTpl = syncCustomHeroTemplate(protagonist, opts.avatarImages || null);
    const map = generateIslandMap(0, rng, { faction, effectiveIslandIndex: 0 });
    const starter = createCrewMember('custom_hero', 1);
    starter.marineRankBonusPct = 0;
    const startShipSpec = SHIP_TIERS[0];
    const defaultShipName = faction === 'marine'
      ? `Navio Patrulha de ${heroTpl.shortName}`
      : `Navio de ${heroTpl.shortName}`;

    const chronicleRun = {
      version: SAVE_VERSION,
      runId: nextUid('run'),
      mode: 'chronicle',
      faction,
      protagonist,
      marineRenown: 0,
      marineRankId: 'recruta',
      capturedPirates: [],
      equipLevels: {},
      protagonistWeaponLevel: 0,
      wardrobe: {
        ownedIds: getStarterOwnedCosmeticIds(cls.id)
      },
      world: createInitialWorldState(),
      starterId: 'custom_hero',
      islandIndex: 0,
      map,
      currentNodeId: map.currentNodeId,
      crew: [starter],
      bench: [],
      fleet: [],
      fleetHordeTier: 0,
      ship: {
        tier: 0,
        name: defaultShipName,
        figurehead: 'ram',
        hp: startShipSpec.maxHullHp,
        maxHp: startShipSpec.maxHullHp,
        assignments: {},
        lastAttackReport: null
      },
      berries: 160,
      bounty: 0,
      bountyHistory: [],
      rankRecorded: false,
      islandBonusClaimed: {},
      bag: {
        fruits: [],
        equips: [],
        consumables: { carne_osso: 2 }
      },
      seenEventIds: [],
      seenRecruitsOnIsland: {},
      defeatedEnemies: [],
      stats: {
        battlesWon: 0,
        bossesDefeated: 0,
        enemiesDefeated: 0,
        totalDamage: 0,
        totalBerriesEarned: 0
      },
      status: 'playing'
    };
    syncEquipBonusesToMembers(chronicleRun);
    const startStats = syncMemberMaxHp(starter, chronicleRun.crew, chronicleRun.bench, false);
    starter.hp = startStats.maxHp;
    return chronicleRun;
  }

  let validStarter = starterId;
  if (mode === 'story') {
    validStarter = STARTER_IDS.includes(starterId) ? starterId : 'luffy';
  } else if (!CREW_POOL[validStarter] || CREW_POOL[validStarter].isCustomHero) {
    validStarter = 'luffy';
  }

  const map = generateIslandMap(0, rng);
  const starter = createCrewMember(validStarter, 1);
  const starterTpl = CREW_POOL[validStarter];
  const defaultShipName = validStarter === 'luffy'
    ? 'Going Merry'
    : `Navio de ${starterTpl?.shortName || 'Piratas'}`;
  const startShipSpec = SHIP_TIERS[0];

  const run = {
    version: SAVE_VERSION,
    runId: nextUid('run'),
    mode,
    starterId: validStarter,
    islandIndex: 0,
    map,
    currentNodeId: map.currentNodeId,
    crew: [starter],
    bench: [],
    fleet: [],
    fleetHordeTier: 0,
    equipLevels: {},
    protagonistWeaponLevel: 0,
    ship: {
      tier: 0,
      name: defaultShipName,
      figurehead: 'ram',
      hp: startShipSpec.maxHullHp,
      maxHp: startShipSpec.maxHullHp,
      assignments: {},
      lastAttackReport: null
    },
    berries: mode === 'mayhem' ? 240 : 120,
    bounty: 0,
    bountyHistory: [],
    rankRecorded: false,
    islandBonusClaimed: {},
    bag: {
      fruits: [],
      equips: [],
      consumables: mode === 'mayhem' ? { carne_osso: 3, saque_binks: 1 } : { carne_osso: 2 }
    },
    seenEventIds: [],
    seenRecruitsOnIsland: {},
    defeatedEnemies: [],
    stats: {
      battlesWon: 0,
      bossesDefeated: 0,
      enemiesDefeated: 0,
      totalDamage: 0,
      totalBerriesEarned: 0
    },
    status: 'playing'
  };
  return run;
}

export function getOwnedFruitIds(run) {
  const owned = new Set();
  for (const fid of run?.bag?.fruits || []) {
    if (fid) owned.add(fid);
  }
  for (const m of [...(run?.crew || []), ...(run?.bench || [])]) {
    if (m?.fruitId) owned.add(m.fruitId);
  }
  return owned;
}

export function addFruitToBagUnique(run, fruitId) {
  if (!run || !FRUITS[fruitId]) return { ok: false, duplicate: false };
  if (!run.bag) run.bag = { fruits: [], equips: [], consumables: {} };
  if (!Array.isArray(run.bag.fruits)) run.bag.fruits = [];
  if (getOwnedFruitIds(run).has(fruitId)) {
    return { ok: false, duplicate: true, fruitId };
  }
  run.bag.fruits.push(fruitId);
  return { ok: true, fruitId };
}

export function getSellPrice(kind, itemId) {
  if (kind === 'fruit') {
    const f = FRUITS[itemId];
    return f ? Math.max(80, Math.round((f.price || 360) * 0.60)) : 0;
  }
  if (kind === 'equipment') {
    const eq = EQUIPMENTS[itemId];
    return eq ? Math.max(40, Math.round((eq.price || 180) * 0.55)) : 0;
  }
  if (kind === 'consumable') {
    const cons = CONSUMABLES[itemId];
    return cons ? Math.max(15, Math.round((cons.price || 90) * 0.50)) : 0;
  }
  return 0;
}

export function sellBagItem(run, kind, idOrIndex) {
  if (!run?.bag) return { ok: false, reason: 'Bolsa indisponível.' };
  if (kind === 'equipment') {
    const idx = typeof idOrIndex === 'number' ? idOrIndex : (run.bag.equips || []).indexOf(idOrIndex);
    const equipId = run.bag.equips?.[idx];
    const eq = equipId ? EQUIPMENTS[equipId] : null;
    if (!eq) return { ok: false, reason: 'Equipamento não encontrado na bolsa.' };
    const earned = getSellPrice('equipment', equipId);
    run.bag.equips.splice(idx, 1);
    run.berries = (run.berries || 0) + earned;
    return { ok: true, kind, id: equipId, name: eq.name, earned };
  }
  if (kind === 'fruit') {
    const idx = typeof idOrIndex === 'number' ? idOrIndex : (run.bag.fruits || []).indexOf(idOrIndex);
    const fruitId = run.bag.fruits?.[idx];
    const fruit = fruitId ? FRUITS[fruitId] : null;
    if (!fruit) return { ok: false, reason: 'Akuma no Mi não encontrada na bolsa.' };
    const earned = getSellPrice('fruit', fruitId);
    run.bag.fruits.splice(idx, 1);
    run.berries = (run.berries || 0) + earned;
    return { ok: true, kind, id: fruitId, name: fruit.name, earned };
  }
  if (kind === 'consumable') {
    const itemId = String(idOrIndex || '');
    const stock = run.bag.consumables?.[itemId] || 0;
    const item = CONSUMABLES[itemId];
    if (!item || stock <= 0) return { ok: false, reason: 'Item não encontrado na bolsa.' };
    const earned = getSellPrice('consumable', itemId);
    run.bag.consumables[itemId] = stock - 1;
    if (run.bag.consumables[itemId] <= 0) {
      delete run.bag.consumables[itemId];
    }
    run.berries = (run.berries || 0) + earned;
    return { ok: true, kind, id: itemId, name: item.name, earned };
  }
  return { ok: false, reason: 'Tipo de item inválido.' };
}

export function canEatFruit(member) {
  if (!member) {
    return { ok: false, reason: 'Tripulante invalido.' };
  }
  if (member.fruitId !== null && member.fruitId !== undefined) {
    const current = FRUITS[member.fruitId]?.name || member.fruitId;
    return {
      ok: false,
      reason: `Este tripulante ja consumiu a ${current}. Um corpo nao suporta duas Akuma no Mi!`
    };
  }
  return { ok: true, reason: '' };
}

export function eatDevilFruit(run, memberUid, fruitId) {
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  const fruit = FRUITS[fruitId];
  if (!fruit) {
    return { ok: false, reason: 'Akuma no Mi invalida.' };
  }
  const check = canEatFruit(found.member);
  if (!check.ok) {
    return check;
  }
  const bagFruits = run.bag?.fruits || [];
  const fruitIdx = bagFruits.indexOf(fruitId);
  if (fruitIdx === -1) {
    return { ok: false, reason: 'Akuma no Mi nao esta disponivel na bolsa.' };
  }

  bagFruits.splice(fruitIdx, 1);
  found.member.fruitId = fruitId;
  const stats = syncMemberMaxHp(found.member, run.crew, run.bench, true);
  return { ok: true, member: found.member, fruit, stats };
}

export function equipItemToMember(run, memberUid, equipId, slotKind = null) {
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  if (!run.bag) run.bag = { fruits: [], equips: [], consumables: {} };
  if (!Array.isArray(run.bag.equips)) run.bag.equips = [];

  const m = found.member;
  migrateMember(m);

  if (equipId === null) {
    const removed = [];
    const targetCat = slotKind === 'weapon' || slotKind === 'armor' || slotKind === 'all'
      ? slotKind
      : (m.weaponId ? 'weapon' : m.armorId ? 'armor' : 'weapon');

    if ((targetCat === 'weapon' || targetCat === 'all') && m.weaponId) {
      run.bag.equips.push(m.weaponId);
      removed.push(m.weaponId);
      m.weaponId = null;
    }
    if ((targetCat === 'armor' || targetCat === 'all') && m.armorId) {
      run.bag.equips.push(m.armorId);
      removed.push(m.armorId);
      m.armorId = null;
    }
    m.equipId = m.weaponId || m.armorId || null;
    syncEquipBonusesToMembers(run);
    syncMemberMaxHp(m, run.crew, run.bench, true);
    return { ok: true, member: m, previousEquipId: removed[0] || null };
  }

  const eq = EQUIPMENTS[equipId];
  if (!eq) {
    return { ok: false, reason: 'Equipamento invalido.' };
  }
  const bagIdx = run.bag.equips.indexOf(equipId);
  if (bagIdx === -1) {
    return { ok: false, reason: 'Equipamento nao esta na bolsa.' };
  }

  const cat = getEquipCategory(eq);
  const previousEquipId = cat === 'weapon' ? (m.weaponId || null) : (m.armorId || null);

  run.bag.equips.splice(bagIdx, 1);
  if (previousEquipId) {
    run.bag.equips.push(previousEquipId);
  }
  if (cat === 'weapon') {
    m.weaponId = equipId;
  } else {
    m.armorId = equipId;
  }
  m.equipId = m.weaponId || m.armorId || null;

  syncEquipBonusesToMembers(run);
  const stats = syncMemberMaxHp(m, run.crew, run.bench, true);
  return {
    ok: true,
    member: m,
    previousEquipId,
    slotCategory: cat,
    compatibility: cat === 'weapon' ? stats.weaponCompatibility : stats.armorCompatibility,
    stats
  };
}

export function getBacklineCapability(memberOrUnit) {
  const tpl = getTemplate(memberOrUnit?.charId || memberOrUnit?.id);
  const role = normRole(memberOrUnit?.role || tpl?.role);
  const fruitId = memberOrUnit?.fruitId !== undefined ? memberOrUnit.fruitId : (tpl?.nativeFruitId || null);
  const fruit = fruitId ? FRUITS[fruitId] : null;
  const basicKind = memberOrUnit?.basicMove?.dmgKind || tpl?.basicMove?.dmgKind || 'impact';
  const equip = (memberOrUnit?.weaponId ? EQUIPMENTS[memberOrUnit.weaponId] : null)
    || (memberOrUnit?.armorId ? EQUIPMENTS[memberOrUnit.armorId] : null)
    || (memberOrUnit?.equipId ? EQUIPMENTS[memberOrUnit.equipId] : null);

  if (role === 'medico') {
    if (Boolean(fruit?.rangedBackline || fruit?.fruitMove?.ranged)) {
      return {
        kind: 'attack',
        label: 'ATACA FRUTA',
        detail: 'Ataca da retaguarda; cura só no Especial'
      };
    }
    return {
      kind: 'support_motivate',
      label: 'MOTIVA',
      detail: 'Motiva a frente (+ATQ/+Vontade); cura só no Especial'
    };
  }
  if (
    role === 'atirador' ||
    RANGED_DMG_KINDS.has(basicKind) ||
    Boolean(fruit?.rangedBackline || fruit?.fruitMove?.ranged) ||
    RANGED_DMG_KINDS.has(equip?.dmgKind)
  ) {
    const usesFruitRange = Boolean(fruit?.rangedBackline || fruit?.fruitMove?.ranged) && role !== 'atirador' && !RANGED_DMG_KINDS.has(basicKind);
    return {
      kind: 'attack',
      label: usesFruitRange ? 'ATAQUE FRUTA' : 'ATACA',
      detail: usesFruitRange && fruit?.fruitMove?.name
        ? `Ataca da retaguarda usando ${fruit.fruitMove.name}`
        : usesFruitRange
          ? 'Ataca da retaguarda (Akuma no Mi)'
          : 'Ataca da retaguarda (Alcance)'
    };
  }
  if (role === 'navegador') {
    return {
      kind: 'support_buff',
      label: 'SUPORTE',
      detail: 'Fortalece ATQ e Vontade da linha de frente'
    };
  }
  if (role === 'cozinheiro') {
    return {
      kind: 'support_motivate',
      label: 'MOTIVA',
      detail: 'Motiva a linha de frente (+ATQ/+Vontade)'
    };
  }
  return {
    kind: 'blocked',
    label: 'SEM ALCANCE',
    detail: 'Corpo-a-corpo: aguarda na retaguarda até a frente cair'
  };
}

export function moveCrewToPosition(run, uid, targetZone) {
  if (!run || !Array.isArray(run.crew) || !Array.isArray(run.bench)) {
    return { ok: false, reason: 'Estado da tripulacao invalido.' };
  }
  if (targetZone === 'bench') {
    return moveToBench(run, uid);
  }

  const crewIdx = run.crew.findIndex((m) => m.uid === uid);
  const benchIdx = run.bench.findIndex((m) => m.uid === uid);
  if (crewIdx === -1 && benchIdx === -1) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }

  if (targetZone === 'front') {
    if (benchIdx !== -1) {
      if (run.crew.length >= MAX_ACTIVE_CREW) {
        return { ok: false, reason: 'Bando titular cheio (5/5). Arraste sobre um pirata para trocar.' };
      }
      const [member] = run.bench.splice(benchIdx, 1);
      member.pinNeutralDeck = false;
      const insertAt = Math.min(FRONT_LINE_SIZE - 1, run.crew.length);
      run.crew.splice(insertAt, 0, member);
      autoAssignShipStations(run);
      return { ok: true, member, zone: 'front' };
    }
    if (crewIdx >= FRONT_LINE_SIZE) {
      const [member] = run.crew.splice(crewIdx, 1);
      run.crew.splice(FRONT_LINE_SIZE - 1, 0, member);
      return { ok: true, member, zone: 'front' };
    }
    return { ok: true, member: run.crew[crewIdx], zone: 'front' };
  }

  if (targetZone === 'back') {
    if (benchIdx !== -1) {
      if (run.crew.length >= MAX_ACTIVE_CREW) {
        return { ok: false, reason: 'Bando titular cheio (5/5). Arraste sobre um pirata para trocar.' };
      }
      const [member] = run.bench.splice(benchIdx, 1);
      member.pinNeutralDeck = false;
      run.crew.push(member);
      autoAssignShipStations(run);
      const actualZone = run.crew.length > FRONT_LINE_SIZE ? 'back' : 'front';
      return { ok: true, member, zone: actualZone };
    }
    if (crewIdx < FRONT_LINE_SIZE) {
      if (run.crew.length <= FRONT_LINE_SIZE) {
        return { ok: false, reason: 'Coloque pelo menos 3 titulares antes de preencher a retaguarda, ou troque com quem está atrás.' };
      }
      const [member] = run.crew.splice(crewIdx, 1);
      run.crew.push(member);
      return { ok: true, member, zone: 'back' };
    }
    return { ok: true, member: run.crew[crewIdx], zone: 'back' };
  }

  return { ok: false, reason: 'Zona de destino invalida.' };
}

export function swapCrewMember(run, uidA, uidB) {
  const entryA = findMemberEntry(run, uidA);
  const entryB = findMemberEntry(run, uidB);
  if (!entryA || !entryB) {
    return { ok: false, reason: 'Um dos tripulantes nao foi encontrado.' };
  }
  if (uidA === uidB) {
    return { ok: true };
  }
  entryA.list[entryA.index] = entryB.member;
  entryB.list[entryB.index] = entryA.member;
  autoAssignShipStations(run);
  return { ok: true };
}

export function moveToActive(run, benchUid) {
  if (!run || !Array.isArray(run.crew) || !Array.isArray(run.bench)) {
    return { ok: false, reason: 'Estado da tripulacao invalido.' };
  }
  if (run.crew.length >= MAX_ACTIVE_CREW) {
    return { ok: false, reason: `A linha de frente ja tem ${MAX_ACTIVE_CREW} tripulantes. Troque com alguem.` };
  }
  const idx = run.bench.findIndex((m) => m.uid === benchUid);
  if (idx === -1) {
    return { ok: false, reason: 'Tripulante nao encontrado no conves.' };
  }
  const [member] = run.bench.splice(idx, 1);
  member.pinNeutralDeck = false;
  run.crew.push(member);
  autoAssignShipStations(run);
  return { ok: true, member };
}

export function moveToBench(run, activeUid) {
  if (!run || !Array.isArray(run.crew) || !Array.isArray(run.bench)) {
    return { ok: false, reason: 'Estado da tripulacao invalido.' };
  }
  if (run.crew.length <= 1) {
    return { ok: false, reason: 'Pelo menos 1 pirata precisa permanecer na linha de frente.' };
  }
  const idx = run.crew.findIndex((m) => m.uid === activeUid);
  if (idx === -1) {
    return { ok: false, reason: 'Tripulante nao encontrado na equipe titular.' };
  }
  const [member] = run.crew.splice(idx, 1);
  run.bench.push(member);
  autoAssignShipStations(run);
  return { ok: true, member };
}

export function recruitCharacter(run, charId, level = 1) {
  if (!CREW_POOL[charId]) {
    return { ok: false, reason: 'Personagem invalido.' };
  }
  const alreadyInCrew = [...(run.crew || []), ...(run.bench || [])].some((m) => m.charId === charId);
  if (alreadyInCrew) {
    return { ok: false, reason: 'Este pirata ja faz parte do seu bando.' };
  }
  const isMarineChronicle = run?.mode === 'chronicle' && run?.faction === 'marine';
  const recruitingPirate = isMarineChronicle && isPirateCrewId(charId);
  if (recruitingPirate && countMarineShichibukai(run) >= MAX_MARINE_SHICHIBUKAI) {
    return {
      ok: false,
      reason: `Limite de ${MAX_MARINE_SHICHIBUKAI} Shichibukais atingido! Substitua um Shichibukai atual ou recrute um aliado da Marinha.`
    };
  }
  const capacity = getShipCapacity(run);
  if (getTotalCrewCount(run) >= capacity) {
    return {
      ok: false,
      shipFull: true,
      capacity,
      reason: `Seu navio atingiu o limite de ${capacity} piratas! Melhore o navio no porto ou substitua alguém.`
    };
  }

  const member = createCrewMember(charId, level);
  if (isMarineChronicle) {
    member.marineRankBonusPct = getMarineRankForRenown(run.marineRenown || 0).statBonusPct || 0;
    if (recruitingPirate) {
      member.isShichibukai = true;
      member.bounty = 0;
    }
    run.bounty = 0;
  }
  const slot = run.crew.length < MAX_ACTIVE_CREW ? 'crew' : 'bench';
  if (slot === 'crew') {
    run.crew.push(member);
  } else {
    run.bench.push(member);
    autoAssignShipStations(run);
  }
  if (isMarineChronicle) {
    const stats = syncMemberMaxHp(member, run.crew, run.bench, false);
    member.hp = stats.maxHp;
  }
  return { ok: true, member, slot };
}

export function replaceCrewMember(run, replaceUid, newCharId, level = 1) {
  if (!CREW_POOL[newCharId]) {
    return { ok: false, reason: 'Personagem inválido.' };
  }
  const alreadyInCrew = [...(run.crew || []), ...(run.bench || [])].some((m) => m.charId === newCharId);
  if (alreadyInCrew) {
    return { ok: false, reason: 'Este pirata já faz parte do seu bando.' };
  }
  const found = findMemberEntry(run, replaceUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante a substituir não encontrado.' };
  }
  const old = found.member;
  const isMarineChronicle = run?.mode === 'chronicle' && run?.faction === 'marine';
  const recruitingPirate = isMarineChronicle && isPirateCrewId(newCharId);
  const replacingShichibukai = Boolean(old.isShichibukai || isPirateCrewId(old.charId));
  if (recruitingPirate && !replacingShichibukai && countMarineShichibukai(run) >= MAX_MARINE_SHICHIBUKAI) {
    return {
      ok: false,
      reason: `Limite de ${MAX_MARINE_SHICHIBUKAI} Shichibukais atingido! Substitua um Shichibukai existente.`
    };
  }
  migrateMember(old);
  if (!run.bag) run.bag = { fruits: [], equips: [], consumables: {} };
  if (!Array.isArray(run.bag.equips)) run.bag.equips = [];
  if (old.weaponId) run.bag.equips.push(old.weaponId);
  if (old.armorId) run.bag.equips.push(old.armorId);

  const member = createCrewMember(newCharId, level);
  if (isMarineChronicle) {
    member.marineRankBonusPct = getMarineRankForRenown(run.marineRenown || 0).statBonusPct || 0;
    if (recruitingPirate) {
      member.isShichibukai = true;
      member.bounty = 0;
    }
    run.bounty = 0;
  }
  found.list[found.index] = member;
  autoAssignShipStations(run);
  if (isMarineChronicle) {
    const stats = syncMemberMaxHp(member, run.crew, run.bench, false);
    member.hp = stats.maxHp;
  }
  return { ok: true, member, replaced: old, slot: found.zone };
}

export function markRecruitCandidatesSeen(run, candidates = []) {
  if (!run) return;
  if (!run.seenRecruitsOnIsland || typeof run.seenRecruitsOnIsland !== 'object') {
    run.seenRecruitsOnIsland = {};
  }
  const key = String(run.islandIndex || 0);
  if (!Array.isArray(run.seenRecruitsOnIsland[key])) {
    run.seenRecruitsOnIsland[key] = [];
  }
  for (const c of candidates) {
    const id = typeof c === 'string' ? c : c?.id;
    const tpl = CREW_POOL[id];
    if (tpl?.oncePerIsland && !run.seenRecruitsOnIsland[key].includes(id)) {
      run.seenRecruitsOnIsland[key].push(id);
    }
  }
}

export function getRecruitCandidates(run, count = 3, rng = Math.random) {
  const islandIdx = run?.islandIndex || 0;
  const maxIsland = islandIdx + 1;
  const isMayhem = run?.mode === 'mayhem';
  const isChronicle = run?.mode === 'chronicle';
  const ownedIds = new Set([...(run?.crew || []), ...(run?.bench || [])].map((m) => m.charId));
  const seenOnceIds = new Set(run?.seenRecruitsOnIsland?.[String(islandIdx)] || []);
  const defeatedSet = new Set(run?.defeatedEnemies || []);

  if (isChronicle) {
    const effIdx = typeof run?.map?.effectiveIslandIndex === 'number'
      ? run.map.effectiveIslandIndex
      : islandIdx;
    const faction = run?.faction === 'marine' ? 'marine' : 'pirate';
    const eligibleChronicle = Object.values(CREW_POOL).filter((char) => {
      if (char.isCustomHero) return false;
      if (ownedIds.has(char.id)) return false;
      if (!isCrewAllowedForFaction(char.id, faction)) return false;
      if (char.oncePerIsland && seenOnceIds.has(char.id)) return false;
      if (faction === 'marine') {
        // Garante ampla variedade de aliados navais e civis desde cedo, escalando raridade por ilha
        return (char.minIsland || 1) <= effIdx + 4 || char.mayhemOnly;
      }
      if (char.requiresDefeatEnemyId && !defeatedSet.has(char.requiresDefeatEnemyId)) {
        return false;
      }
      return (char.minIsland || 1) <= effIdx + 1 || (effIdx >= 6 && char.mayhemOnly);
    });
    const picks = pickWeightedChars(eligibleChronicle, Math.max(0, count), rng, effIdx);
    if (faction === 'marine' && count > 0 && countMarineShichibukai(run) < MAX_MARINE_SHICHIBUKAI) {
      const piratePool = Object.values(CREW_POOL).filter((char) => {
        if (char.isCustomHero) return false;
        if (ownedIds.has(char.id)) return false;
        if (!isPirateCrewId(char.id)) return false;
        if (char.oncePerIsland && seenOnceIds.has(char.id)) return false;
        return (char.minIsland || 1) <= effIdx + 2 || char.mayhemOnly;
      });
      const [pirate] = pickWeightedChars(piratePool, 1, rng, effIdx);
      if (pirate) {
        const tagged = { ...pirate, asShichibukai: true };
        if (picks.length >= count) {
          picks[picks.length - 1] = tagged;
        } else {
          picks.push(tagged);
        }
      }
    }
    return picks;
  }

  if (isMayhem) {
    const eligibleMayhem = Object.values(CREW_POOL).filter((char) => !char.isCustomHero && !ownedIds.has(char.id));
    return pickWeightedChars(eligibleMayhem, Math.max(0, count), rng, islandIdx);
  }

  const eligible = Object.values(CREW_POOL).filter((char) => {
    if (char.isCustomHero) return false;
    if (char.mayhemOnly) return false;
    if (ownedIds.has(char.id)) return false;
    if (char.oncePerIsland && seenOnceIds.has(char.id)) return false;
    if (char.requiresDefeatEnemyId) {
      return defeatedSet.has(char.requiresDefeatEnemyId);
    }
    return (char.minIsland || 1) <= maxIsland;
  });

  const shuffled = [...eligible];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const res = shuffled.slice(0, Math.max(0, count));
  if (islandIdx >= 6 && count >= 2 && rng() < 0.22) {
    const pickedIds = new Set(res.map((c) => c.id));
    const grandLineVisitors = Object.values(CREW_POOL).filter(
      (char) => !char.isCustomHero && char.mayhemOnly && !ownedIds.has(char.id) && !pickedIds.has(char.id)
    );
    const [visitor] = pickWeightedChars(grandLineVisitors, 1, rng, islandIdx);
    if (visitor) {
      if (res.length >= count) res[res.length - 1] = visitor;
      else res.push(visitor);
    }
  }

  return res;
}

export function useConsumableOutOfBattle(run, itemId, targetUid = null, opts = {}) {
  const item = CONSUMABLES[itemId];
  if (!item || !item.usableOutOfBattle) {
    return { ok: false, reason: 'Item nao pode ser usado fora de batalha.' };
  }
  const stock = run.bag?.consumables?.[itemId] || 0;
  if (stock <= 0) {
    return { ok: false, reason: 'Sem unidades desse item na bolsa.' };
  }

  const synergies = computeCrewSynergies(run.crew, run.bench);
  const healMult = synergies.summary.healMult || 1.0;
  const effect = item.effect || {};
  const canRevive = Boolean(effect.revive);
  const healed = [];
  let upgradedMove = null;
  let learnedHaki = null;

  if (effect.upgradeMove) {
    const found = targetUid ? findMemberEntry(run, targetUid) : findMemberEntry(run, run.crew[0]?.uid);
    if (!found) {
      return { ok: false, reason: 'Tripulante inválido.' };
    }
    const upRes = upgradeMemberMove(run, found.member.uid, { skillSlot: opts?.skillSlot || 'classSpecial', free: true });
    if (!upRes.ok) return upRes;
    upgradedMove = upRes.nextMove;
  } else if (effect.learnHaki) {
    const found = targetUid ? findMemberEntry(run, targetUid) : findMemberEntry(run, run.crew[0]?.uid);
    if (!found) {
      return { ok: false, reason: 'Tripulante inválido.' };
    }
    const hakiRes = learnHaki(run, found.member.uid, effect.learnHaki, { free: true });
    if (!hakiRes.ok) return hakiRes;
    learnedHaki = effect.learnHaki;
  } else if (effect.target === 'party') {
    const everyone = [...(run.crew || []), ...(run.bench || [])];
    for (const member of everyone) {
      const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
      member.maxHp = stats.maxHp;
      // Itens de cura comuns NAO revivem aliados desmaiados (hp <= 0)
      if (member.hp <= 0 && !canRevive) continue;
      if (member.hp < member.maxHp) {
        const prevHp = member.hp;
        const amount = Math.max(1, Math.round(member.maxHp * (effect.healPct || 0.35) * healMult));
        member.hp = Math.min(member.maxHp, member.hp + amount);
        healed.push({ uid: member.uid, amount: member.hp - prevHp, revived: prevHp <= 0 && member.hp > 0 });
      }
    }
    if (healed.length === 0) {
      return { ok: false, reason: 'Nenhum tripulante de pe precisa de cura (desmaiados exigem Taverna ou Elixir).' };
    }
  } else {
    const found = targetUid
      ? findMemberEntry(run, targetUid)
      : findMemberEntry(run, run.crew[0]?.uid);
    if (!found) {
      return { ok: false, reason: 'Alvo invalido para cura.' };
    }
    const member = found.member;
    const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
    member.maxHp = stats.maxHp;
    if (member.hp <= 0 && !canRevive) {
      return { ok: false, reason: 'Pirata desmaiado! Itens comuns nao revivem. Use um Elixir de Reanimacao ou descanse na Taverna.' };
    }
    if (member.hp >= member.maxHp) {
      return { ok: false, reason: 'Este tripulante ja esta com o HP cheio.' };
    }
    const prevHp = member.hp;
    const amount = Math.max(1, Math.round(member.maxHp * (effect.healPct || 0.5) * healMult));
    member.hp = Math.min(member.maxHp, member.hp + amount);
    healed.push({ uid: member.uid, amount: member.hp - prevHp, revived: prevHp <= 0 && member.hp > 0 });
  }

  run.bag.consumables[itemId] = stock - 1;
  if (run.bag.consumables[itemId] <= 0) {
    delete run.bag.consumables[itemId];
  }
  return { ok: true, healed, doctorBonus: synergies.doctor, upgradedMove, learnedHaki };
}

const ISLAND_CLEAR_ITEMS = [
  'elixir_reanimacao',
  'pergaminho_tecnica',
  'saque_binks',
  'pergaminho_tecnica',
  'manual_armamento',
  'pergaminho_tecnica',
  'manual_observacao',
  'pergaminho_tecnica',
  'elixir_reanimacao',
  'pergaminho_tecnica',
  'saque_binks',
  'manual_armamento',
  'pergaminho_tecnica',
  'manual_observacao',
  'elixir_reanimacao'
];

export function awardIslandClearReward(run, islandIndex = run?.islandIndex || 0) {
  if (!run) return { type: 'island_item', itemId: 'elixir_reanimacao', xpGained: 0, levelUps: [], alreadyAwarded: true };
  if (!run.islandBonusClaimed || typeof run.islandBonusClaimed !== 'object') {
    run.islandBonusClaimed = {};
  }
  const key = String(islandIndex);
  if (run.islandBonusClaimed[key]?.type === 'island_item') {
    return { ...run.islandBonusClaimed[key], alreadyAwarded: true };
  }
  if (!run.bag) run.bag = { fruits: [], equips: [], consumables: {} };
  if (!run.bag.consumables || typeof run.bag.consumables !== 'object') {
    run.bag.consumables = {};
  }
  const itemId = ISLAND_CLEAR_ITEMS[islandIndex % ISLAND_CLEAR_ITEMS.length] || 'elixir_reanimacao';
  run.bag.consumables[itemId] = (run.bag.consumables[itemId] || 0) + 1;
  const record = {
    type: 'island_item',
    itemId,
    xpGained: 0,
    levelUps: []
  };
  run.islandBonusClaimed[key] = record;
  return { ...record, alreadyAwarded: false };
}

export function awardIslandXpBonus(run, islandIndex = run?.islandIndex || 0) {
  return awardIslandClearReward(run, islandIndex);
}

export function grantXpToCrew(run, totalXp) {
  const events = [];
  const baseXp = Math.max(0, Math.round(totalXp || 0));
  if (baseXp <= 0) return events;

  const synergies = computeCrewSynergies(run.crew, run.bench);

  const applyToMember = (member, xpAmount, isBench = false) => {
    if (xpAmount <= 0) return;
    const tpl = CREW_POOL[member.charId];
    const oldLevel = member.level;
    const oldXp = member.xp || 0;
    const oldXpNext = xpToNext(oldLevel);
    const oldMaxHp = member.maxHp;
    member.xp += xpAmount;

    while (member.xp >= xpToNext(member.level)) {
      member.xp -= xpToNext(member.level);
      member.level += 1;
    }

    let unlockedMoveName = null;
    let gainedStatPoints = 0;
    if (member.level > oldLevel) {
      const prevGranted = Math.max(oldLevel, member.statPointsGrantedLevel || oldLevel);
      const levelsEarned = Math.max(0, member.level - prevGranted);
      if (levelsEarned > 0) {
        const pts = levelsEarned * STAT_POINTS_PER_LEVEL;
        if (member.charId === 'custom_hero') {
          gainedStatPoints = pts;
          member.statPoints = Math.max(0, Math.floor(member.statPoints || 0)) + pts;
        } else {
          autoAllocateRoleStatPoints(member, pts);
        }
        member.statPointsGrantedLevel = member.level;
      }
      const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
      member.maxHp = stats.maxHp;
      const hpDiff = Math.max(0, member.maxHp - oldMaxHp);
      if (member.hp > 0) {
        member.hp = Math.min(member.maxHp, member.hp + Math.round(hpDiff * 0.6));
      }
      const tree = tpl?.moveTree;
      if (Array.isArray(tree) && tree.length > 0) {
        const sl = ensureMemberSkillLevels(member);
        let targetTier = Math.max(member.moveTier || 0, sl.classSpecial || 0);
        for (const ms of MOVE_LEVEL_MILESTONES) {
          if (member.level >= ms.level && ms.tier < tree.length) {
            targetTier = Math.max(targetTier, ms.tier);
          }
        }
        if (targetTier > (sl.classSpecial || 0)) {
          sl.classSpecial = targetTier;
          member.moveTier = targetTier;
          unlockedMoveName = tree[targetTier]?.name || null;
        } else {
          member.moveTier = sl.classSpecial;
        }
      }
    }

    events.push({
      uid: member.uid,
      charId: member.charId,
      name: tpl ? tpl.shortName : member.charId,
      oldLevel,
      newLevel: member.level,
      oldXp,
      oldXpNext,
      newXp: member.xp,
      newXpNext: xpToNext(member.level),
      xpGained: xpAmount,
      isBench,
      unlockedMoveName,
      gainedStatPoints
    });
  };

  for (const member of run.crew || []) {
    applyToMember(member, baseXp, false);
  }
  const benchXp = baseXp > 0 ? Math.max(1, Math.floor(baseXp * 0.5)) : 0;
  for (const member of run.bench || []) {
    applyToMember(member, benchXp, true);
  }

  checkAutoConquerorHaki(run);
  return events;
}

function evaluateIslandBountiesInternal(run, islandIndex, { scale = 1, requireIncrease = true } = {}) {
  if (!run || run.faction === 'marine') {
    return { islandIndex: islandIndex || 0, totalBefore: 0, totalAfter: 0, delta: 0, awards: [] };
  }
  const idx = typeof islandIndex === 'number' ? islandIndex : (run.islandIndex || 0);
  if (!Array.isArray(run.bountyHistory)) {
    run.bountyHistory = [];
  }

  const totalBefore = Math.round(run.bounty || 0);
  const synergies = computeCrewSynergies(run.crew || [], run.bench || []);
  const islandMult = 1 + idx * 0.65;
  const battlesWon = run.stats?.battlesWon || 0;
  const bossesDefeated = run.stats?.bossesDefeated || 0;
  const totalDamage = run.stats?.totalDamage || 0;
  const progressMult =
    1 + Math.min(0.45, battlesWon * 0.02 + bossesDefeated * 0.08 + Math.min(0.15, totalDamage / 40000));

  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const awards = [];

  for (const member of allMembers) {
    const tpl = getTemplate(member.charId);
    const powerScore = computeMemberPowerScore(member, { crew: run.crew, bench: run.bench, synergies });
    const oldBounty = Math.round(member.bounty || 0);
    const rawCandidate =
      Math.pow(Math.max(100, powerScore) / 100, 1.65) * 620000 * islandMult * progressMult * scale;
    let newBounty = Math.round(rawCandidate / 100000) * 100000;
    if (requireIncrease) {
      newBounty = Math.max(newBounty, oldBounty + 100000, 100000);
    } else {
      newBounty = Math.max(newBounty, oldBounty, 100000);
    }
    member.bounty = newBounty;
    awards.push({
      uid: member.uid,
      charId: member.charId,
      name: tpl?.shortName || tpl?.name || member.charId,
      oldBounty,
      newBounty,
      delta: newBounty - oldBounty,
      powerScore
    });
  }

  const totalAfter = awards.reduce((sum, a) => sum + a.newBounty, 0);
  run.bounty = totalAfter;
  const delta = totalAfter - totalBefore;

  const entry = {
    islandIndex: idx,
    totalBefore,
    totalAfter,
    delta,
    awards
  };
  run.bountyHistory.push(entry);
  return entry;
}

/**
 * Avalia e atribui recompensas da Marinha para toda a tripulacao ao concluir uma ilha.
 * Evita duplicar avaliacoes para a mesma `islandIndex`.
 */
export function awardIslandBounties(run, islandIndex = run?.islandIndex) {
  if (!run || run.faction === 'marine') {
    return { islandIndex: islandIndex || 0, totalBefore: 0, totalAfter: 0, delta: 0, awards: [] };
  }
  const idx = typeof islandIndex === 'number' ? islandIndex : (run.islandIndex || 0);
  if (!Array.isArray(run.bountyHistory)) {
    run.bountyHistory = [];
  }

  const existing = run.bountyHistory.find((entry) => entry.islandIndex === idx);
  if (existing) {
    return {
      islandIndex: idx,
      totalBefore: existing.totalAfter ?? (run.bounty || 0),
      totalAfter: existing.totalAfter ?? (run.bounty || 0),
      delta: 0,
      awards: [],
      alreadyAwarded: true
    };
  }

  return evaluateIslandBountiesInternal(run, idx, { scale: 1, requireIncrease: true });
}

export function advanceToNextIsland(run, rng = Math.random) {
  if (!run) return { ok: false, reason: 'Run invalida.' };

  if (run.islandIndex >= ISLAND_LIST.length - 1) {
    run.status = 'victory';
    return { ok: true, victory: true, islandIndex: run.islandIndex };
  }

  run.islandIndex += 1;
  run.map = generateIslandMap(run.islandIndex, rng);
  run.currentNodeId = run.map.currentNodeId;

  const synergies = computeCrewSynergies(run.crew, run.bench);
  const healPct = synergies.summary.cookCount >= 2 ? 0.85 : synergies.cook ? 0.75 : 0.50;
  for (const member of [...(run.crew || []), ...(run.bench || [])]) {
    const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
    member.maxHp = stats.maxHp;
    const minRestored = Math.max(1, Math.round(member.maxHp * 0.50));
    const healed = member.hp + Math.round(member.maxHp * healPct);
    member.hp = clamp(Math.max(minRestored, healed), 1, member.maxHp);
  }

  const ship = ensureShipState(run);
  if (ship && ship.hp < ship.maxHp) {
    const dockRepair = Math.max(1, Math.round(ship.maxHp * 0.35));
    ship.hp = clamp(ship.hp + dockRepair, 1, ship.maxHp);
  }

  return {
    ok: true,
    victory: false,
    islandIndex: run.islandIndex,
    map: run.map
  };
}

function rehydrateMapReferences(map) {
  if (!map || !Array.isArray(map.nodes)) return map;
  const nodeById = {};
  for (const node of map.nodes) {
    nodeById[node.id] = node;
  }
  map.nodeById = nodeById;
  if (Array.isArray(map.layers)) {
    map.layers = map.layers.map((layer) => layer.map((n) => nodeById[n.id] || n));
  }
  return map;
}

function migrateMember(member) {
  if (!member || typeof member !== 'object') return;
  member.bounty ??= 0;
  member.damageDealt ??= 0;
  member.moveTier ??= 0;
  member.weaponLevel = clamp(Math.floor(Number(member.weaponLevel || 0)), 0, MAX_EQUIP_UPGRADE_LEVEL);
  member.armorLevel = clamp(Math.floor(Number(member.armorLevel || 0)), 0, MAX_EQUIP_UPGRADE_LEVEL);
  member.pinNeutralDeck = Boolean(member.pinNeutralDeck);
  ensureMemberSkillLevels(member);
  if (!member.haki || typeof member.haki !== 'object') {
    member.haki = { armament: false, observation: false };
  } else {
    member.haki.armament = Boolean(member.haki.armament);
    member.haki.observation = Boolean(member.haki.observation);
  }
  if (member.equipId === 'manual_haki') {
    member.equipId = null;
    member.haki.armament = true;
  }
  member.weaponId ??= null;
  member.armorId ??= null;
  if (member.equipId && EQUIPMENTS[member.equipId]) {
    const cat = getEquipCategory(EQUIPMENTS[member.equipId]);
    if (cat === 'weapon' && !member.weaponId) {
      member.weaponId = member.equipId;
    } else if (cat === 'armor' && !member.armorId) {
      member.armorId = member.equipId;
    }
  }
  member.equipId = member.weaponId || member.armorId || null;
  const al = (member.allocatedStats && typeof member.allocatedStats === 'object') ? member.allocatedStats : {};
  member.allocatedStats = {
    hp: Math.max(0, Math.floor(al.hp || 0)),
    atk: Math.max(0, Math.floor(al.atk || 0)),
    def: Math.max(0, Math.floor(al.def || 0)),
    spd: Math.max(0, Math.floor(al.spd || 0)),
    wil: Math.max(0, Math.floor(al.wil || 0))
  };
  const spent = Object.values(member.allocatedStats).reduce((a, b) => a + b, 0);
  const curLevel = Math.max(1, Math.floor(member.level || 1));
  const grantedLevel = Math.max(1, Math.floor(member.statPointsGrantedLevel || (spent > 0 ? curLevel : 1)));
  member.statPoints = Math.max(0, Math.floor(member.statPoints || 0));
  if (curLevel > grantedLevel) {
    const pts = (curLevel - grantedLevel) * STAT_POINTS_PER_LEVEL;
    if (member.charId === 'custom_hero') {
      member.statPoints += pts;
    } else {
      autoAllocateRoleStatPoints(member, pts);
    }
    member.statPointsGrantedLevel = curLevel;
  } else {
    member.statPointsGrantedLevel = grantedLevel;
  }
}

export function travelToWorldIsland(run, islandId, rng = Math.random) {
  if (!run || run.mode !== 'chronicle') {
    return { ok: false, reason: 'Disponível apenas no Modo Crônica.' };
  }
  run.world ??= createInitialWorldState();
  const node = WORLD_NODES[islandId];
  if (!node) return { ok: false, reason: 'Ilha desconhecida.' };
  const available = getAvailableWorldIslandIds(run.world);
  if (!available.includes(islandId) || !isSeaUnlocked(run.world, node.sea)) {
    return { ok: false, reason: 'Rota ainda bloqueada pelo Log Pose.' };
  }

  const islandIndex = Math.max(0, ISLAND_LIST.findIndex((isl) => isl.id === islandId));
  run.islandIndex = islandIndex;
  run.world.currentIslandId = islandId;
  run.world.currentSea = node.sea;
  if (!Array.isArray(run.world.visitedIslandIds)) run.world.visitedIslandIds = [];
  if (!run.world.visitedIslandIds.includes(islandId)) {
    run.world.visitedIslandIds.push(islandId);
  }
  if (!run.world.islandVisitCounts || typeof run.world.islandVisitCounts !== 'object') {
    run.world.islandVisitCounts = {};
  }
  run.world.islandVisitCounts[islandId] = (run.world.islandVisitCounts[islandId] || 0) + 1;
  const revisitCount = getIslandRevisitCount(run.world, islandId);

  const effectiveIslandIndex = getChronicleEffectiveIslandIndex(run, islandId);
  const faction = run.faction === 'marine' ? 'marine' : 'pirate';
  run.map = generateIslandMap(islandIndex, rng, { faction, effectiveIslandIndex, revisitCount });
  run.currentNodeId = run.map.currentNodeId;

  const synergies = computeCrewSynergies(run.crew, run.bench);
  const healPct = synergies.summary.cookCount >= 2 ? 0.85 : synergies.cook ? 0.75 : 0.50;
  for (const member of [...(run.crew || []), ...(run.bench || [])]) {
    const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
    member.maxHp = stats.maxHp;
    const minRestored = Math.max(1, Math.round(member.maxHp * 0.50));
    const healed = member.hp + Math.round(member.maxHp * healPct);
    member.hp = clamp(Math.max(minRestored, healed), 1, member.maxHp);
  }

  const ship = ensureShipState(run);
  if (ship && ship.hp < ship.maxHp) {
    const dockRepair = Math.max(1, Math.round(ship.maxHp * 0.35));
    ship.hp = clamp(ship.hp + dockRepair, 1, ship.maxHp);
  }

  return {
    ok: true,
    islandId,
    islandIndex,
    effectiveIslandIndex,
    revisitCount,
    map: run.map
  };
}

export function markWorldIslandConquered(run, islandId) {
  if (!run || run.mode !== 'chronicle') return { ok: false };
  run.world ??= createInitialWorldState();
  if (!Array.isArray(run.world.completedIslandIds)) run.world.completedIslandIds = [];
  if (!Array.isArray(run.world.unlockedSeaIds)) run.world.unlockedSeaIds = ['east_blue'];

  const firstTime = !run.world.completedIslandIds.includes(islandId);
  if (firstTime) {
    run.world.completedIslandIds.push(islandId);
  }

  const unlockedSeas = [];
  const node = WORLD_NODES[islandId];
  if (node?.unlocksSea && !run.world.unlockedSeaIds.includes(node.unlocksSea)) {
    run.world.unlockedSeaIds.push(node.unlocksSea);
    unlockedSeas.push(node.unlocksSea);
  }
  if (islandId === 'loguetown' && !run.world.unlockedSeaIds.includes('paradise')) {
    run.world.unlockedSeaIds.push('paradise');
    unlockedSeas.push('paradise');
  }
  if ((islandId === 'sabaody' || islandId === 'marineford') && !run.world.unlockedSeaIds.includes('new_world')) {
    run.world.unlockedSeaIds.push('new_world');
    unlockedSeas.push('new_world');
  }

  const readyForImu = islandId === 'egghead';
  if (readyForImu) {
    run.eggheadCleared = true;
    return { ok: true, firstTime, unlockedSeas, victory: false, readyForImu: true };
  }
  return { ok: true, firstTime, unlockedSeas, victory: false, readyForImu: false };
}

const SLOT_TO_APPEARANCE_KEY = {
  hat: 'hatId',
  accessory: 'accessoryId',
  top: 'topId',
  bottom: 'bottomId',
  coat: 'coatId',
  weapon: 'weaponId'
};

export function updateProtagonistAppearance(run, appearancePatch = {}, composedImages = null) {
  if (!run || !run.protagonist) return { ok: false, reason: 'Protagonista inválido.' };
  run.protagonist.appearance = {
    ...DEFAULT_PROTAGONIST_APPEARANCE,
    ...(run.protagonist.appearance || {}),
    ...(appearancePatch || {})
  };
  syncCustomHeroTemplate(run.protagonist, composedImages);
  syncEquipBonusesToMembers(run);
  const hero = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  if (hero) {
    syncMemberMaxHp(hero, run.crew, run.bench, true);
  }
  return { ok: true, appearance: run.protagonist.appearance };
}

export function buyWardrobeItem(run, itemId, composedImages = null) {
  if (!run || run.mode !== 'chronicle' || !run.protagonist) {
    return { ok: false, reason: 'Disponível apenas no Modo Crônica.' };
  }
  const item = getCosmeticById(itemId);
  if (!item) return { ok: false, reason: 'Peça de roupa inválida.' };
  if (item.faction !== 'any' && item.faction !== run.faction) {
    return { ok: false, reason: 'Esta peça é exclusiva da outra facção.' };
  }
  if (run.faction === 'marine' && typeof item.rankIdxReq === 'number') {
    const rank = getMarineRankForRenown(run.marineRenown || 0);
    if (rank.index < item.rankIdxReq) {
      return { ok: false, reason: 'Patente da Marinha insuficiente para este uniforme.' };
    }
  }
  run.wardrobe ??= { ownedIds: getStarterOwnedCosmeticIds(run.protagonist.classId) };
  if (!Array.isArray(run.wardrobe.ownedIds)) run.wardrobe.ownedIds = [];

  const alreadyOwned = run.wardrobe.ownedIds.includes(itemId);
  if (!alreadyOwned) {
    if ((run.berries || 0) < item.price) {
      return { ok: false, reason: 'Berries insuficientes.' };
    }
    run.berries -= item.price;
    run.wardrobe.ownedIds.push(itemId);
  }

  const appKey = SLOT_TO_APPEARANCE_KEY[item.slot];
  if (appKey) {
    updateProtagonistAppearance(run, { [appKey]: itemId }, composedImages);
  } else {
    syncEquipBonusesToMembers(run);
    const hero = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
    if (hero) syncMemberMaxHp(hero, run.crew, run.bench, true);
  }
  return { ok: true, item, alreadyOwned };
}

function hydrateParsedRun(parsed, forceMode = null) {
  if (!parsed || parsed.version !== SAVE_VERSION) return null;

  parsed.runId ??= nextUid('run');
  parsed.equipLevels = (parsed.equipLevels && typeof parsed.equipLevels === 'object') ? parsed.equipLevels : {};
  parsed.protagonistWeaponLevel = clamp(Math.floor(Number(parsed.protagonistWeaponLevel || 0)), 0, MAX_EQUIP_UPGRADE_LEVEL);

  if (forceMode === 'chronicle' || parsed.mode === 'chronicle') {
    parsed.mode = 'chronicle';
    parsed.faction = parsed.faction === 'marine' ? 'marine' : 'pirate';
    parsed.marineRenown ??= 0;
    parsed.marineRankId = getMarineRankForRenown(parsed.marineRenown).id;
    parsed.capturedPirates = Array.isArray(parsed.capturedPirates) ? parsed.capturedPirates : [];
    parsed.world ??= createInitialWorldState();
    if (!parsed.world.islandVisitCounts || typeof parsed.world.islandVisitCounts !== 'object') {
      parsed.world.islandVisitCounts = { [parsed.world.currentIslandId || 'shells_town']: 1 };
    }
    parsed.protagonist ??= {
      name: parsed.faction === 'marine' ? 'Recruta' : 'Viajante',
      epithet: parsed.faction === 'marine' ? 'Justiça nas Águas' : 'Sem Bandeira',
      faction: parsed.faction,
      classId: 'lutador',
      type: 'STR',
      appearance: { ...DEFAULT_PROTAGONIST_APPEARANCE }
    };
    parsed.wardrobe ??= { ownedIds: getStarterOwnedCosmeticIds(parsed.protagonist.classId) };
    if (!Array.isArray(parsed.wardrobe.ownedIds)) {
      parsed.wardrobe.ownedIds = getStarterOwnedCosmeticIds(parsed.protagonist.classId);
    }
    syncCustomHeroTemplate(parsed.protagonist, null);
    if (parsed.faction === 'marine') {
      applyMarineRenown(parsed, 0);
    }
  } else {
    parsed.mode = parsed.mode === 'mayhem' ? 'mayhem' : 'story';
  }

  parsed.bounty ??= 0;
  parsed.bountyHistory ??= [];
  parsed.rankRecorded ??= false;
  parsed.islandBonusClaimed ??= {};

  if (!parsed.ship || typeof parsed.ship !== 'object') {
    const capTpl = CREW_POOL[parsed.starterId];
    const baseShipHp = SHIP_TIERS[0]?.maxHullHp || 70;
    parsed.ship = {
      tier: 0,
      name: parsed.starterId === 'luffy' ? 'Going Merry' : `Navio de ${capTpl?.shortName || 'Piratas'}`,
      figurehead: 'ram',
      hp: baseShipHp,
      maxHp: baseShipHp,
      assignments: {},
      lastAttackReport: null
    };
  }

  ensureShipState(parsed);

  for (const member of [...(parsed.crew || []), ...(parsed.bench || [])]) {
    migrateMember(member);
  }
  syncEquipBonusesToMembers(parsed);
  if (parsed.mode === 'chronicle') {
    const hero = [...(parsed.crew || []), ...(parsed.bench || [])].find((m) => m.charId === 'custom_hero');
    if (hero) {
      syncMemberMaxHp(hero, parsed.crew, parsed.bench, true);
    }
  }

  autoAssignShipStations(parsed);

  if (Array.isArray(parsed.bag?.equips)) {
    let convertedArm = 0;
    parsed.bag.equips = parsed.bag.equips.filter((id) => {
      if (id === 'manual_haki') {
        convertedArm += 1;
        return false;
      }
      return true;
    });
    if (convertedArm > 0) {
      parsed.bag.consumables ??= {};
      parsed.bag.consumables.manual_armamento = (parsed.bag.consumables.manual_armamento || 0) + convertedArm;
    }
  }

  if (!parsed.seenRecruitsOnIsland || typeof parsed.seenRecruitsOnIsland !== 'object') {
    parsed.seenRecruitsOnIsland = {};
  }
  if (!Array.isArray(parsed.defeatedEnemies)) {
    parsed.defeatedEnemies = [];
  }
  if (!parsed.stats || typeof parsed.stats !== 'object') {
    parsed.stats = { battlesWon: 0, bossesDefeated: 0, enemiesDefeated: 0, totalDamage: 0, totalBerriesEarned: 0 };
  } else {
    parsed.stats.enemiesDefeated ??= 0;
    parsed.stats.totalBerriesEarned ??= 0;
  }
  if (Array.isArray(parsed.crew) && parsed.crew.length > MAX_ACTIVE_CREW) {
    const overflow = parsed.crew.splice(MAX_ACTIVE_CREW);
    parsed.bench = [...(parsed.bench || []), ...overflow];
  }
  if (parsed.map) {
    rehydrateMapReferences(parsed.map);
  }
  return parsed;
}

export function saveChronicleRun(run) {
  if (typeof localStorage === 'undefined' || !run) return false;
  try {
    localStorage.setItem(CHRONICLE_SAVE_KEY, JSON.stringify(run));
    return true;
  } catch {
    return false;
  }
}

export function loadChronicleRun() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CHRONICLE_SAVE_KEY);
    if (!raw) return null;
    return hydrateParsedRun(JSON.parse(raw), 'chronicle');
  } catch {
    return null;
  }
}

export function clearChronicleRun() {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.removeItem(CHRONICLE_SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function saveRun(run) {
  if (typeof localStorage === 'undefined' || !run) return false;
  try {
    const key = run.mode === 'chronicle' ? CHRONICLE_SAVE_KEY : SAVE_KEY;
    localStorage.setItem(key, JSON.stringify(run));
    return true;
  } catch {
    return false;
  }
}

export function loadRun() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return hydrateParsedRun(JSON.parse(raw), null);
  } catch {
    return null;
  }
}

export function clearSavedRun() {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadBountyRank() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOUNTY_RANK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.bounty === 'number')
      .sort((a, b) => b.bounty - a.bounty || (b.battlesWon || 0) - (a.battlesWon || 0))
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function recordRunToBountyRank(run) {
  const existingRank = loadBountyRank();
  if (!run) return existingRank;
  if (run.rankRecorded === true) {
    return existingRank;
  }

  const idx = run.islandIndex || 0;
  if (!Array.isArray(run.bountyHistory)) {
    run.bountyHistory = [];
  }

  const alreadyEvaluatedCurrent = run.bountyHistory.some((h) => h.islandIndex === idx);
  const battlesWon = run.stats?.battlesWon || 0;
  const bossesDefeated = run.stats?.bossesDefeated || 0;
  const totalDamage = run.stats?.totalDamage || 0;
  const hasProgress = battlesWon > 0 || totalDamage > 0 || run.status === 'victory';

  if (run.faction !== 'marine' && !alreadyEvaluatedCurrent && hasProgress) {
    if (run.status === 'victory' || bossesDefeated > idx) {
      awardIslandBounties(run, idx);
    } else {
      const partialScale = clamp(0.38 + (battlesWon % 5) * 0.12, 0.38, 0.80);
      evaluateIslandBountiesInternal(run, idx, {
        scale: partialScale,
        requireIncrease: (run.bounty || 0) === 0
      });
    }
  }

  const captain =
    (run.crew || []).find((m) => m.charId === run.starterId) ||
    (run.crew || [])[0] ||
    (run.bench || [])[0] ||
    null;
  const captainId = captain?.charId || run.starterId || 'luffy';
  const captainName = run.mode === 'chronicle' && run.protagonist?.name
    ? run.protagonist.name
    : (CREW_POOL[captainId]?.shortName || CREW_POOL[captainId]?.name || captainId);
  const marineRankTitle = run.mode === 'chronicle' && run.faction === 'marine'
    ? getMarineRankForRenown(run.marineRenown || 0).title
    : null;

  const entry = {
    runId: run.runId || nextUid('run'),
    mode: run.mode || 'story',
    faction: run.mode === 'chronicle' ? (run.faction || 'pirate') : null,
    captainId,
    captainName,
    marineRankTitle,
    marineRenown: run.mode === 'chronicle' && run.faction === 'marine' ? Math.round(run.marineRenown || 0) : 0,
    crewSize: (run.crew?.length || 0) + (run.bench?.length || 0),
    islandReached: run.mode === 'chronicle' ? Math.max(1, (run.world?.completedIslandIds?.length || 0) + 1) : (idx + 1),
    victory: run.status === 'victory',
    bounty: run.faction === 'marine' ? 0 : Math.round(run.bounty || 0),
    battlesWon,
    dateIso: new Date().toISOString()
  };

  const merged = existingRank.filter((item) => item.runId !== entry.runId);
  merged.push(entry);
  merged.sort(
    (a, b) =>
      b.bounty - a.bounty ||
      Number(Boolean(b.victory)) - Number(Boolean(a.victory)) ||
      (b.battlesWon || 0) - (a.battlesWon || 0)
  );
  const top12 = merged.slice(0, 12);
  run.rankRecorded = true;

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(BOUNTY_RANK_KEY, JSON.stringify(top12));
    } catch {
      // Ignora erro de quota ou modo privado
    }
  }

  return top12;
}

export function loadImuRank() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(IMU_RANK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.imuDamage === 'number' && entry.imuDamage > 0)
      .sort((a, b) => b.imuDamage - a.imuDamage || (b.turnsSurvived || 0) - (a.turnsSurvived || 0))
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function recordRunToImuRank(run) {
  const existingRank = loadImuRank();
  if (!run) return existingRank;
  const rec = run.imuRecord;
  const damage = Math.max(0, Math.round(rec?.damageDealt || 0));
  if (damage <= 0) return existingRank;

  const captain =
    (run.crew || []).find((m) => m.charId === 'custom_hero') ||
    (run.crew || []).find((m) => m.charId === run.starterId) ||
    (run.crew || [])[0] ||
    null;
  const captainId = captain?.charId || run.starterId || 'custom_hero';
  const captainName = run.protagonist?.name || CREW_POOL[captainId]?.shortName || 'Capitão';
  const faction = run.faction === 'marine' ? 'marine' : 'pirate';

  const entry = {
    runId: run.runId || nextUid('run'),
    mode: run.mode || 'story',
    faction,
    captainId,
    captainName,
    crewSize: (run.crew?.length || 0) + (run.bench?.length || 0),
    imuDamage: damage,
    turnsSurvived: Math.max(1, Math.round(rec?.turnsSurvived || 1)),
    imuHpPctLeft: typeof rec?.imuHpPctLeft === 'number' ? rec.imuHpPctLeft : 100,
    victory: Boolean(rec?.defeatedImu),
    dateIso: new Date().toISOString()
  };

  const merged = existingRank.filter((item) => item.runId !== entry.runId);
  merged.push(entry);
  merged.sort((a, b) => b.imuDamage - a.imuDamage || (b.turnsSurvived || 0) - (a.turnsSurvived || 0));
  const top12 = merged.slice(0, 12);
  run.imuRankRecorded = true;

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(IMU_RANK_KEY, JSON.stringify(top12));
    } catch {
      // Ignora erro de quota ou modo privado
    }
  }
  return top12;
}

const ROGUE_BUFFS_KEY = 'glr_rogue_buffs_v1';
const ROGUE_PENDING_KEY = 'glr_rogue_pending_v1';
let memoryRogueBuffs = { counts: {}, totalChoices: 0 };
let memoryPendingRogue = [];

export function loadRogueBuffs() {
  if (typeof localStorage === 'undefined') {
    return { counts: { ...memoryRogueBuffs.counts }, totalChoices: memoryRogueBuffs.totalChoices || 0 };
  }
  try {
    const raw = localStorage.getItem(ROGUE_BUFFS_KEY);
    if (!raw) return { counts: {}, totalChoices: 0 };
    const parsed = JSON.parse(raw);
    return {
      counts: parsed?.counts && typeof parsed.counts === 'object' ? { ...parsed.counts } : {},
      totalChoices: Math.max(0, Number(parsed?.totalChoices || 0))
    };
  } catch {
    return { counts: {}, totalChoices: 0 };
  }
}

export function saveRogueBuffs(data) {
  const clean = {
    counts: data?.counts && typeof data.counts === 'object' ? { ...data.counts } : {},
    totalChoices: Math.max(0, Number(data?.totalChoices || 0))
  };
  memoryRogueBuffs = clean;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(ROGUE_BUFFS_KEY, JSON.stringify(clean));
    } catch {
      // Ignora erro de quota
    }
  }
  return clean;
}

export function resetRogueBuffs() {
  memoryRogueBuffs = { counts: {}, totalChoices: 0 };
  memoryPendingRogue = [];
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(ROGUE_BUFFS_KEY);
      localStorage.removeItem(ROGUE_PENDING_KEY);
    } catch {
      // Ignora
    }
  }
}

export function getPendingRogueBuffChoices() {
  let ids = memoryPendingRogue;
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(ROGUE_PENDING_KEY);
      ids = raw ? JSON.parse(raw) : [];
    } catch {
      ids = [];
    }
  }
  if (!Array.isArray(ids)) return [];
  return ids.map((id) => ROGUE_BUFF_BY_ID[id]).filter(Boolean);
}

export function clearPendingRogueBuffChoices() {
  memoryPendingRogue = [];
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(ROGUE_PENDING_KEY);
    } catch {
      // Ignora
    }
  }
}

export function rollRogueBuffChoices(rng = Math.random, count = 3) {
  const pool = [...ROGUE_BUFFS];
  const picked = [];
  const rand = typeof rng === 'function' ? rng : Math.random;
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(rand() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  const ids = picked.map((b) => b.id);
  memoryPendingRogue = ids;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(ROGUE_PENDING_KEY, JSON.stringify(ids));
    } catch {
      // Ignora
    }
  }
  return picked;
}

export function grantRogueBuff(buffId) {
  if (!ROGUE_BUFF_BY_ID[buffId]) return { ok: false, reason: 'Buff inválido.' };
  const state = loadRogueBuffs();
  state.counts[buffId] = (state.counts[buffId] || 0) + 1;
  state.totalChoices = (state.totalChoices || 0) + 1;
  saveRogueBuffs(state);
  clearPendingRogueBuffChoices();
  return { ok: true, buff: ROGUE_BUFF_BY_ID[buffId], count: state.counts[buffId], state };
}

export function getActiveRogueBuffSummaryList() {
  const state = loadRogueBuffs();
  return Object.entries(state.counts || {})
    .filter(([, n]) => n > 0)
    .map(([id, n]) => ({ ...ROGUE_BUFF_BY_ID[id], count: n }))
    .filter((x) => x.id);
}

export function computeRogueBuffBonuses(run = null) {
  const state = loadRogueBuffs();
  const counts = state.counts || {};
  const allCrew = [...(run?.crew || []), ...(run?.bench || [])];
  const roleCounts = {};
  for (const m of allCrew) {
    const role = m?.role || CREW_POOL[m?.charId]?.role || '';
    if (role) roleCounts[role] = (roleCounts[role] || 0) + 1;
  }

  const capCount = roleCounts['Capitão'] || 0;
  const swordCount = roleCounts['Espadachim'] || 0;

  let berryBonusPct = (counts.rogue_gold_rush || 0) * 0.45;
  if (counts.rogue_3cap_gold > 0) {
    if (capCount >= 3) berryBonusPct += counts.rogue_3cap_gold * 1.30;
    else if (capCount >= 2) berryBonusPct += counts.rogue_3cap_gold * 0.75;
  }

  const xpBonusPct = (counts.rogue_xp_surge || 0) * 0.45;
  const hordeDmgMult = 1 + (counts.rogue_horde_power || 0) * 0.65;
  const hordeDiscountMult = Math.max(0.40, 1 - (counts.rogue_horde_discount || 0) * 0.20);
  const imuDmgMult = 1 + (counts.rogue_imu_slayer || 0) * 0.55;
  const skillPowerPct = (counts.rogue_fruit_mastery || 0) * 0.45;

  const roleAtkBonus = {};
  const roleHpBonus = {};
  const roleCritBonus = {};
  const roleHealBonus = {};
  const roleSpdBonus = {};

  for (const [id, n] of Object.entries(counts)) {
    if (!n || n <= 0) continue;
    const eff = ROGUE_BUFF_BY_ID[id]?.effect;
    if (!eff) continue;
    if (eff.roleDmg) for (const [r, v] of Object.entries(eff.roleDmg)) roleAtkBonus[r] = (roleAtkBonus[r] || 0) + v * n;
    if (eff.roleHp) for (const [r, v] of Object.entries(eff.roleHp)) roleHpBonus[r] = (roleHpBonus[r] || 0) + v * n;
    if (eff.roleCrit) for (const [r, v] of Object.entries(eff.roleCrit)) roleCritBonus[r] = (roleCritBonus[r] || 0) + v * n;
    if (eff.roleHeal) for (const [r, v] of Object.entries(eff.roleHeal)) roleHealBonus[r] = (roleHealBonus[r] || 0) + v * n;
    if (eff.roleSpd) for (const [r, v] of Object.entries(eff.roleSpd)) roleSpdBonus[r] = (roleSpdBonus[r] || 0) + v * n;
  }

  if ((counts.rogue_3sword_bleed || 0) > 0 && swordCount >= 3) {
    const n = counts.rogue_3sword_bleed;
    roleAtkBonus['Espadachim'] = (roleAtkBonus['Espadachim'] || 0) + 0.30 * n;
    roleCritBonus['Espadachim'] = (roleCritBonus['Espadachim'] || 0) + 0.25 * n;
  }

  return {
    totalChoices: state.totalChoices || 0,
    berryBonusPct,
    xpBonusPct,
    hordeDmgMult,
    hordeDiscountMult,
    imuDmgMult,
    skillPowerPct,
    roleAtkBonus,
    roleHpBonus,
    roleCritBonus,
    roleHealBonus,
    roleSpdBonus
  };
}
