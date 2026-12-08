import { STARTER_IDS, CREW_POOL } from './data/characters.js';
import { FRUITS } from './data/fruits.js';
import { ISLAND_LIST } from './data/islands.js';
import { getAccessibleNodeIds } from './core/map_gen.js';
import {
  createNewRun,
  recruitCharacter,
  useConsumableOutOfBattle,
  advanceToNextIsland,
  saveRun,
  loadRun,
  clearSavedRun,
  computeCharacterStats
} from './core/state.js';
import { createBattleState } from './sim/battle_engine.js';
import {
  isMuted,
  toggleMute,
  playClick,
  playCoin,
  playHeal,
  playVictory
} from './audio/sfx.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getTypeMeta,
  getDmgKindLabel,
  getPortraitAttrs,
  iconSvg,
  showToast,
  showConfirmModal,
  completeNodeAndSave
} from './ui/helpers.js';
import { renderMapView } from './ui/map_view.js';
import { renderRecruitView } from './ui/recruit_view.js';
import { renderBattleView } from './ui/battle_view.js';
import { renderCrewView, renderBagView } from './ui/crew_view.js';
import { renderShopView, renderEventView } from './ui/shop_event_view.js';

const appRoot = document.getElementById('app');

const appState = {
  run: null,
  screen: 'home', // 'home' | 'map' | 'recruit' | 'battle' | 'shop' | 'event' | 'island_victory' | 'campaign_victory'
  activeModal: null, // null | 'crew' | 'bag'
  activeNodeId: null,
  activeBattle: null,
  battleController: null,
  battleSpeed: 1,
  autoSpecial: true,
  selectedNodeId: null,
  crewTab: 'roster',
  shopTab: 'tavern',
  swapSourceUid: null,
  fruitPickerIndex: null,
  equipPickerIndex: null,
  pendingBagItemId: null
};

function getBagTotalCount(run) {
  if (!run?.bag) return 0;
  const cons = Object.values(run.bag.consumables || {}).reduce((acc, q) => acc + Math.max(0, Number(q || 0)), 0);
  const equips = (run.bag.equips || []).length;
  const fruits = (run.bag.fruits || []).length;
  return cons + equips + fruits;
}

function cleanupBattleController() {
  if (appState.battleController && typeof appState.battleController.destroy === 'function') {
    appState.battleController.destroy();
  }
  appState.battleController = null;
}

function getActiveNode() {
  if (!appState.run?.map || !appState.activeNodeId) return null;
  return appState.run.map.nodeById?.[appState.activeNodeId] || null;
}

function renderTopBar() {
  const run = appState.run;
  if (!run) return '';

  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const muted = isMuted();
  const isDecisionScreen = ['recruit', 'event', 'shop', 'battle'].includes(appState.screen);

  if (isDecisionScreen) {
    return `
      <header class="top-bar top-bar-minimal">
        <div class="top-bar-inner">
          <div class="top-bar-stats">
            <span class="top-stat-pill">${island.order}/${ISLAND_LIST.length} ${esc(island.name)}</span>
            <span class="top-stat-pill top-stat-berries">${esc(formatBerries(run.berries))}</span>
            <span class="top-stat-pill top-stat-bounty">${esc(formatBounty(run.bounty))}</span>
          </div>
          <div class="top-bar-nav">
            <button type="button" class="btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}" data-toggle-sound="1" title="${muted ? 'Ativar Som' : 'Silenciar Som'}" aria-label="${muted ? 'Ativar Som' : 'Silenciar Som'}">
              ${iconSvg(muted ? 'sound_off' : 'sound_on', 16)}
              <span>${muted ? 'Mudo' : 'Som'}</span>
            </button>
          </div>
        </div>
      </header>
    `;
  }

  const bagCount = getBagTotalCount(run);
  const crewCount = (run.crew || []).length;

  return `
    <header class="top-bar">
      <div class="top-bar-inner">
        <div class="top-bar-stats">
          <span class="top-stat-pill">${island.order}/${ISLAND_LIST.length} ${esc(island.name)}</span>
          <span class="top-stat-pill top-stat-berries">${esc(formatBerries(run.berries))}</span>
          <span class="top-stat-pill top-stat-bounty">${esc(formatBounty(run.bounty))}</span>
        </div>

        <nav class="top-bar-nav" aria-label="Navegação principal">
          <button type="button" class="btn btn-xs ${appState.activeModal === 'crew' ? 'btn-gold' : 'btn-secondary'}" data-open-modal="crew">
            ${iconSvg('crew', 15)}
            <span>Bando (${crewCount}/4)</span>
          </button>
          <button type="button" class="btn btn-xs ${appState.activeModal === 'bag' ? 'btn-gold' : 'btn-secondary'}" data-open-modal="bag">
            ${iconSvg('bag', 15)}
            <span>Bolsa (${bagCount})</span>
          </button>
          <button type="button" class="btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}" data-toggle-sound="1" title="${muted ? 'Ativar Som' : 'Silenciar Som'}" aria-label="${muted ? 'Ativar Som' : 'Silenciar Som'}">
            ${iconSvg(muted ? 'sound_off' : 'sound_on', 15)}
            <span class="hide-xs">${muted ? 'Mudo' : 'Som'}</span>
          </button>
          <button type="button" class="btn btn-xs btn-danger" data-new-run="1">
            ${iconSvg('restart', 15)}
            <span>Nova Run</span>
          </button>
        </nav>
      </div>
    </header>
  `;
}

