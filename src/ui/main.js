// ============================================================================
// Quanta: Ecos da Forja v2.0 — Controlador Principal & Grimório de Regras v2.0
// ============================================================================
import {
  BASE_ELEMENTS,
  CARDS_DB,
  ELEMENTS,
  EXPANSION_ELEMENTS,
  SYNTHESIS_CARDS,
  WEATHERS,
  loadCroppedCacheFromStorage,
  loadProgress
} from '../data/cards.js';
import { sound } from '../engine/audio.js';
import { ArenaController } from './boardRenderer.js';
import { GalleryView } from './gallery.js';
import { DeckbuilderView } from './deckbuilder.js';
import { CampaignView } from './campaign.js';

loadCroppedCacheFromStorage();

const WEATHER_CLASSES = Object.keys(WEATHERS).map((k) => `weather-${k}`);

function updateTopbarStats(progress = loadProgress()) {
  const el = document.getElementById('topbar-eletros');
  if (el) el.textContent = `${progress.eletros}`;
  const soundBtn = document.getElementById('btn-toggle-sound');
  if (soundBtn) soundBtn.textContent = sound.muted ? '🔇' : '🔊';
}

const arena = new ArenaController({
  onProgressChange: (p) => updateTopbarStats(p)
});
const gallery = new GalleryView();
const deckbuilder = new DeckbuilderView({
  onDeckSaved: (newDeck) => {
    arena.startMatch({ playerDeck: newDeck });
    switchTab('arena');
  }
});
const campaign = new CampaignView({
  onChallengeBoss: (boss) => {
    arena.startMatch({ boss });
    switchTab('arena');
  },
  onProgressChange: (p) => updateTopbarStats(p)
});

function renderRules() {
  const container = document.getElementById('view-rules');
  if (!container) return;

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">📖 Grimório v2.0 — 15 Elementos, 72 Cartas & 8 Climas</h2>
        <p class="section-desc">Jogo Base + Expansão MTG (Vida, Morte & 7 Pecados Capitais).</p>
      </div>
      <button class="btn btn-gold" id="btn-rules-play">⚔️ Voltar para a Arena</button>
    </div>

    <div class="rules-grid">
      <div class="rules-box">
        <h3>⚔️ Estrutura & 5 Mecânicas Centrais</h3>
        <ul>
          <li><b>HP 100 / 100</b>, mão inicial de 5 cartas (<b>Mulligan T1</b> de até 2 cartas), limite de 8 na mão, 5 criaturas e 4 Permanentes em campo.</li>
          <li><b>1. Sacrifício de Pilar (1x/turno):</b> Converta qualquer carta da mão em +1 Pilar daquele elemento.</li>
          <li><b>2. Clima Compartilhado (2 turnos):</b> 8 combinações elementais mudam as regras globais da arena.</li>
          <li><b>3. Síntese na Mão:</b> 2 ingredientes na mão + 2 Quanta forjam criaturas Lendárias híbridas.</li>
          <li><b>4. Ecos (Armadilhas Ocultas):</b> Disparam automaticamente em ações do oponente ou mortes.</li>
          <li><b>5. Fadiga & Convergência:</b> >6 Pilares do mesmo elemento causam 1 dano/turno por excesso; 40+ Quanta em 1 elemento por 2 turnos vence por <b>Convergência</b> (pode ser ativada/desativada na Arena).</li>
        </ul>
      </div>

      <div class="rules-box">
        <h3>🌦️ As 8 Reações de Clima Compartilhado</h3>
        <ul>
          ${Object.values(WEATHERS).map((w) => `
            <li><b>${w.icon} ${w.name}</b> (${ELEMENTS[w.combo[0]].icon}+${ELEMENTS[w.combo[1]].icon}): ${w.desc}</li>
          `).join('')}
        </ul>
      </div>

      <div class="rules-box">
        <h3>🌌 Conjunto Base (6 Elementos)</h3>
        <ul>
          ${BASE_ELEMENTS.map((id) => {
            const el = ELEMENTS[id];
            return `<li><b style="color:${el.light};">${el.icon} ${el.name}</b> (${el.archetype}): ${el.identity}</li>`;
          }).join('')}
        </ul>
      </div>

      <div class="rules-box">
        <h3>👑 Expansão MTG (9 Elementos — Vida, Morte & 7 Pecados)</h3>
        <ul>
          ${EXPANSION_ELEMENTS.map((id) => {
            const el = ELEMENTS[id];
            return `<li><b style="color:${el.light};">${el.icon} ${el.name}</b> (${el.archetype}): ${el.identity}</li>`;
          }).join('')}
        </ul>
      </div>

      <div class="rules-box">
        <h3>⚜️ Receitas de Síntese Lendária</h3>
        <ul>
          ${SYNTHESIS_CARDS.map((s) => `
            <li>
              <b style="color:#fde68a;">${s.name} (${s.atk}/${s.hp}):</b>
              ${CARDS_DB[s.ingredients[0]].name} + ${CARDS_DB[s.ingredients[1]].name} (+2 Quanta).
              <br><span style="color:#9ca3af;">${s.shortText}</span>
            </li>
          `).join('')}
        </ul>
      </div>
    </div>
  `;

  container.querySelector('#btn-rules-play')?.addEventListener('click', () => {
    sound.playClick();
    switchTab('arena');
  });
}

function switchTab(tab) {
  document.body.classList.toggle('arena-active', tab === 'arena');
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  document.querySelectorAll('.app-view').forEach((v) => {
    v.classList.toggle('hidden', v.id !== `view-${tab}`);
  });

  if (tab === 'arena') {
    arena.ensureMatch();
    arena.render();
  } else {
    document.body.classList.remove(...WEATHER_CLASSES);
    if (tab === 'campaign') campaign.render();
    else if (tab === 'deckbuilder') deckbuilder.render();
    else if (tab === 'gallery') gallery.render();
    else if (tab === 'rules') renderRules();
  }
}

function init() {
  updateTopbarStats();

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      switchTab(btn.dataset.tab);
    });
  });

  document.getElementById('btn-toggle-sound')?.addEventListener('click', () => {
    sound.toggleMute();
    updateTopbarStats();
    if (!sound.muted) sound.playClick();
  });

  switchTab('arena');
}

document.addEventListener('DOMContentLoaded', init);
