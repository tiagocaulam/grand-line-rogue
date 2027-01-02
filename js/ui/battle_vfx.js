import { FRUITS } from '../data/fruits.js';
import { esc } from './helpers.js';

const KIND_ACCENT = {
  impact: '#ff6b35',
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
  impact: 'assets/vfx/vfx_impact_shockwave.png',
  fire: 'assets/vfx/vfx_fire_eruption.png',
  slash: 'assets/vfx/vfx_slash_crescent.png',
  ice: 'assets/vfx/vfx_ice_crystals.png',
  dark: 'assets/vfx/vfx_dark_vortex.png',
  quake: 'assets/vfx/vfx_quake_shatter.png',
  fist: 'assets/vfx/vfx_punch_fist.png'
};

function getTintFilter(dmgKind, fruitId = '') {
  if (fruitId === 'tori_tori_phoenix') return 'hue-rotate(188deg) saturate(1.45) brightness(1.12)';
  if (fruitId === 'suna_suna') return 'hue-rotate(-145deg) saturate(1.35) brightness(1.1)';
  if (fruitId === 'doku_doku' || fruitId === 'shiku_shiku') return 'hue-rotate(-115deg) saturate(1.5)';
  if (dmgKind === 'haki') return 'hue-rotate(-18deg) saturate(1.55) contrast(1.12)';
  if (dmgKind === 'slash') return 'saturate(1.25)';
  if (dmgKind === 'electric') return 'hue-rotate(38deg) saturate(1.3) brightness(1.1)';
  if (dmgKind === 'dark') return 'saturate(1.3) brightness(1.08)';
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

/**
 * Variable-width tapered ribbon polygon for pure glowing energy trails.
 */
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

function sampleQuadBezier(p0, p1, p2, steps = 8) {
  const out = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    out.push([x, y]);
  }
  return out;
}

/**
 * Pure glowing additive lens-flare star (zero comic outlines).
 */
