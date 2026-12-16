import { CREW_POOL } from '../data/characters.js';
import { ISLAND_LIST } from '../data/islands.js';
import { PIXEL_MAPS } from '../data/assets.js';
import { formatBerries, formatBounty, formatNumber } from './helpers.js';

export const CHAR_HEIGHT_SCALE = {
  chopper: 0.68,
  gaimon: 0.72,
  coby: 0.86,
  nami: 0.93,
  tashigi: 0.94,
  luffy: 0.96,
  usopp: 0.97,
  helmeppo_ally: 0.98,
  johnny: 1.00,
  yosaku: 1.00,
  zoro: 1.01,
  sanji: 1.01,
  gin: 1.02,
  cabaji_ally: 1.03,
  django_ally: 1.04,
  alvida_smooth: 1.04,
  carne: 1.05,
  fullbody_ally: 1.06,
  mohji_ally: 1.06,
  zeff: 1.44,
  patty: 1.11,
  higuma_ally: 1.12,
  smoker_ally: 1.13,
  pearl_ally: 1.16,
  // Mayhem crew heights
  vivi: 0.94,
  nico_robin: 1.00,
  perona_ally: 0.92,
  franky: 1.15,
  brook: 1.20,
  bon_clay: 1.08,
  arlong_ally: 1.18,
  buggy_ally: 1.03,
  enel_ally: 1.16,
  lucci_ally: 1.10,
  kid_ally: 1.09,
  bartolomeo: 1.12,
  ace: 1.00,
  sabo: 1.00,
  jinbe: 1.24,
  law: 1.02,
  hancock: 1.02,
  marco: 1.06,
  crocodile_ally: 1.17,
  doflamingo: 1.23,
  moria_ally: 1.32,
  rayleigh: 1.01,
  roger: 1.16,
  whitebeard: 1.34,
  garp: 1.22,
  shanks: 1.05,
  mihawk: 1.04,
  aokiji_ally: 1.21,
  kizaru_ally: 1.22,
  akainu_ally: 1.23,
  kaido_ally: 1.36,
  yamato_ally: 1.15,
  // Wave 2 heights
  kaya: 0.92,
  kureha: 0.96,
  bepo: 1.12,
  mansherry: 0.62,
  ivankov: 1.22,
  doc_q: 1.06,
  hody: 1.18,
  dragon: 1.12,
  blackbeard: 1.24,
  big_mom: 1.38,
  katakuri: 1.28,
  sengoku: 1.20,
  fujitora: 1.16,
  oden: 1.20,
  kuma: 1.34,
  magellan: 1.26,
  caesar: 1.10,
  cavendish: 1.02,
  jozu: 1.24,
  killer: 1.04
};

export function getCharHeightScale(charId) {
  return CHAR_HEIGHT_SCALE[charId] || 1.0;
}

