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
const { Bitmap } = require('./lib/bitmap');

const ROOT = path.join(__dirname, '..');
const SEED = path.join(ROOT, 'monsterjob-backend/seed/seedSpecies.js');
const PUBLIC = path.join(ROOT, 'monsterjob-frontend/public');
const MANIFEST = path.join(ROOT, 'monsterjob-frontend/src/game/creatureSpriteManifest.json');
const ROOM_MANIFEST = path.join(ROOT, 'monsterjob-frontend/src/game/roomArtManifest.json');
const FONT_ALIASES = path.join(ROOT, 'monsterjob-frontend/src/game/fontAliases.json');
const UI_FRAMES = path.join(ROOT, 'monsterjob-frontend/src/game/uiFrames.json');
const UI_ICONS = path.join(ROOT, 'monsterjob-frontend/src/game/uiIcons.json');
const STATIONS = path.join(ROOT, 'monsterjob-frontend/src/game/stations.js');
const OFFICE_LAYOUT = path.join(ROOT, 'monsterjob-frontend/src/game/officeLayout.js');
const EQUIPMENT_SEED = path.join(ROOT, 'monsterjob-backend/seed/seedEquipment.js');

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
  buildFont();
  buildFrames();
  buildIcons();
  buildLogo();
  buildReactIcons();
  buildEquipmentIcons();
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

// The pixel font (art-src/ui/font.js): every glyph gets a 1px dark outline
// baked in, is packed into one row of public/assets/ui/font.png, and is
// described in public/assets/ui/font.xml (the BMFont text-in-XML format
// Phaser loads). Glyph ink is white so the game can tint it any colour;
// the outline stays dark. Advance is ink width + 1, so neighbouring
// outlines overlap rather than eat into each other's ink.
function buildFont() {
  const { GLYPHS, ALIASES, HEIGHT } = require('./ui/font');
  const cellH = HEIGHT + 2;
  const chars = Object.keys(GLYPHS);
  const problems = [];
  chars.forEach((ch) => {
    const rows = GLYPHS[ch];
    if (rows.length !== HEIGHT) problems.push(`"${ch}" has ${rows.length} rows, expected ${HEIGHT}`);
    if (rows.some((r) => r.length !== rows[0].length)) problems.push(`"${ch}" has rows of different widths`);
  });
  if (problems.length) throw new Error(`Font failed validation:\n  - ${problems.join('\n  - ')}`);

  const width = chars.reduce((sum, ch) => sum + GLYPHS[ch][0].length + 3, 0);
  const canvas = new Canvas(width, cellH);
  canvas.rgba.fill(0);
  const put = (x, y, rgba) => canvas.rgba.set(rgba, (y * width + x) * 4);
  const WHITE = [255, 255, 255, 255];
  const DARK = [26, 20, 16, 255];
  let x0 = 0;
  const entries = [];
  chars.forEach((ch) => {
    const rows = GLYPHS[ch];
    const w = rows[0].length;
    const ink = (x, y) => y >= 0 && y < HEIGHT && x >= 0 && x < w && rows[y][x] === '#';
    for (let y = -1; y <= HEIGHT; y++) {
      for (let x = -1; x <= w; x++) {
        if (ink(x, y)) put(x0 + 1 + x, y + 1, WHITE);
        else if (ink(x + 1, y) || ink(x - 1, y) || ink(x, y + 1) || ink(x, y - 1)) put(x0 + 1 + x, y + 1, DARK);
      }
    }
    entries.push(`<char id="${ch.codePointAt(0)}" x="${x0}" y="0" width="${w + 2}" height="${cellH}" xoffset="-1" yoffset="0" xadvance="${w + 1}" page="0" chnl="15"/>`);
    x0 += w + 3;
  });
  const outDir = path.join(PUBLIC, 'assets/ui');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'font.png'), encodePNG(canvas.w, canvas.h, canvas.rgba));
  const xml = [
    '<?xml version="1.0"?>',
    '<font>',
    `  <info face="MonsterJob" size="${cellH}" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="0" aa="1" padding="0,0,0,0" spacing="1,1"/>`,
    `  <common lineHeight="${cellH + 1}" base="${cellH}" scaleW="${width}" scaleH="${cellH}" pages="1" packed="0"/>`,
    '  <pages><page id="0" file="font.png"/></pages>',
    `  <chars count="${entries.length}">`,
    ...entries.map((e) => `    ${e}`),
    '  </chars>',
    '</font>',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'font.xml'), xml);
  fs.writeFileSync(FONT_ALIASES, JSON.stringify({ glyphs: chars.join(''), aliases: ALIASES }) + '\n');

  // contact sheet: every glyph, then a few real labels, at 4x
  const sample = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789 .,:;!?\'-+=/()[]<>&%$·…', 'INFERNODRAKE  QUARRY & MINE CART', 'LABOR · 12   +3   $11 6M   [X]'];
  const adv = (ch) => (GLYPHS[ch] ? GLYPHS[ch][0].length + 1 : 3);
  const sw = Math.max(...sample.map((line) => [...line].reduce((a, ch) => a + adv(ch), 2)));
  const sheet = new Canvas(sw * 4, sample.length * (cellH + 2) * 4, '#74593e');
  sample.forEach((line, row) => {
    let cx = 1;
    [...line].forEach((ch) => {
      const rows = GLYPHS[ch];
      if (!rows) return;
      const w = rows[0].length;
      const px = [];
      for (let y = -1; y <= HEIGHT; y++) {
        for (let x = -1; x <= w; x++) {
          const ink = (xx, yy) => yy >= 0 && yy < HEIGHT && xx >= 0 && xx < w && rows[yy][xx] === '#';
          px.push(ink(x, y) ? 'w' : ink(x + 1, y) || ink(x - 1, y) || ink(x, y + 1) || ink(x, y - 1) ? 'k' : null);
        }
      }
      sheet.paint(px, w + 2, cellH, { w: '#f4ecd8', k: '#1a1410' }, (cx - 1) * 4, row * (cellH + 2) * 4 + 4, 4);
      cx += adv(ch);
    });
  });
  fs.writeFileSync(path.join(__dirname, 'contact', 'font-4x.png'), encodePNG(sheet.w, sheet.h, sheet.rgba));
  console.log(`Font: ${entries.length} glyphs -> ${path.relative(ROOT, outDir)}`);
}

