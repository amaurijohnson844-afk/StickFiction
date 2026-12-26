'use strict';
/* How the wild things look: every one of them painted out of pixels. mobs.js decides what they do;
   here they get fur, scales, shells, eyes and light. */
const MT = PX.mat, U = {}, uc = c => U[c] || (U[c] = u32(c));
const W1 = u32('#ffffff'), DK1 = u32('#120a1a');
/* the shared frame: feet at 0, 0; the canvas is ox to the left and oy above that */
Mob.prototype.art = function (e, w, h, ox, oy, fn, o = {}) {
  const X = Math.round((o.x === undefined ? this.rx : o.x) * 2) / 2, Y = Math.round((o.y === undefined ? this.ry : o.y) * 2) / 2, k = 'cv' + (o.s || ''), now = R.time || 0, fl = this.flash > 0 ? 1 : 0; let cv = this[k]; if (!cv) { cv = this[k] = mkCanvas(w, h); cv.at = -9; }
  if (cv.fl !== fl || now < cv.at || now - cv.at >= Mob.every(cv, this.boss)) { const T0 = performance.now(); PX.begin(w, h, ox, oy, o.lit === undefined ? this.lit : o.lit); fn.call(this, PX); PX.end(cv, this.boss ? { tint: fl } : { white: fl, line: this.elite ? 0xff5ac8ff : 0 }); cv.at = now; cv.fl = fl; Mob.spent(cv, T0); }
  if (!o.s) { cv.X = X - ox; cv.Y = Y - oy; } e.imageSmoothingEnabled = false; al(e, 1); if (o.cut) e.drawImage(cv, 0, 0, w, oy, X - ox, Y - oy, w, oy); else e.drawImage(cv, X - ox, Y - oy); return cv;
};
/* painting may take a quarter of the time at most: when it is crowded or the PC is slow, poses are repainted a little less often */
Mob.load = Mob.sum = 0; Mob.every = (cv, boss) => boss ? clamp((cv.ms || 3) * .0042, .014, .05) : Mob.load < 3 ? 0 : clamp(Mob.load * .0042, .012, .05);
Mob.spent = (cv, t0) => { const d = performance.now() - t0; cv.ms = cv.ms ? cv.ms * .85 + d * .15 : d; Mob.sum += d; };
{ const f = Ents.draw; Ents.draw = function (e, g) { Mob.load = Mob.load * .88 + Mob.sum * .12; Mob.sum = 0; f.call(this, e, g); }; }
/* a planted leg: thigh, shin and foot in world places, painted around the creature */
const legP = (P, m, i, M, w0, w1, w2, s = 1, dy = 0) => { const L = m.L, [hx, hy] = L.q[i], p = L.f[i]; if (p.x === null) return [0, 0, 0, 0]; const X = hx * (L.free ? 1 : m.face), Y = hy + dy, fx = p.x - m.rx, fy = p.y - m.ry, [kx, ky] = ik(X, Y, fx, fy - w2, L.a, L.b, s); P.limb(M, X, Y, w0, kx, ky, w1, fx, fy - w2, w2); return [kx, ky, fx, fy]; };
const rel = (m, c) => c.p.map(([x, y]) => [x - m.rx, y - m.ry]);
const eyeP = (P, x, y, c, w = 2, h = 2) => { P.dot(uc(c), x, y, w, h); P.dot(W1, x + .6, y - .6, 1, 1); };
const softEye = (P, x, y, h = 3) => { P.dot(DK1, x, y, 2, h); P.dot(W1, x + .5, y - h / 2 + .5, 1, 1); };
const glowAt = (m, e, x, y, r, c, k = 1) => { if (m.flash > 0) return; al(e, .8 * k); e.imageSmoothingEnabled = true; e.drawImage(haze(c), m.rx + x - r * 3, m.ry + y - r * 3, r * 6, r * 6); e.imageSmoothingEnabled = false; al(e, 1); };

/* ---------- globs ---------- */
const TOPS = {
  leaf(P, t) { const g = TOPS.gl || (TOPS.gl = MT('#6fce3f')); P.line(P.tone(g, 2), 0, 0, 0, -4); for (const q of [-1, 1]) P.poly(g, [0, -4, q * 2.4, -8 + Math.sin(t) * .4, q * 7, -7, q * 5, -3.6, q * 1.6, -2.8], { t: q < 0 ? .72 : .5, g: null }); },
  petal(P) { const g = TOPS.pt || (TOPS.pt = MT('#ffb4d8')); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + .3; P.ball(g, Math.cos(q) * 2.9, -3.4 + Math.sin(q) * 2.9, 2); } P.dot(uc('#ffe066'), 0, -3.4, 2, 2); },
  thorn(P) { const g = TOPS.th || (TOPS.th = MT('#7fc43a')); for (const [q, h] of [[-6, 4], [-2.2, 7], [2.2, 7], [6, 4]]) P.poly(g, [q - 1.7, 2, q * 1.45, -h, q + 1.7, 2], { t: q < 0 ? .75 : .5 }); },
  ice(P) { const g = TOPS.ic || (TOPS.ic = MT('#bfeeff', { hi: '#ffffff', sh: '#2a4a9a' })); for (const [q, h, w] of [[-4.6, 6, 1.9], [4.8, 7, 1.9], [0, 11, 2.4]]) P.poly(g, [q - w, 2, q * 1.3 - w * .4, -h * .7, q * 1.4, -h, q * 1.3 + w * .8, -h * .6, q + w, 2], { bev: 1.4, t: .6 }); },
  flame(P, t) { const g = TOPS.fl || (TOPS.fl = MT('#ff7a2a', { glow: 1, rim: 0 })), y = TOPS.fy || (TOPS.fy = MT('#ffe07a', { glow: 1, rim: 0 })), s = Math.sin(t * 11), u = Math.sin(t * 7 + 2); P.poly(g, [-5.5, 3, -6.5, -3, -4 + u, -8, -2.4, -5, s * 1.6, -14, 2.6, -6, 5 + u, -9 + s, 6.4, -2, 5.5, 3], { t: .6 }); P.poly(y, [-2.6, 3, -3, -1, s, -7, 3, -1, 2.6, 3], { t: .75, sep: 0 }); },
  cap(P) { const g = TOPS.cp || (TOPS.cp = MT('#23c9c0', { p: (u, v, t) => (hyp(u + 4, v + 3) < 1.7 || hyp(u - 3, v + 5.4) < 1.9 || hyp(u - 6.6, v + 1) < 1.4) ? t + 10.2 : t, m2: MT('#eafff6') })); P.push().scale(1, .82).body(g, 2, [-6.5, 0, 4, 6.5, 0, 4, -2, -3, 6.4, 2, -3, 6.4]); P.pop(); },
  void(P, t) { for (let i = 0; i < 3; i++) { const q = t * 2.4 + i * 2.1; P.dot(uc('#ff9df5'), Math.cos(q) * 11, 7 + Math.sin(q) * 3.4, 2, 2); } },
  gem(P) { const g = TOPS.gm || (TOPS.gm = MT('#b88bff', { hi: '#ffffff' })); for (const [q, h, w] of [[-4, 6, 2], [4, 7, 2], [0, 11, 2.6]]) P.poly(g, [q - w, 2, q * 1.3 - w, -h * .6, q * 1.4, -h, q * 1.3 + w, -h * .6, q + w, 2], { bev: 1.6, t: .55 }); },
};
{
  /* light falls through the jelly, a bright core floats in it and the edge stays darker */
  let cx = 0, cy = 0, cr = 3, hh = 16; const _g = new Map(), G = (c, c2) => { let q = _g.get(c + c2); if (!q) { q = MT(c, { m2: MT(c2, { glow: 1, hi: '#ffffff' }), di: .9, sh: '#10245c', p: (u, v, t, q) => { const d = Math.sqrt((u - cx) * (u - cx) + (v - cy) * (v - cy)); if (d < cr) return 10.95 - d / cr * .5; const g = d < cr * 2 ? (2 - d / cr) * .2 : 0; return t * .72 + g + clamp((v + hh * .34) / hh * .62, -.2, .3) - (q > .86 ? .2 : 0); } }); _g.set(c + c2, q); } return q; };
  MOBC.Glob.prototype.draw = function (e) {
    const D = this.D, s = D.size || 1, W = this.w * (1.12 + this.q * .36), H = this.h * (1.2 - this.q * .42), l = clamp(-this.vx * .025, -4.5, 4.5) * s, M = G(D.c, D.c2), S = Math.ceil(56 * s) & ~1, f = this.face, bl = (this.t * .37 + this.id * .13) % 1 < .035, n = (v, m = 1) => Math.max(m, Math.round(v * s));
    this.art(e, S, Math.ceil(52 * s), S / 2, Math.ceil(52 * s) - 4, P => {
      const r = Math.min(W * .3, H * .46), a = W / 2 - r; P.push(); cx = -f * W * .2 + l * .7 + this.ix * .6; cy = -H * .62 + this.iy; cr = (2.1 + Math.sin(this.t * 4) * .25) * s; hh = H; P.body(M, 5 * s, [-a, -r, r, a, -r, r, l * .7, -H + r * 1.1, r * 1.1, l * .3, -r, r]);
      for (let i = 0; i < 4; i++) { const u = (this.t * .22 + i / 4) % 1; P.dot(P.tone(M, 6), Math.sin(i * 2.4 + this.t * .7) * a * .9 + l * u, -3 - u * (H - 8), u < .5 ? 2 : 1, u < .5 ? 2 : 1); }
      const hx = -W * .24 + l * .8, hy = -H * .8; P.dot(W1, hx, hy, n(4), n(1.2)); P.dot(W1, hx - 2.8 * s, hy + 2 * s, n(1.4), n(2.2)); P.dot(P.tone(M, 6), W * .27, -H * .16, n(4), 1);
      /* a face, looking where it goes */
      const ey = -H * .4 + this.iy * .4, ex = f * W * .13 + l * .4, big = this.st === 'air' ? 1 : 0; for (const q of [-4.4, 4.4]) { if (bl) { P.dot(DK1, ex + q * s, ey + 1, n(4), 1); continue; } P.dot(DK1, ex + q * s, ey, n(3), n(4.4)); P.dot(W1, ex + q * s + .6 * s * f, ey - 1.2 * s, n(1.2), n(1.6)); }
      P.dot(DK1, ex, ey + 3 * s, n(3 + big), n(1 + big * 2)); if (big) P.dot(uc('#ff7a8c'), ex, ey + 4 * s, n(2), n(1)); if (this.tgt && !bl) { P.line(P.tone(M, 0), ex - 7 * s, ey - 4.6 * s, ex - 3 * s, ey - 2.8 * s, 1); P.line(P.tone(M, 0), ex + 7 * s, ey - 4.6 * s, ex + 3 * s, ey - 2.8 * s, 1); }
      P.move(l * 1.05, -H + 1.4 * s).turn(l * .06 + Math.sin(this.t * 2.6) * .12).scale(s); if (TOPS[D.top]) TOPS[D.top](P, this.t); P.pop();
    }); glowAt(this, e, cx, cy, 3.4 * s, D.c2, .4);
  };
}

