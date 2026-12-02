import info from './uiIcons.json';

// Code-drawn UI icons (art-src/ui/icons.js) in public/assets/ui/icons.png:
// gear-slot icons, trophy stars, the working-badge gear and the Rare+
// sparkle particle. Callers check hasIcons() and keep their old shapes if
// the image is missing.

export const ICONS_KEY = 'ui-icons';

const gamesAlreadyLoading = new WeakSet();

export function preloadUiIcons(scene) {
  if (gamesAlreadyLoading.has(scene.game)) return;
  gamesAlreadyLoading.add(scene.game);
  if (scene.textures.exists(ICONS_KEY)) return;
  scene.load.spritesheet(ICONS_KEY, `${import.meta.env.BASE_URL}assets/ui/icons.png`, { frameWidth: info.size, frameHeight: info.size });
}

export const hasIcons = (scene) => scene.textures.exists(ICONS_KEY);
export const iconFrame = (name) => info.icons[name];

// An icon image centred on (x, y), at `scale` canvas pixels per art pixel.
export function addIcon(scene, name, x, y, scale = 1) {
  return scene.add.image(x, y, ICONS_KEY, iconFrame(name)).setScale(scale);
}
