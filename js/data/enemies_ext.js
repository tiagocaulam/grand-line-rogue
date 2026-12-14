// Inimigos das ilhas 6+ (Loguetown -> Alabasta).
// Formato compacto: stats/growth/recompensas sao derivados da ilha e do tier
// seguindo a mesma curva das ilhas 1-5.

const TIER_MULT = {
  common: { hp: 1, atk: 1, def: 1, spd: 1, wil: 1, rew: 1 },
  elite: { hp: 1.76, atk: 1.20, def: 1.18, spd: 1.09, wil: 1.14, rew: 2.2 },
  boss: { hp: 4.35, atk: 1.92, def: 1.68, spd: 1.26, wil: 1.50, rew: 5.5 }
};

const TYPE_MOD = {
  STR: { hp: 1.08, atk: 1.0, def: 1.08, spd: 0.92, wil: 1.0 },
  DEX: { hp: 0.97, atk: 1.05, def: 0.97, spd: 1.05, wil: 1.0 },
  QCK: { hp: 0.95, atk: 1.0, def: 0.95, spd: 1.15, wil: 1.0 },
  PSY: { hp: 0.92, atk: 1.08, def: 0.92, spd: 1.05, wil: 1.08 },
  INT: { hp: 1.0, atk: 1.02, def: 1.0, spd: 1.0, wil: 1.1 }
};

function e(id, name, shortName, optcId, type, island, tier, basic, special, quote, bounty, extra = {}) {
  const tm = TIER_MULT[tier];
  const ty = TYPE_MOD[type];
  const base = {
    hp: 56 + 13.4 * island,
    atk: 12.1 + 2.26 * island,
    def: 8.5 + 1.80 * island,
    spd: 11.5 + 1.35 * island,
    wil: 9.5 + 1.40 * island
  };
  const baseStats = {};
  const growth = {};
  for (const k of Object.keys(base)) {
    baseStats[k] = Math.round(base[k] * tm[k] * ty[k]);
    growth[k] = Math.round(baseStats[k] * (k === 'hp' ? 0.098 : 0.135) * 10) / 10;
  }
  const [sName, sKind, sPower, sTarget, sStatus, sChance] = special;
  const specialMove = { name: sName, dmgKind: sKind, power: sPower, target: sTarget || 'single' };
  if (sStatus) specialMove.statusEffect = sStatus;
  if (sChance) specialMove.statusChance = sChance;
  return {
    id,
    name,
    shortName,
    optcId,
    type,
    island,
    tier,
    isGeneric: tier === 'common',
    isElite: tier === 'elite',
    isBoss: tier === 'boss',
    baseStats,
    growth,
    basicMove: { name: basic[0], dmgKind: basic[1], power: basic[2] || 1.05 },
    specialMove,
    rewardBerries: Math.round((18 + 16 * island) * tm.rew),
    rewardXp: Math.round((14 + 13 * island) * tm.rew),
    rewardBounty: bounty || Math.round(50000 * island * tm.rew),
    quote,
    ...extra
  };
}

