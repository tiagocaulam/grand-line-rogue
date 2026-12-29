// Minimalist pixel-art character sprite generator (24x28 full body, 20x20 thumb portrait)
// Zero external URL dependencies; deterministic per character id & faction.

const SPRITE_CACHE = new Map();

const TYPE_BG_PALETTE = {
  STR: '#3b1518',
  DEX: '#123322',
  QCK: '#132a47',
  PSY: '#3d3012',
  INT: '#29163d'
};

const O = '#141013';

function hexRect(x, y, w, h, fill) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
}

function px(x, y, fill) {
  return `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`;
}

// Explicit pixel-art trait recipes for every named character (crew + bosses/elites)
const NAMED_RECIPES = {
  luffy: {
    skin: '#f4c29a', hair: '#1c1917', hairStyle: 'messy',
    hat: 'straw_hat', outfit: '#c92a2a', pants: '#2b59c3', belt: '#eab308',
    shoes: '#d97706', face: 'luffy_scar', weapon: 'fist_red'
  },
  zoro: {
    skin: '#f0be96', hair: '#2f9e44', hairStyle: 'spiky',
    hat: 'bandana_green', outfit: '#2b6e3f', pants: '#1f2937', belt: '#14532d',
    shoes: '#1c1917', face: 'eye_scar', weapon: 'three_swords'
  },
  sanji: {
    skin: '#f5c7a3', hair: '#f59f00', hairStyle: 'side_bangs',
    outfit: '#18181b', shirt: '#93c5fd', pants: '#18181b', belt: '#111827',
    shoes: '#09090b', face: 'sanji_cigar', weapon: 'fire_kick'
  },
  nami: {
    skin: '#f6cbb0', hair: '#f97316', hairStyle: 'long_wavy',
    outfit: '#38bdf8', pants: '#1d4ed8', belt: '#eab308',
    shoes: '#92400e', weapon: 'clima_tact'
  },
  usopp: {
    skin: '#e0a97d', hair: '#1c1917', hairStyle: 'curly',
    hat: 'goggles_green', outfit: '#78350f', shirt: '#ca8a04', pants: '#451a03',
    shoes: '#292524', face: 'long_nose', weapon: 'slingshot'
  },
  chopper: {
    body: 'tiny', skin: '#c68b59', hair: '#8d5524', hairStyle: 'none',
    hat: 'chopper_pink', outfit: '#b91c1c', pants: '#9a3412',
    shoes: '#3f2e21', face: 'blue_nose', weapon: 'hooves'
  },
  coby: {
    skin: '#f5c7a3', hair: '#f472b6', hairStyle: 'messy',
    hat: 'marine_bandana', outfit: '#f8fafc', pants: '#1e3a8a', belt: '#2563eb',
    shoes: '#1c1917', face: 'glasses', weapon: 'fist'
  },
  yosaku: {
    skin: '#efc098', hair: '#292524', hairStyle: 'short',
    hat: 'head_wrap_red', outfit: '#92400e', pants: '#374151',
    shoes: '#1c1917', weapon: 'katana'
  },
  johnny: {
    skin: '#efc098', hair: '#1c1917', hairStyle: 'short',
    outfit: '#15803d', pants: '#1f2937',
    shoes: '#1c1917', face: 'shades', weapon: 'katana'
  },
  zeff: {
    skin: '#f1c29b', hair: '#eab308', hairStyle: 'tall_chef',
    hat: 'chef_hat', outfit: '#f8fafc', pants: '#1f2937',
    shoes: '#d97706', face: 'mustache_blonde', weapon: 'peg_leg'
  },
  gin: {
    skin: '#ebba95', hair: '#1c1917', hairStyle: 'short',
    hat: 'bandana_white', outfit: '#334155', shirt: '#f8fafc', pants: '#1e293b',
    shoes: '#111827', weapon: 'tonfa'
  },
  tashigi: {
    skin: '#f7cdb2', hair: '#1e293b', hairStyle: 'bob',
    coat: '#f8fafc', outfit: '#db2777', pants: '#1e3a8a',
    shoes: '#475569', face: 'glasses', weapon: 'katana_purple'
  },
  gaimon: {
    body: 'chest', skin: '#e8b48a', hair: '#15803d', hairStyle: 'afro_green',
    outfit: '#b45309', belt: '#facc15', pants: '#78350f', shoes: '#78350f'
  },
  patty: {
    body: 'buff', skin: '#e6ae84', hair: '#1c1917', hairStyle: 'bald_side',
    hat: 'chef_hat', outfit: '#f8fafc', pants: '#334155', shoes: '#1c1917', weapon: 'cleaver'
  },
  carne: {
    body: 'buff', skin: '#ebba95', hair: '#78350f', hairStyle: 'short',
    hat: 'chef_hat', outfit: '#f8fafc', pants: '#1e293b', shoes: '#1c1917', weapon: 'pan'
  },
  alvida_smooth: {
    skin: '#f7cdb2', hair: '#1c1917', hairStyle: 'long_black',
    hat: 'pirate_plume', outfit: '#ec4899', coat: '#9d174d', pants: '#f8fafc',
    shoes: '#831843', weapon: 'mace'
  },
  alvida_iron: {
    body: 'buff', skin: '#f1c29b', hair: '#1c1917', hairStyle: 'curly',
    hat: 'pirate_plume', outfit: '#be185d', pants: '#f8fafc', shoes: '#4a044e', weapon: 'mace'
  },
  fullbody_ally: {
    skin: '#efc098', hair: '#ec4899', hairStyle: 'spiky',
    outfit: '#f8fafc', pants: '#1e3a8a', shoes: '#1c1917', face: 'shades', weapon: 'knuckles'
  },
  helmeppo_ally: {
    skin: '#f4c7a3', hair: '#facc15', hairStyle: 'mushroom',
    outfit: '#9333ea', pants: '#3b0764', shoes: '#1c1917', weapon: 'twin_blades'
  },
  helmeppo: { alias: 'helmeppo_ally' },
  higuma_ally: {
    skin: '#d99e73', hair: '#78350f', hairStyle: 'long_ragged',
    outfit: '#854d0e', coat: '#451a03', pants: '#292524', shoes: '#1c1917',
    face: 'beard_dark', weapon: 'cutlass'
  },
  higuma: { alias: 'higuma_ally' },
  mohji_ally: {
    skin: '#f0be96', hair: '#f8fafc', hairStyle: 'mohji_ears',
    outfit: '#c2410c', pants: '#1e293b', shoes: '#1c1917', weapon: 'whip'
  },
  mohji_richie: { alias: 'mohji_ally' },
  cabaji_ally: {
    skin: '#ebba95', hair: '#1d4ed8', hairStyle: 'half_cover',
    outfit: '#dc2626', coat: '#1e293b', pants: '#334155', shoes: '#0f172a', weapon: 'katana'
  },
  cabaji: { alias: 'cabaji_ally' },
  smoker_ally: {
    body: 'buff', skin: '#ebba95', hair: '#e2e8f0', hairStyle: 'spiky',
    coat: '#f8fafc', outfit: '#334155', pants: '#1e3a8a', belt: '#78350f',
    shoes: '#0f172a', face: 'cigars', weapon: 'jitte', aura: 'smoke'
  },
  smoker_enemy: { alias: 'smoker_ally' },
  django_ally: {
    skin: '#f0be96', hair: '#92400e', hairStyle: 'chin_mushroom',
    hat: 'striped_hat', outfit: '#1e293b', cape: '#7c3aed', pants: '#0f172a',
    shoes: '#1c1917', face: 'heart_glasses', weapon: 'chakram'
  },
  django: { alias: 'django_ally' },
  pearl_ally: {
    body: 'buff', skin: '#e8b48a', hair: '#1c1917', hairStyle: 'short',
    outfit: '#ca8a04', coat: '#92400e', pants: '#78350f',
    shoes: '#451a03', weapon: 'pearl_shield'
  },
  pearl: { alias: 'pearl_ally' },
  kaya: {
    skin: '#f8d4bc', hair: '#facc15', hairStyle: 'long_blonde',
    outfit: '#f8fafc', coat: '#bae6fd', pants: '#e0f2fe',
    shoes: '#92400e', weapon: 'staff'
  },
  kureha: {
    skin: '#f0c4a8', hair: '#cbd5e1', hairStyle: 'ponytail_long',
    outfit: '#7e22ce', coat: '#be185d', pants: '#3b0764',
    shoes: '#1c1917', face: 'shades_red', weapon: 'staff_gold'
  },

  // --- Mayhem Iconic Crew & Matching Story Bosses ---
  nico_robin: {
    skin: '#f5cbb0', hair: '#171717', hairStyle: 'long_black',
    hat: 'cowboy_purple', outfit: '#7e22ce', coat: '#6b21a8', pants: '#4c1d95',
    shoes: '#3b0764', aura: 'petals'
  },
  miss_all_sunday: { alias: 'nico_robin' },
  franky: {
    body: 'buff', skin: '#f0be96', hair: '#38bdf8', hairStyle: 'pompadour',
    outfit: '#ef4444', shirt: '#facc15', pants: '#18181b',
    shoes: '#1c1917', face: 'shades', weapon: 'cyborg_fists'
  },
  brook: {
    body: 'skeleton', skin: '#f8fafc', hair: '#141414', hairStyle: 'afro',
    hat: 'tophat_crown', outfit: '#18181b', shirt: '#facc15', pants: '#18181b',
    shoes: '#09090b', weapon: 'cane_sword'
  },
  vivi: {
    skin: '#f7d0b5', hair: '#38bdf8', hairStyle: 'ponytail_long',
    outfit: '#f8fafc', coat: '#ec4899', pants: '#be185d', shoes: '#78350f', weapon: 'chakram'
  },
  bon_clay: {
    body: 'tall', skin: '#f1c29b', hair: '#1c1917', hairStyle: 'bob',
    outfit: '#ec4899', coat: '#f472b6', pants: '#3b82f6', shoes: '#1c1917', weapon: 'swan_kick'
  },
  mr2: { alias: 'bon_clay' },
  perona_ally: {
    skin: '#fce7f3', hair: '#f472b6', hairStyle: 'twin_drills',
    hat: 'crown', outfit: '#18181b', coat: '#be123c', pants: '#f8fafc',
    shoes: '#18181b', weapon: 'umbrella', aura: 'ghosts'
  },
  perona_enemy: { alias: 'perona_ally' },
  arlong_ally: {
    body: 'tall', skin: '#60a5fa', hair: '#1e1b4b', hairStyle: 'long_spikes',
    hat: 'ushanka', outfit: '#f59e0b', pants: '#78350f',
    shoes: '#451a03', face: 'saw_nose', weapon: 'kiribachi'
  },
  arlong: { alias: 'arlong_ally' },
  buggy_ally: {
    skin: '#f4c7a3', hair: '#2563eb', hairStyle: 'pigtails',
    hat: 'pirate_jolly', outfit: '#f8fafc', coat: '#dc2626', pants: '#7c2d12',
    shoes: '#1c1917', face: 'red_nose', weapon: 'daggers'
  },
  buggy: { alias: 'buggy_ally' },
  enel_ally: {
    body: 'tall', skin: '#f5c7a3', hair: '#facc15', hairStyle: 'headscarf',
    hat: 'bandana_white', outfit: '#f5c7a3', pants: '#f97316', belt: '#38bdf8',
    shoes: '#78350f', weapon: 'staff_gold', aura: 'lightning'
  },
  enel: { alias: 'enel_ally' },
  lucci_ally: {
    body: 'tall', skin: '#ebba95', hair: '#1c1917', hairStyle: 'slick_tail',
    hat: 'tophat', outfit: '#18181b', shirt: '#f8fafc', pants: '#18181b',
    shoes: '#09090b', face: 'goatee', weapon: 'claw_dark'
  },
  rob_lucci: { alias: 'lucci_ally' },
  kid_ally: {
    body: 'tall', skin: '#f1c29b', hair: '#dc2626', hairStyle: 'wild_spiky',
    hat: 'goggles_gold', coat: '#92400e', outfit: '#18181b', pants: '#7f1d1d',
    shoes: '#1c1917', weapon: 'metal_arm'
  },
  bartolomeo: {
    skin: '#f0be96', hair: '#22c55e', hairStyle: 'crest_green',
    coat: '#7e22ce', outfit: '#18181b', pants: '#3b0764', shoes: '#1c1917',
    weapon: 'barrier_shield'
  },
  ace: {
    skin: '#f4c29a', hair: '#171717', hairStyle: 'messy',
    hat: 'cowboy_orange', outfit: '#f4c29a', pants: '#1e293b', belt: '#ef4444',
    shoes: '#1c1917', face: 'freckles', weapon: 'fist_fire', aura: 'fire'
  },
  sabo: {
    skin: '#f7d0b5', hair: '#facc15', hairStyle: 'wavy',
    hat: 'tophat_goggles', coat: '#1e3a8a', outfit: '#38bdf8', pants: '#1e293b',
    shoes: '#111827', face: 'burn_scar', weapon: 'pipe_fire'
  },
  jinbe: {
    body: 'buff', skin: '#3b82f6', hair: '#171717', hairStyle: 'topknot',
    outfit: '#ea580c', coat: '#9a3412', pants: '#1e293b', belt: '#facc15',
    shoes: '#78350f', face: 'sideburns_fangs', weapon: 'water_fist'
  },
  law: {
    skin: '#efc098', hair: '#171717', hairStyle: 'short',
    hat: 'spotted_hat', coat: '#18181b', outfit: '#facc15', pants: '#1d4ed8',
    shoes: '#0f172a', face: 'goatee', weapon: 'nodachi', aura: 'room'
  },
  hancock: {
    skin: '#f8d4bc', hair: '#171717', hairStyle: 'long_black',
    outfit: '#dc2626', coat: '#991b1b', pants: '#7f1d1d',
    shoes: '#450a0a', aura: 'hearts'
  },
  marco: {
    skin: '#f4c29a', hair: '#facc15', hairStyle: 'pineapple',
    coat: '#7e22ce', outfit: '#f4c29a', pants: '#1e293b',
    shoes: '#1c1917', weapon: 'blue_flame', aura: 'phoenix'
  },
  crocodile_ally: {
    body: 'tall', skin: '#e8b48a', hair: '#171717', hairStyle: 'slick',
    coat: '#18181b', outfit: '#92400e', pants: '#1f2937',
    shoes: '#09090b', face: 'croc_scar', weapon: 'gold_hook'
  },
  crocodile: { alias: 'crocodile_ally' },
  doflamingo: {
    body: 'tall', skin: '#f4c29a', hair: '#fde047', hairStyle: 'spiky',
    coat: '#ec4899', outfit: '#f8fafc', pants: '#f43f5e',
    shoes: '#18181b', face: 'shades_red', aura: 'strings'
  },
  moria_ally: {
    body: 'buff', skin: '#cbd5e1', hair: '#dc2626', hairStyle: 'horned_red',
    outfit: '#581c87', coat: '#3b0764', pants: '#9a3412',
    shoes: '#18181b', weapon: 'scissors', aura: 'shadow'
  },
  gecko_moria: { alias: 'moria_ally' },
  rayleigh: {
    skin: '#f1c29b', hair: '#e2e8f0', hairStyle: 'long_silver',
    coat: '#78350f', outfit: '#f8fafc', pants: '#1e293b',
    shoes: '#451a03', face: 'beard_glasses_scar', weapon: 'katana'
  },
  roger: {
    body: 'tall', skin: '#efc098', hair: '#171717', hairStyle: 'wild',
    hat: 'captain_hat_red', coat: '#dc2626', outfit: '#991b1b', pants: '#1e3a8a',
    shoes: '#1c1917', face: 'mustache_dark', weapon: 'ace_cutlass', aura: 'haki'
  },
  whitebeard: {
    body: 'buff', skin: '#f1c29b', hair: '#f8fafc', hairStyle: 'short',
    hat: 'bandana_black', coat: '#f8fafc', outfit: '#f1c29b', pants: '#1e293b',
    shoes: '#1c1917', face: 'wb_mustache', weapon: 'bisento', aura: 'quake'
  },
  garp: {
    body: 'buff', skin: '#e8b48a', hair: '#e2e8f0', hairStyle: 'short',
    coat: '#f8fafc', outfit: '#1e293b', shirt: '#dc2626', pants: '#f8fafc',
    shoes: '#1c1917', face: 'beard_white_scar', weapon: 'cannonball'
  },
  shanks: {
    skin: '#f4c29a', hair: '#dc2626', hairStyle: 'parted',
    coat: '#18181b', outfit: '#f8fafc', pants: '#78350f',
    shoes: '#451a03', face: 'shanks_scar', weapon: 'gryphon', aura: 'haki'
  },
  mihawk: {
    body: 'tall', skin: '#f4c7a3', hair: '#171717', hairStyle: 'short',
    hat: 'mihawk_plume', coat: '#7f1d1d', outfit: '#18181b', pants: '#1e293b',
    shoes: '#09090b', face: 'goatee', weapon: 'yoru'
  },
  aokiji_ally: {
    body: 'tall', skin: '#deb28d', hair: '#171717', hairStyle: 'curly',
    hat: 'sleep_mask', coat: '#f8fafc', outfit: '#3b82f6', pants: '#f8fafc',
    shoes: '#1e293b', weapon: 'ice_saber', aura: 'ice'
  },
  kizaru_ally: {
    body: 'tall', skin: '#ebba95', hair: '#171717', hairStyle: 'short',
    coat: '#f8fafc', outfit: '#eab308', pants: '#ca8a04',
    shoes: '#f8fafc', face: 'shades_gold', aura: 'light'
  },
  akainu_ally: {
    body: 'buff', skin: '#ebba95', hair: '#171717', hairStyle: 'short',
    hat: 'marine_cap', coat: '#f8fafc', outfit: '#b91c1c', pants: '#f8fafc',
    shoes: '#18181b', face: 'stern', weapon: 'fist_magma', aura: 'fire'
  },
  kaido_ally: {
    body: 'buff', skin: '#e8b48a', hair: '#171717', hairStyle: 'horned_wild',
    coat: '#581c87', outfit: '#e8b48a', belt: '#eab308', pants: '#1e293b',
    shoes: '#18181b', face: 'mustache_long', weapon: 'kanabo', aura: 'haki'
  },
  yamato_ally: {
    skin: '#f7d0b5', hair: '#e2e8f0', hairStyle: 'horned_yamato',
    outfit: '#f8fafc', belt: '#7e22ce', pants: '#dc2626',
    shoes: '#78350f', weapon: 'kanabo', aura: 'ice'
  },

  // --- Story Named Enemies / Elites / Bosses ---
  morgan: {
    body: 'buff', skin: '#e8b48a', hair: '#f8fafc', hairStyle: 'flat_top',
    outfit: '#f8fafc', pants: '#1e3a8a', shoes: '#18181b', face: 'iron_jaw', weapon: 'axe_hand'
  },
  kuro: {
    body: 'tall', skin: '#f1c29b', hair: '#171717', hairStyle: 'slick',
    outfit: '#18181b', shirt: '#f8fafc', pants: '#18181b', shoes: '#09090b',
    face: 'glasses', weapon: 'cat_claws'
  },
  siam: {
    skin: '#ebba95', hair: '#475569', hairStyle: 'spiky',
    hat: 'cat_ears', outfit: '#15803d', pants: '#1e293b', shoes: '#18181b', weapon: 'claws'
  },
  butchie: {
    body: 'buff', skin: '#e6ae84', hair: '#334155', hairStyle: 'messy',
    outfit: '#2563eb', pants: '#1e293b', shoes: '#18181b', weapon: 'fist'
  },
  don_krieg: {
    body: 'buff', skin: '#e8b48a', hair: '#64748b', hairStyle: 'side_crest',
    outfit: '#eab308', coat: '#475569', pants: '#334155', shoes: '#78350f', weapon: 'battle_spear'
  },
  gin_enemy: { alias: 'gin' },
  nezumi: {
    skin: '#f0be96', hair: '#171717', hairStyle: 'short',
    hat: 'mouse_cap', outfit: '#f8fafc', pants: '#1e3a8a', shoes: '#1c1917',
    face: 'whiskers', weapon: 'pistol'
  },
  kuroobi: {
    body: 'buff', skin: '#93c5fd', hair: '#171717', hairStyle: 'braids',
    outfit: '#f8fafc', pants: '#1e293b', belt: '#18181b', shoes: '#451a03', weapon: 'fist'
  },
  choo: {
    skin: '#f5d0a9', hair: '#171717', hairStyle: 'bandana_green',
    outfit: '#ea580c', pants: '#1e3a8a', shoes: '#451a03', weapon: 'water_shot'
  },
  hatchan: {
    body: 'buff', skin: '#fca5a5', hair: '#9a3412', hairStyle: 'octopus_spikes',
    outfit: '#334155', pants: '#1e293b', shoes: '#451a03', weapon: 'twin_blades'
  },
  mr9: {
    skin: '#f1c29b', hair: '#1e3a8a', hairStyle: 'short',
    hat: 'crown_gold', outfit: '#db2777', pants: '#4c1d95', shoes: '#1c1917', weapon: 'bat'
  },
  miss_monday: {
    body: 'buff', skin: '#a1623b', hair: '#1e293b', hairStyle: 'nun_veil',
    outfit: '#1e293b', pants: '#334155', shoes: '#18181b', weapon: 'knuckles'
  },
  mr8: {
    body: 'buff', skin: '#ebba95', hair: '#92400e', hairStyle: 'curls_cannon',
    outfit: '#facc15', coat: '#78350f', pants: '#1e293b', shoes: '#451a03', weapon: 'bazooka'
  },
  miss_valentine: {
    skin: '#f7d0b5', hair: '#fde047', hairStyle: 'bob',
    hat: 'beret_green', outfit: '#eab308', pants: '#f8fafc', shoes: '#ca8a04', weapon: 'umbrella'
  },
  mr5: {
    body: 'tall', skin: '#a1623b', hair: '#171717', hairStyle: 'dreads',
    coat: '#92400e', outfit: '#f97316', pants: '#f8fafc', shoes: '#1c1917',
    face: 'shades', weapon: 'pistol', aura: 'fire'
  },
  miss_goldenweek: {
    body: 'tiny', skin: '#f7d0b5', hair: '#92400e', hairStyle: 'pigtails',
    hat: 'straw_hat', outfit: '#dc2626', pants: '#1e3a8a', shoes: '#78350f', weapon: 'staff'
  },
  dorry_enemy: {
    body: 'buff', skin: '#e8b48a', hair: '#1e293b', hairStyle: 'long',
    hat: 'viking_helm', outfit: '#dc2626', coat: '#78350f', pants: '#451a03',
    shoes: '#292524', face: 'giant_beard', weapon: 'giant_sword'
  },
  mr3: {
    skin: '#f5cbb0', hair: '#171717', hairStyle: 'candle_3',
    outfit: '#3b82f6', pants: '#1e3a8a', shoes: '#1c1917', face: 'glasses', weapon: 'wax'
  },
  chess: {
    body: 'tall', skin: '#ebba95', hair: '#2563eb', hairStyle: 'spiky',
    outfit: '#1e293b', cape: '#7e22ce', pants: '#334155', shoes: '#18181b', weapon: 'bow'
  },
  kuromarimo: {
    body: 'buff', skin: '#deb28d', hair: '#171717', hairStyle: 'afro',
    outfit: '#92400e', pants: '#451a03', shoes: '#18181b', weapon: 'fist'
  },
  chessmarimo: {
    body: 'buff', skin: '#e8b48a', hair: '#171717', hairStyle: 'afro',
    outfit: '#7e22ce', pants: '#1e293b', shoes: '#18181b', weapon: 'axe'
  },
  wapol: {
    body: 'buff', skin: '#f1c29b', hair: '#1e293b', hairStyle: 'short',
    hat: 'crown_gold', coat: '#f8fafc', outfit: '#7e22ce', pants: '#4c1d95',
    shoes: '#18181b', face: 'iron_jaw', weapon: 'cannon'
  },
  masira: {
    body: 'buff', skin: '#d99e73', hair: '#78350f', hairStyle: 'wild',
    outfit: '#ef4444', pants: '#1e3a8a', shoes: '#451a03', weapon: 'fist'
  },
  shoujou: {
    body: 'buff', skin: '#e8b48a', hair: '#22c55e', hairStyle: 'wild_green',
    outfit: '#ea580c', pants: '#451a03', shoes: '#1c1917', weapon: 'shout'
  },
  sarquiss: {
    skin: '#f0be96', hair: '#38bdf8', hairStyle: 'slick',
    coat: '#f8fafc', outfit: '#7c3aed', pants: '#1e293b', shoes: '#18181b',
    face: 'shades', weapon: 'kukri'
  },
  bellamy: {
    body: 'tall', skin: '#f1c29b', hair: '#facc15', hairStyle: 'short',
    outfit: '#f1c29b', coat: '#ec4899', pants: '#22c55e', shoes: '#1c1917', weapon: 'fist'
  },
  satori: {
    body: 'buff', skin: '#f4c29a', hair: '#f97316', hairStyle: 'wings_hat',
    outfit: '#f97316', pants: '#9a3412', shoes: '#451a03', face: 'shades', weapon: 'dial'
  },
  gedatsu: {
    skin: '#d99e73', hair: '#78350f', hairStyle: 'horned_spikes',
    outfit: '#eab308', pants: '#854d0e', shoes: '#451a03', weapon: 'fist'
  },
  shura: {
    skin: '#ebba95', hair: '#171717', hairStyle: 'goggles',
    hat: 'aviator', outfit: '#dc2626', pants: '#1e293b', shoes: '#18181b', weapon: 'spear'
  },
  ohm: {
    body: 'tall', skin: '#f0be96', hair: '#171717', hairStyle: 'bald',
    outfit: '#f8fafc', pants: '#334155', shoes: '#18181b', face: 'shades', weapon: 'cloud_sword'
  },
  zambai: {
    body: 'buff', skin: '#e8b48a', hair: '#facc15', hairStyle: 'mohawk',
    outfit: '#1e3a8a', pants: '#334155', shoes: '#18181b', face: 'shades', weapon: 'bazooka'
  },
  kalifa_enemy: {
    skin: '#f7d0b5', hair: '#fde047', hairStyle: 'long_blonde',
    outfit: '#18181b', pants: '#09090b', shoes: '#09090b', face: 'glasses', weapon: 'whip', aura: 'bubbles'
  },
  kaku_w7: {
    skin: '#f1c29b', hair: '#171717', hairStyle: 'short',
    hat: 'cap_black', outfit: '#f97316', pants: '#18181b', shoes: '#09090b',
    face: 'long_nose', weapon: 'twin_blades'
  },
  kaku_cp9: {
    skin: '#d97706', hair: '#171717', hairStyle: 'short',
    hat: 'cap_black', outfit: '#18181b', pants: '#18181b', shoes: '#09090b',
    face: 'long_nose', weapon: 'twin_blades'
  },
  blueno: {
    body: 'buff', skin: '#ebba95', hair: '#171717', hairStyle: 'bull_horns',
    outfit: '#18181b', shirt: '#f8fafc', pants: '#18181b', shoes: '#09090b', weapon: 'fist'
  },
  fukurou: {
    body: 'buff', skin: '#f4c7a3', hair: '#22c55e', hairStyle: 'bald_green',
    outfit: '#18181b', shirt: '#f8fafc', pants: '#18181b', shoes: '#09090b', face: 'zipper', weapon: 'fist'
  },
  kumadori: {
    body: 'tall', skin: '#f8fafc', hair: '#dc2626', hairStyle: 'wild_kabuki',
    outfit: '#18181b', coat: '#be123c', pants: '#18181b', shoes: '#78350f', weapon: 'staff'
  },
  jabra: {
    body: 'buff', skin: '#78716c', hair: '#171717', hairStyle: 'wolf_ears',
    outfit: '#18181b', pants: '#18181b', shoes: '#09090b', face: 'fangs', weapon: 'claw_dark'
  },
  absalom: {
    body: 'buff', skin: '#ebba95', hair: '#d97706', hairStyle: 'lion_mane',
    outfit: '#78350f', pants: '#451a03', shoes: '#18181b', weapon: 'bazooka'
  },
  ryuma: {
    body: 'skeleton', skin: '#e2e8f0', hair: '#f8fafc', hairStyle: 'topknot',
    outfit: '#1e3a8a', pants: '#0f172a', shoes: '#451a03', weapon: 'katana_purple'
  },
  oars: {
    body: 'buff', skin: '#dc2626', hair: '#facc15', hairStyle: 'horned_oars',
    outfit: '#dc2626', pants: '#78350f', belt: '#eab308', shoes: '#451a03', weapon: 'fist', aura: 'shadow'
  },

  // --- New World / Grand Line Named Rivals ---
  sandersonia: {
    body: 'tall', skin: '#f5cbb0', hair: '#16a34a', hairStyle: 'wild_green',
    outfit: '#15803d', pants: '#14532d', shoes: '#18181b', weapon: 'fist'
  },
  marigold: {
    body: 'buff', skin: '#f5cbb0', hair: '#ea580c', hairStyle: 'long_wavy',
    outfit: '#c2410c', pants: '#7c2d12', shoes: '#18181b', weapon: 'spear', aura: 'fire'
  },
  minotaurus: {
    body: 'buff', skin: '#a8a29e', hair: '#292524', hairStyle: 'horned_wild',
    outfit: '#f8fafc', pants: '#44403c', shoes: '#1c1917', weapon: 'mace'
  },
  vice_admiral_momonga: {
    body: 'tall', skin: '#ebba95', hair: '#171717', hairStyle: 'mohawk',
    coat: '#f8fafc', outfit: '#1e3a8a', pants: '#1e293b', shoes: '#0f172a', weapon: 'katana'
  },
  x_drake_enemy: {
    body: 'tall', skin: '#ebba95', hair: '#dc2626', hairStyle: 'short',
    hat: 'pirate_plume', coat: '#1e1b4b', outfit: '#7f1d1d', pants: '#1e293b',
    shoes: '#09090b', face: 'shades', weapon: 'axe'
  },
  vander_decken: {
    body: 'tall', skin: '#f1c29b', hair: '#171717', hairStyle: 'short',
    hat: 'cowboy_orange', coat: '#eab308', outfit: '#15803d', pants: '#14532d',
    shoes: '#451a03', weapon: 'axe'
  },
  hyozo: {
    body: 'tall', skin: '#93c5fd', hair: '#171717', hairStyle: 'wild_spiky',
    coat: '#1e293b', outfit: '#0284c7', pants: '#7c2d12', shoes: '#1c1917',
    face: 'shades', weapon: 'katana_purple'
  },
  wadatsumi: {
    body: 'buff', skin: '#e2e8f0', hair: '#1e293b', hairStyle: 'topknot',
    outfit: '#f8fafc', pants: '#1e3a8a', belt: '#dc2626', shoes: '#451a03', weapon: 'fist'
  },
  monet: {
    skin: '#f8fafc', hair: '#4ade80', hairStyle: 'long_wavy',
    outfit: '#86efac', coat: '#f8fafc', pants: '#38bdf8', shoes: '#0284c7',
    face: 'glasses', weapon: 'spear', aura: 'ice'
  },
  vergo: {
    body: 'tall', skin: '#ebba95', hair: '#171717', hairStyle: 'short',
    coat: '#f8fafc', outfit: '#cbd5e1', pants: '#f8fafc', shoes: '#78350f',
    face: 'shades', weapon: 'staff', aura: 'haki'
  },
  diamante: {
    body: 'tall', skin: '#f1c29b', hair: '#facc15', hairStyle: 'wild',
    hat: 'crown_gold', coat: '#dc2626', outfit: '#991b1b', pants: '#7f1d1d',
    shoes: '#1c1917', weapon: 'katana'
  },
  trebol: {
    body: 'buff', skin: '#e2e8f0', hair: '#171717', hairStyle: 'long_black',
    coat: '#38bdf8', outfit: '#0369a1', pants: '#1e293b', shoes: '#0f172a',
    face: 'shades', weapon: 'staff_gold'
  },
  pica: {
    body: 'buff', skin: '#94a3b8', hair: '#64748b', hairStyle: 'short',
    hat: 'helmet_steel', outfit: '#64748b', coat: '#475569', pants: '#334155',
    shoes: '#1e293b', weapon: 'katana'
  },
  sheepshead: {
    skin: '#e8b48a', hair: '#171717', hairStyle: 'horned_wild',
    outfit: '#78350f', pants: '#1e293b', shoes: '#0f172a', weapon: 'katana'
  },
  ginrummy: {
    skin: '#f5cbb0', hair: '#f472b6', hairStyle: 'long_wavy',
    outfit: '#1e293b', coat: '#475569', pants: '#0f172a', shoes: '#18181b', weapon: 'fist'
  },
  jack_drought: {
    body: 'buff', skin: '#d99e73', hair: '#facc15', hairStyle: 'horned_wild',
    coat: '#334155', outfit: '#18181b', pants: '#292524', shoes: '#0f172a',
    face: 'iron_jaw', weapon: 'twin_blades'
  },
  perospero: {
    body: 'tall', skin: '#f5cbb0', hair: '#f97316', hairStyle: 'short',
    hat: 'tophat', coat: '#eab308', outfit: '#a16207', pants: '#7c2d12',
    shoes: '#451a03', weapon: 'cane_sword'
  },
  cracker: {
    body: 'buff', skin: '#ebba95', hair: '#a855f7', hairStyle: 'spiky',
    coat: '#7e22ce', outfit: '#eab308', pants: '#4c1d95', shoes: '#18181b', weapon: 'katana'
  },
  smoothie: {
    body: 'tall', skin: '#f5cbb0', hair: '#f8fafc', hairStyle: 'long_silver',
    coat: '#be185d', outfit: '#9d174d', pants: '#4a044e', shoes: '#18181b', weapon: 'katana'
  },
  who_s_who: {
    body: 'tall', skin: '#e8b48a', hair: '#ec4899', hairStyle: 'wild',
    hat: 'helmet_steel', coat: '#7f1d1d', outfit: '#18181b', pants: '#1e293b',
    shoes: '#09090b', weapon: 'katana'
  },
  queen_plague: {
    body: 'buff', skin: '#e8b48a', hair: '#facc15', hairStyle: 'ponytail_long',
    outfit: '#dc2626', pants: '#18181b', belt: '#eab308', shoes: '#0f172a',
    face: 'shades', weapon: 'bazooka'
  },
  king_wildfire: {
    body: 'tall', skin: '#18181b', hair: '#f8fafc', hairStyle: 'short',
    coat: '#18181b', outfit: '#27272a', pants: '#09090b', shoes: '#09090b',
    face: 'shades_red', weapon: 'katana', aura: 'fire'
  },
  saturn: {
    body: 'buff', skin: '#f1c29b', hair: '#e2e8f0', hairStyle: 'dreads',
    coat: '#18181b', outfit: '#334155', pants: '#0f172a', shoes: '#09090b',
    face: 'beard_white_scar', weapon: 'staff', aura: 'shadow'
  }
};

