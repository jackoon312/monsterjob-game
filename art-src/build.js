// Generates every MonsterJob sprite sheet from code.
//
//   node art-src/build.js
//
// For each module in art-src/creatures/ this writes:
//   - the sprite sheet to monsterjob-frontend/public<spriteAssetPath>, where
//     spriteAssetPath is read from monsterjob-backend/seed/seedSpecies.js so
//     the file can never drift from what the database points at
//   - a 4x contact sheet to art-src/contact/<name>-4x.png for review: idle
//     row, work row, then the idle row again as a flat one-colour silhouette
// and then:
//   - art-src/contact/lineup-4x.png: every creature side by side, in colour
//     and as a silhouette, to check they cannot be mistaken for each other
//   - art-src/preview-data.js (sheets as data URIs, used by preview.html)
//   - monsterjob-frontend/src/game/creatureSpriteManifest.json (what the
//     game is allowed to load)
// For each module in art-src/rooms/ it also writes:
//   - the room's tileset and prop sheet to monsterjob-frontend/public/assets/rooms/<slug>/
//   - monsterjob-frontend/src/game/roomArtManifest.json (what the game loads,
//     including the tile grid, so the game and the mock-up match exactly)
//   - art-src/contact/room-<slug>.png: the whole room at in-game size, with
//     stand-in creatures at the stations, laid out by the game's own
//     src/game/stations.js
//   - art-src/contact/room-<slug>-props-4x.png: every prop at 4x
// Output is deterministic: re-running without changes rewrites identical bytes.
const fs = require('node:fs');
const path = require('node:path');
const { encodePNG } = require('./lib/png');
const { compose, FRAME, BASELINE } = require('./lib/sprite');
const { MASTER } = require('./lib/palette');
const { ENV } = require('./lib/envPalette');
const { Canvas } = require('./lib/raster');

const ROOT = path.join(__dirname, '..');
const SEED = path.join(ROOT, 'monsterjob-backend/seed/seedSpecies.js');
const PUBLIC = path.join(ROOT, 'monsterjob-frontend/public');
const MANIFEST = path.join(ROOT, 'monsterjob-frontend/src/game/creatureSpriteManifest.json');
const ROOM_MANIFEST = path.join(ROOT, 'monsterjob-frontend/src/game/roomArtManifest.json');
const STATIONS = path.join(ROOT, 'monsterjob-frontend/src/game/stations.js');
const OFFICE_LAYOUT = path.join(ROOT, 'monsterjob-frontend/src/game/officeLayout.js');

// Room art constants (ART_PLAN.md, Phase 2): everything is drawn at 2x.
const TILE = 16;
const PROP_W = 48;
const PROP_SIZES = [32, 48]; // allowed prop heights
const PROP_COLOUR_LIMIT = 8;
const SCALE = 2;
const GRID_COLS = 40; // enough for a 1280px room (four columns of cells)
const GRID_ROWS = 10; // 320px

const COLUMNS = 6;
const ANIMATIONS = [
  { name: 'idle', row: 0, fps: 6 },
  { name: 'work', row: 1, fps: 8 }
];
const COLOUR_LIMIT = { Common: 10, Uncommon: 10, Rare: 12, Epic: 12, Legendary: 12 };

// name -> { spriteAssetPath, rarity }, read straight from the seed file's text
// (requiring it would try to connect to MongoDB).
function readSeedSpecies() {
  const text = fs.readFileSync(SEED, 'utf8');
  const species = {};
  const entry = /name:\s*"([^"]+)"[\s\S]*?rarity:\s*"([^"]+)"[\s\S]*?spriteAssetPath:\s*"([^"]+)"/g;
  let m;
  while ((m = entry.exec(text))) species[m[1]] = { rarity: m[2], spriteAssetPath: m[3] };
  return species;
}

function validate(creature, seed) {
  const problems = [];
  const all = [];
  for (const anim of ANIMATIONS) {
    const frames = creature.frames[anim.name];
    if (!frames || frames.length !== COLUMNS) {
      problems.push(`${anim.name}: expected ${COLUMNS} frames, got ${frames ? frames.length : 0}`);
      continue;
    }
    frames.forEach((frame, i) => {
      if (frame.size !== FRAME) problems.push(`${anim.name}[${i}]: frame is not ${FRAME}px`);
      if (frame.clipped) problems.push(`${anim.name}[${i}]: pixels fall outside the frame`);
      if (frame.lowestRow() > BASELINE) problems.push(`${anim.name}[${i}]: drawn below the baseline (row ${BASELINE})`);
      all.push(frame);
    });
  }
  if (creature.frames.idle && creature.frames.idle[0].lowestRow() !== BASELINE) {
    problems.push(`idle[0]: feet must rest on the baseline (row ${BASELINE})`);
  }
  const colours = new Set();
  all.forEach((frame) => frame.colours().forEach((c) => colours.add(c)));
  const limit = COLOUR_LIMIT[seed.rarity];
  if (colours.size > limit) problems.push(`uses ${colours.size} colours, limit for ${seed.rarity} is ${limit}`);
  return { problems, all, colourCount: colours.size, limit };
}

