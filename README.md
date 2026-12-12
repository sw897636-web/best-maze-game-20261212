# Crumb Wall

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/sw897636-web/best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/sw897636-web/best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

**Every crumb you drop bricks the cell behind you.**

A maze game built for the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200). Play it: https://sw897636-web.github.io/best-maze-game-20261212/game/

You are a small crumb sprite in a bakery-night maze. The red EXIT door is marked, the parchment map fills in gold as you walk, and a scent moth hunts your trail through the corridors. Your one tool is also your cost: press **Space** to drop a breadcrumb, step away, and that cell **seals into brick for good**. Seal a doorway and the moth must gnaw through or go around — but every brick is a road you can never take again, crumbs are limited, and a crumb that would wall *you* in is refused outright. Jam jars hide in dead ends and refill your crumbs, if you can get back out. Getting caught costs +10 seconds and a heart.

Three levels (The Pantry, The Brick Oven, The Sealed Cellar) grow larger while the moth gets faster. The whole run is timed and counted: run time, crumbs left, bricks sealed, steps, jam jars, score, hearts, moth distance, and map-filled percentage are always on screen.

## Controls

- **WASD / arrow keys** — walk
- **Space** — drop a crumb (the cell bricks up when you leave it)
- **B** — smash an adjacent sealed brick (limited charges), or click the brick
- **Mouse** — hover previews the route, click a corridor to walk there
- **Touch** — on-screen pad, swipe, tap a corridor, big crumb button
- **R** restart level (+15s) · **P** pause · **M** sound

## Run it

Static files, no build step, no network requests. Serve the folder and open the game:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/
```

`game/index.html` also plays straight from disk in desktop Chrome. Add `?seed=123` for a different set of mazes.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` — or to `MAKEFUN_OUTPUT_DIR` outside the grader — and writes `dossier.json` with `buildDossier` from the vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real browser renders of the game in the states listed in `shots.json` (`?shot=cover|early|pressure|finish` walks the real game into each position by its own rules).

## Source layout

- `game/src/config.js` — levels, palette, tuning numbers
- `game/src/maze.js` — maze carving, shortest paths, reachability
- `game/src/state.js` — a run, a level, the filling map, counters
- `game/src/rules.js` — crumb-sealed bricks, the moth, jam jars, the exit
- `game/src/render.js` — drawing the maze, bricks, EXIT, sprite, moth, minimap
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — original oscillator sound effects
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — wiring and the HUD

Original idea, art, sounds and names. MIT licensed.
