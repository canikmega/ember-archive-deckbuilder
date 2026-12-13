// Canvas rendering for the Ember Archive: every screen is drawn with
// code — title, map, combat, reward, rest and endings — in flat colours
// with big readable type, so the game reads at a glance in a screenshot.
// Layout helpers are exported so input.js hit-tests the same rectangles
// render.js draws.

import { CARD_HEIGHT, CARD_WIDTH, COLORS, MAP_ROWS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { effectiveCard } from './cards.js';
import { relicById } from './relics.js';
import { intentText } from './combat.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_OVER = 'over';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Georgia, serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
  return cy;
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.strokeRect(x, y, w, h);
}

/** Where hand card `i` of `n` sits; hovered cards rise. */
export function cardRect(i, n, hovered) {
  const gap = Math.min(158, (VIEW_WIDTH - 360) / Math.max(1, n));
  const total = gap * (n - 1) + CARD_WIDTH;
  const x = (VIEW_WIDTH - total) / 2 + i * gap;
  const y = VIEW_HEIGHT - CARD_HEIGHT - 14 - (hovered ? 26 : 0);
  return { x, y, w: CARD_WIDTH, h: CARD_HEIGHT };
}

/** Where enemy `i` of `n` sits. */
export function enemyRect(i, n) {
  const spacing = Math.min(240, (VIEW_WIDTH - 300) / Math.max(1, n));
  const total = spacing * (n - 1);
  const cx = VIEW_WIDTH / 2 - total / 2 + i * spacing;
  return { x: cx - 58, y: 150, w: 116, h: 170 };
}

export function endTurnRect() {
  return { x: VIEW_WIDTH - 210, y: VIEW_HEIGHT - 130, w: 170, h: 56 };
}

export function mapNodeRect(room) {
  const x = 280 + room.col * 360;
  const y = 600 - room.row * 104;
  return { x: x - 34, y: y - 34, w: 68, h: 68 };
}

export function bossNodeRect() {
  return { x: 640 - 38, y: 44 - 38, w: 76, h: 76 };
}

function kindleBadge(ctx, card, x, y) {
  if (!card.kindle) return;
  ctx.fillStyle = COLORS.ember;
  roundRect(ctx, x, y, 58, 24, 12);
  ctx.fill();
  text(ctx, `🔥+${card.kindle}`, x + 29, y + 13, 14, '#1a0e08', 'center');
}

