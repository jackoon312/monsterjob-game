// Service room - a town-hall lobby: a checkered tile floor, blue wallpaper
// over wooden panelling with pictures, a notice board and a clock, and one
// prop per station (see monsterjob-frontend/src/game/stations.js).
//
// Same rules as the other rooms: 48 art pixels wide, 32 or 48 tall,
// three-quarter top-down, light from the top-left, at most 8 colours each,
// 1px free margin for the outline.
const { Bitmap, hash } = require('../lib/bitmap');
const { splitWall } = require('../lib/roomKit');

// ---- tiles (16x16) --------------------------------------------------------

// Large stone floor tiles: one 16x16 tile per grid square, with a grout
// line on two edges and a faint lighter fleck. Mid-grey rather than light,
// so cream creatures and labels stand out on it.
function floorTile(seed) {
  const b = new Bitmap(16, 16).fill(0, 0, 16, 16, 'stoneLight');
  b.hline(0, 15, 16, 'stone').vline(15, 0, 16, 'stone');
  return b.speckle(0, 0, 15, 15, 'tile', 0.05, seed).speckle(0, 0, 15, 15, 'stone', 0.02, seed + 50);
}

const FLOOR = floorTile(1);
const FLOOR_B = floorTile(2);
const FLOOR_EDGE = floorTile(3).recolour((c, x, y) => y < 3, 'stoneDark').speckle(0, 3, 16, 1, 'stoneDark', 0.5, 9);

// Wall: 16x32. Cornice, blue striped wallpaper, a chair rail, wooden
// panelling below, then a skirting board.
function panelWall() {
  const b = new Bitmap(16, 32);
  b.hline(0, 0, 16, 'woodLight').fill(0, 1, 16, 2, 'woodDark');
  for (let y = 3; y < 19; y++) for (let x = 0; x < 16; x++) b.set(x, y, x % 4 === 0 ? 'waterDark' : 'water');
  b.hline(0, 19, 16, 'woodLight').hline(0, 20, 16, 'woodDark');
  b.fill(0, 21, 16, 7, 'wood');
  b.hline(2, 22, 12, 'woodDark').hline(2, 26, 12, 'woodLight').vline(2, 22, 5, 'woodDark').vline(13, 22, 5, 'woodLight');
  b.hline(0, 28, 16, 'woodLight').hline(0, 29, 16, 'wood').hline(0, 30, 16, 'woodDark').hline(0, 31, 16, 'outline');
  return b;
}

const WALL = panelWall();

// A framed landscape picture.
const WALL_PICTURE = panelWall()
  .fill(2, 5, 12, 10, 'outline')
  .fill(3, 6, 10, 8, 'woodLight')
  .fill(4, 7, 8, 6, 'waterLight')
  .fill(4, 11, 8, 2, 'grassLight')
  .set(9, 10, 'grassLight')
  .set(10, 10, 'grassLight')
  .set(5, 8, 'cream');

// A notice board with pinned papers.
const WALL_NOTICE = panelWall()
  .fill(1, 5, 14, 11, 'outline')
  .fill(2, 6, 12, 9, 'hay')
  .fill(3, 7, 4, 5, 'cream')
  .fill(8, 8, 5, 4, 'cream')
  .set(4, 7, 'brick')
  .set(10, 8, 'water')
  .hline(4, 9, 2, 'stone')
  .hline(9, 10, 3, 'stone');

// A round wall clock.
const WALL_CLOCK = panelWall()
  .ellipse(8, 10, 5, 5, 'outline')
  .ellipse(8, 10, 4, 4, 'cream')
  .vline(8, 7, 4, 'outline')
  .hline(8, 10, 3, 'outline');

const TILES = [FLOOR, FLOOR_B, FLOOR_EDGE, ...[WALL, WALL_PICTURE, WALL_NOTICE, WALL_CLOCK].flatMap(splitWall)];
const T = { floor: 0, floorB: 1, edge: 2, wall: 3, picture: 5, notice: 7, clock: 9 };

// Checks must stay aligned, so floor tiles are never flipped.
function grid(cols, rows) {
  const out = [];
  for (let row = 0; row < rows; row++) {
    const line = [];
    for (let col = 0; col < cols; col++) {
      if (row < 2) {
        const c = col % 10;
        const cell = Math.floor(col / 10);
        const kind = c === 2 ? T.picture : c === 6 ? (cell % 2 ? T.clock : T.notice) : T.wall;
        line.push(kind + row);
      } else if (row === 2) {
        line.push(T.edge);
      } else {
        line.push(hash(col, row, 79) < 0.5 ? T.floor : T.floorB);
      }
    }
    out.push(line);
  }
  return out;
}

// ---- props ----------------------------------------------------------------

