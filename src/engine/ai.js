// ============================================================================
// Quanta: Ecos da Forja — Inteligência Artificial Tática
// ============================================================================
import { CARDS_DB, ELEMENT_ORDER } from '../data/cards.js';
import { FATIGUE_PILLAR_LIMIT, MAX_BOARD } from './gameEngine.js';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runEnemyTurn(engine, onStep = () => {}) {
  const side = 'enemy';
  if (engine.state.winner || engine.state.activeSide !== side) return;

  await delay(550);

  // 1. Verificar Síntese Lendária disponível!
  const syntheses = engine.getAvailableSyntheses(side);
  if (syntheses.length > 0 && !engine.state.winner) {
    engine.performSynthesis(side, syntheses[0].id);
    onStep();
    await delay(650);
  }

  // 2. Baixar Pilares da mão (evitando ultrapassar o limite de Fadiga > 6)
  let playedPillar = true;
  while (playedPillar && !engine.state.winner) {
    playedPillar = false;
    const s = engine.state.sides[side];
    const pillarCard = s.hand.find((h) => {
      const c = CARDS_DB[h.cardId];
      return c?.type === 'pilar' && (s.pillars[c.element] || 0) < FATIGUE_PILLAR_LIMIT;
    });
    if (pillarCard) {
      engine.playCard(side, pillarCard.uid);
      playedPillar = true;
      onStep();
      await delay(420);
    }
  }

  if (engine.state.winner) return;

  // 3. Sacrifício de Pilar inteligente (se tiver poucos pilares totais e carta cara travada na mão)
  const enemyState = engine.state.sides[side];
  const totalPillars = ELEMENT_ORDER.reduce((a, el) => a + (enemyState.pillars[el] || 0), 0);
  if (!enemyState.sacrificedThisTurn && enemyState.hand.length >= 4 && totalPillars < 7) {
    // Escolhe carta cujo elemento tem 0 pilares ou custo alto sem quanta suficiente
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
      await delay(450);
    }
  }

  if (engine.state.winner) return;

  // 4. Preparar Eco se tiver slot vazio e Quanta sobrando
  const echoItem = enemyState.hand.find((h) => {
    const c = CARDS_DB[h.cardId];
    return c?.type === 'eco' && engine.canPlayCard(side, h.uid).ok;
  });
  if (echoItem && !enemyState.echo) {
    engine.playCard(side, echoItem.uid);
    onStep();
    await delay(450);
  }

  if (engine.state.winner) return;

  // 5. Invocar Criaturas (pontuando utilidade situacional)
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
        if (s.hp < 55 && c.healOnEnter) score += 10;
        if (s.burn >= 2 && c.cleanseBurnOnEnter) score += 12;
        if (player.board.length > 0 && (c.bounceStrongestOnEnter || c.submergeStrongestOnEnter)) score += 9;
        if (c.drawOnEnter) score += 4;
        if (c.stealQuantaOnEnter) score += 5;
        return { h, score };
      })
      .sort((a, b) => b.score - a.score);

    if (playable.length > 0) {
      engine.playCard(side, playable[0].h.uid);
      summoned = true;
      onStep();
      await delay(520);
    }
  }

  if (engine.state.winner) return;

  // 6. Usar Habilidades Ativas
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
      await delay(460);
    }
  }

  if (engine.state.winner) return;

  // 7. Combate Tático: fazer trocas favoráveis em criaturas perigosas ou atacar herói
  const attackers = [...engine.state.sides[side].board].filter(
    (c) => c.canAttack && !c.hasAttacked && !c.summoningSick
  );

  for (const attacker of attackers) {
    if (engine.state.winner) return;
    if (!engine.state.sides[side].board.some((b) => b.uid === attacker.uid)) continue;

    const playerBoard = engine.state.sides.player.board;
    const myAtk = engine.getCreatureEffectiveAtk(attacker);

    // Procura alvo que conseguimos destruir sobrevivendo, ou ameaça letal/muralha/égide
    let bestTarget = null;
    if (playerBoard.length > 0 && engine.state.sides.player.hp > myAtk) {
      const favorable = playerBoard
        .filter((t) => t.hp <= myAtk && engine.getCreatureEffectiveAtk(t) < attacker.hp)
        .sort((a, b) => (b.atk + b.muralha * 2 + b.egide * 2) - (a.atk + a.muralha * 2 + a.egide * 2));
      if (favorable.length > 0) {
        bestTarget = favorable[0];
      } else {
        // Se houver criatura com Muralha >= 2 ou Égide >= 2 que conseguimos abater
        const priority = playerBoard
          .filter((t) => t.hp <= myAtk && (t.muralha >= 2 || t.egide >= 2 || t.atk >= 6))
          .sort((a, b) => b.atk - a.atk);
        if (priority.length > 0) bestTarget = priority[0];
      }
    }

    if (bestTarget) {
      engine.attackCreature(side, attacker.uid, bestTarget.uid);
    } else {
      engine.attackHero(side, attacker.uid);
    }
    onStep();
    await delay(480);
  }

  if (engine.state.winner) return;
  await delay(300);
  engine.endTurn(false);
  onStep();
}