function drawCard(ctx, entry, x, y, hovered, playable) {
  const card = effectiveCard(entry);
  const typeColor = card.type === 'attack' ? COLORS.red : card.type === 'skill' ? COLORS.blue : COLORS.purple;
  ctx.save();
  if (!playable) ctx.globalAlpha = 0.62;
  ctx.fillStyle = hovered ? '#33222f' : COLORS.panel;
  roundRect(ctx, x, y, CARD_WIDTH, CARD_HEIGHT, 10);
  ctx.fill();
  ctx.lineWidth = hovered ? 3 : 2;
  ctx.strokeStyle = hovered ? COLORS.gold : COLORS.panelEdge;
  ctx.stroke();
  // Art panel: a coloured glyph for the card's theme.
  ctx.fillStyle = typeColor;
  roundRect(ctx, x + 10, y + 34, CARD_WIDTH - 20, 62, 6);
  ctx.fill();
  text(ctx, card.name.charAt(0), x + CARD_WIDTH / 2, y + 66, 38, 'rgba(255,255,255,0.9)', 'center');
  // Cost orb.
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(x + 22, y + 22, 17, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${card.cost}`, x + 22, y + 23, 20, '#1a0e08', 'center');
  // Card name, shrunk to fit clear of the cost orb.
  let nameSize = 13;
  ctx.font = `bold ${nameSize}px Georgia, serif`;
  while (nameSize > 9 && ctx.measureText(card.name).width > 98) {
    nameSize -= 1;
    ctx.font = `bold ${nameSize}px Georgia, serif`;
  }
  ctx.fillStyle = COLORS.paper;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name, x + CARD_WIDTH / 2 + 8, y + 18);
  text(ctx, card.type.toUpperCase(), x + CARD_WIDTH / 2, y + 108, 11, COLORS.paperDim, 'center');
  wrapText(ctx, card.text, x + CARD_WIDTH / 2, y + 128, CARD_WIDTH - 20, 17, 13, COLORS.paper);
  kindleBadge(ctx, card, x + CARD_WIDTH / 2 - 29, y + CARD_HEIGHT - 32);
  if (card.upgraded) text(ctx, '+', x + CARD_WIDTH - 16, y + 22, 20, COLORS.gold, 'center');
  ctx.restore();
}

function drawEnemy(ctx, enemy, rect, index, targeted) {
  const shake = enemy.shake > 0 ? (Math.random() - 0.5) * 6 * enemy.shake : 0;
  const cx = rect.x + rect.w / 2 + shake;
  const cy = rect.y + 74;
  ctx.save();
  ctx.fillStyle = enemy.def.color;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = targeted ? 4 : 2;
  ctx.strokeStyle = targeted ? COLORS.gold : 'rgba(0,0,0,0.45)';
  ctx.stroke();
  text(ctx, enemy.def.glyph, cx, cy + 2, 44, 'rgba(20,10,16,0.85)', 'center');
  if (enemy.flash > 0) {
    ctx.globalAlpha = enemy.flash * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Intent bubble.
  ctx.fillStyle = '#101014';
  roundRect(ctx, cx - 62, rect.y - 34, 124, 30, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, intentText(enemy), cx, rect.y - 18, 15, COLORS.gold, 'center');
  // HP bar and block.
  bar(ctx, cx - 52, rect.y + 132, 104, 14, enemy.hp / enemy.maxHp, COLORS.red, '#3a2020');
  text(ctx, `${enemy.hp}/${enemy.maxHp}`, cx, rect.y + 140, 11, '#ffffff', 'center');
  if (enemy.block > 0) {
    // Block badge rides the enemy's lower-left edge, clear of the HP bar.
    ctx.fillStyle = COLORS.block;
    ctx.beginPath();
    ctx.arc(cx - 58, rect.y + 104, 15, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${enemy.block}`, cx - 58, rect.y + 105, 13, '#101014', 'center');
  }
  text(ctx, enemy.def.name, cx, rect.y + 162, 14, COLORS.paper, 'center');
  const statuses = [];
  if (enemy.weak > 0) statuses.push(`WEAK ${enemy.weak}`);
  if (enemy.vuln > 0) statuses.push(`VULN ${enemy.vuln}`);
  if (enemy.str !== 0) statuses.push(`STR ${enemy.str > 0 ? '+' : ''}${enemy.str}`);
  if (statuses.length) text(ctx, statuses.join('  '), cx, rect.y + 182, 11, COLORS.ember, 'center');
  ctx.restore();
}

function drawLantern(ctx, combat) {
  const x = 24;
  const y = 76;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, 250, 64, 10);
  ctx.fill();
  ctx.strokeStyle = combat.burstArmed ? COLORS.ember : COLORS.panelEdge;
  ctx.lineWidth = combat.burstArmed ? 3 : 1.5;
  ctx.stroke();
  text(ctx, '🏮 LANTERN', x + 16, y + 18, 14, COLORS.gold, 'left');
  const frac = combat.embers / combat.threshold;
  bar(ctx, x + 16, y + 30, 218, 16, frac, COLORS.ember, '#3a2018');
  text(ctx, `${combat.embers}/${combat.threshold} embers`, x + 125, y + 39, 12, '#ffffff', 'center');
  if (combat.burstArmed) text(ctx, 'BURST ARMED — next attack ×2!', x + 125, y + 56, 12, COLORS.ember, 'center');
  else text(ctx, 'Kindle cards to fill it', x + 125, y + 56, 11, COLORS.paperDim, 'center');
}

function drawTopBar(ctx, game) {
  const run = game.run;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 56);
  text(ctx, 'EMBER ARCHIVE', 24, 29, 20, COLORS.gold, 'left');
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 300, 29, 17, COLORS.paper, 'left');
  bar(ctx, 430, 20, 170, 16, run.hp / run.maxHp, COLORS.red, '#3a2020');
  text(ctx, `🪙 ${run.gold}`, 700, 29, 17, COLORS.gold, 'left');
  text(ctx, `Rooms ${run.roomsCleared}/15`, 800, 29, 16, COLORS.paper, 'left');
  const relicIcons = run.relics.map((id) => (relicById(id) || {}).icon || '?').join(' ');
  text(ctx, relicIcons, 900, 29, 17, COLORS.paper, 'left');
  text(ctx, `Deck ${run.deck.length}`, 1180, 29, 15, COLORS.paperDim, 'right');
}

