// Maze carving and grid questions: neighbours, shortest paths, reachability.

import { makeRng, shuffle } from "./rng.js";

export const DIRS = [
  { name: "up", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "right", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "down", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "left", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function key(x, y) {
  return x + "," + y;
}

export function inside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function cellAt(maze, x, y) {
  return maze.cells[y * maze.cols + x];
}

// Recursive-backtracker carve, then braid: knock out a few extra walls so the
// maze has loops. Loops are what make sealing a cell a choice instead of a trap.
export function carveMaze(cols, rows, seed, braid) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const maze = { cols, rows, cells };
  const stack = [cellAt(maze, 0, 0)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return inside(maze, nx, ny) && !cellAt(maze, nx, ny).visited;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = shuffle(rng, options)[0];
    const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  for (const cell of cells) {
    if (rng() >= braid) continue;
    const closed = DIRS.filter((dir) => {
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      return cell.walls[dir.wall] && inside(maze, nx, ny);
    });
    if (closed.length === 0) continue;
    const dir = shuffle(rng, closed)[0];
    cell.walls[dir.wall] = false;
    cellAt(maze, cell.x + dir.dx, cell.y + dir.dy).walls[dir.opposite] = false;
  }
  return maze;
}

// Cells you may step into from (x, y): open wall, and not sealed with brick.
// `extraBlocked` lets the rules ask "what if this cell were sealed too?".
export function openNeighbours(maze, sealed, x, y, extraBlocked) {
  const cell = cellAt(maze, x, y);
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!inside(maze, nx, ny)) continue;
    if (sealed.has(key(nx, ny))) continue;
    if (extraBlocked && extraBlocked.x === nx && extraBlocked.y === ny) continue;
    out.push({ x: nx, y: ny, dir });
  }
  return out;
}

// Breadth-first shortest path as a list of cells, start excluded, goal included.
export function shortestPath(maze, sealed, from, to, extraBlocked) {
  if (from.x === to.x && from.y === to.y) return [];
  const cameFrom = new Map();
  const seen = new Set([key(from.x, from.y)]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of openNeighbours(maze, sealed, current.x, current.y, extraBlocked)) {
      const k = key(next.x, next.y);
      if (seen.has(k)) continue;
      seen.add(k);
      cameFrom.set(k, current);
      if (next.x === to.x && next.y === to.y) {
        const path = [{ x: to.x, y: to.y }];
        let cursor = current;
        while (!(cursor.x === from.x && cursor.y === from.y)) {
          path.unshift({ x: cursor.x, y: cursor.y });
          cursor = cameFrom.get(key(cursor.x, cursor.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function reachable(maze, sealed, from, to, extraBlocked) {
  return shortestPath(maze, sealed, from, to, extraBlocked) !== null;
}

export function deadEnds(maze) {
  return maze.cells.filter((cell) => {
    const open = DIRS.filter((dir) => !cell.walls[dir.wall]).length;
    return open === 1;
  });
}
