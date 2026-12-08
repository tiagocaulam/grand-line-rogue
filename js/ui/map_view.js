import { ISLAND_LIST } from '../data/islands.js';
import { CREW_POOL, ENEMY_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { CONSUMABLES } from '../data/items.js';
import { getAccessibleNodeIds } from '../core/map_gen.js';
import { computeCrewSynergies, computeCharacterStats } from '../core/state.js';
import {
  esc,
  getTypeMeta,
  getPortraitAttrs,
  iconSvg
} from './helpers.js';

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
  const synergies = computeCrewSynergies(run.crew);

  // Mantem no selecionado valido ou pre-seleciona o primeiro acessivel para facilitar clique rapido
  let selectedId = state.selectedNodeId;
  if (!selectedId || !map.nodeById?.[selectedId]) {
    selectedId = Array.from(accessibleIds)[0] || map.currentNodeId;
    state.selectedNodeId = selectedId;
  }
  const selectedNode = map.nodeById?.[selectedId] || null;
  const isSelectedAccessible = selectedNode ? accessibleIds.has(selectedNode.id) : false;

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

  // Marcadores dos nos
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
    const iconName = node.completed && !isCurrent && node.type !== 'start' ? 'check' : node.type;

    return `
      <button
        type="button"
        class="map-node map-node-${esc(node.type)} ${statusCls} ${currentCls} ${selectedCls}"
        style="left: ${node.x}%; top: ${node.y}%;"
        data-node-id="${esc(node.id)}"
        aria-label="${esc(node.label)}"
        title="${esc(node.label)}"
      >
        <span class="map-node-icon">${iconSvg(iconName, 18)}</span>
        ${node.type === 'boss' ? `<span class="map-node-tag">CHEFE</span>` : ''}
      </button>
    `;
  }).join('');

  // Painel esquerdo: Bando ativo
  const crewCards = (run.crew || []).map((member) => {
    const tpl = CREW_POOL[member.charId];
    const stats = computeCharacterStats(member, run.crew);
    const maxHp = Math.max(1, stats.maxHp);
    const hpRatio = Math.max(0, Math.min(1, member.hp / maxHp));
    const typeMeta = getTypeMeta(tpl?.type || 'STR');
    const fruitName = member.fruitId ? FRUITS[member.fruitId]?.name : null;

    return `
      <div class="side-crew-card">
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
      </div>
    `;
  }).join('');

  // Painel direito: Sinergias + Bolsa rapida + Progresso das 3 Ilhas
  const synergyItems = synergies.length > 0
    ? synergies.map((s) => `
        <div class="synergy-chip">
          <span class="synergy-name">${esc(s.name)}</span>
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

  container.innerHTML = `
    <div class="map-layout">
      <aside class="map-sidebar map-sidebar-left pixel-panel">
        <div class="panel-header">
          <h2 class="panel-title">Bando Ativo (${run.crew.length}/4)</h2>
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
          <span class="map-stage-sub">${esc(island.subtitle)}</span>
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

        <div class="map-preview-bar pixel-panel">
          <div class="map-preview-info">
            <div class="map-preview-head">
              <span class="map-preview-icon">${iconSvg(selectedNode?.type || 'start', 18)}</span>
              <strong class="map-preview-label">${esc(selectedNode?.label || 'Selecione uma rota')}</strong>
            </div>
            <p class="map-preview-desc">${esc(getNodeDescription(selectedNode, island))}</p>
          </div>
          <div class="map-preview-cta">
            ${isSelectedAccessible
              ? `<button type="button" class="btn btn-gold" data-enter-node="${esc(selectedNode.id)}">Entrar</button>`
              : `<span class="map-preview-status">${selectedNode?.completed ? 'Concluído' : 'Bloqueado'}</span>`
            }
          </div>
        </div>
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

  // Listeners dos nos
  container.querySelectorAll('[data-node-id]').forEach((btn) => {
    const nodeId = btn.dataset.nodeId;
    btn.addEventListener('click', () => {
      state.selectedNodeId = nodeId;
      actions.onSelectNode(nodeId);
    });
    btn.addEventListener('dblclick', () => {
      if (accessibleIds.has(nodeId)) {
        actions.onEnterNode(nodeId);
      }
    });
  });

  const enterBtn = container.querySelector('[data-enter-node]');
  if (enterBtn) {
    enterBtn.addEventListener('click', () => {
      actions.onEnterNode(enterBtn.dataset.enterNode);
    });
  }

  container.querySelectorAll('[data-open-crew]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenCrew());
  });
  container.querySelectorAll('[data-open-bag]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenBag());
  });
  container.querySelectorAll('[data-quick-use]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onQuickUseItem(btn.dataset.quickUse));
  });
}
