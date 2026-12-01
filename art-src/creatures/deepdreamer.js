// Deepdreamer - Epic Water. A drowsy manatee calf floating in a purple
// nightcap, half asleep, with dream bubbles drifting up from it that hold
// tiny glowing pictures (a star, a fish). The nightcap and the dream
// bubbles are its signature.
const { part, Frame } = require('../lib/sprite');
const { stampFace, animate, shape } = require('../lib/rig');

const LEGEND = { D: 'waterDark', W: 'water', L: 'waterLight', c: 'cream', K: 'crystalDark', C: 'crystal', l: 'crystalLight', w: 'white', G: 'spark', p: 'blush' };
const P = (rows) => part(rows, LEGEND);

const inBody = (x, y) => ((x - 11) / 11) ** 2 + ((y - 8) / 8) ** 2 <= 1;
const BODY = shape(23, 16, (x, y) => {
  if (!inBody(x, y)) return '.';
  if (((x - 11) / 7) ** 2 + ((y - 11) / 4.5) ** 2 <= 1) return [[7, 10], [9, 11], [13, 11], [15, 10]].some(([wx, wy]) => wx === x && wy === y) ? 'D' : 'c'; // big round whiskered muzzle
  if (!inBody(x + 2, y + 1) || y >= 13) return 'D';
  if (!inBody(x - 1, y - 2)) return 'L';
  return 'W';
}, LEGEND);

const FLIPPER_L = P(['.WW', 'WWD', 'DD.']);
const FLIPPER_R = P(['WW.', 'DWW', '.DD']);
const TAIL = P(['.WWWW.', 'WWWWWW', 'DWWWWD', '.DDDD.']);

// a nightcap set at a tilt: the cone leans right and its tip droops down
// beside the head, ending in a white pompom
const CAP = P([
  '.....CCK...',
  '...CCCCKK..',
  '.CClCCCCKK.',
  'CClCCCCCCKK',
  'lllllllllCK',
  '.........KK',
  '..........K'
]);
const POMPOM = P(['.ww.', 'wwww', '.ww.']);

// dream bubbles rising: small, medium, then a big one with a picture
const BUBBLE = shape(9, 7, (x, y) => {
  const d = ((x - 4) / 4.5) ** 2 + ((y - 3) / 3.5) ** 2;
  if (d > 1) return '.';
  return d > 0.6 ? 'l' : '.';
}, LEGEND);
const PICTURES = [
  [[4, 2, 'G'], [3, 3, 'G'], [4, 3, 'w'], [5, 3, 'G'], [4, 4, 'G']], // a star
  [[3, 3, 'G'], [4, 3, 'G'], [5, 3, 'G'], [6, 2, 'G'], [6, 4, 'G'], [4, 2, 'w']] // a fish
];

function draw(beat) {
  const f = new Frame();
  const top = 11 + beat.headDy - beat.lift;
  // shadow on the ground, then the floating body
  const sw = beat.lift ? 5 : 7;
  for (let x = 16 - sw; x <= 15 + sw; x++) for (let y = 28; y <= 29; y++) if ((x + y) % 2 === 0) f.set(x, y, 'waterDark');
  f.stamp(TAIL, 13, top + 12);
  f.stamp(FLIPPER_L, 3, top + 9);
  f.stamp(FLIPPER_R, 26, top + 9);
  f.stamp(BODY, 5, top);
  f.stamp(CAP, 13, top - 4);
  f.stamp(POMPOM, 23, top + 2 + (beat.flicker === 1 ? 1 : 0));
  // half asleep: eyes mostly closed, opening now and then
  const eyes = beat.eyes === 'open' && beat.flicker !== 0 ? 'blink' : beat.eyes;
  stampFace(f, { eyes, left: [10, top + 4], right: [19, top + 4], mouth: [14, top + 10] });
  f.set(8, top + 9, 'blush').set(9, top + 9, 'blush').set(22, top + 9, 'blush').set(23, top + 9, 'blush');
  // dream bubbles drifting up to the right; the picture changes
  const drift = beat.flicker;
  f.set(24, top - 2 - drift, 'crystalLight');
  f.stamp(P(['.l.', 'l.l', '.l.']), 25, top - 6 - drift, { outline: false });
  const by = Math.max(0, top - 14 - drift);
  f.stamp(BUBBLE, 21, by, { outline: false });
  PICTURES[beat.flare || beat.flicker === 2 ? 1 : 0].forEach(([x, y, c]) => f.set(21 + x, by + y, LEGEND[c]));
  return f;
}

module.exports = { species: 'Deepdreamer', frames: animate(draw) };