/* ---------- the Strider: a tall deer with antlers of light ---------- */
{
  const F = MT('#86a9d6', { sh: '#221a5e', hi: '#fff3dc', m2: MT('#f1ead8', { sh: '#4a4a8c' }), p: (u, v, t, q) => { if (v > -21.5 + Math.sin(u * .7) * .8 && u > -9 && u < 12) return 10 + t + .1; const s = (Math.floor(u * .28) + Math.floor(v * .3)) & 1; if (v < -24.5 && u < 6 && s && grain(u * .28, v * .3) > .45 && hyp((u * .28 % 1 + 1) % 1 - .5, (v * .3 % 1 + 1) % 1 - .5) < .34) return 11; return fur(u, v, t, .05); } }), FF = MT('#5c78ad', { sh: '#1a1450', rim: '#7fb2ff' }), SK = MT('#33406e', { rim: '#7fb2ff' }), CR = MT('#f1ead8', { sh: '#4a4a8c' });
  MOBC.Strider.prototype.draw = function (e) {
    const g = this.gz, b = Math.round(this.bob), t = this.t; this.art(e, 92, 78, 46, 72, P => {
      const f = this.face; for (const i of [0, 1]) { const [, , x, y] = legP(P, this, i, FF, 2.4, 1.5, 1.2, i ? -1 : 1, b); P.dot(P.tone(SK, 1), x, y - 1, 3, 2); }
      P.push().scale(f, 1).move(0, b); const nod = Math.sin(t * 2.2) * .6, nx = lerp(16, 20, g), ny = lerp(-40, -13, g) + nod * (1 - g) + (g > .5 ? Math.sin(t * 9) * .8 : 0);
      /* tail */ P.body(CR, 1, [-13, -26, 2.2, -16.5, -23 + Math.sin(t * 5) * 1, 1.6]);
      P.body(F, 4, [-8, -24.5, 6.2, 5, -25, 5.8, 5, -25, 5.8, 9, -26, 6, 10, -28, 4.6, lerp(13, 16, g), lerp(-34, -21, g), 3.1]); P.body(F, 2, [lerp(12.4, 14, g), lerp(-33, -23, g), 3, nx - 1, ny + 1, 2.6]);
      /* ruff */ for (let i = 0; i < 4; i++) P.tuft(CR, lerp(12, 14, g) + i * .4, lerp(-31, -24, g) + i * 2.1, 1.1 - i * .1, 4.6, 1.5, .62 - i * .06);
      P.push().move(nx, ny).turn(lerp(.12, .95, g) + nod * .03); /* ears and antlers */ const A = P.tone(MT_AN, 6), A2 = P.tone(MT_AN, 4); for (const [k, c] of [[-1.6, A2], [1, A]]) { P.line(c, k, -3, k - 3, -9); P.line(c, k + 1, -3, k - 2, -9); P.line(c, k - 3, -9, k - 2, -16); P.line(c, k - 2.6, -8, k - 8, -12); P.line(c, k - 8, -12, k - 8.4, -16); P.line(c, k - 2.4, -11, k + 2.6, -15); P.dot(W1, k - 2, -17, 1, 1); P.dot(W1, k - 8.4, -17, 1, 1); P.dot(W1, k + 3, -16, 1, 1); }
      P.poly(FF, [-3, -1.6, -8.4, -4 + Math.sin(t * 3.1) * .8, -9, -1.6, -3, 1], { t: .55 }); P.body(FH, 1.6, [-.6, 0, 3.1, 5.6, 1.4, 2]); P.dot(P.tone(SK, 1), 7.4, 1, 2, 2); if ((t * .3 + this.id * .2) % 1 < .04) P.line(DK1, 1, -.4, 3, -.4, 1); else softEye(P, 1.8, -.4); P.pop(); P.pop();
      for (const i of [2, 3]) { const [kx, ky, x, y] = legP(P, this, i, F2, 2.9, 1.7, 1.3, i === 3 ? -1 : 1, b); P.dot(P.tone(SK, 1), x, y - 1, 3, 2); P.dot(P.tone(SK, 3), x - .5, y - 1.8, 2, 1); }
    }); const X = this.face * lerp(13, 14, g), Y = lerp(-53, -28, g) + b; glowAt(this, e, X, Y, 3.6, '#ffe9a0', .34);
  };
  var FH = MT('#86a9d6', { sh: '#221a5e', hi: '#fff3dc', m2: MT('#f1ead8', { sh: '#4a4a8c' }), p: (u, v, t) => u > 3.6 || v > 1.6 ? t + 10.05 : t }), MT_AN = MT('#ffd977', { glow: 1, rim: 0 }), F2 = MT('#86a9d6', { sh: '#221a5e', hi: '#fff3dc', m2: MT('#3c4a80'), p: (u, v, t) => v > -8 ? t + 10 : t });
}

/* ---------- the Bounder: half hare, half spring ---------- */
{
  const F = MT('#d99a5c', { sh: '#3a1450', m2: MT('#fff0d2', { sh: '#6a4a8a' }), p: (u, v, t) => (v > -9.6 + (u + 4) * .16 && u > -6) ? 10.12 + t : fur(u, v, t, .07) }), F1 = MT('#d99a5c', { sh: '#3a1450' }), FF = MT('#a86a44', { sh: '#2a1046', rim: '#ffc48a' }), IN = MT('#ff9fa8', { rim: 0 }), CR = MT('#fff0d2', { sh: '#6a4a8a' });
  MOBC.Bounder.prototype.draw = function (e) {
    const u = clamp(this.vy / 260, -1, 1), air = this.st === 'air' ? 1 : 0, t = this.t; this.art(e, 76, 66, 40, 58, P => {
      const f = this.face, T0 = rel(this, this.tail); P.chain(F1, T0.slice(0, 5), 2, 1.5); const q = T0[5]; P.ball(CR, q[0], q[1], 3.1); P.dot(uc('#fff6c0'), q[0], q[1], 2, 2);
      P.push().scale(f * (1 - this.q * .2), 1 + this.q * .12).move(0, -11).turn(air * u * .35).move(0, 11); const kx = lerp(-1, -11, air * (u < 0 ? 1 : .3)), ky = lerp(-4, -1, air);
      /* far legs */ P.limb(FF, -3, -8, 3, kx + 4, ky - 1, 2, kx + 7, ky + 2.6, 1.3); P.limb(FF, 6, -8, 1.8, 8 + air * 4, -4, 1.4, 9 + air * 5, -1 - air * 3, 1.2);
      /* far ear */ const r = Math.sin(t * 2.2) * .1 + u * .5 * air - (this.angry ? .5 : 0), ear = (x, M, s) => { P.push().move(x, -22.4).turn(-.5 + r - s); P.body(M, 1.4, [0, 0, 1.3, .2, -6, 2.3, .2, -6, 2.3, -.4, -12.4, 1.1]); if (M === F1) { P.line(P.tone(IN, 4), 0, -4, 0, -10, 1); P.line(P.tone(IN, 3), 1, -4, 1, -9, 1); } P.pop(); }; ear(7, FF, .2);
      P.body(F, 4, [-5, -10.4, 6, 3, -11.6, 5, 3, -11.6, 5, 7, -14, 3.8]); P.body(F, 2.4, [8.4, -19.4, 4.4, 13, -18, 2.6]);
      ear(9, F1, 0); /* cheek, nose, eye */ P.ball(CR, 12.4, -16.6, 2.2); P.dot(uc('#ff7a8c'), 15, -18.6, 2, 1); if ((t * .29 + this.id * .3) % 1 < .04) P.line(DK1, 9, -20, 11, -20, 1); else softEye(P, 10.2, -20.4);
      P.dot(P.tone(CR, 6), 16.5, -16.6, 2, 1);
      /* near legs */ P.body(F1, 2, [-5, -8.4, 4.7, -3.6, -7, 4]); P.limb(F1, -4, -6, 2.8, kx - 3, ky + 2.4, 1.8, kx + 4.6, ky + 2.8, 1.5); P.limb(F1, 4, -9, 2, 6 + air * 4, -4.6, 1.5, 7.4 + air * 5, -1.2 - air * 2.6, 1.3); P.pop();
    });
  };
}

/* ---------- the Tusker: a boar with embers along its back ---------- */
{
  const F = MT('#9c4a26', { sh: '#1c0a3a', hi: '#ffdca0', rim: '#ff9a4a', p: (u, v, t, q) => { const s = Math.sin(u * .55 + Math.sin(v * .5) * .9); return fur(u, v, t + (s > .72 && v < -9 ? -.13 : 0), .1); } }), F1 = MT('#9c4a26', { sh: '#1c0a3a', hi: '#ffdca0', rim: '#ff9a4a' }), FF = MT('#64301f', { sh: '#140830', rim: '#ff9a4a' }), MN = MT('#ff8a2a', { hi: '#fff2a8', sh: '#7a1030', rim: 0 }), SN = MT('#ff9a86', { sh: '#7a1c4a' }), TK = MT('#fff2d6', { sh: '#7a5a7c', rim: 0 }), HF = MT('#3a2430', { rim: 0 });
  MOBC.Tusker.prototype.draw = function (e) {
    const t = this.t, b = Math.round(Math.sin(t * (5 + Math.abs(this.vx) * .07)) * Math.min(1.5, Math.abs(this.vx) * .02)), n = this.nod, br = Math.sin(t * 2.6) * .4; this.art(e, 92, 62, 46, 54, P => {
      const hoof = ([, , x, y]) => { P.dot(P.tone(HF, 2), x, y - 1, 4, 2); P.dot(P.tone(HF, 4), x - 1, y - 2, 2, 1); }; hoof(legP(P, this, 0, FF, 3, 2, 1.7, 1, b)); hoof(legP(P, this, 1, FF, 3, 2, 1.7, 1, b));
      P.push().scale(this.face, 1).move(0, b); const w = Math.sin(t * 7) * 1.6; P.line(P.tone(F1, 3), -16, -14, -20, -15 + w * .5); P.line(P.tone(F1, 4), -20, -15 + w * .5, -21, -19 + w); P.dot(P.tone(MN, 5), -21, -20 + w, 2, 2);
      /* mane behind the back line */ for (let i = 0; i < 9; i++) { const x = -13 + i * 3, y = -19.4 - Math.sin(clamp(i / 7.4, 0, 1) * 2.4) * 4.4, q = 5.6 + (i % 2) * 2.4 + n * 2; P.poly(MN, [x - 2.4, y + 3, x - 4.4 - q * .34, y - q + Math.sin(t * 6 + i) * .6, x + 2.4, y + 3], { t: .42 + (i % 2) * .16, g: [x, y + 2, .28, x - 4, y - q, .92] }); }
      P.body(F, 5, [-9, -13.4, 7 + br * .5, 3, -15, 8.2 + br, 3, -15, 8.2 + br, 9, -16, 7.6]); /* shoulder and haunch */ P.body(F, 3, [-10, -11.6, 5.4, -9, -10, 4.6]);
      P.push().move(12, -17 + n * 4).turn(n * .4 + .08 + Math.sin(t * 1.7) * .03); P.poly(FF, [-3, -6, -7.4, -11.4, -1, -9.4, 1.4, -6.6], { t: .5 }); { const c = P.tone(TK, 3); P.line(c, 6, 6, 9, 6); P.line(c, 9, 6, 11, 3); P.line(c, 11, 3, 11, -1); }
      P.body(F, 3, [-.6, 0, 7.4, 6, 1.4, 5.2, 6, 1.4, 5.2, 11, 2.6, 3.8]); P.poly(F1, [-2, -6, -5.4, -12.4, 2.6, -9, 3.4, -5.6], { t: .66 }); P.dot(P.tone(SN, 3), -1.4, -9, 1, 2);
      /* snout, mouth, tusk */ P.body(SN, 1, [13.4, 1.8, 3.4, 13.8, 3, 3.2]); P.dot(DK1, 15.4, 1.2, 1, 2); P.dot(DK1, 13, .8, 1, 2); P.line(P.tone(F1, 1), 6, 6.6, 11, 6.2, 1); P.dot(P.tone(TK, 4), 9, 6, 3, 2); P.dot(P.tone(TK, 5), 11.4, 5, 3, 2); P.dot(P.tone(TK, 6), 13, 3, 2, 3); P.dot(P.tone(TK, 6), 13, 0, 2, 3); P.dot(W1, 12.6, -2, 1, 2);
      /* eye under a heavy brow */ P.dot(uc(this.st === 'dizzy' ? '#fff27a' : '#ff5a3a'), 4, -1.6, 2, 2); P.dot(uc('#ffe9a0'), 4.6, -2, 1, 1); P.line(P.tone(F, 1), .6, -4.8, 6, -3.2, 1); P.pop(); P.pop();
      hoof(legP(P, this, 2, F1, 3.7, 2.4, 2, 1, b)); hoof(legP(P, this, 3, F1, 3.7, 2.4, 2, 1, b));
    }); if (this.st === 'charge' || this.st === 'paw') glowAt(this, e, this.face * 2, -22, 5, '#ff8a3a', .6);
  };
}

