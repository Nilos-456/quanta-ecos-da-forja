// ============================================================================
// Quanta: Ecos da Forja v2.0 — Galeria Completa (72 Cartas) + Slicer 3x8 & 3x3
// ============================================================================
import {
  BASE_ELEMENTS,
  CARDS_LIST,
  CROPPED_ART_CACHE,
  ELEMENTS,
  EXPANSION_CARDS,
  EXPANSION_ELEMENTS,
  MYTHOLOGICAL_24,
  clearCroppedArtCache,
  loadArtBaseUrl,
  saveArtBaseUrl,
  saveCroppedArtToCache
} from '../data/cards.js';
import { sound } from '../engine/audio.js';
import { createCardElement, openCardInspectModal } from './cardRenderer.js';

export class GalleryView {
  constructor() {
    this.elementFilter = 'all';
    this.typeFilter = 'all';
    this.search = '';
    this.slicerMode = '3x8';
    this.slicedStatus = '';
  }

  render() {
    const container = document.getElementById('view-gallery');
    if (!container) return;

    const currentBaseUrl = loadArtBaseUrl();
    const cachedCount = Object.keys(CROPPED_ART_CACHE).length;
    const q = this.search.trim().toLowerCase();

    const filtered = CARDS_LIST.filter((c) => {
      if (this.elementFilter === 'base' && c.set !== 'base') return false;
      if (this.elementFilter === 'expansion' && c.set !== 'expansion') return false;
      if (!['all', 'base', 'expansion'].includes(this.elementFilter) && c.element !== this.elementFilter) return false;

      if (this.typeFilter === 'legendary' && !c.legendary && c.type !== 'sintese') return false;
      if (!['all', 'legendary'].includes(this.typeFilter) && c.type !== this.typeFilter) return false;

      if (q && !c.name.toLowerCase().includes(q) && !c.effect.toLowerCase().includes(q) && !c.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🖼️ Galeria Completa v2.0 — 15 Elementos & 72 Cartas</h2>
          <p class="section-desc">24 Mitológicas Base + 3 Sínteses + 45 Cartas da Expansão (Vida, Morte & 7 Pecados). Clique para ampliar.</p>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <input type="search" id="gallery-search" class="input-field" style="width:220px;" placeholder="🔎 Buscar carta ou efeito..." value="${this.search}" />
          <a href="./recortador_cartas.html" target="_blank" class="btn btn-ghost btn-sm">✂️ Abrir Recortador Pro</a>
        </div>
      </div>

      <div class="filter-bar" id="gallery-set-filters">
        <button class="filter-chip ${this.elementFilter === 'all' ? 'active' : ''}" data-el="all">Todas (${CARDS_LIST.length})</button>
        <button class="filter-chip ${this.elementFilter === 'base' ? 'active' : ''}" data-el="base">Coleção Base (27)</button>
        <button class="filter-chip ${this.elementFilter === 'expansion' ? 'active' : ''}" data-el="expansion">Expansão MTG (45)</button>
        ${BASE_ELEMENTS.map((el) => `<button class="filter-chip ${this.elementFilter === el ? 'active' : ''}" data-el="${el}">${ELEMENTS[el].icon} ${ELEMENTS[el].name}</button>`).join('')}
        ${EXPANSION_ELEMENTS.map((el) => `<button class="filter-chip ${this.elementFilter === el ? 'active' : ''}" data-el="${el}">${ELEMENTS[el].icon} ${ELEMENTS[el].name}</button>`).join('')}
      </div>

      <div class="filter-bar" id="gallery-type-filters">
        <button class="filter-chip ${this.typeFilter === 'all' ? 'active' : ''}" data-type="all">Todos os Tipos</button>
        <button class="filter-chip ${this.typeFilter === 'pilar' ? 'active' : ''}" data-type="pilar">🏛️ Pilares (15)</button>
        <button class="filter-chip ${this.typeFilter === 'criatura' ? 'active' : ''}" data-type="criatura">⚔️ Criaturas (36)</button>
        <button class="filter-chip ${this.typeFilter === 'legendary' ? 'active' : ''}" data-type="legendary">★ Lendárias & Sínteses (12)</button>
        <button class="filter-chip ${this.typeFilter === 'feitico' ? 'active' : ''}" data-type="feitico">✨ Feitiços (9)</button>
        <button class="filter-chip ${this.typeFilter === 'permanente' ? 'active' : ''}" data-type="permanente">🏛️✨ Permanentes (5)</button>
        <button class="filter-chip ${this.typeFilter === 'eco' ? 'active' : ''}" data-type="eco">🔮 Ecos (4)</button>
      </div>

      <div style="margin-bottom:10px; font-size:0.8rem; color:#9ca3af;">Exibindo <b style="color:#fde68a;">${filtered.length}</b> de ${CARDS_LIST.length} cartas</div>

      <div class="cards-grid" id="gallery-cards-grid"></div>

      <!-- FERRAMENTAS DE SLICER 3x8 / 3x3 & URL REMOTA -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:14px; margin-top:24px;">
        <div class="panel-card">
          <div class="panel-title"><span>✂️ Recortador Rápido de Folhas (3×8 e 3×3)</span></div>
          <p style="font-size:0.8rem; color:#9ca3af; margin-bottom:10px; line-height:1.45;">
            Carregue uma folha 3×8 (Base) ou 3×3 (Expansão) para atualizar o cache de artes diretamente no navegador.
          </p>
          <select id="slicer-mode-select" class="input-field" style="margin-bottom:8px;">
            <option value="3x8" ${this.slicerMode === '3x8' ? 'selected' : ''}>Folha Base 3×8 (24 cartas mitológicas)</option>
            <option value="expansao_lendarias_3x3" ${this.slicerMode === 'expansao_lendarias_3x3' ? 'selected' : ''}>Expansão 3×3 — 9 Lendárias</option>
            <option value="expansao_pilares_3x3" ${this.slicerMode === 'expansao_pilares_3x3' ? 'selected' : ''}>Expansão 3×3 — 9 Pilares</option>
            <option value="expansao_taticas_3x3" ${this.slicerMode === 'expansao_taticas_3x3' ? 'selected' : ''}>Expansão 3×3 — 9 Criaturas Táticas</option>
            <option value="expansao_feiticos_3x3" ${this.slicerMode === 'expansao_feiticos_3x3' ? 'selected' : ''}>Expansão 3×3 — 9 Feitiços</option>
            <option value="expansao_rel_ecos_3x3" ${this.slicerMode === 'expansao_rel_ecos_3x3' ? 'selected' : ''}>Expansão 3×3 — 9 Permanentes & Ecos</option>
          </select>
          <input type="file" id="sheet-file-input" accept="image/*" class="input-field" style="margin-bottom:10px;" />
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-gold btn-sm" id="btn-slice-sheet">✂️ Recortar Folha</button>
            <button class="btn btn-ghost btn-sm" id="btn-clear-cache" ${cachedCount === 0 ? 'disabled' : ''}>🗑️ Limpar Cache (${cachedCount})</button>
          </div>
          <div id="slicer-status" style="margin-top:8px; font-size:0.78rem; color:#fde68a;">${this.slicedStatus}</div>
        </div>

        <div class="panel-card">
          <div class="panel-title"><span>🌐 URL Base Remota (jsDelivr / GitHub)</span></div>
          <p style="font-size:0.8rem; color:#9ca3af; margin-bottom:10px; line-height:1.45;">
            Por padrão carrega <code>./assets/cards/{id}.png</code> (72 arquivos locais incluídos). Opcionalmente informe uma URL base remota.
          </p>
          <input type="url" id="art-base-url-input" class="input-field" placeholder="https://cdn.jsdelivr.net/gh/Nilos-456/quanta-ecos-da-forja@main/assets/cards" value="${currentBaseUrl}" style="margin-bottom:10px;" />
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary btn-sm" id="btn-save-base-url">💾 Salvar URL</button>
            <button class="btn btn-ghost btn-sm" id="btn-reset-base-url">Usar Local</button>
          </div>
        </div>
      </div>
    `;

    const grid = container.querySelector('#gallery-cards-grid');
    for (const card of filtered) {
      const item = document.createElement('div');
      item.className = 'gallery-item';

      const cardEl = createCardElement(card, {
        width: 152,
        onInspect: (c) => openCardInspectModal(c),
        onClick: (c) => {
          sound.playClick();
          openCardInspectModal(c);
        }
      });

      const meta = document.createElement('div');
      meta.style.cssText = 'text-align:center; font-size:0.75rem; color:#cbd5e1;';
      meta.innerHTML = `<div style="font-weight:700; color:#fde68a;">${ELEMENTS[card.element]?.icon || ''} ${card.name}</div><div style="color:#9ca3af;">${card.id}</div>`;

      item.append(cardEl, meta);
      grid.appendChild(item);
    }

    container.querySelector('#gallery-search')?.addEventListener('input', (e) => {
      this.search = e.target.value;
      this.render();
      const inp = document.getElementById('gallery-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    container.querySelectorAll('#gallery-set-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.elementFilter = btn.dataset.el;
        this.render();
      });
    });

    container.querySelectorAll('#gallery-type-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.typeFilter = btn.dataset.type;
        this.render();
      });
    });

    container.querySelector('#slicer-mode-select')?.addEventListener('change', (e) => {
      this.slicerMode = e.target.value;
    });

    container.querySelector('#btn-save-base-url')?.addEventListener('click', () => {
      saveArtBaseUrl(container.querySelector('#art-base-url-input').value);
      sound.playClick();
      this.render();
    });
    container.querySelector('#btn-reset-base-url')?.addEventListener('click', () => {
      saveArtBaseUrl('');
      sound.playClick();
      this.render();
    });

    container.querySelector('#btn-slice-sheet')?.addEventListener('click', () => {
      const file = container.querySelector('#sheet-file-input')?.files?.[0];
      if (!file) {
        this.slicedStatus = '⚠️ Selecione um arquivo de folha antes de recortar.';
        this.render();
        return;
      }
      this.sliceSheet(file, this.slicerMode);
    });

    container.querySelector('#btn-clear-cache')?.addEventListener('click', () => {
      clearCroppedArtCache();
      this.slicedStatus = 'Cache limpo. Usando arquivos locais ./assets/cards/.';
      this.render();
    });
  }

  sliceSheet(file, mode) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const W = img.naturalWidth;
        const H = img.naturalHeight;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        let count = 0;

        if (mode === '3x8') {
          canvas.width = 420;
          canvas.height = 588;
          const cellW = (0.9825 - 0.0175) / 8;
          const cellH = (0.982 - 0.106) / 3;
          for (const card of MYTHOLOGICAL_24) {
            const [row, col] = card.grid;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, (0.0175 + col * cellW) * W, (0.106 + row * cellH) * H, cellW * W, cellH * H, 0, 0, canvas.width, canvas.height);
            saveCroppedArtToCache(card.id, canvas.toDataURL('image/png'));
            count += 1;
          }
        } else {
          const cards = EXPANSION_CARDS.filter((c) => c.sheet === mode);
          const isLegend = mode === 'expansao_lendarias_3x3';
          canvas.width = isLegend ? 372 : 340;
          canvas.height = isLegend ? 530 : 340;
          const gL = isLegend ? 0.075 : 0.0;
          const gR = isLegend ? 0.925 : 1.0;
          const gT = isLegend ? 0.135 : 0.0;
          const gB = isLegend ? 0.965 : 1.0;
          const cellW = (gR - gL) / 3;
          const cellH = (gB - gT) / 3;
          for (const card of cards) {
            const [row, col] = card.grid3x3;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, (gL + col * cellW) * W, (gT + row * cellH) * H, cellW * W, cellH * H, 0, 0, canvas.width, canvas.height);
            saveCroppedArtToCache(card.id, canvas.toDataURL('image/png'));
            count += 1;
          }
        }

        sound.playSynthesis();
        this.slicedStatus = `✅ ${count} cartas recortadas (${mode}) e salvas no cache!`;
        this.render();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
}
