// Copies the MediaPipe Hands runtime (wasm + model files) from node_modules into
// public/mediapipe/hands so the camera check works offline and without a CDN.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../node_modules/@mediapipe/hands');
const dest = resolve(here, '../public/mediapipe/hands');
const wanted = (f) => /\.(wasm|tflite|binarypb|data)$/.test(f) || /^hands_solution.*\.js$/.test(f) || f === 'hands.js';

mkdirSync(dest, { recursive: true });
for (const file of readdirSync(src).filter(wanted)) {
  cpSync(join(src, file), join(dest, file));
}
console.log(`[copy-mediapipe] copied MediaPipe Hands assets to ${dest}`);
