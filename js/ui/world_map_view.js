// Carta Nautica Interativa (Mapa Mundial Nao-Linear do Modo Cronica)
// Permite navegar entre 26 ilhas canonicas nos 3 mares (East Blue, Paraiso, Novo Mundo)
// e revisitar Taverna/Alfaiate nos portos conquistados.

import { ISLAND_LIST, ISLANDS } from '../data/islands.js';
import { ENEMY_POOL, CREW_POOL } from '../data/characters.js';
import {
  WORLD_SEA_LIST,
  WORLD_SEAS,
  WORLD_NODES,
  WORLD_NODE_LIST,
  getAvailableWorldIslandIds,
  getChronicleEffectiveIslandIndex,
  getIslandRevisitCount,
  getRevisitDifficultyProfile,
  getMarineSanitizedIsland,
  isSeaUnlocked
} from '../data/world_graph.js';
import { getMarineRankForRenown, getNextMarineRank } from '../data/factions.js';
import { MAX_ACTIVE_CREW, getShipCapacity, getTotalCrewCount } from '../core/state.js';
import { esc, formatBerries, formatBounty, getPortraitAttrs, iconSvg } from './helpers.js';
import { playClick } from '../audio/sfx.js';

export function renderWorldMapView(container, run, state, actions) {
  const world = run.world || { currentSea: 'east_blue', currentIslandId: 'shells_town', completedIslandIds: [], visitedIslandIds: ['shells_town'] };
  const activeSeaId = WORLD_SEAS[state.worldSeaId] ? state.worldSeaId : (world.currentSea || 'east_blue');
  const seaMeta = WORLD_SEAS[activeSeaId] || WORLD_SEAS.east_blue;
  const isMarine = run.faction === 'marine';

  const completedSet = new Set(world.completedIslandIds || []);
  const availableSet = new Set(getAvailableWorldIslandIds(world));

  const seaNodes = WORLD_NODE_LIST.filter((n) => n.sea === activeSeaId);
  const selectedIslandId = (state.selectedWorldIslandId && WORLD_NODES[state.selectedWorldIslandId]?.sea === activeSeaId)
    ? state.selectedWorldIslandId
    : (WORLD_NODES[world.currentIslandId]?.sea === activeSeaId ? world.currentIslandId : seaNodes[0]?.islandId);
  state.selectedWorldIslandId = selectedIslandId;

  const heroTpl = CREW_POOL.custom_hero || CREW_POOL[run.starterId];
  const heroMember = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  const pendingStatPts = Math.max(0, Math.floor(heroMember?.statPoints || 0));
  const marineRank = isMarine ? getMarineRankForRenown(run.marineRenown || 0) : null;
  const nextRank = isMarine ? getNextMarineRank(run.marineRenown || 0) : null;
  const totalCrew = getTotalCrewCount(run);
  const shipCap = getShipCapacity(run);
  const canFightImu = Boolean(run.eggheadCleared && !run.imuRecord);

  // Linhas SVG Log Pose entre ilhas vizinhas dentro do mar atual
  const drawnPairs = new Set();
  const edgeLines = [];
  for (const node of seaNodes) {
    for (const nid of node.neighbors || []) {
      const target = WORLD_NODES[nid];
      if (!target || target.sea !== activeSeaId) continue;
      const pairKey = [node.islandId, nid].sort().join('::');
      if (drawnPairs.has(pairKey)) continue;
      drawnPairs.add(pairKey);

      const bothDone = completedSet.has(node.islandId) && completedSet.has(nid);
      const anyOpen = (availableSet.has(node.islandId) && completedSet.has(nid)) ||
        (availableSet.has(nid) && completedSet.has(node.islandId)) ||
        (node.islandId === world.currentIslandId && availableSet.has(nid)) ||
        (nid === world.currentIslandId && availableSet.has(node.islandId));

      const cls = bothDone ? 'wmap-edge is-done' : anyOpen ? 'wmap-edge is-open' : 'wmap-edge';
      edgeLines.push(`<line class="${cls}" x1="${node.x}" y1="${node.y}" x2="${target.x}" y2="${target.y}" vector-effect="non-scaling-stroke" />`);
    }
  }

  const pinsHtml = seaNodes.map((node) => {
    const isl = ISLANDS[node.islandId];
    if (!isl) return '';
    const isConquered = completedSet.has(node.islandId);
    const isCurrent = node.islandId === world.currentIslandId;
    const isAvailable = availableSet.has(node.islandId) && isSeaUnlocked(world, node.sea);
    const isSelected = node.islandId === selectedIslandId;
    const revCount = getIslandRevisitCount(world, node.islandId);
    const statusCls = isConquered ? 'is-done' : isAvailable ? 'is-open' : 'is-locked';

    return `
      <button
        type="button"
        class="wmap-pin ${statusCls} ${isCurrent ? 'is-current' : ''} ${isSelected ? 'is-selected' : ''} ${node.isFinal ? 'is-final' : ''}"
        style="left:${node.x}%;top:${node.y}%;"
        data-world-island="${esc(node.islandId)}"
        title="${esc(isl.name)}${revCount > 0 ? ` (Revisita +${revCount})` : ''}"
      >
        <span class="wmap-pin-dot">
          ${isConquered ? '✓' : isCurrent ? '⚓' : node.isFinal ? '★' : isAvailable ? '●' : '🔒'}
        </span>
        ${revCount > 0 ? `<span class="wmap-revisit-pill">×${revCount + 1}</span>` : ''}
        <span class="wmap-pin-label">${esc(isl.name)}</span>
      </button>
    `;
  }).join('');

  const selNode = WORLD_NODES[selectedIslandId] || seaNodes[0];
  const rawSelIsl = ISLANDS[selNode.islandId] || ISLAND_LIST[0];
  const selIsl = isMarine ? getMarineSanitizedIsland(rawSelIsl) : rawSelIsl;
  const selBoss = ENEMY_POOL[selIsl.bossId];
  const selEffIdx = getChronicleEffectiveIslandIndex(run, selNode.islandId);
  const selEffRange = ISLAND_LIST[selEffIdx]?.levelRange || rawSelIsl.levelRange || [1, 3];
  const selUnlocked = availableSet.has(selNode.islandId) && isSeaUnlocked(world, selNode.sea);
  const selConquered = completedSet.has(selNode.islandId);
  const selIsCurrent = selNode.islandId === world.currentIslandId;
  const nextRevisitCount = selConquered
    ? getIslandRevisitCount(world, selNode.islandId) + 1
    : getIslandRevisitCount(world, selNode.islandId);
  const selRevisitProfile = nextRevisitCount > 0 ? getRevisitDifficultyProfile(nextRevisitCount) : null;

  const statusText = selConquered
    ? 'Conquistada'
    : selIsCurrent
      ? 'Ilha Atual'
      : selUnlocked
        ? 'Rota Aberta'
        : 'Bloqueada';

  const statusBadgeCls = selConquered ? 'is-done' : selUnlocked ? 'is-open' : 'is-locked';

  const seaTabsHtml = WORLD_SEA_LIST.map((sea) => {
    const unlocked = isSeaUnlocked(world, sea.id);
    const countTotal = WORLD_NODE_LIST.filter((n) => n.sea === sea.id).length;
    const countDone = WORLD_NODE_LIST.filter((n) => n.sea === sea.id && completedSet.has(n.islandId)).length;
    return `
      <button
        type="button"
        class="wmap-sea-tab ${sea.id === activeSeaId ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}"
        data-world-sea="${sea.id}"
      >
        <span>${unlocked ? '🧭' : '🔒'} ${esc(sea.name)}</span>
        <small>${countDone}/${countTotal} ilhas</small>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="wmap-screen">
      <header class="wmap-topbar pixel-panel">
        <div class="wmap-hero-info">
          <img class="wmap-hero-thumb pixel-art" ${getPortraitAttrs(heroTpl?.images?.thumb, heroTpl?.shortName || 'Herói', heroTpl?.type)} alt="" />
          <div>
            <div class="wmap-hero-name">
              <strong>${esc(heroTpl?.name || 'Viajante')}</strong>
              <span class="faction-pill is-${run.faction || 'pirate'}">${isMarine ? 'MARINHA' : 'PIRATA'}</span>
            </div>
            <div class="wmap-hero-metrics">
              <span>${iconSvg('berries', 13)} <strong>${formatBerries(run.berries || 0)}</strong></span>
              ${isMarine ? `
                <span class="marine-metric">⚖ <strong>${esc(marineRank?.title || 'Recruta')}</strong> · Renome ${run.marineRenown || 0}${nextRank ? `/${nextRank.minRenown}` : ''}</span>
                <span>Capturas: <strong>${(run.capturedPirates || []).length}</strong></span>
              ` : `
                <span>${iconSvg('bounty', 13)} <strong>${formatBounty(run.bounty || 0)}</strong></span>
              `}
              <span>Conquistadas: <strong>${completedSet.size}/26</strong></span>
            </div>
          </div>
        </div>
        <div class="wmap-actions">
          ${canFightImu ? `
            <button type="button" class="btn btn-xs btn-danger imu-launch-cta" data-launch-imu="1">👑 Enfrentar Imu!</button>
          ` : ''}
          <button type="button" class="btn btn-xs btn-secondary has-badge-rel" data-open-crew="1">
            Bando (${totalCrew}/${shipCap})
            ${pendingStatPts > 0 ? `<span class="stat-pts-pulse-pin">⭐ +${pendingStatPts}</span>` : ''}
          </button>
          <button type="button" class="btn btn-xs btn-secondary" data-open-bag="1">Bolsa</button>
          <button type="button" class="btn btn-xs btn-secondary" data-open-wardrobe="1">Guarda-Roupa</button>
          <button type="button" class="btn btn-xs btn-secondary" data-world-home="1">Início</button>
        </div>
      </header>

      <nav class="wmap-sea-tabs">${seaTabsHtml}</nav>

      <div class="wmap-layout">
        <div class="wmap-canvas-wrap pixel-panel">
          <img class="wmap-chart-img pixel-art" src="${esc(seaMeta.chartBg)}" alt="${esc(seaMeta.name)}" />
          <svg class="wmap-edges-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            ${edgeLines.join('')}
          </svg>
          <div class="wmap-pins-layer">${pinsHtml}</div>
          ${!isSeaUnlocked(world, activeSeaId) ? `
            <div class="wmap-sea-lock-overlay">
              <span>🔒 ${esc(seaMeta.unlockHint)}</span>
            </div>
          ` : ''}
        </div>

        <aside class="wmap-info-panel pixel-panel">
          <div class="wmap-info-header">
            <span class="wmap-status-pill ${statusBadgeCls}">${statusText}</span>
            <h2>${esc(selIsl.name)}</h2>
            <p class="wmap-info-sub">${esc(selIsl.subtitle)}</p>
          </div>
          <img class="wmap-info-thumb pixel-art" src="${esc(rawSelIsl.mapBg)}" alt="${esc(selIsl.name)}" />
          <p class="wmap-info-desc">${esc(selIsl.description)}</p>
          ${selRevisitProfile ? `
            <div class="revisit-danger-banner">
              <strong>⚠ Revisita #${nextRevisitCount}: ${esc(selRevisitProfile.dangerLabel)}</strong>
              <span>+${selRevisitProfile.levelBonus} Níveis · HP ×${selRevisitProfile.hpMult.toFixed(2)} · ATQ ×${selRevisitProfile.atkMult.toFixed(2)} · Haki +${selRevisitProfile.hakiBonus}</span>
            </div>
          ` : ''}
          <div class="wmap-info-stats">
            <div><span>Nível Escalado</span><strong>Nv. ${selEffRange[0] + (selRevisitProfile?.levelBonus || 0)}–${selEffRange[1] + (selRevisitProfile?.levelBonus || 0)}</strong></div>
            <div><span>${isMarine ? 'Alvo Pirata' : 'Chefe da Ilha'}</span><strong>${esc(selBoss?.shortName || selIsl.bossId)}</strong></div>
            <div><span>Inimigos</span><strong>${isMarine ? 'Somente Piratas' : 'Piratas & Marinha'}</strong></div>
          </div>

          <div class="wmap-info-btns">
            ${canFightImu ? `
              <button type="button" class="btn btn-danger btn-block imu-launch-cta" data-launch-imu="1">
                👑 ENFRENTAR IMU — RAID FINAL!
              </button>
            ` : ''}
            <button
              type="button"
              class="btn btn-gold btn-block"
              data-sail-island="${esc(selNode.islandId)}"
              ${selUnlocked ? '' : 'disabled'}
            >
              ${selIsCurrent && !selConquered ? 'Continuar Exploração da Ilha' : selConquered ? `Reexplorar (${selRevisitProfile?.dangerLabel || 'Difícil'})` : 'Navegar para esta Ilha →'}
            </button>
            ${(selConquered || selIsCurrent) ? `
              <button type="button" class="btn btn-secondary btn-block" data-port-tailor="${esc(selNode.islandId)}">
                🧵 Taverna, Dojo & Alfaiate
              </button>
            ` : ''}
          </div>
          ${!selUnlocked ? `<p class="muted-note">Conquiste uma ilha vizinha para liberar esta rota do Log Pose.</p>` : ''}
        </aside>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-launch-imu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      actions.onLaunchImuRaid?.();
    });
  });

  container.querySelectorAll('[data-world-sea]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.worldSeaId = btn.dataset.worldSea;
      state.selectedWorldIslandId = null;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-world-island]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.selectedWorldIslandId = btn.dataset.worldIsland;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-sail-island]')?.addEventListener('click', () => {
    playClick();
    actions.onSailIsland(selNode.islandId);
  });

  container.querySelector('[data-port-tailor]')?.addEventListener('click', () => {
    playClick();
    actions.onOpenPortTailor(selNode.islandId);
  });

  container.querySelector('[data-open-crew]')?.addEventListener('click', () => {
    playClick();
    actions.onOpenModal('crew');
  });

  container.querySelector('[data-open-bag]')?.addEventListener('click', () => {
    playClick();
    actions.onOpenModal('bag');
  });

  container.querySelector('[data-open-wardrobe]')?.addEventListener('click', () => {
    playClick();
    actions.onOpenWardrobe();
  });

  container.querySelector('[data-world-home]')?.addEventListener('click', () => {
    playClick();
    actions.onGoHome();
  });
}
