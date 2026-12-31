import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CREW_POOL, ENEMY_POOL, STARTER_IDS, STORY_CREW_IDS, MAYHEM_CREW_IDS } from '../js/data/characters.js';
import { FRUITS, FRUIT_LIST } from '../js/data/fruits.js';
import { EQUIPMENTS, EQUIPMENT_LIST, CONSUMABLES, CONSUMABLE_LIST } from '../js/data/items.js';
import { ISLANDS, ISLAND_LIST } from '../js/data/islands.js';
import { EVENTS } from '../js/data/events.js';
import { SHIP_TIERS, SHIP_STATIONS, FIGUREHEADS } from '../js/data/ships.js';
import { PIXEL_MAPS, PIXEL_ARENAS, WORLD_CHARTS, MARINE_SHIP_SPRITES } from '../js/data/assets.js';
import { PROTAGONIST_CLASS_LIST, PROTAGONIST_CLASSES } from '../js/data/classes.js';
import {
  FACTIONS,
  MARINE_RANKS,
  MAX_MARINE_SHICHIBUKAI,
  countMarineShichibukai,
  isEnemyMarineOrWG,
  computeMarineCaptureRewards,
  applyMarineRenown,
  getMarineRankForRenown
} from '../js/data/factions.js';
import {
  WORLD_NODES,
  WORLD_SEAS,
  getAvailableWorldIslandIds,
  getMarineSanitizedIsland,
  getIslandRevisitCount,
  getRevisitDifficultyProfile
} from '../js/data/world_graph.js';
import {
  CUSTOMIZER_SHEETS,
  DEFAULT_PROTAGONIST_APPEARANCE,
  getWeaponIdForClass,
  computeProtagonistWardrobeStats
} from '../js/data/customizer_catalog.js';
import {
  BOUNTY_RANK_KEY,
  MAX_ACTIVE_CREW,
  FRONT_LINE_SIZE,
  BACK_LINE_SIZE,
  getBacklineCapability,
  createNewRun,
  createCrewMember,
  computeCrewSynergies,
  computeCharacterStats,
  isEquipAffinityMatch,
  getEquipCategory,
  getEquipCompatibility,
  getEquipUpgradeLevel,
  canUnlockConquerorHaki,
  getShipSpec,
  getShipCapacity,
  getTotalCrewCount,
  autoAssignShipStations,
  assignBenchToStation,
  getShipStationBonuses,
  ensureShipState,
  computeShipDefense,
  getShipRepairCost,
  repairShipHull,
  upgradeShip,
  customizeShip,
  getShipFleetCapacity,
  recruitFleetUnit,
  upgradeFleetUnit,
  dismissFleetUnit,
  getFleetHordeCount,
  getFleetHordeLabel,
  upgradeFleetHorde,
  rollRogueBuffChoices,
  grantRogueBuff,
  resetRogueBuffs,
  computeRogueBuffBonuses,
  replaceCrewMember,
  rollMayhemStarters,
  getMemberActiveSpecial,
  getMemberUpgradeableSkills,
  getNextMoveUpgrade,
  upgradeMemberMove,
  allocateHeroStatPoint,
  resetHeroStatPoints,
  getHakiCost,
  learnHaki,
  canEatFruit,
  eatDevilFruit,
  equipItemToMember,
  swapCrewMember,
  recruitCharacter,
  getRecruitCandidates,
  markRecruitCandidatesSeen,
  useConsumableOutOfBattle,
  grantXpToCrew,
  awardIslandBounties,
  awardIslandClearReward,
  awardIslandXpBonus,
  getOwnedFruitIds,
  addFruitToBagUnique,
  getSellPrice,
  sellBagItem,
  loadBountyRank,
  recordRunToBountyRank,
  loadImuRank,
  recordRunToImuRank,
  advanceToNextIsland,
  travelToWorldIsland,
  markWorldIslandConquered,
  buyWardrobeItem,
  updateProtagonistAppearance,
  saveChronicleRun,
  loadChronicleRun,
  clearChronicleRun,
  clearCustomHeroTemplate
} from '../js/core/state.js';
import { generateIslandMap, getAccessibleNodeIds } from '../js/core/map_gen.js';
import {
  createBattleState,
  createImuRaidBattleState,
  stepBattle,
  runAutoBattle,
  finalizeBattleToRun,
  getHeroAvailableActions,
  previewActionTargets
} from '../js/sim/battle_engine.js';
import {
  itemIconHtml,
  roleIconHtml,
  mapSpriteSvg,
  eventSceneHtml,
  ensureShopStock,
  figureheadSvg,
  shipPreviewSvg,
  synergyIconSvg
} from '../js/ui/helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function makeRng(seed) {
  let t = seed >>> 0;
  return function rng() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    }
  };
}

function withMockLocalStorage(fn) {
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const mock = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true
  });
  try {
    return fn(mock);
  } finally {
    if (prevDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', prevDescriptor);
    } else {
      delete globalThis.localStorage;
    }
  }
}

function testDataIntegrity() {
  console.log('1. Validando integridade de dados, V2 schemas e referencias...');

  for (const [key, relPath] of Object.entries(PIXEL_MAPS)) {
    const abs = path.join(ROOT_DIR, relPath);
    assert.ok(fs.existsSync(abs), `Asset ausente para PIXEL_MAPS.${key}: ${relPath}`);
  }
  for (const [key, relPath] of Object.entries(PIXEL_ARENAS)) {
    const abs = path.join(ROOT_DIR, relPath);
    assert.ok(fs.existsSync(abs), `Asset ausente para PIXEL_ARENAS.${key}: ${relPath}`);
  }
  for (const isl of ISLAND_LIST) {
    assert.ok(isl.arenaBg && fs.existsSync(path.join(ROOT_DIR, isl.arenaBg)), `arenaBg ausente para ilha ${isl.id}`);
  }
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('style.css'), 'index.html deve referenciar style.css');
  assert.ok(indexHtml.includes('js/main.js'), 'index.html deve referenciar js/main.js');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'style.css')), 'style.css ausente');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'js', 'main.js')), 'js/main.js ausente');

  // STARTER_IDS e CREW_POOL (26 historia + 50 mayhem = 76 personagens)
  assert.deepEqual(STARTER_IDS, ['luffy', 'zoro', 'sanji']);
  assert.equal(STORY_CREW_IDS.length, 26, 'STORY_CREW_IDS deve conter exatamente 26 personagens');
  assert.equal(MAYHEM_CREW_IDS.length, 50, 'MAYHEM_CREW_IDS deve conter exatamente 50 personagens');
  assert.equal(Object.keys(CREW_POOL).length, 76, 'CREW_POOL deve conter 76 personagens');
  assert.equal(SHIP_TIERS.length, 9, 'SHIP_TIERS deve conter 9 tiers (Canoa -> Grande Frota do Rei)');
  assert.equal(Object.keys(SHIP_STATIONS).length, 6, 'SHIP_STATIONS deve conter 6 estacoes');
  assert.equal(Object.keys(FIGUREHEADS).length, 8, 'FIGUREHEADS deve conter 8 carrancas');
  for (const sid of STARTER_IDS) {
    assert.ok(CREW_POOL[sid], `Starter ausente em CREW_POOL: ${sid}`);
  }
  for (const [id, char] of Object.entries(CREW_POOL)) {
    assert.equal(char.id, id, `CREW_POOL id divergente: ${id}`);
    assert.ok(char.name && char.shortName, `Nome ausente em CREW_POOL.${id}`);
    assert.ok(char.baseStats && char.growth, `Stats/growth ausentes em CREW_POOL.${id}`);
    assert.ok(char.basicMove && char.specialMove, `Golpes ausentes em CREW_POOL.${id}`);
    const hasCrewThumb = char.images?.thumb?.startsWith('data:image/svg+xml') || /^https?:\/\//i.test(char.images?.thumb || '') || (char.images?.thumb && fs.existsSync(path.join(ROOT_DIR, char.images.thumb)));
    const hasCrewFull = char.images?.full?.startsWith('data:image/svg+xml') || /^https?:\/\//i.test(char.images?.full || '') || (char.images?.full && fs.existsSync(path.join(ROOT_DIR, char.images.full)));
    assert.ok(hasCrewThumb && hasCrewFull, `Sprite ausente em CREW_POOL.${id}`);
    assert.ok(typeof char.boardPassive === 'string' && char.boardPassive.trim().length > 0, `boardPassive ausente em CREW_POOL.${id}`);
    assert.ok(Array.isArray(char.moveTree) && char.moveTree.length === 5, `moveTree deve ter 5 tiers em CREW_POOL.${id}`);
    char.moveTree.forEach((mv, idx) => {
      assert.equal(mv.tier, idx, `moveTree[${idx}].tier invalido em CREW_POOL.${id}`);
      assert.ok(mv.name && mv.dmgKind && typeof mv.power === 'number' && mv.target, `moveTree[${idx}] incompleto em CREW_POOL.${id}`);
    });
    if (char.nativeFruitId) {
      assert.ok(FRUITS[char.nativeFruitId], `nativeFruitId invalida em CREW_POOL.${id}: ${char.nativeFruitId}`);
    }
  }

  // ENEMY_POOL
  for (const [id, enemy] of Object.entries(ENEMY_POOL)) {
    assert.equal(enemy.id, id, `ENEMY_POOL id divergente: ${id}`);
    assert.ok(enemy.name && enemy.shortName, `Nome ausente em ENEMY_POOL.${id}`);
    assert.ok(enemy.baseStats && enemy.growth, `Stats/growth ausentes em ENEMY_POOL.${id}`);
    assert.ok(enemy.basicMove && enemy.specialMove, `Golpes ausentes em ENEMY_POOL.${id}`);
    const hasEnemyThumb = enemy.images?.thumb?.startsWith('data:image/svg+xml') || /^https?:\/\//i.test(enemy.images?.thumb || '') || (enemy.images?.thumb && fs.existsSync(path.join(ROOT_DIR, enemy.images.thumb)));
    const hasEnemyFull = enemy.images?.full?.startsWith('data:image/svg+xml') || /^https?:\/\//i.test(enemy.images?.full || '') || (enemy.images?.full && fs.existsSync(path.join(ROOT_DIR, enemy.images.full)));
    assert.ok(hasEnemyThumb && hasEnemyFull, `Sprite ausente em ENEMY_POOL.${id}`);
    if (enemy.nativeFruitId) {
      assert.ok(FRUITS[enemy.nativeFruitId], `nativeFruitId invalida em ENEMY_POOL.${id}: ${enemy.nativeFruitId}`);
    }
  }

  // FRUITS, EQUIPMENTS (18 itens V2), CONSUMABLES
  assert.ok(FRUIT_LIST.length >= 12, 'Esperado pelo menos 12 Akuma no Mi');
  for (const [id, fruit] of Object.entries(FRUITS)) {
    assert.equal(fruit.id, id);
    assert.ok(fruit.passive && fruit.specialMove && fruit.fruitMove, `Dados incompletos em FRUITS.${id}`);
    assert.ok(fruit.fruitMove.name && fruit.fruitMove.power > 0 && fruit.fruitMove.power < 1.0, `fruitMove invalido em FRUITS.${id}`);
  }
  assert.equal(Object.keys(EQUIPMENTS).length, 17, 'EQUIPMENTS deve conter exatamente 17 equipamentos');
  assert.equal(EQUIPMENTS.manual_haki, undefined, 'Haki do Armamento nao pode ser equipamento');
  assert.ok(CONSUMABLES.manual_armamento?.effect?.learnHaki === 'armament', 'manual_armamento deve ser consumivel');
  for (const [id, eq] of Object.entries(EQUIPMENTS)) {
    assert.equal(eq.id, id);
    assert.ok(eq.stats && eq.price > 0, `Dados invalidos em EQUIPMENTS.${id}`);
    assert.ok(eq.equipCategory === 'weapon' || eq.equipCategory === 'armor', `equipCategory invalido em EQUIPMENTS.${id}`);
    assert.ok(typeof eq.iconKind === 'string' && eq.iconKind.trim().length > 0, `iconKind ausente em EQUIPMENTS.${id}`);
    assert.ok(Array.isArray(eq.preferredRoles), `preferredRoles deve ser array em EQUIPMENTS.${id}`);
    assert.ok(eq.classBonus !== null && typeof eq.classBonus === 'object' && !Array.isArray(eq.classBonus), `classBonus deve ser objeto em EQUIPMENTS.${id}`);
    assert.ok(typeof eq.classBonusText === 'string', `classBonusText deve ser string em EQUIPMENTS.${id}`);
    if (eq.preferredRoles.length > 0) {
      assert.ok(eq.classBonusText.trim().length > 0, `classBonusText nao pode ser vazio quando ha preferredRoles em EQUIPMENTS.${id}`);
      assert.ok(Object.keys(eq.classBonus).length > 0, `classBonus nao pode ser vazio quando ha preferredRoles em EQUIPMENTS.${id}`);
    }
  }
  for (const [id, cons] of Object.entries(CONSUMABLES)) {
    assert.equal(cons.id, id);
    assert.ok(cons.effect && cons.price > 0, `Dados invalidos em CONSUMABLES.${id}`);
    assert.ok(typeof cons.iconKind === 'string' && cons.iconKind.trim().length > 0, `iconKind ausente em CONSUMABLES.${id}`);
  }

  // ISLANDS
  assert.equal(ISLAND_LIST.length, 26, 'Deve haver 26 ilhas (Shells Town ate Egghead)');
  for (const [id, island] of Object.entries(ISLANDS)) {
    assert.equal(island.id, id);
    assert.ok(ENEMY_POOL[island.bossId], `bossId invalido em ISLANDS.${id}: ${island.bossId}`);
    assert.ok(Array.isArray(island.commonEncounters) && island.commonEncounters.length > 0);
    for (const enc of island.commonEncounters) {
      for (const eid of enc) {
        assert.ok(ENEMY_POOL[eid], `commonEncounter invalido em ${id}: ${eid}`);
      }
    }
    assert.ok(Array.isArray(island.eliteEncounters) && island.eliteEncounters.length > 0);
    for (const enc of island.eliteEncounters) {
      for (const eid of enc) {
        assert.ok(ENEMY_POOL[eid], `eliteEncounter invalido em ${id}: ${eid}`);
      }
    }
    assert.ok(Array.isArray(island.bossEncounter) && island.bossEncounter.includes(island.bossId));
    for (const eid of island.bossEncounter) {
      assert.ok(ENEMY_POOL[eid], `bossEncounter invalido em ${id}: ${eid}`);
    }
    assert.ok(Array.isArray(island.recruitPoolIds) && island.recruitPoolIds.length > 0);
    for (const cid of island.recruitPoolIds) {
      assert.ok(CREW_POOL[cid], `recruitPoolIds invalido em ${id}: ${cid}`);
    }
  }

  // EVENTS
  assert.ok(EVENTS.length >= 10, 'Esperado pelo menos 10 eventos');
  for (const ev of EVENTS) {
    assert.ok(ev.id && ev.title && Array.isArray(ev.options) && ev.options.length > 0);
    for (const opt of ev.options) {
      const eff = opt.effects || {};
      if (eff.itemId) {
        assert.ok(EQUIPMENTS[eff.itemId] || CONSUMABLES[eff.itemId], `itemId invalido no evento ${ev.id}: ${eff.itemId}`);
      }
      if (eff.fruitId) {
        assert.ok(FRUITS[eff.fruitId], `fruitId invalida no evento ${ev.id}: ${eff.fruitId}`);
      }
      if (eff.battleEnemyIds) {
        for (const eid of eff.battleEnemyIds) {
          assert.ok(ENEMY_POOL[eid], `battleEnemyIds invalido no evento ${ev.id}: ${eid}`);
        }
      }
    }
  }

  console.log(`   OK: ${STORY_CREW_IDS.length} personagens (boardPassive + 5 tiers), 17 equipamentos, consumiveis, 15 frutas (fruitMove) e referencias validados.`);
}

function testOneFruitRule() {
  console.log('2. Testando regra irreversivel de 1 Akuma no Mi...');

  const runLuffy = createNewRun('luffy', makeRng(101));
  runLuffy.bag.fruits.push('bara_bara', 'mera_mera');
  const luffy = runLuffy.crew[0];
  assert.equal(canEatFruit(luffy).ok, false, 'Luffy nao pode comer segunda fruta');
  assert.equal(eatDevilFruit(runLuffy, luffy.uid, 'bara_bara').ok, false, 'eatDevilFruit deve falhar no Luffy');
  assert.equal(luffy.fruitId, 'gomu_gomu', 'Luffy deve manter gomu_gomu');

  const chopperRec = recruitCharacter(runLuffy, 'chopper', 2);
  assert.equal(chopperRec.ok, true);
  assert.equal(canEatFruit(chopperRec.member).ok, false, 'Chopper nao pode comer segunda fruta');
  assert.equal(eatDevilFruit(runLuffy, chopperRec.member.uid, 'mera_mera').ok, false);
  assert.equal(chopperRec.member.fruitId, 'hito_hito');

  const runZoro = createNewRun('zoro', makeRng(202));
  runZoro.bag.fruits.push('supa_supa', 'kilo_kilo');
  const zoro = runZoro.crew[0];
  assert.equal(zoro.fruitId, null);
  assert.equal(canEatFruit(zoro).ok, true, 'Zoro sem fruta deve poder comer 1 fruta');

  const firstEat = eatDevilFruit(runZoro, zoro.uid, 'supa_supa');
  assert.equal(firstEat.ok, true, 'Primeira fruta no Zoro deve ter sucesso');
  assert.equal(zoro.fruitId, 'supa_supa');
  assert.equal(runZoro.bag.fruits.length, 1, 'Fruta consumida deve sair da bolsa');

  assert.equal(canEatFruit(zoro).ok, false, 'Apos comer 1 fruta, canEatFruit deve retornar false');
  const secondEat = eatDevilFruit(runZoro, zoro.uid, 'kilo_kilo');
  assert.equal(secondEat.ok, false, 'Segunda fruta no Zoro deve retornar { ok: false }');
  assert.equal(zoro.fruitId, 'supa_supa', 'Fruta original deve permanecer irreversivel');

  console.log('   OK: Regra de 1 Akuma no Mi irreversivel validada.');
}

function testZeroClonesAndSynergies() {
  console.log('3. Testando Zero Clones e Sinergias...');
  const run = createNewRun('luffy', makeRng(303));
  run.berries = 2500;
  upgradeShip(run); // tier 1 (5 vagas)
  assert.equal(recruitCharacter(run, 'luffy', 1).ok, false, 'Nao pode recrutar capitao duplicado');

  assert.equal(recruitCharacter(run, 'zoro', 1).ok, true);
  assert.equal(recruitCharacter(run, 'nami', 1).ok, true);
  assert.equal(recruitCharacter(run, 'sanji', 1).ok, true);
  assert.equal(recruitCharacter(run, 'usopp', 1).ok, true);
  assert.equal(run.crew.length, MAX_ACTIVE_CREW);

  upgradeShip(run); // tier 2 (7 vagas)
  const johnnyRes = recruitCharacter(run, 'johnny', 1);
  assert.equal(johnnyRes.ok, true);
  assert.equal(johnnyRes.slot, 'bench');
  assert.equal(recruitCharacter(run, 'johnny', 1).ok, false, 'Nao pode recrutar duplicata que esta no bench');
  assert.equal(recruitCharacter(run, 'zoro', 1).ok, false, 'Nao pode recrutar duplicata que esta na crew');

  run.islandIndex = 2;
  const owned = new Set([...run.crew, ...run.bench].map((m) => m.charId));
  for (let i = 0; i < 20; i += 1) {
    const candidates = getRecruitCandidates(run, 5, makeRng(400 + i));
    for (const cand of candidates) {
      assert.ok(!owned.has(cand.id), `getRecruitCandidates retornou clone: ${cand.id}`);
    }
  }

  const syn = computeCrewSynergies(run.crew, run.bench);
  assert.equal(syn.cook, true);
  assert.equal(syn.navigator, true);
  assert.equal(syn.strawhats, true);
  assert.equal(syn.swordsmen, true);

  const swordsRun = createNewRun('zoro', makeRng(304));
  swordsRun.berries = 1000;
  upgradeShip(swordsRun); // tier 1 (5 vagas)
  recruitCharacter(swordsRun, 'yosaku', 1);
  recruitCharacter(swordsRun, 'usopp', 1);
  recruitCharacter(swordsRun, 'chopper', 1);
  const syn2 = computeCrewSynergies(swordsRun.crew, swordsRun.bench);
  assert.equal(syn2.swordsmen, true);
  assert.equal(syn2.sniper, true);
  assert.equal(syn2.doctor, true);

  console.log('   OK: Zero clones e sinergias validados.');
}

