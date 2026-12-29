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
  getHakiCost,
  getNextMoveUpgrade,
  getMemberUpgradeableSkills,
  getMemberActiveSpecial,
  getEquipUpgradeLevel,
  getEquipUpgradeCost,
  getScaledEquipmentStats,
  upgradeEquipment,
  upgradeProtagonistWeapon,
  MAX_EQUIP_UPGRADE_LEVEL,
  getOwnedFruitIds,
  addFruitToBagUnique,
  getSellPrice,
  sellBagItem,
  buyWardrobeItem,
  updateProtagonistAppearance
} from '../core/state.js';
import { getMarineRankForRenown, MARINE_RANKS } from '../data/factions.js';
import {
  CLOTH_PALETTES,
  ALL_SHOP_COSMETICS,
  getTailorCatalogForIsland,
  getCosmeticById,
  computeProtagonistWardrobeStats,
  formatGearStatsSummary
} from '../data/customizer_catalog.js?v=10';
import {
  preloadCustomizerSheets,
  areCustomizerSheetsLoaded,
  composeAvatarSync,
  composeAvatarAsync,
  composePartThumbSync
} from './avatar_composer.js?v=10';
import { playClick, playCoin, playHeal, playSpecial } from '../audio/sfx.js';
import {
  esc,
  formatBerries,
  formatBounty,
  getPortraitAttrs,
  getFruitImageAttrs,
  getDmgKindLabel,
  getMovePowerValue,
  ensureShopStock,
  pickEventForNode,
  checkEventRequirement,
  getItemById,
  iconSvg,
  itemIconHtml,
  eventSceneHtml,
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

function formatEquipStatsLine(stats = {}) {
  const parts = [];
  if (stats.hpFlat) parts.push(`+${stats.hpFlat} HP`);
  if (stats.atkFlat) parts.push(`+${stats.atkFlat} ATQ`);
  if (stats.defFlat) parts.push(`+${stats.defFlat} DEF`);
  if (stats.spdFlat) parts.push(`+${stats.spdFlat} VEL`);
  if (stats.wilFlat) parts.push(`+${stats.wilFlat} VON`);
  if (stats.critBonus) parts.push(`+${Math.round(stats.critBonus * 100)}% CRIT`);
  if (stats.evasionBonus) parts.push(`+${Math.round(stats.evasionBonus * 100)}% ESQ`);
  if (stats.skillPowerBonus) parts.push(`+${Math.round(stats.skillPowerBonus * 100)}% Esp.`);
  if (stats.willGainBonusPct) parts.push(`+${Math.round(stats.willGainBonusPct * 100)}% Vont.`);
  if (stats.berriesBonusPct) parts.push(`+${Math.round(stats.berriesBonusPct * 100)}% ฿`);
  return parts.join(' · ') || 'Efeito especial';
}

function buildMoveDiffPills(currentMove, nextMove) {
  const pills = [];
  const curPwr = getMovePowerValue(currentMove, 1.5);
  const nextPwr = getMovePowerValue(nextMove, 1.5);
  const pwrDiff = nextPwr - curPwr;
  if (pwrDiff > 0) {
    pills.push(`+${pwrDiff} Poder (${curPwr} -> ${nextPwr})`);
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
  const island = (node?.payload?.islandId && ISLAND_LIST.find((i) => i.id === node.payload.islandId))
    || ISLAND_LIST[run.islandIndex]
    || ISLAND_LIST[0];
  if (!node.payload) node.payload = {};
  const stock = ensureShopStock(node, island, run);
  const tab = state.shopTab || 'tavern';
  const synergies = computeCrewSynergies(run.crew, run.bench);
  const ownedFruits = getOwnedFruitIds(run);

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
          <div class="service-icon">${itemIconHtml('consumable', 'carne_osso', 32)}</div>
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
          <div class="service-icon">${itemIconHtml('consumable', 'saque_binks', 32)}</div>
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

  function renderDojoTab() {
    const allMembers = [...(run.crew || []), ...(run.bench || [])];
    if (allMembers.length === 0) {
      return `<div class="pixel-panel muted-box">Nenhum tripulante disponível.</div>`;
    }
    const selectedUid = allMembers.some((m) => m.uid === state.dojoMemberUid)
      ? state.dojoMemberUid
      : allMembers[0].uid;
    state.dojoMemberUid = selectedUid;
    const member = allMembers.find((m) => m.uid === selectedUid);
    const tpl = CREW_POOL[member.charId];
    const skills = getMemberUpgradeableSkills(member);
    const armCost = getHakiCost('armament') || 420;
    const obsCost = getHakiCost('observation') || 420;
    const hasArm = Boolean(member.haki?.armament);
    const hasObs = Boolean(member.haki?.observation);

    const pickerHtml = allMembers.map((m) => {
      const mt = CREW_POOL[m.charId];
      const active = m.uid === selectedUid;
      return `
        <button type="button" class="dojo-member-chip ${active ? 'is-active' : ''}" data-dojo-member="${esc(m.uid)}">
          <img class="picker-avatar" ${getPortraitAttrs(mt?.images?.thumb, mt?.shortName || m.charId, mt?.type)} alt="" />
          <span>${esc(mt?.shortName || m.charId)}</span>
          <small>Nv.${m.level}</small>
        </button>
      `;
    }).join('');

    const skillsHtml = skills.map((sk) => {
      const canAfford = sk.canUpgrade && (run.berries || 0) >= (sk.cost || 0);
      const diffs = sk.nextMove ? buildMoveDiffPills(sk.currentMove, sk.nextMove) : [];
      const curPwr = getMovePowerValue(sk.currentMove, 1.0);
      return `
        <article class="dojo-skill-card pixel-panel ${sk.skillSlot === 'fruitSpecial' ? 'is-fruit-special' : ''}">
          <div class="dojo-skill-head">
            <span class="dojo-skill-badge">${esc(sk.icon)} ${esc(sk.badge)}</span>
            <span class="dojo-skill-lvl">Nv. ${sk.level}/${sk.maxLevel}</span>
          </div>
          <div class="dojo-skill-name">${esc(sk.currentMove.name)}</div>
          <div class="dojo-skill-meta">${esc(getDmgKindLabel(sk.currentMove.dmgKind))} · Poder ${curPwr}${sk.currentMove.target === 'all' ? ' · Área' : ''}</div>
          ${sk.canUpgrade
            ? `<div class="dojo-skill-next">Próx: <strong>${esc(sk.nextMove.name)}</strong> · ${esc(diffs.join(' · '))}</div>`
            : `<div class="dojo-skill-next is-max">Maestria Máxima!</div>`}
          <button
            type="button"
            class="btn btn-xs btn-gold btn-block"
            data-dojo-upgrade-slot="${esc(sk.skillSlot)}"
            ${!sk.canUpgrade || !canAfford ? 'disabled' : ''}
          >
            ${!sk.canUpgrade ? 'Nível Máximo' : !canAfford ? `Precisa ${formatBerries(sk.cost)}` : `Evoluir (${formatBerries(sk.cost)})`}
          </button>
        </article>
      `;
    }).join('');

    return `
      <div class="dojo-layout">
        <div class="dojo-member-strip">${pickerHtml}</div>
        <div class="dojo-selected-head pixel-panel">
          <img class="dojo-hero-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || member.charId, tpl?.type)} alt="" />
          <div>
            <h3>${esc(tpl?.name || member.charId)}</h3>
            <p class="muted-note">Escolha qualquer habilidade para evoluir independentemente (Básico, Área, Akuma no Mi ou Especiais).</p>
          </div>
        </div>
        <div class="dojo-skills-grid">${skillsHtml}</div>
        <div class="dojo-haki-grid">
          <article class="dojo-skill-card pixel-panel">
            <div class="dojo-skill-head">
              <span class="dojo-skill-badge">🛡 HAKI</span>
              <span class="dojo-skill-lvl">${hasArm ? 'DOMINADO' : 'TREINAR'}</span>
            </div>
            <div class="dojo-skill-name">Haki do Armamento</div>
            <div class="dojo-skill-meta">+14% ATQ, +10% DEF e ignora esquiva Logia.</div>
            <button type="button" class="btn btn-xs btn-gold btn-block" data-dojo-haki="armament" ${hasArm || (run.berries || 0) < armCost ? 'disabled' : ''}>
              ${hasArm ? 'Já Dominado ✓' : `Despertar (${formatBerries(armCost)})`}
            </button>
          </article>
          <article class="dojo-skill-card pixel-panel">
            <div class="dojo-skill-head">
              <span class="dojo-skill-badge">👁 HAKI</span>
              <span class="dojo-skill-lvl">${hasObs ? 'DOMINADO' : 'TREINAR'}</span>
            </div>
            <div class="dojo-skill-name">Haki da Observação</div>
            <div class="dojo-skill-meta">+14% Esquiva, +10% Crítico e +12% Velocidade.</div>
            <button type="button" class="btn btn-xs btn-gold btn-block" data-dojo-haki="observation" ${hasObs || (run.berries || 0) < obsCost ? 'disabled' : ''}>
              ${hasObs ? 'Já Dominado ✓' : `Despertar (${formatBerries(obsCost)})`}
            </button>
          </article>
        </div>
      </div>
    `;
  }

  function renderForgeTab() {
    const isChronicleLocal = run.mode === 'chronicle' && Boolean(run.protagonist);
    const ownedMap = new Map();
    for (const eqId of run.bag?.equips || []) {
      if (EQUIPMENTS[eqId] && !ownedMap.has(eqId)) {
        ownedMap.set(eqId, { id: eqId, holders: [] });
      }
    }
    for (const m of [...(run.crew || []), ...(run.bench || [])]) {
      const mName = CREW_POOL[m.charId]?.shortName || m.charId;
      for (const eqId of [m.weaponId, m.armorId]) {
        if (eqId && EQUIPMENTS[eqId]) {
          if (!ownedMap.has(eqId)) ownedMap.set(eqId, { id: eqId, holders: [] });
          ownedMap.get(eqId).holders.push(mName);
        }
      }
    }

    let heroWeaponCardHtml = '';
    if (isChronicleLocal) {
      const wLvl = Math.max(0, Math.min(MAX_EQUIP_UPGRADE_LEVEL, Math.floor(run.protagonistWeaponLevel || 0)));
      const cost = getEquipUpgradeCost(wLvl);
      const canAfford = cost !== null && (run.berries || 0) >= cost;
      const curStats = computeProtagonistWardrobeStats(run.protagonist.appearance, wLvl);
      const nextStats = cost !== null ? computeProtagonistWardrobeStats(run.protagonist.appearance, wLvl + 1) : curStats;
      heroWeaponCardHtml = `
        <article class="forge-card pixel-panel is-hero-weapon">
          <div class="forge-card-top">
            <span class="forge-tag">★ ARMA DO PROTAGONISTA</span>
            <span class="forge-lvl-pill">+${wLvl}/${MAX_EQUIP_UPGRADE_LEVEL}</span>
          </div>
          <h3>${esc(run.protagonist.name)} — Trajes & Arma</h3>
          <p class="forge-stats-line">Atual: <strong>${esc(formatGearStatsSummary(curStats) || 'Base')}</strong></p>
          ${cost !== null
            ? `<p class="forge-next-line">Próx (+${wLvl + 1}): <strong>${esc(formatGearStatsSummary(nextStats))}</strong></p>`
            : `<p class="forge-next-line is-max">Aprimoramento Máximo (+5)!</p>`}
          <button type="button" class="btn btn-xs btn-gold btn-block" data-forge-hero-weapon="1" ${cost === null || !canAfford ? 'disabled' : ''}>
            ${cost === null ? 'Máximo (+5)' : !canAfford ? `Precisa ${formatBerries(cost)}` : `Forjar Arma (${formatBerries(cost)})`}
          </button>
        </article>
      `;
    }

    const equipCardsHtml = Array.from(ownedMap.values()).map(({ id, holders }) => {
      const eq = EQUIPMENTS[id];
      const lvl = getEquipUpgradeLevel(run, id);
      const cost = getEquipUpgradeCost(lvl);
      const canAfford = cost !== null && (run.berries || 0) >= cost;
      const curStats = getScaledEquipmentStats(eq, lvl);
      const nextStats = cost !== null ? getScaledEquipmentStats(eq, lvl + 1) : curStats;
      return `
        <article class="forge-card pixel-panel">
          <div class="forge-card-top">
            <div class="forge-item-title">
              ${itemIconHtml('equipment', id, 28)}
              <div>
                <strong>${esc(eq.name)} ${lvl > 0 ? `<span class="equip-plus-tag">+${lvl}</span>` : ''}</strong>
                <small>${holders.length ? `Em uso: ${esc(holders.join(', '))}` : 'Na bolsa'}</small>
              </div>
            </div>
            <span class="forge-lvl-pill">+${lvl}/${MAX_EQUIP_UPGRADE_LEVEL}</span>
          </div>
          <p class="forge-stats-line">Atual: <strong>${esc(formatEquipStatsLine(curStats))}</strong></p>
          ${cost !== null
            ? `<p class="forge-next-line">Próx (+${lvl + 1}): <strong>${esc(formatEquipStatsLine(nextStats))}</strong></p>`
            : `<p class="forge-next-line is-max">Forja Máxima (+5)!</p>`}
          <button type="button" class="btn btn-xs btn-gold btn-block" data-forge-equip="${esc(id)}" ${cost === null || !canAfford ? 'disabled' : ''}>
            ${cost === null ? 'Máximo (+5)' : !canAfford ? `Precisa ${formatBerries(cost)}` : `Forjar +${lvl + 1} (${formatBerries(cost)})`}
          </button>
        </article>
      `;
    }).join('');

    if (!heroWeaponCardHtml && !equipCardsHtml) {
      return `<div class="pixel-panel muted-box">Você ainda não possui equipamentos para forjar. Compre no Arsenal ou vença chefes!</div>`;
    }

    return `
      <div class="forge-layout">
        <p class="muted-note">Cada nível de forja fortalece em <strong>+16%</strong> todos os atributos do equipamento (até +5).</p>
        <div class="forge-grid">
          ${heroWeaponCardHtml}
          ${equipCardsHtml}
        </div>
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
    const fruitsList = stock.fruits || [];
    if (fruitsList.length === 0) {
      return `<div class="pixel-panel muted-box">Nenhuma Akuma no Mi inédita disponível neste porto no momento.</div>`;
    }
    const cards = fruitsList.map((entry, idx) => {
      const fruit = FRUITS[entry.id];
      if (!fruit) return '';
      const alreadyOwned = ownedFruits.has(fruit.id);
      const canAfford = run.berries >= entry.price;
      return `
        <article class="shop-fruit-card pixel-panel ${entry.bought ? 'is-bought' : ''}">
          <div class="shop-fruit-top">
            <div class="fruit-card-icon-wrap">${itemIconHtml('fruit', fruit.id, 44)}</div>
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
              ${entry.bought || alreadyOwned || !canAfford ? 'disabled' : ''}
            >
              ${entry.bought ? 'Comprado' : alreadyOwned ? 'Já possuída' : (!canAfford ? 'Berries insuficientes' : 'Comprar Fruta')}
            </button>
          </div>
        </article>
      `;
    }).join('');

    return `<div class="shop-fruits-grid">${cards}</div>`;
  }

  function renderSellTab() {
    const bagEquips = run.bag?.equips || [];
    const bagFruits = run.bag?.fruits || [];
    const consumables = Object.entries(run.bag?.consumables || {}).filter(([, qty]) => qty > 0);

    const equipRows = bagEquips.map((eqId, idx) => {
      const eq = EQUIPMENTS[eqId];
      if (!eq) return '';
      const price = getSellPrice('equipment', eqId);
      const lvl = getEquipUpgradeLevel(run, eqId);
      return `
        <article class="sell-item-card pixel-panel">
          <div class="sell-item-left">
            ${itemIconHtml('equipment', eqId, 28)}
            <div>
              <strong>${esc(eq.name)} ${lvl > 0 ? `<span class="equip-plus-tag">+${lvl}</span>` : ''}</strong>
              <span>Equipamento (${esc(eq.rarity)})</span>
            </div>
          </div>
          <button type="button" class="btn btn-xs btn-gold" data-sell-kind="equipment" data-sell-ref="${idx}">
            Vender (+${formatBerries(price)})
          </button>
        </article>
      `;
    }).join('');

    const fruitRows = bagFruits.map((fid, idx) => {
      const fruit = FRUITS[fid];
      if (!fruit) return '';
      const price = getSellPrice('fruit', fid);
      return `
        <article class="sell-item-card pixel-panel">
          <div class="sell-item-left">
            ${itemIconHtml('fruit', fid, 30)}
            <div>
              <strong>${esc(fruit.name)}</strong>
              <span>Akuma no Mi (${esc(fruit.rarity)})</span>
            </div>
          </div>
          <button type="button" class="btn btn-xs btn-gold" data-sell-kind="fruit" data-sell-ref="${idx}">
            Vender (+${formatBerries(price)})
          </button>
        </article>
      `;
    }).join('');

    const consRows = consumables.map(([itemId, qty]) => {
      const item = CONSUMABLES[itemId];
      if (!item) return '';
      const price = getSellPrice('consumable', itemId);
      return `
        <article class="sell-item-card pixel-panel">
          <div class="sell-item-left">
            ${itemIconHtml('consumable', itemId, 28)}
            <div>
              <strong>${esc(item.name)} (x${qty})</strong>
              <span>${esc(item.rarity)}</span>
            </div>
          </div>
          <button type="button" class="btn btn-xs btn-gold" data-sell-kind="consumable" data-sell-ref="${esc(itemId)}">
            Vender 1 (+${formatBerries(price)})
          </button>
        </article>
      `;
    }).join('');

    const totalSellable = bagEquips.length + bagFruits.length + consumables.length;
    if (totalSellable === 0) {
      return `<div class="pixel-panel muted-box">Bolsa vazia.</div>`;
    }

    return `
      <div class="sell-layout">
        <div class="sell-grid">${fruitRows}${equipRows}${consRows}</div>
      </div>
    `;
  }

  const isChronicle = run.mode === 'chronicle' && Boolean(run.protagonist);
  const ownedSet = new Set(run.wardrobe?.ownedIds || []);
  const SLOT_LABELS = {
    hat: 'Chapéu',
    accessory: 'Acessório',
    top: 'Camisa',
    bottom: 'Calça',
    coat: 'Casaco / Capa',
    weapon: 'Arma Visual'
  };
  const SLOT_TO_KEY = {
    hat: 'hatId',
    accessory: 'accessoryId',
    top: 'topId',
    bottom: 'bottomId',
    coat: 'coatId',
    weapon: 'weaponId'
  };

  const SLOT_TO_NONE = {
    hat: 'hat_none',
    accessory: 'acc_none',
    top: 'top_none',
    coat: 'coat_none'
  };
  const TAILOR_FILTERS = [
    { id: 'all', label: 'Todos' },
    { id: 'hat', label: 'Chapéus' },
    { id: 'top', label: 'Camisas' },
    { id: 'bottom', label: 'Calças' },
    { id: 'coat', label: 'Casacos' },
    { id: 'accessory', label: 'Acessórios' },
    { id: 'weapon', label: 'Armas' },
    { id: 'owned', label: 'Meus Itens' }
  ];

  function getTryMap() {
    if (!state.tailorTryMap || typeof state.tailorTryMap !== 'object') {
      state.tailorTryMap = {};
    }
    return state.tailorTryMap;
  }

  function renderWardrobeTab() {
    if (!isChronicle) return '';
    const marineRank = run.faction === 'marine' ? getMarineRankForRenown(run.marineRenown || 0) : null;
    const effOrder = (typeof run?.map?.effectiveIslandIndex === 'number' ? run.map.effectiveIslandIndex : (run.islandIndex || 0)) + 1;
    const rawCatalog = getTailorCatalogForIsland(Math.max(island.order || 1, effOrder), run.faction || 'pirate', marineRank?.index || 0);
    const shopCatalog = rawCatalog.filter((item) => item.slot !== 'weapon' || !item.classId || item.classId === run.protagonist.classId);

    const ownedCatalog = ALL_SHOP_COSMETICS.filter((item) => {
      if (item.slot === 'weapon' && item.classId && item.classId !== run.protagonist.classId) return false;
      if (item.faction !== 'any' && item.faction !== (run.faction || 'pirate')) return false;
      return item.col === -1 || item.starter || ownedSet.has(item.id);
    });

    const activeFilter = TAILOR_FILTERS.some((f) => f.id === state.tailorSlotFilter)
      ? state.tailorSlotFilter
      : 'all';
    state.tailorSlotFilter = activeFilter;

    const visibleCatalog = activeFilter === 'owned'
      ? ownedCatalog
      : activeFilter === 'all'
        ? shopCatalog
        : shopCatalog.filter((item) => item.slot === activeFilter);

    const tryMap = getTryMap();
    const baseApp = run.protagonist.appearance || {};
    const previewApp = { ...baseApp };
    for (const [slotKey, itemId] of Object.entries(tryMap)) {
      const appKey = SLOT_TO_KEY[slotKey];
      if (appKey && itemId) previewApp[appKey] = itemId;
    }
    const tryId = state.tailorTryItemId || null;
    const tryItem = tryId ? getCosmeticById(tryId) : null;
    if (tryItem && SLOT_TO_KEY[tryItem.slot]) {
      previewApp[SLOT_TO_KEY[tryItem.slot]] = tryItem.id;
    }
    const activeTryCount = Object.keys(tryMap).length;
    const sheetsReady = areCustomizerSheetsLoaded();
    const preview = composeAvatarSync(previewApp, { name: run.protagonist.name, type: run.protagonist.type });
    const previewGearStats = computeProtagonistWardrobeStats(previewApp, run.protagonistWeaponLevel || 0);
    const previewGearText = formatGearStatsSummary(previewGearStats);

    const countForFilter = (fid) => {
      if (fid === 'all') return shopCatalog.length;
      if (fid === 'owned') return ownedCatalog.length;
      return shopCatalog.filter((i) => i.slot === fid).length;
    };

    const filterBarHtml = `
      <div class="tailor-cat-bar" role="tablist" aria-label="Filtrar categoria">
        ${TAILOR_FILTERS.map((f) => {
          const cnt = countForFilter(f.id);
          if (f.id !== 'all' && f.id !== 'owned' && cnt === 0) return '';
          return `
            <button
              type="button"
              role="tab"
              aria-selected="${activeFilter === f.id ? 'true' : 'false'}"
              class="tailor-cat-pill ${activeFilter === f.id ? 'is-active' : ''}"
              data-tailor-filter="${f.id}"
            >${esc(f.label)} <small>${cnt}</small></button>
          `;
        }).join('')}
      </div>
    `;

    let quickCtaHtml = '';
    if (tryItem) {
      const tOwned = tryItem.col === -1 || tryItem.starter || ownedSet.has(tryItem.id);
      const tKey = SLOT_TO_KEY[tryItem.slot];
      const tEquipped = tKey && baseApp[tKey] === tryItem.id;
      const tCanAfford = tOwned || (run.berries || 0) >= tryItem.price;
      const tLocked = Boolean(rawCatalog.find((x) => x.id === tryItem.id)?.lockedByRank);
      if (!tEquipped && !tLocked) {
        quickCtaHtml = `
          <button type="button" class="btn btn-xs btn-gold tailor-quick-cta" data-tailor-buy="${esc(tryItem.id)}" ${!tCanAfford ? 'disabled' : ''}>
            ${tOwned ? 'Vestir' : `Comprar (${formatBerries(tryItem.price)})`}
          </button>
        `;
      }
    }

    const cardsHtml = visibleCatalog.map((item) => {
      const isNone = item.col === -1;
      const owned = isNone || item.starter || ownedSet.has(item.id);
      const appKey = SLOT_TO_KEY[item.slot];
      const equipped = appKey && baseApp[appKey] === item.id;
      const isTried = tryMap[item.slot] === item.id || tryId === item.id;
      const cantAfford = !owned && (run.berries || 0) < item.price;
      const reqRankName = typeof item.rankIdxReq === 'number' ? (MARINE_RANKS[item.rankIdxReq]?.title || 'Oficial') : '';
      const lockedByRank = Boolean(item.lockedByRank);
      const canUnequip = equipped && Boolean(SLOT_TO_NONE[item.slot]) && !isNone;
      const thumbUrl = sheetsReady && !isNone ? composePartThumbSync(item.slot, item.id, previewApp) : null;

      return `
        <article
          class="tailor-card pixel-panel ${equipped ? 'is-equipped' : ''} ${isTried ? 'is-trying' : ''} ${lockedByRank ? 'is-rank-locked' : ''}"
          data-tailor-card="${esc(item.id)}"
        >
          <div class="tailor-card-top">
            <span class="tailor-slot-badge">${esc(SLOT_LABELS[item.slot] || item.slot)}</span>
            ${equipped ? '<span class="tailor-owned-tag is-eq">Em Uso ✓</span>' : owned ? '<span class="tailor-owned-tag">Seu</span>' : `<strong class="tailor-price">${esc(formatBerries(item.price))}</strong>`}
          </div>
          <div class="tailor-card-head">
            ${isNone
              ? '<div class="tailor-card-thumb is-none-thumb">—</div>'
              : thumbUrl
                ? `<img class="tailor-card-thumb pixel-art" src="${esc(thumbUrl)}" alt="${esc(item.label)}" />`
                : '<div class="tailor-card-thumb is-placeholder">···</div>'}
            <h4>${esc(item.label)}</h4>
          </div>
          ${item.gearStatsText ? `<div class="gear-stats-pill">${esc(item.gearStatsText)}</div>` : ''}
          ${lockedByRank ? `<p class="tailor-lock-note">⚖ Requer patente: <strong>${esc(reqRankName)}</strong></p>` : ''}
          <div class="tailor-card-btns">
            <button type="button" class="btn btn-xs ${isTried ? 'btn-teal' : 'btn-secondary'}" data-tailor-try="${esc(item.id)}">
              ${isTried ? 'Provando' : 'Provar'}
            </button>
            ${canUnequip ? `
              <button type="button" class="btn btn-xs btn-secondary" data-tailor-unequip="${esc(item.slot)}">
                Tirar
              </button>
            ` : `
              <button
                type="button"
                class="btn btn-xs ${equipped ? 'btn-secondary' : 'btn-gold'}"
                data-tailor-buy="${esc(item.id)}"
                ${equipped || lockedByRank || cantAfford ? 'disabled' : ''}
              >
                ${equipped ? 'Em Uso ✓' : owned ? 'Vestir' : lockedByRank ? 'Bloqueado' : 'Comprar'}
              </button>
            `}
          </div>
        </article>
      `;
    }).join('');

    const showColors = Boolean(state.tailorShowColors);

    return `
      <div class="tailor-layout">
        <aside class="tailor-preview-box pixel-panel ${showColors ? 'is-colors-open' : ''}">
          <div class="tailor-preview-top">
            <div class="tailor-preview-stage">
              <img class="tailor-preview-sprite pixel-art" data-tailor-preview-img src="${esc(preview.full)}" alt="${esc(run.protagonist.name)}" />
            </div>
            <div class="tailor-preview-meta">
              <div class="tailor-preview-caption">
                <strong>${tryItem ? esc(tryItem.label) : activeTryCount > 0 ? `Provando ${activeTryCount} peça(s)` : 'Visual Atual'}</strong>
                <span>${tryItem ? 'Toque em Comprar ou Vestir para aplicar!' : 'Toque em qualquer peça para provar ao vivo.'}</span>
                ${previewGearText ? `<div class="gear-stats-total">Bônus Equipado: <strong>${esc(previewGearText)}</strong></div>` : ''}
              </div>
              <div class="tailor-preview-actions">
                ${quickCtaHtml}
                ${activeTryCount > 0 || tryId ? '<button type="button" class="btn btn-xs btn-secondary" data-tailor-clear="1">Limpar Prova</button>' : ''}
                <button type="button" class="btn btn-xs btn-secondary tailor-colors-toggle" data-tailor-toggle-colors="1">
                  🎨 Cores ${showColors ? '▲' : '▼'}
                </button>
              </div>
            </div>
          </div>
          <div class="tailor-color-pick ${showColors ? 'is-open' : ''}">
            <small>Cor da Camisa</small>
            <div class="creator-swatches is-mini">
              ${CLOTH_PALETTES.map((p) => `
                <button
                  type="button"
                  class="creator-swatch is-mini ${baseApp.primaryColorId === p.id ? 'is-active' : ''}"
                  style="background:rgb(${p.ramp[1].join(',')})"
                  title="${esc(p.label)}"
                  aria-label="Camisa ${esc(p.label)}"
                  data-tailor-pri="${esc(p.id)}"
                ></button>
              `).join('')}
            </div>
            <small>Cor da Calça</small>
            <div class="creator-swatches is-mini">
              ${CLOTH_PALETTES.map((p) => `
                <button
                  type="button"
                  class="creator-swatch is-mini ${(baseApp.bottomColorId || 'azul') === p.id ? 'is-active' : ''}"
                  style="background:rgb(${p.ramp[1].join(',')})"
                  title="${esc(p.label)}"
                  aria-label="Calça ${esc(p.label)}"
                  data-tailor-bot="${esc(p.id)}"
                ></button>
              `).join('')}
            </div>
            <small>Cor de Detalhe</small>
            <div class="creator-swatches is-mini">
              ${CLOTH_PALETTES.map((p) => `
                <button
                  type="button"
                  class="creator-swatch is-mini ${baseApp.secondaryColorId === p.id ? 'is-active' : ''}"
                  style="background:rgb(${p.ramp[1].join(',')})"
                  title="${esc(p.label)}"
                  aria-label="Detalhe ${esc(p.label)}"
                  data-tailor-sec="${esc(p.id)}"
                ></button>
              `).join('')}
            </div>
          </div>
        </aside>
        <div class="tailor-main-col">
          ${filterBarHtml}
          <div class="tailor-grid">${cardsHtml || '<p class="muted-note">Nenhuma peça nesta categoria neste porto.</p>'}</div>
        </div>
      </div>
    `;
  }

  let bodyHtml = '';
  if (tab === 'dojo') bodyHtml = renderDojoTab();
  else if (tab === 'forge') bodyHtml = renderForgeTab();
  else if (tab === 'arsenal') bodyHtml = renderArsenalTab();
  else if (tab === 'blackmarket') bodyHtml = renderBlackMarketTab();
  else if (tab === 'sell') bodyHtml = renderSellTab();
  else if (tab === 'wardrobe' && isChronicle) bodyHtml = renderWardrobeTab();
  else bodyHtml = renderTavernTab();

  const leaveLabel = state.portTailorReturnToWorld ? '← Voltar à Carta Náutica' : 'Voltar ao Mapa';

  container.innerHTML = `
    <div class="decision-screen shop-screen">
      <header class="decision-header">
        <h1 class="pixel-yellow-title">Taverna e Mercador de ${esc(island.name)}</h1>
        <div class="shop-berries-pill">Seus Berries: <strong>${esc(formatBerries(run.berries))}</strong></div>
      </header>

      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${tab === 'tavern' ? 'is-active' : ''}" data-shop-tab="tavern">Taverna</button>
        <button type="button" class="subtab-btn ${tab === 'dojo' ? 'is-active' : ''}" data-shop-tab="dojo">🥋 Dojo</button>
        <button type="button" class="subtab-btn ${tab === 'forge' ? 'is-active' : ''}" data-shop-tab="forge">🔨 Forja</button>
        ${isChronicle ? `<button type="button" class="subtab-btn ${tab === 'wardrobe' ? 'is-active' : ''}" data-shop-tab="wardrobe">🧵 Alfaiate</button>` : ''}
        <button type="button" class="subtab-btn ${tab === 'arsenal' ? 'is-active' : ''}" data-shop-tab="arsenal">Arsenal</button>
        <button type="button" class="subtab-btn ${tab === 'blackmarket' ? 'is-active' : ''}" data-shop-tab="blackmarket">Frutas</button>
        <button type="button" class="subtab-btn ${tab === 'sell' ? 'is-active' : ''}" data-shop-tab="sell">Vender</button>
      </div>

      <div class="shop-tab-body">
        ${bodyHtml}
      </div>

      <div class="decision-footer-actions">
        <button type="button" class="btn btn-secondary" data-leave-shop="1">${esc(leaveLabel)}</button>
      </div>
    </div>
  `;

  if (tab === 'wardrobe' && isChronicle && !areCustomizerSheetsLoaded()) {
    preloadCustomizerSheets().then((ok) => {
      if (!ok || !container.isConnected || !areCustomizerSheetsLoaded()) return;
      actions.onRefresh();
    });
  }

  container.querySelectorAll('[data-dojo-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.dojoMemberUid = btn.dataset.dojoMember;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-dojo-upgrade-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.dojoUpgradeSlot;
      const res = upgradeMemberMove(run, state.dojoMemberUid, slot);
      if (res.ok) {
        playSpecial();
        actions.onSave();
        showToast(`${CREW_POOL[res.member.charId]?.shortName} evoluiu para ${res.nextMove.name}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-dojo-haki]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.dojoHaki;
      const res = learnHaki(run, state.dojoMemberUid, kind);
      if (res.ok) {
        playSpecial();
        actions.onSave();
        showToast(`${CREW_POOL[res.member.charId]?.shortName} despertou ${kind === 'armament' ? 'Haki do Armamento' : 'Haki da Observação'}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelector('[data-forge-hero-weapon]')?.addEventListener('click', () => {
    const res = upgradeProtagonistWeapon(run);
    if (res.ok) {
      playSpecial();
      actions.onSave();
      showToast(`Arma do protagonista forjada para +${res.level}!`, 'success');
    } else {
      showToast(res.reason, 'error');
    }
    actions.onRefresh();
  });

  container.querySelectorAll('[data-forge-equip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const eqId = btn.dataset.forgeEquip;
      const res = upgradeEquipment(run, eqId);
      if (res.ok) {
        playSpecial();
        actions.onSave();
        showToast(`${EQUIPMENTS[eqId]?.name} forjado para +${res.level}!`, 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  const toggleTryItem = (id) => {
    const item = getCosmeticById(id);
    if (!item) return;
    const map = getTryMap();
    if (map[item.slot] === id && state.tailorTryItemId === id) {
      delete map[item.slot];
      state.tailorTryItemId = null;
    } else {
      map[item.slot] = id;
      state.tailorTryItemId = id;
    }
    actions.onRefresh();
  };

  container.querySelectorAll('[data-tailor-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.tailorSlotFilter = btn.dataset.tailorFilter;
      actions.onRefresh();
    });
  });

  container.querySelector('[data-tailor-toggle-colors]')?.addEventListener('click', () => {
    playClick();
    state.tailorShowColors = !state.tailorShowColors;
    actions.onRefresh();
  });

  container.querySelector('[data-tailor-clear]')?.addEventListener('click', () => {
    playClick();
    state.tailorTryItemId = null;
    state.tailorTryMap = {};
    actions.onRefresh();
  });

  container.querySelectorAll('[data-tailor-card]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      playClick();
      toggleTryItem(card.dataset.tailorCard);
    });
  });

  container.querySelectorAll('[data-tailor-try]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      toggleTryItem(btn.dataset.tailorTry);
    });
  });

  container.querySelectorAll('[data-tailor-unequip]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slot = btn.dataset.tailorUnequip;
      const noneId = SLOT_TO_NONE[slot];
      const appKey = SLOT_TO_KEY[slot];
      if (!noneId || !appKey) return;
      playClick();
      const nextApp = { ...(run.protagonist.appearance || {}), [appKey]: noneId };
      const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
      updateProtagonistAppearance(run, { [appKey]: noneId }, composed);
      if (state.tailorTryMap) delete state.tailorTryMap[slot];
      actions.onSave();
      showToast('Peça removida!', 'info');
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-tailor-buy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.tailorBuy;
      const item = getCosmeticById(id);
      if (!item) return;
      const appKey = SLOT_TO_KEY[item.slot];
      const nextApp = { ...(run.protagonist.appearance || {}), ...(appKey ? { [appKey]: id } : {}) };
      const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
      const res = item.col === -1
        ? updateProtagonistAppearance(run, appKey ? { [appKey]: id } : {}, composed)
        : buyWardrobeItem(run, id, composed);
      if (res.ok) {
        playCoin();
        if (state.tailorTryMap) delete state.tailorTryMap[item.slot];
        if (state.tailorTryItemId === id) state.tailorTryItemId = null;
        actions.onSave();
        showToast(
          item.col === -1
            ? `${item.label} aplicado!`
            : res.alreadyOwned
              ? `${item.label} equipado!`
              : `${item.label} comprado e vestido!`,
          'success'
        );
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-tailor-pri]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      playClick();
      const nextApp = { ...(run.protagonist.appearance || {}), primaryColorId: btn.dataset.tailorPri };
      const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
      updateProtagonistAppearance(run, { primaryColorId: btn.dataset.tailorPri }, composed);
      actions.onSave();
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-tailor-bot]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      playClick();
      const nextApp = { ...(run.protagonist.appearance || {}), bottomColorId: btn.dataset.tailorBot };
      const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
      updateProtagonistAppearance(run, { bottomColorId: btn.dataset.tailorBot }, composed);
      actions.onSave();
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-tailor-sec]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      playClick();
      const nextApp = { ...(run.protagonist.appearance || {}), secondaryColorId: btn.dataset.tailorSec };
      const composed = await composeAvatarAsync(nextApp, { name: run.protagonist.name, type: run.protagonist.type });
      updateProtagonistAppearance(run, { secondaryColorId: btn.dataset.tailorSec }, composed);
      actions.onSave();
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-shop-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      state.shopTab = btn.dataset.shopTab;
      actions.onRefresh();
    });
  });

  container.querySelectorAll('[data-sell-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.sellKind;
      const ref = kind === 'consumable' ? btn.dataset.sellRef : Number(btn.dataset.sellRef);
      const res = sellBagItem(run, kind, ref);
      if (res.ok) {
        playCoin();
        actions.onSave();
        showToast(`${res.name} vendido por +${formatBerries(res.earned)}!`, 'success');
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
      const addRes = addFruitToBagUnique(run, entry.id);
      if (!addRes.ok) {
        showToast('Seu bando já possui essa Akuma no Mi!', 'error');
        return;
      }
      run.berries -= entry.price;
      entry.bought = true;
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

  const portraitHtml = `<div class="event-scene-wrap">${eventSceneHtml(ev.id, ev.title)}</div>`;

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

      if (run.faction !== 'marine' && typeof eff.bounty === 'number' && eff.bounty !== 0) {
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

      const ownedFruitsInEvent = getOwnedFruitIds(run);
      if (eff.fruitId && FRUITS[eff.fruitId]) {
        const addRes = addFruitToBagUnique(run, eff.fruitId);
        if (addRes.ok) {
          playSpecial();
          summaryTags.push({ kind: 'fruit', id: eff.fruitId, label: FRUITS[eff.fruitId].name });
        } else {
          run.berries += 150;
          playCoin();
          summaryTags.push('+150 Berries (fruta já possuída)');
        }
      } else if (eff.randomFruit) {
        const pool = FRUIT_LIST.filter((f) => f.shopEligible && !ownedFruitsInEvent.has(f.id));
        const pickedFruit = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null;
        if (pickedFruit && addFruitToBagUnique(run, pickedFruit.id).ok) {
          playSpecial();
          summaryTags.push({ kind: 'fruit', id: pickedFruit.id, label: pickedFruit.name });
        } else {
          run.berries += 180;
          playCoin();
          summaryTags.push('+180 Berries (tesouro alternativo)');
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
  const moveEligible = allMembers.filter((m) => getMemberUpgradeableSkills(m).some((s) => s.canUpgrade));

  if (!Array.isArray(node.payload.treasureOptions) || node.payload.treasureOptions.length !== 3) {
    const tier = island.shopTier || 1;
    const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const ownedFruits = getOwnedFruitIds(run);

    const commonEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Comum');
    const rareEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Rara');
    const legEquips = EQUIPMENT_LIST.filter((e) => e.rarity === 'Lendária');
    const epicFruits = FRUIT_LIST.filter((f) => f.shopEligible && f.rarity !== 'Lendária' && !ownedFruits.has(f.id));
    const legFruits = FRUIT_LIST.filter((f) => f.shopEligible && f.rarity === 'Lendária' && !ownedFruits.has(f.id));

    const poolsByRarity = {
      Comum: [
        () => ({ kind: 'berries_stash', rarity: 'Comum', berries: 110 + tier * 35 }),
        () => ({ kind: 'baratie_rations', rarity: 'Comum' }),
        () => ({ kind: 'combat_diary', rarity: 'Comum', xp: 90 + tier * 35 }),
        () => ({ kind: 'equipment', rarity: 'Comum', equipId: pickFrom(commonEquips.length ? commonEquips : EQUIPMENT_LIST).id })
      ],
      Rara: [
        () => ({ kind: 'elixir', rarity: 'Rara', berriesBonus: 75 + tier * 25 }),
        () => ({ kind: 'equipment', rarity: 'Rara', equipId: pickFrom(rareEquips.length ? rareEquips : EQUIPMENT_LIST).id }),
        () => ({ kind: 'tactical_pouch', rarity: 'Rara', berriesBonus: 60 + tier * 15 }),
        () => ({ kind: 'log_pose_chart', rarity: 'Rara', berriesBonus: 80 + tier * 20, xp: 75 + tier * 20 }),
        ...(moveEligible.length > 0 ? [() => ({ kind: 'move_upgrade', rarity: 'Rara' })] : [])
      ],
      Épica: [
        ...(armEligible.length > 0 ? [() => ({ kind: 'haki_armament', rarity: 'Épica' })] : []),
        ...(obsEligible.length > 0 ? [() => ({ kind: 'haki_observation', rarity: 'Épica' })] : []),
        ...(epicFruits.length > 0 ? [() => ({ kind: 'fruit', rarity: 'Épica', fruitId: pickFrom(epicFruits).id })] : []),
        ...(moveEligible.length > 0 ? [() => ({ kind: 'move_upgrade', rarity: 'Épica', bonusBerries: 70 })] : [])
      ],
      Lendária: [
        () => ({ kind: 'poneglyph_copy', rarity: 'Lendária', xp: 240 + tier * 40, berriesBonus: 150 + tier * 35 }),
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
          <strong>Escolha o tripulante e qual técnica evoluir gratuitamente:</strong>
          <button type="button" class="btn btn-xs btn-secondary" data-tr-cancel="1">Voltar</button>
        </div>
        <div class="bonus-picker-list">
          ${moveEligible.map((m) => {
            const tpl = CREW_POOL[m.charId];
            const upgradeableSkills = getMemberUpgradeableSkills(m).filter((s) => s.canUpgrade);
            return `
              <div class="bonus-member-row is-skill-pick">
                <div class="bonus-member-info">
                  <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="" />
                  <div>
                    <strong>${esc(tpl?.shortName || m.charId)} (Nv.${m.level})</strong>
                    <div class="bonus-skill-btns">
                      ${upgradeableSkills.map((sk) => {
                        const diffs = buildMoveDiffPills(sk.currentMove, sk.nextMove);
                        return `
                          <button
                            type="button"
                            class="btn btn-xs btn-gold"
                            data-tr-move-uid="${esc(m.uid)}"
                            data-tr-move-slot="${esc(sk.skillSlot)}"
                            title="${esc(diffs.join(' | '))}"
                          >
                            ${esc(sk.icon)} ${esc(sk.badge)}: ${esc(sk.nextMove.name)}
                          </button>
                        `;
                      }).join('')}
                    </div>
                  </div>
                </div>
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
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'manual_armamento', 36)}</div>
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
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'manual_observacao', 36)}</div>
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
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'pergaminho_tecnica', 36)}</div>
          <h3>Evolução de Técnica</h3>
          <p>Evolui gratuitamente 1 técnica (Básico, Área, Fruta ou Especiais) de um tripulante${opt.bonusBerries ? ` + ${formatBerries(opt.bonusBerries)}` : ''}.</p>
          <button type="button" class="btn btn-xs ${pickMode === 'move_upgrade' ? 'btn-secondary' : 'btn-gold'} btn-block" data-tr-mode="move_upgrade" ${moveEligible.length === 0 ? 'disabled' : ''}>
            ${moveEligible.length === 0 ? 'Todos no nível máximo' : 'Escolher Técnica'}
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
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'anel_tesouro', 36)}</div>
          <h3>Baú de Berries Piratas</h3>
          <p>Saqueie <strong>${formatBerries(opt.berries || 150)}</strong> direto para o cofre do navio.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Coletar Berries</button>
        </article>
      `;
    }
    if (opt.kind === 'baratie_rations') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('consumable', 'carne_osso', 36)}</div>
          <h3>Provisões do Baratie</h3>
          <p>Receba <strong>2x Carne com Osso</strong> e <strong>1x Saque de Binks</strong> para recuperar o bando.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Guardar Provisões</button>
        </article>
      `;
    }
    if (opt.kind === 'combat_diary') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'bandana_pirata', 36)}</div>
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
          <p>Receba <strong>2x Bomba de Fumaça</strong>, <strong>1x Bala de Canhão</strong> e <strong>${formatBerries(opt.berriesBonus || 80)}</strong>.</p>
          <button type="button" class="btn btn-xs btn-gold btn-block" data-tr-instant-idx="${idx}">Pegar Arsenal</button>
        </article>
      `;
    }
    if (opt.kind === 'log_pose_chart') {
      return `
        <article class="island-bonus-card pixel-panel treasure-rarity-${rSlug}">
          <div class="treasure-card-top">${badge}</div>
          <div class="treasure-card-icon">${itemIconHtml('equipment', 'log_pose', 36)}</div>
          <h3>Carta Náutica Rara</h3>
          <p>Rota segura que rende <strong>${formatBerries(opt.berriesBonus || 100)}</strong>, <strong>+${opt.xp || 95} XP</strong> e cura <strong>35% HP</strong> dos conscientes.</p>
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
        <h1 class="pixel-yellow-title">Baú de Tesouro!</h1>
        <p class="treasure-sub">${esc(island.name)} - escolha 1 recompensa</p>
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
        if (fruit && addFruitToBagUnique(run, fruit.id).ok) {
          playSpecial();
          showToast(`${fruit.name} guardada na bolsa!`, 'success');
        } else {
          run.berries += 150;
          playCoin();
          showToast('Fruta repetida convertida em +150 Berries!', 'info');
        }
      } else if (opt.kind === 'berries_stash') {
        const amt = opt.berries || 150;
        run.berries += amt;
        playCoin();
        showToast(`+${formatBerries(amt)} coletados!`, 'success');
      } else if (opt.kind === 'baratie_rations') {
        run.bag.consumables.carne_osso = (run.bag.consumables.carne_osso || 0) + 2;
        run.bag.consumables.saque_binks = (run.bag.consumables.saque_binks || 0) + 1;
        playHeal();
        showToast('Provisões do Baratie adicionadas à bolsa!', 'success');
      } else if (opt.kind === 'combat_diary') {
        const xp = opt.xp || 120;
        grantXpToCrew(run, xp);
        playSpecial();
        showToast(`+${xp} XP concedidos a toda a tripulação!`, 'success');
      } else if (opt.kind === 'tactical_pouch') {
        run.bag.consumables.bomba_fumaca = (run.bag.consumables.bomba_fumaca || 0) + 2;
        run.bag.consumables.bala_canhao = (run.bag.consumables.bala_canhao || 0) + 1;
        run.berries += opt.berriesBonus || 80;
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
      const slot = btn.dataset.trMoveSlot || 'classSpecial';
      const res = upgradeMemberMove(run, btn.dataset.trMoveUid, slot, { free: true });
      if (!res.ok) {
        showToast(res.reason, 'error');
        return;
      }
      if (moveOpt?.bonusBerries) {
        run.berries += moveOpt.bonusBerries;
      }
      playSpecial();
      state.treasurePickMode = null;
      showToast(`${CREW_POOL[res.member.charId]?.shortName} evoluiu para ${res.nextMove.name}!`, 'success');
      actions.onCompleteTreasure();
    });
  });
}