const LIST = [
  // Ilha 6: Loguetown
  e('navy_knuckle', 'Marinheiro Lutador de Loguetown', 'Lutador Naval', 184, 'STR', 6, 'common', ['Soco Disciplinado', 'impact'], ['Carga da Patrulha', 'impact', 1.52, 'single', 'stun', 0.25], 'Em nome da Justiça, parem!'),
  e('navy_saber', 'Marinheiro Espadachim de Loguetown', 'Sabre Naval', 185, 'DEX', 6, 'common', ['Corte Regulamentar', 'slash'], ['Investida de Sabre', 'slash', 1.58, 'single', 'bleed'], 'Piratas não passam de Loguetown!'),
  e('navy_halberd', 'Marinheiro Alabardeiro de Loguetown', 'Alabarda Naval', 186, 'QCK', 6, 'common', ['Golpe de Alabarda', 'slash'], ['Cerco da Praça', 'slash', 1.46, 'all'], 'Cerquem o cadafalso!'),
  e('navy_pistol', 'Marinheiro Atirador de Loguetown', 'Atirador Naval', 187, 'PSY', 6, 'common', ['Tiro de Rifle', 'pierce'], ['Fuzilamento em Linha', 'pierce', 1.46, 'all'], 'Fogo à vontade!'),
  e('navy_cannon', 'Artilheiro Naval de Loguetown', 'Canhão Naval', 188, 'INT', 6, 'common', ['Bala de Canhão', 'explosive'], ['Bombardeio do Porto', 'explosive', 1.42, 'all', 'burn', 0.3], 'Afundem o navio deles!'),
  e('tashigi_enemy', 'Tashigi, Sargento-Mor', 'Tashigi', 68, 'DEX', 6, 'elite', ['Shigure: Corte Preciso', 'slash'], ['Caça às Meitō', 'slash', 1.82, 'single', 'bleed', 0.45], 'Uma espada como essa não pertence a um pirata!', 0, { baseStats: { hp: 255, atk: 34, def: 21, spd: 23, wil: 21 } }),
  e('smoker_enemy', 'Smoker, o Caçador Branco', 'Smoker', 70, 'INT', 6, 'boss', ['White Blow', 'impact', 1.18], ['White Launcher', 'impact', 1.78, 'all', 'slow', 0.5], 'Você não sai de Loguetown, Chapéu de Palha!', 30000000, { nativeFruitId: 'moku_moku', baseStats: { hp: 510, atk: 46, def: 30, spd: 26, wil: 26 } }),

  // Ilha 7: Whisky Peak
  e('bw_millions_knuckle', 'Caçador de Recompensas Millions', 'Millions Lutador', 237, 'STR', 7, 'common', ['Soco de Boas-Vindas', 'impact'], ['Emboscada Noturna', 'impact', 1.52, 'single', 'stun', 0.25], 'Bem-vindos à Montanha do Uísque!'),
  e('bw_millions_saber', 'Espadachim Millions', 'Millions Sabre', 238, 'DEX', 7, 'common', ['Corte Traiçoeiro', 'slash'], ['Corte da Festa', 'slash', 1.58, 'single', 'bleed'], 'A festa acabou, piratas!'),
  e('bw_millions_polearm', 'Lanceiro Millions', 'Millions Lança', 239, 'QCK', 7, 'common', ['Estocada Rápida', 'pierce'], ['Roda de Lanças', 'slash', 1.46, 'all'], 'Suas recompensas são nossas!'),
  e('bw_millions_pistol', 'Atirador Millions', 'Millions Atirador', 240, 'PSY', 7, 'common', ['Tiro do Telhado', 'pierce'], ['Fuzilaria dos Cactos', 'pierce', 1.46, 'all'], 'Mirem nos que estão dormindo!'),
  e('mr9', 'Mr. 9', 'Mr. 9', 212, 'QCK', 7, 'elite', ['Bastão Quente', 'impact'], ['Taco de Beisebol Ardente', 'fire', 1.62, 'single', 'burn', 0.4], 'Sou o agente mais quente da Baroque Works!'),
  e('miss_monday', 'Miss Monday', 'Miss Monday', 236, 'STR', 7, 'elite', ['Soco-Inglês', 'impact'], ['Punho Super-Humano', 'impact', 1.7, 'single', 'stun', 0.35], 'Eu esmago barris com uma mão!'),
  e('mr8', 'Mr. 8 (Igaram)', 'Mr. 8', 234, 'INT', 7, 'elite', ['Saxofone Igarappa', 'pierce'], ['Igarappapa', 'pierce', 1.5, 'all'], 'Ma~ma~ma~ Desculpem, mas devem cair aqui!'),
  e('miss_valentine', 'Miss Valentine', 'Miss Valentine', 202, 'PSY', 7, 'elite', ['Guarda-Chuva Planador', 'impact'], ['Guilhotina de 10.000 Quilos', 'impact', 1.72, 'single', 'stun', 0.35], 'Kyahahaha! Leve como uma pluma, pesada como uma montanha!', 0, { nativeFruitId: 'kilo_kilo' }),
  e('mr5', 'Mr. 5, o Homem-Bomba', 'Mr. 5', 200, 'INT', 7, 'boss', ['Nose Fancy Cannon', 'explosive', 1.1], ['Breeze Breath Bomb', 'explosive', 1.64, 'all', 'burn', 0.5], 'Meu corpo inteiro é uma bomba.', 10000000, { nativeFruitId: 'bomu_bomu' }),

  // Ilha 8: Little Garden
  e('bw_billions_knuckle', 'Agente Billions Lutador', 'Billions Lutador', 242, 'STR', 8, 'common', ['Soco Pré-Histórico', 'impact'], ['Ataque na Selva', 'impact', 1.52, 'single', 'stun', 0.25], 'Ninguém sai vivo desta ilha pré-histórica!'),
  e('bw_billions_saber', 'Agente Billions Espadachim', 'Billions Sabre', 243, 'DEX', 8, 'common', ['Corte da Mata', 'slash'], ['Corte Jurássico', 'slash', 1.58, 'single', 'bleed'], 'Os gigantes não vão salvar vocês!'),
  e('bw_billions_halberd', 'Agente Billions Alabardeiro', 'Billions Alabarda', 244, 'QCK', 8, 'common', ['Varredura de Haste', 'slash'], ['Ceifa do Vulcão', 'slash', 1.46, 'all'], 'O vulcão marca o fim de vocês!'),
  e('bw_billions_pistol', 'Agente Billions Atirador', 'Billions Atirador', 245, 'PSY', 8, 'common', ['Tiro na Neblina', 'pierce'], ['Rajada das Samambaias', 'pierce', 1.46, 'all'], 'Daqui de cima vejo todos vocês!'),
  e('miss_goldenweek', 'Miss Goldenweek', 'Goldenweek', 206, 'PSY', 8, 'elite', ['Pincelada Colorida', 'impact'], ['Colors Trap: Verde Calmante', 'impact', 1.4, 'all', 'sleep', 0.4], 'Hora do chá... e da armadilha de cores.'),
  e('dorry_enemy', 'Dorry, o Ogro Azul (Enfurecido)', 'Dorry', 291, 'STR', 8, 'elite', ['Machado Gigante', 'slash'], ['Golpe do Guerreiro Elbaf', 'slash', 1.68, 'all', 'bleed', 0.35], 'Gegyagyagya! Esta luta de cem anos é sagrada!', 0, { battleScale: 1.48 }),
  e('mr3', 'Mr. 3, o Homem-Cera', 'Mr. 3', 203, 'INT', 8, 'boss', ['Candle Lock', 'impact', 1.15], ['Candle Champion', 'impact', 1.78, 'all', 'slow', 0.55], 'Hahaha! Meu bolo de cera vai transformar vocês em estátuas!', 24000000, { nativeFruitId: 'doru_doru' }),

  // Ilha 9: Ilha de Drum
  e('drum_soldier_saber', 'Soldado Espadachim de Wapol', 'Soldado Sabre', 180, 'DEX', 9, 'common', ['Corte na Neve', 'slash'], ['Avalanche de Lâminas', 'slash', 1.58, 'single', 'bleed'], 'O Rei Wapol voltou para retomar o trono!'),
  e('drum_soldier_halberd', 'Soldado Alabardeiro de Wapol', 'Soldado Alabarda', 181, 'QCK', 9, 'common', ['Estocada Gelada', 'pierce'], ['Nevasca de Hastes', 'slash', 1.46, 'all', 'slow', 0.25], 'Ninguém sobe a Montanha de Drum!'),
  e('drum_soldier_pistol', 'Soldado Atirador de Wapol', 'Soldado Atirador', 182, 'PSY', 9, 'common', ['Tiro Congelante', 'pierce'], ['Disparos no Nevoeiro', 'pierce', 1.46, 'all'], 'Fogo nos invasores!'),
  e('drum_soldier_cannon', 'Artilheiro de Wapol', 'Artilheiro Drum', 183, 'STR', 9, 'common', ['Disparo de Canhão', 'explosive'], ['Bombardeio do Castelo', 'explosive', 1.42, 'all', 'burn', 0.3], 'Explodam a cerejeira do Dr. Hiluluk!'),
  e('chess', 'Chess, o Arqueiro Real', 'Chess', 330, 'PSY', 9, 'elite', ['Flecha Real', 'pierce'], ['Chuva de Flechas de Drum', 'pierce', 1.52, 'all'], 'O Rei Wapol ordena: morram!'),
  e('kuromarimo', 'Kuromarimo, Bola de Pelo Negra', 'Kuromarimo', 331, 'STR', 9, 'elite', ['Afro Ardente', 'fire'], ['Bola de Fogo Kuromarimo', 'fire', 1.66, 'single', 'burn', 0.45], 'Minhas bolas de pelo vão incendiar vocês!'),
  e('chessmarimo', 'Chessmarimo', 'Chessmarimo', 332, 'STR', 9, 'elite', ['Golpe Gêmeo', 'impact'], ['Fusão Baku Baku', 'impact', 1.72, 'single', 'stun', 0.35], 'Dois em um! Ninguém pode nos parar!'),
  e('wapol', 'Wapol, o Rei de Lata', 'Wapol', 326, 'INT', 9, 'boss', ['Mordida Baku Baku', 'impact', 1.16], ['Wapol House: Canhão Real', 'explosive', 1.82, 'all', 'burn', 0.5], 'Mamamamá! Vou devorar até o castelo de vocês!', 15000000, { battleScale: 1.26, areaMove: { name: 'Rajada de Canhões Baku', dmgKind: 'explosive', power: 0.80, target: 'all', statusEffect: 'burn', statusChance: 0.35 } }),

  // Ilha 10: Alabasta
  e('bw_knuckle_alabasta', 'Agente Billions de Alabasta', 'Billions Alabasta', 242, 'STR', 10, 'common', ['Soco no Deserto', 'impact'], ['Tempestade de Socos', 'impact', 1.52, 'single', 'stun', 0.25], 'A Utopia de Mr. 0 começa hoje!'),
  e('bw_saber_alabasta', 'Espadachim Millions de Alabasta', 'Millions Alabasta', 238, 'DEX', 10, 'common', ['Corte de Areia', 'slash'], ['Corte da Rebelião', 'slash', 1.58, 'single', 'bleed'], 'Alubarna vai cair!'),
  e('bw_bazooka', 'Bazuqueiro da Baroque Works', 'Bazuqueiro BW', 246, 'INT', 10, 'common', ['Disparo de Bazuca', 'explosive'], ['Bombardeio de Alubarna', 'explosive', 1.44, 'all', 'burn', 0.3], 'Explodam a praça do palácio!'),
  e('bw_pistol_alabasta', 'Atirador da Baroque Works', 'Atirador BW', 245, 'PSY', 10, 'common', ['Tiro nas Dunas', 'pierce'], ['Fuzilaria do Deserto', 'pierce', 1.46, 'all'], 'Ninguém atravessa o deserto vivo!'),
  e('bw_polearm', 'Lanceiro da Baroque Works', 'Lanceiro BW', 239, 'QCK', 10, 'common', ['Estocada de Lança', 'pierce'], ['Redemoinho de Lanças', 'slash', 1.46, 'all'], 'Pelo Chefe!'),
  e('mr2', 'Mr. 2 Bon Clay', 'Bon Clay', 208, 'QCK', 10, 'elite', ['Swan Kick', 'impact'], ['Mane Mane Montage', 'impact', 1.7, 'single', 'stun', 0.35], 'Okama Kenpo! A amizade e a luta andam juntas!'),
  e('miss_all_sunday', 'Miss All Sunday', 'Miss All Sunday', 209, 'INT', 10, 'elite', ['Mãos Floridas', 'impact'], ['Clutch', 'impact', 1.58, 'all', 'stun', 0.3], 'Que tolice... vocês não sabem contra quem lutam.', 79000000, { nativeFruitId: 'hana_hana' }),
  e('crocodile', 'Sir Crocodile, Mr. 0', 'Crocodile', 383, 'INT', 10, 'boss', ['Sables', 'slash', 1.18], ['Desert Spada: Ground Death', 'slash', 1.90, 'all', 'bleed', 0.55], 'Este país será a minha Utopia. Sonhos são para os fracos.', 81000000, { battleScale: 1.28, areaMove: { name: 'Tempestade Sables', dmgKind: 'slash', power: 0.86, target: 'all', statusEffect: 'slow', statusChance: 0.40 } })
];

export const RAW_ENEMY_POOL_EXT = Object.fromEntries(LIST.map((x) => [x.id, x]));
