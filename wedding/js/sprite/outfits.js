/* Outfits. Each outfit paints:
 *   lo(P,G)   - legwear (drawn before shoes)
 *   up(P,G)   - torso / skirts (drawn after shoes, so gowns cover feet)
 *   back(P,G) - optional bits behind the body (tails, dino tail, wings)
 * and sets G.sleeve = { c, len: 0|1|2, cuff } and optionally G.glove.
 * G.c is the chosen outfit color, G.a the chosen accent color. */
(function (root) {
  'use strict';
  const S = root.S;
  const { shade, mix, pat } = S;

  const colorAt = (col, x, y, G) => (typeof col === 'function' ? col(x, y, x - G.cx, y - G.tt) : col);

  // ---------- body painting helpers ----------
  const B = (S.B = {});
  B.span = (G, y) => {
    const hw = G.thw(y);
    return [G.cx - hw, G.cx + hw - 1];
  };
  // fill torso rows r0..r1 (relative to torso top)
  B.top = (P, G, col, r0 = 0, r1 = G.th - 1) => {
    for (let r = r0; r <= r1; r++) {
      const y = G.tt + r;
      const [x0, x1] = B.span(G, y);
      for (let x = x0; x <= x1; x++) {
        const c = colorAt(col, x, y, G);
        if (c) P.px(x, y, x === x1 ? shade(c, -0.12) : c);
      }
    }
  };
  // V-shaped neckline / shirt front
  B.vee = (P, G, col, w, depth, r0 = 0) => {
    for (let r = 0; r < depth; r++) {
      const half = Math.round(w * (1 - r / depth));
      if (half <= 0) continue;
      const y = G.tt + r0 + r;
      for (let x = G.cx - half; x < G.cx + half; x++) P.px(x, y, colorAt(col, x, y, G));
    }
  };
  B.lapel = (P, G, col, w, depth, r0 = 0) => {
    for (let r = 0; r < depth; r++) {
      const half = Math.round(w * (1 - r / depth));
      const y = G.tt + r0 + r;
      P.px(G.cx - half - 1, y, col);
      P.px(G.cx + half, y, col);
    }
  };
  B.btn = (P, G, col, ...rows) => rows.forEach((r) => P.px(G.cx - 1, G.tt + r, col));
  B.belt = (P, G, col, r, buckle) => {
    const y = G.tt + r;
    const [x0, x1] = B.span(G, y);
    P.hl(x0, x1, y, col);
    if (buckle) P.hl(G.cx - 1, G.cx, y, buckle);
  };
  // legwear. len: full | knee | shorts | capri. o.flare widens the hem, o.socks colors the lower part
  B.pants = (P, G, col, len = 'full', o = {}) => {
    const { legTop } = G;
    for (const L of G.legs) {
      let y1 = L.bot;
      if (len === 'shorts') y1 = Math.min(L.bot, legTop + Math.max(1, Math.round(G.legLen * 0.3)));
      else if (len === 'knee') y1 = Math.min(L.bot, legTop + Math.round(G.legLen * 0.55));
      else if (len === 'capri') y1 = Math.min(L.bot, legTop + Math.round(G.legLen * 0.75));
      for (let y = legTop; y <= y1; y++) {
        const fl = o.flare && y > L.bot - 3 ? 1 : 0;
        for (let x = L.x - (L.side < 0 ? fl : 0); x < L.x + G.lw + (L.side > 0 ? fl : 0); x++) {
          const c = colorAt(col, x, y, G);
          P.px(x, y, x === L.x + G.lw - 1 ? shade(c, -0.1) : c);
        }
      }
      if (o.socks) for (let y = Math.max(legTop, L.bot - (o.sockH || 2) + 1); y <= L.bot; y++) P.hl(L.x, L.x + G.lw - 1, y, o.socks);
    }
    // crotch
    const gx0 = G.legs[0].x + G.lw, gx1 = G.legs[1].x - 1;
    for (let y = legTop; y <= legTop + (len === 'shorts' ? 0 : 1); y++) for (let x = gx0; x <= gx1; x++) P.px(x, y, colorAt(col, x, y, G));
  };
  // skirts & gowns. o.from = torso row to start, o.to = 'floor' | rows below hips, o.flare px per row
  B.skirt = (P, G, col, o = {}) => {
    const y0 = G.tt + (o.from == null ? G.waistR : o.from);
    let y1;
    if (o.to === 'floor') y1 = 58;
    else y1 = Math.min(58, G.legTop + Math.round(G.legLen * (o.to == null ? 0.4 : o.to)));
    if (G.sit && o.to !== 'floor') y1 = Math.min(y1, G.legTop + 1);
    const hipHW = G.thw(G.legTop - 1);
    const startHW = G.thw(y0);
    const fl = o.flare == null ? 0.5 : o.flare;
    const hug = o.hug || 0; // rows that stay narrow before flaring (mermaid)
    for (let y = y0; y <= y1; y++) {
      const k = y - y0;
      let hw;
      if (y < G.legTop) hw = Math.max(G.thw(y), startHW + Math.floor(Math.max(0, k - hug) * fl));
      else hw = Math.max(hipHW, startHW + Math.floor(Math.max(0, k - hug) * fl));
      if (o.bell && y > y1 - 4) hw += Math.max(0, 4 - (y1 - y));
      if (y === y1 && G.walk) hw += (G.frame % 2) ? 1 : 0;
      for (let x = G.cx - hw; x < G.cx + hw; x++) {
        let c = colorAt(col, x, y, G);
        if (!c) continue;
        if (y === y1) c = shade(c, -0.15);
        else if (o.folds && (x - G.cx + 40) % 3 === 0 && y > y0 + 2) c = shade(c, -0.08);
        else if (x === G.cx + hw - 1) c = shade(c, -0.12);
        P.px(x, y, c);
      }
    }
    return y1;
  };
  B.collar = (P, G, col) => {
    P.px(G.cx - 2, G.tt, col);
    P.px(G.cx + 1, G.tt, col);
  };
  B.sleeves = (G, c, len, cuff) => (G.sleeve = { c, len, cuff });

  const WHITE = '#f7f5ef', BLACK = '#25232b', DENIM = '#4a6fa5', KHAKI = '#c9b083';

  // shared tux-ish body
  // patterned colors are fns; anything that needs one flat color (lapels, sleeves) samples it
  const solid = (c) => (typeof c === 'function' ? c(0, 1, 0, 0) : c);
  function suitTop(P, G, jacket, shirt, o = {}) {
    const jc = solid(jacket);
    B.top(P, G, jacket);
    B.vee(P, G, shirt, o.vw || 2, o.vd || 6);
    B.lapel(P, G, shade(jc, o.lapelAmt || 0.18), o.vw || 2, o.vd || 6);
    if (o.btn !== false) B.btn(P, G, shade(jc, -0.35), (o.vd || 6) + 1, (o.vd || 6) + 3);
    B.sleeves(G, jc, 2, solid(o.cuff === undefined ? shirt : o.cuff));
  }
  function bodice(P, G, col, o = {}) {
    B.top(P, G, col, o.r0 || 0);
    if (o.straps) {
      P.px(G.cx - 3, G.tt, col);
      P.px(G.cx + 2, G.tt, col);
    }
    B.sleeves(G, col, o.sleeve || 0);
  }

  S.OUTFITS = [
    // ---- wedding & formal ----
    { n: 'Classic Tux', col: 0, tag: 'formal',
      lo: (P, G) => B.pants(P, G, (x) => (G.legs.some((L) => x === (L.side < 0 ? L.x : L.x + G.lw - 1)) ? shade(G.c, 0.18) : G.c)),
      up: (P, G) => suitTop(P, G, G.c, WHITE) },
    { n: 'White Dinner Jacket', tag: 'formal',
      lo: (P, G) => B.pants(P, G, BLACK),
      up: (P, G) => suitTop(P, G, '#f1ead8', WHITE, { lapelAmt: -0.08 }) },
    { n: '70s Ruffle Tux', col: 18, tag: 'formal',
      lo: (P, G) => B.pants(P, G, G.c, 'full', { flare: true }),
      up: (P, G) => { suitTop(P, G, G.c, (x, y) => (y % 2 ? '#ffffff' : '#dcecff'), { vw: 3, vd: 7 }); } },
    { n: 'Three-Piece Suit', col: 1, tag: 'formal',
      lo: (P, G) => B.pants(P, G, G.c),
      up: (P, G) => { B.top(P, G, G.c); B.vee(P, G, shade(G.c, -0.25), 3, 9); B.vee(P, G, WHITE, 1, 4); B.lapel(P, G, shade(G.c, 0.2), 3, 6); B.btn(P, G, '#d9b448', 5, 7); B.sleeves(G, G.c, 2, WHITE); } },
    { n: 'Linen Suit', col: 6, tag: 'formal',
      lo: (P, G) => B.pants(P, G, shade(G.c, 0.1)),
      up: (P, G) => { suitTop(P, G, G.c, WHITE, { vw: 2, vd: 4 }); B.collar(P, G, WHITE); } },
    { n: 'Velvet Smoking Jacket', col: 8, tag: 'formal',
      lo: (P, G) => B.pants(P, G, BLACK),
      up: (P, G) => { suitTop(P, G, (x, y) => ((x + y) % 4 === 0 ? shade(G.c, 0.15) : G.c), WHITE, { lapelAmt: -0.5 }); B.lapel(P, G, BLACK, 2, 6); } },
    { n: 'Tailcoat', col: 0, tag: 'formal',
      back: (P, G) => { for (const s of [-1, 1]) { const x = s < 0 ? G.cx - 4 : G.cx + 1; P.rect(x, G.legTop - 1, 3, Math.min(7, G.legLen + 1), shade(G.c, -0.1)); } },
      lo: (P, G) => B.pants(P, G, G.c),
      up: (P, G) => { suitTop(P, G, G.c, WHITE, { vd: 7 }); B.vee(P, G, WHITE, 2, 3, G.th - 3); } },
    { n: 'Ball Gown', col: 3, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c); B.vee(P, G, G.skin, 2, 2); B.skirt(P, G, G.c, { to: 'floor', flare: 1.1, folds: true }); B.belt(P, G, shade(G.c, -0.12), G.waistR); } },
    { n: 'Mermaid Gown', col: 5, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c, { straps: true }); B.skirt(P, G, pat.sparkle(G.c), { to: 'floor', flare: 0, hug: 99, bell: true }); } },
    { n: 'A-Line Gown', col: 21, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c, { straps: true }); B.vee(P, G, G.skin, 2, 3); B.skirt(P, G, G.c, { to: 'floor', flare: 0.6, folds: true }); } },
    { n: 'Slip Dress', col: 5, tag: 'formal',
      up: (P, G) => { bodice(P, G, (x, y) => ((x - y) % 5 === 0 ? shade(G.c, 0.3) : G.c), { straps: true, r0: 1 }); B.skirt(P, G, (x, y) => ((x - y) % 5 === 0 ? shade(G.c, 0.3) : G.c), { to: 0.8, flare: 0.25 }); } },
    { n: 'Cocktail Dress', col: 9, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c, { straps: true }); B.skirt(P, G, G.c, { to: 0.45, flare: 0.6 }); B.belt(P, G, G.a, G.waistR, '#d9b448'); } },
    { n: 'Off-Shoulder Gown', col: 8, tag: 'formal',
      up: (P, G) => { B.top(P, G, G.c, 2); const [x0, x1] = B.span(G, G.tt + 1); P.hl(x0 - 1, x1 + 1, G.tt + 1, shade(G.c, 0.1)); B.skirt(P, G, G.c, { to: 'floor', flare: 0.8, folds: true }); B.sleeves(G, null, 0); } },
    { n: 'Polka Dot Swing Dress', col: 9, tag: 'formal',
      up: (P, G) => { const d = (x, y) => ((x + (y % 4 < 2 ? 0 : 2)) % 4 === 0 && y % 2 === 0 ? WHITE : G.c); bodice(P, G, d, { sleeve: 1 }); const y1 = B.skirt(P, G, d, { to: 0.65, flare: 1 }); P.hl(G.cx - 9, G.cx + 8, y1 + 1, WHITE); B.belt(P, G, BLACK, G.waistR); } },
    { n: 'Wide-Leg Jumpsuit', col: 15, tag: 'formal',
      lo: (P, G) => B.pants(P, G, G.c, 'full', { flare: true }),
      up: (P, G) => { B.top(P, G, G.c); B.vee(P, G, G.skin, 2, 4); B.belt(P, G, shade(G.c, -0.2), G.waistR); B.sleeves(G, null, 0); } },
    { n: 'Power Pantsuit', col: 23, tag: 'formal',
      lo: (P, G) => B.pants(P, G, G.c),
      up: (P, G) => { suitTop(P, G, G.c, G.a, { vw: 2, vd: 5, btn: true }); } },
    { n: 'Kilt & Jacket', col: 1, acc: 15, tag: 'formal',
      lo: (P, G) => B.pants(P, G, G.skin, 'full', { socks: '#f0ece0', sockH: Math.max(2, G.legLen - 3) }),
      up: (P, G) => {
        suitTop(P, G, G.c, WHITE, { vd: 5 });
        B.skirt(P, G, pat.plaid(G.a, shade(G.a, -0.3), '#d23a3a'), { from: G.th - 2, to: 0.45, flare: 0.3 });
        P.rect(G.cx - 1, G.legTop, 2, 2, '#f3ead2'); P.px(G.cx - 1, G.legTop, '#7a5236');
      } },
    { n: 'Wrap Dress', col: 16, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c, { sleeve: 1 }); for (let r = 0; r < 6; r++) P.px(G.cx - 3 + r, G.tt + r, shade(G.c, -0.25)); B.skirt(P, G, G.c, { to: 0.7, flare: 0.45 }); P.px(G.cx + 3, G.tt + G.waistR, shade(G.c, 0.3)); } },
    { n: 'Sequin Gown', col: 13, tag: 'formal',
      up: (P, G) => { bodice(P, G, pat.sparkle(G.c), { straps: true }); B.skirt(P, G, pat.sparkle(G.c, 5), { to: 'floor', flare: 0.4 }); } },
    { n: 'Tulle Tutu Dress', col: 23, tag: 'formal',
      up: (P, G) => { bodice(P, G, G.c, { straps: true }); B.skirt(P, G, (x, y) => ((x + y) % 3 === 0 ? shade(G.c, 0.35) : (x * y) % 5 === 0 ? shade(G.c, -0.1) : G.c), { to: 0.35, flare: 1.8 }); } },
    { n: 'Floral Sundress', col: 3, tag: 'formal',
      up: (P, G) => { const f = pat.floral(G.c, ['#ee6b8a', '#f2b53c', '#6db5e6']); bodice(P, G, f, { straps: true }); B.skirt(P, G, f, { to: 0.55, flare: 0.8 }); } },
    { n: 'Embroidered Gown', col: 8, tag: 'formal',
      up: (P, G) => {
        const emb = (x, y) => ((x + y) % 3 === 0 && (x - y) % 2 === 0 ? '#e5c15a' : G.c);
        bodice(P, G, emb, { sleeve: 1 });
        const y1 = B.skirt(P, G, (x, y) => (y > 54 ? (x % 2 ? '#e5c15a' : shade(G.c, -0.1)) : G.c), { to: 'floor', flare: 0.9, folds: true });
        P.hl(G.cx - 12, G.cx + 11, y1 - 2, '#e5c15a');
      } },
    { n: 'Toga', tag: 'formal',
      up: (P, G) => {
        B.top(P, G, (x, y, dx, r) => (dx < r - 3 ? G.skin : WHITE));
        for (let r = 0; r < G.th; r++) P.px(G.cx - 3 + r, G.tt + r, '#d9d2c0');
        B.skirt(P, G, (x, y) => ((x + 40) % 3 === 0 ? '#e3dccb' : WHITE), { to: 0.8, flare: 0.3 });
        B.belt(P, G, '#d9b448', G.waistR); B.sleeves(G, null, 0);
      } },
    // ---- fun & costumes ----
    { n: 'Overalls', acc: 9, tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => {
        B.top(P, G, G.a); B.sleeves(G, G.a, 1);
        B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) < 4 ? DENIM : null), 3);
        B.top(P, G, DENIM, G.th - 3);
        P.vl(G.cx - 3, G.tt, G.tt + 3, DENIM); P.vl(G.cx + 2, G.tt, G.tt + 3, DENIM);
        P.px(G.cx - 3, G.tt + 3, '#f2c94c'); P.px(G.cx + 2, G.tt + 3, '#f2c94c');
        P.rect(G.cx - 2, G.tt + 5, 4, 2, shade(DENIM, -0.15));
      } },
    { n: 'Hazmat Suit', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#f2d230'),
      up: (P, G) => { B.top(P, G, '#f2d230'); P.vl(G.cx - 1, G.tt, G.tt + G.th - 1, '#c7a817'); B.top(P, G, (x, y, dx, r) => (r === 3 && Math.abs(dx) < 3 ? '#2a2a2a' : null)); P.px(G.cx - 2, G.tt + 3, '#f2d230'); B.sleeves(G, '#f2d230', 2, '#2a2a2a'); G.glove = '#2a2a2a'; } },
    { n: 'Police Uniform', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#1f2b4d'),
      up: (P, G) => { B.top(P, G, '#2b3a66'); B.vee(P, G, '#1f2b4d', 1, 3); P.rect(G.cx - 5, G.tt + 2, 2, 2, '#f2c94c'); P.px(G.cx + 3, G.tt + 2, '#1f2b4d'); P.px(G.cx + 4, G.tt + 2, '#1f2b4d'); B.belt(P, G, '#111', G.th - 2, '#c9ccd2'); B.sleeves(G, '#2b3a66', 1); } },
    { n: 'Firefighter', tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x, y) => (y === G.legTop + Math.round(G.legLen * 0.6) ? '#dfe85a' : '#b39a5b')),
      up: (P, G) => { B.top(P, G, (x, y, dx, r) => (r === G.th - 3 || r === 4 ? '#dfe85a' : r === G.th - 2 || r === 5 ? '#c9ccd2' : '#b39a5b')); P.vl(G.cx - 1, G.tt, G.tt + G.th - 1, '#3a3a3a'); B.sleeves(G, '#b39a5b', 2, '#dfe85a'); G.glove = '#3a3a3a'; } },
    { n: 'Clown', tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x) => (x < G.cx ? '#e8474c' : '#f2d230')),
      up: (P, G) => {
        B.top(P, G, (x, y) => (S.hash(x >> 1, y >> 1, 4) % 4 === 0 ? ['#e8474c', '#4a9be0', '#6cc46a'][S.hash(x >> 1, y >> 1, 5) % 3] : '#f7f5ef'));
        const [x0, x1] = B.span(G, G.tt); for (let x = x0 - 1; x <= x1 + 1; x++) P.px(x, G.tt + (x % 2), '#f2a8c8');
        B.btn(P, G, '#e8474c', 4); B.btn(P, G, '#4a9be0', 7); B.sleeves(G, '#f2d230', 2, '#f7f5ef'); G.glove = '#ffffff';
      } },
    { n: 'Astronaut', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#eef0f4'),
      up: (P, G) => { B.top(P, G, '#eef0f4'); P.rect(G.cx - 2, G.tt + 3, 4, 3, '#9aa3b0'); P.px(G.cx - 2, G.tt + 3, '#e8474c'); P.px(G.cx, G.tt + 3, '#6cc46a'); P.px(G.cx + 1, G.tt + 4, '#4a9be0'); P.rect(G.cx - 5, G.tt + 2, 2, 2, '#3456b8'); B.belt(P, G, '#c9ccd2', G.th - 2); B.sleeves(G, '#eef0f4', 2, '#e8474c'); G.glove = '#ffffff'; } },
    { n: 'Chef Whites', tag: 'fun',
      lo: (P, G) => B.pants(P, G, pat.check('#2a2830', '#f7f5ef', 1)),
      up: (P, G) => { B.top(P, G, '#fbfbf8'); for (const r of [2, 4, 6, 8]) { P.px(G.cx - 3, G.tt + r, '#9aa3b0'); P.px(G.cx + 2, G.tt + r, '#9aa3b0'); } B.collar(P, G, '#e8e6df'); B.sleeves(G, '#fbfbf8', 2); } },
    { n: 'Doctor Scrubs', col: 17, tag: 'fun',
      lo: (P, G) => B.pants(P, G, G.c),
      up: (P, G) => { B.top(P, G, G.c); B.vee(P, G, G.skin, 2, 3); P.rect(G.cx - 5, G.tt + 3, 2, 2, shade(G.c, -0.15)); B.sleeves(G, G.c, 1); } },
    { n: 'Park Ranger', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#4e5f3a'),
      up: (P, G) => { B.top(P, G, '#c7b38a'); B.collar(P, G, '#b39f74'); P.rect(G.cx - 5, G.tt + 2, 2, 2, '#f2c94c'); P.rect(G.cx + 3, G.tt + 2, 2, 2, '#7a5236'); P.px(G.cx + 3, G.tt + 2, '#4e8a3a'); B.btn(P, G, '#7a5236', 3, 6); B.belt(P, G, '#4a3022', G.th - 2, '#c9ccd2'); B.sleeves(G, '#c7b38a', 1); } },
    { n: 'Pirate', tag: 'fun',
      lo: (P, G) => B.pants(P, G, pat.stripesH('#f7f5ef', '#d23a3a', 1), 'capri'),
      up: (P, G) => { B.top(P, G, '#f7f2e4'); B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) > 2 ? '#2a2830' : null), 1); B.vee(P, G, G.skin, 2, 4); B.belt(P, G, '#d23a3a', G.th - 2, '#d9b448'); B.sleeves(G, '#f7f2e4', 2); } },
    { n: 'Wizard Robe', col: 19, tag: 'fun',
      up: (P, G) => { const st = (x, y) => (S.hash(x, y, 8) % 13 === 0 ? '#f2d24a' : G.c); B.top(P, G, st); B.vee(P, G, shade(G.c, -0.25), 2, 4); B.skirt(P, G, st, { from: G.th - 3, to: 'floor', flare: 0.4 }); B.belt(P, G, '#d9b448', G.waistR); B.sleeves(G, G.c, 2, shade(G.c, -0.2)); } },
    { n: 'Dino Onesie', col: 15, tag: 'fun',
      back: (P, G) => { const y = G.legTop; for (let i = 0; i < 7; i++) P.rect(G.cx + 4 + i, y - 1 + Math.floor(i / 2), 2, Math.max(1, 3 - (i >> 1)), G.c); },
      lo: (P, G) => B.pants(P, G, G.c),
      up: (P, G) => { B.top(P, G, G.c); B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) < 3 ? shade(G.c, 0.45) : null), 2); B.sleeves(G, G.c, 2); } },
    { n: 'Banana Suit', tag: 'fun',
      lo: (P, G) => B.pants(P, G, G.skin),
      up: (P, G) => { B.top(P, G, '#f6d84a'); B.skirt(P, G, (x, y) => (x === G.cx - 1 ? '#e3be2a' : '#f6d84a'), { from: 0, to: 0.5, flare: 0.15 }); P.hl(G.cx - 1, G.cx, G.tt - 1, '#6b4a20'); B.sleeves(G, '#f6d84a', 1); } },
    { n: 'Hawaiian Shirt', col: 17, tag: 'fun',
      lo: (P, G) => B.pants(P, G, KHAKI, 'shorts'),
      up: (P, G) => { const f = pat.floral(G.c, ['#ffffff', '#f7a8c4', '#f2d24a'], 3); B.top(P, G, f); B.vee(P, G, G.skin, 2, 3); B.collar(P, G, shade(G.c, 0.2)); B.sleeves(G, G.c, 1); } },
    { n: 'Sailor', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#22305e', 'full', { flare: true }),
      up: (P, G) => { B.top(P, G, WHITE); B.top(P, G, '#22305e', 0, 1); B.vee(P, G, WHITE, 2, 4); B.vee(P, G, G.skin, 1, 3); P.rect(G.cx - 1, G.tt + 4, 2, 2, '#d23a3a'); B.sleeves(G, WHITE, 2, '#22305e'); } },
    { n: 'Cowpoke', tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => { B.top(P, G, pat.plaid('#d23a3a', '#9b2a2a', '#f7f5ef')); B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) > 2 ? '#7a5236' : null)); B.belt(P, G, '#4a3022', G.th - 1, '#e5c15a'); P.rect(G.cx - 2, G.tt + G.th - 1, 4, 1, '#e5c15a'); B.sleeves(G, '#d23a3a', 2); } },
    { n: 'Superhero', col: 19, acc: 9, tag: 'fun',
      lo: (P, G) => { B.pants(P, G, G.c); B.pants(P, G, G.a, 'shorts'); },
      up: (P, G) => { B.top(P, G, G.c); const y = G.tt + 3; P.mask(G.cx - 3, y, ['.####.', '##..##', '.####.', '..##..'], { '#': '#f2d24a' }); P.px(G.cx - 1, y + 1, G.a); P.px(G.cx, y + 1, G.a); B.belt(P, G, '#f2d24a', G.th - 2); B.sleeves(G, G.c, 2, G.a); G.glove = G.a; } },
    { n: 'Knight Armor', tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x, y) => (y % 2 ? '#9aa3b0' : '#c9d0da')),
      up: (P, G) => { B.top(P, G, (x, y, dx, r) => (r % 3 === 2 ? '#8a93a2' : dx < -1 ? '#dfe5ee' : '#b9c1cd')); P.rect(G.cx - 1, G.tt + 2, 2, 4, '#d23a3a'); P.hl(G.cx - 2, G.cx + 1, G.tt + 3, '#d23a3a'); B.sleeves(G, '#b9c1cd', 2, '#8a93a2'); G.glove = '#9aa3b0'; } },
    { n: 'Ghost Sheet', tag: 'fun',
      up: (P, G) => { const y1 = B.skirt(P, G, (x, y) => ((x + 40) % 4 === 0 ? '#eceaf2' : '#fbfbff'), { from: 0, to: 'floor', flare: 0.35 }); for (let x = G.cx - 8; x < G.cx + 8; x += 3) P.clear(x, y1); B.sleeves(G, '#fbfbff', 2); G.glove = '#fbfbff'; } },
    { n: 'Lumberjack', tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => { B.top(P, G, pat.check('#c8282f', '#2a1e22', 2)); B.collar(P, G, '#2a1e22'); B.sleeves(G, '#c8282f', 2, '#2a1e22'); } },
    { n: 'Tracksuit', col: 19, tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x) => (G.legs.some((L) => x === (L.side < 0 ? L.x : L.x + G.lw - 1)) ? WHITE : G.c)),
      up: (P, G) => { B.top(P, G, G.c); P.vl(G.cx - 1, G.tt, G.tt + G.th - 1, '#c9ccd2'); B.collar(P, G, WHITE); B.sleeves(G, G.c, 2, WHITE); } },
    { n: 'Mime', tag: 'fun',
      lo: (P, G) => B.pants(P, G, BLACK),
      up: (P, G) => { B.top(P, G, pat.stripesH('#f7f5ef', '#25232b', 1)); B.sleeves(G, '#f7f5ef', 2, '#25232b'); G.glove = '#ffffff'; } },
    { n: 'Hot Dog', tag: 'fun',
      lo: (P, G) => B.pants(P, G, G.skin),
      up: (P, G) => {
        B.skirt(P, G, (x, y, dx) => (Math.abs(dx + 0.5) < 2.5 ? (y % 3 === 0 && Math.abs(dx + 0.5) < 1.5 ? '#f2d230' : '#d2563f') : '#e0a85c'), { from: 0, to: 0.5, flare: 0.1 });
        P.ell(G.cx, G.tt - 1, 2.5, 2, '#d2563f');
        B.sleeves(G, '#e0a85c', 1);
      } },
    { n: 'Bee Costume', tag: 'fun',
      back: (P, G) => { P.ell(G.cx - 7, G.tt + 2, 4, 3, '#dff3ff', 0.85); P.ell(G.cx + 7, G.tt + 2, 4, 3, '#dff3ff', 0.85); },
      lo: (P, G) => B.pants(P, G, BLACK),
      up: (P, G) => { B.skirt(P, G, (x, y) => (Math.floor((y - G.tt) / 2) % 2 ? '#2a2830' : '#f6c42a'), { from: 0, to: 0.2, flare: 0.35 }); B.sleeves(G, BLACK, 1); } },
    { n: 'Scuba Wetsuit', tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x) => (G.legs.some((L) => x === L.x) ? '#2f9fd8' : '#1d1d24')),
      up: (P, G) => { B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) > 3 ? '#2f9fd8' : '#1d1d24')); P.vl(G.cx - 1, G.tt, G.tt + G.th - 1, '#5a5a6a'); B.sleeves(G, '#1d1d24', 2, '#2f9fd8'); } },
    { n: 'Trail Hiker', col: 15, tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#9a8a62', 'knee', { socks: '#e8e2d0', sockH: 2 }),
      up: (P, G) => { B.top(P, G, G.c); B.collar(P, G, shade(G.c, -0.2)); P.rect(G.cx + 2, G.tt + 3, 2, 2, shade(G.c, -0.18)); B.sleeves(G, G.c, 1); } },
    { n: 'Referee', tag: 'fun',
      lo: (P, G) => B.pants(P, G, BLACK),
      up: (P, G) => { B.top(P, G, pat.stripesV('#f7f5ef', '#25232b', 1)); B.collar(P, G, BLACK); B.sleeves(G, '#f7f5ef', 1); } },
    { n: 'Tie-Dye', tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => { B.top(P, G, (x, y) => S.RAINBOW[Math.floor(Math.hypot(x - G.cx, y - G.tt - 5) / 1.5) % 6]); B.sleeves(G, '#9a6ad8', 1); } },
    { n: 'Pajamas', col: 21, tag: 'fun',
      lo: (P, G) => B.pants(P, G, (x, y) => ((x + y) % 5 === 0 ? '#fff6a8' : G.c)),
      up: (P, G) => { B.top(P, G, (x, y) => ((x + y) % 5 === 0 ? '#fff6a8' : G.c)); B.collar(P, G, shade(G.c, 0.3)); B.btn(P, G, WHITE, 2, 5, 8); B.sleeves(G, G.c, 2, shade(G.c, 0.3)); } },
    { n: 'Tuxedo T-Shirt', tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => { B.top(P, G, '#2a2830'); B.vee(P, G, '#f7f5ef', 2, 6); P.hl(G.cx - 2, G.cx + 1, G.tt + 1, '#2a2830'); P.px(G.cx - 1, G.tt + 3, '#2a2830'); P.px(G.cx - 1, G.tt + 5, '#2a2830'); B.sleeves(G, '#2a2830', 1); } },
    { n: 'Beach Day', col: 24, tag: 'fun',
      lo: (P, G) => B.pants(P, G, pat.floral(G.c, ['#ffffff', '#f2d24a']), 'shorts'),
      up: (P, G) => { B.top(P, G, '#f7f5ef'); B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) > 3.5 ? G.skin : null), 0, 3); B.sleeves(G, null, 0); } },
    { n: 'Sweater & Jeans', col: 14, tag: 'fun',
      lo: (P, G) => B.pants(P, G, DENIM),
      up: (P, G) => { B.top(P, G, (x, y) => (y % 3 === 0 && x % 2 ? shade(G.c, -0.12) : G.c)); B.top(P, G, shade(G.c, -0.15), G.th - 1); B.collar(P, G, shade(G.c, -0.15)); B.sleeves(G, G.c, 2, shade(G.c, -0.15)); } },
    { n: 'Hoodie & Joggers', col: 2, tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#4a4a55', 'full', { socks: '#4a4a55' }),
      up: (P, G) => { B.top(P, G, G.c); P.rect(G.cx - 3, G.tt + G.th - 4, 6, 2, shade(G.c, -0.12)); P.vl(G.cx - 2, G.tt, G.tt + 2, '#f7f5ef'); P.vl(G.cx + 1, G.tt, G.tt + 2, '#f7f5ef'); B.sleeves(G, G.c, 2, shade(G.c, -0.15)); } },
    { n: 'Cheer Uniform', col: 9, tag: 'fun',
      up: (P, G) => { B.top(P, G, G.c); B.vee(P, G, WHITE, 2, 4); B.skirt(P, G, (x) => ((x + 40) % 3 === 0 ? WHITE : G.c), { to: 0.3, flare: 0.8 }); B.sleeves(G, null, 0); } },
    { n: 'Frog Suit', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#6cc46a'),
      up: (P, G) => { B.top(P, G, '#6cc46a'); B.top(P, G, (x, y, dx) => (Math.abs(dx + 0.5) < 3 ? '#dff2b6' : null), 2); B.sleeves(G, '#6cc46a', 2); G.glove = '#6cc46a'; } },
    { n: 'Lab Tech', tag: 'fun',
      lo: (P, G) => B.pants(P, G, '#4a4a55'),
      up: (P, G) => { B.top(P, G, '#ffffff'); B.vee(P, G, '#7fb3e0', 1, 4); P.rect(G.cx - 5, G.tt + 3, 2, 2, '#e8e8f0'); P.px(G.cx - 5, G.tt + 2, '#3456b8'); B.sleeves(G, '#ffffff', 2); G.glove = '#8ad1f0'; } },
  ];
})(window);
