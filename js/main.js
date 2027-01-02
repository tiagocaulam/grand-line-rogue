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
  travelToWorldIsland,
  markWorldIslandConquered,
  saveRun,
  loadRun,
  clearSavedRun,
  loadChronicleRun,
  clearChronicleRun,
  computeCharacterStats,
  awardIslandBounties,
  awardIslandClearReward,
  loadBountyRank,
  recordRunToBountyRank,
  loadImuRank,
  recordRunToImuRank
} from './core/state.js';
import { DEFAULT_PROTAGONIST_APPEARANCE, getWeaponIdForClass } from './data/customizer_catalog.js?v=10';
import { WORLD_NODES, getMarineSanitizedIsland } from './data/world_graph.js';
import { getMarineRankForRenown, getNextMarineRank } from './data/factions.js';
import { createBattleState, createImuRaidBattleState } from './sim/battle_engine.js?v=10';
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
  completeNodeAndSave,
  renderWantedPosterHtml,
  animateBountyCounters
} from './ui/helpers.js';
import { renderMapView } from './ui/map_view.js?v=10';
import { renderRecruitView } from './ui/recruit_view.js';
import { renderBattleView } from './ui/battle_view.js?v=10';
import { renderCrewView, renderBagView, renderWantedView, renderWardrobeModal, renderCrewDetailModal, renderBagDetailModal } from './ui/crew_view.js?v=10';
import { renderShopView, renderEventView, renderTreasureView } from './ui/shop_event_view.js?v=10';
import { renderShipyardPanel, bindShipyardEvents } from './ui/shipyard_view.js';
import { exportRunSummaryImage, computeCrewPhotoLayout } from './ui/run_export.js';
import { getTrimmedSpriteUrl, getUnitBattleSpriteUrl } from './ui/sprite_trim.js';
import { renderCharacterCreatorView } from './ui/character_creator_view.js?v=10';
import { renderWorldMapView } from './ui/world_map_view.js';
import { composeAvatarAsync } from './ui/avatar_composer.js?v=10';

const appRoot = document.getElementById('app');
let lastRenderedScreen = null;
let lastCreatorPaneKey = null;
let lastWardrobeTab = null;

function createDefaultCreatorDraft() {
  return {
    activeTab: 'faction',
    hairSubTab: 'hair',
    styleSubTab: 'top',
    faction: 'pirate',
    name: '',
    epithet: '',
    classId: 'lutador',
    type: 'STR',
    appearance: {
      ...DEFAULT_PROTAGONIST_APPEARANCE,
      weaponId: getWeaponIdForClass('lutador', 0)
    }
  };
}

function resetViewportScroll() {
  if (typeof window === 'undefined') return;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  requestAnimationFrame(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  });
}

const appState = {
  run: null,
  screen: 'home', // 'home' | 'creator' | 'world_map' | 'map' | 'recruit' | 'battle' | 'shop' | 'event' | 'treasure' | 'island_victory' | 'campaign_victory' | 'run_defeat'
  activeModal: null, // null | 'crew' | 'bag' | 'wanted' | 'wardrobe'
  activeNodeId: null,
  activeBattle: null,
  battleController: null,
  battleSpeed: 1,
  autoSpecial: true,
  selectedMode: 'story',
  homeStep: 'modes', // 'modes' | 'starters'
  creatorDraft: createDefaultCreatorDraft(),
  worldSeaId: 'east_blue',
  selectedWorldIslandId: 'shells_town',
  tailorTryItemId: null,
  tailorSlotFilter: 'all',
  tailorTryMap: {},
  tailorShowColors: false,
  wardrobeTab: 'hat',
  portTailorNode: null,
  portTailorReturnToWorld: false,
  selectedNodeId: null,
  selectedCrewUid: null,
  selectedSynergyId: null,
  crewTab: 'combat',
  bagTab: 'consumables',
  shipStationTab: 'deck',
  shopTab: 'tavern',
  dojoMemberUid: null,
  treasurePickMode: null,
  swapSourceUid: null,
  fruitPickerIndex: null,
  equipPickerIndex: null,
  pendingBagItemId: null,
  selectedBagSlot: null,
  bagTargetUid: null,
  rankBoardTab: 'bounty'
};

