// Brinewick Ledger — the hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/: a canvas harbour, fourteen
// code-drawn species, a day that runs from the six o'clock bell to dusk, and
// not one network request. This program's only job is to hand that game in:
// it mirrors game/ and screenshots/ into the output directory (the grader's
// /output, or MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json
// beside them with the kit's vendored buildDossier, under the same caps the
// scorer applies. Two runs over the same repository write identical bytes:
// nothing here reads a clock, a random source, or the network.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty. text_max_bytes shapes the dossier text;
// the rest make this program refuse exactly what the gate would refuse
// (a fifth screenshot, an image over 256 KiB, a game tree past its limits).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireDirectory(name: string): string {
  const path = join(repoRoot, name);
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`Brinewick Ledger hand-in: ${name}/ is missing beside main.ts`);
  }
  return path;
}

function mirrorTree(name: string): void {
  const from = requireDirectory(name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function screenshotNames(): string[] {
  const dir = join(repoRoot, 'screenshots');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  mirrorTree('game');
  mirrorTree('screenshots');

  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  const shots = screenshotNames();
  const cover = shots.length > 0 ? shots[0] : '(none)';
  console.log('Brinewick Ledger handed in:');
  console.log(`  game/ and screenshots/ copied to ${outputDir}`);
  console.log(`  screenshots: ${shots.length} (cover: ${cover})`);
  console.log(`  dossier.json: ${dossier.length} bytes`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // The grader hides a run's output, so a local run is where a refusal
    // gets read: name the cap that refused and stop with a failing code.
    console.error(`Brinewick Ledger hand-in refused: ${err.message}`);
    if (err.limit) console.error(`  cap that refused: ${err.limit}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
