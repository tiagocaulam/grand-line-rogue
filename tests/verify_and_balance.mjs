import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CREW_POOL, ENEMY_POOL, STARTER_IDS } from '../js/data/characters.js';
import { FRUITS, FRUIT_LIST } from '../js/data/fruits.js';
import { EQUIPMENTS, EQUIPMENT_LIST, CONSUMABLES, CONSUMABLE_LIST } from '../js/data/items.js';
import { ISLANDS, ISLAND_LIST } from '../js/data/islands.js';
import { EVENTS } from '../js/data/events.js';
import { PIXEL_MAPS } from '../js/data/assets.js';
import {
  createNewRun,
  createCrewMember,
  computeCrewSynergies,
  computeCharacterStats,
  canEatFruit,
  eatDevilFruit,
  equipItemToMember,
  recruitCharacter,
  getRecruitCandidates,
  useConsumableOutOfBattle,
  grantXpToCrew,
  advanceToNextIsland
} from '../js/core/state.js';
import { generateIslandMap, getAccessibleNodeIds } from '../js/core/map_gen.js';
import { createBattleState, stepBattle, runAutoBattle, finalizeBattleToRun } from '../js/sim/battle_engine.js';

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

function testDataIntegrity() {
  console.log('1. Validando integridade de dados e referencias...');

  // Arquivos locais referenciados em PIXEL_MAPS e index.html
  for (const [key, relPath] of Object.entries(PIXEL_MAPS)) {
    const abs = path.join(ROOT_DIR, relPath);
    assert.ok(fs.existsSync(abs), `Asset ausente para PIXEL_MAPS.${key}: ${relPath}`);
  }
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('style.css'), 'index.html deve referenciar style.css');
  assert.ok(indexHtml.includes('js/main.js'), 'index.html deve referenciar js/main.js');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'style.css')), 'style.css ausente');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'js', 'main.js')), 'js/main.js ausente');

  // STARTER_IDS e CREW_POOL
  assert.deepEqual(STARTER_IDS, ['luffy', 'zoro', 'sanji']);
  for (const sid of STARTER_IDS) {
    assert.ok(CREW_POOL[sid], `Starter ausente em CREW_POOL: ${sid}`);
  }
  for (const [id, char] of Object.entries(CREW_POOL)) {
    assert.equal(char.id, id, `CREW_POOL id divergente: ${id}`);
    assert.ok(char.name && char.shortName, `Nome ausente em CREW_POOL.${id}`);
    assert.ok(char.baseStats && char.growth, `Stats/growth ausentes em CREW_POOL.${id}`);
    assert.ok(char.basicMove && char.specialMove, `Golpes ausentes em CREW_POOL.${id}`);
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
    if (enemy.nativeFruitId) {
      assert.ok(FRUITS[enemy.nativeFruitId], `nativeFruitId invalida em ENEMY_POOL.${id}: ${enemy.nativeFruitId}`);
    }
  }

  // FRUITS, EQUIPMENTS, CONSUMABLES
  assert.ok(FRUIT_LIST.length >= 12, 'Esperado pelo menos 12 Akuma no Mi');
  for (const [id, fruit] of Object.entries(FRUITS)) {
    assert.equal(fruit.id, id);
    assert.ok(fruit.passive && fruit.specialMove, `Dados incompletos em FRUITS.${id}`);
  }
  for (const [id, eq] of Object.entries(EQUIPMENTS)) {
    assert.equal(eq.id, id);
    assert.ok(eq.stats && eq.price > 0, `Dados invalidos em EQUIPMENTS.${id}`);
  }
  for (const [id, cons] of Object.entries(CONSUMABLES)) {
    assert.equal(cons.id, id);
    assert.ok(cons.effect && cons.price > 0, `Dados invalidos em CONSUMABLES.${id}`);
  }

  // ISLANDS
  assert.equal(ISLAND_LIST.length, 3, 'Deve haver exatamente 3 ilhas no East Blue');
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

  console.log('   OK: Todas as referencias de dados e assets validadas.');
}

