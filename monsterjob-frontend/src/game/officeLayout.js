// Layout of the Main Office hub (BootScene), on the 480x320 canvas. Shared
// with art-src/build.js, which uses it to render the review mock-up, so
// the game and the mock-up cannot drift apart. All values are canvas
// pixels; art is drawn at 2x.

export const OFFICE_WALL_HEIGHT = 96; // three 32px tile rows

// Five building entrances along the wall, one per job category, standing
// on the floor line. Their art is 40x40 pixels inside a 48x48 frame.
export const ENTRANCE_BOTTOM = 100;
export const ENTRANCE_LABEL_Y = 103; // top of the "N working" label
export const ENTRANCES = [
  { category: 'Labor', key: 'entranceLabor', x: 48 },
  { category: 'Service', key: 'entranceService', x: 144 },
  { category: 'Creative', key: 'entranceCreative', x: 240 },
  { category: 'Craft', key: 'entranceCraft', x: 336 },
  { category: 'Combat', key: 'entranceCombat', x: 432 }
];

// Idle creatures: up to two rows of six, bottom row first. Any more are
// summed up as "+N more".
export const IDLE = { startX: 60, spacing: 70, bottomRowY: 240, rows: 2, perRow: 6 };
export const IDLE_MAX = IDLE.rows * IDLE.perRow;

// Bottom strip: potted plants in the corners, the trophy shelf (a glass
// cabinet from tier 15) in the middle.
export const PLANTS = [
  { x: 18, bottom: 318 },
  { x: 462, bottom: 318 }
];
export const SHELF = { x: 240, bottom: 318, starY: 307, starSpacing: 16 };

// Tier extras.
export const TIER_RUG = 5;
export const TIER_SCONCES = 10;
export const TIER_CABINET = 15;
export const TIER_GOLD = 20;

// The rug covers these tile columns and rows (32px tiles).
export const RUG = { col: 1, row: 4, cols: 13, rows: 5 };

// Wall lamps in the gaps between entrances.
export const SCONCES = [96, 192, 288, 384].map((x) => ({ x, bottom: 66 }));