function main() {
  const seedSpecies = readSeedSpecies();
  const previewData = {};
  const sheets = [];
  const lineup = [];
  const files = fs.readdirSync(path.join(__dirname, 'creatures')).filter((f) => f.endsWith('.js')).sort();

  for (const file of files) {
    const creature = require(path.join(__dirname, 'creatures', file));
    const seed = seedSpecies[creature.species];
    if (!seed) throw new Error(`${file}: species "${creature.species}" is not in seedSpecies.js`);

    const { problems, all, colourCount, limit } = validate(creature, seed);
    if (problems.length) throw new Error(`${creature.species} failed validation:\n  - ${problems.join('\n  - ')}`);

    const sheet = compose(all, COLUMNS);
    const sheetPng = encodePNG(sheet.width, sheet.height, sheet.rgba);
    const outPath = path.join(PUBLIC, seed.spriteAssetPath);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, sheetPng);

    const silhouettes = creature.frames.idle.map((frame) => frame.silhouette());
    const contact = compose([...all, ...silhouettes], COLUMNS, { scale: 4, background: '#2b2118', gap: 8 });
    lineup.push(creature.frames.idle[0]);
    const slug = path.basename(seed.spriteAssetPath, '.png');
    fs.writeFileSync(path.join(__dirname, 'contact', `${slug}-4x.png`), encodePNG(contact.width, contact.height, contact.rgba));

    previewData[creature.species] = `data:image/png;base64,${sheetPng.toString('base64')}`;
    sheets.push(seed.spriteAssetPath);
    console.log(`${creature.species}: ${sheet.width}x${sheet.height}, ${colourCount}/${limit} colours -> ${path.relative(ROOT, outPath)}`);
  }

  const lineupSheet = compose([...lineup, ...lineup.map((frame) => frame.silhouette())], lineup.length, {
    scale: 4,
    background: '#2b2118',
    gap: 8
  });
  fs.writeFileSync(
    path.join(__dirname, 'contact', 'lineup-4x.png'),
    encodePNG(lineupSheet.width, lineupSheet.height, lineupSheet.rgba)
  );

  const spec = { frameWidth: FRAME, frameHeight: FRAME, columns: COLUMNS, animations: ANIMATIONS };
  fs.writeFileSync(
    path.join(__dirname, 'preview-data.js'),
    `// Generated by art-src/build.js - do not edit.\nwindow.MONSTERJOB_ART = ${JSON.stringify({ ...spec, sheets: previewData }, null, 2)};\n`
  );
  fs.writeFileSync(MANIFEST, JSON.stringify({ ...spec, sheets }, null, 2) + '\n');

  const rooms = buildRooms(lineup, previewData);
  fs.writeFileSync(
    path.join(__dirname, 'preview-data.js'),
    `// Generated by art-src/build.js - do not edit.\nwindow.MONSTERJOB_ART = ${JSON.stringify({ ...spec, sheets: previewData, rooms }, null, 2)};\n`
  );
}