function renderGlobalRankBoard(bountyList, imuList, highlightRunId = null, activeTab = 'bounty') {
  const safeBounty = (bountyList || []).slice(0, 10);
  const safeImu = (imuList || []).slice(0, 10);
  if (safeBounty.length === 0 && safeImu.length === 0) return '';

  const tab = activeTab === 'imu' ? 'imu' : 'bounty';

  const tabsHtml = `
    <div class="rank-tabs-bar" role="tablist" aria-label="Abas do Ranking Global">
      <button type="button" role="tab" aria-selected="${tab === 'bounty' ? 'true' : 'false'}" class="rank-tab-btn ${tab === 'bounty' ? 'is-active' : ''}" data-rank-tab="bounty">
        💰 Recompensa (${safeBounty.length})
      </button>
      <button type="button" role="tab" aria-selected="${tab === 'imu' ? 'true' : 'false'}" class="rank-tab-btn is-imu ${tab === 'imu' ? 'is-active' : ''}" data-rank-tab="imu">
        👑 Dano ao Imu — Crônica (${safeImu.length})
      </button>
    </div>
  `;

  if (tab === 'imu') {
    const imuRowsHtml = safeImu.map((entry, index) => {
      const capTpl = CREW_POOL[entry.captainId];
      const isCurrent = Boolean(highlightRunId && entry.runId === highlightRunId);
      const isMarineEntry = entry.faction === 'marine';
      const factionBadge = `<span class="faction-pill is-${esc(entry.faction || 'pirate')}">${isMarineEntry ? 'MARINHA' : 'PIRATA'}</span>`;
      const hpLeft = typeof entry.imuHpPctLeft === 'number' ? `${entry.imuHpPctLeft.toFixed(2)}%` : '—';
      const statusLabel = entry.victory ? 'Derrotou Imu!' : `${entry.turnsSurvived || 1} turnos`;
      const statusCls = entry.victory ? 'is-champion' : 'is-imu-raid';
      return `
        <tr class="rank-row ${isCurrent ? 'is-current-run' : ''}">
          <td class="rank-pos">#${index + 1}</td>
          <td class="rank-captain">
            <img class="rank-avatar pixel-art" ${getPortraitAttrs(capTpl?.images?.thumb, entry.captainName || 'Herói', capTpl?.type)} alt="" />
            <span>${esc(entry.captainName || capTpl?.shortName || 'Herói')}</span>
            ${factionBadge}
            ${isCurrent ? `<span class="rank-you-badge">Atual</span>` : ''}
          </td>
          <td class="rank-island">${entry.crewSize || 1} tripulantes</td>
          <td class="rank-status"><span class="rank-status-pill ${statusCls}">${esc(statusLabel)}</span></td>
          <td class="rank-bounty is-imu-dmg">${esc(formatNumber(entry.imuDamage || 0))} <small>(${hpLeft} HP)</small></td>
        </tr>
      `;
    }).join('');

    return `
      <section class="bounty-rank-panel pixel-panel">
        <div class="rank-panel-head">
          <h2 class="bounty-rank-title">Ranking Global — Dano ao Imu (Crônica)</h2>
          ${tabsHtml}
        </div>
        ${safeImu.length === 0 ? `
          <p class="muted-note rank-empty-note">Nenhum registro ainda. Conclua Egghead no Modo Crônica e enfrente Imu com todo o bando para registrar seu recorde!</p>
        ` : `
          <div class="bounty-rank-table-wrap">
            <table class="bounty-rank-table">
              <thead>
                <tr>
                  <th>Pos.</th>
                  <th>Capitão</th>
                  <th>Bando</th>
                  <th>Resistência</th>
                  <th>Dano ao Imu</th>
                </tr>
              </thead>
              <tbody>${imuRowsHtml}</tbody>
            </table>
          </div>
        `}
      </section>
    `;
  }

  const rowsHtml = safeBounty.map((entry, index) => {
    const capTpl = CREW_POOL[entry.captainId];
    const isCurrent = Boolean(highlightRunId && entry.runId === highlightRunId);
    const islandNum = Math.min(ISLAND_LIST.length, Math.max(1, Number(entry.islandReached || 1)));
    const islandName = ISLAND_LIST[islandNum - 1]?.name || `Ilha ${islandNum}`;
    const statusLabel = entry.victory ? 'Campeão' : 'Derrotado';
    const statusCls = entry.victory ? 'is-champion' : 'is-defeated';

    const isChronicleEntry = entry.mode === 'chronicle';
    const isMarineEntry = isChronicleEntry && entry.faction === 'marine';
    const factionBadge = isChronicleEntry
      ? `<span class="faction-pill is-${esc(entry.faction || 'pirate')}">${isMarineEntry ? 'MARINHA' : 'CRÔNICA'}</span>`
      : '';
    const scoreText = isMarineEntry
      ? `⚖ ${esc(entry.marineRankTitle || 'Marinha')} (${entry.marineRenown || 0} Ren.)`
      : formatBounty(entry.bounty);

    return `
      <tr class="rank-row ${isCurrent ? 'is-current-run' : ''}">
        <td class="rank-pos">#${index + 1}</td>
        <td class="rank-captain">
          <img class="rank-avatar ${isChronicleEntry ? 'pixel-art' : ''}" ${getPortraitAttrs(capTpl?.images?.thumb, entry.captainName || 'Pirata', capTpl?.type)} alt="" />
          <span>${esc(entry.captainName || capTpl?.shortName || 'Pirata')}</span>
          ${factionBadge}
          ${isCurrent ? `<span class="rank-you-badge">Atual</span>` : ''}
        </td>
        <td class="rank-island">${islandNum}/${ISLAND_LIST.length} (${esc(islandName)})</td>
        <td class="rank-status"><span class="rank-status-pill ${statusCls}">${esc(statusLabel)}</span></td>
        <td class="rank-bounty">${isMarineEntry ? scoreText : esc(scoreText)}</td>
      </tr>
    `;
  }).join('');

  return `
    <section class="bounty-rank-panel pixel-panel">
      <div class="rank-panel-head">
        <h2 class="bounty-rank-title">Mural de Recompensas (Top 10)</h2>
        ${tabsHtml}
      </div>
      ${safeBounty.length === 0 ? `
        <p class="muted-note rank-empty-note">Nenhuma recompensa registrada ainda.</p>
      ` : `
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
      `}
    </section>
  `;
}