// UI frames (art-src/ui/frames.js): one row of 16x16 nine-slice tiles in
// public/assets/ui/frames.png, their order and corner sizes in
// src/game/uiFrames.json, and a contact sheet showing each one stretched
// to a typical size the way the game will draw it.
function buildFrames() {
  const { frames } = require('./ui/frames');
  const keys = Object.keys(frames);
  keys.forEach((k) => {
    const b = frames[k].bitmap;
    if (b.w !== 16 || b.h !== 16 || b.clipped) throw new Error(`UI frame "${k}" must be 16x16 and inside its bounds`);
  });
  const sheet = new Canvas(keys.length * 16, 16);
  sheet.rgba.fill(0);
  keys.forEach((k, i) => sheet.paint(frames[k].bitmap.px, 16, 16, ENV, i * 16, 0));
  const outDir = path.join(PUBLIC, 'assets/ui');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'frames.png'), encodePNG(sheet.w, sheet.h, sheet.rgba));
  fs.writeFileSync(UI_FRAMES, JSON.stringify({ size: 16, frames: Object.fromEntries(keys.map((k, i) => [k, { index: i, corner: frames[k].corner }])) }) + '\n');

  // stretched previews at 2x (game size), then 2x again for the sheet
  const stretch = (k, w, h) => {
    const { bitmap, corner } = frames[k];
    const out = new Bitmap(w, h);
    const src = (x, size, c) => (x < c ? x : x >= size - c ? 16 - (size - x) : c + ((x - c) % (16 - 2 * c)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = bitmap.get(src(x, w, corner), src(y, h, corner));
      if (c) out.set(x, y, c);
    }
    return out;
  };
  const samples = [['panel', 116, 29], ['plate', 60, 10], ['plateGold', 30, 10], ['button', 30, 11], ['buttonHover', 30, 11]];
  const preview = new Canvas(130 * 4, samples.reduce((a, [, , h]) => a + h + 4, 4) * 4, '#74593e');
  let py = 4;
  samples.forEach(([k, w, h]) => {
    const b = stretch(k, w, h);
    preview.paint(b.px, w, h, ENV, 16, py * 4, 4);
    py += h + 4;
  });
  fs.writeFileSync(path.join(__dirname, 'contact', 'ui-frames-4x.png'), encodePNG(preview.w, preview.h, preview.rgba));
  console.log(`UI frames: ${keys.length} -> ${path.relative(ROOT, outDir)}`);
}

