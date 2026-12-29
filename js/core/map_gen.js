import { ISLAND_LIST } from '../data/islands.js';
import { ENEMY_POOL } from '../data/characters.js';
import { getMarineSanitizedIsland } from '../data/world_graph.js';
import { isEnemyMarineOrWG } from '../data/factions.js';

const Y_BY_LAYER = [92, 78, 64, 50, 36, 22, 9];

const NODE_LABELS = {
  start: 'Porto de Chegada',
  battle: 'Patrulha Inimiga',
  elite: 'Desafio de Elite',
  recruit: 'Porto de Recrutamento',
  event: 'Encontro no Mar',
  treasure: 'Baú de Tesouro',
  shop: 'Taverna e Mercador',
  boss: 'Chefe da Ilha'
};

function randInt(min, max, rng) {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickRandom(arr, rng) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(rng() * arr.length)];
}

function computeLayerXs(count, rng) {
  if (count === 1) return [50];
  const minX = count === 2 ? 28 : count === 3 ? 20 : 14;
  const maxX = 100 - minX;
  const span = maxX - minX;
  const xs = [];
  for (let i = 0; i < count; i += 1) {
    const base = minX + (span * i) / (count - 1);
    const jitter = (rng() - 0.5) * 6;
    xs.push(Math.round(Math.max(10, Math.min(90, base + jitter))));
  }
  xs.sort((a, b) => a - b);
  // Garante espacamento minimo horizontal para evitar sobreposicao visual
  for (let i = 1; i < xs.length; i += 1) {
    if (xs[i] - xs[i - 1] < 14) {
      xs[i] = Math.min(92, xs[i - 1] + 14);
    }
  }
  return xs;
}

