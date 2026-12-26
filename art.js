'use strict';
/* Procedural pixel art: block textures (48x48, seamless), item icons (20x20),
   held weapons, furniture, plants and trees. Nothing is loaded; everything is drawn here once and cached. */

const TX = 48;                                   // a texture spans 4x4 tiles so patterns do not visibly repeat
const _rp = new Map();
function RP(h) { let r = _rp.get(h); if (!r) { r = ramp(h).map(P32); _rp.set(h, r); } return r; }

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), o = (t - 1) / 2;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (t <= 1) this.set(Math.round(x), Math.round(y), c); else for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) this.set(Math.round(x - o + a), Math.round(y - o + b), c); }
  }
  disc(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + .4) this.set(x, y, c); }
  /* a lit ball: R is a packed ramp */
  ball(cx, cy, r, R, lo = 1, hi = 6) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = (x - cx) / r, dy = (y - cy) / r, d = dx * dx + dy * dy; if (d <= 1.06) this.set(x, y, R[clamp(Math.round(lerp(lo, hi, .62 - dx * .3 - dy * .42 - d * .16)), 0, 6)]); } }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = f(x, y); if (c) this.d[y * this.w + x] = c; } }
  outline(k = .34) {
    const s = this.d.slice(), w = this.w, h = this.h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (s[y * w + x]) continue;
      const n = (x > 0 && s[y * w + x - 1]) || (x < w - 1 && s[y * w + x + 1]) || (y > 0 && s[(y - 1) * w + x]) || (y < h - 1 && s[(y + 1) * w + x]);
      if (n && (n >>> 24) > 120) this.d[y * w + x] = dim(n, k);
    }
    return this;
  }
  blit(p, ox, oy) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.d[y * p.w + x]; if (c) this.set(ox + x, oy + y, c); } return this; }
  canvas() { const c = mkCanvas(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return c; }
}
const dim = (c, k) => ((c & 0xff000000) | (((c >> 16 & 255) * k) << 16) | (((c >> 8 & 255) * k) << 8) | ((c & 255) * k)) >>> 0;
const mixP = (a, b, t) => (((a >>> 24) * (1 - t) + (b >>> 24) * t) << 24 | ((a >> 16 & 255) * (1 - t) + (b >> 16 & 255) * t) << 16 | ((a >> 8 & 255) * (1 - t) + (b >> 8 & 255) * t) << 8 | ((a & 255) * (1 - t) + (b & 255) * t)) >>> 0;
const alphaP = (c, a) => ((c & 0xffffff) | (a << 24)) >>> 0;
const WHITE = pack(255, 255, 255), INK = pack(20, 14, 26);

/* ---------- seamless noise for textures ---------- */
function wnoise(x, y, cell, s) {
  const n = TX / cell, gx = x / cell, gy = y / cell, i = Math.floor(gx), j = Math.floor(gy), fx = smooth(gx - i), fy = smooth(gy - j);
  const v = (a, b) => h01(mod(a, n), mod(b, n), s);
  return lerp(lerp(v(i, j), v(i + 1, j), fx), lerp(v(i, j + 1), v(i + 1, j + 1), fx), fy) * 2 - 1;
}
function voro(cell, s, jit = .8) {                 // returns per-pixel [edgeDistance, cellHash, dirX, dirY]
  const n = TX / cell, P = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + .5 + (h01(i, j, s) - .5) * jit) * cell, (j + .5 + (h01(i, j, s + 9) - .5) * jit) * cell, h01(i, j, s + 5)]);
  return (x, y) => {
    let d1 = 1e9, d2 = 1e9, b = null, bx = 0, by = 0; const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const q = P[mod(j, n) * n + mod(i, n)], qx = q[0] + (i - mod(i, n)) * cell, qy = q[1] + (j - mod(j, n)) * cell, d = hyp(x - qx, (y - qy) * 1.15);
      if (d < d1) { d2 = d1; d1 = d; b = q; bx = x - qx; by = y - qy; } else if (d < d2) d2 = d;
    }
    return [d2 - d1, b[2], bx, by];
  };
}

/* ---------- block patterns: f(x, y) -> ramp index 0..6 ---------- */
const GLYPHS = [
  ['.....##.....', '..#..##..#..', '...#....#...', '.....##.....', '.#..####..#.', '##.##..##.##', '##.##..##.##', '.#..####..#.', '.....##.....', '...#....#...', '..#..##..#..', '.....##.....'],
  ['............', '.##########.', '.#........#.', '.#.######.#.', '.#.#....#.#.', '.#.#.##.#.#.', '.#.#.#..#.#.', '.#.#.####.#.', '.#.#......#.', '.#.########.', '.#..........', '............'],
  ['............', '.....##.....', '....####....', '...##..##...', '..##.##.##..', '.##.####.##.', '.##.####.##.', '..##.##.##..', '...##..##...', '....####....', '.....##.....', '............'],
  ['............', '..#......#..', '..##....##..', '...##..##...', '....####....', '.....##.....', '.....##.....', '....####....', '...##..##...', '..##....##..', '..#......#..', '............'],
];
const PAT = {
  soil(s) { const c = voro(12, s + 3, 1); return (x, y) => { const n = wnoise(x, y, 6, s) * .7 + wnoise(x, y, 3, s + 1) * .5, h = h01(x, y, s + 2), e = c(x, y); if (e[0] > 5.2 && e[1] > .55) return e[3] < -1 ? 5 : e[3] > 1.4 ? 1 : 4; return n > .38 ? 4 : n < -.34 ? 2 : h > .965 ? 5 : h < .04 ? 1 : 3; }; },
  mud(s) { return (x, y) => { const n = wnoise(x, y, 12, s) * .8 + wnoise(x, y, 4, s + 1) * .5; return n > .5 ? 5 : n > .16 ? 4 : n < -.42 ? 1 : n < -.1 ? 2 : 3; }; },
  gravel(s) { const c = voro(6, s, .9); return (x, y) => { const e = c(x, y); if (e[0] < .8) return 1; return clamp(Math.round(3 + (e[1] - .5) * 2.4 - e[2] * .28 - e[3] * .42), 1, 6); }; },
  stone(s) { const c = voro(12, s, .95), c2 = voro(6, s + 7, .9); return (x, y) => { const e = c(x, y), q = c2(x, y); if (e[0] < 1) return 1; if (q[0] < .55 && q[1] > .55) return 2; const v = 3.1 + (e[1] - .5) * 1.3 - e[3] * .15 - e[2] * .07 + wnoise(x, y, 4, s + 4) * .45; return clamp(Math.round(v), 2, 5); }; },
  strata(s) { return (x, y) => { const yy = y + wnoise(x, y, 12, s) * 3.2, b = Math.floor(mod(yy, TX) / 5.34), f = mod(yy, 5.34); if (f < .9) return h01(b, 0, s) > .4 ? 2 : 1; return clamp(Math.round(3.4 + (h01(b, 3, s) - .5) * 1.5 + wnoise(x, y, 3, s + 5) * .5 + (f < 2 ? .7 : 0)), 2, 5); }; },
  marble(s) { return (x, y) => { const v = Math.abs(wnoise(x + wnoise(x, y, 12, s + 2) * 9, y, 12, s)), v2 = Math.abs(wnoise(x, y + wnoise(x, y, 6, s + 3) * 6, 8, s + 1)); return v < .06 ? 2 : v2 < .045 ? 3 : v < .13 ? 3 : wnoise(x, y, 16, s + 6) > .15 ? 5 : 4; }; },
  ice(s) { return (x, y) => { const d = mod(x + y * .8 + wnoise(x, y, 12, s) * 7, 24), n = wnoise(x, y, 8, s + 2); if (d < 1.2) return 6; if (d > 9 && d < 10) return 5; return n > .3 ? 5 : n < -.45 ? 3 : 4; }; },
  glassrock(s) { const c = voro(12, s, 1); return (x, y) => { const e = c(x, y); if (e[0] < .9) return e[2] + e[3] < 0 ? 5 : 1; return clamp(Math.round(2 + e[1] * 1.6 - (e[2] + e[3]) * .14), 0, 5); }; },
  sand(s) { return (x, y) => { const w = Math.sin((y + Math.sin(x / TX * TAU * 2) * 2.2) / TX * TAU * 6), h = h01(x, y, s); return h > .95 ? 6 : h < .05 ? 2 : w > .72 ? 5 : w < -.8 ? 3 : 4; }; },
  snow(s) { return (x, y) => { const n = wnoise(x, y, 8, s), h = h01(x, y, s + 1); return h > .97 ? 6 : n > .1 ? 5 : n < -.5 ? 3 : 4; }; },
  cloud(s) { const c = voro(12, s, .7); return (x, y) => { const e = c(x, y); return clamp(Math.round(5.2 - e[3] * .22 - Math.max(0, 2 - e[0]) * .5), 3, 6); }; },
  crystal(s) { const c = voro(12, s, 1); return (x, y) => { const e = c(x, y); if (e[0] < .8) return 6; const a = e[1] * TAU; return clamp(Math.round(3.4 + Math.cos(a) * 1.4 - (e[2] * Math.cos(a) + e[3] * Math.sin(a)) * .24), 1, 6); }; },
  brick(s) { return (x, y) => { const r = Math.floor(y / 6), ox = mod(x + (r & 1) * 6, TX), b = Math.floor(ox / 12), fx = ox % 12, fy = y % 6; if (fy === 5 || fx === 11) return 1; const k = h01(b, r, s); let v = 3 + (k > .6 ? 1 : 0) - (k < .15 ? 1 : 0); if (fy === 0) v++; if (fy === 4) v--; if (fx === 0) v += .6; if (h01(x, y, s + 1) > .93) v--; return clamp(Math.round(v), 1, 6); }; },
  tile(s) { return (x, y) => { const fx = x % 12, fy = y % 12, k = h01(x / 12 | 0, y / 12 | 0, s); if (fx === 11 || fy === 11) return 1; if (fx === 0 || fy === 0) return 5; if (fx === 10 || fy === 10) return 2; if ((fx === 5 || fx === 4) && (fy === 5 || fy === 4)) return 5; return fx + fy < 7 ? 4 : k > .5 ? 4 : 3; }; },
  polish(s) { return (x, y) => { const r = Math.floor(y / 12), ox = mod(x + (r & 1) * 12, TX), fx = ox % 24, fy = y % 12; if (fx === 23 || fy === 11) return 1; if (fy === 0) return 6; if (fx === 0) return 5; if (fy === 10 || fx === 22) return 3; const d = mod(ox - y * 1.5 + 200, 24); return d < 3 ? 5 : d > 9 && d < 10.5 ? 5 : 4; }; },
  pillar(s) { const F = [1, 3, 5, 6, 4, 2, 2, 4, 6, 5, 3, 1]; return (x, y) => { const b = y % 48; if (b === 0 || b === 47) return 2; return clamp(F[x % 12] - (h01(x, y >> 2, s) > .9 ? 1 : 0), 0, 6); }; },
  carved(s) { return (x, y) => { const gx = x / 12 | 0, gy = y / 12 | 0, g = GLYPHS[Math.floor(h01(gx & 1, gy & 1, s) * 4)], fx = x % 12, fy = y % 12; const on = g[fy][fx] === '#', up = fy > 0 && g[fy - 1][fx] === '#'; if (on) return 1; if (up) return 6; return fx === 0 || fy === 0 ? 5 : fx === 11 || fy === 11 ? 2 : 4; }; },
  mosaic(s) { return (x, y) => { if (x % 4 === 3 || y % 4 === 3) return 1; const k = h01(x >> 2, y >> 2, s); const v = k < .2 ? 2 : k < .5 ? 3 : k < .8 ? 4 : 6; return x % 4 === 0 && y % 4 === 0 ? Math.min(6, v + 1) : v; }; },
  cracked(s) { const b = PAT.brick(s), c = voro(16, s + 11, 1); return (x, y) => { const e = c(x, y); if (e[0] < .75) return 0; return b(x, y) - (e[0] < 1.8 && e[3] > 0 ? 1 : 0); }; },
  rivet(s) { return (x, y) => { const fx = x % 24, fy = y % 24; if (fx === 23 || fy === 23) return 0; if (fx === 0 || fy === 0) return 5; for (const a of [3, 19]) for (const b of [3, 19]) { if (fx === a && fy === b) return 6; if (Math.abs(fx - a) + Math.abs(fy - b) === 1) return fx > a || fy > b ? 1 : 5; } return h01(x >> 3, y, s) > .72 ? 4 : 3; }; },
  plank(s) { return (x, y) => { const r = Math.floor(y / 6), ox = mod(x + (h01(r, 1, s) * 4 | 0) * 12, TX), b = Math.floor(ox / 24), fx = ox % 24, fy = y % 6; if (fy === 5) return 1; if (fx === 23) return 1; if ((fx === 1 || fx === 21) && fy === 2) return 1; const g = h01(Math.floor((ox + r * 7) / 5), r * 5 + fy, s + 2), k = h01(b, r, s + 3); let v = 3.4 + (k - .5) * 1.4; if (fy === 0) v += 1; if (g > .74) v -= 1; return clamp(Math.round(v), 2, 5); }; },
  beam(s) { return (x, y) => { const r = Math.floor(x / 6), fx = x % 6; if (fx === 5) return 1; const g = h01(r * 5 + fx, Math.floor((y + r * 9) / 6), s), k = h01(r, 0, s + 3); let v = 3.3 + (k - .5) * 1.3 + (fx === 0 ? 1 : 0) - (g > .7 ? 1 : 0); return clamp(Math.round(v), 2, 5); }; },
  parquet(s) { return (x, y) => { const gx = x / 12 | 0, gy = y / 12 | 0, v = (gx + gy) & 1, a = v ? x % 12 : y % 12, b = v ? y % 12 : x % 12; if (a % 4 === 3) return 1; if (b === 11) return 2; return clamp(Math.round(3.6 + (h01(gx * 3 + (a >> 2), gy, s) - .5) * 1.6 + (a % 4 === 0 ? .8 : 0)), 2, 5); }; },
  shingle(s) { return (x, y) => { const r = Math.floor(y / 6), ox = mod(x + (r & 1) * 4, TX), fx = ox % 8, fy = y % 6, cut = fx === 0 || fx === 7 ? 4 : 5; if (fy === cut) return 1; if (fy > cut) return 2; if (fx === 7) return 2; return clamp(Math.round(4.6 - fy * .42 + (h01(ox >> 3, r, s) - .5) * 1.3), 2, 6); }; },
  log(s) { return (x, y) => { const w = x + Math.sin(y / TX * TAU * 2 + (x >> 3)) * 1.3, f = mod(w, 6), k = h01(Math.floor(mod(w, TX) / 6), y >> 3, s); if (f < 1) return 1; return clamp(Math.round(3.4 + (f < 2.2 ? 1 : 0) - (f > 5 ? 1 : 0) + (k - .5) * 1.4), 1, 5); }; },
  leaf(s) { const c = voro(6, s, 1), d = voro(8, s + 4, 1); return (x, y) => { const e = c(x, y), q = d(x, y); if (q[1] < .16 && q[0] > 1.4) return 0; if (e[0] < .7) return 2; return clamp(Math.round(3.6 - e[3] * .42 - e[2] * .24 + (e[1] - .5)), 1, 6); }; },
  thatch(s) { return (x, y) => { const d = mod(x + Math.floor(y / 6) * 3 + (y % 6) * .5, 4) | 0, r = y % 6; if (r === 5) return 1; return clamp(4 + (d === 0 ? 1 : d === 3 ? -1 : 0) - (r > 3 ? 1 : 0) + (h01(x, y, s) > .9 ? 1 : 0), 1, 6); }; },
  plaster(s) { return (x, y) => { const n = wnoise(x, y, 12, s) + wnoise(x, y, 3, s + 1) * .4; return n > .55 ? 5 : n < -.62 ? 3 : 4; }; },
  weave(s) { return (x, y) => { const a = (x >> 1) + (y >> 1) & 1; return a ? ((x & 1) ? 3 : 5) : ((y & 1) ? 2 : 4); }; },
  lamp(s) { return (x, y) => { const fx = x % 12 - 5.5, fy = y % 12 - 5.5, m = Math.max(Math.abs(fx), Math.abs(fy)); return m > 5 ? 1 : m > 4 ? 3 : hyp(fx, fy) < 3 ? 6 : 5; }; },
  neon(s) { return (x, y) => ((x % 12 === 0 || y % 12 === 0) ? 1 : 0); },
  glass(s) { return () => 4; },
};
function makeTex(def, host) {
  const s = strHash(def.key || 'x') & 0xffff, col = def.col, R = RP(col), px = new Uint32Array(TX * TX); let gl = null;
  const base = host ? makeTex(host).px : null;
  if (def.pat === 'glass') {
    for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const d = mod(x - y, 24); px[y * TX + x] = alphaP(d < 2 || (d > 4 && d < 6) ? R[6] : R[5], d < 2 ? 130 : d > 4 && d < 6 ? 95 : 62); }
    return { px, gl };
  }
  if (base) px.set(base); else { const f = PAT[def.pat] || PAT.stone, F = f(s); for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) px[y * TX + x] = R[clamp(F(x, y), 0, 6)]; }
  if (def.col2 && def.pat === 'log') { /* pale rings where a log has been cut are drawn by the edge pass */ }
  if (def.ore) {
    const O = RP(def.ore), H = RP(def.ore2 || def.ore), r = Rng(s + 77), G = new Uint32Array(TX * TX);
    const put = (x, y, c, g) => { x = mod(x, TX); y = mod(y, TX); px[y * TX + x] = c; if (g && def.glow) G[y * TX + x] = g; };
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) for (let i = 0; i < 3; i++) {
      const cx = tx * 12 + 2 + r.int(0, 7), cy = ty * 12 + 2 + r.int(0, 7);
      if (def.gem) { const L = r.int(2, 4); for (let k = -1; k <= L; k++) { put(cx, cy + k, O[k < 0 ? 6 : 4], O[5]); put(cx + 1, cy + k, k < L ? O[k < 1 ? 5 : 3] : px[0] && R[1], O[4]); put(cx - 1, cy + k + 1, O[2]); } put(cx, cy + L + 1, R[1]); }
      else { const a = r.int(2, 3), b = r.int(1, 2); for (let j = 0; j <= b; j++) for (let q = 0; q < a; q++) { const lit = j === 0 && q === 0; put(cx + q + (j & 1), cy + j, lit ? H[6] : j === 0 ? O[4] : O[3], lit || (def.ore2 && r.chance(.3)) ? H[5] : 0); } for (let q = 0; q < a + 1; q++) put(cx + q, cy + b + 1, R[1]); put(cx + a + 1, cy + 1, R[1]); }
    }
    if (def.glow) gl = G;
  } else if (def.pat === 'lamp') { gl = new Uint32Array(TX * TX); for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const fx = x % 12 - 5.5, fy = y % 12 - 5.5, d = hyp(fx, fy); if (Math.max(Math.abs(fx), Math.abs(fy)) < 4.6) gl[y * TX + x] = d < 3 ? R[6] : R[5]; } }
  else if (def.pat === 'crystal' && def.glow) { gl = new Uint32Array(TX * TX); for (let i = 0; i < gl.length; i++) if (px[i] === R[6] || px[i] === R[5]) gl[i] = alphaP(px[i], 200); }
  return { px, gl };
}
function blockTex(b, hostId) { if (b.ore && hostId) { const m = b._hosts || (b._hosts = {}); return m[hostId] || (m[hostId] = makeTex(b, BLOCKS[hostId])); } return b._tex || (b._tex = makeTex(b)); }
function wallTex(w) { return w._tex || (w._tex = makeTex(w)); }
function grassRamp(b) { return b._gr || (b._gr = RP(b.top)); }

