import { SHIP_TIERS, SHIP_STATIONS, FIGUREHEAD_LIST } from '../data/ships.js';
import {
  getShipSpec,
  getTotalCrewCount,
  ensureShipState,
  getShipRepairCost,
  repairShipHull,
  upgradeShip,
  customizeShip
} from '../core/state.js';
import { playClick, playCoin } from '../audio/sfx.js';
import {
  esc,
  formatBerries,
  figureheadSvg,
  synergyIconSvg,
  showToast
} from './helpers.js';

let lastSavedShipAt = 0;
let customizeOpen = false;

export function renderShipyardPanel(run, options = {}) {
  const { compact = false, title = 'Estaleiro do Porto' } = options;
  const ship = ensureShipState(run) || { tier: 0, name: 'Going Merry', figurehead: 'ram', hp: 100, maxHp: 100 };
  const curSpec = getShipSpec(ship.tier || 0);
  const nextSpec = SHIP_TIERS[(curSpec.tier || 0) + 1] || null;
  const totalCrew = getTotalCrewCount(run);
  const canAfford = nextSpec ? (run.berries || 0) >= nextSpec.price : false;
  const showSavedFeedback = Date.now() - lastSavedShipAt < 4500;
  const hullHp = Math.max(0, Math.round(ship.hp ?? curSpec.maxHullHp ?? 100));
  const hullMax = Math.max(1, Math.round(ship.maxHp ?? curSpec.maxHullHp ?? 100));
  const hullPct = Math.round((hullHp / hullMax) * 100);
  const needsRepair = hullHp < hullMax;
  const repairCost = getShipRepairCost(run);
  const canRepair = needsRepair && (run.berries || 0) >= repairCost;

  const newStationsHtml = nextSpec
    ? nextSpec.stations
      .filter((id) => !curSpec.stations.includes(id))
      .map((id) => {
        const st = SHIP_STATIONS[id];
        return st ? `<span class="shipyard-station-chip">${synergyIconSvg(st.iconKind, 16)}<span>${esc(st.name)}</span></span>` : '';
      })
      .join('')
    : '';

  const figureheadsHtml = FIGUREHEAD_LIST.map((fh) => {
    const isActive = ship.figurehead === fh.id;
    return `
      <button
        type="button"
        class="figurehead-pick-btn ${isActive ? 'is-active' : ''}"
        data-pick-figurehead="${esc(fh.id)}"
        title="${esc(fh.name)}"
      >
        ${figureheadSvg(fh.id, 28)}
        <span>${esc(fh.name)}</span>
      </button>
    `;
  }).join('');

  return `
    <section class="shipyard-panel pixel-panel ${compact ? 'is-compact' : ''}">
      <div class="shipyard-head-row">
        <div>
          <h3 class="shipyard-title">${esc(title)}</h3>
          <span class="shipyard-sub">${esc(ship.name || curSpec.name)} · ${esc(curSpec.name)} · Tripulação ${totalCrew}/${curSpec.maxCrew} · Casco ${hullHp}/${hullMax} (${hullPct}%)</span>
        </div>
        <div class="shipyard-visual">
          <div class="shipyard-ocean-stage">
            <div class="ship-wave ship-wave-back" aria-hidden="true"></div>
            <div class="ship-float-wrap ship-tier-${curSpec.hullTier}">
              <img
                class="ship-preview-img"
                src="assets/pixel/ship_tier_${curSpec.hullTier}.png"
                alt="${esc(curSpec.name)}"
              />
              <span class="ship-prow-figurehead" title="${esc(`Carranca: ${ship.figurehead}`)}">
                ${figureheadSvg(ship.figurehead, compact ? 24 : 28)}
              </span>
            </div>
            <div class="ship-wave ship-wave-front" aria-hidden="true"></div>
          </div>
        </div>
      </div>

      <div class="shipyard-actions-row">
        <button
          type="button"
          class="btn btn-sm ${customizeOpen ? 'btn-gold' : 'btn-secondary'}"
          data-toggle-customize-ship="1"
        >
          ${customizeOpen ? 'Fechar Customização' : 'Customizar Navio'}
        </button>

        ${needsRepair ? `
          <button
            type="button"
            class="btn btn-sm ${canRepair ? 'btn-gold' : 'btn-secondary'}"
            data-repair-ship="1"
            ${canRepair ? '' : 'disabled'}
          >
            Reparar Casco (${esc(formatBerries(repairCost))})
          </button>
        ` : `<span class="shipyard-hull-ok">Casco 100% intacto</span>`}
      </div>

      ${customizeOpen ? `
        <div class="shipyard-custom-grid">
          <div class="shipyard-name-form">
            <label class="shipyard-label" for="ship-name-input">Nome do Navio</label>
            <div class="shipyard-name-row">
              <input
                id="ship-name-input"
                type="text"
                maxlength="26"
                class="shipyard-name-input"
                value="${esc(ship.name || curSpec.name)}"
                data-ship-name-input="1"
              />
              <button type="button" class="btn btn-xs btn-secondary" data-save-ship-name="1">Salvar</button>
              ${showSavedFeedback ? `<span class="ship-save-feedback">Salvo!</span>` : ''}
            </div>
          </div>

          <div class="shipyard-fh-block">
            <span class="shipyard-label">Carranca do Navio</span>
            <div class="figurehead-picker-grid">${figureheadsHtml}</div>
          </div>
        </div>
      ` : ''}

      ${nextSpec ? `
        <div class="shipyard-upgrade-box">
          <div class="shipyard-upgrade-info">
            <strong>Melhorar Navio: ${esc(nextSpec.name)}</strong>
            <span>Capacidade: ${curSpec.maxCrew} -> ${nextSpec.maxCrew} vagas · Casco: ${hullMax} -> ${nextSpec.maxHullHp} HP</span>
            ${newStationsHtml ? `<div class="shipyard-new-stations">Novas cabines: ${newStationsHtml}</div>` : ''}
          </div>
          <button
            type="button"
            class="btn btn-sm ${canAfford ? 'btn-gold' : 'btn-secondary'}"
            data-upgrade-ship="1"
            ${canAfford ? '' : 'disabled'}
          >
            Comprar (${esc(formatBerries(nextSpec.price))})
          </button>
        </div>
      ` : `
        <div class="shipyard-max-banner">
          <span>Navio no Estágio Máximo: ${esc(curSpec.name)} (${curSpec.maxCrew} vagas · Casco ${hullMax} HP · Todas as cabines liberadas)</span>
        </div>
      `}
    </section>
  `;
}

