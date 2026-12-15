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
  const sm = extra.statMult || 1.0;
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
    baseStats[k] = Math.round(base[k] * tm[k] * ty[k] * sm);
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
  e('mr3', 'Mr. 3, o Homem-Cera', 'Mr. 3', 203, 'INT', 8, 'boss', ['Candle Lock', 'impact', 1.15], ['Candle Champion', 'impact', 1.78, 'all', 'slow', 0.55], 'Hahaha! Meu bolo de cera vai transformar vocês em estátuas!', 24000000, { nativeFruitId: 'doru_doru', statMult: 1.14 }),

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
  e('crocodile', 'Sir Crocodile, Mr. 0', 'Crocodile', 383, 'INT', 10, 'boss', ['Sables', 'slash', 1.18], ['Desert Spada: Ground Death', 'slash', 1.90, 'all', 'bleed', 0.55], 'Este país será a minha Utopia. Sonhos são para os fracos.', 81000000, { battleScale: 1.28, statMult: 1.18, areaMove: { name: 'Tempestade Sables', dmgKind: 'slash', power: 0.86, target: 'all', statusEffect: 'slow', statusChance: 0.40 } }),

  // Ilha 11: Jaya
  e('jaya_brawler', 'Pirata Brigão de Mock Town', 'Brigão Jaya', 618, 'STR', 11, 'common', ['Soco de Taberna', 'impact'], ['Quebra-Garrafas', 'impact', 1.54, 'single', 'stun', 0.25], 'Sonhos? Piratas de verdade só querem ouro!'),
  e('jaya_blade', 'Espadachim de Mock Town', 'Espadachim Jaya', 620, 'QCK', 11, 'common', ['Corte de Navalha', 'slash'], ['Corte Traiçoeiro do Porto', 'slash', 1.60, 'single', 'bleed'], 'Aqui em Jaya ninguém sobrevive sendo bonzinho!'),
  e('jaya_demolisher', 'Demolidor do Bando Bellamy', 'Demolidor Jaya', 615, 'STR', 11, 'common', ['Martelada Brutal', 'impact'], ['Esmagamento do Cais', 'slash', 1.48, 'all', 'bleed', 0.25], 'A Nova Era chegou para varrer os sonhadores!'),
  e('jaya_gunner', 'Atirador de Mock Town', 'Atirador Jaya', 617, 'PSY', 11, 'common', ['Tiro de Bacamarte', 'pierce'], ['Rajada da Sarjeta', 'pierce', 1.48, 'all'], 'Acertem o chapéu de palha!'),
  e('masira', 'Masira, o Rei do Resgate', 'Masira', 426, 'STR', 11, 'elite', ['Soco do Macaco Marinho', 'impact'], ['Sopro de Salvamento', 'impact', 1.72, 'single', 'stun', 0.35], 'Uki-ki! Ninguém toca nos tesouros do fundo do mar!', 23000000, { battleScale: 1.24 }),
  e('shoujou', 'Shoujou, o Rei do Sonar', 'Shoujou', 427, 'DEX', 11, 'elite', ['Grito Ultrassônico', 'impact'], ['Rugido Destruidor Havoc', 'impact', 1.58, 'all', 'slow', 0.35], 'Gahahaha! O meu sonar destrói até o casco do navio!', 36000000, { battleScale: 1.26 }),
  e('sarquiss', 'Sarquiss, a Grande Faca', 'Sarquiss', 432, 'QCK', 11, 'elite', ['Kukri Veloz', 'slash'], ['Golpe da Faca Gigante', 'slash', 1.78, 'single', 'bleed', 0.45], 'Parem de rir! A fama da Nova Era pertence a nós!', 38000000),
  e('bellamy', 'Bellamy, a Hiena', 'Bellamy', 431, 'DEX', 11, 'boss', ['Spring Hopper', 'impact', 1.28], ['Spring Death Knock', 'impact', 2.12, 'all', 'stun', 0.55], 'A era dos sonhos acabou! Só a força importa!', 55000000, { statMult: 1.32, areaMove: { name: 'Spring Snipe', dmgKind: 'impact', power: 0.96, target: 'all', statusEffect: 'slow', statusChance: 0.45 } }),

  // Ilha 12: Skypiea
  e('skypiea_guard_red', 'Soldado Divino Rubro', 'Guarda Rubro', 472, 'STR', 12, 'common', ['Lança Flamejante Dial', 'fire'], ['Impacto Escaldante', 'fire', 1.56, 'single', 'burn', 0.30], 'Por ordem do Deus Enel, invasores devem cair!'),
  e('skypiea_guard_blue', 'Soldado Divino Celeste', 'Guarda Celeste', 473, 'QCK', 12, 'common', ['Disparo de Vento Milky', 'pierce'], ['Rajada das Nuvens', 'pierce', 1.50, 'all'], 'Ninguém profana a Terra Sagrada de Upper Yard!'),
  e('skypiea_guard_green', 'Soldado Divino Esmeralda', 'Guarda Verde', 474, 'DEX', 12, 'common', ['Corte de Jet Dial', 'slash'], ['Dança de Lâminas Aéreas', 'slash', 1.60, 'single', 'bleed'], 'O Julgamento Celestial aguarda vocês!'),
  e('skypiea_beret', 'Boina Branca de Skypiea', 'Boina Branca', 468, 'PSY', 12, 'common', ['Bastão de Nuvem Férrea', 'impact'], ['Cerco do Altar Divino', 'impact', 1.48, 'all', 'slow', 0.25], 'Vocês são criminosos do Mar Azul! Heso!'),
  e('satori', 'Satori, Sacerdote das Esferas', 'Satori', 463, 'PSY', 12, 'elite', ['Impact Dial', 'impact'], ['Provação das Esferas Surpresa', 'explosive', 1.62, 'all', 'burn', 0.35], 'Hohoho! Adivinhem qual esfera vai explodir!'),
  e('gedatsu', 'Gedatsu, Sacerdote do Pântano', 'Gedatsu', 465, 'QCK', 12, 'elite', ['Jet Punch', 'impact'], ['Nuvem do Pântano', 'impact', 1.74, 'single', 'stun', 0.40], 'Ops, esqueci de respirar de novo! Toma o Jet Punch!'),
  e('shura', 'Shura, Sacerdote dos Fios', 'Shura', 464, 'INT', 12, 'elite', ['Lança de Calor', 'fire'], ['Provação dos Fios Ardentes', 'fire', 1.76, 'single', 'burn', 0.45], 'Vocês já caíram na teia invisível da minha provação!'),
  e('ohm', 'Ohm, Sacerdote do Ferro', 'Ohm', 541, 'STR', 12, 'elite', ['Espada de Nuvem Férrea', 'slash'], ['Eisen Whip: Provação do Ferro', 'slash', 1.68, 'all', 'bleed', 0.40], 'Os humanos lutam em vão. A sobrevivência cabe aos fortes.'),
  e('enel', 'Deus Enel (Kami Eneru)', 'Enel', 546, 'PSY', 12, 'boss', ['Vari: 30 Milhões de Volts', 'electric', 1.18], ['Raigo: El Thor', 'electric', 1.94, 'all', 'stun', 0.50], 'Yahaha! Eu sou o próprio trovão. Um deus não cai para mortais!', 100000000, { statMult: 1.18, areaMove: { name: 'Sango: Descarga Celestial', dmgKind: 'electric', power: 0.84, target: 'all', statusEffect: 'stun', statusChance: 0.30 } }),

  // Ilha 13: Water 7
  e('w7_axeman', 'Demolidor da Família Franky', 'Machado Franky', 615, 'STR', 13, 'common', ['Machado de Estaleiro', 'slash'], ['Quebra-Casco de Ferro', 'slash', 1.60, 'single', 'bleed'], 'Water 7 tem os melhores carpinteiros... e os piores rivais!'),
  e('w7_spearman', 'Lanceiro da Família Franky', 'Lança Franky', 616, 'DEX', 13, 'common', ['Arpão de Aço', 'pierce'], ['Chuva de Arpões', 'pierce', 1.50, 'all'], 'Entreguem as malas de dinheiro, piratas!'),
  e('w7_gunner', 'Atirador da Casa Franky', 'Canhão Franky', 617, 'PSY', 13, 'common', ['Disparo Pesado', 'explosive'], ['Barragem do Dique 1', 'explosive', 1.52, 'all', 'burn', 0.30], 'Ninguém sai vivo do Dique dos Navios!'),
  e('w7_brawler', 'Agente Disfarçado da Galley-La', 'Espião Galley-La', 619, 'QCK', 13, 'common', ['Chute do Cais', 'impact'], ['Tempestade do Canal', 'impact', 1.56, 'single', 'stun', 0.25], 'Desculpe, ordens confidenciais do Governo!'),
  e('zambai', 'Zambai da Família Franky', 'Zambai', 614, 'PSY', 13, 'elite', ['Bazuca Portátil', 'explosive'], ['Tiro Duplo da Família Franky', 'explosive', 1.66, 'all', 'burn', 0.35], 'Pelo Mano Franky, nós vamos derrubar vocês!'),
  e('kalifa_enemy', 'Kalifa da CP9', 'Kalifa', 318, 'QCK', 13, 'elite', ['Geppo: Chicote Espinhoso', 'slash'], ['Rankyaku: Corte da Secretária', 'slash', 1.76, 'single', 'bleed', 0.45], 'Isso é assédio! Vocês não sobreviverão ao Rokushiki.'),
  e('kaku_w7', 'Kaku, Mestre Carpinteiro da CP9', 'Kaku CP9', 324, 'DEX', 13, 'elite', ['Rankyaku Veloz', 'slash'], ['Tempestade de Katanas do Vento', 'slash', 1.70, 'all', 'bleed', 0.40], 'Lamento, carpinteiros e piratas. O projeto do navio não tem salvação.'),
  e('blueno', 'Blueno da CP9', 'Blueno', 707, 'STR', 13, 'boss', ['Tekkai: Rankyaku', 'slash', 1.28], ['Tekkai: Gou', 'impact', 2.12, 'all', 'stun', 0.55], 'Não há parede ou porta capaz de barrar a Cipher Pol 9.', 82000000, { statMult: 1.26, areaMove: { name: 'Air Door: Onda de Choque', dmgKind: 'impact', power: 0.96, target: 'all', statusEffect: 'slow', statusChance: 0.45 } }),

  // Ilha 14: Enies Lobby
  e('el_naginata', 'Cabo Naginata do QG da Marinha', 'Naginata QG', 696, 'DEX', 14, 'common', ['Corte de Naginata', 'slash'], ['Avanço Judicial', 'slash', 1.60, 'single', 'bleed'], 'Ninguém atravessa a Ilha Judicial sem pagar com a vida!'),
  e('el_rifle', 'Cabo Atirador do QG da Marinha', 'Fuzileiro QG', 697, 'QCK', 14, 'common', ['Fogo de Precisão', 'pierce'], ['Linha de Tiro dos Portões', 'pierce', 1.50, 'all'], 'Abaixo os piratas que desafiaram a bandeira mundial!'),
  e('el_saber', 'Major Espadachim do QG da Marinha', 'Major Sabre QG', 698, 'PSY', 14, 'common', ['Sabre de Aço Fino', 'slash'], ['Lâmina da Justiça Absoluta', 'slash', 1.62, 'single', 'bleed', 0.30], 'Os Portões da Justiça não se abrirão para vocês!'),
  e('el_bazooka', 'Major Bazuqueiro do QG da Marinha', 'Major Bazuca QG', 699, 'STR', 14, 'common', ['Disparo de Canhão Portátil', 'explosive'], ['Salva do Buster Call', 'explosive', 1.54, 'all', 'burn', 0.35], 'Fogo concentrado no pátio do tribunal!'),
  e('fukurou', 'Fukurou da CP9', 'Fukurou', 733, 'STR', 14, 'elite', ['Jugon', 'impact'], ['Jugon Ougi: Impacto Silencioso', 'impact', 1.78, 'single', 'stun', 0.45], 'Chapapa! Medindo seu Doriki antes de derrubá-lo!'),
  e('kumadori', 'Kumadori da CP9', 'Kumadori', 735, 'PSY', 14, 'elite', ['Bastão Shishi Finger', 'pierce'], ['Seimei Kikan: Furacão de Cabelos', 'impact', 1.66, 'all', 'slow', 0.35], 'Yoiyoi! Minha vida pelo teatro do combate da CP9!'),
  e('jabra', 'Jabra, o Lobo da CP9', 'Jabra', 731, 'QCK', 14, 'elite', ['Tekkai Kenpo: Garras do Lobo', 'slash'], ['Jushigan: Presas Perfurocortantes', 'pierce', 1.84, 'single', 'bleed', 0.45], 'Gyahaha! O Tekkai do lobo nunca falha!'),
  e('kaku_cp9', 'Kaku: Seis Poderes da CP9', 'Kaku Desperto', 631, 'DEX', 14, 'elite', ['Rankyaku: Amane Dachi', 'slash'], ['Tempestade Amanedachi', 'slash', 1.74, 'all', 'bleed', 0.45], 'Sinta o corte de vento que parte a própria Torre da Justiça!'),
  e('rob_lucci', 'Rob Lucci, O Mais Forte da CP9', 'Rob Lucci', 633, 'STR', 14, 'boss', ['Shigan: Madara', 'pierce', 1.20], ['Sai Dai Rin: Rokuogan', 'impact', 1.98, 'all', 'stun', 0.50], 'Justiça Sombria não perdoa fraqueza. Vocês não passam desta torre.', 140000000, { battleScale: 1.24, areaMove: { name: 'Rankyaku: Gaichou', dmgKind: 'slash', power: 0.86, target: 'all', statusEffect: 'bleed', statusChance: 0.40 } }),

  // Ilha 15: Thriller Bark
  e('tb_soldier_str', 'Zumbi Soldado Blindado', 'Zumbi Blindado', 817, 'STR', 15, 'common', ['Machado Enferrujado', 'slash'], ['Golpe Sem Dor', 'impact', 1.60, 'single', 'stun', 0.30], 'Uooooh! Suas sombras pertencem ao Mestre Moria!'),
  e('tb_soldier_qck', 'Zumbi Soldado Veloz', 'Zumbi Veloz', 818, 'QCK', 15, 'common', ['Garra Sombria', 'slash'], ['Emboscada do Cemitério', 'slash', 1.54, 'all', 'bleed'], 'Não adianta correr na névoa do Triângulo Florian!'),
  e('tb_soldier_dex', 'Zumbi Caçador', 'Zumbi Caçador', 819, 'DEX', 15, 'common', ['Lança Espectral', 'pierce'], ['Rajada de Ossos', 'pierce', 1.54, 'all'], 'Entrem no navio... para nunca mais sair!'),
  e('tb_general', 'General Zumbi de Moria', 'General Zumbi', 825, 'INT', 15, 'common', ['Montante Amaldiçoado', 'slash'], ['Avanço da Legião Morta', 'slash', 1.64, 'all', 'bleed', 0.35], 'A força dos antigos guerreiros ainda vive em nós!'),
  e('perona_enemy', 'Perona, a Princesa Fantasma', 'Perona', 392, 'INT', 15, 'elite', ['Negative Hollow', 'impact'], ['Toku Hollow: Explosão Fantasma', 'explosive', 1.68, 'all', 'slow', 0.50], 'Horohorohoro! Vão todos se ajoelhar sem vontade de viver!'),
  e('absalom', 'Absalom do Cemitério', 'Absalom', 405, 'STR', 15, 'elite', ['Canhão Invisível', 'explosive'], ['Mãos de Morte Sombria', 'impact', 1.82, 'single', 'stun', 0.40], 'Vocês não podem acertar o que os olhos não veem!'),
  e('ryuma', 'Ryuma, o Samurai Lendário de Wano', 'Ryuma', 425, 'PSY', 15, 'elite', ['Shusui: Gavotte Bond En Avant', 'slash'], ['Aubade Coup Droit', 'slash', 1.86, 'single', 'bleed', 0.50], 'Yohoho! Uma espada negra exige uma luta digna até a morte!'),
  e('oars', 'Oars, o Zumbi Especial Gigante', 'Oars', 893, 'STR', 15, 'elite', ['Gomu Gomu no Bazooka (Zumbi)', 'impact'], ['Gomu Gomu no Gatling Colossal', 'impact', 1.78, 'all', 'stun', 0.40], 'Vou ser o Rei dos Piratas... e destruir tudo pela frente!', 0, { battleScale: 1.48 }),
  e('gecko_moria', 'Gecko Moria, Shichibukai das Sombras', 'Gecko Moria', 816, 'INT', 15, 'boss', ['Brick Bat', 'impact', 1.20], ['Shadows Asgard', 'impact', 2.02, 'all', 'stun', 0.55], 'Kishishishi! Com mil sombras dentro de mim, ninguém pode me vencer!', 320000000, { battleScale: 1.34, areaMove: { name: 'Doppelman: Corte das Sombras', dmgKind: 'slash', power: 0.88, target: 'all', statusEffect: 'slow', statusChance: 0.40 } })
];

export const RAW_ENEMY_POOL_EXT = Object.fromEntries(LIST.map((x) => [x.id, x]));
