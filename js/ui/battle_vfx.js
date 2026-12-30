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
 * Generates an SVG polygon points string for a variable-width (tapered) ribbon
 * along a sequence of [x, y] points. Eliminates flat uniform stroke-width tubes.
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
 * Builds an asymmetric 4-point anime/pixel glance star SVG.
 */
function glanceStarSvg(size, coreColor = '#ffffff', rimColor = '#fde047', outline = '#090d16') {
  const c = size / 2;
  const rOut = size * 0.46;
  const rIn = size * 0.12;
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
  const innerR = rOut * 0.58;
  const innerIn = rIn * 0.65;
  const innerPts = [
    `${c},${c - innerR}`,
    `${c + innerIn},${c - innerIn}`,
    `${c + innerR},${c}`,
    `${c + innerIn},${c + innerIn}`,
    `${c},${c + innerR}`,
    `${c - innerIn},${c + innerIn}`,
    `${c - innerR},${c}`,
    `${c - innerIn},${c - innerIn}`
  ].join(' ');
  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <polygon points="${pts}" fill="${esc(rimColor)}" stroke="${esc(outline)}" stroke-width="1.8" stroke-linejoin="miter"/>
      <polygon points="${innerPts}" fill="${esc(coreColor)}"/>
    </svg>
  `;
}

/**
 * Cel-shaded pixel-style clenched fist / kick SVG (replaces flat <circle> fists).
 */
function buildFistSvg(cx, cy, scale = 1, palette = {}) {
  const fill = palette.fill || '#f0b284';
  const shade = palette.shade || '#c27147';
  const hi = palette.hi || '#fde6d2';
  const outline = palette.outline || '#2b1208';
  const glow = palette.glow || '#ffffff';
  const s = scale;
  return `
    <g transform="translate(${cx}, ${cy}) scale(${s})">
      <!-- Shockwave wind cone behind fist -->
      <path d="M -26,-18 Q -4,-13 18,-6 Q 2,0 18,6 Q -4,13 -26,18 Q -12,0 -26,-18 Z"
        fill="${esc(glow)}" opacity="0.34"/>
      <!-- Clenched fist silhouette with knuckles & thumb -->
      <path d="M -13,-13 L 6,-15 Q 16,-14 17,-6 L 17,6 Q 15,14 5,14 L -11,13 Q -17,8 -17,0 Q -17,-9 -13,-13 Z"
        fill="${esc(fill)}" stroke="${esc(outline)}" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Lower jaw / palm shadow (2.5D volume) -->
      <path d="M -12,4 L 15,3 Q 13,12 4,13 L -10,12 Q -15,8 -12,4 Z"
        fill="${esc(shade)}" opacity="0.88"/>
      <!-- Thumb tucked across bottom-front -->
      <path d="M -8,5 Q 2,4 8,8 Q 5,13 -5,12 Z"
        fill="${esc(fill)}" stroke="${esc(outline)}" stroke-width="1.8" stroke-linejoin="round"/>
      <!-- Knuckle creases (pixel-crisp) -->
      <line x1="7" y1="-12" x2="7" y2="-4" stroke="${esc(outline)}" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="11" y1="-10" x2="11" y2="-2" stroke="${esc(outline)}" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="11" y1="1" x2="11" y2="7" stroke="${esc(outline)}" stroke-width="1.7" stroke-linecap="round"/>
      <!-- Specular rim highlight -->
      <path d="M -9,-10 L 5,-11 Q 11,-10 12,-6" fill="none" stroke="${esc(hi)}" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>
    </g>
  `;
}

/**
 * Pixel-art / 2.5D Impact Glance spawned on every hit in battle_view.js.
 */
export function spawnImpactGlance(vfxLayer, center, dmgKind = 'impact', isCrit = false, isHeal = false) {
  if (!vfxLayer || !center) return;
  const color = KIND_ACCENT[dmgKind] || '#ffffff';
  const sz = isCrit ? 76 : 54;
  const rot = Math.round((Math.random() - 0.5) * 32);

  if (isHeal) {
    spawnTempEl(
      vfxLayer,
      'vfx-impact-glance is-heal',
      `
        <svg viewBox="0 0 48 48" width="52" height="52" shape-rendering="crispEdges" aria-hidden="true">
          <ellipse cx="24" cy="36" rx="16" ry="6" fill="rgba(75,227,132,0.28)" stroke="#4be384" stroke-width="1.5"/>
          <rect x="21" y="10" width="6" height="18" fill="#4be384" stroke="#064e3b" stroke-width="1.5"/>
          <rect x="15" y="16" width="18" height="6" fill="#4be384" stroke="#064e3b" stroke-width="1.5"/>
          <rect x="22" y="12" width="4" height="14" fill="#bbf7d0"/>
          <rect x="17" y="17" width="14" height="4" fill="#bbf7d0"/>
          <rect x="10" y="10" width="3" height="3" fill="#ffffff"/>
          <rect x="35" y="12" width="3" height="3" fill="#bbf7d0"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      380
    );
    return;
  }

  spawnTempEl(
    vfxLayer,
    `vfx-impact-glance ${isCrit ? 'is-crit' : ''}`,
    `
      <svg viewBox="0 0 64 64" width="${sz}" height="${sz}" style="transform:rotate(${rot}deg)" aria-hidden="true">
        <ellipse cx="32" cy="48" rx="18" ry="6" fill="rgba(9,13,22,0.35)"/>
        <polygon points="32,4 37,25 58,20 40,32 56,48 35,39 28,60 27,38 6,42 24,30 10,14 28,25"
          fill="${esc(color)}" stroke="#090d16" stroke-width="2" stroke-linejoin="miter"/>
        <polygon points="32,12 35,27 49,24 37,32 47,43 34,36 30,50 29,35 16,38 27,30 18,20 29,27"
          fill="#ffffff"/>
        <rect x="11" y="9" width="4" height="4" fill="${esc(color)}" stroke="#090d16" stroke-width="1"/>
        <rect x="50" y="11" width="4" height="4" fill="#ffffff" stroke="#090d16" stroke-width="1"/>
        <rect x="48" y="49" width="4" height="4" fill="${esc(color)}" stroke="#090d16" stroke-width="1"/>
      </svg>
    `,
    `left:${center.x}px;top:${center.y}px;`,
    isCrit ? 380 : 290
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
  const h = isHeavy ? 56 : 44;
  let svgHtml = '';

  if (fruitId === 'nikyu_nikyu') {
    // Kuma Pad Cannon: crisp cel-shaded paw-pad air bullet
    svgHtml = `<svg viewBox="0 0 56 44" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M 4,22 Q 20,10 34,12 Q 48,22 34,32 Q 20,34 4,22 Z" fill="#fbcfe8" stroke="#090d16" stroke-width="2" opacity="0.85"/>
      <ellipse cx="32" cy="22" rx="11" ry="12" fill="#ffffff" stroke="#ec4899" stroke-width="2"/>
      <ellipse cx="31" cy="24" rx="5" ry="4" fill="#f472b6"/>
      <circle cx="27" cy="16" r="2.2" fill="#f472b6"/>
      <circle cx="33" cy="14" r="2.2" fill="#f472b6"/>
      <circle cx="38" cy="17" r="2.2" fill="#f472b6"/>
    </svg>`;
  } else if (fruitId === 'mero_mero') {
    // Hancock Pistol Kiss / Mero Mero: cel-shaded heart bolt
    svgHtml = `<svg viewBox="0 0 56 40" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="4,20 26,13 26,27" fill="#fbcfe8" opacity="0.8"/>
      <path d="M 34,13 C 30,7 22,9 22,16 C 22,23 34,30 34,30 C 34,30 46,23 46,16 C 46,9 38,7 34,13 Z"
        fill="#ec4899" stroke="#090d16" stroke-width="2"/>
      <circle cx="30" cy="14" r="2.5" fill="#ffffff" opacity="0.85"/>
    </svg>`;
  } else if (fruitId === 'horo_horo') {
    // Perona Negative Hollow ghost
    svgHtml = `<svg viewBox="0 0 56 40" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M 10,20 Q 18,8 34,10 Q 48,12 48,20 Q 48,28 34,30 Q 18,32 10,20 Z" fill="#f8fafc" stroke="#1e1b4b" stroke-width="2.2"/>
      <circle cx="36" cy="17" r="2.5" fill="#1e1b4b"/>
      <circle cx="42" cy="17" r="2.5" fill="#1e1b4b"/>
      <ellipse cx="39" cy="23" rx="3" ry="2" fill="#a855f7"/>
    </svg>`;
  } else if (fruitId === 'ito_ito') {
    // Doflamingo Tamaito: razor-thin tapered string lance
    svgHtml = `<svg viewBox="0 0 64 28" width="${w + 10}" height="${h - 8}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="2,14 36,9 62,14 36,19" fill="#f472b6" stroke="#090d16" stroke-width="1.5"/>
      <polygon points="10,14 40,12 58,14 40,16" fill="#ffffff"/>
    </svg>`;
  } else if (dmgKind === 'slash') {
    const col = fruitId === 'suna_suna' ? '#eab308' : fruitId === 'uo_uo' ? '#2dd4bf' : '#38bdf8';
    const shade = fruitId === 'suna_suna' ? '#a16207' : fruitId === 'uo_uo' ? '#0f766e' : '#0284c7';
    svgHtml = `<svg viewBox="0 0 54 44" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M 14,4 Q 48,22 14,40 Q 32,22 14,4 Z" fill="${col}" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 18,9 Q 42,22 18,35 Q 30,22 18,9 Z" fill="#ffffff"/>
      <path d="M 14,22 Q 28,22 34,22" stroke="${shade}" stroke-width="2" opacity="0.6"/>
      <polygon points="2,14 18,16 4,18" fill="#ffffff" opacity="0.8"/>
      <polygon points="4,26 20,28 2,30" fill="${col}" opacity="0.85"/>
    </svg>`;
  } else if (dmgKind === 'fire' || dmgKind === 'explosive') {
    const isPhoenix = fruitId === 'tori_tori_phoenix';
    const outer = isPhoenix ? '#0284c7' : '#dc2626';
    const mid = isPhoenix ? '#38bdf8' : '#f97316';
    const core = isPhoenix ? '#e0f2fe' : '#fef08a';
    svgHtml = `<svg viewBox="0 0 60 36" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M 3,18 Q 16,6 32,9 Q 42,4 54,18 Q 42,32 32,27 Q 16,30 3,18 Z"
        fill="${outer}" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 12,18 Q 24,10 38,12 Q 49,18 38,24 Q 24,26 12,18 Z" fill="${mid}"/>
      <ellipse cx="38" cy="18" rx="9" ry="6" fill="${core}"/>
      <circle cx="41" cy="17" r="3.5" fill="#ffffff"/>
      <rect x="8" y="8" width="4" height="4" fill="${core}" stroke="#090d16" stroke-width="1"/>
      <rect x="14" y="26" width="3" height="3" fill="${mid}"/>
    </svg>`;
  } else if (dmgKind === 'ice') {
    svgHtml = `<svg viewBox="0 0 62 32" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <!-- 2.5D faceted ice lance -->
      <polygon points="4,16 26,6 58,16 26,16" fill="#e0f2fe" stroke="#090d16" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="4,16 26,16 58,16 26,26" fill="#0284c7" stroke="#090d16" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="18,16 32,11 52,16 32,21" fill="#7dd3fc"/>
      <line x1="12" y1="16" x2="54" y2="16" stroke="#ffffff" stroke-width="2"/>
    </svg>`;
  } else if (dmgKind === 'dark' || dmgKind === 'poison') {
    const isPoison = dmgKind === 'poison' || fruitId === 'doku_doku';
    const outer = isPoison ? '#16a34a' : '#581c87';
    const mid = isPoison ? '#4ade80' : '#a855f7';
    svgHtml = `<svg viewBox="0 0 56 36" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <path d="M 4,18 Q 20,7 38,11 Q 50,18 38,25 Q 20,29 4,18 Z" fill="${outer}" stroke="#090d16" stroke-width="2"/>
      <circle cx="36" cy="18" r="9" fill="#090412" stroke="${mid}" stroke-width="2.2"/>
      <circle cx="39" cy="15" r="3" fill="${mid}"/>
      <rect x="10" y="9" width="4" height="4" fill="${mid}"/>
      <rect x="16" y="25" width="3" height="3" fill="${mid}"/>
    </svg>`;
  } else {
    // Tapered sonic / air pressure wave (not a flat tube)
    const ringCol = dmgKind === 'haki' ? '#f43f5e' : '#38bdf8';
    svgHtml = `<svg viewBox="0 0 58 40" width="${w}" height="${h}" style="transform:rotate(${deg}deg)" aria-hidden="true">
      <polygon points="4,13 28,15 8,17" fill="#ffffff" opacity="0.85"/>
      <polygon points="2,20 26,20 4,22" fill="${ringCol}" opacity="0.9"/>
      <polygon points="6,27 28,25 10,23" fill="#ffffff" opacity="0.85"/>
      <path d="M 24,5 Q 48,20 24,35 Q 38,20 24,5 Z" fill="${ringCol}" stroke="#090d16" stroke-width="2"/>
      <path d="M 28,10 Q 44,20 28,30 Q 37,20 28,10 Z" fill="#ffffff"/>
    </svg>`;
  }

  proj.innerHTML = svgHtml;
  vfxLayer.appendChild(proj);
  if (typeof proj.animate === 'function') {
    const anim = proj.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.76)', opacity: 0.94 },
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
  const isOpe = fruitId === 'ope_ope';
  const isSuna = fruitId === 'suna_suna';
  const isYomi = fruitId === 'yomi_yomi';

  const mainCol = isSuna ? '#facc15' : isYomi ? '#bae6fd' : color;
  const shadeCol = isSuna ? '#b45309' : isYomi ? '#0284c7' : '#0369a1';

  if (isOpe) {
    // Law ROOM dome + surgical cross-cut
    spawnTempEl(
      vfxLayer,
      'vfx-ope-room',
      `<svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
        <ellipse cx="80" cy="126" rx="64" ry="22" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="80" cy="80" r="64" fill="rgba(186,230,253,0.12)" stroke="#7dd3fc" stroke-width="2.5"/>
        <path d="M 24,80 Q 80,58 136,80" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.6"/>
      </svg>`,
      `left:${center.x}px;top:${center.y}px;`,
      560
    );
  }

  const angles = isHeavy ? [-42, 42] : [-38 + Math.round((Math.random() - 0.5) * 16)];
  angles.forEach((deg, idx) => {
    const size = isHeavy ? 176 : 132;
    spawnTempEl(
      vfxLayer,
      `vfx-slash-arc ${isHeavy ? 'is-heavy' : ''}`,
      `
        <svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
          <!-- Tapered asymmetric crescent with dark ink outline + 2-tone cel shading -->
          <path d="M 8,88 Q 38,34 90,8 Q 56,50 16,92 Z"
            fill="${esc(shadeCol)}" stroke="#090d16" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M 12,84 Q 42,38 86,12 Q 55,48 18,86 Z"
            fill="${esc(mainCol)}"/>
          <path d="M 20,76 Q 46,43 78,18 Q 55,47 24,79 Z"
            fill="#ffffff"/>
          <!-- Flying pixel slash sparks -->
          <rect x="64" y="14" width="4" height="4" fill="#ffffff" stroke="#090d16" stroke-width="1"/>
          <rect x="78" y="28" width="3" height="3" fill="${esc(mainCol)}"/>
          <rect x="22" y="64" width="4" height="4" fill="${esc(mainCol)}"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;--slash-rot:${deg}deg;animation-delay:${idx * 85}ms;`,
      isHeavy ? 620 : 480
    );
  });
}

