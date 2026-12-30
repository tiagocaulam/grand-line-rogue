// Catálogo de Esquadrões de Capangas (Grande Frota Aliada)
// Desbloqueados a partir do navio Galeão Real (Tier 5) até Grande Frota do Rei (Tier 8).

export const FLEET_TEMPLATES = {
  fleet_brawler: {
    id: 'fleet_brawler',
    name: 'Brigões da Frota',
    shortName: 'Brigões',
    role: 'Lutador',
    type: 'STR',
    spriteId: 'marine_fist',
    cost: 1100,
    baseStats: { hp: 135, atk: 16, def: 11, spd: 12, wil: 10 },
    growth: { hp: 13, atk: 2.3, def: 1.5, spd: 1.1, wil: 1.0 },
    basicMove: { name: 'Investida da Frota', dmgKind: 'impact', power: 1.05, target: 'single' },
    specialMove: { name: 'Quebra-Guarda em Grupo', dmgKind: 'impact', power: 1.65, target: 'single' },
    description: 'Linha de frente resistente que protege o bando e causa impacto pesado.'
  },
  fleet_swordsman: {
    id: 'fleet_swordsman',
    name: 'Espadachins da Frota',
    shortName: 'Espadachins',
    role: 'Espadachim',
    type: 'STR',
    spriteId: 'marine_sword',
    cost: 1200,
    baseStats: { hp: 115, atk: 19, def: 9, spd: 14, wil: 11 },
    growth: { hp: 11, atk: 2.6, def: 1.2, spd: 1.3, wil: 1.1 },
    basicMove: { name: 'Corte Sincronizado', dmgKind: 'slash', power: 1.08, target: 'single', statusEffect: 'bleed', statusChance: 0.35 },
    specialMove: { name: 'Rajada de Lâminas', dmgKind: 'slash', power: 1.78, target: 'single', statusEffect: 'bleed', statusChance: 0.55 },
    description: 'Alta ofensiva cortante com sangramento contínuo.'
  },
  fleet_gunner: {
    id: 'fleet_gunner',
    name: 'Atiradores de Elite',
    shortName: 'Atiradores',
    role: 'Atirador',
    type: 'DEX',
    spriteId: 'marine_gun',
    cost: 1200,
    baseStats: { hp: 102, atk: 18, def: 8, spd: 16, wil: 12 },
    growth: { hp: 10, atk: 2.5, def: 1.0, spd: 1.5, wil: 1.2 },
    basicMove: { name: 'Rajada de Mosquete', dmgKind: 'shot', power: 1.06, target: 'single', ranged: true },
    specialMove: { name: 'Salva de Precisão', dmgKind: 'shot', power: 1.75, target: 'single', ranged: true },
    description: 'Ataques rápidos à distância com alta taxa crítica.'
  },
  fleet_cannoneer: {
    id: 'fleet_cannoneer',
    name: 'Canhoneiros Pesados',
    shortName: 'Canhoneiros',
    role: 'Atirador',
    type: 'DEX',
    spriteId: 'navy_cannon',
    cost: 1350,
    baseStats: { hp: 120, atk: 19, def: 10, spd: 11, wil: 13 },
    growth: { hp: 12, atk: 2.55, def: 1.3, spd: 1.0, wil: 1.3 },
    basicMove: { name: 'Bala de Canhão', dmgKind: 'explosive', power: 1.12, target: 'single', ranged: true, statusEffect: 'burn', statusChance: 0.30 },
    specialMove: { name: 'Bombardeio da Frota', dmgKind: 'explosive', power: 1.85, target: 'all', ranged: true, statusEffect: 'burn', statusChance: 0.45 },
    description: 'Artilharia pesada com dano explosivo e queimadura.'
  },
  fleet_medic: {
    id: 'fleet_medic',
    name: 'Médicos de Campanha',
    shortName: 'Médicos',
    role: 'Médico',
    type: 'INT',
    spriteId: 'pirate_medic',
    cost: 1400,
    baseStats: { hp: 112, atk: 13, def: 9, spd: 14, wil: 17 },
    growth: { hp: 11, atk: 1.8, def: 1.2, spd: 1.3, wil: 2.0 },
    basicMove: { name: 'Disparo Medicinal', dmgKind: 'impact', power: 0.92, target: 'single', ranged: true },
    specialMove: { name: 'Suporte de Campanha', dmgKind: 'heal', power: 1.45, target: 'ally_all', isHeal: true },
    description: 'Mantém o bando vivo na Raid contra o Imu com cura em área.'
  }
};

export const FLEET_TEMPLATE_LIST = Object.values(FLEET_TEMPLATES);
export const MAX_FLEET_RANK = 4;
