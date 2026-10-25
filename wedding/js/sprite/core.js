/* Sprite core: color utilities + a tiny pixel painter.
 * Characters are drawn procedurally into a 40x60 pixel buffer, then outlined.
 * Everything lives on window.S (sprite namespace). */
(function (root) {
  'use strict';
  const S = (root.S = root.S || {});

  S.W = 40;
  S.H = 60;
  S.CX = 20;
  S.DARK = '#2b2030';
  S.OUTLINE = [52, 36, 56];

  // ---------- colors ----------
  const rgbCache = new Map();
  function rgb(hex) {
    let v = rgbCache.get(hex);
    if (v) return v;
    let h = hex.slice(1);
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, v);
    return v;
  }
  const h2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const shadeCache = new Map();
  // amt < 0 darkens, amt > 0 lightens (both in 0..1)
  function shade(hex, amt) {
    if (typeof hex === 'function') hex = hex(0, 1, 0, 0);
    if (!hex) return null;
    const key = hex + amt;
    let v = shadeCache.get(key);
    if (v) return v;
    const [r, g, b] = rgb(hex);
    v = amt < 0
      ? '#' + h2(r * (1 + amt)) + h2(g * (1 + amt)) + h2(b * (1 + amt))
      : '#' + h2(r + (255 - r) * amt) + h2(g + (255 - g) * amt) + h2(b + (255 - b) * amt);
    shadeCache.set(key, v);
    return v;
  }
  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + h2(A[0] + (B[0] - A[0]) * t) + h2(A[1] + (B[1] - A[1]) * t) + h2(A[2] + (B[2] - A[2]) * t);
  }
  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s | 0) * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  S.rgb = rgb;
  S.shade = shade;
  S.mix = mix;
  S.hash = hash;

  // ---------- painter ----------
  function Painter(w, h) {
    this.w = w || S.W;
    this.h = h || S.H;
    this.d = new Uint8ClampedArray(this.w * this.h * 4);
  }
  const PP = Painter.prototype;
  PP.px = function (x, y, c, a) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (typeof c === 'function') c = c(x, y, x - S.CX, 0);
    if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b] = rgb(c);
    const d = this.d, i = (y * this.w + x) * 4;
    if (a == null || a >= 1) {
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      return;
    }
    const da = d[i + 3] / 255, oa = a + da * (1 - a);
    d[i] = (r * a + d[i] * da * (1 - a)) / oa;
    d[i + 1] = (g * a + d[i + 1] * da * (1 - a)) / oa;
    d[i + 2] = (b * a + d[i + 2] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  };
  PP.rect = function (x, y, w, h, c, a) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a);
  };
  PP.hl = function (x0, x1, y, c, a) {
    for (let x = x0; x <= x1; x++) this.px(x, y, c, a);
  };
  PP.vl = function (x, y0, y1, c, a) {
    for (let y = y0; y <= y1; y++) this.px(x, y, c, a);
  };
  // filled ellipse; (cx, cy) in pixel-edge coordinates (use x + 0.5 to center on a pixel)
  PP.ell = function (cx, cy, rx, ry, c, a) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(x, y, typeof c === 'function' ? c(x, y) : c, a);
      }
    }
  };
  PP.line = function (x0, y0, x1, y1, c, a) {
    for (const [x, y] of S.bres(x0, y0, x1, y1)) this.px(x, y, c, a);
  };
  PP.alpha = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[(y * this.w + x) * 4 + 3];
  };
  PP.clear = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[(y * this.w + x) * 4 + 3] = 0;
  };
  // draw a list of [dx, dy] offsets or a string mask ("#" = color) at x,y
  PP.mask = function (x, y, rows, colors) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '.' || ch === ' ') continue;
        this.px(x + i, y + j, colors[ch] || colors['#']);
      }
    }
  };
  S.Painter = Painter;

  S.bres = function (x0, y0, x1, y1) {
    const pts = [];
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (let guard = 0; guard < 200; guard++) {
      pts.push([x, y]);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return pts;
  };

  // Turn the painter buffer into a canvas with a soft dark outline.
  S.toCanvas = function (P, outline) {
    const W = P.w, H = P.h, d = P.d;
    const out = new Uint8ClampedArray(d);
    if (outline !== false) {
      const [or, og, ob] = S.OUTLINE;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          if (d[i + 3] > 40) continue;
          const solid = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && d[(yy * W + xx) * 4 + 3] >= 170;
          if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
            out[i] = or; out[i + 1] = og; out[i + 2] = ob; out[i + 3] = 255;
          }
        }
      }
    }
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    cv.getContext('2d').putImageData(new ImageData(out, W, H), 0, 0);
    return cv;
  };

  // pattern helpers used by outfits (return color fns)
  S.pat = {
    stripesV: (a, b, n = 2) => (x) => (Math.floor(x / n) % 2 ? b : a),
    stripesH: (a, b, n = 2) => (x, y) => (Math.floor(y / n) % 2 ? b : a),
    check: (a, b, n = 2) => (x, y) => ((Math.floor(x / n) + Math.floor(y / n)) % 2 ? b : a),
    dots: (a, b, s = 7) => (x, y) => (hash(x >> 1, y >> 1, s) % 5 === 0 && (x + y) % 2 === 0 ? b : a),
    sparkle: (a, s = 3) => (x, y) => {
      const h = hash(x, y, s) % 9;
      return h === 0 ? shade(a, 0.6) : h === 1 ? shade(a, 0.25) : h === 2 ? shade(a, -0.15) : a;
    },
    floral: (bg, cols, s = 11) => (x, y) => {
      const h = hash(Math.floor(x / 3), Math.floor(y / 3), s);
      const lx = x % 3, ly = y % 3;
      if (h % 3 === 0) {
        if (lx === 1 && ly === 1) return '#fff3b0';
        if ((lx === 1) !== (ly === 1)) return cols[h % cols.length];
      }
      return bg;
    },
    plaid: (a, b, c) => (x, y) => {
      const vx = x % 4 === 0, vy = y % 4 === 0;
      if (vx && vy) return c;
      if (vx || vy) return b;
      return a;
    },
  };
})(window);
