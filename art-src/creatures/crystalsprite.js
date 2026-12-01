// Crystalsprite - Rare Psychic. A small faceted lilac gem that floats,
// with a face on its front facet, two crystal shards orbiting it like
// little hands, and sparkles winking around it. A whole gem, not a rock
// wearing crystals.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { D: 'crystalDark', C: 'crystal', L: 'crystalLight', w: 'white', G: 'spark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// Gem outline: a crown (rows 0-5) widening to a girdle, then a pavilion
// narrowing to a point. Facets are split down the middle and lit from the
// top left.
const W = 18;
const H = 22;
const halfWidth = (y) => (y <= 5 ? 4 + y : y <= 7 ? 9 : Math.max(9 - Math.ceil((y - 7) * 0.65), 0));
const GEM = shape(W, H, (x, y) => {
  const half = halfWidth(y);
  const dx = x - 8.5;
  if (Math.abs(dx) > half) return '.';
  if (y === 6) return 'D'; // girdle line
  if (y < 6) return dx < -1 ? 'L' : dx > 2 ? 'C' : (x + y) % 3 === 0 ? 'w' : 'L';
  if (Math.abs(dx) <= 0.5 && y > 16) return 'D';
  return dx < 0 ? (y < 12 ? 'L' : 'C') : y < 12 ? 'C' : 'D';
}, LEGEND);

const SHARD = P(['.L.', 'LCC', 'CCD', '.D.']);
const SPARKLE = P(['.w.', 'wGw', '.w.']);
const SPARKS = [
  [[1, 4], [27, 9]],
  [[3, 1], [28, 15]],
  [[0, 10], [26, 3]]
];

function draw(beat) {
  const f = new Frame();
  const top = 4 + beat.headDy - beat.lift;
  const orbit = [0, 1, 0][beat.flicker] + (beat.flare ? -1 : 0);
  // shadow on the ground beneath the floating gem
  const sw = beat.lift ? 4 : 6;
  for (let x = 16 - sw; x <= 15 + sw; x++) for (let y = 28; y <= 29; y++) if ((x + y) % 2 === 0) f.set(x, y, 'crystalDark');
  f.stamp(SHARD, 3, top + 11 + orbit);
  f.stamp(SHARD, 26, top + 11 - orbit);
  f.stamp(GEM, 7, top);
  stampFace(f, { eyes: beat.eyes, left: [11, top + 8], right: [18, top + 8], mouth: [14, top + 12] });
  f.set(10, top + 12, 'blush').set(11, top + 12, 'blush').set(20, top + 12, 'blush').set(21, top + 12, 'blush');
  SPARKS[beat.flicker].forEach(([x, y]) => f.stamp(SPARKLE, x, y, { outline: false }));
  if (beat.flare) f.stamp(SPARKLE, 14, 0, { outline: false });
  return f;
}

module.exports = { species: 'Crystalsprite', frames: animate(draw) };