/* ---------- 20x20 item icons ---------- */
const IC = 20;
const uvOf = (x, y, n) => [(x + (n - 1 - y)) / 2, (x - (n - 1 - y)) / 2];       // along / across the diagonal
function handle(p, n, a, b, R) { p.each((x, y) => { const [u, v] = uvOf(x, y, n); if (u >= a && u <= b && Math.abs(v) <= .76) return R[v < 0 ? 5 : v > .3 ? 2 : (Math.floor(u) % 3 ? 4 : 3)]; }); }
/* Blade silhouettes by tier: half-width along the blade 0..1 */
const BLADE = [t => 1.3, t => 1.4 - (Math.floor(t * 9) & 1) * .5, t => 1.5, t => 1.6 - t * .3, t => 1.2 + Math.sin(t * 9) * .55, t => 1.9 - t * .7, t => 1.2 + Math.sin(t * Math.PI) * .9, t => 1.5 + (Math.floor(t * 7) & 1) * .6, t => 1.5 + (t > .6 ? .7 : 0), t => 1.4 + Math.sin(t * 14) * .7, t => 1.8 - Math.abs(t - .5), t => 1.7 - t * .5, t => 1.5 + (Math.floor(t * 8) % 3 === 0 ? 1 : 0), t => 2 - t * .5];
function paintMelee(kind, n, c, c2, tier, inf) {
  const p = new Pix(n, n), R = RP(c), H = RP(c2), G = inf ? RP(inf) : null, last = n - 1.5; const W = BLADE[clamp(tier, 0, 13)];
  const lit = v => v < -.4 ? (G ? G[5] : 6) : 0;
  if (kind === 'sword' || kind === 'great' || kind === 'excalibur') {
    const big = kind === 'great' ? 1.75 : kind === 'excalibur' ? 1.2 : 1, g = Math.round(n * .27);
    handle(p, n, 1, g, H);
    p.each((x, y) => {
      const [u, v] = uvOf(x, y, n); if (u < g || u > last) return 0;
      const t = (u - g) / (last - g), tip = clamp((last - u) / (2.6 * big), 0, 1), curve = tier === 6 || tier === 12 ? Math.sin(t * 2.4) * .9 : 0, w = W(t) * big * tip, vv = v + curve;
      if (Math.abs(vv) > w) return 0;
      if (G && vv < -w + 1) return G[6]; if (Math.abs(vv) < .3 && big >= 1 && t < .82) return R[tier > 7 ? 6 : 3];
      return R[vv < 0 ? (t > .7 ? 6 : 5) : (vv > w - .9 ? 2 : 4)];
    });
    p.each((x, y) => { const [u, v] = uvOf(x, y, n); if (Math.abs(u - g) <= .76 && Math.abs(v) <= 2.6 * big + (kind === 'excalibur' ? 1 : 0)) return H[v < 0 ? 5 : 3]; });
    if (kind === 'excalibur') { p.set(g, n - 1 - g, RP('#3f7dff')[6]); p.set(g + 1, n - 1 - g, RP('#3f7dff')[4]); }
    p.disc(1.4, n - 2.4, tier > 3 ? 1.2 : .6, tier > 3 ? R[5] : H[4]);
  } else if (kind === 'spear') {
    const g = n * .68; handle(p, n, 1, g, H);
    p.each((x, y) => { const [u, v] = uvOf(x, y, n); if (u < g || u > last) return 0; const t = (u - g) / (last - g), w = Math.sin(Math.pow(1 - t, .7) * Math.PI * .8) * 2.7 + .2; if (Math.abs(v) > w) return 0; if (G && Math.abs(v) > w - .9) return G[5]; return R[Math.abs(v) < .3 ? 6 : v < 0 ? 5 : 3]; });
    p.each((x, y) => { const [u, v] = uvOf(x, y, n); if (Math.abs(u - g + .5) < .8 && Math.abs(v) < 1.7) return R[2]; });
  } else if (kind === 'hammer') {
    const h = n * .7; handle(p, n, 1, h + 2, H);
    p.each((x, y) => { const [u, v] = uvOf(x, y, n), a = n * .15, b = n * .29; if (Math.abs(u - h) > a || Math.abs(v) > b) return 0; if (Math.abs(v) > b - 1.2) return G ? G[5] : R[v < 0 ? 6 : 2]; if (Math.abs(v) < .8) return H[3]; return R[u > h + a - 1 ? 6 : u < h - a + 1 ? 2 : v < 0 ? 5 : 4]; });
  } else if (kind === 'scythe') {
    const h = n * .74; handle(p, n, 1, h + 1, H);
    p.each((x, y) => { const [u, v] = uvOf(x, y, n), L = n * .5; if (v < -1.4 || v > L) return 0; const t = Math.max(0, v) / L, mid = h - .4 - t * t * n * .2 - t * n * .16, w = 2.3 * (1 - t) + .5; const d = u - mid; if (Math.abs(d) > w) return 0; return d < -w + 1 ? (G ? G[6] : R[6]) : R[d > .4 ? 3 : 4]; });
  } else if (kind === 'fists') {
    const o = (n - 20) / 2; const B = (x, y, w, h, i) => p.rect(x + o, y + o, w, h, typeof i === 'number' ? R[i] : i);
    B(5, 5, 10, 9, 4); B(5, 5, 10, 1, 6); B(4, 6, 1, 7, 5); B(15, 6, 1, 7, 2); B(5, 13, 10, 1, 2);
    for (let i = 0; i < 4; i++) { B(5 + i * 2.5, 4, 2, 2, 5); B(5 + i * 2.5, 6, 2, 3, 3); B(5 + i * 2.5, 4, 1, 1, G ? G[6] : 6); }
    B(3, 9, 3, 4, 3); B(3, 9, 2, 1, 5); B(6, 14, 8, 3, H[3]); B(6, 14, 8, 1, H[5]); B(7, 16, 6, 1, H[1]); if (tier > 3 || G) B(7, 10, 6, 1, G ? G[6] : R[6]);
  }
  return p;
}
function paintTool(kind, n, c, c2, tier) {
  const p = new Pix(n, n), R = RP(c), H = RP(c2), k = n / 20;
  if (kind === 'pick') { handle(p, n, 1, 14.5 * k, H); p.each((x, y) => { const [u, v] = uvOf(x, y, n), L = 7.8 * k; if (Math.abs(v) > L) return 0; const mid = 15.2 * k - v * v / (L * 1.7), w = 1.75 * k * (1 - Math.abs(v) / L * .72) + .15, d = u - mid; if (Math.abs(d) > w) return 0; return R[d > w - 1 ? 6 : v < 0 ? 4 : 3]; }); }
  else if (kind === 'axe') { handle(p, n, 1, 17 * k, H); p.each((x, y) => { const [u, v] = uvOf(x, y, n), h = 13.6 * k; if (v < -7 * k || v > 1.4) return 0; const t = clamp(-v / (7 * k), 0, 1), w = (1.5 + t * 3.6) * k; if (Math.abs(u - h) > w) return 0; return t > .84 ? R[6] : R[u > h + w - 1.2 ? 5 : u < h - w + 1.2 ? 2 : 4]; }); }
  else if (kind === 'shovel') { handle(p, n, 1, 12 * k, H); p.each((x, y) => { const [u, v] = uvOf(x, y, n), a = (u - 14.4 * k) / (3.9 * k), b = v / (3 * k); if (a * a * (a > 0 ? 1 : .8) + b * b > 1) return 0; return R[Math.abs(v) < .3 ? 3 : v < 0 ? (a > .4 ? 6 : 5) : 4]; }); }
  else { handle(p, n, 1, 10 * k, H); p.each((x, y) => { const cx = 13.4 * k, cy = n - 1 - 13.4 * k, dx = x - cx, dy = y - cy, r = hyp(dx, dy); if (r > 5.2 * k) return 0; if (r > 3.7 * k) return R[dx + dy < 0 ? 6 : 3]; return RP('#4fd0ff')[dy < -1 ? 6 : dy < 1 ? 5 : 3]; }); }
  return p;
}
const GUNP = {
  blaster: { b: [[4, 7, 10, 4], [14, 8, 4, 2]], g: [5, 11, 3, 4], l: [[6, 8, 6, 1], [18, 8, 1, 2]], t: [8, 6, 4, 1] },
  scatter: { b: [[6, 7, 5, 4], [11, 7, 8, 2], [11, 9, 8, 2], [0, 8, 6, 3]], g: [6, 11, 3, 3], l: [[19, 7, 1, 1], [19, 9, 1, 1], [7, 8, 3, 1]], t: [12, 11, 4, 2] },
  stitcher: { b: [[4, 6, 9, 5], [13, 7, 5, 1], [13, 9, 5, 1], [1, 7, 3, 2]], g: [4, 11, 2, 4], l: [[6, 7, 1, 3], [8, 7, 1, 3], [10, 7, 1, 3]], t: [8, 11, 3, 6] },
  longshot: { b: [[4, 7, 7, 4], [11, 8, 9, 1], [0, 8, 4, 3]], g: [6, 11, 2, 4], l: [[11, 9, 8, 1], [5, 5, 1, 1], [10, 5, 1, 1]], t: [5, 4, 6, 2] },
  boomer: { b: [[4, 5, 12, 6], [16, 4, 3, 8], [1, 7, 3, 3]], g: [6, 11, 3, 4], l: [[19, 6, 1, 4], [6, 6, 8, 1]], t: [6, 3, 5, 2] },
  lancer: { b: [[4, 6, 7, 5], [11, 5, 8, 1], [11, 10, 8, 1], [2, 7, 2, 3]], g: [5, 11, 2, 4], l: [[11, 7, 6, 2], [6, 7, 3, 2]], t: [6, 5, 4, 1] },
  arcgun: { b: [[3, 6, 7, 5], [10, 8, 8, 1], [11, 5, 1, 7], [14, 5, 1, 7], [16, 6, 1, 5]], g: [5, 11, 2, 4], l: [[18, 7, 2, 3], [12, 7, 2, 3], [5, 7, 3, 1]], t: [4, 5, 4, 1] },
};
function paintGun(fam, lvl, c, c2, inf) {
  const p = new Pix(IC, 16), B = RP(c2), G = RP(inf || c), d = GUNP[fam], lit = new Pix(IC, 16);
  for (const [x, y, w, h] of d.b) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, B[j === 0 ? 6 : j === h - 1 && h > 1 ? 2 : i === 0 ? 5 : 4]);
  const [gx, gy, gw, gh] = d.g; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) p.set(gx + i - (j >> 1), gy + j, RP('#4a3530')[i === 0 ? 5 : 3]);
  if (lvl > 1 || fam === 'longshot' || fam === 'stitcher' || fam === 'scatter') { const [x, y, w, h] = d.t; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(x + i, y + j, B[j === 0 ? 5 : 3]); }
  if (lvl > 2) for (let i = 0; i < lvl - 1; i++) { p.set(5 + i * 2, 10, B[1]); }
  if (lvl > 3) { p.set(3, 5, B[5]); p.set(4, 5, B[4]); p.rect(12, 6, 2, 1, B[5]); p.rect(2, 11, 2, 1, B[3]); }
  if (lvl > 4) { p.set(2, 4, G[5]); p.set(3, 4, G[6]); p.rect(9, 11, 4, 1, G[4]); }
  for (const [x, y, w, h] of d.l) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { p.set(x + i, y + j, G[i === 0 && j === 0 ? 6 : 5]); lit.set(x + i, y + j, G[5]); }
  return { p, lit };
}
/* 15 helmet silhouettes, one per set: f(p, R, T, cx, cy) on a head of radius 5 */
const HELM = [
  (p, R, T, x, y) => { p.rect(x - 6, y - 2, 2, 9, R[3]); p.rect(x + 5, y - 2, 2, 9, R[2]); p.line(x, y - 8, x + 3, y - 6, R[4], 2); }, (p, R, T, x, y) => { p.line(x - 5, y - 5, x - 7, y - 9, R[4]); p.line(x - 7, y - 9, x - 5, y - 10, T[5]); p.line(x + 5, y - 5, x + 7, y - 9, R[3]); p.set(x + 6, y - 10, T[5]); },
  (p, R, T, x, y) => { for (let i = -4; i <= 4; i += 4) p.line(x + i, y - 5, x + i, y - 8, T[5]); }, (p, R, T, x, y) => { p.rect(x - 6, y - 1, 13, 2, T[4]); p.disc(x, y - 7, 1, T[6]); }, (p, R, T, x, y) => { p.rect(x, y - 9, 2, 5, T[4]); p.rect(x - 3, y - 9, 3, 2, T[5]); },
  (p, R, T, x, y) => { p.line(x - 5, y - 4, x - 8, y - 9, T[6]); p.line(x + 5, y - 4, x + 8, y - 9, T[5]); p.line(x, y - 6, x, y - 10, T[6]); }, (p, R, T, x, y) => { for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6; p.line(x + Math.cos(a) * 6, y - 2 + Math.sin(a) * 6, x + Math.cos(a) * 8.5, y - 2 + Math.sin(a) * 8.5, T[5]); } }, (p, R, T, x, y) => { p.line(x - 4, y - 5, x - 8, y - 9, T[4]); p.line(x - 7, y - 8, x - 9, y - 6, T[4]); p.line(x + 4, y - 5, x + 8, y - 9, T[3]); p.line(x + 7, y - 8, x + 9, y - 6, T[3]); },
  (p, R, T, x, y) => { p.each((i, j) => { const u = i - x, v = y - 5 - j; if (v >= 0 && v < 6 && Math.abs(u) <= 1 + (6 - v) * .5 && (u + v) % 2 === 0) return T[5]; }); }, (p, R, T, x, y) => { p.line(x, y - 5, x - 2, y - 7, T[5]); p.line(x - 2, y - 7, x + 2, y - 8, T[6]); p.line(x + 2, y - 8, x, y - 10, T[6]); }, (p, R, T, x, y) => { p.line(x - 5, y - 3, x - 8, y - 6, R[2], 2); p.line(x - 8, y - 6, x - 7, y - 10, R[4]); p.line(x + 5, y - 3, x + 8, y - 6, R[2], 2); p.line(x + 8, y - 6, x + 7, y - 10, R[4]); },
  (p, R, T, x, y) => { for (const i of [-4, 0, 4]) { p.line(x + i, y - 5, x + i, y - 8 - (i ? 0 : 2), i ? T[4] : T[6]); } }, (p, R, T, x, y) => { p.line(x - 6, y - 2, x - 10, y - 6, T[6]); p.line(x - 6, y, x - 9, y - 2, T[4]); p.line(x + 6, y - 2, x + 9, y - 6, T[6]); p.line(x + 6, y, x + 9, y - 2, T[4]); }, (p, R, T, x, y) => { p.line(x - 3, y - 6, x - 6, y - 10, R[4]); p.line(x + 3, y - 6, x + 6, y - 10, R[4]); p.rect(x - 5, y, 11, 1, T[6]); }, (p, R, T, x, y) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.set(x + Math.cos(a) * 8.5, y - 3 + Math.sin(a) * 8.5, T[i % 2 ? 6 : 4]); } },
];
const IP = {      // item painters: (pix, c, ...) at 20x20
  fiber(p, R) { for (let i = 0; i < 6; i++) p.line(6 + i * 1.6, 17, 3 + i * 2.8, 3 + (i % 3) * 2, R[3 + i % 3]); p.rect(6, 12, 9, 2, RP('#b98149')[3]); },
  shard(p, R) { p.each((x, y) => { const u = x - 9.5, v = y - 10; if (Math.abs(u) + Math.abs(v) * .55 > 5.2) return 0; return R[u + v * .3 < -1.5 ? 6 : u < 1 ? 4 : 2]; }); },
  glob(p, R) { p.ball(10, 11.5, 6, R, 1, 6); p.rect(7, 7, 2, 2, R[6]); p.set(13, 15, R[2]); }, coal(p, R) { const K = RP('#3a3340'); p.ball(9, 11, 6, K); p.line(6, 9, 10, 12, R[5]); p.line(10, 12, 13, 10, R[4]); p.line(9, 12, 9, 15, R[5]); },
  hide(p, R) { p.rect(4, 5, 12, 10, R[4]); p.rect(2, 4, 4, 3, R[4]); p.rect(14, 4, 4, 3, R[3]); p.rect(2, 13, 4, 3, R[3]); p.rect(14, 13, 4, 3, R[2]); p.rect(6, 6, 7, 1, R[5]); p.line(7, 11, 12, 9, R[3]); },
  cloth(p, R) { p.rect(3, 4, 14, 12, R[4]); for (let i = 0; i < 14; i += 4) p.rect(3 + i, 4, 1, 12, R[3]); p.rect(3, 4, 14, 1, R[6]); p.rect(3, 12, 14, 4, R[3]); p.rect(3, 12, 14, 1, R[5]); }, coil(p, R) { for (let i = 0; i < 5; i++) { p.line(4, 5 + i * 2.4, 15, 4 + i * 2.4, R[5]); p.line(4, 6 + i * 2.4, 15, 5 + i * 2.4, R[2]); } p.line(15, 14, 18, 17, R[4]); },
  bone(p, R) { p.line(5, 14, 14, 5, R[5], 2); p.disc(4, 14, 1.6, R[5]); p.disc(5.6, 15.6, 1.6, R[4]); p.disc(14, 4, 1.6, R[6]); p.disc(15.6, 5.6, 1.6, R[5]); }, paper(p, R) { p.rect(4, 3, 12, 14, R[5]); p.rect(4, 3, 12, 1, R[6]); for (let i = 0; i < 5; i++) p.rect(6, 6 + i * 2, 5 + (i * 3) % 4, 1, R[2]); p.rect(14, 15, 2, 2, 0); },
  ore(p, R) { const K = RP('#7d828c'); p.ball(10, 11, 6.6, K); for (const [x, y] of [[7, 8], [11, 7], [13, 11], [8, 13], [11, 14]]) { p.rect(x, y, 2, 2, R[4]); p.set(x, y, R[6]); } }, bar(p, R) { p.each((x, y) => { const t = y - 7; if (t < 0 || t > 6) return 0; const a = 4 - t * .35, b = 15 + t * .35; if (x < a || x > b) return 0; return t < 2 ? R[6 - t] : R[x < 10 ? 4 : 3 - (t > 5 ? 1 : 0)]; }); },
  plate(p, R) { p.rect(3, 4, 14, 12, R[4]); p.rect(3, 4, 14, 1, R[6]); p.rect(3, 15, 14, 1, R[2]); for (const [x, y] of [[5, 6], [14, 6], [5, 13], [14, 13]]) p.set(x, y, R[1]); p.line(7, 12, 12, 7, R[5]); },
  gear(p, R) { p.each((x, y) => { const u = x - 9.5, v = y - 9.5, r = hyp(u, v), a = Math.atan2(v, u); if (r < 2.2) return 0; const R0 = 6 + (Math.cos(a * 8) > 0 ? 1.8 : 0); if (r > R0) return 0; return R[u + v < -3 ? 6 : r < 3.4 ? 2 : u + v > 4 ? 3 : 4]; }); },
  gem(p, R) { p.each((x, y) => { const u = x - 9.5, v = y - 9; if (v < -5 || Math.abs(u) > (v < -1 ? 6.5 + (v + 1) * .7 : 6.5 - (v + 1) * .82)) return 0; return R[v < -1 ? (u < -2 ? 6 : u < 2 ? 5 : 4) : (u < -2 ? 5 : u < 1.5 ? 4 : 2)]; }); },
  dust(p, R) { p.each((x, y) => { const v = y - 8, w = v * .95; if (v < 0 || v > 7 || Math.abs(x - 9.5) > w) return 0; const h = h01(x, y, 3); return R[h > .8 ? 6 : h > .4 ? 4 : 3]; }); p.set(6, 6, R[6]); p.set(13, 5, R[5]); }, feather(p, R) { p.each((x, y) => { const [u, v] = uvOf(x, y, 20), t = (u - 4) / 13; if (t < 0 || t > 1) return 0; const w = Math.sin(t * Math.PI) * 3 + .3; if (Math.abs(v) > w) return 0; return R[Math.abs(v) < .3 ? 2 : v < 0 ? 6 : 4]; }); p.line(2, 17, 5, 14, R[2]); },
  fang(p, R) { p.each((x, y) => { const t = (y - 3) / 14; if (t < 0 || t > 1) return 0; const m = 7 + t * t * 5, w = 3.4 * (1 - t) + .3; if (Math.abs(x - m) > w) return 0; return R[x < m - w * .3 ? 6 : x > m + w * .4 ? 3 : 5]; }); }, scale(p, R) { for (const [x, y] of [[10, 6], [6, 10], [13, 10], [10, 14]]) p.ball(x, y, 3.4, R, 1, 6); }, circuit(p, R) { p.rect(3, 4, 14, 12, RP('#1f5a44')[3]); p.rect(3, 4, 14, 1, RP('#1f5a44')[5]); p.rect(8, 8, 4, 4, RP('#30343f')[3]); p.line(4, 7, 7, 9, R[5]); p.line(12, 10, 15, 13, R[5]); p.line(10, 12, 10, 15, R[4]); p.line(12, 9, 16, 6, R[6]); },
  orb(p, R) { p.ball(9.5, 10, 5.6, R, 2, 6); p.rect(7, 6, 2, 2, WHITE); }, core(p, R) { p.each((x, y) => { const u = x - 9.5, v = y - 9.5, d = Math.abs(u) + Math.abs(v), r = hyp(u, v); if (r < 2.6) return WHITE; if (r < 4) return R[6]; if (d < 7 && r > 4.6) return R[Math.floor(Math.atan2(v, u) * 2.5) & 1 ? 4 : 2]; return r < 4.7 ? R[5] : 0; }); }, seeds(p, R) { for (const [x, y] of [[6, 8], [11, 6], [13, 11], [8, 13], [5, 12]]) { p.rect(x, y, 2, 3, R[4]); p.set(x, y, R[6]); } },
  bottle(p, R) { p.rect(8, 3, 4, 3, RP('#cbb08a')[3]); p.rect(6, 6, 8, 11, R[4]); p.rect(6, 6, 2, 10, R[6]); p.rect(12, 7, 2, 10, R[2]); p.rect(7, 9, 6, 4, RP('#fff6e0')[5]); p.rect(8, 10, 4, 2, R[4]); }, jar(p, R) { p.rect(5, 4, 10, 2, RP('#c98a5a')[4]); p.rect(4, 6, 12, 11, R[4]); p.rect(5, 7, 2, 8, R[6]); p.rect(13, 7, 2, 9, R[2]); p.rect(7, 10, 6, 3, RP('#fff6e0')[5]); },
  potion(p, R, _, l) { const G = RP('#cfe6ee'); p.rect(8, 2, 4, 2, RP('#a9744a')[4]); p.rect(8, 4, 4, 3, G[5]); const r = 4 + l * .8; p.each((x, y) => { const u = x - 9.5, v = y - 12, d = l === 2 ? Math.abs(u) * .8 + Math.abs(v) * .8 : hyp(u, v); if (d > r) return 0; if (d > r - 1.1) return G[u < 0 ? 6 : 4]; return v < -1.2 ? G[5] : R[u < -1 ? 6 : v > 2 ? 3 : 4]; }); },
  fruit(p, R) { p.ball(9.5, 11.5, 5.6, R, 1, 6); p.rect(9, 4, 1, 3, RP('#6b4526')[3]); p.line(10, 5, 14, 4, RP('#5fae4b')[5], 2); p.rect(6, 9, 2, 2, R[6]); }, veg(p, R) { p.each((x, y) => { const t = (y - 7) / 11; if (t < 0 || t > 1) return 0; const w = 4.4 * Math.sqrt(1 - t) + .4; if (Math.abs(x - 9.5) > w) return 0; return R[x < 8 ? 6 : x > 12 ? 2 : (y % 3 === 0 ? 3 : 4)]; }); for (const i of [-3, 0, 3]) p.line(9.5, 7, 9.5 + i, 2, RP('#4fae4b')[4], 2); },
  wheat(p, R) { for (const i of [-3, 0, 3]) { p.line(10, 18, 10 + i, 8, RP('#b98a3a')[4]); for (let k = 0; k < 4; k++) { p.set(9 + i, 3 + k * 2, R[5]); p.set(11 + i, 4 + k * 2, R[4]); p.set(10 + i, 3 + k * 2, R[6]); } } }, meat(p, R) { p.ball(9, 9, 6, R, 1, 6); p.line(13, 13, 17, 17, RP('#f3ead6')[5], 2); p.disc(17, 16, 1.2, RP('#f3ead6')[6]); p.line(6, 8, 9, 6, R[6]); }, jerky(p, R) { for (let i = 0; i < 3; i++) { p.line(5 + i * 4, 4, 4 + i * 4, 16, R[3 + i % 2], 3); p.line(4 + i * 4, 5, 4 + i * 4, 14, R[5]); } },
  fish(p, R) { p.each((x, y) => { const u = (x - 9) / 6.4, v = (y - 10) / 3.8; if (u * u + v * v > 1) return 0; return R[v < -.35 ? 3 : v > .4 ? 6 : 4]; }); p.each((x, y) => { const u = x - 15; if (u < 0 || u > 3 || Math.abs(y - 10) > u + 1.2) return 0; return R[3]; }); p.line(8, 6, 11, 4, R[5]); p.set(5, 9, INK); for (let i = 0; i < 3; i++) p.set(8 + i * 2, 10, R[2]); },
  sushi(p, R) { for (const [x, y] of [[5, 6], [12, 6], [8.5, 13]]) { p.disc(x, y, 3.2, RP('#2f4a3a')[3]); p.disc(x, y, 2.3, RP('#fbf6ea')[5]); p.disc(x, y, 1, R[5]); } }, bowl(p, R) { const B = RP('#b9694a'); p.each((x, y) => { const u = (x - 9.5) / 7.6, v = (y - 9) / 2.6; if (u * u + v * v < 1) return R[v < 0 ? 4 : 5]; const w = (y - 9) / 7.5; if (y > 9 && w < 1 && Math.abs(x - 9.5) < 7.8 * Math.sqrt(1 - w * w)) return B[x < 7 ? 5 : x > 13 ? 2 : 4]; }); p.rect(6, 8, 2, 1, R[6]); p.rect(11, 9, 2, 1, R[2]); p.line(7, 5, 8, 3, RP('#ffffff')[4]); p.line(12, 5, 13, 2, RP('#ffffff')[4]); },
  skewer(p, R) { p.line(3, 17, 17, 3, RP('#d8b07a')[4]); for (const t of [6, 10, 14]) p.ball(t, 20 - t, 2.4, t === 10 ? RP('#ff8c3a') : R); }, pie(p, R) { const B = RP('#e0a050'); p.each((x, y) => { const u = (x - 9.5) / 8, v = (y - 9) / 4; if (u * u + v * v < 1) return ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) ? B[5] : R[4]; if (y > 9 && y < 15 && Math.abs(x - 9.5) < 8 - (y - 9) * .5) return B[y === 14 ? 2 : (x & 1 ? 4 : 3)]; }); }, tart(p, R) { const B = RP('#e0a050'); p.each((x, y) => { const v = y - 7; if (v >= 0 && v < 9 && Math.abs(x - 9.5) < 7.4 - v * .32) return v < 3 ? 0 : B[x & 1 ? 4 : 3]; }); p.ball(9.5, 8, 5, R, 3, 6); p.rect(3, 9, 14, 2, B[5]); },
  candy(p, R) { p.ball(9.5, 9.5, 4.4, R, 2, 6); p.each((x, y) => { const s = Math.abs(x - 9.5); if (s > 4.6 && s < 9 && Math.abs(y - 9.5) < (s - 4) * .8) return R[(x + y) & 1 ? 5 : 3]; }); p.line(7, 7, 12, 12, R[6]); }, glass(p, R) { const G = RP('#dff2f7'); p.each((x, y) => { const v = y - 4; if (v < 0 || v > 13) return 0; const w = 5.4 - v * .14; if (Math.abs(x - 9.5) > w) return 0; if (Math.abs(x - 9.5) > w - 1 || v > 12) return G[4]; return v < 3 ? G[6] : R[x < 8 ? 6 : 4]; }); p.line(12, 6, 15, 1, RP('#ff6a5a')[4]); }, bread(p, R) { p.each((x, y) => { const u = (x - 9.5) / 8, v = (y - 11) / 5; if (u * u + v * v > 1) return 0; return R[v < -.4 ? 5 : v > .5 ? 2 : (Math.abs((x % 5) - 2 + v * 2) < .8 ? 6 : 4)]; }); },
  toast(p, R) { p.rect(4, 5, 12, 11, R[2]); p.rect(5, 6, 10, 9, R[6]); p.rect(4, 4, 5, 2, R[2]); p.rect(11, 4, 5, 2, R[2]); p.rect(8, 8, 4, 4, RP('#ffe25a')[5]); }, cookie(p, R) { p.ball(9.5, 9.5, 6.4, R, 2, 5); for (const [x, y] of [[7, 7], [12, 8], [9, 12], [13, 12], [6, 11]]) p.rect(x, y, 2, 1, RP('#5a3420')[2]); }, noodles(p, R) { IP.bowl(p, R); for (let i = 0; i < 6; i++) p.line(4 + i * 2, 9, 5 + i * 2, 6 + (i & 1), R[5 + (i & 1)]); p.line(12, 8, 17, 1, RP('#c98a5a')[4]); p.line(14, 8, 18, 2, RP('#c98a5a')[3]); }, burger(p, R) { const B = RP('#e0a050'); p.each((x, y) => { const u = x - 9.5; if (y >= 4 && y < 9 && Math.abs(u) < 3.5 + (y - 3) * 1.1) return B[y === 4 ? 6 : 5]; if (y === 9 && Math.abs(u) < 8) return RP('#6fae5a')[x & 1 ? 5 : 3]; if ((y === 10 || y === 11) && Math.abs(u) < 7.5) return R[y === 10 ? 4 : 2]; if (y === 12 && Math.abs(u) < 8) return RP('#ffd23f')[5]; if (y > 12 && y < 16 && Math.abs(u) < 7.5) return B[y === 15 ? 2 : 4]; }); }, pizza(p, R) { p.each((x, y) => { const v = y - 3; if (v < 0 || v > 14) return 0; const w = 7 - v * .5; if (Math.abs(x - 9.5) > w) return 0; return v < 3 ? RP('#d99a50')[v === 0 ? 5 : 3] : R[5]; }); for (const [x, y] of [[7, 7], [11, 8], [9, 12]]) p.disc(x, y, 1.3, RP('#d0402a')[4]); },
  cake(p, R) { p.rect(3, 9, 14, 8, RP('#f7e0b0')[5]); p.rect(3, 12, 14, 1, RP('#ff6a7a')[4]); p.rect(3, 6, 14, 4, R[5]); for (let i = 3; i < 17; i += 3) p.rect(i, 10, 2, 1 + (i & 1), R[5]); p.rect(9, 2, 1, 4, RP('#6cbcff')[4]); p.set(9, 1, RP('#ffd23f')[6]); }, coilheart(p, R) { p.each((x, y) => { const u = (x - 9.5) / 6.4, v = -(y - 8.6) / 6.4, q = u * u + v * v - .62, k = q * q * q - u * u * v * v * v; if (k > 0) return 0; return R[(x + y * 2) % 4 < 2 ? 5 : 3]; }); p.rect(6, 5, 2, 2, WHITE); },
  ring(p, R, T) { p.each((x, y) => { const r = hyp(x - 9.5, y - 12); if (r > 5.6 || r < 3.7) return 0; return T[x + y < 19 ? 6 : 3]; }); p.ball(9.5, 5, 2.8, R, 2, 6); }, charm(p, R, T) { p.line(5, 2, 9, 8, T[4]); p.line(14, 2, 10, 8, T[3]); IP.gemAt(p, R, 9.5, 12, 4); }, bracer(p, R, T) { p.each((x, y) => { const u = (x - 9.5) / 7.5, v = (y - 10) / 5; const d = u * u + v * v; if (d > 1 || (d < .42 && y < 10)) return 0; return T[y < 8 ? 3 : x < 8 ? 6 : 4]; }); IP.gemAt(p, R, 9.5, 12.5, 2.8); }, anklet(p, R, T) { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; p.disc(9.5 + Math.cos(a) * 6.2, 9.5 + Math.sin(a) * 4.6, 1, T[i & 1 ? 5 : 3]); } IP.gemAt(p, R, 9.5, 14, 2.8); }, amulet(p, R, T) { for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); p.set(9.5 + Math.cos(a) * 6, 9 + Math.sin(a) * 6.5, T[5]); } p.disc(9.5, 12.5, 4.6, T[3]); IP.gemAt(p, R, 9.5, 12.5, 3.4); },
  gemAt(p, R, cx, cy, r) { p.each((x, y) => { const u = x - cx, v = y - cy; if (Math.abs(u) + Math.abs(v) > r) return 0; return R[u + v < -1 ? 6 : u < 1 ? 5 : 3]; }); }, boot(p, R) { p.rect(6, 3, 5, 9, R[4]); p.rect(6, 3, 5, 2, R[6]); p.rect(6, 11, 10, 4, R[4]); p.rect(6, 15, 11, 2, R[1]); p.rect(7, 5, 1, 8, R[5]); }, claw(p, R) { for (let i = 0; i < 3; i++) { p.line(5 + i * 4, 15, 8 + i * 4, 3, R[5], 2); p.set(9 + i * 4, 2, R[6]); } p.rect(3, 14, 13, 3, RP('#6b4526')[3]); }, clover(p, R) { for (const [x, y] of [[7, 7], [12, 7], [7, 12], [12, 12]]) p.ball(x, y, 2.8, R, 3, 6); p.line(10, 12, 13, 18, R[2]); },
  shardsun(p, R) { p.each((x, y) => { const u = x - 4, v = 17 - y, r = hyp(u, v), a = Math.atan2(v, u); if (a < .15 || a > 1.42 || r > 14.5 || r < 3) return 0; return r > 12.6 ? R[4] : r > 10.8 ? R[6] : r < 5 ? R[3] : (Math.floor(a * 9) & 1 ? WHITE : R[6]); }); }, disc(p, R) { p.each((x, y) => { const r = hyp(x - 9.5, y - 9.5); if (r > 7.6 || r < 1) return 0; if (r < 3.2) return R[5]; return RP('#2b2632')[Math.floor(r * 2) & 1 ? 2 : 4]; }); p.line(5, 6, 7, 4, WHITE); }, scoopful(p, R) { p.each((x, y) => { const u = (x - 9.5) / 6.5, v = (y - 10) / 6; const w = 1 - Math.max(0, -v) * .5; if (u * u / (w * w) + v * v > 1) return 0; return R[v < -.4 ? 6 : u < -.3 ? 5 : v > .5 ? 2 : 4]; }); p.rect(7, 7, 2, 2, WHITE); },
  critter(p, R, _, sh) { if (sh === 'fly') { p.ball(10, 12, 3, R, 3, 6); p.disc(10, 13, 1, WHITE); p.line(9, 9, 5, 5, RP('#dff2f7')[5], 2); p.line(11, 9, 15, 5, RP('#dff2f7')[4], 2); } else if (sh === 'bfly') { p.ball(6, 7, 3.6, R, 2, 6); p.ball(13, 7, 3.6, R, 2, 6); p.ball(7, 13, 2.6, R, 1, 5); p.ball(12, 13, 2.6, R, 1, 5); p.rect(9, 5, 2, 11, INK); } else if (sh === 'hop') { p.ball(10, 12, 5, R, 1, 6); p.ball(6, 7, 1.8, R, 3, 6); p.ball(13, 7, 1.8, R, 3, 6); p.set(6, 7, INK); p.set(13, 7, INK); p.rect(3, 15, 4, 2, R[2]); p.rect(13, 15, 4, 2, R[2]); } else { p.ball(9, 11, 5, R, 1, 6); p.rect(9, 6, 1, 10, R[1]); p.ball(14.5, 12, 2.4, RP('#3a3340')); for (const x of [5, 9, 13]) p.rect(x, 16, 1, 2, INK); } },
  jet(p, R, F, wings) { if (wings) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.line(9.5 + s * 2, 6 + i * 1.2, 9.5 + s * (8.6 - i * .9), 2 + i * 3, i & 1 ? R[4] : R[6], 2); p.rect(8, 5, 4, 8, F[4]); p.rect(8, 5, 2, 8, F[6]); } else { for (const x of [4, 11]) { p.rect(x, 4, 5, 9, R[4]); p.rect(x, 4, 2, 9, R[6]); p.rect(x + 1, 2, 3, 2, R[5]); p.rect(x + 1, 13, 3, 2, RP('#4a4a55')[3]); p.rect(x + 1, 15, 3, 2, F[5]); p.set(x + 2, 17, F[6]); } p.rect(9, 6, 2, 4, R[2]); } },
  hook(p, R, T) { for (let i = 0; i < 9; i++) p.set(2 + i, 17 - i, i & 1 ? T[5] : T[3]); p.line(10, 10, 14, 6, R[4], 2); p.line(14, 6, 18, 7, R[5]); p.line(14, 6, 13, 2, R[5]); p.line(18, 7, 17, 10, R[4]); p.line(13, 2, 10, 3, R[6]); },
  armor(p, R, T, part, st) {
    if (part === 'head') { p.each((x, y) => { const u = x - 9.5, v = y - 11, r = hyp(u, v); if (r > 5.8 || (v > 2 && Math.abs(u) < 2.6)) return 0; if (v > -1 && v < 2 && u > -3.4) return st === 0 ? INK : RP('#2a2433')[2]; return R[u + v < -4 ? 6 : u > 3 ? 2 : 4]; }); HELM[st](p, R, T, 10, 11); }
    else if (part === 'chest') { p.each((x, y) => { const v = y - 4; if (v < 0 || v > 12) return 0; const w = v < 4 ? 7.6 : 5.6 - (v - 4) * .1; if (Math.abs(x - 9.5) > w || (v < 2 && Math.abs(x - 9.5) < 2.4)) return 0; return R[v < 1 ? 6 : x < 7 ? 5 : x > 13 ? 2 : 4]; }); p.disc(9.5, 9, 1.6, T[5]); p.line(5, 13, 14, 13, T[4]); if (st % 3 === 0) p.line(6, 6, 9, 9, T[4]); if (st % 3 === 1) { p.rect(3, 4, 3, 2, T[5]); p.rect(14, 4, 3, 2, T[4]); } if (st % 3 === 2) p.line(9.5, 5, 9.5, 15, T[4]); }
    else if (part === 'legs') { p.rect(5, 3, 10, 4, R[5]); p.rect(5, 7, 4, 10, R[4]); p.rect(11, 7, 4, 10, R[3]); p.rect(5, 3, 10, 1, T[5]); p.rect(5, 7, 1, 10, R[6]); p.rect(5, 11, 4, 2, T[4]); p.rect(11, 11, 4, 2, T[3]); }
    else { for (const x of [3, 11]) { p.rect(x, 5, 4, 8, R[x < 5 ? 5 : 4]); p.rect(x, 12, 6, 4, R[4]); p.rect(x, 16, 6, 1, R[1]); p.rect(x, 5, 4, 2, T[5]); } }
  },
};
function paintIcon(it) {
  const p = new Pix(IC, IC), a = it.icon;
  if (it.block !== undefined && !a) {
    const b = BLOCKS[it.block];
    if (b.sprite === 'tube') { const R = RP(b.col); for (const [o, i] of [[0, 5], [1, 4]]) { p.line(3, 5 + o, 14, 5 + o, R[i]); p.line(14 + o, 5, 14 + o, 10, R[i]); p.line(5, 10 + o, 14, 10 + o, R[i]); p.line(5 - o, 10, 5 - o, 15, R[i]); p.line(5, 15 + o, 16, 15 + o, R[i]); } return p.outline(.35).canvas(); }
    if (b.sprite) { const s = blockSprite(b), c = mkCanvas(IC, IC), g = c.getContext('2d'); g.imageSmoothingEnabled = false; const k = Math.min(1, 18 / s.c.width, 18 / s.c.height) * (Math.max(s.c.width, s.c.height) <= 9 ? 2 : 1), w = Math.round(s.c.width * k), h = Math.round(s.c.height * k); if (k < 1) g.imageSmoothingEnabled = true; g.drawImage(s.c, (IC - w) >> 1, (IC - h) >> 1, w, h); if (s.g) g.drawImage(s.g, (IC - w) >> 1, (IC - h) >> 1, w, h); return c; }
    const t = blockTex(b), R = RP(b.col), G = b.top ? grassRamp(b) : null, neon = b.pat === 'neon';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = t.px[(y + 4) * TX + x + 4]; if (t.gl && t.gl[(y + 4) * TX + x + 4]) c = t.gl[(y + 4) * TX + x + 4] | 0xff000000; if (G && y < 4 + ((x * 7) % 3)) c = G[y === 0 ? 6 : y < 2 ? 5 : 4]; if (neon) c = x < 2 || y < 2 || x > 13 || y > 13 ? R[5] : R[1]; if (b.alpha) c = x === 0 || y === 0 || x === 15 || y === 15 ? R[5] : alphaP(c, Math.min(255, (c >>> 24) + 70)); else if (!neon) { if (y === 15 || x === 15) c = dim(c, .62); else if (y === 0 || x === 0) c = mixP(c, WHITE, .22); } p.set(2 + x, 2 + y, c >>> 0); }
    p.set(2, 2, 0); p.set(17, 2, 0); p.set(2, 17, 0); p.set(17, 17, 0); if (!b.alpha) p.outline(.3); return p.canvas();
  }
  if (it.wall !== undefined) { const w = WALLS[it.wall], t = wallTex(w), R = RP(w.col); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = dim(t.px[(y + 4) * TX + x + 4], .58); if (w.see) c = alphaP(R[4], 110); if (x === 0 || y === 0) c = dim(R[1], .7); if (x === 15 || y === 15) c = R[4]; p.set(2 + x, 2 + y, c >>> 0); } p.outline(.4); return p.canvas(); }
  const [type, c, c2, c3, c4] = a, inf = a.inf;
  if (type === 'gun') { const g = paintGun(c3, c4, c, c2, inf); const o = new Pix(IC, IC); o.blit(g.p, 0, 2); return o.outline(.3).canvas(); }
  if (['sword', 'great', 'spear', 'hammer', 'scythe', 'fists', 'excalibur'].includes(type)) return paintMelee(type, IC, c, c2, c3, inf).outline(.3).canvas();
  if (['pick', 'axe', 'shovel', 'scoop'].includes(type)) return paintTool(type, IC, c, c2, c3).outline(.3).canvas();
  if (IP[type]) IP[type](p, RP(c), typeof c2 === 'string' && c2[0] === '#' ? RP(c2) : c2, type === 'potion' ? c2 : c3, c4);
  if (type === 'critter') { p.d.fill(0); IP.critter(p, RP(c), 0, c2); }
  if (type === 'potion') { p.d.fill(0); IP.potion(p, RP(c), 0, c2); }
  return p.outline(.32).canvas();
}
function iconOf(it) { return it._ic || (it._ic = paintIcon(it)); }
/* Sprite held in the hand. Diagonal ones point up-right; guns point right. */
const HELD = { sword: 25, great: 33, spear: 34, hammer: 27, scythe: 31, fists: 20, excalibur: 29, pick: 22, axe: 22, shovel: 22, scoop: 22 };
function heldOf(it) {
  if (it._held) return it._held;
  const a = it.icon; let c, diag = 1, glow = null;
  if (a && a[0] === 'gun') { const g = paintGun(a[3], a[4], a[1], a[2], a.inf); c = g.p.outline(.3).canvas(); glow = g.lit.canvas(); diag = 0; }
  else if (a && HELD[a[0]]) { const n = HELD[a[0]]; c = (['pick', 'axe', 'shovel', 'scoop'].includes(a[0]) ? paintTool(a[0], n, a[1], a[2], a[3]) : paintMelee(a[0], n, a[1], a[2], a[3], a.inf)).outline(.3).canvas(); }
  else { c = iconOf(it); diag = 2; }
  return it._held = { c, diag, glow };
}

