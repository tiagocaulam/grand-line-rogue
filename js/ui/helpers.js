import { createFallbackAvatar, FRUIT_IMAGES } from '../data/assets.js';
import { CREW_POOL } from '../data/characters.js';
import { FRUITS, FRUIT_LIST } from '../data/fruits.js';
import { EQUIPMENT_LIST, CONSUMABLE_LIST, EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { EVENTS } from '../data/events.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNumber(num) {
  return Math.max(0, Math.round(Number(num || 0))).toLocaleString('pt-BR');
}

export function formatBerries(num) {
  return `฿ ${formatNumber(num)}`;
}

export function formatBounty(num) {
  return `฿ ${formatNumber(num)}`;
}

const TYPE_META = {
  STR: { label: 'STR', color: '#d93829', bg: '#7b1913', text: '#ffffff' },
  DEX: { label: 'DEX', color: '#27a85b', bg: '#13572d', text: '#ffffff' },
  QCK: { label: 'QCK', color: '#2b82d9', bg: '#133d6e', text: '#ffffff' },
  PSY: { label: 'PSY', color: '#e6b422', bg: '#6e5209', text: '#fff7d1' },
  INT: { label: 'INT', color: '#9c4be0', bg: '#481a6e', text: '#ffffff' }
};

export function getTypeMeta(type) {
  return TYPE_META[type] || TYPE_META.STR;
}

const DMG_KIND_LABELS = {
  impact: 'Impacto',
  slash: 'Cortante',
  pierce: 'Perfuração',
  explosive: 'Explosivo',
  fire: 'Fogo',
  electric: 'Elétrico',
  dark: 'Escuridão',
  heal: 'Cura'
};

export function getDmgKindLabel(kind) {
  return DMG_KIND_LABELS[kind] || 'Impacto';
}

export function getPortraitAttrs(src, label, type) {
  const fallback = createFallbackAvatar(label, type);
  const safeSrc = src || fallback;
  return `src="${esc(safeSrc)}" data-fallback="${esc(fallback)}" onerror="if(this.src!==this.dataset.fallback){this.src=this.dataset.fallback;}"`;
}

export function getFruitImageAttrs(fruitId, fruitName) {
  const fallback = createFallbackAvatar(fruitName || 'Akuma', 'fruit');
  const src = FRUIT_IMAGES[fruitId] || FRUITS[fruitId]?.img || fallback;
  return `src="${esc(src)}" data-fallback="${esc(fallback)}" onerror="if(this.src!==this.dataset.fallback){this.src=this.dataset.fallback;}"`;
}

