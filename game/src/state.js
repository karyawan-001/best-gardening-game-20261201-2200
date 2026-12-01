// state.js — the garden's rules: planting, watering, growth, weeds,
// withering, harvest, seasons and the end of the year. No drawing here.

import {
  COLS, ROWS, TOTAL_DAYS, DAYS_PER_SEASON, START_COINS, START_HEARTS,
  WATER_MAX, GOLDEN_CHANCE, GOLDEN_MULT, CROPS, CROP_BY_ID, seasonOfDay, growthStage, sellPrice,
} from './config.js';
import { makeRng, chance, intBetween } from './random.js';

export function createState(seed = 7) {
  const plots = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      plots.push({ col, row, crop: null, growth: 0, moist: false, weed: false, withered: false, dryDays: 0, golden: false });
    }
  }
  return {
    seed,
    rng: makeRng(seed),
    phase: 'title', // title | play | over
    day: 1,
    coins: START_COINS,
    hearts: START_HEARTS,
    water: WATER_MAX,
    earned: 0,
    harvests: 0,
    harvested: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    seedsOwned: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    selectedCrop: 'wortel',
    tool: 'seed',
    plots,
    log: ['Selamat datang di Kebun Mentari!'],
    overReason: null,
    hover: null, // {col,row} under the mouse, or null
    splash: null, // {col,row,until} watering animation
    floaters: [], // {x,y,text,color,until} rising score popups
    sparkles: [], // {col,row,until} harvest sparkle bursts
    banner: null, // {text,until} season-change banner
  };
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function season(state) {
  return seasonOfDay(state.day);
}

export function score(state) {
  return state.earned + state.harvests * 5;
}

export function say(state, text) {
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
}

export function selectCrop(state, cropId) {
  if (!CROP_BY_ID[cropId]) return false;
  state.selectedCrop = cropId;
  state.tool = 'seed';
  return true;
}

export function selectTool(state, toolId) {
  state.tool = toolId;
  return true;
}

// Plant the selected seed on an empty bed. Seeds cost coins.
// A small seeded chance makes the plant golden: it pays 3x on harvest.
export function plantSeed(state, col, row) {
  const plot = plotAt(state, col, row);
  const crop = CROP_BY_ID[state.selectedCrop];
  if (!plot || !crop) return 'no-plot';
  if (plot.withered) { say(state, 'Bersihkan dulu tanaman layu dengan sekop.'); return 'withered'; }
  if (plot.crop) { say(state, 'Bedeng ini sudah ditanami.'); return 'occupied'; }
  if (state.coins < crop.cost) { say(state, 'Koin tidak cukup untuk ' + crop.name + '.'); return 'poor'; }
  state.coins -= crop.cost;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moist = false;
  plot.dryDays = 0;
  plot.golden = chance(state.rng, GOLDEN_CHANCE);
  if (plot.golden) say(state, 'Wah! Benih EMAS — ' + crop.name + ' ini dibayar 3x lipat!');
  else say(state, 'Menanam ' + crop.name + ' (' + crop.days + ' hari).');
  return 'ok';
}

// Water a planted bed. One unit of water per bed.
export function waterPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return 'no-plot';
  if (!plot.crop || plot.withered) { say(state, 'Tidak ada tanaman untuk disiram.'); return 'empty'; }
  if (plot.moist) { say(state, 'Bedeng ini sudah lembap.'); return 'wet'; }
  if (state.water <= 0) { say(state, 'Kendi kosong! Isi ulang di sumur (R).'); return 'dry-can'; }
  state.water -= 1;
  plot.moist = true;
  plot.dryDays = 0;
  state.splash = { col, row, until: Date.now() + 450 };
  return 'ok';
}

// Harvest a mature crop. A favourite-season crop pays double;
// a golden crop pays triple on top of that.
export function harvestPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.crop || plot.withered) return 'empty';
  const crop = CROP_BY_ID[plot.crop];
  if (growthStage(crop, plot.growth) < 3) { say(state, crop.name + ' belum matang.'); return 'young'; }
  let price = sellPrice(crop, season(state).id);
  const bonus = price > crop.sell;
  if (plot.golden) price *= GOLDEN_MULT;
  state.coins += price;
  state.earned += price;
  state.harvests += 1;
  state.harvested[crop.id] += 1;
  state.floaters.push({ col, row, text: '+' + price + ' koin', color: plot.golden ? '#ffd94a' : bonus ? '#f2c230' : '#ffffff', until: Date.now() + 1200 });
  state.sparkles.push({ col, row, until: Date.now() + 700 });
  if (plot.golden) say(state, 'Panen EMAS ' + crop.name + ' +' + price + ' koin (3x lipat!)');
  else say(state, 'Panen ' + crop.name + ' +' + price + ' koin' + (bonus ? ' (bonus musim x2!)' : '') + '.');
  plot.crop = null;
  plot.growth = 0;
  plot.moist = false;
  plot.weed = false;
  plot.dryDays = 0;
  plot.golden = false;
  return 'ok';
}

