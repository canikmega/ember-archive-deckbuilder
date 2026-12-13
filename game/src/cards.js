import { shuffled } from './rng.js';

// The 48-card card pool of the Ember Archive. Every card is data: its
// cost, type, effect numbers and Kindle value, plus its upgrade deltas.
// The combat engine in combat.js is the only code that reads these fields,
// so a new card is one new object here and nothing else changes.
//
// Effect fields: dmg, hits, dmgAll, block, draw, energy, heal, weak, vuln,
// str, thorns, kindle, pierce (ignores block), emberScale (+dmg per ember
// in the Lantern), turnBlock, turnDraw, turnKindle, turnBurn, kindleAmp,
// burstHeal. `up` holds the upgrade deltas merged onto a copy.

export const CARD_TYPES = ['attack', 'skill', 'power'];

function card(id, name, cost, type, text, fx, up) {
  return { id, name, cost, type, text, ...fx, up: up || {} };
}

export const CARDS = [
  // ---- Attacks (18) ----
  card('cinder-jab', 'Cinder Jab', 1, 'attack', 'Deal 6 damage. Kindle 1.', { dmg: 6, kindle: 1 }, { dmg: 3 }),
  card('ember-slash', 'Ember Slash', 1, 'attack', 'Deal 8 damage.', { dmg: 8 }, { dmg: 3 }),
  card('bonfire-strike', 'Bonfire Strike', 2, 'attack', 'Deal 13 damage. Kindle 2.', { dmg: 13, kindle: 2 }, { dmg: 4 }),
  card('margin-cut', 'Margin Cut', 1, 'attack', 'Deal 5 damage. Draw 1 card.', { dmg: 5, draw: 1 }, { dmg: 3 }),
  card('ashen-volley', 'Ashen Volley', 1, 'attack', 'Deal 3 damage 3 times.', { dmg: 3, hits: 3 }, { dmg: 1, hits: 1 }),
  card('wildfire', 'Wildfire', 2, 'attack', 'Deal 10 damage to ALL enemies. Kindle 1.', { dmgAll: 10, kindle: 1 }, { dmgAll: 4 }),
  card('lantern-thrust', 'Lantern Thrust', 1, 'attack', 'Deal 7 damage. +4 if the Lantern holds 3+ embers.', { dmg: 7, emberScale: 0, lanternBonus: 4 }, { dmg: 3 }),
  card('spine-breaker', 'Spine Breaker', 2, 'attack', 'Deal 15 damage. Apply 1 Vulnerable.', { dmg: 15, vuln: 1 }, { dmg: 4 }),
  card('paper-cut', 'Paper Cut', 0, 'attack', 'Deal 3 damage. Apply 1 Weak.', { dmg: 3, weak: 1 }, { dmg: 2 }),
  card('searing-draft', 'Searing Draft', 1, 'attack', 'Deal 6 damage. Draw 1. Kindle 1.', { dmg: 6, draw: 1, kindle: 1 }, { dmg: 3 }),
  card('immolate', 'Immolate', 2, 'attack', 'Deal 18 damage. Exhaust.', { dmg: 18, exhaust: true }, { dmg: 6 }),
  card('flicker-flurry', 'Flicker Flurry', 1, 'attack', 'Deal 4 damage twice. Kindle 1.', { dmg: 4, hits: 2, kindle: 1 }, { dmg: 2 }),
  card('coal-toss', 'Coal Toss', 0, 'attack', 'Deal 4 damage. Kindle 1.', { dmg: 4, kindle: 1 }, { dmg: 3 }),
  card('pyre-cleave', 'Pyre Cleave', 2, 'attack', 'Deal 11 damage to ALL enemies. Apply 1 Vulnerable.', { dmgAll: 11, vuln: 1 }, { dmgAll: 3 }),
  card('ghost-flame', 'Ghost Flame', 1, 'attack', 'Deal 9 damage. Ignores Block.', { dmg: 9, pierce: true }, { dmg: 3 }),
  card('kindled-edge', 'Kindled Edge', 1, 'attack', 'Deal 5 damage, +2 per ember in the Lantern.', { dmg: 5, emberScale: 2 }, { dmg: 3 }),
  card('backdraft', 'Backdraft', 1, 'attack', 'Deal 7 damage. Gain 5 Block.', { dmg: 7, block: 5 }, { dmg: 3, block: 3 }),
  card('sunken-spark', 'Sunken Spark', 2, 'attack', 'Deal 12 damage. Heal 3 HP.', { dmg: 12, heal: 3 }, { dmg: 4 }),
  // ---- Skills (20) ----
  card('ward-of-pages', 'Ward of Pages', 1, 'skill', 'Gain 8 Block.', { block: 8 }, { block: 3 }),
  card('stone-bookmark', 'Stone Bookmark', 1, 'skill', 'Gain 6 Block. Draw 1 card.', { block: 6, draw: 1 }, { block: 3 }),
  card('iron-cover', 'Iron Cover', 2, 'skill', 'Gain 14 Block.', { block: 14 }, { block: 4 }),
  card('quiet-shelf', 'Quiet Shelf', 1, 'skill', 'Gain 5 Block. Kindle 2.', { block: 5, kindle: 2 }, { block: 3 }),
  card('deep-breath', 'Deep Breath', 0, 'skill', 'Draw 2 cards.', { draw: 2 }, { draw: 1 }),
  card('catalogue', 'Catalogue', 1, 'skill', 'Draw 3 cards.', { draw: 3 }, { draw: 1 }),
  card('second-wind', 'Second Wind', 1, 'skill', 'Gain 1 Energy. Draw 1 card.', { energy: 1, draw: 1 }, { energy: 0, draw: 1 }),
  card('smoke-veil', 'Smoke Veil', 1, 'skill', 'Gain 7 Block. Apply 1 Weak to ALL enemies.', { block: 7, weakAll: 1 }, { block: 3 }),
  card('salt-circle', 'Salt Circle', 1, 'skill', 'Gain 6 Block. Gain 3 Thorns.', { block: 6, thorns: 3 }, { block: 3, thorns: 2 }),
  card('archivist-focus', 'Archivist Focus', 0, 'skill', 'Gain 2 Strength. Exhaust.', { str: 2, exhaust: true }, { str: 1 }),
  card('dampen', 'Dampen', 1, 'skill', 'Apply 2 Weak.', { weak: 2 }, { weak: 1 }),
  card('bind-in-leather', 'Bind in Leather', 1, 'skill', 'Apply 1 Weak and 1 Vulnerable.', { weak: 1, vuln: 1 }, { weak: 1 }),
  card('rekindle', 'Rekindle', 0, 'skill', 'Kindle 3.', { kindle: 3 }, { kindle: 1 }),
  card('lantern-oil', 'Lantern Oil', 1, 'skill', 'Kindle 2. Draw 1 card.', { kindle: 2, draw: 1 }, { kindle: 1 }),
  card('sturdy-spine', 'Sturdy Spine', 1, 'skill', 'Gain 9 Block. Heal 2 HP.', { block: 9, heal: 2 }, { block: 3 }),
  card('dust-cloud', 'Dust Cloud', 1, 'skill', 'Apply 1 Weak to ALL enemies. Gain 4 Block.', { weakAll: 1, block: 4 }, { block: 3 }),
  card('librarians-lens', "Librarian's Lens", 0, 'skill', 'Draw 1 card. Kindle 1.', { draw: 1, kindle: 1 }, { draw: 1 }),
  card('barricade-of-tomes', 'Barricade of Tomes', 2, 'skill', 'Gain 12 Block. Block does not fade this turn.', { block: 12, keepBlock: true }, { block: 4 }),
  card('mend-binding', 'Mend Binding', 1, 'skill', 'Heal 6 HP.', { heal: 6 }, { heal: 3 }),
  card('hush', 'Hush', 1, 'skill', 'Gain 5 Block. Enemies lose 2 Strength.', { block: 5, strDown: 2 }, { block: 3 }),
  // ---- Powers (10) ----
  card('burning-marginalia', 'Burning Marginalia', 1, 'power', 'Kindle gains +1 ember.', { kindleAmp: 1 }, { cost: 0 }),
  card('ember-heart', 'Ember Heart', 2, 'power', 'At the start of your turn, Kindle 1.', { turnKindle: 1 }, { cost: 1 }),
  card('thorned-covers', 'Thorned Covers', 1, 'power', 'Gain 4 Thorns.', { thorns: 4 }, { thorns: 2 }),
  card('sharp-quill', 'Sharp Quill', 1, 'power', 'Gain 2 Strength.', { str: 2 }, { str: 1 }),
  card('wardens-oath', "Warden's Oath", 2, 'power', 'At the start of your turn, gain 6 Block.', { turnBlock: 6 }, { turnBlock: 3 }),
  card('cinder-aura', 'Cinder Aura', 2, 'power', 'At the start of your turn, deal 3 damage to ALL enemies.', { turnBurn: 3 }, { turnBurn: 2 }),
  card('deep-archive', 'Deep Archive', 1, 'power', 'Draw 1 extra card each turn.', { turnDraw: 1 }, { cost: 0 }),
  card('gilded-spine', 'Gilded Spine', 2, 'power', 'Gain 3 Strength. Kindle 1.', { str: 3, kindle: 1 }, { str: 1 }),
  card('ashen-pact', 'Ashen Pact', 1, 'power', 'When the Lantern bursts, heal 4 HP.', { burstHeal: 4 }, { burstHeal: 2 }),
  card('final-chapter', 'Final Chapter', 3, 'power', 'Gain 4 Strength. Draw 2 cards.', { str: 4, draw: 2 }, { cost: 2 }),
];