function itemBadgeSvg(iconKind) {
  const base = 'viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  switch (iconKind) {
    case 'sword':
      return `<svg ${base}><path d="M19 4L9 14" stroke="#e2f1ff" stroke-width="2.4"/><path d="M20 3l-2 4-3-3 5-1z" fill="#f8fafc"/><path d="M7.5 12.5l4 4" stroke="#f5c542" stroke-width="2.4"/><path d="M5 19l3.5-3.5" stroke="#93c5fd" stroke-width="2.6"/><circle cx="4.5" cy="19.5" r="1.3" fill="#f5c542"/></svg>`;
    case 'claw':
      return `<svg ${base}><path d="M6 17L12 5M11 19L16 6M16 18L20 9" stroke="#e2e8f0" stroke-width="2.2"/><path d="M4 17h14v3H4z" fill="#475569" stroke="#94a3b8" stroke-width="1.4"/></svg>`;
    case 'gloves':
      return `<svg ${base}><rect x="6" y="6" width="12" height="10" rx="3" fill="#64748b" stroke="#cbd5e1" stroke-width="1.8"/><path d="M8 10h8M7 16v3h10v-3" stroke="#94a3b8" stroke-width="2"/></svg>`;
    case 'band':
      return `<svg ${base}><rect x="6" y="7" width="12" height="10" rx="2" fill="#dc2626" stroke="#fca5a5" stroke-width="1.6"/><path d="M6 11h12M6 14h12" stroke="#e2e8f0" stroke-width="1.8"/><path d="M18 10l3-2M18 13l3 2" stroke="#f87171" stroke-width="1.8"/></svg>`;
    case 'slingshot':
      return `<svg ${base}><path d="M12 20v-7M12 13L7 5M12 13l5-8" stroke="#c27832" stroke-width="2.4"/><path d="M7 5l5 3 5-3" stroke="#fbbf24" stroke-width="1.6"/><circle cx="12" cy="8" r="1.8" fill="#f59e0b"/></svg>`;
    case 'cannon':
      return `<svg ${base}><path d="M5 13l11-5 3 6-11 4-3-5z" fill="#334155" stroke="#94a3b8" stroke-width="1.6"/><circle cx="9" cy="17" r="3" fill="#1e293b" stroke="#f59e0b" stroke-width="1.8"/><path d="M18 7l2-2M20 9l2-1" stroke="#f97316" stroke-width="2"/></svg>`;
    case 'goggles':
      return `<svg ${base}><circle cx="8" cy="13" r="4" fill="#0ea5e9" fill-opacity="0.35" stroke="#bae6fd" stroke-width="2"/><circle cx="16" cy="13" r="4" fill="#0ea5e9" fill-opacity="0.35" stroke="#bae6fd" stroke-width="2"/><path d="M12 13h0M4 12l2-3M20 12l-2-3" stroke="#f59e0b" stroke-width="2"/></svg>`;
    case 'staff':
      return `<svg ${base}><path d="M6 19L18 5" stroke="#38bdf8" stroke-width="2.4"/><circle cx="18" cy="5" r="2.2" fill="#facc15"/><circle cx="12" cy="12" r="2" fill="#ef4444"/><circle cx="6" cy="19" r="2" fill="#38bdf8"/></svg>`;
    case 'compass':
      return `<svg ${base}><circle cx="12" cy="12" r="7.5" fill="#1e3a5f" stroke="#f5c542" stroke-width="2"/><polygon points="15,9 13,14 9,15 11,10" fill="#ef4444"/><circle cx="12" cy="12" r="1.2" fill="#fef08a"/></svg>`;
    case 'medkit':
      return `<svg ${base}><rect x="4" y="7" width="16" height="12" rx="2.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.6"/><path d="M9 7V5h6v2" stroke="#94a3b8" stroke-width="1.8"/><path d="M12 10v6M9 13h6" stroke="#ef4444" stroke-width="2.4"/></svg>`;
    case 'boots':
      return `<svg ${base}><path d="M8 5h5v8l4 2v4H7V5z" fill="#475569" stroke="#cbd5e1" stroke-width="1.8"/><path d="M7 16h10" stroke="#94a3b8" stroke-width="1.6"/></svg>`;
    case 'knife':
      return `<svg ${base}><path d="M7 5h10v8l-4 2H7V5z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.6"/><path d="M7 15v5" stroke="#b45309" stroke-width="3"/></svg>`;
    case 'cape':
      return `<svg ${base}><path d="M7 5l5 2 5-2 3 14-8-2-8 2 3-14z" fill="#f8fafc" stroke="#93c5fd" stroke-width="1.8"/><path d="M8 7h8" stroke="#f5c542" stroke-width="2"/></svg>`;
    case 'ring':
      return `<svg ${base}><circle cx="12" cy="14" r="5.5" stroke="#f5c542" stroke-width="2.6"/><polygon points="12,4 15,8 12,10 9,8" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.2"/></svg>`;
    case 'seastone':
      return `<svg ${base}><circle cx="8" cy="14" r="3.8" stroke="#7dd3fc" stroke-width="2.2" fill="#0c4a6e" fill-opacity="0.6"/><circle cx="16" cy="14" r="3.8" stroke="#7dd3fc" stroke-width="2.2" fill="#0c4a6e" fill-opacity="0.6"/><path d="M10.5 11.5L13.5 11.5" stroke="#e0f2fe" stroke-width="2"/></svg>`;
    case 'haki':
      return `<svg ${base}><rect x="6" y="4" width="12" height="16" rx="2" fill="#2e1065" stroke="#c084fc" stroke-width="1.8"/><path d="M9 9h6M9 13h6M12 7v10" stroke="#f5c542" stroke-width="1.8"/></svg>`;
    case 'bandana':
      return `<svg ${base}><path d="M5 12c0-4 3-6 7-6s7 2 7 6l-7 3-7-3z" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8"/><path d="M18 13l3 3M17 15l2 3" stroke="#cbd5e1" stroke-width="1.8"/><circle cx="12" cy="10.5" r="1.4" fill="#f8fafc"/></svg>`;
    case 'meat':
      return `<svg ${base}><path d="M8 9c0-3 3-5 6-5 4 0 6 3 6 6 0 4-3 6-7 6-2.5 0-5-2-5-7z" fill="#b45309" stroke="#fdba74" stroke-width="1.6"/><path d="M4 18l5-4" stroke="#f8fafc" stroke-width="3"/><circle cx="3.5" cy="18.5" r="1.6" fill="#f8fafc"/></svg>`;
    case 'sake':
      return `<svg ${base}><path d="M10 4h4v3l3 4v8H7v-8l3-4V4z" fill="#15803d" stroke="#86efac" stroke-width="1.6"/><rect x="9" y="12" width="6" height="4" rx="1" fill="#fef3c7"/></svg>`;
    case 'tangerine':
      return `<svg ${base}><circle cx="12" cy="13.5" r="6" fill="#f97316" stroke="#fed7aa" stroke-width="1.6"/><path d="M12 7.5c0-2 2-3.5 4-3" stroke="#22c55e" stroke-width="2"/><ellipse cx="14.5" cy="5.5" rx="2.2" ry="1.2" fill="#4ade80"/></svg>`;
    case 'cannonball':
      return `<svg ${base}><circle cx="11" cy="14" r="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8"/><path d="M15.5 9.5L18 6" stroke="#d97706" stroke-width="2"/><circle cx="19" cy="5" r="1.8" fill="#facc15"/></svg>`;
    case 'pill':
      return `<svg ${base}><circle cx="12" cy="12" r="6.5" fill="#facc15" stroke="#fef08a" stroke-width="1.8"/><path d="M7.5 12h9" stroke="#854d0e" stroke-width="1.6"/><circle cx="10" cy="9.5" r="1.1" fill="#ffffff" fill-opacity="0.7"/></svg>`;
    default:
      return `<svg ${base}><circle cx="12" cy="12" r="7" fill="#334155" stroke="#93c5fd" stroke-width="1.8"/></svg>`;
  }
}

