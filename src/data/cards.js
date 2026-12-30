// ============================================================================
// Quanta: Ecos da Forja v2.0 — Índice Unificado (72 Cartas, Presets & Campanha)
// ============================================================================
import { BASE_ELEMENTS, ELEMENT_ORDER, ELEMENTS, EXPANSION_ELEMENTS, WEATHERS } from './elements.js';
import { BASE_CARDS } from './cards_base.js';
import { EXPANSION_CARDS } from './cards_expansion.js';

export { BASE_ELEMENTS, ELEMENT_ORDER, ELEMENTS, EXPANSION_ELEMENTS, WEATHERS };
export { BASE_CARDS, EXPANSION_CARDS };

export const CARDS_LIST = [...BASE_CARDS, ...EXPANSION_CARDS]; // 27 Base + 45 Expansão = 72 Cartas!
export const CARDS_DB = Object.fromEntries(CARDS_LIST.map((c) => [c.id, c]));

export const MYTHOLOGICAL_24 = BASE_CARDS.filter((c) => Array.isArray(c.grid));
export const SYNTHESIS_CARDS = BASE_CARDS.filter((c) => c.type === 'sintese');
export const EXPANSION_LEGENDARIES = EXPANSION_CARDS.filter((c) => c.legendary);
export const DECKBUILDER_POOL = CARDS_LIST.filter((c) => c.type !== 'sintese'); // 69 cartas montáveis

// ===================== DECKS PRONTOS (BASE + ARQUÉTIPOS v2.0) =====================

export function createDefaultDeck() {
  const deck = [];
  for (const card of MYTHOLOGICAL_24) {
    if (card.type === 'pilar') deck.push(card.id, card.id);
    else deck.push(card.id);
  }
  return deck; // 30 cartas base
}

