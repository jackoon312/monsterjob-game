// Combat room - an outdoor training ground: raked sand, a stone castle wall
// with banners, torches and a shield, one prop per station (see
// monsterjob-frontend/src/game/stations.js) and a weapon rack for the one
// grid cell no station uses.
//
// Same rules as the other rooms: 48 art pixels wide, 32 or 48 tall,
// three-quarter top-down, light from the top-left, at most 8 colours each,
// 1px free margin for the outline.
const { Bitmap, hash } = require('../lib/bitmap');
const { splitWall, FLIP_X, FLIP_Y } = require('../lib/roomKit');

// ---- tiles (16x16) --------------------------------------------------------

function sand(seed) {
  return new Bitmap(16, 16)
    .fill(0, 0, 16, 16, 'hay')
    .speckle(0, 0, 16, 16, 'dirtLight', 0.05, seed)
    .speckle(0, 0, 16, 16, 'cream', 0.015, seed + 30);
}

const FLOOR = sand(1);
// Raked lines in the sand.
const FLOOR_RAKED = sand(2).hline(2, 5, 9, 'dirtLight').hline(4, 7, 9, 'dirtLight').hline(3, 9, 8, 'dirtLight');
const FLOOR_PEBBLE = sand(3).fill(9, 10, 2, 1, 'stoneLight').fill(9, 11, 2, 1, 'stone').set(4, 4, 'stone');
const FLOOR_EDGE = sand(4).fill(0, 0, 16, 3, 'dirtLight').speckle(0, 3, 16, 2, 'dirtLight', 0.5, 9).hline(0, 0, 16, 'dirt');

// Wall: 16x32 of stone blocks, 8x6 each in staggered rows, lit top-left.
function stoneWall(seed) {
  const b = new Bitmap(16, 32).fill(0, 0, 16, 32, 'stone');
  b.hline(0, 0, 16, 'stoneLight').hline(0, 1, 16, 'stoneDark');
  for (let row = 0; row < 5; row++) {
    const y = 2 + row * 6;
    b.hline(0, y + 5, 16, 'stoneDark');
    const off = row % 2 ? 4 : 0;
    for (let x = off; x < 16 + 8; x += 8) {
      b.vline(x % 16 === 0 && off ? 0 : x - 1, y, 5, 'stoneDark');
      b.hline(x, y, 6, 'stoneLight');
    }
  }
  b.speckle(0, 2, 16, 28, 'stoneDark', 0.03, seed);
  b.hline(0, 31, 16, 'outline');
  return b;
}

const WALL = stoneWall(1);

// A long red banner with a gold emblem.
const WALL_BANNER = stoneWall(2)
  .fill(3, 2, 10, 1, 'woodDark')
  .fill(4, 3, 8, 20, 'outline')
  .fill(5, 3, 6, 19, 'brick')
  .vline(10, 3, 19, 'brickDark')
  .set(5, 22, 'brick').set(10, 22, 'brickDark').set(7, 22, 'brick')
  .fill(7, 9, 2, 4, 'emberLight').hline(6, 10, 4, 'emberLight');

// A wall torch: an iron bracket, a wooden handle and a big flame.
const WALL_TORCH = stoneWall(3)
  .fill(5, 15, 6, 7, 'outline')
  .fill(6, 15, 4, 6, 'wood')
  .vline(9, 15, 6, 'woodDark')
  .hline(4, 21, 8, 'metal')
  .fill(5, 9, 6, 6, 'outline')
  .fill(6, 10, 4, 5, 'ember')
  .fill(7, 8, 2, 2, 'outline')
  .set(7, 9, 'emberLight')
  .fill(7, 11, 2, 3, 'emberLight');

// A round shield mounted on the wall.
const WALL_SHIELD = stoneWall(4)
  .ellipse(8, 13, 5, 5, 'outline')
  .ellipse(8, 13, 4, 4, 'water')
  .ellipse(8, 13, 1, 1, 'metalLight')
  .vline(8, 9, 9, 'metal')
  .hline(4, 13, 9, 'metal');

const TILES = [FLOOR, FLOOR_RAKED, FLOOR_PEBBLE, FLOOR_EDGE, ...[WALL, WALL_BANNER, WALL_TORCH, WALL_SHIELD].flatMap(splitWall)];
const T = { floor: 0, raked: 1, pebble: 2, edge: 3, wall: 4, banner: 6, torch: 8, shield: 10 };

function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      const h = hash(col, row, 81);
      const flips = (hash(col, row, 5) < 0.5 ? FLIP_X : 0) | (hash(col, row, 6) < 0.5 ? FLIP_Y : 0);
      if (row < 2) {
        const c = col % 10;
        const odd = Math.floor(col / 10) % 2 === 1;
        const kind = c === 1 || c === 8 ? T.torch : c === 4 ? T.banner : c === 6 && odd ? T.shield : T.wall;
        line.push(kind + row);
      } else if (row === 2) {
        line.push(T.edge | (flips & FLIP_X));
      } else {
        line.push(h < 0.08 ? T.raked : h < 0.13 ? T.pebble : T.floor | flips);
      }
    }
    out.push(line);
  }
  return out;
}

