// The Main Office hub - not a job room. Wood-panelled walls behind five
// building-style entrances (one per job category), a warm plank floor, a
// rug, potted plants, wall lamps and a trophy shelf or cabinet. Where each
// piece goes, and from which office tier, is in
// monsterjob-frontend/src/game/officeLayout.js.
//
// Entrances are 40x40 art pixels drawn inside a 48x48 frame (bottom-aligned,
// 4px clear either side) so neighbouring entrances keep a gap. Same colour
// rules as the rooms: at most 8 per prop.
const { Bitmap, hash } = require('../lib/bitmap');
const { FLIP_X } = require('../lib/roomKit');

// ---- tiles (16x16) --------------------------------------------------------

// Light, wide planks with soft seams, so the office reads warmer than
// Craft's dark boards without becoming a busy stripe pattern.
function planks(seed) {
  const b = new Bitmap(16, 16).fill(0, 0, 16, 16, 'woodLight');
  for (let i = 0; i < 2; i++) {
    b.hline(0, i * 8 + 7, 16, 'dirtLight');
    b.vline(Math.floor(hash(i, seed, 2) * 15), i * 8, 7, 'dirtLight');
    b.speckle(0, i * 8, 16, 7, 'dirtLight', 0.04, seed * 10 + i);
  }
  return b;
}

const FLOOR = planks(1);
const FLOOR_B = planks(2);
const FLOOR_EDGE = planks(3).fill(0, 0, 16, 3, 'dirt').speckle(0, 3, 16, 1, 'dirt', 0.5, 9);

// Wall: three tiles high (16x48) of dark wood panelling under a beam.
function panelling() {
  const b = new Bitmap(16, 48).fill(0, 0, 16, 48, 'woodDark');
  b.hline(0, 0, 16, 'wood').fill(0, 1, 16, 2, 'outline');
  for (let y = 6; y < 44; y += 12) {
    b.hline(2, y, 12, 'outline').vline(2, y, 9, 'outline').hline(3, y + 9, 11, 'wood').vline(13, y + 1, 9, 'wood');
  }
  b.hline(0, 44, 16, 'wood').hline(0, 45, 16, 'woodDark').hline(0, 46, 16, 'outline').hline(0, 47, 16, 'outline');
  return b;
}
const split3 = (b) =>
  [0, 1, 2].map((part) => {
    const t = new Bitmap(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const c = b.get(x, part * 16 + y);
      if (c) t.set(x, y, c);
    }
    return t;
  });

// Rug, as a 9-slice: corners, edges and middle (red with a cream border).
function rugTile(top, bottom, left, right) {
  const b = new Bitmap(16, 16).fill(0, 0, 16, 16, 'brick');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if ((x + y) % 8 === 0 || (x - y + 16) % 8 === 0) b.set(x, y, 'brickDark');
  }
  const edge = (test) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (test(x, y)) b.set(x, y, 'cream');
  };
  if (top) b.hline(0, 0, 16, 'brickDark'), edge((x, y) => y === 2);
  if (bottom) b.hline(0, 15, 16, 'brickDark'), edge((x, y) => y === 13);
  if (left) b.vline(0, 0, 16, 'brickDark'), edge((x, y) => x === 2);
  if (right) b.vline(15, 0, 16, 'brickDark'), edge((x, y) => x === 13);
  if (top && left) b.fill(0, 0, 2, 2, 'brickDark');
  return b;
}
const RUG = [
  rugTile(1, 0, 1, 0), rugTile(1, 0, 0, 0), rugTile(1, 0, 0, 1),
  rugTile(0, 0, 1, 0), rugTile(0, 0, 0, 0), rugTile(0, 0, 0, 1),
  rugTile(0, 1, 1, 0), rugTile(0, 1, 0, 0), rugTile(0, 1, 0, 1)
];

const TILES = [FLOOR, FLOOR_B, FLOOR_EDGE, ...split3(panelling()), ...RUG];
const T = { floor: 0, floorB: 1, edge: 2, wall: 3 };
const TILE_NAMES = { rug: 6 }; // first of the nine rug tiles, row by row

function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      const flip = hash(col, row, 5) < 0.5 ? FLIP_X : 0;
      if (row < 3) line.push(T.wall + row);
      else if (row === 3) line.push(T.edge | flip);
      else line.push((hash(col, row, 82) < 0.5 ? T.floorB : T.floor) | flip);
    }
    out.push(line);
  }
  return out;
}

// ---- entrances (40x40 inside 48x48) ---------------------------------------

const entrance = () => new Bitmap(48, 48);
const X0 = 4; // left edge of the 40px building
const Y0 = 8; // top edge

