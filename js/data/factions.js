// Sistema de Faccoes (Pirata vs Marinheiro), Patentes da Marinha,
// Renome, Recompensa por Captura e Inimigos Piratas Extras (reaproveitando sprites existentes).

export const FACTIONS = {
  pirate: {
    id: 'pirate',
    name: 'Pirata',
    shortName: 'Pirata',
    badgeLabel: 'PROCURADO',
    accent: '#ef4444',
    description: 'Navegue livremente em busca de glória, tesouros e aliados fora-da-lei. Enfrente piratas rivais, a Marinha e o Governo Mundial.'
  },
  marine: {
    id: 'marine',
    name: 'Marinheiro',
    shortName: 'Marinha',
    badgeLabel: 'MARINHA',
    accent: '#3b82f6',
    description: 'Defenda a ordem nos mares! Enfrente apenas piratas e criminosos, receba Berries por cada pirata capturado e suba nas patentes da Marinha até Almirante da Frota.'
  }
};

export const MARINE_RANKS = [
  { id: 'recruta', title: 'Recruta', minRenown: 0, statBonusPct: 0, berryBonusPct: 0, unlockCosmetics: [] },
  { id: 'marinheiro', title: 'Marinheiro', minRenown: 60, statBonusPct: 0.02, berryBonusPct: 0.04, unlockCosmetics: ['top_marine_recruit', 'hat_marine_cap'] },
  { id: 'sargento', title: 'Sargento', minRenown: 160, statBonusPct: 0.04, berryBonusPct: 0.08, unlockCosmetics: ['bottom_marine_trousers'] },
  { id: 'suboficial', title: 'Suboficial', minRenown: 320, statBonusPct: 0.06, berryBonusPct: 0.12, unlockCosmetics: [] },
  { id: 'tenente', title: 'Tenente', minRenown: 550, statBonusPct: 0.08, berryBonusPct: 0.16, unlockCosmetics: ['top_marine_officer'] },
  { id: 'comandante', title: 'Comandante', minRenown: 880, statBonusPct: 0.10, berryBonusPct: 0.20, unlockCosmetics: ['hat_marine_officer_cap'] },
  { id: 'capitao', title: 'Capitão', minRenown: 1320, statBonusPct: 0.13, berryBonusPct: 0.25, unlockCosmetics: ['coat_marine_justice'] },
  { id: 'contra_almirante', title: 'Contra-Almirante', minRenown: 1950, statBonusPct: 0.16, berryBonusPct: 0.30, unlockCosmetics: ['acc_admiral_shades'] },
  { id: 'vice_almirante', title: 'Vice-Almirante', minRenown: 2800, statBonusPct: 0.20, berryBonusPct: 0.36, unlockCosmetics: [] },
  { id: 'almirante', title: 'Almirante', minRenown: 3900, statBonusPct: 0.25, berryBonusPct: 0.42, unlockCosmetics: ['hat_admiral_bicorne'] },
  { id: 'almirante_frota', title: 'Almirante da Frota', minRenown: 5400, statBonusPct: 0.30, berryBonusPct: 0.50, unlockCosmetics: [] }
];

// Todos os inimigos da Marinha, Governo Mundial, CP9/CP0, Impel Down, Serafins e Gorosei
export const MARINE_ENEMY_IDS = new Set([
  'marine_fist', 'marine_sword', 'marine_gun',
  'helmeppo', 'morgan', 'nezumi',
  'navy_knuckle', 'navy_saber', 'navy_halberd', 'navy_pistol', 'navy_cannon', 'navy_medic',
  'tashigi_enemy', 'smoker_enemy',
  'w7_brawler', 'kalifa_enemy', 'kaku_w7', 'blueno',
  'el_naginata', 'el_rifle', 'el_saber', 'el_bazooka', 'cp_medic',
  'fukurou', 'kumadori', 'jabra', 'kaku_cp9', 'rob_lucci',
  'sabaody_rifle', 'pacifista', 'sentomaru', 'kizaru_sabaody',
  'impel_guard', 'impel_gunner', 'impel_medic', 'hannyabal', 'minotaurus', 'magellan',
  'mf_captain', 'mf_cannon', 'vice_admiral_momonga', 'kizaru_mf', 'aokiji_enemy', 'akainu',
  'vergo',
  'egg_cyborg', 'cp0_agent', 'egg_medic', 's_bear', 's_hawk', 'lucci_awakened', 'saturn'
]);

