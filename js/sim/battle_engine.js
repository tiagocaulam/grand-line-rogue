import { CREW_POOL, ENEMY_POOL } from '../data/characters.js';
import { FLEET_TEMPLATES } from '../data/fleet.js';
import { FRUITS } from '../data/fruits.js';
import { CONSUMABLES, EQUIPMENT_LIST, EQUIPMENTS } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { computeMarineCaptureRewards, applyMarineRenown } from '../data/factions.js';
import { getRevisitDifficultyProfile } from '../data/world_graph.js';
import {
  FRONT_LINE_SIZE,
  RANGED_DMG_KINDS,
  getBacklineCapability,
  computeCharacterStats,
  computeCrewSynergies,
  getShipStationBonuses,
  ensureShipState,
  computeShipDefense,
  autoAssignShipStations,
  getMemberBasicMove,
  getMemberTacticalMove,
  getMemberFruitBasicMove,
  getMemberClassSpecial,
  getMemberFruitSpecial,
  getMemberActiveSpecial,
  grantXpToCrew,
  getOwnedFruitIds,
  addFruitToBagUnique,
  recordRunToImuRank,
  checkAutoConquerorHaki,
  STAT_POINTS_PER_LEVEL,
  autoAllocateRoleStatPoints,
  getFleetPassiveBonuses,
  tryRecruitFleetFromBoss,
  getFleetHordeCount,
  getFleetHordeLabel,
  computeRogueBuffBonuses,
  rollRogueBuffChoices
} from '../core/state.js';

const PHYSICAL_KINDS = new Set(['impact', 'slash', 'pierce']);

let battleUidCounter = 1;