export function spawnPunchEffect(vfxLayer, center, isHeavy = false, color = '#ffb703', opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const isGravity = fruitId === 'zushi_zushi';
  const isBarrier = fruitId === 'bari_bari';
  const sz = isHeavy ? 144 : 106;

  if (isGravity) {
    // Fujitora Zushi Zushi: 2.5D concentric gravity rings pressing down
    spawnTempEl(
      vfxLayer,
      'vfx-gravity-press',
      `
        <svg viewBox="0 0 140 120" width="${sz}" height="${sz}" aria-hidden="true">
          <ellipse cx="70" cy="88" rx="54" ry="20" fill="rgba(88,28,135,0.35)" stroke="#c084fc" stroke-width="3"/>
          <ellipse cx="70" cy="64" rx="42" ry="15" fill="none" stroke="#a855f7" stroke-width="2.5" stroke-dasharray="10 5"/>
          <ellipse cx="70" cy="40" rx="28" ry="10" fill="none" stroke="#e9d5ff" stroke-width="2"/>
          <polygon points="70,86 60,44 80,44" fill="rgba(192,132,252,0.45)"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      480
    );
    return;
  }

  if (isBarrier) {
    // Bartolomeo Bari Bari: faceted hexagonal cyan barrier crash
    spawnTempEl(
      vfxLayer,
      'vfx-barrier-crash',
      `
        <svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true">
          <polygon points="60,10 104,35 104,85 60,110 16,85 16,35"
            fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="3"/>
          <polygon points="60,24 90,42 90,78 60,96 30,78 30,42"
            fill="rgba(224,242,254,0.35)" stroke="#ffffff" stroke-width="2"/>
          <line x1="60" y1="10" x2="60" y2="110" stroke="#bae6fd" stroke-width="1.5" opacity="0.7"/>
          <line x1="16" y1="35" x2="104" y2="85" stroke="#bae6fd" stroke-width="1.5" opacity="0.7"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      440
    );
    return;
  }

  // 2.5D shockwave cone + cel-shaded starburst + pixel debris
  const rot = Math.round((Math.random() - 0.5) * 28);
  spawnTempEl(
    vfxLayer,
    `vfx-punch-burst-25d ${isHeavy ? 'is-heavy' : ''}`,
    `
      <svg viewBox="0 0 120 120" width="${sz}" height="${sz}" style="transform:rotate(${rot}deg)" aria-hidden="true">
        <!-- 2.5D ground shockwave ellipse -->
        <ellipse cx="60" cy="88" rx="46" ry="15" fill="none" stroke="${esc(color)}" stroke-width="3" opacity="0.78"/>
        <ellipse cx="60" cy="88" rx="30" ry="9" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.85"/>
        <!-- Jagged anime impact starburst -->
        <polygon points="60,8 69,42 104,26 76,54 112,68 74,72 88,104 60,80 34,104 46,72 10,66 44,52 18,26 52,42"
          fill="${esc(color)}" stroke="#090d16" stroke-width="2.4" stroke-linejoin="miter"/>
        <polygon points="60,22 66,46 88,36 71,55 94,64 70,68 78,88 60,73 42,88 50,68 26,64 49,54 32,36 54,46"
          fill="#ffffff"/>
        <!-- Pixel debris chunks -->
        <rect x="16" y="16" width="6" height="6" fill="${esc(color)}" stroke="#090d16" stroke-width="1.2"/>
        <rect x="96" y="20" width="5" height="5" fill="#ffffff" stroke="#090d16" stroke-width="1.2"/>
        <rect x="92" y="92" width="6" height="6" fill="${esc(color)}" stroke="#090d16" stroke-width="1.2"/>
        <rect x="20" y="90" width="5" height="5" fill="#ffffff" stroke="#090d16" stroke-width="1.2"/>
      </svg>
    `,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 480 : 350
  );
}

