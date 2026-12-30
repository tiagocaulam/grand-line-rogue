// Grafo nao-linear canonico das 26 ilhas (East Blue, Paraiso, Novo Mundo)
// e substituicoes piratas para a rota da Marinha.

import { ISLAND_LIST, ISLANDS } from './islands.js';
import { WORLD_CHARTS } from './assets.js';
import { isEnemyMarineOrWG } from './factions.js';

export const WORLD_SEAS = {
  east_blue: {
    id: 'east_blue',
    name: 'East Blue',
    subtitle: 'Mares Iniciais',
    chartBg: WORLD_CHARTS.east_blue,
    unlockHint: 'Aberto desde o início da jornada.'
  },
  paradise: {
    id: 'paradise',
    name: 'Paraíso (Grand Line)',
    subtitle: 'Primeira Metade da Grand Line',
    chartBg: WORLD_CHARTS.paradise,
    unlockHint: 'Conquiste Loguetown para cruzar a Reverse Mountain.'
  },
  new_world: {
    id: 'new_world',
    name: 'Novo Mundo',
    subtitle: 'Os Mares dos Imperadores',
    chartBg: WORLD_CHARTS.new_world,
    unlockHint: 'Conquiste Sabaody ou Marineford para submergir rumo ao Novo Mundo.'
  }
};

export const WORLD_SEA_LIST = [WORLD_SEAS.east_blue, WORLD_SEAS.paradise, WORLD_SEAS.new_world];

// Coordenadas (x%, y%) posicionadas exatamente sobre os marcos das 3 cartas nauticas pixel art
export const WORLD_NODES = {
  // === EAST BLUE ===
  shells_town: {
    islandId: 'shells_town',
    sea: 'east_blue',
    x: 12, y: 46,
    neighbors: ['orange_town', 'syrup_village'],
    isStart: true
  },
  orange_town: {
    islandId: 'orange_town',
    sea: 'east_blue',
    x: 36, y: 28,
    neighbors: ['shells_town', 'syrup_village', 'baratie']
  },
  syrup_village: {
    islandId: 'syrup_village',
    sea: 'east_blue',
    x: 34, y: 71,
    neighbors: ['shells_town', 'orange_town', 'arlong_park']
  },
  baratie: {
    islandId: 'baratie',
    sea: 'east_blue',
    x: 62, y: 27,
    neighbors: ['orange_town', 'arlong_park', 'loguetown']
  },
  arlong_park: {
    islandId: 'arlong_park',
    sea: 'east_blue',
    x: 61, y: 74,
    neighbors: ['syrup_village', 'baratie', 'loguetown']
  },
  loguetown: {
    islandId: 'loguetown',
    sea: 'east_blue',
    x: 84, y: 47,
    neighbors: ['baratie', 'arlong_park', 'whisky_peak'],
    isSeaGateway: true,
    unlocksSea: 'paradise'
  },

  // === PARAISO (GRAND LINE) ===
  whisky_peak: {
    islandId: 'whisky_peak',
    sea: 'paradise',
    x: 15, y: 46,
    neighbors: ['loguetown', 'little_garden', 'drum_island']
  },
  little_garden: {
    islandId: 'little_garden',
    sea: 'paradise',
    x: 21, y: 72,
    neighbors: ['whisky_peak', 'drum_island', 'alabasta']
  },
  drum_island: {
    islandId: 'drum_island',
    sea: 'paradise',
    x: 28, y: 38,
    neighbors: ['whisky_peak', 'little_garden', 'alabasta']
  },
  alabasta: {
    islandId: 'alabasta',
    sea: 'paradise',
    x: 37, y: 62,
    neighbors: ['little_garden', 'drum_island', 'jaya', 'water_7']
  },
  jaya: {
    islandId: 'jaya',
    sea: 'paradise',
    x: 48, y: 46,
    neighbors: ['alabasta', 'skypiea']
  },
  skypiea: {
    islandId: 'skypiea',
    sea: 'paradise',
    x: 48, y: 24,
    neighbors: ['jaya', 'thriller_bark']
  },
  water_7: {
    islandId: 'water_7',
    sea: 'paradise',
    x: 54, y: 66,
    neighbors: ['alabasta', 'enies_lobby']
  },
  enies_lobby: {
    islandId: 'enies_lobby',
    sea: 'paradise',
    x: 63, y: 36,
    neighbors: ['water_7', 'thriller_bark']
  },
  thriller_bark: {
    islandId: 'thriller_bark',
    sea: 'paradise',
    x: 68, y: 57,
    neighbors: ['skypiea', 'enies_lobby', 'sabaody']
  },
  sabaody: {
    islandId: 'sabaody',
    sea: 'paradise',
    x: 77, y: 34,
    neighbors: ['thriller_bark', 'amazon_lily', 'impel_down', 'fishman_island'],
    unlocksSea: 'new_world'
  },
  amazon_lily: {
    islandId: 'amazon_lily',
    sea: 'paradise',
    x: 90, y: 34,
    neighbors: ['sabaody', 'impel_down', 'marineford']
  },
  impel_down: {
    islandId: 'impel_down',
    sea: 'paradise',
    x: 79, y: 73,
    neighbors: ['sabaody', 'amazon_lily', 'marineford']
  },
  marineford: {
    islandId: 'marineford',
    sea: 'paradise',
    x: 87, y: 52,
    neighbors: ['amazon_lily', 'impel_down', 'fishman_island'],
    isSeaGateway: true,
    unlocksSea: 'new_world'
  },

  // === NOVO MUNDO ===
  fishman_island: {
    islandId: 'fishman_island',
    sea: 'new_world',
    x: 16, y: 52,
    neighbors: ['sabaody', 'marineford', 'punk_hazard', 'dressrosa']
  },
  punk_hazard: {
    islandId: 'punk_hazard',
    sea: 'new_world',
    x: 32, y: 30,
    neighbors: ['fishman_island', 'dressrosa', 'zou']
  },
  dressrosa: {
    islandId: 'dressrosa',
    sea: 'new_world',
    x: 31, y: 73,
    neighbors: ['fishman_island', 'punk_hazard', 'zou']
  },
  zou: {
    islandId: 'zou',
    sea: 'new_world',
    x: 50, y: 48,
    neighbors: ['punk_hazard', 'dressrosa', 'whole_cake', 'wano']
  },
  whole_cake: {
    islandId: 'whole_cake',
    sea: 'new_world',
    x: 67, y: 28,
    neighbors: ['zou', 'wano', 'egghead']
  },
  wano: {
    islandId: 'wano',
    sea: 'new_world',
    x: 69, y: 74,
    neighbors: ['zou', 'whole_cake', 'egghead']
  },
  egghead: {
    islandId: 'egghead',
    sea: 'new_world',
    x: 85, y: 47,
    neighbors: ['whole_cake', 'wano'],
    isFinal: true
  }
};

