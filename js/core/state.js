import { CREW_POOL, ENEMY_POOL, STARTER_IDS } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { generateIslandMap } from './map_gen.js';

export const SAVE_KEY = 'glr_save_v1';
export const SAVE_VERSION = 1;

let uidCounter = 1;

function nextUid(prefix) {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 10000).toString(36)}`;
}

function getTemplate(charId) {
  return CREW_POOL[charId] || ENEMY_POOL[charId] || null;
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
 * Calcula as sinergias ativas da tripulacao titular (ate 4 piratas).
 * Retorna um Array de sinergias ativas com propriedades booleanas e `.summary` anexados.
 * @param {Array} activeCrew Lista de tripulantes titulares
 */
export function computeCrewSynergies(activeCrew = []) {
  const members = Array.isArray(activeCrew) ? activeCrew.filter(Boolean) : [];
  let hasCook = false;
  let hasNavigator = false;
  let hasDoctor = false;
  let hasSniper = false;
  let swordsmanCount = 0;
  let strawHatCount = 0;

  for (const member of members) {
    const tpl = getTemplate(member.charId);
    if (!tpl) continue;
    if (tpl.role === 'Cozinheiro') hasCook = true;
    if (tpl.role === 'Navegador') hasNavigator = true;
    if (tpl.role === 'Medico') hasDoctor = true;
    if (tpl.role === 'Atirador') hasSniper = true;
    if (tpl.role === 'Espadachim') swordsmanCount += 1;
    if (tpl.isStrawHat) strawHatCount += 1;
  }

  const summary = {
    cook: hasCook,
    navigator: hasNavigator,
    doctor: hasDoctor,
    sniper: hasSniper,
    swordsmen: swordsmanCount >= 2,
    strawhats: strawHatCount >= 2
  };

  const activeList = [];
  if (summary.cook) {
    activeList.push({
      id: 'cook',
      name: 'Cozinheiro de Bordo',
      description: 'Restaura +8% de HP da equipe ao fim de cada batalha.',
      active: true
    });
  }
  if (summary.navigator) {
    activeList.push({
      id: 'navigator',
      name: 'Olhar de Navegadora',
      description: 'Concede +20% Berries ganhos em vitorias.',
      active: true
    });
  }
  if (summary.doctor) {
    activeList.push({
      id: 'doctor',
      name: 'Medico do Bando',
      description: 'Itens e tecnicas de cura recuperam +30% a mais de HP.',
      active: true
    });
  }
  if (summary.sniper) {
    activeList.push({
      id: 'sniper',
      name: 'Cobertura de Atirador',
      description: 'Disparo inicial gratuito em um inimigo no comeco da batalha.',
      active: true
    });
  }
  if (summary.swordsmen) {
    activeList.push({
      id: 'swordsmen',
      name: 'Dupla de Espadachins',
      description: 'Espadachins ativos recebem +10% ATQ e +8% chance critica.',
      active: true
    });
  }
  if (summary.strawhats) {
    activeList.push({
      id: 'strawhats',
      name: 'Lacos do Chapeu de Palha',
      description: 'Concede +8% em todos os atributos base da tripulacao ativa.',
      active: true
    });
  }

  activeList.summary = summary;
  activeList.cook = summary.cook;
  activeList.navigator = summary.navigator;
  activeList.doctor = summary.doctor;
  activeList.sniper = summary.sniper;
  activeList.swordsmen = summary.swordsmen;
  activeList.strawhats = summary.strawhats;
  return activeList;
}

/**
 * Calcula atributos efetivos de um tripulante somando nivel, Akuma no Mi, equipamento e sinergias.
 * @param {object} member Instancia do tripulante
 * @param {Array|object|null} context Opcional: array `activeCrew` ou `{ strawHatActive, swordsmenActive, synergies }`
 */
export function computeCharacterStats(member, context = null) {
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
      seastoneAttack: false,
      berryBonus: 0,
      skillPowerBonus: 0,
      splashPct: 0,
      dmgKind: 'impact',
      fruit: null,
      item: null
    };
  }

  let strawHatActive = false;
  let swordsmenActive = false;
  if (Array.isArray(context)) {
    const syn = computeCrewSynergies(context);
    strawHatActive = syn.strawhats;
    swordsmenActive = syn.swordsmen;
  } else if (context && typeof context === 'object') {
    const syn = context.synergies || context;
    strawHatActive = Boolean(syn.strawHatActive || syn.strawhats);
    swordsmenActive = Boolean(syn.swordsmenActive || syn.swordsmen);
  }

  const level = Math.max(1, Number(member.level || 1));
  const fruit = member.fruitId ? FRUITS[member.fruitId] || null : null;
  const item = member.equipId ? EQUIPMENTS[member.equipId] || null : null;
  const fp = fruit?.passive || {};
  const is = item?.stats || {};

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

  // Bonus planos de equipamento
  hp += is.hpFlat || 0;
  atk += is.atkFlat || 0;
  def += is.defFlat || 0;
  spd += is.spdFlat || 0;
  wil += is.wilFlat || 0;

  // Sinergias
  if (strawHatActive) {
    hp *= 1.08;
    atk *= 1.08;
    def *= 1.08;
    spd *= 1.08;
    wil *= 1.08;
  }
  if (swordsmenActive && tpl.role === 'Espadachim') {
    atk *= 1.10;
  }

  const maxHp = Math.max(1, Math.round(hp));
  const finalAtk = Math.max(1, Math.round(atk));
  const finalDef = Math.max(1, Math.round(def));
  const finalSpd = Math.max(1, Math.round(spd));
  const finalWil = Math.max(1, Math.round(wil));

  const critChance = clamp(
    0.06 + finalWil * 0.002 + (fp.critBonus || 0) + (is.critBonus || 0) + (swordsmenActive && tpl.role === 'Espadachim' ? 0.08 : 0),
    0,
    0.75
  );
  const evasion = clamp(
    0.03 + Math.max(0, (finalSpd - 10) * 0.0025) + (fp.evasion || 0) + (is.evasionBonus || 0),
    0,
    0.60
  );

  return {
    maxHp,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    wil: finalWil,
    critChance,
    evasion,
    hasHaki: Boolean(is.hasHaki || tpl.hasHaki),
    seastoneAttack: Boolean(is.seastoneAttack),
    berryBonus: Number(is.berriesBonusPct || 0),
    skillPowerBonus: Number(is.skillPowerBonus || 0),
    splashPct: Number(fp.splashPct || 0) + Number(is.splashPct || 0),
    dmgKind: fp.dmgKindOverride || tpl.basicMove?.dmgKind || 'impact',
    fruit,
    item
  };
}

function syncMemberMaxHp(member, activeCrew = null, scaleHp = true) {
  const prevMax = Math.max(1, member.maxHp || 1);
  const stats = computeCharacterStats(member, activeCrew);
  member.maxHp = stats.maxHp;
  if (member.hp <= 0) {
    member.hp = 0;
  } else if (scaleHp) {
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
    starterId: validStarter,
    islandIndex: 0,
    map,
    currentNodeId: map.currentNodeId,
    crew: [starter],
    bench: [],
    berries: 180,
    bounty: 1000000,
    bag: {
      fruits: [],
      equips: [],
      consumables: { carne_osso: 2 }
    },
    seenEventIds: [],
    stats: {
      battlesWon: 0,
      bossesDefeated: 0,
      totalDamage: 0
    },
    status: 'playing'
  };
  return run;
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
  const stats = syncMemberMaxHp(found.member, found.zone === 'crew' ? run.crew : null, true);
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
      syncMemberMaxHp(found.member, found.zone === 'crew' ? run.crew : null, true);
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
  const stats = syncMemberMaxHp(found.member, found.zone === 'crew' ? run.crew : null, true);
  return { ok: true, member: found.member, previousEquipId, stats };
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
  if (run.crew.length >= 4) {
    return { ok: false, reason: 'A equipe titular ja tem 4 tripulantes. Troque com alguem.' };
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
  if (run.crew.length < 4) {
    run.crew.push(member);
    return { ok: true, member, slot: 'crew' };
  }
  run.bench.push(member);
  return { ok: true, member, slot: 'bench' };
}

export function getRecruitCandidates(run, count = 3, rng = Math.random) {
  const maxIsland = (run?.islandIndex || 0) + 1;
  const ownedIds = new Set([...(run?.crew || []), ...(run?.bench || [])].map((m) => m.charId));

  const eligible = Object.values(CREW_POOL).filter(
    (char) => (char.minIsland || 1) <= maxIsland && !ownedIds.has(char.id)
  );

  // Embaralha com Fisher-Yates usando o rng fornecido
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

  const synergies = computeCrewSynergies(run.crew);
  const healMult = synergies.doctor ? 1.30 : 1.0;
  const effect = item.effect || {};
  const healed = [];

  if (effect.target === 'party') {
    const everyone = [...(run.crew || []), ...(run.bench || [])];
    for (const member of everyone) {
      const stats = computeCharacterStats(member, run.crew);
      member.maxHp = stats.maxHp;
      if (member.hp < member.maxHp) {
        const prevHp = member.hp;
        const amount = Math.max(1, Math.round(member.maxHp * (effect.healPct || 0.35) * healMult));
        member.hp = Math.min(member.maxHp, member.hp + amount);
        healed.push({ uid: member.uid, amount: member.hp - prevHp });
      }
    }
    if (healed.length === 0) {
      return { ok: false, reason: 'Toda a tripulacao ja esta com o HP cheio.' };
    }
  } else {
    const found = targetUid
      ? findMemberEntry(run, targetUid)
      : findMemberEntry(run, run.crew[0]?.uid);
    if (!found) {
      return { ok: false, reason: 'Alvo invalido para cura.' };
    }
    const member = found.member;
    const stats = computeCharacterStats(member, found.zone === 'crew' ? run.crew : null);
    member.maxHp = stats.maxHp;
    if (member.hp >= member.maxHp) {
      return { ok: false, reason: 'Este tripulante ja esta com o HP cheio.' };
    }
    const prevHp = member.hp;
    const amount = Math.max(1, Math.round(member.maxHp * (effect.healPct || 0.5) * healMult));
    member.hp = Math.min(member.maxHp, member.hp + amount);
    healed.push({ uid: member.uid, amount: member.hp - prevHp });
  }

  run.bag.consumables[itemId] = stock - 1;
  if (run.bag.consumables[itemId] <= 0) {
    delete run.bag.consumables[itemId];
  }
  return { ok: true, healed, doctorBonus: synergies.doctor };
}

export function grantXpToCrew(run, totalXp) {
  const events = [];
  const baseXp = Math.max(0, Math.round(totalXp || 0));
  if (baseXp <= 0) return events;

  const applyToMember = (member, xpAmount, isActive) => {
    if (xpAmount <= 0) return;
    const tpl = CREW_POOL[member.charId];
    const oldLevel = member.level;
    const oldMaxHp = member.maxHp;
    member.xp += xpAmount;

    while (member.xp >= xpToNext(member.level)) {
      member.xp -= xpToNext(member.level);
      member.level += 1;
    }

    if (member.level > oldLevel) {
      const stats = computeCharacterStats(member, isActive ? run.crew : null);
      member.maxHp = stats.maxHp;
      const hpDiff = Math.max(0, member.maxHp - oldMaxHp);
      if (member.hp > 0) {
        member.hp = Math.min(member.maxHp, member.hp + hpDiff + Math.round(member.maxHp * 0.1));
      }
    }

    events.push({
      uid: member.uid,
      charId: member.charId,
      name: tpl ? tpl.shortName : member.charId,
      oldLevel,
      newLevel: member.level,
      xpGained: xpAmount
    });
  };

  for (const member of run.crew || []) {
    applyToMember(member, baseXp, true);
  }
  const benchXp = Math.round(baseXp * 0.5);
  for (const member of run.bench || []) {
    applyToMember(member, benchXp, false);
  }

  return events;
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

  const synergies = computeCrewSynergies(run.crew);
  const healPct = synergies.cook ? 0.75 : 0.50;
  for (const member of [...(run.crew || []), ...(run.bench || [])]) {
    const stats = computeCharacterStats(member, run.crew);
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