/* ---------- furniture and placed objects ---------- */
const lite = (g, x, y, r, c) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = hyp(i, j); if (d <= r + .3) g.set(x + i, y + j, alphaP(c, Math.round(255 * clamp(1.25 - d / (r + .5), .2, 1)))); } };
const flame = (g, x, y, s = 1, c = '#ff9a3a') => { const F = RP(c); for (let j = 0; j < 7 * s; j++) { const t = j / (7 * s), w = Math.sin((1 - t) * 2.4) * 1.9 * s; for (let i = -Math.floor(w); i <= w; i++) g.set(x + i, y - j, Math.abs(i) < w * .34 && t < .4 ? P32('#fff3b8') : t < .5 ? F[5] : F[4]); } };
const box = (p, x, y, w, h, R) => { p.rect(x, y, w, h, R[4]); p.rect(x, y, w, 1, R[6]); p.rect(x, y, 1, h, R[5]); p.rect(x, y + h - 1, w, 1, R[1]); p.rect(x + w - 1, y, 1, h, R[2]); };
const SP = {
  platform(p, R) { p.rect(0, 0, 12, 4, R[4]); p.rect(0, 0, 12, 1, R[6]); p.rect(0, 3, 12, 1, R[1]); p.rect(5, 1, 1, 2, R[2]); p.rect(1, 4, 1, 3, R[2]); p.rect(10, 4, 1, 3, R[2]); },
  door(p, R, g, b, open) { if (open) { p.rect(0, 0, 3, 36, R[3]); p.rect(0, 0, 1, 36, R[5]); p.rect(2, 0, 1, 36, R[1]); return; } p.rect(3, 0, 6, 36, R[4]); p.rect(3, 0, 1, 36, R[6]); p.rect(8, 0, 1, 36, R[1]); p.rect(3, 0, 6, 1, R[6]); for (const y of [3, 14, 25]) { p.rect(5, y, 2, 8, R[2]); p.rect(6, y + 1, 1, 7, R[5]); } p.rect(7, 19, 1, 2, P32('#ffd86a')); },
  chair(p, R) { p.rect(1, 2, 2, 21, R[4]); p.rect(1, 2, 1, 21, R[6]); p.rect(1, 13, 10, 2, R[5]); p.rect(1, 15, 10, 1, R[2]); p.rect(9, 15, 2, 9, R[3]); p.rect(3, 4, 1, 7, R[3]); p.rect(1, 22, 2, 2, R[2]); },
  table(p, R) { p.rect(0, 5, 36, 3, R[4]); p.rect(0, 5, 36, 1, R[6]); p.rect(0, 8, 36, 1, R[1]); p.rect(3, 9, 3, 15, R[4]); p.rect(3, 9, 1, 15, R[5]); p.rect(30, 9, 3, 15, R[3]); p.rect(6, 17, 24, 2, R[2]); p.rect(6, 9, 24, 2, R[3]); },
  bed(p, R, g, b) { const B = RP(hsl(strHash(b.key) % 360, .5, .55)), W = RP('#f3eee2'); p.rect(0, 5, 3, 19, R[4]); p.rect(0, 5, 1, 19, R[6]); p.rect(45, 12, 3, 12, R[3]); p.rect(3, 13, 42, 7, W[4]); p.rect(4, 10, 9, 4, W[6]); p.rect(4, 13, 9, 1, W[3]); p.rect(14, 11, 31, 8, B[4]); p.rect(14, 11, 31, 1, B[6]); p.rect(14, 14, 31, 1, B[3]); p.rect(3, 20, 42, 2, R[3]); p.rect(3, 22, 2, 2, R[2]); p.rect(43, 22, 2, 2, R[2]); },
  sofa(p, R, g, b) { const B = RP(hsl((strHash(b.key) >> 3) % 360, .5, .52)); p.rect(2, 4, 32, 12, B[3]); p.rect(2, 4, 32, 1, B[6]); p.rect(3, 12, 15, 6, B[5]); p.rect(18, 12, 15, 6, B[4]); p.rect(17, 12, 1, 6, B[1]); p.rect(0, 9, 4, 11, B[4]); p.rect(0, 9, 4, 1, B[6]); p.rect(32, 9, 4, 11, B[2]); p.rect(2, 18, 32, 3, R[4]); p.rect(3, 21, 2, 3, R[2]); p.rect(31, 21, 2, 3, R[2]); },
  bench(p, R) { p.rect(0, 2, 36, 3, R[4]); p.rect(0, 2, 36, 1, R[6]); p.rect(4, 5, 2, 7, R[3]); p.rect(30, 5, 2, 7, R[3]); p.rect(6, 8, 24, 1, R[2]); },
  shelf(p, R, g, b) { const r = Rng(strHash(b.key)); p.rect(0, 0, 36, 48, R[2]); p.rect(0, 0, 36, 2, R[6]); p.rect(0, 0, 2, 48, R[5]); p.rect(34, 0, 2, 48, R[3]); for (let k = 0; k < 4; k++) { const y = 2 + k * 11.5; p.rect(2, y, 32, 10, R[1]); p.rect(2, y + 10, 32, 2, R[4]); let x = 3; while (x < 32) { if (r.chance(.12)) { x += 3; continue; } const w = r.int(2, 3), h = r.int(6, 9), C = RP(DYES[r.int(0, 20)][2]); p.rect(x, y + 10 - h, w, h, C[3]); p.rect(x, y + 10 - h, 1, h, C[5]); p.rect(x, y + 12 - h, w, 1, C[6]); x += w; } } },
  cabinet(p, R) { box(p, 0, 0, 24, 34, R); p.rect(11, 2, 1, 30, R[1]); for (const x of [2, 13]) { p.rect(x, 3, 8, 13, R[3]); p.rect(x, 3, 8, 1, R[1]); p.rect(x, 18, 8, 13, R[3]); p.rect(x, 18, 8, 1, R[1]); } p.rect(9, 17, 1, 2, P32('#ffd86a')); p.rect(13, 17, 1, 2, P32('#ffd86a')); p.rect(2, 34, 2, 2, R[1]); p.rect(20, 34, 2, 2, R[1]); },
  clock(p, R) { box(p, 4, 0, 16, 46, R); p.rect(2, 44, 20, 4, R[3]); p.rect(2, 44, 20, 1, R[5]); p.disc(12, 9, 5.4, R[1]); p.disc(12, 9, 4.6, P32('#fff6dc')); p.line(12, 9, 12, 6, INK); p.line(12, 9, 14, 10, INK); p.rect(8, 18, 8, 22, R[1]); p.line(12, 18, 12, 32, P32('#ffd86a')); p.disc(12, 34, 2.2, P32('#ffcf4a')); },
  lamp(p, R, g) { p.rect(5, 10, 2, 24, R[4]); p.rect(5, 10, 1, 24, R[6]); p.rect(2, 34, 8, 2, R[3]); p.rect(2, 34, 8, 1, R[5]); p.each((x, y) => y < 10 && y > 0 && Math.abs(x - 5.5) < 2.6 + y * .34 ? P32(y < 3 ? '#ffe9b0' : '#ffd48a') : 0); g.each((x, y) => y < 10 && y > 0 && Math.abs(x - 5.5) < 2.2 + y * .34 ? alphaP(P32('#ffdf9a'), 210) : 0); },
  lantern(p, R, g) { p.rect(5, 0, 1, 7, R[2]); p.rect(3, 7, 6, 2, R[4]); p.rect(3, 7, 6, 1, R[6]); p.rect(2, 9, 8, 9, P32('#ffcf7a')); p.rect(2, 9, 1, 9, R[3]); p.rect(9, 9, 1, 9, R[2]); p.rect(2, 18, 8, 2, R[3]); g.rect(3, 9, 6, 9, alphaP(P32('#ffd27a'), 235)); g.rect(5, 11, 2, 5, P32('#fff6d0')); },
  candles(p, R, g) { p.rect(11, 8, 2, 14, R[4]); p.rect(3, 12, 18, 2, R[4]); p.rect(3, 12, 18, 1, R[6]); p.rect(7, 22, 10, 2, R[3]); for (const x of [3, 11, 19]) { p.rect(x, x === 11 ? 5 : 8, 2, 4, P32('#f7f0dd')); flame(g, x + .5, x === 11 ? 4 : 7, .8, '#ffb347'); } },
  chest(p, R) { p.rect(1, 8, 22, 15, R[4]); p.each((x, y) => y >= 5 && y < 12 && x > 0 && x < 23 && !(y === 5 && (x < 3 || x > 20)) ? R[y === 5 ? 6 : 5] : 0); p.rect(1, 12, 22, 1, R[1]); p.rect(1, 22, 22, 1, R[1]); for (const x of [3, 19]) { p.rect(x, 5, 2, 18, P32('#8d93a0')); p.rect(x, 5, 1, 18, P32('#c3cad6')); } p.rect(10, 11, 4, 5, P32('#ffd86a')); p.rect(11, 13, 2, 2, INK); },
  desk(p, R) { p.rect(0, 5, 36, 3, R[5]); p.rect(0, 5, 36, 1, R[6]); p.rect(2, 8, 12, 14, R[3]); for (const y of [9, 14]) { p.rect(3, y, 10, 4, R[4]); p.rect(3, y, 10, 1, R[5]); p.rect(7, y + 2, 2, 1, P32('#ffd86a')); } p.rect(31, 8, 3, 16, R[3]); p.rect(2, 22, 2, 2, R[2]); p.rect(12, 22, 2, 2, R[2]); p.rect(18, 3, 7, 2, P32('#f5ecd2')); p.line(27, 5, 30, 0, P32('#6cbcff')); },
  planter(p, R) { p.rect(1, 6, 22, 6, R[4]); p.rect(1, 6, 22, 1, R[6]); p.rect(1, 11, 22, 1, R[1]); const L = RP('#5fae4b'); for (let i = 0; i < 7; i++) p.line(3 + i * 3, 6, 2 + i * 3 + (i % 3) - 1, 1 + i % 3, L[4 + (i & 1)]); for (const [x, c] of [[5, '#ff6a9c'], [12, '#ffd23f'], [19, '#6cbcff']]) p.rect(x, 1, 2, 2, P32(c)); },
  fence(p, R) { p.rect(1, 0, 3, 12, R[4]); p.rect(1, 0, 1, 12, R[6]); p.rect(8, 0, 3, 12, R[4]); p.rect(8, 0, 1, 12, R[6]); p.rect(0, 3, 12, 2, R[3]); p.rect(0, 8, 12, 2, R[3]); p.rect(0, 3, 12, 1, R[5]); },
  st_bench(p, R) { p.rect(0, 8, 24, 4, R[5]); p.rect(0, 8, 24, 1, R[6]); p.rect(0, 11, 24, 1, R[1]); p.rect(2, 12, 3, 12, R[3]); p.rect(19, 12, 3, 12, R[2]); p.rect(5, 16, 14, 3, R[2]); const M = RP('#aab4c4'); p.rect(3, 4, 5, 4, M[3]); p.rect(3, 4, 5, 1, M[6]); p.line(12, 7, 18, 3, RP('#8a5a34')[4]); p.rect(17, 2, 4, 3, M[4]); p.rect(10, 7, 6, 1, P32('#ff6a5a')); },
  st_kiln(p, R, g) { p.each((x, y) => { if (y < 6) return x > 24 && x < 31 ? R[x < 27 ? 5 : 3] : 0; const v = (y - 6) / 30, w = 17 * Math.sqrt(clamp(v * 1.6 + .25, 0, 1)); if (Math.abs(x - 17.5) > w) return 0; const row = y / 5 | 0; return R[(y % 5 === 0 || (x + row * 4) % 8 === 0) ? 1 : x < 10 ? 5 : x > 27 ? 2 : 4]; }); p.each((x, y) => y > 19 && y < 35 && hyp(x - 17.5, (y - 28) * .9) < 8 ? INK : 0); for (const x of [13, 17, 21]) flame(g, x, 33, 1.5, '#ff8a2a'); },
  st_forge(p, R, g) { p.rect(6, 3, 22, 5, R[5]); p.rect(6, 3, 22, 1, R[6]); p.each((x, y) => y > 2 && y < 6 && x < 6 && x > y - 3 ? R[4] : 0); p.rect(11, 8, 12, 5, R[3]); p.rect(8, 13, 18, 4, R[4]); p.rect(8, 13, 18, 1, R[5]); p.rect(6, 17, 22, 7, RP('#6b4526')[3]); p.rect(6, 17, 22, 1, RP('#6b4526')[5]); g.line(12, 2, 24, 2, P32('#ffb03a')); g.line(24, 2, 27, 0, P32('#ff7a2a')); },
  st_pot(p, R, g) { p.each((x, y) => { const u = (x - 11.5) / 9, v = (y - 11) / 7.5; if (u * u + v * v > 1 || y < 6) return 0; return R[u < -.4 ? 5 : u > .5 ? 1 : 3]; }); p.rect(1, 5, 21, 2, R[5]); p.rect(3, 4, 17, 1, P32('#ffb04a')); p.line(3, 17, 1, 23, R[2]); p.line(20, 17, 22, 23, R[2]); g.rect(5, 4, 13, 1, P32('#ffcf6a')); for (const x of [8, 12, 16]) flame(g, x, 23, .9); },
  st_loom(p, R) { p.rect(2, 0, 3, 36, R[4]); p.rect(2, 0, 1, 36, R[6]); p.rect(31, 0, 3, 36, R[3]); p.rect(0, 3, 36, 3, R[5]); p.rect(0, 24, 36, 3, R[4]); p.rect(0, 33, 36, 3, R[2]); for (let x = 7; x < 30; x += 2) p.rect(x, 6, 1, 18, P32('#f3eee2')); for (let y = 15; y < 24; y++) p.rect(6, y, 24, 1, P32(['#ff6a5a', '#ffd23f', '#6cbcff'][Math.floor(y / 2) % 3])); },
  st_volt(p, R, g) { p.rect(0, 9, 36, 4, R[5]); p.rect(0, 9, 36, 1, R[6]); p.rect(2, 13, 5, 11, R[3]); p.rect(29, 13, 5, 11, R[2]); p.rect(7, 15, 22, 5, R[2]); const C = RP('#e07b3c'); for (const x of [4, 28]) { for (let i = 0; i < 4; i++) p.rect(x, 1 + i * 2, 5, 1, C[5]); p.rect(x + 1, 0, 3, 9, C[3]); } p.rect(13, 4, 10, 5, RP('#30343f')[3]); g.rect(14, 5, 8, 3, alphaP(P32('#5affd0'), 230)); g.line(9, 2, 13, 0, P32('#9ff6ff')); g.line(23, 0, 27, 2, P32('#9ff6ff')); for (let i = 0; i < 5; i++) g.set(9 + i * 4, 17, P32(['#ff6a5a', '#ffd23f', '#5affd0'][i % 3])); },
  st_brew(p, R, g) { const W = RP('#8a5a34'); p.rect(0, 15, 24, 3, W[4]); p.rect(0, 15, 24, 1, W[6]); p.rect(2, 18, 2, 6, W[2]); p.rect(20, 18, 2, 6, W[2]); for (const [x, c, h] of [[4, '#ff6a9c', 7], [11, '#6fffb0', 10], [18, '#7cc8ff', 6]]) { p.rect(x, 15 - h, 2, h - 3, P32('#dff2f7')); p.disc(x + .5, 12.5, 2.6, P32('#cfe6ee')); p.disc(x + .5, 13, 1.8, P32(c)); g.disc(x + .5, 13, 1.6, alphaP(P32(c), 210)); } },
  st_mason(p, R) { const W = RP('#8a5a34'); p.rect(0, 13, 24, 3, W[5]); p.rect(2, 16, 3, 8, W[3]); p.rect(19, 16, 3, 8, W[2]); p.each((x, y) => { const u = x - 11.5, v = y - 12, r = hyp(u, v), a = Math.atan2(v, u); if (y > 12 || r > 8 + (Math.floor(a * 6) & 1) * 1.4 || r < 1.5) return 0; return R[u + v < -4 ? 6 : 4]; }); p.rect(1, 9, 5, 4, RP('#8b9099')[4]); },
  st_dye(p, R, g) { p.each((x, y) => { if (y < 7 || y > 22) return 0; const w = 10.5 - (y - 7) * .12; if (Math.abs(x - 11.5) > w) return 0; return R[(x % 5 === 0) ? 2 : x < 8 ? 5 : 4]; }); p.rect(1, 11, 21, 1, P32('#8d93a0')); p.rect(2, 18, 20, 1, P32('#8d93a0')); for (let x = 2; x < 22; x++) p.rect(x, 5, 1, 3, P32(['#ff6a9c', '#ffd23f', '#6cbcff', '#7dff9e'][Math.floor(x / 5) % 4])); p.line(16, 6, 21, 0, RP('#8a5a34')[5]); },
  st_infuse(p, R, g) { p.rect(6, 28, 24, 8, R[3]); p.rect(6, 28, 24, 1, R[6]); p.rect(3, 34, 30, 2, R[2]); p.each((x, y) => { const r = hyp(x - 17.5, y - 14); return r < 13.5 && r > 10.6 ? R[x + y < 28 ? 6 : 3] : 0; }); g.each((x, y) => { const u = x - 17.5, v = y - 14; return Math.abs(u) * 1.5 + Math.abs(v) < 7 ? (u < 0 ? P32('#f0d8ff') : P32('#b46bff')) : 0; }); for (let i = 0; i < 6; i++) g.set(17.5 + Math.cos(i * 1.05) * 12, 14 + Math.sin(i * 1.05) * 12, P32('#e6b8ff')); },
  st_sun(p, R, g) { p.rect(4, 27, 28, 9, R[4]); p.rect(4, 27, 28, 1, R[6]); p.rect(1, 33, 34, 3, R[3]); p.rect(1, 33, 34, 1, R[5]); p.each((x, y) => { const r = hyp(x - 17.5, y - 14), a = Math.atan2(y - 14, x - 17.5); return r < 13 && r > 8 && Math.cos(a * 12) > .1 ? R[4] : 0; }); p.disc(17.5, 14, 7.6, R[5]); g.disc(17.5, 14, 5.6, P32('#ffd86a')); g.disc(17.5, 14, 3.4, P32('#fff6d0')); for (let i = 0; i < 3; i++) p.rect(9 + i * 7, 29, 3, 3, R[1]); },
  wick(p, R, g, b) { const W = RP('#8a5a34'); p.rect(5, 5, 2, 7, W[4]); p.rect(5, 5, 1, 7, W[6]); p.rect(4, 5, 4, 1, W[2]); flame(g, 5.6, 5, .95, b.col); },
  campfire(p, R, g) { p.line(3, 11, 20, 8, R[4], 2); p.line(3, 8, 20, 11, R[3], 2); for (let i = 0; i < 6; i++) p.disc(2 + i * 4, 11, 1.2, P32('#8b9099')); flame(g, 11, 9, 1.4, '#ff8a2a'); flame(g, 7, 9, .9); flame(g, 15, 9, 1); },
  ladder(p, R) { p.rect(1, 0, 2, 12, R[4]); p.rect(1, 0, 1, 12, R[6]); p.rect(9, 0, 2, 12, R[3]); for (const y of [2, 8]) { p.rect(3, y, 6, 2, RP('#b98149')[5]); p.rect(3, y + 1, 6, 1, RP('#b98149')[2]); } },
  beacon(p, R, g) { const W = RP('#8a5a34'); p.line(17, 16, 5, 47, W[4], 2); p.line(18, 16, 30, 47, W[3], 2); p.line(17.5, 16, 17.5, 47, W[5], 2); p.line(9, 36, 27, 36, W[2]); p.each((x, y) => { const r = hyp(x - 17.5, y - 9); return r < 9.6 && r > 7.6 ? RP('#c9a24a')[x + y < 26 ? 6 : 3] : 0; }); g.disc(17.5, 9, 6, P32('#ffcf6a')); g.disc(17.5, 9, 3.6, P32('#fffbe0')); },
  shrine(p, R, g) { const S = RP('#b9a888'); p.rect(4, 52, 52, 8, S[3]); p.rect(4, 52, 52, 1, S[6]); p.rect(8, 47, 44, 5, S[4]); p.rect(8, 47, 44, 1, S[6]); p.each((x, y) => { const r = hyp(x - 29.5, y - 25), a = Math.atan2(y - 25, x - 29.5); if (r > 25 || r < 19) return 0; if (Math.abs(Math.sin(a * 7)) < .1) return S[1]; return S[x + y < 50 ? 5 : 3]; }); g.each((x, y) => { const u = x - 29.5, v = y - 25, r = hyp(u, v); if (r > 13) return 0; const crack = Math.abs(u * .5 + v - Math.sin(u * .8) * 2.4) < 1.1; if (crack) return 0; return r < 8 ? P32('#fff0b8') : P32('#ffb84d'); }); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i / 7 * TAU; g.disc(29.5 + Math.cos(a) * 22, 25 + Math.sin(a) * 22, 1.2, P32('#ffd86a')); } },
  swordstone(p, R, g) { const S = RP('#8f9db5'); p.each((x, y) => { const v = (y - 20) / 16; if (v < 0) return 0; if (Math.abs(x - 17.5) > 7 + v * 10 + Math.sin(x * 1.3) * 1.2) return 0; return S[x < 12 ? 5 : x > 25 ? 2 : (y % 5 === 0 ? 3 : 4)]; }); p.rect(16, 6, 4, 16, P32('#fff2c8')); p.rect(19, 6, 1, 16, P32('#c9b070')); p.rect(11, 5, 14, 2, P32('#ffcf4a')); p.rect(16, 0, 3, 5, P32('#3f7dff')); g.rect(17, 7, 1, 14, P32('#fffbe6')); g.rect(16, 21, 4, 1, P32('#ffe9a0')); },
  civbeacon(p, R, g, b) { const S = RP(b.col === '#ffcf6a' ? '#cdbb92' : '#9aa6b8'); p.rect(6, 52, 24, 8, S[3]); p.rect(6, 52, 24, 1, S[6]); p.each((x, y) => y > 16 && y < 53 && Math.abs(x - 17.5) < 5 + (y - 16) * .09 ? S[y % 9 === 0 ? 1 : x < 15 ? 5 : x > 21 ? 2 : 4] : 0); p.rect(7, 12, 22, 4, S[4]); p.rect(7, 12, 22, 1, S[6]); p.each((x, y) => y > 7 && y < 13 && Math.abs(x - 17.5) < 8 + (12 - y) * .5 ? S[x < 14 ? 5 : 3] : 0); if (b.key === 'civbeacon_lit') { for (const [x, s] of [[11, 1.3], [17, 2.1], [23, 1.4]]) flame(g, x, 9, s * .8, '#ffa53a'); } else p.rect(12, 7, 11, 1, INK); },
  civbeacon_lit(p, R, g, b) { SP.civbeacon(p, R, g, b); },
  daybreak(p, R, g) { const M = RP('#8a5a24'); p.rect(6, 40, 48, 8, M[3]); p.rect(6, 40, 48, 1, M[6]); p.rect(12, 34, 36, 6, M[4]); p.rect(12, 34, 36, 1, M[6]); p.each((x, y) => { const r = hyp(x - 29.5, y - 18); return r < 17.5 && r > 14 ? RP('#ffcf4a')[x + y < 46 ? 6 : 3] : 0; }); SHARDS.forEach((s, i) => { const a = -Math.PI / 2 + i / 7 * TAU; g.disc(29.5 + Math.cos(a) * 11, 18 + Math.sin(a) * 11, 2.2, P32(s[2])); }); g.disc(29.5, 18, 5, P32('#ffe9a0')); g.disc(29.5, 18, 2.8, WHITE); },
  lifecoil(p, R, g) { p.rect(6, 20, 12, 4, RP('#8b9099')[4]); p.rect(6, 20, 12, 1, RP('#8b9099')[6]); g.each((x, y) => { const u = (x - 11.5) / 8, v = -(y - 9) / 8, q = u * u + v * v - .62, k = q * q * q - u * u * v * v * v; if (k > 0) return 0; return (x + y * 2) % 5 < 3 ? P32('#ff6a86') : P32('#ffd0d8'); }); },
  banner(p, R) { p.rect(0, 1, 12, 2, P32('#8a5a34')); p.each((x, y) => y > 2 && y < 34 - Math.abs(x - 5.5) * .9 && x > 0 && x < 11 ? R[x === 1 ? 6 : x === 10 ? 2 : y % 11 === 5 ? 5 : 4] : 0); p.disc(5.5, 14, 2.4, R[6]); p.disc(5.5, 14, 1.2, R[2]); },
  banner_mine(p) { p.rect(0, 1, 24, 2, P32('#8a5a34')); const sk = typeof Skin !== 'undefined' ? Skin.cur : null, R = RP(sk ? sk.c1 : '#5affd0'); p.each((x, y) => y > 2 && y < 34 - Math.abs(x - 11.5) * .5 && x > 1 && x < 22 ? R[x === 2 ? 5 : 1] : 0); if (sk) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = sk.em[y * 8 + x]; if (v) p.rect(4 + x * 2, 7 + y * 2, 2, 2, P32(EMB[v])); } },
  art(p, R, g, b) { const w = p.w, r = Rng(b.art * 77 + 5), h1 = b.art * 47 % 360; p.rect(0, 0, w, 24, R[4]); p.rect(0, 0, w, 1, R[6]); p.rect(0, 23, w, 1, R[1]); p.rect(2, 2, w - 4, 20, INK); const hz = r.int(10, 15), sx = r.int(6, w - 8), sy = r.int(5, 9); for (let y = 3; y < 21; y++) for (let x = 3; x < w - 3; x++) { let c = hsl(h1 + (y - 3) * 3, .6, .72 - (hz - y) * .035); if (hyp(x - sx, y - sy) < 2.6) c = '#fff3c0'; const m1 = hz + Math.sin(x * .35 + b.art) * 2.2, m2 = hz + 3 + Math.sin(x * .22 + b.art * 2) * 1.8; if (y > m1) c = hsl(h1 + 200, .35, .42); if (y > m2) c = hsl(h1 + 160, .4, .28); p.set(x, y, P32(c)); } if (b.art === 17) p.disc(sx, sy, 2.4, INK); },
  trophy(p, R, g) { const W = RP('#8a5a34'); p.each((x, y) => { const u = Math.abs(x - 11.5), v = y; if (v > 22 || u > 10.5 - Math.max(0, v - 12) * .9) return 0; return u > 9.2 - Math.max(0, v - 12) * .9 || v < 1 ? W[5] : W[3]; }); p.ball(11.5, 10, 6, R, 1, 6); p.line(6, 6, 3, 1, R[4], 2); p.line(17, 6, 20, 1, R[3], 2); p.rect(8, 9, 2, 2, INK); p.rect(13, 9, 2, 2, INK); p.rect(9, 14, 6, 1, INK); },
};
function blockSprite(b, variant = 0) {
  const k = '_sp' + variant; if (b[k] && b.sprite !== 'banner_mine') return b[k];
  const R = RP(b.col);
  if (SP[b.sprite]) { const p = new Pix(b.fw * 12 || 12, b.fh * 12 || 12), g = new Pix(p.w, p.h); SP[b.sprite](p, R, g, b, variant); if (!['platform', 'ladder', 'fence', 'door', 'art'].includes(b.sprite)) insetOutline(p); return b[k] = { p, gp: b.glow ? g : null, c: p.canvas(), g: b.glow ? g.canvas() : null }; }
  const q = plantSprite(b, variant); return b[k] = q;
}
/* darken the rim inside the sprite so furniture reads against any wall */
function insetOutline(p) { const s = p.d.slice(), w = p.w, h = p.h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!s[y * w + x]) continue; const e = x === 0 || x === w - 1 || y === 0 || !s[y * w + x - 1] || !s[y * w + x + 1] || (y > 0 && !s[(y - 1) * w + x]) || (y < h - 1 && !s[(y + 1) * w + x]); if (e) p.d[y * w + x] = dim(s[y * w + x], .72); } }

