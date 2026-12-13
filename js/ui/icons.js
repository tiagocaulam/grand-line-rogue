// Sprites SVG em pixel art retro para todos os itens, nos do mapa e classes de One Piece

function svg24(body, size) {
  const s = Math.max(14, Number(size || 24));
  return `<svg class="pixel-art-svg" width="${s}" height="${s}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

const ITEM_PIXELS = {
  // === EQUIPAMENTOS (17) ===
  wado_ichimonji: `
    <rect x="18" y="2" width="4" height="2" fill="#0f172a"/>
    <rect x="17" y="3" width="4" height="2" fill="#e2e8f0"/>
    <rect x="15" y="5" width="4" height="2" fill="#f8fafc"/>
    <rect x="13" y="7" width="4" height="2" fill="#e2e8f0"/>
    <rect x="11" y="9" width="4" height="2" fill="#cbd5e1"/>
    <rect x="9" y="11" width="4" height="2" fill="#f8fafc"/>
    <rect x="18" y="3" width="2" height="1" fill="#ffffff"/>
    <rect x="14" y="6" width="2" height="1" fill="#ffffff"/>
    <rect x="10" y="10" width="2" height="1" fill="#ffffff"/>
    <rect x="7" y="12" width="2" height="2" fill="#b45309"/>
    <rect x="8" y="11" width="3" height="3" fill="#f5c542"/>
    <rect x="10" y="13" width="2" height="2" fill="#d97706"/>
    <rect x="7" y="14" width="3" height="2" fill="#f8fafc"/>
    <rect x="5" y="16" width="3" height="2" fill="#e2e8f0"/>
    <rect x="3" y="18" width="3" height="3" fill="#cbd5e1"/>
    <rect x="2" y="20" width="2" height="2" fill="#f5c542"/>
    <rect x="4" y="19" width="1" height="1" fill="#1e293b"/>
    <rect x="6" y="17" width="1" height="1" fill="#1e293b"/>
  `,

  yubashiri: `
    <rect x="18" y="2" width="4" height="2" fill="#090d16"/>
    <rect x="17" y="3" width="4" height="2" fill="#94a3b8"/>
    <rect x="15" y="5" width="4" height="2" fill="#cbd5e1"/>
    <rect x="13" y="7" width="4" height="2" fill="#64748b"/>
    <rect x="11" y="9" width="4" height="2" fill="#94a3b8"/>
    <rect x="9" y="11" width="4" height="2" fill="#cbd5e1"/>
    <rect x="16" y="4" width="2" height="1" fill="#f8fafc"/>
    <rect x="12" y="8" width="2" height="1" fill="#f8fafc"/>
    <rect x="7" y="11" width="5" height="2" fill="#f5c542"/>
    <rect x="9" y="13" width="4" height="2" fill="#d97706"/>
    <rect x="7" y="14" width="3" height="2" fill="#1e293b"/>
    <rect x="5" y="16" width="3" height="2" fill="#0f172a"/>
    <rect x="3" y="18" width="3" height="3" fill="#1e293b"/>
    <rect x="2" y="20" width="2" height="2" fill="#f5c542"/>
    <rect x="4" y="18" width="1" height="1" fill="#f5c542"/>
  `,

  bandana_pirata: `
    <rect x="6" y="5" width="10" height="2" fill="#0f172a"/>
    <rect x="4" y="7" width="14" height="6" fill="#1e293b"/>
    <rect x="5" y="8" width="12" height="2" fill="#334155"/>
    <rect x="3" y="10" width="14" height="4" fill="#0f172a"/>
    <rect x="4" y="11" width="12" height="3" fill="#1e293b"/>
    <rect x="16" y="11" width="5" height="2" fill="#334155"/>
    <rect x="18" y="13" width="4" height="3" fill="#1e293b"/>
    <rect x="16" y="14" width="3" height="4" fill="#0f172a"/>
    <rect x="15" y="15" width="2" height="3" fill="#334155"/>
    <rect x="9" y="9" width="4" height="3" fill="#f8fafc"/>
    <rect x="10" y="12" width="2" height="1" fill="#cbd5e1"/>
    <rect x="9" y="10" width="1" height="1" fill="#0f172a"/>
    <rect x="12" y="10" width="1" height="1" fill="#0f172a"/>
  `,

  clima_tact: `
    <rect x="17" y="3" width="4" height="4" fill="#991b1b"/>
    <rect x="18" y="4" width="2" height="2" fill="#ef4444"/>
    <rect x="15" y="6" width="3" height="3" fill="#38bdf8"/>
    <rect x="13" y="8" width="3" height="3" fill="#7dd3fc"/>
    <rect x="11" y="10" width="3" height="3" fill="#38bdf8"/>
    <rect x="10" y="11" width="4" height="4" fill="#b45309"/>
    <rect x="11" y="12" width="2" height="2" fill="#facc15"/>
    <rect x="8" y="13" width="3" height="3" fill="#38bdf8"/>
    <rect x="6" y="15" width="3" height="3" fill="#7dd3fc"/>
    <rect x="3" y="17" width="4" height="4" fill="#0284c7"/>
    <rect x="4" y="18" width="2" height="2" fill="#bae6fd"/>
  `,

  estilingue_kabuto: `
    <rect x="5" y="4" width="3" height="4" fill="#365314"/>
    <rect x="16" y="4" width="3" height="4" fill="#365314"/>
    <rect x="6" y="7" width="3" height="3" fill="#4d7c0f"/>
    <rect x="15" y="7" width="3" height="3" fill="#4d7c0f"/>
    <rect x="8" y="9" width="8" height="2" fill="#65a30d"/>
    <rect x="7" y="5" width="10" height="1" fill="#f59e0b"/>
    <rect x="10" y="10" width="4" height="3" fill="#4d7c0f"/>
    <rect x="10" y="13" width="4" height="8" fill="#78350f"/>
    <rect x="11" y="13" width="2" height="7" fill="#a16207"/>
    <rect x="10" y="4" width="4" height="2" fill="#facc15"/>
    <rect x="11" y="21" width="2" height="1" fill="#451a03"/>
  `,

  botas_ferro: `
    <rect x="6" y="4" width="7" height="2" fill="#334155"/>
    <rect x="6" y="6" width="6" height="8" fill="#475569"/>
    <rect x="7" y="6" width="2" height="7" fill="#94a3b8"/>
    <rect x="11" y="7" width="1" height="1" fill="#e2e8f0"/>
    <rect x="11" y="10" width="1" height="1" fill="#e2e8f0"/>
    <rect x="6" y="14" width="12" height="4" fill="#334155"/>
    <rect x="13" y="14" width="5" height="3" fill="#64748b"/>
    <rect x="15" y="15" width="2" height="1" fill="#cbd5e1"/>
    <rect x="5" y="18" width="14" height="2" fill="#0f172a"/>
    <rect x="6" y="18" width="4" height="1" fill="#475569"/>
  `,

  capa_marinha: `
    <rect x="8" y="3" width="8" height="2" fill="#1d4ed8"/>
    <rect x="5" y="5" width="4" height="2" fill="#f5c542"/>
    <rect x="15" y="5" width="4" height="2" fill="#f5c542"/>
    <rect x="9" y="5" width="6" height="2" fill="#cbd5e1"/>
    <rect x="6" y="7" width="12" height="12" fill="#f8fafc"/>
    <rect x="4" y="7" width="2" height="11" fill="#e2e8f0"/>
    <rect x="18" y="7" width="2" height="11" fill="#e2e8f0"/>
    <rect x="10" y="7" width="4" height="12" fill="#e2e8f0"/>
    <rect x="11" y="9" width="2" height="6" fill="#2563eb"/>
    <rect x="9" y="11" width="6" height="1" fill="#3b82f6"/>
    <rect x="5" y="19" width="14" height="2" fill="#94a3b8"/>
  `,

  algemas_kairoseki: `
    <rect x="3" y="9" width="7" height="7" fill="#0c4a6e"/>
    <rect x="4" y="10" width="5" height="5" fill="#38bdf8"/>
    <rect x="5" y="11" width="3" height="3" fill="#091526"/>
    <rect x="4" y="10" width="2" height="1" fill="#e0f2fe"/>
    <rect x="14" y="9" width="7" height="7" fill="#0c4a6e"/>
    <rect x="15" y="10" width="5" height="5" fill="#38bdf8"/>
    <rect x="16" y="11" width="3" height="3" fill="#091526"/>
    <rect x="15" y="10" width="2" height="1" fill="#e0f2fe"/>
    <rect x="9" y="11" width="6" height="2" fill="#94a3b8"/>
    <rect x="10" y="10" width="4" height="1" fill="#e2e8f0"/>
    <rect x="11" y="13" width="2" height="2" fill="#64748b"/>
  `,

  anel_tesouro: `
    <rect x="9" y="3" width="6" height="2" fill="#0284c7"/>
    <rect x="8" y="5" width="8" height="3" fill="#38bdf8"/>
    <rect x="10" y="5" width="3" height="2" fill="#e0f2fe"/>
    <rect x="7" y="8" width="10" height="2" fill="#b45309"/>
    <rect x="6" y="10" width="12" height="8" fill="#f59e0b"/>
    <rect x="8" y="11" width="8" height="6" fill="#102036"/>
    <rect x="7" y="10" width="2" height="3" fill="#fde047"/>
    <rect x="8" y="18" width="8" height="2" fill="#b45309"/>
  `,

  log_pose: `
    <rect x="8" y="4" width="8" height="3" fill="#78350f"/>
    <rect x="8" y="17" width="8" height="3" fill="#78350f"/>
    <rect x="7" y="7" width="10" height="10" fill="#d97706"/>
    <rect x="8" y="8" width="8" height="8" fill="#bae6fd"/>
    <rect x="9" y="9" width="6" height="6" fill="#1e3a5f"/>
    <rect x="10" y="9" width="2" height="1" fill="#f8fafc"/>
    <rect x="12" y="10" width="2" height="2" fill="#ef4444"/>
    <rect x="10" y="12" width="2" height="2" fill="#e2e8f0"/>
    <rect x="11" y="11" width="2" height="2" fill="#facc15"/>
  `,

  garras_gato: `
    <rect x="4" y="14" width="13" height="5" fill="#1e293b"/>
    <rect x="5" y="15" width="11" height="3" fill="#475569"/>
    <rect x="5" y="13" width="2" height="2" fill="#f5c542"/>
    <rect x="9" y="13" width="2" height="2" fill="#f5c542"/>
    <rect x="13" y="13" width="2" height="2" fill="#f5c542"/>
    <rect x="6" y="7" width="2" height="6" fill="#cbd5e1"/>
    <rect x="7" y="4" width="2" height="4" fill="#f8fafc"/>
    <rect x="10" y="6" width="2" height="7" fill="#cbd5e1"/>
    <rect x="11" y="3" width="2" height="4" fill="#f8fafc"/>
    <rect x="14" y="7" width="2" height="6" fill="#cbd5e1"/>
    <rect x="15" y="4" width="2" height="4" fill="#f8fafc"/>
  `,

  canhao_buggy: `
    <rect x="15" y="3" width="2" height="2" fill="#fde047"/>
    <rect x="14" y="5" width="2" height="2" fill="#f97316"/>
    <rect x="7" y="7" width="8" height="2" fill="#7f1d1d"/>
    <rect x="5" y="9" width="12" height="9" fill="#b91c1c"/>
    <rect x="7" y="18" width="8" height="2" fill="#7f1d1d"/>
    <rect x="6" y="10" width="3" height="2" fill="#f87171"/>
    <rect x="9" y="11" width="4" height="4" fill="#f8fafc"/>
    <rect x="10" y="15" width="2" height="1" fill="#e2e8f0"/>
    <rect x="9" y="12" width="1" height="1" fill="#1e293b"/>
    <rect x="12" y="12" width="1" height="1" fill="#1e293b"/>
  `,

  manoplas_ferro: `
    <rect x="6" y="5" width="12" height="3" fill="#94a3b8"/>
    <rect x="5" y="8" width="14" height="8" fill="#64748b"/>
    <rect x="6" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="10" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="14" y="7" width="2" height="2" fill="#f8fafc"/>
    <rect x="7" y="10" width="10" height="4" fill="#475569"/>
    <rect x="6" y="16" width="12" height="4" fill="#334155"/>
    <rect x="7" y="17" width="10" height="2" fill="#94a3b8"/>
  `,

  faixa_punho_aco: `
    <rect x="6" y="5" width="11" height="11" fill="#991b1b"/>
    <rect x="7" y="6" width="9" height="9" fill="#dc2626"/>
    <rect x="6" y="8" width="11" height="2" fill="#cbd5e1"/>
    <rect x="6" y="12" width="11" height="2" fill="#e2e8f0"/>
    <rect x="8" y="8" width="3" height="2" fill="#ffffff"/>
    <rect x="17" y="7" width="4" height="2" fill="#ef4444"/>
    <rect x="17" y="11" width="4" height="2" fill="#b91c1c"/>
    <rect x="7" y="16" width="9" height="2" fill="#7f1d1d"/>
  `,

  oculos_sniper: `
    <rect x="3" y="9" width="2" height="5" fill="#92400e"/>
    <rect x="19" y="9" width="2" height="5" fill="#92400e"/>
    <rect x="4" y="7" width="7" height="7" fill="#d97706"/>
    <rect x="13" y="7" width="7" height="7" fill="#d97706"/>
    <rect x="5" y="8" width="5" height="5" fill="#0ea5e9"/>
    <rect x="14" y="8" width="5" height="5" fill="#0ea5e9"/>
    <rect x="6" y="9" width="2" height="2" fill="#bae6fd"/>
    <rect x="15" y="9" width="2" height="2" fill="#bae6fd"/>
    <rect x="11" y="9" width="2" height="2" fill="#f5c542"/>
  `,

  faca_chef: `
    <rect x="6" y="4" width="11" height="10" fill="#cbd5e1"/>
    <rect x="7" y="5" width="9" height="8" fill="#f1f5f9"/>
    <rect x="15" y="5" width="2" height="9" fill="#94a3b8"/>
    <rect x="8" y="6" width="5" height="2" fill="#ffffff"/>
    <rect x="15" y="6" width="1" height="1" fill="#334155"/>
    <rect x="11" y="14" width="4" height="6" fill="#78350f"/>
    <rect x="12" y="15" width="2" height="4" fill="#b45309"/>
    <rect x="12" y="16" width="2" height="1" fill="#e2e8f0"/>
  `,

  maleta_drum: `
    <rect x="9" y="4" width="6" height="3" fill="#475569"/>
    <rect x="10" y="5" width="4" height="2" fill="#0f172a"/>
    <rect x="4" y="7" width="16" height="12" fill="#f8fafc"/>
    <rect x="5" y="8" width="14" height="10" fill="#e2e8f0"/>
    <rect x="4" y="7" width="16" height="2" fill="#f472b6"/>
    <rect x="11" y="10" width="2" height="7" fill="#dc2626"/>
    <rect x="8" y="12" width="8" height="3" fill="#dc2626"/>
    <rect x="6" y="8" width="2" height="1" fill="#facc15"/>
    <rect x="16" y="8" width="2" height="1" fill="#facc15"/>
  `,

  // === CONSUMIVEIS (10) ===
  carne_osso: `
    <rect x="4" y="17" width="3" height="3" fill="#f8fafc"/>
    <rect x="6" y="15" width="3" height="3" fill="#e2e8f0"/>
    <rect x="17" y="4" width="3" height="3" fill="#f8fafc"/>
    <rect x="15" y="6" width="3" height="3" fill="#e2e8f0"/>
    <rect x="8" y="6" width="9" height="9" fill="#9a3412"/>
    <rect x="7" y="8" width="10" height="8" fill="#c2410c"/>
    <rect x="9" y="8" width="6" height="5" fill="#ea580c"/>
    <rect x="10" y="9" width="3" height="2" fill="#fdba74"/>
    <rect x="12" y="13" width="3" height="2" fill="#7c2d12"/>
  `,

  saque_binks: `
    <rect x="10" y="3" width="4" height="2" fill="#b45309"/>
    <rect x="10" y="5" width="4" height="3" fill="#15803d"/>
    <rect x="8" y="8" width="8" height="2" fill="#16a34a"/>
    <rect x="7" y="10" width="10" height="10" fill="#166534"/>
    <rect x="8" y="11" width="8" height="8" fill="#15803d"/>
    <rect x="9" y="12" width="6" height="5" fill="#fef3c7"/>
    <rect x="10" y="14" width="4" height="1" fill="#92400e"/>
    <rect x="8" y="10" width="1" height="7" fill="#86efac"/>
  `,

  tangerinas_nami: `
    <rect x="11" y="4" width="2" height="3" fill="#15803d"/>
    <rect x="13" y="4" width="4" height="2" fill="#22c55e"/>
    <rect x="14" y="5" width="3" height="2" fill="#4ade80"/>
    <rect x="7" y="7" width="10" height="2" fill="#ea580c"/>
    <rect x="5" y="9" width="14" height="8" fill="#f97316"/>
    <rect x="7" y="17" width="10" height="2" fill="#c2410c"/>
    <rect x="7" y="10" width="3" height="3" fill="#fed7aa"/>
    <rect x="14" y="14" width="3" height="2" fill="#ea580c"/>
  `,

  bala_canhao: `
    <rect x="17" y="3" width="2" height="2" fill="#fde047"/>
    <rect x="16" y="5" width="2" height="2" fill="#f97316"/>
    <rect x="14" y="6" width="2" height="2" fill="#92400e"/>
    <rect x="7" y="7" width="8" height="2" fill="#0f172a"/>
    <rect x="5" y="9" width="12" height="9" fill="#1e293b"/>
    <rect x="7" y="18" width="8" height="2" fill="#0f172a"/>
    <rect x="7" y="10" width="4" height="3" fill="#64748b"/>
    <rect x="8" y="11" width="2" height="1" fill="#cbd5e1"/>
  `,

  bomba_fumaca: `
    <rect x="9" y="3" width="6" height="3" fill="#e2e8f0"/>
    <rect x="6" y="5" width="9" height="4" fill="#cbd5e1"/>
    <rect x="14" y="6" width="5" height="4" fill="#94a3b8"/>
    <rect x="4" y="8" width="5" height="4" fill="#e2e8f0"/>
    <rect x="8" y="11" width="8" height="8" fill="#334155"/>
    <rect x="9" y="12" width="6" height="6" fill="#475569"/>
    <rect x="10" y="13" width="2" height="2" fill="#94a3b8"/>
  `,

  pilula_rumble: `
    <rect x="8" y="5" width="8" height="2" fill="#a16207"/>
    <rect x="6" y="7" width="12" height="10" fill="#eab308"/>
    <rect x="8" y="17" width="8" height="2" fill="#a16207"/>
    <rect x="7" y="8" width="9" height="7" fill="#facc15"/>
    <rect x="8" y="9" width="3" height="3" fill="#fef9c3"/>
    <rect x="6" y="12" width="12" height="1" fill="#ca8a04"/>
  `,

  elixir_reanimacao: `
    <rect x="10" y="3" width="4" height="2" fill="#f5c542"/>
    <rect x="9" y="5" width="6" height="2" fill="#047857"/>
    <rect x="7" y="7" width="10" height="3" fill="#10b981"/>
    <rect x="5" y="10" width="14" height="9" fill="#059669"/>
    <rect x="6" y="11" width="12" height="7" fill="#10b981"/>
    <rect x="11" y="11" width="2" height="6" fill="#ffffff"/>
    <rect x="9" y="13" width="6" height="2" fill="#ffffff"/>
    <rect x="7" y="11" width="1" height="4" fill="#a7f3d0"/>
  `,

  pergaminho_tecnica: `
    <rect x="4" y="4" width="16" height="3" fill="#92400e"/>
    <rect x="5" y="5" width="14" height="1" fill="#d97706"/>
    <rect x="6" y="7" width="12" height="10" fill="#fef3c7"/>
    <rect x="7" y="8" width="10" height="8" fill="#fde68a"/>
    <rect x="4" y="17" width="16" height="3" fill="#92400e"/>
    <rect x="5" y="18" width="14" height="1" fill="#d97706"/>
    <rect x="8" y="10" width="8" height="1" fill="#78350f"/>
    <rect x="8" y="12" width="6" height="1" fill="#78350f"/>
    <rect x="14" y="13" width="3" height="3" fill="#dc2626"/>
  `,

  manual_armamento: `
    <rect x="5" y="3" width="13" height="18" fill="#1e0b36"/>
    <rect x="6" y="4" width="12" height="16" fill="#4c1d95"/>
    <rect x="6" y="4" width="2" height="16" fill="#f5c542"/>
    <rect x="9" y="5" width="8" height="2" fill="#7c3aed"/>
    <rect x="10" y="9" width="6" height="5" fill="#dc2626"/>
    <rect x="11" y="10" width="4" height="3" fill="#facc15"/>
    <rect x="9" y="16" width="7" height="2" fill="#f5c542"/>
  `,

  manual_observacao: `
    <rect x="5" y="3" width="13" height="18" fill="#0b1f3a"/>
    <rect x="6" y="4" width="12" height="16" fill="#1e40af"/>
    <rect x="6" y="4" width="2" height="16" fill="#38bdf8"/>
    <rect x="9" y="5" width="8" height="2" fill="#3b82f6"/>
    <rect x="9" y="10" width="8" height="4" fill="#bae6fd"/>
    <rect x="11" y="10" width="4" height="4" fill="#0284c7"/>
    <rect x="12" y="11" width="2" height="2" fill="#fde047"/>
    <rect x="9" y="16" width="7" height="2" fill="#38bdf8"/>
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

export function itemSpriteSvg(itemId, iconKind = 'sword', size = 26) {
  const key = ITEM_PIXELS[itemId] ? itemId : (ICONKIND_FALLBACK[iconKind] || 'wado_ichimonji');
  return svg24(ITEM_PIXELS[key], size);
}

export function mapNodeSpriteSvg(kind, size = 44) {
  if (kind === 'recruit') {
    // Chapeu de Palha do Luffy em pixel art 24x24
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
    // Taverna pirata do East Blue 24x24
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
    // Bau de tesouro pirata com moedas 24x24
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
    // Interrogacao pirata dourada nitida 24x24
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

  // start: Navio Going Merry em pixel art 24x24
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
