/* Palettes and face parts: heads, eyes, brows, noses, mouths, facial hair, marks, piercings.
 * Every face function gets (P, G): P = painter, G = geometry/context for this render. */
(function (root) {
  'use strict';
  const S = root.S;
  const { shade, mix, DARK } = S;
  const WHITE = '#ffffff';
  const TEAR = '#7cc8f4';
  const PINK = '#f0849a';

  // ---------- palettes ----------
  S.SKIN = [
    ['Porcelain', '#fde9dc'], ['Ivory', '#f9dcc4'], ['Peach', '#f5c6a5'], ['Sand', '#eab58d'],
    ['Honey', '#dca173'], ['Golden', '#c98a59'], ['Caramel', '#b17447'], ['Bronze', '#985f37'],
    ['Chestnut', '#7d4a2b'], ['Umber', '#643a22'], ['Espresso', '#4d2c1b'], ['Ebony', '#3a2116'],
    ['Mint', '#b5e6c8'], ['Lavender', '#cdbdf0'], ['Sky', '#b0d8f5'], ['Pumpkin', '#f5a463'],
    ['Zombie', '#a7bf98'], ['Smurf', '#6f9be0'], ['Bubblegum', '#f7b6cf'], ['Robot', '#c5ccd6'],
  ];
  S.HAIR_COLORS = [
    ['Black', '#1f1a1d'], ['Soft Black', '#3a2e2b'], ['Espresso', '#4a3022'], ['Chestnut', '#6e4129'],
    ['Brown', '#8a5a36'], ['Light Brown', '#a8784a'], ['Auburn', '#8f3b25'], ['Ginger', '#c8612b'],
    ['Strawberry', '#e09a6c'], ['Honey', '#d6a85a'], ['Blonde', '#ecd08a'], ['Platinum', '#f3ecd4'],
    ['Silver', '#b9b9c2'], ['Gray', '#8b8a90'], ['Snow', '#f4f2ef'], ['Bubblegum', '#f59ac0'],
    ['Cherry', '#d8344b'], ['Grape', '#8c5ad1'], ['Ocean', '#3f78d8'], ['Teal', '#2fb3a4'],
    ['Lime', '#9bd34a'], ['Rainbow', 'rainbow'],
  ];
  S.RAINBOW = ['#e8474c', '#f39a3c', '#f4d24a', '#6cc46a', '#4a9be0', '#9a6ad8'];
  S.EYE_COLORS = [
    ['Brown', '#6b4127'], ['Dark Brown', '#3b2418'], ['Hazel', '#8a7036'], ['Green', '#4c9a5a'],
    ['Blue', '#4a86c8'], ['Gray', '#7f8c99'], ['Amber', '#c98a2c'], ['Violet', '#8a5ac8'],
    ['Red', '#c43b3b'], ['Black', '#1b1b22'], ['Gold', '#e3b53c'], ['Pink', '#e77fb4'],
  ];
  S.LIP_COLORS = [
    ['Natural', null], ['Rose', '#d97a85'], ['Red', '#c8283c'], ['Berry', '#962a55'], ['Coral', '#f0765f'],
    ['Plum', '#6b2d55'], ['Black', '#2a1e26'], ['Gloss', '#f4a3b8'], ['Blue', '#4b6fd1'], ['Gold', '#d4a531'],
  ];
  S.CLOTH = [
    ['Black', '#2a2830'], ['Charcoal', '#4a4a55'], ['Gray', '#9c9aa6'], ['White', '#f7f5ef'],
    ['Ivory', '#f3ead2'], ['Champagne', '#e8d3a9'], ['Tan', '#c9a77c'], ['Brown', '#7a5236'],
    ['Burgundy', '#7d1f35'], ['Red', '#d23a3a'], ['Coral', '#f2775f'], ['Peach', '#f7b48f'],
    ['Mustard', '#e0a92f'], ['Gold', '#d9b448'], ['Sage', '#a3b98f'], ['Emerald', '#1f8a5b'],
    ['Forest', '#2f5a3a'], ['Teal', '#278b8b'], ['Powder Blue', '#a9cbea'], ['Royal', '#3456b8'],
    ['Navy', '#22305e'], ['Lavender', '#c3b0e6'], ['Plum', '#6c3d7a'], ['Blush', '#f3c1c8'],
    ['Hot Pink', '#ee4f9a'], ['Rust', '#b4532a'],
  ];

  // ---------- heads (half-width per row, 15 rows) ----------
  S.HEADS = [
    { n: 'Round', p: [4, 6, 7, 7, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 4] },
    { n: 'Oval', p: [4, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 3] },
    { n: 'Square', p: [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6] },
    { n: 'Heart', p: [5, 7, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5, 4, 2] },
    { n: 'Moon', p: [5, 7, 8, 9, 9, 9, 9, 9, 9, 9, 9, 8, 8, 7, 5] },
    { n: 'Pear', p: [4, 5, 6, 6, 7, 7, 7, 8, 8, 8, 8, 8, 8, 7, 5] },
    { n: 'Bean', p: [3, 5, 6, 7, 7, 8, 8, 8, 8, 8, 8, 8, 7, 6, 4] },
    { n: 'Diamond', p: [3, 4, 5, 6, 7, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3] },
  ];

  S.drawHead = function (P, G) {
    const { cx, hT, hp, skin } = G;
    const sd = shade(skin, -0.1), sb = shade(skin, -0.16);
    for (let r = 0; r < 15; r++) {
      const hw = hp[r], y = hT + r;
      for (let x = cx - hw; x < cx + hw; x++) {
        P.px(x, y, r === 14 ? sb : x >= cx + hw - 1 ? sd : skin);
      }
    }
    // ears
    const ew = hp[8];
    for (const s of [-1, 1]) {
      const x = s < 0 ? cx - ew - 1 : cx + ew;
      P.vl(x, hT + 7, hT + 9, s < 0 ? skin : sd);
      P.px(x, hT + 8, sb);
    }
  };

  // ---------- eyes ----------
  // each: (P, x, y, s, G) where x = left column of the 2px eye, y = top row, s = -1 left / 1 right
  const wide = (x, s) => (s < 0 ? x - 1 : x); // 3-wide box grows outward
  S.EYES = [
    { n: 'Bean', f: (P, x, y, s, G) => { x += G.look; P.rect(x, y, 2, 3, DARK); P.px(x, y, WHITE); P.px(x + 1, y + 2, G.ec); } },
    { n: 'Dot', f: (P, x, y, s, G) => { P.rect(x + G.look, y + 1, 2, 2, DARK); } },
    { n: 'Sparkle', f: (P, x, y, s, G) => {
      const w = wide(x, s) + G.look;
      P.rect(w, y, 3, 3, G.ec); P.hl(w, w + 2, y, DARK); P.px(w + 1, y + 1, DARK); P.px(w, y + 1, WHITE); P.px(w + 2, y + 2, shade(G.ec, 0.4));
    } },
    { n: 'Wide', f: (P, x, y, s, G) => { const w = wide(x, s); P.rect(w, y, 3, 3, WHITE); P.rect(x + G.look, y + 1, 2, 2, DARK); } },
    { n: 'Happy', f: (P, x, y, s) => { const w = wide(x, s); P.px(w, y + 2, DARK); P.px(w + 1, y + 1, DARK); P.px(w + 2, y + 2, DARK); } },
    { n: 'Sleepy', f: (P, x, y, s, G) => { const w = wide(x, s); P.hl(w, w + 2, y + 1, DARK); P.rect(x + G.look, y + 2, 2, 1, G.ec); } },
    { n: 'Wink', f: (P, x, y, s, G) => {
      if (s > 0) { P.px(x, y + 1, DARK); P.px(x + 1, y + 2, DARK); P.px(x, y + 3, DARK); return; }
      P.rect(x + G.look, y, 2, 3, DARK); P.px(x + G.look, y, WHITE);
    } },
    { n: 'Lashes', f: (P, x, y, s, G) => {
      P.rect(x + G.look, y, 2, 3, DARK); P.px(x + G.look, y, WHITE); P.px(x + 1 + G.look, y + 2, G.ec);
      P.px(s < 0 ? x - 1 : x + 2, y - 1, DARK); P.px(s < 0 ? x - 1 : x + 2, y, DARK);
    } },
    { n: 'Stars', f: (P, x, y, s, G) => { const w = wide(x, s) + G.look; const c = '#f2c230'; P.px(w + 1, y, c); P.hl(w, w + 2, y + 1, c); P.px(w + 1, y + 2, c); P.px(w + 1, y + 1, WHITE); } },
    { n: 'Hearts', f: (P, x, y, s) => { const w = wide(x, s); const c = '#ee4f7a'; P.px(w, y, c); P.px(w + 2, y, c); P.hl(w, w + 2, y + 1, c); P.px(w + 1, y + 2, c); } },
    { n: 'Cat', f: (P, x, y, s, G) => { const w = wide(x, s); P.rect(w, y, 3, 3, G.ec); P.vl(w + 1 + G.look, y, y + 2, DARK); P.px(w, y, shade(G.ec, 0.5)); } },
    { n: 'Determined', f: (P, x, y, s, G) => { P.rect(x + G.look, y + 1, 2, 2, DARK); P.px(x + G.look + (s < 0 ? 0 : 1), y + 1, G.ec); P.px(s < 0 ? x + 1 : x, y, DARK); } },
    { n: 'Dizzy', f: (P, x, y, s) => { const w = wide(x, s); P.rect(w, y, 3, 3, DARK); P.px(w + 1, y + 1, WHITE); P.px(w + 2, y, WHITE); } },
    { n: 'Teary', f: (P, x, y, s, G) => {
      const w = wide(x, s) + G.look;
      P.rect(w, y, 3, 3, G.ec); P.hl(w, w + 2, y, DARK); P.px(w, y + 1, WHITE); P.px(w + 1, y + 2, WHITE); P.hl(w, w + 2, y + 3, TEAR, 0.7);
    } },
    { n: 'Tiny', f: (P, x, y, s, G) => { P.vl(x + (s < 0 ? 1 : 0) + G.look, y + 1, y + 2, DARK); } },
    { n: 'Glow', f: (P, x, y, s, G) => { P.rect(x, y, 2, 3, G.ec); P.rect(x, y + 1, 2, 1, WHITE); } },
    { n: 'Anime', f: (P, x, y, s, G) => {
      const w = wide(x, s) + G.look;
      P.rect(w, y - 1, 3, 4, G.ec); P.hl(w - (s < 0 ? 1 : 0), w + 2 + (s > 0 ? 1 : 0), y - 1, DARK);
      P.rect(w + 1, y, 1, 2, DARK); P.px(w, y, WHITE); P.px(w + 2, y + 2, shade(G.ec, 0.5));
    } },
    { n: 'Smiley', f: (P, x, y, s) => { const w = wide(x, s); P.px(w, y, DARK); P.px(w + 1, y + 1, DARK); P.px(w + 2, y, DARK); } },
    { n: 'Button', f: (P, x, y, s) => { const w = wide(x, s); P.rect(w, y, 3, 3, '#1b1b22'); P.px(w, y, '#5a5a6a'); P.px(w + 2, y + 2, '#5a5a6a'); } },
    { n: 'Tired', f: (P, x, y, s, G) => { P.rect(x + G.look, y + 1, 2, 2, DARK); P.hl(x, x + 1, y + 3, shade(G.skin, -0.25)); P.hl(x, x + 1, y, shade(G.skin, -0.12)); } },
  ];
  // closed eyes (sleep / blink / happy crying)
  S.closedEye = function (P, x, y, s) {
    const w = wide(x, s);
    P.hl(w, w + 2, y + 2, DARK);
  };

  // ---------- brows ----------
  // (P, x, y, s, c): x = left col of eye, y = brow row
  S.BROWS = [
    { n: 'None', f: () => {} },
    { n: 'Soft', f: (P, x, y, s, c) => P.hl(x, x + 1, y, c) },
    { n: 'Thick', f: (P, x, y, s, c) => { const w = wide(x, s); P.hl(w, w + 2, y, c); P.hl(w, w + 2, y - 1, c); } },
    { n: 'Arched', f: (P, x, y, s, c) => { const w = wide(x, s); P.px(w, y, c); P.px(w + 1, y - 1, c); P.px(w + 2, y, c); } },
    { n: 'Angry', f: (P, x, y, s, c) => { const w = wide(x, s); if (s < 0) { P.px(w, y - 1, c); P.px(w + 1, y, c); P.px(w + 2, y + 1, c); } else { P.px(w, y + 1, c); P.px(w + 1, y, c); P.px(w + 2, y - 1, c); } } },
    { n: 'Worried', f: (P, x, y, s, c) => { const w = wide(x, s); if (s > 0) { P.px(w, y - 1, c); P.px(w + 1, y, c); P.px(w + 2, y, c); } else { P.px(w, y, c); P.px(w + 1, y, c); P.px(w + 2, y - 1, c); } } },
    { n: 'Unibrow', f: (P, x, y, s, c) => { const w = wide(x, s); P.hl(w, w + 2, y, c); if (s < 0) P.hl(w + 3, w + 7, y, c); } },
    { n: 'Bushy', f: (P, x, y, s, c) => { const w = wide(x, s); P.hl(w - (s < 0 ? 1 : 0), w + 2 + (s > 0 ? 1 : 0), y, c); P.px(w + 1, y - 1, c); P.px(s < 0 ? w : w + 2, y - 1, c); } },
    { n: 'Noble Dots', f: (P, x, y, s, c) => P.rect(x, y - 1, 2, 1, c) },
    { n: 'Skeptic', f: (P, x, y, s, c) => { if (s > 0) P.hl(x, x + 1, y - 2, c), P.px(x - 1, y - 1, c); else P.hl(x, x + 1, y, c); } },
    { n: 'Wavy', f: (P, x, y, s, c) => { const w = wide(x, s); P.px(w, y, c); P.px(w + 1, y - 1, c); P.px(w + 2, y, c); P.px(w + 3 - (s < 0 ? 0 : 0), y - 1, c); } },
    { n: 'Sharp', f: (P, x, y, s, c) => { const w = wide(x, s); P.hl(w, w + 2, y, c); P.px(s < 0 ? w : w + 2, y - 1, c); } },
  ];

  // ---------- noses ----------
  S.NOSES = [
    { n: 'None', f: () => {} },
    { n: 'Dot', f: (P, G) => P.px(G.cx - 1, G.hT + 10, shade(G.skin, -0.25)) },
    { n: 'Button', f: (P, G) => { P.hl(G.cx - 1, G.cx, G.hT + 10, shade(G.skin, -0.18)); P.px(G.cx - 1, G.hT + 9, shade(G.skin, 0.25)); } },
    { n: 'Long', f: (P, G) => { const c = shade(G.skin, -0.18); P.vl(G.cx, G.hT + 8, G.hT + 10, c); P.px(G.cx - 1, G.hT + 10, c); } },
    { n: 'Pointy', f: (P, G) => { const c = shade(G.skin, -0.2); P.px(G.cx, G.hT + 9, c); P.hl(G.cx, G.cx + 1, G.hT + 10, c); } },
    { n: 'Round', f: (P, G) => { P.rect(G.cx - 1, G.hT + 9, 2, 2, shade(G.skin, -0.12)); P.px(G.cx - 1, G.hT + 9, shade(G.skin, 0.2)); } },
    { n: 'Wide', f: (P, G) => P.hl(G.cx - 2, G.cx + 1, G.hT + 10, shade(G.skin, -0.18)) },
    { n: 'Upturned', f: (P, G) => { const c = shade(G.skin, -0.3); P.px(G.cx - 2, G.hT + 10, c); P.px(G.cx + 1, G.hT + 10, c); } },
    { n: 'Clown', f: (P, G) => { P.ell(G.cx, G.hT + 10, 1.8, 1.6, '#e8343f'); P.px(G.cx - 1, G.hT + 9, '#ff9a9a'); } },
    { n: 'Piggy', f: (P, G) => { P.rect(G.cx - 2, G.hT + 9, 4, 2, '#f4a6b4'); P.px(G.cx - 1, G.hT + 10, '#c0607a'); P.px(G.cx, G.hT + 10, '#c0607a'); } },
  ];

  // ---------- mouths ----------
  const TEETH = '#fbfaf5', TONGUE = '#ef7f93', INNER = '#5a2232';
  S.MOUTHS = [
    { n: 'Smile', f: (P, G, c) => { const { cx, mY } = G; P.px(cx - 2, mY, c); P.px(cx + 1, mY, c); P.hl(cx - 1, cx, mY + 1, c); } },
    { n: 'Grin', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, TEETH); P.hl(cx - 2, cx + 1, mY + 1, INNER); P.hl(cx - 1, cx, mY + 1, TONGUE); P.px(cx - 3, mY, c); P.px(cx + 2, mY, c); } },
    { n: 'Open', f: (P, G) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, INNER); P.hl(cx - 1, cx, mY + 1, TONGUE); P.px(cx - 2, mY + 1, INNER); P.px(cx + 1, mY + 1, INNER); } },
    { n: 'Smirk', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx, mY + 1, c); P.px(cx + 1, mY, c); } },
    { n: 'Cat', f: (P, G, c) => { const { cx, mY } = G; P.px(cx - 3, mY, c); P.px(cx - 2, mY + 1, c); P.px(cx - 1, mY, c); P.px(cx, mY, c); P.px(cx + 1, mY + 1, c); P.px(cx + 2, mY, c); } },
    { n: 'Oh', f: (P, G) => { const { cx, mY } = G; P.rect(cx - 1, mY, 2, 2, INNER); } },
    { n: 'Tongue', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, c); P.rect(cx - 1, mY + 1, 2, 1, TONGUE); P.px(cx, mY + 2, shade(TONGUE, -0.15)); } },
    { n: 'Fangs', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, c); P.px(cx - 2, mY + 1, TEETH); P.px(cx + 1, mY + 1, TEETH); } },
    { n: 'Buck Teeth', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, c); P.rect(cx - 1, mY + 1, 2, 1, TEETH); } },
    { n: 'Flat', f: (P, G, c) => P.hl(G.cx - 2, G.cx + 1, G.mY, c) },
    { n: 'Pout', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 1, cx, mY, c); P.px(cx - 2, mY + 1, c); P.px(cx + 1, mY + 1, c); } },
    { n: 'Kissy', f: (P, G, c) => { const { cx, mY } = G; const k = G.lip || '#d9506a'; P.px(cx - 1, mY, k); P.px(cx, mY + 1, k); P.px(cx - 1, mY + 1, shade(k, 0.3)); P.px(cx, mY, shade(k, 0.3)); } },
    { n: 'Gap Tooth', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, TEETH); P.px(cx, mY, INNER); P.hl(cx - 2, cx + 1, mY + 1, c); } },
    { n: 'LOL', f: (P, G) => { const { cx, mY } = G; P.rect(cx - 3, mY, 6, 2, INNER); P.hl(cx - 3, cx + 2, mY, TEETH); P.hl(cx - 1, cx, mY + 1, TONGUE); } },
    { n: 'Braces', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 2, cx + 1, mY, TEETH); P.px(cx - 2, mY, '#9aa3b0'); P.px(cx, mY, '#9aa3b0'); P.hl(cx - 1, cx, mY + 1, c); } },
    { n: 'Blep', f: (P, G, c) => { const { cx, mY } = G; P.hl(cx - 1, cx, mY, c); P.px(cx, mY + 1, TONGUE); } },
    { n: 'Wobbly', f: (P, G, c) => { const { cx, mY } = G; P.px(cx - 3, mY + 1, c); P.px(cx - 2, mY, c); P.px(cx - 1, mY + 1, c); P.px(cx, mY, c); P.px(cx + 1, mY + 1, c); P.px(cx + 2, mY, c); } },
    { n: 'Uwu', f: (P, G, c) => { const { cx, mY } = G; P.px(cx - 1, mY, c); P.px(cx, mY, c); P.px(cx - 2, mY - 1, c); P.px(cx + 1, mY - 1, c); } },
    { n: 'Big Smile', f: (P, G, c) => { const { cx, mY } = G; P.px(cx - 3, mY - 1, c); P.px(cx + 2, mY - 1, c); P.hl(cx - 2, cx + 1, mY, c); P.hl(cx - 1, cx, mY + 1, TONGUE); } },
    { n: 'Toothy', f: (P, G, c) => { const { cx, mY } = G; P.rect(cx - 2, mY, 4, 2, TEETH); P.hl(cx - 2, cx + 1, mY + 1, shade(TEETH, -0.15)); P.px(cx - 3, mY, c); P.px(cx + 2, mY, c); } },
  ];
  // talking mouth frames
  S.talkMouth = function (P, G, frame) {
    const { cx, mY } = G;
    if (frame % 2) { P.rect(cx - 1, mY, 2, 2, INNER); P.px(cx, mY + 1, TONGUE); }
    else { P.hl(cx - 2, cx + 1, mY, INNER); P.hl(cx - 1, cx, mY + 1, TONGUE); }
  };

  // ---------- facial hair ----------
  // { under(P,G,c) drawn before the mouth, over(P,G,c) drawn after }
  function beardRows(P, G, c, r0, extra, keepMouth) {
    const { cx, hT, hp } = G;
    for (let r = r0; r < 15; r++) {
      const hw = hp[r];
      for (let x = cx - hw; x < cx + hw; x++) {
        if (keepMouth && r >= 11 && r <= 13 && x >= cx - 3 && x <= cx + 2) continue;
        P.px(x, hT + r, (x + r) % 3 === 0 ? shade(c, -0.12) : c);
      }
    }
    for (let i = 1; i <= extra; i++) {
      const hw = Math.max(1, hp[14] - i);
      P.hl(cx - hw, cx + hw - 1, hT + 14 + i, i === extra ? shade(c, -0.15) : c);
    }
  }
  const stache = (P, G, c, w) => P.hl(G.cx - w, G.cx + w - 1, G.mY - 1, c);
  S.FACIAL_HAIR = [
    { n: 'None' },
    { n: 'Stubble', under: (P, G) => { const { cx, hT, hp } = G; const c = mix(G.skin, G.hairBase, 0.45); for (let r = 11; r < 15; r++) for (let x = cx - hp[r]; x < cx + hp[r]; x++) if ((x + r) % 2 === 0 && !(r === 12 && x >= cx - 2 && x <= cx + 1)) P.px(x, hT + r, c); } },
    { n: 'Mustache', over: (P, G, c) => { stache(P, G, c, 3); P.px(G.cx - 1, G.mY - 1, shade(c, -0.2)); } },
    { n: 'Handlebar', over: (P, G, c) => { stache(P, G, c, 3); P.px(G.cx - 4, G.mY - 2, c); P.px(G.cx + 3, G.mY - 2, c); P.px(G.cx - 5, G.mY - 3, c); P.px(G.cx + 4, G.mY - 3, c); } },
    { n: 'Walrus', over: (P, G, c) => { stache(P, G, c, 4); P.hl(G.cx - 4, G.cx + 3, G.mY, c); P.px(G.cx - 4, G.mY + 1, c); P.px(G.cx + 3, G.mY + 1, c); } },
    { n: 'Pencil', over: (P, G, c) => { P.hl(G.cx - 3, G.cx - 1, G.mY - 1, c); P.hl(G.cx, G.cx + 2, G.mY - 1, c); } },
    { n: 'Goatee', under: (P, G, c) => { const { cx, hT } = G; P.rect(cx - 2, hT + 13, 4, 2, c); P.hl(cx - 1, cx, hT + 15, c); }, over: (P, G, c) => stache(P, G, c, 2) },
    { n: 'Soul Patch', under: (P, G, c) => P.rect(G.cx - 1, G.hT + 14, 2, 1, c) },
    { n: 'Chinstrap', under: (P, G, c) => { const { cx, hT, hp } = G; for (let r = 7; r < 15; r++) { P.px(cx - hp[r], hT + r, c); P.px(cx + hp[r] - 1, hT + r, c); } P.hl(cx - hp[14], cx + hp[14] - 1, hT + 14, c); } },
    { n: 'Short Beard', under: (P, G, c) => beardRows(P, G, c, 11, 1, true), over: (P, G, c) => stache(P, G, c, 3) },
    { n: 'Full Beard', under: (P, G, c) => { beardRows(P, G, c, 9, 3, true); }, over: (P, G, c) => stache(P, G, c, 3) },
    { n: 'Mutton Chops', under: (P, G, c) => { const { cx, hT, hp } = G; for (let r = 7; r < 13; r++) { P.hl(cx - hp[r], cx - hp[r] + 2, hT + r, c); P.hl(cx + hp[r] - 3, cx + hp[r] - 1, hT + r, c); } }, over: (P, G, c) => stache(P, G, c, 3) },
    { n: 'Wizard Beard', under: (P, G, c) => {
      beardRows(P, G, c, 10, 2, true);
      const { cx, hT } = G;
      for (let i = 0; i < 9; i++) { const hw = Math.max(1, 5 - (i >> 1)); P.hl(cx - hw, cx + hw - 1, hT + 17 + i, i % 3 === 0 ? shade(c, -0.12) : c); }
    }, over: (P, G, c) => { stache(P, G, c, 4); } },
    { n: 'Viking Braids', under: (P, G, c) => {
      beardRows(P, G, c, 10, 2, true);
      const { cx, hT } = G;
      for (const bx of [cx - 3, cx + 1]) for (let i = 0; i < 6; i++) P.rect(bx, hT + 17 + i, 2, 1, i % 2 ? shade(c, -0.2) : c);
      P.hl(cx - 3, cx - 2, hT + 20, '#d9b448'); P.hl(cx + 1, cx + 2, hT + 20, '#d9b448');
    }, over: (P, G, c) => stache(P, G, c, 4) },
    { n: 'Fu Manchu', over: (P, G, c) => { stache(P, G, c, 2); P.vl(G.cx - 3, G.mY - 1, G.mY + 3, c); P.vl(G.cx + 2, G.mY - 1, G.mY + 3, c); } },
  ];

  // ---------- marks (bitmask) ----------
  S.MARKS = [
    { n: 'Blush', f: (P, G) => { const y = G.hT + 10; P.hl(G.cx - 7, G.cx - 6, y, PINK, 0.75); P.hl(G.cx + 5, G.cx + 6, y, PINK, 0.75); } },
    { n: 'Freckles', f: (P, G) => { const c = shade(G.skin, -0.3), y = G.hT + 10; for (const [dx, dy] of [[-6, 0], [-5, 1], [-4, 0], [3, 0], [4, 1], [5, 0]]) P.px(G.cx + dx, y + dy, c); } },
    { n: 'Beauty Mark', f: (P, G) => P.px(G.cx + 3, G.hT + 11, '#3b2418') },
    { n: 'Cheek Heart', f: (P, G) => { const x = G.cx - 7, y = G.hT + 10, c = '#e8344f'; P.px(x, y, c); P.px(x + 2, y, c); P.hl(x, x + 2, y + 1, c); P.px(x + 1, y + 2, c); } },
    { n: 'Star Sticker', f: (P, G) => { const x = G.cx + 5, y = G.hT + 9, c = '#f2c230'; P.px(x + 1, y, c); P.hl(x, x + 2, y + 1, c); P.px(x, y + 2, c); P.px(x + 2, y + 2, c); } },
    { n: 'Scar', f: (P, G) => { const c = shade(G.skin, -0.3); P.vl(G.cx + 4, G.hT + 5, G.hT + 10, c); P.px(G.cx + 3, G.hT + 7, c); P.px(G.cx + 5, G.hT + 7, c); } },
    { n: 'Bandaid', f: (P, G) => { P.rect(G.cx - 7, G.hT + 10, 3, 2, '#f1c79b'); P.px(G.cx - 6, G.hT + 10, '#d9a46f'); } },
    { n: 'Eye Bags', f: (P, G) => { const c = shade(G.skin, -0.18); P.hl(G.eyL - 1, G.eyL + 1, G.eyY + 3, c); P.hl(G.eyR, G.eyR + 2, G.eyY + 3, c); } },
    { n: 'War Paint', f: (P, G) => { const c = '#3a7bd5'; P.hl(G.cx - 7, G.cx - 5, G.hT + 10, c); P.hl(G.cx - 7, G.cx - 5, G.hT + 12, c); P.hl(G.cx + 4, G.cx + 6, G.hT + 10, c); P.hl(G.cx + 4, G.cx + 6, G.hT + 12, c); } },
    { n: 'Glitter', f: (P, G) => { for (const [dx, dy] of [[-7, 6], [-6, 8], [6, 6], [5, 8], [-5, 5], [4, 5]]) P.px(G.cx + dx, G.hT + dy, ['#fff6a8', '#ffd1f0', '#bfefff'][(dx + 9) % 3]); } },
    { n: 'Rosy Nose', f: (P, G) => P.hl(G.cx - 1, G.cx, G.hT + 10, '#f08080') },
    { n: 'Kiss Mark', f: (P, G) => { const c = '#d9265a', x = G.cx + 4, y = G.hT + 11; P.hl(x, x + 2, y, c); P.px(x + 1, y + 1, c); } },
  ];

  // ---------- piercings (bitmask) ----------
  const GOLD = '#f2c94c', SILVER = '#dfe4ec';
  S.PIERCINGS = [
    { n: 'Ear Studs', f: (P, G) => { const ew = G.hp[8]; P.px(G.cx - ew - 1, G.hT + 10, GOLD); P.px(G.cx + ew, G.hT + 10, GOLD); } },
    { n: 'Hoops', f: (P, G) => { const ew = G.hp[8]; for (const x of [G.cx - ew - 2, G.cx + ew]) { P.px(x, G.hT + 10, GOLD); P.px(x + 1, G.hT + 10, GOLD); P.px(x, G.hT + 11, GOLD); P.px(x + 1, G.hT + 12, GOLD); P.px(x, G.hT + 12, GOLD); } } },
    { n: 'Nose Stud', f: (P, G) => P.px(G.cx + 1, G.hT + 10, SILVER) },
    { n: 'Septum', f: (P, G) => { P.px(G.cx - 1, G.hT + 11, SILVER); P.px(G.cx, G.hT + 11, SILVER); } },
    { n: 'Brow Bar', f: (P, G) => { P.px(G.eyR + 2, G.hT + 4, SILVER); P.px(G.eyR + 2, G.hT + 6, SILVER); } },
    { n: 'Lip Ring', f: (P, G) => P.px(G.cx + 1, G.mY + 1, SILVER) },
    { n: 'Dangles', f: (P, G) => { const ew = G.hp[8]; for (const x of [G.cx - ew - 1, G.cx + ew]) { P.vl(x, G.hT + 10, G.hT + 11, GOLD); P.px(x, G.hT + 12, '#5ad1c8'); } } },
  ];
})(window);
