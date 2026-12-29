// ============================================================================
// Quanta: Ecos da Forja — Banco de Dados Completo das Cartas, Climas e Chefes
// ============================================================================

export const ELEMENT_ORDER = ['fogo', 'agua', 'terra', 'ar', 'luz', 'sombra'];

export const ELEMENTS = {
  fogo: {
    id: 'fogo',
    name: 'Fogo',
    icon: '🔥',
    color: '#f97316',
    dark: '#7c2d12',
    light: '#fed7aa',
    identity: 'Pressão agressiva e Queimadura (dano contínuo).'
  },
  agua: {
    id: 'agua',
    name: 'Água',
    icon: '💧',
    color: '#38bdf8',
    dark: '#0c4a6e',
    light: '#bae6fd',
    identity: 'Controle, cura, roubo de Quanta e Submergir.'
  },
  terra: {
    id: 'terra',
    name: 'Terra',
    icon: '🪨',
    color: '#65a30d',
    dark: '#365314',
    light: '#d9f99d',
    identity: 'Resistência e Muralha (redução fixa de dano).'
  },
  ar: {
    id: 'ar',
    name: 'Ar',
    icon: '🌪️',
    color: '#7dd3fc',
    dark: '#1e3a5f',
    light: '#e0f2fe',
    identity: 'Tempo, compra, Evasão e retorno à mão (Bounce).'
  },
  luz: {
    id: 'luz',
    name: 'Luz',
    icon: '✨',
    color: '#eab308',
    dark: '#713f12',
    light: '#fef08a',
    identity: 'Cura, purificação de Queimadura e Égide (absorve + reflete).'
  },
  sombra: {
    id: 'sombra',
    name: 'Trevas',
    icon: '🌑',
    color: '#a855f7',
    dark: '#4c1d95',
    light: '#e9d5ff',
    identity: 'Dreno (cura ao atacar/entrar) e roubo de Quanta.'
  },
  hibrido: {
    id: 'hibrido',
    name: 'Síntese',
    icon: '⚜️',
    color: '#f59e0b',
    dark: '#78350f',
    light: '#fde68a',
    identity: 'Fusão lendária forjada diretamente na mão.'
  }
};

export const WEATHERS = {
  vapor: {
    id: 'vapor',
    name: 'Vapor',
    icon: '🌫️',
    combo: ['fogo', 'agua'],
    color: '#94a3b8',
    desc: '-1 ATQ em todas as criaturas e bloqueia qualquer cura.'
  },
  tempestade: {
    id: 'tempestade',
    name: 'Tempestade',
    icon: '⛈️',
    combo: ['agua', 'ar'],
    color: '#38bdf8',
    desc: 'Pilares de Água e Ar geram +1 Quanta extra por turno.'
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse',
    icon: '🌘',
    combo: ['luz', 'sombra'],
    color: '#c084fc',
    desc: 'Ecos e habilidades custam -1 Quanta (mín. 1); Muralha e Égide pausadas.'
  }
};

