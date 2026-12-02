// Equipment icons: one 16x16 drawing per item in
// monsterjob-backend/seed/seedEquipment.js, keyed by its exact name. Shown at
// 2x (32px) in the React Equipment panel. Room palette, at most 8 colours
// each; higher rarities get richer materials (iron -> leather -> silver ->
// dragonscale/phoenix/ember -> gold/cosmos/void).
const { Bitmap } = require('../lib/bitmap');

const B = () => new Bitmap(16, 16);
const done = (b) => b.outline();

// shared shapes
const dome = (b, c, light, shade, bottom = 9) => {
  b.ellipse(7.5, bottom, 6, 6, c, (x, y) => y <= bottom);
  b.ellipse(5, bottom - 3, 2, 2, light, (x, y) => y <= bottom - 3 && x <= 6);
  b.recolour((cur, x, y) => cur === c && x >= 11 && y <= bottom, shade);
};
const shirt = (b, c, shade, light) => {
  b.fill(4, 4, 8, 10, c).fill(1, 4, 3, 4, c).fill(12, 4, 3, 4, c);
  b.hline(1, 7, 3, shade).hline(12, 7, 3, shade).vline(11, 5, 9, shade).hline(4, 13, 8, shade);
  b.fill(6, 3, 4, 1, c).set(7, 4, shade).set(8, 4, shade);
  if (light) b.vline(5, 5, 7, light).hline(2, 5, 2, light);
};
// a ring seen at an angle: an ellipse with its middle cleared
const ring = (b, cx, cy, rx, ry, c, light, shade) => {
  b.ellipse(cx, cy, rx, ry, c);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (((x - cx) / (rx - 1.6)) ** 2 + ((y - cy) / (ry - 1.6)) ** 2 < 1) b.clear(x, y);
  }
  b.recolour((cur, x, y) => cur === c && y < cy && x < cx, light);
  b.recolour((cur, x, y) => cur === c && y > cy && x > cx, shade);
};