/**
 * Tapered Gomu Gomu / Gatling barrage with foreshortened perspective arms,
 * cel-shaded fists (not circles!), and shockwave cones.
 */
export function spawnGatlingBarrage(vfxLayer, from, to, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const count = opts.heavy ? 10 : 7;
  const isFire = Boolean(opts.isFire);
  const isHaki = Boolean(opts.heavy && !isFire);
  const isMochi = opts.fruitId === 'mochi_mochi';
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(52, Math.hypot(dx, dy));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const palette = isFire
    ? { fill: '#fb923c', shade: '#b91c1c', hi: '#fef08a', outline: '#431407', glow: '#fde047' }
    : isHaki
      ? { fill: '#3f2e4d', shade: '#181024', hi: '#f43f5e', outline: '#090d16', glow: '#ef4444' }
      : isMochi
        ? { fill: '#fef3c7', shade: '#d97706', hi: '#ffffff', outline: '#451a03', glow: '#fde68a' }
        : { fill: '#f0b284', shade: '#c27147', hi: '#fde6d2', outline: '#2b1208', glow: '#fef08a' };

  for (let i = 0; i < count; i += 1) {
    const curveSign = i % 2 === 0 ? -1 : 1;
    const spreadY = ((i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 10)) + (Math.random() - 0.5) * 8;
    const delay = i * (opts.heavy ? 62 : 70);
    const armLen = Math.round(dist * (0.86 + (i % 3) * 0.08));
    const ctrlY = Math.round(54 + curveSign * (24 + (i % 3) * 10));
    const fistY = Math.round(54 + curveSign * 6);

    const curvePts = sampleQuadBezier([4, 54], [armLen * 0.52, ctrlY], [armLen, fistY], 7);
    // Tapered widths: thin stretched rubber near shoulder -> flares toward foreshortened forearm -> tapers into wrist!
    const outerWidths = opts.heavy ? [5, 7, 10, 14, 18, 22, 23, 18] : [4, 5.5, 8, 11, 14, 17, 18, 14];
    const innerWidths = outerWidths.map((w) => Math.max(2, w - 5));
    const hiWidths = outerWidths.map((w) => Math.max(1.5, w * 0.34));

    const outerPoly = buildTaperedRibbonPoints(curvePts, outerWidths);
    const innerPoly = buildTaperedRibbonPoints(curvePts, innerWidths);
    const hiPoly = buildTaperedRibbonPoints(curvePts.slice(2), hiWidths.slice(2));
    const fistScale = opts.heavy ? 1.18 : 0.94;

    setTimeout(() => {
      if (!vfxLayer.isConnected) return;
      spawnTempEl(
        vfxLayer,
        `vfx-gatling-arm ${opts.heavy ? 'is-heavy' : ''}`,
        `
          <svg viewBox="0 0 ${armLen + 42} 108" width="${armLen + 42}" height="108" style="overflow:visible;" aria-hidden="true">
            <!-- Motion blur speed streaks -->
            <polygon points="8,44 ${armLen - 16},34 ${armLen - 26},38" fill="#ffffff" opacity="0.55"/>
            <polygon points="12,64 ${armLen - 14},74 ${armLen - 24},70" fill="${esc(palette.glow)}" opacity="0.55"/>
            <!-- Tapered foreshortened arm (outline + shaded body + rim highlight) -->
            <polygon points="${outerPoly}" fill="${esc(palette.outline)}" stroke="${esc(palette.outline)}" stroke-width="1.5" stroke-linejoin="round"/>
            <polygon points="${innerPoly}" fill="${esc(palette.fill)}"/>
            <polygon points="${hiPoly}" fill="${esc(palette.hi)}" opacity="0.65"/>
            ${isFire ? `<path d="M ${Math.round(armLen * 0.45)},${ctrlY - 12} Q ${Math.round(armLen * 0.78)},${fistY - 18} ${armLen + 8},${fistY - 10} Q ${armLen - 8},${fistY} ${Math.round(armLen * 0.55)},${ctrlY + 6} Z" fill="#f97316" opacity="0.72"/>` : ''}
            ${buildFistSvg(armLen + 8, fistY, fistScale, palette)}
          </svg>
        `,
        `left:${from.x}px;top:${from.y + spreadY * 0.42}px;transform-origin:0 54px;transform:translateY(-54px) rotate(${angleDeg + curveSign * 4}deg);`,
        360
      );
      spawnTempEl(
        vfxLayer,
        'vfx-gatling-impact-star',
        glanceStarSvg(opts.heavy ? 48 : 36, '#ffffff', palette.glow, palette.outline),
        `left:${to.x + (Math.random() - 0.5) * 28}px;top:${to.y + spreadY * 0.72}px;`,
        260
      );
    }, delay);
  }
}

