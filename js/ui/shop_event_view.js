import { ISLAND_LIST } from '../data/islands.js';
import { CREW_POOL } from '../data/characters.js';
import { FRUITS, FRUIT_LIST } from '../data/fruits.js';
import { EQUIPMENTS, EQUIPMENT_LIST, CONSUMABLES } from '../data/items.js';
import {
  computeCrewSynergies,
  computeCharacterStats,
  grantXpToCrew,
  upgradeMemberMove,
  learnHaki,
  getNextMoveUpgrade,
  getHakiCost,
  getMemberActiveSpecial
} from '../core/state.js';
import { playClick, playCoin, playHeal, playSpecial } from '../audio/sfx.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getPortraitAttrs,
  getFruitImageAttrs,
  getDmgKindLabel,
  ensureShopStock,
  pickEventForNode,
  checkEventRequirement,
  getItemById,
  iconSvg,
  itemIconHtml,
  eventSceneSvg,
  formatRewardTag,
  showToast
} from './helpers.js';

const STATUS_PT = {
  burn: 'Queimadura',
  bleed: 'Sangramento',
  stun: 'Atordoamento',
  sleep: 'Sono (Hipnose)',
  slow: 'Lentidão',
  chill: 'Congelamento'
};

function buildMoveDiffPills(currentMove, nextMove) {
  const pills = [];
  const curPwr = Math.round((currentMove.power || 1.5) * 100);
  const nextPwr = Math.round((nextMove.power || 1.5) * 100);
  const pwrDiff = nextPwr - curPwr;
  if (pwrDiff > 0) {
    pills.push(`+${pwrDiff}% Poder (${curPwr}% -> ${nextPwr}%)`);
  } else if (pwrDiff < 0 && nextMove.target === 'all' && currentMove.target !== 'all') {
    pills.push(`Vira Ataque em Área (acerta todos!)`);
  }
  if (nextMove.target === 'all' && currentMove.target !== 'all') {
    if (!pills.some((p) => p.includes('Área'))) pills.push('Alvo: Individual -> Todos os Inimigos');
  }
  if (nextMove.dmgKind && nextMove.dmgKind !== currentMove.dmgKind) {
    pills.push(`Tipo: ${getDmgKindLabel(currentMove.dmgKind)} -> ${getDmgKindLabel(nextMove.dmgKind)}`);
  }
  if (nextMove.statusEffect) {
    const label = STATUS_PT[nextMove.statusEffect] || nextMove.statusEffect;
    const chance = Math.round((nextMove.statusChance || 0.5) * 100);
    if (nextMove.statusEffect !== currentMove.statusEffect) {
      pills.push(`Novo efeito: ${label} (${chance}%)`);
    } else if ((nextMove.statusChance || 0) > (currentMove.statusChance || 0)) {
      pills.push(`Chance de ${label} sobe para ${chance}%`);
    }
  }
  if (pills.length === 0) {
    pills.push('Técnica aprimorada e maior valor de Recompensa');
  }
  return pills;
}

function healEveryoneByPct(run, pct) {
  let totalHealed = 0;
  for (const m of [...(run.crew || []), ...(run.bench || [])]) {
    const stats = computeCharacterStats(m, run.crew, run.bench);
    m.maxHp = stats.maxHp;
    if (m.hp < m.maxHp) {
      const prev = m.hp;
      const amt = pct >= 1 ? m.maxHp : Math.max(1, Math.round(m.maxHp * pct));
      m.hp = Math.min(m.maxHp, m.hp + amt);
      totalHealed += m.hp - prev;
    }
  }
  return totalHealed;
}

function anyoneNeedsHeal(run) {
  return [...(run.crew || []), ...(run.bench || [])].some((m) => {
    const stats = computeCharacterStats(m, run.crew, run.bench);
    return m.hp < stats.maxHp;
  });
}

