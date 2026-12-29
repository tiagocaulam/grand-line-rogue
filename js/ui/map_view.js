import { ISLAND_LIST } from '../data/islands.js';
import { ENEMY_POOL } from '../data/characters.js';
import { MAX_ACTIVE_CREW, getShipCapacity, getTotalCrewCount } from '../core/state.js';
import { getAccessibleNodeIds } from '../core/map_gen.js';
import { getMarineRankForRenown } from '../data/factions.js';
import { getMarineSanitizedIsland, getRevisitDifficultyProfile } from '../data/world_graph.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getPortraitAttrs,
  iconSvg,
  mapSpriteSvg
} from './helpers.js';
import { renderCrewView, renderBagView } from './crew_view.js?v=10';

function getLeadEnemy(node, island) {
  if (!node) return null;
  if (node.type === 'boss') {
    return ENEMY_POOL[node.payload?.bossId] || ENEMY_POOL[island.bossId] || null;
  }
  const firstId = node.payload?.enemyIds?.[0];
  return firstId ? ENEMY_POOL[firstId] || null : null;
}

function getNodeMiniTag(node, leadEnemy) {
  if (node.type === 'boss') return `CHEFE ${leadEnemy?.shortName || ''}`.trim();
  if (node.type === 'elite') return leadEnemy?.shortName || 'ELITE';
  if (node.type === 'battle') return leadEnemy?.shortName || 'COMBATE';
  if (node.type === 'recruit') return 'RECRUTAR';
  if (node.type === 'treasure') return 'TESOURO';
  if (node.type === 'shop') return 'TAVERNA';
  if (node.type === 'event') return '';
  if (node.type === 'start') return 'PORTO';
  return '';
}

function getNodeTooltip(node, island, leadEnemy) {
  if (!node) return '';
  if (node.type === 'recruit') return 'Recrutar Companheiro';
  if (node.type === 'treasure') return 'Baú de Tesouro Pirata';
  if (node.type === 'shop') return 'Taverna e Mercador';
  if (node.type === 'event') return 'Evento Misterioso';
  if (node.type === 'start') return `Porto de ${island.name}`;
  if (node.type === 'boss') return `Chefe: ${leadEnemy?.shortName || node.payload?.bossId || island.bossId}`;
  if (node.type === 'elite') return `Elite: ${leadEnemy?.shortName || 'Desafio'}`;
  return `Batalha: ${leadEnemy?.shortName || 'Patrulha'}`;
}

function getNodeDescription(node, island) {
  if (!node) return '';
  if (node.type === 'start') return `Porto inicial de ${island.name}.`;
  if (node.type === 'battle') {
    const names = (node.payload?.enemyIds || []).map((id) => ENEMY_POOL[id]?.shortName || id);
    return names.length ? `Oponentes: ${names.join(', ')}` : 'Patrulha inimiga na rota.';
  }
  if (node.type === 'elite') {
    const names = (node.payload?.enemyIds || []).map((id) => ENEMY_POOL[id]?.shortName || id);
    return names.length ? `Desafio forte: ${names.join(', ')}` : 'Combate de elite com recompensa maior.';
  }
  if (node.type === 'boss') {
    const bossName = ENEMY_POOL[node.payload?.bossId || island.bossId]?.name || node.payload?.bossName || 'Chefe da Ilha';
    return `Chefe final da ilha: ${bossName}.`;
  }
  if (node.type === 'recruit') return 'Escolha 1 entre 3 piratas para fortalecer o bando.';
  if (node.type === 'treasure') return 'Escolha um tesouro raro: treino de Haki, evolução de golpe ou item de classe.';
  if (node.type === 'event') return 'Situação imprevisível em alto mar com escolhas e riscos.';
  if (node.type === 'shop') return 'Descanse na taverna ou compre itens e Akuma no Mi.';
  return '';
}

