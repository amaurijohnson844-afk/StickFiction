'use strict';
/* Painted scenery and the sky's mood. Each biome has four parallax layers, drawn once into
   tiling strips (a little per frame, so nothing stutters). Env turns world time and biome into
   colours, light and weather; it only depends on the clock, so friends always share the same sky. */

const BGW = 1024, LIT = 250;                       // alpha 250 marks windows and lamps that shine at night
class Strip extends Pix {
  constructor(w, h, wy = 0) { super(w, h); this.wy = wy; }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (this.wy) y = mod(y, this.h); else if (y < 0 || y >= this.h) return; this.d[y * this.w + mod(x, this.w)] = c; }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); if (this.wy) y = mod(y, this.h); else if (y < 0 || y >= this.h) return 0; return this.d[y * this.w + mod(x, this.w)]; }
}
const lampP = c => alphaP(P32(c), LIT);
const pn = (x, n, s, W = BGW) => { const g = x / W * n, i = Math.floor(g), f = smooth(g - i); return lerp(h01(mod(i, n), 3, s), h01(mod(i + 1, n), 3, s), f) * 2 - 1; };
const pfbm = (x, n, s, o = 4, W = BGW) => { let a = 1, r = 0, t = 0; for (let i = 0; i < o; i++) { r += pn(x, n << i, s + i * 13, W) * a; t += a; a *= .5; } return r / t; };
const pv = (x, y, cx, cy, s, W = BGW) => { const n = Math.max(1, Math.round(W / cx)), gx = x / W * n, gy = y / cy, i = Math.floor(gx), j = Math.floor(gy), fx = smooth(gx - i), fy = smooth(gy - j), v = (a, b) => h01(mod(a, n), b, s); return lerp(lerp(v(i, j), v(i + 1, j), fx), lerp(v(i, j + 1), v(i + 1, j + 1), fx), fy) * 2 - 1; };