/* ---------- wings over everything: Glidewing, Razorwing, Duskwing ---------- */
{
  const K = {
    glidewing: { b: MT('#4f86e0', { sh: '#160f4e', hi: '#e8fbff', rim: '#9fe0ff', m2: MT('#eaf6ff', { sh: '#3a4a9a' }), p: (u, v, t) => v > 1.2 && u > -6 ? t + 10 : t }), w: MT('#3f74d4', { sh: '#120d48', hi: '#d8f6ff', rim: '#7fd0ff' }), w2: MT('#2b4fa8', { sh: '#0f0a3c', rim: '#4f86e0' }), cv: MT('#7fb8ff', { sh: '#1d1a66', hi: '#ffffff' }), bk: MT('#ffc45a', { sh: '#7a2a3a' }), eye: '#ffffff', cr: '#7ff0ff' },
    razorwing: { b: MT('#a9bcd8', { sh: '#1a1c4c', hi: '#ffffff', rim: '#ffffff', m2: MT('#f6f1e0', { sh: '#5a5a86' }), p: (u, v, t) => v > 1.2 && u > -6 ? t + 10 : t }), w: MT('#8fa6cc', { sh: '#16184a', hi: '#ffffff', rim: '#ffffff' }), w2: MT('#5a6c96', { sh: '#10123c', rim: '#a9bcd8' }), cv: MT('#e2ecff', { sh: '#3a4680', hi: '#ffffff' }), bk: MT('#ffd86a', { sh: '#7a4a1a' }), eye: '#ffd86a', cr: '#ffd86a' },
    duskwing: { b: MT('#7a4fd0', { sh: '#12083a', hi: '#ffd8ff', rim: '#e29aff', m2: MT('#ff9fe0', { sh: '#4a1a7a' }), p: (u, v, t) => v > 1.4 && u > -6 ? t + 10 : t }), w: MT('#6a3fc0', { sh: '#10062e', hi: '#ffc8ff', rim: '#c08bff' }), w2: MT('#46288a', { sh: '#0c0426', rim: '#7a4fd0' }), cv: MT('#b888ff', { sh: '#2a1266', hi: '#fff0ff' }), bk: MT('#ffb0e6', { sh: '#6a1a5a' }), eye: '#ff7af0', cr: '#ff7af0', moth: 1 },
  };
  /* one wing: long feathers fanned from the arm, short ones laid over them */
  const wing = (P, K, near, f, dv) => {
    const w = near ? K.w : K.w2, k = near ? 1 : .82, bx = near ? 0 : 3, sx = bx + 3, sy = -1.5; let ex, ey, tx, ty, a0, a1; if (dv) { ex = bx - 3; ey = near ? 2 : -5; tx = bx - 11; ty = near ? 5 : -7; a0 = Math.PI + .1; a1 = Math.PI - .25; } else { ex = bx + 1 - Math.abs(f) * 1.5; ey = sy - f * 8 * k - 1.5; tx = bx - 6 - Math.abs(f) * 2; ty = sy - f * 17 * k; a0 = Math.PI - .15; a1 = Math.PI + f * .95; }
    const n = 8; for (let i = 0; i < n; i++) { const u = i / (n - 1), q = u < .5 ? u * 2 : (u - .5) * 2, x = u < .5 ? lerp(sx - 2, ex, q) : lerp(ex, tx, q), y = u < .5 ? lerp(sy, ey, q) : lerp(ey, ty, q), a = lerp(a0, a1, u * u), l = (8.5 + u * 7) * (dv ? 1.15 : 1), c = Math.cos(a), s = Math.sin(a), h = 1.9 - u * .4; P.poly(w, [x - s * -h, y + c * -h, x + c * l * .8 - s * h * -.6, y + s * l * .8 + c * h * -.6, x + c * l, y + s * l, x + c * l * .7 - s * h, y + s * l * .7 + c * h, x - s * h, y + c * h], { t: (i & 1 ? .5 : .66) - (near ? 0 : .1) - u * .1 }); }
    for (let i = 0; i < 4; i++) { const u = i / 3, x = lerp(sx - 1, ex, Math.min(1, u * 1.3)), y = lerp(sy, ey, Math.min(1, u * 1.3)), a = lerp(a0, a1, u * .6); P.poly(near ? K.cv : K.w, [x, y - 1.6, x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + .6, y + 1.8], { t: .6 - u * .1 }); }
    P.body(near ? K.cv : K.w, 1, [sx, sy, 2, ex, ey, 1.7, ex, ey, 1.7, tx, ty, .8]);
  };
  MOBC.Glidewing.prototype.draw = function (e) {
    const Q = K[this.k] || K.glidewing, D = this.D, dv = this.st === 'dive', f = dv ? 0 : Math.sin(this.fl), t = this.t; this.art(e, 92, 84, 46, 48, P => {
      const T0 = rel(this, this.tail); for (const s of [0, 1]) { const M = s ? Q.b : Q.w2; for (let i = 1; i < 9; i++) { const [x0, y0] = T0[i - 1], [x1, y1] = T0[i], w = (s ? 1 : -1) * i * .32; P.line(P.tone(M, i < 4 ? 3 : 4), x0, y0 + w, x1, y1 + w); } const q = T0[8]; P.dot(uc(Q.cr), q[0], q[1] + (s ? 2.6 : -2.6), 2, 2); P.dot(W1, q[0], q[1] + (s ? 2.6 : -2.6), 1, 1); }
      P.push().move(0, -6).scale(this.face, 1).turn(this.tilt); wing(P, Q, 0, f, dv); /* tail fan */ for (const q of [-.3, 0, .3]) P.poly(Q.w, [-7, -1.4, -15, q * 12 - 1.6, -14.6, q * 12 + 1.4, -7, 1.6], { t: .55 - q * .4 });
      P.body(Q.b, 3, [-8, 0, 2.4, 1, -.4, 4.2, 1, -.4, 4.2, 7, -1.6, 3.4]); /* crest, beak, eye */ if (Q.moth) for (const q of [0, 1]) { P.line(uc(Q.cr), 8 + q, -4, 12 + q * 2, -9 - q); P.dot(W1, 12 + q * 2, -9 - q, 2, 2); } else for (const q of [0, 1, 2]) P.poly(Q.cv, [5 - q, -4, -1.6 - q * 1.6, -8.4 + q * 1.8, 3 - q, -3], { t: .75 - q * .14 }); if (D.horn) P.poly(Q.bk, [6, -4, 13, -9.6, 9, -3], { t: .8 });
      P.poly(Q.bk, [9, -3, 15.6, -.6, 14.6, 1.2, 9, 1.2], { t: .68 }); P.line(P.tone(Q.bk, 1), 10, 0, 14, 0, 1); P.dot(DK1, 7, -2, 3, 2); P.dot(uc(Q.eye), 7.4, -2, 2, 1); wing(P, Q, 1, f, dv); P.pop();
    }); if (dv) glowAt(this, e, 0, -6, 7, D.c, .5);
  };
}

/* ---------- Crawlers: eight legs and too many eyes ---------- */
{
  const mk = (c, c2, dark, o) => Object.assign({ a: MT(c, { sh: '#1c0f3a', m2: MT(c2, { glow: 1 }), p: (u, v, t, q) => { const s = (-u * .8 + Math.abs(v) * .75 + 40) % 4.6; return u < 5 && Math.abs(v) < 5.6 && s < 1.5 && q < .88 ? 10.3 + t * .7 : fur(u, v, t, .09); } }), h: MT(c, { sh: '#1c0f3a' }), l: MT(dark, { sh: '#140a30', rim: c }), lf: MT(mixHex(dark, '#140a30', .4), { rim: 0 }), g: MT(c2, { hi: '#ffffff', sh: '#2a1266' }), c2 }, o);
  const K = { crawler: mk('#a8bc42', '#ff9a4a', '#5e7030'), crawler_gem: mk('#8a5ad0', '#9fffe8', '#4c3488', { gem: 1 }), crawler_void: mk('#5a2a6e', '#ff4dc4', '#3a1a52', { void: 1 }) };
  MOBC.Crawler.prototype.draw = function (e) {
    const Q = K[this.k] || K.crawler, q = this.st === 'coil' ? Math.min(1, this.stT * 4) : 0, t = this.t; this.art(e, 96, 90, 48, 56, P => {
      for (const pass of [0, 1]) for (let i = 0; i < 8; i++) if ((i & 1) === pass) { const hx = this.L.q[i][0], [kx, ky] = legP(P, this, i, pass ? Q.l : Q.lf, 1.7, 1.2, .8, hx > 0 ? -1 : 1, q * 2); P.dot(P.tone(Q.g, 5), kx, ky, 2, 2); }
      P.push().move(0, -9 + q * 2).turn(this.rot).scale(1 - q * .1, 1 + q * .1 + Math.sin(t * 3) * .02); if (Q.gem) for (const [x, y, a, l] of [[-9, -4, -2.4, 9], [-9, 4, 2.4, 9], [-12, 0, Math.PI, 11], [-5, -5, -1.9, 7], [-5, 5, 1.9, 7]]) { const c = Math.cos(a), s = Math.sin(a); P.poly(Q.g, [x - s * 2.2, y + c * 2.2, x + c * l * .6 - s * 2.4, y + s * l * .6 + c * 2.4, x + c * l, y + s * l, x + c * l * .6 + s * 2.4, y + s * l * .6 - c * 2.4, x + s * 2.2, y - c * 2.2], { bev: 1.6, t: .55 }); }
      P.ball(Q.a, -7, 0, 8.6, 7.2); P.dot(P.tone(Q.h, 4), -15.6, -1.4, 2, 1); P.dot(P.tone(Q.h, 4), -15.6, 1.4, 2, 1); const j = .3 + Math.sin(t * 9) * .12 + q * .5; for (const s of [-1, 1]) { P.body(Q.l, 1, [6.6, s * 2, 1.5, 10.6, s * (2.4 + j * 3), 1.2, 10.6, s * (2.4 + j * 3), 1.2, 13, s * j * 1.6, .7]); P.dot(P.tone(Q.g, 6), 13.4, s * j * 1.4, 1, 1); }
      P.body(Q.h, 2, [1.6, 0, 3.8, 5, 0, 4.2]); for (const [x, y, w] of [[7.6, -2, 2], [7.6, 2, 2], [5, -3.2, 1], [5, 3.2, 1], [8.8, 0, 1]]) { P.dot(uc(Q.c2), x, y, w, w); if (w > 1) P.dot(W1, x + .6, y - .6, 1, 1); } if (Q.void) for (const [x, y] of [[-10, -3], [-5, 2], [-11, 3], [-4, -4]]) { P.dot(DK1, x, y, 3, 3); P.dot(uc(Q.c2), x + Math.sin(t * 1.7 + x) * .6, y, 1, 1); } P.pop();
    }); if (q) glowAt(this, e, Math.cos(this.rot) * 7, -9 + Math.sin(this.rot) * 7, 3 + q * 2, Q.c2, q);
  };
}

