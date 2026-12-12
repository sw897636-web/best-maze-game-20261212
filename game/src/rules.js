// The rules that make a wrong turn cost something: crumb-sealed bricks, the
// scent moth that hunts your trail, jam jars in dead ends, and the exit.

import { CATCH_PENALTY_SECONDS, MOTH_GNAW_MS, PLAYER_CELLS_PER_SECOND, RESTART_PENALTY_SECONDS, SEAL_DELAY_MS } from "./config.js";
import { DIRS, key, openNeighbours, reachable, shortestPath } from "./maze.js";
import { markExplored, startLevel } from "./state.js";

function say(level, text, kind) {
  level.message = text;
  level.messageKind = kind || "info";
  level.messageMs = 4200;
}

function event(level, name) {
  level.events.push(name);
}

export function dropCrumb(run) {
  const level = run.level;
  if (level.phase !== "playing") return false;
  const { x, y } = level.player;
  const k = key(x, y);
  if (level.crumbsLeft <= 0) {
    say(level, "No crumbs left! Jam jars refill +2 crumbs.", "warn");
    event(level, "refuse");
    return false;
  }
  if ((x === level.start.x && y === level.start.y) || (x === level.exit.x && y === level.exit.y)) {
    say(level, "You cannot brick up the start or the EXIT door.", "warn");
    event(level, "refuse");
    return false;
  }
  if (level.crumbsArmed.has(k) || level.sealed.has(k)) {
    say(level, "That cell is already crumbed.", "warn");
    return false;
  }
  // Anti-softlock: never let a crumb seal the only road to the exit.
  if (!reachable(level.maze, level.sealed, level.player, level.exit, { x, y })) {
    say(level, "That crumb would wall YOU in — no other road to the EXIT. Refused!", "danger");
    level.shakeMs = 260;
    event(level, "refuse");
    return false;
  }
  level.crumbsLeft -= 1;
  level.crumbsArmed.add(k);
  say(level, "Crumb dropped. Step away and this cell bricks up behind you.", "good");
  event(level, "crumb");
  return true;
}

export function smashBrick(run, target) {
  const level = run.level;
  if (level.phase !== "playing") return false;
  const adjacent = DIRS
    .map((dir) => ({ x: level.player.x + dir.dx, y: level.player.y + dir.dy, dir }))
    .filter((cell) => level.sealed.has(key(cell.x, cell.y)));
  const chosen = target
    ? adjacent.find((cell) => cell.x === target.x && cell.y === target.y)
    : adjacent.find((cell) => cell.dir.name === level.player.facing) || adjacent[0];
  if (!chosen) {
    say(level, "No sealed brick next to you to smash.", "warn");
    return false;
  }
  if (level.smashesLeft <= 0) {
    say(level, "Out of smashes. Sealed is sealed — find another road.", "danger");
    event(level, "refuse");
    return false;
  }
  level.smashesLeft -= 1;
  level.sealed.delete(key(chosen.x, chosen.y));
  say(level, "Brick smashed open. Smashes left: " + level.smashesLeft + ".", "good");
  event(level, "smash");
  return true;
}

export function restartLevel(run) {
  const index = run.levelIndex;
  run.restarts += 1;
  run.totalSeconds += RESTART_PENALTY_SECONDS;
  const level = startLevel(run, index);
  level.events = ["restart"];
  say(level, "Level restarted (+" + RESTART_PENALTY_SECONDS + "s). The moth remembers your smell.", "warn");
}

export function advanceLevel(run) {
  if (run.levelIndex + 1 >= 3) return false;
  const level = startLevel(run, run.levelIndex + 1);
  level.events = ["level"];
  say(level, "Level " + (run.levelIndex + 1) + ": " + level.spec.name + ". Bigger maze, faster moth.", "good");
  return true;
}

export function mothDistance(level) {
  const path = shortestPath(level.maze, level.sealed, level.moth, level.player);
  return path === null ? Infinity : path.length;
}

function arriveAtCell(run, x, y) {
  const level = run.level;
  level.steps += 1;
  run.totalSteps += 1;
  level.trail.add(key(x, y));
  markExplored(level, x, y);
  for (const jar of level.jars) {
    if (!jar.taken && jar.x === x && jar.y === y) {
      jar.taken = true;
      level.jamsGot += 1;
      run.totalJams += 1;
      level.crumbsLeft += 2;
      run.score += 150;
      say(level, "Jam jar! +150 points, +2 crumbs. Dead ends pay — if the moth lets you leave.", "good");
      event(level, "jam");
    }
  }
  if (x === level.exit.x && y === level.exit.y) {
    const gained = Math.max(100, 1000 + level.jamsGot * 150 - Math.floor(level.seconds) * 2 - level.bricks * 10);
    run.score += gained;
    level.lastGain = gained;
    if (run.levelIndex >= 2) {
      level.phase = "won";
      run.finished = true;
      say(level, "You are OUT of the Sealed Cellar!", "good");
    } else {
      level.phase = "cleared";
      say(level, "Level cleared! +" + gained + " points.", "good");
    }
    event(level, "win");
  }
}

function beginStep(run, next) {
  const level = run.level;
  const from = { x: level.player.x, y: level.player.y };
  level.player.facing = next.dir.name;
  level.player.movingTo = { x: next.x, y: next.y };
  const fromKey = key(from.x, from.y);
  if (level.crumbsArmed.has(fromKey)) {
    level.crumbsArmed.delete(fromKey);
    level.sealing.push({ x: from.x, y: from.y, timerMs: SEAL_DELAY_MS });
  }
}