function testCanonicalCombatRules() {
  console.log('4. Testando regras canonicas de combate (Bara Bara, Logia/Haki, Kairoseki)...');

  const runBaraA = createNewRun('zoro', makeRng(501));
  const runBaraB = createNewRun('zoro', makeRng(501));

  const bNoBara = createBattleState(runBaraA, [{ id: 'marine_sword', level: 1, fruitId: null }], { rng: () => 0.99 });
  const bWithBara = createBattleState(runBaraB, [{ id: 'marine_sword', level: 1, fruitId: 'bara_bara' }], { rng: () => 0.99 });
  bNoBara.turnQueue = [bNoBara.allies[0].uid, bNoBara.enemies[0].uid];
  bWithBara.turnQueue = [bWithBara.allies[0].uid, bWithBara.enemies[0].uid];
  const stepNoBara = stepBattle(bNoBara);
  const stepWithBara = stepBattle(bWithBara);

  const dmgNormal = stepNoBara.hits[0].damage;
  const dmgBara = stepWithBara.hits[0].damage;
  assert.ok(dmgBara < dmgNormal * 0.4, `Bara Bara deveria reduzir dano slash em ~75% (normal=${dmgNormal}, bara=${dmgBara})`);
  assert.ok(stepWithBara.hits[0].tags.includes('IMUNE BARA BARA!'), 'Tag IMUNE BARA BARA! esperada no acerto cortante');

  const runLogia1 = createNewRun('zoro', makeRng(502));
  const battleLogiaNormal = createBattleState(runLogia1, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaNormal.turnQueue = [battleLogiaNormal.allies[0].uid];
  const hitLogiaNormal = stepBattle(battleLogiaNormal).hits[0];
  assert.equal(hitLogiaNormal.logiaImmune, true, 'Ataque sem Haki deve ativar intangibilidade Logia com rng=0.10');
  assert.equal(hitLogiaNormal.damage, 0, 'Intangibilidade Logia deve zerar o dano');
  assert.ok(hitLogiaNormal.tags.includes('INTANGIVEL LOGIA'));

  const runLogiaHaki = createNewRun('zoro', makeRng(503));
  runLogiaHaki.bag.consumables.manual_armamento = 1;
  const learnLogiaHaki = useConsumableOutOfBattle(runLogiaHaki, 'manual_armamento', runLogiaHaki.crew[0].uid);
  assert.equal(learnLogiaHaki.ok, true, 'Manual de Armamento consumivel deve despertar Haki');
  const battleLogiaHaki = createBattleState(runLogiaHaki, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaHaki.turnQueue = [battleLogiaHaki.allies[0].uid];
  const hitLogiaHaki = stepBattle(battleLogiaHaki).hits[0];
  assert.equal(hitLogiaHaki.logiaImmune, false, 'Manual de Armamento deve perfurar intangibilidade Logia');
  assert.ok(hitLogiaHaki.damage > 0, 'Haki deve causar dano real no usuario Logia');

  const runLogiaSea = createNewRun('zoro', makeRng(504));
  runLogiaSea.bag.equips.push('algemas_kairoseki');
  equipItemToMember(runLogiaSea, runLogiaSea.crew[0].uid, 'algemas_kairoseki');
  const battleLogiaSea = createBattleState(runLogiaSea, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaSea.turnQueue = [battleLogiaSea.allies[0].uid];
  const hitLogiaSea = stepBattle(battleLogiaSea).hits[0];
  assert.equal(hitLogiaSea.logiaImmune, false, 'Kairoseki deve perfurar intangibilidade Logia');
  assert.ok(hitLogiaSea.damage > 0, 'Kairoseki deve causar dano real no usuario Logia');
  assert.ok(hitLogiaSea.tags.includes('KAIROSEKI'), 'Tag KAIROSEKI esperada');

  const runSeaBase = createNewRun('sanji', makeRng(505));
  const runSeaEquip = createNewRun('sanji', makeRng(505));
  runSeaEquip.bag.equips.push('algemas_kairoseki');
  equipItemToMember(runSeaEquip, runSeaEquip.crew[0].uid, 'algemas_kairoseki');
  const bBase = createBattleState(runSeaBase, [{ id: 'marine_fist', level: 2, fruitId: 'kilo_kilo' }], { rng: () => 0.99 });
  const bSea = createBattleState(runSeaEquip, [{ id: 'marine_fist', level: 2, fruitId: 'kilo_kilo' }], { rng: () => 0.99 });
  bSea.allies[0].atk = bBase.allies[0].atk;
  bBase.turnQueue = [bBase.allies[0].uid];
  bSea.turnQueue = [bSea.allies[0].uid];
  const dmgWithoutSea = stepBattle(bBase).hits[0].damage;
  const dmgWithSea = stepBattle(bSea).hits[0].damage;
  const ratio = dmgWithSea / dmgWithoutSea;
  assert.ok(ratio >= 1.24 && ratio <= 1.36, `Kairoseki deve causar ~+30% de dano em usuario de fruta (ratio=${ratio.toFixed(3)})`);

  console.log(`   OK: Bara Bara (${dmgNormal} -> ${dmgBara}), Logia/Haki/Kairoseki, Kairoseki ratio=${ratio.toFixed(2)}x.`);
}

function testV2BountyAndRanking() {
  console.log('5. Testando Bounty inicial 0, Avaliacao Pos-Ilha e Ranking Top 12...');

  const run = createNewRun('luffy', makeRng(601));
  assert.equal(run.bounty, 0, 'createNewRun deve iniciar com bounty === 0');

  const battle = createBattleState(run, [{ id: 'marine_fist', level: 1 }], { tier: 'common', islandIndex: 0, rng: makeRng(602) });
  const simRes = runAutoBattle(battle, 'smart', 40);
  assert.equal(simRes.winner, 'allies');
  const fin = finalizeBattleToRun(run, battle);
  assert.equal(fin.bountyGained, 0, 'finalizeBattleToRun deve retornar bountyGained: 0 em patrulha');
  assert.equal(run.bounty, 0, 'run.bounty nao deve inflar em patrulhas antes da avaliacao pos-ilha');

  recruitCharacter(run, 'zoro', 2);
  const award1 = awardIslandBounties(run, 0);
  assert.ok(award1.totalAfter > 0, 'awardIslandBounties(run, 0) deve gerar recompensa total > 0');
  assert.equal(run.bounty, award1.totalAfter);
  assert.equal(award1.awards.length, 2, 'Deve avaliar todos os membros do bando');
  for (const m of run.crew) {
    assert.ok(m.bounty > 0, `Membro ${m.charId} deve receber recompensa individual > 0`);
  }

  const awardDup = awardIslandBounties(run, 0);
  assert.equal(awardDup.alreadyAwarded, true, 'Segunda chamada para mesma ilha deve marcar alreadyAwarded');
  assert.equal(awardDup.delta, 0, 'Segunda chamada nao deve alterar recompensa');
  assert.equal(run.bounty, award1.totalAfter, 'Recompensa nao pode duplicar na mesma ilha');

  withMockLocalStorage((storage) => {
    const bounties = [300000, 1200000, 750000, 4500000, 900000, 1800000, 2100000, 600000, 3200000, 150000, 5000000, 2700000, 820000, 3900000];
    bounties.forEach((b, idx) => {
      const r = createNewRun(STARTER_IDS[idx % 3], makeRng(700 + idx));
      r.bounty = b;
      r.status = idx % 2 === 0 ? 'victory' : 'defeat';
      r.stats.battlesWon = idx + 1;
      r.bountyHistory.push({ islandIndex: r.islandIndex, totalAfter: b });
      recordRunToBountyRank(r);
      // Chamada repetida nao deve duplicar o mesmo run
      recordRunToBountyRank(r);
    });

    const rank = loadBountyRank();
    assert.equal(rank.length, 12, 'Ranking deve manter exatamente Top 12');
    for (let i = 0; i < rank.length - 1; i += 1) {
      assert.ok(rank[i].bounty >= rank[i + 1].bounty, 'Ranking Top 12 deve estar ordenado decrescente por bounty');
    }
    assert.equal(rank[0].bounty, 5000000, 'Maior recompensa deve liderar o ranking');
    assert.equal(rank[11].bounty, 600000, 'Menor recompensa do Top 12 deve excluir os 2 menores (150k e 300k)');
    assert.ok(storage.getItem(BOUNTY_RANK_KEY), 'Ranking deve ser persistido no localStorage');
  });

  console.log(`   OK: Bounty inicial 0, pos-ilha=${award1.totalAfter.toLocaleString('pt-BR')} sem duplicacao e Top 12 ordenado.`);
}

function testV2ClassAffinity() {
  console.log('6. Testando Afinidade de Classe nos equipamentos...');

  const runLuffy = createNewRun('luffy', makeRng(801));
  const luffy = runLuffy.crew[0];
  const baseLuffyStats = computeCharacterStats(luffy, runLuffy.crew, runLuffy.bench);

  runLuffy.bag.equips.push('manoplas_ferro', 'wado_ichimonji');
  equipItemToMember(runLuffy, luffy.uid, 'manoplas_ferro');
  const luffyGlovesStats = computeCharacterStats(luffy, runLuffy.crew, runLuffy.bench);
  assert.equal(luffyGlovesStats.equipAffinityActive, true, 'manoplas_ferro deve ativar afinidade em luffy');
  assert.equal(
    luffyGlovesStats.atk - baseLuffyStats.atk,
    EQUIPMENTS.manoplas_ferro.stats.atkFlat + EQUIPMENTS.manoplas_ferro.classBonus.atkFlat,
    'Luffy com manoplas_ferro deve ganhar ATQ universal + classBonus'
  );
  assert.ok(luffyGlovesStats.willGainBonusPct >= 0.15, 'Luffy com manoplas_ferro deve ganhar +15% vontade por golpe');

  equipItemToMember(runLuffy, luffy.uid, 'wado_ichimonji', 'weapon');
  const luffyWadoStats = computeCharacterStats(luffy, runLuffy.crew, runLuffy.bench);
  assert.equal(luffyWadoStats.equipAffinityActive, false, 'wado_ichimonji nao deve ativar afinidade em luffy');
  assert.equal(luffyWadoStats.weaponCompatibility, 'incompatible', 'wado_ichimonji deve marcar incompatibilidade em Lutador');
  assert.ok(luffyWadoStats.atk < baseLuffyStats.atk + EQUIPMENTS.wado_ichimonji.stats.atkFlat, 'Arma incompativel deve aplicar reducao de ATQ (-15%)');
  assert.ok(luffyWadoStats.spd < baseLuffyStats.spd + (EQUIPMENTS.wado_ichimonji.stats.spdFlat || 0), 'Arma incompativel deve aplicar reducao de VEL (-12%)');

  const runChopper = createNewRun('luffy', makeRng(802));
  const recChopper = recruitCharacter(runChopper, 'chopper', 1);
  assert.equal(recChopper.ok, true);
  const chopper = recChopper.member;
  const baseChopperSolo = computeCharacterStats(chopper);
  runChopper.bag.equips.push('maleta_drum');
  equipItemToMember(runChopper, chopper.uid, 'maleta_drum');
  const chopperMedStats = computeCharacterStats(chopper, runChopper.crew, runChopper.bench);
  const chopperMedSolo = computeCharacterStats(chopper);
  assert.equal(chopperMedStats.equipAffinityActive, true, 'maleta_drum deve ativar afinidade em chopper');
  assert.equal(
    chopperMedSolo.wil - baseChopperSolo.wil,
    EQUIPMENTS.maleta_drum.stats.wilFlat + EQUIPMENTS.maleta_drum.classBonus.wilFlat,
    'Chopper com maleta_drum deve receber VON universal + classBonus'
  );
  assert.ok(chopperMedStats.healBonusPct >= 0.25, 'Chopper com maleta_drum deve receber +25% potencia de cura');

  console.log('   OK: Afinidade de classe (Luffy+manoplas, Chopper+maleta, Luffy+wado sem bonus) validada.');
}

function testV2BenchPassives() {
  console.log('7. Testando Passivas na Reserva (bench) para Nami e Chopper...');

  const runBase = createNewRun('luffy', makeRng(850));
  runBase.berries = 7000;
  upgradeShip(runBase); // tier 1 (5 vagas)
  recruitCharacter(runBase, 'zoro', 2);
  recruitCharacter(runBase, 'sanji', 2);
  recruitCharacter(runBase, 'usopp', 2);
  recruitCharacter(runBase, 'johnny', 2);
  assert.equal(runBase.crew.length, MAX_ACTIVE_CREW);
  assert.equal(runBase.bench.length, 0);

  const luffyNoBench = computeCharacterStats(runBase.crew[0], runBase.crew, runBase.bench);

  // Expande navio para caber 6o e 7o tripulantes na reserva (tier 3 = 8 vagas)
  upgradeShip(runBase); // tier 2 (6 vagas)
  const upBase = upgradeShip(runBase); // tier 3 (8 vagas)
  assert.equal(upBase.ok, true, 'upgradeShip deve expandir capacidade para 8');

  // Colocar Nami e Chopper no bench
  const recNami = recruitCharacter(runBase, 'nami', 2);
  const recChopper = recruitCharacter(runBase, 'chopper', 2);
  assert.equal(recNami.slot, 'bench');
  assert.equal(recChopper.slot, 'bench');

  const syn = computeCrewSynergies(runBase.crew, runBase.bench);
  const navEntry = syn.find((s) => s.id === 'navigator');
  const docEntry = syn.find((s) => s.id === 'doctor');
  assert.equal(syn.navigator, true, 'Nami no bench deve ativar navigator');
  assert.equal(navEntry?.fromBench, true, 'navigator deve marcar fromBench: true');
  assert.equal(syn.doctor, true, 'Chopper no bench deve ativar doctor');
  assert.equal(docEntry?.fromBench, true, 'doctor deve marcar fromBench: true');

  const luffyWithBench = computeCharacterStats(runBase.crew[0], runBase.crew, runBase.bench);
  assert.ok(luffyWithBench.spd > luffyNoBench.spd, `Nami na reserva deve aumentar SPD (${luffyNoBench.spd} -> ${luffyWithBench.spd})`);
  assert.ok(luffyWithBench.maxHp > luffyNoBench.maxHp, `Chopper na reserva deve aumentar maxHp (${luffyNoBench.maxHp} -> ${luffyWithBench.maxHp})`);

  // Verificar no combate: berriesBonus da Nami + healMult do Chopper da reserva
  const runNoBench = createNewRun('luffy', makeRng(851));
  runNoBench.berries = 1000;
  upgradeShip(runNoBench); // tier 1 (5 vagas)
  recruitCharacter(runNoBench, 'zoro', 2);
  recruitCharacter(runNoBench, 'sanji', 2);
  recruitCharacter(runNoBench, 'usopp', 2);
  recruitCharacter(runNoBench, 'johnny', 2);

  const bNoBench = createBattleState(runNoBench, [{ id: 'marine_fist', level: 1 }], { rng: makeRng(852) });
  const bWithBench = createBattleState(runBase, [{ id: 'marine_fist', level: 1 }], { rng: makeRng(852) });
  assert.equal(bWithBench.synergies.navigator, true);
  assert.equal(bWithBench.synergies.doctor, true);
  assert.ok(bWithBench.synergies.healMult >= 1.15, 'healMult de Chopper na reserva deve estar ativo no combate');

  runAutoBattle(bNoBench, 'smart', 30);
  runAutoBattle(bWithBench, 'smart', 30);
  const finNoBench = finalizeBattleToRun(runNoBench, bNoBench);
  const finWithBench = finalizeBattleToRun(runBase, bWithBench);
  assert.ok(
    finWithBench.berriesGained > finNoBench.berriesGained,
    `Nami na reserva deve aumentar Berries ganhos em combate (${finNoBench.berriesGained} -> ${finWithBench.berriesGained})`
  );

  console.log(`   OK: Passivas na reserva (SPD ${luffyNoBench.spd}->${luffyWithBench.spd}, HP ${luffyNoBench.maxHp}->${luffyWithBench.maxHp}, Berries ${finNoBench.berriesGained}->${finWithBench.berriesGained}) validadas.`);
}

function testV2DojoAndHaki() {
  console.log('8. Testando Dojo (Evolucao de Golpes 0..4 & Treino de Haki)...');

  const run = createNewRun('zoro', makeRng(901));
  run.berries = 5000;
  const zoro = run.crew[0];
  assert.equal(zoro.moveTier, 0);
  assert.equal(getMemberActiveSpecial(zoro).name, CREW_POOL.zoro.moveTree[0].name);

  for (let expectedTier = 1; expectedTier <= 4; expectedTier += 1) {
    const upRes = upgradeMemberMove(run, zoro.uid);
    assert.equal(upRes.ok, true, `upgradeMemberMove deveria evoluir para tier ${expectedTier}`);
    assert.equal(zoro.moveTier, expectedTier);
    const activeSp = getMemberActiveSpecial(zoro);
    assert.equal(activeSp.name, CREW_POOL.zoro.moveTree[expectedTier].name);
    assert.equal(activeSp.tier, expectedTier);
  }
  const overUpgrade = upgradeMemberMove(run, zoro.uid);
  assert.equal(overUpgrade.ok, false, 'Nao deve evoluir alem do tier 4');

  // Validar que moveTree[4] entra em combate e e executado com will=100
  const bMove = createBattleState(run, [{ id: 'morgan', level: 4 }], { rng: () => 0.99 });
  assert.equal(bMove.allies[0].specialMove.name, CREW_POOL.zoro.moveTree[4].name);
  bMove.allies[0].will = 100;
  bMove.turnQueue = [bMove.allies[0].uid];
  const stepMove = stepBattle(bMove, { type: 'special' });
  assert.equal(stepMove.moveName, CREW_POOL.zoro.moveTree[4].name, 'Combate deve usar moveTree[moveTier] no especial');

  // Validar learnHaki('armament') perfurando Mera Mera Logia
  const runHaki = createNewRun('zoro', makeRng(902));
  runHaki.berries = 1000;
  const zoroHaki = runHaki.crew[0];
  const hakiRes = learnHaki(runHaki, zoroHaki.uid, 'armament');
  assert.equal(hakiRes.ok, true, 'learnHaki armament deve ter sucesso');
  assert.equal(zoroHaki.haki.armament, true);
  assert.equal(computeCharacterStats(zoroHaki, runHaki.crew, runHaki.bench).hasHaki, true);

  const bLogia = createBattleState(runHaki, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  bLogia.turnQueue = [bLogia.allies[0].uid];
  const hitLogia = stepBattle(bLogia).hits[0];
  assert.equal(hitLogia.logiaImmune, false, 'Haki do Armamento treinado no Dojo deve perfurar Logia');
  assert.ok(hitLogia.damage > 0, 'Haki do Armamento deve causar dano real na Mera Mera');

  console.log(`   OK: moveTree[0..4] (${CREW_POOL.zoro.moveTree[4].name}) e Haki Dojo perfurando Logia validados.`);
}

function testUiHelpers() {
  console.log('9. Testando helpers de UI (pixel sprites de itens, classes, mapa e dioramas de eventos)...');

  const badObjStr = '[object ' + 'Object]';
  for (const eq of EQUIPMENT_LIST) {
    const html = itemIconHtml('equipment', eq.id, 32);
    assert.ok(
      html.includes('<svg') && html.includes('viewBox="0 0 32 32"') && html.includes('</svg>'),
      `Sprite SVG 32x32 invalido para equipamento ${eq.id}`
    );
    assert.ok(!html.includes('undefined') && !html.includes(badObjStr), `Markup corrompido em equipamento ${eq.id}`);
  }
  for (const cons of CONSUMABLE_LIST) {
    const html = itemIconHtml('consumable', cons.id, 32);
    assert.ok(
      html.includes('<svg') && html.includes('viewBox="0 0 32 32"') && html.includes('</svg>'),
      `Sprite SVG 32x32 invalido para consumivel ${cons.id}`
    );
    assert.ok(!html.includes('undefined') && !html.includes(badObjStr), `Markup corrompido em consumivel ${cons.id}`);
  }
  for (const fruit of FRUIT_LIST) {
    const html = itemIconHtml('fruit', fruit.id, 24);
    const hasImg = html.includes('<img') && html.includes('src=');
    const hasPixelSvg = html.includes('<svg') && html.includes('viewBox="0 0 32 32"');
    assert.ok(hasImg || hasPixelSvg, `Visual invalido para fruta ${fruit.id}`);
    assert.ok(!html.includes('undefined') && !html.includes(badObjStr), `Markup corrompido em fruta ${fruit.id}`);
  }

  for (const fhId of Object.keys(FIGUREHEADS)) {
    const fSvg = figureheadSvg(fhId, 32);
    assert.ok(fSvg.includes('<svg') && fSvg.includes('viewBox="0 0 32 32"'), `Carranca invalida: ${fhId}`);
  }
  assert.ok(shipPreviewSvg(3, 'dragon', 128).includes('<svg'), 'shipPreviewSvg invalida');
  assert.ok(synergyIconSvg('cook', 20).includes('<svg'), 'synergyIconSvg invalida');

  for (const role of ['Lutador', 'Espadachim', 'Atirador', 'Navegador', 'Cozinheiro', 'Médico', 'Capitão']) {
    const html = roleIconHtml(role, 14);
    assert.ok(html.includes('<svg') && html.includes('role-class-icon'), `Icone de classe invalido para ${role}`);
  }
  const bossHtml = roleIconHtml('Capitão', 14, { isBoss: true });
  assert.ok(bossHtml.includes('<svg') && bossHtml.includes('title="Capitão"'), 'Boss deve retornar SVG de classe');

  for (const nodeKind of ['start', 'shop', 'treasure', 'recruit', 'event']) {
    const html = mapSpriteSvg(nodeKind, 42);
    assert.ok(html.includes('<svg') && html.includes('viewBox="0 0 24 24"'), `Sprite de mapa invalido para ${nodeKind}`);
  }

  const seenEventImgs = new Set();
  for (const ev of EVENTS) {
    const html = eventSceneHtml(ev.id, ev.title);
    assert.ok(
      html.includes('<img') && html.includes('event-scene-img') && html.includes('assets/events/event_'),
      `Ilustracao de evento invalida para ${ev.id}`
    );
    seenEventImgs.add(html);
  }
  assert.equal(seenEventImgs.size, EVENTS.length, 'Cada evento ? deve ter uma arte exclusiva');

  console.log(`   OK: itemIconHtml, roleIconHtml, mapSpriteSvg e ${EVENTS.length} artes de eventos exclusivas validadas.`);
}

function testMapGeneration() {
  console.log(`10. Gerando e validando ${ISLAND_LIST.length * 50} mapas (50 por ilha)...`);
  for (let islandIndex = 0; islandIndex < ISLAND_LIST.length; islandIndex += 1) {
    for (let i = 0; i < 50; i += 1) {
      const map = generateIslandMap(islandIndex, makeRng(1000 * (islandIndex + 1) + i));
      assert.equal(map.layers.length, 7, 'Mapa deve ter 7 camadas (0 a 6)');

      for (const node of map.nodes) {
        if (node.layer > 0) {
          assert.ok(node.prevIds.length >= 1, `No orfao de entrada: ${node.id}`);
        }
        if (node.layer < 6) {
          assert.ok(node.nextIds.length >= 1, `No sem saida: ${node.id}`);
        }
      }

      const startNode = map.layers[0][0];
      assert.equal(startNode.type, 'start');
      const reachable = new Set([startNode.id]);
      const queue = [startNode];
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const nextId of cur.nextIds) {
          if (!reachable.has(nextId)) {
            reachable.add(nextId);
            queue.push(map.nodeById[nextId]);
          }
        }
      }
      assert.equal(reachable.size, map.nodes.length, `Ha nos inalcancaveis na ilha ${islandIndex} iteracao ${i}`);

      assert.ok(map.layers[1].some((n) => n.type === 'recruit'), 'Camada 1 precisa de pelo menos 1 recruit');
      assert.ok(map.layers[5].some((n) => n.type === 'shop'), 'Camada 5 precisa de pelo menos 1 shop');
      assert.equal(map.layers[6].length, 1);
      assert.equal(map.layers[6][0].type, 'boss');
      assert.ok(reachable.has(map.layers[6][0].id), 'Boss deve ser alcancavel a partir do start');
    }
  }
  console.log(`   OK: ${ISLAND_LIST.length * 50} mapas validados sem nos orfaos e com rotas conectadas 0->6.`);
}

// ---------- Bot de Simulacao Inteligente V2 ----------
function buildShopStockForSim(node, island, run, rng) {
  if (!node.payload) node.payload = {};
  if (node.payload.shopStock) return node.payload.shopStock;
  const tier = island?.shopTier || node.payload.shopTier || 1;
  const ownedFruits = getOwnedFruitIds(run);
  const shuffle = (arr) => {
    const c = [...arr];
    for (let i = c.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
  };
  const eligibleEquips = EQUIPMENT_LIST.filter((eq) => (tier === 1 ? eq.rarity !== 'Lendária' : true));
  const chosenEquips = shuffle(eligibleEquips).slice(0, 3).map((eq) => ({ id: eq.id, kind: 'equipment', price: eq.price, bought: false }));
  const chosenConsumables = shuffle(CONSUMABLE_LIST.filter((c) => c.shopEligible !== false)).slice(0, 3).map((c) => ({ id: c.id, kind: 'consumable', price: c.price, bought: false }));
  const eligibleFruits = FRUIT_LIST.filter((f) => f.shopEligible && !ownedFruits.has(f.id) && (tier === 1 ? f.rarity !== 'Lendária' : true));
  const chosenFruits = shuffle(eligibleFruits).slice(0, tier >= 2 ? 2 : 1).map((f) => ({ id: f.id, kind: 'fruit', price: f.price, bought: false }));
  node.payload.shopStock = { arsenal: [...chosenEquips, ...chosenConsumables], fruits: chosenFruits };
  return node.payload.shopStock;
}

function scoreEquipForMember(member, equipId, run = null) {
  const eq = EQUIPMENTS[equipId];
  if (!eq) return 0;
  const s = eq.stats || {};
  const compat = getEquipCompatibility(member, eq);
  if (compat === 'incompatible') return -999;
  const aff = compat === 'affinity';
  const cb = aff ? eq.classBonus || {} : {};
  const upgMult = 1 + 0.16 * (run ? getEquipUpgradeLevel(run, equipId) : 0);
  let score =
    ((s.atkFlat || 0) * 3.0 +
      (s.defFlat || 0) * 1.8 +
      (s.spdFlat || 0) * 1.8 +
      (s.wilFlat || 0) * 1.5 +
      (s.hpFlat || 0) * 0.4 +
      (s.critBonus || 0) * 90 +
      (s.evasionBonus || 0) * 80 +
      (s.skillPowerBonus || 0) * 70) * upgMult +
    (s.hasHaki ? 40 : 0) +
    (s.seastoneAttack ? 35 : 0);

  if (aff) {
    score +=
      20 +
      (cb.atkFlat || 0) * 3.0 +
      (cb.defFlat || 0) * 1.8 +
      (cb.spdFlat || 0) * 1.8 +
      (cb.wilFlat || 0) * 1.5 +
      (cb.critBonus || 0) * 90 +
      (cb.evasionBonus || 0) * 80 +
      (cb.skillPowerBonus || 0) * 70 +
      (cb.healBonusPct || 0) * 50 +
      (cb.willGainBonusPct || 0) * 40;
  }
  return score;
}

function optimizeLineupAndEquips(run) {
  // Se houver reserva mais forte de combate que um suporte na linha de frente (ex: Nami), ajusta apenas quando ha >= MAX_ACTIVE_CREW membros
  const supportBenchOnlyRoles = new Set(['Navegador']);
  if (run.crew.length === MAX_ACTIVE_CREW && run.bench.length > 0) {
    const frontSupport = run.crew.find((m) => supportBenchOnlyRoles.has(CREW_POOL[m.charId]?.role));
    const benchCombatant = run.bench.find((m) => !supportBenchOnlyRoles.has(CREW_POOL[m.charId]?.role));
    if (frontSupport && benchCombatant && benchCombatant.hp > 0) {
      swapCrewMember(run, frontSupport.uid, benchCombatant.uid);
    }
  }

  // Organiza indices 0..2 (Linha de Frente) vs 3..4 (Retaguarda) colocando melee na frente e ranged/suporte atras
  if (run.crew.length > FRONT_LINE_SIZE) {
    run.crew.sort((a, b) => {
      const capA = getBacklineCapability(a);
      const capB = getBacklineCapability(b);
      const backScore = (m, cap) => {
        if (cap.kind === 'support_motivate' || cap.kind === 'heal' || cap.kind === 'support_buff' || cap.kind === 'support_cook') return 3;
        if (cap.kind === 'attack' && CREW_POOL[m.charId]?.role === 'Atirador') return 2;
        if (cap.kind === 'attack') return 1;
        return 0;
      };
      const diff = backScore(a, capA) - backScore(b, capB);
      if (diff !== 0) return diff;
      return (b.hp || 0) - (a.hp || 0);
    });
  }

  // Coletar todos os equipamentos equipados (arma + vestimenta) e da bolsa para distribuicao otima por categoria
  for (const m of run.crew) {
    if (m.weaponId) equipItemToMember(run, m.uid, null, 'weapon');
    if (m.armorId) equipItemToMember(run, m.uid, null, 'armor');
  }
  const pool = [...(run.bag.equips || [])];
  for (const slotKind of ['weapon', 'armor']) {
    const assignedMembers = new Set();
    const catIndices = [];
    pool.forEach((id, i) => {
      if (getEquipCategory(id) === slotKind) catIndices.push(i);
    });
    while (assignedMembers.size < run.crew.length) {
      let bestPair = null;
      for (let idx = 0; idx < pool.length; idx += 1) {
        const eqId = pool[idx];
        if (!eqId || getEquipCategory(eqId) !== slotKind) continue;
        for (const m of run.crew) {
          if (assignedMembers.has(m.uid)) continue;
          const sc = scoreEquipForMember(m, eqId, run);
          if (sc <= 0) continue;
          if (!bestPair || sc > bestPair.sc) {
            bestPair = { eqIndex: idx, eqId, member: m, sc };
          }
        }
      }
      if (!bestPair) break;
      pool[bestPair.eqIndex] = null;
      assignedMembers.add(bestPair.member.uid);
      equipItemToMember(run, bestPair.member.uid, bestPair.eqId, slotKind);
    }
  }
}

function autoManageBagAndCrew(run) {
  optimizeLineupAndEquips(run);

  // Comer frutas da bolsa em quem tem slot livre (titulares primeiro)
  const fruitPool = [...(run.bag.fruits || [])];
  for (const fruitId of fruitPool) {
    const candidate = run.crew.find((m) => canEatFruit(m).ok) || run.bench.find((m) => canEatFruit(m).ok);
    if (candidate) {
      eatDevilFruit(run, candidate.uid, fruitId);
    }
  }

  // Aplicar pergaminhos de tecnica e manuais de Haki dropados na bolsa
  while ((run.bag.consumables.pergaminho_tecnica || 0) > 0) {
    const upCand = run.crew.find((m) => Boolean(getNextMoveUpgrade(m))) || run.bench.find((m) => Boolean(getNextMoveUpgrade(m)));
    if (!upCand) break;
    const res = useConsumableOutOfBattle(run, 'pergaminho_tecnica', upCand.uid);
    if (!res.ok) break;
  }
  while ((run.bag.consumables.manual_armamento || 0) > 0) {
    const cand = run.crew.find((m) => !m.haki?.armament);
    if (!cand) break;
    const res = useConsumableOutOfBattle(run, 'manual_armamento', cand.uid);
    if (!res.ok) break;
  }
  while ((run.bag.consumables.manual_observacao || 0) > 0) {
    const cand = run.crew.find((m) => !m.haki?.observation);
    if (!cand) break;
    const res = useConsumableOutOfBattle(run, 'manual_observacao', cand.uid);
    if (!res.ok) break;
  }

  // Curar fora de batalha se necessario
  const needsHealParty = run.crew.filter((m) => m.hp > 0 && m.hp / Math.max(1, m.maxHp) < 0.62).length >= 2;
  if (needsHealParty && (run.bag.consumables.tangerinas_nami || 0) > 0) {
    useConsumableOutOfBattle(run, 'tangerinas_nami');
  } else if (needsHealParty && (run.bag.consumables.saque_binks || 0) > 0) {
    useConsumableOutOfBattle(run, 'saque_binks');
  }
  for (const member of run.crew) {
    if (member.hp > 0 && member.hp / Math.max(1, member.maxHp) < 0.55 && (run.bag.consumables.carne_osso || 0) > 0) {
      useConsumableOutOfBattle(run, 'carne_osso', member.uid);
    }
  }
}

function chooseNextNodeForBot(run, accessibleIds) {
  const nodes = accessibleIds.map((id) => run.map.nodeById[id]).filter(Boolean);
  if (nodes.length === 1) return nodes[0];

  const avgHpRatio = run.crew.reduce((s, m) => s + m.hp / Math.max(1, m.maxHp), 0) / Math.max(1, run.crew.length);
  const totalCrewSize = run.crew.length + run.bench.length;

  const scored = nodes.map((node) => {
    let score = 0;
    const shipCap = getShipCapacity(run);
    if (node.type === 'recruit') {
      score += run.crew.length < MAX_ACTIVE_CREW ? 105 : totalCrewSize < shipCap ? 65 : 12;
    } else if (node.type === 'shop') {
      score += avgHpRatio < 0.78 ? 85 : run.berries >= 220 ? 64 : 25;
    } else if (node.type === 'event') {
      score += 48;
    } else if (node.type === 'battle') {
      score += avgHpRatio >= 0.50 ? 45 : 22;
    } else if (node.type === 'elite') {
      if (run.crew.length >= 3 && avgHpRatio >= 0.72) score += 52;
      else if (run.crew.length >= 2 && avgHpRatio >= 0.80) score += 35;
      else score -= 30;
    } else if (node.type === 'boss') {
      score += 100;
    }
    return { node, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].node;
}

function resolveRecruitNodeBot(run, node, rng) {
  const candidates = getRecruitCandidates(run, 3, rng);
  const shipCap = getShipCapacity(run);
  if (candidates.length === 0 || getTotalCrewCount(run) >= shipCap) {
    run.berries += 50;
    return;
  }
  const all = [...run.crew, ...run.bench];
  const avgLvl = Math.max(1, Math.round(all.reduce((s, m) => s + m.level, 0) / Math.max(1, all.length)));
  const existingRoles = new Set(all.map((m) => CREW_POOL[m.charId]?.role));

  const ranked = [...candidates].sort((a, b) => {
    const scoreOf = (c) => {
      let sc = c.baseStats.hp * 0.4 + c.baseStats.atk * 2 + c.baseStats.spd;
      if (c.isStrawHat) sc += 15;
      if (!existingRoles.has(c.role)) {
        if (c.role === 'Médico' || c.role === 'Medico' || c.role === 'Cozinheiro' || c.role === 'Navegador' || c.role === 'Timoneiro') sc += 24;
        else sc += 12;
      }
      if (c.role === 'Espadachim' && existingRoles.has('Espadachim')) sc += 15;
      return sc;
    };
    return scoreOf(b) - scoreOf(a);
  });

  recruitCharacter(run, ranked[0].id, avgLvl);
}

function resolveShopNodeBot(run, node, island, rng) {
  const stock = buildShopStockForSim(node, island, run, rng);
  // Vende equipamentos sobressalentes na bolsa para financiar curas e compras na Taverna
  while ((run.bag.equips || []).length > 0) {
    sellBagItem(run, 'equipment', 0);
  }
  const synergies = computeCrewSynergies(run.crew, run.bench);
  const banquetPrice = synergies.cook && synergies.doctor ? 0 : (synergies.cook || synergies.doctor ? 40 : 80);

  const healAll = (pct) => {
    for (const m of [...run.crew, ...run.bench]) {
      const stats = computeCharacterStats(m, run.crew, run.bench);
      m.maxHp = stats.maxHp;
      const amt = pct >= 1 ? m.maxHp : Math.max(1, Math.round(m.maxHp * pct));
      m.hp = Math.min(m.maxHp, m.hp + amt);
    }
  };

  const avgHpRatio = run.crew.reduce((s, m) => s + m.hp / Math.max(1, m.maxHp), 0) / Math.max(1, run.crew.length);
  if (avgHpRatio < 0.99) {
    healAll(0.30);
  }
  const afterRestAvg = run.crew.reduce((s, m) => s + m.hp / Math.max(1, m.maxHp), 0) / Math.max(1, run.crew.length);
  if (afterRestAvg < 0.78 && run.berries >= banquetPrice) {
    run.berries -= banquetPrice;
    healAll(1.0);
  }

  const shipSt = ensureShipState(run);
  if (shipSt && shipSt.hp < shipSt.maxHp * 0.65 && run.berries >= getShipRepairCost(run) + 40) {
    repairShipHull(run);
  }

  // Comprar equipamentos priorizando afinidade de classe
  const sortedArsenal = [...stock.arsenal].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'equipment' ? -1 : 1;
    const aAff = a.kind === 'equipment' && run.crew.some((m) => isEquipAffinityMatch(m, a.id)) ? 1 : 0;
    const bAff = b.kind === 'equipment' && run.crew.some((m) => isEquipAffinityMatch(m, b.id)) ? 1 : 0;
    if (aAff !== bAff) return bAff - aAff;
    return b.price - a.price;
  });

  for (const entry of sortedArsenal) {
    if (entry.bought || run.berries < entry.price) continue;
    if (entry.kind === 'equipment') {
      const cat = getEquipCategory(entry.id);
      const slotProp = cat === 'weapon' ? 'weaponId' : 'armorId';
      const hasFree = run.crew.some((m) => !m[slotProp] && getEquipCompatibility(m, entry.id) !== 'incompatible');
      const hasAffinityUpgrade = run.crew.some(
        (m) => isEquipAffinityMatch(m, entry.id) && scoreEquipForMember(m, entry.id, run) > (m[slotProp] ? scoreEquipForMember(m, m[slotProp], run) : 0) + 12
      );
      if (hasFree || hasAffinityUpgrade || run.berries >= entry.price + 240) {
        run.berries -= entry.price;
        entry.bought = true;
        run.bag.equips.push(entry.id);
      }
    } else if (entry.kind === 'consumable') {
      if ((entry.id === 'carne_osso' || entry.id === 'tangerinas_nami' || entry.id === 'saque_binks') && run.berries >= entry.price + 50) {
        const curCount = run.bag.consumables[entry.id] || 0;
        if (curCount < 2) {
          run.berries -= entry.price;
          entry.bought = true;
          run.bag.consumables[entry.id] = curCount + 1;
        }
      }
    }
  }

  // Comprar frutas unicas se houver espaco no bando
  if (run.crew.some((m) => canEatFruit(m).ok)) {
    for (const fEntry of stock.fruits) {
      if (!fEntry.bought && run.berries >= fEntry.price) {
        const added = addFruitToBagUnique(run, fEntry.id);
        if (added.ok) {
          run.berries -= fEntry.price;
          fEntry.bought = true;
        }
        break;
      }
    }
  }

  const nextShip = SHIP_TIERS[(run.ship?.tier || 0) + 1];
  const shipReserve = nextShip
    ? ((run.ship?.tier || 0) < 1
      ? nextShip.price + 80
      : (run.berries >= nextShip.price * 0.80 ? nextShip.price + 80 : 110))
    : 110;

  const islandIdx = run.islandIndex || 0;

  // v10 Dojo Haki: Armamento a partir da ilha 4 e Observacao a partir da ilha 9
  if (islandIdx >= 4) {
    const hakiCand = run.crew.find((m) => !m.haki?.armament);
    if (hakiCand) {
      const armCost = getHakiCost('armament');
      if (armCost !== null && run.berries >= armCost + shipReserve) {
        learnHaki(run, hakiCand.uid, 'armament');
      }
    }
  }
  if (islandIdx >= 9) {
    const obsCand = run.crew.find((m) => !m.haki?.observation);
    if (obsCand) {
      const obsCost = getHakiCost('observation');
      if (obsCost !== null && run.berries >= obsCost + shipReserve) {
        learnHaki(run, obsCand.uid, 'observation');
      }
    }
  }

  // v10 Dojo Skills: ate 2 upgrades por loja (prioriza classSpecial, fruitSpecial, depois basic)
  const slotPriority = ['classSpecial', 'fruitSpecial', 'basic'];
  let skillDone = 0;
  for (const slot of slotPriority) {
    if (skillDone >= 2) break;
    for (const m of run.crew) {
      if (skillDone >= 2) break;
      const next = getNextMoveUpgrade(m, slot);
      if (next && run.berries >= next.cost + shipReserve) {
        const res = upgradeMemberMove(run, m.uid, slot);
        if (res.ok) {
          skillDone += 1;
        }
      }
    }
  }
}

function checkReqSim(req, run) {
  if (!req) return true;
  const all = [...run.crew, ...run.bench];
  if (req.type === 'berries') return run.berries >= Number(req.value || 0);
  if (req.type === 'role') return all.some((m) => CREW_POOL[m.charId]?.role === req.value);
  if (req.type === 'no_fruit') return all.some((m) => !m.fruitId);
  if (req.type === 'char') return all.some((m) => m.charId === req.value);
  if (req.type === 'strawhat') return run.crew.some((m) => CREW_POOL[m.charId]?.isStrawHat);
  return true;
}

function resolveEventNodeBot(run, rng) {
  const maxIsland = run.islandIndex + 1;
  const seen = new Set(run.seenEventIds);
  let pool = EVENTS.filter((e) => (e.minIsland || 1) <= maxIsland && !seen.has(e.id));
  if (pool.length === 0) pool = EVENTS.filter((e) => (e.minIsland || 1) <= maxIsland);
  const ev = pool[Math.floor(rng() * pool.length)] || EVENTS[0];
  run.seenEventIds.push(ev.id);

  const validOpts = ev.options.filter((o) => checkReqSim(o.req, run));
  const scored = validOpts.map((opt) => {
    const eff = opt.effects || {};
    let s = 0;
    if (eff.itemId) s += 40;
    if (eff.fruitId || eff.randomFruit) s += 45;
    if (eff.healPct) s += 30;
    if (eff.xpAll) s += eff.xpAll * 0.5;
    if (eff.berries) s += eff.berries * 0.15;
    if (eff.damagePct) s -= 25;
    if (eff.battleEnemyIds) s -= 10;
    return { opt, s };
  }).sort((a, b) => b.s - a.s);

  const chosen = scored[0]?.opt || ev.options[0];
  const eff = chosen.effects || {};
  if (eff.berries) run.berries = Math.max(0, run.berries + eff.berries);
  if (eff.healPct) {
    for (const m of [...run.crew, ...run.bench]) {
      const amt = Math.max(1, Math.round(m.maxHp * eff.healPct));
      m.hp = Math.min(m.maxHp, m.hp + amt);
    }
  }
  if (eff.damagePct) {
    for (const m of run.crew) {
      if (m.hp > 1) m.hp = Math.max(1, m.hp - Math.max(1, Math.round(m.maxHp * eff.damagePct)));
    }
  }
  if (eff.xpAll) grantXpToCrew(run, eff.xpAll);
  if (eff.itemId) {
    if (EQUIPMENTS[eff.itemId]) run.bag.equips.push(eff.itemId);
    else if (CONSUMABLES[eff.itemId]) run.bag.consumables[eff.itemId] = (run.bag.consumables[eff.itemId] || 0) + 1;
  }
  if (eff.fruitId && FRUITS[eff.fruitId]) run.bag.fruits.push(eff.fruitId);
  else if (eff.randomFruit) {
    const eligible = FRUIT_LIST.filter((f) => f.shopEligible);
    const picked = eligible[Math.floor(rng() * eligible.length)];
    if (picked) run.bag.fruits.push(picked.id);
  }
  return eff.battleEnemyIds || null;
}

function claimPostIslandBonusBot(run, islandIdx, rng) {
  if (run.islandBonusClaimed[islandIdx]) return;
  const captain = run.crew[0];
  if (captain && !captain.haki?.armament) {
    learnHaki(run, captain.uid, 'armament', { free: true });
    run.islandBonusClaimed[islandIdx] = { type: 'haki' };
    return;
  }
  const upgradeCandidate = [...run.crew]
    .filter((m) => Boolean(getNextMoveUpgrade(m)))
    .sort((a, b) => (b.moveTier || 0) - (a.moveTier || 0))[0];
  if (upgradeCandidate) {
    upgradeMemberMove(run, upgradeCandidate.uid, { free: true });
    run.islandBonusClaimed[islandIdx] = { type: 'move' };
    return;
  }
  const hakiObsCandidate = run.crew.find((m) => !m.haki?.observation);
  if (hakiObsCandidate) {
    learnHaki(run, hakiObsCandidate.uid, 'observation', { free: true });
    run.islandBonusClaimed[islandIdx] = { type: 'haki' };
    return;
  }
  const rarePool = EQUIPMENT_LIST.filter((e) => e.rarity === 'Rara');
  const picked = rarePool[Math.floor(rng() * rarePool.length)];
  run.berries += 250;
  if (picked) run.bag.equips.push(picked.id);
  run.islandBonusClaimed[islandIdx] = { type: 'chest' };
}

function simulateSingleRun(starterId, seed, mode = 'story') {
  const rng = makeRng(seed);
  const run = createNewRun(starterId, rng, { mode });
  let totalTurns = 0;
  let totalBattles = 0;
  const reachedIsland = Array(ISLAND_LIST.length).fill(false);
  reachedIsland[0] = true;
  const clearedIsland = Array(ISLAND_LIST.length).fill(false);

  while (run.status === 'playing') {
    const islandIdx = run.islandIndex;
    reachedIsland[islandIdx] = true;
    const island = ISLAND_LIST[islandIdx];

    autoManageBagAndCrew(run);
    const accessible = getAccessibleNodeIds(run.map, run.currentNodeId);
    if (accessible.length === 0) break;

    const nextNode = chooseNextNodeForBot(run, accessible);
    run.currentNodeId = nextNode.id;
    run.map.currentNodeId = nextNode.id;
    nextNode.visited = true;

    let battleEnemies = null;
    let battleTier = 'common';

    if (nextNode.type === 'recruit') {
      resolveRecruitNodeBot(run, nextNode, rng);
    } else if (nextNode.type === 'shop') {
      resolveShopNodeBot(run, nextNode, island, rng);
    } else if (nextNode.type === 'treasure') {
      const rarePool = EQUIPMENT_LIST.filter((e) => e.rarity === 'Rara');
      const eq = rarePool[Math.floor(rng() * rarePool.length)] || EQUIPMENT_LIST[0];
      if (eq) run.bag.equips.push(eq.id);
      run.berries += 100;
    } else if (nextNode.type === 'event') {
      battleEnemies = resolveEventNodeBot(run, rng);
      battleTier = 'common';
    } else if (nextNode.type === 'battle' || nextNode.type === 'elite' || nextNode.type === 'boss') {
      battleEnemies = nextNode.payload.enemyIds;
      battleTier = nextNode.payload.tier;
    }

    autoManageBagAndCrew(run);

    if (battleEnemies && battleEnemies.length > 0) {
      const battle = createBattleState(run, battleEnemies, { tier: battleTier, islandIndex: islandIdx, rng });
      const res = runAutoBattle(battle, 'smart', 100);
      totalTurns += res.turns;
      totalBattles += 1;
      finalizeBattleToRun(run, battle);
      if (res.winner !== 'allies') {
        run.status = 'defeat';
        break;
      }
    }

    nextNode.completed = true;

    if (nextNode.type === 'boss') {
      clearedIsland[islandIdx] = true;
      awardIslandBounties(run, islandIdx);
      awardIslandClearReward(run, islandIdx);
      // No estaleiro do porto entre ilhas, melhora o navio sempre que sobram Berries com seguranca
      const nextShip = SHIP_TIERS[(run.ship?.tier || 0) + 1];
      if (nextShip && run.berries >= nextShip.price + 80) {
        upgradeShip(run);
      } else {
        const shipPort = ensureShipState(run);
        if (shipPort && shipPort.hp < shipPort.maxHp * 0.55 && run.berries >= getShipRepairCost(run) + 60) {
          repairShipHull(run);
        }
      }
      const adv = advanceToNextIsland(run, rng);
      if (adv.victory) {
        break;
      }
    }
  }

  if (run.status === 'defeat' && run.bounty === 0 && (run.stats.battlesWon > 0 || run.stats.totalDamage > 0)) {
    withMockLocalStorage(() => {
      recordRunToBountyRank(run);
    });
  }

  const avgEndLevel = run.crew.reduce((s, m) => s + m.level, 0) / Math.max(1, run.crew.length);
  return {
    starterId,
    victory: run.status === 'victory',
    bounty: run.bounty,
    islandIndexEnded: run.islandIndex,
    reachedIsland,
    clearedIsland,
    totalTurns,
    totalBattles,
    avgEndLevel
  };
}

function runStatisticalSimulation() {
  console.log('11. Executando simulacao estatistica V2 de 150 runs (50 Luffy, 50 Zoro, 50 Sanji)...');
  const results = [];
  for (const starterId of STARTER_IDS) {
    for (let i = 0; i < 50; i += 1) {
      const seed = 77000 + STARTER_IDS.indexOf(starterId) * 1000 + i;
      results.push(simulateSingleRun(starterId, seed));
    }
  }

  const wins = results.filter((r) => r.victory).length;
  const winRate = (wins / results.length) * 100;
  const totalBattles = results.reduce((s, r) => s + r.totalBattles, 0);
  const totalTurns = results.reduce((s, r) => s + r.totalTurns, 0);
  const avgTurnsPerBattle = totalTurns / Math.max(1, totalBattles);
  const avgEndLevel = results.reduce((s, r) => s + r.avgEndLevel, 0) / results.length;
  const avgBountyAll = results.reduce((s, r) => s + r.bounty, 0) / results.length;
  const victoryRuns = results.filter((r) => r.victory);
  const avgBountyWins = victoryRuns.length > 0
    ? victoryRuns.reduce((s, r) => s + r.bounty, 0) / victoryRuns.length
    : 0;

  console.log('\n=== RELATORIO DE SIMULACAO V2 (150 RUNS) ===');
  console.log(`Taxa de vitoria geral: ${wins}/${results.length} (${winRate.toFixed(1)}%)`);
  console.log(`Media de turnos por combate: ${avgTurnsPerBattle.toFixed(2)}`);
  console.log(`Nivel medio ao fim da run: ${avgEndLevel.toFixed(2)}`);
  console.log(`Media de recompensa final (geral): ${Math.round(avgBountyAll).toLocaleString('pt-BR')} Berries`);
  console.log(`Media de recompensa final (vitorias): ${Math.round(avgBountyWins).toLocaleString('pt-BR')} Berries`);

  const byStarter = {};
  for (const sid of STARTER_IDS) {
    const sub = results.filter((r) => r.starterId === sid);
    const sw = sub.filter((r) => r.victory).length;
    const rate = (sw / sub.length) * 100;
    const starterBounty = sub.reduce((s, r) => s + r.bounty, 0) / sub.length;
    byStarter[sid] = rate;
    console.log(`  - ${sid.toUpperCase()}: ${sw}/${sub.length} (${rate.toFixed(1)}%) | Recompensa media: ${Math.round(starterBounty).toLocaleString('pt-BR')}`);
  }

  const islandNames = ISLAND_LIST.map((isl, i) => `Ilha ${i + 1} (${isl.name})`);
  const islandClearRates = [];
  for (let idx = 0; idx < ISLAND_LIST.length; idx += 1) {
    const reached = results.filter((r) => r.reachedIsland[idx]).length;
    const cleared = results.filter((r) => r.clearedIsland[idx]).length;
    const clearOfReached = reached > 0 ? (cleared / reached) * 100 : 0;
    const clearOfTotal = (cleared / results.length) * 100;
    islandClearRates.push(clearOfReached);
    console.log(`  - ${islandNames[idx]}: chegaram ${reached}/150, venceram ${cleared}/${reached} (${clearOfReached.toFixed(1)}% dos que chegaram | ${clearOfTotal.toFixed(1)}% do total)`);
  }

  assert.ok(winRate >= 30 && winRate <= 65, `Taxa de vitoria geral fora da faixa 30%-65%: ${winRate.toFixed(1)}%`);
  for (const [idx, rate] of islandClearRates.entries()) {
    assert.ok(rate > 0, `Ilha ${idx + 1} com taxa 0%: ${rate.toFixed(1)}%`);
  }
  const lateGameLosses = islandClearRates.slice(5).some((rate) => rate < 100);
  assert.ok(lateGameLosses, 'Grand Line / Novo Mundo (ilhas 6-26) deve causar derrotas em runs reais');
  for (const sid of STARTER_IDS) {
    assert.ok(byStarter[sid] >= 25 && byStarter[sid] <= 75, `Capitao ${sid} fora da faixa viavel 25%-75%: ${byStarter[sid].toFixed(1)}%`);
  }
  console.log('=== APROVADO EM TODOS OS CRITERIOS V2 DE BALANCEAMENTO ===\n');

  console.log('12. Executando simulacao estatistica de 60 runs no Modo Mayhem...');
  const scoreMayhemStarter = (id) => {
    const c = CREW_POOL[id];
    const st = computeCharacterStats({ charId: id, level: 1, fruitId: c?.nativeFruitId || null });
    return st.maxHp * 0.4 + st.atk * 2.4 + st.def * 1.0 + st.spd * 1.1 + (c?.role === 'Médico' ? -15 : 0);
  };
  const mayhemResults = [];
  for (let i = 0; i < 60; i += 1) {
    const mRng = makeRng(88000 + i);
    const tri = rollMayhemStarters(mRng);
    const pickedStarter = [...tri].sort((a, b) => scoreMayhemStarter(b) - scoreMayhemStarter(a))[0];
    mayhemResults.push(simulateSingleRun(pickedStarter, 99000 + i, 'mayhem'));
  }
  const mayhemWins = mayhemResults.filter((r) => r.victory).length;
  const mayhemWinRate = (mayhemWins / mayhemResults.length) * 100;
  const mTotalBattles = mayhemResults.reduce((s, r) => s + r.totalBattles, 0);
  const mTotalTurns = mayhemResults.reduce((s, r) => s + r.totalTurns, 0);
  const mAvgLevel = mayhemResults.reduce((s, r) => s + r.avgEndLevel, 0) / mayhemResults.length;
  console.log(`Taxa de vitoria Mayhem: ${mayhemWins}/${mayhemResults.length} (${mayhemWinRate.toFixed(1)}%) | Turnos/luta: ${(mTotalTurns / Math.max(1, mTotalBattles)).toFixed(2)} | Nivel medio: ${mAvgLevel.toFixed(2)}`);
  assert.ok(mayhemWinRate >= 18 && mayhemWinRate <= 48, `Taxa de vitoria Mayhem fora da faixa 18%-48%: ${mayhemWinRate.toFixed(1)}%`);
  console.log('=== APROVADO NO BALANCEAMENTO DO MODO MAYHEM ===\n');
}

function testV3Features() {
  console.log('10b. Testando recursos V3 e V4 (5 titulares, pos-derrota, inimigo nomeado unico/mapa, escala 5 inimigos, frutas unicas, venda e bombas auto)...');
  assert.equal(MAX_ACTIVE_CREW, 5, 'MAX_ACTIVE_CREW deve ser 5');
  assert.ok(CONSUMABLES.elixir_reanimacao?.effect?.revive, 'elixir_reanimacao deve ter effect.revive');

  // 1) Nenhum item pode ser usavel manualmente em combate e bombas tem autoBattle
  for (const cons of Object.values(CONSUMABLES)) {
    assert.equal(cons.usableInBattle, false, `${cons.id} nao deve ter uso manual ativo durante batalha`);
  }
  assert.equal(CONSUMABLES.bala_canhao.autoBattle, true);
  assert.equal(CONSUMABLES.bomba_fumaca.autoBattle, true);
  assert.equal(CONSUMABLES.pilula_rumble.autoBattle, true);

  // 2) Smoker e Tashigi bloqueados antes de derrotar e liberados apos derrotar
  const run = createNewRun('luffy', makeRng(9001));
  run.islandIndex = 5;
  for (let i = 0; i < 15; i += 1) {
    const cands = getRecruitCandidates(run, 10, makeRng(9100 + i));
    assert.ok(!cands.some((c) => c.id === 'smoker_ally'), 'Smoker nao pode aparecer antes de ser derrotado');
    assert.ok(!cands.some((c) => c.id === 'tashigi'), 'Tashigi nao pode aparecer antes de ser derrotada');
  }
  run.defeatedEnemies.push('smoker_enemy', 'tashigi_enemy');
  const postDefeatCands = getRecruitCandidates(run, 25, makeRng(9150));
  assert.ok(postDefeatCands.some((c) => c.id === 'smoker_ally'), 'Smoker deve ser recrutavel apos derrota');
  assert.ok(postDefeatCands.some((c) => c.id === 'tashigi'), 'Tashigi deve ser recrutavel apos derrota');

  // Regra oncePerIsland ainda impede aparecer duas vezes na mesma ilha
  markRecruitCandidatesSeen(run, [CREW_POOL.alvida_smooth, CREW_POOL.smoker_ally]);
  for (let i = 0; i < 10; i += 1) {
    const cands = getRecruitCandidates(run, 10, makeRng(9160 + i));
    assert.ok(!cands.some((c) => c.id === 'smoker_ally'), 'smoker_ally respeita oncePerIsland');
  }
  // No mapa seguinte volta a poder aparecer
  run.islandIndex = 6;
  const nextIslandCands = getRecruitCandidates(run, 25, makeRng(9170));
  assert.ok(nextIslandCands.some((c) => c.id === 'smoker_ally'), 'Inimigos derrotados aparecem nos outros mapas');

  // 3) Mapa: 1v1 inicial, bau, e no maximo 1 aparicao por inimigo nomeado (!isGeneric) em 500 mapas + ate 5 inimigos
  let foundTreasure = false;
  let foundFiveEnemies = false;
  for (let isl = 0; isl < ISLAND_LIST.length; isl += 1) {
    for (let s = 0; s < 50; s += 1) {
      const map = generateIslandMap(isl, makeRng(9200 + isl * 100 + s));
      const namedCounts = new Map();
      for (const n of map.nodes) {
        if (isl === 0 && n.layer === 1 && n.type === 'battle') {
          assert.equal(n.payload.enemyIds.length, 1, 'Batalha na Camada 1 de Shells Town deve ser duelo 1v1');
        }
        if (n.type === 'treasure') foundTreasure = true;
        if (Array.isArray(n.payload?.enemyIds)) {
          if (n.payload.enemyIds.length >= 5) foundFiveEnemies = true;
          for (const eid of n.payload.enemyIds) {
            if (ENEMY_POOL[eid] && ENEMY_POOL[eid].isGeneric === false) {
              namedCounts.set(eid, (namedCounts.get(eid) || 0) + 1);
            }
          }
        }
      }
      for (const [eid, count] of namedCounts.entries()) {
        assert.ok(count <= 1, `Inimigo nomeado ${eid} apareceu ${count} vezes no mesmo mapa (ilha ${isl + 1})`);
      }
    }
  }
  assert.equal(foundTreasure, true, 'Mapas gerados devem conter nos de Bau de Tesouro');
  assert.equal(foundFiveEnemies, true, 'Mapas mais avancados devem escalar ate 5 adversarios');

  // 4) Akuma no Mi unicas e Venda na Taverna
  const fruitAdd1 = addFruitToBagUnique(run, 'bara_bara');
  const fruitAddDup = addFruitToBagUnique(run, 'bara_bara');
  assert.equal(fruitAdd1.ok, true);
  assert.equal(fruitAddDup.ok, false, 'Nao pode adicionar Akuma no Mi repetida na bolsa');
  const mockShopNode = { id: 'shop_test', payload: { shopTier: 2 } };
  const stockCheck = ensureShopStock(mockShopNode, ISLAND_LIST[1], run);
  assert.ok(!stockCheck.fruits.some((f) => f.id === 'bara_bara' || f.id === 'gomu_gomu'), 'Loja nao deve ofertar frutas ja possuidas');

  const berriesBeforeSell = run.berries;
  const sellFruitRes = sellBagItem(run, 'fruit', 0);
  assert.equal(sellFruitRes.ok, true);
  assert.equal(run.berries, berriesBeforeSell + sellFruitRes.earned);

  // 5) Cura comum nao revive desnorteado, Elixir revive
  recruitCharacter(run, 'zoro', 1);
  const zoro = run.crew[1];
  zoro.hp = 0;
  run.bag.consumables.carne_osso = 2;
  run.bag.consumables.elixir_reanimacao = 1;
  const failHeal = useConsumableOutOfBattle(run, 'carne_osso', zoro.uid);
  assert.equal(failHeal.ok, false, 'carne_osso nao pode reviver aliado com 0 HP');
  assert.equal(zoro.hp, 0, 'HP do aliado caido deve continuar 0');

  const okRevive = useConsumableOutOfBattle(run, 'elixir_reanimacao', zoro.uid);
  assert.equal(okRevive.ok, true, 'elixir_reanimacao deve reviver aliado com 0 HP');
  assert.ok(zoro.hp > 0, 'Aliado reanimado deve recuperar HP > 0');

  // 6) Evolucao de tecnica por nivel (mais exigente: Nv.10) e por pergaminho consumivel
  zoro.level = 3;
  zoro.xp = 0;
  zoro.moveTier = 0;
  grantXpToCrew(run, 180);
  assert.ok(zoro.level >= 4 && zoro.level < 10, 'Zoro deve estar entre Nv.4 e Nv.9');
  assert.equal(zoro.moveTier, 0, 'Nv.4 nao deve evoluir tecnica automaticamente agora');
  grantXpToCrew(run, 2500);
  assert.ok(zoro.level >= 10 && zoro.moveTier >= 1, 'Subir para Nv.10 deve evoluir a tecnica para estagio 1');
  run.bag.consumables.pergaminho_tecnica = 1;
  const tierBeforeScroll = zoro.moveTier;
  const scrollRes = useConsumableOutOfBattle(run, 'pergaminho_tecnica', zoro.uid);
  assert.equal(scrollRes.ok, true);
  assert.equal(zoro.moveTier, tierBeforeScroll + 1, 'Pergaminho de Tecnica deve evoluir golpe na bolsa');

  // 7) Disparo automatico de Bala de Canhao e Bomba de Fumaca + dano individual
  const runAutoTest = createNewRun('luffy', makeRng(9300));
  runAutoTest.bag.consumables.bala_canhao = 1;
  runAutoTest.bag.consumables.bomba_fumaca = 1;
  const bAuto2 = createBattleState(
    runAutoTest,
    ['marine_fist', 'marine_sword', 'marine_gun'],
    { tier: 'common', islandIndex: 0, rng: makeRng(9302) }
  );
  assert.ok(bAuto2.autoTriggersFired.includes('Bala de Canhão'), 'Bala de Canhao deve disparar automaticamente em lutas >= 3 inimigos');
  assert.ok(bAuto2.allies[0].damageDealt > 0, 'Deve contabilizar dano individual no pirata');

  // 8) awardIslandClearReward nao da XP duplo e entrega item unico sem duplicar
  const rew1 = awardIslandClearReward(run, 0);
  assert.equal(rew1.alreadyAwarded, false);
  assert.equal(rew1.xpGained, 0, 'Vitoria de ilha nao deve conceder XP duplo');
  assert.ok(rew1.itemId && (run.bag.consumables[rew1.itemId] || 0) >= 1, 'Vitoria de ilha deve conceder item');
  const rew2 = awardIslandClearReward(run, 0);
  assert.equal(rew2.alreadyAwarded, true);

  console.log('   OK: Recursos V3/V4 validados com sucesso.');
}

function testBacklineFormation() {
  console.log('10c. Testando formacao 3 Linha de Frente + 2 Retaguarda (alcance, cura, protecao e avanco)...');
  assert.equal(FRONT_LINE_SIZE, 3, 'FRONT_LINE_SIZE deve ser 3');
  assert.equal(BACK_LINE_SIZE, 2, 'BACK_LINE_SIZE deve ser 2');

  const run = createNewRun('zoro', makeRng(9600));
  run.berries = 1000;
  upgradeShip(run); // tier 1 (5 vagas)
  recruitCharacter(run, 'sanji', 2);
  recruitCharacter(run, 'coby', 2);
  recruitCharacter(run, 'yosaku', 2); // indice 3 -> melee sem fruta na retaguarda
  recruitCharacter(run, 'usopp', 2);  // indice 4 -> atirador na retaguarda

  const battle = createBattleState(
    run,
    ['marine_fist', 'marine_sword', 'marine_gun', 'marine_fist'],
    { tier: 'common', islandIndex: 0, rng: makeRng(9601) }
  );

  assert.equal(battle.allies[0].row, 'front');
  assert.equal(battle.allies[2].row, 'front');
  assert.equal(battle.allies[3].row, 'back');
  assert.equal(battle.allies[4].row, 'back');

  // Forcar velocidade para yosaku (melee na retaguarda) agir primeiro
  battle.allies.forEach((a) => { a.spd = 10; });
  battle.enemies.forEach((e) => { e.spd = 5; });
  battle.allies[3].spd = 99;
  battle.enemies[0].hp = Math.max(battle.enemies[0].hp, 200);
  battle.enemies[0].maxHp = Math.max(battle.enemies[0].maxHp, 200);
  battle.turnQueue = [battle.allies[3].uid, battle.allies[4].uid, battle.enemies[0].uid];

  const stepMeleeBack = stepBattle(battle);
  assert.equal(stepMeleeBack.actor.charId, 'yosaku');
  assert.equal(stepMeleeBack.backlineHold, true, 'Melee sem fruta na retaguarda nao deve atacar enquanto frente esta viva');
  assert.equal(stepMeleeBack.hits.length, 0);

  // Atirador na retaguarda (usopp) ataca normalmente
  const stepSniperBack = stepBattle(battle);
  assert.equal(stepSniperBack.actor.charId, 'usopp');
  assert.equal(Boolean(stepSniperBack.backlineHold), false);
  assert.ok(stepSniperBack.hits.length > 0 && stepSniperBack.hits[0].damage > 0, 'Atirador na retaguarda deve atacar');

  // Golpe melee inimigo (marine_fist) nao pode atingir retaguarda aliada enquanto ha frente viva
  const stepEnemyMelee = stepBattle(battle);
  assert.equal(stepEnemyMelee.actor.side, 'enemy');
  assert.ok(stepEnemyMelee.hits.every((h) => {
    const tgt = battle.allies.find((a) => a.uid === h.targetUid);
    return tgt?.row === 'front';
  }), 'Ataque melee inimigo nao pode atingir a retaguarda aliada');

  // Akuma no Mi de alcance (Gomu Gomu) permite atacar da retaguarda + Chopper motiva sem especial e cura apenas no Especial
  const run2 = createNewRun('luffy', makeRng(9650));
  run2.berries = 2000;
  upgradeShip(run2); // tier 1 (5 vagas)
  recruitCharacter(run2, 'zoro', 2);
  recruitCharacter(run2, 'sanji', 2);
  recruitCharacter(run2, 'coby', 2);
  recruitCharacter(run2, 'chopper', 2); // indice 3 -> Medico na retaguarda
  run2.crew.push(run2.crew.shift());    // move luffy (gomu_gomu) para indice 4 (retaguarda), chopper segue no indice 3 (retaguarda)
  run2.crew[0].hp = Math.max(1, run2.crew[0].maxHp - 40);
  const b2 = createBattleState(run2, ['marine_fist'], { tier: 'common', islandIndex: 0, rng: makeRng(9651) });
  const luffyUnit = b2.allies.find((a) => a.charId === 'luffy');
  const chopperUnit = b2.allies.find((a) => a.charId === 'chopper');
  assert.equal(luffyUnit.row, 'back');
  assert.equal(chopperUnit.row, 'back');
  b2.turnQueue = [luffyUnit.uid, chopperUnit.uid];

  const luffyStep = stepBattle(b2);
  assert.equal(Boolean(luffyStep.backlineHold), false);
  assert.ok(luffyStep.hits[0].damage > 0, 'Luffy (Gomu Gomu) deve atacar da retaguarda');

  const chopperStep = stepBattle(b2);
  assert.equal(chopperStep.hits[0].healAmount, 0, 'Medico sem Especial nao deve curar HP da retaguarda (apenas motivar)');

  // Especial do Chopper deve curar apenas os 2 aliados mais feridos e nunca a si mesmo
  const otherAllies = b2.allies.filter((a) => a.uid !== chopperUnit.uid);
  otherAllies[0].hp = Math.max(1, Math.round(otherAllies[0].maxHp * 0.25)); // mais ferido #1
  otherAllies[1].hp = Math.max(1, Math.round(otherAllies[1].maxHp * 0.40)); // mais ferido #2
  otherAllies[2].hp = Math.max(1, Math.round(otherAllies[2].maxHp * 0.70));
  otherAllies[3].hp = Math.max(1, Math.round(otherAllies[3].maxHp * 0.85));
  chopperUnit.hp = Math.max(1, Math.round(chopperUnit.maxHp * 0.10)); // Chopper ferido nao pode se auto-curar
  const chopperHpBefore = chopperUnit.hp;
  chopperUnit.will = 100;
  b2.turnQueue = [chopperUnit.uid];

  const chopperSpecialStep = stepBattle(b2);
  assert.equal(chopperSpecialStep.dmgKind, 'heal');
  assert.equal(chopperSpecialStep.hits.length, 2, 'Especial do Chopper deve curar exatamente 2 aliados');
  const healedUids = new Set(chopperSpecialStep.hits.map((h) => h.targetUid));
  assert.ok(!healedUids.has(chopperUnit.uid), 'Medico nunca pode se curar');
  const regenTick = (chopperSpecialStep.statusTicks || []).find((t) => t.uid === chopperUnit.uid && t.status === 'regen')?.healAmount || 0;
  assert.equal(chopperUnit.hp, chopperHpBefore + regenTick, 'Especial do Medico nao pode curar o proprio Medico');
  assert.ok(
    healedUids.has(otherAllies[0].uid) && healedUids.has(otherAllies[1].uid),
    'Especial do Chopper deve priorizar os 2 aliados mais feridos'
  );
  assert.ok(chopperSpecialStep.hits[0].healAmount > 0, 'Especial do Chopper deve curar os aliados');

  // Se toda a linha de frente cair, a retaguarda avanca automaticamente para front e passa a atacar
  b2.allies.filter((a) => a.row === 'front').forEach((a) => { a.hp = 0; });
  luffyUnit.spd = 99;
  b2.turnQueue = [luffyUnit.uid];
  stepBattle(b2);
  assert.equal(luffyUnit.row, 'front', 'Retaguarda deve avancar para Linha de Frente quando a frente cai');
  console.log('   OK: Formacao 3 Frente / 2 Retaguarda validada.');
}

function testBenchHalfXpAndThirdAttack() {
  console.log('10d. Testando 50% XP na reserva, 3o ataque de Akuma no Mi e AoE de chefes...');

  // 1) Reserva no navio recebe exatamente 50% de XP
  const runXp = createNewRun('luffy', makeRng(9700));
  runXp.berries = 3000;
  upgradeShip(runXp); // tier 1 (5 vagas)
  upgradeShip(runXp); // tier 2 (7 vagas)
  recruitCharacter(runXp, 'zoro', 1);
  recruitCharacter(runXp, 'sanji', 1);
  recruitCharacter(runXp, 'usopp', 1);
  recruitCharacter(runXp, 'nami', 1);
  recruitCharacter(runXp, 'coby', 1); // 6o membro vai para bench
  assert.equal(runXp.bench.length, 1);
  const xpEvents = grantXpToCrew(runXp, 40, { skipBench: false });
  const frontEv = xpEvents.find((e) => !e.isBench);
  const benchEv = xpEvents.find((e) => e.isBench);
  assert.ok(frontEv && benchEv, 'Deve retornar eventos de XP para frente e reserva');
  assert.equal(frontEv.xpGained, 40);
  assert.equal(benchEv.xpGained, 20, 'Reserva deve receber 50% do XP');

  // 2) Personagem na linha de frente com fruta alterna entre Ataque Basico e fruitMove; 3o ataque multi-alvo atinge 2 inimigos
  const runFruit = createNewRun('luffy', makeRng(9710)); // luffy tem gomu_gomu
  recruitCharacter(runFruit, 'zoro', 2);
  const zoroMember = runFruit.crew.find((m) => m.charId === 'zoro');
  runFruit.bag.fruits.push('hana_hana'); // hana_hana: target 'two', ranged: true
  const eatHana = eatDevilFruit(runFruit, zoroMember.uid, 'hana_hana');
  assert.equal(eatHana.ok, true, 'Zoro deve poder comer hana_hana');
  const bFruit = createBattleState(
    runFruit,
    [
      { id: 'marine_fist', level: 5 },
      { id: 'marine_sword', level: 5 },
      { id: 'marine_gun', level: 5 }
    ],
    { tier: 'common', islandIndex: 2, rng: makeRng(9711) }
  );
  const zoroUnit = bFruit.allies.find((a) => a.charId === 'zoro');
  const luffyUnit = bFruit.allies.find((a) => a.charId === 'luffy');
  assert.ok(luffyUnit.fruitMove && zoroUnit.fruitMove, 'Unidades com fruta devem carregar fruitMove');

  // Turno 1 de luffy (basico), Turno 2 de luffy (fruitMove)
  luffyUnit.will = 0;
  bFruit.turnQueue = [luffyUnit.uid];
  const turn1 = stepBattle(bFruit);
  assert.equal(turn1.moveName, luffyUnit.basicMove.name, '1o turno nao-especial usa golpe basico');

  luffyUnit.will = 0;
  bFruit.turnQueue = [luffyUnit.uid];
  const turn2 = stepBattle(bFruit);
  assert.equal(turn2.moveName, luffyUnit.fruitMove.name, '2o turno nao-especial alterna para ataque da Akuma no Mi');

  // Garante pelo menos 2 inimigos vivos para validar multi-alvo de hana_hana
  bFruit.enemies.forEach((e) => { e.hp = e.maxHp; });
  zoroUnit.will = 0;
  zoroUnit.basicTurnCount = 1; // proximo turno dispara fruitMove
  bFruit.turnQueue = [zoroUnit.uid];
  const zoroFruitTurn = stepBattle(bFruit);
  assert.equal(zoroFruitTurn.moveName, zoroUnit.fruitMove.name);
  assert.equal(new Set(zoroFruitTurn.hits.map((h) => h.targetUid)).size, 2, 'hana_hana fruitMove deve atingir 2 inimigos');

  // 3) Boss nao-frutado possui areaMove e pode atacar em area
  assert.ok(ENEMY_POOL.arlong.areaMove && ENEMY_POOL.arlong.areaMove.target === 'all', 'Arlong deve possuir areaMove');
  const bBoss = createBattleState(runFruit, ['arlong'], { tier: 'boss', islandIndex: 4, rng: makeRng(9715) });
  const arlongBoss = bBoss.enemies[0];
  arlongBoss.will = 0;
  arlongBoss.basicTurnCount = 1;
  bBoss.turnQueue = [arlongBoss.uid];
  const bossStep = stepBattle(bBoss);
  assert.equal(bossStep.moveName, ENEMY_POOL.arlong.areaMove.name, 'Boss deve executar seu golpe em area');
  assert.ok(bossStep.hits.length >= 2, 'Ataque em area do boss deve atingir multiplos aliados');

  console.log('   OK: 50% XP reserva, fruitMove alternado + AoE e areaMove de chefe validados.');
}

function testV5ShipAndModes() {
  console.log('10e. Testando Sistema de Navio (5->7->9->11->14, estacoes, conves neutro), Equipamento Duplo e Modo Mayhem...');

  // 1) Canoa inicial limita tripulacao em 3 e bloqueia 4o antes do upgrade
  const runShip = createNewRun('luffy', makeRng(9800));
  assert.equal(getShipCapacity(runShip), 3);
  recruitCharacter(runShip, 'zoro', 1);
  recruitCharacter(runShip, 'sanji', 1);
  const fullRes = recruitCharacter(runShip, 'nami', 1);
  assert.equal(fullRes.ok, false);
  assert.equal(fullRes.shipFull, true, 'Deve sinalizar shipFull com 3/3 na Canoa inicial');

  // Substituicao funciona com navio cheio
  const sanjiUid = runShip.crew[2].uid;
  const repRes = replaceCrewMember(runShip, sanjiUid, 'nami', 2);
  assert.equal(repRes.ok, true, 'replaceCrewMember deve substituir com navio cheio');
  assert.equal(getTotalCrewCount(runShip), 3);
  assert.ok(runShip.crew.some((m) => m.charId === 'nami'));

  // Upgrade em cadeia ate Nau Lendaria (15 vagas)
  runShip.berries = 100000;
  const expectedCaps = [5, 6, 8, 9, 11, 13, 15];
  for (const cap of expectedCaps) {
    const up = upgradeShip(runShip);
    assert.equal(up.ok, true);
    assert.equal(getShipCapacity(runShip), cap, `Navio deve ampliar para ${cap} vagas`);
  }
  const cust = customizeShip(runShip, { name: 'Sunny D. Test', figurehead: 'dragon' });
  assert.equal(cust.ok, true);
  assert.equal(runShip.ship.name, 'Sunny D. Test');
  assert.equal(runShip.ship.figurehead, 'dragon');

  // Re-adiciona sanji para testar estacao no navio
  recruitCharacter(runShip, 'sanji', 2);
  recruitCharacter(runShip, 'usopp', 2);
  recruitCharacter(runShip, 'chopper', 2);

  // 2) Alocacao automatica em cabine + movimentacao manual + conves neutro (pinNeutralDeck)
  const recSanjiBench = runShip.crew.find((m) => m.charId === 'sanji');
  swapCrewMember(runShip, recSanjiBench.uid, runShip.crew[0].uid); // apenas testa estacao com novo reserva
  const recBenchMate = recruitCharacter(runShip, 'coby', 2);
  assert.equal(recBenchMate.ok, true);
  assert.equal(recBenchMate.slot, 'bench');
  const cobyUid = recBenchMate.member.uid;
  const assignedStations = Object.values(runShip.ship.assignments || {});
  assert.ok(assignedStations.includes(cobyUid), 'Reserva recem-chegado deve ser alocado automaticamente se houver cabine livre');
  const bonusesWithStation = getShipStationBonuses(runShip);
  assert.ok(bonusesWithStation.activeStations.length >= 1, 'Estacao ocupada deve gerar bonus de navio');

  // Pin no Conves Neutro remove de todas as cabines e resiste ao autoAssign
  const pinRes = assignBenchToStation(runShip, cobyUid, null);
  assert.equal(pinRes.ok, true);
  assert.equal(recBenchMate.member.pinNeutralDeck, true);
  autoAssignShipStations(runShip);
  assert.ok(!Object.values(runShip.ship.assignments).includes(cobyUid), 'Pirata no Conves Neutro nao pode ser puxado pelo autoAssign');

  // Alocar manualmente na Cozinha limpa pinNeutralDeck
  const manualKitchen = assignBenchToStation(runShip, cobyUid, 'kitchen');
  assert.equal(manualKitchen.ok, true);
  assert.equal(recBenchMate.member.pinNeutralDeck, false);
  assert.equal(runShip.ship.assignments.kitchen, cobyUid);

  // 3) Equipamento duplo (weaponId + armorId simultaneos)
  const zoro = runShip.crew.find((m) => m.charId === 'zoro');
  runShip.bag.equips.push('wado_ichimonji', 'bandana_pirata');
  const eqW = equipItemToMember(runShip, zoro.uid, 'wado_ichimonji', 'weapon');
  const eqA = equipItemToMember(runShip, zoro.uid, 'bandana_pirata', 'armor');
  assert.equal(eqW.ok, true);
  assert.equal(eqA.ok, true);
  assert.equal(zoro.weaponId, 'wado_ichimonji');
  assert.equal(zoro.armorId, 'bandana_pirata');
  const zoroDualStats = computeCharacterStats(zoro, runShip.crew, runShip.bench, runShip);
  assert.ok(zoroDualStats.atk > 0 && zoroDualStats.def > 0, 'Arma e vestimenta devem somar juntas');

  // 4) Modo Mayhem: 3 iniciais aleatorios validos e candidatos livremente desde ilha 1
  const tri = rollMayhemStarters(makeRng(9850));
  assert.equal(tri.length, 3);
  assert.equal(new Set(tri).size, 3);
  tri.forEach((id) => assert.ok(CREW_POOL[id], `Starter Mayhem valido: ${id}`));

  const mayhemRun = createNewRun(tri[0], makeRng(9851), { mode: 'mayhem' });
  assert.equal(mayhemRun.mode, 'mayhem');
  const mayhemCands = getRecruitCandidates(mayhemRun, 12, makeRng(9852));
  assert.ok(mayhemCands.some((c) => c.mayhemOnly), 'Modo Mayhem deve liberar personagens Mayhem desde a ilha 1');

  // 5) Jinbe Timoneiro, novos Medicos (Kaya & Dra. Kureha), teto de cura do Chopper e Defesa/Quebra do Navio
  assert.equal(CREW_POOL.jinbe.role, 'Timoneiro');
  assert.equal(CREW_POOL.kaya.role, 'Médico');
  assert.equal(CREW_POOL.kureha.role, 'Médico');
  assert.ok(STORY_CREW_IDS.includes('kaya') && STORY_CREW_IDS.includes('kureha'));

  const defTestRun = createNewRun('luffy', makeRng(9860));
  defTestRun.berries = 20000;
  upgradeShip(defTestRun); // tier 1 (5)
  upgradeShip(defTestRun); // tier 2 (6)
  upgradeShip(defTestRun); // tier 3 (8)
  upgradeShip(defTestRun); // tier 4 (9, abre helm)
  recruitCharacter(defTestRun, 'zoro', 3);
  recruitCharacter(defTestRun, 'sanji', 3);
  recruitCharacter(defTestRun, 'usopp', 3);
  recruitCharacter(defTestRun, 'kaya', 3);
  const defEmpty = computeShipDefense(defTestRun);
  assert.equal(defEmpty.defenderCount, 0);

  const recJinbe = recruitCharacter(defTestRun, 'jinbe', 5);
  assert.equal(recJinbe.ok, true);
  assert.equal(recJinbe.slot, 'bench');
  assignBenchToStation(defTestRun, recJinbe.member.uid, 'helm');
  const synHelm = computeCrewSynergies(defTestRun.crew, defTestRun.bench);
  assert.equal(synHelm.helmsman, true, 'Jinbe deve ativar sinergia helmsman');
  assert.equal(isEquipAffinityMatch('jinbe', 'manoplas_ferro'), true, 'Jinbe Timoneiro mantem afinidade com equipamentos de Lutador');
  const defWithJinbe = computeShipDefense(defTestRun);
  assert.ok(defWithJinbe.mitigationPct > defEmpty.mitigationPct, 'Timoneiro no Leme deve elevar mitigacao do casco');

  defTestRun.bag.equips.push('capa_marinha');
  equipItemToMember(defTestRun, recJinbe.member.uid, 'capa_marinha', 'armor');
  const defEquipped = computeShipDefense(defTestRun);
  assert.ok(defEquipped.defensePower > defWithJinbe.defensePower, 'Fortalecer defensores no navio deve aumentar defesa do casco');

  // Quebra do casco e reparo
  const shipSt = ensureShipState(defTestRun);
  shipSt.hp = 2;
  defTestRun.berries = 2500;
  defTestRun.bag.consumables.carne_osso = 2;
  const bHull = createBattleState(defTestRun, [{ id: 'marine_fist', level: 1 }], { rng: makeRng(9861), tier: 'elite' });
  runAutoBattle(bHull, 'smart', 30);
  const finHull = finalizeBattleToRun(defTestRun, bHull);
  assert.equal(finHull.shipReport.shipBroken, true, 'Casco chegando a 0 deve disparar shipBroken');
  assert.ok(finHull.shipReport.losses.length >= 1, 'Quebra de casco deve gerar perdas');
  assert.ok(shipSt.hp > 0 && shipSt.hp < shipSt.maxHp, 'Apos quebrar, casco fica parcialmente reparado para reparo posterior');
  const repCost = getShipRepairCost(defTestRun);
  assert.ok(repCost > 0);
  const repHull = repairShipHull(defTestRun);
  assert.equal(repHull.ok, true);
  assert.equal(shipSt.hp, shipSt.maxHp);

  // Teto de cura do Chopper + fadiga (sem imortalidade)
  const healRun = createNewRun('luffy', makeRng(9870));
  recruitCharacter(healRun, 'chopper', 10);
  healRun.crew[0].hp = Math.round(healRun.crew[0].maxHp * 0.15);
  const bHeal = createBattleState(healRun, [{ id: 'arlong', level: 12 }], { rng: makeRng(9871) });
  const luffyUnit = bHeal.allies[0];
  const chopperUnit = bHeal.allies[1];
  luffyUnit.hp = Math.max(1, Math.round(luffyUnit.maxHp * 0.10));
  chopperUnit.will = 100;
  const hpBefore1 = luffyUnit.hp;
  stepBattle(bHeal, { actorUid: chopperUnit.uid, type: 'special' });
  const healed1 = luffyUnit.hp - hpBefore1;
  assert.ok(healed1 <= Math.ceil(luffyUnit.maxHp * 0.20) + 1, `Cura por uso deve respeitar teto de 20% maxHp (curou ${healed1}/${luffyUnit.maxHp})`);

  // 6) Wave 2: Bepo, novos Medicos (Ivankov, Mansherry, Doc Q), Yonkous, Almirantes e Visitantes Grand Line
  const wave2Checks = [
    ['bepo', 'Navegador', 'Rara', null],
    ['mansherry', 'Médico', 'Épica', 'chiyu_chiyu'],
    ['ivankov', 'Médico', 'Ultra Rara', 'horu_horu'],
    ['doc_q', 'Médico', 'Rara', 'shiku_shiku'],
    ['hody', 'Timoneiro', 'Rara', null],
    ['dragon', 'Timoneiro', 'Lendária', null],
    ['blackbeard', 'Lutador', 'Lendária', 'yami_yami'],
    ['big_mom', 'Lutador', 'Lendária', 'soru_soru'],
    ['katakuri', 'Lutador', 'Ultra Rara', 'mochi_mochi'],
    ['sengoku', 'Lutador', 'Lendária', 'hito_hito_daibutsu'],
    ['fujitora', 'Espadachim', 'Lendária', 'zushi_zushi'],
    ['oden', 'Espadachim', 'Lendária', null],
    ['kuma', 'Lutador', 'Ultra Rara', 'nikyu_nikyu'],
    ['magellan', 'Atirador', 'Ultra Rara', 'doku_doku'],
    ['caesar', 'Atirador', 'Épica', 'gasu_gasu'],
    ['cavendish', 'Espadachim', 'Épica', null],
    ['jozu', 'Lutador', 'Épica', 'kira_kira'],
    ['killer', 'Espadachim', 'Épica', null]
  ];
  for (const [id, role, rarity, fruitId] of wave2Checks) {
    const ch = CREW_POOL[id];
    assert.ok(ch, `Wave 2 ausente em CREW_POOL: ${id}`);
    assert.equal(ch.role, role, `${id}.role deve ser ${role}`);
    assert.equal(ch.rarity, rarity, `${id}.rarity deve ser ${rarity}`);
    if (fruitId) {
      assert.equal(ch.nativeFruitId, fruitId, `${id}.nativeFruitId deve ser ${fruitId}`);
    }
    assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'sprites', `${id}.png`)), `Sprite ausente: ${id}.png`);
  }

  // Visitantes da Grand Line no Modo Historia (Ilha 7+)
  const glRun = createNewRun('luffy', makeRng(9880));
  glRun.islandIndex = 7;
  let foundVisitor = false;
  for (let i = 0; i < 40; i += 1) {
    const cands = getRecruitCandidates(glRun, 3, makeRng(9900 + i));
    if (cands.some((c) => c.mayhemOnly)) {
      foundVisitor = true;
      break;
    }
  }
  assert.ok(foundVisitor, 'Modo Historia na Grand Line (ilha 7+) deve permitir encontrar visitantes como Mihawk/Yonkous/Law/Bepo');

  console.log('   OK: Navio, Estacoes, Conves Neutro, Equipamento Duplo e Modo Mayhem validados.');
}

