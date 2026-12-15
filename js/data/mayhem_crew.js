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
    'jinbe', 'Jinbe, o Cavaleiro do Mar', 'Jinbe', 410, 'QCK', 'Lutador', 'Timoneiro Homem-Peixe', 'Ultra Rara',
    [76, 18, 15, 13, 17], [10.8, 3.2, 2.5, 1.8, 2.3],
    'Mestre do Karatê Homem-Peixe que fortalece Lutadores.',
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
  )
};
