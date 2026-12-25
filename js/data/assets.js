export function optcPaths(id) {
  const thousand = Math.floor(id / 1000);
  const hundred = String(Math.floor((id % 1000) / 100) * 100).padStart(3, '0');
  const padded = String(id).padStart(4, '0');
  return {
    thumb: "https://optc-db.github.io/api/images/thumbnail/glo/" + thousand + "/" + hundred + "/" + padded + ".png",
    full: "https://optc-db.github.io/api/images/full/transparent/" + thousand + "/" + hundred + "/" + padded + ".png"
  };
}

export const SHIP_STATION_SCENES = {
  deck: 'assets/pixel/station_deck.jpg',
  kitchen: 'assets/pixel/station_kitchen.jpg',
  crow_nest: 'assets/pixel/station_crow_nest.jpg',
  infirmary: 'assets/pixel/station_infirmary.jpg',
  helm: 'assets/pixel/station_helm.jpg',
  dojo_deck: 'assets/pixel/station_dojo_deck.jpg',
  armory: 'assets/pixel/station_armory.jpg'
};

export const WORLD_CHARTS = {
  east_blue: 'assets/pixel/chart_east_blue.jpg',
  paradise: 'assets/pixel/chart_paradise.jpg',
  new_world: 'assets/pixel/chart_new_world.jpg'
};

export const MARINE_SHIP_SPRITES = {
  1: 'assets/pixel/marine_ship_1.png',
  2: 'assets/pixel/marine_ship_2.png',
  3: 'assets/pixel/marine_ship_3.png'
};

export const PIXEL_MAPS = {
  oceanBg: 'assets/pixel/ocean_sky_bg.png',
  shipDeckBg: 'assets/pixel/ship_deck_bg.jpg',
  shells_town: 'assets/pixel/map_shells_town.png',
  orange_town: 'assets/pixel/map_orange_town.png',
  syrup_village: 'assets/pixel/map_syrup_village.png',
  baratie: 'assets/pixel/map_baratie.png',
  arlong_park: 'assets/pixel/map_arlong_park.png',
  loguetown: 'assets/pixel/map_loguetown.png',
  whisky_peak: 'assets/pixel/map_whisky_peak.png',
  little_garden: 'assets/pixel/map_little_garden.png',
  drum_island: 'assets/pixel/map_drum_island.png',
  alabasta: 'assets/pixel/map_alabasta.png',
  jaya: 'assets/pixel/map_jaya.png',
  skypiea: 'assets/pixel/map_skypiea.png',
  water_7: 'assets/pixel/map_water_7.png',
  enies_lobby: 'assets/pixel/map_enies_lobby.png',
  thriller_bark: 'assets/pixel/map_thriller_bark.png',
  sabaody: 'assets/pixel/map_sabaody.jpg',
  amazon_lily: 'assets/pixel/map_amazon_lily.jpg',
  impel_down: 'assets/pixel/map_impel_down.jpg',
  marineford: 'assets/pixel/map_marineford.jpg',
  fishman_island: 'assets/pixel/map_fishman_island.jpg',
  punk_hazard: 'assets/pixel/map_punk_hazard.jpg',
  dressrosa: 'assets/pixel/map_dressrosa.jpg',
  zou: 'assets/pixel/map_zou.jpg',
  whole_cake: 'assets/pixel/map_whole_cake.jpg',
  wano: 'assets/pixel/map_wano.jpg',
  egghead: 'assets/pixel/map_egghead.jpg'
};

export const PIXEL_ARENAS = {
  shells_town: 'assets/pixel/arena_shells_town.jpg',
  orange_town: 'assets/pixel/arena_orange_town.jpg',
  syrup_village: 'assets/pixel/arena_syrup_village.jpg',
  baratie: 'assets/pixel/arena_baratie.jpg',
  arlong_park: 'assets/pixel/arena_arlong_park.jpg',
  loguetown: 'assets/pixel/arena_loguetown.jpg',
  whisky_peak: 'assets/pixel/arena_whisky_peak.jpg',
  little_garden: 'assets/pixel/arena_little_garden.jpg',
  drum_island: 'assets/pixel/arena_drum_island.jpg',
  alabasta: 'assets/pixel/arena_alabasta.jpg',
  jaya: 'assets/pixel/arena_jaya.jpg',
  skypiea: 'assets/pixel/arena_skypiea.jpg',
  water_7: 'assets/pixel/arena_water_7.jpg',
  enies_lobby: 'assets/pixel/arena_enies_lobby.jpg',
  thriller_bark: 'assets/pixel/arena_thriller_bark.jpg',
  sabaody: 'assets/pixel/arena_sabaody.jpg',
  amazon_lily: 'assets/pixel/arena_amazon_lily.jpg',
  impel_down: 'assets/pixel/arena_impel_down.jpg',
  marineford: 'assets/pixel/arena_marineford.jpg',
  fishman_island: 'assets/pixel/arena_fishman_island.jpg',
  punk_hazard: 'assets/pixel/arena_punk_hazard.jpg',
  dressrosa: 'assets/pixel/arena_dressrosa.jpg',
  zou: 'assets/pixel/arena_zou.jpg',
  whole_cake: 'assets/pixel/arena_whole_cake.jpg',
  wano: 'assets/pixel/arena_wano.jpg',
  egghead: 'assets/pixel/arena_egghead.jpg'
};