function nextBattleUid(prefix) {
  battleUidCounter += 1;
  return `${prefix}_${battleUidCounter}`;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getRng(battle) {
  return typeof battle?.rng === 'function' ? battle.rng : Math.random;
}

/**
 * Multiplicador de tipo elemental (OPTC).
 * STR > DEX > QCK > STR (1.25 / 0.85); PSY <-> INT (1.20); neutro 1.0.
 */
export function getTypeMultiplier(atkType, defType) {
  if (!atkType || !defType) return 1.0;
  if (
    (atkType === 'STR' && defType === 'DEX') ||
    (atkType === 'DEX' && defType === 'QCK') ||
    (atkType === 'QCK' && defType === 'STR')
  ) {
    return 1.25;
  }
  if (
    (atkType === 'DEX' && defType === 'STR') ||
    (atkType === 'QCK' && defType === 'DEX') ||
    (atkType === 'STR' && defType === 'QCK')
  ) {
    return 0.85;
  }
  if (
    (atkType === 'PSY' && defType === 'INT') ||
    (atkType === 'INT' && defType === 'PSY')
  ) {
    return 1.20;
  }
  return 1.0;
}

function getEffectiveSpd(unit) {
  let spd = unit.spd * (1 + (unit.tempSpdBonus || 0));
  if (unit.statuses?.slow > 0 || unit.statuses?.chill > 0) {
    spd *= 0.72;
  }
  return Math.max(1, spd);
}

function buildCombatantFromAlly(member, synergies, run = null, shipBonuses = null) {
  const tpl = CREW_POOL[member.charId];
  const stats = computeCharacterStats(member, {
    crew: run?.crew,
    bench: run?.bench,
    synergies,
    shipBonuses,
    equipLevels: run?.equipLevels,
    protagonist: run?.protagonist,
    protagonistWeaponLevel: run?.protagonistWeaponLevel
  });
  const fleetBonus = getFleetPassiveBonuses(run);
  const rogueBonuses = computeRogueBuffBonuses(run);
  const roleName = tpl?.role || 'Lutador';
  const roleHpMult = 1 + (rogueBonuses.roleHpBonus[roleName] || 0);
  const roleAtkMult = 1 + (rogueBonuses.roleAtkBonus[roleName] || 0);
  const roleSpdMult = 1 + (rogueBonuses.roleSpdBonus[roleName] || 0);
  const roleCritAdd = rogueBonuses.roleCritBonus[roleName] || 0;
  const roleHealAdd = rogueBonuses.roleHealBonus[roleName] || 0;
  const fp = stats.fruit?.passive || {};
  const maxHp = Math.round(stats.maxHp * (1 + (fleetBonus.hpPct || 0)) * roleHpMult);
  const startShield = fp.startShieldPct ? Math.round(maxHp * fp.startShieldPct) : 0;
  const basicMove = getMemberBasicMove(member);
  const tacticalMove = getMemberTacticalMove(member);
  const fruitMove = getMemberFruitBasicMove(member);
  const specialMove = getMemberClassSpecial(member);
  const fruitSpecialMove = getMemberFruitSpecial(member);

  return {
    uid: member.uid,
    charId: member.charId,
    name: tpl?.name || member.charId,
    shortName: tpl?.shortName || member.charId,
    side: 'ally',
    type: tpl?.type || 'STR',
    role: roleName,
    level: member.level || 1,
    hp: clamp(member.hp, 1, maxHp),
    maxHp,
    shield: startShield,
    atk: Math.round(stats.atk * (1 + (fleetBonus.atkPct || 0)) * roleAtkMult),
    def: stats.def,
    spd: Math.round(stats.spd * roleSpdMult),
    wil: stats.wil,
    critChance: Math.min(0.85, stats.critChance + roleCritAdd),
    evasion: stats.evasion,
    will: Math.min(100, 15 + (shipBonuses?.willStart || 0)),
    fruitId: member.fruitId || null,
    weaponId: member.weaponId || null,
    armorId: member.armorId || null,
    equipId: member.equipId || null,
    isShichibukai: Boolean(member.isShichibukai),
    hasHaki: stats.hasHaki,
    hasArmamentHaki: stats.hasArmamentHaki,
    hasObservationHaki: stats.hasObservationHaki,
    seastoneAttack: stats.seastoneAttack,
    berryBonus: stats.berryBonus,
    skillPowerBonus: (stats.skillPowerBonus || 0) + (rogueBonuses.skillPowerPct || 0),
    imuDmgMult: rogueBonuses.imuDmgMult || 1,
    willGainBonusPct: stats.willGainBonusPct || 0,
    healBonusPct: (stats.healBonusPct || 0) + roleHealAdd,
    splashPct: stats.splashPct,
    dmgKind: stats.dmgKind,
    logiaDodge: fp.logiaDodge || 0,
    slashResist: fp.slashResist || 0,
    impactResist: fp.impactResist || 0,
    electricResist: fp.electricResist || 0,
    thornsPct: fp.thornsPct || 0,
    revivePct: fp.revivePct || 0,
    regenPct: fp.regenPct || 0,
    nullifyEnemyFruit: Boolean(fp.nullifyEnemyFruit),
    damageTakenMult: fp.damageTakenMult || 1.0,
    revivedOnce: false,
    fruitMove,
    areaMove: tpl?.areaMove ? { ...tpl.areaMove } : null,
    tacticalMove,
    tacticalCooldown: 0,
    fruitCooldown: 0,
    basicTurnCount: 0,
    specialCastCount: 0,
    basicMove,
    specialMove,
    fruitSpecialMove,
    images: tpl?.images || null,
    battleSprite: tpl?.battleSprite || null,
    battleScale: tpl?.battleScale || null,
    battleFacing: tpl?.battleFacing || null,
    hasConquerorHaki: Boolean(stats.hasConquerorHaki),
    armorPenPct: stats.armorPenPct || 0,
    bossDamageMult: stats.bossDamageMult || 1.0,
    lifestealPct: stats.lifestealPct || 0,
    bleedBonusMult: stats.bleedBonusMult || 1.0,
    bleedExtraChance: stats.bleedExtraChance || 0,
    critDamageBonus: stats.critDamageBonus || 0,
    statuses: {},
    damageDealt: 0,
    tempAtkBonus: 0,
    tempDefBonus: 0,
    tempSpdBonus: 0,
    tempEvasionBonus: 0,
    tempBuffTurns: 0
  };
}

function resolveEnemyLevel(tpl, islandIndex, opts, hasBossInEncounter = false, isMayhem = false, forceBoss = false) {
  if (typeof opts.enemyLevel === 'number') {
    return Math.max(1, Math.round(opts.enemyLevel));
  }
  const island = ISLAND_LIST[clamp(islandIndex, 0, ISLAND_LIST.length - 1)];
  const [minLvl, maxLvl] = island?.levelRange || [1, 4];
  const tier = opts.tier || tpl.tier || 'common';
  const effectiveIsBoss = Boolean(tpl.isBoss || forceBoss);
  const revisitProfile = getRevisitDifficultyProfile(opts?.revisitCount || 0);
  const mayhemBonus = isMayhem
    ? (effectiveIsBoss
      ? (islandIndex <= 0 ? 2 : islandIndex <= 7 ? 4 : 6)
      : (islandIndex >= 11 ? 3 : islandIndex >= 4 ? 2 : islandIndex >= 1 ? 1 : 0))
    : 0;
  if (effectiveIsBoss) {
    const baseBossLvl = islandIndex <= 0 ? maxLvl + 2 : islandIndex <= 4 ? maxLvl + 3 : islandIndex < 10 ? maxLvl + 4 : maxLvl + 5;
    return baseBossLvl + mayhemBonus + revisitProfile.levelBonus;
  }
  if (hasBossInEncounter) {
    const henchBase = islandIndex <= 2 ? minLvl : Math.min(maxLvl, minLvl + 1);
    return henchBase + mayhemBonus + revisitProfile.levelBonus;
  }
  if (islandIndex <= 0) {
    if (tier === 'elite' || tpl.isElite) return Math.min(maxLvl, minLvl + 1) + mayhemBonus + revisitProfile.levelBonus;
    return minLvl + mayhemBonus + revisitProfile.levelBonus;
  }
  if (tier === 'elite' || tpl.isElite) return maxLvl + mayhemBonus + revisitProfile.levelBonus;
  return (islandIndex <= 2 ? minLvl : Math.min(maxLvl, minLvl + 1)) + mayhemBonus + revisitProfile.levelBonus;
}

function buildCombatantFromEnemy(spec, islandIndex, opts, hasBossInEncounter = false, isMayhem = false, forceBoss = false) {
  const enemyId = typeof spec === 'string' ? spec : spec.id;
  const tpl = ENEMY_POOL[enemyId];
  if (!tpl) {
    throw new Error(`Inimigo desconhecido: ${enemyId}`);
  }

  if (tpl.isImu) {
    const baseHp = tpl.baseStats?.hp || 50000000;
    const baseAtk = tpl.baseStats?.atk || 270;
    const baseDef = tpl.baseStats?.def || 115;
    const baseSpd = tpl.baseStats?.spd || 90;
    const baseWil = tpl.baseStats?.wil || 180;
    return {
      uid: nextBattleUid(`enemy_${enemyId}`),
      charId: enemyId,
      name: tpl.name,
      shortName: tpl.shortName || tpl.name,
      side: 'enemy',
      type: tpl.type || 'INT',
      role: tpl.role || 'Soberano',
      tier: 'boss',
      isElite: false,
      isBoss: true,
      isImu: true,
      level: 99,
      hp: baseHp,
      maxHp: baseHp,
      shield: 0,
      atk: baseAtk,
      baseAtk,
      def: baseDef,
      spd: baseSpd,
      baseSpd,
      wil: baseWil,
      imuRageStacks: 0,
      critChance: 0.18,
      evasion: 0.06,
      will: 55,
      fruitId: null,
      equipId: null,
      hasHaki: true,
      hasArmamentHaki: true,
      hasObservationHaki: true,
      hasConquerorHaki: true,
      seastoneAttack: false,
      berryBonus: 0,
      skillPowerBonus: 0,
      willGainBonusPct: 0,
      healBonusPct: 0,
      splashPct: 0,
      dmgKind: tpl.basicMove?.dmgKind || 'dark',
      logiaDodge: 0,
      slashResist: 0,
      impactResist: 0,
      electricResist: 0,
      thornsPct: 0,
      revivePct: 0,
      regenPct: 0,
      nullifyEnemyFruit: false,
      damageTakenMult: 1.0,
      revivedOnce: false,
      fruitMove: null,
      areaMove: tpl.areaMove ? { ...tpl.areaMove } : null,
      basicTurnCount: 0,
      specialCastCount: 0,
      basicMove: tpl.basicMove ? { ...tpl.basicMove } : { name: 'Flechas do Abismo', dmgKind: 'dark', power: 1.25, target: 'all' },
      specialMove: tpl.specialMove ? { ...tpl.specialMove } : { name: 'Chama Mãe (Mother Flame)', dmgKind: 'explosive', power: 2.85, target: 'all', statusEffect: 'burn', statusChance: 0.85 },
      images: tpl.images || null,
      isGeneric: false,
      battleSprite: tpl.battleSprite || null,
      battleScale: tpl.battleScale || 2.15,
      battleFacing: tpl.battleFacing || 'left',
      rewardBerries: 0,
      rewardXp: 0,
      rewardBounty: 0,
      bounty: 0,
      statuses: {},
      damageDealt: 0,
      tempAtkBonus: 0,
      tempDefBonus: 0,
      tempSpdBonus: 0,
      tempEvasionBonus: 0,
      tempBuffTurns: 0
    };
  }

  const effectiveIsBoss = Boolean(tpl.isBoss || forceBoss);
  const revisitProfile = getRevisitDifficultyProfile(opts?.revisitCount || 0);
  const level = typeof spec === 'object' && spec.level
    ? spec.level + revisitProfile.levelBonus
    : resolveEnemyLevel(tpl, islandIndex, opts, hasBossInEncounter, isMayhem, effectiveIsBoss);
  const fruitId = (typeof spec === 'object' && spec.fruitId !== undefined) ? spec.fruitId : (tpl.nativeFruitId || null);
  const equipId = (typeof spec === 'object' && spec.equipId) ? spec.equipId : null;

  const enemyMember = {
    charId: enemyId,
    level,
    fruitId,
    equipId,
    allocatedStats: { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 }
  };
  if (level > 1) {
    autoAllocateRoleStatPoints(enemyMember, (level - 1) * STAT_POINTS_PER_LEVEL);
  }
  const stats = computeCharacterStats(enemyMember);
  const fp = stats.fruit?.passive || {};
  const islandScale = Math.max(0, Number(islandIndex || 0));

  // Haki progressivo nos inimigos conforme a ilha avanca e em revisitas
  let hasArmamentHaki = Boolean(tpl.hasArmamentHaki || stats.hasArmamentHaki || revisitProfile.hakiBonus >= 1);
  let hasObservationHaki = Boolean(tpl.hasObservationHaki || stats.hasObservationHaki || revisitProfile.hakiBonus >= 2);
  if (islandScale >= 5 && effectiveIsBoss) {
    hasArmamentHaki = true;
  }
  if (islandScale >= 9) {
    if (effectiveIsBoss) {
      hasArmamentHaki = true;
      hasObservationHaki = true;
    } else if (tpl.isElite) {
      hasArmamentHaki = true;
    }
  }
  if (islandScale >= 12) {
    hasArmamentHaki = true;
    if (tpl.isElite || effectiveIsBoss) {
      hasObservationHaki = true;
    }
  }
  const hasHaki = Boolean(stats.hasHaki || tpl.hasHaki || hasArmamentHaki);

  const hakiAtkBonus = (hasArmamentHaki ? (islandScale >= 15 ? 0.16 : 0.08) : 0) + (effectiveIsBoss && islandScale >= 15 ? 0.08 : 0);
  const hakiDefBonus = hasArmamentHaki ? (islandScale >= 15 ? 0.10 : 0.06) : 0;
  const hakiCritBonus = hasObservationHaki ? 0.05 : 0;
  const hakiEvasionBonus = hasObservationHaki ? 0.04 : 0;

  const bossAtkBonus = effectiveIsBoss
    ? (islandScale <= 2 ? 1.08 : islandScale <= 7 ? 1.13 : 1.25)
    : hasBossInEncounter
      ? (islandScale <= 7 ? 1.08 : 1.15)
      : 1.0;
  const bossHpBonus = effectiveIsBoss
    ? (islandScale <= 2 ? 1.04 : islandScale <= 7 ? 1.08 : 1.18)
    : hasBossInEncounter
      ? (islandScale <= 7 ? 1.08 : 1.16)
      : 1.0;
  const mayhemAtkMult = isMayhem ? (islandScale === 0 ? 0.80 : islandScale <= 7 ? 0.84 + islandScale * 0.004 : 0.90 + Math.min(0.08, (islandScale - 7) * 0.005)) : 1.0;
  const mayhemHpMult = isMayhem ? (islandScale === 0 ? 0.82 : islandScale <= 7 ? 0.86 + islandScale * 0.005 : 0.92 + Math.min(0.10, (islandScale - 7) * 0.006)) : 1.0;

  const enemyAtkMult = (
    islandScale <= 0 ? 0.45
      : islandScale <= 4 ? 0.42 + islandScale * 0.009
      : islandScale <= 7 ? 0.46 + (islandScale - 4) * 0.008
      : 0.84 + (islandScale - 7) * 0.082
  ) * bossAtkBonus * mayhemAtkMult * (1 + hakiAtkBonus) * revisitProfile.atkMult;
  const enemyHpMult = (
    effectiveIsBoss
      ? (islandScale <= 1 ? 0.90 : islandScale <= 7 ? 0.85 : islandScale >= 15 ? 3.40 : 2.00)
      : tpl.isElite
        ? (islandScale <= 0 ? 0.96 : islandScale <= 7 ? 0.80 : 1.60)
        : (islandScale <= 0 ? 1.00 : islandScale <= 7 ? 0.80 : 1.48)
  ) * bossHpBonus * mayhemHpMult * revisitProfile.hpMult;
  const maxHp = Math.round(stats.maxHp * enemyHpMult);
  const startShield = fp.startShieldPct ? Math.round(maxHp * fp.startShieldPct) : 0;
  const startWill = effectiveIsBoss ? (isMayhem ? 58 : 42) : tpl.isElite ? 20 : 12;

  const baseSpecial = tpl.specialMove || stats.fruit?.specialMove || { name: 'Golpe Especial', dmgKind: 'impact', power: 1.45, target: 'single' };
  const specialMove = effectiveIsBoss
    ? { ...baseSpecial, power: Number(((baseSpecial.power || 1.45) * (isMayhem ? 1.26 : 1.145)).toFixed(2)) }
    : baseSpecial;
  const areaMove = tpl.areaMove
    ? (effectiveIsBoss
      ? { ...tpl.areaMove, power: Number(((tpl.areaMove.power || 1.0) * (isMayhem ? 1.13 : 1.01)).toFixed(2)) }
      : { ...tpl.areaMove })
    : null;

  return {
    uid: nextBattleUid(`enemy_${enemyId}`),
    charId: enemyId,
    name: tpl.name,
    shortName: tpl.shortName || tpl.name,
    side: 'enemy',
    type: tpl.type || 'STR',
    role: tpl.role || 'Pirata',
    tier: effectiveIsBoss ? 'boss' : (tpl.tier || 'common'),
    isElite: Boolean(tpl.isElite),
    isBoss: effectiveIsBoss,
    level,
    hp: maxHp,
    maxHp,
    shield: startShield,
    atk: Math.round(stats.atk * enemyAtkMult),
    def: Math.round(stats.def * (1 + hakiDefBonus) * revisitProfile.defMult),
    spd: Math.round(stats.spd * revisitProfile.spdMult),
    wil: stats.wil,
    critChance: Math.min(0.40, stats.critChance + hakiCritBonus),
    evasion: Math.min(0.28, stats.evasion + hakiEvasionBonus),
    will: startWill,
    fruitId,
    equipId,
    hasHaki,
    hasArmamentHaki,
    hasObservationHaki,
    hasConquerorHaki: Boolean(
      (typeof spec === 'object' && spec?.haki?.conqueror) ||
      tpl.haki?.conqueror ||
      tpl.hasConquerorHaki ||
      (effectiveIsBoss && ['kaido', 'big_mom', 'shanks', 'doflamingo', 'katakuri', 'whitebeard', 'roger', 'garp', 'sengoku', 'yamato'].includes(enemyId))
    ),
    seastoneAttack: stats.seastoneAttack,
    berryBonus: 0,
    skillPowerBonus: stats.skillPowerBonus,
    willGainBonusPct: 0,
    healBonusPct: 0,
    splashPct: stats.splashPct,
    dmgKind: stats.dmgKind,
    logiaDodge: fp.logiaDodge || 0,
    slashResist: fp.slashResist || 0,
    impactResist: fp.impactResist || 0,
    electricResist: fp.electricResist || 0,
    thornsPct: fp.thornsPct || 0,
    revivePct: fp.revivePct || 0,
    regenPct: fp.regenPct || 0,
    nullifyEnemyFruit: Boolean(fp.nullifyEnemyFruit),
    damageTakenMult: fp.damageTakenMult || 1.0,
    revivedOnce: false,
    fruitMove: stats.fruit?.fruitMove ? { ...stats.fruit.fruitMove } : null,
    areaMove,
    basicTurnCount: 0,
    specialCastCount: 0,
    basicMove: tpl.basicMove || { name: 'Ataque', dmgKind: 'impact', power: 1.0 },
    specialMove,
    images: tpl.images || null,
    isGeneric: Boolean(tpl.isGeneric),
    battleSprite: tpl.battleSprite || null,
    battleScale: tpl.battleScale || null,
    battleFacing: tpl.battleFacing || null,
    rewardBerries: Math.round((tpl.rewardBerries || 30) * (1 + (level - 1) * 0.08)),
    rewardXp: Math.round((tpl.rewardXp || 20) * (1 + (level - 1) * 0.1)),
    rewardBounty: tpl.rewardBounty || 20000,
    bounty: tpl.bounty || tpl.rewardBounty || 0,
    statuses: {},
    damageDealt: 0,
    tempAtkBonus: 0,
    tempDefBonus: 0,
    tempSpdBonus: 0,
    tempEvasionBonus: 0,
    tempBuffTurns: 0
  };
}

function buildTurnQueue(battle) {
  const alive = [...battle.allies, ...battle.enemies].filter((u) => u.hp > 0);
  alive.sort((a, b) => {
    const diff = getEffectiveSpd(b) - getEffectiveSpd(a);
    if (Math.abs(diff) > 0.001) return diff;
    if (a.side !== b.side) return a.side === 'ally' ? -1 : 1;
    return a.uid.localeCompare(b.uid);
  });
  return alive.map((u) => u.uid);
}

function findCombatant(battle, uid) {
  return battle.allies.find((u) => u.uid === uid) || battle.enemies.find((u) => u.uid === uid) || null;
}

function checkBattleOutcome(battle) {
  const alliesAlive = battle.allies.some((u) => u.hp > 0);
  const enemiesAlive = battle.enemies.some((u) => u.hp > 0);
  if (!enemiesAlive) {
    battle.status = 'victory';
    battle.winner = 'allies';
    return true;
  }
  if (!alliesAlive) {
    battle.status = 'defeat';
    battle.winner = 'enemies';
    return true;
  }
  return false;
}

function ensureQueueReady(battle) {
  if (battle.status !== 'ongoing') return;
  battle.turnQueue = battle.turnQueue.filter((uid) => {
    const u = findCombatant(battle, uid);
    return u && u.hp > 0;
  });
  if (battle.turnQueue.length === 0) {
    battle.turnCount += 1;
    battle.turnQueue = buildTurnQueue(battle);
  }
}

function popNextActor(battle) {
  while (battle.status === 'ongoing') {
    if (battle.turnQueue.length === 0) {
      battle.turnCount += 1;
      battle.turnQueue = buildTurnQueue(battle);
      if (battle.turnQueue.length === 0) return null;
    }
    const uid = battle.turnQueue.shift();
    const unit = findCombatant(battle, uid);
    if (unit && unit.hp > 0) {
      return unit;
    }
  }
  return null;
}

function applyDamageHit(battle, actor, target, move, dmgKind, powerMult, rng, isSplash = false) {
  const tags = [];
  const typeMult = getTypeMultiplier(actor.type, target.type);
  const nullifyTargetFruit = Boolean(actor.fruitId === 'yami_yami' || actor.nullifyEnemyFruit);

  const rawAtk = actor.atk * (1 + (actor.tempAtkBonus || 0));
  const rawDef = target.def * (1 + (target.tempDefBonus || 0));
  const effectiveDef = rawDef * (1 - Math.min(0.75, actor.armorPenPct || 0));
  let dmg = Math.max(4, rawAtk * powerMult * (100 / (100 + effectiveDef * 2.2)));
  dmg *= typeMult;

  let crit = false;
  if (!isSplash && rng() < actor.critChance) {
    crit = true;
    dmg *= 1.5 + (actor.critDamageBonus || 0);
  }

  dmg *= 0.93 + rng() * 0.14;

  if (target.isBoss || target.isImu) {
    dmg *= actor.bossDamageMult || 1.0;
  }

  // Pedra do Mar (Kairoseki) causa +30% de dano contra usuarios de Akuma no Mi
  if (actor.seastoneAttack && target.fruitId) {
    dmg *= 1.30;
    tags.push('KAIROSEKI');
  }

  // Checagem de intangibilidade Logia (Mera Mera)
  if (
    !isSplash &&
    !nullifyTargetFruit &&
    !actor.hasHaki &&
    !actor.seastoneAttack &&
    target.logiaDodge > 0 &&
    rng() < target.logiaDodge
  ) {
    battle.log.push(`${target.shortName} dissipou o golpe em chamas (Logia)!`);
    return {
      targetUid: target.uid,
      damage: 0,
      blocked: 0,
      dodged: false,
      logiaImmune: true,
      crit: false,
      typeMult,
      isKill: false,
      revived: false,
      statusApplied: null,
      tags: ['INTANGIVEL LOGIA']
    };
  }

  // Esquiva normal (inclui bônus temporário de Bomba de Fumaça)
  const totalEvasion = Math.min(0.40, (target.evasion || 0) + (target.tempEvasionBonus || 0));
  if (!isSplash && rng() < totalEvasion) {
    battle.log.push(`${target.shortName} desviou do ataque de ${actor.shortName}!`);
    return {
      targetUid: target.uid,
      damage: 0,
      blocked: 0,
      dodged: true,
      logiaImmune: false,
      crit: false,
      typeMult,
      isKill: false,
      revived: false,
      statusApplied: null,
      tags: ['ESQUIVA']
    };
  }

  // Passivas defensivas de Akuma no Mi (anuladas se atacante tiver Yami Yami)
  if (!nullifyTargetFruit) {
    if (dmgKind === 'slash' && target.slashResist > 0) {
      dmg *= 1 - target.slashResist;
      if (target.fruitId === 'bara_bara') {
        tags.push('IMUNE BARA BARA!');
      }
    }
    if (dmgKind === 'impact' && target.impactResist > 0) {
      dmg *= 1 - target.impactResist;
    }
    if ((dmgKind === 'electric' || dmgKind === 'elemental') && target.electricResist > 0) {
      dmg *= 1 - target.electricResist;
      tags.push('ISOLANTE');
    }
  } else if (target.fruitId) {
    tags.push('YAMI ANULA');
  }

  // Desvantagem da Yami Yami: sofre dano ampliado
  if (target.damageTakenMult > 1) {
    dmg *= target.damageTakenMult;
  }
  if (target.isImu && actor.imuDmgMult > 1) {
    dmg *= actor.imuDmgMult;
  }

  let finalDamage = Math.max(0, Math.round(dmg));
  if (finalDamage === 0 && !(dmgKind === 'electric' && target.electricResist >= 1 && !nullifyTargetFruit)) {
    finalDamage = 1;
  }

  let blocked = 0;
  let hpDamage = finalDamage;
  if (target.shield > 0 && hpDamage > 0) {
    blocked = Math.min(target.shield, hpDamage);
    target.shield -= blocked;
    hpDamage -= blocked;
  }

  target.hp = Math.max(0, target.hp - hpDamage);

  if (actor.side === 'ally') {
    battle.totalAllyDamage += finalDamage;
    actor.damageDealt = (actor.damageDealt || 0) + finalDamage;
  }
  if (target.isImu && finalDamage > 0) {
    battle.imuDamageDealt = (battle.imuDamageDealt || 0) + finalDamage;
  }

  // Acorda alvo em sono ao sofrer dano
  if (hpDamage > 0 && target.statuses.sleep > 0) {
    delete target.statuses.sleep;
    tags.push('ACORDOU');
  }

  // Ganho de vontade ao receber golpe (com bonus de equipamento/sinergia de lutadores)
  if (target.hp > 0 && hpDamage > 0) {
    const baseHitWill = target.side === 'enemy' ? 6 : 10;
    const hitWill = Math.round(baseHitWill * (1 + (target.willGainBonusPct || 0)));
    target.will = Math.min(100, target.will + hitWill);
  }

  // Toge Toge: reflete dano fisico
  if (
    !isSplash &&
    !nullifyTargetFruit &&
    target.thornsPct > 0 &&
    PHYSICAL_KINDS.has(dmgKind) &&
    finalDamage > 0 &&
    actor.hp > 0
  ) {
    const reflected = Math.max(1, Math.round(finalDamage * target.thornsPct));
    actor.hp = Math.max(0, actor.hp - reflected);
    tags.push(`ESPINHOS -${reflected}`);
    battle.log.push(`Espinhos de ${target.shortName} refletiram ${reflected} de dano em ${actor.shortName}!`);
  }

  // Yomi Yomi: revive uma vez
  let revived = false;
  let isKill = target.hp <= 0;
  if (isKill && !nullifyTargetFruit && target.revivePct > 0 && !target.revivedOnce) {
    target.revivedOnce = true;
    target.hp = Math.max(1, Math.round(target.maxHp * target.revivePct));
    revived = true;
    isKill = false;
    tags.push('REVIVEU YOMI YOMI!');
    battle.log.push(`${target.shortName} retornou do submundo com ${target.hp} HP!`);
  }

  // Roubo de Vida (sinergia 3+ Médicos / builds endgame)
  if (!isSplash && finalDamage > 0 && actor.hp > 0 && (actor.lifestealPct || 0) > 0) {
    const stealHeal = Math.max(1, Math.round(finalDamage * actor.lifestealPct));
    if (actor.hp < actor.maxHp) {
      actor.hp = Math.min(actor.maxHp, actor.hp + stealHeal);
    }
  }

  // Aplicacao de status negativo (Imu e imune a stun e sleep)
  let statusApplied = null;
  if (!isSplash && target.hp > 0 && move) {
    if (move.statusEffect) {
      const chance = move.statusChance ?? 0.55;
      if (rng() < chance) {
        let statusName = move.statusEffect;
        if (actor.charId === 'django' && statusName === 'stun') {
          statusName = 'sleep';
        }
        if (target.isImu && (statusName === 'stun' || statusName === 'sleep')) {
          tags.push('IMUNE CONTROLE');
        } else {
          const dur = statusName === 'burn' || statusName === 'bleed' ? 3 : statusName === 'slow' || statusName === 'chill' ? 2 : 1;
          target.statuses[statusName] = Math.max(target.statuses[statusName] || 0, dur);
          statusApplied = statusName;
        }
      }
    }
    if (!statusApplied && dmgKind === 'slash' && (actor.bleedExtraChance || 0) > 0 && rng() < actor.bleedExtraChance) {
      target.statuses.bleed = Math.max(target.statuses.bleed || 0, 3);
      statusApplied = 'bleed';
    }
    if (move.debuffSpd && target.hp > 0) {
      target.statuses.slow = Math.max(target.statuses.slow || 0, 2);
      if (!statusApplied) statusApplied = 'slow';
    }
  }

  return {
    targetUid: target.uid,
    damage: finalDamage,
    blocked,
    dodged: false,
    logiaImmune: false,
    crit,
    typeMult,
    isKill,
    revived,
    statusApplied,
    isSplash,
    tags
  };
}

function arrangeEnemyFormation(enemies) {
  if (!Array.isArray(enemies) || enemies.length <= FRONT_LINE_SIZE) {
    return enemies || [];
  }
  const scored = enemies.map((e, originalIdx) => {
    const cap = getBacklineCapability(e);
    const isRangedEnemy = cap.kind === 'attack';
    const isMedicEnemy = e.role === 'Médico' || e.specialMove?.dmgKind === 'heal';
    let frontPriority = 0;
    if (e.isBoss) frontPriority += 1000;
    if (isMedicEnemy) frontPriority -= 300;
    if (!isRangedEnemy && !isMedicEnemy) frontPriority += 200;
    if (e.isElite) frontPriority += 80;
    frontPriority += Math.min(60, Math.round((e.maxHp || 50) / 10));
    return { e, originalIdx, frontPriority };
  });
  scored.sort((a, b) => (b.frontPriority - a.frontPriority) || (a.originalIdx - b.originalIdx));
  return scored.map((item) => item.e);
}

function promoteBacklineIfFrontFell(battle, side) {
  const units = side === 'ally' ? battle.allies : battle.enemies;
  if (!Array.isArray(units) || units.length === 0) return false;
  const hasFrontAlive = units.some((u) => u.hp > 0 && u.row === 'front');
  if (hasFrontAlive) return false;
  const backAlive = units.filter((u) => u.hp > 0 && u.row === 'back');
  if (backAlive.length === 0) return false;

  const promoted = backAlive.slice(0, FRONT_LINE_SIZE);
  for (const unit of promoted) {
    unit.row = 'front';
  }
  battle.log.push(
    side === 'ally'
      ? 'A linha de frente caiu! A retaguarda do bando avançou!'
      : 'A linha de frente inimiga caiu! A retaguarda inimiga avançou!'
  );
  return true;
}

function buildCombatantFromFleetUnit(fleetUnit, avgLevel, slotIndex, synergies, shipBonuses) {
  const tpl = FLEET_TEMPLATES[fleetUnit?.templateId] || FLEET_TEMPLATES.fleet_brawler;
  const rank = Math.max(1, Number(fleetUnit?.rank || 1));
  const rankMult = 1 + (rank - 1) * 0.18;
  const lvl = Math.max(1, Math.round(avgLevel));
  const lvGain = lvl - 1;
  const maxHp = Math.round((tpl.baseStats.hp + tpl.growth.hp * lvGain) * rankMult * (1 + (shipBonuses?.hpPct || 0)));
  const atk = Math.round((tpl.baseStats.atk + tpl.growth.atk * lvGain) * rankMult * (1 + (synergies?.summary?.atkPct || 0)));
  const def = Math.round((tpl.baseStats.def + tpl.growth.def * lvGain) * rankMult);
  const spd = Math.round((tpl.baseStats.spd + tpl.growth.spd * lvGain) * (1 + (rank - 1) * 0.05));
  const wil = Math.round((tpl.baseStats.wil + tpl.growth.wil * lvGain) * rankMult);

  return {
    uid: fleetUnit?.uid || nextBattleUid(`fleet_${tpl.id}`),
    charId: tpl.spriteId,
    name: `${tpl.name} (Nv ${rank})`,
    shortName: `${tpl.shortName} ★${rank}`,
    side: 'ally',
    type: tpl.type,
    role: tpl.role,
    level: lvl,
    hp: maxHp,
    maxHp,
    shield: 0,
    atk,
    def,
    spd,
    wil,
    critChance: tpl.role === 'Atirador' ? 0.18 : 0.12,
    evasion: 0.05,
    will: 25,
    fruitId: null,
    equipId: null,
    isFleetUnit: true,
    hasHaki: lvl >= 45,
    hasArmamentHaki: lvl >= 45,
    hasObservationHaki: lvl >= 65,
    hasConquerorHaki: false,
    seastoneAttack: false,
    berryBonus: 0,
    skillPowerBonus: 0,
    willGainBonusPct: 0,
    healBonusPct: tpl.role === 'Médico' ? 0.15 : 0,
    splashPct: 0,
    dmgKind: tpl.basicMove.dmgKind,
    logiaDodge: 0,
    slashResist: 0,
    impactResist: 0,
    electricResist: 0,
    thornsPct: 0,
    revivePct: 0,
    regenPct: 0,
    nullifyEnemyFruit: false,
    damageTakenMult: 1.0,
    revivedOnce: false,
    basicMove: { ...tpl.basicMove },
    tacticalMove: null,
    fruitMove: null,
    specialMove: { ...tpl.specialMove },
    fruitSpecialMove: null,
    basicTurnCount: 0,
    specialCastCount: 0,
    row: 'front',
    slotIndex,
    statuses: {},
    tempAtkBonus: 0,
    tempDefBonus: 0,
    tempSpdBonus: 0,
    tempEvasionBonus: 0,
    tempBuffTurns: 0,
    isGeneric: false,
    battleScale: 0.92
  };
}

/**
 * Cria o estado especial da Raid Final contra Imu usando todo o bando (titulares + convés + frota de capangas) com HP cheio.
 */
export function createImuRaidBattleState(run, opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const allMembers = [...(run?.crew || []), ...(run?.bench || [])];
  const synergies = computeCrewSynergies(run?.crew || [], run?.bench || []);
  const shipBonuses = getShipStationBonuses(run);

  const allies = allMembers.map((member, idx) => {
    const fullHpClone = { ...member, hp: 999999 };
    const unit = buildCombatantFromAlly(fullHpClone, synergies, run, shipBonuses);
    unit.hp = unit.maxHp;
    unit.row = 'front';
    unit.slotIndex = idx;
    return unit;
  });

  const avgLevel = allMembers.length
    ? allMembers.reduce((s, m) => s + (m.level || 1), 0) / allMembers.length
    : 1;
  const fleetList = Array.isArray(run?.fleet) ? run.fleet : [];
  for (let fi = 0; fi < fleetList.length; fi += 1) {
    allies.push(buildCombatantFromFleetUnit(fleetList[fi], avgLevel, allies.length, synergies, shipBonuses));
  }

  const imuUnit = buildCombatantFromEnemy('imu_boss', 25, { tier: 'boss', revisitCount: 0 }, true, false, true);
  imuUnit.row = 'front';
  imuUnit.slotIndex = 0;

  const hordeCount = getFleetHordeCount(run);
  const hordeLabel = getFleetHordeLabel(run);
  const rogueHordeMult = computeRogueBuffBonuses(run).hordeDmgMult || 1;
  const fleetHorde = hordeCount > 0 ? {
    count: hordeCount,
    maxCount: hordeCount,
    label: hordeLabel,
    dmgPerUnit: Math.max(600, Math.round((900 + avgLevel * 28) * rogueHordeMult)),
    stunnedCount: 0,
    damageDebuffPct: 0,
    debuffTurns: 0,
    lastLoss: 0
  } : null;

  const battle = {
    islandIndex: 25,
    tier: 'boss',
    isImuRaid: true,
    revisitCount: 0,
    imuDamageDealt: 0,
    imuActionsTaken: 0,
    fleetHorde,
    allies,
    enemies: [imuUnit],
    synergies: synergies.summary,
    turnQueue: [],
    turnCount: 1,
    log: ['O Trono Vazio se abre! TODO O BANDO avança contra Imu — cause o máximo de dano possível!'],
    openingHits: [],
    conquerorOpenings: [],
    status: 'ongoing',
    winner: null,
    consumables: { ...(run?.bag?.consumables || {}) },
    usedConsumables: {},
    autoTriggersFired: [],
    smokeUsed: false,
    totalAllyDamage: 0,
    finalized: false
  };

  Object.defineProperty(battle, 'rng', {
    value: rng,
    writable: true,
    enumerable: false
  });

  applyConquerorHakiOpenings(battle, rng);
  battle.turnQueue = buildTurnQueue(battle);
  return battle;
}

/**
 * Cria o estado completo de uma batalha a partir da run e dos inimigos selecionados.
 */
export function createBattleState(run, enemySpecs, opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const islandIndex = typeof opts.islandIndex === 'number'
    ? opts.islandIndex
    : (run?.mode === 'chronicle' && typeof run?.map?.effectiveIslandIndex === 'number'
      ? run.map.effectiveIslandIndex
      : (run?.islandIndex || 0));
  const revisitCount = typeof opts.revisitCount === 'number'
    ? Math.max(0, Math.floor(opts.revisitCount))
    : Math.max(0, Math.floor(run?.map?.revisitCount || 0));
  const activeCrew = (run?.crew || []).filter((m) => m.hp > 0);
  const synergies = computeCrewSynergies(run?.crew || [], run?.bench || []);
  const shipBonuses = getShipStationBonuses(run);
  const isMayhem = run?.mode === 'mayhem';

  const allies = activeCrew.map((member, idx) => {
    const unit = buildCombatantFromAlly(member, synergies, run, shipBonuses);
    unit.row = idx < FRONT_LINE_SIZE ? 'front' : 'back';
    unit.slotIndex = idx;
    return unit;
  });
  const specsList = enemySpecs || [];
  const hasNativeBoss = specsList.some((spec) => {
    const id = typeof spec === 'string' ? spec : spec.id;
    return Boolean(ENEMY_POOL[id]?.isBoss);
  });
  let promotedBossIdx = -1;
  if (opts.tier === 'boss' && !hasNativeBoss && specsList.length > 0) {
    promotedBossIdx = opts.bossId
      ? specsList.findIndex((spec) => (typeof spec === 'string' ? spec : spec.id) === opts.bossId)
      : 0;
    if (promotedBossIdx === -1) promotedBossIdx = 0;
  }
  const hasBossInEncounter = hasNativeBoss || promotedBossIdx !== -1;
  const enemyOpts = { ...opts, revisitCount };
  const rawEnemies = specsList.map((spec, idx) =>
    buildCombatantFromEnemy(spec, islandIndex, enemyOpts, hasBossInEncounter, isMayhem, idx === promotedBossIdx)
  );
  const enemies = arrangeEnemyFormation(rawEnemies).map((unit, idx) => {
    unit.row = idx < FRONT_LINE_SIZE ? 'front' : 'back';
    unit.slotIndex = idx;
    return unit;
  });

  const battle = {
    islandIndex,
    revisitCount,
    isImuRaid: false,
    tier: opts.tier || (enemies.some((e) => e.isBoss) ? 'boss' : enemies.some((e) => e.isElite) ? 'elite' : 'common'),
    allies,
    enemies,
    synergies: synergies.summary,
    turnQueue: [],
    turnCount: 1,
    log: [],
    openingHits: [],
    conquerorOpenings: [],
    status: 'ongoing',
    winner: null,
    consumables: { ...(run?.bag?.consumables || {}) },
    usedConsumables: {},
    autoTriggersFired: [],
    smokeUsed: false,
    totalAllyDamage: 0,
    finalized: false
  };

  Object.defineProperty(battle, 'rng', {
    value: rng,
    writable: true,
    enumerable: false
  });

  applyConquerorHakiOpenings(battle, rng);

  // Itens táticos automáticos no início do combate (sem uso manual ativo)
  if ((battle.consumables.bala_canhao || 0) > 0 && (battle.tier !== 'common' || enemies.length >= 3)) {
    battle.consumables.bala_canhao -= 1;
    battle.usedConsumables.bala_canhao = (battle.usedConsumables.bala_canhao || 0) + 1;
    const cannonDmg = Math.round(45 + islandIndex * 18);
    const leadAlly = allies[0];
    const cannonHits = [];
    for (const enemy of enemies.filter((e) => e.hp > 0)) {
      enemy.hp = Math.max(0, enemy.hp - cannonDmg);
      battle.totalAllyDamage += cannonDmg;
      if (leadAlly) leadAlly.damageDealt = (leadAlly.damageDealt || 0) + cannonDmg;
      cannonHits.push({
        targetUid: enemy.uid,
        damage: cannonDmg,
        blocked: 0,
        dodged: false,
        logiaImmune: false,
        crit: false,
        typeMult: 1,
        isKill: enemy.hp <= 0,
        revived: false,
        statusApplied: null,
        tags: ['AUTO CANHÃO']
      });
    }
    battle.autoTriggersFired.push('Bala de Canhão');
    if (leadAlly && cannonHits.length > 0) {
      battle.openingHits.push({
        actorUid: leadAlly.uid,
        moveName: 'Bala de Canhão Automática',
        dmgKind: 'explosive',
        hits: cannonHits
      });
    }
    battle.log.push(`Bala de Canhão disparada automaticamente contra todos os inimigos (${cannonDmg} dano explosivo em área)!`);
  }

  if ((battle.consumables.pilula_rumble || 0) > 0 && battle.tier !== 'common' && allies.length > 0) {
    battle.consumables.pilula_rumble -= 1;
    battle.usedConsumables.pilula_rumble = (battle.usedConsumables.pilula_rumble || 0) + 1;
    const topAlly = [...allies].sort((a, b) => b.atk - a.atk)[0];
    if (topAlly) {
      topAlly.tempAtkBonus = Math.max(topAlly.tempAtkBonus || 0, 0.30);
      topAlly.tempDefBonus = Math.max(topAlly.tempDefBonus || 0, 0.20);
      topAlly.tempSpdBonus = Math.max(topAlly.tempSpdBonus || 0, 0.30);
      topAlly.tempBuffTurns = Math.max(topAlly.tempBuffTurns || 0, 3);
      battle.autoTriggersFired.push('Rumble Ball');
      battle.log.push(`Rumble Ball ativada automaticamente em ${topAlly.shortName} (+30% ATQ/VEL, +20% DEF por 3 turnos)!`);
    }
  }

  // Sinergia de Atirador (titular ou reserva): disparo gratuito de abertura
  if (synergies.sniper && enemies.some((e) => e.hp > 0) && allies.length > 0) {
    const sniper = allies.find((a) => a.role === 'Atirador' && a.hp > 0) || allies.find((a) => a.hp > 0);
    const target = enemies.find((e) => e.hp > 0);
    if (sniper && target) {
      const openingMove = { name: 'Disparo de Cobertura', dmgKind: 'pierce', power: 0.7 };
      const hit = applyDamageHit(battle, sniper, target, openingMove, 'pierce', 0.7, rng, false);
      battle.openingHits.push({ actorUid: sniper.uid, moveName: openingMove.name, dmgKind: 'pierce', hit });
      battle.log.push(`Cobertura de Atirador: ${sniper.shortName} abriu fogo em ${target.shortName} causando ${hit.damage} de dano!`);
    }
  }

  checkBattleOutcome(battle);
  if (battle.status === 'ongoing') {
    promoteBacklineIfFrontFell(battle, 'ally');
    promoteBacklineIfFrontFell(battle, 'enemy');
    battle.turnQueue = buildTurnQueue(battle);
  }

  return battle;
}

function applyConquerorHakiOpenings(battle, rng) {
  battle.conquerorOpenings = [];
  const allUnits = [...(battle.allies || []), ...(battle.enemies || [])].filter((u) => u && u.hp > 0);
  const conquerors = allUnits
    .filter((u) => Boolean(u.hasConquerorHaki || u.haki?.conqueror))
    .sort((a, b) => (b.level || 1) - (a.level || 1));

  if (conquerors.length === 0) return;

  const allyHasConq = conquerors.some((u) => u.side === 'ally');
  const enemyHasConq = conquerors.some((u) => u.side === 'enemy');

  for (const user of conquerors) {
    const canceled = user.side === 'ally' ? enemyHasConq : allyHasConq;
    if (battle.isImuRaid && user.isImu && !canceled) {
      continue;
    }
    const targets = (user.side === 'ally' ? battle.enemies : battle.allies).filter((t) => t && t.hp > 0);
    const hits = [];
    if (!canceled) {
      const conqMove = { name: 'Haki do Rei', dmgKind: 'haki', power: 0.22 };
      for (const target of targets) {
        const hit = applyDamageHit(battle, user, target, conqMove, 'haki', 0.22, rng, false);
        if (target.hp > 0) {
          target.statuses.slow = Math.max(target.statuses.slow || 0, 1);
          if (!hit.statusApplied) hit.statusApplied = 'slow';
          hit.tags = [...(hit.tags || []), 'DEBUFF 1º TURNO'];
        }
        hits.push(hit);
      }
      battle.log.push(
        `👑 HAKI DO REI! ${user.shortName} (Nv.${user.level || 1}) liberou uma onda avassaladora — dano e debuff no 1º turno!`
      );
    } else {
      battle.log.push(
        `👑 HAKI DO REI! A onda de ${user.shortName} (Nv.${user.level || 1}) colidiu com o Haki do Rei adversário e foi anulada!`
      );
    }
    battle.conquerorOpenings.push({
      actorUid: user.uid,
      actorName: user.shortName,
      side: user.side,
      level: user.level || 1,
      canceled,
      hits
    });
  }
}

function chooseAutoTarget(actor, candidates, rng) {
  const alive = candidates.filter((u) => u.hp > 0);
  if (alive.length === 0) return null;
  if (actor.side === 'ally' || rng() < 0.6) {
    const sorted = [...alive].sort((a, b) => {
      const pctDiff = a.hp / a.maxHp - b.hp / b.maxHp;
      if (Math.abs(pctDiff) > 0.04) return pctDiff;
      return a.hp - b.hp;
    });
    return sorted[0];
  }
  return alive[Math.floor(rng() * alive.length)];
}

function getBaseWillGain(actor) {
  const base = 24 + Math.round((actor?.wil || 0) * 0.25);
  return Math.round(base * (1 + (actor?.willGainBonusPct || 0)));
}

function isMoveRangedForActor(actor, move, resolvedDmgKind, battle = null) {
  if (battle?.isImuRaid) return true;
  return Boolean(
    move?.ranged ||
    RANGED_DMG_KINDS.has(resolvedDmgKind) ||
    getBacklineCapability(actor).kind === 'attack' ||
    move?.target === 'all'
  );
}

function isAllyTargetMove(move, resolvedDmgKind) {
  return Boolean(
    resolvedDmgKind === 'heal' ||
    move?.target === 'single_ally' ||
    move?.target === 'two_allies' ||
    move?.target === 'all_allies'
  );
}

function pickAdjacentSecondTarget(pool, aliveFoes, primaryTarget) {
  if (!primaryTarget) return null;
  const idx = pool.findIndex((u) => u.uid === primaryTarget.uid);
  if (idx !== -1) {
    if (pool[idx + 1]) return pool[idx + 1];
    if (pool[idx - 1]) return pool[idx - 1];
  }
  return aliveFoes.find((u) => u.uid !== primaryTarget.uid) || null;
}

function tickHeroCooldowns(unit, usedType = null) {
  if (!unit) return;
  if (usedType !== 'tactical' && (unit.tacticalCooldown || 0) > 0) {
    unit.tacticalCooldown = Math.max(0, unit.tacticalCooldown - 1);
  }
  if (usedType !== 'fruit' && (unit.fruitCooldown || 0) > 0) {
    unit.fruitCooldown = Math.max(0, unit.fruitCooldown - 1);
  }
}

function getScopeLabel(targetMode, isAllyTarget) {
  if (targetMode === 'all') return 'TODOS';
  if (targetMode === 'front') return 'FRENTE';
  if (targetMode === 'two') return '2 ALVOS';
  if (targetMode === 'all_allies') return 'ALIADOS';
  if (targetMode === 'two_allies') return '2 ALIADOS';
  if (targetMode === 'single_ally') return isAllyTarget ? '1 ALIADO' : '1 ALVO';
  if (targetMode === 'self') return 'SI MESMO';
  return '1 ALVO';
}

/**
 * Lista todas as acoes disponiveis para o heroi controlado manualmente no turno atual.
 */
export function getHeroAvailableActions(battle, actor) {
  if (!battle || !actor) return [];
  const baseWillGain = getBaseWillGain(actor);
  const backCap = (!battle.isImuRaid && actor.row === 'back') ? getBacklineCapability(actor) : null;
  const friends = actor.side === 'ally' ? battle.allies : battle.enemies;
  const healableFriends = friends.filter((u) => u.hp > 0 && u.uid !== actor.uid);
  const actions = [];

  const pushMoveAction = (id, type, move, opts = {}) => {
    if (!move) return;
    const isBasic = type === 'basic';
    const dmgKind = isBasic
      ? (actor.dmgKind || move.dmgKind || 'impact')
      : (move.dmgKind || actor.dmgKind || 'impact');
    const targetMode = move.target || (dmgKind === 'heal' ? 'two_allies' : 'single');
    const isAllyTarget = isAllyTargetMove(move, dmgKind);
    const ranged = !isAllyTarget && isMoveRangedForActor(actor, move, dmgKind, battle);
    const cooldownLeft = Math.max(0, opts.cooldownLeft || 0);
    const willCost = opts.willCost || 0;
    const willGain = opts.willGain ?? 0;

    let usable = true;
    let disabledReason = '';
    if (backCap && backCap.kind !== 'attack' && !isAllyTarget && !ranged) {
      usable = false;
      disabledReason = 'Retaguarda (sem alcance)';
    } else if (isAllyTarget && healableFriends.length === 0) {
      usable = false;
      disabledReason = 'Requer aliado vivo';
    } else if (willCost > 0 && (actor.will || 0) < willCost) {
      usable = false;
      disabledReason = `Vontade ${Math.floor(actor.will || 0)}/${willCost}`;
    } else if (cooldownLeft > 0) {
      usable = false;
      disabledReason = `Recarga: ${cooldownLeft}t`;
    }

    actions.push({
      id,
      type,
      skillSlot: opts.skillSlot || null,
      fromFruit: Boolean(opts.fromFruit || move.fromFruit),
      fruitId: opts.fruitId || move.fruitId || null,
      label: opts.label || type.toUpperCase(),
      name: move.name || opts.label || 'Ataque',
      dmgKind,
      power: move.power || 1.0,
      targetMode,
      scopeLabel: getScopeLabel(targetMode, isAllyTarget),
      isAllyTarget,
      ranged,
      statusEffect: move.statusEffect || null,
      statusChance: move.statusChance ?? null,
      willCost,
      willGain,
      cooldownLeft,
      cooldownMax: move.cooldown ?? (type === 'tactical' || type === 'fruit' ? 1 : 0),
      usable,
      disabledReason,
      description: move.description || opts.description || ''
    });
  };

  pushMoveAction('basic', 'basic', actor.basicMove || { name: 'Ataque', dmgKind: 'impact', power: 1.0 }, {
    label: 'Básico',
    skillSlot: 'basic',
    willGain: baseWillGain,
    description: 'Golpe confiável que acumula Vontade para o Especial.'
  });

  if (actor.tacticalMove) {
    pushMoveAction('tactical', 'tactical', actor.tacticalMove, {
      label: 'Tático',
      skillSlot: 'tactical',
      cooldownLeft: actor.tacticalCooldown || 0,
      willGain: Math.round(baseWillGain * 0.55)
    });
  }

  if (actor.fruitMove) {
    pushMoveAction('fruit', 'fruit', actor.fruitMove, {
      label: 'Fruta',
      skillSlot: 'fruitBasic',
      fromFruit: true,
      fruitId: actor.fruitId,
      cooldownLeft: actor.fruitCooldown || 0,
      willGain: Math.round(baseWillGain * 0.70),
      description: actor.fruitMove.description || 'Técnica ativa da sua Akuma no Mi.'
    });
  }

  if (actor.specialMove) {
    pushMoveAction('special', 'special', actor.specialMove, {
      label: actor.fruitSpecialMove ? 'Esp. Classe' : 'Especial',
      skillSlot: 'classSpecial',
      willCost: 100,
      willGain: 0
    });
  }

  if (actor.fruitSpecialMove) {
    pushMoveAction('fruit_special', 'fruit_special', actor.fruitSpecialMove, {
      label: 'Esp. Akuma',
      skillSlot: 'fruitSpecial',
      fromFruit: true,
      fruitId: actor.fruitId,
      willCost: 100,
      willGain: 0,
      description: actor.fruitSpecialMove.description || 'Técnica suprema da sua Akuma no Mi.'
    });
  }

  if (backCap && ['support_motivate', 'support_buff', 'support_cook', 'heal'].includes(backCap.kind)) {
    const supName = backCap.kind === 'support_buff' ? 'Ordem de Navegação' : 'Motivação de Combate';
    const atkBoost = backCap.kind === 'support_buff' ? 16 : 14;
    const willBoost = backCap.kind === 'support_buff' ? 14 : 16;
    actions.push({
      id: 'support',
      type: 'support',
      label: 'Suporte',
      name: supName,
      dmgKind: 'heal',
      power: 0,
      targetMode: 'single_ally',
      scopeLabel: '1 ALIADO',
      isAllyTarget: true,
      isBuff: true,
      ranged: false,
      statusEffect: null,
      statusChance: null,
      willCost: 0,
      willGain: baseWillGain,
      cooldownLeft: 0,
      cooldownMax: 0,
      usable: true,
      disabledReason: '',
      description: `Concede +${atkBoost}% ATQ e +${willBoost} Vontade ao aliado escolhido.`
    });
  }

  if (!actions.some((a) => a.usable)) {
    actions.push({
      id: 'hold',
      type: 'hold',
      label: 'Guarda',
      name: 'Manter Guarda',
      dmgKind: 'heal',
      power: 0,
      targetMode: 'self',
      scopeLabel: 'SI MESMO',
      isAllyTarget: true,
      isBuff: true,
      ranged: false,
      statusEffect: null,
      statusChance: null,
      willCost: 0,
      willGain: 14,
      cooldownLeft: 0,
      cooldownMax: 0,
      usable: true,
      disabledReason: '',
      description: 'Aguarda na retaguarda acumulando +14 Vontade.'
    });
  }

  return actions;
}

function getEffectivenessMeta(actorType, targetType) {
  const mult = getTypeMultiplier(actorType, targetType);
  if (mult > 1.05) return { typeMult: mult, effectiveness: 'super' };
  if (mult < 0.95) return { typeMult: mult, effectiveness: 'weak' };
  return { typeMult: mult, effectiveness: 'neutral' };
}

/**
 * Calcula exatamente quais unidades serao atingidas/curadas por uma acao usando as mesmas regras de stepBattle.
 */
export function previewActionTargets(battle, actor, actionOrId, selectedTargetUid = null) {
  const empty = {
    validTargetUids: [],
    outOfRangeUids: [],
    primaryTargetUid: null,
    affectedUids: [],
    affectedDetails: {},
    isAllyTarget: false,
    requiresTargetPick: false,
    summaryText: ''
  };
  if (!battle || !actor) return empty;

  const actions = getHeroAvailableActions(battle, actor);
  const action = typeof actionOrId === 'string'
    ? (actions.find((a) => a.id === actionOrId) || actions.find((a) => a.type === actionOrId) || actions[0])
    : actionOrId;
  if (!action) return empty;

  const friends = actor.side === 'ally' ? battle.allies : battle.enemies;
  const foes = actor.side === 'ally' ? battle.enemies : battle.allies;
  const aliveFriends = friends.filter((u) => u.hp > 0);
  const aliveFoes = foes.filter((u) => u.hp > 0);
  const healableFriends = aliveFriends.filter((u) => u.uid !== actor.uid);
  const byUid = new Map([...aliveFriends, ...aliveFoes].map((u) => [u.uid, u]));
  const nameOf = (uid) => byUid.get(uid)?.shortName || 'alvo';

  if (action.type === 'hold' || action.targetMode === 'self') {
    return {
      validTargetUids: [actor.uid],
      outOfRangeUids: [],
      primaryTargetUid: actor.uid,
      affectedUids: [actor.uid],
      affectedDetails: {
        [actor.uid]: { role: 'self', typeMult: 1, effectiveness: 'buff' }
      },
      isAllyTarget: true,
      requiresTargetPick: false,
      summaryText: `${actor.shortName} mantém guarda (+14 Vontade)`
    };
  }

  if (action.type === 'support') {
    const pool = healableFriends.length > 0 ? healableFriends : aliveFriends;
    const frontPool = pool.filter((u) => u.row === 'front');
    const defaultPool = frontPool.length > 0 ? frontPool : pool;
    const defaultTarget = [...defaultPool].sort((a, b) => b.atk - a.atk)[0] || null;
    const primary = pool.find((u) => u.uid === selectedTargetUid) || defaultTarget;
    const primaryUid = primary?.uid || null;
    return {
      validTargetUids: pool.map((u) => u.uid),
      outOfRangeUids: [],
      primaryTargetUid: primaryUid,
      affectedUids: primaryUid ? [primaryUid] : [],
      affectedDetails: primaryUid
        ? { [primaryUid]: { role: 'buff', typeMult: 1, effectiveness: 'buff' } }
        : {},
      isAllyTarget: true,
      requiresTargetPick: true,
      summaryText: primary ? `Motiva: ${primary.shortName} (+ATQ / +Vont)` : 'Sem aliado válido'
    };
  }

  if (action.isAllyTarget) {
    const pool = healableFriends;
    const validTargetUids = pool.map((u) => u.uid);
    if (pool.length === 0) {
      return { ...empty, isAllyTarget: true, summaryText: 'Requer aliado vivo para curar' };
    }
    const sortedByLowHp = [...pool].sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)));
    if (action.targetMode === 'all_allies') {
      const details = {};
      for (const u of pool) {
        details[u.uid] = { role: 'heal', typeMult: 1, effectiveness: 'heal' };
      }
      return {
        validTargetUids,
        outOfRangeUids: [],
        primaryTargetUid: validTargetUids[0] || null,
        affectedUids: validTargetUids,
        affectedDetails: details,
        isAllyTarget: true,
        requiresTargetPick: false,
        summaryText: `Cura TODOS (${pool.length} ${pool.length === 1 ? 'aliado' : 'aliados'})`
      };
    }
    const primary = pool.find((u) => u.uid === selectedTargetUid) || sortedByLowHp[0];
    if (action.targetMode === 'two_allies') {
      const second = sortedByLowHp.find((u) => u.uid !== primary.uid) || null;
      const list = [primary, second].filter(Boolean);
      const details = {};
      list.forEach((u, idx) => {
        details[u.uid] = { role: idx === 0 ? 'primary' : 'heal', typeMult: 1, effectiveness: 'heal' };
      });
      return {
        validTargetUids,
        outOfRangeUids: [],
        primaryTargetUid: primary.uid,
        affectedUids: list.map((u) => u.uid),
        affectedDetails: details,
        isAllyTarget: true,
        requiresTargetPick: true,
        summaryText: `Cura ${list.length} ${list.length === 1 ? 'aliado' : 'aliados'}: ${list.map((u) => u.shortName).join(' + ')}`
      };
    }
    return {
      validTargetUids,
      outOfRangeUids: [],
      primaryTargetUid: primary.uid,
      affectedUids: [primary.uid],
      affectedDetails: { [primary.uid]: { role: 'heal', typeMult: 1, effectiveness: 'heal' } },
      isAllyTarget: true,
      requiresTargetPick: true,
      summaryText: `Cura: ${primary.shortName}`
    };
  }

  // Offensive move targeting
  const frontFoes = aliveFoes.filter((u) => u.row === 'front');
  const targetMode = action.targetMode || 'single';
  let pool;
  if (targetMode === 'all') {
    pool = aliveFoes;
  } else if (targetMode === 'front') {
    pool = frontFoes.length > 0 ? frontFoes : aliveFoes;
  } else {
    pool = (!action.ranged && frontFoes.length > 0) ? frontFoes : aliveFoes;
  }

  const validSet = new Set(pool.map((u) => u.uid));
  const validTargetUids = pool.map((u) => u.uid);
  const outOfRangeUids = aliveFoes.filter((u) => !validSet.has(u.uid)).map((u) => u.uid);
  const affectedDetails = {};

  if (targetMode === 'all') {
    const affectedUids = aliveFoes.map((u) => u.uid);
    for (const u of aliveFoes) {
      affectedDetails[u.uid] = { role: 'aoe', ...getEffectivenessMeta(actor.type, u.type) };
    }
    return {
      validTargetUids,
      outOfRangeUids,
      primaryTargetUid: affectedUids[0] || null,
      affectedUids,
      affectedDetails,
      isAllyTarget: false,
      requiresTargetPick: false,
      summaryText: `Acerta TODOS (${affectedUids.length} ${affectedUids.length === 1 ? 'inimigo' : 'inimigos'})`
    };
  }

  if (targetMode === 'front') {
    const affectedUids = pool.map((u) => u.uid);
    for (const u of pool) {
      affectedDetails[u.uid] = { role: 'aoe', ...getEffectivenessMeta(actor.type, u.type) };
    }
    return {
      validTargetUids,
      outOfRangeUids,
      primaryTargetUid: affectedUids[0] || null,
      affectedUids,
      affectedDetails,
      isAllyTarget: false,
      requiresTargetPick: false,
      summaryText: `Linha de frente (${affectedUids.length}): ${pool.map((u) => u.shortName).join(', ')}`
    };
  }

  const primary = pool.find((u) => u.uid === selectedTargetUid) || pool[0] || null;
  if (!primary) return { ...empty, outOfRangeUids };

  if (targetMode === 'two') {
    const second = pickAdjacentSecondTarget(pool, aliveFoes, primary);
    const list = [primary, second].filter(Boolean);
    list.forEach((u, idx) => {
      affectedDetails[u.uid] = {
        role: idx === 0 ? 'primary' : 'secondary',
        ...getEffectivenessMeta(actor.type, u.type)
      };
    });
    return {
      validTargetUids,
      outOfRangeUids,
      primaryTargetUid: primary.uid,
      affectedUids: list.map((u) => u.uid),
      affectedDetails,
      isAllyTarget: false,
      requiresTargetPick: true,
      summaryText: list.length > 1
        ? `Acerta 2 alvos: ${list.map((u) => u.shortName).join(' + ')}`
        : `Acerta: ${primary.shortName}`
    };
  }

  // Single target (+ optional splash from weapon/fruit)
  const affectedUids = [primary.uid];
  const primEff = getEffectivenessMeta(actor.type, primary.type);
  affectedDetails[primary.uid] = { role: 'primary', ...primEff };
  let splashCount = 0;
  if ((actor.splashPct || 0) > 0) {
    for (const other of aliveFoes) {
      if (other.uid !== primary.uid) {
        affectedUids.push(other.uid);
        affectedDetails[other.uid] = { role: 'splash', ...getEffectivenessMeta(actor.type, other.type) };
        splashCount += 1;
      }
    }
  }
  const effTag = primEff.effectiveness === 'super'
    ? ` (SUPER ×${primEff.typeMult.toFixed(2)})`
    : primEff.effectiveness === 'weak'
      ? ` (FRACO ×${primEff.typeMult.toFixed(2)})`
      : '';
  const splashTag = splashCount > 0 ? ` + respingo em ${splashCount}` : '';
  return {
    validTargetUids,
    outOfRangeUids,
    primaryTargetUid: primary.uid,
    affectedUids,
    affectedDetails,
    isAllyTarget: false,
    requiresTargetPick: true,
    summaryText: `Acerta: ${nameOf(primary.uid)}${effTag}${splashTag}`
  };
}

