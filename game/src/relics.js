// The 12 relics of the Ember Archive. A relic is a passive rule the
// combat engine and the run consult through `relicFlags`: each flag is a
// small named effect, so relics compose instead of special-casing.

export const RELICS = [
  { id: 'brass-lantern', name: 'Brass Lantern', text: 'Lantern bursts heal 3 HP.', icon: '🏮', flags: { burstHeal: 3 } },
  { id: 'spare-wick', name: 'Spare Wick', text: 'First turn of each combat: +1 Energy.', icon: '🕯', flags: { firstTurnEnergy: 1 } },
  { id: 'iron-bookmark', name: 'Iron Bookmark', text: 'Start each combat with 6 Block.', icon: '🔖', flags: { startBlock: 6 } },
  { id: 'moth-wing', name: 'Moth Wing', text: 'Draw 1 extra card on the first turn.', icon: '🦋', flags: { firstTurnDraw: 1 } },
  { id: 'coal-pocket', name: 'Coal Pocket', text: 'Start each combat with 2 embers in the Lantern.', icon: '🪨', flags: { startKindle: 2 } },
  { id: 'gilded-quill', name: 'Gilded Quill', text: 'Start each combat with 1 Strength.', icon: '🖋', flags: { startStr: 1 } },
  { id: 'salt-pouch', name: 'Salt Pouch', text: 'Enemies start combat Weakened (1).', icon: '🧂', flags: { startWeak: 1 } },
  { id: 'thick-cover', name: 'Thick Cover', text: 'Raise Max HP by 8 when taken.', icon: '📕', flags: { maxHp: 8 } },
  { id: 'candle-stub', name: 'Candle Stub', text: 'The Lantern bursts at 4 embers instead of 5.', icon: '🕯', flags: { thresholdDown: 1 } },
  { id: 'inkwell', name: 'Inkwell', text: 'Kindle gains +1 ember.', icon: '🫙', flags: { kindleAmp: 1 } },
  { id: 'dust-mask', name: 'Dust Mask', text: 'Heal 3 HP after each combat.', icon: '😷', flags: { healAfterCombat: 3 } },
  { id: 'old-key', name: 'Old Key', text: 'Rest rooms heal 10 extra HP.', icon: '🗝', flags: { restBonus: 10 } },
];

/** Look a relic definition up by id. */
export function relicById(id) {
  return RELICS.find((r) => r.id === id);
}

/** Sum every owned relic's flags into one object the engine reads. */
export function relicFlags(ownedIds) {
  const flags = {};
  for (const id of ownedIds) {
    const relic = relicById(id);
    if (!relic) continue;
    for (const [key, value] of Object.entries(relic.flags)) {
      flags[key] = (flags[key] || 0) + value;
    }
  }
  return flags;
}

/** One random relic the run does not own yet, or null when all are owned. */
export function randomNewRelic(rng, ownedIds) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)];
}
