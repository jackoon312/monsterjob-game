// Chronodepths - Legendary Psychic. Its body is an hourglass in a gold
// frame, filled with water instead of sand: the face looks out of the
// upper bulb, droplets fall through the waist into the lower bulb, and a
// faint psychic shimmer surrounds the glass.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape, glow } = require('../lib/rig');

const LEGEND = { V: 'volt', v: 'voltDark', D: 'waterDark', W: 'water', L: 'waterLight', C: 'crystal', l: 'crystalLight', w: 'white', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

// The glass: an upper bulb (the head, full of water) and a lower bulb
// filling up. `level` is how many rows of water the lower bulb holds.
const GLASS = (level) =>
  shape(16, 19, (x, y) => {
    // each bulb is widest in its middle and narrows towards the cap and
    // towards the waist, so the whole thing reads as an hourglass
    const bulbHalf = (t) => 2 + 6 * Math.sin(Math.PI * t);
    const dx = Math.abs(x - 7.5);
    const upper = y <= 9 && dx <= bulbHalf((y + 1) / 11);
    const waist = y >= 9 && y <= 10 && dx <= 1.5;
    const lower = y >= 11 && dx <= bulbHalf((y - 10) / 9);
    if (!upper && !waist && !lower) return '.';
    if (upper) {
      if (((x - 4.5) / 2) ** 2 + ((y - 2.5) / 1.5) ** 2 <= 1) return 'w'; // glint on the glass
      return x > 12 || y > 7 ? 'D' : y < 2 ? 'L' : 'W';
    }
    if (waist) return 'L';
    if (y > 18 - level) return x > 12 ? 'D' : 'W';
    return (x + y) % 5 === 0 ? 'l' : '.';
  }, LEGEND);
const GLASSES = [GLASS(4), GLASS(5), GLASS(6)];

// gold caps top and bottom; no side pillars, so the glass's pinched waist
// shows clearly
const CAP = P(['.VVVVVVVVVVVVVV.', 'VVvvvvvvvvvvvvVV']);
const FEET = P(['vv..........vv']);

function draw(beat) {
  const f = new Frame();
  const top = 5 + beat.headDy - beat.lift;
  // psychic shimmer around the glass
  glow(f, 8, top + 3, 16, 16, beat.flare ? 'crystalLight' : 'crystal', 1, beat.flicker);
  f.stamp(GLASSES[beat.flare ? 2 : beat.flicker], 8, top + 2);
  f.stamp(CAP, 8, top);
  f.stamp(CAP, 8, top + 21);
  f.stamp(FEET, 9, 28 - beat.lift + (beat.airborne ? -1 : 0)); // feet stay planted while it breathes
  stampFace(f, { eyes: beat.eyes, left: [11, top + 5], right: [18, top + 5], mouth: [14, top + 9] });
  f.set(9, top + 9, 'blush').set(10, top + 9, 'blush').set(21, top + 9, 'blush').set(22, top + 9, 'blush');
  // a droplet falling through the waist
  f.set(16, top + 12 + beat.flicker, 'white');
  return f;
}

module.exports = { species: 'Chronodepths', frames: animate(draw) };