function renderHomeView(container) {
  const saved = loadRun();
  const hasActiveSave = Boolean(saved && saved.status === 'playing');
  const savedIsland = hasActiveSave ? (ISLAND_LIST[saved.islandIndex] || ISLAND_LIST[0]) : null;
  const savedCaptain = hasActiveSave && saved.crew?.[0] ? CREW_POOL[saved.crew[0].charId] : null;
  const muted = isMuted();

  const continueBannerHtml = hasActiveSave
    ? `
      <section class="continue-banner pixel-panel">
        <div class="continue-info">
          <div class="continue-kicker">Viagem em Andamento</div>
          <h2 class="continue-title">${esc(savedIsland.name)} (${savedIsland.order}/3)</h2>
          <div class="continue-meta">
            <span>Capitão: ${esc(savedCaptain?.shortName || 'Pirata')}</span>
            <span>Tripulantes: ${(saved.crew?.length || 0) + (saved.bench?.length || 0)}</span>
            <span>Recompensa: ${esc(formatBounty(saved.bounty))}</span>
          </div>
        </div>
        <button type="button" class="btn btn-gold" data-continue-run="1">Continuar Viagem</button>
      </section>
    `
    : '';

  const starterCardsHtml = STARTER_IDS.map((charId) => {
    const tpl = CREW_POOL[charId];
    const typeMeta = getTypeMeta(tpl.type);
    const nativeFruit = tpl.nativeFruitId ? FRUITS[tpl.nativeFruitId] : null;
    const stats = computeCharacterStats({ charId, level: 1, fruitId: tpl.nativeFruitId || null, equipId: null });

    return `
      <article class="starter-card pixel-panel">
        <div class="starter-portrait-stage">
          <img class="starter-portrait" ${getPortraitAttrs(tpl.images?.full || tpl.images?.thumb, tpl.name, tpl.type)} alt="${esc(tpl.name)}" />
        </div>

        <div class="starter-body">
          <div class="starter-title-row">
            <h2 class="starter-name">${esc(tpl.name)}</h2>
            <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          </div>

          <div class="starter-role-row">
            <span class="role-pill">${esc(tpl.role)}</span>
            <span class="starter-class">${esc(tpl.className)}</span>
          </div>

          <div class="starter-stats-mini">
            <div><span>HP</span><strong>${stats.maxHp}</strong></div>
            <div><span>ATQ</span><strong>${stats.atk}</strong></div>
            <div><span>DEF</span><strong>${stats.def}</strong></div>
            <div><span>VEL</span><strong>${stats.spd}</strong></div>
          </div>

          <div class="starter-special-box">
            <div class="starter-special-head">
              <span>Técnica Especial</span>
              <span>${esc(getDmgKindLabel(tpl.specialMove.dmgKind))}</span>
            </div>
            <strong>${esc(tpl.specialMove.name)}</strong>
          </div>

          <div class="recruit-fruit-tag ${nativeFruit ? 'has-fruit' : 'free-slot'}">
            ${iconSvg('fruit', 14)}
            <span>${nativeFruit ? `Nativa: ${esc(nativeFruit.name)}` : 'Slot Akuma no Mi Livre'}</span>
          </div>

          <button type="button" class="btn btn-gold btn-block" data-start-captain="${esc(charId)}">
            Zarpar como Capitão!
          </button>
        </div>
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <div class="home-screen">
      <div class="home-top-utils">
        <button type="button" class="btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}" data-toggle-sound="1">
          ${iconSvg(muted ? 'sound_off' : 'sound_on', 15)}
          <span>${muted ? 'Mudo' : 'Som'}</span>
        </button>
      </div>

      <header class="home-hero">
        <h1 class="home-title">ONE PIECE: GRAND LINE ROGUE</h1>
        <p class="home-subtitle">Arco East Blue: 3 Ilhas</p>
      </header>

      ${continueBannerHtml}

      <section class="starter-section">
        <h2 class="starter-heading">Escolha seu Capitão Inicial</h2>
        <div class="starter-grid">${starterCardsHtml}</div>
      </section>
    </div>
  `;

  container.querySelector('[data-continue-run]')?.addEventListener('click', () => {
    playClick();
    if (!saved) return;
    appState.run = saved;
    appState.selectedNodeId = null;
    const curNode = saved.map?.nodeById?.[saved.currentNodeId];
    if (curNode?.type === 'boss' && curNode.completed) {
      if (saved.islandIndex >= ISLAND_LIST.length - 1) {
        appState.screen = 'campaign_victory';
      } else {
        appState.screen = 'island_victory';
      }
    } else {
      appState.screen = 'map';
    }
    render();
  });

  container.querySelectorAll('[data-start-captain]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const starterId = btn.dataset.startCaptain;
      const launch = () => {
        playClick();
        const newRun = createNewRun(starterId);
        saveRun(newRun);
        appState.run = newRun;
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.activeBattle = null;
        appState.screen = 'map';
        render();
      };

      if (hasActiveSave) {
        showConfirmModal({
          title: 'Iniciar Nova Aventura?',
          message: 'Existe uma viagem salva em andamento. Iniciar com um novo capitão irá substituir o progresso atual.',
          confirmLabel: 'Zarpar Agora',
          cancelLabel: 'Cancelar',
          onConfirm: launch
        });
      } else {
        launch();
      }
    });
  });
}

