// Abysswhale - Rare Water. A deep-navy whale calf floating along, its tail
// curled up behind it, a crust of barnacles on its brow and rows of
// glowing freckles like a deep-sea fish. Not a round blue ball: dark,
// wide, grooved throat, bioluminescent.
const { Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { N: 'deep', D: 'deepDark', c: 'cream', d: 'creamShade', G: 'spark', g: 'waterLight', T: 'stoneLight', t: 'stone', p: 'blush' };

const inBody = (x, y) => ((x - 11) / 11.5) ** 2 + ((y - 8.5) / 8.5) ** 2 <= 1;
const SPOTS = [[3, 6], [5, 3], [8, 2], [15, 2], [18, 4], [20, 7], [2, 9], [21, 10]];

const BODY = (lit) =>
  shape(
    23,
    17,
    (x, y) => {
      if (!inBody(x, y)) return '.';
      if (SPOTS.some(([sx, sy]) => sx === x && sy === y)) return lit ? 'G' : 'g';
      if (y >= 10 && Math.abs(x - 11) <= 7) return x % 2 === 0 ? 'd' : 'c';
      if (!inBody(x + 2, y + 1) || y >= 14) return 'D';
      return 'N';
    },
    LEGEND
  );
const BODIES = [BODY(true), BODY(false)];

const TAIL = shape(
  10,
  8,
  (x, y) => {
    const fluke = (y <= 2 && (x <= 3 || x >= 6)) || (y > 2 && y <= 4 && x >= 2 && x <= 7) || (y > 4 && x >= 3 && x <= 6);
    if (!fluke) return '.';
    return y <= 1 ? 'D' : 'N';
  },
  LEGEND
);

const FIN = shape(4, 3, (x, y) => (y === 0 || x >= y ? (y === 2 ? 'D' : 'N') : '.'), LEGEND);
const FIN_R = shape(4, 3, (x, y) => (y === 0 || 3 - x >= y ? (y === 2 ? 'D' : 'N') : '.'), LEGEND);

const BARNACLES = shape(7, 3, (x, y) => {
  const at = [[1, 1], [3, 0], [5, 1]].find(([bx, by]) => Math.abs(x - bx) + Math.abs(y - by) <= 1);
  if (!at) return '.';
  return x === at[0] && y === at[1] ? 't' : 'T';
}, LEGEND);

function draw(beat) {
  const f = new Frame();
  const top = 8 + beat.headDy - beat.lift;
  // ground shadow, smaller the higher it floats
  const sw = beat.lift ? 5 : 7;
  for (let x = 16 - sw; x <= 15 + sw; x++) for (let y = 28; y <= 29; y++) if ((x + y) % 2 === 0) f.set(x, y, 'deepDark');
  // bubbles drifting up from below
  const bubbles = [[[9, 26], [12, 24]], [[10, 25], [21, 26]], [[22, 24], [8, 27]]][beat.flicker];
  bubbles.forEach(([x, y]) => f.set(x, y - beat.lift, 'waterLight'));
  f.stamp(TAIL, 19, top - 4);
  f.stamp(FIN, 2, top + 11);
  f.stamp(FIN_R, 26, top + 11);
  f.stamp(BODIES[beat.flicker === 1 && !beat.flare ? 1 : 0], 5, top);
  f.stamp(BARNACLES, 7, top - 1);
  stampFace(f, { eyes: beat.eyes, left: [10, top + 5], right: [19, top + 5], mouth: [14, top + 10] });
  f.set(9, top + 9, 'blush').set(10, top + 9, 'blush').set(21, top + 9, 'blush').set(22, top + 9, 'blush');
  // a halo of light round the freckles when they flare
  if (beat.flicker !== 1 || beat.flare) {
    SPOTS.forEach(([sx, sy]) => {
      [[0, -1], [-1, 0], [1, 0]].forEach(([dx, dy]) => {
        const x = 5 + sx + dx;
        const y = top + sy + dy;
        if (f.px[y * 32 + x] === null && y >= 0) f.set(x, y, 'spark');
      });
    });
  }
  return f;
}

module.exports = { species: 'Abysswhale', frames: animate(draw) };