/* ---------- the Spitter: a flower with an opinion ---------- */
{
  const ST = MT('#4f9e35', { sh: '#0f2450', rim: '#b6ff6a', p: (u, v, t) => t + ((Math.floor(v * .32) & 1) ? .05 : -.05) }), LF = MT('#5cb83a', { sh: '#0f2450', rim: '#b6ff6a' }), LD = MT('#357a34', { sh: '#0c1c44', rim: 0 }), HD = MT('#a5d62f', { sh: '#1c3a4c', hi: '#fffcc0', rim: '#e8ff7a', m2: MT('#c43a7a', { sh: '#4a0f4a' }), p: (u, v, t, q) => { const x = Math.floor(u / 4.2), y = Math.floor(v / 3.6), g = grain(x, y); return g > .56 && hyp(u / 4.2 - x - .5, v / 3.6 - y - .5) < .36 && q > .2 ? t + 10.05 : t; } }), MO = MT('#e0407a', { sh: '#4a0a3a', rim: 0 }), TH = MT('#fffbe0', { rim: 0 }), GL = MT('#eaff7a', { glow: 1, rim: 0 }), PT = MT('#ff6ab0', { sh: '#5a1060', hi: '#ffe0f0' });
  MOBC.Spitter.prototype.draw = function (e) {
    const s = this.swell, t = this.t, o = this.st === 'spit' ? Math.max(0, 1 - this.stT * 3) : this.st === 'bite' ? (this.stT < .14 ? this.stT * 7 : Math.max(0, 1 - (this.stT - .14) * 9)) : .16 + Math.sin(t * 2) * .07; this.art(e, 88, 76, 44, 68, P => {
      const leaf = (q, l, M, d) => { const y = Math.sin(t * 2 + q * 2 + l) * .8; P.poly(M, [0, 1, q * l * .3, -l * .52 + y, q * l * .66, -l * .5 + y, q * l, -l * .1 + y, q * l * .7, -l * .22 + y, q * l * .34, -.6], { t: d, g: [0, 0, d - .14, q * l * .6, -l * .5, d + .18] }); P.line(P.tone(M, 5), q * 2, -2, q * l * .6, -l * .38 + y, 1); }; for (const q of [-1, 1]) { leaf(q, 21, LD, .5); } for (const q of [-1, 1]) leaf(q, 14, LF, .56);
      const hx = this.hx, hy = this.hy, S = []; let px = 0, py = 0; for (let i = 1; i <= 6; i++) { const u = i / 6, a = 1 - u, x = 3 * a * a * u * -hx * .7 + 3 * a * u * u * -hx * .3 + u * u * u * hx, y = 3 * a * a * u * -12 + 3 * a * u * u * hy * .8 + u * u * u * hy; S.push(px, py, 3.4 - (i - 1) * .16, x, y, 3.4 - i * .16); px = x; py = y; } P.body(ST, 1, S); for (const i of [1, 3, 4]) { const x = S[i * 6], y = S[i * 6 + 1], d = i & 1 ? 1 : -1; P.poly(LF, [x + d * 2, y - 1.4, x + d * 6.4, y - 2.6, x + d * 2, y + 1.4], { t: .66 }); }
      P.push().move(hx, hy).scale(this.face, 1).turn(this.a); const R1 = 8 + s * 3.4; /* petals behind */ for (let i = 0; i < 5; i++) { const q = Math.PI + (i - 2) * .55, l = R1 * 1.35 + Math.sin(t * 2 + i) * .5; P.poly(PT, [Math.cos(q - .3) * R1 * .5, Math.sin(q - .3) * R1 * .5, Math.cos(q - .16) * l, Math.sin(q - .16) * l, Math.cos(q + .16) * l, Math.sin(q + .16) * l, Math.cos(q + .3) * R1 * .5, Math.sin(q + .3) * R1 * .5], { t: .5 + (i & 1) * .14 }); }
      /* throat, then the two jaws round it */ P.ball(MO, R1 * .5, 0, R1 * .82, R1 * .5 * (1 + o)); if (s > .1 || o > .4) P.ball(GL, R1 * .5, 0, 1.6 + s * 3.4); for (const q of [1, -1]) { P.push().turn(q * o * .75); for (let i = 0; i < 4; i++) { const x = R1 * (.5 + i * .32); P.poly(TH, [x - 1.3, q * 1.2, x, -q * 2.6, x + 1.3, q * 1.2], { t: .8 }); } P.poly(HD, (() => { const V = []; for (let i = 0; i <= 8; i++) { const u = i / 8, a = Math.PI * u; V.push(R1 * .42 - Math.cos(a) * -R1 * 1.35 + 0, q * (Math.sin(a) * R1 * (.98 + (u > .5 ? .06 : 0)) + .4)); } return V; })(), { t: .5, bev: R1 * .5, soft: 1 }); P.pop(); } P.dot(DK1, 2, -R1 * .62, 3, 2); P.dot(uc('#ffe95a'), 2.6, -R1 * .62, 2, 1); P.pop();
    }); if (s > .1) glowAt(this, e, this.hx + this.face * 5, this.hy, 3 + s * 3, '#f0ff9a', s);
  };
}

/* ---------- the Duneclaw: armour, pincers and a lantern full of poison ---------- */
{
  const PL = MT('#d8982e', { sh: '#3a0f3e', hi: '#fff4b8', rim: '#ffd86a' }), PD = MT('#8a5424', { sh: '#240a34', rim: '#ffb84a' }), CL = MT('#e8772a', { sh: '#4a0c3a', hi: '#ffe9a0', rim: '#ffcf5a' }), GL = MT('#7dff9e', { glow: 1, hi: '#ffffff', rim: 0 }), TH = MT('#fff0c8', { rim: 0 });
  MOBC.Duneclaw.prototype.draw = function (e) {
    const t = this.t, sting = this.st === 'sting' ? 1 : 0; let gx = 0, gy = 0; this.art(e, 116, 92, 54, 78, P => {
      P.push().move(0, this.dig * 16); const F = this.face; for (let i = 0; i < 6; i++) legP(P, this, i, i < 3 ? PD : PL, i < 3 ? 1.5 : 1.8, 1.2, .8, i % 2 ? -1 : 1); P.scale(F, 1);
      let x = -11, y = -9, a = Math.PI + .35 + this.tl * .3; const T2 = []; for (let i = 0; i < 6; i++) { T2.push([x, y, a]); a += .5 + this.tl * .27; x += Math.cos(a) * 6.2; y += Math.sin(a) * 6.2; } for (let i = 5; i >= 0; i--) { const q = T2[i], r = 4.7 - i * .36; P.push().move(q[0], q[1]).turn(q[2]); P.ball(i & 1 ? PL : CL, 0, 0, r + .4, r); P.line(P.tone(PL, 5), -1, -r + 1.4, 1, -r + 1.4, 1); P.pop(); }
      P.ball(GL, x, y, 3); P.poly(TH, [x + Math.cos(a + 1.6) * 2, y + Math.sin(a + 1.6) * 2, x + Math.cos(a + .5) * 10, y + Math.sin(a + .5) * 10, x + Math.cos(a - .6) * 2, y + Math.sin(a - .6) * 2], { t: .85 }); gx = x * F; gy = y + this.dig * 16;
      const op = .35 + Math.sin(t * 5) * .2 + sting * .4, claw = (q, k, M) => { const hx = 21 + sting * 3 + Math.sin(t * 2.4 + q) * 1.2, hy = -10 + q * 3.4; P.limb(PD, 11, -8, 1.9, 16, -4.5 + q * 1.4, 1.7, hx, hy, 1.6); P.push().move(hx, hy).scale(k); for (const j of [1, -1]) { P.push().turn(j * op * .55); P.poly(M, [-2.4, j * .6, 0, j * 4.6, 5, j * 6.4, 10, j * 4.4, 13.4, j * .6, 8.4, j * 1.8, 5, j * 2.2, 3, j * .6], { t: j < 0 ? .66 : .46, bev: 1.3 }); P.pop(); } P.ball(M, -1, 0, 3.2); P.pop(); }; claw(-1, .84, PD);
      /* plates along the back */ for (let i = 0; i < 5; i++) { const px = -11 + i * 5.2, h = 5.4 + Math.sin((i + .7) / 5 * Math.PI) * 1.8; P.body(i & 1 ? CL : PL, 1, [px, -8.6, h * .92, px + 2, -8.6, h * .92]); P.line(P.tone(PL, 6), px - .6, -8.4 - h * .6, px + 1.4, -8.4 - h * .66, 1); } P.body(PL, 2, [12, -9, 4.4, 14, -8.4, 3.6]); eyeP(P, 14.6, -11, '#7dff9e'); P.dot(uc('#7dff9e'), 12, -12, 1, 1); for (const q of [-1, 1]) P.line(P.tone(PD, 2), 17, -7, 19, -5 + q); claw(1, 1, CL); P.pop();
    }, { cut: 1 }); if (this.dig < .5) glowAt(this, e, gx, gy, 3.4 + sting * 1.6, '#7dff9e', .8);
  };
}

