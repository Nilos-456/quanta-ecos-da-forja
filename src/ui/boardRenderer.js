// ============================================================================
// Quanta: Ecos da Forja v2.0 — Arena Full-Viewport (100% na Tela, Sem Rolagem)
// ============================================================================
import {
  CARDS_DB,
  DECK_PRESETS,
  ELEMENT_ORDER,
  ELEMENTS,
  SYNTHESIS_CARDS,
  WEATHERS,
  createDefaultDeck,
  isConvergenceEnabled,
  loadActiveDeck,
  loadProgress,
  saveActiveDeck,
  saveProgress,
  setConvergenceEnabled
} from '../data/cards.js';
import {
  CONVERGENCE_THRESHOLD,
  FATIGUE_PILLAR_LIMIT,
  GameEngine,
  MAX_BOARD,
  MAX_HAND
} from '../engine/gameEngine.js';
import { runEnemyTurn } from '../engine/ai.js';
import { sound } from '../engine/audio.js';
import { createCardElement, openCardInspectModal } from './cardRenderer.js';

const WEATHER_CLASSES = Object.keys(WEATHERS).map((k) => `weather-${k}`);

export class ArenaController {
  constructor({ onProgressChange = () => {} } = {}) {
    this.onProgressChange = onProgressChange;
    this.engine = null;
    this.currentBoss = null;
    this.selectedAttackerUid = null;
    this.sacrificeMode = false;
    this.mulliganMode = false;
    this.mulliganSelected = new Set();
    this.enemyBusy = false;
    this.rewardGranted = false;
    this.sideRefTab = 'weather'; // 'weather' | 'synth'
    this.convergenceEnabled = isConvergenceEnabled();
  }

  startMatch({ boss = null, playerDeck = null, enemyDeck = null } = {}) {
    this.currentBoss = boss;
    this.selectedAttackerUid = null;
    this.sacrificeMode = false;
    this.mulliganMode = false;
    this.mulliganSelected.clear();
    this.enemyBusy = false;
    this.rewardGranted = false;

    const pDeck = playerDeck || loadActiveDeck();
    const eDeck = enemyDeck || (boss ? boss.deck : this.pickRandomOpponentDeck());

    this.engine = new GameEngine({
      playerDeck: pDeck,
      enemyDeck: eDeck,
      boss,
      useUpgrades: true,
      convergenceEnabled: this.convergenceEnabled,
      onEvent: (ev) => this.handleEngineEvent(ev)
    });

    this.render();
  }

  pickRandomOpponentDeck() {
    const pick = DECK_PRESETS[Math.floor(Math.random() * DECK_PRESETS.length)];
    return pick ? pick.cards : createDefaultDeck();
  }

  ensureMatch() {
    if (!this.engine) this.startMatch();
  }

  handleEngineEvent(ev) {
    switch (ev.type) {
      case 'pillar':
        sound.playPillar();
        this.showToast(`${ELEMENTS[ev.element].icon} +1 Pilar de ${ELEMENTS[ev.element].name}`, 'info');
        break;
      case 'summon':
        sound.playSummon();
        break;
      case 'permanent':
        sound.playAbility();
        this.showToast(`🏛️ Permanente: ${ev.card.name}`, 'weather');
        break;
      case 'attack':
        sound.playAttack();
        break;
      case 'damage':
        sound.playDamage();
        this.showToast(`💥 -${ev.amount} HP (${ev.side === 'player' ? 'Você' : 'Oponente'})`, 'damage');
        break;
      case 'heal':
        sound.playHeal();
        this.showToast(`💚 +${ev.amount} HP (${ev.side === 'player' ? 'Você' : 'Oponente'})`, 'heal');
        break;
      case 'ability':
        sound.playAbility();
        break;
      case 'weather': {
        sound.playWeather();
        const w = WEATHERS[ev.weatherId];
        this.showToast(`${w.icon} CLIMA: ${w.name.toUpperCase()}!`, 'weather');
        break;
      }
      case 'convergenceWarning': {
        sound.playWeather();
        const el = ELEMENTS[ev.element];
        const who = ev.side === 'player' ? 'VOCÊ' : 'OPONENTE';
        this.showToast(`⚠️ CONVERGÊNCIA (${who}): ${ev.amount}${el.icon} — 1 turno restante!`, 'synthesis');
        break;
      }
      case 'synthesis':
        sound.playSynthesis();
        this.showToast(`⚜️ SÍNTESE: ${ev.creature.name}!`, 'synthesis');
        break;
      case 'echoSet':
      case 'echoTrigger':
        sound.playEcho();
        if (ev.type === 'echoTrigger') this.showToast(`🔮 ECO: ${ev.card.name}!`, 'weather');
        break;
      case 'turnStart':
        sound.playTurn();
        break;
      case 'gameOver':
        this.handleGameOver(ev);
        break;
    }
  }

