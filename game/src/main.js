// main.js — boot and game loop for Kebun Mentari.
// In normal play it runs requestAnimationFrame; with ?shot=<name> it draws
// one deterministic showcase frame (used by the screenshot renderer).

import { CANVAS_W, CANVAS_H } from './config.js';
import { createState } from './state.js';
import { drawScene } from './render.js';
import { handleClick, handleMouseMove, handleKey } from './input.js';
import { ensureAudio, playSound } from './audio.js';
import { buildShot } from './shots.js';

export function boot(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed') || 7);

  if (shotName) {
    // Screenshot mode: one frame of a fixed state, no loop.
    const state = buildShot(shotName);
    drawScene(ctx, state);
    return { state, shot: true };
  }

  let state = createState(seed);
  const sfx = (name) => playSound(name);

  function frame() {
    drawScene(ctx, state);
    if (state.phase !== 'over' || true) requestAnimationFrame(frame);
  }

  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    handleMouseMove(state, p.x, p.y);
  });
  canvas.addEventListener('click', (e) => {
    ensureAudio();
    const p = toCanvas(e);
    handleClick(state, p.x, p.y, sfx);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') e.preventDefault();
    ensureAudio();
    const res = handleKey(state, e.key, sfx);
    if (res === 'restart') {
      state = createState(seed);
      state.phase = 'play';
    }
  });

  requestAnimationFrame(frame);
  return { state, shot: false };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  if (canvas) boot(canvas);
}
