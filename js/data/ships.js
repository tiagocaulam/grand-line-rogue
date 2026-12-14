export const SHIP_STATIONS = {
  kitchen: {
    id: 'kitchen',
    name: 'Cozinha',
    iconKind: 'kitchen',
    preferredRoles: ['Cozinheiro'],
    shortBonus: '+14% HP pós-luta (Dobro c/ Cozinheiro)',
    bonus: { healAfterBattlePct: 0.14 }
  },
  crow_nest: {
    id: 'crow_nest',
    name: 'Canhões',
    iconKind: 'crow_nest',
    preferredRoles: ['Atirador'],
    shortBonus: '+10% ATQ e +8% Crítico em duelos',
    bonus: { atkPct: 0.10, critBonus: 0.08 }
  },
  infirmary: {
    id: 'infirmary',
    name: 'Enfermaria',
    iconKind: 'infirmary',
    preferredRoles: ['Médico'],
    shortBonus: '+12% HP máx. e limpa efeitos pós-luta',
    bonus: { hpPct: 0.12, cureDots: true }
  },
  helm: {
    id: 'helm',
    name: 'Leme',
    iconKind: 'helm',
    preferredRoles: ['Navegador'],
    shortBonus: '+10% VEL, +6% Esquiva e +20% Berries',
    bonus: { spdPct: 0.10, evasionBonus: 0.06, berriesPct: 0.20 }
  },
  dojo_deck: {
    id: 'dojo_deck',
    name: 'Conves de Treino',
    iconKind: 'dojo_deck',
    preferredRoles: ['Espadachim', 'Lutador'],
    shortBonus: '+8% ATQ e +18 Vontade inicial',
    bonus: { atkPct: 0.08, willStart: 18 }
  },
  armory: {
    id: 'armory',
    name: 'Arsenal',
    iconKind: 'armory',
    preferredRoles: ['Espadachim', 'Atirador', 'Lutador'],
    shortBonus: '+12% Poder em Especiais e +6% DEF',
    bonus: { skillPowerBonus: 0.12, defPct: 0.06 }
  }
};

export const SHIP_STATION_LIST = Object.values(SHIP_STATIONS);

export const SHIP_TIERS = [
  {
    tier: 0,
    id: 'bote_inicial',
    name: 'Caravela Pequena',
    hullTier: 1,
    price: 0,
    maxCrew: 5,
    stations: [],
    description: 'Embarcação compacta para até 5 piratas ativos na linha de combate.'
  },
  {
    tier: 1,
    id: 'escuna_mares',
    name: 'Escuna dos Mares',
    hullTier: 2,
    price: 420,
    maxCrew: 7,
    stations: ['kitchen', 'crow_nest'],
    description: 'Amplia para 7 piratas e abre Cozinha e Canhões para reservas.'
  },
  {
    tier: 2,
    id: 'brigantim_grand_line',
    name: 'Brigantim da Grand Line',
    hullTier: 3,
    price: 900,
    maxCrew: 9,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm'],
    description: 'Casco reforçado para 9 piratas, Enfermaria e Sala do Leme.'
  },
  {
    tier: 3,
    id: 'galeao_real',
    name: 'Galeão Real',
    hullTier: 4,
    price: 1650,
    maxCrew: 11,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck'],
    description: 'Navio imponente para 11 piratas e Convés de Treino.'
  },
  {
    tier: 4,
    id: 'couracado_lendario',
    name: 'Couraçado Lendário',
    hullTier: 5,
    price: 2700,
    maxCrew: 14,
    stations: ['kitchen', 'crow_nest', 'infirmary', 'helm', 'dojo_deck', 'armory'],
    description: 'Nau capitânia suprema com 14 vagas e todas as 6 cabines ativas.'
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
