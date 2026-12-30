import { SHIP_TIERS, SHIP_STATIONS, FIGUREHEAD_LIST } from '../data/ships.js';
import { FLEET_TEMPLATE_LIST, MAX_FLEET_RANK } from '../data/fleet.js';
import {
  getShipSpec,
  getTotalCrewCount,
  ensureShipState,
  getShipRepairCost,
  repairShipHull,
  upgradeShip,
  customizeShip,
  ensureFleetState,
  getShipFleetCapacity,
  recruitFleetUnit,
  upgradeFleetUnit,
  dismissFleetUnit,
  getFleetPassiveBonuses,
  getFleetHordeCount,
  getFleetHordeLabel,
  getNextFleetHordeUpgrade,
  upgradeFleetHorde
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
  const ship = ensureShipState(run) || { tier: 0, name: 'Canoa Improvisada', figurehead: 'ram', hp: 70, maxHp: 70 };
  const curSpec = getShipSpec(ship.tier || 0);
  const nextSpec = SHIP_TIERS[(curSpec.tier || 0) + 1] || null;
  const totalCrew = getTotalCrewCount(run);
  const canAfford = nextSpec ? (run.berries || 0) >= nextSpec.price : false;
  const showSavedFeedback = Date.now() - lastSavedShipAt < 4500;
  const hullHp = Math.max(0, Math.round(ship.hp ?? curSpec.maxHullHp ?? 70));
  const hullMax = Math.max(1, Math.round(ship.maxHp ?? curSpec.maxHullHp ?? 70));
  const hullPct = Math.round((hullHp / hullMax) * 100);
  const hullColorCls = hullPct > 55 ? 'hp-high' : hullPct > 28 ? 'hp-mid' : 'hp-low';
  const needsRepair = hullHp < hullMax;
  const repairCost = getShipRepairCost(run);
  const canRepair = needsRepair && (run.berries || 0) >= repairCost;
  const hasProa = Boolean(curSpec.hasFigurehead);
  const unlocksProa = Boolean(nextSpec && !curSpec.hasFigurehead && nextSpec.hasFigurehead);
  const marineTier = Math.min(3, Math.max(1, Math.ceil((curSpec.hullTier || 1) / 2)));
  const shipImgSrc = curSpec.hullTier === 0
    ? 'assets/pixel/ship_tier_0.svg'
    : (run.faction === 'marine'
      ? `assets/pixel/marine_ship_${marineTier}.png`
      : `assets/pixel/ship_tier_${Math.min(5, curSpec.hullTier)}.png`);
  const lastReport = ship.lastAttackReport || null;

  const seenCrewUids = new Set();
  const deckCrew = [...(run.crew || []), ...(run.bench || [])].filter((m) => {
    const key = m && (m.uid || m.charId || m.id);
    if (!key || seenCrewUids.has(key)) return false;
    seenCrewUids.add(key);
    return Boolean(m.thumb || m.image);
  });
  const deckHeadsHtml = deckCrew.length > 0
    ? `<div class="ship-deck-heads ${deckCrew.length > 6 ? 'is-crowded' : ''}" aria-hidden="true">${deckCrew
      .map((m) => `<span class="ship-deck-head" title="${esc(m.shortName || m.name || '')}"><img src="${esc(m.thumb || m.image || '')}" alt="" loading="lazy" /></span>`)
      .join('')}</div>`
    : '';

  const newStationsHtml = nextSpec
    ? nextSpec.stations
      .filter((id) => !curSpec.stations.includes(id))
      .map((id) => {
        const st = SHIP_STATIONS[id];
        return st ? `<span class="shipyard-station-chip">${synergyIconSvg(st.iconKind, 15)}<span>+${esc(st.name)}</span></span>` : '';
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
      <div class="shipyard-top-title">
        <h3 class="shipyard-title">${esc(title)}</h3>
      </div>

      <div class="shipyard-showcase-row">
        <div class="shipyard-visual is-large">
          <div class="shipyard-ocean-stage is-large">
            <div class="ship-wave ship-wave-back" aria-hidden="true"></div>
            <div class="ship-float-wrap ship-tier-${curSpec.hullTier}">
              ${deckHeadsHtml}
              <img
                class="ship-preview-img"
                src="${shipImgSrc}"
                alt="${esc(curSpec.name)}"
              />
              ${hasProa ? `
                <span class="ship-prow-figurehead" title="${esc(`Proa: ${ship.figurehead}`)}">
                  ${figureheadSvg(ship.figurehead, compact ? 24 : 28)}
                </span>
              ` : ''}
            </div>
            <div class="ship-wave ship-wave-front" aria-hidden="true"></div>
          </div>
        </div>

        <div class="shipyard-stats-col">
          <div class="shipyard-ship-name">${esc(ship.name || curSpec.name)}</div>
          <div class="shipyard-stat-pills">
            <span class="ship-stat-chip">Nível ${curSpec.tier}/${SHIP_TIERS.length - 1}</span>
            <span class="ship-stat-chip">${esc(curSpec.name)}</span>
            <span class="ship-stat-chip">Capacidade: <strong>${totalCrew}/${curSpec.maxCrew}</strong></span>
            ${(curSpec.maxFleet || 0) > 0 ? `<span class="ship-stat-chip">Frota: <strong>${ensureFleetState(run).length}/${curSpec.maxFleet}</strong></span>` : ''}
            ${getFleetHordeCount(run) > 0 ? `<span class="ship-stat-chip">Horda: <strong>${getFleetHordeCount(run)} ${esc(getFleetHordeLabel(run))}</strong></span>` : ''}
          </div>

          <div class="ship-hp-readout-box">
            <div class="ship-hp-num-row">
              <span class="ship-hp-label">HP DO NAVIO</span>
              <strong class="ship-hp-big">${hullHp} / ${hullMax}</strong>
            </div>
            <div class="ship-hull-bar is-thick" title="Casco: ${hullHp}/${hullMax} HP">
              <div class="ship-hull-fill ${hullColorCls}" style="width:${hullPct}%"></div>
            </div>
          </div>

          ${lastReport && lastReport.hullDamage > 0 ? `
            <div class="ship-attack-alert-box ${lastReport.shipBroken ? 'is-critical' : ''}">
              <strong>(${lastReport.attacksCount}) ataque(s) ao navio</strong>
              <span>Perdeu <b>${lastReport.hullDamage}</b> de vida</span>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="shipyard-actions-row">
        <button
          type="button"
          class="btn btn-sm ${customizeOpen ? 'btn-gold' : 'btn-secondary'}"
          data-toggle-customize-ship="1"
        >
          ${customizeOpen ? 'Fechar' : (hasProa ? 'Nome & Proa' : 'Nome do Navio')}
        </button>

        ${needsRepair ? `
          <button
            type="button"
            class="btn btn-sm ${canRepair ? 'btn-gold' : 'btn-secondary'}"
            data-repair-ship="1"
            ${canRepair ? '' : 'disabled'}
          >
            Reparar (${esc(formatBerries(repairCost))})
          </button>
        ` : `<span class="shipyard-hull-ok">Casco 100%</span>`}
      </div>

      ${customizeOpen ? `
        <div class="shipyard-custom-grid">
          <div class="shipyard-name-form">
            <label class="shipyard-label" for="ship-name-input">Nome</label>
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

          ${hasProa ? `
            <div class="shipyard-fh-block">
              <span class="shipyard-label">Proa / Carranca</span>
              <div class="figurehead-picker-grid">${figureheadsHtml}</div>
            </div>
          ` : `<div class="shipyard-fh-locked">Proa desbloqueada ao melhorar para Caravela.</div>`}
        </div>
      ` : ''}

      ${nextSpec ? `
        <div class="shipyard-upgrade-box">
          <div class="shipyard-upgrade-info">
            <strong class="shipyard-upgrade-title">Melhorar: ${esc(nextSpec.name)}</strong>
            <div class="shipyard-upgrade-diffs">
              <span class="ship-diff-chip">Capacidade: ${curSpec.maxCrew} &rarr; <b>${nextSpec.maxCrew}</b></span>
              <span class="ship-diff-chip">Casco: ${hullMax} &rarr; <b>${nextSpec.maxHullHp} HP</b></span>
              ${(nextSpec.maxFleet || 0) > (curSpec.maxFleet || 0) ? `<span class="ship-diff-chip is-highlight">Frota: ${curSpec.maxFleet || 0} &rarr; <b>${nextSpec.maxFleet}</b></span>` : ''}
              ${unlocksProa ? `<span class="ship-diff-chip is-highlight">+Proa</span>` : ''}
            </div>
            ${newStationsHtml ? `<div class="shipyard-new-stations">${newStationsHtml}</div>` : ''}
          </div>
          <button
            type="button"
            class="btn btn-sm ${canAfford ? 'btn-gold' : 'btn-secondary'}"
            data-upgrade-ship="1"
            ${canAfford ? '' : 'disabled'}
          >
            Melhorar (${esc(formatBerries(nextSpec.price))})
          </button>
        </div>
      ` : (() => {
        const nextHorde = getNextFleetHordeUpgrade(run);
        const canAffordHorde = (run.berries || 0) >= nextHorde.price;
        return `
          <div class="shipyard-max-banner">
            <span>Navio Máximo: ${esc(curSpec.name)} · ${curSpec.maxCrew} vagas + ${curSpec.maxFleet || 0} Frotas · ${hullMax} HP</span>
          </div>
          <div class="shipyard-upgrade-box">
            <div class="shipyard-upgrade-info">
              <strong class="shipyard-upgrade-title">Reforçar Frota: +100 ${esc(nextHorde.label)}</strong>
              <div class="shipyard-upgrade-diffs">
                <span class="ship-diff-chip">Horda: ${nextHorde.curCount} &rarr; <b>${nextHorde.nextCount} ${esc(nextHorde.label)}</b></span>
                <span class="ship-diff-chip is-highlight">Escudo na Raid do Imu</span>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${canAffordHorde ? 'btn-gold' : 'btn-secondary'}"
              data-upgrade-horde="1"
              ${canAffordHorde ? '' : 'disabled'}
            >
              +100 ${esc(nextHorde.label)} (${esc(formatBerries(nextHorde.price))})
            </button>
          </div>
        `;
      })()}

      ${(() => {
        const fleet = ensureFleetState(run);
        const fleetCap = getShipFleetCapacity(run);
        const fleetBonus = getFleetPassiveBonuses(run);
        if (fleetCap <= 0) {
          return `
            <div class="shipyard-fleet-box is-locked">
              <div class="shipyard-fleet-head">
                <strong>⚓ Grande Frota de Capangas</strong>
                <span class="ship-diff-chip">Desbloqueia no Galeão Real (Nível 5)</span>
              </div>
              <p class="shipyard-fleet-desc">Capangas fortalecem todo o bando (+ATQ/+HP) e lutam ao seu lado na Raid contra o Imu.</p>
            </div>
          `;
        }
        const activeHtml = fleet.length
          ? fleet.map((u) => {
              const rank = Math.max(1, u.rank || 1);
              const upCost = 850 * rank;
              const canUp = rank < MAX_FLEET_RANK && (run.berries || 0) >= upCost;
              return `
                <div class="fleet-unit-row">
                  <div class="fleet-unit-info">
                    <strong>${esc(u.name)}</strong>
                    <span class="fleet-unit-meta">Rank ★${rank}/${MAX_FLEET_RANK} · ${esc(u.role)} (${esc(u.type)})</span>
                  </div>
                  <div class="fleet-unit-actions">
                    ${rank < MAX_FLEET_RANK ? `
                      <button type="button" class="btn btn-xs ${canUp ? 'btn-gold' : 'btn-secondary'}" data-upgrade-fleet="${esc(u.uid)}" ${canUp ? '' : 'disabled'}>
                        ★+1 (${esc(formatBerries(upCost))})
                      </button>
                    ` : `<span class="ship-diff-chip is-highlight">MAX</span>`}
                    <button type="button" class="btn btn-xs btn-secondary" data-dismiss-fleet="${esc(u.uid)}" title="Dispensar esquadrão">✕</button>
                  </div>
                </div>
              `;
            }).join('')
          : '<div class="fleet-empty">Nenhum esquadrão recrutado ainda. Contrate abaixo ou vença chefes de ilha!</div>';

        const hireHtml = fleet.length < fleetCap
          ? `<div class="fleet-hire-grid">${FLEET_TEMPLATE_LIST.map((tpl) => {
              const canHire = (run.berries || 0) >= tpl.cost;
              return `
                <button type="button" class="fleet-hire-btn ${canHire ? '' : 'is-disabled'}" data-recruit-fleet="${esc(tpl.id)}" ${canHire ? '' : 'disabled'}>
                  <span class="fleet-hire-name">${esc(tpl.shortName)} (${esc(tpl.role)})</span>
                  <span class="fleet-hire-cost">${esc(formatBerries(tpl.cost))}</span>
                </button>
              `;
            }).join('')}</div>`
          : '';

        return `
          <div class="shipyard-fleet-box">
            <div class="shipyard-fleet-head">
              <strong>⚓ Grande Frota de Capangas (${fleet.length}/${fleetCap})</strong>
              <span class="ship-diff-chip is-highlight">+${Math.round(fleetBonus.atkPct * 100)}% ATQ · +${Math.round(fleetBonus.hpPct * 100)}% HP</span>
            </div>
            <p class="shipyard-fleet-desc">Dão bônus passivo ao bando e lutam como aliados extras na Raid contra Imu.</p>
            <div class="fleet-unit-list">${activeHtml}</div>
            ${hireHtml}
          </div>
        `;
      })()}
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

  container.querySelector('[data-upgrade-horde]')?.addEventListener('click', () => {
    const res = upgradeFleetHorde(run);
    if (res.ok) {
      playCoin();
      onUpdate(`Frota reforçada para ${res.count} ${res.label}!`, 'success');
    } else {
      showToast(res.reason, 'error');
    }
  });

  container.querySelectorAll('[data-recruit-fleet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = recruitFleetUnit(run, btn.dataset.recruitFleet);
      if (res.ok) {
        playCoin();
        onUpdate(`${res.unit.name} recrutado para a Grande Frota!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
    });
  });

  container.querySelectorAll('[data-upgrade-fleet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = upgradeFleetUnit(run, btn.dataset.upgradeFleet);
      if (res.ok) {
        playCoin();
        onUpdate(`${res.unit.name} promovido para Rank ★${res.unit.rank}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
    });
  });

  container.querySelectorAll('[data-dismiss-fleet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = dismissFleetUnit(run, btn.dataset.dismissFleet);
      if (res.ok) {
        playClick();
        onUpdate(`${res.removed.name} dispensado da frota.`);
      } else {
        showToast(res.reason, 'error');
      }
    });
  });
}