// 24 Cartas Mitológicas + 3 Sínteses + 6 Ecos (Armadilhas Ocultas)
export const CARDS_LIST = [
  // ===================== LINHA 0 — FOGO & ÁGUA =====================
  {
    id: 'fogo_pilar_01',
    grid: [0, 0],
    name: 'Pilar de Fogo',
    element: 'fogo',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta 🔥 no início de cada turno.',
    effect: 'Gera +1 Quanta de Fogo no início de cada turno.'
  },
  {
    id: 'fogo_fenix_01',
    grid: [0, 1],
    name: 'Fênix de Cinzas',
    element: 'fogo',
    type: 'criatura',
    cost: 3,
    atk: 3,
    hp: 2,
    burnOnEnter: 2,
    activeAbility: {
      name: 'Brasa Viva',
      costElement: 'fogo',
      costAmount: 1,
      type: 'burnDamage',
      damage: 2,
      burn: 1,
      desc: 'Causa 2 de dano direto e aplica Queimadura 1.'
    },
    shortText: 'Entrar: Queimadura 2. Ativa (1🔥): 2 dano + Queimadura 1.',
    effect: 'Ao entrar: Queimadura 2. Ativa (1🔥): 2 dano direto + Queimadura 1.'
  },
  {
    id: 'fogo_dragao_01',
    grid: [0, 2],
    name: 'Dragão de Ignição',
    element: 'fogo',
    type: 'criatura',
    cost: 5,
    atk: 6,
    hp: 5,
    burnOnAttack: 2,
    shortText: 'Ao atacar o oponente, aplica Queimadura 2.',
    effect: 'Ao atacar o oponente, aplica Queimadura 2.'
  },
  {
    id: 'fogo_salamandra',
    grid: [0, 3],
    name: 'Salamandra Ígnea',
    element: 'fogo',
    type: 'criatura',
    cost: 2,
    atk: 2,
    hp: 2,
    directDamageOnEnter: 3,
    shortText: 'Ao entrar: causa 3 de dano direto ao oponente.',
    effect: 'Ao entrar: causa 3 de dano direto ao oponente.'
  },
  {
    id: 'agua_pilar_01',
    grid: [0, 4],
    name: 'Pilar de Água',
    element: 'agua',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta 💧 no início de cada turno.',
    effect: 'Gera +1 Quanta de Água no início de cada turno.'
  },
  {
    id: 'agua_leviata_01',
    grid: [0, 5],
    name: 'Leviatã do Abismo',
    element: 'agua',
    type: 'criatura',
    cost: 5,
    atk: 5,
    hp: 6,
    submergeStrongestOnEnter: true,
    shortText: 'Entrar: Submerge o inimigo mais forte (pula 1 ataque).',
    effect: 'Ao entrar: Submerge a criatura inimiga mais forte (pula 1 ataque).'
  },
  {
    id: 'agua_sereia_01',
    grid: [0, 6],
    name: 'Sereia da Maré',
    element: 'agua',
    type: 'criatura',
    cost: 3,
    atk: 2,
    hp: 4,
    healOnEnter: 5,
    activeAbility: {
      name: 'Canto Abissal',
      costElement: 'agua',
      costAmount: 2,
      type: 'submergeEnemy',
      desc: 'Submerge a criatura inimiga mais forte (pula 1 ataque).'
    },
    shortText: 'Entrar: cura 5 HP. Ativa (2💧): Submerge inimigo.',
    effect: 'Ao entrar: cura 5 HP. Ativa (2💧): Submerge criatura inimiga.'
  },
  {
    id: 'agua_kraken_01',
    grid: [0, 7],
    name: 'Kraken dos Mares',
    element: 'agua',
    type: 'criatura',
    cost: 4,
    atk: 4,
    hp: 5,
    stealQuantaOnEnter: 2,
    drawOnEnter: 1,
    shortText: 'Entrar: rouba 2 Quanta do oponente e compra 1 carta.',
    effect: 'Ao entrar: rouba 2 Quanta do oponente e compra 1 carta.'
  },

  // ===================== LINHA 1 — TERRA & AR =====================
  {
    id: 'terra_pilar_01',
    grid: [1, 0],
    name: 'Pilar de Terra',
    element: 'terra',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta 🪨 no início de cada turno.',
    effect: 'Gera +1 Quanta de Terra no início de cada turno.'
  },
  {
    id: 'terra_minotauro',
    grid: [1, 1],
    name: 'Minotauro de Pedra',
    element: 'terra',
    type: 'criatura',
    cost: 4,
    atk: 5,
    hp: 4,
    muralha: 1,
    shortText: 'Muralha 1: reduz todo dano que você recebe em 1.',
    effect: 'Muralha 1: reduz todo dano que você recebe em 1.'
  },
  {
    id: 'terra_basilisco',
    grid: [1, 2],
    name: 'Basilisco de Cristal',
    element: 'terra',
    type: 'criatura',
    cost: 3,
    atk: 3,
    hp: 3,
    muralha: 1,
    tempMuralhaOnEnter: 3,
    shortText: 'Muralha 1. Entrar: +3 Muralha temporária neste turno.',
    effect: 'Muralha 1. Ao entrar: concede +3 Muralha temporária neste turno.'
  },
  {
    id: 'terra_tita_01',
    grid: [1, 3],
    name: 'Titã de Granito',
    element: 'terra',
    type: 'criatura',
    cost: 6,
    atk: 7,
    hp: 7,
    muralha: 3,
    shortText: 'Muralha 3: absorve 3 de dano de cada ataque inimigo.',
    effect: 'Muralha 3: absorve 3 de dano de cada ataque inimigo.'
  },
  {
    id: 'ar_pilar_01',
    grid: [1, 4],
    name: 'Pilar de Ar',
    element: 'ar',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta 🌪️ no início de cada turno.',
    effect: 'Gera +1 Quanta de Ar no início de cada turno.'
  },
  {
    id: 'ar_grifo_01',
    grid: [1, 5],
    name: 'Grifo de Tempestade',
    element: 'ar',
    type: 'criatura',
    cost: 4,
    atk: 4,
    hp: 4,
    evasao: true,
    gainQuantaOnEnter: { element: 'ar', amount: 1 },
    shortText: 'Evasão. Ao entrar: gera +1 Quanta de Ar.',
    effect: 'Evasão (ignora 1º dano de habilidade/eco). Ao entrar: gera +1 Quanta de Ar.'
  },
  {
    id: 'ar_roc_01',
    grid: [1, 6],
    name: 'Roc dos Céus',
    element: 'ar',
    type: 'criatura',
    cost: 5,
    atk: 5,
    hp: 5,
    bounceStrongestOnEnter: true,
    shortText: 'Entrar: devolve a criatura inimiga mais forte à mão.',
    effect: 'Ao entrar: devolve a criatura inimiga mais forte para a mão.'
  },
  {
    id: 'ar_harpia_01',
    grid: [1, 7],
    name: 'Harpia das Rajadas',
    element: 'ar',
    type: 'criatura',
    cost: 2,
    atk: 2,
    hp: 2,
    evasao: true,
    drawOnEnter: 1,
    shortText: 'Evasão. Ao entrar: compra 1 carta.',
    effect: 'Evasão. Ao entrar: compra 1 carta.'
  },

  // ===================== LINHA 2 — LUZ & TREVAS =====================
  {
    id: 'luz_pilar_01',
    grid: [2, 0],
    name: 'Pilar de Luz',
    element: 'luz',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta ✨ no início de cada turno.',
    effect: 'Gera +1 Quanta de Luz no início de cada turno.'
  },
  {
    id: 'luz_unicornio',
    grid: [2, 1],
    name: 'Unicórnio Sagrado',
    element: 'luz',
    type: 'criatura',
    cost: 3,
    atk: 2,
    hp: 4,
    healOnEnter: 7,
    cleanseBurnOnEnter: true,
    shortText: 'Entrar: restaura 7 HP e remove toda Queimadura.',
    effect: 'Ao entrar: restaura 7 HP e remove toda Queimadura em você.'
  },
  {
    id: 'luz_valquiria',
    grid: [2, 2],
    name: 'Valquíria Celestial',
    element: 'luz',
    type: 'criatura',
    cost: 4,
    atk: 4,
    hp: 4,
    egide: 2,
    shortText: 'Égide 2: absorve 2 de dano e reflete 1 no oponente.',
    effect: 'Égide 2: absorve 2 de dano recebido e reflete 1 no oponente.'
  },
  {
    id: 'luz_esfinge_01',
    grid: [2, 3],
    name: 'Esfinge Solar',
    element: 'luz',
    type: 'criatura',
    cost: 5,
    atk: 5,
    hp: 6,
    egide: 2,
    drawOnEnter: 1,
    gainQuantaOnEnter: { element: 'luz', amount: 1 },
    shortText: 'Égide 2. Entrar: compra 1 carta e gera +1✨.',
    effect: 'Égide 2. Ao entrar: compra 1 carta e gera +1 Quanta de Luz.'
  },
  {
    id: 'sombra_pilar_01',
    grid: [2, 4],
    name: 'Pilar de Trevas',
    element: 'sombra',
    type: 'pilar',
    cost: 0,
    atk: 0,
    hp: 0,
    shortText: 'Gera +1 Quanta 🌑 no início de cada turno.',
    effect: 'Gera +1 Quanta de Trevas no início de cada turno.'
  },
  {
    id: 'sombra_cerbero',
    grid: [2, 5],
    name: 'Cérbero das Sombras',
    element: 'sombra',
    type: 'criatura',
    cost: 4,
    atk: 5,
    hp: 4,
    dreno: 2,
    shortText: 'Dreno 2: ao atacar, restaura 2 HP ao seu herói.',
    effect: 'Dreno 2: sempre que ataca, restaura 2 HP ao seu herói.'
  },
  {
    id: 'sombra_quimera',
    grid: [2, 6],
    name: 'Quimera Sombria',
    element: 'sombra',
    type: 'criatura',
    cost: 3,
    atk: 3,
    hp: 3,
    dreno: 1,
    drainHpOnEnter: 3,
    shortText: 'Dreno 1. Entrar: drena 3 HP do oponente para você.',
    effect: 'Dreno 1. Ao entrar: drena 3 HP do oponente para você.'
  },
  {
    id: 'sombra_banshee',
    grid: [2, 7],
    name: 'Banshee Ancestral',
    element: 'sombra',
    type: 'criatura',
    cost: 2,
    atk: 1,
    hp: 3,
    stealQuantaOnEnter: 1,
    activeAbility: {
      name: 'Lamento Sombrio',
      costElement: 'sombra',
      costAmount: 1,
      type: 'stealQuanta',
      amount: 1,
      desc: 'Rouba 1 Quanta do oponente.'
    },
    shortText: 'Entrar: rouba 1 Quanta. Ativa (1🌑): rouba 1 Quanta.',
    effect: 'Ao entrar: rouba 1 Quanta. Ativa (1🌑): rouba 1 Quanta do oponente.'
  },

  // ===================== SÍNTESES LENDÁRIAS (FUSÃO NA MÃO) =====================
  {
    id: 'fusao_magma_01',
    name: 'Golem de Magma',
    element: 'hibrido',
    subElements: ['fogo', 'terra'],
    type: 'sintese',
    isArtOnly: true,
    cost: 2,
    atk: 8,
    hp: 9,
    muralha: 2,
    burnOnAttack: 2,
    ingredients: ['fogo_fenix_01', 'terra_basilisco'],
    shortText: 'Muralha 2. Ao atacar, aplica Queimadura 2.',
    effect: 'Fusão (Fênix de Cinzas + Basilisco de Cristal + 2 Quanta). Muralha 2 e aplica Queimadura 2 ao atacar.'
  },
  {
    id: 'fusao_tempestade_01',
    name: 'Leviatã Celeste',
    element: 'hibrido',
    subElements: ['agua', 'ar'],
    type: 'sintese',
    isArtOnly: true,
    cost: 2,
    atk: 7,
    hp: 8,
    evasao: true,
    turnQuantaGen: { agua: 1, ar: 1 },
    ingredients: ['agua_sereia_01', 'ar_harpia_01'],
    shortText: 'Evasão. Gera +1💧 e +1🌪️ no início de cada turno.',
    effect: 'Fusão (Sereia da Maré + Harpia das Rajadas + 2 Quanta). Evasão e gera +1💧 e +1🌪️ no início de cada turno.'
  },
  {
    id: 'fusao_eclipse_01',
    name: 'Serafim do Eclipse',
    element: 'hibrido',
    subElements: ['luz', 'sombra'],
    type: 'sintese',
    isArtOnly: true,
    cost: 2,
    atk: 8,
    hp: 8,
    egide: 2,
    dreno: 3,
    triggerWeatherOnEnter: 'eclipse',
    ingredients: ['luz_unicornio', 'sombra_banshee'],
    shortText: 'Égide 2, Dreno 3. Ativa clima Eclipse ao entrar.',
    effect: 'Fusão (Unicórnio Sagrado + Banshee Ancestral + 2 Quanta). Égide 2, Dreno 3 e ativa o clima Eclipse automaticamente.'
  },

  // ===================== ECOS (ARMADILHAS OCULTAS) =====================
  {
    id: 'eco_chama_oculta',
    name: 'Eco: Chama Oculta',
    element: 'fogo',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentSummon',
    shortText: 'Eco: Quando o inimigo invocar, causa 3 de dano à criatura e Queimadura 2.',
    effect: 'Armadilha Oculta: Quando o oponente invocar uma criatura, causa 3 de dano a ela e aplica Queimadura 2 no oponente.'
  },
  {
    id: 'eco_contra_mare',
    name: 'Eco: Contra-Maré',
    element: 'agua',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentDirectAttack',
    shortText: 'Eco: Ao sofrer ataque direto, Submerge o atacante e cura 4 HP.',
    effect: 'Armadilha Oculta: Quando uma criatura inimiga atacar seu herói diretamente, Submerge o atacante e restaura 4 HP.'
  },
  {
    id: 'eco_muro_runico',
    name: 'Eco: Muro Rúnico',
    element: 'terra',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentAttack',
    shortText: 'Eco: Ao sofrer ataque, ganha +4 Muralha temporária neste turno.',
    effect: 'Armadilha Oculta: Quando o oponente declarar um ataque, concede +4 Muralha temporária para bloquear o impacto.'
  },
  {
    id: 'eco_vendaval_espelho',
    name: 'Eco: Vendaval Espelho',
    element: 'ar',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentAbility',
    shortText: 'Eco: Quando o inimigo usar habilidade ou comprar extra, compra 1 carta e +2🌪️.',
    effect: 'Armadilha Oculta: Quando o oponente ativar uma habilidade ou comprar carta extra, você compra 1 carta e gera +2 Quanta de Ar.'
  },
  {
    id: 'eco_escudo_aurora',
    name: 'Eco: Escudo da Aurora',
    element: 'luz',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentDirectDamage',
    shortText: 'Eco: Ao receber dano direto, reduz 4 de dano e reflete 3 no oponente.',
    effect: 'Armadilha Oculta: Quando você receber dano de ataque ou habilidade, absorve até 4 de dano e reflete 3 no oponente.'
  },
  {
    id: 'eco_dreno_abissal',
    name: 'Eco: Dreno Abissal',
    element: 'sombra',
    type: 'eco',
    isProceduralOnly: true,
    cost: 2,
    atk: 0,
    hp: 0,
    echoTrigger: 'onOpponentPillar',
    shortText: 'Eco: Quando o inimigo jogar ou sacrificar Pilar, rouba 2 Quanta e drena 3 HP.',
    effect: 'Armadilha Oculta: Quando o oponente baixar ou sacrificar um Pilar, rouba 2 Quanta e drena 3 HP dele.'
  }
];

