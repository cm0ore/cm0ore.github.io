/* The clubhouse simulation on the home page.
 *
 * Four side-by-side scenes (outside, ceremony lawn, the hall, kitchen) drawn as procedural pixel art
 * into a 480x270 buffer and scaled up crisply. Every RSVP'd guest is an agent that wanders between
 * scenes, sits, drinks, eats, dances, naps, cries happy tears and says their RSVP lines in bubbles.
 *
 * Canvas drawing deliberately sticks to fillRect + drawImage so it stays pixel-perfect at any scale. */
(function (root) {
  'use strict';
  const S = root.S;
  const VW = 480, VH = 270;
  const rnd = Math.random;
  const between = (a, b) => a + rnd() * (b - a);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = S.hash;
  function wpick(pairs) {
    let tot = 0;
    for (const p of pairs) tot += p[1];
    let r = rnd() * tot;
    for (const p of pairs) if ((r -= p[1]) <= 0) return p[0];
    return pairs[0][0];
  }

  // ---------- drawing kit ----------
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return [c, x];
  }
  const FONT = {
    A: '.#. #.# ### #.# #.#', B: '##. #.# ##. #.# ##.', C: '.## #.. #.. #.. .##', D: '##. #.# #.# #.# ##.',
    E: '### #.. ##. #.. ###', F: '### #.. ##. #.. #..', G: '.## #.. #.# #.# .##', H: '#.# #.# ### #.# #.#',
    I: '### .#. .#. .#. ###', J: '..# ..# ..# #.# .#.', K: '#.# #.# ##. #.# #.#', L: '#.. #.. #.. #.. ###',
    M: '#.# ### ### #.# #.#', N: '##. #.# #.# #.# #.#', O: '.#. #.# #.# #.# .#.', P: '##. #.# ##. #.. #..',
    Q: '.#. #.# #.# ##. .##', R: '##. #.# ##. #.# #.#', S: '.## #.. .#. ..# ##.', T: '### .#. .#. .#. .#.',
    U: '#.# #.# #.# #.# ###', V: '#.# #.# #.# #.# .#.', W: '#.# #.# ### ### #.#', X: '#.# #.# .#. #.# #.#',
    Y: '#.# #.# .#. .#. .#.', Z: '### ..# .#. #.. ###', 0: '### #.# #.# #.# ###', 1: '.#. ##. .#. .#. ###',
    2: '##. ..# .#. #.. ###', 3: '##. ..# .#. ..# ##.', 4: '#.# #.# ### ..# ..#', 5: '### #.. ##. ..# ##.',
    6: '.## #.. ### #.# ###', 7: '### ..# .#. .#. .#.', 8: '### #.# ### #.# ###', 9: '### #.# ### ..# ##.',
    '&': '.#. #.# .#. #.# .##', '.': '... ... ... ... .#.', '!': '.#. .#. .#. ... .#.', '-': '... ... ### ... ...',
    "'": '.#. .#. ... ... ...', '*': '... #.# ### .#. ...', ' ': '... ... ... ... ...',
  };
  const GLYPH = {
    z: ['####', '..#.', '.#..', '####'],
    note: ['..##', '..#.', '..#.', '###.', '##..'],
    heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
    sheart: ['#.#', '###', '.#.'],
    spark: ['.#.', '###', '.#.'],
    drop: ['.#.', '###', '.#.'],
  };

  // k = a little pen bound to a 2d context
  function pen(ctx) {
    const k = {
      ctx,
      r(x, y, w, h, c, a) {
        if (!c || w <= 0 || h <= 0) return;
        if (a != null) ctx.globalAlpha = a;
        ctx.fillStyle = c;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        if (a != null) ctx.globalAlpha = 1;
      },
      p(x, y, c, a) { k.r(x, y, 1, 1, c, a); },
      hl(x0, x1, y, c, a) { k.r(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, c, a); },
      vl(x, y0, y1, c, a) { k.r(x, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1, c, a); },
      // filled ellipse drawn as horizontal runs
      ell(cx, cy, rx, ry, c, a) {
        for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) {
          const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001))));
          k.r(cx - hw, cy + y, hw * 2 + 1, 1, typeof c === 'function' ? c(y) : c, a);
        }
      },
      // dithered vertical gradient through a list of colors
      grad(y0, y1, cols, x0 = 0, x1 = VW) {
        const n = cols.length - 1, h = y1 - y0;
        for (let y = y0; y < y1; y++) {
          const t = ((y - y0) / h) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
          const base = cols[i], next = cols[i + 1];
          k.r(x0, y, x1 - x0, 1, base);
          if (f > 0.5) for (let x = x0 + (y % 2); x < x1; x += f > 0.8 ? 1 : 2) k.p(x, y, next);
        }
      },
      mask(x, y, rows, map, a) {
        for (let j = 0; j < rows.length; j++) {
          for (let i = 0; i < rows[j].length; i++) {
            const ch = rows[j][i];
            if (ch !== '.' && ch !== ' ') k.p(x + i, y + j, typeof map === 'string' ? map : map[ch] || map['#'], a);
          }
        }
      },
      text(str, x, y, c) {
        for (const ch of String(str).toUpperCase()) {
          const g = FONT[ch] || FONT[' '];
          k.mask(x, y, g.split(' '), c);
          x += 4;
        }
      },
      textW: (str) => String(str).length * 4 - 1,
      line(x0, y0, x1, y1, c, a) { for (const [x, y] of S.bres(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1))) k.p(x, y, c, a); },
    };
    return k;
  }

  // ---------- scenery pieces ----------
  const TREE = {
    far: { trunk: '#9a7a6a', hi: '#a88a7a', leaf: '#7fa796', hiL: '#8fb5a3', lo: '#6f9787' },
    mid: { trunk: '#8a4a32', hi: '#a05a3e', leaf: '#4f7f62', hiL: '#5f9172', lo: '#3f6c52' },
    near: { trunk: '#7a3b26', hi: '#9a5236', leaf: '#2f5d46', hiL: '#3f7356', lo: '#244a37' },
  };
  function redwood(k, x, base, h, s, tone) {
    const T = TREE[tone];
    const top = base - h;
    const tw = Math.max(1, Math.round(s * 0.35));
    k.r(x - tw, top + h * 0.25, tw * 2, h * 0.75, T.trunk);
    k.r(x - tw, top + h * 0.25, 1, h * 0.75, T.hi);
    if (tw > 2) for (let y = Math.round(top + h * 0.3); y < base; y += 5) k.p(x - tw + 2 + (hash(x, y, 3) % (tw * 2 - 2)), y, T.lo);
    const tiers = Math.max(3, Math.round(h / 18));
    const span = h * 0.78;
    for (let i = 0; i < tiers; i++) {
      const ty = top + (i * span) / tiers;
      const th = span / tiers + 5;
      const maxW = s * (0.45 + (0.75 * (i + 1)) / tiers);
      for (let yy = 0; yy < th; yy++) {
        const hw = Math.max(1, Math.round((maxW * (yy + 2)) / th) + ((hash(x, yy + i * 31, 7) % 3) - 1));
        const y = Math.round(ty + yy);
        k.r(x - hw, y, hw * 2 + 1, 1, yy > th - 3 ? T.lo : T.leaf);
        k.r(x - hw, y, Math.max(1, Math.round(hw * 0.6)), 1, T.hiL);
      }
    }
  }
  function hills(k, base, amp, cols, seed, top) {
    for (let x = 0; x < VW; x++) {
      const y = Math.round(top + amp * (0.5 + 0.3 * Math.sin(x / 47 + seed) + 0.2 * Math.sin(x / 19 + seed * 3)));
      k.r(x, y, 1, base - y, cols[0]);
      k.p(x, y, cols[1]);
    }
  }
  function grass(k, y0, y1, c, seed) {
    k.r(0, y0, VW, y1 - y0, c);
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < VW; x++) {
        const h = hash(x, y, seed) % 61;
        if (h === 0) k.p(x, y, S.shade(c, 0.18));
        else if (h === 1) k.p(x, y, S.shade(c, -0.1));
        else if (h === 2 && y > y0 + 4) k.vl(x, y - 1, y, S.shade(c, -0.14));
      }
    }
  }
  function cloud(k, x, y, w) {
    k.ell(x, y, w * 0.5, w * 0.18, '#ffffff');
    k.ell(x - w * 0.18, y - w * 0.1, w * 0.22, w * 0.16, '#ffffff');
    k.ell(x + w * 0.12, y - w * 0.14, w * 0.2, w * 0.17, '#ffffff');
    k.hl(x - w * 0.45, x + w * 0.45, Math.round(y + w * 0.17), '#e3eef6');
  }
  function flowers(k, x0, x1, y0, y1, seed, cols) {
    for (let i = 0; i < (x1 - x0) * (y1 - y0) / 40; i++) {
      const x = x0 + (hash(i, 1, seed) % (x1 - x0)), y = y0 + (hash(i, 2, seed) % (y1 - y0));
      const c = cols[hash(i, 3, seed) % cols.length];
      k.p(x, y, c);
      if (hash(i, 4, seed) % 3 === 0) { k.p(x - 1, y, c); k.p(x + 1, y, c); k.p(x, y - 1, c); k.p(x, y, '#fff3b0'); }
    }
  }
  function windowView(k, x, y, w, h) {
    k.grad(y, y + h, ['#bfe3f2', '#e4f3f2'], x, x + w);
    for (let i = 0; i < 4; i++) {
      const tx = x + 4 + ((i * w) / 4) + (hash(x, i, 5) % 6);
      for (let yy = Math.round(y + h * 0.3); yy < y + h; yy++) {
        const hw = Math.round(((yy - y - h * 0.3) / (h * 0.7)) * 7) + 1;
        k.r(Math.max(x, tx - hw), yy, Math.min(x + w, tx + hw + 1) - Math.max(x, tx - hw), 1, i % 2 ? '#4f7f62' : '#3f6c52');
      }
    }
    k.r(x, y + h - 4, w, 4, '#5f9172');
  }
  function frameWin(k, x, y, w, h, trim) {
    k.r(x - 2, y - 2, w + 4, h + 4, trim);
    windowView(k, x, y, w, h);
    k.r(x + (w >> 1) - 1, y, 2, h, trim);
    k.r(x, y + (h >> 1) - 1, w, 2, trim);
    k.r(x, y, w, 1, 'rgba(255,255,255,0.5)');
    k.r(x - 3, y + h + 2, w + 6, 2, S.shade(trim, -0.15));
  }

  // seat / prop helpers
  const CHAIR = { wood: '#7a4a2a', hi: '#9a6a42', dk: '#4e2e1a' };
  function chairProp(x, y) {
    return { y: y - 0.5, draw(k) {
      k.r(x - 6, y - 17, 12, 3, CHAIR.hi);
      k.r(x - 6, y - 14, 1, 10, CHAIR.wood);
      k.r(x + 5, y - 14, 1, 10, CHAIR.wood);
      k.r(x - 7, y - 5, 14, 2, CHAIR.hi);
      k.r(x - 7, y - 3, 14, 1, CHAIR.dk);
      k.r(x - 6, y - 2, 1, 3, CHAIR.dk);
      k.r(x + 5, y - 2, 1, 3, CHAIR.dk);
    } };
  }
  function benchProp(x, y, w) {
    return { y: y - 0.5, draw(k) {
      const c = '#8a5a3a', hi = '#a8744c', dk = '#5e3a24';
      k.r(x - w, y - 16, w * 2, 3, hi);
      k.r(x - w, y - 12, w * 2, 3, c);
      k.r(x - w + 2, y - 9, 2, 5, dk);
      k.r(x + w - 4, y - 9, 2, 5, dk);
      k.r(x - w - 1, y - 5, w * 2 + 2, 2, hi);
      k.r(x - w - 1, y - 3, w * 2 + 2, 1, dk);
      k.r(x - w + 1, y - 2, 2, 3, dk);
      k.r(x + w - 3, y - 2, 2, 3, dk);
    } };
  }
  function tableProp(x, y) {
    return { y, draw(k) {
      k.ell(x, y - 9, 15, 4, '#ffffff');
      k.r(x - 15, y - 9, 31, 8, '#f4efe6');
      k.r(x - 15, y - 2, 31, 1, '#ddd5c6');
      for (let i = -14; i <= 14; i += 4) k.vl(x + i, y - 7, y - 2, '#e9e2d6');
      k.ell(x, y - 10, 13, 3, '#ffffff');
      // centerpiece
      k.r(x - 1, y - 15, 3, 4, '#9fc7d9');
      k.p(x - 2, y - 17, '#f4a6b8'); k.p(x, y - 18, '#ffffff'); k.p(x + 2, y - 17, '#f7c9c0'); k.p(x + 1, y - 16, '#4f8a55'); k.p(x - 1, y - 16, '#4f8a55');
      k.p(x - 8, y - 11, '#ffe9a8'); k.p(x + 8, y - 11, '#ffe9a8');
    } };
  }

  // ---------- the four scenes ----------
  function sceneOutside() {
    const sc = { id: 'outside', name: 'The Clubhouse', sub: 'Muir Woods Park Clubhouse · est. 1950' };
    const bx0 = 170, bx1 = 396, wallTop = 92, base = 180;
    sc.bg = (k) => {
      k.grad(0, 150, ['#9fd6f0', '#bfe5f4', '#e4f4f0']);
      cloud(k, 70, 30, 44); cloud(k, 250, 22, 36); cloud(k, 420, 40, 50);
      hills(k, 150, 40, ['#9cbfa9', '#b0d0bb'], 1.3, 92);
      for (let i = 0; i < 14; i++) redwood(k, 10 + i * 36 + (hash(i, 0, 9) % 14), 150, 70 + (hash(i, 1, 9) % 40), 9, 'far');
      for (let i = 0; i < 7; i++) redwood(k, 30 + i * 72 + (hash(i, 0, 4) % 20), 158, 100 + (hash(i, 1, 4) % 40), 13, 'mid');
      grass(k, 150, VH, '#8cc274', 3);
      // big redwoods framing the scene
      redwood(k, 16, 196, 210, 26, 'near');
      redwood(k, 462, 196, 220, 28, 'near');
      // roof
      for (let r = 0; r < 30; r++) {
        const y = 62 + r, half = 30 + r * 4.4;
        const x0 = Math.max(bx0 - 12, 283 - half), x1 = Math.min(bx1 + 12, 283 + half);
        k.r(x0, y, x1 - x0, 1, r % 5 === 4 ? '#4a3a3a' : '#5c4a48');
        if (r % 5 !== 4) for (let x = x0 + ((r / 5) | 0) % 2 * 4; x < x1; x += 8) k.p(x, y, '#4f3f3d');
      }
      k.r(bx0 - 12, 91, bx1 - bx0 + 24, 2, '#3e3030');
      k.r(bx0 - 10, 93, bx1 - bx0 + 20, 1, '#efe6d4');
      // chimney
      k.r(352, 44, 14, 32, '#9a978f');
      for (let y = 46; y < 76; y += 4) for (let x = 352 + ((y / 4) % 2) * 3; x < 366; x += 6) k.r(x, y, 1, 3, '#85827b');
      k.r(350, 42, 18, 3, '#7a7770');
      // shingled walls
      k.r(bx0, wallTop + 2, bx1 - bx0, base - wallTop - 2, '#94603e');
      for (let y = wallTop + 4; y < base; y += 4) {
        k.r(bx0, y, bx1 - bx0, 1, '#7d4f33');
        for (let x = bx0 + ((y >> 2) % 2) * 3; x < bx1; x += 6) k.r(x, y + 1, 1, 3, '#86573a');
      }
      [186, 224, 322, 360].forEach((wx) => frameWin(k, wx, 106, 24, 36, '#efe6d4'));
      // door, sign, steps
      k.r(262, 116, 42, 64, '#efe6d4');
      k.r(265, 119, 36, 61, '#6b3b25');
      k.r(282, 119, 2, 61, '#4e2a1a');
      for (const dx of [268, 286]) { k.r(dx, 124, 12, 16, '#ffe9b0'); k.r(dx, 124, 12, 1, '#fff6d8'); k.r(dx + 5, 124, 1, 16, '#6b3b25'); k.r(dx, 146, 12, 28, '#7a4630'); }
      k.p(279, 152, '#e9b44c'); k.p(287, 152, '#e9b44c');
      k.r(258, 96, 50, 18, '#5e3a24');
      k.r(260, 98, 46, 14, '#f4ead6');
      k.text('CLUBHOUSE', 266, 100, '#6b3b25');
      k.text('EST 1950', 268, 106, '#a0705a');
      k.r(256, 180, 54, 3, '#b9b3a6');
      k.r(252, 183, 62, 3, '#cfc8b8');
      k.r(bx0 - 2, base - 2, bx1 - bx0 + 4, 3, '#77746c');
      // shrubs along the walls
      for (let x = bx0 + 4; x < bx1; x += 13) if (x < 252 || x > 310) { k.ell(x, base - 3, 7, 5, '#4f8a55'); k.ell(x - 2, base - 5, 3, 2, '#62a066'); }
      flowers(k, bx0, 252, base - 8, base, 21, ['#f4a6b8', '#ffffff', '#f7d26a']);
      flowers(k, 312, bx1, base - 8, base, 22, ['#f4a6b8', '#ffffff', '#c9a6f0']);
      // patio pavers
      for (let y = 186; y < 210; y += 5) {
        for (let x = 150 + ((y / 5) % 2) * 5; x < 420; x += 10) { k.r(x, y, 9, 4, '#dccfb7'); k.r(x, y, 9, 1, '#e8ddc8'); }
      }
      // gravel path to the lot
      for (let x = 0; x < 160; x++) {
        const c = 226 + Math.round(4 * Math.sin(x / 30));
        k.r(x, c, 1, 16, '#e4d7bd');
        if (hash(x, c, 2) % 3 === 0) k.p(x, c + (hash(x, 0, 1) % 16), '#cbbd9f');
      }
      // play area mulch
      k.ell(84, 200, 50, 11, '#b0835a');
      for (let i = 0; i < 90; i++) k.p(36 + (hash(i, 0, 8) % 96), 191 + (hash(i, 1, 8) % 18), '#9a6f48');
      flowers(k, 120, 470, 240, 268, 5, ['#f7d26a', '#ffffff', '#f4a6b8']);
      // little sign
      k.r(434, 200, 2, 14, '#5e3a24');
      k.r(420, 192, 30, 10, '#5e3a24');
      k.r(421, 193, 28, 8, '#f4ead6');
      k.text('LAWN', 424, 195, '#4f7f62');
      k.mask(444, 195, ['#..', '##.', '###', '##.', '#..'], '#4f7f62');
    };
    sc.props = [
      // swing set
      { y: 192, draw(k, t) {
        k.line(48, 192, 60, 160, '#c94f4f'); k.line(72, 192, 60, 160, '#c94f4f');
        k.line(98, 192, 110, 160, '#c94f4f'); k.line(122, 192, 110, 160, '#c94f4f');
        k.r(58, 158, 54, 3, '#e06a5a');
        for (const [sx, ph] of [[74, 0], [96, 1.7]]) {
          const sw = Math.sin(t * 2 + ph) * 4;
          k.line(sx - 4, 161, sx - 4 + sw, 185, '#5a5a62'); k.line(sx + 4, 161, sx + 4 + sw, 185, '#5a5a62');
          k.r(sx - 5 + sw, 185, 11, 2, '#f2c94c');
        }
      } },
      // slide
      { y: 206, draw(k) {
        k.r(132, 172, 2, 34, '#4a9be0'); k.r(142, 172, 2, 34, '#4a9be0');
        for (let y = 176; y < 206; y += 5) k.r(132, y, 12, 1, '#4a9be0');
        k.r(130, 170, 16, 3, '#2f6fb0');
        for (let i = 0; i < 26; i++) k.r(146 + i, 172 + Math.round(i * 1.25), 3, 2, '#f2c94c');
      } },
      // parked car (parking for ~40 cars, so carpool!)
      { y: 262, draw(k) {
        const x = 10, y = 262;
        k.r(x + 2, y - 4, 52, 2, 'rgba(0,0,0,0.15)');
        k.r(x + 4, y - 18, 46, 12, '#e8806a');
        k.r(x + 12, y - 27, 28, 10, '#e8806a');
        k.r(x + 14, y - 25, 11, 7, '#bfe3f2'); k.r(x + 27, y - 25, 11, 7, '#bfe3f2');
        k.r(x + 4, y - 12, 46, 1, '#c9604e');
        k.r(x + 48, y - 16, 3, 3, '#fff3b0');
        k.ell(x + 15, y - 6, 4, 4, '#2b2030'); k.ell(x + 40, y - 6, 4, 4, '#2b2030');
        k.p(x + 15, y - 6, '#9a9aa2'); k.p(x + 40, y - 6, '#9a9aa2');
        k.r(x + 22, y - 32, 10, 5, '#ffffff'); k.text('JUST', x + 11, y - 15, '#fff6ee');
      } },
      benchProp(200, 206, 16),
      benchProp(368, 206, 16),
      // planters by the door
      { y: 190, draw(k) { for (const x of [250, 316]) { k.r(x - 4, 182, 9, 8, '#c9704a'); k.r(x - 5, 182, 11, 2, '#b05a3a'); k.ell(x, 178, 6, 5, '#4f8a55'); k.p(x - 2, 175, '#f4a6b8'); k.p(x + 2, 177, '#ffffff'); k.p(x, 174, '#f7d26a'); } } },
    ];
    sc.seats = [
      { x: 192, y: 206, kind: 'bench' }, { x: 208, y: 206, kind: 'bench' },
      { x: 360, y: 206, kind: 'bench' }, { x: 376, y: 206, kind: 'bench' },
    ];
    sc.walk = { x0: 8, x1: 472, y0: 196, y1: 264 };
    sc.blockers = [{ x0: 4, x1: 66, y0: 236, y1: 270 }, { x0: 128, x1: 176, y0: 168, y1: 208 }];
    sc.exits = { R: 232 };
    sc.spots = { door: { x0: 266, x1: 300, y0: 196, y1: 204 }, play: { x0: 50, x1: 120, y0: 196, y1: 210 } };
    sc.weights = [['wander', 3], ['seat:bench', 3], ['talk', 3], ['wave', 1], ['photo', 1], ['travel', 4], ['idle', 1], ['play', 1]];
    let leaves = [];
    sc.fg = (k, t, dt) => {
      // string lights from the trees to the eaves
      const strand = (x0, y0, x1, y1, sag, ph) => {
        for (let i = 0; i <= 24; i++) {
          const f = i / 24, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f + Math.sin(Math.PI * f) * sag;
          k.p(x, y, '#3e3030');
          if (i % 3 === 0) { const on = Math.sin(t * 2.2 + i + ph) > -0.6; k.p(x, y + 1, on ? '#ffe28a' : '#c9a85a'); if (on) k.p(x, y + 2, '#fff6c8', 0.6); }
        }
      };
      strand(30, 112, bx0, 96, 10, 0);
      strand(bx1, 96, 452, 112, 10, 2);
      if (leaves.length < 14 && rnd() < dt * 3) leaves.push({ x: between(0, VW), y: -4, vx: between(-6, 6), vy: between(8, 16), c: pick(['#9a5236', '#3f7356', '#b06a3a']), ph: rnd() * 6 });
      leaves = leaves.filter((l) => (l.y += l.vy * dt) < 268);
      for (const l of leaves) k.p(l.x + l.vx * Math.sin(t + l.ph), l.y, l.c);
    };
    return sc;
  }

  function sceneLawn() {
    const sc = { id: 'lawn', name: 'Ceremony Lawn', sub: 'The bluff · views of the Bay & Mt. Tam' };
    const ARCH = 240, ARCH_Y = 184;
    sc.bg = (k) => {
      k.grad(0, 118, ['#a7d8f0', '#cbe8f2', '#f6e8da']);
      cloud(k, 120, 28, 40); cloud(k, 340, 18, 30);
      // Mt Tam on the left, headlands on the right
      for (let x = 0; x < VW; x++) {
        const tam = 60 + Math.abs(x - 96) * 0.5 + 4 * Math.sin(x / 9);
        const head = 100 + Math.abs(x - 330) * 0.12 + 3 * Math.sin(x / 13);
        const y = Math.round(Math.min(tam, head, 112));
        k.r(x, y, 1, 118 - y, '#9db8a8');
        k.p(x, y, '#b6cfbf');
      }
      // the bay
      k.r(0, 112, VW, 16, '#7fb7d6');
      for (let i = 0; i < 70; i++) k.hl(hash(i, 0, 3) % VW, (hash(i, 0, 3) % VW) + 2 + (i % 3), 113 + (hash(i, 1, 3) % 14), '#a8d4ea');
      // tiny city + bridge
      for (let i = 0; i < 12; i++) { const h = 4 + (hash(i, 2, 6) % 9); k.r(302 + i * 5, 112 - h, 4, h, i % 2 ? '#b7c4cf' : '#c7d2db'); }
      for (const tx of [396, 446]) { k.r(tx, 90, 3, 26, '#c8442f'); k.r(tx - 1, 96, 5, 1, '#c8442f'); k.r(tx - 1, 104, 5, 1, '#c8442f'); }
      k.r(370, 109, 110, 2, '#c8442f');
      for (let x = 370; x <= 480; x++) {
        let y;
        if (x < 396) y = 90 + ((396 - x) / 26) * 18;
        else if (x > 446) y = 90 + ((x - 446) / 34) * 18;
        else { const f = (x - 396) / 50; y = 90 + 16 * 4 * f * (1 - f); }
        k.p(x, Math.min(108, Math.round(y)), '#d65a44');
      }
      // hedge, lawn with mowing stripes
      grass(k, 126, VH, '#93c97a', 7);
      for (let x = 0; x < VW; x += 32) k.r(x, 140, 16, VH - 140, '#9ccf83', 0.55);
      for (let x = 0; x < VW; x++) { const h = 10 + (hash(x >> 2, 0, 4) % 4); k.r(x, 140 - h, 1, h, '#4f8a55'); if (hash(x, 1, 4) % 9 === 0) k.p(x, 141 - h, '#62a066'); }
      flowers(k, 0, VW, 128, 140, 9, ['#f4a6b8', '#ffffff', '#f7d26a', '#c9a6f0']);
      redwood(k, 14, 168, 200, 24, 'near');
      redwood(k, 470, 166, 196, 24, 'near');
      // aisle runner
      for (let y = ARCH_Y - 2; y < VH; y++) {
        const f = (y - ARCH_Y) / (VH - ARCH_Y), hw = Math.round(8 + f * 10);
        k.r(ARCH - hw, y, hw * 2, 1, '#f7efe2');
        k.p(ARCH - hw, y, '#e6d8c2'); k.p(ARCH + hw - 1, y, '#e6d8c2');
      }
      for (let i = 0; i < 60; i++) { const y = ARCH_Y + (hash(i, 0, 11) % (VH - ARCH_Y)); const hw = 8 + ((y - ARCH_Y) / (VH - ARCH_Y)) * 10; k.p(ARCH - hw + 1 + (hash(i, 1, 11) % (hw * 2 - 2)), y, pick(['#f4a6b8', '#f7c9c0', '#e8474c'])); }
      // flower urns at the arch
      for (const x of [206, 274]) { k.r(x - 4, ARCH_Y - 10, 9, 10, '#efe6d4'); k.r(x - 5, ARCH_Y - 11, 11, 2, '#d8cdb8'); k.ell(x, ARCH_Y - 15, 8, 6, '#4f8a55'); flowers(k, x - 7, x + 7, ARCH_Y - 20, ARCH_Y - 11, x, ['#ffffff', '#f4a6b8', '#f7c9c0']); }
    };
    sc.props = [
      { y: ARCH_Y, draw(k) {
        const L = ARCH - 22, R = ARCH + 19;
        k.r(L, ARCH_Y - 54, 3, 54, '#a87348'); k.r(R, ARCH_Y - 54, 3, 54, '#a87348');
        k.r(L, ARCH_Y - 54, 1, 54, '#c08a5a'); k.r(R, ARCH_Y - 54, 1, 54, '#c08a5a');
        // arched top
        for (let a = 0; a <= 40; a++) {
          const th = Math.PI * (a / 40);
          const x = ARCH - Math.cos(th) * 21, y = ARCH_Y - 54 - Math.sin(th) * 16;
          k.r(x - 1, y - 1, 3, 3, '#a87348');
        }
        // greenery + flowers draped over the arch and down the left post
        for (let i = 0; i < 70; i++) {
          const th = Math.PI * ((hash(i, 0, 2) % 100) / 100);
          const x = ARCH - Math.cos(th) * 21 + (hash(i, 1, 2) % 5) - 2, y = ARCH_Y - 54 - Math.sin(th) * 16 + (hash(i, 2, 2) % 5) - 2;
          k.p(x, y, i % 3 ? '#4f8a55' : '#62a066');
        }
        for (let i = 0; i < 26; i++) {
          const th = Math.PI * (0.05 + 0.6 * (hash(i, 3, 2) % 100) / 100);
          const x = ARCH - Math.cos(th) * 21, y = ARCH_Y - 54 - Math.sin(th) * 16;
          const c = pick(['#f4a6b8', '#ffffff', '#f7c9c0', '#e88aa0']);
          k.r(x - 1, y, 3, 1, c); k.r(x, y - 1, 1, 3, c); k.p(x, y, '#fff3b0');
        }
        for (let y = ARCH_Y - 50; y < ARCH_Y - 12; y += 3) { k.p(L + 3, y, '#4f8a55'); k.p(L - 1, y + 1, '#62a066'); if (y % 9 === 0) k.p(L + 2, y + 1, '#f4a6b8'); }
        // chiffon drape
        for (let y = ARCH_Y - 60; y < ARCH_Y - 8; y++) {
          const f = (y - ARCH_Y + 60) / 52;
          k.r(R + 3 + Math.round(Math.sin(f * 3) * 2), y, 3, 1, '#ffffff', 0.75);
        }
        k.ell(R + 4, ARCH_Y - 8, 3, 2, '#ffffff', 0.75);
      } },
    ];
    sc.seats = [];
    const rows = [200, 220, 240, 260];
    for (const y of rows) {
      for (const x of [140, 162, 184, 206, 274, 296, 318, 340]) {
        sc.seats.push({ x, y, kind: 'chair' });
        sc.props.push(chairProp(x, y));
      }
    }
    sc.walk = { x0: 8, x1: 472, y0: 176, y1: 266 };
    sc.blockers = [{ x0: ARCH - 26, x1: ARCH - 16, y0: ARCH_Y - 6, y1: ARCH_Y + 2 }, { x0: ARCH + 16, x1: ARCH + 26, y0: ARCH_Y - 6, y1: ARCH_Y + 2 }];
    sc.exits = { L: 232, R: 232 };
    sc.spots = { arch: { x0: ARCH - 12, x1: ARCH + 12, y0: ARCH_Y + 2, y1: ARCH_Y + 6 }, view: { x0: 40, x1: 440, y0: 176, y1: 186 } };
    sc.altar = [[ARCH - 8, ARCH_Y + 3], [ARCH + 8, ARCH_Y + 3]];
    sc.weights = [['seat:chair', 6], ['wander', 1], ['talk', 2], ['cry', 1], ['photo', 1], ['travel', 3], ['wave', 1], ['view', 1]];
    let petals = [];
    sc.fg = (k, t, dt) => {
      if (petals.length < 22 && rnd() < dt * 5) petals.push({ x: between(-40, VW), y: -4, vx: between(8, 18), vy: between(10, 18), c: pick(['#f4a6b8', '#ffffff', '#f7c9c0']), ph: rnd() * 6 });
      petals = petals.filter((p) => (p.x += p.vx * dt, (p.y += p.vy * dt) < 268));
      for (const p of petals) { k.p(p.x + 2 * Math.sin(t * 2 + p.ph), p.y, p.c); if (Math.sin(t * 3 + p.ph) > 0) k.p(p.x + 1 + 2 * Math.sin(t * 2 + p.ph), p.y, p.c); }
      // butterflies
      for (let i = 0; i < 2; i++) {
        const bx = 100 + i * 260 + Math.sin(t * 0.7 + i * 3) * 50, by = 160 + Math.sin(t * 1.3 + i) * 14;
        const flap = Math.sin(t * 14 + i) > 0;
        k.p(bx, by, '#2b2030');
        k.p(bx - 1, by - (flap ? 1 : 0), i ? '#f7d26a' : '#c9a6f0'); k.p(bx + 1, by - (flap ? 1 : 0), i ? '#f7d26a' : '#c9a6f0');
        if (flap) { k.p(bx - 2, by - 1, i ? '#f7d26a' : '#c9a6f0'); k.p(bx + 2, by - 1, i ? '#f7d26a' : '#c9a6f0'); }
      }
    };
    return sc;
  }

  function sceneHall() {
    const sc = { id: 'hall', name: 'The Hall', sub: 'Dinner, toasts & the dance floor' };
    const DF = { x0: 166, x1: 312, y0: 166, y1: 236 };
    sc.bg = (k) => {
      // ceiling + rafters
      k.r(0, 0, VW, 22, '#6e4a2e');
      for (let x = 10; x < VW; x += 48) { k.r(x, 0, 6, 22, '#5a3a24'); k.r(x, 0, 1, 22, '#7a5234'); }
      k.r(0, 20, VW, 4, '#4e3220');
      // knotty pine walls
      for (let x = 0; x < VW; x += 8) {
        k.r(x, 24, 8, 104, (x / 8) % 2 ? '#d3a46c' : '#c99a62');
        k.r(x, 24, 1, 104, '#a87a48');
        if (hash(x, 1, 2) % 3 === 0) { const y = 30 + (hash(x, 2, 2) % 90); k.r(x + 3, y, 2, 2, '#9a6a3e'); k.p(x + 3, y, '#b0804e'); }
      }
      k.r(0, 126, VW, 26, '#9a6a3e');
      for (let x = 0; x < VW; x += 24) k.r(x, 130, 1, 22, '#875a32');
      k.r(0, 124, VW, 3, '#7a5234');
      // doorways at both edges
      k.r(0, 62, 12, 90, '#4e3220'); windowView(k, 0, 66, 9, 86);
      k.r(468, 62, 12, 90, '#4e3220'); k.r(471, 66, 9, 86, '#f4e8cc'); k.r(471, 66, 9, 3, '#a3bea0');
      frameWin(k, 40, 40, 76, 62, '#efe6d4');
      frameWin(k, 364, 40, 76, 62, '#efe6d4');
      // bar back shelves + sign
      k.r(18, 108, 100, 3, '#5a3a24');
      for (let i = 0; i < 12; i++) { const x = 22 + i * 8; const c = ['#3f7356', '#8a4a32', '#e9b44c', '#7fb7d6'][i % 4]; k.r(x, 98, 3, 10, c); k.r(x + 1, 95, 1, 3, c); }
      k.r(42, 80, 52, 13, '#5e3a24'); k.r(44, 82, 48, 9, '#f4ead6'); k.text('CHEERS!', 54, 84, '#c8442f');
      // stone fireplace
      k.r(200, 22, 80, 130, '#9a978f');
      for (let y = 24; y < 150; y += 7) {
        for (let x = 200 + ((y / 7) % 2) * 6; x < 280; x += 12) {
          const c = ['#a9a59c', '#b8b4aa', '#8f8b83', '#9e9a91'][hash(x, y, 1) % 4];
          k.r(x + 1, y + 1, Math.min(11, 280 - x - 1), 6, c);
        }
      }
      k.r(194, 98, 92, 5, '#5e3a24'); k.r(194, 98, 92, 1, '#7a5234');
      k.ell(240, 124, 22, 14, '#2a1e1e');
      k.r(218, 124, 45, 28, '#2a1e1e');
      k.r(214, 150, 52, 4, '#7a7770');
      // mantle decor + sign
      for (const x of [204, 276]) { k.r(x, 90, 2, 8, '#fff6ee'); k.p(x, 88, '#ffb347'); k.p(x + 1, 89, '#ffe28a'); }
      k.r(222, 56, 36, 18, '#5e3a24'); k.r(224, 58, 32, 14, '#f4ead6');
      k.text('S*C', 234, 62, '#c8442f');
      k.r(212, 88, 14, 10, '#e9b44c'); k.r(214, 90, 10, 6, '#bfe3f2');
      k.r(254, 92, 10, 6, '#f4a6b8');
      // bunting
      const cols = ['#f4a6b8', '#f7d26a', '#9fd3c7', '#c9a6f0', '#ffffff'];
      for (let x = 0, i = 0; x < VW; x += 12, i++) {
        const y = 26 + Math.round(5 * Math.sin((x / VW) * Math.PI * 4));
        k.hl(x, x + 12, y, '#7a5234');
        for (let r = 0; r < 6; r++) k.hl(x + 2 + (r >> 1), x + 9 - (r >> 1), y + 1 + r, cols[i % cols.length]);
      }
      // floor planks
      for (let y = 152; y < VH; y += 6) {
        k.r(0, y, VW, 6, (y / 6) % 2 ? '#b07a45' : '#a67140');
        k.r(0, y, VW, 1, '#8e5e34');
        for (let x = hash(y, 0, 3) % 50; x < VW; x += 40 + (hash(x, y, 3) % 50)) k.r(x, y, 1, 6, '#8e5e34');
      }
      // dance floor
      for (let y = DF.y0; y < DF.y1; y += 7) for (let x = DF.x0; x < DF.x1; x += 12) k.r(x, y, 12, 7, ((x - DF.x0) / 12 + (y - DF.y0) / 7) % 2 ? '#3a3046' : '#f3e6d0');
      k.r(DF.x0 - 2, DF.y0 - 2, DF.x1 - DF.x0 + 4, 2, '#e9b44c'); k.r(DF.x0 - 2, DF.y1, DF.x1 - DF.x0 + 4, 2, '#e9b44c');
      k.r(DF.x0 - 2, DF.y0, 2, DF.y1 - DF.y0, '#e9b44c'); k.r(DF.x1, DF.y0, 2, DF.y1 - DF.y0, '#e9b44c');
    };
    sc.under = (k, t) => {
      // fire
      for (let i = 0; i < 14; i++) {
        const x = 226 + i * 2, h = 6 + Math.round(5 * Math.abs(Math.sin(t * 6 + i * 1.7)));
        k.r(x, 150 - h, 2, h, i % 3 ? '#f39a3c' : '#e8474c');
        k.r(x, 150 - Math.round(h * 0.5), 2, Math.round(h * 0.5), '#ffd76a');
      }
      k.r(222, 148, 36, 3, '#6e4a2e');
      // disco light spots on the dance floor
      const cols = ['#ff7eb6', '#7ee0ff', '#fff07e', '#b48cff'];
      for (let i = 0; i < 8; i++) {
        const x = DF.x0 + 10 + ((Math.sin(t * 0.8 + i * 2.1) + 1) / 2) * (DF.x1 - DF.x0 - 20);
        const y = DF.y0 + 6 + ((Math.cos(t * 0.6 + i * 1.3) + 1) / 2) * (DF.y1 - DF.y0 - 12);
        k.ell(x, y, 5, 2, cols[i % 4], 0.35);
      }
    };
    sc.props = [
      { y: 182, draw(k) {
        k.r(12, 158, 108, 4, '#3e2a1e');
        k.r(14, 162, 104, 22, '#6e4a2e');
        for (let x = 18; x < 116; x += 20) { k.r(x, 165, 16, 16, '#7a5234'); k.r(x, 165, 16, 1, '#8e6040'); }
        for (let i = 0; i < 4; i++) { const x = 30 + i * 9; k.r(x, 148, 2, 10, '#c9cdd2'); k.r(x - 1, 146, 4, 3, ['#e9b44c', '#3f7356', '#c8442f', '#7fb7d6'][i]); }
        k.r(78, 150, 6, 8, '#f39a3c'); k.r(78, 148, 6, 2, '#ffffff');
        k.r(92, 151, 10, 7, '#c9cdd2'); for (let i = 0; i < 3; i++) k.r(93 + i * 3, 147, 2, 4, ['#3f7356', '#8a4a32', '#e9b44c'][i]);
      } },
    ];
    sc.seats = [];
    for (const [x, y] of [[372, 196], [438, 228], [356, 252], [92, 238]]) {
      sc.props.push(tableProp(x, y));
      for (const s of [{ x: x - 21, y: y + 1, ap: [x - 32, y + 4] }, { x: x + 21, y: y + 1, ap: [x + 32, y + 4] }, { x, y: y - 10, ap: [x - 26, y - 10] }]) {
        if (s.x > 466 || s.ap[0] > 470) { s.x = Math.min(s.x, 462); s.ap = [s.x, y + 8]; }
        s.kind = 'table';
        sc.seats.push(s);
        sc.props.push(chairProp(s.x, s.y));
      }
    }
    sc.walk = { x0: 8, x1: 472, y0: 164, y1: 266 };
    sc.blockers = [{ x0: 10, x1: 122, y0: 150, y1: 188 }];
    for (const [x, y] of [[372, 196], [438, 228], [356, 252], [92, 238]]) sc.blockers.push({ x0: x - 16, x1: x + 16, y0: y - 6, y1: y + 2 });
    sc.exits = { L: 222, R: 214 };
    sc.spots = { bar: { x0: 22, x1: 112, y0: 192, y1: 198 }, dance: DF, fire: { x0: 214, x1: 266, y0: 160, y1: 166 } };
    sc.weights = [['dance', 5], ['seat:table', 4], ['bar', 3], ['talk', 2], ['travel', 3], ['toast', 1]];
    sc.fg = (k, t) => {
      // disco ball
      k.vl(240, 24, 33, '#3e3030');
      k.ell(240, 39, 6, 6, (y) => (y % 2 ? '#c9cdd2' : '#e8ebef'));
      for (let i = 0; i < 6; i++) { const a = t * 1.5 + i; const x = 240 + Math.round(Math.cos(a) * 4); if (Math.sin(a) > 0) k.p(x, 37 + (i % 4), '#ffffff'); }
      for (let i = 0; i < 5; i++) {
        const a = t * 0.9 + i * 1.256;
        const x = 240 + Math.cos(a) * 160, y = 70 + Math.sin(a * 1.3) * 34;
        if (x > 0 && x < VW) k.mask(Math.round(x) - 1, Math.round(y) - 1, GLYPH.spark, ['#ff7eb6', '#7ee0ff', '#fff07e', '#b48cff', '#ffffff'][i], 0.55);
      }
    };
    return sc;
  }

  function sceneKitchen() {
    const sc = { id: 'kitchen', name: 'The Kitchen', sub: 'Pro stove, two ovens, two sinks & an island of snacks' };
    const IS = { x0: 190, x1: 330, top: 196, base: 224 };
    sc.bg = (k) => {
      k.r(0, 0, VW, 152, '#f4e8cc');
      for (let x = 0; x < VW; x += 16) k.r(x, 0, 1, 152, '#efe1c0');
      // doorway to the hall
      k.r(0, 58, 12, 94, '#7a5234'); k.r(0, 62, 9, 90, '#c99a62'); for (let x = 0; x < 9; x += 4) k.r(x, 62, 1, 90, '#a87a48');
      // upper cabinets
      for (const [x0, x1] of [[96, 288], [392, 472]]) {
        k.r(x0, 12, x1 - x0, 48, '#8aa887');
        for (let x = x0 + 2; x < x1 - 2; x += 24) { k.r(x, 14, 22, 44, '#a3bea0'); k.r(x + 2, 16, 18, 40, '#b2cbaf'); k.r(x + 2, 16, 18, 1, '#c4d9c1'); k.r(x + (x % 48 < 24 ? 18 : 3), 44, 1, 6, '#c9a54a'); }
      }
      // window over the sinks
      frameWin(k, 300, 20, 80, 56, '#ffffff');
      k.r(296, 18, 88, 4, '#f4a6b8'); for (let x = 296; x < 384; x += 6) k.r(x, 22, 3, 3, '#f4a6b8');
      // backsplash
      for (let y = 78; y < 118; y += 5) for (let x = ((y / 5) % 2) * 5; x < VW; x += 10) {
        k.r(x, y, 9, 4, hash(x, y, 4) % 11 === 0 ? '#9fc7d9' : '#fbfbf7');
        k.r(x, y + 4, 10, 1, '#dcdad0');
      }
      // pot rack with copper pots
      k.r(206, 26, 104, 2, '#4a4a52');
      for (let i = 0; i < 6; i++) { const x = 214 + i * 16, s = 4 + (i % 3); k.vl(x, 28, 32, '#4a4a52'); k.ell(x, 36 + s, s + 1, s, '#c87a4a'); k.hl(x - s, x + s, 36, '#e09a68'); }
      // range hood + pro stove
      for (let r = 0; r < 26; r++) { const w = 26 + r * 0.9; k.r(177 - w, 46 + r, w * 2, 1, r % 6 === 0 ? '#b3b8be' : '#c9cdd2'); }
      k.r(140, 72, 74, 4, '#b3b8be');
      k.r(138, 110, 78, 42, '#c9cdd2');
      k.r(138, 110, 78, 5, '#b3b8be');
      k.r(140, 115, 74, 3, '#3a3a40');
      for (let i = 0; i < 6; i++) k.r(143 + i * 12, 114, 8, 2, '#2a2a30');
      for (let i = 0; i < 8; i++) k.r(143 + i * 9, 120, 3, 3, '#c8442f');
      for (const ox of [141, 178]) {
        k.r(ox, 126, 35, 24, '#b9bec4');
        k.r(ox + 3, 131, 29, 13, '#3a3a40');
        k.r(ox + 4, 132, 27, 11, '#4a3a38');
        k.r(ox + 5, 138, 25, 4, '#8a4a32', 0.6);
        k.r(ox + 3, 127, 29, 2, '#e8ebef');
      }
      // pot on the stove
      k.r(150, 103, 16, 9, '#7a7f88'); k.r(148, 102, 20, 2, '#9aa0a8'); k.r(146, 105, 3, 2, '#4a4a52'); k.r(167, 105, 3, 2, '#4a4a52');
      k.r(186, 108, 14, 4, '#2a2a30'); k.r(200, 109, 8, 1, '#2a2a30');
      // counters, lower cabinets, sinks
      for (const [x0, x1] of [[90, 138], [216, 472]]) {
        k.r(x0, 118, x1 - x0, 6, '#c89a5e'); k.r(x0, 118, x1 - x0, 1, '#dcb07a');
        k.r(x0, 124, x1 - x0, 28, '#8aa887');
        for (let x = x0 + 2; x < x1 - 2; x += 22) { k.r(x, 126, 20, 24, '#a3bea0'); k.r(x + 9, 129, 2, 1, '#c9a54a'); }
      }
      for (const sx of [306, 346]) { k.r(sx, 118, 30, 4, '#8f949b'); k.r(sx + 2, 118, 26, 2, '#5f646b'); k.r(sx + 14, 104, 2, 14, '#c9cdd2'); k.r(sx + 10, 102, 8, 2, '#c9cdd2'); k.r(sx + 10, 104, 2, 3, '#c9cdd2'); }
      // goodies on the counter
      k.r(420, 108, 10, 10, '#f4a6b8'); k.r(422, 106, 6, 2, '#ffffff');
      k.r(440, 110, 18, 8, '#e9b44c'); k.ell(449, 108, 9, 3, '#f4d28a');
      k.r(240, 106, 6, 12, '#4a6fa5'); k.r(250, 108, 6, 10, '#c8442f'); k.r(260, 104, 4, 14, '#3f7356');
      // fridge
      k.r(22, 26, 60, 126, '#b9bec4'); k.r(24, 28, 56, 122, '#d3d7dc'); k.r(51, 28, 2, 76, '#b9bec4'); k.r(24, 104, 56, 2, '#b9bec4');
      k.r(46, 48, 2, 26, '#8f949b'); k.r(56, 48, 2, 26, '#8f949b'); k.r(30, 108, 44, 2, '#8f949b');
      k.mask(30, 36, GLYPH.heart, '#f4a6b8'); k.mask(64, 40, GLYPH.spark, '#f7d26a'); k.r(32, 64, 10, 12, '#ffffff'); k.r(33, 65, 8, 8, '#9fd3c7');
      k.r(60, 80, 14, 10, '#fff6ee'); k.text('IPA', 61, 82, '#c8442f');
      // tiled floor
      for (let y = 152; y < VH; y += 8) for (let x = 0; x < VW; x += 12) k.r(x, y, 12, 8, ((x / 12) + (y - 152) / 8) % 2 ? '#d98c6a' : '#f3e6d0');
      k.r(0, 152, VW, 2, '#b9a888');
    };
    sc.under = (k, t) => {
      for (let i = 0; i < 6; i++) if (i !== 1 && i !== 4) for (let j = 0; j < 3; j++) if (Math.sin(t * 9 + i * 2 + j) > -0.3) k.p(144 + i * 12 + j * 3, 113, j === 1 ? '#ffd76a' : '#5aa0f0');
    };
    let steam = [];
    sc.fg = (k, t, dt) => {
      if (steam.length < 10 && rnd() < dt * 4) steam.push({ x: between(151, 165), y: 100, life: 0 });
      steam = steam.filter((s) => (s.life += dt) < 2.2);
      for (const s of steam) k.p(s.x + Math.sin(s.life * 3 + s.x) * 2, s.y - s.life * 14, '#ffffff', 0.7 - s.life * 0.3);
    };
    sc.props = [
      { y: IS.base, draw(k) {
        k.r(IS.x0, IS.top, IS.x1 - IS.x0, 5, '#c89a5e'); k.r(IS.x0, IS.top, IS.x1 - IS.x0, 1, '#dcb07a');
        k.r(IS.x0 + 2, IS.top + 5, IS.x1 - IS.x0 - 4, IS.base - IS.top - 5, '#8aa887');
        for (let x = IS.x0 + 4; x < IS.x1 - 6; x += 22) { k.r(x, IS.top + 7, 20, IS.base - IS.top - 9, '#a3bea0'); k.r(x + 9, IS.top + 10, 2, 1, '#c9a54a'); }
        // wedding cake
        const cx = 260;
        k.r(cx - 12, IS.top - 8, 24, 8, '#ffffff'); k.r(cx - 9, IS.top - 15, 18, 7, '#fffaf2'); k.r(cx - 6, IS.top - 21, 12, 6, '#ffffff');
        for (const [y, w] of [[IS.top - 8, 12], [IS.top - 15, 9], [IS.top - 21, 6]]) { k.hl(cx - w, cx + w - 1, y + 1, '#f7c9c0'); for (let x = cx - w + 1; x < cx + w; x += 3) k.p(x, y + 2, '#f4a6b8'); }
        k.r(cx - 14, IS.top - 1, 28, 1, '#e6d8c2');
        k.mask(cx - 2, IS.top - 25, GLYPH.sheart, '#e8474c');
        // tacos, pizza, veggies, beer bucket
        k.ell(212, IS.top - 2, 12, 2, '#ffffff');
        for (let i = 0; i < 3; i++) { const x = 204 + i * 7; k.ell(x, IS.top - 4, 3, 2, '#f2c94c'); k.p(x, IS.top - 6, '#6cc46a'); k.p(x + 1, IS.top - 5, '#e8474c'); }
        k.ell(300, IS.top - 2, 10, 2, '#e9b44c'); k.ell(300, IS.top - 3, 8, 2, '#f2c94c'); k.p(296, IS.top - 3, '#c8442f'); k.p(303, IS.top - 3, '#c8442f'); k.p(300, IS.top - 4, '#c8442f');
        k.r(316, IS.top - 9, 12, 9, '#c9cdd2'); k.r(316, IS.top - 9, 12, 1, '#e8ebef');
        for (let i = 0; i < 3; i++) { k.r(318 + i * 3, IS.top - 14, 2, 6, ['#8a5a2a', '#3f7356', '#8a5a2a'][i]); k.p(318 + i * 3, IS.top - 15, '#e9b44c'); }
        k.r(234, IS.top - 7, 4, 7, '#7a1f3a'); k.r(235, IS.top - 10, 2, 3, '#7a1f3a');
      } },
    ];
    sc.seats = [];
    sc.walk = { x0: 8, x1: 472, y0: 162, y1: 266 };
    sc.blockers = [{ x0: IS.x0 - 4, x1: IS.x1 + 4, y0: IS.top - 4, y1: IS.base + 2 }];
    sc.exits = { L: 214 };
    sc.spots = {
      fridge: { x0: 40, x1: 64, y0: 164, y1: 170 }, stove: { x0: 162, x1: 192, y0: 164, y1: 168 },
      sink: { x0: 316, x1: 366, y0: 164, y1: 168 }, islandFront: { x0: 200, x1: 320, y0: 232, y1: 240 },
      islandBack: { x0: 200, x1: 320, y0: 182, y1: 186 },
    };
    sc.weights = [['island', 4], ['fridge', 3], ['cook', 1], ['dishes', 1], ['talk', 2], ['travel', 3]];
    return sc;
  }

  const SCENES = [sceneOutside, sceneLawn, sceneHall, sceneKitchen];

  // ---------- agents ----------
  const DRINKS = [3, 3, 3, 4, 5, 6, 7];
  const FOODS = [13, 14, 25, 22, 20, 13];
  const isDrink = (i) => i >= 3 && i <= 7;

  function actPose(act, t, item) {
    switch (act) {
      case 'drink': { const sip = t % 4.5 > 3.4; return { item, armR: sip ? 'mouth' : 'hold' }; }
      case 'eat': { const bite = t % 3 > 2.1; return { item, armR: bite ? 'mouth' : 'hold', mouth: bite ? 'oh' : t % 3 < 0.9 ? 'talk' : null, frame: Math.floor(t * 6) }; }
      case 'cry': return { item: 16, armL: 'eye', armR: 'hold', tears: true, frame: Math.floor(t * 3) };
      case 'dance': {
        const f = Math.floor(t * 2.6) % 4;
        const arms = [['up', 'up'], ['out', 'out'], ['wave', 'wave'], ['hip', 'up']][f];
        return { armL: arms[0], armR: arms[1], bob: f % 2, legs: 'walk', frame: f, item: 0 };
      }
      case 'wave': return { armR: 'wave', frame: Math.floor(t * 4), item: 0 };
      case 'sleep': return { eyes: 'closed', bob: Math.floor(t / 1.3) % 2, item: 0 };
      case 'photo': return { item: 10, armR: 'mouth', armL: 'hold' };
      case 'cook': return { armL: 'out', armR: 'out', frame: Math.floor(t * 3), item: 0 };
      case 'toast': { const up = t % 5 < 2.5; return { item, armR: up ? 'up' : 'hold', mouth: up ? 'oh' : null }; }
      case 'play': return { armL: 'up', armR: 'up', bob: Math.floor(t * 3) % 2, legs: 'walk', frame: Math.floor(t * 5) % 4, item: 0 };
      case 'vows': return { blush: true, item: 0, armR: 'hold' };
      default: return {};
    }
  }

  function Agent(sim, data) {
    this.sim = sim;
    this.id = data.id;
    this.name = data.name || 'Guest';
    this.look = Array.isArray(data.look) ? S.decode(data.look) : S.normalize(data.look);
    this.lines = (data.lines || []).map((l) => String(l).trim()).filter(Boolean);
    this.host = !!data.host;
    this.mine = !!data.mine;
    this.li = Math.floor(rnd() * Math.max(1, this.lines.length));
    this.plan = [];
    this.step = null;
    this.t = rnd() * 10;
    this.walkClock = 0;
    this.blinkT = between(1, 5);
    this.chatT = between(2, 20);
    this.talking = 0;
    this.lookDir = 0;
    this.cache = new Map();
    this.emitT = 0;
    this.speed = between(20, 28);
    this.pet = this.look.pet ? { x: 0, y: 0, f: 0, flip: false, moving: false, clock: 0, frames: [S.renderPet(this.look.pet, 0), S.renderPet(this.look.pet, 1)] } : null;
  }
  const AP = Agent.prototype;
  AP.nextLine = function () { return this.lines.length ? this.lines[this.li++ % this.lines.length] : null; };
  AP.sprite = function (pose) {
    const key = [pose.legs, pose.armL, pose.armR, pose.eyes, pose.mouth, pose.tears ? 1 : 0, pose.look, pose.bob, pose.item, pose.frame, pose.blush ? 1 : 0].join('|');
    let c = this.cache.get(key);
    if (!c) {
      if (this.cache.size > 90) this.cache.clear();
      c = S.render(this.look, pose);
      this.cache.set(key, c);
    }
    return c;
  };
  AP.place = function (scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    if (this.pet) { this.pet.x = x - 14; this.pet.y = y + 3; }
  };
  AP.sitting = function () { return this.step && this.step.k === 'sit' && this.step.seated; };
  AP.busy = function () { return this.step && (this.step.k === 'sit' || this.step.k === 'exit' || this.step.locked); };

  AP.pose = function () {
    const s = this.step;
    let p = {};
    if (s && s.k === 'walk') p = { legs: 'walk', frame: Math.floor(this.walkClock * 7) % 4 };
    else if (s && (s.k === 'act' || s.k === 'sit')) p = actPose(s.act, s.t || 0, s.item);
    if (s && s.k === 'sit' && s.seated) p.legs = 'sit';
    if (this.talking > 0 && !p.mouth) { p.mouth = 'talk'; p.frame = Math.floor(this.t * 6) % 2; }
    if (this.blinkT < 0 && p.eyes !== 'closed') p.eyes = 'closed';
    p.look = this.lookDir;
    if (p.legs === 'walk' && p.frame == null) p.frame = 0;
    return p;
  };

  AP.headY = function () { return this.y - (this.sitting() ? 34 : 48 + (S.BODIES[this.look.body].leg - 7)); };

  AP.update = function (dt) {
    this.t += dt;
    this.blinkT -= dt;
    if (this.blinkT < -0.14) this.blinkT = between(2, 6);
    if (this.talking > 0) this.talking -= dt;
    if (!this.step) this.advance();
    const s = this.step;
    if (!s) return;
    if (s.k === 'walk') {
      const tgt = s.pts[0];
      if (!tgt) { this.advance(); return; }
      const dx = tgt[0] - this.x, dy = tgt[1] - this.y, d = Math.hypot(dx, dy);
      const sp = this.speed * dt;
      this.walkClock += dt;
      if (Math.abs(dx) > 0.5) this.lookDir = dx > 0 ? 1 : -1;
      if (d <= sp) { this.x = tgt[0]; this.y = tgt[1]; s.pts.shift(); if (!s.pts.length) this.advance(); }
      else { this.x += (dx / d) * sp; this.y += (dy / d) * sp; }
    } else if (s.k === 'act' || s.k === 'sit') {
      s.t += dt;
      if (s.face) this.lookDir = Math.abs(s.face.x - this.x) < 3 ? 0 : s.face.x > this.x ? 1 : -1;
      else if (s.t > 0.4) this.lookDir = 0;
      this.emitT -= dt;
      if (this.emitT <= 0 && this.scene === this.sim.cur) {
        if (s.act === 'sleep') { this.sim.emit(this.x + 6, this.headY() - 2, 'z', '#7a8aa8'); this.emitT = 1.4; }
        else if (s.act === 'dance' && rnd() < 0.5) { this.sim.emit(this.x + (rnd() < 0.5 ? -9 : 7), this.headY(), 'note', pick(['#c8442f', '#4a6fa5', '#9a6ad8'])); this.emitT = 1.3; }
        else if (s.act === 'vows' || (s.act === 'cry' && rnd() < 0.3)) { this.sim.emit(this.x + between(-8, 6), this.headY() - 2, 'heart', '#e8474c'); this.emitT = 1.1; }
        else this.emitT = 1;
      }
      if (s.t >= s.dur) this.advance();
    }
    if (s.sayAt != null && s.t >= s.sayAt) { s.sayAt = null; this.sim.say(this, this.nextLine()); }
    this.chatT -= dt;
    if (this.chatT <= 0) {
      this.chatT = between(14, 34) * (this.sim.crowd(this.scene) > 14 ? 1.6 : 1);
      if (this.scene === this.sim.cur && rnd() < 0.8) this.sim.say(this, this.nextLine());
    }
    this.updatePet(dt);
  };

  AP.updatePet = function (dt) {
    const p = this.pet;
    if (!p) return;
    const side = this.lookDir > 0 ? -1 : 1;
    const tx = this.x + side * 13, ty = this.y + 3;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    p.moving = d > 3;
    if (d > 60) { p.x = tx; p.y = ty; }
    else if (p.moving) {
      const sp = Math.min(d, Math.max(20, d * 1.5) * dt);
      p.x += (dx / d) * sp;
      p.y += (dy / d) * sp;
      p.flip = dx < 0;
      p.clock += dt;
    }
    p.f = p.moving ? Math.floor(p.clock * 8) % 2 : 0;
  };

  AP.advance = function () {
    if (this.step && this.step.k === 'sit' && this.step.seat) {
      const seat = this.step.seat;
      seat.taken = null;
      if (seat.ap) { this.x = seat.ap[0]; this.y = seat.ap[1]; } else this.y = seat.y + 3;
    }
    this.step = this.plan.shift() || null;
    if (!this.step) { this.decide(); this.step = this.plan.shift() || null; }
    const s = this.step;
    if (!s) return;
    s.t = 0;
    if (s.k === 'walk') s.pts = s.direct ? [s.to.slice()] : this.sim.route(this.scene, [this.x, this.y], s.to);
    if (s.k === 'sit') { this.x = s.seat.x; this.y = s.seat.y; s.seated = true; }
    if (s.k === 'exit') { this.sim.changeScene(this, s.side); this.step = null; }
    if (s.say) this.sim.say(this, s.say === true ? this.nextLine() : s.say);
  };

  AP.decide = function () {
    const sim = this.sim, sc = sim.scenes[this.scene];
    let w = sc.weights.slice();
    const crowd = sim.crowd(this.scene), avg = sim.agents.length / sim.scenes.length;
    if (crowd > avg * 1.3) w = w.map(([k, v]) => [k, k === 'travel' ? v * 3 : v]);
    if (this.host) {
      w = w.map(([k, v]) => [k, k === 'talk' || k === 'wave' ? v * 2.5 : k.startsWith('seat') ? v * 0.3 : v]);
      if (sc.altar) w.push(['vows', 3]);
    }
    const kind = wpick(w);
    const P = this.plan;
    const walk = (to, extra) => P.push(Object.assign({ k: 'walk', to }, extra));
    const act = (a, dur, extra) => P.push(Object.assign({ k: 'act', act: a, dur }, extra));
    const myDrink = isDrink(this.look.item) ? this.look.item : pick(DRINKS);
    const inSpot = (name) => sim.randIn(sc.spots[name]);
    if (kind.startsWith('seat:')) {
      const seats = sc.seats.filter((s) => !s.taken && s.kind === kind.slice(5));
      if (!seats.length) { walk(sim.randomPoint(this.scene)); act('idle', between(2, 5)); return; }
      const seat = pick(seats);
      seat.taken = this;
      if (seat.ap) walk(seat.ap.slice());
      else walk([seat.x, seat.y + 3]);
      const sub = seat.kind === 'chair' ? wpick([['idle', 4], ['cry', 2], ['sleep', 1], ['wave', 1]])
        : seat.kind === 'table' ? wpick([['eat', 4], ['drink', 3], ['idle', 2], ['sleep', 1], ['toast', 1]])
          : wpick([['idle', 3], ['sleep', 3], ['drink', 2]]);
      P.push({ k: 'sit', seat, act: sub, dur: between(9, 22), item: sub === 'eat' ? pick(FOODS) : myDrink, locked: true });
      return;
    }
    switch (kind) {
      case 'wander': walk(sim.randomPoint(this.scene)); act('idle', between(1, 4)); break;
      case 'idle': act('idle', between(2, 5)); break;
      case 'wave': act('wave', between(2, 3.5), { say: rnd() < 0.4 }); break;
      case 'photo': walk(sim.randomPoint(this.scene)); act('photo', between(2.5, 4)); break;
      case 'cry': act('cry', between(4, 7)); break;
      case 'view': walk(inSpot('view')); act('idle', between(3, 6)); break;
      case 'play': walk(inSpot('play')); act('play', between(3, 6)); break;
      case 'dance': walk(inSpot('dance')); act('dance', between(6, 14)); break;
      case 'bar': walk(inSpot('bar')); act('drink', between(6, 12), { item: myDrink }); break;
      case 'toast': act('toast', between(5, 8), { item: myDrink, say: rnd() < 0.5 }); break;
      case 'fridge': walk(inSpot('fridge')); act('drink', between(6, 12), { item: 3 }); break;
      case 'cook': walk(inSpot('stove')); act('cook', between(4, 8)); break;
      case 'dishes': walk(inSpot('sink')); act('cook', between(3, 6)); break;
      case 'island': walk(inSpot(rnd() < 0.5 ? 'islandFront' : 'islandBack')); act('eat', between(6, 12), { item: pick(FOODS) }); break;
      case 'vows': {
        const other = sim.agents.find((a) => a.host && a !== this);
        const spot = sc.altar[other && other.altarSide === 0 ? 1 : 0];
        this.altarSide = sc.altar.indexOf(spot);
        walk(spot.slice());
        act('vows', between(6, 10), { face: other || null });
        break;
      }
      case 'travel': {
        const sides = [];
        if (sc.exits.L != null) sides.push(-1);
        if (sc.exits.R != null) sides.push(1);
        const side = pick(sides);
        const ey = side < 0 ? sc.exits.L : sc.exits.R;
        walk([side < 0 ? 4 : VW - 4, ey + between(-6, 6)]);
        walk([side < 0 ? -14 : VW + 14, ey], { direct: true });
        P.push({ k: 'exit', side });
        break;
      }
      case 'talk': {
        const others = sim.agents.filter((a) => a !== this && a.scene === this.scene && !a.busy() && Math.abs(a.x - this.x) < 180);
        if (!others.length) { walk(sim.randomPoint(this.scene)); act('idle', between(1, 3)); break; }
        const b = pick(others);
        const side = b.x > this.x ? -1 : 1;
        const meet = [clamp(b.x + side * 20, sc.walk.x0, sc.walk.x1), b.y];
        const walkT = Math.hypot(meet[0] - this.x, meet[1] - this.y) / this.speed;
        b.plan = [];
        b.step = { k: 'act', act: 'idle', dur: walkT + 9, t: 0, face: this, locked: true, sayAt: walkT + 3.4 };
        walk(meet);
        act('idle', 8, { face: b, say: true });
        break;
      }
      default: act('idle', 2);
    }
  };

  // ---------- the sim ----------
  function Sim(el, opts) {
    this.opts = opts || {};
    this.scenes = SCENES.map((f) => f());
    this.cur = this.opts.start != null ? this.opts.start : 1;
    this.agents = [];
    this.parts = [];
    this.bubbles = [];
    this.time = 0;
    this.trans = null;
    for (const sc of this.scenes) {
      const [c, x] = makeCanvas(VW, VH);
      sc.bg(pen(x));
      sc.bgCanvas = c;
    }
    if (el) this.mount(el);
  }
  const SP = Sim.prototype;

  SP.crowd = function (i) { let n = 0; for (const a of this.agents) if (a.scene === i) n++; return n; };
  SP.randIn = (r) => [between(r.x0, r.x1), between(r.y0, r.y1)];
  SP.blocked = function (i, x, y, pad = 3) {
    for (const b of this.scenes[i].blockers) if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad) return b;
    return null;
  };
  SP.randomPoint = function (i) {
    const w = this.scenes[i].walk;
    for (let n = 0; n < 30; n++) {
      const p = [between(w.x0 + 6, w.x1 - 6), between(w.y0, w.y1)];
      if (!this.blocked(i, p[0], p[1], 5)) return p;
    }
    return [VW / 2, w.y1 - 4];
  };
  // straight line unless it clips a blocker, then detour along a lane in front of (or behind) it
  SP.route = function (i, from, to) {
    const sc = this.scenes[i];
    const hits = [];
    const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3);
    for (let s = 1; s < n; s++) {
      const x = from[0] + ((to[0] - from[0]) * s) / n, y = from[1] + ((to[1] - from[1]) * s) / n;
      const b = this.blocked(i, x, y, 2);
      if (b && !hits.includes(b) && !this.blocked(i, from[0], from[1], 1) && !this.blocked(i, to[0], to[1], 1)) hits.push(b);
    }
    if (!hits.length) return [to.slice()];
    const below = Math.max(...hits.map((b) => b.y1)) + 5, above = Math.min(...hits.map((b) => b.y0)) - 5;
    const useBelow = below <= sc.walk.y1 && (above < sc.walk.y0 || Math.abs(from[1] - below) + Math.abs(to[1] - below) <= Math.abs(from[1] - above) + Math.abs(to[1] - above));
    const lane = useBelow ? below : above;
    const hx0 = Math.min(...hits.map((b) => b.x0)) - 5, hx1 = Math.max(...hits.map((b) => b.x1)) + 5;
    const x0 = clamp(from[0], hx0, hx1), x1 = clamp(to[0], hx0, hx1);
    const pts = [];
    if (from[0] < hx0 || from[0] > hx1) pts.push([from[0] < hx0 ? hx0 : hx1, lane]);
    else pts.push([from[0], lane]);
    pts.push([x1 === to[0] ? to[0] : x1, lane]);
    pts.push(to.slice());
    return pts.map((p) => [p[0], clamp(p[1], sc.walk.y0 - 30, sc.walk.y1)]).filter((p, k, arr) => k === 0 || p[0] !== arr[k - 1][0] || p[1] !== arr[k - 1][1]).map((p, k) => (k === 0 && x0 ? p : p));
  };

  SP.changeScene = function (a, side) {
    const ni = a.scene + side;
    if (ni < 0 || ni >= this.scenes.length) { a.place(a.scene, clamp(a.x, 20, VW - 20), a.y); return; }
    this.dropBubble(a);
    const ns = this.scenes[ni];
    const ey = side > 0 ? ns.exits.L : ns.exits.R;
    a.place(ni, side > 0 ? -14 : VW + 14, ey);
    a.plan = [{ k: 'walk', to: [side > 0 ? between(20, 90) : between(VW - 90, VW - 20), ey + between(-8, 8)], direct: true }];
    a.step = null;
  };

  SP.setGuests = function (list) {
    for (const sc of this.scenes) for (const s of sc.seats) s.taken = null;
    this.bubbles.forEach((b) => b.el && b.el.remove());
    this.bubbles = [];
    this.agents = list.map((d) => new Agent(this, d));
    const weights = [[0, 2], [1, 3], [2, 3], [3, 2]];
    for (const a of this.agents) {
      const i = a.host ? pick([1, 2]) : wpick(weights);
      const p = this.randomPoint(i);
      a.place(i, p[0], p[1]);
      a.decide();
      // start already doing things rather than everyone walking in at once
      const first = a.plan[0];
      if (first && first.k === 'walk' && !first.direct) {
        const to = first.to;
        if (!this.blocked(i, to[0], to[1], 1)) { a.place(i, to[0], to[1]); a.plan.shift(); }
      }
    }
    const mine = this.agents.find((a) => a.mine);
    if (mine && !this.trans) this.cur = mine.scene;
    if (this.onGuests) this.onGuests();
  };

  SP.update = function (dt) {
    this.time += dt;
    for (const a of this.agents) a.update(dt);
    this.parts = this.parts.filter((p) => (p.life += dt) < p.max);
    for (const p of this.parts) p.y -= dt * 9;
    if (this.trans) { this.trans.p += dt / 0.55; if (this.trans.p >= 1) { this.trans = null; this.kickChat(); } }
    this.updateBubbles();
  };

  SP.emit = function (x, y, glyph, color) {
    if (this.parts.length > 60) return;
    this.parts.push({ x, y, glyph, color, life: 0, max: 1.8, scene: this.agents.length && this.cur });
  };

  SP.drawScene = function (ctx, i, t, dt) {
    const k = pen(ctx);
    const sc = this.scenes[i];
    ctx.drawImage(sc.bgCanvas, 0, 0);
    if (sc.under) sc.under(k, t);
    const here = this.agents.filter((a) => a.scene === i);
    for (const a of here) k.ell(Math.round(a.x), Math.round(a.y) - 1, 7, 2, '#1e1426', 0.16);
    const ents = sc.props.map((p) => ({ y: p.y, p }));
    for (const a of here) {
      ents.push({ y: a.y, a });
      if (a.pet) ents.push({ y: a.pet.y, pet: a });
    }
    ents.sort((A, B) => A.y - B.y);
    for (const e of ents) {
      if (e.p) e.p.draw(k, t);
      else if (e.a) {
        const a = e.a;
        const c = a.sprite(a.pose());
        ctx.drawImage(c, Math.round(a.x) - 20, Math.round(a.y) - 59);
        if (a.mine) {
          const hy = Math.round(a.headY() - 8 + Math.sin(t * 4) * 1.5);
          k.mask(Math.round(a.x) - 2, hy, GLYPH.heart, '#e8474c');
        }
      } else if (e.pet) {
        const p = e.pet.pet, img = p.frames[p.f] || p.frames[0];
        if (!img) continue;
        const px = Math.round(p.x), py = Math.round(p.y);
        k.ell(px, py - 1, 5, 1, '#1e1426', 0.14);
        if (p.flip) { ctx.save(); ctx.translate(px + 10, py - 15); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); }
        else ctx.drawImage(img, px - 10, py - 15);
      }
    }
    if (sc.fg) sc.fg(k, t, dt || 0);
    if (i === this.cur) {
      for (const p of this.parts) {
        const g = GLYPH[p.glyph];
        k.mask(Math.round(p.x + Math.sin(p.life * 4) * 1.5), Math.round(p.y), g, p.color, Math.max(0, 1 - p.life / p.max));
      }
    }
  };

  // ---------- DOM: stage, nav, bubbles, cards ----------
  SP.mount = function (el) {
    this.el = el;
    el.classList.add('sim');
    el.innerHTML = `
      <div class="sim-stage" tabindex="0" aria-label="A little simulation of the wedding weekend. Use the arrow keys to look around.">
        <canvas class="sim-canvas"></canvas>
        <div class="sim-bubbles" aria-live="polite"></div>
        <div class="sim-title"><b></b><span></span></div>
        <div class="sim-count"></div>
        <div class="sim-tag" hidden></div>
        <div class="sim-card" hidden></div>
        <button class="sim-arrow sim-prev" type="button" aria-label="Previous room">&#9664;</button>
        <button class="sim-arrow sim-next" type="button" aria-label="Next room">&#9654;</button>
      </div>
      <div class="sim-tabs" role="tablist"></div>`;
    this.stage = el.querySelector('.sim-stage');
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.bubLayer = el.querySelector('.sim-bubbles');
    this.tag = el.querySelector('.sim-tag');
    this.card = el.querySelector('.sim-card');
    this.countEl = el.querySelector('.sim-count');
    const tabs = el.querySelector('.sim-tabs');
    this.tabs = this.scenes.map((sc, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sim-tab';
      b.setAttribute('role', 'tab');
      b.textContent = sc.name;
      b.addEventListener('click', () => this.go(i));
      tabs.appendChild(b);
      return b;
    });
    el.querySelector('.sim-prev').addEventListener('click', () => this.go(this.cur - 1));
    el.querySelector('.sim-next').addEventListener('click', () => this.go(this.cur + 1));
    document.addEventListener('keydown', (e) => {
      if (!this.visible || e.altKey || e.metaKey || e.ctrlKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
      if (e.key === 'ArrowLeft') { this.go(this.cur - 1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { this.go(this.cur + 1); e.preventDefault(); }
      else if (e.key === 'Escape') this.closeCard();
    });
    // swipe
    let sx = null;
    this.stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    this.stage.addEventListener('touchend', (e) => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) this.go(this.cur + (dx < 0 ? 1 : -1));
      sx = null;
    });
    this.canvas.addEventListener('mousemove', (e) => this.hover(e));
    this.canvas.addEventListener('mouseleave', () => { this.tag.hidden = true; this.canvas.style.cursor = ''; });
    this.canvas.addEventListener('click', (e) => { const a = this.hit(e); if (a) this.openCard(a); else this.closeCard(); });
    this.card.addEventListener('click', (e) => { if (e.target.closest('.sim-card-close')) this.closeCard(); });
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.stage);
    this.resize();
    this.visible = true;
    if ('IntersectionObserver' in root) new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; }).observe(this.stage);
    this.syncNav();
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (this.visible && !document.hidden) { this.update(dt); this.render(dt); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  SP.resize = function () {
    const w = this.stage.clientWidth || VW;
    const dpr = root.devicePixelRatio || 1;
    const k = Math.max(1, Math.ceil((w * dpr) / VW));
    if (k !== this.k) {
      this.k = k;
      this.canvas.width = VW * k;
      this.canvas.height = VH * k;
      this.ctx.imageSmoothingEnabled = false;
    }
  };

  SP.render = function (dt) {
    const ctx = this.ctx, k = this.k, t = this.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.trans) {
      const e = 1 - Math.pow(1 - this.trans.p, 3);
      const off = e * VW * this.trans.dir;
      ctx.setTransform(k, 0, 0, k, Math.round(-off * k), 0);
      this.drawScene(ctx, this.trans.from, t, dt);
      ctx.setTransform(k, 0, 0, k, Math.round((this.trans.dir * VW - off) * k), 0);
      this.drawScene(ctx, this.cur, t, 0);
    } else {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      this.drawScene(ctx, this.cur, t, dt);
    }
  };

  SP.go = function (i) {
    if (i < 0 || i >= this.scenes.length || i === this.cur) return;
    this.trans = { from: this.cur, dir: i > this.cur ? 1 : -1, p: 0 };
    this.cur = i;
    this.parts = [];
    this.bubbles.forEach((b) => b.el.remove());
    this.bubbles = [];
    this.closeCard();
    this.syncNav();
  };

  SP.syncNav = function () {
    if (!this.el) return;
    const sc = this.scenes[this.cur];
    this.el.querySelector('.sim-title b').textContent = sc.name;
    this.el.querySelector('.sim-title span').textContent = sc.sub;
    this.tabs.forEach((b, i) => { b.classList.toggle('on', i === this.cur); b.setAttribute('aria-selected', i === this.cur); });
    this.el.querySelector('.sim-prev').disabled = this.cur === 0;
    this.el.querySelector('.sim-next').disabled = this.cur === this.scenes.length - 1;
  };

  SP.setCount = function (n) {
    if (this.countEl) this.countEl.textContent = n ? `♥ ${n} guest${n === 1 ? '' : 's'} so far` : 'No guests yet. Be the first!';
  };

  // a few people in the new room pipe up right away
  SP.kickChat = function () {
    const here = this.agents.filter((a) => a.scene === this.cur);
    here.sort(() => rnd() - 0.5).slice(0, 3).forEach((a, i) => { a.chatT = 0.4 + i * 1.6 + rnd(); });
  };

  SP.say = function (a, text) {
    if (!text || !this.el || a.scene !== this.cur || this.trans) return false;
    if (a.bubble) this.dropBubble(a);
    if (this.bubbles.length >= (this.opts.maxBubbles || 3)) return false;
    const el = document.createElement('div');
    el.className = 'sim-bubble' + (a.host ? ' host' : '');
    const who = document.createElement('b');
    who.textContent = a.name;
    el.appendChild(who);
    el.appendChild(document.createTextNode(text));
    this.bubLayer.appendChild(el);
    const dur = clamp(2.8 + text.length * 0.055, 3.5, 9);
    const b = { a, el, until: this.time + dur };
    a.bubble = b;
    a.talking = Math.min(dur - 0.6, 1.2 + text.length * 0.035);
    this.bubbles.push(b);
    this.placeBubble(b);
    requestAnimationFrame(() => el.classList.add('in'));
    return true;
  };
  SP.dropBubble = function (a) {
    const b = a.bubble;
    if (!b) return;
    a.bubble = null;
    b.el.remove();
    this.bubbles = this.bubbles.filter((x) => x !== b);
  };
  SP.placeBubble = function (b) {
    const sw = this.stage.clientWidth, sh = this.stage.clientHeight;
    const s = sw / VW;
    const w = b.el.offsetWidth || 120;
    let x = b.a.x * s;
    x = clamp(x, w / 2 + 4, sw - w / 2 - 4);
    const y = Math.max(8, (b.a.headY() - 4) * s);
    b.el.style.left = x + 'px';
    b.el.style.top = y + 'px';
    b.el.style.setProperty('--tail', clamp(b.a.x * s - x + w / 2, 10, w - 10) + 'px');
    if (y < 8 || y > sh) b.el.style.opacity = 0;
  };
  SP.updateBubbles = function () {
    if (!this.el) return;
    for (const b of this.bubbles.slice()) {
      if (this.time > b.until || b.a.scene !== this.cur) { this.dropBubble(b.a); continue; }
      this.placeBubble(b);
    }
  };

  SP.toLocal = function (e) {
    const r = this.canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * VW, ((e.clientY - r.top) / r.height) * VH];
  };
  SP.hit = function (e) {
    if (this.trans) return null;
    const [x, y] = this.toLocal(e);
    const here = this.agents.filter((a) => a.scene === this.cur).sort((A, B) => B.y - A.y);
    return here.find((a) => Math.abs(a.x - x) < 9 && y < a.y + 1 && y > a.headY() - 4) || null;
  };
  SP.hover = function (e) {
    const a = this.hit(e);
    this.canvas.style.cursor = a ? 'pointer' : '';
    if (!a) { this.tag.hidden = true; return; }
    const s = this.stage.clientWidth / VW;
    this.tag.hidden = false;
    this.tag.textContent = a.name + (a.host ? ' ♥' : '');
    this.tag.style.left = a.x * s + 'px';
    this.tag.style.top = (a.y + 2) * s + 'px';
  };
  SP.openCard = function (a) {
    const card = this.card;
    card.innerHTML = '';
    const big = S.render(a.look, { armR: 'wave', frame: 1, item: 0 });
    big.className = 'sim-card-portrait';
    const info = document.createElement('div');
    info.className = 'sim-card-info';
    const h = document.createElement('h4');
    h.textContent = a.name;
    info.appendChild(h);
    if (a.host) { const tag = document.createElement('p'); tag.className = 'sim-card-host'; tag.textContent = 'Getting married!'; info.appendChild(tag); }
    if (a.pet) { const p = document.createElement('p'); p.className = 'sim-card-pet'; p.textContent = 'with their ' + S.PETS[a.look.pet].n.toLowerCase(); info.appendChild(p); }
    const ul = document.createElement('ul');
    for (const l of a.lines) { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); }
    info.appendChild(ul);
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'sim-card-close';
    x.setAttribute('aria-label', 'Close');
    x.textContent = '×';
    card.append(big, info, x);
    card.hidden = false;
    this.say(a, a.nextLine());
  };
  SP.closeCard = function () { if (this.card) this.card.hidden = true; };

  root.ClubhouseSim = Sim;
  root.ClubhouseSim.VW = VW;
  root.ClubhouseSim.VH = VH;
})(window);