function bindRankBoardTabs(container, onSwitch) {
  container.querySelectorAll('[data-rank-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.rankTab === 'imu' ? 'imu' : 'bounty';
      if (appState.rankBoardTab === next) return;
      playClick();
      appState.rankBoardTab = next;
      onSwitch?.();
    });
  });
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
            ${shipSpec.hasFigurehead ? figureheadSvg(shipFig, 16) : ''}
            <span class="top-ship-name">${esc(shipName)}</span>
          </span>
          ${run.mode === 'mayhem' ? `<span class="mode-badge-mayhem">MAYHEM</span>` : ''}
          ${run.mode === 'chronicle' ? `<span class="faction-pill is-${esc(run.faction || 'pirate')}">${run.faction === 'marine' ? 'CRÔNICA · MARINHA' : 'CRÔNICA · PIRATA'}</span>` : ''}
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
  const savedChronicle = loadChronicleRun();
  const hasActiveSave = Boolean(saved && saved.status === 'playing');
  const hasActiveChronicle = Boolean(savedChronicle && savedChronicle.status === 'playing');
  const savedIsland = hasActiveSave ? (ISLAND_LIST[saved.islandIndex] || ISLAND_LIST[0]) : null;
  const savedCaptain = hasActiveSave && saved.crew?.[0] ? CREW_POOL[saved.crew[0].charId] : null;
  const muted = isMuted();

  const continueBannerHtml = (hasActiveSave ? `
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
    ` : '') + (hasActiveChronicle ? `
      <section class="continue-banner pixel-panel is-chronicle is-${esc(savedChronicle.faction || 'pirate')}">
        <div class="continue-info">
          <div class="continue-kicker">
            Modo Crônica Salvo
            <span class="faction-pill is-${esc(savedChronicle.faction || 'pirate')}">${savedChronicle.faction === 'marine' ? 'MARINHA' : 'PIRATA'}</span>
          </div>
          <h2 class="continue-title">${esc(savedChronicle.protagonist?.name || 'Herói')} — ${(savedChronicle.world?.completedIslandIds || []).length}/26 ilhas</h2>
          <div class="continue-meta">
            ${savedChronicle.faction === 'marine'
              ? `<span>Patente: ${esc(getMarineRankForRenown(savedChronicle.marineRenown || 0).title)} · Renome ${savedChronicle.marineRenown || 0}</span>`
              : `<span>Recompensa: ${esc(formatBounty(savedChronicle.bounty || 0))}</span>`}
            <span>Berries: ${esc(formatBerries(savedChronicle.berries || 0))}</span>
          </div>
        </div>
        <button type="button" class="btn btn-gold" data-continue-chronicle="1">Continuar Crônica</button>
      </section>
    ` : '');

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
            <span class="recruit-move-kind">${esc(getDmgKindLabel(special.dmgKind))}${special.target === 'all' ? ' · Área' : ''} · ${Math.round((special.power || 1.5) * 100)}%</span>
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
    <svg viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
      <!-- Chapéu de Palha (Straw Hat) pixel art -->
      <rect x="5" y="3" width="6" height="1" fill="#facc15"/>
      <rect x="4" y="4" width="8" height="3" fill="#eab308"/>
      <rect x="5" y="4" width="3" height="2" fill="#fde047"/>
      <rect x="4" y="7" width="8" height="2" fill="#dc2626"/>
      <rect x="6" y="7" width="3" height="1" fill="#f87171"/>
      <rect x="1" y="9" width="14" height="2" fill="#eab308"/>
      <rect x="2" y="9" width="12" height="1" fill="#fde047"/>
      <rect x="2" y="11" width="12" height="1" fill="#a16207"/>
    </svg>
  `;

  const mayhemIconSvg = `
    <svg viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
      <!-- Jolly Roger & Espadas Cruzadas pixel art -->
      <rect x="2" y="2" width="2" height="2" fill="#94a3b8"/>
      <rect x="12" y="2" width="2" height="2" fill="#94a3b8"/>
      <rect x="3" y="4" width="2" height="2" fill="#cbd5e1"/>
      <rect x="11" y="4" width="2" height="2" fill="#cbd5e1"/>
      <rect x="5" y="3" width="6" height="6" fill="#f8fafc"/>
      <rect x="6" y="2" width="4" height="1" fill="#f8fafc"/>
      <rect x="6" y="5" width="1" height="2" fill="#dc2626"/>
      <rect x="9" y="5" width="1" height="2" fill="#dc2626"/>
      <rect x="6" y="9" width="4" height="2" fill="#e2e8f0"/>
      <rect x="7" y="9" width="1" height="2" fill="#1e293b"/>
      <rect x="9" y="9" width="1" height="2" fill="#1e293b"/>
      <rect x="2" y="12" width="3" height="2" fill="#f59e0b"/>
      <rect x="11" y="12" width="3" height="2" fill="#f59e0b"/>
    </svg>
  `;

  const chronicleIconSvg = `
    <svg viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
      <!-- Log Pose / Bússola da Grand Line pixel art -->
      <rect x="5" y="1" width="6" height="1" fill="#f59e0b"/>
      <rect x="7" y="2" width="2" height="1" fill="#fde047"/>
      <rect x="4" y="3" width="8" height="2" fill="#b45309"/>
      <rect x="3" y="5" width="10" height="7" fill="#38bdf8"/>
      <rect x="4" y="5" width="8" height="7" fill="#0284c7"/>
      <rect x="5" y="6" width="3" height="2" fill="#bae6fd"/>
      <rect x="7" y="7" width="2" height="4" fill="#fde047"/>
      <rect x="6" y="9" width="4" height="1" fill="#ffffff"/>
      <rect x="3" y="12" width="10" height="2" fill="#92400e"/>
      <rect x="4" y="14" width="8" height="1" fill="#451a03"/>
    </svg>
  `;

  const rankHtml = showStarters ? '' : renderGlobalRankBoard(loadBountyRank(), loadImuRank(), null, appState.rankBoardTab);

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
              <span class="mode-card-cta">Zarpar · Modo História</span>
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
              <span class="mode-card-cta is-mayhem">Encarar Modo Mayhem</span>
            </button>

            <button type="button" class="mode-card-btn is-chronicle" data-enter-mode="chronicle">
              <div class="mode-card-head">
                <span class="mode-card-icon">${chronicleIconSvg}</span>
                <div class="mode-card-title-wrap">
                  <span class="mode-card-title">Modo Crônica</span>
                  <span class="mode-card-pill is-chronicle">Novo · Custom</span>
                </div>
              </div>
              <p class="mode-card-desc">
                Crie seu próprio personagem em pixel art (Pirata ou Marinheiro), navegue livremente pelas 26 ilhas e compre roupas nas tavernas!
              </p>
              <span class="mode-card-cta is-chronicle">Criar Personagem</span>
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

  bindRankBoardTabs(container, () => render());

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

  container.querySelector('[data-continue-chronicle]')?.addEventListener('click', async () => {
    playClick();
    if (!savedChronicle) return;
    appState.run = savedChronicle;
    appState.worldSeaId = savedChronicle.world?.currentSea || 'east_blue';
    appState.selectedWorldIslandId = savedChronicle.world?.currentIslandId || 'shells_town';
    appState.selectedNodeId = null;
    appState.activeNodeId = null;
    if (savedChronicle.protagonist?.appearance) {
      const composed = await composeAvatarAsync(savedChronicle.protagonist.appearance, {
        name: savedChronicle.protagonist.name,
        type: savedChronicle.protagonist.type
      });
      if (CREW_POOL.custom_hero && composed && !composed.isFallback) {
        CREW_POOL.custom_hero.images = composed;
      }
    }
    appState.screen = 'world_map';
    render();
  });

  container.querySelectorAll('[data-enter-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const targetMode = btn.dataset.enterMode;
      if (targetMode === 'chronicle') {
        appState.selectedMode = 'chronicle';
        appState.creatorDraft = createDefaultCreatorDraft();
        appState.screen = 'creator';
        render();
        return;
      }
      appState.selectedMode = targetMode === 'mayhem' ? 'mayhem' : 'story';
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

function launchImuRaid() {
  const run = appState.run;
  if (!run) return;
  playSpecial();
  if (!run.eggheadCleared) {
    if (run.mode === 'chronicle') {
      markWorldIslandConquered(run, 'egghead');
    } else {
      run.eggheadCleared = true;
    }
    saveRun(run);
  }
  appState.activeModal = null;
  appState.selectedCrewUid = null;
  appState.selectedBagSlot = null;
  appState.selectedNodeId = null;
  appState.activeNodeId = null;
  appState.activeBattle = createImuRaidBattleState(run);
  appState.screen = 'battle';
  render();
}

function renderIslandVictoryView(container, run) {
  const conqueredIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const nextIsland = ISLAND_LIST[run.islandIndex + 1];
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const isEggheadChronicle = conqueredIsland.id === 'egghead';

  const bountyReport = isMarineChronicle ? { alreadyAwarded: true, awards: [] } : awardIslandBounties(run, run.islandIndex);
  const itemReport = awardIslandClearReward(run, run.islandIndex);
  if (!bountyReport.alreadyAwarded || !itemReport.alreadyAwarded) {
    saveRun(run);
  }
  const historyEntry = run.bountyHistory?.find((h) => h.islandIndex === run.islandIndex) || bountyReport;
  const awards = historyEntry?.awards || [];
  const rewardItemId = itemReport?.itemId || 'elixir_reanimacao';
  const rewardItem = CONSUMABLES[rewardItemId] || null;
  const prevTotalBounty = Math.max(0, (run.bounty || 0) - awards.reduce((s, a) => s + (a.delta || 0), 0));

  let ceremonyHtml = '';
  if (isMarineChronicle) {
    const rank = getMarineRankForRenown(run.marineRenown || 0);
    const nextRank = getNextMarineRank(run.marineRenown || 0);
    const renown = Math.round(run.marineRenown || 0);
    const prevFloor = rank.minRenown || 0;
    const progressPct = nextRank
      ? Math.min(100, Math.round(((renown - prevFloor) / Math.max(1, nextRank.minRenown - prevFloor)) * 100))
      : 100;
    const capturesCount = (run.capturedPirates || []).length;
    ceremonyHtml = `
      <section class="marine-record-banner pixel-panel">
        <div class="marine-record-meta">
          <span class="marine-record-kicker">⚖ PACIFICAÇÃO CONCLUÍDA</span>
          <h2>${esc(conqueredIsland.name)} sob proteção da Marinha</h2>
          <div class="marine-record-rank-row">
            <strong>Patente: ${esc(rank.title)}</strong>
            <span class="marine-bonus-tag">+${Math.round((rank.statBonusPct || 0) * 100)}% Todos Atributos</span>
          </div>
          <div class="marine-renown-bar-wrap">
            <div class="marine-renown-bar" style="width:${progressPct}%"></div>
          </div>
          <small>${nextRank ? `Renome: ${renown} / ${nextRank.minRenown} para ${nextRank.title}` : `Patente Máxima · Renome: ${renown}`} · Piratas Capturados: ${capturesCount}</small>
        </div>
      </section>
    `;
  } else {
    const awardsHtml = awards.map((a, idx) => {
      const tpl = CREW_POOL[a.charId];
      return renderWantedPosterHtml({
        name: a.name,
        bounty: a.newBounty,
        oldBounty: a.oldBounty,
        imageUrl: tpl?.images?.full || tpl?.images?.thumb,
        type: tpl?.type,
        animate: true,
        compact: true,
        staggerIdx: idx
      });
    }).join('');
    ceremonyHtml = `
      <section class="wanted-ceremony-box">
        <div class="wanted-ceremony-head">
          <h2>Recompensas</h2>
          <span class="wanted-total-pill">Total: <strong data-bounty-from="${prevTotalBounty}" data-bounty-to="${run.bounty || 0}">${esc(formatBounty(prevTotalBounty))}</strong></span>
        </div>
        <div class="wanted-ceremony-posters">${awardsHtml}</div>
      </section>
    `;
  }

  const imuPrepBannerHtml = isEggheadChronicle ? `
    <section class="imu-record-banner is-prep pixel-panel">
      <div class="imu-record-kicker">👑 DESAFIO FINAL LIBERADO — TRONO VAZIO</div>
      <h2 class="imu-record-title">O Soberano do Mundo aguarda todo o seu bando!</h2>
      <p class="imu-record-desc">
        <strong>Todos os ${(run.crew?.length || 0) + (run.bench?.length || 0)} tripulantes</strong> (titulares e reservas) lutarão juntos com HP cheio contra <strong>Imu</strong> (50.000.000 HP). O objetivo é sobreviver e causar o máximo de dano possível para o Ranking Global!
      </p>
    </section>
  ` : '';

  container.innerHTML = `
    <div class="victory-screen">
      <div class="victory-card pixel-panel">
        <div class="victory-kicker">${isMarineChronicle ? 'Ilha Pacificada!' : 'Ilha Conquistada!'}</div>
        <h1 class="pixel-yellow-title">${esc(conqueredIsland.name)} ${isMarineChronicle ? 'Assegurada!' : 'Libertada!'}</h1>

        ${ceremonyHtml}

        ${imuPrepBannerHtml}

        <section class="island-bonus-section stagger-item" style="--stagger-idx:${awards.length + 1}">
          <div class="bonus-claimed-box">
            <span class="bonus-claimed-badge">Espólio</span>
            ${rewardItem ? `
              <div class="island-reward-item-row">
                ${itemIconHtml('consumable', rewardItem.id, 34)}
                <div>
                  <strong>${esc(rewardItem.name)} (+1)</strong>
                  <p class="muted-note">${esc(rewardItem.shortEffect)}</p>
                </div>
              </div>
            ` : `<strong>+1 Suprimento Raro</strong>`}
          </div>
        </section>

        <div class="victory-shipyard-wrap">
          ${renderShipyardPanel(run, { title: 'Estaleiro do Porto' })}
        </div>

        <div class="victory-footer-cta">
          ${isEggheadChronicle ? `
            <button type="button" class="btn btn-gold imu-launch-cta" data-launch-imu-raid="1">
              👑 ENFRENTAR IMU — TODO O BANDO!
            </button>
            <button type="button" class="btn btn-secondary" data-next-island="1">
              ${run.mode === 'chronicle' ? 'Preparar na Carta Náutica' : 'Concluir Campanha'}
            </button>
          ` : `
            <button type="button" class="btn btn-gold" data-next-island="1">
              ${run.mode === 'chronicle' ? 'Voltar à Carta Náutica!' : `Navegar para ${esc(nextIsland?.name || 'a Próxima Ilha')}!`}
            </button>
          `}
        </div>
      </div>
    </div>
  `;

  if (!isMarineChronicle) {
    animateBountyCounters(container, 1250);
  }

  bindShipyardEvents(container, run, (msg) => {
    saveRun(run);
    if (msg) showToast(msg, 'success');
    render();
  });

  container.querySelector('[data-launch-imu-raid]')?.addEventListener('click', () => {
    launchImuRaid();
  });

  container.querySelector('[data-next-island]')?.addEventListener('click', () => {
    playClick();
    if (run.mode === 'chronicle') {
      const worldRes = markWorldIslandConquered(run, conqueredIsland.id);
      saveRun(run);
      if (worldRes.victory && !worldRes.readyForImu) {
        recordRunToBountyRank(run);
        saveRun(run);
        appState.screen = 'campaign_victory';
      } else {
        appState.worldSeaId = WORLD_NODES[conqueredIsland.id]?.sea || 'east_blue';
        appState.selectedWorldIslandId = conqueredIsland.id;
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.screen = 'world_map';
        if (worldRes.readyForImu) {
          showToast('Imu desbloqueado! Prepare seu bando e clique em Enfrentar Imu na Carta Náutica.', 'success');
        } else if (worldRes.unlockedSeas?.length) {
          showToast('Novo Mar desbloqueado na Carta Náutica!', 'success');
        }
      }
      render();
      return;
    }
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

function renderOnePieceEndingView(container, run) {
  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const fireworksHtml = Array.from({ length: 12 }, (_, i) => {
    const left = 8 + ((i * 19) % 84);
    const top = 8 + ((i * 23) % 44);
    const delay = ((i * 0.28) % 2.4).toFixed(2);
    const colors = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const col = colors[i % colors.length];
    return `<span class="op-firework" style="left:${left}%;top:${top}%;--fw-delay:${delay}s;--fw-color:${col};"></span>`;
  }).join('');

  const crewJumpHtml = allCrew.map((m, idx) => {
    const tpl = CREW_POOL[m.charId];
    const imgUrl = m.charId === 'custom_hero'
      ? (run.protagonist?.avatarFull || tpl?.images?.full || tpl?.images?.thumb || '')
      : (tpl?.images?.full || tpl?.images?.thumb || '');
    const name = m.charId === 'custom_hero'
      ? (run.protagonist?.name || tpl?.shortName || 'Capitão')
      : (tpl?.shortName || m.charId);
    const delay = (idx * 0.09).toFixed(2);
    return `
      <div class="op-celebrate-unit" style="--jump-delay:${delay}s;">
        <img class="op-celebrate-sprite pixel-art" src="${esc(imgUrl)}" alt="${esc(name)}" />
        <span class="op-celebrate-name">${esc(name)}</span>
      </div>
    `;
  }).join('');

  const closedChestSvg = `
    <svg viewBox="0 0 96 80" width="128" height="108" class="op-chest-svg" aria-hidden="true">
      <rect x="10" y="22" width="76" height="48" rx="6" fill="#78350f" stroke="#101014" stroke-width="4"/>
      <path d="M10 34 Q48 10 86 34 L86 42 L10 42 Z" fill="#b45309" stroke="#101014" stroke-width="4"/>
      <rect x="10" y="40" width="76" height="8" fill="#facc15" stroke="#101014" stroke-width="3"/>
      <rect x="20" y="22" width="8" height="48" fill="#facc15" stroke="#101014" stroke-width="2.5"/>
      <rect x="68" y="22" width="8" height="48" fill="#facc15" stroke="#101014" stroke-width="2.5"/>
      <rect x="41" y="37" width="14" height="16" rx="3" fill="#fde047" stroke="#101014" stroke-width="3"/>
      <circle cx="48" cy="44" r="2.5" fill="#101014"/>
    </svg>
  `;

  const openChestSvg = `
    <svg viewBox="0 0 96 92" width="136" height="128" class="op-chest-svg is-open" aria-hidden="true">
      <ellipse cx="48" cy="42" rx="38" ry="22" fill="rgba(253, 224, 71, 0.45)"/>
      <path d="M12 24 Q48 4 84 24 L80 42 L16 42 Z" fill="#b45309" stroke="#101014" stroke-width="4"/>
      <rect x="10" y="40" width="76" height="44" rx="5" fill="#78350f" stroke="#101014" stroke-width="4"/>
      <rect x="16" y="34" width="64" height="12" rx="4" fill="#fde047"/>
      <circle cx="34" cy="36" r="5" fill="#fb7185" stroke="#101014" stroke-width="2"/>
      <circle cx="48" cy="33" r="6" fill="#38bdf8" stroke="#101014" stroke-width="2"/>
      <circle cx="62" cy="36" r="5" fill="#4ade80" stroke="#101014" stroke-width="2"/>
      <rect x="10" y="40" width="76" height="8" fill="#facc15" stroke="#101014" stroke-width="3"/>
      <rect x="20" y="40" width="8" height="44" fill="#facc15" stroke="#101014" stroke-width="2.5"/>
      <rect x="68" y="40" width="8" height="44" fill="#facc15" stroke="#101014" stroke-width="2.5"/>
    </svg>
  `;

  container.innerHTML = `
    <div class="one-piece-ending-screen">
      <div class="op-fireworks-layer" aria-hidden="true">${fireworksHtml}</div>
      <div class="op-ending-card pixel-panel">
        <div class="op-congrats-kicker">🎆 PARABÉNS! IMU FOI DERROTADO! 🎆</div>
        <h1 class="op-title-huge">VOCÊ ENCONTROU O ONE PIECE!</h1>
        <p class="op-subtitle">Todo o bando celebra a maior conquista da história dos mares!</p>

        <div class="op-celebrate-crew">${crewJumpHtml}</div>

        <div class="op-chest-stage" data-role="chest-stage">
          <div class="op-chest-visual" data-role="chest-visual">${closedChestSvg}</div>
          <div class="op-chest-actions" data-role="chest-actions">
            <button type="button" class="btn btn-gold op-open-chest-btn" data-open-one-piece="1">
              🔓 Abrir o Baú do One Piece
            </button>
          </div>
          <div class="op-revelation is-hidden" data-role="chest-revelation">
            <div class="op-revelation-quote">
              “O verdadeiro <strong>One Piece</strong> é perceber que você gastou tempo demais nesse jogo do que deveria e está na hora de dizer adeus…”
            </div>
            <div class="op-revelation-heart">
              “E perceber que o que importa é que as coisas difíceis te tornaram alguém mais forte do que você era, e nem sempre vale tanto a pena sofrer. Amém.”
            </div>
            <button type="button" class="btn btn-gold" data-finish-ending="1" style="margin-top:14px;">
              Ver Resumo Final &amp; Ranking
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const openBtn = container.querySelector('[data-open-one-piece]');
  const chestVisual = container.querySelector('[data-role="chest-visual"]');
  const chestActions = container.querySelector('[data-role="chest-actions"]');
  const revelation = container.querySelector('[data-role="chest-revelation"]');
  const finishBtn = container.querySelector('[data-finish-ending]');

  openBtn?.addEventListener('click', () => {
    playSpecial();
    if (chestVisual) chestVisual.innerHTML = openChestSvg;
    if (chestActions) chestActions.classList.add('is-hidden');
    if (revelation) revelation.classList.remove('is-hidden');
  });

  finishBtn?.addEventListener('click', () => {
    playClick();
    appState.rankBoardTab = 'imu';
    appState.screen = 'campaign_victory';
    render();
  });
}

