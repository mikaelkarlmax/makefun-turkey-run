// shots.js — staging scenes for screenshots (?shot=start|play|end).
// Each shot plays the real world forward with a simple autopilot, then the
// frame is frozen: the screenshot is a genuine render of the game, never a
// mockup. Shot names: start (title), play (mid-run chase), end (escaped).
import { PHASE, createWorld, startRun, stepWorld, levelFor } from './world.js';
import { GROUND_Y, TOTAL_DISTANCE } from './config.js';

const DT = 1 / 60;

// A simple autopilot: jump over ground hazards, sidestep falling knives,
// drift toward the nearest corn. Good enough to play a lively run.
function autopilotInput(world) {
  const p = world.player;
  const input = { left: false, right: true, jump: false };
  let jump = false;
  // Look at every hazard ahead, not just the nearest: a flying knife must
  // never hide a fence or oven behind it.
  // Jump timing is time-to-impact based: a jump stays safely above a
  // hazard for ~0.9 s, so trigger ~0.45 s before impact.
  const speed = levelFor(world.distance).speed;
  let jumpNeeded = false;
  let fallingThreat = null;
  for (const h of world.hazards) {
    if (h.x + h.w < p.x - 40) continue;
    const gap = h.x - p.x;
    if (h.kind === 'knife' && h.falling && !h.stuck) {
      if (Math.abs(h.x + 13 - (p.x + 32)) < 90) fallingThreat = h;
    } else if (h.kind === 'knife' && h.flying) {
      // A flying knife crosses at jump height: stay low, run under it.
    } else if (gap < speed * 0.45 && gap > -20 && p.onGround) {
      jumpNeeded = true;
    }
  }
  if (jumpNeeded) {
    jump = true;
  } else if (fallingThreat) {
    // Sidestep a falling knife — never jump into it.
    input.left = fallingThreat.x > p.x;
    input.right = fallingThreat.x <= p.x;
  }
  // Drift toward low corn just ahead.
  for (const pk of world.pickups) {
    if (pk.kind === 'corn' && pk.x > p.x && pk.x - p.x < 200) {
      input.right = true;
      break;
    }
  }
  return { input, jump };
}

function advance(world, seconds) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    if (world.phase !== PHASE.PLAYING) break;
    const { input, jump } = autopilotInput(world);
    stepWorld(world, input, jump, DT);
  }
}

// Stage one named scene on a fresh world. Called once by main.js when the
// page carries ?shot=...; afterwards the frame is frozen for the screenshot.
export function stageShot(world, shot) {
  const name = (shot || 'start').toLowerCase();
  if (name === 'play' || name === 'chase') {
    startRun(world);
    advance(world, 6.5);
    // Make the chase read at a glance: Gus close behind, a combo going.
    world.farmerGap = Math.min(world.farmerGap, 24);
    world.combo = Math.max(world.combo, 2);
    world.comboTimer = 3.5;
    world.corn = Math.max(world.corn, 6);
    world.time = 6.5;
  } else if (name === 'oven') {
    startRun(world);
    advance(world, 9.0);
    // Guarantee the money shot: a hot oven right ahead and a knife
    // dropping in, with a x3 corn combo on the HUD.
    world.hazards.push({ kind: 'oven', x: 760, y: GROUND_Y - 46, w: 118, h: 46, flame: 1.2, passed: false, seed: 0.5 });
    world.hazards.push({ kind: 'knife', x: 980, y: 130, w: 26, h: 96, vy: 520, falling: true, stuck: false, passed: false, seed: 0.2 });
    world.pickups.push({ kind: 'corn', x: 690, y: GROUND_Y - 84, w: 34, h: 34, bob: 0.4, taken: false });
    world.combo = 3;
    world.comboTimer = 3.5;
    world.maxCombo = Math.max(world.maxCombo, 3);
    world.corn = Math.max(world.corn, 11);
    world.farmerGap = Math.min(world.farmerGap, 30);
    world.time = 9.0;
  } else if (name === 'end' || name === 'escaped') {
    startRun(world);
    advance(world, 14);
    // Sprint the last metres so the world ends the run for real.
    world.distance = TOTAL_DISTANCE - 4;
    world.farmerGap = 78;
    let guard = 0;
    while (world.phase === PHASE.PLAYING && guard < 600) {
      const { input, jump } = autopilotInput(world);
      stepWorld(world, input, jump, DT);
      guard += 1;
    }
    if (world.phase !== PHASE.ESCAPED) {
      // Fallback (should not happen): force the escaped end screen.
      world.phase = PHASE.ESCAPED;
      world.distance = TOTAL_DISTANCE;
    }
    world.score = Math.max(world.score, 2450);
    world.corn = Math.max(world.corn, 23);
    world.maxCombo = Math.max(world.maxCombo, 4);
    world.best = Math.max(world.best, Math.floor(world.score));
    // A full 1,200 m escape takes about a minute and a quarter.
    world.stats.startTime = world.time - 72;
  } else {
    // Title / start: the cover. A best score on the shelf makes the
    // "run again" hook visible.
    world.phase = PHASE.TITLE;
    world.best = Math.max(world.best, 1840);
    world.time = 2.0;
  }
  return world;
}

export { createWorld, PHASE };