/* ---------- machines that lost their masters ---------- */
{
  const BD = MT('#e08a34', { sh: '#3a1040', hi: '#fff2c0', rim: '#ffcf7a' }), ST = MT('#8794ac', { sh: '#1a1a48', hi: '#f4fbff', rim: '#cfe6ff' }), DK = MT('#3c4460', { sh: '#100c2c', rim: '#6a7aa8' }), GL = MT('#4fe0d8', { glow: 1, hi: '#ffffff', rim: 0 }), RD = MT('#ff4a5a', { glow: 1, hi: '#ffffff', rim: 0 }), SW = MT('#aebccb', { sh: '#241c50', hi: '#ffffff', rim: '#ffffff' }), FL = MT('#5af0e6', { glow: 1, rim: 0, hi: '#ffffff' });
  MOBC.Drone.prototype.draw = function (e) {
    const D = this.D, dy = -this.h / 2 + Math.sin(this.t * 3) * 1.4, t = this.t, lk = this.st === 'lock' || this.st === 'fire'; if (this.st === 'lock') { const y = this.ry + dy; al(e, .25 + .55 * (this.stT / .65)); const h = Phys.ray(Game.world, this.rx, y, this.ang, 340, 6), d = h ? h.d : 340; seg(e, this.rx, y, this.rx + Math.cos(this.ang) * d, y + Math.sin(this.ang) * d, .7 + this.stT, '#ff5a6a'); al(e, 1); }
    this.art(e, 72, 60, 36, 38, P => {
      P.push().move(0, dy).turn(this.tilt); for (const s of [-1, 1]) { P.limb(DK, s * 5, -3, 1.7, s * 14, -6.6, 1.5); P.body(ST, 1, [s * 14, -8, 2.2, s * 14, -6, 2.2]); const w = Math.abs(Math.cos(this.sp)) * 9 + 1; P.dot(P.tone(ST, 6), s * 14, -11, Math.round(w * 2) | 1, 1); P.dot(P.tone(DK, 3), s * 14, -10, Math.max(1, Math.round(w)), 1); P.dot(uc(s < 0 ? '#ff5a6a' : '#7dff9e'), s * 14, -5, 1, 2); }
      /* skids, belly jet */ P.line(P.tone(DK, 3), -5, 4, -8, 8); P.line(P.tone(DK, 3), 5, 4, 8, 8); P.line(P.tone(ST, 4), -11, 8, -5, 8); P.line(P.tone(ST, 4), 5, 8, 11, 8); const j = 5 + Math.sin(t * 40) * 1.6; P.poly(FL, [-2.4, 5, 0, 5 + j, 2.4, 5], { t: .7, sep: 0 });
      P.poly(BD, [-10, -3, -6, -8.6, 6, -8.6, 10, -3, 7, 5.4, -7, 5.4], { bev: 2, t: .52 }); P.poly(ST, [-4.6, -8.6, -3, -11, 3, -11, 4.6, -8.6], { t: .62 }); for (const [x, y] of [[-7, -4], [7, -4], [-5, 3], [5, 3]]) P.dot(P.tone(BD, 1), x, y, 1, 1); for (let i = 0; i < 3; i++) P.poly(DK, [-9 + i * 3, 1.6, -7.4 + i * 3, 1.6, -8.4 + i * 3, 4, -10 + i * 3, 4], { t: .3, sep: 0 });
      P.turn(-this.tilt); const c = Math.cos(this.ang), s = Math.sin(this.ang); P.limb(ST, c * 3, -1 + s * 3, 1.9, c * 10, -1 + s * 10, 1.6); P.dot(P.tone(lk ? RD : GL, 5), c * 11, -1 + s * 11, 2, 2); P.ball(DK, c * 1.2, -1.6 + s * 1.2, 3.8); P.ball(lk ? RD : GL, c * 2, -1.6 + s * 2, 2 + (lk ? .5 : 0)); P.dot(W1, c * 2 - .6, -2.4 + s * 2, 1, 1); P.pop();
    }); glowAt(this, e, Math.cos(this.ang) * 2.4, dy - 1 + Math.sin(this.ang) * 2.4, 2.6, lk ? '#ff4a5a' : '#4fe0d8', .8);
  };
  MOBC.Roller.prototype.draw = function (e) {
    const rev = this.st === 'rev' || this.st === 'roll', dx = this.st === 'rev' ? rnd(-.8, .8) : 0; this.art(e, 48, 48, 24, 36, P => {
      P.push().move(dx, -11.6).turn(this.rot); const V = [], n = 11; for (let i = 0; i < n; i++) { const q = i / n * TAU, w = TAU / n; V.push(Math.cos(q) * 10.4, Math.sin(q) * 10.4, Math.cos(q + w * .3) * 14.4, Math.sin(q + w * .3) * 14.4, Math.cos(q + w * .6) * 10.6, Math.sin(q + w * .6) * 10.6); } P.poly(SW, V, { bev: 1.6, t: .54 }); P.ball(DK, 0, 0, 6.6); for (let i = 0; i < 4; i++) { const q = i / 4 * TAU; P.limb(SW, Math.cos(q) * 3, Math.sin(q) * 3, 1.3, Math.cos(q) * 7, Math.sin(q) * 7, 1.3); } P.ball(BD, 0, 0, 4); for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + .3; P.dot(P.tone(BD, i & 1 ? 1 : 6), Math.cos(q) * 3.6, Math.sin(q) * 3.6, 1, 1); } P.pop(); P.push().move(dx, -11.6); P.ball(rev ? RD : GL, 0, 0, 2); P.dot(W1, -.6, -.6, 1, 1); if (rev) { P.line(DK1, -5, -5, -1, -3, 1); P.line(DK1, 5, -5, 1, -3, 1); } P.pop();
    }); glowAt(this, e, 0, -11.6, 3, rev ? '#ff4a5a' : '#4fe0d8', .9);
  };
}

/* ---------- wisps: a lantern's ghost with a face ---------- */
{
  const _w = new Map(), M = c => { let q = _w.get(c); if (!q) { q = { o: MT(c, { glow: 1, rim: 0, sh: '#14104e', hi: '#ffffff' }), i: MT(mixHex(c, '#ffffff', .55), { glow: 1, rim: 0, sh: c, hi: '#ffffff' }) }; _w.set(c, q); } return q; };
  MOBC.Wisp.prototype.draw = function (e) {
    const D = this.D, Q = M(D.c), p = this.trail, k = this.st === 'glow' ? 1 + this.stT * .8 : 1 + Math.sin(this.t * 4) * .05, t = this.t; e.imageSmoothingEnabled = true; for (let i = 6; i > 0; i--) { al(e, .42 * (1 - i / 7)); const r = (13 - i * 1.3) * k; e.drawImage(haze(D.c), p[i][0] - r, p[i][1] - i * .6 - r, r * 2, r * 2); }
    this.art(e, 84, 84, 42, 52, P => {
      for (let i = 8; i > 1; i--) { const x = p[i][0] - this.rx, y = p[i][1] - this.ry - i * .6, r = Math.max(1, Math.round(4.4 - i * .45)); P.glint(P.tone(Q.o, i > 5 ? 3 : 4), x + Math.sin(t * 5 + i * 2) * 1.6, y, r, r); }
      P.push().move(0, -9).scale(k); const s = Math.sin(t * 9), u = Math.sin(t * 6 + 1); P.poly(Q.o, [-6.4, 2, -7, -3, -4.4 + u, -8.4, -2.6, -5.6, s * 1.4, -13.6, 2.4, -6.6, 4.8 + u, -9.6, 7, -3, 6.4, 2, 3.6, 6.2, -3.6, 6.2], { t: .5, g: [0, 7, .3, 0, -11, .8] }); P.ball(Q.i, 0, 1, 4.8, 4.4); const f = this.face * .8; P.dot(DK1, f - 2.4, .4, 2, 3); P.dot(DK1, f + 2.4, .4, 2, 3); P.dot(DK1, f, 3.6, this.tgt ? 3 : 2, this.st === 'glow' ? 2 : 1); P.pop();
      for (let i = 0; i < 3; i++) { const q = t * 3 + i * TAU / 3, x = Math.cos(q) * 12 * k, y = -9 + Math.sin(q) * 3.6 + Math.cos(q) * Math.sin(t) * 3; P.glint(P.tone(Q.i, 6), x, y, 2, 2); P.glint(P.tone(Q.o, 4), Math.cos(q - .3) * 12 * k, -9 + Math.sin(q - .3) * 3.6 + Math.cos(q - .3) * Math.sin(t) * 3, 1, 1); }
    });
  };
}

/* ---------- the Rimehound: a wolf that winter kept ---------- */
{
  const F = MT('#6fa2d2', { sh: '#160f52', hi: '#f6ffff', rim: '#c8f6ff', m2: MT('#eef8ff', { sh: '#4a5aa8' }), p: (u, v, t) => v > -11.4 + Math.sin(u * .9) * .9 && u < 12 ? t + 10.02 : fur(u, v, t, .1) }), F1 = MT('#6fa2d2', { sh: '#160f52', hi: '#f6ffff', rim: '#c8f6ff' }), FF = MT('#456aa4', { sh: '#100a40', rim: '#8fd0ff' }), IC = MT('#c4f2ff', { sh: '#2a4ab0', hi: '#ffffff' }), CR = MT('#eef8ff', { sh: '#4a5aa8' }), MO = MT('#c04a8a', { rim: 0 });
  MOBC.Hound.prototype.draw = function (e) {
    const h = this.hd, t = this.t, b = Math.round(Math.sin(t * (4 + Math.abs(this.vx) * .08)) * Math.min(2, Math.abs(this.vx) * .014) + Math.max(0, h) * 3), bite = this.st === 'leap' ? 1 : this.st === 'crouch' ? .45 : .12 + Math.max(0, Math.sin(t * 5)) * .12; let ex = 0, ey = 0; this.art(e, 104, 78, 52, 66, P => {
      const paw = ([, , x, y], M) => P.dot(P.tone(M, 6), x + this.face, y - 1, 3, 1); paw(legP(P, this, 0, FF, 2.9, 1.8, 1.4, 1, b), FF); paw(legP(P, this, 1, FF, 2.6, 1.7, 1.4, -1, b), FF);
      const T0 = rel(this, this.tail).map(([x, y]) => [x, y + 1]); P.chain(F1, T0.slice(0, 5), 2.4, 3.8, 2); P.body(CR, 1, [T0[4][0], T0[4][1], 3, T0[5][0], T0[5][1], 1.4]);
      P.push().scale(this.face, 1).move(0, b - 13).turn(this.til).move(0, 13); for (let i = 0; i < 6; i++) { const x = -5 + i * 3.3, y = -19 - i * .7, l = 7.4 + (i % 2) * 2.6 + Math.max(0, h) * 3; P.poly(IC, [x - 1.9, y + 3, x - 3.6 - l * .24, y - l, x + 2, y + 3], { t: .58 + (i % 2) * .14 }); }
      P.body(F, 4, [-11, -15, 5, -2, -14.4, 4.4, -2, -14.4, 4.4, 8, -16, 6.6]); /* ruff */ for (let i = 0; i < 5; i++) P.tuft(CR, 11 + i * .5, -20 + i * 2.7, 2.2 - i * .34, 5.6, 1.9, .62 - i * .05);
      P.push().move(14, -20 + Math.max(0, h) * 4).turn(h * .3 + .06); P.poly(FF, [-2.4, -4, -5.4, -11, 1, -7], { t: .5 }); P.push().move(1, 2).turn(bite * .5); P.body(F1, 1, [0, 1, 2, 7.4, 1.8, 1.1]); P.line(P.tone(MO, 3), 2, 0, 8, 1); for (const x of [4, 6.4, 8.4]) P.dot(W1, x, -.4, 1, 2); P.pop();
      P.body(F1, 2, [0, -1.6, 4.4, 4, -1.4, 3, 4, -1.4, 3, 11, 0, 1.7]); P.dot(DK1, 12.6, -1, 2, 2); for (const x of [6, 8.4, 10.6]) P.dot(W1, x, 2.2, 1, 2); P.poly(F1, [.4, -4.6, -1.6, -13, 4, -6], { t: .6 }); P.dot(P.tone(MO, 4), 1, -8, 1, 3); P.tuft(CR, -2, 2, 2.4, 5, 2, .6); P.line(P.tone(F, 1), 2, -4.6, 6, -3.2, 1); P.dot(uc('#7ff6ff'), 4, -2.4, 3, 1); P.dot(W1, 5, -2.4, 1, 1); [ex, ey] = P.at(4, -2.4); P.pop(); P.pop();
      paw(legP(P, this, 2, F1, 3.4, 2, 1.6, 1, b), CR); paw(legP(P, this, 3, F1, 3.1, 2, 1.6, -1, b), CR);
    }); glowAt(this, e, ex - 52, ey - 66, 1.7, '#7ff6ff', .9);
  };
}