export const WORLD_NODE_LIST = Object.values(WORLD_NODES);

// Encontros 100% piratas/criminosos para substituir tropas e chefes da Marinha/WG na rota Marinheiro
export const MARINE_ISLAND_OVERRIDES = {
  shells_town: {
    subtitle: 'Operação de Defesa da Base contra Bandidos e Alvida',
    description: 'Bandidos das montanhas e a tripulação de Alvida cercaram o porto de Shells Town. Expulse os piratas para iniciar sua carreira na Marinha!',
    bossId: 'alvida_pirate_boss',
    earlyEncounters: [
      ['mountain_bandit'],
      ['buggy_thug']
    ],
    commonEncounters: [
      ['mountain_bandit'],
      ['buggy_thug'],
      ['mountain_bandit', 'buggy_thug'],
      ['buggy_bearded', 'mountain_bandit']
    ],
    eliteEncounters: [
      ['higuma', 'mountain_bandit'],
      ['buggy_cannoneer', 'buggy_thug', 'mountain_bandit']
    ],
    bossEncounter: ['alvida_pirate_boss', 'mountain_bandit', 'buggy_thug']
  },
  orange_town: {
    subtitle: 'Cerco ao Bando do Palhaço Buggy',
    description: 'Responda ao chamado de socorro dos moradores e capture Buggy, o Palhaço, e sua tripulação circense.',
    commonEncounters: [
      ['buggy_cannoneer', 'buggy_thug', 'buggy_bearded'],
      ['buggy_thug', 'buggy_bearded', 'buggy_thug'],
      ['buggy_cannoneer', 'buggy_thug', 'buggy_bearded', 'buggy_thug'],
      ['mountain_bandit', 'buggy_thug', 'buggy_bearded']
    ]
  },
  arlong_park: {
    subtitle: 'Incursão Naval contra os Piratas Homens-Peixe',
    description: 'A Marinha descobriu a opressão em Cocoyashi. Invada Arlong Park e prenda todo o bando de Arlong.',
    commonEncounters: [
      ['fishman_karate', 'fishman_sword', 'fishman_pistol'],
      ['fishman_sword', 'fishman_pistol', 'fishman_spear', 'pirate_medic'],
      ['fishman_spear', 'fishman_pistol', 'fishman_karate', 'fishman_sword'],
      ['fishman_karate', 'fishman_spear', 'fishman_sword', 'fishman_pistol']
    ]
  },
  loguetown: {
    subtitle: 'Interceptação Pirata na Cidade do Começo e do Fim',
    description: 'Bandos perigosos se reúnem na praça antes de entrar na Grand Line. Capture Buggy e Alvida antes que fujam!',
    bossId: 'buggy',
    commonEncounters: [
      ['buggy_thug', 'buggy_bearded', 'buggy_cannoneer'],
      ['blackcat_saber', 'blackcat_gun', 'pirate_medic'],
      ['krieg_fighter', 'krieg_slasher', 'krieg_shooter'],
      ['buggy_cannoneer', 'blackcat_halberd', 'krieg_shooter']
    ],
    eliteEncounters: [
      ['cabaji', 'mohji_richie', 'buggy_cannoneer'],
      ['alvida_pirate_boss', 'buggy_bearded', 'buggy_thug']
    ],
    bossEncounter: ['buggy', 'alvida_pirate_boss', 'buggy_cannoneer', 'buggy_thug']
  },
  water_7: {
    subtitle: 'Conflito no Porto com Gangues de Desmanche',
    description: 'Gangues e piratas infiltrados causam tumulto nos canais de Water 7. Restabeleça a ordem nos estaleiros!',
    bossId: 'zambai',
    commonEncounters: [
      ['w7_axeman', 'w7_spearman', 'w7_gunner'],
      ['jaya_brawler', 'jaya_blade', 'w7_gunner'],
      ['w7_axeman', 'jaya_demolisher', 'w7_spearman', 'pirate_medic']
    ],
    eliteEncounters: [
      ['sarquiss', 'w7_axeman', 'w7_gunner'],
      ['masira', 'shoujou', 'w7_spearman']
    ],
    bossEncounter: ['zambai', 'w7_axeman', 'w7_spearman', 'w7_gunner']
  },
  enies_lobby: {
    subtitle: 'Defesa da Ilha Judicial contra Invasão Pirata',
    description: 'Piratas audaciosos tentam invadir a Ilha Judicial! Impeça que atravessem os Portões da Justiça.',
    bossId: 'bellamy',
    commonEncounters: [
      ['w7_axeman', 'w7_spearman', 'w7_gunner', 'pirate_medic'],
      ['jaya_brawler', 'jaya_blade', 'jaya_gunner', 'jaya_demolisher'],
      ['bw_bazooka', 'bw_saber_alabasta', 'bw_pistol_alabasta', 'bw_medic']
    ],
    eliteEncounters: [
      ['mr2', 'w7_axeman', 'w7_gunner'],
      ['zambai', 'sarquiss', 'w7_spearman']
    ],
    bossEncounter: ['bellamy', 'sarquiss', 'w7_axeman', 'w7_gunner']
  },
  sabaody: {
    subtitle: 'Caçada aos Supernovas da Pior Geração',
    description: 'Piratas com recompensas acima de 100 milhões aportaram nos mangues. Capture Kid, Law e Killer!',
    bossId: 'kid_enemy',
    commonEncounters: [
      ['sabaody_hunter', 'sabaody_blade', 'pirate_medic'],
      ['sabaody_blade', 'jaya_gunner', 'sabaody_hunter'],
      ['sabaody_hunter', 'sabaody_blade', 'jaya_demolisher', 'bw_medic']
    ],
    eliteEncounters: [
      ['killer_enemy', 'sabaody_blade', 'sabaody_hunter'],
      ['law_enemy', 'sabaody_blade', 'pirate_medic'],
      ['x_drake_enemy', 'sabaody_hunter', 'sabaody_blade']
    ],
    bossEncounter: ['kid_enemy', 'killer_enemy', 'sabaody_blade', 'sabaody_hunter']
  },
  impel_down: {
    subtitle: 'Contenção da Grande Rebelião de Prisioneiros',
    description: 'Uma fuga em massa abriu os portões dos andares inferiores! Capture Shiryu e os fugitivos antes que alcancem o mar.',
    bossId: 'shiryu_enemy',
    commonEncounters: [
      ['bw_knuckle_alabasta', 'bw_saber_alabasta', 'bw_pistol_alabasta'],
      ['fishman_karate', 'jaya_brawler', 'pirate_medic'],
      ['tb_soldier_str', 'tb_soldier_dex', 'bw_bazooka']
    ],
    eliteEncounters: [
      ['doc_q_enemy', 'bw_knuckle_alabasta', 'bw_pistol_alabasta'],
      ['mr2', 'mr3', 'bw_medic'],
      ['crocodile', 'bw_saber_alabasta', 'bw_bazooka']
    ],
    bossEncounter: ['shiryu_enemy', 'doc_q_enemy', 'bw_knuckle_alabasta', 'bw_pistol_alabasta']
  },
  marineford: {
    subtitle: 'Guerra dos Melhores — Defesa do QG da Marinha',
    description: 'A gigantesca frota de Edward Newgate invadiu a baía! Defenda Marineford contra os comandantes e o próprio Barba Branca!',
    bossId: 'whitebeard_enemy',
    commonEncounters: [
      ['jaya_brawler', 'jaya_blade', 'jaya_gunner', 'pirate_medic'],
      ['fishman_karate', 'fishman_sword', 'fishman_pistol', 'jaya_demolisher'],
      ['sabaody_blade', 'sabaody_hunter', 'bw_bazooka', 'bw_medic']
    ],
    eliteEncounters: [
      ['marco_enemy', 'jaya_blade', 'jaya_gunner'],
      ['jozu_enemy', 'sabaody_hunter', 'pirate_medic'],
      ['ace_enemy', 'fishman_karate', 'jaya_blade']
    ],
    bossEncounter: ['whitebeard_enemy', 'marco_enemy', 'jozu_enemy', 'ace_enemy']
  },
  punk_hazard: {
    subtitle: 'Operação de Limpeza no Laboratório de Caesar Clown',
    description: 'Capture o cientista clandestino Caesar Clown e seus mercenários infiltrados na ilha de gelo e fogo.',
    commonEncounters: [
      ['ph_hazmat', 'ph_gunner', 'pirate_medic'],
      ['ph_hazmat', 'ph_gunner', 'dr_officer'],
      ['ph_gunner', 'ph_hazmat', 'bw_medic', 'dr_gladiator']
    ],
    eliteEncounters: [
      ['monet', 'ph_hazmat', 'ph_gunner'],
      ['law_enemy', 'ph_gunner', 'pirate_medic']
    ],
    bossEncounter: ['caesar_clown', 'monet', 'ph_hazmat', 'ph_gunner']
  },
  egghead: {
    subtitle: 'Bloqueio Total contra a Frota do Barba Negra',
    description: 'O Imperador Barba Negra invadiu a Ilha do Futuro! Derrote Teach e seus capitães para consagrar a justiça absoluta nos mares!',
    bossId: 'blackbeard_enemy',
    commonEncounters: [
      ['pleasures_beast', 'gifters_beast', 'wano_medic'],
      ['sabaody_blade', 'sabaody_hunter', 'dr_officer', 'dr_medic'],
      ['chess_soldier', 'homie_guard', 'wc_medic']
    ],
    eliteEncounters: [
      ['shiryu_enemy', 'doc_q_enemy', 'sabaody_hunter'],
      ['kid_enemy', 'killer_enemy', 'pleasures_beast']
    ],
    bossEncounter: ['blackbeard_enemy', 'shiryu_enemy', 'doc_q_enemy', 'gifters_beast']
  }
};