/* ---------- painters (generators, so work can be spread over frames) ---------- */
function* peaks(p, s, o) {
  const r = Rng(s), R = RP(o.c), S = o.sn ? RP(o.sn) : null, L = []; const n = o.n;
  for (let i = 0; i < n; i++) L.push([(i + r.f(-.32, .32)) * p.w / n, r.f(o.lo, o.hi), r.int(0, 9999)]); L.sort((a, b) => b[1] - a[1]);
  for (const [cx, hh, q] of L) {
    const ty = o.g - hh, w = hh * o.w;
    for (let y = Math.floor(ty); y < p.h; y++) {
      const t = (y - ty) / hh, half = w * Math.pow(t, o.e || .94) + (noise1(y / 5, q) * 2.4 + noise1(y / 17, q + 1) * 6) * Math.min(1, t * 3), rx = cx + (noise1(y / 12, q + 2) * .32 + noise1(y / 33, q + 3) * .3) * w * Math.min(t, .8), xl = cx - half + noise1(y / 3, q + 4) * 2, xr = cx + half + noise1(y / 3, q + 5) * 2;
      for (let x = Math.floor(xl); x <= xr; x++) {
        const lit = x < rx; let k = (lit ? 4.5 : 2.2) + noise2((x - cx) / (5 + 10 * t) + (lit ? y * .1 : -y * .1), y / 12, q + 6) * 1.7 - t * .3; if (lit && x > rx - 2) k += .7; if (x < xl + 1.5) k += .6;
        const snow = S && t < o.sl + noise1(x / 6, q + 7) * .13 + noise1(x / 2, q + 8) * .05 + (lit ? .05 : -.05); p.set(x, y, (snow ? S : R)[clamp(Math.round(k + (snow ? .9 : 0)), 0, 6)]);
      }
      if ((y & 31) === 31) yield;
    }
  }
}
function* hills(p, s, o) {
  const R = RP(o.c), R2 = o.c2 ? RP(o.c2) : R, H = new Int16Array(p.w), W = p.w;
  for (let x = 0; x < W; x++) { let h = o.g - (pfbm(x, o.n, s, o.oct || 3, W) * .5 + .5) * o.amp; if (o.dune) h = o.g - Math.pow(1 - Math.abs(pn(x, o.n, s, W)), 1.6) * o.amp - pfbm(x, 9, s + 5, 2, W) * 6; if (o.step) { const q = (o.g - h) / o.step, f = Math.floor(q); h = o.g - (f + smooth((q - f) * 4 - 1.5)) * o.step; } H[x] = Math.round(h); }
  for (let x = 0; x < W; x++) {
    const h = H[x], sl = H[mod(x + 3, W)] - H[mod(x - 3, W)];
    for (let y = h; y < p.h; y++) {
      const d = y - h; let k = d < 1 ? 6 : d < 3 ? 5 : 4.2 - Math.min(2.2, d / (o.dk || 70) * 2);
      if (o.dune) k = d < 1 ? 6 : 4 - clamp((H[mod(x + 18 + Math.round(d * .7), W)] - H[mod(x - 18 + Math.round(d * .7), W)]) / 9, -1, 1) * 1.25 * Math.max(0, 1 - d / 44) - d / 90 + ((y + Math.round(pv(x, y, 24, 9, s + 2, W) * 3)) % 5 === 0 ? .7 : 0);
      else { k += pv(x, y, 26, 9, s + 3, W) * .9 - clamp(sl * .12, -.8, .8); if (h01(x, y >> 1, s) > .86) k += (h01(x, y, s + 4) > .5 ? 1 : -1); if (o.strata && d > 2) k += Math.sin((y + pv(x, y, 40, 30, s + 6, W) * 5) * .7) * .9; }
      p.set(x, y, (R2 !== R && pv(x, y, 60, 26, s + 8, W) > .15 ? R2 : R)[clamp(Math.round(k), 0, 6)]);
    }
    if ((x & 63) === 63) yield;
  }
  return H;
}
const at = (H, x) => H[mod(Math.floor(x), H.length)];
function* grove(p, H, s, o) {
  const r = Rng(s), T2 = RP(o.bark || '#5a4030'), k = o.k; let n = 0;
  for (let x = r.int(0, 9); x < p.w; x += Math.max(2, o.sp * r.f(.45, 1.6))) {
    if (o.gap && pn(x, o.gap, s + 3, p.w) < (o.cut || 0)) continue; const kk = o.vk ? o.vk[r.int(0, o.vk.length - 1)] : k, c = crown(o.t, r.pick(o.cs), o.v !== undefined ? o.v : r.int(0, 2), kk), y = at(H, x) + 2, tl = Math.round((o.tr || 0) * r.f(.7, 1.35)), tw = Math.max(1, Math.round((o.tw || 5) * kk));
    if (tl) for (let t = 0; t < tl + 6 * kk; t++) for (let i = 0; i < tw; i++) p.set(x - tw / 2 + i, y - t, T2[i < tw * .4 ? 4 : i > tw * .7 ? 1 : 2]);
    p.blit(c.p, Math.round(x - c.w / 2), y - tl - c.h + Math.round(3 * kk)); if (o.lit && c.g) { /* glowing specks stay lit at night */ const im = c.gp || (c.gp = (() => { const g = c.g.getContext('2d').getImageData(0, 0, c.w, c.h); return new Uint32Array(g.data.buffer); })()); for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const v = im[j * c.w + i], b0 = c.p.d[j * c.w + i]; if (v) p.set(Math.round(x - c.w / 2) + i, y - tl - c.h + Math.round(3 * kk) + j, alphaP(b0 ? mixP(b0, v, .4) : v, LIT)); } }
    if (++n % 4 === 0) yield;
  }
}
const shade = (p, x, y, w, h, R, l = 4) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, R[i < 1 ? l + 1 : i > w * .6 ? l - 2 : (i + j * 3) % 7 === 0 ? l - 1 : l]); };
const cottage = (p, x, y, w, wall, roof, win, st = 1) => { const W = RP(wall), F = RP(roof), h = Math.round(w * .55); shade(p, x, y - h, w, h, W); for (let j = 0; j < w * .55 * st; j++) { const a = Math.round(j / st); for (let i = a - 2; i < w - a + 2; i++) p.set(x + i, y - h - j, F[j === 0 ? 2 : i < w / 2 ? 5 - (j % 2) : 3 - (j % 2)]); } for (let i = 2; i < w - 2; i += 5) p.rect(x + i, y - h + 2, 2, 2, lampP(win)); p.rect(x + w - 4, y - 4, 2, 4, W[0]); };
const windmill = (p, x, y, s = 1) => { const W = RP('#e8dcc4'), F = RP('#b0573a'); for (let j = 0; j < 26 * s; j++) { const w = Math.round((4 + j * .14) * s); for (let i = -w; i <= w; i++) p.set(x + i, y - 26 * s + j, W[i < -w * .3 ? 5 : i > w * .4 ? 2 : 4]); } for (let j = 0; j < 7 * s; j++) for (let i = -5 * s + j * .7; i <= 5 * s - j * .7; i++) p.set(x + i, y - 26 * s - j, F[i < 0 ? 5 : 3]); p.rect(x - 1, y - 12 * s, 2, 3, lampP('#ffd27a')); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + .35, c = Math.cos(a), d = Math.sin(a); for (let t = 2; t < 17 * s; t++) { p.set(x + c * t, y - 25 * s + d * t, F[1]); if (t > 5) for (let e = 1; e < 4 * s; e++) p.set(x + c * t - d * e, y - 25 * s + d * t + c * e, W[(t + e) % 3 ? 5 : 3]); } } };
/* A colossus: someone once carved a Filament holding up the broken sun. */
const colossus = (p, x, y, k, c, holds = 1) => { const R = RP(c), L = (a, b, d, e, t) => { p.line(x + a * k, y + b * k, x + d * k, y + e * k, R[2], t * k); p.line(x + a * k - 1, y + b * k, x + d * k - 1, y + e * k, R[4], Math.max(1, t * k - 2)); p.line(x + a * k - t * k * .3, y + b * k, x + d * k - t * k * .3, y + e * k, R[5], 1); }; L(-3, 0, -2, -14, 4); L(-2, -14, 0, -28, 4); L(9, 0, 6, -14, 4); L(6, -14, 1, -28, 4); L(0, -28, 0, -50, 5); L(0, -48, -10, -38, 3); L(-10, -38, -8, -27, 3); L(0, -48, 9, -58, 3); L(9, -58, 12, -72, 3); p.ball(x, y - 58 * k, 7 * k, R, 1, 5); if (holds) { const S = RP('#e8b050'); for (let a = 0; a < TAU; a += .02) { if ((a > .6 && a < 1.1) || (a > 3.6 && a < 3.9)) continue; for (let q = 9; q < 12; q++) p.set(x + 12 * k + Math.cos(a) * q * k, y - 85 * k + Math.sin(a) * q * k, S[q < 10 ? 3 : 5]); } } };
const arches = (p, x, y, n, c, hh = 26, sp = 16) => { const R = RP(c); for (let q = 0; q < n; q++) { const bx = x + q * sp, top = y - hh + Math.round(h01(q, 4, x) * 5); shade(p, bx, top, 4, y - top + 14, R, 4); if (h01(q, 7, x) > .22) { p.rect(bx, top - 4, sp + 4, 4, R[4]); p.rect(bx, top - 5, sp + 4, 1, R[6]); for (let i = 0; i < sp - 4; i++) { const u = (i - (sp - 5) / 2) / ((sp - 4) / 2), d = Math.round((1 - Math.sqrt(Math.max(0, 1 - u * u))) * 7); p.rect(bx + 4 + i, top, 1, d, R[3]); } } } };
const pagodaP = (p, x, y, n, c = '#c0485a', w = 22) => { const F = RP(c), W = RP('#efe3d8'); for (let q = 0; q < n; q++) { const ww = w - q * 4, yy = y - q * 11; shade(p, x - ww / 2 + 3, yy - 7, ww - 6, 7, W); for (let i = 0; i < ww - 10; i += 4) p.rect(x - ww / 2 + 5 + i, yy - 5, 2, 3, lampP('#ffd9a0')); for (let j = 0; j < 4; j++) for (let i = -ww / 2 - 2 + j * 1.6; i <= ww / 2 + 2 - j * 1.6; i++) p.set(x + i, yy - 8 - j, F[j === 0 ? 2 : i < 0 ? 5 : 3]); p.set(x - ww / 2 - 3, yy - 9, F[4]); p.set(x + ww / 2 + 3, yy - 9, F[3]); } p.rect(x - 1, y - n * 11 - 6, 1, 7, RP('#ffd23f')[4]); };
const karst = (p, x, y, h, w, c, g) => { const R = RP(c), G = RP(g), q = Math.floor(x) + 7; for (let j = 0; j < h + 60; j++) { const t = j / h, half = w * (.55 + .45 * Math.min(1, t * 1.6)) * Math.min(1, Math.sqrt(t * 9)) + noise1(j / 9, q) * 3 + noise1(j / 3, q + 1) * 1.2; for (let i = -half; i <= half; i++) { const u = i / half; let k = (u < -.15 ? 4.6 : u > .35 ? 2 : 3.4) + noise2(i / 3.5, j / 15, q + 2) * 1.5; const top = j < 5 + noise1(i / 3, q + 3) * 3 + (1 - Math.abs(u)) * 5 || noise2(i / 5, j / 5, q + 5) > .52; p.set(x + i, y - h + j, (top ? G : R)[clamp(Math.round(k + (top ? .6 : 0)), 0, 6)]); } } };
const mesa = (p, x, y, h, w, c) => { const R = RP(c), q = Math.floor(x) + 3; for (let j = 0; j < h + 60; j++) { const half = w + (j > h * .55 ? (j - h * .55) * .9 : 0) + noise1(j / 6, q) * 3; for (let i = -half; i <= half; i++) { const u = i / half; let k = (u < -.1 ? 4.6 : u > .4 ? 2.2 : 3.5) + Math.sin(j * .55 + noise1(i / 14, q) * 2) * .9 + noise2(i / 2.6, j / 16, q) * 1.1; if (j < 2) k = 6; p.set(x + i, y - h + j, R[clamp(Math.round(k), 0, 6)]); } } };
const pyramid = (p, x, y, h, c, steps = 0) => { const R = RP(c); for (let j = 0; j < h + 40; j++) { const half = steps ? Math.floor(j / steps) * steps * 1.15 + 4 : j * 1.25, rx = half * .28; for (let i = -half; i <= half; i++) { let k = i < rx ? 4.6 : 2; if (steps ? j % steps === 0 : j % 4 === 0) k += .8; if (steps && j % steps === steps - 1) k -= 1; if ((Math.round(i) + (j >> 2) * 5) % 9 === 0) k -= .7; p.set(x + i, y - h + j, R[clamp(Math.round(k), 0, 6)]); } } if (steps) { p.rect(x - 4, y - h - 6, 9, 6, R[3]); p.rect(x - 1, y - h - 4, 3, 4, lampP('#ffcf6a')); p.rect(x - 6, y - h - 8, 13, 2, R[5]); } };
const tower = (p, x, y, h, w, c, lit, seed) => { const R = RP(c), r = Rng(seed); shade(p, x, y - h, w, h + 40, R, 4); for (let j = 4; j < h; j += 5) for (let i = 2; i < w - 2; i += 4) if (r.chance(.45)) p.rect(x + i, y - h + j, 2, 2, r.chance(.7) ? lampP(lit) : R[1]); for (let j = 0; j < 3; j++) p.rect(x - 1, y - h + 6 + j * Math.floor(h / 3), w + 2, 1, R[1]); return r; };
const gearP = (p, x, y, r0, c) => { const R = RP(c); for (let j = -r0 - 4; j <= r0 + 4; j++) for (let i = -r0 - 4; i <= r0 + 4; i++) { const d = hyp(i, j), a = Math.atan2(j, i), tooth = Math.sin(a * Math.round(r0 / 2.2)) > 0 ? 3 : 0; if (d > r0 + tooth || d < r0 * .22 || (d > r0 * .42 && d < r0 * .74 && Math.abs(Math.sin(a * 3)) > .3)) continue; p.set(x + i, y + j, R[d > r0 - 1 ? 5 : i + j < 0 ? 4 : 2]); } };
const wireP = (p, x0, y0, x1, y1, sag, c) => { for (let i = 0; i <= Math.abs(x1 - x0); i++) { const t = i / Math.abs(x1 - x0); p.set(x0 + i, lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag, c); } };
const floaty = (p, x, y, w, c, g, r) => { const R = RP(c), G = RP(g); for (let i = -w; i <= w; i++) { const u = i / w, d = Math.pow(1 - u * u, .6) * w * .75 + noise1(i / 3, x) * 3 * (1 - Math.abs(u)); for (let j = 0; j < d; j++) p.set(x + i, y + j, j < 3 ? G[j < 1 ? 6 : 4] : R[clamp(Math.round((u < -.1 ? 4.4 : u > .4 ? 2 : 3.4) - j / d * 1.2 + noise2(i / 4, j / 7, x) * 1.6), 0, 6)]); } };
const crystalP = (p, x, y, h, w, a, c, em) => { const R = RP(c); for (let t = 0; t < h; t++) { const f = t / h, ww = (f > .8 ? (1 - f) / .2 : .55 + f * .55) * w; for (let i = -ww; i <= ww; i++) { const e = i < -ww * .25 ? 5 : i > ww * .3 ? 2 : 4, v = R[clamp(e + (f > .75 ? 1 : 0), 0, 6)]; p.set(x + Math.sin(a) * t + i, y - Math.cos(a) * t, em && i < -ww * .55 ? alphaP(R[6], LIT) : v); } } };
const lighthouse = (p, x, y, h) => { const W = RP('#f3eee2'), F = RP('#e0463a'); for (let j = 0; j < h; j++) { const w = 3 + j / h * 3; for (let i = -w; i <= w; i++) p.set(x + i, y - h + j, ((j / 9 | 0) % 2 ? F : W)[i < -w * .3 ? 5 : i > w * .4 ? 2 : 4]); } p.rect(x - 4, y - h - 6, 9, 6, lampP('#fff0b0')); p.rect(x - 5, y - h - 8, 11, 2, F[3]); p.rect(x - 5, y - h, 11, 1, F[2]); };
const ribs = (p, x, y, n, c) => { const R = RP(c); for (let q = 0; q < n; q++) { const h = 30 * Math.sin((q + 1) / (n + 1) * Math.PI) + 8; for (let a = 0; a < 1.7; a += .03) { const X = x + q * 9 + Math.sin(a) * h * .3, Y = y - Math.sin(a) * h; p.rect(X, Y, 2, 2, R[a < .8 ? 5 : 3]); } } };

