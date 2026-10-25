/* Character assembly: bodies, pose, layering order, the category list and the integer encoding.
 *
 * A character's look is a flat list of small integers (one per category, see S.KEYS).
 * Encoded form: [VERSION, ...values] which is what gets stored in D1. New categories must
 * only ever be appended to KEYS so older saved characters keep decoding correctly. */
(function (root) {
  'use strict';
  const S = root.S;
  const { shade } = S;

  // sw/ww/hw = shoulder/waist/hip half-widths, th = torso rows, leg = leg rows, lw = leg width, aw = arm width
  S.BODIES = [
    { n: 'Bean', sw: 5, ww: 5, hw: 5, th: 11, leg: 7, lw: 3, aw: 2 },
    { n: 'Noodle', sw: 4, ww: 4, hw: 4, th: 12, leg: 10, lw: 3, aw: 2 },
    { n: 'Sprout', sw: 5, ww: 5, hw: 5, th: 9, leg: 5, lw: 3, aw: 2 },
    { n: 'Boulder', sw: 7, ww: 6, hw: 6, th: 12, leg: 7, lw: 4, aw: 3 },
    { n: 'Dumpling', sw: 5, ww: 6, hw: 6, th: 11, leg: 6, lw: 3, aw: 2, belly: 1.5 },
    { n: 'Lamppost', sw: 5, ww: 5, hw: 5, th: 13, leg: 10, lw: 3, aw: 2 },
    { n: 'Pear', sw: 4, ww: 5, hw: 7, th: 11, leg: 7, lw: 4, aw: 2 },
    { n: 'Hourglass', sw: 6, ww: 4, hw: 6, th: 11, leg: 8, lw: 3, aw: 2 },
    { n: 'Peanut', sw: 4, ww: 4, hw: 4, th: 8, leg: 4, lw: 3, aw: 2 },
    { n: 'Linebacker', sw: 8, ww: 7, hw: 6, th: 13, leg: 8, lw: 4, aw: 3 },
    { n: 'Teddy', sw: 6, ww: 7, hw: 7, th: 13, leg: 8, lw: 4, aw: 3, belly: 1 },
    { n: 'Twig', sw: 4, ww: 3, hw: 4, th: 10, leg: 9, lw: 2, aw: 2 },
  ];

  const names = (arr) => arr.map((o) => (Array.isArray(o) ? o[0] : o.n));

  // UI categories. type: part | color | bits. group drives the tab grouping in the creator.
  S.CATEGORIES = [
    { key: 'body', label: 'Body', icon: '🧍', group: 'Body', opts: names(S.BODIES), crop: 'full' },
    { key: 'skin', label: 'Skin', icon: '🎨', group: 'Body', type: 'color', opts: S.SKIN, crop: 'head' },
    { key: 'head', label: 'Head', icon: '🙂', group: 'Body', opts: names(S.HEADS), crop: 'head' },
    { key: 'eyes', label: 'Eyes', icon: '👀', group: 'Face', opts: names(S.EYES), crop: 'face' },
    { key: 'eyeColor', label: 'Eye Color', icon: '🔵', group: 'Face', type: 'color', opts: S.EYE_COLORS, crop: 'face' },
    { key: 'brows', label: 'Brows', icon: '〰️', group: 'Face', opts: names(S.BROWS), crop: 'face' },
    { key: 'nose', label: 'Nose', icon: '👃', group: 'Face', opts: names(S.NOSES), crop: 'face' },
    { key: 'mouth', label: 'Mouth', icon: '👄', group: 'Face', opts: names(S.MOUTHS), crop: 'face' },
    { key: 'lips', label: 'Lip Color', icon: '💋', group: 'Face', type: 'color', opts: S.LIP_COLORS, crop: 'face' },
    { key: 'marks', label: 'Marks', icon: '✨', group: 'Face', type: 'bits', opts: names(S.MARKS), crop: 'face' },
    { key: 'piercings', label: 'Piercings', icon: '💎', group: 'Face', type: 'bits', opts: names(S.PIERCINGS), crop: 'head' },
    { key: 'hair', label: 'Hair', icon: '💇', group: 'Hair', opts: names(S.HAIR), crop: 'upper' },
    { key: 'hairColor', label: 'Hair Color', icon: '🌈', group: 'Hair', type: 'color', opts: S.HAIR_COLORS, crop: 'upper' },
    { key: 'facialHair', label: 'Facial Hair', icon: '🧔', group: 'Hair', opts: names(S.FACIAL_HAIR), crop: 'head' },
    { key: 'outfit', label: 'Outfit', icon: '🤵', group: 'Clothes', opts: names(S.OUTFITS), crop: 'full' },
    { key: 'color', label: 'Outfit Color', icon: '🧵', group: 'Clothes', type: 'color', opts: S.CLOTH, crop: 'full' },
    { key: 'layer', label: 'Layer', icon: '🧥', group: 'Clothes', opts: names(S.LAYERS), crop: 'full' },
    { key: 'accent', label: 'Accent Color', icon: '🎀', group: 'Clothes', type: 'color', opts: S.CLOTH, crop: 'full' },
    { key: 'neck', label: 'Neckwear', icon: '👔', group: 'Clothes', opts: names(S.NECK), crop: 'upper' },
    { key: 'shoes', label: 'Shoes', icon: '👟', group: 'Clothes', opts: names(S.SHOES), crop: 'feet' },
    { key: 'hat', label: 'Headwear', icon: '🎩', group: 'Extras', opts: names(S.HATS), crop: 'upper' },
    { key: 'glasses', label: 'Glasses', icon: '👓', group: 'Extras', opts: names(S.GLASSES), crop: 'face' },
    { key: 'item', label: 'Holding', icon: '💐', group: 'Extras', opts: names(S.ITEMS), crop: 'full' },
    { key: 'pet', label: 'Sidekick', icon: '🐶', group: 'Extras', opts: names(S.PETS), crop: 'pet' },
  ];
  S.KEYS = ['body', 'skin', 'head', 'eyes', 'eyeColor', 'brows', 'nose', 'mouth', 'lips', 'marks', 'piercings',
    'hair', 'hairColor', 'facialHair', 'outfit', 'color', 'layer', 'accent', 'neck', 'shoes', 'hat', 'glasses', 'item', 'pet'];
  S.VERSION = 1;
  const CAT = Object.fromEntries(S.CATEGORIES.map((c) => [c.key, c]));
  S.CAT = CAT;

  S.limit = (key) => (CAT[key].type === 'bits' ? (1 << CAT[key].opts.length) - 1 : CAT[key].opts.length - 1);

  S.normalize = function (look) {
    const out = {};
    for (const k of S.KEYS) {
      let v = Math.floor(Number(look && look[k]) || 0);
      const max = S.limit(k);
      if (v < 0 || v > max) v = CAT[k].type === 'bits' ? v & max : 0;
      out[k] = v;
    }
    return out;
  };
  S.encode = (look) => [S.VERSION, ...S.KEYS.map((k) => S.normalize(look)[k])];
  S.decode = function (arr) {
    const look = {};
    if (!Array.isArray(arr)) return S.normalize(look);
    S.KEYS.forEach((k, i) => (look[k] = arr[i + 1]));
    return S.normalize(look);
  };

  S.defaultLook = () => S.normalize({ body: 0, skin: 3, head: 0, eyes: 0, eyeColor: 0, brows: 1, nose: 1, mouth: 0, marks: 1,
    hair: 5, hairColor: 4, outfit: 0, color: 0, accent: 9, neck: 1, shoes: 3 });

  S.randomLook = function (rand) {
    rand = rand || Math.random;
    const pick = (n) => Math.floor(rand() * n);
    const look = {};
    for (const k of S.KEYS) {
      const cat = CAT[k];
      if (cat.type === 'bits') {
        let v = 0;
        cat.opts.forEach((_, i) => { if (rand() < 0.12) v |= 1 << i; });
        look[k] = v;
      } else look[k] = pick(cat.opts.length);
    }
    // keep randoms charming rather than chaotic
    if (rand() < 0.6) look.hat = 0;
    if (rand() < 0.6) look.glasses = 0;
    if (rand() < 0.6) look.facialHair = 0;
    if (rand() < 0.5) look.layer = 0;
    if (rand() < 0.5) look.pet = 0;
    if (rand() < 0.75) look.skin = pick(12);
    if (rand() < 0.75) look.hairColor = pick(15);
    if (rand() < 0.5) look.lips = 0;
    if (rand() < 0.4) look.item = 0;
    return S.normalize(look);
  };

  // ---------- pose ----------
  // legs: stand | walk | sit ; armL/armR: down | wave | up | mouth | eye | hold | out | hip
  // eyes: open | closed ; mouth: null | talk ; tears ; look -1|0|1 ; bob ; item override ; frame
  const DEFAULT_POSE = { legs: 'stand', armL: 'down', armR: null, eyes: 'open', mouth: null, tears: false, look: 0, bob: 0, item: null, frame: 0 };

  function armPts(G, side, kind) {
    const aw = G.aw;
    const sx = side < 0 ? G.cx - G.sw - aw : G.cx + G.sw;
    const sy = G.tt + 1;
    const down = G.tt + G.th - aw;
    const f = G.frame;
    switch (kind) {
      case 'wave': { const w = f % 2; return [[sx, sy], [sx + side, sy - 3], [sx + side * (1 + w), sy - 8]]; }
      case 'up': return [[sx, sy], [sx + side, sy - 4], [sx + side * 2, sy - 9]];
      case 'mouth': return [[sx, sy], [sx - side, sy + 4], [side < 0 ? G.cx - 3 - (aw - 2) : G.cx + 1, G.mY - 1]];
      case 'eye': return [[sx, sy], [sx - side, sy + 4], [side < 0 ? G.cx - 5 - (aw - 2) : G.cx + 3, G.eyY + 1]];
      case 'hold': return [[sx, sy], [sx, sy + 4], [sx - side, sy + 5]];
      case 'out': return [[sx, sy], [sx + side * 3, sy + 1 + (f % 2)], [sx + side * 5, sy - 1 + (f % 2) * 2]];
      case 'hip': return [[sx, sy], [sx + side * 2, sy + 3], [sx + side * 0, sy + 6]];
      default: return [[sx, sy], [sx, sy + ((down - sy) >> 1)], [sx, down]];
    }
  }

  function drawArm(P, G, side, kind) {
    const pts = armPts(G, side, kind);
    const sl = G.sleeve || { len: 0 };
    const aw = G.aw;
    const segs = [S.bres(pts[0][0], pts[0][1], pts[1][0], pts[1][1]), S.bres(pts[1][0], pts[1][1], pts[2][0], pts[2][1])];
    segs.forEach((seg, i) => {
      const col = sl.len > i && sl.c ? sl.c : G.skin;
      for (const [x, y] of seg) {
        P.rect(x, y, aw, aw, col);
        P.px(x + aw - 1, y + aw - 1, shade(col, -0.12));
      }
    });
    if (sl.len >= 2 && sl.cuff && sl.c) {
      const s2 = segs[1];
      const [cx, cy] = s2[Math.max(0, s2.length - 2)];
      P.rect(cx, cy, aw, aw, sl.cuff);
    }
    const [hx, hy] = pts[2];
    P.rect(hx, hy, aw, aw, G.glove || G.skin);
    P.px(hx + aw - 1, hy + aw - 1, shade(G.glove || G.skin, -0.15));
    return [hx + (aw >> 1), hy + (aw >> 1)];
  }

  function makeG(look, pose) {
    const body = S.BODIES[look.body];
    const G = {};
    G.look = pose.look || 0;
    G.frame = pose.frame || 0;
    G.pose = pose;
    G.sit = pose.legs === 'sit';
    G.walk = pose.legs === 'walk';
    G.cx = S.CX;
    G.legLen = G.sit ? 3 : body.leg;
    G.legTop = 58 - G.legLen;
    G.th = body.th;
    G.sw = body.sw;
    G.aw = body.aw;
    G.lw = body.lw;
    G.tt = G.legTop - body.th + (pose.bob | 0);
    G.hT = G.tt - 15;
    // torso profile
    const prof = [];
    for (let r = 0; r < body.th; r++) {
      const t = r / (body.th - 1);
      let hw = t < 0.5 ? body.sw + (body.ww - body.sw) * (t / 0.5) : body.ww + (body.hw - body.ww) * ((t - 0.5) / 0.5);
      if (body.belly) hw += body.belly * Math.sin(Math.PI * Math.min(1, t * 1.05));
      if (r === 0) hw -= 1;
      prof.push(Math.max(2, Math.round(hw)));
    }
    G.prof = prof;
    G.thw = (y) => prof[Math.max(0, Math.min(body.th - 1, y - G.tt))];
    G.waistR = Math.round(body.th * 0.5);
    // legs
    const hipHW = prof[body.th - 1];
    const gap = Math.min(4, Math.max(2, 2 * hipHW - 2 * body.lw - 2));
    const phase = G.walk ? G.frame % 4 : 0;
    G.legs = [
      { x: G.cx - gap / 2 - body.lw, side: -1, bot: 57 - (phase === 1 ? 1 : 0) },
      { x: G.cx + gap / 2, side: 1, bot: 57 - (phase === 3 ? 1 : 0) },
    ];
    // head
    G.hp = S.HEADS[look.head].p;
    G.hwMax = Math.max(...G.hp);
    G.eyL = G.cx - 5;
    G.eyR = G.cx + 3;
    G.eyY = G.hT + 7;
    G.mY = G.hT + 12;
    // colors
    G.skin = S.SKIN[look.skin][1];
    const hcol = S.HAIR_COLORS[look.hairColor][1];
    G.hairBase = hcol === 'rainbow' ? '#9a6ad8' : hcol;
    G.hc = hcol === 'rainbow' ? (y) => S.RAINBOW[((Math.floor((y - G.hT + 8) / 2) % 6) + 6) % 6] : () => hcol;
    G.ec = S.EYE_COLORS[look.eyeColor][1];
    G.lip = S.LIP_COLORS[look.lips][1];
    G.c = S.CLOTH[look.color][1];
    G.a = S.CLOTH[look.accent][1];
    G.sleeve = { c: null, len: 0 };
    G.glove = null;
    return G;
  }

  S.render = function (lookIn, poseIn) {
    const look = S.normalize(lookIn);
    const pose = Object.assign({}, DEFAULT_POSE, poseIn);
    const P = new S.Painter();
    const G = makeG(look, pose);
    const outfit = S.OUTFITS[look.outfit];
    const layer = S.LAYERS[look.layer];
    const hat = S.HATS[look.hat];
    const hair = S.HAIR[look.hair];
    const itemId = pose.item == null ? look.item : pose.item;
    const item = S.ITEMS[itemId] || S.ITEMS[0];
    const armR = pose.armR || (item.f ? 'hold' : 'down');
    const armL = pose.armL || 'down';

    // --- behind the body
    if (layer.back) layer.back(P, G);
    if (outfit.back) outfit.back(P, G);
    if (hat.back) hat.back(P, G);
    if (!hat.hide) S.drawHairBack(P, G, hair);

    // --- legs, legwear, shoes
    for (const L of G.legs) {
      for (let y = G.legTop; y <= L.bot; y++) P.hl(L.x, L.x + G.lw - 1, y, y === L.bot ? shade(G.skin, -0.1) : G.skin);
    }
    if (outfit.lo) outfit.lo(P, G);
    const shoe = S.SHOES[look.shoes];
    for (const L of G.legs) {
      const x = L.side < 0 ? L.x - 1 : L.x;
      shoe.f(P, x, L.bot + 1, G.lw + 1, L.side, G);
    }

    // --- torso
    for (let r = 0; r < G.th; r++) {
      const y = G.tt + r, hw = G.prof[r];
      P.hl(G.cx - hw, G.cx + hw - 1, y, G.skin);
    }
    outfit.up(P, G);
    P.hl(G.cx - 2, G.cx + 1, G.tt, shade(G.skin, -0.18), 0.35);
    if (layer.front) layer.front(P, G);
    const neck = S.NECK[look.neck];
    if (neck.f) neck.f(P, G);

    // --- head & face
    S.drawHead(P, G);
    for (let i = 0; i < S.MARKS.length; i++) if (look.marks & (1 << i)) S.MARKS[i].f(P, G);
    if (pose.blush) S.MARKS[0].f(P, G);
    const fh = S.FACIAL_HAIR[look.facialHair];
    const fhc = shade(G.hairBase, -0.05);
    if (fh.under) fh.under(P, G, fhc);
    const eyeFn = S.EYES[look.eyes].f;
    for (const [x, s] of [[G.eyL, -1], [G.eyR, 1]]) {
      if (pose.eyes === 'closed') S.closedEye(P, x, G.eyY, s);
      else eyeFn(P, x, G.eyY, s, G);
      if (pose.tears) {
        const ty = G.eyY + 3 + (G.frame % 3);
        P.px(x + (s < 0 ? 0 : 1), ty, '#7cc8f4');
        P.px(x + (s < 0 ? 0 : 1), G.eyY + 3, '#a8dcf8');
      }
    }
    const browC = shade(G.hairBase, -0.25);
    S.BROWS[look.brows].f(P, G.eyL, G.hT + 5, -1, browC);
    S.BROWS[look.brows].f(P, G.eyR, G.hT + 5, 1, browC);
    S.NOSES[look.nose].f(P, G);
    const mouthC = G.lip || shade(G.skin, -0.55);
    if (pose.mouth === 'talk') S.talkMouth(P, G, G.frame);
    else if (pose.mouth === 'oh') S.MOUTHS[5].f(P, G, mouthC);
    else S.MOUTHS[look.mouth].f(P, G, mouthC);
    if (fh.over) fh.over(P, G, fhc);
    for (let i = 0; i < S.PIERCINGS.length; i++) if (look.piercings & (1 << i)) S.PIERCINGS[i].f(P, G);
    if (!hat.hide) S.drawHairFront(P, G, hair);
    const gl = S.GLASSES[look.glasses];
    if (gl.f) gl.f(P, G);

    // --- arms + held item
    drawArm(P, G, -1, armL);
    const hand = drawArm(P, G, 1, armR);
    if (item.f) item.f(P, hand[0], hand[1], G);

    // --- headwear on top
    if (hat.front) hat.front(P, G);

    const cv = S.toCanvas(P);
    cv.meta = { hT: G.hT, tt: G.tt, legTop: G.legTop };
    return cv;
  };

  // A crop box [x, y, w, h] for thumbnails of a given category
  S.cropBox = function (look, crop) {
    const G = makeG(S.normalize(look), DEFAULT_POSE);
    switch (crop) {
      case 'face': return [G.cx - 11, G.hT + 1, 22, 16];
      case 'head': return [G.cx - 12, G.hT - 3, 24, 22];
      case 'upper': return [G.cx - 15, Math.max(0, G.hT - 12), 30, 34];
      case 'feet': return [G.cx - 10, 44, 20, 16];
      default: return [0, 0, S.W, S.H];
    }
  };
})(window);
