/* Wearables: over-layers, neckwear, shoes, hats, glasses and held items. */
(function (root) {
  'use strict';
  const S = root.S;
  const { shade, B } = S;
  const GOLD = '#e5c15a', WHITE = '#f7f5ef', BLACK = '#25232b', SILVER = '#c9d0da';

  // ---------- over-layers ----------
  // front(P,G) is drawn over the outfit; back(P,G) behind the body. Layers with sleeves override G.sleeve.
  const openJacket = (P, G, col, o = {}) => {
    B.top(P, G, (x, y, dx, r) => (Math.abs(dx + 0.5) > (o.open || 2) + (r < 6 ? 0 : 0) ? col : null));
    for (let r = 0; r < G.th; r++) { P.px(G.cx - (o.open || 2) - 1, G.tt + r, shade(col, -0.2)); P.px(G.cx + (o.open || 2), G.tt + r, shade(col, -0.2)); }
    G.sleeve = { c: col, len: 2, cuff: o.cuff || null };
  };
  const wing = (P, G, col, a, shape) => {
    for (const s of [-1, 1]) {
      const bx = s < 0 ? G.cx - G.sw - 1 : G.cx + G.sw;
      for (let i = 0; i < 9; i++) {
        const h = shape(i);
        for (let j = 0; j < h; j++) P.px(bx + s * i, G.tt - 4 + j + (i >> 1), j === h - 1 ? shade(col, -0.15) : col, a);
      }
    }
  };
  S.LAYERS = [
    { n: 'None' },
    { n: 'Open Blazer', front: (P, G) => openJacket(P, G, G.a, { cuff: WHITE }) },
    { n: 'Cardigan', front: (P, G) => { openJacket(P, G, G.a, { open: 1 }); for (let r = 2; r < G.th; r += 3) P.px(G.cx - 3, G.tt + r, shade(G.a, 0.35)); } },
    { n: 'Cape', back: (P, G) => { for (let y = G.tt; y <= Math.min(58, G.legTop + G.legLen - 1); y++) { const hw = G.sw + 2 + Math.floor((y - G.tt) / 4); P.hl(G.cx - hw, G.cx + hw - 1, y, (y + 1) % 4 ? G.a : shade(G.a, -0.15)); } },
      front: (P, G) => { P.px(G.cx - G.sw, G.tt, G.a); P.px(G.cx + G.sw - 1, G.tt, G.a); P.px(G.cx - 2, G.tt, GOLD); P.px(G.cx + 1, G.tt, GOLD); } },
    { n: 'Shawl', front: (P, G) => { B.top(P, G, (x, y, dx, r) => (r < 3 || (r < 5 && Math.abs(dx + 0.5) > 3) ? ((x + y) % 3 ? G.a : shade(G.a, 0.2)) : null)); G.sleeve = { c: G.a, len: 1 }; } },
    { n: 'Denim Jacket', front: (P, G) => { openJacket(P, G, '#4f78ad', { cuff: '#3a5f8f' }); P.px(G.cx - 5, G.tt + 3, GOLD); P.px(G.cx + 4, G.tt + 3, GOLD); } },
    { n: 'Leather Jacket', front: (P, G) => { openJacket(P, G, '#2b2626', { cuff: '#1b1818' }); P.px(G.cx - 4, G.tt + 1, SILVER); P.px(G.cx + 3, G.tt + 6, SILVER); } },
    { n: 'Suspenders', front: (P, G) => { for (const x of [G.cx - 4, G.cx + 3]) P.vl(x, G.tt, G.tt + G.th - 1, G.a); P.px(G.cx - 4, G.tt + G.th - 1, GOLD); P.px(G.cx + 3, G.tt + G.th - 1, GOLD); } },
    { n: 'Apron', front: (P, G) => { B.top(P, G, (x, y, dx, r) => (r > 1 && Math.abs(dx + 0.5) < 4 ? G.a : null)); B.skirt(P, G, (x, y, dx) => (Math.abs(dx + 0.5) < 5 ? G.a : null), { from: G.th - 1, to: 0.5, flare: 0 }); P.rect(G.cx - 2, G.tt + 6, 4, 2, shade(G.a, -0.15)); } },
    { n: 'Waistcoat', front: (P, G) => { B.top(P, G, (x, y, dx, r) => (Math.abs(dx + 0.5) > 3 - Math.min(3, r) * 0.6 ? G.a : null), 0); B.btn(P, G, GOLD, 5, 7, 9); } },
    { n: 'Lab Coat', front: (P, G) => { openJacket(P, G, '#ffffff', { open: 1 }); B.skirt(P, G, (x, y, dx) => (Math.abs(dx + 0.5) > 1 ? '#f4f4f8' : null), { from: G.th - 1, to: 0.6, flare: 0.3 }); } },
    { n: 'Poncho', front: (P, G) => { B.skirt(P, G, (x, y) => (y % 4 === 0 ? '#f2d24a' : y % 4 === 2 ? '#d23a3a' : G.a), { from: 0, to: 0.05, flare: 1.1 }); G.sleeve = { c: null, len: 0 }; } },
    { n: 'Hoodie', front: (P, G) => { B.top(P, G, G.a); P.rect(G.cx - 3, G.tt + G.th - 4, 6, 2, shade(G.a, -0.12)); P.vl(G.cx - 2, G.tt, G.tt + 2, WHITE); P.vl(G.cx + 1, G.tt, G.tt + 2, WHITE); G.sleeve = { c: G.a, len: 2, cuff: shade(G.a, -0.15) }; } },
    { n: 'Letterman', front: (P, G) => { openJacket(P, G, G.a, { cuff: WHITE }); G.sleeve = { c: WHITE, len: 2, cuff: G.a }; P.rect(G.cx - 5, G.tt + 2, 2, 3, WHITE); } },
    { n: 'Fairy Wings', back: (P, G) => wing(P, G, '#c9f0ff', 0.75, (i) => Math.max(1, 9 - Math.abs(i - 3) * 2)) },
    { n: 'Angel Wings', back: (P, G) => wing(P, G, '#ffffff', 1, (i) => Math.max(1, 12 - i * 1.3)) },
    { n: 'Bat Wings', back: (P, G) => wing(P, G, '#3b2a4a', 1, (i) => (i % 3 === 2 ? 4 : 7) - (i >> 2)) },
    { n: 'Backpack', back: (P, G) => P.rect(G.cx - G.sw - 2, G.tt + 1, (G.sw + 2) * 2, G.th - 2, '#d26a3a'),
      front: (P, G) => { P.vl(G.cx - 4, G.tt, G.tt + G.th - 3, '#8a3d1f'); P.vl(G.cx + 3, G.tt, G.tt + G.th - 3, '#8a3d1f'); P.hl(G.cx - 4, G.cx + 3, G.tt + 4, '#8a3d1f'); } },
    { n: 'Bolero', front: (P, G) => { B.top(P, G, (x, y, dx, r) => (r < 4 && Math.abs(dx + 0.5) > 2 ? G.a : null)); G.sleeve = { c: G.a, len: 2 }; } },
    { n: 'Fur Stole', front: (P, G) => {
      const fur = (x, y) => ((x * 3 + y) % 4 ? '#f4efe6' : '#d9d2c2');
      for (let r = 0; r < 3; r++) { const [x0, x1] = B.span(G, G.tt + r); P.hl(x0 - (r === 1 ? 1 : 0), x1 + (r === 1 ? 1 : 0), G.tt + r, fur); }
      P.rect(G.cx - 4, G.tt + 3, 2, 4, fur); P.rect(G.cx + 2, G.tt + 3, 2, 4, fur);
      P.hl(G.cx - 4, G.cx - 3, G.tt + 7, '#d9d2c2'); P.hl(G.cx + 2, G.cx + 3, G.tt + 7, '#d9d2c2');
    } },
  ];

  // ---------- neckwear ----------
  S.NECK = [
    { n: 'None' },
    { n: 'Bow Tie', f: (P, G) => { const y = G.tt + 1, c = G.a; P.rect(G.cx - 3, y - 1, 2, 3, c); P.rect(G.cx + 1, y - 1, 2, 3, c); P.rect(G.cx - 1, y, 2, 1, shade(c, -0.25)); } },
    { n: 'Skinny Tie', f: (P, G) => { P.rect(G.cx - 1, G.tt, 2, 1, shade(G.a, -0.2)); P.vl(G.cx - 1, G.tt + 1, G.tt + 6, G.a); P.vl(G.cx, G.tt + 1, G.tt + 5, G.a); } },
    { n: 'Wide Tie', f: (P, G) => { P.rect(G.cx - 1, G.tt, 2, 1, shade(G.a, -0.2)); P.rect(G.cx - 1, G.tt + 1, 2, 5, G.a); P.hl(G.cx - 2, G.cx + 1, G.tt + 4, G.a); P.hl(G.cx - 2, G.cx + 1, G.tt + 5, G.a); P.hl(G.cx - 1, G.cx, G.tt + 6, G.a); P.px(G.cx - 2, G.tt + 3, shade(G.a, 0.3)); } },
    { n: 'Bolo Tie', f: (P, G) => { P.vl(G.cx - 2, G.tt, G.tt + 5, BLACK); P.vl(G.cx + 1, G.tt, G.tt + 5, BLACK); P.rect(G.cx - 1, G.tt + 1, 2, 2, '#5ad1c8'); P.px(G.cx - 1, G.tt + 1, SILVER); } },
    { n: 'Pearls', f: (P, G) => { for (let i = -3; i <= 2; i++) P.px(G.cx + i, G.tt + (Math.abs(i + 0.5) < 2 ? 2 : 1), '#fbf7ef'); } },
    { n: 'Gold Chain', f: (P, G) => { for (let i = -3; i <= 2; i++) P.px(G.cx + i, G.tt + (Math.abs(i + 0.5) < 2 ? 3 : 2), GOLD); P.rect(G.cx - 1, G.tt + 4, 2, 2, GOLD); } },
    { n: 'Flower Lei', f: (P, G) => { const cs = ['#ee6b8a', '#f2d24a', '#ffffff', '#f2a03c']; for (let i = -5; i <= 4; i++) { const y = G.tt + (Math.abs(i + 0.5) < 3 ? 2 : 1) + (Math.abs(i + 0.5) < 1 ? 1 : 0); P.px(G.cx + i, y, cs[(i + 8) % 4]); P.px(G.cx + i, y - 1, cs[(i + 9) % 4]); } } },
    { n: 'Scarf', f: (P, G) => { const [x0, x1] = B.span(G, G.tt); P.hl(x0 + 1, x1 - 1, G.tt, G.a); P.hl(x0 + 1, x1 - 1, G.tt + 1, shade(G.a, -0.12)); P.rect(G.cx + 2, G.tt + 2, 2, 5, G.a); P.px(G.cx + 2, G.tt + 6, shade(G.a, 0.3)); } },
    { n: 'Boutonniere', f: (P, G) => { const x = G.cx - 5, y = G.tt + 2; P.px(x, y, '#f7a8c4'); P.px(x + 1, y, '#ee6b8a'); P.px(x, y + 1, '#ee6b8a'); P.px(x + 1, y + 1, '#f7a8c4'); P.px(x + 1, y + 2, '#4e8a3a'); } },
    { n: 'Medal', f: (P, G) => { P.px(G.cx - 2, G.tt, '#3456b8'); P.px(G.cx + 1, G.tt, '#d23a3a'); P.vl(G.cx - 1, G.tt + 1, G.tt + 2, '#3456b8'); P.vl(G.cx, G.tt + 1, G.tt + 2, '#d23a3a'); P.rect(G.cx - 1, G.tt + 3, 2, 2, GOLD); } },
    { n: 'Bandana', f: (P, G) => { P.hl(G.cx - 4, G.cx + 3, G.tt, G.a); P.hl(G.cx - 3, G.cx + 2, G.tt + 1, G.a); P.hl(G.cx - 2, G.cx + 1, G.tt + 2, G.a); P.hl(G.cx - 1, G.cx, G.tt + 3, G.a); P.px(G.cx - 2, G.tt + 1, WHITE); } },
    { n: 'Jabot Ruffle', f: (P, G) => { for (let r = 0; r < 5; r++) P.hl(G.cx - 1 - (r % 2), G.cx + (r % 2), G.tt + r, r % 2 ? '#ffffff' : '#ece8de'); } },
    { n: 'Choker', f: (P, G) => { P.hl(G.cx - 3, G.cx + 2, G.tt - 1, BLACK); P.px(G.cx - 1, G.tt, '#d9265a'); } },
    { n: 'Ascot', f: (P, G) => { P.rect(G.cx - 2, G.tt, 4, 2, G.a); P.rect(G.cx - 1, G.tt + 2, 2, 3, shade(G.a, -0.12)); P.px(G.cx - 1, G.tt + 3, GOLD); } },
    { n: 'Party Sash', f: (P, G) => { for (let r = 0; r < G.th; r++) { const x = G.cx - 5 + Math.round(r * 9 / G.th); P.rect(x, G.tt + r, 2, 1, G.a); } } },
    { n: 'Clown Ruff', f: (P, G) => { const [x0, x1] = B.span(G, G.tt); for (let x = x0 - 2; x <= x1 + 2; x++) { P.px(x, G.tt, '#ffffff'); P.px(x, G.tt + 1 - (x % 2), x % 2 ? '#f2a8c8' : '#ffffff'); } } },
    { n: 'Whistle', f: (P, G) => { P.line(G.cx - 3, G.tt, G.cx - 1, G.tt + 4, '#d23a3a'); P.line(G.cx + 2, G.tt, G.cx, G.tt + 4, '#d23a3a'); P.rect(G.cx - 1, G.tt + 5, 2, 1, SILVER); } },
  ];

  // ---------- shoes ----------
  // f(P, x, y, w, s, G): x,y = top-left of the 2-row shoe; w = width; s = side
  const basic = (top, sole) => (P, x, y, w) => { P.hl(x, x + w - 1, y, top); P.hl(x, x + w - 1, y + 1, sole || shade(top, -0.3)); };
  S.SHOES = [
    { n: 'Bare Feet', f: (P, x, y, w, s, G) => { P.hl(x, x + w - 1, y + 1, G.skin); P.hl(x + (s < 0 ? 1 : 0), x + w - 1 - (s > 0 ? 1 : 0), y, G.skin); } },
    { n: 'Sneakers', f: (P, x, y, w) => { P.hl(x, x + w - 1, y, '#f7f5ef'); P.px(x + 1, y, '#e8474c'); P.hl(x, x + w - 1, y + 1, '#d0ccc0'); } },
    { n: 'High-Tops', h: 2, f: (P, x, y, w) => { P.rect(x, y - 2, w, 3, '#d23a3a'); P.px(x + 1, y - 1, '#ffffff'); P.hl(x, x + w - 1, y + 1, '#f7f5ef'); } },
    { n: 'Dress Shoes', f: basic('#1f1c22', '#0d0b0f') },
    { n: 'Brogues', f: (P, x, y, w) => { P.hl(x, x + w - 1, y, '#7a4a2a'); P.px(x + 1, y, '#a06a42'); P.hl(x, x + w - 1, y + 1, '#3d2414'); } },
    { n: 'Heels', f: (P, x, y, w, s, G) => { P.hl(x, x + w - 1, y, G.a); P.px(s < 0 ? x + w - 1 : x, y + 1, shade(G.a, -0.3)); P.px(s < 0 ? x : x + w - 1, y + 1, G.a); } },
    { n: 'Sparkly Heels', f: (P, x, y, w, s) => { P.hl(x, x + w - 1, y, '#f2d24a'); P.px(x + 1, y, '#fff6c8'); P.px(s < 0 ? x + w - 1 : x, y + 1, '#c89a20'); P.px(s < 0 ? x : x + w - 1, y + 1, '#f2d24a'); } },
    { n: 'Boots', h: 3, f: (P, x, y, w) => { P.rect(x, y - 3, w, 4, '#5a3a24'); P.hl(x, x + w - 1, y - 3, '#7a5236'); P.hl(x, x + w - 1, y + 1, '#2a1a10'); } },
    { n: 'Cowboy Boots', h: 3, f: (P, x, y, w) => { P.rect(x, y - 3, w, 4, '#a0643a'); P.px(x + 1, y - 2, '#e5c15a'); P.hl(x, x + w - 1, y + 1, '#4a2a14'); } },
    { n: 'Rain Boots', h: 3, f: (P, x, y, w) => { P.rect(x, y - 3, w, 4, '#f2d230'); P.px(x, y - 3, '#fff28a'); P.hl(x, x + w - 1, y + 1, '#c7a817'); } },
    { n: 'Flip Flops', f: (P, x, y, w, s, G) => { P.hl(x, x + w - 1, y, G.skin); P.px(x + 1, y, '#3fa0d8'); P.hl(x, x + w - 1, y + 1, '#3fa0d8'); } },
    { n: 'Clown Shoes', f: (P, x, y, w, s) => { const x0 = s < 0 ? x - 2 : x; P.rect(x0, y, w + 2, 2, '#e8343f'); P.px(x0 + (s < 0 ? 0 : w + 1), y, '#ff8a8a'); } },
    { n: 'Bunny Slippers', f: (P, x, y, w, s) => { P.rect(x, y, w, 2, '#f7f2f4'); P.px(x + 1, y - 1, '#f7f2f4'); P.px(x + 2, y - 1, '#f7c0d0'); P.px(x + 1, y, '#2b2030'); } },
    { n: 'Roller Skates', h: 2, f: (P, x, y, w) => { P.rect(x, y - 2, w, 2, '#f7f5ef'); P.hl(x, x + w - 1, y, '#ee4f9a'); P.px(x, y + 1, '#f2d24a'); P.px(x + w - 1, y + 1, '#f2d24a'); } },
    { n: 'Combat Boots', h: 3, f: (P, x, y, w) => { P.rect(x, y - 3, w, 4, '#2a2830'); P.px(x + 1, y - 2, '#7a7a85'); P.px(x + 1, y - 1, '#7a7a85'); P.hl(x, x + w - 1, y + 1, '#111'); } },
    { n: 'Clogs', f: (P, x, y, w, s, G) => { P.hl(x, x + w - 1, y, G.a); P.px(x + 1, y, shade(G.a, 0.4)); P.hl(x, x + w - 1, y + 1, shade(G.a, -0.3)); } },
    { n: 'Platforms', h: 1, f: (P, x, y, w, s, G) => { P.hl(x, x + w - 1, y - 1, G.a); P.rect(x, y, w, 2, '#f7f5ef'); } },
    { n: 'Hiking Boots', h: 2, f: (P, x, y, w) => { P.rect(x, y - 2, w, 3, '#8a6a3a'); P.px(x + 1, y - 2, '#d23a3a'); P.hl(x, x + w - 1, y + 1, '#3a2a1a'); } },
    { n: 'Duck Feet', f: (P, x, y, w, s) => { const x0 = s < 0 ? x - 1 : x; P.rect(x0, y, w + 1, 2, '#f2a03c'); P.px(x0 + 1, y, '#f7c06a'); } },
  ];

  // ---------- hats ----------
  // front(P,G) over everything; back(P,G) behind the body. hide: true hides hair.
  const brim = (P, G, y, ext, col) => P.hl(G.cx - G.hwMax - ext, G.cx + G.hwMax + ext - 1, y, col);
  const crownBox = (P, G, y0, y1, hw, col) => { for (let y = y0; y <= y1; y++) P.hl(G.cx - hw, G.cx + hw - 1, y, y === y0 ? shade(col, 0.12) : col); };
  const ears = (P, G, col, inner, h, shape) => {
    for (const s of [-1, 1]) {
      const x = s < 0 ? G.cx - 6 : G.cx + 3;
      for (let i = 0; i < h; i++) {
        const w = shape(i);
        P.hl(x + (3 - w) / 2 | 0, x + ((3 - w) / 2 | 0) + w - 1, G.hT - h + i + 2, col);
        if (inner && i > 1 && w > 2) P.px(x + 1, G.hT - h + i + 2, inner);
      }
    }
  };
  const flower = (P, x, y, petal, mid) => { P.px(x, y - 1, petal); P.px(x - 1, y, petal); P.px(x + 1, y, petal); P.px(x, y + 1, petal); P.px(x, y, mid || '#f2d24a'); };
  S.HATS = [
    { n: 'None' },
    { n: 'Long Veil', back: (P, G) => { for (let y = G.hT + 1; y <= 57; y++) { const hw = G.hwMax + 1 + Math.floor((y - G.hT) / 6); P.hl(G.cx - hw, G.cx + hw - 1, y, (y + 40) % 5 === 0 ? '#ece8f2' : '#ffffff', 0.72); } },
      front: (P, G) => { for (let x = G.cx - 5; x < G.cx + 5; x += 2) P.px(x, G.hT, '#fbf7ef'); P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 1, '#ffffff', 0.5); } },
    { n: 'Birdcage Veil', front: (P, G) => { for (let y = G.hT + 1; y < G.hT + 9; y++) for (let x = G.cx - G.hwMax; x < G.cx + G.hwMax; x++) if ((x + y) % 2 === 0) P.px(x, y, '#ffffff', 0.45); flower(P, G.cx + 5, G.hT + 1, '#ffffff', '#f7a8c4'); } },
    { n: 'Flower Crown', front: (P, G) => { const cs = ['#f7a8c4', '#ffffff', '#f2d24a', '#c3a6ee']; P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 1, '#5e9a4a'); for (let i = 0; i < 5; i++) flower(P, G.cx - 7 + i * 3 + 1, G.hT + (i % 2), cs[i % 4]); } },
    { n: 'Tiara', front: (P, G) => { P.hl(G.cx - 5, G.cx + 4, G.hT + 1, '#e3e8f0'); for (const dx of [-5, -2, 1, 4]) P.px(G.cx + dx, G.hT, '#e3e8f0'); P.vl(G.cx - 1, G.hT - 2, G.hT, '#e3e8f0'); P.vl(G.cx, G.hT - 2, G.hT, '#e3e8f0'); P.px(G.cx - 1, G.hT - 1, '#ee4f9a'); P.px(G.cx, G.hT - 1, '#ee4f9a'); } },
    { n: 'Fascinator', front: (P, G) => { P.ell(G.cx + 5, G.hT + 1, 3, 1.6, G.a); P.line(G.cx + 6, G.hT, G.cx + 9, G.hT - 6, '#2a2830'); P.line(G.cx + 7, G.hT, G.cx + 11, G.hT - 4, shade(G.a, 0.3)); flower(P, G.cx + 4, G.hT, shade(G.a, 0.4), G.a); } },
    { n: 'Top Hat', front: (P, G) => { brim(P, G, G.hT + 1, 1, BLACK); brim(P, G, G.hT + 2, 0, '#121014'); crownBox(P, G, G.hT - 9, G.hT, 6, BLACK); P.hl(G.cx - 6, G.cx + 5, G.hT - 1, G.a); P.vl(G.cx - 5, G.hT - 8, G.hT - 3, '#4a4652'); } },
    { n: 'Bowler', front: (P, G) => { P.ell(G.cx, G.hT + 1, 6.5, 5, BLACK); brim(P, G, G.hT + 1, 1, '#121014'); P.hl(G.cx - 6, G.cx + 5, G.hT, G.a); P.px(G.cx - 3, G.hT - 3, '#4a4652'); } },
    { n: 'Fedora', front: (P, G) => { brim(P, G, G.hT + 2, 2, '#5a4a3c'); crownBox(P, G, G.hT - 4, G.hT + 1, 7, '#6b5a4a'); P.hl(G.cx - 1, G.cx, G.hT - 4, '#5a4a3c'); P.hl(G.cx - 7, G.cx + 6, G.hT, '#2a2830'); } },
    { n: 'Cowboy Hat', front: (P, G) => { const c = '#b58250'; brim(P, G, G.hT + 2, 3, c); P.px(G.cx - G.hwMax - 4, G.hT + 1, c); P.px(G.cx + G.hwMax + 3, G.hT + 1, c); crownBox(P, G, G.hT - 4, G.hT + 1, 6, shade(c, 0.08)); P.px(G.cx - 1, G.hT - 4, shade(c, -0.2)); P.hl(G.cx - 6, G.cx + 5, G.hT, '#5a3a24'); } },
    { n: 'Beanie', front: (P, G) => { P.ell(G.cx, G.hT + 3, G.hwMax + 1, 6, (x, y) => (x % 2 ? G.a : shade(G.a, -0.1))); P.hl(G.cx - G.hwMax - 1, G.cx + G.hwMax, G.hT + 3, shade(G.a, -0.2)); P.hl(G.cx - G.hwMax - 1, G.cx + G.hwMax, G.hT + 4, shade(G.a, -0.2)); P.ell(G.cx, G.hT - 3, 2, 2, WHITE); } },
    { n: 'Ball Cap', front: (P, G) => { P.ell(G.cx, G.hT + 3, G.hwMax, 5.5, G.a); P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 4, G.a); P.hl(G.cx - 6, G.cx + 5, G.hT + 5, shade(G.a, -0.25)); P.hl(G.cx - 5, G.cx + 4, G.hT + 6, shade(G.a, -0.35)); P.rect(G.cx - 1, G.hT, 2, 2, WHITE); } },
    { n: 'Party Hat', front: (P, G) => { for (let i = 0; i < 10; i++) { const hw = Math.ceil(i / 2.2); P.hl(G.cx - hw, G.cx + hw - 1, G.hT - 8 + i, i % 3 === 0 ? '#f2d24a' : G.a); } P.ell(G.cx, G.hT - 9, 1.5, 1.5, '#ee4f9a'); } },
    { n: 'Crown', front: (P, G) => { P.rect(G.cx - 6, G.hT - 2, 12, 4, GOLD); for (const dx of [-6, -3, 0, 3]) { P.px(G.cx + dx, G.hT - 3, GOLD); P.px(G.cx + dx + 1, G.hT - 4, GOLD); } P.px(G.cx - 4, G.hT, '#d23a3a'); P.px(G.cx - 1, G.hT, '#3456b8'); P.px(G.cx + 2, G.hT, '#1f8a5b'); P.hl(G.cx - 6, G.cx + 5, G.hT + 1, '#c49a30'); } },
    { n: 'Halo', front: (P, G) => { P.ell(G.cx, G.hT - 4, 6, 1.8, '#fff1a0'); P.hl(G.cx - 3, G.cx + 2, G.hT - 4, '#fffbe6'); } },
    { n: 'Devil Horns', front: (P, G) => { for (const s of [-1, 1]) { const x = s < 0 ? G.cx - 6 : G.cx + 4; P.rect(x, G.hT - 1, 2, 2, '#d22a3a'); P.px(x + (s < 0 ? 0 : 1), G.hT - 2, '#d22a3a'); P.px(x + (s < 0 ? -1 : 2), G.hT - 3, '#f05a5a'); } } },
    { n: 'Bunny Ears', front: (P, G) => ears(P, G, '#fbf7fa', '#f7b6cf', 10, (i) => (i < 1 ? 1 : i < 8 ? 3 : 2)) },
    { n: 'Cat Ears', front: (P, G) => ears(P, G, G.hairBase === 'rainbow' ? '#9a6ad8' : G.hairBase, '#f7b6cf', 5, (i) => Math.min(3, i + 1)) },
    { n: 'Propeller Beanie', front: (P, G) => { P.ell(G.cx, G.hT + 2, G.hwMax, 5, (x) => ['#e8474c', '#f2d24a', '#4a9be0', '#6cc46a'][((x - G.cx + 20) >> 2) % 4]); P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 3, '#e8474c'); P.vl(G.cx - 1, G.hT - 5, G.hT - 2, '#7a7a85'); const f = G.frame % 2; P.hl(G.cx - 5 + f * 2, G.cx + 3 - f * 2, G.hT - 5, '#e8474c'); } },
    { n: 'Hard Hat', front: (P, G) => { P.ell(G.cx, G.hT + 2, G.hwMax, 5, '#f6c42a'); brim(P, G, G.hT + 3, 1, '#d9a516'); P.vl(G.cx - 1, G.hT - 3, G.hT + 2, '#ffd95a'); } },
    { n: 'Fire Helmet', front: (P, G) => { P.ell(G.cx, G.hT + 2, G.hwMax, 5.5, '#d22a2a'); brim(P, G, G.hT + 3, 2, '#a81e1e'); P.rect(G.cx - 2, G.hT - 3, 4, 4, GOLD); P.px(G.cx - 1, G.hT - 2, '#d22a2a'); } },
    { n: 'Police Cap', front: (P, G) => { crownBox(P, G, G.hT - 2, G.hT + 2, G.hwMax + 1, '#1f2b4d'); P.hl(G.cx - 6, G.cx + 5, G.hT + 3, '#111'); P.rect(G.cx - 1, G.hT - 1, 2, 2, GOLD); } },
    { n: 'Chef Toque', front: (P, G) => { P.rect(G.cx - 6, G.hT - 1, 12, 3, '#ffffff'); P.ell(G.cx - 3, G.hT - 4, 4, 4, '#ffffff'); P.ell(G.cx + 3, G.hT - 4, 4, 4, '#f4f4f0'); P.ell(G.cx, G.hT - 7, 4, 3.5, '#ffffff'); P.hl(G.cx - 6, G.cx + 5, G.hT + 1, '#e2e2dc'); } },
    { n: 'Sailor Cap', front: (P, G) => { P.ell(G.cx, G.hT + 1, 7, 2.5, '#ffffff'); P.rect(G.cx - 5, G.hT - 1, 10, 2, '#f4f4f0'); P.hl(G.cx - 5, G.cx + 4, G.hT + 2, '#22305e'); } },
    { n: 'Pirate Hat', front: (P, G) => { const c = '#25232b'; P.ell(G.cx, G.hT, 10, 3.5, c); crownBox(P, G, G.hT - 4, G.hT, 6, c); P.px(G.cx - 1, G.hT - 2, WHITE); P.px(G.cx, G.hT - 2, WHITE); P.px(G.cx - 1, G.hT - 1, '#d9d4c8'); P.hl(G.cx - 10, G.cx + 9, G.hT + 1, GOLD); } },
    { n: 'Wizard Hat', front: (P, G) => { const c = '#3456b8'; brim(P, G, G.hT + 1, 3, c); for (let i = 0; i < 12; i++) { const hw = Math.ceil(6 - i / 2); P.hl(G.cx - hw + (i > 7 ? i - 7 : 0), G.cx + hw - 1 + (i > 7 ? i - 7 : 0), G.hT - i, c); } P.px(G.cx - 2, G.hT - 3, '#f2d24a'); P.px(G.cx + 1, G.hT - 6, '#f2d24a'); P.px(G.cx + 3, G.hT - 9, '#f2d24a'); } },
    { n: 'Viking Helmet', front: (P, G) => { P.ell(G.cx, G.hT + 2, G.hwMax, 5, '#9aa3b0'); brim(P, G, G.hT + 3, 0, '#7a8392'); P.vl(G.cx - 1, G.hT - 3, G.hT + 3, '#c9d0da'); for (const s of [-1, 1]) { const x = s < 0 ? G.cx - G.hwMax - 2 : G.cx + G.hwMax; P.rect(x, G.hT, 2, 2, '#f4ecd8'); P.rect(x + (s < 0 ? -1 : 1), G.hT - 2, 2, 2, '#f4ecd8'); P.px(x + (s < 0 ? -1 : 2), G.hT - 4, '#f4ecd8'); P.px(x + (s < 0 ? -1 : 2), G.hT - 3, '#f4ecd8'); } } },
    { n: 'Hazmat Hood', hide: true, front: (P, G) => { const vis = (x, y) => y >= G.hT + 4 && y < G.hT + 13 && x >= G.cx - 6 && x < G.cx + 6; P.ell(G.cx, G.hT + 7.5, G.hwMax + 2, 9.5, (x, y) => (vis(x, y) ? null : '#f2d230')); P.rect(G.cx - 6, G.hT + 4, 12, 9, '#cfeeff', 0.25); P.hl(G.cx - 7, G.cx + 6, G.hT + 3, '#2a2a2a'); P.hl(G.cx - 7, G.cx + 6, G.hT + 13, '#2a2a2a'); P.px(G.cx - 5, G.hT + 5, '#ffffff'); } },
    { n: 'Space Helmet', hide: true, front: (P, G) => { P.ell(G.cx, G.hT + 7.5, G.hwMax + 3, 10, '#cfe8ff', 0.28); P.ell(G.cx - 5, G.hT + 1, 1.5, 2.5, '#ffffff', 0.85); P.hl(G.cx - 8, G.cx + 7, G.hT + 16, '#eef0f4'); P.hl(G.cx - 7, G.cx + 6, G.hT + 17, '#c9d0da'); } },
    { n: 'Bee Antennae', front: (P, G) => { P.line(G.cx - 3, G.hT, G.cx - 5, G.hT - 5, BLACK); P.line(G.cx + 2, G.hT, G.cx + 4, G.hT - 5, BLACK); P.ell(G.cx - 5, G.hT - 6, 1.5, 1.5, BLACK); P.ell(G.cx + 5, G.hT - 6, 1.5, 1.5, BLACK); } },
    { n: 'Hair Flower', front: (P, G) => { const x = G.cx + G.hwMax - 2, y = G.hT + 3; P.ell(x, y, 2.5, 2.5, G.a); P.px(x - 1, y - 1, shade(G.a, 0.4)); P.px(x, y, '#f2d24a'); P.px(x - 1, y, '#f2d24a'); P.px(x + 2, y + 2, '#5e9a4a'); } },
    { n: 'Big Bow', front: (P, G) => { const x = G.cx - 4, y = G.hT - 1; P.mask(x, y, ['##...##', '###.###', '#######', '###.###', '##...##'], { '#': G.a }); P.rect(x + 3, y + 1, 1, 3, shade(G.a, -0.25)); } },
    { n: 'Headphones', front: (P, G) => { P.ell(G.cx, G.hT + 1, G.hwMax + 1, 2.5, (x, y) => (y > G.hT ? null : '#2a2830')); for (const s of [-1, 1]) P.vl(s < 0 ? G.cx - G.hwMax - 1 : G.cx + G.hwMax, G.hT + 1, G.hT + 6, '#2a2830'); for (const s of [-1, 1]) P.rect(s < 0 ? G.cx - G.hwMax - 2 : G.cx + G.hwMax, G.hT + 6, 2, 4, G.a); } },
    { n: 'Sun Hat', front: (P, G) => { const c = '#e8cf8f'; P.ell(G.cx, G.hT + 1, G.hwMax + 6, 2.2, (x) => (x % 2 ? c : shade(c, -0.08))); P.ell(G.cx, G.hT - 1, 6, 3.5, c); P.hl(G.cx - 6, G.cx + 5, G.hT, G.a); } },
    { n: 'Beret', front: (P, G) => { P.ell(G.cx - 1, G.hT, 8, 3, G.a); P.px(G.cx - 1, G.hT - 3, shade(G.a, -0.2)); } },
    { n: 'Grad Cap', front: (P, G) => { P.rect(G.cx - 5, G.hT - 1, 10, 3, BLACK); P.hl(G.cx - 9, G.cx + 8, G.hT - 2, '#2f2c36'); P.hl(G.cx - 8, G.cx + 7, G.hT - 3, '#2f2c36'); P.vl(G.cx + 6, G.hT - 2, G.hT + 3, '#f2d24a'); } },
    { n: 'Dino Hood', hide: true, front: (P, G) => { const c = '#6cc46a'; const face = (x, y) => { const r = y - G.hT; return r >= 4 && r < 15 && Math.abs(x + 0.5 - G.cx) < G.hp[r] - 1; }; P.ell(G.cx, G.hT + 6, G.hwMax + 2, 9, (x, y) => (face(x, y) ? null : c)); for (const dx of [-3, 0, 3]) { P.px(G.cx + dx, G.hT - 4, '#f2d24a'); P.px(G.cx + dx, G.hT - 5, '#f2d24a'); } P.px(G.cx - 5, G.hT + 1, '#ffffff'); P.px(G.cx + 4, G.hT + 1, '#ffffff'); P.px(G.cx - 5, G.hT + 2, BLACK); P.px(G.cx + 4, G.hT + 2, BLACK); } },
    { n: 'Ranger Hat', front: (P, G) => { const c = '#b39a5b'; brim(P, G, G.hT + 2, 3, c); brim(P, G, G.hT + 3, 2, shade(c, -0.2)); for (let i = 0; i < 6; i++) { const hw = 5 - Math.floor(i / 2); P.hl(G.cx - hw, G.cx + hw - 1, G.hT + 1 - i, i === 1 ? '#5a3a24' : shade(c, 0.05)); } P.px(G.cx - 1, G.hT - 4, shade(c, -0.3)); } },
    { n: 'Bucket Hat', front: (P, G) => { P.ell(G.cx, G.hT + 1, G.hwMax, 4.5, G.a); P.hl(G.cx - G.hwMax - 2, G.cx + G.hwMax + 1, G.hT + 3, shade(G.a, -0.15)); P.hl(G.cx - G.hwMax - 1, G.cx + G.hwMax, G.hT + 4, shade(G.a, -0.25)); } },
    { n: 'Headband', front: (P, G) => { P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 3, G.a); P.hl(G.cx - G.hwMax, G.cx + G.hwMax - 1, G.hT + 4, shade(G.a, -0.15)); P.rect(G.cx + G.hwMax, G.hT + 4, 2, 2, G.a); } },
    { n: 'Unicorn Horn', front: (P, G) => { for (let i = 0; i < 7; i++) { const hw = i < 2 ? 0 : i < 5 ? 1 : 1; P.hl(G.cx - hw - (i > 4 ? 1 : 0), G.cx + hw - 1 + (i > 1 ? 1 : 0), G.hT - 6 + i, i % 2 ? '#f7a8c4' : '#fff6c8'); } } },
    { n: 'Mushroom Cap', front: (P, G) => { P.ell(G.cx, G.hT + 1, G.hwMax + 3, 5, '#d8343f'); for (const [dx, dy] of [[-6, 0], [-1, -2], [4, 0], [-3, 2], [7, 2]]) P.rect(G.cx + dx, G.hT + dy, 2, 1, '#ffffff'); P.hl(G.cx - G.hwMax - 2, G.cx + G.hwMax + 1, G.hT + 5, '#f4ecd8'); } },
    { n: 'Lampshade', front: (P, G) => { for (let i = 0; i < 8; i++) { const hw = 5 + Math.floor(i / 2); P.hl(G.cx - hw, G.cx + hw - 1, G.hT - 4 + i, i === 7 ? '#d4a531' : i % 2 ? '#f2e2b0' : '#f7ecc8'); } } },
    { n: 'Traffic Cone', front: (P, G) => { for (let i = 0; i < 11; i++) { const hw = 1 + Math.floor(i / 2); P.hl(G.cx - hw, G.cx + hw - 1, G.hT - 7 + i, i === 4 || i === 5 ? '#ffffff' : '#f2701e'); } P.hl(G.cx - 8, G.cx + 7, G.hT + 4, '#d9581a'); } },
    { n: 'Snorkel Mask', front: (P, G) => { P.rect(G.cx - 7, G.eyY - 1, 14, 5, '#bfe6ff', 0.4); P.hl(G.cx - 8, G.cx + 7, G.eyY - 2, '#3fa0d8'); P.hl(G.cx - 8, G.cx + 7, G.eyY + 4, '#3fa0d8'); P.vl(G.cx + 8, G.hT + 1, G.eyY + 2, '#f2d230'); P.px(G.cx + 8, G.hT, '#e8474c'); } },
  ];

  // ---------- glasses ----------
  const frames = (P, G, col, lens, la, o = {}) => {
    const y = G.eyY;
    for (const x of [G.eyL - 1, G.eyR - 1]) {
      if (lens) P.rect(x, y, 4, 3, lens, la);
      P.hl(x - 1, x + 4, y - 1, col);
      if (!o.half) P.hl(x - 1, x + 4, y + 3, col);
      P.vl(x - 1, y, y + 2, col);
      P.vl(x + 4, y, y + 2, col);
      if (o.round) { P.clear(x - 1, y - 1); P.clear(x + 4, y - 1); P.clear(x - 1, y + 3); P.clear(x + 4, y + 3); }
    }
    P.hl(G.eyL + 3, G.eyR - 2, y, col);
  };
  S.GLASSES = [
    { n: 'None' },
    { n: 'Round', f: (P, G) => frames(P, G, '#3a2a2a', '#ffffff', 0.15, { round: true }) },
    { n: 'Square', f: (P, G) => frames(P, G, '#25232b', '#ffffff', 0.15) },
    { n: 'Cat-Eye', f: (P, G) => { frames(P, G, '#ee4f9a', '#ffffff', 0.15); P.px(G.eyL - 3, G.eyY - 2, '#ee4f9a'); P.px(G.eyR + 4, G.eyY - 2, '#ee4f9a'); } },
    { n: 'Aviators', f: (P, G) => frames(P, G, GOLD, '#8a6a3a', 0.6, { round: true }) },
    { n: 'Sunglasses', f: (P, G) => { frames(P, G, '#111', '#1a1a22', 1); P.px(G.eyL, G.eyY, '#5a5a6a'); P.px(G.eyR, G.eyY, '#5a5a6a'); } },
    { n: 'Heart Shades', f: (P, G) => { for (const x of [G.eyL - 1, G.eyR - 1]) P.mask(x, G.eyY - 1, ['##.##', '#####', '.###.', '..#..'], { '#': '#ee3f74' }); P.hl(G.eyL + 3, G.eyR - 2, G.eyY, '#ee3f74'); } },
    { n: 'Star Shades', f: (P, G) => { for (const x of [G.eyL - 1, G.eyR - 1]) P.mask(x, G.eyY - 1, ['..#..', '#####', '.###.', '.#.#.'], { '#': '#f2c230' }); P.hl(G.eyL + 3, G.eyR - 2, G.eyY, '#f2c230'); } },
    { n: 'Monocle', f: (P, G) => { const x = G.eyR - 1, y = G.eyY; P.hl(x, x + 3, y - 1, GOLD); P.hl(x, x + 3, y + 3, GOLD); P.vl(x - 1, y, y + 2, GOLD); P.vl(x + 4, y, y + 2, GOLD); P.vl(x + 4, y + 4, y + 9, GOLD); } },
    { n: '3D Glasses', f: (P, G) => { frames(P, G, '#f7f5ef', null); P.rect(G.eyL - 1, G.eyY, 4, 3, '#e8343f', 0.7); P.rect(G.eyR - 1, G.eyY, 4, 3, '#3fb6e8', 0.7); } },
    { n: 'Ski Goggles', f: (P, G) => { P.rect(G.cx - 8, G.eyY - 1, 16, 5, '#f2701e'); P.rect(G.cx - 7, G.eyY, 14, 3, '#f7c06a'); P.hl(G.cx - 6, G.cx - 2, G.eyY, '#fff6c8'); } },
    { n: 'Nerd Tape', f: (P, G) => { frames(P, G, '#25232b', '#ffffff', 0.15); P.rect(G.cx - 1, G.eyY - 1, 2, 3, '#ffffff'); } },
    { n: 'Half-Moon', f: (P, G) => { for (const x of [G.eyL - 1, G.eyR - 1]) P.hl(x, x + 3, G.eyY + 2, GOLD); P.hl(G.eyL + 3, G.eyR - 2, G.eyY + 1, GOLD); } },
    { n: 'Groucho', f: (P, G) => { frames(P, G, '#111', '#ffffff', 0.1); P.hl(G.eyL - 2, G.eyL + 3, G.eyY - 2, '#111'); P.hl(G.eyR - 2, G.eyR + 3, G.eyY - 2, '#111'); P.rect(G.cx - 1, G.eyY + 2, 2, 3, shade(G.skin, -0.05)); P.px(G.cx, G.eyY + 4, shade(G.skin, -0.25)); P.hl(G.cx - 3, G.cx + 2, G.mY - 1, '#111'); } },
    { n: 'Shutter Shades', f: (P, G) => { for (const x of [G.eyL - 1, G.eyR - 1]) for (let r = 0; r < 4; r++) P.hl(x - 1, x + 4, G.eyY - 1 + r, r % 2 ? null : '#ee4f9a'); P.hl(G.eyL + 3, G.eyR - 2, G.eyY - 1, '#ee4f9a'); } },
    { n: 'Pixel Shades', f: (P, G) => { P.hl(G.eyL - 2, G.eyR + 3, G.eyY, '#111'); for (const x of [G.eyL - 1, G.eyR - 1]) { P.rect(x, G.eyY + 1, 4, 1, '#111'); P.rect(x + 1, G.eyY + 2, 2, 1, '#111'); P.px(x, G.eyY + 1, '#ffffff'); } } },
    { n: 'Safety Goggles', f: (P, G) => { P.rect(G.cx - 7, G.eyY - 1, 14, 5, '#e6f7d8', 0.35); P.hl(G.cx - 7, G.cx + 6, G.eyY - 1, '#9ad16a'); P.hl(G.cx - 7, G.cx + 6, G.eyY + 3, '#9ad16a'); } },
    { n: 'Rainbow Lenses', f: (P, G) => { frames(P, G, '#ffffff', null); for (const x of [G.eyL - 1, G.eyR - 1]) for (let r = 0; r < 3; r++) P.hl(x, x + 3, G.eyY + r, S.RAINBOW[r * 2], 0.7); } },
  ];

  // ---------- held items ----------
  // f(P, x, y, G): x,y = center-ish of the hand
  S.ITEMS = [
    { n: 'Nothing' },
    { n: 'Bouquet', f: (P, x, y) => { P.rect(x - 1, y - 1, 2, 4, '#4e8a3a'); const cs = ['#ffffff', '#f7a8c4', '#ee6b8a', '#fff6c8']; for (let i = 0; i < 9; i++) P.px(x - 2 + (i % 3) * 1.5, y - 5 + Math.floor(i / 3) * 1.4, cs[i % 4]); P.ell(x, y - 4, 3, 2.5, (xx, yy) => cs[(xx + yy * 2) % 4]); P.px(x, y + 1, '#ee4f9a'); P.px(x - 1, y + 1, '#ee4f9a'); } },
    { n: 'Rose', f: (P, x, y) => { P.vl(x, y - 3, y + 2, '#4e8a3a'); P.px(x + 1, y - 1, '#6cc46a'); P.rect(x - 1, y - 6, 3, 3, '#d8263f'); P.px(x, y - 5, '#ff6a7a'); } },
    { n: 'Beer', drink: 'beer', f: (P, x, y) => { P.rect(x - 1, y - 4, 3, 5, '#f2a93c'); P.hl(x - 1, x + 1, y - 5, '#fffaf0'); P.px(x - 2, y - 6, '#fffaf0'); P.vl(x + 2, y - 3, y - 1, '#d8e6ee'); P.px(x, y - 3, '#ffd06a'); } },
    { n: 'Red Wine', drink: 'wine', f: (P, x, y) => { P.vl(x, y - 1, y + 1, '#e8f4fa'); P.hl(x - 1, x + 1, y + 1, '#e8f4fa'); P.rect(x - 1, y - 4, 3, 3, '#e8f4fa', 0.6); P.rect(x - 1, y - 3, 3, 2, '#8a1a32'); } },
    { n: 'Champagne', drink: 'champagne', f: (P, x, y) => { P.vl(x, y - 1, y + 1, '#e8f4fa'); P.rect(x - 1, y - 6, 2, 5, '#f2dc8a'); P.px(x - 1, y - 6, '#fffaf0'); P.px(x, y - 8, '#fff6c8'); } },
    { n: 'Martini', drink: 'cocktail', f: (P, x, y) => { P.vl(x, y - 1, y + 1, '#e8f4fa'); P.hl(x - 2, x + 2, y - 4, '#e8f4fa'); P.hl(x - 1, x + 1, y - 3, '#bfe6ff'); P.px(x, y - 2, '#bfe6ff'); P.px(x + 1, y - 5, '#6cc46a'); } },
    { n: 'Coffee', drink: 'coffee', f: (P, x, y) => { P.rect(x - 1, y - 3, 3, 4, '#f7f5ef'); P.hl(x - 1, x + 1, y - 2, '#c98a59'); P.px(x + 2, y - 2, '#f7f5ef'); P.px(x, y - 5, '#ffffff', 0.5); } },
    { n: 'Sparkler', f: (P, x, y, G) => { P.line(x, y + 1, x + 2, y - 5, '#9aa3b0'); const f = G.frame % 2; for (const [dx, dy] of [[2, -7], [4, -6], [1, -8], [3, -8], [0, -6], [4, -8]]) if ((dx + dy + f) % 2) P.px(x + dx, y + dy, '#fff6a8'); P.px(x + 2, y - 6, '#ffffff'); } },
    { n: 'Heart Balloon', f: (P, x, y) => { P.line(x, y, x + 1, y - 10, '#9aa3b0'); P.mask(x - 2, y - 16, ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], { '#': '#ee3f5a' }); P.px(x - 1, y - 15, '#ff9aaa'); } },
    { n: 'Camera', f: (P, x, y) => { P.rect(x - 2, y - 3, 5, 3, '#2a2830'); P.rect(x - 1, y - 4, 2, 1, '#2a2830'); P.px(x, y - 2, '#7fb3e0'); P.px(x + 2, y - 3, '#ffffff'); } },
    { n: 'Microphone', f: (P, x, y) => { P.vl(x, y - 2, y + 1, '#2a2830'); P.rect(x - 1, y - 5, 2, 3, '#9aa3b0'); P.px(x - 1, y - 5, '#dfe5ee'); } },
    { n: 'Ukulele', f: (P, x, y) => { P.ell(x - 1, y + 1, 2.5, 2.5, '#c98a59'); P.px(x - 1, y + 1, '#4a3022'); P.line(x, y - 1, x + 3, y - 6, '#7a5236'); P.px(x + 3, y - 7, '#4a3022'); } },
    { n: 'Cake Slice', food: true, f: (P, x, y) => { P.hl(x - 3, x + 3, y, '#ffffff'); P.mask(x - 2, y - 4, ['...##', '.####', '#####', '#####'], { '#': '#f7e2c0' }); P.hl(x - 2, x + 2, y - 2, '#f7a8c4'); P.px(x + 2, y - 5, '#e8343f'); } },
    { n: 'Taco', food: true, f: (P, x, y) => { P.mask(x - 3, y - 3, ['.#####.', '#ggrgg#', '#######'], { '#': '#f2c25a', g: '#6cc46a', r: '#e8474c' }); } },
    { n: 'Phone', f: (P, x, y) => { P.rect(x - 1, y - 4, 3, 5, '#25232b'); P.rect(x, y - 3, 1, 3, '#7fd3ff'); } },
    { n: 'Tissue', f: (P, x, y) => { P.rect(x - 1, y - 3, 3, 3, '#ffffff'); P.px(x + 1, y - 4, '#f4f4f8'); P.px(x - 1, y - 4, '#f4f4f8'); } },
    { n: 'Bubble Wand', f: (P, x, y, G) => { P.vl(x, y - 3, y + 1, '#ee4f9a'); P.ell(x + 0.5, y - 5, 2, 2, '#bfe6ff', 0.6); const f = G.frame % 3; P.ell(x + 3.5 + f, y - 9 - f, 1.5, 1.5, '#dff3ff', 0.55); } },
    { n: 'Rubber Duck', f: (P, x, y) => { P.mask(x - 2, y - 4, ['.##..', '###o.', '.####', '#####'], { '#': '#f6d230', o: '#f2701e' }); P.px(x - 1, y - 3, '#25232b'); } },
    { n: 'Pinwheel', f: (P, x, y, G) => { P.vl(x, y - 3, y + 1, '#7a5236'); const f = G.frame % 2; const cs = ['#e8474c', '#4a9be0', '#f2d24a', '#6cc46a']; const o = f ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[0, -2], [2, 0], [0, 2], [-2, 0]]; o.forEach(([dx, dy], i) => P.rect(x + dx - (dx < 0 ? 0 : 0), y - 6 + dy, 1 + (i % 2), 1 + ((i + 1) % 2), cs[i])); P.px(x, y - 6, '#ffffff'); } },
    { n: 'Baguette', food: true, f: (P, x, y) => { P.line(x - 2, y + 2, x + 3, y - 7, '#d9a05a'); P.line(x - 1, y + 2, x + 4, y - 7, '#c88a42'); P.px(x, y - 2, '#f2d29a'); P.px(x + 2, y - 5, '#f2d29a'); } },
    { n: 'Pickle', food: true, f: (P, x, y) => { P.rect(x - 1, y - 5, 3, 6, '#6aa040'); P.px(x, y - 4, '#9bd36a'); P.px(x - 1, y - 2, '#4e7a2e'); P.px(x + 1, y - 1, '#9bd36a'); } },
    { n: 'Hot Dog', food: true, f: (P, x, y) => { P.rect(x - 3, y - 2, 7, 2, '#e0a85c'); P.hl(x - 4, x + 4, y - 3, '#c8463a'); P.px(x - 2, y - 3, '#f2d230'); P.px(x + 1, y - 3, '#f2d230'); } },
    { n: 'Folding Fan', f: (P, x, y) => { for (let i = -3; i <= 3; i++) P.line(x, y, x + i, y - 5, i % 2 ? '#ee6b8a' : '#f7c0d0'); } },
    { n: 'Love Sign', f: (P, x, y) => { P.vl(x, y - 4, y + 2, '#a07040'); P.rect(x - 4, y - 11, 9, 7, '#fbf7ef'); P.mask(x - 2, y - 10, ['##.##', '#####', '.###.', '..#..'], { '#': '#ee3f5a' }); } },
    { n: 'Pizza Slice', food: true, f: (P, x, y) => { P.mask(x - 3, y - 5, ['#######', '.#r#r#.', '..###..', '...#...'], { '#': '#f2c25a', r: '#d23a3a' }); P.hl(x - 3, x + 3, y - 6, '#c88a42'); } },
  ];
})(window);
