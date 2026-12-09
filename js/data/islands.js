import { PIXEL_MAPS } from './assets.js';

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
      ['marine_fist', 'marine_fist', 'marine_sword']
    ],
    eliteEncounters: [
      ['alvida_iron', 'mountain_bandit'],
      ['helmeppo', 'marine_sword', 'marine_gun']
    ],
    bossEncounter: ['morgan', 'marine_sword'],
    recruitPoolIds: ['nami', 'coby', 'yosaku', 'johnny', 'gaimon', 'fullbody_ally', 'helmeppo_ally', 'higuma_ally'],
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
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['buggy_cannoneer', 'buggy_thug'],
      ['buggy_thug', 'buggy_bearded'],
      ['buggy_cannoneer', 'buggy_bearded'],
      ['buggy_thug', 'buggy_thug', 'buggy_cannoneer']
    ],
    eliteEncounters: [
      ['mohji_richie', 'buggy_thug'],
      ['cabaji', 'buggy_bearded']
    ],
    bossEncounter: ['buggy', 'cabaji'],
    recruitPoolIds: ['nami', 'usopp', 'chopper', 'zeff', 'gin', 'tashigi', 'patty', 'carne', 'alvida_smooth', 'mohji_ally', 'cabaji_ally', 'smoker_ally'],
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
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['blackcat_fist', 'blackcat_saber'],
      ['blackcat_saber', 'blackcat_gun'],
      ['blackcat_halberd', 'blackcat_gun'],
      ['blackcat_fist', 'blackcat_halberd', 'blackcat_saber']
    ],
    eliteEncounters: [
      ['siam', 'butchie'],
      ['django', 'blackcat_halberd', 'blackcat_gun']
    ],
    bossEncounter: ['kuro', 'django'],
    recruitPoolIds: ['usopp', 'chopper', 'zeff', 'gin', 'tashigi', 'alvida_smooth', 'patty', 'carne', 'smoker_ally', 'django_ally', 'pearl_ally'],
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
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['krieg_fighter', 'krieg_slasher'],
      ['krieg_slasher', 'krieg_shooter'],
      ['krieg_striker', 'krieg_shooter'],
      ['krieg_fighter', 'krieg_striker', 'krieg_slasher']
    ],
    eliteEncounters: [
      ['pearl', 'krieg_fighter'],
      ['gin_enemy', 'krieg_slasher', 'krieg_shooter']
    ],
    bossEncounter: ['don_krieg', 'gin_enemy'],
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
    oceanBg: PIXEL_MAPS.oceanBg,
    commonEncounters: [
      ['fishman_karate', 'fishman_sword'],
      ['fishman_sword', 'fishman_pistol'],
      ['fishman_spear', 'fishman_pistol'],
      ['fishman_karate', 'fishman_spear', 'fishman_sword'],
      ['nezumi', 'fishman_pistol']
    ],
    eliteEncounters: [
      ['kuroobi', 'fishman_karate'],
      ['choo', 'fishman_pistol', 'fishman_spear'],
      ['hatchan', 'fishman_sword']
    ],
    bossEncounter: ['arlong', 'hatchan'],
    recruitPoolIds: ['nami', 'sanji', 'usopp', 'chopper', 'zeff', 'gin', 'tashigi', 'smoker_ally', 'pearl_ally', 'django_ally', 'cabaji_ally', 'yosaku', 'johnny'],
    shopTier: 5
  }
};

export const ISLAND_ORDER = ['shells_town', 'orange_town', 'syrup_village', 'baratie', 'arlong_park'];
export const ISLAND_LIST = ISLAND_ORDER.map((id) => ISLANDS[id]);
