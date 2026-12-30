// ============================================================================
// Quanta: Ecos da Forja v2.0 — Inteligência Artificial Tática (15 Elementos)
// ============================================================================
import { CARDS_DB, ELEMENT_ORDER } from '../data/cards.js';
import { FATIGUE_PILLAR_LIMIT, MAX_BOARD } from './gameEngine.js';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runEnemyTurn(engine, onStep = () => {}) {
  const side = 'enemy';
  if (engine.state.winner || engine.state.activeSide !== side) return;

  await delay(500);

  // 1. Síntese Lendária se disponível
  const syntheses = engine.getAvailableSyntheses(side);
  if (syntheses.length > 0 && !engine.state.winner) {
    engine.performSynthesis(side, syntheses[0].id);
    onStep();
    await delay(600);
  }

  // 2. Baixar Pilares da mão (evitando Fadiga > 6 e respeitando Pântano da Letargia)
  let playedPillar = true;
  while (playedPillar && !engine.state.winner) {
    playedPillar = false;
    const s = engine.state.sides[side];
    const pillarCard = s.hand.find((h) => {
      const c = CARDS_DB[h.cardId];
      return c?.type === 'pilar' && (s.pillars[c.element] || 0) < FATIGUE_PILLAR_LIMIT && engine.canPlayCard(side, h.uid).ok;
    });
    if (pillarCard) {
      engine.playCard(side, pillarCard.uid);
      playedPillar = true;
      onStep();
      await delay(380);
    }
  }

  if (engine.state.winner) return;

  // 3. Sacrifício de Pilar tático
  const enemyState = engine.state.sides[side];
  const totalPillars = ELEMENT_ORDER.reduce((a, el) => a + (enemyState.pillars[el] || 0), 0);
  if (!enemyState.sacrificedThisTurn && enemyState.hand.length >= 4 && totalPillars < 7) {
    const candidate = enemyState.hand.find((h) => {
      const c = CARDS_DB[h.cardId];
      if (!c || c.type === 'pilar') return false;
      const curPil = enemyState.pillars[c.element] || 0;
      const curQ = enemyState.quanta[c.element] || 0;
      return curPil < 2 && curQ < c.cost && c.cost >= 3;
    });
    if (candidate) {
      engine.sacrificeForPillar(side, candidate.uid);
      onStep();
      await delay(400);
    }
  }

  if (engine.state.winner) return;

  // 4. Ativar Permanentes ou Ecos jogáveis
  for (const h of [...engine.state.sides[side].hand]) {
    if (engine.state.winner) return;
    const c = CARDS_DB[h.cardId];
    if (!c || (c.type !== 'permanente' && c.type !== 'eco')) continue;
    if (engine.canPlayCard(side, h.uid).ok) {
      engine.playCard(side, h.uid);
      onStep();
      await delay(420);
    }
  }

  if (engine.state.winner) return;

  // 5. Conjurar Feitiços quando fizerem sentido tático
  for (const h of [...engine.state.sides[side].hand]) {
    if (engine.state.winner) return;
    const c = CARDS_DB[h.cardId];
    if (!c || c.type !== 'feitico') continue;
    if (!engine.canPlayCard(side, h.uid).ok) continue;

    const s = engine.state.sides[side];
    const p = engine.state.sides.player;
    let worth = true;
    if (c.spellKind === 'vida_chuva_seiva' && s.hp > 90 && s.board.length === 0) worth = false;
    if (c.spellKind === 'morte_colheita_sombria' && (p.board.length === 0 || s.hp <= 10)) worth = false;
    if (c.spellKind === 'preguica_bocejo_temporal' && p.board.length === 0 && s.hp > 85) worth = false;
    if (c.spellKind === 'luxuria_beijo_traicoeiro' && p.board.length === 0) worth = false;
    if (c.spellKind === 'soberba_decreto_imperial' && s.board.length === 0) worth = false;
    if (c.spellKind === 'gula_banquete_sombrio' && (s.board.length < 2 || s.hp > 75)) worth = false;

    if (worth) {
      engine.playCard(side, h.uid);
      onStep();
      await delay(460);
    }
  }

  if (engine.state.winner) return;

  // 6. Invocar Criaturas (pontuação tática)
  let summoned = true;
  while (summoned && !engine.state.winner) {
    summoned = false;
    const s = engine.state.sides[side];
    const player = engine.state.sides.player;
    if (s.board.length >= MAX_BOARD) break;

    const playable = s.hand
      .filter((h) => {
        const c = CARDS_DB[h.cardId];
        return c?.type === 'criatura' && engine.canPlayCard(side, h.uid).ok;
      })
      .map((h) => {
        const c = CARDS_DB[h.cardId];
        let score = c.atk * 2 + c.hp * 1.5 + c.cost;
        if (c.legendary) score += 6;
        if (s.hp < 55 && c.healOnEnter) score += 10;
        if (s.burn >= 2 && c.cleanseBurnOnEnter) score += 12;
        if (player.board.length > 0 && (c.bounceStrongestOnEnter || c.submergeStrongestOnEnter || c.mindControlOnEnter)) score += 10;
        if (c.drawOnEnter) score += 4;
        if (c.stealQuantaOnEnter) score += 5;
        return { h, score };
      })
      .sort((a, b) => b.score - a.score);

    if (playable.length > 0) {
      engine.playCard(side, playable[0].h.uid);
      summoned = true;
      onStep();
      await delay(480);
    }
  }

  if (engine.state.winner) return;

  // 7. Habilidades Ativas
  for (const creature of [...engine.state.sides[side].board]) {
    if (engine.state.winner) return;
    if (!creature.activeAbility || creature.abilityUsed) continue;
    const ab = creature.activeAbility;
    const cost = engine.getEffectiveAbilityCost(ab);
    if ((engine.state.sides[side].quanta[ab.costElement] || 0) < cost) continue;
    if (ab.type === 'submergeEnemy' && engine.state.sides.player.board.length === 0) continue;

    const res = engine.useActiveAbility(side, creature.uid);
    if (res.ok) {
      onStep();
      await delay(420);
    }
  }

  if (engine.state.winner) return;

  // 8. Combate Tático (com suporte a Ataque Duplo do Dragão da Ganância e Toque da Morte)
  for (const attacker of [...engine.state.sides[side].board]) {
    if (engine.state.winner) return;
    while (
      engine.state.sides[side].board.some((b) => b.uid === attacker.uid) &&
      engine.canCreatureAttackNow(side, attacker) &&
      !engine.state.winner
    ) {
      const playerBoard = engine.state.sides.player.board;
      const myAtk = engine.getCreatureEffectiveAtk(attacker, side);

      let bestTarget = null;
      if (playerBoard.length > 0 && engine.state.sides.player.hp > myAtk) {
        // Se tiver Toque da Morte, busca a maior criatura inimiga
        if (attacker.deathtouch) {
          bestTarget = [...playerBoard].sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))[0];
        } else {
          const favorable = playerBoard
            .filter((t) => t.hp <= myAtk && engine.getCreatureEffectiveAtk(t, 'player') < attacker.hp && !t.paralyzeAttacker)
            .sort((a, b) => (b.atk + b.muralha * 2 + b.egide * 2) - (a.atk + a.muralha * 2 + a.egide * 2));
          if (favorable.length > 0) {
            bestTarget = favorable[0];
          } else {
            const priority = playerBoard
              .filter((t) => t.hp <= myAtk && (t.muralha >= 2 || t.egide >= 2 || t.atk >= 6))
              .sort((a, b) => b.atk - a.atk);
            if (priority.length > 0) bestTarget = priority[0];
          }
        }
      }

      if (bestTarget) engine.attackCreature(side, attacker.uid, bestTarget.uid);
      else engine.attackHero(side, attacker.uid);

      onStep();
      await delay(440);
    }
  }

  if (engine.state.winner) return;
  await delay(260);
  engine.endTurn(false);
  onStep();
}
