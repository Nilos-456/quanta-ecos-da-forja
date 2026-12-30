// ============================================================================
// Quanta: Ecos da Forja v2.0 — Deckbuilder (15 Elementos, 69 Cartas, Presets)
// ============================================================================
import {
  BASE_ELEMENTS,
  CARDS_DB,
  DECK_PRESETS,
  DECKBUILDER_POOL,
  ELEMENTS,
  EXPANSION_ELEMENTS,
  SYNTHESIS_CARDS,
  loadActiveDeck,
  saveActiveDeck
} from '../data/cards.js';
import { sound } from '../engine/audio.js';
import { createCardElement, openCardInspectModal } from './cardRenderer.js';

const MIN_DECK = 30;
const MAX_DECK = 35;
const MAX_COPIES = 3;

export class DeckbuilderView {
  constructor({ onDeckSaved = () => {} } = {}) {
    this.onDeckSaved = onDeckSaved;
    this.filter = 'all';
    this.typeFilter = 'all';
    this.draft = [...loadActiveDeck()];
    this.feedback = '';
  }

  getCount(cardId) {
    return this.draft.filter((id) => id === cardId).length;
  }

  addCard(cardId) {
    if (this.draft.length >= MAX_DECK) {
      this.feedback = `⚠️ Limite máximo de ${MAX_DECK} cartas atingido.`;
      this.render();
      return;
    }
    if (this.getCount(cardId) >= MAX_COPIES) {
      this.feedback = `⚠️ Máximo de ${MAX_COPIES} cópias por carta.`;
      this.render();
      return;
    }
    sound.playClick();
    this.draft.push(cardId);
    this.feedback = '';
    this.render();
  }

  removeCard(cardId) {
    const idx = this.draft.lastIndexOf(cardId);
    if (idx >= 0) {
      sound.playClick();
      this.draft.splice(idx, 1);
      this.feedback = '';
      this.render();
    }
  }

