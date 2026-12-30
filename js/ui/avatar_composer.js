// Compositor pixel-art Paper-Doll em <canvas> 2D (80x80 nativo -> 3x Nearest-Neighbor)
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
} from '../data/customizer_catalog.js?v=10';
import { createFallbackAvatar } from '../data/assets.js';

const CELL = CUSTOMIZER_CELL_SIZE;
const CUSTOMIZER_ASSET_VERSION = '12';
const SHEET_IMAGES = new Map();
const SHEET_CANVAS_DATA = new Map();
const COMPOSE_CACHE = new Map();
const PART_THUMB_CACHE = new Map();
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
    a.primaryColorId, a.bottomColorId || 'azul', a.secondaryColorId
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
    img.src = `${url}${url.includes('?') ? '&' : '?'}v=${CUSTOMIZER_ASSET_VERSION}`;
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

function blitCell(dst, sheetKey, col, row, dx = 0, dy = 0, swapMap = null, clipTopY = -1, behindMaxX = -1) {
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
      const di = (ty * CELL + tx) * 4;
      if (behindMaxX >= 0 && tx <= behindMaxX && dst[di + 3] >= 128) continue;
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
      dst[di] = r;
      dst[di + 1] = g;
      dst[di + 2] = b;
      dst[di + 3] = 255;
    }
  }
}

function isDarkOutlinePixel(buf, idx) {
  return buf[idx + 3] >= 128 && buf[idx] < 42 && buf[idx + 1] < 42 && buf[idx + 2] < 42;
}

function needsOutlineNeighbor(buf, idx) {
  return buf[idx + 3] >= 128 && !isDarkOutlinePixel(buf, idx);
}

function applyOuterOutline(src) {
  const out = new Uint8ClampedArray(src);
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      const di = (y * CELL + x) * 4;
      if (src[di + 3] >= 128) continue;
      const up = y > 0 && needsOutlineNeighbor(src, ((y - 1) * CELL + x) * 4);
      const dn = y < CELL - 1 && needsOutlineNeighbor(src, ((y + 1) * CELL + x) * 4);
      const lf = x > 0 && needsOutlineNeighbor(src, (y * CELL + (x - 1)) * 4);
      const rt = x < CELL - 1 && needsOutlineNeighbor(src, (y * CELL + (x + 1)) * 4);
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
  return { full: svg, thumb: svg, faceCloseUp: svg, isFallback: true };
}

function renderCroppedCanvas(buf, bx, by, bw, bh, outW, outH) {
  const nativeCanvas = document.createElement('canvas');
  nativeCanvas.width = CELL;
  nativeCanvas.height = CELL;
  const nCtx = nativeCanvas.getContext('2d');
  nCtx.imageSmoothingEnabled = false;
  nCtx.putImageData(new ImageData(buf, CELL, CELL), 0, 0);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const oCtx = outCanvas.getContext('2d');
  oCtx.imageSmoothingEnabled = false;
  oCtx.drawImage(nativeCanvas, bx, by, bw, bh, 0, 0, outW, outH);
  return outCanvas.toDataURL('image/png');
}