function energyGlintSvg(size, coreColor = '#ffffff', glowColor = '#fde047') {
  const c = size / 2;
  const rOut = size * 0.48;
  const rIn = size * 0.08;
  const pts = [
    `${c},${c - rOut}`,
    `${c + rIn},${c - rIn}`,
    `${c + rOut},${c}`,
    `${c + rIn},${c + rIn}`,
    `${c},${c + rOut}`,
    `${c - rIn},${c + rIn}`,
    `${c - rOut},${c}`,
    `${c - rIn},${c - rIn}`
  ].join(' ');
  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${c}" cy="${c}" r="${size * 0.24}" fill="${esc(glowColor)}" opacity="0.45"/>
      <polygon points="${pts}" fill="${esc(glowColor)}" opacity="0.9"/>
      <circle cx="${c}" cy="${c}" r="${size * 0.12}" fill="${esc(coreColor)}"/>
    </svg>
  `;
}

/**
 * Pixel-art shader Impact Glance spawned on every hit in battle_view.js.
 */
export function spawnImpactGlance(vfxLayer, center, dmgKind = 'impact', isCrit = false, isHeal = false) {
  if (!vfxLayer || !center) return;
  if (isHeal) {
    spawnTempEl(
      vfxLayer,
      'vfx-shader-burst is-heal',
      `
        <svg viewBox="0 0 64 64" width="68" height="68" shape-rendering="crispEdges" aria-hidden="true">
          <ellipse cx="32" cy="48" rx="22" ry="7" fill="rgba(75,227,132,0.32)"/>
          <rect x="29" y="14" width="6" height="24" fill="#4be384"/>
          <rect x="20" y="23" width="24" height="6" fill="#4be384"/>
          <rect x="30" y="16" width="4" height="20" fill="#dcfce7"/>
          <rect x="22" y="24" width="20" height="4" fill="#dcfce7"/>
          <rect x="14" y="14" width="4" height="4" fill="#bbf7d0"/>
          <rect x="46" y="18" width="4" height="4" fill="#ffffff"/>
          <rect x="42" y="40" width="3" height="3" fill="#4be384"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      380
    );
    return;
  }

  const sz = isCrit ? 116 : 82;
  const rot = Math.round((Math.random() - 0.5) * 35);
  const tint = getTintFilter(dmgKind);
  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-shader-impact ${isCrit ? 'is-crit' : ''}`,
    `<img src="${VFX_ASSETS.impact}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="transform:rotate(${rot}deg);${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y}px;`,
    isCrit ? 380 : 280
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

export function spawnTravelingProjectile(vfxLayer, from, to, dmgKind = 'pierce', color = '#facc15', isHeavy = false, travelMs = 240, opts = {}) {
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
  } else if (fruitId === 'nikyu_nikyu') {
    html = `<svg viewBox="0 0 56 44" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <ellipse cx="32" cy="22" rx="14" ry="15" fill="rgba(251,207,232,0.45)"/>
      <ellipse cx="34" cy="22" rx="10" ry="11" fill="#ffffff"/>
      <ellipse cx="33" cy="24" rx="5" ry="4" fill="#f472b6"/>
      <circle cx="29" cy="16" r="2.2" fill="#f472b6"/>
      <circle cx="35" cy="14" r="2.2" fill="#f472b6"/>
      <circle cx="40" cy="17" r="2.2" fill="#f472b6"/>
    </svg>`;
  } else if (fruitId === 'ito_ito') {
    html = `<svg viewBox="0 0 64 28" width="${w + 10}" height="${h - 8}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="2,14 36,10 62,14 36,18" fill="#f472b6" opacity="0.88"/>
      <polygon points="12,14 40,12.5 58,14 40,15.5" fill="#ffffff"/>
    </svg>`;
  } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
    const isPhoenix = fruitId === 'tori_tori_phoenix';
    const outer = isPhoenix ? '#38bdf8' : '#f97316';
    const core = isPhoenix ? '#e0f2fe' : '#fef08a';
    html = `<svg viewBox="0 0 64 36" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="2,18 28,6 54,18 28,30" fill="${outer}" opacity="0.85"/>
      <ellipse cx="42" cy="18" rx="10" ry="8" fill="${core}"/>
      <circle cx="45" cy="18" r="4.5" fill="#ffffff"/>
      <rect x="10" y="9" width="4" height="4" fill="${core}"/>
      <rect x="16" y="24" width="3" height="3" fill="${outer}"/>
    </svg>`;
  } else if (dmgKind === 'ice') {
    html = `<svg viewBox="0 0 62 32" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="4,16 28,7 58,16 28,16" fill="#e0f2fe"/>
      <polygon points="4,16 28,16 58,16 28,25" fill="#0284c7" opacity="0.9"/>
      <polygon points="18,16 32,12 54,16 32,20" fill="#ffffff" opacity="0.85"/>
    </svg>`;
  } else if (dmgKind === 'dark' || dmgKind === 'poison') {
    const isPoison = dmgKind === 'poison' || fruitId === 'doku_doku';
    const mid = isPoison ? '#4ade80' : '#a855f7';
    html = `<svg viewBox="0 0 58 36" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="4,18 32,8 52,18 32,28" fill="${mid}" opacity="0.65"/>
      <circle cx="38" cy="18" r="9" fill="#090412"/>
      <circle cx="38" cy="18" r="6" fill="${mid}" opacity="0.85"/>
      <circle cx="40" cy="16" r="2.5" fill="#ffffff"/>
    </svg>`;
  } else {
    const ringCol = dmgKind === 'haki' ? '#f43f5e' : '#38bdf8';
    html = `<svg viewBox="0 0 58 40" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="4,14 30,16 8,18" fill="#ffffff" opacity="0.85"/>
      <polygon points="2,20 28,20 4,22" fill="${ringCol}" opacity="0.9"/>
      <polygon points="6,26 30,24 10,22" fill="#ffffff" opacity="0.85"/>
      <path d="M 24,5 Q 50,20 24,35 Q 38,20 24,5 Z" fill="${ringCol}" opacity="0.9"/>
      <path d="M 28,10 Q 44,20 28,30 Q 37,20 28,10 Z" fill="#ffffff"/>
    </svg>`;
  }

  proj.innerHTML = html;
  vfxLayer.appendChild(proj);
  if (typeof proj.animate === 'function') {
    const anim = proj.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.78)', opacity: 0.94 },
        { transform: `translate(${dx}px, ${dy}px) translate(-50%, -50%) scale(${isHeavy ? 1.24 : 1.06})`, opacity: 1 }
      ],
      { duration: travelMs, easing: 'cubic-bezier(0.22, 0.8, 0.36, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => proj.remove();
  } else {
    setTimeout(() => proj.remove(), travelMs);
  }
}

export function spawnSlashEffect(vfxLayer, center, isHeavy = false, color = '#48e5ff', opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const tint = getTintFilter('slash', fruitId);

  if (fruitId === 'ope_ope') {
    spawnTempEl(
      vfxLayer,
      'vfx-ope-room',
      `<svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <ellipse cx="80" cy="126" rx="64" ry="22" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="80" cy="80" r="64" fill="rgba(186,230,253,0.1)" stroke="#7dd3fc" stroke-width="2"/>
      </svg>`,
      `left:${center.x}px;top:${center.y}px;`,
      540
    );
  }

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

export function spawnPunchEffect(vfxLayer, center, isHeavy = false, color = '#ffb703', opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const sz = isHeavy ? 152 : 112;

  if (fruitId === 'zushi_zushi') {
    spawnTempEl(
      vfxLayer,
      'vfx-gravity-press',
      `
        <svg viewBox="0 0 140 120" width="${sz}" height="${sz}" aria-hidden="true">
          <ellipse cx="70" cy="88" rx="54" ry="20" fill="rgba(88,28,135,0.38)" stroke="#c084fc" stroke-width="3"/>
          <ellipse cx="70" cy="64" rx="42" ry="15" fill="none" stroke="#a855f7" stroke-width="2.5" stroke-dasharray="10 5"/>
          <ellipse cx="70" cy="40" rx="28" ry="10" fill="none" stroke="#e9d5ff" stroke-width="2"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      480
    );
    return;
  }

  if (fruitId === 'bari_bari') {
    spawnTempEl(
      vfxLayer,
      'vfx-barrier-crash',
      `
        <svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true">
          <polygon points="60,10 104,35 104,85 60,110 16,85 16,35"
            fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="3"/>
          <polygon points="60,24 90,42 90,78 60,96 30,78 30,42"
            fill="rgba(224,242,254,0.35)" stroke="#ffffff" stroke-width="2"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      440
    );
    return;
  }

  const rot = Math.round((Math.random() - 0.5) * 40);
  const tint = getTintFilter(isHeavy ? 'haki' : 'impact', fruitId);
  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-shader-impact ${isHeavy ? 'is-heavy' : ''}`,
    `<img src="${VFX_ASSETS.impact}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="transform:rotate(${rot}deg);${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 460 : 340
  );
}

/**
 * Gomu Gomu / Gatling barrage using Nano Banana pixel-art kinetic punch sprite + tapered energy trail.
 */
export function spawnGatlingBarrage(vfxLayer, from, to, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const count = opts.heavy ? 9 : 6;
  const isFire = Boolean(opts.isFire);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(56, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const trailColor = isFire ? '#f97316' : opts.heavy ? '#f43f5e' : '#facc15';
  const tint = isFire ? 'saturate(1.45) brightness(1.08)' : opts.heavy ? 'hue-rotate(-14deg) saturate(1.45)' : '';

  for (let i = 0; i < count; i += 1) {
    const curveSign = i % 2 === 0 ? -1 : 1;
    const spreadY = ((i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 10)) + (Math.random() - 0.5) * 8;
    const delay = i * (opts.heavy ? 62 : 70);
    const armLen = Math.round(dist * (0.85 + (i % 3) * 0.08));
    const ctrlY = Math.round(54 + curveSign * (20 + (i % 3) * 8));
    const fistY = Math.round(54 + curveSign * 5);

    const curvePts = sampleQuadBezier([4, 54], [armLen * 0.52, ctrlY], [armLen - 14, fistY], 7);
    const outerPoly = buildTaperedRibbonPoints(curvePts, [3, 5, 8, 12, 16, 20, 22, 18]);
    const corePoly = buildTaperedRibbonPoints(curvePts, [1, 2, 4, 6, 8, 10, 11, 8]);
    const fistSz = opts.heavy ? 88 : 68;
    const gradId = nextUid('gatling');

    setTimeout(() => {
      if (!vfxLayer.isConnected) return;
      spawnTempEl(
        vfxLayer,
        `vfx-gatling-arm ${opts.heavy ? 'is-heavy' : ''}`,
        `
          <div style="position:relative;width:${armLen + 42}px;height:108px;">
            <svg viewBox="0 0 ${armLen + 42} 108" width="${armLen + 42}" height="108" style="position:absolute;inset:0;overflow:visible;" aria-hidden="true">
              <defs>
                <linearGradient id="${gradId}" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stop-color="${esc(trailColor)}" stop-opacity="0"/>
                  <stop offset="45%" stop-color="${esc(trailColor)}" stop-opacity="0.65"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0.92"/>
                </linearGradient>
              </defs>
              <polygon points="${outerPoly}" fill="url(#${gradId})"/>
              <polygon points="${corePoly}" fill="#ffffff" opacity="0.82"/>
            </svg>
            <img src="${VFX_ASSETS.fist}" class="vfx-sprite-img" width="${fistSz}" height="${fistSz}"
              style="position:absolute;left:${armLen - Math.round(fistSz * 0.45)}px;top:${fistY - Math.round(fistSz * 0.5)}px;${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>
          </div>
        `,
        `left:${from.x}px;top:${from.y + spreadY * 0.42}px;transform-origin:0 54px;transform:translateY(-54px) rotate(${angleDeg + curveSign * 3}deg);`,
        340
      );
      spawnTempEl(
        vfxLayer,
        'vfx-shader-sprite vfx-shader-impact',
        `<img src="${VFX_ASSETS.impact}" class="vfx-sprite-img" width="${opts.heavy ? 76 : 58}" height="${opts.heavy ? 76 : 58}" style="${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
        `left:${to.x + (Math.random() - 0.5) * 28}px;top:${to.y + spreadY * 0.72}px;`,
        240
      );
    }, delay);
  }
}

