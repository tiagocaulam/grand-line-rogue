import { CREW_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { EQUIPMENTS, CONSUMABLES } from '../data/items.js';
import { ISLAND_LIST } from '../data/islands.js';
import {
  xpToNext,
  computeCharacterStats,
  computeCrewSynergies,
  canEatFruit,
  eatDevilFruit,
  equipItemToMember,
  swapCrewMember,
  moveToActive,
  moveToBench,
  useConsumableOutOfBattle,
  getMemberActiveSpecial,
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
    const renderMemberCard = (member, zone) => {
      const tpl = CREW_POOL[member.charId];
      const stats = computeCharacterStats(member, run.crew, run.bench);
      const maxHp = Math.max(1, stats.maxHp);
      const hpRatio = Math.max(0, Math.min(1, member.hp / maxHp));
      const nextXp = xpToNext(member.level);
      const xpPct = Math.max(0, Math.min(100, Math.round((member.xp / Math.max(1, nextXp)) * 100)));
      const typeMeta = getTypeMeta(tpl?.type || 'STR');
      const fruit = member.fruitId ? FRUITS[member.fruitId] : null;
      const equip = member.equipId ? EQUIPMENTS[member.equipId] : null;
      const activeSpecial = getMemberActiveSpecial(member);
      const hasArm = Boolean(member.haki?.armament);
      const hasObs = Boolean(member.haki?.observation);
      const bountyLabel = member.bounty > 0 ? formatBounty(member.bounty) : 'Sem recompensa ainda';
      const isSwapSelected = swapSourceUid === member.uid;
      const canSwapTarget = Boolean(swapSourceUid && swapSourceUid !== member.uid);

      return `
        <article class="crew-manage-card pixel-panel ${isSwapSelected ? 'is-swap-selected' : ''}">
          <div class="crew-card-head">
            <img class="crew-card-avatar" ${getPortraitAttrs(tpl?.images?.full || tpl?.images?.thumb, tpl?.shortName || member.charId, tpl?.type)} alt="${esc(tpl?.name || member.charId)}" />
            <div class="crew-card-title-col">
              <div class="crew-card-name-row">
                <h3 class="crew-card-name">${esc(tpl?.name || member.charId)}</h3>
                <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
              </div>
              <div class="crew-card-sub">
                <span>Nv. ${member.level}</span>
                <span>${esc(tpl?.role || 'Pirata')}</span>
              </div>
              <div class="hp-bar-track">
                <div class="hp-bar-fill ${getHpClass(hpRatio)}" style="width:${Math.round(hpRatio * 100)}%"></div>
              </div>
              <div class="crew-hp-xp-row">
                <span>HP ${member.hp}/${maxHp}</span>
                <span>XP ${member.xp}/${nextXp} (${xpPct}%)</span>
              </div>
            </div>
          </div>

          <div class="crew-bounty-row">
            <span class="crew-bounty-label">Cartaz</span>
            <strong class="crew-bounty-val">${esc(bountyLabel)}</strong>
          </div>

          <div class="crew-stats-grid">
            <div class="mini-stat"><span>ATQ</span><strong>${stats.atk}</strong></div>
            <div class="mini-stat"><span>DEF</span><strong>${stats.def}</strong></div>
            <div class="mini-stat"><span>VEL</span><strong>${stats.spd}</strong></div>
            <div class="mini-stat"><span>VON</span><strong>${stats.wil}</strong></div>
            <div class="mini-stat"><span>CRIT</span><strong>${Math.round(stats.critChance * 100)}%</strong></div>
            <div class="mini-stat"><span>ESQ</span><strong>${Math.round(stats.evasion * 100)}%</strong></div>
          </div>

          <div class="crew-special-box">
            <div class="crew-special-head">
              <span>Especial (${esc(getDmgKindLabel(activeSpecial.dmgKind))})</span>
              <span>Poder ${Math.round((activeSpecial.power || 1.5) * 100)}%</span>
            </div>
            <div class="crew-special-name">${esc(activeSpecial.name)}</div>
          </div>

          ${(hasArm || hasObs) ? `
            <div class="crew-haki-row">
              ${hasArm ? `<span class="haki-badge is-armament">Haki Armamento</span>` : ''}
              ${hasObs ? `<span class="haki-badge is-observation">Haki Observação</span>` : ''}
            </div>
          ` : ''}

          <div class="crew-gear-rows">
            <div class="crew-gear-tag">
              ${fruit ? itemIconHtml('fruit', fruit.id, 18) : iconSvg('fruit', 14)}
              <span>${fruit ? esc(fruit.name) : 'Sem Akuma no Mi'}</span>
            </div>
            <div class="crew-gear-tag">
              ${equip ? itemIconHtml('equipment', equip.id, 18) : iconSvg('shield', 14)}
              <span>${equip ? esc(equip.name) : 'Sem Equipamento'}</span>
              ${stats.equipAffinityActive ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
            </div>
          </div>

          ${tpl?.boardPassive ? `
            <div class="crew-passive-note">
              <strong>No Navio:</strong> ${esc(tpl.boardPassive)}
            </div>
          ` : ''}

          <div class="crew-card-actions">
            ${canSwapTarget
              ? `<button type="button" class="btn btn-xs btn-gold" data-swap-with="${esc(member.uid)}">Trocar com Selecionado</button>`
              : `<button type="button" class="btn btn-xs ${isSwapSelected ? 'btn-gold' : 'btn-secondary'}" data-select-swap="${esc(member.uid)}">
                  ${isSwapSelected ? 'Cancelar Troca' : 'Trocar Posição'}
                </button>`
            }
            ${zone === 'crew'
              ? (run.crew.length > 1
                  ? `<button type="button" class="btn btn-xs btn-secondary" data-to-bench="${esc(member.uid)}">Enviar ao Convés</button>`
                  : `<span class="crew-lock-note">Titular obrigatório</span>`)
              : (run.crew.length < 4
                  ? `<button type="button" class="btn btn-xs btn-gold" data-to-active="${esc(member.uid)}">Mover para Titular</button>`
                  : `<span class="crew-lock-note">Equipe cheia (4/4)</span>`)
            }
          </div>
        </article>
      `;
    };

    const synHtml = synergies.length > 0
      ? synergies.map((s) => `
          <div class="synergy-chip">
            <div class="synergy-head-row">
              <span class="synergy-name">${esc(s.name)}</span>
              ${s.fromBench ? `<span class="synergy-bench-badge">(Convés)</span>` : ''}
            </div>
            <span class="synergy-desc">${esc(s.description)}</span>
          </div>
        `).join('')
      : `<p class="muted-note">Combine funções como Cozinheiro, Navegador, Médico, Atirador ou Espadachins para ativar sinergias.</p>`;

    return `
      <div class="crew-roster-layout">
        <section class="crew-section">
          <div class="section-heading-row">
            <h2 class="section-title">Titulares na Linha de Frente (${run.crew.length}/4)</h2>
            ${swapSourceUid ? `<span class="swap-hint">Escolha outro pirata para concluir a troca</span>` : ''}
          </div>
          <div class="crew-cards-grid">
            ${(run.crew || []).map((m) => renderMemberCard(m, 'crew')).join('')}
          </div>
        </section>

        <section class="crew-section">
          <h2 class="section-title">Convés / Reservas (${(run.bench || []).length})</h2>
          ${(run.bench || []).length > 0
            ? `<div class="crew-cards-grid">${run.bench.map((m) => renderMemberCard(m, 'bench')).join('')}</div>`
            : `<div class="pixel-panel muted-box">Nenhum pirata no convés no momento.</div>`
          }
        </section>

        <section class="crew-section pixel-panel">
          <h2 class="section-title">Sinergias Ativas</h2>
          <div class="synergy-list synergy-list-grid">${synHtml}</div>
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
            <img class="fruit-card-img" ${getFruitImageAttrs(fruit.id, fruit.name)} alt="${esc(fruit.name)}" />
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
      const eq = m.equipId ? EQUIPMENTS[m.equipId] : null;
      const affinityMatch = eq ? isEquipAffinityMatch(m.charId, eq) : false;
      return `
        <div class="equip-member-row pixel-panel">
          <div class="equip-member-left">
            <img class="picker-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
            <div>
              <div class="equip-member-title">
                <strong>${esc(tpl?.shortName || m.charId)} (Nv.${m.level})</strong>
                ${affinityMatch ? `<span class="affinity-badge">AFINIDADE</span>` : ''}
              </div>
              <div class="equip-slot-text">
                ${eq
                  ? `<span class="equip-inline-line">${itemIconHtml('equipment', eq.id, 28)}<span><strong>${esc(eq.name)}</strong>: ${esc(eq.shortEffect)}</span></span>`
                  : 'Nenhum equipamento equipado'}
              </div>
            </div>
          </div>
          ${eq
            ? `<button type="button" class="btn btn-xs btn-secondary" data-unequip-uid="${esc(m.uid)}">Remover</button>`
            : `<span class="muted-tag">Livre</span>`
          }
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

    const individualBountiesHtml = allMembers.map((m) => {
      const tpl = CREW_POOL[m.charId];
      const val = m.bounty > 0 ? formatBounty(m.bounty) : 'Sem recompensa ainda';
      return `
        <div class="wanted-member-row">
          <div class="wanted-member-left">
            <img class="wanted-member-avatar" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
            <div>
              <strong>${esc(tpl?.shortName || m.charId)}</strong>
              <span>Nv. ${m.level} | ${esc(tpl?.role || 'Pirata')}</span>
            </div>
          </div>
          <strong class="wanted-member-bounty">${esc(val)}</strong>
        </div>
      `;
    }).join('');

    return `
      <div class="wanted-layout">
        <div class="wanted-poster">
          <div class="wanted-header">WANTED</div>
          <div class="wanted-sub">DEAD OR ALIVE</div>
          <div class="wanted-frame">
            <img class="wanted-portrait" ${getPortraitAttrs(capTpl?.images?.full || capTpl?.images?.thumb, capTpl?.name || 'Capitão', capTpl?.type)} alt="${esc(capTpl?.name || 'Capitão')}" />
          </div>
          <div class="wanted-name">${esc((capTpl?.name || 'Capitão Pirata').toUpperCase())}</div>
          <div class="wanted-crew-name">${esc(crewTitle)}</div>
          <div class="wanted-bounty">${esc(formatBounty(run.bounty))}</div>
          <div class="wanted-footer">EAST BLUE ROGUE MARINES</div>
        </div>

        <div class="wanted-progress pixel-panel">
          <h2 class="section-title">Selos do East Blue</h2>
          <div class="wanted-stamps-list">${stamps}</div>

          <h3 class="wanted-sub-heading">Recompensas Individuais do Bando</h3>
          <div class="wanted-members-list">${individualBountiesHtml}</div>

          <div class="wanted-run-stats">
            <div><span>Batalhas Vencidas</span><strong>${run.stats?.battlesWon || 0}</strong></div>
            <div><span>Chefes Derrotados</span><strong>${run.stats?.bossesDefeated || 0}/3</strong></div>
            <div><span>Tripulantes</span><strong>${allMembers.length}</strong></div>
            <div><span>Dano Total</span><strong>${run.stats?.totalDamage || 0}</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  let bodyHtml = '';
  if (activeTab === 'fruits') bodyHtml = renderFruitsTab();
  else if (activeTab === 'equips') bodyHtml = renderEquipTab();
  else if (activeTab === 'wanted') bodyHtml = renderWantedTab();
  else bodyHtml = renderRosterTab();

  container.innerHTML = `
    <div class="crew-screen">
      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${activeTab === 'roster' ? 'is-active' : ''}" data-crew-tab="roster">Tripulação</button>
        <button type="button" class="subtab-btn ${activeTab === 'fruits' ? 'is-active' : ''}" data-crew-tab="fruits">
          Akuma no Mi (${(run.bag?.fruits || []).length})
        </button>
        <button type="button" class="subtab-btn ${activeTab === 'equips' ? 'is-active' : ''}" data-crew-tab="equips">
          Equipamentos (${(run.bag?.equips || []).length})
        </button>
        <button type="button" class="subtab-btn ${activeTab === 'wanted' ? 'is-active' : ''}" data-crew-tab="wanted">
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
      const res = equipItemToMember(run, btn.dataset.unequipUid, null);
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
      const res = equipItemToMember(run, uid, equipId);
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
  const allMembers = [...(run.crew || []), ...(run.bench || [])];
  const pendingHealId = state.pendingBagItemId || null;

  const consHtml = consumables.length > 0
    ? consumables.map(([itemId, qty]) => {
        const item = CONSUMABLES[itemId];
        if (!item) return '';
        const isPicking = pendingHealId === itemId;
        return `
          <article class="bag-item-card pixel-panel">
            <div class="bag-item-top-row">
              ${itemIconHtml('consumable', itemId, 28)}
              <div class="bag-item-head">
                <h3>${esc(item.name)}</h3>
                <span class="qty-badge">x${qty}</span>
              </div>
            </div>
            <p class="bag-item-desc">${esc(item.shortEffect)}</p>
            <div class="bag-item-actions">
              ${item.usableOutOfBattle
                ? `<button type="button" class="btn btn-xs btn-gold" data-bag-use="${esc(itemId)}">${isPicking ? 'Cancelar' : 'Usar Agora'}</button>`
                : `<span class="muted-tag">Uso apenas em combate</span>`
              }
            </div>
            ${isPicking ? `
              <div class="equip-picker-grid">
                ${allMembers.map((m) => {
                  const tpl = CREW_POOL[m.charId];
                  const stats = computeCharacterStats(m, run.crew, run.bench);
                  return `
                    <button type="button" class="btn btn-xs btn-secondary" data-bag-target-item="${esc(itemId)}" data-bag-target-uid="${esc(m.uid)}">
                      ${esc(tpl?.shortName || m.charId)} (${m.hp}/${stats.maxHp})
                    </button>
                  `;
                }).join('')}
              </div>
            ` : ''}
          </article>
        `;
      }).join('')
    : `<div class="pixel-panel muted-box">Nenhum consumível na bolsa.</div>`;

  container.innerHTML = `
    <div class="bag-screen">
      <section class="crew-section">
        <h2 class="section-title">Suprimentos & Consumíveis</h2>
        <div class="bag-cards-grid">${consHtml}</div>
      </section>

      <section class="bag-shortcuts-row">
        <div class="pixel-panel bag-shortcut-card">
          <h3>Akuma no Mi Guardadas: ${(run.bag?.fruits || []).length}</h3>
          <p>Gerencie frutas e escolha quem vai comer na aba de Akuma no Mi.</p>
          <button type="button" class="btn btn-xs btn-gold" data-open-crew-tab="fruits">Abrir Akuma no Mi</button>
        </div>
        <div class="pixel-panel bag-shortcut-card">
          <h3>Equipamentos Guardados: ${(run.bag?.equips || []).length}</h3>
          <p>Equipe espadas, roupas e acessórios nos seus tripulantes.</p>
          <button type="button" class="btn btn-xs btn-gold" data-open-crew-tab="equips">Abrir Equipamentos</button>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-open-crew-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      actions.onOpenCrewTab(btn.dataset.openCrewTab);
    });
  });

  container.querySelectorAll('[data-bag-use]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const itemId = btn.dataset.bagUse;
      const item = CONSUMABLES[itemId];
      if (!item) return;
      if (item.effect?.target === 'party') {
        const res = useConsumableOutOfBattle(run, itemId, null);
        state.pendingBagItemId = null;
        if (res.ok) {
          playHeal();
          actions.onSave();
          showToast(`${item.name} utilizado em todo o bando!`, 'success');
        } else {
          showToast(res.reason, 'error');
        }
        actions.onRefresh();
      } else {
        playClick();
        state.pendingBagItemId = state.pendingBagItemId === itemId ? null : itemId;
        actions.onRefresh();
      }
    });
  });

  container.querySelectorAll('[data-bag-target-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const itemId = btn.dataset.bagTargetItem;
      const uid = btn.dataset.bagTargetUid;
      const res = useConsumableOutOfBattle(run, itemId, uid);
      state.pendingBagItemId = null;
      if (res.ok) {
        playHeal();
        actions.onSave();
        showToast('Tripulante recuperado!', 'success');
      } else {
        showToast(res.reason, 'error');
      }
      actions.onRefresh();
    });
  });
}
