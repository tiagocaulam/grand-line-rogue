import { optcPaths } from './assets.js';

function withOptionalPortrait(event) {
  if (!event.optcId) return event;
  return {
    ...event,
    images: optcPaths(event.optcId)
  };
}

const RAW_EVENTS = [
  {
    id: 'bau_recife',
    title: 'Baú Afundado no Recife',
    minIsland: 1,
    optcId: 40,
    text: 'Durante a maré baixa perto de uma ilhota rochosa, vocês avistam um baú enferrujado preso entre corais e um velho guarda vigilante que observa tudo de longe.',
    options: [
      {
        id: 'forcar_bau',
        label: 'Arrombar a corrente do baú na força bruta',
        effects: { berries: 160, damagePct: 0.12, bounty: 50000 },
        resultText: 'A corrente arrebenta em meio a estilhaços de coral. Vocês resgatam 160 Berries, embora alguns cortes leves reduzam parte do fôlego.'
      },
      {
        id: 'navegador_resgate',
        label: 'Calcular as correntes para içar o baú intacto (Requer Navegador)',
        req: {
          type: 'role',
          value: 'Navegador',
          failText: 'Sem um Navegador experiente para ler a maré, o baú escorrega e afunda de volta no abismo.'
        },
        effects: { berries: 220, itemId: 'anel_tesouro' },
        resultText: 'Com a leitura perfeita das correntes marítimas, o baú sobe intacto! Dentro havia 220 Berries e um Anel do Tesouro.'
      },
      {
        id: 'deixar_guarda',
        label: 'Conversar com Gaimon e compartilhar provisões',
        effects: { xpAll: 35, healPct: 0.20 },
        resultText: 'Gaimon agradece pela companhia sincera e divide frutas frescas com a tripulação, renovando o ânimo do grupo.'
      }
    ]
  },
  {
    id: 'tesouro_nami',
    title: 'Tesouro de Nami',
    minIsland: 1,
    optcId: 9,
    text: 'Um navio pirata abandonado deriva em silêncio. Uma ladra habilidosa sugere dividir um cofre trancado cheio de moedas antigas e mapas náuticos.',
    options: [
      {
        id: 'abrir_cofre',
        label: 'Dividir o saque e garantir uma parte do ouro',
        effects: { berries: 180, bounty: 80000 },
        resultText: 'Vocês abrem o cofre antes que a Marinha note a embarcação. O bando ganha 180 Berries e fama nos cartazes de procurado!'
      },
      {
        id: 'investir_equipamento',
        label: 'Comprar os mapas secretos dela (Pagar 100 Berries)',
        req: {
          type: 'berries',
          value: 100,
          failText: 'Sem 100 Berries para negociar, ela guarda os mapas e desaparece na névoa.'
        },
        effects: { berries: -100, itemId: 'log_pose', xpAll: 30 },
        resultText: 'O investimento vale cada moeda: vocês adquirem um Log Pose calibrado e aprendem rotas secretas do East Blue.'
      }
    ]
  },
  {
    id: 'carne_taverna',
    title: 'Carne na Taverna',
    minIsland: 1,
    optcId: 2,
    text: 'O cheiro de carne assada no espeto invade o cais de uma taverna movimentada. Piratas locais encaram a mesa enquanto o taverneiro oferece um banquete.',
    options: [
      {
        id: 'banquete_pago',
        label: 'Pedir o banquete completo do capitão (Pagar 70 Berries)',
        req: {
          type: 'berries',
          value: 70,
          failText: 'O bolso está vazio! O taverneiro fecha a cozinha antes que vocês peguem um osso sequer.'
        },
        effects: { berries: -70, healPct: 0.65, itemId: 'carne_osso' },
        resultText: 'A tripulação devora montanhas de carne suculenta, recupera grande parte do HP e ainda leva uma Carne com Osso de reserva.'
      },
      {
        id: 'comer_de_graca',
        label: 'Comer tudo e sair correndo sem pagar a conta',
        effects: { healPct: 0.45, battleEnemyIds: ['mountain_bandit', 'higuma'] },
        resultText: 'Vocês recuperam o fôlego com a comida, mas os bandidos da taverna bloqueiam a saída exigindo acerto de contas!'
      },
      {
        id: 'ajudar_cozinha',
        label: 'Preparar um prato especial na cozinha (Requer Cozinheiro)',
        req: {
          type: 'role',
          value: 'Cozinheiro',
          failText: 'Ninguém sabe temperar o ensopado direito, e o taverneiro expulsa o bando da cozinha.'
        },
        effects: { healPct: 0.50, xpAll: 40, itemId: 'saque_binks' },
        resultText: 'O aroma irresistível conquista toda a taverna! Além de restaurar o grupo, vocês ganham uma garrafa de Saque de Binks.'
      }
    ]
  },
  {
    id: 'fruta_deriva',
    title: 'Fruta Misteriosa à Deriva',
    minIsland: 1,
    text: 'Presa em uma caixa lacrada da Marinha boiando entre destroços, uma fruta coberta por espirais incomuns brilha sob o sol do meio-dia.',
    options: [
      {
        id: 'recolher_akuma',
        label: 'Abrir a caixa e reivindicar a Akuma no Mi',
        effects: { randomFruit: true, bounty: 120000 },
        resultText: 'É uma autêntica Akuma no Mi! Agora ela está guardada na mochila da tripulação, pronta para ser consumida.'
      },
      {
        id: 'vender_mercado_negro',
        label: 'Deixar a fruta e saquear apenas o cofre da escolta',
        effects: { berries: 240, xpAll: 25 },
        resultText: 'Vocês evitam os boatos de maldição do mar e recolhem 240 Berries do cofre submerso.'
      }
    ]
  },
  {
    id: 'emboscada_nezumi',
    title: 'Emboscada do Capitão Nezumi',
    minIsland: 1,
    optcId: 180,
    text: 'Uma patrulha corrupta da Marinha cerca a doca exigindo suborno para liberar a passagem do navio sem relatar sua presença ao quartel.',
    options: [
      {
        id: 'subornar_patrulha',
        label: 'Pagar a taxa suja para seguir viagem sem luta (Pagar 90 Berries)',
        req: {
          type: 'berries',
          value: 90,
          failText: 'Sem dinheiro suficiente para o suborno, os marinheiros sacam as armas na hora!'
        },
        effects: { berries: -90 },
        resultText: 'Com desprezo, vocês entregam 90 Berries e navegam para longe antes que mais reforços cheguem.'
      },
      {
        id: 'enfrentar_patrulha',
        label: 'Recusar o suborno e derrubar os oficiais corruptos',
        effects: { battleEnemyIds: ['marine_sword', 'marine_gun', 'marine_fist'], bounty: 150000 },
        resultText: 'Os oficiais dão voz de prisão e avançam contra a tripulação! Hora de mostrar a força do bando.'
      },
      {
        id: 'fuga_estrategica',
        label: 'Abrir fogo de cobertura e zarpar às pressas',
        effects: { damagePct: 0.15, xpAll: 30 },
        resultText: 'Alguns tiros atingem o convés durante a manobra, mas o navio escapa ileso para águas abertas.'
      }
    ]
  },
  {
    id: 'treino_espadas',
    title: 'Treino com Espadas no East Blue',
    minIsland: 1,
    optcId: 5,
    text: 'Um antigo dojo abandonado guarda troncos de bambu e alvos de aço perfeitos para testar o corte e o ritmo de combate da tripulação.',
    options: [
      {
        id: 'duelo_espadachim',
        label: 'Realizar treinamento intensivo com lâminas (Requer Espadachim)',
        req: {
          type: 'role',
          value: 'Espadachim',
          failText: 'Sem um Espadachim para guiar a postura, o treino rende apenas cansaço e bolhas nas mãos.'
        },
        effects: { xpAll: 65, itemId: 'bandana_pirata' },
        resultText: 'Os golpes ficam mais rápidos e letais! Todos ganham experiência e encontram uma Bandana Pirata Preta no altar.'
      },
      {
        id: 'treino_geral',
        label: 'Treinar resistência física e reflexos em equipe',
        effects: { xpAll: 45, damagePct: 0.08 },
        resultText: 'Suor e disciplina fortalecem o bando inteiro, apesar do desgaste muscular leve.'
      }
    ]
  },
  {
    id: 'mercador_kairoseki',
    title: 'Mercador de Kairoseki',
    minIsland: 2,
    optcId: 67,
    text: 'Em um beco discreto do porto, um contrabandista exibe grilhões escuros que parecem drenar a energia de qualquer usuário de Akuma no Mi por perto.',
    options: [
      {
        id: 'comprar_kairoseki',
        label: 'Comprar Algemas de Kairoseki (Pagar 300 Berries)',
        req: {
          type: 'berries',
          value: 300,
          failText: 'O mercador fecha a maleta ao perceber que vocês não têm 300 Berries.'
        },
        effects: { berries: -300, itemId: 'algemas_kairoseki' },
        resultText: 'Negócio fechado! As Algemas de Kairoseki agora pertencem ao bando e podem neutralizar inimigos Logia.'
      },
      {
        id: 'negociar_suprimentos',
        label: 'Trocar informações por munição especial (Pagar 80 Berries)',
        req: {
          type: 'berries',
          value: 80,
          failText: 'Sem ao menos 80 Berries, o contrabandista não aceita acordo.'
        },
        effects: { berries: -80, itemId: 'bala_canhao', xpAll: 25 },
        resultText: 'Vocês saem do beco levando uma Bala de Canhão reforçada e boas pistas sobre a próxima ilha.'
      },
      {
        id: 'ignorar_beco',
        label: 'Afastar-se antes que patrulheiros cerquem o local',
        effects: { healPct: 0.15 },
        resultText: 'Decisão prudente. O bando descansa na embarcação longe de problemas com a Marinha.'
      }
    ]
  },
  {
    id: 'cobica_buggy',
    title: 'Cobiça de Buggy',
    minIsland: 2,
    optcId: 39,
    text: 'Batedores do Bando do Buggy cercam um armazém cheio de pólvora vermelha e tesouros roubados dos moradores de Orange Town.',
    options: [
      {
        id: 'atacar_armazem',
        label: 'Invadir o armazém e tomar o estoque de pólvora',
        effects: { battleEnemyIds: ['buggy_cannoneer', 'buggy_thug'], itemId: 'canhao_buggy', bounty: 200000 },
        resultText: 'Os piratas do circo avançam furiosos para defender o depósito, mas o saque promete uma Mini Bala Buggy!'
      },
      {
        id: 'furtar_silencio',
        label: 'Desviar a atenção e saquear os caixotes laterais',
        effects: { berries: 190, itemId: 'tangerinas_nami' },
        resultText: 'Vocês aproveitam a distração dos guardas para levar 190 Berries e uma cesta de Tangerinas frescas.'
      }
    ]
  },
  {
    id: 'mapa_grand_line',
    title: 'Mapa Perdido da Grand Line',
    minIsland: 2,
    optcId: 9,
    text: 'Dentro de uma garrafa selada com cera azul há um pergaminho detalhando correntes marítimas e sinais do temido Calm Belt.',
    options: [
      {
        id: 'decifrar_rota',
        label: 'Decifrar os apontamentos climáticos (Requer Navegador)',
        req: {
          type: 'role',
          value: 'Navegador',
          failText: 'As anotações meteorológicas são complexas demais sem um Navegador a bordo.'
        },
        effects: { itemId: 'clima_tact', xpAll: 60 },
        resultText: 'Ao cruzar os cálculos do pergaminho, a tripulação aperfeiçoa um Clima-Tact e domina a leitura do vento!'
      },
      {
        id: 'estudar_bando',
        label: 'Compartilhar o mapa entre todos para estudar a viagem',
        effects: { xpAll: 50, berries: 110 },
        resultText: 'Todos aprendem lições valiosas sobre a Grand Line e ainda encontram moedas presas no lacre da garrafa.'
      }
    ]
  },
  {
    id: 'saque_binks_fogueira',
    title: 'Saque de Binks ao Redor da Fogueira',
    minIsland: 1,
    optcId: 17,
    text: 'Sob um céu estrelado, velhos marinheiros cantam Saque de Binks ao redor de uma fogueira na praia, convidando a tripulação para brindar.',
    options: [
      {
        id: 'cantar_e_brindar',
        label: 'Entoar o refrão com o bando e brindar pela liberdade',
        effects: { healPct: 0.50, xpAll: 35, itemId: 'saque_binks' },
        resultText: 'A cantoria ecoa pelas ondas! A moral sobe às alturas, as feridas fecham e vocês ganham uma garrafa de Saque de Binks.'
      },
      {
        id: 'ouvir_lendas',
        label: 'Ouvir histórias sobre o All Blue e frutas lendárias',
        effects: { xpAll: 55, bounty: 40000 },
        resultText: 'As histórias antigas inspiram a ambição do bando, rendendo experiência e novas ambições no mar.'
      }
    ]
  },
  {
    id: 'desafio_tiro_alvo',
    title: 'Desafio de Tiro ao Alvo',
    minIsland: 2,
    optcId: 13,
    text: 'Em uma feira portuária, um atirador exibido desafia qualquer pirata a acertar uma garrafa balançando no mastro de um navio distante.',
    options: [
      {
        id: 'tiro_atirador',
        label: 'Aceitar o duelo de pontaria (Requer Atirador)',
        req: {
          type: 'role',
          value: 'Atirador',
          failText: 'Sem um Atirador dedicado, o vento forte desvia o projétil para longe do mastro.'
        },
        effects: { itemId: 'estilingue_kabuto', berries: 150, xpAll: 45 },
        resultText: 'Tiro perfeito no centro da garrafa! A multidão aplaude e vocês levam o Estilingue Kabuto e 150 Berries de prêmio.'
      },
      {
        id: 'apostar_tiro',
        label: 'Arriscar um disparo direto com força bruta (Pagar 50 Berries)',
        req: {
          type: 'berries',
          value: 50,
          failText: 'Sem 50 Berries para cobrir a inscrição, o juiz não libera o alvo.'
        },
        effects: { berries: 70, xpAll: 30 },
        resultText: 'Por pura sorte o tiro estilhaça a base do mastro! O prêmio cobre a aposta e rende boa prática.'
      }
    ]
  },
  {
    id: 'santuario_espadachim',
    title: 'Santuário do Mestre Espadachim',
    minIsland: 3,
    optcId: 5,
    text: 'No alto de uma falésia na Vila Syrup, um antigo monumento de pedra guarda relíquias de guerreiros que buscaram a força espiritual das lâminas.',
    options: [
      {
        id: 'meditar_haki',
        label: 'Meditar diante do monumento e decifrar o pergaminho',
        effects: { itemId: 'manual_armamento', xpAll: 80 },
        resultText: 'Uma aura invisível envolve os punhos e lâminas do grupo: vocês obtêm o consumível Manual de Armamento!'
      },
      {
        id: 'desafiar_guardioes',
        label: 'Enfrentar batedores do Gato Preto escondidos nas ruínas',
        effects: { battleEnemyIds: ['blackcat_saber', 'blackcat_gun'], berries: 210, bounty: 250000 },
        resultText: 'Infiltrados do Capitão Kuro saltam das sombras! Vencê-los renderá recompensa alta e Berries.'
      }
    ]
  }
];

export const EVENTS = RAW_EVENTS.map(withOptionalPortrait);
