// Run state and the branching map of the Ember Archive. A run is 15
// rooms in 5 rows of 3, each row connected to the next, plus the boss
// room at the top: reaching the boss and beating it ends the run in
// victory; falling to 0 HP ends it in defeat. Room kinds: battle, elite,
// rest, treasure. Rewards, gold and relics live here; combat lives in
// combat.js and only borrows the deck, gold and relics.

import { MAP_COLS, MAP_ROWS, PLAYER_MAX_HP, PLAYER_START_GOLD } from './config.js';
import { startingDeck } from './cards.js';
import { randInt, shuffled } from './rng.js';
import { bossEnemy, eliteEnemies, enemiesOfTier } from './enemies.js';

export const ROOM_KINDS = ['battle', 'elite', 'rest', 'treasure'];

/** Build a fresh map: rows of rooms with links to the next row. */
export function buildMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const kinds = shuffled(rng, ['battle', 'battle', 'elite', 'rest', 'treasure']);
    const rooms = [];
    for (let col = 0; col < MAP_COLS; col += 1) {
      const kind = row === 0 ? 'battle' : kinds[col];
      rooms.push({
        id: `r${row}c${col}`,
        row,
        col,
        kind,
        done: false,
        // Each room links to its own column and its neighbours in the row above.
        links: [col - 1, col, col + 1].filter((c) => c >= 0 && c < MAP_COLS),
      });
    }
    rows.push(rooms);
  }
  return rows;
}

/** A fresh run: deck, map, position, gold, relics and run statistics. */
export function newRun(seed) {
  return {
    seed,
    deck: startingDeck(),
    map: null, // filled by startRun with the seeded stream
    row: -1,
    col: 1,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: PLAYER_START_GOLD,
    relics: [],
    roomsCleared: 0,
    enemiesSlain: 0,
    cardsPlayed: 0,
    embersKindled: 0,
    over: false,
    victory: false,
    log: [],
  };
}

/** Attach a seeded map to a fresh run. */
export function startRun(run, rng) {
  run.map = buildMap(rng);
  return run;
}

/** The rooms the player may enter next (row 0 first, then linked rooms). */
export function availableRooms(run) {
  if (run.row < 0) return run.map[0];
  if (run.row >= MAP_ROWS - 1) return [];
  const current = run.map[run.row][run.col];
  return current.links.map((c) => run.map[run.row + 1][c]);
}

/** True when the player has cleared the last map row and may face the boss. */
export function bossAvailable(run) {
  return run.row === MAP_ROWS - 1;
}

/** Pick the enemy group for a room kind, with the seeded stream. */
export function enemiesForRoom(rng, room) {
  if (room.kind === 'elite') {
    const elite = eliteEnemies()[randInt(rng, eliteEnemies().length)];
    return [elite.id];
  }
  const tier = room.row < 2 ? 1 : room.row < 4 ? 2 : 3;
  const pool = enemiesOfTier(tier);
  if (room.row >= 3 && rng() < 0.5) {
    // Late rooms sometimes hold two enemies: the second is a tier-1 pest.
    const second = enemiesOfTier(1)[randInt(rng, enemiesOfTier(1).length)];
    return [pool[randInt(rng, pool.length)].id, second.id];
  }
  return [pool[randInt(rng, pool.length)].id];
}

/** The boss room's single enemy. */
export function bossRoomEnemy() {
  return [bossEnemy().id];
}

/** Gold and card rewards for clearing a combat room. */
export function combatRewards(rng, room) {
  const gold = room.kind === 'elite' ? 30 + randInt(rng, 15) : 12 + randInt(rng, 12);
  return { gold, relic: room.kind === 'elite' };
}

/** Apply a rest-room choice: heal, or upgrade one deck card later. */
export function restHeal(run, flags) {
  const amount = Math.floor(run.maxHp * 0.3) + (flags.restBonus || 0);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return amount;
}