export function computeCrewPhotoLayout(allCrew) {
  const list = allCrew || [];
  const total = list.length;
  if (total === 0) return [];

  const crowdFactor = total <= 3 ? 0.94 : total <= 5 ? 0.86 : total <= 8 ? 0.78 : 0.72;
  const captain = list[0];
  const capH = getCharHeightScale(captain?.charId);
  const placements = [
    {
      m: captain,
      index: 0,
      x: 50,
      bottomPct: 3,
      perspScale: 0.96,
      heightScale: capH,
      finalScale: Number(Math.min(1.06, 0.96 * crowdFactor * capH).toFixed(3)),
      z: 50,
      isCap: true,
      isBack: false
    }
  ];

  const others = list.slice(1).map((m, i) => ({
    m,
    index: i + 1,
    h: getCharHeightScale(m?.charId)
  }));
  others.sort((a, b) => a.h - b.h);

  const frontSlotsCount = total >= 6 ? 4 : Math.min(2, others.length);
  const frontPresets = [
    { x: 27, bottomPct: 5, perspScale: 0.91, z: 40 },
    { x: 73, bottomPct: 5, perspScale: 0.91, z: 40 },
    { x: 10, bottomPct: 7, perspScale: 0.87, z: 34 },
    { x: 90, bottomPct: 7, perspScale: 0.87, z: 34 }
  ];
  const backPresets = [
    { x: 38, bottomPct: 22, perspScale: 0.82, z: 22 },
    { x: 62, bottomPct: 22, perspScale: 0.82, z: 22 },
    { x: 18, bottomPct: 22, perspScale: 0.82, z: 22 },
    { x: 82, bottomPct: 22, perspScale: 0.82, z: 22 },
    { x: 50, bottomPct: 34, perspScale: 0.77, z: 16 },
    { x: 27, bottomPct: 34, perspScale: 0.77, z: 16 },
    { x: 73, bottomPct: 34, perspScale: 0.77, z: 16 },
    { x: 10, bottomPct: 34, perspScale: 0.77, z: 16 },
    { x: 90, bottomPct: 34, perspScale: 0.77, z: 16 }
  ];

  others.forEach((item, idx) => {
    if (idx < frontSlotsCount) {
      const p = frontPresets[idx];
      placements.push({
        m: item.m,
        index: item.index,
        x: p.x,
        bottomPct: p.bottomPct,
        perspScale: p.perspScale,
        heightScale: item.h,
        finalScale: Number(Math.min(1.06, p.perspScale * crowdFactor * item.h).toFixed(3)),
        z: p.z,
        isCap: false,
        isBack: false
      });
    } else {
      const bIdx = idx - frontSlotsCount;
      const p = backPresets[bIdx] || {
        x: 12 + ((bIdx * 19) % 76),
        bottomPct: 36,
        perspScale: 0.75,
        z: 14
      };
      placements.push({
        m: item.m,
        index: item.index,
        x: p.x,
        bottomPct: p.bottomPct,
        perspScale: p.perspScale,
        heightScale: item.h,
        finalScale: Number(Math.min(1.06, p.perspScale * crowdFactor * item.h).toFixed(3)),
        z: p.z,
        isCap: false,
        isBack: true
      });
    }
  });

  return placements.sort((a, b) => a.z - b.z);
}

