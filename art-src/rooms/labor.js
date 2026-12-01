// Labor room - an outdoor work yard: packed-dirt floor, a plank fence and
// shed wall at the back, and one prop per station (see
// monsterjob-frontend/src/game/stations.js for which jobs use which).
//
// Props are 48 art pixels wide and 32 or 48 tall, drawn three-quarter
// top-down (top faces lighter than front faces), light from the top-left,
// at most 8 colours each, with a 1px free margin for the outline.
const { Bitmap, hash } = require('../lib/bitmap');

// ---- tiles (16x16) --------------------------------------------------------

function dirt(seed) {
  return new Bitmap(16, 16)
    .fill(0, 0, 16, 16, 'dirt')
    .speckle(0, 0, 16, 16, 'dirtDark', 0.07, seed)
    .speckle(0, 0, 16, 16, 'dirtLight', 0.05, seed + 50);
}

const FLOOR = dirt(1);

const FLOOR_PEBBLES = dirt(2)
  .fill(4, 9, 3, 1, 'stoneLight')
  .fill(4, 10, 3, 1, 'stone')
  .hline(4, 11, 3, 'dirtDark')
  .set(11, 4, 'stoneLight')
  .set(12, 4, 'stone')
  .hline(11, 5, 2, 'dirtDark');

const FLOOR_TUFT = dirt(3)
  .set(6, 9, 'grassLight')
  .set(9, 8, 'grassLight')
  .set(11, 10, 'grassLight')
  .set(7, 10, 'grass')
  .set(8, 9, 'grass')
  .set(9, 9, 'grass')
  .set(10, 10, 'grass')
  .hline(7, 11, 4, 'grassDark');

// Floor row right under the wall, darkened by the wall's shadow.
const FLOOR_EDGE = dirt(4)
  .fill(0, 0, 16, 3, 'dirtDark')
  .speckle(0, 3, 16, 2, 'dirtDark', 0.5, 9);

// Wall: 16x32 (two tiles high), horizontal planks under a cap beam.
function wall(seed) {
  const b = new Bitmap(16, 32);
  b.hline(0, 0, 16, 'woodLight').fill(0, 1, 16, 2, 'woodDark');
  for (let y = 3; y < 30; y++) {
    const r = (y - 3) % 6;
    b.hline(0, y, 16, r === 0 ? 'woodLight' : r === 5 ? 'woodDark' : 'wood');
  }
  for (let plank = 0; plank < 5; plank++) {
    const seam = Math.floor(hash(plank, seed, 3) * 14) + 1;
    b.vline(seam, 3 + plank * 6 + 1, 4, 'woodDark');
  }
  b.speckle(0, 3, 16, 27, 'woodDark', 0.03, seed);
  b.hline(0, 30, 16, 'woodDark').hline(0, 31, 16, 'outline');
  return b;
}

const WALL = wall(1);

const WALL_POST = wall(2)
  .fill(5, 0, 6, 1, 'woodLight')
  .vline(5, 1, 30, 'outline')
  .vline(10, 1, 30, 'outline')
  .vline(6, 1, 30, 'woodLight')
  .fill(7, 1, 2, 30, 'wood')
  .vline(9, 1, 30, 'woodDark');

const WALL_WINDOW = wall(3)
  .fill(3, 7, 10, 10, 'outline')
  .fill(4, 8, 8, 8, 'water')
  .set(5, 9, 'waterLight')
  .set(6, 9, 'waterLight')
  .set(5, 10, 'waterLight')
  .vline(8, 8, 8, 'woodDark')
  .hline(4, 12, 8, 'woodDark')
  .hline(2, 17, 12, 'woodLight')
  .hline(2, 18, 12, 'woodDark');

const WALL_TOOL = wall(4)
  .set(8, 5, 'outline')
  .vline(8, 6, 14, 'wood')
  .vline(7, 6, 14, 'outline')
  .vline(9, 6, 14, 'outline')
  .fill(6, 20, 5, 6, 'outline')
  .fill(7, 20, 3, 5, 'metal')
  .vline(7, 20, 4, 'metalLight');

const split = (b) => {
  const top = new Bitmap(16, 16);
  const bottom = new Bitmap(16, 16);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
    const c = b.get(x, y);
    if (c) (y < 16 ? top : bottom).set(x, y % 16, c);
  }
  return [top, bottom];
};

// Tileset order. Wall variants are stored as top/bottom pairs.
const TILES = [FLOOR, FLOOR_PEBBLES, FLOOR_TUFT, FLOOR_EDGE, ...[WALL, WALL_POST, WALL_WINDOW, WALL_TOOL].flatMap(split)];
const T = { floor: 0, pebbles: 1, tuft: 2, edge: 3, wall: 4, post: 6, window: 8, tool: 10 };

