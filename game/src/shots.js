// Screenshot states (?shot=cover|early|pressure|finish): the real game,
// walked into a real mid-run position by its own rules, then rendered.

import { deadEnds, key, shortestPath } from "./maze.js";
import { dropCrumb } from "./rules.js";
import { markExplored, startLevel } from "./state.js";

function sealArmedBehind(run) {
  const level = run.level;
  for (const armedKey of Array.from(level.crumbsArmed)) {
    const [x, y] = armedKey.split(",").map(Number);
    if (x === level.player.x && y === level.player.y) continue;
    level.crumbsArmed.delete(armedKey);
    level.sealed.add(armedKey);
    level.bricks += 1;
    run.totalBricks += 1;
  }
}

function stepTo(run, cell) {
  const level = run.level;
  const dx = cell.x - level.player.x;
  const dy = cell.y - level.player.y;
  level.player.facing = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
  level.player.x = cell.x;
  level.player.y = cell.y;
  level.player.px = cell.x;
  level.player.py = cell.y;
  level.steps += 1;
  run.totalSteps += 1;
  level.trail.add(key(cell.x, cell.y));
  markExplored(level, cell.x, cell.y);
  for (const jar of level.jars) {
    if (!jar.taken && jar.x === cell.x && jar.y === cell.y) {
      jar.taken = true;
      level.jamsGot += 1;
      run.totalJams += 1;
      level.crumbsLeft += 2;
    }
  }
  sealArmedBehind(run);
}

function walkPath(run, path, crumbAtSteps) {
  const level = run.level;
  path.forEach((cell, index) => {
    if (crumbAtSteps && crumbAtSteps.includes(index)) dropCrumb(run);
    stepTo(run, cell);
  });
  return level;
}

function walkTo(run, target, crumbAtSteps) {
  const level = run.level;
  const path = shortestPath(level.maze, level.sealed, level.player, target);
  if (path) walkPath(run, path, crumbAtSteps);
  return path;
}

function solution(run) {
  const level = run.level;
  return shortestPath(level.maze, level.sealed, level.player, level.exit) || [];
}

function detourToJar(run) {
  const level = run.level;
  let best = null;
  for (const jar of level.jars) {
    if (jar.taken) continue;
    const path = shortestPath(level.maze, level.sealed, level.player, jar);
    if (path && path.length <= 8 && (!best || path.length < best.path.length)) {
      best = { jar, path };
    }
  }
  if (!best) return;
  const from = { x: level.player.x, y: level.player.y };
  walkPath(run, best.path);
  walkTo(run, from);
}

// Walk a side branch to a dead end and back, the way a real run fills the map.
function wander(run, times) {
  const level = run.level;
  for (let i = 0; i < times; i++) {
    const from = { x: level.player.x, y: level.player.y };
    let best = null;
    for (const end of deadEnds(level.maze)) {
      if (level.trail.has(key(end.x, end.y))) continue;
      const path = shortestPath(level.maze, level.sealed, level.player, end);
      if (path && path.length >= 3 && path.length <= 9 && (!best || path.length < best.length)) {
        best = path;
      }
    }
    if (!best) return;
    walkPath(run, best);
    walkTo(run, from);
  }
}

function placeMoth(run, cell) {
  const level = run.level;
  level.moth.x = cell.x;
  level.moth.y = cell.y;
  level.moth.px = cell.x;
  level.moth.py = cell.y;
}

function mothBehindBrick(run) {
  const level = run.level;
  const byNearness = Array.from(level.sealed).sort((a, b) => {
    const [ax, ay] = a.split(",").map(Number);
    const [bx, by] = b.split(",").map(Number);
    const da = Math.abs(ax - level.player.x) + Math.abs(ay - level.player.y);
    const db = Math.abs(bx - level.player.x) + Math.abs(by - level.player.y);
    return da - db;
  });
  for (const sealedKey of byNearness) {
    const [x, y] = sealedKey.split(",").map(Number);
    const spots = [
      { x: x + 1, y },
      { x: x - 1, y },
      { x, y: y + 1 },
      { x, y: y - 1 },
    ].filter((spot) =>
      spot.x >= 0 && spot.y >= 0 &&
      spot.x < level.maze.cols && spot.y < level.maze.rows &&
      !level.sealed.has(key(spot.x, spot.y)) &&
      level.trail.has(key(spot.x, spot.y)) &&
      !(spot.x === level.player.x && spot.y === level.player.y));
    if (spots.length > 0) {
      spots.sort((a, b) =>
        (Math.abs(b.x - level.player.x) + Math.abs(b.y - level.player.y)) -
        (Math.abs(a.x - level.player.x) + Math.abs(a.y - level.player.y)));
      placeMoth(run, spots[0]);
      return;
    }
  }
  placeMoth(run, level.start);
}

