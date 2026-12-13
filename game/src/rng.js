// Seeded randomness for the Ember Archive: every run, reward and enemy
// choice draws from one mulberry32 stream, so a seed replays exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [0, n). */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** A new array with `arr` shuffled by the seeded stream. */
export function shuffled(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Pick one element of `arr` with the seeded stream. */
export function pick(rng, arr) {
  return arr[randInt(rng, arr.length)];
}
