// Catalogo modular completo de customizacao pixel-art (128x128 nativo, 2x Nearest-Neighbor)
// Alinhado com assets/customizer/sheet_*.png e assets/customizer/anchors.json

export const CUSTOMIZER_CELL_SIZE = 128;

export const CUSTOMIZER_SHEETS = {
  bodies: 'assets/customizer/sheet_bodies.png',
  frontArms: 'assets/customizer/sheet_front_arms.png',
  heads: 'assets/customizer/sheet_heads.png',
  hands: 'assets/customizer/sheet_hands.png',
  eyes: 'assets/customizer/sheet_eyes.png',
  beards: 'assets/customizer/sheet_beards.png',
  hairs: 'assets/customizer/sheet_hairs.png',
  hats: 'assets/customizer/sheet_hats.png',
  accessories: 'assets/customizer/sheet_accessories.png',
  tops: 'assets/customizer/sheet_tops.png',
  bottoms: 'assets/customizer/sheet_bottoms.png',
  coats: 'assets/customizer/sheet_coats.png',
  coatsBack: 'assets/customizer/sheet_coats_back.png',
  weapons: 'assets/customizer/sheet_weapons.png'
};

// Rampas de origem (identicas as geradas por scripts/build_customizer_assets.py)
export const SOURCE_RAMPS = {
  skin:      [[255, 212, 184], [235, 168, 130], [190, 118, 84], [130, 72, 52]],
  primary:   [[255, 120, 200], [214, 63, 160],  [153, 30, 110], [92, 16, 66]],
  secondary: [[128, 242, 255], [44, 196, 222],  [24, 134, 163], [12, 75, 102]]
};

export const BODY_TYPES = [
  { id: 'slim',   index: 0, label: 'Ágil / Magro',      headOffset: [0, -15], handOffset: [2, -2],  weaponBehindMaxX: 72 },
  { id: 'medium', index: 1, label: 'Atlético / Médio',  headOffset: [0, -15], handOffset: [0, 0],   weaponBehindMaxX: 73 },
  { id: 'heavy',  index: 2, label: 'Robusto / Pesado',  headOffset: [1, -16], handOffset: [-6, 0],  weaponBehindMaxX: 74 }
];

export const SKIN_PALETTES = [
  { id: 'porcelana', label: 'Clara',       ramp: [[255, 232, 216], [242, 198, 172], [204, 146, 118], [148, 92, 72]] },
  { id: 'pessego',   label: 'Natural',     ramp: [[255, 212, 184], [235, 168, 130], [190, 118, 84],  [130, 72, 52]] },
  { id: 'dourada',   label: 'Dourada',     ramp: [[246, 198, 158], [218, 156, 112], [170, 108, 72],  [114, 66, 44]] },
  { id: 'bronzeada', label: 'Bronzeada',   ramp: [[232, 178, 136], [198, 136, 94],  [148, 92, 60],   [98, 56, 36]] },
  { id: 'morena',    label: 'Morena',      ramp: [[204, 148, 110], [168, 112, 78],  [124, 76, 50],   [80, 46, 30]] },
  { id: 'escura',    label: 'Negra Clara', ramp: [[172, 118, 86],  [136, 86, 58],   [96, 56, 38],    [62, 34, 22]] },
  { id: 'retinta',   label: 'Negra Escura',ramp: [[138, 92, 66],   [104, 64, 44],   [72, 42, 28],    [44, 24, 16]] },
  { id: 'tritao',    label: 'Místico Azul',ramp: [[176, 226, 240], [122, 182, 208], [78, 128, 156],  [46, 80, 104]] }
];

export const EYE_PALETTES = [
  { id: 'castanho', label: 'Castanho', ramp: [[154, 116, 84],  [104, 72, 48],  [66, 42, 28],   [36, 22, 14]] },
  { id: 'preto',    label: 'Ônix',     ramp: [[96, 100, 116],  [56, 58, 72],   [34, 36, 46],   [18, 20, 28]] },
  { id: 'azul',     label: 'Azul Mar', ramp: [[126, 214, 255], [46, 146, 220], [24, 88, 152],  [14, 48, 90]] },
  { id: 'verde',    label: 'Esmeralda',ramp: [[122, 232, 156], [46, 164, 92],  [26, 104, 56],  [14, 60, 32]] },
  { id: 'dourado',  label: 'Âmbar',    ramp: [[255, 224, 110], [226, 160, 38], [156, 98, 18],  [96, 56, 10]] },
  { id: 'vermelho', label: 'Rubi',     ramp: [[255, 116, 108], [212, 48, 48],  [142, 24, 28],  [86, 12, 16]] },
  { id: 'roxo',     label: 'Ametista', ramp: [[212, 142, 255], [148, 66, 224], [96, 36, 158],  [56, 18, 98]] },
  { id: 'ciano',    label: 'Turquesa', ramp: [[132, 244, 236], [48, 182, 174], [24, 116, 112], [14, 68, 68]] },
  { id: 'prata',    label: 'Prata',    ramp: [[236, 242, 250], [182, 194, 212],[122, 134, 156],[72, 82, 98]] },
  { id: 'rosa',     label: 'Carmesim', ramp: [[255, 156, 196], [226, 86, 140], [158, 44, 88],  [96, 22, 52]] }
];

