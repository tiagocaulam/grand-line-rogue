import { FRUITS } from '../data/fruits.js';
import { esc } from './helpers.js';

const KIND_ACCENT = {
  impact: '#ff5252',
  slash: '#38bdf8',
  pierce: '#facc15',
  fire: '#ff7b29',
  explosive: '#ff6b2b',
  electric: '#ffe64d',
  ice: '#7dd3fc',
  dark: '#c084fc',
  heal: '#4be384'
};

function spawnTempEl(vfxLayer, className, html, cssText, ttlMs = 520) {
  if (!vfxLayer) return null;
  const el = document.createElement('div');
  el.className = className;
  if (cssText) el.style.cssText = cssText;
  if (html) el.innerHTML = html;
  vfxLayer.appendChild(el);
  setTimeout(() => el.remove(), ttlMs);
  return el;
}

export function spawnSpecialBanner(vfxLayer, actor, moveName, accentColor = '#facc15', isFruitSpecial = false, isImu = false) {
  if (!vfxLayer || !actor) return;
  const tag = isImu ? 'SENTENÇA DO TRONO VAZIO' : isFruitSpecial ? 'ESPECIAL AKUMA NO MI' : 'TÉCNICA ESPECIAL';
  const cls = `vfx-special-banner ${isFruitSpecial ? 'is-fruit' : ''} ${isImu ? 'is-imu' : ''}`;
  spawnTempEl(
    vfxLayer,
    cls,
    `
      <div class="vfx-banner-strip" style="--banner-accent:${esc(accentColor)}">
        <span class="vfx-banner-tag">${esc(tag)}</span>
        <strong class="vfx-banner-move">${esc(moveName)}</strong>
        <span class="vfx-banner-actor">${esc(actor.shortName || actor.name || '')}</span>
      </div>
    `,
    '',
    820
  );
}

export function spawnZoanTransformPoof(vfxLayer, center, auraColor = '#facc15', isRevert = false) {
  if (!vfxLayer || !center) return;
  const puffs = Array.from({ length: 8 }, (_, idx) => {
    const ang = (idx / 8) * 360 + Math.round(Math.random() * 18);
    const dist = isRevert ? 26 + (idx % 2) * 12 : 34 + (idx % 3) * 14;
    const size = isRevert ? 22 : 28;
    return `<span class="vfx-zoan-puff" style="--ang:${ang}deg;--dist:${dist}px;--psize:${size}px"></span>`;
  }).join('');
  spawnTempEl(
    vfxLayer,
    `vfx-zoan-poof ${isRevert ? 'is-revert' : ''}`,
    `<span class="vfx-zoan-flash" style="--aura:${esc(auraColor)}"></span>${puffs}`,
    `left:${center.x}px;top:${center.y}px;--aura:${esc(auraColor)};`,
    640
  );
}

export function spawnTravelingProjectile(vfxLayer, from, to, dmgKind = 'pierce', color = '#facc15', isHeavy = false, travelMs = 230) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const proj = document.createElement('div');
  proj.className = `vfx-travel-proj is-${esc(dmgKind || 'pierce')} ${isHeavy ? 'is-heavy' : ''}`;
  proj.style.cssText = `left:${from.x}px;top:${from.y}px;--proj-color:${esc(color)};`;
  proj.innerHTML = `
    <span class="vfx-travel-tail" style="transform:rotate(${deg}deg)"></span>
    <span class="vfx-travel-core"></span>
  `;
  vfxLayer.appendChild(proj);
  if (typeof proj.animate === 'function') {
    const anim = proj.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.75)', opacity: 0.95 },
        { transform: `translate(${dx}px, ${dy}px) translate(-50%, -50%) scale(${isHeavy ? 1.35 : 1.1})`, opacity: 1 }
      ],
      { duration: travelMs, easing: 'cubic-bezier(0.22, 0.8, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => proj.remove();
  } else {
    setTimeout(() => proj.remove(), travelMs);
  }
}

export function spawnSlashEffect(vfxLayer, center, isHeavy = false, color = '#48e5ff') {
  if (!vfxLayer || !center) return;
  const angles = isHeavy ? [-42, 42] : [-38 + Math.round((Math.random() - 0.5) * 16)];
  angles.forEach((deg, idx) => {
    const size = isHeavy ? 142 : 114;
    spawnTempEl(
      vfxLayer,
      `vfx-slash-arc ${isHeavy ? 'is-heavy' : ''}`,
      `
        <svg viewBox="0 0 96 96" width="${size}" height="${size}" aria-hidden="true">
          <path d="M10,84 Q42,36 86,10 Q56,48 16,88 Z" fill="${esc(color)}" opacity="0.94" />
          <path d="M18,78 Q45,42 78,16 Q54,48 22,82 Z" fill="#ffffff" />
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;--slash-rot:${deg}deg;animation-delay:${idx * 75}ms;`,
      isHeavy ? 560 : 420
    );
  });
}