function updatePlayer(run, dtMs, heldDir) {
  const level = run.level;
  const player = level.player;
  if (!player.movingTo) {
    let next = null;
    if (heldDir) {
      level.autoPath = [];
      next = openNeighbours(level.maze, level.sealed, player.x, player.y)
        .find((cell) => cell.dir.name === heldDir) || null;
      if (!next && level.bumpCooldownMs <= 0) {
        event(level, "bump");
        level.bumpCooldownMs = 240;
      }
      if (heldDir) player.facing = heldDir;
    } else if (level.autoPath.length > 0) {
      const target = level.autoPath[0];
      next = openNeighbours(level.maze, level.sealed, player.x, player.y)
        .find((cell) => cell.x === target.x && cell.y === target.y) || null;
      if (next) level.autoPath.shift();
      else level.autoPath = [];
    }
    if (next) beginStep(run, next);
  }
  if (player.movingTo) {
    const speed = (PLAYER_CELLS_PER_SECOND * dtMs) / 1000;
    const dx = player.movingTo.x - player.px;
    const dy = player.movingTo.y - player.py;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed) {
      player.px = player.movingTo.x;
      player.py = player.movingTo.y;
      player.x = player.movingTo.x;
      player.y = player.movingTo.y;
      player.movingTo = null;
      event(level, "step");
      arriveAtCell(run, player.x, player.y);
    } else {
      player.px += (dx / dist) * speed;
      player.py += (dy / dist) * speed;
    }
  }
}

function updateSealing(run, dtMs) {
  const level = run.level;
  for (const pending of level.sealing) pending.timerMs -= dtMs;
  const ready = level.sealing.filter((pending) => pending.timerMs <= 0);
  level.sealing = level.sealing.filter((pending) => pending.timerMs > 0);
  for (const pending of ready) {
    if (level.player.x === pending.x && level.player.y === pending.y) {
      level.sealing.push({ x: pending.x, y: pending.y, timerMs: 300 });
      continue;
    }
    level.sealed.add(key(pending.x, pending.y));
    level.bricks += 1;
    run.totalBricks += 1;
    say(level, "Bricked up! " + level.bricks + " cell" + (level.bricks === 1 ? "" : "s") + " sealed this level.", "good");
    event(level, "seal");
  }
}

function updateMoth(run, dtMs) {
  const level = run.level;
  const moth = level.moth;
  if (moth.stunnedMs > 0) {
    moth.stunnedMs -= dtMs;
    return;
  }
  const glide = (dtMs / level.spec.mothStepMs) * 0.92;
  const dx = moth.x - moth.px;
  const dy = moth.y - moth.py;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.001) {
    const move = Math.min(dist, glide);
    moth.px += (dx / dist) * move;
    moth.py += (dy / dist) * move;
  }
  moth.stepTimer += dtMs;
  if (moth.stepTimer < level.spec.mothStepMs) return;
  moth.stepTimer = 0;
  const path = shortestPath(level.maze, level.sealed, moth, level.player);
  if (path === null) {
    moth.gnawTimer += level.spec.mothStepMs;
    if (moth.gnawTimer >= MOTH_GNAW_MS) {
      moth.gnawTimer = 0;
      for (const sealedKey of level.sealed) {
        const trial = new Set(level.sealed);
        trial.delete(sealedKey);
        if (reachable(level.maze, trial, moth, level.player)) {
          level.sealed.delete(sealedKey);
          say(level, "The moth gnawed through a sealed brick! Walls buy time, not forever.", "danger");
          event(level, "gnaw");
          break;
        }
      }
    }
    return;
  }
  moth.gnawTimer = 0;
  if (path.length > 0) {
    moth.x = path[0].x;
    moth.y = path[0].y;
  }
}

function checkCatch(run) {
  const level = run.level;
  if (level.phase !== "playing" || level.invulnerableMs > 0) return;
  const dist = Math.hypot(level.moth.px - level.player.px, level.moth.py - level.player.py);
  if (dist > 0.45) return;
  run.catches += 1;
  level.hearts -= 1;
  level.flashMs = 420;
  level.invulnerableMs = 2200;
  level.seconds += CATCH_PENALTY_SECONDS;
  run.totalSeconds += CATCH_PENALTY_SECONDS;
  event(level, "catch");
  if (level.hearts <= 0) {
    say(level, "Caught three times! The level resets, the clock keeps the scars.", "danger");
    const index = run.levelIndex;
    const heartsNote = level.message;
    startLevel(run, index);
    run.level.events = ["catch"];
    run.level.message = heartsNote;
    run.level.messageKind = "danger";
    run.level.messageMs = 5000;
    return;
  }
  level.moth.x = level.spec.cols - 1;
  level.moth.y = level.spec.rows - 1;
  level.moth.px = level.moth.x;
  level.moth.py = level.moth.y;
  level.moth.stunnedMs = 1600;
  say(level, "The moth caught your scent! +" + CATCH_PENALTY_SECONDS + "s, " + level.hearts + " heart" + (level.hearts === 1 ? "" : "s") + " left.", "danger");
}

export function tick(run, dtMs, heldDir) {
  const level = run.level;
  level.events = level.events || [];
  if (level.bumpCooldownMs > 0) level.bumpCooldownMs -= dtMs;
  if (level.shakeMs > 0) level.shakeMs -= dtMs;
  if (level.flashMs > 0) level.flashMs -= dtMs;
  if (level.invulnerableMs > 0) level.invulnerableMs -= dtMs;
  if (level.messageMs > 0) level.messageMs -= dtMs;
  if (level.phase !== "playing") return;
  level.seconds += dtMs / 1000;
  run.totalSeconds += dtMs / 1000;
  updatePlayer(run, dtMs, heldDir);
  updateSealing(run, dtMs);
  updateMoth(run, dtMs);
  checkCatch(run);
}
