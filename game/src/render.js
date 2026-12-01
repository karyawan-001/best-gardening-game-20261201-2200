// render.js — every pixel of Kebun Mentari, drawn with canvas 2D shapes.
// Pure drawing: it takes a state and a 2D context and never touches the DOM,
// so the same code draws the game in the browser and in the screenshots.

import {
  CANVAS_W, CANVAS_H, COLS, ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y,
  GARDEN_X, GARDEN_Y, DAYS_PER_SEASON, TOTAL_DAYS, WATER_MAX, SEASONS,
  CROPS, CROP_BY_ID, TOOLS, seasonOfDay, growthStage, sellPrice,
} from './config.js';
import { season, score, counts } from './state.js';
import { makeRng } from './random.js';

const INK = '#2e2418';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c49a';

export function bedRect(col, row) {
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP_X),
    y: GARDEN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- background

export function drawBackground(ctx, state) {
  const s = season(state);
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, s.sky);
  grad.addColorStop(0.5, s.grassMid);
  grad.addColorStop(1, s.grassDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Season sun: gentle in spring/autumn, big and bright in summer,
  // pale and low in winter.
  const sun = s.id === 'panas' ? { x: 1180, y: 52, r: 40, a: 0.95 }
    : s.id === 'dingin' ? { x: 1180, y: 52, r: 24, a: 0.55 }
    : { x: 1180, y: 52, r: 30, a: 0.9 };
  ctx.fillStyle = 'rgba(255, 244, 180, ' + sun.a + ')';
  circle(ctx, sun.x, sun.y, sun.r);
  // Drifting clouds (winter: fewer, greyer).
  ctx.fillStyle = s.id === 'dingin' ? 'rgba(220,230,235,0.6)' : 'rgba(255,255,255,0.55)';
  for (const [cx, cy, r] of [[180, 40, 26], [210, 44, 20], [700, 30, 22], [950, 44, 18]]) {
    circle(ctx, cx, cy, r);
  }
  // Season particles drift over the grass (seeded: same every frame).
  drawSeasonParticles(ctx, state);
  // Grass path under the beds.
  ctx.fillStyle = s.path;
  roundRect(ctx, GARDEN_X - 12, GARDEN_Y - 12, COLS * BED_W + (COLS - 1) * BED_GAP_X + 24, ROWS * BED_H + (ROWS - 1) * BED_GAP_Y + 24, 16);
  ctx.fill();
  ctx.fillStyle = s.soilDark;
  ctx.fillRect(GARDEN_X - 12, GARDEN_Y + ROWS * BED_H + (ROWS - 1) * BED_GAP_Y + 12, COLS * BED_W + (COLS - 1) * BED_GAP_X + 24, 8);
}

// Season particles: petals (spring), sun rays (summer), falling leaves
// (autumn), snowflakes (winter). Positions come from a seeded RNG so the
// same state always draws the same sky — screenshots stay repeatable.
export function seasonParticles(state) {
  const s = season(state);
  const spec = s.particle;
  const seasonIdx = SEASONS.findIndex((x) => x.id === s.id);
  const rng = makeRng(state.seed * 31 + seasonIdx * 101 + 7);
  const out = [];
  for (let i = 0; i < spec.count; i++) {
    out.push({
      kind: spec.kind,
      color: spec.color,
      x: 20 + rng() * (CANVAS_W - 40),
      y: 80 + rng() * 540,
      size: 3 + rng() * 5,
      angle: rng() * Math.PI * 2,
    });
  }
  return out;
}

