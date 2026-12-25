// Compositor pixel-art Paper-Doll em <canvas> 2D (64x64 nativo -> 3x Nearest-Neighbor)
// Mantem fidelidade exata ao estilo Jump Ultimate Stars / DS do jogo (contorno #101014, alpha binario).

import {
  CUSTOMIZER_CELL_SIZE,
  CUSTOMIZER_SHEETS,
  SOURCE_RAMPS,
  BODY_TYPES,
  SKIN_PALETTES,
  EYE_PALETTES,
  HAIR_PALETTES,
  CLOTH_PALETTES,
  EYES_CATALOG,
  HAIRS_CATALOG,
  BEARDS_CATALOG,
  HATS_CATALOG,
  ACCESSORIES_CATALOG,
  TOPS_CATALOG,
  BOTTOMS_CATALOG,
  COATS_CATALOG,
  WEAPONS_CATALOG,
  DEFAULT_PROTAGONIST_APPEARANCE
} from '../data/customizer_catalog.js';
import { createFallbackAvatar } from '../data/assets.js';

const CELL = CUSTOMIZER_CELL_SIZE;
const SHEET_IMAGES = new Map();
const SHEET_CANVAS_DATA = new Map();
const COMPOSE_CACHE = new Map();
let preloadPromise = null;

function byId(list, id, fallback = null) {
  return list.find((x) => x.id === id) || fallback || list[0];
}

