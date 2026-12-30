import { CREW_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { SHIP_STATIONS } from '../data/ships.js';
import { SHIP_STATION_SCENES } from '../data/assets.js';
import { getMarineRankForRenown, getNextMarineRank, MAX_MARINE_SHICHIBUKAI, countMarineShichibukai, isPirateCrewId } from '../data/factions.js';
import {
  SKIN_PALETTES,
  CLOTH_PALETTES,
  HAIR_PALETTES,
  EYE_PALETTES,
  EYES_CATALOG,
  HAIRS_CATALOG,
  BEARDS_CATALOG,
  HATS_CATALOG,
  ACCESSORIES_CATALOG,
  TOPS_CATALOG,
  BOTTOMS_CATALOG,
  COATS_CATALOG,
  WEAPONS_CATALOG,
  computeProtagonistWardrobeStats,
  formatGearStatsSummary
} from '../data/customizer_catalog.js?v=10';
import {
  composeAvatarSync,
  composeAvatarAsync,
  composePartThumbSync,
  areCustomizerSheetsLoaded,
  preloadCustomizerSheets
} from './avatar_composer.js?v=10';
import {
  MAX_ACTIVE_CREW,
  FRONT_LINE_SIZE,
  BACK_LINE_SIZE,
  STAT_POINT_GAINS,
  getBacklineCapability,
  moveCrewToPosition,
  xpToNext,
  computeCharacterStats,
  computeCrewSynergies,
  canEatFruit,
  eatDevilFruit,
  equipItemToMember,
  getEquipCategory,
  getEquipCompatibility,
  getShipSpec,
  getShipCapacity,
  getTotalCrewCount,
  ensureShipState,
  computeShipDefense,
  updateProtagonistAppearance,
  getShipStationBonuses,
  assignBenchToStation,
  swapCrewMember,
  moveToActive,
  moveToBench,
  useConsumableOutOfBattle,
  getMemberActiveSpecial,
  getMemberUpgradeableSkills,
  getNextMoveUpgrade,
  allocateHeroStatPoint,
  resetHeroStatPoints,
  isEquipAffinityMatch
} from '../core/state.js';
import { playClick, playHeal, playSpecial } from '../audio/sfx.js';
import {
  esc,
  formatBounty,
  getTypeMeta,
  getPortraitAttrs,
  getFruitImageAttrs,
  getDmgKindLabel,
  getMovePowerValue,
  formatMovePower,
  iconSvg,
  itemIconHtml,
  figureheadSvg,
  synergyIconSvg,
  renderWantedPosterHtml,
  showToast
} from './helpers.js';
import { getUnitBattleSpriteUrl } from './sprite_trim.js';

function getHpClass(ratio) {
  if (ratio > 0.5) return 'hp-high';
  if (ratio > 0.25) return 'hp-mid';
  return 'hp-low';
}

export function renderCrewView(container, run, state, actions) {
  const activeTab = state.crewTab === 'ship' ? 'ship' : 'combat';
  let swapSourceUid = state.swapSourceUid || null;
  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const synergies = computeCrewSynergies(run.crew, run.bench);
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const shichibukaiCount = isMarineChronicle ? countMarineShichibukai(run) : 0;

  let selectedUid = state.selectedCrewUid || null;
  if (selectedUid && !allMembers.some((m) => m.uid === selectedUid)) {
    selectedUid = null;
    state.selectedCrewUid = null;
  }

  const renderMemberTile = (member, zone, opts = {}) => {
    const tpl = CREW_POOL[member.charId];
    const stats = computeCharacterStats(member, run.crew, run.bench);
    const maxHp = Math.max(1, stats.maxHp);
    const hpRatio = Math.max(0, Math.min(1, member.hp / maxHp));
    const typeMeta = getTypeMeta(tpl?.type || 'STR');
    const isSelected = selectedUid === member.uid;
    const isSwapSource = swapSourceUid === member.uid;
    const hasFruit = Boolean(member.fruitId);
    const hasHaki = Boolean(member.haki?.armament || member.haki?.observation);
    const backCap = zone === 'back' ? getBacklineCapability(member) : null;
    const showQuickSwap = Boolean(opts.quickSwap);
    const pendingPts = member.charId === 'custom_hero' ? Math.max(0, Math.floor(member.statPoints || 0)) : 0;
    const isShichibukai = Boolean(member.isShichibukai || (isMarineChronicle && isPirateCrewId(member.charId)));

    return `
      <div class="crew-tile-wrap">
        <button
          type="button"
          class="crew-slot-tile ${isSelected ? 'is-selected' : ''} ${isSwapSource ? 'is-swap-selected' : ''} ${isShichibukai ? 'is-shichibukai' : ''}"
          draggable="true"
          data-crew-tile-uid="${esc(member.uid)}"
          data-member-zone="${esc(zone)}"
          data-drop-zone="${esc(zone)}"
          data-drop-uid="${esc(member.uid)}"
          title="${esc(backCap ? `${tpl?.shortName || member.charId}: ${backCap.label}` : (tpl?.shortName || member.charId))}"
        >
          <span class="crew-tile-lvl">Nv.${member.level}</span>
          ${pendingPts > 0 ? `<span class="stat-pts-pulse-pin is-tile">⭐ +${pendingPts}</span>` : ''}
          <span class="type-pill type-pill-xs crew-tile-type" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          <div class="crew-tile-avatar-wrap">
            <img class="crew-tile-avatar" ${getPortraitAttrs(tpl?.images?.thumb || tpl?.images?.full, tpl?.shortName || member.charId, tpl?.type)} alt="${esc(tpl?.shortName || member.charId)}" draggable="false" />
            ${(hasFruit || hasHaki) ? `
              <span class="crew-tile-markers">
                ${hasFruit ? `<span class="crew-marker-dot is-fruit" title="Akuma no Mi"></span>` : ''}
                ${hasHaki ? `<span class="crew-marker-dot is-haki" title="Haki"></span>` : ''}
              </span>
            ` : ''}
          </div>
          <span class="crew-tile-name">${esc(tpl?.shortName || member.charId)}</span>
          ${isShichibukai ? `<span class="shichibukai-mini-badge">⚖ SHICHI</span>` : ''}
          ${backCap ? `<span class="backline-cap-badge is-${esc(backCap.kind)}">${esc(backCap.label)}</span>` : ''}
          <div class="hp-bar-track hp-bar-xs">
            <div class="hp-bar-fill ${getHpClass(hpRatio)}" style="width:${Math.round(hpRatio * 100)}%"></div>
          </div>
        </button>
        ${showQuickSwap ? `
          <button
            type="button"
            class="crew-quick-swap-btn ${isSwapSource ? 'is-active' : ''}"
            data-select-swap="${esc(member.uid)}"
            title="${isSwapSource ? 'Cancelar troca' : 'Trocar posição'}"
          >
            ${isSwapSource ? 'Cancelar' : 'Trocar'}
          </button>
        ` : ''}
      </div>
    `;
  };

  function renderCombatTab() {
    const frontCrew = (run.crew || []).slice(0, FRONT_LINE_SIZE);
    const backCrew = (run.crew || []).slice(FRONT_LINE_SIZE, MAX_ACTIVE_CREW);

    const renderEmptySquare = (zone, label) => `
      <button type="button" class="crew-slot-empty formation-square is-empty ${swapSourceUid ? 'is-swap-ready' : ''}" data-drop-zone="${esc(zone)}" data-empty-move-zone="${esc(zone)}">
        <span>${esc(label)}</span>
      </button>
    `;

    const backTilesHtml = backCrew.map((m) => renderMemberTile(m, 'back', { quickSwap: true })).join('');
    const emptyBackCount = Math.max(0, BACK_LINE_SIZE - backCrew.length);
    const emptyBackSlotsHtml = Array.from({ length: emptyBackCount }, () => renderEmptySquare('back', '+ Trás')).join('');

    const frontTilesHtml = frontCrew.map((m) => renderMemberTile(m, 'front', { quickSwap: true })).join('');
    const emptyFrontCount = Math.max(0, FRONT_LINE_SIZE - frontCrew.length);
    const emptyFrontSlotsHtml = Array.from({ length: emptyFrontCount }, () => renderEmptySquare('front', '+ Frente')).join('');

    const benchMembers = run.bench || [];
    const benchTilesHtml = benchMembers.length > 0
      ? benchMembers.map((m) => renderMemberTile(m, 'bench', { quickSwap: true })).join('')
      : `<div class="crew-drop-placeholder" data-drop-zone="bench">Nenhum reserva no navio.</div>`;

    const selectedSyn = synergies.find((s) => s.id === state.selectedSynergyId) || null;
    if (state.selectedSynergyId && !selectedSyn) {
      state.selectedSynergyId = null;
    }

    const synHtml = synergies.length > 0
      ? `
        <div class="synergy-icon-grid">
          ${synergies.map((s) => {
            const isSel = selectedSyn?.id === s.id;
            return `
              <button type="button" class="synergy-icon-btn ${isSel ? 'is-active' : ''}" data-synergy-id="${esc(s.id)}" title="${esc(s.name)}">
                ${synergyIconSvg(s.id, 22)}
                <strong class="synergy-icon-count">${s.count || 1}</strong>
              </button>
            `;
          }).join('')}
        </div>
        ${selectedSyn ? `
          <div class="synergy-tooltip-popover">
            <div class="synergy-head-row">
              <strong class="synergy-name">${esc(selectedSyn.name)} (${selectedSyn.count || 1})</strong>
            </div>
            <p class="synergy-desc">${esc(selectedSyn.description)}</p>
          </div>
        ` : ''}
      `
      : '';

    const swapMember = swapSourceUid ? allMembers.find((m) => m.uid === swapSourceUid) : null;
    const swapName = swapMember ? (CREW_POOL[swapMember.charId]?.shortName || swapMember.charId) : '';

    return `
      <div class="crew-roster-layout">
        ${swapSourceUid ? `
          <div class="crew-swap-banner">
            <span>Trocar <strong>${esc(swapName)}</strong> &rarr; toque em outro pirata ou vaga</span>
            <button type="button" class="btn btn-xs btn-secondary" data-select-swap="${esc(swapSourceUid)}">Cancelar</button>
          </div>
        ` : ''}

        <section class="formation-section">
          <div class="formation-board">
            <div class="formation-col is-back" data-drop-zone="back">
              <div class="formation-col-label">Trás ${backCrew.length}/${BACK_LINE_SIZE}</div>
              <div class="formation-slots formation-back-slots" data-drop-zone="back">
                ${backTilesHtml}${emptyBackSlotsHtml}
              </div>
            </div>

            <div class="formation-col is-front" data-drop-zone="front">
              <div class="formation-col-label">Frente ${frontCrew.length}/${FRONT_LINE_SIZE}</div>
              <div class="formation-slots formation-front-slots" data-drop-zone="front">
                ${frontTilesHtml}${emptyFrontSlotsHtml}
              </div>
            </div>
          </div>
        </section>

        <section class="crew-section">
          <div class="section-heading-row">
            <h2 class="section-title">No Navio (${benchMembers.length})</h2>
            ${isMarineChronicle ? `<span class="shichibukai-counter-inline">⚖ Shichibukais: ${shichibukaiCount}/${MAX_MARINE_SHICHIBUKAI}</span>` : ''}
          </div>
          <div class="crew-slots-grid crew-bench-grid" data-drop-zone="bench">
            ${benchTilesHtml}
          </div>
        </section>

        ${synergies.length > 0 ? `
          <section class="crew-section crew-synergies-box">
            <h2 class="section-title">Bônus (${synergies.length})</h2>
            ${synHtml}
          </section>
        ` : ''}
      </div>
    `;
  }

  function renderShipTab() {
    const shipSpec = getShipSpec(run);
    const shipState = ensureShipState(run);
    const shipCapacity = getShipCapacity(run);
    const totalCrewCount = getTotalCrewCount(run);
    const shipDef = computeShipDefense(run);
    const hullHp = Math.max(0, Math.round(shipState?.hp ?? shipSpec.maxHullHp ?? 70));
    const hullMax = Math.max(1, Math.round(shipState?.maxHp ?? shipSpec.maxHullHp ?? 70));
    const hullPct = Math.round((hullHp / hullMax) * 100);
    const defPct = Math.round((shipDef.mitigationPct || 0) * 100);
    const unlockedStations = shipSpec.stations || [];
    const assignments = run.ship?.assignments || {};
    const benchList = run.bench || [];
    const lastReport = shipState?.lastAttackReport || null;

    let activeStation = state.shipStationTab || 'deck';
    if (activeStation !== 'deck' && !unlockedStations.includes(activeStation)) {
      activeStation = 'deck';
      state.shipStationTab = 'deck';
    }

    const assignedUidSet = new Set(unlockedStations.map((stId) => assignments[stId]).filter(Boolean));
    const stationButtons = [
      { id: 'deck', name: 'Convés', icon: 'crew', count: benchList.filter((m) => !assignedUidSet.has(m.uid)).length }
    ];
    for (const stId of unlockedStations) {
      const st = SHIP_STATIONS[stId];
      if (!st) continue;
      stationButtons.push({
        id: stId,
        name: st.name,
        icon: st.iconKind,
        hasWorker: Boolean(assignments[stId])
      });
    }

    const stationTabsHtml = stationButtons.map((sb) => {
      const isAct = activeStation === sb.id;
      const iconHtml = sb.id === 'deck' ? iconSvg('crew', 18) : synergyIconSvg(sb.icon, 18);
      const badgeHtml = sb.id === 'deck'
        ? `<span class="ship-st-dot">${sb.count}</span>`
        : sb.hasWorker
          ? `<span class="ship-st-dot is-ok">●</span>`
          : '';
      return `
        <button
          type="button"
          class="ship-station-icon-btn ${isAct ? 'is-active' : ''}"
          data-ship-station-tab="${esc(sb.id)}"
          title="${esc(sb.name)}"
          aria-label="${esc(sb.name)}"
        >
          ${iconHtml}
          ${badgeHtml}
        </button>
      `;
    }).join('');

    const normR = (r) => String(r || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const curStationObj = activeStation !== 'deck' ? SHIP_STATIONS[activeStation] : null;
    const assignedUid = curStationObj ? (assignments[activeStation] || null) : null;
    const sceneMembers = curStationObj
      ? (assignedUid ? benchList.filter((m) => m.uid === assignedUid) : [])
      : benchList.filter((m) => !assignedUidSet.has(m.uid));

    const actorsHtml = sceneMembers.map((m) => {
      const tpl = CREW_POOL[m.charId];
      const spriteUrl = getUnitBattleSpriteUrl(tpl) || tpl?.images?.thumb;
      return `
        <button
          type="button"
          class="station-scene-actor"
          data-crew-tile-uid="${esc(m.uid)}"
          title="${esc(tpl?.shortName || m.charId)}"
        >
          <img class="station-actor-sprite" ${getPortraitAttrs(spriteUrl, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
          <span class="station-actor-tag">${esc(tpl?.shortName || m.charId)}</span>
        </button>
      `;
    }).join('');

    let stationEffectText = 'Defendem o casco';
    let stationEffClass = '';
    if (curStationObj) {
      const worker = sceneMembers[0] || null;
      const workerTpl = worker ? CREW_POOL[worker.charId] : null;
      const isMatch = Boolean(worker && (curStationObj.preferredRoles || []).some((pr) => normR(pr) === normR(workerTpl?.role)));
      stationEffectText = curStationObj.shortBonus;
      stationEffClass = isMatch ? 'is-full' : worker ? 'is-partial' : 'is-empty';
    }

    const assignPillsHtml = benchList.length > 0
      ? benchList.map((m) => {
          const tpl = CREW_POOL[m.charId];
          const isHere = curStationObj
            ? assignments[activeStation] === m.uid
            : !assignedUidSet.has(m.uid);
          const isMatch = curStationObj
            ? (curStationObj.preferredRoles || []).some((pr) => normR(pr) === normR(tpl?.role))
            : false;
          return `
            <button
              type="button"
              class="ship-assign-pill ${isHere ? 'is-here' : ''} ${isMatch ? 'is-match' : ''}"
              data-assign-station-uid="${esc(m.uid)}"
              data-assign-station-id="${esc(activeStation)}"
              title="${esc(`${tpl?.shortName || m.charId} (${tpl?.role || 'Pirata'})`)}"
            >
              <img class="ship-assign-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="" />
              <span>${esc(tpl?.shortName || m.charId)}</span>
              ${isMatch ? `<span class="ship-match-star">★</span>` : ''}
            </button>
          `;
        }).join('')
      : `<span class="muted-note">Sem piratas no navio.</span>`;

    return `
      <div class="crew-ship-layout">
        <div class="crew-ship-strip is-expanded">
          <div class="crew-ship-strip-left">
            ${shipSpec.hasFigurehead ? `<span class="crew-ship-fig">${figureheadSvg(run.ship?.figurehead || 'ram', 28)}</span>` : ''}
            <div class="crew-ship-text">
              <div class="crew-ship-head-line">
                <strong>${esc(run.ship?.name || shipSpec.name)}</strong>
                <span class="crew-ship-cap">${totalCrewCount}/${shipCapacity}</span>
              </div>
              <div class="ship-hp-num-row">
                <span class="ship-hp-label">${esc(shipSpec.name)}</span>
                <strong class="ship-hp-inline">${hullHp} / ${hullMax} HP</strong>
              </div>
              <div class="ship-hull-bar is-thick" title="Casco: ${hullHp}/${hullMax} HP">
                <div class="ship-hull-fill ${getHpClass(hullHp / hullMax)}" style="width:${hullPct}%"></div>
              </div>
            </div>
          </div>
          <div class="crew-ship-strip-right">
            <span class="ship-defense-pill" title="Defesa do Navio (${shipDef.defenderCount} defensores)">
              ${iconSvg('shield', 13)}
              <span>${defPct}%</span>
            </span>
          </div>
        </div>

        ${lastReport && lastReport.hullDamage > 0 ? `
          <div class="ship-attack-alert-box is-compact">
            <strong>(${lastReport.attacksCount}) ataque(s) ao navio</strong>
            <span>Perdeu <b>${lastReport.hullDamage}</b> HP</span>
          </div>
        ` : ''}

        <div class="ship-station-tabs" role="tablist" aria-label="Áreas do navio">
          ${stationTabsHtml}
        </div>

        <div class="ship-station-stage pixel-panel">
          <div class="ship-station-stage-head">
            <strong>${esc(curStationObj ? curStationObj.name : 'Convés')}</strong>
            <span class="ship-station-bonus-pill ${stationEffClass}">${esc(stationEffectText)}</span>
          </div>
          <div class="ship-scene-frame">
            <img class="station-scene-img" src="${esc(SHIP_STATION_SCENES[activeStation] || SHIP_STATION_SCENES.deck)}" alt="" />
            <div class="station-scene-actors">
              ${actorsHtml || `<span class="station-empty-note">${curStationObj ? `Ideal: ${(curStationObj.preferredRoles || []).join('/')}` : 'Convés livre'}</span>`}
            </div>
          </div>
          <div class="ship-station-assign-bar">
            ${assignPillsHtml}
          </div>
        </div>
      </div>
    `;
  }

  const bodyHtml = activeTab === 'ship' ? renderShipTab() : renderCombatTab();

  container.innerHTML = `
    <div class="crew-screen">
      <div class="crew-mode-tabs">
        <button type="button" class="subtab-btn crew-mode-btn ${activeTab === 'combat' ? 'is-active' : ''}" data-crew-tab="combat" title="Combate">
          ${iconSvg('sword', 16)}
          <span>Combate</span>
        </button>
        <button type="button" class="subtab-btn crew-mode-btn ${activeTab === 'ship' ? 'is-active' : ''}" data-crew-tab="ship" title="Navio">
          ${synergyIconSvg('helm', 16)}
          <span>Navio</span>
        </button>
      </div>

      <div class="crew-tab-body">
        ${bodyHtml}
      </div>
    </div>
  `;

  // Sub-tabs (Combate | Navio)
  container.querySelectorAll('[data-crew-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.crewTab = btn.dataset.crewTab;
      state.swapSourceUid = null;
      actions.onRefresh();
    });
  });

  // Sub-tabs das estacoes do navio
  container.querySelectorAll('[data-ship-station-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.shipStationTab = btn.dataset.shipStationTab;
      actions.onRefresh();
    });
  });

  // Atribuicao rapida 1-clique na cena da estacao
  container.querySelectorAll('[data-assign-station-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.assignStationUid;
      const stId = btn.dataset.assignStationId || 'deck';
      const res = assignBenchToStation(run, uid, stId === 'deck' ? null : stId);
      if (res.ok) {
        playClick();
        actions.onSave();
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  // Clique em slot vazio quando swapSourceUid estiver ativo
  container.querySelectorAll('[data-empty-move-zone]').forEach((slotEl) => {
    slotEl.addEventListener('click', () => {
      if (!state.swapSourceUid) return;
      const targetZone = slotEl.dataset.emptyMoveZone;
      const res = moveCrewToPosition(run, state.swapSourceUid, targetZone);
      state.swapSourceUid = null;
      if (res.ok) {
        playClick();
        actions.onSave();
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  // Helper unificado de movimentacao via Drag & Drop (desktop e touch)
  function handleDropMove(draggedUid, draggedZone, targetUid, targetZone, targetStation = undefined) {
    if (!draggedUid) return;
    if (targetUid && targetUid !== draggedUid && targetStation === undefined) {
      const res = swapCrewMember(run, draggedUid, targetUid);
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast('Formação atualizada!', 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
      return;
    }

    if (targetStation !== undefined) {
      if (draggedZone !== 'bench') {
        const mv = moveCrewToPosition(run, draggedUid, 'bench');
        if (!mv.ok) {
          showToast(mv.reason, 'error');
          actions.onRefresh();
          return;
        }
      }
      const stId = targetStation === 'neutral' ? null : targetStation;
      const stRes = assignBenchToStation(run, draggedUid, stId);
      if (stRes.ok) {
        playClick();
        actions.onSave();
        const label = stId ? (SHIP_STATIONS[stId]?.name || stId) : 'Convés Neutro';
        showToast(`Alocado em ${label}!`, 'info');
      } else {
        showToast(stRes.reason, 'error');
      }
      actions.onRefresh();
      return;
    }

    if (targetZone === 'front' || targetZone === 'back' || targetZone === 'bench') {
      if (targetZone === draggedZone) return;
      const res = moveCrewToPosition(run, draggedUid, targetZone);
      if (res.ok) {
        playClick();
        actions.onSave();
        const label = res.zone === 'front' ? 'Linha de Frente' : res.zone === 'back' ? 'Retaguarda' : 'Convés';
        showToast(`Movido para ${label}!`, 'info');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    }
  }

  let suppressNextTileClick = false;
  let draggedDesktopUid = null;
  let draggedDesktopZone = null;

  container.querySelectorAll('[data-crew-tile-uid]').forEach((tile) => {
    const uid = tile.dataset.crewTileUid;
    const zone = tile.dataset.memberZone;

    // Clique simples: abre/fecha perfil ou conclui troca se swapSourceUid estiver ativo
    tile.addEventListener('click', () => {
      if (suppressNextTileClick) {
        suppressNextTileClick = false;
        return;
      }
      if (state.swapSourceUid && state.swapSourceUid !== uid) {
        const res = swapCrewMember(run, state.swapSourceUid, uid);
        state.swapSourceUid = null;
        if (res.ok) {
          playClick();
          actions.onSave();
          showToast('Formação do bando atualizada!', 'success');
        } else {
          showToast(res.reason, 'error');
        }
        actions.onRefresh();
        return;
      }
      playClick();
      state.selectedBagSlot = null;
      state.selectedCrewUid = state.selectedCrewUid === uid ? null : uid;
      actions.onRefresh();
    });

    // HTML5 Drag & Drop (Desktop)
    tile.addEventListener('dragstart', (e) => {
      draggedDesktopUid = uid;
      draggedDesktopZone = zone;
      tile.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', uid);
      }
    });

    tile.addEventListener('dragend', () => {
      draggedDesktopUid = null;
      draggedDesktopZone = null;
      tile.classList.remove('is-dragging');
      container.querySelectorAll('.is-drop-hover').forEach((el) => el.classList.remove('is-drop-hover'));
    });

    // Touch Drag & Drop (Mobile)
    tile.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let ghostEl = null;
      let hoveredEl = null;

      const clearHover = () => {
        if (hoveredEl) {
          hoveredEl.classList.remove('is-drop-hover');
          hoveredEl = null;
        }
      };

      const onMove = (mv) => {
        const dx = mv.clientX - startX;
        const dy = mv.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 10) {
          dragging = true;
          suppressNextTileClick = true;
          tile.classList.add('is-dragging');
          const tpl = CREW_POOL[allMembers.find((m) => m.uid === uid)?.charId];
          ghostEl = document.createElement('div');
          ghostEl.className = 'crew-drag-ghost';
          ghostEl.innerHTML = `
            <img ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || uid, tpl?.type)} alt="" />
            <span>${esc(tpl?.shortName || 'Pirata')}</span>
          `;
          document.body.appendChild(ghostEl);
        }

        if (!dragging) return;
        if (mv.cancelable) mv.preventDefault();
        if (ghostEl) {
          ghostEl.style.left = `${mv.clientX}px`;
          ghostEl.style.top = `${mv.clientY}px`;
        }

        if (ghostEl) ghostEl.style.display = 'none';
        const elBelow = document.elementFromPoint(mv.clientX, mv.clientY);
        if (ghostEl) ghostEl.style.display = '';

        const dropTarget = elBelow?.closest('[data-drop-uid], [data-drop-zone]');
        clearHover();
        if (dropTarget && container.contains(dropTarget) && dropTarget !== tile) {
          hoveredEl = dropTarget;
          hoveredEl.classList.add('is-drop-hover');
        }
      };

      const onUp = (up) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        clearHover();
        tile.classList.remove('is-dragging');
        if (ghostEl) {
          ghostEl.remove();
          ghostEl = null;
        }
        if (dragging) {
          const elBelow = document.elementFromPoint(up.clientX, up.clientY);
          const dropTarget = elBelow?.closest('[data-drop-uid], [data-drop-zone]');
          if (dropTarget && container.contains(dropTarget)) {
            handleDropMove(
              uid,
              zone,
              dropTarget.dataset.dropUid || null,
              dropTarget.dataset.dropZone || null,
              dropTarget.dataset.stationDrop
            );
          }
          setTimeout(() => { suppressNextTileClick = false; }, 60);
        }
      };

      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });

  // Drop zones (tanto slots quanto areas de Linha de Frente / Conves)
  container.querySelectorAll('[data-drop-zone]').forEach((zoneEl) => {
    zoneEl.addEventListener('dragover', (e) => {
      if (!draggedDesktopUid) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      zoneEl.classList.add('is-drop-hover');
    });

    zoneEl.addEventListener('dragleave', (e) => {
      if (!zoneEl.contains(e.relatedTarget)) {
        zoneEl.classList.remove('is-drop-hover');
      }
    });

    zoneEl.addEventListener('drop', (e) => {
      if (!draggedDesktopUid) return;
      e.preventDefault();
      e.stopPropagation();
      zoneEl.classList.remove('is-drop-hover');
      const uid = draggedDesktopUid;
      const fromZone = draggedDesktopZone;
      draggedDesktopUid = null;
      draggedDesktopZone = null;
      handleDropMove(
        uid,
        fromZone,
        zoneEl.dataset.dropUid || null,
        zoneEl.dataset.dropZone || null,
        zoneEl.dataset.stationDrop
      );
    });
  });

  container.querySelectorAll('[data-synergy-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const synId = btn.dataset.synergyId;
      state.selectedSynergyId = state.selectedSynergyId === synId ? null : synId;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-cabin-buff-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      const stId = btn.dataset.cabinBuffId;
      state.selectedCabinBuffId = state.selectedCabinBuffId === stId ? null : stId;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-toggle-ship-defense-tip]')?.addEventListener('click', () => {
    playClick();
    state.shipDefenseTipOpen = !state.shipDefenseTipOpen;
    actions.onRefresh();
  });

  container.querySelector('[data-close-crew-profile]')?.addEventListener('click', () => {
    playClick();
    state.selectedCrewUid = null;
    actions.onRefresh();
  });

  // Troca de posicao e banco/titular
  container.querySelectorAll('[data-select-swap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const uid = btn.dataset.selectSwap;
      state.swapSourceUid = state.swapSourceUid === uid ? null : uid;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-swap-with]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetUid = btn.dataset.swapWith;
      const res = swapCrewMember(run, state.swapSourceUid, targetUid);
      state.swapSourceUid = null;
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast('Formação do bando atualizada!', 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-to-bench]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = moveToBench(run, btn.dataset.toBench);
      state.swapSourceUid = null;
      if (res.ok) {
        playClick();
        actions.onSave();
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-to-active]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = moveToActive(run, btn.dataset.toActive);
      state.swapSourceUid = null;
      if (res.ok) {
        playClick();
        actions.onSave();
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  // Akuma no Mi
  container.querySelectorAll('[data-toggle-fruit-picker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const idx = Number(btn.dataset.toggleFruitPicker);
      state.fruitPickerIndex = state.fruitPickerIndex === idx ? null : idx;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-eat-fruit-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.eatFruitIdx);
      const uid = btn.dataset.eatMember;
      const fruitId = run.bag?.fruits?.[idx];
      if (!fruitId) return;
      const res = eatDevilFruit(run, uid, fruitId);
      state.fruitPickerIndex = null;
      if (res.ok) {
        playSpecial();
        actions.onSave();
        showToast(`${CREW_POOL[res.member.charId]?.shortName} comeu a ${res.fruit.name}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  // Equipamentos
  container.querySelectorAll('[data-unequip-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.unequipSlot || null;
      const res = equipItemToMember(run, btn.dataset.unequipUid, null, slot);
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast('Equipamento guardado na bolsa.', 'info');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-toggle-equip-picker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const idx = Number(btn.dataset.toggleEquipPicker);
      state.equipPickerIndex = state.equipPickerIndex === idx ? null : idx;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-equip-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.equipIdx);
      const uid = btn.dataset.equipUid;
      const equipId = run.bag?.equips?.[idx];
      if (!equipId) return;
      const slotKind = getEquipCategory(EQUIPMENTS[equipId]);
      const res = equipItemToMember(run, uid, equipId, slotKind);
      state.equipPickerIndex = null;
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast(`${EQUIPMENTS[equipId]?.name} equipado!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });
}

export function renderWantedView(container, run) {
  if (!container || !run) return;
  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const captain = run.crew?.[0] || allMembers[0];
  const capTpl = captain ? CREW_POOL[captain.charId] : null;
  const isChronicle = run.mode === 'chronicle';
  const isMarine = isChronicle && run.faction === 'marine';

  const conqueredSet = new Set(run.world?.completedIslandIds || []);
  const conqueredIslands = isChronicle
    ? ISLAND_LIST.filter((isl) => conqueredSet.has(isl.id))
    : ISLAND_LIST.filter((_, idx) => run.status === 'victory' || idx < (run.islandIndex || 0));

  const stamps = conqueredIslands.map((isl) => `
    <div class="wanted-stamp is-conquered">
      <span class="wanted-stamp-icon">${iconSvg('check', 14)}</span>
      <strong>${esc(isl.name)}</strong>
    </div>
  `).join('');

  if (isMarine) {
    const rank = getMarineRankForRenown(run.marineRenown || 0);
    const nextRank = getNextMarineRank(run.marineRenown || 0);
    const renown = Math.round(run.marineRenown || 0);
    const prevFloor = rank.minRenown || 0;
    const progressPct = nextRank
      ? Math.min(100, Math.round(((renown - prevFloor) / Math.max(1, nextRank.minRenown - prevFloor)) * 100))
      : 100;
    const captures = run.capturedPirates || [];
    const recentCaptures = [...captures].reverse().slice(0, 12);
    const bonusPct = Math.round((rank.statBonusPct || 0) * 100);

    container.innerHTML = `
      <div class="marine-record-view">
        <div class="marine-record-banner pixel-panel">
          <img class="marine-record-photo pixel-art" ${getPortraitAttrs(capTpl?.images?.thumb, capTpl?.shortName || 'Oficial', capTpl?.type)} alt="" />
          <div class="marine-record-meta">
            <span class="marine-record-kicker">⚖ COMENDA OFICIAL DA MARINHA</span>
            <h2>${esc(capTpl?.name || 'Oficial Naval')}</h2>
            <div class="marine-record-rank-row">
              <strong>Patente: ${esc(rank.title)}</strong>
              <span class="marine-bonus-tag">+${bonusPct}% Todos Atributos</span>
            </div>
            <div class="marine-renown-bar-wrap">
              <div class="marine-renown-bar" style="width:${progressPct}%"></div>
            </div>
            <small>${nextRank ? `Renome: ${renown} / ${nextRank.minRenown} para ${nextRank.title}` : `Patente Máxima Alcançada · Renome: ${renown}`}</small>
          </div>
        </div>

        <div class="marine-record-stats">
          <div><span>Piratas Capturados</span><strong>${captures.length}</strong></div>
          <div><span>Ilhas Pacificadas</span><strong>${conqueredIslands.length}/26</strong></div>
          <div><span>Batalhas</span><strong>${run.stats?.battlesWon || 0}</strong></div>
          <div><span>Chefes Capturados</span><strong>${run.stats?.bossesDefeated || 0}</strong></div>
        </div>

        ${recentCaptures.length > 0 ? `
          <div class="marine-captures-panel pixel-panel">
            <h3>Últimas Capturas Registradas</h3>
            <div class="marine-capture-list">
              ${recentCaptures.map((c) => `
                <span class="marine-capture-chip is-${esc(c.tier || 'common')}">
                  ${esc(c.name)} <b>+${esc(formatBerries(c.berries))}</b> <em>+${c.renown} Ren.</em>
                </span>
              `).join('')}
            </div>
          </div>
        ` : '<p class="muted-note">Capture piratas nas ilhas para ganhar pagamento e subir de patente na Marinha!</p>'}

        <div class="wanted-progress">
          ${conqueredIslands.length > 0 ? `<div class="wanted-stamps-list">${stamps}</div>` : ''}
        </div>
      </div>
    `;
    return;
  }

  const crewTitle = capTpl?.id === 'luffy'
    ? 'Bando do Chapéu de Palha'
    : `Bando de ${capTpl?.shortName || 'Piratas'}`;

  const individualPostersHtml = allMembers.map((m) => {
    const tpl = CREW_POOL[m.charId];
    return renderWantedPosterHtml({
      name: tpl?.shortName || m.charId,
      bounty: m.bounty || 0,
      imageUrl: tpl?.images?.full || tpl?.images?.thumb,
      type: tpl?.type,
      compact: true
    });
  }).join('');

  container.innerHTML = `
    <div class="wanted-layout-v2">
      <div class="wanted-crew-total-banner">
        <div>
          <span class="wanted-total-kicker">${esc(crewTitle)} (${allMembers.length})</span>
          <strong>Recompensa Total</strong>
        </div>
        <div class="wanted-total-amount">${esc(formatBounty(run.bounty))}</div>
      </div>

      <div class="wanted-posters-grid">
        ${individualPostersHtml}
      </div>

      <div class="wanted-progress">
        ${conqueredIslands.length > 0 ? `<div class="wanted-stamps-list">${stamps}</div>` : ''}
        <div class="wanted-run-stats">
          <div><span>Batalhas</span><strong>${run.stats?.battlesWon || 0}</strong></div>
          <div><span>Chefes</span><strong>${run.stats?.bossesDefeated || 0}</strong></div>
          <div><span>Tripulação</span><strong>${allMembers.length}</strong></div>
          <div><span>Dano</span><strong>${run.stats?.totalDamage || 0}</strong></div>
        </div>
      </div>
    </div>
  `;
}

export function renderBagView(container, run, state, actions) {
  const consumables = Object.entries(run.bag?.consumables || {}).filter(([, qty]) => qty > 0);
  const bagEquips = run.bag?.equips || [];
  const bagFruits = run.bag?.fruits || [];
  const activeBagTab = ['consumables', 'equips', 'fruits'].includes(state.bagTab) ? state.bagTab : 'consumables';

  // Valida slot selecionado para nao apontar para item consumido/removido
  let sel = state.selectedBagSlot || null;
  if (sel) {
    if (sel.kind === 'consumable' && !(run.bag?.consumables?.[sel.id] > 0)) sel = null;
    else if (sel.kind === 'equipment' && bagEquips[sel.index] !== sel.id) sel = null;
    else if (sel.kind === 'fruit' && bagFruits[sel.index] !== sel.id) sel = null;
    state.selectedBagSlot = sel;
  }

  const consTotal = consumables.reduce((s, [, q]) => s + q, 0);

  const consSlots = consumables.map(([itemId, qty]) => {
    const item = CONSUMABLES[itemId];
    if (!item) return '';
    const isSel = sel?.kind === 'consumable' && sel.id === itemId;
    return `
      <button
        type="button"
        class="bag-slot-btn ${isSel ? 'is-selected' : ''}"
        data-bag-slot-kind="consumable"
        data-bag-slot-id="${esc(itemId)}"
        title="${esc(item.name)}"
      >
        <span class="bag-slot-badge">x${qty}</span>
        ${itemIconHtml('consumable', itemId, 30)}
        <span class="bag-slot-label">${esc(item.name)}</span>
      </button>
    `;
  }).join('');

  const equipSlots = bagEquips.map((equipId, idx) => {
    const eq = EQUIPMENTS[equipId];
    if (!eq) return '';
    const isSel = sel?.kind === 'equipment' && sel.index === idx;
    return `
      <button
        type="button"
        class="bag-slot-btn ${isSel ? 'is-selected' : ''}"
        data-bag-slot-kind="equipment"
        data-bag-slot-id="${esc(equipId)}"
        data-bag-slot-idx="${idx}"
        title="${esc(eq.name)}"
      >
        <span class="bag-slot-badge rarity-tag-${esc(eq.rarity.toLowerCase())}">${esc(eq.rarity.slice(0, 3).toUpperCase())}</span>
        ${itemIconHtml('equipment', equipId, 30)}
        <span class="bag-slot-label">${esc(eq.name)}</span>
      </button>
    `;
  }).join('');

  const fruitSlots = bagFruits.map((fruitId, idx) => {
    const fruit = FRUITS[fruitId];
    if (!fruit) return '';
    const isSel = sel?.kind === 'fruit' && sel.index === idx;
    return `
      <button
        type="button"
        class="bag-slot-btn is-fruit-slot ${isSel ? 'is-selected' : ''}"
        data-bag-slot-kind="fruit"
        data-bag-slot-id="${esc(fruitId)}"
        data-bag-slot-idx="${idx}"
        title="${esc(fruit.name)}"
      >
        <span class="bag-slot-badge rarity-tag-${esc(fruit.rarity.toLowerCase())}">${esc(fruit.category.slice(0, 4).toUpperCase())}</span>
        ${itemIconHtml('fruit', fruitId, 32)}
        <span class="bag-slot-label">${esc(fruit.name)}</span>
      </button>
    `;
  }).join('');

  let tabBodyHtml = '';
  if (activeBagTab === 'consumables') {
    tabBodyHtml = consumables.length > 0
      ? `<div class="bag-icon-grid">${consSlots}</div>`
      : `<p class="muted-note">Sem suprimentos.</p>`;
  } else if (activeBagTab === 'equips') {
    tabBodyHtml = bagEquips.length > 0
      ? `<div class="bag-icon-grid">${equipSlots}</div>`
      : `<p class="muted-note">Sem equipamentos.</p>`;
  } else {
    tabBodyHtml = bagFruits.length > 0
      ? `<div class="bag-icon-grid">${fruitSlots}</div>`
      : `<p class="muted-note">Sem Akuma no Mi.</p>`;
  }

  container.innerHTML = `
    <div class="bag-screen">
      <div class="bag-tabs-bar" role="tablist" aria-label="Categorias da bolsa">
        <button type="button" class="bag-tab-btn ${activeBagTab === 'consumables' ? 'is-active' : ''}" data-bag-tab="consumables" title="Suprimentos">
          <span>Suprimentos</span>
          <span class="bag-tab-count">${consTotal}</span>
        </button>
        <button type="button" class="bag-tab-btn ${activeBagTab === 'equips' ? 'is-active' : ''}" data-bag-tab="equips" title="Equipamentos">
          <span>Equipamentos</span>
          <span class="bag-tab-count">${bagEquips.length}</span>
        </button>
        <button type="button" class="bag-tab-btn ${activeBagTab === 'fruits' ? 'is-active' : ''}" data-bag-tab="fruits" title="Akuma no Mi">
          <span>Akuma no Mi</span>
          <span class="bag-tab-count">${bagFruits.length}</span>
        </button>
      </div>

      <div class="bag-tab-panel">
        ${tabBodyHtml}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-bag-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.bagTab = btn.dataset.bagTab;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-bag-slot-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const kind = btn.dataset.bagSlotKind;
      const id = btn.dataset.bagSlotId;
      const index = btn.dataset.bagSlotIdx !== undefined ? Number(btn.dataset.bagSlotIdx) : null;
      const same = sel && sel.kind === kind && sel.id === id && sel.index === index;
      state.selectedCrewUid = null;
      state.selectedBagSlot = same ? null : { kind, id, index };
      state.bagTargetUid = null;
      actions.onRefresh();
    });
  });
}

export function renderCrewDetailModal(container, run, state, actions) {
  if (!container) return;
  const selectedUid = state.selectedCrewUid || null;
  if (!selectedUid) {
    container.innerHTML = '';
    return;
  }

  const crewIdx = (run.crew || []).findIndex((m) => m.uid === selectedUid);
  const inCrew = crewIdx !== -1 ? run.crew[crewIdx] : null;
  const member = inCrew || (run.bench || []).find((m) => m.uid === selectedUid);
  if (!member) {
    state.selectedCrewUid = null;
    container.innerHTML = '';
    return;
  }

  const zone = inCrew ? (crewIdx < FRONT_LINE_SIZE ? 'front' : 'back') : 'bench';
  const backCap = getBacklineCapability(member);
  const swapSourceUid = state.swapSourceUid || null;
  const tpl = CREW_POOL[member.charId];
  const stats = computeCharacterStats(member, run.crew, run.bench);
  const maxHp = Math.max(1, stats.maxHp);
  const hpRatio = Math.max(0, Math.min(1, member.hp / maxHp));
  const nextXp = xpToNext(member.level);
  const xpPct = Math.max(0, Math.min(100, Math.round((member.xp / Math.max(1, nextXp)) * 100)));
  const typeMeta = getTypeMeta(tpl?.type || 'STR');
  const fruit = member.fruitId ? FRUITS[member.fruitId] : null;
  const weapon = member.weaponId ? EQUIPMENTS[member.weaponId] : null;
  const armor = member.armorId ? EQUIPMENTS[member.armorId] : null;
  const weaponCompat = weapon ? getEquipCompatibility(member.charId, weapon) : null;
  const armorCompat = armor ? getEquipCompatibility(member.charId, armor) : null;
  const unlockedStations = getShipSpec(run).stations || [];
  const currentStationId = unlockedStations.find((stId) => run.ship?.assignments?.[stId] === member.uid) || null;
  const skillList = getMemberUpgradeableSkills(member);
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const isShichibukai = Boolean(member.isShichibukai || (isMarineChronicle && isPirateCrewId(member.charId)));
  const isCustomHero = member.charId === 'custom_hero';
  const pendingStatPts = isCustomHero ? Math.max(0, Math.floor(member.statPoints || 0)) : 0;
  const allocatedStats = member.allocatedStats || { hp: 0, atk: 0, def: 0, spd: 0, wil: 0 };
  const totalAllocatedPts = ['hp', 'atk', 'def', 'spd', 'wil'].reduce((s, k) => s + Math.max(0, Math.floor(allocatedStats[k] || 0)), 0);
  const hasArm = Boolean(member.haki?.armament);
  const hasObs = Boolean(member.haki?.observation);
  const bountyLabel = member.bounty > 0 ? formatBounty(member.bounty) : '฿ 0';
  const isSwapSelected = swapSourceUid === member.uid;
  const canSwapTarget = Boolean(swapSourceUid && swapSourceUid !== member.uid);

  const statAllocRows = [
    { key: 'hp', label: 'HP', gain: `+${STAT_POINT_GAINS.hp} HP` },
    { key: 'atk', label: 'ATQ', gain: `+${STAT_POINT_GAINS.atk} ATQ · -2 HP` },
    { key: 'def', label: 'DEF', gain: `+${STAT_POINT_GAINS.def} DEF · +4 HP` },
    { key: 'spd', label: 'VEL', gain: `+${STAT_POINT_GAINS.spd} VEL · -1.5 HP` },
    { key: 'wil', label: 'VON', gain: `+${STAT_POINT_GAINS.wil} VON · -1.5 HP` }
  ];

  const skillBoxClass = (slot) => {
    if (slot === 'fruitBasic') return 'is-fruit';
    if (slot === 'fruitSpecial') return 'is-fruit-special';
    if (slot === 'classSpecial') return 'is-special';
    if (slot === 'tactical') return 'is-tactical';
    return 'is-basic';
  };

  container.innerHTML = `
    <div class="detail-modal-backdrop" data-close-detail="1">
      <article class="detail-modal-dialog pixel-panel" role="dialog" aria-modal="true" aria-label="Perfil de ${esc(tpl?.name || member.charId)}">
        <div class="crew-profile-top">
          <div class="crew-card-head">
            <img class="crew-card-avatar" ${getPortraitAttrs(tpl?.images?.thumb || tpl?.images?.full, tpl?.shortName || member.charId, tpl?.type)} alt="${esc(tpl?.name || member.charId)}" />
            <div class="crew-card-title-col">
              <div class="crew-card-name-row">
                <h3 class="crew-card-name">${esc(tpl?.name || member.charId)}</h3>
                <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
                ${isShichibukai ? `<span class="shichibukai-badge">⚖ SHICHIBUKAI</span>` : ''}
              </div>
              <div class="crew-card-sub">
                <span>Nv. ${member.level} | ${esc(tpl?.role || 'Pirata')} (${zone === 'front' ? 'Linha de Frente' : zone === 'back' ? 'Retaguarda' : 'Convés'})</span>
                <strong class="crew-bounty-val">${esc(bountyLabel)}</strong>
              </div>
              <div class="crew-backline-info-row">
                <span class="backline-cap-badge is-${esc(backCap.kind)}">${esc(backCap.label)}</span>
                <span class="muted-note">${esc(backCap.detail)}</span>
              </div>
              <div class="hp-bar-track">
                <div class="hp-bar-fill ${getHpClass(hpRatio)}" style="width:${Math.round(hpRatio * 100)}%"></div>
              </div>
              <div class="crew-hp-xp-row">
                <span>HP ${member.hp}/${maxHp}${member.hp <= 0 ? ' (DESNORTEADO)' : ''}</span>
                <span>XP ${member.xp}/${nextXp} (${xpPct}%)</span>
              </div>
            </div>
          </div>
          <button type="button" class="modal-close-x" data-close-detail="1" aria-label="Fechar perfil">&times;</button>
        </div>

        <div class="crew-stats-grid">
          <div class="mini-stat"><span>ATQ</span><strong>${stats.atk}</strong></div>
          <div class="mini-stat"><span>DEF</span><strong>${stats.def}</strong></div>
          <div class="mini-stat"><span>VEL</span><strong>${stats.spd}</strong></div>
          <div class="mini-stat"><span>VON</span><strong>${stats.wil}</strong></div>
          <div class="mini-stat"><span>CRIT</span><strong>${Math.round(stats.critChance * 100)}%</strong></div>
          <div class="mini-stat"><span>ESQ</span><strong>${Math.round(stats.evasion * 100)}%</strong></div>
        </div>
        ${(member.haki?.armament || member.haki?.observation || member.haki?.conqueror) ? `
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px;">
            ${member.haki?.armament ? `<span class="tag-pill" style="background:rgba(59,130,246,0.2);border-color:#60a5fa;">🛡 Armamento</span>` : ''}
            ${member.haki?.observation ? `<span class="tag-pill" style="background:rgba(16,185,129,0.2);border-color:#34d399;">👁 Observação</span>` : ''}
            ${member.haki?.conqueror ? `<span class="tag-pill" style="background:rgba(168,85,247,0.28);border-color:#c084fc;color:#f5d0fe;">👑 Haki do Rei</span>` : ''}
          </div>
        ` : ''}

        ${isCustomHero ? `
          <section class="hero-stat-alloc-panel">
            <div class="hero-stat-alloc-head">
              <strong>⭐ Pontos de Atributo: <span class="hero-stat-pts-val">${pendingStatPts}</span></strong>
              ${totalAllocatedPts > 0 ? `<button type="button" class="btn btn-xs btn-secondary" data-reset-stats="1">Redefinir (${totalAllocatedPts})</button>` : '<span class="muted-note">+3 pontos por nível</span>'}
            </div>
            <div class="hero-stat-alloc-grid">
              ${statAllocRows.map((row) => {
                const curAlloc = Math.max(0, Math.floor(allocatedStats[row.key] || 0));
                return `
                  <div class="hero-stat-alloc-row">
                    <span class="hero-stat-alloc-label"><strong>${row.label}</strong> <small>${row.gain}</small></span>
                    <span class="hero-stat-alloc-count">${curAlloc > 0 ? `+${curAlloc} pt` : '0'}</span>
                    <div class="hero-stat-alloc-btns">
                      <button type="button" class="btn btn-xs btn-gold" data-alloc-stat="${row.key}" data-alloc-amt="1" ${pendingStatPts < 1 ? 'disabled' : ''}>+1</button>
                      <button type="button" class="btn btn-xs btn-secondary" data-alloc-stat="${row.key}" data-alloc-amt="5" ${pendingStatPts < 5 ? 'disabled' : ''}>+5</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}

        <div class="crew-moves-list">
          ${skillList.map((sk, idx) => {
            const mv = sk.currentMove;
            const targetLabel = mv.target === 'all'
              ? ', Área'
              : mv.target === 'two'
                ? ', 2 alvos'
                : mv.target === 'two_allies'
                  ? ', 2 aliados'
                  : '';
            const reachLabel = mv.ranged ? ', Alcance' : '';
            const statusNamesPt = {
              burn: 'Queimadura',
              bleed: 'Sangramento',
              poison: 'Veneno',
              stun: 'Atordoamento',
              sleep: 'Sono',
              slow: 'Lentidão',
              chill: 'Frio'
            };
            const statusLabel = mv.statusEffect ? ` · Efeito: ${esc(statusNamesPt[mv.statusEffect] || mv.statusEffect)}` : '';
            const fallbackPow = sk.skillSlot === 'classSpecial' || sk.skillSlot === 'fruitSpecial' ? 1.5 : sk.skillSlot === 'fruitBasic' ? 0.72 : 1.0;
            return `
              <div class="crew-move-box ${skillBoxClass(sk.skillSlot)}">
                <div class="crew-special-head">
                  <span>${idx + 1}. ${esc(sk.icon)} ${esc(sk.badge)} · Nv.${sk.level}/${sk.maxLevel} (${esc(getDmgKindLabel(mv.dmgKind))}${targetLabel}${reachLabel})</span>
                  <span>${formatMovePower(mv, stats.atk, fallbackPow)}</span>
                </div>
                <div class="crew-special-name">${esc(mv.name)}${statusLabel}</div>
              </div>
            `;
          }).join('')}
        </div>

        ${(hasArm || hasObs) ? `
          <div class="crew-haki-details">
            ${hasArm ? `<div class="haki-detail-line"><span class="haki-badge is-armament">Armamento</span><span>+14% ATQ, +10% DEF e perfura esquiva Logia.</span></div>` : ''}
            ${hasObs ? `<div class="haki-detail-line"><span class="haki-badge is-observation">Observação</span><span>+14% Esquiva, +10% Crítico e +12% Velocidade.</span></div>` : ''}
          </div>
        ` : ''}

        <div class="pirate-gear-slots-grid">
          <div class="pirate-gear-slot-card ${weapon ? 'is-filled' : ''} ${weaponCompat === 'incompatible' ? 'is-incomp' : ''}">
            <div class="pirate-gear-slot-head">
              <span>Arma</span>
              ${weaponCompat === 'affinity' ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
              ${weaponCompat === 'incompatible' ? `<span class="compat-badge is-incompatible">INCOMP (-15% ATQ)</span>` : ''}
            </div>
            <div class="pirate-gear-slot-body">
              ${weapon ? itemIconHtml('equipment', weapon.id, 32) : iconSvg('sword', 24)}
              <div class="pirate-gear-slot-meta">
                <strong>${weapon ? esc(weapon.name) : 'Slot Vazio'}</strong>
                <span>${weapon ? esc(weapon.shortEffect) : 'Equipe pela Bolsa'}</span>
              </div>
              ${weapon ? `<button type="button" class="btn btn-xs btn-secondary" data-detail-unequip-uid="${esc(member.uid)}" data-detail-unequip-slot="weapon">Guardar</button>` : ''}
            </div>
          </div>

          <div class="pirate-gear-slot-card ${armor ? 'is-filled' : ''}">
            <div class="pirate-gear-slot-head">
              <span>Vestimenta</span>
              ${armorCompat === 'affinity' ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
            </div>
            <div class="pirate-gear-slot-body">
              ${armor ? itemIconHtml('equipment', armor.id, 32) : iconSvg('shield', 24)}
              <div class="pirate-gear-slot-meta">
                <strong>${armor ? esc(armor.name) : 'Slot Vazio'}</strong>
                <span>${armor ? esc(armor.shortEffect) : 'Equipe pela Bolsa'}</span>
              </div>
              ${armor ? `<button type="button" class="btn btn-xs btn-secondary" data-detail-unequip-uid="${esc(member.uid)}" data-detail-unequip-slot="armor">Guardar</button>` : ''}
            </div>
          </div>

          <div class="pirate-gear-slot-card is-fruit ${fruit ? 'is-filled' : ''}">
            <div class="pirate-gear-slot-head">
              <span>Akuma no Mi</span>
              ${fruit ? `<span class="rarity-pill rarity-${esc(fruit.rarity.toLowerCase())}">${esc(fruit.category)}</span>` : ''}
            </div>
            <div class="pirate-gear-slot-body">
              ${fruit ? itemIconHtml('fruit', fruit.id, 32) : iconSvg('fruit', 24)}
              <div class="pirate-gear-slot-meta">
                <strong>${fruit ? esc(fruit.name) : 'Sem Fruta'}</strong>
                <span>${fruit ? esc(fruit.shortEffect) : 'Consuma pela Bolsa'}</span>
              </div>
            </div>
          </div>
        </div>

        ${zone === 'bench' && unlockedStations.length > 0 ? `
          <div class="detail-station-picker">
            <span class="detail-station-label">Estação no Navio:</span>
            <div class="detail-station-pills">
              ${unlockedStations.map((stId) => {
                const st = SHIP_STATIONS[stId];
                if (!st) return '';
                const isCurr = currentStationId === stId;
                return `<button type="button" class="btn btn-xs ${isCurr ? 'btn-gold' : 'btn-secondary'}" data-detail-station-uid="${esc(member.uid)}" data-detail-station-id="${esc(stId)}">${esc(st.name)}</button>`;
              }).join('')}
              <button type="button" class="btn btn-xs ${!currentStationId ? 'btn-gold' : 'btn-secondary'}" data-detail-station-uid="${esc(member.uid)}" data-detail-station-id="neutral">Convés Neutro</button>
            </div>
          </div>
        ` : ''}

        ${tpl?.boardPassive ? `
          <div class="crew-passive-note">
            <strong>No Navio:</strong> ${esc(tpl.boardPassive)}
          </div>
        ` : ''}

        ${run.mode === 'chronicle' && member.charId === 'custom_hero' ? `
          <div class="crew-wardrobe-cta">
            <button type="button" class="btn btn-xs btn-gold" data-open-hero-wardrobe="1">
              🧵 Abrir Guarda-Roupa & Estilo
            </button>
          </div>
        ` : ''}

        <div class="crew-card-actions">
          ${canSwapTarget
            ? `<button type="button" class="btn btn-xs btn-gold" data-detail-swap-with="${esc(member.uid)}">Trocar com Selecionado</button>`
            : `<button type="button" class="btn btn-xs ${isSwapSelected ? 'btn-gold' : 'btn-secondary'}" data-detail-select-swap="${esc(member.uid)}">
                ${isSwapSelected ? 'Cancelar Troca' : 'Trocar Posição'}
              </button>`
          }
          ${zone !== 'front' && (zone === 'back' || run.crew.length < MAX_ACTIVE_CREW)
            ? `<button type="button" class="btn btn-xs btn-gold" data-detail-move-pos="front" data-detail-move-uid="${esc(member.uid)}">Mover para Frente</button>`
            : ''
          }
          ${zone !== 'back' && ((zone === 'front' && run.crew.length > FRONT_LINE_SIZE) || (zone === 'bench' && run.crew.length >= FRONT_LINE_SIZE && run.crew.length < MAX_ACTIVE_CREW))
            ? `<button type="button" class="btn btn-xs btn-secondary" data-detail-move-pos="back" data-detail-move-uid="${esc(member.uid)}">Mover para Retaguarda</button>`
            : ''
          }
          ${zone !== 'bench'
            ? (run.crew.length > 1
                ? `<button type="button" class="btn btn-xs btn-secondary" data-detail-to-bench="${esc(member.uid)}">Enviar ao Convés</button>`
                : `<span class="crew-lock-note">Titular obrigatório</span>`)
            : (run.crew.length >= MAX_ACTIVE_CREW
                ? `<span class="crew-lock-note">Bando titular cheio (${MAX_ACTIVE_CREW}/${MAX_ACTIVE_CREW})</span>`
                : '')
          }
        </div>
      </article>
    </div>
  `;

  const closeModal = () => {
    playClick();
    state.selectedCrewUid = null;
    actions.onRefresh();
  };

  container.querySelector('.detail-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  container.querySelectorAll('[data-close-detail]').forEach((el) => {
    if (el.classList.contains('detail-modal-backdrop')) return;
    el.addEventListener('click', closeModal);
  });

  container.querySelectorAll('[data-detail-unequip-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.detailUnequipUid;
      const slot = btn.dataset.detailUnequipSlot || null;
      const res = equipItemToMember(run, uid, null, slot);
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast('Equipamento guardado na bolsa.', 'info');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-detail-station-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.detailStationUid;
      const stId = btn.dataset.detailStationId === 'neutral' ? null : btn.dataset.detailStationId;
      const res = assignBenchToStation(run, uid, stId);
      if (res.ok) {
        playClick();
        actions.onSave();
        const label = stId ? (SHIP_STATIONS[stId]?.name || stId) : 'Convés Neutro';
        showToast(`Alocado em ${label}!`, 'info');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelector('[data-detail-select-swap]')?.addEventListener('click', (e) => {
    playClick();
    const uid = e.currentTarget.dataset.detailSelectSwap;
    state.swapSourceUid = state.swapSourceUid === uid ? null : uid;
    state.selectedCrewUid = null;
    actions.onRefresh();
  });

  container.querySelector('[data-detail-swap-with]')?.addEventListener('click', (e) => {
    const targetUid = e.currentTarget.dataset.detailSwapWith;
    const res = swapCrewMember(run, state.swapSourceUid, targetUid);
    state.swapSourceUid = null;
    if (res.ok) {
      playClick();
      actions.onSave();
      showToast('Formação do bando atualizada!', 'success');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });

  container.querySelector('[data-detail-to-bench]')?.addEventListener('click', (e) => {
    const res = moveToBench(run, e.currentTarget.dataset.detailToBench);
    state.swapSourceUid = null;
    if (res.ok) {
      playClick();
      actions.onSave();
      showToast('Enviado para o Convés!', 'info');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });

  container.querySelectorAll('[data-detail-move-pos]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const targetPos = e.currentTarget.dataset.detailMovePos;
      const moveUid = e.currentTarget.dataset.detailMoveUid;
      const res = moveCrewToPosition(run, moveUid, targetPos);
      state.swapSourceUid = null;
      if (res.ok) {
        playClick();
        actions.onSave();
        const label = res.zone === 'front' ? 'Linha de Frente' : 'Retaguarda';
        showToast(`Movido para ${label}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelector('[data-detail-to-active]')?.addEventListener('click', (e) => {
    const res = moveToActive(run, e.currentTarget.dataset.detailToActive);
    state.swapSourceUid = null;
    if (res.ok) {
      playClick();
      actions.onSave();
      showToast('Movido para a Linha de Frente!', 'success');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });
  container.querySelector('[data-open-hero-wardrobe]')?.addEventListener('click', () => {
    playClick();
    state.selectedCrewUid = null;
    if (actions.onOpenWardrobe) {
      actions.onOpenWardrobe();
    } else {
      state.activeModal = 'wardrobe';
      actions.onRefresh();
    }
  });

  container.querySelectorAll('[data-alloc-stat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const statKey = btn.dataset.allocStat;
      const amt = Math.max(1, Number(btn.dataset.allocAmt || 1));
      const res = allocateHeroStatPoint(run, statKey, amt);
      if (res.ok) {
        playClick();
        actions.onSave();
        const labelMap = { hp: 'HP', atk: 'ATQ', def: 'DEF', spd: 'VEL', wil: 'VON' };
        showToast(`+${res.spent} pt em ${labelMap[statKey] || statKey.toUpperCase()}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelector('[data-reset-stats]')?.addEventListener('click', () => {
    const res = resetHeroStatPoints(run);
    if (res.ok) {
      playClick();
      actions.onSave();
      showToast(`${res.refunded} pontos devolvidos para redistribuir!`, 'info');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });
}

export function renderWardrobeModal(container, run, state, actions) {
  if (!container || !run || run.mode !== 'chronicle' || !run.protagonist) return;
  const app = run.protagonist.appearance || {};
  const owned = new Set(run.wardrobe?.ownedIds || []);
  const sheetsReady = areCustomizerSheetsLoaded();

  const WD_TABS = [
    { id: 'hat', label: 'Chapéu' },
    { id: 'top', label: 'Camisa' },
    { id: 'bottom', label: 'Calça' },
    { id: 'coat', label: 'Casaco' },
    { id: 'accessory', label: 'Acessório' },
    { id: 'weapon', label: 'Arma' },
    { id: 'hair', label: 'Cabelo' },
    { id: 'beard', label: 'Barba' },
    { id: 'colors', label: 'Cores' }
  ];
  const activeTab = WD_TABS.some((t) => t.id === state.wardrobeTab) ? state.wardrobeTab : 'hat';
  state.wardrobeTab = activeTab;

  const ownedOr = (list) => list.filter((it) => it.col === -1 || it.starter || owned.has(it.id));
  const preview = composeAvatarSync(app, { name: run.protagonist.name, type: run.protagonist.type });
  const totalWardrobeStats = computeProtagonistWardrobeStats(app, 0);
  const totalWardrobeText = formatGearStatsSummary(totalWardrobeStats);

  const swatchRow = (label, palettes, selId, attr) => `
    <div class="creator-field">
      <div class="creator-field-label">${esc(label)}</div>
      <div class="creator-swatches is-mini">
        ${palettes.map((p) => `<button type="button" class="creator-swatch is-mini ${p.id === selId ? 'is-active' : ''}" style="background:rgb(${p.ramp[1].join(',')})" title="${esc(p.label)}" aria-label="${esc(label)} ${esc(p.label)}" data-wd-${attr}="${esc(p.id)}"></button>`).join('')}
      </div>
    </div>
  `;

  const tileGrid = (label, kind, items, selId, attr, emptyLabel = 'Nenhum') => `
    <div class="creator-field">
      ${label ? `<div class="creator-field-label">${esc(label)}</div>` : ''}
      <div class="creator-visual-grid cols-4 wardrobe-visual-grid">
        ${items.map((it) => {
          const isNone = it.col === -1;
          const thumbUrl = sheetsReady && !isNone ? composePartThumbSync(kind, it.id, app) : null;
          const isActive = it.id === selId;
          return `
            <button type="button" class="creator-visual-tile ${isActive ? 'is-active' : ''} ${isNone ? 'is-none' : ''}" data-wd-${attr}="${esc(it.id)}" title="${esc(it.gearStatsText ? `${it.label} (${it.gearStatsText})` : it.label)}">
              <div class="creator-tile-thumb">
                ${isNone
                  ? `<span class="creator-tile-none">${esc(emptyLabel)}</span>`
                  : thumbUrl
                    ? `<img class="creator-tile-img pixel-art" src="${esc(thumbUrl)}" alt="${esc(it.label)}" />`
                    : '<span class="creator-tile-placeholder">···</span>'}
              </div>
              <span class="creator-tile-label">${esc(it.label)}</span>
              ${it.gearStatsText ? `<span class="gear-stats-pill">${esc(it.gearStatsText)}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  let bodyHtml = '';
  if (activeTab === 'hat') {
    bodyHtml = tileGrid('Chapéus / Elmos', 'hat', ownedOr(HATS_CATALOG), app.hatId, 'hat', 'Nenhum');
  } else if (activeTab === 'top') {
    bodyHtml = `
      ${tileGrid('Camisas / Uniformes', 'top', ownedOr(TOPS_CATALOG), app.topId, 'top', 'Sem')}
      ${swatchRow('Cor da Camisa', CLOTH_PALETTES, app.primaryColorId, 'primary')}
      ${swatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'secondary')}
    `;
  } else if (activeTab === 'bottom') {
    bodyHtml = `
      ${tileGrid('Calças & Calçados', 'bottom', ownedOr(BOTTOMS_CATALOG), app.bottomId, 'bottom')}
      ${swatchRow('Cor da Calça', CLOTH_PALETTES, app.bottomColorId || 'azul', 'bottomcolor')}
      ${swatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'secondary')}
    `;
  } else if (activeTab === 'coat') {
    bodyHtml = `
      ${tileGrid('Casacos / Capas', 'coat', ownedOr(COATS_CATALOG), app.coatId, 'coat', 'Nenhum')}
      ${swatchRow('Cor Principal', CLOTH_PALETTES, app.primaryColorId, 'primary')}
      ${swatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'secondary')}
    `;
  } else if (activeTab === 'accessory') {
    bodyHtml = `
      ${tileGrid('Acessórios & Cicatrizes', 'accessory', ownedOr(ACCESSORIES_CATALOG), app.accessoryId, 'accessory', 'Nenhum')}
      ${swatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'secondary')}
    `;
  } else if (activeTab === 'weapon') {
    const classWeapons = WEAPONS_CATALOG.filter((w) => w.classId === run.protagonist.classId && (w.starter || owned.has(w.id)));
    bodyHtml = tileGrid('Armas Visuais', 'weapon', classWeapons, app.weaponId, 'weapon');
  } else if (activeTab === 'hair') {
    bodyHtml = `
      ${tileGrid('Cabelos', 'hair', HAIRS_CATALOG, app.hairId, 'hair', 'Careca')}
      ${swatchRow('Cor do Cabelo', HAIR_PALETTES, app.hairColorId, 'haircolor')}
    `;
  } else if (activeTab === 'beard') {
    bodyHtml = `
      ${tileGrid('Barba & Bigode', 'beard', BEARDS_CATALOG, app.beardId, 'beard', 'Limpo')}
      <label class="creator-checkbox">
        <input type="checkbox" data-wd-beardmatch ${app.beardMatchHair !== false ? 'checked' : ''} />
        <span>Mesma cor do cabelo</span>
      </label>
      ${app.beardMatchHair === false ? swatchRow('Cor da Barba', HAIR_PALETTES, app.beardColorId, 'beardcolor') : ''}
    `;
  } else {
    bodyHtml = `
      ${tileGrid('Expressão & Olhos', 'eye', EYES_CATALOG, app.eyeId, 'eye')}
      ${swatchRow('Tom de Pele', SKIN_PALETTES, app.skinColorId, 'skin')}
      ${swatchRow('Cor dos Olhos', EYE_PALETTES, app.eyeColorId, 'eyecolor')}
      ${swatchRow('Cor do Cabelo', HAIR_PALETTES, app.hairColorId, 'haircolor')}
      ${swatchRow('Cor da Camisa', CLOTH_PALETTES, app.primaryColorId, 'primary')}
      ${swatchRow('Cor da Calça', CLOTH_PALETTES, app.bottomColorId || 'azul', 'bottomcolor')}
      ${swatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'secondary')}
    `;
  }

  container.innerHTML = `
    <div class="wardrobe-layout">
      <aside class="wardrobe-preview-head pixel-panel">
        <div class="wardrobe-preview-images">
          <div class="tailor-preview-stage is-wardrobe">
            <img class="tailor-preview-sprite pixel-art" data-wd-preview src="${esc(preview.full)}" alt="${esc(run.protagonist.name)}" />
          </div>
          <div class="wardrobe-face-box" title="Rosto">
            <img class="pixel-art" data-wd-face src="${esc(preview.faceCloseUp || preview.thumb)}" alt="Rosto" />
            <span>Rosto</span>
          </div>
        </div>
        <div class="tailor-preview-caption">
          <strong>${esc(run.protagonist.name)}</strong>
          <span>Troque peças e cores instantaneamente</span>
          ${totalWardrobeText ? `<div class="gear-stats-total">Bônus Equipado: <strong>${esc(totalWardrobeText)}</strong></div>` : ''}
        </div>
      </aside>
      <div class="wardrobe-options">
        <div class="wardrobe-cat-bar" role="tablist" aria-label="Categorias do guarda-roupa">
          ${WD_TABS.map((t) => `
            <button type="button" role="tab" aria-selected="${activeTab === t.id ? 'true' : 'false'}" class="wardrobe-cat-pill ${activeTab === t.id ? 'is-active' : ''}" data-wd-tab="${t.id}">${esc(t.label)}</button>
          `).join('')}
        </div>
        <div class="wardrobe-pane-body">${bodyHtml}</div>
      </div>
    </div>
  `;

  if (!sheetsReady) {
    preloadCustomizerSheets().then((ok) => {
      if (!ok || !container.isConnected || !areCustomizerSheetsLoaded()) return;
      actions.onRefresh();
    });
  }

  container.querySelectorAll('[data-wd-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.wardrobeTab = btn.dataset.wdTab;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-wd-beardmatch]')?.addEventListener('change', async (e) => {
    playClick();
    const beardMatchHair = Boolean(e.target.checked);
    const nextApp = { ...(run.protagonist.appearance || {}), beardMatchHair };
    const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
    updateProtagonistAppearance(run, { beardMatchHair }, composed);
    actions.onSave();
    actions.onRefresh();
  });

  const binds = [
    ['hat', 'hatId'],
    ['accessory', 'accessoryId'],
    ['top', 'topId'],
    ['bottom', 'bottomId'],
    ['coat', 'coatId'],
    ['weapon', 'weaponId'],
    ['hair', 'hairId'],
    ['beard', 'beardId'],
    ['eye', 'eyeId'],
    ['skin', 'skinColorId'],
    ['beardcolor', 'beardColorId'],
    ['primary', 'primaryColorId'],
    ['bottomcolor', 'bottomColorId'],
    ['secondary', 'secondaryColorId'],
    ['haircolor', 'hairColorId'],
    ['eyecolor', 'eyeColorId']
  ];
  for (const [attr, key] of binds) {
    container.querySelectorAll(`[data-wd-${attr}]`).forEach((btn) => {
      btn.addEventListener('click', async () => {
        playClick();
        const val = btn.dataset[`wd${attr.charAt(0).toUpperCase()}${attr.slice(1)}`];
        const nextApp = { ...(run.protagonist.appearance || {}), [key]: val };
        const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
        updateProtagonistAppearance(run, { [key]: val }, composed);
        actions.onSave();
        actions.onRefresh();
      });
    });
  }
}

export function renderBagDetailModal(container, run, state, actions) {
  if (!container) return;
  let sel = state.selectedBagSlot || null;
  const bagEquips = run.bag?.equips || [];
  const bagFruits = run.bag?.fruits || [];
  if (sel) {
    if (sel.kind === 'consumable' && !(run.bag?.consumables?.[sel.id] > 0)) sel = null;
    else if (sel.kind === 'equipment' && bagEquips[sel.index] !== sel.id) sel = null;
    else if (sel.kind === 'fruit' && bagFruits[sel.index] !== sel.id) sel = null;
    state.selectedBagSlot = sel;
  }
  if (!sel) {
    container.innerHTML = '';
    return;
  }

  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const resolveTargetMember = (filterFn = null, strict = true) => {
    const validList = filterFn ? allMembers.filter(filterFn) : allMembers;
    let chosen = allMembers.find((m) => m.uid === state.bagTargetUid) || null;
    if (!chosen || (strict && filterFn && !filterFn(chosen))) {
      chosen = validList[0] || allMembers[0] || null;
      state.bagTargetUid = chosen ? chosen.uid : null;
    }
    return chosen;
  };

  const renderPirateTargetGrid = (selectedUid, badgeFn = null, disabledFn = null) => `
    <div class="bag-target-grid">
      ${allMembers.map((m) => {
        const tpl = CREW_POOL[m.charId];
        const isPicked = selectedUid === m.uid;
        const isDisabled = disabledFn ? disabledFn(m) : false;
        const badgeHtml = badgeFn ? badgeFn(m) : '';
        return `
          <button
            type="button"
            class="bag-target-tile ${isPicked ? 'is-selected' : ''} ${isDisabled ? 'is-disabled' : ''}"
            data-bag-pick-uid="${esc(m.uid)}"
            title="${esc(tpl?.name || m.charId)}"
          >
            ${badgeHtml}
            <img class="bag-target-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
            <span class="bag-target-name">${esc(tpl?.shortName || m.charId)}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;

  let bodyHtml = '';
  let modalTitle = 'Usar Item';

  if (sel.kind === 'consumable') {
    const item = CONSUMABLES[sel.id];
    const qty = run.bag?.consumables?.[sel.id] || 0;
    const isParty = item.effect?.target === 'party';
    const isRevive = Boolean(item.effect?.revive);
    const isUpgradeMove = Boolean(item.effect?.upgradeMove);
    const learnHakiKind = item.effect?.learnHaki || null;
    modalTitle = `${item.name} (x${qty})`;

    let filterFn = null;
    if (!isParty && item.usableOutOfBattle) {
      if (isUpgradeMove) filterFn = (m) => getMemberUpgradeableSkills(m).some((s) => s.canUpgrade);
      else if (learnHakiKind) filterFn = (m) => !m.haki?.[learnHakiKind];
      else if (isRevive) filterFn = (m) => m.hp <= 0;
      else filterFn = (m) => m.hp > 0;
    }

    const targetMember = (!isParty && item.usableOutOfBattle)
      ? resolveTargetMember(filterFn, true)
      : null;
    const targetTpl = targetMember ? CREW_POOL[targetMember.charId] : null;
    const targetStats = targetMember ? computeCharacterStats(targetMember, run.crew, run.bench) : null;
    const synergies = computeCrewSynergies(run.crew, run.bench);
    const healMult = synergies.doctor ? (synergies.summary?.healMult || 1.15) : 1;

    let previewText = '';
    let canUse = false;
    let actionLabel = 'Usar';

    if (targetMember && targetStats) {
      if (isUpgradeMove) {
        const upSkills = getMemberUpgradeableSkills(targetMember).filter((s) => s.canUpgrade);
        const pickedSlot = upSkills.some((s) => s.skillSlot === state.bagSkillSlot)
          ? state.bagSkillSlot
          : (upSkills[0]?.skillSlot || 'classSpecial');
        state.bagSkillSlot = pickedSlot;
        const up = upSkills.find((s) => s.skillSlot === pickedSlot) || upSkills[0] || getNextMoveUpgrade(targetMember);
        if (!up) {
          previewText = `${targetTpl?.shortName || targetMember.charId} já atingiu o estágio máximo de todas as técnicas.`;
          canUse = false;
          actionLabel = 'Técnicas no máximo';
        } else {
          const curPwr = getMovePowerValue(up.currentMove, 1.5);
          const nextPwr = getMovePowerValue(up.nextMove, 1.5);
          previewText = `${targetTpl?.shortName || targetMember.charId} evolui [${up.slotLabel || up.label}]: ${up.currentMove.name} (Poder ${curPwr}) -> ${up.nextMove.name} (Poder ${nextPwr})${up.nextMove.target === 'all' ? ' [Em Área]' : ''}.`;
          canUse = true;
          actionLabel = `Evoluir ${up.slotLabel || 'Técnica'} de ${targetTpl?.shortName || targetMember.charId}`;
        }
      } else if (learnHakiKind) {
        const already = Boolean(targetMember.haki?.[learnHakiKind]);
        const hakiName = learnHakiKind === 'armament' ? 'Haki do Armamento' : 'Haki da Observação';
        const hakiDesc = learnHakiKind === 'armament' ? '+14% ATQ, +10% DEF e perfura Logia' : '+14% Esquiva, +10% Crítico e +12% Velocidade';
        if (already) {
          previewText = `${targetTpl?.shortName || targetMember.charId} já domina ${hakiName}.`;
          canUse = false;
          actionLabel = 'Haki já dominado';
        } else {
          previewText = `${targetTpl?.shortName || targetMember.charId} desperta ${hakiName}: ${hakiDesc}.`;
          canUse = true;
          actionLabel = `Ensinar ${hakiName}`;
        }
      } else if (isRevive) {
        if (targetMember.hp > 0) {
          previewText = `${targetTpl?.shortName || targetMember.charId} não está desnorteado.`;
          canUse = false;
          actionLabel = 'Alvo já está de pé';
        } else {
          const revHp = Math.min(targetStats.maxHp, Math.max(1, Math.round(targetStats.maxHp * (item.effect.healPct || 0.65) * healMult)));
          previewText = `Reanima ${targetTpl?.shortName || targetMember.charId} com ${revHp}/${targetStats.maxHp} HP!`;
          canUse = true;
          actionLabel = `Reanimar ${targetTpl?.shortName || targetMember.charId}`;
        }
      } else if (targetMember.hp <= 0) {
        previewText = `${targetTpl?.shortName || targetMember.charId} está desnorteado. Itens comuns de cura não reanimam aliados caídos (use a Taverna ou Elixir de Reanimação).`;
        canUse = false;
        actionLabel = 'Não revive aliados caídos';
      } else if (targetMember.hp >= targetStats.maxHp) {
        previewText = `${targetTpl?.shortName || targetMember.charId} já está com HP cheio.`;
        canUse = false;
        actionLabel = 'HP já está cheio';
      } else {
        const estHeal = Math.min(targetStats.maxHp - targetMember.hp, Math.max(1, Math.round(targetStats.maxHp * (item.effect?.healPct || 0.45) * healMult)));
        previewText = `Recupera +${estHeal} HP (${targetMember.hp} -> ${targetMember.hp + estHeal}/${targetStats.maxHp}).`;
        canUse = true;
        actionLabel = `Usar em ${targetTpl?.shortName || targetMember.charId}`;
      }
    }

    const skillPickerHtml = (isUpgradeMove && targetMember)
      ? (() => {
          const upSkills = getMemberUpgradeableSkills(targetMember).filter((s) => s.canUpgrade);
          if (upSkills.length === 0) return '';
          return `
            <div class="bag-skill-slot-picker">
              <div class="bag-target-label">Qual habilidade evoluir?</div>
              <div class="bag-skill-slot-grid">
                ${upSkills.map((sk) => `
                  <button
                    type="button"
                    class="btn btn-xs ${state.bagSkillSlot === sk.skillSlot ? 'btn-gold' : 'btn-secondary'}"
                    data-bag-skill-slot="${esc(sk.skillSlot)}"
                  >${esc(sk.icon)} ${esc(sk.badge)} (Nv.${sk.level}→${sk.level + 1})</button>
                `).join('')}
              </div>
            </div>
          `;
        })()
      : '';

    bodyHtml = `
      <div class="bag-inspect-head">
        ${itemIconHtml('consumable', sel.id, 34)}
        <div class="bag-inspect-meta">
          <strong>${esc(item.name)} (x${qty})</strong>
          <p>${esc(item.shortEffect)}</p>
        </div>
      </div>
      ${item.autoBattle
        ? `<div class="bag-buff-preview"><strong>Auto em Combate:</strong> ativa automaticamente na batalha.</div>`
        : !item.usableOutOfBattle
          ? `<p class="bag-buff-muted">Uso exclusivo em combate.</p>`
          : isParty
            ? `
              <div class="bag-buff-preview">Cura todos os aliados conscientes.</div>
              <button type="button" class="btn btn-sm btn-gold btn-block" data-bag-party-use="${esc(sel.id)}">Usar em Todo Bando</button>
            `
            : `
              <div class="bag-target-label">${
                isUpgradeMove
                  ? 'Escolha quem vai evoluir a técnica:'
                  : learnHakiKind
                    ? 'Escolha quem vai despertar este Haki:'
                    : isRevive
                      ? 'Escolha quem vai reanimar:'
                      : 'Escolha quem vai receber:'
              }</div>
              ${renderPirateTargetGrid(
                targetMember?.uid,
                (m) => {
                  if (isUpgradeMove) {
                    const anyUp = getMemberUpgradeableSkills(m).some((s) => s.canUpgrade);
                    return anyUp
                      ? `<span class="bag-target-pill is-aff">UP</span>`
                      : `<span class="bag-target-pill is-lock">MÁX</span>`;
                  }
                  if (learnHakiKind) {
                    return m.haki?.[learnHakiKind]
                      ? `<span class="bag-target-pill is-lock">OK</span>`
                      : `<span class="bag-target-pill is-aff">LIVRE</span>`;
                  }
                  const st = computeCharacterStats(m, run.crew, run.bench);
                  if (m.hp <= 0) return `<span class="bag-target-pill is-lock">CAÍDO</span>`;
                  return `<span class="bag-target-pill">${m.hp}/${st.maxHp}</span>`;
                },
                (m) => {
                  if (isUpgradeMove) return !getMemberUpgradeableSkills(m).some((s) => s.canUpgrade);
                  if (learnHakiKind) return Boolean(m.haki?.[learnHakiKind]);
                  return isRevive ? m.hp > 0 : m.hp <= 0;
                }
              )}
              ${skillPickerHtml}
              ${targetMember ? `
                <div class="bag-buff-preview">${esc(previewText)}</div>
                <button type="button" class="btn btn-sm btn-gold btn-block" data-bag-target-item="${esc(sel.id)}" data-bag-target-uid="${esc(targetMember.uid)}" ${canUse ? '' : 'disabled'}>
                  ${esc(actionLabel)}
                </button>
              ` : ''}
            `
      }
    `;
  } else if (sel.kind === 'equipment') {
    const eq = EQUIPMENTS[sel.id];
    const eqCat = getEquipCategory(eq);
    const eqCatLabel = eqCat === 'weapon' ? 'Arma' : 'Vestimenta';
    modalTitle = `${eq.name} (${eqCatLabel})`;
    const targetMember = resolveTargetMember((m) => getEquipCompatibility(m.charId, eq) === 'affinity', false);
    const targetTpl = targetMember ? CREW_POOL[targetMember.charId] : null;
    const compat = targetMember ? getEquipCompatibility(targetMember.charId, eq) : 'neutral';
    const prevId = targetMember ? (eqCat === 'weapon' ? targetMember.weaponId : targetMember.armorId) : null;
    const prevEq = prevId ? EQUIPMENTS[prevId] : null;

    bodyHtml = `
      <div class="bag-inspect-head">
        ${itemIconHtml('equipment', sel.id, 34)}
        <div class="bag-inspect-meta">
          <strong>${esc(eq.name)} (${esc(eqCatLabel)} · ${esc(eq.rarity)})</strong>
          <p>${esc(eq.shortEffect)}</p>
        </div>
      </div>
      <div class="bag-target-label">Escolha quem vai equipar (${esc(eqCatLabel)}):</div>
      ${renderPirateTargetGrid(targetMember?.uid, (m) => {
        const c = getEquipCompatibility(m.charId, eq);
        if (c === 'affinity') return `<span class="bag-target-pill is-aff">AFIN</span>`;
        if (c === 'incompatible') return `<span class="bag-target-pill is-incomp">INCOMP</span>`;
        return '';
      })}
      ${targetMember ? `
        <div class="bag-buff-preview">
          <div><strong>${esc(targetTpl?.shortName || targetMember.charId)}</strong> recebe: ${esc(eq.shortEffect)}</div>
          ${compat === 'incompatible'
            ? `<div class="bag-buff-blocked">Arma incompatível com ${esc(targetTpl?.role || 'classe')}! Penalidade: -15% ATQ e -12% VEL.</div>`
            : compat === 'affinity' && eq.classBonusText
              ? `<div class="bag-buff-aff">Bônus de Afinidade ativo: ${esc(eq.classBonusText)}</div>`
              : eq.classBonusText
                ? `<div class="bag-buff-muted">${esc(eq.classBonusText)}</div>`
                : ''}
          ${prevEq ? `<div class="bag-buff-muted">Substitui ${esc(prevEq.name)} no slot de ${esc(eqCatLabel)} (volta para a bolsa).</div>` : ''}
        </div>
        <button type="button" class="btn btn-sm btn-gold btn-block" data-bag-equip-idx="${sel.index}" data-bag-equip-uid="${esc(targetMember.uid)}">
          Equipar ${esc(eqCatLabel)} em ${esc(targetTpl?.shortName || targetMember.charId)}
        </button>
      ` : ''}
    `;
  } else if (sel.kind === 'fruit') {
    const fruit = FRUITS[sel.id];
    modalTitle = fruit.name;
    const targetMember = resolveTargetMember((m) => canEatFruit(m).ok);
    const targetTpl = targetMember ? CREW_POOL[targetMember.charId] : null;
    const check = targetMember ? canEatFruit(targetMember) : { ok: false, reason: '' };

    bodyHtml = `
      <div class="bag-inspect-head">
        ${itemIconHtml('fruit', sel.id, 36)}
        <div class="bag-inspect-meta">
          <strong>${esc(fruit.name)} (${esc(fruit.category)} | ${esc(fruit.ptName)})</strong>
          ${fruit.description ? `<p class="fruit-power-desc">${esc(fruit.description)}</p>` : ''}
          <p>${esc(fruit.shortEffect)}</p>
        </div>
      </div>
      <div class="bag-target-label">Escolha quem vai comer (irreversível):</div>
      ${renderPirateTargetGrid(
        targetMember?.uid,
        (m) => (!canEatFruit(m).ok ? `<span class="bag-target-pill is-lock">1 MAX</span>` : ''),
        (m) => !canEatFruit(m).ok
      )}
      ${targetMember ? `
        <div class="bag-buff-preview">
          ${check.ok
            ? `<div><strong>${esc(targetTpl?.shortName || targetMember.charId)}</strong> ganha: ${esc(fruit.shortEffect)}</div>
               <div class="bag-buff-aff">Especial da fruta: ${esc(fruit.specialMove.name)}</div>`
            : `<div class="bag-buff-blocked">${esc(check.reason)}</div>`
          }
        </div>
        <button type="button" class="btn btn-sm btn-gold btn-block" data-bag-fruit-idx="${sel.index}" data-bag-fruit-uid="${esc(targetMember.uid)}" ${check.ok ? '' : 'disabled'}>
          ${check.ok ? `Dar fruta para ${esc(targetTpl?.shortName || targetMember.charId)}` : 'Já possui Akuma no Mi'}
        </button>
      ` : ''}
    `;
  }

  container.innerHTML = `
    <div class="detail-modal-backdrop" data-close-detail="1">
      <article class="detail-modal-dialog pixel-panel" role="dialog" aria-modal="true" aria-label="${esc(modalTitle)}">
        <div class="detail-modal-head">
          <h3 class="detail-modal-title">${esc(modalTitle)}</h3>
          <button type="button" class="modal-close-x" data-close-detail="1" aria-label="Fechar">&times;</button>
        </div>
        <div class="detail-modal-content">
          ${bodyHtml}
        </div>
      </article>
    </div>
  `;

  const closeModal = () => {
    playClick();
    state.selectedBagSlot = null;
    state.bagTargetUid = null;
    state.bagSkillSlot = null;
    actions.onRefresh();
  };

  container.querySelector('.detail-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  container.querySelectorAll('[data-close-detail]').forEach((el) => {
    if (el.classList.contains('detail-modal-backdrop')) return;
    el.addEventListener('click', closeModal);
  });

  container.querySelectorAll('[data-bag-pick-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.bagTargetUid = btn.dataset.bagPickUid;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-bag-skill-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.bagSkillSlot = btn.dataset.bagSkillSlot;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-bag-party-use]')?.addEventListener('click', (e) => {
    const itemId = e.currentTarget.dataset.bagPartyUse;
    const item = CONSUMABLES[itemId];
    const res = useConsumableOutOfBattle(run, itemId, null);
    if (res.ok) {
      playHeal();
      actions.onSave();
      showToast(`${item?.name || 'Item'} utilizado em todo o bando!`, 'success');
      if (!(run.bag?.consumables?.[itemId] > 0)) state.selectedBagSlot = null;
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });

  container.querySelectorAll('[data-bag-target-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const itemId = btn.dataset.bagTargetItem;
      const uid = btn.dataset.bagTargetUid;
      const opts = CONSUMABLES[itemId]?.effect?.upgradeMove ? { skillSlot: state.bagSkillSlot || 'classSpecial' } : {};
      const res = useConsumableOutOfBattle(run, itemId, uid, opts);
      if (res.ok) {
        if (res.upgradedMove || res.learnedHaki) {
          playSpecial();
        } else {
          playHeal();
        }
        actions.onSave();
        const msg = res.upgradedMove
          ? `Técnica evoluída para ${res.upgradedMove.name}!`
          : res.learnedHaki
            ? `${res.learnedHaki === 'armament' ? 'Haki do Armamento' : 'Haki da Observação'} despertado!`
            : res.revived
              ? 'Tripulante reanimado!'
              : 'Tripulante recuperado!';
        showToast(msg, 'success');
        if (!(run.bag?.consumables?.[itemId] > 0)) state.selectedBagSlot = null;
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-bag-equip-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.bagEquipIdx);
      const uid = btn.dataset.bagEquipUid;
      const equipId = run.bag?.equips?.[idx];
      if (!equipId) return;
      const slotKind = getEquipCategory(EQUIPMENTS[equipId]);
      const res = equipItemToMember(run, uid, equipId, slotKind);
      state.selectedBagSlot = null;
      if (res.ok) {
        playClick();
        actions.onSave();
        showToast(`${EQUIPMENTS[equipId]?.name} equipado!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-bag-fruit-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.bagFruitIdx);
      const uid = btn.dataset.bagFruitUid;
      const fruitId = run.bag?.fruits?.[idx];
      if (!fruitId) return;
      const res = eatDevilFruit(run, uid, fruitId);
      state.selectedBagSlot = null;
      if (res.ok) {
        playSpecial();
        actions.onSave();
        showToast(`${CREW_POOL[res.member.charId]?.shortName} comeu a ${res.fruit.name}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });
}