export function itemIconHtml(kind, itemOrFruitId, size = 26) {
  const s = Math.max(14, Number(size || 26));
  if (kind === 'fruit') {
    const fruit = FRUITS[itemOrFruitId];
    return `<img class="item-inline-icon is-fruit" ${getFruitImageAttrs(itemOrFruitId, fruit?.name)} width="${s}" height="${s}" alt="" />`;
  }
  const entry = kind === 'equipment' ? EQUIPMENTS[itemOrFruitId] : CONSUMABLES[itemOrFruitId];
  const iconKind = entry?.iconKind || (kind === 'equipment' ? 'sword' : 'meat');
  return `<span class="item-icon-badge icon-${esc(iconKind)}" style="width:${s}px;height:${s}px">${itemBadgeSvg(iconKind)}</span>`;
}

export function formatRewardTag(d) {
  if (d && typeof d === 'object') {
    const label = d.label || d.name || '';
    if (d.kind && d.id) {
      return `<span class="outcome-pill outcome-pill-icon">${itemIconHtml(d.kind, d.id, 18)}<span>${esc(label)}</span></span>`;
    }
    return `<span class="outcome-pill">${esc(label)}</span>`;
  }
  return `<span class="outcome-pill">${esc(d)}</span>`;
}

export function iconSvg(name, size = 18) {
  const s = Number(size || 18);
  const common = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

  switch (name) {
    case 'map':
      return `<svg ${common}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`;
    case 'crew':
      return `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
    case 'bag':
      return `<svg ${common}><path d="M5 9a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9z"/><path d="M9 5V3.5a1.5 1.5 0 0 1 3 0V5"/><path d="M8 13h8v5H8z"/><line x1="10" y1="13" x2="14" y2="13"/></svg>`;
    case 'sound_on':
      return `<svg ${common}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
    case 'sound_off':
      return `<svg ${common}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
    case 'battle':
      return `<svg ${common}><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><polyline points="9.5 17.5 21 6 21 3 18 3 6.5 14.5"/><line x1="5" y1="13" x2="11" y2="19"/><line x1="4" y1="20" x2="8" y2="16"/></svg>`;
    case 'elite':
      return `<svg ${common}><circle cx="12" cy="10" r="6"/><path d="M9 16v3h6v-3"/><circle cx="10" cy="9.5" r="1" fill="currentColor"/><circle cx="14" cy="9.5" r="1" fill="currentColor"/><line x1="4" y1="20" x2="20" y2="4"/><line x1="20" y1="20" x2="4" y2="4"/></svg>`;
    case 'boss':
      return `<svg ${common}><path d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3z"/><line x1="4" y1="20" x2="20" y2="20"/></svg>`;
    case 'recruit':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><polygon points="14.5 9.5 13 13 9.5 14.5 11 11 14.5 9.5" fill="currentColor"/></svg>`;
    case 'event':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/></svg>`;
    case 'shop':
      return `<svg ${common}><path d="M6 4h12v16H6z"/><path d="M5 8h14"/><path d="M5 16h14"/><line x1="10" y1="4" x2="10" y2="20"/><line x1="14" y1="4" x2="14" y2="20"/></svg>`;
    case 'start':
      return `<svg ${common}><circle cx="12" cy="5" r="2"/><line x1="12" y1="7" x2="12" y2="21"/><path d="M5 13a7 7 0 0 0 14 0"/><line x1="8" y1="10" x2="16" y2="10"/></svg>`;
    case 'check':
      return `<svg ${common}><polyline points="20 6 9 17 4 12"/></svg>`;
    case 'restart':
      return `<svg ${common}><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`;
    case 'wanted':
      return `<svg ${common}><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 16h8"/></svg>`;
    case 'fruit':
      return `<svg ${common}><path d="M12 5c4 0 7 3 7 7s-3 7-7 7-7-3-7-7 3-7 7-7z"/><path d="M12 5c0-2 2-3 4-2"/><path d="M10 12a2 2 0 1 0 4 0"/></svg>`;
    case 'shield':
      return `<svg ${common}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/></svg>`;
    case 'lock':
      return `<svg ${common}><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
    case 'heal':
      return `<svg ${common}><rect x="4" y="4" width="16" height="16" rx="3"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;
    default:
      return `<svg ${common}><circle cx="12" cy="12" r="8"/></svg>`;
  }
}

