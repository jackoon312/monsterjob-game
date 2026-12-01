// Small helpers shared by the room modules in art-src/rooms/.
const { Bitmap } = require('./bitmap');

// Splits a 16x32 wall piece into its top and bottom 16x16 tiles.
function splitWall(b) {
  const top = new Bitmap(16, 16);
  const bottom = new Bitmap(16, 16);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 16; x++) {
      const c = b.get(x, y);
      if (c) (y < 16 ? top : bottom).set(x, y % 16, c);
    }
  }
  return [top, bottom];
}

// Tile grid values are tile index | flipX << 8 | flipY << 9.
const FLIP_X = 1 << 8;
const FLIP_Y = 1 << 9;

module.exports = { splitWall, FLIP_X, FLIP_Y };