function renderIslandVictoryView(container, run) {
  const conqueredIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const nextIsland = ISLAND_LIST[run.islandIndex + 1];

  container.innerHTML = `
    <div class="victory-screen">
      <div class="victory-card pixel-panel">
        <div class="victory-kicker">Ilha Conquistada!</div>
        <h1 class="pixel-yellow-title">${esc(conqueredIsland.name)} Libertada!</h1>
        <p class="victory-desc">
          O chefe da ilha foi derrotado e sua recompensa subiu para <strong>${esc(formatBounty(run.bounty))}</strong>!
          Prepare a tripulação para navegar até <strong>${esc(nextIsland?.name || 'a próxima ilha')}</strong>.
        </p>

        <div class="victory-crew-row">
          ${(run.crew || []).map((m) => {
            const tpl = CREW_POOL[m.charId];
            return `
              <div class="victory-crew-chip">
                <img ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
                <span>${esc(tpl?.shortName || m.charId)} Nv.${m.level}</span>
              </div>
            `;
          }).join('')}
        </div>

        <button type="button" class="btn btn-gold" data-next-island="1">
          Navegar para a Próxima Ilha!
        </button>
      </div>
    </div>
  `;

  container.querySelector('[data-next-island]')?.addEventListener('click', () => {
    playClick();
    const res = advanceToNextIsland(run);
    saveRun(run);
    if (res.victory) {
      appState.screen = 'campaign_victory';
    } else {
      appState.selectedNodeId = null;
      appState.activeNodeId = null;
      appState.screen = 'map';
      showToast(`Chegamos em ${ISLAND_LIST[run.islandIndex]?.name}!`, 'success');
    }
    render();
  });
}

