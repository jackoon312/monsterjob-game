// Rootbringer - Rare Nature. A wise little wood spirit: a bark face under a
// cap of moss, twig antlers, a long white moss beard, twiggy arms, and
// flowers that bloom - and glow - around its feet as it moves.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, body, shape } = require('../lib/rig');

const LEGEND = { b: 'brownDark', B: 'brown', n: 'brownLight', g: 'leafDark', G: 'leaf', L: 'leafLight', c: 'cream', w: 'white', p: 'blush', P: 'petal', F: 'flameCore' };
const P = (rows) => part(rows, LEGEND);

const HEAD = P([
  '...LLLLLLLLLL...',
  '.LLGGGGGGGGGGLL.',
  'LGGGGGGGGGGGGGGL',
  'GGgGGGGgGGGGGgGG',
  'gnngnnnnnnnngnng',
  'BnnnnnnnnnnnnnnB',
  'BnnnnnnnnnnnnnnB',
  'BnnnnnnnnnnnnnnB',
  'BnnnnnnnnnnnnnnB',
  'bppnnnnnnnnnnppb',
  '.bnnnnnnnnnnnnb.',
  '..bbnnnnnnnnbb..'
]);

const ANTLER_L = P(['L.L.', '.B.L', '.BB.', '..B.']);
const ANTLER_R = P(['.L.L', 'L.B.', '.BB.', '.B..']);

// The beard starts below the eyes and hangs in a soft point, with a few
// lighter streaks running down it.
const BEARD = shape(10, 10, (x, y) => {
  const widths = [4, 5, 5, 4, 4, 3, 3, 2, 1, 1];
  const centre = 4.5 + (y >= 7 ? (y % 2 ? 0.5 : -0.5) : 0);
  if (Math.abs(x - centre) > widths[y]) return '.';
  return x === 3 || x === 6 ? 'w' : 'c';
}, LEGEND);

const BODY = body({ B: 'brown', b: 'brownDark', n: 'brownLight' });
const ARM_L = P(['L...', 'bb..', '.bbb']);
const ARM_R = P(['...L', '..bb', 'bbb.']);

const FLOWER = P(['.P.', 'PFP', '.P.', '.G.']);
const BUD = P(['.P.', '.G.']);
// which flowers are open on each flicker step: [x, y, open?]
const BLOOMS = [
  [[4, 26, true], [26, 26, false]],
  [[4, 26, true], [26, 26, true]],
  [[6, 26, false], [26, 26, true]]
];

function draw(beat) {
  const f = new Frame();
  const headY = 8 + beat.headDy - beat.lift;
  const bodyY = 20 - beat.lift;
  BLOOMS[beat.flare ? 1 : beat.flicker].forEach(([x, y, open]) => {
    if (open) {
      f.stamp(FLOWER, x, y - 1);
      // soft glow round an open flower
      [[-1, 0], [3, 0], [1, -2]].forEach(([dx, dy]) => {
        const px = x + dx;
        const py = y - 1 + dy;
        if (f.px[py * 32 + px] === null) f.set(px, py, 'flameCore');
      });
    } else f.stamp(BUD, x, y + 1);
  });
  f.stamp(beat.airborne ? BODY.tuck : BODY.stand, 11, bodyY);
  f.stamp(ARM_L, 7, bodyY + 1 - (beat.airborne ? 1 : 0));
  f.stamp(ARM_R, 21, bodyY + 1 - (beat.airborne ? 1 : 0));
  f.stamp(ANTLER_L, 8, headY - 3);
  f.stamp(ANTLER_R, 20, headY - 3);
  f.stamp(HEAD, 8, headY);
  f.stamp(BEARD, 11, headY + 9);
  stampFace(f, { eyes: beat.eyes, left: [10, headY + 5], right: [19, headY + 5] });
  return f;
}

module.exports = { species: 'Rootbringer', frames: animate(draw) };