// A reception counter with a service bell and a guest book, a wall of mail
// pigeonholes behind it, and a red post box at the side.
function frontdesk() {
  const b = new Bitmap(48, 48);
  // pigeonholes
  b.fill(4, 3, 30, 22, 'woodDark');
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 5 + col * 6;
      const y = 4 + row * 7;
      b.fill(x, y, 5, 6, 'wood').hline(x, y, 5, 'woodLight');
      if ((row * 5 + col) % 3 !== 1) b.fill(x + 1, y + 2, 3, 4, 'cream').set(x + 1, y + 2, 'emberLight');
    }
  }
  // counter
  b.fill(1, 26, 36, 5, 'woodLight').hline(1, 30, 36, 'woodDark');
  b.fill(1, 31, 36, 15, 'wood').hline(1, 45, 36, 'woodDark');
  for (let x = 6; x < 36; x += 10) b.vline(x, 33, 11, 'woodDark');
  // bell and guest book on the counter
  b.ellipse(10, 25, 3, 2, 'emberLight', (x, y) => y <= 25).hline(7, 26, 7, 'woodDark').set(10, 22, 'emberLight');
  b.fill(19, 24, 9, 3, 'cream').vline(23, 24, 3, 'woodDark');
  // post box
  b.ellipse(42, 22, 4, 3, 'brick', (x, y) => y <= 22).fill(38, 22, 9, 22, 'brick');
  b.vline(46, 20, 24, 'brickDark').hline(38, 43, 9, 'brickDark').hline(38, 30, 9, 'brickDark');
  b.fill(40, 26, 5, 1, 'outline').fill(40, 34, 5, 4, 'brickDark');
  return b.outline();
}

// A round café table with a tablecloth, a teapot, cups and a cake, a chair
// either side, and a bunch of party balloons for the event planner.
function cafe() {
  const b = new Bitmap(48, 32);
  // balloons on strings, tied to the right-hand chair
  b.line(40, 20, 39, 11, 'woodDark').line(40, 20, 44, 9, 'woodDark');
  b.ellipse(38, 7, 3, 4, 'brick').set(37, 5, 'cream');
  b.ellipse(44, 5, 2, 3, 'potion').set(43, 4, 'cream');
  // chairs: backs seen from the front, seats and legs
  const chair = (x) => {
    b.fill(x, 9, 7, 10, 'wood');
    b.vline(x, 9, 20, 'woodDark').vline(x + 6, 9, 20, 'woodDark');
    b.hline(x + 1, 12, 5, 'woodDark').hline(x + 1, 15, 5, 'woodDark');
    b.fill(x - 1, 19, 9, 2, 'wood').hline(x - 1, 20, 9, 'woodDark');
  };
  chair(2);
  chair(37);
  // table: round top with a cloth hanging just over the edge, one leg
  b.fill(22, 21, 3, 9, 'woodDark').fill(18, 29, 11, 1, 'woodDark');
  b.ellipse(23, 15, 13, 5, 'cream');
  b.ellipse(23, 17, 13, 4, 'tile', (x, y) => y >= 18);
  b.ellipse(23, 15, 13, 5, 'cream', (x, y) => y <= 17);
  for (let x = 12; x <= 34; x += 4) b.vline(x, 19, 2, 'cream');
  // teapot, cups and a cake on the table
  b.ellipse(16, 12, 3, 2, 'water').set(19, 11, 'water').set(20, 10, 'water').set(16, 9, 'water').set(15, 11, 'cream');
  b.hline(22, 14, 3, 'tile').set(22, 13, 'cream').set(24, 13, 'cream');
  b.fill(27, 9, 7, 5, 'cream').hline(27, 13, 7, 'tile').hline(27, 11, 7, 'brick');
  b.set(28, 8, 'brick').set(30, 8, 'brick').set(32, 8, 'brick');
  return b.outline();
}

// A rounded little blue tour bus at a stop, with a signpost.
function tourstop() {
  const b = new Bitmap(48, 48);
  // signpost
  b.fill(4, 6, 2, 38, 'wood').vline(5, 6, 38, 'woodDark');
  b.fill(1, 8, 16, 6, 'cream').hline(1, 13, 16, 'woodDark');
  b.hline(4, 10, 8, 'water').set(12, 9, 'water').set(12, 11, 'water').set(13, 10, 'water');
  b.fill(2, 42, 6, 3, 'woodDark');
  // body with rounded corners
  b.fill(13, 13, 32, 23, 'water');
  b.clear(13, 13).clear(44, 13);
  b.hline(14, 12, 30, 'waterLight').hline(14, 13, 30, 'waterLight');
  // destination sign on the roof
  b.fill(22, 9, 14, 3, 'cream').hline(24, 10, 9, 'waterDark');
  // side windows, the front windscreen and the door
  for (let x = 15; x < 34; x += 6) b.fill(x, 16, 5, 6, 'waterLight').set(x, 16, 'cream');
  b.fill(38, 16, 6, 9, 'waterLight').set(39, 16, 'cream').set(38, 17, 'cream');
  b.fill(34, 16, 3, 14, 'waterDark').vline(35, 17, 12, 'waterLight');
  // trim stripe, bumper, headlight
  b.hline(13, 25, 21, 'cream').hline(37, 25, 8, 'cream');
  b.fill(13, 32, 32, 4, 'waterDark').fill(41, 28, 3, 2, 'cream');
  b.recolour((c, x) => c === 'water' && x >= 44, 'waterDark');
  // wheels
  [[19, 36], [39, 36]].forEach(([x, y]) => b.ellipse(x, y, 3, 3, 'coal').set(x, y, 'cream'));
  return b.outline();
}

