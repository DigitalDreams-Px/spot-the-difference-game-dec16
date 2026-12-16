// Tiny WebAudio synth for Twinlight Harbours: no audio files, every sound is
// a few oscillators shaped by gain envelopes. The context is created lazily
// on the first user gesture so browsers never block it.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A bright two-note chime that climbs with the current streak.
export function playFound(streak = 0) {
  const base = 660 * Math.pow(1.059, Math.min(streak, 8));
  tone(base, 0, 0.16, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.24, 'sine', 0.16);
  tone(base * 2, 0.14, 0.3, 'triangle', 0.08);
}

// A soft low thud for a wrong click.
export function playMiss() {
  tone(180, 0, 0.2, 'triangle', 0.14, 110);
  tone(90, 0, 0.24, 'sine', 0.1, 64);
}

// A shimmering arpeggio when a hint is spent.
export function playHint() {
  [880, 1108, 1318, 1760].forEach((f, i) => tone(f, i * 0.06, 0.22, 'sine', 0.09));
}

// Little fanfare for finishing a scene.
export function playComplete() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.15));
  tone(1318, 0.68, 0.6, 'sine', 0.12);
}

// Descending line when the clock or the hearts run out.
export function playFailed() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.13));
}

// UI tick for buttons and keyboard marks.
export function playTick() {
  tone(990, 0, 0.06, 'square', 0.035);
}