function resolveConsumableInBattle(battle, actor, itemId, targetUid) {
  const item = CONSUMABLES[itemId];
  const stock = battle.consumables?.[itemId] || 0;
  if (!item || !item.usableInBattle || stock <= 0) {
    return null;
  }

  battle.consumables[itemId] = stock - 1;
  battle.usedConsumables[itemId] = (battle.usedConsumables[itemId] || 0) + 1;

  const baseDoctorMult = battle.synergies?.healMult || (battle.synergies?.doctor ? 1.35 : 1.0);
  const healMult = baseDoctorMult * (1 + (actor.healBonusPct || 0));
  const eff = item.effect || {};
  const hits = [];
  const friends = actor.side === 'ally' ? battle.allies : battle.enemies;
  const foes = actor.side === 'ally' ? battle.enemies : battle.allies;

  if (eff.target === 'enemies') {
    for (const enemy of foes.filter((u) => u.hp > 0)) {
      const dmg = Math.max(1, Math.round(eff.battleDamage || 40));
      enemy.hp = Math.max(0, enemy.hp - dmg);
      if (actor.side === 'ally') battle.totalAllyDamage += dmg;
      hits.push({
        targetUid: enemy.uid,
        damage: dmg,
        blocked: 0,
        dodged: false,
        logiaImmune: false,
        crit: false,
        typeMult: 1,
        isKill: enemy.hp <= 0,
        revived: false,
        statusApplied: null,
        tags: ['ITEM']
      });
    }
    battle.log.push(`${actor.shortName} usou ${item.name} contra todos os inimigos!`);
    return { moveName: item.name, dmgKind: eff.dmgKind || 'explosive', targets: foes.filter((u) => u.hp > 0), hits };
  }

  const canRevive = Boolean(eff.revive);
  const targetList =
    eff.target === 'party'
      ? friends.filter((u) => canRevive || u.hp > 0)
      : [findCombatant(battle, targetUid) || actor].filter((u) => u && (canRevive || u.hp > 0));

  for (const ally of targetList) {
    let healAmount = 0;
    const wasDown = ally.hp <= 0;
    if (eff.healPct) {
      const prev = ally.hp;
      const rawHeal = Math.max(1, Math.round(ally.maxHp * eff.healPct * healMult));
      ally.hp = Math.min(ally.maxHp, ally.hp + rawHeal);
      healAmount = ally.hp - prev;
    }
    if (eff.cleanse) {
      ally.statuses = {};
    }
    if (eff.tempAtkPct || eff.tempDefPct || eff.tempSpdPct) {
      ally.tempAtkBonus = Math.max(ally.tempAtkBonus, eff.tempAtkPct || 0);
      ally.tempDefBonus = Math.max(ally.tempDefBonus, eff.tempDefPct || 0);
      ally.tempSpdBonus = Math.max(ally.tempSpdBonus, eff.tempSpdPct || 0);
      ally.tempBuffTurns = Math.max(ally.tempBuffTurns, eff.duration || 3);
    }
    hits.push({
      targetUid: ally.uid,
      damage: 0,
      healAmount,
      blocked: 0,
      dodged: false,
      logiaImmune: false,
      crit: false,
      typeMult: 1,
      isKill: false,
      revived: wasDown && ally.hp > 0,
      statusApplied: null,
      tags: [wasDown && ally.hp > 0 ? 'REANIMADO!' : 'CURA']
    });
  }

  battle.log.push(`${actor.shortName} usou ${item.name}!`);
  return { moveName: item.name, dmgKind: 'heal', targets: targetList, hits };
}