  handleGameOver({ winner, reason }) {
    const prog = loadProgress();
    let reward = 0;

    if (!this.rewardGranted) {
      this.rewardGranted = true;
      if (winner === 'player') {
        sound.playVictory();
        prog.wins += 1;
        reward = this.currentBoss ? this.currentBoss.rewardEletros : 75;
        prog.eletros += reward;
        if (this.currentBoss && !prog.defeatedBosses.includes(this.currentBoss.id)) {
          prog.defeatedBosses.push(this.currentBoss.id);
        }
      } else {
        sound.playDefeat();
        prog.losses += 1;
        reward = 20;
        prog.eletros += reward;
      }
      saveProgress(prog);
      this.onProgressChange(prog);
    }

    setTimeout(() => this.openGameOverModal(winner, reason, reward), 420);
  }

  showToast(text, kind = '') {
    const layer = document.getElementById('fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `fx-toast ${kind}`;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1950);
  }

  updateWeatherBodyClass() {
    document.body.classList.remove(...WEATHER_CLASSES);
    const w = this.engine?.state.weather;
    if (w) document.body.classList.add(`weather-${w.id}`);
  }

  getVisibleElementsForSide(s) {
    const set = new Set();
    for (const el of ELEMENT_ORDER) {
      if ((s.quanta[el] || 0) > 0 || (s.pillars[el] || 0) > 0) set.add(el);
    }
    for (const h of s.hand) {
      const c = CARDS_DB[h.cardId];
      if (c && ELEMENT_ORDER.includes(c.element)) set.add(c.element);
    }
    if (set.size === 0) {
      for (const el of this.engine.state.activeElements || []) set.add(el);
    }
    return ELEMENT_ORDER.filter((el) => set.has(el));
  }

  getActiveConvergenceAlert() {
    if (!this.engine?.convergenceEnabled) return null;
    for (const side of ['enemy', 'player']) {
      const s = this.engine.state.sides[side];
      for (const el of ELEMENT_ORDER) {
        if ((s.convergence[el] || 0) >= 1 && (s.quanta[el] || 0) >= CONVERGENCE_THRESHOLD) {
          return { side, el, amount: s.quanta[el], name: s.name };
        }
      }
    }
    return null;
  }

  render() {
    const container = document.getElementById('view-arena');
    if (!container || !this.engine) return;
    this.updateWeatherBodyClass();

    const st = this.engine.state;
    const player = st.sides.player;
    const enemy = st.sides.enemy;
    const isPlayerTurn = st.activeSide === 'player' && !st.winner && !this.enemyBusy;
    const availableSynth = isPlayerTurn ? this.engine.getAvailableSyntheses('player') : [];
    const synthIngredientIds = new Set(availableSynth.flatMap((s) => s.ingredients));
    const readyAttackers = player.board.filter((c) => this.engine.canCreatureAttackNow('player', c));
    const convAlert = this.getActiveConvergenceAlert();

    container.innerHTML = `
      <div class="arena-grid">
        <div class="battlefield-wrap">
          <!-- ENEMY HUD (COMPACTO) -->
          <div class="hud-bar enemy-hud ${this.selectedAttackerUid ? 'hero-targetable' : ''}" id="enemy-hero-hud">
            ${this.renderHeroIdentity('enemy', enemy)}
            ${this.renderQuantaStrip(enemy)}
            <div class="hud-meta">
              <span title="Cartas na mão do oponente">🃏<b>${enemy.hand.length}</b></span>
              <span title="Cartas no deck do oponente">📚<b>${enemy.deck.length}</b></span>
              ${this.selectedAttackerUid ? `<button class="btn btn-danger btn-sm" id="btn-attack-hero">🎯 Atacar Herói</button>` : ''}
            </div>
          </div>

          <!-- BATTLEFIELD CENTER (FLEX 1 — CABE 100% NA TELA) -->
          <div class="arena-center">
            <div class="board-row" id="enemy-board-row"></div>

            <div class="arena-divider">
              ${this.renderWeatherBanner(st)}
              ${convAlert ? `
                <div class="convergence-alert">
                  ⚠️ CONVERGÊNCIA: ${convAlert.side === 'player' ? 'Você' : 'Oponente'} (${convAlert.amount}${ELEMENTS[convAlert.el].icon}) — 1 turno!
                </div>
              ` : ''}
              <div style="display:flex; align-items:center; gap:6px;">
                ${this.selectedAttackerUid ? `
                  <button class="btn btn-danger btn-sm" id="btn-attack-hero-bar">🎯 Atacar Herói</button>
                  <button class="btn btn-ghost btn-sm" id="btn-cancel-attack">✕</button>
                ` : ''}
                <div class="turn-indicator ${isPlayerTurn ? '' : 'enemy-turn'}">
                  T${st.turn} • ${st.winner ? (st.winner === 'player' ? '🏆 Vitória' : '💀 Derrota') : (isPlayerTurn ? 'Seu Turno' : 'IA jogando...')}
                </div>
              </div>
            </div>

            <div class="board-row" id="player-board-row"></div>
          </div>

          <!-- PLAYER HUD (COMPACTO) -->
          <div class="hud-bar player-hud">
            ${this.renderHeroIdentity('player', player)}
            ${this.renderQuantaStrip(player)}
            <div class="hud-meta">
              <span title="Mão">🃏<b>${player.hand.length}/${MAX_HAND}</b></span>
              <span title="Deck">📚<b>${player.deck.length}</b></span>
              <span title="Campo">⚔️<b>${player.board.length}/${MAX_BOARD}</b></span>
            </div>
          </div>

          <!-- PLAYER HAND + AÇÕES NO DOCK INFERIOR (SEM ROLAGEM) -->
          <div class="hand-dock">
            <div class="hand-toolbar">
              <div class="action-group">
                ${st.mulliganAvailable && isPlayerTurn ? `
                  <button class="btn btn-sm ${this.mulliganMode ? 'btn-primary' : 'btn-ghost'}" id="btn-mulligan-toggle">
                    🔄 ${this.mulliganMode ? `Confirmar (${this.mulliganSelected.size}/2)` : 'Mulligan T1'}
                  </button>
                ` : ''}

                <button class="btn btn-sm ${this.sacrificeMode ? 'btn-danger' : 'btn-ghost'}" id="btn-sacrifice-mode"
                  ${!isPlayerTurn || player.sacrificedThisTurn || player.hand.length === 0 ? 'disabled' : ''}>
                  🔥 ${this.sacrificeMode ? 'Cancelar Sacrifício' : (player.sacrificedThisTurn ? 'Sacrifício Usado' : 'Sacrificar → +1 Pilar')}
                </button>

                ${availableSynth.length > 0 ? `
                  <button class="btn btn-sm btn-gold pulse-gold" id="btn-open-synth">
                    ⚜️ Síntese (${availableSynth.length})
                  </button>
                ` : `
                  <button class="btn btn-sm btn-ghost" id="btn-open-synth">⚜️ Sínteses</button>
                `}

                <span class="hand-hint">
                  ${this.mulliganMode
                    ? '<b style="color:#38bdf8;">Selecione até 2 cartas para trocar</b>'
                    : this.sacrificeMode
                      ? '<b style="color:#fb923c;">Clique numa carta para converter em +1 Pilar</b>'
                      : st.lastPlayedElement
                        ? `Último: ${ELEMENTS[st.lastPlayedElement].icon} ${ELEMENTS[st.lastPlayedElement].name}`
                        : 'Passe o mouse na carta p/ ampliar • Clique p/ jogar'}
                </span>
              </div>

              <div class="action-group">
                <button class="btn btn-gold btn-sm" id="btn-end-turn" ${!isPlayerTurn ? 'disabled' : ''}>
                  ${readyAttackers.length > 0 ? `⚔️ Atacar (${readyAttackers.length}) & Encerrar Turno` : '⏭️ Encerrar Turno'}
                </button>
              </div>
            </div>

            <div class="hand-cards ${player.hand.length >= 7 ? 'crowded' : ''}" id="player-hand-cards"></div>
          </div>
        </div>

        <!-- PAINEL LATERAL COMPACTO (CONTROLES + LOG + CLIMAS/SÍNTESES) -->
        <aside class="side-panel">
          <div class="panel-card" style="display:flex; flex-direction:column; gap:6px;">
            <select id="quick-deck-select" class="input-field" style="padding:5px 8px; font-size:0.74rem;" title="Trocar arquétipo e iniciar novo duelo">
              <option value="">🎴 Trocar Arquétipo de Deck...</option>
              ${DECK_PRESETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('')}
            </select>
            <div style="display:flex; gap:5px;">
              <button class="btn btn-ghost btn-sm" id="btn-toggle-convergence" style="flex:1; font-size:0.7rem;" title="Vitória alternativa ao manter 40+ Quanta em 1 elemento por 2 turnos seguidos">
                ✨ Conv. ${this.convergenceEnabled ? `ON (${CONVERGENCE_THRESHOLD}Q)` : 'OFF'}
              </button>
              <button class="btn btn-ghost btn-sm" id="btn-restart-duel" title="Reiniciar partida">🔄 Novo</button>
            </div>
          </div>

          <div class="panel-card log-panel">
            <div class="panel-title">
              <span>📜 Combate</span>
              <span style="font-size:0.7rem; color:#9ca3af;">Turno ${st.turn}</span>
            </div>
            <div class="combat-log" id="combat-log">
              ${st.log.map((l) => `<div class="log-entry ${l.kind}">[T${l.turn}] ${l.text}</div>`).join('')}
            </div>
          </div>

          <div class="panel-card ref-panel">
            <div class="mini-tabs">
              <button class="mini-tab ${this.sideRefTab === 'weather' ? 'active' : ''}" data-reftab="weather">🌦️ Climas (8)</button>
              <button class="mini-tab ${this.sideRefTab === 'synth' ? 'active' : ''}" data-reftab="synth">⚜️ Sínteses (3)</button>
            </div>
            <div class="ref-scroll">
              ${this.sideRefTab === 'weather'
                ? Object.values(WEATHERS).map((w) => {
                    const active = st.weather?.id === w.id;
                    return `<div style="margin-bottom:4px; ${active ? 'color:#fde68a; font-weight:700;' : ''}">${w.icon} <b>${w.name}</b> (${ELEMENTS[w.combo[0]].icon}+${ELEMENTS[w.combo[1]].icon}): ${w.desc}</div>`;
                  }).join('')
                : SYNTHESIS_CARDS.map((s) => {
                    const has1 = player.hand.some((h) => h.cardId === s.ingredients[0]);
                    const has2 = player.hand.some((h) => h.cardId === s.ingredients[1]);
                    const ready = availableSynth.some((a) => a.id === s.id);
                    return `
                      <div class="recipe-mini ${ready ? 'ready' : ''}">
                        <div style="font-weight:700; color:#fde68a;">${s.name} (${s.atk}/${s.hp})</div>
                        <div>
                          <span style="color:${has1 ? '#4ade80' : '#9ca3af'};">${has1 ? '✓' : '○'} ${CARDS_DB[s.ingredients[0]].name}</span> +
                          <span style="color:${has2 ? '#4ade80' : '#9ca3af'};">${has2 ? '✓' : '○'} ${CARDS_DB[s.ingredients[1]].name}</span>
                        </div>
                      </div>
                    `;
                  }).join('')
              }
            </div>
          </div>
        </aside>
      </div>
    `;

    this.mountBoardRows(isPlayerTurn);
    this.mountPlayerHand(isPlayerTurn, synthIngredientIds);
    this.bindArenaControls(isPlayerTurn, availableSynth);
  }

  renderHeroIdentity(side, s) {
    const pct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
    const muralha = this.engine.getTotalMuralha(side);
    const egide = this.engine.getTotalEgide(side);
    const echoCard = s.echo ? CARDS_DB[s.echo.cardId] : null;
    const isEclipse = this.engine.state.weather?.id === 'eclipse';

    return `
      <div class="hero-identity">
        <div class="hero-name-row">
          <span class="hero-name" title="${s.name}">${side === 'enemy' ? '👑' : '🛡️'} ${s.name}</span>
        </div>
        <div class="hp-bar-track">
          <div class="hp-bar-fill ${pct <= 30 ? 'low' : ''}" style="width:${pct}%"></div>
          <div class="hp-bar-text">${s.hp} / ${s.maxHp} HP</div>
        </div>
        <div class="hero-badges">
          ${s.burn > 0 ? `<span class="mini-badge burn">🔥 ${s.burn}</span>` : ''}
          ${muralha > 0 ? `<span class="mini-badge muralha">🪨 M${muralha}</span>` : ''}
          ${egide.absorb > 0 ? `<span class="mini-badge egide">✨ E${egide.absorb}</span>` : ''}
          ${s.taxThisTurn > 0 ? `<span class="mini-badge burn">💰 +${s.taxThisTurn}</span>` : ''}
          ${isEclipse && s.board.some((c) => c.muralha > 0 || c.egide > 0) ? `<span class="mini-badge" style="color:#d8b4fe;">🌘 Pausado</span>` : ''}
          ${s.echo ? `<span class="mini-badge echo" title="${side === 'player' ? echoCard.effect : 'Eco oculto do oponente'}">🔮 ${side === 'player' ? echoCard.name : 'Eco'}</span>` : ''}
          ${s.permanents.map((p) => `<button class="perm-pill" data-inspect-perm="${p.cardId}" title="${CARDS_DB[p.cardId]?.effect}">🏛️${ELEMENTS[p.element].icon}</button>`).join('')}
        </div>
      </div>
    `;
  }

  renderQuantaStrip(s) {
    const visibleEls = this.getVisibleElementsForSide(s);
    return `
      <div class="quanta-strip">
        ${visibleEls.map((el) => {
          const info = ELEMENTS[el];
          const q = s.quanta[el] || 0;
          const p = s.pillars[el] || 0;
          const fatigue = p > FATIGUE_PILLAR_LIMIT;
          const conv = this.engine.convergenceEnabled && q >= CONVERGENCE_THRESHOLD;
          return `
            <div class="quanta-cell ${fatigue ? 'fatigue' : ''} ${conv ? 'convergence' : ''}"
                 title="${info.name}: ${q} Quanta | ${p} Pilares${fatigue ? ' (FADIGA: -' + (p - FATIGUE_PILLAR_LIMIT) + ' HP/turno!)' : ''}${conv ? ' (CONVERGÊNCIA ATIVA!)' : ''}">
              <div class="quanta-val" style="color:${info.light}">
                <span>${info.icon}</span><span>${q}</span>
              </div>
              <div class="pillar-sub">🏛️${p}${fatigue ? '⚠️' : ''}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderWeatherBanner(st) {
    if (st.weather) {
      const w = WEATHERS[st.weather.id];
      return `
        <div class="weather-pill" style="color:${w.color}">
          <span>${w.icon} <b>${w.name}</b> (${st.weather.turnsLeft}t)</span>
          <span style="font-weight:400; color:#cbd5e1; font-size:0.72rem;">— ${w.desc}</span>
        </div>
      `;
    }
    return `
      <div class="weather-pill" style="color:#9ca3af;">
        <span>🌤️ Clima: <b>Estável</b></span>
        <span style="font-weight:400; font-size:0.71rem;">— Combine elementos em sequência p/ Clima</span>
      </div>
    `;
  }

  mountBoardRows(isPlayerTurn) {
    const enemyRow = document.getElementById('enemy-board-row');
    const playerRow = document.getElementById('player-board-row');
    if (!enemyRow || !playerRow) return;

    const enemyBoard = this.engine.state.sides.enemy.board;
    const playerBoard = this.engine.state.sides.player.board;

    for (let i = 0; i < MAX_BOARD; i++) {
      const c = enemyBoard[i];
      if (!c) {
        const empty = document.createElement('div');
        empty.className = 'board-slot-empty';
        empty.textContent = 'Slot Inimigo';
        enemyRow.appendChild(empty);
        continue;
      }
      const slot = document.createElement('div');
      slot.className = 'creature-slot';
      const card = CARDS_DB[c.cardId];
      const effAtk = this.engine.getCreatureEffectiveAtk(c, 'enemy');
      const isTargetable = Boolean(this.selectedAttackerUid && isPlayerTurn);

      const cardEl = createCardElement(card, {
        width: 108,
        instance: c,
        effectiveAtk: effAtk,
        extraClasses: isTargetable ? ['targetable'] : [],
        onInspect: (cd, inst) => openCardInspectModal(cd, inst),
        onClick: () => {
          if (this.selectedAttackerUid && isPlayerTurn) {
            this.engine.attackCreature('player', this.selectedAttackerUid, c.uid);
            this.selectedAttackerUid = null;
            this.render();
          } else {
            openCardInspectModal(card, c);
          }
        }
      });
      slot.appendChild(cardEl);
      enemyRow.appendChild(slot);
    }

    for (let i = 0; i < MAX_BOARD; i++) {
      const c = playerBoard[i];
      if (!c) {
        const empty = document.createElement('div');
        empty.className = 'board-slot-empty';
        empty.textContent = 'Seu Campo';
        playerRow.appendChild(empty);
        continue;
      }
      const slot = document.createElement('div');
      slot.className = 'creature-slot';
      const card = CARDS_DB[c.cardId];
      const effAtk = this.engine.getCreatureEffectiveAtk(c, 'player');
      const ready = isPlayerTurn && this.engine.canCreatureAttackNow('player', c);
      const isSelected = this.selectedAttackerUid === c.uid;

      const classes = [];
      if (isSelected) classes.push('selected-card');
      else if (ready) classes.push('can-attack');

      const cardEl = createCardElement(card, {
        width: 108,
        instance: c,
        effectiveAtk: effAtk,
        extraClasses: classes,
        onInspect: (cd, inst) => openCardInspectModal(cd, inst),
        onClick: () => {
          if (!isPlayerTurn) return;
          if (!ready) {
            this.showToast(c.submerged ? '🌊 Criatura Paralisada!' : (c.summoningSick ? '💤 Aguarde o próximo turno.' : 'Não pode atacar agora.'));
            return;
          }
          sound.playClick();
          this.selectedAttackerUid = isSelected ? null : c.uid;
          this.sacrificeMode = false;
          this.render();
        }
      });
      slot.appendChild(cardEl);

      if (c.activeAbility) {
        const ab = c.activeAbility;
        const cost = this.engine.getEffectiveAbilityCost(ab);
        const canAfford = (this.engine.state.sides.player.quanta[ab.costElement] || 0) >= cost;
        const needsEnemy = ab.type === 'submergeEnemy' && enemyBoard.length === 0;
        const canUse = isPlayerTurn && !c.abilityUsed && canAfford && !needsEnemy;

        const actions = document.createElement('div');
        actions.className = 'creature-actions';
        const abBtn = document.createElement('button');
        abBtn.className = `btn btn-sm ${canUse ? 'btn-primary' : 'btn-ghost'}`;
        abBtn.disabled = !canUse;
        abBtn.title = `${ab.name}: ${ab.desc}`;
        abBtn.textContent = c.abilityUsed ? '⚡ Usada' : `⚡ ${cost}${ELEMENTS[ab.costElement].icon}`;
        abBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = this.engine.useActiveAbility('player', c.uid);
          if (!res.ok) this.showToast(res.reason, 'damage');
          this.render();
        });
        actions.appendChild(abBtn);
        slot.appendChild(actions);
      }

      playerRow.appendChild(slot);
    }
  }