// UI icons (art-src/ui/icons.js): one row of 8x8 cells in
// public/assets/ui/icons.png, their order in src/game/uiIcons.json, and a
// 6x contact sheet.
function buildIcons() {
  const { icons } = require('./ui/icons');
  const keys = Object.keys(icons);
  keys.forEach((k) => {
    const b = icons[k];
    if (b.w > 8 || b.h > 8 || b.clipped) throw new Error(`UI icon "${k}" must fit an 8x8 cell`);
  });
  const sheet = new Canvas(keys.length * 8, 8);
  sheet.rgba.fill(0);
  // centre each icon in its cell
  keys.forEach((k, i) => sheet.paint(icons[k].px, icons[k].w, icons[k].h, ENV, i * 8 + Math.floor((8 - icons[k].w) / 2), Math.floor((8 - icons[k].h) / 2)));
  const outDir = path.join(PUBLIC, 'assets/ui');
  fs.writeFileSync(path.join(outDir, 'icons.png'), encodePNG(sheet.w, sheet.h, sheet.rgba));
  fs.writeFileSync(UI_ICONS, JSON.stringify({ size: 8, icons: Object.fromEntries(keys.map((k, i) => [k, i])) }) + '\n');
  const big = new Canvas(keys.length * 60 + 8, 60, '#74593e');
  keys.forEach((k, i) => big.paint(icons[k].px, icons[k].w, icons[k].h, ENV, 8 + i * 60 + (8 - icons[k].w) * 3, 6 + (8 - icons[k].h) * 3, 6));
  fs.writeFileSync(path.join(__dirname, 'contact', 'ui-icons-6x.png'), encodePNG(big.w, big.h, big.rgba));
  console.log(`UI icons: ${keys.length} -> ${path.relative(ROOT, outDir)}`);
}

// The title logo: "MONSTER" in a gold gradient and "JOB" in cream, built
// from the pixel font's own glyphs at double size (so letters are 8x10 art
// pixels), with an outline and a one-pixel drop shadow. Written to
// public/assets/ui/logo.png and shown at 2x on the title screen.
function buildLogo() {
  const { GLYPHS, HEIGHT } = require('./ui/font');
  const WORDS = [['MONSTER', ['emberLight', 'gold', 'gold', 'ember']], ['JOB', ['cream', 'cream', 'tile', 'tile']]];
  const K = 2; // art pixels per font pixel
  const GAP = 2;
  const letters = [];
  let x = 2;
  WORDS.forEach(([word, ramp], w) => {
    if (w > 0) x += 2; // a little extra space between the words
    [...word].forEach((ch) => {
      letters.push({ rows: GLYPHS[ch], x, ramp });
      x += GLYPHS[ch][0].length * K + GAP;
    });
  });
  const W = x - GAP + 3;
  const H = HEIGHT * K + 4;
  const ink = new Bitmap(W, H);
  letters.forEach(({ rows, x: lx, ramp }) => {
    rows.forEach((row, y) => {
      [...row].forEach((c, cx) => {
        if (c !== '#') return;
        for (let dy = 0; dy < K; dy++) for (let dx = 0; dx < K; dx++) {
          const py = y * K + dy;
          ink.set(lx + cx * K + dx, 1 + py, ramp[Math.min(Math.floor((py / (HEIGHT * K)) * ramp.length), ramp.length - 1)]);
        }
      });
    });
  });
  // shadow: the outlined letters, shifted one pixel down and right, in coal
  const outlined = new Bitmap(W, H).blit(ink, 0, 0).outline();
  const logo = new Bitmap(W, H);
  outlined.px.forEach((c, i) => {
    if (!c) return;
    const sx = (i % W) + 1;
    const sy = Math.floor(i / W) + 1;
    if (sx < W && sy < H) logo.set(sx, sy, 'coal');
  });
  logo.blit(outlined, 0, 0);
  if (logo.clipped) throw new Error('Logo draws outside its bounds');

  const c = new Canvas(W, H);
  c.rgba.fill(0);
  c.paint(logo.px, W, H, ENV, 0, 0);
  fs.writeFileSync(path.join(PUBLIC, 'assets/ui', 'logo.png'), encodePNG(W, H, c.rgba));
  const big = new Canvas(W * 4 + 16, H * 4 + 16, '#4a3424');
  big.paint(logo.px, W, H, ENV, 8, 8, 4);
  fs.writeFileSync(path.join(__dirname, 'contact', 'logo-4x.png'), encodePNG(big.w, big.h, big.rgba));
  console.log(`Logo: ${W}x${H}`);
}

