// Twinlight hand-in program (Node 22, standard library only).
// Copies the static game in game/ and the screenshots in screenshots/ beside this
// file into /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, byte for byte the way
// the gate rebuilds it. The copy is deterministic: same repository, same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly here rather than hand the gate an entry it must refuse:
// the game page and 3 or 4 screenshots have to sit beside this file.
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('Twinlight: game/index.html is missing beside main.ts');
}
const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`Twinlight: screenshots/ holds ${shots.length} files, the gate wants 3 or 4`);
}
for (const name of shots) {
  if (!name.toLowerCase().endsWith('.png')) {
    throw new Error(`Twinlight: screenshot ${name} is not a .png file`);
  }
}
console.log(`Twinlight: hand-in check passed (${shots.length} screenshots: ${shots.join(', ')})`);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('Twinlight: game/, screenshots/ and dossier.json written to', out);

// Friendly size report: warn well before the gate caps bite, and note the
// screenshot dimensions the dossier expects so a re-shoot stays consistent.
const dossierBytes = Buffer.byteLength(dossier, 'utf8');
if (dossierBytes > caps.text_max_bytes * 0.85) {
  console.warn(
    `Twinlight: warning, dossier.json is ${dossierBytes} bytes, `
    + `over 85% of the ${caps.text_max_bytes}-byte text cap`,
  );
} else {
  console.log(`Twinlight: dossier.json is ${dossierBytes} of ${caps.text_max_bytes} bytes`);
}
for (const name of shots) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  const note = bytes > caps.screenshots.max_bytes
    ? ' — over the per-screenshot cap!'
    : '';
  console.log(`Twinlight: screenshot ${name} is ${bytes} bytes (1280x720 expected)${note}`);
}