const PIRATE_FALLBACK_IDS = ['mountain_bandit', 'buggy_thug', 'buggy_bearded', 'fishman_karate', 'jaya_brawler'];

export function getMarineSanitizedIsland(island) {
  if (!island) return island;
  const ov = MARINE_ISLAND_OVERRIDES[island.id] || {};
  const filterEncList = (list) => {
    const out = [];
    for (const enc of list || []) {
      const cleaned = enc.filter((id) => !isEnemyMarineOrWG(id));
      if (cleaned.length > 0) out.push(cleaned);
    }
    return out;
  };

  let early = ov.earlyEncounters ? filterEncList(ov.earlyEncounters) : filterEncList(island.earlyEncounters);
  let common = ov.commonEncounters ? filterEncList(ov.commonEncounters) : filterEncList(island.commonEncounters);
  let elite = ov.eliteEncounters ? filterEncList(ov.eliteEncounters) : filterEncList(island.eliteEncounters);
  let bossEnc = ov.bossEncounter ? [...ov.bossEncounter].filter((id) => !isEnemyMarineOrWG(id)) : [...(island.bossEncounter || [])].filter((id) => !isEnemyMarineOrWG(id));
  let bossId = ov.bossId || island.bossId;

  if (isEnemyMarineOrWG(bossId)) {
    bossId = bossEnc[0] || 'buggy';
  }
  if (common.length === 0) common = [[PIRATE_FALLBACK_IDS[0], PIRATE_FALLBACK_IDS[1]]];
  if (early.length === 0 && Array.isArray(island.earlyEncounters) && island.earlyEncounters.length > 0) {
    early = [[PIRATE_FALLBACK_IDS[0]], [PIRATE_FALLBACK_IDS[1]]];
  }
  if (elite.length === 0) elite = [[bossId, PIRATE_FALLBACK_IDS[2]]];
  if (bossEnc.length === 0) bossEnc = [bossId, PIRATE_FALLBACK_IDS[0]];

  return {
    ...island,
    subtitle: ov.subtitle || island.subtitle,
    description: ov.description || island.description,
    bossId,
    earlyEncounters: early,
    commonEncounters: common,
    eliteEncounters: elite,
    bossEncounter: bossEnc
  };
}