/* ---------- the biomes ---------- */
const LAY = (f, h, g, fog, paint) => ({ f, h, g, fog, paint });
const SCENES = {
  dawn: [
    LAY(.045, 230, 205, .62, function* (p, s) { yield* peaks(p, s, { n: 8, lo: 60, hi: 165, w: .82, c: '#7d8fb8', sn: '#f4f8ff', sl: .4, g: 205 }); }),
    LAY(.1, 190, 160, .4, function* (p, s) { const H = yield* hills(p, s + 1, { g: 160, amp: 58, n: 5, c: '#7fae86', c2: '#93b87e' }); colossus(p, 330, at(H, 330) + 5, 1.05, '#a9a9b0'); arches(p, 640, at(H, 700) + 8, 8, '#b5aca2', 30, 17); yield* grove(p, H, s + 2, { t: 'round', cs: ['#5f9a62', '#6fa85a', '#548c66'], k: .2, sp: 9, gap: 9, cut: -.1 }); }),
    LAY(.19, 190, 160, .2, function* (p, s) { const H = yield* hills(p, s + 4, { g: 160, amp: 50, n: 6, c: '#86bd58', c2: '#a9c65e' }); const r = Rng(s); for (let q = 0; q < 5; q++) { const x = q * 205 + r.int(0, 90), G = RP('#e6c25a'); for (let i = 0; i < 52; i++) for (let j = 4; j < 17; j++) if ((i + j * 2) % 5) p.set(x + i, at(H, x + i) + j, G[(i + j * 2) % 5 > 2 ? 5 : 3]); } for (const x of [120, 560, 890]) windmill(p, x, at(H, x) + 2, 1); for (const x of [150, 172, 520, 598, 760, 784, 930]) cottage(p, x, at(H, x + 6) + 2, r.int(11, 15), '#efe0c0', r.pick(['#c0643a', '#a8503c', '#7a5aa0']), '#ffd27a'); yield; yield* grove(p, H, s + 5, { t: 'round', cs: ['#5fae4a', '#73b84e', '#4f9e52'], k: .3, sp: 24, tr: 4, gap: 8, cut: -.2 }); }),
    LAY(.33, 210, 172, .06, function* (p, s) { const H = yield* hills(p, s + 7, { g: 172, amp: 40, n: 4, c: '#5f9f45', c2: '#6fae4a' }); yield* grove(p, H, s + 8, { t: 'round', cs: ['#4f9a40', '#5cab48', '#478c46'], k: .62, vk: [.5, .62, .74], sp: 74, tr: 16, bark: '#6a4a32', gap: 7, cut: -.4 }); yield* grove(p, H, s + 9, { t: 'round', cs: ['#4f9440', '#6ab04c'], k: .2, sp: 20 }); }),
  ],
  ember: [
    LAY(.045, 230, 205, .6, function* (p, s) { yield* peaks(p, s, { n: 7, lo: 50, hi: 140, w: 1, c: '#a58a96', sn: '#fff0e2', sl: .22, g: 205 }); }),
    LAY(.1, 190, 160, .38, function* (p, s) { const H = yield* hills(p, s + 1, { g: 160, amp: 66, n: 5, c: '#c98f5c' }); yield* grove(p, H, s + 2, { t: 'round', cs: ['#d9803a', '#c4562f', '#e0a83e', '#a8553a'], k: .2, sp: 6 }); }),
    LAY(.19, 200, 165, .2, function* (p, s) { const H = yield* hills(p, s + 4, { g: 165, amp: 46, n: 5, c: '#b8743c', c2: '#c98c42' }); for (const x of [220, 700]) { const y = at(H, x) + 3; shade(p, x, y - 40, 8, 40, RP('#6a4632')); cottage(p, x - 5, y - 38, 18, '#8a5a3c', '#5a3340', '#ffb85a', 1.4); } yield* grove(p, H, s + 5, { t: 'round', cs: ['#ee7f30', '#d8502c', '#f0b03e', '#c43f3a'], k: .38, sp: 21, tr: 9, bark: '#cfc6ba' }); }),
    LAY(.33, 230, 180, .05, function* (p, s) { const H = yield* hills(p, s + 7, { g: 180, amp: 30, n: 4, c: '#a8622f' }); yield* grove(p, H, s + 8, { t: 'round', cs: ['#ee7f30', '#e2632c', '#f2a63a'], k: .72, vk: [.6, .72, .85], sp: 62, tr: 40, bark: '#d9d0c3', tw: 6 }); }),
  ],
  petal: [
    LAY(.045, 240, 205, .6, function* (p, s) { const r = Rng(s); for (let i = 0; i < 13; i++) { karst(p, i * 79 + r.int(-16, 16), 205, r.int(60, 165), r.int(13, 26), '#97a8c4', '#9fb8b4'); yield; } }),
    LAY(.1, 220, 180, .4, function* (p, s) { const r = Rng(s + 1); for (let i = 0; i < 8; i++) { const x = i * 128 + r.int(-22, 22), h = r.int(50, 120); karst(p, x, 180, h, r.int(17, 30), '#a3adb4', '#93bb8c'); if (i % 3 === 1) pagodaP(p, x, 180 - h + 2, r.int(3, 5)); if (i % 3 === 2) { const F = RP('#dff3ff'); for (let j = 0; j < h; j++) for (let q = 0; q < 3; q++) p.set(x + 6 + q, 180 - h + 6 + j, F[(j + q * 2) % 5 ? 5 : 6]); } yield; } yield* hills(p, s + 2, { g: 192, amp: 20, n: 6, c: '#a8bf98' }); }),
    LAY(.19, 200, 165, .2, function* (p, s) { const H = yield* hills(p, s + 4, { g: 165, amp: 44, n: 5, c: '#a9c983', c2: '#d8c0b0' }); for (const x of [160, 520, 860]) { const y = at(H, x) + 2, F = RP('#d0384a'); shade(p, x, y - 26, 3, 26, F); shade(p, x + 24, y - 26, 3, 26, F); p.rect(x - 5, y - 29, 37, 3, F[5]); p.rect(x - 2, y - 22, 31, 2, F[3]); } yield* grove(p, H, s + 5, { t: 'cherry', cs: ['#ff9fc2', '#ffc2d6', '#f07fa8'], k: .4, sp: 26, tr: 8, bark: '#74464e' }); }),
    LAY(.33, 230, 180, .04, function* (p, s) { const H = yield* hills(p, s + 7, { g: 180, amp: 30, n: 4, c: '#b7a3a0', c2: '#f0a8c0' }); yield* grove(p, H, s + 8, { t: 'cherry', cs: ['#ff9fc2', '#ffb6d0', '#f58ab4'], k: .75, vk: [.62, .75, .9], sp: 78, tr: 24, bark: '#74464e', tw: 7 }); for (const x of [90, 420, 700, 960]) { const y = at(H, x); shade(p, x, y - 14, 3, 14, RP('#8d93a0')); p.rect(x - 2, y - 19, 7, 5, lampP('#ffd9a0')); p.rect(x - 4, y - 21, 11, 2, RP('#8d93a0')[3]); } }),
  ],
  tangle: [
    LAY(.045, 230, 205, .66, function* (p, s) { const H = yield* hills(p, s, { g: 205, amp: 120, n: 4, c: '#6a9484' }); yield* grove(p, H, s + 1, { t: 'round', cs: ['#5f8f7c', '#6f9f84'], k: .16, sp: 5 }); }),
    LAY(.1, 220, 180, .44, function* (p, s) { const H = yield* hills(p, s + 1, { g: 180, amp: 56, n: 5, c: '#4f8a66' }); pyramid(p, 270, at(H, 270) + 16, 78, '#8f9a7c', 9); pyramid(p, 780, at(H, 780) + 12, 56, '#8a967a', 8); yield; yield* grove(p, H, s + 2, { t: 'jungle', cs: ['#3f8a5a', '#4f9a5a', '#357f5c'], k: .3, vk: [.24, .3, .4], sp: 13, tr: 8, bark: '#4a4a34' }); }),
    LAY(.19, 230, 190, .24, function* (p, s) { const H = yield* hills(p, s + 4, { g: 190, amp: 40, n: 5, c: '#2f7a48' }); yield* grove(p, H, s + 5, { t: 'jungle', cs: ['#2f9a50', '#3da858', '#27874a'], k: .52, vk: [.42, .52, .66], sp: 26, tr: 26, bark: '#4a3c28', tw: 6 }); }),
    LAY(.34, 290, 230, .05, function* (p, s) { const H = yield* hills(p, s + 7, { g: 230, amp: 30, n: 4, c: '#1f6a3a' }); yield* grove(p, H, s + 8, { t: 'jungle', cs: ['#2a9048', '#35a052', '#227a40'], k: .95, vk: [.8, .95, 1.1], sp: 96, tr: 62, bark: '#4a3826', tw: 8 }); yield* grove(p, H, s + 9, { t: 'palm', cs: ['#3f9a4a', '#4fb050'], k: .5, sp: 60, v: 0 }); }),
  ],
  sand: [
    LAY(.045, 220, 195, .56, function* (p, s) { const r = Rng(s); for (let i = 0; i < 9; i++) { mesa(p, i * 114 + r.int(-24, 24), 195, r.int(34, 110), r.int(14, 40), r.pick(['#c98a68', '#d0986c', '#b97a62'])); yield; } }),
    LAY(.1, 200, 170, .34, function* (p, s) { pyramid(p, 300, 178, 104, '#dcae74'); pyramid(p, 380, 178, 64, '#d6a46a'); pyramid(p, 830, 178, 82, '#dcae74'); yield; const H = yield* hills(p, s + 1, { g: 172, amp: 30, n: 5, c: '#e2b67a', dune: 1 }); for (const x of [150, 560, 610]) { const y = at(H, x) + 4, R = RP('#cf9f6c'); for (let j = 0; j < 46; j++) { const w = 1.5 + j * .07; for (let i = -w; i <= w; i++) p.set(x + i, y - 46 + j, R[i < 0 ? 5 : 2]); } } }),
    LAY(.19, 190, 160, .16, function* (p, s) { const H = yield* hills(p, s + 4, { g: 162, amp: 44, n: 5, c: '#e9c184', dune: 1 }); ribs(p, 210, at(H, 240) + 6, 8, '#f3e8d0'); arches(p, 620, at(H, 660) + 8, 6, '#d6ab74', 34, 18); colossus(p, 900, at(H, 900) + 26, .9, '#cfa070', 0); yield* grove(p, H, s + 5, { t: 'palm', cs: ['#8fae4c', '#7ca04a'], k: .3, sp: 70, gap: 6, cut: .1, v: 0 }); }),
    LAY(.33, 190, 160, .03, function* (p, s) { const H = yield* hills(p, s + 7, { g: 162, amp: 46, n: 4, c: '#dcaa66', dune: 1 }); yield* grove(p, H, s + 8, { t: 'palm', cs: ['#7cae44', '#8abc4a'], k: .62, vk: [.5, .62, .78], sp: 150, v: 0 }); const r = Rng(s), C = RP('#5f9a58'); for (let q = 0; q < 7; q++) { const x = r.int(0, 1023), y = at(H, x) + 3, h = r.int(14, 26); shade(p, x, y - h, 5, h, C); shade(p, x - 6, y - h * .7, 3, h * .3, C); p.rect(x - 6, y - h * .42, 6, 3, C[3]); shade(p, x + 8, y - h * .85, 3, h * .35, C); p.rect(x + 5, y - h * .52, 6, 3, C[2]); } }),
  ],
  frost: [
    LAY(.045, 260, 220, .54, function* (p, s) { yield* peaks(p, s, { n: 7, lo: 90, hi: 215, w: .62, c: '#7f97c0', sn: '#f6fbff', sl: .62, g: 220 }); }),
    LAY(.1, 210, 175, .36, function* (p, s) { yield* peaks(p, s + 1, { n: 10, lo: 40, hi: 105, w: .85, c: '#8fa9cc', sn: '#ffffff', sl: .75, g: 175 }); const H = yield* hills(p, s + 2, { g: 182, amp: 22, n: 6, c: '#cfe0f0' }); yield* grove(p, H, s + 3, { t: 'pine', cs: ['#5f8f96', '#6f9ea2'], k: .2, sp: 7, v: 1 }); }),
    LAY(.19, 200, 165, .18, function* (p, s) { const H = yield* hills(p, s + 4, { g: 165, amp: 48, n: 5, c: '#e2edf8' }); for (const x of [200, 224, 640, 668, 900]) cottage(p, x, at(H, x + 6) + 3, 13, '#8a6a58', '#f0f6ff', '#ffb85a', 1.5); yield* grove(p, H, s + 5, { t: 'pine', cs: ['#3f8a80', '#4a8f8c', '#377a78'], k: .4, vk: [.32, .4, .48], sp: 20, v: 1 }); }),
    LAY(.33, 230, 185, .03, function* (p, s) { const H = yield* hills(p, s + 7, { g: 185, amp: 34, n: 4, c: '#edf5fd' }); yield* grove(p, H, s + 8, { t: 'pine', cs: ['#37807a', '#3f8a80', '#2f7070'], k: .8, vk: [.62, .8, 1], sp: 52, v: 1 }); }),
  ],
  rust: [
    LAY(.045, 230, 200, .6, function* (p, s) { const r = Rng(s); for (let i = 0; i < 7; i++) { mesa(p, i * 146 + r.int(-24, 24), 200, r.int(30, 84), r.int(20, 48), '#a88a78'); yield; } for (let i = 0; i < 9; i++) { const x = i * 113 + r.int(0, 50), h = r.int(70, 140), R = RP('#8f7a74'); for (let j = 0; j < h; j++) { const w = 4 + j / h * 4 + (j < 4 ? 1 : 0); for (let q = -w; q <= w; q++) p.set(x + q, 200 - h + j, R[q < -w * .3 ? 5 : q > w * .4 ? 2 : 4]); } p.set(x, 199 - h, lampP('#ff6a4a')); p.set(x + 1, 199 - h, lampP('#ff6a4a')); } }),
    LAY(.1, 230, 185, .42, function* (p, s) { const H = yield* hills(p, s + 1, { g: 188, amp: 24, n: 5, c: '#96745c', strata: 1 }); gearP(p, 260, at(H, 260) - 4, 58, '#a37a5c'); gearP(p, 700, at(H, 700) + 8, 38, '#8f6e5c'); yield; const r = Rng(s); for (const x of [90, 390, 430, 560, 850, 880, 930]) { tower(p, x, at(H, x) + 6, r.int(54, 122), r.int(13, 24), r.pick(['#7f6a64', '#8a6a58', '#6f6468']), '#ffc46a', x + s); yield; } for (const x of [470, 960]) { const y = at(H, x), R = RP('#9a7a50'); shade(p, x, y - 96, 4, 110, R); p.rect(x - 34, y - 98, 76, 3, R[4]); p.line(x + 2, y - 114, x - 34, y - 98, R[3]); p.line(x + 2, y - 114, x + 40, y - 98, R[3]); p.line(x - 28, y - 95, x - 28, y - 60, R[2]); p.rect(x - 31, y - 60, 7, 5, R[4]); } }),
    LAY(.19, 210, 170, .2, function* (p, s) { const H = yield* hills(p, s + 4, { g: 172, amp: 40, n: 6, c: '#a87a4c', c2: '#8f6a4a', strata: 1, step: 14 }); const R = RP('#5f5450'), P = [60, 230, 400, 570, 740, 910]; for (const x of P) { const y = at(H, x) + 4; shade(p, x - 1, y - 64, 3, 64, R); p.rect(x - 11, y - 60, 23, 2, R[4]); p.rect(x - 8, y - 50, 17, 2, R[4]); } for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length] + (i === P.length - 1 ? BGW : 0); for (const [o, h] of [[-10, 59], [10, 59], [7, 49]]) wireP(p, a + o, at(H, a) + 4 - h, b + o, at(H, b) + 4 - h, 12, R[1]); } yield; for (const x of [120, 320, 336, 660, 820]) cottage(p, x, at(H, x + 5) + 3, 14, '#8a6f5c', '#b0683f', '#ffc46a', .5); yield* grove(p, H, s + 5, { t: 'rust', cs: ['#cf8036', '#b8702f'], k: .36, sp: 60, tr: 8, bark: '#754634' }); }),
    LAY(.33, 210, 170, .03, function* (p, s) { const H = yield* hills(p, s + 7, { g: 172, amp: 40, n: 4, c: '#9a6a3e', c2: '#b8843f', strata: 1, step: 16 }); const R = RP('#7a5a4c'), O = RP('#c0703c'); for (const [x, w] of [[140, 120], [610, 150]]) { const y = at(H, x) - 16; for (let i = 0; i < w; i++) for (let j = 0; j < 9; j++) p.set(x + i, y + j, (i % 30 < 4 ? O : R)[j < 2 ? 5 : j > 6 ? 1 : 4]); for (const q of [6, w - 14]) shade(p, x + q, y + 9, 6, 50, R); } yield* grove(p, H, s + 8, { t: 'rust', cs: ['#cf8036', '#bd7432'], k: .7, vk: [.58, .7, .84], sp: 100, tr: 22, bark: '#754634', lit: 1 }); }),
  ],
  prism: [
    LAY(.045, 250, 215, .52, function* (p, s) { const r = Rng(s); for (let i = 0; i < 26; i++) { crystalP(p, i * 40 + r.int(-12, 12), 220, r.int(60, 200), r.int(10, 24), r.f(-.35, .35), r.pick(['#a894dc', '#93a8e4', '#c49be0', '#8fc4dc'])); if (i % 3 === 0) yield; } }),
    LAY(.1, 220, 180, .34, function* (p, s) { const H = yield* hills(p, s + 1, { g: 182, amp: 46, n: 5, c: '#9d8ccc', c2: '#86b8c8' }); const r = Rng(s + 1); for (let i = 0; i < 16; i++) { const x = i * 64 + r.int(-16, 16); crystalP(p, x, at(H, x) + 5, r.int(26, 84), r.int(5, 11), r.f(-.5, .5), r.pick(['#d59bff', '#86e0ff', '#ff9bf0', '#9bffe6']), 1); if (i % 4 === 0) yield; } for (let i = 0; i < 6; i++) { const x = i * 170 + r.int(0, 80); floaty(p, x, r.int(30, 90), r.int(8, 18), '#a596d4', '#9fe8dc', r); } }),
    LAY(.19, 210, 172, .16, function* (p, s) { const H = yield* hills(p, s + 4, { g: 174, amp: 44, n: 5, c: '#7fcfc4', c2: '#a596d4' }); yield* grove(p, H, s + 5, { t: 'crystal', cs: ['#df9bff', '#8fd8ff', '#ff9bd8', '#a8ffdf'], k: .46, vk: [.36, .46, .6], sp: 40, lit: 1 }); }),
    LAY(.33, 210, 172, .02, function* (p, s) { const H = yield* hills(p, s + 7, { g: 174, amp: 36, n: 4, c: '#6fbfb8', c2: '#8f80c0' }); yield* grove(p, H, s + 8, { t: 'crystal', cs: ['#df9bff', '#9bb8ff', '#ffa0e0'], k: .8, vk: [.66, .8, 1], sp: 96, lit: 1 }); }),
  ],
  char: [
    LAY(.045, 260, 215, .5, function* (p, s) { yield* peaks(p, s, { n: 9, lo: 40, hi: 90, w: 1, c: '#6e5762', g: 215 }); for (const [cx, hh] of [[330, 170], [850, 120]]) { const R = RP('#64505a'), F = [lampP('#ffd24a'), lampP('#ff7a2a'), lampP('#e0421c')]; for (let j = 0; j < hh + 45; j++) { const half = 13 + Math.pow(j / hh, 1.25) * hh * .95 + noise1(j / 5, cx) * 3; for (let i = -half; i <= half; i++) p.set(cx + i, 215 - hh + j, R[clamp(Math.round((i < -half * .1 ? 4.2 : 2.2) + noise2(i / 7 + j * .08, j / 12, cx) * 1.7), 0, 6)]); } for (const o of [-6, 1, 7]) { let x = cx + o; for (let j = 0; j < hh * (.5 + h01(o, 1, s) * .5); j++) { x += (noise1(j / 6, o + cx) + o * .035) * .9; p.set(x, 215 - hh + j, F[j < hh * .2 ? 0 : 1]); p.set(x + 1, 215 - hh + j, F[j % 3 ? 1 : 2]); } } p.rect(cx - 11, 214 - hh, 23, 2, F[0]); yield; } }),
    LAY(.1, 220, 180, .34, function* (p, s) { yield* peaks(p, s + 1, { n: 17, lo: 30, hi: 88, w: .5, c: '#574452', g: 182 }); const F = lampP('#ff7a2a'), r = Rng(s); for (let q = 0; q < 26; q++) { let x = r.int(0, 1023), y = r.int(130, 200); for (let t = 0; t < 26; t++) { if (p.get(x, y)) p.set(x, y, F); x += r.int(-1, 1); y++; } } }),
    LAY(.19, 210, 172, .16, function* (p, s) { const H = yield* hills(p, s + 4, { g: 174, amp: 44, n: 7, c: '#4e3f4a', c2: '#5c4248' }); const r = Rng(s + 2); for (let q = 0; q < 34; q++) { const x = r.int(0, 1023), h = r.int(10, 34), R = RP('#463844'); for (let j = 0; j < h; j++) { const w = j * .17; for (let i = -w; i <= w; i++) p.set(x + i, at(H, x) + 3 - h + j, R[i < 0 ? 5 : 2]); } } yield* grove(p, H, s + 5, { t: 'dead', cs: ['#ff6a2e'], k: .5, vk: [.4, .5, .62], sp: 56, lit: 1 }); }),
    LAY(.33, 210, 172, .02, function* (p, s) { const H = yield* hills(p, s + 7, { g: 176, amp: 40, n: 5, c: '#3b3039', c2: '#4a343a' }); const F = [lampP('#ffb03a'), lampP('#ff6a2e')]; for (let x = 0; x < BGW; x++) { const v = pn(x, 14, s + 9); if (v > .35) for (let j = 2; j < 5; j++) p.set(x, at(H, x) + j, F[j & 1]); } yield* grove(p, H, s + 8, { t: 'dead', cs: ['#ff6a2e'], k: .9, vk: [.76, .9, 1.1], sp: 110, lit: 1 }); }),
  ],
  beach: [
    LAY(.03, 260, 180, .4, function* (p, s) { const R = RP('#3f8fd0'); for (let y = 180; y < p.h; y++) { for (let x = 0; x < p.w; x++) { const d = y - 180, n = pv(x, y, 20 + d * .5, 1.5 + d * .05, s); p.set(x, y, R[clamp(Math.round(5 - d * .035 + (n > .45 ? 1.4 : n < -.5 ? -.8 : 0)), 1, 6)]); } if (y % 12 === 0) yield; } const r = Rng(s); for (const [x, w] of [[150, 60], [480, 34], [760, 86], [960, 22]]) { const I = RP('#7d9ab0'); for (let i = -w; i <= w; i++) { const h = Math.pow(1 - (i / w) ** 2, .8) * w * .5 + noise1(i / 5, x) * 4; for (let j = 0; j < h; j++) p.set(x + i, 180 - j, I[clamp(Math.round((i < 0 ? 4.4 : 2.8) + noise2(i / 5, j / 5, x) * 1.4), 0, 6)]); } } }),
    LAY(.08, 250, 182, .26, function* (p, s) { const r = Rng(s + 1); for (const [x, h, w] of [[210, 62, 16], [262, 34, 10], [600, 80, 20], [880, 46, 13], [905, 28, 8]]) { karst(p, x, 190, h, w, '#a8968c', '#7fae7a'); yield; } for (let x = 0; x < BGW; x++) for (let y = 188; y < p.h; y++) if (p.get(x, y) || true) { const R = RP('#3a9ad6'), n = pv(x, y, 26, 2.2, s + 4), e = 188 + Math.sin(x / BGW * TAU * 26) * 1.2; if (y < e) continue; p.set(x, y, R[clamp(Math.round(4.6 - (y - 188) * .03 + (y < e + 1 ? 2 : n > .4 ? 1.3 : 0)), 1, 6)]); if (y === p.h - 1 && x % 96 === 0) yield; } lighthouse(p, 610, 112, 34); }),
    LAY(.17, 200, 118, .12, function* (p, s) { const H = yield* hills(p, s + 4, { g: 170, amp: 26, n: 5, c: '#f0ddb4', dune: 1 }); for (const x of [330, 356, 800]) { const y = at(H, x) + 3; for (const q of [1, 11]) shade(p, x + q, y - 10, 2, 12, RP('#8a6a48')); cottage(p, x, y - 9, 14, '#d9b27c', '#c9a050', '#ffd9a0', 1); } yield* grove(p, H, s + 5, { t: 'palm', cs: ['#6fbf5a', '#5fae5a'], k: .42, vk: [.34, .42, .52], sp: 44, v: 0 }); }),
    LAY(.33, 210, 108, .02, function* (p, s) { const H = yield* hills(p, s + 7, { g: 176, amp: 26, n: 4, c: '#f3e2bd', dune: 1 }); yield* grove(p, H, s + 8, { t: 'palm', cs: ['#5fb850', '#73c456'], k: .8, vk: [.66, .8, .96], sp: 120, v: 0 }); }),
  ],
  sky: [
    LAY(.02, 300, 200, .3, function* (p, s) { yield* cloudbank(p, s, 200, 46, '#a7b6de', 26); }),
    LAY(.06, 330, 190, .22, function* (p, s) { const r = Rng(s + 1); for (let i = 0; i < 6; i++) { const x = i * 170 + r.int(-30, 50), y = r.int(60, 170), w = r.int(26, 62); floaty(p, x, y, w, '#a9b8d4', '#9fe0b4', r); if (w > 30) { const W = RP('#f3eee2'); for (let q = -2; q <= 2; q++) shade(p, x + q * 7 - 1, y - 16, 3, 16, W); p.rect(x - 17, y - 18, 35, 2, W[5]); for (let j = 0; j < 7; j++) p.rect(x - 16 + j * 2, y - 19 - j, 33 - j * 4, 1, RP('#ffcf4a')[4]); const F = RP('#dff6ff'); for (let j = 3; j < 70; j++) for (let q = 0; q < 3; q++) if (j < 50 || (j + q) % 2) p.set(x + w * .7 + q, y + j, F[(j + q) % 4 ? 5 : 6]); } yield; } }),
    LAY(.12, 320, 230, .1, function* (p, s) { yield* cloudbank(p, s + 4, 235, 60, '#b1c0e6', 20); }),
    LAY(.24, 320, 270, 0, function* (p, s) { yield* cloudbank(p, s + 7, 285, 50, '#bccaee', 15); const r = Rng(s + 3); for (let i = 0; i < 5; i++) { floaty(p, i * 205 + r.int(0, 80), r.int(40, 190), r.int(6, 14), '#b8c4dc', '#8fd8a4', r); } }),
  ],
};
function* cloudbank(p, s, g, amp, c, n) {
  const r = Rng(s), R = RP(c), B = []; for (let i = 0; i < n * 3; i++) B.push([r.f(0, p.w), g + r.f(-amp, amp * .4), r.f(12, 40)]); B.sort((a, b) => a[1] - b[1]);
  for (let x = 0; x < p.w; x++) for (let y = g + Math.round(pn(x, 9, s, p.w) * 8); y < p.h; y++) p.set(x, y, R[clamp(Math.round(4.6 - (y - g) * .02 + pv(x, y, 30, 8, s) * .8), 2, 6)]); yield;
  for (const [x, y, q] of B) { for (let j = -q; j <= q * .6; j++) for (let i = -q; i <= q; i++) { const d = hyp(i, j * 1.25) + (h01((x + i) >> 1, (y + j) >> 1, s) - .5) * 3; if (d < q) p.set(x + i, y + j, R[clamp(Math.round(4.6 - j / q * 1.9 - i / q * .9), 2, 6)]); } yield; }
}

