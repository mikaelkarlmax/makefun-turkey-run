# PARDON DENIED — A Turkey's Thanksgiving Breakout

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mikaelkarlmax/makefun-turkey-run/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mikaelkarlmax/makefun-turkey-run/reward.svg)](https://make.fun/c/turkey-run-game-01)

Farmer Gus denied the pardon. Pardon the turkey has one chance: run **1.200 m**
from the farmyard coop to the free forest before Thanksgiving dinner — past
hot ovens, falling carving knives, fences and hay bales, with Gus himself
sprinting right behind.

## How to play

- **← → / A D** — run · **Space / W / ↑** — jump · **P / Esc** — pause
- **Click** the canvas to jump; **Space / Enter / click** to start and restart.
- Serve `game/` with any static server (`node serve.ts`, then
  http://localhost:8080) and play offline — no network, no outside assets,
  all art drawn on canvas and all sound synthesized with WebAudio.

## What's in the game

- **5 levels** — Farmyard → Cornfield → Barn → Forest → Freedom, each with
  its own palette, scroll speed and hazard density, one every 240 m.
- **Farmer Gus chases you** the whole run: a proximity meter shows how close
  he is. Get hit and he lunges nearer; grab corn and you pull away. If he
  grabs you, you lose a life and he stumbles back.
- **4 hazards** — hot ovens (jump the flames), carving knives (falling from
  above or flying at jump height), fences and hay bales.
- **3 pickups** — corn (+10 points), golden feather (a shield that eats one
  hit), running shoes (a 5-second zoom that also shakes Gus off).
- **Combos x2 / x3 / x4** for corn grabbed in a row without taking a hit.
- **Full HUD, always visible** — score, distance (m / 1.200 m) with a
  progress bar to freedom, 3 lives, level, combo, best score, and the Gus
  proximity meter.
- **Title, pause, and two end screens** — CAUGHT (with run stats) and
  ESCAPED (score, distance, corn, time, max combo) — plus restart.
- **Synthesized sound** — gobble, squawk on a hit, corn pluck, oven ding,
  level-up chirp and an escape fanfare. Best score saved in localStorage.
- **Seeded runs** — `?seed=N` replays the exact same farm; `?shot=` stages
  screenshot scenes with an autopilot.

## Files

- `game/src/config.js` — all tuning: levels, palettes, speeds, scoring
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — rules and state: running, hazards, pickups, Gus, levels, scoring
- `game/src/render.js` — all canvas drawing: turkey, Gus, farm, HUD, screens
- `game/src/input.js` — keyboard + mouse input
- `game/src/sound.js` — WebAudio synthesized sounds
- `game/src/shots.js` — screenshot staging with an autopilot
- `game/src/main.js` — fixed-timestep (1/60) loop, `?shot=` handling, best score
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library

Built for the [turkey-run-game-01](https://make.fun/c/turkey-run-game-01)
competition on make.fun. Original art, sounds and names — no commercial game
was copied.
