#!/usr/bin/env node
/* Write assets/ascii/plant.txt — the finished frame of the sprout.

   plant.js is the source of truth for the animation; the browser grows
   it from soil to bloom. This writes the last frame only, so a page with
   no JavaScript still shows a plant instead of a patch of dirt. */
import { writeFileSync } from 'node:fs';
import { plantFrame, PLANT_ROWS, PLANT_COLS } from '../plant.js';

const frame = plantFrame(1);
const rows = frame.split('\n');

if (rows.length !== PLANT_ROWS) {
  throw new Error(`plant: expected ${PLANT_ROWS} rows, got ${rows.length}`);
}
for (const row of rows) {
  if (row.length > PLANT_COLS) throw new Error(`plant: row wider than ${PLANT_COLS}: ${row}`);
}

const out = new URL('../assets/ascii/plant.txt', import.meta.url);
writeFileSync(out, `${frame}\n`);

const ink = rows.reduce((n, r) => n + [...r].filter((c) => c !== ' ').length, 0);
console.log(`plant: ${rows.length} rows, ${Math.max(...rows.map((r) => r.length))} cols, ${ink} inked cells`);