// Labor: a mine portal in a rock face, timbered, with rails running out.
function entranceLabor() {
  const b = entrance();
  const inRock = (x, y) => ((x - 24) / 20) ** 2 + ((y - 30) / 22) ** 2 <= 1 && y >= Y0 && y <= 47;
  for (let y = Y0; y <= 46; y++) for (let x = X0; x < X0 + 40; x++) if (inRock(x, y)) b.set(x, y, 'stone');
  b.recolour((c, x, y) => !inRock(x, y - 2), 'stoneLight');
  b.recolour((c, x, y) => c === 'stone' && !inRock(x + 2, y + 1), 'stoneDark');
  b.speckleOver(X0, Y0, 40, 39, 'stoneDark', 0.04, 3);
  b.fill(15, 22, 18, 25, 'coal').ellipse(24, 22, 9, 4, 'coal', (x, y) => y <= 22);
  b.fill(12, 20, 3, 27, 'wood').vline(14, 20, 27, 'woodDark').fill(33, 20, 3, 27, 'wood').vline(35, 20, 27, 'woodDark');
  b.fill(11, 17, 26, 3, 'wood').hline(11, 19, 26, 'woodDark');
  b.vline(20, 36, 11, 'metal').vline(28, 36, 11, 'metal');
  for (let y = 38; y <= 46; y += 3) b.hline(18, y, 13, 'woodDark');
  b.set(22, 28, 'metal'); // a lamp far inside
  return b.outline();
}

// Service: a little shop front with a striped awning and a glazed door.
function entranceService() {
  const b = entrance();
  b.fill(X0 + 2, 14, 36, 33, 'cream').vline(X0 + 37, 14, 33, 'tile').hline(X0 + 2, 46, 36, 'tile');
  // awning
  for (let x = X0; x < X0 + 40; x++) b.vline(x, 9, 7, Math.floor((x - X0) / 4) % 2 ? 'cream' : 'water');
  for (let x = X0; x < X0 + 40; x += 4) b.ellipse(x + 2, 16, 2, 1, Math.floor((x - X0) / 4) % 2 ? 'cream' : 'water', (px, py) => py >= 16);
  b.hline(X0, 8, 40, 'waterDark');
  // windows and door
  b.fill(X0 + 4, 22, 9, 10, 'woodDark').fill(X0 + 5, 23, 7, 8, 'waterLight').set(X0 + 6, 24, 'cream');
  b.fill(X0 + 27, 22, 9, 10, 'woodDark').fill(X0 + 28, 23, 7, 8, 'waterLight').set(X0 + 29, 24, 'cream');
  b.fill(X0 + 14, 22, 12, 25, 'wood').vline(X0 + 25, 22, 25, 'woodDark').fill(X0 + 16, 24, 8, 8, 'waterLight').set(X0 + 22, 36, 'cream');
  b.hline(X0 + 3, 32, 11, 'woodDark').hline(X0 + 26, 32, 11, 'woodDark');
  return b.outline();
}

// Creative: a theatre front with a marquee of light bulbs and red doors.
function entranceCreative() {
  const b = entrance();
  b.fill(X0 + 1, 12, 38, 35, 'potion').vline(X0 + 38, 12, 35, 'potionDark').hline(X0 + 1, 46, 38, 'potionDark');
  // pointed roof line
  for (let y = 8; y < 12; y++) b.hline(24 - (y - 6) * 4, y, (y - 6) * 8 + 1, 'potionDark');
  // marquee board with bulbs
  b.fill(X0 + 4, 15, 32, 9, 'outline').fill(X0 + 5, 16, 30, 7, 'cream');
  for (let x = X0 + 5; x < X0 + 35; x += 3) b.set(x, 16, 'emberLight').set(x + 1, 22, 'emberLight');
  b.hline(X0 + 9, 19, 22, 'potionDark');
  // doors with curtains behind glass
  b.fill(X0 + 9, 28, 22, 19, 'outline');
  b.fill(X0 + 10, 29, 10, 18, 'brick').fill(X0 + 21, 29, 9, 18, 'brick');
  b.vline(X0 + 13, 29, 18, 'brickDark').vline(X0 + 17, 29, 18, 'brickDark').vline(X0 + 24, 29, 18, 'brickDark').vline(X0 + 28, 29, 18, 'brickDark');
  b.set(X0 + 19, 38, 'emberLight').set(X0 + 22, 38, 'emberLight');
  return b.outline();
}

// Craft: a brick workshop with a smoking chimney, a big wooden door and a
// warm glow in the window.
function entranceCraft() {
  const b = entrance();
  // chimney and smoke
  b.fill(X0 + 28, 4, 6, 12, 'brick').vline(X0 + 33, 4, 12, 'brickDark').hline(X0 + 27, 4, 8, 'brickDark');
  b.ellipse(X0 + 30, 2, 2, 1, 'tile').set(X0 + 34, 1, 'tile');
  // roof
  for (let y = 10; y <= 16; y++) b.hline(X0 + 16 - (y - 10) * 3, y, 8 + (y - 10) * 6, y % 2 ? 'woodDark' : 'wood');
  // brick front
  b.fill(X0 + 1, 17, 38, 30, 'brick');
  for (let y = 20; y < 47; y += 3) {
    b.hline(X0 + 1, y, 38, 'brickDark');
    for (let x = X0 + 1 + ((y / 3) % 2) * 3; x < X0 + 39; x += 6) b.vline(x, y + 1, 2, 'brickDark');
  }
  b.vline(X0 + 38, 17, 30, 'brickDark');
  // glowing window and the door
  b.fill(X0 + 25, 23, 10, 8, 'outline').fill(X0 + 26, 24, 8, 6, 'emberLight').vline(X0 + 30, 24, 6, 'woodDark');
  b.fill(X0 + 5, 25, 16, 22, 'outline').fill(X0 + 6, 26, 14, 21, 'wood');
  for (let x = X0 + 9; x < X0 + 20; x += 4) b.vline(x, 26, 21, 'woodDark');
  b.ellipse(X0 + 13, 26, 7, 3, 'wood', (x, y) => y <= 26).set(X0 + 17, 37, 'emberLight');
  return b.outline();
}

