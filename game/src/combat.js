// The combat engine: turns, hands, energy, block, intents, status
// effects, and the Kindle/Lantern signature mechanic. It is pure state
// plus functions — render.js draws it, input.js calls into it, and
// shots.js drives it with scripted plays for the screenshots.
//
// The Lantern: cards with Kindle add embers. At the threshold the next
// attack bursts: it deals double damage and the Lantern empties. Relics
// and powers bend the threshold, the Kindle gain and the burst payoff.

import {
  BASE_ENERGY, HAND_SIZE, LANTERN_BURST_MULTIPLIER, LANTERN_THRESHOLD,
} from './config.js';
import { deckEntry, effectiveCard, rewardChoices } from './cards.js';
import { enemyById, intentLabel } from './enemies.js';
import { relicFlags } from './relics.js';
import { shuffled } from './rng.js';

/** A live enemy in combat: definition, hp, block, status, intent cursor. */
export function makeEnemy(def, rng, flags) {
  const state = {
    def,
    hp: def.hp,
    maxHp: def.hp,
    block: 0,
    str: 0,
    weak: flags.startWeak || 0,
    vuln: 0,
    thornsTaken: 0,
    intentIndex: Math.floor(rng() * def.intents.length),
    intent: null,
    dead: false,
    flash: 0,
    shake: 0,
  };
  state.intent = def.intents[state.intentIndex];
  return state;
}