function drawSeasonParticles(ctx, state) {
  for (const p of seasonParticles(state)) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'rays') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 2);
      ctx.lineTo(0, p.size * 2);
      ctx.stroke();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b85c14';
      ctx.fillRect(-0.5, -p.size * 0.6, 1, p.size * 1.2);
    } else { // snow
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size, 0);
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------- top bar

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.fillStyle = filled ? '#e8445a' : 'rgba(60,40,30,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-6, -3, -11, 2, -5, 7);
  ctx.bezierCurveTo(-2, 9, 0, 10, 0, 10);
  ctx.bezierCurveTo(0, 10, 2, 9, 5, 7);
  ctx.bezierCurveTo(11, 2, 6, -3, 0, 3);
  ctx.fill();
  ctx.restore();
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(46, 36, 24, 0.88)';
  roundRect(ctx, 8, 8, CANVAS_W - 16, 56, 12);
  ctx.fill();
  // Title + score, top-left.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KEBUN MENTARI', 22, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SKOR ' + score(state).toLocaleString('en-US'), 22, 54);
  // Season calendar: 28 day cells, 4 season colours, today ringed.
  drawCalendar(ctx, state, 300, 16);
  // Coins, hearts, day — top-right, three zones that never overlap.
  const s = season(state);
  ctx.fillStyle = '#f2c230';
  circle(ctx, 1024, 36, 11);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', 1024, 41);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.coins + '', 1042, 44);
  for (let i = 0; i < 3; i++) drawHeart(ctx, 1100 + i * 22, 36, 17, i < state.hearts);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Hari ' + Math.min(state.day, TOTAL_DAYS) + '/' + TOTAL_DAYS, 1262, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.fillText(s.name, 1262, 50);
  ctx.textAlign = 'left';
}

export function drawCalendar(ctx, state, x, y) {
  const cell = 17;
  const gap = 2;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KALENDER MUSIM', x, y + 9);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOfDay(d);
    const cx = x + (d - 1) * (cell + gap);
    const cy = y + 16;
    ctx.fillStyle = s.color;
    roundRect(ctx, cx, cy, cell, cell, 4);
    ctx.fill();
    if (d < state.day) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 8);
      ctx.lineTo(cx + 7, cy + 12);
      ctx.lineTo(cx + 13, cy + 5);
      ctx.stroke();
    }
    if (d === state.day && state.phase !== 'over') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, cx - 1.5, cy - 1.5, cell + 3, cell + 3, 5);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '10px sans-serif';
  let lx = x;
  for (const s of SEASONS) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, y + 38, 9, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s.short, lx + 12, y + 47);
    lx += 62;
  }
}

// ---------------------------------------------------------------- left panel

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 12, y + 22);
}

export function drawSeedShop(ctx, state) {
  const x = 12, y = 72, w = 222, h = 340;
  panel(ctx, x, y, w, h, 'BENIH  (klik / tombol 1-6)');
  CROPS.forEach((crop, i) => {
    const ry = y + 34 + i * 50;
    const selected = state.selectedCrop === crop.id && state.tool === 'seed';
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, x + 6, ry - 4, w - 12, 46, 8);
      ctx.fill();
    }
    // Colour dot with a sprout.
    ctx.fillStyle = crop.fruit;
    circle(ctx, x + 26, ry + 16, 11);
    ctx.fillStyle = crop.leaf;
    leaf(ctx, x + 26, ry + 6, 12, -0.5, crop.leaf);
    leaf(ctx, x + 26, ry + 6, 12, 0.5, crop.leaf);
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(crop.name, x + 46, ry + 12);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#6b543a';
    const bonus = crop.season !== 'any' && crop.season === season(state).id;
    ctx.fillText(crop.days + ' hari · ' + crop.cost + ' koin' + (bonus ? ' · BONUS x2!' : ''), x + 46, ry + 28);
    ctx.fillStyle = bonus ? '#b8860b' : '#8a7a5e';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(crop.season === 'any' ? 'SEMUA MUSIM' : seasonOfDay(1 + SEASONS.findIndex((s) => s.id === crop.season) * DAYS_PER_SEASON).short, x + w - 12, ry + 12);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b543a';
    ctx.font = '11px sans-serif';
    ctx.fillText(crop.blurb, x + 46, ry + 42);
  });
}

export function drawHarvestShelf(ctx, state) {
  const x = 12, y = 424, w = 222, h = 164;
  panel(ctx, x, y, w, h, 'PANEN  (' + state.harvests + ' total)');
  CROPS.forEach((crop, i) => {
    const ry = y + 34 + i * 22;
    ctx.fillStyle = crop.fruit;
    circle(ctx, x + 22, ry + 5, 7);
    ctx.fillStyle = INK;
    ctx.font = '12px sans-serif';
    ctx.fillText(crop.name, x + 36, ry + 9);
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('x ' + state.harvested[crop.id], x + w - 12, ry + 9);
    ctx.textAlign = 'left';
  });
  // Keyboard hints sit below the panel, on the grass.
  ctx.fillStyle = INK;
  ctx.font = '11px sans-serif';
  ctx.fillText('1-6 pilih benih · Q siram · E panen', x + 2, y + h + 22);
  ctx.fillText('X sekop · R isi kendi · Spasi akhiri hari', x + 2, y + h + 38);
}

