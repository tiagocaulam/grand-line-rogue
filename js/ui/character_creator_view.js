// Tela de Criacao de Personagem do Modo Cronica (Estudio Visual em 5 Etapas)
// Preview fixo com Corpo Inteiro + Close-Up do Rosto, miniaturas pixel-art para cada peca
// e selecao compacta de classes com painel de detalhes sob demanda.

import { PROTAGONIST_CLASS_LIST, PROTAGONIST_CLASSES } from '../data/classes.js?v=10';
import { PIXEL_MAPS } from '../data/assets.js';
import {
  BODY_TYPES,
  SKIN_PALETTES,
  EYE_PALETTES,
  HAIR_PALETTES,
  CLOTH_PALETTES,
  EYES_CATALOG,
  HAIRS_CATALOG,
  BEARDS_CATALOG,
  HATS_CATALOG,
  ACCESSORIES_CATALOG,
  TOPS_CATALOG,
  BOTTOMS_CATALOG,
  getWeaponIdForClass,
  randomizeAppearance
} from '../data/customizer_catalog.js?v=10';
import {
  preloadCustomizerSheets,
  areCustomizerSheetsLoaded,
  composeAvatarSync,
  composeAvatarAsync,
  composePartThumbSync
} from './avatar_composer.js?v=10';
import { esc, getTypeMeta, iconSvg, roleIconHtml } from './helpers.js';
import { playClick } from '../audio/sfx.js';

const TYPES = ['STR', 'DEX', 'QCK', 'PSY', 'INT'];

const STEPS = [
  { id: 'faction', label: '1. Facção', short: 'Facção' },
  { id: 'face', label: '2. Rosto', short: 'Rosto' },
  { id: 'hair', label: '3. Cabelo', short: 'Cabelo' },
  { id: 'clothes', label: '4. Roupas', short: 'Roupas' },
  { id: 'class', label: '5. Classe', short: 'Classe' }
];

const FACTION_BLURBS = {
  pirate: 'Livre pelos mares. Enfrenta piratas e a Marinha com recompensa na cabeça.',
  marine: 'Ordem e justiça. Caça piratas, recebe salários de captura e sobe de patente.'
};

function rampSwatchStyle(ramp) {
  if (!Array.isArray(ramp) || ramp.length < 3) return 'background:#64748b';
  const [c0, c1, c2] = ramp;
  return `background:linear-gradient(135deg, rgb(${c0.join(',')}) 0%, rgb(${c1.join(',')}) 55%, rgb(${c2.join(',')}) 100%);`;
}

