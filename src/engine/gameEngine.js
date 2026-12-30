// ============================================================================
// Quanta: Ecos da Forja v2.0 — Motor Completo (15 Elementos, 72 Cartas, 8 Climas)
// ============================================================================
import {
  BASE_ELEMENTS,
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
export const MAX_PERMANENTS = 4;
export const FATIGUE_PILLAR_LIMIT = 6;
export const CONVERGENCE_THRESHOLD = 40;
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
    convergenceEnabled = true,
    onEvent = () => {}
  } = {}) {
    this.onEvent = onEvent;
    this.boss = boss;
    this.useUpgrades = useUpgrades;
    this.convergenceEnabled = convergenceEnabled;
    this.progress = loadProgress();

    // Determina os elementos relevantes desta partida (todos presentes nos decks + 6 base se presentes)
    const activeSet = new Set();
    for (const id of [...playerDeck, ...enemyDeck]) {
      const c = CARDS_DB[id];
      if (c && ELEMENT_ORDER.includes(c.element)) activeSet.add(c.element);
    }
    const activeElements = ELEMENT_ORDER.filter((e) => activeSet.has(e));

    this.state = {
      turn: 1,
      activeSide: 'player',
      winner: null,
      winReason: '',
      weather: null, // { id, turnsLeft }
      lastPlayedElement: null,
      lastPlayedCardBySide: { player: null, enemy: null },
      activeElements: activeElements.length > 0 ? activeElements : [...BASE_ELEMENTS],
      mulliganAvailable: true,
      log: [],
      sides: {
        player: this.createSideState(playerDeck, 'Você', true),
        enemy: this.createSideState(enemyDeck, boss ? boss.name : 'Guardião da Forja (IA)', false)
      }
    };

    // Comprar 5 cartas iniciais
    for (let i = 0; i < 5; i++) {
      this.drawCard('player', true);
      this.drawCard('enemy', true);
    }

    this.addLog('⚔️ Duelo v2.0 iniciado! 1 Quanta por elemento do deck e 5 cartas na mão.', 'system');
    if (boss) this.addLog(`👑 ${boss.name}: "${boss.intro}"`, 'boss');
    this.startTurn('player', true);
  }

  createSideState(deckIds, name, isPlayer) {
    const deckEls = new Set();
    for (const id of deckIds) {
      const c = CARDS_DB[id];
      if (c && ELEMENT_ORDER.includes(c.element)) deckEls.add(c.element);
    }
    // 1 Quanta inicial em cada elemento presente no deck (ou 6 base se vazio)
    const quanta = emptyElementMap(0);
    const startEls = deckEls.size > 0 ? [...deckEls] : BASE_ELEMENTS;
    for (const el of startEls) quanta[el] = 1;

    const shuffled = shuffle(deckIds).map((cardId) => ({
      uid: uid('h'),
      cardId,
      costDiscount: 0
    }));

    return {
      name,
      isPlayer,
      hp: MAX_HP,
      maxHp: MAX_HP,
      burn: 0,
      tempMuralha: 0,
      sacrificedThisTurn: false,
      cardsPlayedThisTurn: 0,
      cardsPlayedLastTurn: 1,
      taxThisTurn: 0,
      taxNextTurn: 0,
      mortePillarUsedTurn: false,
      quanta,
      pillars: emptyElementMap(0),
      convergence: emptyElementMap(0),
      deck: shuffled,
      hand: [],
      board: [],
      permanents: [], // [{ uid, cardId, permKind, name, element }]
      echo: null // { uid, cardId }
    };
  }

  other(side) {
    return side === 'player' ? 'enemy' : 'player';
  }

  emit(type, payload = {}) {
    try { this.onEvent({ type, ...payload }); } catch { /* ignore */ }
  }

  addLog(text, kind = 'info') {
    this.state.log.unshift({
      id: uid('log'),
      turn: this.state.turn,
      text,
      kind
    });
    if (this.state.log.length > 80) this.state.log.length = 80;
  }

  // -------------------- MULLIGAN OPCIONAL (TURNO 1) --------------------

  performMulligan(handUids = []) {
    if (!this.state.mulliganAvailable || this.state.turn !== 1 || this.state.activeSide !== 'player') {
      return { ok: false, reason: 'Mulligan só pode ser feito antes de jogar no Turno 1.' };
    }
    const s = this.state.sides.player;
    const toSwap = handUids.slice(0, 2);
    let swapped = 0;

    for (const hUid of toSwap) {
      const idx = s.hand.findIndex((h) => h.uid === hUid);
      if (idx >= 0) {
        const [removed] = s.hand.splice(idx, 1);
        s.deck.unshift(removed);
        swapped += 1;
      }
    }

    if (swapped > 0) {
      s.deck = shuffle(s.deck);
      for (let i = 0; i < swapped; i++) this.drawCard('player', true);
      this.addLog(`🔄 Mulligan: Você trocou ${swapped} carta(s) da mão inicial.`, 'system');
    }
    this.state.mulliganAvailable = false;
    return { ok: true, swapped };
  }

  // -------------------- CONSULTAS DE REGRAS --------------------

  getTotalQuanta(side) {
    const q = this.state.sides[side].quanta;
    return ELEMENT_ORDER.reduce((sum, el) => sum + (q[el] || 0), 0);
  }

  getTotalPillars(side) {
    const p = this.state.sides[side].pillars;
    return ELEMENT_ORDER.reduce((sum, el) => sum + (p[el] || 0), 0);
  }

  hasPermanent(side, permKind) {
    return this.state.sides[side].permanents.some((p) => p.permKind === permKind);
  }

  getEffectiveCardCost(card, side = 'player', handItem = null) {
    if (!card) return 0;
    if (card.type === 'pilar') return 0;
    if (card.type === 'sintese') return 2;

    let cost = card.cost;
    if (handItem?.costDiscount) {
      cost = Math.max(0, cost - handItem.costDiscount);
    }

    // Eclipse: Feitiços e Ecos custam -1 (mín. 1)
    if (this.state.weather?.id === 'eclipse' && (card.type === 'feitico' || card.type === 'eco')) {
      cost = Math.max(1, cost - 1);
    }

    // Febre do Ouro: criaturas custam +1 Quanta extra
    if (this.state.weather?.id === 'febre_do_ouro' && card.type === 'criatura') {
      cost += 1;
    }

    // Imposto Abusivo (Ganância)
    const tax = this.state.sides[side]?.taxThisTurn || 0;
    if (tax > 0) {
      cost += tax;
    }

    return Math.max(0, cost);
  }

  getEffectiveAbilityCost(ability) {
    if (!ability) return 0;
    let cost = ability.costAmount;
    if (this.state.weather?.id === 'eclipse' || this.state.weather?.id === 'obsessao') {
      cost = Math.max(1, cost - 1);
    }
    return cost;
  }

  getCreatureEffectiveAtk(creature, side = null) {
    const ownerSide = side || this.findCreatureSide(creature.uid) || 'player';
    const oppSide = this.other(ownerSide);
    let atk = creature.atk + (creature.tempAtkBonus || 0) - (creature.charmDebuff || 0);

    // Serpente da Inveja: copia o maior ATQ das criaturas inimigas em campo
    if (creature.mirrorHighestEnemy) {
      const oppBoard = this.state.sides[oppSide].board;
      if (oppBoard.length > 0) {
        const maxEnemyAtk = Math.max(...oppBoard.map((c) => c.atk));
        atk = Math.max(atk, maxEnemyAtk);
      }
    }

    // Arauto da Coroa (Supremacia): +2/+2 se for a única criatura em campo
    if (creature.supremaciaSolo && this.state.sides[ownerSide].board.length === 1) {
      atk += 2;
    }

    // Permanente: Altar da Carnificina (+2 ATQ para TODAS as criaturas em campo)
    if (this.hasPermanent('player', 'ira_altar_carnificina') || this.hasPermanent('enemy', 'ira_altar_carnificina')) {
      atk += 2;
    }

    // Permanente: Coroa Absoluta (liderando HP → criatura mais forte +2 ATQ)
    if (
      this.hasPermanent(ownerSide, 'soberba_coroa_absoluta') &&
      this.state.sides[ownerSide].hp > this.state.sides[oppSide].hp &&
      this.isStrongestOnSide(ownerSide, creature.uid)
    ) {
      atk += 2;
    }

    // Clima: Vapor (-1 ATQ global)
    if (this.state.weather?.id === 'vapor') atk -= 1;

    // Clima: Febre do Ouro (+2 ATQ global)
    if (this.state.weather?.id === 'febre_do_ouro') atk += 2;

    // Clima: Tirania Imortal (+3 ATQ na criatura mais forte)
    if (this.state.weather?.id === 'tirania_imortal' && this.isStrongestOnSide(ownerSide, creature.uid)) {
      atk += 3;
    }

    return Math.max(0, atk);
  }

  getCreatureEffectiveDreno(creature, side) {
    let d = creature.dreno || 0;
    if (this.state.weather?.id === 'tirania_imortal' && this.isStrongestOnSide(side, creature.uid)) {
      d += 2;
    }
    return d;
  }

  isStrongestOnSide(side, creatureUid) {
    const strongest = this.findStrongestCreature(side);
    return Boolean(strongest && strongest.uid === creatureUid);
  }

  isImmuneToSpellOrEffect(targetSide, creature, sourceCost = 0, isSpell = false) {
    if (!creature) return false;
    const card = CARDS_DB[creature.cardId];
    const oppSide = this.other(targetSide);

    // Arcanjo da Soberba (Soberano): imune a feitiços e efeitos de criaturas de menor custo
    if (creature.soberano && (isSpell || sourceCost < (card?.cost || 6))) {
      return true;
    }

    // Coroa Absoluta: liderando HP, criatura mais forte é imune a feitiços
    if (
      isSpell &&
      this.hasPermanent(targetSide, 'soberba_coroa_absoluta') &&
      this.state.sides[targetSide].hp > this.state.sides[oppSide].hp &&
      this.isStrongestOnSide(targetSide, creature.uid)
    ) {
      return true;
    }

    return false;
  }

  findCreatureSide(creatureUid) {
    if (this.state.sides.player.board.some((c) => c.uid === creatureUid)) return 'player';
    if (this.state.sides.enemy.board.some((c) => c.uid === creatureUid)) return 'enemy';
    return null;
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
      let eg = c.egide || 0;
      if (c.supremaciaSolo && s.board.length === 1) eg += 1;
      if (eg > 0) {
        absorb += eg;
        reflect += 1;
      }
    }
    return { absorb, reflect };
  }

  canCreatureAttackNow(side, creature) {
    if (!creature || !creature.canAttack || creature.summoningSick || creature.submerged) return false;
    const maxAttacks = this.getMaxAttacksForCreature(side, creature);
    if ((creature.attacksDone || 0) >= maxAttacks) return false;

    // Clima Tirania Imortal: apenas a criatura mais forte de cada lado pode atacar
    if (this.state.weather?.id === 'tirania_imortal' && !this.isStrongestOnSide(side, creature.uid)) {
      return false;
    }
    return true;
  }

  getMaxAttacksForCreature(side, creature) {
    if (creature.doubleStrikeWithGold && (this.state.sides[side].quanta.ganancia || 0) >= creature.doubleStrikeWithGold) {
      return 2;
    }
    return 1;
  }

  canPlayCard(side, handUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do seu turno.' };
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const item = s.hand.find((h) => h.uid === handUid);
    if (!item) return { ok: false, reason: 'Carta não encontrada na mão.' };
    const card = CARDS_DB[item.cardId];
    if (!card) return { ok: false, reason: 'Carta inválida.' };

    // Pântano da Letargia (Preguiça): oponente só pode jogar no máx. 2 cartas por turno
    if (this.hasPermanent(oppSide, 'preguica_pantano_letargia') && s.cardsPlayedThisTurn >= 2) {
      return { ok: false, reason: '🦥 Pântano da Letargia limita você a 2 cartas por turno!' };
    }

    if (card.type === 'criatura' && s.board.length >= MAX_BOARD) {
      return { ok: false, reason: 'Campo cheio (máx. 5 criaturas).' };
    }
    if (card.type === 'eco' && s.echo) {
      return { ok: false, reason: 'Slot de Eco já ocupado.' };
    }
    if (card.type === 'permanente') {
      if (s.permanents.length >= MAX_PERMANENTS) return { ok: false, reason: 'Máximo de 4 Permanentes ativos.' };
      if (s.permanents.some((p) => p.permKind === card.permKind)) {
        return { ok: false, reason: 'Este Permanente já está ativo em seu campo.' };
      }
    }
    if (card.spellKind === 'gula_banquete_sombrio' && s.board.length === 0) {
      return { ok: false, reason: 'Precisa de 1 criatura sua em campo para sacrificar.' };
    }
    if (card.spellKind === 'inveja_olho_desejo' && !this.state.lastPlayedCardBySide[oppSide]) {
      return { ok: false, reason: 'O oponente ainda não jogou nenhuma carta.' };
    }

    const cost = this.getEffectiveCardCost(card, side, item);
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
    return SYNTHESIS_CARDS.filter((syn) => syn.ingredients.every((ingId) => handIds.has(ingId)));
  }

  // -------------------- INÍCIO / FIM DE TURNO --------------------

  startTurn(side, isFirstTurn = false) {
    if (this.state.winner) return;
    this.state.activeSide = side;
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];

    s.tempMuralha = 0;
    s.mortePillarUsedTurn = false;
    s.taxThisTurn = s.taxNextTurn || 0;
    s.taxNextTurn = 0;
    s.cardsPlayedLastTurn = s.cardsPlayedThisTurn;
    s.cardsPlayedThisTurn = 0;

    if (!isFirstTurn) {
      const tempest = this.state.weather?.id === 'tempestade';
      const letargia = this.state.weather?.id === 'letargia_devoradora';
      let totalGained = 0;

      // 1. Geração de Quanta dos Pilares
      for (const el of ELEMENT_ORDER) {
        const count = s.pillars[el] || 0;
        if (count > 0) {
          let gen = count;
          if (tempest && (el === 'agua' || el === 'ar')) gen += count;
          if (letargia) gen = Math.ceil(gen / 2);
          s.quanta[el] += gen;
          totalGained += gen;
        }
      }

      // Utility Pillars (Passivas de início de turno da Expansão)
      if (s.pillars.ganancia > 0 && s.hand.length >= 5) {
        s.quanta.ganancia += 1;
        totalGained += 1;
        this.addLog(`💰 Pilar do Cofre Áureo (+5 cartas na mão): +1 💰 extra!`, 'quanta');
      }
      if (s.pillars.inveja > 0 && this.getTotalPillars(oppSide) > this.getTotalPillars(side)) {
        s.quanta.inveja += 1;
        totalGained += 1;
        this.addLog(`🐍 Pilar do Espelho Turvo (menos Pilares): +1 🐍 extra!`, 'quanta');
      }
      if (s.pillars.preguica > 0 && s.cardsPlayedLastTurn === 0) {
        s.quanta.preguica += 1;
        totalGained += 1;
        this.healHero(side, 3, 'Pilar do Relógio Parado');
      }
      if (s.pillars.soberba > 0 && s.hp > opp.hp) {
        s.quanta.soberba += 1;
        totalGained += 1;
        this.addLog(`👑 Pilar do Trono Dourado (líder em HP): +1 👑 extra!`, 'quanta');
      }

      // Criaturas que geram Quanta/efeitos no início do turno
      for (const c of s.board) {
        if (c.turnQuantaGen) {
          for (const [el, amt] of Object.entries(c.turnQuantaGen)) {
            s.quanta[el] = (s.quanta[el] || 0) + amt;
            totalGained += amt;
          }
        }
        // Florescimento (Dríade do Broto)
        if (c.florescimento) {
          if (s.hp >= s.maxHp) {
            c.atk += 1;
            c.hp += 1;
            c.maxHp += 1;
            this.addLog(`🌿 Florescimento: ${c.name} cresceu +1/+1 (${c.atk}/${c.hp})!`, 'heal');
          } else {
            this.healHero(side, 2, `${c.name} (Florescimento)`);
          }
        }
      }

      if (totalGained > 0) {
        this.addLog(`${s.name} gerou +${totalGained} Quanta${tempest ? ' (Tempestade!)' : letargia ? ' (Letargia)' : ''}.`, 'quanta');
      }

      // 2. Fadiga do Pilar (>6 do mesmo elemento)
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

      // 4. Convergência (40+ Quanta em 1 elemento por 2 turnos seguidos — opcional)
      if (this.convergenceEnabled) {
        for (const el of ELEMENT_ORDER) {
          if (s.quanta[el] >= CONVERGENCE_THRESHOLD) {
            s.convergence[el] = (s.convergence[el] || 0) + 1;
            if (s.convergence[el] >= CONVERGENCE_TURNS) {
              this.declareWinner(side, `Convergência Elemental de ${ELEMENTS[el].name} (${s.quanta[el]}${ELEMENTS[el].icon})!`);
              return;
            } else {
              this.addLog(`⚠️ ALERTA DE CONVERGÊNCIA: ${s.name} atingiu ${s.quanta[el]}${ELEMENTS[el].icon}! Falta 1 turno!`, 'highlight');
              this.emit('convergenceWarning', { side, element: el, amount: s.quanta[el] });
            }
          } else {
            s.convergence[el] = 0;
          }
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
      c.attacksDone = 0;
      c.tempAtkBonus = 0;
      if (c.charmTurns > 0) {
        c.charmTurns -= 1;
        if (c.charmTurns <= 0) c.charmDebuff = 0;
      }
      if (c.submerged) {
        c.submerged = false;
        c.canAttack = false;
        this.addLog(`🌊 ${c.name} estava Paralisada/Submersa e pula o ataque.`, 'status');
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
    const oppSide = this.other(side);

    if (side === 'player') this.state.mulliganAvailable = false;

    // Ataque automático das criaturas prontas que ainda não atacaram
    if (autoAttackRemaining) {
      const attackers = [...s.board].filter((c) => this.canCreatureAttackNow(side, c));
      for (const creature of attackers) {
        if (this.state.winner) return;
        while (s.board.some((b) => b.uid === creature.uid) && this.canCreatureAttackNow(side, creature)) {
          this.attackHero(side, creature.uid);
          if (this.state.winner) return;
        }
      }
    }

    if (this.state.winner) return;

    // Fim de turno: Permanente Caldeirão Sem Fundo (Gula)
    if (this.hasPermanent(side, 'gula_caldeirao') && s.deck.length > 0 && s.board.length > 0) {
      s.deck.pop();
      const strongest = this.findStrongestCreature(side);
      if (strongest) {
        strongest.atk += 1;
        strongest.hp += 1;
        strongest.maxHp += 1;
        this.addLog(`🍖 Caldeirão Sem Fundo descartou 1 do deck e deu +1/+1 a ${strongest.name}!`, 'ability');
      }
    }

    // Fim de turno: Clima Letargia Devoradora (+0/+2 em todas as criaturas do lado ativo)
    if (this.state.weather?.id === 'letargia_devoradora' && s.board.length > 0) {
      for (const c of s.board) {
        c.hp += 2;
        c.maxHp += 2;
      }
      this.addLog(`🦥🍖 Letargia Devoradora concedeu +0/+2 às criaturas de ${s.name}!`, 'weather');
    }

    // Devolver criaturas seduzidas pela Súcubo da Luxúria (controle por 1 turno)
    const stolenBack = s.board.filter((c) => c.returnToOwnerAtEndOfTurn);
    for (const c of stolenBack) {
      s.board = s.board.filter((b) => b.uid !== c.uid);
      c.returnToOwnerAtEndOfTurn = false;
      if (this.state.sides[oppSide].board.length < MAX_BOARD) {
        this.state.sides[oppSide].board.push(c);
        this.addLog(`🥀 ${c.name} retornou ao controle de ${this.state.sides[oppSide].name}.`, 'status');
      }
    }

    const next = oppSide;
    if (next === 'player') this.state.turn += 1;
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
      if (!silent) this.addLog(`🔥 Mão cheia (8)! ${burned?.name || 'Carta'} foi descartada.`, 'status');
      return null;
    }
    s.hand.push(next);
    if (!silent) this.emit('draw', { side, cardId: next.cardId });
    if (isExtra) {
      this.checkOpponentEcho(side, 'onOpponentHealOrDraw', { kind: 'draw' });
    }
    return next;
  }

  healHero(side, amount, source = '', skipEcho = false) {
    if (amount <= 0 || this.state.winner) return 0;
    if (this.state.weather?.id === 'vapor') {
      this.addLog(`🌫️ Vapor bloqueou a cura de ${this.state.sides[side].name}!`, 'weather');
      return 0;
    }
    const s = this.state.sides[side];
    const before = s.hp;
    const overflow = Math.max(0, s.hp + amount - s.maxHp);
    s.hp = Math.min(s.maxHp, s.hp + amount);
    const healed = s.hp - before;

    if (healed > 0 || overflow > 0) {
      if (healed > 0) {
        this.addLog(`💚 ${s.name} recuperou +${healed} HP${source ? ` (${source})` : ''}.`, 'heal');
        this.emit('heal', { side, amount: healed, source });
      }
      // Permanente: Santuário Vivo (Vida) — ao curar, criatura com menor HP ganha +1/+1
      if (this.hasPermanent(side, 'vida_santuario_vivo') && s.board.length > 0) {
        const lowest = [...s.board].sort((a, b) => a.hp - b.hp)[0];
        if (lowest) {
          lowest.atk += 1;
          lowest.hp += 1;
          lowest.maxHp += 1;
          this.addLog(`🌿 Santuário Vivo fortaleceu ${lowest.name} em +1/+1!`, 'heal');
        }
      }
      // Eco da Inveja
      if (!skipEcho && healed > 0) {
        this.checkOpponentEcho(side, 'onOpponentHealOrDraw', { kind: 'heal', amount: healed });
      }
    }
    return healed;
  }

  applyDirectDamage(targetSide, rawAmount, source = '', bypassDefenses = false) {
    if (rawAmount <= 0 || this.state.winner) return 0;
    let dmg = rawAmount;
    const target = this.state.sides[targetSide];
    const attackerSide = this.other(targetSide);

    if (!bypassDefenses) {
      const muralha = this.getTotalMuralha(targetSide);
      if (muralha > 0 && dmg > 0) dmg = Math.max(0, dmg - muralha);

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

  // -------------------- JOGAR CARTAS, FEITIÇOS, PERMANENTES, SACRIFÍCIO, SÍNTESE --------------------

  playCard(side, handUid) {
    const check = this.canPlayCard(side, handUid);
    if (!check.ok) return check;

    if (side === 'player') this.state.mulliganAvailable = false;

    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const idx = s.hand.findIndex((h) => h.uid === handUid);
    const item = s.hand.splice(idx, 1)[0];
    const card = CARDS_DB[item.cardId];
    const cost = this.getEffectiveCardCost(card, side, item);

    if (cost > 0) s.quanta[card.element] -= cost;
    s.cardsPlayedThisTurn += 1;
    this.state.lastPlayedCardBySide[side] = card.id;

    // Eco do Cofre (Ganância): dispara quando oponente joga carta de custo 4+
    if (card.cost >= 4) {
      this.checkOpponentEcho(side, 'onOpponentExpensiveCard', { card });
    }

    if (card.type === 'pilar') {
      s.pillars[card.element] += 1;
      this.addLog(`🏛️ ${s.name} ergueu ${card.name} (Total: ${s.pillars[card.element]}${ELEMENTS[card.element].icon}).`, 'quanta');
      this.emit('pillar', { side, element: card.element, cardId: card.id });
      this.resolvePillarOnEnter(side, card);
    } else if (card.type === 'eco') {
      s.echo = { uid: item.uid, cardId: card.id };
      this.addLog(`🔮 ${s.name} ocultou um Eco no campo.`, 'echo');
      this.emit('echoSet', { side, cardId: card.id });
    } else if (card.type === 'permanente') {
      s.permanents.push({
        uid: uid('perm'),
        cardId: card.id,
        permKind: card.permKind,
        name: card.name,
        element: card.element
      });
      this.addLog(`🏛️✨ ${s.name} ativou o Permanente: ${card.name}!`, 'ability');
      this.emit('permanent', { side, card });
      if (card.permKind === 'ira_altar_carnificina') {
        for (const sd of ['player', 'enemy']) {
          for (const c of this.state.sides[sd].board) {
            c.maxHp = Math.max(1, c.maxHp - 1);
            c.hp = Math.min(c.hp, c.maxHp);
          }
        }
      }
    } else if (card.type === 'feitico') {
      this.resolveSpell(side, card);
    } else if (card.type === 'criatura') {
      const creature = this.spawnCreature(side, card);
      this.emit('summon', { side, creature });
      this.resolveOnEnter(side, creature);
    }

    // Reação de Clima Compartilhado (8 climas)
    if (card.element && ELEMENT_ORDER.includes(card.element)) {
      this.checkWeatherReaction(card.element, s.name);
    }

    return { ok: true, card };
  }

  resolvePillarOnEnter(side, card) {
    const s = this.state.sides[side];
    const oppSide = this.other(side);

    if (card.healOnEnter) this.healHero(side, card.healOnEnter, card.name);
    if (card.directDamageOnEnter) {
      this.applyDirectDamage(oppSide, card.directDamageOnEnter, card.name, false);
    }
    if (card.selfDamageOnEnter && !this.state.winner) {
      this.applyDirectDamage(side, card.selfDamageOnEnter, card.name, true);
    }
    if (card.millAndGainOnEnter) {
      if (s.deck.length > 0) {
        s.deck.pop();
        s.quanta[card.millAndGainOnEnter.element] += card.millAndGainOnEnter.amount;
        this.addLog(`🍖 ${card.name} devorou 1 carta do deck para +${card.millAndGainOnEnter.amount} 🍖!`, 'quanta');
      }
    }
    if (card.charmEnemyAtkOnEnter) {
      const strongest = this.findStrongestCreature(oppSide);
      if (strongest && !this.isImmuneToSpellOrEffect(oppSide, strongest, 0, false)) {
        strongest.charmDebuff = (strongest.charmDebuff || 0) + card.charmEnemyAtkOnEnter.amount;
        strongest.charmTurns = Math.max(strongest.charmTurns || 0, card.charmEnemyAtkOnEnter.turns);
        this.addLog(`🥀 ${card.name} reduziu -${card.charmEnemyAtkOnEnter.amount} ATQ de ${strongest.name}!`, 'ability');
      }
    }
  }

  resolveSpell(side, card) {
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];

    this.addLog(`✨ ${s.name} conjurou o Feitiço ${card.name}!`, 'ability');
    this.emit('ability', { side, card });

    switch (card.spellKind) {
      case 'vida_chuva_seiva':
        this.healHero(side, 8, card.name);
        for (const c of s.board) {
          c.hp += 3;
          c.maxHp += 3;
        }
        if (s.board.length > 0) this.addLog(`🌿 Chuva de Seiva deu +0/+3 às criaturas de ${s.name}!`, 'heal');
        break;

      case 'morte_colheita_sombria': {
        this.applyDirectDamage(side, 3, `${card.name} (Custo de Vida)`, true);
        if (this.state.winner) return;
        const target = this.findStrongestTargetableEnemy(oppSide, card.cost, true);
        if (target) {
          if (target.evasaoReady) {
            target.evasaoReady = false;
            this.addLog(`🌪️ ${target.name} usou Evasão e evitou Colheita Sombria!`, 'status');
          } else {
            target.hp = 0;
            this.addLog(`💀 Colheita Sombria destruiu ${target.name}!`, 'death');
            this.cleanupDeadCreatures();
          }
        }
        this.drawCard(side, false, true);
        break;
      }

      case 'ira_furia_incontida':
        this.applyDirectDamage(oppSide, 6, card.name, false);
        if (!this.state.winner) this.applyDirectDamage(side, 2, card.name, true);
        break;

      case 'ganancia_imposto_abusivo':
        this.stealQuanta(side, 2);
        opp.taxNextTurn = (opp.taxNextTurn || 0) + 1;
        this.addLog(`💰 Imposto Abusivo aumentou em +1 o custo das cartas de ${opp.name} no próximo turno!`, 'quanta');
        break;

      case 'inveja_olho_desejo': {
        const lastId = this.state.lastPlayedCardBySide[oppSide];
        if (lastId && CARDS_DB[lastId] && s.hand.length < MAX_HAND) {
          s.hand.push({ uid: uid('h'), cardId: lastId, costDiscount: 1 });
          this.addLog(`🐍 Olho do Desejo copiou ${CARDS_DB[lastId].name} para a mão de ${s.name} (-1 custo)!`, 'ability');
        }
        break;
      }

      case 'preguica_bocejo_temporal':
        for (const c of opp.board) {
          if (this.isImmuneToSpellOrEffect(oppSide, c, card.cost, true)) continue;
          if (c.evasaoReady) {
            c.evasaoReady = false;
            this.addLog(`🌪️ ${c.name} evadiu de Bocejo Temporal!`, 'status');
          } else {
            c.submerged = true;
          }
        }
        this.addLog(`🦥 Bocejo Temporal paralisou as criaturas de ${opp.name}!`, 'ability');
        this.healHero(side, 4, card.name);
        break;

      case 'gula_banquete_sombrio': {
        const victim = [...s.board].sort((a, b) => a.hp - b.hp)[0];
        if (victim) {
          const healAmt = Math.max(2, victim.hp * 2);
          victim.hp = 0;
          this.addLog(`🍖 Banquete Sombrio sacrificou ${victim.name}!`, 'death');
          this.cleanupDeadCreatures();
          this.healHero(side, healAmt, card.name);
          this.drawCard(side, false, true);
          this.drawCard(side, false, true);
        }
        break;
      }

      case 'luxuria_beijo_traicoeiro': {
        const target = this.findStrongestTargetableEnemy(oppSide, card.cost, true);
        if (target) {
          const dmg = this.getCreatureEffectiveAtk(target, oppSide);
          this.addLog(`🥀 Beijo Traiçoeiro fez ${target.name} atacar ${opp.name}!`, 'ability');
          this.applyDirectDamage(oppSide, dmg, `${target.name} (Beijo Traiçoeiro)`, false);
        }
        break;
      }

      case 'soberba_decreto_imperial': {
        const champion = this.findStrongestCreature(side);
        if (champion) {
          champion.atk += 3;
          champion.hp += 2;
          champion.maxHp += 2;
          this.addLog(`👑 Decreto Imperial fortaleceu ${champion.name} em +3/+2!`, 'ability');
          const atkVal = this.getCreatureEffectiveAtk(champion, side);
          this.applyDirectDamage(oppSide, atkVal, `${champion.name} (Decreto Imperial)`, false);
        }
        for (const c of [...opp.board]) {
          const cd = CARDS_DB[c.cardId];
          if ((cd?.cost || 0) <= 2 && !this.isImmuneToSpellOrEffect(oppSide, c, card.cost, true)) {
            this.damageCreature(oppSide, c, 3, card.name, true);
          }
        }
        this.cleanupDeadCreatures();
        break;
      }
    }
  }

  spawnCreature(side, card) {
    const s = this.state.sides[side];
    const upgradeLvl = side === 'player' && this.useUpgrades ? getCardUpgradeLevel(card.id, this.progress) : 0;
    const stats = getCardStatsWithUpgrade(card, upgradeLvl);

    let maxHp = stats.hp;
    if (this.hasPermanent('player', 'ira_altar_carnificina') || this.hasPermanent('enemy', 'ira_altar_carnificina')) {
      maxHp = Math.max(1, maxHp - 1);
    }

    const creature = {
      uid: uid('b'),
      cardId: card.id,
      name: card.name,
      element: card.element,
      atk: stats.atk,
      baseAtk: stats.atk,
      hp: maxHp,
      maxHp,
      upgradeLvl,
      muralha: card.muralha || 0,
      egide: card.egide || 0,
      dreno: card.dreno || 0,
      evasao: Boolean(card.evasao),
      evasaoReady: Boolean(card.evasao),
      burnOnAttack: card.burnOnAttack || 0,
      turnQuantaGen: card.turnQuantaGen || null,
      activeAbility: card.activeAbility || null,
      // Novas keywords v2.0
      florescimento: Boolean(card.florescimento),
      rebirthReady: Boolean(card.rebirthOnce),
      exumarOnDeath: card.exumarOnDeath || null,
      deathtouch: Boolean(card.deathtouch),
      drainOnKill: card.drainOnKill || 0,
      furiaOnDamage: card.furiaOnDamage || 0,
      tributoOnAttack: Boolean(card.tributoOnAttack),
      stealQuantaOnAttack: card.stealQuantaOnAttack || 0,
      doubleStrikeWithGold: card.doubleStrikeWithGold || 0,
      mirrorHighestEnemy: Boolean(card.mirrorHighestEnemy),
      defensor: Boolean(card.defensor),
      paralyzeAttacker: Boolean(card.paralyzeAttacker),
      supremaciaSolo: Boolean(card.supremaciaSolo),
      soberano: Boolean(card.soberano),
      tempAtkBonus: card.tempAtkOnEnter || 0,
      charmDebuff: 0,
      charmTurns: 0,
      returnToOwnerAtEndOfTurn: false,
      submerged: false,
      summoningSick: !card.haste,
      canAttack: Boolean(card.haste),
      attacksDone: 0,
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

    if (card.selfDamageOnEnter) {
      this.applyDirectDamage(side, card.selfDamageOnEnter, creature.name, true);
      if (this.state.winner) return;
    }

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
      this.addLog(`✨ ${creature.name} purificou ${s.burn} de Queimadura!`, 'heal');
      s.burn = 0;
    }

    if (card.tempMuralhaOnEnter) {
      s.tempMuralha += card.tempMuralhaOnEnter;
      this.addLog(`🪨 ${creature.name} ergueu +${card.tempMuralhaOnEnter} Muralha temporária!`, 'status');
    }

    if (card.stealQuantaOnEnter) this.stealQuanta(side, card.stealQuantaOnEnter);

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
      const strongest = this.findStrongestTargetableEnemy(oppSide, card.cost, false);
      if (strongest) {
        if (strongest.evasaoReady) {
          strongest.evasaoReady = false;
          this.addLog(`🌪️ ${strongest.name} usou Evasão e evitou Paralisia/Submergir!`, 'status');
        } else {
          strongest.submerged = true;
          this.addLog(`🌊 ${creature.name} paralisou ${strongest.name} por 1 turno!`, 'ability');
        }
      }
    }

    if (card.bounceStrongestOnEnter) {
      const strongest = this.findStrongestTargetableEnemy(oppSide, card.cost, false);
      if (strongest) {
        if (strongest.evasaoReady) {
          strongest.evasaoReady = false;
          this.addLog(`🌪️ ${strongest.name} usou Evasão e evitou Bounce!`, 'status');
        } else {
          opp.board = opp.board.filter((c) => c.uid !== strongest.uid);
          if (opp.hand.length < MAX_HAND) opp.hand.push({ uid: uid('h'), cardId: strongest.cardId, costDiscount: 0 });
          this.addLog(`🌪️ ${creature.name} devolveu ${strongest.name} para a mão de ${opp.name}!`, 'ability');
        }
      }
    }

    // Mímico Espelhado (Inveja): copia criatura inimiga de menor custo
    if (card.mimicLowestEnemyOnEnter && opp.board.length > 0) {
      const sorted = [...opp.board].sort((a, b) => (CARDS_DB[a.cardId]?.cost || 0) - (CARDS_DB[b.cardId]?.cost || 0));
      const target = sorted[0];
      if (target) {
        creature.atk = target.atk;
        creature.baseAtk = target.atk;
        creature.hp = target.hp;
        creature.maxHp = target.maxHp;
        creature.muralha = target.muralha;
        creature.egide = target.egide;
        creature.dreno = target.dreno;
        creature.deathtouch = target.deathtouch;
        creature.evasaoReady = target.evasaoReady;
        creature.name = `Mímico (${target.name})`;
        this.addLog(`🐍 Mímico Espelhado copiou ${target.name} (${creature.atk}/${creature.hp})!`, 'ability');
      }
    }

    // Larva Voraz (Gula): sacrifica 1 Pilar seu para ganhar +3/+3
    if (card.devourPillarOnEnter) {
      const bestEl = ELEMENT_ORDER.find((el) => (s.pillars[el] || 0) > 0);
      if (bestEl) {
        s.pillars[bestEl] -= 1;
        creature.atk += 3;
        creature.hp += 3;
        creature.maxHp += 3;
        this.addLog(`🍖 Larva Voraz devorou 1 Pilar de ${ELEMENTS[bestEl].name} e cresceu para ${creature.atk}/${creature.hp}!`, 'ability');
      }
    }

    // Behemoth da Gula: destrói a criatura com menor HP em campo (exceto si mesmo) e absorve atributos
    if (card.devourLowestOnEnter) {
      const allOthers = [
        ...opp.board.map((c) => ({ side: oppSide, c })),
        ...s.board.filter((c) => c.uid !== creature.uid).map((c) => ({ side, c }))
      ].filter((x) => x.side === side || !this.isImmuneToSpellOrEffect(oppSide, x.c, card.cost, false));

      if (allOthers.length > 0) {
        allOthers.sort((a, b) => a.c.hp - b.c.hp);
        const meal = allOthers[0];
        const bonusAtk = Math.max(0, meal.c.atk);
        const bonusHp = Math.max(0, meal.c.hp);
        meal.c.hp = 0;
        creature.atk += bonusAtk;
        creature.hp += bonusHp;
        creature.maxHp += bonusHp;
        this.addLog(`🍖 Behemoth da Gula devorou ${meal.c.name} e absorveu +${bonusAtk}/+${bonusHp}!`, 'ability');
        this.cleanupDeadCreatures();
      }
    }

    // Encanto (Ninfa do Véu)
    if (card.charmEnemyAtkOnEnter) {
      const strongest = this.findStrongestTargetableEnemy(oppSide, card.cost, false);
      if (strongest) {
        strongest.charmDebuff = (strongest.charmDebuff || 0) + card.charmEnemyAtkOnEnter.amount;
        strongest.charmTurns = Math.max(strongest.charmTurns || 0, card.charmEnemyAtkOnEnter.turns);
        this.addLog(`🥀 ${creature.name} encantou ${strongest.name} (-${card.charmEnemyAtkOnEnter.amount} ATQ por ${card.charmEnemyAtkOnEnter.turns}t)!`, 'ability');
      }
    }

    // Súcubo da Luxúria (Sedução): toma controle de 1 criatura inimiga por 1 turno!
    if (card.mindControlOnEnter && s.board.length < MAX_BOARD) {
      const target = this.findStrongestTargetableEnemy(oppSide, card.cost, false);
      if (target) {
        opp.board = opp.board.filter((c) => c.uid !== target.uid);
        target.summoningSick = false;
        target.submerged = false;
        target.canAttack = true;
        target.attacksDone = 0;
        target.returnToOwnerAtEndOfTurn = true;
        s.board.push(target);
        this.addLog(`🥀 SEDUÇÃO! ${creature.name} tomou o controle de ${target.name} neste turno!`, 'ability');
      }
    }

    if (card.triggerWeatherOnEnter) {
      this.activateWeather(card.triggerWeatherOnEnter, creature.name);
    }
  }

  sacrificeForPillar(side, handUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    if (s.sacrificedThisTurn) return { ok: false, reason: 'Você já sacrificou uma carta neste turno.' };

    const idx = s.hand.findIndex((h) => h.uid === handUid);
    if (idx < 0) return { ok: false, reason: 'Carta não encontrada.' };

    if (side === 'player') this.state.mulliganAvailable = false;

    const [removed] = s.hand.splice(idx, 1);
    const card = CARDS_DB[removed.cardId];
    const el = ELEMENT_ORDER.includes(card.element) ? card.element : 'fogo';

    s.sacrificedThisTurn = true;
    s.pillars[el] += 1;
    this.addLog(`🔥 Sacrifício de Pilar: ${s.name} converteu ${card.name} em +1 Pilar de ${ELEMENTS[el].name}!`, 'quanta');
    this.emit('pillar', { side, element: el, sacrifice: true });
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

    if (side === 'player') this.state.mulliganAvailable = false;

    const indices = [idx1, idx2].sort((a, b) => b - a);
    indices.forEach((i) => s.hand.splice(i, 1));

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
        : this.findStrongestTargetableEnemy(oppSide, CARDS_DB[creature.cardId]?.cost || 3, false);
      if (!target) {
        s.quanta[ab.costElement] += cost;
        creature.abilityUsed = false;
        return { ok: false, reason: 'Nenhuma criatura inimiga elegível.' };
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
    return { ok: true };
  }

  // -------------------- COMBATE --------------------

  damageCreature(side, creature, amount, source = '', isAbilityOrSpell = false) {
    if (!creature || amount <= 0) return 0;
    if (isAbilityOrSpell && creature.evasaoReady) {
      creature.evasaoReady = false;
      this.addLog(`🌪️ ${creature.name} usou Evasão e ignorou dano de ${source}!`, 'status');
      return 0;
    }
    creature.hp -= amount;
    // Fúria (Colosso da Ira): ganha +1 ATQ permanente sempre que sofre dano
    if (creature.furiaOnDamage > 0 && creature.hp > 0) {
      creature.atk += creature.furiaOnDamage;
      this.addLog(`💢 FÚRIA! ${creature.name} ganhou +${creature.furiaOnDamage} ATQ permanente (${creature.atk}/${creature.hp})!`, 'ability');
    }
    return amount;
  }

  attackHero(side, attackerUid) {
    if (this.state.winner || this.state.activeSide !== side) return { ok: false, reason: 'Fora do turno.' };
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];
    const attacker = s.board.find((c) => c.uid === attackerUid);
    if (!attacker) return { ok: false, reason: 'Criatura não encontrada.' };
    if (!this.canCreatureAttackNow(side, attacker)) {
      return { ok: false, reason: 'Esta criatura não pode atacar agora.' };
    }

    attacker.attacksDone = (attacker.attacksDone || 0) + 1;
    let atk = this.getCreatureEffectiveAtk(attacker, side);

    // Clima Obsessão: 25% de chance de errar o ataque
    if (this.state.weather?.id === 'obsessao' && Math.random() < 0.25) {
      this.addLog(`🐍🥀 Obsessão! ${attacker.name} se distraiu e errou o ataque!`, 'weather');
      return { ok: true, missed: true };
    }

    // Eco da Sedução (Luxúria) se for a criatura inimiga mais forte atacando
    if (this.isStrongestOnSide(side, attacker.uid)) {
      const sedEcho = this.checkDefenderEcho(oppSide, 'onStrongestEnemyAttack', { attacker, atk });
      if (sedEcho?.halveDamage) {
        atk = Math.floor(atk / 2);
      }
    }

    this.emit('attack', { side, attackerUid, target: 'hero' });
    this.applyDirectDamage(oppSide, atk, attacker.name, false);
    if (this.state.winner) return { ok: true };

    this.resolveOnAttackEffects(side, attacker);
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
    if (!this.canCreatureAttackNow(side, attacker)) {
      return { ok: false, reason: 'Esta criatura não pode atacar agora.' };
    }

    attacker.attacksDone = (attacker.attacksDone || 0) + 1;

    if (this.state.weather?.id === 'obsessao' && Math.random() < 0.25) {
      this.addLog(`🐍🥀 Obsessão! ${attacker.name} errou o golpe contra ${defender.name}!`, 'weather');
      return { ok: true, missed: true };
    }

    const atkVal = this.getCreatureEffectiveAtk(attacker, side);
    const defAtkVal = this.getCreatureEffectiveAtk(defender, oppSide);

    this.emit('attack', { side, attackerUid, targetUid });
    this.addLog(`⚔️ ${attacker.name} (${atkVal}) colidiu com ${defender.name} (${defAtkVal})!`, 'combat');

    // Troca de dano
    this.damageCreature(oppSide, defender, atkVal, attacker.name, false);
    this.damageCreature(side, attacker, defAtkVal, defender.name, false);

    // Toque da Morte (Ceifador Ancestral)
    if (attacker.deathtouch && atkVal > 0 && defender.hp > 0) {
      defender.hp = 0;
      this.addLog(`💀 Toque da Morte de ${attacker.name} ceifou ${defender.name}!`, 'death');
    }
    if (defender.deathtouch && defAtkVal > 0 && attacker.hp > 0) {
      attacker.hp = 0;
      this.addLog(`💀 Toque da Morte de ${defender.name} ceifou ${attacker.name}!`, 'death');
    }

    // Titã da Preguiça (Defensor): paralisa o atacante por 1 turno
    if (defender.paralyzeAttacker && attacker.hp > 0) {
      attacker.submerged = true;
      this.addLog(`🦥 ${defender.name} paralisou ${attacker.name} por 1 turno!`, 'status');
    }

    // Ceifador Ancestral: ao derrotar criatura, drena 2 HP do oponente
    if (defender.hp <= 0 && attacker.drainOnKill > 0) {
      const dealt = this.applyDirectDamage(oppSide, attacker.drainOnKill, `${attacker.name} (Ceifa)`, true);
      if (dealt > 0 && !this.state.winner) this.healHero(side, dealt, attacker.name);
    }

    this.resolveOnAttackEffects(side, attacker, true);
    this.cleanupDeadCreatures();
    return { ok: true };
  }

  resolveOnAttackEffects(side, attacker, isCreatureCombat = false) {
    const s = this.state.sides[side];
    const oppSide = this.other(side);
    const opp = this.state.sides[oppSide];

    if (!isCreatureCombat && attacker.burnOnAttack > 0) {
      opp.burn += attacker.burnOnAttack;
      this.addLog(`🔥 ${attacker.name} aplicou Queimadura +${attacker.burnOnAttack} em ${opp.name}!`, 'ability');
    }

    const dreno = this.getCreatureEffectiveDreno(attacker, side);
    if (dreno > 0) {
      this.healHero(side, dreno, `${attacker.name} (Dreno)`);
    }

    // Duende Cobrador (Tributo)
    if (attacker.tributoOnAttack) {
      s.quanta.ganancia += 1;
      this.addLog(`💰 Tributo: ${attacker.name} gerou +1 💰!`, 'quanta');
      if (s.hand.length < 4) this.drawCard(side, false, true);
    }

    // Dragão da Ganância: rouba 2 Quanta ao atacar
    if (attacker.stealQuantaOnAttack > 0) {
      this.stealQuanta(side, attacker.stealQuantaOnAttack);
    }
  }

  cleanupDeadCreatures() {
    for (const side of ['player', 'enemy']) {
      const s = this.state.sides[side];
      const oppSide = this.other(side);
      const dead = s.board.filter((c) => c.hp <= 0);
      if (dead.length === 0) continue;

      const survivors = s.board.filter((c) => c.hp > 0);
      const revived = [];

      for (const d of dead) {
        // 1. Fênix de Gaia: Renasce com 1 HP na primeira morte
        if (d.rebirthReady) {
          d.rebirthReady = false;
          d.hp = 1;
          revived.push(d);
          this.addLog(`🌿🔥 RENASCIMENTO! ${d.name} renasceu das cinzas com 1 HP!`, 'heal');
          this.emit('heal', { side, amount: 1, source: 'Renascimento' });
          continue;
        }

        // 2. Eco da Sepultura (Morte): reanima imediatamente com 2 HP
        const sepEcho = this.checkDefenderEcho(side, 'onAllyDeath', { creature: d });
        if (sepEcho?.revive) {
          d.hp = 2;
          d.maxHp = Math.max(d.maxHp, 2);
          revived.push(d);
          continue;
        }

        // Morte definitiva
        this.addLog(`💀 ${d.name} (${s.name}) foi destruída.`, 'death');
        this.emit('death', { side, creature: d });

        // Exumar (Carniçal do Ossuário)
        if (d.exumarOnDeath) {
          s.quanta.morte += d.exumarOnDeath.quanta;
          this.addLog(`💀 Exumar: ${d.name} gerou +${d.exumarOnDeath.quanta} 💀!`, 'quanta');
          if (!this.state.winner) {
            this.applyDirectDamage(oppSide, d.exumarOnDeath.damage, `${d.name} (Exumar)`, false);
          }
        }

        // Pilar do Ossuário (Morte): gera +1 💀 quando uma criatura morre (1x/turno por lado)
        for (const sd of ['player', 'enemy']) {
          const stSide = this.state.sides[sd];
          if (stSide.pillars.morte > 0 && !stSide.mortePillarUsedTurn) {
            stSide.mortePillarUsedTurn = true;
            stSide.quanta.morte += 1;
            this.addLog(`💀 Pilar do Ossuário de ${stSide.name} coletou +1 💀 da morte!`, 'quanta');
          }
        }

        // Clima Ciclo Espectral (Vida + Morte): controlador compra 1 carta e ganha +2 HP
        if (this.state.weather?.id === 'ciclo_espectral' && !this.state.winner) {
          this.drawCard(side, false, true);
          this.healHero(side, 2, 'Ciclo Espectral');
        }
      }

      s.board = [...survivors, ...revived].slice(0, MAX_BOARD);
    }
  }

  // -------------------- CLIMA COMPARTILHADO (8 CLIMAS) --------------------

  checkWeatherReaction(newElement, actorName) {
    const prev = this.state.lastPlayedElement;
    this.state.lastPlayedElement = newElement;
    if (!prev || prev === newElement) return;

    for (const weather of Object.values(WEATHERS)) {
      const [a, b] = weather.combo;
      if ((prev === a && newElement === b) || (prev === b && newElement === a)) {
        this.activateWeather(weather.id, `${ELEMENTS[prev].icon} + ${ELEMENTS[newElement].icon} (${actorName})`);
        this.state.lastPlayedElement = null;
        break;
      }
    }
  }

  activateWeather(weatherId, source = '') {
    const w = WEATHERS[weatherId];
    if (!w) return;
    this.state.weather = { id: weatherId, turnsLeft: 2 };
    this.addLog(`${w.icon} CLIMA ALTERADO: ${w.name.toUpperCase()} (2t)! ${w.desc} [${source}]`, 'weather');
    this.emit('weather', { weatherId });
  }

  // -------------------- ECOS (ARMADILHAS OCULTAS) --------------------

  checkOpponentEcho(actorSide, trigger, payload = {}) {
    return this.checkDefenderEcho(this.other(actorSide), trigger, payload);
  }

  checkDefenderEcho(defenderSide, trigger, payload = {}) {
    if (this.state.winner) return null;
    const def = this.state.sides[defenderSide];
    const oppSide = this.other(defenderSide);
    const opp = this.state.sides[oppSide];
    if (!def.echo) return null;

    const card = CARDS_DB[def.echo.cardId];
    if (!card || card.echoTrigger !== trigger) return null;

    def.echo = null;
    this.addLog(`🔮 ECO REVELADO! ${def.name} disparou ${card.name}!`, 'echo');
    this.emit('echoTrigger', { side: defenderSide, card });

    if (card.id === 'morte_eco_01' && payload.creature) {
      this.addLog(`💀 Eco da Sepultura reanimou ${payload.creature.name} com 2 HP!`, 'echo');
      return { triggered: true, revive: true };
    }

    if (card.id === 'ganancia_eco_01') {
      def.quanta.ganancia += 3;
      this.drawCard(defenderSide, false, false);
      this.addLog(`💰 Eco do Cofre concedeu +3 💰 e 1 carta para ${def.name}!`, 'quanta');
      return { triggered: true };
    }

    if (card.id === 'inveja_eco_01') {
      if (payload.kind === 'heal' && payload.amount > 0) {
        this.healHero(defenderSide, payload.amount, card.name, true);
      } else if (payload.kind === 'draw') {
        this.drawCard(defenderSide, false, false);
      }
      return { triggered: true };
    }

    if (card.id === 'luxuria_eco_01' && payload.attacker) {
      const others = opp.board.filter((c) => c.uid !== payload.attacker.uid);
      const half = Math.ceil((payload.atk || 2) / 2);
      if (others.length > 0) {
        this.damageCreature(oppSide, others[0], half, card.name, true);
        this.addLog(`🥀 Eco da Sedução redirecionou ${half} de dano para ${others[0].name}!`, 'echo');
        this.cleanupDeadCreatures();
      } else {
        this.healHero(defenderSide, 4, card.name, true);
      }
      return { triggered: true, halveDamage: true };
    }

    return { triggered: true };
  }

  // -------------------- UTILITÁRIOS --------------------

  findStrongestCreature(side) {
    const board = this.state.sides[side].board;
    if (board.length === 0) return null;
    return [...board].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
  }

  findStrongestTargetableEnemy(oppSide, sourceCost = 0, isSpell = false) {
    const eligible = this.state.sides[oppSide].board.filter(
      (c) => !this.isImmuneToSpellOrEffect(oppSide, c, sourceCost, isSpell)
    );
    if (eligible.length === 0) return null;
    return [...eligible].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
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