// Oficiais e aliados permitidos na rota da Marinha (sem piratas notórios)
export const MARINE_CREW_IDS = new Set([
  'coby', 'helmeppo_ally', 'fullbody_ally', 'tashigi', 'smoker_ally',
  'garp', 'sengoku', 'aokiji_ally', 'kizaru_ally', 'akainu_ally', 'fujitora', 'sentomaru'
]);

// Civis, médicos, cozinheiros, caçadores e heróis neutros recrutáveis pela Marinha
export const NEUTRAL_CREW_IDS = new Set([
  'kaya', 'kureha', 'zeff', 'patty', 'carne', 'yosaku', 'johnny', 'gaimon',
  'vivi', 'mansherry', 'yamato_ally', 'bepo', 'oden'
]);

// Inimigos piratas extras para substituir chefes da Marinha/WG na rota Marinheiro.
// Todos usam sprites PNG já existentes em assets/sprites/.
function mkPirateEnemy(id, name, shortName, type, islandOrder, tier, basic, special, quote, bounty = 0, extra = {}) {
  const tierScale = tier === 'boss'
    ? { hp: 4.35, atk: 1.92, def: 1.68, spd: 1.26, wil: 1.50, rew: 5.5 }
    : tier === 'elite'
      ? { hp: 1.76, atk: 1.20, def: 1.18, spd: 1.09, wil: 1.14, rew: 2.2 }
      : { hp: 1, atk: 1, def: 1, spd: 1, wil: 1, rew: 1 };
  const s = 1 + (islandOrder - 1) * 0.28;
  const sm = extra.statMult || 1;
  return {
    id,
    name,
    shortName,
    type,
    faction: 'pirate',
    isGeneric: false,
    isBoss: tier === 'boss',
    isElite: tier === 'elite',
    minIsland: islandOrder,
    role: extra.role || (tier === 'boss' ? 'Capitão' : 'Pirata'),
    bounty,
    nativeFruitId: extra.nativeFruitId || null,
    battleScale: extra.battleScale || (tier === 'boss' ? 1.22 : 1.04),
    areaMove: extra.areaMove || null,
    baseStats: {
      hp: Math.round(42 * s * tierScale.hp * sm),
      atk: Math.round(10 * s * tierScale.atk * sm),
      def: Math.round(7 * s * tierScale.def * sm),
      spd: Math.round((9 + islandOrder * 0.7) * tierScale.spd),
      wil: Math.round((9 + islandOrder * 0.8) * tierScale.wil)
    },
    growth: { hp: 6.2, atk: 2.2, def: 1.6, spd: 1.2, wil: 1.6 },
    basicMove: { name: basic[0], dmgKind: basic[1], power: basic[2] || 1.0 },
    specialMove: {
      name: special[0],
      dmgKind: special[1],
      power: special[2] || 1.6,
      target: special[3] || 'single',
      statusEffect: special[4] || null,
      statusChance: special[5] || (special[4] ? 0.35 : 0)
    },
    rewardXp: Math.round((20 + islandOrder * 9) * tierScale.rew),
    rewardBerries: Math.round((24 + islandOrder * 11) * tierScale.rew),
    quote
  };
}

