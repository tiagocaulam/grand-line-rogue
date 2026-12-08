import { ISLAND_LIST } from '../data/islands.js';
import { CREW_POOL, ENEMY_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { CONSUMABLES } from '../data/items.js';
import { getAccessibleNodeIds } from '../core/map_gen.js';
import { computeCrewSynergies, computeCharacterStats } from '../core/state.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getTypeMeta,
  getPortraitAttrs,
  iconSvg,
  mapSpriteSvg,
  itemIconHtml
} from './helpers.js';

function getLeadEnemy(node, island) {
  if (!node) return null;
  if (node.type === 'boss') {
    return ENEMY_POOL[island.bossId] || ENEMY_POOL[node.payload?.bossId] || null;
  }
  const firstId = node.payload?.enemyIds?.[0];
  return firstId ? ENEMY_POOL[firstId] || null : null;
}

function getNodeMiniTag(node, leadEnemy) {
  if (node.type === 'boss') return `CHEFE ${leadEnemy?.shortName || ''}`.trim();
  if (node.type === 'elite') return leadEnemy?.shortName || 'ELITE';
  if (node.type === 'battle') return leadEnemy?.shortName || 'COMBATE';
  if (node.type === 'recruit') return 'RECRUTAR';
  if (node.type === 'shop') return 'TAVERNA';
  if (node.type === 'event') return '';
  if (node.type === 'start') return 'PORTO';
  return '';
}

function getNodeTooltip(node, island, leadEnemy) {
  if (!node) return '';
  if (node.type === 'recruit') return 'Recrutar Companheiro';
  if (node.type === 'shop') return 'Taverna e Mercador';
  if (node.type === 'event') return 'Evento Misterioso';
  if (node.type === 'start') return `Porto de ${island.name}`;
  if (node.type === 'boss') return `Chefe: ${leadEnemy?.shortName || island.bossId}`;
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
    const bossName = ENEMY_POOL[island.bossId]?.name || node.payload?.bossName || 'Chefe da Ilha';
    return `Chefe final da ilha: ${bossName}.`;
  }
  if (node.type === 'recruit') return 'Escolha 1 entre 3 piratas para fortalecer o bando.';
  if (node.type === 'event') return 'Situação imprevisível em alto mar com escolhas e riscos.';
  if (node.type === 'shop') return 'Descanse na taverna ou compre itens e Akuma no Mi.';
  return '';
}

function getHpClass(ratio) {
  if (ratio > 0.5) return 'hp-high';
  if (ratio > 0.25) return 'hp-mid';
  return 'hp-low';
}

