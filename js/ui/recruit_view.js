import { CREW_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { MAX_MARINE_SHICHIBUKAI, isPirateCrewId, countMarineShichibukai } from '../data/factions.js';
import {
  MAX_ACTIVE_CREW,
  getShipCapacity,
  getTotalCrewCount,
  getRecruitCandidates,
  markRecruitCandidatesSeen,
  computeCharacterStats,
  createCrewMember
} from '../core/state.js';
import {
  esc,
  getTypeMeta,
  getDmgKindLabel,
  getMovePowerValue,
  getPortraitAttrs,
  iconSvg,
  roleIconHtml
} from './helpers.js';
import { getTrimmedSpriteUrl, getUnitBattleSpriteUrl } from './sprite_trim.js';

function getRarityClass(rarity) {
  const clean = String(rarity || 'Comum')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-');
  return `rarity-${clean}`;
}

function getRecruitLevel(run) {
  const all = [...(run.crew || []), ...(run.bench || [])];
  if (all.length === 0) return 1;
  const avg = all.reduce((sum, m) => sum + (m.level || 1), 0) / all.length;
  return Math.max(1, Math.round(avg));
}

export function renderRecruitView(container, run, node, actions) {
  if (!node.payload) node.payload = {};
  if (!Array.isArray(node.payload.candidateIds)) {
    const picked = getRecruitCandidates(run, 3);
    markRecruitCandidatesSeen(run, picked);
    node.payload.candidateIds = picked.map((c) => c.id);
    if (typeof actions.onSave === 'function') actions.onSave();
  }

  const isMarineChronicle = run.mode === 'chronicle' && run.faction === 'marine';
  const shichibukaiCount = isMarineChronicle ? countMarineShichibukai(run) : 0;
  const ownedSet = new Set([...(run.crew || []), ...(run.bench || [])].map((m) => m.charId));
  const candidateIds = node.payload.candidateIds.filter((id) => CREW_POOL[id] && !ownedSet.has(id));
  const recruitLevel = node.payload.recruitLevel || getRecruitLevel(run);
  node.payload.recruitLevel = recruitLevel;
  const totalCrew = getTotalCrewCount(run);
  const shipCap = getShipCapacity(run);
  const isShipFull = totalCrew >= shipCap;
  const pendingReplaceId = node.payload.pendingReplaceId || null;
  const pendingShichibukaiOnly = Boolean(node.payload.pendingShichibukaiOnly);

  const cardsHtml = candidateIds.map((charId) => {
    const tpl = CREW_POOL[charId];
    const isShichibukaiCand = isMarineChronicle && isPirateCrewId(charId);
    const shichiCapReached = isShichibukaiCand && shichibukaiCount >= MAX_MARINE_SHICHIBUKAI;
    const previewMember = createCrewMember(charId, recruitLevel);
    const stats = computeCharacterStats(previewMember, run.crew, run.bench);
    const typeMeta = getTypeMeta(tpl.type);
    const rarityLabel = tpl.rarity || 'Comum';
    const nativeFruit = tpl.nativeFruitId ? FRUITS[tpl.nativeFruitId] : null;
    const basicMove = tpl.basicMove || { name: 'Golpe Básico', dmgKind: tpl.role === 'Atirador' ? 'RANGED' : 'MELEE', power: 1.0 };
    const fruitMove = nativeFruit?.fruitMove || null;
    const special = tpl.moveTree?.[0] || tpl.specialMove;
    const boardPassive = tpl.boardPassive || '';
    const heroSpriteUrl = getUnitBattleSpriteUrl(tpl);
    const btnLabel = shichiCapReached
      ? 'Substituir Shichibukai'
      : isShipFull
        ? 'Substituir Alguém'
        : isShichibukaiCand
          ? 'Recrutar Shichibukai'
          : 'Recrutar';

    return `
      <article class="recruit-card pixel-panel ${isShichibukaiCand ? 'is-shichibukai-card' : ''}">
        <div class="recruit-hero-stage" style="--type-accent:${esc(typeMeta.color)};--type-bg:${esc(typeMeta.bg)}">
          <div class="recruit-hero-top-pills">
            <span class="recruit-lvl">Nv. ${recruitLevel}</span>
            <span class="rarity-pill ${esc(getRarityClass(rarityLabel))}">${esc(rarityLabel)}</span>
            <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          </div>
          ${isShichibukaiCand ? `<span class="shichibukai-badge">⚖ SHICHIBUKAI (Sem Recompensa)</span>` : ''}
          <img
            class="recruit-hero-sprite"
            data-recruit-sprite="${esc(heroSpriteUrl)}"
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

        ${isShichibukaiCand ? `
          <div class="shichibukai-note">Acordo com o Governo Mundial: luta pela Marinha sem aumentar sua recompensa. (${shichibukaiCount}/${MAX_MARINE_SHICHIBUKAI})</div>
        ` : ''}

        ${boardPassive ? `
          <div class="recruit-passive-box">
            <span class="recruit-passive-label">No Navio:</span>
            <span class="recruit-passive-text">${esc(boardPassive)}</span>
          </div>
        ` : ''}

        <div class="recruit-move-box">
          <div class="recruit-move-head">
            <span class="recruit-move-label">Especial</span>
            <span class="recruit-move-kind">${esc(getDmgKindLabel(special.dmgKind))}${special.target === 'all' ? ' · Área' : ''} · Poder ${getMovePowerValue(special, 1.5)}</span>
          </div>
          <div class="recruit-move-name">${esc(special.name)}</div>
          <div class="recruit-move-sub">
            <span>Básico: <strong>${esc(basicMove.name)}</strong> (${esc(getDmgKindLabel(basicMove.dmgKind))})</span>
            ${fruitMove ? `<span>Fruta: <strong>${esc(fruitMove.name)}</strong> (${fruitMove.target === 'all' ? 'Área' : fruitMove.target === 'two' ? '2 alvos' : 'Alcance'})</span>` : ''}
          </div>
        </div>

        <div class="recruit-stats-compact" aria-label="Atributos secundários">
          <div class="recruit-stat-chip"><span>HP</span><strong>${stats.maxHp}</strong></div>
          <div class="recruit-stat-chip"><span>ATQ</span><strong>${stats.atk}</strong></div>
          <div class="recruit-stat-chip"><span>DEF</span><strong>${stats.def}</strong></div>
          <div class="recruit-stat-chip"><span>VEL</span><strong>${stats.spd}</strong></div>
          <div class="recruit-stat-chip"><span>VON</span><strong>${stats.wil}</strong></div>
        </div>

        <button type="button" class="btn btn-gold btn-block" data-recruit-id="${esc(charId)}" data-is-shichi="${isShichibukaiCand ? '1' : '0'}">
          ${btnLabel}
        </button>
      </article>
    `;
  }).join('');

  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const replacePool = pendingShichibukaiOnly
    ? allCrew.filter((m) => Boolean(m.isShichibukai || isPirateCrewId(m.charId)))
    : allCrew;
  const replaceTpl = pendingReplaceId ? CREW_POOL[pendingReplaceId] : null;
  const replaceModalHtml = replaceTpl ? `
    <div class="recruit-replace-panel pixel-panel">
      <div class="recruit-replace-head">
        <strong>${pendingShichibukaiOnly
          ? `Limite de ${MAX_MARINE_SHICHIBUKAI} Shichibukais: qual Shichibukai sai para dar vaga a ${esc(replaceTpl.shortName)}?`
          : `Navio lotado (${totalCrew}/${shipCap}): quem sai para dar vaga a ${esc(replaceTpl.shortName)}?`}</strong>
        <button type="button" class="btn btn-xs btn-secondary" data-cancel-replace="1">Cancelar</button>
      </div>
      <div class="recruit-replace-grid">
        ${replacePool.map((m) => {
          const mt = CREW_POOL[m.charId];
          return `
            <button type="button" class="recruit-replace-btn" data-replace-uid="${esc(m.uid)}">
              <img class="crew-strip-img" ${getPortraitAttrs(mt?.images?.thumb, mt?.shortName || m.charId, mt?.type)} alt="${esc(mt?.shortName || m.charId)}" />
              <span class="recruit-replace-meta">
                <strong>${esc(mt?.shortName || m.charId)}</strong>
                <small>Nv.${m.level} · ${esc(mt?.role || '')}${m.isShichibukai ? ' · ⚖ Shichibukai' : ''}</small>
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';

  const crewStripHtml = allCrew.map((m) => {
    const tpl = CREW_POOL[m.charId];
    return `
      <div class="crew-strip-chip ${m.isShichibukai ? 'is-shichibukai' : ''}" title="${esc(tpl?.name || m.charId)}">
        <img class="crew-strip-img" ${getPortraitAttrs(tpl?.images?.thumb, tpl?.shortName || m.charId, tpl?.type)} alt="${esc(tpl?.shortName || m.charId)}" />
        <span class="crew-strip-name">${esc(tpl?.shortName || m.charId)}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="decision-screen recruit-screen">
      <header class="decision-header">
        <h1 class="pixel-yellow-title">Um novo companheiro apareceu!</h1>
        <p class="decision-subtitle">
          ${isShipFull
            ? `Navio cheio (${totalCrew}/${shipCap} vagas). Substitua um tripulante ou melhore o navio no próximo porto!`
            : run.crew.length < MAX_ACTIVE_CREW
              ? `Vaga na linha de combate (${totalCrew}/${shipCap} no navio).`
              : `Linha de frente cheia (${MAX_ACTIVE_CREW}/${MAX_ACTIVE_CREW}): entrará nas cabines do navio (${totalCrew}/${shipCap}).`}
          ${isMarineChronicle ? ` · <span class="shichibukai-counter-inline">⚖ Shichibukais: ${shichibukaiCount}/${MAX_MARINE_SHICHIBUKAI}</span>` : ''}
        </p>
      </header>

      ${replaceModalHtml}

      ${candidateIds.length > 0
        ? `<div class="recruit-grid">${cardsHtml}</div>`
        : `<div class="pixel-panel empty-decision-box">
            <p>Todos os aliados disponíveis já fazem parte do seu bando!</p>
          </div>`
      }

      <div class="decision-footer-actions">
        <button type="button" class="btn btn-secondary" data-skip-recruit="1">
          Pular (+50 Berries)
        </button>
      </div>

      <section class="crew-mini-strip pixel-panel">
        <span class="crew-strip-title">Tripulação no Navio (${totalCrew}/${shipCap})</span>
        <div class="crew-strip-items">${crewStripHtml}</div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-recruit-sprite]').forEach((imgEl) => {
    const rawUrl = imgEl.getAttribute('data-recruit-sprite');
    if (!rawUrl) return;
    getTrimmedSpriteUrl(rawUrl).then((trimmedUrl) => {
      if (trimmedUrl && imgEl.isConnected) {
        imgEl.src = trimmedUrl;
      }
    });
  });

  container.querySelectorAll('[data-recruit-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const charId = btn.dataset.recruitId;
      const isShichi = btn.dataset.isShichi === '1';
      if (isShichi && shichibukaiCount >= MAX_MARINE_SHICHIBUKAI) {
        node.payload.pendingReplaceId = charId;
        node.payload.pendingShichibukaiOnly = true;
        renderRecruitView(container, run, node, actions);
        return;
      }
      if (isShipFull) {
        node.payload.pendingReplaceId = charId;
        node.payload.pendingShichibukaiOnly = false;
        renderRecruitView(container, run, node, actions);
        return;
      }
      actions.onRecruit(charId, recruitLevel);
    });
  });

  container.querySelector('[data-cancel-replace]')?.addEventListener('click', () => {
    delete node.payload.pendingReplaceId;
    delete node.payload.pendingShichibukaiOnly;
    renderRecruitView(container, run, node, actions);
  });

  container.querySelectorAll('[data-replace-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const repUid = btn.dataset.replaceUid;
      const newCharId = node.payload.pendingReplaceId;
      delete node.payload.pendingReplaceId;
      delete node.payload.pendingShichibukaiOnly;
      if (typeof actions.onReplace === 'function') {
        actions.onReplace(repUid, newCharId, recruitLevel);
      }
    });
  });

  const skipBtn = container.querySelector('[data-skip-recruit]');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      actions.onSkip(50);
    });
  }
}
