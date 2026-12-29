// ============================================================================
// Quanta: Ecos da Forja — Controlador Principal da Aplicação
// ============================================================================
import {
  ELEMENTS,
  ELEMENT_ORDER,
  SYNTHESIS_CARDS,
  CARDS_DB,
  loadCroppedCacheFromStorage,
  loadProgress
} from '../data/cards.js';
import { sound } from '../engine/audio.js';
import { ArenaController } from './boardRenderer.js';
import { GalleryView } from './gallery.js';
import { DeckbuilderView } from './deckbuilder.js';
import { CampaignView } from './campaign.js';

loadCroppedCacheFromStorage();

let activeTab = 'arena';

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
        <h2 class="section-title">📖 Grimório de Regras — Quanta: Ecos da Forja</h2>
        <p class="section-desc">Domine a economia de Pilares, as 5 mecânicas inovadoras e as sinergias elementais.</p>
      </div>
      <button class="btn btn-gold" id="btn-rules-play">⚔️ Voltar para a Arena</button>
    </div>

    <div class="rules-grid">
      <div class="rules-box">
        <h3>⚔️ Estrutura da Partida</h3>
        <ul>
          <li><b>HP Inicial:</b> 100 / 100 para você e para a IA.</li>
          <li><b>Recursos Iniciais:</b> 1 Quanta de cada um dos 6 elementos + 5 cartas na mão.</li>
          <li><b>Limites:</b> 5 criaturas por campo, 8 cartas na mão, 1 slot de Eco (armadilha).</li>
          <li><b>Combate:</b> Clique em uma criatura pronta (borda verde) para atacar um inimigo ou o herói. Ao clicar em <b>Encerrar Turno</b>, criaturas prontas restantes atacam o herói automaticamente.</li>
          <li><b>Condições de Vitória:</b> Zerar o HP inimigo, forçar <b>Exaustão</b> (-10 HP ao comprar sem deck), ou atingir <b>Convergência</b> (25+ Quanta em 1 elemento por 2 turnos seguidos).</li>
        </ul>
      </div>

      <div class="rules-box">
        <h3>✨ As 5 Mecânicas Inovadoras</h3>
        <ul>
          <li><b>1. Sacrifício de Pilar (1x/turno):</b> Converta qualquer carta da mão em +1 Pilar daquele elemento para nunca travar sem mana.</li>
          <li><b>2. Clima Compartilhado (2 turnos):</b>
            <br>• 🔥+💧 <b>Vapor:</b> -1 ATQ em todas as criaturas e bloqueia cura.
            <br>• 💧+🌪️ <b>Tempestade:</b> Pilares de Água e Ar geram +1 Quanta extra.
            <br>• ✨+🌑 <b>Eclipse:</b> Ecos/habilidades custam -1 (mín. 1); Muralha e Égide pausadas.
          </li>
          <li><b>3. Síntese na Mão:</b> Com os 2 ingredientes na mão + 2 Quanta totais, funda uma criatura Lendária diretamente no campo!</li>
          <li><b>4. Ecos (Armadilhas Ocultas):</b> Ficam secretos no campo e disparam automaticamente no turno do oponente.</li>
          <li><b>5. Fadiga do Pilar:</b> Mais de 6 Pilares do mesmo elemento causam 1 de dano/turno por Pilar excedente.</li>
        </ul>
      </div>

      <div class="rules-box">
        <h3>🌌 Os 6 Elementos</h3>
        <ul>
          ${ELEMENT_ORDER.map((id) => {
            const el = ELEMENTS[id];
            return `<li><b style="color:${el.light};">${el.icon} ${el.name}:</b> ${el.identity}</li>`;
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
  activeTab = tab;
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  document.querySelectorAll('.app-view').forEach((v) => {
    v.classList.toggle('hidden', v.id !== `view-${tab}`);
  });

  if (tab === 'arena') {
    arena.ensureMatch();
    arena.render();
  } else if (tab === 'campaign') {
    document.body.classList.remove('weather-vapor', 'weather-tempestade', 'weather-eclipse');
    campaign.render();
  } else if (tab === 'deckbuilder') {
    document.body.classList.remove('weather-vapor', 'weather-tempestade', 'weather-eclipse');
    deckbuilder.render();
  } else if (tab === 'gallery') {
    document.body.classList.remove('weather-vapor', 'weather-tempestade', 'weather-eclipse');
    gallery.render();
  } else if (tab === 'rules') {
    document.body.classList.remove('weather-vapor', 'weather-tempestade', 'weather-eclipse');
    renderRules();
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

  // Inicia diretamente na Arena jogável!
  switchTab('arena');
}

document.addEventListener('DOMContentLoaded', init);
