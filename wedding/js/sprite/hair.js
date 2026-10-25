/* Hair styles. Each style is mostly parameters fed to one generic shape:
 *   vol  - how much the hair puffs out past the head
 *   bang - lowest head row the hair covers over the face (number or fn(dx, r))
 *   side - lowest head row the hair covers beside the face
 *   back - long hair behind the body { len, w, wave, taper }
 * plus optional pre/post hooks for buns, ponytails, braids and other extras. */
(function (root) {
  'use strict';
  const S = root.S;
  const { shade } = S;

  function frontShape(P, G, h) {
    const { cx, hT, hp } = G;
    const vol = h.vol || 0;
    const rx = G.hwMax + vol + 1, ry = 8 + vol, ecy = hT + 7.5;
    const side = h.side == null ? 6 : h.side;
    for (let y = hT - vol - 2; y <= hT + 15; y++) {
      const r = y - hT;
      for (let x = cx - rx - 1; x <= cx + rx; x++) {
        const dx = x + 0.5 - cx, adx = Math.abs(dx);
        const inFace = r >= 0 && r < 15 && adx < hp[r];
        let inside = inFace;
        if (!inside && r < 8) {
          const ex = dx / rx, ey = (y + 0.5 - ecy) / ry;
          inside = ex * ex + ey * ey <= 1;
        }
        if (!inside && r >= 7 && r < 15) inside = adx < hp[r] + 1 + Math.min(vol, 2);
        if (!inside) continue;
        if (h.edge && !h.edge(dx, r)) continue;
        const lim = inFace ? (typeof h.bang === 'function' ? h.bang(dx, r) : h.bang) : side;
        if (r > lim) continue;
        let c = G.hc(y);
        if (inFace && r === lim) c = shade(c, -0.18);
        else if (r === 1 && dx > -6 && dx < -2) c = shade(c, 0.28);
        else if (dx > rx - 2) c = shade(c, -0.1);
        P.px(x, y, c);
      }
    }
  }

  function backShape(P, G, b) {
    const { cx, hT } = G;
    const y0 = hT + 4, y1 = hT + b.len;
    for (let y = y0; y <= y1; y++) {
      const k = (y - y0) / Math.max(1, y1 - y0);
      let hw = G.hwMax + (b.w || 1) - Math.round((b.taper || 0) * k);
      if (b.wave) hw += ((y >> 1) % 2);
      if (y >= y1 - 1) hw -= y === y1 ? 2 : 1;
      for (let x = cx - hw; x < cx + hw; x++) {
        let c = G.hc(y);
        if (b.stripes && (x % 2 === 0)) c = shade(c, -0.18);
        else if (x === cx - hw || x === cx + hw - 1) c = shade(c, -0.12);
        P.px(x, y, shade(c, -0.08));
      }
    }
  }

  const bun = (P, G, x, y, r) => P.ell(x, y, r, r, (xx, yy) => (xx + yy) % 4 === 0 ? shade(G.hc(yy), -0.15) : G.hc(yy));
  const braid = (P, G, x, y0, n) => {
    for (let i = 0; i < n; i++) {
      const c = G.hc(y0 + i);
      P.rect(x + (i % 2), y0 + i, 2, 1, i % 2 ? shade(c, -0.2) : c);
    }
  };
  const tie = (P, x, y, c) => P.rect(x, y, 2, 1, c || '#ee4f7a');
  const curtain = (dx) => 2 + Math.floor(Math.abs(dx) / 2.5);
  const swept = (dx) => (dx < 0 ? 2 : 2 + Math.min(3, Math.floor(dx / 2)));

  S.HAIR = [
    { n: 'Bald', none: true, post: (P, G) => { P.px(G.cx - 4, G.hT + 1, shade(G.skin, 0.4)); P.px(G.cx - 3, G.hT + 1, shade(G.skin, 0.4)); } },
    { n: 'Buzz', vol: 0, bang: 2, side: 5, buzz: true },
    { n: 'Crew Cut', vol: 0, bang: 2, side: 6 },
    { n: 'Side Part', vol: 1, bang: (dx) => (dx < -3 ? 3 : 4), side: 7, post: (P, G) => P.vl(G.cx - 4, G.hT - 1, G.hT + 1, shade(G.hc(G.hT), -0.25)) },
    { n: 'Pompadour', vol: 1, bang: 1, side: 6, pre: (P, G) => P.ell(G.cx - 1, G.hT - 1, 7, 3.5, (x, y) => G.hc(y)) },
    { n: 'Curtains', vol: 1, bang: curtain, side: 9 },
    { n: 'Messy', vol: 1, bang: (dx) => 3 + (S.hash(Math.floor(dx + 20), 3) % 3), side: 8, post: (P, G) => { for (const dx of [-5, -1, 3]) P.px(G.cx + dx, G.hT - 3, G.hc(G.hT)); } },
    { n: 'Spiky', vol: 1, bang: (dx) => 3 + (Math.floor(dx + 20) % 2), side: 6, pre: (P, G) => { for (let i = -3; i <= 3; i++) { const x = G.cx + i * 2 - 1; P.vl(x, G.hT - 4 - (i % 2 ? 0 : 1), G.hT, G.hc(G.hT)); P.vl(x + 1, G.hT - 2, G.hT, G.hc(G.hT)); } } },
    { n: 'Mohawk', none: true, post: (P, G) => {
      const { cx, hT } = G;
      for (let y = hT - 6; y <= hT + 4; y++) P.hl(cx - 2, cx + 1, y, y < hT - 3 ? shade(G.hc(y), 0.15) : G.hc(y));
      P.hl(cx - 1, cx, hT - 7, G.hc(hT - 7));
    } },
    { n: 'Mullet', vol: 1, bang: 3, side: 8, back: { len: 21, w: 1 } },
    { n: 'Bowl Cut', vol: 1, bang: 5, side: 9 },
    { n: 'Pixie', vol: 1, bang: swept, side: 7 },
    { n: 'Bob', vol: 1, bang: 4, side: 13, back: { len: 14, w: 2 } },
    { n: 'Lob', vol: 1, bang: curtain, side: 13, back: { len: 18, w: 2 } },
    { n: 'Long Straight', vol: 1, bang: curtain, side: 14, back: { len: 27, w: 2 } },
    { n: 'Long Waves', vol: 1, bang: swept, side: 14, back: { len: 27, w: 2, wave: true } },
    { n: 'Short Curls', vol: 2, bang: (dx) => 3 + (Math.floor(dx + 20) % 2), side: 8, edge: (dx, r) => r > 2 || (Math.floor(dx + 20) + r) % 3 !== 0 },
    { n: 'Long Curls', vol: 2, bang: (dx) => 3 + (Math.floor(dx + 20) % 2), side: 14, back: { len: 25, w: 3, wave: true } },
    { n: 'Afro', vol: 4, bang: 3, side: 11, edge: (dx, r) => r > 0 || (Math.floor(dx + 20) + r) % 4 !== 0 },
    { n: 'High Puff', vol: 0, bang: 2, side: 6, pre: (P, G) => bun(P, G, G.cx, G.hT - 4, 6) },
    { n: 'Top Bun', vol: 0, bang: 3, side: 7, pre: (P, G) => bun(P, G, G.cx, G.hT - 2, 3.5) },
    { n: 'Low Bun', vol: 0, bang: curtain, side: 9, back: { len: 15, w: 0 }, preBack: (P, G) => bun(P, G, G.cx, G.hT + 16, 4) },
    { n: 'Space Buns', vol: 0, bang: 3, side: 7, pre: (P, G) => { bun(P, G, G.cx - 6, G.hT, 3.5); bun(P, G, G.cx + 6, G.hT, 3.5); } },
    { n: 'Ponytail', vol: 0, bang: swept, side: 7, preBack: (P, G) => {
      const { cx, hT } = G;
      bun(P, G, cx + 7, hT + 2, 2.5);
      for (let i = 0; i < 14; i++) P.rect(cx + 8 + (i > 6 ? 1 : 0), hT + 3 + i, 3, 1, i % 3 === 0 ? shade(G.hc(hT + i), -0.15) : G.hc(hT + i));
    } },
    { n: 'Pigtails', vol: 0, bang: 3, side: 8, post: (P, G) => {
      const { cx, hT } = G;
      for (const s of [-1, 1]) {
        const x = s < 0 ? cx - G.hwMax - 3 : cx + G.hwMax + 1;
        for (let i = 0; i < 10; i++) P.rect(x - (s < 0 ? (i > 3 ? 1 : 0) : 0), hT + 5 + i, 3, 1, i % 3 === 2 ? shade(G.hc(hT + i), -0.15) : G.hc(hT + i));
        tie(P, x, hT + 6, '#ee4f7a');
      }
    } },
    { n: 'Side Braid', vol: 0, bang: swept, side: 10, post: (P, G) => { braid(P, G, G.cx + G.hwMax - 1, G.hT + 10, 14); tie(P, G.cx + G.hwMax - 1, G.hT + 24, '#7bc8a4'); } },
    { n: 'Twin Braids', vol: 0, bang: curtain, side: 10, post: (P, G) => {
      for (const s of [-1, 1]) {
        const x = s < 0 ? G.cx - G.hwMax - 1 : G.cx + G.hwMax - 1;
        braid(P, G, x, G.hT + 10, 13); tie(P, x, G.hT + 23, '#f2c230');
      }
    } },
    { n: 'Locs', vol: 1, bang: 3, side: 14, back: { len: 25, w: 2, stripes: true }, post: (P, G) => {
      const { cx, hT, hwMax } = G;
      for (const x of [cx - hwMax - 1, cx - hwMax + 1, cx + hwMax - 2, cx + hwMax]) P.vl(x, hT + 6, hT + 19, shade(G.hc(hT + 10), (x % 2) ? -0.1 : 0.05));
    } },
    { n: 'Cornrows', vol: 0, bang: 1, side: 5, post: (P, G) => { for (let x = G.cx - 6; x < G.cx + 6; x += 3) P.vl(x, G.hT - 1, G.hT + 1, shade(G.skin, -0.15)); } },
    { n: 'Beehive', vol: 1, bang: curtain, side: 9, pre: (P, G) => P.ell(G.cx, G.hT - 4, 7, 7, (x, y) => (x * 3 + y) % 7 === 0 ? shade(G.hc(y), 0.2) : G.hc(y)) },
    { n: 'Emo Swoop', vol: 1, bang: (dx) => (dx < 2 ? 9 : 3), side: 10 },
    { n: 'Flower Updo', vol: 0, bang: curtain, side: 8, pre: (P, G) => bun(P, G, G.cx + 1, G.hT - 2, 4), post: (P, G) => {
      for (const [dx, dy, c] of [[-2, -3, '#ffffff'], [3, -4, '#f7a8c4'], [5, -1, '#ffffff']]) { P.px(G.cx + dx, G.hT + dy, c); P.px(G.cx + dx + 1, G.hT + dy, c); P.px(G.cx + dx, G.hT + dy + 1, c); P.px(G.cx + dx + 1, G.hT + dy + 1, '#f2d24a'); }
    } },
    { n: 'Wolf Cut', vol: 2, bang: (dx) => 4 + (Math.floor(dx + 20) % 3 === 0 ? 1 : 0), side: 12, back: { len: 17, w: 2, wave: true } },
    { n: 'Bedhead', vol: 1, bang: 4, side: 7, post: (P, G) => { const c = G.hc(G.hT); P.px(G.cx + 2, G.hT - 3, c); P.px(G.cx + 3, G.hT - 4, c); P.px(G.cx - 4, G.hT - 3, c); P.px(G.cx - 5, G.hT - 4, c); } },
    { n: 'Comb Over', none: true, post: (P, G) => { for (const y of [G.hT, G.hT + 2]) P.hl(G.cx - 5, G.cx + 5, y, G.hc(y)); P.vl(G.cx - G.hp[8], G.hT + 5, G.hT + 8, G.hc(G.hT)); P.vl(G.cx + G.hp[8] - 1, G.hT + 5, G.hT + 8, G.hc(G.hT)); } },
    { n: 'Undercut', vol: 1, bang: (dx) => (dx < 0 ? 4 : 2), side: 2, post: (P, G) => { const c = S.mix(G.skin, G.hairBase, 0.5); for (let r = 3; r < 8; r++) { P.px(G.cx - G.hp[r], G.hT + r, c); P.px(G.cx + G.hp[r] - 1, G.hT + r, c); } } },
    { n: '60s Flip', vol: 1, bang: 3, side: 12, post: (P, G) => { const y = G.hT + 13, c = G.hc(y); P.hl(G.cx - G.hwMax - 4, G.cx - G.hwMax, y, c); P.hl(G.cx + G.hwMax - 1, G.cx + G.hwMax + 3, y, c); P.px(G.cx - G.hwMax - 4, y - 1, c); P.px(G.cx + G.hwMax + 3, y - 1, c); } },
    { n: 'Anime Spikes', vol: 2, bang: (dx) => 4 + (Math.floor(dx + 20) % 2) * 2, side: 9, pre: (P, G) => {
      const { cx, hT } = G, c = G.hc(hT);
      for (const [x0, h] of [[-9, 5], [-5, 8], [-1, 9], [3, 8], [7, 5]]) for (let i = 0; i < h; i++) P.hl(cx + x0 + Math.floor(i / 3), cx + x0 + 3 - Math.floor(i / 3), hT - i, c);
    } },
    { n: 'Rapunzel', vol: 1, bang: curtain, side: 14, back: { len: 34, w: 2, wave: true }, post: (P, G) => braid(P, G, G.cx + G.hwMax - 1, G.hT + 12, 22) },
    { n: 'Half Up', vol: 1, bang: curtain, side: 13, back: { len: 24, w: 2, wave: true }, pre: (P, G) => bun(P, G, G.cx, G.hT - 1, 2.5) },
    { n: 'Shag', vol: 2, bang: (dx) => 4 + (S.hash(Math.floor(dx + 20), 9) % 2), side: 11, edge: (dx, r) => r > 1 || Math.floor(dx + 20) % 3 !== 1 },
    { n: 'Finger Waves', vol: 0, bang: (dx) => 3 + (Math.floor(dx + 20) % 4 === 0 ? 1 : 0), side: 10, post: (P, G) => { for (let x = G.cx - 6; x < G.cx + 6; x += 2) P.px(x, G.hT + 1, shade(G.hc(G.hT), 0.3)); } },
  ];

  S.drawHairBack = function (P, G, h) {
    if (h.preBack) h.preBack(P, G);
    if (h.back) backShape(P, G, h.back);
  };
  S.drawHairFront = function (P, G, h) {
    if (h.pre) h.pre(P, G);
    if (!h.none) {
      if (h.buzz) {
        const saved = G.hc;
        const base = S.mix(G.skin, G.hairBase === 'rainbow' ? '#333' : G.hairBase, 0.55);
        G.hc = () => base;
        frontShape(P, G, h);
        G.hc = saved;
      } else frontShape(P, G, h);
    }
    if (h.post) h.post(P, G);
  };
})(window);
