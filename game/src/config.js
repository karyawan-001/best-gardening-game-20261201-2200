// config.js — every tunable number of Kebun Mentari in one place.
// Canvas size, board layout, crops, seasons, economy and tools.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Garden board: 6 columns x 4 rows of beds.
export const COLS = 6;
export const ROWS = 4;
export const BED_W = 116;
export const BED_H = 104;
export const BED_GAP_X = 10;
export const BED_GAP_Y = 12;
export const GARDEN_X = 246;
export const GARDEN_Y = 92;

// One year is 4 seasons x 7 days.
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const START_COINS = 40;
export const START_HEARTS = 3;
export const WATER_MAX = 10;
export const SEASON_BONUS = 2;

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', short: 'SEMI', color: '#7ec850', dark: '#4c8a2e', sky: '#bfe8a8',
    grassMid: '#b5e39a', grassDeep: '#8fc96c', soil: '#8a5a33', soilDark: '#754a28', soilLine: '#754a28',
    path: '#d9b380', particle: { kind: 'petal', color: '#f7a8c4', count: 14 } },
  { id: 'panas', name: 'Musim Panas', short: 'PANAS', color: '#f2c230', dark: '#b8860b', sky: '#ffe9a8',
    grassMid: '#dcc96a', grassDeep: '#c2ab44', soil: '#9a6a3a', soilDark: '#7d5429', soilLine: '#7d5429',
    path: '#e0bd7e', particle: { kind: 'rays', color: '#ffd94a', count: 10 } },
  { id: 'gugur', name: 'Musim Gugur', short: 'GUGUR', color: '#e07830', dark: '#9c4a12', sky: '#ffd9b0',
    grassMid: '#d3a05e', grassDeep: '#bd8340', soil: '#7a4a28', soilDark: '#5f3820', soilLine: '#5f3820',
    path: '#cf9a5e', particle: { kind: 'leaf', color: '#e07830', count: 16 } },
  { id: 'dingin', name: 'Musim Dingin', short: 'DINGIN', color: '#7fb8d8', dark: '#3d6f8e', sky: '#dceef8',
    grassMid: '#c3d9d2', grassDeep: '#a7c2ba', soil: '#5f4630', soilDark: '#4a3524', soilLine: '#4a3524',
    path: '#c9b8a0', particle: { kind: 'snow', color: '#ffffff', count: 18 } },
];

// A planted seed has a small chance to be a golden plant: it pays 3x.
// The roll uses the state's seeded RNG, so replays stay deterministic.
export const GOLDEN_CHANCE = 0.08;
export const GOLDEN_MULT = 3;

// Crops: id, display name, favourite season, days to mature, seed cost,
// sell price, colours for every growth stage, and the fruit it bears.
export const CROPS = [
  {
    id: 'wortel', name: 'Wortel', season: 'semi', days: 2, cost: 5, sell: 12,
    leaf: '#5da83c', fruit: '#e07b28', fruitDark: '#b85c14', blurb: 'Cepat panen',
  },
  {
    id: 'stroberi', name: 'Stroberi', season: 'semi', days: 3, cost: 10, sell: 26,
    leaf: '#3f9142', fruit: '#e83a5a', fruitDark: '#b01e3c', blurb: 'Manis & laris',
  },
  {
    id: 'tomat', name: 'Tomat', season: 'panas', days: 3, cost: 8, sell: 22,
    leaf: '#4c9a3f', fruit: '#e8442e', fruitDark: '#b02818', blurb: 'Favorit panas',
  },
  {
    id: 'labu', name: 'Labu', season: 'gugur', days: 4, cost: 12, sell: 34,
    leaf: '#4a7d33', fruit: '#f08c1e', fruitDark: '#c96a08', blurb: 'Besar & mahal',
  },
  {
    id: 'kubis', name: 'Kubis Salju', season: 'dingin', days: 3, cost: 10, sell: 28,
    leaf: '#7fb069', fruit: '#cfe8d8', fruitDark: '#8fb8a0', blurb: 'Tahan dingin',
  },
  {
    id: 'matahari', name: 'Matahari', season: 'any', days: 1, cost: 3, sell: 8,
    leaf: '#4c8a2e', fruit: '#f7c948', fruitDark: '#8a5a19', blurb: 'Sehari jadi',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'seed', name: 'Benih', key: '1-6', hint: 'Pilih benih, klik bedeng kosong' },
  { id: 'water', name: 'Siram', key: 'Q', hint: 'Klik bedeng untuk menyiram' },
  { id: 'harvest', name: 'Panen', key: 'E', hint: 'Klik tanaman matang' },
  { id: 'shovel', name: 'Sekop', key: 'X', hint: 'Bersihkan tanaman layu' },
];

export function seasonOfDay(day) {
  const idx = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Growth stage of a crop: 0 seed, 1 sprout, 2 growing, 3 mature.
export function growthStage(crop, growth) {
  if (growth >= crop.days) return 3;
  if (growth <= 0) return 0;
  const frac = growth / crop.days;
  if (frac < 0.4) return 1;
  return 2;
}

export function sellPrice(crop, seasonId) {
  if (crop.season !== 'any' && crop.season === seasonId) return crop.sell * SEASON_BONUS;
  return crop.sell;
}
