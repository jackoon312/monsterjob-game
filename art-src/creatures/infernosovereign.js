// Infernosovereign - Epic Fire. A royal ram: a forelock and fleece of
// round tufts of flame wool, big curled gold horns either side of a long cream face,
// and a small gold crown. Not a lion: the fire is wool on its head and
// back, not a mane round its face.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape, glow } = require('../lib/rig');

const LEGEND = { r: 'fireDark', R: 'fire', h: 'fireLight', Y: 'flame', F: 'flameCore', c: 'cream', d: 'creamShade', V: 'volt', v: 'voltDark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// Each tuft of wool is its own round puff, stamped separately so its
// outline shows between neighbours: lit top-left, flame flecks, darker
// underside.
const puff = (r, fleck) =>
  shape(r * 2 + 1, r * 2 + 1, (x, y) => {
    const d = ((x - r) / (r + 0.3)) ** 2 + ((y - r) / (r + 0.3)) ** 2;
    if (d > 1) return '.';
    if (y < r - 1 && x < r + 1) return (x + y + fleck) % 3 === 0 ? 'F' : 'Y';
    if (y > r + 1) return 'R';
    return 'h';
  }, LEGEND);
const PUFF = [0, 1, 2].map((k) => puff(3, k));
const PUFF_BIG = [0, 1, 2].map((k) => puff(4, k));
// forelock tufts across the top of the head, and a fleece of tufts below
const FORELOCK_AT = [[7, 1], [12, 0], [17, 1]];
const FLEECE_AT = [[7, -2], [15, -2], [11, 0], [8, 2], [14, 2]];
const LEGS = P(['rr....rr', 'rr....rr']);

const FACE = P([
  '..cccccccc..',
  '.cccccccccc.',
  'cccccccccccc',
  'cccccccccccc',
  'cccccccccccc',
  'cccccccccccc',
  'cppccccccppc',
  'dccccccccccd',
  '.dcccccccccd',
  '.ddccccccdd.',
  '...dddddd...'
]);

// big curled horns
const HORN_L = P(['.vVVV.', 'vV..VV', 'V.VV.V', 'V.Vv.V', 'Vv..Vv', '.VVVv.']);
const HORN_R = P(['.VVVv.', 'VV..Vv', 'V.VV.V', 'V.vV.V', 'vV..vV', '.vVVV.']);
const CROWN = P(['V.V.V', 'VVVVV', 'vRvRv']);

function draw(beat) {
  const f = new Frame();
  const top = 6 + beat.headDy - beat.lift;
  const faceY = top + 5;
  const bodyY = 19 - beat.lift;
  FLEECE_AT.forEach(([x, y], i) => f.stamp(PUFF_BIG[(i + beat.flicker) % 3], x, bodyY - 1 + y));
  f.stamp(LEGS, 12, bodyY + 8 - (beat.airborne ? 1 : 0));
  f.stamp(HORN_L, 5, faceY + 1);
  f.stamp(HORN_R, 21, faceY + 1);
  f.stamp(FACE, 10, faceY);
  FORELOCK_AT.forEach(([x, y], i) => f.stamp(PUFF[(i + beat.flicker) % 3], x, top + y));
  f.stamp(CROWN, 14, top - 2);
  stampFace(f, { eyes: beat.eyes, left: [11, faceY + 3], right: [18, faceY + 3], mouth: [14, faceY + 7] });
  // heat shimmer above the burning forelock
  glow(f, 8, top, 16, 3, beat.flare ? 'flameCore' : 'flame', beat.flare ? 2 : 1, beat.flicker);
  return f;
}

module.exports = { species: 'Infernosovereign', frames: animate(draw) };