export function renderShopView(container, run, node, state, actions) {
  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  if (!node.payload) node.payload = {};
  const stock = ensureShopStock(node, island);
  const tab = state.shopTab || 'tavern';
  const synergies = computeCrewSynergies(run.crew, run.bench);
  const allMembers = [...(run.crew || []), ...(run.bench || [])];

  if (!state.dojoMemberUid || !allMembers.some((m) => m.uid === state.dojoMemberUid)) {
    state.dojoMemberUid = allMembers[0]?.uid || null;
  }

  const hasCook = synergies.cook;
  const hasDoctor = synergies.doctor;
  const banquetPrice = hasCook && hasDoctor ? 0 : (hasCook || hasDoctor ? 40 : 80);
  const needsHeal = anyoneNeedsHeal(run);
  const restUsed = Boolean(node.payload.tavernRestUsed);
  const banquetUsed = Boolean(node.payload.banquetUsed);

  function renderTavernTab() {
    const discountNote = hasCook && hasDoctor
      ? 'Bônus de Cozinheiro + Médico: Banquete 100% gratuito!'
      : (hasCook || hasDoctor)
        ? 'Desconto de Cozinheiro/Médico aplicado: metade do preço!'
        : 'Cozinheiro ou Médico no bando ativo reduzem o custo do banquete.';

    return `
      <div class="tavern-grid">
        <article class="shop-service-card pixel-panel">
          <div class="service-icon">${iconSvg('heal', 24)}</div>
          <h3>Descanso Rápido no Cais</h3>
          <p>Recupera 30% do HP máximo de toda a tripulação e reanima aliados desmaiados sem custo.</p>
          <button
            type="button"
            class="btn btn-gold btn-block"
            data-tavern-rest="1"
            ${restUsed || !needsHeal ? 'disabled' : ''}
          >
            ${restUsed ? 'Descanso já utilizado' : (!needsHeal ? 'HP já está cheio' : 'Descansar (+30% HP)')}
          </button>
        </article>

        <article class="shop-service-card pixel-panel">
          <div class="service-icon">${iconSvg('shop', 24)}</div>
          <h3>Banquete da Taverna</h3>
          <p>Carne, suco e descanso completo para restaurar 100% do HP de todo o bando.</p>
          <div class="service-discount-note">${esc(discountNote)}</div>
          <button
            type="button"
            class="btn btn-gold btn-block"
            data-tavern-banquet="1"
            ${banquetUsed || !needsHeal || run.berries < banquetPrice ? 'disabled' : ''}
          >
            ${banquetUsed
              ? 'Banquete já servido'
              : !needsHeal
                ? 'HP já está cheio'
                : run.berries < banquetPrice
                  ? 'Berries insuficientes'
                  : banquetPrice === 0
                    ? 'Servir Banquete (Grátis!)'
                    : `Pedir Banquete (${formatBerries(banquetPrice)})`}
          </button>
        </article>
      </div>
    `;
  }

  function renderArsenalTab() {
    const cards = (stock.arsenal || []).map((entry, idx) => {
      const item = getItemById(entry.id);
      if (!item) return '';
      const canAfford = run.berries >= entry.price;
      const kindLabel = entry.kind === 'equipment' ? 'Equipamento' : 'Consumível';
      const hasAffinityNote = entry.kind === 'equipment' && Array.isArray(item.preferredRoles) && item.preferredRoles.length > 0 && item.classBonusText;
      return `
        <article class="shop-item-card pixel-panel ${entry.bought ? 'is-bought' : ''}">
          <div class="shop-item-top-row">
            ${itemIconHtml(entry.kind, entry.id, 30)}
            <div class="shop-item-title-wrap">
              <div class="shop-item-head">
                <h3>${esc(item.name)}</h3>
                <span class="rarity-pill rarity-${esc(item.rarity.toLowerCase())}">${esc(item.rarity)}</span>
              </div>
              <div class="shop-item-meta">${esc(kindLabel)}</div>
            </div>
          </div>
          <p class="shop-item-desc">${esc(item.shortEffect)}</p>
          ${hasAffinityNote ? `<div class="equip-affinity-note">${esc(item.classBonusText)}</div>` : ''}
          <div class="shop-item-footer">
            <strong class="shop-price">${esc(formatBerries(entry.price))}</strong>
            <button
              type="button"
              class="btn btn-xs btn-gold"
              data-buy-arsenal="${idx}"
              ${entry.bought || !canAfford ? 'disabled' : ''}
            >
              ${entry.bought ? 'Comprado' : (!canAfford ? 'Berries insuficientes' : 'Comprar')}
            </button>
          </div>
        </article>
      `;
    }).join('');

    return `<div class="shop-items-grid">${cards}</div>`;
  }

  function renderBlackMarketTab() {
    const cards = (stock.fruits || []).map((entry, idx) => {
      const fruit = FRUITS[entry.id];
      if (!fruit) return '';
      const canAfford = run.berries >= entry.price;
      return `
        <article class="shop-fruit-card pixel-panel ${entry.bought ? 'is-bought' : ''}">
          <div class="shop-fruit-top">
            <img class="fruit-card-img" ${getFruitImageAttrs(fruit.id, fruit.name)} alt="${esc(fruit.name)}" />
            <div>
              <div class="shop-item-head">
                <h3>${esc(fruit.name)}</h3>
                <span class="rarity-pill rarity-${esc(fruit.rarity.toLowerCase())}">${esc(fruit.rarity)}</span>
              </div>
              <div class="shop-item-meta">${esc(fruit.category)} (${esc(fruit.ptName)})</div>
            </div>
          </div>
          ${fruit.description ? `<p class="fruit-power-desc">${esc(fruit.description)}</p>` : ''}
          <p class="shop-item-desc">${esc(fruit.shortEffect)}</p>
          <div class="shop-item-footer">
            <strong class="shop-price">${esc(formatBerries(entry.price))}</strong>
            <button
              type="button"
              class="btn btn-xs btn-gold"
              data-buy-fruit="${idx}"
              ${entry.bought || !canAfford ? 'disabled' : ''}
            >
              ${entry.bought ? 'Comprado' : (!canAfford ? 'Berries insuficientes' : 'Comprar Fruta')}
            </button>
          </div>
        </article>
      `;
    }).join('');

    return `<div class="shop-fruits-grid">${cards}</div>`;
  }

  function renderDojoTab() {
    if (allMembers.length === 0) {
      return `<div class="pixel-panel muted-box">Nenhum tripulante disponível para treinar.</div>`;
    }

    const member = allMembers.find((m) => m.uid === state.dojoMemberUid) || allMembers[0];
    const tpl = CREW_POOL[member.charId];
    const treeLen = Array.isArray(tpl?.moveTree) ? tpl.moveTree.length : 4;
    const activeSpecial = getMemberActiveSpecial(member);
    const nextUpgrade = getNextMoveUpgrade(member);
    const armCost = getHakiCost('armament') ?? 300;
    const obsCost = getHakiCost('observation') ?? 300;
    const hasArm = Boolean(member.haki?.armament);
    const hasObs = Boolean(member.haki?.observation);

    const memberChipsHtml = allMembers.map((m) => {
      const mTpl = CREW_POOL[m.charId];
      const isSelected = m.uid === member.uid;
      return `
        <button type="button" class="dojo-member-pill ${isSelected ? 'is-active' : ''}" data-dojo-select="${esc(m.uid)}">
          <img class="dojo-member-avatar" ${getPortraitAttrs(mTpl?.images?.thumb, mTpl?.shortName || m.charId, mTpl?.type)} alt="${esc(mTpl?.shortName || m.charId)}" />
          <div class="dojo-member-meta">
            <strong>${esc(mTpl?.shortName || m.charId)}</strong>
            <span>Nv. ${m.level}</span>
          </div>
        </button>
      `;
    }).join('');

    const curTargetLabel = activeSpecial.target === 'all' ? 'Todos os inimigos' : 'Alvo único';
    const nextTargetLabel = nextUpgrade?.nextMove?.target === 'all' ? 'Todos os inimigos' : 'Alvo único';

    return `
      <div class="dojo-layout">
        <div class="dojo-roster-strip">${memberChipsHtml}</div>

        <div class="dojo-panels-grid">
          <article class="dojo-card pixel-panel">
            <div class="dojo-card-head">
              <h3>Evolução de Golpe Especial</h3>
              <span class="dojo-tier-badge">Estágio ${(member.moveTier || 0) + 1}/${treeLen}</span>
            </div>

            <div class="dojo-move-box is-current">
              <div class="dojo-move-kicker">Técnica Atual (${esc(getDmgKindLabel(activeSpecial.dmgKind))})</div>
              <div class="dojo-move-title">${esc(activeSpecial.name)}</div>
              <div class="dojo-move-meta">Poder ${Math.round((activeSpecial.power || 1.5) * 100)}% | ${esc(curTargetLabel)}</div>
              ${activeSpecial.description ? `<p class="dojo-move-desc">${esc(activeSpecial.description)}</p>` : ''}
            </div>

            ${nextUpgrade ? `
              <div class="dojo-move-box is-next">
                <div class="dojo-move-kicker">Próxima Evolução (${esc(getDmgKindLabel(nextUpgrade.nextMove.dmgKind))})</div>
                <div class="dojo-move-title">${esc(nextUpgrade.nextMove.name)}</div>
                <div class="dojo-move-meta">Poder ${Math.round((nextUpgrade.nextMove.power || 1.5) * 100)}% | ${esc(nextTargetLabel)}</div>
                ${nextUpgrade.nextMove.description ? `<p class="dojo-move-desc">${esc(nextUpgrade.nextMove.description)}</p>` : ''}
                <div class="dojo-diff-list">
                  ${buildMoveDiffPills(activeSpecial, nextUpgrade.nextMove).map((p) => `<span class="dojo-diff-pill">${esc(p)}</span>`).join('')}
                </div>
              </div>
              <button
                type="button"
                class="btn btn-gold btn-block"
                data-dojo-upgrade="${esc(member.uid)}"
                ${run.berries < nextUpgrade.cost ? 'disabled' : ''}
              >
                Evoluir Golpe (${formatBerries(nextUpgrade.cost)})
              </button>
            ` : `
              <div class="dojo-max-banner">Golpe no Poder Máximo!</div>
            `}
          </article>

          <article class="dojo-card pixel-panel">
            <div class="dojo-card-head">
              <h3>Treino de Haki</h3>
              <span class="dojo-member-focus">${esc(tpl?.shortName || member.charId)}</span>
            </div>

            <div class="dojo-haki-list">
              <div class="dojo-haki-item ${hasArm ? 'is-learned' : ''}">
                <div class="dojo-haki-info">
                  <strong>Haki do Armamento (Busoshoku)</strong>
                  <p>+14% ATQ, +10% DEF e perfura intangibilidade de usuários Logia.</p>
                </div>
                <button
                  type="button"
                  class="btn btn-xs ${hasArm ? 'btn-secondary' : 'btn-gold'}"
                  data-dojo-haki="armament"
                  ${hasArm || run.berries < armCost ? 'disabled' : ''}
                >
                  ${hasArm ? 'Dominado' : `Aprender (${formatBerries(armCost)})`}
                </button>
              </div>

              <div class="dojo-haki-item ${hasObs ? 'is-learned' : ''}">
                <div class="dojo-haki-info">
                  <strong>Haki da Observação (Kenbunshoku)</strong>
                  <p>+14% Esquiva, +10% Crítico e +12% Velocidade em combate.</p>
                </div>
                <button
                  type="button"
                  class="btn btn-xs ${hasObs ? 'btn-secondary' : 'btn-gold'}"
                  data-dojo-haki="observation"
                  ${hasObs || run.berries < obsCost ? 'disabled' : ''}
                >
                  ${hasObs ? 'Dominado' : `Aprender (${formatBerries(obsCost)})`}
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    `;
  }

  let bodyHtml = '';
  if (tab === 'arsenal') bodyHtml = renderArsenalTab();
  else if (tab === 'blackmarket') bodyHtml = renderBlackMarketTab();
  else if (tab === 'dojo') bodyHtml = renderDojoTab();
  else bodyHtml = renderTavernTab();

  container.innerHTML = `
    <div class="decision-screen shop-screen">
      <header class="decision-header">
        <h1 class="pixel-yellow-title">Taverna e Mercador de ${esc(island.name)}</h1>
        <div class="shop-berries-pill">Seus Berries: <strong>${esc(formatBerries(run.berries))}</strong></div>
      </header>

      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${tab === 'tavern' ? 'is-active' : ''}" data-shop-tab="tavern">Taverna (Curar)</button>
        <button type="button" class="subtab-btn ${tab === 'arsenal' ? 'is-active' : ''}" data-shop-tab="arsenal">Arsenal (Itens)</button>
        <button type="button" class="subtab-btn ${tab === 'blackmarket' ? 'is-active' : ''}" data-shop-tab="blackmarket">Mercado Negro (Akuma no Mi)</button>
        <button type="button" class="subtab-btn ${tab === 'dojo' ? 'is-active' : ''}" data-shop-tab="dojo">Dojo (Golpes & Haki)</button>
      </div>

      <div class="shop-tab-body">
        ${bodyHtml}
      </div>

      <div class="decision-footer-actions">
        <button type="button" class="btn btn-secondary" data-leave-shop="1">Voltar ao Mapa</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-shop-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.shopTab = btn.dataset.shopTab;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-dojo-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.dojoMemberUid = btn.dataset.dojoSelect;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-dojo-upgrade]')?.addEventListener('click', (e) => {
    const uid = e.currentTarget.dataset.dojoUpgrade;
    const res = upgradeMemberMove(run, uid);
    if (res.ok) {
      playSpecial();
      actions.onSave();
      showToast(`Golpe evoluído para ${res.nextMove.name}!`, 'success');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });

  container.querySelectorAll('[data-dojo-haki]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.dojoHaki;
      const res = learnHaki(run, state.dojoMemberUid, kind);
      if (res.ok) {
        playSpecial();
        actions.onSave();
        const label = kind === 'armament' ? 'Haki do Armamento' : 'Haki da Observação';
        showToast(`${CREW_POOL[res.member.charId]?.shortName} dominou ${label}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelector('[data-tavern-rest]')?.addEventListener('click', () => {
    if (node.payload.tavernRestUsed) return;
    const healed = healEveryoneByPct(run, 0.30);
    node.payload.tavernRestUsed = true;
    playHeal();
    actions.onSave();
    showToast(`Tripulação descansou (+${healed} HP restaurados)!`, 'success');
    actions.onRefresh();
  });

  container.querySelector('[data-tavern-banquet]')?.addEventListener('click', () => {
    if (node.payload.banquetUsed || run.berries < banquetPrice) return;
    run.berries -= banquetPrice;
    const healed = healEveryoneByPct(run, 1.0);
    node.payload.banquetUsed = true;
    playHeal();
    actions.onSave();
    showToast(`Banquete servido! Todo o bando recuperou ${healed} HP.`, 'success');
    actions.onRefresh();
  });

  container.querySelectorAll('[data-buy-arsenal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.buyArsenal);
      const entry = stock.arsenal?.[idx];
      if (!entry || entry.bought || run.berries < entry.price) return;
      run.berries -= entry.price;
      entry.bought = true;
      if (entry.kind === 'equipment') {
        run.bag.equips.push(entry.id);
      } else {
        run.bag.consumables[entry.id] = (run.bag.consumables[entry.id] || 0) + 1;
      }
      playCoin();
      actions.onSave();
      showToast(`${getItemById(entry.id)?.name} adicionado à bolsa!`, 'success');
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-buy-fruit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.buyFruit);
      const entry = stock.fruits?.[idx];
      if (!entry || entry.bought || run.berries < entry.price) return;
      run.berries -= entry.price;
      entry.bought = true;
      run.bag.fruits.push(entry.id);
      playCoin();
      actions.onSave();
      showToast(`${FRUITS[entry.id]?.name} guardada na bolsa!`, 'success');
      actions.onRefresh();
    });
  });

  container.querySelector('[data-leave-shop]')?.addEventListener('click', () => {
    playClick();
    actions.onCompleteShop();
  });
}