// -------------------------------------------------------------------- garden

export function drawBed(ctx, state, plot) {
  const r = bedRect(plot.col, plot.row);
  const hovered = state.hover && state.hover.col === plot.col && state.hover.row === plot.row;
  const s = season(state);
  ctx.fillStyle = plot.moist ? s.soilDark : s.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = plot.moist ? '#3a2412' : s.soilLine;
  for (let i = 0; i < 3; i++) {
    roundRect(ctx, r.x + 10, r.y + 16 + i * 28, r.w - 20, 12, 6);
    ctx.fill();
  }
  // Golden plants get a gold ring and a star so they stand out at a glance.
  if (plot.golden && plot.crop && !plot.withered) {
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
    ctx.stroke();
    drawStar(ctx, r.x + 13, r.y + 13, 7, '#ffd94a');
  }
  if (plot.moist) {
    ctx.fillStyle = 'rgba(90, 140, 220, 0.35)';
    roundRect(ctx, r.x + 8, r.y + r.h - 16, r.w - 16, 8, 4);
    ctx.fill();
  }
  if (hovered && state.phase === 'play') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
  if (plot.withered) {
    drawWithered(ctx, r);
    return;
  }
  if (plot.crop) drawCrop(ctx, plot, r);
  if (plot.weed) drawWeed(ctx, r);
  // Growth dots: how far along this plant is.
  if (plot.crop && !plot.withered) {
    const crop = CROP_BY_ID[plot.crop];
    const stage = growthStage(crop, plot.growth);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      circle(ctx, r.x + r.w / 2 - 14 + i * 14, r.y + r.h - 10, 3.5);
      if (i < stage) {
        ctx.fillStyle = '#7ec850';
        circle(ctx, r.x + r.w / 2 - 14 + i * 14, r.y + r.h - 10, 3.5);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
      }
    }
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWithered(ctx, r) {
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r.x + r.w / 2 - 16, r.y + r.h - 18);
  ctx.lineTo(r.x + r.w / 2 - 6, r.y + r.h - 52);
  ctx.moveTo(r.x + r.w / 2 + 14, r.y + r.h - 18);
  ctx.lineTo(r.x + r.w / 2 + 4, r.y + r.h - 46);
  ctx.stroke();
  ctx.fillStyle = '#8a7a5e';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAYU', r.x + r.w / 2, r.y + 22);
  ctx.textAlign = 'left';
}

function drawWeed(ctx, r) {
  ctx.strokeStyle = '#3f7a2e';
  ctx.lineWidth = 3;
  for (const [dx, dy, lean] of [[-28, 0, -0.4], [28, 0, 0.4], [0, -6, 0]]) {
    const bx = r.x + r.w / 2 + dx;
    const by = r.y + r.h - 20 + dy;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + lean * 20, by - 18, bx + lean * 30, by - 30);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8f7c8';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#2e5a1e';
  ctx.lineWidth = 3;
  ctx.strokeText('GULMA!', r.x + r.w / 2, r.y + 16);
  ctx.fillText('GULMA!', r.x + r.w / 2, r.y + 16);
  ctx.textAlign = 'left';
}

