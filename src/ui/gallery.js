// ============================================================================
// Quanta: Ecos da Forja — Galeria Completa + Recortador de Folha 3x8 (Slicer)
// ============================================================================
import {
  CARDS_LIST,
  CROPPED_ART_CACHE,
  ELEMENT_ORDER,
  ELEMENTS,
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
    this.filter = 'all';
    this.slicedStatus = '';
  }

  render() {
    const container = document.getElementById('view-gallery');
    if (!container) return;

    const currentBaseUrl = loadArtBaseUrl();
    const cachedCount = Object.keys(CROPPED_ART_CACHE).length;

    const filtered = CARDS_LIST.filter((c) => {
      if (this.filter === 'all') return true;
      if (this.filter === 'sintese') return c.type === 'sintese';
      if (this.filter === 'eco') return c.type === 'eco';
      return c.element === this.filter && c.type !== 'eco';
    });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🖼️ Galeria Mitológica & Recortador 3×8</h2>
          <p class="section-desc">Explore as 24 cartas ilustradas, as 3 Sínteses Lendárias e os 6 Ecos. Clique em qualquer carta para ampliar.</p>
        </div>
        <div style="font-size:0.82rem; color:#fde68a;">
          Total no acervo: <b>${CARDS_LIST.length}</b> cartas
        </div>
      </div>

      <div class="filter-bar" id="gallery-filters">
        <button class="filter-chip ${this.filter === 'all' ? 'active' : ''}" data-filter="all">Todas (${CARDS_LIST.length})</button>
        ${ELEMENT_ORDER.map((el) => `
          <button class="filter-chip ${this.filter === el ? 'active' : ''}" data-filter="${el}">
            ${ELEMENTS[el].icon} ${ELEMENTS[el].name}
          </button>
        `).join('')}
        <button class="filter-chip ${this.filter === 'sintese' ? 'active' : ''}" data-filter="sintese">⚜️ Sínteses (3)</button>
        <button class="filter-chip ${this.filter === 'eco' ? 'active' : ''}" data-filter="eco">🔮 Ecos (6)</button>
      </div>

      <div class="cards-grid" id="gallery-cards-grid"></div>

      <!-- FERRAMENTAS DE ASSET & SLICER 3x8 (Seção 5.2 e 5.3 do Blueprint) -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:14px; margin-top:24px;">
        <div class="panel-card">
          <div class="panel-title"><span>✂️ Recortador Automático de Folha 3×8</span></div>
          <p style="font-size:0.8rem; color:#9ca3af; margin-bottom:10px; line-height:1.45;">
            Carregue uma folha 3×8 (<code>colecao_mitologica.jpg</code>) para recortar automaticamente as 24 cartas usando as coordenadas oficiais do Blueprint e salvar no cache local.
          </p>
          <input type="file" id="sheet-file-input" accept="image/*" class="input-field" style="margin-bottom:10px;" />
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-gold btn-sm" id="btn-slice-sheet">✂️ Recortar 24 Cartas</button>
            <button class="btn btn-ghost btn-sm" id="btn-clear-cache" ${cachedCount === 0 ? 'disabled' : ''}>🗑️ Limpar Cache (${cachedCount})</button>
          </div>
          <div id="slicer-status" style="margin-top:8px; font-size:0.78rem; color:#fde68a;">${this.slicedStatus}</div>
        </div>

        <div class="panel-card">
          <div class="panel-title"><span>🌐 URL Base Remota de Artes (jsDelivr / GitHub)</span></div>
          <p style="font-size:0.8rem; color:#9ca3af; margin-bottom:10px; line-height:1.45;">
            Por padrão o jogo carrega <code>./assets/cards/{id}.png</code>. Opcionalmente defina uma URL base remota (ex: <code>https://cdn.jsdelivr.net/gh/USER/REPO@main/assets/cards</code>).
          </p>
          <input type="url" id="art-base-url-input" class="input-field" placeholder="https://cdn.jsdelivr.net/gh/usuario/repo@main/assets/cards" value="${currentBaseUrl}" style="margin-bottom:10px;" />
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary btn-sm" id="btn-save-base-url">💾 Salvar URL</button>
            <button class="btn btn-ghost btn-sm" id="btn-reset-base-url">Usar Local</button>
          </div>
        </div>
      </div>
    `;

    // Montar cartas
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
      meta.style.cssText = 'text-align:center; font-size:0.76rem; color:#cbd5e1;';
      meta.innerHTML = `<div style="font-weight:700; color:#fde68a;">${card.name}</div><div style="color:#9ca3af;">${card.id}</div>`;

      item.append(cardEl, meta);
      grid.appendChild(item);
    }

    // Bind filtros
    container.querySelectorAll('#gallery-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.filter = btn.dataset.filter;
        this.render();
      });
    });

    // Bind URL base
    container.querySelector('#btn-save-base-url')?.addEventListener('click', () => {
      const val = container.querySelector('#art-base-url-input').value;
      saveArtBaseUrl(val);
      sound.playClick();
      this.render();
    });
    container.querySelector('#btn-reset-base-url')?.addEventListener('click', () => {
      saveArtBaseUrl('');
      sound.playClick();
      this.render();
    });

    // Bind Slicer 3x8
    container.querySelector('#btn-slice-sheet')?.addEventListener('click', () => {
      const fileInput = container.querySelector('#sheet-file-input');
      const file = fileInput?.files?.[0];
      if (!file) {
        this.slicedStatus = '⚠️ Selecione primeiro um arquivo de imagem 3×8.';
        this.render();
        return;
      }
      this.sliceMythologicalSheet(file);
    });

    container.querySelector('#btn-clear-cache')?.addEventListener('click', () => {
      clearCroppedArtCache();
      this.slicedStatus = 'Cache recortado limpo. Usando arquivos locais ./assets/cards/.';
      this.render();
    });
  }

  sliceMythologicalSheet(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const W = img.naturalWidth;
        const H = img.naturalHeight;
        // Parâmetros oficiais da Seção 5.2 do Blueprint
        const gridLeft = 0.0175;
        const gridRight = 0.9825;
        const gridTop = 0.106;
        const gridBottom = 0.982;
        const cellW = (gridRight - gridLeft) / 8;
        const cellH = (gridBottom - gridTop) / 3;

        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 588;
        const ctx = canvas.getContext('2d');

        let count = 0;
        for (const card of MYTHOLOGICAL_24) {
          const [row, col] = card.grid;
          const sx = (gridLeft + col * cellW) * W;
          const sy = (gridTop + row * cellH) * H;
          const sw = cellW * W;
          const sh = cellH * H;

          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/png');
          saveCroppedArtToCache(card.id, dataUrl);
          count += 1;
        }

        sound.playSynthesis();
        this.slicedStatus = `✅ ${count} cartas recortadas da folha (${W}×${H}) e salvas no cache!`;
        this.render();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }
}