export function renderMapView(container, run, state, actions) {
  const rawIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const island = run.mode === 'chronicle' && run.faction === 'marine'
    ? getMarineSanitizedIsland(rawIsland)
    : rawIsland;
  const map = run.map;
  const revisitCount = Math.max(0, Number(map?.revisitCount || 0));
  const revisitProfile = revisitCount > 0 ? getRevisitDifficultyProfile(revisitCount) : null;
  const heroMember = [...(run.crew || []), ...(run.bench || [])].find((m) => m.charId === 'custom_hero');
  const pendingStatPts = Math.max(0, Math.floor(heroMember?.statPoints || 0));
  const accessibleIds = new Set(getAccessibleNodeIds(map, run.currentNodeId));

  // Mantem no selecionado apenas quando o jogador clicar explicitamente (sem auto-abrir ao carregar o mapa)
  let selectedId = state.selectedNodeId;
  if (!selectedId || !map.nodeById?.[selectedId]) {
    selectedId = null;
    state.selectedNodeId = null;
  }
  const selectedNode = selectedId ? (map.nodeById?.[selectedId] || null) : null;

  // Linhas SVG entre nos conectados
  const edgeLines = [];
  for (const node of map.nodes || []) {
    for (const nextId of node.nextIds || []) {
      const target = map.nodeById?.[nextId];
      if (!target) continue;
      const isTraversed = node.completed && target.completed;
      const isAvailablePath = node.id === (run.currentNodeId || map.currentNodeId) && accessibleIds.has(target.id);
      const cls = isTraversed
        ? 'map-edge map-edge-done'
        : isAvailablePath
          ? 'map-edge map-edge-open'
          : 'map-edge';
      edgeLines.push(
        `<line class="${cls}" x1="${node.x}" y1="${node.y}" x2="${target.x}" y2="${target.y}" vector-effect="non-scaling-stroke" />`
      );
    }
  }

  // Marcadores dos nos com sprites reconheciveis + popover direto ancorado no no selecionado
  const nodeButtons = (map.nodes || []).map((node) => {
    const isCurrent = node.id === (run.currentNodeId || map.currentNodeId);
    const isAccessible = accessibleIds.has(node.id);
    const isSelected = selectedNode?.id === node.id;
    const statusCls = node.completed
      ? 'is-done'
      : isAccessible
        ? 'is-open'
        : 'is-locked';
    const currentCls = isCurrent ? 'is-current' : '';
    const selectedCls = isSelected ? 'is-selected' : '';
    const leadEnemy = getLeadEnemy(node, island);
    const isCombatNode = node.type === 'battle' || node.type === 'elite' || node.type === 'boss';
    const miniTag = getNodeMiniTag(node, leadEnemy);
    const tooltipText = getNodeTooltip(node, island, leadEnemy);
    const isDoneNonStart = node.completed && !isCurrent && node.type !== 'start';

    let spriteHtml = '';
    if (isCombatNode && leadEnemy) {
      const enemyCount = (node.payload?.enemyIds || []).length;
      spriteHtml = `
        <span class="map-node-portrait-frame">
          <img class="map-node-portrait" ${getPortraitAttrs(leadEnemy.mapIcon || leadEnemy.images?.thumb, leadEnemy.shortName, leadEnemy.type)} alt="${esc(leadEnemy.shortName)}" />
          ${enemyCount > 1 ? `<span class="map-node-count">x${enemyCount}</span>` : ''}
        </span>
      `;
    } else {
      const pxSize = node.type === 'event' ? 38 : node.type === 'shop' ? 44 : 42;
      spriteHtml = `<span class="map-node-pixel-svg">${mapSpriteSvg(node.type, pxSize)}</span>`;
    }

    let popoverHtml = '';
    if (isSelected) {
      const posClass = node.y < 26 ? 'pos-bottom' : 'pos-top';
      const alignClass = node.x < 26 ? 'align-left' : (node.x > 74 ? 'align-right' : 'align-center');
      const shortTitle = node.label || tooltipText;
      const descText = getNodeDescription(node, island);
      popoverHtml = `
        <div class="map-node-popover ${posClass} ${alignClass}" role="dialog" aria-label="${esc(shortTitle)}">
          <div class="map-popover-main">
            <strong class="map-popover-title">${esc(shortTitle)}</strong>
            <p class="map-popover-desc">${esc(descText)}</p>
          </div>
          <div class="map-popover-action">
            ${isAccessible
              ? `<button type="button" class="btn btn-xs btn-gold" data-enter-node="${esc(node.id)}">Ir</button>`
              : `<span class="map-popover-status">${node.completed ? 'Concluído' : 'Bloqueado'}</span>`
            }
          </div>
        </div>
      `;
    }

    return `
      <div
        class="map-node map-node-${esc(node.type)} ${isCombatNode ? 'is-combat-node' : 'is-sprite-node'} ${statusCls} ${currentCls} ${selectedCls}"
        style="left: ${node.x}%; top: ${node.y}%;"
        data-node-id="${esc(node.id)}"
      >
        <button
          type="button"
          class="map-node-trigger"
          aria-label="${esc(tooltipText)}"
          aria-expanded="${isSelected ? 'true' : 'false'}"
        >
          ${!isSelected ? `<span class="map-node-tooltip">${esc(tooltipText)}</span>` : ''}
          <span class="map-node-sprite-wrap">
            ${spriteHtml}
            ${isDoneNonStart ? `<span class="map-node-done-badge">${iconSvg('check', 12)}</span>` : ''}
          </span>
          ${miniTag ? `<span class="map-node-tag ${node.type === 'boss' ? 'is-boss-tag' : ''}">${esc(miniTag)}</span>` : ''}
        </button>
        ${popoverHtml}
      </div>
    `;
  }).join('');

  const bagTotalCount =
    Object.values(run.bag?.consumables || {}).reduce((s, q) => s + Math.max(0, Number(q || 0)), 0) +
    (run.bag?.equips || []).length +
    (run.bag?.fruits || []).length;
  const totalCrew = getTotalCrewCount(run);
  const shipCap = getShipCapacity(run);
  const isCrewOpen = state.activeModal === 'crew';
  const isWantedOpen = state.activeModal === 'wanted';
  const isBagOpen = state.activeModal === 'bag';

  container.innerHTML = `
    <div class="map-layout">
      <aside class="map-sidebar map-sidebar-left">
        <div class="panel-header">
          <h2 class="panel-title">Bando (${totalCrew}/${shipCap})</h2>
        </div>
        <div class="sidebar-crew-mount"></div>
      </aside>

      <section class="map-center-col">
        <div class="map-stage-header">
          <div class="map-stage-title-wrap">
            ${run.mode === 'chronicle' ? `
              <button type="button" class="btn btn-xs btn-secondary map-world-back-btn" data-open-world-map="1">
                ← Carta Náutica
              </button>
            ` : `<span class="map-stage-kicker">Ilha ${island.order} de ${ISLAND_LIST.length}</span>`}
            <h1 class="map-stage-title">${esc(island.name)}</h1>
            ${revisitProfile ? `<span class="revisit-danger-pill" title="+${revisitProfile.levelBonus} níveis · HP ×${revisitProfile.hpMult.toFixed(2)} · ATQ ×${revisitProfile.atkMult.toFixed(2)}">⚠ Revisita #${revisitCount} · ${esc(revisitProfile.dangerLabel)}</span>` : ''}
          </div>
          <div class="map-resource-pills">
            <span class="top-stat-pill top-stat-berries">${esc(formatBerries(run.berries))}</span>
            ${run.mode === 'chronicle' && run.faction === 'marine'
              ? `<span class="top-stat-pill top-stat-marine">⚖ ${esc(getMarineRankForRenown(run.marineRenown || 0).title)} · ${run.marineRenown || 0}</span>`
              : `<span class="top-stat-pill top-stat-bounty">${esc(formatBounty(run.bounty))}</span>`}
          </div>
        </div>

        <div class="map-board" style="background-image: url('${esc(island.mapBg)}');">
          <div class="map-board-scrim"></div>
          <svg class="map-lines-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            ${edgeLines.join('')}
          </svg>
          <div class="map-nodes-layer">
            ${nodeButtons}
          </div>
        </div>

        <nav class="map-action-dock" aria-label="Ações do bando">
          <button type="button" class="btn btn-xs map-dock-btn has-badge-rel ${isCrewOpen ? 'btn-gold' : 'btn-secondary'}" data-open-crew="1">
            ${iconSvg('crew', 16)}
            <span>Bando</span>
            <span class="nav-count-badge">${totalCrew}/${shipCap}</span>
            ${pendingStatPts > 0 ? `<span class="stat-pts-pulse-pin">⭐ +${pendingStatPts}</span>` : ''}
          </button>
          <button type="button" class="btn btn-xs map-dock-btn ${isBagOpen ? 'btn-gold' : 'btn-secondary'}" data-open-bag="1">
            ${iconSvg('bag', 16)}
            <span>Bolsa</span>
            <span class="nav-count-badge">${bagTotalCount}</span>
          </button>
          <button type="button" class="btn btn-xs map-dock-btn ${isWantedOpen ? 'btn-gold' : 'btn-secondary'}" data-open-wanted="1">
            ${iconSvg('wanted', 16)}
            <span>Cartazes</span>
          </button>
        </nav>
      </section>

      <aside class="map-sidebar map-sidebar-right">
        <div class="sidebar-bag-panel">
          <div class="panel-header">
            <h2 class="panel-title">Bolsa (${bagTotalCount})</h2>
          </div>
          <div class="sidebar-bag-mount"></div>
        </div>
      </aside>
    </div>
  `;

  // Monta menus interativos de Bando (esquerda) e Bolsa/Itens (direita) no desktop
  const crewMount = container.querySelector('.sidebar-crew-mount');
  if (crewMount) {
    renderCrewView(crewMount, run, state, {
      onSave: actions.onSave,
      onRefresh: actions.onRefresh
    });
  }

  const bagMount = container.querySelector('.sidebar-bag-mount');
  if (bagMount) {
    renderBagView(bagMount, run, state, {
      onSave: actions.onSave,
      onRefresh: actions.onRefresh,
      onGoMap: () => {},
      onOpenCrewTab: (tab) => {
        state.crewTab = tab;
        actions.onRefresh();
      }
    });
  }

  // Listeners dos nos (toggle no clique do icone; clicar fora fecha o popover)
  container.querySelectorAll('[data-node-id]').forEach((nodeEl) => {
    const nodeId = nodeEl.dataset.nodeId;
    const triggerEl = nodeEl.querySelector('.map-node-trigger') || nodeEl;
    triggerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedNodeId = state.selectedNodeId === nodeId ? null : nodeId;
      actions.onSelectNode(state.selectedNodeId);
    });
    triggerEl.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (accessibleIds.has(nodeId)) {
        actions.onEnterNode(nodeId);
      }
    });
  });

  const mapBoardEl = container.querySelector('.map-board');
  if (mapBoardEl) {
    mapBoardEl.addEventListener('click', (e) => {
      if (e.target.closest('.map-node')) return;
      if (state.selectedNodeId !== null) {
        state.selectedNodeId = null;
        actions.onSelectNode(null);
      }
    });
  }

  const enterBtn = container.querySelector('[data-enter-node]');
  if (enterBtn) {
    enterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onEnterNode(enterBtn.dataset.enterNode);
    });
  }

  container.querySelectorAll('[data-open-crew]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenCrew());
  });
  container.querySelectorAll('[data-open-bag]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenBag());
  });
  container.querySelectorAll('[data-open-wanted]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenWanted());
  });
  container.querySelectorAll('[data-open-world-map]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenWorldMap?.());
  });
  container.querySelectorAll('[data-quick-use]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onQuickUseItem(btn.dataset.quickUse));
  });
}
