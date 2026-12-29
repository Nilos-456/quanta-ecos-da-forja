// ============================================================================
// Quanta: Ecos da Forja — Deckbuilder (30 a 35 cartas, máx. 3 cópias)
// ============================================================================
import {
  CARDS_DB,
  DECKBUILDER_POOL,
  ELEMENT_ORDER,
  ELEMENTS,
  SYNTHESIS_CARDS,
  createDefaultDeck,
  createEchoStarterDeck,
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
      if (this.filter === 'all') return true;
      if (this.filter === 'pilar') return c.type === 'pilar';
      if (this.filter === 'eco') return c.type === 'eco';
      return c.element === this.filter;
    });

    // Agrupar deck atual por carta
    const counts = {};
    for (const id of this.draft) counts[id] = (counts[id] || 0) + 1;
    const uniqueEntries = Object.entries(counts)
      .map(([id, qty]) => ({ card: CARDS_DB[id], qty }))
      .sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name));

    const pillarCount = this.draft.filter((id) => CARDS_DB[id]?.type === 'pilar').length;
    const creatureCount = this.draft.filter((id) => CARDS_DB[id]?.type === 'criatura').length;
    const echoCount = this.draft.filter((id) => CARDS_DB[id]?.type === 'eco').length;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🃏 Construtor de Deck</h2>
          <p class="section-desc">Monte seu deck de ${MIN_DECK} a ${MAX_DECK} cartas (máx. ${MAX_COPIES} cópias). Salvo automaticamente em <code>localStorage</code>.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" id="btn-preset-base">Deck Base (30)</button>
          <button class="btn btn-ghost btn-sm" id="btn-preset-echo">Deck c/ Ecos (32)</button>
          <button class="btn btn-gold" id="btn-save-deck" ${!isValid ? 'disabled' : ''}>💾 Salvar & Usar na Arena</button>
        </div>
      </div>

      ${this.feedback ? `<div style="margin-bottom:10px; padding:8px 12px; border-radius:9px; background:rgba(250,204,21,0.14); border:1px solid #facc15; color:#fef08a; font-size:0.84rem;">${this.feedback}</div>` : ''}

      <div class="filter-bar" id="deck-filters">
        <button class="filter-chip ${this.filter === 'all' ? 'active' : ''}" data-filter="all">Todas</button>
        <button class="filter-chip ${this.filter === 'pilar' ? 'active' : ''}" data-filter="pilar">🏛️ Pilares</button>
        ${ELEMENT_ORDER.map((el) => `
          <button class="filter-chip ${this.filter === el ? 'active' : ''}" data-filter="${el}">
            ${ELEMENTS[el].icon} ${ELEMENTS[el].name}
          </button>
        `).join('')}
        <button class="filter-chip ${this.filter === 'eco' ? 'active' : ''}" data-filter="eco">🔮 Ecos</button>
      </div>

      <div class="deckbuilder-grid">
        <div class="cards-grid" id="deck-pool-grid"></div>

        <aside class="panel-card" style="position:sticky; top:76px;">
          <div class="panel-title">
            <span>Seu Deck</span>
            <span style="color:${isValid ? '#4ade80' : '#f87171'};">${this.draft.length} / ${MIN_DECK}–${MAX_DECK}</span>
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; font-size:0.74rem;">
            <span class="mini-badge">🏛️ Pilares: ${pillarCount}</span>
            <span class="mini-badge">⚔️ Criaturas: ${creatureCount}</span>
            <span class="mini-badge">🔮 Ecos: ${echoCount}</span>
          </div>

          <div style="margin-bottom:10px;">
            ${SYNTHESIS_CARDS.map((syn) => {
              const ok = syn.ingredients.every((ing) => this.getCount(ing) > 0);
              return `<div style="font-size:0.74rem; color:${ok ? '#fde68a' : '#6b7280'};">${ok ? '⚜️' : '○'} Síntese ${syn.name}: ${ok ? 'Disponível no deck!' : 'Falta ingrediente'}</div>`;
            }).join('')}
          </div>

          <div style="max-height:420px; overflow-y:auto; padding-right:4px;" id="deck-current-list">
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

    // Montar pool de cartas
    const grid = container.querySelector('#deck-pool-grid');
    for (const card of pool) {
      const qty = this.getCount(card.id);
      const item = document.createElement('div');
      item.className = 'gallery-item';

      const cardEl = createCardElement(card, {
        width: 144,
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

    // Bind filtros e botões
    container.querySelectorAll('#deck-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.filter = btn.dataset.filter;
        this.render();
      });
    });

    container.querySelectorAll('[data-dec]').forEach((b) =>
      b.addEventListener('click', () => this.removeCard(b.dataset.dec))
    );
    container.querySelectorAll('[data-inc]').forEach((b) =>
      b.addEventListener('click', () => this.addCard(b.dataset.inc))
    );

    container.querySelector('#btn-preset-base')?.addEventListener('click', () => {
      sound.playClick();
      this.draft = createDefaultDeck();
      this.feedback = 'Deck Base Mitológico (30 cartas) carregado no rascunho.';
      this.render();
    });

    container.querySelector('#btn-preset-echo')?.addEventListener('click', () => {
      sound.playClick();
      this.draft = createEchoStarterDeck();
      this.feedback = 'Deck com Ecos (32 cartas) carregado no rascunho.';
      this.render();
    });

    container.querySelector('#btn-save-deck')?.addEventListener('click', () => {
      if (!isValid) return;
      saveActiveDeck(this.draft);
      sound.playSynthesis();
      this.feedback = `✅ Deck salvo (${this.draft.length} cartas) e pronto para duelo!`;
      this.onDeckSaved(this.draft);
      this.render();
    });
  }
}
