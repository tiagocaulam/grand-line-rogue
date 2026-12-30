// Catálogo de Bênçãos Roguelike (Meta-Progressão permanente entre runs ao perder para Imu)

export const ROGUE_BUFFS = [
  {
    id: 'rogue_sword_dmg',
    name: 'Lâmina do Rei',
    icon: '⚔️',
    category: 'Classe',
    description: '+40% de ATQ para todos os Espadachins em futuras runs.',
    effect: { roleDmg: { Espadachim: 0.40 } }
  },
  {
    id: 'rogue_fighter_might',
    name: 'Punho Inquebrável',
    icon: '🥊',
    category: 'Classe',
    description: '+40% de ATQ e +25% de HP para todos os Lutadores.',
    effect: { roleDmg: { Lutador: 0.40 }, roleHp: { Lutador: 0.25 } }
  },
  {
    id: 'rogue_shooter_eye',
    name: 'Mira Lendária',
    icon: '🎯',
    category: 'Classe',
    description: '+40% de ATQ e +10% de Crítico para Atiradores.',
    effect: { roleDmg: { Atirador: 0.40 }, roleCrit: { Atirador: 0.10 } }
  },
  {
    id: 'rogue_captain_aura',
    name: 'Vontade dos D.',
    icon: '👑',
    category: 'Classe',
    description: '+45% de ATQ e +25% de HP para Capitães.',
    effect: { roleDmg: { Capitão: 0.45 }, roleHp: { Capitão: 0.25 } }
  },
  {
    id: 'rogue_medic_grace',
    name: 'Juramento de Sakura',
    icon: '🩺',
    category: 'Classe',
    description: '+45% de Cura e +25% de HP para Médicos.',
    effect: { roleHeal: { Médico: 0.45 }, roleHp: { Médico: 0.25 } }
  },
  {
    id: 'rogue_nav_storm',
    name: 'Clima Supremo',
    icon: '🌩️',
    category: 'Classe',
    description: '+40% de ATQ e +20% de Velocidade para Navegadores.',
    effect: { roleDmg: { Navegador: 0.40 }, roleSpd: { Navegador: 0.20 } }
  },
  {
    id: 'rogue_3cap_gold',
    name: 'Aliança dos Capitães',
    icon: '🏴‍☠️',
    category: 'Sinergia',
    description: '+75% Berries se tiver 2+ Capitães no bando (ou +130% com 3+ Capitães).',
    effect: { captainGold2: 0.75, captainGold3: 1.30 }
  },
  {
    id: 'rogue_3sword_bleed',
    name: 'Tempestade de Cortes',
    icon: '🩸',
    category: 'Sinergia',
    description: '+25% Crítico e +30% ATQ extra se tiver 3+ Espadachins no bando.',
    effect: { threeSwordsAtk: 0.30, threeSwordsCrit: 0.25 }
  },
  {
    id: 'rogue_gold_rush',
    name: 'Tesouro de Roger',
    icon: '🪙',
    category: 'Economia',
    description: '+45% de Berries ganhos em todas as batalhas.',
    effect: { berryBonusPct: 0.45 }
  },
  {
    id: 'rogue_xp_surge',
    name: 'Treino de Rayleigh',
    icon: '📜',
    category: 'Economia',
    description: '+45% de XP ganho em todas as batalhas.',
    effect: { xpBonusPct: 0.45 }
  },
  {
    id: 'rogue_horde_power',
    name: 'Chamado da Grande Frota',
    icon: '⚓',
    category: 'Frota',
    description: '+65% de dano para sua Horda de Capangas/Marinheiros contra Imu.',
    effect: { hordeDmgPct: 0.65 }
  },
  {
    id: 'rogue_horde_discount',
    name: 'Pacto dos Estaleiros',
    icon: '🛠️',
    category: 'Frota',
    description: '-20% no custo de contratar/reforçar Frota e Hordas (máx. -60%).',
    effect: { hordeDiscountPct: 0.20 }
  },
  {
    id: 'rogue_fruit_mastery',
    name: 'Despertar da Akuma',
    icon: '🍇',
    category: 'Combate',
    description: '+45% de poder nas habilidades de Akuma no Mi e especiais.',
    effect: { skillPowerPct: 0.45 }
  },
  {
    id: 'rogue_imu_slayer',
    name: 'Flagelo do Trono Vazio',
    icon: '⚡',
    category: 'Raid',
    description: '+55% de dano total causado especificamente contra Imu.',
    effect: { imuDmgPct: 0.55 }
  }
];

export const ROGUE_BUFF_BY_ID = Object.fromEntries(ROGUE_BUFFS.map((b) => [b.id, b]));
