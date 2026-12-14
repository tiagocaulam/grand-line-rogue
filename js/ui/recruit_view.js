import { CREW_POOL } from '../data/characters.js';
import { FRUITS } from '../data/fruits.js';
import { MAX_ACTIVE_CREW, getRecruitCandidates, markRecruitCandidatesSeen, computeCharacterStats, createCrewMember } from '../core/state.js';
import {
  esc,
  getTypeMeta,
  getDmgKindLabel,
  getPortraitAttrs,
  iconSvg,
  roleIconHtml
} from './helpers.js';
import { getTrimmedSpriteUrl, getUnitBattleSpriteUrl } from './sprite_trim.js';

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

  const ownedSet = new Set([...(run.crew || []), ...(run.bench || [])].map((m) => m.charId));
  const candidateIds = node.payload.candidateIds.filter((id) => CREW_POOL[id] && !ownedSet.has(id));
  const recruitLevel = node.payload.recruitLevel || getRecruitLevel(run);
  node.payload.recruitLevel = recruitLevel;

  const cardsHtml = candidateIds.map((charId) => {
    const tpl = CREW_POOL[charId];
    const previewMember = createCrewMember(charId, recruitLevel);
    const stats = computeCharacterStats(previewMember, run.crew, run.bench);
    const typeMeta = getTypeMeta(tpl.type);
    const nativeFruit = tpl.nativeFruitId ? FRUITS[tpl.nativeFruitId] : null;
    const basicMove = tpl.basicMove || { name: 'Golpe Básico', dmgKind: tpl.role === 'Atirador' ? 'RANGED' : 'MELEE', power: 1.0 };
    const fruitMove = nativeFruit?.fruitMove || null;
    const special = tpl.moveTree?.[0] || tpl.specialMove;
    const boardPassive = tpl.boardPassive || '';
    const heroSpriteUrl = getUnitBattleSpriteUrl(tpl);

    return `
      <article class="recruit-card pixel-panel">
        <div class="recruit-hero-stage" style="--type-accent:${esc(typeMeta.color)};--type-bg:${esc(typeMeta.bg)}">
          <div class="recruit-hero-top-pills">
            <span class="recruit-lvl">Nv. ${recruitLevel}</span>
            <span class="type-pill" style="background:${typeMeta.bg};border-color:${typeMeta.color};color:${typeMeta.text}">${esc(typeMeta.label)}</span>
          </div>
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

        <div class="recruit-stats-compact" aria-label="Atributos secundários">
          <div class="recruit-stat-chip"><span>HP</span><strong>${stats.maxHp}</strong></div>
          <div class="recruit-stat-chip"><span>ATQ</span><strong>${stats.atk}</strong></div>
          <div class="recruit-stat-chip"><span>DEF</span><strong>${stats.def}</strong></div>
          <div class="recruit-stat-chip"><span>VEL</span><strong>${stats.spd}</strong></div>
          <div class="recruit-stat-chip"><span>VON</span><strong>${stats.wil}</strong></div>
        </div>

        <button type="button" class="btn btn-gold btn-block" data-recruit-id="${esc(charId)}">
          Recrutar
        </button>
      </article>
    `;
  }).join('');

  const allCrew = [...(run.crew || []), ...(run.bench || [])];
  const crewStripHtml = allCrew.map((m) => {
    const tpl = CREW_POOL[m.charId];
    return `
      <div class="crew-strip-chip" title="${esc(tpl?.name || m.charId)}">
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
          ${run.crew.length < MAX_ACTIVE_CREW
            ? `Escolha um pirata para entrar na equipe titular (${run.crew.length}/${MAX_ACTIVE_CREW}).`
            : `Sua linha de frente está completa (${MAX_ACTIVE_CREW}/${MAX_ACTIVE_CREW}). O novo aliado irá para o Convés.`}
        </p>
      </header>

      ${candidateIds.length > 0
        ? `<div class="recruit-grid">${cardsHtml}</div>`
        : `<div class="pixel-panel empty-decision-box">
            <p>Todos os aliados disponíveis deste mar já fazem parte do seu bando!</p>
          </div>`
      }

      <div class="decision-footer-actions">
        <button type="button" class="btn btn-secondary" data-skip-recruit="1">
          Pular (+50 Berries)
        </button>
      </div>

      <section class="crew-mini-strip pixel-panel">
        <span class="crew-strip-title">Seu Bando Atual (${allCrew.length})</span>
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
      actions.onRecruit(btn.dataset.recruitId, recruitLevel);
    });
  });

  const skipBtn = container.querySelector('[data-skip-recruit]');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      actions.onSkip(50);
    });
  }
}
