// ============================================================================
// Quanta: Ecos da Forja v2.0 — 15 Elementos (6 Base + 9 Expansão) & 8 Climas
// ============================================================================

export const BASE_ELEMENTS = ['fogo', 'agua', 'terra', 'ar', 'luz', 'sombra'];
export const EXPANSION_ELEMENTS = [
  'vida',
  'morte',
  'ira',
  'ganancia',
  'inveja',
  'preguica',
  'gula',
  'luxuria',
  'soberba'
];

export const ELEMENT_ORDER = [...BASE_ELEMENTS, ...EXPANSION_ELEMENTS];

export const ELEMENTS = {
  // ===== 6 ELEMENTOS BASE =====
  fogo: {
    id: 'fogo',
    name: 'Fogo',
    icon: '🔥',
    color: '#f97316',
    dark: '#7c2d12',
    light: '#fed7aa',
    set: 'base',
    archetype: 'Aggro / Burn',
    identity: 'Pressão agressiva e Queimadura (dano contínuo no início do turno inimigo).',
    weakness: 'Recursos secam rápido se o oponente estabilizar.'
  },
  agua: {
    id: 'agua',
    name: 'Água',
    icon: '💧',
    color: '#38bdf8',
    dark: '#0c4a6e',
    light: '#bae6fd',
    set: 'base',
    archetype: 'Control / Tempo',
    identity: 'Controle, cura, roubo de Quanta e Submergir (paralisa 1 ataque).',
    weakness: 'Ataque inicial modesto contra enxames rápidos.'
  },
  terra: {
    id: 'terra',
    name: 'Terra',
    icon: '🪨',
    color: '#65a30d',
    dark: '#365314',
    light: '#d9f99d',
    set: 'base',
    archetype: 'Ramp / Tank',
    identity: 'Resistência e Muralha (redução fixa de todo dano recebido).',
    weakness: 'Lento e vulnerável a Eclipse ou Bounce.'
  },
  ar: {
    id: 'ar',
    name: 'Ar',
    icon: '🌪️',
    color: '#7dd3fc',
    dark: '#1e3a5f',
    light: '#e0f2fe',
    set: 'base',
    archetype: 'Tempo / Evasion',
    identity: 'Compra, Evasão (ignora 1º dano de habilidade/feitiço) e Bounce.',
    weakness: 'Criaturas com HP menor em trocas diretas.'
  },
  luz: {
    id: 'luz',
    name: 'Luz',
    icon: '✨',
    color: '#eab308',
    dark: '#713f12',
    light: '#fef08a',
    set: 'base',
    archetype: 'Defense / Heal',
    identity: 'Cura, purificação de Queimadura e Égide (absorve + reflete 1).',
    weakness: 'Sofre sob Clima Vapor ou Eclipse.'
  },
  sombra: {
    id: 'sombra',
    name: 'Trevas',
    icon: '🌑',
    color: '#a855f7',
    dark: '#4c1d95',
    light: '#e9d5ff',
    set: 'base',
    archetype: 'Drain / Disruption',
    identity: 'Dreno (converte dano em cura) e roubo de Quanta.',
    weakness: 'Dependente de criaturas vivas para sustentar dreno.'
  },

  // ===== 9 ELEMENTOS EXPANSÃO MTG (VIDA, MORTE & 7 PECADOS) =====
  vida: {
    id: 'vida',
    name: 'Vida',
    icon: '🌿',
    color: '#22c55e',
    dark: '#14532d',
    light: '#bbf7d0',
    set: 'expansion',
    archetype: 'Midrange / Lifegain',
    identity: 'Florescimento: excesso de cura fortalece criaturas (+1/+1) e renascimento.',
    weakness: 'Pouco dano direto imediato e remoção lenta.'
  },
  morte: {
    id: 'morte',
    name: 'Morte',
    icon: '💀',
    color: '#64748b',
    dark: '#1e293b',
    light: '#cbd5e1',
    set: 'expansion',
    archetype: 'Graveyard / Sacrifice',
    identity: 'Exumar & Toque da Morte: gera recursos na morte e reanima aliados.',
    weakness: 'Consome o próprio HP; vulnerável a purificação.'
  },
  ira: {
    id: 'ira',
    name: 'Ira',
    icon: '💢',
    color: '#dc2626',
    dark: '#7f1d1d',
    light: '#fecaca',
    set: 'expansion',
    archetype: 'Aggro / Berserk',
    identity: 'Fúria: ganha +ATQ permanente ao sofrer ou causar dor.',
    weakness: 'Defesa frágil; efeitos causam autolesão.'
  },
  ganancia: {
    id: 'ganancia',
    name: 'Ganância',
    icon: '💰',
    color: '#f59e0b',
    dark: '#78350f',
    light: '#fde68a',
    set: 'expansion',
    archetype: 'Ramp / Tax / Combo',
    identity: 'Tributo: rouba Quanta, compra cartas, taxa o rival e ataca duas vezes.',
    weakness: 'Lento no início; vulnerável a rush.'
  },
  inveja: {
    id: 'inveja',
    name: 'Inveja',
    icon: '🐍',
    color: '#10b981',
    dark: '#064e3b',
    light: '#a7f3d0',
    set: 'expansion',
    archetype: 'Clone / Theft',
    identity: 'Espelhar: copia atributos, habilidades ou cartas do rival.',
    weakness: 'Fraco contra decks sem criaturas grandes.'
  },
  preguica: {
    id: 'preguica',
    name: 'Preguiça',
    icon: '🦥',
    color: '#6366f1',
    dark: '#312e81',
    light: '#c7d2fe',
    set: 'expansion',
    archetype: 'Stax / Control',
    identity: 'Torpor: paralisa criaturas inimigas e limita ações por turno.',
    weakness: 'Finalização lenta; sofre contra dano direto.'
  },
  gula: {
    id: 'gula',
    name: 'Gula',
    icon: '🍖',
    color: '#9f1239',
    dark: '#4c0519',
    light: '#fecdd3',
    set: 'expansion',
    archetype: 'Devour / Big Midrange',
    identity: 'Devorar: consome criaturas, pilares ou deck para crescer.',
    weakness: 'Pode esvaziar o próprio campo ou deck.'
  },
  luxuria: {
    id: 'luxuria',
    name: 'Luxúria',
    icon: '🥀',
    color: '#ec4899',
    dark: '#831843',
    light: '#fbcfe8',
    set: 'expansion',
    archetype: 'Charm / Mind Control',
    identity: 'Sedução / Encanto: reduz ATQ ou toma controle temporário de inimigos.',
    weakness: 'HP baixo; depende de alvos inimigos em campo.'
  },
  soberba: {
    id: 'soberba',
    name: 'Soberba',
    icon: '👑',
    color: '#eab308',
    dark: '#713f12',
    light: '#fef08a',
    set: 'expansion',
    archetype: 'Voltron / Boss',
    identity: 'Supremacia / Soberano: bônus massivos liderando em HP ou lutando só.',
    weakness: 'Vulnerável a remoção direta ou Bounce.'
  },

  // Elemento especial de fusão
  hibrido: {
    id: 'hibrido',
    name: 'Síntese',
    icon: '⚜️',
    color: '#f59e0b',
    dark: '#78350f',
    light: '#fde68a',
    set: 'base',
    archetype: 'Fusão Lendária',
    identity: 'Fusão lendária forjada diretamente na mão.',
    weakness: 'Requer 2 ingredientes específicos na mão.'
  }
};

