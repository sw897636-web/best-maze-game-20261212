// Drawing the maze: parchment map that fills as you walk, bricked cells,
// the red EXIT door, the crumb sprite and the moth that hunts it.

import { PALETTE } from "./config.js";
import { key } from "./maze.js";

export function layoutFor(level, width, height) {
  const cell = Math.floor(Math.min(width / level.maze.cols, height / level.maze.rows));
  return {
    cell,
    ox: Math.floor((width - cell * level.maze.cols) / 2),
    oy: Math.floor((height - cell * level.maze.rows) / 2),
  };
}

export function cellFromPoint(level, width, height, px, py) {
  const layout = layoutFor(level, width, height);
  const x = Math.floor((px - layout.ox) / layout.cell);
  const y = Math.floor((py - layout.oy) / layout.cell);
  if (x < 0 || y < 0 || x >= level.maze.cols || y >= level.maze.rows) return null;
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBrickCell(ctx, x, y, cell, progress) {
  const h = cell * progress;
  ctx.fillStyle = PALETTE.brick;
  ctx.fillRect(x + 1, y + cell - h, cell - 2, h - 1);
  ctx.strokeStyle = PALETTE.brickDark;
  ctx.lineWidth = Math.max(1, cell * 0.045);
  const rows = 3;
  for (let i = 1; i < rows; i++) {
    const ly = y + cell - (h * i) / rows;
    ctx.beginPath();
    ctx.moveTo(x + 2, ly);
    ctx.lineTo(x + cell - 2, ly);
    ctx.stroke();
  }
  for (let i = 0; i < rows; i++) {
    const top = y + cell - (h * (i + 1)) / rows;
    const offset = i % 2 === 0 ? cell * 0.5 : cell * 0.25;
    ctx.beginPath();
    ctx.moveTo(x + offset, top);
    ctx.lineTo(x + offset, top + h / rows);
    ctx.stroke();
    if (i % 2 === 1) {
      ctx.beginPath();
      ctx.moveTo(x + cell * 0.75, top);
      ctx.lineTo(x + cell * 0.75, top + h / rows);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#5e2015";
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.strokeRect(x + 1.5, y + cell - h + 1, cell - 3, h - 2);
}

function drawExit(ctx, x, y, cell, timeMs) {
  const pulse = 0.5 + 0.5 * Math.sin(timeMs / 280);
  ctx.save();
  ctx.shadowColor = PALETTE.exitGlow;
  ctx.shadowBlur = 10 + pulse * 14;
  ctx.fillStyle = PALETTE.exit;
  roundRect(ctx, x + cell * 0.12, y + cell * 0.13, cell * 0.76, cell * 0.8, cell * 0.3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#a1122a";
  roundRect(ctx, x + cell * 0.24, y + cell * 0.2, cell * 0.52, cell * 0.66, cell * 0.22);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x + cell * 0.68, y + cell * 0.56, Math.max(2, cell * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 " + Math.max(10, cell * 0.34) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", x + cell / 2, y + cell * 0.38);
}

function drawJar(ctx, x, y, cell) {
  ctx.fillStyle = PALETTE.jam;
  roundRect(ctx, x + cell * 0.3, y + cell * 0.34, cell * 0.4, cell * 0.44, cell * 0.1);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x + cell * 0.27, y + cell * 0.24, cell * 0.46, cell * 0.13);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.arc(x + cell * 0.43, y + cell * 0.5, cell * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, cx, cy, cell, facing, timeMs, invulnerable) {
  const bob = Math.sin(timeMs / 120) * cell * 0.03;
  const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[facing] || [1, 0];
  ctx.save();
  if (invulnerable && Math.floor(timeMs / 120) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.34, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // ears
  ctx.fillStyle = "#1a8f83";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * cell * 0.24, cy - cell * 0.3 + bob, cell * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd6a5";
    ctx.beginPath();
    ctx.arc(cx + side * cell * 0.24, cy - cell * 0.3 + bob, cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a8f83";
  }
  // body
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, cell * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f5f57";
  ctx.lineWidth = Math.max(1.5, cell * 0.05);
  ctx.stroke();
  // belly + scarf
  ctx.fillStyle = "#d9f6f0";
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.16 + bob, cell * 0.19, cell * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8c42";
  roundRect(ctx, cx - cell * 0.26, cy - cell * 0.08 + bob, cell * 0.52, cell * 0.14, cell * 0.07);
  ctx.fill();
  // crumb satchel
  ctx.fillStyle = "#8a5a2b";
  roundRect(ctx, cx + cell * 0.2, cy + cell * 0.08 + bob, cell * 0.22, cell * 0.24, cell * 0.06);
  ctx.fill();
  ctx.fillStyle = PALETTE.crumb;
  ctx.beginPath();
  ctx.arc(cx + cell * 0.31, cy + cell * 0.08 + bob, cell * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = "#17203a";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * cell * 0.13 + look[0] * cell * 0.05, cy - cell * 0.18 + bob + look[1] * cell * 0.04, cell * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoth(ctx, cx, cy, cell, timeMs, danger) {
  const flap = Math.sin(timeMs / 55) * 0.45;
  ctx.save();
  if (danger) {
    ctx.strokeStyle = "rgba(232,58,78," + (0.55 + 0.4 * Math.sin(timeMs / 130)) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.52, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.36, cell * 0.32, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy - cell * 0.05);
    ctx.rotate(side * (0.5 + flap * 0.5));
    ctx.fillStyle = PALETTE.mothWing;
    ctx.beginPath();
    ctx.ellipse(side * cell * 0.34, 0, cell * 0.34, cell * 0.17, side * -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(87,69,127,0.55)";
    ctx.beginPath();
    ctx.arc(side * cell * 0.42, -cell * 0.04, cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.moth;
  ctx.beginPath();
  ctx.ellipse(cx, cy, cell * 0.2, cell * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8d84ad";
  ctx.lineWidth = Math.max(1, cell * 0.04);
  ctx.stroke();
  ctx.strokeStyle = "#57457f";
  ctx.lineWidth = Math.max(1.2, cell * 0.045);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * cell * 0.07, cy - cell * 0.28);
    ctx.quadraticCurveTo(cx + side * cell * 0.3, cy - cell * 0.52, cx + side * cell * 0.4, cy - cell * 0.4);
    ctx.stroke();
  }
  ctx.fillStyle = "#e83a4e";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * cell * 0.09, cy - cell * 0.16, cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGame(ctx, run, width, height, timeMs, mothDist) {
  const level = run.level;
  const layout = layoutFor(level, width, height);
  const { cell } = layout;
  let { ox, oy } = layout;
  if (level.shakeMs > 0) {
    ox += Math.sin(timeMs / 18) * 4;
    oy += Math.cos(timeMs / 22) * 3;
  }
  ctx.fillStyle = "#1d1533";
  ctx.fillRect(0, 0, width, height);

  for (const mazeCell of level.maze.cells) {
    const x = ox + mazeCell.x * cell;
    const y = oy + mazeCell.y * cell;
    const k = key(mazeCell.x, mazeCell.y);
    if (level.trail.has(k)) ctx.fillStyle = PALETTE.floorTrail;
    else if (level.explored.has(k)) ctx.fillStyle = (mazeCell.x + mazeCell.y) % 2 ? PALETTE.floorSeen : "#eed09a";
    else ctx.fillStyle = (mazeCell.x + mazeCell.y) % 2 ? PALETTE.floorUnseen : "#332852";
    ctx.fillRect(x, y, cell, cell);
    if (level.trail.has(k) && !level.sealed.has(k)) {
      ctx.fillStyle = "rgba(138,90,43,0.75)";
      ctx.beginPath();
      ctx.arc(x + cell * 0.38, y + cell * 0.62, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
      ctx.arc(x + cell * 0.6, y + cell * 0.42, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // start flag
  const sx = ox + level.start.x * cell;
  const sy = oy + level.start.y * cell;
  ctx.strokeStyle = "#57457f";
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.moveTo(sx + cell * 0.34, sy + cell * 0.82);
  ctx.lineTo(sx + cell * 0.34, sy + cell * 0.18);
  ctx.stroke();
  ctx.fillStyle = "#2ec4b6";
  ctx.beginPath();
  ctx.moveTo(sx + cell * 0.34, sy + cell * 0.18);
  ctx.lineTo(sx + cell * 0.78, sy + cell * 0.32);
  ctx.lineTo(sx + cell * 0.34, sy + cell * 0.48);
  ctx.closePath();
  ctx.fill();

  drawExit(ctx, ox + level.exit.x * cell, oy + level.exit.y * cell, cell, timeMs);

  for (const jar of level.jars) {
    if (!jar.taken) drawJar(ctx, ox + jar.x * cell, oy + jar.y * cell, cell);
  }

  for (const sealedKey of level.sealed) {
    const [bx, by] = sealedKey.split(",").map(Number);
    drawBrickCell(ctx, ox + bx * cell, oy + by * cell, cell, 1);
  }
  for (const pending of level.sealing) {
    const progress = 1 - Math.max(0, pending.timerMs) / 380;
    drawBrickCell(ctx, ox + pending.x * cell, oy + pending.y * cell, cell, Math.max(0.15, progress));
  }
  for (const armedKey of level.crumbsArmed) {
    const [ax, ay] = armedKey.split(",").map(Number);
    const cx = ox + ax * cell + cell / 2;
    const cy = oy + ay * cell + cell / 2;
    ctx.strokeStyle = PALETTE.crumb;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.crumb;
    for (const [dx, dy, r] of [[-0.14, 0.1, 0.1], [0.1, 0.14, 0.12], [0, -0.08, 0.09], [0.18, -0.12, 0.07]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * cell, cy + dy * cell, r * cell, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (level.hoverPath && level.hoverPath.length > 0) {
    ctx.fillStyle = "rgba(46,196,182,0.85)";
    for (const step of level.hoverPath) {
      ctx.beginPath();
      ctx.arc(ox + step.x * cell + cell / 2, oy + step.y * cell + cell / 2, Math.max(2.5, cell * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (level.hover) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ox + level.hover.x * cell + 2, oy + level.hover.y * cell + 2, cell - 4, cell - 4);
  }

  // walls last, so corridors read instantly
  ctx.lineCap = "round";
  for (const mazeCell of level.maze.cells) {
    const x = ox + mazeCell.x * cell;
    const y = oy + mazeCell.y * cell;
    const edges = [
      { wall: "n", x1: x, y1: y, x2: x + cell, y2: y },
      { wall: "e", x1: x + cell, y1: y, x2: x + cell, y2: y + cell },
      { wall: "s", x1: x, y1: y + cell, x2: x + cell, y2: y + cell },
      { wall: "w", x1: x, y1: y, x2: x, y2: y + cell },
    ];
    for (const edge of edges) {
      if (!mazeCell.walls[edge.wall]) continue;
      ctx.strokeStyle = "rgba(10,6,24,0.55)";
      ctx.lineWidth = Math.max(5, cell * 0.2);
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1 + 2);
      ctx.lineTo(edge.x2, edge.y2 + 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.wall;
      ctx.lineWidth = Math.max(4, cell * 0.16);
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1);
      ctx.lineTo(edge.x2, edge.y2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.wallTop;
      ctx.lineWidth = Math.max(1.5, cell * 0.055);
      ctx.beginPath();
      ctx.moveTo(edge.x1, edge.y1 - cell * 0.045);
      ctx.lineTo(edge.x2, edge.y2 - cell * 0.045);
      ctx.stroke();
    }
  }

  drawMoth(
    ctx,
    ox + level.moth.px * cell + cell / 2,
    oy + level.moth.py * cell + cell / 2,
    cell,
    timeMs,
    mothDist <= 4,
  );
  drawPlayer(
    ctx,
    ox + level.player.px * cell + cell / 2,
    oy + level.player.py * cell + cell / 2,
    cell,
    level.player.facing,
    timeMs,
    level.invulnerableMs > 0,
  );

  if (level.flashMs > 0) {
    ctx.fillStyle = "rgba(232,58,78," + Math.min(0.4, level.flashMs / 900) + ")";
    ctx.fillRect(0, 0, width, height);
  }
  if (mothDist <= 3 && level.phase === "playing") {
    ctx.strokeStyle = "rgba(232,58,78," + (0.5 + 0.4 * Math.sin(timeMs / 140)) + ")";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);
  }
}

export function drawMinimap(ctx, run, width, height) {
  const level = run.level;
  const cell = Math.min(width / level.maze.cols, height / level.maze.rows);
  const ox = (width - cell * level.maze.cols) / 2;
  const oy = (height - cell * level.maze.rows) / 2;
  ctx.fillStyle = "#1d1533";
  ctx.fillRect(0, 0, width, height);
  for (const mazeCell of level.maze.cells) {
    const k = key(mazeCell.x, mazeCell.y);
    if (level.sealed.has(k)) ctx.fillStyle = PALETTE.brick;
    else if (level.trail.has(k)) ctx.fillStyle = PALETTE.crumb;
    else if (level.explored.has(k)) ctx.fillStyle = PALETTE.floorSeen;
    else ctx.fillStyle = "#3a2f52";
    ctx.fillRect(ox + mazeCell.x * cell + 0.5, oy + mazeCell.y * cell + 0.5, cell - 1, cell - 1);
  }
  ctx.fillStyle = PALETTE.exit;
  ctx.fillRect(ox + level.exit.x * cell - 1, oy + level.exit.y * cell - 1, cell + 2, cell + 2);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ox + level.moth.px * cell + cell / 2, oy + level.moth.py * cell + cell / 2, Math.max(2.5, cell * 0.32), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(ox + level.player.px * cell + cell / 2, oy + level.player.py * cell + cell / 2, Math.max(3, cell * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f5f57";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