// Writes each room's tileset, prop sheet and review images, and the room
// manifest. Returns { Room: mockupDataURI } for preview.html.
function buildRooms(standIns) {
  const { layoutRoom, STATIONS: STATION_DEFS, PROP_HEIGHT } = require(STATIONS);
  const manifest = { tileSize: TILE, propSize: PROP_W, scale: SCALE, rooms: {} };
  const previews = {};
  const files = fs.readdirSync(path.join(__dirname, 'rooms')).filter((f) => f.endsWith('.js')).sort();

  for (const file of files) {
    const room = require(path.join(__dirname, 'rooms', file));
    const stationKeys = (STATION_DEFS[room.room] || []).map((s) => s.key);
    const problems = [];
    room.tiles.forEach((t, i) => {
      if (t.w !== TILE || t.h !== TILE) problems.push(`tile ${i} is ${t.w}x${t.h}, expected ${TILE}x${TILE}`);
      if (t.clipped) problems.push(`tile ${i} draws outside its bounds`);
    });
    // The Main Office hub (room.hub) has no stations; its props are placed
    // by officeLayout.js instead.
    if (!room.hub) for (const key of stationKeys) if (!room.props[key]) problems.push(`no prop for station "${key}"`);
    for (const [key, p] of Object.entries(room.props)) {
      if (!room.hub && !stationKeys.includes(key) && !key.startsWith('decor')) problems.push(`prop "${key}" is neither a ${room.room} station nor decor<Name>`);
      if (p.w !== PROP_W || !PROP_SIZES.includes(p.h)) problems.push(`prop "${key}" is ${p.w}x${p.h}, expected 48x32 or 48x48`);
      if (p.clipped) problems.push(`prop "${key}" draws outside its bounds`);
      if (p.colours().size > PROP_COLOUR_LIMIT) problems.push(`prop "${key}" uses ${p.colours().size} colours, limit ${PROP_COLOUR_LIMIT}`);
    }
    if (problems.length) throw new Error(`${room.room} room failed validation:\n  - ${problems.join('\n  - ')}`);

    const outDir = path.join(PUBLIC, 'assets/rooms', room.slug);
    fs.mkdirSync(outDir, { recursive: true });

    // tileset: one row of 16x16 tiles
    const tiles = new Canvas(room.tiles.length * TILE, TILE);
    tiles.rgba.fill(0);
    room.tiles.forEach((t, i) => tiles.paint(t.px, TILE, TILE, ENV, i * TILE, 0));
    fs.writeFileSync(path.join(outDir, 'tiles.png'), encodePNG(tiles.w, tiles.h, tiles.rgba));

    // props: one row of 48x48 frames, each prop resting on the frame's bottom
    const keys = Object.keys(room.props);
    const props = new Canvas(keys.length * PROP_W, PROP_W);
    props.rgba.fill(0);
    keys.forEach((k, i) => {
      const p = room.props[k];
      props.paint(p.px, p.w, p.h, ENV, i * PROP_W, PROP_W - p.h);
    });
    fs.writeFileSync(path.join(outDir, 'props.png'), encodePNG(props.w, props.h, props.rgba));

    const grid = room.grid(GRID_COLS, GRID_ROWS);
    manifest.rooms[room.room] = {
      tiles: `/assets/rooms/${room.slug}/tiles.png`,
      props: `/assets/rooms/${room.slug}/props.png`,
      propFrames: Object.fromEntries(keys.map((k, i) => [k, i])),
      tileNames: room.tileNames || {},
      grid
    };

    if (room.hub) {
      const mockPng = renderHubMockup(room, grid, standIns);
      fs.writeFileSync(path.join(__dirname, 'contact', `room-${room.slug}.png`), mockPng);
      previews[room.room] = `data:image/png;base64,${mockPng.toString('base64')}`;
      writePropSheet(room, keys);
      console.log(`${room.room} hub: ${room.tiles.length} tiles, ${keys.length} props -> ${path.relative(ROOT, outDir)}`);
      continue;
    }

    // review mock-up: the room at in-game size with stand-in creatures, two
    // at most stations and three at the first, so a full station is visible
    const workers = [];
    stationKeys.forEach((key, i) => {
      const jobName = STATION_DEFS[room.room][i].jobs[0];
      for (let n = 0; n < (i === 0 ? 3 : i % 3 === 2 ? 1 : 2); n++) workers.push({ currentJobName: jobName, standIn: standIns[(i * 2 + n) % standIns.length] });
    });
    const layout = layoutRoom(room.room, workers);
    const mock = new Canvas(layout.width, GRID_ROWS * TILE * SCALE, '#2b2118');
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < layout.width / (TILE * SCALE); col++) {
        const v = grid[row][col];
        const t = room.tiles[v & 0xff];
        mock.paint(t.px, TILE, TILE, ENV, col * TILE * SCALE, row * TILE * SCALE, SCALE, { flipX: !!(v & 256), flipY: !!(v & 512) });
      }
    }
    const decor = keys.filter((k) => k.startsWith('decor'));
    const placed = [
      ...layout.cells.filter((cell) => cell.prop).map((cell) => [cell, cell.station.key]),
      ...decor.map((k, i) => [layout.freeCells[i], k]).filter(([cell]) => cell)
    ];
    placed.forEach(([cell, key]) => {
      const p = room.props[key];
      const bottom = cell.prop.y + PROP_HEIGHT / 2;
      mock.shadow(cell.prop.x, bottom - 2, 46, 7, '#1a1410', 0.3);
      mock.paint(p.px, p.w, p.h, ENV, cell.prop.x - (p.w * SCALE) / 2, bottom - p.h * SCALE, SCALE);
    });
    layout.cells.forEach((cell) =>
      cell.workers.forEach(({ creature, x, y }) => {
        mock.shadow(x, y + 25, 23, 5, '#1a1410', 0.45);
        mock.paint(creature.standIn.px, FRAME, FRAME, MASTER, x - FRAME, y - FRAME, SCALE);
      })
    );
    const mockPng = encodePNG(mock.w, mock.h, mock.rgba);
    fs.writeFileSync(path.join(__dirname, 'contact', `room-${room.slug}.png`), mockPng);
    previews[room.room] = `data:image/png;base64,${mockPng.toString('base64')}`;

    writePropSheet(room, keys);

    const used = new Set();
    room.tiles.forEach((t) => t.colours().forEach((c) => used.add(c)));
    Object.values(room.props).forEach((p) => p.colours().forEach((c) => used.add(c)));
    console.log(`${room.room} room: ${room.tiles.length} tiles, ${keys.length} props, ${used.size}/${Object.keys(ENV).length} palette colours -> ${path.relative(ROOT, outDir)}`);
  }

  fs.writeFileSync(ROOM_MANIFEST, JSON.stringify(manifest) + '\n');
  return previews;
}

