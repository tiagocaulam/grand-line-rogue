import { FRUIT_IMAGES } from './assets.js';

export const FRUITS = {
  gomu_gomu: {
    id: 'gomu_gomu',
    name: 'Gomu Gomu no Mi',
    ptName: 'Fruta da Borracha',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 850,
    rangedBackline: true,
    img: FRUIT_IMAGES.gomu_gomu,
    shopEligible: false,
    shortEffect: '-55% dano de impacto, imune a eletricidade, +12% HP e +8% ATQ.',
    description: 'Transforma o corpo do usuário em borracha elástica. Absorve golpes contundentes e isola descargas elétricas.',
    passive: {
      impactResist: 0.55,
      electricResist: 1.0,
      hpMult: 1.12,
      atkMult: 1.08
    },
    fruitMove: {
      name: 'Gomu Gomu no Whip',
      dmgKind: 'impact',
      power: 0.72,
      target: 'two',
      ranged: true
    },
    specialMove: {
      name: 'Gomu Gomu no Bazooka',
      power: 1.65,
      dmgKind: 'impact',
      target: 'single'
    }
  },
  bara_bara: {
    id: 'bara_bara',
    name: 'Bara Bara no Mi',
    ptName: 'Fruta da Separação',
    category: 'Paramecia',
    rarity: 'Comum',
    price: 420,
    rangedBackline: true,
    img: FRUIT_IMAGES.bara_bara,
    shopEligible: true,
    shortEffect: '-75% dano cortante e +12% esquiva.',
    description: 'Permite separar e controlar partes do próprio corpo no ar, tornando o usuário praticamente imune a lâminas.',
    passive: {
      slashResist: 0.75,
      evasion: 0.12
    },
    fruitMove: {
      name: 'Bara Bara Car',
      dmgKind: 'impact',
      power: 0.66,
      target: 'all',
      ranged: true,
      statusEffect: 'slow',
      statusChance: 0.25
    },
    specialMove: {
      name: 'Bara Bara Festival',
      power: 1.30,
      dmgKind: 'impact',
      target: 'all'
    }
  },
  sube_sube: {
    id: 'sube_sube',
    name: 'Sube Sube no Mi',
    ptName: 'Fruta da Lisura',
    category: 'Paramecia',
    rarity: 'Comum',
    price: 400,
    img: FRUIT_IMAGES.sube_sube,
    shopEligible: true,
    shortEffect: '+25% esquiva, -25% dano de impacto e +10% DEF.',
    description: 'Torna a pele extremamente lisa e escorregadia, fazendo com que golpes, projéteis e atrito deslizem sem causar efeito.',
    passive: {
      evasion: 0.25,
      impactResist: 0.25,
      defMult: 1.10
    },
    fruitMove: {
      name: 'Deslize Esmagador',
      dmgKind: 'impact',
      power: 0.82,
      target: 'single',
      ranged: false,
      statusEffect: 'slow',
      statusChance: 0.40
    },
    specialMove: {
      name: 'Sube Sube Spur',
      power: 1.35,
      dmgKind: 'impact',
      target: 'single',
      debuffSpd: 0.20
    }
  },
  kilo_kilo: {
    id: 'kilo_kilo',
    name: 'Kilo Kilo no Mi',
    ptName: 'Fruta do Quilo',
    category: 'Paramecia',
    rarity: 'Comum',
    price: 360,
    img: FRUIT_IMAGES.kilo_kilo,
    shopEligible: true,
    shortEffect: '+15% ATQ e +8% VEL ao alternar massa corporal.',
    description: 'Concede ao usuário a capacidade de alterar seu próprio peso entre 1 e 10.000 quilos sem mudar de aparência.',
    passive: {
      atkMult: 1.15,
      spdMult: 1.08
    },
    fruitMove: {
      name: 'Pressão 1.000 Quilos',
      dmgKind: 'impact',
      power: 0.84,
      target: 'single',
      ranged: false,
      statusEffect: 'stun',
      statusChance: 0.28
    },
    specialMove: {
      name: '10.000 Kilo Guillotine',
      power: 1.70,
      dmgKind: 'impact',
      target: 'single'
    }
  },
  bomu_bomu: {
    id: 'bomu_bomu',
    name: 'Bomu Bomu no Mi',
    ptName: 'Fruta da Explosão',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 580,
    rangedBackline: true,
    img: FRUIT_IMAGES.bomu_bomu,
    shopEligible: true,
    shortEffect: 'Ataques causam 30% de dano em área, +14% ATQ e -20% dano de impacto.',
    description: 'Transforma qualquer parte do corpo, inclusive o hálito, em uma bomba capaz de detonar sem ferir o próprio usuário.',
    passive: {
      splashPct: 0.30,
      atkMult: 1.14,
      impactResist: 0.20
    },
    fruitMove: {
      name: 'Kikku Bomb',
      dmgKind: 'explosive',
      power: 0.68,
      target: 'all',
      ranged: true,
      statusEffect: 'burn',
      statusChance: 0.30
    },
    specialMove: {
      name: 'Nose Fancy Cannon',
      power: 1.45,
      dmgKind: 'explosive',
      target: 'all',
      statusEffect: 'burn',
      statusChance: 0.35
    }
  },
  hana_hana: {
    id: 'hana_hana',
    name: 'Hana Hana no Mi',
    ptName: 'Fruta da Flor',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 640,
    rangedBackline: true,
    img: FRUIT_IMAGES.hana_hana,
    shopEligible: true,
    shortEffect: '+15% chance crítica, +16% VON e +10% VEL.',
    description: 'Faz brotar partes do próprio corpo em qualquer superfície, permitindo imobilizações precisas e ataques surpresa.',
    passive: {
      critBonus: 0.15,
      wilMult: 1.16,
      spdMult: 1.10
    },
    fruitMove: {
      name: 'Tres Fleur',
      dmgKind: 'impact',
      power: 0.74,
      target: 'two',
      ranged: true,
      statusEffect: 'slow',
      statusChance: 0.35
    },
    specialMove: {
      name: 'Mil Fleur: Gigantesco Mano',
      power: 1.35,
      dmgKind: 'impact',
      target: 'all',
      statusEffect: 'stun',
      statusChance: 0.30
    }
  },
  doru_doru: {
    id: 'doru_doru',
    name: 'Doru Doru no Mi',
    ptName: 'Fruta da Cera',
    category: 'Paramecia',
    rarity: 'Comum',
    price: 460,
    rangedBackline: true,
    img: FRUIT_IMAGES.doru_doru,
    shopEligible: true,
    shortEffect: 'Escudo inicial de 25% do HP e +18% DEF.',
    description: 'Permite gerar quantidades imensas de cera líquida que endurece com a resistência do aço em segundos.',
    passive: {
      startShieldPct: 0.25,
      defMult: 1.18
    },
    fruitMove: {
      name: 'Candle Lock',
      dmgKind: 'pierce',
      power: 0.78,
      target: 'single',
      ranged: true,
      statusEffect: 'slow',
      statusChance: 0.50
    },
    specialMove: {
      name: 'Doru Doru Arts: Mori',
      power: 1.45,
      dmgKind: 'pierce',
      target: 'single',
      statusEffect: 'stun',
      statusChance: 0.35
    }
  },
  supa_supa: {
    id: 'supa_supa',
    name: 'Supa Supa no Mi',
    ptName: 'Fruta da Lâmina',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 720,
    img: FRUIT_IMAGES.supa_supa,
    shopEligible: true,
    shortEffect: '+20% ATQ, +12% DEF e ataques básicos viram dano cortante.',
    description: 'Converte qualquer parte do corpo em lâminas afiadas de aço puro, unindo ataque letal e defesa metálica.',
    passive: {
      atkMult: 1.20,
      defMult: 1.12,
      dmgKindOverride: 'slash'
    },
    fruitMove: {
      name: 'Spiral Hollow',
      dmgKind: 'slash',
      power: 0.78,
      target: 'two',
      ranged: false,
      statusEffect: 'bleed',
      statusChance: 0.40
    },
    specialMove: {
      name: 'Spar Claw',
      power: 1.60,
      dmgKind: 'slash',
      target: 'single',
      statusEffect: 'bleed',
      statusChance: 0.55
    }
  },
  toge_toge: {
    id: 'toge_toge',
    name: 'Toge Toge no Mi',
    ptName: 'Fruta do Espinho',
    category: 'Paramecia',
    rarity: 'Comum',
    price: 480,
    img: FRUIT_IMAGES.toge_toge,
    shopEligible: true,
    shortEffect: 'Reflete 25% do dano sofrido, +12% DEF e +8% ATQ.',
    description: 'Faz surgir espinhos pontiagudos por todo o corpo, punindo quem ousa atacar o usuário de perto.',
    passive: {
      thornsPct: 0.25,
      defMult: 1.12,
      atkMult: 1.08
    },
    fruitMove: {
      name: 'Sea Urchin Stinger',
      dmgKind: 'pierce',
      power: 0.72,
      target: 'all',
      ranged: false,
      statusEffect: 'bleed',
      statusChance: 0.30
    },
    specialMove: {
      name: 'Stinger Hedgehog',
      power: 1.30,
      dmgKind: 'pierce',
      target: 'all',
      statusEffect: 'bleed',
      statusChance: 0.45
    }
  },
  yomi_yomi: {
    id: 'yomi_yomi',
    name: 'Yomi Yomi no Mi',
    ptName: 'Fruta da Ressurreição',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 780,
    img: FRUIT_IMAGES.yomi_yomi,
    shopEligible: true,
    shortEffect: 'Revive uma vez com 50% de HP, +20% VON e +10% VEL.',
    description: 'Concede uma segunda chance à alma após a morte e permite canalizar o frio do submundo em golpes cortantes.',
    passive: {
      revivePct: 0.50,
      wilMult: 1.20,
      spdMult: 1.10
    },
    fruitMove: {
      name: 'Cold Soul Slash',
      dmgKind: 'slash',
      power: 0.80,
      target: 'single',
      ranged: false,
      statusEffect: 'chill',
      statusChance: 0.45
    },
    specialMove: {
      name: 'Hanauta Sancho: Yahazu Giri',
      power: 1.50,
      dmgKind: 'slash',
      target: 'all',
      statusEffect: 'chill',
      statusChance: 0.40
    }
  },
  mera_mera: {
    id: 'mera_mera',
    name: 'Mera Mera no Mi',
    ptName: 'Fruta do Fogo',
    category: 'Logia',
    rarity: 'Lendária',
    price: 1600,
    rangedBackline: true,
    img: FRUIT_IMAGES.mera_mera,
    shopEligible: true,
    shortEffect: 'Intangibilidade Logia (45% esquiva contra golpes sem Haki), +25% ATQ e dano de fogo.',
    description: 'Uma das mais temidas Logia dos mares. Permite criar, controlar e se transformar inteiramente em chamas vivas.',
    passive: {
      logiaDodge: 0.45,
      atkMult: 1.25,
      dmgKindOverride: 'fire'
    },
    fruitMove: {
      name: 'Higan (Pistola de Fogo)',
      dmgKind: 'fire',
      power: 0.74,
      target: 'two',
      ranged: true,
      statusEffect: 'burn',
      statusChance: 0.45
    },
    specialMove: {
      name: 'Hiken (Punho de Fogo)',
      power: 1.75,
      dmgKind: 'fire',
      target: 'all',
      statusEffect: 'burn',
      statusChance: 0.65
    }
  },
  yami_yami: {
    id: 'yami_yami',
    name: 'Yami Yami no Mi',
    ptName: 'Fruta da Escuridão',
    category: 'Logia',
    rarity: 'Lendária',
    price: 1800,
    rangedBackline: true,
    img: FRUIT_IMAGES.yami_yami,
    shopEligible: true,
    shortEffect: 'Anula passivas de Akuma no Mi inimiga, +32% ATQ, +25% VON e sofre +25% de dano.',
    description: 'A Logia mais sinistra existente. Sua gravidade sombria suga tudo e neutraliza o poder de outras frutas, ao custo de absorver mais dor.',
    passive: {
      nullifyEnemyFruit: true,
      damageTakenMult: 1.25,
      atkMult: 1.32,
      wilMult: 1.25
    },
    fruitMove: {
      name: 'Black Hole',
      dmgKind: 'dark',
      power: 0.68,
      target: 'all',
      ranged: true,
      statusEffect: 'slow',
      statusChance: 0.40
    },
    specialMove: {
      name: 'Kurouzu (Vórtice Negro)',
      power: 1.85,
      dmgKind: 'dark',
      target: 'single',
      debuffSpd: 0.30,
      statusEffect: 'stun',
      statusChance: 0.40
    }
  },
  hito_hito: {
    id: 'hito_hito',
    name: 'Hito Hito no Mi',
    ptName: 'Fruta do Humano',
    category: 'Zoan',
    rarity: 'Comum',
    price: 350,
    img: FRUIT_IMAGES.hito_hito,
    shopEligible: false,
    shortEffect: '+22% VON, +15% HP e regenera 8% de HP por turno.',
    description: 'Concede intelecto humano e múltiplas transformações físicas Zoan, ampliando vigor e precisão médica em combate.',
    passive: {
      wilMult: 1.22,
      hpMult: 1.15,
      regenPct: 0.08
    },
    fruitMove: {
      name: 'Arm Point: Roseo',
      dmgKind: 'impact',
      power: 0.85,
      target: 'single',
      ranged: false,
      statusEffect: 'stun',
      statusChance: 0.22
    },
    specialMove: {
      name: 'Kokutei Roseo',
      power: 1.55,
      dmgKind: 'impact',
      target: 'single'
    }
  },
  uo_uo: {
    id: 'uo_uo',
    name: 'Uo Uo no Mi, Modelo: Seiryu',
    ptName: 'Fruta do Peixe: Dragão Azul',
    category: 'Zoan Mítica',
    rarity: 'Lendária',
    price: 2200,
    rangedBackline: true,
    img: FRUIT_IMAGES.uo_uo,
    shopEligible: true,
    shortEffect: '+35% HP, +28% ATQ, +30% DEF e -35% dano de impacto.',
    description: 'Zoan Mítica lendária que transforma o usuário em um Dragão Azul colossal coberto por escamas quase impenetráveis.',
    passive: {
      hpMult: 1.35,
      atkMult: 1.28,
      defMult: 1.30,
      impactResist: 0.35
    },
    fruitMove: {
      name: 'Kaifu (Lâminas de Vento)',
      dmgKind: 'slash',
      power: 0.70,
      target: 'all',
      ranged: true,
      statusEffect: 'bleed',
      statusChance: 0.35
    },
    specialMove: {
      name: 'Bolo Breath',
      power: 1.90,
      dmgKind: 'fire',
      target: 'all',
      statusEffect: 'burn',
      statusChance: 0.70
    }
  },
  moku_moku: {
    id: 'moku_moku',
    name: 'Moku Moku no Mi',
    ptName: 'Fruta da Fumaça',
    category: 'Logia',
    rarity: 'Épica',
    price: 1250,
    rangedBackline: true,
    img: FRUIT_IMAGES.moku_moku,
    shopEligible: false,
    shortEffect: 'Intangibilidade Logia (35% esquiva contra golpes sem Haki), +15% DEF e +10% esquiva.',
    description: 'Permite transformar o corpo em fumaça densa para envolver, imobilizar e anular ataques comuns sem Haki.',
    passive: {
      logiaDodge: 0.35,
      defMult: 1.15,
      evasion: 0.10
    },
    fruitMove: {
      name: 'White Snake',
      dmgKind: 'impact',
      power: 0.74,
      target: 'two',
      ranged: true,
      statusEffect: 'slow',
      statusChance: 0.45
    },
    specialMove: {
      name: 'White Blow',
      power: 1.55,
      dmgKind: 'impact',
      target: 'all',
      statusEffect: 'slow',
      statusChance: 0.45
    }
  }
};

export const FRUIT_LIST = Object.values(FRUITS);
