// ============================================================================
// Quanta: Ecos da Forja v2.0 — Renderizador de Cartas (72 Cartas + Molduras)
// ============================================================================
import {
  CARDS_DB,
  CROPPED_ART_CACHE,
  ELEMENTS,
  getCardStatsWithUpgrade,
  getCardUpgradeLevel,
  loadArtBaseUrl
} from '../data/cards.js';

export function generateCardSVG(card) {
  const el = ELEMENTS[card.element] || ELEMENTS.hibrido;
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
      <circle cx="120" cy="130" r="64" fill="none" stroke="${el.light}" stroke-opacity="0.45" stroke-width="2"/>
      <text x="120" y="146" text-anchor="middle" font-size="48">${el.icon}</text>
      <text x="120" y="246" text-anchor="middle" font-size="12" fill="${el.light}" font-family="Georgia, serif">${safeName}</text>
    </svg>
  `;
}

export function resolveCardImageSources(card) {
  const sources = [];
  const customBase = loadArtBaseUrl();
  if (customBase) sources.push(`${customBase}/${card.id}.png`);
  sources.push(`./assets/cards/${card.id}.png`);
  if (CROPPED_ART_CACHE[card.id]) sources.push(CROPPED_ART_CACHE[card.id]);
  return sources;
}

const TYPE_LABELS = {
  pilar: 'PILAR',
  criatura: 'CRIATURA',
  feitico: 'FEITIÇO',
  permanente: 'PERMANENTE',
  eco: 'ECO • ARMADILHA',
  sintese: 'SÍNTESE LENDÁRIA'
};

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
  const displayCost = effectiveCost !== null ? effectiveCost : card.cost;

  if (card.hasPrintedText) {
    // 9 Lendárias da Expansão (folha 3x3 já tem moldura + texto + números impressos!)
    const sources = resolveCardImageSources(card);
    attachFallbackImage(wrap, sources, card, 'printed');

    if (displayCost !== card.cost) {
      const costBadge = document.createElement('div');
      costBadge.className = `tcg-cost-override ${displayCost < card.cost ? 'discounted' : ''}`;
      costBadge.textContent = displayCost;
      wrap.appendChild(costBadge);
    }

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
  } else if (card.isArtOnly) {
    // 3 Sínteses + 36 cartas da expansão (ilustração recortada + moldura elemental/dourada)
    const frame = document.createElement('div');
    const frameClass =
      card.type === 'sintese'
        ? 'synth-foil'
        : card.type === 'eco'
          ? 'eco-frame'
          : card.type === 'feitico'
            ? 'spell-frame'
            : card.type === 'permanente'
              ? 'perm-frame'
              : 'exp-frame';
    frame.className = `tcg-framed-card ${frameClass}`;
    frame.style.borderColor = card.type === 'sintese' ? '#facc15' : elInfo.color;
    frame.style.background =
      card.type === 'sintese'
        ? 'linear-gradient(155deg, #3b2608 0%, #1a1106 45%, #3d2407 100%)'
        : `linear-gradient(160deg, ${elInfo.dark} 0%, #11131d 52%, ${elInfo.dark} 100%)`;

    const tagLabel = TYPE_LABELS[card.type] || card.type.toUpperCase();
    const costStyle = displayCost < card.cost
      ? 'background:radial-gradient(circle at 35% 30%, #a855f7, #4c1d95); border-color:#e9d5ff;'
      : displayCost > card.cost
        ? 'background:radial-gradient(circle at 35% 30%, #ef4444, #7f1d1d); border-color:#fca5a5;'
        : `background:radial-gradient(circle at 35% 30%, ${elInfo.color}, ${elInfo.dark});`;

    frame.innerHTML = `
      <div class="tcg-frame-top">
        <div class="tcg-frame-badge" style="${costStyle}">${displayCost}</div>
        <div class="tcg-frame-tag" style="border-color:${elInfo.color}88; color:${elInfo.light};">${tagLabel}</div>
        <div class="tcg-frame-badge" style="background: rgba(0,0,0,0.68); border-color:${elInfo.color};">${elInfo.icon}</div>
      </div>
      <div class="tcg-frame-art" style="border-color:${elInfo.color}99;"></div>
      <div class="tcg-frame-name" title="${card.name}">${card.name}</div>
      <div class="tcg-frame-desc">${card.shortText}</div>
    `;

    const artBox = frame.querySelector('.tcg-frame-art');
    const sources = resolveCardImageSources(card);
    attachFallbackImage(artBox, sources, card, 'art');

    wrap.appendChild(frame);

    if (card.type === 'criatura' || card.type === 'sintese') {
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
    // 24 Cartas Mitológicas Base com moldura completa em PNG + pergaminho limpo
    const sources = resolveCardImageSources(card);
    attachFallbackImage(wrap, sources, card, 'full');

    const parchment = document.createElement('div');
    parchment.className = 'tcg-parchment-text';
    parchment.textContent = card.shortText;
    wrap.appendChild(parchment);

    if (card.type === 'pilar') {
      const costBadge = document.createElement('div');
      costBadge.className = 'tcg-cost-override';
      costBadge.textContent = '0';
      wrap.appendChild(costBadge);
    } else if (displayCost !== card.cost) {
      const costBadge = document.createElement('div');
      costBadge.className = `tcg-cost-override ${displayCost < card.cost ? 'discounted' : ''}`;
      costBadge.textContent = displayCost;
      wrap.appendChild(costBadge);
    }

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

  // Barra de Status em campo
  const statusChips = [];
  if (upg > 0 && (card.type === 'criatura' || card.type === 'sintese')) {
    statusChips.push(`<span class="status-chip upgrade">★ Nv.${upg}</span>`);
  }
  if (instance) {
    if (instance.submerged) statusChips.push('<span class="status-chip submerged">🌊 Paralisada</span>');
    else if (instance.summoningSick) statusChips.push('<span class="status-chip sick">💤 Entrou</span>');
    else if (instance.canAttack && (instance.attacksDone || 0) === 0) statusChips.push('<span class="status-chip ready">⚔️ Pronta</span>');

    if (instance.returnToOwnerAtEndOfTurn) statusChips.push('<span class="status-chip" style="border-color:#ec4899;">🥀 Seduzida</span>');
    if (instance.rebirthReady) statusChips.push('<span class="status-chip">🌿 Renasce</span>');
    if (instance.deathtouch) statusChips.push('<span class="status-chip">💀 Toque</span>');
    if (instance.soberano) statusChips.push('<span class="status-chip upgrade">👑 Soberano</span>');
    if (instance.paralyzeAttacker) statusChips.push('<span class="status-chip">🦥 Defensor</span>');
    if (instance.evasaoReady) statusChips.push('<span class="status-chip">🌪️ Evasão</span>');
    if (instance.muralha > 0) statusChips.push(`<span class="status-chip">🪨 M${instance.muralha}</span>`);
    if (instance.egide > 0) statusChips.push(`<span class="status-chip">✨ E${instance.egide}</span>`);
    if (instance.dreno > 0) statusChips.push(`<span class="status-chip">🌑 D${instance.dreno}</span>`);
    if (instance.furiaOnDamage > 0) statusChips.push('<span class="status-chip">💢 Fúria</span>');
  }

  if (statusChips.length > 0) {
    const bar = document.createElement('div');
    bar.className = 'tcg-status-bar';
    bar.innerHTML = statusChips.slice(0, 4).join('');
    wrap.appendChild(bar);
  }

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

function attachFallbackImage(container, sources, card, mode) {
  let idx = 0;
  const img = document.createElement('img');
  img.alt = card.name;
  img.loading = 'lazy';
  if (mode === 'full') img.className = 'tcg-card-full-img';
  else if (mode === 'printed') img.className = 'tcg-card-printed-img';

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

export function openCardInspectModal(card, instance = null) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const elInfo = ELEMENTS[card.element] || ELEMENTS.hibrido;
  const upg = instance ? (instance.upgradeLvl || 0) : getCardUpgradeLevel(card.id);
  const stats = getCardStatsWithUpgrade(card, upg);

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
          <span class="mini-badge">${TYPE_LABELS[card.type] || card.type}</span>
          <span class="mini-badge">Custo: ${card.cost}</span>
          ${card.set === 'expansion' ? '<span class="mini-badge" style="border-color:#c084fc; color:#e9d5ff;">Expansão v2.0</span>' : ''}
          ${card.legendary ? '<span class="mini-badge" style="border-color:#facc15; color:#fef08a;">★ Lendária</span>' : ''}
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
          <b>${elInfo.archetype || ''}:</b> ${elInfo.identity}
          ${elInfo.weakness ? `<br><span style="color:#fca5a5;">Fraqueza:</span> ${elInfo.weakness}` : ''}
        </div>
      </div>
    </div>
  `;

  backdrop.appendChild(box);
  modalRoot.innerHTML = '';
  modalRoot.appendChild(backdrop);

  box.querySelector('#inspect-card-mount').appendChild(
    createCardElement(card, { width: 228, instance, upgradeLvl: upg })
  );

  const close = () => { modalRoot.innerHTML = ''; };
  box.querySelector('#close-inspect-modal').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
}
