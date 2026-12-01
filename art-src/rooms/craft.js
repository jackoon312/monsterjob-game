// Craft room - an indoor workshop: dark floorboards, a brick wall with
// shelves, hanging pans and a window, and one prop per station (see
// monsterjob-frontend/src/game/stations.js for which jobs use which).
//
// Same rules as the Labor room: 48 art pixels wide, 32 or 48 tall,
// three-quarter top-down, light from the top-left, at most 8 colours each,
// 1px free margin for the outline.
const { Bitmap, hash } = require('../lib/bitmap');
const { splitWall, FLIP_X } = require('../lib/roomKit');

// ---- tiles (16x16) --------------------------------------------------------

// Horizontal floorboards, 4px each, with staggered butt joints.
function boards(seed) {
  const b = new Bitmap(16, 16).fill(0, 0, 16, 16, 'board');
  for (let i = 0; i < 4; i++) {
    b.hline(0, i * 4 + 3, 16, 'boardDark');
    b.vline(Math.floor(hash(i, seed, 1) * 15), i * 4, 3, 'boardDark');
    b.speckle(0, i * 4, 16, 3, 'boardLight', 0.06, seed * 10 + i);
  }
  return b;
}

const FLOOR = boards(1);
const FLOOR_B = boards(2);
const FLOOR_KNOT = boards(3).set(10, 5, 'boardDark').set(11, 5, 'boardDark').set(10, 4, 'boardLight');
const FLOOR_EDGE = boards(4).fill(0, 0, 16, 3, 'boardDark').speckle(0, 3, 16, 1, 'boardDark', 0.5, 9);

// Wall: 16x32, a wooden beam on top, brickwork, a skirting board below.
function brickWall(seed) {
  const b = new Bitmap(16, 32);
  b.hline(0, 0, 16, 'woodLight').fill(0, 1, 16, 2, 'woodDark');
  for (let y = 3; y < 28; y++) {
    const r = (y - 3) % 4;
    const row = Math.floor((y - 3) / 4);
    b.hline(0, y, 16, r === 3 ? 'brickDark' : 'brick');
    if (r !== 3) for (let x = row % 2 ? 4 : 0; x < 16; x += 8) b.set(x, y, 'brickDark');
  }
  b.speckle(0, 3, 16, 25, 'brickDark', 0.04, seed);
  b.hline(0, 28, 16, 'woodLight').hline(0, 29, 16, 'wood').hline(0, 30, 16, 'woodDark').hline(0, 31, 16, 'outline');
  return b;
}

const WALL = brickWall(1);

const WALL_SHELF = brickWall(2)
  // jars on a small shelf
  .fill(1, 7, 6, 8, 'outline').fill(2, 8, 4, 6, 'cream').hline(2, 8, 4, 'woodDark')
  .fill(7, 9, 5, 6, 'outline').fill(8, 10, 3, 4, 'potion').hline(8, 10, 3, 'woodLight')
  .fill(12, 6, 4, 9, 'outline').fill(13, 7, 2, 7, 'waterLight')
  .hline(0, 15, 16, 'woodLight').hline(0, 16, 16, 'wood').hline(0, 17, 16, 'outline')
  .vline(3, 18, 2, 'woodDark').vline(12, 18, 2, 'woodDark');

const WALL_PANS = brickWall(3)
  .hline(1, 5, 14, 'metal').hline(1, 6, 14, 'outline')
  .vline(4, 7, 3, 'outline').ellipse(4, 13, 3, 3, 'outline').ellipse(4, 13, 2, 2, 'metal').set(3, 12, 'metalLight')
  .vline(11, 7, 7, 'outline').vline(12, 7, 7, 'metal').fill(10, 14, 4, 3, 'outline').fill(11, 14, 2, 2, 'metal');

const WALL_WINDOW = brickWall(4)
  .fill(3, 6, 10, 11, 'outline')
  .fill(4, 7, 8, 9, 'water')
  .set(5, 8, 'waterLight')
  .set(6, 8, 'waterLight')
  .set(5, 9, 'waterLight')
  .vline(8, 7, 9, 'woodDark')
  .hline(4, 11, 8, 'woodDark')
  .hline(2, 17, 12, 'woodLight')
  .hline(2, 18, 12, 'woodDark');

const TILES = [FLOOR, FLOOR_B, FLOOR_KNOT, FLOOR_EDGE, ...[WALL, WALL_SHELF, WALL_PANS, WALL_WINDOW].flatMap(splitWall)];
const T = { floor: 0, floorB: 1, knot: 2, edge: 3, wall: 4, shelf: 6, pans: 8, window: 10 };