// Icons for the React panels (art-src/ui/reactIcons.js): one PNG each in
// public/assets/icons/ui/<name>.png, plus a 6x contact sheet.
function buildReactIcons() {
  const { icons } = require('./ui/reactIcons');
  const outDir = path.join(PUBLIC, 'assets/icons/ui');
  fs.mkdirSync(outDir, { recursive: true });
  const keys = Object.keys(icons);
  keys.forEach((k) => {
    const b = icons[k];
    if (b.w !== 8 || b.h !== 8 || b.clipped) throw new Error(`React icon "${k}" must be 8x8`);
    const c = new Canvas(8, 8);
    c.rgba.fill(0);
    c.paint(b.px, 8, 8, ENV, 0, 0);
    fs.writeFileSync(path.join(outDir, `${k}.png`), encodePNG(8, 8, c.rgba));
  });
  const big = new Canvas(keys.length * 56 + 8, 56, '#3d2f22');
  keys.forEach((k, i) => big.paint(icons[k].px, 8, 8, ENV, 8 + i * 56, 4, 6));
  fs.writeFileSync(path.join(__dirname, 'contact', 'react-icons-6x.png'), encodePNG(big.w, big.h, big.rgba));
  console.log(`React icons: ${keys.length} -> ${path.relative(ROOT, outDir)}`);
}

// Equipment icons (art-src/equipment/items.js): one 16x16 PNG per item in
// seedEquipment.js, written to the path in that item's \`icon\` field
// (/assets/icons/equipment/<slug>.png). Fails if an item has no drawing, a
// drawing has no item, or a seeded icon path doesn't match. Contact sheet:
// one row per slot, Common to Legendary.
function buildEquipmentIcons() {
  const items = require('./equipment/items');
  const text = fs.readFileSync(EQUIPMENT_SEED, 'utf8');
  const seeded = [...text.matchAll(/name:\s*"([^"]+)",\s*type:\s*"([^"]+)"[\s\S]*?icon:\s*"([^"]+)"/g)].map((m) => ({ name: m[1], type: m[2], icon: m[3] }));
  const names = [...text.matchAll(/^\s*name:\s*"([^"]+)"/gm)].map((m) => m[1]);
  const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const problems = [];
  names.forEach((n) => {
    if (!items[n]) problems.push(`no icon drawn for "${n}"`);
    const entry = seeded.find((e) => e.name === n);
    if (!entry) problems.push(`"${n}" has no icon field in seedEquipment.js`);
    else if (entry.icon !== `/assets/icons/equipment/${slug(n)}.png`) problems.push(`"${n}" icon should be /assets/icons/equipment/${slug(n)}.png`);
  });
  Object.keys(items).forEach((n) => !names.includes(n) && problems.push(`icon drawn for unknown item "${n}"`));
  Object.entries(items).forEach(([n, b]) => {
    if (b.w !== 16 || b.h !== 16 || b.clipped) problems.push(`"${n}" must be 16x16 and inside its bounds`);
    if (b.colours().size > PROP_COLOUR_LIMIT) problems.push(`"${n}" uses ${b.colours().size} colours, limit ${PROP_COLOUR_LIMIT}`);
  });
  if (problems.length) throw new Error(`Equipment icons failed validation:\n  - ${problems.join('\n  - ')}`);

  const outDir = path.join(PUBLIC, 'assets/icons/equipment');
  fs.mkdirSync(outDir, { recursive: true });
  names.forEach((n) => {
    const c = new Canvas(16, 16);
    c.rgba.fill(0);
    c.paint(items[n].px, 16, 16, ENV, 0, 0);
    fs.writeFileSync(path.join(outDir, `${slug(n)}.png`), encodePNG(16, 16, c.rgba));
  });
  const types = ['Head', 'Body', 'Accessory'];
  const sheet = new Canvas(5 * 72 + 8, 3 * 72 + 8, '#3d2f22');
  types.forEach((t, row) => {
    seeded.filter((e) => e.type === t).forEach((e, col) => sheet.paint(items[e.name].px, 16, 16, ENV, 8 + col * 72, 8 + row * 72, 4));
  });
  fs.writeFileSync(path.join(__dirname, 'contact', 'equipment-4x.png'), encodePNG(sheet.w, sheet.h, sheet.rgba));
  console.log(`Equipment icons: ${names.length} -> ${path.relative(ROOT, outDir)}`);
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
