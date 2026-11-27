// main.js — the entry point: canvas setup, the fixed-timestep game loop,
// ?shot= staging for screenshots, sound wiring, best-score persistence and
// the screen-reader status line. Game rules live in world.js, drawing in
// render.js.
import { VIEW_W, VIEW_H, BEST_KEY } from './config.js';
import { PHASE, createWorld, startRun, stepWorld, togglePause, runTime } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

function parseSeed() {
  const raw = params.get('seed');
  const n = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isFinite(n)) return n >>> 0;
  return (Math.random() * 0xffffffff) >>> 0;
}

const seed = parseSeed();
const shotName = params.get('shot');
const world = createWorld(seed);
world.best = readBest();

function readBest() {
  try {
    const v = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(world.best)));
  } catch {
    // Best score is a nicety; a blocked localStorage must not break play.
  }
}

const sound = createSound();
const input = createInput(canvas, {
  onPointerDown() {
    sound.unlock();
    handleConfirm();
  },
});

function playEventSounds() {
  for (const ev of world.events) {
    if (ev === 'gobble') sound.gobble();
    else if (ev === 'jump') sound.jump();
    else if (ev === 'corn') sound.corn();
    else if (ev === 'feather') sound.feather();
    else if (ev === 'boots') sound.boots();
    else if (ev === 'squawk') sound.squawk();
    else if (ev === 'shield') sound.shield();
    else if (ev === 'levelup') sound.levelup();
    else if (ev === 'grabbed') sound.grabbed();
    else if (ev === 'caught') sound.caught();
    else if (ev === 'escaped') sound.escaped();
    else if (ev === 'ding') sound.ding();
  }
  world.events.length = 0;
}

function handleConfirm() {
  if (world.phase === PHASE.TITLE) {
    sound.unlock();
    startRun(world);
  } else if (world.phase === PHASE.CAUGHT || world.phase === PHASE.ESCAPED) {
    saveBest();
    startRun(world);
  }
}

function announce() {
  if (!statusEl) return;
  let msg = '';
  if (world.phase === PHASE.TITLE) {
    msg = `Pardon Denied, a turkey escape game. Best score ${Math.floor(world.best)}. Press Space to run 1,200 metres from farmer Gus to the forest.`;
  } else if (world.phase === PHASE.PLAYING) {
    msg = `Score ${Math.floor(world.score)}, distance ${Math.floor(world.distance)} of 1,200 metres, level ${world.level + 1}, ${world.lives} lives, combo times ${world.combo}. Farmer Gus is ${Math.floor(world.farmerGap)} metres behind.`;
  } else if (world.phase === PHASE.PAUSED) {
    msg = 'Paused. Press P to keep running.';
  } else if (world.phase === PHASE.CAUGHT) {
    msg = `Caught by farmer Gus. Score ${Math.floor(world.score)}, distance ${Math.floor(world.distance)} metres, time ${runTime(world)}. Press Space to run again.`;
  } else if (world.phase === PHASE.ESCAPED) {
    msg = `Escaped! Pardon reached the forest. Score ${Math.floor(world.score)}, ${world.corn} corn, time ${runTime(world)}, best combo times ${world.maxCombo}. Press Space to run again.`;
  }
  if (statusEl.textContent !== msg) statusEl.textContent = msg;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale);
  canvas.height = Math.round(VIEW_H * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

window.addEventListener('resize', resize);
resize();

// --- screenshot staging: ?shot=start|play|end freezes one real frame ---
const shotMode = shotName !== null;
if (shotMode) {
  stageShot(world, shotName);
  saveBest();
}

let paints = 0;
function paint() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  render(ctx, world);
  paints += 1;
  if (shotMode && paints >= 2) {
    window.__shotReady = true;
  }
}

// --- fixed-timestep loop (1/60 s), decoupled from paint rate ---
const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;
let announceTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const edges = input.consume();
      if (edges.pausePressed) togglePause(world);
      if (edges.confirmPressed || edges.jumpPressed) {
        if (world.phase === PHASE.TITLE || world.phase === PHASE.CAUGHT || world.phase === PHASE.ESCAPED) {
          sound.unlock();
          handleConfirm();
        }
      }
      if (world.phase === PHASE.PLAYING) {
        stepWorld(world, input, edges.jumpPressed, STEP);
        if (world.phase === PHASE.CAUGHT || world.phase === PHASE.ESCAPED) {
          world.best = Math.max(world.best, Math.floor(world.score));
          saveBest();
        }
        playEventSounds();
      } else {
        world.events.length = 0;
      }
    }
    announceTimer += elapsed;
    if (announceTimer > 0.5) {
      announceTimer = 0;
      announce();
    }
  }
  paint();
}

if (shotMode) {
  announce();
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}