// ===== 8 REACÕES DE CLIMA COMPARTILHADO (3 BASE + 5 EXPANSÃO) =====
export const WEATHERS = {
  vapor: {
    id: 'vapor',
    name: 'Vapor',
    icon: '🌫️',
    combo: ['fogo', 'agua'],
    color: '#94a3b8',
    desc: '-1 ATQ em todas as criaturas e bloqueia curas por 2 turnos.'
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
    desc: 'Feitiços/Ecos custam -1 Quanta (mín. 1); Muralha e Égide pausadas.'
  },
  ciclo_espectral: {
    id: 'ciclo_espectral',
    name: 'Ciclo Espectral',
    icon: '🌿💀',
    combo: ['vida', 'morte'],
    color: '#34d399',
    desc: 'Sempre que uma criatura morre, o controlador compra 1 carta e ganha +2 HP.'
  },
  febre_do_ouro: {
    id: 'febre_do_ouro',
    name: 'Febre do Ouro',
    icon: '💢💰',
    combo: ['ira', 'ganancia'],
    color: '#f59e0b',
    desc: 'Todas as criaturas ganham +2 ATQ, mas custam +1 Quanta extra para invocar.'
  },
  obsessao: {
    id: 'obsessao',
    name: 'Obsessão',
    icon: '🐍🥀',
    combo: ['inveja', 'luxuria'],
    color: '#f472b6',
    desc: 'Habilidades ativáveis custam -1 Quanta (mín. 1) e ataques têm 25% de chance de errar.'
  },
  letargia_devoradora: {
    id: 'letargia_devoradora',
    name: 'Letargia Devoradora',
    icon: '🦥🍖',
    combo: ['preguica', 'gula'],
    color: '#818cf8',
    desc: 'Pilares geram metade do Quanta (arred. p/ cima), mas criaturas ganham +0/+2 ao fim do turno.'
  },
  tirania_imortal: {
    id: 'tirania_imortal',
    name: 'Tirania Imortal',
    icon: '👑💀',
    combo: ['soberba', 'morte'],
    color: '#facc15',
    desc: 'Apenas a criatura mais forte de cada lado pode atacar; ela ganha +3 ATQ e Dreno 2.'
  }
};
