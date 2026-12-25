// Tela de Criacao de Personagem do Modo Cronica (Aventura Livre)
// Editor completo pixel-art em tempo real: faccao, nome, tipo, corpo, pele, olhos,
// cabelo, barba, cores, roupas iniciais neutras, acessorios e 6 classes.

import { PROTAGONIST_CLASS_LIST, PROTAGONIST_CLASSES } from '../data/classes.js';
import { FACTIONS } from '../data/factions.js';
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
} from '../data/customizer_catalog.js';
import {
  preloadCustomizerSheets,
  composeAvatarSync,
  composeAvatarAsync
} from './avatar_composer.js';
import { esc, getTypeMeta, iconSvg } from './helpers.js';
import { playClick } from '../audio/sfx.js';

const TYPES = ['STR', 'DEX', 'QCK', 'PSY', 'INT'];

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

function renderOptionChips(title, items, selectedId, attr) {
  return `
    <div class="creator-field">
      <div class="creator-field-label">${esc(title)}</div>
      <div class="creator-chips">
        ${items.map((item) => `
          <button
            type="button"
            class="creator-chip ${item.id === selectedId ? 'is-active' : ''}"
            data-${attr}="${esc(item.id)}"
          >
            ${esc(item.label)}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

export function renderCharacterCreatorView(container, draft, actions) {
  const cls = PROTAGONIST_CLASSES[draft.classId] || PROTAGONIST_CLASSES.lutador;
  const faction = draft.faction === 'marine' ? 'marine' : 'pirate';
  const tab = draft.activeTab || 'identity';
  const app = draft.appearance;

  const starterHats = HATS_CATALOG.filter((h) => h.starter);
  const starterAcc = ACCESSORIES_CATALOG.filter((a) => a.starter);
  const starterTops = TOPS_CATALOG.filter((t) => t.starter);
  const starterBots = BOTTOMS_CATALOG.filter((b) => b.starter);

  const preview = composeAvatarSync(app, { name: draft.name || 'H', type: draft.type || cls.defaultType });
  const typeMeta = getTypeMeta(draft.type || cls.defaultType);

  let tabContentHtml = '';
  if (tab === 'identity') {
    tabContentHtml = `
      <div class="creator-faction-grid">
        ${Object.values(FACTIONS).map((fac) => `
          <button
            type="button"
            class="creator-faction-card ${fac.id === faction ? 'is-active' : ''} is-${fac.id}"
            data-creator-faction="${fac.id}"
          >
            <div class="creator-faction-head">
              <span class="creator-faction-tag">${fac.id === 'marine' ? '⚖ MARINHA' : '☠ PIRATA'}</span>
              <strong>${esc(fac.name)}</strong>
            </div>
            <p>${esc(fac.description)}</p>
          </button>
        `).join('')}
      </div>

      <div class="creator-inputs-row">
        <label class="creator-field">
          <span class="creator-field-label">Nome do Personagem</span>
          <input type="text" maxlength="22" class="creator-input" data-creator-name value="${esc(draft.name || '')}" placeholder="${faction === 'marine' ? 'Ex: Kaito' : 'Ex: Ace D. Marco'}" />
        </label>
        <label class="creator-field">
          <span class="creator-field-label">Epíteto / Alcunha</span>
          <input type="text" maxlength="26" class="creator-input" data-creator-epithet value="${esc(draft.epithet || '')}" placeholder="${faction === 'marine' ? 'Ex: Braço da Justiça' : 'Ex: Vento do Norte'}" />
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
  } else if (tab === 'body') {
    tabContentHtml = `
      ${renderOptionChips('Tipo de Corpo', BODY_TYPES, app.bodyId, 'app-body')}
      ${renderSwatchRow('Tom de Pele', SKIN_PALETTES, app.skinColorId, 'app-skin')}
      ${renderOptionChips('Olhos & Expressão', EYES_CATALOG, app.eyeId, 'app-eye')}
      ${renderSwatchRow('Cor dos Olhos', EYE_PALETTES, app.eyeColorId, 'app-eyecolor')}
      ${renderOptionChips('Estilo de Cabelo', HAIRS_CATALOG, app.hairId, 'app-hair')}
      ${renderSwatchRow('Cor do Cabelo', HAIR_PALETTES, app.hairColorId, 'app-haircolor')}
      ${renderOptionChips('Barba & Bigode', BEARDS_CATALOG, app.beardId, 'app-beard')}
      <div class="creator-field">
        <label class="creator-checkbox">
          <input type="checkbox" data-app-beardmatch ${app.beardMatchHair ? 'checked' : ''} />
          <span>Cor da barba acompanha o cabelo</span>
        </label>
      </div>
      ${app.beardMatchHair ? '' : renderSwatchRow('Cor da Barba', HAIR_PALETTES, app.beardColorId, 'app-beardcolor')}
    `;
  } else if (tab === 'style') {
    tabContentHtml = `
      <div class="creator-note">
        Você começa com trajes neutros de viagem — uniformes da Marinha, casacos "JUSTIÇA", kimonos e equipamentos raros podem ser comprados nas <strong>Tavernas / Alfaiates</strong> ou desbloqueados por patente!
      </div>
      ${renderOptionChips('Camisa Inicial', starterTops, app.topId, 'app-top')}
      ${renderOptionChips('Calça & Calçado', starterBots, app.bottomId, 'app-bottom')}
      ${renderSwatchRow('Cor Principal da Roupa', CLOTH_PALETTES, app.primaryColorId, 'app-primary')}
      ${renderSwatchRow('Cor Secundária / Detalhe', CLOTH_PALETTES, app.secondaryColorId, 'app-secondary')}
      ${renderOptionChips('Chapéu / Boné Inicial', starterHats, app.hatId, 'app-hat')}
      ${renderOptionChips('Acessório / Cicatriz', starterAcc, app.accessoryId, 'app-accessory')}
    `;
  } else if (tab === 'class') {
    tabContentHtml = `
      <div class="creator-class-grid">
        ${PROTAGONIST_CLASS_LIST.map((c) => `
          <button
            type="button"
            class="creator-class-card ${c.id === draft.classId ? 'is-active' : ''}"
            data-creator-class="${c.id}"
          >
            <div class="creator-class-top">
              <strong>${esc(c.name)}</strong>
              <span class="creator-class-badge">${esc(c.defaultType)} · ${c.preferredRow === 'back' ? 'Retaguarda' : 'Frente'}</span>
            </div>
            <p>${esc(c.description)}</p>
            <div class="creator-class-stats">
              <span>HP ${c.baseStats.hp}</span>
              <span>ATQ ${c.baseStats.atk}</span>
              <span>DEF ${c.baseStats.def}</span>
              <span>VEL ${c.baseStats.spd}</span>
              <span>VON ${c.baseStats.wil}</span>
            </div>
          </button>
        `).join('')}
      </div>
      <div class="creator-move-preview pixel-panel">
        <div class="creator-move-head">
          <strong>${esc(cls.name)} — Golpes & Passiva</strong>
          <span>${esc(cls.boardPassive)}</span>
        </div>
        <div class="creator-move-list">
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
          <h1>Modo Crônica — Criação de Personagem</h1>
          <p>Personalize seu ${faction === 'marine' ? 'oficial da Marinha' : 'pirata'} em pixel art antes de zarpar por East Blue</p>
        </div>
        <button type="button" class="btn btn-xs btn-secondary" data-creator-random="1">
          🎲 Aleatorizar
        </button>
      </header>

      <div class="creator-layout">
        <aside class="creator-preview-col pixel-panel">
          <div class="creator-stage ${faction === 'marine' ? 'is-marine' : 'is-pirate'}" style="background-image:linear-gradient(180deg, rgba(10,24,48,0.35), rgba(8,18,34,0.72)), url('${esc(PIXEL_MAPS.shells_town)}');">
            <div class="creator-stage-badge is-${faction}">${faction === 'marine' ? '⚖ MARINHA' : '☠ PIRATA'}</div>
            <img class="creator-sprite-big pixel-art" data-creator-full src="${esc(preview.full)}" alt="${esc(displayName)}" />
            <div class="creator-stage-floor"></div>
          </div>

          <div class="creator-id-card ${faction === 'marine' ? 'is-marine' : 'is-pirate'}">
            <img class="creator-thumb pixel-art" data-creator-thumb src="${esc(preview.thumb)}" alt="" />
            <div class="creator-id-meta">
              <div class="creator-id-tag">${faction === 'marine' ? 'RECRUTA DA MARINHA' : 'PROCURADO'}</div>
              <strong>${esc(displayName)}</strong>
              <span>"${esc(displayEpithet)}"</span>
              <div class="creator-id-chips">
                <span class="badge-mini" style="background:${typeMeta.color || '#d97706'}">${esc(draft.type || cls.defaultType)}</span>
                <span class="badge-mini">${esc(cls.name)}</span>
              </div>
            </div>
          </div>

          <div class="creator-stat-grid">
            <div class="recruit-stat-chip"><span>HP</span><strong>${cls.baseStats.hp}</strong></div>
            <div class="recruit-stat-chip"><span>ATQ</span><strong>${cls.baseStats.atk}</strong></div>
            <div class="recruit-stat-chip"><span>DEF</span><strong>${cls.baseStats.def}</strong></div>
            <div class="recruit-stat-chip"><span>VEL</span><strong>${cls.baseStats.spd}</strong></div>
            <div class="recruit-stat-chip"><span>VON</span><strong>${cls.baseStats.wil}</strong></div>
          </div>

          <button type="button" class="btn btn-gold btn-block creator-start-btn" data-creator-start="1">
            ${iconSvg('compass', 16)} Iniciar Jornada!
          </button>
        </aside>

        <section class="creator-editor-col pixel-panel">
          <nav class="creator-tabs" role="tablist">
            <button type="button" class="creator-tab ${tab === 'identity' ? 'is-active' : ''}" data-creator-tab="identity">1. Facção & Nome</button>
            <button type="button" class="creator-tab ${tab === 'body' ? 'is-active' : ''}" data-creator-tab="body">2. Corpo & Rosto</button>
            <button type="button" class="creator-tab ${tab === 'style' ? 'is-active' : ''}" data-creator-tab="style">3. Visual Inicial</button>
            <button type="button" class="creator-tab ${tab === 'class' ? 'is-active' : ''}" data-creator-tab="class">4. Classe</button>
          </nav>

          <div class="creator-tab-body">
            ${tabContentHtml}
          </div>
        </section>
      </div>
    </div>
  `;

  // Carrega sprite sheets e recompõe automaticamente se ainda estiver no fallback SVG
  if (preview.isFallback) {
    preloadCustomizerSheets().then((ok) => {
      if (!ok || !container.isConnected) return;
      const updated = composeAvatarSync(draft.appearance, { name: draft.name || 'H', type: draft.type || cls.defaultType });
      const fEl = container.querySelector('[data-creator-full]');
      const tEl = container.querySelector('[data-creator-thumb]');
      if (fEl && updated.full) fEl.src = updated.full;
      if (tEl && updated.thumb) tEl.src = updated.thumb;
    });
  }

  const refresh = () => {
    actions.onRefresh();
  };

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

  container.querySelectorAll('[data-creator-faction]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      draft.faction = btn.dataset.creatorFaction === 'marine' ? 'marine' : 'pirate';
      if (draft.faction === 'marine' && !['branco', 'azul', 'cinza'].includes(draft.appearance.primaryColorId)) {
        draft.appearance.primaryColorId = 'branco';
        draft.appearance.secondaryColorId = 'azul';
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
  bindAppAttr('app-secondary', 'secondaryColorId');
  bindAppAttr('app-hat', 'hatId');
  bindAppAttr('app-accessory', 'accessoryId');

  container.querySelector('[data-app-beardmatch]')?.addEventListener('change', (e) => {
    playClick();
    draft.appearance.beardMatchHair = Boolean(e.target.checked);
    refresh();
  });

  container.querySelector('[data-creator-start]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    playClick();
    btn.disabled = true;
    btn.textContent = 'Preparando Navio...';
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
}
