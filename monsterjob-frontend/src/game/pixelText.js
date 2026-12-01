import fontInfo from './fontAliases.json';
import { addFrame } from './uiFrames';

// Canvas text in the code-drawn MonsterJob pixel font (art-src/ui/font.js,
// built by art-src/build.js into public/assets/ui/font.png + font.xml).
// The font has capitals only, so text is shown upper-case; characters it
// lacks are mapped through its alias table or shown as '?'. Glyph ink is
// white and tinted per label; a dark outline is baked into every glyph.
//
// If the font has not loaded, the same call draws ordinary monospace text
// with a dark stroke instead, so labels never disappear.

const KEY = 'mjfont';
const GLYPHS = new Set([...fontInfo.glyphs]);
const LINE_HEIGHT = 8;

const toInt = (hex) => parseInt(hex.replace('#', '').slice(0, 6), 16);

// Upper-cases and maps characters the font lacks.
export function fontText(str) {
  return [...String(str)]
    .map((ch) => {
      if (ch === '\n') return ch;
      const mapped = fontInfo.aliases[ch] ?? ch.toUpperCase();
      return GLYPHS.has(mapped) ? mapped : '?';
    })
    .join('');
}

const gamesAlreadyLoading = new WeakSet();

export function preloadPixelFont(scene) {
  if (gamesAlreadyLoading.has(scene.game)) return;
  gamesAlreadyLoading.add(scene.game);
  if (scene.cache.bitmapFont.exists(KEY)) return;
  const base = import.meta.env.BASE_URL;
  scene.load.bitmapFont(KEY, `${base}assets/ui/font.png`, `${base}assets/ui/font.xml`);
}

// Adds a label. Options:
//   color     text colour (hex string)
//   scale     1 for labels, 2 for titles (matches the 2x art pixels)
//   origin    [x, y], like setOrigin
//   align     'left' | 'center' | 'right' for multi-line text
//   lineGap   extra pixels between lines
//   depth, fixed (scroll factor 0)
//   plate     { color, alpha, padX, padY, stroke } - a rectangle behind it
// The returned object also has setLabelColor(hex) and setLabelText(str).
export function addLabel(scene, x, y, str, options = {}) {
  const { color = '#f4ecd8', scale = 1, origin = [0, 0], align = 'left', lineGap = 0, depth = 0, fixed = false, plate = null } = options;
  let label;

  if (scene.cache.bitmapFont.exists(KEY)) {
    label = scene.add.bitmapText(x, y, KEY, fontText(str), LINE_HEIGHT - 1);
    label.setScale(scale).setTint(toInt(color));
    label.setLineSpacing(lineGap + 1);
    label.align = { left: 0, center: 1, right: 2 }[align];
    label.setLabelColor = (hex) => label.setTint(toInt(hex));
    label.setLabelText = (text) => label.setText(fontText(text));
  } else {
    label = scene.add.text(x, y, str, {
      fontFamily: 'monospace',
      fontSize: `${8 * scale + 1}px`,
      color,
      align,
      stroke: '#1a1410',
      strokeThickness: 3,
      lineSpacing: lineGap
    });
    label.setLabelColor = (hex) => label.setColor(hex);
    label.setLabelText = (text) => label.setText(text);
  }

  label.setOrigin(origin[0], origin[1]).setDepth(depth);
  if (fixed) label.setScrollFactor(0);

  if (plate) {
    const { color: plateColor = '#1a1410', alpha = 0.85, padX = 6, padY = 3, stroke = null } = plate;
    const w = label.width + padX * 2;
    const h = label.height + padY * 2;
    const cx = label.x - label.width * origin[0] + label.width / 2;
    const cy = label.y - label.height * origin[1] + label.height / 2;
    // the drawn plate frame (gold-rimmed if a stroke was asked for), else a
    // plain rectangle
    let rect = addFrame(scene, stroke ? 'plateGold' : 'plate', cx, cy, w, h);
    if (rect) rect.setDepth(depth);
    else {
      rect = scene.add.rectangle(cx, cy, w, h, toInt(plateColor), alpha).setDepth(depth);
      if (stroke) rect.setStrokeStyle(2, toInt(stroke));
    }
    if (fixed) rect.setScrollFactor(0);
    scene.children.moveBelow(rect, label);
    label.plate = rect;
  }

  return label;
}