/* ---------- underground scenery: tiles both ways ---------- */
const CVW = 512;
const CAVES = {};
function caveSet(c1, c2, extra, amb = [1, 1, 1]) {
  return { amb, layers: [
    { f: .12, fog: .5, paint: function* (p, s) { const R = RP(c1), v = voro2(64, s, CVW), v2 = voro2(16, s + 3, CVW); for (let y = 0; y < CVW; y++) { for (let x = 0; x < CVW; x++) { const a = v(x, y), b = v2(x, y); p.d[y * CVW + x] = R[clamp(Math.round(2.6 + a[1] * 1.4 - a[2] * .03 - a[3] * .04 + (b[1] - .5) * 1.1 + (b[0] < 1.4 ? -1 : 0) + (a[0] < 3 ? -1.4 : 0)), 0, 6)]; } if (y % 10 === 0) yield; } if (extra && extra[0]) yield* extra[0](p, s); } },
    { f: .26, fog: .22, paint: function* (p, s) { const R = RP(c2); yield* caveArch(p, s + 5, R, 78, .5); if (extra && extra[1]) yield* extra[1](p, s + 5); } },
    { f: .46, fog: 0, paint: function* (p, s) { const R = RP(mixHex(c2, '#0a0a14', .45)); yield* caveArch(p, s + 9, R, 110, .34); if (extra && extra[2]) yield* extra[2](p, s + 9); } },
  ] };
}
function voro2(cell, s, W) { const n = W / cell, P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + .5 + (h01(i, j, s) - .5) * .85) * cell, (j + .5 + (h01(i, j, s + 9) - .5) * .85) * cell, h01(i, j, s + 5)]); return (x, y) => { let d1 = 1e9, d2 = 1e9, b = 0, bx = 0, by = 0; const ci = Math.floor(x / cell), cj = Math.floor(y / cell); for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const mi = mod(i, n), mj = mod(j, n), q = P[mj * n + mi], qx = q[0] + (i - mi) * cell, qy = q[1] + (j - mj) * cell, d = hyp(x - qx, y - qy); if (d < d1) { d2 = d1; d1 = d; b = q[2]; bx = x - qx; by = y - qy; } else if (d < d2) d2 = d; } return [d2 - d1, b, bx, by]; }; }
function* caveArch(p, s, R, cell, open) {
  const v = voro2(CVW / Math.round(CVW / cell), s, CVW), fine = voro2(16, s + 2, CVW);
  for (let y = 0; y < CVW; y++) { for (let x = 0; x < CVW; x++) { const w = Math.sin(x / CVW * TAU * 3 + s) * 10 + Math.sin(y / CVW * TAU * 5) * 5, a = v(mod(x + Math.sin(y / CVW * TAU * 4) * 12, CVW), mod(y * 1 + w, CVW)), e = a[0] - cell * open * (.35 + a[1] * .5); if (e > 0) continue; const f = fine(x, y); p.d[y * CVW + x] = R[clamp(Math.round(3.2 + (e > -2 ? (a[3] > 0 ? 1.6 : -.6) : 0) - clamp(-e * .05, 0, 1.4) + (f[1] - .5) * 1.5 - (f[0] < 1.3 ? 1 : 0)), 0, 6)]; } if (y % 10 === 0) yield; }
}
const speck = (c, n) => function* (p, s) { const r = Rng(s + 77), C = RP(c); for (let i = 0; i < n; i++) { const x = r.int(0, 511), y = r.int(0, 511); p.set(x, y, alphaP(C[6], LIT)); if (r.chance(.4)) { p.set(x + 1, y, alphaP(C[5], LIT)); p.set(x, y + 1, alphaP(C[4], LIT)); } } yield; };
const growOn = (t, cs, k, n) => function* (p, s) { const r = Rng(s + 31); for (let i = 0; i < n; i++) { let x = r.int(0, 511), y = r.int(0, 511), q = 0; while (q++ < 400 && !(p.get(x, y) && !p.get(x, y - 1) && !p.get(x, y - 8))) { y = (y + 1) % 512; if (q % 90 === 0) x = r.int(0, 511); } if (q >= 400) continue; const c = crown(t, r.pick(cs), r.int(0, 1), k * r.f(.8, 1.2) > .5 ? k : k), st = t === 'mushroom' ? r.int(14, 30) : 0, S = RP('#8fa4d8'); for (let j = 0; j < st; j++) p.rect(x - 1, y - j, 3, 1, S[2 + (j % 3 === 0 ? 1 : 0)]); const g = new Uint32Array(c.g.getContext('2d').getImageData(0, 0, c.w, c.h).data.buffer); for (let j = 0; j < c.h; j++) for (let e = 0; e < c.w; e++) { const m = g[j * c.w + e], b = c.p.d[j * c.w + e]; if (m) p.set(x - c.w / 2 + e, y - st - c.h + 4 + j, alphaP(b ? mixP(b, m, .12) : m, LIT)); else if (b) p.set(x - c.w / 2 + e, y - st - c.h + 4 + j, dim(b, .55)); } yield; } };
const falls = c => function* (p, s) { const r = Rng(s + 5), C = RP(c); for (let i = 0; i < 5; i++) { const x = r.int(0, 511), w = r.int(3, 7); for (let y = 0; y < 512; y++) for (let q = 0; q < w; q++) if (!p.get(x + q, y) || h01(q, y >> 3, i) > .4) p.set(x + q, y, alphaP(C[(y + q * 3) % 7 < 2 ? 6 : q === 0 || q === w - 1 ? 3 : 5], LIT)); } yield; };
const veins = c => function* (p, s) { const r = Rng(s + 15), C = RP(c); for (let i = 0; i < 26; i++) { let x = r.int(0, 511), y = r.int(0, 511), a = r.f(0, TAU); for (let t = 0; t < 60; t++) { if (p.get(x, y)) p.set(x, y, alphaP(C[t % 5 ? 4 : 6], LIT)); a += r.f(-.5, .5); x += Math.cos(a); y += Math.sin(a); } } yield; };
Object.assign(CAVES, {
  under: caveSet('#4b5264', '#5a6172', [null, null, null], [.8, .85, 1]), frost: caveSet('#4f7ba4', '#6f9fc4', [speck('#cfefff', 90), null, null], [.7, .9, 1.1]), sand: caveSet('#8a6244', '#a87a50', [speck('#ffd86a', 40), null, null], [1, .85, .7]),
  glimmer: caveSet('#2b3f66', '#36507a', [speck('#5fffe8', 150), growOn('mushroom', ['#46d9cf', '#8f7dff', '#4fb0ff'], .5, 9), growOn('mushroom', ['#3fc9c0', '#7a6af0'], .9, 4)], [.7, .95, 1.1]),
  crystal: caveSet('#5a4a86', '#6f5ca4', [speck('#ffb0ff', 130), growOn('crystal', ['#df9bff', '#8fd8ff', '#ff9bd8'], .5, 12), growOn('crystal', ['#b07fe8', '#7fb0ff'], .8, 5)], [.95, .85, 1.1]),
  magma: caveSet('#4a2c30', '#5a343a', [falls('#ff7a2a'), veins('#ff7a2a'), null], [1.1, .75, .6]), hollow: caveSet('#2a1c44', '#3a2760', [veins('#a55cff'), veins('#c06aff'), null], [.85, .7, 1.2]),
});