export function drawCrop(ctx, plot, r) {
  const crop = CROP_BY_ID[plot.crop];
  const stage = growthStage(crop, plot.growth);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 24;
  // Golden plants bear gold fruit.
  const fruit = plot.golden ? '#ffd94a' : crop.fruit;
  const fruitDark = plot.golden ? '#b8860b' : crop.fruitDark;
  if (stage === 0) {
    ctx.fillStyle = '#f7e8c8';
    for (const dx of [-14, 0, 14]) circle(ctx, cx + dx, base - 4, 4);
    return;
  }
  const size = stage === 1 ? 0.55 : stage === 2 ? 0.8 : 1;
  if (crop.id === 'matahari') {
    // Tall stem, yellow petals, brown centre.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5 * size;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 52 * size);
    ctx.stroke();
    leaf(ctx, cx, base - 20 * size, 20 * size, -0.7, crop.leaf);
    leaf(ctx, cx, base - 30 * size, 20 * size, 0.7, crop.leaf);
    const hy = base - 58 * size;
    ctx.fillStyle = fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13 * size, hy + Math.sin(a) * 13 * size, 8 * size, 4 * size, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fruitDark;
    circle(ctx, cx, hy, 9 * size);
    return;
  }
  if (crop.id === 'wortel') {
    leaf(ctx, cx - 8, base - 26 * size, 26 * size, -0.5, crop.leaf);
    leaf(ctx, cx + 8, base - 26 * size, 26 * size, 0.5, crop.leaf);
    leaf(ctx, cx, base - 32 * size, 30 * size, 0, crop.leaf);
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9, base - 8);
      ctx.lineTo(cx + 9, base - 8);
      ctx.lineTo(cx, base + 6);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (crop.id === 'kubis') {
    leaf(ctx, cx - 14, base - 8 * size, 22 * size, -0.6, crop.leaf);
    leaf(ctx, cx + 14, base - 8 * size, 22 * size, 0.6, crop.leaf);
    ctx.fillStyle = fruit;
    circle(ctx, cx, base - 14 * size, 16 * size);
    ctx.fillStyle = fruitDark;
    ctx.beginPath();
    ctx.arc(cx, base - 14 * size, 16 * size, Math.PI * 0.15, Math.PI * 0.85);
    ctx.fill();
    return;
  }
  // Bushy fruit plants: tomato, strawberry, pumpkin.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * size;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - 26 * size);
  ctx.stroke();
  leaf(ctx, cx - 12, base - 18 * size, 22 * size, -0.6, crop.leaf);
  leaf(ctx, cx + 12, base - 18 * size, 22 * size, 0.6, crop.leaf);
  leaf(ctx, cx, base - 30 * size, 24 * size, 0, crop.leaf);
  if (stage >= 2) {
    const fruits = crop.id === 'labu'
      ? [[0, -8, 15]]
      : crop.id === 'stroberi'
        ? [[-12, -6, 6], [10, -10, 6], [0, -18, 6]]
        : [[-13, -8, 8], [12, -12, 8], [0, -4, 8]];
    for (const [dx, dy, fr] of fruits) {
      ctx.fillStyle = fruit;
      circle(ctx, cx + dx * size, base + dy * size, fr * size);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      circle(ctx, cx + dx * size - fr * 0.3, base + dy * size - fr * 0.3, fr * 0.3);
    }
    if (stage === 3 && !plot.weed) {
      ctx.fillStyle = plot.golden ? '#b8860b' : '#fff7d6';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(plot.golden ? 'EMAS!' : 'MATANG', cx, r.y + 14);
      ctx.textAlign = 'left';
    }
  }
}

export function drawGarden(ctx, state) {
  for (const plot of state.plots) drawBed(ctx, state, plot);
  drawBottomDecor(ctx, state);
  drawGardener(ctx, state);
  drawWell(ctx, state);
  drawSplash(ctx, state);
  drawSparkles(ctx, state);
  drawFloaters(ctx, state);
}

