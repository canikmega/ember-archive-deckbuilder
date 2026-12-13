// The 12 enemies of the Ember Archive. Each enemy carries its hit points,
// its intent pattern (a cycle of intents the engine steps through, with
// one seeded variation at combat start), and its look: a glyph drawn by
// render.js, never an image file.
//
// Intent kinds: attack (damage), attackMulti (damage x hits), defend
// (block), buff (strength), debuff (weak/vulnerable), and rest.

export const ENEMIES = [
  // Tier 1 — the flooded ground floor.
  {
    id: 'dust-moth', name: 'Dust Moth', tier: 1, hp: 24, glyph: 'M', color: '#b8a888',
    intents: [
      { kind: 'attack', dmg: 5 },
      { kind: 'defend', block: 4 },
      { kind: 'attack', dmg: 6 },
    ],
    flavor: 'It eats the margins first.',
  },
  {
    id: 'ink-imp', name: 'Ink Imp', tier: 1, hp: 28, glyph: 'I', color: '#6aa8e0',
    intents: [
      { kind: 'attack', dmg: 7 },
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 5 },
    ],
    flavor: 'It spills what it cannot read.',
  },
  {
    id: 'paper-wasp', name: 'Paper Wasp', tier: 1, hp: 20, glyph: 'W', color: '#e8b64c',
    intents: [
      { kind: 'attackMulti', dmg: 3, hits: 2 },
      { kind: 'attack', dmg: 5 },
      { kind: 'defend', block: 5 },
    ],
    flavor: 'Folded sharp, flown angry.',
  },
  // Tier 2 — the middle stacks.
  {
    id: 'mould-warden', name: 'Mould Warden', tier: 2, hp: 42, glyph: 'G', color: '#7fc97f',
    intents: [
      { kind: 'attack', dmg: 9 },
      { kind: 'defend', block: 10 },
      { kind: 'attack', dmg: 8 },
    ],
    flavor: 'It grew between the pages.',
  },
  {
    id: 'candle-golem', name: 'Candle Golem', tier: 2, hp: 48, glyph: 'C', color: '#ff7a3c',
    intents: [
      { kind: 'attack', dmg: 12 },
      { kind: 'buff', str: 2 },
      { kind: 'attack', dmg: 10 },
    ],
    flavor: 'Wax remembers every flame.',
  },
  {
    id: 'hollow-scribe', name: 'Hollow Scribe', tier: 2, hp: 38, glyph: 'S', color: '#b48ae0',
    intents: [
      { kind: 'attack', dmg: 8, vuln: 1 },
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 9 },
    ],
    flavor: 'It writes your name wrong on purpose.',
  },
  // Tier 3 — the high shelves.
  {
    id: 'ash-revenant', name: 'Ash Revenant', tier: 3, hp: 58, glyph: 'R', color: '#8a8a8a',
    intents: [
      { kind: 'attack', dmg: 14 },
      { kind: 'defend', block: 12 },
      { kind: 'attack', dmg: 12 },
    ],
    flavor: 'What the fire left behind, walking.',
  },
  {
    id: 'grimoire-wraith', name: 'Grimoire Wraith', tier: 3, hp: 52, glyph: 'H', color: '#7fd4c1',
    intents: [
      { kind: 'attack', dmg: 10, weak: 1 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 11 },
    ],
    flavor: 'A book that learned to hate its reader.',
  },
  {
    id: 'ember-hound', name: 'Ember Hound', tier: 3, hp: 46, glyph: 'D', color: '#e05252',
    intents: [
      { kind: 'attackMulti', dmg: 6, hits: 2 },
      { kind: 'attack', dmg: 13 },
      { kind: 'defend', block: 8 },
    ],
    flavor: 'It fetches sparks and brings back fire.',
  },
  // Elites — the locked rooms.
  {
    id: 'the-binder', name: 'The Binder', tier: 0, hp: 72, glyph: 'B', color: '#e8b64c', elite: true,
    intents: [
      { kind: 'attack', dmg: 16 },
      { kind: 'buff', str: 2 },
      { kind: 'attack', dmg: 12, vuln: 1 },
      { kind: 'defend', block: 14 },
    ],
    flavor: 'It binds what it catches. Forever.',
  },
  {
    id: 'rust-choir', name: 'Rust Choir', tier: 0, hp: 66, glyph: 'Q', color: '#c96a5a', elite: true,
    intents: [
      { kind: 'attackMulti', dmg: 5, hits: 3 },
      { kind: 'attack', dmg: 14 },
      { kind: 'debuff', weak: 1, vuln: 1 },
    ],
    flavor: 'Three voices, one hinge, no song.',
  },
  // Boss — the top of the tower, where the run ends.
  {
    id: 'charred-librarian', name: 'The Charred Librarian', tier: 9, hp: 95, glyph: 'L', color: '#ff7a3c', boss: true,
    intents: [
      { kind: 'attack', dmg: 18 },
      { kind: 'defend', block: 15 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 12, vuln: 1 },
      { kind: 'attack', dmg: 24 },
    ],
    flavor: 'She shelved the fire. It shelved her back.',
  },
];

/** Look an enemy definition up by id. */
export function enemyById(id) {
  return ENEMIES.find((e) => e.id === id);
}

/** Enemies of a map tier, for room generation. */
export function enemiesOfTier(tier) {
  return ENEMIES.filter((e) => e.tier === tier);
}

/** The two elites, for elite rooms. */
export function eliteEnemies() {
  return ENEMIES.filter((e) => e.elite);
}

/** The boss definition. */
export function bossEnemy() {
  return ENEMIES.find((e) => e.boss);
}

/** A one-line intent label, drawn above an enemy before it acts. */
export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ ${intent.dmg}`;
    case 'attackMulti': return `⚔ ${intent.dmg}×${intent.hits}`;
    case 'defend': return `🛡 ${intent.block}`;
    case 'buff': return `▲ +${intent.str} STR`;
    case 'debuff': return intent.vuln ? '✖ WEAK+VULN' : '✖ WEAK';
    default: return '…';
  }
}
