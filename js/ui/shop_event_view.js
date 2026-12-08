import { ISLAND_LIST } from '../data/islands.js';
import { FRUITS, FRUIT_LIST } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import {
  computeCrewSynergies,
  computeCharacterStats,
  grantXpToCrew
} from '../core/state.js';
import { playClick, playCoin, playHeal, playSpecial } from '../audio/sfx.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getPortraitAttrs,
  getFruitImageAttrs,
  ensureShopStock,
  pickEventForNode,
  checkEventRequirement,
  getItemById,
  iconSvg,
  showToast
} from './helpers.js';

function healEveryoneByPct(run, pct) {
  let totalHealed = 0;
  for (const m of [...(run.crew || []), ...(run.bench || [])]) {
    const stats = computeCharacterStats(m, run.crew);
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
    const stats = computeCharacterStats(m, run.crew);
    return m.hp < stats.maxHp;
  });
}

export function renderShopView(container, run, node, state, actions) {
  const island = ISLAND_LIST[run.islandIndex] || ISLAND_LIST[0];
  if (!node.payload) node.payload = {};
  const stock = ensureShopStock(node, island);
  const tab = state.shopTab || 'tavern';
  const synergies = computeCrewSynergies(run.crew);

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
          <p>Recupera 30% do HP máximo de toda a tripulação (titulares e convés) sem custo.</p>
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
      return `
        <article class="shop-item-card pixel-panel ${entry.bought ? 'is-bought' : ''}">
          <div class="shop-item-head">
            <h3>${esc(item.name)}</h3>
            <span class="rarity-pill rarity-${esc(item.rarity.toLowerCase())}">${esc(item.rarity)}</span>
          </div>
          <div class="shop-item-meta">${esc(kindLabel)}</div>
          <p class="shop-item-desc">${esc(item.shortEffect)}</p>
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

  let bodyHtml = '';
  if (tab === 'arsenal') bodyHtml = renderArsenalTab();
  else if (tab === 'blackmarket') bodyHtml = renderBlackMarketTab();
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

  const portraitHtml = ev.images?.full || ev.images?.thumb
    ? `<div class="event-portrait-wrap">
        <img class="event-portrait" ${getPortraitAttrs(ev.images.full || ev.images.thumb, ev.title, 'PSY')} alt="${esc(ev.title)}" />
      </div>`
    : '';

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
    const badgesHtml = (outcome.summaryTags || []).map((t) => `<span class="outcome-pill">${esc(t)}</span>`).join('');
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
          const stats = computeCharacterStats(m, run.crew);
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
          summaryTags.push(`Item: ${EQUIPMENTS[eff.itemId].name}`);
        } else if (CONSUMABLES[eff.itemId]) {
          run.bag.consumables[eff.itemId] = (run.bag.consumables[eff.itemId] || 0) + 1;
          summaryTags.push(`Item: ${CONSUMABLES[eff.itemId].name}`);
        }
      }

      if (eff.fruitId && FRUITS[eff.fruitId]) {
        run.bag.fruits.push(eff.fruitId);
        playSpecial();
        summaryTags.push(`Akuma no Mi: ${FRUITS[eff.fruitId].name}`);
      } else if (eff.randomFruit) {
        const pool = FRUIT_LIST.filter((f) => f.shopEligible);
        const pickedFruit = pool[Math.floor(Math.random() * pool.length)] || FRUIT_LIST[0];
        if (pickedFruit) {
          run.bag.fruits.push(pickedFruit.id);
          playSpecial();
          summaryTags.push(`Akuma no Mi: ${pickedFruit.name}`);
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
