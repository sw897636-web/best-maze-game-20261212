// Crumb Wall hands itself in (Node 22, standard library only).
//
// The game is the static site under game/: game/index.html opens in desktop
// Chrome and plays offline, keyboard and mouse, with no network request.
// This program copies game/ and screenshots/ from beside this file to
// /output (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader)
// and writes /output/dossier.json with buildDossier from the vendored
// make.fun library, so the judge reads exactly the game that was built.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// others refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}
// buildDossier is deterministic for the same game/ and screenshots/, so two
// runs of this program write byte-identical dossier.json files. If it refuses
// the entry (a cap exceeded, a screenshot too large), say why and fail loudly
// instead of handing in a half-written output.
try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  console.error("Crumb Wall: no dossier.json written: " + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
if (process.exitCode !== 1) {
  console.log("Crumb Wall dossier written to " + join(out, "dossier.json"));
}