export const DECK_PRESETS = [
  {
    id: 'base_30',
    name: 'Coleção Base Mitológica (30)',
    desc: 'Os 6 Elementos clássicos com as 3 receitas de Síntese.',
    elements: ['fogo', 'agua', 'terra', 'ar', 'luz', 'sombra'],
    cards: createDefaultDeck()
  },
  {
    id: 'vida_morte',
    name: 'Ciclo Espectral — Vida & Morte (35)',
    desc: 'Florescimento, cura massiva, reanimação e Toque da Morte.',
    elements: ['vida', 'morte'],
    cards: [
      'vida_pilar_01','vida_pilar_01','vida_pilar_01',
      'morte_pilar_01','morte_pilar_01','morte_pilar_01',
      'luz_pilar_01','luz_pilar_01','sombra_pilar_01','sombra_pilar_01',
      'vida_criatura_01','vida_criatura_01','vida_criatura_01',
      'vida_lendaria_01','vida_lendaria_01',
      'vida_feitico_01','vida_feitico_01','vida_feitico_01',
      'vida_perm_01','vida_perm_01',
      'morte_criatura_01','morte_criatura_01','morte_criatura_01',
      'morte_lendaria_01','morte_lendaria_01',
      'morte_feitico_01','morte_feitico_01',
      'morte_eco_01','morte_eco_01',
      'luz_unicornio','luz_unicornio',
      'sombra_cerbero','sombra_quimera','sombra_banshee','luz_valquiria'
    ]
  },
  {
    id: 'ira_ganancia',
    name: 'Febre do Ouro — Ira & Ganância (35)',
    desc: 'Pressão brutal com Fúria, roubo de Quanta e Dragão da Ganância.',
    elements: ['ira', 'ganancia'],
    cards: [
      'ira_pilar_01','ira_pilar_01','ira_pilar_01',
      'ganancia_pilar_01','ganancia_pilar_01','ganancia_pilar_01',
      'fogo_pilar_01','fogo_pilar_01','fogo_pilar_01','terra_pilar_01',
      'ira_criatura_01','ira_criatura_01','ira_criatura_01',
      'ira_lendaria_01','ira_lendaria_01',
      'ira_feitico_01','ira_feitico_01','ira_feitico_01',
      'ira_perm_01','ira_perm_01',
      'ganancia_criatura_01','ganancia_criatura_01','ganancia_criatura_01',
      'ganancia_lendaria_01','ganancia_lendaria_01',
      'ganancia_feitico_01','ganancia_feitico_01',
      'ganancia_eco_01','ganancia_eco_01',
      'fogo_salamandra','fogo_fenix_01','fogo_fenix_01',
      'fogo_dragao_01','terra_basilisco','terra_minotauro'
    ]
  },
  {
    id: 'inveja_luxuria',
    name: 'Obsessão — Inveja & Luxúria (35)',
    desc: 'Clone inimigos, roube cartas e vire os campeões rivais contra eles.',
    elements: ['inveja', 'luxuria'],
    cards: [
      'inveja_pilar_01','inveja_pilar_01','inveja_pilar_01',
      'luxuria_pilar_01','luxuria_pilar_01','luxuria_pilar_01',
      'agua_pilar_01','agua_pilar_01','ar_pilar_01','ar_pilar_01',
      'inveja_criatura_01','inveja_criatura_01','inveja_criatura_01',
      'inveja_lendaria_01','inveja_lendaria_01',
      'inveja_feitico_01','inveja_feitico_01','inveja_feitico_01',
      'inveja_eco_01','inveja_eco_01',
      'luxuria_criatura_01','luxuria_criatura_01','luxuria_criatura_01',
      'luxuria_lendaria_01','luxuria_lendaria_01',
      'luxuria_feitico_01','luxuria_feitico_01',
      'luxuria_eco_01','luxuria_eco_01',
      'agua_sereia_01','agua_kraken_01',
      'ar_harpia_01','ar_grifo_01','ar_roc_01','agua_leviata_01'
    ]
  },
  {
    id: 'soberba_preguica',
    name: 'Trono Imóvel — Soberba & Preguiça (35)',
    desc: 'Trave o ritmo do rival com Torpor e vença com campeões Soberanos.',
    elements: ['soberba', 'preguica'],
    cards: [
      'soberba_pilar_01','soberba_pilar_01','soberba_pilar_01',
      'preguica_pilar_01','preguica_pilar_01','preguica_pilar_01',
      'terra_pilar_01','terra_pilar_01','luz_pilar_01','luz_pilar_01',
      'soberba_criatura_01','soberba_criatura_01','soberba_criatura_01',
      'soberba_lendaria_01','soberba_lendaria_01',
      'soberba_feitico_01','soberba_feitico_01',
      'soberba_perm_01','soberba_perm_01',
      'preguica_criatura_01','preguica_criatura_01','preguica_criatura_01',
      'preguica_lendaria_01','preguica_lendaria_01',
      'preguica_feitico_01','preguica_feitico_01','preguica_feitico_01',
      'preguica_perm_01','preguica_perm_01',
      'terra_basilisco','terra_tita_01',
      'luz_unicornio','luz_valquiria','luz_esfinge_01','terra_minotauro'
    ]
  },
  {
    id: 'gula_fogo',
    name: 'Forja Devoradora — Gula & Fogo (35)',
    desc: 'Devorar pilares e criaturas para criar gigantes imbatíveis + Síntese Magma.',
    elements: ['gula', 'fogo', 'terra'],
    cards: [
      'gula_pilar_01','gula_pilar_01','gula_pilar_01',
      'fogo_pilar_01','fogo_pilar_01','fogo_pilar_01',
      'terra_pilar_01','terra_pilar_01','terra_pilar_01','morte_pilar_01',
      'gula_criatura_01','gula_criatura_01','gula_criatura_01',
      'gula_lendaria_01','gula_lendaria_01',
      'gula_feitico_01','gula_feitico_01',
      'gula_perm_01','gula_perm_01',
      'fogo_fenix_01','fogo_fenix_01','fogo_fenix_01',
      'terra_basilisco','terra_basilisco','terra_basilisco',
      'fogo_salamandra','fogo_salamandra','fogo_dragao_01','fogo_dragao_01',
      'terra_minotauro','terra_tita_01',
      'morte_criatura_01','morte_criatura_01','morte_eco_01','morte_lendaria_01'
    ]
  }
];