// Floorboards are only flipped sideways: flipping them vertically would
// misalign the board seams between neighbouring tiles.
function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      const h = hash(col, row, 78);
      const flip = hash(col, row, 5) < 0.5 ? FLIP_X : 0;
      if (row < 2) {
        // Placed on a pattern, not at random: each 10-tile station column
        // gets one window and one shelf or pan rack, alternating.
        const c = col % 10;
        const odd = Math.floor(col / 10) % 2 === 1;
        const kind = c === 2 ? T.window : c === 6 ? (odd ? T.pans : T.shelf) : T.wall;
        line.push(kind + row);
      } else if (row === 2) {
        line.push(T.edge | flip);
      } else {
        line.push((h < 0.05 ? T.knot : h < 0.5 ? T.floorB : T.floor) | flip);
      }
    }
    out.push(line);
  }
  return out;
}

// ---- props ----------------------------------------------------------------

// A kitchen counter with fresh loaves, and a brick bread oven glowing inside.
function kitchen() {
  const b = new Bitmap(48, 48);
  // oven
  b.fill(38, 3, 5, 14, 'brick').vline(42, 3, 14, 'brickDark').hline(38, 3, 5, 'brickDark');
  b.ellipse(36, 22, 9, 8, 'brick', (x, y) => y <= 22).fill(27, 22, 19, 18, 'brick');
  for (let y = 18; y < 40; y += 4) {
    for (let x = 27; x <= 45; x++) if (b.get(x, y) === 'brick') b.set(x, y, 'brickDark');
    for (let x = 27 + ((y / 4) % 2) * 3; x <= 45; x += 6) for (let j = 1; j < 4; j++) if (b.get(x, y + j) === 'brick') b.set(x, y + j, 'brickDark');
  }
  b.vline(45, 18, 22, 'brickDark').hline(27, 39, 19, 'brickDark');
  b.fill(31, 29, 11, 9, 'outline').ellipse(36, 29, 5, 2, 'outline', (x, y) => y <= 29);
  b.fill(32, 31, 9, 6, 'ember').ellipse(36, 34, 3, 2, 'hay');
  // counter
  b.fill(1, 22, 27, 5, 'cream').hline(1, 26, 27, 'woodDark');
  b.fill(1, 27, 27, 19, 'wood').hline(1, 45, 27, 'woodDark');
  [[3, 13], [15, 25]].forEach(([x0, x1]) => {
    b.hline(x0, 30, x1 - x0 + 1, 'woodDark').hline(x0, 43, x1 - x0 + 1, 'woodDark');
    b.vline(x0, 30, 14, 'woodDark').vline(x1, 30, 14, 'woodDark');
    b.set(x1 - 2, 36, 'hay');
  });
  // loaves on the counter
  [[7, 21], [16, 21]].forEach(([x, y]) => {
    b.ellipse(x, y, 4, 2, 'hay');
    b.hline(x - 4, y + 2, 9, 'woodDark');
    b.set(x - 2, y - 1, 'woodDark').set(x, y - 1, 'woodDark').set(x + 2, y - 1, 'woodDark');
  });
  b.ellipse(24, 21, 2, 1, 'cream').hline(22, 22, 5, 'woodDark');
  return b.outline();
}

// A banded brewing vat with a tap, and a lab bench with bubbling flasks.
function brewing() {
  const b = new Bitmap(48, 48);
  // vat
  b.ellipse(13, 29, 11, 17, 'wood', (x, y) => y >= 13 && y <= 45);
  for (let x = 5; x <= 21; x += 4) for (let y = 14; y <= 44; y++) if (b.get(x, y) === 'wood') b.set(x, y, 'woodDark');
  b.recolour((c, x, y) => c === 'wood' && !b.get(x + 3, y), 'woodDark');
  b.recolour((c, x, y) => c === 'wood' && !b.get(x - 2, y), 'woodLight');
  [18, 38].forEach((y) => {
    for (let x = 1; x <= 25; x++) if (b.get(x, y)) b.set(x, y, 'metal');
  });
  b.ellipse(13, 13, 10, 3, 'woodLight').hline(5, 13, 17, 'woodDark').hline(7, 11, 13, 'woodDark');
  b.fill(23, 34, 4, 2, 'metal').set(26, 36, 'metal');
  // lab bench
  b.fill(27, 29, 20, 3, 'woodLight').fill(27, 32, 20, 6, 'wood').hline(27, 37, 20, 'woodDark');
  b.vline(29, 38, 8, 'woodDark').vline(44, 38, 8, 'woodDark');
  // round flask with a purple brew, bubbles rising
  b.vline(32, 18, 5, 'waterLight').ellipse(32, 25, 4, 3, 'waterLight');
  b.ellipse(32, 26, 3, 2, 'potion', (x, y) => y >= 25);
  b.set(33, 15, 'waterLight').set(31, 12, 'waterLight');
  // test tubes in a rack
  [38, 41].forEach((x, i) => b.vline(x, 21, 7, 'waterLight').vline(x, 25 - i, 3 + i, 'potion'));
  b.hline(36, 25, 8, 'wood');
  // burner with a little flame
  b.fill(44, 25, 2, 4, 'metal').set(44, 23, 'emberLight').set(45, 24, 'emberLight').set(44, 24, 'emberLight');
  return b.outline();
}