// art-src/contact/room-<slug>-props-4x.png: every prop of a room at 4x.
function writePropSheet(room, keys) {
  const big = new Canvas(keys.length * (PROP_W * 4 + 8) + 8, PROP_W * 4 + 16, '#74593e');
  keys.forEach((k, i) => {
    const p = room.props[k];
    big.paint(p.px, p.w, p.h, ENV, 8 + i * (PROP_W * 4 + 8), 8 + (PROP_W - p.h) * 4, 4);
  });
  fs.writeFileSync(path.join(__dirname, 'contact', `room-${room.slug}-props-4x.png`), encodePNG(big.w, big.h, big.rgba));
}

// Two Main Office mock-ups stacked: tier 1 (top) and tier 20 (bottom, all
// extras), with twelve stand-in idle creatures, laid out by officeLayout.js.
function renderHubMockup(room, grid, standIns) {
  const L = require(OFFICE_LAYOUT);
  const W = 480;
  const H = GRID_ROWS * TILE * SCALE;
  const mock = new Canvas(W, H * 2 + 8, '#2b2118');
  const prop = (key, x, bottom, oy) => {
    const p = room.props[key];
    mock.paint(p.px, p.w, p.h, ENV, x - (p.w * SCALE) / 2, oy + bottom - p.h * SCALE, SCALE);
  };
  [1, 20].forEach((tier, n) => {
    const oy = n * (H + 8);
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < W / (TILE * SCALE); col++) {
        const v = grid[row][col];
        const t = room.tiles[v & 0xff];
        mock.paint(t.px, TILE, TILE, ENV, col * TILE * SCALE, oy + row * TILE * SCALE, SCALE, { flipX: !!(v & 256) });
      }
    }
    if (tier >= L.TIER_RUG) {
      const first = room.tileNames.rug;
      for (let r = 0; r < L.RUG.rows; r++) {
        for (let c = 0; c < L.RUG.cols; c++) {
          const sr = r === 0 ? 0 : r === L.RUG.rows - 1 ? 2 : 1;
          const sc = c === 0 ? 0 : c === L.RUG.cols - 1 ? 2 : 1;
          const t = room.tiles[first + sr * 3 + sc];
          mock.paint(t.px, TILE, TILE, ENV, (L.RUG.col + c) * TILE * SCALE, oy + (L.RUG.row + r) * TILE * SCALE, SCALE);
        }
      }
    }
    if (tier >= L.TIER_SCONCES) L.SCONCES.forEach((s) => prop('sconce', s.x, s.bottom, oy));
    L.ENTRANCES.forEach((e) => prop(e.key, e.x, L.ENTRANCE_BOTTOM, oy));
    L.PLANTS.forEach((p) => prop('plant', p.x, p.bottom, oy));
    prop(tier >= L.TIER_CABINET ? 'cabinet' : 'shelf', L.SHELF.x, L.SHELF.bottom, oy);
    for (let i = 0; i < L.IDLE_MAX; i++) {
      const x = L.IDLE.startX + (i % L.IDLE.perRow) * L.IDLE.spacing;
      const y = L.IDLE.bottomRowY - Math.floor(i / L.IDLE.perRow) * 92;
      mock.shadow(x, oy + y + 25, 23, 5, '#1a1410', 0.45);
      mock.paint(standIns[i % standIns.length].px, FRAME, FRAME, MASTER, x - FRAME, oy + y - FRAME, SCALE);
    }
  });
  return encodePNG(mock.w, mock.h, mock.rgba);
}

main();
