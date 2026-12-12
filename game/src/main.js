// Crumb Wall entry point: wires the run, the rules, the renderer and input,
// and keeps every HUD counter honest.

import { isMuted, playEvent, setMuted } from "./audio.js";
import { createInput } from "./input.js";
import { shortestPath } from "./maze.js";
import { cellFromPoint, drawGame, drawMinimap } from "./render.js";
import { advanceLevel, dropCrumb, mothDistance, restartLevel, smashBrick, tick } from "./rules.js";
import { applyShot } from "./shots.js";
import { formatTime, mapPercent, newRun } from "./state.js";

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed")) || 20261212;
const shot = params.get("shot");
const run = newRun(seed);
const shotMode = shot ? applyShot(run, shot) : false;

const board = document.getElementById("board");
const boardCtx = board.getContext("2d");
const minimap = document.getElementById("minimap");
const minimapCtx = minimap.getContext("2d");
const el = {};
for (const id of [
  "levelLabel", "levelName", "message", "overlay", "overlayTitle", "overlayText",
  "overlayStats", "overlayButton", "runTime", "crumbsLeft", "bricksSealed",
  "steps", "jams", "score", "hearts", "mothMeter", "mothDistance",
  "mapPercent", "smashesLeft",
]) {
  el[id] = document.getElementById(id);
}

let paused = !shotMode;
let started = shotMode;
let lastFrame = performance.now();

function showOverlay(title, text, button, stats) {
  el.overlayTitle.textContent = title;
  el.overlayText.textContent = text;
  el.overlayButton.textContent = button;
  if (stats) {
    el.overlayStats.innerHTML = stats
      .map((stat) => "<div><span>" + stat[0] + "</span><strong>" + stat[1] + "</strong></div>")
      .join("");
    el.overlayStats.classList.add("show");
  } else {
    el.overlayStats.classList.remove("show");
    el.overlayStats.innerHTML = "";
  }
  el.overlay.classList.add("show");
}

function hideOverlay() {
  el.overlay.classList.remove("show");
}

function gradeFor(runState) {
  const seconds = runState.totalSeconds;
  if (seconds < 240 && runState.catches === 0) return "S — Ghost Baker";
  if (seconds < 330) return "A — Brick Artist";
  if (seconds < 450) return "B — Crumb Runner";
  return "C — Out Is Out";
}

function syncOverlay() {
  const level = run.level;
  if (!started) {
    showOverlay(
      "Crumb Wall",
      "Walk with WASD / arrows or click a corridor. Press SPACE to drop a crumb: when you step away, that cell seals into brick — perfect for stopping the scent moth, painful if it was your only road back. Jam jars in dead ends refill crumbs. Three levels, one timed run.",
      "Start level 1 — The Pantry",
      null,
    );
  } else if (level.phase === "cleared") {
    showOverlay(
      "OUT! Level " + (run.levelIndex + 1) + " cleared",
      "The moth is still gnawing at your brickwork. Level " + (run.levelIndex + 2) + " is bigger, and the moth is faster.",
      "Next level",
      [
        ["Level time", formatTime(level.seconds)],
        ["Bricks sealed", String(level.bricks)],
        ["Jam jars", level.jamsGot + " / " + level.jars.length],
        ["Map filled", mapPercent(level) + "%"],
        ["Steps", String(level.steps)],
        ["Score", String(run.score)],
      ],
    );
  } else if (level.phase === "won") {
    showOverlay(
      "You are OUT!",
      "All three mazes escaped. Grade: " + gradeFor(run) + ". The moth keeps the crumbs; you keep the run.",
      "Play again",
      [
        ["Run time", formatTime(run.totalSeconds)],
        ["Bricks sealed", String(run.totalBricks)],
        ["Jam jars", String(run.totalJams)],
        ["Steps", String(run.totalSteps)],
        ["Caught", String(run.catches) + "x"],
        ["Final score", String(run.score)],
      ],
    );
  } else if (paused && started) {
    showOverlay("Paused", "The moth waits. So does the clock — this time.", "Keep walking", null);
  } else {
    hideOverlay();
  }
}

function confirmAction() {
  if (!started) {
    started = true;
    paused = false;
  } else if (run.level.phase === "cleared") {
    advanceLevel(run);
    paused = false;
  } else if (run.level.phase === "won") {
    window.location.search = "?seed=" + (seed + 1);
    return;
  } else if (paused) {
    paused = false;
  }
  syncOverlay();
}

function drainEvents() {
  const events = run.level.events || [];
  run.level.events = [];
  for (const name of events) playEvent(name);
}

