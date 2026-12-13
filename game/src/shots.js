// Deterministic screenshot scenes for the Ember Archive. Each scene
// plays the real rules forward from a fresh seeded run — scripted card
// plays through combat.playCard and real enemy turns through
// combat.endTurn — so every frame is what a short game really looks
// like, and the same seed always gives the same frame.

import { makeRng } from './rng.js';
import { newRun, startRun, availableRooms, bossAvailable, enemiesForRoom } from './run.js';
import { startCombat, playCard, endTurn, makeReward } from './combat.js';
import { effectiveCard } from './cards.js';
import { randomNewRelic, relicById } from './relics.js';
import { SCREEN_COMBAT, SCREEN_MAP, SCREEN_REWARD } from './render.js';

/** A simple scripted player: Kindle cards first, then attacks, then block. */
function scriptedTurn(game, maxPlays) {
  const combat = game.combat;
  let plays = 0;
  while (plays < maxPlays) {
    const idx = combat.hand.findIndex((entry) => {
      const card = effectiveCard(entry);
      return card.cost <= combat.energy && (card.kindle || card.type === 'attack');
    });
    if (idx < 0) break;
    const card = effectiveCard(combat.hand[idx]);
    const target = (card.dmg || card.weak || card.vuln) && !card.dmgAll
      ? combat.enemies.findIndex((e) => !e.dead)
      : -1;
    if (!playCard(combat, game.run, idx, target)) break;
    plays += 1;
    if (combat.over) break;
  }
}

function buildRun(game, seed) {
  game.seed = seed;
  game.rng = makeRng(seed);
  game.run = newRun(seed);
  startRun(game.run, game.rng);
  game.run.relics = ['coal-pocket', 'iron-bookmark'];
  game.selected = -1;
  game.hoverCard = -1;
  game.targetIndex = -1;
  game.showHelp = false;
}

/** Combat in full swing: two enemies, a hand of five, Lantern nearly full. */
function stageCover(game, seed) {
  buildRun(game, seed);
  game.run.hp = 58;
  const ids = enemiesForRoom(game.rng, { kind: 'battle', row: 2 });
  game.combat = startCombat(game.run, ids.length ? ids : ['mould-warden', 'ink-imp'], game.rng);
  // Play one scripted turn so the Lantern fills and an enemy is hurt,
  // then take the enemy turn and open the second turn with one more
  // Kindle play: a full hand, energy left, and the Lantern armed.
  scriptedTurn(game, 3);
  if (!game.combat.over) endTurn(game.combat, game.run);
  if (!game.combat.over) scriptedTurn(game, 1);
  game.screen = SCREEN_COMBAT;
}

/** The branching map mid-run, with the road ahead glowing. */
function stageMap(game, seed) {
  buildRun(game, seed);
  game.run.hp = 51;
  game.run.gold = 87;
  game.run.roomsCleared = 6;
  // Mark the first two rows cleared and stand on row 1, middle column.
  for (const room of game.run.map[0]) room.done = true;
  game.run.map[1][0].done = true;
  game.run.map[1][2].done = true;
  game.run.row = 1;
  game.run.col = 1;
  game.available = availableRooms(game.run);
  game.bossReady = bossAvailable(game.run);
  game.screen = SCREEN_MAP;
}

/** The reward after an elite fight: three cards and a relic on offer. */
function stageReward(game, seed) {
  buildRun(game, seed);
  game.run.hp = 44;
  game.run.gold = 96;
  game.run.roomsCleared = 9;
  game.reward = makeReward(game.rng, 'elite');
  game.reward.gold = 38;
  const relic = randomNewRelic(game.rng, game.run.relics);
  game.relicOffer = relic ? relicById(relic.id) : null;
  game.screen = SCREEN_REWARD;
}

/** The boss fight: the Charred Librarian, intent showing, Lantern armed. */
function stageBoss(game, seed) {
  buildRun(game, seed);
  game.run.hp = 39;
  game.run.relics = ['coal-pocket', 'iron-bookmark', 'candle-stub', 'gilded-quill'];
  game.combat = startCombat(game.run, ['charred-librarian'], game.rng);
  scriptedTurn(game, 2);
  if (!game.combat.over) endTurn(game.combat, game.run);
  // Second turn: one more Kindle play so the Lantern reads armed.
  if (!game.combat.over) scriptedTurn(game, 1);
  game.screen = SCREEN_COMBAT;
}

/**
 * Set `game` to the named scene (cover, map, reward or boss; any other
 * name is cover) and return the screen to draw.
 */
export function stageShot(name, game, seed) {
  if (name === 'map') stageMap(game, seed);
  else if (name === 'reward') stageReward(game, seed);
  else if (name === 'boss') stageBoss(game, seed);
  else stageCover(game, seed);
  return game.screen;
}