export function bindShipyardEvents(container, run, onUpdate) {
  if (!container || !run) return;

  container.querySelector('[data-toggle-customize-ship]')?.addEventListener('click', () => {
    customizeOpen = !customizeOpen;
    playClick();
    onUpdate('');
  });

  container.querySelector('[data-repair-ship]')?.addEventListener('click', () => {
    const res = repairShipHull(run);
    if (res.ok) {
      playCoin();
      onUpdate(`Casco reparado para ${res.hp}/${res.maxHp} HP!`, 'success');
    } else {
      showToast(res.reason, 'error');
    }
  });

  const nameInput = container.querySelector('[data-ship-name-input]');
  const saveName = () => {
    if (!nameInput) return;
    const res = customizeShip(run, { name: nameInput.value });
    if (res.ok) {
      lastSavedShipAt = Date.now();
      playClick();
      onUpdate('Nome do navio atualizado!');
    }
  };
  container.querySelector('[data-save-ship-name]')?.addEventListener('click', saveName);
  nameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveName();
    }
  });

  container.querySelectorAll('[data-pick-figurehead]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fh = btn.dataset.pickFigurehead;
      const res = customizeShip(run, { figurehead: fh });
      if (res.ok) {
        playClick();
        onUpdate('Carranca do navio alterada!');
      }
    });
  });

  container.querySelector('[data-upgrade-ship]')?.addEventListener('click', () => {
    const res = upgradeShip(run);
    if (res.ok) {
      playCoin();
      onUpdate(`Navio melhorado para ${res.ship.name} (${res.ship.maxCrew} vagas)!`, 'success');
    } else {
      showToast(res.reason, 'error');
    }
  });
}