function testOneFruitRule() {
  console.log('2. Testando regra irreversivel de 1 Akuma no Mi...');

  // Quem nasce com fruta (Luffy e Chopper)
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

  // Quem nao nasce com fruta (Zoro) pode comer 1 fruta, e depois nao pode comer segunda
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
  assert.equal(recruitCharacter(run, 'luffy', 1).ok, false, 'Nao pode recrutar capitao duplicado');

  assert.equal(recruitCharacter(run, 'zoro', 1).ok, true);
  assert.equal(recruitCharacter(run, 'nami', 1).ok, true);
  assert.equal(recruitCharacter(run, 'sanji', 1).ok, true);
  assert.equal(run.crew.length, 4);

  // Recruta no bench
  const usoppRes = recruitCharacter(run, 'usopp', 1);
  assert.equal(usoppRes.ok, true);
  assert.equal(usoppRes.slot, 'bench');
  assert.equal(recruitCharacter(run, 'usopp', 1).ok, false, 'Nao pode recrutar duplicata que esta no bench');
  assert.equal(recruitCharacter(run, 'zoro', 1).ok, false, 'Nao pode recrutar duplicata que esta na crew');

  // getRecruitCandidates nunca deve retornar ninguem de crew ou bench
  run.islandIndex = 2; // libera todos no pool
  const owned = new Set([...run.crew, ...run.bench].map((m) => m.charId));
  for (let i = 0; i < 20; i += 1) {
    const candidates = getRecruitCandidates(run, 5, makeRng(400 + i));
    for (const cand of candidates) {
      assert.ok(!owned.has(cand.id), `getRecruitCandidates retornou clone: ${cand.id}`);
    }
  }

  // Testa sinergias
  const syn = computeCrewSynergies(run.crew);
  assert.equal(syn.cook, true);
  assert.equal(syn.navigator, true);
  assert.equal(syn.strawhats, true);
  assert.equal(syn.swordsmen, false);

  const swordsRun = createNewRun('zoro', makeRng(304));
  recruitCharacter(swordsRun, 'yosaku', 1);
  recruitCharacter(swordsRun, 'usopp', 1);
  recruitCharacter(swordsRun, 'chopper', 1);
  const syn2 = computeCrewSynergies(swordsRun.crew);
  assert.equal(syn2.swordsmen, true);
  assert.equal(syn2.sniper, true);
  assert.equal(syn2.doctor, true);

  console.log('   OK: Zero clones e sinergias validados.');
}

