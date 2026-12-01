// shots.js — deterministic showcase states for the four screenshots.
// Each shot is a real game state (the same state the game plays with),
// arranged so the cover shows beds at several growth stages, the
// watering can in hand, both inventories and the season calendar.

import { createState, plotAt } from './state.js';

function setPlot(state, col, row, patch) {
  const plot = plotAt(state, col, row);
  if (!plot) return;
  Object.assign(plot, patch);
}

function fillRow(state, row, crop, growths) {
  for (let col = 0; col < 6; col++) {
    setPlot(state, col, row, { crop, growth: growths[col % growths.length], moist: col % 2 === 0 });
  }
}

// Day 6, Spring: a busy garden at every stage, can in hand.
export function shotCover() {
  const s = createState(7);
  s.phase = 'play';
  s.day = 6;
  s.coins = 86;
  s.earned = 300;
  s.harvests = 8;
  s.water = 7;
  s.tool = 'water';
  s.selectedCrop = 'tomat';
  s.harvested = { wortel: 4, stroberi: 2, tomat: 1, labu: 0, kubis: 0, matahari: 1 };
  fillRow(s, 0, 'wortel', [2, 1, 2, 0, 1, 2]);
  fillRow(s, 1, 'stroberi', [1, 3, 2, 1, 3, 0]);
  fillRow(s, 2, 'tomat', [3, 2, 1, 3, 2, 1]);
  fillRow(s, 3, 'matahari', [1, 1, 1, 0, 1, 1]);
  setPlot(s, 2, 1, { weed: true });
  setPlot(s, 4, 2, { weed: true });
  setPlot(s, 1, 2, { moist: true });
  // A golden strawberry, ripe and worth 3x, shows the rare plant.
  setPlot(s, 1, 1, { golden: true });
  s.hover = { col: 1, row: 2 };
  s.splash = { col: 1, row: 2, until: Date.now() + 400 };
  s.log = ['Mira menyiram tomat…', 'Stroberi hampir matang!', '2 gulma tumbuh semalam.'];
  return s;
}

// Day 12, Summer: watering tomatoes under the summer sun.
export function shotAction() {
  const s = createState(11);
  s.phase = 'play';
  s.day = 12;
  s.coins = 120;
  s.earned = 640;
  s.harvests = 15;
  s.water = 4;
  s.tool = 'water';
  s.selectedCrop = 'tomat';
  s.harvested = { wortel: 6, stroberi: 4, tomat: 3, labu: 0, kubis: 0, matahari: 2 };
  fillRow(s, 0, 'tomat', [2, 3, 1, 2, 3, 1]);
  fillRow(s, 1, 'tomat', [3, 2, 3, 1, 2, 3]);
  fillRow(s, 2, 'matahari', [1, 1, 1, 1, 1, 1]);
  fillRow(s, 3, 'wortel', [2, 2, 1, 2, 0, 2]);
  setPlot(s, 3, 1, { weed: true });
  setPlot(s, 0, 0, { moist: true });
  // A golden tomato, ripe in the summer sun.
  setPlot(s, 1, 0, { golden: true });
  s.hover = { col: 0, row: 0 };
  s.splash = { col: 0, row: 0, until: Date.now() + 400 };
  s.log = ['Musim Panas: tomat bayar 2x lipat!', 'Kendi hampir kosong — isi di sumur.'];
  return s;
}

// Day 19, Autumn: a golden harvest — pumpkins everywhere, basket full.
export function shotHarvest() {
  const s = createState(21);
  s.phase = 'play';
  s.day = 19;
  s.coins = 210;
  s.earned = 1420;
  s.harvests = 31;
  s.water = 9;
  s.tool = 'harvest';
  s.selectedCrop = 'labu';
  s.harvested = { wortel: 8, stroberi: 6, tomat: 9, labu: 4, kubis: 0, matahari: 4 };
  fillRow(s, 0, 'labu', [4, 4, 3, 4, 4, 2]);
  fillRow(s, 1, 'labu', [4, 3, 4, 4, 4, 4]);
  fillRow(s, 2, 'tomat', [3, 3, 2, 3, 3, 3]);
  fillRow(s, 3, 'wortel', [2, 2, 2, 1, 2, 2]);
  // A golden pumpkin just harvested: sparkles + a +204 koin floater
  // (labu 34 x musim gugur x2 x emas x3).
  setPlot(s, 0, 0, { golden: true });
  s.sparkles = [{ col: 0, row: 0, until: Date.now() + 600 }, { col: 1, row: 0, until: Date.now() + 600 }];
  s.floaters = [{ col: 0, row: 0, text: '+204 koin', color: '#ffd94a', until: Date.now() + 1000 }];
  s.hover = { col: 1, row: 0 };
  s.log = ['Labu musim gugur: panen besar!', 'Panen 31 tanaman sejauh ini.'];
  return s;
}

// Day 28, Winter: the year is over — final score on screen.
export function shotGameOver() {
  const s = createState(31);
  s.phase = 'over';
  s.overReason = 'year';
  s.day = 28;
  s.coins = 310;
  s.earned = 2350;
  s.harvests = 47;
  s.hearts = 2;
  s.water = 6;
  s.tool = 'harvest';
  s.harvested = { wortel: 10, stroberi: 8, tomat: 12, labu: 9, kubis: 4, matahari: 4 };
  fillRow(s, 0, 'kubis', [3, 2, 3, 1, 3, 2]);
  fillRow(s, 1, 'labu', [4, 4, 3, 4, 2, 4]);
  fillRow(s, 2, 'tomat', [3, 2, 3, 3, 1, 3]);
  setPlot(s, 5, 2, { withered: true, crop: 'tomat', growth: 3 });
  fillRow(s, 3, 'wortel', [2, 1, 2, 2, 0, 2]);
  s.log = ['Setahun penuh berlalu — kebunmu luar biasa!'];
  return s;
}

export const SHOTS = {
  cover: shotCover,
  action: shotAction,
  harvest: shotHarvest,
  gameover: shotGameOver,
};

export function buildShot(name) {
  const fn = SHOTS[name];
  if (!fn) throw new Error('unknown shot: ' + name);
  return fn();
}
