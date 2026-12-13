export function optcPaths(id) {
  const thousand = Math.floor(id / 1000);
  const hundred = String(Math.floor((id % 1000) / 100) * 100).padStart(3, '0');
  const padded = String(id).padStart(4, '0');
  return {
    thumb: "https://optc-db.github.io/api/images/thumbnail/glo/" + thousand + "/" + hundred + "/" + padded + ".png",
    full: "https://optc-db.github.io/api/images/full/transparent/" + thousand + "/" + hundred + "/" + padded + ".png"
  };
}

export const PIXEL_MAPS = {
  oceanBg: 'assets/pixel/ocean_sky_bg.png',
  shells_town: 'assets/pixel/map_shells_town.png',
  orange_town: 'assets/pixel/map_orange_town.png',
  syrup_village: 'assets/pixel/map_syrup_village.png',
  baratie: 'assets/pixel/map_baratie.png',
  arlong_park: 'assets/pixel/map_arlong_park.png',
  loguetown: 'assets/pixel/map_loguetown.png',
  whisky_peak: 'assets/pixel/map_whisky_peak.png',
  little_garden: 'assets/pixel/map_little_garden.png',
  drum_island: 'assets/pixel/map_drum_island.png',
  alabasta: 'assets/pixel/map_alabasta.png'
};

export const PIXEL_ARENAS = {
  shells_town: 'assets/pixel/arena_shells_town.jpg',
  orange_town: 'assets/pixel/arena_orange_town.jpg',
  syrup_village: 'assets/pixel/arena_syrup_village.jpg',
  baratie: 'assets/pixel/arena_baratie.jpg',
  arlong_park: 'assets/pixel/arena_arlong_park.jpg',
  loguetown: 'assets/pixel/arena_loguetown.jpg',
  whisky_peak: 'assets/pixel/arena_whisky_peak.svg',
  little_garden: 'assets/pixel/arena_little_garden.jpg',
  drum_island: 'assets/pixel/arena_drum_island.svg',
  alabasta: 'assets/pixel/arena_alabasta.jpg'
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
  moku_moku: 'assets/icons/items/moku_moku.png'
};

export const CLASS_ICONS = {
  lutador: 'assets/icons/classes/lutador.png',
  espadachim: 'assets/icons/classes/espadachim.png',
  atirador: 'assets/icons/classes/atirador.png',
  navegador: 'assets/icons/classes/navegador.png',
  cozinheiro: 'assets/icons/classes/cozinheiro.png',
  medico: 'assets/icons/classes/medico.png',
  capitao: 'assets/icons/classes/capitao.png',
  chefe: 'assets/icons/classes/chefe.png',
  default: 'assets/icons/classes/lutador.png'
};

export const MAP_NODE_ICONS = {
  start: 'assets/icons/map/start.png',
  shop: 'assets/icons/map/shop.png',
  treasure: 'assets/icons/map/treasure.png',
  recruit: 'assets/icons/map/recruit.png',
  event: 'assets/icons/map/event.png'
};

export const ITEM_ICONS = {
  wado_ichimonji: 'assets/icons/items/wado_ichimonji.png',
  bandana_pirata: 'assets/icons/items/bandana_pirata.png',
  clima_tact: 'assets/icons/items/clima_tact.png',
  estilingue_kabuto: 'assets/icons/items/estilingue_kabuto.png',
  botas_ferro: 'assets/icons/items/botas_ferro.png',
  capa_marinha: 'assets/icons/items/capa_marinha.png',
  algemas_kairoseki: 'assets/icons/items/algemas_kairoseki.png',
  anel_tesouro: 'assets/icons/items/anel_tesouro.png',
  log_pose: 'assets/icons/items/log_pose.png',
  garras_gato: 'assets/icons/items/garras_gato.png',
  canhao_buggy: 'assets/icons/items/canhao_buggy.png',
  manoplas_ferro: 'assets/icons/items/manoplas_ferro.png',
  faixa_punho_aco: 'assets/icons/items/faixa_punho_aco.png',
  yubashiri: 'assets/icons/items/yubashiri.png',
  oculos_sniper: 'assets/icons/items/oculos_sniper.png',
  faca_chef: 'assets/icons/items/faca_chef.png',
  maleta_drum: 'assets/icons/items/maleta_drum.png',
  carne_osso: 'assets/icons/items/carne_osso.png',
  saque_binks: 'assets/icons/items/saque_binks.png',
  tangerinas_nami: 'assets/icons/items/tangerinas_nami.png',
  bala_canhao: 'assets/icons/items/bala_canhao.png',
  bomba_fumaca: 'assets/icons/items/bomba_fumaca.png',
  pilula_rumble: 'assets/icons/items/pilula_rumble.png',
  elixir_reanimacao: 'assets/icons/items/elixir_reanimacao.png',
  pergaminho_tecnica: 'assets/icons/items/pergaminho_tecnica.png',
  manual_armamento: 'assets/icons/items/manual_armamento.png',
  manual_observacao: 'assets/icons/items/manual_observacao.png'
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
