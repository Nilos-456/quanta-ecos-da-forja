// ============================================================================
// Quanta: Ecos da Forja — Renderizador de Cartas (PNG Real + Síntese + SVG)
// ============================================================================
import {
  CARDS_DB,
  CROPPED_ART_CACHE,
  ELEMENTS,
  getCardStatsWithUpgrade,
  getCardUpgradeLevel,
  loadArtBaseUrl
} from '../data/cards.js';

/**
 * Fallback vetorial SVG procedural (Seção 5.3 do Blueprint)
 */
export function generateCardSVG(card) {
  const el = ELEMENTS[card.element] || ELEMENTS.hibrido;
  const isEco = card.type === 'eco';
  const safeName = (card.name || '').replace(/[<>&]/g, '');
  return `
    <svg viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="g_${card.id}" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stop-color="${el.color}" stop-opacity="0.72"/>
          <stop offset="60%" stop-color="${el.dark}" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#090b12"/>
        </radialGradient>
      </defs>
      <rect width="240" height="280" fill="url(#g_${card.id})"/>
      <circle cx="120" cy="130" r="68" fill="none" stroke="${el.light}" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="${isEco ? '6 5' : 'none'}"/>
      <circle cx="120" cy="130" r="46" fill="none" stroke="${el.color}" stroke-opacity="0.75" stroke-width="2.5"/>
      ${isEco
        ? `<polygon points="120,66 174,162 66,162" fill="none" stroke="${el.light}" stroke-width="2.2" opacity="0.85"/>
           <polygon points="120,194 174,98 66,98" fill="none" stroke="${el.color}" stroke-width="1.8" opacity="0.7"/>`
        : `<polygon points="120,76 146,130 120,184 94,130" fill="${el.color}" fill-opacity="0.28" stroke="${el.light}" stroke-width="2"/>`
      }
      <text x="120" y="146" text-anchor="middle" font-size="48">${el.icon}</text>
      <text x="120" y="246" text-anchor="middle" font-size="12" fill="${el.light}" font-family="Georgia, serif" opacity="0.85">${safeName}</text>
    </svg>
  `;
}

/**
 * Ordem de carregamento (Seção 5.3):
 * 1. URL customizada (GitHub Base URL / localStorage)
 * 2. Arquivo local relativo ./assets/cards/{id}.png
 * 3. Cache recortado da folha (CROPPED_ART_CACHE[id])
 * 4. Fallback vetorial SVG procedural
 */
export function resolveCardImageSources(card) {
  if (card.isProceduralOnly) return [];
  const sources = [];
  const customBase = loadArtBaseUrl();
  if (customBase) {
    sources.push(`${customBase}/${card.id}.png`);
  }
  sources.push(`./assets/cards/${card.id}.png`);
  if (CROPPED_ART_CACHE[card.id]) {
    sources.push(CROPPED_ART_CACHE[card.id]);
  }
  return sources;
}

/**
 * Cria o elemento DOM completo da carta
 * @param {object} card - Objeto do CARDS_DB
 * @param {object} opts - { width, instance, effectiveCost, effectiveAtk, upgradeLvl, extraClasses, onInspect, onClick }
 */