/**
 * Executa exatamente um turno/acao de combate e retorna evento detalhado para animacao na UI.
 */
export function stepBattle(battle, actionOverride = null) {
  if (!battle || battle.status !== 'ongoing') {
    return {
      actor: null,
      targets: [],
      moveName: '',
      dmgKind: 'impact',
      hits: [],
      statusTicks: [],
      battleEnded: true,
      winner: battle?.winner || null
    };
  }

  const rng = getRng(battle);
  const actor = popNextActor(battle);
  if (!actor) {
    checkBattleOutcome(battle);
    return {
      actor: null,
      targets: [],
      moveName: '',
      dmgKind: 'impact',
      hits: [],
      statusTicks: [],
      battleEnded: battle.status !== 'ongoing',
      winner: battle.winner
    };
  }

  const statusTicks = [];

  // Regeneracao passiva (ex: Hito Hito)
  if (actor.regenPct > 0 && actor.hp > 0 && actor.hp < actor.maxHp) {
    const prev = actor.hp;
    const regen = Math.max(1, Math.round(actor.maxHp * actor.regenPct));
    actor.hp = Math.min(actor.maxHp, actor.hp + regen);
    const actual = actor.hp - prev;
    if (actual > 0) {
      statusTicks.push({ uid: actor.uid, status: 'regen', healAmount: actual });
      battle.log.push(`${actor.shortName} regenerou ${actual} HP.`);
    }
  }

  // Efeitos continuos (burn / bleed / poison)
  for (const dotKey of ['burn', 'bleed', 'poison']) {
    if (actor.statuses[dotKey] > 0 && actor.hp > 0) {
      const pct = dotKey === 'burn' ? 0.08 : dotKey === 'poison' ? 0.08 : 0.07;
      const bleedMult = (dotKey === 'bleed' && actor.side === 'enemy')
        ? Math.max(1, ...(battle.allies || []).map((a) => a.bleedBonusMult || 1))
        : 1;
      const baseDotDmg = actor.isImu
        ? Math.min(2500, 500 + (battle.turnCount || 1) * 80)
        : Math.max(2, Math.round(actor.maxHp * pct));
      const dotDmg = Math.max(2, Math.round(baseDotDmg * bleedMult));
      actor.hp = Math.max(0, actor.hp - dotDmg);
      if (actor.isImu) {
        battle.imuDamageDealt = (battle.imuDamageDealt || 0) + dotDmg;
        battle.totalAllyDamage = (battle.totalAllyDamage || 0) + dotDmg;
      }
      actor.statuses[dotKey] -= 1;
      if (actor.statuses[dotKey] <= 0) delete actor.statuses[dotKey];
      statusTicks.push({ uid: actor.uid, status: dotKey, damage: dotDmg, isKill: actor.hp <= 0 });
      const label = dotKey === 'burn' ? 'queimadura' : dotKey === 'poison' ? 'veneno' : 'sangramento';
      battle.log.push(`${actor.shortName} sofreu ${dotDmg} de dano por ${label}.`);
    }
  }

  // Reducao de duracao de lentidao e buffs temporarios
  for (const debuffKey of ['slow', 'chill']) {
    if (actor.statuses[debuffKey] > 0) {
      actor.statuses[debuffKey] -= 1;
      if (actor.statuses[debuffKey] <= 0) delete actor.statuses[debuffKey];
    }
  }
  if (!actor.isImu && actor.tempBuffTurns > 0) {
    actor.tempBuffTurns -= 1;
    if (actor.tempBuffTurns <= 0) {
      actor.tempAtkBonus = 0;
      actor.tempDefBonus = 0;
      actor.tempSpdBonus = 0;
      actor.tempEvasionBonus = 0;
    }
  }

  if (actor.hp <= 0) {
    promoteBacklineIfFrontFell(battle, actor.side);
    const ended = checkBattleOutcome(battle);
    ensureQueueReady(battle);
    return {
      actor,
      targets: [],
      moveName: 'Desmaiado',
      dmgKind: 'impact',
      hits: [],
      statusTicks,
      battleEnded: ended,
      winner: battle.winner
    };
  }

  promoteBacklineIfFrontFell(battle, 'ally');
  promoteBacklineIfFrontFell(battle, 'enemy');

  // Perda de turno por stun ou sleep (Imu e imune)
  if (!actor.isImu && (actor.statuses.sleep > 0 || actor.statuses.stun > 0)) {
    tickHeroCooldowns(actor, null);
    const skipReason = actor.statuses.sleep > 0 ? 'sleep' : 'stun';
    actor.statuses[skipReason] -= 1;
    if (actor.statuses[skipReason] <= 0) delete actor.statuses[skipReason];
    const moveName = skipReason === 'sleep' ? 'Hipnose (Dormindo)' : 'Atordoado';
    battle.log.push(`${actor.shortName} perdeu o turno (${moveName})!`);
    const ended = checkBattleOutcome(battle);
    ensureQueueReady(battle);
    return {
      actor,
      targets: [],
      moveName,
      dmgKind: 'impact',
      hits: [],
      statusTicks,
      skipped: true,
      skipReason,
      battleEnded: ended,
      winner: battle.winner
    };
  }

  const friends = actor.side === 'ally' ? battle.allies : battle.enemies;
  const foes = actor.side === 'ally' ? battle.enemies : battle.allies;
  const aliveFoes = foes.filter((u) => u.hp > 0);
  const aliveFriends = friends.filter((u) => u.hp > 0);

  let moveName = actor.basicMove.name;
  let dmgKind = actor.dmgKind || actor.basicMove.dmgKind || 'impact';
  let hits = [];
  let targets = [];

  if (actionOverride && actionOverride.type === 'consumable' && actor.side === 'ally') {
    const res = resolveConsumableInBattle(battle, actor, actionOverride.itemId, actionOverride.targetUid);
    if (res) {
      tickHeroCooldowns(actor, 'consumable');
      moveName = res.moveName;
      dmgKind = res.dmgKind;
      targets = res.targets;
      hits = res.hits;
      const ended = checkBattleOutcome(battle);
      ensureQueueReady(battle);
      return {
        actor,
        targets,
        moveName,
        dmgKind,
        hits,
        statusTicks,
        battleEnded: ended,
        winner: battle.winner
      };
    }
  }

  if (actionOverride && actionOverride.type === 'hold') {
    tickHeroCooldowns(actor, 'hold');
    actor.will = Math.min(100, actor.will + 14);
    battle.log.push(`${actor.shortName} manteve guarda na retaguarda (+14 Vontade).`);
    const ended = checkBattleOutcome(battle);
    ensureQueueReady(battle);
    return {
      actor,
      targets: [],
      moveName: 'Manter Guarda',
      dmgKind: 'impact',
      hits: [],
      statusTicks,
      backlineHold: true,
      battleEnded: ended,
      winner: battle.winner
    };
  }

  const backCap = actor.row === 'back' ? getBacklineCapability(actor) : null;
  if (actionOverride && actionOverride.type === 'support') {
    tickHeroCooldowns(actor, 'support');
    const baseWillGain = getBaseWillGain(actor);
    actor.will = Math.min(100, actor.will + baseWillGain);
    const otherAlive = aliveFriends.filter((u) => u.uid !== actor.uid);
    const pool = otherAlive.length > 0 ? otherAlive : aliveFriends;
    const explicitAlly = actionOverride.targetUid ? pool.find((u) => u.uid === actionOverride.targetUid) : null;
    const frontAlive = pool.filter((u) => u.row === 'front');
    const defaultPool = frontAlive.length > 0 ? frontAlive : pool;
    const buffTarget = explicitAlly || [...defaultPool].sort((a, b) => b.atk - a.atk)[0] || actor;
    const isNav = backCap?.kind === 'support_buff';
    const atkBoost = isNav ? 0.16 : 0.14;
    const willBoost = isNav ? 14 : 16;
    buffTarget.tempAtkBonus = Math.max(buffTarget.tempAtkBonus || 0, atkBoost);
    buffTarget.tempBuffTurns = Math.max(buffTarget.tempBuffTurns || 0, 2);
    buffTarget.will = Math.min(100, (buffTarget.will || 0) + willBoost);
    const supName = isNav ? 'Ordem de Navegação' : 'Motivação de Combate';
    battle.log.push(`${actor.shortName} motivou ${buffTarget.shortName} (+${Math.round(atkBoost * 100)}% ATQ e +${willBoost} Vontade)!`);
    const ended = checkBattleOutcome(battle);
    ensureQueueReady(battle);
    return {
      actor,
      targets: [buffTarget],
      moveName: supName,
      dmgKind: 'heal',
      hits: [{
        targetUid: buffTarget.uid,
        damage: 0,
        healAmount: 0,
        blocked: 0,
        dodged: false,
        logiaImmune: false,
        crit: false,
        typeMult: 1,
        isKill: false,
        revived: false,
        statusApplied: null,
        tags: ['+ATQ / +VONT']
      }],
      statusTicks,
      battleEnded: ended,
      winner: battle.winner
    };
  }

  const isHealSpecial = actor.specialMove?.dmgKind === 'heal';
  const teamNeedsHeal = isHealSpecial && aliveFriends.some((u) => u.hp / Math.max(1, u.maxHp) < 0.90);
  const scoreSpecialMove = (m) => {
    if (!m) return 0;
    const p = m.power || 1.5;
    const tgt = m.target === 'all'
      ? (aliveFoes.length >= 2 ? 1.55 : 1.0)
      : m.target === 'two'
        ? (aliveFoes.length >= 2 ? 1.25 : 1.0)
        : 1.0;
    const status = m.statusEffect
      ? (m.statusEffect === 'stun' || m.statusEffect === 'sleep' ? 1.18 : 1.22)
      : 1.0;
    return p * tgt * status;
  };
  const isAutoDecision = !actionOverride || actionOverride.type === 'auto' || (actionOverride.autoSpecial && actionOverride.type !== 'special' && actionOverride.type !== 'fruit_special');
  const aiShouldUseFruitSpecial = Boolean(
    actor.will >= 100 &&
    actor.fruitSpecialMove &&
    isAutoDecision &&
    !teamNeedsHeal &&
    scoreSpecialMove(actor.fruitSpecialMove) > scoreSpecialMove(actor.specialMove) * 1.02
  );
  const wantsFruitSpecial = Boolean(
    actor.will >= 100 &&
    actor.fruitSpecialMove &&
    (actionOverride?.type === 'fruit_special' || aiShouldUseFruitSpecial)
  );
  const wantsSpecial = Boolean(
    actor.will >= 100 &&
    !wantsFruitSpecial &&
    (!actionOverride || actionOverride.type === 'special' || actionOverride.autoSpecial)
  );
  const explicitTactical = Boolean(
    actionOverride?.type === 'tactical' &&
    actor.tacticalMove &&
    (actor.tacticalCooldown || 0) <= 0
  );
  const explicitFruit = Boolean(
    actionOverride?.type === 'fruit' &&
    actor.fruitMove &&
    (actor.fruitCooldown || 0) <= 0
  );
  const explicitBasic = Boolean(actionOverride?.type === 'basic');

  if (!battle.isImuRaid && backCap && backCap.kind !== 'attack') {
    const manualMoveCandidate = wantsFruitSpecial
      ? actor.fruitSpecialMove
      : wantsSpecial
        ? actor.specialMove
        : explicitTactical
          ? actor.tacticalMove
          : explicitFruit
            ? actor.fruitMove
            : explicitBasic
              ? actor.basicMove
              : null;
    const manualDmgKind = manualMoveCandidate
      ? (manualMoveCandidate === actor.basicMove
        ? (actor.dmgKind || manualMoveCandidate.dmgKind || 'impact')
        : (manualMoveCandidate.dmgKind || actor.dmgKind || 'impact'))
      : null;
    const manualReachesBackline = Boolean(
      manualMoveCandidate &&
      (isAllyTargetMove(manualMoveCandidate, manualDmgKind) || isMoveRangedForActor(actor, manualMoveCandidate, manualDmgKind, battle))
    );

    if (backCap.kind === 'blocked' && !manualReachesBackline) {
      tickHeroCooldowns(actor, 'hold');
      actor.will = Math.min(100, actor.will + 14);
      battle.log.push(`${actor.shortName} está na retaguarda sem alcance de ataque (aguardando brecha).`);
      const ended = checkBattleOutcome(battle);
      ensureQueueReady(battle);
      return {
        actor,
        targets: [],
        moveName: 'Guarda na Retaguarda',
        dmgKind: 'impact',
        usedMoveSlot: 'hold',
        moveFruitId: null,
        isSpecialMove: false,
        hits: [],
        statusTicks,
        backlineHold: true,
        battleEnded: ended,
        winner: battle.winner
      };
    }

    const specialMoveForBack = wantsFruitSpecial ? actor.fruitSpecialMove : actor.specialMove;
    const specialReachesBackline = Boolean(
      (wantsSpecial || wantsFruitSpecial) &&
      specialMoveForBack &&
      (
        specialMoveForBack.dmgKind === 'heal' ||
        specialMoveForBack.target === 'all_allies' ||
        specialMoveForBack.target === 'two_allies' ||
        specialMoveForBack.target === 'single_ally' ||
        specialMoveForBack.target === 'all' ||
        RANGED_DMG_KINDS.has(specialMoveForBack.dmgKind)
      )
    );

    if (!specialReachesBackline && !manualReachesBackline) {
      tickHeroCooldowns(actor, 'support');
      const baseWillGain = 24 + Math.round(actor.wil * 0.25);
      actor.will = Math.min(100, actor.will + Math.round(baseWillGain * (1 + (actor.willGainBonusPct || 0))));

      if (backCap.kind === 'support_motivate' || backCap.kind === 'support_buff' || backCap.kind === 'heal' || backCap.kind === 'support_cook') {
        const frontAlive = aliveFriends.filter((u) => u.row === 'front' && u.uid !== actor.uid);
        const otherAlive = aliveFriends.filter((u) => u.uid !== actor.uid);
        const pool = frontAlive.length > 0 ? frontAlive : (otherAlive.length > 0 ? otherAlive : aliveFriends);
        const buffTarget = [...pool].sort((a, b) => b.atk - a.atk)[0] || actor;
        const atkBoost = backCap.kind === 'support_buff' ? 0.16 : 0.14;
        const willBoost = backCap.kind === 'support_buff' ? 14 : 16;
        buffTarget.tempAtkBonus = Math.max(buffTarget.tempAtkBonus || 0, atkBoost);
        buffTarget.tempBuffTurns = Math.max(buffTarget.tempBuffTurns || 0, 2);
        buffTarget.will = Math.min(100, (buffTarget.will || 0) + willBoost);
        const supName = backCap.kind === 'support_buff' ? 'Ordem de Navegação' : 'Motivação de Combate';
        battle.log.push(`${actor.shortName} motivou ${buffTarget.shortName} (+${Math.round(atkBoost * 100)}% ATQ e +${willBoost} Vontade)!`);
        const ended = checkBattleOutcome(battle);
        ensureQueueReady(battle);
        return {
          actor,
          targets: [buffTarget],
          moveName: supName,
          dmgKind: 'heal',
          usedMoveSlot: 'support',
          moveFruitId: null,
          isSpecialMove: false,
          hits: [{
            targetUid: buffTarget.uid,
            damage: 0,
            healAmount: 0,
            blocked: 0,
            dodged: false,
            logiaImmune: false,
            crit: false,
            typeMult: 1,
            isKill: false,
            revived: false,
            statusApplied: null,
            tags: ['+ATQ / +VONT']
          }],
          statusTicks,
          battleEnded: ended,
          winner: battle.winner
        };
      }
    }
  }

  let move;
  let usedType = 'auto';
  let usedMoveSlot = 'basic';
  let moveFruitId = null;
  const isSpecialMove = Boolean(wantsSpecial || wantsFruitSpecial);

  if (wantsFruitSpecial) {
    move = actor.fruitSpecialMove;
    usedType = 'fruit_special';
    usedMoveSlot = 'fruit_special';
    moveFruitId = actor.fruitId || move.fruitId || null;
    actor.specialCastCount = (actor.specialCastCount || 0) + 1;
  } else if (wantsSpecial) {
    move = actor.specialMove;
    usedType = 'special';
    usedMoveSlot = 'special';
    moveFruitId = move.fromFruit ? (actor.fruitId || move.fruitId || null) : null;
    actor.specialCastCount = (actor.specialCastCount || 0) + 1;
  } else if (explicitTactical) {
    move = actor.tacticalMove;
    usedType = 'tactical';
    usedMoveSlot = 'tactical';
    actor.tacticalCooldown = move.cooldown ?? 1;
  } else if (explicitFruit) {
    move = actor.fruitMove;
    usedType = 'fruit';
    usedMoveSlot = 'fruit_basic';
    moveFruitId = actor.fruitId || move.fruitId || null;
    actor.fruitCooldown = 1;
  } else if (explicitBasic) {
    move = actor.basicMove;
    usedType = 'basic';
    usedMoveSlot = 'basic';
    actor.basicTurnCount = (actor.basicTurnCount || 0) + 1;
  } else if (actor.isImu) {
    const turnIdx = actor.basicTurnCount || 0;
    if (turnIdx % 2 === 1 && actor.areaMove) {
      move = actor.areaMove;
      usedMoveSlot = 'tactical';
    } else {
      move = actor.basicMove;
      usedMoveSlot = 'basic';
    }
    actor.basicTurnCount = turnIdx + 1;
  } else {
    const basicIsRanged = RANGED_DMG_KINDS.has(actor.basicMove?.dmgKind) || actor.role === 'Atirador';
    const hasBothSecondary = Boolean(actor.fruitMove && actor.areaMove);
    const secondaryMove = hasBothSecondary
      ? (Math.floor((actor.basicTurnCount || 0) / 2) % 2 === 1 ? actor.areaMove : actor.fruitMove)
      : (actor.areaMove || actor.fruitMove || null);
    if (!battle.isImuRaid && actor.row === 'back' && backCap?.kind === 'attack' && !basicIsRanged && actor.fruitMove?.ranged) {
      move = actor.fruitMove;
      usedMoveSlot = 'fruit_basic';
      moveFruitId = actor.fruitId || null;
    } else if (secondaryMove && actor.basicTurnCount % 2 === 1) {
      move = secondaryMove;
      if (move === actor.fruitMove) {
        usedMoveSlot = 'fruit_basic';
        moveFruitId = actor.fruitId || null;
      } else {
        usedMoveSlot = 'tactical';
      }
    } else {
      move = actor.basicMove;
      usedMoveSlot = 'basic';
    }
    actor.basicTurnCount = (actor.basicTurnCount || 0) + 1;
  }
  moveName = move.name;
  dmgKind = isSpecialMove
    ? (move.dmgKind || dmgKind)
    : (move !== actor.basicMove ? (move.dmgKind || dmgKind) : (actor.dmgKind || move.dmgKind || 'impact'));

  if (isSpecialMove) {
    actor.will = 0;
  } else {
    const baseWillGain = getBaseWillGain(actor);
    const willMult = usedType === 'tactical' ? 0.55 : usedType === 'fruit' ? 0.70 : 1.0;
    actor.will = Math.min(100, actor.will + Math.round(baseWillGain * willMult));
  }

  const powerMult = isSpecialMove
    ? (move.power || 1.5) * (1 + (actor.skillPowerBonus || 0))
    : (move.power || 1.0);

  // Caso especial: tecnica de cura em aliados (ex: Chopper / Kaya / Dra. Kureha / Medico inimigo)
  // Medico NAO pode se curar: se estiver sozinho, contra-ataca em vez de curar a si mesmo.
  if (move.dmgKind === 'heal' || move.target === 'all_allies' || move.target === 'two_allies' || move.target === 'single_ally') {
    const healableFriends = aliveFriends.filter((u) => u.uid !== actor.uid);
    if (healableFriends.length === 0) {
      const frontFoes = aliveFoes.filter((u) => u.row === 'front');
      const targetPool = frontFoes.length > 0 ? frontFoes : aliveFoes;
      const fallbackTarget = chooseAutoTarget(actor, targetPool, rng);
      if (fallbackTarget) {
        targets = [fallbackTarget];
        const fallbackMove = actor.basicMove || { name: 'Ataque', dmgKind: 'impact', power: 1.0 };
        dmgKind = actor.dmgKind || fallbackMove.dmgKind || 'impact';
        moveName = fallbackMove.name;
        const hit = applyDamageHit(battle, actor, fallbackTarget, fallbackMove, dmgKind, 1.0, rng, false);
        hits.push(hit);
        battle.log.push(`${actor.shortName} não pode se curar e atacou ${fallbackTarget.shortName} (${hit.damage} dano)!`);
      }
    } else {
      const castKey = actor.side === 'ally' ? 'allyHealCastCount' : 'enemyHealCastCount';
      battle[castKey] = (battle[castKey] || 0) + 1;
      const fatigue = Math.max(0.35, 1 - (battle[castKey] - 1) * 0.15);
      const baseDoctorMult = actor.side === 'ally'
        ? Math.min(1.15, battle.synergies?.healMult || (battle.synergies?.doctor ? 1.15 : 1.0))
        : 1.0;
      const healMult = baseDoctorMult * (1 + (actor.healBonusPct || 0));
      const sortedLowHp = [...healableFriends].sort((a, b) => (a.hp / Math.max(1, a.maxHp)) - (b.hp / Math.max(1, b.maxHp)));
      const explicitAlly = actionOverride?.targetUid ? healableFriends.find((u) => u.uid === actionOverride.targetUid) : null;
      if (move.target === 'single_ally') {
        targets = [explicitAlly || sortedLowHp[0]].filter(Boolean);
      } else if (move.target === 'two_allies') {
        if (explicitAlly) {
          const secondAlly = sortedLowHp.find((u) => u.uid !== explicitAlly.uid) || null;
          targets = [explicitAlly, secondAlly].filter(Boolean);
        } else {
          targets = sortedLowHp.slice(0, 2);
        }
      } else {
        targets = healableFriends;
      }
      for (const ally of targets) {
        const prev = ally.hp;
        const rawHeal = Math.max(5, Math.round(actor.wil * (move.power || 1.05) * 0.72 * healMult * fatigue));
        const capHeal = Math.max(6, Math.round(ally.maxHp * 0.20));
        const finalHeal = Math.min(capHeal, rawHeal);
        ally.hp = Math.min(ally.maxHp, ally.hp + finalHeal);
        hits.push({
          targetUid: ally.uid,
          damage: 0,
          healAmount: ally.hp - prev,
          blocked: 0,
          dodged: false,
          logiaImmune: false,
          crit: false,
          typeMult: 1,
          isKill: false,
          revived: false,
          statusApplied: null,
          tags: ['CURA']
        });
      }
      battle.log.push(
        move.target === 'single_ally'
          ? `${actor.shortName} usou ${moveName} e curou ${targets.map((t) => t.shortName).join('')}!`
          : move.target === 'two_allies'
            ? `${actor.shortName} usou ${moveName} e curou ${targets.map((t) => t.shortName).join(' e ')}!`
            : `${actor.shortName} usou ${moveName} e curou os aliados!`
      );
    }
  } else if (move.target === 'all') {
    if (actor.isImu && battle.fleetHorde && battle.fleetHorde.count > 0) {
      const stunned = Math.min(battle.fleetHorde.count, battle.fleetHorde.stunnedCount || 0);
      const activeCount = Math.max(0, battle.fleetHorde.count - stunned);
      const debuffMult = Math.max(0.45, 1 - (battle.fleetHorde.damageDebuffPct || 0));
      const hordeDmg = activeCount > 0
        ? Math.max(1, Math.round(activeCount * (battle.fleetHorde.dmgPerUnit || 320) * debuffMult))
        : 0;
      if (hordeDmg > 0) {
        actor.hp = Math.max(0, actor.hp - hordeDmg);
        battle.imuDamageDealt = (battle.imuDamageDealt || 0) + hordeDmg;
        battle.totalAllyDamage = (battle.totalAllyDamage || 0) + hordeDmg;
      }
      const statusNote = [
        stunned > 0 ? `${stunned} paralisados` : '',
        battle.fleetHorde.damageDebuffPct > 0 ? `-${Math.round(battle.fleetHorde.damageDebuffPct * 100)}% dano` : ''
      ].filter(Boolean).join(', ');
      battle.log.push(
        `⚓ Vanguarda (${activeCount}/${battle.fleetHorde.count} ${battle.fleetHorde.label} ativos${statusNote ? ` · ${statusNote}` : ''}) causou ${hordeDmg.toLocaleString('pt-BR')} de dano em Imu!`
      );

      battle.fleetHorde.stunnedCount = 0;
      if (battle.fleetHorde.debuffTurns > 0) {
        battle.fleetHorde.debuffTurns -= 1;
        if (battle.fleetHorde.debuffTurns <= 0) {
          battle.fleetHorde.damageDebuffPct = 0;
        }
      }

      if (actor.hp > 0) {
        const actionsTaken = battle.imuActionsTaken || 0;
        const flatKills = 75 * powerMult * (1 + actionsTaken * 0.14);
        const pctKills = (battle.fleetHorde.maxCount || battle.fleetHorde.count) * (0.09 * powerMult) * (1 + actionsTaken * 0.06);
        const rawKills = Math.round(flatKills + pctKills);
        const killed = Math.min(battle.fleetHorde.count, Math.max(30, rawKills));
        battle.fleetHorde.count -= killed;
        battle.fleetHorde.lastLoss = killed;
        battle.log.push(`💀 ${actor.shortName} usou ${moveName} na vanguarda e dizimou ${killed} ${battle.fleetHorde.label}! (Restam ${battle.fleetHorde.count}/${battle.fleetHorde.maxCount})`);

        if (battle.fleetHorde.count > 0) {
          if (usedType === 'area' || move.statusEffect === 'slow') {
            const newlyStunned = Math.max(1, Math.round(battle.fleetHorde.count * 0.35));
            battle.fleetHorde.stunnedCount = newlyStunned;
            battle.fleetHorde.damageDebuffPct = Math.max(battle.fleetHorde.damageDebuffPct || 0, 0.30);
            battle.fleetHorde.debuffTurns = Math.max(battle.fleetHorde.debuffTurns || 0, 2);
            battle.log.push(`😨 ${moveName} causou PAVOR! ${newlyStunned} ${battle.fleetHorde.label} ficaram paralisados e o dano da horda caiu 30%!`);
          } else if (isSpecialMove || move.statusEffect === 'burn') {
            battle.fleetHorde.damageDebuffPct = Math.max(battle.fleetHorde.damageDebuffPct || 0, 0.25);
            battle.fleetHorde.debuffTurns = Math.max(battle.fleetHorde.debuffTurns || 0, 2);
            battle.log.push(`🔥 ${moveName} abalou a moral da vanguarda (-25% dano da horda por 2 turnos)!`);
          }
        } else {
          battle.fleetHorde.stunnedCount = 0;
          battle.fleetHorde.damageDebuffPct = 0;
          battle.fleetHorde.debuffTurns = 0;
          battle.log.push(`⚠ Toda a vanguarda de ${battle.fleetHorde.label} caiu! Agora Imu ataca o bando principal!`);
        }
      }
      targets = [];
    } else {
      targets = aliveFoes;
      const hitCount = Math.max(1, Number(move?.hits || 1));
      const aoeFactor = targets.length > 1 ? (actor.isImu ? 1.0 : 0.85) : 1.0;
      const perHitPower = hitCount > 1 ? (powerMult * aoeFactor * 1.03) / hitCount : powerMult * aoeFactor;
      for (const target of targets) {
        for (let hIdx = 0; hIdx < hitCount; hIdx++) {
          if (target.hp <= 0) break;
          const hit = applyDamageHit(battle, actor, target, move, dmgKind, perHitPower, rng, false);
          hits.push(hit);
        }
      }
      const totalDmg = hits.reduce((acc, h) => acc + h.damage, 0);
      const critCount = hits.filter((h) => h.crit).length;
      const critNote = critCount > 0 ? ` (${critCount} CRIT!)` : '';
      battle.log.push(`${actor.shortName} usou ${moveName} em todos (${totalDmg} dano total${critNote})!`);
    }
  } else if (move.target === 'front') {
    const frontFoes = aliveFoes.filter((u) => u.row === 'front');
    targets = frontFoes.length > 0 ? frontFoes : aliveFoes;
    const hitCount = Math.max(1, Number(move?.hits || 1));
    const aoeFactor = targets.length > 1 ? 0.88 : 1.0;
    const perHitPower = hitCount > 1 ? (powerMult * aoeFactor * 1.03) / hitCount : powerMult * aoeFactor;
    for (const target of targets) {
      for (let hIdx = 0; hIdx < hitCount; hIdx++) {
        if (target.hp <= 0) break;
        const hit = applyDamageHit(battle, actor, target, move, dmgKind, perHitPower, rng, false);
        hits.push(hit);
      }
    }
    const totalDmg = hits.reduce((acc, h) => acc + h.damage, 0);
    battle.log.push(`${actor.shortName} usou ${moveName} na linha de frente (${totalDmg} dano total)!`);
  } else if (move.target === 'two') {
    const isRangedMove = isMoveRangedForActor(actor, move, dmgKind, battle);
    const frontFoes = aliveFoes.filter((u) => u.row === 'front');
    const pool = (!isRangedMove && frontFoes.length > 0) ? frontFoes : aliveFoes;
    const explicitTarget = actionOverride?.targetUid ? findCombatant(battle, actionOverride.targetUid) : null;
    const hasValidExplicit = Boolean(
      explicitTarget && explicitTarget.hp > 0 && explicitTarget.side !== actor.side && pool.some((u) => u.uid === explicitTarget.uid)
    );
    const first = hasValidExplicit ? explicitTarget : chooseAutoTarget(actor, pool, rng);
    const second = hasValidExplicit || usedType !== 'auto'
      ? pickAdjacentSecondTarget(pool, aliveFoes, first)
      : (pool.find((u) => u.uid !== first?.uid) || aliveFoes.find((u) => u.uid !== first?.uid) || null);
    targets = [first, second].filter(Boolean);
    const hitCount = Math.max(1, Number(move?.hits || 1));
    const aoeFactor = targets.length > 1 ? 0.90 : 1.0;
    const perHitPower = hitCount > 1 ? (powerMult * aoeFactor * 1.03) / hitCount : powerMult * aoeFactor;
    for (const target of targets) {
      for (let hIdx = 0; hIdx < hitCount; hIdx++) {
        if (target.hp <= 0) break;
        const hit = applyDamageHit(battle, actor, target, move, dmgKind, perHitPower, rng, false);
        hits.push(hit);
      }
    }
    const totalDmg = hits.reduce((acc, h) => acc + h.damage, 0);
    battle.log.push(`${actor.shortName} usou ${moveName} em ${targets.length} alvo(s) (${totalDmg} dano total)!`);
  } else {
    const isRangedStrike = isMoveRangedForActor(actor, move, dmgKind, battle);
    const frontFoes = aliveFoes.filter((u) => u.row === 'front');
    const targetPool = (!isRangedStrike && frontFoes.length > 0) ? frontFoes : aliveFoes;
    const explicitTarget = actionOverride?.targetUid ? findCombatant(battle, actionOverride.targetUid) : null;
    const primaryTarget =
      explicitTarget && explicitTarget.hp > 0 && explicitTarget.side !== actor.side && targetPool.some((u) => u.uid === explicitTarget.uid)
        ? explicitTarget
        : chooseAutoTarget(actor, targetPool, rng);

    if (primaryTarget) {
      targets = [primaryTarget];
      const hitCount = Math.max(1, Number(move?.hits || 1));
      const perHitPower = hitCount > 1 ? (powerMult * 1.04) / hitCount : powerMult;
      const targetHits = [];
      for (let hIdx = 0; hIdx < hitCount; hIdx++) {
        if (primaryTarget.hp <= 0) break;
        const hit = applyDamageHit(battle, actor, primaryTarget, move, dmgKind, perHitPower, rng, false);
        hits.push(hit);
        targetHits.push(hit);
      }
      const totalDmg = targetHits.reduce((acc, h) => acc + h.damage, 0);
      const critCount = targetHits.filter((h) => h.crit).length;
      if (hitCount > 1) {
        const critLabel = critCount > 0 ? ` (${critCount} CRIT!)` : '';
        battle.log.push(`${actor.shortName} usou ${moveName} em ${primaryTarget.shortName}: ${totalDmg} dano em ${targetHits.length} golpes${critLabel}!`);
      } else if (targetHits[0] && !targetHits[0].dodged && !targetHits[0].logiaImmune) {
        const critLabel = targetHits[0].crit ? ' CRITICO!' : '';
        battle.log.push(`${actor.shortName} usou ${moveName} em ${primaryTarget.shortName}: ${totalDmg} dano.${critLabel}`);
      }

      // Dano em respingo (Bomu Bomu / Mini Bala Buggy)
      if (actor.splashPct > 0 && totalDmg > 0) {
        const others = aliveFoes.filter((u) => u.uid !== primaryTarget.uid && u.hp > 0);
        for (const splashTarget of others) {
          const splashPower = Math.max(0.15, powerMult * actor.splashPct);
          const splashHit = applyDamageHit(battle, actor, splashTarget, null, 'explosive', splashPower, rng, true);
          hits.push(splashHit);
        }
      }
    }
  }

  tickHeroCooldowns(actor, usedType);

  // Escalada imparável de fúria de Imu após cada ação dele (sem expirar)
  if (actor.isImu && actor.hp > 0) {
    battle.imuActionsTaken = (battle.imuActionsTaken || 0) + 1;
    const stacks = battle.imuActionsTaken;
    const baseAtk = actor.baseAtk || actor.atk;
    const baseSpd = actor.baseSpd || actor.spd;
    actor.baseAtk = baseAtk;
    actor.baseSpd = baseSpd;
    actor.imuRageStacks = stacks;
    actor.atk = Math.round(baseAtk * (1 + stacks * 0.12));
    actor.spd = Math.round(baseSpd * (1 + stacks * 0.04));
    actor.will = Math.min(100, (actor.will || 0) + 25);
    battle.log.push(`Ira do Trono Vazio (${stacks}x): ATQ de Imu subiu para ${actor.atk}!`);
  }

  // Bomba de Fumaça automática quando algum aliado cai abaixo de 45% HP
  if (
    actor.side === 'enemy' &&
    !battle.smokeUsed &&
    (battle.consumables?.bomba_fumaca || 0) > 0 &&
    battle.allies.some((a) => a.hp > 0 && a.hp / Math.max(1, a.maxHp) < 0.45)
  ) {
    battle.smokeUsed = true;
    battle.consumables.bomba_fumaca -= 1;
    battle.usedConsumables.bomba_fumaca = (battle.usedConsumables.bomba_fumaca || 0) + 1;
    for (const a of battle.allies.filter((u) => u.hp > 0)) {
      a.tempEvasionBonus = Math.max(a.tempEvasionBonus || 0, 0.30);
      a.tempBuffTurns = Math.max(a.tempBuffTurns || 0, 2);
    }
    battle.autoTriggersFired.push('Bomba de Fumaça');
    battle.log.push('Bomba de Fumaça disparada automaticamente! (+30% Esquiva para o bando por 2 turnos)');
  }

  promoteBacklineIfFrontFell(battle, 'ally');
  promoteBacklineIfFrontFell(battle, 'enemy');
  const battleEnded = checkBattleOutcome(battle);
  ensureQueueReady(battle);

  return {
    actor,
    targets,
    moveName,
    dmgKind,
    usedMoveSlot,
    moveFruitId,
    isSpecialMove,
    hits,
    statusTicks,
    battleEnded,
    winner: battle.winner
  };
}

