import Phaser from 'phaser';
import info from './uiFrames.json';

// Code-drawn UI frames (art-src/ui/frames.js): 16x16 nine-slice tiles in
// public/assets/ui/frames.png, drawn at 2x so their pixels match the art.
// Phaser's nine-slice object only exists in the WebGL renderer, so
// addFrame() returns null on the canvas renderer or if the image failed to
// load, and callers keep their plain rectangle instead.

const KEY = 'ui-frames';
const SCALE = 2;

const gamesAlreadyLoading = new WeakSet();

export function preloadUiFrames(scene) {
  if (gamesAlreadyLoading.has(scene.game)) return;
  gamesAlreadyLoading.add(scene.game);
  if (scene.textures.exists(KEY)) return;
  scene.load.spritesheet(KEY, `${import.meta.env.BASE_URL}assets/ui/frames.png`, { frameWidth: info.size, frameHeight: info.size });
}

export function canDrawFrames(scene) {
  return scene.game.renderer.type === Phaser.WEBGL && scene.textures.exists(KEY);
}

// A frame of the given kind ('panel', 'plate', 'plateGold', 'button',
// 'buttonHover') centred on (x, y), about w x h canvas pixels (rounded up
// to whole art pixels), or null if frames can't be drawn.
export function addFrame(scene, kind, x, y, w, h) {
  const frame = info.frames[kind];
  if (!frame || !canDrawFrames(scene)) return null;
  const c = frame.corner;
  const fw = Math.max(Math.ceil(w / SCALE), c * 2 + 1);
  const fh = Math.max(Math.ceil(h / SCALE), c * 2 + 1);
  return scene.add.nineslice(x, y, KEY, frame.index, fw, fh, c, c, c, c).setScale(SCALE);
}
