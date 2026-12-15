import { STARTER_IDS, CREW_POOL } from './data/characters.js';
import { FRUITS } from './data/fruits.js';
import { ISLAND_LIST } from './data/islands.js';
import { PIXEL_MAPS } from './data/assets.js';
import { EQUIPMENTS, EQUIPMENT_LIST, CONSUMABLES } from './data/items.js';
import { getAccessibleNodeIds } from './core/map_gen.js';
import {
  MAX_ACTIVE_CREW,
  createNewRun,
  recruitCharacter,
  replaceCrewMember,
  loadOrInitMayhemStarters,
  clearMayhemStarters,
  getShipSpec,
  getTotalCrewCount,
  useConsumableOutOfBattle,
  advanceToNextIsland,
  saveRun,
  loadRun,
  clearSavedRun,
  computeCharacterStats,
  awardIslandBounties,
  awardIslandClearReward,
  loadBountyRank,
  recordRunToBountyRank
} from './core/state.js';
import { createBattleState } from './sim/battle_engine.js';
import {
  isMuted,
  toggleMute,
  playClick,
  playCoin,
  playHeal,
  playSpecial,
  playVictory
} from './audio/sfx.js';
import {
  esc,
  formatNumber,
  formatBerries,
  formatBounty,
  getTypeMeta,
  getDmgKindLabel,
  getPortraitAttrs,
  iconSvg,
  itemIconHtml,
  roleIconHtml,
  figureheadSvg,
  showToast,
  showConfirmModal,
  completeNodeAndSave
} from './ui/helpers.js';
import { renderMapView } from './ui/map_view.js';
import { renderRecruitView } from './ui/recruit_view.js';
import { renderBattleView } from './ui/battle_view.js';
import { renderCrewView, renderBagView, renderCrewDetailModal, renderBagDetailModal } from './ui/crew_view.js';
import { renderShopView, renderEventView, renderTreasureView } from './ui/shop_event_view.js';
import { renderShipyardPanel, bindShipyardEvents } from './ui/shipyard_view.js';
import { exportRunSummaryImage, computeCrewPhotoLayout } from './ui/run_export.js';
import { getTrimmedSpriteUrl, getUnitBattleSpriteUrl } from './ui/sprite_trim.js';

const appRoot = document.getElementById('app');

const appState = {
  run: null,
  screen: 'home', // 'home' | 'map' | 'recruit' | 'battle' | 'shop' | 'event' | 'treasure' | 'island_victory' | 'campaign_victory' | 'run_defeat'
  activeModal: null, // null | 'crew' | 'bag'
  activeNodeId: null,
  activeBattle: null,
  battleController: null,
  battleSpeed: 1,
  autoSpecial: true,
  selectedMode: 'story',
  homeStep: 'modes', // 'modes' | 'starters'
  selectedNodeId: null,
  selectedCrewUid: null,
  selectedSynergyId: null,
  crewTab: 'roster',
  shopTab: 'tavern',
  dojoMemberUid: null,
  treasurePickMode: null,
  swapSourceUid: null,
  fruitPickerIndex: null,
  equipPickerIndex: null,
  pendingBagItemId: null,
  selectedBagSlot: null,
  bagTargetUid: null
};

