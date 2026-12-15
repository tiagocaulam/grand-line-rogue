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
  },
  // Frutas canonicas extras (Modo Mayhem)
  gura_gura: {
    id: 'gura_gura',
    name: 'Gura Gura no Mi',
    ptName: 'Fruta do Terremoto',
    category: 'Paramecia',
    rarity: 'Lendária',
    price: 1650,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+24% ATQ, +20% HP e +12% poder em técnicas.',
    description: 'Considerada a Paramecia mais destrutiva dos mares, cria ondas sísmicas no ar e nos oceanos.',
    passive: { hpMult: 1.20, atkMult: 1.24, skillPowerBonus: 0.12 },
    fruitMove: { name: 'Kabutowari', dmgKind: 'impact', power: 0.78, target: 'two', ranged: true, statusEffect: 'stun', statusChance: 0.30 },
    specialMove: { name: 'Kaishin (Terremoto Marinho)', power: 1.80, dmgKind: 'impact', target: 'all', statusEffect: 'stun', statusChance: 0.45 }
  },
  ope_ope: {
    id: 'ope_ope',
    name: 'Ope Ope no Mi',
    ptName: 'Fruta da Operação',
    category: 'Paramecia',
    rarity: 'Ultra Rara',
    price: 1350,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+22% VON, +14% crítico e +15% esquiva.',
    description: 'Cria uma esfera espacial cirúrgica onde o usuário controla cortes e trocas instantâneas.',
    passive: { wilMult: 1.22, critBonus: 0.14, evasion: 0.15 },
    fruitMove: { name: 'Takt', dmgKind: 'slash', power: 0.74, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.35 },
    specialMove: { name: 'Gamma Knife', power: 1.92, dmgKind: 'slash', target: 'single', statusEffect: 'bleed', statusChance: 0.55 }
  },
  tori_tori_phoenix: {
    id: 'tori_tori_phoenix',
    name: 'Tori Tori no Mi: Fênix',
    ptName: 'Fruta da Fênix',
    category: 'Zoan Mítica',
    rarity: 'Lendária',
    price: 1550,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Regenera 10% HP por turno, +22% VEL e +15% HP.',
    description: 'Zoan Mítica que envolve o usuário em chamas azuis curativas e concede voo e velocidade suprema.',
    passive: { regenPct: 0.10, hpMult: 1.15, spdMult: 1.22, evasion: 0.12 },
    fruitMove: { name: 'Chama Azul Ascendente', dmgKind: 'fire', power: 0.74, target: 'single', ranged: true, statusEffect: 'burn', statusChance: 0.35 },
    specialMove: { name: 'Blue Bird: Chamas da Fênix', power: 1.65, dmgKind: 'fire', target: 'all', statusEffect: 'burn', statusChance: 0.45 }
  },
  hie_hie: {
    id: 'hie_hie',
    name: 'Hie Hie no Mi',
    ptName: 'Fruta do Gelo',
    category: 'Logia',
    rarity: 'Lendária',
    price: 1500,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Intangibilidade Logia (38% esquiva sem Haki) e +16% DEF/ATQ.',
    description: 'Transforma o corpo em gelo sólido e congela o próprio mar em segundos.',
    passive: { logiaDodge: 0.38, atkMult: 1.16, defMult: 1.16 },
    fruitMove: { name: 'Partisan', dmgKind: 'ice', power: 0.75, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.45 },
    specialMove: { name: 'Ice Age', power: 1.72, dmgKind: 'ice', target: 'all', statusEffect: 'slow', statusChance: 0.65 }
  },
  pika_pika: {
    id: 'pika_pika',
    name: 'Pika Pika no Mi',
    ptName: 'Fruta da Luz',
    category: 'Logia',
    rarity: 'Lendária',
    price: 1550,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Intangibilidade Logia (38%), +25% VEL e +12% crítico.',
    description: 'Permite mover-se e disparar feixes de energia na velocidade da luz.',
    passive: { logiaDodge: 0.38, spdMult: 1.25, critBonus: 0.12 },
    fruitMove: { name: 'Feixe de Luz', dmgKind: 'pierce', power: 0.76, target: 'two', ranged: true, statusEffect: 'stun', statusChance: 0.25 },
    specialMove: { name: 'Yasakani no Magatama', power: 1.74, dmgKind: 'pierce', target: 'all', statusEffect: 'burn', statusChance: 0.40 }
  },
  magu_magu: {
    id: 'magu_magu',
    name: 'Magu Magu no Mi',
    ptName: 'Fruta do Magma',
    category: 'Logia',
    rarity: 'Lendária',
    price: 1600,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Intangibilidade Logia (35%), +25% ATQ e -35% dano de fogo.',
    description: 'Concede poder vulcânico capaz de vaporizar aço e superar até chamas comuns.',
    passive: { logiaDodge: 0.35, atkMult: 1.25, defMult: 1.12 },
    fruitMove: { name: 'Meigo (Cão Infernal)', dmgKind: 'fire', power: 0.82, target: 'single', ranged: true, statusEffect: 'burn', statusChance: 0.55 },
    specialMove: { name: 'Ryusei Kazan', power: 1.78, dmgKind: 'fire', target: 'all', statusEffect: 'burn', statusChance: 0.65 }
  },
  ito_ito: {
    id: 'ito_ito',
    name: 'Ito Ito no Mi',
    ptName: 'Fruta dos Fios',
    category: 'Paramecia',
    rarity: 'Ultra Rara',
    price: 1200,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+16% ATQ, +15% VEL e +12% crítico.',
    description: 'Gera fios quase invisíveis e cortantes que manipulam alvos e rasgam aço à distância.',
    passive: { atkMult: 1.16, spdMult: 1.15, critBonus: 0.12 },
    fruitMove: { name: 'Tamaito (Fio Bala)', dmgKind: 'pierce', power: 0.75, target: 'two', ranged: true, statusEffect: 'bleed', statusChance: 0.40 },
    specialMove: { name: 'Overheat', power: 1.66, dmgKind: 'slash', target: 'all', statusEffect: 'bleed', statusChance: 0.50 }
  },
  goro_goro: {
    id: 'goro_goro',
    name: 'Goro Goro no Mi',
    ptName: 'Fruta do Trovão',
    category: 'Logia',
    rarity: 'Ultra Rara',
    price: 1450,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Intangibilidade Logia (35%), +20% VEL e +15% ATQ.',
    description: 'Transforma o corpo em eletricidade pura capaz de fulminar inimigos à distância com milhões de volts.',
    passive: { logiaDodge: 0.35, spdMult: 1.20, atkMult: 1.15 },
    fruitMove: { name: 'Vari (Descarga)', dmgKind: 'electric', power: 0.76, target: 'two', ranged: true, statusEffect: 'stun', statusChance: 0.32 },
    specialMove: { name: 'El Thor', power: 1.72, dmgKind: 'electric', target: 'all', statusEffect: 'stun', statusChance: 0.45 }
  },
  mero_mero: {
    id: 'mero_mero',
    name: 'Mero Mero no Mi',
    ptName: 'Fruta do Amor',
    category: 'Paramecia',
    rarity: 'Épica',
    price: 920,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+18% VON, +14% VEL e +12% esquiva.',
    description: 'Petrifica oponentes encantados com disparos em formato de coração e flechas de energia.',
    passive: { wilMult: 1.18, spdMult: 1.14, evasion: 0.12 },
    fruitMove: { name: 'Pistol Kiss', dmgKind: 'pierce', power: 0.75, target: 'single', ranged: true, statusEffect: 'stun', statusChance: 0.38 },
    specialMove: { name: 'Mero Mero Mellow', power: 1.56, dmgKind: 'impact', target: 'all', statusEffect: 'stun', statusChance: 0.42 }
  },
  suna_suna: {
    id: 'suna_suna',
    name: 'Suna Suna no Mi',
    ptName: 'Fruta da Areia',
    category: 'Logia',
    rarity: 'Ultra Rara',
    price: 1300,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Intangibilidade Logia (32%), +15% ATQ e +12% esquiva.',
    description: 'Controla tempestades de areia secas capazes de rasgar o solo e desidratar adversários.',
    passive: { logiaDodge: 0.32, atkMult: 1.15, evasion: 0.12 },
    fruitMove: { name: 'Desert Girasole', dmgKind: 'slash', power: 0.74, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.35 },
    specialMove: { name: 'Ground Death', power: 1.68, dmgKind: 'slash', target: 'all', statusEffect: 'bleed', statusChance: 0.45 }
  },
  kage_kage: {
    id: 'kage_kage',
    name: 'Kage Kage no Mi',
    ptName: 'Fruta da Sombra',
    category: 'Paramecia',
    rarity: 'Épica',
    price: 980,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+18% HP, +15% VON e +10% poder de técnica.',
    description: 'Permite manifestar e manipular sombras físicas como armas e escudos sombrios.',
    passive: { hpMult: 1.18, wilMult: 1.15, skillPowerBonus: 0.10 },
    fruitMove: { name: 'Brick Bat', dmgKind: 'impact', power: 0.74, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.35 },
    specialMove: { name: 'Tsuno-Tokage', power: 1.66, dmgKind: 'pierce', target: 'all', statusEffect: 'stun', statusChance: 0.35 }
  },
  mane_mane: {
    id: 'mane_mane',
    name: 'Mane Mane no Mi',
    ptName: 'Fruta do Clone',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 780,
    rangedBackline: false,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+20% esquiva, +14% VEL e +12% crítico em Okama Kenpo.',
    description: 'Permite memorizar e imitar a aparência e postura de combate de oponentes para confundir a defesa inimiga.',
    passive: { evasion: 0.20, spdMult: 1.14, critBonus: 0.12 },
    fruitMove: { name: 'Mane Mane Memory', dmgKind: 'impact', power: 0.80, target: 'single', ranged: false, statusEffect: 'slow', statusChance: 0.45 },
    specialMove: { name: 'Bakuretsu Swan Montage', power: 1.78, dmgKind: 'impact', target: 'single', statusEffect: 'stun', statusChance: 0.40 }
  },
  horo_horo: {
    id: 'horo_horo',
    name: 'Horo Horo no Mi',
    ptName: 'Fruta Fantasma',
    category: 'Paramecia',
    rarity: 'Épica',
    price: 960,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+18% VON, +16% esquiva e fantasmas explosivos à distância.',
    description: 'Cria projeções astrais e fantasmas negativos que drenam o ânimo dos oponentes e explodem ao impacto.',
    passive: { wilMult: 1.18, evasion: 0.16, spdMult: 1.10 },
    fruitMove: { name: 'Negative Hollow', dmgKind: 'impact', power: 0.72, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.55 },
    specialMove: { name: 'Toku Hollow', power: 1.68, dmgKind: 'explosive', target: 'all', statusEffect: 'stun', statusChance: 0.40 }
  },
  neko_neko_leopard: {
    id: 'neko_neko_leopard',
    name: 'Neko Neko no Mi: Leopardo',
    ptName: 'Fruta do Leopardo',
    category: 'Zoan Carnívora',
    rarity: 'Épica',
    price: 1180,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+20% ATQ, +18% VEL e +14% chance crítica.',
    description: 'Zoan carnívora de elite que multiplica agilidade, força física e garras perfurantes do Rokushiki.',
    passive: { atkMult: 1.20, spdMult: 1.18, critBonus: 0.14 },
    fruitMove: { name: 'Rankyaku Hyobi', dmgKind: 'slash', power: 0.78, target: 'two', ranged: true, statusEffect: 'bleed', statusChance: 0.45 },
    specialMove: { name: 'Saidairin Rokuogan', power: 1.92, dmgKind: 'impact', target: 'single', statusEffect: 'stun', statusChance: 0.55 }
  },
  jiki_jiki: {
    id: 'jiki_jiki',
    name: 'Jiki Jiki no Mi',
    ptName: 'Fruta do Magnetismo',
    category: 'Paramecia',
    rarity: 'Ultra Rara',
    price: 1320,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+18% ATQ, +16% DEF e disparos magnéticos pesados.',
    description: 'Controla campos magnéticos para atrair toneladas de ferro e disparar canhões eletromagnéticos devastadores.',
    passive: { atkMult: 1.18, defMult: 1.16, hpMult: 1.12 },
    fruitMove: { name: 'Repel Magnet', dmgKind: 'impact', power: 0.76, target: 'two', ranged: true, statusEffect: 'stun', statusChance: 0.32 },
    specialMove: { name: 'Punk Gibson', power: 1.74, dmgKind: 'impact', target: 'all', statusEffect: 'stun', statusChance: 0.42 }
  },
  bari_bari: {
    id: 'bari_bari',
    name: 'Bari Bari no Mi',
    ptName: 'Fruta da Barreira',
    category: 'Paramecia',
    rarity: 'Rara',
    price: 890,
    rangedBackline: false,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: 'Escudo inicial 28% HP, +24% DEF e impacto com barreira.',
    description: 'Cria barreiras transparentes absolutamente indestrutíveis para defender aliados ou esmagar inimigos.',
    passive: { startShieldPct: 0.28, defMult: 1.24, hpMult: 1.12 },
    fruitMove: { name: 'Barrier Crash', dmgKind: 'impact', power: 0.74, target: 'all', ranged: false, statusEffect: 'stun', statusChance: 0.30 },
    specialMove: { name: 'Homage Holy Bari', power: 1.66, dmgKind: 'impact', target: 'all', statusEffect: 'stun', statusChance: 0.45 }
  },
  inu_inu_okuchi: {
    id: 'inu_inu_okuchi',
    name: 'Inu Inu no Mi: Okuchi no Makami',
    ptName: 'Fruta do Lobo Guardião',
    category: 'Zoan Mítica',
    rarity: 'Lendária',
    price: 1580,
    rangedBackline: true,
    img: null,
    shopEligible: false,
    mayhemOnly: true,
    shortEffect: '+20% HP, +18% ATQ, +18% DEF e sopro glacial místico.',
    description: 'Zoan Mítica da divindade guardiã de Wano que envolve o corpo em gelo divino e rajadas congelantes.',
    passive: { hpMult: 1.20, atkMult: 1.18, defMult: 1.18, spdMult: 1.12 },
    fruitMove: { name: 'Namuji Glacier', dmgKind: 'ice', power: 0.80, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.50 },
    specialMove: { name: 'Mahoroba Glacial', power: 1.80, dmgKind: 'ice', target: 'all', statusEffect: 'stun', statusChance: 0.50 }
  }
};

export const FRUIT_LIST = Object.values(FRUITS);