// A study corner: a bookcase full of books and a chalk blackboard on an
// easel.
function study() {
  const b = new Bitmap(48, 48);
  // bookcase
  b.fill(2, 4, 20, 42, 'woodDark');
  const BOOKS = ['brick', 'water', 'potion', 'cream', 'brick', 'water'];
  [5, 18, 31].forEach((y, shelf) => {
    b.fill(3, y, 18, 11, 'wood');
    for (let x = 4, i = shelf; x < 20; i++) {
      const w = 2 + ((i * 7) % 3 === 0 ? 1 : 0);
      const h = 7 + ((i * 5) % 3);
      if (x + w > 20) break;
      b.fill(x, y + 11 - h, w, h, BOOKS[i % BOOKS.length]).vline(x + w - 1, y + 11 - h, h, 'woodDark');
      x += w;
    }
    b.hline(3, y + 11, 18, 'woodDark');
  });
  // blackboard on legs
  b.line(28, 44, 31, 30, 'wood').line(44, 44, 41, 30, 'wood');
  b.fill(25, 8, 22, 22, 'wood').fill(26, 9, 20, 20, 'grassDark');
  b.hline(28, 12, 7, 'cream').hline(28, 16, 11, 'cream').hline(28, 20, 5, 'cream');
  b.set(37, 12, 'cream').set(38, 11, 'cream').set(39, 12, 'cream'); // a little chalk tick
  b.ellipse(40, 23, 3, 2, 'cream', (x, y) => (x + y) % 2 === 0);
  b.hline(26, 29, 20, 'woodDark').hline(30, 28, 4, 'cream');
  return b.outline();
}

// A radio desk: a big set with dials, a desk microphone and a lit ON AIR
// sign on a stand.
function radio() {
  const b = new Bitmap(48, 48);
  // ON AIR sign
  b.fill(30, 2, 16, 7, 'outline').fill(31, 3, 14, 5, 'ember');
  for (let x = 32; x < 44; x += 3) b.vline(x, 4, 3, 'cream');
  b.vline(37, 9, 13, 'metal');
  // desk
  b.fill(2, 26, 44, 4, 'wood').hline(2, 26, 44, 'woodDark').fill(2, 30, 44, 4, 'woodDark');
  b.fill(4, 34, 3, 12, 'woodDark').fill(41, 34, 3, 12, 'woodDark');
  // radio set
  b.fill(4, 12, 22, 14, 'metal').hline(4, 12, 22, 'metalLight').vline(4, 12, 14, 'metalLight');
  b.fill(6, 14, 10, 8, 'coal');
  for (let y = 15; y < 22; y += 2) b.hline(7, y, 8, 'metal');
  b.ellipse(20, 16, 2, 2, 'cream').set(20, 15, 'outline');
  b.ellipse(20, 22, 2, 1, 'cream').set(21, 22, 'outline');
  b.line(23, 12, 27, 3, 'metal'); // antenna
  b.set(27, 2, 'ember');
  // microphone
  b.fill(33, 24, 7, 2, 'metal').vline(36, 18, 6, 'metal');
  b.ellipse(36, 15, 2, 3, 'coal').set(35, 14, 'metalLight');
  return b.outline();
}

// A diplomat's meeting table: two little flags, papers and a pen stand.
function flagtable() {
  const b = new Bitmap(48, 32);
  // flags on gold-tipped poles
  [[10, 'brick'], [36, 'water']].forEach(([x, c]) => {
    b.vline(x, 3, 13, 'woodDark').set(x, 2, 'emberLight');
    b.fill(x + 1, 3, 7, 5, c).hline(x + 1, 7, 7, c === 'brick' ? 'cream' : 'woodLight');
  });
  // table
  b.fill(2, 15, 44, 5, 'woodLight').hline(2, 19, 44, 'wood');
  b.fill(2, 20, 44, 4, 'wood').hline(2, 23, 44, 'woodDark');
  b.fill(4, 24, 3, 7, 'woodDark').fill(41, 24, 3, 7, 'woodDark');
  // papers and a pen stand
  b.fill(14, 15, 8, 3, 'cream').hline(15, 16, 5, 'woodDark');
  b.fill(26, 16, 8, 3, 'cream').hline(27, 17, 6, 'woodDark');
  b.fill(22, 13, 3, 3, 'woodDark').set(23, 11, 'emberLight').set(23, 12, 'woodDark');
  return b.outline();
}

module.exports = {
  room: 'Service',
  slug: 'service',
  tiles: TILES,
  grid,
  props: { frontdesk: frontdesk(), cafe: cafe(), tourstop: tourstop(), study: study(), radio: radio(), flagtable: flagtable() }
};