/* ---------- the Ember imp ---------- */
{
  const B = MT('#e0482a', { sh: '#3a0634', hi: '#ffe08a', rim: '#ffb04a', m2: MT('#ffb45a', { sh: '#8a1a2a' }), p: (u, v, t) => u > -.6 && u < 5.6 && v > -5 && v < 3 ? t + 10.03 : t }), HN = MT('#ffe2a0', { sh: '#7a2a3a', rim: 0 }), WG = MT('#8a1f3c', { sh: '#22062e', rim: '#ff7a4a' }), FL = MT('#ff7a1f', { glow: 1, rim: 0 }), FY = MT('#ffe66a', { glow: 1, rim: 0 }), LM = MT('#c23a28', { sh: '#3a0634', rim: '#ffb04a' });
  MOBC.Imp.prototype.draw = function (e) {
    const t = this.t, y0 = -14 + Math.sin(t * 5) * 1.6; this.art(e, 64, 72, 32, 52, P => {
      P.push().move(0, y0).scale(this.face, 1); const lx = -clamp(this.vx * this.face * .02, -5, 5), s = Math.sin(t * 21), u = Math.sin(t * 15 + 1); P.poly(FL, [-5.4, 1, -6.4 + lx * .4, 6, -3.4 + lx + u, 8, -2.4 + lx, 12 + u, lx * 1.4 + s, 18 + s * 2, 2 + lx, 11 - u, 4 + lx * .8, 8, 6 + lx * .3, 5, 5.4, 1], { t: .55 }); P.poly(FY, [-3, 2, -2.4 + lx * .6, 7, lx + s * .6, 12 + s, 2.4 + lx * .6, 7, 3.2, 2], { t: .75, sep: 0 });
      /* small bat wings and a tail */ const w = Math.sin(t * 18) * 3; P.poly(WG, [-3, -5, -9, -11 - w, -12, -8 - w * .6, -10, -6, -12, -3.6, -8, -3.4, -4, -1], { t: .5, bev: 1 }); P.body(LM, 1, [-3, 1, 1.4, -8, 3 + Math.sin(t * 6), .9]); P.poly(LM, [-8, .6 + Math.sin(t * 6), -13, 2.6 + Math.sin(t * 6), -8.4, 5.4 + Math.sin(t * 6)], { t: .6 });
      P.body(B, 2, [0, -.6, 4, .4, .6, 3.6]); 
      P.body(B, 3, [-1.6, -9, 6, 2.6, -9, 6]); for (const [x, k] of [[-3.6, -1], [4.8, 1]]) P.poly(HN, [x - 2, -12.4, x + k * 3.6 - 1, -16.4, x + k * 2, -21, x + k * 5.8 + .4, -17, x + 2, -12.8], { t: k < 0 ? .76 : .58 }); /* eyes and a grin full of teeth */ for (const x of [0, 5.4]) { P.dot(uc('#fff27a'), x, -10.6, 3, 3); P.dot(DK1, x + .8, -10, 1, 2); } P.line(P.tone(B, 1), -2.4, -13.4, 1.4, -12, 1); P.line(P.tone(B, 1), 8, -13.4, 4.4, -12, 1); P.dot(DK1, 3, -6, 9, 2); P.dot(DK1, 3, -4.6, 5, 1); for (const x of [-.6, 1.4, 3.4, 5.4]) P.dot(W1, x, -6.6, 1, 1); P.dot(W1, 2.4, -5, 1, 1); P.dot(W1, 4.4, -5, 1, 1);
      const ax = 3 + Math.cos(this.arm) * 9, ay = 0 + Math.sin(this.arm) * 9; P.limb(LM, 2, -.4, 1.4, (ax + 2) * .5 + 1, ay * .5 + 1.4, 1.2, ax, ay, 1.6); if (this.st === 'wind') { const k = 1 + this.stT * 1.4; P.push().move(ax, ay - 3 * k).scale(k); P.poly(FL, [-3, 2, -3.4, -1, -1, -3, s * .6, -7, 1.8, -3, 3.6, -1, 3, 2, 0, 4], { t: .6 }); P.ball(FY, 0, .8, 1.8); P.pop(); } P.pop();
    }); glowAt(this, e, 0, y0 + 6, 4, '#ff7a2a', .6); if (this.st === 'wind') glowAt(this, e, this.face * (2 + Math.cos(this.arm) * 9), y0 - 5 + Math.sin(this.arm) * 9, 3 + this.stT * 5, '#ffb04a', .9);
  };
}

/* ---------- the Cinderdrake: a long young dragon ---------- */
{
  const sc = (u, v, t) => { const r = Math.floor(v / 2.6), x = (u / 3 + (r & 1) * .5 + 40) % 1; return t + (x < .3 ? -.16 : x > .8 ? .07 : 0); }, B = MT('#c93a2c', { sh: '#2c0634', hi: '#ffd28a', rim: '#ff9a4a', m2: MT('#ffb85a', { sh: '#7a1a3a' }), p: (u, v, t) => v > 1.4 ? t + 10 + (Math.floor(u * .6) & 1 ? -.08 : .06) : sc(u, v, t) }), HD = MT('#c93a2c', { sh: '#2c0634', hi: '#ffd28a', rim: '#ff9a4a' }), WM = MT('#8a2238', { sh: '#1e0430', hi: '#ffb06a', rim: '#ff7a4a' }), WF = MT('#5a1836', { sh: '#160228', rim: '#a83a4a' }), BN = MT('#e8583a', { sh: '#3a0838', rim: 0 }), HN = MT('#ffe2a0', { sh: '#6a2a3a', rim: 0 }), GL = MT('#ffd24a', { glow: 1, rim: 0 });
  MOBC.Drake.prototype.draw = function (e) {
    const p = rel(this, this.C), t = this.t; let mx = 0, my = 0; this.art(e, 150, 140, 75, 78, P => {
      const wing = (near, k) => { const [x, y] = p[3], a = Math.atan2(p[2][1] - p[4][1], p[2][0] - p[4][0]), f = Math.sin(this.fl) * k, sd = Math.cos(a) < 0 ? -1 : 1, M = near ? WM : WF, ty = -10 - f * 22; P.push().move(x, y).turn(a).scale(1, sd); const T1 = [-11, ty], F1 = [-20, ty * .45 + 1], F2 = [-20, ty * .12 + 4], F3 = [-13, 5]; P.poly(M, [3, -2, -2, ty * .62 - 2, T1[0], T1[1], -13, ty * .66, F1[0], F1[1], -15, ty * .3 + 1.6, F2[0], F2[1], -13, 3, F3[0], F3[1], -2, 2.4], { t: .5, g: [0, 0, .62, -18, ty * .5, .3] }); const c = P.tone(M, 5); for (const q of [F1, F2, F3]) P.line(c, -1, ty * .5, q[0], q[1], 1); P.body(near ? BN : WM, 1, [2, -1, 1.8, -2, ty * .6, 1.4, -2, ty * .6, 1.4, T1[0], T1[1], .7]); P.poly(HN, [-3, ty * .6, -4, ty * .6 - 4, -.6, ty * .6], { t: .8 }); P.pop(); };
      wing(0, .8); for (let i = 10; i > 0; i--) { const r = i < 5 ? 5.2 : 5.2 - (i - 4) * .66, a = Math.atan2(p[i - 1][1] - (p[i + 1] || p[i])[1], p[i - 1][0] - (p[i + 1] || p[i])[0]), sd = Math.cos(a) < 0 ? -1 : 1; P.push().move(p[i][0], p[i][1]).turn(a).scale(1, sd); if (i > 0 && i < 10) P.poly(HN, [-2.6, -r + 1, -4.6, -r - 3.6 - (i & 1), 1.8, -r + 1], { t: .66 }); if (i === 10) P.poly(BN, [0, -1, -5, -5, -10, 0, -5, 5, 0, 1], { t: .55, bev: 1 }); P.body(B, 1, [-1.6, 0, Math.max(1.2, r), 2, 0, Math.max(1.2, r)]); if (i === 3 || i === 7) P.limb(BN, 0, r - 1.6, 1.7, -2 + Math.sin(t * 6 + i), r + 3, 1.2, 1 + Math.sin(t * 6 + i), r + 5.4, .9); P.pop(); } wing(1, 1);
      P.push().move(p[0][0], p[0][1]).turn(this.h2); if (Math.cos(this.h2) < 0) P.scale(1, -1); const j = this.jaw; for (const [y, l] of [[-2.4, 13], [-.6, 10]]) P.poly(HN, [0, y - 2, -l * .6, y - 5, -l, y - 4.4, -l * .5, y - 1.6, -1, y + 1], { t: .72 }); P.push().move(0, 1.6).turn(j * .5); P.body(HD, 1, [0, .6, 2.2, 8.6, 1.4, 1.3]); for (const x of [4, 6.4, 9]) P.dot(W1, x, -.4, 1, 2); P.pop(); if (j > .3) { P.ball(GL, 4, 1.4, 1.4 + j * 1.6); } P.push().turn(-j * .32); P.body(HD, 2, [0, -.6, 4.4, 5, -1.4, 3, 5, -1.4, 3, 11.4, 0, 1.9]); for (const x of [6, 8.4, 11]) P.dot(W1, x, 2, 1, 2); P.dot(DK1, 12, -1.6, 1, 1); P.poly(HN, [9.4, -1.6, 11, -5, 12, -1], { t: .8 }); P.line(P.tone(HD, 1), 2, -4, 6.4, -3, 1); P.dot(uc('#ffe95a'), 4, -2.2, 3, 1); P.dot(DK1, 4, -2.2, 1, 1); P.pop(); [mx, my] = P.at(6, 1); P.pop();
    }); if (this.jaw > .3) glowAt(this, e, mx - 75, my - 78, 3 + this.jaw * 3, '#ffb04a', this.jaw);
  };
}

