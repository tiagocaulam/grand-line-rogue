import { CREW_POOL } from '../data/characters.js';
import { ISLAND_LIST } from '../data/islands.js';
import { PIXEL_MAPS } from '../data/assets.js';
import { formatBerries, formatBounty, formatNumber } from './helpers.js';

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

function drawContainBottom(ctx, img, x, y, w, h) {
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

  // Pré-carrega fundo oceânico e sprites de corpo inteiro (fallback para thumb)
  const bgImgPromise = loadImageCors(PIXEL_MAPS.oceanBg);
  const memberImgsPromise = Promise.all(
    allCrew.map(async (m) => {
      const tpl = CREW_POOL[m.charId];
      const fullImg = await loadImageCors(tpl?.images?.full);
      if (fullImg) return { member: m, tpl, img: fullImg };
      const thumbImg = await loadImageCors(tpl?.images?.thumb);
      return { member: m, tpl, img: thumbImg };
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
  const stageH = 268;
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
    isVictory ? 'CAMPANHA CONCLUÍDA  |  EAST BLUE LIBERTADO' : `FIM DA VIAGEM  |  ${(ISLAND_LIST[run.islandIndex]?.name || 'East Blue').toUpperCase()}`,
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
    drawCoverImage(ctx, bgImg, padX, stageY, W - padX * 2, stageH);
  } else {
    const seaGrad = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
    seaGrad.addColorStop(0, '#133b6b');
    seaGrad.addColorStop(1, '#081b33');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(padX, stageY, W - padX * 2, stageH);
  }
  const shade = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
  shade.addColorStop(0, 'rgba(6, 15, 29, 0.12)');
  shade.addColorStop(1, 'rgba(6, 15, 29, 0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(padX, stageY, W - padX * 2, stageH);

  // Organiza integrantes com capitão ao centro à frente e aliados escalonados nas laterais
  const count = memberAssets.length;
  const slots = [];
  if (count > 0) {
    const cap = memberAssets[0];
    const others = memberAssets.slice(1);
    const leftCount = Math.floor(others.length / 2);
    const leftSide = others.slice(0, leftCount);
    const rightSide = others.slice(leftCount);

    const centerX = W / 2;
    const stepX = count <= 3 ? 175 : count <= 5 ? 142 : count <= 7 ? 112 : 84;
    // Fundos primeiro (laterais mais distantes -> mais perto do centro -> capitão por último na frente)
    const maxDist = Math.max(leftSide.length, rightSide.length);
    for (let d = maxDist; d >= 1; d -= 1) {
      if (leftSide[d - 1]) {
        slots.push({ asset: leftSide[d - 1], cx: centerX - d * stepX, dist: d, isCap: false });
      }
      if (rightSide[d - 1]) {
        slots.push({ asset: rightSide[d - 1], cx: centerX + d * stepX, dist: d, isCap: false });
      }
    }
    slots.push({ asset: cap, cx: centerX, dist: 0, isCap: true });
  }

  for (const slot of slots) {
    const scaleFactor = slot.isCap ? 1.0 : Math.max(0.74, 0.94 - slot.dist * 0.06);
    const spriteH = Math.round((stageH - 18) * scaleFactor);
    const spriteW = Math.round(spriteH * 0.96);
    const drawX = Math.round(slot.cx - spriteW / 2);
    const drawY = stageY + stageH - spriteH - 6;

    if (slot.asset.img) {
      drawContainBottom(ctx, slot.asset.img, drawX, drawY, spriteW, spriteH);
    } else {
      ctx.fillStyle = 'rgba(20, 40, 70, 0.85)';
      ctx.beginPath();
      ctx.arc(slot.cx, stageY + stageH - 70, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slot.asset.tpl?.shortName || slot.asset.member.charId, slot.cx, stageY + stageH - 64);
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