export const CARDS_DB = Object.fromEntries(CARDS_LIST.map((c) => [c.id, c]));

export const MYTHOLOGICAL_24 = CARDS_LIST.filter((c) => Array.isArray(c.grid));
export const SYNTHESIS_CARDS = CARDS_LIST.filter((c) => c.type === 'sintese');
export const ECHO_CARDS = CARDS_LIST.filter((c) => c.type === 'eco');
export const DECKBUILDER_POOL = CARDS_LIST.filter((c) => c.type !== 'sintese');

// Deck Base do Blueprint: 30 cartas (2x cada um dos 6 Pilares + 1x cada uma das 18 Criaturas)
export function createDefaultDeck() {
  const deck = [];
  for (const card of MYTHOLOGICAL_24) {
    if (card.type === 'pilar') {
      deck.push(card.id, card.id);
    } else {
      deck.push(card.id);
    }
  }
  return deck;
}

// Deck Tático com Ecos (32 cartas)
export function createEchoStarterDeck() {
  return [
    ...createDefaultDeck(),
    'eco_chama_oculta',
    'eco_escudo_aurora'
  ];
}

// 6 Chefes Elementais para a Campanha PvE
export const CAMPAIGN_BOSSES = [
  {
    id: 'boss_fogo',
    name: 'Ignis, o Forjador de Cinzas',
    title: 'Guardião da Cratera',
    element: 'fogo',
    avatarCard: 'fogo_dragao_01',
    difficulty: 1,
    rewardEletros: 120,
    intro: 'Suas defesas virarão brasa antes mesmo do quinto turno.',
    victoryQuote: 'A chama cedeu... mas a forja jamais se apaga.',
    defeatQuote: 'Apenas cinzas restam na arena!',
    deck: [
      'fogo_pilar_01','fogo_pilar_01','fogo_pilar_01','fogo_pilar_01','fogo_pilar_01','fogo_pilar_01',
      'terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01',
      'fogo_salamandra','fogo_salamandra','fogo_salamandra',
      'fogo_fenix_01','fogo_fenix_01','fogo_fenix_01',
      'fogo_dragao_01','fogo_dragao_01','fogo_dragao_01',
      'terra_basilisco','terra_basilisco','terra_basilisco',
      'terra_minotauro','terra_minotauro',
      'sombra_cerbero','sombra_quimera',
      'eco_chama_oculta','eco_chama_oculta',
      'fogo_pilar_01','terra_tita_01'
    ]
  },
  {
    id: 'boss_agua',
    name: 'Thalassa, Soberana das Marés',
    title: 'Oráculo do Abismo',
    element: 'agua',
    avatarCard: 'agua_leviata_01',
    difficulty: 2,
    rewardEletros: 150,
    intro: 'Cada onda que sobe rouba sua força e afunda seus campeões.',
    victoryQuote: 'A maré recua diante de sua estratégia...',
    defeatQuote: 'O abismo reivindicou mais um duelista.',
    deck: [
      'agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01',
      'ar_pilar_01','ar_pilar_01','ar_pilar_01','ar_pilar_01',
      'agua_sereia_01','agua_sereia_01','agua_sereia_01',
      'agua_kraken_01','agua_kraken_01','agua_kraken_01',
      'agua_leviata_01','agua_leviata_01','agua_leviata_01',
      'ar_harpia_01','ar_harpia_01','ar_harpia_01',
      'ar_grifo_01','ar_grifo_01',
      'ar_roc_01','ar_roc_01',
      'eco_contra_mare','eco_contra_mare',
      'agua_pilar_01','ar_pilar_01'
    ]
  },
  {
    id: 'boss_terra',
    name: 'Terron, o Bastilha Viva',
    title: 'Colosso de Granito',
    element: 'terra',
    avatarCard: 'terra_tita_01',
    difficulty: 3,
    rewardEletros: 180,
    intro: 'Bata o quanto quiser. A montanha não recua.',
    victoryQuote: 'Até o granito ancestral pode rachar...',
    defeatQuote: 'Imóvel como a pedra eterna.',
    deck: [
      'terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01',
      'luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01',
      'terra_basilisco','terra_basilisco','terra_basilisco',
      'terra_minotauro','terra_minotauro','terra_minotauro',
      'terra_tita_01','terra_tita_01','terra_tita_01',
      'luz_unicornio','luz_unicornio','luz_unicornio',
      'luz_valquiria','luz_valquiria',
      'luz_esfinge_01','luz_esfinge_01',
      'eco_muro_runico','eco_muro_runico',
      'fogo_fenix_01','fogo_pilar_01'
    ]
  },
  {
    id: 'boss_ar',
    name: 'Zephyra, Senhora das Rajadas',
    title: 'Lâmina da Tempestade',
    element: 'ar',
    avatarCard: 'ar_roc_01',
    difficulty: 4,
    rewardEletros: 210,
    intro: 'Velocidade, evasão e céus elétricos. Tente me alcançar!',
    victoryQuote: 'Os ventos mudaram em seu favor hoje.',
    defeatQuote: 'Varreu-se sua formação como folhas ao vento!',
    deck: [
      'ar_pilar_01','ar_pilar_01','ar_pilar_01','ar_pilar_01','ar_pilar_01','ar_pilar_01',
      'agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01',
      'ar_harpia_01','ar_harpia_01','ar_harpia_01',
      'ar_grifo_01','ar_grifo_01','ar_grifo_01',
      'ar_roc_01','ar_roc_01','ar_roc_01',
      'agua_sereia_01','agua_sereia_01','agua_sereia_01',
      'agua_kraken_01','agua_kraken_01',
      'agua_leviata_01','agua_leviata_01',
      'eco_vendaval_espelho','eco_vendaval_espelho',
      'luz_esfinge_01','luz_pilar_01'
    ]
  },
  {
    id: 'boss_luz',
    name: 'Solaris, Arcanjo da Aurora',
    title: 'Guardiã da Égide',
    element: 'luz',
    avatarCard: 'luz_valquiria',
    difficulty: 5,
    rewardEletros: 250,
    intro: 'A luz purifica toda sombra e devolve cada golpe.',
    victoryQuote: 'Você superou até a luz da aurora. Digno da Forja!',
    defeatQuote: 'A Égide permanece inquebrável.',
    deck: [
      'luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01',
      'sombra_pilar_01','sombra_pilar_01','sombra_pilar_01','sombra_pilar_01',
      'luz_unicornio','luz_unicornio','luz_unicornio',
      'luz_valquiria','luz_valquiria','luz_valquiria',
      'luz_esfinge_01','luz_esfinge_01','luz_esfinge_01',
      'sombra_banshee','sombra_banshee','sombra_banshee',
      'sombra_quimera','sombra_quimera',
      'sombra_cerbero','sombra_cerbero',
      'eco_escudo_aurora','eco_escudo_aurora',
      'terra_tita_01','terra_pilar_01'
    ]
  },
  {
    id: 'boss_sombra',
    name: 'Umbra, Arquiteto do Eclipse',
    title: 'Senhor dos Ecos Finais',
    element: 'sombra',
    avatarCard: 'sombra_cerbero',
    difficulty: 6,
    rewardEletros: 320,
    intro: 'Quanta, vida, luz... tudo será drenado para o Eclipse eterno.',
    victoryQuote: 'Impossível! O Eclipse se dissipou diante da sua maestria!',
    defeatQuote: 'Seu Quanta agora pertence às sombras.',
    deck: [
      'sombra_pilar_01','sombra_pilar_01','sombra_pilar_01','sombra_pilar_01','sombra_pilar_01','sombra_pilar_01',
      'luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01',
      'sombra_banshee','sombra_banshee','sombra_banshee',
      'sombra_quimera','sombra_quimera','sombra_quimera',
      'sombra_cerbero','sombra_cerbero','sombra_cerbero',
      'luz_unicornio','luz_unicornio','luz_unicornio',
      'fogo_dragao_01','agua_kraken_01',
      'ar_roc_01','luz_esfinge_01',
      'eco_dreno_abissal','eco_dreno_abissal',
      'fogo_pilar_01','agua_pilar_01'
    ]
  }
];