export function createCardElement(card, opts = {}) {
  const {
    width = 136,
    instance = null,
    effectiveCost = null,
    effectiveAtk = null,
    upgradeLvl = null,
    extraClasses = [],
    onInspect = null,
    onClick = null
  } = opts;

  const elInfo = ELEMENTS[card.element] || ELEMENTS.hibrido;
  const wrap = document.createElement('div');
  wrap.className = ['tcg-card', ...extraClasses].join(' ');
  wrap.style.setProperty('--card-w', `${width}px`);
  wrap.style.setProperty('--el-color', elInfo.color);

  const upg = upgradeLvl !== null ? upgradeLvl : (instance ? instance.upgradeLvl || 0 : getCardUpgradeLevel(card.id));
  const upgradedStats = getCardStatsWithUpgrade(card, upg);

  if (card.isArtOnly || card.isProceduralOnly) {
    // Cartas de Síntese (arte exclusiva + moldura dourada lendária) ou Ecos (moldura rúnica)
    const frame = document.createElement('div');
    frame.className = `tcg-framed-card ${card.type === 'sintese' ? 'synth-foil' : 'eco-frame'}`;

    const displayCost = effectiveCost !== null ? effectiveCost : card.cost;
    const tagLabel = card.type === 'sintese' ? 'SÍNTESE LENDÁRIA' : `ECO • ${elInfo.name.toUpperCase()}`;

    frame.innerHTML = `
      <div class="tcg-frame-top">
        <div class="tcg-frame-badge">${displayCost}</div>
        <div class="tcg-frame-tag">${tagLabel}</div>
        <div class="tcg-frame-badge" style="background: rgba(0,0,0,0.65);">${elInfo.icon}</div>
      </div>
      <div class="tcg-frame-art"></div>
      <div class="tcg-frame-name" title="${card.name}">${card.name}</div>
      <div class="tcg-frame-desc">${card.shortText}</div>
    `;

    const artBox = frame.querySelector('.tcg-frame-art');
    const sources = resolveCardImageSources(card);
    if (sources.length > 0) {
      attachFallbackImage(artBox, sources, card, false);
    } else {
      artBox.innerHTML = generateCardSVG(card);
    }

    wrap.appendChild(frame);

    // Medalhões ATQ/HP para Sínteses
    if (card.type === 'sintese') {
      const curAtk = instance ? (effectiveAtk ?? instance.atk) : upgradedStats.atk;
      const curHp = instance ? instance.hp : upgradedStats.hp;
      const maxHp = instance ? instance.maxHp : upgradedStats.hp;
      const baseAtk = instance ? instance.baseAtk : card.atk;

      const atkBadge = document.createElement('div');
      atkBadge.className = `tcg-stat-override atk ${curAtk < baseAtk ? 'debuffed' : (curAtk > card.atk ? 'buffed' : '')}`;
      atkBadge.textContent = curAtk;

      const hpBadge = document.createElement('div');
      hpBadge.className = `tcg-stat-override hp ${curHp < maxHp ? 'damaged' : (curHp > card.hp ? 'buffed' : '')}`;
      hpBadge.textContent = curHp;

      wrap.append(atkBadge, hpBadge);
    }
  } else {
    // 24 Cartas Mitológicas com arte + moldura completa em PNG!
    const sources = resolveCardImageSources(card);
    attachFallbackImage(wrap, sources, card, true);

    // Texto sobreposto perfeitamente na caixa de pergaminho limpa da arte
    const parchment = document.createElement('div');
    parchment.className = 'tcg-parchment-text';
    parchment.textContent = card.shortText;
    wrap.appendChild(parchment);

    // Pilares custam 0 nas regras (a arte impressa tem "1" no canto superior esquerdo)
    if (card.type === 'pilar') {
      const costBadge = document.createElement('div');
      costBadge.className = 'tcg-cost-override';
      costBadge.textContent = '0';
      costBadge.title = 'Pilares custam 0 Quanta';
      wrap.appendChild(costBadge);
    } else if (effectiveCost !== null && effectiveCost !== card.cost) {
      const costBadge = document.createElement('div');
      costBadge.className = 'tcg-cost-override discounted';
      costBadge.textContent = effectiveCost;
      wrap.appendChild(costBadge);
    }

    // Sobreposição dinâmica de ATQ/HP se estiver ferida, debuffada por Vapor ou aprimorada na Forja
    if (card.type === 'criatura') {
      const curAtk = instance ? (effectiveAtk ?? instance.atk) : upgradedStats.atk;
      const curHp = instance ? instance.hp : upgradedStats.hp;
      const maxHp = instance ? instance.maxHp : upgradedStats.hp;

      if (curAtk !== card.atk) {
        const atkEl = document.createElement('div');
        atkEl.className = `tcg-stat-override atk ${curAtk < (instance ? instance.baseAtk : card.atk) ? 'debuffed' : 'buffed'}`;
        atkEl.textContent = curAtk;
        wrap.appendChild(atkEl);
      }

      if (curHp !== card.hp || (instance && curHp < maxHp)) {
        const hpEl = document.createElement('div');
        hpEl.className = `tcg-stat-override hp ${curHp < maxHp ? 'damaged' : 'buffed'}`;
        hpEl.textContent = curHp;
        wrap.appendChild(hpEl);
      }
    }
  }

  // Barra de Status em campo (Submerso, Evasão, Pronta, Upgrade, etc.)
  const statusChips = [];
  if (upg > 0 && (card.type === 'criatura' || card.type === 'sintese')) {
    statusChips.push(`<span class="status-chip upgrade">★ Nv.${upg}</span>`);
  }
  if (instance) {
    if (instance.submerged) {
      statusChips.push('<span class="status-chip submerged">🌊 Submerso</span>');
    } else if (instance.summoningSick) {
      statusChips.push('<span class="status-chip sick">💤 Entrou</span>');
    } else if (instance.canAttack && !instance.hasAttacked) {
      statusChips.push('<span class="status-chip ready">⚔️ Pronta</span>');
    }
    if (instance.evasaoReady) {
      statusChips.push('<span class="status-chip">🌪️ Evasão</span>');
    }
    if (instance.muralha > 0) {
      statusChips.push(`<span class="status-chip">🪨 M${instance.muralha}</span>`);
    }
    if (instance.egide > 0) {
      statusChips.push(`<span class="status-chip">✨ E${instance.egide}</span>`);
    }
    if (instance.dreno > 0) {
      statusChips.push(`<span class="status-chip">🌑 D${instance.dreno}</span>`);
    }
  }

  if (statusChips.length > 0) {
    const bar = document.createElement('div');
    bar.className = 'tcg-status-bar';
    bar.innerHTML = statusChips.join('');
    wrap.appendChild(bar);
  }

  // Botão de inspeção (zoom)
  if (onInspect) {
    const zoomBtn = document.createElement('button');
    zoomBtn.className = 'tcg-zoom-btn';
    zoomBtn.type = 'button';
    zoomBtn.title = 'Inspecionar carta';
    zoomBtn.textContent = '🔍';
    zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onInspect(card, instance);
    });
    wrap.appendChild(zoomBtn);

    wrap.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      onInspect(card, instance);
    });
  }

  if (onClick) {
    wrap.addEventListener('click', () => onClick(card, instance));
  }

  return wrap;
}