export function renderEventView(container, run, node, actions) {
  const ev = pickEventForNode(node, run);
  const outcome = node.payload?.eventOutcome || null;

  const portraitHtml = `<div class="event-scene-wrap">${eventSceneSvg(ev.id)}</div>`;

  let bodyHtml = '';
  if (!outcome) {
    const optionsHtml = (ev.options || []).map((opt) => {
      const reqCheck = checkEventRequirement(opt.req, run);
      return `
        <div class="event-option-wrap">
          <button
            type="button"
            class="event-option-btn ${reqCheck.ok ? '' : 'is-disabled'}"
            data-event-option="${esc(opt.id)}"
            ${reqCheck.ok ? '' : 'disabled'}
          >
            <span class="event-option-label">${esc(opt.label)}</span>
            ${reqCheck.label
              ? `<span class="event-req-pill ${reqCheck.ok ? 'is-ok' : 'is-miss'}">${esc(reqCheck.label)}</span>`
              : ''}
          </button>
          ${!reqCheck.ok && opt.req?.failText
            ? `<div class="event-req-fail">${esc(opt.req.failText)}</div>`
            : ''}
        </div>
      `;
    }).join('');

    bodyHtml = `<div class="event-options-list">${optionsHtml}</div>`;
  } else {
    const badgesHtml = (outcome.summaryTags || []).map((t) => formatRewardTag(t)).join('');
    const hasBattle = Array.isArray(outcome.battleEnemyIds) && outcome.battleEnemyIds.length > 0;
    bodyHtml = `
      <div class="event-outcome-box">
        <p class="event-outcome-text">${esc(outcome.resultText)}</p>
        ${badgesHtml ? `<div class="event-outcome-tags">${badgesHtml}</div>` : ''}
        <div class="event-outcome-cta">
          <button type="button" class="btn btn-gold" data-event-continue="1">
            ${hasBattle ? 'Lutar Agora!' : 'Continuar Viagem'}
          </button>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="decision-screen event-screen">
      <header class="decision-header">
        <h1 class="pixel-yellow-title">${esc(ev.title)}</h1>
        <div class="shop-berries-pill">Seus Berries: <strong>${esc(formatBerries(run.berries))}</strong></div>
      </header>

      <article class="event-card pixel-panel">
        ${portraitHtml}
        <p class="event-narrative">${esc(ev.text)}</p>
        ${bodyHtml}
      </article>
    </div>
  `;

  container.querySelectorAll('[data-event-option]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const optId = btn.dataset.eventOption;
      const opt = (ev.options || []).find((o) => o.id === optId);
      if (!opt) return;
      const reqCheck = checkEventRequirement(opt.req, run);
      if (!reqCheck.ok) return;

      const eff = opt.effects || {};
      const summaryTags = [];

      if (typeof eff.berries === 'number' && eff.berries !== 0) {
        run.berries = Math.max(0, run.berries + eff.berries);
        summaryTags.push(eff.berries > 0 ? `+${formatBerries(eff.berries)}` : `${formatBerries(eff.berries)}`);
        if (eff.berries > 0) playCoin();
      }

      if (typeof eff.bounty === 'number' && eff.bounty !== 0) {
        run.bounty = Math.max(0, run.bounty + eff.bounty);
        summaryTags.push(`+${formatBounty(eff.bounty)} Recompensa`);
      }

      if (eff.healPct) {
        const healed = healEveryoneByPct(run, eff.healPct);
        playHeal();
        summaryTags.push(`+${healed} HP no bando`);
      }

      if (eff.damagePct) {
        let totalDmg = 0;
        for (const m of run.crew || []) {
          const stats = computeCharacterStats(m, run.crew, run.bench);
          m.maxHp = stats.maxHp;
          if (m.hp > 1) {
            const dmg = Math.max(1, Math.round(m.maxHp * eff.damagePct));
            const nextHp = Math.max(1, m.hp - dmg);
            totalDmg += m.hp - nextHp;
            m.hp = nextHp;
          }
        }
        if (totalDmg > 0) summaryTags.push(`-${totalDmg} HP`);
      }

      if (eff.xpAll) {
        const ups = grantXpToCrew(run, eff.xpAll);
        summaryTags.push(`+${eff.xpAll} XP`);
        if (ups.some((u) => u.newLevel > u.oldLevel)) {
          summaryTags.push('Subiu de nível!');
        }
      }

      if (eff.itemId) {
        if (EQUIPMENTS[eff.itemId]) {
          run.bag.equips.push(eff.itemId);
          summaryTags.push({ kind: 'equipment', id: eff.itemId, label: EQUIPMENTS[eff.itemId].name });
        } else if (CONSUMABLES[eff.itemId]) {
          run.bag.consumables[eff.itemId] = (run.bag.consumables[eff.itemId] || 0) + 1;
          summaryTags.push({ kind: 'consumable', id: eff.itemId, label: CONSUMABLES[eff.itemId].name });
        }
      }

      if (eff.fruitId && FRUITS[eff.fruitId]) {
        run.bag.fruits.push(eff.fruitId);
        playSpecial();
        summaryTags.push({ kind: 'fruit', id: eff.fruitId, label: FRUITS[eff.fruitId].name });
      } else if (eff.randomFruit) {
        const pool = FRUIT_LIST.filter((f) => f.shopEligible);
        const pickedFruit = pool[Math.floor(Math.random() * pool.length)] || FRUIT_LIST[0];
        if (pickedFruit) {
          run.bag.fruits.push(pickedFruit.id);
          playSpecial();
          summaryTags.push({ kind: 'fruit', id: pickedFruit.id, label: pickedFruit.name });
        }
      }

      if (!eff.berries && !eff.healPct && !eff.fruitId && !eff.randomFruit) {
        playClick();
      }

      node.payload.eventOutcome = {
        optionId: opt.id,
        resultText: opt.resultText,
        summaryTags,
        battleEnemyIds: eff.battleEnemyIds || null
      };
      actions.onSave();
      actions.onRefresh();
    });
  });

  container.querySelector('[data-event-continue]')?.addEventListener('click', () => {
    playClick();
    if (outcome?.battleEnemyIds && outcome.battleEnemyIds.length > 0) {
      actions.onStartEventBattle(outcome.battleEnemyIds);
    } else {
      actions.onCompleteEvent();
    }
  });
}

