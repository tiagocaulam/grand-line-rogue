import { PIXEL_MAPS, PIXEL_ARENAS } from './assets.js';

export const ISLANDS = {
  shells_town: {
    id: 'shells_town',
    order: 1,
    name: 'Shells Town',
    subtitle: 'Base da 153a Divisão da Marinha',
    description: 'Cidade portuária controlada com mão de ferro pelo tirano Capitão Morgan e seu filho mimado Helmeppo.',
    levelRange: [1, 3],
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
    levelRange: [3, 6],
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
    levelRange: [5, 8],
    bossId: 'kuro',
    mapBg: PIXEL_MAPS.syrup_village,
    arenaBg: PIXEL_ARENAS.syrup_village,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['blackcat_fist', 'blackcat_saber', 'blackcat_gun'],
      ['blackcat_saber', 'blackcat_halberd', 'blackcat_gun', 'pirate_medic'],
      ['blackcat_halberd', 'blackcat_gun', 'blackcat_fist', 'blackcat_saber', 'blackcat_fist'],
      ['buggy_bearded', 'buggy_cannoneer', 'blackcat_saber', 'blackcat_gun']
    ],
    eliteEncounters: [
      ['siam', 'butchie', 'blackcat_fist', 'blackcat_gun'],
      ['django', 'blackcat_halberd', 'blackcat_saber', 'blackcat_gun']
    ],
    bossEncounter: ['kuro', 'blackcat_saber', 'blackcat_halberd', 'blackcat_gun'],
    recruitPoolIds: ['usopp', 'chopper', 'kaya', 'zeff', 'gin', 'alvida_smooth', 'patty', 'carne', 'django_ally', 'mohji_ally', 'cabaji_ally'],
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
      ['krieg_slasher', 'krieg_shooter', 'pirate_medic'],
      ['krieg_striker', 'krieg_shooter', 'krieg_fighter', 'krieg_slasher'],
      ['krieg_fighter', 'krieg_striker', 'krieg_slasher', 'pirate_medic']
    ],
    eliteEncounters: [
      ['pearl', 'krieg_fighter', 'krieg_slasher'],
      ['gin_enemy', 'krieg_slasher', 'krieg_shooter', 'krieg_striker']
    ],
    bossEncounter: ['don_krieg', 'krieg_fighter', 'krieg_slasher', 'krieg_shooter'],
    recruitPoolIds: ['sanji', 'zeff', 'patty', 'carne', 'gin', 'pearl_ally', 'usopp', 'chopper', 'kaya', 'kureha', 'tashigi', 'smoker_ally', 'django_ally', 'yosaku', 'johnny'],
    shopTier: 4
  },
  arlong_park: {
    id: 'arlong_park',
    order: 5,
    name: 'Arlong Park',
    subtitle: 'Domínio dos Piratas Homens-Peixe',
    description: 'A fortaleza de Arlong oprime a Vila Cocoyashi há oito anos, com a cumplicidade do corrupto Capitão Nezumi da Marinha.',
    levelRange: [10, 14],
    bossId: 'arlong',
    mapBg: PIXEL_MAPS.arlong_park,
    arenaBg: PIXEL_ARENAS.arlong_park,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['fishman_karate', 'fishman_sword', 'fishman_pistol'],
      ['fishman_sword', 'fishman_pistol', 'fishman_spear', 'pirate_medic'],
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
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'kaya', 'kureha', 'zeff', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'cabaji_ally', 'yosaku', 'johnny'],
    shopTier: 5
  },
  loguetown: {
    id: 'loguetown',
    order: 6,
    name: 'Loguetown',
    subtitle: 'A Cidade do Começo e do Fim',
    description: 'Onde Gol D. Roger nasceu e foi executado. O Capitão Smoker guarda a última parada antes da Grand Line.',
    levelRange: [17, 21],
    bossId: 'smoker_enemy',
    mapBg: PIXEL_MAPS.loguetown,
    arenaBg: PIXEL_ARENAS.loguetown,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['navy_knuckle', 'navy_saber', 'navy_pistol'],
      ['navy_saber', 'navy_pistol', 'navy_cannon', 'navy_medic'],
      ['navy_halberd', 'navy_cannon', 'navy_knuckle', 'navy_saber'],
      ['navy_knuckle', 'navy_halberd', 'navy_pistol', 'navy_cannon', 'navy_medic']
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
    levelRange: [20, 24],
    bossId: 'mr5',
    mapBg: PIXEL_MAPS.whisky_peak,
    arenaBg: PIXEL_ARENAS.whisky_peak,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_millions_knuckle', 'bw_millions_saber', 'bw_millions_pistol'],
      ['bw_millions_saber', 'bw_millions_pistol', 'bw_millions_polearm', 'bw_medic'],
      ['bw_millions_polearm', 'bw_millions_pistol', 'bw_millions_knuckle', 'bw_millions_saber'],
      ['bw_millions_knuckle', 'bw_millions_polearm', 'bw_millions_saber', 'bw_millions_pistol', 'bw_medic']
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
    levelRange: [23, 27],
    bossId: 'mr3',
    mapBg: PIXEL_MAPS.little_garden,
    arenaBg: PIXEL_ARENAS.little_garden,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_billions_knuckle', 'bw_billions_saber', 'bw_billions_pistol'],
      ['bw_billions_saber', 'bw_billions_pistol', 'bw_billions_halberd', 'bw_medic'],
      ['bw_billions_halberd', 'bw_billions_pistol', 'bw_billions_knuckle', 'bw_billions_saber'],
      ['bw_billions_knuckle', 'bw_billions_halberd', 'bw_billions_saber', 'bw_billions_pistol', 'bw_medic']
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
    levelRange: [26, 30],
    bossId: 'wapol',
    mapBg: PIXEL_MAPS.drum_island,
    arenaBg: PIXEL_ARENAS.drum_island,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol'],
      ['drum_soldier_saber', 'drum_soldier_pistol', 'drum_soldier_cannon', 'drum_medic'],
      ['drum_soldier_halberd', 'drum_soldier_cannon', 'drum_soldier_saber', 'drum_soldier_pistol'],
      ['drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol', 'drum_soldier_cannon', 'drum_medic']
    ],
    eliteEncounters: [
      ['kuromarimo', 'drum_soldier_saber', 'drum_soldier_halberd'],
      ['chessmarimo', 'drum_soldier_pistol', 'drum_soldier_cannon']
    ],
    bossEncounter: ['wapol', 'chess', 'drum_soldier_saber', 'drum_soldier_halberd', 'drum_soldier_pistol'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'kureha', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'patty', 'carne'],
    shopTier: 9
  },
  alabasta: {
    id: 'alabasta',
    order: 10,
    name: 'Alabasta',
    subtitle: 'O Reino do Deserto e a Utopia de Crocodile',
    description: 'A guerra civil arde em Alubarna. Mr. 0 (Sir Crocodile) está prestes a tomar o reino e o segredo de Pluton.',
    levelRange: [29, 34],
    bossId: 'crocodile',
    mapBg: PIXEL_MAPS.alabasta,
    arenaBg: PIXEL_ARENAS.alabasta,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['bw_knuckle_alabasta', 'bw_saber_alabasta', 'bw_pistol_alabasta'],
      ['bw_saber_alabasta', 'bw_pistol_alabasta', 'bw_polearm', 'bw_medic'],
      ['bw_bazooka', 'bw_polearm', 'bw_knuckle_alabasta', 'bw_saber_alabasta'],
      ['bw_knuckle_alabasta', 'bw_polearm', 'bw_pistol_alabasta', 'bw_bazooka', 'bw_medic']
    ],
    eliteEncounters: [
      ['mr2', 'bw_saber_alabasta', 'bw_pistol_alabasta', 'bw_polearm'],
      ['bw_bazooka', 'bw_pistol_alabasta', 'bw_knuckle_alabasta', 'bw_polearm']
    ],
    bossEncounter: ['crocodile', 'miss_all_sunday', 'bw_knuckle_alabasta', 'bw_saber_alabasta', 'bw_pistol_alabasta'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'kureha', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'cabaji_ally', 'mohji_ally'],
    shopTier: 10
  },
  jaya: {
    id: 'jaya',
    order: 11,
    name: 'Jaya',
    subtitle: 'Mock Town e os Sonhos do Céu',
    description: 'Ilha em forma de crânio partido. Em Mock Town, Bellamy zomba dos sonhadores enquanto Cricket prepara a ida até Skypiea.',
    levelRange: [33, 37],
    bossId: 'bellamy',
    mapBg: PIXEL_MAPS.jaya,
    arenaBg: PIXEL_ARENAS.jaya,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['jaya_brawler', 'jaya_blade', 'jaya_gunner'],
      ['jaya_demolisher', 'jaya_blade', 'jaya_gunner', 'pirate_medic'],
      ['jaya_brawler', 'jaya_demolisher', 'jaya_blade', 'jaya_gunner', 'pirate_medic']
    ],
    eliteEncounters: [
      ['masira', 'jaya_brawler', 'jaya_gunner'],
      ['shoujou', 'jaya_demolisher', 'jaya_blade'],
      ['sarquiss', 'jaya_blade', 'jaya_brawler', 'jaya_gunner']
    ],
    bossEncounter: ['bellamy', 'sarquiss', 'jaya_brawler', 'jaya_demolisher', 'jaya_gunner'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'alvida_smooth'],
    shopTier: 11
  },
  skypiea: {
    id: 'skypiea',
    order: 12,
    name: 'Skypiea',
    subtitle: 'A Ilha no Céu e o Julgamento do Deus Enel',
    description: 'Acima da corrente Knock Up Stream, o Deus Enel e seus Sacerdotes governam a floresta sagrada de Upper Yard e a lendária Shandora.',
    levelRange: [36, 41],
    bossId: 'enel',
    mapBg: PIXEL_MAPS.skypiea,
    arenaBg: PIXEL_ARENAS.skypiea,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['skypiea_guard_red', 'skypiea_guard_blue', 'skypiea_guard_green'],
      ['skypiea_beret', 'skypiea_guard_red', 'skypiea_guard_green', 'skypiea_medic'],
      ['skypiea_guard_red', 'skypiea_guard_blue', 'skypiea_guard_green', 'skypiea_beret', 'skypiea_medic']
    ],
    eliteEncounters: [
      ['satori', 'skypiea_guard_red', 'skypiea_guard_blue'],
      ['gedatsu', 'shura', 'skypiea_guard_green'],
      ['ohm', 'skypiea_guard_red', 'skypiea_guard_green', 'skypiea_beret']
    ],
    bossEncounter: ['enel', 'ohm', 'skypiea_guard_red', 'skypiea_guard_blue', 'skypiea_guard_green'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'coby'],
    shopTier: 12
  },
  water_7: {
    id: 'water_7',
    order: 13,
    name: 'Water 7',
    subtitle: 'A Metrópole da Água e a Conspiração da CP9',
    description: 'Cidade de canais cercada pela onda Aqua Laguna. A Família Franky e os agentes secretos da CP9 disputam os segredos de Pluton.',
    levelRange: [40, 44],
    bossId: 'blueno',
    mapBg: PIXEL_MAPS.water_7,
    arenaBg: PIXEL_ARENAS.water_7,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['w7_axeman', 'w7_spearman', 'w7_gunner'],
      ['w7_brawler', 'w7_axeman', 'w7_spearman', 'cp_medic'],
      ['w7_axeman', 'w7_spearman', 'w7_gunner', 'w7_brawler', 'cp_medic']
    ],
    eliteEncounters: [
      ['zambai', 'w7_axeman', 'w7_gunner'],
      ['kalifa_enemy', 'w7_brawler', 'w7_spearman', 'w7_gunner'],
      ['kaku_w7', 'w7_brawler', 'w7_axeman', 'w7_spearman']
    ],
    bossEncounter: ['blueno', 'kalifa_enemy', 'w7_brawler', 'w7_axeman', 'w7_gunner'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'zeff', 'patty', 'carne'],
    shopTier: 13
  },
  enies_lobby: {
    id: 'enies_lobby',
    order: 14,
    name: 'Enies Lobby',
    subtitle: 'A Ilha Judicial e a Guerra Total contra o Governo',
    description: 'Sob luz perpétua e diante dos Portões da Justiça, a força de elite da Marinha e toda a CP9 aguardam na Torre da Justiça.',
    levelRange: [43, 47],
    bossId: 'rob_lucci',
    mapBg: PIXEL_MAPS.enies_lobby,
    arenaBg: PIXEL_ARENAS.enies_lobby,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['el_naginata', 'el_rifle', 'el_saber'],
      ['el_bazooka', 'el_naginata', 'el_rifle', 'navy_medic'],
      ['el_naginata', 'el_rifle', 'el_saber', 'el_bazooka', 'cp_medic']
    ],
    eliteEncounters: [
      ['fukurou', 'kumadori', 'el_saber', 'el_rifle'],
      ['jabra', 'el_naginata', 'el_bazooka', 'el_saber'],
      ['kaku_cp9', 'el_saber', 'el_naginata', 'el_rifle']
    ],
    bossEncounter: ['rob_lucci', 'kaku_cp9', 'el_naginata', 'el_saber', 'el_bazooka'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'zeff', 'fullbody_ally', 'coby'],
    shopTier: 14
  },
  thriller_bark: {
    id: 'thriller_bark',
    order: 15,
    name: 'Thriller Bark',
    subtitle: 'O Navio Fantasma do Triângulo Florian',
    description: 'Na névoa densa do Triângulo Florian, o Shichibukai Gecko Moria comanda um exército de zumbis e o gigante Oars na mansão mal-assombrada.',
    levelRange: [46, 50],
    bossId: 'gecko_moria',
    mapBg: PIXEL_MAPS.thriller_bark,
    arenaBg: PIXEL_ARENAS.thriller_bark,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['tb_soldier_str', 'tb_soldier_qck', 'tb_soldier_dex'],
      ['tb_general', 'tb_soldier_str', 'tb_soldier_qck', 'tb_medic'],
      ['tb_soldier_str', 'tb_soldier_qck', 'tb_soldier_dex', 'tb_general', 'tb_medic']
    ],
    eliteEncounters: [
      ['perona_enemy', 'absalom', 'tb_soldier_str', 'tb_soldier_dex'],
      ['ryuma', 'tb_general', 'tb_soldier_qck', 'tb_soldier_dex'],
      ['oars', 'tb_soldier_str', 'tb_soldier_qck']
    ],
    bossEncounter: ['gecko_moria', 'perona_enemy', 'tb_general', 'tb_soldier_str', 'tb_soldier_dex'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'zeff', 'alvida_smooth'],
    shopTier: 15
  },
  sabaody: {
    id: 'sabaody',
    order: 16,
    name: 'Sabaody',
    subtitle: 'Os 11 Supernovas e a Marinha',
    description: 'Ilha de manguezais gigantes cujas bolhas de resina sustentam a entrada para a Ilha dos Homens-Peixe.',
    levelRange: [49, 53],
    bossId: 'kizaru_sabaody',
    mapBg: PIXEL_MAPS.sabaody,
    arenaBg: PIXEL_ARENAS.sabaody,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['sabaody_hunter', 'sabaody_rifle', 'sabaody_blade'],
      ['sabaody_rifle', 'sabaody_blade', 'sabaody_hunter', 'navy_medic'],
      ['sabaody_hunter', 'sabaody_rifle', 'sabaody_blade', 'navy_cannon', 'navy_medic']
    ],
    eliteEncounters: [
      ['pacifista', 'sabaody_rifle', 'sabaody_blade'],
      ['sentomaru', 'pacifista', 'sabaody_rifle'],
      ['x_drake_enemy', 'sabaody_hunter', 'sabaody_blade']
    ],
    bossEncounter: ['kizaru_sabaody', 'sentomaru', 'pacifista', 'sabaody_rifle', 'sabaody_blade'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'tashigi', 'smoker_ally', 'gin', 'zeff', 'coby', 'helmeppo_ally'],
    shopTier: 16
  },
  amazon_lily: {
    id: 'amazon_lily',
    order: 17,
    name: 'Amazon Lily',
    subtitle: 'A Ilha das Guerreiras Kuja',
    description: 'Reino isolado no Calm Belt governado pela Imperatriz Boa Hancock e suas irmãs Górgonas.',
    levelRange: [53, 57],
    bossId: 'boa_hancock_enemy',
    mapBg: PIXEL_MAPS.amazon_lily,
    arenaBg: PIXEL_ARENAS.amazon_lily,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['kuja_archer', 'kuja_warrior', 'kuja_archer'],
      ['kuja_warrior', 'kuja_archer', 'kuja_medic'],
      ['kuja_archer', 'kuja_warrior', 'kuja_warrior', 'kuja_medic']
    ],
    eliteEncounters: [
      ['sandersonia', 'kuja_archer', 'kuja_warrior'],
      ['marigold', 'kuja_warrior', 'kuja_archer', 'kuja_medic']
    ],
    bossEncounter: ['boa_hancock_enemy', 'sandersonia', 'marigold', 'kuja_archer', 'kuja_warrior'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'kureha', 'kaya', 'tashigi', 'smoker_ally', 'alvida_smooth'],
    shopTier: 17
  },
  impel_down: {
    id: 'impel_down',
    order: 18,
    name: 'Impel Down',
    subtitle: 'A Grande Prisão Submersa',
    description: 'Seis níveis de inferno protegidos pelo temível Diretor Magellan e sua fruta do veneno.',
    levelRange: [57, 61],
    bossId: 'magellan',
    mapBg: PIXEL_MAPS.impel_down,
    arenaBg: PIXEL_ARENAS.impel_down,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['impel_guard', 'impel_gunner', 'impel_guard'],
      ['impel_guard', 'impel_gunner', 'impel_medic'],
      ['impel_guard', 'impel_gunner', 'impel_guard', 'impel_gunner', 'impel_medic']
    ],
    eliteEncounters: [
      ['hannyabal', 'impel_guard', 'impel_gunner'],
      ['minotaurus', 'impel_guard', 'impel_medic'],
      ['shiryu_enemy', 'impel_guard', 'impel_gunner']
    ],
    bossEncounter: ['magellan', 'hannyabal', 'minotaurus', 'impel_guard', 'impel_gunner'],
    recruitPoolIds: ['jinbe', 'nami', 'sanji', 'usopp', 'chopper', 'tashigi', 'smoker_ally', 'gin', 'pearl_ally'],
    shopTier: 18
  },
  marineford: {
    id: 'marineford',
    order: 19,
    name: 'Marineford',
    subtitle: 'A Guerra dos Melhores',
    description: 'O Quartel General da Marinha mobiliza Vice-Almirantes e os Três Almirantes na baía congelada.',
    levelRange: [61, 66],
    bossId: 'akainu',
    mapBg: PIXEL_MAPS.marineford,
    arenaBg: PIXEL_ARENAS.marineford,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['mf_captain', 'mf_cannon', 'navy_pistol'],
      ['mf_captain', 'mf_cannon', 'navy_halberd', 'navy_medic'],
      ['mf_captain', 'mf_cannon', 'navy_saber', 'navy_pistol', 'navy_medic']
    ],
    eliteEncounters: [
      ['vice_admiral_momonga', 'mf_captain', 'mf_cannon'],
      ['kizaru_mf', 'mf_captain', 'navy_medic'],
      ['aokiji_enemy', 'mf_captain', 'mf_cannon']
    ],
    bossEncounter: ['akainu', 'aokiji_enemy', 'vice_admiral_momonga', 'mf_captain', 'mf_cannon'],
    recruitPoolIds: ['jinbe', 'nami', 'sanji', 'usopp', 'chopper', 'tashigi', 'smoker_ally', 'coby', 'helmeppo_ally'],
    shopTier: 19
  },
  fishman_island: {
    id: 'fishman_island',
    order: 20,
    name: 'Ilha dos Homens-Peixe',
    subtitle: 'Reino Submerso a 10.000 Metros',
    description: 'Abaixo da Red Line, Hody Jones ameaça o Reino Ryugu com os Novos Piratas Homens-Peixe.',
    levelRange: [66, 71],
    bossId: 'hody_jones',
    mapBg: PIXEL_MAPS.fishman_island,
    arenaBg: PIXEL_ARENAS.fishman_island,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['new_fishman_str', 'new_fishman_qck', 'new_fishman_str'],
      ['new_fishman_str', 'new_fishman_qck', 'new_fishman_medic'],
      ['new_fishman_str', 'new_fishman_qck', 'new_fishman_str', 'new_fishman_medic']
    ],
    eliteEncounters: [
      ['vander_decken', 'new_fishman_str', 'new_fishman_qck'],
      ['hyozo', 'new_fishman_str', 'new_fishman_medic'],
      ['wadatsumi', 'new_fishman_qck', 'new_fishman_str']
    ],
    bossEncounter: ['hody_jones', 'hyozo', 'wadatsumi', 'new_fishman_str', 'new_fishman_qck'],
    recruitPoolIds: ['jinbe', 'nami', 'sanji', 'usopp', 'chopper', 'nico_robin', 'franky', 'brook', 'zoro'],
    shopTier: 20
  },
  punk_hazard: {
    id: 'punk_hazard',
    order: 21,
    name: 'Punk Hazard',
    subtitle: 'Ilha do Fogo, Gelo e Gás Letal',
    description: 'Antigo laboratório dividido entre lava e nevasca onde Caesar Clown produz armas químicas.',
    levelRange: [71, 76],
    bossId: 'caesar_clown',
    mapBg: PIXEL_MAPS.punk_hazard,
    arenaBg: PIXEL_ARENAS.punk_hazard,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['ph_hazmat', 'ph_gunner', 'ph_hazmat'],
      ['ph_hazmat', 'ph_gunner', 'cp_medic'],
      ['ph_hazmat', 'ph_gunner', 'ph_hazmat', 'ph_gunner', 'cp_medic']
    ],
    eliteEncounters: [
      ['monet', 'ph_hazmat', 'ph_gunner'],
      ['vergo', 'ph_hazmat', 'ph_gunner', 'cp_medic']
    ],
    bossEncounter: ['caesar_clown', 'monet', 'vergo', 'ph_hazmat', 'ph_gunner'],
    recruitPoolIds: ['nico_robin', 'franky', 'brook', 'nami', 'sanji', 'usopp', 'chopper', 'tashigi', 'smoker_ally'],
    shopTier: 21
  },
  dressrosa: {
    id: 'dressrosa',
    order: 22,
    name: 'Dressrosa',
    subtitle: 'O Reino de Brinquedos e Fios de Joker',
    description: 'Na terra da paixão e do Coliseu Corrida, a Família Donquixote oprime o reino sob a Gaiola de Pássaros.',
    levelRange: [76, 81],
    bossId: 'doflamingo',
    mapBg: PIXEL_MAPS.dressrosa,
    arenaBg: PIXEL_ARENAS.dressrosa,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['dr_gladiator', 'dr_officer', 'dr_gladiator'],
      ['dr_gladiator', 'dr_officer', 'dr_medic'],
      ['dr_gladiator', 'dr_officer', 'dr_gladiator', 'dr_officer', 'dr_medic']
    ],
    eliteEncounters: [
      ['diamante', 'dr_gladiator', 'dr_officer'],
      ['trebol', 'dr_officer', 'dr_medic'],
      ['pica', 'dr_gladiator', 'dr_officer']
    ],
    bossEncounter: ['doflamingo', 'pica', 'trebol', 'diamante', 'dr_officer'],
    recruitPoolIds: ['zoro', 'nico_robin', 'franky', 'brook', 'usopp', 'sanji', 'nami', 'chopper', 'jinbe'],
    shopTier: 22
  },
  zou: {
    id: 'zou',
    order: 23,
    name: 'Zou',
    subtitle: 'A Ilha Milenar Sobre Zunesha',
    description: 'Nas costas do elefante gigante Zunesha, os Minks resistem à invasão brutal da Calamidade Jack.',
    levelRange: [81, 86],
    bossId: 'jack_drought',
    mapBg: PIXEL_MAPS.zou,
    arenaBg: PIXEL_ARENAS.zou,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['pleasures_beast', 'gifters_beast', 'pleasures_beast'],
      ['pleasures_beast', 'gifters_beast', 'pirate_medic'],
      ['pleasures_beast', 'gifters_beast', 'pleasures_beast', 'gifters_beast', 'pirate_medic']
    ],
    eliteEncounters: [
      ['sheepshead', 'pleasures_beast', 'gifters_beast'],
      ['ginrummy', 'gifters_beast', 'pleasures_beast']
    ],
    bossEncounter: ['jack_drought', 'sheepshead', 'ginrummy', 'pleasures_beast', 'gifters_beast'],
    recruitPoolIds: ['nami', 'sanji', 'chopper', 'brook', 'nico_robin', 'franky', 'zoro', 'usopp', 'jinbe'],
    shopTier: 23
  },
  whole_cake: {
    id: 'whole_cake',
    order: 24,
    name: 'Whole Cake',
    subtitle: 'Totto Land e os Generais Doces',
    description: 'O arquipélago açucarado dos Piratas da Big Mom, guardado pelos temíveis Generais Doces.',
    levelRange: [86, 91],
    bossId: 'katakuri',
    mapBg: PIXEL_MAPS.whole_cake,
    arenaBg: PIXEL_ARENAS.whole_cake,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['chess_soldier', 'homie_guard', 'chess_soldier'],
      ['chess_soldier', 'homie_guard', 'wc_medic'],
      ['chess_soldier', 'homie_guard', 'chess_soldier', 'homie_guard', 'wc_medic']
    ],
    eliteEncounters: [
      ['perospero', 'chess_soldier', 'homie_guard'],
      ['cracker', 'chess_soldier', 'wc_medic'],
      ['smoothie', 'homie_guard', 'chess_soldier']
    ],
    bossEncounter: ['katakuri', 'cracker', 'smoothie', 'perospero', 'chess_soldier'],
    recruitPoolIds: ['sanji', 'nami', 'brook', 'chopper', 'jinbe', 'zeff', 'patty', 'carne'],
    shopTier: 24
  },
  wano: {
    id: 'wano',
    order: 25,
    name: 'País de Wano',
    subtitle: 'A Guerra de Onigashima Contra Kaido',
    description: 'País isolado de samurais sob o domínio das Cem Feras. O Yonkou Kaido aguarda no teto de Onigashima.',
    levelRange: [91, 96],
    bossId: 'kaido',
    mapBg: PIXEL_MAPS.wano,
    arenaBg: PIXEL_ARENAS.wano,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['beast_samurai', 'waiters_pirate', 'beast_samurai'],
      ['beast_samurai', 'waiters_pirate', 'wano_medic'],
      ['beast_samurai', 'waiters_pirate', 'beast_samurai', 'waiters_pirate', 'wano_medic']
    ],
    eliteEncounters: [
      ['who_s_who', 'beast_samurai', 'waiters_pirate'],
      ['queen_plague', 'waiters_pirate', 'wano_medic'],
      ['king_wildfire', 'beast_samurai', 'waiters_pirate']
    ],
    bossEncounter: ['kaido', 'king_wildfire', 'queen_plague', 'who_s_who', 'beast_samurai'],
    recruitPoolIds: ['zoro', 'sanji', 'nami', 'usopp', 'chopper', 'nico_robin', 'franky', 'brook', 'jinbe'],
    shopTier: 25
  },
  egghead: {
    id: 'egghead',
    order: 26,
    name: 'Egghead',
    subtitle: 'A Ilha do Futuro e o Gorosei',
    description: 'A fortaleza tecnológica de Vegapunk cercada pelo Buster Call da Marinha, Serafins e São Jaygarcia Saturn.',
    levelRange: [96, 102],
    bossId: 'saturn',
    mapBg: PIXEL_MAPS.egghead,
    arenaBg: PIXEL_ARENAS.egghead,
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['egg_cyborg', 'cp0_agent', 'egg_cyborg'],
      ['egg_cyborg', 'cp0_agent', 'egg_medic'],
      ['egg_cyborg', 'cp0_agent', 'egg_cyborg', 'cp0_agent', 'egg_medic']
    ],
    eliteEncounters: [
      ['s_bear', 'egg_cyborg', 'cp0_agent'],
      ['s_hawk', 'cp0_agent', 'egg_medic'],
      ['lucci_awakened', 'egg_cyborg', 'cp0_agent']
    ],
    bossEncounter: ['saturn', 'lucci_awakened', 's_hawk', 's_bear', 'egg_cyborg'],
    recruitPoolIds: ['zoro', 'sanji', 'nami', 'usopp', 'chopper', 'nico_robin', 'franky', 'brook', 'jinbe'],
    shopTier: 26
  }
};

export const ISLAND_ORDER = [
  'shells_town',
  'orange_town',
  'syrup_village',
  'baratie',
  'arlong_park',
  'loguetown',
  'whisky_peak',
  'little_garden',
  'drum_island',
  'alabasta',
  'jaya',
  'skypiea',
  'water_7',
  'enies_lobby',
  'thriller_bark',
  'sabaody',
  'amazon_lily',
  'impel_down',
  'marineford',
  'fishman_island',
  'punk_hazard',
  'dressrosa',
  'zou',
  'whole_cake',
  'wano',
  'egghead'
];
export const ISLAND_LIST = ISLAND_ORDER.map((id) => ISLANDS[id]);