/* ---------- the Volt jelly ---------- */
{
  let sh = 0, cy = 0; const B = MT('#5ab4f0', { sh: '#241a86', hi: '#ffffff', rim: '#c8fbff', di: .9, m2: MT('#ff9fe0', { glow: 1 }), p: (u, v, t, q) => { const d = Math.sqrt(u * u + (v - cy) * (v - cy) * 1.4); if (d < 3.2 + sh * 2) return 10.95 - d * .1; const r = Math.abs(Math.sin(u * .62)) > .93 && v > cy ? .16 : 0; return t * .6 + (q > .82 ? .26 : .1) + r + (d < 7 ? .12 : 0); } }), FR = MT('#ff8fd8', { sh: '#4a1a86', rim: 0 }), TN = MT('#7fd8ff', { sh: '#2a1a86', rim: 0 }), GL = MT('#ffd0f4', { glow: 1, rim: 0 });
  MOBC.Jelly.prototype.draw = function (e) {
    const q = this.pu, t = this.t, W = 14 - q * 3.4, H = 14 + q * 3.6; sh = this.st === 'shock' ? Math.min(1, this.stT * 1.9) : 0; const hot = sh ? uc('#fff27a') : 0; this.art(e, 72, 92, 36, 44, P => {
      this.T.forEach((c, i) => { const L = rel(this, c), k = i % 2; for (let j = 1; j < 7; j++) { const s0 = Math.sin(t * 4 + (j - 1) * .9 + i) * (j - 1) * .35, s1 = Math.sin(t * 4 + j * .9 + i) * j * .35, col = hot && (j + (t * 20 | 0)) % 3 === 0 ? hot : P.tone(k ? FR : TN, 5 - (j >> 1)); P.line(col, L[j - 1][0] + s0, L[j - 1][1], L[j][0] + s1, L[j][1]); if (!k) P.line(P.tone(TN, 3), L[j - 1][0] + s0 + 1, L[j - 1][1], L[j][0] + s1 + 1, L[j][1]); } const l = L[6], s = Math.sin(t * 4 + 5.4 + i) * 2.1; P.ball(GL, l[0] + s, l[1], 1.5); });
      /* frilly mouth */ P.push().move(0, -10); for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5; P.body(FR, 1, [x, 0, 1.9, x + Math.sin(t * 3 + i) * 1.6, 7 + (i & 1) * 3 + q * 3, 1]); }
      cy = -H * .42; P.body(B, 5, [-W * .52, -H * .36, H * .4, W * .52, -H * .36, H * .4, 0, -H * .5, H * .52, 0, -H * .5, H * .52]); for (let i = 0; i < 7; i++) { const u = (i + .5) / 7 * 2 - 1; P.ball(i & 1 ? FR : B, u * W * .92, 1.6 - q * 2 - Math.abs(u) * .6, 2.3); } P.dot(W1, -W * .42, -H * .74, 4, 1); P.dot(W1, -W * .58, -H * .6, 1, 3); P.dot(P.tone(B, 6), W * .5, -H * .34, 2, 1); for (const [x, y] of [[-6, -9], [6, -8], [1, -12]]) P.dot(P.tone(FR, 5), x, y, 1, 1);
      if (sh) P.line(hot, -3, -H * .5, 0, -H * .3), P.line(hot, 0, -H * .3, 3, -H * .6); P.pop();
    }); glowAt(this, e, 0, -10 + cy, 5 + sh * 5, sh ? '#fff27a' : '#ff9fe0', .55 + sh * .4);
  };
}

/* ---------- the Finback ---------- */
{
  const B = MT('#3a6ec8', { sh: '#0e0a44', hi: '#d8fbff', rim: '#8fd8ff', m2: MT('#eaf4ff', { sh: '#46569c' }), m3: MT('#7ff6ff', { glow: 1 }), p: (u, v, t) => { if (v > 1.6 + Math.sin(u * .5) * .5) return 10.04 + t; if (v < -.4 && u < 4 && u > -14 && Math.abs((u + v * .5 + 40) % 4.2 - 1) < .75) return 20.55 + t * .4; return t; } }), F = MT('#2c56a6', { sh: '#0a083a', rim: '#8fd8ff' }), MO = MT('#d0406a', { sh: '#3a0a3a', rim: 0 });
  MOBC.Finback.prototype.draw = function (e) {
    const s = Math.sin(this.sw), s2 = Math.sin(this.sw - 1); this.art(e, 96, 96, 48, 56, P => {
      P.push().move(0, -8).turn(this.a); if (Math.cos(this.a) < 0) P.scale(1, -1); P.poly(F, [-15, s * 1.4 - 2, -22, -5 + s * 4, -29, -14 + s * 5, -25, -2 + s * 5, -28, 10 + s * 5, -20, 4 + s * 3, -15, s * 1.4 + 2], { t: .5, bev: 1.4 }); P.poly(F, [0, 4, -2, 12 + s, -9, 14 + s * 2, -6, 7, -7, 4], { t: .4, bev: 1.2 });
      const j = this.jaw * 4; P.push().move(9, 2.6).turn(this.jaw * .42); P.body(MT.jaw || (MT.jaw = MT('#eaf4ff', { sh: '#46569c' })), 1, [0, 1, 2.6, 7.6, 1.2, 1.5]); if (j > .6) P.poly(MO, [-1, -2, 8, -.6, 8, .8, 0, 1.4], { t: .4, sep: 0 }); for (const x of [2, 4, 6, 8]) P.dot(W1, x, -.8, 1, 2); P.pop();
      P.poly(F, [2, -5, -5, -15, -12, -17, -9.6, -9, -9, -4], { t: .56, bev: 1.4 }); P.body(B, 5, [-15, s2 * 1.2, 1.8, -5, -.4, 5.6, -5, -.4, 5.6, 6, -.6, 6.6, 6, -.6, 6.6, 16, .2 - j * .4, 3.2]); for (const x of [9, 11, 13, 15.4]) P.dot(W1, x, 3 - j * .3, 1, 2); for (const x of [2.4, 4.4, 6.4]) P.line(P.tone(B, 1), x, -1.6, x - .8, 2.4, 1);
      P.poly(F, [2, 3.4, -2, 10 + s2, -9, 12 + s2 * 1.6, -5, 5.6], { t: .6, bev: 1.2 }); P.dot(DK1, 12, -2.6 - j * .3, 3, 3); P.dot(uc('#ffe95a'), 12.4, -2.8 - j * .3, 2, 1); P.dot(DK1, 17.6, -1.4, 1, 1); P.pop();
    });
  };
}

/* ---------- golems: boulders that got up ---------- */
{
  const K = { golem: { r: MT('#6d6796', { sh: '#160c40', hi: '#e8ecff', rim: '#b08bff', p: null }), d: MT('#4a4672', { sh: '#100930', rim: '#8a6ad8' }), g: MT('#7ff0dc', { sh: '#2a2a96', hi: '#ffffff', glow: 1 }), m: MT('#5fae6a', { sh: '#16305a' }), c: '#9fffe8' }, golem_ember: { r: MT('#5c4350', { sh: '#14061e', hi: '#ffc9a0', rim: '#ff7a4a' }), d: MT('#3c2c3c', { sh: '#0e0416', rim: '#c84a3a' }), g: MT('#ffb04a', { sh: '#c02a2a', hi: '#fff6c8', glow: 1 }), m: MT('#ff6a2a', { glow: 1, sh: '#8a1a2a' }), c: '#ffb04a' } };
  MOBC.Golem.prototype.draw = function (e) {
    const Q = K[this.k] || K.golem, f = this.face, t = this.t, b = Math.round(Math.sin(t * 1.7) * .8 + Math.abs(Math.sin(t * 3)) * Math.min(1.4, Math.abs(this.vx) * .03)), gl = clamp(.5 + .5 * Math.sin(t * 2.4) + (this.st === 'raise' ? .5 : 0), 0, 1); let cx = 0, cy = 0;
    const rock = (P, M, x, y, r, s, n = 8, tt = .5) => { const V = []; for (let i = 0; i < n; i++) { const q = i / n * TAU + .2, k = r * (.88 + h01(i, s, this.id & 7) * .24); V.push(x + Math.cos(q) * k, y + Math.sin(q) * k); } P.poly(M, V, { bev: Math.max(1.6, r * .34), t: tt }); /* chips and a crack */ P.dot(P.tone(M, 2), x + r * .2, y + r * .1, Math.max(1, Math.round(r * .24)), 1); P.dot(P.tone(M, 5), x - r * .3, y - r * .34, Math.max(1, Math.round(r * .3)), 1); };
    const crack = (P, L) => { for (let i = 2; i < L.length; i += 2) { P.line(P.tone(Q.g, 2 + Math.round(gl * 3)), L[i - 2], L[i - 1], L[i], L[i + 1], 1); } };
    this.art(e, 128, 118, 64, 98, P => {
      for (const i of [0, 1]) { const M = i ? Q.r : Q.d, [hx, hy] = this.L.q[i], p = this.L.f[i]; if (p.x === null) continue; const X = hx * f, Y = hy + b, fx = p.x - this.rx, fy = p.y - this.ry, [kx, ky] = ik(X, Y, fx, fy - 4, this.L.a, this.L.b, -f); P.limb(Q.d, X, Y, 3.6, kx, ky, 3.4, fx, fy - 4, 3.4); rock(P, M, (X + kx) / 2, (Y + ky) / 2, 5.2, 11 + i, 7); P.poly(M, [fx - 7, fy, fx - 6, fy - 6.4, fx + 4 * f, fy - 7.4, fx + 8 * f, fy - 3, fx + 7.6 * f, fy], { bev: 1.8, t: .5 }); rock(P, M, kx, ky, 3.4, 15 + i, 6, .6); }
      P.push().move(0, -16 + b).scale(f, 1).turn(this.lean); const armD = (sx, sy, a, k, M) => { const ex = sx + Math.cos(a + 1.35) * 11 * k, ey = sy + Math.sin(a + 1.35) * 11 * k, hx = ex + Math.cos(a + .7) * 12 * k, hy = ey + Math.sin(a + .7) * 12 * k; P.limb(Q.d, sx, sy, 3.4 * k, ex, ey, 3 * k, hx, hy, 3 * k); rock(P, M, sx, sy, 6.2 * k, 21, 7, .58); rock(P, M, (ex + hx) / 2, (ey + hy) / 2, 4.6 * k, 23, 7); rock(P, M, hx, hy, 7.2 * k, 3, 7); for (const q of [-1, 0, 1]) P.line(P.tone(M, 1), hx + 2, hy + q * 2.4, hx + 5 * k, hy + q * 2.6, 1); if (this.st === 'hurl' && this.stT < .6 && k === 1) rock(P, Q.r, hx + 3, hy - 9, 8.6, 9, 8, .56); }; armD(-8, -21, this.arm * .9 + .2, .86, Q.d);
      /* crystals or vents on the back */ for (const [x, y, q, s, w] of [[-12, -17, -1.15, 11, 2.4], [-10, -23, -.75, 15, 3], [-4, -27, -.3, 17, 3.2], [2, -28, .1, 11, 2.4]]) { P.push().move(x, y).turn(q); P.poly(Q.g, [-w, 1, -w * .9, -s * .62, 0, -s, w * .9, -s * .62, w, 1], { bev: 1.7, t: .46 + gl * .1 }); P.pop(); }
      rock(P, Q.r, 0, -8, 11.4, 7, 9, .42); rock(P, Q.r, 0, -17, 15.4, 1, 10, .52); /* moss or slag */ for (let i = 0; i < 9; i++) { const x = -10 + i * 2.4, y = -29.4 + Math.abs(i - 4) * .9 + (i & 1); P.dot(P.tone(Q.m, 3 + (i % 3)), x, y, 3, 2); if (i % 3 === 1) P.dot(P.tone(Q.m, 3), x, y + 2, 1, 2); }
      crack(P, [-9, -22, -4, -17, -6, -11]); crack(P, [-4, -17, 4, -15, 9, -20]); crack(P, [4, -15, 3, -7, 6, -3]); P.ball(Q.g, 1, -16, 3.3 + gl * .6); P.dot(W1, 0, -17, 1, 1); [cx, cy] = P.at(1, -16);
      rock(P, Q.r, 6, -32, 7.4, 5, 7, .54); P.poly(Q.d, [0, -36, 13, -35, 13.6, -32, 1, -32.6], { t: .42 }); P.dot(P.tone(Q.g, 6), 6, -31, 2, 2); P.dot(P.tone(Q.g, 6), 11, -31, 2, 2); P.line(P.tone(Q.r, 1), 5, -27.6, 12, -27.6, 1); armD(10, -22, this.arm, 1, Q.r); P.pop();
    }); glowAt(this, e, cx - 64, cy - 98, 4.4, Q.c, .5 + gl * .4);
  };
}

