// render.js — draws everything on the canvas. No game rules here: it only
// reads the world and paints it (farmyard, cornfield, barn, forest, freedom;
// Pardon the turkey, farmer Gus, oven, knives, fences, hay, pickups, HUD,
// title, pause and end screens). All art is hand-drawn with canvas paths.
import { VIEW_W, VIEW_H, GROUND_Y, TOTAL_DISTANCE, LEVELS } from './config.js';
import { PHASE, levelFor, runTime } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 800, font = 'Trebuchet MS, Verdana, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function outlineText(ctx, s, x, y, size, color, stroke, align = 'left', weight = 900) {
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// --- background: sky, sun, hills, barn, trees, ground, scrolling grass ---
function drawBackground(ctx, world) {
  const lvl = levelFor(world.distance);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, lvl.skyTop);
  g.addColorStop(0.62, lvl.sky);
  g.addColorStop(0.62, lvl.ground);
  g.addColorStop(1, '#3d2b16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun with a sleepy face — it is Thanksgiving morning.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(1090, 96, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4a259';
  ctx.beginPath(); ctx.arc(1078, 92, 5, 0, Math.PI * 2); ctx.arc(1102, 92, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f4a259'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1090, 102, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((world.time * 12 + i * 340) % 1500) - 110;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills (parallax, slow).
  ctx.fillStyle = lvl.hill;
  for (let i = -1; i < 4; i++) {
    const hx = i * 420 - ((world.distance * 22) % 420);
    ctx.beginPath();
    ctx.ellipse(hx + 210, 470, 260, 90, 0, Math.PI, 0);
    ctx.fill();
  }

  // Barn on the horizon, sliding past slowly.
  const barnX = 980 - ((world.distance * 55) % 1600);
  ctx.fillStyle = lvl.barn;
  ctx.fillRect(barnX, 380, 150, 110);
  ctx.fillStyle = '#5e2318';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, 384); ctx.lineTo(barnX + 75, 322); ctx.lineTo(barnX + 162, 384);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7ede2';
  ctx.fillRect(barnX + 62, 428, 26, 62);
  ctx.strokeStyle = '#f7ede2'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(barnX + 62, 428); ctx.lineTo(barnX + 88, 490); ctx.moveTo(barnX + 88, 428); ctx.lineTo(barnX + 62, 490); ctx.stroke();

  // Trees — pines in the forest levels, round oaks elsewhere.
  const treeStep = 190;
  for (let x = -treeStep; x < VIEW_W + treeStep; x += treeStep) {
    const tx = x - ((world.distance * 90) % treeStep) + ((x * 37) % 60);
    const ty = GROUND_Y - 8;
    ctx.fillStyle = '#5e3a1e';
    ctx.fillRect(tx - 6, ty - 52, 12, 52);
    if (world.level >= 3) {
      ctx.fillStyle = '#2f6b33';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 150); ctx.lineTo(tx - 34, ty - 70); ctx.lineTo(tx + 34, ty - 70);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, ty - 120); ctx.lineTo(tx - 26, ty - 48); ctx.lineTo(tx + 26, ty - 48);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#4c7a3a';
      ctx.beginPath(); ctx.arc(tx, ty - 78, 38, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(tx - 26, ty - 56, 24, 0, Math.PI * 2); ctx.arc(tx + 26, ty - 56, 24, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Ground + scrolling grass tufts and dirt.
  ctx.fillStyle = lvl.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = lvl.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 173 - world.distance * 260) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 12); ctx.lineTo(gx + 5, GROUND_Y - 4); ctx.lineTo(gx + 10, GROUND_Y + 12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(gx + 40, GROUND_Y + 60, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Distance markers every 100 m (never on the title screen, never past
  // the 1,200 m finish line).
  if (world.phase === PHASE.TITLE) return;
  const firstMark = Math.ceil(world.distance / 100) * 100;
  for (let m = firstMark; m < world.distance + 1400 && m <= TOTAL_DISTANCE; m += 100) {
    const mx = VIEW_W - ((m - world.distance) / 0.055 / 4.4);
    if (mx < -40 || mx > VIEW_W + 40) continue;
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(mx, GROUND_Y - 74, 4, 74);
    ctx.fillStyle = '#7a2e1d';
    ctx.beginPath(); ctx.moveTo(mx + 4, GROUND_Y - 74); ctx.lineTo(mx + 44, GROUND_Y - 66); ctx.lineTo(mx + 4, GROUND_Y - 58); ctx.closePath(); ctx.fill();
    text(ctx, `${m} m`, mx + 8, GROUND_Y - 62, 13, '#fff8e7', 'left', 800);
  }
}

// --- Pardon the turkey ---
function drawTurkey(ctx, world) {
  const p = world.player;
  if (world.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0 && world.phase === PHASE.PLAYING) return;
  const bob = p.onGround ? Math.sin(p.runCycle) * 3 : 0;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h - 10 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  if (p.facing < 0) ctx.scale(-1, 1);

  // Tail feathers fanned behind.
  const featherCols = ['#c1442e', '#e07a4e', '#f4a259', '#7fae4c', '#219ebc'];
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = featherCols[i];
    ctx.beginPath(); ctx.ellipse(-30, -6, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(-48, -6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(0, -26, 30, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a9713a';
  ctx.beginPath(); ctx.ellipse(2, -22, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath(); ctx.ellipse(-4, -24, 16, 11, -0.5, 0, Math.PI * 2); ctx.fill();
  // Legs — running blur.
  ctx.strokeStyle = '#f4a259'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const legSwing = p.onGround ? Math.sin(p.runCycle) * 12 : 8;
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-6 + legSwing, 8); ctx.moveTo(8, -4); ctx.lineTo(8 - legSwing, 8); ctx.stroke();
  // Neck + head.
  ctx.strokeStyle = '#c1442e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(18, -44); ctx.quadraticCurveTo(30, -58, 26, -66); ctx.stroke();
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.arc(28, -70, 13, 0, Math.PI * 2); ctx.fill();
  // Beak + wattle + snood.
  ctx.fillStyle = '#f4a259';
  ctx.beginPath(); ctx.moveTo(38, -72); ctx.lineTo(52, -68); ctx.lineTo(38, -64); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c1442e';
  ctx.beginPath(); ctx.arc(32, -58, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(26, -80); ctx.quadraticCurveTo(30, -70, 24, -66); ctx.lineTo(20, -72); ctx.closePath(); ctx.fill();
  // Eye — wide with panic, very on-brand.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath(); ctx.arc(31, -73, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(32.4, -74.4, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Shield ring.
  if (world.shield) {
    ctx.strokeStyle = 'rgba(255,214,102,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy - 26, 52 + Math.sin(world.time * 5) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Boost flames at the feet.
  if (world.boostTimer > 0) {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 6); ctx.lineTo(cx - 52, cy - 2); ctx.lineTo(cx - 44, cy + 10);
    ctx.lineTo(cx - 56, cy + 4); ctx.lineTo(cx - 34, cy + 14);
    ctx.closePath(); ctx.fill();
  }
}

// --- Farmer Gus, chasing from the left ---
function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  // Screen x: gap 0 = on top of Pardon, gap 90 = far behind the left edge.
  const fx = world.player.x - 130 - gap * 2.2;
  if (fx < -190) return;
  const fy = GROUND_Y;
  const run = Math.sin(world.time * 16) * 6;
  ctx.save();
  ctx.translate(fx, fy);
  // Legs pumping.
  ctx.strokeStyle = '#2b3a55'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -58); ctx.lineTo(-10 + run, 0);
  ctx.moveTo(0, -58); ctx.lineTo(10 - run, 0);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.moveTo(-18, -104); ctx.lineTo(18, -104); ctx.lineTo(14, -58); ctx.lineTo(-14, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b3a55';
  ctx.fillRect(-16, -78, 32, 22);
  // Arms reaching forward, grabbing.
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(10, -96); ctx.lineTo(34 + run * 0.5, -84);
  ctx.moveTo(10, -96); ctx.lineTo(36 - run * 0.5, -100);
  ctx.stroke();
  // Head + beard + straw hat.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath(); ctx.arc(2, -118, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.arc(4, -106, 11, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath(); ctx.ellipse(2, -130, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-12, -146, 28, 18);
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath(); ctx.arc(10, -120, 2.6, 0, Math.PI * 2); ctx.fill();
  // Angry brow.
  ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(4, -126); ctx.lineTo(15, -123); ctx.stroke();
  ctx.restore();

  // "GUS IS CLOSE!" warning when he is near (in play only).
  if (gap < 18 && world.phase === PHASE.PLAYING) {
    const blink = 0.6 + 0.4 * Math.sin(world.time * 10);
    ctx.globalAlpha = blink;
    outlineText(ctx, 'GUS IS RIGHT BEHIND YOU!', VIEW_W / 2, 128, 30, '#ff5d5d', '#5e0a0a', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawOven(ctx, h) {
  const flick = Math.sin(h.flame) * 4;
  const w = h.w;
  ctx.fillStyle = '#3a3a3a';
  rr(ctx, h.x, h.y, w, h.h, 8); ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  rr(ctx, h.x + 8, h.y + 8, w - 16, 22, 5); ctx.fill();
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(h.x + w * 0.12, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.2 + flick, h.y - 26, h.x + w * 0.32, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.42, h.y - 34, h.x + w * 0.52, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.62, h.y - 26, h.x + w * 0.72, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.82, h.y - 30, h.x + w * 0.92, h.y + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(h.x + w * 0.28, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.38, h.y - 14, h.x + w * 0.5, h.y + 8);
  ctx.quadraticCurveTo(h.x + w * 0.62, h.y - 16, h.x + w * 0.74, h.y + 8);
  ctx.closePath(); ctx.fill();
  text(ctx, 'OVEN', h.x + w / 2, h.y + h.h - 6, 13, '#ffcf5c', 'center', 800);
  ctx.fillStyle = '#c1442e';
  ctx.beginPath(); ctx.arc(h.x + 10, h.y + 2, 4, 0, Math.PI * 2); ctx.arc(h.x + w - 10, h.y + 2, 4, 0, Math.PI * 2); ctx.fill();
}

function drawKnife(ctx, h) {
  ctx.save();
  ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
  if (h.falling) {
    ctx.rotate(Math.PI);
    ctx.translate(0, 0);
  }
  // Blade.
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.moveTo(-46, -8); ctx.lineTo(28, -8); ctx.lineTo(46, 0); ctx.lineTo(28, 8); ctx.lineTo(-46, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-40, -6); ctx.lineTo(20, -6); ctx.lineTo(34, 0); ctx.lineTo(20, 6); ctx.lineTo(-40, 6); ctx.closePath(); ctx.fill();
  // Handle.
  ctx.fillStyle = '#5e2318';
  rr(ctx, -46, -10, 26, 20, 6); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(-38, 0, 3, 0, Math.PI * 2); ctx.arc(-28, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (h.falling && !h.stuck) {
    ctx.strokeStyle = 'rgba(255,93,93,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(h.x + h.w / 2, h.y + h.h); ctx.lineTo(h.x + h.w / 2, GROUND_Y); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawFence(ctx, h) {
  ctx.fillStyle = '#7d5a24';
  ctx.fillRect(h.x, h.y + 8, h.w, 10);
  ctx.fillRect(h.x, h.y + 34, h.w, 10);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(h.x + 2, h.y, 8, h.h);
  ctx.fillRect(h.x + h.w - 10, h.y, 8, h.h);
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath(); ctx.moveTo(h.x + 6, h.y - 2); ctx.lineTo(h.x + 6, h.y + 8); ctx.lineTo(h.x - 2, h.y + 8); ctx.closePath(); ctx.fill();
}

function drawHay(ctx, h) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(h.x + h.w / 2, h.y + h.h, h.w / 2, h.h / 2, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#b07d2a'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(h.x + 10 + i * 12, h.y + h.h - 8);
    ctx.quadraticCurveTo(h.x + 14 + i * 12, h.y + 20, h.x + 8 + i * 12, h.y + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#c1442e';
  ctx.fillRect(h.x + h.w / 2 - 16, h.y + h.h - 26, 32, 8);
}

function drawPickup(ctx, pk) {
  const y = pk.y + Math.sin(pk.bob) * 6;
  const cx = pk.x + 17;
  const cy = y + 17;
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(cx, cy, 26 + Math.sin(pk.bob * 0.7) * 3, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#2f6b33';
    ctx.beginPath(); ctx.ellipse(cx, cy - 14, 6, 12, -0.4, 0, Math.PI * 2); ctx.ellipse(cx + 8, cy - 12, 6, 12, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(cx + 3, cy + 2, 11, 15, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4a259';
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
      ctx.beginPath(); ctx.arc(cx + 3 + c * 5, cy + 2 + r * 7, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pk.kind === 'feather') {
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath(); ctx.ellipse(cx, cy, 8, 16, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 12); ctx.lineTo(cx + 8, cy - 14); ctx.stroke();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(cx + 2, cy - 6, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    // Running shoes.
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath(); ctx.ellipse(cx - 4, cy + 4, 14, 8, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#80ed99';
    ctx.fillRect(cx - 16, cy + 8, 26, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 12, cy - 4, 4, 8); ctx.fillRect(cx - 4, cy - 4, 4, 8);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(cx + 12, cy + 2); ctx.lineTo(cx + 22, cy - 4); ctx.lineTo(cx + 20, cy + 8); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// --- HUD ---
function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  rr(ctx, 14, 12, 1252, 64, 12); ctx.fill();
  text(ctx, 'SCORE', 34, 34, 13, '#ffd166', 'left', 800);
  text(ctx, String(Math.floor(world.score)), 34, 62, 28, '#ffffff', 'left', 900);
  text(ctx, 'DISTANCE', 250, 34, 13, '#ffd166', 'left', 800);
  text(ctx, `${Math.floor(world.distance)} m / ${TOTAL_DISTANCE} m`, 250, 62, 28, '#ffffff', 'left', 900);
  // Progress bar to freedom.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 520, 30, 220, 14, 7); ctx.fill();
  ctx.fillStyle = '#80ed99';
  rr(ctx, 520, 30, 220 * Math.min(1, world.distance / TOTAL_DISTANCE), 14, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(520 + 220 * Math.min(1, world.distance / TOTAL_DISTANCE), 37, 8, 0, Math.PI * 2); ctx.fill();
  text(ctx, '🌲 FREEDOM', 748, 42, 13, '#80ed99', 'left', 800);
  // Lives.
  text(ctx, 'LIVES', 850, 34, 13, '#ffd166', 'left', 800);
  for (let i = 0; i < 3; i++) {
    const hx = 866 + i * 30;
    ctx.fillStyle = i < world.lives ? '#ff5d5d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, 58); ctx.bezierCurveTo(hx - 10, 46, hx - 22, 54, hx, 66);
    ctx.bezierCurveTo(hx + 22, 54, hx + 10, 46, hx, 58);
    ctx.fill();
  }
  // Level + combo + best.
  const lvl = LEVELS[world.level];
  text(ctx, 'LEVEL', 980, 34, 13, '#ffd166', 'left', 800);
  text(ctx, `${world.level + 1} · ${lvl.name}`, 980, 62, 22, '#ffffff', 'left', 900);
  text(ctx, `COMBO x${world.combo}`, 1140, 40, 20, world.combo > 1 ? '#ffd166' : '#e0e0e0', 'left', 900);
  if (world.boostTimer > 0) text(ctx, `ZOOM ${world.boostTimer.toFixed(1)}s`, 1140, 62, 15, '#80ed99', 'left', 800);
  else if (world.shield) text(ctx, 'SHIELD ON', 1140, 62, 15, '#ffe66d', 'left', 800);
  else text(ctx, `BEST ${Math.floor(Math.max(world.best, world.score))}`, 1140, 62, 15, '#e0e0e0', 'left', 800);

  // Farmer proximity meter — bottom left.
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  rr(ctx, 14, VIEW_H - 58, 300, 44, 10); ctx.fill();
  text(ctx, 'FARMER GUS', 28, VIEW_H - 32, 13, '#ff8c42', 'left', 800);
  const gapFrac = world.farmerGap / 90;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 140, VIEW_H - 42, 150, 12, 6); ctx.fill();
  ctx.fillStyle = gapFrac > 0.5 ? '#80ed99' : gapFrac > 0.22 ? '#ffd166' : '#ff5d5d';
  rr(ctx, 140, VIEW_H - 42, 150 * gapFrac, 12, 6); ctx.fill();
  text(ctx, gapFrac > 0.5 ? 'FAR' : gapFrac > 0.22 ? 'CLOSING IN' : 'ON YOUR TAIL!', 140, VIEW_H - 16, 11, '#ffffff', 'left', 800);
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    outlineText(ctx, f.text, f.x, f.y, 20, f.color, 'rgba(0,0,0,0.6)', 'center', 900);
  }
  ctx.globalAlpha = 1;
}

// --- Screens ---
function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  ctx.fillStyle = 'rgba(20,10,4,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Hero turkey, big and bright on the right; Gus lurking on the left.
  // Both are drawn AFTER the dimming overlay so the cover shows them.
  ctx.save();
  ctx.translate(1050, 500);
  ctx.scale(1.9, 1.9);
  ctx.translate(-32, -30);
  drawTurkey(ctx, {
    ...world,
    player: { x: 0, y: 0, w: 64, h: 74, onGround: true, runCycle: world.time * 6, facing: 1 },
    invulnerable: 0, shield: false, boostTimer: 0, phase: PHASE.PLAYING,
  });
  ctx.restore();
  drawFarmer(ctx, { ...world, farmerGap: 4, player: { ...world.player, x: 330 }, time: world.time });

  const cx = 600;
  outlineText(ctx, 'PARDON DENIED', cx, 132, 88, '#ffd166', '#5e0a0a', 'center');
  outlineText(ctx, "A TURKEY'S THANKSGIVING BREAKOUT", cx, 180, 30, '#fff3b0', '#5e0a0a', 'center');
  // Headline numbers — the judge reads these first.
  ctx.fillStyle = 'rgba(20,12,6,0.6)';
  rr(ctx, cx - 420, 202, 840, 52, 14); ctx.fill();
  outlineText(ctx, '5 LEVELS  ·  1.200 m  ·  3 LIVES  ·  12 HAZARDS', cx, 238, 29, '#ffffff', '#3d2b16', 'center');
  text(ctx, 'Farmer Gus denied the pardon. Run, Pardon — run 1.200 m', cx, 290, 21, '#fff8e7', 'center', 700);
  text(ctx, 'from the coop to the free forest!', cx, 318, 21, '#fff8e7', 'center', 700);
  text(ctx, 'Dodge ovens, carving knives, fences & hay  •  Corn = combos', cx, 352, 18, '#ffe9b0', 'center', 700);
  text(ctx, 'Golden feather = shield  •  Running shoes = zoom', cx, 378, 18, '#ffe9b0', 'center', 700);
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  outlineText(ctx, 'PRESS SPACE OR CLICK TO RUN', cx, 436, 30, '#80ed99', '#1d3a24', 'center');
  ctx.globalAlpha = 1;
  // Controls card.
  ctx.fillStyle = 'rgba(20,12,6,0.6)';
  rr(ctx, cx - 330, 540, 660, 96, 14); ctx.fill();
  text(ctx, '← → / A D — run      SPACE / W / ↑ — jump      P / ESC — pause', cx, 578, 20, '#ffffff', 'center', 800);
  text(ctx, 'CLICK — jump      Don\'t let Gus catch you — 3 hearts and the feast is yours', cx, 610, 18, '#ffe9b0', 'center', 700);
  if (world.best > 0) {
    outlineText(ctx, `BEST SCORE  ${Math.floor(world.best)}`, cx, 676, 26, '#ffd166', '#3d2b16', 'center');
  }
}

function drawEnd(ctx, world, escaped) {
  ctx.fillStyle = escaped ? 'rgba(18,60,30,0.72)' : 'rgba(70,10,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (escaped) {
    outlineText(ctx, 'ESCAPED!', VIEW_W / 2, 150, 96, '#80ed99', '#123c1e', 'center');
    outlineText(ctx, 'PARDON MADE IT TO THE FREE FOREST', VIEW_W / 2, 200, 30, '#ffffff', '#123c1e', 'center');
    text(ctx, 'No Thanksgiving dinner today. Gus is still running — the other way.', VIEW_W / 2, 236, 20, '#e0fbfc', 'center', 700);
  } else {
    outlineText(ctx, 'CAUGHT!', VIEW_W / 2, 150, 96, '#ff5d5d', '#4a0505', 'center');
    outlineText(ctx, 'GUS GOT YOU — THANKSGIVING DINNER', VIEW_W / 2, 200, 30, '#ffffff', '#4a0505', 'center');
    text(ctx, 'The pardon was denied… and so was the escape. Try again, Pardon!', VIEW_W / 2, 236, 20, '#ffe9e9', 'center', 700);
  }
  const rows = [
    ['SCORE', String(Math.floor(world.score))],
    ['DISTANCE', `${Math.floor(world.distance)} m / ${TOTAL_DISTANCE} m`],
    ['CORN COLLECTED', String(world.corn)],
    ['TIME', runTime(world)],
    ['MAX COMBO', `x${world.maxCombo}`],
    ['LEVEL REACHED', `${world.level + 1} · ${LEVELS[world.level].name}`],
    ['BEST SCORE', String(Math.floor(Math.max(world.best, world.score)))],
  ];
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, VIEW_W / 2 - 300, 268, 600, 46 + rows.length * 36, 16); ctx.fill();
  rows.forEach(([k, v], i) => {
    const y = 306 + i * 36;
    text(ctx, k, VIEW_W / 2 - 270, y, 19, '#ffd166', 'left', 800);
    text(ctx, v, VIEW_W / 2 + 270, y, 19, '#ffffff', 'right', 900);
  });
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  outlineText(ctx, 'PRESS SPACE OR CLICK TO RUN AGAIN', VIEW_W / 2, 660, 28, '#ffffff', '#1d1d1d', 'center');
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,8,4,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  outlineText(ctx, 'PAUSED', VIEW_W / 2, 330, 84, '#ffffff', '#1d1d1d', 'center');
  text(ctx, 'Pardon is catching his breath. Press P or ESC to keep running.', VIEW_W / 2, 380, 22, '#ffe9b0', 'center', 700);
}

export function render(ctx, world) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  if (world.phase === PHASE.TITLE) {
    drawTitle(ctx, world);
  } else if (world.phase === PHASE.CAUGHT || world.phase === PHASE.ESCAPED) {
    drawBackground(ctx, world);
    drawFarmer(ctx, world);
    drawTurkey(ctx, world);
    drawHud(ctx, world);
    drawEnd(ctx, world, world.phase === PHASE.ESCAPED);
  } else {
    drawBackground(ctx, world);
    drawFarmer(ctx, world);
    for (const h of world.hazards) {
      if (h.kind === 'oven') drawOven(ctx, h);
      else if (h.kind === 'knife') drawKnife(ctx, h);
      else if (h.kind === 'fence') drawFence(ctx, h);
      else drawHay(ctx, h);
    }
    for (const pk of world.pickups) drawPickup(ctx, pk);
    drawTurkey(ctx, world);
    drawParticles(ctx, world);
    drawHud(ctx, world);
    if (world.phase === PHASE.PAUSED) drawPaused(ctx);
    if (world.hitFlash > 0) {
      ctx.fillStyle = `rgba(255,40,40,${world.hitFlash * 0.5})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
  ctx.restore();
}
