// Synthesised sound for the Ember Archive: short WebAudio bleeps for
// playing a card, taking a hit, kindling the Lantern and ending a turn.
// No audio files are shipped; the browser generates every sound, and
// silence is fine when audio is unavailable.

let ctx = null;
let muted = false;

/** Start the audio context on the first user gesture. */
export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    muted = true;
  }
}

function tone(freq, dur, type, gain, when) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

/** Play the named game sound. */
export function playSound(name) {
  if (!ctx) return;
  switch (name) {
    case 'play': tone(520, 0.09, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.08, 0.04); break;
    case 'hit': tone(140, 0.14, 'sawtooth', 0.12); tone(90, 0.18, 'square', 0.08, 0.02); break;
    case 'kindle': tone(880, 0.1, 'sine', 0.1); tone(1320, 0.16, 'sine', 0.08, 0.06); break;
    case 'burst': tone(660, 0.3, 'sawtooth', 0.14); tone(990, 0.3, 'sawtooth', 0.1, 0.08); break;
    case 'turn': tone(330, 0.1, 'triangle', 0.1); break;
    case 'pick': tone(440, 0.08, 'sine', 0.1); tone(660, 0.1, 'sine', 0.08, 0.05); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.24, 'triangle', 0.1, i * 0.12)); break;
    default: break;
  }
}
