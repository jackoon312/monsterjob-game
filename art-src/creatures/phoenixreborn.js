// Phoenixreborn - Legendary Fire. A serene little flame chick of pale gold
// fire, still sitting in the cracked eggshell of ash it was reborn from,
// the cracks glowing, a ring of embers turning slowly behind it and ash
// flakes drifting up. Not a great firebird: a newborn in its ash shell.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape, glow } = require('../lib/rig');

const LEGEND = { F: 'flameCore', Y: 'flame', h: 'fireLight', R: 'fire', s: 'stoneDark', S: 'stone', T: 'stoneLight', v: 'voltDark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// the chick: a round body of pale fire, lit top-left, warmer underneath
const CHICK = shape(18, 16, (x, y) => {
  const d = ((x - 8.5) / 9) ** 2 + ((y - 8) / 8) ** 2;
  if (d > 1) return '.';
  if (((x - 6) / 4) ** 2 + ((y - 4) / 3) ** 2 <= 1) return 'F';
  if (d > 0.7 && (x > 11 || y > 10)) return 'h';
  return 'Y';
}, LEGEND);

// a single curl of flame for a crest
const CRESTS = [P(['.RR.', 'R.hR', '..hR', '.hY.']), P(['RR..', '.hR.', '.hR.', '.hY.']), P(['..RR', '.Rh.', 'Rh..', '.hY.'])];
const CREST_FLARE = P(['.R.R.', 'R.hR.', '.RhR.', '..hR.', '.hY..']);

const WING_DOWN_L = P(['..hh', '.hRR', 'hRR.', 'RR..']);
const WING_DOWN_R = P(['hh..', 'RRh.', '.RRh', '..RR']);
const WING_UP_L = P(['R...', 'Rh..', '.RhY', '..RR']);
const WING_UP_R = P(['...R', '..hR', 'YhR.', 'RR..']);

// the lower half of the ash eggshell: an even zigzag where it broke, and
// three glowing cracks running down from the rim
const CRACKS = [[5, 3], [5, 4], [6, 5], [11, 3], [11, 4], [10, 5], [10, 6], [16, 3], [16, 4], [17, 5]];
const SHELL = (lit) =>
  shape(22, 9, (x, y) => {
    const rim = x % 4 === 1 ? 0 : x % 4 === 3 ? 2 : 1; // zigzag teeth
    const inBowl = y >= rim && ((x - 10.5) / 11) ** 2 + ((y - 0) / 9) ** 2 <= 1;
    if (!inBowl) return '.';
    if (CRACKS.some(([cx, cy]) => cx === x && cy === y)) return lit ? 'F' : 'Y';
    if (y <= rim + 1) return 'T';
    return x > 15 || y >= 7 ? 's' : 'S';
  }, LEGEND);
const SHELLS = [SHELL(true), SHELL(false)];

const BEAK = P(['vvv', '.v.']);

// the ember ring: dots on a circle behind the chick, turning a little
// every beat
function emberRing(f, cx, cy, step) {
  for (let i = 0; i < 28; i++) {
    if (i % 7 === 6) continue; // small gaps so it reads as a ring of embers
    const a = ((i + step * 0.5) / 28) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * 12);
    const y = Math.round(cy + Math.sin(a) * 9);
    if (y < 0 || y > 21 || x < 0 || x > 31) continue;
    if (f.px[y * 32 + x] === null) f.set(x, y, i % 4 === 0 ? 'flameCore' : 'flame');
  }
}

function draw(beat) {
  const f = new Frame();
  const top = 8 + beat.headDy - beat.lift;
  emberRing(f, 16, top + 7, beat.flicker + (beat.flare ? 3 : 0));
  // ash flakes drifting up
  [[[5, 6], [26, 3]], [[6, 4], [25, 7]], [[4, 8], [27, 5]]][beat.flicker].forEach(([x, y]) => {
    if (f.px[y * 32 + x] === null) f.set(x, y, 'stoneLight');
  });
  const wingsUp = beat.airborne;
  f.stamp(wingsUp ? WING_UP_L : WING_DOWN_L, 4, top + 5 - (wingsUp ? 3 : 0));
  f.stamp(wingsUp ? WING_UP_R : WING_DOWN_R, 24, top + 5 - (wingsUp ? 3 : 0));
  f.stamp(CHICK, 7, top);
  const crest = beat.flare ? CREST_FLARE : CRESTS[beat.flicker];
  f.stamp(crest, 14, top - crest.h + 1);
  f.stamp(SHELLS[beat.flicker === 1 && !beat.flare ? 1 : 0], 5, 20);
  stampFace(f, { eyes: beat.eyes, left: [11, top + 5], right: [18, top + 5] });
  f.stamp(BEAK, 15, top + 9, { outline: false });
  f.set(9, top + 9, 'blush').set(10, top + 9, 'blush').set(21, top + 9, 'blush').set(22, top + 9, 'blush');
  glow(f, 7, top + 1, 18, 3, beat.flare ? 'flameCore' : 'flame', 1, beat.flicker);
  return f;
}

module.exports = { species: 'Phoenixreborn', frames: animate(draw) };