// The strip below the beds (Mira and the well live here) was empty grass.
// Flower tufts, butterflies (or a snowman in winter) and stepping stones
// fill it — positions are seeded so the scene is identical every frame.
function drawBottomDecor(ctx, state) {
  const s = season(state);
  const rng = makeRng(state.seed * 7 + 3);
  const flowerColors = s.id === 'dingin'
    ? ['#ffffff', '#dceef8', '#b8d4e8']
    : s.id === 'gugur'
      ? ['#e07830', '#f2c230', '#b85c14']
      : s.id === 'panas'
        ? ['#e8442e', '#f08c1e', '#f7c948']
        : ['#f7a8c4', '#f7c948', '#e83a5a'];
  const tufts = [[270, 648], [470, 642], [560, 626], [660, 642], [760, 626], [985, 642]];
  for (const [bx, by] of tufts) {
    for (let i = 0; i < 3; i++) {
      const fx = bx + (rng() * 36 - 18);
      const fy = by + (rng() * 14 - 7);
      const c = flowerColors[Math.floor(rng() * flowerColors.length)];
      ctx.fillStyle = '#4c8a2e';
      ctx.fillRect(fx - 1, fy, 2, 10);
      ctx.fillStyle = c;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        circle(ctx, fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3);
      }
      ctx.fillStyle = '#ffd94a';
      circle(ctx, fx, fy, 2.5);
    }
  }
  // Stepping stones from Mira towards the well.
  ctx.fillStyle = '#c9b8a0';
  for (const [sx, sy] of [[430, 706], [520, 700], [610, 706], [700, 700], [790, 706]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.id === 'dingin') {
    // A snowman keeps the winter strip company.
    ctx.fillStyle = '#ffffff';
    circle(ctx, 760, 648, 14);
    circle(ctx, 760, 626, 10);
    ctx.fillStyle = '#e07830';
    ctx.beginPath();
    ctx.moveTo(770, 626);
    ctx.lineTo(782, 629);
    ctx.lineTo(770, 632);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e2418';
    circle(ctx, 756, 623, 1.8);
    circle(ctx, 764, 623, 1.8);
  } else {
    // Two butterflies drifting over the flowers.
    const wings = s.id === 'semi' ? '#f7a8c4' : s.id === 'panas' ? '#f08c1e' : '#e07830';
    for (const [bx, by] of [[520, 600], [740, 596]]) {
      ctx.fillStyle = wings;
      ctx.beginPath();
      ctx.ellipse(bx - 6, by, 7, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bx + 6, by, 7, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e2418';
      ctx.fillRect(bx - 1, by - 6, 2, 12);
    }
  }
}

function drawSparkles(ctx, state) {
  const now = Date.now();
  state.sparkles = state.sparkles.filter((sp) => sp.until > now);
  for (const sp of state.sparkles) {
    const plot = plotAt(state, sp.col, sp.row);
    if (!plot) continue;
    const r = bedRect(plot.col, plot.row);
    const t = 1 - (sp.until - now) / 700;
    ctx.globalAlpha = Math.max(0, 1 - t);
    const offsets = [[-30, -20], [0, -34], [30, -18], [-18, 6], [22, 8], [0, -8]];
    for (const [dx, dy] of offsets) {
      drawStar(ctx, r.x + r.w / 2 + dx, r.y + r.h / 2 + dy - t * 14, 6, '#ffd94a');
    }
    ctx.globalAlpha = 1;
  }
}

// The gardener stands on the path below the beds, watering can in hand.
export function drawGardener(ctx, state) {
  const x = 330;
  const y = 686;
  const watering = state.tool === 'water';
  // Body: green apron over a shirt.
  ctx.fillStyle = '#7a5a3a';
  roundRect(ctx, x - 16, y - 62, 32, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#5da83c';
  roundRect(ctx, x - 13, y - 58, 26, 34, 6);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c9a0';
  circle(ctx, x, y - 72, 13);
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 80, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b13c';
  roundRect(ctx, x - 11, y - 92, 22, 12, 5);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 22);
  ctx.lineTo(x - 9, y);
  ctx.moveTo(x + 7, y - 22);
  ctx.lineTo(x + 9, y);
  ctx.stroke();
  // Arm + watering can.
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 52);
  ctx.lineTo(x + 30, y - 40);
  ctx.stroke();
  drawWateringCan(ctx, x + 44, y - 34, watering ? -0.5 : 0.15, watering);
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(watering ? 'Mira menyiram…' : 'Mira si pekebun', x + 30, y + 14);
  ctx.textAlign = 'left';
}