// ============================================================================
// Persistência em localStorage (Decks, Campanha, Upgrades, URL Base de Arte)
// ============================================================================
const STORAGE_KEYS = {
  decks: 'quanta_saved_decks_v1',
  activeDeck: 'quanta_active_deck_v1',
  progress: 'quanta_campaign_progress_v1',
  artBaseUrl: 'quanta_art_base_url_v1',
  croppedCache: 'quanta_cropped_art_v1',
  muted: 'quanta_audio_muted_v1'
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        eletros: parsed.eletros ?? 100,
        defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
        upgrades: parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : {},
        wins: parsed.wins ?? 0,
        losses: parsed.losses ?? 0
      };
    }
  } catch { /* ignore */ }
  return { eletros: 100, defeatedBosses: [], upgrades: {}, wins: 0, losses: 0 };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress));
  } catch { /* ignore */ }
}

export function getCardUpgradeLevel(cardId, progress = loadProgress()) {
  return Math.max(0, Math.min(2, progress.upgrades?.[cardId] || 0));
}

export function getCardStatsWithUpgrade(card, upgradeLevel = 0) {
  if (!card || (card.type !== 'criatura' && card.type !== 'sintese')) {
    return { atk: card?.atk || 0, hp: card?.hp || 0 };
  }
  // Nível 0: base | Nível 1 (+1 HP) | Nível 2 (+1 ATQ, +1 HP)
  return {
    atk: card.atk + (upgradeLevel >= 2 ? 1 : 0),
    hp: card.hp + (upgradeLevel >= 1 ? 1 : 0)
  };
}