/**
 * Executa a batalha automaticamente ate o desfecho (ideal para simulacoes em Node.js).
 */
export function runAutoBattle(battle, policy = 'smart', maxTurns = 100) {
  let safetySteps = 0;
  while (battle.status === 'ongoing' && battle.turnCount <= maxTurns && safetySteps < 600) {
    safetySteps += 1;
    ensureQueueReady(battle);
    const nextUid = battle.turnQueue[0];
    const nextUnit = findCombatant(battle, nextUid);
    let actionOverride = null;

    if (nextUnit && nextUnit.side === 'ally' && policy === 'smart') {
      if (nextUnit.will >= 100) {
        actionOverride = { type: 'auto', autoSpecial: true };
      }
    }

    stepBattle(battle, actionOverride);
  }

  if (battle.status === 'ongoing') {
    battle.status = 'timeout';
    battle.winner = 'enemies';
  }

  return {
    winner: battle.winner,
    turns: battle.turnCount,
    status: battle.status,
    battle
  };
}

/**
 * Sincroniza resultado da batalha na run: HP, consumiveis usados, cura de Cozinheiro,
 * limpeza medica de queimadura/sangramento, XP, Berries e eventuais espolios.
 * A recompensa oficial (Bounty) nao muda em patrulhas comuns; ela e avaliada pela Marinha ao concluir a ilha.
 */
