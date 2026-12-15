import { CREW_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import { SHIP_STATIONS } from '../data/ships.js';
import {
  MAX_ACTIVE_CREW,
  FRONT_LINE_SIZE,
  BACK_LINE_SIZE,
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
  getShipStationBonuses,
  assignBenchToStation,
  swapCrewMember,
  moveToActive,
  moveToBench,
  useConsumableOutOfBattle,
  getMemberActiveSpecial,
  getNextMoveUpgrade,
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
  iconSvg,
  itemIconHtml,
  figureheadSvg,
  synergyIconSvg,
  showToast
} from './helpers.js';

function getHpClass(ratio) {
  if (ratio > 0.5) return 'hp-high';
  if (ratio > 0.25) return 'hp-mid';
  return 'hp-low';
}

export function renderCrewView(container, run, state, actions) {
  const activeTab = state.crewTab || 'roster';
  let swapSourceUid = state.swapSourceUid || null;
  let fruitPickerIndex = typeof state.fruitPickerIndex === 'number' ? state.fruitPickerIndex : null;
  let equipPickerIndex = typeof state.equipPickerIndex === 'number' ? state.equipPickerIndex : null;

  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const synergies = computeCrewSynergies(run.crew, run.bench);

  function renderRosterTab() {
    let selectedUid = state.selectedCrewUid || null;
    if (selectedUid && !allMembers.some((m) => m.uid === selectedUid)) {
      selectedUid = null;
      state.selectedCrewUid = null;
    }

    const renderMemberTile = (member, zone) => {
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

      return `
        <button
          type="button"
          class="crew-slot-tile ${isSelected ? 'is-selected' : ''} ${isSwapSource ? 'is-swap-selected' : ''}"
          draggable="true"
          data-crew-tile-uid="${esc(member.uid)}"
          data-member-zone="${esc(zone)}"
          data-drop-zone="${esc(zone)}"
          data-drop-uid="${esc(member.uid)}"
          title="${esc(backCap ? `${tpl?.name || member.charId}: ${backCap.detail}` : (tpl?.name || member.charId))}"
        >
          <span class="crew-tile-lvl">Nv.${member.level}</span>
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
          ${backCap ? `<span class="backline-cap-badge is-${esc(backCap.kind)}">${esc(backCap.label)}</span>` : ''}
          <div class="hp-bar-track hp-bar-xs">
            <div class="hp-bar-fill ${getHpClass(hpRatio)}" style="width:${Math.round(hpRatio * 100)}%"></div>
          </div>
        </button>
      `;
    };

    const frontCrew = (run.crew || []).slice(0, FRONT_LINE_SIZE);
    const backCrew = (run.crew || []).slice(FRONT_LINE_SIZE, MAX_ACTIVE_CREW);

    const renderEmptySquare = (zone, label) => `
      <div class="crew-slot-empty formation-square is-empty" data-drop-zone="${esc(zone)}">
        <span>${esc(label)}</span>
      </div>
    `;

    const backTilesHtml = backCrew.map((m) => renderMemberTile(m, 'back')).join('');
    const emptyBackCount = Math.max(0, BACK_LINE_SIZE - backCrew.length);
    const emptyBackSlotsHtml = Array.from({ length: emptyBackCount }, () => renderEmptySquare('back', '+ Trás')).join('');

    const frontTilesHtml = frontCrew.map((m) => renderMemberTile(m, 'front')).join('');
    const emptyFrontCount = Math.max(0, FRONT_LINE_SIZE - frontCrew.length);
    const emptyFrontSlotsHtml = Array.from({ length: emptyFrontCount }, () => renderEmptySquare('front', '+ Frente')).join('');

    const shipSpec = getShipSpec(run);
    const shipState = ensureShipState(run);
    const shipCapacity = getShipCapacity(run);
    const totalCrewCount = getTotalCrewCount(run);
    const shipBonuses = getShipStationBonuses(run);
    const shipDef = computeShipDefense(run);
    const hullHp = Math.max(0, Math.round(shipState?.hp ?? shipSpec.maxHullHp ?? 100));
    const hullMax = Math.max(1, Math.round(shipState?.maxHp ?? shipSpec.maxHullHp ?? 100));
    const hullPct = Math.round((hullHp / hullMax) * 100);
    const defPct = Math.round((shipDef.mitigationPct || 0) * 100);
    const unlockedStations = shipSpec.stations || [];
    const assignments = run.ship?.assignments || {};
    const assignedUidSet = new Set(unlockedStations.map((stId) => assignments[stId]).filter(Boolean));
    const unassignedBench = (run.bench || []).filter((m) => !assignedUidSet.has(m.uid));

    const benchTilesHtml = unassignedBench.length > 0
      ? unassignedBench.map((m) => renderMemberTile(m, 'bench')).join('')
      : `<div class="crew-drop-placeholder" data-drop-zone="bench" data-station-drop="neutral">Solte aqui para deixar no Convés (sem estação)</div>`;

    if (state.selectedCabinBuffId && !unlockedStations.includes(state.selectedCabinBuffId)) {
      state.selectedCabinBuffId = null;
    }

    const cabinsHtml = unlockedStations.map((stId) => {
      const st = SHIP_STATIONS[stId];
      if (!st) return '';
      const assignedUid = assignments[stId] || null;
      const assigned = assignedUid ? (run.bench || []).find((m) => m.uid === assignedUid) : null;
      const normR = (r) => String(r || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const memberRole = normR(CREW_POOL[assigned?.charId]?.role);
      const isActiveRole = Boolean(assigned && (st.preferredRoles || []).some((pr) => normR(pr) === memberRole));
      const roleHint = (st.preferredRoles || []).join('/');
      const buffStateCls = isActiveRole ? 'is-full' : assigned ? 'is-partial' : 'is-empty';
      const isBuffSelected = state.selectedCabinBuffId === stId;
      return `
        <div class="ship-cabin-card ${assigned ? 'has-member' : ''} ${isActiveRole ? 'is-synergy' : ''}" data-drop-zone="bench" data-station-drop="${esc(stId)}">
          <div class="ship-cabin-head">
            <span class="ship-cabin-name">${synergyIconSvg(st.iconKind, 15)}<span>${esc(st.name)}</span></span>
            <button
              type="button"
              class="cabin-buff-icon-btn ${buffStateCls} ${isBuffSelected ? 'is-active' : ''}"
              data-cabin-buff-id="${esc(stId)}"
              title="Ver buff da cabine ${esc(st.name)}"
              aria-label="Ver buff da cabine ${esc(st.name)}"
            >
              ${synergyIconSvg(st.iconKind, 13)}
              <span>${isActiveRole ? '100%' : assigned ? '45%' : '?'}</span>
            </button>
          </div>
          <div class="ship-cabin-slot">
            ${assigned
              ? renderMemberTile(assigned, 'bench')
              : `<div class="ship-cabin-empty" data-drop-zone="bench" data-station-drop="${esc(stId)}">Vaga (${esc(roleHint)})</div>`
            }
          </div>
        </div>
      `;
    }).join('');

    let cabinBuffTooltipHtml = '';
    if (state.selectedCabinBuffId && SHIP_STATIONS[state.selectedCabinBuffId]) {
      const st = SHIP_STATIONS[state.selectedCabinBuffId];
      const assignedUid = assignments[st.id] || null;
      const assigned = assignedUid ? (run.bench || []).find((m) => m.uid === assignedUid) : null;
      const assignedTpl = assigned ? CREW_POOL[assigned.charId] : null;
      const normR = (r) => String(r || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const memberRole = normR(assignedTpl?.role);
      const isFull = Boolean(assigned && (st.preferredRoles || []).some((pr) => normR(pr) === memberRole));
      const statusText = isFull
        ? `Ativo 100% (${assignedTpl?.shortName || assigned.charId} · ${assignedTpl?.role})`
        : assigned
          ? `Parcial 45% (${assignedTpl?.shortName || assigned.charId} · ideal: ${(st.preferredRoles || []).join('/')})`
          : `Cabine vazia (ideal: ${(st.preferredRoles || []).join('/')})`;
      cabinBuffTooltipHtml = `
        <div class="cabin-buff-tooltip synergy-tooltip-popover">
          <div class="synergy-head-row">
            <strong class="synergy-name">${esc(st.name)} — ${esc(st.shortBonus)}</strong>
            <span class="synergy-bench-badge">${esc(statusText)}</span>
          </div>
          <p class="synergy-desc">${esc(st.description || st.shortBonus)}</p>
        </div>
      `;
    }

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
              ${selectedSyn.fromBench ? `<span class="synergy-bench-badge">Ativa do Convés</span>` : ''}
            </div>
            <p class="synergy-desc">${esc(selectedSyn.description)}</p>
          </div>
        ` : `<p class="muted-note">Toque em um ícone para ver o bônus ativo.</p>`}
      `
      : `<p class="muted-note">Combine funções como Cozinheiro, Navegador, Médico, Atirador ou Espadachins para ativar bônus.</p>`;

    return `
      <div class="crew-roster-layout">
        <div class="crew-ship-strip">
          <div class="crew-ship-strip-left">
            <span class="crew-ship-fig">${figureheadSvg(run.ship?.figurehead || 'ram', 28)}</span>
            <div class="crew-ship-text">
              <strong>${esc(run.ship?.name || shipSpec.name)}</strong>
              <span class="crew-ship-meta">${esc(shipSpec.name)} · ${totalCrewCount}/${shipCapacity} vagas · Casco ${hullHp}/${hullMax}</span>
              <div class="ship-hull-bar" title="Integridade do casco: ${hullHp}/${hullMax} HP">
                <div class="ship-hull-fill ${getHpClass(hullHp / hullMax)}" style="width:${hullPct}%"></div>
              </div>
            </div>
          </div>
          <div class="crew-ship-strip-right">
            <button
              type="button"
              class="ship-defense-pill ${state.shipDefenseTipOpen ? 'is-active' : ''}"
              data-toggle-ship-defense-tip="1"
              title="Ver detalhes da Defesa do Navio"
            >
              ${iconSvg('shield', 13)}
              <span>${defPct}%</span>
            </button>
          </div>
        </div>

        ${state.shipDefenseTipOpen ? `
          <div class="synergy-tooltip-popover ship-defense-tooltip">
            <div class="synergy-head-row">
              <strong class="synergy-name">Defesa do Navio: ${esc(shipDef.statusLabel)} (-${defPct}% dano ao casco)</strong>
              <span class="synergy-bench-badge">Poder ${shipDef.defensePower}</span>
            </div>
            <p class="synergy-desc">
              Todos no navio (Cabines + Convés) defendem o casco após cada batalha.
              ${shipDef.defenders.length > 0
                ? `Defensores: ${shipDef.defenders.map((d) => `${esc(d.name)} (${d.power})`).join(', ')}.`
                : 'Sem piratas no navio: o casco recebe dano quase total!'}
              Se o casco quebrar (0 HP), você perde Berries, itens e pode perder um companheiro do navio.
            </p>
          </div>
        ` : ''}

        <p class="crew-roster-hint">
          ${swapSourceUid ? 'Toque em outro pirata para trocar.' : 'Arraste os quadrados entre Retaguarda (2) e Frente (3) ou toque para equipar.'}
        </p>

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

        ${unlockedStations.length > 0 ? `
          <section class="crew-section">
            <div class="section-heading-row">
              <h2 class="section-title">Cabines (${unlockedStations.length})</h2>
              <span class="muted-note">Toque no ícone de buff</span>
            </div>
            <div class="ship-cabins-grid">
              ${cabinsHtml}
            </div>
            ${cabinBuffTooltipHtml}
          </section>
        ` : ''}

        <section class="crew-section">
          <div class="section-heading-row">
            <h2 class="section-title">Convés (${(run.bench || []).length})</h2>
            <span class="muted-note">50% XP · Defendem o Navio</span>
          </div>
          <div class="crew-slots-grid crew-bench-grid ship-deck-neutral" data-drop-zone="bench" data-station-drop="neutral">
            ${benchTilesHtml}
          </div>
        </section>

        <section class="crew-section crew-synergies-box">
          <h2 class="section-title">Bônus do Bando (${synergies.length})</h2>
          ${synHtml}
        </section>
      </div>
    `;
  }

  function renderFruitsTab() {
    const bagFruits = run.bag?.fruits || [];
    if (bagFruits.length === 0) {
      return `
        <div class="pixel-panel empty-tab-box">
          <h2>Nenhuma Akuma no Mi na bolsa</h2>
          <p>Explore eventos no mar, derrote chefes de ilha ou visite o Mercado Negro para obter Akuma no Mi.</p>
        </div>
      `;
    }

    const cards = bagFruits.map((fruitId, idx) => {
      const fruit = FRUITS[fruitId];
      if (!fruit) return '';
      const isPicking = fruitPickerIndex === idx;

      const pickerHtml = isPicking ? `
        <div class="fruit-member-picker">
          <div class="picker-title">Escolha quem vai comer a ${esc(fruit.name)}:</div>
          <div class="picker-list">
            ${allMembers.map((m) => {
              const tpl = CREW_POOL[m.charId];
              const check = canEatFruit(m);
              const currentFruit = m.fruitId ? FRUITS[m.fruitId]?.name : null;
              return `
                <button
                  type="button"
                  class="picker-member-btn ${check.ok ? 'is-eligible' : 'is-blocked'}"
                  data-eat-fruit-idx="${idx}"
                  data-eat-member="${esc(m.uid)}"
                  ${check.ok ? '' : 'disabled'}
                >
                  <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
                  <div class="picker-info">
                    <strong>${esc(tpl?.name || m.charId)} (Nv.${m.level})</strong>
                    ${check.ok
                      ? `<span class="picker-ok">Slot Akuma no Mi Livre</span>`
                      : `<span class="picker-blocked-reason">${iconSvg('lock', 12)} Já possui Akuma no Mi (${esc(currentFruit)}). Regra fatal do mundo impede comer outra.</span>`
                    }
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : '';

      return `
        <article class="fruit-card pixel-panel">
          <div class="fruit-card-main">
            <div class="fruit-card-icon-wrap">${itemIconHtml('fruit', fruit.id, 48)}</div>
            <div class="fruit-card-info">
              <div class="fruit-card-head">
                <h3>${esc(fruit.name)}</h3>
                <span class="rarity-pill rarity-${esc(fruit.rarity.toLowerCase())}">${esc(fruit.rarity)}</span>
              </div>
              <div class="fruit-cat-line">${esc(fruit.category)} (${esc(fruit.ptName)})</div>
              <p class="fruit-effect-text">${esc(fruit.shortEffect)}</p>
              <div class="fruit-special-note">
                Especial: <strong>${esc(fruit.specialMove.name)}</strong> (${esc(getDmgKindLabel(fruit.specialMove.dmgKind))})
              </div>
            </div>
          </div>

          <div class="fruit-card-footer">
            <button type="button" class="btn btn-gold btn-sm" data-toggle-fruit-picker="${idx}">
              ${isPicking ? 'Fechar Seleção' : 'Comer'}
            </button>
          </div>
          ${pickerHtml}
        </article>
      `;
    }).join('');

    return `<div class="fruits-grid">${cards}</div>`;
  }

  function renderEquipTab() {
    const bagEquips = run.bag?.equips || [];

    const equippedRows = allMembers.map((m) => {
      const tpl = CREW_POOL[m.charId];
      const weapon = m.weaponId ? EQUIPMENTS[m.weaponId] : null;
      const armor = m.armorId ? EQUIPMENTS[m.armorId] : null;
      const weaponCompat = weapon ? getEquipCompatibility(m.charId, weapon) : null;
      const armorCompat = armor ? getEquipCompatibility(m.charId, armor) : null;
      return `
        <div class="equip-member-row pixel-panel">
          <div class="equip-member-left">
            <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
            <div>
              <div class="equip-member-title">
                <strong>${esc(tpl?.shortName || m.charId)} (Nv.${m.level})</strong>
                ${(weaponCompat === 'affinity' || armorCompat === 'affinity') ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
                ${weaponCompat === 'incompatible' ? `<span class="compat-badge is-incompatible">INCOMPATÍVEL</span>` : ''}
              </div>
              <div class="equip-slot-text">
                ${weapon
                  ? `<span class="equip-inline-line">${itemIconHtml('equipment', weapon.id, 24)}<span><strong>${esc(weapon.name)}</strong></span> <button type="button" class="btn btn-xs btn-secondary" data-unequip-uid="${esc(m.uid)}" data-unequip-slot="weapon">x</button></span>`
                  : '<span class="muted-tag">Sem Arma</span>'}
                ${armor
                  ? `<span class="equip-inline-line">${itemIconHtml('equipment', armor.id, 24)}<span><strong>${esc(armor.name)}</strong></span> <button type="button" class="btn btn-xs btn-secondary" data-unequip-uid="${esc(m.uid)}" data-unequip-slot="armor">x</button></span>`
                  : '<span class="muted-tag">Sem Vestimenta</span>'}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const bagHtml = bagEquips.length > 0
      ? bagEquips.map((equipId, idx) => {
          const eq = EQUIPMENTS[equipId];
          if (!eq) return '';
          const isPicking = equipPickerIndex === idx;
          return `
            <article class="equip-bag-card pixel-panel">
              <div class="equip-bag-top-row">
                ${itemIconHtml('equipment', equipId, 28)}
                <div class="equip-bag-title-wrap">
                  <div class="equip-card-head">
                    <h3>${esc(eq.name)}</h3>
                    <span class="rarity-pill rarity-${esc(eq.rarity.toLowerCase())}">${esc(eq.rarity)}</span>
                  </div>
                </div>
              </div>
              <p class="equip-effect">${esc(eq.shortEffect)}</p>
              ${eq.classBonusText ? `<div class="equip-affinity-note">${esc(eq.classBonusText)}</div>` : ''}
              <button type="button" class="btn btn-xs btn-gold" data-toggle-equip-picker="${idx}">
                ${isPicking ? 'Cancelar' : 'Equipar em...'}
              </button>
              ${isPicking ? `
                <div class="equip-picker-grid">
                  ${allMembers.map((m) => {
                    const tpl = CREW_POOL[m.charId];
                    const current = m.equipId ? EQUIPMENTS[m.equipId]?.name : 'Vazio';
                    const isAffinity = isEquipAffinityMatch(m.charId, eq);
                    return `
                      <button type="button" class="btn btn-xs ${isAffinity ? 'btn-affinity-pick' : 'btn-secondary'}" data-equip-idx="${idx}" data-equip-uid="${esc(m.uid)}">
                        <span>${esc(tpl?.shortName || m.charId)} (${esc(current)})</span>
                        ${isAffinity ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </article>
          `;
        }).join('')
      : `<div class="pixel-panel muted-box">Nenhum equipamento guardado na bolsa.</div>`;

    return `
      <div class="equip-layout">
        <section class="crew-section">
          <h2 class="section-title">Equipado na Tripulação</h2>
          <div class="equip-members-list">${equippedRows}</div>
        </section>
        <section class="crew-section">
          <h2 class="section-title">Equipamentos na Bolsa (${bagEquips.length})</h2>
          <div class="equip-bag-grid">${bagHtml}</div>
        </section>
      </div>
    `;
  }

  function renderWantedTab() {
    const captain = run.crew?.[0] || allMembers[0];
    const capTpl = captain ? CREW_POOL[captain.charId] : null;
    const crewTitle = capTpl?.id === 'luffy'
      ? 'Bando do Chapéu de Palha'
      : `Bando de ${capTpl?.shortName || 'Piratas'}`;

    const stamps = ISLAND_LIST.map((isl, idx) => {
      const conquered = run.status === 'victory' || idx < run.islandIndex;
      return `
        <div class="wanted-stamp ${conquered ? 'is-conquered' : 'is-pending'}">
          <span class="wanted-stamp-icon">${iconSvg(conquered ? 'check' : 'map', 16)}</span>
          <div>
            <strong>${esc(isl.name)}</strong>
            <span>${conquered ? 'Conquistada' : 'Em aberto'}</span>
          </div>
        </div>
      `;
    }).join('');

    const individualPostersHtml = allMembers.map((m) => {
      const tpl = CREW_POOL[m.charId];
      const val = m.bounty > 0 ? formatBounty(m.bounty) : '฿ 0';
      return `
        <div class="wanted-poster wanted-poster-mini">
          <div class="wanted-header">WANTED</div>
          <div class="wanted-sub">DEAD OR ALIVE</div>
          <div class="wanted-frame">
            <img class="wanted-portrait" ${getPortraitAttrs(tpl?.images?.full || tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
          </div>
          <div class="wanted-name">${esc((tpl?.shortName || m.charId).toUpperCase())}</div>
          <div class="wanted-crew-name">${esc(tpl?.role || 'Pirata')} Nv.${m.level}</div>
          <div class="wanted-bounty">${esc(val)}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="wanted-layout-v2">
        <div class="wanted-crew-total-banner">
          <div>
            <span class="wanted-total-kicker">${esc(crewTitle)} (${allMembers.length} piratas)</span>
            <strong>Recompensa Total do Bando</strong>
          </div>
          <div class="wanted-total-amount">${esc(formatBounty(run.bounty))}</div>
        </div>

        <div class="wanted-posters-grid">
          ${individualPostersHtml}
        </div>

        <div class="wanted-progress">
          <h2 class="section-title">Selos da Rota</h2>
          <div class="wanted-stamps-list">${stamps}</div>
          <div class="wanted-run-stats">
            <div><span>Batalhas Vencidas</span><strong>${run.stats?.battlesWon || 0}</strong></div>
            <div><span>Chefes Derrotados</span><strong>${run.stats?.bossesDefeated || 0}/${ISLAND_LIST.length}</strong></div>
            <div><span>Tripulantes</span><strong>${allMembers.length}</strong></div>
            <div><span>Dano Total</span><strong>${run.stats?.totalDamage || 0}</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  const normalizedTab = activeTab === 'wanted' ? 'wanted' : 'roster';
  const bodyHtml = normalizedTab === 'wanted' ? renderWantedTab() : renderRosterTab();

  container.innerHTML = `
    <div class="crew-screen">
      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${normalizedTab === 'roster' ? 'is-active' : ''}" data-crew-tab="roster">Tripulação</button>
        <button type="button" class="subtab-btn ${normalizedTab === 'wanted' ? 'is-active' : ''}" data-crew-tab="wanted">
          Cartaz WANTED
        </button>
      </div>

      <div class="crew-tab-body">
        ${bodyHtml}
      </div>
    </div>
  `;

  // Sub-tabs
  container.querySelectorAll('[data-crew-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.crewTab = btn.dataset.crewTab;
      state.swapSourceUid = null;
      state.fruitPickerIndex = null;
      state.equipPickerIndex = null;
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

export function renderBagView(container, run, state, actions) {
  const consumables = Object.entries(run.bag?.consumables || {}).filter(([, qty]) => qty > 0);
  const bagEquips = run.bag?.equips || [];
  const bagFruits = run.bag?.fruits || [];

  // Valida slot selecionado para nao apontar para item consumido/removido
  let sel = state.selectedBagSlot || null;
  if (sel) {
    if (sel.kind === 'consumable' && !(run.bag?.consumables?.[sel.id] > 0)) sel = null;
    else if (sel.kind === 'equipment' && bagEquips[sel.index] !== sel.id) sel = null;
    else if (sel.kind === 'fruit' && bagFruits[sel.index] !== sel.id) sel = null;
    state.selectedBagSlot = sel;
  }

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

  container.innerHTML = `
    <div class="bag-screen">
      <section class="bag-section-compact">
        <h2 class="bag-section-title">Suprimentos (${consumables.reduce((s, [, q]) => s + q, 0)})</h2>
        ${consumables.length > 0
          ? `<div class="bag-icon-grid">${consSlots}</div>`
          : `<p class="muted-note">Nenhum consumível na mochila.</p>`}
      </section>

      <section class="bag-section-compact">
        <h2 class="bag-section-title">Equipamentos (${bagEquips.length})</h2>
        ${bagEquips.length > 0
          ? `<div class="bag-icon-grid">${equipSlots}</div>`
          : `<p class="muted-note">Nenhum equipamento guardado.</p>`}
      </section>

      <section class="bag-section-compact">
        <h2 class="bag-section-title">Akuma no Mi (${bagFruits.length})</h2>
        ${bagFruits.length > 0
          ? `<div class="bag-icon-grid">${fruitSlots}</div>`
          : `<p class="muted-note">Nenhuma Akuma no Mi guardada.</p>`}
      </section>

      <p class="muted-note">Toque em qualquer item acima para abrir as opções e escolher o pirata.</p>
    </div>
  `;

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
  const basicMove = tpl?.basicMove || { name: 'Golpe Básico', dmgKind: tpl?.role === 'Atirador' ? 'RANGED' : 'MELEE', power: 1.0 };
  const fruitMove = fruit?.fruitMove || null;
  const activeSpecial = getMemberActiveSpecial(member);
  const fruitTargetLabel = fruitMove
    ? (fruitMove.target === 'all' ? ', Área' : fruitMove.target === 'two' ? ', 2 alvos' : '')
    : '';
  const fruitReachLabel = fruitMove?.ranged ? ', Alcance' : '';
  const hasArm = Boolean(member.haki?.armament);
  const hasObs = Boolean(member.haki?.observation);
  const bountyLabel = member.bounty > 0 ? formatBounty(member.bounty) : '฿ 0';
  const isSwapSelected = swapSourceUid === member.uid;
  const canSwapTarget = Boolean(swapSourceUid && swapSourceUid !== member.uid);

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

        <div class="crew-moves-list">
          <div class="crew-move-box is-basic">
            <div class="crew-special-head">
              <span>1. Básico (${esc(getDmgKindLabel(basicMove.dmgKind))})</span>
              <span>Poder ${Math.round((basicMove.power || 1.0) * 100)}%</span>
            </div>
            <div class="crew-special-name">${esc(basicMove.name)}</div>
          </div>

          ${fruitMove ? `
            <div class="crew-move-box is-fruit">
              <div class="crew-special-head">
                <span>2. Fruta (${esc(getDmgKindLabel(fruitMove.dmgKind))}${fruitTargetLabel}${fruitReachLabel})</span>
                <span>Poder ${Math.round((fruitMove.power || 0.72) * 100)}%</span>
              </div>
              <div class="crew-special-name">${esc(fruitMove.name)}${fruitMove.status ? ` · Efeito: ${esc(fruitMove.status.id)}` : ''}</div>
            </div>
          ` : ''}

          <div class="crew-move-box is-special">
            <div class="crew-special-head">
              <span>${fruitMove ? '3.' : '2.'} Especial (${esc(getDmgKindLabel(activeSpecial.dmgKind))}${activeSpecial.aoe ? ', Área' : activeSpecial.target === 'two_allies' ? ', 2 aliados' : ''})</span>
              <span>Poder ${Math.round((activeSpecial.power || 1.5) * 100)}%</span>
            </div>
            <div class="crew-special-name">${esc(activeSpecial.name)}</div>
          </div>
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
      if (isUpgradeMove) filterFn = (m) => Boolean(getNextMoveUpgrade(m));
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
    const healMult = synergies.doctor ? (synergies.summary?.healMult || 1.35) : 1;

    let previewText = '';
    let canUse = false;
    let actionLabel = 'Usar';

    if (targetMember && targetStats) {
      if (isUpgradeMove) {
        const up = getNextMoveUpgrade(targetMember);
        if (!up) {
          previewText = `${targetTpl?.shortName || targetMember.charId} já atingiu o estágio máximo da técnica.`;
          canUse = false;
          actionLabel = 'Técnica no máximo';
        } else {
          const curPwr = Math.round((up.currentMove.power || 1.5) * 100);
          const nextPwr = Math.round((up.nextMove.power || 1.5) * 100);
          previewText = `${targetTpl?.shortName || targetMember.charId} evolui: ${up.currentMove.name} (${curPwr}%) -> ${up.nextMove.name} (${nextPwr}%)${up.nextMove.target === 'all' ? ' [Em Área]' : ''}.`;
          canUse = true;
          actionLabel = `Evoluir técnica de ${targetTpl?.shortName || targetMember.charId}`;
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

    bodyHtml = `
      <div class="bag-inspect-head">
        ${itemIconHtml('consumable', sel.id, 34)}
        <div class="bag-inspect-meta">
          <strong>${esc(item.name)} (x${qty})</strong>
          <p>${esc(item.shortEffect)}</p>
        </div>
      </div>
      ${item.autoBattle
        ? `<div class="bag-buff-preview">
            <strong>Disparo Automático em Combate:</strong> Basta carregar este item na bolsa. Ele ativa automaticamente durante as batalhas no momento certo!
           </div>`
        : !item.usableOutOfBattle
          ? `<p class="bag-buff-muted">Uso exclusivo em combate.</p>`
          : isParty
            ? `
              <div class="bag-buff-preview">
                Cura todos os piratas conscientes do bando. Aliados desnorteados (0 HP) não são reanimados por comida.
              </div>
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
                    return getNextMoveUpgrade(m)
                      ? `<span class="bag-target-pill is-aff">NV.${(m.moveTier || 0) + 1}</span>`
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
                  if (isUpgradeMove) return !getNextMoveUpgrade(m);
                  if (learnHakiKind) return Boolean(m.haki?.[learnHakiKind]);
                  return isRevive ? m.hp > 0 : m.hp <= 0;
                }
              )}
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
      const res = useConsumableOutOfBattle(run, itemId, uid);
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
