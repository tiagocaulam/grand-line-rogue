export const EQUIPMENTS = {
  wado_ichimonji: {
    id: 'wado_ichimonji',
    name: 'Wado Ichimonji',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Lendária',
    price: 550,
    iconKind: 'sword',
    preferredRoles: ['Espadachim'],
    shortEffect: '+9 ATQ, +2 VEL e +10% chance crítica.',
    description: 'Uma das 21 espadas O Wazamono. Lâmina branca forjada com equilíbrio impecável, carregada de promessa e precisão.',
    stats: {
      atkFlat: 9,
      spdFlat: 2,
      critBonus: 0.10
    },
    classBonus: {
      atkFlat: 5,
      critBonus: 0.08
    },
    classBonusText: 'Afinidade Espadachim: +5 ATQ e +8% Crítico.'
  },
  bandana_pirata: {
    id: 'bandana_pirata',
    name: 'Bandana Pirata Preta',
    kind: 'equipment',
    slot: 'cabeca',
    rarity: 'Comum',
    price: 180,
    iconKind: 'bandana',
    preferredRoles: ['Espadachim', 'Lutador'],
    shortEffect: '+4 ATQ, +5 VON e +8% chance crítica.',
    description: 'Amarrada na testa nos momentos decisivos, simboliza foco absoluto diante de qualquer oponente.',
    stats: {
      atkFlat: 4,
      wilFlat: 5,
      critBonus: 0.08
    },
    classBonus: {
      wilFlat: 5,
      critBonus: 0.06
    },
    classBonusText: 'Afinidade Espadachim/Lutador: +5 VON e +6% Crítico.'
  },
  clima_tact: {
    id: 'clima_tact',
    name: 'Clima-Tact',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 380,
    iconKind: 'staff',
    preferredRoles: ['Navegador'],
    shortEffect: '+10 VON, +3 VEL e +15% poder em técnicas especiais.',
    description: 'Bastão modular de três partes capaz de gerar bolhas de calor, frio e eletricidade para manipular o clima.',
    stats: {
      wilFlat: 10,
      spdFlat: 3,
      skillPowerBonus: 0.15
    },
    classBonus: {
      wilFlat: 6,
      skillPowerBonus: 0.15
    },
    classBonusText: 'Afinidade Navegador: +6 VON e +15% poder em técnicas.'
  },
  estilingue_kabuto: {
    id: 'estilingue_kabuto',
    name: 'Estilingue Kabuto',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 340,
    iconKind: 'slingshot',
    preferredRoles: ['Atirador'],
    shortEffect: '+6 ATQ, +4 VEL e +12% chance crítica.',
    description: 'Arma de longo alcance equipada com cinco elásticos de alta tensão e alcance superior ao de um mosquete comum.',
    stats: {
      atkFlat: 6,
      spdFlat: 4,
      critBonus: 0.12
    },
    classBonus: {
      atkFlat: 5,
      critBonus: 0.10
    },
    classBonusText: 'Afinidade Atirador: +5 ATQ e +10% Crítico.'
  },
  botas_ferro: {
    id: 'botas_ferro',
    name: 'Botas de Ferro',
    kind: 'equipment',
    slot: 'calcado',
    rarity: 'Comum',
    price: 160,
    iconKind: 'boots',
    preferredRoles: ['Lutador', 'Cozinheiro'],
    shortEffect: '+5 DEF, +4 ATQ e -1 VEL.',
    description: 'Calçados reforçados com chapas metálicas usados para treinar chutes devastadores e firmar a base no convés.',
    stats: {
      defFlat: 5,
      atkFlat: 4,
      spdFlat: -1
    },
    classBonus: {
      atkFlat: 5,
      defFlat: 4
    },
    classBonusText: 'Afinidade Lutador/Cozinheiro: +5 ATQ e +4 DEF.'
  },
  capa_marinha: {
    id: 'capa_marinha',
    name: 'Capa da Marinha',
    kind: 'equipment',
    slot: 'armadura',
    rarity: 'Rara',
    price: 320,
    iconKind: 'cape',
    preferredRoles: [],
    shortEffect: '+8 DEF, +18 HP e +4 VON.',
    description: 'Sobretudo branco com o símbolo da Justiça nas costas, tecido grosso capaz de amortecer golpes e estilhaços.',
    stats: {
      defFlat: 8,
      hpFlat: 18,
      wilFlat: 4
    },
    classBonus: {},
    classBonusText: ''
  },
  algemas_kairoseki: {
    id: 'algemas_kairoseki',
    name: 'Algemas de Kairoseki',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Lendária',
    price: 600,
    iconKind: 'seastone',
    preferredRoles: [],
    shortEffect: 'Ataques com Pedra do Mar (anulam Logia e causam +25% em usuários de Akuma no Mi), +5 ATQ e +4 DEF.',
    description: 'Forjadas com a rara Pedra do Mar, emitem a mesma energia do oceano e rompem a intangibilidade de frutas Logia.',
    stats: {
      seastoneAttack: true,
      atkFlat: 5,
      defFlat: 4
    },
    classBonus: {},
    classBonusText: ''
  },
  anel_tesouro: {
    id: 'anel_tesouro',
    name: 'Anel do Tesouro',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Comum',
    price: 210,
    iconKind: 'ring',
    preferredRoles: [],
    shortEffect: '+20% Berries ganhos em vitórias, +3 VON e +8 HP.',
    description: 'Relíquia dourada de um antigo navio mercante que atrai bons negócios e saques generosos.',
    stats: {
      berriesBonusPct: 0.20,
      wilFlat: 3,
      hpFlat: 8
    },
    classBonus: {},
    classBonusText: ''
  },
  log_pose: {
    id: 'log_pose',
    name: 'Log Pose',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Rara',
    price: 300,
    iconKind: 'compass',
    preferredRoles: ['Navegador'],
    shortEffect: '+6 VEL, +4 VON e +8% esquiva.',
    description: 'Bússola magnética especial indispensável na Grand Line, ajuda o navegador a antecipar correntes e emboscadas.',
    stats: {
      spdFlat: 6,
      wilFlat: 4,
      evasionBonus: 0.08
    },
    classBonus: {
      spdFlat: 4,
      evasionBonus: 0.08,
      berriesBonusPct: 0.15
    },
    classBonusText: 'Afinidade Navegador: +4 VEL, +8% Esquiva e +15% Berries.'
  },
  garras_gato: {
    id: 'garras_gato',
    name: 'Garras de Gato',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 360,
    iconKind: 'claw',
    preferredRoles: ['Espadachim', 'Lutador'],
    shortEffect: '+7 ATQ, +5 VEL e +10% chance crítica.',
    description: 'Luvas equipadas com cinco lâminas curvas longas, semelhantes às usadas pelo temido Bando do Gato Preto.',
    stats: {
      atkFlat: 7,
      spdFlat: 5,
      critBonus: 0.10
    },
    classBonus: {
      spdFlat: 4,
      critBonus: 0.08
    },
    classBonusText: 'Afinidade Espadachim/Lutador: +4 VEL e +8% Crítico.'
  },
  canhao_buggy: {
    id: 'canhao_buggy',
    name: 'Mini Bala Buggy',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 400,
    iconKind: 'cannon',
    preferredRoles: ['Atirador'],
    shortEffect: '+8 ATQ e 15% de dano explosivo em área nos ataques.',
    description: 'Munição compactada com pólvora vermelha de poder destrutivo absurdo, capaz de varrer quarteirões.',
    stats: {
      atkFlat: 8,
      splashPct: 0.15
    },
    classBonus: {
      atkFlat: 5,
      splashPct: 0.10
    },
    classBonusText: 'Afinidade Atirador: +5 ATQ e +10% dano explosivo em área.'
  },
  manual_haki: {
    id: 'manual_haki',
    name: 'Manual de Haki',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Lendária',
    price: 750,
    iconKind: 'haki',
    preferredRoles: [],
    shortEffect: 'Concede Haki do Armamento (atinge usuários Logia), +15% chance crítica e +6 ATQ.',
    description: 'Pergaminho antigo sobre a manifestação da ambição espiritual, permitindo endurecer golpes contra qualquer Akuma no Mi.',
    stats: {
      hasHaki: true,
      critBonus: 0.15,
      atkFlat: 6
    },
    classBonus: {},
    classBonusText: ''
  },
  manoplas_ferro: {
    id: 'manoplas_ferro',
    name: 'Manoplas de Ferro',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Comum',
    price: 190,
    iconKind: 'gloves',
    preferredRoles: ['Lutador'],
    shortEffect: '+4 ATQ e +10 HP.',
    description: 'Luvas de combate reforçadas com placas metálicas para potencializar socos diretos no convés.',
    stats: {
      atkFlat: 4,
      hpFlat: 10
    },
    classBonus: {
      atkFlat: 6,
      willGainBonusPct: 0.15
    },
    classBonusText: 'Afinidade Lutador: +6 ATQ e +15% Vontade por golpe.'
  },
  faixa_punho_aco: {
    id: 'faixa_punho_aco',
    name: 'Faixas Punho de Aço',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Rara',
    price: 370,
    iconKind: 'band',
    preferredRoles: ['Lutador', 'Cozinheiro'],
    shortEffect: '+6 ATQ e +4 DEF.',
    description: 'Bandagens trançadas com fios metálicos flexíveis que protegem os nós dos dedos e reforçam cada impacto.',
    stats: {
      atkFlat: 6,
      defFlat: 4
    },
    classBonus: {
      atkFlat: 7,
      critBonus: 0.12
    },
    classBonusText: 'Afinidade Lutador/Cozinheiro: +7 ATQ e +12% Crítico.'
  },
  yubashiri: {
    id: 'yubashiri',
    name: 'Katana Yubashiri',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 410,
    iconKind: 'sword',
    preferredRoles: ['Espadachim'],
    shortEffect: '+6 ATQ e +3 VEL.',
    description: 'Uma das cinquenta espadas Ryo Wazamono de Loguetown. Extremamente leve, responde com precisão absoluta ao menor movimento.',
    stats: {
      atkFlat: 6,
      spdFlat: 3
    },
    classBonus: {
      atkFlat: 6,
      evasionBonus: 0.08,
      critBonus: 0.08
    },
    classBonusText: 'Afinidade Espadachim: +6 ATQ, +8% Esquiva e +8% Crítico.'
  },
  oculos_sniper: {
    id: 'oculos_sniper',
    name: 'Óculos de Atirador',
    kind: 'equipment',
    slot: 'cabeca',
    rarity: 'Rara',
    price: 330,
    iconKind: 'goggles',
    preferredRoles: ['Atirador'],
    shortEffect: '+4 VEL, +4 VON e +6% chance crítica.',
    description: 'Lentes especiais trazidas do North Blue capazes de ajustar o foco contra o brilho do mar e ventos cruzados.',
    stats: {
      spdFlat: 4,
      wilFlat: 4,
      critBonus: 0.06
    },
    classBonus: {
      atkFlat: 6,
      critBonus: 0.12
    },
    classBonusText: 'Afinidade Atirador: +6 ATQ e +12% Crítico.'
  },
  faca_chef: {
    id: 'faca_chef',
    name: 'Cutelo do Baratie',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Comum',
    price: 220,
    iconKind: 'knife',
    preferredRoles: ['Cozinheiro'],
    shortEffect: '+5 ATQ e +2 VEL.',
    description: 'Cutelo balanceado da cozinha marítima do Baratie, afiado o bastante para preparar pratos e enfrentar invasores.',
    stats: {
      atkFlat: 5,
      spdFlat: 2
    },
    classBonus: {
      atkFlat: 5,
      wilFlat: 5,
      healBonusPct: 0.10
    },
    classBonusText: 'Afinidade Cozinheiro: +5 ATQ, +5 VON e +10% eficácia de cura.'
  },
  maleta_drum: {
    id: 'maleta_drum',
    name: 'Maleta Médica de Drum',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Rara',
    price: 350,
    iconKind: 'medkit',
    preferredRoles: ['Médico'],
    shortEffect: '+16 HP, +4 DEF e +5 VON.',
    description: 'Estojo reforçado da Ilha de Drum repleto de ervas medicinais, pomadas raras e instrumentos cirúrgicos de emergência.',
    stats: {
      hpFlat: 16,
      defFlat: 4,
      wilFlat: 5
    },
    classBonus: {
      wilFlat: 8,
      healBonusPct: 0.25
    },
    classBonusText: 'Afinidade Médico: +8 VON e +25% potência de cura.'
  }
};