/* ---------- the Sporeling ---------- */
{
  let gw = 0; const C = MT('#1fb8b0', { sh: '#14105a', hi: '#e8fff4', rim: '#7ffff0', m2: MT('#eaffd0', { sh: '#3a8a9a', glow: 1 }), p: (u, v, t) => { for (const [a, b, r] of [[-7, -4, 2.3], [-.4, -8, 2.7], [6.6, -4, 2.1], [3, -1.4, 1.2], [-3, -1, 1.1]]) if (hyp(u - a, v - b) < r) return 10.3 + t * .6 + gw; return t; } }), S = MT('#eafbe6', { sh: '#4a5aa0', hi: '#ffffff', rim: '#7ffff0' }), G = MT('#ffb0c8', { sh: '#6a2a7a', rim: 0 }), L = MT('#b8dccc', { sh: '#33407e', rim: '#7ffff0' });
  MOBC.Sporeling.prototype.draw = function (e) {
    const q = this.sq2, t = this.t, w = Math.sin(this.wad), hd = Math.max(0, q), f = this.face; gw = .12 * Math.sin(t * 3); this.art(e, 56, 60, 28, 50, P => {
      for (const s of [-1, 1]) { const l = Math.max(0, Math.sin(this.wad + (s > 0 ? 0 : Math.PI))) * 3 * (1 - hd); P.limb(L, s * 3, -6 + hd * 3, 1.8, s * 3.4 + f * l * .5, -1.4 - l, 2); }
      P.push().move(0, -4 + hd * 3).turn(w * .1 * (1 - hd)); P.body(S, 3, [0, -3.4, 6.2, 0, -10 + hd * 6, 4.6]); const cy = -11.6 + hd * 9; if (hd < .6) { P.dot(DK1, f - 2, -5, 2, 3); P.dot(DK1, f + 2, -5, 2, 3); P.dot(W1, f - 1.6, -6, 1, 1); P.dot(W1, f + 2.4, -6, 1, 1); P.dot(P.tone(G, 4), f - 3.6, -2.8, 2, 1); P.dot(P.tone(G, 4), f + 3.6, -2.8, 2, 1); P.dot(DK1, f, -2.4, this.st === 'puff' ? 3 : 2, this.st === 'puff' ? 2 : 1); }
      /* gills, then the hat */ P.poly(G, [-12, cy + .6, 12, cy + .6, 7, cy + 4, -7, cy + 4], { t: .4 }); for (let i = -4; i <= 4; i++) P.line(P.tone(G, 2), i * 2.6, cy + 1, i * 1.6, cy + 4, 1); P.push().move(0, cy).scale(1 - q * .05, (1 + hd * -.12) * .84); P.body(C, 5, [-8, -2.6, 5, 8, -2.6, 5, 0, -7, 7.6, 0, -7, 7.6]); P.dot(W1, -7, -10.6, 3, 1); P.pop(); P.pop();
    });
  };
}

/* ---------- the Cloudling ---------- */
{
  let dk = 0; const C = MT('#dfe9ff', { sh: '#3a3f96', hi: '#ffffff', rim: '#ffffff', di: .9 }), D = MT('#5a6090', { sh: '#120c3c', hi: '#c8d8ff', rim: '#ffe95a', di: .9 }), M = MT('#9fb0dc', { sh: '#262a78', hi: '#ffffff', rim: '#dfe9ff', di: .9 }), Z = MT('#ffe95a', { glow: 1, rim: 0, hi: '#ffffff' });
  MOBC.Cloudling.prototype.draw = function (e) {
    const t = this.t, y = -8 + Math.sin(t * 1.8) * 2, Q = this.dk > .66 ? D : this.dk > .3 ? M : C; if (this.st === 'dark') { al(e, .2 + this.stT * .5); seg(e, this.rx, this.ry + y, this.rx, this.ry + y + 200, 1 + this.stT * 2, this.D.c2); al(e, 1); }
    this.art(e, 76, 60, 38, 38, P => {
      P.push().move(0, y); const S = []; for (const [a, b, r] of this.B) { const R1 = r + Math.sin(t * 2 + a) * .7, x = a - this.vx * .002 * Math.abs(a); S.push(x, b, R1, x, b, R1); } S.push(-13, 3, 4, 13, 3, 4); P.body(Q, 2, S); const f = this.face * 3, a = this.tgt ? 1 : 0; for (const q of [-4.6, 4.6]) { P.dot(DK1, f + q, -1.6, 3, 4); P.dot(this.dk > .3 ? uc('#ffe95a') : W1, f + q + .4, -2.6, 1, 2); if (a) P.line(P.tone(Q, 1), f + q - Math.sign(q) * -2.6, -5.4, f + q - Math.sign(q) * 2, -3.8, 1); } P.dot(DK1, f, 2.4, this.st === 'strike' ? 5 : 3, this.st === 'strike' ? 3 : 1); P.dot(P.tone(TOPS.pk || (TOPS.pk = MT('#ff9fc0')), 4), f - 8, 1, 2, 1); P.dot(P.tone(TOPS.pk, 4), f + 8.6, 1, 2, 1);
      const z = this.dk > .3 && chance(.6) ? 6 : 4; for (const [x, k] of [[-8, .8], [9, 1]]) { P.poly(Z, [x + 1, 6, x - 3 * k, 11, x - .4, 11, x - 2 * k, 16, x + 3.4 * k, 9.6, x + .8, 9.6, x + 3, 6], { t: z / 6 }); } P.pop();
    }); if (this.dk > .3) glowAt(this, e, 0, y + 6, 6, '#ffe95a', this.dk * .7);
  };
}

/* ---------- the Snapchest ---------- */
{
  const WD = MT('#a8642e', { sh: '#2c0c34', hi: '#ffd8a0', rim: '#ff8a5a', p: (u, v, t) => t + (Math.abs((v + 40) % 4.4 - 1) < .55 ? -.16 : 0) + (grain(u * .3, v * .9) - .5) * .1 }), GD = MT('#ffc23a', { sh: '#7a2a1a', hi: '#ffffe0', rim: 0 }), MO = MT('#7a1238', { sh: '#1c0420', rim: 0 }), TG = MT('#ff5a86', { sh: '#7a1450', hi: '#ffd0dc', rim: 0 }), TH = MT('#fff6e0', { sh: '#8a6a86', rim: 0 }), old = MOBC.Snapchest.prototype.draw;
  MOBC.Snapchest.prototype.draw = function (e, g) {
    if (this.st === 'idle') return old.call(this, e, g); const j = this.jaw, t = this.t; this.art(e, 76, 72, 38, 60, P => {
      P.push().scale(this.face * (1 - this.q * .3), 1 + this.q * .4); const o = j * .95; /* throat, tongue */ P.poly(MO, [-11, -8, 11, -8, 11 + j * 2, -10 - j * 14, -10, -10 - j * 6], { t: .4 });
      P.push().move(-12, -9).turn(-o); for (let i = 0; i < 5; i++) P.poly(TH, [1.4 + i * 4.7, 0, 3.6 + i * 4.7, 5, 5.8 + i * 4.7, 0], { t: .8 - i * .06 }); P.poly(WD, [0, 0, 0, -5, 3, -8.6, 8, -10, 16, -10, 21, -8.6, 24, -5, 24, 0], { bev: 1.6, t: .54 }); P.poly(GD, [0, 0, 0, -2.4, 24, -2.4, 24, 0], { t: .6 }); for (const x of [3, 19]) P.poly(GD, [x, 0, x, -9, x + 2.6, -9.6, x + 2.6, 0], { t: .66 }); /* eyes on the lid */ for (const x of [9, 15]) { P.ball(TH, x, -8.6, 2.6); P.dot(DK1, x + .8, -8.4, 2, 2); P.dot(uc('#ff3a5a'), x + 1, -8.4, 1, 1); } P.pop();
      P.body(TG, 1, [0, -8, 2.6, 10, -10 - j * 3, 2.4, 10, -10 - j * 3, 2.4, 15 + j * 8, -6 + Math.sin(t * 9) * 3, 1.7]); P.line(P.tone(TG, 2), 3, -8.4, 12, -9.6 - j * 3, 1);
      for (let i = 0; i < 5; i++) P.poly(TH, [-11 + i * 4.7, -8.6, -8.8 + i * 4.7, -14, -6.6 + i * 4.7, -8.6], { t: .8 - i * .06 }); P.poly(WD, [-12, 0, -12, -9, 12, -9, 12, 0], { bev: 1.4, t: .5 }); P.poly(GD, [-12, -7, -12, -9, 12, -9, 12, -7], { t: .62 }); for (const x of [-9, 7]) P.poly(GD, [x, 0, x, -9, x + 2.6, -9, x + 2.6, 0], { t: .66 }); P.poly(GD, [-2.4, -9.6, 2.6, -9.6, 2.6, -4, -2.4, -4], { t: .74, bev: 1 }); P.dot(DK1, 0, -6.4, 1, 3); P.pop();
    }); glowAt(this, e, this.face * 2, -12 - j * 5, 4, '#ff5a86', j * .6);
  };
}