export function loadActiveDeck() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.activeDeck);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 24 && parsed.every((id) => CARDS_DB[id])) {
        return parsed;
      }
    }
  } catch { /* ignore */ }
  return createDefaultDeck();
}

export function saveActiveDeck(deckIds) {
  try {
    localStorage.setItem(STORAGE_KEYS.activeDeck, JSON.stringify(deckIds));
  } catch { /* ignore */ }
}

export function loadArtBaseUrl() {
  try {
    return localStorage.getItem(STORAGE_KEYS.artBaseUrl) || '';
  } catch {
    return '';
  }
}

export function saveArtBaseUrl(url) {
  try {
    const clean = (url || '').trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(STORAGE_KEYS.artBaseUrl, clean);
    else localStorage.removeItem(STORAGE_KEYS.artBaseUrl);
  } catch { /* ignore */ }
}

export const CROPPED_ART_CACHE = {};

export function loadCroppedCacheFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.croppedCache);
    if (raw) {
      const obj = JSON.parse(raw);
      Object.assign(CROPPED_ART_CACHE, obj);
    }
  } catch { /* ignore */ }
}

export function saveCroppedArtToCache(id, dataUrl) {
  CROPPED_ART_CACHE[id] = dataUrl;
  try {
    localStorage.setItem(STORAGE_KEYS.croppedCache, JSON.stringify(CROPPED_ART_CACHE));
  } catch {
    // quota exceeded: mantém em memória
  }
}

export function clearCroppedArtCache() {
  for (const k of Object.keys(CROPPED_ART_CACHE)) delete CROPPED_ART_CACHE[k];
  try {
    localStorage.removeItem(STORAGE_KEYS.croppedCache);
  } catch { /* ignore */ }
}

export function isAudioMuted() {
  try {
    return localStorage.getItem(STORAGE_KEYS.muted) === '1';
  } catch {
    return false;
  }
}

export function setAudioMuted(muted) {
  try {
    localStorage.setItem(STORAGE_KEYS.muted, muted ? '1' : '0');
  } catch { /* ignore */ }
}