export function mapSpriteSvg(kind, size = 44) {
  const s = Number(size || 44);
  const base = `width="${s}" height="${s}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"`;

  if (kind === 'recruit') {
    // Chapeu de Palha pixel art (equivalente visual imediato da Pokebola no mapa)
    return `<svg ${base}>
      <rect x="5" y="3" width="6" height="1" fill="#2b1806"/>
      <rect x="4" y="4" width="1" height="3" fill="#2b1806"/>
      <rect x="11" y="4" width="1" height="3" fill="#2b1806"/>
      <rect x="5" y="4" width="6" height="3" fill="#f5c542"/>
      <rect x="6" y="4" width="2" height="1" fill="#ffe98a"/>
      <rect x="4" y="7" width="8" height="2" fill="#c92626"/>
      <rect x="5" y="7" width="3" height="1" fill="#ef4444"/>
      <rect x="2" y="9" width="12" height="1" fill="#2b1806"/>
      <rect x="1" y="10" width="1" height="2" fill="#2b1806"/>
      <rect x="14" y="10" width="1" height="2" fill="#2b1806"/>
      <rect x="2" y="10" width="12" height="2" fill="#f0b429"/>
      <rect x="3" y="10" width="10" height="1" fill="#ffd966"/>
      <rect x="2" y="12" width="12" height="1" fill="#2b1806"/>
    </svg>`;
  }

  if (kind === 'shop') {
    // Taverna / Estaleiro pixel art (equivalente ao Centro/Loja no mapa)
    return `<svg ${base}>
      <rect x="3" y="2" width="10" height="1" fill="#1e1410"/>
      <rect x="2" y="3" width="12" height="2" fill="#b83227"/>
      <rect x="3" y="3" width="10" height="1" fill="#e04838"/>
      <rect x="1" y="5" width="14" height="2" fill="#99241b"/>
      <rect x="2" y="7" width="12" height="7" fill="#e8d6b3"/>
      <rect x="1" y="7" width="1" height="7" fill="#1e1410"/>
      <rect x="14" y="7" width="1" height="7" fill="#1e1410"/>
      <rect x="6" y="9" width="4" height="5" fill="#6b3e1b"/>
      <rect x="7" y="10" width="2" height="4" fill="#4a280e"/>
      <rect x="3" y="9" width="2" height="2" fill="#5ec8f2"/>
      <rect x="11" y="9" width="2" height="2" fill="#5ec8f2"/>
      <rect x="6" y="7" width="4" height="1" fill="#f5c542"/>
      <rect x="2" y="14" width="12" height="1" fill="#1e1410"/>
    </svg>`;
  }

  if (kind === 'event') {
    // Interrogacao pixel art grande estilo Pokelike
    return `<svg ${base}>
      <rect x="5" y="1" width="6" height="1" fill="#0d131f"/>
      <rect x="4" y="2" width="8" height="1" fill="#0d131f"/>
      <rect x="3" y="3" width="10" height="3" fill="#0d131f"/>
      <rect x="5" y="2" width="6" height="1" fill="#ffffff"/>
      <rect x="4" y="3" width="3" height="3" fill="#ffffff"/>
      <rect x="9" y="3" width="3" height="3" fill="#ffffff"/>
      <rect x="8" y="6" width="4" height="2" fill="#0d131f"/>
      <rect x="9" y="6" width="2" height="2" fill="#ffffff"/>
      <rect x="6" y="7" width="4" height="3" fill="#0d131f"/>
      <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      <rect x="6" y="11" width="4" height="3" fill="#0d131f"/>
      <rect x="7" y="12" width="2" height="1" fill="#ffffff"/>
    </svg>`;
  }

  // start: Navio Pirata pixel art no porto
  return `<svg ${base}>
    <rect x="7" y="1" width="1" height="9" fill="#4d2c12"/>
    <rect x="8" y="2" width="4" height="2" fill="#1b1f26"/>
    <rect x="9" y="2" width="2" height="1" fill="#ffffff"/>
    <rect x="4" y="4" width="7" height="5" fill="#f4efe6"/>
    <rect x="5" y="5" width="4" height="3" fill="#ffffff"/>
    <rect x="6" y="6" width="2" height="1" fill="#1b1f26"/>
    <rect x="2" y="10" width="12" height="2" fill="#7c471e"/>
    <rect x="3" y="12" width="10" height="1" fill="#593112"/>
    <rect x="1" y="13" width="14" height="2" fill="#2b82d9"/>
    <rect x="2" y="13" width="4" height="1" fill="#7cd9ff"/>
    <rect x="10" y="13" width="3" height="1" fill="#7cd9ff"/>
  </svg>`;
}

