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

export function iconSvg(name, size = 18) {
  const s = Number(size || 18);
  const common = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;

  switch (name) {
    case 'map':
      return `<svg ${common}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`;
    case 'crew':
      return `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
    case 'bag':
      return `<svg ${common}><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/><line x1="9" y1="12" x2="15" y2="12"/></svg>`;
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