export const EXTRA_PIRATE_ENEMIES = {
  alvida_pirate_boss: mkPirateEnemy(
    'alvida_pirate_boss', 'Lady Alvida, Clava de Ferro', 'Alvida', 'STR', 1, 'boss',
    ['Clava de Ferro', 'impact', 1.06],
    ['Subesube Impacto', 'impact', 1.56, 'all', 'stun', 0.25],
    'Quem é a pirata mais bela e temida de todos os mares?', 5000000,
    { nativeFruitId: 'sube_sube', battleScale: 1.18, statMult: 0.92 }
  ),
  kid_enemy: mkPirateEnemy(
    'kid_enemy', 'Eustass "Captain" Kid', 'Kid', 'STR', 16, 'boss',
    ['Punk Pistols', 'impact', 1.20],
    ['Punk Rotten: Damned', 'explosive', 2.04, 'all', 'stun', 0.45],
    'A Marinha vai virar sucata no meu caminho para o Novo Mundo!', 315000000,
    { battleScale: 1.26, areaMove: { name: 'Repel Magnético', dmgKind: 'impact', power: 0.88, target: 'all', statusEffect: 'stun', statusChance: 0.35 } }
  ),
  law_enemy: mkPirateEnemy(
    'law_enemy', 'Trafalgar Law, Cirurgião da Morte', 'Law', 'INT', 16, 'elite',
    ['ROOM: Takt', 'slash', 1.18],
    ['Gamma Knife', 'electric', 1.88, 'single', 'bleed', 0.50],
    'Não subestimem a pior geração.', 200000000
  ),
  killer_enemy: mkPirateEnemy(
    'killer_enemy', 'Killer, o Soldado do Massacre', 'Killer', 'QCK', 16, 'elite',
    ['Punisher Blades', 'slash', 1.16],
    ['Sonic Scythe', 'slash', 1.80, 'all', 'bleed', 0.40],
    'Fafafa! Nenhuma patrulha escapa das minhas lâminas!', 162000000
  ),
  doc_q_enemy: mkPirateEnemy(
    'doc_q_enemy', 'Doc Q, o Deus da Morte', 'Doc Q', 'INT', 18, 'elite',
    ['Foice Tóxica', 'dark', 1.14],
    ['Maçã Explosiva', 'explosive', 1.76, 'all', 'burn', 0.35],
    'Cof cof... a sorte está contra a Marinha hoje.', 72000000,
    { role: 'Médico' }
  ),
  marco_enemy: mkPirateEnemy(
    'marco_enemy', 'Marco, a Fênix (1ª Divisão)', 'Marco', 'PSY', 19, 'elite',
    ['Chute da Fênix', 'fire', 1.18],
    ['Chamas Azuis da Ressurreição', 'fire', 1.86, 'all', 'burn', 0.40],
    'Você não pode derrubar o Rei tão fácil, yoi!', 1374000000
  ),
  jozu_enemy: mkPirateEnemy(
    'jozu_enemy', 'Jozu, Diamante (3ª Divisão)', 'Jozu', 'STR', 19, 'elite',
    ['Investida de Diamante', 'impact', 1.20],
    ['Brilliant Punk', 'impact', 1.90, 'single', 'stun', 0.45],
    'Protejam o Pai! Ninguém toca no Barba Branca!', 950000000
  ),
  ace_enemy: mkPirateEnemy(
    'ace_enemy', 'Portgas D. Ace, Punhos de Fogo', 'Ace', 'STR', 19, 'elite',
    ['Hiken (Punho de Fogo)', 'fire', 1.20],
    ['Dai Enkai: Entei', 'fire', 2.04, 'all', 'burn', 0.55],
    'Eu vou fazer do Barba Branca o Rei dos Piratas!', 550000000,
    { nativeFruitId: 'mera_mera' }
  ),
  whitebeard_enemy: mkPirateEnemy(
    'whitebeard_enemy', 'Edward Newgate, Barba Branca', 'Barba Branca', 'STR', 19, 'boss',
    ['Bisento Murakumogiri', 'slash', 1.28],
    ['Gura Gura: Terremoto do Oceano', 'impact', 2.24, 'all', 'stun', 0.55],
    'Gurararara! Venham, pirralhos da Marinha!', 5046000000,
    { battleScale: 1.40, areaMove: { name: 'Fenda Sísmica', dmgKind: 'impact', power: 0.96, target: 'all', statusEffect: 'stun', statusChance: 0.40 } }
  ),
  blackbeard_enemy: mkPirateEnemy(
    'blackbeard_enemy', 'Marshall D. Teach, Barba Negra', 'Barba Negra', 'INT', 26, 'boss',
    ['Kurouzu (Vórtice Negro)', 'dark', 1.36],
    ['Black Hole & Tremor Abissal', 'dark', 2.38, 'all', 'slow', 0.60],
    'Zehahaha! Os sonhos dos homens nunca morrem!', 3996000000,
    { nativeFruitId: 'yami_yami', battleScale: 1.34, areaMove: { name: 'Liberation Sombria', dmgKind: 'dark', power: 1.08, target: 'all', statusEffect: 'stun', statusChance: 0.40 } }
  )
};

export const EXTRA_PIRATE_SPRITE_ALIASES = {
  alvida_pirate_boss: 'alvida_smooth',
  kid_enemy: 'kid_ally',
  law_enemy: 'law',
  killer_enemy: 'killer',
  doc_q_enemy: 'doc_q',
  marco_enemy: 'marco',
  jozu_enemy: 'jozu',
  ace_enemy: 'ace',
  whitebeard_enemy: 'whitebeard',
  blackbeard_enemy: 'blackbeard'
};

export function isEnemyMarineOrWG(enemyId) {
  return MARINE_ENEMY_IDS.has(String(enemyId || ''));
}

export const MAX_MARINE_SHICHIBUKAI = 2;