  mountPlayerHand(isPlayerTurn, synthIngredientIds) {
    const handEl = document.getElementById('player-hand-cards');
    if (!handEl) return;

    const hand = this.engine.state.sides.player.hand;
    if (hand.length === 0) {
      handEl.innerHTML = `<div style="margin:auto; color:#6b7280; font-size:0.82rem;">Sua mão está vazia.</div>`;
      return;
    }

    for (const item of hand) {
      const card = CARDS_DB[item.cardId];
      const check = this.engine.canPlayCard('player', item.uid);
      const effCost = this.engine.getEffectiveCardCost(card, 'player', item);
      const isSynthIng = synthIngredientIds.has(card.id);

      const classes = [];
      if (this.mulliganMode) {
        if (this.mulliganSelected.has(item.uid)) classes.push('selected-card');
        else classes.push('playable');
      } else if (this.sacrificeMode && isPlayerTurn) {
        classes.push('sacrifice-target');
      } else {
        if (check.ok && isPlayerTurn) classes.push('playable');
        else classes.push('dimmed');
        if (isSynthIng) classes.push('synth-ingredient');
      }

      const wrap = document.createElement('div');
      wrap.className = 'hand-card-wrap';

      const cardEl = createCardElement(card, {
        width: 112,
        effectiveCost: effCost,
        extraClasses: classes,
        onInspect: (cd) => openCardInspectModal(cd),
        onClick: () => {
          if (!isPlayerTurn) return;
          if (this.mulliganMode) {
            sound.playClick();
            if (this.mulliganSelected.has(item.uid)) this.mulliganSelected.delete(item.uid);
            else if (this.mulliganSelected.size < 2) this.mulliganSelected.add(item.uid);
            this.render();
            return;
          }
          if (this.sacrificeMode) {
            const res = this.engine.sacrificeForPillar('player', item.uid);
            this.sacrificeMode = false;
            if (!res.ok) this.showToast(res.reason, 'damage');
            this.render();
            return;
          }
          if (check.ok) {
            this.selectedAttackerUid = null;
            this.engine.playCard('player', item.uid);
            this.render();
          } else {
            this.showToast(check.reason, 'damage');
          }
        }
      });

      wrap.appendChild(cardEl);
      handEl.appendChild(wrap);
    }
  }