// ---- props ----------------------------------------------------------------

// Two straw training dummies on posts with painted targets, one holding a
// shield, and a wooden practice sword stuck in the sand.
function dummies() {
  const b = new Bitmap(48, 48);
  const dummy = (cx, top) => {
    b.fill(cx - 1, top + 8, 3, 46 - top - 8, 'wood').vline(cx + 1, top + 8, 46 - top - 8, 'woodDark');
    b.fill(cx - 9, top + 11, 19, 2, 'wood').hline(cx - 9, top + 12, 19, 'woodDark');
    // a plain sack head tied at the neck
    b.ellipse(cx, top + 4, 4, 4, 'cream').hline(cx - 2, top + 8, 5, 'woodDark').set(cx - 2, top + 2, 'hay');
    // straw body with rope bands and a red target
    b.fill(cx - 5, top + 10, 11, 14, 'hay');
    b.recolour((c, x, y) => c === 'hay' && x >= cx + 3 && y >= top + 10 && y < top + 24, 'dirt');
    [top + 13, top + 22].forEach((y) => b.hline(cx - 5, y, 11, 'woodDark'));
    b.ellipse(cx, top + 17, 3, 3, 'brick').ellipse(cx, top + 17, 2, 2, 'cream').set(cx, top + 17, 'brick');
    b.set(cx - 6, top + 22, 'hay').set(cx + 6, top + 21, 'hay').set(cx - 4, top + 24, 'hay');
  };
  dummy(13, 3);
  dummy(33, 7);
  // shield on the right dummy's arm
  b.ellipse(42, 22, 4, 5, 'brick').ellipse(42, 22, 1, 1, 'metal').vline(42, 17, 11, 'metal');
  // practice sword stuck in the sand
  b.vline(23, 34, 11, 'wood').hline(21, 38, 5, 'woodDark').fill(22, 36, 3, 2, 'woodDark').vline(23, 33, 1, 'metal');
  return b.outline();
}

// A roped duel ring on a low platform, a post at each corner (red and
// blue), ropes across the back and the front, and a golden champion's cup.
function arena() {
  const b = new Bitmap(48, 32);
  // platform: canvas top and wooden front
  b.fill(3, 10, 42, 13, 'tile').fill(3, 23, 42, 6, 'wood').hline(3, 23, 42, 'woodDark').hline(3, 28, 42, 'woodDark');
  for (let x = 8; x < 45; x += 8) b.vline(x, 24, 4, 'woodDark');
  b.speckle(4, 11, 40, 11, 'cream', 0.06, 61);
  // back posts (short) and back ropes
  [[5, 'water'], [42, 'brick']].forEach(([x, c]) => b.fill(x, 3, 2, 8, c));
  [4, 7].forEach((y) => b.hline(7, y, 35, 'cream'));
  // front posts (tall) and front ropes in front of the canvas
  [[3, 'brick'], [44, 'water']].forEach(([x, c]) => b.fill(x - 1, 8, 3, 16, c).vline(x + 1, 8, 16, 'woodDark'));
  b.hline(5, 12, 38, 'cream').hline(5, 16, 38, 'brick').hline(5, 20, 38, 'cream');
  // champion's cup on the front edge
  b.fill(20, 25, 8, 2, 'emberLight').fill(22, 27, 4, 1, 'emberLight').fill(21, 28, 6, 1, 'woodDark');
  b.set(19, 25, 'emberLight').set(28, 25, 'emberLight').set(21, 25, 'cream');
  return b.outline();
}

// A wooden sentry box with a tiled roof, a lantern and a halberd.
function guardpost() {
  const b = new Bitmap(48, 48);
  // halberd leaning on the right
  b.line(41, 6, 38, 45, 'woodDark');
  b.fill(40, 4, 4, 6, 'metal').set(44, 6, 'metal').set(41, 2, 'metal').set(41, 3, 'metal');
  // box walls
  b.fill(6, 14, 28, 31, 'wood');
  for (let x = 9; x < 34; x += 4) b.vline(x, 15, 30, 'woodDark');
  b.vline(6, 14, 31, 'woodLight').vline(33, 14, 31, 'woodDark').hline(6, 44, 28, 'woodDark');
  // doorway / window into the dark interior, with a counter
  b.fill(11, 20, 18, 14, 'outline').fill(10, 34, 20, 2, 'woodLight').hline(10, 35, 20, 'woodDark');
  // lantern glowing inside
  b.fill(19, 24, 3, 4, 'emberLight').set(20, 23, 'woodDark').hline(19, 28, 3, 'woodDark');
  // roof
  for (let y = 4; y <= 14; y++) {
    const half = 8 + (y - 4) * 1.2;
    b.hline(Math.round(20 - half), y, Math.round(half * 2) + 1, y % 3 === 1 ? 'brickDark' : 'brick');
  }
  b.hline(5, 14, 31, 'brickDark');
  return b.outline();
}

