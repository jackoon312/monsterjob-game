import manifest from './roomArtManifest.json';

// Loads and draws the code-drawn room art produced by art-src/build.js:
// one tileset and one prop sheet per room, listed in roomArtManifest.json
// together with the tile grid. A room that is not in the manifest - or
// whose images failed to load - keeps the procedural placeholder look
// (OfficeRoomScene checks hasRoomArt() first).
//
// Art is drawn at 16x16 tiles and 48x48 prop frames and shown at 2x, the
// same scale as the creatures.

const SCALE = manifest.scale;
const TILE = manifest.tileSize;
const PROP = manifest.propSize;
const FLIP_X = 1 << 8;
const FLIP_Y = 1 << 9;

const tilesKey = (room) => `room:${room}:tiles`;
const propsKey = (room) => `room:${room}:props`;
const url = (assetPath) => import.meta.env.BASE_URL + assetPath.replace(/^\//, '');

// Textures belong to the Phaser.Game and scenes restart on every data
// change, so queue the downloads once per game instance.
const gamesAlreadyLoading = new WeakSet();

export function preloadRoomArt(scene) {
  if (gamesAlreadyLoading.has(scene.game)) return;
  gamesAlreadyLoading.add(scene.game);
  Object.entries(manifest.rooms).forEach(([room, art]) => {
    if (!scene.textures.exists(tilesKey(room))) {
      scene.load.spritesheet(tilesKey(room), url(art.tiles), { frameWidth: TILE, frameHeight: TILE });
    }
    if (!scene.textures.exists(propsKey(room))) {
      scene.load.spritesheet(propsKey(room), url(art.props), { frameWidth: PROP, frameHeight: PROP });
    }
  });
}

export function hasRoomArt(scene, room) {
  return !!manifest.rooms[room] && scene.textures.exists(tilesKey(room)) && scene.textures.exists(propsKey(room));
}

// Floor and back wall for a room `width` x `height` canvas pixels wide.
export function drawRoomTiles(scene, room, width, height) {
  const { grid } = manifest.rooms[room];
  const size = TILE * SCALE;
  for (let row = 0; row < Math.ceil(height / size); row++) {
    const line = grid[row % grid.length];
    for (let col = 0; col < Math.ceil(width / size); col++) {
      const value = line[col % line.length];
      scene.add
        .image(col * size, row * size, tilesKey(room), value & 0xff)
        .setOrigin(0)
        .setScale(SCALE)
        .setFlip(!!(value & FLIP_X), !!(value & FLIP_Y));
    }
  }
}

// Decoration props are named decor<Something> in the manifest; a room
// places them, in order, in grid cells no station uses.
export function decorKeys(room) {
  return Object.keys(manifest.rooms[room]?.propFrames || {}).filter((key) => key.startsWith('decor'));
}

// Draws a rectangle of tiles as a 9-slice (corners, edges, middle) from the
// nine tiles that start at the named tile (e.g. the Main Office rug).
// rect is in tile columns and rows.
export function drawNineSlice(scene, room, name, rect) {
  const first = manifest.rooms[room]?.tileNames?.[name];
  if (first === undefined) return;
  const size = TILE * SCALE;
  for (let r = 0; r < rect.rows; r++) {
    for (let c = 0; c < rect.cols; c++) {
      const sr = r === 0 ? 0 : r === rect.rows - 1 ? 2 : 1;
      const sc = c === 0 ? 0 : c === rect.cols - 1 ? 2 : 1;
      scene.add
        .image((rect.col + c) * size, (rect.row + r) * size, tilesKey(room), first + sr * 3 + sc)
        .setOrigin(0)
        .setScale(SCALE);
    }
  }
}

export function hasStationProp(room, stationKey) {
  return manifest.rooms[room]?.propFrames?.[stationKey] !== undefined;
}

// The prop for one station, standing with its base on `bottomY`. Check
// hasStationProp() first.
export function addStationProp(scene, room, stationKey, x, bottomY) {
  const frame = manifest.rooms[room].propFrames[stationKey];
  return scene.add.image(x, bottomY, propsKey(room), frame).setOrigin(0.5, 1).setScale(SCALE);
}