export function spawnPunchEffect(vfxLayer, center, isHeavy = false, color = '#ffb703') {
  if (!vfxLayer || !center) return;
  spawnTempEl(
    vfxLayer,
    `vfx-punch-burst ${isHeavy ? 'is-heavy' : ''}`,
    `
      <span class="vfx-impact-ring" style="--ring-color:${esc(color)}"></span>
      <span class="vfx-speed-line" style="--ang:0deg"></span>
      <span class="vfx-speed-line" style="--ang:45deg"></span>
      <span class="vfx-speed-line" style="--ang:90deg"></span>
      <span class="vfx-speed-line" style="--ang:135deg"></span>
      <span class="vfx-speed-line" style="--ang:180deg"></span>
      <span class="vfx-speed-line" style="--ang:225deg"></span>
      <span class="vfx-speed-line" style="--ang:270deg"></span>
      <span class="vfx-speed-line" style="--ang:315deg"></span>
    `,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 520 : 390
  );
}

export function spawnGatlingBarrage(vfxLayer, from, to, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const count = opts.heavy ? 9 : 6;
  const isFire = Boolean(opts.isFire);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(48, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const armColor = isFire ? '#ff7b29' : opts.gear ? '#f8fafc' : '#f1b993';
  const fistColor = isFire ? '#dc2626' : opts.gear ? '#1f2937' : '#d62828';
  const glowColor = isFire ? '#fde047' : opts.gear ? '#f8fafc' : '#ffd166';

  for (let i = 0; i < count; i += 1) {
    const spreadY = ((i % 2 === 0 ? -1 : 1) * (10 + (i % 3) * 11)) + (Math.random() - 0.5) * 8;
    const delay = i * (opts.heavy ? 48 : 56);
    const armLen = Math.round(dist * (0.86 + Math.random() * 0.16));

    setTimeout(() => {
      if (!vfxLayer.isConnected) return;
      spawnTempEl(
        vfxLayer,
        'vfx-gatling-arm',
        `
          <div class="vfx-gatling-stretch" style="width:${armLen}px;background:linear-gradient(90deg, transparent 0%, ${armColor} 32%, ${armColor} 100%);box-shadow:0 0 8px ${glowColor};">
            <span class="vfx-gatling-fist" style="background:${fistColor};border-color:${glowColor};"></span>
          </div>
        `,
        `left:${from.x}px;top:${from.y + spreadY}px;transform-origin:0 50%;transform:rotate(${angleDeg}deg);`,
        240
      );
      spawnTempEl(
        vfxLayer,
        'vfx-punch-burst is-mini',
        `<span class="vfx-impact-ring" style="--ring-color:${esc(glowColor)}"></span>`,
        `left:${to.x + (Math.random() - 0.5) * 28}px;top:${to.y + spreadY * 0.85}px;`,
        220
      );
    }, delay);
  }
}

export function spawnSkyLightningEffect(vfxLayer, center, isMega = false) {
  if (!vfxLayer || !center) return;
  spawnTempEl(vfxLayer, `vfx-sky-flash ${isMega ? 'is-mega' : ''}`, '', '', isMega ? 420 : 260);

  const boltH = Math.max(100, Math.round(center.y + 12));
  const boltW = isMega ? 110 : 62;
  const segments = 8;
  const mainPts = [];
  const forkPts = [];
  for (let i = 0; i <= segments; i += 1) {
    const py = Math.round((i / segments) * boltH);
    let px = boltW / 2;
    if (i > 0 && i < segments) {
      px = Math.max(8, Math.min(boltW - 8, Math.round(boltW / 2 + (i % 2 === 0 ? -1 : 1) * (10 + Math.random() * (isMega ? 18 : 11)))));
    }
    mainPts.push(`${px},${py}`);
    if (i >= 3 && i <= 6) {
      forkPts.push(`${Math.min(boltW - 4, px + (i - 2) * (isMega ? 11 : 7))},${py}`);
    }
  }
  const poly = mainPts.join(' ');
  const forkPoly = forkPts.join(' ');

  if (isMega) {
    spawnTempEl(
      vfxLayer,
      'vfx-mega-pillar is-electric',
      '',
      `left:${center.x}px;height:${boltH + 20}px;`,
      520
    );
  }

  spawnTempEl(
    vfxLayer,
    'vfx-sky-lightning',
    `
      <svg viewBox="0 0 ${boltW} ${boltH}" width="${boltW}" height="${boltH}" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${poly}" fill="none" stroke="#ffbe0b" stroke-width="${isMega ? 18 : 11}" stroke-linejoin="miter" opacity="0.58" />
        <polyline points="${poly}" fill="none" stroke="#ffe64d" stroke-width="${isMega ? 8 : 5}" stroke-linejoin="miter" />
        <polyline points="${poly}" fill="none" stroke="#ffffff" stroke-width="${isMega ? 3.5 : 2}" stroke-linejoin="miter" />
        ${forkPts.length > 1 ? `<polyline points="${forkPoly}" fill="none" stroke="#fef08a" stroke-width="2.5" opacity="0.88" />` : ''}
      </svg>
    `,
    `left:${center.x - boltW / 2}px;top:0px;width:${boltW}px;height:${boltH}px;`,
    isMega ? 440 : 300
  );

  spawnTempEl(
    vfxLayer,
    'vfx-electric-sparks',
    [0, 45, 90, 135, 180, 225, 270, 315]
      .map((ang) => `<span class="spark-ray" style="--ang:${ang}deg"></span>`)
      .join(''),
    `left:${center.x}px;top:${center.y}px;`,
    360
  );
}

export function spawnFireEruptionEffect(vfxLayer, center, isHeavy = false) {
  if (!vfxLayer || !center) return;
  if (isHeavy) {
    spawnTempEl(
      vfxLayer,
      'vfx-fire-pillar',
      '',
      `left:${center.x}px;height:${Math.max(120, Math.round(center.y + 34))}px;`,
      540
    );
  }
  const embers = Array.from({ length: isHeavy ? 10 : 6 }, (_, idx) => {
    const ang = (idx / (isHeavy ? 10 : 6)) * 360 + Math.round(Math.random() * 20);
    return `<span class="vfx-ember" style="--ang:${ang}deg;--dist:${isHeavy ? 62 : 42}px"></span>`;
  }).join('');
  spawnTempEl(
    vfxLayer,
    `vfx-fire-blast ${isHeavy ? 'is-heavy' : ''}`,
    `<span class="vfx-fire-core"></span>${embers}`,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 520 : 380
  );
}

export function spawnIceSpikesEffect(vfxLayer, center, isHeavy = false) {
  if (!vfxLayer || !center) return;
  const count = isHeavy ? 5 : 3;
  const spikes = Array.from({ length: count }, (_, idx) => {
    const ox = (idx - (count - 1) / 2) * (isHeavy ? 20 : 16);
    const h = (idx === Math.floor(count / 2) ? 76 : 52) * (isHeavy ? 1.25 : 1);
    const rot = (idx - (count - 1) / 2) * 14;
    return `<span class="vfx-ice-spike" style="--ox:${ox}px;--sh:${Math.round(h)}px;--rot:${rot}deg;animation-delay:${idx * 35}ms"></span>`;
  }).join('');
  spawnTempEl(
    vfxLayer,
    'vfx-ice-cluster',
    `${spikes}<span class="vfx-ice-ring"></span>`,
    `left:${center.x}px;top:${center.y + 18}px;`,
    540
  );
}

export function spawnDarkVortexEffect(vfxLayer, center, isHeavy = false, isQuake = false) {
  if (!vfxLayer || !center) return;
  if (isQuake) {
    spawnTempEl(
      vfxLayer,
      'vfx-quake-cracks',
      `
        <svg viewBox="0 0 160 160" width="${isHeavy ? 180 : 130}" height="${isHeavy ? 180 : 130}" aria-hidden="true">
          <circle cx="80" cy="80" r="24" fill="rgba(255,255,255,0.45)" />
          <path d="M80 80 L25 32 M80 80 L138 28 M80 80 L18 112 M80 80 L144 126 M80 80 L76 12 M80 80 L88 148 M46 50 L36 74 M112 52 L130 68" stroke="#ffffff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          <path d="M80 80 L25 32 M80 80 L138 28 M80 80 L18 112 M80 80 L144 126 M80 80 L76 12 M80 80 L88 148" stroke="#38bdf8" stroke-width="1.5" fill="none" opacity="0.85"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      520
    );
    return;
  }
  spawnTempEl(
    vfxLayer,
    `vfx-dark-vortex ${isHeavy ? 'is-heavy' : ''}`,
    `<span class="vfx-vortex-ring"></span><span class="vfx-vortex-core"></span>`,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 560 : 400
  );
}

export function spawnLaserBeam(vfxLayer, from, to, color = '#facc15', isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(40, Math.hypot(dx, dy));
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  spawnTempEl(
    vfxLayer,
    `vfx-laser-beam ${isHeavy ? 'is-heavy' : ''}`,
    `<span class="vfx-beam-core" style="background:#ffffff;box-shadow:0 0 12px ${esc(color)}, 0 0 26px ${esc(color)};"></span>`,
    `left:${from.x}px;top:${from.y}px;width:${Math.round(len)}px;transform-origin:0 50%;transform:rotate(${deg}deg);--beam-color:${esc(color)};`,
    isHeavy ? 360 : 250
  );
}

export function spawnImuAttackVfx(vfxLayer, stageWrap, moveName, targetCenters, triggerScreenShake) {
  if (!vfxLayer) return;
  const lower = String(moveName || '').toLowerCase();
  if (lower.includes('chama') || lower.includes('mother flame')) {
    spawnTempEl(vfxLayer, 'vfx-imu-flash is-flame', '', '', 700);
    const rect = stageWrap?.getBoundingClientRect?.();
    const beamX = Math.round((rect?.width || 640) * 0.34);
    const beamH = Math.round(rect?.height || 360);
    spawnTempEl(
      vfxLayer,
      'vfx-mother-flame-pillar',
      `<div class="vfx-mother-core"></div>`,
      `left:${beamX}px;height:${beamH + 20}px;`,
      860
    );
    targetCenters.forEach((c, idx) => {
      setTimeout(() => spawnFireEruptionEffect(vfxLayer, c, true), 120 + idx * 45);
    });
    if (triggerScreenShake) triggerScreenShake(520);
    return;
  }

  if (lower.includes('trono') || lower.includes('soberania')) {
    spawnTempEl(vfxLayer, 'vfx-imu-flash is-void', '', '', 580);
    spawnTempEl(vfxLayer, 'vfx-imu-eye-flash', '', '', 620);
    targetCenters.forEach((c, idx) => {
      setTimeout(() => spawnDarkVortexEffect(vfxLayer, c, true, false), idx * 40);
    });
    if (triggerScreenShake) triggerScreenShake(380);
    return;
  }

  // Flechas do Abismo
  targetCenters.forEach((c, idx) => {
    setTimeout(() => {
      spawnTempEl(
        vfxLayer,
        'vfx-shadow-arrow',
        `
          <svg viewBox="0 0 80 18" width="84" height="20" aria-hidden="true">
            <path d="M0,9 L62,9 L54,2 L78,9 L54,16 L62,9 Z" fill="#dc2626" stroke="#0b0410" stroke-width="1.5"/>
            <path d="M10,9 L68,9" stroke="#fca5a5" stroke-width="2"/>
          </svg>
        `,
        `left:${c.x}px;top:${c.y}px;`,
        320
      );
      spawnDarkVortexEffect(vfxLayer, c, false, false);
    }, idx * 42);
  });
  if (triggerScreenShake) triggerScreenShake(260);
}

/**
 * Dispatcher central de VFX cinematográficos do Grand Line Rogue v10.
 */
export function playAttackVfx(ctx, payload) {
  const { vfxLayer, stageWrap, getUnitVisualCenter, triggerScreenShake } = ctx || {};
  if (!vfxLayer || !payload?.actor) return;
  const { actor, hits = [], moveName = '', dmgKind = 'impact', usedMoveSlot = '', moveFruitId = null, isSpecialMove = false } = payload;

  const isFruitSpecial = usedMoveSlot === 'fruit_special';
  const fruit = (moveFruitId || actor.fruitId) ? FRUITS[moveFruitId || actor.fruitId] || null : null;
  const accent = isFruitSpecial
    ? (fruit?.transformAuraColor || KIND_ACCENT[dmgKind] || '#f43f5e')
    : actor.isImu
      ? '#dc2626'
      : (KIND_ACCENT[dmgKind] || '#facc15');

  if (isSpecialMove || usedMoveSlot === 'special' || isFruitSpecial) {
    spawnSpecialBanner(vfxLayer, actor, moveName, accent, isFruitSpecial, Boolean(actor.isImu));
  }

  const from = getUnitVisualCenter(actor.uid);
  const validTargets = hits
    .filter((h) => !h.healAmount && !h.dodged && !h.logiaImmune)
    .map((h) => getUnitVisualCenter(h.targetUid))
    .filter(Boolean);

  if (validTargets.length === 0) return;

  if (actor.isImu) {
    spawnImuAttackVfx(vfxLayer, stageWrap, moveName, validTargets, triggerScreenShake);
    return;
  }

  const lowerName = String(moveName || '').toLowerCase();
  const isGatling = /gatling|organ|storm|elephant|kong|hydra|hawk|orochi|bajrang|jet/.test(lowerName)
    || (actor.charId === 'luffy' && dmgKind === 'impact' && (isSpecialMove || usedMoveSlot === 'tactical' || usedMoveSlot === 'fruit_basic' || hits.length > 1));
  const isQuake = moveFruitId === 'gura_gura' || actor.fruitId === 'gura_gura' || /gura|terremoto|quake|tsunami/.test(lowerName);
  const isLaser = moveFruitId === 'pika_pika' || actor.fruitId === 'pika_pika' || /yasakani|beam|laser|pika|radical/.test(lowerName);

  const isRangedActor = actor.row === 'back' || ['fire', 'ice', 'dark', 'pierce', 'explosive'].includes(dmgKind);
  const travelMs = isSpecialMove ? 250 : 210;

  // Para múltiplos golpes no mesmo alvo, limita a 4 rajadas visuais escalonadas
  const targetHitCounts = new Map();
  const hitCenters = [];
  for (const h of hits) {
    if (h.healAmount || h.dodged || h.logiaImmune) continue;
    const c = getUnitVisualCenter(h.targetUid);
    if (!c) continue;
    const prevCount = targetHitCounts.get(h.targetUid) || 0;
    if (prevCount >= 4) continue;
    targetHitCounts.set(h.targetUid, prevCount + 1);
    hitCenters.push({ center: c, idxOnTarget: prevCount });
  }

  const spawnBurst = (c, delayMs) => {
    setTimeout(() => {
      if (!vfxLayer.isConnected) return;
      if (isQuake) {
        spawnDarkVortexEffect(vfxLayer, c, isSpecialMove || isFruitSpecial, true);
      } else if (dmgKind === 'electric') {
        spawnSkyLightningEffect(vfxLayer, c, isSpecialMove || isFruitSpecial);
      } else if (dmgKind === 'slash') {
        spawnSlashEffect(vfxLayer, c, isSpecialMove || isFruitSpecial, '#48e5ff');
      } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
        spawnFireEruptionEffect(vfxLayer, c, isSpecialMove || isFruitSpecial);
      } else if (dmgKind === 'ice') {
        spawnIceSpikesEffect(vfxLayer, c, isSpecialMove || isFruitSpecial);
      } else if (dmgKind === 'dark') {
        spawnDarkVortexEffect(vfxLayer, c, isSpecialMove || isFruitSpecial, false);
      } else {
        spawnPunchEffect(vfxLayer, c, isSpecialMove || isFruitSpecial, accent);
      }
    }, delayMs);
  };

  if (isGatling && from) {
    const primary = validTargets[0];
    spawnGatlingBarrage(vfxLayer, from, primary, {
      heavy: isSpecialMove || isFruitSpecial,
      isFire: dmgKind === 'fire' || lowerName.includes('red hawk') || lowerName.includes('rocc'),
      gear: moveFruitId === 'gomu_gomu' || actor.fruitId === 'gomu_gomu'
    });
    if (triggerScreenShake && (isSpecialMove || isFruitSpecial)) triggerScreenShake(340);
    return;
  }

  if (isLaser && from) {
    hitCenters.forEach(({ center, idxOnTarget }, idx) => {
      const delay = idxOnTarget * 85 + idx * 35;
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnLaserBeam(vfxLayer, from, center, '#fef08a', isSpecialMove || isFruitSpecial);
        }
      }, delay);
    });
    if (triggerScreenShake && isSpecialMove) triggerScreenShake(280);
    return;
  }

  if (dmgKind === 'pierce' && from) {
    hitCenters.forEach(({ center, idxOnTarget }, idx) => {
      const delay = idxOnTarget * 85 + idx * 35;
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnLaserBeam(vfxLayer, from, center, '#ffd166', isSpecialMove || isFruitSpecial);
        }
      }, delay);
    });
    return;
  }

  hitCenters.forEach(({ center, idxOnTarget }, idx) => {
    const stagger = idxOnTarget * 95 + idx * 42;
    if (from && isRangedActor && dmgKind !== 'electric' && !isQuake) {
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnTravelingProjectile(vfxLayer, from, center, dmgKind, accent, isSpecialMove || isFruitSpecial, travelMs);
        }
      }, stagger);
      spawnBurst(center, stagger + Math.round(travelMs * 0.72));
    } else {
      spawnBurst(center, stagger);
    }
  });

  if (triggerScreenShake && (isSpecialMove || isFruitSpecial || isQuake)) {
    triggerScreenShake(isQuake ? 400 : 300);
  }
}
