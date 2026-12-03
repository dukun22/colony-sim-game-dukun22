// Render the game's staged screenshots with @napi-rs/canvas (no browser).
// Uses the game's own render.js + state.js + shots.js, so the pictures are
// the real game. Usage: node render-shots.mjs <outdir>
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRandom } from './game/src/random.js';
import { createWorld } from './game/src/state.js';
import { createRenderer } from './game/src/render.js';
import { stageShot } from './game/src/shots.js';

const outdir = process.argv[2] ?? './screenshots';
const shots = [
  { shot: 'play', file: '1-colony.jpg' },
  { shot: 'start', file: '2-title.jpg' },
  { shot: 'night', file: '3-night.jpg' },
  { shot: 'win', file: '4-victory.jpg' },
];

for (const { shot, file } of shots) {
  const rand = createRandom(1);
  const world = createWorld(rand);
  world.seed = 1;
  const scene = stageShot(shot, world, rand);
  const canvas = createCanvas(1280, 720);
  const renderer = createRenderer(canvas);
  // Paint twice like the browser shot path (fonts settle on the 2nd pass).
  renderer.draw(world, scene.screen, scene.best, 120, null, 1, false);
  renderer.draw(world, scene.screen, scene.best, 120, null, 1, false);
  const buf = canvas.toBuffer('image/jpeg', 82);
  writeFileSync(join(outdir, file), buf);
  console.log(file, buf.length, 'bytes');
}
console.log('done');