export const EQUIPMENT_LIST = Object.values(EQUIPMENTS);

export const CONSUMABLES = {
  carne_osso: {
    id: 'carne_osso',
    name: 'Carne com Osso',
    kind: 'consumable',
    rarity: 'Comum',
    price: 90,
    iconKind: 'meat',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: true,
    shortEffect: 'Recupera 60% do HP máximo de um tripulante (uso fora de batalha).',
    description: 'Um pernil assado suculento, o combustível favorito de qualquer pirata faminto após uma luta intensa.',
    effect: {
      healPct: 0.60,
      target: 'ally'
    }
  },
  saque_binks: {
    id: 'saque_binks',
    name: 'Saque de Binks',
    kind: 'consumable',
    rarity: 'Rara',
    price: 170,
    iconKind: 'sake',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: true,
    shortEffect: 'Cura 35% do HP de toda a tripulação consciente fora de combate.',
    description: 'Bebida lendária cantada nas tavernas dos quatro mares. Aquece o coração e eleva a moral do bando inteiro.',
    effect: {
      healPct: 0.35,
      target: 'party'
    }
  },
  tangerinas_nami: {
    id: 'tangerinas_nami',
    name: 'Tangerinas da Nami',
    kind: 'consumable',
    rarity: 'Comum',
    price: 130,
    iconKind: 'tangerine',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: true,
    shortEffect: 'Cura 40% do HP de toda a tripulação consciente fora de combate.',
    description: 'Frutas cítricas colhidas no pomar da Vila Cocoyashi, ricas em vitaminas contra escorbuto e exaustão.',
    effect: {
      healPct: 0.40,
      cleanse: true,
      target: 'party'
    }
  },
  bala_canhao: {
    id: 'bala_canhao',
    name: 'Bala de Canhão',
    kind: 'consumable',
    rarity: 'Comum',
    price: 120,
    iconKind: 'cannonball',
    usableInBattle: false,
    usableOutOfBattle: false,
    autoBattle: true,
    shopEligible: true,
    shortEffect: 'Disparo automático no início de lutas Elite, Chefe ou contra 3+ inimigos: dano explosivo em área.',
    description: 'Projétil pesado de ferro fundido preparado no convés para abrir fogo automático no início dos grandes confrontos.',
    effect: {
      autoTrigger: 'opening',
      battleDamage: 45,
      dmgKind: 'explosive',
      target: 'enemies'
    }
  },
  bomba_fumaca: {
    id: 'bomba_fumaca',
    name: 'Bomba de Fumaça',
    kind: 'consumable',
    rarity: 'Comum',
    price: 110,
    iconKind: 'smoke',
    usableInBattle: false,
    usableOutOfBattle: false,
    autoBattle: true,
    shopEligible: true,
    shortEffect: 'Dispara automaticamente quando um aliado cai abaixo de 45% HP: +30% Esquiva por 2 turnos.',
    description: 'Granada tática carregada pelo bando que explode em cortina de fumaça protetora ao menor sinal de perigo.',
    effect: {
      autoTrigger: 'low_hp',
      evasionBonus: 0.30,
      duration: 2,
      target: 'party'
    }
  },
  pilula_rumble: {
    id: 'pilula_rumble',
    name: 'Rumble Ball',
    kind: 'consumable',
    rarity: 'Rara',
    price: 220,
    iconKind: 'pill',
    usableInBattle: false,
    usableOutOfBattle: false,
    autoBattle: true,
    shopEligible: true,
    shortEffect: 'Ativação automática contra Elite ou Chefe: +30% ATQ, +20% DEF e +30% VEL por 3 turnos no maior atacante.',
    description: 'Fórmula amarela desenvolvida por Tony Tony Chopper que potencializa automaticamente o aliado de maior ataque em lutas difíceis.',
    effect: {
      autoTrigger: 'tough_battle',
      tempAtkPct: 0.30,
      tempDefPct: 0.20,
      tempSpdPct: 0.30,
      duration: 3,
      target: 'ally'
    }
  },
  elixir_reanimacao: {
    id: 'elixir_reanimacao',
    name: 'Elixir de Reanimação',
    kind: 'consumable',
    rarity: 'Rara',
    price: 220,
    iconKind: 'elixir',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: true,
    shortEffect: 'Reanima um tripulante desmaiado com 65% do HP máximo (ou cura 65% se estiver de pé).',
    description: 'Tônico medicinal raro da Ilha de Drum preparado para levantar companheiros caídos fora de combate.',
    effect: {
      revive: true,
      healPct: 0.65,
      target: 'ally'
    }
  },
  pergaminho_tecnica: {
    id: 'pergaminho_tecnica',
    name: 'Pergaminho de Técnica',
    kind: 'consumable',
    rarity: 'Rara',
    price: 260,
    iconKind: 'scroll',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: false,
    shortEffect: 'Evolui em 1 estágio a técnica especial de um tripulante (uso na Bolsa).',
    description: 'Anotações de combate obtidas em duelos e tesouros que permitem aperfeiçoar o golpe especial de um aliado.',
    effect: {
      upgradeMove: true,
      target: 'ally'
    }
  },
  manual_armamento: {
    id: 'manual_armamento',
    name: 'Manual de Armamento',
    kind: 'consumable',
    rarity: 'Épica',
    price: 340,
    iconKind: 'haki',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: false,
    shortEffect: 'Ensina Haki do Armamento a um tripulante (+14% ATQ, +10% DEF e perfura Logia).',
    description: 'Tratado raro sobre Busoshoku Haki que desperta o revestimento invisível nos punhos e lâminas de um aliado.',
    effect: {
      learnHaki: 'armament',
      target: 'ally'
    }
  },
  manual_observacao: {
    id: 'manual_observacao',
    name: 'Manual de Observação',
    kind: 'consumable',
    rarity: 'Épica',
    price: 340,
    iconKind: 'goggles',
    usableInBattle: false,
    usableOutOfBattle: true,
    shopEligible: false,
    shortEffect: 'Ensina Haki da Observação a um tripulante (+14% ESQ, +10% CRIT e +12% VEL).',
    description: 'Registro de treinamento sensorial Kenbunshoku que aguça os reflexos e a leitura dos golpes inimigos.',
    effect: {
      learnHaki: 'observation',
      target: 'ally'
    }
  }
};

export const CONSUMABLE_LIST = Object.values(CONSUMABLES);

export const ALL_ITEMS = {
  ...EQUIPMENTS,
  ...CONSUMABLES
};
