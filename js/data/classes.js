// 6 classes jogaveis do protagonista no Modo Cronica (Aventura Livre)
// Cada classe segue o schema exato de CREW_POOL (moveTree[0..4], boardPassive, basicMove, growth)

export const PROTAGONIST_CLASSES = {
  lutador: {
    id: 'lutador',
    name: 'Lutador',
    role: 'Lutador',
    className: 'Lutador Livre',
    defaultType: 'STR',
    defaultWeaponRow: 0,
    preferredRow: 'front',
    shortSummary: 'Força bruta e combos',
    description: 'Combatente corpo a corpo de alta resistência. Domina socos de impacto e desperta Vontade/Haki rapidamente na linha de frente.',
    baseStats: { hp: 76, atk: 18, def: 13, spd: 13, wil: 14 },
    growth: { hp: 11.2, atk: 3.2, def: 2.2, spd: 1.8, wil: 2.2 },
    boardPassive: '+8% HP máximo e +15% ganho de Vontade/Haki por golpe (com 2+ lutadores).',
    basicMove: { name: 'Punho Direto', dmgKind: 'impact', power: 1.04 },
    tacticalMove: { name: 'Onda de Choque', dmgKind: 'impact', power: 0.90, target: 'front', cooldown: 1, description: 'Golpeia o chão e lança uma onda de impacto em toda a linha de frente inimiga.' },
    moveTree: [
      {
        tier: 0,
        name: 'Quebra-Guarda',
        dmgKind: 'impact',
        power: 1.54,
        target: 'single',
        description: 'Avança com um soco concentrado capaz de rachar escudos e abrir a defesa inimiga.'
      },
      {
        tier: 1,
        name: 'Impacto do Convés',
        dmgKind: 'impact',
        power: 1.78,
        target: 'single',
        statusEffect: 'stun',
        statusChance: 0.28,
        description: 'Golpe descendente devastador que abala o chão e pode atordoar o oponente.'
      },
      {
        tier: 2,
        name: 'Turbilhão de Punhos',
        dmgKind: 'impact',
        power: 1.52,
        target: 'all',
        description: 'Sequência veloz de socos em onda de choque que atinge toda a formação adversária.'
      },
      {
        tier: 3,
        name: 'Meteoro de Ferro',
        dmgKind: 'impact',
        power: 2.26,
        target: 'single',
        statusEffect: 'stun',
        statusChance: 0.42,
        description: 'Impulso total com o punho endurecido para esmagar um alvo prioritário.'
      },
      {
        tier: 4,
        name: 'Punho Soberano dos Mares',
        dmgKind: 'impact',
        power: 2.62,
        target: 'single',
        statusEffect: 'stun',
        statusChance: 0.55,
        description: 'Golpe lendário impregnado de determinação pura, capaz de derrubar um Imperador.'
      }
    ],
    quote: 'Meus punhos vão abrir o meu próprio caminho neste mar!'
  },

  espadachim: {
    id: 'espadachim',
    name: 'Espadachim',
    role: 'Espadachim',
    className: 'Espadachim Errante',
    defaultType: 'DEX',
    defaultWeaponRow: 1,
    preferredRow: 'front',
    shortSummary: 'Crítico alto e sangramento',
    description: 'Mestre da lâmina focado em alto dano crítico e cortes com sangramento. Letal tanto em duelos 1v1 quanto contra bandos inteiros.',
    baseStats: { hp: 66, atk: 19, def: 12, spd: 13, wil: 13 },
    growth: { hp: 9.6, atk: 3.4, def: 2.0, spd: 1.7, wil: 2.0 },
    boardPassive: '+6% Crítico (+15% e +8% ATQ com 2+ espadachins no bando).',
    basicMove: { name: 'Corte Relâmpago', dmgKind: 'slash', power: 1.05 },
    tacticalMove: { name: 'Corte Cruzado', dmgKind: 'slash', power: 0.94, target: 'two', statusEffect: 'bleed', statusChance: 0.30, cooldown: 1, description: 'Dois cortes amplos que acertam o alvo escolhido e um inimigo próximo com sangramento.' },
    moveTree: [
      {
        tier: 0,
        name: 'Corte da Maré',
        dmgKind: 'slash',
        power: 1.56,
        target: 'single',
        description: 'Estocada e corte limpo inspirado no balanço das ondas da Grand Line.'
      },
      {
        tier: 1,
        name: 'Redemoinho de Aço',
        dmgKind: 'slash',
        power: 1.44,
        target: 'all',
        statusEffect: 'bleed',
        statusChance: 0.35,
        description: 'Giro cortante em área que fere todos os inimigos e provoca sangramento.'
      },
      {
        tier: 2,
        name: 'Lâmina de Vento',
        dmgKind: 'slash',
        power: 1.92,
        target: 'single',
        statusEffect: 'bleed',
        statusChance: 0.45,
        description: 'Dispara uma rajada cortante de longo alcance que atravessa armaduras.'
      },
      {
        tier: 3,
        name: 'Dança das Cem Lâminas',
        dmgKind: 'slash',
        power: 2.30,
        target: 'single',
        statusEffect: 'bleed',
        statusChance: 0.50,
        description: 'Três cortes consecutivos invisíveis a olho nu contra um único adversário.'
      },
      {
        tier: 4,
        name: 'Corte Negro: Abismo',
        dmgKind: 'slash',
        power: 2.04,
        target: 'all',
        statusEffect: 'bleed',
        statusChance: 0.58,
        description: 'Técnica suprema capaz de partir cascos de navios e toda a linha inimiga.'
      }
    ],
    quote: 'Nenhuma lâmina vai vacilar até meu nome ecoar por todos os mares.'
  },

  atirador: {
    id: 'atirador',
    name: 'Atirador',
    role: 'Atirador',
    className: 'Atirador de Elite',
    defaultType: 'QCK',
    defaultWeaponRow: 2,
    preferredRow: 'back',
    shortSummary: 'Dano preciso à distância',
    description: 'Especialista de retaguarda com ataques à distância que atingem de longe em segurança, aplicando lentidão, queimadura e alto alcance.',
    baseStats: { hp: 56, atk: 16, def: 10, spd: 15, wil: 14 },
    growth: { hp: 8.1, atk: 2.8, def: 1.6, spd: 2.2, wil: 2.1 },
    boardPassive: 'Ataca da retaguarda com segurança (+10% Crítico e precisão ampliada).',
    basicMove: { name: 'Disparo Preciso', dmgKind: 'pierce', power: 1.02 },
    tacticalMove: { name: 'Rajada Dupla', dmgKind: 'pierce', power: 0.92, target: 'two', ranged: true, statusEffect: 'slow', statusChance: 0.30, cooldown: 1, description: 'Disparo duplo preciso que alcança até a retaguarda e pode causar lentidão.' },
    moveTree: [
      {
        tier: 0,
        name: 'Bala Incendiária',
        dmgKind: 'fire',
        power: 1.50,
        target: 'single',
        statusEffect: 'burn',
        statusChance: 0.35,
        description: 'Munição especial de pólvora negra que incendeia o alvo.'
      },
      {
        tier: 1,
        name: 'Tiro de Choque',
        dmgKind: 'pierce',
        power: 1.76,
        target: 'single',
        statusEffect: 'stun',
        statusChance: 0.30,
        description: 'Disparo calibrado no ponto cego do oponente para interromper sua ação.'
      },
      {
        tier: 2,
        name: 'Chuva de Estilhaços',
        dmgKind: 'pierce',
        power: 1.50,
        target: 'all',
        statusEffect: 'slow',
        statusChance: 0.35,
        description: 'Rajada tática que varre o campo inimigo e atrasa seus movimentos.'
      },
      {
        tier: 3,
        name: 'Salva Explosiva',
        dmgKind: 'explosive',
        power: 1.76,
        target: 'all',
        statusEffect: 'burn',
        statusChance: 0.40,
        description: 'Bombardeio concentrado que detona toda a formação adversária.'
      },
      {
        tier: 4,
        name: 'Tiro do Horizonte',
        dmgKind: 'fire',
        power: 2.02,
        target: 'all',
        statusEffect: 'burn',
        statusChance: 0.55,
        description: 'Disparo lendário a quilômetros de distância que incendeia o campo inteiro.'
      }
    ],
    quote: 'Se está no alcance da minha mira, já caiu.'
  },

  medico: {
    id: 'medico',
    name: 'Médico',
    role: 'Médico',
    className: 'Médico de Bordo',
    defaultType: 'PSY',
    defaultWeaponRow: 3,
    preferredRow: 'back',
    shortSummary: 'Cura aliados e limpa status',
    description: 'Suporte essencial da tripulação. Cura os aliados mais feridos da retaguarda, reduz custos na taverna e mantém o time vivo em chefes difíceis.',
    baseStats: { hp: 62, atk: 14, def: 12, spd: 13, wil: 17 },
    growth: { hp: 8.8, atk: 2.5, def: 2.1, spd: 1.8, wil: 2.8 },
    boardPassive: 'Cura aliados em +15% pós-combate e reduz o preço do Banquete na Taverna.',
    basicMove: { name: 'Agulha Anestésica', dmgKind: 'pierce', power: 0.96 },
    tacticalMove: { name: 'Curativo de Campo', dmgKind: 'heal', power: 0.85, target: 'single_ally', cooldown: 1, description: 'Aplica tratamento rápido em um aliado escolhido (não cura a si mesmo).' },
    moveTree: [
      {
        tier: 0,
        name: 'Primeiros Socorros',
        dmgKind: 'heal',
        power: 1.02,
        target: 'two_allies',
        description: 'Cura rapidamente os 2 aliados com menor percentual de HP.'
      },
      {
        tier: 1,
        name: 'Compressa Restauradora',
        dmgKind: 'heal',
        power: 1.18,
        target: 'two_allies',
        description: 'Tratamento intensivo com ervas raras para recuperar dois companheiros.'
      },
      {
        tier: 2,
        name: 'Tônico de Campanha',
        dmgKind: 'heal',
        power: 1.32,
        target: 'two_allies',
        description: 'Mistura medicinal concentrada capaz de virar batalhas longas.'
      },
      {
        tier: 3,
        name: 'Antídoto Geral',
        dmgKind: 'heal',
        power: 1.18,
        target: 'all_allies',
        description: 'Restaura simultaneamente todos os aliados ativos no campo de batalha.'
      },
      {
        tier: 4,
        name: 'Milagre da Grand Line',
        dmgKind: 'heal',
        power: 1.48,
        target: 'all_allies',
        description: 'Elixir supremo que devolve o fôlego de combate a toda a tripulação.'
      }
    ],
    quote: 'Enquanto eu estiver de pé, nenhum companheiro meu cai de vez!'
  },

  navegador: {
    id: 'navegador',
    name: 'Navegador',
    role: 'Navegador',
    className: 'Cartógrafo Tempestade',
    defaultType: 'INT',
    defaultWeaponRow: 4,
    preferredRow: 'back',
    shortSummary: 'Velocidade, área e +Berries',
    description: 'Estrategista do clima e dos mares. Manipula raios e ventos em área, aumenta Berries ganhos e reforça a defesa do navio.',
    baseStats: { hp: 56, atk: 13, def: 10, spd: 15, wil: 16 },
    growth: { hp: 8.0, atk: 2.3, def: 1.7, spd: 2.1, wil: 2.7 },
    boardPassive: '+20% Berries em batalhas e proteção naval extra contra danos ao casco.',
    basicMove: { name: 'Raio de Bolso', dmgKind: 'electric', power: 0.96 },
    tacticalMove: { name: 'Rajada de Vento', dmgKind: 'electric', power: 0.82, target: 'all', ranged: true, statusEffect: 'slow', statusChance: 0.25, cooldown: 1, description: 'Vento elétrico que atinge todos os inimigos e pode atrasá-los.' },
    moveTree: [
      {
        tier: 0,
        name: 'Fagulha Climática',
        dmgKind: 'electric',
        power: 1.46,
        target: 'all',
        statusEffect: 'stun',
        statusChance: 0.25,
        description: 'Descarga elétrica controlada que atinge todos os oponentes.'
      },
      {
        tier: 1,
        name: 'Rajada de Monção',
        dmgKind: 'electric',
        power: 1.80,
        target: 'single',
        statusEffect: 'slow',
        statusChance: 0.40,
        description: 'Redemoinho de ar úmido que fere e reduz a velocidade do alvo.'
      },
      {
        tier: 2,
        name: 'Frente Fria',
        dmgKind: 'electric',
        power: 1.62,
        target: 'all',
        statusEffect: 'slow',
        statusChance: 0.40,
        description: 'Queda brusca de pressão que castiga e atrasa toda a formação rival.'
      },
      {
        tier: 3,
        name: 'Trovão dos Mares',
        dmgKind: 'electric',
        power: 1.82,
        target: 'all',
        statusEffect: 'stun',
        statusChance: 0.42,
        description: 'Nuvem carregada desaba com raios simultâneos sobre o campo.'
      },
      {
        tier: 4,
        name: 'Tempestade do Novo Mundo',
        dmgKind: 'electric',
        power: 2.04,
        target: 'all',
        statusEffect: 'stun',
        statusChance: 0.52,
        description: 'Ciclone elétrico colossal que domina completamente o clima da batalha.'
      }
    ],
    quote: 'Eu leio o céu, o mar e a rota da nossa vitória.'
  },

  cozinheiro: {
    id: 'cozinheiro',
    name: 'Cozinheiro',
    role: 'Cozinheiro',
    className: 'Cozinheiro Marcial',
    defaultType: 'QCK',
    defaultWeaponRow: 5,
    preferredRow: 'front',
    shortSummary: 'Chutes velozes e cura',
    description: 'Veloz e explosivo na linha de frente. Combina chutes de impacto e golpes flamejantes enquanto alimenta e recupera a equipe após cada luta.',
    baseStats: { hp: 70, atk: 18, def: 12, spd: 16, wil: 14 },
    growth: { hp: 9.8, atk: 3.3, def: 2.0, spd: 2.3, wil: 2.1 },
    boardPassive: 'Recupera HP do bando após cada vitória e reduz o preço do Banquete na Taverna.',
    basicMove: { name: 'Chute Giratório', dmgKind: 'impact', power: 1.04 },
    tacticalMove: { name: 'Chute Varredura', dmgKind: 'impact', power: 0.92, target: 'two', statusEffect: 'burn', statusChance: 0.25, cooldown: 1, description: 'Giro flamejante que atinge o alvo escolhido e um inimigo adjacente com chance de queimadura.' },
    moveTree: [
      {
        tier: 0,
        name: 'Corte de Frigideira',
        dmgKind: 'impact',
        power: 1.52,
        target: 'single',
        description: 'Golpe acrobático rápido que desequilibra o oponente.'
      },
      {
        tier: 1,
        name: 'Flambado Duplo',
        dmgKind: 'fire',
        power: 1.78,
        target: 'single',
        statusEffect: 'burn',
        statusChance: 0.35,
        description: 'Combinação de chutes aquecidos por atrito que queima o alvo.'
      },
      {
        tier: 2,
        name: 'Meteoro de Brasa',
        dmgKind: 'impact',
        power: 2.04,
        target: 'single',
        statusEffect: 'stun',
        statusChance: 0.38,
        description: 'Chute descendente certeiro capaz de atordoar até lutadores pesados.'
      },
      {
        tier: 3,
        name: 'Chute Labareda',
        dmgKind: 'fire',
        power: 2.28,
        target: 'single',
        statusEffect: 'burn',
        statusChance: 0.50,
        description: 'Perna envolta em chamas ardentes para perfurar a guarda adversária.'
      },
      {
        tier: 4,
        name: 'Banquete Infernal',
        dmgKind: 'fire',
        power: 2.00,
        target: 'all',
        statusEffect: 'burn',
        statusChance: 0.55,
        description: 'Tornado flamejante que varre toda a formação inimiga em segundos.'
      }
    ],
    quote: 'Ninguém na minha tripulação luta com fome nem com medo!'
  }
};

export const PROTAGONIST_CLASS_LIST = Object.values(PROTAGONIST_CLASSES);