export const HAIR_PALETTES = [
  { id: 'preto',     label: 'Preto',      ramp: [[84, 88, 104],   [48, 52, 64],   [28, 30, 40],   [16, 18, 26]] },
  { id: 'castanho',  label: 'Castanho',   ramp: [[148, 102, 68],  [104, 66, 42],  [66, 40, 24],   [38, 22, 14]] },
  { id: 'loiro',     label: 'Loiro',      ramp: [[255, 232, 126], [234, 188, 62], [176, 128, 28], [114, 78, 16]] },
  { id: 'ruivo',     label: 'Ruivo',      ramp: [[255, 138, 86],  [214, 82, 38],  [148, 48, 20],  [92, 26, 12]] },
  { id: 'branco',    label: 'Branco',     ramp: [[250, 252, 255], [218, 224, 238],[166, 176, 198],[110, 122, 146]] },
  { id: 'grisalho',  label: 'Grisalho',   ramp: [[194, 200, 212], [142, 148, 164],[94, 100, 116], [56, 60, 72]] },
  { id: 'verde_mar', label: 'Verde Zoro', ramp: [[116, 230, 136], [54, 174, 84],  [28, 116, 54],  [16, 68, 32]] },
  { id: 'azul_noite',label: 'Azul Escuro',ramp: [[104, 150, 236], [48, 88, 176],  [26, 52, 116],  [16, 30, 72]] },
  { id: 'ciano',     label: 'Azul Franky',ramp: [[124, 238, 255], [46, 184, 220], [24, 118, 156], [14, 68, 96]] },
  { id: 'vermelho',  label: 'Vermelho',   ramp: [[255, 104, 96],  [206, 44, 46],  [136, 22, 26],  [82, 12, 16]] },
  { id: 'rosa',      label: 'Rosa Coby',  ramp: [[255, 176, 200], [228, 114, 150],[166, 66, 98],  [104, 34, 56]] },
  { id: 'roxo',      label: 'Roxo',       ramp: [[204, 136, 255], [140, 68, 214], [90, 36, 148],  [52, 18, 92]] },
  { id: 'laranja',   label: 'Laranja',    ramp: [[255, 182, 92],  [228, 124, 38], [164, 76, 18],  [104, 44, 10]] },
  { id: 'turquesa',  label: 'Esmeralda',  ramp: [[104, 236, 206], [40, 172, 148], [22, 108, 94],  [12, 64, 56]] },
  { id: 'vinho',     label: 'Vinho',      ramp: [[194, 96, 118],  [138, 48, 70],  [92, 26, 44],   [54, 14, 26]] },
  { id: 'dourado',   label: 'Ouro Real',  ramp: [[255, 216, 104], [218, 158, 34], [156, 102, 18], [94, 58, 10]] }
];

export const CLOTH_PALETTES = [
  { id: 'vermelho', label: 'Rubro',      ramp: [[244, 96, 86],   [194, 44, 44],  [132, 22, 26],  [80, 12, 16]] },
  { id: 'azul',     label: 'Azul Naval', ramp: [[96, 152, 240],  [44, 92, 186],  [24, 54, 126],  [14, 32, 78]] },
  { id: 'branco',   label: 'Branco',     ramp: [[250, 252, 255], [220, 226, 238],[172, 182, 202],[116, 128, 150]] },
  { id: 'preto',    label: 'Preto',      ramp: [[88, 92, 108],   [54, 58, 70],   [32, 34, 44],   [18, 20, 28]] },
  { id: 'verde',    label: 'Verde Musgo',ramp: [[102, 194, 122], [48, 134, 72],  [26, 84, 44],   [14, 50, 26]] },
  { id: 'amarelo',  label: 'Ouro',       ramp: [[255, 220, 110], [224, 168, 42], [158, 108, 20], [96, 62, 12]] },
  { id: 'roxo',     label: 'Púrpura',    ramp: [[176, 122, 238], [116, 64, 182], [72, 36, 124],  [42, 18, 78]] },
  { id: 'ciano',    label: 'Turquesa',   ramp: [[118, 222, 236], [48, 158, 178], [26, 102, 124], [14, 60, 78]] },
  { id: 'marrom',   label: 'Couro',      ramp: [[188, 128, 82],  [138, 84, 46],  [92, 52, 26],   [56, 30, 16]] },
  { id: 'cinza',    label: 'Cinza',      ramp: [[192, 198, 210], [138, 144, 158],[90, 96, 110],  [54, 58, 68]] },
  { id: 'laranja',  label: 'Âmbar',      ramp: [[255, 166, 92],  [218, 108, 38], [152, 66, 20],  [92, 38, 12]] },
  { id: 'vinho',    label: 'Bordô',      ramp: [[198, 84, 104],  [142, 42, 62],  [92, 22, 38],   [54, 12, 24]] }
];