/* ---------- painting queue ---------- */
const Scenery = {
  /* seed 0 is the picture of the main menu and of generation 1 worlds; every other world has its own mountains */
  sets: new Map(), queue: [], uploads: [], seed: 0,
  get(kind, key) {
    const nm = kind + ':' + key, sd = this.seed, id = nm + ':' + sd; let s = this.sets.get(id); if (s) { s.used = performance.now(); return s; }
    const def = kind === 'cave' ? (CAVES[key] || CAVES.under) : null, L = def ? def.layers : (SCENES[key] || SCENES.dawn);
    s = { id, kind, key, sd: (sd ? ihash(strHash(nm), 3, sd) : strHash(nm)) & 0xffff, ready: false, used: performance.now(), amb: def ? def.amb : [1, 1, 1], layers: L.map((l, i) => ({ o: sd ? Math.floor(h01(i, 23, sd) * (def ? CVW : BGW)) : 0, f: l.f, g: l.g || 0, h: l.h || CVW, fog: l.fog, w: def ? CVW : BGW, tex: null, pix: null })) };
    this.sets.set(id, s); this.queue.push(this.paint(s, L)); return s;
  },
  *paint(s, L) { const sd = s.sd; for (let i = 0; i < L.length; i++) { const l = s.layers[i], p = new Strip(l.w, l.h, s.kind === 'cave' ? 1 : 0); yield* L[i].paint(p, sd + i * 101); l.pix = p; this.uploads.push(l); yield; } s.ready = true; if (this.sets.size > 9) { let old = null; for (const q of this.sets.values()) if (q !== s && q.ready && (!old || q.used < old.used)) old = q; if (old) { this.sets.delete(old.id); old.layers.forEach(l => l.free && l.free()); } } },
  work(ms) { const t = performance.now(); while (this.queue.length && performance.now() - t < ms) if (this.queue[0].next().done) this.queue.shift(); },
  finish() { while (this.queue.length) if (this.queue[0].next().done) this.queue.shift(); },
};