function renderCampaignVictoryView(container, run) {
  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const captain = run.crew?.[0] || allCrew[0];
  const capTpl = captain ? CREW_POOL[captain.charId] : null;
  const crewTitle = capTpl?.id === 'luffy'
    ? 'Bando do Chapéu de Palha'
    : `Bando de ${capTpl?.shortName || 'Piratas'}`;

  container.innerHTML = `
    <div class="victory-screen campaign-victory-screen">
      <div class="campaign-hero-card pixel-panel">
        <div class="victory-kicker">Campanha Completa</div>
        <h1 class="pixel-yellow-title">Conquista do East Blue!</h1>
        <p class="victory-desc">
          Morgan, Buggy e o Capitão Kuro caíram diante do seu bando! O navio agora está pronto para cruzar a Reverse Mountain rumo à Grand Line.
        </p>

        <div class="campaign-grid">
          <div class="wanted-poster">
            <div class="wanted-header">WANTED</div>
            <div class="wanted-sub">DEAD OR ALIVE</div>
            <div class="wanted-frame">
              <img class="wanted-portrait" ${getPortraitAttrs(capTpl?.images?.full || capTpl?.images?.thumb, capTpl?.name || 'Capitão', capTpl?.type)} alt="${esc(capTpl?.name || 'Capitão')}" />
            </div>
            <div class="wanted-name">${esc((capTpl?.name || 'Capitão Pirata').toUpperCase())}</div>
            <div class="wanted-crew-name">${esc(crewTitle)}</div>
            <div class="wanted-bounty">${esc(formatBounty(run.bounty))}</div>
            <div class="wanted-footer">HERÓIS DO EAST BLUE</div>
          </div>

          <div class="campaign-stats-col">
            <div class="campaign-stats-grid">
              <div class="stat-tile"><span>Recompensa Final</span><strong>${esc(formatBounty(run.bounty))}</strong></div>
              <div class="stat-tile"><span>Berries Restantes</span><strong>${esc(formatBerries(run.berries))}</strong></div>
              <div class="stat-tile"><span>Batalhas Vencidas</span><strong>${run.stats?.battlesWon || 0}</strong></div>
              <div class="stat-tile"><span>Dano Total Causado</span><strong>${run.stats?.totalDamage || 0}</strong></div>
            </div>

            <div class="campaign-crew-box">
              <h3>Tripulação Campeã (${allCrew.length})</h3>
              <div class="victory-crew-row">
                ${allCrew.map((m) => {
                  const tpl = CREW_POOL[m.charId];
                  return `
                    <div class="victory-crew-chip">
                      <img ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
                      <span>${esc(tpl?.shortName || m.charId)} Nv.${m.level}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <button type="button" class="btn btn-gold btn-block" data-campaign-restart="1">
              Nova Aventura
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('[data-campaign-restart]')?.addEventListener('click', () => {
    playClick();
    clearSavedRun();
    appState.run = null;
    appState.activeNodeId = null;
    appState.activeBattle = null;
    appState.selectedNodeId = null;
    appState.screen = 'home';
    render();
  });
}

function startBattleForNode(node, enemyIdsOverride = null, tierOverride = null) {
  const run = appState.run;
  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  if (!node.payload) node.payload = {};

  let enemyIds = enemyIdsOverride || node.payload.enemyIds;
  if (!Array.isArray(enemyIds) || enemyIds.length === 0) {
    if (node.type === 'boss') {
      enemyIds = [...island.bossEncounter];
    } else if (node.type === 'elite') {
      const pool = island.eliteEncounters || [];
      enemyIds = [...(pool[Math.floor(Math.random() * pool.length)] || ['alvida_iron'])];
    } else {
      const pool = island.commonEncounters || [];
      enemyIds = [...(pool[Math.floor(Math.random() * pool.length)] || ['marine_fist', 'marine_sword'])];
    }
    node.payload.enemyIds = enemyIds;
    saveRun(run);
  }

  const tier = tierOverride || node.payload.tier || (node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'common');
  appState.activeNodeId = node.id;
  appState.activeBattle = createBattleState(run, enemyIds, { tier, islandIndex: run.islandIndex });
  appState.screen = 'battle';
  render();
}

function enterMapNode(nodeId) {
  const run = appState.run;
  if (!run?.map) return;
  const accessible = getAccessibleNodeIds(run.map, run.currentNodeId);
  if (!accessible.includes(nodeId)) {
    showToast('Este ponto ainda não está acessível.', 'error');
    return;
  }

  const node = run.map.nodeById?.[nodeId];
  if (!node) return;
  playClick();
  appState.activeModal = null;
  appState.activeNodeId = node.id;

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattleForNode(node);
    return;
  }
  if (node.type === 'recruit') {
    appState.screen = 'recruit';
    render();
    return;
  }
  if (node.type === 'event') {
    appState.screen = 'event';
    render();
    return;
  }
  if (node.type === 'shop') {
    appState.shopTab = 'tavern';
    appState.screen = 'shop';
    render();
  }
}