export const EYES_CATALOG = [
  { id: 'eye_0', col: 0, label: 'Determinado' },
  { id: 'eye_1', col: 1, label: 'Feroz' },
  { id: 'eye_2', col: 2, label: 'Falcão' },
  { id: 'eye_3', col: 3, label: 'Sorridente' },
  { id: 'eye_4', col: 4, label: 'Brilhante' },
  { id: 'eye_5', col: 5, label: 'Malandro' },
  { id: 'eye_6', col: 6, label: 'Furioso' },
  { id: 'eye_7', col: 7, label: 'Sereno' }
];

export const HAIRS_CATALOG = [
  { id: 'hair_none', col: -1, label: 'Careca' },
  { id: 'hair_0', col: 0, label: 'Espetado' },
  { id: 'hair_1', col: 1, label: 'Raspado' },
  { id: 'hair_2', col: 2, label: 'Bagunçado' },
  { id: 'hair_3', col: 3, label: 'Franja + Por Fazer' },
  { id: 'hair_4', col: 4, label: 'Topete + Cavanhaque' },
  { id: 'hair_5', col: 5, label: 'Moicano + Bigodão' },
  { id: 'hair_6', col: 6, label: 'Dreads + Barba Pirata', hasBack: true },
  { id: 'hair_7', col: 7, label: 'Black Power' },
  { id: 'hair_8', col: 8, label: 'Lateral + Bigode Fino' },
  { id: 'hair_9', col: 9, label: 'Longo Solto', hasBack: true },
  { id: 'hair_10', col: 10, label: 'Rabo + Costeletas', hasBack: true },
  { id: 'hair_11', col: 11, label: 'Coque + Barba Real' },
  { id: 'hair_12', col: 12, label: 'Longo Ondulado', hasBack: true },
  { id: 'hair_13', col: 13, label: 'Tranças + Trançada', hasBack: true }
];

export const BEARDS_CATALOG = [
  { id: 'beard_none', col: -1, label: 'Sem Barba' },
  { id: 'beard_0', col: 0, label: 'Por Fazer' },
  { id: 'beard_1', col: 1, label: 'Bigode Fino' },
  { id: 'beard_2', col: 2, label: 'Bigode Curvado' },
  { id: 'beard_3', col: 3, label: 'Cavanhaque' },
  { id: 'beard_4', col: 4, label: 'Barba no Queixo' },
  { id: 'beard_5', col: 5, label: 'Barba Pirata' },
  { id: 'beard_6', col: 6, label: 'Barba de Marinheiro' },
  { id: 'beard_7', col: 7, label: 'Costeletas' },
  { id: 'beard_8', col: 8, label: 'Trançada Dupla' },
  { id: 'beard_9', col: 9, label: 'Barba Real' }
];

export function formatGearStatsSummary(stats = {}) {
  const parts = [];
  if (stats.hp) parts.push(`HP +${stats.hp}`);
  if (stats.atk) parts.push(`ATQ +${stats.atk}`);
  if (stats.def) parts.push(`DEF +${stats.def}`);
  if (stats.spd) parts.push(`VEL +${stats.spd}`);
  if (stats.wil) parts.push(`VON +${stats.wil}`);
  return parts.join(' • ');
}

function withGear(item, gearStats) {
  if (!gearStats) return item;
  return { ...item, gearStats, gearStatsText: formatGearStatsSummary(gearStats) };
}