/** Start a combat: shuffle the deck, roll intents, apply relic openings. */
export function startCombat(run, enemyIds, rng) {
  const flags = relicFlags(run.relics);
  const combat = {
    rng,
    flags,
    enemies: enemyIds.map((id) => makeEnemy(enemyById(id), rng, flags)),
    drawPile: shuffled(rng, run.deck.map((e) => deckEntry(e.id, e.upgraded))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    block: 0,
    keepBlock: false,
    str: flags.startStr || 0,
    thorns: 0,
    embers: flags.startKindle || 0,
    threshold: Math.max(2, LANTERN_THRESHOLD - (flags.thresholdDown || 0)),
    kindleAmp: flags.kindleAmp || 0,
    turn: 1,
    turnKindle: 0,
    turnBlock: 0,
    turnBurn: 0,
    turnDraw: 0,
    burstHeal: flags.burstHeal || 0,
    burstArmed: false,
    floaters: [],
    log: [],
    over: false,
    won: false,
    reward: null,
    playedThisTurn: 0,
  };
  combat.block = flags.startBlock || 0;
  combat.energy += flags.firstTurnEnergy || 0;
  drawCards(combat, HAND_SIZE + (flags.firstTurnDraw || 0));
  checkLantern(combat);
  return combat;
}

/** Draw `n` cards, reshuffling the discard pile when the draw pile runs out. */
export function drawCards(combat, n) {
  for (let i = 0; i < n; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffled(combat.rng, combat.discardPile);
      combat.discardPile = [];
      combat.log.push('The discard pile is shuffled back into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

/** Add a floating damage/heal number over the play area. */
export function addFloater(combat, text, x, y, color) {
  combat.floaters.push({ text, x, y, color, life: 1 });
}

/** Kindle `n` embers (plus amps), counting them on the run statistics. */
export function kindle(combat, n, stats) {
  const gained = n + combat.kindleAmp;
  combat.embers += gained;
  if (stats) stats.embersKindled += gained;
  checkLantern(combat);
}

/** Arm the burst when the Lantern reaches its threshold. */
export function checkLantern(combat) {
  if (combat.embers >= combat.threshold) {
    combat.burstArmed = true;
    combat.embers = combat.threshold;
  }
}

/** Fire the armed burst on an attack: double damage, empty the Lantern. */
function maybeBurst(combat, run) {
  if (!combat.burstArmed) return 1;
  combat.burstArmed = false;
  combat.embers = 0;
  const heal = combat.burstHeal;
  if (heal > 0 && run) {
    run.hp = Math.min(run.maxHp, run.hp + heal);
    addFloater(combat, `+${heal} HP`, 640, 300, '#7fc97f');
  }
  addFloater(combat, 'LANTERN BURST!', 640, 240, '#ff7a3c');
  combat.log.push('The Lantern bursts: the next attack deals double damage.');
  return LANTERN_BURST_MULTIPLIER;
}

/** Damage one enemy, through block unless the hit pierces it. */
export function damageEnemy(combat, enemy, amount, pierce) {
  if (enemy.dead) return 0;
  let dealt = amount;
  if (!pierce && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dealt);
    enemy.block -= absorbed;
    dealt -= absorbed;
  }
  enemy.hp -= dealt;
  enemy.flash = 1;
  enemy.shake = 1;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    combat.log.push(`${enemy.def.name} is defeated.`);
  }
  return dealt;
}

/** Apply Weak/Vulnerable, ticking down at the end of the owner's turn. */
function applyStatus(enemy, weak, vuln) {
  if (weak) enemy.weak += weak;
  if (vuln) enemy.vuln += vuln;
}

function enemyDamageTaken(enemy, base) {
  return enemy.vuln > 0 ? Math.floor(base * 1.5) : base;
}

/** Play the hand card at `handIndex` against `targetIndex` (or -1 for all). */
export function playCard(combat, run, handIndex, targetIndex) {
  const entry = combat.hand[handIndex];
  if (!entry) return false;
  const card = effectiveCard(entry);
  if (card.cost > combat.energy) return false;
  const target = targetIndex >= 0 ? combat.enemies[targetIndex] : null;
  if (target && target.dead) return false;

  combat.energy -= card.cost;
  combat.playedThisTurn += 1;
  if (run) run.cardsPlayed += 1;
  combat.hand.splice(handIndex, 1);

  const burst = card.type === 'attack' ? maybeBurst(combat, run) : 1;
  const power = (card.str || 0) + combat.str;
  // Weak on the player saps attack damage by a quarter.
  const weakFactor = combat.playerWeak > 0 ? 0.75 : 1;

  // Attacks.
  if (card.dmg && target) {
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      let dmg = card.dmg + power;
      if (card.emberScale) dmg += card.emberScale * combat.embers;
      if (card.lanternBonus && combat.embers >= 3) dmg += card.lanternBonus;
      dmg = Math.floor(enemyDamageTaken(target, dmg) * weakFactor) * burst;
      const dealt = damageEnemy(combat, target, dmg, card.pierce);
      addFloater(combat, `${dealt}`, 640 + targetIndex * 40, 260, '#f2e7d0');
    }
  }
  if (card.dmgAll) {
    combat.enemies.forEach((enemy, i) => {
      if (enemy.dead) return;
      const dmg = Math.floor(enemyDamageTaken(enemy, card.dmgAll + power) * weakFactor) * burst;
      damageEnemy(combat, enemy, dmg, card.pierce);
      addFloater(combat, `${dmg}`, 520 + i * 160, 260, '#f2e7d0');
    });
  }
  // Block and healing.
  if (card.block) {
    combat.block += card.block;
    if (card.keepBlock) combat.keepBlock = true;
  }
  if (card.heal && run) {
    run.hp = Math.min(run.maxHp, run.hp + card.heal);
    addFloater(combat, `+${card.heal} HP`, 640, 420, '#7fc97f');
  }
  // Draw and energy.
  if (card.draw) drawCards(combat, card.draw);
  if (card.energy) combat.energy += card.energy;
  // Status effects.
  if (card.weak && target) applyStatus(target, card.weak, 0);
  if (card.vuln && target) applyStatus(target, 0, card.vuln);
  if (card.weakAll) combat.enemies.forEach((e) => { if (!e.dead) applyStatus(e, card.weakAll, 0); });
  if (card.strDown) combat.enemies.forEach((e) => { if (!e.dead) e.str = Math.max(-3, e.str - card.strDown); });
  if (card.str) combat.str += card.str;
  if (card.thorns) combat.thorns += card.thorns;
  // Powers that tick every turn.
  if (card.turnKindle) combat.turnKindle += card.turnKindle;
  if (card.turnBlock) combat.turnBlock += card.turnBlock;
  if (card.turnBurn) combat.turnBurn += card.turnBurn;
  if (card.turnDraw) combat.turnDraw += card.turnDraw;
  if (card.kindleAmp) combat.kindleAmp += card.kindleAmp;
  if (card.burstHeal) combat.burstHeal += card.burstHeal;
  // Kindle last, so a card's own embers can arm the next attack.
  if (card.kindle) kindle(combat, card.kindle, run);

  if (card.exhaust) combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);
  combat.log.push(`Played ${card.name}.`);
  checkCombatEnd(combat, run);
  return true;
}