// ===================== CAMPANHA PvE (6 BASE + 4 CHEFES EXPANSÃO) =====================

export const CAMPAIGN_BOSSES = [
  {
    id: 'boss_fogo',
    chapter: 1,
    name: 'Ignis, o Forjador de Cinzas',
    title: 'Guardião da Cratera',
    element: 'fogo',
    avatarCard: 'fogo_dragao_01',
    difficulty: 1,
    rewardEletros: 120,
    intro: 'Suas defesas virarão brasa antes mesmo do quinto turno.',
    victoryQuote: 'A chama cedeu... mas a forja jamais se apaga.',
    defeatQuote: 'Apenas cinzas restam na arena!',
    deck: DECK_PRESETS.find((p) => p.id === 'gula_fogo').cards
  },
  {
    id: 'boss_agua',
    chapter: 1,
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
      'agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01','agua_pilar_01',
      'ar_pilar_01','ar_pilar_01','ar_pilar_01','ar_pilar_01',
      'agua_sereia_01','agua_sereia_01','agua_sereia_01',
      'agua_kraken_01','agua_kraken_01','agua_kraken_01',
      'agua_leviata_01','agua_leviata_01','agua_leviata_01',
      'ar_harpia_01','ar_harpia_01','ar_harpia_01',
      'ar_grifo_01','ar_grifo_01','ar_grifo_01',
      'ar_roc_01','ar_roc_01','ar_roc_01',
      'preguica_pilar_01','preguica_criatura_01','preguica_feitico_01'
    ]
  },
  {
    id: 'boss_terra',
    chapter: 1,
    name: 'Terron, a Bastilha Viva',
    title: 'Colosso de Granito',
    element: 'terra',
    avatarCard: 'terra_tita_01',
    difficulty: 3,
    rewardEletros: 180,
    intro: 'Bata o quanto quiser. A montanha não recua.',
    victoryQuote: 'Até o granito ancestral pode rachar...',
    defeatQuote: 'Imóvel como a pedra eterna.',
    deck: [
      'terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01','terra_pilar_01',
      'luz_pilar_01','luz_pilar_01','luz_pilar_01','luz_pilar_01',
      'terra_basilisco','terra_basilisco','terra_basilisco',
      'terra_minotauro','terra_minotauro','terra_minotauro',
      'terra_tita_01','terra_tita_01','terra_tita_01',
      'luz_unicornio','luz_unicornio','luz_unicornio',
      'luz_valquiria','luz_valquiria','luz_valquiria',
      'luz_esfinge_01','luz_esfinge_01','luz_esfinge_01',
      'vida_pilar_01','vida_criatura_01','vida_feitico_01'
    ]
  },
  {
    id: 'boss_vida_morte',
    chapter: 2,
    name: 'Gaia & Thanatos — O Ciclo',
    title: 'Expansão: Vida & Morte',
    element: 'vida',
    avatarCard: 'vida_lendaria_01',
    difficulty: 4,
    rewardEletros: 220,
    intro: 'Do florescimento à sepultura, cada morte apenas alimenta o Ciclo Espectral.',
    victoryQuote: 'Você quebrou o ciclo eterno...',
    defeatQuote: 'A vida nutre, a morte colhe.',
    deck: DECK_PRESETS.find((p) => p.id === 'vida_morte').cards
  },
  {
    id: 'boss_ira_ganancia',
    chapter: 2,
    name: 'Mammon & Fúria — Febre do Ouro',
    title: 'Expansão: Ira & Ganância',
    element: 'ira',
    avatarCard: 'ira_lendaria_01',
    difficulty: 5,
    rewardEletros: 260,
    intro: 'Ouro compra poder; fúria esmaga quem tenta guardá-lo!',
    victoryQuote: 'O cofre se abriu e a ira arrefeceu...',
    defeatQuote: 'Seu Quanta e seu HP pertencem à fornalha dourada!',
    deck: DECK_PRESETS.find((p) => p.id === 'ira_ganancia').cards
  },
  {
    id: 'boss_inveja_luxuria',
    chapter: 2,
    name: 'Lilith & Ofídio — Espelho da Obsessão',
    title: 'Expansão: Inveja & Luxúria',
    element: 'luxuria',
    avatarCard: 'luxuria_lendaria_01',
    difficulty: 5,
    rewardEletros: 280,
    intro: 'Suas melhores cartas logo lutarão por mim.',
    victoryQuote: 'O espelho estilhaçou-se diante da sua vontade.',
    defeatQuote: 'Tão fácil seduzir campeões tão orgulhosos...',
    deck: DECK_PRESETS.find((p) => p.id === 'inveja_luxuria').cards
  },
  {
    id: 'boss_soberba_preguica',
    chapter: 2,
    name: 'Aurelius, Arcanjo do Trono Parado',
    title: 'Chefe Final: Soberba & Preguiça',
    element: 'soberba',
    avatarCard: 'soberba_lendaria_01',
    difficulty: 6,
    rewardEletros: 380,
    intro: 'O tempo congela perante o Soberano. Curva-te à Coroa Absoluta.',
    victoryQuote: 'Impossível! Um mortal destronou o Arcanjo da Soberba!',
    defeatQuote: 'A supremacia é inevitável.',
    deck: DECK_PRESETS.find((p) => p.id === 'soberba_preguica').cards
  }
];