function renderBountyRankBoard(rankList, highlightRunId = null, title = 'Mural de Recompensas (Top 10)') {
  const top10 = (rankList || []).slice(0, 10);
  if (top10.length === 0) return '';

  const rowsHtml = top10.map((entry, index) => {
    const capTpl = CREW_POOL[entry.captainId];
    const isCurrent = Boolean(highlightRunId && entry.runId === highlightRunId);
    const islandNum = Math.min(ISLAND_LIST.length, Math.max(1, Number(entry.islandReached || 1)));
    const islandName = ISLAND_LIST[islandNum - 1]?.name || `Ilha ${islandNum}`;
    const statusLabel = entry.victory ? 'Campeão' : 'Derrotado';
    const statusCls = entry.victory ? 'is-champion' : 'is-defeated';

    return `
      <tr class="rank-row ${isCurrent ? 'is-current-run' : ''}">
        <td class="rank-pos">#${index + 1}</td>
        <td class="rank-captain">
          <img class="rank-avatar" ${getPortraitAttrs(capTpl?.images?.thumb, entry.captainName || 'Pirata', capTpl?.type)} alt="" />
          <span>${esc(entry.captainName || capTpl?.shortName || 'Pirata')}</span>
          ${isCurrent ? `<span class="rank-you-badge">Atual</span>` : ''}
        </td>
        <td class="rank-island">${islandNum}/${ISLAND_LIST.length} (${esc(islandName)})</td>
        <td class="rank-status"><span class="rank-status-pill ${statusCls}">${esc(statusLabel)}</span></td>
        <td class="rank-bounty">${esc(formatBounty(entry.bounty))}</td>
      </tr>
    `;
  }).join('');

  return `
    <section class="bounty-rank-panel pixel-panel">
      <h2 class="bounty-rank-title">${esc(title)}</h2>
      <div class="bounty-rank-table-wrap">
        <table class="bounty-rank-table">
          <thead>
            <tr>
              <th>Pos.</th>
              <th>Capitão</th>
              <th>Ilha Alcançada</th>
              <th>Status</th>
              <th>Recompensa</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </section>
  `;
}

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

  const muted = isMuted();
  const isDecisionScreen = ['recruit', 'event', 'shop', 'battle', 'treasure'].includes(appState.screen);
  const shipSpec = getShipSpec(run);
  const shipName = run.ship?.name || shipSpec.name;
  const shipFig = run.ship?.figurehead || 'ram';

  return `
    <header class="top-bar ${isDecisionScreen ? 'top-bar-minimal' : ''}">
      <div class="top-bar-inner">
        <div class="top-brand-group">
          <span class="top-brand">GRAND LINE</span>
          <span class="top-ship-badge" title="${esc(`${shipName} (${shipSpec.name})`)}">
            ${figureheadSvg(shipFig, 16)}
            <span class="top-ship-name">${esc(shipName)}</span>
          </span>
          ${run.mode === 'mayhem' ? `<span class="mode-badge-mayhem">MAYHEM</span>` : ''}
        </div>

        <div class="top-bar-nav">
          <button type="button" class="btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}" data-toggle-sound="1" title="${muted ? 'Ativar Som' : 'Silenciar Som'}" aria-label="${muted ? 'Ativar Som' : 'Silenciar Som'}">
            ${iconSvg(muted ? 'sound_off' : 'sound_on', 15)}
            <span class="hide-xs">${muted ? 'Mudo' : 'Som'}</span>
          </button>
          ${!isDecisionScreen ? `
            <button type="button" class="btn btn-xs btn-danger" data-new-run="1" title="Nova Run" aria-label="Nova Run">
              ${iconSvg('restart', 15)}
              <span class="hide-xs">Nova Run</span>
            </button>
          ` : ''}
        </div>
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
          <div class="continue-kicker">
            Viagem em Andamento
            ${saved.mode === 'mayhem' ? `<span class="mode-badge-mayhem">MAYHEM</span>` : ''}
          </div>
          <h2 class="continue-title">${esc(savedIsland.name)} (${savedIsland.order}/${ISLAND_LIST.length})</h2>
          <div class="continue-meta">
            <span>Capitão: ${esc(savedCaptain?.shortName || 'Pirata')}</span>
            <span>Tripulantes: ${getTotalCrewCount(saved)}/${getShipSpec(saved).maxCrew}</span>
            <span>Recompensa: ${esc(formatBounty(saved.bounty))}</span>
          </div>
        </div>
        <button type="button" class="btn btn-gold" data-continue-run="1">Continuar Viagem</button>
      </section>
    `
    : '';

  const isMayhem = appState.selectedMode === 'mayhem';
  const showStarters = appState.homeStep === 'starters';
  const starterPoolIds = isMayhem ? loadOrInitMayhemStarters() : STARTER_IDS;
  const rarityClass = (rarity) => `rarity-${String(rarity || 'Comum').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')}`;

  const starterCardsHtml = showStarters
    ? starterPoolIds.map((charId) => {
        const tpl = CREW_POOL[charId];
        const typeMeta = getTypeMeta(tpl.type);
        const nativeFruit = tpl.nativeFruitId ? FRUITS[tpl.nativeFruitId] : null;
        const stats = computeCharacterStats({ charId, level: 1, fruitId: tpl.nativeFruitId || null, weaponId: null, armorId: null });
        const basicMove = tpl.basicMove || { name: 'Golpe Básico', dmgKind: 'impact', power: 1.0 };
        const fruitMove = nativeFruit?.fruitMove || null;
        const special = tpl.moveTree?.[0] || tpl.specialMove;
        const boardPassive = tpl.boardPassive || '';
        const heroSpriteUrl = getUnitBattleSpriteUrl(tpl);

        return `
      <article class="recruit-card starter-card pixel-panel">
        <div class="recruit-hero-stage" style="--type-accent:${esc(typeMeta.color)};--type-bg:${esc(typeMeta.bg)}">
          <div class="recruit-hero-top-pills">
            <span class="recruit-lvl">Nv. 1</span>
            ${tpl.rarity ? `<span class="rarity-pill ${rarityClass(tpl.rarity)}">${esc(tpl.rarity)}</span>` : ''}
            <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          </div>
          <img
            class="recruit-hero-sprite"
            data-starter-sprite="${esc(heroSpriteUrl)}"
            ${getPortraitAttrs(heroSpriteUrl, tpl.shortName, tpl.type)}
            alt="${esc(tpl.name)}"
          />
          <div class="recruit-hero-role-badge">
            ${roleIconHtml(tpl.role, 16)}
            <span>${esc(tpl.role)}</span>
          </div>
        </div>

        <div class="recruit-identity-header">
          <h2 class="recruit-name">${esc(tpl.name)}</h2>
          <div class="recruit-fruit-tag ${nativeFruit ? 'has-fruit' : 'free-slot'}">
            ${iconSvg('fruit', 14)}
            <span>${nativeFruit ? `Nativa: ${esc(nativeFruit.name)}` : 'Slot Akuma no Mi Livre'}</span>
          </div>
        </div>

        ${boardPassive ? `
          <div class="recruit-passive-box">
            <span class="recruit-passive-label">Passiva no Navio (até na reserva):</span>
            <span class="recruit-passive-text">${esc(boardPassive)}</span>
          </div>
        ` : ''}

        <div class="recruit-move-box">
          <div class="recruit-move-head">
            <span class="recruit-move-label">Golpe Especial</span>
            <span class="recruit-move-kind">${esc(getDmgKindLabel(special.dmgKind))}${special.aoe ? ' · Área' : ''} · ${Math.round((special.power || 1.5) * 100)}%</span>
          </div>
          <div class="recruit-move-name">${esc(special.name)}</div>
          <div class="recruit-move-sub">
            <span>Básico: <strong>${esc(basicMove.name)}</strong> (${esc(getDmgKindLabel(basicMove.dmgKind))})</span>
            ${fruitMove ? `<span>Fruta: <strong>${esc(fruitMove.name)}</strong> (${fruitMove.target === 'all' ? 'Área' : fruitMove.target === 'two' ? '2 alvos' : 'Alcance'})</span>` : ''}
          </div>
        </div>

        <div class="recruit-stats-compact" aria-label="Atributos iniciais">
          <div class="recruit-stat-chip"><span>HP</span><strong>${stats.maxHp}</strong></div>
          <div class="recruit-stat-chip"><span>ATQ</span><strong>${stats.atk}</strong></div>
          <div class="recruit-stat-chip"><span>DEF</span><strong>${stats.def}</strong></div>
          <div class="recruit-stat-chip"><span>VEL</span><strong>${stats.spd}</strong></div>
          <div class="recruit-stat-chip"><span>VON</span><strong>${stats.wil}</strong></div>
        </div>

        <button type="button" class="btn btn-gold btn-block" data-start-captain="${esc(charId)}">
          Zarpar
        </button>
      </article>
    `;
      }).join('')
    : '';

  const storyIconSvg = `
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#0f2544" stroke="#facc15" stroke-width="2"/>
      <polygon points="16,5 19.5,14.5 16,12.5 12.5,14.5" fill="#facc15"/>
      <polygon points="16,27 12.5,17.5 16,19.5 19.5,17.5" fill="#93c5fd"/>
      <circle cx="16" cy="16" r="2.6" fill="#fff7ed" stroke="#0f172a" stroke-width="1"/>
    </svg>
  `;

  const mayhemIconSvg = `
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <path d="M6 25 L24 7 M21 6 L26 6 L26 11" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M26 25 L8 7 M11 6 L6 6 L6 11" fill="none" stroke="#f87171" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="16" cy="15" r="4.5" fill="#991b1b" stroke="#fde047" stroke-width="1.6"/>
      <path d="M16 12.5 L15 15 L17 15 L15.5 17.8" fill="none" stroke="#fef08a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;

  const rankHtml = showStarters ? '' : renderBountyRankBoard(loadBountyRank());

  container.innerHTML = `
    <div class="home-screen">
      <div class="home-top-utils ${showStarters ? 'is-split' : ''}">
        ${showStarters ? `
          <button type="button" class="btn btn-xs btn-secondary" data-back-to-modes="1">
            ← Voltar aos Modos
          </button>
        ` : ''}
        <button type="button" class="btn btn-xs btn-icon ${muted ? 'btn-secondary' : 'btn-gold'}" data-toggle-sound="1">
          ${iconSvg(muted ? 'sound_off' : 'sound_on', 15)}
          <span>${muted ? 'Mudo' : 'Som'}</span>
        </button>
      </div>

      ${!showStarters ? `
        <header class="home-hero">
          <h1 class="home-title">ONE PIECE: GRAND LINE ROGUE</h1>
          <p class="home-subtitle">Grand Line: ${ISLAND_LIST.length} Ilhas</p>
        </header>

        ${continueBannerHtml}

        <section class="mode-select-section" aria-label="Escolha o Modo de Jogo">
          <h2 class="mode-select-heading">Escolha o Modo de Jogo</h2>
          <div class="mode-cards-grid">
            <button type="button" class="mode-card-btn is-story" data-enter-mode="story">
              <div class="mode-card-head">
                <span class="mode-card-icon">${storyIconSvg}</span>
                <div class="mode-card-title-wrap">
                  <span class="mode-card-title">Modo História</span>
                  <span class="mode-card-pill">Clássico</span>
                </div>
              </div>
              <p class="mode-card-desc">
                Jornada pelas 15 ilhas da Grand Line começando com Luffy, Zoro ou Sanji, desbloqueando aliados ao longo da campanha.
              </p>
              <span class="mode-card-cta">Iniciar Modo História →</span>
            </button>

            <button type="button" class="mode-card-btn is-mayhem" data-enter-mode="mayhem">
              <div class="mode-card-head">
                <span class="mode-card-icon">${mayhemIconSvg}</span>
                <div class="mode-card-title-wrap">
                  <span class="mode-card-title">Modo Mayhem</span>
                  <span class="mode-card-pill is-mayhem">Aleatório</span>
                </div>
              </div>
              <p class="mode-card-desc">
                3 capitães sorteados aleatoriamente (sem rerolagem) e recrutamento livre de todos os 56 piratas, incluindo Yonkou e Almirantes.
              </p>
              <span class="mode-card-cta is-mayhem">Iniciar Modo Mayhem →</span>
            </button>
          </div>
        </section>
      ` : `
        <section class="starter-section">
          <div class="starter-step-bar">
            <span class="starter-mode-pill ${isMayhem ? 'is-mayhem' : ''}">
              ${isMayhem ? 'Modo Mayhem · Aleatório' : 'Modo História · Clássico'}
            </span>
          </div>
          <h2 class="starter-heading">${isMayhem ? 'Trio Sorteado (Mayhem)' : 'Escolha seu Capitão'}</h2>
          <div class="starter-grid">${starterCardsHtml}</div>
        </section>
      `}

      ${rankHtml}
    </div>
  `;

  if (showStarters) {
    container.querySelectorAll('[data-starter-sprite]').forEach((imgEl) => {
      const rawUrl = imgEl.getAttribute('data-starter-sprite');
      if (!rawUrl) return;
      getTrimmedSpriteUrl(rawUrl).then((trimmedUrl) => {
        if (trimmedUrl && imgEl.isConnected) {
          imgEl.src = trimmedUrl;
        }
      });
    });
  }

  container.querySelector('[data-continue-run]')?.addEventListener('click', () => {
    playClick();
    if (!saved) return;
    appState.run = saved;
    appState.homeStep = 'modes';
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

  container.querySelectorAll('[data-enter-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      appState.selectedMode = btn.dataset.enterMode === 'mayhem' ? 'mayhem' : 'story';
      appState.homeStep = 'starters';
      render();
    });
  });

  container.querySelector('[data-back-to-modes]')?.addEventListener('click', () => {
    playClick();
    appState.homeStep = 'modes';
    render();
  });

  container.querySelectorAll('[data-start-captain]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const starterId = btn.dataset.startCaptain;
      const launch = () => {
        playClick();
        const mode = appState.selectedMode === 'mayhem' ? 'mayhem' : 'story';
        const newRun = createNewRun(starterId, Math.random, { mode });
        if (mode === 'mayhem') {
          clearMayhemStarters();
        }
        saveRun(newRun);
        appState.run = newRun;
        appState.homeStep = 'modes';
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

  const bountyReport = awardIslandBounties(run, run.islandIndex);
  const itemReport = awardIslandClearReward(run, run.islandIndex);
  if (!bountyReport.alreadyAwarded || !itemReport.alreadyAwarded) {
    saveRun(run);
  }
  const historyEntry = run.bountyHistory?.find((h) => h.islandIndex === run.islandIndex) || bountyReport;
  const awards = historyEntry?.awards || [];
  const rewardItemId = itemReport?.itemId || 'elixir_reanimacao';
  const rewardItem = CONSUMABLES[rewardItemId] || null;

  const awardsHtml = awards.map((a, idx) => {
    const tpl = CREW_POOL[a.charId];
    const transitionText = a.oldBounty > 0
      ? `${formatBounty(a.oldBounty)} -> ${formatBounty(a.newBounty)}`
      : `${formatBounty(a.newBounty)}`;
    return `
      <div class="wanted-award-row stagger-item" style="--stagger-idx:${idx}">
        <div class="wanted-award-left">
          <img class="wanted-award-avatar" ${getPortraitAttrs(tpl?.images?.thumb, a.name, tpl?.type)} alt="${esc(a.name)}" />
          <div>
            <strong>${esc(a.name)}</strong>
            <span class="wanted-award-diff">+${esc(formatBounty(a.delta))}</span>
          </div>
        </div>
        <strong class="wanted-award-val">${esc(transitionText)}</strong>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="victory-screen">
      <div class="victory-card pixel-panel">
        <div class="victory-kicker">Ilha Conquistada!</div>
        <h1 class="pixel-yellow-title">${esc(conqueredIsland.name)} Libertada!</h1>
        <p class="victory-desc">
          O chefe da ilha caiu, o bando conquistou suprimentos para a próxima etapa e o Governo Mundial atualizou os cartazes de procurado!
        </p>

        <section class="wanted-ceremony-box">
          <div class="wanted-ceremony-head">
            <h2>Avaliação do Governo Mundial (Cartazes WANTED)</h2>
            <span class="wanted-total-pill">Total do Bando: <strong>${esc(formatBounty(run.bounty))}</strong></span>
          </div>
          <div class="wanted-awards-list">${awardsHtml}</div>
        </section>

        <section class="island-bonus-section stagger-item" style="--stagger-idx:${awards.length + 1}">
          <div class="bonus-claimed-box">
            <span class="bonus-claimed-badge">Espólio de Conquista da Ilha</span>
            ${rewardItem ? `
              <div class="island-reward-item-row">
                ${itemIconHtml('consumable', rewardItem.id, 34)}
                <div>
                  <strong>${esc(rewardItem.name)} (+1 na Bolsa)</strong>
                  <p class="muted-note">${esc(rewardItem.shortEffect)}</p>
                </div>
              </div>
            ` : `<strong>+1 Suprimento Raro na Bolsa!</strong>`}
          </div>
        </section>

        <div class="victory-shipyard-wrap">
          ${renderShipyardPanel(run, { title: 'Estaleiro do Porto (Melhorar Navio)' })}
        </div>

        <div class="victory-footer-cta">
          <button type="button" class="btn btn-gold" data-next-island="1">
            Navegar para ${esc(nextIsland?.name || 'a Próxima Ilha')}!
          </button>
        </div>
      </div>
    </div>
  `;

  bindShipyardEvents(container, run, (msg) => {
    saveRun(run);
    if (msg) showToast(msg, 'success');
    render();
  });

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

function hydrateGroupStageSprites(container) {
  container.querySelectorAll('.group-stage-sprite').forEach((imgEl) => {
    const raw = imgEl.getAttribute('src');
    if (!raw) return;
    getTrimmedSpriteUrl(raw).then((trimmed) => {
      if (trimmed && trimmed !== raw && imgEl.isConnected) {
        imgEl.src = trimmed;
      }
    });
  });
}

function renderCrewGroupStageHtml(allCrew) {
  if (!allCrew || allCrew.length === 0) return '';
  const placements = computeCrewPhotoLayout(allCrew);

  const spritesHtml = placements.map(({ m, x, bottomPct, finalScale, z, isCap, isBack }) => {
    const tpl = CREW_POOL[m.charId];
    const spriteUrl = getUnitBattleSpriteUrl(tpl);
    return `
      <div class="group-stage-slot ${isCap ? 'is-captain' : ''} ${isBack ? 'is-backrow' : ''}" style="left:${x}%;bottom:${bottomPct}%;z-index:${z};--slot-scale:${finalScale};" title="${esc(tpl?.name || m.charId)}">
        <img class="group-stage-sprite" ${getPortraitAttrs(spriteUrl, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
      </div>
    `;
  }).join('');

  return `
    <section class="crew-group-stage pixel-panel" style="background-image: linear-gradient(rgba(8,18,32,0.06), rgba(8,18,32,0.28)), url('${esc(PIXEL_MAPS.shipDeckBg || PIXEL_MAPS.oceanBg)}');">
      <div class="group-stage-badge">Bando Completo: ${allCrew.length} ${allCrew.length === 1 ? 'Pirata' : 'Piratas'}</div>
      <div class="group-stage-row">${spritesHtml}</div>
    </section>
  `;
}

function getRunMvpInfo(allCrew) {
  const mvp = [...(allCrew || [])].sort((a, b) => (b.damageDealt || 0) - (a.damageDealt || 0))[0] || null;
  if (!mvp) return { name: '-', damage: 0 };
  const tpl = CREW_POOL[mvp.charId];
  return { name: tpl?.shortName || mvp.charId, damage: mvp.damageDealt || 0 };
}

function bindExportRunButton(container, run) {
  const btn = container.querySelector('[data-export-run-png]');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    playClick();
    const prevText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Gerando Imagem...';
    try {
      await exportRunSummaryImage(run);
      showToast('Imagem da run exportada (PNG)!', 'success');
    } catch {
      showToast('Não foi possível exportar a imagem neste navegador.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = prevText;
    }
  });
}

function renderCampaignVictoryView(container, run) {
  awardIslandBounties(run, run.islandIndex);
  const rankList = recordRunToBountyRank(run);
  saveRun(run);

  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const captain = run.crew?.[0] || allCrew[0];
  const capTpl = captain ? CREW_POOL[captain.charId] : null;
  const crewTitle = capTpl?.id === 'luffy'
    ? 'Bando do Chapéu de Palha'
    : `Bando de ${capTpl?.shortName || 'Piratas'}`;
  const mvp = getRunMvpInfo(allCrew);

  const individualPostersHtml = allCrew.map((m) => {
    const tpl = CREW_POOL[m.charId];
    return `
      <div class="wanted-poster wanted-poster-mini">
        <div class="wanted-header">WANTED</div>
        <div class="wanted-sub">DEAD OR ALIVE</div>
        <div class="wanted-frame">
          <img class="wanted-portrait" ${getPortraitAttrs(tpl?.images?.full || tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
        </div>
        <div class="wanted-name">${esc((tpl?.shortName || m.charId).toUpperCase())}</div>
        <div class="wanted-crew-name">${esc(tpl?.role || 'Pirata')} Nv.${m.level}</div>
        <div class="wanted-bounty">${esc(formatBounty(m.bounty))}</div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="victory-screen campaign-victory-screen">
      <div class="campaign-hero-card pixel-panel">
        <div class="victory-kicker">Campanha Completa</div>
        <h1 class="pixel-yellow-title">Vitória até Thriller Bark!</h1>
        <p class="victory-desc">
          Do East Blue até Gecko Moria em Thriller Bark, todos os chefes caíram diante do ${esc(crewTitle)}! A viagem pela Grand Line entrou para a história.
        </p>

        ${renderCrewGroupStageHtml(allCrew)}

        <div class="wanted-crew-total-banner">
          <div>
            <span class="wanted-total-kicker">${esc(crewTitle)}</span>
            <strong>Recompensa Total do Bando</strong>
          </div>
          <div class="wanted-total-amount">${esc(formatBounty(run.bounty))}</div>
        </div>

        <div class="campaign-stats-grid">
          <div class="stat-tile"><span>MVP (Maior Dano)</span><strong>${esc(mvp.name)} (${esc(formatNumber(mvp.damage))})</strong></div>
          <div class="stat-tile"><span>Adversários Vencidos</span><strong>${run.stats?.enemiesDefeated || 0} (${run.stats?.battlesWon || 0} lutas)</strong></div>
          <div class="stat-tile"><span>Ilhas Conquistadas</span><strong>${ISLAND_LIST.length}/${ISLAND_LIST.length} (Shells Town -> Thriller Bark)</strong></div>
          <div class="stat-tile"><span>Berries (Ouro Final)</span><strong>${esc(formatBerries(run.berries))}</strong></div>
        </div>

        <div class="campaign-posters-section">
          <h3>Cartazes Individuais da Tripulação (${allCrew.length})</h3>
          <div class="wanted-posters-grid">${individualPostersHtml}</div>
        </div>

        <div class="victory-actions-row">
          <button type="button" class="btn btn-secondary" data-export-run-png="1">
            Exportar Imagem da Run (PNG)
          </button>
          <button type="button" class="btn btn-gold" data-campaign-restart="1">
            Nova Aventura
          </button>
        </div>
      </div>

      ${renderBountyRankBoard(rankList, run.runId)}
    </div>
  `;

  bindExportRunButton(container, run);
  hydrateGroupStageSprites(container);

  container.querySelector('[data-campaign-restart]')?.addEventListener('click', () => {
    playClick();
    clearSavedRun();
    appState.run = null;
    appState.activeNodeId = null;
    appState.activeBattle = null;
    appState.selectedNodeId = null;
    appState.islandBonusMode = null;
    appState.homeStep = 'modes';
    appState.screen = 'home';
    render();
  });
}

function renderRunDefeatView(container, run) {
  const rankList = recordRunToBountyRank(run);
  const reachedIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const mvp = getRunMvpInfo(allCrew);

  container.innerHTML = `
    <div class="victory-screen campaign-victory-screen">
      <div class="victory-card defeat-end-card pixel-panel">
        <div class="victory-kicker defeat-kicker">Fim da Viagem</div>
        <h1 class="pixel-yellow-title">Derrota em ${esc(reachedIsland.name)}</h1>
        <p class="victory-desc">
          Seu bando lutou bravamente, alcançou <strong>${esc(formatBounty(run.bounty))}</strong> de recompensa e deixou sua marca no East Blue.
        </p>

        ${renderCrewGroupStageHtml(allCrew)}

        <div class="campaign-stats-grid defeat-stats-grid">
          <div class="stat-tile"><span>MVP (Maior Dano)</span><strong>${esc(mvp.name)} (${esc(formatNumber(mvp.damage))})</strong></div>
          <div class="stat-tile"><span>Adversários Vencidos</span><strong>${run.stats?.enemiesDefeated || 0} (${run.stats?.battlesWon || 0} lutas)</strong></div>
          <div class="stat-tile"><span>Ilha Alcançada</span><strong>${reachedIsland.order}/${ISLAND_LIST.length} (${esc(reachedIsland.name)})</strong></div>
          <div class="stat-tile"><span>Berries Restantes</span><strong>${esc(formatBerries(run.berries))}</strong></div>
        </div>

        <div class="victory-actions-row">
          <button type="button" class="btn btn-secondary" data-export-run-png="1">
            Exportar Imagem da Run (PNG)
          </button>
          <button type="button" class="btn btn-gold" data-defeat-home="1">
            Voltar ao Início
          </button>
        </div>
      </div>

      ${renderBountyRankBoard(rankList, run.runId)}
    </div>
  `;

  bindExportRunButton(container, run);
  hydrateGroupStageSprites(container);

  container.querySelector('[data-defeat-home]')?.addEventListener('click', () => {
    playClick();
    clearSavedRun();
    appState.run = null;
    appState.activeNodeId = null;
    appState.activeBattle = null;
    appState.selectedNodeId = null;
    appState.islandBonusMode = null;
    appState.homeStep = 'modes';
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
  appState.selectedCrewUid = null;
  appState.selectedBagSlot = null;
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
  if (node.type === 'treasure') {
    appState.treasurePickMode = null;
    appState.screen = 'treasure';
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
        appState.homeStep = 'modes';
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
  const totalCrew = getTotalCrewCount(run);
  const shipCap = getShipSpec(run).maxCrew;
  const bagCount = getBagTotalCount(run);

  modalLayer.innerHTML = `
    <div class="game-modal-backdrop" data-close-game-modal="1">
      <div class="game-modal-dialog pixel-panel" role="dialog" aria-modal="true" aria-label="${isCrew ? 'Gestão do Bando' : 'Mochila do Navio'}">
        <header class="game-modal-header">
          <div class="game-modal-actions">
            <button type="button" class="btn btn-xs ${isCrew ? 'btn-gold' : 'btn-secondary'}" data-switch-modal="crew">
              ${iconSvg('crew', 14)}
              <span>Bando ${totalCrew}/${shipCap}</span>
            </button>
            <button type="button" class="btn btn-xs ${!isCrew ? 'btn-gold' : 'btn-secondary'}" data-switch-modal="bag">
              ${iconSvg('bag', 14)}
              <span>Bolsa (${bagCount})</span>
            </button>
          </div>
          <button type="button" class="modal-close-x" data-close-game-modal="1" aria-label="Fechar modal">&times;</button>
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
  const prevLeftScroll = appRoot.querySelector('.map-sidebar-left')?.scrollTop || 0;
  const prevRightScroll = appRoot.querySelector('.map-sidebar-right')?.scrollTop || 0;
  const run = appState.run;
  const showBar = !['island_victory', 'campaign_victory', 'run_defeat'].includes(appState.screen);
  appRoot.innerHTML = `
    ${showBar ? renderTopBar() : ''}
    <main class="app-main"></main>
    <div id="game-modal-layer"></div>
    <div id="detail-modal-layer"></div>
  `;
  bindTopBarEvents();

  const mainEl = appRoot.querySelector('.app-main');
  const modalLayer = appRoot.querySelector('#game-modal-layer');
  const detailModalLayer = appRoot.querySelector('#detail-modal-layer');

  if (appState.screen === 'map') {
    renderMapView(mainEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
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
      onOpenWanted: () => {
        playClick();
        appState.crewTab = 'wanted';
        appState.activeModal = 'crew';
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
    const newLeft = mainEl?.querySelector('.map-sidebar-left');
    const newRight = mainEl?.querySelector('.map-sidebar-right');
    if (newLeft && prevLeftScroll > 0) newLeft.scrollTop = prevLeftScroll;
    if (newRight && prevRightScroll > 0) newRight.scrollTop = prevRightScroll;
    renderActiveModal(modalLayer, run);
    if (appState.selectedCrewUid) {
      renderCrewDetailModal(detailModalLayer, run, appState, {
        onSave: () => saveRun(run),
        onRefresh: () => render()
      });
    } else if (appState.selectedBagSlot) {
      renderBagDetailModal(detailModalLayer, run, appState, {
        onSave: () => saveRun(run),
        onRefresh: () => render()
      });
    }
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
      onReplace: (replaceUid, charId, level) => {
        const res = replaceCrewMember(run, replaceUid, charId, level);
        if (res.ok) {
          playVictory();
          completeNodeAndSave(run, node, saveRun);
          const removedName = CREW_POOL[res.removed?.charId]?.shortName || 'tripulante';
          showToast(`${CREW_POOL[charId]?.shortName} substituiu ${removedName}!`, 'success');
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
          run.status = 'defeat';
          recordRunToBountyRank(run);
          saveRun(run);
          appState.activeNodeId = null;
          appState.screen = 'run_defeat';
          render();
          return;
        }
        if (isBoss) {
          if (run.islandIndex >= ISLAND_LIST.length - 1) {
            awardIslandBounties(run, run.islandIndex);
            advanceToNextIsland(run);
            recordRunToBountyRank(run);
            saveRun(run);
            appState.screen = 'campaign_victory';
          } else {
            appState.islandBonusMode = null;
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

  if (appState.screen === 'treasure') {
    const node = getActiveNode();
    renderTreasureView(mainEl, run, node, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onCompleteTreasure: () => {
        completeNodeAndSave(run, node, saveRun);
        appState.treasurePickMode = null;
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
    return;
  }

  if (appState.screen === 'run_defeat') {
    renderRunDefeatView(mainEl, run);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (appState.selectedCrewUid || appState.selectedBagSlot) {
        playClick();
        appState.selectedCrewUid = null;
        appState.selectedBagSlot = null;
        appState.bagTargetUid = null;
        render();
      } else if (appState.activeModal) {
        playClick();
        appState.activeModal = null;
        render();
      } else if (appState.screen === 'home' && appState.homeStep === 'starters') {
        playClick();
        appState.homeStep = 'modes';
        render();
      }
    }
  });
}

render();