/**
 * Tapered glowing sky lightning with storm cloud and ground electric ring (pure additive energy).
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
 * Pixel-art shader Fire / Magma / Phoenix Flame eruption.
 */
export function spawnFireEruptionEffect(vfxLayer, center, isHeavy = false, opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const tint = getTintFilter('fire', fruitId);
  const sz = isHeavy ? 176 : 128;

  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-shader-rise ${isHeavy ? 'is-heavy' : ''}`,
    `<img src="${VFX_ASSETS.fire}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y + 18}px;`,
    isHeavy ? 560 : 440
  );
}

/**
 * Pixel-art shader Ice Crystal eruption.
 */
export function spawnIceSpikesEffect(vfxLayer, center, isHeavy = false) {
  if (!vfxLayer || !center) return;
  const sz = isHeavy ? 172 : 126;
  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-shader-rise ${isHeavy ? 'is-heavy' : ''}`,
    `<img src="${VFX_ASSETS.ice}" class="vfx-sprite-img" width="${sz}" height="${sz}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y + 18}px;`,
    540
  );
}

/**
 * Pixel-art shader Quake Air-Shatter / Dark Vortex / Poison / Uta.
 */
export function spawnDarkVortexEffect(vfxLayer, center, isHeavy = false, isQuake = false, from = null, opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';

  if (isQuake) {
    if (from) {
      spawnTempEl(
        vfxLayer,
        'vfx-shader-sprite vfx-shader-impact',
        `<img src="${VFX_ASSETS.quake}" class="vfx-sprite-img" width="94" height="94" alt="" aria-hidden="true"/>`,
        `left:${from.x}px;top:${from.y}px;`,
        380
      );
    }
    const sz = isHeavy ? 210 : 160;
    spawnTempEl(
      vfxLayer,
      'vfx-shader-sprite vfx-shader-impact is-heavy',
      `<img src="${VFX_ASSETS.quake}" class="vfx-sprite-img" width="${sz}" height="${sz}" alt="" aria-hidden="true"/>`,
      `left:${center.x}px;top:${center.y}px;`,
      580
    );
    return;
  }

  const sz = isHeavy ? 168 : 124;
  const tint = getTintFilter('dark', fruitId);
  spawnTempEl(
    vfxLayer,
    `vfx-shader-sprite vfx-dark-vortex-25d ${isHeavy ? 'is-heavy' : ''}`,
    `<img src="${VFX_ASSETS.dark}" class="vfx-sprite-img" width="${sz}" height="${sz}" style="${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>`,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 560 : 420
  );
}

