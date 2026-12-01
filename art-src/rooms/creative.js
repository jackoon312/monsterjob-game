// Creative room - an artists' studio: a purple carpet with a diamond
// lattice, pale plaster walls hung with paintings,
// and one prop per station (see monsterjob-frontend/src/game/stations.js).
//
// Same rules as the other rooms: 48 art pixels wide, 32 or 48 tall,
// three-quarter top-down, light from the top-left, at most 8 colours each,
// 1px free margin for the outline.
const { Bitmap, hash } = require('../lib/bitmap');
const { splitWall } = require('../lib/roomKit');

// ---- tiles (16x16) --------------------------------------------------------

function carpet(seed) {
  return new Bitmap(16, 16).fill(0, 0, 16, 16, 'potionDark').speckle(0, 0, 16, 16, 'potion', 0.06, seed);
}

// Tiles alternate in a checkerboard: one with a small diamond in the
// middle, one plain, which makes a diamond lattice across the carpet.
const FLOOR_DIAMOND = carpet(1);
for (let i = 0; i < 4; i++) {
  FLOOR_DIAMOND.set(8 - i, 4 + i, 'potion').set(8 + i, 4 + i, 'potion').set(8 - i, 12 - i, 'potion').set(8 + i, 12 - i, 'potion');
}
const FLOOR_PLAIN = carpet(2);
const FLOOR_PLAIN_B = carpet(3);
const FLOOR_EDGE = carpet(4).fill(0, 0, 16, 3, 'coal').speckle(0, 3, 16, 1, 'coal', 0.5, 9);

// Wall: 16x32. A wooden cornice, pale plaster, a skirting board.
function plaster() {
  const b = new Bitmap(16, 32);
  b.hline(0, 0, 16, 'woodLight').fill(0, 1, 16, 2, 'woodDark');
  b.fill(0, 3, 16, 25, 'cream').speckle(0, 3, 16, 25, 'tile', 0.05, 7);
  b.hline(0, 3, 16, 'tile');
  b.hline(0, 28, 16, 'woodLight').hline(0, 29, 16, 'wood').hline(0, 30, 16, 'woodDark').hline(0, 31, 16, 'outline');
  return b;
}

const WALL = plaster();

// A landscape painting under a little picture light.
const WALL_LANDSCAPE = plaster()
  .hline(5, 4, 6, 'metal')
  .speckle(4, 5, 8, 2, 'emberLight', 0.4, 3)
  .fill(2, 7, 12, 11, 'outline')
  .fill(3, 8, 10, 9, 'wood')
  .fill(4, 9, 8, 7, 'waterLight')
  .fill(4, 13, 8, 3, 'grassLight')
  .set(6, 12, 'grassLight')
  .set(7, 12, 'grassLight')
  .set(10, 10, 'emberLight');

// An abstract painting of colour blocks.
const WALL_ABSTRACT = plaster()
  .hline(5, 4, 6, 'metal')
  .speckle(4, 5, 8, 2, 'emberLight', 0.4, 4)
  .fill(3, 7, 10, 12, 'outline')
  .fill(4, 8, 8, 10, 'cream')
  .fill(4, 8, 5, 5, 'brick')
  .fill(9, 8, 3, 7, 'water')
  .fill(5, 14, 4, 4, 'emberLight')
  .vline(9, 8, 10, 'outline')
  .hline(4, 13, 5, 'outline');

// A small round mirror.
const WALL_MIRROR = plaster()
  .ellipse(8, 12, 5, 6, 'outline')
  .ellipse(8, 12, 4, 5, 'waterLight')
  .set(6, 9, 'cream')
  .set(6, 10, 'cream')
  .set(7, 9, 'cream');

const TILES = [FLOOR_DIAMOND, FLOOR_PLAIN, FLOOR_PLAIN_B, FLOOR_EDGE, ...[WALL, WALL_LANDSCAPE, WALL_ABSTRACT, WALL_MIRROR].flatMap(splitWall)];
const T = { diamond: 0, plain: 1, plainB: 2, edge: 3, wall: 4, landscape: 6, abstract: 8, mirror: 10 };

