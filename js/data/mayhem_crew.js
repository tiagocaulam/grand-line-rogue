function mChar(
  id, name, shortName, optcId, type, role, className, rarity,
  stats, growth, boardPassive, basicMove, moves, extra = {}
) {
  return {
    id,
    name,
    shortName,
    optcId,
    type,
    role,
    className,
    rarity,
    minIsland: 1,
    mayhemOnly: true,
    recruitCost: 0,
    baseStats: { hp: stats[0], atk: stats[1], def: stats[2], spd: stats[3], wil: stats[4] },
    growth: { hp: growth[0], atk: growth[1], def: growth[2], spd: growth[3], wil: growth[4] },
    boardPassive,
    basicMove,
    moveTree: moves.map(([mName, mKind, mPower, mTarget, mStatus, mChance, mDesc], tier) => {
      const mv = {
        tier,
        name: mName,
        dmgKind: mKind,
        power: mPower,
        target: mTarget || 'single',
        description: mDesc || `${mName}: técnica canônica de ${shortName}.`
      };
      if (mStatus) mv.statusEffect = mStatus;
      if (mChance) mv.statusChance = mChance;
      return mv;
    }),
    ...extra
  };
}

export const RAW_MAYHEM_CREW = {
  // === RARAS & EPICAS ===
  nico_robin: mChar(
    'nico_robin', 'Nico Robin', 'Robin', 210, 'INT', 'Navegador', 'Arqueóloga', 'Épica',
    [60, 15, 11, 14, 17], [8.5, 2.8, 1.9, 2.0, 2.5],
    '+8% VEL, +6% esquiva e +15% Berries (Navegador).',
    { name: 'Cinco Fleur', dmgKind: 'impact', power: 1.0 },
    [
      ['Tres Fleur', 'impact', 1.48, 'single', 'slow', 0.30],
      ['Ocho Fleur: Clutch', 'impact', 1.76, 'single', 'stun', 0.38],
      ['Veinte Fleur: Calendula', 'impact', 1.56, 'all', 'slow', 0.35],
      ['Cien Fleur: Delphinium', 'impact', 2.05, 'single', 'stun', 0.45],
      ['Mil Fleur: Gigantesco Mano', 'impact', 1.88, 'all', 'stun', 0.55]
    ],
    { isStrawHat: true, nativeFruitId: 'hana_hana', quote: 'Eu quero viver! Levem-me para o mar com vocês!' }
  ),
  franky: mChar(
    'franky', 'Cutty Flam (Franky)', 'Franky', 337, 'PSY', 'Lutador', 'Carpinteiro Ciborgue', 'Épica',
    [72, 17, 15, 11, 14], [10.4, 3.1, 2.5, 1.5, 2.0],
    'Ciborgue blindado: reforça defesa e impacto físico dos aliados.',
    { name: 'Strong Right', dmgKind: 'impact', power: 1.04 },
    [
      ['Fresh Fire', 'fire', 1.46, 'all', 'burn', 0.30],
      ['Weapons Left', 'explosive', 1.76, 'single', 'burn', 0.35],
      ['Coup de Vent', 'explosive', 1.62, 'all', 'slow', 0.40],
      ['Franky Radical Beam', 'explosive', 2.18, 'single', 'burn', 0.50],
      ['General Cannon', 'explosive', 1.94, 'all', 'stun', 0.50]
    ],
    { isStrawHat: true, quote: 'SUUUUPER! Um navio lendário exige um bando imbatível!' }
  ),
  brook: mChar(
    'brook', 'Brook, o Soul King', 'Brook', 424, 'QCK', 'Espadachim', 'Músico Esqueleto', 'Épica',
    [61, 16, 11, 18, 15], [8.8, 3.0, 1.8, 2.5, 2.2],
    '+15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Nemuriuta Flanc', dmgKind: 'slash', power: 1.0 },
    [
      ['Aubade Coup Droit', 'slash', 1.52, 'single', 'bleed', 0.30],
      ['Polka Remise', 'slash', 1.80, 'single', 'bleed', 0.40],
      ['Kasuriuta: Fubuki Giri', 'ice', 1.60, 'all', 'slow', 0.40],
      ['Swallow Banderole', 'slash', 2.14, 'single', 'bleed', 0.50],
      ['Soul Solid: Cold Waltz', 'ice', 1.92, 'all', 'slow', 0.60]
    ],
    { isStrawHat: true, nativeFruitId: 'yomi_yomi', quote: 'Yohohoho! Posso ver sua calcinha?' }
  ),
  vivi: mChar(
    'vivi', 'Nefertari Vivi', 'Vivi', 73, 'PSY', 'Navegador', 'Princesa de Alabasta', 'Rara',
    [58, 13, 12, 14, 16], [8.4, 2.4, 2.0, 2.0, 2.4],
    '+18% Berries e +8% VEL para toda a tripulação.',
    { name: 'Peacock Slasher', dmgKind: 'slash', power: 0.98 },
    [
      ['Peacock Runback', 'slash', 1.46, 'single', 'bleed', 0.25],
      ['Perfume Dance', 'impact', 1.52, 'all', 'slow', 0.35],
      ['Peacock String Slasher', 'slash', 1.82, 'single', 'bleed', 0.40],
      ['Chamado de Alubarna', 'impact', 1.66, 'all', 'stun', 0.40],
      ['Juramento do Deserto', 'slash', 1.88, 'all', 'bleed', 0.50]
    ],
    { quote: 'Se nos encontrarmos de novo, vocês ainda vão me chamar de companheira?' }
  ),
  bon_clay: mChar(
    'bon_clay', 'Mr. 2 Bon Clay (Bentham)', 'Bon Clay', 208, 'PSY', 'Lutador', 'Mestre do Okama Kenpo', 'Rara',
    [66, 16, 12, 16, 14], [9.4, 3.0, 2.0, 2.2, 2.1],
    '+8% HP máximo e +15% ganho de Vontade (Lutadores).',
    { name: 'Okama Kick', dmgKind: 'impact', power: 1.02 },
    [
      ['Swan Kick', 'impact', 1.50, 'single', 'stun', 0.25],
      ['Bakuretsu Swan', 'impact', 1.80, 'single', 'stun', 0.35],
      ['Mane Mane Montage', 'impact', 1.58, 'all', 'slow', 0.35],
      ['Bombardier Arabesque', 'impact', 2.16, 'single', 'stun', 0.45],
      ['Cisne da Amizade', 'impact', 1.90, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'mane_mane', quote: 'O caminho dos Okamas brilha em amizade verdadeira!' }
  ),
  perona_ally: mChar(
    'perona_ally', 'Perona, Princesa Fantasma', 'Perona', 392, 'DEX', 'Atirador', 'Comandante Fantasma', 'Rara',
    [58, 15, 11, 15, 17], [8.3, 2.8, 1.9, 2.1, 2.4],
    'Disparo fantasma na abertura e +6% esquiva do bando.',
    { name: 'Mini Hollow', dmgKind: 'pierce', power: 0.98 },
    [
      ['Negative Hollow', 'impact', 1.46, 'single', 'slow', 0.45],
      ['Ghost Rap', 'explosive', 1.56, 'all', 'slow', 0.35],
      ['Toku Hollow', 'explosive', 1.88, 'single', 'stun', 0.40],
      ['Negative Fever', 'impact', 1.68, 'all', 'slow', 0.55],
      ['Fantasma Supremo', 'explosive', 1.92, 'all', 'stun', 0.50]
    ],
    { nativeFruitId: 'horo_horo', quote: 'Horohorohoro! Vão todos ficar negativos!' }
  ),
  arlong_ally: mChar(
    'arlong_ally', 'Arlong, a Serra', 'Arlong', 65, 'STR', 'Lutador', 'Homem-Peixe Tubarão', 'Épica',
    [72, 18, 13, 13, 13], [10.3, 3.3, 2.2, 1.8, 1.9],
    '+8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Shark on Tooth', dmgKind: 'pierce', power: 1.04 },
    [
      ['Tooth Gum', 'pierce', 1.52, 'single', 'bleed', 0.35],
      ['Water Shot', 'impact', 1.54, 'all', 'slow', 0.30],
      ['Shark on Darts', 'pierce', 1.90, 'single', 'bleed', 0.45],
      ['Kiribachi Brutal', 'slash', 2.18, 'single', 'bleed', 0.55],
      ['Fúria de Arlong Park', 'slash', 1.94, 'all', 'bleed', 0.55]
    ],
    { quote: 'Shahahaha! Ninguém supera a força dos homens-peixe!' }
  ),
  buggy_ally: mChar(
    'buggy_ally', 'Buggy, o Palhaço Estrela', 'Buggy', 39, 'INT', 'Atirador', 'Capitão Pirata', 'Rara',
    [60, 15, 11, 14, 14], [8.6, 2.8, 1.9, 2.0, 2.0],
    'Imunidade a cortes e disparo de cobertura no início do duelo.',
    { name: 'Bara Bara Punho', dmgKind: 'pierce', power: 0.98 },
    [
      ['Bara Bara Festival', 'impact', 1.48, 'single', 'slow', 0.25],
      ['Bala Buggy', 'explosive', 1.56, 'all', 'burn', 0.35],
      ['Bara Bara Ho', 'impact', 1.82, 'single', 'stun', 0.35],
      ['Muggy Ball', 'explosive', 2.10, 'single', 'burn', 0.45],
      ['Grande Show Buggy', 'explosive', 1.90, 'all', 'burn', 0.55]
    ],
    { nativeFruitId: 'bara_bara', quote: 'Espetáculo pirotécnico do Capitão Buggy!' }
  ),
  enel_ally: mChar(
    'enel_ally', 'Enel, Senhor do Trovão', 'Enel', 546, 'PSY', 'Atirador', 'Deus de Skypiea', 'Épica',
    [64, 17, 12, 17, 17], [9.2, 3.2, 2.0, 2.4, 2.4],
    'Disparo elétrico de abertura e +6% esquiva para o bando.',
    { name: 'Vari Spark', dmgKind: 'electric', power: 1.02 },
    [
      ['60 Milhões: Julgamento', 'electric', 1.54, 'single', 'stun', 0.35],
      ['Sango', 'electric', 1.58, 'all', 'stun', 0.32],
      ['Kiten (Fera Trovão)', 'electric', 1.92, 'single', 'stun', 0.45],
      ['El Thor Supremo', 'electric', 2.18, 'single', 'stun', 0.55],
      ['200M Volts: Amaru Raigo', 'electric', 1.96, 'all', 'stun', 0.60]
    ],
    { nativeFruitId: 'goro_goro', quote: 'Yahaha! O céu inteiro responde aos meus raios!' }
  ),
  lucci_ally: mChar(
    'lucci_ally', 'Rob Lucci, Leopardo da CP9', 'Rob Lucci', 633, 'STR', 'Lutador', 'Assassino Rokushiki', 'Épica',
    [70, 18, 13, 16, 15], [10.0, 3.3, 2.2, 2.2, 2.1],
    '+8% HP máximo e +15% Vontade em Lutadores.',
    { name: 'Shigan: Bachi', dmgKind: 'pierce', power: 1.04 },
    [
      ['Tempest Kick', 'slash', 1.52, 'single', 'bleed', 0.30],
      ['Shigan Madara', 'pierce', 1.84, 'single', 'bleed', 0.40],
      ['Rankyaku: Gaichou', 'slash', 1.62, 'all', 'bleed', 0.40],
      ['Rokuogan', 'impact', 2.24, 'single', 'stun', 0.50],
      ['Sai Dai Rin: Rokuogan', 'impact', 1.96, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'neko_neko_leopard', quote: 'A força absoluta não hesita.' }
  ),
  kid_ally: mChar(
    'kid_ally', 'Eustass Kid', 'Kid', 356, 'STR', 'Lutador', 'Supernova Magnético', 'Épica',
    [71, 18, 14, 13, 15], [10.2, 3.3, 2.3, 1.8, 2.1],
    'Aumenta a pressão física dos Lutadores no navio.',
    { name: 'Braço de Sucata', dmgKind: 'impact', power: 1.04 },
    [
      ['Repel', 'impact', 1.52, 'single', 'stun', 0.30],
      ['Punk Gibson', 'impact', 1.84, 'single', 'stun', 0.40],
      ['Punk Rotten', 'impact', 1.62, 'all', 'slow', 0.35],
      ['Punk Corna Dio', 'impact', 2.22, 'single', 'stun', 0.50],
      ['Damned Punk', 'explosive', 1.96, 'all', 'burn', 0.55]
    ],
    { nativeFruitId: 'jiki_jiki', quote: 'Quem rir dos nossos sonhos cai pelo caminho!' }
  ),
  bartolomeo: mChar(
    'bartolomeo', 'Bartolomeo, o Canibal', 'Bartolomeo', 1035, 'STR', 'Lutador', 'Escudo Barreira', 'Rara',
    [72, 15, 16, 12, 14], [10.5, 2.7, 2.7, 1.7, 2.0],
    'Muralha viva que protege a linha de frente com vigor.',
    { name: 'Barreira Soco', dmgKind: 'impact', power: 1.0 },
    [
      ['Bari Bari no Pistol', 'impact', 1.48, 'single', 'stun', 0.30],
      ['Barrier Crash', 'impact', 1.54, 'all', 'stun', 0.30],
      ['Bari Bari Shield Slam', 'impact', 1.84, 'single', 'stun', 0.42],
      ['Barrier Ball Nova', 'impact', 2.08, 'single', 'stun', 0.48],
      ['Homage: Holy Bari', 'impact', 1.88, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'bari_bari', quote: 'Minha barreira protege qualquer companheiro do bando!' }
  ),

  // === ULTRA RARAS ===
  ace: mChar(
    'ace', 'Portgas D. Ace, Punhos de Fogo', 'Ace', 75, 'QCK', 'Atirador', 'Comandante 2a Divisão', 'Ultra Rara',
    [68, 18, 12, 17, 17], [9.8, 3.4, 2.1, 2.3, 2.4],
    'Disparo de fogo na abertura do duelo e +6% esquiva.',
    { name: 'Hiken (Punho de Fogo)', dmgKind: 'fire', power: 1.04 },
    [
      ['Higan (Armas de Fogo)', 'fire', 1.54, 'single', 'burn', 0.45],
      ['Kagero', 'fire', 1.60, 'all', 'burn', 0.45],
      ['Cross Fire', 'fire', 1.94, 'single', 'burn', 0.60],
      ['Enkai: Hibashira', 'fire', 1.82, 'all', 'burn', 0.65],
      ['Dai Enkai: Entei', 'fire', 2.06, 'all', 'burn', 0.80]
    ],
    { nativeFruitId: 'mera_mera', quote: 'Não me arrependo de nada. Obrigado por me amarem!' }
  ),
  sabo: mChar(
    'sabo', 'Sabo, Chefe do Estado-Maior', 'Sabo', 668, 'PSY', 'Lutador', 'Exército Revolucionário', 'Ultra Rara',
    [70, 18, 13, 17, 17], [10.0, 3.3, 2.2, 2.3, 2.4],
    '+8% HP máximo e +15% Vontade em Lutadores.',
    { name: 'Ryusoken: Garra do Dragão', dmgKind: 'impact', power: 1.05 },
    [
      ['Dragon Claw', 'impact', 1.54, 'single', 'stun', 0.30],
      ['Ryuno Ibuki', 'impact', 1.62, 'all', 'stun', 0.35],
      ['Garra Flamejante Hiken', 'fire', 1.96, 'single', 'burn', 0.50],
      ['Moeru Ryusoken', 'fire', 2.26, 'single', 'burn', 0.60],
      ['Hiken: Chamas Revolucionárias', 'fire', 2.04, 'all', 'burn', 0.70]
    ],
    { nativeFruitId: 'mera_mera', quote: 'Vou herdar a vontade do meu irmão!' }
  ),
  jinbe: mChar(
    'jinbe', 'Jinbe, o Cavaleiro do Mar', 'Jinbe', 410, 'QCK', 'Timoneiro', 'Timoneiro Homem-Peixe', 'Ultra Rara',
    [76, 18, 15, 13, 17], [10.8, 3.2, 2.5, 1.8, 2.3],
    'Timoneiro mestre: +8% VEL, +6% esquiva e reduz em 25% o dano ao casco (100% no Leme).',
    { name: 'Samehada Shotei', dmgKind: 'impact', power: 1.04 },
    [
      ['Karakusagawara Seiken', 'impact', 1.56, 'all', 'slow', 0.35],
      ['Yarinami (Onda Lança)', 'pierce', 1.88, 'single', 'slow', 0.40],
      ['Kaimon: Fluxo Marinho', 'impact', 1.72, 'all', 'stun', 0.35],
      ['Gosenmaigawara Seiken', 'impact', 2.28, 'single', 'stun', 0.50],
      ['Onigawara: Vagallhão', 'impact', 2.02, 'all', 'stun', 0.55]
    ],
    { isStrawHat: true, quote: 'Um timoneiro dos Chapéus de Palha não teme um mero Yonkou!' }
  ),
  law: mChar(
    'law', 'Trafalgar D. Water Law', 'Law', 308, 'DEX', 'Médico', 'Cirurgião da Morte', 'Ultra Rara',
    [66, 17, 13, 16, 18], [9.4, 3.2, 2.1, 2.2, 2.5],
    '+35% cura e remove queimadura/sangramento pós-luta (Médico).',
    { name: 'Takt: Kikoku', dmgKind: 'slash', power: 1.02 },
    [
      ['Scalpel Cirúrgico', 'slash', 1.54, 'single', 'bleed', 0.40],
      ['Amputation', 'slash', 1.60, 'all', 'bleed', 0.35],
      ['Counter Shock', 'electric', 1.94, 'single', 'stun', 0.45],
      ['Gamma Knife', 'slash', 2.28, 'single', 'bleed', 0.60],
      ['Puncture Wille', 'pierce', 2.02, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'ope_ope', quote: 'ROOM. Dentro da minha sala de cirurgia, eu dito as regras.' }
  ),
  hancock: mChar(
    'hancock', 'Boa Hancock, Imperatriz Pirata', 'Hancock', 416, 'QCK', 'Atirador', 'Shichibukai Kuja', 'Ultra Rara',
    [66, 17, 13, 17, 18], [9.4, 3.1, 2.1, 2.3, 2.5],
    'Disparo inicial encantador e +6% esquiva para o bando.',
    { name: 'Slave Arrow', dmgKind: 'pierce', power: 1.02 },
    [
      ['Pistol Kiss', 'pierce', 1.52, 'single', 'stun', 0.35],
      ['Perfume Femur', 'impact', 1.86, 'single', 'stun', 0.45],
      ['Mero Mero Mellow', 'impact', 1.62, 'all', 'stun', 0.42],
      ['Slave Arrow Storm', 'pierce', 1.84, 'all', 'slow', 0.50],
      ['Imperatriz Petrificante', 'impact', 2.02, 'all', 'stun', 0.60]
    ],
    { nativeFruitId: 'mero_mero', quote: 'Eu sou linda... logo qualquer ataque meu é perdoado!' }
  ),
  marco: mChar(
    'marco', 'Marco, a Fênix', 'Marco', 251, 'PSY', 'Médico', 'Comandante 1a Divisão', 'Ultra Rara',
    [70, 17, 14, 18, 18], [10.0, 3.1, 2.2, 2.4, 2.5],
    '+35% eficácia de cura e +10% HP do bando (Médico).',
    { name: 'Garra da Fênix', dmgKind: 'fire', power: 1.02 },
    [
      ['Chamas Azuis da Cura', 'heal', 1.40, 'two_allies'],
      ['Hoou In (Selo Fênix)', 'fire', 1.82, 'single', 'burn', 0.45],
      ['Blue Bird', 'fire', 1.64, 'all', 'burn', 0.45],
      ['Nashiji no Tsubasa', 'fire', 2.18, 'single', 'burn', 0.55],
      ['Renascimento Imortal', 'heal', 1.80, 'all_allies']
    ],
    { nativeFruitId: 'tori_tori_phoenix', quote: 'Não vamos deixar o legado do Pai morrer, yoi!' }
  ),
  crocodile_ally: mChar(
    'crocodile_ally', 'Sir Crocodile (Mr. 0)', 'Crocodile', 384, 'INT', 'Navegador', 'Ex-Shichibukai', 'Ultra Rara',
    [69, 18, 13, 15, 17], [9.8, 3.3, 2.1, 2.1, 2.4],
    '+8% VEL, +6% esquiva e +15% Berries (Estrategista).',
    { name: 'Desert Spada', dmgKind: 'slash', power: 1.04 },
    [
      ['Sables', 'slash', 1.54, 'single', 'slow', 0.40],
      ['Barjan', 'slash', 1.62, 'all', 'bleed', 0.40],
      ['Desert La Spada', 'slash', 1.94, 'single', 'bleed', 0.50],
      ['Ground Seco', 'impact', 1.80, 'all', 'slow', 0.55],
      ['Ground Death', 'slash', 2.04, 'all', 'bleed', 0.65]
    ],
    { nativeFruitId: 'suna_suna', quote: 'Um aliado temporário continua mais perigoso que qualquer inimigo.' }
  ),
  doflamingo: mChar(
    'doflamingo', 'Donquixote Doflamingo', 'Doflamingo', 418, 'DEX', 'Atirador', 'Demônio Celestial', 'Ultra Rara',
    [68, 18, 13, 17, 17], [9.8, 3.4, 2.1, 2.3, 2.4],
    'Fios de abertura e +6% esquiva do bando.',
    { name: 'Goshikito', dmgKind: 'slash', power: 1.04 },
    [
      ['Tamaito', 'pierce', 1.54, 'single', 'bleed', 0.40],
      ['Overheat', 'slash', 1.62, 'all', 'burn', 0.40],
      ['Fulbright', 'pierce', 1.94, 'single', 'bleed', 0.55],
      ['Birdcage (Gaiola)', 'slash', 1.82, 'all', 'bleed', 0.60],
      ['Sixteen Holy Bullets: God Thread', 'pierce', 2.08, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'ito_ito', quote: 'Fufufufu! Só os vencedores se tornam a Justiça!' }
  ),
  moria_ally: mChar(
    'moria_ally', 'Gecko Moria', 'Moria', 414, 'INT', 'Lutador', 'Mestre de Thriller Bark', 'Ultra Rara',
    [76, 17, 14, 12, 16], [10.8, 3.1, 2.4, 1.7, 2.2],
    'Reserva física sombria para reforçar Lutadores.',
    { name: 'Doppelman Corte', dmgKind: 'slash', power: 1.02 },
    [
      ['Brick Bat', 'impact', 1.52, 'single', 'slow', 0.35],
      ['Black Box', 'impact', 1.84, 'single', 'stun', 0.45],
      ['Tsuno-Tokage', 'pierce', 1.62, 'all', 'bleed', 0.35],
      ['Shadow Revolution', 'impact', 2.16, 'single', 'stun', 0.50],
      ['Shadows Asgard', 'impact', 1.98, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'kage_kage', quote: 'Kishishishi! Deixem os subordinados fazerem o trabalho!' }
  ),
  rayleigh: mChar(
    'rayleigh', 'Silvers Rayleigh (Rei das Trevas)', 'Rayleigh', 366, 'INT', 'Espadachim', 'Imediato de Roger', 'Ultra Rara',
    [70, 19, 14, 17, 19], [9.9, 3.5, 2.2, 2.3, 2.6],
    '+15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Corte do Rei das Trevas', dmgKind: 'slash', power: 1.06 },
    [
      ['Corte Revestido de Haki', 'slash', 1.56, 'single', 'bleed', 0.40],
      ['Onda do Conquistador', 'impact', 1.64, 'all', 'stun', 0.45],
      ['Estocada Relâmpago', 'slash', 1.98, 'single', 'bleed', 0.50],
      ['Lâmina Suprema do Rei', 'slash', 2.30, 'single', 'stun', 0.55],
      ['Haki dos Três Tipos', 'slash', 2.06, 'all', 'stun', 0.65]
    ],
    { hasHaki: true, quote: 'O futuro pertence aos piratas da nova era.' }
  ),

  // === LENDARIAS ===
  roger: mChar(
    'roger', 'Gol D. Roger, o Rei dos Piratas', 'Gol D. Roger', 3176, 'PSY', 'Espadachim', 'Rei dos Piratas', 'Lendária',
    [78, 20, 15, 17, 20], [11.0, 3.6, 2.4, 2.4, 2.8],
    'Liderança lendária: fortalece críticos e ataque dos espadachins.',
    { name: 'Corte de Ace (Lâmina Suprema)', dmgKind: 'slash', power: 1.08 },
    [
      ['Kamusari Inicial', 'slash', 1.60, 'single', 'stun', 0.35],
      ['Choque do Rei', 'slash', 1.68, 'all', 'stun', 0.45],
      ['Divine Departure', 'slash', 2.06, 'single', 'stun', 0.55],
      ['Tempestade de Laugh Tale', 'slash', 1.88, 'all', 'bleed', 0.55],
      ['Kamusari Supremo', 'slash', 2.16, 'all', 'stun', 0.70]
    ],
    { hasHaki: true, quote: 'Meu tesouro? Se quiserem, podem pegar! Deixei tudo naquele lugar!' }
  ),
  whitebeard: mChar(
    'whitebeard', 'Barba Branca (Edward Newgate)', 'Barba Branca', 261, 'STR', 'Lutador', 'O Homem Mais Forte', 'Lendária',
    [82, 20, 15, 13, 19], [11.6, 3.6, 2.5, 1.8, 2.6],
    '+8% HP máximo e +15% Vontade para os Lutadores.',
    { name: 'Murakumogiri Sísmico', dmgKind: 'slash', power: 1.08 },
    [
      ['Fenda Aérea Gura', 'impact', 1.60, 'single', 'stun', 0.40],
      ['Tsunami de Marineford', 'impact', 1.68, 'all', 'slow', 0.45],
      ['Kaishin Devastador', 'impact', 2.06, 'single', 'stun', 0.55],
      ['Terremoto dos Mares', 'impact', 1.90, 'all', 'stun', 0.55],
      ['O One Piece É Real!', 'impact', 2.16, 'all', 'stun', 0.70]
    ],
    { nativeFruitId: 'gura_gura', hasHaki: true, quote: 'O One Piece... EXISTE!' }
  ),
  garp: mChar(
    'garp', 'Monkey D. Garp (O Punho)', 'Garp', 305, 'PSY', 'Lutador', 'Herói da Marinha', 'Lendária',
    [78, 20, 15, 16, 18], [11.0, 3.6, 2.4, 2.2, 2.5],
    'Punhos de Haki puro que impulsionam Lutadores.',
    { name: 'Punho do Amor', dmgKind: 'impact', power: 1.08 },
    [
      ['Meteor Fist', 'impact', 1.58, 'single', 'stun', 0.40],
      ['Chuva de Balas de Canhão', 'explosive', 1.66, 'all', 'burn', 0.35],
      ['Blue Hole', 'impact', 2.04, 'single', 'stun', 0.55],
      ['Galaxy Divide', 'impact', 1.88, 'all', 'stun', 0.55],
      ['Galaxy Impact', 'impact', 2.14, 'all', 'stun', 0.70]
    ],
    { hasHaki: true, quote: 'Bwahahaha! Um único soco de Haki resolve qualquer tempestade!' }
  ),
  shanks: mChar(
    'shanks', 'Shanks, o Ruivo', 'Shanks', 77, 'PSY', 'Espadachim', 'Imperador do Mar', 'Lendária',
    [74, 20, 14, 18, 20], [10.4, 3.6, 2.3, 2.4, 2.8],
    '+15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Gryphon: Corte Preciso', dmgKind: 'slash', power: 1.08 },
    [
      ['Pressão do Conquistador', 'impact', 1.56, 'all', 'stun', 0.42],
      ['Corte Flamejante de Gryphon', 'slash', 1.94, 'single', 'burn', 0.45],
      ['Lâmina do Ruivo', 'slash', 2.16, 'single', 'bleed', 0.55],
      ['Haoshoku Absoluto', 'impact', 1.88, 'all', 'stun', 0.60],
      ['Kamusari do Ruivo', 'slash', 2.15, 'all', 'stun', 0.70]
    ],
    { hasHaki: true, quote: 'Vim encerrar esta guerra agora mesmo.' }
  ),
  mihawk: mChar(
    'mihawk', 'Dracule Mihawk (Olhos de Gavião)', 'Mihawk', 226, 'DEX', 'Espadachim', 'Maior Espadachim', 'Lendária',
    [72, 21, 14, 17, 18], [10.1, 3.7, 2.2, 2.3, 2.5],
    '+15% crítico e +8% ATQ em Espadachins.',
    { name: 'Yoru: Corte Negro', dmgKind: 'slash', power: 1.08 },
    [
      ['Fatiar o Oceano', 'slash', 1.60, 'single', 'bleed', 0.45],
      ['Corte Verde Gigante', 'slash', 1.66, 'all', 'bleed', 0.45],
      ['Yoru: Lâmina Negra', 'slash', 2.08, 'single', 'bleed', 0.60],
      ['Tempestade de Cortes', 'slash', 1.90, 'all', 'bleed', 0.60],
      ['O Maior Corte do Mundo', 'slash', 2.38, 'single', 'bleed', 0.75]
    ],
    { hasHaki: true, quote: 'Mostre-me a distância entre nós e esse seu sonho!' }
  ),
  aokiji_ally: mChar(
    'aokiji_ally', 'Kuzan (Aokiji)', 'Aokiji', 575, 'INT', 'Navegador', 'Ex-Almirante Gelo', 'Lendária',
    [74, 18, 15, 16, 18], [10.4, 3.3, 2.4, 2.2, 2.5],
    '+8% VEL, +6% esquiva e +15% Berries (Navegador).',
    { name: 'Ice Saber', dmgKind: 'ice', power: 1.04 },
    [
      ['Ice Time', 'ice', 1.56, 'single', 'slow', 0.55],
      ['Pheasant Beak', 'ice', 1.64, 'all', 'slow', 0.50],
      ['Ice Block: Partisan', 'ice', 1.94, 'single', 'slow', 0.60],
      ['Ice Ball', 'ice', 1.84, 'all', 'stun', 0.45],
      ['Ice Age Absoluto', 'ice', 2.06, 'all', 'slow', 0.75]
    ],
    { nativeFruitId: 'hie_hie', hasHaki: true, quote: 'Arara... Justiça Preguiçosa também sabe lutar a sério.' }
  ),
  kizaru_ally: mChar(
    'kizaru_ally', 'Borsalino (Kizaru)', 'Kizaru', 1240, 'PSY', 'Atirador', 'Almirante da Luz', 'Lendária',
    [72, 19, 14, 20, 18], [10.1, 3.4, 2.2, 2.8, 2.5],
    'Disparo na velocidade da luz e +6% esquiva do bando.',
    { name: 'Chute da Velocidade da Luz', dmgKind: 'pierce', power: 1.05 },
    [
      ['Laser de Luz', 'pierce', 1.56, 'single', 'burn', 0.35],
      ['Ama no Murakumo', 'slash', 1.92, 'single', 'bleed', 0.45],
      ['Yata no Kagami', 'pierce', 1.64, 'all', 'stun', 0.35],
      ['Explosão Solar Pika', 'explosive', 1.86, 'all', 'burn', 0.50],
      ['Yasakani no Magatama', 'pierce', 2.10, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'pika_pika', hasHaki: true, quote: 'Já levou um chute na velocidade da luz?' }
  ),
  akainu_ally: mChar(
    'akainu_ally', 'Sakazuki (Akainu)', 'Akainu', 1314, 'STR', 'Lutador', 'Almirante de Frota', 'Lendária',
    [77, 20, 15, 14, 18], [10.9, 3.6, 2.5, 1.9, 2.5],
    'Aumenta fúria ofensiva e resistência física de Lutadores.',
    { name: 'Punho de Magma', dmgKind: 'fire', power: 1.08 },
    [
      ['Dai Funka', 'fire', 1.58, 'single', 'burn', 0.55],
      ['Kazan Bakuhatsu', 'fire', 1.66, 'all', 'burn', 0.55],
      ['Meigo (Cão Infernal)', 'fire', 2.04, 'single', 'burn', 0.70],
      ['Chuva Vulcânica', 'fire', 1.88, 'all', 'burn', 0.70],
      ['Ryusei Kazan Supremo', 'fire', 2.14, 'all', 'burn', 0.85]
    ],
    { nativeFruitId: 'magu_magu', hasHaki: true, quote: 'O mal será reduzido a cinzas diante da Justiça!' }
  ),
  kaido_ally: mChar(
    'kaido_ally', 'Kaido, Rei das Feras', 'Kaido', 2386, 'STR', 'Lutador', 'Criatura Mais Forte', 'Lendária',
    [84, 20, 16, 14, 18], [11.8, 3.6, 2.6, 1.9, 2.5],
    '+8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Raimei Hakke', dmgKind: 'electric', power: 1.08 },
    [
      ['Kaifu (Lâminas de Vento)', 'slash', 1.58, 'all', 'bleed', 0.40],
      ['Bolo Breath', 'fire', 1.68, 'all', 'burn', 0.55],
      ['Kundali: Dragon Swarm', 'impact', 2.04, 'single', 'stun', 0.50],
      ['Hourai Hakke', 'impact', 1.92, 'all', 'stun', 0.60],
      ['Kaen Daiko: Dragão Flamejante', 'fire', 2.18, 'all', 'burn', 0.80]
    ],
    { nativeFruitId: 'uo_uo', hasHaki: true, battleScale: 1.44, quote: 'Worororo! Ninguém no mundo é capaz de me derrotar!' }
  ),
  yamato_ally: mChar(
    'yamato_ally', 'Yamato, Guardiã de Wano', 'Yamato', 3430, 'PSY', 'Lutador', 'Filha do Oni', 'Lendária',
    [76, 19, 15, 17, 18], [10.8, 3.5, 2.4, 2.3, 2.5],
    '+8% HP máximo e +15% Vontade em Lutadores.',
    { name: 'Narikabura Arrow', dmgKind: 'ice', power: 1.06 },
    [
      ['Hallowed Glacier Fang', 'ice', 1.56, 'single', 'slow', 0.45],
      ['Himorogi (Sopro Gélido)', 'ice', 1.64, 'all', 'slow', 0.45],
      ['Raimei Hakke: Branco', 'ice', 2.00, 'single', 'stun', 0.50],
      ['Shinsoku: Hakujaku', 'ice', 2.24, 'single', 'slow', 0.60],
      ['Mahoroba: Guardiã de Wano', 'ice', 2.06, 'all', 'stun', 0.65]
    ],
    { nativeFruitId: 'inu_inu_okuchi', hasHaki: true, quote: 'Eu sou Kouzuki Oden! E vou navegar para longe com vocês!' }
  ),

  // === WAVE 2: MEDICOS, TIMONEIROS, YONKOUS, ALMIRANTES & SHICHIBUKAIS (MUGEN/JUS) ===
  bepo: mChar(
    'bepo', 'Bepo, Navegador dos Piratas Heart', 'Bepo', 14453, 'QCK', 'Navegador', 'Urso Polar Artista Marcial', 'Rara',
    [66, 15, 13, 16, 15], [9.4, 2.8, 2.2, 2.2, 2.1],
    '+8% VEL, +6% esquiva e +25% Berries (Navegador do bando do Law).',
    { name: 'Garra Polar Kung Fu', dmgKind: 'impact', power: 1.02 },
    [
      ['Chute Giratório Heart', 'impact', 1.50, 'single', 'stun', 0.28],
      ['Rota Polar Segura', 'impact', 1.56, 'all', 'slow', 0.32],
      ['Sulong: Patada Glacial', 'ice', 1.88, 'single', 'stun', 0.42],
      ['Fúria do Urso Navegador', 'impact', 2.12, 'single', 'stun', 0.48],
      ['Rugido Sulong da Lua Cheia', 'ice', 1.94, 'all', 'slow', 0.55]
    ],
    { quote: 'Desculpa! Mas ninguém toca no Capitão Law nem no nosso navio!' }
  ),
  mansherry: mChar(
    'mansherry', 'Princesa Mansherry', 'Mansherry', 21123, 'PSY', 'Médico', 'Curandeira Tontatta', 'Épica',
    [56, 12, 11, 16, 19], [8.2, 2.1, 1.9, 2.2, 2.8],
    '+32% eficácia de curas, +10% HP máximo e remove efeitos pós-luta (Médico).',
    { name: 'Pólen de Dente-de-Leão', dmgKind: 'impact', power: 0.94 },
    [
      ['Lágrima Restauradora', 'heal', 1.06, 'two_allies'],
      ['Orvalho Tontatta', 'heal', 1.22, 'two_allies'],
      ['Chuva de Dente-de-Leão', 'heal', 1.18, 'all_allies'],
      ['Milagre das Fadas', 'heal', 1.48, 'two_allies'],
      ['Chiyupopo Supremo', 'heal', 1.38, 'all_allies']
    ],
    { nativeFruitId: 'chiyu_chiyu', quote: 'Minhas lágrimas curam qualquer ferida dos nossos companheiros!' }
  ),
  ivankov: mChar(
    'ivankov', 'Emporio Ivankov', 'Ivankov', 12141, 'INT', 'Médico', 'Rainha de Kamabakka', 'Ultra Rara',
    [68, 17, 14, 15, 18], [9.8, 3.0, 2.2, 2.1, 2.5],
    '+32% eficácia de curas, +10% HP máximo e suporte hormonal no navio (Médico).',
    { name: 'Death Wink', dmgKind: 'impact', power: 1.04 },
    [
      ['Healing Hormone', 'heal', 1.08, 'two_allies'],
      ['Hell Wink', 'impact', 1.62, 'all', 'stun', 0.35],
      ['Tension Hormone', 'heal', 1.32, 'two_allies'],
      ['Galaxy Wink', 'impact', 1.94, 'all', 'stun', 0.45],
      ['Milagre Kamabakka', 'heal', 1.50, 'all_allies']
    ],
    { nativeFruitId: 'horu_horu', hasHaki: true, quote: 'HEE-HAW! Um verdadeiro médico revolucionário salva vidas no limite!' }
  ),
  doc_q: mChar(
    'doc_q', 'Doc Q, o Deus da Morte', 'Doc Q', 12147, 'INT', 'Médico', 'Médico dos Piratas Barba Negra', 'Rara',
    [60, 14, 12, 12, 17], [8.6, 2.5, 2.0, 1.7, 2.4],
    '+32% eficácia de curas e +10% HP máximo para o bando (Médico).',
    { name: 'Maçã Explosiva', dmgKind: 'explosive', power: 0.98 },
    [
      ['Dose Sinistra', 'heal', 1.02, 'two_allies'],
      ['Foice da Pestilência', 'slash', 1.66, 'single', 'bleed', 0.45],
      ['Tônico do Destino', 'heal', 1.24, 'two_allies'],
      ['Névoa da Peste', 'dark', 1.70, 'all', 'slow', 0.55],
      ['Roleta da Sorte Mortal', 'dark', 1.92, 'all', 'stun', 0.45]
    ],
    { nativeFruitId: 'shiku_shiku', quote: 'Cof, cof... Quem tiver sorte hoje sobrevive à minha consulta.' }
  ),
  hody: mChar(
    'hody', 'Hody Jones, Novo Bando Homem-Peixe', 'Hody', 14847, 'STR', 'Timoneiro', 'Tubarão Branco', 'Rara',
    [72, 17, 13, 13, 13], [10.3, 3.1, 2.2, 1.8, 1.9],
    'Timoneiro bruto: +8% VEL, +6% esquiva e -25% dano sofrido pelo casco.',
    { name: 'Yabusame Tubarão', dmgKind: 'pierce', power: 1.02 },
    [
      ['Kirisame (Lâmina d\'Água)', 'slash', 1.54, 'single', 'bleed', 0.35],
      ['Murasame (Bando de Tubarões)', 'pierce', 1.58, 'all', 'bleed', 0.35],
      ['Uchimizu Implacável', 'pierce', 1.88, 'single', 'stun', 0.38],
      ['Energia E.S. Desenfreada', 'impact', 2.14, 'single', 'stun', 0.45],
      ['Dilúvio da Ilha dos Tritões', 'pierce', 1.90, 'all', 'bleed', 0.55]
    ],
    { quote: 'A fúria das profundezas vai afundar qualquer frota inimiga!' }
  ),
  dragon: mChar(
    'dragon', 'Monkey D. Dragon', 'Dragon', 12098, 'DEX', 'Timoneiro', 'Comandante Supremo Revolucionário', 'Lendária',
    [76, 19, 15, 19, 20], [10.6, 3.4, 2.4, 2.6, 2.8],
    'Timoneiro Lendário: +8% VEL, +6% esquiva e -25% dano ao casco do navio.',
    { name: 'Rajada dos Ventos', dmgKind: 'impact', power: 1.06 },
    [
      ['Ventania do Leste', 'impact', 1.58, 'all', 'slow', 0.45],
      ['Garra do Dragão Revolucionário', 'impact', 1.96, 'single', 'stun', 0.45],
      ['Tempestade de Loguetown', 'electric', 1.72, 'all', 'stun', 0.45],
      ['Olho do Furacão', 'impact', 2.28, 'single', 'stun', 0.60],
      ['Vontade dos Ventos Livres', 'electric', 2.08, 'all', 'stun', 0.65]
    ],
    { hasHaki: true, quote: 'O vento da mudança sopra quando o mundo ousa sonhar com a liberdade.' }
  ),
  blackbeard: mChar(
    'blackbeard', 'Marshall D. Teach (Barba Negra)', 'Barba Negra', 12635, 'INT', 'Lutador', 'Yonkou das Trevas', 'Lendária',
    [82, 20, 15, 13, 19], [11.5, 3.6, 2.5, 1.8, 2.6],
    'Yonkou: +8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Vórtice Kurouzu', dmgKind: 'dark', power: 1.08 },
    [
      ['Black Hole', 'dark', 1.60, 'all', 'slow', 0.50],
      ['Liberation Sombrio', 'dark', 1.98, 'single', 'stun', 0.45],
      ['Impacto Tremor Gura', 'impact', 1.76, 'all', 'stun', 0.48],
      ['Abismo Duplo Yami-Gura', 'dark', 2.32, 'single', 'stun', 0.60],
      ['Zehahaha: Fim do Mundo', 'dark', 2.14, 'all', 'stun', 0.65]
    ],
    { nativeFruitId: 'yami_yami', hasHaki: true, battleScale: 1.28, quote: 'Zehahaha! Os sonhos dos piratas nunca têm fim!' }
  ),
  big_mom: mChar(
    'big_mom', 'Charlotte Linlin (Big Mom)', 'Big Mom', 9001, 'STR', 'Lutador', 'Yonkou de Totto Land', 'Lendária',
    [85, 20, 16, 13, 19], [11.9, 3.6, 2.6, 1.8, 2.6],
    'Yonkou: +8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Golpe de Napoleon', dmgKind: 'slash', power: 1.08 },
    [
      ['Raio de Zeus', 'electric', 1.60, 'all', 'stun', 0.42],
      ['Chama de Prometheus', 'fire', 1.66, 'all', 'burn', 0.55],
      ['Cognac Flamejante', 'fire', 2.04, 'single', 'burn', 0.60],
      ['Maser Cannon', 'explosive', 1.92, 'all', 'burn', 0.60],
      ['Ikoku Sovereignty', 'fire', 2.18, 'all', 'burn', 0.75]
    ],
    { nativeFruitId: 'soru_soru', hasHaki: true, battleScale: 1.40, quote: 'Mamamama! Entreguem suas almas ou o banquete começa comigo!' }
  ),
  katakuri: mChar(
    'katakuri', 'Charlotte Katakuri', 'Katakuri', 9002, 'QCK', 'Lutador', 'Comandante Doce Supremo', 'Ultra Rara',
    [73, 19, 14, 18, 18], [10.3, 3.4, 2.3, 2.5, 2.5],
    '+8% HP máximo e +15% ganho de Vontade para Lutadores.',
    { name: 'Tridente Mole', dmgKind: 'pierce', power: 1.06 },
    [
      ['Yanagi Mochi', 'impact', 1.56, 'all', 'slow', 0.38],
      ['Mogura (Tridente Giratório)', 'pierce', 1.90, 'single', 'bleed', 0.48],
      ['Peerless Donuts', 'impact', 1.68, 'all', 'stun', 0.42],
      ['Diced Mochi', 'impact', 2.22, 'single', 'stun', 0.55],
      ['Zangiri Mochi Supremo', 'impact', 2.04, 'all', 'stun', 0.60]
    ],
    { nativeFruitId: 'mochi_mochi', hasHaki: true, battleScale: 1.24, quote: 'Eu já enxerguei o seu próximo movimento no futuro.' }
  ),
  sengoku: mChar(
    'sengoku', 'Sengoku, o Buda', 'Sengoku', 14629, 'PSY', 'Lutador', 'Ex-Almirante da Frota', 'Lendária',
    [78, 19, 16, 15, 19], [11.0, 3.4, 2.6, 2.0, 2.6],
    'Estrategista da Frota: reforça defesa do navio e Vontade de Lutadores.',
    { name: 'Punho da Justiça Dourada', dmgKind: 'impact', power: 1.06 },
    [
      ['Palma de Choque', 'impact', 1.56, 'single', 'stun', 0.35],
      ['Onda Daibutsu', 'impact', 1.66, 'all', 'stun', 0.42],
      ['Impacto Dourado', 'impact', 1.98, 'single', 'stun', 0.50],
      ['Juízo de Marineford', 'impact', 1.88, 'all', 'stun', 0.55],
      ['Daibutsu: Onda Suprema', 'impact', 2.12, 'all', 'stun', 0.65]
    ],
    { nativeFruitId: 'hito_hito_daibutsu', hasHaki: true, quote: 'A verdadeira justiça exige calma estratégica e força absoluta.' }
  ),
  fujitora: mChar(
    'fujitora', 'Issho (Fujitora)', 'Fujitora', 21101, 'INT', 'Espadachim', 'Almirante da Gravidade', 'Lendária',
    [75, 19, 15, 15, 20], [10.5, 3.4, 2.4, 2.1, 2.8],
    'Almirante: +15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Iaijutsu Gravitacional', dmgKind: 'slash', power: 1.06 },
    [
      ['Gravidade Esmagadora', 'impact', 1.58, 'all', 'slow', 0.50],
      ['Tigre Feroz Lateral', 'slash', 1.94, 'single', 'bleed', 0.45],
      ['Chuva de Meteoros', 'explosive', 1.72, 'all', 'stun', 0.45],
      ['Espada da Gravidade Pura', 'slash', 2.24, 'single', 'stun', 0.55],
      ['Raging Tiger: Meteoro Final', 'explosive', 2.10, 'all', 'stun', 0.62]
    ],
    { nativeFruitId: 'zushi_zushi', hasHaki: true, quote: 'Não preciso enxergar para sentir o peso da gravidade sobre o campo.' }
  ),
  oden: mChar(
    'oden', 'Kozuki Oden', 'Oden', 9003, 'STR', 'Espadachim', 'Daimyo de Kuri', 'Lendária',
    [76, 20, 14, 17, 19], [10.7, 3.7, 2.3, 2.3, 2.6],
    'Estilo Duas Espadas: +15% crítico e +8% ATQ para Espadachins.',
    { name: 'Oden Nitoryu: Corte Duplo', dmgKind: 'slash', power: 1.08 },
    [
      ['Gunmodoki', 'slash', 1.60, 'single', 'bleed', 0.45],
      ['Togen Shirataki', 'slash', 1.70, 'all', 'bleed', 0.45],
      ['Corte da Enma Flamejante', 'fire', 2.04, 'single', 'burn', 0.55],
      ['Dança de Kuri', 'slash', 1.90, 'all', 'bleed', 0.55],
      ['Paradise Totsuka', 'slash', 2.24, 'all', 'bleed', 0.70]
    ],
    { hasHaki: true, quote: 'Oden não seria Oden se não fosse fervido no limite do mundo!' }
  ),
  kuma: mChar(
    'kuma', 'Bartholomew Kuma', 'Kuma', 12379, 'PSY', 'Lutador', 'Pacifista Shichibukai', 'Ultra Rara',
    [77, 18, 16, 13, 17], [10.9, 3.2, 2.6, 1.8, 2.3],
    'Ciborgue Blindado: +8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Tsuppari Pad Ho', dmgKind: 'impact', power: 1.04 },
    [
      ['Pad Cannon', 'impact', 1.54, 'single', 'stun', 0.35],
      ['Raio Laser Pacifista', 'explosive', 1.60, 'all', 'burn', 0.35],
      ['Repulsão Sônica', 'impact', 1.90, 'single', 'stun', 0.48],
      ['Bomba de Ar Comprimido', 'impact', 1.80, 'all', 'stun', 0.48],
      ['Ursus Shock', 'impact', 2.08, 'all', 'stun', 0.62]
    ],
    { nativeFruitId: 'nikyu_nikyu', battleScale: 1.30, quote: 'Se você pudesse viajar agora... para onde iria?' }
  ),
  magellan: mChar(
    'magellan', 'Magellan, Diretor de Impel Down', 'Magellan', 12485, 'INT', 'Atirador', 'Guardião Venenoso', 'Ultra Rara',
    [71, 19, 14, 13, 18], [10.0, 3.4, 2.3, 1.8, 2.5],
    'Disparo tóxico na abertura do duelo e +6% esquiva para o bando.',
    { name: 'Venom Road', dmgKind: 'pierce', power: 1.04 },
    [
      ['Hydra', 'pierce', 1.56, 'all', 'slow', 0.45],
      ['Chloro Ball', 'explosive', 1.60, 'all', 'slow', 0.48],
      ['Venom Fang', 'pierce', 1.94, 'single', 'bleed', 0.50],
      ['Inferno Venenoso', 'impact', 1.82, 'all', 'bleed', 0.55],
      ['Venom Demon: Hell\'s Judgment', 'impact', 2.06, 'all', 'bleed', 0.68]
    ],
    { nativeFruitId: 'doku_doku', battleScale: 1.24, quote: 'Nenhum prisioneiro escapa do veneno de Impel Down.' }
  ),
  caesar: mChar(
    'caesar', 'Caesar Clown', 'Caesar', 21059, 'INT', 'Atirador', 'Cientista de Punk Hazard', 'Épica',
    [62, 16, 12, 15, 17], [8.9, 3.0, 2.0, 2.1, 2.4],
    'Disparo de gás na abertura e +6% esquiva para a tripulação.',
    { name: 'Gastanet', dmgKind: 'explosive', power: 1.00 },
    [
      ['Gas Robe', 'dark', 1.48, 'all', 'slow', 0.45],
      ['Blue Sword', 'fire', 1.82, 'single', 'burn', 0.45],
      ['Miok Gas', 'explosive', 1.62, 'all', 'burn', 0.48],
      ['Karakuni (Sem Oxigênio)', 'dark', 1.84, 'all', 'stun', 0.45],
      ['Experimento Shinokuni', 'explosive', 1.96, 'all', 'burn', 0.60]
    ],
    { nativeFruitId: 'gasu_gasu', quote: 'Shurororo! A minha ciência supera qualquer Akuma no Mi comum!' }
  ),
  cavendish: mChar(
    'cavendish', 'Cavendish, o Cavaleiro Branco', 'Cavendish', 21162, 'QCK', 'Espadachim', 'Capitão dos Piratas Belos', 'Épica',
    [63, 17, 12, 18, 16], [9.0, 3.1, 2.0, 2.6, 2.3],
    'Velocidade de Hakuba: +15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Biken: Durandal', dmgKind: 'slash', power: 1.02 },
    [
      ['Estocada Brilhante', 'slash', 1.54, 'single', 'bleed', 0.35],
      ['Corte da Rosa Azul', 'slash', 1.60, 'all', 'bleed', 0.35],
      ['Despertar de Hakuba', 'slash', 1.92, 'single', 'bleed', 0.48],
      ['Vendaval de Rommel', 'slash', 1.80, 'all', 'bleed', 0.50],
      ['Dança Sombria de Hakuba', 'slash', 1.98, 'all', 'bleed', 0.60]
    ],
    { quote: 'Admiradores de todo o mar, contemplem a lâmina de Cavendish!' }
  ),
  jozu: mChar(
    'jozu', 'Jozu, Diamante', 'Jozu', 14452, 'STR', 'Lutador', 'Comandante 3ª Divisão Barba Branca', 'Épica',
    [78, 17, 18, 12, 15], [11.2, 3.1, 2.9, 1.7, 2.1],
    'Muralha de Diamante: +8% HP máximo e +15% Vontade para Lutadores.',
    { name: 'Investida Diamante', dmgKind: 'impact', power: 1.04 },
    [
      ['Brilliant Punk', 'impact', 1.56, 'single', 'stun', 0.38],
      ['Quebra-Gelo Titânico', 'impact', 1.62, 'all', 'stun', 0.32],
      ['Escudo de Diamante', 'impact', 1.90, 'single', 'stun', 0.45],
      ['Avalanche de Marineford', 'impact', 2.20, 'single', 'stun', 0.55],
      ['Brilho Inquebrável', 'impact', 1.96, 'all', 'stun', 0.55]
    ],
    { nativeFruitId: 'kira_kira', hasHaki: true, battleScale: 1.22, quote: 'Nem o corte do maior espadachim atravessa o meu diamante!' }
  ),
  killer: mChar(
    'killer', 'Killer, o Soldado Massacre', 'Killer', 21141, 'DEX', 'Espadachim', 'Supernova dos Piratas Kid', 'Épica',
    [64, 18, 12, 18, 15], [9.2, 3.3, 2.0, 2.5, 2.2],
    '+15% crítico e +8% ATQ com 2+ espadachins.',
    { name: 'Punisher Giratório', dmgKind: 'slash', power: 1.04 },
    [
      ['Kamasou (Foice Sônica)', 'slash', 1.56, 'single', 'bleed', 0.40],
      ['Redemoinho de Lâminas', 'slash', 1.62, 'all', 'bleed', 0.42],
      ['Sonic Scythe', 'slash', 1.92, 'single', 'bleed', 0.52],
      ['Massacre Giratório', 'slash', 1.82, 'all', 'bleed', 0.55],
      ['Decapitação Sônica', 'slash', 2.04, 'all', 'bleed', 0.65]
    ],
    { quote: 'Fafafafa! Nossas lâminas giratórias não param até o fim da luta!' }
  )
};
