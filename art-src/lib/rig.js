// Shared building blocks so every creature blinks, breathes and hops the
// same way. A creature module only supplies its own shapes and colours, and
// one draw(beat) function; animate() turns that into the idle and work rows.
const { part } = require('./sprite');

const FACE = { O: 'outline', w: 'white' };

// Standard 3x4 eye. Stamped over the head with no outline of its own, so
// '.' lets the fur underneath show through.
const EYES = {
  open: part(['OOO', 'wOO', 'OOO', 'OOO'], FACE),
  blink: part(['...', '...', 'OOO', '...'], FACE),
  happy: part(['...', '.O.', 'O.O', '...'], FACE)
};

const SMILE = part(['O..O', '.OO.'], FACE);

// left / right: top-left corner of each eye. mouth: top-left of the smile
// (omit for creatures whose mouth is hidden).
function stampFace(frame, { eyes = 'open', left, right, mouth }) {
  frame.stamp(EYES[eyes], left[0], left[1], { outline: false });
  frame.stamp(EYES[eyes], right[0], right[1], { outline: false });
  if (mouth) frame.stamp(SMILE, mouth[0], mouth[1], { outline: false });
}

// One beat = one frame of animation.
//   lift     whole creature moves up this many pixels (a hop)
//   headDy   head sinks this many pixels (breathing in / landing squash)
//   airborne feet are off the ground - draw them tucked
//   eyes     'open' | 'blink' | 'happy'
//   flicker  0..2, a free-running cycle for secondary motion (flame, sparks,
//            tentacles, leaves)
//   flare    the peak of the hop - secondary motion may exaggerate here
const beat = (b) => ({ lift: 0, headDy: 0, airborne: false, eyes: 'open', flicker: 0, flare: false, ...b });

// Idle (6 fps): breathing, one blink per loop.
const IDLE_BEATS = [
  beat({ flicker: 0 }),
  beat({ flicker: 1 }),
  beat({ flicker: 2, headDy: 1 }),
  beat({ flicker: 0, headDy: 1 }),
  beat({ flicker: 1 }),
  beat({ flicker: 2, eyes: 'blink' })
];

// Work (8 fps): a busy little hop - crouch, spring, peak, fall, land, recover.
const WORK_BEATS = [
  beat({ flicker: 2, headDy: 1 }),
  beat({ flicker: 0, lift: 2, airborne: true, eyes: 'happy' }),
  beat({ flicker: 1, lift: 3, airborne: true, eyes: 'happy', flare: true }),
  beat({ flicker: 2, lift: 1, airborne: true, eyes: 'happy', flare: true }),
  beat({ flicker: 2, headDy: 1 }),
  beat({ flicker: 1 })
];

const animate = (draw) => ({ idle: IDLE_BEATS.map(draw), work: WORK_BEATS.map(draw) });

// Shared small rounded body with two stubby front paws. Legend must map
// B (base), b (shade) and n (belly) to palette names.
const BODY_ROWS = [
  '..BBBBBB..',
  '.BBnnnnBB.',
  'BBnnnnnnBB',
  'BBnnnnnnBB',
  'bBnnnnnnBb',
  'bBBnnnnBBb',
  'bBBBBBBBBb'
];
const body = (legend) => ({
  stand: part([...BODY_ROWS, '.BBB..BBB.', '.bbb..bbb.'], legend),
  tuck: part([...BODY_ROWS, '.bbb..bbb.'], legend) // paws pulled up one row
});

// Builds a part from a function instead of typed rows: paint(x, y) returns
// a legend character or '.' for each pixel of a w x h box. Handy for round
// or faceted bodies that are tedious to type out.
function shape(w, h, paint, legend) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) row += paint(x, y) || '.';
    rows.push(row);
  }
  return part(rows, legend);
}

// Rare glow: a dithered ring of light pixels around a box, painted straight
// onto the frame (no outline) and only where the frame is still empty, so
// it reads as light spilling into the air. `phase` shifts the dither so the
// glow shimmers from frame to frame.
function glow(frame, x0, y0, w, h, colour, radius, phase = 0) {
  for (let y = y0 - radius; y < y0 + h + radius; y++) {
    for (let x = x0 - radius; x < x0 + w + radius; x++) {
      const inside = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
      if (inside || (x + y + phase) % 2 !== 0) continue;
      if (x < 0 || y < 0 || x >= frame.size || y >= frame.size) continue;
      if (!frame.px[y * frame.size + x]) frame.set(x, y, colour);
    }
  }
}

module.exports = { EYES, SMILE, stampFace, IDLE_BEATS, WORK_BEATS, animate, body, shape, glow };