export const HATS_CATALOG = [
  { id: 'hat_none',              slot: 'hat', col: -1, label: 'Sem Chapéu',          starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'hat_bandana',           slot: 'hat', col: 0,  label: 'Bandana Pirata',      starter: true,  price: 0,   minIsland: 1, faction: 'any', hidesTopHair: true },
  { id: 'hat_simple_cap',        slot: 'hat', col: 1,  label: 'Boné Simples',        starter: true,  price: 0,   minIsland: 1, faction: 'any', hidesTopHair: true },
  { id: 'hat_beanie',            slot: 'hat', col: 2,  label: 'Gorro de Marinheiro', starter: true,  price: 0,   minIsland: 1, faction: 'any', hidesTopHair: true },
  { id: 'hat_beret',             slot: 'hat', col: 3,  label: 'Boina de Viajante',   starter: true,  price: 0,   minIsland: 1, faction: 'any', hidesTopHair: true },
  withGear({ id: 'hat_kerchief',          slot: 'hat', col: 4,  label: 'Lenço Listado',       starter: false, price: 90,  minIsland: 1, faction: 'any', hidesTopHair: true }, { spd: 2, wil: 2 }),
  withGear({ id: 'hat_straw_hat',         slot: 'hat', col: 5,  label: 'Chapéu de Palha',     starter: false, price: 240, minIsland: 1, faction: 'any', hidesTopHair: true }, { hp: 18, wil: 6 }),
  withGear({ id: 'hat_captain_tricorne',  slot: 'hat', col: 6,  label: 'Tricórnio de Capitão',starter: false, price: 320, minIsland: 3, faction: 'pirate', hidesTopHair: true }, { atk: 5, wil: 7, def: 3 }),
  withGear({ id: 'hat_admiral_bicorne',   slot: 'hat', col: 7,  label: 'Bicórnio de Almirante',starter: false,price: 540, minIsland: 8, faction: 'marine', rankIdxReq: 9, hidesTopHair: true }, { hp: 36, atk: 8, def: 8, wil: 10 }),
  withGear({ id: 'hat_cowboy',            slot: 'hat', col: 8,  label: 'Chapéu Cowboy',       starter: false, price: 180, minIsland: 2, faction: 'any', hidesTopHair: true }, { atk: 4, spd: 4 }),
  withGear({ id: 'hat_top_hat',           slot: 'hat', col: 9,  label: 'Cartola c/ Óculos',   starter: false, price: 280, minIsland: 4, faction: 'any', hidesTopHair: true }, { spd: 5, wil: 7 }),
  withGear({ id: 'hat_marine_cap',        slot: 'hat', col: 10, label: 'Boné da Marinha',     starter: false, price: 110, minIsland: 1, faction: 'marine', hidesTopHair: true }, { hp: 10, def: 3 }),
  withGear({ id: 'hat_marine_officer_cap',slot: 'hat', col: 11, label: 'Quepe de Oficial',    starter: false, price: 360, minIsland: 4, faction: 'marine', rankIdxReq: 5, hidesTopHair: true }, { hp: 20, def: 6, wil: 6 }),
  withGear({ id: 'hat_winter_fur',        slot: 'hat', col: 12, label: 'Chapéu de Pele',      starter: false, price: 220, minIsland: 6, faction: 'any', hidesTopHair: true }, { hp: 24, def: 6 }),
  withGear({ id: 'hat_wano_kabuto',       slot: 'hat', col: 13, label: 'Elmo Kabuto de Wano', starter: false, price: 460, minIsland: 12, faction: 'any', hidesTopHair: true }, { hp: 34, atk: 7, def: 10 })
];

