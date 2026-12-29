// ============================================================================
// Quanta: Ecos da Forja — Campanha PvE (6 Chefes Elementais) & Forja de Upgrades
// ============================================================================
import {
  CAMPAIGN_BOSSES,
  CARDS_DB,
  CARDS_LIST,
  ELEMENTS,
  getCardStatsWithUpgrade,
  getCardUpgradeLevel,
  loadProgress,
  saveProgress
} from '../data/cards.js';
import { sound } from '../engine/audio.js';
import { createCardElement, openCardInspectModal } from './cardRenderer.js';

const UPGRADE_COSTS = {
  0: { cost: 80, label: 'Nível 1 (+1 HP)' },
  1: { cost: 140, label: 'Nível 2 (+1 ATQ)' }
};

export class CampaignView {
  constructor({ onChallengeBoss = () => {}, onProgressChange = () => {} } = {}) {
    this.onChallengeBoss = onChallengeBoss;
    this.onProgressChange = onProgressChange;
  }

  upgradeCard(cardId) {
    const prog = loadProgress();
    const cur = getCardUpgradeLevel(cardId, prog);
    const next = UPGRADE_COSTS[cur];
    if (!next || prog.eletros < next.cost) return;

    prog.eletros -= next.cost;
    prog.upgrades[cardId] = cur + 1;
    saveProgress(prog);
    sound.playSynthesis();
    this.onProgressChange(prog);
    this.render();
  }

  render() {
    const container = document.getElementById('view-campaign');
    if (!container) return;

    const prog = loadProgress();
    const defeatedCount = prog.defeatedBosses.length;
    const upgradeableCards = CARDS_LIST.filter((c) => c.type === 'criatura' || c.type === 'sintese');

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">👑 Campanha PvE — Os 6 Guardiões da Forja</h2>
          <p class="section-desc">Enfrente os 6 Chefes Elementais para acumular <b>Eletros</b> e forjar melhorias permanentes para suas criaturas.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <span class="pill-stat">🏆 Chefes: ${defeatedCount}/${CAMPAIGN_BOSSES.length}</span>
          <span class="pill-stat">⚡ ${prog.eletros} Eletros</span>
          <span class="pill-stat">⚔️ ${prog.wins}V / ${prog.losses}D</span>
        </div>
      </div>

      <div class="boss-grid" id="campaign-boss-grid"></div>

      <div style="margin-top:28px;">
        <div class="section-header">
          <div>
            <h2 class="section-title">🔨 Forja de Upgrades</h2>
            <p class="section-desc">Invista seus Eletros para elevar suas criaturas até o Nível 2 (+1 HP no Nv.1, +1 ATQ no Nv.2).</p>
          </div>
        </div>
        <div class="cards-grid" id="forge-upgrade-grid"></div>
      </div>
    `;

    // Montar Chefes
    const bossGrid = container.querySelector('#campaign-boss-grid');
    for (const boss of CAMPAIGN_BOSSES) {
      const defeated = prog.defeatedBosses.includes(boss.id);
      const el = ELEMENTS[boss.element];
      const avatarCard = CARDS_DB[boss.avatarCard];

      const cardEl = document.createElement('div');
      cardEl.className = `boss-card ${defeated ? 'defeated' : ''}`;

      const artWrap = document.createElement('div');
      artWrap.appendChild(createCardElement(avatarCard, {
        width: 96,
        onInspect: (c) => openCardInspectModal(c)
      }));

      const info = document.createElement('div');
      info.style.cssText = 'flex:1; display:flex; flex-direction:column; gap:6px;';
      info.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="font-size:0.74rem; color:${el.light}; font-weight:700;">${el.icon} ${boss.title}</span>
          ${defeated ? '<span class="mini-badge" style="border-color:#22c55e; color:#bbf7d0;">✓ Derrotado</span>' : `<span class="mini-badge">Nv. ${boss.difficulty}</span>`}
        </div>
        <div style="font-family:var(--font-display); font-size:1.02rem; color:#fde68a;">${boss.name}</div>
        <div style="font-size:0.78rem; color:#9ca3af; font-style:italic;">"${boss.intro}"</div>
        <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
          <span style="font-size:0.78rem; color:#fde68a; font-weight:700;">⚡ +${boss.rewardEletros} Eletros</span>
          <button class="btn btn-gold btn-sm">⚔️ Desafiar</button>
        </div>
      `;

      info.querySelector('button').addEventListener('click', () => {
        sound.playClick();
        this.onChallengeBoss(boss);
      });

      cardEl.append(artWrap, info);
      bossGrid.appendChild(cardEl);
    }

    // Montar Forja de Upgrades
    const forgeGrid = container.querySelector('#forge-upgrade-grid');
    for (const card of upgradeableCards) {
      const lvl = getCardUpgradeLevel(card.id, prog);
      const stats = getCardStatsWithUpgrade(card, lvl);
      const next = UPGRADE_COSTS[lvl];

      const item = document.createElement('div');
      item.className = 'gallery-item';

      item.appendChild(createCardElement(card, {
        width: 142,
        upgradeLvl: lvl,
        onInspect: (c) => openCardInspectModal(c)
      }));

      const footer = document.createElement('div');
      footer.style.cssText = 'width:100%; display:flex; flex-direction:column; gap:5px; align-items:center;';
      footer.innerHTML = `
        <div style="font-size:0.76rem; color:#cbd5e1;">ATQ <b>${stats.atk}</b> / HP <b>${stats.hp}</b></div>
      `;

      const btn = document.createElement('button');
      if (next) {
        const canBuy = prog.eletros >= next.cost;
        btn.className = `btn btn-sm ${canBuy ? 'btn-gold' : 'btn-ghost'}`;
        btn.style.width = '100%';
        btn.disabled = !canBuy;
        btn.textContent = `🔨 ${next.label} (${next.cost}⚡)`;
        btn.addEventListener('click', () => this.upgradeCard(card.id));
      } else {
        btn.className = 'btn btn-sm btn-ghost';
        btn.style.width = '100%';
        btn.disabled = true;
        btn.textContent = '★ Máximo (Nv.2)';
      }

      footer.appendChild(btn);
      item.appendChild(footer);
      forgeGrid.appendChild(item);
    }
  }
}