/** Look a card definition up by id. */
export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

/** A deck entry: a card id plus whether it is upgraded. */
export function deckEntry(id, upgraded) {
  return { id, upgraded: Boolean(upgraded) };
}

/** The effective card (base definition merged with its upgrade deltas). */
export function effectiveCard(entry) {
  const base = cardById(entry.id);
  if (!entry.upgraded) return { ...base };
  const out = { ...base, upgraded: true, name: `${base.name}+` };
  for (const [key, delta] of Object.entries(base.up || {})) {
    if (key === 'cost') out.cost = Math.max(0, base.cost - 1);
    else if (key === 'hits') out.hits = (base.hits || 1) + delta;
    else out[key] = (base[key] || 0) + delta;
  }
  if (base.type === 'power' && base.up.cost === undefined && base.cost >= 2 && !('cost' in (base.up || {}))) {
    // Powers without an explicit upgrade keep their cost; nothing to do.
  }
  return out;
}

/** The starting deck: 5 Cinder Jabs, 4 Ember Slashes, 3 Ward of Pages. */
export function startingDeck() {
  const ids = [
    'cinder-jab', 'cinder-jab', 'cinder-jab', 'cinder-jab', 'cinder-jab',
    'ember-slash', 'ember-slash', 'ember-slash', 'ember-slash',
    'ward-of-pages', 'ward-of-pages', 'ward-of-pages',
  ];
  return ids.map((id) => deckEntry(id, false));
}

/** Three different reward cards, drawn with the seeded stream. */
export function rewardChoices(rng, count) {
  const pool = shuffled(rng, CARDS);
  return pool.slice(0, count).map((c) => deckEntry(c.id, false));
}