export const ACCESSORIES_CATALOG = [
  { id: 'acc_none',           slot: 'accessory', col: -1, label: 'Nenhum',            starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'acc_cheek_scar',     slot: 'accessory', col: 0,  label: 'Cicatriz Bochecha', starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'acc_eye_scar',       slot: 'accessory', col: 1,  label: 'Cicatriz no Olho',  starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'acc_eyepatch',       slot: 'accessory', col: 2,  label: 'Tapa-Olho',         starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'acc_round_glasses',  slot: 'accessory', col: 3,  label: 'Óculos Redondos',   starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'acc_hoop_earring',   slot: 'accessory', col: 4,  label: 'Brinco de Argola',  starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  withGear({ id: 'acc_nose_bandage',   slot: 'accessory', col: 5,  label: 'Curativo no Nariz', starter: false, price: 60,  minIsland: 1, faction: 'any' }, { hp: 10, def: 2 }),
  withGear({ id: 'acc_admiral_shades', slot: 'accessory', col: 6,  label: 'Óculos de Almirante',starter: false,price: 240, minIsland: 5, faction: 'any', rankIdxReq: 0 }, { spd: 5, wil: 6 }),
  withGear({ id: 'acc_sniper_goggles', slot: 'accessory', col: 7,  label: 'Óculos de Atirador',starter: false, price: 160, minIsland: 2, faction: 'any' }, { atk: 3, spd: 5 }),
  withGear({ id: 'acc_bandit_mask',    slot: 'accessory', col: 8,  label: 'Máscara de Bandido',starter: false, price: 150, minIsland: 2, faction: 'pirate' }, { atk: 4, spd: 3 }),
  withGear({ id: 'acc_monocle',        slot: 'accessory', col: 9,  label: 'Monóculo Dourado',  starter: false, price: 190, minIsland: 3, faction: 'any' }, { wil: 7 }),
  withGear({ id: 'acc_cigar',          slot: 'accessory', col: 10, label: 'Charuto Clássico',  starter: false, price: 140, minIsland: 2, faction: 'any' }, { atk: 3, wil: 4 }),
  withGear({ id: 'acc_triple_earrings',slot: 'accessory', col: 11, label: 'Brincos Triplos',   starter: false, price: 210, minIsland: 4, faction: 'any' }, { atk: 5, wil: 5 })
];

export const TOPS_CATALOG = [
  { id: 'top_none',           slot: 'top', col: -1, label: 'Sem Camisa',         starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'top_tank',           slot: 'top', col: 0,  label: 'Regata Neutra',      starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'top_open_shirt',     slot: 'top', col: 1,  label: 'Camisa Aberta',      starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'top_striped',        slot: 'top', col: 2,  label: 'Camisa Listrada',    starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'top_basic_shirt',    slot: 'top', col: 3,  label: 'Camisa Básica',      starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  withGear({ id: 'top_pirate_vest',    slot: 'top', col: 4,  label: 'Colete de Couro',    starter: false, price: 160, minIsland: 1, faction: 'any' }, { hp: 16, def: 4 }),
  withGear({ id: 'top_marine_recruit', slot: 'top', col: 5,  label: 'Uniforme Recruta',   starter: false, price: 120, minIsland: 1, faction: 'marine' }, { hp: 14, def: 3 }),
  withGear({ id: 'top_marine_officer', slot: 'top', col: 6,  label: 'Camisa de Oficial',  starter: false, price: 320, minIsland: 4, faction: 'marine', rankIdxReq: 4 }, { hp: 26, def: 6, wil: 5 }),
  withGear({ id: 'top_wano_kimono',    slot: 'top', col: 7,  label: 'Kimono de Wano',     starter: false, price: 380, minIsland: 9, faction: 'any' }, { hp: 30, atk: 8, spd: 5 }),
  withGear({ id: 'top_formal_suit',    slot: 'top', col: 8,  label: 'Terno Formal',       starter: false, price: 290, minIsland: 3, faction: 'any' }, { atk: 4, spd: 5, wil: 6 }),
  withGear({ id: 'top_light_armor',    slot: 'top', col: 9,  label: 'Peitoral de Aço',    starter: false, price: 340, minIsland: 5, faction: 'any' }, { hp: 38, def: 10 }),
  withGear({ id: 'top_doctor_tunic',   slot: 'top', col: 10, label: 'Túnica de Médico',   starter: false, price: 190, minIsland: 2, faction: 'any' }, { hp: 18, wil: 6 }),
  withGear({ id: 'top_alabasta_tunic', slot: 'top', col: 11, label: 'Túnica do Deserto',  starter: false, price: 240, minIsland: 4, faction: 'any' }, { hp: 22, def: 5, spd: 4 })
];

export const BOTTOMS_CATALOG = [
  { id: 'bottom_shorts',          slot: 'bottom', col: 0, label: 'Bermuda Neutra',     starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'bottom_plain_sandals',   slot: 'bottom', col: 1, label: 'Calça + Sandálias',  starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  { id: 'bottom_cuffed_boots',    slot: 'bottom', col: 2, label: 'Calça + Botas',      starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  withGear({ id: 'bottom_pirate_sash',     slot: 'bottom', col: 3, label: 'Calça Pirata c/ Faixa',starter: false,price: 160, minIsland: 1, faction: 'any' }, { hp: 14, spd: 3 }),
  withGear({ id: 'bottom_marine_trousers', slot: 'bottom', col: 4, label: 'Calça Naval Branca', starter: false, price: 150, minIsland: 1, faction: 'marine' }, { hp: 12, def: 4 }),
  withGear({ id: 'bottom_formal_pants',    slot: 'bottom', col: 5, label: 'Calça Social Preta', starter: false, price: 220, minIsland: 3, faction: 'any' }, { atk: 3, spd: 6 }),
  withGear({ id: 'bottom_wano_hakama',     slot: 'bottom', col: 6, label: 'Hakama de Wano',     starter: false, price: 320, minIsland: 8, faction: 'any' }, { hp: 24, atk: 5, spd: 7 }),
  withGear({ id: 'bottom_armor_greaves',   slot: 'bottom', col: 7, label: 'Grevas Blindadas',   starter: false, price: 300, minIsland: 5, faction: 'any' }, { hp: 28, def: 9 })
];

export const COATS_CATALOG = [
  { id: 'coat_none',           slot: 'coat', col: -1, label: 'Sem Casaco',           starter: true,  price: 0,   minIsland: 1, faction: 'any' },
  withGear({ id: 'coat_pirate_jacket',  slot: 'coat', col: 0,  label: 'Jaqueta Pirata Curta', starter: false, price: 220, minIsland: 1, faction: 'any' }, { hp: 18, atk: 4, def: 4 }),
  withGear({ id: 'coat_bandolier',      slot: 'coat', col: 1,  label: 'Bandoleira de Couro',  starter: false, price: 180, minIsland: 1, faction: 'any' }, { atk: 5, spd: 3 }),
  withGear({ id: 'coat_trench',         slot: 'coat', col: 2,  label: 'Sobretudo de Capitão', starter: false, price: 380, minIsland: 3, faction: 'any' }, { hp: 30, def: 7, wil: 7 }),
  withGear({ id: 'coat_pirate_cloak',   slot: 'coat', col: 3,  label: 'Capa de Capitão Pirata',starter: false,price: 460, minIsland: 5, faction: 'pirate' }, { hp: 36, atk: 8, def: 7, wil: 8 }),
  withGear({ id: 'coat_marine_justice', slot: 'coat', col: 4,  label: 'Casaco "JUSTIÇA"',     starter: false, price: 480, minIsland: 1, faction: 'marine', rankIdxReq: 6 }, { hp: 40, atk: 8, def: 9, wil: 9 }),
  withGear({ id: 'coat_fur_winter',     slot: 'coat', col: 5,  label: 'Manto de Pele',        starter: false, price: 420, minIsland: 6, faction: 'any' }, { hp: 46, def: 10 }),
  withGear({ id: 'coat_wano_haori',     slot: 'coat', col: 6,  label: 'Haori de Wano',        starter: false, price: 400, minIsland: 8, faction: 'any' }, { hp: 30, atk: 9, spd: 6 }),
  withGear({ id: 'coat_lab_coat',       slot: 'coat', col: 7,  label: 'Jaleco Longo',         starter: false, price: 260, minIsland: 2, faction: 'any' }, { hp: 20, def: 4, wil: 8 })
];

export const WEAPONS_CATALOG = [
  // Row 0..2 = tier visual; Col 0..5 = classe
  withGear({ id: 'wpn_lutador_0',    slot: 'weapon', col: 0, row: 0, classId: 'lutador',    tier: 0, label: 'Ataduras de Luta',       starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { atk: 3, hp: 6 }),
  withGear({ id: 'wpn_lutador_1',    slot: 'weapon', col: 0, row: 1, classId: 'lutador',    tier: 1, label: 'Soco-Inglês de Ferro',   starter: false, price: 240, minIsland: 2, faction: 'any' }, { atk: 11, def: 4, hp: 14 }),
  withGear({ id: 'wpn_lutador_2',    slot: 'weapon', col: 0, row: 2, classId: 'lutador',    tier: 2, label: 'Manoplas de Haki',       starter: false, price: 520, minIsland: 7, faction: 'any' }, { atk: 24, def: 9, wil: 8 }),

  withGear({ id: 'wpn_espadachim_0', slot: 'weapon', col: 1, row: 0, classId: 'espadachim', tier: 0, label: 'Sabre de Aço',           starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { atk: 4, spd: 1 }),
  withGear({ id: 'wpn_espadachim_1', slot: 'weapon', col: 1, row: 1, classId: 'espadachim', tier: 1, label: 'Katana Temperada',       starter: false, price: 260, minIsland: 2, faction: 'any' }, { atk: 13, spd: 4 }),
  withGear({ id: 'wpn_espadachim_2', slot: 'weapon', col: 1, row: 2, classId: 'espadachim', tier: 2, label: 'Lâmina Negra Kokuto',    starter: false, price: 560, minIsland: 7, faction: 'any' }, { atk: 28, spd: 8, wil: 6 }),

  withGear({ id: 'wpn_atirador_0',   slot: 'weapon', col: 2, row: 0, classId: 'atirador',   tier: 0, label: 'Pistola Flintlock',      starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { atk: 3, spd: 2 }),
  withGear({ id: 'wpn_atirador_1',   slot: 'weapon', col: 2, row: 1, classId: 'atirador',   tier: 1, label: 'Estilingue Kabuto',      starter: false, price: 250, minIsland: 2, faction: 'any' }, { atk: 11, spd: 6 }),
  withGear({ id: 'wpn_atirador_2',   slot: 'weapon', col: 2, row: 2, classId: 'atirador',   tier: 2, label: 'Rifle de Precisão',      starter: false, price: 540, minIsland: 7, faction: 'any' }, { atk: 25, spd: 12 }),

  withGear({ id: 'wpn_medico_0',     slot: 'weapon', col: 3, row: 0, classId: 'medico',     tier: 0, label: 'Bolsa de Ervas',         starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { wil: 4, hp: 6 }),
  withGear({ id: 'wpn_medico_1',     slot: 'weapon', col: 3, row: 1, classId: 'medico',     tier: 1, label: 'Maleta Médica Naval',    starter: false, price: 220, minIsland: 2, faction: 'any' }, { wil: 12, hp: 20, def: 3 }),
  withGear({ id: 'wpn_medico_2',     slot: 'weapon', col: 3, row: 2, classId: 'medico',     tier: 2, label: 'Cajado Alquímico',       starter: false, price: 480, minIsland: 7, faction: 'any' }, { wil: 24, hp: 36, atk: 10 }),

  withGear({ id: 'wpn_navegador_0',  slot: 'weapon', col: 4, row: 0, classId: 'navegador',  tier: 0, label: 'Bastão Bússola',         starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { wil: 3, spd: 2 }),
  withGear({ id: 'wpn_navegador_1',  slot: 'weapon', col: 4, row: 1, classId: 'navegador',  tier: 1, label: 'Clima-Tact Modular',     starter: false, price: 260, minIsland: 2, faction: 'any' }, { atk: 9, wil: 11, spd: 4 }),
  withGear({ id: 'wpn_navegador_2',  slot: 'weapon', col: 4, row: 2, classId: 'navegador',  tier: 2, label: 'Cetro da Tempestade',    starter: false, price: 520, minIsland: 7, faction: 'any' }, { atk: 20, wil: 22, spd: 8 }),

  withGear({ id: 'wpn_cozinheiro_0', slot: 'weapon', col: 5, row: 0, classId: 'cozinheiro', tier: 0, label: 'Cutelo do Chef',         starter: true,  price: 0,   minIsland: 1, faction: 'any' }, { atk: 3, def: 2 }),
  withGear({ id: 'wpn_cozinheiro_1', slot: 'weapon', col: 5, row: 1, classId: 'cozinheiro', tier: 1, label: 'Bota Flamejante',        starter: false, price: 280, minIsland: 2, faction: 'any' }, { atk: 12, spd: 6, def: 3 }),
  withGear({ id: 'wpn_cozinheiro_2', slot: 'weapon', col: 5, row: 2, classId: 'cozinheiro', tier: 2, label: 'Frigideira Lendária',    starter: false, price: 500, minIsland: 7, faction: 'any' }, { atk: 22, def: 10, hp: 28 })
];

export const ALL_SHOP_COSMETICS = [
  ...HATS_CATALOG,
  ...ACCESSORIES_CATALOG,
  ...TOPS_CATALOG,
  ...BOTTOMS_CATALOG,
  ...COATS_CATALOG,
  ...WEAPONS_CATALOG
];

const COSMETIC_BY_ID = new Map(ALL_SHOP_COSMETICS.map((item) => [item.id, item]));

export function getCosmeticById(id) {
  return COSMETIC_BY_ID.get(id) || null;
}

export function computeProtagonistWardrobeStats(appearance = {}, weaponUpgradeLevel = 0) {
  const lvl = Math.max(0, Math.min(5, Math.floor(Number(weaponUpgradeLevel || 0))));
  const total = { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 };
  const slots = [
    appearance?.hatId,
    appearance?.accessoryId,
    appearance?.topId,
    appearance?.bottomId,
    appearance?.coatId,
    appearance?.weaponId
  ];
  for (const id of slots) {
    if (!id) continue;
    const item = COSMETIC_BY_ID.get(id);
    if (!item?.gearStats) continue;
    const isWeapon = item.slot === 'weapon';
    const mult = isWeapon ? (1 + 0.18 * lvl) : 1;
    for (const k of ['hp', 'atk', 'def', 'spd', 'wil']) {
      if (item.gearStats[k]) {
        total[k] += Math.round(item.gearStats[k] * mult);
      }
    }
  }
  if (lvl > 0) {
    total.atk += lvl * 3;
    total.wil += lvl * 2;
  }
  return total;
}

export const DEFAULT_PROTAGONIST_APPEARANCE = {
  bodyId: 'medium',
  skinColorId: 'pessego',
  eyeId: 'eye_0',
  eyeColorId: 'castanho',
  hairId: 'hair_2',
  hairColorId: 'preto',
  beardId: 'beard_none',
  beardMatchHair: true,
  beardColorId: 'preto',
  hatId: 'hat_none',
  accessoryId: 'acc_none',
  topId: 'top_open_shirt',
  bottomId: 'bottom_cuffed_boots',
  coatId: 'coat_none',
  weaponId: 'wpn_lutador_0',
  primaryColorId: 'vermelho',
  bottomColorId: 'azul',
  secondaryColorId: 'amarelo'
};

export function getStarterOwnedCosmeticIds(classId = 'lutador') {
  const starters = ALL_SHOP_COSMETICS
    .filter((item) => item.starter)
    .map((item) => item.id);
  const wpn0 = `wpn_${classId}_0`;
  if (COSMETIC_BY_ID.has(wpn0) && !starters.includes(wpn0)) {
    starters.push(wpn0);
  }
  return [...new Set(starters)];
}

export function getTailorCatalogForIsland(islandOrder = 1, faction = 'pirate', marineRankIdx = 0) {
  const ord = Math.max(1, Number(islandOrder || 1));
  return ALL_SHOP_COSMETICS.filter((item) => {
    if (item.starter || item.price <= 0) return false;
    if (item.faction !== 'any' && item.faction !== faction) return false;
    if ((item.minIsland || 1) > ord + 2) return false; // mostra proximos itens de porto para motivar progressao
    return true;
  }).map((item) => {
    const lockedByRank = faction === 'marine' && typeof item.rankIdxReq === 'number' && marineRankIdx < item.rankIdxReq;
    return { ...item, lockedByRank };
  });
}

export function getWeaponIdForClass(classId, tier = 0) {
  return `wpn_${classId}_${Math.max(0, Math.min(2, tier))}`;
}

export function randomizeAppearance(classId = 'lutador', faction = 'pirate', rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const starterHats = HATS_CATALOG.filter((h) => h.starter);
  const starterAcc = ACCESSORIES_CATALOG.filter((a) => a.starter);
  const starterTops = TOPS_CATALOG.filter((t) => t.starter && t.id !== 'top_none');
  const starterBots = BOTTOMS_CATALOG.filter((b) => b.starter);

  const hair = pick(HAIRS_CATALOG);
  const beard = rng() < 0.45 ? pick(BEARDS_CATALOG) : BEARDS_CATALOG[0];
  const pri = faction === 'marine' ? pick(CLOTH_PALETTES.filter((c) => ['branco', 'azul', 'cinza'].includes(c.id))) : pick(CLOTH_PALETTES);
  const bot = faction === 'marine'
    ? pick(CLOTH_PALETTES.filter((c) => ['branco', 'preto', 'azul'].includes(c.id) && c.id !== pri.id))
    : pick(CLOTH_PALETTES.filter((c) => c.id !== pri.id));
  const sec = pick(CLOTH_PALETTES.filter((c) => c.id !== pri.id && c.id !== bot.id));

  return {
    bodyId: pick(BODY_TYPES).id,
    skinColorId: pick(SKIN_PALETTES).id,
    eyeId: pick(EYES_CATALOG).id,
    eyeColorId: pick(EYE_PALETTES).id,
    hairId: hair.id,
    hairColorId: pick(HAIR_PALETTES).id,
    beardId: beard.id,
    beardMatchHair: true,
    beardColorId: pick(HAIR_PALETTES).id,
    hatId: rng() < 0.65 ? pick(starterHats).id : 'hat_none',
    accessoryId: rng() < 0.55 ? pick(starterAcc).id : 'acc_none',
    topId: pick(starterTops).id,
    bottomId: pick(starterBots).id,
    coatId: 'coat_none',
    weaponId: getWeaponIdForClass(classId, 0),
    primaryColorId: pri.id,
    bottomColorId: bot.id,
    secondaryColorId: sec.id
  };
}