  bindArenaControls(isPlayerTurn, availableSynth) {
    document.querySelectorAll('[data-inspect-perm]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = CARDS_DB[btn.dataset.inspectPerm];
        if (card) openCardInspectModal(card);
      });
    });

    document.querySelectorAll('[data-reftab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.sideRefTab = btn.dataset.reftab;
        this.render();
      });
    });

    document.getElementById('btn-toggle-convergence')?.addEventListener('click', () => {
      sound.playClick();
      this.convergenceEnabled = !this.convergenceEnabled;
      setConvergenceEnabled(this.convergenceEnabled);
      if (this.engine) this.engine.convergenceEnabled = this.convergenceEnabled;
      this.showToast(
        this.convergenceEnabled
          ? `✨ Convergência ATIVADA (${CONVERGENCE_THRESHOLD}+ Quanta por 2 turnos)`
          : '✨ Convergência DESATIVADA (apenas HP / Exaustão)',
        'info'
      );
      this.render();
    });

    document.getElementById('btn-mulligan-toggle')?.addEventListener('click', () => {
      if (!isPlayerTurn) return;
      sound.playClick();
      if (this.mulliganMode) {
        this.engine.performMulligan([...this.mulliganSelected]);
        this.mulliganMode = false;
        this.mulliganSelected.clear();
      } else {
        this.mulliganMode = true;
        this.sacrificeMode = false;
      }
      this.render();
    });

    document.getElementById('quick-deck-select')?.addEventListener('change', (e) => {
      const preset = DECK_PRESETS.find((p) => p.id === e.target.value);
      if (!preset) return;
      sound.playSynthesis();
      saveActiveDeck(preset.cards);
      this.startMatch({ playerDeck: preset.cards });
      this.showToast(`🎴 Deck carregado: ${preset.name}`, 'info');
    });

    document.getElementById('btn-end-turn')?.addEventListener('click', async () => {
      if (!isPlayerTurn) return;
      this.selectedAttackerUid = null;
      this.sacrificeMode = false;
      this.mulliganMode = false;
      this.engine.endTurn(true);
      this.render();

      if (!this.engine.state.winner && this.engine.state.activeSide === 'enemy') {
        this.enemyBusy = true;
        this.render();
        await runEnemyTurn(this.engine, () => this.render());
        this.enemyBusy = false;
        this.render();
      }
    });

    document.getElementById('btn-sacrifice-mode')?.addEventListener('click', () => {
      if (!isPlayerTurn) return;
      sound.playClick();
      this.sacrificeMode = !this.sacrificeMode;
      this.mulliganMode = false;
      this.selectedAttackerUid = null;
      this.render();
    });

    const attackHeroHandler = () => {
      if (!this.selectedAttackerUid || !isPlayerTurn) return;
      this.engine.attackHero('player', this.selectedAttackerUid);
      this.selectedAttackerUid = null;
      this.render();
    };

    document.getElementById('btn-attack-hero')?.addEventListener('click', (e) => {
      e.stopPropagation();
      attackHeroHandler();
    });
    document.getElementById('btn-attack-hero-bar')?.addEventListener('click', attackHeroHandler);
    document.getElementById('enemy-hero-hud')?.addEventListener('click', () => {
      if (this.selectedAttackerUid && isPlayerTurn) attackHeroHandler();
    });

    document.getElementById('btn-cancel-attack')?.addEventListener('click', () => {
      this.selectedAttackerUid = null;
      this.render();
    });

    document.getElementById('btn-open-synth')?.addEventListener('click', () => {
      sound.playClick();
      this.openSynthesisModal(availableSynth, isPlayerTurn);
    });

    document.getElementById('btn-restart-duel')?.addEventListener('click', () => {
      sound.playClick();
      this.startMatch({ boss: this.currentBoss });
    });
  }

  openSynthesisModal(availableSynth, isPlayerTurn) {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const box = document.createElement('div');
    box.className = 'modal-box';
    box.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">⚜️ Forja de Síntese na Mão</h2>
        <button class="icon-btn" id="close-synth-modal">✕</button>
      </div>
      <p style="font-size:0.84rem; color:#cbd5e1; margin-bottom:14px;">
        Tenha os <b>2 ingredientes</b> na mão + <b>2 Quanta totais</b> e 1 slot livre no campo para fundir uma Criatura Híbrida Lendária.
      </p>
      <div id="synth-list" style="display:flex; flex-direction:column; gap:12px;"></div>
    `;

    const list = box.querySelector('#synth-list');
    const hand = this.engine.state.sides.player.hand;

    for (const syn of SYNTHESIS_CARDS) {
      const canForge = isPlayerTurn && availableSynth.some((a) => a.id === syn.id);
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; gap:14px; align-items:center; padding:12px; border-radius:12px; background:rgba(255,255,255,0.04); border:1px solid ' + (canForge ? '#facc15' : 'rgba(255,255,255,0.1)');

      const preview = createCardElement(syn, { width: 112 });
      const info = document.createElement('div');
      info.style.cssText = 'flex:1; display:flex; flex-direction:column; gap:6px; font-size:0.84rem;';
      const ingHtml = syn.ingredients.map((id) => {
        const has = hand.some((h) => h.cardId === id);
        return `<span class="mini-badge" style="border-color:${has ? '#4ade80' : '#475569'}; color:${has ? '#bbf7d0' : '#9ca3af'};">${has ? '✓' : '○'} ${CARDS_DB[id].name}</span>`;
      }).join(' + ');

      info.innerHTML = `
        <div style="font-family:var(--font-display); font-size:1rem; color:#fde68a;">${syn.name} (${syn.atk}/${syn.hp})</div>
        <div>${syn.effect}</div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">${ingHtml}</div>
      `;

      const btn = document.createElement('button');
      btn.className = `btn ${canForge ? 'btn-gold pulse-gold' : 'btn-ghost'}`;
      btn.disabled = !canForge;
      btn.textContent = canForge ? '⚜️ Fundir Agora!' : 'Ingredientes Insuficientes';
      btn.addEventListener('click', () => {
        const res = this.engine.performSynthesis('player', syn.id);
        modalRoot.innerHTML = '';
        if (!res.ok) this.showToast(res.reason, 'damage');
        this.render();
      });

      info.appendChild(btn);
      row.append(preview, info);
      list.appendChild(row);
    }

    backdrop.appendChild(box);
    modalRoot.innerHTML = '';
    modalRoot.appendChild(backdrop);

    const close = () => { modalRoot.innerHTML = ''; };
    box.querySelector('#close-synth-modal').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  }

  openGameOverModal(winner, reason, reward) {
    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) return;

    const isWin = winner === 'player';
    const quote = this.currentBoss ? (isWin ? this.currentBoss.victoryQuote : this.currentBoss.defeatQuote) : '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const box = document.createElement('div');
    box.className = 'modal-box';
    box.style.maxWidth = '460px';
    box.style.textAlign = 'center';
    box.innerHTML = `
      <div style="font-size:3rem; margin-bottom:6px;">${isWin ? '🏆' : '💀'}</div>
      <h2 class="modal-title" style="font-size:1.5rem; margin-bottom:8px;">
        ${isWin ? 'Vitória na Forja!' : 'Derrota na Arena'}
      </h2>
      <p style="color:#d1d5db; margin-bottom:10px;">${reason}</p>
      ${quote ? `<p style="font-style:italic; color:#fde68a; margin-bottom:12px;">"${quote}"</p>` : ''}
      <div class="pill-stat" style="display:inline-flex; margin-bottom:18px;">
        ⚡ +${reward} Eletros recebidos!
      </div>
      <div style="display:flex; gap:10px; justify-content:center;">
        <button class="btn btn-gold" id="btn-rematch">⚔️ Revanche</button>
        <button class="btn btn-ghost" id="btn-close-over">Fechar</button>
      </div>
    `;

    backdrop.appendChild(box);
    modalRoot.innerHTML = '';
    modalRoot.appendChild(backdrop);

    box.querySelector('#btn-rematch').addEventListener('click', () => {
      modalRoot.innerHTML = '';
      this.startMatch({ boss: this.currentBoss });
    });
    box.querySelector('#btn-close-over').addEventListener('click', () => { modalRoot.innerHTML = ''; });
  }
}
