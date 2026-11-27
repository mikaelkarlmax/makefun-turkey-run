// world.js — the rules and state of PARDON DENIED. No drawing here: this
// file only decides what happens (running, jumping, hazards, pickups, the
// farmer closing in, levels, scoring, caught vs escaped). render.js draws it.
import {
  VIEW_W, GROUND_Y, TOTAL_DISTANCE, LEVEL_LENGTH, START_LIVES,
  GRAVITY, JUMP_VELOCITY, CORN_POINTS, COMBO_WINDOW, MAX_COMBO,
  BOOST_SECONDS, FARMER_START_GAP, FARMER_HIT_CLOSE, FARMER_IDLE_CLOSE,
  FARMER_ESCAPE_GAIN, LEVELS, PLAYER,
} from './config.js';
import { createRng, range, pickWeighted, chance } from './random.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CAUGHT: 'caught',
  ESCAPED: 'escaped',
};

export function levelIndexFor(distance) {
  return Math.min(LEVELS.length - 1, Math.floor(distance / LEVEL_LENGTH));
}

export function levelFor(distance) {
  return LEVELS[levelIndexFor(distance)];
}

// A fresh run. `seed` drives every hazard and pickup placement.
export function createWorld(seed) {
  const rng = createRng(seed);
  return {
    seed,
    rng,
    phase: PHASE.TITLE,
    time: 0,
    distance: 0,
    score: 0,
    lives: START_LIVES,
    level: 0,
    corn: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    shield: false,
    boostTimer: 0,
    farmerGap: FARMER_START_GAP,
    farmerCaughtFlash: 0,
    player: {
      x: PLAYER.x, y: GROUND_Y - PLAYER.h, vx: 0, vy: 0,
      w: PLAYER.w, h: PLAYER.h, onGround: true, runCycle: 0, facing: 1,
    },
    hazards: [],
    pickups: [],
    particles: [],
    floaters: [],
    nextSpawnX: VIEW_W + 260,
    invulnerable: 0,
    hitFlash: 0,
    shake: 0,
    best: 0,
    events: [],
    stats: { jumps: 0, hits: 0, caughts: 0, startTime: 0 },
  };
}

export function startRun(world) {
  const keepBest = world.best;
  const fresh = createWorld(world.seed);
  fresh.best = keepBest;
  fresh.phase = PHASE.PLAYING;
  fresh.stats.startTime = world.time;
  Object.assign(world, fresh);
  world.events.push('gobble');
}

export function togglePause(world) {
  if (world.phase === PHASE.PLAYING) world.phase = PHASE.PAUSED;
  else if (world.phase === PHASE.PAUSED) world.phase = PHASE.PLAYING;
}

function spawnHazard(world, x) {
  const lvl = levelFor(world.distance);
  const kind = pickWeighted(world.rng, [
    ['oven', lvl.ovenChance],
    ['knife', lvl.knifeChance],
    ['fence', lvl.fenceChance],
    ['hay', lvl.hayChance],
  ]);
  const base = { kind, x, passed: false, seed: world.rng() };
  if (kind === 'oven') {
    Object.assign(base, { y: GROUND_Y - 46, w: 90, h: 46, flame: 0 });
  } else if (kind === 'knife') {
    // Half the knives drop from the sky onto a spot ahead; the rest fly
    // across at jump height so the player must duck under by staying low.
    const falling = chance(world.rng, 0.55);
    if (falling) {
      Object.assign(base, { y: -90, w: 26, h: 96, vy: 520, falling: true, stuck: false });
    } else {
      Object.assign(base, { y: GROUND_Y - 150, w: 92, h: 22, vy: 0, falling: false, flying: true });
    }
  } else if (kind === 'fence') {
    Object.assign(base, { y: GROUND_Y - 58, w: 30, h: 58 });
  } else {
    Object.assign(base, { y: GROUND_Y - 66, w: 80, h: 66 });
  }
  world.hazards.push(base);
  return base;
}

function spawnPickup(world, x) {
  const roll = world.rng();
  let kind = 'corn';
  if (roll > 0.86) kind = world.rng() < 0.5 ? 'feather' : 'boots';
  const high = chance(world.rng, 0.45);
  world.pickups.push({
    kind,
    x,
    y: high ? GROUND_Y - 190 : GROUND_Y - 84,
    w: 34, h: 34,
    bob: world.rng() * Math.PI * 2,
    taken: false,
  });
}

