// Icons for the React panels beside the canvas, replacing emoji: 8x8
// drawings shown at 2x (16px) next to text. Room palette.
const { part } = require('../lib/sprite');
const { Bitmap } = require('../lib/bitmap');

const LEGEND = {
  O: 'outline',
  g: 'gold',
  G: 'emberLight',
  e: 'ember',
  m: 'metal',
  M: 'metalLight',
  s: 'stoneDark',
  c: 'cream',
  t: 'tile',
  L: 'grassLight',
  n: 'grass',
  W: 'waterLight',
  w: 'water',
  K: 'waterDark'
};
const icon = (rows) => {
  const p = part(rows, LEGEND);
  const b = new Bitmap(p.w, p.h);
  p.rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && b.set(x, y, LEGEND[ch])));
  return b;
};

module.exports = {
  icons: {
    // a gold coin with a lit rim and a stamped mark
    coin: icon(['..OOOO..', '.OGGggO.', 'OGgOOgeO', 'OggOggeO', 'OgOOggeO', 'OggggeeO', '.OeeeeO.', '..OOOO..']),
    // a gold cup with handles on a stem
    trophy: icon(['.OOOOOO.', 'OOGgggOO', 'OOGggeOO', '.OGggeO.', '..OgeO..', '...OO...', '..OeeO..', '.OOOOOO.']),
    // a padlock
    lock: icon(['..OOOO..', '.OM..mO.', '.Om..mO.', 'OOOOOOOO', 'OMggggeO', 'OggOOgeO', 'OggOggeO', 'OOOOOOOO']),
    // a clock face
    clock: icon(['..OOOO..', '.OccccO.', 'OccOcctO', 'OccOcctO', 'OccOOctO', 'OccccctO', '.OtttsO.', '..OOOO..']),
    // a green tick
    check: icon(['........', '......OO', '.....OLO', 'OO..OLO.', 'OLOOLnO.', '.OLLnO..', '..OnO...', '...O....']),
    // XP: a small blue gem (a sparkle read as "+." next to the number)
    xp: icon(['...OO...', '..OWWO..', '.OWWwwO.', 'OWWwwwKO', 'OwwwwKKO', '.OwwKKO.', '..OKKO..', '...OO...'])
  }
};