let toastTimer = null;

export function showToast(message, variant = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast toast-${esc(variant)}">${esc(message)}</div>`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (root) root.innerHTML = '';
  }, 2600);
}

export function showConfirmModal({ title, message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', onConfirm }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.setAttribute('aria-hidden', 'false');
  root.classList.add('is-open');
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-close="1"></div>
    <div class="modal-card" role="dialog" aria-modal="true">
      <h3 class="modal-title">${esc(title)}</h3>
      <p class="modal-body">${esc(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-modal-close="1">${esc(cancelLabel)}</button>
        <button type="button" class="btn btn-danger" data-modal-confirm="1">${esc(confirmLabel)}</button>
      </div>
    </div>
  `;

  const close = () => {
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
  };

  root.querySelectorAll('[data-modal-close="1"]').forEach((btn) => {
    btn.addEventListener('click', close);
  });
  const confirmBtn = root.querySelector('[data-modal-confirm="1"]');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }
}

function shuffleCopy(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ensureShopStock(node, island) {
  if (!node.payload) node.payload = {};
  if (node.payload.shopStock) return node.payload.shopStock;

  const tier = island?.shopTier || node.payload.shopTier || 1;
  const eligibleEquips = EQUIPMENT_LIST.filter((eq) => {
    if (tier === 1) return eq.rarity !== 'Lendária';
    return true;
  });
  const chosenEquips = shuffleCopy(eligibleEquips).slice(0, 3).map((eq) => ({
    id: eq.id,
    kind: 'equipment',
    price: eq.price,
    bought: false
  }));

  const chosenConsumables = shuffleCopy(CONSUMABLE_LIST).slice(0, 3).map((c) => ({
    id: c.id,
    kind: 'consumable',
    price: c.price,
    bought: false
  }));

  const eligibleFruits = FRUIT_LIST.filter((f) => {
    if (!f.shopEligible) return false;
    if (tier === 1) return f.rarity !== 'Lendária';
    return true;
  });
  const fruitCount = tier >= 2 ? 2 : 1;
  const chosenFruits = shuffleCopy(eligibleFruits).slice(0, fruitCount).map((f) => ({
    id: f.id,
    kind: 'fruit',
    price: f.price,
    bought: false
  }));

  node.payload.shopStock = {
    arsenal: [...chosenEquips, ...chosenConsumables],
    fruits: chosenFruits
  };
  return node.payload.shopStock;
}

export function pickEventForNode(node, run) {
  if (!node.payload) node.payload = {};
  if (node.payload.eventId) {
    const existing = EVENTS.find((e) => e.id === node.payload.eventId);
    if (existing) return existing;
  }

  const maxIsland = (run?.islandIndex || 0) + 1;
  const seen = new Set(run?.seenEventIds || []);
  let pool = EVENTS.filter((e) => (e.minIsland || 1) <= maxIsland && !seen.has(e.id));
  if (pool.length === 0) {
    pool = EVENTS.filter((e) => (e.minIsland || 1) <= maxIsland);
  }
  if (pool.length === 0) {
    pool = EVENTS;
  }
  const picked = pool[Math.floor(Math.random() * pool.length)];
  node.payload.eventId = picked.id;
  if (!run.seenEventIds) run.seenEventIds = [];
  if (!run.seenEventIds.includes(picked.id)) {
    run.seenEventIds.push(picked.id);
  }
  return picked;
}

export function checkEventRequirement(req, run) {
  if (!req) return { ok: true, label: '' };
  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const activeCrew = run.crew || [];

  if (req.type === 'berries') {
    const ok = (run.berries || 0) >= Number(req.value || 0);
    return { ok, label: `Requer ${formatBerries(req.value)}` };
  }
  if (req.type === 'role') {
    const ok = allCrew.some((m) => CREW_POOL[m.charId]?.role === req.value);
    return { ok, label: `Requer ${req.value}` };
  }
  if (req.type === 'no_fruit') {
    const ok = allCrew.some((m) => !m.fruitId);
    return { ok, label: 'Requer tripulante sem Akuma no Mi' };
  }
  if (req.type === 'char') {
    const ok = allCrew.some((m) => m.charId === req.value);
    const charName = CREW_POOL[req.value]?.shortName || req.value;
    return { ok, label: `Requer ${charName}` };
  }
  if (req.type === 'strawhat') {
    const ok = activeCrew.some((m) => CREW_POOL[m.charId]?.isStrawHat);
    return { ok, label: 'Requer Chapéu de Palha' };
  }
  return { ok: true, label: '' };
}

export function getItemById(id) {
  return EQUIPMENTS[id] || CONSUMABLES[id] || null;
}

export function completeNodeAndSave(run, node, saveFn) {
  if (node) {
    node.visited = true;
    node.completed = true;
    run.currentNodeId = node.id;
    if (run.map) {
      run.map.currentNodeId = node.id;
    }
  }
  if (typeof saveFn === 'function') {
    saveFn(run);
  }
}