function bindTopBarEvents() {
  appRoot.querySelectorAll('[data-toggle-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleMute();
      playClick();
      if (appState.screen === 'battle') {
        const muted = isMuted();
        btn.className = `btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}`;
        btn.innerHTML = `${iconSvg(muted ? 'sound_off' : 'sound_on', 16)}<span>${muted ? 'Mudo' : 'Som'}</span>`;
      } else {
        render();
      }
    });
  });

  appRoot.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const target = btn.dataset.openModal;
      appState.activeModal = appState.activeModal === target ? null : target;
      render();
    });
  });

  appRoot.querySelector('[data-new-run]')?.addEventListener('click', () => {
    playClick();
    showConfirmModal({
      title: 'Abandonar Viagem Atual?',
      message: 'Você voltará à tela de seleção de capitão inicial e o progresso desta aventura será apagado.',
      confirmLabel: 'Reiniciar Aventura',
      cancelLabel: 'Continuar Jogando',
      onConfirm: () => {
        cleanupBattleController();
        clearSavedRun();
        appState.run = null;
        appState.activeModal = null;
        appState.activeNodeId = null;
        appState.activeBattle = null;
        appState.selectedNodeId = null;
        appState.screen = 'home';
        render();
      }
    });
  });
}

function renderActiveModal(modalLayer, run) {
  if (!modalLayer) return;
  if (!appState.activeModal || appState.screen !== 'map') {
    modalLayer.innerHTML = '';
    return;
  }

  const prevBody = modalLayer.querySelector('.game-modal-body');
  const prevScroll = prevBody ? prevBody.scrollTop : 0;
  const isCrew = appState.activeModal === 'crew';
  const crewCount = (run.crew || []).length;
  const bagCount = getBagTotalCount(run);

  modalLayer.innerHTML = `
    <div class="game-modal-backdrop" data-close-game-modal="1">
      <div class="game-modal-dialog pixel-panel" role="dialog" aria-modal="true" aria-label="${isCrew ? 'Gestão do Bando' : 'Mochila do Navio'}">
        <header class="game-modal-header">
          <div class="game-modal-title-group">
            <h2 class="game-modal-title">${isCrew ? 'Gestão do Bando' : 'Mochila da Tripulação'}</h2>
          </div>
          <div class="game-modal-actions">
            <button type="button" class="btn btn-xs ${isCrew ? 'btn-gold' : 'btn-secondary'}" data-switch-modal="crew">
              ${iconSvg('crew', 14)}
              <span>Bando (${crewCount}/4)</span>
            </button>
            <button type="button" class="btn btn-xs ${!isCrew ? 'btn-gold' : 'btn-secondary'}" data-switch-modal="bag">
              ${iconSvg('bag', 14)}
              <span>Bolsa (${bagCount})</span>
            </button>
            <button type="button" class="btn btn-xs btn-danger" data-close-game-modal="1" aria-label="Fechar modal">Fechar</button>
          </div>
        </header>
        <div class="game-modal-body"></div>
      </div>
    </div>
  `;

  const bodyEl = modalLayer.querySelector('.game-modal-body');
  if (isCrew) {
    renderCrewView(bodyEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render()
    });
  } else {
    renderBagView(bodyEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onGoMap: () => {
        appState.activeModal = null;
        render();
      },
      onOpenCrewTab: (tab) => {
        appState.crewTab = tab;
        appState.activeModal = 'crew';
        render();
      }
    });
  }

  if (prevScroll > 0 && bodyEl) {
    bodyEl.scrollTop = prevScroll;
  }

  modalLayer.querySelector('.game-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      playClick();
      appState.activeModal = null;
      render();
    }
  });

  modalLayer.querySelectorAll('[data-close-game-modal]').forEach((btn) => {
    if (btn.classList.contains('game-modal-backdrop')) return;
    btn.addEventListener('click', () => {
      playClick();
      appState.activeModal = null;
      render();
    });
  });

  modalLayer.querySelectorAll('[data-switch-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      appState.activeModal = btn.dataset.switchModal;
      render();
    });
  });
}