export function pullWeed(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.weed) return 'none';
  plot.weed = false;
  say(state, 'Gulma dicabut, tanaman bisa tumbuh lagi.');
  return 'ok';
}

// The shovel only clears withered plants.
export function clearPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.withered) return 'none';
  plot.withered = false;
  plot.crop = null;
  plot.growth = 0;
  plot.moist = false;
  plot.weed = false;
  plot.dryDays = 0;
  plot.golden = false;
  say(state, 'Bedeng dibersihkan, siap ditanami lagi.');
  return 'ok';
}

export function refillWater(state) {
  if (state.water >= WATER_MAX) return 'full';
  state.water = WATER_MAX;
  say(state, 'Kendi diisi penuh di sumur.');
  return 'ok';
}

// One click on a bed does whatever the selected tool does.
// Weeds are always pulled first, whatever tool is in hand.
export function clickPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return 'no-plot';
  if (plot.weed) return pullWeed(state, col, row);
  if (state.tool === 'seed') return plantSeed(state, col, row);
  if (state.tool === 'water') return waterPlot(state, col, row);
  if (state.tool === 'harvest') return harvestPlot(state, col, row);
  if (state.tool === 'shovel') return clearPlot(state, col, row);
  return 'none';
}

// Night falls: crops drink if watered, dry out if not, weeds creep in.
export function endDay(state) {
  if (state.phase !== 'play') return 'not-playing';
  const rng = state.rng;
  let witheredNow = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    const crop = CROP_BY_ID[plot.crop];
    const mature = growthStage(crop, plot.growth) >= 3;
    if (plot.moist) {
      // A weed chokes the plant: watered but no growth tonight.
      if (!plot.weed) plot.growth += 1;
      plot.moist = false;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        witheredNow += 1;
        if (mature) {
          state.hearts -= 1;
          say(state, crop.name + ' matang layu tanpa air! -1 hati.');
        }
      }
    }
  }
  // Fresh weeds creep onto planted beds overnight.
  const planted = state.plots.filter((p) => p.crop && !p.withered && !p.weed);
  const weedsTonight = intBetween(rng, 0, 2);
  for (let i = 0; i < weedsTonight && planted.length > 0; i++) {
    const target = planted[Math.floor(rng() * planted.length)];
    if (!target.weed) {
      target.weed = true;
      planted.splice(planted.indexOf(target), 1);
    }
  }
  if (witheredNow === 0 && weedsTonight === 0) say(state, 'Malam yang tenang, tanaman tumbuh subur.');
  else if (weedsTonight > 0) say(state, weedsTonight + ' gulma baru tumbuh semalam.');
  state.day += 1;
  if (state.hearts <= 0) {
    state.phase = 'over';
    state.overReason = 'hearts';
    return 'over';
  }
  if (state.day > TOTAL_DAYS) {
    state.phase = 'over';
    state.overReason = 'year';
    return 'over';
  }
  const s = season(state);
  if ((state.day - 1) % DAYS_PER_SEASON === 0) {
    say(state, 'Musim baru: ' + s.name + '!');
    state.banner = { text: 'MUSIM ' + s.short + ' TIBA!', until: Date.now() + 2600 };
  }
  return 'ok';
}

export function startGame(state) {
  state.phase = 'play';
  say(state, 'Hari 1, Musim Semi. Tanam benih pertamamu!');
}

export function counts(state) {
  let planted = 0;
  let mature = 0;
  let thirsty = 0;
  for (const p of state.plots) {
    if (!p.crop || p.withered) continue;
    planted += 1;
    const crop = CROP_BY_ID[p.crop];
    if (growthStage(crop, p.growth) >= 3) mature += 1;
    else if (!p.moist) thirsty += 1;
  }
  return { planted, mature, thirsty };
}
