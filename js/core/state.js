import { CREW_POOL, ENEMY_POOL, STARTER_IDS } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { generateIslandMap } from './map_gen.js';

export const SAVE_KEY = 'glr_save_v1';
export const SAVE_VERSION = 1;
export const BOUNTY_RANK_KEY = 'glr_bounty_rank_v1';
export const MAX_ACTIVE_CREW = 5;
export const FRONT_LINE_SIZE = 3;
export const BACK_LINE_SIZE = 2;
export const RANGED_DMG_KINDS = new Set(['pierce', 'fire', 'explosive', 'electric', 'dark']);

export const MOVE_LEVEL_MILESTONES = [
  { level: 7, tier: 1 },
  { level: 13, tier: 2 },
  { level: 20, tier: 3 },
  { level: 28, tier: 4 }
];

const MOVE_TIER_COSTS = [180, 340, 560, 820];
const HAKI_COSTS = {
  armament: 300,
  observation: 300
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
  return r === 'lutador' || c === 'lutador' || r === 'capitao' || tpl.id === 'luffy';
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
    cook: { active: 0, bench: 0 },
    doctor: { active: 0, bench: 0 },
    sniper: { active: 0, bench: 0 },
    swordsmen: { active: 0, bench: 0 },
    fighters: { active: 0, bench: 0 },
    strawhats: { active: 0, bench: 0 }
  };

  const countCrewMember = (member, zone) => {
    const tpl = getTemplate(member.charId);
    if (!tpl) return;
    const role = normRole(tpl.role);
    if (role === 'navegador') counts.navigator[zone] += 1;
    if (role === 'cozinheiro') counts.cook[zone] += 1;
    if (role === 'medico') counts.doctor[zone] += 1;
    if (role === 'atirador') counts.sniper[zone] += 1;
    if (role === 'espadachim') counts.swordsmen[zone] += 1;
    if (isFighterTemplate(tpl)) counts.fighters[zone] += 1;
    if (tpl.isStrawHat) counts.strawhats[zone] += 1;
  };

  for (const m of activeListMembers) countCrewMember(m, 'active');
  for (const m of benchListMembers) countCrewMember(m, 'bench');

  const navCount = counts.navigator.active + counts.navigator.bench;
  const cookCount = counts.cook.active + counts.cook.bench;
  const doctorCount = counts.doctor.active + counts.doctor.bench;
  const sniperCount = counts.sniper.active + counts.sniper.bench;
  const swordsmanCount = counts.swordsmen.active + counts.swordsmen.bench;
  const fighterCount = counts.fighters.active + counts.fighters.bench;
  const strawHatCount = counts.strawhats.active + counts.strawhats.bench;

  const summary = {
    cook: cookCount >= 1,
    navigator: navCount >= 1,
    doctor: doctorCount >= 1,
    sniper: sniperCount >= 1,
    swordsmen: swordsmanCount >= 2,
    fighters: fighterCount >= 2,
    strawhats: strawHatCount >= 2,
    cookCount,
    navigatorCount: navCount,
    doctorCount,
    sniperCount,
    swordsmanCount,
    fighterCount,
    strawHatCount,
    berriesBonusPct: navCount >= 1 ? 0.25 : 0,
    spdBonusPct: navCount >= 1 ? 0.08 : 0,
    cookHealPct: cookCount >= 2 ? 0.15 : cookCount >= 1 ? 0.10 : 0,
    tavernDiscountPct: cookCount >= 2 ? 0.20 : cookCount >= 1 ? 0.10 : 0,
    healMult: doctorCount >= 1 ? 1.35 : 1.0,
    hpBonusPct: doctorCount >= 1 ? 0.10 : 0,
    cureDotsAfterBattle: doctorCount >= 1,
    evasionBonus: sniperCount >= 1 ? 0.06 : 0,
    swordsmanCritBonus: swordsmanCount >= 2 ? 0.15 : swordsmanCount === 1 ? 0.06 : 0,
    swordsmanAtkPct: swordsmanCount >= 2 ? 0.08 : 0,
    fighterHpPct: fighterCount >= 2 ? 0.08 : 0,
    willGainPct: fighterCount >= 2 ? 0.15 : 0,
    strawHatAllPct: strawHatCount >= 4 ? 0.12 : strawHatCount >= 2 ? 0.08 : 0
  };

  const activeList = [];

  if (summary.cook) {
    activeList.push({
      id: 'cook',
      name: cookCount >= 2 ? 'Cozinha do Baratie (2+)' : 'Cozinheiro de Bordo',
      description:
        cookCount >= 2
          ? 'Restaura +15% de HP apos batalhas e garante desconto na Taverna.'
          : 'Restaura +10% de HP da equipe ao fim de cada batalha e desconto na Taverna.',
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
  if (summary.doctor) {
    activeList.push({
      id: 'doctor',
      name: 'Medico do Bando',
      description: '+35% eficacia em curas, +10% HP maximo para o bando e remove queimadura/sangramento pos-luta.',
      active: true,
      count: doctorCount,
      fromBench: counts.doctor.bench > 0
    });
  }
  if (summary.sniper) {
    activeList.push({
      id: 'sniper',
      name: 'Cobertura de Atirador',
      description: 'Disparo gratuito na abertura do combate e +6% esquiva para todo o bando.',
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
          ? 'Espadachins recebem +15% chance critica e +8% ATQ.'
          : 'Espadachins recebem +6% chance critica (+15% e +8% ATQ com 2+ espadachins).',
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

  activeList.summary = summary;
  activeList.cook = summary.cook;
  activeList.navigator = summary.navigator;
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

  const synSummary = resolveSynergySummary(crewOrOpts, benchArg);
  const level = Math.max(1, Number(member.level || 1));
  const fruit = member.fruitId ? FRUITS[member.fruitId] || null : null;
  const item = member.equipId ? EQUIPMENTS[member.equipId] || null : null;
  const fp = fruit?.passive || {};
  const is = item?.stats || {};
  const equipAffinityActive = Boolean(item && isEquipAffinityMatch(tpl, item));
  const cb = equipAffinityActive ? item.classBonus || {} : {};

  let hp = tpl.baseStats.hp + (level - 1) * tpl.growth.hp;
  let atk = tpl.baseStats.atk + (level - 1) * tpl.growth.atk;
  let def = tpl.baseStats.def + (level - 1) * tpl.growth.def;
  let spd = tpl.baseStats.spd + (level - 1) * tpl.growth.spd;
  let wil = tpl.baseStats.wil + (level - 1) * tpl.growth.wil;

  // Multiplicadores de Akuma no Mi
  hp *= fp.hpMult || 1;
  atk *= fp.atkMult || 1;
  def *= fp.defMult || 1;
  spd *= fp.spdMult || 1;
  wil *= fp.wilMult || 1;

  // Bonus planos de equipamento e afinidade de classe
  hp += (is.hpFlat || 0) + (cb.hpFlat || 0);
  atk += (is.atkFlat || 0) + (cb.atkFlat || 0);
  def += (is.defFlat || 0) + (cb.defFlat || 0);
  spd += (is.spdFlat || 0) + (cb.spdFlat || 0);
  wil += (is.wilFlat || 0) + (cb.wilFlat || 0);

  // Haki treinado
  const hasArmament = Boolean(member?.haki?.armament);
  const hasObservation = Boolean(member?.haki?.observation);
  if (hasArmament) {
    atk *= 1.14;
    def *= 1.10;
  }
  if (hasObservation) {
    spd *= 1.12;
  }

  // Sinergias do navio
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

  const maxHp = Math.max(1, Math.round(hp));
  const finalAtk = Math.max(1, Math.round(atk));
  const finalDef = Math.max(1, Math.round(def));
  const finalSpd = Math.max(1, Math.round(spd));
  const finalWil = Math.max(1, Math.round(wil));

  const swordsmanCrit = normRole(tpl.role) === 'espadachim' ? Number(synSummary.swordsmanCritBonus || 0) : 0;
  const critChance = clamp(
    0.06 +
      finalWil * 0.002 +
      (fp.critBonus || 0) +
      (is.critBonus || 0) +
      (cb.critBonus || 0) +
      (hasObservation ? 0.10 : 0) +
      swordsmanCrit,
    0,
    0.75
  );
  const evasion = clamp(
    0.03 +
      Math.max(0, (finalSpd - 10) * 0.0025) +
      (fp.evasion || 0) +
      (is.evasionBonus || 0) +
      (cb.evasionBonus || 0) +
      (hasObservation ? 0.14 : 0) +
      Number(synSummary.evasionBonus || 0),
    0,
    0.65
  );

  const willGainBonusPct =
    Number(is.willGainBonusPct || 0) +
    Number(cb.willGainBonusPct || 0) +
    (isFighterTemplate(tpl) ? Number(synSummary.willGainPct || 0) : 0);

  const healBonusPct = Number(is.healBonusPct || 0) + Number(cb.healBonusPct || 0);

  return {
    maxHp,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    wil: finalWil,
    critChance,
    evasion,
    hasHaki: Boolean(is.hasHaki || cb.hasHaki || tpl.hasHaki || hasArmament),
    hasArmamentHaki: hasArmament,
    hasObservationHaki: hasObservation,
    seastoneAttack: Boolean(is.seastoneAttack || cb.seastoneAttack),
    berryBonus: Number(is.berriesBonusPct || 0) + Number(cb.berriesBonusPct || 0),
    skillPowerBonus: Number(is.skillPowerBonus || 0) + Number(cb.skillPowerBonus || 0),
    splashPct: Number(fp.splashPct || 0) + Number(is.splashPct || 0) + Number(cb.splashPct || 0),
    equipAffinityActive,
    willGainBonusPct,
    healBonusPct,
    dmgKind: fp.dmgKindOverride || tpl.basicMove?.dmgKind || 'impact',
    fruit,
    item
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
    stats = computeCharacterStats(member, { crew: crewOrRun.crew, bench: crewOrRun.bench, synergies: crewOrRun.synergies });
  } else {
    stats = computeCharacterStats(member, crewOrRun);
  }

  const score =
    stats.maxHp * 0.45 +
    stats.atk * 3.1 +
    stats.def * 2.2 +
    stats.spd * 2.0 +
    stats.wil * 2.4 +
    (member.level || 1) * 14 +
    (member.moveTier || 0) * 38 +
    (member.fruitId ? 45 : 0) +
    (member.equipId ? 25 : 0) +
    (member.haki?.armament ? 55 : 0) +
    (member.haki?.observation ? 55 : 0);

  return Math.round(score);
}

/**
 * Retorna a tecnica especial ativa do tripulante conforme seu moveTier no Dojo
 * e eventual Akuma no Mi nao nativa.
 * - Sem fruta nao nativa: usa `moveTree[moveTier]` (ou `specialMove`).
 * - Com fruta nao nativa em `moveTier === 0`: usa o golpe da fruta comida.
 * - Com fruta nao nativa e `moveTier >= 1`: usa o golpe evoluido do Dojo com +10% de poder por tier
 *   (ou o golpe da fruta com +10% por tier se tiver poder base maior em alvo unico).
 */
export function getMemberActiveSpecial(member) {
  const char = getTemplate(member?.charId);
  const tree = char?.moveTree;
  const maxTier = Array.isArray(tree) ? Math.max(0, tree.length - 1) : 0;
  const tier = clamp(Math.floor(member?.moveTier || 0), 0, maxTier);
  const baseSpecial =
    (Array.isArray(tree) && tree[tier]) ||
    char?.specialMove || {
      name: 'Tecnica Especial',
      dmgKind: 'impact',
      power: 1.5,
      target: 'single'
    };

  const fruit = member?.fruitId ? FRUITS[member.fruitId] || null : null;
  const hasNonNativeFruit = Boolean(fruit?.specialMove && member.fruitId !== char?.nativeFruitId);

  if (!hasNonNativeFruit) {
    return { ...baseSpecial, tier };
  }

  if (tier === 0) {
    return { ...fruit.specialMove, tier: 0, fromFruit: true };
  }

  const chosen =
    baseSpecial.target === 'all' || (baseSpecial.power || 0) >= (fruit.specialMove.power || 0)
      ? baseSpecial
      : fruit.specialMove;

  return {
    ...chosen,
    tier,
    fruitBoosted: true,
    power: Number(((chosen.power || 1.5) * (1 + tier * 0.10)).toFixed(2))
  };
}

export function getNextMoveUpgrade(member) {
  if (!member) return null;
  const char = CREW_POOL[member.charId];
  const tree = char?.moveTree;
  if (!Array.isArray(tree) || tree.length === 0) return null;
  const currentTier = Math.max(0, Math.floor(member.moveTier || 0));
  if (currentTier >= tree.length - 1) return null;

  const nextTier = currentTier + 1;
  const cost = MOVE_TIER_COSTS[currentTier] ?? 560;
  return {
    currentTier,
    nextTier,
    currentMove: tree[currentTier],
    nextMove: tree[nextTier],
    cost
  };
}

export function upgradeMemberMove(run, memberUid, { free = false } = {}) {
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  const upgrade = getNextMoveUpgrade(found.member);
  if (!upgrade) {
    return { ok: false, reason: 'A tecnica especial deste pirata ja atingiu o nivel maximo.' };
  }
  const cost = free ? 0 : upgrade.cost;
  if (!free && (run.berries || 0) < cost) {
    return { ok: false, reason: `Berries insuficientes (necessario ${cost} Berries).` };
  }
  if (!free) {
    run.berries -= cost;
  }
  found.member.moveTier = upgrade.nextTier;
  return {
    ok: true,
    member: found.member,
    nextMove: upgrade.nextMove,
    tier: upgrade.nextTier,
    cost
  };
}

export function getHakiCost(kind) {
  return HAKI_COSTS[kind] ?? null;
}

export function learnHaki(run, memberUid, kind, { free = false } = {}) {
  if (kind !== 'armament' && kind !== 'observation') {
    return { ok: false, reason: 'Tipo de Haki invalido.' };
  }
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  if (!found.member.haki || typeof found.member.haki !== 'object') {
    found.member.haki = { armament: false, observation: false };
  }
  if (found.member.haki[kind]) {
    return { ok: false, reason: 'Este tripulante ja domina esse tipo de Haki.' };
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

export function createCrewMember(charId, level = 1) {
  const char = CREW_POOL[charId];
  if (!char) {
    throw new Error(`Personagem desconhecido: ${charId}`);
  }
  const member = {
    uid: nextUid(charId),
    charId,
    level: Math.max(1, Math.floor(level || 1)),
    xp: 0,
    hp: 1,
    maxHp: 1,
    bounty: 0,
    damageDealt: 0,
    moveTier: 0,
    haki: { armament: false, observation: false },
    fruitId: char.nativeFruitId || null,
    equipId: null
  };
  const stats = computeCharacterStats(member);
  member.maxHp = stats.maxHp;
  member.hp = stats.maxHp;
  return member;
}

export function createNewRun(starterId = 'luffy', rng = Math.random) {
  const validStarter = STARTER_IDS.includes(starterId) ? starterId : 'luffy';
  const map = generateIslandMap(0, rng);
  const starter = createCrewMember(validStarter, 1);

  const run = {
    version: SAVE_VERSION,
    runId: nextUid('run'),
    starterId: validStarter,
    islandIndex: 0,
    map,
    currentNodeId: map.currentNodeId,
    crew: [starter],
    bench: [],
    berries: 120,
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

export function equipItemToMember(run, memberUid, equipId) {
  const found = findMemberEntry(run, memberUid);
  if (!found) {
    return { ok: false, reason: 'Tripulante nao encontrado.' };
  }
  if (!run.bag) run.bag = { fruits: [], equips: [], consumables: {} };
  if (!Array.isArray(run.bag.equips)) run.bag.equips = [];

  const previousEquipId = found.member.equipId || null;

  if (equipId === null) {
    if (previousEquipId) {
      run.bag.equips.push(previousEquipId);
      found.member.equipId = null;
      syncMemberMaxHp(found.member, run.crew, run.bench, true);
    }
    return { ok: true, member: found.member, previousEquipId };
  }

  if (!EQUIPMENTS[equipId]) {
    return { ok: false, reason: 'Equipamento invalido.' };
  }
  const bagIdx = run.bag.equips.indexOf(equipId);
  if (bagIdx === -1) {
    return { ok: false, reason: 'Equipamento nao esta na bolsa.' };
  }

  run.bag.equips.splice(bagIdx, 1);
  if (previousEquipId) {
    run.bag.equips.push(previousEquipId);
  }
  found.member.equipId = equipId;
  const stats = syncMemberMaxHp(found.member, run.crew, run.bench, true);
  return { ok: true, member: found.member, previousEquipId, stats };
}

export function getBacklineCapability(memberOrUnit) {
  const tpl = getTemplate(memberOrUnit?.charId || memberOrUnit?.id);
  const role = normRole(memberOrUnit?.role || tpl?.role);
  const fruitId = memberOrUnit?.fruitId !== undefined ? memberOrUnit.fruitId : (tpl?.nativeFruitId || null);
  const fruit = fruitId ? FRUITS[fruitId] : null;
  const basicKind = memberOrUnit?.basicMove?.dmgKind || tpl?.basicMove?.dmgKind || 'impact';
  const equip = memberOrUnit?.equipId ? EQUIPMENTS[memberOrUnit.equipId] : null;

  if (role === 'medico') {
    return {
      kind: 'heal',
      label: 'CURA',
      detail: 'Cura o aliado mais ferido da retaguarda'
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
      kind: 'support_cook',
      label: 'SUPORTE',
      detail: 'Serve ração e recupera HP/Vontade da frente'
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
      const insertAt = Math.min(FRONT_LINE_SIZE - 1, run.crew.length);
      run.crew.splice(insertAt, 0, member);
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
      run.crew.push(member);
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
  run.crew.push(member);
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

  const member = createCrewMember(charId, level);
  if (run.crew.length < MAX_ACTIVE_CREW) {
    run.crew.push(member);
    return { ok: true, member, slot: 'crew' };
  }
  run.bench.push(member);
  return { ok: true, member, slot: 'bench' };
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
  const ownedIds = new Set([...(run?.crew || []), ...(run?.bench || [])].map((m) => m.charId));
  const seenOnceIds = new Set(run?.seenRecruitsOnIsland?.[String(islandIdx)] || []);
  const defeatedSet = new Set(run?.defeatedEnemies || []);

  const eligible = Object.values(CREW_POOL).filter((char) => {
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

  return shuffled.slice(0, Math.max(0, count));
}

export function useConsumableOutOfBattle(run, itemId, targetUid = null) {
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
    const upRes = upgradeMemberMove(run, found.member.uid, { free: true });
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
    const oldMaxHp = member.maxHp;
    member.xp += xpAmount;

    while (member.xp >= xpToNext(member.level)) {
      member.xp -= xpToNext(member.level);
      member.level += 1;
    }

    let unlockedMoveName = null;
    if (member.level > oldLevel) {
      const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies });
      member.maxHp = stats.maxHp;
      const hpDiff = Math.max(0, member.maxHp - oldMaxHp);
      if (member.hp > 0) {
        member.hp = Math.min(member.maxHp, member.hp + hpDiff + Math.round(member.maxHp * 0.1));
      }
      const tree = tpl?.moveTree;
      if (Array.isArray(tree) && tree.length > 0) {
        let targetTier = member.moveTier || 0;
        for (const ms of MOVE_LEVEL_MILESTONES) {
          if (member.level >= ms.level && ms.tier < tree.length) {
            targetTier = Math.max(targetTier, ms.tier);
          }
        }
        if (targetTier > (member.moveTier || 0)) {
          member.moveTier = targetTier;
          unlockedMoveName = tree[targetTier]?.name || null;
        }
      }
    }

    events.push({
      uid: member.uid,
      charId: member.charId,
      name: tpl ? tpl.shortName : member.charId,
      oldLevel,
      newLevel: member.level,
      xpGained: xpAmount,
      isBench,
      unlockedMoveName
    });
  };

  for (const member of run.crew || []) {
    applyToMember(member, baseXp, false);
  }
  const benchXp = baseXp > 0 ? Math.max(1, Math.floor(baseXp * 0.5)) : 0;
  for (const member of run.bench || []) {
    applyToMember(member, benchXp, true);
  }

  return events;
}

function evaluateIslandBountiesInternal(run, islandIndex, { scale = 1, requireIncrease = true } = {}) {
  if (!run) {
    return { islandIndex: 0, totalBefore: 0, totalAfter: 0, delta: 0, awards: [] };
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
  if (!run) {
    return { islandIndex: 0, totalBefore: 0, totalAfter: 0, delta: 0, awards: [] };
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
}

export function saveRun(run) {
  if (typeof localStorage === 'undefined' || !run) return false;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(run));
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
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SAVE_VERSION) return null;

    parsed.runId ??= nextUid('run');
    parsed.bounty ??= 0;
    parsed.bountyHistory ??= [];
    parsed.rankRecorded ??= false;
    parsed.islandBonusClaimed ??= {};

    for (const member of [...(parsed.crew || []), ...(parsed.bench || [])]) {
      migrateMember(member);
    }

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

  if (!alreadyEvaluatedCurrent && hasProgress) {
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
  const captainName = CREW_POOL[captainId]?.shortName || CREW_POOL[captainId]?.name || captainId;

  const entry = {
    runId: run.runId || nextUid('run'),
    captainId,
    captainName,
    crewSize: (run.crew?.length || 0) + (run.bench?.length || 0),
    islandReached: idx + 1,
    victory: run.status === 'victory',
    bounty: Math.round(run.bounty || 0),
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