// The carpet pattern must line up, so floor tiles are never flipped.
function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      if (row < 2) {
        const c = col % 10;
        const odd = Math.floor(col / 10) % 2 === 1;
        const kind = c === 2 ? (odd ? T.abstract : T.landscape) : c === 6 ? (odd ? T.mirror : T.abstract) : T.wall;
        line.push(kind + row);
      } else if (row === 2) {
        line.push(T.edge);
      } else if ((col + row) % 2 === 0) {
        line.push(T.diamond);
      } else {
        line.push(hash(col, row, 80) < 0.5 ? T.plainB : T.plain);
      }
    }
    out.push(line);
  }
  return out;
}

// ---- props ----------------------------------------------------------------

// An easel with a landscape in progress, and a marble bust on a plinth.
function easel() {
  const b = new Bitmap(48, 48);
  // plinth: a narrow column with a lit top slab
  b.fill(33, 31, 11, 15, 'stone').vline(43, 31, 15, 'outline').vline(33, 31, 15, 'stoneLight');
  b.fill(31, 28, 15, 3, 'stoneLight').hline(31, 30, 15, 'outline');
  // bust: a head on broad shoulders, sitting on the slab, shaded right
  b.fill(32, 22, 13, 6, 'stoneLight').ellipse(38, 22, 6, 2, 'stoneLight', (x, y) => y <= 22);
  b.fill(37, 18, 3, 4, 'stoneLight');
  b.ellipse(38, 13, 4, 5, 'stoneLight');
  b.recolour((c, x, y) => c === 'stoneLight' && y < 28 && x >= 41, 'stone');
  b.set(36, 12, 'stone').set(39, 12, 'stone').hline(37, 15, 3, 'stone').vline(38, 13, 2, 'stone');
  // easel legs
  b.line(8, 45, 13, 6, 'wood').line(24, 45, 19, 6, 'wood').line(16, 45, 16, 30, 'woodDark');
  b.hline(9, 34, 15, 'wood');
  // canvas with a painted landscape
  b.fill(5, 8, 22, 18, 'woodDark');
  b.fill(6, 9, 20, 16, 'waterLight');
  b.fill(6, 19, 20, 6, 'grassLight').ellipse(11, 19, 5, 2, 'grassLight', (x, y) => y <= 19);
  b.ellipse(21, 13, 2, 2, 'emberLight');
  b.hline(6, 21, 20, 'wood').set(9, 18, 'wood').set(18, 20, 'wood');
  // the tray with a few brushes
  b.fill(6, 26, 20, 2, 'wood').set(10, 25, 'emberLight').set(13, 25, 'waterLight').set(17, 24, 'woodDark');
  return b.outline();
}

// A small stage with a red curtain, an upright piano and a microphone.
function stage() {
  const b = new Bitmap(48, 48);
  // curtain behind
  b.fill(2, 2, 44, 26, 'brick');
  for (let x = 4; x < 46; x += 4) b.vline(x, 2, 26, 'brickDark');
  // a scalloped valance along the top and the curtain tied back at the sides
  b.fill(2, 2, 44, 3, 'brickDark');
  for (let x = 2; x < 42; x += 6) b.ellipse(x + 3, 5, 3, 2, 'brickDark', (px, py) => py >= 5);
  b.hline(2, 2, 44, 'woodLight');
  [[5, 18], [42, 18]].forEach(([x, y]) => b.fill(x - 1, y, 3, 2, 'cream'));
  // stage platform
  b.fill(1, 28, 46, 6, 'woodLight');
  for (let y = 29; y < 34; y += 2) b.hline(1, y, 46, 'wood');
  b.fill(1, 34, 46, 11, 'wood').hline(1, 34, 46, 'woodDark').hline(1, 44, 46, 'woodDark');
  for (let x = 6; x < 46; x += 8) b.vline(x, 35, 9, 'woodDark');
  for (let x = 4; x < 46; x += 6) b.set(x, 33, 'cream').set(x + 1, 33, 'cream'); // footlights
  // upright piano
  b.fill(6, 12, 20, 18, 'coal').hline(6, 12, 20, 'woodDark');
  b.fill(4, 22, 24, 3, 'cream');
  for (let x = 5; x < 27; x += 2) b.vline(x, 22, 2, 'coal');
  b.fill(7, 14, 7, 5, 'cream').hline(8, 15, 5, 'coal').hline(8, 17, 4, 'coal'); // sheet music
  b.fill(6, 25, 2, 4, 'coal').fill(24, 25, 2, 4, 'coal');
  // microphone on a stand
  b.vline(38, 14, 14, 'coal').hline(35, 27, 7, 'coal');
  b.ellipse(38, 12, 2, 3, 'coal').set(37, 11, 'cream');
  return b.outline();
}