// ============================================================================
// Persistência em localStorage
// ============================================================================
const STORAGE_KEYS = {
  activeDeck: 'quanta_active_deck_v2',
  progress: 'quanta_campaign_progress_v1',
  artBaseUrl: 'quanta_art_base_url_v1',
  croppedCache: 'quanta_cropped_art_v1',
  muted: 'quanta_audio_muted_v1',
  convergenceEnabled: 'quanta_convergence_enabled_v1'
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        eletros: parsed.eletros ?? 150,
        defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
        upgrades: parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : {},
        wins: parsed.wins ?? 0,
        losses: parsed.losses ?? 0
      };
    }
  } catch { /* ignore */ }
  return { eletros: 150, defeatedBosses: [], upgrades: {}, wins: 0, losses: 0 };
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
    if (raw) Object.assign(CROPPED_ART_CACHE, JSON.parse(raw));
  } catch { /* ignore */ }
}

export function saveCroppedArtToCache(id, dataUrl) {
  CROPPED_ART_CACHE[id] = dataUrl;
  try {
    localStorage.setItem(STORAGE_KEYS.croppedCache, JSON.stringify(CROPPED_ART_CACHE));
  } catch { /* quota */ }
}

export function clearCroppedArtCache() {
  for (const k of Object.keys(CROPPED_ART_CACHE)) delete CROPPED_ART_CACHE[k];
  try {
    localStorage.removeItem(STORAGE_KEYS.croppedCache);
  } catch { /* ignore */ }
}

export function isAudioMuted() {
  try { return localStorage.getItem(STORAGE_KEYS.muted) === '1'; } catch { return false; }
}

export function setAudioMuted(muted) {
  try { localStorage.setItem(STORAGE_KEYS.muted, muted ? '1' : '0'); } catch { /* ignore */ }
}

export function isConvergenceEnabled() {
  try {
    const v = localStorage.getItem(STORAGE_KEYS.convergenceEnabled);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function setConvergenceEnabled(enabled) {
  try { localStorage.setItem(STORAGE_KEYS.convergenceEnabled, enabled ? '1' : '0'); } catch { /* ignore */ }
}