export function drawWateringCan(ctx, x, y, tilt, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = active ? '#3f8fd2' : '#5a7a9a';
  roundRect(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#2e5f8a';
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(26, 2);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e5f8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-16, -1, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(140, 200, 255, 0.8)';
  ctx.fillRect(-12, -8, 22, 4);
  ctx.restore();
}

export function drawWell(ctx, state) {
  const x = 900;
  const y = 664;
  ctx.fillStyle = '#9a9a9a';
  roundRect(ctx, x - 34, y - 30, 68, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#6a6a6a';
  ctx.beginPath();
  ctx.ellipse(x, y - 30, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f6f9a';
  ctx.beginPath();
  ctx.ellipse(x, y - 30, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 28);
  ctx.lineTo(x - 30, y - 66);
  ctx.moveTo(x + 30, y - 28);
  ctx.lineTo(x + 30, y - 66);
  ctx.stroke();
  ctx.fillStyle = '#b85c14';
  ctx.beginPath();
  ctx.moveTo(x - 40, y - 66);
  ctx.lineTo(x + 40, y - 66);
  ctx.lineTo(x, y - 86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUMUR  (R: isi kendi)', x, y + 16);
  ctx.textAlign = 'left';
}

function drawSplash(ctx, state) {
  if (!state.splash) return;
  const left = state.splash.until - Date.now();
  if (left <= 0) { state.splash = null; return; }
  const plot = plotAt(state, state.splash.col, state.splash.row);
  if (!plot) return;
  const r = bedRect(plot.col, plot.row);
  const t = 1 - left / 450;
  ctx.fillStyle = 'rgba(90, 160, 255, 0.9)';
  for (let i = 0; i < 8; i++) {
    const dx = ((i * 37) % 70) - 35;
    const dy = t * 40 + (i % 3) * 8;
    circle(ctx, r.x + r.w / 2 + dx, r.y + 10 + dy, 3);
  }
}

function drawFloaters(ctx, state) {
  const now = Date.now();
  state.floaters = state.floaters.filter((f) => f.until > now);
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const plot = plotAt(state, f.col, f.row);
    if (!plot) continue;
    const r = bedRect(plot.col, plot.row);
    const t = 1 - (f.until - now) / 1200;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, r.x + r.w / 2, r.y + 30 - t * 30);
  }
  ctx.textAlign = 'left';
}

// --------------------------------------------------------------- right panel

export function drawToolPanel(ctx, state) {
  const x = 1004, y = 72, w = 264, h = 340;
  panel(ctx, x, y, w, h, 'ALAT');
  TOOLS.forEach((tool, i) => {
    const ry = y + 34 + i * 52;
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3e8cf';
    roundRect(ctx, x + 8, ry - 4, w - 16, 46, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (tool.id === 'water') drawWateringCan(ctx, x + 32, ry + 18, 0.15, selected);
    else if (tool.id === 'seed') {
      leaf(ctx, x + 26, ry + 14, 18, -0.6, '#5da83c');
      leaf(ctx, x + 38, ry + 14, 18, 0.6, '#5da83c');
      ctx.fillStyle = '#e8c96a';
      circle(ctx, x + 32, ry + 26, 4);
    } else if (tool.id === 'harvest') {
      ctx.fillStyle = '#b07a3a';
      ctx.beginPath();
      ctx.moveTo(x + 18, ry + 14);
      ctx.lineTo(x + 46, ry + 14);
      ctx.lineTo(x + 42, ry + 28);
      ctx.lineTo(x + 22, ry + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8442e';
      circle(ctx, x + 26, ry + 12, 5);
      ctx.fillStyle = '#f08c1e';
      circle(ctx, x + 38, ry + 12, 5);
    } else {
      ctx.strokeStyle = selected ? '#b8860b' : '#8a7a5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 32, ry + 28);
      ctx.lineTo(x + 32, ry + 12);
      ctx.stroke();
      ctx.fillStyle = selected ? '#b8860b' : '#8a7a5e';
      ctx.beginPath();
      ctx.moveTo(x + 32, ry + 6);
      ctx.lineTo(x + 24, ry + 16);
      ctx.lineTo(x + 40, ry + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(tool.name + '  [' + tool.key + ']', x + 56, ry + 13);
    ctx.fillStyle = '#6b543a';
    ctx.font = '11px sans-serif';
    ctx.fillText(tool.hint, x + 56, ry + 30);
  });
  // Water tank.
  const ty = y + 252;
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('KENDI AIR  ' + state.water + '/' + WATER_MAX, x + 12, ty);
  ctx.fillStyle = '#d9e8f2';
  roundRect(ctx, x + 12, ty + 8, w - 24, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#3f8fd2';
  const fillW = (w - 24) * (state.water / WATER_MAX);
  if (fillW > 0) {
    roundRect(ctx, x + 12, ty + 8, fillW, 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = '#6b543a';
  ctx.font = '11px sans-serif';
  ctx.fillText('Klik sumur atau tekan R untuk isi ulang.', x + 12, ty + 40);
}

export function drawEndDay(ctx, state) {
  const x = 1004, y = 428, w = 264, h = 56;
  ctx.fillStyle = '#4c8a2e';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AKHIRI HARI  [Spasi]', x + w / 2, y + 35);
  ctx.textAlign = 'left';
  const c = counts(state);
  ctx.fillStyle = INK;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.planted + ' tanaman · ' + c.mature + ' matang · ' + c.thirsty + ' haus', x + w / 2, y + h + 18);
  ctx.textAlign = 'left';
}

export function drawLog(ctx, state) {
  const x = 1004, y = 516, w = 264, h = 132;
  panel(ctx, x, y, w, h, 'CATATAN KEBUN');
  ctx.fillStyle = '#4a3a28';
  ctx.font = '12px sans-serif';
  state.log.slice(-4).forEach((line, i) => {
    ctx.fillText('• ' + line, x + 12, y + 34 + i * 20, w - 24);
  });
  const s = season(state);
  const fav = CROPS.filter((c) => c.season === s.id);
  ctx.fillStyle = '#6b543a';
  ctx.font = '11px sans-serif';
  ctx.fillText('Bonus musim ini: ' + fav.map((c) => c.name).join(', ') + ' (x2).', x + 12, y + h - 10, w - 24);
}

// ------------------------------------------------------------------ overlays

// A gold pill at the bottom of the screen when a new season begins.
// It sits over the empty bottom strip, never over the beds.
export function drawSeasonBanner(ctx, state) {
  if (!state.banner) return;
  const left = state.banner.until - Date.now();
  if (left <= 0) { state.banner = null; return; }
  const alpha = left < 600 ? left / 600 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 460, h = 44, x = (CANVAS_W - w) / 2, y = 648;
  ctx.fillStyle = '#b8860b';
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff7d6';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.text, CANVAS_W / 2, y + 29);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 340, y = 130, w = 600, h = 460;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#4c8a2e';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEBUN MENTARI', x + w / 2, y + 78);
  ctx.fillStyle = INK;
  ctx.font = '17px sans-serif';
  ctx.fillText('Kebun empat musim: tanam, siram, panen — 28 hari.', x + w / 2, y + 112);
  ctx.textAlign = 'left';
  const lines = [
    '1. Pilih benih di panel kiri, klik bedeng kosong untuk menanam.',
    '2. Siram setiap hari — tanaman kering 2 hari akan layu.',
    '3. Panen saat MATANG. Tanaman musim favorit dibayar 2x lipat!',
    '4. Cabut gulma yang tumbuh semalam. Akhiri hari dengan Spasi.',
    '5. Bertahan 28 hari (4 musim) atau sampai 3 hati habis.',
  ];
  ctx.font = '15px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, x + 36, y + 158 + i * 30));
  ctx.fillStyle = '#4c8a2e';
  roundRect(ctx, x + 170, y + 330, 260, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MULAI BERKEBUN', x + w / 2, y + 363);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b543a';
  ctx.font = '12px sans-serif';
  ctx.fillText('Mouse + keyboard · tanpa suara wajib · main offline di browser', x + 36, y + 420);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(30, 25, 15, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 380, y = 120, w = 520, h = 480;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.stroke();
  const won = state.overReason === 'year';
  ctx.fillStyle = won ? '#4c8a2e' : '#b02818';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'PANEN TERAKHIR!' : 'KEBUN LAYU…', x + w / 2, y + 66);
  ctx.fillStyle = INK;
  ctx.font = '15px sans-serif';
  ctx.fillText(won ? 'Setahun penuh berlalu — kebunmu luar biasa!' : 'Tiga hati habis — tanaman butuh air & perhatian.', x + w / 2, y + 96);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SKOR AKHIR', x + w / 2, y + 148);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(score(state).toLocaleString('en-US'), x + w / 2, y + 210);
  ctx.fillStyle = INK;
  ctx.font = '16px sans-serif';
  const rows = [
    ['Koin terkumpul', state.earned + ''],
    ['Total panen', state.harvests + ' tanaman'],
    ['Hari dimainkan', Math.min(state.day, TOTAL_DAYS) + ' / ' + TOTAL_DAYS],
    ['Hati tersisa', state.hearts + ' / 3'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 250 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 60, ry);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(value, x + w - 60, ry);
    ctx.font = '16px sans-serif';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4c8a2e';
  roundRect(ctx, x + 130, y + 392, 260, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('MAIN LAGI  [Enter]', x + w / 2, y + 422);
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------------- main

export function drawScene(ctx, state) {
  drawBackground(ctx, state);
  drawTopBar(ctx, state);
  drawSeedShop(ctx, state);
  drawHarvestShelf(ctx, state);
  drawGarden(ctx, state);
  drawToolPanel(ctx, state);
  drawEndDay(ctx, state);
  drawLog(ctx, state);
  drawSeasonBanner(ctx, state);
  if (state.phase === 'title') drawTitleScreen(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}