/**
 * Tapered jagged sky lightning with dark storm cloud, forked branches, and 2.5D ground scorch ring.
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

  // Tapered widths: thick at storm cloud, tapering sharply to needle point at target!
  const outerWidths = pts.map((_, idx) => {
    const t = idx / segments;
    return (isMega ? 26 : 16) * (1 - t * 0.72);
  });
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
        <!-- 2.5D Ground scorch & electric ring -->
        <ellipse cx="${boltW / 2}" cy="${boltH}" rx="${isMega ? 52 : 34}" ry="${isMega ? 17 : 11}"
          fill="rgba(250,204,21,0.3)" stroke="#38bdf8" stroke-width="2.5"/>
        <ellipse cx="${boltW / 2}" cy="${boltH}" rx="${isMega ? 28 : 18}" ry="${isMega ? 9 : 6}"
          fill="#ffffff" opacity="0.85"/>
        <!-- Tapered bolt layers -->
        <polygon points="${outerPoly}" fill="#0284c7" stroke="#090d16" stroke-width="1.6" stroke-linejoin="miter" opacity="0.88"/>
        <polygon points="${midPoly}" fill="#fde047"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
        ${fork1Poly ? `<polygon points="${fork1Poly}" fill="#fef08a"/>` : ''}
        ${fork2Poly ? `<polygon points="${fork2Poly}" fill="#7dd3fc"/>` : ''}
        <!-- Storm cloud puff at top -->
        <path d="M ${boltW * 0.22},14 Q ${boltW * 0.35},2 ${boltW * 0.5},8 Q ${boltW * 0.68},0 ${boltW * 0.78},14 Q ${boltW * 0.85},24 ${boltW * 0.5},24 Q ${boltW * 0.15},24 ${boltW * 0.22},14 Z"
          fill="#334155" stroke="#090d16" stroke-width="2"/>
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
 * Cel-shaded 2.5D Fire / Magma / Phoenix Flame eruption (replaces rounded-rect CSS pillar & circle).
 */