// Which tile goes where. Values are tile index | flipX << 8 | flipY << 9;
// plain floor tiles are flipped at random to hide the repeat.
const FLIP_X = 1 << 8;
const FLIP_Y = 1 << 9;
function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      const h = hash(col, row, 77);
      const flips = (hash(col, row, 5) < 0.5 ? FLIP_X : 0) | (hash(col, row, 6) < 0.5 ? FLIP_Y : 0);
      if (row < 2) {
        const w = hash(col, 0, 11);
        const kind = col % 5 === 0 ? T.post : w < 0.12 ? T.window : w < 0.22 ? T.tool : T.wall;
        line.push(kind + row);
      } else if (row === 2) {
        line.push(T.edge | (flips & FLIP_X));
      } else {
        line.push(h < 0.06 ? T.pebbles : h < 0.12 ? T.tuft : T.floor | flips);
      }
    }
    out.push(line);
  }
  return out;
}

// ---- props ----------------------------------------------------------------

// Quarry face with a timbered mine entrance, and rails running out of it
// to a coal cart parked beside the entrance.
function quarry() {
  const b = new Bitmap(48, 48);
  const inRock = (x, y) =>
    y <= 38 &&
    (((x - 22) / 21) ** 2 + ((y - 26) / 17) ** 2 <= 1 ||
      ((x - 11) / 10) ** 2 + ((y - 14) / 9) ** 2 <= 1 ||
      ((x - 31) / 12) ** 2 + ((y - 11) / 9) ** 2 <= 1 ||
      ((x - 42) / 5) ** 2 + ((y - 30) / 8) ** 2 <= 1);
  for (let y = 1; y <= 38; y++) for (let x = 1; x <= 46; x++) if (inRock(x, y)) b.set(x, y, 'stone');
  // lit tops, shaded right and bottom sides, so the rock has form
  b.recolour((c, x, y) => !inRock(x, y - 2) || !inRock(x - 2, y - 1), 'stoneLight');
  b.recolour((c, x, y) => c === 'stone' && (!inRock(x + 2, y + 1) || !inRock(x, y + 3)), 'stoneDark');
  // shaded base: solid dark at the bottom, dithered into the mid tone above
  b.recolour((c, x, y) => c === 'stone' && (y >= 33 || (y >= 29 && (x + y) % 2 === 0)), 'stoneDark');
  // boulder seams
  b.line(6, 22, 12, 19, 'stoneDark').line(12, 19, 14, 24, 'stoneDark');
  b.line(29, 20, 35, 17, 'stoneDark').line(35, 17, 40, 21, 'stoneDark');
  b.line(20, 6, 22, 11, 'stoneDark').line(22, 11, 27, 9, 'stoneDark');
  b.speckle(4, 4, 40, 32, 'stoneDark', 0.025, 21);
  // mine entrance, left of centre, fully visible
  b.fill(10, 23, 13, 16, 'coal').ellipse(16, 23, 6, 3, 'coal', (x, y) => y <= 23);
  b.fill(8, 20, 2, 19, 'wood').vline(9, 20, 19, 'woodDark');
  b.fill(23, 20, 2, 19, 'wood').vline(24, 20, 19, 'woodDark');
  b.fill(7, 18, 19, 3, 'wood').hline(7, 20, 19, 'woodDark');
  b.set(13, 30, 'metal').set(18, 33, 'metal'); // a lamp glint in the dark
  // rails out of the tunnel and along the front
  for (let x = 12; x <= 45; x += 3) b.vline(x, 40, 6, 'woodDark');
  b.hline(10, 41, 36, 'metal').hline(10, 44, 36, 'metal');
  // coal cart on the rails, beside the entrance
  b.fill(28, 31, 16, 9, 'wood').hline(28, 31, 16, 'woodDark').hline(28, 39, 16, 'woodDark');
  b.vline(28, 31, 9, 'woodDark').vline(43, 31, 9, 'woodDark').vline(33, 32, 7, 'woodDark').vline(38, 32, 7, 'woodDark');
  b.ellipse(36, 30, 7, 3, 'coal', (x, y) => y <= 31).set(33, 28, 'stone').set(37, 29, 'stone').set(40, 29, 'stone');
  b.ellipse(31, 42, 2, 2, 'coal').ellipse(40, 42, 2, 2, 'coal').set(31, 42, 'metal').set(40, 42, 'metal');
  return b.outline();
}

