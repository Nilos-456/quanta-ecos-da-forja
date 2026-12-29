// ============================================================================
// Quanta: Ecos da Forja — Arena de Duelo (UI Interativa & Combate)
// ============================================================================
import {
  CARDS_DB,
  ELEMENT_ORDER,
  ELEMENTS,
  SYNTHESIS_CARDS,
  WEATHERS,
  createDefaultDeck,
  loadActiveDeck,
  loadProgress,
  saveProgress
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

export class ArenaController {
  constructor({ onProgressChange = () => {} } = {}) {
    this.onProgressChange = onProgressChange;
    this.engine = null;
    this.currentBoss = null;
    this.selectedHandUid = null;
    this.selectedAttackerUid = null;
    this.sacrificeMode = false;
    this.enemyBusy = false;
    this.rewardGranted = false;
  }

  startMatch({ boss = null, playerDeck = null, enemyDeck = null } = {}) {
    this.currentBoss = boss;
    this.selectedHandUid = null;
    this.selectedAttackerUid = null;
    this.sacrificeMode = false;
    this.enemyBusy = false;
    this.rewardGranted = false;

    const pDeck = playerDeck || loadActiveDeck();
    const eDeck = enemyDeck || (boss ? boss.deck : createDefaultDeck());

    this.engine = new GameEngine({
      playerDeck: pDeck,
      enemyDeck: eDeck,
      boss,
      useUpgrades: true,
      onEvent: (ev) => this.handleEngineEvent(ev)
    });

    this.render();
  }

  ensureMatch() {
    if (!this.engine) {
      this.startMatch();
    }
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
      case 'synthesis':
        sound.playSynthesis();
        this.showToast(`⚜️ SÍNTESE: ${ev.creature.name}!`, 'synthesis');
        break;
      case 'echoSet':
      case 'echoTrigger':
        sound.playEcho();
        if (ev.type === 'echoTrigger') {
          this.showToast(`🔮 ECO: ${ev.card.name}!`, 'weather');
        }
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
        reward = this.currentBoss ? this.currentBoss.rewardEletros : 60;
        prog.eletros += reward;
        if (this.currentBoss && !prog.defeatedBosses.includes(this.currentBoss.id)) {
          prog.defeatedBosses.push(this.currentBoss.id);
        }
      } else {
        sound.playDefeat();
        prog.losses += 1;
        reward = 15; // recompensa de consolação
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
    document.body.classList.remove('weather-vapor', 'weather-tempestade', 'weather-eclipse');
    const w = this.engine?.state.weather;
    if (w) document.body.classList.add(`weather-${w.id}`);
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

    const readyAttackers = player.board.filter((c) => c.canAttack && !c.hasAttacked && !c.summoningSick);

    container.innerHTML = `
      <div class="arena-grid">
        <div class="battlefield-wrap">
          <!-- ENEMY HUD -->
          <div class="hud-bar enemy-hud ${this.selectedAttackerUid ? 'hero-targetable' : ''}" id="enemy-hero-hud">
            ${this.renderHeroIdentity('enemy', enemy)}
            ${this.renderQuantaStrip(enemy)}
            <div class="hud-meta">
              <span>🃏 Mão: <b>${enemy.hand.length}</b></span>
              <span>📚 Deck: <b>${enemy.deck.length}</b></span>
              ${this.selectedAttackerUid ? `<button class="btn btn-danger btn-sm" id="btn-attack-hero">🎯 Atacar Herói</button>` : ''}
            </div>
          </div>

          <!-- BATTLEFIELD CENTER -->
          <div class="arena-center">
            <div class="board-row" id="enemy-board-row"></div>

            <div class="arena-divider">
              ${this.renderWeatherBanner(st)}
              <div class="turn-indicator ${isPlayerTurn ? '' : 'enemy-turn'}">
                Turno ${st.turn} • ${st.winner ? (st.winner === 'player' ? '🏆 Vitória!' : '💀 Derrota') : (isPlayerTurn ? 'Seu Turno' : 'Turno da IA...')}
              </div>
            </div>

            <div class="board-row" id="player-board-row"></div>
          </div>

          <!-- PLAYER HUD -->
          <div class="hud-bar player-hud">
            ${this.renderHeroIdentity('player', player)}
            ${this.renderQuantaStrip(player)}
            <div class="hud-meta">
              <span>🃏 Mão: <b>${player.hand.length}/${MAX_HAND}</b></span>
              <span>📚 Deck: <b>${player.deck.length}</b></span>
              <span>⚔️ Campo: <b>${player.board.length}/${MAX_BOARD}</b></span>
            </div>
          </div>

          <!-- ACTION TOOLBAR -->
          <div class="action-toolbar">
            <div class="action-group">
              <button class="btn ${this.sacrificeMode ? 'btn-danger' : 'btn-ghost'}" id="btn-sacrifice-mode"
                ${!isPlayerTurn || player.sacrificedThisTurn || player.hand.length === 0 ? 'disabled' : ''}>
                🔥 ${this.sacrificeMode ? 'Cancelar Sacrifício' : (player.sacrificedThisTurn ? 'Sacrifício Usado' : 'Sacrificar → +1 Pilar')}
              </button>

              ${availableSynth.length > 0 ? `
                <button class="btn btn-gold pulse-gold" id="btn-open-synth">
                  ⚜️ Síntese Disponível (${availableSynth.length})
                </button>
              ` : `
                <button class="btn btn-ghost" id="btn-open-synth" title="Ver receitas de Síntese na mão">
                  ⚜️ Receitas de Síntese
                </button>
              `}

              ${this.selectedAttackerUid ? `
                <button class="btn btn-danger" id="btn-attack-hero-bar">🎯 Atacar Herói Inimigo</button>
                <button class="btn btn-ghost btn-sm" id="btn-cancel-attack">Cancelar Alvo</button>
              ` : ''}
            </div>

            <div class="action-group">
              <button class="btn btn-ghost btn-sm" id="btn-restart-duel">🔄 Novo Duelo</button>
              <button class="btn btn-gold" id="btn-end-turn" ${!isPlayerTurn ? 'disabled' : ''}>
                ${readyAttackers.length > 0 ? `⚔️ Atacar (${readyAttackers.length}) & Encerrar Turno` : '⏭️ Encerrar Turno'}
              </button>
            </div>
          </div>

          <!-- PLAYER HAND -->
          <div class="hand-zone">
            <div class="hand-header">
              <span>
                ${this.sacrificeMode
                  ? '<b style="color:#fb923c;">🔥 MODO SACRIFÍCIO:</b> Clique em qualquer carta da mão para convertê-la em +1 Pilar do seu elemento.'
                  : '<b>Sua Mão</b> — Clique em uma carta para jogar (ou clique direito / 🔍 para inspecionar).'}
              </span>
              <span>${st.lastPlayedElement ? `Último elemento: ${ELEMENTS[st.lastPlayedElement].icon} ${ELEMENTS[st.lastPlayedElement].name}` : 'Jogue elementos em sequência para alterar o Clima'}</span>
            </div>
            <div class="hand-cards" id="player-hand-cards"></div>
          </div>
        </div>

        <!-- SIDE LOG & TACTICAL GUIDE -->
        <aside class="side-panel">
          <div class="panel-card">
            <div class="panel-title">
              <span>📜 Registro de Combate</span>
              <span style="font-size:0.72rem; color:#9ca3af;">Turno ${st.turn}</span>
            </div>
            <div class="combat-log" id="combat-log">
              ${st.log.map((l) => `<div class="log-entry ${l.kind}">[T${l.turn}] ${l.text}</div>`).join('')}
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-title"><span>⚜️ Sínteses na Mão (2 Quanta)</span></div>
            ${SYNTHESIS_CARDS.map((s) => {
              const has1 = player.hand.some((h) => h.cardId === s.ingredients[0]);
              const has2 = player.hand.some((h) => h.cardId === s.ingredients[1]);
              const ready = availableSynth.some((a) => a.id === s.id);
              return `
                <div class="recipe-mini ${ready ? 'ready' : ''}">
                  <div style="font-weight:700; color:#fde68a;">${s.name} (${s.atk}/${s.hp})</div>
                  <div style="color:#cbd5e1;">
                    <span style="color:${has1 ? '#4ade80' : '#9ca3af'};">${has1 ? '✓' : '○'} ${CARDS_DB[s.ingredients[0]].name}</span> +
                    <span style="color:${has2 ? '#4ade80' : '#9ca3af'};">${has2 ? '✓' : '○'} ${CARDS_DB[s.ingredients[1]].name}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="panel-card" style="font-size:0.75rem; color:#cbd5e1; line-height:1.45;">
            <div class="panel-title"><span>🌦️ Reações de Clima (2 turnos)</span></div>
            <div>🔥+💧 <b>Vapor:</b> -1 ATQ global, sem cura.</div>
            <div>💧+🌪️ <b>Tempestade:</b> +1 Quanta em Pilares 💧/🌪️.</div>
            <div>✨+🌑 <b>Eclipse:</b> -1 custo Ecos/Ativas; pausa Muralha/Égide.</div>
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
          <span class="hero-name">${side === 'enemy' ? '👑' : '🛡️'} ${s.name}</span>
        </div>
        <div class="hp-bar-track">
          <div class="hp-bar-fill ${pct <= 30 ? 'low' : ''}" style="width:${pct}%"></div>
          <div class="hp-bar-text">${s.hp} / ${s.maxHp} HP</div>
        </div>
        <div class="hero-badges">
          ${s.burn > 0 ? `<span class="mini-badge burn" title="Dano contínuo no início do turno">🔥 Queimadura ${s.burn}</span>` : ''}
          ${muralha > 0 ? `<span class="mini-badge muralha" title="Reduz dano recebido">🪨 Muralha ${muralha}</span>` : ''}
          ${egide.absorb > 0 ? `<span class="mini-badge egide" title="Absorve dano e reflete ${egide.reflect}">✨ Égide ${egide.absorb}</span>` : ''}
          ${isEclipse && (s.board.some((c) => c.muralha > 0 || c.egide > 0)) ? `<span class="mini-badge" style="color:#d8b4fe;">🌘 Defesas Pausadas</span>` : ''}
          ${s.echo ? `<span class="mini-badge echo" title="${side === 'player' ? echoCard.effect : 'Armadilha oculta do oponente'}">🔮 ${side === 'player' ? echoCard.name : 'Eco Oculto'}</span>` : ''}
        </div>
      </div>
    `;
  }

  renderQuantaStrip(s) {
    return `
      <div class="quanta-strip">
        ${ELEMENT_ORDER.map((el) => {
          const info = ELEMENTS[el];
          const q = s.quanta[el] || 0;
          const p = s.pillars[el] || 0;
          const fatigue = p > FATIGUE_PILLAR_LIMIT;
          const conv = q >= CONVERGENCE_THRESHOLD;
          return `
            <div class="quanta-cell ${fatigue ? 'fatigue' : ''} ${conv ? 'convergence' : ''}"
                 title="${info.name}: ${q} Quanta | ${p} Pilares${fatigue ? ' (FADIGA: -' + (p - FATIGUE_PILLAR_LIMIT) + ' HP/turno!)' : ''}${conv ? ' (CONVERGÊNCIA ATIVA!)' : ''}">
              <div class="quanta-val" style="color:${info.light}">
                <span>${info.icon}</span><span>${q}</span>
              </div>
              <div class="pillar-sub">🏛️ ${p}${fatigue ? ' ⚠️' : ''}</div>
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
        <div class="weather-pill active-${w.id}">
          <span>${w.icon} Clima: <b>${w.name}</b> (${st.weather.turnsLeft}t)</span>
          <span style="font-weight:400; color:#cbd5e1; font-size:0.75rem;">— ${w.desc}</span>
        </div>
      `;
    }
    return `
      <div class="weather-pill" style="color:#9ca3af;">
        <span>🌤️ Clima: <b>Estável</b></span>
        <span style="font-weight:400; font-size:0.75rem;">— Combine 🔥+💧, 💧+🌪️ ou ✨+🌑 em sequência</span>
      </div>
    `;
  }

  mountBoardRows(isPlayerTurn) {
    const enemyRow = document.getElementById('enemy-board-row');
    const playerRow = document.getElementById('player-board-row');
    if (!enemyRow || !playerRow) return;

    const enemyBoard = this.engine.state.sides.enemy.board;
    const playerBoard = this.engine.state.sides.player.board;

    // 5 slots inimigos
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
      const effAtk = this.engine.getCreatureEffectiveAtk(c);
      const isTargetable = Boolean(this.selectedAttackerUid && isPlayerTurn);

      const cardEl = createCardElement(card, {
        width: 122,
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

    // 5 slots do jogador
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
      const effAtk = this.engine.getCreatureEffectiveAtk(c);
      const ready = isPlayerTurn && c.canAttack && !c.hasAttacked && !c.summoningSick;
      const isSelected = this.selectedAttackerUid === c.uid;

      const classes = [];
      if (isSelected) classes.push('selected-card');
      else if (ready) classes.push('can-attack');

      const cardEl = createCardElement(card, {
        width: 122,
        instance: c,
        effectiveAtk: effAtk,
        extraClasses: classes,
        onInspect: (cd, inst) => openCardInspectModal(cd, inst),
        onClick: () => {
          if (!isPlayerTurn) return;
          if (!ready) {
            this.showToast(c.submerged ? '🌊 Criatura Submersa!' : (c.summoningSick ? '💤 Aguarde o próximo turno.' : 'Já atacou neste turno.'));
            return;
          }
          sound.playClick();
          this.selectedAttackerUid = isSelected ? null : c.uid;
          this.sacrificeMode = false;
          this.render();
        }
      });
      slot.appendChild(cardEl);

      // Botão de habilidade ativa se a criatura possuir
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
      handEl.innerHTML = `<div style="margin:auto; color:#6b7280; font-size:0.86rem;">Sua mão está vazia.</div>`;
      return;
    }

    for (const item of hand) {
      const card = CARDS_DB[item.cardId];
      const check = this.engine.canPlayCard('player', item.uid);
      const effCost = this.engine.getEffectiveCardCost(card);
      const isSynthIng = synthIngredientIds.has(card.id);

      const classes = [];
      if (this.sacrificeMode && isPlayerTurn) {
        classes.push('sacrifice-target');
      } else {
        if (check.ok && isPlayerTurn) classes.push('playable');
        else classes.push('dimmed');
        if (isSynthIng) classes.push('synth-ingredient');
      }

      const wrap = document.createElement('div');
      wrap.className = 'hand-card-wrap';

      const cardEl = createCardElement(card, {
        width: 130,
        effectiveCost: effCost,
        extraClasses: classes,
        onInspect: (cd) => openCardInspectModal(cd),
        onClick: () => {
          if (!isPlayerTurn) return;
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
    const endBtn = document.getElementById('btn-end-turn');
    if (endBtn) {
      endBtn.addEventListener('click', async () => {
        if (!isPlayerTurn) return;
        this.selectedAttackerUid = null;
        this.sacrificeMode = false;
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
    }

    const sacBtn = document.getElementById('btn-sacrifice-mode');
    if (sacBtn) {
      sacBtn.addEventListener('click', () => {
        if (!isPlayerTurn) return;
        sound.playClick();
        this.sacrificeMode = !this.sacrificeMode;
        this.selectedAttackerUid = null;
        this.render();
      });
    }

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
        Tenha os <b>2 ingredientes</b> na mão + <b>2 Quanta totais</b> (de qualquer elemento) e pelo menos 1 slot livre no campo para fundir uma Criatura Híbrida Lendária.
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
    const quote = this.currentBoss
      ? (isWin ? this.currentBoss.victoryQuote : this.currentBoss.defeatQuote)
      : '';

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
    box.querySelector('#btn-close-over').addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  }
}