export function finalizeBattleToRun(run, battle) {
  if (!run || !battle) return null;
  if (battle.finalized && battle.finalizeResult) {
    return battle.finalizeResult;
  }

  // Sincroniza consumiveis usados em combate
  for (const [itemId, usedCount] of Object.entries(battle.usedConsumables || {})) {
    const current = run.bag?.consumables?.[itemId] || 0;
    const remaining = Math.max(0, current - usedCount);
    if (remaining > 0) {
      run.bag.consumables[itemId] = remaining;
    } else if (run.bag?.consumables) {
      delete run.bag.consumables[itemId];
    }
  }

  // Sincroniza HP restante e dano individual dos aliados
  for (const allyUnit of battle.allies || []) {
    const member = (run.crew || []).find((m) => m.uid === allyUnit.uid);
    if (member) {
      member.maxHp = allyUnit.maxHp;
      member.hp = clamp(allyUnit.hp, 0, member.maxHp);
      member.damageDealt = (member.damageDealt || 0) + (allyUnit.damageDealt || 0);
    }
  }

  run.stats = run.stats || { battlesWon: 0, bossesDefeated: 0, enemiesDefeated: 0, totalDamage: 0, totalBerriesEarned: 0 };
  run.stats.totalDamage += battle.totalAllyDamage || 0;
  checkAutoConquerorHaki(run);

  if (battle.isImuRaid) {
    for (const allyUnit of battle.allies || []) {
      const member = [...(run.crew || []), ...(run.bench || [])].find((m) => m.uid === allyUnit.uid);
      if (member) {
        member.damageDealt = (member.damageDealt || 0) + (allyUnit.damageDealt || 0);
      }
    }
    const imuUnit = (battle.enemies || [])[0];
    const damageDealt = Math.max(0, Math.round(Math.max(battle.imuDamageDealt || 0, battle.totalAllyDamage || 0)));
    const imuMaxHp = Math.max(1, Math.round(imuUnit?.maxHp || 99999999));
    const imuHpLeft = Math.max(0, Math.round(imuUnit?.hp ?? imuMaxHp));
    const imuHpPctLeft = Number(((imuHpLeft / imuMaxHp) * 100).toFixed(4));
    const turnsSurvived = Math.max(1, Math.round(battle.turnCount || 1));
    run.status = 'victory';
    run.imuRecord = {
      damageDealt,
      turnsSurvived,
      imuHpLeft,
      imuMaxHp,
      imuHpPctLeft,
      defeatedImu: imuHpLeft <= 0,
      dateIso: new Date().toISOString()
    };
    recordRunToImuRank(run);
    const pendingRogueChoices = !run.imuRecord.defeatedImu
      ? rollRogueBuffChoices(getRng(battle), 3)
      : [];
    const raidResult = {
      victory: true,
      isImuRaid: true,
      imuRecord: run.imuRecord,
      pendingRogueChoices,
      berriesGained: 0,
      bountyGained: 0,
      xpGained: 0,
      levelUps: [],
      drops: [],
      cookHealApplied: false,
      doctorCuredDots: false
    };
    battle.finalized = true;
    battle.finalizeResult = raidResult;
    return raidResult;
  }

  if (battle.winner !== 'allies') {
    run.status = 'defeat';
    const defeatResult = {
      victory: false,
      berriesGained: 0,
      bountyGained: 0,
      xpGained: 0,
      levelUps: [],
      drops: [],
      cookHealApplied: false,
      doctorCuredDots: false
    };
    battle.finalized = true;
    battle.finalizeResult = defeatResult;
    return defeatResult;
  }

  const rng = getRng(battle);
  const synergies = computeCrewSynergies(run.crew, run.bench);
  const shipBonuses = getShipStationBonuses(run);

  // Medico no navio ou Enfermaria: remove queimadura e sangramento ao fim da luta
  let doctorCuredDots = false;
  if (synergies.doctor || shipBonuses.cureDots) {
    for (const allyUnit of battle.allies || []) {
      if (allyUnit.statuses && (allyUnit.statuses.burn || allyUnit.statuses.bleed)) {
        delete allyUnit.statuses.burn;
        delete allyUnit.statuses.bleed;
        doctorCuredDots = true;
      }
    }
    if (doctorCuredDots) {
      battle.log.push('Medico / Enfermaria do navio tratou queimaduras e sangramentos apos a vitoria.');
    }
  }

  // Cozinheiro no navio + Cabine da Cozinha: cura HP apos vitoria
  let cookHealApplied = false;
  const cookHealPct = (synergies.summary.cookHealPct || 0) + (shipBonuses.healAfterBattlePct || 0);
  if (cookHealPct > 0) {
    for (const member of [...(run.crew || []), ...(run.bench || [])]) {
      if (member.hp > 0 && member.hp < member.maxHp) {
        const heal = Math.max(1, Math.round(member.maxHp * cookHealPct));
        member.hp = Math.min(member.maxHp, member.hp + heal);
        cookHealApplied = true;
      }
    }
  }

  const rogueBonuses = computeRogueBuffBonuses(run);
  const revProfile = getRevisitDifficultyProfile(battle.revisitCount || 0);
  const xpScale = (1.12 + Math.min(0.18, (battle.islandIndex || 0) * 0.007)) * (revProfile.xpMult || 1) * (1 + (rogueBonuses.xpBonusPct || 0));
  const rawXp = Math.round(battle.enemies.reduce((sum, e) => sum + (e.rewardXp || 20), 0) * xpScale);
  const rawBerries = Math.round(battle.enemies.reduce((sum, e) => sum + (e.rewardBerries || 30), 0) * 0.80 * (revProfile.berryMult || 1));
  const bountyGained = 0;

  let equipBerryBonus = 0;
  for (const member of run.crew || []) {
    const stats = computeCharacterStats(member, { crew: run.crew, bench: run.bench, synergies, shipBonuses });
    equipBerryBonus += stats.berryBonus || 0;
  }
  const navBonus = (synergies.summary.berriesBonusPct || 0) + (shipBonuses.berriesPct || 0);
  let berriesGained = Math.round(rawBerries * (1 + navBonus + equipBerryBonus + (rogueBonuses.berryBonusPct || 0)));

  let captureReport = null;
  let marinePromotion = null;
  if (run.mode === 'chronicle' && run.faction === 'marine') {
    const effIdx = typeof run?.map?.effectiveIslandIndex === 'number' ? run.map.effectiveIslandIndex : (battle.islandIndex || 0);
    captureReport = computeMarineCaptureRewards(battle.enemies, effIdx);
    berriesGained += captureReport.totalCaptureBerries;
    if (!Array.isArray(run.capturedPirates)) run.capturedPirates = [];
    for (const cap of captureReport.captured) {
      run.capturedPirates.push(cap);
    }
    const promo = applyMarineRenown(run, captureReport.totalRenown);
    if (promo?.promoted) {
      marinePromotion = promo;
      battle.log.push(`PROMOÇÃO NA MARINHA! Agora você é ${promo.toRank.title}!`);
    }
  }

  run.berries += berriesGained;
  run.stats.battlesWon += 1;
  run.stats.enemiesDefeated = (run.stats.enemiesDefeated || 0) + battle.enemies.length;
  run.stats.totalBerriesEarned = (run.stats.totalBerriesEarned || 0) + berriesGained;
  if (!Array.isArray(run.defeatedEnemies)) run.defeatedEnemies = [];
  for (const enemy of battle.enemies || []) {
    if (enemy.charId && !run.defeatedEnemies.includes(enemy.charId)) {
      run.defeatedEnemies.push(enemy.charId);
    }
  }
  if (battle.enemies.some((e) => e.isBoss)) {
    run.stats.bossesDefeated += 1;
  }

  // Drops por tier de batalha (Akuma no Mi nunca repetida + itens de aprimoramento de duelo)
  const drops = [];
  const ownedFruits = getOwnedFruitIds(run);
  const pushDropConsumable = (itemId) => {
    if (!CONSUMABLES[itemId]) return;
    run.bag.consumables[itemId] = (run.bag.consumables[itemId] || 0) + 1;
    drops.push({ kind: 'consumable', id: itemId, name: CONSUMABLES[itemId].name });
  };

  if (battle.tier === 'boss') {
    const bossFruits = ['bara_bara', 'sube_sube', 'doru_doru', 'bomu_bomu'].filter((fid) => !ownedFruits.has(fid));
    const randomEquip = EQUIPMENT_LIST[Math.floor(rng() * EQUIPMENT_LIST.length)];
    if (randomEquip) {
      run.bag.equips.push(randomEquip.id);
      drops.push({ kind: 'equipment', id: randomEquip.id, name: randomEquip.name });
    }
    if (bossFruits.length > 0 && rng() < 0.65) {
      const fid = bossFruits[Math.floor(rng() * bossFruits.length)];
      const added = addFruitToBagUnique(run, fid);
      if (added.ok && FRUITS[fid]) {
        drops.push({ kind: 'fruit', id: fid, name: FRUITS[fid].name });
      }
    }
    if (rng() < 0.60) {
      const trainingPool = (battle.islandIndex || 0) >= 1
        ? ['pergaminho_tecnica', 'manual_armamento', 'manual_observacao']
        : ['pergaminho_tecnica'];
      pushDropConsumable(trainingPool[Math.floor(rng() * trainingPool.length)]);
    }
  } else if (battle.tier === 'elite') {
    if (rng() < 0.45) {
      const commonEquips = EQUIPMENT_LIST.filter((e) => e.rarity !== 'Lendária');
      const eq = commonEquips[Math.floor(rng() * commonEquips.length)];
      if (eq) {
        run.bag.equips.push(eq.id);
        drops.push({ kind: 'equipment', id: eq.id, name: eq.name });
      }
    } else if (rng() < 0.55) {
      const trainingPool = (battle.islandIndex || 0) >= 1
        ? ['pergaminho_tecnica', 'manual_armamento', 'manual_observacao']
        : ['pergaminho_tecnica'];
      pushDropConsumable(trainingPool[Math.floor(rng() * trainingPool.length)]);
    } else {
      const tacticalPool = ['saque_binks', 'bala_canhao', 'bomba_fumaca'];
      pushDropConsumable(tacticalPool[Math.floor(rng() * tacticalPool.length)]);
    }
  } else if (rng() < 0.28) {
    const r = rng();
    if (r < 0.16) {
      pushDropConsumable('pergaminho_tecnica');
    } else if (r < 0.45) {
      pushDropConsumable('bomba_fumaca');
    } else if (r < 0.70) {
      pushDropConsumable('bala_canhao');
    } else {
      pushDropConsumable('carne_osso');
    }
  }

  const levelUps = grantXpToCrew(run, rawXp);
  let fleetRecruit = null;
  if (battle.tier === 'boss') {
    fleetRecruit = tryRecruitFleetFromBoss(run, rng);
    if (fleetRecruit) {
      drops.push({ kind: 'fleet', id: fleetRecruit.templateId, name: `Frota: ${fleetRecruit.name} juntou-se ao bando!` });
      battle.log.push(`Esquadrão rendido! ${fleetRecruit.name} agora navega em sua Grande Frota!`);
    }
  }

  // Dano ao casco do navio / defesa pela tripulacao no navio / quebra de casco
  const shipReport = resolveShipDefenseAfterBattle(run, battle, rng);

  const result = {
    victory: true,
    berriesGained,
    bountyGained,
    xpGained: rawXp,
    levelUps,
    drops,
    cookHealApplied,
    doctorCuredDots,
    shipReport,
    captureReport,
    marinePromotion
  };
  battle.finalized = true;
  battle.finalizeResult = result;
  return result;
}