/* ---------- plants: origin is bottom centre ---------- */
function plantSprite(b, v = 0) {
  const R = RP(b.col), r = Rng(strHash(b.key) + v * 131), G = RP('#4fa04a'); let p, g = null;
  switch (b.sprite) {
    case 'tuft': { const sea = b.key === 'tuft_sea', h = sea ? 24 : 13; p = new Pix(14, h); g = b.glow ? new Pix(14, h) : null; const n = 6 + v % 3; for (let i = 0; i < n; i++) { const x0 = 2 + i * 10 / n + r.f(0, 1), L = r.f(h * .4, h * .92), lean = r.f(-3, 3); for (let t = 0; t <= L; t++) { const x = x0 + lean * (t / L) * (t / L), c = R[t > L * .75 ? 6 : t > L * .4 ? 5 : t > L * .15 ? 4 : 3]; p.set(x, h - 1 - t, c); if (g && t > L * .7) g.set(x, h - 1 - t, R[5]); } } if (b.tk === 'dawn' && v === 2) { p.rect(6, 2, 2, 2, P32('#fff6dc')); } break; }
    case 'flower': { p = new Pix(12, 16); p.line(6, 15, 6, 6, G[4]); p.line(6, 12, 3, 9, G[5]); p.line(6, 13, 9, 11, G[3]); const n = 5 + (strHash(b.key) % 3); for (let i = 0; i < n; i++) { const a = i / n * TAU - 1.57; p.disc(6 + Math.cos(a) * 2.5, 5 + Math.sin(a) * 2.5, 1.2, R[i % 2 ? 5 : 4]); } p.disc(6, 5, 1, P32('#fff3a8')); break; }
    case 'bush': { p = new Pix(20, 17); g = null; const L = RP({ frost: '#5f9a9a', char: '#7a5a4a', prism: '#8f7dc9', glimmer: '#3a8a9a', petal: '#7fae5a', rust: '#9a8a3a', sky: '#7fc8a0' }[b.biome] || '#4f9a45'); for (const [x, y, q] of [[6, 11, 5], [14, 11, 5], [10, 8, 6]]) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) p.set(x + i, y + j, L[clamp(Math.round(3.6 - j * .3 - i * .15 + (h01(x + i, y + j, 5) - .5) * 1.6), 1, 6)]); if (v) for (const [x, y] of [[5, 9], [10, 5], [14, 9], [9, 12], [16, 12]]) { p.rect(x, y, 2, 2, R[4]); p.set(x, y, R[6]); } break; }
    case 'crop': { p = new Pix(14, 20); const h = [4, 8, 13, 17][v]; for (const x of [4, 7, 10]) { p.line(x, 19, x + (x - 7) * .3, 19 - h, G[4]); if (v > 0) { p.line(x, 19 - h * .4, x - 3, 19 - h * .6, G[5]); p.line(x, 19 - h * .5, x + 3, 19 - h * .75, G[3]); } } if (v === 3) for (const [x, y] of [[4, 5], [7, 2], [10, 5]]) { p.rect(x - 1, y, 3, 4, R[4]); p.rect(x - 1, y, 1, 3, R[6]); } break; }
    case 'sapling': { p = new Pix(12, 16); const W = RP(WOOD[b.wood].bark); p.line(6, 15, 6, 7, W[4]); p.line(6, 11, 9, 8, W[3]); p.ball(6, 5, 3.6, R, 2, 6); p.ball(9, 8, 2, R, 2, 6); break; }
    case 'pebble': { p = new Pix(14, 6); p.ball(4, 4, 2.6, R, 2, 6); p.ball(9, 4, 2, R, 1, 5); p.ball(12, 5, 1.2, R, 1, 5); break; }
    case 'cactus': { p = new Pix(16, 12); p.each((x, y) => { if (v === 1 && hyp(x - 7.5, y - 4) > 4.4 && y < 4) return 0; if (Math.abs(x - 7.5) > 4) return 0; return R[x < 5 ? 6 : x === 7 || x === 10 ? 3 : x > 10 ? 2 : 4]; }); p.set(3, 3, P32('#fff3c8')); p.set(12, 7, P32('#fff3c8')); if (v === 1) p.rect(7, 0, 2, 1, P32('#ff8fc0')); if (v === 2) { p.rect(11, 5, 4, 3, R[4]); p.rect(13, 1, 2, 5, R[5]); } if (v === 3) { p.rect(1, 6, 4, 3, R[5]); p.rect(1, 2, 2, 5, R[5]); } break; }
    case 'vine': { p = new Pix(12, 12); for (const x of [3, 6, 9]) for (let y = 0; y < 12; y++) { if (v === 1 && y > 5 + x) continue; p.set(x + Math.sin((y + x * 2) * .6) * 1.2, y, R[3 + (y & 1)]); if ((y + x) % 4 === 0) { p.set(x + 1, y, R[5]); p.set(x - 1, y + 1, R[6]); } } break; }
    case 'stalactite': { p = new Pix(12, 16); p.each((x, y) => { let on = 0; for (const [cx, L, w] of [[4, 9 + v * 2, 2.6], [8, 13 - v * 2, 3]]) if (y < L && Math.abs(x - cx) < w * (1 - y / L)) on = x < cx ? 5 : 3; return on ? R[on] : 0; }); break; }
    case 'gloomcap': { p = new Pix(14, 14); g = new Pix(14, 14); const S = RP('#d8e4f0'); for (const [x, y, q] of v % 2 ? [[7, 5, 5]] : [[5, 6, 4], [10, 9, 2.6]]) { p.rect(x - 1, y, 2, 14 - y, S[4]); p.each((i, j) => j <= y + .5 && hyp(i - x, (j - y) * 1.3) < q ? R[j < y - 2 ? 6 : 4] : 0); g.each((i, j) => j <= y + .5 && hyp(i - x, (j - y) * 1.3) < q && (i + j) % 3 !== 0 ? alphaP(R[5], 190) : 0); } break; }
    case 'coral': { p = new Pix(14, 16); const br = (x, y, a, L, d) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; p.line(x, y, x2, y2, R[3 + d], d < 2 ? 2 : 1); if (d < 3) { br(x2, y2, a - .55, L * .7, d + 1); br(x2, y2, a + .5, L * .7, d + 1); } }; br(7, 15, -1.57, 5, 0); break; }
    case 'crystal': { p = new Pix(14, 15); g = new Pix(14, 15); for (const [x, h, l] of [[4, 8, -2], [7, 14, 0], [10, 9, 2]]) for (let t = 0; t < h; t++) { const w = t > h - 3 ? (h - t) * .5 : 1.6, cx = x + l * t / h; for (let i = -Math.ceil(w); i <= w; i++) { const c = R[i < 0 ? 6 : i > .5 ? 3 : 5]; p.set(cx + i, 14 - t, c); g.set(cx + i, 14 - t, alphaP(c, 215)); } } break; }
    case 'star': { p = new Pix(13, 13); g = new Pix(13, 13); g.each((x, y) => { const u = Math.abs(x - 6), w = Math.abs(y - 6); return u * w < 2.6 && u + w < 7 ? (u + w < 3 ? WHITE : R[5]) : 0; }); p.blit(g, 0, 0); break; }
    case 'trunk': return trunkSprite(b, v);
    case 'tube': { p = new Pix(12, 12); g = new Pix(12, 12); p.rect(0, 5, 12, 2, R[5]); g.rect(0, 5, 12, 2, R[6]); break; }
    default: p = new Pix(12, 12); p.rect(2, 2, 8, 8, R[4]);
  }
  if (!b.glow && b.sprite !== 'vine') p.outline(.5);
  return { p, gp: g, c: p.canvas(), g: g ? g.canvas() : null };
}
/* trunk tiles: 0-2 plain, 3 base, 4 left branch, 5 right branch */
function trunkSprite(b, v) {
  const p = new Pix(24, 12), W = RP(b.col), L = RP(WOOD[b.wood].leaf), t = WOOD[b.wood].tree, th = t === 'palm' ? 2 : t === 'mushroom' ? 3.4 : t === 'jungle' ? 3.8 : t === 'crystal' ? 2.6 : 3; let g = null;
  p.each((x, y) => { const w = th + (v === 3 ? Math.max(0, y - 5) * .55 : 0), u = x - 11.5; if (Math.abs(u) > w) return 0; let s = u < -w * .45 ? 5 : u > w * .4 ? 2 : 4; if (t === 'palm') { if (y % 4 === 3) s--; } else if (t === 'round' && b.wood === 'emberbirch') { if ((y * 3 + x * 5 + v * 7) % 13 < 2) return P32('#4a4048'); } else if (t !== 'mushroom' && t !== 'crystal' && (x * 7 + (y + v * 5 >> 2) * 3) % 5 === 0) s--; return W[clamp(s, 0, 6)]; });
  if (v === 4 || v === 5) { const s = v === 4 ? -1 : 1; p.line(11.5 + s * 2, 8, 11.5 + s * 8, 4, W[3], 2); if (t !== 'dead') { p.ball(11.5 + s * 9, 4, 2.6, L, 2, 6); } }
  if (t === 'rust') { p.rect(8, (v * 5) % 9, 8, 2, W[5]); }
  if (t === 'dead' && b.wood === 'charwood') { g = new Pix(24, 12); for (let y = 0; y < 12; y++) if (h01(y, v, 9) > .55) { g.set(11 + (y % 3) - 1, y, P32('#ff7a2a')); } }
  if (t === 'crystal') { g = new Pix(24, 12); for (let y = 0; y < 12; y += 3) g.set(10, y + v % 3, alphaP(L[6], 200)); }
  p.outline(.45); return { p, gp: g, c: p.canvas(), g: g ? g.canvas() : null, ox: 6 };
}