export function isPirateCrewId(charId) {
  if (!charId || charId === 'custom_hero') return false;
  return !MARINE_CREW_IDS.has(charId) && !NEUTRAL_CREW_IDS.has(charId);
}

export function countMarineShichibukai(run) {
  if (!run || run.faction !== 'marine') return 0;
  return [...(run.crew || []), ...(run.bench || [])].filter((m) => Boolean(m?.isShichibukai || isPirateCrewId(m?.charId))).length;
}

export function isCrewAllowedForFaction(charId, faction = 'pirate') {
  if (charId === 'custom_hero') return false;
  if (faction === 'marine') {
    return MARINE_CREW_IDS.has(charId) || NEUTRAL_CREW_IDS.has(charId);
  }
  return !MARINE_CREW_IDS.has(charId);
}

export function getMarineRankForRenown(renown = 0) {
  const safe = Math.max(0, Number(renown || 0));
  let cur = MARINE_RANKS[0];
  let idx = 0;
  for (let i = 0; i < MARINE_RANKS.length; i += 1) {
    if (safe >= MARINE_RANKS[i].minRenown) {
      cur = MARINE_RANKS[i];
      idx = i;
    }
  }
  return { ...cur, index: idx };
}

export function getNextMarineRank(renown = 0) {
  const cur = getMarineRankForRenown(renown);
  return MARINE_RANKS[cur.index + 1] || null;
}

export function computeMarineCaptureRewards(enemies = [], effectiveIslandIndex = 0) {
  const idx = Math.max(0, Number(effectiveIslandIndex || 0));
  const captured = [];
  let totalCaptureBerries = 0;
  let totalRenown = 0;

  for (const enemy of enemies || []) {
    if (!enemy) continue;
    const isBoss = Boolean(enemy.isBoss);
    const isElite = Boolean(enemy.isElite);
    const baseBounty = Number(enemy.bounty || 0);
    // Pagamento oficial da Marinha por captura + bônus escalado pela recompensa canônica
    let berries = isBoss
      ? Math.round(140 + idx * 38)
      : isElite
        ? Math.round(62 + idx * 16)
        : Math.round(28 + idx * 8);
    if (baseBounty > 0) {
      berries += Math.min(480, Math.round(Math.log10(baseBounty + 10) * 18));
    }
    const renown = isBoss
      ? Math.round(95 + idx * 12)
      : isElite
        ? Math.round(36 + idx * 5)
        : Math.round(14 + idx * 2);

    totalCaptureBerries += berries;
    totalRenown += renown;
    captured.push({
      charId: enemy.charId || enemy.id,
      name: enemy.shortName || enemy.name || 'Pirata',
      tier: isBoss ? 'boss' : isElite ? 'elite' : 'common',
      bounty: baseBounty,
      berries,
      renown
    });
  }

  return {
    captured,
    totalCaptureBerries,
    totalRenown
  };
}

export function applyMarineRenown(run, deltaRenown) {
  if (!run || run.faction !== 'marine') return null;
  const beforeRank = getMarineRankForRenown(run.marineRenown || 0);
  run.marineRenown = Math.max(0, Math.round((run.marineRenown || 0) + Math.max(0, Number(deltaRenown || 0))));
  const afterRank = getMarineRankForRenown(run.marineRenown);
  run.marineRankId = afterRank.id;

  // Sincroniza bônus de patente nos membros e desbloqueia uniformes/casacos conquistados
  const newlyUnlocked = [];
  if (!run.wardrobe) run.wardrobe = { ownedIds: [] };
  if (!Array.isArray(run.wardrobe.ownedIds)) run.wardrobe.ownedIds = [];

  for (let i = 0; i <= afterRank.index; i += 1) {
    for (const cosId of MARINE_RANKS[i].unlockCosmetics || []) {
      if (!run.wardrobe.ownedIds.includes(cosId)) {
        run.wardrobe.ownedIds.push(cosId);
        if (i > beforeRank.index) newlyUnlocked.push(cosId);
      }
    }
  }

  for (const m of [...(run.crew || []), ...(run.bench || [])]) {
    m.marineRankBonusPct = afterRank.statBonusPct || 0;
  }

  if (afterRank.index > beforeRank.index) {
    return {
      promoted: true,
      fromRank: beforeRank,
      toRank: afterRank,
      newlyUnlocked
    };
  }
  return {
    promoted: false,
    fromRank: beforeRank,
    toRank: afterRank,
    newlyUnlocked
  };
}
