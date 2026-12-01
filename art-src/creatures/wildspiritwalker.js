// Wildspiritwalker - Epic Nature. A spectral jackalope: a pale mint
// rabbit-spirit with short ears, great branching antlers hung with glowing
// leaves, and a body that fades into a curling wisp instead of legs. Not a
// deer: a ghostly antlered hare.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { M: 'mint', m: 'mintShade', w: 'white', B: 'brown', b: 'brownDark', G: 'leaf', g: 'leafDark', L: 'leafLight', S: 'spark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// thin antlers: a main beam sweeping up and out, two tines, leaves at the tips
const ANTLER_L = P(['L....L.', 'B....B.', '.B..B..', '.BB.B.L', '..BBB.B', '...BBB.', '....B..']);
const ANTLER_R = P(['.L....L', '.B....B', '..B..B.', 'L.B.BB.', 'B.BBB..', '.BBB...', '..B....']);
// ears flopping outward and down
const EAR_L = P(['..MM', '.MMm', 'MMm.', 'Mm..']);
const EAR_R = P(['MM..', 'mMM.', '.mMM', '..mM']);

const HEAD = P([
  '...MMMMMMMMMM...',
  '.MMwMMMMMMMMMMM.',
  'MMwMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMM',
  'MMMMMMMMMMMMMMMM',
  'mppMMMMMMMMMMppm',
  '.mMMMMMMMMMMMMm.',
  '..mmMMMMMMMMmm..',
  '....mmmmmmmm....'
]);

// the body narrows and curls away into a wisp; its tail end dithers out
const WISP = (phase) =>
  shape(16, 9, (x, y) => {
    const centre = 7.5 + y * 0.6;
    const half = 6 - y * 0.75;
    if (Math.abs(x - centre) > half) return '.';
    if (y >= 6 && (x + y + phase) % 2 === 0) return '.';
    if (y <= 3 && Math.abs(x - centre) < 3) return 'w';
    return x > centre + half - 2 ? 'm' : 'M';
  }, LEGEND);
const WISPS = [WISP(0), WISP(1), WISP(0)];

const MOTES = [
  [[3, 12], [27, 16], [6, 22]],
  [[4, 10], [28, 13], [25, 22]],
  [[2, 15], [26, 11], [7, 19]]
];

function draw(beat) {
  const f = new Frame();
  const headY = 11 + beat.headDy - beat.lift;
  // a faint spirit shadow
  for (let x = 12; x <= 21; x++) if (x % 2 === 0) f.set(x, 29, 'mintShade');
  f.stamp(WISPS[beat.flicker], 9, headY + 9);
  f.stamp(ANTLER_L, 5, headY - 7);
  f.stamp(ANTLER_R, 20, headY - 7);
  f.stamp(EAR_L, 4, headY + 1);
  f.stamp(EAR_R, 24, headY + 1);
  f.stamp(HEAD, 8, headY);
  stampFace(f, { eyes: beat.eyes, left: [10, headY + 3], right: [19, headY + 3], mouth: [14, headY + 7] });
  // glowing antler leaves and drifting spirit motes
  const leaves = [[5, headY - 7], [10, headY - 7], [11, headY - 4], [21, headY - 7], [26, headY - 7], [20, headY - 4]];
  leaves.forEach(([x, y], i) => {
    if ((i + beat.flicker) % 2 === 0 || beat.flare) {
      [[0, -1], [-1, 0], [1, 0]].forEach(([dx, dy]) => {
        const px = x + dx;
        const py = y + dy;
        if (py >= 0 && f.px[py * 32 + px] === null) f.set(px, py, 'spark');
      });
    }
  });
  MOTES[beat.flicker].forEach(([x, y]) => f.set(x, y - beat.lift, 'leafLight'));
  return f;
}

module.exports = { species: 'Wildspiritwalker', frames: animate(draw) };
