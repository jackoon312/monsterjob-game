// Small UI icons, drawn as text grids in the room palette. Each fits an
// 8x8 cell of public/assets/ui/icons.png. Gear-slot icons are shown at 1x
// (under a creature's feet, like the 1x labels); stars and the working
// gear at 2x. The sparkle is the Rare+ particle and is tinted per creature.
const { part } = require('../lib/sprite');
const { Bitmap } = require('../lib/bitmap');

const LEGEND = {
  O: 'outline',
  g: 'gold',
  G: 'emberLight',
  w: 'water',
  L: 'waterLight',
  p: 'potion',
  d: 'potionDark',
  c: 'cream',
  b: 'woodDark',
  B: 'wood'
};

const icon = (rows) => {
  const p = part(rows, LEGEND); // validates row widths and characters
  const b = new Bitmap(p.w, p.h);
  p.rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && b.set(x, y, LEGEND[ch])));
  return b;
};

module.exports = {
  icons: {
    // gear slots: head (gold helmet), body (blue shirt), accessory (purple gem)
    head: icon(['..OOO..', '.OGggO.', 'OGggggO', 'OgggggO', 'OOOOOOO', 'Og...gO', 'OO...OO']),
    body: icon(['OOO.OOO', 'OLwOwwO', 'OwwwwwO', 'OOwwwOO', '.OwwwO.', '.OwwwO.', '.OOOOO.']),
    accessory: icon(['...O...', '..OcO..', '.OcppO.', 'OppppdO', '.OpddO.', '..OdO..', '...O...']),
    // trophy stars: an earned one and an empty slot
    starOn: icon(['...O...', '..OGO..', 'OOOGOOO', 'OGggggO', '.OgggO.', '.OgOgO.', '.OO.OO.']),
    starOff: icon(['...O...', '..OBO..', 'OOOBOOO', 'OBbbbbO', '.ObbbO.', '.ObObO.', '.OO.OO.']),
    // the working badge: a gear in two positions, swapped to tick round
    gearA: icon(['..O.O..', '.OgOgO.', 'OgggggO', 'OggOggO', 'OgggggO', '.OgOgO.', '..O.O..']),
    gearB: icon(['.O...O.', 'OgOOOgO', '.OgggO.', '.OgOgO.', '.OgggO.', 'OgOOOgO', '.O...O.']),
    // Rare+ particle: a little four-point sparkle
    spark: icon(['..c..', '..c..', 'ccccc', '..c..', '..c..'])
  }
};