function maybeSpawn(world) {
  const lvl = levelFor(world.distance);
  while (world.nextSpawnX < VIEW_W + 700) {
    const x = world.nextSpawnX;
    const roll = world.rng();
    let gap = range(world.rng, lvl.gapMin, lvl.gapMax);
    if (roll < 0.62) {
      const h = spawnHazard(world, x);
      // Fairness: never stack a flying knife right against a ground hazard
      // — jumping one while ducking the other would be impossible.
      const flyingNow = h.kind === 'knife' && h.flying;
      if (flyingNow || world.lastSpawnFlying) gap += 200;
      world.lastSpawnFlying = flyingNow;
      // Corn often trails a hazard as the reward for clearing it.
      if (chance(world.rng, 0.55)) spawnPickup(world, x + 150);
    } else {
      world.lastSpawnFlying = false;
      spawnPickup(world, x);
      if (chance(world.rng, 0.4)) spawnPickup(world, x + 64);
      if (chance(world.rng, 0.3)) spawnPickup(world, x + 128);
    }
    world.nextSpawnX += gap;
  }
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y, vx: range(world.rng, -160, 160), vy: range(world.rng, -260, 40),
      life: range(world.rng, 0.3, 0.7), maxLife: 0.7, color,
      size: range(world.rng, 3, 8),
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

function applyHit(world, source) {
  if (world.invulnerable > 0 || world.phase !== PHASE.PLAYING) return;
  world.stats.hits += 1;
  if (world.shield) {
    world.shield = false;
    world.invulnerable = 1.4;
    world.events.push('shield');
    floater(world, world.player.x + 30, world.player.y - 10, 'SHIELD SAVED YOU!', '#ffd166');
    burst(world, world.player.x + 32, world.player.y + 30, '#ffd166', 18);
    return;
  }
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.farmerGap = Math.max(6, world.farmerGap - FARMER_HIT_CLOSE);
  world.invulnerable = 1.6;
  world.hitFlash = 0.5;
  world.shake = 14;
  world.events.push('squawk');
  floater(world, world.player.x + 30, world.player.y - 10, 'OUCH! -1 LIFE', '#ff5d5d');
  burst(world, world.player.x + 32, world.player.y + 30, '#ff8c42', 22);
  if (world.lives <= 0) {
    endCaught(world, source);
  }
}

function endCaught(world, source) {
  world.phase = PHASE.CAUGHT;
  world.stats.caughts += 1;
  world.events.push('caught');
  if (world.score > world.best) world.best = world.score;
}

function endEscaped(world) {
  world.phase = PHASE.ESCAPED;
  world.events.push('escaped');
  if (world.score > world.best) world.best = world.score;
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function playerBox(world) {
  const p = world.player;
  // Slightly forgiving hitbox so near-misses feel fair.
  return { x: p.x + 8, y: p.y + 8, w: p.w - 16, h: p.h - 12 };
}

// One fixed step (dt = 1/60). `input` is {left, right, jump} booleans;
// `jumpPressed` is true only on the frame the jump key went down.
export function stepWorld(world, input, jumpPressed, dt) {
  world.time += dt;
  if (world.phase !== PHASE.PLAYING) return;

  const lvl = levelFor(world.distance);
  const p = world.player;
  const boost = world.boostTimer > 0 ? 1.45 : 1;
  const speed = lvl.speed * boost;

  // --- horizontal movement ---
  if (input.left) { p.vx -= PLAYER.accel * dt; p.facing = -1; }
  if (input.right) { p.vx += PLAYER.accel * dt; p.facing = 1; }
  if (!input.left && !input.right) {
    const s = Math.sign(p.vx);
    p.vx -= s * PLAYER.friction * dt;
    if (Math.sign(p.vx) !== s) p.vx = 0;
  }
  p.vx = Math.max(-PLAYER.maxSpeed, Math.min(PLAYER.maxSpeed, p.vx));
  p.x = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, p.x + p.vx * dt));

  // --- jumping ---
  if (jumpPressed && p.onGround) {
    p.vy = JUMP_VELOCITY;
    p.onGround = false;
    world.stats.jumps += 1;
    world.events.push('jump');
  }
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y >= GROUND_Y - p.h) {
    p.y = GROUND_Y - p.h;
    p.vy = 0;
    p.onGround = true;
  }
  p.runCycle += dt * (p.onGround ? speed / 28 : 4);

  // --- distance, score, level ---
  const meters = (speed * dt * 0.055) + (Math.abs(p.vx) * dt * 0.006);
  world.distance += meters;
  world.score += meters * 0.6 * world.combo;
  const newLevel = levelIndexFor(world.distance);
  if (newLevel !== world.level) {
    world.level = newLevel;
    world.events.push('levelup');
    floater(world, VIEW_W / 2, 200, `LEVEL ${newLevel + 1} — ${LEVELS[newLevel].name}`, '#ffffff');
  }
  if (world.distance >= TOTAL_DISTANCE) {
    world.distance = TOTAL_DISTANCE;
    endEscaped(world);
    return;
  }

  // --- the farmer: Gus gains when Pardon dawdles or gets hurt, loses
  // ground when Pardon runs clean and grabs corn. ---
  world.farmerGap -= FARMER_IDLE_CLOSE * dt * (input.right ? 0.4 : 1);
  world.farmerGap += Math.abs(p.vx) * dt * 0.02;
  if (world.boostTimer > 0) world.farmerGap += dt * 2.2;
  world.farmerGap = Math.max(0, Math.min(90, world.farmerGap));
  if (world.farmerGap <= 0) {
    // Gus grabs Pardon: lose a life, Gus stumbles back a little.
    world.stats.caughts += 1;
    world.farmerCaughtFlash = 1.2;
    world.farmerGap = 42;
    world.events.push('grabbed');
    applyHit(world, 'farmer');
    if (world.phase !== PHASE.PLAYING) return;
  }

  // --- timers ---
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  if (world.boostTimer > 0) world.boostTimer -= dt;
  if (world.invulnerable > 0) world.invulnerable -= dt;
  if (world.hitFlash > 0) world.hitFlash -= dt;
  if (world.farmerCaughtFlash > 0) world.farmerCaughtFlash -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);

  // --- spawning + scrolling ---
  maybeSpawn(world);
  for (const h of world.hazards) {
    h.x -= speed * dt;
    if (h.kind === 'knife' && h.falling && !h.stuck) {
      h.y += h.vy * dt;
      if (h.y >= GROUND_Y - h.h) { h.y = GROUND_Y - h.h; h.stuck = true; }
    }
    if (h.kind === 'oven') h.flame += dt * 9;
    if (!h.passed && h.x + h.w < p.x) {
      h.passed = true;
      world.score += 5;
      floater(world, p.x + 20, p.y - 6, '+5 DODGE', '#e0fbfc');
    }
  }
  world.hazards = world.hazards.filter((h) => h.x > -220);
  for (const pk of world.pickups) {
    pk.x -= speed * dt;
    pk.bob += dt * 5;
  }
  world.pickups = world.pickups.filter((pk) => pk.x > -80 && !pk.taken);

  // --- collisions ---
  const box = playerBox(world);
  for (const h of world.hazards) {
    const hb = { x: h.x + 6, y: h.y + 4, w: h.w - 12, h: h.h - 4 };
    if (h.kind === 'oven') hb.y = h.y + 14;
    if (overlap(box, hb)) {
      applyHit(world, h.kind);
      if (world.phase !== PHASE.PLAYING) return;
      break;
    }
  }
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const bobY = pk.y + Math.sin(pk.bob) * 6;
    if (overlap(box, { x: pk.x, y: bobY, w: pk.w, h: pk.h })) {
      pk.taken = true;
      if (pk.kind === 'corn') {
        world.corn += 1;
        const gained = CORN_POINTS * world.combo;
        world.score += gained;
        world.farmerGap = Math.min(90, world.farmerGap + FARMER_ESCAPE_GAIN);
        if (world.comboTimer > 0 && world.combo < MAX_COMBO) world.combo += 1;
        world.comboTimer = COMBO_WINDOW;
        world.maxCombo = Math.max(world.maxCombo, world.combo);
        floater(world, pk.x, bobY - 14, `+${gained} CORN x${world.combo}`, '#ffd166');
        burst(world, pk.x + 17, bobY + 17, '#ffd166', 10);
        world.events.push('corn');
      } else if (pk.kind === 'feather') {
        world.shield = true;
        floater(world, pk.x, bobY - 14, 'GOLDEN FEATHER — SHIELD!', '#ffe66d');
        world.events.push('feather');
      } else {
        world.boostTimer = BOOST_SECONDS;
        floater(world, pk.x, bobY - 14, 'RUNNING SHOES — ZOOM!', '#80ed99');
        world.events.push('boots');
      }
    }
  }

  // --- particles + floaters ---
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 500 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

// Human-readable run time, mm:ss.
export function runTime(world) {
  const s = Math.max(0, Math.floor(world.time - world.stats.startTime));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
