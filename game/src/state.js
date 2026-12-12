// One run of Crumb Wall: building a level and the counters the HUD reads.

import { LEVELS } from "./config.js";
import { carveMaze, deadEnds, key, openNeighbours, shortestPath } from "./maze.js";
import { makeRng, shuffle } from "./rng.js";

export function newRun(seed) {
  const run = {
    seed,
    levelIndex: 0,
    totalSeconds: 0,
    totalSteps: 0,
    totalBricks: 0,
    totalJams: 0,
    catches: 0,
    restarts: 0,
    score: 0,
    finished: false,
    level: null,
  };
  startLevel(run, 0);
  return run;
}

export function startLevel(run, levelIndex) {
  const spec = LEVELS[levelIndex];
  const maze = carveMaze(spec.cols, spec.rows, run.seed + levelIndex * 7919, spec.braid);
  const start = { x: 0, y: spec.rows - 1 };
  const exit = { x: spec.cols - 1, y: 0 };
  const rng = makeRng(run.seed * 31 + levelIndex * 104729);
  const jars = shuffle(rng, deadEnds(maze))
    .filter((cell) => !(cell.x === start.x && cell.y === start.y))
    .filter((cell) => !(cell.x === exit.x && cell.y === exit.y))
    .slice(0, spec.jams)
    .map((cell) => ({ x: cell.x, y: cell.y, taken: false }));
  run.levelIndex = levelIndex;
  run.level = {
    spec,
    maze,
    start,
    exit,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: "right", movingTo: null },
    moth: { x: spec.cols - 1, y: spec.rows - 1, px: spec.cols - 1, py: spec.rows - 1, stepTimer: 0, gnawTimer: 0, stunnedMs: 0 },
    explored: new Set([key(start.x, start.y)]),
    trail: new Set([key(start.x, start.y)]),
    crumbsArmed: new Set(),
    sealed: new Set(),
    sealing: [],
    jars,
    crumbsLeft: spec.crumbs,
    smashesLeft: spec.smashes,
    hearts: 3,
    steps: 0,
    bricks: 0,
    jamsGot: 0,
    seconds: 0,
    phase: "playing",
    message: "Find the red EXIT door. Space drops a crumb — the cell behind you bricks up.",
    messageKind: "info",
    messageMs: 6000,
    hover: null,
    hoverPath: null,
    autoPath: [],
    shakeMs: 0,
    flashMs: 0,
    invulnerableMs: 0,
    bumpCooldownMs: 0,
    events: [],
  };
  markExplored(run.level, start.x, start.y);
  return run.level;
}

// The map fills as you walk: your cell and three corridor steps of sight
// through open mouths, remembered in gold on the parchment.
export function markExplored(level, x, y) {
  const noSeals = new Set();
  let frontier = [{ x, y }];
  level.explored.add(key(x, y));
  for (let depth = 0; depth < 3; depth++) {
    const next = [];
    for (const cell of frontier) {
      for (const neighbour of openNeighbours(level.maze, noSeals, cell.x, cell.y)) {
        const k = key(neighbour.x, neighbour.y);
        if (level.explored.has(k)) continue;
        level.explored.add(k);
        next.push(neighbour);
      }
    }
    frontier = next;
  }
}

export function mapPercent(level) {
  const total = level.maze.cols * level.maze.rows;
  return Math.round((level.explored.size / total) * 100);
}

export function solutionPath(level) {
  return shortestPath(level.maze, level.sealed, level.player, level.exit);
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  const tenths = Math.floor((seconds - whole) * 10);
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0") + "." + tenths;
}
