// Bootstrap and game flow for the Ember Archive: the canvas loop, the
// screens' state machine, and the glue between input, combat and the
// run. `?shot=<name>&seed=<n>` stages one deterministic scene from the
// real engine for screenshots; `?seed=<n>` alone starts a seeded run.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { makeRng } from './rng.js';
import { relicById, relicFlags, randomNewRelic } from './relics.js';
import {
  availableRooms, bossAvailable, bossRoomEnemy, combatRewards, enemiesForRoom,
  newRun, restHeal, startRun,
} from './run.js';
import { endTurn, makeReward, playCard, startCombat } from './combat.js';
import { effectiveCard } from './cards.js';
import {
  SCREEN_COMBAT, SCREEN_MAP, SCREEN_OVER, SCREEN_REST, SCREEN_REWARD, SCREEN_TITLE,
  render,
} from './render.js';
import {
  bigButtonAt, bossAt, cardIndexAt, enemyIndexAt, endTurnAt, mapRoomAt,
  restChoiceAt, rewardIndexAt, skipAt,
} from './input.js';
import { ensureAudio, playSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}

const game = {
  screen: SCREEN_TITLE,
  run: null,
  combat: null,
  rng: null,
  seed: 1,
  hoverCard: -1,
  selected: -1,
  targetIndex: -1,
  available: [],
  bossReady: false,
  reward: null,
  relicOffer: null,
  currentRoom: null,
  restPick: false,
  restBonus: 0,
  showHelp: false,
  best: '',
};

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

/** Begin a fresh run from `seed`. */
export function startNewRun(seed) {
  game.seed = seed;
  game.rng = makeRng(seed);
  game.run = newRun(seed);
  startRun(game.run, game.rng);
  game.combat = null;
  game.selected = -1;
  game.showHelp = false;
  game.restPick = false;
  showMap();
  announce('A new run begins. Choose a room on the map.');
}

/** Show the map with the rooms the player may enter. */
function showMap() {
  game.screen = SCREEN_MAP;
  game.available = availableRooms(game.run);
  game.bossReady = bossAvailable(game.run);
}

/** Enter a map room: fight, rest, or treasure. */
function enterRoom(room) {
  if (!game.available.includes(room)) return;
  game.currentRoom = room;
  game.run.row = room.row;
  game.run.col = room.col;
  room.done = true;
  playSound('pick');
  if (room.kind === 'rest') {
    game.restPick = false;
    game.restBonus = (relicFlags(game.run.relics).restBonus || 0);
    game.screen = SCREEN_REST;
    return;
  }
  if (room.kind === 'treasure') {
    game.reward = makeReward(game.rng, 'battle');
    game.reward.gold = 20 + Math.floor(game.rng() * 15);
    game.relicOffer = null;
    game.screen = SCREEN_REWARD;
    return;
  }
  const ids = enemiesForRoom(game.rng, room);
  game.combat = startCombat(game.run, ids, game.rng);
  game.screen = SCREEN_COMBAT;
  announce(`Combat: ${ids.length} enem${ids.length > 1 ? 'ies' : 'y'}.`);
}

/** Enter the boss room: the final fight of the run. */
function enterBoss() {
  if (!game.bossReady) return;
  game.currentRoom = { kind: 'boss', row: 5, col: 1 };
  game.combat = startCombat(game.run, bossRoomEnemy(), game.rng);
  game.screen = SCREEN_COMBAT;
  playSound('burst');
  announce('The Charred Librarian rises from the ashes.');
}

/** Resolve a finished combat: rewards, defeat, or victory. */
function finishCombat() {
  const combat = game.combat;
  if (!combat.over) return;
  if (!combat.won) {
    game.run.over = true;
    game.run.victory = false;
    game.screen = SCREEN_OVER;
    playSound('lose');
    return;
  }
  game.run.roomsCleared += 1;
  const flags = relicFlags(game.run.relics);
  if (flags.healAfterCombat) {
    game.run.hp = Math.min(game.run.maxHp, game.run.hp + flags.healAfterCombat);
  }
  if (game.currentRoom && game.currentRoom.kind === 'boss') {
    game.run.over = true;
    game.run.victory = true;
    game.screen = SCREEN_OVER;
    playSound('win');
    return;
  }
  const rewards = combatRewards(game.rng, game.currentRoom || { kind: 'battle' });
  game.reward = makeReward(game.rng, game.currentRoom ? game.currentRoom.kind : 'battle');
  game.reward.gold = rewards.gold;
  game.relicOffer = rewards.relic ? randomNewRelic(game.rng, game.run.relics) : null;
  game.run.gold += rewards.gold;
  game.screen = SCREEN_REWARD;
  playSound('win');
}

/** Play a hand card, auto-targeting when there is only one live enemy. */
function tryPlay(handIndex, targetIndex) {
  const combat = game.combat;
  if (!combat || combat.over) return;
  const entry = combat.hand[handIndex];
  if (!entry) return;
  const card = effectiveCard(entry);
  const alive = combat.enemies.filter((e) => !e.dead);
  const needsTarget = Boolean(card.dmg || card.weak || card.vuln) && !card.dmgAll;
  if (needsTarget && alive.length > 1 && targetIndex < 0) {
    game.selected = handIndex;
    announce(`${card.name} selected: click an enemy.`);
    return;
  }
  let target = targetIndex;
  if (needsTarget && target < 0) target = combat.enemies.findIndex((e) => !e.dead);
  const embersBefore = combat.embers;
  const ok = playCard(combat, game.run, handIndex, target);
  game.selected = -1;
  if (!ok) return;
  playSound(card.kindle ? 'kindle' : 'play');
  if (combat.burstArmed && embersBefore < combat.threshold) playSound('burst');
  if (combat.over) finishCombat();
  else announce(`${card.name} played. Energy ${combat.energy}.`);
}