/** End the player's turn: discard the hand, run enemy intents, start anew.
 * Block gained this turn protects through the enemy phase and fades
 * when the next turn starts (unless a card kept it). */
export function endTurn(combat, run) {
  combat.discardPile.push(...combat.hand);
  combat.hand = [];

  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    runEnemyIntent(combat, run, enemy);
    if (run.hp <= 0) break;
    enemy.intentIndex = (enemy.intentIndex + 1) % enemy.def.intents.length;
    enemy.intent = enemy.def.intents[enemy.intentIndex];
    enemy.block = 0;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
  }
  if (run.hp <= 0) {
    combat.over = true;
    combat.won = false;
    return;
  }
  combat.turn += 1;
  // Block fades as the new turn starts; player Weak/Vulnerable tick down.
  if (!combat.keepBlock) combat.block = 0;
  combat.keepBlock = false;
  if (combat.playerWeak > 0) combat.playerWeak -= 1;
  if (combat.playerVuln > 0) combat.playerVuln -= 1;
  combat.energy = combat.maxEnergy;
  combat.playedThisTurn = 0;
  if (combat.turnKindle) kindle(combat, combat.turnKindle, run);
  if (combat.turnBlock) combat.block += combat.turnBlock;
  if (combat.turnBurn) {
    combat.enemies.forEach((e) => { if (!e.dead) damageEnemy(combat, e, combat.turnBurn, false); });
  }
  drawCards(combat, HAND_SIZE + combat.turnDraw);
  checkCombatEnd(combat, run);
}

/** One enemy acts on its current intent. */
export function runEnemyIntent(combat, run, enemy) {
  const intent = enemy.intent;
  if (!intent) return;
  const weakFactor = enemy.weak > 0 ? 0.75 : 1;
  const vulnFactor = combat.playerVuln > 0 ? 1.5 : 1;
  if (intent.kind === 'attack' || intent.kind === 'attackMulti') {
    const hits = intent.hits || 1;
    for (let h = 0; h < hits; h += 1) {
      let dmg = Math.floor((intent.dmg + enemy.str) * weakFactor * vulnFactor);
      if (combat.block > 0) {
        const absorbed = Math.min(combat.block, dmg);
        combat.block -= absorbed;
        dmg -= absorbed;
      }
      // Thorns bite back on every hit that lands.
      if (combat.thorns > 0 && dmg >= 0) {
        damageEnemy(combat, enemy, combat.thorns, false);
      }
      run.hp -= Math.max(0, dmg);
      addFloater(combat, dmg > 0 ? `-${dmg}` : 'Blocked', 640, 430, '#e05252');
      if (run.hp <= 0) { run.hp = 0; break; }
    }
    if (intent.vuln && run.hp > 0) {
      run.playerVuln = (run.playerVuln || 0) + intent.vuln;
    }
  } else if (intent.kind === 'defend') {
    enemy.block += intent.block;
    combat.log.push(`${enemy.def.name} braces for ${intent.block}.`);
  } else if (intent.kind === 'buff') {
    enemy.str += intent.str;
    combat.log.push(`${enemy.def.name} grows stronger (+${intent.str}).`);
  } else if (intent.kind === 'debuff') {
    if (intent.weak) combat.playerWeak = (combat.playerWeak || 0) + intent.weak;
    if (intent.vuln) combat.playerVuln = (combat.playerVuln || 0) + intent.vuln;
    combat.log.push(`${enemy.def.name} hexes you.`);
  }
}

/** Mark combat over when every enemy is dead. */
export function checkCombatEnd(combat, run) {
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true;
    combat.won = true;
    if (run) run.enemiesSlain += combat.enemies.length;
  }
}

/** Build the post-combat reward: gold, a card choice and maybe a relic. */
export function makeReward(rng, roomKind) {
  return {
    gold: 0,
    choices: rewardChoices(rng, 3),
    relic: roomKind === 'elite',
  };
}

/** The intent label render.js shows above an enemy. */
export function intentText(enemy) {
  return intentLabel(enemy.intent);
}