module.exports = {
  // ---- head ----
  'Iron Helmet': done(
    (() => {
      const b = B();
      dome(b, 'metal', 'metalLight', 'stoneDark');
      b.hline(1, 9, 14, 'stoneDark').hline(1, 10, 14, 'metal');
      b.fill(2, 11, 3, 3, 'metal').fill(11, 11, 3, 3, 'stoneDark');
      b.vline(7, 10, 4, 'metalLight').vline(8, 10, 4, 'metal');
      return b;
    })()
  ),
  'Leather Cap of Focus': done(
    (() => {
      const b = B();
      dome(b, 'wood', 'woodLight', 'woodDark', 10);
      b.vline(7, 5, 5, 'woodDark');
      b.fill(2, 10, 14, 2, 'woodDark').hline(2, 10, 12, 'wood');
      b.fill(7, 7, 2, 2, 'grassLight').set(8, 8, 'grass');
      return b;
    })()
  ),
  'Silver Circlet': done(
    (() => {
      // a thin silver band seen at an angle, a blue gem raised at the front
      const b = B();
      b.ellipse(7.5, 10, 7, 3, 'metal');
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x - 7.5) / 6) ** 2 + ((y - 10) / 2) ** 2 < 1) b.clear(x, y);
      b.recolour((c, x, y) => c === 'metal' && y < 10, 'metalLight');
      b.recolour((c, x, y) => c === 'metal' && x > 10, 'stoneDark');
      b.vline(7, 6, 2, 'metalLight').vline(8, 6, 2, 'metal');
      b.set(7, 3, 'waterLight').fill(6, 4, 4, 2, 'water').set(6, 4, 'waterLight');
      return b;
    })()
  ),
  'Dragonscale Helm': done(
    (() => {
      const b = B();
      dome(b, 'brick', 'ember', 'brickDark', 11);
      for (let y = 6; y <= 10; y += 2) for (let x = 3 + (y % 4 ? 1 : 0); x < 13; x += 3) b.set(x, y, 'brickDark');
      b.line(2, 6, 1, 2, 'cream').line(3, 6, 2, 3, 'cream').line(13, 6, 14, 2, 'cream').line(12, 6, 13, 3, 'cream');
      b.hline(4, 11, 8, 'outline').set(6, 11, 'emberLight').set(9, 11, 'emberLight');
      b.hline(2, 12, 12, 'brickDark');
      return b;
    })()
  ),
  'Crown of the Vanguard': done(
    (() => {
      const b = B();
      b.fill(2, 9, 12, 4, 'gold').hline(2, 12, 12, 'ember');
      [2, 7, 12].forEach((x) => {
        for (let y = 4; y < 9; y++) b.hline(x - Math.floor((y - 4) / 2) + (x === 2 ? Math.floor((y - 4) / 2) : 0), y, x === 7 ? 2 + 2 * Math.floor((y - 4) / 2) : 2, 'gold');
        b.set(x === 7 ? 7 : x, 3, 'emberLight');
      });
      b.hline(2, 9, 12, 'emberLight');
      b.fill(5, 10, 2, 2, 'potion').fill(9, 10, 2, 2, 'water').set(5, 10, 'cream');
      return b;
    })()
  ),
  // ---- body ----
  'Silk Shirt': done((() => { const b = B(); shirt(b, 'cream', 'tile'); return b; })()),
  'Padded Vest': done(
    (() => {
      const b = B();
      shirt(b, 'grass', 'grassDark', 'grassLight');
      b.fill(1, 4, 3, 4, 'cream').fill(12, 4, 3, 4, 'cream').hline(1, 7, 3, 'tile').hline(12, 7, 3, 'tile'); // shirt sleeves under the vest
      for (let y = 6; y < 13; y += 3) for (let x = 5; x < 11; x += 3) b.set(x, y, 'grassDark').set(x + 1, y + 1, 'grassDark');
      b.vline(7, 5, 9, 'cream').vline(8, 5, 9, 'tile');
      return b;
    })()
  ),
  'Chainmail Tunic': done(
    (() => {
      const b = B();
      shirt(b, 'metal', 'stoneDark');
      b.recolour((c, x, y) => c === 'metal' && (x + y) % 2 === 0, 'metalLight');
      b.hline(4, 12, 8, 'woodDark').set(7, 12, 'gold');
      return b;
    })()
  ),
  'Phoenix-threaded Robe': done(
    (() => {
      const b = B();
      shirt(b, 'brick', 'brickDark');
      b.fill(3, 13, 10, 2, 'brick').hline(3, 14, 10, 'brickDark');
      [[4, 12], [6, 11], [8, 12], [10, 11], [5, 13], [9, 13]].forEach(([x, y]) => b.set(x, y, 'ember'));
      b.set(6, 10, 'emberLight').set(10, 10, 'emberLight');
      b.vline(7, 3, 10, 'gold').set(8, 3, 'gold');
      return b;
    })()
  ),
  'Mantle of the Cosmos': done(
    (() => {
      // a cloak: a hood at the top, falling wide to a rounded hem, open down
      // the middle, scattered with stars, held by a gold clasp
      const b = B();
      for (let y = 4; y < 15; y++) {
        const half = 4 + Math.floor((y - 4) * 0.4);
        b.hline(8 - half, y, half * 2, 'potionDark');
      }
      b.ellipse(7.5, 4, 3.5, 2.5, 'potion', (x, y) => y <= 5);
      b.hline(4, 14, 8, 'waterDark').set(3, 14, 'waterDark').set(12, 14, 'waterDark');
      b.recolour((c, x) => c === 'potionDark' && x >= 12, 'waterDark');
      b.vline(7, 7, 8, 'outline').vline(8, 7, 8, 'waterDark');
      [[4, 9], [10, 8], [5, 12], [11, 12], [3, 11]].forEach(([x, y], i) => b.set(x, y, i % 2 ? 'gold' : 'cream'));
      b.fill(7, 6, 2, 1, 'gold');
      return b;
    })()
  ),
  // ---- accessory ----
  'Gold Ring': done(
    (() => {
      const b = B();
      ring(b, 7.5, 9, 5.5, 5.5, 'gold', 'emberLight', 'ember');
      b.fill(6, 2, 4, 2, 'gold').set(7, 2, 'emberLight');
      return b;
    })()
  ),
  'Swift Anklet': done(
    (() => {
      // a thin leather band with a green bead and a feathered wing
      const b = B();
      ring(b, 7, 11, 5.5, 3, 'wood', 'woodLight', 'woodDark');
      b.fill(9, 3, 5, 2, 'cream').fill(10, 5, 4, 2, 'cream').fill(11, 7, 3, 1, 'cream');
      b.hline(9, 4, 5, 'tile').hline(10, 6, 4, 'tile').set(14, 3, 'cream');
      b.vline(9, 5, 4, 'woodDark');
      b.fill(2, 11, 2, 2, 'grassLight').set(3, 12, 'grass');
      return b;
    })()
  ),
  'Amulet of Clarity': done(
    (() => {
      const b = B();
      b.line(2, 1, 6, 8, 'metalLight').line(13, 1, 9, 8, 'metalLight');
      b.fill(5, 8, 6, 6, 'metal').fill(6, 9, 4, 4, 'water').set(6, 9, 'waterLight').set(7, 9, 'waterLight').set(6, 10, 'waterLight');
      b.set(9, 12, 'stoneDark').set(10, 13, 'stoneDark');
      return b;
    })()
  ),
  'Ember Pendant': done(
    (() => {
      const b = B();
      b.line(2, 1, 6, 7, 'gold').line(13, 1, 9, 7, 'gold');
      b.ellipse(7.5, 11, 3, 3, 'ember').set(7, 7, 'ember').set(8, 7, 'ember').fill(7, 8, 2, 1, 'ember');
      b.ellipse(7, 10, 1, 1, 'emberLight').set(7, 10, 'cream');
      b.recolour((c, x, y) => c === 'ember' && y >= 13, 'brickDark');
      return b;
    })()
  ),
  'Void-touched Bracelet': done(
    (() => {
      const b = B();
      ring(b, 7.5, 9, 6.5, 5, 'coal', 'potionDark', 'coal');
      [[2, 8], [4, 5], [11, 5], [13, 9], [10, 13], [5, 13]].forEach(([x, y]) => b.get(x, y) && b.set(x, y, 'potion'));
      b.set(7, 4, 'gold').set(8, 4, 'gold').set(7, 14, 'gold').set(8, 14, 'gold');
      return b;
    })()
  )
};
