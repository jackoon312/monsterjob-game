// Cosmicvanguard - Legendary Psychic. A little star-knight: its round body
// is a patch of night sky full of twinkling stars, with a pale moon face,
// a gold crescent-moon helm, a short violet cape and a shooting-star spear.
// Not a nebula cloud: a small guardian made of the night.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { N: 'deep', D: 'deepDark', c: 'cream', d: 'creamShade', V: 'volt', v: 'voltDark', C: 'crystal', K: 'crystalDark', w: 'white', G: 'spark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// night-sky body; which stars are lit changes with the beat
const STARS = [[3, 8], [6, 15], [14, 4], [16, 13], [10, 18], [2, 12], [15, 9], [8, 2]];
const BODY = (k) =>
  shape(19, 20, (x, y) => {
    const d = ((x - 9) / 9.5) ** 2 + ((y - 10) / 10) ** 2;
    if (d > 1) return '.';
    const star = STARS.findIndex(([sx, sy]) => sx === x && sy === y);
    if (star >= 0) return (star + k) % 3 === 0 ? 'G' : 'w';
    if (d > 0.75 && (x > 12 || y > 14)) return 'D';
    return 'N';
  }, LEGEND);
const BODIES = [BODY(0), BODY(1), BODY(2)];

// pale moon face
const FACE = shape(12, 9, (x, y) => {
  const d = ((x - 5.5) / 6) ** 2 + ((y - 4) / 4.5) ** 2;
  if (d > 1) return '.';
  return d > 0.7 && (x > 7 || y > 5) ? 'd' : 'c';
}, LEGEND);

// a gold crescent helm curving over the head
// a gold crescent moon rising straight from the top of its head, and a
// small gem on its brow
const CREST = P(['..VVVV.', '.VVv...', 'VVv....', 'VV.....', 'VVv....', '.VVVVv.', '...vv..']);
const GEM = P(['.V.', 'VGV', '.V.']);
const CAPE_L = P(['CC', 'CK', 'CK', 'KK']);
const CAPE_R = P(['CC', 'KC', 'KC', 'KK']);
const FEET = P(['DD....DD']);
// shooting-star spear
const SPEAR = P(['.w.', 'wVw', '.w.', '.v.', '.v.', '.v.', '.v.', '.v.', '.v.', '.v.', '.v.']);

function draw(beat) {
  const f = new Frame();
  const top = 8 + beat.headDy - beat.lift;
  f.stamp(CAPE_L, 5, top + 9);
  f.stamp(CAPE_R, 25, top + 9);
  f.stamp(SPEAR, 25, top - 1);
  f.stamp(FEET, 12, 28 - beat.lift + (beat.airborne ? -1 : 0));
  f.stamp(BODIES[beat.flicker], 7, top);
  f.stamp(CREST, 13, top - 4);
  f.stamp(FACE, 10, top + 4);
  f.stamp(GEM, 15, top + 2, { outline: false });
  stampFace(f, { eyes: beat.eyes, left: [11, top + 5], right: [18, top + 5], mouth: [14, top + 9] });
  f.set(11, top + 9, 'blush').set(20, top + 9, 'blush');
  // a small star orbiting the knight
  const orbit = [[4, top + 3], [16, top - 4], [28, top + 20]][beat.flicker];
  if (orbit[1] >= 0 && f.px[orbit[1] * 32 + orbit[0]] === null) f.set(orbit[0], orbit[1], 'volt');
  return f;
}

module.exports = { species: 'Cosmicvanguard', frames: animate(draw) };