  render() {
    const container = document.getElementById('view-deckbuilder');
    if (!container) return;

    const isValid = this.draft.length >= MIN_DECK && this.draft.length <= MAX_DECK;
    const pool = DECKBUILDER_POOL.filter((c) => {
      if (this.filter !== 'all' && c.element !== this.filter) return false;
      if (this.typeFilter !== 'all' && c.type !== this.typeFilter) return false;
      return true;
    });

    const counts = {};
    for (const id of this.draft) counts[id] = (counts[id] || 0) + 1;
    const uniqueEntries = Object.entries(counts)
      .map(([id, qty]) => ({ card: CARDS_DB[id], qty }))
      .filter((e) => e.card)
      .sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name));

    const stats = {
      pilar: this.draft.filter((id) => CARDS_DB[id]?.type === 'pilar').length,
      criatura: this.draft.filter((id) => CARDS_DB[id]?.type === 'criatura').length,
      feitico: this.draft.filter((id) => CARDS_DB[id]?.type === 'feitico').length,
      perm: this.draft.filter((id) => CARDS_DB[id]?.type === 'permanente').length,
      eco: this.draft.filter((id) => CARDS_DB[id]?.type === 'eco').length
    };

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🃏 Construtor de Deck v2.0</h2>
          <p class="section-desc">Monte decks Mono, Dual ou Multi-Elementais (${MIN_DECK}–${MAX_DECK} cartas, máx. ${MAX_COPIES} cópias) ou carregue um arquétipo pronto.</p>
        </div>
        <button class="btn btn-gold" id="btn-save-deck" ${!isValid ? 'disabled' : ''}>💾 Salvar & Jogar na Arena</button>
      </div>

      <!-- PRESETS DE ARQUÉTIPOS -->
      <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:12px;">
        ${DECK_PRESETS.map((p) => `
          <button class="btn btn-ghost btn-sm" data-preset="${p.id}" title="${p.desc}">
            ${p.elements.slice(0, 2).map((e) => ELEMENTS[e].icon).join('')} ${p.name}
          </button>
        `).join('')}
        <button class="btn btn-danger btn-sm" id="btn-clear-deck">🗑️ Limpar</button>
      </div>

      ${this.feedback ? `<div style="margin-bottom:10px; padding:8px 12px; border-radius:9px; background:rgba(250,204,21,0.14); border:1px solid #facc15; color:#fef08a; font-size:0.84rem;">${this.feedback}</div>` : ''}

      <div class="filter-bar" id="deck-filters">
        <button class="filter-chip ${this.filter === 'all' ? 'active' : ''}" data-filter="all">Todos (15)</button>
        ${BASE_ELEMENTS.map((el) => `<button class="filter-chip ${this.filter === el ? 'active' : ''}" data-filter="${el}">${ELEMENTS[el].icon} ${ELEMENTS[el].name}</button>`).join('')}
        ${EXPANSION_ELEMENTS.map((el) => `<button class="filter-chip ${this.filter === el ? 'active' : ''}" data-filter="${el}">${ELEMENTS[el].icon} ${ELEMENTS[el].name}</button>`).join('')}
      </div>

      <div class="filter-bar" id="deck-type-filters">
        <button class="filter-chip ${this.typeFilter === 'all' ? 'active' : ''}" data-type="all">Todos os Tipos</button>
        <button class="filter-chip ${this.typeFilter === 'pilar' ? 'active' : ''}" data-type="pilar">🏛️ Pilares</button>
        <button class="filter-chip ${this.typeFilter === 'criatura' ? 'active' : ''}" data-type="criatura">⚔️ Criaturas</button>
        <button class="filter-chip ${this.typeFilter === 'feitico' ? 'active' : ''}" data-type="feitico">✨ Feitiços</button>
        <button class="filter-chip ${this.typeFilter === 'permanente' ? 'active' : ''}" data-type="permanente">🏛️✨ Permanentes</button>
        <button class="filter-chip ${this.typeFilter === 'eco' ? 'active' : ''}" data-type="eco">🔮 Ecos</button>
      </div>

      <div class="deckbuilder-grid">
        <div class="cards-grid" id="deck-pool-grid"></div>

        <aside class="panel-card" style="position:sticky; top:76px;">
          <div class="panel-title">
            <span>Seu Deck</span>
            <span style="color:${isValid ? '#4ade80' : '#f87171'};">${this.draft.length} / ${MIN_DECK}–${MAX_DECK}</span>
          </div>

          <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:10px; font-size:0.72rem;">
            <span class="mini-badge">🏛️ ${stats.pilar}</span>
            <span class="mini-badge">⚔️ ${stats.criatura}</span>
            <span class="mini-badge">✨ ${stats.feitico}</span>
            <span class="mini-badge">🏛️✨ ${stats.perm}</span>
            <span class="mini-badge">🔮 ${stats.eco}</span>
          </div>

          <div style="margin-bottom:10px;">
            ${SYNTHESIS_CARDS.map((syn) => {
              const ok = syn.ingredients.every((ing) => this.getCount(ing) > 0);
              return `<div style="font-size:0.73rem; color:${ok ? '#fde68a' : '#6b7280'};">${ok ? '⚜️' : '○'} Síntese ${syn.name}: ${ok ? 'Pronta!' : 'Falta ingr.'}</div>`;
            }).join('')}
          </div>

          <div style="max-height:420px; overflow-y:auto; padding-right:4px;">
            ${uniqueEntries.map(({ card, qty }) => `
              <div class="deck-list-row">
                <span>${ELEMENTS[card.element].icon} <b>${card.name}</b> <span style="color:#9ca3af;">(${card.cost})</span></span>
                <span style="display:flex; align-items:center; gap:5px;">
                  <button class="btn btn-ghost btn-sm" data-dec="${card.id}" style="padding:2px 7px;">−</button>
                  <b>${qty}x</b>
                  <button class="btn btn-ghost btn-sm" data-inc="${card.id}" style="padding:2px 7px;">+</button>
                </span>
              </div>
            `).join('')}
          </div>
        </aside>
      </div>
    `;

    const grid = container.querySelector('#deck-pool-grid');
    for (const card of pool) {
      const qty = this.getCount(card.id);
      const item = document.createElement('div');
      item.className = 'gallery-item';

      const cardEl = createCardElement(card, {
        width: 142,
        onInspect: (c) => openCardInspectModal(c),
        onClick: () => this.addCard(card.id)
      });

      const controls = document.createElement('div');
      controls.style.cssText = 'display:flex; align-items:center; justify-content:space-between; width:100%; gap:6px;';
      controls.innerHTML = `
        <button class="btn btn-ghost btn-sm" data-remove="${card.id}" ${qty === 0 ? 'disabled' : ''}>−</button>
        <span style="font-size:0.82rem; font-weight:700; color:${qty > 0 ? '#fde68a' : '#9ca3af'};">${qty} / ${MAX_COPIES}</span>
        <button class="btn btn-gold btn-sm" data-add="${card.id}" ${qty >= MAX_COPIES || this.draft.length >= MAX_DECK ? 'disabled' : ''}>+</button>
      `;

      controls.querySelector('[data-remove]').addEventListener('click', () => this.removeCard(card.id));
      controls.querySelector('[data-add]').addEventListener('click', () => this.addCard(card.id));

      item.append(cardEl, controls);
      grid.appendChild(item);
    }

    container.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = DECK_PRESETS.find((p) => p.id === btn.dataset.preset);
        if (!preset) return;
        sound.playClick();
        this.draft = [...preset.cards];
        this.feedback = `Arquétipo "${preset.name}" carregado no rascunho. Clique em Salvar para usar!`;
        this.render();
      });
    });

    container.querySelector('#btn-clear-deck')?.addEventListener('click', () => {
      sound.playClick();
      this.draft = [];
      this.feedback = 'Deck limpo. Adicione entre 30 e 35 cartas.';
      this.render();
    });

    container.querySelectorAll('#deck-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.filter = btn.dataset.filter;
        this.render();
      });
    });

    container.querySelectorAll('#deck-type-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.typeFilter = btn.dataset.type;
        this.render();
      });
    });

    container.querySelectorAll('[data-dec]').forEach((b) =>
      b.addEventListener('click', () => this.removeCard(b.dataset.dec))
    );
    container.querySelectorAll('[data-inc]').forEach((b) =>
      b.addEventListener('click', () => this.addCard(b.dataset.inc))
    );

    container.querySelector('#btn-save-deck')?.addEventListener('click', () => {
      if (!isValid) return;
      saveActiveDeck(this.draft);
      sound.playSynthesis();
      this.feedback = `✅ Deck salvo (${this.draft.length} cartas)!`;
      this.onDeckSaved(this.draft);
      this.render();
    });
  }
}
