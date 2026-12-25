import { PNG_SPRITE_MAP, getCharacterSpriteImages } from '../data/character_sprites.js';
import { CREW_POOL } from '../data/characters.js';

const TRIM_CACHE = new Map();

export function getUnitBattleSpriteUrl(unit) {
  const id = unit?.charId || unit?.id;
  if (id === 'custom_hero') {
    return CREW_POOL.custom_hero?.images?.full || unit?.images?.full || unit?.images?.thumb || '';
  }
  if (!unit?.isGeneric) {
    if (id && PNG_SPRITE_MAP[id]) {
      return `assets/sprites/${PNG_SPRITE_MAP[id]}.png`;
    }
    if (id) {
      return getCharacterSpriteImages({ id, type: unit?.type, role: unit?.role }).full;
    }
  }
  return unit?.battleSprite || unit?.images?.full || unit?.images?.thumb || '';
}

export function getTrimmedSpriteUrl(url) {
  if (!url) return Promise.resolve('');
  if (
    url.startsWith('data:image/svg+xml') ||
    url.startsWith('data:image/png') ||
    url.startsWith('assets/sprites/')
  ) {
    return Promise.resolve(url);
  }
  if (TRIM_CACHE.has(url)) return TRIM_CACHE.get(url);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    const p = Promise.resolve(url);
    TRIM_CACHE.set(url, p);
    return p;
  }

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve(url);
          return;
        }

        const maxDim = 800;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));

        const tmp = document.createElement('canvas');
        tmp.width = w;
        tmp.height = h;
        const ctx = tmp.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(url);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);

        let imageData;
        try {
          imageData = ctx.getImageData(0, 0, w, h);
        } catch {
          resolve(url);
          return;
        }

        const data = imageData.data;
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y += 1) {
          const rowOffset = y * w * 4;
          for (let x = 0; x < w; x += 1) {
            if (data[rowOffset + x * 4 + 3] > 16) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          resolve(url);
          return;
        }

        const padSide = 2;
        const padTop = 2;
        const cropX = Math.max(0, minX - padSide);
        const cropY = Math.max(0, minY - padTop);
        const cropMaxX = Math.min(w - 1, maxX + padSide);
        // 0px padding na base para ancorar os pes exatamente no chao do palco
        const cropMaxY = maxY;
        const outW = Math.max(1, cropMaxX - cropX + 1);
        const outH = Math.max(1, cropMaxY - cropY + 1);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(url);
          return;
        }
        outCtx.drawImage(tmp, cropX, cropY, outW, outH, 0, 0, outW, outH);
        resolve(outCanvas.toDataURL('image/png'));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });

  TRIM_CACHE.set(url, promise);
  return promise;
}