// A bounty board on two posts, pinned with wanted posters, and a fat purse
// of coins underneath.
function bounty() {
  const b = new Bitmap(48, 48);
  [6, 39].forEach((x) => b.fill(x, 4, 3, 41, 'wood').vline(x + 2, 4, 41, 'woodDark'));
  b.fill(3, 4, 42, 3, 'woodLight').hline(3, 6, 42, 'woodDark');
  b.fill(4, 8, 40, 24, 'wood').hline(4, 31, 40, 'woodDark');
  for (let y = 12; y < 31; y += 5) b.hline(4, y, 40, 'woodDark');
  // posters: a monster silhouette, a reward line, a red stamp
  [[7, 10, 'brick'], [18, 9, null], [30, 11, 'brick']].forEach(([x, y, stamp]) => {
    b.fill(x, y, 10, 13, 'cream').hline(x, y + 12, 10, 'tile');
    b.ellipse(x + 5, y + 5, 3, 3, 'woodDark').set(x + 3, y + 1, 'woodDark').set(x + 7, y + 1, 'woodDark');
    b.hline(x + 2, y + 10, 6, 'tile');
    if (stamp) b.set(x + 7, y + 8, stamp).set(x + 8, y + 9, stamp).set(x + 8, y + 7, stamp).set(x + 6, y + 9, stamp);
  });
  // coin purse and a few coins
  // a light leather pouch, tied at the top, with gold coins spilling out
  b.ellipse(23, 40, 6, 4, 'woodLight').fill(21, 35, 5, 2, 'woodLight').hline(21, 37, 5, 'woodDark');
  b.recolour((c, x, y) => c === 'woodLight' && (x >= 26 || y >= 43), 'wood');
  b.set(22, 34, 'woodLight').set(24, 34, 'woodLight');
  b.ellipse(31, 43, 2, 1, 'emberLight').ellipse(35, 44, 2, 1, 'emberLight').ellipse(28, 45, 1, 1, 'emberLight').set(27, 41, 'emberLight');
  b.set(30, 42, 'cream');
  return b.outline();
}

// A fenced beast pen with straw, a water trough and a big bone.
function beastpen() {
  const b = new Bitmap(48, 32);
  // straw floor inside the pen
  b.fill(4, 9, 40, 18, 'hay').speckle(4, 9, 40, 18, 'woodLight', 0.12, 71);
  // back fence
  for (let x = 4; x <= 44; x += 8) b.fill(x - 1, 2, 3, 12, 'wood').vline(x + 1, 2, 12, 'woodDark');
  b.fill(3, 4, 43, 2, 'woodLight').fill(3, 9, 43, 2, 'wood').hline(3, 10, 43, 'woodDark');
  // trough with water
  b.fill(8, 14, 16, 6, 'wood').hline(8, 19, 16, 'woodDark').fill(9, 14, 14, 2, 'water').hline(10, 14, 5, 'waterLight');
  // bone
  b.fill(30, 17, 9, 2, 'cream');
  [[29, 16], [29, 19], [39, 16], [39, 19]].forEach(([x, y]) => b.ellipse(x, y, 1, 1, 'cream'));
  // front fence, low so the straw shows
  for (let x = 4; x <= 44; x += 8) b.fill(x - 1, 20, 3, 10, 'wood').vline(x + 1, 20, 10, 'woodDark');
  b.fill(3, 23, 43, 2, 'woodLight').hline(3, 24, 43, 'woodDark');
  return b.outline();
}

// Decoration for the spare cell: a rack of practice weapons and shields.
function decorRack() {
  const b = new Bitmap(48, 32);
  b.fill(4, 6, 2, 24, 'woodDark').fill(41, 6, 2, 24, 'woodDark');
  b.fill(3, 8, 41, 2, 'wood').hline(3, 9, 41, 'woodDark').fill(3, 24, 41, 2, 'wood').hline(3, 25, 41, 'woodDark');
  // swords and a spear standing in the rack
  [9, 14, 19].forEach((x) => {
    b.vline(x, 3, 17, 'metal').vline(x - 1, 4, 15, 'metalLight').hline(x - 2, 20, 5, 'woodDark').vline(x, 21, 4, 'wood');
  });
  b.vline(25, 1, 24, 'wood').fill(24, 1, 3, 3, 'metal');
  // two shields leaning against it
  b.ellipse(33, 19, 5, 6, 'water').ellipse(33, 19, 1, 1, 'metalLight').vline(33, 13, 13, 'metal');
  b.ellipse(41, 21, 4, 5, 'brick').hline(37, 21, 9, 'emberLight');
  return b.outline();
}

module.exports = {
  room: 'Combat',
  slug: 'combat',
  tiles: TILES,
  grid,
  props: { dummies: dummies(), arena: arena(), guardpost: guardpost(), bounty: bounty(), beastpen: beastpen(), decorRack: decorRack() }
};