function renderCampaignVictoryView(container, run) {
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  if (!isMarineChronicle) {
    awardIslandBounties(run, run.islandIndex);
  }
  const rankList = recordRunToBountyRank(run);
  const imuRankList = run.imuRecord ? recordRunToImuRank(run) : loadImuRank();
  saveRun(run);

  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const captain = run.crew?.[0] || allCrew[0];
  const capTpl = captain ? CREW_POOL[captain.charId] : null;
  const crewTitle = isMarineChronicle
    ? `Divisão de ${capTpl?.shortName || 'Oficiais'}`
    : capTpl?.id === 'luffy'
      ? 'Bando do Chapéu de Palha'
      : `Bando de ${capTpl?.shortName || 'Piratas'}`;
  const mvp = getRunMvpInfo(allCrew);

  const finalIslandName = ISLAND_LIST[ISLAND_LIST.length - 1]?.name || 'Egghead';
  const totalConquered = run.mode === 'chronicle' ? (run.world?.completedIslandIds?.length || 0) : ISLAND_LIST.length;
  const marineRank = isMarineChronicle ? getMarineRankForRenown(run.marineRenown || 0) : null;
  const imuRec = run.imuRecord || null;

  const imuRecordBannerHtml = imuRec ? `
    <section class="imu-record-banner pixel-panel">
      <div class="imu-record-kicker">👑 RECORDE DA RAID — IMU</div>
      <div class="imu-record-main">
        <div class="imu-record-dmg">${esc(formatNumber(imuRec.damageDealt || 0))} <small>de dano total</small></div>
        <div class="imu-record-meta">
          <span>⏱ ${imuRec.turnsSurvived || 1} turnos resistidos</span>
          <span>❤ ${(typeof imuRec.imuHpPctLeft === 'number' ? imuRec.imuHpPctLeft : 100).toFixed(2)}% HP restante</span>
          ${imuRec.defeatedImu ? `<span class="rank-status-pill is-champion">Lendário: Imu Derrotado!</span>` : ''}
        </div>
      </div>
    </section>
  ` : '';

  const summaryBannerHtml = isMarineChronicle
    ? `
      <div class="wanted-crew-total-banner">
        <div>
          <span class="wanted-total-kicker">⚖ COMENDA OFICIAL DA MARINHA</span>
          <strong>Patente Final: ${esc(marineRank?.title || 'Recruta')}</strong>
        </div>
        <div class="wanted-total-amount">${Math.round(run.marineRenown || 0)} Renome</div>
      </div>
    `
    : `
      <div class="wanted-crew-total-banner">
        <div>
          <span class="wanted-total-kicker">${esc(crewTitle)}</span>
          <strong>Recompensa Total do Bando</strong>
        </div>
        <div class="wanted-total-amount">${esc(formatBounty(run.bounty))}</div>
      </div>
    `;

  const postersSectionHtml = isMarineChronicle
    ? `
      <div class="campaign-posters-section">
        <h3>Registro de Pacificação</h3>
        <p class="muted-note">Total de ${esc((run.capturedPirates || []).length)} piratas capturados e entregues à Justiça Mundial.</p>
      </div>
    `
    : `
      <div class="campaign-posters-section">
        <h3>Cartazes (${allCrew.length})</h3>
        <div class="wanted-posters-grid">${allCrew.map((m) => {
          const tpl = CREW_POOL[m.charId];
          return renderWantedPosterHtml({
            name: tpl?.shortName || m.charId,
            bounty: m.bounty,
            imageUrl: tpl?.images?.full || tpl?.images?.thumb,
            type: tpl?.type,
            compact: true
          });
        }).join('')}</div>
      </div>
    `;

  container.innerHTML = `
    <div class="victory-screen campaign-victory-screen">
      <div class="campaign-hero-card pixel-panel">
        <div class="victory-kicker">${imuRec ? 'Raid Final Concluída' : 'Campanha Completa'}</div>
        <h1 class="pixel-yellow-title">${imuRec ? 'Confronto Contra Imu Registrado!' : `Vitória até ${esc(finalIslandName)}!`}</h1>
        <p class="victory-desc">
          ${isMarineChronicle
            ? `De Shells Town até ${esc(finalIslandName)}, os mares foram pacificados pela ${esc(crewTitle)}!`
            : `De Shells Town até ${esc(finalIslandName)}, todos os mares se curvaram diante do ${esc(crewTitle)}!`}
        </p>

        ${imuRecordBannerHtml}

        ${renderCrewGroupStageHtml(allCrew)}

        ${summaryBannerHtml}

        <div class="campaign-stats-grid">
          <div class="stat-tile"><span>MVP (Maior Dano)</span><strong>${esc(mvp.name)} (${esc(formatNumber(mvp.damage))})</strong></div>
          <div class="stat-tile"><span>Adversários Vencidos</span><strong>${run.stats?.enemiesDefeated || 0} (${run.stats?.battlesWon || 0} lutas)</strong></div>
          <div class="stat-tile"><span>Ilhas Conquistadas</span><strong>${totalConquered}/${ISLAND_LIST.length}</strong></div>
          <div class="stat-tile"><span>Berries</span><strong>${esc(formatBerries(run.berries))}</strong></div>
        </div>

        ${postersSectionHtml}

        <div class="victory-actions-row">
          <button type="button" class="btn btn-secondary" data-export-run-png="1">
            Exportar Imagem da Run (PNG)
          </button>
          <button type="button" class="btn btn-gold" data-campaign-restart="1">
            Nova Aventura
          </button>
        </div>
      </div>

      ${renderGlobalRankBoard(rankList, imuRankList, run.runId, appState.rankBoardTab)}
    </div>
  `;

  bindExportRunButton(container, run);
  hydrateGroupStageSprites(container);
  bindRankBoardTabs(container, () => render());

  container.querySelector('[data-campaign-restart]')?.addEventListener('click', () => {
    playClick();
    if (run.mode === 'chronicle') {
      clearChronicleRun();
    } else {
      clearSavedRun();
    }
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
  const imuRankList = loadImuRank();
  const reachedIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const mvp = getRunMvpInfo(allCrew);
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const marineRank = isMarineChronicle ? getMarineRankForRenown(run.marineRenown || 0) : null;

  container.innerHTML = `
    <div class="victory-screen campaign-victory-screen">
      <div class="victory-card defeat-end-card pixel-panel">
        <div class="victory-kicker defeat-kicker">Fim da Viagem</div>
        <h1 class="pixel-yellow-title">Derrota em ${esc(reachedIsland.name)}</h1>
        <p class="victory-desc">
          ${isMarineChronicle
            ? `Sua divisão lutou bravamente, alcançou a patente de <strong>${esc(marineRank?.title || 'Recruta')}</strong> (${Math.round(run.marineRenown || 0)} Renome) e defendeu a Justiça nos mares.`
            : `Seu bando lutou bravamente, alcançou <strong>${esc(formatBounty(run.bounty))}</strong> de recompensa e deixou sua marca nos mares.`}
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

      ${renderGlobalRankBoard(rankList, imuRankList, run.runId, appState.rankBoardTab)}
    </div>
  `;

  bindExportRunButton(container, run);
  hydrateGroupStageSprites(container);
  bindRankBoardTabs(container, () => render());

  container.querySelector('[data-defeat-home]')?.addEventListener('click', () => {
    playClick();
    if (run.mode === 'chronicle') {
      clearChronicleRun();
    } else {
      clearSavedRun();
    }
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
  const rawIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const island = isMarineChronicle ? getMarineSanitizedIsland(rawIsland) : rawIsland;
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
      const fallbackCommon = isMarineChronicle ? ['mountain_bandit', 'buggy_thug'] : ['marine_fist', 'marine_sword'];
      enemyIds = [...(pool[Math.floor(Math.random() * pool.length)] || fallbackCommon)];
    }
    node.payload.enemyIds = enemyIds;
    saveRun(run);
  }

  const tier = tierOverride || node.payload.tier || (node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'common');
  const effectiveIslandIdx = run.mode === 'chronicle' && typeof run.map?.effectiveIslandIndex === 'number'
    ? run.map.effectiveIslandIndex
    : run.islandIndex;
  const revisitCount = run.mode === 'chronicle' ? (run.map?.revisitCount || 0) : 0;
  const bossId = node.payload?.bossId || island.bossId || null;
  appState.activeNodeId = node.id;
  appState.activeBattle = createBattleState(run, enemyIds, { tier, islandIndex: effectiveIslandIdx, revisitCount, bossId });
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
    appState.tailorTryItemId = null;
    appState.tailorTryMap = {};
    appState.tailorShowColors = false;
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
        if (appState.run?.mode === 'chronicle') {
          clearChronicleRun();
        } else {
          clearSavedRun();
        }
        appState.run = null;
        appState.activeModal = null;
        appState.activeNodeId = null;
        appState.activeBattle = null;
        appState.selectedNodeId = null;
        appState.tailorTryItemId = null;
        appState.tailorTryMap = {};
        appState.tailorShowColors = false;
        appState.homeStep = 'modes';
        appState.screen = 'home';
        render();
      }
    });
  });
}

