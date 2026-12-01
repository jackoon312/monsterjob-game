// Blazewarden - Rare Fire. A stout little badger guardian in a steel
// helmet with a flame plume, carrying its fire safely inside a brass lantern. The
// lantern (a controlled flame, not a burning body) is its signature.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, body, glow } = require('../lib/rig');

const LEGEND = { S: 'steel', s: 'steelDark', R: 'fire', r: 'fireDark', c: 'cream', d: 'creamShade', p: 'blush', B: 'voltDark', Y: 'flame', F: 'flameCore' };
const P = (rows) => part(rows, LEGEND);

// A badger face: cream with a dark stripe down each side through the eyes,
// so it reads as a badger, not a fox.
const HEAD = P([
  '...SSSSSSSSSS...',
  '..SSFSSSSSSSSS..',
  '.SSFSSSSSSSSSSS.',
  'ssssssssssssssss',
  'RrrrrccsccrrrrrR',
  'RrrrrcccccrrrrrR',
  'RrrrrcccccrrrrrR',
  'RrrrrcccccrrrrrR',
  'RcrrrcccccrrrrcR',
  'rpccccccccccccpr',
  '.rccccccccccccr.',
  '..rddccccccddr..',
  '....rddddddr....'
]);

// ears stick out sideways from under the helmet brim
const EARS = P(['RR..............RR', 'RrR............RrR', '.RR............RR.']);

// The helmet's flame plume flickers but stays neat: a controlled flame.
const PLUMES = [
  P(['.Y..', 'YFY.', 'YFFY', '.YY.']),
  P(['..Y.', '.YFY', 'YFFY', '.YY.']),
  P(['.Y..', '.FY.', 'YFFY', '.YY.'])
];
const PLUME_FLARE = P(['..Y.', '.YF.', 'YFFY', 'YFFY', '.YY.']);

const LANTERN = (core) => P(['..BB..', '.B..B.', 'BBBBBB', `BY${core}${core}YB`, `BY${core}${core}YB`, 'BYYYYB', 'BBBBBB', '.BBBB.']);
const LANTERNS = [LANTERN('F'), LANTERN('Y'), LANTERN('F')];

const BODY = body({ B: 'fire', b: 'fireDark', n: 'cream' });
const PAW = P(['RR', 'Rr']);

function draw(beat) {
  const f = new Frame();
  const headY = 7 + beat.headDy - beat.lift;
  const bodyY = 20 - beat.lift;
  const lanternY = 16 - beat.lift + (beat.airborne ? 1 : 0);
  f.stamp(beat.airborne ? BODY.tuck : BODY.stand, 11, bodyY);
  f.stamp(PAW, 20, bodyY + 2);
  f.stamp(EARS, 7, headY + 3);
  f.stamp(HEAD, 8, headY);
  const plume = beat.flare ? PLUME_FLARE : PLUMES[beat.flicker];
  f.stamp(plume, 14, headY - plume.h + 2);
  f.stamp(beat.flare ? LANTERN('F') : LANTERNS[beat.flicker], 22, lanternY);
  stampFace(f, { eyes: beat.eyes, left: [10, headY + 5], right: [19, headY + 5], mouth: [14, headY + 9] });
  // warm light spilling from the lantern
  glow(f, 22, lanternY + 2, 6, 5, beat.flare ? 'flameCore' : 'flame', beat.flare ? 2 : 1, beat.flicker);
  return f;
}

module.exports = { species: 'Blazewarden', frames: animate(draw) };