function getBufBounds(buf) {
  let minX = CELL;
  let maxX = -1;
  let minY = CELL;
  let maxY = -1;
  for (let y = 0; y < CELL; y += 1) {
    for (let x = 0; x < CELL; x += 1) {
      if (buf[(y * CELL + x) * 4 + 3] >= 128) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return { minX: 0, maxX: CELL - 1, minY: 0, maxY: CELL - 1, empty: true };
  }
  return { minX, maxX, minY, maxY, empty: false };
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
  const botRamp = byId(CLOTH_PALETTES, a.bottomColorId || 'azul').ramp;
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
  const headFaceMap = buildSwapMap([
    [SOURCE_RAMPS.skin, skinRamp],
    [SOURCE_RAMPS.primary, eyeRamp]
  ]);
  const hairMap = buildSwapMap([
    [SOURCE_RAMPS.skin, skinRamp],
    [SOURCE_RAMPS.primary, hairRamp]
  ]);
  const beardMap = buildSwapMap([[SOURCE_RAMPS.primary, beardRamp]]);
  const clothMap = buildSwapMap([
    [SOURCE_RAMPS.primary, priRamp],
    [SOURCE_RAMPS.secondary, secRamp]
  ]);
  const bottomMap = buildSwapMap([
    [SOURCE_RAMPS.primary, botRamp],
    [SOURCE_RAMPS.secondary, secRamp]
  ]);
  const secMap = buildSwapMap([[SOURCE_RAMPS.secondary, secRamp]]);

  const rawBuf = new Uint8ClampedArray(CELL * CELL * 4);

  const hasHat = Boolean(hat && hat.col >= 0 && hat.hidesTopHair);
  const UNDER_HAT_COL = {
    hair_0: 1,
    hair_1: 1,
    hair_2: 1,
    hair_3: 1,
    hair_4: 1,
    hair_5: 1,
    hair_6: 1,
    hair_7: 9,
    hair_8: 1,
    hair_9: 9,
    hair_10: 9,
    hair_11: 1,
    hair_12: 9,
    hair_13: 1
  };
  const effectiveHairCol = (hair && hair.col >= 0)
    ? (hasHat && UNDER_HAT_COL[hair.id] !== undefined ? UNDER_HAT_COL[hair.id] : hair.col)
    : -1;
  const hatClipTop = hasHat ? (bi === 2 ? 56 : 58) : -1;

  // Z-Order 11 camadas 128x128 (rosto+cabelo+barba unificados + braço frontal acima de roupas sem manga)
  if (coat && coat.col >= 0) blitCell(rawBuf, 'coatsBack', coat.col, bi, 0, 0, clothMap);
  if (effectiveHairCol >= 0) blitCell(rawBuf, 'hairs', effectiveHairCol, bi * 2 + 1, 0, 0, hairMap, hatClipTop);
  blitCell(rawBuf, 'bodies', bi, 0, 0, 0, skinMap);
  if (bottom && bottom.col >= 0) blitCell(rawBuf, 'bottoms', bottom.col, bi, 0, 0, bottomMap);
  if (top && top.col >= 0) blitCell(rawBuf, 'tops', top.col, bi, 0, 0, clothMap);
  if (coat && coat.col >= 0) blitCell(rawBuf, 'coats', coat.col, bi, 0, 0, clothMap);
  if (hasHat || effectiveHairCol < 0) {
    blitCell(rawBuf, 'heads', bi, 0, 0, 0, skinMap);
  }
  if (effectiveHairCol >= 0) {
    blitCell(rawBuf, 'hairs', effectiveHairCol, bi * 2, 0, 0, hairMap, hatClipTop);
  }
  if ((!top || top.col < 0 || [0, 1, 3, 4, 7, 9].includes(top.col)) && (!coat || ![3, 4].includes(coat.col))) {
    blitCell(rawBuf, 'frontArms', bi, 0, 0, 0, skinMap);
  }
  blitCell(rawBuf, 'hands', bi, 0, 0, 0, skinMap);
  if (acc && acc.col >= 0) blitCell(rawBuf, 'accessories', acc.col, bi, 0, 0, secMap);
  if (hat && hat.col >= 0) blitCell(rawBuf, 'hats', hat.col, bi, 0, 0, null);
  if (wpn && wpn.col >= 0) {
    const isBoot = wpn.id === 'wpn_cozinheiro_1';
    const isFistWrap = wpn.col === 0;
    const isFrontHip = wpn.id === 'wpn_atirador_0' || wpn.id === 'wpn_cozinheiro_0';
    const behindMaxX = (!isBoot && !isFistWrap && !isFrontHip && typeof body.weaponBehindMaxX === 'number')
      ? body.weaponBehindMaxX
      : -1;
    blitCell(rawBuf, 'weapons', wpn.col, (wpn.row || 0) * 3 + bi, 0, 0, null, -1, behindMaxX);
  }

  const outlined = applyOuterOutline(rawBuf);
  const { minX, maxX, minY, maxY } = getBufBounds(outlined);

  const cropX = Math.max(0, minX - 1);
  const cropY = Math.max(0, minY - 1);
  const cropW = Math.min(CELL - cropX, (maxX - minX + 1) + 2);
  const cropH = Math.min(CELL - cropY, (maxY - cropY + 1));

  // 3x Nearest-Neighbor puro (1:1 nativo sem mixels!) para combinar com sprites MUGEN/JUS
  const fullUrl = renderCroppedCanvas(outlined, cropX, cropY, cropW, cropH, cropW * 3, cropH * 3);

  // Thumb 128x128 recortado do busto/rosto 1:1 Nearest-Neighbor
  const bustSize = 32;
  const headCenterX = 63;
  const headTopY = 48;
  const bx = Math.max(0, Math.min(CELL - bustSize, Math.round(headCenterX - bustSize / 2)));
  const by = Math.max(0, Math.min(CELL - bustSize, Math.round(headTopY)));
  const thumbUrl = renderCroppedCanvas(outlined, bx, by, bustSize, bustSize, 128, 128);

  const faceSize = 24;
  const fx = Math.max(0, Math.min(CELL - faceSize, Math.round(63 - faceSize / 2)));
  const fy = Math.max(0, Math.min(CELL - faceSize, Math.round(60 - faceSize / 2)));
  const faceCloseUp = renderCroppedCanvas(outlined, fx, fy, faceSize, faceSize, 128, 128);

  const result = {
    key,
    full: fullUrl,
    thumb: thumbUrl,
    faceCloseUp,
    width: cropW,
    height: cropH,
    isFallback: false
  };

  if (COMPOSE_CACHE.size > 160) {
    const firstKey = COMPOSE_CACHE.keys().next().value;
    COMPOSE_CACHE.delete(firstKey);
  }
  COMPOSE_CACHE.set(key, result);
  return result;
}

/**
 * Generates a crisp 64x64 Nearest-Neighbor pixel-art thumbnail for a single part option
 * (used in the Creator visual grids, Tailor cards, and Wardrobe modal).
 */
export function composePartThumbSync(kind, itemId, appearance = {}) {
  if (typeof document === 'undefined' || !areCustomizerSheetsLoaded()) {
    return null;
  }
  const a = { ...DEFAULT_PROTAGONIST_APPEARANCE, ...(appearance || {}) };
  const beardColId = a.beardMatchHair ? a.hairColorId : a.beardColorId;
  const cacheKey = [
    kind,
    itemId,
    kind === 'body' || kind === 'eye' || kind === 'hair' || kind === 'beard' || kind === 'hat' || kind === 'accessory' || kind === 'top' || kind === 'bottom' ? a.skinColorId : '-',
    kind === 'eye' ? a.eyeColorId : '-',
    kind === 'hair' ? a.hairColorId : '-',
    kind === 'beard' ? beardColId : '-',
    kind === 'top' || kind === 'coat' ? a.primaryColorId : '-',
    kind === 'bottom' ? (a.bottomColorId || 'azul') : '-',
    kind === 'top' || kind === 'bottom' || kind === 'coat' || kind === 'accessory' ? a.secondaryColorId : '-'
  ].join('|');

  if (PART_THUMB_CACHE.has(cacheKey)) return PART_THUMB_CACHE.get(cacheKey);

  const skinRamp = byId(SKIN_PALETTES, a.skinColorId).ramp;
  const eyeRamp = byId(EYE_PALETTES, a.eyeColorId).ramp;
  const hairRamp = byId(HAIR_PALETTES, a.hairColorId).ramp;
  const beardRamp = byId(HAIR_PALETTES, beardColId).ramp;
  const priRamp = byId(CLOTH_PALETTES, a.primaryColorId).ramp;
  const botRamp = byId(CLOTH_PALETTES, a.bottomColorId || 'azul').ramp;
  const secRamp = byId(CLOTH_PALETTES, a.secondaryColorId).ramp;

  const skinMap = buildSwapMap([[SOURCE_RAMPS.skin, skinRamp]]);
  const eyeMap = buildSwapMap([[SOURCE_RAMPS.primary, eyeRamp]]);
  const hairMap = buildSwapMap([
    [SOURCE_RAMPS.skin, skinRamp],
    [SOURCE_RAMPS.primary, hairRamp]
  ]);
  const beardMap = buildSwapMap([[SOURCE_RAMPS.primary, beardRamp]]);
  const clothMap = buildSwapMap([[SOURCE_RAMPS.primary, priRamp], [SOURCE_RAMPS.secondary, secRamp]]);
  const bottomMap = buildSwapMap([[SOURCE_RAMPS.primary, botRamp], [SOURCE_RAMPS.secondary, secRamp]]);
  const secMap = buildSwapMap([[SOURCE_RAMPS.secondary, secRamp]]);

  const rawBuf = new Uint8ClampedArray(CELL * CELL * 4);
  let cx = 64;
  let cy = 64;
  let size = 48;
  let tightFit = false;

  if (kind === 'body') {
    const body = byId(BODY_TYPES, itemId);
    blitCell(rawBuf, 'bodies', body.index, 0, 0, 0, skinMap);
    tightFit = true;
  } else if (kind === 'eye') {
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    cx = 63; cy = 60; size = 24;
  } else if (kind === 'hair') {
    const hair = byId(HAIRS_CATALOG, itemId);
    if (hair && hair.col >= 0) blitCell(rawBuf, 'hairs', hair.col, 3, 0, 0, hairMap);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (hair && hair.col >= 0) blitCell(rawBuf, 'hairs', hair.col, 2, 0, 0, hairMap);
    cx = 63; cy = 60; size = 32;
  } else if (kind === 'beard') {
    const beard = byId(BEARDS_CATALOG, itemId);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (beard && beard.col >= 0) blitCell(rawBuf, 'beards', beard.col, 0, 0, 0, beardMap);
    cx = 63; cy = 63; size = 24;
  } else if (kind === 'hat') {
    const hat = byId(HATS_CATALOG, itemId);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (hat && hat.col >= 0) blitCell(rawBuf, 'hats', hat.col, 1, 0, 0, null);
    cx = 63; cy = 56; size = 32;
  } else if (kind === 'accessory') {
    const acc = byId(ACCESSORIES_CATALOG, itemId);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (acc && acc.col >= 0) blitCell(rawBuf, 'accessories', acc.col, 1, 0, 0, secMap);
    cx = 63; cy = 60; size = 24;
  } else if (kind === 'top') {
    const top = byId(TOPS_CATALOG, itemId);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (top && top.col >= 0) blitCell(rawBuf, 'tops', top.col, 1, 0, 0, clothMap);
    cx = 63; cy = 76; size = 34;
  } else if (kind === 'bottom') {
    const bottom = byId(BOTTOMS_CATALOG, itemId);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (bottom && bottom.col >= 0) blitCell(rawBuf, 'bottoms', bottom.col, 1, 0, 0, bottomMap);
    cx = 63; cy = 100; size = 38;
  } else if (kind === 'coat') {
    const coat = byId(COATS_CATALOG, itemId);
    if (coat && coat.col >= 0) blitCell(rawBuf, 'coatsBack', coat.col, 1, 0, 0, clothMap);
    blitCell(rawBuf, 'bodies', 1, 0, 0, 0, skinMap);
    if (coat && coat.col >= 0) blitCell(rawBuf, 'coats', coat.col, 1, 0, 0, clothMap);
    cx = 63; cy = 84; size = 44;
  } else if (kind === 'weapon') {
    const wpn = byId(WEAPONS_CATALOG, itemId);
    if (wpn && wpn.col >= 0) blitCell(rawBuf, 'weapons', wpn.col, (wpn.row || 0) * 3 + 1, 0, 0, null);
    tightFit = true;
  } else {
    return null;
  }

  const outlined = applyOuterOutline(rawBuf);
  let bx;
  let by;
  let bw;
  let bh;
  if (tightFit) {
    const b = getBufBounds(outlined);
    if (b.empty) return null;
    const rawW = b.maxX - b.minX + 1;
    const rawH = b.maxY - b.minY + 1;
    const sq = Math.max(rawW, rawH) + 6;
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    bx = Math.max(0, Math.min(CELL - Math.min(CELL, sq), Math.round(midX - sq / 2)));
    by = Math.max(0, Math.min(CELL - Math.min(CELL, sq), Math.round(midY - sq / 2)));
    bw = Math.min(CELL - bx, sq);
    bh = Math.min(CELL - by, sq);
  } else {
    bx = Math.max(0, Math.min(CELL - size, Math.round(cx - size / 2)));
    by = Math.max(0, Math.min(CELL - size, Math.round(cy - size / 2)));
    bw = size;
    bh = size;
  }

  const url = renderCroppedCanvas(outlined, bx, by, bw, bh, 64, 64);
  if (PART_THUMB_CACHE.size > 400) {
    const firstKey = PART_THUMB_CACHE.keys().next().value;
    PART_THUMB_CACHE.delete(firstKey);
  }
  PART_THUMB_CACHE.set(cacheKey, url);
  return url;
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
  PART_THUMB_CACHE.clear();
}