// Tilled crop rows with leafy cabbages, a paddock fence and a hay bale.
function field() {
  const b = new Bitmap(48, 32);
  b.fill(1, 6, 30, 24, 'dirtDark');
  for (let y = 8; y < 28; y += 6) b.fill(1, y, 30, 3, 'dirt');
  b.hline(1, 29, 30, 'dirtDark');
  for (let y = 8, row = 0; y < 28; y += 6, row++) {
    for (let x = 4 + (row % 2) * 3; x < 29; x += 6) {
      // a small round cabbage: dark base, mid body, lit top-left leaf
      b.fill(x - 2, y, 5, 2, 'grass').fill(x - 1, y - 1, 3, 1, 'grass');
      b.set(x - 1, y - 1, 'grassLight').set(x - 2, y, 'grassLight').set(x, y - 1, 'grassLight');
      b.hline(x - 2, y + 2, 5, 'dirtDark');
    }
  }
  // fence
  [33, 44].forEach((x) => b.fill(x, 3, 2, 23, 'wood').vline(x + 1, 3, 23, 'woodDark'));
  [8, 15].forEach((y) => b.fill(32, y, 15, 2, 'wood').hline(32, y + 1, 15, 'woodDark'));
  // hay bale in front of the fence
  b.fill(35, 19, 11, 10, 'hay').hline(35, 19, 11, 'hay').hline(35, 28, 11, 'woodDark');
  b.vline(38, 19, 10, 'woodDark').vline(42, 19, 10, 'woodDark');
  b.speckle(35, 22, 11, 6, 'dirt', 0.12, 31);
  return b.outline();
}

// A stone well with a little roof, and a fishing pond in front of it.
function pond() {
  const b = new Bitmap(48, 48);
  // well (behind)
  b.fill(31, 24, 14, 12, 'stone');
  [28, 32].forEach((y) => b.hline(31, y, 14, 'stoneDark'));
  [[34, 24], [40, 24], [37, 28], [43, 28], [34, 32], [40, 32]].forEach(([x, y]) => b.vline(x, y, 4, 'stoneDark'));
  b.hline(31, 35, 14, 'stoneDark');
  b.ellipse(38, 24, 7, 3, 'stoneLight').ellipse(38, 24, 5, 1, 'stoneDark');
  [31, 43].forEach((x) => b.fill(x, 9, 2, 16, 'wood').vline(x + 1, 9, 16, 'woodDark'));
  for (let y = 3; y <= 9; y++) {
    const half = 2 + (y - 3);
    b.hline(38 - half, y, half * 2 + 1, y === 9 ? 'woodDark' : 'wood');
  }
  for (let x = 32; x <= 44; x += 3) b.vline(x, 6, 3, 'woodDark');
  b.hline(33, 12, 10, 'woodDark').vline(38, 13, 8, 'woodDark').fill(36, 20, 5, 3, 'wood').hline(36, 22, 5, 'woodDark');
  // pond (in front)
  b.ellipse(17, 36, 16, 10, 'stone');
  b.ellipse(17, 36, 16, 10, 'stoneLight', (x, y) => y <= 30 || (x <= 5 && y <= 36));
  b.ellipse(17, 37, 13, 7, 'stoneDark');
  b.ellipse(17, 38, 13, 6, 'water');
  b.hline(9, 36, 4, 'waterLight').hline(19, 40, 5, 'waterLight').hline(22, 35, 2, 'waterLight');
  return b.outline();
}

// Stacked logs and a saw bench with a big circular blade standing up out
// of the table, teeth and all.
function sawmill() {
  const b = new Bitmap(48, 32);
  b.ellipse(31, 29, 12, 2, 'cream');
  b.fill(20, 20, 2, 10, 'woodDark').fill(42, 20, 2, 10, 'woodDark');
  // bench top and the log being cut
  b.fill(16, 15, 30, 3, 'woodLight').fill(16, 18, 30, 2, 'wood').hline(16, 19, 30, 'woodDark');
  b.fill(17, 10, 18, 5, 'wood').hline(18, 10, 16, 'woodLight').hline(17, 14, 18, 'woodDark');
  b.speckle(19, 11, 15, 3, 'woodDark', 0.18, 41);
  b.ellipse(17, 12, 2, 2, 'woodLight').set(17, 12, 'woodDark');
  // blade standing up out of the bench, in front of the log: a half disc
  // with a lit top-left, a dark hub and notched teeth around the rim
  const bx = 37;
  const by = 15;
  const r = 8;
  b.ellipse(bx, by, r, r, 'metal', (x, y) => y < by);
  b.ellipse(bx, by, r - 2, r - 2, 'metalLight', (x, y) => y < by - 2 && x < bx);
  b.ellipse(bx, by, r - 4, r - 4, 'metal', (x, y) => y < by);
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    const x = Math.round(bx + Math.cos(a) * (r + 1));
    const y = Math.round(by + Math.sin(a) * (r + 1));
    if (y < by && i % 2 === 0) b.set(x, y, 'metal');
  }
  b.fill(bx - 1, by - 3, 3, 3, 'woodDark').set(bx, by - 2, 'metalLight');
  b.fill(16, 15, 30, 1, 'woodLight');
  // log pile, ends facing us
  [[5, 25], [13, 25], [9, 18]].forEach(([x, y]) => {
    b.ellipse(x, y, 4, 4, 'woodDark').ellipse(x, y, 3, 3, 'woodLight').ellipse(x, y, 1, 1, 'wood').set(x, y, 'woodDark');
  });
  return b.outline();
}

