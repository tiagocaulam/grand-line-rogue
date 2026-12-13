import { PIXEL_MAPS, PIXEL_ARENAS } from './assets.js';

export const ISLANDS = {
  shells_town: {
    id: 'shells_town',
    order: 1,
    name: 'Shells Town',
    subtitle: 'Base da 153a Divisão da Marinha',
    description: 'Cidade portuária controlada com mão de ferro pelo tirano Capitão Morgan e seu filho mimado Helmeppo.',
    levelRange: [1, 4],
    bossId: 'morgan',
    mapBg: PIXEL_MAPS.shells_town,
    arenaBg: PIXEL_ARENAS.shells_town,
    oceanBg: PIXEL_MAPS.oceanBg,
    earlyEncounters: [
      ['marine_fist'],
      ['marine_sword'],
      ['marine_gun'],
      ['mountain_bandit']
    ],
    commonEncounters: [
      ['marine_fist', 'marine_sword'],
      ['marine_sword', 'marine_gun'],
      ['marine_fist', 'marine_gun'],
      ['mountain_bandit', 'higuma'],
      ['marine_fist', 'marine_sword', 'marine_gun']
    ],
    eliteEncounters: [
      ['alvida_iron', 'mountain_bandit', 'mountain_bandit'],
      ['helmeppo', 'marine_sword', 'marine_gun']
    ],
    bossEncounter: ['morgan', 'marine_sword', 'marine_gun'],
    recruitPoolIds: ['nami', 'coby', 'yosaku', 'johnny', 'gaimon', 'fullbody_ally', 'helmeppo_ally', 'higuma_ally', 'alvida_smooth'],
    shopTier: 1
  },
  orange_town: {
    id: 'orange_town',
    order: 2,
    name: 'Orange Town',
    subtitle: 'Território do Bando do Buggy',
    description: 'Vila comercial evacuada às pressas após os bombardeios contínuos de Buggy, o Palhaço, e seu bando circense.',
    levelRange: [4, 7],
    bossId: 'buggy',
    mapBg: PIXEL_MAPS.orange_town,
    arenaBg: PIXEL_ARENAS.orange_town,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['buggy_cannoneer', 'buggy_thug', 'buggy_bearded'],
      ['buggy_thug', 'buggy_bearded', 'buggy_thug'],
      ['buggy_cannoneer', 'buggy_thug', 'buggy_bearded', 'buggy_thug'],
      ['marine_fist', 'marine_sword', 'marine_gun', 'marine_fist']
    ],
    eliteEncounters: [
      ['mohji_richie', 'buggy_thug', 'buggy_cannoneer'],
      ['cabaji', 'buggy_bearded', 'buggy_thug']
    ],
    bossEncounter: ['buggy', 'buggy_cannoneer', 'buggy_thug', 'buggy_bearded'],
    recruitPoolIds: ['nami', 'usopp', 'chopper', 'zeff', 'gin', 'patty', 'carne', 'alvida_smooth', 'mohji_ally', 'cabaji_ally', 'helmeppo_ally', 'higuma_ally'],
    shopTier: 2
  },
  syrup_village: {
    id: 'syrup_village',
    order: 3,
    name: 'Vila Syrup',
    subtitle: 'Plano Sombrio do Bando do Gato Preto',
    description: 'Vila pacata cercada por falésias onde o mordomo Klahadore esconde sua verdadeira identidade como Capitão Kuro.',
    levelRange: [6, 9],
    bossId: 'kuro',
    mapBg: PIXEL_MAPS.syrup_village,
    arenaBg: PIXEL_ARENAS.syrup_village,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['blackcat_fist', 'blackcat_saber', 'blackcat_gun'],
      ['blackcat_saber', 'blackcat_halberd', 'blackcat_gun', 'blackcat_fist'],
      ['blackcat_halberd', 'blackcat_gun', 'blackcat_fist', 'blackcat_saber', 'blackcat_fist'],
      ['buggy_bearded', 'buggy_cannoneer', 'blackcat_saber', 'blackcat_gun']
    ],
    eliteEncounters: [
      ['siam', 'butchie', 'blackcat_fist', 'blackcat_gun'],
      ['django', 'blackcat_halberd', 'blackcat_saber', 'blackcat_gun']
    ],
    bossEncounter: ['kuro', 'blackcat_saber', 'blackcat_halberd', 'blackcat_gun'],
    recruitPoolIds: ['usopp', 'chopper', 'zeff', 'gin', 'alvida_smooth', 'patty', 'carne', 'django_ally', 'mohji_ally', 'cabaji_ally'],
    shopTier: 3
  },
  baratie: {
    id: 'baratie',
    order: 4,
    name: 'Baratie',
    subtitle: 'Restaurante Flutuante sob Ataque da Frota de Krieg',
    description: 'O famoso restaurante marítimo do Chef Zeff é invadido pela faminta Frota Pirata de Don Krieg, o homem mais temido do East Blue.',
    levelRange: [8, 11],
    bossId: 'don_krieg',
    mapBg: PIXEL_MAPS.baratie,
    arenaBg: PIXEL_ARENAS.baratie,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['krieg_fighter', 'krieg_slasher', 'krieg_shooter'],
      ['krieg_slasher', 'krieg_shooter', 'krieg_striker'],
      ['krieg_striker', 'krieg_shooter', 'krieg_fighter', 'krieg_slasher'],
      ['krieg_fighter', 'krieg_striker', 'krieg_slasher', 'krieg_shooter']
    ],
    eliteEncounters: [
      ['pearl', 'krieg_fighter', 'krieg_slasher'],
      ['gin_enemy', 'krieg_slasher', 'krieg_shooter', 'krieg_striker']
    ],
    bossEncounter: ['don_krieg', 'krieg_fighter', 'krieg_slasher', 'krieg_shooter'],
    recruitPoolIds: ['sanji', 'zeff', 'patty', 'carne', 'gin', 'pearl_ally', 'usopp', 'chopper', 'tashigi', 'smoker_ally', 'django_ally', 'yosaku', 'johnny'],
    shopTier: 4
  },
  arlong_park: {
    id: 'arlong_park',
    order: 5,
    name: 'Arlong Park',
    subtitle: 'Domínio dos Piratas Homens-Peixe',
    description: 'A fortaleza de Arlong oprime a Vila Cocoyashi há oito anos, com a cumplicidade do corrupto Capitão Nezumi da Marinha.',
    levelRange: [10, 13],
    bossId: 'arlong',
    mapBg: PIXEL_MAPS.arlong_park,
    arenaBg: PIXEL_ARENAS.arlong_park,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['fishman_karate', 'fishman_sword', 'fishman_pistol'],
      ['fishman_sword', 'fishman_pistol', 'fishman_spear'],
      ['fishman_spear', 'fishman_pistol', 'fishman_karate', 'fishman_sword'],
      ['fishman_karate', 'fishman_spear', 'fishman_sword', 'fishman_pistol'],
      ['nezumi', 'fishman_pistol', 'fishman_karate']
    ],
    eliteEncounters: [
      ['kuroobi', 'fishman_karate', 'fishman_spear'],
      ['choo', 'fishman_pistol', 'fishman_spear', 'fishman_sword'],
      ['hatchan', 'fishman_sword', 'fishman_karate']
    ],
    bossEncounter: ['arlong', 'fishman_karate', 'fishman_sword', 'fishman_spear', 'fishman_pistol'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'zeff', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'cabaji_ally', 'yosaku', 'johnny'],
    shopTier: 5
  },
  loguetown: {
    id: 'loguetown',
    order: 6,
    name: 'Loguetown',
    subtitle: 'A Cidade do Começo e do Fim',
    description: 'Onde Gol D. Roger nasceu e foi executado. O Capitão Smoker guarda a última parada antes da Grand Line.',
    levelRange: [12, 15],
    bossId: 'smoker_enemy',
    mapBg: PIXEL_MAPS.loguetown,
    arenaBg: PIXEL_ARENAS.loguetown,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['navy_knuckle', 'navy_saber', 'navy_pistol'],
      ['navy_saber', 'navy_pistol', 'navy_cannon'],
      ['navy_halberd', 'navy_cannon', 'navy_knuckle', 'navy_saber'],
      ['navy_knuckle', 'navy_halberd', 'navy_pistol', 'navy_cannon', 'navy_saber']
    ],
    eliteEncounters: [
      ['tashigi_enemy', 'navy_saber', 'navy_pistol', 'navy_cannon']
    ],
    bossEncounter: ['smoker_enemy', 'navy_knuckle', 'navy_saber', 'navy_halberd', 'navy_pistol'],
    recruitPoolIds: ['sanji', 'usopp', 'chopper', 'zeff', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'cabaji_ally', 'mohji_ally', 'alvida_smooth', 'fullbody_ally'],
    shopTier: 6
  },
  whisky_peak: {
    id: 'whisky_peak',
    order: 7,
    name: 'Whisky Peak',
    subtitle: 'A Cidade dos Caçadores de Recompensa',
    description: 'Uma recepção calorosa esconde a armadilha da Baroque Works. Mr. 5 e Miss Valentine caçam a Princesa Vivi.',
    levelRange: [14, 17],
    bossId: 'mr5',
    mapBg: PIXEL_MAPS.whisky_peak,
    arenaBg: PIXEL_ARENAS.whisky_peak,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_millions_knuckle', 'bw_millions_saber', 'bw_millions_pistol'],
      ['bw_millions_saber', 'bw_millions_pistol', 'bw_millions_polearm'],
      ['bw_millions_polearm', 'bw_millions_pistol', 'bw_millions_knuckle', 'bw_millions_saber'],
      ['bw_millions_knuckle', 'bw_millions_polearm', 'bw_millions_saber', 'bw_millions_pistol', 'bw_millions_knuckle']
    ],
    eliteEncounters: [
      ['mr9', 'bw_millions_knuckle', 'bw_millions_saber'],
      ['mr8', 'bw_millions_pistol', 'bw_millions_saber', 'bw_millions_polearm']
    ],
    bossEncounter: ['mr5', 'miss_valentine', 'bw_millions_knuckle', 'bw_millions_saber'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'cabaji_ally', 'zeff', 'alvida_smooth'],
    shopTier: 7
  },
  little_garden: {
    id: 'little_garden',
    order: 8,
    name: 'Little Garden',
    subtitle: 'Ilha Pré-Histórica dos Gigantes',
    description: 'Selva jurássica onde os gigantes Dorry e Brogy duelam há 100 anos, enquanto Mr. 3 prepara sua armadilha de cera.',
    levelRange: [16, 19],
    bossId: 'mr3',
    mapBg: PIXEL_MAPS.little_garden,
    arenaBg: PIXEL_ARENAS.little_garden,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_billions_knuckle', 'bw_billions_saber', 'bw_billions_pistol'],
      ['bw_billions_saber', 'bw_billions_pistol', 'bw_billions_halberd'],
      ['bw_billions_halberd', 'bw_billions_pistol', 'bw_billions_knuckle', 'bw_billions_saber'],
      ['bw_billions_knuckle', 'bw_billions_halberd', 'bw_billions_saber', 'bw_billions_pistol', 'bw_billions_knuckle']
    ],
    eliteEncounters: [
      ['dorry_enemy', 'bw_billions_knuckle', 'bw_billions_pistol'],
      ['bw_billions_halberd', 'bw_billions_knuckle', 'bw_billions_pistol', 'bw_billions_saber']
    ],
    bossEncounter: ['mr3', 'miss_goldenweek', 'bw_billions_knuckle', 'bw_billions_saber', 'bw_billions_pistol'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'yosaku', 'johnny'],
    shopTier: 8
  },
  drum_island: {
    id: 'drum_island',
    order: 9,
    name: 'Ilha de Drum',
    subtitle: 'O Reino Sem Médicos',
    description: 'Ilha de inverno eterno. O tirano Wapol retorna com Chess e Kuromarimo para reconquistar o castelo no topo das montanhas.',
    levelRange: [18, 21],
    bossId: 'wapol',
    mapBg: PIXEL_MAPS.drum_island,
    arenaBg: PIXEL_ARENAS.drum_island,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol'],
      ['drum_soldier_saber', 'drum_soldier_pistol', 'drum_soldier_cannon'],
      ['drum_soldier_halberd', 'drum_soldier_cannon', 'drum_soldier_saber', 'drum_soldier_pistol'],
      ['drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol', 'drum_soldier_cannon', 'drum_soldier_saber']
    ],
    eliteEncounters: [
      ['kuromarimo', 'drum_soldier_saber', 'drum_soldier_halberd'],
      ['chessmarimo', 'drum_soldier_pistol', 'drum_soldier_cannon']
    ],
    bossEncounter: ['wapol', 'chess', 'drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'patty', 'carne'],
    shopTier: 9
  },
  alabasta: {
    id: 'alabasta',
    order: 10,
    name: 'Alabasta',
    subtitle: 'O Reino do Deserto e a Utopia de Crocodile',
    description: 'A guerra civil arde em Alubarna. Mr. 0 (Sir Crocodile) está prestes a tomar o reino e o segredo de Pluton.',
    levelRange: [20, 23],
    bossId: 'crocodile',
    mapBg: PIXEL_MAPS.alabasta,
    arenaBg: PIXEL_ARENAS.alabasta,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_knuckle_alabasta', 'bw_saber_alabasta', 'bw_pistol_alabasta'],
      ['bw_saber_alabasta', 'bw_pistol_alabasta', 'bw_polearm'],
      ['bw_bazooka', 'bw_polearm', 'bw_knuckle_alabasta', 'bw_saber_alabasta'],
      ['bw_knuckle_alabasta', 'bw_polearm', 'bw_pistol_alabasta', 'bw_bazooka', 'bw_saber_alabasta']
    ],
    eliteEncounters: [
      ['mr2', 'bw_saber_alabasta', 'bw_pistol_alabasta', 'bw_polearm'],
      ['bw_bazooka', 'bw_pistol_alabasta', 'bw_knuckle_alabasta', 'bw_polearm']
    ],
    bossEncounter: ['crocodile', 'miss_all_sunday', 'bw_knuckle_alabasta', 'bw_saber_alabasta', 'bw_pistol_alabasta'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'cabaji_ally', 'mohji_ally'],
    shopTier: 10
  }
};

export const ISLAND_ORDER = ['shells_town', 'orange_town', 'syrup_village', 'baratie', 'arlong_park', 'loguetown', 'whisky_peak', 'little_garden', 'drum_island', 'alabasta'];
export const ISLAND_LIST = ISLAND_ORDER.map((id) => ISLANDS[id]);