function attachFallbackImage(container, sources, card, isFullCard) {
  let idx = 0;
  const img = document.createElement('img');
  img.alt = card.name;
  img.loading = 'lazy';
  if (isFullCard) img.className = 'tcg-card-full-img';

  img.onerror = () => {
    idx += 1;
    if (idx < sources.length) {
      img.src = sources[idx];
    } else {
      img.remove();
      const svgWrap = document.createElement('div');
      svgWrap.style.width = '100%';
      svgWrap.style.height = '100%';
      svgWrap.innerHTML = generateCardSVG(card);
      container.prepend(svgWrap);
    }
  };

  img.src = sources[0];
  container.prepend(img);
}

/**
 * Abre o modal de inspeção detalhada de qualquer carta
 */
export function openCardInspectModal(card, instance = null) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const elInfo = ELEMENTS[card.element] || ELEMENTS.hibrido;
  const upg = instance ? (instance.upgradeLvl || 0) : getCardUpgradeLevel(card.id);
  const stats = getCardStatsWithUpgrade(card, upg);

  // Verifica se participa de alguma receita de Síntese
  const partOfSynth = Object.values(CARDS_DB).filter(
    (c) => c.type === 'sintese' && c.ingredients?.includes(card.id)
  );

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const box = document.createElement('div');
  box.className = 'modal-box';
  box.innerHTML = `
    <div class="modal-header">
      <h2 class="modal-title">${elInfo.icon} ${card.name}</h2>
      <button class="icon-btn" id="close-inspect-modal" title="Fechar">✕</button>
    </div>
    <div class="inspect-layout">
      <div id="inspect-card-mount"></div>
      <div style="display:flex; flex-direction:column; gap:10px; font-size:0.88rem; line-height:1.5;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <span class="mini-badge">${elInfo.icon} ${elInfo.name}</span>
          <span class="mini-badge">Tipo: ${card.type.toUpperCase()}</span>
          <span class="mini-badge">Custo: ${card.cost}</span>
          ${card.atk || card.hp ? `<span class="mini-badge">ATQ ${instance ? instance.atk : stats.atk} / HP ${instance ? `${instance.hp}/${instance.maxHp}` : stats.hp}</span>` : ''}
          ${upg > 0 ? `<span class="mini-badge" style="border-color:#facc15; color:#fef08a;">★ Forja Nv.${upg}</span>` : ''}
        </div>
        <div style="padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.08);">
          <strong style="color:#fde68a; display:block; margin-bottom:4px;">Efeito Completo</strong>
          ${card.effect}
        </div>
        ${card.activeAbility ? `
          <div style="padding:10px 12px; border-radius:10px; background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.3);">
            <strong style="color:#7dd3fc;">⚡ Habilidade Ativa — ${card.activeAbility.name}</strong>
            <div>Custo: ${card.activeAbility.costAmount} ${ELEMENTS[card.activeAbility.costElement].icon} • ${card.activeAbility.desc}</div>
          </div>
        ` : ''}
        ${card.ingredients ? `
          <div style="padding:10px 12px; border-radius:10px; background:rgba(250,204,21,0.1); border:1px solid rgba(250,204,21,0.4);">
            <strong style="color:#fde68a;">⚜️ Receita de Síntese na Mão</strong>
            <div>${card.ingredients.map((id) => CARDS_DB[id]?.name || id).join(' + ')} + 2 Quanta (qualquer)</div>
          </div>
        ` : ''}
        ${partOfSynth.length > 0 ? `
          <div style="padding:10px 12px; border-radius:10px; background:rgba(250,204,21,0.08); border:1px solid rgba(250,204,21,0.28);">
            <strong style="color:#fde68a;">⚜️ Ingrediente de Síntese</strong>
            ${partOfSynth.map((s) => `<div>Combina com <b>${CARDS_DB[s.ingredients.find((x) => x !== card.id)].name}</b> → <b>${s.name}</b> (${s.atk}/${s.hp})</div>`).join('')}
          </div>
        ` : ''}
        <div style="font-size:0.78rem; color:#9ca3af;">
          Identidade do Elemento: ${elInfo.identity}
        </div>
      </div>
    </div>
  `;

  backdrop.appendChild(box);
  modalRoot.innerHTML = '';
  modalRoot.appendChild(backdrop);

  const mount = box.querySelector('#inspect-card-mount');
  mount.appendChild(createCardElement(card, { width: 228, instance, upgradeLvl: upg }));

  const close = () => { modalRoot.innerHTML = ''; };
  box.querySelector('#close-inspect-modal').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
}