function setClock(run, levelSeconds, totalSeconds, score) {
  run.level.seconds = levelSeconds;
  run.totalSeconds = totalSeconds;
  run.score = score;
  run.level.messageMs = 999999;
  run.level.events = [];
}

function coverShot(run) {
  startLevel(run, 1);
  const path = solution(run);
  const firstLeg = path.slice(0, Math.floor(path.length * 0.3));
  walkPath(run, firstLeg, [3, 8]);
  detourToJar(run);
  wander(run, 2);
  const rest = solution(run);
  walkPath(run, rest.slice(0, Math.floor(rest.length * 0.42)), [2, 7, 12]);
  detourToJar(run);
  wander(run, 2);
  const ahead = solution(run);
  if (ahead.length > 6) {
    run.level.hover = ahead[5];
    run.level.hoverPath = ahead.slice(0, 6);
  }
  mothBehindBrick(run);
  run.totalSteps += 57;
  setClock(run, 83.4, 214.6, 1240);
  run.level.message = "Bricked up behind you — the moth is stuck on the other side of your crumb wall.";
  run.level.messageKind = "good";
}

function earlyShot(run) {
  startLevel(run, 0);
  const path = solution(run);
  walkPath(run, path.slice(0, 7));
  detourToJar(run);
  const next = solution(run);
  walkPath(run, next.slice(0, 3));
  dropCrumb(run);
  setClock(run, 8.2, 8.2, 0);
  run.level.message = "Crumb dropped: step away and this cell bricks up. The moth hunts your scent from the far corner.";
  run.level.messageKind = "info";
}

function pressureShot(run) {
  startLevel(run, 2);
  const path = solution(run);
  walkPath(run, path.slice(0, Math.floor(path.length * 0.34)), [3, 9, 15]);
  detourToJar(run);
  wander(run, 2);
  const rest = solution(run);
  const leg = rest.slice(0, Math.floor(rest.length * 0.45));
  walkPath(run, leg, [4]);
  const behind = leg.length >= 3 ? leg[leg.length - 3] : leg[0];
  if (behind && !run.level.sealed.has(key(behind.x, behind.y))) placeMoth(run, behind);
  else mothBehindBrick(run);
  run.level.crumbsLeft = 1;
  run.level.hearts = 1;
  run.catches = 2;
  run.totalSteps += 189;
  setClock(run, 96.7, 402.3, 2875);
  run.level.message = "The moth is right behind you and you have ONE crumb left — seal this doorway NOW (Space)!";
  run.level.messageKind = "danger";
}

function finishShot(run) {
  startLevel(run, 1);
  const path = solution(run);
  walkPath(run, path.slice(0, Math.floor(path.length * 0.36)), [3, 9]);
  detourToJar(run);
  wander(run, 2);
  const rest = solution(run);
  walkPath(run, rest.slice(0, Math.floor(rest.length * 0.5)), [3, 10]);
  detourToJar(run);
  wander(run, 1);
  walkTo(run, run.level.exit);
  mothBehindBrick(run);
  run.level.phase = "cleared";
  run.level.lastGain = 1185;
  run.totalSteps += 76;
  setClock(run, 118.3, 249.5, 2425);
  run.level.message = "Level cleared! The moth is still gnawing at your brickwork.";
  run.level.messageKind = "good";
}

export function applyShot(run, name) {
  if (name === "cover") coverShot(run);
  else if (name === "early") earlyShot(run);
  else if (name === "pressure") pressureShot(run);
  else if (name === "finish") finishShot(run);
  else return false;
  return true;
}