function buildGenericSoldierRecipe(entry) {
  const id = String(entry?.id || '');
  const role = String(entry?.role || '');
  const dmg = entry?.basicMove?.dmgKind || 'impact';

  let weapon = 'fist';
  if (id.includes('bazooka') || id.includes('cannon') || id.includes('demolisher')) weapon = 'bazooka';
  else if (id.includes('gun') || id.includes('pistol') || id.includes('rifle') || id.includes('shooter') || role === 'Atirador') weapon = 'pistol';
  else if (id.includes('halberd') || id.includes('spear') || id.includes('polearm') || id.includes('naginata') || id.includes('striker')) weapon = 'spear';
  else if (id.includes('axe')) weapon = 'axe';
  else if (id.includes('sword') || id.includes('saber') || id.includes('slasher') || id.includes('blade') || role === 'Espadachim' || dmg === 'slash') weapon = 'katana';

  // Faction color schemes
  if (id.startsWith('marine_') || id.startsWith('navy_') || id.startsWith('el_')) {
    return {
      skin: '#efc098', hair: '#334155', hairStyle: 'short',
      hat: 'marine_cap', outfit: '#f8fafc', pants: '#1e3a8a', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('buggy_')) {
    return {
      skin: '#ebba95', hair: '#991b1b', hairStyle: 'short',
      hat: 'bandana_red', outfit: '#dc2626', shirt: '#f8fafc', pants: '#451a03', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('blackcat_')) {
    return {
      skin: '#f0be96', hair: '#1f2937', hairStyle: 'short',
      hat: 'cat_ears', outfit: '#1f2937', pants: '#111827', shoes: '#09090b', weapon
    };
  }
  if (id.startsWith('krieg_')) {
    return {
      skin: '#deb28d', hair: '#475569', hairStyle: 'short',
      hat: 'helmet_steel', outfit: '#64748b', pants: '#334155', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('fishman_')) {
    return {
      skin: '#60a5fa', hair: '#1e1b4b', hairStyle: 'spiky',
      outfit: '#ea580c', pants: '#1e3a8a', shoes: '#451a03', weapon
    };
  }
  if (id.startsWith('bw_')) {
    return {
      skin: '#ebba95', hair: '#1e293b', hairStyle: 'short',
      hat: 'bandana_white', outfit: '#4338ca', pants: '#1e1b4b', shoes: '#0f172a', weapon
    };
  }
  if (id.startsWith('drum_')) {
    return {
      skin: '#f4c7a3', hair: '#475569', hairStyle: 'short',
      hat: 'ushanka', outfit: '#7c2d12', coat: '#f8fafc', pants: '#334155', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('jaya_')) {
    return {
      skin: '#e8b48a', hair: '#78350f', hairStyle: 'messy',
      outfit: '#b45309', pants: '#1e293b', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('skypiea_')) {
    return {
      skin: '#f1c29b', hair: '#f8fafc', hairStyle: 'wings_hat',
      hat: 'beret_white', outfit: id.includes('red') ? '#dc2626' : id.includes('blue') ? '#2563eb' : '#16a34a',
      pants: '#f8fafc', shoes: '#451a03', weapon
    };
  }
  if (id.startsWith('w7_')) {
    return {
      skin: '#ebba95', hair: '#171717', hairStyle: 'short',
      hat: 'cap_black', outfit: '#f97316', pants: '#1e293b', shoes: '#18181b', weapon
    };
  }
  if (id.startsWith('tb_')) {
    return {
      skin: '#94a3b8', hair: '#475569', hairStyle: 'messy',
      outfit: '#334155', coat: '#1e293b', pants: '#0f172a', shoes: '#09090b',
      face: 'zombie', weapon
    };
  }
  return {
    skin: '#ebba95', hair: '#78350f', hairStyle: 'messy',
    hat: 'bandana_red', outfit: '#991b1b', pants: '#334155', shoes: '#18181b', weapon
  };
}

function resolveRecipe(entry) {
  const id = entry?.id || '';
  let spec = NAMED_RECIPES[id];
  if (spec && spec.alias) {
    spec = NAMED_RECIPES[spec.alias];
  }
  return spec || buildGenericSoldierRecipe(entry);
}

function renderAuraLayer(aura) {
  if (!aura) return '';
  if (aura === 'fire') {
    return (
      px(3, 10, '#f97316') + px(2, 14, '#ef4444') + px(20, 12, '#f97316') +
      px(21, 9, '#facc15') + px(4, 22, '#ef4444') + px(19, 20, '#facc15')
    );
  }
  if (aura === 'lightning') {
    return (
      hexRect(2, 11, 2, 1, '#38bdf8') + px(1, 12, '#bae6fd') +
      hexRect(20, 13, 2, 1, '#38bdf8') + px(21, 14, '#bae6fd') + px(4, 21, '#facc15')
    );
  }
  if (aura === 'smoke') {
    return (
      hexRect(2, 14, 2, 2, '#cbd5e1') + hexRect(20, 11, 2, 2, '#94a3b8') + px(3, 20, '#e2e8f0')
    );
  }
  if (aura === 'ice') {
    return (
      px(2, 12, '#7dd3fc') + px(3, 13, '#e0f2fe') + px(21, 14, '#7dd3fc') + px(20, 19, '#bae6fd')
    );
  }
  if (aura === 'phoenix') {
    return (
      hexRect(2, 12, 2, 3, '#38bdf8') + hexRect(20, 12, 2, 3, '#38bdf8') + px(3, 10, '#facc15') + px(20, 10, '#facc15')
    );
  }
  if (aura === 'haki' || aura === 'quake' || aura === 'shadow') {
    const c1 = aura === 'quake' ? '#e2e8f0' : aura === 'shadow' ? '#a855f7' : '#ef4444';
    const c2 = aura === 'quake' ? '#38bdf8' : '#7e22ce';
    return px(2, 11, c1) + px(21, 11, c1) + px(3, 18, c2) + px(20, 18, c2);
  }
  if (aura === 'hearts' || aura === 'petals' || aura === 'ghosts') {
    const c = aura === 'ghosts' ? '#f8fafc' : aura === 'hearts' ? '#f43f5e' : '#f472b6';
    return hexRect(2, 11, 2, 2, c) + px(21, 14, c) + px(3, 19, c);
  }
  if (aura === 'light') {
    return px(2, 10, '#fef08a') + px(21, 12, '#facc15') + px(4, 22, '#fef08a');
  }
  if (aura === 'strings' || aura === 'room' || aura === 'bubbles') {
    const c = aura === 'room' ? '#38bdf8' : aura === 'bubbles' ? '#e0f2fe' : '#f8fafc';
    return px(2, 13, c) + px(21, 12, c) + px(20, 20, c);
  }
  return '';
}

function renderWeaponLayer(weapon, isBuff) {
  const rx = isBuff ? 18 : 17;
  if (weapon === 'three_swords' || weapon === 'katana' || weapon === 'katana_purple' || weapon === 'ace_cutlass' || weapon === 'gryphon') {
    const blade = weapon === 'katana_purple' ? '#c084fc' : '#e2e8f0';
    let out =
      hexRect(rx, 10, 1, 7, blade) + hexRect(rx, 9, 1, 1, '#f8fafc') +
      hexRect(rx - 1, 17, 3, 1, '#eab308') + hexRect(rx, 18, 1, 2, '#1c1917');
    if (weapon === 'three_swords') {
      out += hexRect(3, 11, 1, 7, '#e2e8f0') + hexRect(2, 17, 3, 1, '#eab308');
    }
    return out;
  }
  if (weapon === 'yoru') {
    return (
      hexRect(18, 6, 2, 14, '#0f172a') + hexRect(18, 6, 1, 13, '#334155') +
      hexRect(16, 13, 6, 1, '#eab308') + hexRect(18, 12, 2, 3, '#38bdf8')
    );
  }
  if (weapon === 'bisento' || weapon === 'spear' || weapon === 'battle_spear') {
    return (
      hexRect(rx + 1, 6, 1, 18, '#78350f') +
      hexRect(rx, 4, 2, 4, '#e2e8f0') + hexRect(rx + 2, 4, 1, 2, '#f8fafc')
    );
  }
  if (weapon === 'kanabo') {
    return hexRect(rx, 8, 2, 11, '#334155') + px(rx, 9, '#f8fafc') + px(rx + 1, 12, '#f8fafc') + px(rx, 15, '#f8fafc');
  }
  if (weapon === 'clima_tact' || weapon === 'staff' || weapon === 'staff_gold' || weapon === 'jitte') {
    const col = weapon === 'staff_gold' ? '#facc15' : weapon === 'jitte' ? '#94a3b8' : '#38bdf8';
    return hexRect(rx, 9, 1, 13, col) + hexRect(rx - 1, 8, 3, 2, weapon === 'clima_tact' ? '#ef4444' : '#eab308');
  }
  if (weapon === 'pistol') {
    return hexRect(rx, 16, 3, 2, '#475569') + hexRect(rx, 18, 1, 2, '#78350f');
  }
  if (weapon === 'bazooka' || weapon === 'cannon') {
    return hexRect(rx - 2, 11, 5, 3, '#334155') + hexRect(rx + 2, 11, 1, 3, '#0f172a');
  }
  if (weapon === 'slingshot') {
    return hexRect(rx, 13, 1, 5, '#78350f') + px(rx - 1, 12, '#78350f') + px(rx + 1, 12, '#78350f');
  }
  if (weapon === 'mace') {
    return hexRect(rx, 11, 1, 7, '#78350f') + hexRect(rx - 1, 9, 3, 3, '#475569');
  }
  if (weapon === 'axe' || weapon === 'axe_hand') {
    return hexRect(rx, 12, 1, 8, '#78350f') + hexRect(rx + 1, 11, 2, 4, '#cbd5e1');
  }
  if (weapon === 'kiribachi') {
    return hexRect(rx, 7, 2, 11, '#94a3b8') + px(rx + 2, 8, '#e2e8f0') + px(rx + 2, 11, '#e2e8f0') + px(rx + 2, 14, '#e2e8f0');
  }
  if (weapon === 'gold_hook') {
    return hexRect(rx, 16, 2, 3, '#facc15') + px(rx + 1, 15, '#eab308');
  }
  if (weapon === 'umbrella') {
    return hexRect(rx, 10, 1, 10, '#f8fafc') + hexRect(rx - 2, 7, 5, 3, '#be185d');
  }
  if (weapon === 'cane_sword') {
    return hexRect(rx, 14, 1, 11, '#7c3aed') + hexRect(rx - 1, 14, 2, 1, '#eab308');
  }
  if (weapon === 'barrier_shield' || weapon === 'pearl_shield') {
    const col = weapon === 'barrier_shield' ? '#34d399' : '#e2e8f0';
    return hexRect(rx, 13, 2, 7, col);
  }
  if (weapon === 'fist_red' || weapon === 'fist_fire' || weapon === 'fist_magma' || weapon === 'blue_flame' || weapon === 'water_fist') {
    const c = weapon === 'blue_flame' || weapon === 'water_fist' ? '#38bdf8' : '#f97316';
    return hexRect(rx, 16, 2, 2, c) + px(rx + 1, 15, '#facc15');
  }
  return '';
}

function renderHairAndHat(spec, headX, headY, headW) {
  let svg = '';
  const hx = headX;
  const hy = headY;
  const hc = spec.hair || '#1c1917';
  const style = spec.hairStyle || 'short';

  // Long hair behind head
  if (style === 'long_wavy' || style === 'long_black' || style === 'long_blonde' || style === 'long_silver' || style === 'ponytail_long' || style === 'horned_yamato' || style === 'horned_wild' || style === 'twin_drills') {
    svg += hexRect(hx - 1, hy + 2, headW + 2, 8, hc);
  } else if (style === 'afro' || style === 'afro_green') {
    svg += hexRect(hx - 2, hy - 3, headW + 4, 8, hc);
  } else if (style === 'pineapple') {
    svg += hexRect(hx + 2, hy - 3, 4, 3, hc) + px(hx + 3, hy - 4, hc);
  } else if (style === 'pompadour') {
    svg += hexRect(hx + 1, hy - 3, headW - 1, 4, hc) + hexRect(hx + headW - 1, hy - 2, 2, 2, hc);
  }

  // Hair top bangs
  if (style !== 'bald' && style !== 'none') {
    svg += hexRect(hx, hy - 1, headW, 2, hc);
    if (style === 'spiky' || style === 'wild_spiky' || style === 'messy' || style === 'wild') {
      svg += px(hx, hy - 2, hc) + px(hx + 3, hy - 2, hc) + px(hx + headW - 1, hy - 2, hc);
    } else if (style === 'side_bangs') {
      svg += hexRect(hx, hy + 1, 3, 3, hc);
    } else if (style === 'crest_green') {
      svg += hexRect(hx + 2, hy - 3, 3, 3, hc);
    }
  }

  // Horns
  if (style.startsWith('horned')) {
    const hCol = style === 'horned_red' ? '#dc2626' : '#f8fafc';
    svg += hexRect(hx - 1, hy - 2, 2, 3, hCol) + hexRect(hx + headW - 1, hy - 2, 2, 3, hCol);
  }

  // Hats
  const hat = spec.hat || '';
  if (hat === 'straw_hat') {
    svg += hexRect(hx - 2, hy, headW + 4, 2, '#facc15');
    svg += hexRect(hx, hy - 2, headW, 2, '#eab308');
    svg += hexRect(hx, hy - 1, headW, 1, '#dc2626');
  } else if (hat === 'chopper_pink') {
    svg += hexRect(hx - 1, hy - 2, headW + 2, 3, '#f472b6');
    svg += hexRect(hx - 2, hy, headW + 4, 1, '#ec4899');
    svg += px(hx - 2, hy - 2, '#78350f') + px(hx + headW + 1, hy - 2, '#78350f');
    svg += hexRect(hx + 3, hy - 1, 2, 1, '#f8fafc');
  } else if (hat === 'bandana_green' || hat === 'bandana_white' || hat === 'bandana_red' || hat === 'bandana_black') {
    const bCol = hat === 'bandana_green' ? '#166534' : hat === 'bandana_white' ? '#f8fafc' : hat === 'bandana_black' ? '#18181b' : '#dc2626';
    svg += hexRect(hx, hy - 1, headW, 2, bCol);
  } else if (hat === 'marine_cap' || hat === 'marine_bandana') {
    svg += hexRect(hx, hy - 2, headW, 3, '#f8fafc');
    svg += hexRect(hx - 1, hy, headW + 1, 1, '#1e3a8a');
  } else if (hat === 'chef_hat') {
    svg += hexRect(hx + 1, hy - 6, headW - 2, 6, '#f8fafc');
    svg += hexRect(hx, hy - 1, headW, 1, '#cbd5e1');
  } else if (hat === 'tophat' || hat === 'tophat_crown' || hat === 'tophat_goggles') {
    svg += hexRect(hx - 1, hy, headW + 2, 1, '#18181b');
    svg += hexRect(hx + 1, hy - 4, headW - 2, 4, '#18181b');
    svg += hexRect(hx + 1, hy - 1, headW - 2, 1, hat === 'tophat_goggles' ? '#38bdf8' : '#eab308');
  } else if (hat === 'pirate_plume' || hat === 'pirate_jolly' || hat === 'captain_hat_red' || hat === 'mihawk_plume') {
    const hCol = hat === 'captain_hat_red' ? '#dc2626' : '#18181b';
    svg += hexRect(hx - 2, hy, headW + 4, 1, hCol);
    svg += hexRect(hx, hy - 3, headW, 3, hCol);
    svg += hexRect(hx + 2, hy - 2, headW - 4, 1, hat === 'mihawk_plume' ? '#f8fafc' : '#eab308');
  } else if (hat === 'cowboy_purple' || hat === 'cowboy_orange') {
    const cCol = hat === 'cowboy_orange' ? '#ea580c' : '#7e22ce';
    svg += hexRect(hx - 2, hy, headW + 4, 1, cCol);
    svg += hexRect(hx + 1, hy - 2, headW - 2, 2, cCol);
  } else if (hat === 'goggles_green' || hat === 'goggles_gold') {
    svg += hexRect(hx, hy - 1, headW, 2, '#15803d');
    svg += hexRect(hx + 1, hy - 1, 2, 2, '#facc15') + hexRect(hx + 4, hy - 1, 2, 2, '#facc15');
  } else if (hat === 'crown' || hat === 'crown_gold') {
    svg += hexRect(hx + 1, hy - 3, headW - 2, 2, '#facc15');
    svg += px(hx + 1, hy - 4, '#ef4444') + px(hx + headW - 2, hy - 4, '#ef4444');
  } else if (hat === 'spotted_hat') {
    svg += hexRect(hx - 1, hy - 2, headW + 2, 3, '#f8fafc');
    svg += px(hx, hy - 1, '#18181b') + px(hx + 3, hy - 2, '#18181b') + px(hx + 6, hy - 1, '#18181b');
  } else if (hat === 'ushanka' || hat === 'helmet_steel' || hat === 'viking_helm') {
    const uCol = hat === 'ushanka' ? '#b45309' : '#64748b';
    svg += hexRect(hx - 1, hy - 2, headW + 2, 3, uCol);
    if (hat === 'viking_helm') {
      svg += hexRect(hx - 2, hy - 3, 1, 2, '#f8fafc') + hexRect(hx + headW + 1, hy - 3, 1, 2, '#f8fafc');
    }
  } else if (hat === 'cat_ears') {
    svg += px(hx, hy - 2, '#1f2937') + px(hx + headW - 1, hy - 2, '#1f2937');
  } else if (hat === 'sleep_mask') {
    svg += hexRect(hx, hy - 1, headW, 2, '#22c55e');
  }

  return svg;
}

function renderFaceDetails(spec, headX, headY, headW) {
  let svg = '';
  const eyeY = headY + 3;
  const eyeLeft = headX + 2;
  const eyeRight = headX + headW - 3;
  const face = spec.face || '';

  // Eyes / Glasses / Shades
  if (face === 'shades' || face === 'shades_red' || face === 'shades_gold' || face === 'heart_glasses') {
    const shadeCol = face === 'shades_red' ? '#dc2626' : face === 'shades_gold' ? '#ca8a04' : face === 'heart_glasses' ? '#ec4899' : '#09090b';
    svg += hexRect(eyeLeft - 1, eyeY, 3, 2, shadeCol);
    svg += hexRect(eyeRight - 1, eyeY, 3, 2, shadeCol);
    svg += hexRect(eyeLeft + 2, eyeY, Math.max(1, eyeRight - eyeLeft - 2), 1, '#18181b');
  } else if (spec.body === 'skeleton') {
    svg += hexRect(eyeLeft, eyeY, 2, 2, '#09090b') + hexRect(eyeRight, eyeY, 2, 2, '#09090b');
    svg += hexRect(headX + 2, headY + 6, headW - 4, 1, '#cbd5e1');
  } else {
    svg += hexRect(eyeLeft, eyeY, 1, 2, '#0f172a') + hexRect(eyeRight, eyeY, 1, 2, '#0f172a');
    if (face === 'glasses' || face === 'beard_glasses_scar') {
      svg += px(eyeLeft - 1, eyeY, '#93c5fd') + px(eyeRight + 1, eyeY, '#93c5fd');
    }
  }

  // Signature facial features
  if (face === 'luffy_scar') {
    svg += hexRect(eyeLeft, eyeY + 2, 2, 1, '#7f1d1d');
  } else if (face === 'eye_scar' || face === 'shanks_scar' || face === 'croc_scar' || face === 'beard_glasses_scar') {
    svg += hexRect(eyeLeft, eyeY - 1, 1, 3, '#991b1b');
  } else if (face === 'burn_scar') {
    svg += hexRect(eyeLeft - 1, eyeY - 1, 2, 3, '#b91c1c');
  } else if (face === 'red_nose') {
    svg += hexRect(headX + 3, eyeY + 1, 2, 2, '#ef4444');
  } else if (face === 'blue_nose') {
    svg += hexRect(headX + 3, eyeY + 1, 2, 1, '#2563eb');
  } else if (face === 'long_nose') {
    svg += hexRect(headX + headW - 1, eyeY + 1, 3, 1, spec.skin || '#e0a97d');
  } else if (face === 'saw_nose') {
    svg += hexRect(headX + headW - 1, eyeY + 1, 3, 1, '#60a5fa') + px(headX + headW + 1, eyeY, '#e2e8f0');
  } else if (face === 'wb_mustache') {
    svg += hexRect(headX, eyeY + 2, headW, 2, '#f8fafc') + px(headX - 1, eyeY + 1, '#f8fafc') + px(headX + headW, eyeY + 1, '#f8fafc');
  } else if (face === 'mustache_blonde' || face === 'mustache_dark' || face === 'mustache_long') {
    const mCol = face === 'mustache_blonde' ? '#eab308' : '#18181b';
    svg += hexRect(headX + 1, eyeY + 2, headW - 2, 1, mCol);
  } else if (face === 'beard_dark' || face === 'giant_beard' || face === 'beard_white_scar') {
    const bCol = face === 'beard_white_scar' ? '#f8fafc' : '#292524';
    svg += hexRect(headX + 1, headY + 5, headW - 2, 3, bCol);
  } else if (face === 'sanji_cigar' || face === 'cigars') {
    svg += hexRect(headX + headW - 2, eyeY + 2, 3, 1, '#f8fafc') + px(headX + headW + 1, eyeY + 2, '#f97316');
  } else if (face === 'iron_jaw') {
    svg += hexRect(headX + 1, headY + 5, headW - 2, 2, '#64748b');
  } else if (face === 'goatee') {
    svg += hexRect(headX + 3, headY + 6, 2, 1, '#18181b');
  }

  return svg;
}

function buildBodySvgElements(entry, variant) {
  const spec = resolveRecipe(entry);
  const body = spec.body || 'normal';
  const isBuff = body === 'buff';
  const isTiny = body === 'tiny';
  const isChest = body === 'chest';

  const skin = spec.skin || '#f1c29b';
  const outfit = spec.outfit || '#c92a2a';
  const shirt = spec.shirt || outfit;
  const coat = spec.coat || spec.cape || null;
  const pants = spec.pants || '#1e293b';
  const shoes = spec.shoes || '#18181b';

  const parts = [];

  if (variant === 'thumb') {
    const bg = TYPE_BG_PALETTE[entry?.type] || TYPE_BG_PALETTE.STR;
    parts.push(hexRect(2, 1, 20, 20, bg));
    parts.push(hexRect(2, 1, 20, 1, 'rgba(229, 179, 66, 0.25)'));
  }

  parts.push(renderAuraLayer(spec.aura));

  if (isTiny) {
    // Small chibi body (e.g. Chopper / Miss Goldenweek), feet at y=27
    const hx = 8;
    const hy = 9;
    const hw = 8;
    parts.push(hexRect(hx - 1, hy - 1, hw + 2, 9, O));
    parts.push(hexRect(hx, hy, hw, 7, skin));
    parts.push(renderFaceDetails(spec, hx, hy, hw));
    parts.push(renderHairAndHat(spec, hx, hy, hw));
    // Torso
    parts.push(hexRect(8, 17, 8, 6, O));
    parts.push(hexRect(9, 17, 6, 5, outfit));
    parts.push(hexRect(9, 22, 6, 2, pants));
    // Legs at y=24..27
    parts.push(hexRect(9, 24, 2, 3, shoes));
    parts.push(hexRect(13, 24, 2, 3, shoes));
    parts.push(renderWeaponLayer(spec.weapon, false));
    return parts.join('');
  }

  if (isChest) {
    // Gaimon inside treasure chest
    parts.push(hexRect(6, 12, 12, 12, O));
    parts.push(hexRect(7, 13, 10, 10, '#b45309'));
    parts.push(hexRect(7, 16, 10, 2, '#facc15'));
    parts.push(hexRect(8, 4, 8, 8, skin));
    parts.push(renderFaceDetails(spec, 8, 4, 8));
    parts.push(renderHairAndHat(spec, 8, 4, 8));
    parts.push(hexRect(8, 24, 3, 3, shoes));
    parts.push(hexRect(13, 24, 3, 3, shoes));
    return parts.join('');
  }

  // Normal / Tall / Buff / Skeleton proportions, feet flush at y = 27
  const torsoW = isBuff ? 10 : 8;
  const torsoX = isBuff ? 7 : 8;
  const torsoY = body === 'tall' ? 12 : 13;
  const torsoH = body === 'tall' ? 8 : 7;
  const headW = 8;
  const headX = 8;
  const headY = body === 'tall' ? 4 : 5;

  // Back coat/cape
  if (coat) {
    parts.push(hexRect(torsoX - 2, torsoY - 1, torsoW + 4, torsoH + 4, O));
    parts.push(hexRect(torsoX - 1, torsoY, torsoW + 2, torsoH + 2, coat));
  }

  // Legs + Feet anchored at y=27
  const legY = torsoY + torsoH;
  const legH = 27 - legY;
  parts.push(hexRect(torsoX, legY, torsoW, legH, O));
  parts.push(hexRect(torsoX + 1, legY, Math.floor(torsoW / 2) - 1, Math.max(1, legH - 2), pants));
  parts.push(hexRect(torsoX + Math.ceil(torsoW / 2), legY, Math.floor(torsoW / 2) - 1, Math.max(1, legH - 2), pants));
  parts.push(hexRect(torsoX + 1, 25, Math.floor(torsoW / 2) - 1, 2, shoes));
  parts.push(hexRect(torsoX + Math.ceil(torsoW / 2), 25, Math.floor(torsoW / 2) - 1, 2, shoes));

  // Torso outline + fill
  parts.push(hexRect(torsoX - 1, torsoY - 1, torsoW + 2, torsoH + 2, O));
  parts.push(hexRect(torsoX, torsoY, torsoW, torsoH, outfit));
  if (shirt && shirt !== outfit) {
    parts.push(hexRect(torsoX + 2, torsoY, torsoW - 4, torsoH - 1, shirt));
  }
  if (spec.belt) {
    parts.push(hexRect(torsoX, torsoY + torsoH - 2, torsoW, 1, spec.belt));
  }

  // Arms
  parts.push(hexRect(torsoX - 2, torsoY + 1, 2, 4, coat || outfit));
  parts.push(hexRect(torsoX - 2, torsoY + 5, 2, 2, skin));
  parts.push(hexRect(torsoX + torsoW, torsoY + 1, 2, 4, coat || outfit));
  parts.push(hexRect(torsoX + torsoW, torsoY + 5, 2, 2, skin));

  // Head
  parts.push(hexRect(headX - 1, headY - 1, headW + 2, 9, O));
  parts.push(hexRect(headX, headY, headW, 7, skin));
  parts.push(renderFaceDetails(spec, headX, headY, headW));
  parts.push(renderHairAndHat(spec, headX, headY, headW));

  // Held weapon / combat aura
  parts.push(renderWeaponLayer(spec.weapon, isBuff));

  return parts.join('');
}

export function getCharacterSpriteSvg(entry, variant = 'full') {
  const id = entry?.id || 'unknown';
  const type = entry?.type || 'STR';
  const key = `${id}:${type}:${variant}`;
  if (SPRITE_CACHE.has(key)) return SPRITE_CACHE.get(key);

  const isThumb = variant === 'thumb';
  const viewBox = isThumb ? '2 1 20 20' : '0 0 24 28';
  const w = isThumb ? 160 : 192;
  const h = isThumb ? 160 : 224;
  const body = buildBodySvgElements(entry, variant);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w}" height="${h}" shape-rendering="crispEdges">${body}</svg>`;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  SPRITE_CACHE.set(key, uri);
  return uri;
}

export const PNG_SPRITE_MAP = {
  // Straw Hats & Crew (Jump Ultimate Stars / Gigant Battle / Colosseum)
  luffy: 'luffy',
  zoro: 'zoro',
  sanji: 'sanji',
  nami: 'nami',
  usopp: 'usopp',
  chopper: 'chopper',
  nico_robin: 'nico_robin',
  miss_all_sunday: 'nico_robin',
  franky: 'franky',
  brook: 'brook',
  jinbe: 'jinbe',
  vivi: 'vivi',
  coby: 'coby',
  helmeppo_ally: 'helmeppo_ally',
  helmeppo: 'helmeppo_ally',
  gaimon: 'gaimon',
  alvida_smooth: 'alvida_smooth',
  alvida_iron: 'alvida_smooth',
  smoker_ally: 'smoker_ally',
  smoker_enemy: 'smoker_ally',
  tashigi: 'tashigi',
  tashigi_enemy: 'tashigi',
  yosaku: 'yosaku',
  johnny: 'johnny',
  zeff: 'zeff',
  patty: 'patty',
  carne: 'carne',
  fullbody_ally: 'fullbody_ally',
  gin: 'gin',
  gin_enemy: 'gin',
  higuma_ally: 'higuma_ally',
  higuma: 'higuma_ally',
  mohji_ally: 'mohji_ally',
  mohji_richie: 'mohji_ally',
  cabaji_ally: 'cabaji_ally',
  cabaji: 'cabaji_ally',
  django_ally: 'django_ally',
  django: 'django_ally',
  pearl_ally: 'pearl_ally',
  pearl: 'pearl_ally',
  arlong_ally: 'arlong_ally',
  arlong: 'arlong_ally',
  buggy_ally: 'buggy_ally',
  buggy: 'buggy_ally',
  bon_clay: 'bon_clay',
  mr2: 'bon_clay',
  perona_ally: 'perona_ally',
  perona_enemy: 'perona_ally',
  enel_ally: 'enel_ally',
  enel: 'enel_ally',
  lucci_ally: 'lucci_ally',
  rob_lucci: 'lucci_ally',
  kid_ally: 'kid_ally',
  bartolomeo: 'bartolomeo',
  ace: 'ace',
  sabo: 'sabo',
  law: 'law',
  hancock: 'hancock',
  marco: 'marco',
  crocodile_ally: 'crocodile_ally',
  crocodile: 'crocodile_ally',
  doflamingo: 'doflamingo',
  moria_ally: 'moria_ally',
  gecko_moria: 'moria_ally',
  rayleigh: 'rayleigh',
  roger: 'roger',
  whitebeard: 'whitebeard',
  garp: 'garp',
  shanks: 'shanks',
  mihawk: 'mihawk',
  aokiji_ally: 'aokiji_ally',
  kizaru_ally: 'kizaru_ally',
  akainu_ally: 'akainu_ally',
  kaido_ally: 'kaido_ally',
  kaido: 'kaido_ally',
  yamato_ally: 'yamato_ally',
  // Named Story Bosses & Elites
  don_krieg: 'don_krieg',
  kuro: 'kuro',
  hatchan: 'hatchan',
  mr3: 'mr3',
  wapol: 'wapol',
  kaku_cp9: 'kaku_cp9',
  kaku_w7: 'kaku_cp9',
  jabra: 'jabra',
  kalifa_enemy: 'kalifa_enemy',
  kumadori: 'kumadori',
  ohm: 'ohm',
  satori: 'satori',
  shura: 'shura',
  gedatsu: 'gedatsu',
  ryuma: 'ryuma',
  absalom: 'absalom',
  // Named Rivals Sheets 1 & 3 (DS 3x Pixel Art)
  morgan: 'morgan',
  siam: 'siam',
  butchie: 'butchie',
  nezumi: 'nezumi',
  kuroobi: 'kuroobi',
  choo: 'choo',
  mr9: 'mr9',
  miss_monday: 'miss_monday',
  masira: 'masira',
  shoujou: 'shoujou',
  sarquiss: 'sarquiss',
  bellamy: 'bellamy',
  zambai: 'zambai',
  blueno: 'blueno',
  fukurou: 'fukurou',
  oars: 'oars',
  // Wave 2: MUGEN/JUS + Generated JUS-style sprites
  kaya: 'kaya',
  kureha: 'kureha',
  bepo: 'bepo',
  mansherry: 'mansherry',
  ivankov: 'ivankov',
  doc_q: 'doc_q',
  hody: 'hody',
  dragon: 'dragon',
  blackbeard: 'blackbeard',
  big_mom: 'big_mom',
  katakuri: 'katakuri',
  sengoku: 'sengoku',
  fujitora: 'fujitora',
  oden: 'oden',
  kuma: 'kuma',
  magellan: 'magellan',
  caesar: 'caesar',
  cavendish: 'cavendish',
  jozu: 'jozu',
  killer: 'killer',
  // Wave 3: Rival aliases for existing MUGEN/JUS sprites
  kizaru_sabaody: 'kizaru_ally',
  kizaru_mf: 'kizaru_ally',
  boa_hancock_enemy: 'hancock',
  akainu: 'akainu_ally',
  aokiji_enemy: 'aokiji_ally',
  hody_jones: 'hody',
  caesar_clown: 'caesar',
  lucci_awakened: 'lucci_ally',
  pacifista: 'kuma',
  s_bear: 'kuma',
  s_hawk: 'mihawk',
  // Wave 3: Official Bandai DS/3DS (spritedatabase.net) rival sprites
  sentomaru: 'sentomaru',
  hannyabal: 'hannyabal',
  shiryu_enemy: 'shiryu_enemy',
  hyozo: 'hyozo',
  vander_decken: 'vander_decken',
  x_drake_enemy: 'x_drake_enemy',
  diamante: 'diamante',
  trebol: 'trebol',
  vergo: 'vergo',
  pica: 'pica',
  // Wave 4: Chronicle Marine-route pirate rivals reusing existing JUS/DS sprites
  alvida_pirate_boss: 'alvida_smooth',
  kid_enemy: 'kid_ally',
  law_enemy: 'law',
  killer_enemy: 'killer',
  doc_q_enemy: 'doc_q',
  marco_enemy: 'marco',
  jozu_enemy: 'jozu',
  ace_enemy: 'ace',
  whitebeard_enemy: 'whitebeard',
  blackbeard_enemy: 'blackbeard',
  // Wave 5: All remaining 24 named bosses & elites (MUGEN/JUS pixel art PNGs)
  mr8: 'mr8',
  miss_valentine: 'miss_valentine',
  mr5: 'mr5',
  miss_goldenweek: 'miss_goldenweek',
  dorry_enemy: 'dorry_enemy',
  chess: 'chess',
  kuromarimo: 'kuromarimo',
  chessmarimo: 'chessmarimo',
  sandersonia: 'sandersonia',
  marigold: 'marigold',
  minotaurus: 'minotaurus',
  vice_admiral_momonga: 'vice_admiral_momonga',
  wadatsumi: 'wadatsumi',
  monet: 'monet',
  sheepshead: 'sheepshead',
  ginrummy: 'ginrummy',
  jack_drought: 'jack_drought',
  perospero: 'perospero',
  cracker: 'cracker',
  smoothie: 'smoothie',
  who_s_who: 'who_s_who',
  queen_plague: 'queen_plague',
  king_wildfire: 'king_wildfire',
  saturn: 'saturn',
  // Wave 6: All 98 regular enemy mobs (MUGEN/JUS pixel art faction troopers)
  marine_fist: 'mob_marine_brawler',
  marine_sword: 'mob_marine_saber',
  marine_gun: 'mob_marine_rifle',
  navy_knuckle: 'mob_marine_brawler',
  navy_saber: 'mob_marine_saber',
  navy_halberd: 'mob_marine_saber',
  navy_pistol: 'mob_marine_rifle',
  navy_cannon: 'mob_marine_cannon',
  navy_medic: 'mob_marine_medic',
  mountain_bandit: 'mob_bandit',
  buggy_cannoneer: 'mob_buggy_pirate',
  buggy_thug: 'mob_buggy_pirate',
  buggy_bearded: 'mob_buggy_pirate',
  blackcat_fist: 'mob_blackcat_pirate',
  blackcat_saber: 'mob_blackcat_pirate',
  blackcat_halberd: 'mob_blackcat_pirate',
  blackcat_gun: 'mob_blackcat_pirate',
  krieg_fighter: 'mob_krieg_armor',
  krieg_slasher: 'mob_krieg_armor',
  krieg_striker: 'mob_krieg_armor',
  krieg_shooter: 'mob_krieg_armor',
  fishman_karate: 'mob_fishman_warrior',
  fishman_sword: 'mob_fishman_warrior',
  fishman_spear: 'mob_fishman_warrior',
  fishman_pistol: 'mob_fishman_warrior',
  new_fishman_str: 'mob_fishman_warrior',
  new_fishman_qck: 'mob_fishman_warrior',
  new_fishman_medic: 'mob_pirate_medic',
  bw_millions_knuckle: 'mob_bw_agent',
  bw_millions_saber: 'mob_bw_agent',
  bw_millions_polearm: 'mob_bw_agent',
  bw_millions_pistol: 'mob_bw_gunner',
  bw_billions_knuckle: 'mob_bw_agent',
  bw_billions_saber: 'mob_bw_agent',
  bw_billions_halberd: 'mob_bw_agent',
  bw_billions_pistol: 'mob_bw_gunner',
  bw_knuckle_alabasta: 'mob_bw_agent',
  bw_saber_alabasta: 'mob_bw_agent',
  bw_polearm: 'mob_bw_agent',
  bw_bazooka: 'mob_bw_gunner',
  bw_pistol_alabasta: 'mob_bw_gunner',
  bw_medic: 'mob_pirate_medic',
  drum_soldier_saber: 'mob_drum_guard',
  drum_soldier_halberd: 'mob_drum_guard',
  drum_soldier_pistol: 'mob_drum_guard',
  drum_soldier_cannon: 'mob_drum_guard',
  drum_medic: 'mob_pirate_medic',
  jaya_brawler: 'mob_jaya_pirate',
  jaya_blade: 'mob_jaya_pirate',
  jaya_demolisher: 'mob_jaya_pirate',
  jaya_gunner: 'mob_jaya_pirate',
  skypiea_guard_red: 'mob_skypiea_guard',
  skypiea_guard_blue: 'mob_skypiea_guard',
  skypiea_guard_green: 'mob_skypiea_guard',
  skypiea_beret: 'mob_skypiea_guard',
  skypiea_medic: 'mob_pirate_medic',
  pirate_medic: 'mob_pirate_medic',
  w7_axeman: 'mob_w7_shipwright',
  w7_spearman: 'mob_w7_shipwright',
  w7_gunner: 'mob_w7_shipwright',
  w7_brawler: 'mob_cp_agent',
  cp_medic: 'mob_cp_agent',
  el_naginata: 'mob_el_officer',
  el_rifle: 'mob_el_officer',
  el_saber: 'mob_el_officer',
  el_bazooka: 'mob_el_officer',
  tb_soldier_str: 'mob_tb_zombie',
  tb_soldier_qck: 'mob_tb_zombie',
  tb_soldier_dex: 'mob_tb_zombie',
  tb_medic: 'mob_tb_zombie',
  tb_general: 'mob_tb_general',
  sabaody_hunter: 'mob_sabaody_hunter',
  sabaody_rifle: 'mob_marine_rifle',
  sabaody_blade: 'mob_marine_saber',
  kuja_archer: 'mob_kuja_warrior',
  kuja_warrior: 'mob_kuja_warrior',
  kuja_medic: 'mob_kuja_warrior',
  impel_guard: 'mob_impel_guard',
  impel_gunner: 'mob_impel_guard',
  impel_medic: 'mob_impel_guard',
  mf_captain: 'mob_mf_captain',
  mf_cannon: 'mob_marine_cannon',
  ph_hazmat: 'mob_ph_hazmat',
  ph_gunner: 'mob_ph_hazmat',
  dr_gladiator: 'mob_dr_gladiator',
  dr_officer: 'mob_dr_gladiator',
  dr_medic: 'mob_pirate_medic',
  pleasures_beast: 'mob_beast_pirate',
  gifters_beast: 'mob_beast_pirate',
  waiters_pirate: 'mob_beast_pirate',
  chess_soldier: 'mob_chess_homie',
  homie_guard: 'mob_chess_homie',
  wc_medic: 'mob_pirate_medic',
  beast_samurai: 'mob_beast_samurai',
  wano_medic: 'mob_pirate_medic',
  egg_cyborg: 'mob_egg_cyborg',
  cp0_agent: 'mob_cp0_agent',
  egg_medic: 'mob_pirate_medic',
  imu_boss: 'imu_boss'
};

export function getCharacterSpriteImages(entry) {
  const pngKey = entry?.id ? PNG_SPRITE_MAP[entry.id] : null;
  if (pngKey) {
    return {
      thumb: `assets/sprites/thumbs/${pngKey}.png`,
      full: `assets/sprites/${pngKey}.png`
    };
  }
  return {
    thumb: getCharacterSpriteSvg(entry, 'thumb'),
    full: getCharacterSpriteSvg(entry, 'full')
  };
}