function assignLayerTypes(layer, count, rng) {
  if (layer === 0) return ['start'];
  if (layer === 6) return ['boss'];

  if (layer === 1) {
    const types = ['recruit', 'battle'];
    while (types.length < count) {
      types.push(rng() < 0.65 ? 'treasure' : 'event');
    }
    // Embaralha mantendo diversidade
    for (let i = types.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    return types;
  }

  if (layer === 5) {
    const types = ['shop', rng() < 0.65 ? 'elite' : 'event'];
    while (types.length < count) {
      types.push(rng() < 0.5 ? 'event' : 'battle');
    }
    for (let i = types.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    return types;
  }

  // Camadas 2 a 4: mistura balanceada com baus de tesouro no meio do mapa
  const basePool =
    layer === 2
      ? ['battle', 'event', 'recruit', 'treasure']
      : layer === 3
        ? ['battle', 'treasure', 'elite', 'recruit']
        : ['battle', 'elite', 'event', 'shop'];

  const types = [];
  const counts = {};
  for (let i = 0; i < count; i += 1) {
    let candidate = basePool[i % basePool.length];
    if (i >= basePool.length || rng() < 0.55) {
      const filtered = basePool.filter((t) => {
        if (t === 'shop' && (counts.shop || 0) >= 1) return false;
        if (t === 'recruit' && (counts.recruit || 0) >= 1) return false;
        if (t === 'treasure' && (counts.treasure || 0) >= 1) return false;
        if (t === 'elite' && (counts.elite || 0) >= 2) return false;
        if (t === 'battle' && (counts.battle || 0) >= 2) return false;
        return true;
      });
      candidate = pickRandom(filtered.length > 0 ? filtered : basePool, rng);
    }
    counts[candidate] = (counts[candidate] || 0) + 1;
    types.push(candidate);
  }

  // Garante pelo menos 1 combate ou evento nessas camadas intermediarias
  if (!types.includes('battle') && !types.includes('elite')) {
    types[0] = 'battle';
  }
  if (layer === 3 && !types.includes('treasure') && types.length >= 2) {
    types[types.length - 1] = 'treasure';
  }

  for (let i = types.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  return types;
}

function isNamedEnemy(enemyId) {
  const tpl = ENEMY_POOL[enemyId];
  return Boolean(tpl && tpl.isGeneric === false);
}

function getGenericPoolForIsland(island, faction = 'pirate') {
  const genericIds = new Set();
  for (const list of [island.earlyEncounters || [], island.commonEncounters || []]) {
    for (const enc of list) {
      for (const eid of enc) {
        if (!isNamedEnemy(eid) && (faction !== 'marine' || !isEnemyMarineOrWG(eid))) {
          genericIds.add(eid);
        }
      }
    }
  }
  const arr = [...genericIds];
  if (arr.length > 0) return arr;
  return faction === 'marine'
    ? ['mountain_bandit', 'buggy_thug', 'buggy_bearded']
    : ['marine_fist', 'marine_sword', 'marine_gun'];
}

function pickUniqueEncounter(pool, usedNamedEnemies, island, tier, layer, rng, faction = 'pirate') {
  const candidates = (pool || []).filter((enc) =>
    enc.every((eid) =>
      (!isNamedEnemy(eid) || !usedNamedEnemies.has(eid)) &&
      (faction !== 'marine' || !isEnemyMarineOrWG(eid))
    )
  );

  let chosen = null;
  if (candidates.length > 0) {
    let ordered = candidates;
    if (tier === 'common' && (island.order || 1) >= 2 && layer >= 3) {
      const larger = candidates.filter((enc) => enc.length >= 3);
      if (larger.length > 0) ordered = larger;
    }
    chosen = [...(pickRandom(ordered, rng) || ordered[0])];
  } else {
    const generics = getGenericPoolForIsland(island, faction);
    const targetCount = tier === 'elite'
      ? Math.min(5, (island.order || 1) + 2)
      : Math.min(5, (island.order || 1) + 1);
    chosen = [];
    for (let k = 0; k < targetCount; k += 1) {
      chosen.push(pickRandom(generics, rng) || generics[0]);
    }
  }

  for (const eid of chosen) {
    if (isNamedEnemy(eid)) {
      usedNamedEnemies.add(eid);
    }
  }
  return chosen;
}

function buildPayload(type, island, rng, layer = 2, usedNamedEnemies = new Set(), faction = 'pirate') {
  if (type === 'battle') {
    const useEarly = layer === 1 && Array.isArray(island.earlyEncounters) && island.earlyEncounters.length > 0;
    const pool = useEarly ? island.earlyEncounters : island.commonEncounters;
    const enemyIds = pickUniqueEncounter(pool, usedNamedEnemies, island, 'common', layer, rng, faction);
    return { enemyIds, tier: 'common' };
  }
  if (type === 'elite') {
    const enemyIds = pickUniqueEncounter(island.eliteEncounters, usedNamedEnemies, island, 'elite', layer, rng, faction);
    return { enemyIds, tier: 'elite' };
  }
  if (type === 'boss') {
    const bossData = ENEMY_POOL[island.bossId];
    return {
      enemyIds: [...island.bossEncounter],
      bossId: island.bossId,
      bossName: bossData ? bossData.name : 'Chefe',
      tier: 'boss'
    };
  }
  if (type === 'recruit') {
    return { candidatePool: [...(island.recruitPoolIds || [])] };
  }
  if (type === 'treasure') {
    return { tier: island.shopTier || 1 };
  }
  if (type === 'shop') {
    return { shopTier: island.shopTier || 1 };
  }
  if (type === 'event') {
    return { minIsland: island.order || 1 };
  }
  return {};
}

function addEdge(fromNode, toNode) {
  if (!fromNode.nextIds.includes(toNode.id)) {
    fromNode.nextIds.push(toNode.id);
  }
  if (!toNode.prevIds.includes(fromNode.id)) {
    toNode.prevIds.push(fromNode.id);
  }
}

/**
 * Conecta duas camadas adjacentes sem cruzamento de arestas, priorizando proximidade em x.
 * Caminhada monotonica de (0,0) ate (n-1,m-1) garante cobertura total de entradas e saidas.
 */
function connectLayersPlanar(prevLayer, nextLayer, rng) {
  const n = prevLayer.length;
  const m = nextLayer.length;

  if (n === 1) {
    for (const target of nextLayer) {
      addEdge(prevLayer[0], target);
    }
    return;
  }
  if (m === 1) {
    for (const source of prevLayer) {
      addEdge(source, nextLayer[0]);
    }
    return;
  }

  let i = 0;
  let j = 0;
  addEdge(prevLayer[i], nextLayer[j]);

  while (i < n - 1 || j < m - 1) {
    if (i === n - 1) {
      j += 1;
      addEdge(prevLayer[i], nextLayer[j]);
    } else if (j === m - 1) {
      i += 1;
      addEdge(prevLayer[i], nextLayer[j]);
    } else {
      const distAdvanceI = Math.abs(prevLayer[i + 1].x - nextLayer[j].x);
      const distAdvanceJ = Math.abs(prevLayer[i].x - nextLayer[j + 1].x);
      const distBoth = Math.abs(prevLayer[i + 1].x - nextLayer[j + 1].x);

      if (rng() < 0.35 && distBoth <= Math.min(distAdvanceI, distAdvanceJ) + 12) {
        if (distAdvanceJ <= distAdvanceI) {
          j += 1;
          addEdge(prevLayer[i], nextLayer[j]);
          i += 1;
          addEdge(prevLayer[i], nextLayer[j]);
        } else {
          i += 1;
          addEdge(prevLayer[i], nextLayer[j]);
          j += 1;
          addEdge(prevLayer[i], nextLayer[j]);
        }
      } else if (distAdvanceI < distAdvanceJ) {
        i += 1;
        addEdge(prevLayer[i], nextLayer[j]);
      } else {
        j += 1;
        addEdge(prevLayer[i], nextLayer[j]);
      }
    }
  }
}

/**
 * Gera um mapa DAG vertical de 7 camadas (0 a 6) para a ilha informada.
 * @param {number} islandIndex Indice da ilha (0 a ISLAND_LIST.length - 1)
 * @param {Function} rng Gerador pseudoaleatorio [0,1)
 * @param {object} opts Opcoes do Modo Cronica ({ faction, effectiveIslandIndex })
 */
export function generateIslandMap(islandIndex = 0, rng = Math.random, opts = {}) {
  const safeIndex = Math.max(0, Math.min(ISLAND_LIST.length - 1, islandIndex));
  const faction = opts?.faction === 'marine' ? 'marine' : 'pirate';
  const effectiveIslandIndex = typeof opts?.effectiveIslandIndex === 'number'
    ? Math.max(0, Math.min(ISLAND_LIST.length - 1, opts.effectiveIslandIndex))
    : safeIndex;
  const rawIsland = ISLAND_LIST[safeIndex];
  const island = faction === 'marine' ? getMarineSanitizedIsland(rawIsland) : rawIsland;
  const layers = [];
  const nodes = [];
  const nodeById = {};
  const usedNamedEnemies = new Set();
  for (const eid of island.bossEncounter || []) {
    if (isNamedEnemy(eid)) usedNamedEnemies.add(eid);
  }

  for (let layer = 0; layer <= 6; layer += 1) {
    let count = 1;
    if (layer === 1 || layer === 5) {
      count = randInt(2, 3, rng);
    } else if (layer >= 2 && layer <= 4) {
      count = randInt(3, 4, rng);
    }

    const xs = computeLayerXs(count, rng);
    const types = assignLayerTypes(layer, count, rng);
    const layerNodes = [];

    for (let col = 0; col < count; col += 1) {
      const type = types[col];
      const id = `i${safeIndex}_l${layer}_c${col}`;
      const bossData = type === 'boss' ? ENEMY_POOL[island.bossId] : null;
      const label =
        type === 'boss' && bossData
          ? `Chefe: ${bossData.shortName}`
          : NODE_LABELS[type] || 'Rota';

      const node = {
        id,
        layer,
        col,
        x: xs[col],
        y: Y_BY_LAYER[layer],
        type,
        label,
        visited: layer === 0,
        completed: layer === 0,
        nextIds: [],
        prevIds: [],
        payload: buildPayload(type, island, rng, layer, usedNamedEnemies, faction)
      };

      layerNodes.push(node);
      nodes.push(node);
      nodeById[id] = node;
    }

    layers.push(layerNodes);
  }

  for (let layer = 0; layer < 6; layer += 1) {
    connectLayersPlanar(layers[layer], layers[layer + 1], rng);
  }

  return {
    islandIndex: safeIndex,
    effectiveIslandIndex,
    faction,
    revisitCount: Math.max(0, Number(opts?.revisitCount || 0)),
    islandId: island.id,
    islandName: island.name,
    layers,
    nodes,
    nodeById,
    currentNodeId: layers[0][0].id
  };
}

/**
 * Retorna array de IDs dos nos ainda nao concluidos acessiveis a partir do no atual.
 * @param {object} map Mapa gerado por generateIslandMap
 * @param {string|null} currentNodeIdOverride Opcional, sobrescreve map.currentNodeId
 */
export function getAccessibleNodeIds(map, currentNodeIdOverride = null) {
  if (!map || !map.nodes) return [];
  const currentId = currentNodeIdOverride || map.currentNodeId;
  const current = map.nodeById ? map.nodeById[currentId] : map.nodes.find((n) => n.id === currentId);
  if (!current || !Array.isArray(current.nextIds)) return [];

  return current.nextIds.filter((nextId) => {
    const target = map.nodeById ? map.nodeById[nextId] : map.nodes.find((n) => n.id === nextId);
    return Boolean(target && !target.completed);
  });
}