const input = createInput({
  onDirection() {
    if (!started) confirmAction();
    else if (paused && run.level.phase === "playing") confirmAction();
  },
  onCrumb() {
    if (!started || paused) return;
    dropCrumb(run);
    drainEvents();
  },
  onSmash() {
    if (!started || paused) return;
    smashBrick(run);
    drainEvents();
  },
  onRestart() {
    if (!started) return;
    restartLevel(run);
    paused = false;
    drainEvents();
    syncOverlay();
  },
  onPause() {
    if (!started || run.level.phase !== "playing") return;
    paused = !paused;
    syncOverlay();
  },
  onMute() {
    setMuted(!isMuted());
    run.level.message = isMuted() ? "Sound off." : "Sound on.";
    run.level.messageKind = "info";
    run.level.messageMs = 1800;
  },
  onConfirm() {
    confirmAction();
  },
  onHover(cell) {
    const level = run.level;
    level.hover = cell;
    if (cell && started && !paused && level.phase === "playing") {
      level.hoverPath = shortestPath(level.maze, level.sealed, level.player, cell);
    } else if (!shotMode) {
      level.hoverPath = null;
    }
  },
  onCellClick(cell) {
    if (!started) {
      confirmAction();
      return;
    }
    if (paused || run.level.phase !== "playing") return;
    const level = run.level;
    const adjacentBrick =
      Math.abs(cell.x - level.player.x) + Math.abs(cell.y - level.player.y) === 1 &&
      level.sealed.has(cell.x + "," + cell.y);
    if (adjacentBrick) {
      smashBrick(run, cell);
      drainEvents();
      return;
    }
    const path = shortestPath(level.maze, level.sealed, level.player, cell);
    if (path && path.length > 0) level.autoPath = path;
  },
  onSwipe(dir) {
    if (!started) confirmAction();
    const level = run.level;
    const dirs = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
    const step = dirs[dir];
    const target = { x: level.player.x + step[0] * 4, y: level.player.y + step[1] * 4 };
    target.x = Math.max(0, Math.min(level.maze.cols - 1, target.x));
    target.y = Math.max(0, Math.min(level.maze.rows - 1, target.y));
    const path = shortestPath(level.maze, level.sealed, level.player, target);
    if (path) level.autoPath = path;
  },
});

input.bindCanvas(board, (px, py, rect) =>
  cellFromPoint(run.level, board.width, board.height, (px / rect.width) * board.width, (py / rect.height) * board.height));
input.bindPad(document.querySelectorAll(".pad-grid button"));

document.getElementById("overlayButton").addEventListener("click", confirmAction);
document.getElementById("crumbButton").addEventListener("click", () => {
  if (!started) confirmAction();
  dropCrumb(run);
  drainEvents();
});
document.getElementById("touchCrumb").addEventListener("click", () => {
  if (!started) confirmAction();
  dropCrumb(run);
  drainEvents();
});
document.getElementById("smashButton").addEventListener("click", () => {
  smashBrick(run);
  drainEvents();
});
document.getElementById("restartButton").addEventListener("click", () => {
  if (!started) confirmAction();
  restartLevel(run);
  paused = false;
  drainEvents();
  syncOverlay();
});
document.getElementById("pauseButton").addEventListener("click", () => {
  if (!started || run.level.phase !== "playing") return;
  paused = !paused;
  syncOverlay();
});
document.getElementById("muteButton").addEventListener("click", () => {
  setMuted(!isMuted());
});

function updateHud() {
  const level = run.level;
  el.levelLabel.textContent = "LEVEL " + (run.levelIndex + 1) + " / 3";
  el.levelName.textContent = level.spec.name;
  el.runTime.textContent = formatTime(run.totalSeconds);
  el.crumbsLeft.textContent = String(level.crumbsLeft);
  el.bricksSealed.textContent = String(level.bricks);
  el.steps.textContent = String(run.totalSteps);
  el.jams.textContent = level.jamsGot + " / " + level.jars.length;
  el.score.textContent = String(run.score);
  el.hearts.textContent = "♥".repeat(Math.max(0, level.hearts)) + "♡".repeat(Math.max(0, 3 - level.hearts));
  el.smashesLeft.textContent = String(level.smashesLeft);
  el.mapPercent.textContent = mapPercent(level) + "%";
  const dist = mothDistance(level);
  if (dist === Infinity) {
    el.mothDistance.textContent = "walled off — gnawing!";
    el.mothMeter.className = "moth-meter near";
  } else if (dist <= 3) {
    el.mothDistance.textContent = dist + " cells — RUN!";
    el.mothMeter.className = "moth-meter danger";
  } else if (dist <= 7) {
    el.mothDistance.textContent = dist + " cells";
    el.mothMeter.className = "moth-meter near";
  } else {
    el.mothDistance.textContent = dist + " cells";
    el.mothMeter.className = "moth-meter safe";
  }
  el.message.textContent = level.message;
  el.message.className = "message " + (level.messageKind || "info");
}

function frame(now) {
  const dtMs = Math.min(80, now - lastFrame);
  lastFrame = now;
  if (started && !paused && !shotMode) {
    tick(run, dtMs, input.heldDir());
    drainEvents();
    if (run.level.phase !== "playing") syncOverlay();
  }
  const dist = mothDistance(run.level);
  drawGame(boardCtx, run, board.width, board.height, now, dist);
  drawMinimap(minimapCtx, run, minimap.width, minimap.height);
  updateHud();
  requestAnimationFrame(frame);
}

syncOverlay();
updateHud();
requestAnimationFrame(frame);
