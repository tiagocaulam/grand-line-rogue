export const EQUIPMENTS = {
  wado_ichimonji: {
    id: 'wado_ichimonji',
    name: 'Wado Ichimonji',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Lendária',
    price: 550,
    shortEffect: '+9 ATQ, +2 VEL e +10% chance crítica.',
    description: 'Uma das 21 espadas O Wazamono. Lâmina branca forjada com equilíbrio impecável, carregada de promessa e precisão.',
    stats: {
      atkFlat: 9,
      spdFlat: 2,
      critBonus: 0.10
    }
  },
  bandana_pirata: {
    id: 'bandana_pirata',
    name: 'Bandana Pirata Preta',
    kind: 'equipment',
    slot: 'cabeca',
    rarity: 'Comum',
    price: 180,
    shortEffect: '+4 ATQ, +5 VON e +8% chance crítica.',
    description: 'Amarrada na testa nos momentos decisivos, simboliza foco absoluto diante de qualquer oponente.',
    stats: {
      atkFlat: 4,
      wilFlat: 5,
      critBonus: 0.08
    }
  },
  clima_tact: {
    id: 'clima_tact',
    name: 'Clima-Tact',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 380,
    shortEffect: '+10 VON, +3 VEL e +15% poder em técnicas especiais.',
    description: 'Bastão modular de três partes capaz de gerar bolhas de calor, frio e eletricidade para manipular o clima.',
    stats: {
      wilFlat: 10,
      spdFlat: 3,
      skillPowerBonus: 0.15
    }
  },
  estilingue_kabuto: {
    id: 'estilingue_kabuto',
    name: 'Estilingue Kabuto',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 340,
    shortEffect: '+6 ATQ, +4 VEL e +12% chance crítica.',
    description: 'Arma de longo alcance equipada com cinco elásticos de alta tensão e alcance superior ao de um mosquete comum.',
    stats: {
      atkFlat: 6,
      spdFlat: 4,
      critBonus: 0.12
    }
  },
  botas_ferro: {
    id: 'botas_ferro',
    name: 'Botas de Ferro',
    kind: 'equipment',
    slot: 'calcado',
    rarity: 'Comum',
    price: 160,
    shortEffect: '+5 DEF, +4 ATQ e -1 VEL.',
    description: 'Calçados reforçados com chapas metálicas usados para treinar chutes devastadores e firmar a base no convés.',
    stats: {
      defFlat: 5,
      atkFlat: 4,
      spdFlat: -1
    }
  },
  capa_marinha: {
    id: 'capa_marinha',
    name: 'Capa da Marinha',
    kind: 'equipment',
    slot: 'armadura',
    rarity: 'Rara',
    price: 320,
    shortEffect: '+8 DEF, +18 HP e +4 VON.',
    description: 'Sobretudo branco com o símbolo da Justiça nas costas, tecido grosso capaz de amortecer golpes e estilhaços.',
    stats: {
      defFlat: 8,
      hpFlat: 18,
      wilFlat: 4
    }
  },
  algemas_kairoseki: {
    id: 'algemas_kairoseki',
    name: 'Algemas de Kairoseki',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Lendária',
    price: 600,
    shortEffect: 'Ataques com Pedra do Mar (anulam Logia e causam +25% em usuários de Akuma no Mi), +5 ATQ e +4 DEF.',
    description: 'Forjadas com a rara Pedra do Mar, emitem a mesma energia do oceano e rompem a intangibilidade de frutas Logia.',
    stats: {
      seastoneAttack: true,
      atkFlat: 5,
      defFlat: 4
    }
  },
  anel_tesouro: {
    id: 'anel_tesouro',
    name: 'Anel do Tesouro',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Comum',
    price: 210,
    shortEffect: '+20% Berries ganhos em vitórias, +3 VON e +8 HP.',
    description: 'Relíquia dourada de um antigo navio mercante que atrai bons negócios e saques generosos.',
    stats: {
      berriesBonusPct: 0.20,
      wilFlat: 3,
      hpFlat: 8
    }
  },
  log_pose: {
    id: 'log_pose',
    name: 'Log Pose',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Rara',
    price: 300,
    shortEffect: '+6 VEL, +4 VON e +8% esquiva.',
    description: 'Bússola magnética especial indispensável na Grand Line, ajuda o navegador a antecipar correntes e emboscadas.',
    stats: {
      spdFlat: 6,
      wilFlat: 4,
      evasionBonus: 0.08
    }
  },
  garras_gato: {
    id: 'garras_gato',
    name: 'Garras de Gato',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 360,
    shortEffect: '+7 ATQ, +5 VEL e +10% chance crítica.',
    description: 'Luvas equipadas com cinco lâminas curvas longas, semelhantes às usadas pelo temido Bando do Gato Preto.',
    stats: {
      atkFlat: 7,
      spdFlat: 5,
      critBonus: 0.10
    }
  },
  canhao_buggy: {
    id: 'canhao_buggy',
    name: 'Mini Bala Buggy',
    kind: 'equipment',
    slot: 'arma',
    rarity: 'Rara',
    price: 400,
    shortEffect: '+8 ATQ e 15% de dano explosivo em área nos ataques.',
    description: 'Munição compactada com pólvora vermelha de poder destrutivo absurdo, capaz de varrer quarteirões.',
    stats: {
      atkFlat: 8,
      splashPct: 0.15
    }
  },
  manual_haki: {
    id: 'manual_haki',
    name: 'Manual de Haki',
    kind: 'equipment',
    slot: 'acessorio',
    rarity: 'Lendária',
    price: 750,
    shortEffect: 'Concede Haki do Armamento (atinge usuários Logia), +15% chance crítica e +6 ATQ.',
    description: 'Pergaminho antigo sobre a manifestação da ambição espiritual, permitindo endurecer golpes contra qualquer Akuma no Mi.',
    stats: {
      hasHaki: true,
      critBonus: 0.15,
      atkFlat: 6
    }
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
    usableInBattle: true,
    usableOutOfBattle: true,
    shortEffect: 'Recupera 60% do HP máximo de um tripulante.',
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
    usableInBattle: true,
    usableOutOfBattle: true,
    shortEffect: 'Cura 35% do HP da tripulação e concede +15% ATQ por 3 turnos.',
    description: 'Bebida lendária cantada nas tavernas dos quatro mares. Aquece o coração e eleva a moral do bando inteiro.',
    effect: {
      healPct: 0.35,
      tempAtkPct: 0.15,
      duration: 3,
      target: 'party'
    }
  },
  tangerinas_nami: {
    id: 'tangerinas_nami',
    name: 'Tangerinas da Nami',
    kind: 'consumable',
    rarity: 'Comum',
    price: 130,
    usableInBattle: true,
    usableOutOfBattle: true,
    shortEffect: 'Cura 40% do HP de toda a tripulação e remove efeitos negativos.',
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
    usableInBattle: true,
    usableOutOfBattle: false,
    shortEffect: 'Causa 45 de dano explosivo em todos os inimigos na batalha.',
    description: 'Projétil pesado de ferro fundido com pavio curto, ideal para abrir brechas em formações inimigas.',
    effect: {
      battleDamage: 45,
      dmgKind: 'explosive',
      target: 'enemies'
    }
  },
  pilula_rumble: {
    id: 'pilula_rumble',
    name: 'Rumble Ball',
    kind: 'consumable',
    rarity: 'Rara',
    price: 220,
    usableInBattle: true,
    usableOutOfBattle: false,
    shortEffect: '+30% ATQ, +30% VEL e +20% DEF para um aliado por 3 turnos.',
    description: 'Fórmula amarela desenvolvida por Tony Tony Chopper que distorce o comprimento de onda das transformações de batalha.',
    effect: {
      tempAtkPct: 0.30,
      tempDefPct: 0.20,
      tempSpdPct: 0.30,
      duration: 3,
      target: 'ally'
    }
  }
};

export const CONSUMABLE_LIST = Object.values(CONSUMABLES);

export const ALL_ITEMS = {
  ...EQUIPMENTS,
  ...CONSUMABLES
};
