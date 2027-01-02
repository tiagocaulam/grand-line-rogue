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
  haki: '#f43f5e',
  heal: '#4be384'
};

const VFX_ASSETS = {
  fire: 'assets/vfx/vfx_fire_eruption.png',
  slash: 'assets/vfx/vfx_slash_crescent.png'
};

function getTintFilter(dmgKind, fruitId = '') {
  if (fruitId === 'tori_tori_phoenix') return 'hue-rotate(188deg) saturate(1.45) brightness(1.12)';
  if (fruitId === 'suna_suna') return 'hue-rotate(-145deg) saturate(1.35) brightness(1.1)';
  if (dmgKind === 'haki') return 'hue-rotate(-18deg) saturate(1.55) contrast(1.12)';
  if (dmgKind === 'slash') return 'saturate(1.25)';
  return '';
}

let vfxUidCounter = 0;
function nextUid(prefix = 'vfx') {
  vfxUidCounter = (vfxUidCounter + 1) % 100000;
  return `${prefix}_${vfxUidCounter}`;
}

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

function buildTaperedRibbonPoints(pts, widths) {
  if (pts.length < 2) return '';
  const left = [];
  const right = [];
  for (let i = 0; i < pts.length; i += 1) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    const halfW = (widths[i] ?? widths[widths.length - 1]) * 0.5;
    left.push(`${(pts[i][0] + nx * halfW).toFixed(1)},${(pts[i][1] + ny * halfW).toFixed(1)}`);
    right.unshift(`${(pts[i][0] - nx * halfW).toFixed(1)},${(pts[i][1] - ny * halfW).toFixed(1)}`);
  }
  return [...left, ...right].join(' ');
}

/**
 * Impact flash spawned on every hit in battle_view.js.
 */
export function spawnImpactGlance(vfxLayer, center, dmgKind = 'impact', isCrit = false, isHeal = false) {
  if (!vfxLayer || !center) return;
  const color = isHeal ? '#4be384' : (KIND_ACCENT[dmgKind] || '#ffffff');
  spawnTempEl(
    vfxLayer,
    `vfx-impact-burst ${isCrit ? 'is-crit' : ''}`,
    '',
    `left:${center.x}px;top:${center.y}px;--burst-color:${esc(color)};`,
    isCrit ? 340 : 280
  );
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

export function spawnTravelingProjectile(vfxLayer, from, to, dmgKind = 'pierce', color = '#facc15', isHeavy = false, travelMs = 230, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const proj = document.createElement('div');
  proj.className = `vfx-travel-proj is-${esc(dmgKind || 'pierce')} ${isHeavy ? 'is-heavy' : ''}`;
  proj.style.cssText = `left:${from.x}px;top:${from.y}px;--proj-color:${esc(color)};`;

  const fruitId = opts.fruitId || '';
  const w = isHeavy ? 88 : 68;
  const h = isHeavy ? 58 : 44;
  let html = '';

  if (dmgKind === 'slash') {
    const tint = getTintFilter(dmgKind, fruitId);
    html = `<img src="${VFX_ASSETS.slash}" class="vfx-sprite-img" width="${w}" height="${w}" style="transform:rotate(${deg - 25}deg);${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`;
  } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
    const isPhoenix = fruitId === 'tori_tori_phoenix';
    const outer = isPhoenix ? '#38bdf8' : '#f97316';
    const core = isPhoenix ? '#e0f2fe' : '#fde047';
    html = `<svg viewBox="0 0 52 32" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M4,16 Q18,6 32,10 Q46,16 32,22 Q18,26 4,16 Z" fill="${outer}" opacity="0.88"/>
      <circle cx="34" cy="16" r="8" fill="${core}" stroke="#ffffff" stroke-width="1.5"/>
    </svg>`;
  } else if (dmgKind === 'ice') {
    html = `<svg viewBox="0 0 54 28" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="4,14 24,7 48,14 24,21" fill="#67e8f9" stroke="#ffffff" stroke-width="1.5"/>
      <line x1="8" y1="14" x2="42" y2="14" stroke="#ffffff" stroke-width="2"/>
    </svg>`;
  } else if (dmgKind === 'dark' || dmgKind === 'poison') {
    const fill = dmgKind === 'poison' || fruitId === 'doku_doku' ? '#4ade80' : '#a855f7';
    html = `<svg viewBox="0 0 48 32" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M4,16 Q18,8 30,12 L30,20 Q18,24 4,16 Z" fill="${fill}" opacity="0.55"/>
      <circle cx="32" cy="16" r="8" fill="${fill}" stroke="#111827" stroke-width="2"/>
      <circle cx="34" cy="14" r="3" fill="#ffffff" opacity="0.7"/>
    </svg>`;
  } else {
    const ringCol = dmgKind === 'haki' ? '#f43f5e' : '#38bdf8';
    html = `<svg viewBox="0 0 52 36" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M8,10 L26,14 M4,18 L24,18 M8,26 L26,22" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-linecap="round"/>
      <path d="M22,6 Q40,18 22,30 Q46,18 22,6 Z" fill="${ringCol}" stroke="#ffffff" stroke-width="1.6"/>
      <ellipse cx="30" cy="18" rx="6" ry="11" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.8"/>
    </svg>`;
  }

  proj.innerHTML = html;
  vfxLayer.appendChild(proj);
  if (typeof proj.animate === 'function') {
    const anim = proj.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.8)', opacity: 0.95 },
        { transform: `translate(${dx}px, ${dy}px) translate(-50%, -50%) scale(${isHeavy ? 1.25 : 1.05})`, opacity: 1 }
      ],
      { duration: travelMs, easing: 'cubic-bezier(0.22, 0.8, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => proj.remove();
  } else {
    setTimeout(() => proj.remove(), travelMs);
  }
}

