// Voltarth - Epic Electric. A calm, stocky capybara carrying a boulder of
// earth and stone on its back, split by glowing lightning cracks, with a
// quartz crystal on its head that crackles like a lightning rod. Calm
// capybara (tall boxy head, big nose, tiny ears), volatile stone.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { b: 'brownDark', B: 'brown', n: 'brownLight', T: 'stoneLight', S: 'stone', s: 'stoneDark', Y: 'volt', y: 'voltDark', F: 'flameCore', w: 'white', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// tall, boxy capybara head: tiny ears, eyes set high, a big blunt nose
const HEAD = P([
  '.b..........b.',
  'bBBBBBBBBBBBBb',
  'BBBBBBBBBBBBBB',
  'BBBBBBBBBBBBBB',
  'BBBBBBBBBBBBBB',
  'BBBBBBBBBBBBBB',
  'BBBBBBBBBBBBBB',
  'BppBBBBBBBBppB',
  'BBnnnnnnnnnnBB',
  'Bnnnnnnnnnnnnb',
  'bnnnbbnnbbnnnb',
  'bnnnnnnnnnnnnb',
  '.bnnnnnnnnnnb.',
  '..bbbbbbbbbb..'
]);

const QUARTZ = P(['..w..', '.wTT.', '.TTS.', 'TTTSs', '.Ts..']);

// the boulder on its back, rising behind the head, with a lightning crack
// that flickers bright and dim
const CRACKS = [[3, 6], [4, 7], [4, 8], [5, 9], [6, 10], [6, 11], [20, 5], [19, 6], [20, 7], [21, 8], [21, 9], [20, 10], [9, 1], [10, 2], [12, 2], [13, 3]];
const BOULDER = (lit) =>
  shape(24, 16, (x, y) => {
    const inRock = ((x - 11.5) / 12) ** 2 + ((y - 10) / 10) ** 2 <= 1 && y <= 15;
    if (!inRock) return '.';
    if (CRACKS.some(([cx, cy]) => cx === x && cy === y)) return lit ? 'F' : 'Y';
    if (CRACKS.some(([cx, cy]) => Math.abs(cx - x) + Math.abs(cy - y) === 1) && lit) return 'Y';
    if (((x - 11.5) / 12) ** 2 + ((y - 8) / 10) ** 2 > 1) return 'T';
    return x > 18 || y >= 12 ? 's' : 'S';
  }, LEGEND);
const BOULDERS = [BOULDER(true), BOULDER(false), BOULDER(true)];

const BODY = P([
  '.BBBBBBBBBBBB.',
  'BBBnnnnnnnnBBB',
  'BBnnnnnnnnnnBB',
  'bBnnnnnnnnnnBb',
  'bBBnnnnnnnnBBb',
  'bBBBBBBBBBBBBb',
  '.BBB......BBB.',
  '.bbb......bbb.'
]);
const BODY_TUCK = P(BODY.rows.slice(0, 6).concat(['.bbb......bbb.']));

function draw(beat) {
  const f = new Frame();
  const headY = 9 + beat.headDy - beat.lift;
  const bodyY = 21 - beat.lift;
  f.stamp(BOULDERS[beat.flare ? 0 : beat.flicker], 4, headY - 3);
  f.stamp(beat.airborne ? BODY_TUCK : BODY, 9, bodyY);
  f.stamp(HEAD, 9, headY);
  f.stamp(QUARTZ, 14, headY - 5);
  stampFace(f, { eyes: beat.eyes, left: [11, headY + 3], right: [18, headY + 3] });
  // sparks jumping off the quartz
  const arcs = [[[13, headY - 5], [20, headY - 3]], [[19, headY - 6]], [[12, headY - 3], [20, headY - 5], [16, headY - 7]]];
  (beat.flare ? arcs[2] : arcs[beat.flicker]).forEach(([x, y]) => {
    if (y >= 0 && f.px[y * 32 + x] === null) f.set(x, y, 'volt');
  });
  return f;
}

module.exports = { species: 'Voltarth', frames: animate(draw) };