/* ---------- tree crowns, also used (smaller) in the painted backgrounds ---------- */
const _crowns = {};
function crown(type, col, v = 0, k = 1) {
  const key = type + col + v + '|' + k; if (_crowns[key]) return _crowns[key];
  const W = Math.round(104 * k), H = Math.round(92 * k), p = new Pix(W, H), R = RP(col), r = Rng(strHash(key)); let g = null; const cx = W / 2, by = H - 1;
  const leafy = (blobs, hang = 0) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = -1, sh = 0; for (const [bx, b2, q] of blobs) { const dx = x - bx, dy = (y - b2) * 1.12, d = hyp(dx, dy) + (h01(x >> 1, y >> 1, 7) - .5) * 3.2 * k; if (d < q && q - d > best) { best = q - d; sh = -dy / q * 1.7 - dx / q * .8; } }
      if (best < 0) continue; const n = h01(x, y, 3), m = h01(x >> 1, y >> 1, 11); p.d[y * W + x] = R[clamp(Math.round(3.3 + sh * 1.15 + (m - .5) * 1.9 + (n > .9 ? 1 : 0) - (best < 1.3 ? .8 : 0)), 0, 6)];
    }
    if (hang) for (const [bx, b2, q] of blobs) for (let i = -q; i < q; i += 2.4 * k) { const L = r.f(.4, 1.1) * hang; for (let t = 0; t < L; t++) p.set(bx + i + Math.sin(t * .3) * .8, b2 + q * .5 + t, R[clamp(5 - Math.floor(t / L * 3.5), 1, 6)]); }
  };
  const stem = { round: '#6a4a32', cherry: '#74464e', jungle: '#54422d', willow: '#aab9cd', rust: '#754634' }[type]; if (stem) { const B = RP(stem), sw = Math.max(1, Math.round(6 * k)); for (let y = 0; y < 34 * k; y++) for (let i = 0; i < sw; i++) p.set(cx - sw / 2 + i, by - y, B[i < sw * .35 ? 5 : i > sw * .7 ? 2 : 4]); if (k > .4) { p.line(cx, by - 20 * k, cx - 15 * k, by - 32 * k, B[3], 2); p.line(cx, by - 17 * k, cx + 15 * k, by - 30 * k, B[2], 2); } }
  if (type === 'round') leafy([[cx, by - 40 * k, 25 * k], [cx - 20 * k, by - 28 * k, 18 * k], [cx + 21 * k, by - 27 * k, 18 * k], [cx - 8 * k, by - 57 * k, 16 * k], [cx + 11 * k, by - 54 * k, 17 * k], [cx, by - 20 * k, 17 * k]].map(b => [b[0] + r.f(-4, 4) * k, b[1] + r.f(-4, 4) * k, b[2] * r.f(.9, 1.08)]));
  else if (type === 'cherry') { leafy([[cx - 27 * k, by - 32 * k, 17 * k], [cx + 27 * k, by - 34 * k, 18 * k], [cx, by - 47 * k, 22 * k], [cx - 14 * k, by - 25 * k, 14 * k], [cx + 13 * k, by - 24 * k, 14 * k]].map(b => [b[0] + r.f(-4, 4) * k, b[1] + r.f(-3, 3) * k, b[2]]), 6 * k); }
  else if (type === 'jungle') leafy([[cx - 30 * k, by - 40 * k, 16 * k], [cx + 30 * k, by - 42 * k, 16 * k], [cx, by - 52 * k, 25 * k], [cx - 14 * k, by - 32 * k, 14 * k], [cx + 16 * k, by - 30 * k, 14 * k]], 22 * k);
  else if (type === 'willow') leafy([[cx - 20 * k, by - 50 * k, 16 * k], [cx + 20 * k, by - 50 * k, 16 * k], [cx, by - 60 * k, 20 * k]], 38 * k);
  else if (type === 'pine') { for (let t = 0; t < 5; t++) { const y0 = by - (12 + t * 15) * k, w = (31 - t * 5.4) * k, h = 21 * k; for (let y = 0; y < h; y++) { const f = y / h, ww = w * f; for (let x = -ww; x <= ww; x++) { const e = (h01(Math.round(x / 2), t, 5) - .5) * 5 * k; if (y > h - 2 - Math.abs(e)) continue; const n = h01(Math.round(cx + x), y0 + y | 0, 3); p.set(cx + x, y0 - h + y + 7 * k, R[clamp(Math.round(3.6 - x / w * 1.2 - f * 1.6 + (n - .5) * 1.8 + (f < .3 ? 1 : 0)), 0, 6)]); } } } if (v === 1) { const S = RP('#eef6ff'); for (let x = 0; x < W; x++) for (let y = 1; y < H; y++) if (p.get(x, y) && !p.get(x, y - 1)) for (let q = 0; q < (2 + h01(x, 1, 2) * 3) * k; q++) if (p.get(x, y + q)) p.set(x, y + q, S[q ? 5 : 6]); } }
  else if (type === 'palm') { const F = 9; for (let i = 0; i < F; i++) { const a = -Math.PI * (.02 + i / (F - 1) * .96), L = r.f(30, 40) * k; for (let t = 0; t < L; t++) { const f = t / L, x = cx + Math.cos(a) * t, y = by - 34 * k + Math.sin(a) * t * .75 + f * f * 30 * k, w = Math.sin(f * 3) * 4.2 * k + 1; for (let j = -1; j < w; j++) if ((t | 0) % 3 !== 2 || j < 1) p.set(x, y + j, R[clamp(Math.round(5.4 - j * .7 - (i > F / 2 ? 1 : 0)), 1, 6)]); } } for (const o of [-3, 2]) p.ball(cx + o * k, by - 31 * k, 2.6 * k, RP('#a1693a')); for (let y = by - 34 * k; y <= by; y++) p.rect(cx - 1.5, y, 4, 1, RP('#aa8052')[(y | 0) % 4 === 3 ? 2 : 4]); }
  else if (type === 'dead') { const W2 = RP(col === '#b04dff' ? '#3b2c54' : '#3a3038'); g = new Pix(W, H); const br = (x, y, a, L, d) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; p.line(x, y, x2, y2, W2[4 - (d > 2 ? 1 : 0)], d < 1 ? 4 * k : d < 2 ? 3 * k : d < 3 ? 2 * k : 1); if (d < 4) { br(x2, y2, a - r.f(.25, .7), L * .76, d + 1); br(x2, y2, a + r.f(.25, .7), L * .74, d + 1); } else { p.disc(x2, y2, 1.4 * k, R[4]); g.disc(x2, y2, 1 * k, alphaP(R[5], 220)); } }; br(cx, by, -1.57 + r.f(-.1, .1), 24 * k, 0); }
  else if (type === 'mushroom') { g = new Pix(W, H); const S = RP('#cdd6f5'); p.each((x, y) => { const u = (x - cx) / (44 * k), w = (by - 6 * k - y) / (46 * k); if (w < 0 || u * u + w * w > 1) { if (w < 0 && w > -.1 && Math.abs(u) < .84) return S[x % 3 ? 4 : 2]; return 0; } return R[clamp(Math.round(2.4 + w * 3.4 - u * 1.2), 1, 6)]; }); for (let i = 0; i < 9; i++) { const a = r.f(-.85, .85), q = r.f(.15, .8), x = cx + a * 38 * k, y = by - 8 * k - q * 40 * k * Math.sqrt(1 - a * a), z = r.f(2, 4.6) * k; for (let j = -z; j <= z; j++) for (let i2 = -z; i2 <= z; i2++) if (hyp(i2, j) < z && p.get(x + i2 | 0, y + j | 0)) { p.set(x + i2, y + j, R[6]); g.set(x + i2, y + j, alphaP(R[6], 235)); } } for (let x = 0; x < W; x += 3) if (Math.abs(x - cx) < 37 * k) g.set(x, by - 4 * k, alphaP(R[5], 160)); }
  else if (type === 'crystal') { g = new Pix(W, H); for (const [o, L, w, a] of [[0, 72, 8, 0], [-13, 52, 6.5, -.32], [14, 56, 7, .3], [-25, 34, 5, -.62], [26, 36, 5, .6], [6, 40, 5, .12]]) for (let t = 0; t < L * k; t++) { const f = t / (L * k), ww = (f > .82 ? (1 - f) / .18 : .6 + f * .5) * w * k; for (let i = -ww; i <= ww; i++) { const x = cx + o * .4 * k + Math.sin(a) * t + i, y = by - Math.cos(a) * t, c = R[i < -ww * .3 ? 6 : i > ww * .35 ? 2 : 4]; p.set(x, y, c); if (i < -ww * .6 || (f > .8 && i < 0)) g.set(x, y, alphaP(R[6], 170)); } } }
  else if (type === 'rust') { leafy([[cx - 16 * k, by - 34 * k, 15 * k], [cx + 17 * k, by - 30 * k, 14 * k], [cx, by - 48 * k, 17 * k]]); const M = RP('#8d93a0'); g = new Pix(W, H); for (const [x, h] of [[cx - 6 * k, 70], [cx + 9 * k, 62]]) { p.line(x, by - 30 * k, x, by - h * k, M[4]); g.disc(x, by - h * k, 1.2 * k, P32('#ff5a3a')); } }
  if (k > .5) p.outline(.5);
  return _crowns[key] = { p, c: p.canvas(), g: g ? g.canvas() : null, w: W, h: H };
}