export const FRUIT_IMAGES = {
  gomu_gomu: 'https://images.api-onepiece.com/fruits/5665e89442022d4c0e7684c650dc6d6b.png',
  bara_bara: 'https://images.api-onepiece.com/fruits/ce8729339b41da72e8e0f81dd7f71eee.png',
  sube_sube: 'https://images.api-onepiece.com/fruits/8eb2a1bcdebacd9077ce4881a2493e2d.png',
  kilo_kilo: 'https://images.api-onepiece.com/fruits/d11cc6067afe9f178c578d0871096bbd.png',
  bomu_bomu: 'https://images.api-onepiece.com/fruits/89ffd8470e61c97800e850ffc3bfe5c5.png',
  hana_hana: 'https://images.api-onepiece.com/fruits/5f82c2c5df83335a916f98dc3b09eade.png',
  doru_doru: 'https://images.api-onepiece.com/fruits/79c5de9660c570daf6e43b8c14df7ef6.png',
  supa_supa: 'https://images.api-onepiece.com/fruits/fbed871b2850a8feb187b5186a5a35ce.png',
  toge_toge: 'https://images.api-onepiece.com/fruits/dbeda9afbf6c54e261d6a61e3e081751.png',
  yomi_yomi: 'https://images.api-onepiece.com/fruits/56fc9cdf59bcd8a6e53b3e7c31e11005.png',
  mera_mera: 'https://images.api-onepiece.com/fruits/a3a4f5f2d3b965e3836613b5d3036348.jpg',
  yami_yami: 'https://images.api-onepiece.com/fruits/d108706dfcaa5bcf3cddd184ddbb52a5.png',
  hito_hito: 'https://images.api-onepiece.com/fruits/28c479a3d76524452745f40bde7a0c37.png',
  uo_uo: 'https://images.api-onepiece.com/fruits/f640990d0f10e51a1bc097ffe6ab511c.jpg',
  moku_moku: 'assets/icons/moku_moku.png'
};

export const EVENT_SCENES = {
  bau_recife: 'assets/events/event_bau_recife.jpg',
  tesouro_nami: 'assets/events/event_tesouro_nami.jpg',
  carne_taverna: 'assets/events/event_carne_taverna.jpg',
  fruta_deriva: 'assets/events/event_fruta_deriva.jpg',
  emboscada_nezumi: 'assets/events/event_emboscada_nezumi.jpg',
  treino_espadas: 'assets/events/event_treino_espadas.jpg',
  mercador_kairoseki: 'assets/events/event_mercador_kairoseki.jpg',
  cobica_buggy: 'assets/events/event_cobica_buggy.jpg',
  mapa_grand_line: 'assets/events/event_mapa_grand_line.jpg',
  saque_binks_fogueira: 'assets/events/event_saque_binks_fogueira.jpg',
  desafio_tiro_alvo: 'assets/events/event_desafio_tiro_alvo.jpg',
  santuario_espadachim: 'assets/events/event_santuario_espadachim.jpg'
};

const TYPE_PALETTES = {
  STR: { bg1: '#5c1414', bg2: '#b83227', accent: '#ffd166', tag: 'STR' },
  DEX: { bg1: '#114426', bg2: '#238a4c', accent: '#b7f4c2', tag: 'DEX' },
  QCK: { bg1: '#12315c', bg2: '#256fb8', accent: '#a8e1ff', tag: 'QCK' },
  PSY: { bg1: '#5c460e', bg2: '#b88f1e', accent: '#fff2a6', tag: 'PSY' },
  INT: { bg1: '#3b1557', bg2: '#7a2fa8', accent: '#e5b8ff', tag: 'INT' },
  fruit: { bg1: '#3d154a', bg2: '#7c2b91', accent: '#ffb703', tag: 'AKUMA' },
  item: { bg1: '#2e241b', bg2: '#6b4f35', accent: '#f4d35e', tag: 'ITEM' }
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function createFallbackAvatar(label = 'OP', type = 'STR') {
  const palette = TYPE_PALETTES[type] || TYPE_PALETTES.STR;
  const cleanLabel = String(label || 'OP').trim();
  const words = cleanLabel.split(/\s+/).filter(Boolean);
  const initials = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : cleanLabel.slice(0, 2).toUpperCase();
  const safeInitials = escapeXml(initials || 'OP');
  const safeTag = escapeXml(palette.tag);

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">',
    '<defs>',
    `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${palette.bg1}"/>`,
    `<stop offset="100%" stop-color="${palette.bg2}"/>`,
    '</linearGradient>',
    '</defs>',
    '<rect x="2" y="2" width="116" height="116" rx="14" fill="url(#g)" stroke="#d4af37" stroke-width="3"/>',
    `<circle cx="60" cy="54" r="34" fill="rgba(0,0,0,0.28)" stroke="${palette.accent}" stroke-width="2" stroke-dasharray="4 3"/>`,
    `<text x="60" y="64" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="30" fill="#ffffff">${safeInitials}</text>`,
    `<rect x="28" y="92" width="64" height="18" rx="6" fill="rgba(0,0,0,0.55)" stroke="${palette.accent}" stroke-width="1"/>`,
    `<text x="60" y="104" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="10" letter-spacing="1" fill="${palette.accent}">${safeTag}</text>`,
    '</svg>'
  ].join('');

  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
