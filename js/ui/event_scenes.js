// Dioramas 16-bit em pixel art para todos os 12 eventos (?) de East Blue

function frame(id, skyTop, skyBot, inner) {
  const safeId = String(id || 'ev').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `<svg class="event-scene-svg" viewBox="0 0 180 96" shape-rendering="crispEdges" aria-hidden="true">
    <defs>
      <linearGradient id="diorama_${safeId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="100%" stop-color="${skyBot}"/>
      </linearGradient>
    </defs>
    <rect width="180" height="96" fill="url(#diorama_${safeId})"/>
    ${inner}
  </svg>`;
}

const DIORAMAS = {
  // 1. Bau Afundado no Recife
  bau_recife: frame('bau_recife', '#2563eb', '#7dd3fc', `
    <rect x="16" y="10" width="26" height="6" fill="#ffffff" fill-opacity="0.85"/>
    <rect x="22" y="7" width="14" height="3" fill="#ffffff" fill-opacity="0.85"/>
    <rect x="116" y="14" width="32" height="6" fill="#ffffff" fill-opacity="0.75"/>
    <rect x="124" y="11" width="16" height="3" fill="#ffffff" fill-opacity="0.75"/>
    <polygon points="0,56 26,30 50,56" fill="#15803d"/>
    <polygon points="134,56 158,28 180,56" fill="#166534"/>
    <rect x="0" y="54" width="180" height="16" fill="#0284c7"/>
    <rect x="14" y="58" width="28" height="2" fill="#bae6fd"/>
    <rect x="98" y="61" width="38" height="2" fill="#bae6fd"/>
    <rect x="0" y="68" width="180" height="28" fill="#eab308"/>
    <rect x="0" y="72" width="180" height="24" fill="#ca8a04"/>
    <rect x="64" y="64" width="52" height="12" fill="#0ea5e9"/>
    <rect x="68" y="67" width="44" height="6" fill="#38bdf8"/>
    <rect x="22" y="72" width="6" height="14" fill="#f43f5e"/>
    <rect x="18" y="76" width="5" height="4" fill="#fb7185"/>
    <rect x="146" y="74" width="6" height="12" fill="#a855f7"/>
    <rect x="152" y="78" width="5" height="4" fill="#c084fc"/>
    <rect x="66" y="42" width="48" height="28" fill="#1c0d04"/>
    <rect x="68" y="44" width="44" height="10" fill="#b45309"/>
    <rect x="70" y="44" width="40" height="3" fill="#d97706"/>
    <rect x="68" y="54" width="44" height="3" fill="#facc15"/>
    <rect x="68" y="57" width="44" height="11" fill="#78350f"/>
    <rect x="74" y="44" width="4" height="24" fill="#f5c542"/>
    <rect x="102" y="44" width="4" height="24" fill="#f5c542"/>
    <rect x="86" y="53" width="8" height="8" fill="#fde047"/>
    <rect x="89" y="56" width="2" height="3" fill="#1c0d04"/>
    <rect x="72" y="62" width="5" height="4" fill="#22c55e"/>
    <rect x="132" y="80" width="8" height="4" fill="#f97316"/>
  `),

  // 2. Tesouro de Nami (navio pirata abandonado na nevoa)
  tesouro_nami: frame('tesouro_nami', '#0f172a', '#1e3a5f', `
    <circle cx="146" cy="20" r="10" fill="#fef08a"/>
    <rect x="0" y="56" width="180" height="40" fill="#0c4a6e"/>
    <rect x="24" y="38" width="132" height="34" fill="#451a03"/>
    <rect x="28" y="40" width="124" height="30" fill="#78350f"/>
    <rect x="88" y="10" width="5" height="30" fill="#451a03"/>
    <rect x="64" y="14" width="24" height="18" fill="#e2e8f0" fill-opacity="0.85"/>
    <rect x="24" y="34" width="132" height="4" fill="#92400e"/>
    <rect x="34" y="44" width="44" height="20" fill="#b45309"/>
    <rect x="36" y="46" width="40" height="16" fill="#fef3c7"/>
    <rect x="40" y="50" width="18" height="2" fill="#dc2626"/>
    <rect x="52" y="54" width="14" height="2" fill="#dc2626"/>
    <rect x="62" y="54" width="4" height="4" fill="#b91c1c"/>
    <rect x="96" y="46" width="44" height="24" fill="#1c0d04"/>
    <rect x="98" y="52" width="40" height="16" fill="#78350f"/>
    <rect x="100" y="46" width="36" height="6" fill="#facc15"/>
    <rect x="104" y="44" width="26" height="4" fill="#fde047"/>
    <rect x="114" y="56" width="8" height="6" fill="#f5c542"/>
    <rect x="108" y="42" width="3" height="3" fill="#38bdf8"/>
    <rect x="122" y="43" width="3" height="3" fill="#f43f5e"/>
    <rect x="0" y="72" width="180" height="24" fill="#082f49" fill-opacity="0.7"/>
  `),

  // 3. Carne na Taverna
  carne_taverna: frame('carne_taverna', '#2a1205', '#451a03', `
    <rect x="10" y="10" width="160" height="58" fill="#5c280a"/>
    <rect x="0" y="6" width="180" height="6" fill="#3a1604"/>
    <rect x="32" y="18" width="44" height="30" fill="#1e3a5f"/>
    <rect x="36" y="22" width="36" height="22" fill="#f97316"/>
    <rect x="36" y="34" width="36" height="10" fill="#0284c7"/>
    <rect x="52" y="18" width="4" height="30" fill="#451a03"/>
    <rect x="32" y="31" width="44" height="3" fill="#451a03"/>
    <rect x="122" y="12" width="12" height="16" fill="#78350f"/>
    <rect x="124" y="14" width="8" height="12" fill="#fde047"/>
    <rect x="126" y="16" width="4" height="8" fill="#ffffff"/>
    <rect x="100" y="20" width="10" height="18" fill="#15803d"/>
    <rect x="148" y="18" width="12" height="20" fill="#b45309"/>
    <rect x="0" y="64" width="180" height="32" fill="#78350f"/>
    <rect x="0" y="64" width="180" height="4" fill="#92400e"/>
    <rect x="44" y="54" width="52" height="14" fill="#cbd5e1"/>
    <rect x="48" y="52" width="44" height="10" fill="#9a3412"/>
    <rect x="52" y="46" width="34" height="12" fill="#ea580c"/>
    <rect x="58" y="48" width="10" height="4" fill="#fdba74"/>
    <rect x="42" y="50" width="8" height="4" fill="#f8fafc"/>
    <rect x="86" y="50" width="8" height="4" fill="#f8fafc"/>
    <rect x="118" y="48" width="16" height="18" fill="#92400e"/>
    <rect x="120" y="44" width="12" height="5" fill="#f8fafc"/>
    <rect x="134" y="52" width="4" height="10" fill="#78350f"/>
    <rect x="144" y="52" width="14" height="14" fill="#15803d"/>
    <rect x="147" y="56" width="8" height="6" fill="#fef3c7"/>
  `),

  // 4. Fruta Misteriosa a Deriva
  fruta_deriva: frame('fruta_deriva', '#0284c7', '#38bdf8', `
    <rect x="18" y="10" width="34" height="7" fill="#ffffff" fill-opacity="0.88"/>
    <rect x="126" y="14" width="38" height="6" fill="#ffffff" fill-opacity="0.82"/>
    <rect x="0" y="48" width="180" height="48" fill="#0369a1"/>
    <rect x="0" y="54" width="180" height="42" fill="#075985"/>
    <rect x="10" y="52" width="28" height="3" fill="#bae6fd"/>
    <rect x="136" y="58" width="32" height="3" fill="#bae6fd"/>
    <rect x="48" y="46" width="84" height="30" fill="#451a03"/>
    <rect x="52" y="50" width="76" height="22" fill="#78350f"/>
    <rect x="56" y="54" width="68" height="16" fill="#a16207"/>
    <rect x="52" y="44" width="14" height="6" fill="#b45309"/>
    <rect x="114" y="44" width="14" height="6" fill="#b45309"/>
    <rect x="54" y="64" width="72" height="3" fill="#1d4ed8"/>
    <rect x="74" y="34" width="32" height="28" fill="#581c87"/>
    <rect x="76" y="36" width="28" height="24" fill="#7e22ce"/>
    <rect x="86" y="24" width="8" height="10" fill="#16a34a"/>
    <rect x="92" y="22" width="10" height="5" fill="#4ade80"/>
    <rect x="80" y="42" width="8" height="2" fill="#e9d5ff"/>
    <rect x="80" y="44" width="2" height="6" fill="#e9d5ff"/>
    <rect x="82" y="48" width="6" height="2" fill="#e9d5ff"/>
    <rect x="92" y="46" width="6" height="2" fill="#e9d5ff"/>
    <rect x="96" y="48" width="2" height="6" fill="#e9d5ff"/>
    <rect x="64" y="34" width="3" height="3" fill="#fef08a"/>
    <rect x="114" y="32" width="3" height="3" fill="#fef08a"/>
    <rect x="42" y="72" width="96" height="4" fill="#7dd3fc"/>
  `),

  // 5. Emboscada do Capitao Nezumi
  emboscada_nezumi: frame('emboscada_nezumi', '#7c2d12', '#f97316', `
    <circle cx="90" cy="46" r="14" fill="#fde047"/>
    <rect x="0" y="48" width="180" height="24" fill="#1e3a5f"/>
    <rect x="122" y="26" width="44" height="24" fill="#1e293b"/>
    <rect x="136" y="14" width="4" height="20" fill="#0f172a"/>
    <rect x="140" y="16" width="16" height="10" fill="#f8fafc"/>
    <rect x="144" y="19" width="8" height="4" fill="#2563eb"/>
    <rect x="0" y="64" width="180" height="32" fill="#78350f"/>
    <rect x="0" y="64" width="180" height="4" fill="#92400e"/>
    <rect x="20" y="68" width="8" height="28" fill="#451a03"/>
    <rect x="150" y="68" width="8" height="28" fill="#451a03"/>
    <rect x="28" y="36" width="28" height="28" fill="#92400e"/>
    <rect x="32" y="40" width="20" height="20" fill="#b45309"/>
    <rect x="32" y="14" width="3" height="24" fill="#cbd5e1"/>
    <rect x="35" y="16" width="24" height="14" fill="#f8fafc"/>
    <rect x="40" y="20" width="12" height="5" fill="#1d4ed8"/>
    <rect x="80" y="42" width="4" height="24" fill="#cbd5e1"/>
    <rect x="96" y="42" width="4" height="24" fill="#cbd5e1"/>
    <rect x="78" y="54" width="24" height="4" fill="#78350f"/>
    <rect x="86" y="48" width="8" height="8" fill="#1d4ed8"/>
  `),

  // 6. Treino com Espadas
  treino_espadas: frame('treino_espadas', '#38bdf8', '#bae6fd', `
    <rect x="0" y="0" width="180" height="96" fill="#78350f"/>
    <rect x="14" y="8" width="152" height="62" fill="#e8d6b3"/>
    <rect x="46" y="14" width="88" height="44" fill="#38bdf8"/>
    <rect x="46" y="42" width="88" height="16" fill="#0284c7"/>
    <rect x="46" y="14" width="4" height="44" fill="#451a03"/>
    <rect x="130" y="14" width="4" height="44" fill="#451a03"/>
    <rect x="88" y="14" width="4" height="44" fill="#451a03"/>
    <rect x="0" y="68" width="180" height="28" fill="#b45309"/>
    <rect x="0" y="72" width="180" height="24" fill="#92400e"/>
    <rect x="22" y="34" width="8" height="40" fill="#16a34a"/>
    <rect x="24" y="36" width="3" height="36" fill="#4ade80"/>
    <rect x="34" y="48" width="8" height="26" fill="#15803d"/>
    <rect x="20" y="44" width="14" height="3" fill="#f8fafc"/>
    <rect x="114" y="48" width="44" height="24" fill="#451a03"/>
    <rect x="118" y="46" width="36" height="3" fill="#e2e8f0"/>
    <rect x="118" y="54" width="36" height="3" fill="#cbd5e1"/>
    <rect x="118" y="62" width="36" height="3" fill="#f8fafc"/>
    <rect x="146" y="45" width="4" height="5" fill="#f5c542"/>
    <rect x="146" y="53" width="4" height="5" fill="#f5c542"/>
    <rect x="146" y="61" width="4" height="5" fill="#f5c542"/>
  `),

  // 7. Mercador de Kairoseki
  mercador_kairoseki: frame('mercador_kairoseki', '#090d1a', '#172554', `
    <rect x="14" y="12" width="44" height="72" fill="#1e293b"/>
    <rect x="122" y="16" width="48" height="68" fill="#0f172a"/>
    <rect x="26" y="24" width="12" height="16" fill="#f59e0b"/>
    <rect x="28" y="26" width="8" height="12" fill="#fef08a"/>
    <rect x="0" y="74" width="180" height="22" fill="#1e293b"/>
    <rect x="44" y="54" width="92" height="24" fill="#451a03"/>
    <rect x="46" y="52" width="88" height="8" fill="#581c87"/>
    <rect x="56" y="34" width="68" height="22" fill="#1c0d04"/>
    <rect x="60" y="38" width="60" height="14" fill="#3b0764"/>
    <rect x="68" y="40" width="14" height="12" fill="#0284c7"/>
    <rect x="70" y="42" width="10" height="8" fill="#38bdf8"/>
    <rect x="72" y="44" width="6" height="4" fill="#1e1b4b"/>
    <rect x="98" y="40" width="14" height="12" fill="#0284c7"/>
    <rect x="100" y="42" width="10" height="8" fill="#38bdf8"/>
    <rect x="102" y="44" width="6" height="4" fill="#1e1b4b"/>
    <rect x="82" y="44" width="16" height="4" fill="#e0f2fe"/>
    <rect x="74" y="32" width="3" height="3" fill="#7dd3fc"/>
    <rect x="106" y="30" width="3" height="3" fill="#7dd3fc"/>
  `),

  // 8. Cobica de Buggy (armazem do circo)
  cobica_buggy: frame('cobica_buggy', '#27102a', '#450a0a', `
    <rect x="0" y="0" width="180" height="18" fill="#dc2626"/>
    <rect x="18" y="0" width="18" height="18" fill="#f8fafc"/>
    <rect x="54" y="0" width="18" height="18" fill="#f8fafc"/>
    <rect x="90" y="0" width="18" height="18" fill="#f8fafc"/>
    <rect x="126" y="0" width="18" height="18" fill="#f8fafc"/>
    <rect x="162" y="0" width="18" height="18" fill="#f8fafc"/>
    <rect x="0" y="68" width="180" height="28" fill="#451a03"/>
    <rect x="26" y="38" width="28" height="34" fill="#991b1b"/>
    <rect x="26" y="46" width="28" height="4" fill="#f8fafc"/>
    <rect x="26" y="58" width="28" height="4" fill="#f8fafc"/>
    <rect x="58" y="44" width="28" height="28" fill="#b91c1c"/>
    <rect x="58" y="54" width="28" height="4" fill="#facc15"/>
    <rect x="98" y="44" width="22" height="22" fill="#dc2626"/>
    <rect x="104" y="50" width="8" height="8" fill="#f8fafc"/>
    <rect x="116" y="36" width="4" height="8" fill="#fde047"/>
    <rect x="130" y="46" width="32" height="26" fill="#78350f"/>
    <rect x="134" y="42" width="24" height="6" fill="#facc15"/>
    <rect x="134" y="54" width="24" height="4" fill="#f5c542"/>
  `),

  // 9. Mapa Perdido da Grand Line
  mapa_grand_line: frame('mapa_grand_line', '#0284c7', '#7dd3fc', `
    <rect x="0" y="46" width="180" height="22" fill="#0369a1"/>
    <rect x="16" y="54" width="36" height="2" fill="#bae6fd"/>
    <rect x="124" y="52" width="40" height="2" fill="#bae6fd"/>
    <rect x="0" y="64" width="180" height="32" fill="#facc15"/>
    <rect x="0" y="68" width="180" height="28" fill="#eab308"/>
    <rect x="22" y="48" width="32" height="18" fill="#38bdf8"/>
    <rect x="26" y="52" width="24" height="10" fill="#bae6fd"/>
    <rect x="54" y="52" width="10" height="10" fill="#0284c7"/>
    <rect x="64" y="53" width="6" height="8" fill="#2563eb"/>
    <rect x="74" y="34" width="76" height="48" fill="#78350f"/>
    <rect x="78" y="38" width="68" height="40" fill="#fef3c7"/>
    <rect x="84" y="56" width="14" height="3" fill="#b91c1c"/>
    <rect x="98" y="50" width="14" height="3" fill="#b91c1c"/>
    <rect x="114" y="46" width="12" height="3" fill="#b91c1c"/>
    <rect x="128" y="42" width="10" height="10" fill="#dc2626"/>
    <rect x="131" y="45" width="4" height="4" fill="#fef3c7"/>
    <rect x="148" y="58" width="18" height="18" fill="#d97706"/>
    <rect x="150" y="60" width="14" height="14" fill="#bae6fd"/>
    <rect x="155" y="64" width="4" height="6" fill="#ef4444"/>
  `),

  // 10. Saque de Binks ao Redor da Fogueira
  saque_binks_fogueira: frame('saque_binks_fogueira', '#090d1a', '#1e1b4b', `
    <rect x="18" y="10" width="3" height="3" fill="#fef08a"/>
    <rect x="56" y="18" width="2" height="2" fill="#ffffff"/>
    <rect x="108" y="12" width="3" height="3" fill="#fef08a"/>
    <rect x="152" y="20" width="2" height="2" fill="#ffffff"/>
    <circle cx="144" cy="18" r="8" fill="#fde047"/>
    <rect x="0" y="52" width="180" height="18" fill="#0f172a"/>
    <rect x="0" y="68" width="180" height="28" fill="#92400e"/>
    <rect x="72" y="62" width="36" height="10" fill="#451a03"/>
    <rect x="76" y="42" width="28" height="24" fill="#ea580c"/>
    <rect x="82" y="34" width="16" height="28" fill="#f97316"/>
    <rect x="86" y="42" width="8" height="16" fill="#fde047"/>
    <rect x="88" y="48" width="4" height="8" fill="#ffffff"/>
    <rect x="26" y="50" width="24" height="26" fill="#78350f"/>
    <rect x="26" y="56" width="24" height="3" fill="#94a3b8"/>
    <rect x="26" y="68" width="24" height="3" fill="#94a3b8"/>
    <rect x="56" y="50" width="10" height="24" fill="#15803d"/>
    <rect x="58" y="60" width="6" height="8" fill="#fef3c7"/>
    <rect x="128" y="46" width="16" height="26" fill="#b45309"/>
    <rect x="132" y="36" width="8" height="12" fill="#78350f"/>
    <rect x="135" y="38" width="2" height="28" fill="#facc15"/>
  `),

  // 11. Desafio de Tiro ao Alvo
  desafio_tiro_alvo: frame('desafio_tiro_alvo', '#0284c7', '#7dd3fc', `
    <rect x="0" y="0" width="180" height="14" fill="#dc2626"/>
    <rect x="20" y="0" width="20" height="14" fill="#f8fafc"/>
    <rect x="60" y="0" width="20" height="14" fill="#f8fafc"/>
    <rect x="100" y="0" width="20" height="14" fill="#f8fafc"/>
    <rect x="140" y="0" width="20" height="14" fill="#f8fafc"/>
    <rect x="0" y="54" width="180" height="20" fill="#0369a1"/>
    <rect x="0" y="72" width="180" height="24" fill="#78350f"/>
    <rect x="128" y="32" width="28" height="26" fill="#92400e"/>
    <rect x="140" y="18" width="4" height="26" fill="#451a03"/>
    <rect x="124" y="22" width="16" height="16" fill="#f8fafc"/>
    <rect x="138" y="14" width="8" height="8" fill="#22c55e"/>
    <rect x="34" y="30" width="38" height="38" fill="#f8fafc"/>
    <rect x="40" y="36" width="26" height="26" fill="#dc2626"/>
    <rect x="46" y="42" width="14" height="14" fill="#f8fafc"/>
    <rect x="50" y="46" width="6" height="6" fill="#dc2626"/>
    <rect x="50" y="68" width="6" height="12" fill="#451a03"/>
  `),

  // 12. Santuario do Mestre Espadachim
  santuario_espadachim: frame('santuario_espadachim', '#1e1b4b', '#3b0764', `
    <circle cx="90" cy="40" r="26" fill="#7c3aed" fill-opacity="0.35"/>
    <rect x="0" y="64" width="180" height="16" fill="#0f172a"/>
    <rect x="0" y="72" width="180" height="24" fill="#14532d"/>
    <rect x="36" y="64" width="108" height="12" fill="#166534"/>
    <rect x="66" y="22" width="48" height="50" fill="#64748b"/>
    <rect x="70" y="24" width="40" height="46" fill="#94a3b8"/>
    <rect x="62" y="18" width="56" height="6" fill="#475569"/>
    <rect x="56" y="68" width="68" height="8" fill="#475569"/>
    <rect x="76" y="34" width="28" height="4" fill="#1e293b"/>
    <rect x="88" y="28" width="4" height="26" fill="#1e293b"/>
    <rect x="74" y="54" width="32" height="18" fill="#cbd5e1"/>
    <rect x="70" y="30" width="4" height="4" fill="#facc15"/>
    <rect x="106" y="32" width="4" height="4" fill="#c084fc"/>
    <rect x="84" y="12" width="4" height="4" fill="#facc15"/>
  `)
};

export function eventDioramaSvg(eventId) {
  return DIORAMAS[eventId] || DIORAMAS.bau_recife;
}