export function createInitialWorldState() {
  return {
    currentSea: 'east_blue',
    currentIslandId: 'shells_town',
    visitedIslandIds: ['shells_town'],
    islandVisitCounts: { shells_town: 1 },
    completedIslandIds: [],
    unlockedSeaIds: ['east_blue']
  };
}

export function getIslandRevisitCount(world, islandId) {
  const w = world?.world || world;
  const visits = Number(w?.islandVisitCounts?.[islandId] || 0);
  if (visits > 0) return Math.max(0, visits - 1);
  return 0;
}

export function getRevisitDifficultyProfile(revisitCount = 0) {
  const n = Math.max(0, Math.floor(Number(revisitCount || 0)));
  if (n <= 0) {
    return {
      revisitCount: 0,
      levelBonus: 0,
      hpMult: 1,
      atkMult: 1,
      defMult: 1,
      spdMult: 1,
      hakiBonus: 0,
      berryMult: 1,
      xpMult: 1,
      dangerLabel: ''
    };
  }
  const dangerLabel = n === 1
    ? 'Perigo Elevado'
    : n === 2
      ? 'Ameaça Extrema'
      : n === 3
        ? 'Pesadelo dos Mares'
        : 'Inferno Yonkou';
  return {
    revisitCount: n,
    levelBonus: n * 3,
    hpMult: Math.pow(1.20, n),
    atkMult: Math.pow(1.18, n),
    defMult: Math.pow(1.10, n),
    spdMult: Math.min(1.8, Math.pow(1.06, n)),
    hakiBonus: n,
    berryMult: 1 + n * 0.45,
    xpMult: 1 + n * 0.30,
    dangerLabel
  };
}

