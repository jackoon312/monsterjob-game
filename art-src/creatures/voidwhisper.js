// Voidwhisper - Legendary Dark. A small shadow creature peeking out of a
// tear in the air: only its hooded head with a pale little face and two
// paws gripping the rift's edges show, the rift glowing violet at its rim
// with stars inside, and whisper-dots drifting out. Not a cat, fox or gas
// ball: something looking in from the space between shadows.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { K: 'voidDark', V: 'void', D: 'crystalDark', C: 'crystal', l: 'crystalLight', w: 'white', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// the rift: a tall, narrow jagged tear widest in the middle, dark inside with a few
// stars, rimmed in glowing violet, pointed top and bottom
const RIFT = (twinkle) =>
  shape(20, 24, (x, y) => {
    const t = 1 - Math.abs(y - 11.5) / 12;
    const half = 9.5 * Math.sqrt(Math.max(t, 0)) - ((y * 7) % 3 === 0 ? 1 : 0);
    const dx = Math.abs(x - 9.5);
    if (dx > half) return '.';
    if (dx > half - 1.2) return y % 3 === twinkle % 3 ? 'l' : 'C';
    if ([[3, 12], [16, 10], [6, 18], [13, 17], [9, 2]].some(([sx, sy]) => sx === x && sy === y)) return (x + twinkle) % 2 ? 'w' : 'l';
    return 'K';
  }, LEGEND);
const RIFTS = [RIFT(0), RIFT(1), RIFT(2)];

// the hood and the pale face inside it
const HEAD = P([
  '....VVVVVVVV....',
  '..VVVVVVVVVVVV..',
  '.VVVVVVVVVVVVVV.',
  'VVVllllllllllVVV',
  'VVllllllllllllVV',
  'VVllllllllllllVV',
  'VVllllllllllllVV',
  'VVlppllllllpplVV',
  'VVVllllllllllVVV',
  '.VVVVllllllVVVV.',
  '..VVVVVVVVVVVV..'
]);
// long drooping hood-ears
const EAR_L = P(['VV.', 'VVV', '.VV', '.VV', '..V']);
const EAR_R = P(['.VV', 'VVV', 'VV.', 'VV.', 'V..']);
const PAW = P(['VV', 'VV']);

function draw(beat) {
  const f = new Frame();
  const top = 2 + beat.headDy - beat.lift;
  // shadow pooled on the ground under the rift
  for (let x = 10; x <= 21; x++) for (let y = 28; y <= 29; y++) if ((x + y) % 2 === 0) f.set(x, y, 'voidDark');
  f.stamp(RIFTS[beat.flicker], 6, 4 - beat.lift);
  // peeking further out at the top of the hop
  const peek = beat.flare ? -2 : 0;
  f.stamp(EAR_L, 6, top + 8 + peek);
  f.stamp(EAR_R, 23, top + 8 + peek);
  f.stamp(HEAD, 8, top + 6 + peek);
  // paws gripping the rift's edges either side, below the face
  f.stamp(PAW, 7, top + 16);
  f.stamp(PAW, 23, top + 16);
  stampFace(f, { eyes: beat.eyes, left: [11, top + 9 + peek], right: [18, top + 9 + peek] });
  // whispers: dots drifting out to the side
  [[[27, 6], [29, 4]], [[28, 5], [30, 3]], [[26, 7], [29, 5], [31, 3]]][beat.flare ? 2 : beat.flicker].forEach(([x, y]) => {
    if (f.px[y * 32 + x] === null) f.set(x, y, 'crystalLight');
  });
  return f;
}

module.exports = { species: 'Voidwhisper', frames: animate(draw) };