export function spawnFireEruptionEffect(vfxLayer, center, isHeavy = false, opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';
  const isPhoenix = fruitId === 'tori_tori_phoenix';
  const isMagma = fruitId === 'magu_magu';

  const outerCol = isPhoenix ? '#0369a1' : isMagma ? '#7f1d1d' : '#dc2626';
  const midCol = isPhoenix ? '#38bdf8' : isMagma ? '#ea580c' : '#f97316';
  const coreCol = isPhoenix ? '#e0f2fe' : '#fef08a';
  const sz = isHeavy ? 156 : 108;
  const h = isHeavy ? 180 : 120;

  spawnTempEl(
    vfxLayer,
    `vfx-fire-eruption-25d ${isHeavy ? 'is-heavy' : ''}`,
    `
      <svg viewBox="0 0 120 140" width="${sz}" height="${h}" style="overflow:visible" aria-hidden="true">
        <!-- 2.5D scorch ring on floor -->
        <ellipse cx="60" cy="122" rx="46" ry="15" fill="rgba(9,13,22,0.55)" stroke="${outerCol}" stroke-width="2.5"/>
        <ellipse cx="60" cy="122" rx="28" ry="9" fill="${midCol}" opacity="0.65"/>
        <!-- Outer jagged flame tongues -->
        <path d="M 20,120 Q 12,86 30,68 Q 22,90 36,92 Q 36,42 60,10 Q 74,46 84,84 Q 98,68 96,46 Q 112,84 100,120 Z"
          fill="${outerCol}" stroke="#090d16" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Mid flame layer -->
        <path d="M 30,120 Q 26,90 42,74 Q 44,52 60,28 Q 74,56 76,82 Q 88,92 90,120 Z"
          fill="${midCol}"/>
        <!-- White-hot / Phoenix core -->
        <path d="M 42,120 Q 42,92 60,54 Q 76,88 78,120 Z"
          fill="${coreCol}"/>
        <ellipse cx="60" cy="108" rx="12" ry="10" fill="#ffffff"/>
        <!-- Pixel embers / magma chunks -->
        <rect x="22" y="42" width="5" height="5" fill="${coreCol}" stroke="#090d16" stroke-width="1"/>
        <rect x="92" y="34" width="6" height="6" fill="${midCol}" stroke="#090d16" stroke-width="1"/>
        <rect x="48" y="18" width="4" height="4" fill="#ffffff"/>
        ${isMagma ? `<polygon points="18,118 26,104 34,118" fill="#1e293b" stroke="#090d16" stroke-width="1.5"/>
                     <polygon points="86,118 96,100 104,118" fill="#1e293b" stroke="#090d16" stroke-width="1.5"/>` : ''}
      </svg>
    `,
    `left:${center.x}px;top:${center.y + 18}px;`,
    isHeavy ? 560 : 420
  );
}

/**
 * 2.5D Faceted Crystal Ice Spikes with lit/shadowed faces and frozen ground hex.
 */