export function renderMapView(container, run, state, actions) {
  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const map = run.map;
  const accessibleIds = new Set(getAccessibleNodeIds(map, run.currentNodeId));
  const synergies = computeCrewSynergies(run.crew, run.bench);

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
          <img class="map-node-portrait" ${getPortraitAttrs(leadEnemy.images?.thumb, leadEnemy.shortName, leadEnemy.type)} alt="${esc(leadEnemy.shortName)}" />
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

  // Painel esquerdo: Bando ativo (clicavel para abrir modal da equipe)
  const crewCards = (run.crew || []).map((member) => {
    const tpl = CREW_POOL[member.charId];
    const stats = computeCharacterStats(member, run.crew, run.bench);
    const maxHp = Math.max(1, stats.maxHp);
    const hpRatio = Math.max(0, Math.min(1, member.hp / maxHp));
    const typeMeta = getTypeMeta(tpl?.type || 'STR');
    const fruitName = member.fruitId ? FRUITS[member.fruitId]?.name : null;

    return `
      <button type="button" class="side-crew-card side-crew-btn" data-open-crew="1">
        <div class="side-crew-avatar">
          <img class="side-crew-img" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || member.charId, tpl?.type)} alt="${esc(tpl?.shortName || member.charId)}" />
        </div>
        <div class="side-crew-info">
          <div class="side-crew-head">
            <span class="side-crew-name">${esc(tpl?.shortName || member.charId)}</span>
            <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          </div>
          <div class="side-crew-sub">
            <span>Nv. ${member.level}</span>
            <span>HP ${member.hp}/${maxHp}</span>
          </div>
          <div class="hp-bar-track hp-bar-sm">
            <div class="hp-bar-fill ${getHpClass(hpRatio)}" style="width:${Math.round(hpRatio * 100)}%"></div>
          </div>
          ${fruitName ? `<div class="side-crew-fruit">${esc(fruitName)}</div>` : ''}
        </div>
      </button>
    `;
  }).join('');

  // Painel direito: Sinergias + Bolsa rapida + Progresso das 3 Ilhas
  const synergyItems = synergies.length > 0
    ? synergies.map((s) => `
        <div class="synergy-chip">
          <div class="synergy-head-row">
            <span class="synergy-name">${esc(s.name)}</span>
            ${s.fromBench ? `<span class="synergy-bench-badge">(Convés)</span>` : ''}
          </div>
          <span class="synergy-desc">${esc(s.description)}</span>
        </div>
      `).join('')
    : `<p class="muted-note">Recrute aliados com funções variadas para ativar sinergias de bordo.</p>`;

  const bagEntries = Object.entries(run.bag?.consumables || {}).filter(([, qty]) => qty > 0);
  const bagQuickHtml = bagEntries.length > 0
    ? bagEntries.map(([itemId, qty]) => {
        const item = CONSUMABLES[itemId];
        if (!item) return '';
        return `
          <div class="quick-bag-row">
            <div class="quick-bag-meta">
              ${itemIconHtml('consumable', itemId, 20)}
              <span class="quick-bag-name">${esc(item.name)}</span>
              <span class="quick-bag-qty">x${qty}</span>
            </div>
            ${item.usableOutOfBattle
              ? `<button type="button" class="btn btn-xs btn-gold" data-quick-use="${esc(itemId)}">Usar</button>`
              : `<span class="quick-bag-tag">Em batalha</span>`}
          </div>
        `;
      }).join('')
    : `<p class="muted-note">Nenhum consumível na bolsa.</p>`;

  const islandProgressHtml = ISLAND_LIST.map((isl, idx) => {
    const done = idx < run.islandIndex;
    const current = idx === run.islandIndex;
    const cls = done ? 'is-done' : current ? 'is-current' : 'is-pending';
    return `
      <div class="island-step ${cls}">
        <span class="island-step-num">${done ? iconSvg('check', 14) : idx + 1}</span>
        <div class="island-step-info">
          <span class="island-step-name">${esc(isl.name)}</span>
          <span class="island-step-sub">${esc(isl.subtitle)}</span>
        </div>
      </div>
    `;
  }).join('');

  const bagTotalCount =
    Object.values(run.bag?.consumables || {}).reduce((s, q) => s + Math.max(0, Number(q || 0)), 0) +
    (run.bag?.equips || []).length +
    (run.bag?.fruits || []).length;
  const crewCount = (run.crew || []).length;
  const isCrewOpen = state.activeModal === 'crew' && state.crewTab !== 'wanted';
  const isWantedOpen = state.activeModal === 'crew' && state.crewTab === 'wanted';
  const isBagOpen = state.activeModal === 'bag';

  container.innerHTML = `
    <div class="map-layout">
      <aside class="map-sidebar map-sidebar-left pixel-panel">
        <div class="panel-header">
          <h2 class="panel-title">Bando Ativo (${crewCount}/4)</h2>
          <button type="button" class="btn btn-xs btn-secondary" data-open-crew="1">Gerenciar</button>
        </div>
        <div class="side-crew-list">${crewCards}</div>
      </aside>

      <section class="map-center-col">
        <div class="map-stage-header">
          <div class="map-stage-title-wrap">
            <span class="map-stage-kicker">Ilha ${island.order} de ${ISLAND_LIST.length}</span>
            <h1 class="map-stage-title">${esc(island.name)}</h1>
          </div>
          <div class="map-resource-pills">
            <span class="top-stat-pill top-stat-berries">${esc(formatBerries(run.berries))}</span>
            <span class="top-stat-pill top-stat-bounty">${esc(formatBounty(run.bounty))}</span>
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

        <nav class="map-action-dock pixel-panel" aria-label="Ações do bando">
          <button type="button" class="btn btn-xs map-dock-btn ${isCrewOpen ? 'btn-gold' : 'btn-secondary'}" data-open-crew="1">
            ${iconSvg('crew', 16)}
            <span>Bando</span>
            <span class="nav-count-badge">${crewCount}/4</span>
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
        <div class="pixel-panel">
          <div class="panel-header">
            <h2 class="panel-title">Sinergias de Bordo</h2>
          </div>
          <div class="synergy-list">${synergyItems}</div>
        </div>

        <div class="pixel-panel">
          <div class="panel-header">
            <h2 class="panel-title">Bolsa Rápida</h2>
            <button type="button" class="btn btn-xs btn-secondary" data-open-bag="1">Abrir</button>
          </div>
          <div class="quick-bag-list">${bagQuickHtml}</div>
        </div>

        <div class="pixel-panel">
          <div class="panel-header">
            <h2 class="panel-title">Rota East Blue</h2>
          </div>
          <div class="island-steps">${islandProgressHtml}</div>
        </div>
      </aside>
    </div>
  `;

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
  container.querySelectorAll('[data-quick-use]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onQuickUseItem(btn.dataset.quickUse));
  });
}
