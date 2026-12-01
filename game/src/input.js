// input.js — mouse and keyboard for Kebun Mentari.
// Clicks hit beds, panels and buttons; keys mirror every mouse action.

import { COLS, ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, GARDEN_X, GARDEN_Y, CROPS, WATER_MAX } from './config.js';
import { plotAt } from './render.js';
import {
  selectCrop, selectTool, clickPlot, refillWater, endDay, startGame,
} from './state.js';

const SEED_PANEL = { x: 12, y: 72, w: 222, rowH: 50, firstRow: 34 };
const TOOL_PANEL = { x: 1004, y: 72, w: 264, rowH: 52, firstRow: 34 };
const END_DAY_BTN = { x: 1004, y: 428, w: 264, h: 56 };
const WELL = { x: 866, y: 578, w: 68, h: 86 };

export function bedFromPoint(mx, my) {
  const lx = mx - GARDEN_X;
  const ly = my - GARDEN_Y;
  if (lx < 0 || ly < 0) return null;
  const col = Math.floor(lx / (BED_W + BED_GAP_X));
  const row = Math.floor(ly / (BED_H + BED_GAP_Y));
  if (col >= COLS || row >= ROWS) return null;
  const inX = lx - col * (BED_W + BED_GAP_X);
  const inY = ly - row * (BED_H + BED_GAP_Y);
  if (inX > BED_W || inY > BED_H) return null;
  return { col, row };
}

function rowFromPoint(mx, my, panel) {
  if (mx < panel.x || mx > panel.x + panel.w) return -1;
  const ry = my - panel.y - panel.firstRow;
  if (ry < 0) return -1;
  const row = Math.floor(ry / panel.rowH);
  if (ry - row * panel.rowH > panel.rowH - 4) return -1;
  return row;
}

export function handleMouseMove(state, mx, my) {
  state.hover = bedFromPoint(mx, my);
}

export function handleClick(state, mx, my, sfx) {
  if (state.phase === 'title') {
    startGame(state);
    if (sfx) sfx('start');
    return 'start';
  }
  if (state.phase === 'over') return 'over';
  // Seed shop rows.
  const seedRow = rowFromPoint(mx, my, SEED_PANEL);
  if (seedRow >= 0 && seedRow < CROPS.length) {
    selectCrop(state, CROPS[seedRow].id);
    if (sfx) sfx('pick');
    return 'seed';
  }
  // Tool rows.
  const toolRow = rowFromPoint(mx, my, TOOL_PANEL);
  if (toolRow >= 0 && toolRow < 4) {
    selectTool(state, ['seed', 'water', 'harvest', 'shovel'][toolRow]);
    if (sfx) sfx('pick');
    return 'tool';
  }
  // End Day button.
  if (mx >= END_DAY_BTN.x && mx <= END_DAY_BTN.x + END_DAY_BTN.w
    && my >= END_DAY_BTN.y && my <= END_DAY_BTN.y + END_DAY_BTN.h) {
    const res = endDay(state);
    if (sfx) sfx(res === 'over' ? 'over' : 'day');
    return 'endday';
  }
  // The well refills the watering can.
  if (mx >= WELL.x && mx <= WELL.x + WELL.w && my >= WELL.y && my <= WELL.y + WELL.h) {
    refillWater(state);
    if (sfx) sfx('water');
    return 'well';
  }
  // Garden beds.
  const bed = bedFromPoint(mx, my);
  if (bed) {
    const before = state.water;
    const res = clickPlot(state, bed.col, bed.row);
    if (sfx) {
      if (res === 'ok' && state.water < before) sfx('water');
      else if (res === 'ok') sfx('plant');
      else if (res === 'young' || res === 'poor' || res === 'dry-can') sfx('deny');
    }
    return res;
  }
  return 'none';
}

export function handleKey(state, key, sfx) {
  const k = key.toLowerCase();
  if (state.phase === 'title' && (k === 'enter' || k === ' ')) {
    startGame(state);
    if (sfx) sfx('start');
    return 'start';
  }
  if (state.phase === 'over' && k === 'enter') return 'restart';
  if (state.phase !== 'play') return 'none';
  if (k >= '1' && k <= '6') {
    selectCrop(state, CROPS[Number(k) - 1].id);
    if (sfx) sfx('pick');
    return 'seed';
  }
  if (k === 'q') { selectTool(state, 'water'); return 'tool'; }
  if (k === 'e') { selectTool(state, 'harvest'); return 'tool'; }
  if (k === 'x') { selectTool(state, 'shovel'); return 'tool'; }
  if (k === 'r') { refillWater(state); if (sfx) sfx('water'); return 'well'; }
  if (k === ' ') {
    const res = endDay(state);
    if (sfx) sfx(res === 'over' ? 'over' : 'day');
    return 'endday';
  }
  return 'none';
}
