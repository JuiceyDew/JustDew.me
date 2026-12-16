#!/usr/bin/env node
/* Print plant frames so the growth can be judged in a terminal.
   usage: node tools/gen-plant.mjs [t1,t2,...]   (0..1)          */
import { plantFrame, PLANT_COLS, PLANT_ROWS } from '../plant.js';

const arg = process.argv[2];
const ts = arg ? arg.split(',').map(Number) : [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];

for (const t of ts) {
  const f = plantFrame(t);
  const rows = f.split('\n');
  console.log(`── t=${t.toFixed(2)}  ${rows.length} rows, max ${Math.max(...rows.map((r) => r.length))} cols`);
  console.log(rows.map((r) => r.padEnd(PLANT_COLS, '·')).join('\n'));
  console.log('');
}