/** End the turn and run the enemies' intents. */
function doEndTurn() {
  const combat = game.combat;
  if (!combat || combat.over) return;
  game.selected = -1;
  const hpBefore = game.run.hp;
  endTurn(combat, game.run);
  playSound('turn');
  if (game.run.hp < hpBefore) playSound('hit');
  if (combat.over) finishCombat();
}

function chooseReward(index) {
  const reward = game.reward;
  if (!reward) return;
  if (index >= 0) {
    game.run.deck.push(reward.choices[index]);
    playSound('pick');
  }
  takeRelicOffer();
  showMap();
}

function takeRelicOffer() {
  if (!game.relicOffer) return;
  game.run.relics.push(game.relicOffer.id);
  const relic = relicById(game.relicOffer.id);
  if (relic && relic.flags.maxHp) {
    game.run.maxHp += relic.flags.maxHp;
    game.run.hp += relic.flags.maxHp;
  }
  game.relicOffer = null;
}

function restAction(choice) {
  if (choice === 'heal') {
    const healed = restHeal(game.run, relicFlags(game.run.relics));
    game.run.roomsCleared += 1;
    announce(`Rested: healed ${healed} HP.`);
    playSound('pick');
    showMap();
  } else if (choice === 'upgrade') {
    game.restPick = true;
  } else if (typeof choice === 'number') {
    const entry = game.run.deck[choice];
    if (entry && !entry.upgraded) {
      entry.upgraded = true;
      game.run.roomsCleared += 1;
      announce(`${effectiveCard(entry).name} upgraded.`);
      playSound('pick');
      showMap();
    }
  }
}

function onClick(x, y) {
  ensureAudio();
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) {
    if (bigButtonAt(x, y)) startNewRun((Date.now() % 100000) + 1);
    return;
  }
  if (game.screen === SCREEN_MAP) {
    if (bossAt(x, y) && game.bossReady) { enterBoss(); return; }
    const room = mapRoomAt(x, y, game.run.map.flat());
    if (room) enterRoom(room);
    return;
  }
  if (game.screen === SCREEN_REWARD) {
    const idx = rewardIndexAt(x, y);
    if (idx >= 0) { chooseReward(idx); return; }
    if (skipAt(x, y)) chooseReward(-1);
    return;
  }
  if (game.screen === SCREEN_REST) {
    const choice = restChoiceAt(x, y, game.restPick, game.run.deck.length);
    if (choice !== null) restAction(choice);
    return;
  }
  if (game.screen === SCREEN_COMBAT) {
    const combat = game.combat;
    if (endTurnAt(x, y)) { doEndTurn(); return; }
    const enemyIdx = enemyIndexAt(x, y, combat.enemies.length);
    if (game.selected >= 0) {
      if (enemyIdx >= 0 && !combat.enemies[enemyIdx].dead) tryPlay(game.selected, enemyIdx);
      else game.selected = -1;
      return;
    }
    const cardIdx = cardIndexAt(x, y, combat.hand.length, game.hoverCard);
    if (cardIdx >= 0) tryPlay(cardIdx, enemyIdx);
  }
}

function onMove(x, y) {
  if (game.screen !== SCREEN_COMBAT || !game.combat) { game.hoverCard = -1; return; }
  game.hoverCard = cardIndexAt(x, y, game.combat.hand.length, game.hoverCard);
  game.targetIndex = enemyIndexAt(x, y, game.combat.enemies.length);
}

function onKey(key) {
  ensureAudio();
  if (key === 'Enter') {
    if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) {
      startNewRun((Date.now() % 100000) + 1);
    }
    return;
  }
  if (key === 'h' || key === 'H') {
    if (game.screen === SCREEN_COMBAT) game.showHelp = !game.showHelp;
    return;
  }
  if (game.screen === SCREEN_COMBAT) {
    if (key === 'e' || key === 'E') { doEndTurn(); return; }
    if (key === 'Escape') { game.selected = -1; return; }
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 9) tryPlay(n - 1, game.targetIndex);
    return;
  }
  if (game.screen === SCREEN_REWARD) {
    if (key === 's' || key === 'S') chooseReward(-1);
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 3) chooseReward(n - 1);
    return;
  }
  if (game.screen === SCREEN_REST) {
    if (key === '1') restAction('heal');
    if (key === '2') restAction('upgrade');
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

function tick(now) {
  const dt = Math.min(0.05, (now - (tick.last || now)) / 1000);
  tick.last = now;
  if (game.combat) {
    for (const floater of game.combat.floaters) floater.life -= dt * 0.7;
    game.combat.floaters = game.combat.floaters.filter((f) => f.life > 0);
    for (const enemy of game.combat.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt * 3);
      enemy.shake = Math.max(0, enemy.shake - dt * 3);
    }
  }
  render(ctx, game);
  requestAnimationFrame(tick);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  if (shot) {
    // A staged screenshot: drive the real engine, then keep painting
    // with the normal frame loop so the frame is on screen when the
    // headless browser takes its screenshot.
    stageShot(shot, game, seed);
    requestAnimationFrame(tick);
    return;
  }
  startNewRun(seed);
  game.screen = SCREEN_TITLE;
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    onClick(p.x, p.y);
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    onMove(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
    onKey(event.key);
  });
  requestAnimationFrame(tick);
}

boot();