function renderActiveModal(modalLayer, run) {
  if (!modalLayer) return;
  if (!appState.activeModal || !['map', 'world_map'].includes(appState.screen)) {
    modalLayer.innerHTML = '';
    return;
  }

  const prevBody = modalLayer.querySelector('.game-modal-body');
  const prevScroll = prevBody ? prevBody.scrollTop : 0;
  const modalKind = appState.activeModal;
  const totalCrew = getTotalCrewCount(run);
  const shipCap = getShipSpec(run).maxCrew;
  const bagCount = getBagTotalCount(run);
  const modalTitle = modalKind === 'crew'
    ? `Bando ${totalCrew}/${shipCap}`
    : modalKind === 'wanted'
      ? (run.mode === 'chronicle' && run.faction === 'marine' ? 'Comenda da Marinha' : 'Cartazes WANTED')
      : modalKind === 'wardrobe'
        ? 'Guarda-Roupa & Estilo'
        : `Bolsa (${bagCount})`;
  const modalIcon = modalKind === 'crew' || modalKind === 'wardrobe' ? 'crew' : modalKind === 'wanted' ? 'wanted' : 'bag';

  modalLayer.innerHTML = `
    <div class="game-modal-backdrop" data-close-game-modal="1">
      <div class="game-modal-dialog pixel-panel" role="dialog" aria-modal="true" aria-label="${esc(modalTitle)}">
        <header class="game-modal-header">
          <div class="game-modal-title-chip">
            ${iconSvg(modalIcon, 16)}
            <span>${esc(modalTitle)}</span>
          </div>
          <button type="button" class="modal-close-x" data-close-game-modal="1" aria-label="Fechar modal">&times;</button>
        </header>
        <div class="game-modal-body"></div>
      </div>
    </div>
  `;

  const bodyEl = modalLayer.querySelector('.game-modal-body');
  if (modalKind === 'crew') {
    renderCrewView(bodyEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onOpenWardrobe: () => {
        appState.activeModal = 'wardrobe';
        render();
      }
    });
  } else if (modalKind === 'wanted') {
    renderWantedView(bodyEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render()
    });
  } else if (modalKind === 'wardrobe') {
    renderWardrobeModal(bodyEl, run, appState, {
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
}

function render() {
  cleanupBattleController();

  const effectiveScreen = appState.screen === 'creator'
    ? 'creator'
    : (!appState.run || appState.screen === 'home' ? 'home' : appState.screen);
  const screenChanged = effectiveScreen !== lastRenderedScreen;
  lastRenderedScreen = effectiveScreen;

  if (appState.screen === 'creator') {
    appState.activeModal = null;
    const prevScroll = appRoot.querySelector('.creator-step-body')?.scrollTop || 0;
    const prevWinY = !screenChanged ? window.scrollY : 0;
    const paneKey = `${appState.creatorDraft.activeTab || 'faction'}|${appState.creatorDraft.hairSubTab || 'hair'}|${appState.creatorDraft.styleSubTab || 'top'}`;
    const samePane = !screenChanged && paneKey === lastCreatorPaneKey;
    lastCreatorPaneKey = paneKey;
    appRoot.innerHTML = `<main class="app-main"></main>`;
    const mainEl = appRoot.querySelector('.app-main');
    renderCharacterCreatorView(mainEl, appState.creatorDraft, {
      onRefresh: () => render(),
      onBack: () => {
        appState.screen = 'home';
        appState.homeStep = 'modes';
        render();
      },
      onStart: (protagonist, avatarImages) => {
        const newRun = createNewRun('custom_hero', Math.random, {
          mode: 'chronicle',
          protagonist,
          avatarImages
        });
        saveRun(newRun);
        appState.run = newRun;
        appState.homeStep = 'modes';
        appState.worldSeaId = newRun.world?.currentSea || 'east_blue';
        appState.selectedWorldIslandId = newRun.world?.currentIslandId || 'shells_town';
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.activeBattle = null;
        appState.activeModal = null;
        appState.portTailorNode = null;
        appState.portTailorReturnToWorld = false;
        appState.tailorTryItemId = null;
        appState.tailorTryMap = {};
        appState.tailorShowColors = false;
        appState.screen = 'world_map';
        render();
      }
    });
    const nextStepBody = appRoot.querySelector('.creator-step-body');
    if (nextStepBody && samePane && prevScroll > 0) {
      nextStepBody.scrollTop = prevScroll;
    }
    if (samePane && prevWinY > 0) {
      window.scrollTo({ top: prevWinY, left: 0, behavior: 'instant' });
    }
    if (screenChanged) resetViewportScroll();
    return;
  }
  lastCreatorPaneKey = null;

  if (!appState.run || appState.screen === 'home') {
    appState.activeModal = null;
    appRoot.innerHTML = `<main class="app-main"></main>`;
    const mainEl = appRoot.querySelector('.app-main');
    renderHomeView(mainEl);
    bindTopBarEvents();
    if (screenChanged) resetViewportScroll();
    return;
  }

  const prevModalScroll = appRoot.querySelector('.game-modal-body')?.scrollTop || 0;
  const prevLeftScroll = appRoot.querySelector('.map-sidebar-left')?.scrollTop || 0;
  const prevRightScroll = appRoot.querySelector('.map-sidebar-right')?.scrollTop || 0;
  const prevWinY = !screenChanged ? window.scrollY : 0;
  const prevTailorCatScroll = !screenChanged ? (appRoot.querySelector('.tailor-cat-bar')?.scrollLeft || 0) : 0;
  const prevWardrobeCatScroll = !screenChanged ? (appRoot.querySelector('.wardrobe-cat-bar')?.scrollLeft || 0) : 0;
  const sameWardrobeTab = appState.activeModal === 'wardrobe' && appState.wardrobeTab === lastWardrobeTab;
  lastWardrobeTab = appState.activeModal === 'wardrobe' ? appState.wardrobeTab : null;
  const run = appState.run;
  const showBar = !['world_map', 'island_victory', 'campaign_victory', 'run_defeat'].includes(appState.screen);
  appRoot.innerHTML = `
    ${showBar ? renderTopBar() : ''}
    <main class="app-main"></main>
    <div id="game-modal-layer"></div>
    <div id="detail-modal-layer"></div>
  `;
  bindTopBarEvents();
  if (screenChanged) resetViewportScroll();

  const mainEl = appRoot.querySelector('.app-main');
  const modalLayer = appRoot.querySelector('#game-modal-layer');
  const detailModalLayer = appRoot.querySelector('#detail-modal-layer');

  if (appState.screen === 'world_map') {
    renderWorldMapView(mainEl, run, appState, {
      onRefresh: () => render(),
      onSailIsland: (islandId) => {
        if (
          islandId === run.world?.currentIslandId
          && !(run.world?.completedIslandIds || []).includes(islandId)
          && run.map
          && ISLAND_LIST[run.map.islandIndex]?.id === islandId
        ) {
          appState.selectedNodeId = null;
          appState.activeNodeId = null;
          appState.screen = 'map';
          render();
          return;
        }
        const res = travelToWorldIsland(run, islandId);
        if (!res.ok) {
          showToast(res.reason || 'Rota bloqueada.', 'error');
          return;
        }
        saveRun(run);
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.portTailorNode = null;
        appState.portTailorReturnToWorld = false;
        appState.screen = 'map';
        render();
      },
      onOpenPortTailor: (islandId) => {
        appState.portTailorNode = { id: 'port_tailor_' + islandId, type: 'shop', payload: { islandId } };
        appState.portTailorReturnToWorld = true;
        appState.tailorTryItemId = null;
        appState.tailorTryMap = {};
        appState.tailorShowColors = false;
        appState.shopTab = 'wardrobe';
        appState.activeModal = null;
        appState.screen = 'shop';
        render();
      },
      onOpenModal: (kind) => {
        appState.activeModal = appState.activeModal === kind ? null : kind;
        render();
      },
      onOpenWardrobe: () => {
        appState.activeModal = 'wardrobe';
        render();
      },
      onLaunchImuRaid: () => {
        launchImuRaid();
      },
      onGoHome: () => {
        saveRun(run);
        appState.activeModal = null;
        appState.selectedCrewUid = null;
        appState.selectedBagSlot = null;
        appState.homeStep = 'modes';
        appState.screen = 'home';
        render();
      }
    });
    renderActiveModal(modalLayer, run);
    if (appState.selectedCrewUid) {
      renderCrewDetailModal(detailModalLayer, run, appState, {
        onSave: () => saveRun(run),
        onRefresh: () => render(),
        onOpenWardrobe: () => {
          appState.selectedCrewUid = null;
          appState.activeModal = 'wardrobe';
          render();
        }
      });
    } else if (appState.selectedBagSlot) {
      renderBagDetailModal(detailModalLayer, run, appState, {
        onSave: () => saveRun(run),
        onRefresh: () => render()
      });
    }
    const newModalBody = modalLayer?.querySelector('.game-modal-body');
    if (newModalBody && prevModalScroll > 0 && (appState.activeModal !== 'wardrobe' || sameWardrobeTab)) {
      newModalBody.scrollTop = prevModalScroll;
    }
    const newWdCatBar = modalLayer?.querySelector('.wardrobe-cat-bar');
    if (newWdCatBar && prevWardrobeCatScroll > 0) {
      newWdCatBar.scrollLeft = prevWardrobeCatScroll;
    }
    return;
  }

  if (appState.screen === 'map') {
    renderMapView(mainEl, run, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onSelectNode: () => {
        playClick();
        render();
      },
      onEnterNode: (nodeId) => enterMapNode(nodeId),
      onOpenWorldMap: () => {
        playClick();
        saveRun(run);
        appState.activeModal = null;
        appState.selectedNodeId = null;
        appState.worldSeaId = WORLD_NODES[run.world?.currentIslandId]?.sea || appState.worldSeaId || 'east_blue';
        appState.selectedWorldIslandId = run.world?.currentIslandId || appState.selectedWorldIslandId;
        appState.screen = 'world_map';
        render();
      },
      onOpenCrew: () => {
        playClick();
        if (appState.crewTab !== 'ship') appState.crewTab = 'combat';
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
        appState.activeModal = 'wanted';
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
        onRefresh: () => render(),
        onOpenWardrobe: () => {
          appState.selectedCrewUid = null;
          appState.activeModal = 'wardrobe';
          render();
        }
      });
    } else if (appState.selectedBagSlot) {
      renderBagDetailModal(detailModalLayer, run, appState, {
        onSave: () => saveRun(run),
        onRefresh: () => render()
      });
    }
    const newModalBody = modalLayer?.querySelector('.game-modal-body');
    if (newModalBody && prevModalScroll > 0 && (appState.activeModal !== 'wardrobe' || sameWardrobeTab)) {
      newModalBody.scrollTop = prevModalScroll;
    }
    const newWdCatBar = modalLayer?.querySelector('.wardrobe-cat-bar');
    if (newWdCatBar && prevWardrobeCatScroll > 0) {
      newWdCatBar.scrollLeft = prevWardrobeCatScroll;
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
          const removedName = CREW_POOL[res.replaced?.charId]?.shortName || 'tripulante';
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
        if (!appState.activeBattle?.isImuRaid && node) {
          completeNodeAndSave(run, node, saveRun);
        } else {
          saveRun(run);
        }
      },
      onDefeatSync: () => {
        saveRun(run);
      },
      onFinish: (isVictory, isBoss) => {
        const wasImuRaid = Boolean(appState.activeBattle?.isImuRaid);
        appState.activeBattle = null;
        appState.selectedNodeId = null;
        if (wasImuRaid) {
          run.status = 'victory';
          recordRunToImuRank(run);
          recordRunToBountyRank(run);
          saveRun(run);
          appState.activeNodeId = null;
          appState.rankBoardTab = 'imu';
          appState.screen = run.imuRecord?.defeatedImu ? 'one_piece_ending' : 'campaign_victory';
          render();
          return;
        }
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
          if (run.mode === 'chronicle') {
            const curIsland = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
            if (curIsland?.id === 'egghead') {
              markWorldIslandConquered(run, curIsland.id);
              saveRun(run);
            }
            appState.islandBonusMode = null;
            appState.screen = 'island_victory';
            render();
            return;
          }
          if (run.islandIndex >= ISLAND_LIST.length - 1) {
            awardIslandBounties(run, run.islandIndex);
            run.eggheadCleared = true;
            saveRun(run);
            appState.islandBonusMode = null;
            appState.screen = 'island_victory';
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
    const node = appState.portTailorReturnToWorld ? appState.portTailorNode : getActiveNode();
    renderShopView(mainEl, run, node, appState, {
      onSave: () => saveRun(run),
      onRefresh: () => render(),
      onCompleteShop: () => {
        if (appState.portTailorReturnToWorld) {
          appState.portTailorReturnToWorld = false;
          appState.portTailorNode = null;
          appState.tailorTryItemId = null;
          appState.tailorTryMap = {};
          appState.tailorShowColors = false;
          saveRun(run);
          appState.screen = 'world_map';
          render();
          return;
        }
        completeNodeAndSave(run, node, saveRun);
        appState.tailorTryItemId = null;
        appState.tailorTryMap = {};
        appState.tailorShowColors = false;
        appState.selectedNodeId = null;
        appState.activeNodeId = null;
        appState.screen = 'map';
        render();
      }
    });
    const newTailorCatBar = mainEl?.querySelector('.tailor-cat-bar');
    if (newTailorCatBar && prevTailorCatScroll > 0) {
      newTailorCatBar.scrollLeft = prevTailorCatScroll;
    }
    if (!screenChanged && prevWinY > 0) {
      window.scrollTo({ top: prevWinY, left: 0, behavior: 'instant' });
    }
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

  if (appState.screen === 'one_piece_ending') {
    renderOnePieceEndingView(mainEl, run);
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
      } else if (appState.screen === 'creator') {
        playClick();
        appState.screen = 'home';
        appState.homeStep = 'modes';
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
