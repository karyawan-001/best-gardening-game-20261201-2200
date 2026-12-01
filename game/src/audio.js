// audio.js — tiny synthesised sounds, no audio files.
// A WebAudio bleeper: plant plips, water splashes, harvest chimes, day jingles.
// Silent until the first user gesture creates the AudioContext.

let ctx = null;

export function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) { /* sound is optional */ }
}

export function playSound(name) {
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (name === 'plant') tone(520, 0.12, 'sine', 0.15);
  else if (name === 'pick') tone(700, 0.07, 'triangle', 0.1);
  else if (name === 'water') { tone(300, 0.18, 'sine', 0.12); tone(210, 0.22, 'sine', 0.1, 0.08); }
  else if (name === 'harvest') { tone(660, 0.1, 'triangle', 0.14); tone(880, 0.14, 'triangle', 0.14, 0.09); }
  else if (name === 'day') { tone(392, 0.12, 'sine', 0.12); tone(523, 0.16, 'sine', 0.12, 0.1); }
  else if (name === 'start') { tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.09); tone(784, 0.18, 'triangle', 0.12, 0.18); }
  else if (name === 'deny') tone(160, 0.15, 'square', 0.06);
  else if (name === 'over') { tone(392, 0.2, 'sine', 0.12); tone(311, 0.3, 'sine', 0.12, 0.18); }
}
