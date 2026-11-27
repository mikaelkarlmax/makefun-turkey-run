// PARDON DENIED — A Turkey's Thanksgiving Breakout.
// config.js — every tunable number of the game in one place.
// The turkey "Pardon" runs 1,200 m from the farmyard coop to the free forest
// while farmer Gus chases from behind. 5 levels, each 240 m long.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const TOTAL_DISTANCE = 1200;
export const LEVEL_LENGTH = 240;
export const START_LIVES = 3;
export const GRAVITY = 2000;
export const JUMP_VELOCITY = -1050;
export const CORN_POINTS = 10;
export const COMBO_WINDOW = 4.0;
export const MAX_COMBO = 4;
export const BOOST_SECONDS = 5;
export const FARMER_START_GAP = 55;
export const FARMER_HIT_CLOSE = 14;
export const FARMER_IDLE_CLOSE = 0.9;
export const FARMER_ESCAPE_GAIN = 1.6;

// One palette + tuning set per level. The world scrolls faster and spawns
// hazards closer together as Pardon gets nearer to freedom.
export const LEVELS = [
  {
    name: 'FARMYARD',
    sub: 'Level 1 — the coop gate',
    sky: '#f7b267', skyTop: '#f4845f', ground: '#8a5a2b', grass: '#7fae4c',
    hill: '#e07a4e', barn: '#a63d2f', speed: 235, gapMin: 300, gapMax: 560,
    ovenChance: 0.16, knifeChance: 0.2, fenceChance: 0.32, hayChance: 0.32,
  },
  {
    name: 'CORNFIELD',
    sub: 'Level 2 — rows of gold',
    sky: '#ffd166', skyTop: '#f4a259', ground: '#7d5a24', grass: '#c9a227',
    hill: '#d9a441', barn: '#8c4a1f', speed: 260, gapMin: 280, gapMax: 520,
    ovenChance: 0.2, knifeChance: 0.24, fenceChance: 0.28, hayChance: 0.28,
  },
  {
    name: 'BARN',
    sub: 'Level 3 — the kitchen door',
    sky: '#e76f51', skyTop: '#c1442e', ground: '#5e3a1e', grass: '#9c6644',
    hill: '#b3543a', barn: '#7a2e1d', speed: 285, gapMin: 260, gapMax: 480,
    ovenChance: 0.3, knifeChance: 0.26, fenceChance: 0.22, hayChance: 0.22,
  },
  {
    name: 'FOREST',
    sub: 'Level 4 — the pines close in',
    sky: '#90be6d', skyTop: '#5a8f5a', ground: '#4a3520', grass: '#2f6b33',
    hill: '#3e7a44', barn: '#2c4a2e', speed: 310, gapMin: 240, gapMax: 440,
    ovenChance: 0.22, knifeChance: 0.3, fenceChance: 0.24, hayChance: 0.24,
  },
  {
    name: 'FREEDOM',
    sub: 'Level 5 — the last dash',
    sky: '#8ecae6', skyTop: '#219ebc', ground: '#6b4a26', grass: '#43aa8b',
    hill: '#57a773', barn: '#386641', speed: 335, gapMin: 220, gapMax: 400,
    ovenChance: 0.26, knifeChance: 0.32, fenceChance: 0.2, hayChance: 0.22,
  },
];

export const HAZARD_KINDS = ['oven', 'knife', 'fence', 'hay'];
export const PICKUP_KINDS = ['corn', 'feather', 'boots'];

export const PLAYER = {
  x: 300, w: 64, h: 74, minX: 90, maxX: 620,
  accel: 2600, maxSpeed: 330, friction: 2200,
};

export const BEST_KEY = 'pardon-denied-best';