// A film set: a camera on a tripod, a director's chair, a clapperboard and a
// spotlight.
function filmset() {
  const b = new Bitmap(48, 48);
  // spotlight on a stand, back right
  b.vline(41, 14, 30, 'metal').line(41, 44, 37, 46, 'metal').line(41, 44, 45, 46, 'metal');
  b.fill(37, 6, 9, 8, 'metal').fill(37, 6, 9, 2, 'metalLight').fill(38, 9, 7, 4, 'emberLight');
  // camera on a tripod
  b.line(13, 26, 6, 45, 'woodDark').line(15, 26, 15, 45, 'woodDark').line(17, 26, 24, 45, 'woodDark');
  b.fill(6, 14, 18, 11, 'coal').hline(6, 14, 18, 'metal');
  b.ellipse(10, 10, 4, 4, 'coal').ellipse(20, 10, 4, 4, 'coal').set(10, 10, 'metal').set(20, 10, 'metal');
  b.fill(24, 17, 4, 5, 'metal').set(27, 18, 'metalLight').fill(1, 18, 5, 3, 'coal');
  // director's chair
  b.fill(27, 24, 10, 6, 'cream').hline(27, 29, 10, 'woodDark');
  b.line(27, 30, 35, 44, 'wood').line(36, 30, 28, 44, 'wood');
  b.fill(27, 34, 10, 2, 'cream').vline(27, 22, 8, 'wood').vline(36, 22, 8, 'wood');
  // clapperboard leaning on the chair
  b.fill(17, 37, 9, 8, 'coal').fill(17, 35, 9, 2, 'cream');
  for (let x = 18; x < 26; x += 3) b.set(x, 35, 'coal');
  b.hline(18, 39, 6, 'cream').hline(18, 41, 4, 'cream');
  return b.outline();
}

// An architect's slanted drafting table with a blueprint, and an arcade
// cabinet for the game designer.
function drafting() {
  const b = new Bitmap(48, 32);
  // arcade cabinet
  b.fill(30, 2, 15, 29, 'potion').vline(44, 2, 29, 'potionDark').vline(30, 2, 29, 'potionDark');
  b.fill(31, 2, 13, 3, 'potionDark').fill(32, 3, 11, 1, 'emberLight');
  b.fill(32, 7, 11, 9, 'outline').fill(33, 8, 9, 7, 'waterDark');
  b.set(35, 10, 'emberLight').set(36, 10, 'emberLight').set(39, 12, 'waterLight').set(38, 13, 'waterLight').set(40, 11, 'waterLight');
  b.fill(30, 17, 15, 4, 'potionDark').set(34, 18, 'outline').set(34, 17, 'emberLight').set(39, 18, 'emberLight').set(41, 18, 'waterLight');
  b.fill(32, 23, 11, 2, 'outline');
  // drafting table: a desk with a light wooden board propped up on it,
  // a blueprint pinned to the board and a T-square across it
  b.fill(3, 27, 3, 4, 'woodDark').fill(23, 27, 3, 4, 'woodDark');
  b.fill(2, 22, 25, 3, 'wood').fill(2, 25, 25, 2, 'woodDark');
  for (let y = 4; y < 22; y++) {
    const shift = Math.floor((21 - y) / 6);
    b.hline(3 + shift, y, 23, 'wood');
  }
  b.line(22, 21, 26, 13, 'woodDark');
  b.fill(6, 6, 17, 13, 'waterDark');
  for (let x = 8; x < 22; x += 3) b.vline(x, 7, 11, 'potionDark');
  b.hline(8, 9, 9, 'waterLight').vline(8, 9, 7, 'waterLight').hline(8, 15, 13, 'waterLight').vline(16, 9, 7, 'waterLight').hline(17, 11, 4, 'waterLight');
  b.hline(4, 18, 21, 'emberLight').vline(5, 5, 14, 'emberLight');
  return b.outline();
}

