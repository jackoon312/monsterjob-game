// Drawing toolkit for environment art (tiles and props). Unlike creatures,
// which are stamped from small text grids, props are larger (48x32 or 48x48)
// and built from simple shapes: rectangles, lines, ellipses and a seeded
// speckle, then outlined automatically. Pixels hold environment palette
// names (lib/envPalette.js); alpha is 0 or 255 only.
const { ENV } = require('./envPalette');

class Bitmap {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
    this.clipped = false;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.px[y * this.w + x];
  }

  set(x, y, c) {
    if (!ENV[c]) throw new Error(`unknown environment colour "${c}"`);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) {
      this.clipped = true;
      return this;
    }
    this.px[y * this.w + x] = c;
    return this;
  }

  // Makes a pixel transparent again (e.g. to round off a corner).
  clear(x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = null;
    return this;
  }

  fill(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  hline(x, y, w, c) {
    return this.fill(x, y, w, 1, c);
  }

  vline(x, y, h, c) {
    return this.fill(x, y, 1, h, c);
  }

  // Bresenham line, inclusive of both ends.
  line(x0, y0, x1, y1, c) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  // Filled ellipse centred on (cx, cy). Optional `only(x, y)` limits which
  // pixels are painted (e.g. just the top half, for a highlight).
  ellipse(cx, cy, rx, ry, c, only = null) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / (rx + 0.5);
        const ny = (y - cy) / (ry + 0.5);
        if (nx * nx + ny * ny <= 1 && (!only || only(x, y))) this.set(x, y, c);
      }
    }
    return this;
  }

  // Scatters colour c over a rectangle at the given density (0..1), from a
  // fixed seed, so the result is the same on every build.
  speckle(x, y, w, h, c, density, seed) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (hash(x + i, y + j, seed) < density) this.set(x + i, y + j, c);
      }
    }
    return this;
  }

  // Like speckle(), but only over pixels that are already painted, so a
  // shape's texture never spills past its edge.
  speckleOver(x, y, w, h, c, density, seed) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (this.get(x + i, y + j) && hash(x + i, y + j, seed) < density) this.set(x + i, y + j, c);
      }
    }
    return this;
  }

  // Recolours already-painted pixels that match `test(colour, x, y)`.
  recolour(test, c) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const cur = this.get(x, y);
        if (cur && test(cur, x, y)) this.set(x, y, c);
      }
    }
    return this;
  }

  // Copies another bitmap's painted pixels onto this one at (x, y).
  blit(other, x, y) {
    for (let j = 0; j < other.h; j++) {
      for (let i = 0; i < other.w; i++) {
        const c = other.get(i, j);
        if (c) this.set(x + i, y + j, c);
      }
    }
    return this;
  }

  // 1px outline (4-neighbour) around everything painted so far.
  outline(c = 'outline') {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1)) add.push([x, y]);
      }
    }
    add.forEach(([x, y]) => this.set(x, y, c));
    return this;
  }

  colours() {
    return new Set(this.px.filter(Boolean));
  }
}

// Deterministic 0..1 hash of a pixel position and a seed.
function hash(x, y, seed) {
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 2246822519, 3266489917) ^ Math.imul(seed + 1, 2654435761);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

module.exports = { Bitmap, hash };