/**
 * Sword / Slash VFX: keeps the Nano Banana pixel-art crescent shader sprite.
 */
export function spawnSlashEffect(vfxLayer, center, isHeavy = false, color = '#48e5ff', opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const tint = getTintFilter('slash', fruitId);
  const angles = isHeavy ? [-22, 62] : [-18 + Math.round((Math.random() - 0.5) * 24)];
  const sz = isHeavy ? 156 : 120;
  angles.forEach((deg, idx) => {
    spawnTempEl(
      vfxLayer,
      `vfx-shader-sprite vfx-shader-slash ${isHeavy ? 'is-heavy' : ''}`,
      `<img src="${VFX_ASSETS.slash}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="transform:rotate(${deg}deg);${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
      `left:${center.x}px;top:${center.y}px;animation-delay:${idx * 75}ms;`,
      isHeavy ? 520 : 400
    );
  });
}

/**
 * Classic animated Punch Burst (impact ring + radial speed lines).
 */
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

/**
 * Classic animated Gatling multi-arm barrage.
 */
export function spawnGatlingBarrage(vfxLayer, from, to, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const count = opts.heavy ? 10 : 7;
  const isFire = Boolean(opts.isFire);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(48, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const skinFill = isFire ? '#f59e0b' : '#f0b284';
  const skinShade = isFire ? '#b45309' : '#d9895b';
  const outline = isFire ? '#fef08a' : '#7c2d12';
  const glowColor = isFire ? '#fde047' : opts.heavy ? '#ef4444' : 'rgba(240, 178, 132, 0.8)';

  for (let i = 0; i < count; i += 1) {
    const curveSign = i % 2 === 0 ? -1 : 1;
    const spreadY = ((i % 2 === 0 ? -1 : 1) * (10 + (i % 3) * 10)) + (Math.random() - 0.5) * 6;
    const delay = i * (opts.heavy ? 66 : 74);
    const armLen = Math.round(dist * (0.88 + (i % 3) * 0.08));
    const ctrlY = Math.round(50 + curveSign * (26 + (i % 3) * 11));
    const fistY = Math.round(50 + curveSign * 5);

    setTimeout(() => {
      if (!vfxLayer.isConnected) return;
      spawnTempEl(
        vfxLayer,
        `vfx-gatling-arm vfx-gatling-sickle ${opts.heavy ? 'is-heavy' : ''}`,
        `
          <svg viewBox="0 0 ${armLen + 34} 100" width="${armLen + 34}" height="100" style="overflow:visible;" aria-hidden="true">
            <path d="M 4 50 Q ${Math.round(armLen * 0.52)} ${ctrlY} ${armLen} ${fistY}"
              stroke="${glowColor}" stroke-width="${opts.heavy ? 24 : 18}" stroke-linecap="round" fill="none" opacity="0.35"/>
            <path d="M 4 50 Q ${Math.round(armLen * 0.52)} ${ctrlY} ${armLen} ${fistY}"
              stroke="${outline}" stroke-width="${opts.heavy ? 20 : 15}" stroke-linecap="round" fill="none"/>
            <path d="M 4 50 Q ${Math.round(armLen * 0.52)} ${ctrlY} ${armLen} ${fistY}"
              stroke="${skinFill}" stroke-width="${opts.heavy ? 15 : 11}" stroke-linecap="round" fill="none"/>
            <path d="M ${Math.round(armLen * 0.25)} ${Math.round(50 + curveSign * 8)} Q ${Math.round(armLen * 0.58)} ${ctrlY + curveSign * 2} ${armLen - 4} ${fistY}"
              stroke="${skinShade}" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.75"/>
            <circle cx="${armLen + 6}" cy="${fistY}" r="${opts.heavy ? 17 : 13}" fill="${skinFill}" stroke="${outline}" stroke-width="3"/>
            <circle cx="${armLen + 9}" cy="${fistY - 3}" r="${opts.heavy ? 7 : 5}" fill="#fde6d2" opacity="0.65"/>
          </svg>
        `,
        `left:${from.x}px;top:${from.y + spreadY * 0.4}px;transform-origin:0 50px;transform:translateY(-50px) rotate(${angleDeg + curveSign * 4}deg);`,
        360
      );
      spawnTempEl(
        vfxLayer,
        'vfx-punch-burst is-mini',
        `<span class="vfx-impact-ring" style="--ring-color:${esc(glowColor)}"></span>`,
        `left:${to.x + (Math.random() - 0.5) * 26}px;top:${to.y + spreadY * 0.75}px;`,
        320
      );
    }, delay);
  }
}

/**
 * Tapered glowing sky lightning with storm cloud and ground electric ring.
 */
export function spawnSkyLightningEffect(vfxLayer, center, isMega = false) {
  if (!vfxLayer || !center) return;
  spawnTempEl(vfxLayer, `vfx-sky-flash ${isMega ? 'is-mega' : ''}`, '', '', isMega ? 420 : 260);

  const boltH = Math.max(110, Math.round(center.y + 12));
  const boltW = isMega ? 136 : 84;
  const segments = 8;
  const pts = [];
  const fork1 = [];
  const fork2 = [];
  for (let i = 0; i <= segments; i += 1) {
    const py = Math.round((i / segments) * boltH);
    let px = boltW / 2;
    if (i > 0 && i < segments) {
      px = Math.max(12, Math.min(boltW - 12, Math.round(boltW / 2 + (i % 2 === 0 ? -1 : 1) * (10 + Math.random() * (isMega ? 20 : 12)))));
    }
    pts.push([px, py]);
    if (i === 3) {
      fork1.push([px, py], [Math.min(boltW - 6, px + 18), py + 24], [Math.min(boltW - 4, px + 28), py + 46]);
    }
    if (i === 5) {
      fork2.push([px, py], [Math.max(6, px - 18), py + 20], [Math.max(4, px - 26), py + 38]);
    }
  }

  const outerWidths = pts.map((_, idx) => (isMega ? 26 : 16) * (1 - (idx / segments) * 0.72));
  const midWidths = outerWidths.map((w) => Math.max(3, w * 0.62));
  const coreWidths = outerWidths.map((w) => Math.max(1.5, w * 0.28));

  const outerPoly = buildTaperedRibbonPoints(pts, outerWidths);
  const midPoly = buildTaperedRibbonPoints(pts, midWidths);
  const corePoly = buildTaperedRibbonPoints(pts, coreWidths);
  const fork1Poly = fork1.length ? buildTaperedRibbonPoints(fork1, [6, 3.5, 1]) : '';
  const fork2Poly = fork2.length ? buildTaperedRibbonPoints(fork2, [5, 3, 1]) : '';

  spawnTempEl(
    vfxLayer,
    'vfx-sky-lightning',
    `
      <svg viewBox="0 0 ${boltW} ${boltH + 22}" width="${boltW}" height="${boltH + 22}" style="overflow:visible" aria-hidden="true">
        <ellipse cx="${boltW / 2}" cy="${boltH}" rx="${isMega ? 52 : 34}" ry="${isMega ? 17 : 11}"
          fill="rgba(250,204,21,0.3)" stroke="#38bdf8" stroke-width="2.5"/>
        <ellipse cx="${boltW / 2}" cy="${boltH}" rx="${isMega ? 28 : 18}" ry="${isMega ? 9 : 6}"
          fill="#ffffff" opacity="0.85"/>
        <polygon points="${outerPoly}" fill="#0284c7" opacity="0.72"/>
        <polygon points="${midPoly}" fill="#fde047"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
        ${fork1Poly ? `<polygon points="${fork1Poly}" fill="#fef08a"/>` : ''}
        ${fork2Poly ? `<polygon points="${fork2Poly}" fill="#7dd3fc"/>` : ''}
        <path d="M ${boltW * 0.22},14 Q ${boltW * 0.35},2 ${boltW * 0.5},8 Q ${boltW * 0.68},0 ${boltW * 0.78},14 Q ${boltW * 0.85},24 ${boltW * 0.5},24 Q ${boltW * 0.15},24 ${boltW * 0.22},14 Z"
          fill="#334155" opacity="0.9"/>
      </svg>
    `,
    `left:${center.x - boltW / 2}px;top:0px;width:${boltW}px;height:${boltH + 22}px;`,
    isMega ? 460 : 320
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

/**
 * HYBRID Fire Eruption: mixes the classic Google AI Studio fire pillar + radial blast + flying embers
 * WITH the Nano Banana pixel-art flame sprite dancing inside!
 */
export function spawnFireEruptionEffect(vfxLayer, center, isHeavy = false, opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const tint = getTintFilter('fire', fruitId);

  if (isHeavy) {
    spawnTempEl(
      vfxLayer,
      'vfx-fire-pillar',
      '',
      `left:${center.x}px;height:${Math.max(120, Math.round(center.y + 34))}px;${tint ? `filter:${tint};` : ''}`,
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
    `left:${center.x}px;top:${center.y}px;${tint ? `filter:${tint};` : ''}`,
    isHeavy ? 520 : 380
  );

  // Layer Nano Banana pixel-art flame eruption on top for crisp pixel detail
  const sz = isHeavy ? 168 : 122;
  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-shader-rise ${isHeavy ? 'is-heavy' : ''}`,
    `<img src="${VFX_ASSETS.fire}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y + 18}px;`,
    isHeavy ? 560 : 420
  );
}

/**
 * Classic animated Ice Spikes (staggered shooting spikes + expanding frost ring).
 */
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

/**
 * Classic Quake cracks & Dark Vortex.
 */
export function spawnDarkVortexEffect(vfxLayer, center, isHeavy = false, isQuake = false, from = null) {
  if (!vfxLayer || !center) return;
  if (isQuake) {
    if (from) {
      spawnTempEl(
        vfxLayer,
        'vfx-quake-origin',
        `<svg viewBox="0 0 90 90" width="84" height="84" aria-hidden="true">
          <circle cx="45" cy="45" r="22" fill="rgba(224,242,254,0.35)" stroke="#ffffff" stroke-width="3" />
          <circle cx="45" cy="45" r="34" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 5" />
        </svg>`,
        `left:${from.x}px;top:${from.y}px;`,
        380
      );
    }
    const sz = isHeavy ? 210 : 155;
    spawnTempEl(
      vfxLayer,
      'vfx-quake-cracks',
      `
        <svg viewBox="0 0 180 180" width="${sz}" height="${sz}" aria-hidden="true">
          <circle cx="90" cy="90" r="26" fill="rgba(224,242,254,0.36)" />
          <circle cx="90" cy="90" r="44" fill="none" stroke="rgba(56,189,248,0.65)" stroke-width="2.5" />
          <path d="M90 90 L70 72 L58 55 L34 42 L20 24 M90 90 L112 72 L126 52 L152 38 L164 20 M90 90 L66 106 L44 114 L26 136 L12 150 M90 90 L114 108 L138 122 L154 146 L168 162 M90 90 L84 62 L96 42 L86 14 M90 90 L98 118 L86 142 L96 168 M58 55 L42 68 M126 52 L144 66 M44 114 L38 96 M138 122 L152 106"
            stroke="#0ea5e9" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>
          <path d="M90 90 L70 72 L58 55 L34 42 L20 24 M90 90 L112 72 L126 52 L152 38 L164 20 M90 90 L66 106 L44 114 L26 136 L12 150 M90 90 L114 108 L138 122 L154 146 L168 162 M90 90 L84 62 L96 42 L86 14 M90 90 L98 118 L86 142 L96 168 M58 55 L42 68 M126 52 L144 66 M44 114 L38 96 M138 122 L152 106"
            stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      600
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
    `left:${from.x}px;top:${from.y}px;width:${Math.round(len)}px;--beam-angle:${deg}deg;--beam-color:${esc(color)};`,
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

export function spawnBulletProjectile(vfxLayer, from, to, color = '#ffd166', isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const travelMs = 280;

  spawnTempEl(
    vfxLayer,
    'vfx-muzzle-flash',
    `<svg viewBox="0 0 40 40" width="56" height="56" aria-hidden="true">
      <polygon points="20,2 24,15 38,20 24,25 20,38 15,25 2,20 15,15" fill="#fef08a" stroke="#f97316" stroke-width="2"/>
    </svg>`,
    `left:${from.x}px;top:${from.y}px;`,
    260
  );

  spawnTempEl(
    vfxLayer,
    `vfx-bullet-projectile ${isHeavy ? 'is-heavy' : ''}`,
    `<svg viewBox="0 0 76 28" width="${isHeavy ? 124 : 98}" height="${isHeavy ? 46 : 36}" aria-hidden="true">
      <line x1="2" y1="8" x2="40" y2="8" stroke="rgba(255,255,255,0.75)" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="8" y1="14" x2="48" y2="14" stroke="#bae6fd" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="2" y1="20" x2="40" y2="20" stroke="rgba(255,255,255,0.75)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 8 L65 8 Q75 14 65 20 L44 20 Z" fill="${esc(color)}" stroke="#ffffff" stroke-width="2"/>
    </svg>`,
    `left:${from.x}px;top:${from.y}px;--dx:${dx}px;--dy:${dy}px;--proj-angle:${angle}deg;--travel-ms:${travelMs}ms;`,
    travelMs + 80
  );

  setTimeout(() => {
    if (vfxLayer.isConnected) {
      spawnPunchEffect(vfxLayer, to, isHeavy, color);
    }
  }, Math.round(travelMs * 0.85));
}

export function spawnElectricArc(vfxLayer, from, to, isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(44, Math.hypot(dx, dy));
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const segments = Math.max(5, Math.min(9, Math.round(dist / 38)));
  const pts = [[0, 48]];
  const widths = [isHeavy ? 15 : 10];
  let branch = '';
  for (let i = 1; i < segments; i += 1) {
    const px = Math.round((dist * i) / segments);
    const py = Math.round(48 + (i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 8));
    pts.push([px, py]);
    widths.push((isHeavy ? 15 : 10) * (1 - (i / segments) * 0.65));
    if (i === 2 || i === segments - 2) {
      const bSign = i % 2 === 0 ? -1 : 1;
      const bPts = [[px, py], [px + 20, py + bSign * 24], [px + 38, py + bSign * 30]];
      branch += `<polygon points="${buildTaperedRibbonPoints(bPts, [5, 3, 1])}" fill="#7dd3fc"/>`;
    }
  }
  pts.push([Math.round(dist), 48]);
  widths.push(2);

  const outerPoly = buildTaperedRibbonPoints(pts, widths);
  const corePoly = buildTaperedRibbonPoints(pts, widths.map((w) => Math.max(1.2, w * 0.42)));

  spawnTempEl(
    vfxLayer,
    `vfx-electric-arc ${isHeavy ? 'is-heavy' : ''}`,
    `<svg viewBox="0 0 ${Math.round(dist + 12)} 96" width="${Math.round(dist + 12)}" height="96" style="overflow:visible;" aria-hidden="true">
      <polygon points="${outerPoly}" fill="#38bdf8" opacity="0.82"/>
      <polygon points="${corePoly}" fill="#fef08a"/>
      ${branch}
    </svg>`,
    `left:${from.x}px;top:${from.y}px;transform-origin:0 48px;transform:translateY(-48px) rotate(${angle}deg);`,
    480
  );

  setTimeout(() => {
    if (vfxLayer.isConnected) {
      spawnSkyLightningEffect(vfxLayer, to, isHeavy);
    }
  }, 105);
}

export function spawnMeleeTrail(vfxLayer, from, to, color = '#ffffff', isHeavy = false, dmgKind = 'impact', hitIndex = 0) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(52, Math.hypot(dx, dy));
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const curveSign = hitIndex % 2 === 0 ? -1 : 1;
  const spreadY = hitIndex === 0 ? 0 : curveSign * 12;
  const dur = isHeavy ? 400 : 330;

  const el = document.createElement('div');
  el.className = `vfx-melee-trail ${isHeavy ? 'is-heavy' : ''}`;
  el.style.cssText = `left:${from.x}px;top:${from.y + spreadY}px;transform-origin:0 52px;`;

  if (dmgKind === 'slash') {
    const ctrlY = 52 + curveSign * 36;
    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 24)} 104" width="${Math.round(dist + 24)}" height="104" style="overflow:visible;" aria-hidden="true">
        <path d="M 8 52 Q ${Math.round(dist * 0.55)} ${ctrlY} ${Math.round(dist)} 52 Q ${Math.round(dist * 0.55)} ${ctrlY + curveSign * 16} 8 52 Z"
          fill="${esc(color)}" opacity="0.65"/>
        <path d="M 14 52 Q ${Math.round(dist * 0.58)} ${ctrlY - curveSign * 3} ${Math.round(dist + 6)} 52"
          stroke="#ffffff" stroke-width="${isHeavy ? 7 : 5}" stroke-linecap="round" fill="none"/>
      </svg>
    `;
  } else {
    const skin = dmgKind === 'haki' ? '#f43f5e' : '#f0b284';
    const shade = dmgKind === 'haki' ? '#9f1239' : '#d9895b';
    const outline = dmgKind === 'haki' ? '#111827' : '#7c2d12';
    const smearColor = dmgKind === 'haki' ? '#fb7185' : color;
    const armEnd = Math.max(28, Math.round(dist - 12));
    const ctrlY = 52 + curveSign * 14;
    const gradId = nextUid('smear');

    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 36)} 104" width="${Math.round(dist + 36)}" height="104" style="overflow:visible;" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="${esc(smearColor)}" stop-opacity="0"/>
            <stop offset="50%" stop-color="${esc(smearColor)}" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.92"/>
          </linearGradient>
        </defs>
        <polygon points="4,42 ${armEnd},18 ${armEnd + 12},52 ${armEnd},86 4,62" fill="url(#${gradId})" opacity="0.88"/>
        <line x1="12" y1="30" x2="${armEnd - 4}" y2="30" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
        <line x1="18" y1="74" x2="${armEnd - 4}" y2="74" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
        <path d="M 4 52 Q ${Math.round(armEnd * 0.5)} ${ctrlY} ${armEnd} 52"
          stroke="${outline}" stroke-width="${isHeavy ? 26 : 20}" stroke-linecap="round" fill="none" opacity="0.88"/>
        <path d="M 4 52 Q ${Math.round(armEnd * 0.5)} ${ctrlY} ${armEnd} 52"
          stroke="${skin}" stroke-width="${isHeavy ? 20 : 15}" stroke-linecap="round" fill="none"/>
        <path d="M ${Math.round(armEnd * 0.25)} ${52 + curveSign * 4} Q ${Math.round(armEnd * 0.6)} ${ctrlY + curveSign * 3} ${armEnd - 4} 55"
          stroke="${shade}" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.78"/>
        <circle cx="${armEnd + 6}" cy="52" r="${isHeavy ? 22 : 17}" fill="${skin}" stroke="${outline}" stroke-width="3"/>
        <circle cx="${armEnd + 10}" cy="47" r="${isHeavy ? 8.5 : 6.5}" fill="#ffffff" opacity="0.6"/>
      </svg>
    `;
  }

  vfxLayer.appendChild(el);
  if (typeof el.animate === 'function') {
    const anim = el.animate(
      [
        { transform: `translateY(-52px) rotate(${angle}deg) scaleX(0.24) scaleY(0.85)`, opacity: 0.92 },
        { transform: `translateY(-52px) rotate(${angle}deg) scaleX(1.08) scaleY(1.1)`, opacity: 1, offset: 0.48 },
        { transform: `translateY(-52px) rotate(${angle}deg) scaleX(0.9) scaleY(0.96)`, opacity: 0 }
      ],
      { duration: dur, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => el.remove();
  } else {
    setTimeout(() => el.remove(), dur);
  }
}

export function spawnConquerorHakiWave(vfxLayer, stageEl, from, actorName = '', canceled = false) {
  if (!vfxLayer || !from) return;
  if (stageEl) {
    stageEl.classList.add('is-haki-grayscale');
    setTimeout(() => {
      if (stageEl.isConnected) stageEl.classList.remove('is-haki-grayscale');
    }, 460);
  }
  spawnTempEl(
    vfxLayer,
    `vfx-haki-rei-wave ${canceled ? 'is-canceled' : ''}`,
    `<svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">
      <circle cx="120" cy="120" r="98" fill="none" stroke="#111827" stroke-width="10" opacity="0.78"/>
      <circle cx="120" cy="120" r="92" fill="none" stroke="#ef4444" stroke-width="5" opacity="0.92"/>
      <circle cx="120" cy="120" r="64" fill="none" stroke="#a855f7" stroke-width="3.5" stroke-dasharray="14 8" opacity="0.85"/>
    </svg>`,
    `left:${from.x}px;top:${from.y}px;`,
    520
  );
  spawnTempEl(
    vfxLayer,
    `vfx-haki-rei-banner ${canceled ? 'is-canceled' : ''}`,
    `<div class="vfx-haki-rei-title">👑 HAKI DO REI!</div>
     <div class="vfx-haki-rei-sub">${esc(actorName)}${canceled ? ' — ANULADO!' : ''}</div>`,
    `left:${from.x}px;top:${Math.max(32, from.y - 54)}px;`,
    1050
  );
}

/**
 * Central VFX dispatcher for Grand Line Rogue.
 */
export function playAttackVfx(ctx, payload) {
  const { vfxLayer, stageWrap, getUnitVisualCenter, triggerScreenShake } = ctx || {};
  if (!vfxLayer || !payload?.actor) return;
  const { actor, hits = [], moveName = '', dmgKind = 'impact', usedMoveSlot = '', moveFruitId = null, isSpecialMove = false } = payload;

  const activeFruitId = moveFruitId || actor.fruitId || '';
  const isFruitSpecial = usedMoveSlot === 'fruit_special';
  const fruit = activeFruitId ? FRUITS[activeFruitId] || null : null;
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
  const isHeavy = Boolean(isSpecialMove || isFruitSpecial);
  const isGatling = /gatling|organ|storm|elephant|kong|hydra|hawk|orochi|bajrang|jet/.test(lowerName)
    || (actor.charId === 'luffy' && dmgKind === 'impact' && (isSpecialMove || usedMoveSlot === 'tactical' || usedMoveSlot === 'fruit_basic' || hits.length > 1));
  const isQuake = activeFruitId === 'gura_gura' || /gura|terremoto|quake|tsunami/.test(lowerName);
  const isLaser = activeFruitId === 'pika_pika' || /yasakani|beam|laser|pika|radical/.test(lowerName);

  const isRangedActor = actor.row === 'back' || ['fire', 'ice', 'dark', 'pierce', 'explosive'].includes(dmgKind);
  const travelMs = isSpecialMove ? 420 : 340;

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
        spawnDarkVortexEffect(vfxLayer, c, isHeavy, true, from);
      } else if (dmgKind === 'electric') {
        spawnSkyLightningEffect(vfxLayer, c, isHeavy);
      } else if (dmgKind === 'slash') {
        spawnSlashEffect(vfxLayer, c, isHeavy, '#48e5ff', { fruitId: activeFruitId });
      } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
        spawnFireEruptionEffect(vfxLayer, c, isHeavy, { fruitId: activeFruitId });
      } else if (dmgKind === 'ice') {
        spawnIceSpikesEffect(vfxLayer, c, isHeavy);
      } else if (dmgKind === 'dark') {
        spawnDarkVortexEffect(vfxLayer, c, isHeavy, false, from);
      } else {
        spawnPunchEffect(vfxLayer, c, isHeavy, accent);
      }
    }, delayMs);
  };

  if (isGatling && from) {
    const primary = validTargets[0];
    spawnGatlingBarrage(vfxLayer, from, primary, {
      heavy: isHeavy,
      isFire: dmgKind === 'fire' || lowerName.includes('red hawk') || lowerName.includes('roc'),
      gear: activeFruitId === 'gomu_gomu'
    });
    if (triggerScreenShake && isHeavy) triggerScreenShake(340);
    return;
  }

  if (isLaser && from) {
    hitCenters.forEach(({ center, idxOnTarget }, idx) => {
      const delay = idxOnTarget * 85 + idx * 35;
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnLaserBeam(vfxLayer, from, center, '#fef08a', isHeavy);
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
          spawnBulletProjectile(vfxLayer, from, center, '#ffd166', isHeavy);
        }
      }, delay);
    });
    return;
  }

  if (dmgKind === 'electric' && from) {
    hitCenters.forEach(({ center, idxOnTarget }, idx) => {
      const delay = idxOnTarget * 90 + idx * 40;
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnElectricArc(vfxLayer, from, center, isHeavy);
        }
      }, delay);
    });
    if (triggerScreenShake && isHeavy) triggerScreenShake(320);
    return;
  }

  hitCenters.forEach(({ center, idxOnTarget }, idx) => {
    const stagger = idxOnTarget * 95 + idx * 42;
    if (from && isRangedActor && !isQuake) {
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          spawnTravelingProjectile(vfxLayer, from, center, dmgKind, accent, isHeavy, travelMs, { fruitId: activeFruitId });
        }
      }, stagger);
      spawnBurst(center, stagger + Math.round(travelMs * 0.72));
    } else {
      if (from) {
        setTimeout(() => {
          if (vfxLayer.isConnected) {
            spawnMeleeTrail(vfxLayer, from, center, accent, isHeavy, dmgKind, idxOnTarget);
          }
        }, stagger);
      }
      spawnBurst(center, stagger + (from ? 85 : 0));
    }
  });

  if (triggerScreenShake && (isHeavy || isQuake)) {
    triggerScreenShake(isQuake ? 400 : 300);
  }
}
