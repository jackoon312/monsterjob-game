// RGBA drawing helpers for composing review images (room mock-ups). Game
// art itself never uses blending; these mock-ups do, only to show ground
// shadows the way the game draws them.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

class Canvas {
  constructor(w, h, background = '#000000') {
    this.w = w;
    this.h = h;
    this.rgba = new Uint8Array(w * h * 4);
    const [r, g, b] = hex(background);
    for (let i = 0; i < w * h; i++) this.rgba.set([r, g, b, 255], i * 4);
  }

  // Draws palette-named pixels (px array of w*h names or null) at (x, y),
  // each art pixel scaled to `scale` canvas pixels, optionally flipped.
  paint(px, w, h, palette, x, y, scale = 1, { flipX = false, flipY = false } = {}) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const name = px[(flipY ? h - 1 - j : j) * w + (flipX ? w - 1 - i : i)];
        if (!name) continue;
        const [r, g, b] = hex(palette[name]);
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const X = x + i * scale + sx;
            const Y = y + j * scale + sy;
            if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
            this.rgba.set([r, g, b, 255], (Y * this.w + X) * 4);
          }
        }
      }
    }
  }

  // Alpha-blended filled ellipse (ground shadows only).
  shadow(cx, cy, rx, ry, colour, alpha) {
    const [r, g, b] = hex(colour);
    for (let Y = Math.floor(cy - ry); Y <= Math.ceil(cy + ry); Y++) {
      for (let X = Math.floor(cx - rx); X <= Math.ceil(cx + rx); X++) {
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 > 1) continue;
        const i = (Y * this.w + X) * 4;
        this.rgba[i] = Math.round(this.rgba[i] * (1 - alpha) + r * alpha);
        this.rgba[i + 1] = Math.round(this.rgba[i + 1] * (1 - alpha) + g * alpha);
        this.rgba[i + 2] = Math.round(this.rgba[i + 2] * (1 - alpha) + b * alpha);
      }
    }
  }
}

module.exports = { Canvas };
