// Crumb Wall tuning: levels, palette and the numbers every other file reads.

export const LEVELS = [
  { name: "The Pantry", cols: 15, rows: 11, crumbs: 8, smashes: 2, jams: 3, mothStepMs: 620, braid: 0.16 },
  { name: "The Brick Oven", cols: 19, rows: 13, crumbs: 9, smashes: 2, jams: 3, mothStepMs: 520, braid: 0.13 },
  { name: "The Sealed Cellar", cols: 23, rows: 15, crumbs: 11, smashes: 3, jams: 4, mothStepMs: 440, braid: 0.11 },
];

export const PLAYER_CELLS_PER_SECOND = 5.4;
export const SEAL_DELAY_MS = 380;
export const CATCH_PENALTY_SECONDS = 10;
export const RESTART_PENALTY_SECONDS = 15;
export const MOTH_GNAW_MS = 5200;

export const PALETTE = {
  night: "#171126",
  panel: "#241a3d",
  parchment: "#f6e7c8",
  parchmentDim: "#3a2f52",
  floorSeen: "#f2d492",
  floorTrail: "#e9b95f",
  floorUnseen: "#2c2247",
  wall: "#57457f",
  wallTop: "#7a63a8",
  brick: "#c6503a",
  brickDark: "#8f3325",
  crumb: "#ffb63d",
  exit: "#e83a4e",
  exitGlow: "#ff7a5c",
  player: "#2ec4b6",
  moth: "#f4f1de",
  mothWing: "#b8a9e8",
  jam: "#d6336c",
  ink: "#241a3d",
};
