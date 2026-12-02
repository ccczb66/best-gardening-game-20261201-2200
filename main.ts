// Sprout Valley — entrypoint (Node 22, standard library only).
//
// What gets judged is game/: static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request),
// plus the 3-4 screenshots in screenshots/ (first by name is the cover).
// This file only stages both folders into the output directory and has the
// vendored make.fun library write the dossier.json the judge reads.
//
// Local run (the grader uses /output instead of out/):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stage(): void {
  mkdirSync(dest, { recursive: true });
  cpSync(join(root, 'game'), join(dest, 'game'), { recursive: true });
  mkdirSync(join(dest, 'screenshots'), { recursive: true });
  if (existsSync(join(root, 'screenshots'))) {
    cpSync(join(root, 'screenshots'), join(dest, 'screenshots'), { recursive: true });
  }
}

// Caps from the kit's reference/gate.json. text_max_bytes shapes the dossier;
// the others mirror refusals the scorer would make: at most 4 screenshots,
// each at most 256 KiB; game/ at most 993 files and 48 MiB in all; no path
// under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stage();
try {
  writeFileSync(join(dest, 'dossier.json'), buildDossier(dest, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The library stops at the first refusal and says what it is; print that
  // and exit 1 so a local run shows the problem before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
