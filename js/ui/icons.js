// Sprites SVG em pixel art retro para itens (32x32), carrancas de navio (32x32), sinergias (24x24), nos do mapa e classes

function svg24(body, size) {
  const s = Math.max(14, Number(size || 24));
  return `<svg class="pixel-art-svg" width="${s}" height="${s}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

function svg32(body, size, extraClass = '') {
  const s = Math.max(16, Number(size || 32));
  const cls = extraClass ? `pixel-art-svg ${extraClass}` : 'pixel-art-svg';
  return `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

// === ITENS 32x32 COM CONTORNO ESCURO, SOMBRA E BRILHO ===
const ITEM_PIXELS_32 = {
  // Katana Wado Ichimonji (Branca + Ouro)
  wado_ichimonji: `
    <rect x="24" y="2" width="6" height="2" fill="#0b1220"/>
    <rect x="22" y="4" width="6" height="3" fill="#0b1220"/>
    <rect x="25" y="3" width="4" height="2" fill="#ffffff"/>
    <rect x="23" y="4" width="4" height="2" fill="#f8fafc"/>
    <rect x="19" y="7" width="5" height="3" fill="#0b1220"/>
    <rect x="20" y="7" width="4" height="2" fill="#e2e8f0"/>
    <rect x="16" y="10" width="5" height="3" fill="#0b1220"/>
    <rect x="17" y="10" width="4" height="2" fill="#f8fafc"/>
    <rect x="13" y="13" width="5" height="3" fill="#0b1220"/>
    <rect x="14" y="13" width="4" height="2" fill="#cbd5e1"/>
    <rect x="10" y="16" width="5" height="3" fill="#0b1220"/>
    <rect x="11" y="16" width="4" height="2" fill="#f8fafc"/>
    <rect x="22" y="5" width="2" height="1" fill="#ffffff"/>
    <rect x="16" y="11" width="2" height="1" fill="#ffffff"/>
    <rect x="9" y="16" width="6" height="5" fill="#78350f"/>
    <rect x="10" y="16" width="5" height="4" fill="#f5c542"/>
    <rect x="11" y="17" width="3" height="2" fill="#fef08a"/>
    <rect x="7" y="20" width="5" height="4" fill="#0b1220"/>
    <rect x="8" y="21" width="3" height="2" fill="#f8fafc"/>
    <rect x="5" y="22" width="4" height="4" fill="#0b1220"/>
    <rect x="6" y="23" width="2" height="2" fill="#cbd5e1"/>
    <rect x="3" y="24" width="4" height="5" fill="#0b1220"/>
    <rect x="4" y="25" width="2" height="2" fill="#f8fafc"/>
    <rect x="2" y="26" width="3" height="4" fill="#f5c542"/>
  `,

  // Katana Yubashiri (Preta + Ouro)
  yubashiri: `
    <rect x="24" y="2" width="6" height="2" fill="#090d16"/>
    <rect x="22" y="4" width="6" height="3" fill="#090d16"/>
    <rect x="24" y="3" width="5" height="2" fill="#e2e8f0"/>
    <rect x="19" y="7" width="5" height="3" fill="#090d16"/>
    <rect x="20" y="7" width="4" height="2" fill="#94a3b8"/>
    <rect x="16" y="10" width="5" height="3" fill="#090d16"/>
    <rect x="17" y="10" width="4" height="2" fill="#cbd5e1"/>
    <rect x="13" y="13" width="5" height="3" fill="#090d16"/>
    <rect x="14" y="13" width="4" height="2" fill="#64748b"/>
    <rect x="10" y="16" width="5" height="3" fill="#090d16"/>
    <rect x="11" y="16" width="4" height="2" fill="#cbd5e1"/>
    <rect x="9" y="16" width="6" height="4" fill="#b45309"/>
    <rect x="10" y="16" width="4" height="3" fill="#facc15"/>
    <rect x="7" y="20" width="5" height="4" fill="#090d16"/>
    <rect x="8" y="21" width="3" height="2" fill="#334155"/>
    <rect x="4" y="23" width="5" height="5" fill="#090d16"/>
    <rect x="5" y="24" width="3" height="3" fill="#1e293b"/>
    <rect x="2" y="26" width="3" height="4" fill="#facc15"/>
  `,

  // Cutelo do Baratie
  faca_chef: `
    <rect x="12" y="4" width="14" height="14" fill="#0f172a"/>
    <rect x="13" y="5" width="12" height="12" fill="#cbd5e1"/>
    <rect x="13" y="5" width="12" height="3" fill="#f8fafc"/>
    <rect x="22" y="6" width="2" height="2" fill="#0f172a"/>
    <rect x="13" y="14" width="12" height="2" fill="#94a3b8"/>
    <rect x="9" y="16" width="5" height="5" fill="#78350f"/>
    <rect x="7" y="19" width="5" height="5" fill="#92400e"/>
    <rect x="5" y="22" width="5" height="6" fill="#451a03"/>
    <rect x="6" y="23" width="2" height="2" fill="#f5c542"/>
  `,

  // Clima-Tact
  clima_tact: `
    <rect x="22" y="3" width="7" height="7" fill="#450a0a"/>
    <rect x="23" y="4" width="5" height="5" fill="#dc2626"/>
    <rect x="24" y="5" width="2" height="2" fill="#fca5a5"/>
    <rect x="18" y="8" width="6" height="6" fill="#0c4a6e"/>
    <rect x="19" y="9" width="4" height="4" fill="#38bdf8"/>
    <rect x="13" y="13" width="6" height="6" fill="#78350f"/>
    <rect x="14" y="14" width="4" height="4" fill="#facc15"/>
    <rect x="8" y="18" width="6" height="6" fill="#0c4a6e"/>
    <rect x="9" y="19" width="4" height="4" fill="#38bdf8"/>
    <rect x="3" y="23" width="6" height="6" fill="#0369a1"/>
    <rect x="4" y="24" width="4" height="4" fill="#7dd3fc"/>
  `,

  // Estilingue Kabuto
  estilingue_kabuto: `
    <rect x="6" y="4" width="5" height="8" fill="#1a2e05"/>
    <rect x="7" y="5" width="3" height="6" fill="#4d7c0f"/>
    <rect x="21" y="4" width="5" height="8" fill="#1a2e05"/>
    <rect x="22" y="5" width="3" height="6" fill="#4d7c0f"/>
    <rect x="9" y="10" width="14" height="4" fill="#365314"/>
    <rect x="10" y="11" width="12" height="2" fill="#84cc16"/>
    <rect x="10" y="6" width="12" height="2" fill="#f59e0b"/>
    <rect x="13" y="4" width="6" height="3" fill="#facc15"/>
    <rect x="13" y="14" width="6" height="14" fill="#451a03"/>
    <rect x="14" y="14" width="4" height="13" fill="#92400e"/>
    <rect x="15" y="15" width="2" height="10" fill="#b45309"/>
  `,

  // Garras de Gato
  garras_gato: `
    <rect x="4" y="3" width="4" height="14" fill="#0f172a"/>
    <rect x="5" y="4" width="2" height="12" fill="#e2e8f0"/>
    <rect x="10" y="2" width="4" height="15" fill="#0f172a"/>
    <rect x="11" y="3" width="2" height="13" fill="#f8fafc"/>
    <rect x="16" y="2" width="4" height="15" fill="#0f172a"/>
    <rect x="17" y="3" width="2" height="13" fill="#f8fafc"/>
    <rect x="22" y="4" width="4" height="13" fill="#0f172a"/>
    <rect x="23" y="5" width="2" height="11" fill="#e2e8f0"/>
    <rect x="4" y="16" width="22" height="11" fill="#1e293b"/>
    <rect x="6" y="18" width="18" height="7" fill="#334155"/>
    <rect x="8" y="20" width="14" height="3" fill="#f59e0b"/>
  `,

  // Mini Bala Buggy
  canhao_buggy: `
    <rect x="20" y="3" width="5" height="4" fill="#facc15"/>
    <rect x="18" y="6" width="4" height="3" fill="#ef4444"/>
    <rect x="6" y="10" width="18" height="16" fill="#090d16"/>
    <rect x="8" y="9" width="14" height="18" fill="#1e293b"/>
    <rect x="9" y="11" width="12" height="14" fill="#334155"/>
    <rect x="9" y="16" width="12" height="3" fill="#dc2626"/>
    <rect x="12" y="14" width="6" height="6" fill="#f8fafc"/>
    <rect x="14" y="16" width="2" height="2" fill="#dc2626"/>
  `,

  // Manoplas de Ferro
  manoplas_ferro: `
    <rect x="6" y="7" width="20" height="15" fill="#0f172a"/>
    <rect x="7" y="8" width="18" height="13" fill="#64748b"/>
    <rect x="8" y="9" width="16" height="4" fill="#cbd5e1"/>
    <rect x="9" y="7" width="3" height="3" fill="#f8fafc"/>
    <rect x="14" y="7" width="3" height="3" fill="#f8fafc"/>
    <rect x="19" y="7" width="3" height="3" fill="#f8fafc"/>
    <rect x="7" y="16" width="18" height="4" fill="#334155"/>
    <rect x="8" y="21" width="16" height="7" fill="#78350f"/>
    <rect x="10" y="22" width="12" height="5" fill="#b45309"/>
  `,

  // Bandana Pirata Preta
  bandana_pirata: `
    <rect x="6" y="7" width="18" height="12" fill="#090d16"/>
    <rect x="7" y="8" width="16" height="9" fill="#1e293b"/>
    <rect x="8" y="9" width="14" height="3" fill="#334155"/>
    <rect x="22" y="13" width="7" height="4" fill="#1e293b"/>
    <rect x="24" y="17" width="5" height="5" fill="#0f172a"/>
    <rect x="20" y="18" width="5" height="6" fill="#334155"/>
    <rect x="12" y="11" width="6" height="5" fill="#f8fafc"/>
    <rect x="13" y="16" width="4" height="2" fill="#cbd5e1"/>
    <rect x="13" y="13" width="1" height="1" fill="#090d16"/>
    <rect x="16" y="13" width="1" height="1" fill="#090d16"/>
  `,

  // Botas de Ferro
  botas_ferro: `
    <rect x="8" y="4" width="12" height="16" fill="#0f172a"/>
    <rect x="9" y="5" width="10" height="14" fill="#475569"/>
    <rect x="10" y="6" width="8" height="3" fill="#94a3b8"/>
    <rect x="9" y="10" width="10" height="2" fill="#b45309"/>
    <rect x="8" y="18" width="18" height="9" fill="#0f172a"/>
    <rect x="9" y="19" width="16" height="5" fill="#64748b"/>
    <rect x="18" y="19" width="6" height="4" fill="#cbd5e1"/>
    <rect x="8" y="25" width="18" height="3" fill="#1e293b"/>
  `,

  // Capa da Marinha
  capa_marinha: `
    <rect x="10" y="3" width="12" height="4" fill="#0f172a"/>
    <rect x="11" y="4" width="10" height="3" fill="#eab308"/>
    <rect x="6" y="7" width="20" height="5" fill="#0c4a6e"/>
    <rect x="7" y="8" width="18" height="3" fill="#f8fafc"/>
    <rect x="4" y="11" width="24" height="17" fill="#0f172a"/>
    <rect x="5" y="12" width="22" height="15" fill="#f8fafc"/>
    <rect x="8" y="14" width="16" height="12" fill="#e2e8f0"/>
    <rect x="14" y="15" width="4" height="9" fill="#0284c7"/>
    <rect x="11" y="18" width="10" height="2" fill="#0284c7"/>
  `,

  // Algemas de Kairoseki
  algemas_kairoseki: `
    <rect x="3" y="10" width="11" height="12" fill="#0f172a"/>
    <rect x="4" y="11" width="9" height="10" fill="#64748b"/>
    <rect x="6" y="13" width="5" height="6" fill="#091322"/>
    <rect x="6" y="12" width="5" height="2" fill="#38bdf8"/>
    <rect x="13" y="14" width="6" height="4" fill="#94a3b8"/>
    <rect x="18" y="10" width="11" height="12" fill="#0f172a"/>
    <rect x="19" y="11" width="9" height="10" fill="#64748b"/>
    <rect x="21" y="13" width="5" height="6" fill="#091322"/>
    <rect x="21" y="12" width="5" height="2" fill="#38bdf8"/>
  `,

  // Anel do Tesouro
  anel_tesouro: `
    <rect x="11" y="3" width="10" height="9" fill="#0c4a6e"/>
    <rect x="12" y="4" width="8" height="7" fill="#38bdf8"/>
    <rect x="14" y="5" width="4" height="3" fill="#e0f2fe"/>
    <rect x="6" y="11" width="20" height="17" fill="#78350f"/>
    <rect x="7" y="12" width="18" height="15" fill="#f5c542"/>
    <rect x="10" y="15" width="12" height="9" fill="#091322"/>
    <rect x="8" y="13" width="4" height="3" fill="#fef08a"/>
  `,

  // Log Pose
  log_pose: `
    <rect x="7" y="4" width="18" height="18" fill="#451a03"/>
    <rect x="8" y="5" width="16" height="16" fill="#0ea5e9"/>
    <rect x="10" y="7" width="12" height="12" fill="#bae6fd"/>
    <rect x="11" y="8" width="3" height="3" fill="#ffffff"/>
    <rect x="15" y="9" width="2" height="9" fill="#dc2626"/>
    <rect x="14" y="12" width="4" height="3" fill="#facc15"/>
    <rect x="6" y="21" width="20" height="6" fill="#78350f"/>
    <rect x="7" y="22" width="18" height="4" fill="#d97706"/>
  `,

  // Faixas Punho de Aco
  faixa_punho_aco: `
    <rect x="6" y="6" width="20" height="20" fill="#0f172a"/>
    <rect x="7" y="7" width="18" height="18" fill="#cbd5e1"/>
    <rect x="7" y="11" width="18" height="3" fill="#64748b"/>
    <rect x="7" y="17" width="18" height="3" fill="#64748b"/>
    <rect x="9" y="8" width="14" height="2" fill="#f8fafc"/>
    <rect x="13" y="13" width="6" height="5" fill="#ef4444"/>
  `,

  // Oculos de Atirador
  oculos_sniper: `
    <rect x="3" y="10" width="26" height="11" fill="#0f172a"/>
    <rect x="4" y="11" width="10" height="9" fill="#0c4a6e"/>
    <rect x="5" y="12" width="8" height="7" fill="#38bdf8"/>
    <rect x="6" y="13" width="3" height="2" fill="#e0f2fe"/>
    <rect x="14" y="13" width="4" height="4" fill="#d97706"/>
    <rect x="18" y="11" width="10" height="9" fill="#0c4a6e"/>
    <rect x="19" y="12" width="8" height="7" fill="#38bdf8"/>
    <rect x="20" y="13" width="3" height="2" fill="#e0f2fe"/>
  `,

  // Maleta Medica de Drum
  maleta_drum: `
    <rect x="11" y="4" width="10" height="5" fill="#0f172a"/>
    <rect x="13" y="6" width="6" height="3" fill="#94a3b8"/>
    <rect x="4" y="8" width="24" height="19" fill="#1e293b"/>
    <rect x="5" y="9" width="22" height="17" fill="#f8fafc"/>
    <rect x="5" y="22" width="22" height="4" fill="#cbd5e1"/>
    <rect x="14" y="11" width="4" height="11" fill="#dc2626"/>
    <rect x="11" y="15" width="10" height="4" fill="#dc2626"/>
  `,

  // === CONSUMIVEIS 32x32 ===
  carne_osso: `
    <rect x="3" y="18" width="7" height="7" fill="#1e120a"/>
    <rect x="4" y="19" width="5" height="5" fill="#fef3c7"/>
    <rect x="8" y="8" width="18" height="16" fill="#451a03"/>
    <rect x="9" y="9" width="16" height="14" fill="#b45309"/>
    <rect x="10" y="10" width="14" height="8" fill="#ea580c"/>
    <rect x="12" y="11" width="5" height="3" fill="#fdba74"/>
    <rect x="23" y="11" width="5" height="5" fill="#fef3c7"/>
  `,

  saque_binks: `
    <rect x="12" y="3" width="8" height="5" fill="#451a03"/>
    <rect x="13" y="4" width="6" height="4" fill="#78350f"/>
    <rect x="8" y="8" width="16" height="20" fill="#1e293b"/>
    <rect x="9" y="9" width="14" height="18" fill="#15803d"/>
    <rect x="11" y="10" width="3" height="14" fill="#22c55e"/>
    <rect x="10" y="14" width="12" height="7" fill="#fef3c7"/>
    <rect x="12" y="16" width="8" height="3" fill="#991b1b"/>
  `,

  tangerinas_nami: `
    <rect x="13" y="4" width="6" height="4" fill="#14532d"/>
    <rect x="14" y="5" width="4" height="3" fill="#22c55e"/>
    <rect x="6" y="8" width="20" height="19" fill="#7c2d12"/>
    <rect x="7" y="9" width="18" height="17" fill="#ea580c"/>
    <rect x="9" y="10" width="13" height="11" fill="#fb923c"/>
    <rect x="10" y="11" width="5" height="4" fill="#fed7aa"/>
  `,

  bala_canhao: `
    <rect x="22" y="3" width="5" height="4" fill="#fef08a"/>
    <rect x="19" y="6" width="4" height="4" fill="#f97316"/>
    <rect x="6" y="10" width="18" height="18" fill="#020617"/>
    <rect x="8" y="11" width="14" height="16" fill="#1e293b"/>
    <rect x="10" y="13" width="5" height="4" fill="#64748b"/>
    <rect x="11" y="14" width="2" height="2" fill="#e2e8f0"/>
  `,

  bomba_fumaca: `
    <rect x="14" y="3" width="4" height="4" fill="#facc15"/>
    <rect x="6" y="8" width="20" height="19" fill="#1e1b4b"/>
    <rect x="7" y="9" width="18" height="17" fill="#4c1d95"/>
    <rect x="9" y="11" width="14" height="7" fill="#7c3aed"/>
    <rect x="11" y="14" width="10" height="5" fill="#ddd6fe"/>
  `,

  pilula_rumble: `
    <rect x="6" y="6" width="20" height="20" fill="#78350f"/>
    <rect x="7" y="7" width="18" height="18" fill="#eab308"/>
    <rect x="9" y="9" width="14" height="8" fill="#fde047"/>
    <rect x="11" y="10" width="5" height="4" fill="#fef9c3"/>
    <rect x="7" y="15" width="18" height="3" fill="#ca8a04"/>
  `,

  elixir_reanimacao: `
    <rect x="12" y="4" width="8" height="4" fill="#92400e"/>
    <rect x="7" y="8" width="18" height="19" fill="#0c4a6e"/>
    <rect x="8" y="9" width="16" height="17" fill="#0284c7"/>
    <rect x="9" y="15" width="14" height="10" fill="#ef4444"/>
    <rect x="14" y="15" width="4" height="8" fill="#ffffff"/>
    <rect x="12" y="17" width="8" height="4" fill="#ffffff"/>
  `,

  pergaminho_tecnica: `
    <rect x="6" y="4" width="20" height="24" fill="#451a03"/>
    <rect x="7" y="5" width="18" height="22" fill="#fef3c7"/>
    <rect x="5" y="4" width="22" height="4" fill="#d97706"/>
    <rect x="5" y="24" width="22" height="4" fill="#d97706"/>
    <rect x="10" y="11" width="12" height="2" fill="#b45309"/>
    <rect x="10" y="15" width="10" height="2" fill="#b45309"/>
    <rect x="10" y="19" width="8" height="2" fill="#dc2626"/>
  `,

  manual_armamento: `
    <rect x="6" y="3" width="20" height="26" fill="#090d16"/>
    <rect x="7" y="4" width="18" height="24" fill="#312e81"/>
    <rect x="7" y="4" width="4" height="24" fill="#a855f7"/>
    <rect x="13" y="10" width="9" height="9" fill="#c084fc"/>
    <rect x="15" y="12" width="5" height="5" fill="#fde047"/>
  `,

  manual_observacao: `
    <rect x="6" y="3" width="20" height="26" fill="#0b1f3a"/>
    <rect x="7" y="4" width="18" height="24" fill="#1e40af"/>
    <rect x="7" y="4" width="4" height="24" fill="#38bdf8"/>
    <rect x="13" y="10" width="10" height="8" fill="#bae6fd"/>
    <rect x="16" y="12" width="4" height="4" fill="#fde047"/>
  `
};

const ICONKIND_FALLBACK = {
  sword: 'wado_ichimonji',
  bandana: 'bandana_pirata',
  staff: 'clima_tact',
  slingshot: 'estilingue_kabuto',
  boots: 'botas_ferro',
  cape: 'capa_marinha',
  seastone: 'algemas_kairoseki',
  ring: 'anel_tesouro',
  compass: 'log_pose',
  claw: 'garras_gato',
  cannon: 'canhao_buggy',
  gloves: 'manoplas_ferro',
  band: 'faixa_punho_aco',
  goggles: 'oculos_sniper',
  knife: 'faca_chef',
  medkit: 'maleta_drum',
  meat: 'carne_osso',
  sake: 'saque_binks',
  tangerine: 'tangerinas_nami',
  cannonball: 'bala_canhao',
  smoke: 'bomba_fumaca',
  pill: 'pilula_rumble',
  elixir: 'elixir_reanimacao',
  scroll: 'pergaminho_tecnica',
  haki: 'manual_armamento'
};

export function itemSpriteSvg(itemId, iconKind = 'sword', size = 28) {
  const key = ITEM_PIXELS_32[itemId] ? itemId : (ICONKIND_FALLBACK[iconKind] || 'wado_ichimonji');
  return svg32(ITEM_PIXELS_32[key], size);
}

const T_STEM_G = `<rect x="15" y="2" width="3" height="5" fill="#15803d"/><rect x="17" y="3" width="4" height="3" fill="#22c55e"/><rect x="13" y="4" width="3" height="2" fill="#166534"/>`;

const FRUIT_PIXELS_32 = {
  // Gomu Gomu: esfera roxa com espirais escuras e talo enrolado
  gomu_gomu: `
    ${T_STEM_G}
    <rect x="8" y="7" width="16" height="20" fill="#2e1065"/>
    <rect x="6" y="10" width="20" height="14" fill="#2e1065"/>
    <rect x="9" y="8" width="14" height="18" fill="#9333ea"/>
    <rect x="7" y="11" width="18" height="12" fill="#a855f7"/>
    <rect x="9" y="10" width="5" height="3" fill="#e9d5ff"/>
    <rect x="10" y="14" width="5" height="2" fill="#4c1d95"/>
    <rect x="13" y="15" width="2" height="4" fill="#4c1d95"/>
    <rect x="17" y="12" width="5" height="2" fill="#4c1d95"/>
    <rect x="19" y="14" width="2" height="4" fill="#4c1d95"/>
    <rect x="12" y="20" width="7" height="2" fill="#581c87"/>
    <rect x="14" y="18" width="3" height="2" fill="#c084fc"/>
  `,
  // Bara Bara: fruta segmentada flutuando em 3 fatias
  bara_bara: `
    ${T_STEM_G}
    <rect x="8" y="7" width="16" height="5" fill="#701a75"/>
    <rect x="9" y="8" width="14" height="3" fill="#d946ef"/>
    <rect x="11" y="9" width="4" height="1" fill="#fae8ff"/>
    <rect x="6" y="14" width="18" height="5" fill="#701a75"/>
    <rect x="7" y="15" width="16" height="3" fill="#a21caf"/>
    <rect x="10" y="16" width="6" height="1" fill="#f0abfc"/>
    <rect x="9" y="21" width="16" height="6" fill="#581c87"/>
    <rect x="10" y="22" width="14" height="4" fill="#c026d3"/>
    <rect x="13" y="23" width="5" height="2" fill="#f5d0fe"/>
  `,
  // Sube Sube: ameixa rosa brilhante em gota suave
  sube_sube: `
    ${T_STEM_G}
    <rect x="10" y="8" width="12" height="19" fill="#831843"/>
    <rect x="8" y="11" width="16" height="13" fill="#db2777"/>
    <rect x="10" y="9" width="12" height="16" fill="#f472b6"/>
    <rect x="10" y="11" width="4" height="5" fill="#fdf2f8"/>
    <rect x="15" y="16" width="5" height="2" fill="#9d174d"/>
    <rect x="16" y="18" width="3" height="3" fill="#9d174d"/>
  `,
  // Kilo Kilo: limao amarelo pesado
  kilo_kilo: `
    ${T_STEM_G}
    <rect x="5" y="12" width="22" height="10" fill="#713f12"/>
    <rect x="8" y="9" width="16" height="16" fill="#ca8a04"/>
    <rect x="6" y="13" width="20" height="8" fill="#facc15"/>
    <rect x="9" y="12" width="6" height="3" fill="#fef9c3"/>
    <rect x="13" y="17" width="6" height="2" fill="#854d0e"/>
  `,
  // Bomu Bomu: bomba redonda com pavio aceso
  bomu_bomu: `
    <rect x="15" y="4" width="2" height="4" fill="#a16207"/>
    <rect x="16" y="1" width="4" height="3" fill="#f97316"/>
    <rect x="17" y="2" width="2" height="2" fill="#fde047"/>
    <rect x="13" y="7" width="6" height="3" fill="#475569"/>
    <rect x="7" y="10" width="18" height="16" fill="#090d16"/>
    <rect x="9" y="9" width="14" height="18" fill="#1e293b"/>
    <rect x="10" y="12" width="5" height="4" fill="#64748b"/>
    <rect x="13" y="18" width="7" height="2" fill="#f97316"/>
    <rect x="15" y="16" width="3" height="2" fill="#fde047"/>
  `,
  // Hana Hana: flor rosa desabrochada
  hana_hana: `
    <rect x="13" y="4" width="6" height="6" fill="#db2777"/>
    <rect x="5" y="11" width="7" height="7" fill="#ec4899"/>
    <rect x="20" y="11" width="7" height="7" fill="#ec4899"/>
    <rect x="8" y="19" width="7" height="8" fill="#be185d"/>
    <rect x="17" y="19" width="7" height="8" fill="#be185d"/>
    <rect x="10" y="10" width="12" height="12" fill="#f472b6"/>
    <rect x="12" y="12" width="8" height="8" fill="#fbcfe8"/>
    <rect x="14" y="14" width="4" height="4" fill="#fde047"/>
  `,
  // Doru Doru: vela derretida com chama no topo
  doru_doru: `
    <rect x="15" y="2" width="3" height="5" fill="#f97316"/>
    <rect x="16" y="3" width="2" height="3" fill="#fde047"/>
    <rect x="10" y="7" width="12" height="20" fill="#94a3b8"/>
    <rect x="11" y="8" width="10" height="18" fill="#f8fafc"/>
    <rect x="8" y="11" width="3" height="9" fill="#e2e8f0"/>
    <rect x="21" y="12" width="3" height="11" fill="#e2e8f0"/>
    <rect x="13" y="14" width="5" height="2" fill="#cbd5e1"/>
    <rect x="13" y="20" width="6" height="2" fill="#cbd5e1"/>
  `,
  // Supa Supa: fruta metalica com laminas de aco
  supa_supa: `
    <rect x="14" y="2" width="4" height="6" fill="#94a3b8"/>
    <rect x="4" y="12" width="6" height="5" fill="#cbd5e1"/>
    <rect x="22" y="12" width="6" height="5" fill="#cbd5e1"/>
    <rect x="9" y="8" width="14" height="18" fill="#334155"/>
    <rect x="11" y="10" width="10" height="14" fill="#64748b"/>
    <rect x="12" y="11" width="4" height="10" fill="#e2e8f0"/>
    <rect x="16" y="15" width="4" height="2" fill="#1e293b"/>
  `,
  // Toge Toge: fruta azul escura cheia de espinhos
  toge_toge: `
    <rect x="15" y="2" width="2" height="5" fill="#93c5fd"/>
    <rect x="5" y="9" width="4" height="3" fill="#60a5fa"/>
    <rect x="23" y="9" width="4" height="3" fill="#60a5fa"/>
    <rect x="3" y="16" width="5" height="3" fill="#93c5fd"/>
    <rect x="24" y="16" width="5" height="3" fill="#93c5fd"/>
    <rect x="7" y="23" width="4" height="4" fill="#60a5fa"/>
    <rect x="21" y="23" width="4" height="4" fill="#60a5fa"/>
    <rect x="9" y="8" width="14" height="18" fill="#1e3a8a"/>
    <rect x="11" y="10" width="10" height="14" fill="#2563eb"/>
    <rect x="13" y="13" width="6" height="2" fill="#bfdbfe"/>
  `,
  // Yomi Yomi: fruta caveira espectral verde-esbranquicada
  yomi_yomi: `
    ${T_STEM_G}
    <rect x="8" y="7" width="16" height="15" fill="#cbd5e1"/>
    <rect x="10" y="22" width="12" height="6" fill="#94a3b8"/>
    <rect x="10" y="9" width="12" height="12" fill="#f8fafc"/>
    <rect x="10" y="13" width="4" height="4" fill="#0f172a"/>
    <rect x="18" y="13" width="4" height="4" fill="#0f172a"/>
    <rect x="11" y="14" width="2" height="2" fill="#34d399"/>
    <rect x="19" y="14" width="2" height="2" fill="#34d399"/>
    <rect x="13" y="23" width="2" height="4" fill="#0f172a"/>
    <rect x="17" y="23" width="2" height="4" fill="#0f172a"/>
  `,
  // Mera Mera: fruta flamejante laranja com linguas de fogo
  mera_mera: `
    <rect x="15" y="1" width="3" height="6" fill="#fde047"/>
    <rect x="11" y="4" width="4" height="5" fill="#f97316"/>
    <rect x="18" y="4" width="4" height="5" fill="#ef4444"/>
    <rect x="7" y="8" width="18" height="18" fill="#991b1b"/>
    <rect x="8" y="10" width="16" height="15" fill="#ea580c"/>
    <rect x="10" y="12" width="12" height="11" fill="#f97316"/>
    <rect x="12" y="14" width="8" height="7" fill="#fde047"/>
    <rect x="10" y="15" width="4" height="2" fill="#7c2d12"/>
    <rect x="17" y="17" width="4" height="2" fill="#7c2d12"/>
  `,
  // Yami Yami: fruta sombria com pontas negras e aura roxa
  yami_yami: `
    <rect x="14" y="2" width="4" height="6" fill="#6b21a8"/>
    <rect x="6" y="7" width="4" height="4" fill="#7e22ce"/>
    <rect x="22" y="7" width="4" height="4" fill="#7e22ce"/>
    <rect x="8" y="9" width="16" height="18" fill="#090412"/>
    <rect x="6" y="13" width="20" height="10" fill="#1e0836"/>
    <rect x="10" y="11" width="12" height="14" fill="#3b0764"/>
    <rect x="11" y="14" width="4" height="3" fill="#c084fc"/>
    <rect x="17" y="17" width="4" height="3" fill="#a855f7"/>
  `,
  // Hito Hito: cogumelo vermelho com bolinhas brancas
  hito_hito: `
    <rect x="8" y="5" width="16" height="11" fill="#991b1b"/>
    <rect x="6" y="8" width="20" height="8" fill="#dc2626"/>
    <rect x="9" y="7" width="4" height="4" fill="#fef2f2"/>
    <rect x="18" y="8" width="4" height="4" fill="#fef2f2"/>
    <rect x="14" y="11" width="3" height="3" fill="#fef2f2"/>
    <rect x="11" y="16" width="10" height="12" fill="#d97706"/>
    <rect x="12" y="16" width="8" height="11" fill="#fde68a"/>
  `,
  // Uo Uo: fruta do dragao azul com escamas e chifres
  uo_uo: `
    <rect x="7" y="3" width="4" height="6" fill="#38bdf8"/>
    <rect x="21" y="3" width="4" height="6" fill="#38bdf8"/>
    <rect x="8" y="8" width="16" height="19" fill="#0c4a6e"/>
    <rect x="10" y="9" width="12" height="17" fill="#0284c7"/>
    <rect x="11" y="11" width="4" height="3" fill="#7dd3fc"/>
    <rect x="17" y="11" width="4" height="3" fill="#7dd3fc"/>
    <rect x="14" y="15" width="4" height="3" fill="#fde047"/>
    <rect x="11" y="19" width="4" height="3" fill="#7dd3fc"/>
    <rect x="17" y="19" width="4" height="3" fill="#7dd3fc"/>
  `,
  // Moku Moku: nuvem fofa branca e cinza
  moku_moku: `
    ${T_STEM_G}
    <rect x="9" y="8" width="8" height="8" fill="#e2e8f0"/>
    <rect x="15" y="9" width="9" height="8" fill="#f8fafc"/>
    <rect x="5" y="13" width="22" height="11" fill="#cbd5e1"/>
    <rect x="7" y="14" width="18" height="9" fill="#f8fafc"/>
    <rect x="10" y="16" width="5" height="2" fill="#64748b"/>
    <rect x="17" y="18" width="5" height="2" fill="#64748b"/>
  `,
  // Gura Gura: esfera branca rachada com fissuras azuis
  gura_gura: `
    ${T_STEM_G}
    <rect x="7" y="8" width="18" height="18" fill="#334155"/>
    <rect x="8" y="9" width="16" height="16" fill="#e2e8f0"/>
    <rect x="10" y="10" width="12" height="14" fill="#f8fafc"/>
    <rect x="12" y="10" width="2" height="6" fill="#0ea5e9"/>
    <rect x="14" y="15" width="6" height="2" fill="#38bdf8"/>
    <rect x="18" y="17" width="2" height="6" fill="#0284c7"/>
    <rect x="10" y="18" width="4" height="2" fill="#38bdf8"/>
  `,
  // Ope Ope: coracao vermelho vivo
  ope_ope: `
    ${T_STEM_G}
    <rect x="6" y="8" width="8" height="8" fill="#dc2626"/>
    <rect x="18" y="8" width="8" height="8" fill="#dc2626"/>
    <rect x="6" y="12" width="20" height="7" fill="#ef4444"/>
    <rect x="8" y="19" width="16" height="4" fill="#dc2626"/>
    <rect x="11" y="23" width="10" height="3" fill="#b91c1c"/>
    <rect x="14" y="26" width="4" height="2" fill="#991b1b"/>
    <rect x="8" y="10" width="4" height="3" fill="#fca5a5"/>
    <rect x="14" y="15" width="5" height="2" fill="#7f1d1d"/>
  `,
  // Tori Tori Phoenix: abacaxi dourado com chamas azul-ciano
  tori_tori_phoenix: `
    <rect x="13" y="1" width="6" height="6" fill="#38bdf8"/>
    <rect x="8" y="4" width="5" height="5" fill="#0ea5e9"/>
    <rect x="19" y="4" width="5" height="5" fill="#0ea5e9"/>
    <rect x="9" y="9" width="14" height="17" fill="#0369a1"/>
    <rect x="10" y="11" width="12" height="14" fill="#f59e0b"/>
    <rect x="12" y="13" width="8" height="9" fill="#fde047"/>
    <rect x="6" y="14" width="4" height="8" fill="#38bdf8"/>
    <rect x="22" y="14" width="4" height="8" fill="#38bdf8"/>
  `,
  // Hie Hie: cristal de gelo hexagonal com pontas
  hie_hie: `
    <rect x="14" y="2" width="4" height="5" fill="#e0f2fe"/>
    <rect x="5" y="12" width="5" height="6" fill="#7dd3fc"/>
    <rect x="22" y="12" width="5" height="6" fill="#7dd3fc"/>
    <rect x="10" y="7" width="12" height="18" fill="#0284c7"/>
    <rect x="11" y="9" width="10" height="14" fill="#38bdf8"/>
    <rect x="13" y="11" width="6" height="10" fill="#bae6fd"/>
    <rect x="15" y="13" width="2" height="6" fill="#ffffff"/>
    <rect x="13" y="25" width="6" height="4" fill="#7dd3fc"/>
  `,
  // Pika Pika: estrela de luz dourada radiante
  pika_pika: `
    <rect x="15" y="1" width="2" height="7" fill="#fef08a"/>
    <rect x="15" y="24" width="2" height="7" fill="#fef08a"/>
    <rect x="1" y="15" width="7" height="2" fill="#fef08a"/>
    <rect x="24" y="15" width="7" height="2" fill="#fef08a"/>
    <rect x="9" y="9" width="14" height="14" fill="#eab308"/>
    <rect x="11" y="11" width="10" height="10" fill="#fde047"/>
    <rect x="13" y="13" width="6" height="6" fill="#ffffff"/>
  `,
  // Magu Magu: rocha vulcanica com lava incandescente
  magu_magu: `
    <rect x="8" y="6" width="16" height="21" fill="#450a0a"/>
    <rect x="6" y="11" width="20" height="13" fill="#292524"/>
    <rect x="10" y="8" width="12" height="17" fill="#44403c"/>
    <rect x="13" y="6" width="6" height="4" fill="#f97316"/>
    <rect x="14" y="10" width="4" height="9" fill="#ef4444"/>
    <rect x="10" y="15" width="12" height="3" fill="#f97316"/>
    <rect x="14" y="14" width="4" height="4" fill="#fde047"/>
    <rect x="11" y="24" width="3" height="4" fill="#f97316"/>
    <rect x="19" y="23" width="3" height="5" fill="#ef4444"/>
  `,
  // Ito Ito: pera clara com fios rosa cruzados
  ito_ito: `
    ${T_STEM_G}
    <rect x="12" y="7" width="8" height="7" fill="#fbcfe8"/>
    <rect x="8" y="13" width="16" height="14" fill="#f472b6"/>
    <rect x="10" y="15" width="12" height="10" fill="#fce7f3"/>
    <rect x="9" y="17" width="14" height="1" fill="#db2777"/>
    <rect x="9" y="21" width="14" height="1" fill="#db2777"/>
    <rect x="13" y="10" width="1" height="15" fill="#be185d"/>
    <rect x="18" y="10" width="1" height="15" fill="#be185d"/>
  `,
  // Goro Goro: orbe azul eletrico com raios amarelos
  goro_goro: `
    <rect x="15" y="2" width="3" height="5" fill="#fde047"/>
    <rect x="8" y="8" width="16" height="18" fill="#1d4ed8"/>
    <rect x="6" y="11" width="20" height="12" fill="#2563eb"/>
    <rect x="10" y="10" width="12" height="14" fill="#60a5fa"/>
    <rect x="15" y="9" width="4" height="4" fill="#fde047"/>
    <rect x="12" y="13" width="5" height="3" fill="#fef08a"/>
    <rect x="14" y="16" width="5" height="3" fill="#fde047"/>
    <rect x="12" y="19" width="4" height="4" fill="#ffffff"/>
  `,
  // Mero Mero: duas cerejas-coracao rosa unidas
  mero_mero: `
    <rect x="15" y="3" width="2" height="6" fill="#15803d"/>
    <rect x="10" y="7" width="5" height="5" fill="#22c55e"/>
    <rect x="17" y="7" width="5" height="5" fill="#22c55e"/>
    <rect x="5" y="13" width="9" height="10" fill="#e11d48"/>
    <rect x="18" y="13" width="9" height="10" fill="#e11d48"/>
    <rect x="6" y="15" width="7" height="7" fill="#fb7185"/>
    <rect x="19" y="15" width="7" height="7" fill="#fb7185"/>
    <rect x="7" y="16" width="2" height="2" fill="#ffe4e6"/>
    <rect x="20" y="16" width="2" height="2" fill="#ffe4e6"/>
  `,
  // Suna Suna: cacto/cabaça dourada de areia
  suna_suna: `
    ${T_STEM_G}
    <rect x="11" y="7" width="10" height="19" fill="#a16207"/>
    <rect x="6" y="12" width="4" height="9" fill="#ca8a04"/>
    <rect x="22" y="10" width="4" height="9" fill="#ca8a04"/>
    <rect x="12" y="9" width="8" height="16" fill="#eab308"/>
    <rect x="13" y="12" width="6" height="2" fill="#713f12"/>
    <rect x="13" y="18" width="6" height="2" fill="#713f12"/>
    <rect x="14" y="14" width="3" height="3" fill="#fef08a"/>
  `,
  // Kage Kage: fruta morcego roxa com asas sombrias
  kage_kage: `
    <rect x="3" y="9" width="6" height="10" fill="#4c1d95"/>
    <rect x="23" y="9" width="6" height="10" fill="#4c1d95"/>
    <rect x="9" y="8" width="14" height="18" fill="#3b0764"/>
    <rect x="11" y="10" width="10" height="14" fill="#7e22ce"/>
    <rect x="12" y="13" width="3" height="3" fill="#e9d5ff"/>
    <rect x="17" y="13" width="3" height="3" fill="#e9d5ff"/>
    <rect x="13" y="19" width="6" height="2" fill="#090412"/>
  `,
  // Mane Mane: fruta dual de mascara teatral rosa e azul
  mane_mane: `
    ${T_STEM_G}
    <rect x="7" y="8" width="9" height="17" fill="#db2777"/>
    <rect x="16" y="8" width="9" height="17" fill="#2563eb"/>
    <rect x="9" y="10" width="7" height="13" fill="#f472b6"/>
    <rect x="16" y="10" width="7" height="13" fill="#60a5fa"/>
    <rect x="10" y="13" width="3" height="3" fill="#0f172a"/>
    <rect x="19" y="13" width="3" height="3" fill="#0f172a"/>
    <rect x="11" y="19" width="4" height="2" fill="#fdf2f8"/>
    <rect x="17" y="19" width="4" height="2" fill="#eff6ff"/>
  `,
  // Horo Horo: fantasma fofo branco com cauda e laço rosa
  horo_horo: `
    <rect x="10" y="6" width="12" height="17" fill="#cbd5e1"/>
    <rect x="8" y="9" width="16" height="13" fill="#f8fafc"/>
    <rect x="11" y="13" width="3" height="3" fill="#0f172a"/>
    <rect x="18" y="13" width="3" height="3" fill="#0f172a"/>
    <rect x="13" y="17" width="6" height="2" fill="#f472b6"/>
    <rect x="9" y="22" width="4" height="4" fill="#f8fafc"/>
    <rect x="14" y="23" width="4" height="4" fill="#e2e8f0"/>
    <rect x="19" y="22" width="4" height="4" fill="#f8fafc"/>
  `,
  // Neko Neko Leopard: fruta ambar com pintas de leopardo
  neko_neko_leopard: `
    <rect x="8" y="5" width="4" height="5" fill="#92400e"/>
    <rect x="20" y="5" width="4" height="5" fill="#92400e"/>
    <rect x="8" y="9" width="16" height="18" fill="#b45309"/>
    <rect x="10" y="10" width="12" height="15" fill="#f59e0b"/>
    <rect x="11" y="12" width="3" height="3" fill="#451a03"/>
    <rect x="18" y="13" width="3" height="3" fill="#451a03"/>
    <rect x="14" y="18" width="4" height="3" fill="#451a03"/>
    <rect x="11" y="21" width="2" height="2" fill="#78350f"/>
  `,
  // Jiki Jiki: ima metalico vermelho/azul com parafusos
  jiki_jiki: `
    <rect x="7" y="6" width="5" height="7" fill="#ef4444"/>
    <rect x="20" y="6" width="5" height="7" fill="#3b82f6"/>
    <rect x="7" y="13" width="18" height="13" fill="#475569"/>
    <rect x="9" y="14" width="14" height="10" fill="#94a3b8"/>
    <rect x="12" y="13" width="8" height="6" fill="#0f172a"/>
    <rect x="10" y="18" width="3" height="3" fill="#e2e8f0"/>
    <rect x="19" y="18" width="3" height="3" fill="#e2e8f0"/>
  `,
  // Bari Bari: cubo/esfera verde esmeralda translúcida de barreira
  bari_bari: `
    ${T_STEM_G}
    <rect x="7" y="8" width="18" height="18" fill="#15803d"/>
    <rect x="9" y="10" width="14" height="14" fill="#22c55e"/>
    <rect x="11" y="12" width="10" height="10" fill="#86efac"/>
    <rect x="12" y="13" width="4" height="4" fill="#dcfce7"/>
    <rect x="17" y="17" width="3" height="3" fill="#16a34a"/>
  `,
  // Inu Inu Okuchi: fruta lobo glacial azul/branca com presas
  inu_inu_okuchi: `
    <rect x="8" y="4" width="4" height="6" fill="#bae6fd"/>
    <rect x="20" y="4" width="4" height="6" fill="#bae6fd"/>
    <rect x="8" y="9" width="16" height="17" fill="#1e3a8a"/>
    <rect x="10" y="10" width="12" height="14" fill="#38bdf8"/>
    <rect x="11" y="12" width="10" height="8" fill="#f0f9ff"/>
    <rect x="11" y="20" width="3" height="4" fill="#ffffff"/>
    <rect x="18" y="20" width="3" height="4" fill="#ffffff"/>
  `,
  // Nikyu Nikyu: pata rosa de urso com almofadinhas
  nikyu_nikyu: `
    <rect x="6" y="7" width="4" height="5" fill="#f472b6"/>
    <rect x="11" y="5" width="4" height="5" fill="#f472b6"/>
    <rect x="17" y="5" width="4" height="5" fill="#f472b6"/>
    <rect x="22" y="7" width="4" height="5" fill="#f472b6"/>
    <rect x="7" y="12" width="18" height="14" fill="#be185d"/>
    <rect x="9" y="13" width="14" height="11" fill="#f9a8d4"/>
    <rect x="12" y="16" width="8" height="6" fill="#fce7f3"/>
  `,
  // Horu Horu: fruta rosa-choque em espiral hormonal
  horu_horu: `
    <rect x="15" y="2" width="2" height="6" fill="#e2e8f0"/>
    <rect x="10" y="8" width="12" height="18" fill="#7e22ce"/>
    <rect x="8" y="11" width="16" height="12" fill="#ec4899"/>
    <rect x="11" y="12" width="10" height="4" fill="#fae8ff"/>
    <rect x="11" y="18" width="10" height="4" fill="#f472b6"/>
  `,
  // Doku Doku: cabaca roxa gotejando veneno magenta
  doku_doku: `
    <rect x="14" y="3" width="4" height="5" fill="#a855f7"/>
    <rect x="9" y="8" width="14" height="15" fill="#581c87"/>
    <rect x="10" y="10" width="12" height="12" fill="#9333ea"/>
    <rect x="12" y="12" width="4" height="3" fill="#e9d5ff"/>
    <rect x="9" y="23" width="3" height="5" fill="#d946ef"/>
    <rect x="15" y="23" width="3" height="6" fill="#c026d3"/>
    <rect x="20" y="22" width="3" height="4" fill="#d946ef"/>
  `,
  // Shiku Shiku: fruta toxica verde-limao e roxa
  shiku_shiku: `
    ${T_STEM_G}
    <rect x="8" y="8" width="16" height="18" fill="#365314"/>
    <rect x="9" y="10" width="14" height="14" fill="#84cc16"/>
    <rect x="11" y="12" width="4" height="4" fill="#7e22ce"/>
    <rect x="17" y="16" width="4" height="4" fill="#7e22ce"/>
    <rect x="11" y="19" width="4" height="3" fill="#ecfccb"/>
  `,
  // Chiyu Chiyu: gota dourada-esmeralda com cruz curativa
  chiyu_chiyu: `
    ${T_STEM_G}
    <rect x="12" y="7" width="8" height="6" fill="#22c55e"/>
    <rect x="8" y="12" width="16" height="14" fill="#16a34a"/>
    <rect x="10" y="13" width="12" height="11" fill="#fde047"/>
    <rect x="15" y="14" width="2" height="8" fill="#ffffff"/>
    <rect x="12" y="17" width="8" height="2" fill="#ffffff"/>
  `,
  // Hito Hito Daibutsu: lotus dourado radiante
  hito_hito_daibutsu: `
    <rect x="10" y="3" width="12" height="4" fill="#fef08a"/>
    <rect x="8" y="8" width="16" height="17" fill="#b45309"/>
    <rect x="10" y="9" width="12" height="15" fill="#facc15"/>
    <rect x="5" y="17" width="6" height="7" fill="#fde047"/>
    <rect x="21" y="17" width="6" height="7" fill="#fde047"/>
    <rect x="13" y="13" width="6" height="6" fill="#ffffff"/>
  `,
  // Zushi Zushi: planeta roxo com anel gravitacional
  zushi_zushi: `
    ${T_STEM_G}
    <rect x="9" y="8" width="14" height="16" fill="#312e81"/>
    <rect x="10" y="9" width="12" height="14" fill="#6366f1"/>
    <rect x="3" y="15" width="26" height="3" fill="#c7d2fe"/>
    <rect x="5" y="14" width="22" height="2" fill="#818cf8"/>
    <rect x="12" y="11" width="4" height="2" fill="#e0e7ff"/>
  `,
  // Gasu Gasu: frasco gasoso roxo-ciano com vapor
  gasu_gasu: `
    <rect x="13" y="3" width="6" height="4" fill="#c084fc"/>
    <rect x="8" y="7" width="6" height="4" fill="#e0f2fe"/>
    <rect x="18" y="6" width="6" height="4" fill="#e0f2fe"/>
    <rect x="8" y="11" width="16" height="15" fill="#6b21a8"/>
    <rect x="10" y="13" width="12" height="11" fill="#a855f7"/>
    <rect x="12" y="15" width="8" height="6" fill="#7dd3fc"/>
  `,
  // Kira Kira: diamante lapidado brilhante
  kira_kira: `
    <rect x="10" y="5" width="12" height="5" fill="#e0f2fe"/>
    <rect x="5" y="10" width="22" height="6" fill="#38bdf8"/>
    <rect x="8" y="16" width="16" height="5" fill="#0284c7"/>
    <rect x="11" y="21" width="10" height="4" fill="#0369a1"/>
    <rect x="14" y="25" width="4" height="3" fill="#0c4a6e"/>
    <rect x="12" y="11" width="8" height="5" fill="#ffffff"/>
  `,
  // Soru Soru: lanterna rosa da alma com chamas amarelas
  soru_soru: `
    <rect x="13" y="3" width="6" height="4" fill="#9f1239"/>
    <rect x="8" y="7" width="16" height="19" fill="#be123c"/>
    <rect x="10" y="9" width="12" height="15" fill="#fb7185"/>
    <rect x="13" y="11" width="6" height="9" fill="#fef08a"/>
    <rect x="14" y="13" width="4" height="5" fill="#ffffff"/>
    <rect x="5" y="11" width="3" height="4" fill="#fde047"/>
    <rect x="24" y="13" width="3" height="4" fill="#fde047"/>
  `,
  // Mochi Mochi: bolinho de mochi branco em camadas com gotas elasticas
  mochi_mochi: `
    ${T_STEM_G}
    <rect x="10" y="8" width="12" height="6" fill="#f8fafc"/>
    <rect x="7" y="14" width="18" height="10" fill="#e2e8f0"/>
    <rect x="9" y="15" width="14" height="8" fill="#ffffff"/>
    <rect x="12" y="17" width="8" height="2" fill="#f472b6"/>
    <rect x="9" y="24" width="4" height="4" fill="#cbd5e1"/>
    <rect x="18" y="24" width="4" height="5" fill="#e2e8f0"/>
  `
};

const FRUIT_PALETTES = {
  gomu_gomu: ['#a855f7', '#6b21a8', '#e9d5ff']
};

export function fruitPixelSvg(fruitId, size = 28) {
  if (FRUIT_PIXELS_32[fruitId]) {
    return svg32(FRUIT_PIXELS_32[fruitId], size, 'fruit-pixel-svg');
  }
  const [c1, c2, cHi] = FRUIT_PALETTES[fruitId] || ['#c084fc', '#7e22ce', '#f3e8ff'];
  return svg32(`
    ${T_STEM_G}
    <rect x="8" y="7" width="16" height="20" fill="#1e1b4b"/>
    <rect x="6" y="10" width="20" height="14" fill="#1e1b4b"/>
    <rect x="9" y="8" width="14" height="18" fill="${c2}"/>
    <rect x="7" y="11" width="18" height="12" fill="${c1}"/>
    <rect x="9" y="10" width="6" height="4" fill="${cHi}"/>
  `, size, 'fruit-pixel-svg');
}

// === CARRANCAS DE NAVIO (ESCULTURAS DE PROA 32x32 DETALHADAS SEM CONTORNO EXTERNO) ===
const FIGUREHEAD_PIXELS = {
  ram: `
    <rect x="1" y="13" width="5" height="12" fill="#78350f"/>
    <rect x="2" y="14" width="4" height="10" fill="#b45309"/>
    <rect x="4" y="15" width="3" height="8" fill="#d97706"/>
    <rect x="6" y="7" width="6" height="4" fill="#92400e"/>
    <rect x="4" y="9" width="5" height="5" fill="#d97706"/>
    <rect x="5" y="10" width="3" height="3" fill="#fbbf24"/>
    <rect x="10" y="5" width="7" height="4" fill="#b45309"/>
    <rect x="11" y="6" width="5" height="2" fill="#f59e0b"/>
    <rect x="8" y="10" width="13" height="13" fill="#cbd5e1"/>
    <rect x="10" y="9" width="12" height="12" fill="#f1f5f9"/>
    <rect x="12" y="10" width="11" height="9" fill="#ffffff"/>
    <rect x="14" y="8" width="6" height="4" fill="#92400e"/>
    <rect x="16" y="6" width="5" height="3" fill="#f59e0b"/>
    <rect x="19" y="8" width="3" height="3" fill="#fde68a"/>
    <rect x="16" y="13" width="3" height="3" fill="#0f172a"/>
    <rect x="17" y="13" width="1" height="1" fill="#ffffff"/>
    <rect x="21" y="14" width="6" height="6" fill="#e2e8f0"/>
    <rect x="23" y="15" width="5" height="5" fill="#fecaca"/>
    <rect x="26" y="16" width="2" height="2" fill="#9f1239"/>
    <rect x="22" y="19" width="5" height="2" fill="#cbd5e1"/>
    <rect x="10" y="21" width="10" height="4" fill="#e2e8f0"/>
    <rect x="12" y="23" width="6" height="2" fill="#94a3b8"/>
  `,
  lion: `
    <rect x="1" y="13" width="5" height="12" fill="#78350f"/>
    <rect x="2" y="14" width="4" height="10" fill="#b45309"/>
    <rect x="6" y="6" width="12" height="20" fill="#9a3412"/>
    <rect x="8" y="4" width="11" height="23" fill="#c2410c"/>
    <rect x="5" y="9" width="4" height="14" fill="#7c2d12"/>
    <rect x="10" y="5" width="9" height="19" fill="#ea580c"/>
    <rect x="12" y="7" width="8" height="15" fill="#f97316"/>
    <rect x="14" y="6" width="4" height="3" fill="#fbbf24"/>
    <rect x="14" y="9" width="10" height="13" fill="#eab308"/>
    <rect x="16" y="10" width="9" height="10" fill="#fde047"/>
    <rect x="17" y="12" width="3" height="2" fill="#0f172a"/>
    <rect x="18" y="12" width="1" height="1" fill="#fef08a"/>
    <rect x="23" y="13" width="5" height="5" fill="#fef08a"/>
    <rect x="25" y="14" width="3" height="2" fill="#7c2d12"/>
    <rect x="21" y="18" width="7" height="3" fill="#7f1d1d"/>
    <rect x="22" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="25" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="20" y="21" width="6" height="2" fill="#eab308"/>
  `,
  shark: `
    <rect x="1" y="14" width="5" height="11" fill="#475569"/>
    <rect x="2" y="15" width="4" height="9" fill="#64748b"/>
    <rect x="10" y="3" width="6" height="8" fill="#1e3a8a"/>
    <rect x="12" y="4" width="5" height="7" fill="#1d4ed8"/>
    <rect x="14" y="6" width="3" height="5" fill="#3b82f6"/>
    <rect x="6" y="10" width="15" height="14" fill="#1e40af"/>
    <rect x="8" y="11" width="17" height="9" fill="#2563eb"/>
    <rect x="11" y="12" width="17" height="5" fill="#60a5fa"/>
    <rect x="24" y="13" width="6" height="4" fill="#3b82f6"/>
    <rect x="19" y="13" width="3" height="2" fill="#fef08a"/>
    <rect x="20" y="13" width="1" height="2" fill="#0f172a"/>
    <rect x="12" y="18" width="15" height="4" fill="#0f172a"/>
    <rect x="14" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="18" y="18" width="2" height="3" fill="#ffffff"/>
    <rect x="22" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="16" y="21" width="2" height="1" fill="#e2e8f0"/>
    <rect x="20" y="21" width="2" height="1" fill="#e2e8f0"/>
    <rect x="10" y="22" width="13" height="3" fill="#cbd5e1"/>
    <rect x="12" y="23" width="10" height="2" fill="#f8fafc"/>
  `,
  dragon: `
    <rect x="1" y="14" width="5" height="11" fill="#78350f"/>
    <rect x="2" y="15" width="4" height="9" fill="#b45309"/>
    <rect x="6" y="3" width="4" height="8" fill="#b45309"/>
    <rect x="7" y="4" width="3" height="6" fill="#facc15"/>
    <rect x="11" y="4" width="4" height="7" fill="#d97706"/>
    <rect x="12" y="5" width="3" height="5" fill="#fde047"/>
    <rect x="6" y="10" width="12" height="14" fill="#14532d"/>
    <rect x="8" y="9" width="13" height="12" fill="#15803d"/>
    <rect x="11" y="11" width="11" height="8" fill="#22c55e"/>
    <rect x="19" y="11" width="9" height="6" fill="#16a34a"/>
    <rect x="24" y="10" width="4" height="4" fill="#22c55e"/>
    <rect x="17" y="12" width="3" height="2" fill="#ef4444"/>
    <rect x="18" y="12" width="1" height="1" fill="#fef08a"/>
    <rect x="18" y="17" width="10" height="4" fill="#450a0a"/>
    <rect x="20" y="17" width="2" height="2" fill="#ffffff"/>
    <rect x="25" y="17" width="2" height="2" fill="#ffffff"/>
    <rect x="27" y="18" width="3" height="2" fill="#f97316"/>
    <rect x="16" y="21" width="10" height="3" fill="#15803d"/>
    <rect x="10" y="22" width="7" height="3" fill="#eab308"/>
  `,
  wolf: `
    <rect x="1" y="14" width="5" height="11" fill="#334155"/>
    <rect x="2" y="15" width="4" height="9" fill="#64748b"/>
    <rect x="9" y="3" width="4" height="8" fill="#334155"/>
    <rect x="10" y="4" width="2" height="6" fill="#94a3b8"/>
    <rect x="14" y="4" width="4" height="7" fill="#475569"/>
    <rect x="15" y="5" width="2" height="5" fill="#cbd5e1"/>
    <rect x="6" y="10" width="13" height="14" fill="#475569"/>
    <rect x="8" y="10" width="13" height="11" fill="#64748b"/>
    <rect x="10" y="11" width="10" height="8" fill="#94a3b8"/>
    <rect x="19" y="13" width="9" height="5" fill="#cbd5e1"/>
    <rect x="26" y="13" width="3" height="2" fill="#0f172a"/>
    <rect x="17" y="13" width="3" height="2" fill="#38bdf8"/>
    <rect x="18" y="13" width="1" height="1" fill="#ffffff"/>
    <rect x="19" y="18" width="8" height="3" fill="#1e293b"/>
    <rect x="21" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="25" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="12" y="21" width="12" height="3" fill="#e2e8f0"/>
  `,
  crow: `
    <rect x="1" y="14" width="5" height="11" fill="#334155"/>
    <rect x="2" y="15" width="4" height="9" fill="#475569"/>
    <rect x="6" y="8" width="13" height="15" fill="#0f172a"/>
    <rect x="8" y="7" width="12" height="13" fill="#1e293b"/>
    <rect x="11" y="8" width="8" height="8" fill="#334155"/>
    <rect x="7" y="17" width="6" height="6" fill="#1e293b"/>
    <rect x="16" y="11" width="3" height="3" fill="#facc15"/>
    <rect x="17" y="12" width="1" height="1" fill="#0f172a"/>
    <rect x="19" y="12" width="8" height="4" fill="#b45309"/>
    <rect x="20" y="12" width="9" height="3" fill="#f59e0b"/>
    <rect x="27" y="14" width="3" height="3" fill="#d97706"/>
    <rect x="19" y="16" width="6" height="2" fill="#78350f"/>
    <rect x="10" y="21" width="8" height="3" fill="#475569"/>
  `,
  bear: `
    <rect x="1" y="14" width="5" height="11" fill="#451a03"/>
    <rect x="2" y="15" width="4" height="9" fill="#78350f"/>
    <rect x="9" y="5" width="5" height="5" fill="#451a03"/>
    <rect x="10" y="6" width="3" height="3" fill="#b45309"/>
    <rect x="16" y="6" width="4" height="5" fill="#451a03"/>
    <rect x="17" y="7" width="2" height="3" fill="#b45309"/>
    <rect x="6" y="9" width="15" height="16" fill="#78350f"/>
    <rect x="8" y="9" width="14" height="14" fill="#92400e"/>
    <rect x="10" y="10" width="11" height="10" fill="#b45309"/>
    <rect x="17" y="13" width="3" height="2" fill="#0f172a"/>
    <rect x="18" y="13" width="1" height="1" fill="#ffffff"/>
    <rect x="20" y="14" width="7" height="6" fill="#fde68a"/>
    <rect x="25" y="14" width="3" height="3" fill="#0f172a"/>
    <rect x="21" y="19" width="6" height="2" fill="#7f1d1d"/>
    <rect x="22" y="19" width="2" height="1" fill="#ffffff"/>
    <rect x="12" y="22" width="9" height="3" fill="#78350f"/>
  `,
  octopus: `
    <rect x="1" y="14" width="5" height="11" fill="#500724"/>
    <rect x="2" y="15" width="4" height="9" fill="#831843"/>
    <rect x="8" y="4" width="13" height="14" fill="#9d174d"/>
    <rect x="10" y="5" width="12" height="12" fill="#db2777"/>
    <rect x="12" y="6" width="9" height="8" fill="#ec4899"/>
    <rect x="13" y="7" width="4" height="3" fill="#fbcfe8"/>
    <rect x="17" y="12" width="3" height="3" fill="#fef08a"/>
    <rect x="18" y="13" width="1" height="1" fill="#0f172a"/>
    <rect x="21" y="12" width="3" height="3" fill="#fef08a"/>
    <rect x="22" y="13" width="1" height="1" fill="#0f172a"/>
    <rect x="6" y="18" width="5" height="8" fill="#831843"/>
    <rect x="11" y="17" width="4" height="10" fill="#db2777"/>
    <rect x="16" y="17" width="4" height="10" fill="#ec4899"/>
    <rect x="21" y="17" width="5" height="9" fill="#db2777"/>
    <rect x="25" y="19" width="4" height="6" fill="#9d174d"/>
    <rect x="12" y="21" width="2" height="2" fill="#fbcfe8"/>
    <rect x="17" y="22" width="2" height="2" fill="#fbcfe8"/>
    <rect x="22" y="20" width="2" height="2" fill="#fbcfe8"/>
  `
};

export function figureheadSvg(id = 'ram', size = 28) {
  const body = FIGUREHEAD_PIXELS[id] || FIGUREHEAD_PIXELS.ram;
  return svg32(body, size, 'figurehead-svg');
}

// === ICONES DE SINERGIAS E CABINES DO NAVIO (24x24) ===
const SYNERGY_PIXELS = {
  cook: `
    <rect x="6" y="4" width="12" height="5" fill="#ffffff"/>
    <rect x="5" y="7" width="14" height="4" fill="#f8fafc"/>
    <rect x="7" y="11" width="10" height="7" fill="#cbd5e1"/>
    <rect x="7" y="18" width="10" height="3" fill="#f97316"/>
  `,
  navigator: `
    <rect x="5" y="5" width="14" height="14" fill="#78350f"/>
    <rect x="6" y="6" width="12" height="12" fill="#0ea5e9"/>
    <rect x="11" y="7" width="2" height="10" fill="#ef4444"/>
    <rect x="7" y="11" width="10" height="2" fill="#facc15"/>
  `,
  helmsman: `
    <rect x="11" y="3" width="2" height="18" fill="#d97706"/>
    <rect x="3" y="11" width="18" height="2" fill="#d97706"/>
    <rect x="6" y="6" width="12" height="12" fill="#92400e"/>
    <rect x="8" y="8" width="8" height="8" fill="#0284c7"/>
    <rect x="10" y="10" width="4" height="4" fill="#fde047"/>
  `,
  doctor: `
    <rect x="9" y="3" width="6" height="18" fill="#ffffff"/>
    <rect x="3" y="9" width="18" height="6" fill="#ffffff"/>
    <rect x="10" y="4" width="4" height="16" fill="#ef4444"/>
    <rect x="4" y="10" width="16" height="4" fill="#ef4444"/>
  `,
  sniper: `
    <rect x="5" y="5" width="14" height="14" fill="#1e293b"/>
    <rect x="7" y="7" width="10" height="10" fill="#0284c7"/>
    <rect x="11" y="3" width="2" height="18" fill="#fde047"/>
    <rect x="3" y="11" width="18" height="2" fill="#fde047"/>
    <rect x="10" y="10" width="4" height="4" fill="#ef4444"/>
  `,
  swordsmen: `
    <rect x="17" y="3" width="4" height="4" fill="#f8fafc"/>
    <rect x="14" y="6" width="4" height="4" fill="#e2e8f0"/>
    <rect x="11" y="9" width="4" height="4" fill="#cbd5e1"/>
    <rect x="3" y="3" width="4" height="4" fill="#f8fafc"/>
    <rect x="6" y="6" width="4" height="4" fill="#e2e8f0"/>
    <rect x="9" y="9" width="4" height="4" fill="#cbd5e1"/>
    <rect x="8" y="12" width="8" height="3" fill="#f5c542"/>
    <rect x="5" y="15" width="4" height="5" fill="#78350f"/>
    <rect x="15" y="15" width="4" height="5" fill="#78350f"/>
  `,
  fighters: `
    <rect x="5" y="6" width="14" height="11" fill="#f59e0b"/>
    <rect x="7" y="7" width="10" height="7" fill="#fef08a"/>
    <rect x="9" y="8" width="2" height="4" fill="#b45309"/>
    <rect x="13" y="8" width="2" height="4" fill="#b45309"/>
    <rect x="7" y="17" width="10" height="4" fill="#dc2626"/>
  `,
  strawhats: `
    <rect x="6" y="6" width="12" height="6" fill="#eab308"/>
    <rect x="8" y="7" width="8" height="3" fill="#fef08a"/>
    <rect x="6" y="12" width="12" height="3" fill="#dc2626"/>
    <rect x="2" y="15" width="20" height="3" fill="#eab308"/>
    <rect x="4" y="15" width="16" height="1" fill="#fde047"/>
  `,
  kitchen: `
    <rect x="5" y="10" width="14" height="10" fill="#78350f"/>
    <rect x="6" y="11" width="12" height="8" fill="#ea580c"/>
    <rect x="4" y="8" width="16" height="3" fill="#94a3b8"/>
    <rect x="10" y="4" width="4" height="4" fill="#fef3c7"/>
  `,
  crow_nest: `
    <rect x="5" y="9" width="14" height="9" fill="#1e293b"/>
    <rect x="7" y="11" width="10" height="5" fill="#475569"/>
    <rect x="18" y="8" width="3" height="6" fill="#f97316"/>
    <rect x="8" y="18" width="8" height="3" fill="#78350f"/>
  `,
  infirmary: `
    <rect x="4" y="6" width="16" height="14" fill="#f8fafc"/>
    <rect x="10" y="9" width="4" height="8" fill="#ef4444"/>
    <rect x="8" y="11" width="8" height="4" fill="#ef4444"/>
  `,
  helm: `
    <rect x="11" y="3" width="2" height="18" fill="#d97706"/>
    <rect x="3" y="11" width="18" height="2" fill="#d97706"/>
    <rect x="6" y="6" width="12" height="12" fill="#92400e"/>
    <rect x="8" y="8" width="8" height="8" fill="#0c4a6e"/>
    <rect x="10" y="10" width="4" height="4" fill="#facc15"/>
  `,
  dojo_deck: `
    <rect x="6" y="4" width="12" height="16" fill="#b45309"/>
    <rect x="8" y="6" width="8" height="12" fill="#fde68a"/>
    <rect x="10" y="9" width="4" height="6" fill="#dc2626"/>
  `,
  armory: `
    <rect x="6" y="5" width="12" height="14" fill="#334155"/>
    <rect x="8" y="7" width="8" height="10" fill="#60a5fa"/>
    <rect x="10" y="9" width="4" height="6" fill="#facc15"/>
  `
};

export function synergyIconSvg(key = 'cook', size = 20) {
  return svg24(SYNERGY_PIXELS[key] || SYNERGY_PIXELS.cook, size);
}

// === VISUALIZACAO PIXEL ART DO NAVIO POR TIER (1..5) + CABECA ANIMAL ===
export function shipPreviewSvg(hullTier = 1, figureheadId = 'ram', width = 128) {
  const tier = Math.max(0, Math.min(5, Number(hullTier ?? 0)));
  if (tier === 0) {
    const w = Math.max(72, Number(width || 128));
    const h = Math.round(w * 0.56);
    return `
      <svg class="pixel-art-svg ship-preview-svg" width="${w}" height="${h}" viewBox="0 0 64 36" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="14" y="10" width="2" height="10" fill="#78350f"/>
        <rect x="6" y="18" width="52" height="3" fill="#1e1108"/>
        <rect x="8" y="18" width="48" height="3" fill="#92400e"/>
        <rect x="12" y="21" width="40" height="5" fill="#78350f"/>
        <rect x="20" y="18" width="6" height="2" fill="#f59e0b"/>
        <rect x="38" y="18" width="6" height="2" fill="#f59e0b"/>
      </svg>
    `;
  }
  const w = Math.max(72, Number(width || 128));
  const h = Math.round(w * 0.62);
  const hullLen = 34 + tier * 12;
  const hullH = 9 + tier;
  const hullY = 58 - hullH;
  const hullX = Math.round(58 - hullLen / 2);
  const masts = tier >= 4 ? 3 : tier >= 2 ? 2 : 1;
  const fhBody = FIGUREHEAD_PIXELS[figureheadId] || FIGUREHEAD_PIXELS.ram;
  const hullColor = tier >= 5 ? '#b45309' : tier >= 4 ? '#92400e' : tier >= 3 ? '#7c2d12' : '#78350f';
  const hullDark = '#451a03';
  const trimColor = tier >= 4 ? '#facc15' : tier >= 3 ? '#f59e0b' : '#d97706';
  const cabinW = 6 + tier * 2;
  const cabinH = 5 + tier;
  const cannonCount = Math.max(0, tier - 1);

  let mastSvg = '';
  for (let i = 0; i < masts; i += 1) {
    const mx = hullX + Math.round((hullLen / (masts + 1)) * (i + 1));
    const isMain = (masts === 1 && i === 0) || (masts >= 2 && i === 1);
    const mh = 20 + (isMain ? 6 : 0) + tier * 2;
    const my = Math.max(4, hullY - mh);
    const sailW = 11 + tier + (isMain ? 3 : 0);
    const sailH = Math.round(mh * 0.52);
    const upperSailH = tier >= 3 && isMain ? Math.round(mh * 0.24) : 0;
    mastSvg += `
      <rect x="${mx}" y="${my}" width="3" height="${mh}" fill="${hullDark}"/>
      <rect x="${mx - Math.round(sailW / 2) + 1}" y="${my + 6}" width="${sailW}" height="${sailH}" fill="#0f172a"/>
      <rect x="${mx - Math.round(sailW / 2) + 2}" y="${my + 7}" width="${sailW - 2}" height="${sailH - 2}" fill="#f8fafc"/>
      <rect x="${mx - 2}" y="${my + 10}" width="6" height="4" fill="${i === 0 && tier >= 3 ? '#dc2626' : '#0f172a'}"/>
      ${upperSailH > 0 ? `<rect x="${mx - Math.round(sailW * 0.38) + 1}" y="${my + 2}" width="${Math.round(sailW * 0.76)}" height="${upperSailH}" fill="#e2e8f0"/>` : ''}
      ${tier >= 2 ? `<rect x="${mx - 2}" y="${my + 4}" width="7" height="2" fill="${hullDark}"/>` : ''}
      <rect x="${mx + 3}" y="${my}" width="${6 + tier}" height="4" fill="${tier >= 5 ? '#991b1b' : '#0f172a'}"/>
      <rect x="${mx + 5}" y="${my + 1}" width="2" height="2" fill="#f8fafc"/>
    `;
  }

  let cannonsHtml = '';
  for (let c = 0; c < cannonCount; c += 1) {
    const cx = hullX + 10 + c * 9;
    cannonsHtml += `
      <rect x="${cx}" y="${hullY + 5}" width="4" height="3" fill="#0f172a"/>
      <rect x="${cx + 1}" y="${hullY + 6}" width="2" height="1" fill="#94a3b8"/>
    `;
  }

  const sternCabin = tier >= 2 ? `
    <rect x="${hullX - 2}" y="${hullY - cabinH + 2}" width="${cabinW}" height="${cabinH}" fill="${hullColor}"/>
    <rect x="${hullX - 1}" y="${hullY - cabinH + 2}" width="${cabinW - 2}" height="2" fill="${trimColor}"/>
    <rect x="${hullX + 1}" y="${hullY - cabinH + 5}" width="3" height="2" fill="#fef08a"/>
    ${tier >= 4 ? `<rect x="${hullX + 6}" y="${hullY - cabinH + 5}" width="3" height="2" fill="#fef08a"/>` : ''}
  ` : '';

  const bowsprit = tier >= 2 ? `
    <rect x="${hullX + hullLen - 2}" y="${hullY - 1}" width="${6 + tier}" height="2" fill="${hullDark}"/>
  ` : '';

  return `
    <svg class="pixel-art-svg ship-preview-svg" width="${w}" height="${h}" viewBox="0 0 128 78" shape-rendering="crispEdges" aria-hidden="true">
      ${mastSvg}
      ${sternCabin}
      ${bowsprit}
      <rect x="${hullX - 1}" y="${hullY - 1}" width="${hullLen + 2}" height="${hullH + 2}" fill="#090d16"/>
      <rect x="${hullX}" y="${hullY}" width="${hullLen}" height="${hullH}" fill="${hullColor}"/>
      <rect x="${hullX + 1}" y="${hullY}" width="${hullLen - 2}" height="3" fill="${trimColor}"/>
      <rect x="${hullX + 2}" y="${hullY + hullH - 2}" width="${hullLen - 4}" height="2" fill="${hullDark}"/>
      ${cannonsHtml}
      <g transform="translate(${hullX + hullLen - 4}, ${hullY - 6}) scale(0.46)">${fhBody}</g>
    </svg>
  `;
}

export function mapNodeSpriteSvg(kind, size = 44) {
  if (kind === 'recruit') {
    return svg24(`
      <rect x="8" y="5" width="8" height="1" fill="#1e1206"/>
      <rect x="6" y="6" width="12" height="2" fill="#1e1206"/>
      <rect x="7" y="6" width="10" height="2" fill="#facc15"/>
      <rect x="8" y="6" width="4" height="1" fill="#fef08a"/>
      <rect x="5" y="8" width="14" height="3" fill="#eab308"/>
      <rect x="6" y="8" width="1" height="3" fill="#1e1206"/>
      <rect x="17" y="8" width="1" height="3" fill="#1e1206"/>
      <rect x="6" y="11" width="12" height="3" fill="#dc2626"/>
      <rect x="7" y="11" width="5" height="1" fill="#f87171"/>
      <rect x="2" y="14" width="20" height="1" fill="#1e1206"/>
      <rect x="1" y="15" width="22" height="3" fill="#1e1206"/>
      <rect x="2" y="15" width="20" height="2" fill="#eab308"/>
      <rect x="4" y="15" width="16" height="1" fill="#fde047"/>
      <rect x="3" y="18" width="18" height="1" fill="#1e1206"/>
    `, size);
  }

  if (kind === 'shop') {
    return svg24(`
      <rect x="5" y="3" width="14" height="1" fill="#1e1410"/>
      <rect x="3" y="4" width="18" height="3" fill="#b91c1c"/>
      <rect x="5" y="4" width="14" height="1" fill="#ef4444"/>
      <rect x="1" y="7" width="22" height="3" fill="#991b1b"/>
      <rect x="3" y="10" width="18" height="10" fill="#e8d6b3"/>
      <rect x="2" y="10" width="1" height="10" fill="#1e1410"/>
      <rect x="21" y="10" width="1" height="10" fill="#1e1410"/>
      <rect x="9" y="13" width="6" height="7" fill="#78350f"/>
      <rect x="10" y="14" width="4" height="6" fill="#451a03"/>
      <rect x="4" y="12" width="4" height="3" fill="#38bdf8"/>
      <rect x="5" y="12" width="2" height="2" fill="#fef08a"/>
      <rect x="16" y="12" width="4" height="3" fill="#38bdf8"/>
      <rect x="17" y="12" width="2" height="2" fill="#fef08a"/>
      <rect x="9" y="10" width="6" height="2" fill="#f5c542"/>
      <rect x="3" y="20" width="18" height="1" fill="#1e1410"/>
    `, size);
  }

  if (kind === 'treasure') {
    return svg24(`
      <rect x="4" y="5" width="16" height="2" fill="#1c0d04"/>
      <rect x="3" y="7" width="18" height="12" fill="#1c0d04"/>
      <rect x="4" y="7" width="16" height="4" fill="#b45309"/>
      <rect x="5" y="7" width="14" height="2" fill="#d97706"/>
      <rect x="4" y="11" width="16" height="2" fill="#facc15"/>
      <rect x="4" y="13" width="16" height="5" fill="#78350f"/>
      <rect x="7" y="7" width="2" height="11" fill="#f5c542"/>
      <rect x="15" y="7" width="2" height="11" fill="#f5c542"/>
      <rect x="10" y="11" width="4" height="4" fill="#fde047"/>
      <rect x="11" y="12" width="2" height="2" fill="#1c0d04"/>
      <rect x="9" y="10" width="2" height="1" fill="#fef08a"/>
      <rect x="13" y="10" width="2" height="1" fill="#fef08a"/>
    `, size);
  }

  if (kind === 'event') {
    return svg24(`
      <rect x="7" y="2" width="10" height="1" fill="#091322"/>
      <rect x="5" y="3" width="14" height="2" fill="#091322"/>
      <rect x="4" y="5" width="16" height="5" fill="#091322"/>
      <rect x="7" y="3" width="10" height="2" fill="#fef08a"/>
      <rect x="5" y="5" width="5" height="4" fill="#facc15"/>
      <rect x="14" y="5" width="5" height="4" fill="#facc15"/>
      <rect x="12" y="9" width="7" height="3" fill="#091322"/>
      <rect x="13" y="9" width="5" height="2" fill="#f59e0b"/>
      <rect x="9" y="11" width="6" height="5" fill="#091322"/>
      <rect x="10" y="11" width="4" height="4" fill="#facc15"/>
      <rect x="11" y="12" width="2" height="2" fill="#fef08a"/>
      <rect x="9" y="17" width="6" height="5" fill="#091322"/>
      <rect x="10" y="18" width="4" height="3" fill="#facc15"/>
      <rect x="11" y="18" width="2" height="1" fill="#fef08a"/>
      <rect x="19" y="3" width="2" height="2" fill="#7dd3fc"/>
      <rect x="3" y="14" width="2" height="2" fill="#7dd3fc"/>
    `, size);
  }

  return svg24(`
    <rect x="10" y="2" width="2" height="12" fill="#451a03"/>
    <rect x="12" y="2" width="6" height="3" fill="#0f172a"/>
    <rect x="13" y="3" width="3" height="1" fill="#f8fafc"/>
    <rect x="6" y="6" width="10" height="7" fill="#e2e8f0"/>
    <rect x="7" y="7" width="7" height="5" fill="#ffffff"/>
    <rect x="9" y="9" width="3" height="2" fill="#1e293b"/>
    <rect x="3" y="14" width="16" height="3" fill="#92400e"/>
    <rect x="4" y="15" width="13" height="2" fill="#b45309"/>
    <rect x="18" y="11" width="4" height="4" fill="#ffffff"/>
    <rect x="19" y="12" width="2" height="1" fill="#94a3b8"/>
    <rect x="2" y="18" width="20" height="3" fill="#0284c7"/>
    <rect x="4" y="18" width="5" height="1" fill="#7dd3fc"/>
    <rect x="13" y="18" width="6" height="1" fill="#7dd3fc"/>
  `, size);
}

const ROLE_ICONS = {
  lutador: `
    <rect x="4" y="3" width="8" height="2" fill="#ffffff"/>
    <rect x="3" y="5" width="10" height="6" fill="#fef3c7"/>
    <rect x="5" y="5" width="1" height="3" fill="#94a3b8"/>
    <rect x="8" y="5" width="1" height="3" fill="#94a3b8"/>
    <rect x="11" y="5" width="1" height="3" fill="#94a3b8"/>
    <rect x="5" y="11" width="6" height="3" fill="#fde68a"/>
  `,
  espadachim: `
    <rect x="11" y="2" width="3" height="2" fill="#f8fafc"/>
    <rect x="9" y="4" width="3" height="2" fill="#e2e8f0"/>
    <rect x="7" y="6" width="3" height="2" fill="#f8fafc"/>
    <rect x="5" y="8" width="3" height="2" fill="#cbd5e1"/>
    <rect x="3" y="9" width="5" height="2" fill="#facc15"/>
    <rect x="2" y="11" width="3" height="3" fill="#f59e0b"/>
  `,
  atirador: `
    <rect x="5" y="2" width="6" height="2" fill="#ffffff"/>
    <rect x="5" y="12" width="6" height="2" fill="#ffffff"/>
    <rect x="2" y="5" width="2" height="6" fill="#ffffff"/>
    <rect x="12" y="5" width="2" height="6" fill="#ffffff"/>
    <rect x="7" y="1" width="2" height="4" fill="#fde047"/>
    <rect x="7" y="11" width="2" height="4" fill="#fde047"/>
    <rect x="1" y="7" width="4" height="2" fill="#fde047"/>
    <rect x="11" y="7" width="4" height="2" fill="#fde047"/>
    <rect x="7" y="7" width="2" height="2" fill="#ef4444"/>
  `,
  navegador: `
    <rect x="7" y="1" width="2" height="14" fill="#fef08a"/>
    <rect x="1" y="7" width="14" height="2" fill="#fef08a"/>
    <rect x="5" y="5" width="6" height="6" fill="#facc15"/>
    <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
  `,
  timoneiro: `
    <rect x="7" y="1" width="2" height="14" fill="#f59e0b"/>
    <rect x="1" y="7" width="14" height="2" fill="#f59e0b"/>
    <rect x="4" y="4" width="8" height="8" fill="#92400e"/>
    <rect x="5" y="5" width="6" height="6" fill="#0ea5e9"/>
    <rect x="7" y="7" width="2" height="2" fill="#fde047"/>
  `,
  cozinheiro: `
    <rect x="4" y="2" width="8" height="2" fill="#ffffff"/>
    <rect x="3" y="4" width="10" height="4" fill="#ffffff"/>
    <rect x="5" y="8" width="6" height="4" fill="#e2e8f0"/>
    <rect x="5" y="12" width="6" height="2" fill="#f97316"/>
  `,
  medico: `
    <rect x="6" y="2" width="4" height="12" fill="#ffffff"/>
    <rect x="2" y="6" width="12" height="4" fill="#ffffff"/>
    <rect x="7" y="3" width="2" height="10" fill="#ef4444"/>
    <rect x="3" y="7" width="10" height="2" fill="#ef4444"/>
  `,
  capitao: `
    <rect x="5" y="4" width="6" height="3" fill="#facc15"/>
    <rect x="5" y="7" width="6" height="2" fill="#ef4444"/>
    <rect x="2" y="9" width="12" height="2" fill="#fde047"/>
  `,
  chefe: `
    <rect x="2" y="4" width="2" height="7" fill="#facc15"/>
    <rect x="7" y="3" width="2" height="8" fill="#fde047"/>
    <rect x="12" y="4" width="2" height="7" fill="#facc15"/>
    <rect x="2" y="8" width="12" height="4" fill="#eab308"/>
    <rect x="4" y="9" width="2" height="2" fill="#ef4444"/>
    <rect x="10" y="9" width="2" height="2" fill="#ef4444"/>
  `
};

export function roleClassIconSvg(roleKey = 'lutador', size = 14) {
  const s = Math.max(10, Number(size || 14));
  const body = ROLE_ICONS[roleKey] || ROLE_ICONS.lutador;
  return `<svg class="role-class-icon" width="${s}" height="${s}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

// === CENAS PIXEL ART DAS CABINES E CONVES DO NAVIO (240x96) ===
export function stationSceneSvg(stationId = 'deck') {
  const woodFloor = `
    <rect x="0" y="64" width="240" height="32" fill="#4a2711"/>
    <rect x="0" y="64" width="240" height="3" fill="#7c441f"/>
    <rect x="0" y="74" width="240" height="2" fill="#321809"/>
    <rect x="0" y="85" width="240" height="2" fill="#321809"/>
    <rect x="40" y="67" width="2" height="29" fill="#321809"/>
    <rect x="115" y="67" width="2" height="29" fill="#321809"/>
    <rect x="190" y="67" width="2" height="29" fill="#321809"/>
  `;
  const cabinWall = `
    <rect x="0" y="0" width="240" height="64" fill="#29170c"/>
    <rect x="0" y="0" width="240" height="5" fill="#170c06"/>
    <rect x="28" y="5" width="4" height="59" fill="#3a2011"/>
    <rect x="118" y="5" width="4" height="59" fill="#3a2011"/>
    <rect x="208" y="5" width="4" height="59" fill="#3a2011"/>
  `;
  const porthole = (px, py) => `
    <rect x="${px - 2}" y="${py - 2}" width="22" height="22" fill="#b45309"/>
    <rect x="${px}" y="${py}" width="18" height="18" fill="#0ea5e9"/>
    <rect x="${px}" y="${py + 11}" width="18" height="7" fill="#0369a1"/>
    <rect x="${px + 3}" y="${py + 3}" width="5" height="3" fill="#f8fafc"/>
    <rect x="${px + 8}" y="${py}" width="2" height="18" fill="#78350f"/>
    <rect x="${px}" y="${py + 8}" width="18" height="2" fill="#78350f"/>
  `;

  let body = '';
  if (stationId === 'kitchen') {
    body = `
      ${cabinWall}
      ${porthole(18, 16)}
      <!-- Armario e panelas -->
      <rect x="150" y="14" width="52" height="24" fill="#5c3317"/>
      <rect x="154" y="18" width="12" height="16" fill="#94a3b8"/>
      <rect x="172" y="20" width="10" height="14" fill="#cbd5e1"/>
      <rect x="188" y="22" width="10" height="12" fill="#f59e0b"/>
      ${woodFloor}
      <!-- Fogao a lenha e panelao -->
      <rect x="154" y="40" width="44" height="26" fill="#334155"/>
      <rect x="158" y="44" width="36" height="4" fill="#1e293b"/>
      <rect x="164" y="52" width="14" height="10" fill="#ea580c"/>
      <rect x="167" y="54" width="8" height="6" fill="#fde047"/>
      <rect x="160" y="30" width="22" height="11" fill="#64748b"/>
      <rect x="162" y="27" width="18" height="4" fill="#e2e8f0"/>
      <rect x="166" y="20" width="3" height="6" fill="#f8fafc" opacity="0.65"/>
      <rect x="174" y="18" width="3" height="8" fill="#f8fafc" opacity="0.65"/>
      <!-- Barril e mesa com carne -->
      <rect x="16" y="46" width="26" height="20" fill="#78350f"/>
      <rect x="16" y="50" width="26" height="3" fill="#475569"/>
      <rect x="16" y="59" width="26" height="3" fill="#475569"/>
      <rect x="22" y="39" width="14" height="7" fill="#dc2626"/>
      <rect x="19" y="41" width="5" height="3" fill="#fef3c7"/>
    `;
  } else if (stationId === 'infirmary') {
    body = `
      <rect x="0" y="0" width="240" height="64" fill="#1e293b"/>
      <rect x="0" y="0" width="240" height="5" fill="#0f172a"/>
      ${porthole(18, 16)}
      <!-- Cruz medica e armario de remedios -->
      <rect x="108" y="14" width="24" height="24" fill="#f8fafc"/>
      <rect x="117" y="18" width="6" height="16" fill="#ef4444"/>
      <rect x="112" y="23" width="16" height="6" fill="#ef4444"/>
      <rect x="162" y="16" width="40" height="30" fill="#334155"/>
      <rect x="166" y="20" width="32" height="22" fill="#e2e8f0"/>
      <rect x="170" y="24" width="5" height="9" fill="#22c55e"/>
      <rect x="179" y="25" width="5" height="8" fill="#38bdf8"/>
      <rect x="188" y="23" width="6" height="10" fill="#ec4899"/>
      ${woodFloor}
      <!-- Maca / cama hospitalar -->
      <rect x="150" y="48" width="62" height="16" fill="#94a3b8"/>
      <rect x="152" y="43" width="58" height="8" fill="#f8fafc"/>
      <rect x="154" y="41" width="14" height="4" fill="#bae6fd"/>
      <rect x="174" y="44" width="34" height="7" fill="#3b82f6"/>
    `;
  } else if (stationId === 'crow_nest') {
    body = `
      ${cabinWall}
      ${porthole(16, 14)}
      ${porthole(198, 14)}
      <!-- Vigia / luneta -->
      <rect x="108" y="18" width="24" height="8" fill="#f59e0b"/>
      <rect x="104" y="20" width="6" height="4" fill="#38bdf8"/>
      ${woodFloor}
      <!-- Canhao pesado e pilha de balas -->
      <rect x="148" y="42" width="48" height="14" fill="#0f172a"/>
      <rect x="152" y="44" width="40" height="10" fill="#334155"/>
      <rect x="188" y="41" width="10" height="16" fill="#1e293b"/>
      <rect x="150" y="54" width="26" height="12" fill="#78350f"/>
      <rect x="154" y="58" width="10" height="10" fill="#0f172a"/>
      <rect x="20" y="54" width="8" height="8" fill="#1e293b"/>
      <rect x="29" y="54" width="8" height="8" fill="#1e293b"/>
      <rect x="24" y="47" width="8" height="8" fill="#334155"/>
    `;
  } else if (stationId === 'helm') {
    body = `
      <rect x="0" y="0" width="240" height="64" fill="#162a45"/>
      <!-- Janela panoramica do mar -->
      <rect x="44" y="8" width="152" height="36" fill="#0284c7"/>
      <rect x="44" y="28" width="152" height="16" fill="#0369a1"/>
      <rect x="60" y="13" width="26" height="6" fill="#f8fafc" opacity="0.8"/>
      <rect x="156" y="16" width="20" height="5" fill="#f8fafc" opacity="0.7"/>
      <rect x="42" y="6" width="156" height="3" fill="#78350f"/>
      <rect x="42" y="43" width="156" height="3" fill="#78350f"/>
      <rect x="118" y="8" width="4" height="36" fill="#78350f"/>
      ${woodFloor}
      <!-- Timao (leme) e bussola -->
      <rect x="164" y="44" width="20" height="22" fill="#78350f"/>
      <rect x="160" y="28" width="28" height="28" fill="#b45309"/>
      <rect x="164" y="32" width="20" height="20" fill="#162a45"/>
      <rect x="172" y="25" width="4" height="34" fill="#f59e0b"/>
      <rect x="157" y="40" width="34" height="4" fill="#f59e0b"/>
      <rect x="170" y="38" width="8" height="8" fill="#fde047"/>
      <rect x="24" y="46" width="24" height="20" fill="#92400e"/>
      <rect x="28" y="42" width="16" height="5" fill="#fde047"/>
    `;
  } else if (stationId === 'dojo_deck') {
    body = `
      ${cabinWall}
      <!-- Bandeira e faixas de treino -->
      <rect x="92" y="10" width="56" height="22" fill="#7f1d1d"/>
      <rect x="96" y="14" width="48" height="14" fill="#991b1b"/>
      <rect x="114" y="17" width="12" height="8" fill="#fde047"/>
      ${woodFloor}
      <!-- Boneco de treino e pesos -->
      <rect x="170" y="30" width="16" height="36" fill="#92400e"/>
      <rect x="166" y="20" width="24" height="16" fill="#d97706"/>
      <rect x="154" y="36" width="48" height="5" fill="#b45309"/>
      <rect x="16" y="54" width="10" height="12" fill="#1e293b"/>
      <rect x="26" y="58" width="12" height="4" fill="#94a3b8"/>
      <rect x="38" y="54" width="10" height="12" fill="#1e293b"/>
    `;
  } else if (stationId === 'armory') {
    body = `
      ${cabinWall}
      ${porthole(18, 16)}
      <!-- Suporte de espadas e rifles -->
      <rect x="150" y="16" width="58" height="36" fill="#3a2011"/>
      <rect x="156" y="20" width="4" height="28" fill="#e2e8f0"/>
      <rect x="154" y="38" width="8" height="3" fill="#facc15"/>
      <rect x="170" y="20" width="4" height="28" fill="#cbd5e1"/>
      <rect x="168" y="38" width="8" height="3" fill="#facc15"/>
      <rect x="184" y="22" width="18" height="5" fill="#78350f"/>
      <rect x="188" y="23" width="14" height="3" fill="#94a3b8"/>
      ${woodFloor}
      <!-- Bau de municao e escudo -->
      <rect x="20" y="46" width="32" height="20" fill="#78350f"/>
      <rect x="20" y="46" width="32" height="5" fill="#eab308"/>
      <rect x="33" y="51" width="6" height="6" fill="#fde047"/>
      <rect x="168" y="48" width="20" height="18" fill="#1d4ed8"/>
      <rect x="172" y="52" width="12" height="10" fill="#facc15"/>
    `;
  } else {
    // Conves aberto sob o ceu e o mar
    body = `
      <rect x="0" y="0" width="240" height="52" fill="#0ea5e9"/>
      <rect x="0" y="36" width="240" height="18" fill="#0284c7"/>
      <rect x="22" y="10" width="32" height="8" fill="#f8fafc" opacity="0.85"/>
      <rect x="168" y="14" width="38" height="7" fill="#f8fafc" opacity="0.8"/>
      <rect x="0" y="48" width="240" height="16" fill="#78350f"/>
      <rect x="0" y="46" width="240" height="4" fill="#d97706"/>
      <rect x="24" y="50" width="8" height="14" fill="#451a03"/>
      <rect x="84" y="50" width="8" height="14" fill="#451a03"/>
      <rect x="148" y="50" width="8" height="14" fill="#451a03"/>
      <rect x="208" y="50" width="8" height="14" fill="#451a03"/>
      ${woodFloor}
      <!-- Mastro central e barris no conves -->
      <rect x="192" y="0" width="12" height="66" fill="#5c3317"/>
      <rect x="194" y="0" width="4" height="66" fill="#92400e"/>
      <rect x="18" y="48" width="22" height="18" fill="#78350f"/>
      <rect x="18" y="52" width="22" height="3" fill="#475569"/>
    `;
  }

  return `<svg class="station-scene-svg" viewBox="0 0 240 96" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}