// A writing desk with a typewriter, a stack of pages, a cup and a few
// crumpled drafts on the floor.
function typewriter() {
  const b = new Bitmap(48, 32);
  b.fill(4, 20, 3, 10, 'woodDark').fill(37, 20, 3, 10, 'woodDark');
  b.fill(2, 12, 40, 4, 'woodLight').fill(2, 16, 40, 4, 'wood').hline(2, 19, 40, 'woodDark');
  // typewriter with a sheet of paper in it
  b.fill(12, 4, 8, 6, 'cream').hline(13, 6, 6, 'tile').hline(13, 8, 4, 'tile');
  b.fill(8, 8, 16, 6, 'coal').hline(8, 8, 16, 'metal');
  for (let x = 10; x < 23; x += 2) b.set(x, 11, 'metal').set(x + 1, 12, 'metal');
  // stack of pages and a cup
  b.fill(27, 9, 8, 4, 'cream').hline(27, 11, 8, 'tile').hline(27, 12, 8, 'tile');
  b.fill(37, 8, 4, 4, 'cream').set(41, 9, 'cream').hline(37, 11, 4, 'tile');
  // crumpled drafts
  // crumpled paper: lumpy, with a creased shadow
  [[44, 26], [11, 28]].forEach(([x, y]) => {
    b.fill(x - 1, y - 1, 3, 3, 'cream').set(x + 2, y, 'cream').set(x - 2, y + 1, 'cream').set(x, y - 2, 'cream');
    b.set(x, y, 'tile').set(x + 1, y + 1, 'tile');
  });
  return b.outline();
}

// A dress form wearing a half-pinned red gown (red, so it stands out on the
// purple carpet), and a rack of fabric bolts.
function dressform() {
  const b = new Bitmap(48, 48);
  // fabric rack
  b.fill(28, 10, 2, 35, 'woodDark').fill(44, 10, 2, 35, 'woodDark').hline(28, 10, 18, 'wood').hline(27, 44, 20, 'woodDark');
  [['water', 14], ['cream', 22], ['potion', 30]].forEach(([c, y]) => {
    b.fill(30, y, 14, 6, c).hline(30, y + 5, 14, 'woodDark').vline(37, y, 6, c === 'cream' ? 'water' : 'cream');
  });
  // dress form: torso, waist, gown and stand
  b.ellipse(13, 9, 6, 4, 'cream').fill(9, 9, 9, 7, 'cream').fill(10, 16, 7, 3, 'cream');
  b.vline(13, 3, 3, 'woodDark').set(13, 2, 'wood');
  b.fill(8, 14, 11, 4, 'brick');
  for (let y = 18; y < 34; y++) {
    const half = 4 + Math.floor((y - 18) / 2);
    b.hline(13 - half, y, half * 2 + 1, 'brick');
  }
  b.recolour((c, x, y) => c === 'brick' && (x >= 16 || (y > 20 && (x + y) % 5 === 0)), 'brickDark');
  b.hline(6, 30, 15, 'cream'); // the hem pinned up
  b.set(9, 19, 'cream').set(15, 23, 'cream').set(11, 27, 'cream'); // pins
  b.vline(13, 34, 9, 'woodDark').hline(8, 43, 11, 'woodDark').hline(9, 44, 9, 'wood');
  return b.outline();
}

module.exports = {
  room: 'Creative',
  slug: 'creative',
  tiles: TILES,
  grid,
  props: { easel: easel(), stage: stage(), filmset: filmset(), drafting: drafting(), typewriter: typewriter(), dressform: dressform() }
};
