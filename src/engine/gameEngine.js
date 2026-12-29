// ============================================================================
// Quanta: Ecos da Forja — Motor de Jogo Completo (TCG Elemental)
// ============================================================================
import {
  CARDS_DB,
  ELEMENT_ORDER,
  ELEMENTS,
  SYNTHESIS_CARDS,
  WEATHERS,
  createDefaultDeck,
  getCardStatsWithUpgrade,
  getCardUpgradeLevel,
  loadProgress
} from '../data/cards.js';

export const MAX_HP = 100;
export const MAX_BOARD = 5;
export const MAX_HAND = 8;
export const FATIGUE_PILLAR_LIMIT = 6;
export const CONVERGENCE_THRESHOLD = 25;
export const CONVERGENCE_TURNS = 2;

let nextUid = 1;
function uid(prefix = 'c') {
  return `${prefix}_${nextUid++}`;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function emptyElementMap(val = 0) {
  return Object.fromEntries(ELEMENT_ORDER.map((e) => [e, val]));
}

export class GameEngine {
  constructor({
    playerDeck = createDefaultDeck(),
    enemyDeck = createDefaultDeck(),
    boss = null,
    useUpgrades = true,
    onEvent = () => {}
  } = {}) {
    this.onEvent = onEvent;
    this.boss = boss;
    this.useUpgrades = useUpgrades;
    this.progress = loadProgress();

    this.state = {
      turn: 1,
      activeSide: 'player', // 'player' | 'enemy'
      winner: null, // 'player' | 'enemy' | null
      winReason: '',
      weather: null, // { id, turnsLeft }
      lastPlayedElement: null,
      log: [],
      sides: {
        player: this.createSideState(playerDeck, 'Você', true),
        enemy: this.createSideState(enemyDeck, boss ? boss.name : 'Guardião da Forja (IA)', false)
      }
    };

    // Comprar 5 cartas iniciais para cada lado
    for (let i = 0; i < 5; i++) {
      this.drawCard('player', true);
      this.drawCard('enemy', true);
    }

    this.addLog('⚔️ Duelo iniciado! 1 Quanta de cada elemento e 5 cartas na mão.', 'system');
    if (boss) {
      this.addLog(`👑 ${boss.name}: "${boss.intro}"`, 'boss');
    }
    this.startTurn('player', true);
  }

  createSideState(deckIds, name, isPlayer) {
    const shuffled = shuffle(deckIds).map((cardId) => ({
      uid: uid('h'),
      cardId
    }));
    return {
      name,
      isPlayer,
      hp: MAX_HP,
      maxHp: MAX_HP,
      burn: 0,
      tempMuralha: 0,
      sacrificedThisTurn: false,
      quanta: emptyElementMap(1),
      pillars: emptyElementMap(0),
      convergence: emptyElementMap(0),
      deck: shuffled,
      hand: [],
      board: [],
      echo: null // { uid, cardId }
    };
  }

  other(side) {
    return side === 'player' ? 'enemy' : 'player';
  }

  emit(type, payload = {}) {
    try {
      this.onEvent({ type, ...payload });
    } catch { /* ignore */ }
  }

  addLog(text, kind = 'info') {
    this.state.log.unshift({
      id: uid('log'),
      turn: this.state.turn,
      text,
      kind
    });
    if (this.state.log.length > 60) this.state.log.length = 60;
  }

  // -------------------- CONSULTAS DE REGRAS --------------------

  getTotalQuanta(side) {
    const q = this.state.sides[side].quanta;
    return ELEMENT_ORDER.reduce((sum, el) => sum + (q[el] || 0), 0);
  }

  getEffectiveCardCost(card) {
    if (!card) return 0;
    if (card.type === 'pilar') return 0;
    if (card.type === 'sintese') return 2;
    let cost = card.cost;
    if (this.state.weather?.id === 'eclipse' && card.type === 'eco') {
      cost = Math.max(1, cost - 1);
    }
    return cost;
  }

  getEffectiveAbilityCost(ability) {
    if (!ability) return 0;
    let cost = ability.costAmount;
    if (this.state.weather?.id === 'eclipse') {
      cost = Math.max(1, cost - 1);
    }
    return cost;
  }

  getCreatureEffectiveAtk(creature) {
    let atk = creature.atk;
    if (this.state.weather?.id === 'vapor') {
      atk = Math.max(0, atk - 1);
    }
    return atk;
  }

  getTotalMuralha(side) {
    if (this.state.weather?.id === 'eclipse') return 0;
    const s = this.state.sides[side];
    const fromBoard = s.board.reduce((acc, c) => acc + (c.muralha || 0), 0);
    return fromBoard + (s.tempMuralha || 0);
  }

  getTotalEgide(side) {
    if (this.state.weather?.id === 'eclipse') return { absorb: 0, reflect: 0 };
    const s = this.state.sides[side];
    let absorb = 0;
    let reflect = 0;
    for (const c of s.board) {
      if (c.egide > 0) {
        absorb += c.egide;
        reflect += 1;
      }
    }
    return { absorb, reflect };
  }

  canPlayCard(side, handUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do seu turno.' };
    const s = this.state.sides[side];
    const item = s.hand.find((h) => h.uid === handUid);
    if (!item) return { ok: false, reason: 'Carta não encontrada na mão.' };
    const card = CARDS_DB[item.cardId];
    if (!card) return { ok: false, reason: 'Carta inválida.' };

    if (card.type === 'criatura' && s.board.length >= MAX_BOARD) {
      return { ok: false, reason: 'Campo cheio (máx. 5 criaturas).' };
    }
    if (card.type === 'eco' && s.echo) {
      return { ok: false, reason: 'Slot de Eco já ocupado.' };
    }

    const cost = this.getEffectiveCardCost(card);
    if (cost > 0 && (s.quanta[card.element] || 0) < cost) {
      return { ok: false, reason: `Precisa de ${cost}${ELEMENTS[card.element].icon} Quanta.` };
    }
    return { ok: true };
  }

  getAvailableSyntheses(side) {
    if (this.state.winner || this.state.activeSide !== side) return [];
    const s = this.state.sides[side];
    if (s.board.length >= MAX_BOARD) return [];
    if (this.getTotalQuanta(side) < 2) return [];

    const handIds = new Set(s.hand.map((h) => h.cardId));
    return SYNTHESIS_CARDS.filter((syn) =>
      syn.ingredients.every((ingId) => handIds.has(ingId))
    );
  }

  // -------------------- INÍCIO / FIM DE TURNO --------------------

  startTurn(side, isFirstTurn = false) {
    if (this.state.winner) return;
    this.state.activeSide = side;
    const s = this.state.sides[side];
    s.tempMuralha = 0;

    // 1. Geração de Quanta por Pilares (e Clima Tempestade)
    if (!isFirstTurn) {
      const tempest = this.state.weather?.id === 'tempestade';
      let totalGained = 0;
      for (const el of ELEMENT_ORDER) {
        const count = s.pillars[el] || 0;
        if (count > 0) {
          const bonus = tempest && (el === 'agua' || el === 'ar') ? count : 0;
          s.quanta[el] += count + bonus;
          totalGained += count + bonus;
        }
      }

      // Criaturas que geram Quanta no início do turno (ex: Leviatã Celeste)
      for (const c of s.board) {
        if (c.turnQuantaGen) {
          for (const [el, amt] of Object.entries(c.turnQuantaGen)) {
            s.quanta[el] = (s.quanta[el] || 0) + amt;
            totalGained += amt;
          }
        }
      }

      if (totalGained > 0) {
        this.addLog(`${s.name} gerou +${totalGained} Quanta dos seus Pilares${tempest ? ' (Tempestade ativa!)' : ''}.`, 'quanta');
      }

      // 2. Fadiga do Pilar (> 6 pilares de um mesmo elemento)
      let fatigueDmg = 0;
      for (const el of ELEMENT_ORDER) {
        const excess = (s.pillars[el] || 0) - FATIGUE_PILLAR_LIMIT;
        if (excess > 0) fatigueDmg += excess;
      }
      if (fatigueDmg > 0) {
        this.applyDirectDamage(side, fatigueDmg, 'Fadiga do Pilar', true);
        if (this.state.winner) return;
      }

      // 3. Queimadura
      if (s.burn > 0) {
        const burnDmg = s.burn;
        s.burn = Math.max(0, s.burn - 1);
        this.applyDirectDamage(side, burnDmg, 'Queimadura 🔥', true);
        if (this.state.winner) return;
      }

      // 4. Convergência (25+ Quanta em um único elemento por 2 turnos seguidos)
      for (const el of ELEMENT_ORDER) {
        if (s.quanta[el] >= CONVERGENCE_THRESHOLD) {
          s.convergence[el] = (s.convergence[el] || 0) + 1;
          if (s.convergence[el] >= CONVERGENCE_TURNS) {
            this.declareWinner(side, `Convergência Elemental de ${ELEMENTS[el].name} (${s.quanta[el]}${ELEMENTS[el].icon})!`);
            return;
          } else {
            this.addLog(`✨ ${s.name} atingiu ${s.quanta[el]}${ELEMENTS[el].icon}! Mais 1 turno para vitória por Convergência!`, 'highlight');
          }
        } else {
          s.convergence[el] = 0;
        }
      }

      // 5. Duração do Clima Compartilhado
      if (this.state.weather) {
        this.state.weather.turnsLeft -= 1;
        if (this.state.weather.turnsLeft <= 0) {
          const oldW = WEATHERS[this.state.weather.id];
          this.state.weather = null;
          this.addLog(`🌤️ O clima ${oldW.name} se dissipou.`, 'weather');
        }
      }

      // 6. Compra de 1 carta
      this.drawCard(side, false);
      if (this.state.winner) return;
    }

    // Preparar criaturas para este turno
    s.sacrificedThisTurn = false;
    for (const c of s.board) {
      c.abilityUsed = false;
      c.hasAttacked = false;
      if (c.submerged) {
        c.submerged = false;
        c.canAttack = false; // pula 1 ataque!
        this.addLog(`🌊 ${c.name} estava Submersa e pula o ataque neste turno.`, 'status');
      } else {
        c.canAttack = true;
      }
      c.summoningSick = false;
    }

    this.emit('turnStart', { side, turn: this.state.turn });
  }

  endTurn(autoAttackRemaining = true) {
    if (this.state.winner) return;
    const side = this.state.activeSide;
    const s = this.state.sides[side];

    // Ataque automático das criaturas prontas que ainda não atacaram (ritmo clássico de Elements)
    if (autoAttackRemaining) {
      const attackers = [...s.board].filter((c) => c.canAttack && !c.hasAttacked && !c.summoningSick);
      for (const creature of attackers) {
        if (this.state.winner) return;
        // Re-checa se ainda está viva no campo
        if (!s.board.some((b) => b.uid === creature.uid)) continue;
        this.attackHero(side, creature.uid);
      }
    }

    if (this.state.winner) return;

    const next = this.other(side);
    if (next === 'player') {
      this.state.turn += 1;
    }
    this.emit('turnEnd', { side });
    this.startTurn(next, false);
  }

  // -------------------- COMPRA, DANO, CURA, QUANTA --------------------

  drawCard(side, silent = false, isExtra = false) {
    if (this.state.winner) return null;
    const s = this.state.sides[side];
    if (s.deck.length === 0) {
      this.addLog(`💀 Exaustão de Deck! ${s.name} sofre 10 de dano!`, 'damage');
      this.applyDirectDamage(side, 10, 'Exaustão de Deck', true);
      return null;
    }
    const next = s.deck.pop();
    if (s.hand.length >= MAX_HAND) {
      const burned = CARDS_DB[next.cardId];
      if (!silent) {
        this.addLog(`🔥 Mão cheia (8)! ${burned?.name || 'Carta'} de ${s.name} foi descartada.`, 'status');
      }
      return null;
    }
    s.hand.push(next);
    if (!silent) {
      this.emit('draw', { side, cardId: next.cardId });
    }
    if (isExtra) {
      this.checkOpponentEcho(side, 'onOpponentAbility', { source: 'extraDraw' });
    }
    return next;
  }

  healHero(side, amount, source = '') {
    if (amount <= 0 || this.state.winner) return 0;
    if (this.state.weather?.id === 'vapor') {
      this.addLog(`🌫️ Vapor bloqueou a cura de ${this.state.sides[side].name}!`, 'weather');
      return 0;
    }
    const s = this.state.sides[side];
    const before = s.hp;
    s.hp = Math.min(s.maxHp, s.hp + amount);
    const healed = s.hp - before;
    if (healed > 0) {
      this.addLog(`💚 ${s.name} recuperou +${healed} HP${source ? ` (${source})` : ''}.`, 'heal');
      this.emit('heal', { side, amount: healed, source });
    }
    return healed;
  }

  applyDirectDamage(targetSide, rawAmount, source = '', bypassDefenses = false) {
    if (rawAmount <= 0 || this.state.winner) return 0;
    let dmg = rawAmount;
    const target = this.state.sides[targetSide];
    const attackerSide = this.other(targetSide);

    if (!bypassDefenses) {
      // Eco: Escudo da Aurora
      const echoReduction = this.checkDefenderEcho(targetSide, 'onOpponentDirectDamage', { dmg });
      if (echoReduction?.reduce) {
        dmg = Math.max(0, dmg - echoReduction.reduce);
      }

      // Muralha
      const muralha = this.getTotalMuralha(targetSide);
      if (muralha > 0 && dmg > 0) {
        dmg = Math.max(0, dmg - muralha);
      }

      // Égide (absorve + reflete 1 por criatura com Égide)
      const egide = this.getTotalEgide(targetSide);
      if (egide.absorb > 0 && dmg > 0) {
        dmg = Math.max(0, dmg - egide.absorb);
        if (egide.reflect > 0) {
          this.addLog(`✨ Égide de ${target.name} refletiu ${egide.reflect} de dano!`, 'ability');
          this.applyDirectDamage(attackerSide, egide.reflect, 'Reflexo de Égide', true);
          if (this.state.winner) return dmg;
        }
      }
    }

    target.hp = Math.max(0, target.hp - dmg);
    if (dmg > 0) {
      this.addLog(`💥 ${target.name} sofreu ${dmg} de dano (${source}).`, 'damage');
      this.emit('damage', { side: targetSide, amount: dmg, source });
    } else {
      this.addLog(`🛡️ ${target.name} bloqueou totalmente o dano de ${source}!`, 'status');
      this.emit('block', { side: targetSide, source });
    }

    if (target.hp <= 0) {
      this.declareWinner(attackerSide, `${target.name} chegou a 0 HP!`);
    }
    return dmg;
  }

  stealQuanta(thiefSide, amount) {
    const victimSide = this.other(thiefSide);
    const thief = this.state.sides[thiefSide];
    const victim = this.state.sides[victimSide];
    let stolen = 0;

    for (let i = 0; i < amount; i++) {
      // Rouba do elemento mais abundante do oponente
      let bestEl = null;
      let bestVal = 0;
      for (const el of ELEMENT_ORDER) {
        if ((victim.quanta[el] || 0) > bestVal) {
          bestVal = victim.quanta[el];
          bestEl = el;
        }
      }
      if (!bestEl) break;
      victim.quanta[bestEl] -= 1;
      thief.quanta[bestEl] += 1;
      stolen += 1;
    }

    if (stolen > 0) {
      this.addLog(`🌀 ${thief.name} roubou ${stolen} Quanta de ${victim.name}.`, 'quanta');
      this.emit('quantaSteal', { side: thiefSide, amount: stolen });
    }
    return stolen;
  }

  // -------------------- JOGAR CARTAS, SACRIFÍCIO E SÍNTESE --------------------

  playCard(side, handUid) {
    const check = this.canPlayCard(side, handUid);
    if (!check.ok) return check;

    const s = this.state.sides[side];
    const idx = s.hand.findIndex((h) => h.uid === handUid);
    const item = s.hand.splice(idx, 1)[0];
    const card = CARDS_DB[item.cardId];
    const cost = this.getEffectiveCardCost(card);

    if (cost > 0) {
      s.quanta[card.element] -= cost;
    }

    if (card.type === 'pilar') {
      s.pillars[card.element] += 1;
      this.addLog(`🏛️ ${s.name} ergueu ${card.name} (Total: ${s.pillars[card.element]}${ELEMENTS[card.element].icon}).`, 'quanta');
      this.emit('pillar', { side, element: card.element, cardId: card.id });
      this.checkOpponentEcho(side, 'onOpponentPillar', { element: card.element });
    } else if (card.type === 'eco') {
      s.echo = { uid: item.uid, cardId: card.id };
      this.addLog(`🔮 ${s.name} ocultou um Eco no campo.`, 'echo');
      this.emit('echoSet', { side, cardId: card.id });
    } else if (card.type === 'criatura') {
      const creature = this.spawnCreature(side, card);
      this.emit('summon', { side, creature });
      this.resolveOnEnter(side, creature);
      this.checkOpponentEcho(side, 'onOpponentSummon', { creature });
    }

    // Verificar Reação de Clima Compartilhado
    if (card.element && ELEMENT_ORDER.includes(card.element)) {
      this.checkWeatherReaction(card.element, s.name);
    }

    return { ok: true, card };
  }

  spawnCreature(side, card) {
    const s = this.state.sides[side];
    const upgradeLvl = side === 'player' && this.useUpgrades ? getCardUpgradeLevel(card.id, this.progress) : 0;
    const stats = getCardStatsWithUpgrade(card, upgradeLvl);

    const creature = {
      uid: uid('b'),
      cardId: card.id,
      name: card.name,
      element: card.element,
      atk: stats.atk,
      baseAtk: stats.atk,
      hp: stats.hp,
      maxHp: stats.hp,
      upgradeLvl,
      muralha: card.muralha || 0,
      egide: card.egide || 0,
      dreno: card.dreno || 0,
      evasao: Boolean(card.evasao),
      evasaoReady: Boolean(card.evasao),
      burnOnAttack: card.burnOnAttack || 0,
      turnQuantaGen: card.turnQuantaGen || null,
      activeAbility: card.activeAbility || null,
      submerged: false,
      summoningSick: true,
      canAttack: false,
      hasAttacked: false,
      abilityUsed: false
    };

    s.board.push(creature);
    this.addLog(`⚔️ ${s.name} invocou ${creature.name} (${creature.atk}/${creature.hp}).`, 'summon');
    return creature;
  }

  resolveOnEnter(side, creature) {
    const card = CARDS_DB[creature.cardId];
    const oppSide = this.other(side);
    const s = this.state.sides[side];
    const opp = this.state.sides[oppSide];

    if (card.burnOnEnter) {
      opp.burn += card.burnOnEnter;
      this.addLog(`🔥 ${creature.name} aplicou Queimadura +${card.burnOnEnter} em ${opp.name}!`, 'ability');
    }

    if (card.directDamageOnEnter) {
      this.applyDirectDamage(oppSide, card.directDamageOnEnter, creature.name, false);
      if (this.state.winner) return;
    }

    if (card.healOnEnter) {
      this.healHero(side, card.healOnEnter, creature.name);
    }

    if (card.cleanseBurnOnEnter && s.burn > 0) {
      this.addLog(`✨ ${creature.name} purificou ${s.burn} de Queimadura de ${s.name}!`, 'heal');
      s.burn = 0;
    }

    if (card.tempMuralhaOnEnter) {
      s.tempMuralha += card.tempMuralhaOnEnter;
      this.addLog(`🪨 ${creature.name} ergueu +${card.tempMuralhaOnEnter} Muralha temporária!`, 'status');
    }

    if (card.stealQuantaOnEnter) {
      this.stealQuanta(side, card.stealQuantaOnEnter);
    }

    if (card.gainQuantaOnEnter) {
      const { element, amount } = card.gainQuantaOnEnter;
      s.quanta[element] += amount;
      this.addLog(`${ELEMENTS[element].icon} ${creature.name} gerou +${amount} Quanta de ${ELEMENTS[element].name}.`, 'quanta');
    }

    if (card.drawOnEnter) {
      for (let i = 0; i < card.drawOnEnter; i++) {
        this.drawCard(side, false, true);
        if (this.state.winner) return;
      }
    }

    if (card.drainHpOnEnter) {
      const dealt = this.applyDirectDamage(oppSide, card.drainHpOnEnter, `${creature.name} (Dreno)`, false);
      if (this.state.winner) return;
      if (dealt > 0) this.healHero(side, dealt, `${creature.name} (Dreno)`);
    }

    if (card.submergeStrongestOnEnter) {
      const strongest = this.findStrongestCreature(oppSide);
      if (strongest) {
        if (strongest.evasaoReady) {
          strongest.evasaoReady = false;
          this.addLog(`🌪️ ${strongest.name} usou Evasão e evitou Submergir!`, 'status');
        } else {
          strongest.submerged = true;
          this.addLog(`🌊 ${creature.name} Submergiu ${strongest.name}!`, 'ability');
        }
      }
    }

    if (card.bounceStrongestOnEnter) {
      const strongest = this.findStrongestCreature(oppSide);
      if (strongest) {
        if (strongest.evasaoReady) {
          strongest.evasaoReady = false;
          this.addLog(`🌪️ ${strongest.name} usou Evasão e evitou ser devolvida à mão!`, 'status');
        } else {
          const idx = opp.board.findIndex((c) => c.uid === strongest.uid);
          if (idx >= 0) {
            opp.board.splice(idx, 1);
            if (opp.hand.length < MAX_HAND) {
              opp.hand.push({ uid: uid('h'), cardId: strongest.cardId });
            }
            this.addLog(`🌪️ ${creature.name} devolveu ${strongest.name} para a mão de ${opp.name}!`, 'ability');
          }
        }
      }
    }

    if (card.triggerWeatherOnEnter) {
      this.activateWeather(card.triggerWeatherOnEnter, `${creature.name}`);
    }
  }

  sacrificeForPillar(side, handUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    if (s.sacrificedThisTurn) return { ok: false, reason: 'Você já sacrificou uma carta neste turno.' };

    const idx = s.hand.findIndex((h) => h.uid === handUid);
    if (idx < 0) return { ok: false, reason: 'Carta não encontrada.' };

    const [removed] = s.hand.splice(idx, 1);
    const card = CARDS_DB[removed.cardId];
    const el = ELEMENT_ORDER.includes(card.element) ? card.element : 'fogo';

    s.sacrificedThisTurn = true;
    s.pillars[el] += 1;
    this.addLog(`🔥 Sacrifício de Pilar: ${s.name} converteu ${card.name} em +1 Pilar de ${ELEMENTS[el].name}!`, 'quanta');
    this.emit('pillar', { side, element: el, sacrifice: true });
    this.checkOpponentEcho(side, 'onOpponentPillar', { element: el, sacrifice: true });
    return { ok: true, element: el };
  }

  performSynthesis(side, synthesisId) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const syn = CARDS_DB[synthesisId];
    if (!syn || syn.type !== 'sintese') return { ok: false, reason: 'Receita inválida.' };

    const s = this.state.sides[side];
    if (s.board.length >= MAX_BOARD) return { ok: false, reason: 'Campo cheio (máx. 5 criaturas).' };
    if (this.getTotalQuanta(side) < 2) return { ok: false, reason: 'Precisa de pelo menos 2 Quanta totais.' };

    const idx1 = s.hand.findIndex((h) => h.cardId === syn.ingredients[0]);
    const idx2 = s.hand.findIndex((h) => h.cardId === syn.ingredients[1]);
    if (idx1 < 0 || idx2 < 0) return { ok: false, reason: 'Ingredientes insuficientes na mão.' };

    // Remove os dois ingredientes (do maior índice para o menor)
    const indices = [idx1, idx2].sort((a, b) => b - a);
    indices.forEach((i) => s.hand.splice(i, 1));

    // Paga 2 Quanta dos maiores estoques disponíveis
    for (let p = 0; p < 2; p++) {
      let bestEl = ELEMENT_ORDER[0];
      let bestAmt = -1;
      for (const el of ELEMENT_ORDER) {
        if ((s.quanta[el] || 0) > bestAmt) {
          bestAmt = s.quanta[el] || 0;
          bestEl = el;
        }
      }
      if (s.quanta[bestEl] > 0) s.quanta[bestEl] -= 1;
    }

    const creature = this.spawnCreature(side, syn);
    this.addLog(`⚜️ SÍNTESE LENDÁRIA! ${s.name} forjou ${syn.name} (${creature.atk}/${creature.hp})!`, 'synthesis');
    this.emit('synthesis', { side, creature });
    this.resolveOnEnter(side, creature);
    this.checkOpponentEcho(side, 'onOpponentSummon', { creature });
    return { ok: true, creature };
  }

  // -------------------- HABILIDADES ATIVAS --------------------

  useActiveAbility(side, boardUid, targetUid = null) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];
    const creature = s.board.find((c) => c.uid === boardUid);
    if (!creature || !creature.activeAbility) return { ok: false, reason: 'Sem habilidade ativa.' };
    if (creature.abilityUsed) return { ok: false, reason: 'Habilidade já usada neste turno.' };

    const ab = creature.activeAbility;
    const cost = this.getEffectiveAbilityCost(ab);
    if ((s.quanta[ab.costElement] || 0) < cost) {
      return { ok: false, reason: `Precisa de ${cost}${ELEMENTS[ab.costElement].icon} Quanta.` };
    }

    s.quanta[ab.costElement] -= cost;
    creature.abilityUsed = true;

    if (ab.type === 'burnDamage') {
      this.addLog(`🔥 ${creature.name} ativou ${ab.name}!`, 'ability');
      opp.burn += ab.burn;
      this.applyDirectDamage(oppSide, ab.damage, `${creature.name} (${ab.name})`, false);
    } else if (ab.type === 'submergeEnemy') {
      const target = targetUid
        ? opp.board.find((c) => c.uid === targetUid)
        : this.findStrongestCreature(oppSide);
      if (!target) {
        // Reembolsa se não houver alvo
        s.quanta[ab.costElement] += cost;
        creature.abilityUsed = false;
        return { ok: false, reason: 'Nenhuma criatura inimiga para Submergir.' };
      }
      if (target.evasaoReady) {
        target.evasaoReady = false;
        this.addLog(`🌪️ ${target.name} usou Evasão e bloqueou ${ab.name}!`, 'status');
      } else {
        target.submerged = true;
        this.addLog(`🌊 ${creature.name} ativou ${ab.name} e Submergiu ${target.name}!`, 'ability');
      }
    } else if (ab.type === 'stealQuanta') {
      this.addLog(`🌑 ${creature.name} ativou ${ab.name}!`, 'ability');
      this.stealQuanta(side, ab.amount || 1);
    }

    this.emit('ability', { side, creature });
    this.checkOpponentEcho(side, 'onOpponentAbility', { creature });
    return { ok: true };
  }

  // -------------------- COMBATE --------------------

  attackHero(side, attackerUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];
    const attacker = s.board.find((c) => c.uid === attackerUid);
    if (!attacker) return { ok: false, reason: 'Criatura não encontrada.' };
    if (!attacker.canAttack || attacker.hasAttacked || attacker.summoningSick) {
      return { ok: false, reason: 'Esta criatura não pode atacar agora.' };
    }

    attacker.hasAttacked = true;
    const atk = this.getCreatureEffectiveAtk(attacker);

    // Eco defensivo ao declarar ataque / ataque direto
    this.checkDefenderEcho(oppSide, 'onOpponentAttack', { attacker });
    const directEcho = this.checkDefenderEcho(oppSide, 'onOpponentDirectAttack', { attacker });
    if (directEcho?.cancelAttack) {
      return { ok: true, blockedByEcho: true };
    }

    this.emit('attack', { side, attackerUid, target: 'hero' });
    this.applyDirectDamage(oppSide, atk, attacker.name, false);
    if (this.state.winner) return { ok: true };

    // Efeitos ao atacar o oponente
    if (attacker.burnOnAttack > 0) {
      opp.burn += attacker.burnOnAttack;
      this.addLog(`🔥 ${attacker.name} aplicou Queimadura +${attacker.burnOnAttack} em ${opp.name}!`, 'ability');
    }
    if (attacker.dreno > 0) {
      this.healHero(side, attacker.dreno, `${attacker.name} (Dreno)`);
    }

    return { ok: true };
  }

  attackCreature(side, attackerUid, targetUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];
    const attacker = s.board.find((c) => c.uid === attackerUid);
    const defender = opp.board.find((c) => c.uid === targetUid);
    if (!attacker || !defender) return { ok: false, reason: 'Alvo inválido.' };
    if (!attacker.canAttack || attacker.hasAttacked || attacker.summoningSick) {
      return { ok: false, reason: 'Esta criatura não pode atacar agora.' };
    }

    attacker.hasAttacked = true;
    this.checkDefenderEcho(oppSide, 'onOpponentAttack', { attacker, defender });

    const atkVal = this.getCreatureEffectiveAtk(attacker);
    const defAtkVal = this.getCreatureEffectiveAtk(defender);

    this.emit('attack', { side, attackerUid, targetUid });
    this.addLog(`⚔️ ${attacker.name} (${atkVal}) colidiu com ${defender.name} (${defAtkVal})!`, 'combat');

    defender.hp -= atkVal;
    attacker.hp -= defAtkVal;

    if (attacker.dreno > 0) {
      this.healHero(side, attacker.dreno, `${attacker.name} (Dreno)`);
    }

    this.cleanupDeadCreatures();
    return { ok: true };
  }

  cleanupDeadCreatures() {
    for (const side of ['player', 'enemy']) {
      const s = this.state.sides[side];
      const dead = s.board.filter((c) => c.hp <= 0);
      if (dead.length > 0) {
        s.board = s.board.filter((c) => c.hp > 0);
        dead.forEach((d) => {
          this.addLog(`💀 ${d.name} (${s.name}) foi destruída.`, 'death');
          this.emit('death', { side, creature: d });
        });
      }
    }
  }

  // -------------------- CLIMA COMPARTILHADO --------------------

  checkWeatherReaction(newElement, actorName) {
    const prev = this.state.lastPlayedElement;
    this.state.lastPlayedElement = newElement;
    if (!prev || prev === newElement) return;

    for (const weather of Object.values(WEATHERS)) {
      const [a, b] = weather.combo;
      if ((prev === a && newElement === b) || (prev === b && newElement === a)) {
        this.activateWeather(weather.id, `${ELEMENTS[prev].icon} + ${ELEMENTS[newElement].icon} (${actorName})`);
        this.state.lastPlayedElement = null; // evita re-disparo imediato
        break;
      }
    }
  }

  activateWeather(weatherId, source = '') {
    const w = WEATHERS[weatherId];
    if (!w) return;
    this.state.weather = { id: weatherId, turnsLeft: 2 };
    this.addLog(`${w.icon} CLIMA ALTERADO: ${w.name.toUpperCase()} por 2 turnos! (${w.desc}) [${source}]`, 'weather');
    this.emit('weather', { weatherId });
  }

  // -------------------- ECOS (ARMADILHAS OCULTAS) --------------------

  checkOpponentEcho(actorSide, trigger, payload = {}) {
    const defenderSide = this.other(actorSide);
    return this.checkDefenderEcho(defenderSide, trigger, payload);
  }

  checkDefenderEcho(defenderSide, trigger, payload = {}) {
    if (this.state.winner) return null;
    const def = this.state.sides[defenderSide];
    const oppSide = this.other(defenderSide);
    const opp = this.state.sides[oppSide];
    if (!def.echo) return null;

    const card = CARDS_DB[def.echo.cardId];
    if (!card || card.echoTrigger !== trigger) return null;

    // Dispara e consome o Eco!
    def.echo = null;
    this.addLog(`🔮 ECO DISPARADO! ${def.name} revelou ${card.name}!`, 'echo');
    this.emit('echoTrigger', { side: defenderSide, card });

    if (card.id === 'eco_chama_oculta' && payload.creature) {
      const c = payload.creature;
      if (c.evasaoReady) {
        c.evasaoReady = false;
        this.addLog(`🌪️ ${c.name} usou Evasão e ignorou o dano da Chama Oculta!`, 'status');
      } else {
        c.hp -= 3;
        this.addLog(`🔥 Chama Oculta causou 3 de dano a ${c.name}!`, 'damage');
        this.cleanupDeadCreatures();
      }
      opp.burn += 2;
      this.addLog(`🔥 Chama Oculta aplicou Queimadura +2 em ${opp.name}!`, 'ability');
      return { triggered: true };
    }

    if (card.id === 'eco_contra_mare' && payload.attacker) {
      const a = payload.attacker;
      if (a.evasaoReady) {
        a.evasaoReady = false;
        this.addLog(`🌪️ ${a.name} usou Evasão e resistiu à Contra-Maré!`, 'status');
        this.healHero(defenderSide, 4, card.name);
        return { triggered: true, cancelAttack: false };
      }
      a.submerged = true;
      this.addLog(`🌊 Contra-Maré Submergiu ${a.name} e cancelou o ataque!`, 'ability');
      this.healHero(defenderSide, 4, card.name);
      return { triggered: true, cancelAttack: true };
    }

    if (card.id === 'eco_muro_runico') {
      def.tempMuralha += 4;
      this.addLog(`🪨 Muro Rúnico concedeu +4 Muralha temporária a ${def.name}!`, 'status');
      return { triggered: true };
    }

    if (card.id === 'eco_vendaval_espelho') {
      def.quanta.ar += 2;
      this.drawCard(defenderSide, false, false);
      this.addLog(`🌪️ Vendaval Espelho concedeu +2 Quanta de Ar e 1 carta para ${def.name}!`, 'quanta');
      return { triggered: true };
    }

    if (card.id === 'eco_escudo_aurora') {
      this.applyDirectDamage(oppSide, 3, card.name, true);
      return { triggered: true, reduce: 4 };
    }

    if (card.id === 'eco_dreno_abissal') {
      this.stealQuanta(defenderSide, 2);
      const dealt = this.applyDirectDamage(oppSide, 3, card.name, true);
      if (dealt > 0) this.healHero(defenderSide, dealt, card.name);
      return { triggered: true };
    }

    return { triggered: true };
  }

  // -------------------- UTILITÁRIOS --------------------

  findStrongestCreature(side) {
    const board = this.state.sides[side].board;
    if (board.length === 0) return null;
    return [...board].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  }

  declareWinner(side, reason) {
    if (this.state.winner) return;
    this.state.winner = side;
    this.state.winReason = reason;
    const winnerName = this.state.sides[side].name;
    this.addLog(`🏆 VITÓRIA DE ${winnerName.toUpperCase()}! ${reason}`, 'victory');
    this.emit('gameOver', { winner: side, reason });
  }
}