export function getAvailableWorldIslandIds(world) {
  if (!world) return ['shells_town'];
  const completed = new Set(world.completedIslandIds || []);
  const available = new Set(['shells_town']);
  if (world.currentIslandId) available.add(world.currentIslandId);
  for (const id of world.visitedIslandIds || []) available.add(id);

  for (const cid of completed) {
    const node = WORLD_NODES[cid];
    if (!node) continue;
    for (const nid of node.neighbors || []) {
      available.add(nid);
    }
  }
  return [...available].filter((id) => Boolean(WORLD_NODES[id]));
}

export function isSeaUnlocked(world, seaId) {
  if (!world) return seaId === 'east_blue';
  if (seaId === 'east_blue') return true;
  const completed = new Set(world.completedIslandIds || []);
  if (seaId === 'paradise') {
    return completed.has('loguetown') || (world.unlockedSeaIds || []).includes('paradise');
  }
  if (seaId === 'new_world') {
    return completed.has('sabaody') || completed.has('marineford') || (world.unlockedSeaIds || []).includes('new_world');
  }
  return false;
}

export function getChronicleEffectiveIslandIndex(run, islandId) {
  const baseIdx = Math.max(0, ISLAND_LIST.findIndex((isl) => isl.id === islandId));
  const completedCount = (run?.world?.completedIslandIds || []).length;
  // Mantem desafio justo caso o jogador escolha rotas paralelas fora de ordem
  return Math.max(baseIdx, Math.min(ISLAND_LIST.length - 1, Math.round(baseIdx * 0.65 + completedCount * 0.35)));
}

export function getIslandById(islandId) {
  return ISLANDS[islandId] || ISLAND_LIST[0];
}