function render() {
  cleanupBattleController();

  if (!appState.run || appState.screen === 'home') {
    appState.activeModal = null;
    appRoot.innerHTML = `<main class="app-main"></main>`;
    const mainEl = appRoot.querySelector('.app-main');
    renderHomeView(mainEl);
    bindTopBarEvents();
    return;
  }

  const prevModalScroll = appRoot.querySelector('.game-modal-body')?.scrollTop || 0;
  const run = appState.run;
  const showBar = !['island_victory', 'campaign_victory'].includes(appState.screen);
  appRoot.innerHTML = `
    ${showBar ? renderTopBar() : ''}
    <main class="app-main"></main>
    <div id="game-modal-layer"></div>
  `;
  bindTopBarEvents();

  const mainEl = appRoot.querySelector('.app-main');
  const modalLayer = appRoot.querySelector('#game-modal-layer');

  if (appState.screen === 'map') {
    renderMapView(mainEl, run, appState, {
      onSelectNode: () => {
        playClick();
        render();
      },
      onEnterNode: (nodeId) => enterMapNode(nodeId),
      onOpenCrew: () => {
        playClick();
        appState.crewTab = 'roster';
        appState.activeModal = 'crew';
        render();
      },
      onOpenBag: () => {
        playClick();
        appState.activeModal = 'bag';
        render();
      },
      onQuickUseItem: (itemId) => {
        // Cura o membro mais ferido ou todo o bando
        const lowest = [...(run.crew || []), ...(run.bench || [])]
          .filter((m) => m.hp > 0)
          .sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp))[0];
        const res = useConsumableOutOfBattle(run, itemId, lowest?.uid || null);
        if (res.ok) {
          playHeal();
          saveRun(run);
          showToast('Item utilizado!', 'success');
          render();
        } else {
          showToast(res.reason, 'error');
        }
      }
    });
    renderActiveModal(modalLayer, run);
    const newModalBody = modalLayer?.querySelector('.game-modal-body');
    if (newModalBody && prevModalScroll > 0) {
      newModalBody.scrollTop = prevModalScroll;
    }
    return;
  }

  if (appState.screen === 'recruit') {
    const node = getActiveNode();
    renderRecruitView(mainEl, run, node, {
      onSave: () => saveRun(run),
      onRecruit: (charId, level) => {
        const res = recruitCharacter(run, charId, level);
        if (res.ok) {
          playVictory();
          completeNodeAndSave(run, node, saveRun);
          showToast(`${CREW_POOL[charId]?.shortName} entrou para o bando!`, 'success');
          appState.selectedNodeId = null;
          appState.activeNodeId = null;
          appState.screen = 'map';
          render();
        } else {
          showToast(res.reason, 'error');
        }
      },
      onSkip: (bonus) => {
        playCoin();
        run.berries += bonus;
        completeNodeAndSave(run, node, saveRun);
        showToast(`Você seguiu viagem (+${formatBerries(bonus)}).`, 'info');
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.screen = 'map';
        render();
      }
    });
    return;
  }

  if (appState.screen === 'battle') {
    const node = getActiveNode();
    appState.battleController = renderBattleView(mainEl, run, node, appState.activeBattle, {
      getSpeed: () => appState.battleSpeed,
      setSpeed: (s) => { appState.battleSpeed = s; },
      getAutoSpecial: () => appState.autoSpecial,
      setAutoSpecial: (v) => { appState.autoSpecial = v; },
      onVictorySync: () => {
        completeNodeAndSave(run, node, saveRun);
      },
      onDefeatSync: () => {
        saveRun(run);
      },
      onFinish: (isVictory, isBoss) => {
        appState.activeBattle = null;
        appState.selectedNodeId = null;
        if (!isVictory) {
          clearSavedRun();
          appState.run = null;
          appState.activeNodeId = null;
          appState.screen = 'home';
          render();
          return;
        }
        if (isBoss) {
          if (run.islandIndex >= ISLAND_LIST.length - 1) {
            advanceToNextIsland(run);
            saveRun(run);
            appState.screen = 'campaign_victory';
          } else {
            appState.screen = 'island_victory';
          }
          render();
          return;
        }
        appState.activeNodeId = null;
        appState.screen = 'map';
        render();
      }
    });
    return;
  }

  if (appState.screen === 'shop') {
    const node = getActiveNode();
    renderShopView(mainEl, run, node, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onCompleteShop: () => {
        completeNodeAndSave(run, node, saveRun);
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.screen = 'map';
        render();
      }
    });
    return;
  }

  if (appState.screen === 'event') {
    const node = getActiveNode();
    renderEventView(mainEl, run, node, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onStartEventBattle: (enemyIds) => {
        startBattleForNode(node, enemyIds, 'common');
      },
      onCompleteEvent: () => {
        completeNodeAndSave(run, node, saveRun);
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.screen = 'map';
        render();
      }
    });
    return;
  }

  if (appState.screen === 'island_victory') {
    renderIslandVictoryView(mainEl, run);
    return;
  }

  if (appState.screen === 'campaign_victory') {
    renderCampaignVictoryView(mainEl, run);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appState.activeModal) {
      playClick();
      appState.activeModal = null;
      render();
    }
  });
}

render();
