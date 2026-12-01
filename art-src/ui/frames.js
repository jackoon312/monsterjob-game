// UI frames, drawn as 16x16 nine-slice tiles: corners stay crisp, edges and
// middle stretch. The game shows them at 2x like everything else (see
// monsterjob-frontend/src/game/uiFrames.js). `corner` is the size of each
// corner piece in art pixels.
const { Bitmap } = require('../lib/bitmap');

// Paints concentric rings: ring(d) returns the colour for pixels d steps in
// from the edge (or null to leave them empty). The four outermost corner
// pixels are left clear so frames look slightly rounded.
function rings(ring, extra) {
  const b = new Bitmap(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.min(x, y, 15 - x, 15 - y);
      const corner = (x === 0 || x === 15) && (y === 0 || y === 15);
      const c = corner ? null : ring(d, x, y);
      if (c) b.set(x, y, c);
    }
  }
  if (extra) extra(b);
  return b;
}

// The detail panel: dark wood inside a gold trim, with gold rivets.
const panel = rings(
  (d) => (d === 0 ? 'outline' : d === 1 ? 'gold' : d === 2 ? 'woodDark' : 'coal'),
  (b) => {
    b.set(1, 1, 'outline').set(14, 1, 'outline').set(1, 14, 'outline').set(14, 14, 'outline');
    [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => b.set(x, y, 'gold'));
  }
);

// A small dark plate behind titles and labels...
const plate = rings((d) => (d === 0 ? 'outline' : d === 1 ? 'woodDark' : 'coal'));
// ...and a gold-rimmed one (the tier-20 title, "+N" bubbles).
const plateGold = rings((d) => (d === 0 ? 'outline' : d === 1 ? 'gold' : 'coal'));

// A raised wooden button: lit top and left edges, shaded bottom and right.
const bevel = (lit, face, shade) => (d, x, y) => {
  if (d === 0) return 'outline';
  if (d === 1) return y <= 1 || x <= 1 ? lit : shade;
  return y === 2 ? lit : face;
};
const button = rings(bevel('woodLight', 'wood', 'woodDark'));
const buttonHover = rings(bevel('hay', 'woodLight', 'wood'));

module.exports = {
  frames: {
    panel: { bitmap: panel, corner: 5 },
    plate: { bitmap: plate, corner: 3 },
    plateGold: { bitmap: plateGold, corner: 3 },
    button: { bitmap: button, corner: 4 },
    buttonHover: { bitmap: buttonHover, corner: 4 }
  }
};