/* ---------- time, sky and weather ---------- */
const SKYK = [
  /* hour, top, middle, horizon, light on the land, sun glow */
  [0, '#070a20', '#0e1536', '#202a5c', [.27, .32, .56], '#8fa8ff'], [4.4, '#0a0f2c', '#1d2454', '#4a3a78', [.3, .32, .54], '#8fa8ff'], [5.5, '#1f2c66', '#7a4f92', '#ff8f68', [.62, .5, .56], '#ff9a5a'], [6.4, '#3a6db8', '#c49ab8', '#ffc48a', [.95, .8, .7], '#ffb060'],
  [8, '#2f82d6', '#7cc0ee', '#ffe9c4', [1.02, .97, .9], '#ffe0a0'], [12, '#1f74d0', '#58b0f2', '#c6ecff', [1.06, 1.05, 1.02], '#fff2c8'], [15.6, '#2a74c6', '#7ab8e8', '#ffeec4', [1.05, 1, .92], '#ffe6a8'], [17.4, '#3a5aa6', '#d08a96', '#ffb870', [.98, .8, .66], '#ff9a4a'],
  [18.6, '#2a2f72', '#94487e', '#ff7a58', [.68, .5, .54], '#ff7a4a'], [19.6, '#12183f', '#34295f', '#8a4a78', [.38, .36, .54], '#c88fff'], [21, '#080b24', '#101739', '#232c60', [.28, .32, .56], '#8fa8ff'], [24, '#070a20', '#0e1536', '#202a5c', [.27, .32, .56], '#8fa8ff'],
];
/* what each biome does to the sky: tint colour, strength, haze, and its weather */
const CLIMATE = {
  dawn: { tint: '#ffffff', k: 0, haze: 0, w: 'rain' }, ember: { tint: '#ffb080', k: .16, haze: .06, w: 'rain', leaf: '#ff9a4a' }, petal: { tint: '#ffc0dc', k: .16, haze: .06, w: 'rain', leaf: '#ffb0cc' }, tangle: { tint: '#8fe0b0', k: .22, haze: .16, w: 'rain', wet: .18 }, beach: { tint: '#a0e8ff', k: .1, haze: 0, w: 'rain' },
  sand: { tint: '#ffd090', k: .22, haze: .06, w: 'sand' }, frost: { tint: '#dcecff', k: .3, haze: .1, w: 'snow', wet: .25 }, rust: { tint: '#ffbe84', k: .3, haze: .14, w: 'rain' }, prism: { tint: '#dcb0ff', k: .26, haze: .04, w: 'glint' }, char: { tint: '#ff6a4a', k: .46, haze: .18, w: 'ash', wet: .3 },
  sky: { tint: '#c0dcff', k: .1, haze: 0, w: 'wind' }, under: { tint: '#ffffff', k: 0, haze: 0, w: '' }, hollow: { tint: '#a060ff', k: .5, haze: .2, w: '' },
};
const Env = {
  h: 8, top: [0, 0, 0], mid: [0, 0, 0], hor: [0, 0, 0], light: [1, 1, 1], glow: [1, .9, .7], sun: { x: 0, y: 0, up: 1, k: 1 }, moon: { x: 0, y: 0, k: 0 }, night: 0, wind: .3, storm: 0, rain: 0, snow: 0, sand: 0, ash: 0, glint: 0, fog: 0, cloud: .3, flash: 0, aurora: 0, stars: 0, hollowNight: 0, meteor: 0, eclipse: 0, dawnColor: null,
  bio: 'dawn', tint: [1, 1, 1], tk: 0, haze: 0, cave: 'under', depth: 0, event: '', t: 0, ground: 0, warp: null,
  key(h) { let i = 0; while (i < SKYK.length - 2 && h >= SKYK[i + 1][0]) i++; const a = SKYK[i], b = SKYK[i + 1], t = smooth((h - a[0]) / (b[0] - a[0])), m = (x, y) => { const p = hex2rgb(x), q = hex2rgb(y); return [0, 1, 2].map(j => lerp(p[j], q[j], t) / 255); }; return { top: m(a[1], b[1]), mid: m(a[2], b[2]), hor: m(a[3], b[3]), light: [0, 1, 2].map(j => lerp(a[4][j], b[4][j], t)), glow: m(a[5], b[5]) }; },
  /* storminess at a moment: the same on every machine because it only reads seed and clock */
  stormAt(w, bio) { const hrs = (w.day * 24 + w.time), c = CLIMATE[bio] || CLIMATE.dawn; return clamp(unlerp(.12, .5, fbm1(hrs / 11, w.s + 500, 2) + (c.wet || 0)), 0, 1); },
  eventOf(w) { const n = w.time < 7 ? w.day - 1 : w.day, r = h01(n, 41, w.s); if (n < 2) return ''; return n % 6 === 0 ? 'hollow' : r < .22 ? 'meteor' : r < .42 ? 'aurora' : ''; },
  update(dt, w, px, py, zone) {
    this.t += dt; const h = this.h = w.time, K = this.key(h), bio = BIOME[zone] && (SCENES[zone]) ? zone : w.col(Math.floor(px / T)).bk; this.bio = zone === 'sky' ? 'sky' : bio;
    const C = CLIMATE[this.bio] || CLIMATE.dawn, tc = hex2rgb(C.tint).map(v => v / 255), f = 1 - Math.exp(-dt * .9);
    for (let j = 0; j < 3; j++) this.tint[j] = lerp(this.tint[j], tc[j], f); this.tk = lerp(this.tk, C.k, f); this.haze = lerp(this.haze, C.haze, f);
    const st = w.menu ? .0 : this.stormAt(w, this.bio); this.storm = damp(this.storm, w.forceStorm !== undefined ? w.forceStorm : st, .6, dt); const S = this.storm, kind = C.w;
    this.rain = damp(this.rain, kind === 'rain' ? S : 0, .8, dt); this.snow = damp(this.snow, kind === 'snow' ? .22 + S * .78 : 0, .8, dt); this.sand = damp(this.sand, kind === 'sand' ? S : 0, .8, dt); this.ash = damp(this.ash, kind === 'ash' ? .3 + S * .7 : 0, .8, dt); this.glint = damp(this.glint, kind === 'glint' ? .25 + S * .75 : 0, .8, dt);
    this.wind = (.35 + S * 1.5 + (kind === 'wind' ? .7 : 0)) * (fbm1((w.day * 24 + h) / 4, w.s + 520, 2) > 0 ? 1 : -1) * (1 + .5 * Math.sin(this.t * .7) + .25 * Math.sin(this.t * 1.9)) * .8;
    this.cloud = clamp(.36 + fbm1((w.day * 24 + h) / 7, w.s + 530, 2) * .5 + S * .8, .05, 1.2); const morning = Math.exp(-Math.pow((h - 6.4) / 1.3, 2)); this.fog = damp(this.fog, clamp(morning * .35 * (h01(w.day, 7, w.s) > .5 ? 1 : .3) + S * .22 + this.haze + (this.sand * .4) + (this.snow > .6 ? this.snow * .3 : 0), 0, .9), 1, dt);
    const u = (h - 5.5) / 13, up = u > 0 && u < 1 ? Math.sin(u * Math.PI) : -.2; this.sun.u = u; this.sun.up = up; this.sun.k = smooth(up * 5 + .5) * (1 - S * .72); this.night = 1 - smooth((up + .1) * 4);
    const mu = h > 12 ? (h - 18.6) / 11 : (h + 24 - 18.6) / 11; this.moon.u = mu; this.moon.k = smooth(Math.sin(clamp(mu, 0, 1) * Math.PI) * 4) * (1 - S * .8); this.stars = this.night * (1 - S * .85);
    const ev = this.eventOf(w); this.event = this.night > .3 ? ev : ''; this.hollowNight = damp(this.hollowNight, this.event === 'hollow' && !w.won ? 1 : 0, .7, dt); this.aurora = damp(this.aurora, this.night > .4 && (ev === 'aurora' || this.bio === 'frost' || this.bio === 'prism') ? (ev === 'aurora' ? 1 : .5) : 0, .5, dt); this.meteor = this.event === 'meteor' ? 1 : 0;
    /* colours */
    const grey = (c, k) => { const l = c[0] * .3 + c[1] * .55 + c[2] * .15; return c.map(v => lerp(v, l * .62, k)); }; const E = this.eclipse, H = this.hollowNight, dc = this.dawnColor;
    const mix3 = (c, d, k) => c.map((v, j) => lerp(v, d[j], k)), T3 = (c, k) => c.map((v, j) => lerp(v, v * .35 + this.tint[j] * (c[0] * .3 + c[1] * .55 + c[2] * .15) * .9, k));
    let top = grey(T3(K.top, this.tk * .7), S * .7), mid = grey(T3(K.mid, this.tk), S * .62), hor = grey(T3(K.hor, this.tk * 1.1), S * .5), li = grey(T3(K.light, this.tk * .55), S * .35).map(v => v * (1 - S * .2));
    if (H > .01) { top = mix3(top, [.07, .02, .15], H * .8); mid = mix3(mid, [.2, .06, .34], H * .75); hor = mix3(hor, [.46, .14, .56], H * .7); li = mix3(li, [.4, .24, .6], H * .6); }
    if (E > .01) { top = mix3(top, [.015, .01, .05], E * .93); mid = mix3(mid, [.09, .03, .15], E * .9); hor = mix3(hor, [.5, .2, .2], E * .8); li = mix3(li, [.34, .22, .4], E * .8); }
    if (dc) { const c = hex2rgb(dc).map(v => v / 255), kk = this.night > .5 ? .1 : .24; hor = mix3(hor, c, kk); mid = mix3(mid, c, kk * .35); li = li.map((v, j) => v * lerp(1, .75 + c[j] * .42, .4)); }
    this.flash = Math.max(0, this.flash - dt * 3.2); if (this.flash > 0) { const q = this.flash * .7; li = li.map(v => v + q); mid = mid.map(v => v + q * .4); hor = hor.map(v => v + q * .4); }
    this.top = top; this.mid = mid; this.hor = hor; this.light = li; this.glow = dc ? mix3(K.glow, hex2rgb(dc).map(v => v / 255), .72) : K.glow;
    /* a strike is a pure function of time, so everyone sees the same bolt */
    this.bolt = 0; if (S > .62 && kind === 'rain') { const q = Math.floor(this.t * 1.6); if (q !== this._q) { this._q = q; if (chance(.05 + S * .06)) this.bolt = 1; } }
  },
  temp(w, px, py, zone) { const b = BIOME[zone] || BIOME.dawn; let t = b.temp; if (zone === 'sand') t = this.night > .5 ? -.7 : 1; if (zone === 'frost' && this.storm > .5) t = -1.4; const d = py / T - w.surf(px / T); if (d > 16 && zone !== 'magma' && zone !== 'hollow') t *= .35; if (w.gen > 1 && w.cellAt(Math.floor(px / T)) === 0) t *= .5; /* home is always mild */ return t; },
};