export function serializeAppearance(app = {}) {
  const a = { ...DEFAULT_PROTAGONIST_APPEARANCE, ...(app || {}) };
  return [
    a.bodyId, a.skinColorId, a.eyeId, a.eyeColorId,
    a.hairId, a.hairColorId, a.beardId, a.beardMatchHair ? 1 : 0, a.beardColorId,
    a.hatId, a.accessoryId, a.topId, a.bottomId, a.coatId, a.weaponId,
    a.primaryColorId, a.secondaryColorId
  ].join('|');
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar sprite sheet: ${url}`));
    img.src = url;
  });
}

function cacheSheetImageData(key, img) {
  SHEET_IMAGES.set(key, img);
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  SHEET_CANVAS_DATA.set(key, {
    width: c.width,
    height: c.height,
    data: ctx.getImageData(0, 0, c.width, c.height).data
  });
}

export function preloadCustomizerSheets() {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (preloadPromise) return preloadPromise;

  const entries = Object.entries(CUSTOMIZER_SHEETS);
  preloadPromise = Promise.all(
    entries.map(async ([key, url]) => {
      if (SHEET_CANVAS_DATA.has(key)) return;
      const img = await loadImage(url);
      cacheSheetImageData(key, img);
    })
  )
    .then(() => true)
    .catch((err) => {
      preloadPromise = null;
      console.warn(err);
      return false;
    });
  return preloadPromise;
}

export function areCustomizerSheetsLoaded() {
  return Object.keys(CUSTOMIZER_SHEETS).every((k) => SHEET_CANVAS_DATA.has(k));
}

function rgbKey(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

function buildSwapMap(pairs) {
  const map = new Map();
  for (const [srcRamp, dstRamp] of pairs) {
    if (!srcRamp || !dstRamp) continue;
    for (let i = 0; i < Math.min(srcRamp.length, dstRamp.length); i += 1) {
      const [sr, sg, sb] = srcRamp[i];
      const [dr, dg, db] = dstRamp[i];
      map.set(rgbKey(sr, sg, sb), [dr, dg, db]);
    }
  }
  return map;
}

function blitCell(dst, sheetKey, col, row, dx = 0, dy = 0, swapMap = null, clipTopY = -1) {
  if (col < 0 || row < 0) return;
  const sheet = SHEET_CANVAS_DATA.get(sheetKey);
  if (!sheet) return;
  const sx0 = col * CELL;
  const sy0 = row * CELL;
  if (sx0 + CELL > sheet.width || sy0 + CELL > sheet.height) return;

  const sdata = sheet.data;
  const sw = sheet.width;

  for (let y = 0; y < CELL; y += 1) {
    if (clipTopY >= 0 && y < clipTopY) continue;
    const ty = y + dy;
    if (ty < 0 || ty >= CELL) continue;
    for (let x = 0; x < CELL; x += 1) {
      const tx = x + dx;
      if (tx < 0 || tx >= CELL) continue;
      const si = ((sy0 + y) * sw + (sx0 + x)) * 4;
      const a = sdata[si + 3];
      if (a < 128) continue;
      let r = sdata[si];
      let g = sdata[si + 1];
      let b = sdata[si + 2];
      if (swapMap) {
        const hit = swapMap.get(rgbKey(r, g, b));
        if (hit) {
          r = hit[0];
          g = hit[1];
          b = hit[2];
        }
      }
      const di = (ty * CELL + tx) * 4;
      dst[di] = r;
      dst[di + 1] = g;
      dst[di + 2] = b;
      dst[di + 3] = 255;
    }
  }
}

function applyOuterOutline(src) {
  const out = new Uint8ClampedArray(src);
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const di = (y * CELL + x) * 4;
      if (src[di + 3] >= 128) continue;
      const up = y > 0 && src[((y - 1) * CELL + x) * 4 + 3] >= 128;
      const dn = y < CELL - 1 && src[((y + 1) * CELL + x) * 4 + 3] >= 128;
      const lf = x > 0 && src[(y * CELL + (x - 1)) * 4 + 3] >= 128;
      const rt = x < CELL - 1 && src[(y * CELL + (x + 1)) * 4 + 3] >= 128;
      if (up || dn || lf || rt) {
        // #101014 identico ao scripts/pixelize_smooth_sprites.ps1
        out[di] = 0x10;
        out[di + 1] = 0x10;
        out[di + 2] = 0x14;
        out[di + 3] = 255;
      }
    }
  }
  return out;
}

export function getFallbackAvatarPair(name = 'H', type = 'STR') {
  const svg = createFallbackAvatar(name, type);
  return { full: svg, thumb: svg, isFallback: true };
}

export function composeAvatarSync(appearance = {}, opts = {}) {
  const a = { ...DEFAULT_PROTAGONIST_APPEARANCE, ...(appearance || {}) };
  const key = serializeAppearance(a);
  if (COMPOSE_CACHE.has(key)) return COMPOSE_CACHE.get(key);

  if (typeof document === 'undefined' || !areCustomizerSheetsLoaded()) {
    return getFallbackAvatarPair(opts.name || 'H', opts.type || 'STR');
  }

  const body = byId(BODY_TYPES, a.bodyId);
  const bi = body.index;
  const [hdx, hdy] = body.headOffset;
  const [wdx, wdy] = body.handOffset;

  const skinRamp = byId(SKIN_PALETTES, a.skinColorId).ramp;
  const eyeRamp = byId(EYE_PALETTES, a.eyeColorId).ramp;
  const hairRamp = byId(HAIR_PALETTES, a.hairColorId).ramp;
  const beardRamp = a.beardMatchHair ? hairRamp : byId(HAIR_PALETTES, a.beardColorId).ramp;
  const priRamp = byId(CLOTH_PALETTES, a.primaryColorId).ramp;
  const secRamp = byId(CLOTH_PALETTES, a.secondaryColorId).ramp;

  const eye = byId(EYES_CATALOG, a.eyeId);
  const hair = byId(HAIRS_CATALOG, a.hairId);
  const beard = byId(BEARDS_CATALOG, a.beardId);
  const hat = byId(HATS_CATALOG, a.hatId);
  const acc = byId(ACCESSORIES_CATALOG, a.accessoryId);
  const top = byId(TOPS_CATALOG, a.topId);
  const bottom = byId(BOTTOMS_CATALOG, a.bottomId);
  const coat = byId(COATS_CATALOG, a.coatId);
  const wpn = byId(WEAPONS_CATALOG, a.weaponId);

  const skinMap = buildSwapMap([[SOURCE_RAMPS.skin, skinRamp]]);
  const eyeMap = buildSwapMap([[SOURCE_RAMPS.primary, eyeRamp]]);
  const hairMap = buildSwapMap([[SOURCE_RAMPS.primary, hairRamp]]);
  const beardMap = buildSwapMap([[SOURCE_RAMPS.primary, beardRamp]]);
  const clothMap = buildSwapMap([
    [SOURCE_RAMPS.primary, priRamp],
    [SOURCE_RAMPS.secondary, secRamp]
  ]);
  const secMap = buildSwapMap([[SOURCE_RAMPS.secondary, secRamp]]);

  const rawBuf = new Uint8ClampedArray(CELL * CELL * 4);

  // Z-Order das 12 camadas:
  // 1. Capa/Casaco traseiro
  if (coat && coat.col >= 0) blitCell(rawBuf, 'coatsBack', coat.col, bi, 0, 0, clothMap);
  // 2. Cabelo traseiro (estilos longos)
  if (hair && hair.col >= 0) blitCell(rawBuf, 'hairs', hair.col, 1, hdx, hdy, hairMap);
  // 3. Corpo base masculino neutro
  blitCell(rawBuf, 'bodies', bi, 0, 0, 0, skinMap);
  // 4. Olhos e expressão
  if (eye && eye.col >= 0) blitCell(rawBuf, 'eyes', eye.col, 0, hdx, hdy, eyeMap);
  // 5. Calça e calçado
  if (bottom && bottom.col >= 0) blitCell(rawBuf, 'bottoms', bottom.col, bi, 0, 0, clothMap);
  // 6. Camisa / tronco
  if (top && top.col >= 0) blitCell(rawBuf, 'tops', top.col, bi, 0, 0, clothMap);
  // 7. Barba / bigode
  if (beard && beard.col >= 0) blitCell(rawBuf, 'beards', beard.col, 0, hdx, hdy, beardMap);
  // 8. Cabelo frontal (com corte no topo quando usando chapéu/boné)
  if (hair && hair.col >= 0) {
    const clipTop = hat && hat.col >= 0 && hat.hidesTopHair ? 9 : -1;
    blitCell(rawBuf, 'hairs', hair.col, 0, hdx, hdy, hairMap, clipTop);
  }
  // 9. Casaco / sobretudo / capa frontal
  if (coat && coat.col >= 0) blitCell(rawBuf, 'coats', coat.col, bi, 0, 0, clothMap);
  // 10. Acessório facial / cicatriz / óculos
  if (acc && acc.col >= 0) blitCell(rawBuf, 'accessories', acc.col, 0, hdx, hdy, secMap);
  // 11. Chapéu / boné / elmo
  if (hat && hat.col >= 0) blitCell(rawBuf, 'hats', hat.col, 0, hdx, hdy, null);
  // 12. Arma de classe (bota flamejante permanece ancorada no pé)
  if (wpn && wpn.col >= 0) {
    const isBoot = wpn.id === 'wpn_cozinheiro_1';
    blitCell(rawBuf, 'weapons', wpn.col, wpn.row || 0, isBoot ? 0 : wdx, isBoot ? 0 : wdy, null);
  }

  // Passe final unificado de contorno #101014 4-conectado
  const outlined = applyOuterOutline(rawBuf);

  // Canvas nativo 64x64
  const nativeCanvas = document.createElement('canvas');
  nativeCanvas.width = CELL;
  nativeCanvas.height = CELL;
  const nCtx = nativeCanvas.getContext('2d');
  nCtx.imageSmoothingEnabled = false;
  nCtx.putImageData(new ImageData(outlined, CELL, CELL), 0, 0);

  // Encontra bounding box horizontal para trim justo (pés SEMPRE ancorados em y=63!)
  let minX = CELL;
  let maxX = -1;
  let minY = CELL;
  let maxY = -1;
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      if (outlined[(y * CELL + x) * 4 + 3] >= 128) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    minX = 0; maxX = CELL - 1; minY = 0; maxY = CELL - 1;
  }

  // Upscale 3x Nearest-Neighbor mantendo pés no rodapé exato (0px padding inferior)
  const cropX = Math.max(0, minX - 1);
  const cropY = Math.max(0, minY - 1);
  const cropW = Math.min(CELL - cropX, (maxX - minX + 1) + 2);
  const cropH = Math.min(CELL - cropY, (maxY - cropY + 1));

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = cropW * 3;
  fullCanvas.height = cropH * 3;
  const fCtx = fullCanvas.getContext('2d');
  fCtx.imageSmoothingEnabled = false;
  fCtx.drawImage(nativeCanvas, cropX, cropY, cropW, cropH, 0, 0, fullCanvas.width, fullCanvas.height);

  // Thumb 128x128 recortado do busto/rosto Nearest-Neighbor
  const bustSize = 28;
  const headCenterX = 32 + hdx;
  const headTopY = Math.max(0, (7 + hdy) - 4);
  const bx = Math.max(0, Math.min(CELL - bustSize, Math.round(headCenterX - bustSize / 2)));
  const by = Math.max(0, Math.min(CELL - bustSize, Math.round(headTopY)));

  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = 128;
  thumbCanvas.height = 128;
  const tCtx = thumbCanvas.getContext('2d');
  tCtx.imageSmoothingEnabled = false;
  tCtx.drawImage(nativeCanvas, bx, by, bustSize, bustSize, 0, 0, 128, 128);

  const result = {
    key,
    full: fullCanvas.toDataURL('image/png'),
    thumb: thumbCanvas.toDataURL('image/png'),
    width: fullCanvas.width,
    height: fullCanvas.height,
    isFallback: false
  };

  if (COMPOSE_CACHE.size > 160) {
    const firstKey = COMPOSE_CACHE.keys().next().value;
    COMPOSE_CACHE.delete(firstKey);
  }
  COMPOSE_CACHE.set(key, result);
  return result;
}

export async function composeAvatarAsync(appearance = {}, opts = {}) {
  if (typeof document === 'undefined') {
    return getFallbackAvatarPair(opts.name || 'H', opts.type || 'STR');
  }
  await preloadCustomizerSheets();
  return composeAvatarSync(appearance, opts);
}

export function clearAvatarCache() {
  COMPOSE_CACHE.clear();
}
