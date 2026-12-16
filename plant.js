/* ————————————————————————————————————————————————
   plant.js — a sprout, drawn in text, grown by time.

   plantFrame(t) is a PURE function of t (0..1): no Math.random, no
   Date.now, no DOM. Any frame can be reproduced exactly, which is what
   makes the ?t= seek harness honest — and what lets the no-JS <pre>
   ship the finished frame verbatim.

   Monospace cells are roughly 0.5 wide:tall, so every shape here is
   authored against that ratio: a leaf 5 columns across is 3 rows tall,
   about 3.0em × 3.0em on screen. IBM Plex Mono at line-height 1.3 gives
   a 0.46 cell, close enough that nothing is stretched.

   Stems, leaves and the bloom are hand-cut stamps — the same idiom as
   tools/hero-banner.txt. Time only decides which stamps exist and how
   far the stem has climbed.
   ———————————————————————————————————————————————— */

export const PLANT_COLS = 30;
export const PLANT_ROWS = 16;

const GROUND = PLANT_ROWS - 1; // last row: the soil
const CX = (PLANT_COLS - 1) >> 1; // 14
const STEM_TOP = 3; // row the finished stem reaches
const SOIL_ROW = '.,._.,-. -.,._.,.'; // centred on CX, stem gap at index 8

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** progress of t across the window [a,b] → 0..1 */
const span = (t, a, b) => clamp01((t - a) / (b - a));
/** ease-out cubic: growth decelerates into place */
const ease = (t) => 1 - (1 - t) ** 3;

/* ————— hand-cut stamps —————
   Each leaf is anchored so its inner edge touches the stem column, and
   grows in three sizes: a bud, an unfurling blade, a full leaf. */
const LEAF = {
  1: { right: ['.'], left: ['.'] },
  2: { right: ['.-.', "'-'"], left: ['.-.', "'-'"] },
  3: { right: [' .-.', '(   )', " '-'"], left: ['.-. ', '(   )', "-' "] },
};
// column offset of each stamp's top-left, relative to the stem column
const LEAF_X = { 1: { right: 1, left: -1 }, 2: { right: 1, left: -3 }, 3: { right: 1, left: -5 } };
// row offset, so the stamp is centred on the pair's row
const LEAF_Y = { 1: 0, 2: -1, 3: -1 };

// the bloom: three rows, centred on the stem, sitting on its tip
const BLOOM = ['.-.', '(*)', "'-'"];

class Grid {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = Array.from({ length: rows }, () => Array(cols).fill(' '));
  }
  put(x, y, ch) {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    this.cells[y][x] = ch;
  }
  /** stamp rows so its top-left lands on (x, y) */
  stamp(x, y, rows) {
    rows.forEach((row, i) => {
      [...row].forEach((ch, j) => {
        if (ch !== ' ') this.put(x + j, y + i, ch);
      });
    });
  }
  toString() {
    return this.cells.map((r) => r.join('').replace(/\s+$/, '')).join('\n');
  }
}

/**
 * @param {number} t 0..1 — the whole growth cycle
 * @returns {string} PLANT_ROWS lines, trailing space trimmed per row
 */
export function plantFrame(t) {
  const g = new Grid(PLANT_COLS, PLANT_ROWS);
  const now = clamp01(t);

  /* the stem's climb is worked out first: the seed gives up its row to it */
  const climb = ease(span(now, 0.18, 0.88));
  const reach = Math.round(climb * (GROUND - 1 - STEM_TOP));
  const top = GROUND - 1 - reach;

  /* 1 — soil, laid outward from the middle */
  const soil = ease(span(now, 0.02, 0.16));
  if (soil > 0) {
    const half = Math.round(soil * (SOIL_ROW.length >> 1));
    for (let i = -half; i <= half; i++) {
      const ch = SOIL_ROW[(SOIL_ROW.length >> 1) + i];
      if (ch && ch !== ' ') g.put(CX + i, GROUND, ch);
    }
  }

  /* 2 — a seed sitting in the soil, until the shoot claims that row */
  if (climb <= 0 && now > 0.04) g.put(CX, GROUND - 1, now > 0.14 ? ',' : 'o');

  /* 3 — the stem climbs out of it */
  if (climb > 0) for (let y = GROUND - 1; y >= top; y--) g.put(CX, y, '|');

  /* 4 — leaves unfurl one at a time, biggest at the base, alternating
        sides so the silhouette never stacks into a ladder */
  const leaves = [
    { row: GROUND - 3, sides: ['left', 'right'], at: 0.32 },
    { row: GROUND - 6, sides: ['right'], at: 0.5 },
    { row: GROUND - 8, sides: ['left'], at: 0.68 },
  ];
  for (const l of leaves) {
    if (top > l.row) continue; // the stem has not reached it yet
    const open = span(now, l.at, l.at + 0.18);
    if (open <= 0) continue;
    const grown = open < 0.4 ? 1 : open < 0.7 ? 2 : 3;
    for (const side of l.sides) {
      // the higher a leaf sits, the smaller it stays
      const size = Math.min(grown, l.row < GROUND - 7 ? 2 : 3);
      const y = l.row + LEAF_Y[size];
      g.stamp(CX + LEAF_X[size][side], y, LEAF[size][side]);
    }
  }

  /* 5 — the bloom opens on the finished stem */
  const bloom = span(now, 0.86, 1);
  if (bloom > 0) {
    if (bloom < 0.5) g.put(CX, top - 1, '.');
    else g.stamp(CX - 1, top - 3, BLOOM);
  }

  return g.toString();
}