function testV6ChronicleCustomMode() {
  console.log('15. Testando Modo Crônica (assets, grafo 26 ilhas, Marinha sem fogo amigo, capturas, 6 classes, guarda-roupa)...');

  // 1) Assets customizer, anchors, cartas náuticas e navios da Marinha
  for (const [k, relPath] of Object.entries(CUSTOMIZER_SHEETS)) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, relPath)), `CUSTOMIZER_SHEETS.${k} ausente: ${relPath}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'customizer', 'anchors.json')), 'anchors.json ausente');
  for (const [k, relPath] of Object.entries(WORLD_CHARTS)) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, relPath)), `WORLD_CHARTS.${k} ausente: ${relPath}`);
  }
  for (const [k, relPath] of Object.entries(MARINE_SHIP_SPRITES)) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, relPath)), `MARINE_SHIP_SPRITES.${k} ausente: ${relPath}`);
  }

  // 2) Alcançabilidade BFS a partir de shells_town cobre todas as 26 ilhas
  const visited = new Set(['shells_town']);
  const queue = ['shells_town'];
  while (queue.length > 0) {
    const cur = queue.shift();
    const node = WORLD_NODES[cur];
    assert.ok(node, `Nó ausente em WORLD_NODES: ${cur}`);
    for (const nextId of node.neighbors || []) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        queue.push(nextId);
      }
    }
  }
  assert.equal(visited.size, 26, `BFS deve alcançar todas as 26 ilhas (alcançou ${visited.size})`);

  // 3) 26 ilhas × 5 seeds = 130 mapas na rota Marinha: ZERO inimigos Marinha/GM
  for (let idx = 0; idx < ISLAND_LIST.length; idx += 1) {
    const rawIsl = ISLAND_LIST[idx];
    const san = getMarineSanitizedIsland(rawIsl);
    assert.equal(isEnemyMarineOrWG(san.bossId), false, `bossId sanitizado ainda é Marinha/GM em ${rawIsl.id}: ${san.bossId}`);
    for (const encList of [san.earlyEncounters || [], san.commonEncounters || [], san.eliteEncounters || [], [san.bossEncounter || []]]) {
      for (const enc of encList) {
        for (const eid of enc) {
          assert.equal(isEnemyMarineOrWG(eid), false, `Encontro sanitizado vazou Marinha/GM em ${rawIsl.id}: ${eid}`);
        }
      }
    }
    for (let s = 0; s < 5; s += 1) {
      const m = generateIslandMap(idx, makeRng(12000 + idx * 100 + s), { faction: 'marine', effectiveIslandIndex: idx });
      for (const n of m.nodes) {
        if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss') {
          for (const eid of n.payload?.enemyIds || []) {
            assert.equal(isEnemyMarineOrWG(eid), false, `Mapa Marinha (${rawIsl.id} seed=${s} node=${n.id}) vazou Marinha/GM: ${eid}`);
          }
        }
      }
    }
  }

  try {
    // 4) Capturas remuneradas da Marinha, promoção até Capitão e bônus de patente
    const marRun = createNewRun('custom_hero', makeRng(15001), {
      mode: 'chronicle',
      protagonist: {
        name: 'Kaito Test',
        epithet: 'Justiça',
        faction: 'marine',
        classId: 'espadachim',
        type: 'DEX',
        appearance: { ...DEFAULT_PROTAGONIST_APPEARANCE, weaponId: getWeaponIdForClass('espadachim', 0) }
      }
    });
    assert.equal(marRun.mode, 'chronicle');
    assert.equal(marRun.faction, 'marine');
    const heroMember = marRun.crew[0];
    const statsBeforePromo = computeCharacterStats(heroMember, { crew: marRun.crew, bench: marRun.bench });

    const capBattle = createBattleState(marRun, ['alvida_iron', 'buggy_thug'], { islandIndex: 0, rng: makeRng(15002) });
    // Garantir vitória rápida para testar pagamento de captura
    capBattle.allies[0].atk = 9999;
    capBattle.allies[0].spd = 9999;
    runAutoBattle(capBattle, 40);
    assert.equal(capBattle.winner, 'allies', 'Batalha de captura deve terminar com vitória dos aliados');
    const fin = finalizeBattleToRun(marRun, capBattle);
    assert.ok(fin.captureReport && fin.captureReport.totalCaptureBerries > 0, 'Marinha deve receber Berries por captura');
    assert.ok(fin.captureReport.totalRenown > 0, 'Marinha deve receber Renome por captura');
    assert.ok(marRun.capturedPirates.length >= 2, 'capturedPirates deve registrar os piratas derrotados');

    // Promoção até Capitão (índice 6) -> desbloqueia coat_marine_justice e aumenta atributos
    const captainRank = MARINE_RANKS[6];
    assert.equal(captainRank.title, 'Capitão', 'Rank[6] deve ser Capitão');
    const needed = Math.max(0, captainRank.minRenown - (marRun.marineRenown || 0));
    const promo = applyMarineRenown(marRun, needed);
    assert.equal(promo.promoted, true, 'Deve promover ao alcançar renome de Capitão');
    assert.equal(getMarineRankForRenown(marRun.marineRenown).index >= 6, true, 'Patente deve ser >= Capitão');
    assert.ok(marRun.wardrobe.ownedIds.includes('coat_marine_justice'), 'Capitão deve desbloquear coat_marine_justice');

    heroMember.marineRankBonusPct = getMarineRankForRenown(marRun.marineRenown).statBonusPct;
    const statsAfterPromo = computeCharacterStats(heroMember, { crew: marRun.crew, bench: marRun.bench });
    assert.ok(statsAfterPromo.atk > statsBeforePromo.atk, 'Promoção de patente deve elevar ATQ via marineRankBonusPct');
    assert.ok(statsAfterPromo.maxHp > statsBeforePromo.maxHp, 'Promoção de patente deve elevar HP via marineRankBonusPct');

    // 5) Recrutamento filtrado por facção + viagem não-linear
    const pirateCands = new Set();
    for (let i = 0; i < 15; i += 1) {
      for (const c of getRecruitCandidates(marRun, 4, makeRng(15200 + i))) {
        pirateCands.add(c.id);
      }
    }
    assert.ok(pirateCands.size > 0, 'Rota Marinha deve encontrar recrutas elegíveis');

    const worldDone = markWorldIslandConquered(marRun, 'shells_town');
    assert.equal(worldDone.ok, true);
    assert.equal(worldDone.firstTime, true);
    const available = getAvailableWorldIslandIds(marRun.world);
    assert.ok(available.includes('orange_town'), 'Após Shells Town, Orange Town deve estar acessível');
    assert.ok(available.includes('syrup_village'), 'Após Shells Town, Syrup Village deve estar acessível');
    const sailOrange = travelToWorldIsland(marRun, 'orange_town', makeRng(15300));
    assert.equal(sailOrange.ok, true);
    assert.equal(marRun.world.currentIslandId, 'orange_town');
    const sailSyrup = travelToWorldIsland(marRun, 'syrup_village', makeRng(15301));
    assert.equal(sailSyrup.ok, true);
    assert.equal(marRun.world.currentIslandId, 'syrup_village');

    // 6) Todas as 6 classes: criação, shortSummary conciso, moveTree 5 tiers, batalha auto, compra de cosmético e save/load
    assert.ok(DEFAULT_PROTAGONIST_APPEARANCE.bottomColorId, 'DEFAULT_PROTAGONIST_APPEARANCE deve ter bottomColorId');
    assert.notEqual(
      DEFAULT_PROTAGONIST_APPEARANCE.bottomColorId,
      DEFAULT_PROTAGONIST_APPEARANCE.primaryColorId,
      'bottomColorId padrão deve contrastar com primaryColorId'
    );
    for (let ci = 0; ci < PROTAGONIST_CLASS_LIST.length; ci += 1) {
      const cls = PROTAGONIST_CLASS_LIST[ci];
      assert.ok(
        typeof cls.shortSummary === 'string' && cls.shortSummary.trim().length > 0 && cls.shortSummary.length <= 48,
        `Classe ${cls.id} deve ter shortSummary não vazio (<= 48 chars)`
      );
      assert.equal(cls.moveTree.length, 5, `Classe ${cls.id} deve ter moveTree de 5 tiers`);
      const cRun = createNewRun('custom_hero', makeRng(16000 + ci), {
        mode: 'chronicle',
        protagonist: {
          name: `Heroi ${cls.id}`,
          epithet: cls.name,
          faction: 'pirate',
          classId: cls.id,
          type: cls.defaultType,
          appearance: { ...DEFAULT_PROTAGONIST_APPEARANCE, weaponId: getWeaponIdForClass(cls.id, 0) }
        }
      });
      const b = createBattleState(cRun, ['mountain_bandit'], { islandIndex: 0, rng: makeRng(16100 + ci) });
      const resBattle = runAutoBattle(b, 60);
      assert.ok(resBattle.winner === 'allies' || resBattle.winner === 'enemies' || b.turns > 0, `Batalha da classe ${cls.id} deve executar sem erro`);

      cRun.berries = 2000;
      const buyRes = buyWardrobeItem(cRun, 'hat_straw_hat');
      assert.equal(buyRes.ok, true, `Compra no alfaiate deve funcionar para classe ${cls.id}`);
      assert.ok(cRun.berries < 2000, 'Berries devem ser descontados na compra de roupa');
      assert.equal(cRun.protagonist.appearance.hatId, 'hat_straw_hat');

      const appRes = updateProtagonistAppearance(cRun, { hairColorId: 'azul_noite', bottomColorId: 'preto' });
      assert.equal(appRes.ok, true);
      assert.equal(cRun.protagonist.appearance.hairColorId, 'azul_noite');
      assert.equal(cRun.protagonist.appearance.bottomColorId, 'preto');
    }

    // 7) Persistência saveChronicleRun / loadChronicleRun (inclui bottomColorId)
    updateProtagonistAppearance(marRun, { bottomColorId: 'preto' });
    withMockLocalStorage(() => {
      assert.equal(saveChronicleRun(marRun), true);
      const loaded = loadChronicleRun();
      assert.ok(loaded, 'loadChronicleRun deve restaurar save');
      assert.equal(loaded.mode, 'chronicle');
      assert.equal(loaded.faction, 'marine');
      assert.equal(loaded.protagonist.name, 'Kaito Test');
      assert.equal(loaded.protagonist.appearance.bottomColorId, 'preto');
      assert.equal(loaded.world.currentIslandId, 'syrup_village');
      assert.ok(loaded.wardrobe.ownedIds.includes('coat_marine_justice'));
      clearChronicleRun();
      assert.equal(loadChronicleRun(), null);
    });
  } finally {
    clearCustomHeroTemplate();
  }

  assert.equal(CREW_POOL.custom_hero, undefined, 'clearCustomHeroTemplate deve remover custom_hero do CREW_POOL');
  console.log('   OK: Modo Crônica validado (130 mapas Marinha limpos, 26 ilhas alcançáveis, capturas, promoções, 6 classes, alfaiate e save).');
}

function testManualHeroBattleControls() {
  console.log('16. Testando controles manuais do herói, tacticalMove e preview exato de alvos...');

  // 1) Todas as 6 classes possuem tacticalMove válido
  for (const cls of PROTAGONIST_CLASS_LIST) {
    assert.ok(cls.tacticalMove, `Classe ${cls.id} deve ter tacticalMove`);
    assert.ok(cls.tacticalMove.name, `${cls.id}.tacticalMove deve ter name`);
    assert.ok(cls.tacticalMove.dmgKind, `${cls.id}.tacticalMove deve ter dmgKind`);
    assert.ok(typeof cls.tacticalMove.power === 'number' && cls.tacticalMove.power > 0, `${cls.id}.tacticalMove.power inválido`);
    assert.ok(cls.tacticalMove.target, `${cls.id}.tacticalMove deve ter target`);
    assert.ok(typeof cls.tacticalMove.cooldown === 'number' && cls.tacticalMove.cooldown >= 1, `${cls.id}.tacticalMove.cooldown inválido`);
  }

  try {
    // 2) Lutador (front): preview e execução atingem exatamente a linha de frente; básico bloqueia retaguarda
    const lutRun = createNewRun('custom_hero', makeRng(21001), {
      mode: 'chronicle',
      protagonist: { name: 'Luta', classId: 'lutador', faction: 'pirate', type: 'STR' }
    });
    const bLut = createBattleState(lutRun, ['marine_fist', 'marine_sword', 'marine_fist', 'marine_gun'], { rng: makeRng(21002) });
    const heroLut = bLut.allies[0];
    bLut.turnQueue = [heroLut.uid, ...bLut.enemies.map((e) => e.uid)];
    const lutActions = getHeroAvailableActions(bLut, heroLut);
    assert.ok(lutActions.some((a) => a.id === 'basic' && a.usable), 'basic deve estar disponível');
    assert.ok(lutActions.some((a) => a.id === 'tactical' && a.usable), 'tactical deve estar disponível no turno 1');
    assert.ok(lutActions.some((a) => a.id === 'special' && !a.usable), 'special deve iniciar bloqueado (<100 Vontade)');

    const frontFoes = bLut.enemies.filter((e) => e.row === 'front');
    const backFoes = bLut.enemies.filter((e) => e.row === 'back');
    assert.ok(frontFoes.length >= 2 && backFoes.length >= 1, 'Setup precisa de frente e retaguarda');

    const basicPrev = previewActionTargets(bLut, heroLut, 'basic', backFoes[0].uid);
    assert.deepEqual(basicPrev.validTargetUids.sort(), frontFoes.map((e) => e.uid).sort(), 'Melee basic só pode mirar frente');
    assert.deepEqual(basicPrev.outOfRangeUids.sort(), backFoes.map((e) => e.uid).sort(), 'Retaguarda deve constar em outOfRangeUids');

    const frontPrev = previewActionTargets(bLut, heroLut, 'tactical');
    assert.deepEqual(frontPrev.affectedUids.sort(), frontFoes.map((e) => e.uid).sort(), 'Onda de Choque deve prever toda a linha de frente');
    const frontStep = stepBattle(bLut, { type: 'tactical' });
    assert.equal(frontStep.moveName, 'Onda de Choque');
    assert.deepEqual(frontStep.targets.map((t) => t.uid).sort(), frontPrev.affectedUids.sort(), 'Targets atingidos devem bater 100% com o preview');
    assert.equal(heroLut.tacticalCooldown, 1, 'Cooldown tático deve iniciar em 1 após uso');

    // Cooldown tick: 1 turno básico baixa recarga de 1 para 0
    bLut.turnQueue = [heroLut.uid];
    const cdActions1 = getHeroAvailableActions(bLut, heroLut);
    assert.equal(cdActions1.find((a) => a.id === 'tactical').usable, false, 'Tático deve estar em recarga no turno seguinte');
    stepBattle(bLut, { type: 'basic', targetUid: frontFoes[0].uid });
    assert.equal(heroLut.tacticalCooldown, 0, 'Cooldown deve voltar a 0 após 1 turno básico');
    assert.equal(getHeroAvailableActions(bLut, heroLut).find((a) => a.id === 'tactical').usable, true, 'Tático deve ficar pronto novamente');

    // 3) Atirador (ranged two): alcança retaguarda e preview === execução
    const atiRun = createNewRun('custom_hero', makeRng(21003), {
      mode: 'chronicle',
      protagonist: { name: 'Mira', classId: 'atirador', faction: 'pirate', type: 'QCK' }
    });
    const bAti = createBattleState(atiRun, ['marine_fist', 'marine_sword', 'marine_fist', 'marine_gun'], { rng: makeRng(21004) });
    const heroAti = bAti.allies[0];
    bAti.turnQueue = [heroAti.uid];
    const atiBack = bAti.enemies.find((e) => e.row === 'back');
    const atiPrev = previewActionTargets(bAti, heroAti, 'tactical', atiBack.uid);
    assert.equal(atiPrev.outOfRangeUids.length, 0, 'Atirador ranged não deve ter inimigos fora de alcance');
    assert.equal(atiPrev.affectedUids.length, 2, 'Rajada Dupla deve prever exatamente 2 alvos');
    assert.equal(atiPrev.primaryTargetUid, atiBack.uid, 'Alvo primário deve ser o backline clicado');
    const atiStep = stepBattle(bAti, { type: 'tactical', targetUid: atiBack.uid });
    assert.deepEqual(atiStep.targets.map((t) => t.uid), atiPrev.affectedUids, '2 alvos de Rajada Dupla devem bater exatamente com o preview');

    // 4) Navegador (all): atinge frente + retaguarda
    const navRun = createNewRun('custom_hero', makeRng(21005), {
      mode: 'chronicle',
      protagonist: { name: 'Vento', classId: 'navegador', faction: 'pirate', type: 'INT' }
    });
    const bNav = createBattleState(navRun, ['marine_fist', 'marine_sword', 'marine_fist', 'marine_gun'], { rng: makeRng(21006) });
    const heroNav = bNav.allies[0];
    bNav.turnQueue = [heroNav.uid];
    const navPrev = previewActionTargets(bNav, heroNav, 'tactical');
    assert.equal(navPrev.affectedUids.length, bNav.enemies.length, 'Rajada de Vento deve atingir todos os inimigos');
    const navStep = stepBattle(bNav, { type: 'tactical' });
    assert.deepEqual(navStep.targets.map((t) => t.uid).sort(), navPrev.affectedUids.sort());

    // 5) Médico (single_ally): desabilitado solo; com aliado ferido, cura exatamente o aliado escolhido (nunca si mesmo)
    const medRun = createNewRun('custom_hero', makeRng(21007), {
      mode: 'chronicle',
      protagonist: { name: 'Doc', classId: 'medico', faction: 'pirate', type: 'PSY' }
    });
    const bMedSolo = createBattleState(medRun, ['marine_fist'], { rng: makeRng(21008) });
    const soloHero = bMedSolo.allies[0];
    const soloActions = getHeroAvailableActions(bMedSolo, soloHero);
    assert.equal(soloActions.find((a) => a.id === 'tactical').usable, false, 'Médico solo não pode usar Curativo de Campo em si mesmo');

    medRun.crew.push(createCrewMember('zoro', 1));
    medRun.crew.push(createCrewMember('nami', 1));
    const bMed = createBattleState(medRun, ['marine_fist', 'marine_sword'], { rng: makeRng(21009) });
    const medHero = bMed.allies[0];
    const zoroAlly = bMed.allies[1];
    const namiAlly = bMed.allies[2];
    zoroAlly.hp = Math.max(1, Math.floor(zoroAlly.maxHp * 0.4));
    namiAlly.hp = Math.max(1, Math.floor(namiAlly.maxHp * 0.5));
    bMed.turnQueue = [medHero.uid];
    const medPrev = previewActionTargets(bMed, medHero, 'tactical', namiAlly.uid);
    assert.ok(!medPrev.validTargetUids.includes(medHero.uid), 'Médico não pode ser alvo da própria cura');
    assert.deepEqual(medPrev.affectedUids, [namiAlly.uid], 'Deve prever exatamente o aliado selecionado (Nami)');
    const namiHpBefore = namiAlly.hp;
    const medStep = stepBattle(bMed, { type: 'tactical', targetUid: namiAlly.uid });
    assert.deepEqual(medStep.targets.map((t) => t.uid), [namiAlly.uid], 'Deve curar exatamente o aliado selecionado');
    assert.ok(namiAlly.hp > namiHpBefore, 'HP do aliado selecionado deve aumentar');
  } finally {
    clearCustomHeroTemplate();
  }

  console.log('   OK: Controles manuais do herói, 6 tacticalMoves, preview === execução e recarga validados.');
}

function testV10Features() {
  console.log('17. Testando recursos v10 (Revisita, 5 Skills/Esp. Akuma, Transforms, Shichibukai, Bosses, Forja/Status/Pontos e Raid Imu)...');

  // 1) Revisita drástica de ilhas
  const revRun = createNewRun('custom_hero', makeRng(31001), {
    mode: 'chronicle',
    protagonist: { name: 'Viajante', classId: 'lutador', faction: 'pirate', type: 'STR' }
  });
  try {
    assert.equal(getIslandRevisitCount(revRun.world, 'shells_town'), 0);
    const prof0 = getRevisitDifficultyProfile(0);
    const prof1 = getRevisitDifficultyProfile(1);
    const prof2 = getRevisitDifficultyProfile(2);
    assert.ok(prof1.levelBonus > prof0.levelBonus && prof2.levelBonus > prof1.levelBonus);
    assert.ok(prof1.hakiBonus >= 1 && prof2.hakiBonus >= 2);

    const b0 = createBattleState(revRun, ['morgan', 'marine_sword'], { tier: 'boss', islandIndex: 0, revisitCount: 0, rng: makeRng(31002) });
    const b1 = createBattleState(revRun, ['morgan', 'marine_sword'], { tier: 'boss', islandIndex: 0, revisitCount: 1, rng: makeRng(31002) });
    const b2 = createBattleState(revRun, ['morgan', 'marine_sword'], { tier: 'boss', islandIndex: 0, revisitCount: 2, rng: makeRng(31002) });
    assert.ok(b1.enemies[0].level > b0.enemies[0].level && b2.enemies[0].level > b1.enemies[0].level, 'Revisita deve subir nível');
    assert.ok(b1.enemies[0].maxHp > b0.enemies[0].maxHp && b2.enemies[0].maxHp > b1.enemies[0].maxHp, 'Revisita deve subir HP');
    assert.ok(b1.enemies[0].atk > b0.enemies[0].atk && b2.enemies[0].atk > b1.enemies[0].atk, 'Revisita deve subir ATQ');
    assert.ok(b1.enemies[0].def > b0.enemies[0].def && b2.enemies[0].def > b1.enemies[0].def, 'Revisita deve subir DEF');
    assert.ok(b1.enemies[0].spd > b0.enemies[0].spd && b2.enemies[0].spd > b1.enemies[0].spd, 'Revisita deve subir SPD');
    assert.equal(b1.enemies[0].hasArmamentHaki, true, 'Revisita 1 deve conceder Haki do Armamento');
    assert.equal(b2.enemies[0].hasObservationHaki, true, 'Revisita 2 deve conceder Haki da Observação');

    const t1 = travelToWorldIsland(revRun, 'shells_town');
    assert.ok(t1.ok);
    assert.equal(getIslandRevisitCount(revRun.world, 'shells_town'), 1, 'Reentrar em Shells Town deve incrementar contagem de revisita');
    assert.equal(revRun.map.revisitCount, 1);

    // 2) 5 skills independentes + Especial de Akuma no Mi + gasu_gasu.logiaDodge
    assert.ok((FRUITS.gasu_gasu?.passive?.logiaDodge || 0) > 0, 'gasu_gasu deve possuir logiaDodge > 0');
    const luffyRun = createNewRun('luffy', makeRng(31003));
    luffyRun.berries = 5000;
    const luffy = luffyRun.crew[0];
    const skills = getMemberUpgradeableSkills(luffy);
    const slotIds = skills.map((s) => s.skillSlot);
    assert.ok(slotIds.includes('basic') && slotIds.includes('fruitBasic') && slotIds.includes('classSpecial') && slotIds.includes('fruitSpecial'), 'Luffy deve expor slots independentes incluindo fruitSpecial');

    const upBasic = upgradeMemberMove(luffyRun, luffy.uid, 'basic');
    assert.ok(upBasic.ok && luffy.skillLevels.basic === 1 && luffy.skillLevels.fruitSpecial === 0 && luffy.skillLevels.classSpecial === 0);
    const upFruitBasic = upgradeMemberMove(luffyRun, luffy.uid, 'fruitBasic');
    assert.ok(upFruitBasic.ok && luffy.skillLevels.fruitBasic === 1 && luffy.skillLevels.fruitSpecial === 0);
    const upFruitSpec = upgradeMemberMove(luffyRun, luffy.uid, 'fruitSpecial');
    assert.ok(upFruitSpec.ok && luffy.skillLevels.fruitSpecial === 1 && luffy.skillLevels.classSpecial === 0);

    // Pergaminho de Técnica direcionado ao slot fruitSpecial
    luffyRun.bag.consumables.pergaminho_tecnica = 1;
    const scrollRes = useConsumableOutOfBattle(luffyRun, 'pergaminho_tecnica', luffy.uid, { skillSlot: 'fruitSpecial' });
    assert.ok(scrollRes.ok && luffy.skillLevels.fruitSpecial === 2, 'Pergaminho deve evoluir exatamente o slot fruitSpecial');

    const bLuffy = createBattleState(luffyRun, ['morgan', 'marine_sword'], { tier: 'boss', islandIndex: 0, rng: makeRng(31004) });
    const luffyUnit = bLuffy.allies[0];
    luffyUnit.will = 100;
    bLuffy.turnQueue = [luffyUnit.uid];
    const acts = getHeroAvailableActions(bLuffy, luffyUnit);
    const fruitSpecAct = acts.find((a) => a.id === 'fruit_special');
    assert.ok(fruitSpecAct && fruitSpecAct.usable && fruitSpecAct.label === 'Esp. Akuma', 'Ação fruit_special deve aparecer como Esp. Akuma');
    const stepFs = stepBattle(bLuffy, { type: 'fruit_special', targetUid: bLuffy.enemies[0].uid });
    assert.equal(stepFs.usedMoveSlot, 'fruit_special');
    assert.equal(stepFs.isSpecialMove, true);
    assert.equal(stepFs.moveFruitId, 'gomu_gomu');

    // 3) Sprites de transformação e Imu em disco
    const expectedTransforms = [
      'transform_uo_uo.png',
      'transform_hito_hito.png',
      'transform_tori_phoenix.png',
      'transform_neko_leopard.png',
      'transform_inu_okuchi.png',
      'transform_daibutsu.png',
      'transform_gomu_gear.png',
      'transform_doku_demon.png',
      'imu_boss.png',
      'thumbs/imu_boss.png'
    ];
    for (const rel of expectedTransforms) {
      const fullPath = path.join(ROOT_DIR, 'assets', 'sprites', rel);
      assert.ok(fs.existsSync(fullPath), `Sprite v10 ausente: ${rel}`);
    }
    const transformFruits = Object.values(FRUITS).filter((f) => f.transformSprite);
    assert.equal(transformFruits.length, 8, 'Devem existir 8 Akuma no Mi com transformSprite');
    for (const f of transformFruits) {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, 'assets', 'sprites', `${f.transformSprite}.png`)), `Arquivo de transformação ausente para ${f.id}`);
    }

    // 4) Shichibukai na Marinha (máximo 2, recompensa zero)
    const marRun = createNewRun('custom_hero', makeRng(31005), {
      mode: 'chronicle',
      protagonist: { name: 'AlmiranteV10', classId: 'espadachim', faction: 'marine', type: 'STR' }
    });
    marRun.berries = 2000;
    upgradeShip(marRun);
    marRun.marineRenown = 600;
    const sh1 = recruitCharacter(marRun, 'mihawk', 5);
    assert.ok(sh1.ok && sh1.member.isShichibukai === true && sh1.member.bounty === 0, 'Pirata recrutado na Marinha deve virar Shichibukai sem recompensa');
    assert.ok((sh1.member.marineRankBonusPct || 0) > 0, 'Shichibukai deve receber marineRankBonusPct');
    const sh2 = recruitCharacter(marRun, 'crocodile_ally', 5);
    assert.ok(sh2.ok && countMarineShichibukai(marRun) === 2 && marRun.bounty === 0, 'Deve permitir até 2 Shichibukais com bounty=0');
    const sh3 = recruitCharacter(marRun, 'doflamingo', 5);
    assert.equal(sh3.ok, false, '3o pirata como Shichibukai deve ser bloqueado');
    // Substituir um marinheiro não-Shichibukai por 3o pirata deve falhar
    const nonShichiRes = replaceCrewMember(marRun, marRun.crew[0].uid, 'doflamingo', 5);
    assert.equal(nonShichiRes.ok, false, 'Não pode substituir marinheiro comum por 3o Shichibukai');
    // Substituir um Shichibukai existente deve funcionar mantendo 2/2 e bounty=0
    const repShichiRes = replaceCrewMember(marRun, sh1.member.uid, 'doflamingo', 5);
    assert.ok(repShichiRes.ok && countMarineShichibukai(marRun) === MAX_MARINE_SHICHIBUKAI && marRun.bounty === 0);
    awardIslandBounties(marRun, 0);
    assert.equal(marRun.bounty, 0, 'Run de Marinha deve manter bounty === 0 após ilha');

    // 5) Buffs de bosses & tripulação + promoção de chefe da Marinha
    const commonShells = createBattleState(luffyRun, ['marine_sword'], { tier: 'common', islandIndex: 10, rng: makeRng(31006) });
    const bossShells = createBattleState(luffyRun, ['arlong', 'marine_sword'], { tier: 'boss', islandIndex: 10, rng: makeRng(31006) });
    const swordCommon = commonShells.enemies.find((e) => e.charId === 'marine_sword');
    const swordBossCrew = bossShells.enemies.find((e) => e.charId === 'marine_sword');
    assert.ok(swordBossCrew.maxHp > swordCommon.maxHp && swordBossCrew.atk > swordCommon.atk, 'Equipe do chefe deve ter mais HP e ATQ que combate comum');
    const sanShells = getMarineSanitizedIsland(ISLANDS.shells_town);
    assert.equal(sanShells.bossId, 'alvida_pirate_boss');
    const marBossBattle = createBattleState(marRun, sanShells.bossEncounter, { tier: 'boss', islandIndex: 0, bossId: sanShells.bossId, rng: makeRng(31007) });
    const alvidaBossUnit = marBossBattle.enemies.find((e) => e.charId === 'alvida_pirate_boss');
    assert.ok(alvidaBossUnit && alvidaBossUnit.isBoss === true, 'alvida_pirate_boss deve ser promovido a isBoss no encontro de chefe da Marinha');
    const sanW7 = getMarineSanitizedIsland(ISLANDS.water_7);
    if (sanW7?.bossId) {
      const w7Battle = createBattleState(marRun, sanW7.bossEncounter, { tier: 'boss', islandIndex: 12, bossId: sanW7.bossId, rng: makeRng(31011) });
      const w7BossUnit = w7Battle.enemies.find((e) => e.charId === sanW7.bossId);
      assert.ok(w7BossUnit && w7BossUnit.isBoss === true, `${sanW7.bossId} deve ser promovido a isBoss em Water 7`);
    }

    // 6) Sem Forja (apenas compra), troca de risco/recompensa nos pontos de atributo, multi-hit, sinergias endgame e Haki do Rei
    assert.equal(getEquipUpgradeLevel(luffyRun, 'manoplas_ferro'), 0, 'Forja deve estar desativada (nivel 0)');

    const heroRun = createNewRun('custom_hero', makeRng(31008), {
      mode: 'chronicle',
      protagonist: { name: 'Ferreiro', classId: 'espadachim', faction: 'pirate', type: 'STR' }
    });
    heroRun.berries = 15000;
    const hero = heroRun.crew[0];
    const betterCoat = 'coat_pirate_cloak';
    buyWardrobeItem(heroRun, betterCoat);
    const prevWardrobe = computeProtagonistWardrobeStats(heroRun.protagonist.appearance, 0);
    updateProtagonistAppearance(heroRun, { coatId: betterCoat });
    const nextWardrobe = computeProtagonistWardrobeStats(heroRun.protagonist.appearance, 0);
    assert.ok((nextWardrobe.hp + nextWardrobe.atk + nextWardrobe.def) >= (prevWardrobe.hp + prevWardrobe.atk + prevWardrobe.def));

    // Trade-off de pontos: ATQ reduz HP, DEF aumenta HP+DEF
    hero.statPoints = 10;
    const beforeTrade = computeCharacterStats(hero, heroRun);
    const allocAtk = allocateHeroStatPoint(heroRun, 'atk', 5);
    assert.ok(allocAtk.ok);
    const afterAtkTrade = computeCharacterStats(hero, heroRun);
    assert.ok(afterAtkTrade.atk > beforeTrade.atk && afterAtkTrade.maxHp < beforeTrade.maxHp, 'Alocar ATQ deve aumentar ATQ e reduzir HP (trade-off)');

    // Multi-hit com critico independente (Zoro Oni Giri tem hits: 3)
    const mhBattle = createBattleState(luffyRun, [{ id: 'arlong' }], { tier: 'common', islandIndex: 0, rng: makeRng(31099) });
    const zoroUnit = createCrewMember('zoro', 5);
    luffyRun.crew.push(zoroUnit);
    const mhBattle2 = createBattleState(luffyRun, [{ id: 'arlong' }], { tier: 'common', islandIndex: 0, rng: makeRng(31099) });
    const mhStep = stepBattle(mhBattle2, { type: 'special' });
    assert.ok(mhStep && Array.isArray(mhStep.hits), 'stepBattle deve retornar array de hits');

    // Novas Akuma no Mi (canonicas + criativas/bobas >= 55 frutas)
    assert.ok(Object.keys(FRUITS).length >= 55, 'Catalogo deve conter 55+ Akuma no Mi');
    assert.ok(FRUITS.noro_noro && FRUITS.bocejo_bocejo && FRUITS.pipoca_pipoca, 'Novas frutas canonicas e criativas devem existir');

    // Sinergias Endgame (3+ Medicos -> lifestealPct)
    const synDocs = computeCrewSynergies([
      createCrewMember('chopper', 10),
      createCrewMember('law', 10),
      createCrewMember('kureha', 10)
    ]);
    assert.ok(synDocs.summary.lifestealPct > 0, '3+ Medicos devem conceder lifestealPct');

    const luffyPtsBefore = luffy.statPoints || 0;
    const luffyLvlBefore = luffy.level;
    grantXpToCrew(luffyRun, 2500);
    assert.equal(luffy.statPoints || 0, luffyPtsBefore, 'Personagens canônicos não devem receber pontos manuais pendentes');
    const luffyAllocSum = Object.values(luffy.allocatedStats || {}).reduce((s, v) => s + v, 0);
    assert.equal(luffyAllocSum, (luffy.level - luffyLvlBefore) * 3, 'Personagens canônicos devem evoluir status automaticamente por classe a cada nível');

    hero.statPoints = 0;
    const heroLvlBefore = hero.level;
    grantXpToCrew(heroRun, 2500);
    assert.ok(hero.level > heroLvlBefore && hero.statPoints === (hero.level - heroLvlBefore) * 3, 'custom_hero deve receber +3 statPoints por nível ganho');

    // Haki do Rei: bloqueado antes dos requisitos, desperta automaticamente ao cumprir tudo (Nv 50 + 2 Hakis + dano + 3 tecnicas Nv 5)
    const blockedConq = learnHaki(heroRun, hero.uid, 'conqueror');
    assert.ok(!blockedConq.ok, 'Haki do Rei deve exigir requisitos rigorosos');
    const preConqStats = computeCharacterStats(hero, heroRun);
    hero.level = 50;
    hero.skillLevels = { ...(hero.skillLevels || {}), basic: 4, tactical: 4, classSpecial: 4 };
    heroRun.stats.totalDamage = 70000;
    learnHaki(heroRun, hero.uid, 'armament', { free: true });
    assert.ok(!hero.haki.conqueror, 'Haki do Rei nao deve despertar antes de ter os dois Hakis');
    learnHaki(heroRun, hero.uid, 'observation', { free: true });
    assert.ok(hero.haki.conqueror, 'Haki do Rei deve despertar automaticamente ao cumprir todos os requisitos');
    const gateOk = canUnlockConquerorHaki(heroRun, hero);
    assert.ok(gateOk.eligible, 'canUnlockConquerorHaki deve estar elegivel quando todos requisitos forem cumpridos');
    const postConqStats = computeCharacterStats(hero, heroRun);
    assert.ok(postConqStats.atk > preConqStats.atk && postConqStats.armorPenPct >= 0.25, 'Haki do Rei deve elevar ATQ e penetracao de DEF');

    // Abertura de batalha com Haki do Rei: dano + debuff no 1o turno, ou anulacao em choque de Reis (ordem de nivel)
    const conqBattle = createBattleState(heroRun, [{ id: 'morgan', level: 10 }], { rng: makeRng(7711) });
    assert.equal(conqBattle.conquerorOpenings.length, 1, 'Deve registrar 1 onda de Haki do Rei');
    assert.equal(conqBattle.conquerorOpenings[0].canceled, false, 'Sem Haki do Rei inimigo, onda nao e anulada');
    assert.ok(conqBattle.conquerorOpenings[0].hits[0]?.damage > 0 && conqBattle.enemies[0]?.statuses?.slow >= 1, 'Onda de Haki do Rei deve causar dano e debuff no 1o turno');

    const clashBattle = createBattleState(heroRun, [{ id: 'arlong', level: 65, haki: { armament: true, observation: true, conqueror: true } }], { rng: makeRng(7712) });
    assert.equal(clashBattle.conquerorOpenings.length, 2, 'Ambos usuarios de Haki do Rei devem disparar ondas na abertura');
    assert.ok(clashBattle.conquerorOpenings[0].level >= clashBattle.conquerorOpenings[1].level, 'Ondas devem ser ordenadas por nivel decrescente');
    assert.ok(clashBattle.conquerorOpenings.every((o) => o.canceled && o.hits.length === 0), 'Choque de Haki do Rei deve anular dano e debuff de ambos os lados');
    const beforeAlloc = computeCharacterStats(hero, heroRun);
    const alRes = allocateHeroStatPoint(heroRun, 'atk', 2);
    assert.ok(alRes.ok && hero.allocatedStats.atk === 7);
    const afterAlloc = computeCharacterStats(hero, heroRun);
    assert.ok(afterAlloc.atk > beforeAlloc.atk, 'Alocar pontos em ATQ deve elevar o atributo');
    const alHp = allocateHeroStatPoint(heroRun, 'hp', 1);
    assert.ok(alHp.ok && hero.maxHp > beforeAlloc.maxHp, 'Alocar pontos em HP deve elevar maxHp');
    const rstRes = resetHeroStatPoints(heroRun);
    assert.ok(rstRes.ok && rstRes.refunded === 8 && hero.allocatedStats.atk === 0);

    // 7) Egghead -> Raid Imu (todo o bando) + Rank Duplo (somente Crônica)
    const imuRun = createNewRun('custom_hero', makeRng(31009), {
      mode: 'chronicle',
      protagonist: { name: 'Lendário', classId: 'lutador', faction: 'pirate', type: 'STR' }
    });
    imuRun.bench.push(createCrewMember('zoro', 40));
    imuRun.crew[0].level = 45;
    imuRun.crew[0].hp = 10; // Deve curar todos ao iniciar a raid
    const conqRes = markWorldIslandConquered(imuRun, 'egghead');
    assert.equal(conqRes.readyForImu, true);
    assert.equal(conqRes.victory, false);
    assert.equal(imuRun.eggheadCleared, true);

    withMockLocalStorage(() => {
      const imuBattle = createImuRaidBattleState(imuRun, { rng: makeRng(31010) });
      assert.equal(imuBattle.isImuRaid, true);
      assert.equal(imuBattle.allies.length, imuRun.crew.length + imuRun.bench.length, 'Raid Imu deve incluir titulares + reserva');
      assert.ok(imuBattle.allies.every((a) => a.hp === a.maxHp && a.row === 'front'), 'Todos aliados entram na frente com HP cheio');
      const imu = imuBattle.enemies[0];
      assert.equal(imu.isImu, true);
      assert.equal(imu.maxHp, 50000000);

      // Alcance melee, ataque do herói antes do AoE de Imu, imunidade a stun/sleep e cap de DoT <= 2500
      const heroUnit = imuBattle.allies[0];
      const prev = previewActionTargets(imuBattle, heroUnit, 'basic', imu.uid);
      assert.ok(prev.validTargetUids.includes(imu.uid));
      imuBattle.turnQueue = [heroUnit.uid];
      stepBattle(imuBattle, { type: 'basic', targetUid: imu.uid });

      imu.statuses.burn = 2;
      imu.statuses.stun = 2;
      imu.statuses.sleep = 2;
      const startAtk = imu.atk;
      imuBattle.turnQueue = [imu.uid];
      const imuStep = stepBattle(imuBattle, { type: 'auto' });
      const burnTick = (imuStep.statusTicks || []).find((t) => t.uid === imu.uid && t.status === 'burn');
      assert.ok(burnTick && burnTick.damage <= 2500, `DoT em Imu deve ter teto <= 2500, obteve ${burnTick?.damage}`);
      assert.ok((imu.imuRageStacks || 0) >= 1 && imu.atk === Math.round(startAtk * 1.12), 'Imu deve ignorar stun/sleep, agir e escalar sua Ira/ATQ em +12% por turno');

      const fin = finalizeBattleToRun(imuRun, imuBattle);
      assert.ok(fin.victory && fin.isImuRaid && imuRun.status === 'victory');
      assert.ok(imuRun.imuRecord.damageDealt > 0 && imuRun.imuRecord.turnsSurvived >= 1);

      const rank = loadImuRank();
      assert.ok(rank.length >= 1 && rank[0].runId === imuRun.runId && rank[0].imuDamage === imuRun.imuRecord.damageDealt);
      // Todos os modos (story, mayhem, chronicle) entram no rank de dano ao Imu
      const storyAttempt = { ...imuRun, runId: 'story_allowed', mode: 'story', imuRecord: { damageDealt: 12345, turnsSurvived: 5 } };
      recordRunToImuRank(storyAttempt);
      assert.ok(loadImuRank().some((e) => e.runId === 'story_allowed' && e.mode === 'story'), 'Rank do Imu deve aceitar todos os modos de jogo');

      // 8) Grande Frota do Rei (Tier 8: 15 vagas + 4 frotas de capangas) e Imu rebalanceado
      const fleetRun = createNewRun('luffy', makeRng(31099));
      fleetRun.berries = 200000;
      for (let t = 0; t < 8; t += 1) {
        const up = upgradeShip(fleetRun);
        assert.ok(up.ok, `Upgrade navio tier ${t + 1} deve funcionar`);
      }
      assert.equal(fleetRun.ship.tier, 8);
      assert.equal(getShipFleetCapacity(fleetRun), 4, 'Grande Frota do Rei deve suportar 4 esquadrões de capangas');
      const r1 = recruitFleetUnit(fleetRun, 'fleet_swordsman');
      const r2 = recruitFleetUnit(fleetRun, 'fleet_medic');
      assert.ok(r1.ok && r2.ok && fleetRun.fleet.length === 2);
      const u1 = upgradeFleetUnit(fleetRun, r1.unit.uid);
      assert.ok(u1.ok && u1.unit.rank === 2);
      const raidWithFleet = createImuRaidBattleState(fleetRun, { rng: makeRng(31100) });
      assert.equal(raidWithFleet.allies.length, fleetRun.crew.length + fleetRun.bench.length + 2, 'Capangas da frota devem entrar na Raid contra Imu');
      assert.equal(raidWithFleet.enemies[0].maxHp, 50000000, 'HP do Imu deve estar rebalanceado para 50.000.000');
      assert.equal(raidWithFleet.enemies[0].atk, 270, 'ATQ base do Imu deve estar rebalanceado para 270');
      assert.ok(dismissFleetUnit(fleetRun, r2.unit.uid).ok && fleetRun.fleet.length === 1);

      // 9) Horda da Frota (+100..+500) e Imu atacando a vanguarda primeiro
      fleetRun.berries = 1500000;
      for (let h = 1; h <= 5; h += 1) {
        const upH = upgradeFleetHorde(fleetRun);
        assert.ok(upH.ok && upH.count === h * 100, `Horda deve subir para ${h * 100}`);
      }
      assert.equal(getFleetHordeCount(fleetRun), 500);
      assert.equal(getFleetHordeLabel(fleetRun), 'Capangas');
      const marineRun = createNewRun('custom_hero', makeRng(31105), {
        mode: 'chronicle',
        protagonist: { name: 'Almirante', classId: 'lutador', faction: 'marine', type: 'STR' }
      });
      assert.equal(getFleetHordeLabel(marineRun), 'Marinheiros');

      const hordeRaid = createImuRaidBattleState(fleetRun, { rng: makeRng(31106) });
      assert.equal(hordeRaid.fleetHorde.count, 500);
      const imuHordeUnit = hordeRaid.enemies[0];
      hordeRaid.turnQueue = [imuHordeUnit.uid];
      stepBattle(hordeRaid);
      assert.ok(hordeRaid.fleetHorde.count < 400 && hordeRaid.fleetHorde.count > 0, 'Imu deve dizimar rapidamente mais de 100 capangas da vanguarda já no primeiro golpe');
      assert.ok(hordeRaid.allies.every((a) => a.hp === a.maxHp), 'Enquanto houver vanguarda, bando principal não sofre dano');
      // 1000 capangas devem ser dizimados em até 4 ações de Imu
      fleetRun.fleetHordeTier = 10;
      const bigHordeRaid = createImuRaidBattleState(fleetRun, { rng: makeRng(31108) });
      assert.equal(bigHordeRaid.fleetHorde.count, 1000);
      const imuBig = bigHordeRaid.enemies[0];
      for (let act = 0; act < 4 && bigHordeRaid.fleetHorde.count > 0; act += 1) {
        bigHordeRaid.turnQueue = [imuBig.uid];
        stepBattle(bigHordeRaid);
      }
      assert.equal(bigHordeRaid.fleetHorde.count, 0, 'Imu deve dizimar uma vanguarda de 1000 capangas em até 4 ações');

      // 10) Sistema Roguelike pós-Imu (3 opções aleatórias, acúmulo entre runs)
      resetRogueBuffs();
      const choices = rollRogueBuffChoices(makeRng(31107), 3);
      assert.equal(choices.length, 3, 'Derrota para Imu deve sortear 3 bênçãos');
      assert.equal(new Set(choices.map((c) => c.id)).size, 3, 'As 3 bênçãos devem ser distintas');
      assert.ok(grantRogueBuff('rogue_imu_slayer').ok);
      assert.ok(grantRogueBuff('rogue_horde_discount').ok);
      const rb = computeRogueBuffBonuses(fleetRun);
      assert.ok(rb.imuDmgMult > 1.5, 'Flagelo do Trono Vazio deve ampliar dano ao Imu');
      assert.ok(rb.hordeDiscountMult < 0.85, 'Pacto dos Estaleiros deve dar desconto na horda');
      resetRogueBuffs();
    });
  } finally {
    clearCustomHeroTemplate();
  }

  console.log('   OK: Todos os recursos v10 validados com sucesso!');
}

testDataIntegrity();
testOneFruitRule();
testZeroClonesAndSynergies();
testCanonicalCombatRules();
testV2BountyAndRanking();
testV2ClassAffinity();
testV2BenchPassives();
testV2DojoAndHaki();
testUiHelpers();
testMapGeneration();
testV3Features();
testBacklineFormation();
testBenchHalfXpAndThirdAttack();
testV5ShipAndModes();
testManualHeroBattleControls();
runStatisticalSimulation();
testV6ChronicleCustomMode();
testV10Features();