function renderSwatchRow(title, palettes, selectedId, attr) {
  return `
    <div class="creator-field">
      <div class="creator-field-label">${esc(title)}</div>
      <div class="creator-swatches">
        ${palettes.map((p) => `
          <button
            type="button"
            class="creator-swatch ${p.id === selectedId ? 'is-active' : ''}"
            style="${rampSwatchStyle(p.ramp)}"
            title="${esc(p.label)}"
            aria-label="${esc(p.label)}"
            data-${attr}="${esc(p.id)}"
          ></button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderVisualTileGrid(title, items, kind, selectedId, attr, app, opts = {}) {
  const colsClass = opts.cols ? `cols-${opts.cols}` : '';
  const sizeClass = opts.large ? 'is-large' : '';
  const emptyLabel = opts.emptyLabel || '—';
  const sheetsReady = areCustomizerSheetsLoaded();

  return `
    <div class="creator-field">
      ${title ? `<div class="creator-field-label">${esc(title)}</div>` : ''}
      <div class="creator-visual-grid ${colsClass} ${sizeClass}">
        ${items.map((item) => {
          const isNone = item.col === -1;
          const thumbUrl = sheetsReady && !isNone ? composePartThumbSync(kind, item.id, app) : null;
          const isActive = item.id === selectedId;
          const visualHtml = isNone
            ? `<span class="creator-tile-none" aria-hidden="true">${esc(emptyLabel)}</span>`
            : thumbUrl
              ? `<img class="creator-tile-img pixel-art" src="${esc(thumbUrl)}" alt="${esc(item.label)}" />`
              : `<span class="creator-tile-placeholder" aria-hidden="true">···</span>`;

          return `
            <button
              type="button"
              class="creator-visual-tile ${isActive ? 'is-active' : ''} ${isNone ? 'is-none' : ''}"
              data-${attr}="${esc(item.id)}"
              title="${esc(item.label)}"
            >
              <div class="creator-tile-thumb">${visualHtml}</div>
              <span class="creator-tile-label">${esc(item.label)}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderCharacterCreatorView(container, draft, actions) {
  const cls = PROTAGONIST_CLASSES[draft.classId] || PROTAGONIST_CLASSES.lutador;
  const faction = draft.faction === 'marine' ? 'marine' : 'pirate';

  // Normaliza tabs caso venham de um draft legado
  let tab = draft.activeTab || 'faction';
  if (tab === 'identity') tab = 'faction';
  if (tab === 'body') tab = 'face';
  if (tab === 'style') tab = 'clothes';
  if (!STEPS.some((s) => s.id === tab)) tab = 'faction';
  draft.activeTab = tab;

  const hairSubTab = draft.hairSubTab === 'beard' ? 'beard' : 'hair';
  draft.hairSubTab = hairSubTab;

  const styleSubTab = ['top', 'bottom', 'hat', 'accessory'].includes(draft.styleSubTab)
    ? draft.styleSubTab
    : 'top';
  draft.styleSubTab = styleSubTab;

  const app = draft.appearance;
  if (!app.bottomColorId) app.bottomColorId = 'azul';

  const starterHats = HATS_CATALOG.filter((h) => h.starter);
  const starterAcc = ACCESSORIES_CATALOG.filter((a) => a.starter);
  const starterTops = TOPS_CATALOG.filter((t) => t.starter);
  const starterBots = BOTTOMS_CATALOG.filter((b) => b.starter);

  const sheetsReady = areCustomizerSheetsLoaded();
  const preview = composeAvatarSync(app, { name: draft.name || 'H', type: draft.type || cls.defaultType });
  const typeMeta = getTypeMeta(draft.type || cls.defaultType);

  const stepIdx = STEPS.findIndex((s) => s.id === tab);
  const prevStep = stepIdx > 0 ? STEPS[stepIdx - 1] : null;
  const nextStep = stepIdx < STEPS.length - 1 ? STEPS[stepIdx + 1] : null;

  let tabContentHtml = '';

  if (tab === 'faction') {
    tabContentHtml = `
      <div class="creator-faction-grid">
        <button
          type="button"
          class="creator-faction-card ${faction === 'pirate' ? 'is-active' : ''} is-pirate"
          data-creator-faction="pirate"
        >
          <div class="creator-faction-head">
            <span class="creator-faction-icon" aria-hidden="true">☠</span>
            <strong>Pirata</strong>
          </div>
          <p>${esc(FACTION_BLURBS.pirate)}</p>
        </button>
        <button
          type="button"
          class="creator-faction-card ${faction === 'marine' ? 'is-active' : ''} is-marine"
          data-creator-faction="marine"
        >
          <div class="creator-faction-head">
            <span class="creator-faction-icon" aria-hidden="true">⚖</span>
            <strong>Marinha</strong>
          </div>
          <p>${esc(FACTION_BLURBS.marine)}</p>
        </button>
      </div>

      <div class="creator-inputs-row">
        <label class="creator-field">
          <span class="creator-field-label">Nome</span>
          <input type="text" maxlength="22" class="creator-input" data-creator-name value="${esc(draft.name || '')}" placeholder="${faction === 'marine' ? 'Ex: Kaito' : 'Ex: Marco D. Sol'}" />
        </label>
        <label class="creator-field">
          <span class="creator-field-label">Epíteto</span>
          <input type="text" maxlength="26" class="creator-input" data-creator-epithet value="${esc(draft.epithet || '')}" placeholder="${faction === 'marine' ? 'Ex: Punho da Justiça' : 'Ex: Vento do Norte'}" />
        </label>
      </div>

      <div class="creator-field">
        <div class="creator-field-label">Tipo Elemental</div>
        <div class="creator-chips">
          ${TYPES.map((t) => {
            const tm = getTypeMeta(t);
            return `
              <button
                type="button"
                class="creator-chip type-chip ${draft.type === t ? 'is-active' : ''}"
                style="--chip-col:${tm.color || '#facc15'}"
                data-creator-type="${t}"
              >
                ${esc(t)} · ${esc(tm.label)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'face') {
    const bodyCards = BODY_TYPES.map((b) => {
      const thumb = sheetsReady ? composePartThumbSync('body', b.id, app) : null;
      const isActive = b.id === app.bodyId;
      return `
        <button type="button" class="creator-body-card ${isActive ? 'is-active' : ''}" data-app-body="${esc(b.id)}">
          <div class="creator-body-thumb">
            ${thumb ? `<img class="pixel-art" src="${esc(thumb)}" alt="${esc(b.label)}" />` : '<span class="creator-tile-placeholder">···</span>'}
          </div>
          <span>${esc(b.label.split(' / ')[0])}</span>
        </button>
      `;
    }).join('');

    tabContentHtml = `
      <div class="creator-field">
        <div class="creator-field-label">Corpo</div>
        <div class="creator-body-grid">${bodyCards}</div>
      </div>
      ${renderSwatchRow('Tom de Pele', SKIN_PALETTES, app.skinColorId, 'app-skin')}
      ${renderVisualTileGrid('Expressão & Olhos', EYES_CATALOG, 'eye', app.eyeId, 'app-eye', app, { cols: 4 })}
      ${renderSwatchRow('Cor dos Olhos', EYE_PALETTES, app.eyeColorId, 'app-eyecolor')}
    `;
  } else if (tab === 'hair') {
    tabContentHtml = `
      <div class="creator-subtabs" role="tablist">
        <button type="button" class="creator-subtab ${hairSubTab === 'hair' ? 'is-active' : ''}" data-hair-subtab="hair">Cabelo</button>
        <button type="button" class="creator-subtab ${hairSubTab === 'beard' ? 'is-active' : ''}" data-hair-subtab="beard">Barba & Bigode</button>
      </div>
      ${hairSubTab === 'hair' ? `
        ${renderVisualTileGrid('', HAIRS_CATALOG, 'hair', app.hairId, 'app-hair', app, { cols: 5, emptyLabel: 'Careca' })}
        ${renderSwatchRow('Cor do Cabelo', HAIR_PALETTES, app.hairColorId, 'app-haircolor')}
      ` : `
        ${renderVisualTileGrid('', BEARDS_CATALOG, 'beard', app.beardId, 'app-beard', app, { cols: 5, emptyLabel: 'Limpo' })}
        <label class="creator-checkbox">
          <input type="checkbox" data-app-beardmatch ${app.beardMatchHair ? 'checked' : ''} />
          <span>Mesma cor do cabelo</span>
        </label>
        ${app.beardMatchHair ? '' : renderSwatchRow('Cor da Barba', HAIR_PALETTES, app.beardColorId, 'app-beardcolor')}
      `}
    `;
  } else if (tab === 'clothes') {
    let clothBody = '';
    if (styleSubTab === 'top') {
      clothBody = `
        ${renderVisualTileGrid('', starterTops, 'top', app.topId, 'app-top', app, { cols: 5, emptyLabel: 'Nenhuma' })}
        ${renderSwatchRow('Cor da Camisa', CLOTH_PALETTES, app.primaryColorId, 'app-primary')}
        ${renderSwatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'app-secondary')}
      `;
    } else if (styleSubTab === 'bottom') {
      clothBody = `
        ${renderVisualTileGrid('', starterBots, 'bottom', app.bottomId, 'app-bottom', app, { cols: 4 })}
        ${renderSwatchRow('Cor da Calça', CLOTH_PALETTES, app.bottomColorId, 'app-bottomcolor')}
        ${renderSwatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'app-secondary')}
      `;
    } else if (styleSubTab === 'hat') {
      clothBody = `
        ${renderVisualTileGrid('', starterHats, 'hat', app.hatId, 'app-hat', app, { cols: 5, emptyLabel: 'Nenhum' })}
      `;
    } else {
      clothBody = `
        ${renderVisualTileGrid('', starterAcc, 'accessory', app.accessoryId, 'app-accessory', app, { cols: 4, emptyLabel: 'Nenhum' })}
        ${renderSwatchRow('Cor de Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'app-secondary')}
      `;
    }

    tabContentHtml = `
      <div class="creator-subtabs" role="tablist">
        <button type="button" class="creator-subtab ${styleSubTab === 'top' ? 'is-active' : ''}" data-style-subtab="top">Camisa</button>
        <button type="button" class="creator-subtab ${styleSubTab === 'bottom' ? 'is-active' : ''}" data-style-subtab="bottom">Calça</button>
        <button type="button" class="creator-subtab ${styleSubTab === 'hat' ? 'is-active' : ''}" data-style-subtab="hat">Chapéu</button>
        <button type="button" class="creator-subtab ${styleSubTab === 'accessory' ? 'is-active' : ''}" data-style-subtab="accessory">Acessório</button>
      </div>
      ${clothBody}
      <div class="creator-tip-line">
        Roupas raras, uniformes e o casaco <strong>"JUSTIÇA"</strong> aguardam nas <strong>Tavernas / Alfaiates</strong>.
      </div>
    `;
  } else if (tab === 'class') {
    const clsTypeMeta = getTypeMeta(cls.defaultType);
    tabContentHtml = `
      <div class="creator-class-grid">
        ${PROTAGONIST_CLASS_LIST.map((c) => {
          const wpnThumb = sheetsReady ? composePartThumbSync('weapon', getWeaponIdForClass(c.id, 0), app) : null;
          const isActive = c.id === draft.classId;
          return `
            <button
              type="button"
              class="creator-class-mini ${isActive ? 'is-active' : ''}"
              data-creator-class="${c.id}"
            >
              <div class="creator-class-mini-icon">
                ${wpnThumb ? `<img class="pixel-art" src="${esc(wpnThumb)}" alt="" />` : roleIconHtml(c.role, 26)}
              </div>
              <div class="creator-class-mini-text">
                <strong>${esc(c.name)}</strong>
                <span>${esc(c.shortSummary || c.className)}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="creator-class-detail">
        <div class="creator-class-detail-head">
          <div class="creator-class-detail-title">
            ${roleIconHtml(cls.role, 18)}
            <strong>${esc(cls.name)}</strong>
            <span class="badge-mini" style="background:${clsTypeMeta.color || '#d97706'}">${esc(cls.defaultType)}</span>
            <span class="creator-class-badge">${cls.preferredRow === 'back' ? 'Retaguarda' : 'Frente'}</span>
          </div>
          <span class="creator-class-subname">${esc(cls.className)}</span>
        </div>
        <p class="creator-class-desc">${esc(cls.description)}</p>
        <div class="creator-stat-grid">
          <div class="recruit-stat-chip"><span>HP</span><strong>${cls.baseStats.hp}</strong></div>
          <div class="recruit-stat-chip"><span>ATQ</span><strong>${cls.baseStats.atk}</strong></div>
          <div class="recruit-stat-chip"><span>DEF</span><strong>${cls.baseStats.def}</strong></div>
          <div class="recruit-stat-chip"><span>VEL</span><strong>${cls.baseStats.spd}</strong></div>
          <div class="recruit-stat-chip"><span>VON</span><strong>${cls.baseStats.wil}</strong></div>
        </div>
        <div class="creator-class-passive">${esc(cls.boardPassive)}</div>
        <div class="creator-move-list">
          ${cls.basicMove ? `<span class="creator-move-pill">Básico: ${esc(cls.basicMove.name)}</span>` : ''}
          ${cls.tacticalMove ? `<span class="creator-move-pill">Tático: ${esc(cls.tacticalMove.name)}</span>` : ''}
          ${cls.moveTree.map((mv) => `
            <span class="creator-move-pill">Nv.${mv.tier + 1} ${esc(mv.name)}</span>
          `).join('')}
        </div>
      </div>
    `;
  }

  const displayName = String(draft.name || '').trim() || (faction === 'marine' ? 'Recruta' : 'Viajante');
  const displayEpithet = String(draft.epithet || '').trim() || (faction === 'marine' ? 'Recruta Naval' : 'Sem Bandeira');

  container.innerHTML = `
    <div class="creator-screen">
      <header class="creator-topbar pixel-panel">
        <button type="button" class="btn btn-xs btn-secondary" data-creator-back="1">← Voltar</button>
        <div class="creator-title-wrap">
          <h1>Modo Crônica</h1>
          <span class="creator-step-indicator">Etapa ${stepIdx + 1}/${STEPS.length} · ${esc(STEPS[stepIdx].short)}</span>
        </div>
        <button type="button" class="btn btn-xs btn-secondary" data-creator-random="1">
          🎲 Aleatorizar
        </button>
      </header>

      <div class="creator-layout">
        <aside class="creator-preview-col pixel-panel">
          <div class="creator-stage ${faction === 'marine' ? 'is-marine' : 'is-pirate'}" style="background-image:linear-gradient(180deg, rgba(10,24,48,0.34), rgba(8,18,34,0.78)), url('${esc(PIXEL_MAPS.shells_town)}');">
            <div class="creator-stage-badge is-${faction}">${faction === 'marine' ? '⚖ MARINHA' : '☠ PIRATA'}</div>
            <img class="creator-sprite-big pixel-art" data-creator-full src="${esc(preview.full)}" alt="${esc(displayName)}" />
            <div class="creator-stage-floor"></div>
            <div class="creator-face-closeup" title="Close-up do rosto">
              <img class="pixel-art" data-creator-face src="${esc(preview.faceCloseUp || preview.thumb)}" alt="Rosto" />
              <span>Rosto</span>
            </div>
          </div>

          <div class="creator-id-bar ${faction === 'marine' ? 'is-marine' : 'is-pirate'}">
            <div class="creator-id-meta">
              <strong>${esc(displayName)}</strong>
              <span>"${esc(displayEpithet)}"</span>
            </div>
            <div class="creator-id-chips">
              <span class="badge-mini" style="background:${typeMeta.color || '#d97706'}">${esc(draft.type || cls.defaultType)}</span>
              <span class="badge-mini creator-id-class">${roleIconHtml(cls.role, 12)} ${esc(cls.name)}</span>
            </div>
          </div>

          <div class="creator-nav-btns is-desktop-only">
            <button type="button" class="btn btn-xs btn-secondary" data-creator-step="${prevStep ? prevStep.id : ''}" ${prevStep ? '' : 'disabled'}>← Anterior</button>
            <button type="button" class="btn btn-xs btn-secondary" data-creator-step="${nextStep ? nextStep.id : ''}" ${nextStep ? '' : 'disabled'}>Próximo →</button>
          </div>

          <button type="button" class="btn btn-gold btn-block creator-start-btn is-desktop-only" data-creator-start="1">
            ${iconSvg('compass', 16)} Iniciar Jornada!
          </button>
        </aside>

        <section class="creator-editor-col pixel-panel">
          <nav class="creator-tabs" role="tablist">
            ${STEPS.map((s) => `
              <button
                type="button"
                role="tab"
                aria-selected="${tab === s.id ? 'true' : 'false'}"
                class="creator-tab ${tab === s.id ? 'is-active' : ''}"
                data-creator-tab="${s.id}"
              >${esc(s.label)}</button>
            `).join('')}
          </nav>

          <div class="creator-step-body">
            ${tabContentHtml}
          </div>
        </section>
      </div>

      <footer class="creator-mobile-footer pixel-panel">
        <button type="button" class="btn btn-xs btn-secondary" data-creator-step="${prevStep ? prevStep.id : ''}" ${prevStep ? '' : 'disabled'}>← Ant.</button>
        <button type="button" class="btn btn-xs btn-gold creator-mobile-start" data-creator-start="1">
          ${iconSvg('compass', 14)} Iniciar!
        </button>
        <button type="button" class="btn btn-xs btn-secondary" data-creator-step="${nextStep ? nextStep.id : ''}" ${nextStep ? '' : 'disabled'}>Próx. →</button>
      </footer>
    </div>
  `;

  // Carrega sprite sheets e re-renderiza UMA vez para hidratar herói, close-up e todas as miniaturas
  if (preview.isFallback || !sheetsReady) {
    preloadCustomizerSheets().then((ok) => {
      if (!ok || !container.isConnected || !areCustomizerSheetsLoaded()) return;
      actions.onRefresh();
    });
  }

  const refresh = () => actions.onRefresh();

  container.querySelector('[data-creator-back]')?.addEventListener('click', () => {
    playClick();
    actions.onBack();
  });

  container.querySelector('[data-creator-random]')?.addEventListener('click', () => {
    playClick();
    draft.appearance = randomizeAppearance(draft.classId, draft.faction);
    refresh();
  });

  container.querySelectorAll('[data-creator-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.activeTab = btn.dataset.creatorTab;
      refresh();
    });
  });

  container.querySelectorAll('[data-creator-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.creatorStep;
      if (!target) return;
      playClick();
      draft.activeTab = target;
      refresh();
    });
  });

  container.querySelectorAll('[data-hair-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.hairSubTab = btn.dataset.hairSubtab === 'beard' ? 'beard' : 'hair';
      refresh();
    });
  });

  container.querySelectorAll('[data-style-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.styleSubTab = btn.dataset.styleSubtab;
      refresh();
    });
  });

  container.querySelectorAll('[data-creator-faction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.faction = btn.dataset.creatorFaction === 'marine' ? 'marine' : 'pirate';
      if (draft.faction === 'marine' && !['branco', 'azul', 'cinza'].includes(draft.appearance.primaryColorId)) {
        draft.appearance.primaryColorId = 'branco';
        draft.appearance.bottomColorId = 'azul';
        draft.appearance.secondaryColorId = 'amarelo';
      }
      refresh();
    });
  });

  const nameInput = container.querySelector('[data-creator-name]');
  nameInput?.addEventListener('input', (e) => {
    draft.name = e.target.value;
    const label = String(draft.name || '').trim() || (draft.faction === 'marine' ? 'Recruta' : 'Viajante');
    const strong = container.querySelector('.creator-id-meta strong');
    if (strong) strong.textContent = label;
  });

  const epInput = container.querySelector('[data-creator-epithet]');
  epInput?.addEventListener('input', (e) => {
    draft.epithet = e.target.value;
    const label = String(draft.epithet || '').trim() || (draft.faction === 'marine' ? 'Recruta Naval' : 'Sem Bandeira');
    const span = container.querySelector('.creator-id-meta > span');
    if (span) span.textContent = `"${label}"`;
  });

  container.querySelectorAll('[data-creator-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.type = btn.dataset.creatorType;
      refresh();
    });
  });

  container.querySelectorAll('[data-creator-class]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      const cid = btn.dataset.creatorClass;
      if (PROTAGONIST_CLASSES[cid]) {
        draft.classId = cid;
        draft.type = PROTAGONIST_CLASSES[cid].defaultType;
        draft.appearance.weaponId = getWeaponIdForClass(cid, 0);
        refresh();
      }
    });
  });

  const bindAppAttr = (attr, key) => {
    container.querySelectorAll(`[data-${attr}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        playClick();
        const camel = attr.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        draft.appearance[key] = btn.dataset[camel];
        refresh();
      });
    });
  };

  bindAppAttr('app-body', 'bodyId');
  bindAppAttr('app-skin', 'skinColorId');
  bindAppAttr('app-eye', 'eyeId');
  bindAppAttr('app-eyecolor', 'eyeColorId');
  bindAppAttr('app-hair', 'hairId');
  bindAppAttr('app-haircolor', 'hairColorId');
  bindAppAttr('app-beard', 'beardId');
  bindAppAttr('app-beardcolor', 'beardColorId');
  bindAppAttr('app-top', 'topId');
  bindAppAttr('app-bottom', 'bottomId');
  bindAppAttr('app-primary', 'primaryColorId');
  bindAppAttr('app-bottomcolor', 'bottomColorId');
  bindAppAttr('app-secondary', 'secondaryColorId');
  bindAppAttr('app-hat', 'hatId');
  bindAppAttr('app-accessory', 'accessoryId');

  container.querySelector('[data-app-beardmatch]')?.addEventListener('change', (e) => {
    playClick();
    draft.appearance.beardMatchHair = Boolean(e.target.checked);
    refresh();
  });

  container.querySelectorAll('[data-creator-start]').forEach((startBtn) => {
    startBtn.addEventListener('click', async () => {
      if (startBtn.disabled) return;
      playClick();
      container.querySelectorAll('[data-creator-start]').forEach((b) => {
        b.disabled = true;
      });
      startBtn.textContent = 'Preparando...';
      const images = await composeAvatarAsync(draft.appearance, {
        name: draft.name || 'H',
        type: draft.type || cls.defaultType
      });
      actions.onStart({
        name: String(draft.name || '').trim() || (draft.faction === 'marine' ? 'Recruta' : 'Viajante'),
        epithet: String(draft.epithet || '').trim() || (draft.faction === 'marine' ? 'Justiça nas Águas' : 'Sem Bandeira'),
        faction: draft.faction,
        classId: draft.classId,
        type: draft.type || cls.defaultType,
        appearance: { ...draft.appearance }
      }, images);
    });
  });
}
