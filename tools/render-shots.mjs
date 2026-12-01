// render-shots.mjs — render the game's four screenshots with node-canvas.
// It imports the game's own render.js / shots.js (the same code the browser
// runs), draws each showcase state to a 1280x720 canvas and saves JPEGs.
// Usage: node tools/render-shots.mjs   (run from the repository root)

import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { createCanvas } = require('/home/hatch/workspace/makefun-bounty/canvas-env/node_modules/canvas');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'game', 'src');
const OUT = path.join(ROOT, 'screenshots');

const shots = JSON.parse(fs.readFileSync(path.join(ROOT, 'shots.json'), 'utf8'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kebun-shots-'));
for (const f of fs.readdirSync(SRC)) {
  fs.copyFileSync(path.join(SRC, f), path.join(tmp, f));
}
fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ type: 'module' }));

const { drawScene } = await import(pathToFileURL(path.join(tmp, 'render.js')).href);
const { buildShot } = await import(pathToFileURL(path.join(tmp, 'shots.js')).href);
const { CANVAS_W, CANVAS_H } = await import(pathToFileURL(path.join(tmp, 'config.js')).href);

fs.mkdirSync(OUT, { recursive: true });

for (const shot of shots) {
  const name = new URLSearchParams(shot.query.replace(/^\?/, '')).get('shot');
  const state = buildShot(name);
  const canvas = createCanvas(CANVAS_W, CANVAS_H);
  const ctx = canvas.getContext('2d');
  drawScene(ctx, state);
  let quality = 0.85;
  let buf = canvas.toBuffer('image/jpeg', { quality });
  while (buf.length > 262144 && quality > 0.5) {
    quality -= 0.1;
    buf = canvas.toBuffer('image/jpeg', { quality });
  }
  const outPath = path.join(OUT, shot.name);
  fs.writeFileSync(outPath, buf);
  console.log(`${shot.name}: ${buf.length} bytes, ${CANVAS_W}x${CANVAS_H}, quality ${quality.toFixed(2)}`);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log('done.');
