// Stormchaser - Rare Electric. A reckless slate-grey ferret with a flight
// visor pushed up on its head and its own little thundercloud hovering
// overhead, crackling with lightning. The pet storm cloud and the visor
// are its signature; it is not yellow.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, body, shape } = require('../lib/rig');

const LEGEND = { S: 'slate', s: 'slateDark', c: 'cream', Y: 'volt', F: 'flameCore', b: 'brown', G: 'spark', w: 'white', T: 'stoneLight', t: 'stone', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

const HEAD = P([
  '.ss..........ss.',
  'SsSSSSSSSSSSSSsS',
  'SbbbbbbbbbbbbbbS',
  'SbGGGGGGGGGGGGbS',
  'SSbbbbbbbbbbbbSS',
  'SSSSSSSSSSSSSSSS',
  'SSSSSSSSSSSSSSSS',
  'SSSSScccccccSSSS',
  'sppScccccccccpps',
  '.sSccccccccccSs.',
  '..ssSccccccSss..',
  '....ssssssss....'
]);

const BODY = body({ B: 'slate', b: 'slateDark', n: 'cream' });

// a bushy tail with a lightning stripe, swishing up behind
const TAIL = P(['..SS.', '.SYS.', 'SSYS.', 'SYSS.', 'SYSSs', '.SSSs', '..Sss']);

// a puffy cloud: three round puffs with lit tops, a flat darker underside
const CLOUD = shape(16, 8, (x, y) => {
  const puffs = [[3.5, 4, 3.5], [8, 3, 4], [12.5, 4, 3.5]];
  const inPuff = (px, py) => puffs.some(([cx, cy, r]) => ((px - cx) / r) ** 2 + ((py - cy) / r) ** 2 <= 1);
  if (!inPuff(x, y) && !(y >= 5 && y <= 6 && x >= 1 && x <= 14)) return '.';
  if (y >= 6) return 't';
  if (!inPuff(x, y - 1) && x < 12) return 'w';
  return 'T';
}, LEGEND);

const BOLTS = [
  P(['Y.', '.Y', 'Y.', 'YY', '.F']),
  null,
  P(['.Y', 'Y.', 'YY', '.Y', 'F.'])
];
const BOLT_BIG = P(['.Y.', 'YY.', '.YY', 'YFY', 'Y..', 'F..']);

function draw(beat) {
  const f = new Frame();
  const headY = 9 + beat.headDy - beat.lift;
  const bodyY = 20 - beat.lift;
  const cloudX = 1 + (beat.flicker === 2 ? 1 : 0);
  f.stamp(TAIL, 21, bodyY - 3);
  f.stamp(beat.airborne ? BODY.tuck : BODY.stand, 11, bodyY);
  f.stamp(HEAD, 8, headY);
  stampFace(f, { eyes: beat.eyes, left: [10, headY + 4], right: [19, headY + 4], mouth: [14, headY + 8] });
  // the pet storm cloud, always a little above and behind
  f.stamp(CLOUD, cloudX, 1);
  const bolt = beat.flare ? BOLT_BIG : BOLTS[beat.flicker];
  if (bolt) {
    f.stamp(bolt, cloudX + 3, 8, { outline: false });
    // crackle of light round the bolt
    [[-1, 0], [bolt.w, 1], [-1, 3], [bolt.w, 4]].forEach(([dx, dy]) => {
      const x = cloudX + 3 + dx;
      const y = 8 + dy;
      if (f.px[y * 32 + x] === null) f.set(x, y, 'flameCore');
    });
  }
  return f;
}

module.exports = { species: 'Stormchaser', frames: animate(draw) };
