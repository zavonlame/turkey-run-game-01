// Gobble Run's hand-in (Node 22, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads
// offline — and the screenshots in screenshots/ are renders of that game
// taken beforehand in a browser, at 1280x720, one per scene the judge must
// see (title, farmyard run, kitchen run, escaped). This program copies both
// to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. It never launches a browser and never touches
// the network: the grader's container has no Chrome and no network, so the
// screenshots are pre-rendered and committed, never generated here.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  throw new Error(`gobble-run hand-in: ${message}`);
}

function pngSize(bytes: Buffer): { width: number; height: number } {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature)) fail('a screenshot is not a PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) fail('a screenshot is not a JPEG');
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) fail('a JPEG screenshot is malformed');
    const marker = bytes[offset + 1];
    if (marker === 0xd9) break;
    const length = bytes.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  fail('a JPEG screenshot has no frame header');
}

function checkShot(path: string): void {
  const bytes = readFileSync(path);
  if (bytes.length > 262144) fail(`${path} is over 256 KiB`);
  const size = bytes[0] === 0x89 ? pngSize(bytes) : jpegSize(bytes);
  const longSide = Math.max(size.width, size.height);
  const shortSide = Math.min(size.width, size.height);
  if (longSide > 1280) fail(`${path} is wider than 1280 px`);
  if (shortSide < 480) fail(`${path} is shorter than 480 px on its short side`);
}

function checkGame(): void {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) fail('game/index.html is missing');
  if (statSync(index).size > 1048576) fail('game/index.html is over 1 MiB');
  const entries = readdirSync(join(here, 'game'), { recursive: true });
  if (entries.length > 993) fail('game/ holds more than 993 files');
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (!existsSync(join(here, 'screenshots'))) fail('screenshots/ is missing');
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  const shots = readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images, not 3 or 4`);
  for (const name of shots) checkShot(join(here, 'screenshots', name));
  // The scorer's own caps (reference/gate.json): only text_max_bytes shapes
  // the bytes; the others refuse an entry the scorer would refuse.
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
  console.log(`handed in ${shots.length} screenshots and the game to ${out}`);
}

checkGame();
handIn();