function resolveShipDefenseAfterBattle(run, battle, rng) {
  const ship = ensureShipState(run);
  if (!ship) return null;

  const islandIdx = Number(battle.islandIndex ?? run.islandIndex ?? 0);
  const hasBench = (run.bench || []).length > 0;
  let baseDmg = 0;

  if ((ship.tier || 0) === 0 && !hasBench) {
    baseDmg = battle.tier === 'boss' ? 18 : battle.tier === 'elite' ? 11 : 5;
  } else {
    baseDmg = battle.tier === 'boss'
      ? Math.round((18 + islandIdx * 1.5) * 1.85)
      : battle.tier === 'elite'
        ? Math.round((12 + islandIdx * 1.1) * 1.75)
        : Math.round((6 + islandIdx * 0.65) * 1.70);
  }
  if (run.mode === 'mayhem') {
    baseDmg = Math.round(baseDmg * 1.25);
  }

  const def = computeShipDefense(run);
  const attacksCount = Math.max(1, (battle.enemies || []).length || (battle.tier === 'boss' ? 4 : battle.tier === 'elite' ? 3 : 2));
  const hullDamage = Math.max(1, Math.round(baseDmg * (1 - (def.mitigationPct || 0))));
  ship.hp = Math.max(0, (ship.hp || 0) - hullDamage);

  let shipBroken = false;
  const losses = [];

  if (ship.hp <= 0) {
    shipBroken = true;
    ship.hp = Math.max(1, Math.round((ship.maxHp || 70) * 0.45));

    // 1) Perda de Berries
    if ((run.berries || 0) > 0) {
      const lostBerries = Math.min(run.berries, Math.max(25, Math.round(run.berries * 0.22)));
      run.berries = Math.max(0, run.berries - lostBerries);
      if (lostBerries > 0) {
        losses.push({ kind: 'berries', amount: lostBerries, text: `-${lostBerries} Berries perdidos no mar` });
      }
    }

    // 2) Perda de item da bolsa (consumivel ou equipamento sobressalente)
    const consKeys = Object.keys(run.bag?.consumables || {}).filter((k) => (run.bag.consumables[k] || 0) > 0);
    const equipList = Array.isArray(run.bag?.equips) ? run.bag.equips : [];
    if (consKeys.length > 0 && (equipList.length === 0 || rng() < 0.65)) {
      const key = consKeys[Math.floor(rng() * consKeys.length)];
      run.bag.consumables[key] -= 1;
      if (run.bag.consumables[key] <= 0) delete run.bag.consumables[key];
      const name = CONSUMABLES[key]?.name || key;
      losses.push({ kind: 'item', id: key, text: `Item perdido: ${name}` });
    } else if (equipList.length > 0) {
      const eqIdx = Math.floor(rng() * equipList.length);
      const [eqId] = equipList.splice(eqIdx, 1);
      const name = EQUIPMENTS[eqId]?.name || eqId;
      losses.push({ kind: 'item', id: eqId, text: `Equipamento perdido: ${name}` });
    }

    // 3) Risco de baixa de companheiro no navio (apenas reservas, nunca o capitao/titulares)
    const benchCandidates = (run.bench || []).filter((m) => m.charId !== run.starterId);
    const crewDeathRoll = battle.tier === 'boss' || battle.tier === 'elite' || rng() < 0.35;
    if (benchCandidates.length > 0 && crewDeathRoll) {
      const victim = benchCandidates[Math.floor(rng() * benchCandidates.length)];
      const victimIdx = run.bench.findIndex((m) => m.uid === victim.uid);
      if (victimIdx !== -1) {
        run.bench.splice(victimIdx, 1);
        autoAssignShipStations(run);
        const tpl = CREW_POOL[victim.charId];
        const vName = tpl?.shortName || tpl?.name || victim.charId;
        losses.push({ kind: 'crew', uid: victim.uid, name: vName, text: `Companheiro perdido no naufrágio: ${vName}` });
      }
    }
  }

  const report = {
    attacksCount,
    hullDamage,
    baseDamage: baseDmg,
    mitigationPct: def.mitigationPct || 0,
    defenderCount: def.defenderCount || 0,
    hullHp: ship.hp,
    hullMaxHp: ship.maxHp,
    shipBroken,
    losses
  };
  ship.lastAttackReport = {
    attacksCount,
    hullDamage,
    hullHp: ship.hp,
    hullMaxHp: ship.maxHp,
    mitigationPct: def.mitigationPct || 0,
    shipBroken
  };
  return report;
}