/* ---------- small bitmap font for names and numbers drawn in the world ---------- */
const FONT = {}; 'A.##.#..######..##..#|B###.#..####.#..####.|C.####...#...#....###|D###.#..##..##..####.|E#####...###.#...####|F#####...###.#...#...|G.####...#.###..#.###|H#..##..######..##..#|I###..#...#...#..###.|J..##...#...##..#.##.|K#..##.#.##..#.#.#..#|L#...#...#...#...####|M#..#####.##.#..##..#|N#..###.##.###..##..#|O.##.#..##..##..#.##.|P###.#..####.#...#...|Q.##.#..##..##.#..#.#|R###.#..####.#.#.#..#|S.####....##....####.|T###..#...#...#...#..|U#..##..##..##..#.##.|V#..##..##..#.##..##.|W#..##..##.######..#.|X#..#.##..##..##.#..#|Y#..##..#.###...#.##.|Z####..#..#..#...####|0.##.#..##..##..#.##.|1.#..##...#...#..###.|2###....#.##.#...####|3###....#.##....####.|4#..##..#####...#...#|5#####...###....####.|6.##.#...###.#..#.##.|7####...#..#..#...#..|8.##.#..#.##.#..#.##.|9.##.#..#.###...#.##.|+.....#..###..#......|-........###.........|!.#...#...#.......#..|?###....#..#......#..|/...#..#..#..#...#...|%#..#..#..#..#..#..#.|:.....#........#.....|..............    .#..|\'.#...#..............'.split('|').forEach(s => { FONT[s[0]] = s.slice(1).padEnd(20, '.'); });
const _txt = new Map();
function textSprite(s, c, out = '#140e1a') {
  s = String(s).toUpperCase(); const k = s + c + out; let q = _txt.get(k); if (q) return q;
  const w = s.length * 5 + 1, p = new Pix(w, 7), C = P32(c), O = P32(out);
  for (let i = 0; i < s.length; i++) { const f = FONT[s[i]]; if (!f) continue; for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) if (f[y * 4 + x] === '#') p.set(i * 5 + 1 + x, y + 1, C); }
  const d = p.d.slice(); for (let y = 0; y < 7; y++) for (let x = 0; x < w; x++) if (!d[y * w + x] && ((x && d[y * w + x - 1]) || (x < w - 1 && d[y * w + x + 1]) || (y && d[(y - 1) * w + x]) || (y < 6 && d[(y + 1) * w + x]))) p.d[y * w + x] = O;
  q = p.canvas(); if (_txt.size > 900) _txt.clear(); _txt.set(k, q); return q;
}
const EMB = ['', '#ffffff', '#ff4a5a', '#ff9a3a', '#ffe25a', '#6fe06a', '#3fe6ff', '#4f7dff', '#b04dff', '#ff7fd0', '#241c2e'];