// Combat: an arena gate - a stone arch with a raised portcullis, banners
// and torches.
function entranceCombat() {
  const b = entrance();
  b.fill(X0, 12, 40, 35, 'stone');
  for (let y = 15; y < 47; y += 5) b.hline(X0, y, 40, 'stoneDark');
  for (let y = 12; y < 47; y += 5) for (let x = X0 + ((y / 5) % 2) * 4; x < X0 + 40; x += 8) b.vline(x, y, 3, 'stoneDark');
  // battlements
  for (let x = X0; x < X0 + 40; x += 8) b.fill(x, 7, 5, 5, 'stone').hline(x, 7, 5, 'stoneLight');
  b.hline(X0, 12, 40, 'stoneLight');
  // arch and raised portcullis
  b.fill(X0 + 11, 25, 18, 22, 'outline').ellipse(24, 25, 9, 6, 'outline', (x, y) => y <= 25);
  for (let x = X0 + 12; x < X0 + 29; x += 3) b.vline(x, 20, 8, 'metal');
  b.hline(X0 + 11, 23, 18, 'metal').hline(X0 + 11, 27, 18, 'metal');
  // banners and torches
  [X0 + 3, X0 + 32].forEach((x) => {
    b.fill(x, 15, 5, 13, 'brick').set(x + 2, 20, 'emberLight').set(x, 28, 'brick').set(x + 4, 28, 'brick');
  });
  [X0 + 8, X0 + 31].forEach((x) => b.vline(x, 33, 5, 'stoneDark').fill(x - 1, 30, 3, 3, 'ember').set(x, 30, 'emberLight'));
  return b.outline();
}

// ---- furniture ------------------------------------------------------------

// A potted plant, 14x22, bottom-aligned in a 48x48 frame.
function plant() {
  const b = new Bitmap(48, 48);
  b.fill(18, 38, 12, 8, 'brick').hline(17, 38, 14, 'brickDark').vline(29, 39, 7, 'brickDark');
  [[24, 30, 6, 7], [20, 25, 3, 6], [28, 24, 3, 6], [24, 21, 2, 5]].forEach(([x, y, rx, ry]) => b.ellipse(x, y, rx, ry, 'grass'));
  b.recolour((c, x, y) => c === 'grass' && x < 23 && y < 32, 'grassLight');
  b.recolour((c, x, y) => c === 'grass' && x > 26 && y > 28, 'grassDark');
  return b.outline();
}

// A low wooden trophy shelf, 44x10 at the very bottom of a 48x32 frame, so
// it stays clear of the creature names above it; the achievement stars are
// drawn on it by the game.
function shelf() {
  const b = new Bitmap(48, 32);
  b.fill(2, 21, 44, 3, 'woodLight').fill(2, 24, 44, 6, 'wood').hline(2, 30, 44, 'woodDark');
  b.vline(2, 24, 7, 'woodDark').vline(45, 24, 7, 'woodDark').vline(24, 24, 7, 'woodDark');
  return b.outline();
}

// From tier 15: the shelf becomes a glass trophy cabinet with gold trim.
function cabinet() {
  const b = new Bitmap(48, 32);
  b.hline(2, 21, 44, 'emberLight').fill(2, 22, 44, 2, 'woodLight');
  b.fill(2, 24, 44, 7, 'woodDark').fill(4, 25, 19, 4, 'waterLight').fill(25, 25, 19, 4, 'waterLight');
  b.set(5, 25, 'cream').set(6, 25, 'cream').set(26, 25, 'cream').set(27, 25, 'cream');
  b.hline(2, 30, 44, 'emberLight');
  return b.outline();
}

// From tier 10: a brass wall lamp, 8x12, for the gaps between entrances.
function sconce() {
  const b = new Bitmap(48, 32);
  b.fill(22, 26, 4, 4, 'metal').vline(24, 22, 4, 'metal');
  b.fill(21, 18, 6, 4, 'emberLight').fill(22, 17, 4, 1, 'emberLight').set(23, 16, 'cream');
  return b.outline();
}

module.exports = {
  room: 'Office',
  slug: 'office',
  hub: true,
  tiles: TILES,
  tileNames: TILE_NAMES,
  grid,
  props: {
    entranceLabor: entranceLabor(),
    entranceService: entranceService(),
    entranceCreative: entranceCreative(),
    entranceCraft: entranceCraft(),
    entranceCombat: entranceCombat(),
    plant: plant(),
    shelf: shelf(),
    cabinet: cabinet(),
    sconce: sconce()
  }
};