function drawFloaters(ctx, combat) {
  for (const f of combat.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y - (1 - f.life) * 34, 22, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawCombat(ctx, game) {
  const { combat, run } = game;
  drawTopBar(ctx, game);
  drawLantern(ctx, combat);
  text(ctx, `Turn ${combat.turn}`, VIEW_WIDTH - 24, 76, 16, COLORS.paperDim, 'right');
  // Enemies.
  combat.enemies.forEach((enemy, i) => {
    drawEnemy(ctx, enemy, enemyRect(i, combat.enemies.length), i, game.targetIndex === i);
  });
  // Player plate.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 24, 350, 220, 92, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  text(ctx, 'THE ARCHIVIST', 134, 372, 15, COLORS.paper, 'center');
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 134, 396, 15, COLORS.paper, 'center');
  text(ctx, `Block ${combat.block}   STR +${combat.str}   Thorns ${combat.thorns}`, 134, 420, 12, COLORS.paperDim, 'center');
  if (combat.playerWeak) text(ctx, `WEAK ${combat.playerWeak}`, 134, 436, 11, COLORS.ember, 'center');
  // Energy orbs.
  for (let i = 0; i < combat.maxEnergy; i += 1) {
    ctx.fillStyle = i < combat.energy ? COLORS.gold : '#4a3a28';
    ctx.beginPath();
    ctx.arc(1060 + i * 34, 392, 14, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '⚡', 1060 + i * 34, 393, 14, '#1a0e08', 'center');
  }
  text(ctx, `Energy ${combat.energy}/${combat.maxEnergy}`, 1108, 366, 14, COLORS.paper, 'center');
  // End turn button.
  const et = endTurnRect();
  ctx.fillStyle = '#5a2d1a';
  roundRect(ctx, et.x, et.y, et.w, et.h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.ember;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'END TURN  [E]', et.x + et.w / 2, et.y + et.h / 2 + 1, 17, COLORS.paper, 'center');
  // Piles.
  text(ctx, `Draw ${combat.drawPile.length}`, 90, 500, 14, COLORS.paperDim, 'center');
  text(ctx, `Discard ${combat.discardPile.length}`, 1190, 500, 14, COLORS.paperDim, 'center');
  // Hand.
  combat.hand.forEach((entry, i) => {
    const r = cardRect(i, combat.hand.length, game.hoverCard === i);
    drawCard(ctx, entry, r.x, r.y, game.hoverCard === i, effectiveCard(entry).cost <= combat.energy);
  });
  // Hint + log.
  text(ctx, 'Click a card, then click an enemy — or press 1–9 to play, E to end turn, H for help.', VIEW_WIDTH / 2, 466, 13, COLORS.paperDim, 'center');
  const lastLog = combat.log[combat.log.length - 1] || '';
  text(ctx, lastLog, VIEW_WIDTH / 2, 486, 13, COLORS.ink, 'center');
  drawFloaters(ctx, combat);
  if (game.showHelp) drawHelp(ctx);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,6,10,0.88)';
  ctx.fillRect(180, 90, 920, 480);
  ctx.strokeStyle = COLORS.gold;
  ctx.strokeRect(180, 90, 920, 480);
  text(ctx, 'HOW TO PLAY', 640, 130, 26, COLORS.gold, 'center');
  const lines = [
    'Goal: climb 15 rooms, beat The Charred Librarian, and end the run.',
    'Each turn you get 3 Energy and draw 5 cards. Play cards, then End Turn.',
    'Enemies show their intent above them: ⚔ attack, 🛡 block, ▲ buff, ✖ debuff.',
    'KINDLE: cards marked 🔥 add embers to the Lantern. At 5 embers the',
    'Lantern arms a BURST: your next attack deals DOUBLE damage.',
    'Rest rooms heal or upgrade a card. Treasure rooms offer 3 new cards.',
    'Elites drop relics. Relics are passive powers that stack with powers.',
    'Keys: 1–9 play a card · E end turn · M map · H help · Enter start',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 180 + i * 34, 16, COLORS.paper, 'center'));
  text(ctx, 'Press H to close', 640, 530, 15, COLORS.paperDim, 'center');
}

function roomIcon(kind) {
  return kind === 'battle' ? '⚔' : kind === 'elite' ? '👑' : kind === 'rest' ? '🔥' : '💎';
}