export function spawnIceSpikesEffect(vfxLayer, center, isHeavy = false) {
  if (!vfxLayer || !center) return;
  const w = isHeavy ? 156 : 114;
  const h = isHeavy ? 140 : 104;
  spawnTempEl(
    vfxLayer,
    `vfx-ice-cluster-25d ${isHeavy ? 'is-heavy' : ''}`,
    `
      <svg viewBox="0 0 130 115" width="${w}" height="${h}" style="overflow:visible" aria-hidden="true">
        <!-- 2.5D frozen floor decal -->
        <ellipse cx="65" cy="96" rx="52" ry="16" fill="rgba(186,230,253,0.34)" stroke="#38bdf8" stroke-width="2"/>
        <!-- Left angled crystal -->
        <polygon points="22,94 28,42 46,94" fill="#e0f2fe" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="28,42 46,94 36,94" fill="#0284c7"/>
        <!-- Right angled crystal -->
        <polygon points="82,94 102,38 108,94" fill="#e0f2fe" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="102,38 108,94 94,94" fill="#0284c7"/>
        <!-- Center tall crystal (2.5D dual-facet) -->
        <polygon points="44,98 65,10 65,98" fill="#ffffff" stroke="#090d16" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="65,10 86,98 65,98" fill="#38bdf8" stroke="#090d16" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="52,96 65,24 65,96" fill="#bae6fd" opacity="0.7"/>
        <!-- Frost sparkle pixels -->
        <rect x="34" y="24" width="4" height="4" fill="#ffffff" stroke="#0284c7" stroke-width="1"/>
        <rect x="88" y="20" width="5" height="5" fill="#bae6fd" stroke="#090d16" stroke-width="1"/>
      </svg>
    `,
    `left:${center.x}px;top:${center.y + 18}px;`,
    540
  );
}

/**
 * 2.5D Quake Air-Shatter Dome / Yami Vortex / Toxic Hydra / Uta Soundwave.
 */
export function spawnDarkVortexEffect(vfxLayer, center, isHeavy = false, isQuake = false, from = null, opts = {}) {
  if (!vfxLayer || !center) return;
  const fruitId = opts.fruitId || '';

  if (isQuake) {
    if (from) {
      spawnTempEl(
        vfxLayer,
        'vfx-quake-origin',
        `<svg viewBox="0 0 96 96" width="92" height="92" aria-hidden="true">
          <polygon points="48,14 78,32 78,64 48,82 18,64 18,32"
            fill="rgba(224,242,254,0.34)" stroke="#ffffff" stroke-width="2.5"/>
          <path d="M 48,48 L 28,26 M 48,48 L 72,30 M 48,48 L 68,70 M 48,48 L 24,66"
            stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`,
        `left:${from.x}px;top:${from.y}px;`,
        400
      );
    }
    const sz = isHeavy ? 210 : 160;
    spawnTempEl(
      vfxLayer,
      'vfx-quake-cracks-25d',
      `
        <svg viewBox="0 0 180 180" width="${sz}" height="${sz}" aria-hidden="true">
          <!-- 2.5D ground shock ellipse -->
          <ellipse cx="90" cy="128" rx="74" ry="24" fill="rgba(14,165,233,0.22)" stroke="#7dd3fc" stroke-width="2.5"/>
          <!-- Faceted glass-like air shatter shards -->
          <polygon points="90,90 54,42 96,26" fill="rgba(224,242,254,0.28)" stroke="#ffffff" stroke-width="2"/>
          <polygon points="90,90 96,26 142,54" fill="rgba(56,189,248,0.22)" stroke="#e0f2fe" stroke-width="2"/>
          <polygon points="90,90 142,54 148,116" fill="rgba(224,242,254,0.25)" stroke="#ffffff" stroke-width="2"/>
          <polygon points="90,90 36,112 54,42" fill="rgba(56,189,248,0.22)" stroke="#e0f2fe" stroke-width="2"/>
          <!-- Tapered crack fissures -->
          <polygon points="90,90 64,62 24,26 68,56" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>
          <polygon points="90,90 120,62 162,32 116,56" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>
          <polygon points="90,90 60,114 18,148 56,108" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>
          <polygon points="90,90 122,116 164,152 126,110" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>
        </svg>
      `,
      `left:${center.x}px;top:${center.y}px;`,
      600
    );
    return;
  }

  const isPoison = fruitId === 'doku_doku' || fruitId === 'shiku_shiku' || fruitId === 'meia_meia';
  const isUta = fruitId === 'uta_uta';
  const sz = isHeavy ? 156 : 114;

  if (isPoison) {
    spawnTempEl(
      vfxLayer,
      `vfx-dark-vortex ${isHeavy ? 'is-heavy' : ''}`,
      `<svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true">
        <ellipse cx="60" cy="96" rx="44" ry="14" fill="rgba(88,28,135,0.45)" stroke="#4ade80" stroke-width="2"/>
        <path d="M 32,90 Q 24,54 48,38 Q 60,16 74,38 Q 96,54 88,90 Z" fill="#7e22ce" stroke="#090d16" stroke-width="2.4"/>
        <circle cx="46" cy="54" r="6" fill="#4ade80" stroke="#090d16" stroke-width="1.5"/>
        <circle cx="72" cy="60" r="7" fill="#4ade80" stroke="#090d16" stroke-width="1.5"/>
        <rect x="34" y="24" width="5" height="5" fill="#4ade80" stroke="#090d16" stroke-width="1"/>
        <rect x="82" y="28" width="4" height="4" fill="#c084fc"/>
      </svg>`,
      `left:${center.x}px;top:${center.y}px;`,
      520
    );
    return;
  }

  if (isUta) {
    spawnTempEl(
      vfxLayer,
      `vfx-dark-vortex ${isHeavy ? 'is-heavy' : ''}`,
      `<svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true">
        <ellipse cx="60" cy="84" rx="46" ry="16" fill="none" stroke="#f472b6" stroke-width="2.5"/>
        <ellipse cx="60" cy="60" rx="34" ry="12" fill="none" stroke="#38bdf8" stroke-width="2"/>
        <path d="M 46,72 L 46,32 L 76,26 L 76,66" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="40" cy="74" rx="9" ry="7" fill="#f472b6" stroke="#090d16" stroke-width="2"/>
        <ellipse cx="70" cy="68" rx="9" ry="7" fill="#38bdf8" stroke="#090d16" stroke-width="2"/>
      </svg>`,
      `left:${center.x}px;top:${center.y}px;`,
      520
    );
    return;
  }

  // Yami Yami / Dark Vortex: swirling black-hole accretion spiral (not a dashed CSS border!)
  spawnTempEl(
    vfxLayer,
    `vfx-dark-vortex-25d ${isHeavy ? 'is-heavy' : ''}`,
    `
      <svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true">
        <ellipse cx="60" cy="86" rx="48" ry="16" fill="rgba(15,5,28,0.65)" stroke="#a855f7" stroke-width="2"/>
        <path d="M 60,14 C 92,14 108,42 98,70 C 90,94 64,104 42,96 C 22,88 14,62 24,42 C 32,26 52,22 66,30"
          fill="none" stroke="#7e22ce" stroke-width="6" stroke-linecap="round"/>
        <path d="M 60,24 C 82,24 94,46 86,66 C 80,84 58,90 44,84"
          fill="none" stroke="#c084fc" stroke-width="3" stroke-linecap="round"/>
        <circle cx="60" cy="60" r="19" fill="#05020a" stroke="#c084fc" stroke-width="2.2"/>
        <circle cx="55" cy="55" r="4" fill="#e9d5ff" opacity="0.65"/>
        <rect x="20" y="24" width="4" height="4" fill="#c084fc"/>
        <rect x="94" y="88" width="4" height="4" fill="#a855f7"/>
      </svg>
    `,
    `left:${center.x}px;top:${center.y}px;`,
    isHeavy ? 560 : 420
  );
}

