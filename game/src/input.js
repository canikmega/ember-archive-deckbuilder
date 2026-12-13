// Hit-testing for the Ember Archive: the same rectangles render.js
// draws, read back for mouse clicks and hover. main.js owns the game
// flow; this module only answers "what is under this point?".

import { bossNodeRect, cardRect, endTurnRect, enemyRect, mapNodeRect } from './render.js';

/** Hand-card index under (x, y), or -1. */
export function cardIndexAt(x, y, handCount, hovered) {
  // Check the raised (hovered) card first, then the rest topmost-last.
  for (let i = handCount - 1; i >= 0; i -= 1) {
    const r = cardRect(i, handCount, i === hovered);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** Enemy index under (x, y), or -1. */
export function enemyIndexAt(x, y, enemyCount) {
  for (let i = 0; i < enemyCount; i += 1) {
    const r = enemyRect(i, enemyCount);
    if (x >= r.x && x <= r.x + r.w && y >= r.y - 40 && y <= r.y + r.h) return i;
  }
  return -1;
}

/** True when (x, y) is on the End Turn button. */
export function endTurnAt(x, y) {
  const r = endTurnRect();
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** The map room under (x, y), or null. */
export function mapRoomAt(x, y, rooms) {
  for (const room of rooms) {
    const r = mapNodeRect(room);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return room;
  }
  return null;
}

/** True when (x, y) is on the boss node. */
export function bossAt(x, y) {
  const r = bossNodeRect();
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Reward card index under (x, y) on the reward screen, or -1. */
export function rewardIndexAt(x, y) {
  for (let i = 0; i < 3; i += 1) {
    const rx = 330 + i * 220;
    if (x >= rx && x <= rx + 148 && y >= 190 && y <= 386) return i;
  }
  return -1;
}

/** True when (x, y) is on the reward screen's Skip button. */
export function skipAt(x, y) {
  return x >= 540 && x <= 740 && y >= 550 && y <= 602;
}

/** Rest screen: 'heal', 'upgrade', a deck index to upgrade, or null. */
export function restChoiceAt(x, y, picking, deckSize) {
  if (x >= 290 && x <= 610 && y >= 200 && y <= 350) return 'heal';
  if (x >= 670 && x <= 990 && y >= 200 && y <= 350) return 'upgrade';
  if (picking) {
    const perRow = 6;
    for (let i = 0; i < deckSize; i += 1) {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const rx = 170 + col * 165;
      const ry = 412 + row * 110;
      if (x >= rx && x <= rx + 150 && y >= ry && y <= ry + 96) return i;
    }
  }
  return null;
}

/** True when (x, y) is on the title / game-over button. */
export function bigButtonAt(x, y) {
  return x >= 490 && x <= 790 && y >= 410 && y <= 470;
}