// A stone forge with glowing coals under a hood, an anvil in front, and a
// brick kiln with its firing door aglow.
function forge() {
  const b = new Bitmap(48, 48);
  // kiln (behind, right)
  b.ellipse(37, 27, 9, 12, 'brick', (x, y) => y <= 27).fill(28, 27, 19, 18, 'brick');
  for (let y = 19; y < 45; y += 4) {
    for (let x = 28; x <= 46; x++) if (b.get(x, y) === 'brick') b.set(x, y, 'brickDark');
  }
  b.vline(46, 24, 21, 'brickDark').hline(28, 44, 19, 'brickDark');
  b.fill(33, 33, 9, 11, 'outline').ellipse(37, 33, 4, 2, 'outline', (x, y) => y <= 33);
  b.fill(34, 35, 7, 8, 'ember').ellipse(37, 39, 2, 2, 'emberLight');
  // forge hood and chimney
  b.fill(10, 1, 6, 8, 'stone').vline(15, 1, 8, 'stoneDark');
  for (let y = 8; y <= 15; y++) {
    const half = 4 + (y - 8);
    b.hline(13 - half, y, half * 2 + 1, 'stone');
  }
  b.hline(1, 15, 24, 'stoneDark');
  // hearth
  b.fill(2, 22, 23, 4, 'stone').hline(2, 25, 23, 'stoneDark').fill(2, 26, 23, 20, 'stoneDark');
  for (let y = 31; y < 46; y += 5) b.hline(3, y, 21, 'outline');
  for (let y = 26; y < 46; y += 5) for (let x = 4 + ((y / 5) % 2) * 4; x < 24; x += 8) b.vline(x, y + 1, 4, 'outline');
  b.hline(2, 26, 23, 'stone');
  b.line(4, 44, 8, 30, 'metal').line(6, 44, 9, 31, 'metal'); // tongs leaning on the hearth
  b.ellipse(13, 23, 9, 2, 'ember').ellipse(13, 23, 4, 1, 'emberLight');
  b.set(9, 23, 'stoneDark').set(16, 22, 'stoneDark').set(19, 23, 'stoneDark');
  b.set(12, 19, 'emberLight').set(15, 17, 'ember');
  // anvil
  b.fill(19, 36, 12, 3, 'metal').ellipse(18, 37, 2, 1, 'metal');
  b.fill(22, 39, 6, 4, 'metal').fill(20, 43, 10, 3, 'metal');
  b.hline(19, 38, 12, 'outline');
  return b.outline();
}

// A carpenter's bench with a vice, a plank, shavings, a saw and a hammer,
// and an engineer's gears and plans at the other end.
function workbench() {
  const b = new Bitmap(48, 32);
  b.fill(4, 21, 3, 10, 'woodDark').fill(41, 21, 3, 10, 'woodDark').hline(7, 27, 34, 'woodDark');
  b.fill(2, 12, 44, 4, 'woodLight').fill(2, 16, 44, 5, 'wood').hline(2, 20, 44, 'woodDark');
  b.vline(14, 16, 5, 'woodDark').vline(30, 16, 5, 'woodDark');
  // vice: two jaws and a screw handle, clamped to the bench edge
  b.fill(3, 6, 3, 7, 'metal').fill(8, 6, 3, 7, 'metal').vline(3, 6, 7, 'metalLight').vline(8, 6, 7, 'metalLight');
  b.fill(6, 8, 2, 3, 'wood');
  b.hline(1, 14, 6, 'metal').vline(1, 13, 3, 'metalLight');
  // plank on the bench, with curly shavings
  b.fill(12, 8, 16, 4, 'wood').hline(12, 8, 16, 'woodLight').hline(12, 11, 16, 'woodDark').vline(27, 8, 4, 'woodDark');
  b.set(14, 7, 'cream').set(15, 6, 'cream').set(16, 7, 'cream').set(19, 6, 'cream').set(20, 7, 'cream');
  b.set(12, 14, 'cream').set(17, 14, 'cream').set(18, 13, 'cream');
  // hand saw lying on the bench front-left, hammer next to it
  b.fill(4, 13, 7, 2, 'metal').hline(4, 14, 7, 'metalLight').fill(11, 13, 2, 2, 'woodDark');
  b.hline(20, 14, 7, 'woodDark').fill(26, 13, 3, 3, 'metal');
  // plans
  b.fill(29, 12, 8, 3, 'cream').hline(30, 13, 5, 'metal');
  // gears
  const gear = (cx, cy, r) => {
    b.ellipse(cx, cy, r, r, 'metal');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.set(Math.round(cx + Math.cos(a) * (r + 1)), Math.round(cy + Math.sin(a) * (r + 1)), 'metal');
    }
    b.ellipse(cx, cy, r - 2, r - 2, 'metalLight', (x, y) => x + y < cx + cy);
    b.set(cx, cy, 'outline');
  };
  gear(40, 7, 4);
  gear(45, 11, 1);
  return b.outline();
}

