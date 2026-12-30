export const SHIP_STATIONS = {
  kitchen: {
    id: 'kitchen',
    name: 'Cozinha',
    iconKind: 'kitchen',
    preferredRoles: ['Cozinheiro'],
    shortBonus: '+6% HP pós-luta (Dobro c/ Cozinheiro)',
    description: 'Prepara refeições após cada vitória para recuperar o HP do bando (100% de eficácia com Cozinheiro; 45% com outras classes).',
    bonus: { healAfterBattlePct: 0.06 }
  },
  crow_nest: {
    id: 'crow_nest',
    name: 'Canhões',
    iconKind: 'crow_nest',
    preferredRoles: ['Atirador', 'Lutador'],
    shortBonus: '+10% ATQ, +8% Crítico e +10% Defesa do Navio',
    description: 'Artilharia pesada e vigia no cesto da gávea. Aumenta ATQ, Crítico em duelo e reforça a defesa naval do casco.',
    bonus: { atkPct: 0.10, critBonus: 0.08, shipDefPct: 0.10 }
  },
  infirmary: {
    id: 'infirmary',
    name: 'Enfermaria',
    iconKind: 'infirmary',
    preferredRoles: ['Médico'],
    shortBonus: '+12% HP máx. e limpa efeitos pós-luta',
    description: 'Eleva o HP máximo dos titulares e remove queimaduras e sangramentos ao término de cada batalha.',
    bonus: { hpPct: 0.12, cureDots: true }
  },
  helm: {
    id: 'helm',
    name: 'Leme',
    iconKind: 'helm',
    preferredRoles: ['Timoneiro', 'Navegador'],
    shortBonus: '+10% VEL, +6% Esquiva, +20% Berries e +20% Defesa do Navio',
    description: 'Sala de comando do curso marítimo. Timoneiros e Navegadores manobram o navio para evitar danos ao casco e acelerar o bando.',
    bonus: { spdPct: 0.10, evasionBonus: 0.06, berriesPct: 0.20, shipDefPct: 0.20 }
  },
  dojo_deck: {
    id: 'dojo_deck',
    name: 'Convés de Treino',
    iconKind: 'dojo_deck',
    preferredRoles: ['Lutador', 'Espadachim', 'Capitão'],
    shortBonus: '+10% ATQ, +20 Vontade inicial e +15% Defesa do Navio',
    description: 'Área de treino e patrulha armada no convés. Amplia ATQ, Vontade inicial em duelo e mantém guardas prontos para defender o casco.',
    bonus: { atkPct: 0.10, willStart: 20, shipDefPct: 0.15 }
  },
  armory: {
    id: 'armory',
    name: 'Arsenal',
    iconKind: 'armory',
    preferredRoles: ['Lutador', 'Espadachim', 'Atirador'],
    shortBonus: '+12% Poder em Especiais, +8% DEF e +15% Defesa do Navio',
    description: 'Paiol blindado de armas e munição. Potencializa golpes especiais, eleva DEF dos piratas e fortalece a proteção do navio.',
    bonus: { skillPowerBonus: 0.12, defPct: 0.08, shipDefPct: 0.15 }
  }
};

export const SHIP_STATION_LIST = Object.values(SHIP_STATIONS);

export const SHIP_TIERS = [
  {
    tier: 0,
    id: 'canoa_inicial',
    name: 'Canoa Improvisada',
    hullTier: 0,
    hasFigurehead: false,
    maxHullHp: 60,
    price: 0,
    maxCrew: 3,
    maxFleet: 0,
    stations: [],
    description: 'Canoa básica para até 3 piratas. Sem proa nem cabines.'
  },
  {
    tier: 1,
    id: 'bote_inicial',
    name: 'Caravela Pequena',
    hullTier: 1,
    hasFigurehead: true,
    maxHullHp: 95,
    price: 450,
    maxCrew: 5,
    maxFleet: 0,
    stations: ['kitchen'],
    description: '5 vagas, proa com carranca e Cozinha.'
  },
  {
    tier: 2,
    id: 'escuna_mares',
    name: 'Escuna dos Mares',
    hullTier: 2,
    hasFigurehead: true,
    maxHullHp: 140,
    price: 1800,
    maxCrew: 6,
    maxFleet: 0,
    stations: ['kitchen', 'crow_nest'],
    description: '6 vagas, Cozinha e Canhões.'
  },
  {
    tier: 3,
    id: 'brigantim_grand_line',
    name: 'Brigantim da Grand Line',
    hullTier: 3,
    hasFigurehead: true,
    maxHullHp: 190,
    price: 4200,
    maxCrew: 8,
    maxFleet: 0,
    stations: ['kitchen', 'crow_nest', 'infirmary'],
    description: '8 vagas, Cozinha, Canhões e Enfermaria.'
  },
  {
    tier: 4,
    id: 'fragata_pirata',
    name: 'Fragata Pirata',
    hullTier: 4,
    hasFigurehead: true,
    maxHullHp: 250,
    price: 7800,
    maxCrew: 9,
    maxFleet: 0,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm'],
    description: '9 vagas, Enfermaria e Leme.'
  },
  {
    tier: 5,
    id: 'galeao_real',
    name: 'Galeão Real',
    hullTier: 4,
    hasFigurehead: true,
    maxHullHp: 320,
    price: 13500,
    maxCrew: 11,
    maxFleet: 1,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck'],
    description: '11 vagas, Convés de Treino e 1 esquadrão de Frota.'
  },
  {
    tier: 6,
    id: 'couracado_novo_mundo',
    name: 'Couraçado do Novo Mundo',
    hullTier: 5,
    hasFigurehead: true,
    maxHullHp: 400,
    price: 22000,
    maxCrew: 13,
    maxFleet: 2,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck', 'armory'],
    description: '13 vagas, todas as 6 cabines e 2 esquadrões de Frota.'
  },
  {
    tier: 7,
    id: 'nau_lendaria',
    name: 'Nau Lendária dos Mares',
    hullTier: 5,
    hasFigurehead: true,
    maxHullHp: 500,
    price: 36000,
    maxCrew: 15,
    maxFleet: 3,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck', 'armory'],
    description: '15 vagas, casco colossal e 3 esquadrões de Frota.'
  },
  {
    tier: 8,
    id: 'grande_frota_rei',
    name: 'Grande Frota do Rei',
    hullTier: 5,
    hasFigurehead: true,
    maxHullHp: 650,
    price: 58000,
    maxCrew: 15,
    maxFleet: 4,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck', 'armory'],
    description: 'Categoria suprema: 15 piratas + até 4 frotas de capangas aliados.'
  }
];

export const FIGUREHEADS = {
  ram: { id: 'ram', name: 'Carneiro' },
  lion: { id: 'lion', name: 'Leão' },
  shark: { id: 'shark', name: 'Tubarão' },
  dragon: { id: 'dragon', name: 'Dragão' },
  wolf: { id: 'wolf', name: 'Lobo' },
  crow: { id: 'crow', name: 'Corvo' },
  bear: { id: 'bear', name: 'Urso' },
  octopus: { id: 'octopus', name: 'Polvo' }
};

export const FIGUREHEAD_LIST = Object.values(FIGUREHEADS);