function testCanonicalCombatRules() {
  console.log('4. Testando regras canonicas de combate (Bara Bara, Logia/Haki, Kairoseki)...');

  // A) Bara Bara reduz dano cortante e gera tag 'IMUNE BARA BARA!'
  const runBaraA = createNewRun('zoro', makeRng(501));
  const runBaraB = createNewRun('zoro', makeRng(501));
  const targetA = createCrewMember('coby', 5);
  const targetB = createCrewMember('coby', 5);
  targetB.fruitId = 'bara_bara';
  targetB.maxHp = computeCharacterStats(targetB).maxHp;
  targetB.hp = targetB.maxHp;

  // Criar batalha onde Zoro ataca primeiro (Zoro tem mais SPD que Coby se nivel 5 vs 1 ou usar passo direto)
  const bNoBara = createBattleState(runBaraA, [{ id: 'marine_sword', level: 1, fruitId: null }], { rng: () => 0.99 });
  const bWithBara = createBattleState(runBaraB, [{ id: 'marine_sword', level: 1, fruitId: 'bara_bara' }], { rng: () => 0.99 });
  // Forcar zoro agir primeiro em ambos
  bNoBara.turnQueue = [bNoBara.allies[0].uid, bNoBara.enemies[0].uid];
  bWithBara.turnQueue = [bWithBara.allies[0].uid, bWithBara.enemies[0].uid];
  const stepNoBara = stepBattle(bNoBara);
  const stepWithBara = stepBattle(bWithBara);

  const dmgNormal = stepNoBara.hits[0].damage;
  const dmgBara = stepWithBara.hits[0].damage;
  assert.ok(dmgBara < dmgNormal * 0.4, `Bara Bara deveria reduzir dano slash em ~75% (normal=${dmgNormal}, bara=${dmgBara})`);
  assert.ok(stepWithBara.hits[0].tags.includes('IMUNE BARA BARA!'), 'Tag IMUNE BARA BARA! esperada no acerto cortante');

  // B) Mera Mera intangibilidade Logia vs ataque normal vs Haki vs Kairoseki
  const runLogia1 = createNewRun('zoro', makeRng(502));
  const battleLogiaNormal = createBattleState(runLogia1, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaNormal.turnQueue = [battleLogiaNormal.allies[0].uid];
  const hitLogiaNormal = stepBattle(battleLogiaNormal).hits[0];
  assert.equal(hitLogiaNormal.logiaImmune, true, 'Ataque sem Haki deve ativar intangibilidade Logia com rng=0.10');
  assert.equal(hitLogiaNormal.damage, 0, 'Intangibilidade Logia deve zerar o dano');
  assert.ok(hitLogiaNormal.tags.includes('INTANGIVEL LOGIA'));

  // Com Manual de Haki (hasHaki: true)
  const runLogiaHaki = createNewRun('zoro', makeRng(503));
  runLogiaHaki.bag.equips.push('manual_haki');
  equipItemToMember(runLogiaHaki, runLogiaHaki.crew[0].uid, 'manual_haki');
  const battleLogiaHaki = createBattleState(runLogiaHaki, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaHaki.turnQueue = [battleLogiaHaki.allies[0].uid];
  const hitLogiaHaki = stepBattle(battleLogiaHaki).hits[0];
  assert.equal(hitLogiaHaki.logiaImmune, false, 'Manual de Haki deve perfurar intangibilidade Logia');
  assert.ok(hitLogiaHaki.damage > 0, 'Haki deve causar dano real no usuario Logia');

  // Com Algemas de Kairoseki (seastoneAttack: true)
  const runLogiaSea = createNewRun('zoro', makeRng(504));
  runLogiaSea.bag.equips.push('algemas_kairoseki');
  equipItemToMember(runLogiaSea, runLogiaSea.crew[0].uid, 'algemas_kairoseki');
  const battleLogiaSea = createBattleState(runLogiaSea, [{ id: 'marine_fist', level: 2, fruitId: 'mera_mera' }], { rng: () => 0.10 });
  battleLogiaSea.turnQueue = [battleLogiaSea.allies[0].uid];
  const hitLogiaSea = stepBattle(battleLogiaSea).hits[0];
  assert.equal(hitLogiaSea.logiaImmune, false, 'Kairoseki deve perfurar intangibilidade Logia');
  assert.ok(hitLogiaSea.damage > 0, 'Kairoseki deve causar dano real no usuario Logia');
  assert.ok(hitLogiaSea.tags.includes('KAIROSEKI'), 'Tag KAIROSEKI esperada');

  // C) Kairoseki +30% dano contra usuario de Akuma no Mi
  const runSeaBase = createNewRun('sanji', makeRng(505));
  const runSeaEquip = createNewRun('sanji', makeRng(505));
  runSeaEquip.bag.equips.push('algemas_kairoseki');
  equipItemToMember(runSeaEquip, runSeaEquip.crew[0].uid, 'algemas_kairoseki');
  // Remover atkFlat da comparacao ajustando atk igual no combatente para isolar o multiplicador exato +30%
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

function testMapGeneration() {
  console.log('5. Gerando e validando 150 mapas (50 por ilha)...');
  for (let islandIndex = 0; islandIndex < 3; islandIndex += 1) {
    for (let i = 0; i < 50; i += 1) {
      const map = generateIslandMap(islandIndex, makeRng(1000 * (islandIndex + 1) + i));
      assert.equal(map.layers.length, 7, 'Mapa deve ter 7 camadas (0 a 6)');

      // Verifica 0 nos orfaos (entrada e saida)
      for (const node of map.nodes) {
        if (node.layer > 0) {
          assert.ok(node.prevIds.length >= 1, `No orfao de entrada: ${node.id}`);
        }
        if (node.layer < 6) {
          assert.ok(node.nextIds.length >= 1, `No sem saida: ${node.id}`);
        }
      }

      // BFS a partir da camada 0 garante que todos os nos sao alcancaveis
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

      // Camada 1 deve ter pelo menos 1 recruit
      assert.ok(map.layers[1].some((n) => n.type === 'recruit'), 'Camada 1 precisa de pelo menos 1 recruit');
      // Camada 5 deve ter pelo menos 1 shop
      assert.ok(map.layers[5].some((n) => n.type === 'shop'), 'Camada 5 precisa de pelo menos 1 shop');
      // Camada 6 deve ser boss alcancavel
      assert.equal(map.layers[6].length, 1);
      assert.equal(map.layers[6][0].type, 'boss');
      assert.ok(reachable.has(map.layers[6][0].id), 'Boss deve ser alcancavel a partir do start');
    }
  }
  console.log('   OK: 150 mapas validados sem nos orfaos e com rotas conectadas 0->6.');
}

// ---------- Bot de Simulacao Realista ----------
function buildShopStockForSim(node, island, rng) {
  if (!node.payload) node.payload = {};
  if (node.payload.shopStock) return node.payload.shopStock;
  const tier = island?.shopTier || node.payload.shopTier || 1;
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
  const chosenConsumables = shuffle(CONSUMABLE_LIST).slice(0, 3).map((c) => ({ id: c.id, kind: 'consumable', price: c.price, bought: false }));
  const eligibleFruits = FRUIT_LIST.filter((f) => f.shopEligible && (tier === 1 ? f.rarity !== 'Lendária' : true));
  const chosenFruits = shuffle(eligibleFruits).slice(0, tier >= 2 ? 2 : 1).map((f) => ({ id: f.id, kind: 'fruit', price: f.price, bought: false }));
  node.payload.shopStock = { arsenal: [...chosenEquips, ...chosenConsumables], fruits: chosenFruits };
  return node.payload.shopStock;
}

function autoManageBagAndCrew(run) {
  // 1) Equipar equipamentos da bolsa em slots livres (ou substituir se melhor preco)
  const equipPool = [...(run.bag.equips || [])];
  for (const equipId of equipPool) {
    const eq = EQUIPMENTS[equipId];
    if (!eq) continue;
    const freeMember = run.crew.find((m) => !m.equipId);
    if (freeMember) {
      equipItemToMember(run, freeMember.uid, equipId);
      continue;
    }
    const weakerMember = run.crew.find((m) => m.equipId && (EQUIPMENTS[m.equipId]?.price || 0) + 80 < eq.price);
    if (weakerMember) {
      equipItemToMember(run, weakerMember.uid, equipId);
    }
  }

  // 2) Comer frutas da bolsa em quem tem slot livre
  const fruitPool = [...(run.bag.fruits || [])];
  for (const fruitId of fruitPool) {
    const candidate = run.crew.find((m) => canEatFruit(m).ok);
    if (candidate) {
      eatDevilFruit(run, candidate.uid, fruitId);
    }
  }

  // 3) Curar fora de batalha se algum titular estiver abaixo de 62% HP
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
  const crewSize = run.crew.length;

  const scored = nodes.map((node) => {
    let score = 0;
    if (node.type === 'recruit') {
      score += crewSize < 4 ? 100 : 12;
    } else if (node.type === 'shop') {
      score += avgHpRatio < 0.78 ? 85 : run.berries >= 200 ? 60 : 25;
    } else if (node.type === 'event') {
      score += 48;
    } else if (node.type === 'battle') {
      score += avgHpRatio >= 0.50 ? 45 : 22;
    } else if (node.type === 'elite') {
      if (crewSize >= 3 && avgHpRatio >= 0.72) score += 52;
      else if (crewSize >= 2 && avgHpRatio >= 0.80) score += 35;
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
  if (candidates.length === 0 || (run.crew.length >= 4 && run.bench.length >= 1)) {
    run.berries += 80;
    return;
  }
  const all = [...run.crew, ...run.bench];
  const avgLvl = Math.max(1, Math.round(all.reduce((s, m) => s + m.level, 0) / Math.max(1, all.length)));
  const existingRoles = new Set(run.crew.map((m) => CREW_POOL[m.charId]?.role));

  // Prioriza completar papeis uteis e Chapeus de Palha
  const ranked = [...candidates].sort((a, b) => {
    const scoreOf = (c) => {
      let sc = (c.baseStats.hp * 0.4 + c.baseStats.atk * 2 + c.baseStats.spd);
      if (c.isStrawHat) sc += 15;
      if (!existingRoles.has(c.role)) {
        if (c.role === 'Medico' || c.role === 'Cozinheiro' || c.role === 'Navegador') sc += 20;
        else sc += 10;
      }
      if (c.role === 'Espadachim' && existingRoles.has('Espadachim')) sc += 14;
      return sc;
    };
    return scoreOf(b) - scoreOf(a);
  });

  recruitCharacter(run, ranked[0].id, avgLvl);
}

function resolveShopNodeBot(run, node, island, rng) {
  const stock = buildShopStockForSim(node, island, rng);
  const synergies = computeCrewSynergies(run.crew);
  const banquetPrice = synergies.cook && synergies.doctor ? 0 : (synergies.cook || synergies.doctor ? 40 : 80);

  const healAll = (pct) => {
    for (const m of [...run.crew, ...run.bench]) {
      const stats = computeCharacterStats(m, run.crew);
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

  // Comprar equipamentos primeiro se houver slots ou upgrades
  const sortedArsenal = [...stock.arsenal].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'equipment' ? -1 : 1;
    return b.price - a.price;
  });
  for (const entry of sortedArsenal) {
    if (entry.bought || run.berries < entry.price) continue;
    if (entry.kind === 'equipment') {
      const hasFree = run.crew.some((m) => !m.equipId);
      if (hasFree || run.berries >= entry.price + 120) {
        run.berries -= entry.price;
        entry.bought = true;
        run.bag.equips.push(entry.id);
      }
    } else if (entry.kind === 'consumable') {
      if ((entry.id === 'carne_osso' || entry.id === 'tangerinas_nami' || entry.id === 'saque_binks') && run.berries >= entry.price + 40) {
        const curCount = run.bag.consumables[entry.id] || 0;
        if (curCount < 3) {
          run.berries -= entry.price;
          entry.bought = true;
          run.bag.consumables[entry.id] = curCount + 1;
        }
      }
    }
  }

  // Comprar Akuma no Mi se houver alguem sem fruta e dinheiro sobrando
  if (run.crew.some((m) => canEatFruit(m).ok)) {
    for (const fEntry of stock.fruits) {
      if (!fEntry.bought && run.berries >= fEntry.price) {
        run.berries -= fEntry.price;
        fEntry.bought = true;
        run.bag.fruits.push(fEntry.id);
        break;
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
  if (eff.bounty) run.bounty += eff.bounty;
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

function simulateSingleRun(starterId, seed) {
  const rng = makeRng(seed);
  const run = createNewRun(starterId, rng);
  let totalTurns = 0;
  let totalBattles = 0;
  const reachedIsland = [true, false, false];
  const clearedIsland = [false, false, false];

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
      const adv = advanceToNextIsland(run, rng);
      if (adv.victory) {
        break;
      }
    }
  }

  const avgEndLevel = run.crew.reduce((s, m) => s + m.level, 0) / Math.max(1, run.crew.length);
  return {
    starterId,
    victory: run.status === 'victory',
    islandIndexEnded: run.islandIndex,
    reachedIsland,
    clearedIsland,
    totalTurns,
    totalBattles,
    avgEndLevel
  };
}

function runStatisticalSimulation() {
  console.log('6. Executando simulacao estatistica de 150 runs (50 Luffy, 50 Zoro, 50 Sanji)...');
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

  console.log('\n=== RELATORIO DE SIMULACAO (150 RUNS) ===');
  console.log(`Taxa de vitoria geral: ${wins}/${results.length} (${winRate.toFixed(1)}%)`);
  console.log(`Media de turnos por combate: ${avgTurnsPerBattle.toFixed(2)}`);
  console.log(`Nivel medio ao fim da run: ${avgEndLevel.toFixed(2)}`);

  const byStarter = {};
  for (const sid of STARTER_IDS) {
    const sub = results.filter((r) => r.starterId === sid);
    const sw = sub.filter((r) => r.victory).length;
    const rate = (sw / sub.length) * 100;
    byStarter[sid] = rate;
    console.log(`  - ${sid.toUpperCase()}: ${sw}/${sub.length} (${rate.toFixed(1)}%)`);
  }

  const islandNames = ['Ilha 1 (Morgan)', 'Ilha 2 (Buggy)', 'Ilha 3 (Kuro)'];
  const islandClearRates = [];
  for (let idx = 0; idx < 3; idx += 1) {
    const reached = results.filter((r) => r.reachedIsland[idx]).length;
    const cleared = results.filter((r) => r.clearedIsland[idx]).length;
    const clearOfReached = reached > 0 ? (cleared / reached) * 100 : 0;
    const clearOfTotal = (cleared / results.length) * 100;
    islandClearRates.push(clearOfReached);
    console.log(`  - ${islandNames[idx]}: chegaram ${reached}/150, venceram ${cleared}/${reached} (${clearOfReached.toFixed(1)}% dos que chegaram | ${clearOfTotal.toFixed(1)}% do total)`);
  }

  // Criterios de aprovacao
  assert.ok(winRate >= 40 && winRate <= 75, `Taxa de vitoria geral fora da faixa 40%-75%: ${winRate.toFixed(1)}%`);
  for (const [idx, rate] of islandClearRates.entries()) {
    assert.ok(rate > 0 && rate < 100, `Ilha ${idx + 1} fora da faixa nao-trivial (0% < x < 100%): ${rate.toFixed(1)}%`);
  }
  for (const sid of STARTER_IDS) {
    assert.ok(byStarter[sid] >= 35 && byStarter[sid] <= 80, `Capitao ${sid} fora da faixa viavel 35%-80%: ${byStarter[sid].toFixed(1)}%`);
  }
  console.log('=== APROVADO EM TODOS OS CRITERIOS DE BALANCEAMENTO ===\n');
}

testDataIntegrity();
testOneFruitRule();
testZeroClonesAndSynergies();
testCanonicalCombatRules();
testMapGeneration();
runStatisticalSimulation();