// A half-built stone wall inside a wooden scaffold, with a ladder and flag.
function scaffold() {
  const b = new Bitmap(48, 48);
  const tops = [14, 14, 18, 22, 22, 26, 30, 30];
  tops.forEach((top, i) => {
    const x = 3 + i * 5;
    b.fill(x, top, 5, 46 - top, 'stone');
    b.hline(x, top, 5, 'stoneLight');
  });
  for (let y = 18; y < 46; y += 4) {
    for (let x = 3; x < 43; x++) if (b.get(x, y) === 'stone') b.set(x, y, 'stoneDark');
    for (let x = 3 + ((y / 4) % 2) * 3; x < 43; x += 6) for (let j = 1; j < 4; j++) if (b.get(x, y + j) === 'stone') b.set(x, y + j, 'stoneDark');
  }
  b.hline(3, 45, 40, 'stoneDark');
  b.fill(36, 40, 6, 5, 'brick').hline(36, 42, 6, 'stoneDark').vline(39, 40, 2, 'stoneDark');
  [4, 23, 42].forEach((x) => b.fill(x, 3, 2, 44, 'wood').vline(x + 1, 3, 44, 'woodDark'));
  [12, 28].forEach((y) => b.fill(2, y, 44, 2, 'woodLight').hline(2, y + 2, 44, 'wood').hline(2, y + 3, 44, 'woodDark'));
  b.vline(30, 14, 32, 'woodDark').vline(35, 14, 32, 'woodDark');
  for (let y = 17; y < 46; y += 4) b.hline(31, y, 4, 'wood');
  b.fill(42, 1, 2, 2, 'wood').fill(44, 1, 3, 3, 'brick');
  return b.outline();
}

// Stacked crates, a hand truck with sacks, and a broom.
function loading() {
  const b = new Bitmap(48, 32);
  const crate = (x, y, w, h, top) => {
    b.fill(x, y, w, top, 'woodLight').hline(x, y + top - 1, w, 'wood');
    b.fill(x, y + top, w, h - top, 'wood');
    b.hline(x, y + top, w, 'woodDark').hline(x, y + h - 1, w, 'woodDark');
    b.vline(x, y + top, h - top, 'woodDark').vline(x + w - 1, y + top, h - top, 'woodDark');
    b.line(x + 1, y + h - 2, x + w - 2, y + top + 1, 'woodDark');
  };
  crate(2, 13, 16, 17, 4);
  crate(5, 4, 11, 10, 3);
  crate(20, 19, 11, 11, 3);
  // hand truck with two sacks
  b.vline(34, 5, 23, 'metal').hline(32, 5, 3, 'metal').hline(34, 27, 9, 'metal');
  const sack = (cx, cy) => {
    b.ellipse(cx, cy, 4, 3, 'cream');
    b.recolour((c, x, y) => c === 'cream' && (x >= cx + 2 || y >= cy + 2), 'hay');
    b.set(cx, cy - 3, 'woodDark').set(cx - 1, cy - 4, 'cream').set(cx + 1, cy - 4, 'cream');
  };
  sack(39, 23);
  sack(39, 15);
  b.ellipse(36, 28, 2, 2, 'woodDark').set(36, 28, 'metal');
  // broom leaning at the side
  b.line(46, 4, 44, 24, 'wood');
  b.fill(42, 25, 5, 4, 'hay').hline(42, 25, 5, 'woodDark');
  return b.outline();
}

module.exports = {
  room: 'Labor',
  slug: 'labor',
  tiles: TILES,
  grid,
  props: { quarry: quarry(), field: field(), pond: pond(), sawmill: sawmill(), scaffold: scaffold(), loading: loading() }
};