/**
 * Tapered Kizaru / Franky Photon Laser Beam with 4-point muzzle flare and jagged sheath.
 */
export function spawnLaserBeam(vfxLayer, from, to, color = '#facc15', isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(48, Math.hypot(dx, dy));
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const h = isHeavy ? 64 : 46;
  const cy = h / 2;

  // Tapered beam: flares at muzzle, narrows slightly mid-flight, expands into impact cone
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
        <polygon points="${outerPoly}" fill="${esc(color)}" stroke="#090d16" stroke-width="1.8" opacity="0.92"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
        <!-- Muzzle 4-point flare -->
        <polygon points="8,${cy - 18} 12,${cy - 4} 26,${cy} 12,${cy + 4} 8,${cy + 18} 4,${cy + 4} -8,${cy} 4,${cy - 4}"
          fill="#ffffff" stroke="${esc(color)}" stroke-width="1.5"/>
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
          <ellipse cx="90" cy="${beamH - 18}" rx="82" ry="18" fill="rgba(254,202,202,0.55)" stroke="#ef4444" stroke-width="3"/>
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

  // Flechas do Abismo
  targetCenters.forEach((c, idx) => {
    setTimeout(() => {
      spawnTempEl(
        vfxLayer,
        'vfx-shadow-arrow',
        `
          <svg viewBox="0 0 88 26" width="92" height="28" aria-hidden="true">
            <path d="M 2,13 L 64,10 L 58,2 L 86,13 L 58,24 L 64,16 Z" fill="#dc2626" stroke="#090412" stroke-width="2"/>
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

/**
 * Pixel-art / 2.5D bullet / cannonball / sniper shot with tapered smoke wake.
 */
export function spawnBulletProjectile(vfxLayer, from, to, color = '#ffd166', isHeavy = false) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const travelMs = 260;

  spawnTempEl(
    vfxLayer,
    'vfx-muzzle-flash',
    glanceStarSvg(isHeavy ? 62 : 48, '#ffffff', '#f97316', '#090d16'),
    `left:${from.x}px;top:${from.y}px;`,
    240
  );

  spawnTempEl(
    vfxLayer,
    `vfx-bullet-projectile ${isHeavy ? 'is-heavy' : ''}`,
    `<svg viewBox="0 0 78 30" width="${isHeavy ? 110 : 88}" height="${isHeavy ? 42 : 34}" aria-hidden="true">
      <!-- Tapered sonic wake -->
      <polygon points="2,15 44,8 48,15 44,22" fill="rgba(224,242,254,0.55)"/>
      <polygon points="12,15 46,12 46,18" fill="#ffffff" opacity="0.85"/>
      <!-- Cel-shaded bullet head -->
      <path d="M 44,8 L 62,8 Q 74,15 62,22 L 44,22 Z" fill="${esc(color)}" stroke="#090d16" stroke-width="2" stroke-linejoin="round"/>
      <path d="M 47,11 L 60,11 Q 66,13 62,15 L 47,15 Z" fill="#ffffff" opacity="0.85"/>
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

/**
 * Tapered electric arc from caster to target (not a uniform polyline).
 */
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
    const t = i / segments;
    widths.push((isHeavy ? 15 : 10) * (1 - t * 0.65));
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
      <polygon points="${outerPoly}" fill="#38bdf8" stroke="#090d16" stroke-width="1.4" opacity="0.88"/>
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
 * Tapered melee lunge trail:
 * - Slashes: asymmetric crescent sword wave + pixel sparks
 * - Kicks (Sanji / DEX / Cozinheiro): fiery or wind-blade kick arc
 * - Punches: tapered foreshortened arm + cel-shaded fist + shockwave cone
 */
export function spawnMeleeTrail(vfxLayer, from, to, color = '#ffffff', isHeavy = false, dmgKind = 'impact', hitIndex = 0, opts = {}) {
  if (!vfxLayer || !from || !to) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(54, Math.hypot(dx, dy));
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const curveSign = hitIndex % 2 === 0 ? -1 : 1;
  const spreadY = hitIndex === 0 ? 0 : curveSign * 12;
  const dur = isHeavy ? 380 : 310;

  const el = document.createElement('div');
  el.className = `vfx-melee-trail ${isHeavy ? 'is-heavy' : ''}`;
  el.style.cssText = `left:${from.x}px;top:${from.y + spreadY}px;transform-origin:0 54px;`;

  if (dmgKind === 'slash') {
    const ctrlY = 54 + curveSign * 34;
    const pts = sampleQuadBezier([6, 54], [dist * 0.55, ctrlY], [dist + 4, 54], 7);
    const outerPoly = buildTaperedRibbonPoints(pts, [2, 5, 11, 16, 15, 10, 4, 1]);
    const corePoly = buildTaperedRibbonPoints(pts, [1, 2.5, 5, 8, 7, 4, 2, 0.5]);
    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 24)} 108" width="${Math.round(dist + 24)}" height="108" style="overflow:visible;" aria-hidden="true">
        <polygon points="${outerPoly}" fill="${esc(color)}" stroke="#090d16" stroke-width="1.8"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
      </svg>
    `;
  } else if (opts.isKick) {
    // Sanji / Zeff / DEX: Tapered Diable Jambe fiery / wind kick arc
    const ctrlY = 54 + curveSign * 38;
    const pts = sampleQuadBezier([6, 54], [dist * 0.55, ctrlY], [dist + 6, 54], 7);
    const kCol = opts.isFire ? '#f97316' : '#facc15';
    const outerPoly = buildTaperedRibbonPoints(pts, [3, 8, 15, 22, 20, 14, 7, 2]);
    const corePoly = buildTaperedRibbonPoints(pts, [1.5, 4, 8, 12, 10, 6, 3, 1]);
    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 28)} 108" width="${Math.round(dist + 28)}" height="108" style="overflow:visible;" aria-hidden="true">
        <polygon points="${outerPoly}" fill="${kCol}" stroke="#090d16" stroke-width="2"/>
        <polygon points="${corePoly}" fill="#ffffff"/>
        <rect x="${Math.round(dist * 0.6)}" y="${Math.round(ctrlY - 12)}" width="5" height="5" fill="#fef08a"/>
      </svg>
    `;
  } else {
    const isHaki = dmgKind === 'haki';
    const isMagma = opts.fruitId === 'magu_magu';
    const palette = isMagma
      ? { fill: '#f97316', shade: '#7f1d1d', hi: '#fef08a', outline: '#090d16', glow: '#facc15' }
      : isHaki
        ? { fill: '#4c1d3d', shade: '#1a0a1e', hi: '#fb7185', outline: '#090d16', glow: '#f43f5e' }
        : { fill: '#f0b284', shade: '#c27147', hi: '#fde6d2', outline: '#2b1208', glow: color };

    const armEnd = Math.max(30, Math.round(dist - 12));
    const ctrlY = 54 + curveSign * 14;
    const pts = sampleQuadBezier([4, 54], [armEnd * 0.5, ctrlY], [armEnd, 54], 7);
    const outerWidths = isHeavy ? [5, 8, 12, 16, 20, 24, 25, 19] : [4, 6, 9, 12, 15, 18, 19, 14];
    const innerWidths = outerWidths.map((w) => Math.max(2, w - 5));
    const hiWidths = outerWidths.map((w) => Math.max(1.5, w * 0.34));

    const outerPoly = buildTaperedRibbonPoints(pts, outerWidths);
    const innerPoly = buildTaperedRibbonPoints(pts, innerWidths);
    const hiPoly = buildTaperedRibbonPoints(pts.slice(2), hiWidths.slice(2));
    const gradId = nextUid('smear');

    el.innerHTML = `
      <svg viewBox="0 0 ${Math.round(dist + 38)} 108" width="${Math.round(dist + 38)}" height="108" style="overflow:visible;" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="${esc(palette.glow)}" stop-opacity="0"/>
            <stop offset="55%" stop-color="${esc(palette.glow)}" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.9"/>
          </linearGradient>
        </defs>
        <!-- Tapered smear wake -->
        <polygon points="4,48 ${armEnd},22 ${armEnd + 14},54 ${armEnd},86 4,60" fill="url(#${gradId})" opacity="0.82"/>
        <polygon points="10,33 ${armEnd - 6},27 ${armEnd - 18},31" fill="#ffffff" opacity="0.65"/>
        <polygon points="14,75 ${armEnd - 6},81 ${armEnd - 18},77" fill="#ffffff" opacity="0.65"/>
        <!-- Tapered foreshortened arm -->
        <polygon points="${outerPoly}" fill="${esc(palette.outline)}" stroke="${esc(palette.outline)}" stroke-width="1.5" stroke-linejoin="round"/>
        <polygon points="${innerPoly}" fill="${esc(palette.fill)}"/>
        <polygon points="${hiPoly}" fill="${esc(palette.hi)}" opacity="0.7"/>
        ${buildFistSvg(armEnd + 8, 54, isHeavy ? 1.24 : 0.98, palette)}
      </svg>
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
      <ellipse cx="120" cy="144" rx="102" ry="44" fill="none" stroke="#090412" stroke-width="10" opacity="0.82"/>
      <ellipse cx="120" cy="144" rx="96" ry="40" fill="none" stroke="#ef4444" stroke-width="5" opacity="0.95"/>
      <circle cx="120" cy="120" r="90" fill="none" stroke="#090d16" stroke-width="7" opacity="0.72"/>
      <circle cx="120" cy="120" r="84" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-dasharray="18 10" opacity="0.92"/>
      <!-- Jagged Haki lightning bolts -->
      <polygon points="120,26 112,62 124,62 114,94 126,56 116,56" fill="#ef4444" stroke="#090412" stroke-width="1.2"/>
      <polygon points="34,116 68,108 66,120 96,112 62,126 64,114" fill="#a855f7" stroke="#090412" stroke-width="1.2"/>
      <polygon points="206,124 172,114 174,126 144,118 178,132 176,120" fill="#ef4444" stroke="#090412" stroke-width="1.2"/>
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
