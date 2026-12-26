'use strict';
/* The stick figure: a small skeleton that is posed fresh every drawn frame.
   - Legs follow the ground: a planted foot moves back exactly as fast as the body moves forward.
   - Every change of pose keeps its momentum. The gap between old and new pose is handed to a set of
     springs that let it die away, so nothing ever snaps.
   - The figure is flat but can turn: "yaw" spins it about its own axis, which is how it turns round. */

/* ---------- skins ---------- */
const HEADS = ['Solid', 'Ring', 'Block', 'Diamond', 'Hexagon', 'Drop', 'Star'];
const HATS = ['None', 'Headband', 'Cap', 'Horns', 'Cat ears', 'Antenna', 'Crown', 'Halo', 'Top hat', 'Mohawk', 'Sprout', 'Headphones', 'Wizard hat', 'Bow', 'Spiky hair', 'Ponytail', 'Straw hat', 'Fin'];
const BACKS = ['None', 'Scarf', 'Cape', 'Twin scarves', 'Tail', 'Wings', 'Ribbon', 'Backpack'];
const TRAILS = ['None', 'Afterglow', 'Sparks', 'Stars', 'Petals', 'Rainbow', 'Embers', 'Bubbles', 'Pixels'];
const PATS = ['Solid', 'Two-tone', 'Fade', 'Bands', 'Runner', 'Rainbow'];
const EMBLEMS = [
  '0000400000444400044444404444444404444440044444400044440000040000', '0000000000100100011111100111111000111100000110000000000000000000', '0003300000033000003333000333333003333330033333300033330000033000',
  '0000066000006600000660000066660000006600000660000066000006000000', '1000000111000011011001100011110000011000001111000110011011000011', '0002200000222200022222200222222002222220022222200022220000022000',
];
const Skin = {
  cur: null,
  blank() { return { name: '', c1: '#3fe6ff', c2: '#ff5a8a', w: 2, head: 0, hs: 2, legs: 2, body: 2, arms: 2, hat: 0, back: 1, trail: 1, pat: 0, core: 1, em: EMBLEMS[0].split('').map(Number) }; },
  random() { const h = rint(0, 359), s = this.blank(); return Object.assign(s, { c1: neonize(hsl(h, 1, .6)), c2: neonize(hsl((h + pick([40, 90, 150, 180, 210, 300])) % 360, 1, .62)), w: rint(1, 3), head: chance(.5) ? 0 : rint(0, 6), hs: rint(1, 3), legs: rint(1, 3), body: rint(1, 3), arms: rint(1, 3), hat: rint(0, HATS.length - 1), back: rint(0, BACKS.length - 1), trail: rint(0, TRAILS.length - 1), pat: rint(0, 5), core: chance(.8) ? 1 : 0, em: pick(EMBLEMS).split('').map(Number) }); },
  clean(s) {                                       // anything that comes from a save or another player goes through here
    const b = this.blank(), o = s && typeof s === 'object' ? s : {}, hx = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d, n = (v, m, d) => Number.isFinite(v) ? clamp(Math.round(v), 0, m) : d;
    return { name: String(o.name || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').slice(0, 16), c1: hx(o.c1, b.c1), c2: hx(o.c2, b.c2), w: n(o.w, 4, 2), head: n(o.head, HEADS.length - 1, 0), hs: n(o.hs, 4, 2), legs: n(o.legs, 4, 2), body: n(o.body, 4, 2), arms: n(o.arms, 4, 2), hat: n(o.hat, HATS.length - 1, 0), back: n(o.back, BACKS.length - 1, 0), trail: n(o.trail, TRAILS.length - 1, 0), pat: n(o.pat, PATS.length - 1, 0), core: n(o.core, 1, 1), em: Array.isArray(o.em) && o.em.length === 64 ? o.em.map(v => n(v, 10, 0)) : b.em };
  },
  load() { const s = Store.get('skin', null); this.cur = s ? this.clean(s) : null; return this.cur; },
  save(s) { this.cur = this.clean(s); Store.set('skin', this.cur); Acct.note(); },
};

/* ---------- pose channels ---------- */
const HX = 0, HY = 1, LN = 2, BD = 3, ND = 4, TW = 5, A1 = 6, E1 = 7, A2 = 8, E2 = 9, H1 = 10, K1 = 11, H2 = 12, K2 = 13, WP = 14, Q1 = 15, Q2 = 16, NCH = 17;
const POSE = o => { const t = new Float32Array(NCH); t[HY] = 12.7; for (const k in o) t[k] = o[k]; return t; };
/* speed: cycle length, share of the cycle a foot is planted, lift, hip height, bob, lean, arm swing, elbow, twist */
const GAIT = [
  [0, 20, .66, 1.6, 12.75, -.15, .0, .2, .22, .08], [45, 27, .6, 2.8, 12.6, -.35, .05, .46, .36, .2], [105, 42, .35, 6.2, 11.8, .85, .17, .86, 1.24, .42], [185, 72, .215, 9.6, 11.5, 1.25, .37, 1.14, 1.62, .55], [300, 106, .155, 10.6, 11.3, 1.35, .5, 1.24, 1.72, .62], [460, 158, .11, 11, 11.1, 1.4, .62, 1.3, 1.8, .66],
];
const WALK = 80, walkL = v => 40 * Math.pow(clamp(v / WALK, .1, 1.5), .58);
const _g = new Float32Array(10);
function gaitAt(v) { let i = 0; while (i < GAIT.length - 2 && v > GAIT[i + 1][0]) i++; const a = GAIT[i], b = GAIT[i + 1], t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1.3); for (let j = 0; j < 10; j++) _g[j] = lerp(a[j], b[j], t); return _g; }
const TUCK = POSE({ [HY]: 12, [LN]: .78, [BD]: 1.05, [ND]: .55, [A1]: 1.25, [E1]: .3, [A2]: 1.1, [E2]: .42, [H1]: 2.15, [K1]: 2.25, [H2]: 2.0, [K2]: 2.3, [WP]: .6, [Q1]: -.35, [Q2]: -.35 });
const LAYOUT = POSE({ [HY]: 12.4, [LN]: -.22, [BD]: -.62, [ND]: -.45, [A1]: 2.75, [E1]: .22, [A2]: 2.35, [E2]: .3, [H1]: -.42, [K1]: .5, [H2]: .02, [K2]: .62, [WP]: -1.6, [Q1]: -.7, [Q2]: -.7 });
const LAUNCH = POSE({ [HY]: 13.2, [LN]: -.1, [BD]: -.2, [ND]: -.3, [A1]: 2.6, [E1]: .3, [A2]: 2.3, [E2]: .35, [H1]: -.22, [K1]: .12, [H2]: .32, [K2]: .75, [WP]: -1.3, [Q1]: -.8, [Q2]: -.3 });
const OPEN = POSE({ [HY]: 12.6, [LN]: .12, [BD]: .05, [ND]: .22, [A1]: 1.62, [E1]: .7, [A2]: -1.2, [E2]: -.5, [H1]: .42, [K1]: .5, [H2]: -.12, [K2]: .34, [WP]: -.4 });

/* a strip of cloth: points with memory, tied at one end */
class Cloth {
  constructor(n, seg) { this.n = n; this.seg = seg; this.p = null; this.dt = 1 / 60; }
  step(ax, ay, dt, o) {
    if (dt <= 0) return; if (!this.p || hyp(this.p[0].x - ax, this.p[0].y - ay) > 120) { this.p = []; for (let i = 0; i < this.n; i++) this.p.push({ x: ax - i * .3, y: ay + i * this.seg, u: ax - i * .3, v: ay + i * this.seg }); }
    dt = Math.min(dt, 1 / 30); const P = this.p, r = dt / this.dt, dr = Math.exp(-dt * (o.drag || 5)); this.dt = dt;
    for (let i = 1; i < P.length; i++) { const q = P[i], f = i / P.length, vx = (q.x - q.u) * r * dr, vy = (q.y - q.v) * r * dr; q.u = q.x; q.v = q.y; q.x += vx + (o.wx * (.5 + f) + Math.sin(o.t * 7.2 - i * .85) * (o.fl || 34) * (.4 + f)) * dt * dt * 3.4; q.y += vy + ((o.g === undefined ? 210 : o.g) + Math.cos(o.t * 6.1 - i * .7) * (o.fl || 34) * 1.6 * f) * dt * dt * 2; }
    P[0].x = P[0].u = ax; P[0].y = P[0].v = ay;
    for (let k = 0; k < 4; k++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || .01, m = (d - this.seg) / d; if (i === 1) { b.x -= dx * m; b.y -= dy * m; } else { a.x += dx * m * .45; a.y += dy * m * .45; b.x -= dx * m * .55; b.y -= dy * m * .55; } }
  }
  move(dx, dy) { if (this.p) for (const q of this.p) { q.x += dx; q.y += dy; q.u += dx; q.v += dy; } }
}

const _j = () => ({ hip: [0, 0], mid: [0, 0], neck: [0, 0], head: [0, 0], ha: 0, s1: [0, 0], e1: [0, 0], w1: [0, 0], s2: [0, 0], e2: [0, 0], w2: [0, 0], p1: [0, 0], k1: [0, 0], f1: [0, 0], p2: [0, 0], k2: [0, 0], f2: [0, 0], t1: [0, 0], t2: [0, 0], wa: 0, cy: 1 });
class Rig {
  constructor(skin, o = {}) {
    this.t = rnd(20); this.k = o.k || 1; this.P = POSE({}); this.T = POSE({}); this.O = new Float32Array(NCH); this.V = new Float32Array(NCH); this.W = new Float32Array(NCH); this.key = ''; this.yaw = .3; this.dir = 1; this.phase = rnd(); this.flip = 1; this.fd = -1; this.rot = 0; this.v0 = 300; this.sq = 0; this.sv = 0; this.jid = 0; this.two = 0; this.idleT = rnd(5, 11); this.idleK = 0; this.idleP = 0; this.lean = 0; this.J = _j(); this.ghosts = []; this.arc = []; this.arcOn = 0; this.vx = 0; this.reveal = 1; this.rag = null; this.freeze = 0; this.spin = 0; this.recoil = 0; this.rv = 0; this.air = 0; this.stepOff = 0; this.lookN = 0; this.trail = []; this.setSkin(skin);
  }
  setSkin(s) {
    this.sk = s; const f = v => .84 + v * .08; this.legU = 6.6 * f(s.legs === undefined ? 2 : s.legs) * this.k; this.legL = 6.8 * f(s.legs === undefined ? 2 : s.legs) * this.k; this.tor = 9.5 * f(s.body === undefined ? 2 : s.body) * this.k; this.armU = 5.3 * f(s.arms === undefined ? 2 : s.arms) * this.k; this.armL = 5.5 * f(s.arms === undefined ? 2 : s.arms) * this.k; this.hr = [3.2, 3.7, 4.2, 4.8, 5.5][s.hs === undefined ? 2 : s.hs] * this.k; this.lw = [2, 2.5, 3, 3.5, 4.1][s.w === undefined ? 2 : s.w] * this.k; this.leg = this.legU + this.legL; this.hipK = this.leg / 13.4;
    this.cl = s.back === 1 ? [new Cloth(8, 2.5 * this.k)] : s.back === 2 ? [new Cloth(7, 2.7 * this.k)] : s.back === 3 ? [new Cloth(10, 2.5 * this.k), new Cloth(8, 2.4 * this.k)] : s.back === 4 ? [new Cloth(7, 2.2 * this.k)] : s.back === 6 ? [new Cloth(6, 1.9 * this.k), new Cloth(6, 1.7 * this.k)] : []; this.hc = s.hat === 1 ? [new Cloth(5, 1.7 * this.k), new Cloth(4, 1.7 * this.k)] : s.hat === 15 ? [new Cloth(6, 1.9 * this.k)] : [];
  }
  /* bend a leg so that the foot lands on (f forward, y above the ground) */
  leg_(T, i, f, y, pt = 0) { const U = this.legU, L = this.legL, dx = f * this.k - T[HX] * this.k, dy = T[HY] * this.hipK * this.k - y * this.k, d = clamp(hyp(dx, dy), Math.abs(U - L) + .5, (U + L) * .996), a = Math.atan2(dx, dy); T[H1 + i * 2] = a + Math.acos(clamp((U * U + d * d - L * L) / (2 * U * d), -1, 1)); T[K1 + i * 2] = Math.PI - Math.acos(clamp((U * U + L * L - d * d) / (2 * U * L), -1, 1)); T[Q1 + i] = pt - T[H1 + i * 2] + T[K1 + i * 2]; }
  /* bend an arm so that the hand reaches (f forward, y down) from its shoulder */
  arm_(T, i, f, y) { const U = this.armU / this.k, L = this.armL / this.k, d = clamp(hyp(f, y), .8, (U + L) * .996), a = Math.atan2(f, y); T[A1 + i * 2] = a - Math.acos(clamp((U * U + d * d - L * L) / (2 * U * d), -1, 1)); T[E1 + i * 2] = Math.PI - Math.acos(clamp((U * U + L * L - d * d) / (2 * U * L), -1, 1)); }
  /* walking: heel first, roll over the foot, push off the toes. Hips sink as the feet spread and rise as they pass. */
  cycle(v) { return lerp(walkL(v), gaitAt(v)[1], smooth(unlerp(96, 140, v))); }
  walk(T, v) {
    const p = this.phase, a = Math.sqrt(clamp(v / WALK, 0, 1.2)), Z = 4 * Math.PI, d = .5, l = 2.7, S = d * walkL(v) / this.hipK, xs = S * .37, c = Math.cos(TAU * (p + .02)), q = Math.cos(TAU * (p - .07));
    const foot = u => { const X = xs - S * u; if (u < .16) return [X, 0, .52 * a * (1 - u / .16)]; if (u < .5) return [X, 0, 0]; const b = 1.12 * a * Math.pow((u - .5) * 2, 1.5); return [X + l * (1 - Math.cos(b)), l * Math.sin(b), -b]; }, E = foot(1);
    T[HX] = .3 * a * Math.sin(Z * (p + .06)); T[HY] = lerp(12.7, 12.25 - .72 * Math.cos(Z * (p - .07)), a); T[LN] = .05 * a + .02 * Math.sin(Z * p); T[BD] = .03 - .025 * a * Math.cos(Z * p); T[ND] = -.05 + .04 * a * Math.sin(Z * p + 1); T[TW] = .34 * a * c; T[A1] = .05 - .6 * a * c; T[E1] = .36 - .3 * a * q; T[A2] = .05 + .6 * a * c; T[E2] = .36 + .3 * a * q; T[WP] = .35;
    for (let i = 0; i < 2; i++) { const s = mod(p + i * .5, 1); let f; if (s < d) f = foot(s / d); else { const w = (s - d) / (1 - d), w2 = w * w, w3 = w2 * w, h = 2 * w3 - 3 * w2 + 1, m = -S / d * (1 - d) * .45; f = [E[0] * h + (w3 - 2 * w2 + w) * m + xs * (1 - h) + (w3 - w2) * m, E[1] * h + 1.9 * a * Math.pow(Math.sin(Math.PI * w), 1.15) * (1 - .4 * w), lerp(E[2], .52 * a, smooth(Math.min(1, w * 1.25)))]; } this.leg_(T, i, f[0] + .3, f[1], f[2]); }
  }
  gait(T, v, low) {
    const G = gaitAt(v), d = G[2], S = d * G[1] / this.hipK, p = this.phase, c = Math.cos(TAU * (p + .04)), H = G[4] - low; T[HY] = H - G[5] * Math.cos(4 * Math.PI * (p - d / 2)); T[HX] = 0; T[LN] = G[6] + low * .09 + .025 * Math.sin(4 * Math.PI * p); T[BD] = .06 + G[6] * .3 + low * .05; T[ND] = -G[6] * .62 - low * .08 + .03 * Math.sin(4 * Math.PI * p + 1);
    T[TW] = G[9] * c; T[A1] = -.08 - G[7] * c; T[E1] = G[8] - .42 * G[7] * c; T[A2] = -.08 + G[7] * c; T[E2] = G[8] + .42 * G[7] * c; T[WP] = .35;
    for (let i = 0; i < 2; i++) { const s = mod(p + i * .5, 1); let x, y, q; if (s < d) { const u = s / d, b = u < .45 ? 0 : .95 * Math.pow((u - .45) / .55, 1.5); x = S * (.5 - u) + 2.7 * (1 - Math.cos(b)); y = 2.7 * Math.sin(b); q = -b; } else { const u = (s - d) / (1 - d), m = -S / d * (1 - d) * .4, u2 = u * u, u3 = u2 * u, h = 2 * u3 - 3 * u2 + 1; x = (1.13 - S * .5) * h + (u3 - 2 * u2 + u) * m + S * .5 * (1 - h) + (u3 - u2) * m; y = 2.2 * h + G[3] * .92 * (4.2 * u * (1 - u) * (1 - u) + .52 * Math.sin(Math.PI * u)); q = lerp(-.95, .12, smooth(Math.min(1, u * 1.15))); } this.leg_(T, i, x + .4 - G[6] * 2.4, y, q); }
  }
  mixIn(T, Q, w) { for (let i = 0; i < NCH; i++) T[i] += (Q[i] - T[i]) * w; }

  /* the pose this moment asks for */
  target(S, dt) {
    const T = this.T, t = this.t, v = Math.abs(S.vx), st = S.st, sn = Math.sin(t * 1.9);
    if (st === 'ground' && v > 7) { if (S.crouch) this.gait(T, v, 3.4); else { const k = smooth(unlerp(96, 140, v)); if (k >= 1) this.gait(T, v, 0); else { this.walk(T, v); if (k > 0) { const G = this.G2 || (this.G2 = new Float32Array(NCH)); this.gait(G, v, 0); this.mixIn(T, G, k); } } } }
    else if (st === 'ground') {
      if (S.crouch) { T.set(POSE_CROUCH); T[HY] += sn * .12; this.leg_(T, 0, 3.6, 0); this.leg_(T, 1, -3.0, 0); }
      else {
        T[HX] = Math.sin(t * .6) * .25; T[HY] = 12.62 + sn * .2; T[LN] = .015 + sn * .012; T[BD] = .05 - sn * .035; T[ND] = noise1(t * .35, 3) * .16; T[TW] = .1; T[A1] = .3 + sn * .05; T[E1] = .42 + sn * .05; T[A2] = -.42 - sn * .05; T[E2] = .34 + sn * .03; T[WP] = .4; this.leg_(T, 0, 3.0, 0); this.leg_(T, 1, -2.9, 0); this.idle(T, dt, S);
      }
    }
    else if (st === 'air') {
      const p = this.flip, fall = clamp(S.vy / 420, 0, 1), h = S.hold || 0;
      if (p < 1) { const a = smooth(unlerp(.02, .3, p)), b = smooth(unlerp(.62, .98, p)); T.set(LAUNCH); this.mixIn(T, TUCK, a * (1 - h * .85)); this.mixIn(T, LAYOUT, a * h * .85); this.mixIn(T, OPEN, b); }
      else { T.set(OPEN); T[A1] = 1.45 + fall * .95 + Math.sin(t * 13) * .13 * fall; T[A2] = -1.0 - fall * 1.15 + Math.cos(t * 12) * .13 * fall; T[E1] = .75 - fall * .35; T[E2] = -.55 + fall * .2; T[H1] = .55 + Math.sin(t * 7) * .08; T[K1] = .85 - fall * .2; T[H2] = -.08 + Math.cos(t * 6.4) * .1; T[K2] = .55; T[LN] = .08 + clamp(S.vx * S.face / 500, -.3, .35); if (S.vy < 0) { T[A1] = 2.15; T[E1] = .5; T[A2] = -.8; T[E2] = -.2; T[K1] = 1.2; } }
    }
    else if (st === 'dash') { const u = clamp(S.stT / .17, 0, 1); T.set(DASH); T[A1] = -1.5 + u * .25; T[A2] = 1.9 - u * .4; if (S.dashY < 0) T[LN] = .3; }
    else if (st === 'roll') { const u = clamp(S.stT / S.stD, 0, 1); T.set(BALL); this.mixIn(T, POSE_CROUCH, smooth(unlerp(.76, 1, u)) * .9); }
    else if (st === 'slide') { T.set(SLIDE); T[LN] += Math.sin(t * 24) * .015; T[A1] = 1.0 + Math.sin(t * 9) * .06; }
    else if (st === 'dodge') { const u = clamp(S.stT / .36, 0, 1); T.set(BACK1); T[A2] += Math.sin(t * 20) * .05; const G = this.G2 || (this.G2 = new Float32Array(NCH)); G.set(BACK2); this.leg_(G, 0, 8.2 - u * 2, 0, .35 * (1 - u)); this.leg_(G, 1, -5.2, 0); this.mixIn(T, G, smooth(unlerp(.4, .66, u))); }
    else if (st === 'wall') { T.set(CLING); T[K1] += Math.sin(t * 8) * .05; }
    else if (st === 'climb') { const c = Math.sin(this.phase * TAU); T[HX] = 0; T[HY] = 12; T[LN] = .06 + c * .05; T[BD] = 0; T[ND] = -.35; T[TW] = c * .3; T[A1] = 2.55 + c * .42; T[E1] = .5 - c * .3; T[A2] = 2.55 - c * .42; T[E2] = .5 + c * .3; T[H1] = .95 - c * .5; T[K1] = 1.35 - c * .4; T[H2] = .95 + c * .5; T[K2] = 1.35 + c * .4; T[WP] = 1.4; }
    else if (st === 'swim') {
      const m = this.swm = damp(this.swm || 0, clamp(hyp(S.vx, S.vy) / 70, 0, 1), 7, dt), ph = this.phase * TAU, k = Math.sin(t * 5.5); T[HX] = 0; T[HY] = 11; T[LN] = lerp(.1, 1.18 - clamp(S.vy / 160, -.7, .8), m); T[BD] = lerp(.05, -.15, m); T[ND] = lerp(0, -.75, m); T[TW] = Math.sin(ph) * .5 * m; T[WP] = 1.2;
      const c1 = lerp(1.1 + k * .4, 2.9 - mod(ph, TAU), m), c2 = lerp(-.9 - k * .4, 2.9 - mod(ph + Math.PI, TAU), m); T[A1] = c1; T[E1] = lerp(.3, .35 + .4 * Math.max(0, Math.sin(ph)), m); T[A2] = c2; T[E2] = lerp(.1, .35 + .4 * Math.max(0, -Math.sin(ph)), m); T[H1] = lerp(.3 + k * .3, -.95 + Math.sin(ph * 2.5) * .34, m); T[K1] = lerp(.6, .3 - Math.sin(ph * 2.5) * .22, m); T[H2] = lerp(.1 - k * .3, -.95 - Math.sin(ph * 2.5) * .34, m); T[K2] = lerp(.6, .3 + Math.sin(ph * 2.5) * .22, m);
    }
    else if (st === 'fly') { const f = clamp(S.vx * S.face / 300, -1, 1), n = noise1(t * 1.7, 5) * .16; T[HX] = 0; T[HY] = 12.4; T[LN] = .06 + f * .62; T[BD] = -.1 - f * .12; T[ND] = -.1 - f * .5; T[TW] = .15; T[A1] = .35 - f * 1.1 + n; T[E1] = .5; T[A2] = -.45 - f * .7 - n; T[E2] = .4; T[H1] = .12 - f * 1.0 + n; T[K1] = .5 + n; T[H2] = -.3 - f * .85 - n; T[K2] = .35 - n; T[WP] = .8; }
    else if (st === 'hook') { const n = Math.sin(t * 6) * .12; T.set(OPEN); T[HY] = 12.6; T[LN] = clamp(S.vx * S.face / 600, -.4, .7); T[H1] = -.3 + n; T[K1] = .7; T[H2] = -.65 - n; T[K2] = .3; const a = this.toLocal(S.hookA); T[A1] = Math.PI / 2 - a; T[E1] = .04; T[A2] = -.5 - n; T[E2] = .4; }
    else if (st === 'sit') { T.set(SIT); T[HY] = S.seat || 6.6; T[BD] = .06 - sn * .03; T[ND] = noise1(t * .3, 4) * .14 - .04; }
    else if (st === 'ledge') { const a = Math.sin(t * 1.35), b = Math.sin(t * 1.35 + 2.1); T.set(SIT); T[HY] = .6; T[LN] = -.17 + sn * .012; T[BD] = .1 - sn * .035; T[ND] = -.2 + noise1(t * .22, 4) * .2; T[A1] = -.62; T[E1] = .12; T[A2] = -.78; T[E2] = .1; T[H1] = 1.32 + a * .07; T[K1] = 1.35 + a * .34; T[H2] = 1.24 + b * .06; T[K2] = 1.3 + b * .36; }
    else if (st === 'sleep') { T.set(POSE({ [HY]: 3, [LN]: 0, [BD]: .05 - sn * .03, [A1]: .3, [E1]: .9, [A2]: .1, [E2]: 1.1, [H1]: .1, [K1]: .1, [H2]: .35, [K2]: .7 })); }
    if (S.emote && st === 'ground' && v < 7) this.emote(T, S.emote, S.emoteT || 0);
    this.action(T, S); return T;
  }
  idle(T, dt, S) {
    if (S.busy) { this.idleP = 0; this.idleT = rnd(6, 12); return; } this.idleT -= dt; if (this.idleT < 0) { if (!this.idleP) this.idleK = rint(0, 4); this.idleP += dt / 2.2; if (this.idleP >= 1) { this.idleP = 0; this.idleT = rnd(6, 14); } }
    const p = this.idleP; if (!p) return; const k = smooth(Math.min(p, 1 - p) * 4), q = p * 2.2;
    if (this.idleK === 0) { T[A1] = lerp(T[A1], 2.9, k); T[E1] = lerp(T[E1], .25, k); T[A2] = lerp(T[A2], 2.75, k); T[E2] = lerp(T[E2], .3, k); T[BD] -= .3 * k; T[ND] -= .25 * k; T[HY] += .35 * k; }        // stretch
    else if (this.idleK === 1) { T[ND] += Math.sin(q * 3) * .34 * k; T[TW] += Math.sin(q * 3) * .5 * k; T[A1] = lerp(T[A1], 1.9, k); T[E1] = lerp(T[E1], 1.65, k); }                                       // shade the eyes, look around
    else if (this.idleK === 2) { const b = Math.abs(Math.sin(q * 7)); T[HY] += (b * 1.1 - .5) * k; T[A1] = lerp(T[A1], 1.05 + Math.sin(q * 14) * .25, k); T[E1] = lerp(T[E1], 1.7, k); T[A2] = lerp(T[A2], .9 - Math.sin(q * 14) * .25, k); T[E2] = lerp(T[E2], 1.8, k); this.leg_(T, 0, 3, 0); this.leg_(T, 1, -2.9, 0); }   // bounce, guard up
    else if (this.idleK === 3) { this.leg_(T, 0, 3 + Math.max(0, Math.sin(q * 4)) * 3.4 * k, Math.max(0, Math.sin(q * 4)) * 1.7 * k); T[LN] -= .05 * k; }                                                       // kick at a pebble
    else { T[A1] = lerp(T[A1], .95, k); T[E1] = lerp(T[E1], 2.3 + Math.sin(q * 11) * .12, k); T[ND] += .14 * k; }                                                                                          // scratch the head
  }
  emote(T, k, q) {
    const s = Math.sin, u = smooth(q * 4); if (k === 'wave') { T[A1] = lerp(T[A1], 2.1 + s(q * 11) * .1, u); T[E1] = lerp(T[E1], .55 + s(q * 11) * .48, u); T[LN] -= .05; }
    else if (k === 'dance') { const b = q * 7.6, h = s(b); T[HX] = h * 1.7; T[HY] = 11.6 - Math.abs(s(b)) * 1.5; T[LN] = -h * .14; T[TW] = s(b) * .9; T[A1] = 1.5 + s(b) * 1.0; T[E1] = 1.3 + s(b + 1) * .5; T[A2] = 1.5 - s(b) * 1.0; T[E2] = 1.3 - s(b + 1) * .5; T[ND] = s(b * 2) * .16; this.leg_(T, 0, 3.4, Math.max(0, s(b)) * 1.6); this.leg_(T, 1, -3.4, Math.max(0, -s(b)) * 1.6); }
    else if (k === 'groove') { const b = q * 6, st = Math.floor(b / Math.PI) & 1; T[HY] = 11.4 - Math.abs(s(b)) * 1.6; T[LN] = s(b) * .12; T[A1] = st ? 2.7 : .3; T[E1] = st ? .2 : 1.4; T[A2] = st ? .3 : 2.6; T[E2] = st ? 1.4 : .2; T[TW] = s(b) * .5; this.leg_(T, 0, 3.6, 0); this.leg_(T, 1, -3.6, 0); }
    else if (k === 'flex') { T[A1] = 1.75; T[E1] = 1.75 + s(q * 5) * .16; T[A2] = -1.75; T[E2] = -1.8 - s(q * 5) * .16; T[BD] = -.18; T[ND] = -.1; }
    else if (k === 'cheer') { const b = Math.abs(s(q * 8)); T[HY] = 12.2 + b * 1.2 - .6; T[A1] = 2.7 + s(q * 16) * .15; T[E1] = .2; T[A2] = -2.7 + s(q * 16) * .15; T[E2] = -.1; T[ND] = -.25; }
    else if (k === 'bow') { const b = Math.sin(clamp(q / 1.6, 0, 1) * Math.PI); T[LN] = b * 1.15; T[ND] = b * .4; T[A1] = .2 + b * .8; T[E1] = 1.4 * b; T[A2] = -.4 * b; T[HX] = -b * 1.6; this.leg_(T, 0, 2.4, 0); this.leg_(T, 1, -2.4, 0); }
    else if (k === 'zen') { T[HY] = 7.4 + s(q * 1.8) * .8; T[HX] = 0; T[LN] = 0; T[H1] = 1.55; T[K1] = 2.35; T[H2] = 1.2; T[K2] = 2.5; T[A1] = .7; T[E1] = .5; T[A2] = .35; T[E2] = .7; T[ND] = .1; }
  }
  /* world direction -> direction in the figure's own frame (0 = straight ahead, + = down) */
  toLocal(a) { const r = this.rotS || 0, x = Math.cos(a - r), y = Math.sin(a - r); return Math.atan2(y, x * this.dir); }
  toWorld(l) { return Math.atan2(Math.sin(l), Math.cos(l) * this.dir) + (this.rotS || 0); }

  /* what the arms and upper body are busy with */
  action(T, S) {
    const A = S.act, hold = S.hold2; this.wantTwo = 0; this.grip = 0; const leaned = T[LN];
    if (!A) {
      if (S.aiming) { const l = this.toLocal(S.aim); this.gunPose(T, l, S); return; }
      if (!hold || S.st === 'roll' || S.st === 'swim' || S.st === 'climb') return; const mv = Math.abs(S.vx);
      if (hold === 'big') { T[A1] = lerp(T[A1], .95, .85); T[E1] = lerp(T[E1], 1.75, .9); T[WP] = -2.25 + T[LN] * .5 + Math.sin(this.phase * 2 * TAU) * .05 * clamp(mv / 100, 0, 1); }
      else if (hold === 'gun') { T[WP] = .62 + T[E1] * .1; T[A1] = lerp(T[A1], .35, .7); T[E1] = lerp(T[E1], .75, .7); }
      else if (hold === 'item') { T[A1] = lerp(T[A1], .5, .75); T[E1] = lerp(T[E1], 1.15, .75); T[WP] = 0; }
      else if (hold === 'fists') { if (S.st === 'ground' && S.fight) { T[A1] = .85; T[E1] = 1.75; T[A2] = .55; T[E2] = 1.95; T[LN] += .08; } }
      else T[WP] = S.st === 'air' ? T[WP] : lerp(-.62, 2.5, smooth(unlerp(60, 170, mv))) + T[A1] * -.35;
      return;
    }
    const p = A.p, l = this.toLocal(A.dir), n = A.n || 0; let sig = 0, wa = 0, reach = 1;
    const windup = smooth(p / .2), hit = easeInOut(unlerp(.16, .52, p)), after = smooth(unlerp(.5, 1, p));
    switch (A.k) {
      case 'swing': case 'tool': {
        const big = A.big ? 1 : 0; let a0 = -2.25, a1 = 1.05; if (A.k === 'tool') { a0 = -1.55; a1 = .5; } else if (n % 3 === 1) { a0 = 1.25; a1 = -1.95; } else if (n % 3 === 2) { a0 = -2.7; a1 = 1.35; }
        sig = l + lerp(a0, a1, hit) + (n % 3 === 1 ? .12 : -.12) * (windup - 1) + after * (n % 3 === 1 ? -.12 : .12); wa = sig + (n % 3 === 1 ? -1 : 1) * lerp(-.95, .32, smooth(unlerp(.12, .56, p))); reach = lerp(.72, .97, Math.sin(clamp(hit, 0, 1) * Math.PI) * .6 + .4);
        T[TW] = lerp(-.7, .8, hit) * (n % 3 === 1 ? -1 : 1); T[LN] = leaned * .6 + lerp(-.16, .3, hit) + big * .06; T[BD] += lerp(-.12, .2, hit); if (S.st === 'ground' && Math.abs(S.vx) < 40) { T[HX] = lerp(-1.2, 2.0, hit); T[HY] = 12.1 - Math.sin(hit * Math.PI) * 1.4 - big * .6; this.leg_(T, 0, 5.2, 0); this.leg_(T, 1, -4.4, 0); }
        this.wantTwo = A.big || A.k === 'tool' ? 1 : 0; if (!this.wantTwo) { T[A2] = lerp(.6, -1.0, hit); T[E2] = .8; } break;
      }
      case 'thrust': { const k = p < .22 ? -easeOut(p / .22) * .45 : lerp(-.45, 1, easeOut(unlerp(.22, .46, p))) * (1 - after * .55); sig = l; wa = l; reach = clamp(.5 + k * .5, .18, .99); T[TW] = lerp(-.5, .75, clamp(k, 0, 1)); T[LN] = leaned * .6 + k * .3; if (S.st === 'ground' && Math.abs(S.vx) < 40) { T[HX] = k * 2.6; T[HY] = 11.5; this.leg_(T, 0, 3 + clamp(k, 0, 1) * 4, 0); this.leg_(T, 1, -5.2, 0); } this.wantTwo = 1; break; }
      case 'slam': { const h = easeIn(unlerp(.26, .56, p)); sig = l * .4 + lerp(-2.55 - .25 * windup, 1.0, h); wa = sig + lerp(-.75, .22, h); reach = .9; T[LN] = leaned * .5 + lerp(-.34, .62, h); T[BD] += lerp(-.35, .45, h); T[TW] = lerp(-.3, .4, h); if (S.st === 'ground') { T[HX] = lerp(-1.5, 2.4, h); T[HY] = lerp(12.8, 9.4, h) + after * 2; this.leg_(T, 0, 5.4, 0); this.leg_(T, 1, -4.8, 0); } this.wantTwo = 1; break; }
      case 'spin': { const h = easeInOut(unlerp(.12, .78, p)); sig = l - .9 + h * TAU * 1.02; wa = sig + lerp(-.5, .5, h); reach = .95; T[TW] = Math.sin(h * TAU) * .8; T[LN] = leaned * .5 + Math.cos(sig) * .22; T[BD] = Math.sin(sig) * .2; if (S.st === 'ground' && Math.abs(S.vx) < 40) { T[HY] = 10.8; this.leg_(T, 0, 4.8, 0); this.leg_(T, 1, -4.8, 0); } this.wantTwo = 1; break; }
      case 'punch': {
        const k = p < .2 ? -easeOut(p / .2) : p < .46 ? lerp(-1, 1, easeOut((p - .2) / .26)) : 1 - after * .85, arm = n % 2, up = n % 4 === 3, e = clamp(k, 0, 1); const dir = up ? l - .75 * e + .5 * (1 - e) : l; const R0 = lerp(3.6, 10.6, clamp(k * .5 + .5, 0, 1)); this.arm_(T, arm, Math.cos(dir) * R0 + (k < 0 ? -1.2 : 0), Math.sin(dir) * R0 + (up ? lerp(2.4, -1, e) : 0)); T[TW] = (arm ? -1 : 1) * k * 1.15; T[LN] = leaned * .7 + k * .27; T[HX] = T[HX] + e * 3.6 - (k < 0 ? .8 : 0); this.arm_(T, 1 - arm, 2.7 - e, 1.3 - e * .3);
        if (S.st === 'ground' && Math.abs(S.vx) < 40) { T[HY] = 11.9 + (up ? e * .8 : -e * .5); this.leg_(T, 0, 3.8 + e * 3.4, 0); this.leg_(T, 1, -4.6, 0); } this.fistK = e; T[WP] = dir; return;
      }
      case 'kick': {
        const k = p < .24 ? 0 : p < .5 ? easeOut((p - .24) / .26) : 1 - after, c = smooth(p / .24) * (1 - after * .7), high = clamp(l, -1, .9), a = Math.PI / 2 - high; if (S.st === 'ground' || S.st === 'air') { T[LN] = lerp(T[LN], -.62 + high * .3, c); T[BD] = -.1; T[ND] = .3 * c; T[HX] = 1.2 * k; T[A1] = lerp(T[A1], -1.0, c); T[E1] = .5; T[A2] = lerp(T[A2], 1.5, c); T[E2] = .9; }
        T[H1] = lerp(lerp(T[H1], 1.75, c), a + .06, k); T[K1] = lerp(lerp(T[K1], 2.1, c), .03, k); if (S.st === 'air') { T[H2] = lerp(T[H2], 1.1, c); T[K2] = lerp(T[K2], 2.2, c); } else if (S.st === 'ground') { T[HY] = 12.4; this.leg_(T, 1, -.4, 0); } return;
      }
      /* the sword is drawn back, the free hand points at whoever is next, everything holds its breath */
      case 'draw': { const u = smooth(A.p * 60 / .22), q = Math.sin(this.t * 46) * .035, gd = S.st === 'ground'; sig = lerp(l, 2.5, u) + q; wa = sig + .5; reach = .8; T[LN] = lerp(leaned, gd ? .46 : .3, u); T[BD] = .16 * u; T[ND] = clamp(l * .4, -.5, .4) - .3 * u; T[TW] = -.75 * u; T[A2] = Math.PI / 2 - l; T[E2] = .18; if (gd) { T[HX] = -1.6 * u; T[HY] = lerp(12, 8.8, u) + q * 3; this.leg_(T, 0, 6.6, 0); this.leg_(T, 1, -6.4, 0); } else { T[H1] = lerp(T[H1], 1.5, u); T[K1] = lerp(T[K1], 2.0, u); T[H2] = lerp(T[H2], -.35, u); T[K2] = lerp(T[K2], 1.5, u); } break; }
      /* and after the last cut the blade comes to rest */
      case 'sheath': { const u = smooth(p / .3); sig = lerp(-.2, .85, u); wa = sig - .5 + u * .3; reach = .95; T[LN] = lerp(.5, .24, u); T[TW] = .7; T[ND] = .2 * u; T[A2] = -1.35; T[E2] = -.3; if (S.st === 'ground') { T[HY] = 9.6; this.leg_(T, 0, 6.2, 0); this.leg_(T, 1, -5.6, 0); } else { T[H1] = 1.2; T[K1] = 1.7; T[H2] = -.6; T[K2] = 1.0; } break; }
      case 'eat': { this.arm_(T, 0, 3.7, -4.4 + Math.sin(p * 40) * .5); T[ND] += .1 + Math.sin(p * 40) * .06; T[WP] = 0; return; }
      case 'throw': case 'place': { const h = easeOut(unlerp(.05, .5, p)); sig = l + lerp(-1.1, .1, h); T[A1] = Math.PI / 2 - sig; T[E1] = lerp(.9, .1, h); T[TW] = lerp(-.4, .5, h); T[WP] = 0; return; }
      case 'shoot': this.gunPose(T, l, S); return;
      default: return;
    }
    T[WP] = wa; this.arm_(T, 0, Math.cos(sig) * 10.6 * reach, Math.sin(sig) * 10.6 * reach);
  }
  gunPose(T, l, S) { const rc = this.recoil, R0 = 7.4 - rc * 2.6, l2 = l - rc * .22; this.arm_(T, 0, Math.cos(l2) * R0, Math.sin(l2) * R0 + 1.2); T[WP] = l2; this.wantTwo = 1; T[TW] = .55; T[LN] = T[LN] * .7 - rc * .09 + (Math.abs(S.vx) < 20 && S.st === 'ground' ? .05 : 0); T[ND] = clamp(l * .45, -.6, .5) - T[LN] * .5; }

  /* ---- per frame ---- */
  update(S, dt) {
    dt = Math.min(dt, .05); for (let n = dt > .022 ? 3 : 1, i = n, h = dt / n; i--;) { this.recoil += this.rv * h; this.rv += (-this.recoil * 420 - this.rv * 30) * h; } if (this.freeze > 0) { this.freeze -= dt; dt *= .06; } this.t += dt; if (this.rag) { this.ragStep(dt); return; } this.S = S; const P = this.P, O = this.O, V = this.V;
    /* turning round: the whole figure swings about its own axis */
    this.dir = S.face; const spin = S.act && S.act.spin ? easeInOut(S.act.p) * TAU : 0, want = S.face > 0 ? .3 : Math.PI - .3; this.yaw = dampAng(this.yaw, want, 15, dt); this.spinA = spin * S.face;
    /* steps */
    const v = Math.abs(S.vx), fw = S.vx * S.face >= 0 ? 1 : -1; if (S.st === 'ground' && v > 7) this.phase = mod(this.phase + fw * v * dt / ((S.crouch ? gaitAt(v)[1] : this.cycle(v)) * this.k), 1); else if (S.st === 'climb') this.phase = mod(this.phase + S.vy * dt / 34, 1); else if (S.st === 'swim') this.phase = mod(this.phase + (.35 + hyp(S.vx, S.vy) / 90) * dt, 1); else if (S.st === 'ground') this.phase = mod(this.phase, 1);
    /* flips: tied to how fast he rises and falls, so a long jump turns slowly and a hop turns quickly */
    if (S.jid !== this.jid) { this.jid = S.jid; if (S.jk !== 'none') { this.flip = 0; this.fd = S.jk === 'front' ? 1 : -1; this.fr = S.face; this.v0 = Math.max(150, -S.vy); this.spinJ = S.jk === 'twist' ? 1 : 0; } }
    if (this.flip < 1) { let q; if (S.st === 'air') { q = smooth(unlerp(.03, .84, (S.vy + this.v0) / (2 * this.v0))); } else q = 1; this.flip = Math.min(1, Math.max(this.flip, Math.min(q, this.flip + dt * (S.st === 'air' ? 3.1 : 5.2)))); if (this.flip > .9995) this.flip = 1; }
    let rot = this.flip < 1 ? this.fd * this.flip * TAU * this.fr : 0; if (S.st === 'roll') { const u = clamp(S.stT / S.stD, 0, 1); rot += S.face * (u * .45 + smooth(Math.min(1, u * 1.08)) * .55) * TAU * (S.turns || 1); } if (S.st === 'sleep') rot -= S.face * Math.PI / 2; if (S.st === 'dodge') rot -= S.face * .17 * Math.sin(Math.PI * clamp(S.stT / .24, 0, 1)); this.rotS = rot;
    /* landing */
    if (S.land) { this.sv += clamp(S.land * .85, 40, 420); S.land = 0; } for (let n = dt > .022 ? 3 : 1, i = n, h = dt / n; i--;) { this.sv += (-this.sq * 520 - this.sv * 31) * h; this.sq = clamp(this.sq + this.sv * h, -2, 7.6); } this.stepOff = damp(this.stepOff, 0, 17, dt);
    const T = this.target(S, dt); if (this.sq !== 0 && S.st === 'ground') { const sq = this.sq * (S.crouch ? .4 : 1), f1 = this.footOf(T, 0), f2 = this.footOf(T, 1); T[HY] -= sq; T[LN] += sq * .055; T[BD] += sq * .03; T[ND] -= sq * .03; if (!S.act) { T[A1] -= sq * .1; T[A2] -= sq * .13; } this.leg_(T, 0, f1[0], f1[1]); this.leg_(T, 1, f2[0], f2[1]); }
    /* momentum between poses */
    const key = S.st + (S.crouch ? 'c' : '') + (S.st === 'ground' ? (v > 7 ? 'm' : 's') : '') + (S.act ? S.act.k + S.act.id : S.aiming ? 'aim' : S.hold2 || '') + (S.emote || ''); if (key !== this.key) { this.key = key; for (let i = 0; i < NCH; i++) { let d = P[i] - T[i]; if (i > 5) d = angDiff(0, d); O[i] = d; V[i] = clamp(this.W[i], -40, 40) * .38; } }
    const w = S.act ? 30 : S.st === 'dash' || S.st === 'dodge' ? 26 : S.st === 'roll' ? 22 : 17; for (let i = 0; i < NCH; i++) { const e = Math.exp(-w * dt), j = (V[i] + w * O[i]) * dt; V[i] = (V[i] - w * j) * e; O[i] = (O[i] + j) * e; const n = T[i] + O[i]; if (dt > 0) this.W[i] = lerp(this.W[i], (i > 5 ? angDiff(P[i], n) : n - P[i]) / dt, .6); P[i] = n; }
    this.two = damp(this.two, this.wantTwo, 22, dt); this.solve(S); this.after(S, dt); if (this.arm) this.sway(S, dt);
  }
  footOf(T, i) { const h = T[H1 + i * 2], k = T[K1 + i * 2]; return [T[HX] + (Math.sin(h) * this.legU + Math.sin(h - k) * this.legL) / this.k, T[HY] * this.hipK - (Math.cos(h) * this.legU + Math.cos(h - k) * this.legL) / this.k]; }
  hurt(dx) { this.V[LN] += dx * this.dir * 7; this.V[ND] += dx * this.dir * 9; this.V[A1] += rnd(-6, 6); this.V[A2] += rnd(-6, 6); this.O[HX] += dx * this.dir * 1.6; }

  /* pose -> joints in the world */
  solve(S) {
    const P = this.P, J = this.J, k = this.k, yaw = this.yaw + this.spinA, cy = Math.cos(yaw), sy = -Math.sin(yaw), ys = yaw + P[TW], yh = yaw - P[TW] * .5, cs = Math.cos(ys), ch = Math.cos(yh), zs = 2.1 * k, zh = 1.1 * k; J.cy = cy;
    const X = S.x, Y = S.y + this.stepOff, hx = X + P[HX] * k * cy, hy = Y - P[HY] * this.hipK * k, l1 = P[LN], l2 = P[LN] + P[BD], h = this.tor / 2; const put = (o, x, y) => { o[0] = x; o[1] = y; };
    put(J.hip, hx, hy); put(J.mid, hx + Math.sin(l1) * h * cy, hy - Math.cos(l1) * h); put(J.neck, J.mid[0] + Math.sin(l2) * h * cy, J.mid[1] - Math.cos(l2) * h); const na = l2 * .75 + P[ND], hd = this.hr + this.lw * .18; put(J.head, J.neck[0] + Math.sin(na) * hd * cy, J.neck[1] - Math.cos(na) * hd); J.ha = na;
    const sx = J.neck[0] - Math.sin(l2) * 1.3 * k * cy, syy = J.neck[1] + Math.cos(l2) * 1.3 * k; const s1 = -Math.sin(ys) * zs, h1 = -Math.sin(yh) * zh;
    put(J.s1, sx + s1, syy); put(J.s2, sx - s1, syy); put(J.p1, hx + h1, hy); put(J.p2, hx - h1, hy);
    const limb = (o, e, q, a, b, U, L, c) => { e[0] = o[0] + Math.sin(a) * U * c; e[1] = o[1] + Math.cos(a) * U; q[0] = e[0] + Math.sin(b) * L * c; q[1] = e[1] + Math.cos(b) * L; };
    limb(J.s1, J.e1, J.w1, P[A1], P[A1] + P[E1], this.armU, this.armL, cy); limb(J.s2, J.e2, J.w2, P[A2], P[A2] + P[E2], this.armU, this.armL, cy); limb(J.p1, J.k1, J.f1, P[H1], P[H1] - P[K1], this.legU, this.legL, cy); limb(J.p2, J.k2, J.f2, P[H2], P[H2] - P[K2], this.legU, this.legL, cy); const fx = 2.7 * k * (Math.abs(cy) < .45 ? .45 * (cy < 0 ? -1 : 1) : cy); for (const i of [0, 1]) { const q = P[H1 + i * 2] - P[K1 + i * 2] + P[Q1 + i], F = i ? J.f2 : J.f1; put(i ? J.t2 : J.t1, F[0] + Math.cos(q) * fx, F[1] - Math.sin(q) * 2.7 * k); }
    /* the second hand goes to the shaft */
    const wl = P[WP]; if (this.two > .01) { const o = S.hold2 === 'gun' || S.aiming ? 5.4 : S.hold2 === 'big' || S.act && S.act.big ? 5.2 : -3.6, gx = J.w1[0] + Math.cos(wl) * o * k * cy, gy = J.w1[1] + Math.sin(wl) * o * k + (S.hold2 === 'gun' ? -.6 : 0); const dx = (gx - J.s2[0]) / (Math.abs(cy) < .3 ? .3 * Math.sign(cy || 1) : cy), dy = gy - J.s2[1], U = this.armU, L = this.armL, d = clamp(hyp(dx, dy), .8, (U + L) * .996), a = Math.atan2(dx, dy) - Math.acos(clamp((U * U + d * d - L * L) / (2 * U * d), -1, 1)), e = Math.PI - Math.acos(clamp((U * U + L * L - d * d) / (2 * U * L), -1, 1)), t = this.two; const ex = J.s2[0] + Math.sin(a) * U * cy, ey = J.s2[1] + Math.cos(a) * U, qx = ex + Math.sin(a + e) * L * cy, qy = ey + Math.cos(a + e) * L; put(J.e2, lerp(J.e2[0], ex, t), lerp(J.e2[1], ey, t)); put(J.w2, lerp(J.w2[0], qx, t), lerp(J.w2[1], qy, t)); }
    J.wa = Math.atan2(Math.sin(wl), Math.cos(wl) * (Math.abs(cy) < .35 ? .35 * (cy < 0 ? -1 : 1) : cy));
    /* spin everything about the middle of the body */
    const r = this.rotS; if (r) { const m = S.st === 'roll' ? .55 : S.st === 'sleep' ? 0 : .42, cx = lerp(J.hip[0], J.neck[0], m), c0 = lerp(J.hip[1], J.neck[1], m), c = Math.cos(r), s = Math.sin(r); for (const n of JN) { const o = J[n], x = o[0] - cx, y = o[1] - c0; o[0] = cx + x * c - y * s; o[1] = c0 + x * s + y * c; } J.wa += r; }
    J.rot = r; J.up = Math.atan2(J.head[0] - J.neck[0], -(J.head[1] - J.neck[1]));
  }
  after(S, dt) {
    const J = this.J, wx = Env.wind * 60 - S.vx * .5, t = this.t, o = { wx, t, fl: 26 + Math.min(60, Math.abs(S.vx) * .25), drag: S.st === 'swim' ? 9 : 5, g: S.st === 'swim' ? 10 : 210 };
    const nx = J.neck[0], ny = J.neck[1] + .6; for (let i = 0; i < this.cl.length; i++) { const c = this.cl[i], b = this.sk.back; if (b === 4) c.step(J.hip[0], J.hip[1] + .6, dt, { wx: wx * .6 - this.dir * 120, t, fl: 60, g: 20, drag: 6 }); else if (b === 2) c.step(nx - this.dir * 1.2, ny + .4, dt, { wx: wx * .8 - this.dir * 26, t, fl: 20, g: 240 }); else c.step(nx - this.dir * .8, ny + (i ? .8 : 0), dt, { ...o, wx: o.wx - this.dir * 30, t: t + i * 1.7 }); }
    for (let i = 0; i < this.hc.length; i++) { const u = J.up, bx = J.head[0] - Math.cos(u) * this.hr * .92 * Math.sign(J.cy || 1), by = J.head[1] - Math.sin(u) * this.hr * .92 * Math.sign(J.cy || 1) - (this.sk.hat === 15 ? 1 : .4); this.hc[i].step(bx, by, dt, { ...o, t: t + i * 2.2, wx: o.wx - this.dir * 24 }); }
    /* trail of a weapon on the move */
    const A = S.act; if (A && A.arc && A.p > .1 && A.p < .74) { const ax = J.s1[0], ay = J.s1[1], tx = J.w1[0] + Math.cos(J.wa) * A.len, ty = J.w1[1] + Math.sin(J.wa) * A.len, a = Math.atan2(ty - ay, tx - ax), r = hyp(tx - ax, ty - ay), L = this.arc, q = L[L.length - 1]; if (q && this.arcId === A.id) { const d = angDiff(q.a, a), n = Math.min(14, Math.ceil(Math.abs(d) / .12)); for (let i = 1; i <= n; i++) { const f = i / n; L.push({ a: q.a + d * f, r: lerp(q.r, r, f), x: lerp(q.x, ax, f), y: lerp(q.y, ay, f), t: this.t - (1 - f) * dt }); } } else { L.length = 0; L.push({ a, r, x: ax, y: ay, t: this.t }); this.arcId = A.id; } this.arcC = A.arc; this.arcW = A.len; }
    const L = this.arc; while (L.length && this.t - L[0].t > .15) L.shift();
    for (let i = this.ghosts.length - 1; i >= 0; i--) if ((this.ghosts[i].l -= dt) <= 0) this.ghosts.splice(i, 1);
  }
  ghost(c, life = .28) { const g = { l: life, L: life, c, J: {} }; for (const n of JN) g.J[n] = this.J[n].slice(); this.ghosts.push(g); if (this.ghosts.length > 9) this.ghosts.shift(); }

  /* ---- falling apart ---- */
  shatter(vx, vy) { const J = this.J, p = {}; for (const n of JN) p[n] = { x: J[n][0], y: J[n][1], u: J[n][0] - (vx + rnd(-40, 40)) / 60, v: J[n][1] - (vy - rnd(20, 90)) / 60 }; this.rag = { p, t: 0, dt: 1 / 60 }; this.arc.length = 0; this.ghosts.length = 0; }
  ragStep(dt) { const G = this.rag, w = this.world, P = G.p; G.t += dt; const r = dt / G.dt; G.dt = dt || 1 / 60; for (const n of JN) { const q = P[n], vx = (q.x - q.u) * r * .992, vy = (q.y - q.v) * r * .992; q.u = q.x; q.v = q.y; let nx = q.x + vx, ny = q.y + vy + 820 * dt * dt; if (w && w.solidPx(nx, ny)) { if (!w.solidPx(q.x, ny)) nx = q.x; else if (!w.solidPx(nx, q.y)) { ny = q.y; nx = q.x + vx * .55; } else { nx = q.x; ny = q.y; } } q.x = nx; q.y = ny; } for (let k = 0; k < 5; k++) for (const [a, b, l] of this.bones()) { const p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy) || .01, m = (d - l) / d * .5; p.x += dx * m; p.y += dy * m; q.x -= dx * m; q.y -= dy * m; } for (const n of JN) { this.J[n][0] = P[n].x; this.J[n][1] = P[n].y; } this.J.up = Math.atan2(this.J.head[0] - this.J.neck[0], -(this.J.head[1] - this.J.neck[1])); for (const c of this.cl) c.step(P.neck.x, P.neck.y, dt, { wx: 0, t: this.t }); }
  bones() { if (this._b && this._bk === this.sk) return this._b; this._bk = this.sk; const h = this.tor / 2, U = this.armU, L = this.armL; return this._b = [['hip', 'mid', h], ['mid', 'neck', h], ['hip', 'neck', this.tor], ['neck', 'head', this.hr + .5], ['neck', 's1', 1.3], ['neck', 's2', 1.3], ['s1', 'e1', U], ['e1', 'w1', L], ['s2', 'e2', U], ['e2', 'w2', L], ['hip', 'p1', .4], ['hip', 'p2', .4], ['p1', 'k1', this.legU], ['k1', 'f1', this.legL], ['p2', 'k2', this.legU], ['k2', 'f2', this.legL], ['f1', 't1', 2.7 * this.k], ['f2', 't2', 2.7 * this.k]]; }
}
const JN = ['hip', 'mid', 'neck', 'head', 's1', 'e1', 'w1', 's2', 'e2', 'w2', 'p1', 'k1', 'f1', 'p2', 'k2', 'f2', 't1', 't2'];
const POSE_CROUCH = POSE({ [HY]: 8.1, [HX]: -1, [LN]: .56, [BD]: .3, [ND]: -.5, [A1]: .35, [E1]: .8, [A2]: .1, [E2]: .7, [WP]: .5 });
const DASH = POSE({ [HY]: 10.6, [HX]: -1, [LN]: 1.12, [BD]: .1, [ND]: -.7, [TW]: .3, [A1]: -1.4, [E1]: .12, [A2]: 1.8, [E2]: .3, [H1]: .95, [K1]: 1.75, [H2]: -1.0, [K2]: .16, [WP]: 2.7, [Q2]: -.9 });
const BACK1 = POSE({ [HY]: 11.6, [HX]: -2.4, [LN]: .46, [BD]: .16, [ND]: -.5, [TW]: .35, [A1]: 1.0, [E1]: .8, [A2]: 1.55, [E2]: .3, [H1]: 1.14, [K1]: .3, [H2]: .4, [K2]: 1.2, [WP]: .1, [Q1]: .2, [Q2]: -.5 }), BACK2 = POSE({ [HY]: 8.3, [HX]: -1.6, [LN]: .66, [BD]: .24, [ND]: -.62, [TW]: .3, [A1]: -.55, [E1]: .95, [A2]: .92, [E2]: .06, [WP]: 2.4 });
const BALL = POSE({ [HY]: 6.2, [LN]: .75, [BD]: 1.25, [ND]: .7, [A1]: 1.2, [E1]: .5, [A2]: 1.0, [E2]: .6, [H1]: 2.2, [K1]: 2.35, [H2]: 2.05, [K2]: 2.4, [WP]: .8 });
const SLIDE = POSE({ [HY]: 3.5, [HX]: -2.5, [LN]: -.82, [BD]: .5, [ND]: .5, [TW]: -.3, [A1]: 1.0, [E1]: .5, [A2]: -.62, [E2]: .1, [H1]: 1.5, [K1]: .08, [H2]: 2.05, [K2]: 2.05, [WP]: -.3 });
const CLING = POSE({ [HY]: 12.6, [LN]: -.12, [BD]: -.1, [ND]: -.1, [A1]: 2.25, [E1]: .25, [A2]: -.6, [E2]: .5, [H1]: 1.35, [K1]: 1.5, [H2]: .1, [K2]: .5, [WP]: 1.2 });
const SIT = POSE({ [HY]: 6.6, [HX]: -.6, [LN]: -.06, [BD]: .06, [A1]: .55, [E1]: .5, [A2]: .4, [E2]: .6, [H1]: 1.5, [K1]: 1.5, [H2]: 1.42, [K2]: 1.45, [WP]: .4 });