// A wooden loom with half-woven striped cloth, and a basket of yarn.
function loom() {
  const b = new Bitmap(48, 48);
  // uprights and beams
  [4, 41].forEach((x) => b.fill(x, 3, 3, 43, 'wood').vline(x + 2, 3, 43, 'woodDark').vline(x, 3, 43, 'woodLight'));
  b.fill(3, 3, 42, 3, 'wood').hline(3, 3, 42, 'woodLight').hline(3, 5, 42, 'woodDark');
  b.fill(3, 30, 42, 3, 'wood').hline(3, 30, 42, 'woodLight').hline(3, 32, 42, 'woodDark');
  // warp threads and the woven part
  for (let x = 8; x <= 39; x += 2) b.vline(x, 6, 14, 'cream');
  for (let y = 20; y < 30; y++) b.hline(7, y, 34, (y - 20) % 4 < 2 ? 'brick' : 'cream');
  b.vline(7, 20, 10, 'brickDark').vline(40, 20, 10, 'brickDark');
  b.fill(18, 18, 9, 2, 'woodLight').hline(18, 19, 9, 'woodDark'); // shuttle
  // cloth roll under the breast beam
  b.fill(7, 33, 34, 4, 'brick').hline(7, 36, 34, 'brickDark').hline(7, 34, 34, 'cream');
  // yarn basket
  b.fill(29, 40, 15, 6, 'woodDark').hline(29, 42, 15, 'wood').hline(29, 44, 15, 'wood');
  b.ellipse(33, 39, 3, 2, 'potion').ellipse(39, 39, 3, 2, 'brick').set(32, 38, 'cream').set(38, 38, 'cream');
  return b.outline();
}

// A jeweller's and watchmaker's bench: a desk lamp, a little clock, gems
// laid out and a magnifying glass.
function finework() {
  const b = new Bitmap(48, 32);
  b.fill(4, 22, 3, 9, 'woodDark').fill(41, 22, 3, 9, 'woodDark');
  b.fill(2, 14, 44, 4, 'wood').fill(2, 18, 44, 4, 'woodDark').hline(16, 19, 16, 'wood');
  // lamp and its warm pool of light on the desk
  b.fill(3, 12, 5, 2, 'metal').line(5, 11, 9, 6, 'metal');
  b.hline(10, 2, 4, 'metal').hline(9, 3, 6, 'metal').hline(8, 4, 8, 'metal').hline(8, 5, 8, 'outline');
  b.hline(9, 6, 6, 'emberLight').speckle(7, 14, 10, 3, 'emberLight', 0.45, 51);
  // clock
  b.ellipse(23, 8, 5, 5, 'cream').vline(23, 5, 4, 'woodDark').hline(23, 8, 3, 'woodDark');
  b.fill(19, 13, 9, 1, 'woodDark');
  // gems
  const gem = (x, y, c) => b.set(x, y - 1, c).set(x - 1, y, c).set(x, y, c).set(x + 1, y, c).set(x, y + 1, c);
  gem(33, 14, 'waterLight');
  gem(37, 15, 'potion');
  gem(41, 14, 'emberLight');
  // magnifying glass
  b.ellipse(36, 7, 3, 3, 'metal').ellipse(36, 7, 2, 2, 'waterLight').line(39, 10, 42, 12, 'metal');
  return b.outline();
}

module.exports = {
  room: 'Craft',
  slug: 'craft',
  tiles: TILES,
  grid,
  props: { kitchen: kitchen(), brewing: brewing(), forge: forge(), workbench: workbench(), loom: loom(), finework: finework() }
};