/**
 * Tapered Photon Laser Beam (pure additive energy).
 */
export function spawnLaserBeam(vfxLayer, from, to, color = '#facc15', isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(48, Math.hypot(dx, dy));
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const h = isHeavy ? 64 : 46;
  const cy = h / 2;

  const pts = [[6, cy], [len * 0.25, cy], [len * 0.7, cy], [len, cy]];
  const outerW = isHeavy ? [22, 16, 19, 32] : [15, 11, 13, 22];
  const coreW = outerW.map((w) => w * 0.48);
  const outerPoly = buildTaperedRibbonPoints(pts, outerW);
  const corePoly = buildTaperedRibbonPoints(pts, coreW);

  spawnTempEl(
    vfxLayer,
    `vfx-laser-beam-25d ${isHeavy ? 'is-heavy' : ''}`,
    `
      <svg viewBox="0 0 ${Math.round(len + 20)} ${h}" width="${Math.round(len + 20)}" height="${h}" style="overflow:visible" aria-hidden="true">
        <polygon points="${outerPoly}" fill="${esc(color)}" opacity="0.88"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
        <polygon points="8,${cy - 18} 12,${cy - 4} 26,${cy} 12,${cy + 4} 8,${cy + 18} 4,${cy + 4} -8,${cy} 4,${cy - 4}"
          fill="#ffffff"/>
      </svg>
    `,
    `left:${from.x}px;top:${from.y}px;transform-origin:0 ${cy}px;transform:translateY(-${cy}px) rotate(${deg}deg);`,
    isHeavy ? 360 : 250
  );

  setTimeout(() => {
    if (vfxLayer.isConnected) {
      spawnImpactGlance(vfxLayer, to, 'electric', isHeavy, false);
    }
  }, 85);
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
      'vfx-mother-flame-pillar-25d',
      `
        <svg viewBox="0 0 180 ${beamH}" width="180" height="${beamH}" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="46,0 134,0 162,${beamH} 18,${beamH}" fill="#dc2626" opacity="0.68"/>
          <polygon points="66,0 114,0 132,${beamH} 48,${beamH}" fill="#facc15" opacity="0.9"/>
          <polygon points="80,0 100,0 108,${beamH} 72,${beamH}" fill="#ffffff"/>
        </svg>
      `,
      `left:${beamX}px;top:0px;height:${beamH}px;`,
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
    const rect = stageWrap?.getBoundingClientRect?.();
    spawnTempEl(
      vfxLayer,
      'vfx-imu-eye-flash',
      `<svg viewBox="0 0 120 40" width="120" height="40" aria-hidden="true">
        <path d="M 4,20 Q 60,-4 116,20 Q 60,44 4,20 Z" fill="#090412" stroke="#ef4444" stroke-width="2.5"/>
        <circle cx="60" cy="20" r="10" fill="#ef4444"/>
        <circle cx="60" cy="20" r="4" fill="#ffffff"/>
      </svg>`,
      `left:${Math.round((rect?.width || 640) * 0.5)}px;top:24%;`,
      620
    );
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
          <svg viewBox="0 0 88 26" width="92" height="28" aria-hidden="true">
            <path d="M 2,13 L 64,10 L 58,2 L 86,13 L 58,24 L 64,16 Z" fill="#dc2626"/>
            <polygon points="10,13 68,11 78,13 68,15" fill="#fca5a5"/>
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
  const travelMs = 260;

  spawnTempEl(
    vfxLayer,
    'vfx-muzzle-flash',
    energyGlintSvg(isHeavy ? 62 : 46, '#ffffff', '#f97316'),
    `left:${from.x}px;top:${from.y}px;`,
    220
  );

  spawnTempEl(
    vfxLayer,
    `vfx-bullet-projectile ${isHeavy ? 'is-heavy' : ''}`,
    `<svg viewBox="0 0 78 30" width="${isHeavy ? 110 : 88}" height="${isHeavy ? 42 : 34}" aria-hidden="true">
      <polygon points="2,15 44,9 48,15 44,21" fill="rgba(224,242,254,0.55)"/>
      <polygon points="12,15 46,12 46,18" fill="#ffffff" opacity="0.9"/>
      <path d="M 44,9 L 62,9 Q 74,15 62,21 L 44,21 Z" fill="${esc(color)}"/>
      <path d="M 47,12 L 60,12 Q 66,13.5 62,15 L 47,15 Z" fill="#ffffff" opacity="0.88"/>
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

/**
 * Melee lunge trail using pixel-art kinetic energy & Nano Banana fist/slash sprites.
 */
export function spawnMeleeTrail(vfxLayer, from, to, color = '#ffffff', isHeavy = false, dmgKind = 'impact', hitIndex = 0, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(54, Math.hypot(dx, dy));
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const curveSign = hitIndex % 2 === 0 ? -1 : 1;
  const spreadY = hitIndex === 0 ? 0 : curveSign * 10;
  const dur = isHeavy ? 360 : 290;

  const el = document.createElement('div');
  el.className = `vfx-melee-trail ${isHeavy ? 'is-heavy' : ''}`;
  el.style.cssText = `left:${from.x}px;top:${from.y + spreadY}px;transform-origin:0 54px;`;

  if (dmgKind === 'slash') {
    const ctrlY = 54 + curveSign * 30;
    const pts = sampleQuadBezier([6, 54], [dist * 0.55, ctrlY], [dist + 4, 54], 7);
    const outerPoly = buildTaperedRibbonPoints(pts, [2, 5, 11, 16, 15, 10, 4, 1]);
    const corePoly = buildTaperedRibbonPoints(pts, [1, 2.5, 5, 8, 7, 4, 2, 0.5]);
    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 24)} 108" width="${Math.round(dist + 24)}" height="108" style="overflow:visible;" aria-hidden="true">
        <polygon points="${outerPoly}" fill="${esc(color)}" opacity="0.85"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
      </svg>
    `;
  } else if (opts.isKick) {
    const ctrlY = 54 + curveSign * 34;
    const pts = sampleQuadBezier([6, 54], [dist * 0.55, ctrlY], [dist + 6, 54], 7);
    const kCol = opts.isFire ? '#f97316' : '#facc15';
    const outerPoly = buildTaperedRibbonPoints(pts, [3, 8, 15, 22, 20, 14, 7, 2]);
    const corePoly = buildTaperedRibbonPoints(pts, [1.5, 4, 8, 12, 10, 6, 3, 1]);
    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 28)} 108" width="${Math.round(dist + 28)}" height="108" style="overflow:visible;" aria-hidden="true">
        <polygon points="${outerPoly}" fill="${kCol}" opacity="0.88"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
      </svg>
    `;
  } else {
    const trailCol = dmgKind === 'haki' ? '#f43f5e' : opts.isFire ? '#f97316' : color;
    const tint = getTintFilter(dmgKind === 'haki' ? 'haki' : 'impact', opts.fruitId);
    const armEnd = Math.max(30, Math.round(dist - 10));
    const ctrlY = 54 + curveSign * 12;
    const pts = sampleQuadBezier([4, 54], [armEnd * 0.5, ctrlY], [armEnd, 54], 7);
    const outerPoly = buildTaperedRibbonPoints(pts, isHeavy ? [4, 6, 10, 14, 18, 22, 24, 18] : [3, 5, 8, 11, 14, 17, 18, 14]);
    const corePoly = buildTaperedRibbonPoints(pts, isHeavy ? [1.5, 2.5, 4, 6, 8, 10, 11, 8] : [1, 2, 3, 5, 6, 8, 9, 6]);
    const fistSz = isHeavy ? 96 : 74;
    const gradId = nextUid('smear');

    el.innerHTML = `
      <div style="position:relative;width:${Math.round(dist + 38)}px;height:108px;">
        <svg viewBox="0 0 ${Math.round(dist + 38)} 108" width="${Math.round(dist + 38)}" height="108" style="position:absolute;inset:0;overflow:visible;" aria-hidden="true">
          <defs>
            <linearGradient id="${gradId}" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stop-color="${esc(trailCol)}" stop-opacity="0"/>
              <stop offset="45%" stop-color="${esc(trailCol)}" stop-opacity="0.65"/>
              <stop offset="100%" stop-color="#ffffff" stop-opacity="0.92"/>
            </linearGradient>
          </defs>
          <polygon points="${outerPoly}" fill="url(#${gradId})"/>
          <polygon points="${corePoly}" fill="#ffffff" opacity="0.85"/>
        </svg>
        <img src="${VFX_ASSETS.fist}" class="vfx-sprite-img" width="${fistSz}" height="${fistSz}"
          style="position:absolute;left:${armEnd - Math.round(fistSz * 0.44)}px;top:${54 - Math.round(fistSz * 0.5)}px;${tint ? `filter:${tint};` : ''}" alt="" aria-hidden="true"/>
      </div>
    `;
  }

  vfxLayer.appendChild(el);
  if (typeof el.animate === 'function') {
    const anim = el.animate(
      [
        { transform: `translateY(-54px) rotate(${angle}deg) scaleX(0.24) scaleY(0.85)`, opacity: 0.92 },
        { transform: `translateY(-54px) rotate(${angle}deg) scaleX(1.08) scaleY(1.08)`, opacity: 1, offset: 0.48 },
        { transform: `translateY(-54px) rotate(${angle}deg) scaleX(0.92) scaleY(0.96)`, opacity: 0 }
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
      <ellipse cx="120" cy="144" rx="102" ry="44" fill="none" stroke="#ef4444" stroke-width="6" opacity="0.85"/>
      <circle cx="120" cy="120" r="88" fill="none" stroke="#ef4444" stroke-width="4" stroke-dasharray="18 10" opacity="0.92"/>
      <polygon points="120,26 112,62 124,62 114,94 126,56 116,56" fill="#ef4444"/>
      <polygon points="34,116 68,108 66,120 96,112 62,126 64,114" fill="#a855f7"/>
      <polygon points="206,124 172,114 174,126 144,118 178,132 176,120" fill="#ef4444"/>
    </svg>`,
    `left:${from.x}px;top:${from.y}px;`,
    540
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
  const isGatling = /gatling|organ|storm|elephant|kong|hydra|hawk|orochi|bajrang|jet|peerless/.test(lowerName)
    || (actor.charId === 'luffy' && dmgKind === 'impact' && (isSpecialMove || usedMoveSlot === 'tactical' || usedMoveSlot === 'fruit_basic' || hits.length > 1));
  const isQuake = activeFruitId === 'gura_gura' || /gura|terremoto|quake|tsunami/.test(lowerName);
  const isLaser = activeFruitId === 'pika_pika' || /yasakani|beam|laser|pika|radical|noro/.test(lowerName);
  const isKick = dmgKind === 'impact' && (actor.role === 'Cozinheiro' || actor.type === 'DEX' || /jambe|diable|ifrit|kick|chute/.test(lowerName));

  const isRangedActor = actor.row === 'back'
    || ['fire', 'ice', 'dark', 'pierce', 'explosive'].includes(dmgKind)
    || ['nikyu_nikyu', 'mero_mero', 'horo_horo', 'ito_ito', 'ope_ope'].includes(activeFruitId);
  const travelMs = isSpecialMove ? 380 : 300;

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
        spawnDarkVortexEffect(vfxLayer, c, isHeavy, true, from, { fruitId: activeFruitId });
      } else if (dmgKind === 'electric') {
        spawnSkyLightningEffect(vfxLayer, c, isHeavy);
      } else if (dmgKind === 'slash') {
        spawnSlashEffect(vfxLayer, c, isHeavy, activeFruitId === 'suna_suna' ? '#facc15' : '#48e5ff', { fruitId: activeFruitId });
      } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
        spawnFireEruptionEffect(vfxLayer, c, isHeavy, { fruitId: activeFruitId });
      } else if (dmgKind === 'ice') {
        spawnIceSpikesEffect(vfxLayer, c, isHeavy);
      } else if (dmgKind === 'dark') {
        spawnDarkVortexEffect(vfxLayer, c, isHeavy, false, from, { fruitId: activeFruitId });
      } else {
        spawnPunchEffect(vfxLayer, c, isHeavy, accent, { fruitId: activeFruitId });
      }
    }, delayMs);
  };

  if (isGatling && from) {
    const primary = validTargets[0];
    spawnGatlingBarrage(vfxLayer, from, primary, {
      heavy: isHeavy,
      isFire: dmgKind === 'fire' || lowerName.includes('red hawk') || lowerName.includes('roc'),
      fruitId: activeFruitId
    });
    if (triggerScreenShake && isHeavy) triggerScreenShake(340);
    return;
  }

  if (isLaser && from) {
    hitCenters.forEach(({ center, idxOnTarget }, idx) => {
      const delay = idxOnTarget * 85 + idx * 35;
      setTimeout(() => {
        if (vfxLayer.isConnected) {
          const laserCol = activeFruitId === 'noro_noro' ? '#f472b6' : '#fef08a';
          spawnLaserBeam(vfxLayer, from, center, laserCol, isHeavy);
        }
      }, delay);
    });
    if (triggerScreenShake && isSpecialMove) triggerScreenShake(280);
    return;
  }

  if (dmgKind === 'pierce' && from && !['nikyu_nikyu', 'mero_mero', 'ito_ito'].includes(activeFruitId)) {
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
            spawnMeleeTrail(vfxLayer, from, center, accent, isHeavy, dmgKind, idxOnTarget, {
              fruitId: activeFruitId,
              isKick,
              isFire: dmgKind === 'fire' || lowerName.includes('diable') || lowerName.includes('ifrit')
            });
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