function loadImageCors(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 5500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawCoverBottom(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + h - dh;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function trimImageToCanvas(img) {
  if (!img || typeof document === 'undefined') return img;
  try {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return img;
    const tmp = document.createElement('canvas');
    tmp.width = natW;
    tmp.height = natH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tctx) return img;
    tctx.drawImage(img, 0, 0, natW, natH);
    const data = tctx.getImageData(0, 0, natW, natH).data;
    let minX = natW;
    let minY = natH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < natH; y += 1) {
      const off = y * natW * 4;
      for (let x = 0; x < natW; x += 1) {
        if (data[off + x * 4 + 3] > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) return img;
    const outW = maxX - minX + 1;
    const outH = maxY - minY + 1;
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    if (!octx) return img;
    octx.drawImage(tmp, minX, minY, outW, outH, 0, 0, outW, outH);
    return out;
  } catch {
    return img;
  }
}

function drawContainBottom(ctx, img, x, y, w, h) {
  if (!img) return;
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + h - dh;
  ctx.drawImage(img, dx, dy, dw, dh);
}

export async function exportRunSummaryImage(run) {
  if (!run || typeof document === 'undefined') {
    throw new Error('Ambiente sem suporte a Canvas.');
  }

  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const captain = run.crew?.[0] || allCrew[0] || null;
  const capTpl = captain ? CREW_POOL[captain.charId] : null;
  const crewTitle = capTpl?.id === 'luffy'
    ? 'Bando do Chapéu de Palha'
    : `Bando de ${capTpl?.shortName || 'Piratas'}`;

  const isVictory = run.status === 'victory';
  const islandsConquered = isVictory ? ISLAND_LIST.length : Math.min(ISLAND_LIST.length, run.islandIndex || 0);
  const mvp = [...allCrew].sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0))[0] || captain;
  const mvpName = mvp ? (CREW_POOL[mvp.charId]?.shortName || mvp.charId) : '-';
  const mvpDmg = mvp?.damageDealt || 0;

  // Pré-carrega fundo do convés do navio e sprites de corpo inteiro (fallback para thumb)
  const bgImgPromise = loadImageCors(PIXEL_MAPS.shipDeckBg || PIXEL_MAPS.oceanBg);
  const memberImgsPromise = Promise.all(
    allCrew.map(async (m) => {
      const tpl = CREW_POOL[m.charId];
      const fullSrc = tpl?.images?.full;
      const fullImg = await loadImageCors(fullSrc);
      if (fullImg) {
        const img = fullSrc?.startsWith('data:image/svg+xml') ? fullImg : trimImageToCanvas(fullImg);
        return { member: m, tpl, img };
      }
      const thumbSrc = tpl?.images?.thumb;
      const thumbImg = await loadImageCors(thumbSrc);
      const img = thumbImg ? (thumbSrc?.startsWith('data:image/svg+xml') ? thumbImg : trimImageToCanvas(thumbImg)) : null;
      return { member: m, tpl, img };
    })
  );

  const [bgImg, memberAssets] = await Promise.all([bgImgPromise, memberImgsPromise]);

  // Calcula layout dinâmico conforme quantidade de posters
  const W = 1080;
  const padX = 36;
  const posterCols = Math.min(5, Math.max(2, allCrew.length));
  const posterGap = 14;
  const posterW = Math.floor((W - padX * 2 - posterGap * (posterCols - 1)) / posterCols);
  const posterH = Math.round(posterW * 1.38);
  const posterRows = Math.max(1, Math.ceil(allCrew.length / posterCols));
  const postersSectionH = 56 + posterRows * (posterH + posterGap);

  const headerH = 112;
  const stageY = headerH + 14;
  const stageH = 340;
  const statsY = stageY + stageH + 16;
  const statsH = 98;
  const postersY = statsY + statsH + 18;
  const H = postersY + postersSectionH + 34;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fundo principal
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#071324');
  bgGrad.addColorStop(1, '#0d223f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Moldura externa dourada
  ctx.strokeStyle = '#d4a63c';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 16);
  ctx.stroke();

  // Cabeçalho
  ctx.fillStyle = isVictory ? '#9df5c4' : '#fda4af';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(
    isVictory ? 'CAMPANHA CONCLUÍDA  |  GRAND LINE CONQUISTADA' : `FIM DA VIAGEM  |  ${(ISLAND_LIST[run.islandIndex]?.name || 'Grand Line').toUpperCase()}`,
    padX,
    46
  );

  ctx.fillStyle = '#ffe38e';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(crewTitle.toUpperCase(), padX, 86);

  // Total de Recompensa à direita do cabeçalho
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8c3e6';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('RECOMPENSA TOTAL DO BANDO', W - padX, 46);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText(formatBounty(run.bounty), W - padX, 86);
  ctx.textAlign = 'left';

  // Palco do bando em corpo inteiro (sem poster, sprites sobrepostos em profundidade)
  ctx.save();
  drawRoundedRect(ctx, padX, stageY, W - padX * 2, stageH, 14);
  ctx.clip();
  if (bgImg) {
    drawCoverBottom(ctx, bgImg, padX, stageY, W - padX * 2, stageH);
  } else {
    const seaGrad = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
    seaGrad.addColorStop(0, '#133b6b');
    seaGrad.addColorStop(1, '#081b33');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(padX, stageY, W - padX * 2, stageH);
  }
  const shade = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
  shade.addColorStop(0, 'rgba(6, 15, 29, 0.04)');
  shade.addColorStop(1, 'rgba(6, 15, 29, 0.26)');
  ctx.fillStyle = shade;
  ctx.fillRect(padX, stageY, W - padX * 2, stageH);

  // Formacao em perspectiva 2.5D com alturas proporcionais ao anime
  const layoutSlots = computeCrewPhotoLayout(allCrew);
  const stageW = W - padX * 2;
  const baseH = 248;

  for (const slot of layoutSlots) {
    const asset = memberAssets[slot.index];
    const cx = padX + Math.round(stageW * (slot.x / 100));
    const footY = stageY + stageH - Math.round(stageH * (slot.bottomPct / 100));
    const targetH = Math.round(baseH * slot.finalScale);

    // Sombra suave no piso do conves para profundidade
    ctx.save();
    ctx.fillStyle = 'rgba(2, 8, 18, 0.44)';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 2, Math.round(52 * slot.finalScale), Math.round(9 * slot.finalScale), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (asset?.img) {
      const iw = asset.img.naturalWidth || asset.img.width || 1;
      const ih = asset.img.naturalHeight || asset.img.height || 1;
      const maxW = Math.round(targetH * 1.65);
      let drawH = targetH;
      let drawW = Math.round(drawH * (iw / ih));
      if (drawW > maxW) {
        drawW = maxW;
        drawH = Math.round(drawW / (iw / ih));
      }
      const drawX = Math.round(cx - drawW / 2);
      const drawY = footY - drawH;
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(asset.img, drawX, drawY, drawW, drawH);
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      ctx.fillStyle = 'rgba(20, 40, 70, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, footY - 54, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(asset?.tpl?.shortName || slot.m?.charId || '', cx, footY - 48);
      ctx.textAlign = 'left';
    }
  }

  // Etiqueta com tamanho do bando sobre o palco
  ctx.fillStyle = 'rgba(8, 19, 36, 0.86)';
  drawRoundedRect(ctx, padX + 14, stageY + 14, 240, 32, 8);
  ctx.fill();
  ctx.strokeStyle = '#d4a63c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffe38e';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`TRIPULAÇÃO: ${allCrew.length} PIRATAS`, padX + 28, stageY + 35);
  ctx.restore();

  ctx.strokeStyle = '#3b6496';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, padX, stageY, W - padX * 2, stageH, 14);
  ctx.stroke();

  // Painel de estatísticas da Run
  const metrics = [
    { label: 'MVP (MAIOR DANO)', value: `${mvpName} (${formatNumber(mvpDmg)})` },
    { label: 'ILHAS CONQUISTADAS', value: `${islandsConquered} / ${ISLAND_LIST.length}` },
    { label: 'ADVERSÁRIOS VENCIDOS', value: `${run.stats?.enemiesDefeated || 0} (${run.stats?.battlesWon || 0} lutas)` },
    { label: 'BERRIES (OURO FINAL)', value: formatBerries(run.berries) },
    { label: 'DANO TOTAL DO BANDO', value: formatNumber(run.stats?.totalDamage || 0) }
  ];
  const metricGap = 12;
  const metricW = Math.floor((W - padX * 2 - metricGap * (metrics.length - 1)) / metrics.length);

  metrics.forEach((m, idx) => {
    const mx = padX + idx * (metricW + metricGap);
    ctx.fillStyle = '#10233d';
    drawRoundedRect(ctx, mx, statsY, metricW, statsH, 10);
    ctx.fill();
    ctx.strokeStyle = '#2d4e7a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#92b2db';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(m.label, mx + 12, statsY + 32);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(m.value, mx + 12, statsY + 66, metricW - 24);
  });

  // Seção de Posters WANTED individuais
  ctx.fillStyle = '#ffe38e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`CARTAZES WANTED INDIVIDUAIS (${allCrew.length})`, padX, postersY + 24);

  memberAssets.forEach(({ member, tpl, img }, idx) => {
    const col = idx % posterCols;
    const row = Math.floor(idx / posterCols);
    const px = padX + col * (posterW + posterGap);
    const py = postersY + 42 + row * (posterH + posterGap);

    // Papel de pergaminho
    ctx.fillStyle = '#f2dec0';
    drawRoundedRect(ctx, px, py, posterW, posterH, 8);
    ctx.fill();
    ctx.strokeStyle = '#6f4e2a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#2c1b0e';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('WANTED', px + posterW / 2, py + 22);

    // Quadro da arte completa
    const frameX = px + 10;
    const frameY = py + 30;
    const frameW = posterW - 20;
    const frameH = posterH - 96;
    ctx.fillStyle = '#382514';
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.strokeStyle = '#593b1d';
    ctx.lineWidth = 2;
    ctx.strokeRect(frameX, frameY, frameW, frameH);

    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX + 2, frameY + 2, frameW - 4, frameH - 4);
      ctx.clip();
      drawContainBottom(ctx, img, frameX + 2, frameY + 2, frameW - 4, frameH - 4);
      ctx.restore();
    }

    ctx.fillStyle = '#241407';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText((tpl?.shortName || member.charId).toUpperCase(), px + posterW / 2, py + posterH - 44, posterW - 14);

    ctx.fillStyle = '#5c3d1e';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`${tpl?.role || 'Pirata'} Nv.${member.level}`, px + posterW / 2, py + posterH - 28, posterW - 14);

    ctx.fillStyle = '#241407';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(formatBounty(member.bounty), px + posterW / 2, py + posterH - 10, posterW - 14);
    ctx.textAlign = 'left';
  });

  // Marca d'água discreta no rodapé
  ctx.fillStyle = '#7da0cc';
  ctx.font = '12px sans-serif';
  ctx.fillText('One Piece: Grand Line Rogue', padX, H - 16);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const fileName = `grand-line-rogue-${isVictory ? 'vitoria' : 'jornada'}.png`;
  const link = document.createElement('a');
  if (blob) {
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } else {
    link.href = canvas.toDataURL('image/png');
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