function rollTreasureRarity(tier) {
  const r = Math.random();
  if (tier <= 1) {
    if (r < 0.42) return 'Comum';
    if (r < 0.78) return 'Rara';
    if (r < 0.95) return 'Épica';
    return 'Lendária';
  }
  if (tier === 2) {
    if (r < 0.26) return 'Comum';
    if (r < 0.62) return 'Rara';
    if (r < 0.87) return 'Épica';
    return 'Lendária';
  }
  if (r < 0.15) return 'Comum';
  if (r < 0.48) return 'Rara';
  if (r < 0.78) return 'Épica';
  return 'Lendária';
}

function raritySlug(rarity) {
  return String(rarity || 'comum')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function renderTreasureView(container, run, node, state, actions) {
  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  if (!node.payload) node.payload = {};

  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const armEligible = allMembers.filter((m) => !m.haki?.armament);
  const obsEligible = allMembers.filter((m) => !m.haki?.observation);
  const moveEligible = allMembers.filter((m) => Boolean(getNextMoveUpgrade(m)));

  if (!Array.isArray(node.payload.treasureOptions) || node.payload.treasureOptions.length !== 3) {
    const tier = island.shopTier || 1;
    const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const commonEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Comum');
    const rareEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Rara');
    const legEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Lendária');
    const epicFruits = FRUIT_LIST.filter((f) => f.shopEligible && f.rarity !== 'Lendária');
    const legFruits = FRUIT_LIST.filter((f) => f.shopEligible && f.rarity === 'Lendária');

    const poolsByRarity = {
      Comum: [
        () => ({ kind: 'berries_stash', rarity: 'Comum', berries: 160 + tier * 55 }),
        () => ({ kind: 'baratie_rations', rarity: 'Comum' }),
        () => ({ kind: 'combat_diary', rarity: 'Comum', xp: 90 + tier * 35 }),
        () => ({ kind: 'equipment', rarity: 'Comum', equipId: pickFrom(commonEquips.length ? commonEquips : EQUIPMENT_LIST).id })
      ],
      Rara: [
        () => ({ kind: 'elixir', rarity: 'Rara', berriesBonus: 110 + tier * 40 }),
        () => ({ kind: 'equipment', rarity: 'Rara', equipId: pickFrom(rareEquips.length ? rareEquips : EQUIPMENT_LIST).id }),
        () => ({ kind: 'tactical_pouch', rarity: 'Rara', berriesBonus: 80 + tier * 20 }),
        () => ({ kind: 'log_pose_chart', rarity: 'Rara', berriesBonus: 110 + tier * 25, xp: 75 + tier * 20 }),
        ...(moveEligible.length > 0 ? [() => ({ kind: 'move_upgrade', rarity: 'Rara' })] : [])
      ],
      Épica: [
        ...(armEligible.length > 0 ? [() => ({ kind: 'haki_armament', rarity: 'Épica' })] : []),
        ...(obsEligible.length > 0 ? [() => ({ kind: 'haki_observation', rarity: 'Épica' })] : []),
        ...(epicFruits.length > 0 ? [() => ({ kind: 'fruit', rarity: 'Épica', fruitId: pickFrom(epicFruits).id })] : []),
        ...(moveEligible.length > 0 ? [() => ({ kind: 'move_upgrade', rarity: 'Épica', bonusBerries: 100 })] : [])
      ],
      Lendária: [
        () => ({ kind: 'poneglyph_copy', rarity: 'Lendária', xp: 240 + tier * 40, berriesBonus: 220 + tier * 50 }),
        ...(legEquips.length > 0 ? [() => ({ kind: 'equipment', rarity: 'Lendária', equipId: pickFrom(legEquips).id })] : []),
        ...(legFruits.length > 0 ? [() => ({ kind: 'fruit', rarity: 'Lendária', fruitId: pickFrom(legFruits).id })] : [])
      ]
    };

    const chosen = [];
    const usedKeys = new Set();
    let safety = 0;

    while (chosen.length < 3 && safety < 40) {
      safety += 1;
      const targetRarity = rollTreasureRarity(tier);
      const bucket = poolsByRarity[targetRarity] || poolsByRarity.Comum;
      if (!bucket || bucket.length === 0) continue;
      const candidate = pickFrom(bucket)();
      const uniqKey = candidate.kind === 'equipment'
        ? `equip:${candidate.equipId}`
        : candidate.kind === 'fruit'
          ? `fruit:${candidate.fruitId}`
          : candidate.kind;
      if (usedKeys.has(uniqKey)) continue;
      usedKeys.add(uniqKey);
      chosen.push(candidate);
    }

    while (chosen.length < 3) {
      const fallback = pickFrom(poolsByRarity.Comum)();
      chosen.push(fallback);
    }

    node.payload.treasureOptions = chosen;
    actions.onSave();
  }

  const options = node.payload.treasureOptions;
  const pickMode = state.treasurePickMode || null;

  let pickerHtml = '';
  if (pickMode === 'haki_armament' || pickMode === 'haki_observation') {
    const isArm = pickMode === 'haki_armament';
    const hakiKind = isArm ? 'armament' : 'observation';
    const eligible = isArm ? armEligible : obsEligible;
    const label = isArm ? 'Haki do Armamento' : 'Haki da Observação';
    const desc = isArm ? '+14% ATQ, +10% DEF e perfura esquiva Logia' : '+14% ESQ, +10% CRIT e +12% VEL';
    pickerHtml = `
      <div class="bonus-picker-panel">
        <div class="bonus-picker-head">
          <strong>Escolha quem vai despertar ${esc(label)} (${esc(desc)}):</strong>
          <button type="button" class="btn btn-xs btn-secondary" data-tr-cancel="1">Voltar</button>
        </div>
        <div class="bonus-picker-list">
          ${eligible.map((m) => {
            const tpl = CREW_POOL[m.charId];
            return `
              <div class="bonus-member-row">
                <div class="bonus-member-info">
                  <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="" />
                  <strong>${esc(tpl?.shortName || m.charId)} (Nv.${m.level})</strong>
                </div>
                <button type="button" class="btn btn-xs btn-gold" data-tr-haki-uid="${esc(m.uid)}" data-tr-haki-kind="${esc(hakiKind)}">
                  Despertar
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (pickMode === 'move_upgrade') {
    pickerHtml = `
      <div class="bonus-picker-panel">
        <div class="bonus-picker-head">
          <strong>Escolha quem vai evoluir a técnica especial:</strong>
          <button type="button" class="btn btn-xs btn-secondary" data-tr-cancel="1">Voltar</button>
        </div>
        <div class="bonus-picker-list">
          ${moveEligible.map((m) => {
            const tpl = CREW_POOL[m.charId];
            const cur = getMemberActiveSpecial(m);
            const up = getNextMoveUpgrade(m);
            const diffs = buildMoveDiffPills(cur, up.nextMove);
            return `
              <div class="bonus-member-row">
                <div class="bonus-member-info">
                  <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="" />
                  <div>
                    <strong>${esc(tpl?.shortName || m.charId)}: ${esc(cur.name)} -> ${esc(up.nextMove.name)}</strong>
                    <span class="bonus-move-sub">${esc(diffs.join(' | '))}</span>
                  </div>
                </div>
                <button type="button" class="btn btn-xs btn-gold" data-tr-move-uid="${esc(m.uid)}">Evoluir</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const rarityBadge = (rarity) => `<span class="rarity-pill rarity-${esc(raritySlug(rarity))}">${esc(rarity)}</span>`;

  const cardsHtml = options.map((opt, idx) => {
    const rSlug = raritySlug(opt.rarity || 'Comum');
    const badge = rarityBadge(opt.rarity || 'Comum');

    if (opt.kind === 'equipment') {
      const eq = EQUIPMENTS[opt.equipId] || EQUIPMENT_LIST[0];
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', eq.id, 36)}</div>
          <h3>${esc(eq.name)}</h3>
          <p>${esc(eq.shortEffect)}</p>
          ${eq.classBonusText ? `<div class="equip-affinity-note">${esc(eq.classBonusText)}</div>` : ''}
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Pegar Equipamento</button>
        </article>
      `;
    }
    if (opt.kind === 'haki_armament') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'manual_haki', 36)}</div>
          <h3>Haki do Armamento</h3>
          <p>Desperta Busoshoku em 1 tripulante: <strong>+14% ATQ, +10% DEF</strong> e perfura intangibilidade Logia.</p>
          <button type="button" class="btn btn-xs ${pickMode === 'haki_armament' ? 'btn-secondary' : 'btn-gold'} btn-block" data-tr-mode="haki_armament" ${armEligible.length === 0 ? 'disabled' : ''}>
            ${armEligible.length === 0 ? 'Todos já dominam' : 'Escolher Pirata'}
          </button>
        </article>
      `;
    }
    if (opt.kind === 'haki_observation') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'oculos_atirador', 36)}</div>
          <h3>Haki da Observação</h3>
          <p>Desperta Kenbunshoku em 1 tripulante: <strong>+14% Esquiva, +10% Crítico e +12% Velocidade</strong>.</p>
          <button type="button" class="btn btn-xs ${pickMode === 'haki_observation' ? 'btn-secondary' : 'btn-gold'} btn-block" data-tr-mode="haki_observation" ${obsEligible.length === 0 ? 'disabled' : ''}>
            ${obsEligible.length === 0 ? 'Todos já dominam' : 'Escolher Pirata'}
          </button>
        </article>
      `;
    }
    if (opt.kind === 'move_upgrade') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'luvas_boxe', 36)}</div>
          <h3>Evolução de Técnica</h3>
          <p>Evolui gratuitamente o golpe especial de 1 tripulante para o próximo nível de maestria${opt.bonusBerries ? ` + ${formatBerries(opt.bonusBerries)}` : ''}.</p>
          <button type="button" class="btn btn-xs ${pickMode === 'move_upgrade' ? 'btn-secondary' : 'btn-gold'} btn-block" data-tr-mode="move_upgrade" ${moveEligible.length === 0 ? 'disabled' : ''}>
            ${moveEligible.length === 0 ? 'Todos no nível máximo' : 'Escolher Pirata'}
          </button>
        </article>
      `;
    }
    if (opt.kind === 'fruit') {
      const fruit = FRUITS[opt.fruitId] || FRUIT_LIST[0];
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('fruit', fruit.id, 38)}</div>
          <h3>${esc(fruit.name)}</h3>
          <div class="fruit-cat-line">${esc(fruit.category)} (${esc(fruit.ptName)})</div>
          ${fruit.description ? `<p class="fruit-power-desc">${esc(fruit.description)}</p>` : ''}
          <p>${esc(fruit.shortEffect)}</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Guardar Akuma no Mi</button>
        </article>
      `;
    }
    if (opt.kind === 'berries_stash') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'log_pose_dourado', 36)}</div>
          <h3>Baú de Berries Piratas</h3>
          <p>Saqueie <strong>${formatBerries(opt.berries || 200)}</strong> direto para o cofre do navio.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Coletar Berries</button>
        </article>
      `;
    }
    if (opt.kind === 'baratie_rations') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'carne_gigante', 36)}</div>
          <h3>Provisões do Baratie</h3>
          <p>Receba <strong>2x Carne Gigante</strong> e <strong>1x Sake de Binks</strong> para manter o bando de pé.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Guardar Provisões</button>
        </article>
      `;
    }
    if (opt.kind === 'combat_diary') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'chapeu_palha', 36)}</div>
          <h3>Diário de Combate</h3>
          <p>Estude táticas do East Blue e conceda <strong>+${opt.xp || 120} XP</strong> para toda a tripulação.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Treinar Bando</button>
        </article>
      `;
    }
    if (opt.kind === 'tactical_pouch') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'bomba_fumaca', 36)}</div>
          <h3>Bolsa Tática de Usopp</h3>
          <p>Receba <strong>2x Bomba de Fumaça</strong>, <strong>1x Pólvora da Marinha</strong> e <strong>${formatBerries(opt.berriesBonus || 100)}</strong>.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Pegar Arsenal</button>
        </article>
      `;
    }
    if (opt.kind === 'log_pose_chart') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'mapa_east_blue', 36)}</div>
          <h3>Carta Náutica Rara</h3>
          <p>Rota segura que rende <strong>${formatBerries(opt.berriesBonus || 130)}</strong>, <strong>+${opt.xp || 95} XP</strong> e cura <strong>35% HP</strong> dos conscientes.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Usar Carta Náutica</button>
        </article>
      `;
    }
    if (opt.kind === 'poneglyph_copy') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'clima_tact', 36)}</div>
          <h3>Cópia de Poneglyph</h3>
          <p>Relíquia histórica! Concede <strong>+${opt.xp || 280} XP</strong> geral, <strong>${formatBerries(opt.berriesBonus || 270)}</strong> e <strong>1x Elixir de Reanimação</strong>.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Decifrar Relíquia</button>
        </article>
      `;
    }
    return `
      <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
        <div class="treasure-card-top">${badge}</div>
        <div class="treasure-card-icon">${itemIconHtml('consumable', 'elixir_reanimacao', 36)}</div>
        <h3>Elixir de Reanimação + Ouro</h3>
        <p>1x Elixir de Reanimação (revive pirata caído) + ${formatBerries(opt.berriesBonus || 150)}.</p>
        <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Pegar Elixir + Berries</button>
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <div class="decision-screen treasure-screen">
      <header class="decision-header">
        <h1 class="pixel-yellow-title">Baú de Tesouro Pirata!</h1>
        <p class="treasure-sub">3 recompensas sorteadas por raridade em ${esc(island.name)}. Escolha 1 para o seu bando.</p>
      </header>

      <div class="island-bonus-grid">
        ${cardsHtml}
      </div>

      ${pickerHtml}
    </div>
  `;

  container.querySelectorAll('[data-tr-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const mode = btn.dataset.trMode;
      state.treasurePickMode = state.treasurePickMode === mode ? null : mode;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-tr-cancel]')?.addEventListener('click', () => {
    playClick();
    state.treasurePickMode = null;
    actions.onRefresh();
  });

  container.querySelectorAll('[data-tr-instant-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const opt = options[Number(btn.dataset.trInstantIdx)];
      if (!opt) return;
      if (opt.kind === 'equipment') {
        const eq = EQUIPMENTS[opt.equipId];
        if (eq) {
          run.bag.equips.push(eq.id);
          playCoin();
          showToast(`${eq.name} adicionado à bolsa!`, 'success');
        }
      } else if (opt.kind === 'fruit') {
        const fruit = FRUITS[opt.fruitId];
        if (fruit) {
          run.bag.fruits.push(fruit.id);
          playSpecial();
          showToast(`${fruit.name} guardada na bolsa!`, 'success');
        }
      } else if (opt.kind === 'berries_stash') {
        const amt = opt.berries || 200;
        run.berries += amt;
        playCoin();
        showToast(`+${formatBerries(amt)} coletados!`, 'success');
      } else if (opt.kind === 'baratie_rations') {
        run.bag.consumables.carne_gigante = (run.bag.consumables.carne_gigante || 0) + 2;
        run.bag.consumables.sake_binks = (run.bag.consumables.sake_binks || 0) + 1;
        playHeal();
        showToast('Provisões do Baratie adicionadas à bolsa!', 'success');
      } else if (opt.kind === 'combat_diary') {
        const xp = opt.xp || 120;
        grantXpToCrew(run, xp);
        playSpecial();
        showToast(`+${xp} XP concedidos a toda a tripulação!`, 'success');
      } else if (opt.kind === 'tactical_pouch') {
        run.bag.consumables.bomba_fumaca = (run.bag.consumables.bomba_fumaca || 0) + 2;
        run.bag.consumables.polvora_marinha = (run.bag.consumables.polvora_marinha || 0) + 1;
        run.berries += opt.berriesBonus || 100;
        playCoin();
        showToast('Bolsa Tática de Usopp obtida!', 'success');
      } else if (opt.kind === 'log_pose_chart') {
        run.berries += opt.berriesBonus || 130;
        grantXpToCrew(run, opt.xp || 95);
        for (const m of [...(run.crew || []), ...(run.bench || [])]) {
          if (m.hp > 0) {
            const st = computeCharacterStats(m, run.crew, run.bench);
            m.maxHp = st.maxHp;
            m.hp = Math.min(m.maxHp, m.hp + Math.max(1, Math.round(m.maxHp * 0.35)));
          }
        }
        playHeal();
        showToast('Carta Náutica usada: Berries, XP e descanso!', 'success');
      } else if (opt.kind === 'poneglyph_copy') {
        const xp = opt.xp || 280;
        const berries = opt.berriesBonus || 270;
        grantXpToCrew(run, xp);
        run.berries += berries;
        run.bag.consumables.elixir_reanimacao = (run.bag.consumables.elixir_reanimacao || 0) + 1;
        playSpecial();
        showToast(`Cópia de Poneglyph: +${xp} XP, +${formatBerries(berries)} e 1x Elixir!`, 'success');
      } else if (opt.kind === 'elixir') {
        const bonus = opt.berriesBonus || 150;
        run.bag.consumables.elixir_reanimacao = (run.bag.consumables.elixir_reanimacao || 0) + 1;
        run.berries += bonus;
        playCoin();
        showToast(`Elixir de Reanimação e +${formatBerries(bonus)} obtidos!`, 'success');
      }
      state.treasurePickMode = null;
      actions.onCompleteTreasure();
    });
  });

  container.querySelectorAll('[data-tr-haki-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = learnHaki(run, btn.dataset.trHakiUid, btn.dataset.trHakiKind, { free: true });
      if (!res.ok) {
        showToast(res.reason, 'error');
        return;
      }
      playSpecial();
      state.treasurePickMode = null;
      const label = btn.dataset.trHakiKind === 'armament' ? 'Haki do Armamento' : 'Haki da Observação';
      showToast(`${CREW_POOL[res.member.charId]?.shortName} despertou ${label}!`, 'success');
      actions.onCompleteTreasure();
    });
  });

  container.querySelectorAll('[data-tr-move-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const moveOpt = options.find((o) => o.kind === 'move_upgrade');
      const res = upgradeMemberMove(run, btn.dataset.trMoveUid, { free: true });
      if (!res.ok) {
        showToast(res.reason, 'error');
        return;
      }
      if (moveOpt?.bonusBerries) {
        run.berries += moveOpt.bonusBerries;
      }
      playSpecial();
      state.treasurePickMode = null;
      showToast(`${CREW_POOL[res.member.charId]?.shortName} aprendeu ${res.nextMove.name}!`, 'success');
      actions.onCompleteTreasure();
    });
  });
}