function drawMap(ctx, game) {
  const run = game.run;
  drawTopBar(ctx, game);
  // Title and subtitle sit left, clear of the boss node at top centre.
  text(ctx, 'THE SUNKEN LIBRARY — choose your road', 24, 84, 24, COLORS.gold, 'left');
  text(ctx, 'Each room is one fight, rest or reward. The boss waits at the top.', 24, 112, 15, COLORS.paperDim, 'left');
  // Links between rows.
  ctx.strokeStyle = 'rgba(232,182,76,0.4)';
  ctx.lineWidth = 2;
  for (let row = 0; row < MAP_ROWS - 1; row += 1) {
    for (const room of run.map[row]) {
      const a = mapNodeRect(room);
      for (const c of room.links) {
        const b = mapNodeRect(run.map[row + 1][c]);
        ctx.beginPath();
        ctx.moveTo(a.x + 34, a.y + 34);
        ctx.lineTo(b.x + 34, b.y + 34);
        ctx.stroke();
      }
    }
  }
  // Boss link from the last row.
  const lastRow = run.map[MAP_ROWS - 1];
  const boss = bossNodeRect();
  for (const room of lastRow) {
    const a = mapNodeRect(room);
    ctx.beginPath();
    ctx.moveTo(a.x + 34, a.y + 34);
    ctx.lineTo(boss.x + 38, boss.y + 38);
    ctx.stroke();
  }
  const available = game.available || [];
  for (const row of run.map) {
    for (const room of row) {
      const r = mapNodeRect(room);
      const isAvailable = available.includes(room);
      const isCurrent = run.row === room.row && run.col === room.col;
      ctx.fillStyle = room.done ? '#3a2a3a' : isAvailable ? '#4a2d1a' : COLORS.panel;
      ctx.beginPath();
      ctx.arc(r.x + 34, r.y + 34, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = isAvailable || isCurrent ? 3 : 1.5;
      ctx.strokeStyle = isAvailable ? COLORS.gold : COLORS.panelEdge;
      ctx.stroke();
      text(ctx, roomIcon(room.kind), r.x + 34, r.y + 36, 26, room.done ? '#6a5a6a' : COLORS.paper, 'center');
      text(ctx, room.kind.toUpperCase(), r.x + 34, r.y + 82, 10, COLORS.paperDim, 'center');
    }
  }
  // Boss node.
  ctx.fillStyle = '#5a1a1a';
  ctx.beginPath();
  ctx.arc(boss.x + 38, boss.y + 38, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = game.bossReady ? COLORS.ember : COLORS.panelEdge;
  ctx.lineWidth = game.bossReady ? 4 : 2;
  ctx.stroke();
  text(ctx, '👑', boss.x + 38, boss.y + 40, 30, COLORS.paper, 'center');
  text(ctx, 'BOSS', boss.x + 38, boss.y + 70, 11, COLORS.paperDim, 'center');
  text(ctx, 'Click a glowing room to enter it.  ⚔ battle   👑 elite   🔥 rest   💎 treasure', VIEW_WIDTH / 2, 684, 14, COLORS.paperDim, 'center');
}

function drawReward(ctx, game) {
  const { reward, run } = game;
  drawTopBar(ctx, game);
  text(ctx, 'ROOM CLEARED', VIEW_WIDTH / 2, 96, 30, COLORS.gold, 'center');
  text(ctx, `You found ${reward.gold} gold. Choose one card — or skip.`, VIEW_WIDTH / 2, 134, 17, COLORS.paper, 'center');
  reward.choices.forEach((entry, i) => {
    const x = 330 + i * 220;
    drawCard(ctx, entry, x, 190, game.hoverCard === i, true);
  });
  if (reward.relic && game.relicOffer) {
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, 440, 430, 400, 86, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.stroke();
    text(ctx, `${game.relicOffer.icon} RELIC: ${game.relicOffer.name}`, 640, 458, 17, COLORS.gold, 'center');
    text(ctx, game.relicOffer.text, 640, 486, 14, COLORS.paper, 'center');
  }
  ctx.fillStyle = '#3a2a20';
  roundRect(ctx, 540, 550, 200, 52, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  text(ctx, 'SKIP  [S]', 640, 577, 17, COLORS.paper, 'center');
  text(ctx, 'Click a card to add it to your deck.', VIEW_WIDTH / 2, 640, 14, COLORS.paperDim, 'center');
}

function drawRest(ctx, game) {
  const run = game.run;
  drawTopBar(ctx, game);
  text(ctx, 'A QUIET ALCOVE', VIEW_WIDTH / 2, 100, 30, COLORS.gold, 'center');
  text(ctx, 'The fire has not reached this shelf. Rest a while.', VIEW_WIDTH / 2, 140, 16, COLORS.paper, 'center');
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 290, 200, 320, 150, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.ember;
  ctx.stroke();
  text(ctx, '🔥 REST', 450, 240, 20, COLORS.ember, 'center');
  text(ctx, `Heal ${Math.floor(run.maxHp * 0.3) + (game.restBonus || 0)} HP`, 450, 278, 16, COLORS.paper, 'center');
  text(ctx, '[1]  or click', 450, 312, 13, COLORS.paperDim, 'center');
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 670, 200, 320, 150, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.blue;
  ctx.stroke();
  text(ctx, '✒ UPGRADE', 830, 240, 20, COLORS.blue, 'center');
  text(ctx, 'Upgrade one card in your deck', 830, 278, 16, COLORS.paper, 'center');
  text(ctx, '[2]  or click', 830, 312, 13, COLORS.paperDim, 'center');
  if (game.restPick) {
    text(ctx, 'Choose a card to upgrade:', VIEW_WIDTH / 2, 392, 17, COLORS.gold, 'center');
    const perRow = 6;
    run.deck.forEach((entry, i) => {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      const x = 170 + col * 165;
      const y = 412 + row * 110;
      const card = effectiveCard(entry);
      ctx.fillStyle = '#2a1e2c';
      roundRect(ctx, x, y, 150, 96, 8);
      ctx.fill();
      ctx.strokeStyle = COLORS.panelEdge;
      ctx.stroke();
      text(ctx, card.name, x + 75, y + 26, 13, COLORS.paper, 'center');
      text(ctx, `${card.cost}⚡  ${card.type}`, x + 75, y + 50, 12, COLORS.paperDim, 'center');
      text(ctx, entry.upgraded ? 'UPGRADED' : 'click to upgrade', x + 75, y + 74, 11, entry.upgraded ? COLORS.paperDim : COLORS.ink, 'center');
    });
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = '#1d1218';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Ember glow.
  const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 420);
  glow.addColorStop(0, 'rgba(255,122,60,0.35)');
  glow.addColorStop(1, 'rgba(255,122,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, '🏮', 640, 150, 64, COLORS.paper, 'center');
  text(ctx, 'EMBER ARCHIVE', 640, 240, 64, COLORS.gold, 'center');
  text(ctx, 'A roguelike deckbuilder in a burning library', 640, 296, 20, COLORS.paper, 'center');
  text(ctx, 'Kindle the Lantern · Read the intents · Climb 15 rooms · Slay the Librarian', 640, 330, 16, COLORS.ink, 'center');
  text(ctx, '48 cards · 12 enemies · 12 relics · 15 rooms + boss · Kindle / Lantern Burst', 640, 364, 15, COLORS.paperDim, 'center');
  ctx.fillStyle = COLORS.ember;
  roundRect(ctx, 490, 410, 300, 60, 12);
  ctx.fill();
  text(ctx, 'BEGIN THE CLIMB  [Enter]', 640, 441, 19, '#1a0e08', 'center');
  text(ctx, 'Mouse + keyboard · 3 energy a turn · 5-card hands · seeded runs', 640, 510, 14, COLORS.paperDim, 'center');
  if (game.best) text(ctx, game.best, 640, 548, 14, COLORS.gold, 'center');
}

function drawOver(ctx, game) {
  const run = game.run;
  ctx.fillStyle = 'rgba(10,6,10,0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (run.victory) {
    text(ctx, '🏆 THE LIBRARY IS SAVED', 640, 220, 40, COLORS.gold, 'center');
    text(ctx, 'The Charred Librarian falls. The Archive endures — because of your deck.', 640, 272, 17, COLORS.paper, 'center');
  } else {
    text(ctx, 'THE FIRE TAKES THE ARCHIVE', 640, 220, 40, COLORS.red, 'center');
    text(ctx, 'Your run ends here. The embers remember what you played.', 640, 272, 17, COLORS.paper, 'center');
  }
  text(ctx, `Rooms cleared ${run.roomsCleared} · Enemies slain ${run.enemiesSlain} · Cards played ${run.cardsPlayed} · Embers kindled ${run.embersKindled}`, 640, 330, 16, COLORS.paper, 'center');
  text(ctx, `Deck ${run.deck.length} cards · Relics ${run.relics.length} · Gold ${run.gold}`, 640, 362, 15, COLORS.paperDim, 'center');
  ctx.fillStyle = COLORS.ember;
  roundRect(ctx, 500, 410, 280, 56, 10);
  ctx.fill();
  text(ctx, 'NEW RUN  [Enter]', 640, 439, 18, '#1a0e08', 'center');
}

/** Draw the current screen. */
export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Faint shelf lines for the library feel.
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  for (let y = 70; y < VIEW_HEIGHT; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_WIDTH, y);
    ctx.stroke();
  }
  switch (game.screen) {
    case SCREEN_TITLE: drawTitle(ctx, game); break;
    case SCREEN_MAP: drawMap(ctx, game); break;
    case SCREEN_COMBAT: drawCombat(ctx, game); break;
    case SCREEN_REWARD: drawReward(ctx, game); break;
    case SCREEN_REST: drawRest(ctx, game); break;
    case SCREEN_OVER: drawOver(ctx, game); break;
    default: drawTitle(ctx, game); break;
  }
}
