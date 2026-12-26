'use strict';
/* Everything that sparks, drifts, bursts or fades. Particles run once per drawn frame, not per
   physics step, so they stay smooth on fast screens. */
const FLAMES = {};
function flameFrames(hex) {
  if (FLAMES[hex]) return FLAMES[hex]; const F = [], R = RP(hex);
  for (let f = 0; f < 10; f++) {
    const p = new Pix(12, 16);
    p.each((x, y) => { const v = (15.5 - y) / 15.5, sw = Math.sin(f / 10 * TAU + v * 4) * v * 1.7, w = 4.6 * Math.pow(1 - v, .62) * (v < .16 ? .72 + v * 1.8 : 1), d = Math.abs(x - 5.5 - sw) / Math.max(.2, w), n = noise2(x * .5 + 40, (y + f * 1.6 % 16) * .42, 9) * .34, q = 1 - d - v * .22 + n * (v + .25); if (q < .08) return 0; return q > .86 ? WHITE : q > .6 ? R[6] : q > .34 ? R[5] : R[4]; });
    F.push(p.canvas());
  }
  return FLAMES[hex] = F;
}
const FX = {
  p: [], max: 1300, txt: [], bolts: [], beams: [], lamps: [], arcs: [], tcache: new Map(), acc: 0, tw: 0,
  clear() { this.p.length = this.txt.length = this.bolts.length = this.beams.length = this.lamps.length = this.arcs.length = 0; },
  add(k, x, y, vx, vy, l, s, c, g = 0, d = 0, o) {
    const q = { k, x, y, vx, vy, l, L: l, s, c, g, d, r: Math.random() * TAU, b: 0 }; if (o) Object.assign(q, o);
    if (this.p.length >= this.max) this.p[rint(0, this.p.length - 1)] = q; else this.p.push(q); return q;
  },
  onView(x, y, m = 60) { return x > Cam.ix - m && x < Cam.ix + Cam.w + m && y > Cam.iy - m && y < Cam.iy + Cam.h + m; },
  /* ---- things to call ---- */
  spark(x, y, c, n = 6, sp = 140, o = {}) { if (!this.onView(x, y)) return; for (let i = 0; i < n; i++) { const a = (o.a === undefined ? rnd(TAU) : o.a + rnd(-1, 1) * (o.spread || .5)), v = sp * rnd(.35, 1); this.add('spark', x, y, Math.cos(a) * v + (o.vx || 0), Math.sin(a) * v + (o.vy || 0), rnd(.6, 1) * (o.life || .42), o.size || 1, o.white && chance(.4) ? '#ffffff' : c, o.g === undefined ? 320 : o.g, 1.6, { b: .4 }); } },
  dots(x, y, c, n = 6, sp = 60, o = {}) { if (!this.onView(x, y)) return; for (let i = 0; i < n; i++) { const a = rnd(TAU), v = sp * rnd(.2, 1); this.add('dot', x + rnd(-1, 1) * (o.r || 0), y + rnd(-1, 1) * (o.r || 0), Math.cos(a) * v, Math.sin(a) * v + (o.vy || 0), rnd(.5, 1) * (o.life || .7), chance(.3) ? 2 : 1, c, o.g || 0, 2); } },
  chips(x, y, c, n = 6, sp = 110, o = {}) { if (!this.onView(x, y)) return; for (let i = 0; i < n; i++) this.add('chip', x + rnd(-4, 4), y + rnd(-4, 4), rnd(-1, 1) * sp + (o.vx || 0), rnd(-1.1, .25) * sp + (o.vy || 0), rnd(.4, .95), pick([1, 2, 2, 3]), dimHex(c, rnd(.62, 1.12)), 640, .4, { b: .35 }); },
  puff(x, y, c, n = 5, sp = 26, o = {}) { if (!this.onView(x, y)) return; for (let i = 0; i < n; i++) this.add('puff', x + rnd(-1, 1) * (o.r || 3), y + rnd(-1, 1) * (o.ry === undefined ? 2 : o.ry), rnd(-1, 1) * sp + (o.vx || 0), rnd(-1, .2) * sp * .7 + (o.vy || 0), rnd(.6, 1) * (o.life || .55), rnd(.7, 1.2) * (o.size || 3), c, o.g || -12, 2.6, { a: o.a || .55 }); },
  ring(x, y, c, r = 20, life = .35, w = 2, o) { if (this.onView(x, y, r + 40)) this.add('ring', x, y, 0, 0, life, r, c, 0, 0, Object.assign({ w }, o)); },
  star(x, y, c, s = 5, life = .35) { if (this.onView(x, y)) this.add('star', x, y, 0, 0, life, s, c); },
  streak(x, y, vx, vy, c, len = 14, life = .25, w = 1) { this.add('streak', x, y, vx, vy, life, len, c, 0, 0, { w }); },
  bubble(x, y, n = 1) { for (let i = 0; i < n; i++) this.add('bub', x + rnd(-3, 3), y + rnd(-3, 3), rnd(-6, 6), rnd(-34, -16), rnd(.7, 1.6), pick([1, 1.5, 2]), '#dff6ff', 0, .4); },
  flash(x, y, c, k = 1, life = .16) { this.lamps.push({ x, y, c: typeof c === 'string' ? hex2rgb(c).map(v => v / 255) : c, k, l: life, L: life }); if (this.lamps.length > 24) this.lamps.shift(); },
  bolt(x0, y0, x1, y1, c, w = 1.6, life = .16, jag = 1) { if (this.onView(x0, y0, 300) || this.onView(x1, y1, 300)) this.bolts.push({ x0, y0, x1, y1, c, w, l: life, L: life, jag, s: Math.random() * 999 }); },
  beam(x0, y0, x1, y1, c, w = 3, life = .2) { this.beams.push({ x0, y0, x1, y1, c, w, l: life, L: life }); },
  boom(x, y, c, r = 40, o = {}) {
    if (!this.onView(x, y, 200)) return; this.ring(x, y, '#ffffff', r * .8, .22, 3); this.ring(x, y, c, r * 1.25, .42, 2); this.spark(x, y, c, Math.min(40, 10 + r * .4), 120 + r * 3, { white: 1, life: .6 }); this.puff(x, y, o.smoke || '#5a5060', Math.min(14, 4 + r * .16), 40 + r * .6, { size: 3 + r * .08, life: .9, r: r * .3, ry: r * .3 }); this.flash(x, y, c, 1.7, .26); R.shockwave(x, y, clamp(r / 9, 2, 9)); const d = hyp(x - Cam.x, y - Cam.y); Cam.shake(clamp((r / 90) * (1 - d / 520), 0, .7)); if (typeof Snd !== 'undefined' && Snd) Snd.at(r > 60 ? 'boomBig' : 'boom', x, y);
  },
  steam(tx, ty) { this.puff(tx * T + 6, ty * T + 4, '#e8f2f5', 4, 26, { life: 1, size: 3.5, vy: -20 }); if (chance(.3) && typeof Snd !== 'undefined' && Snd) Snd.at('hiss', tx * T, ty * T); },
  text(x, y, s, c = '#ffffff', k = 1, o = {}) { if (!this.onView(x, y)) return; if (this.txt.length > 40) this.txt.shift(); this.txt.push({ x: x + rnd(-5, 5), y, s: String(s).toUpperCase(), c, k, l: o.life || .95, L: o.life || .95, vx: rnd(-14, 14), vy: -46 - k * 12 }); },
  label(s, c) { const k = s + c; let t = this.tcache.get(k); if (!t) { t = textSprite(s, c); if (this.tcache.size > 500) this.tcache.delete(this.tcache.keys().next().value); this.tcache.set(k, t); } return t; },

  /* ---- every drawn frame ---- */
  step(dt, w) {
    const P = this.p, wx = Env.wind * 26;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i]; q.l -= dt; if (q.l <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; }
      const f = Math.exp(-q.d * dt); q.vx *= f; q.vy = q.vy * f + q.g * dt; const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
      if (q.b && w && w.solidPx(nx, ny)) { if (w.solidPx(q.x, ny)) { q.vy *= -q.b; q.vx *= .7; } else q.vx *= -q.b; if (Math.abs(q.vy) < 12) q.vy = 0; } else { q.x = nx; q.y = ny; }
      if (q.k === 'leaf') { q.r += dt * q.w; q.vx = damp(q.vx, wx * 1.2 + Math.sin(q.r) * 22, 2, dt); q.vy = damp(q.vy, 18 + Math.cos(q.r * 1.3) * 12, 2, dt); if (w && w.solidPx(q.x, q.y + 2)) { q.vx = q.vy = 0; q.l -= dt * 1.4; } }
      else if (q.k === 'fly') { q.r += dt; q.vx += (Math.sin(q.r * 1.7 + q.s) * 60 - q.vx) * dt; q.vy += (Math.cos(q.r * 1.3) * 34 - q.vy) * dt; }
      else if (q.k === 'ember') q.vx += (wx * .7 + Math.sin(q.r + q.l * 5) * 26 - q.vx) * dt * 2; else if (q.k === 'mote') { q.r += dt; q.x += Math.sin(q.r * .7) * 5 * dt; }
    }
    for (const L of [this.bolts, this.beams, this.lamps, this.arcs]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].l -= dt) <= 0) L.splice(i, 1);
    for (let i = this.txt.length - 1; i >= 0; i--) { const q = this.txt[i]; q.l -= dt; if (q.l <= 0) { this.txt.splice(i, 1); continue; } q.vy *= Math.exp(-3.4 * dt); q.vx *= Math.exp(-3 * dt); q.x += q.vx * dt; q.y += q.vy * dt; }
  },
  /* leaves, petals, fireflies, embers, dust in the light, rain splashes, lightning */
  ambient(G, dt) {
    const w = G.world, zone = G.zone, W = Cam.w, H = Cam.h, x0 = Cam.ix, y0 = Cam.iy, k = W / 640, up = Env.depth < .5, C = CLIMATE[Env.bio]; const every = r => chance(Math.min(.95, r * k * dt));
    if (up) {
      if (C && C.leaf && every(2.6 + Math.abs(Env.wind) * 1.5)) this.add('leaf', x0 + rnd(-30, W + 30), y0 + rnd(-20, H * .4), 0, 0, 9, rnd(1.4, 2.4), C.leaf, 0, 0, { w: rnd(1.6, 3.4) });
      if (Env.night > .6 && Env.storm < .4 && (Env.bio === 'dawn' || Env.bio === 'petal' || Env.bio === 'tangle' || Env.bio === 'ember') && every(2.4)) { const x = x0 + rnd(W), y = w.surf(x / T) * T - rnd(8, 74); if (y > y0) this.add('fly', x, y, 0, 0, rnd(4, 8), rnd(9), Env.bio === 'petal' ? '#ffb7e0' : '#d8ff7a'); }
      if (Env.night < .4 && Env.storm < .3 && every(1.8)) this.add('mote', x0 + rnd(W), y0 + rnd(H), rnd(-4, 4), rnd(-5, 1), rnd(3, 6), 1, '#fff2c8', 0, .1);
      if (Env.rain > .15 && every(70 * Env.rain)) { const x = x0 + rnd(W), y = this.groundY(w, x, y0 - 20, y0 + H); if (y !== null) { this.add('drop', x, y - 1, rnd(-22, 22), rnd(-60, -26), .22, 1, '#bfe2ff', 320, 0); } }
      if (Env.bio === 'char' && every(4)) this.add('ember', x0 + rnd(W), y0 + H + 6, 0, rnd(-46, -18), rnd(3, 6), 1, chance(.5) ? '#ff9a3d' : '#ff5a2a');
      if (Env.bio === 'prism' && every(3)) this.star(x0 + rnd(W), y0 + rnd(H * .8), pick(['#e79bff', '#9bffe6', '#ffffff']), rnd(2, 4.5), .7);
      if (Env.meteor && every(.5)) { const x = x0 + rnd(W * 1.2), y = y0 - 10; this.add('meteor', x, y, -260 - rnd(120), 190 + rnd(60), rnd(.5, 1.1), 26, pick(['#ffe9a0', '#a8d8ff', '#ffffff'])); }
      if (Env.bolt && !w.menu) this.lightning(G);
    } else {
      if (zone === 'magma' && every(9)) this.add('ember', x0 + rnd(W), y0 + H + 6, 0, rnd(-52, -20), rnd(2.5, 6), 1, chance(.5) ? '#ffb03a' : '#ff5a2a');
      if (zone === 'glimmer' && every(5)) this.add('fly', x0 + rnd(W), y0 + rnd(H), 0, 0, rnd(4, 8), rnd(9), chance(.5) ? '#46d9cf' : '#8cff9a');
      if (zone === 'crystal' && every(2)) this.star(x0 + rnd(W), y0 + rnd(H), pick(['#e79bff', '#9bd8ff', '#ffffff']), rnd(2, 4), .8);
      if (zone === 'hollow' && every(6)) this.add('fly', x0 + rnd(W), y0 + rnd(H), 0, -8, rnd(3, 7), rnd(9), chance(.6) ? '#a55cff' : '#ff4dd0');
      if (zone === 'under' && every(1.4)) this.add('mote', x0 + rnd(W), y0 + rnd(H), 0, rnd(1, 5), rnd(3, 6), 1, '#cfc4b0', 0, 0);
    }
    /* flames */
    this.acc += dt; if (this.acc > .05 && R.fires) { const n = this.acc; this.acc = 0; for (const L of R.fires) for (const [x, y, b] of L.fire) { const px = (x + (b.fw || 1) / 2) * T, py = (y + (b.fh || 1)) * T; if (!this.onView(px, py, 20)) continue; const big = b.sprite === 'campfire'; if (chance(n * (big ? 9 : 1.6))) this.add('ember', px + rnd(-3, 3) * (big ? 2 : .5), py - (big ? 12 : b.wick ? 9 : 14), rnd(-6, 6), rnd(-34, -16), rnd(.6, 1.5), 1, b.wick ? b.col : '#ffb050'); if (big && chance(n * 1.6)) this.add('puff', px, py - 20, rnd(-3, 3), -16, 2.2, 3, '#8a8088', -4, .6, { a: .16 }); } }
  },
  groundY(w, x, y0, y1) { let y = Math.floor(y0 / T); const tx = Math.floor(x / T), e = Math.ceil(y1 / T); for (; y < e; y++) if (w.solid(tx, y)) return w.solid(tx, y - 1) ? null : y * T; return null; },
  lightning(G) { const w = G.world, x = Cam.ix + rnd(-80, Cam.w + 80), gy = w.surf(x / T) * T; let y = Cam.iy - 60, px = x + rnd(-90, 90); this.bolt(px, y, x, gy, '#dfe9ff', 2.4, .32, 2.2); for (let i = 0; i < 3; i++) { const t = rnd(.3, .8), bx = lerp(px, x, t), by = lerp(y, gy, t); this.bolt(bx, by, bx + rnd(-90, 90), by + rnd(30, 110), '#bcd0ff', 1.2, .22, 1.6); } if (Settings.flash) Env.flash = 1; else Env.flash = .3; this.flash(x, gy - 6, [.8, .9, 1.2], 2.2, .3); this.spark(x, gy - 2, '#dfe9ff', 16, 190); if (typeof Snd !== 'undefined' && Snd) Snd.at('thunder', x, gy); if (G.struck) G.struck(x, gy); },

  drawFires(s, g) {
    if (!R.fires) return; const t = R.time * 11; for (const L of R.fires) for (const [x, y, b] of L.fire) { const px = (x + (b.fw || 1) / 2) * T, py = (y + (b.fh || 1)) * T; if (!this.onView(px, py, 30)) continue; const F = flameFrames(b.wick ? b.col : '#ff9a3a')[mod(Math.floor(t + x * 3.3 + y), 10)]; if (b.sprite === 'campfire') { g.drawImage(F, px - 9, py - 25, 18, 24); g.globalAlpha = .7; g.drawImage(flameFrames('#ff9a3a')[mod(Math.floor(t * 1.3 + x), 10)], px - 5, py - 18, 10, 15); g.globalAlpha = 1; } else if (b.wick) { g.globalAlpha = .85; g.drawImage(F, px - 3, py - 14, 6, 8); g.globalAlpha = 1; } }
  },
  draw(s, g, e) {
    const x0 = Cam.ix - 30, x1 = Cam.ix + Cam.w + 30, y0 = Cam.iy - 30, y1 = Cam.iy + Cam.h + 30; this.drawFires(s, g); e.lineCap = 'round';
    for (const q of this.p) {
      if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1) continue; const f = q.l / q.L;
      switch (q.k) {
        case 'spark': { const v = hyp(q.vx, q.vy), n = Math.min(4, 1 + v * .018), ux = q.vx / (v || 1), uy = q.vy / (v || 1); g.globalAlpha = Math.min(1, f * 1.8); g.fillStyle = q.c; for (let i = 0; i < n; i++) g.fillRect(Math.round(q.x - ux * i * 1.4), Math.round(q.y - uy * i * 1.4), q.s, q.s); break; }
        case 'heart': { const x = Math.round(q.x), y = Math.round(q.y); g.globalAlpha = Math.min(1, f * 2.2); g.fillStyle = q.c; g.fillRect(x - 2, y - 2, 2, 1); g.fillRect(x + 1, y - 2, 2, 1); g.fillRect(x - 3, y - 1, 7, 2); g.fillRect(x - 2, y + 1, 5, 1); g.fillRect(x - 1, y + 2, 3, 1); g.fillRect(x, y + 3, 1, 1); break; }
        case 'dot': g.globalAlpha = Math.min(1, f * 1.6); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); break;
        case 'chip': s.globalAlpha = Math.min(1, f * 3); s.fillStyle = q.c; s.fillRect(Math.round(q.x - q.s / 2), Math.round(q.y - q.s / 2), q.s, q.s); break;
        case 'puff': { const r = q.s * (1.5 - f * .7); s.globalAlpha = q.a * f * f; s.fillStyle = q.c; const X = Math.round(q.x), Y = Math.round(q.y), a = Math.max(1, Math.round(r)), b = Math.round(r * .62); s.fillRect(X - a, Y - b, a * 2, b * 2); s.fillRect(X - b, Y - a, b * 2, a * 2); break; }
        case 'leaf': { s.globalAlpha = Math.min(1, f * 4); s.fillStyle = q.c; const a = Math.cos(q.r * 1.4), W = Math.max(1, Math.abs(a) * q.s * 1.6); s.fillRect(Math.round(q.x), Math.round(q.y), W, Math.max(1, q.s * .7)); break; }
        case 'fly': g.globalAlpha = Math.sin(f * Math.PI) * (.55 + .45 * Math.sin(q.r * 3 + q.s)); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); g.globalAlpha *= .3; g.fillRect(Math.round(q.x) - 1, Math.round(q.y), 3, 1); g.fillRect(Math.round(q.x), Math.round(q.y) - 1, 1, 3); break;
        case 'ember': g.globalAlpha = Math.min(1, f * 2) * (.65 + .35 * Math.sin(q.l * 22 + q.r)); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); break;
        case 'mote': g.globalAlpha = Math.sin(f * Math.PI) * .26; g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); break;
        case 'drop': s.globalAlpha = f; s.fillStyle = q.c; s.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); break;
        case 'bub': s.globalAlpha = Math.min(1, f * 3) * .8; s.strokeStyle = q.c; s.lineWidth = 1; if (q.s < 1.5) { s.fillStyle = q.c; s.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); } else { s.beginPath(); s.arc(Math.round(q.x) + .5, Math.round(q.y) + .5, q.s, 0, TAU); s.stroke(); } break;
        case 'ring': { const t = 1 - f, r = q.s * easeOut(t); e.globalAlpha = f * (q.a || 1); e.strokeStyle = q.c; e.lineWidth = Math.max(.4, q.w * f); e.beginPath(); if (q.flat) e.ellipse(q.x, q.y, r, r * q.flat, 0, 0, TAU); else e.arc(q.x, q.y, r, 0, TAU); e.stroke(); break; }
        case 'star': { const t = Math.sin(f * Math.PI), r = q.s * t; e.globalAlpha = t; e.fillStyle = q.c; e.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i & 1 ? r * .22 : r; e.lineTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); } e.fill(); break; }
        case 'streak': { const v = hyp(q.vx, q.vy) || 1; e.globalAlpha = f * .8; e.strokeStyle = q.c; e.lineWidth = q.w * f; e.beginPath(); e.moveTo(q.x, q.y); e.lineTo(q.x - q.vx / v * q.s * f, q.y - q.vy / v * q.s * f); e.stroke(); break; }
        case 'meteor': { const v = hyp(q.vx, q.vy), n = 12, a = Math.sin(f * Math.PI); for (let i = 0; i < n; i++) { g.globalAlpha = a * (1 - i / n); g.fillStyle = i < 2 ? '#ffffff' : q.c; g.fillRect(Math.round(q.x - q.vx / v * i * 2.4), Math.round(q.y - q.vy / v * i * 2.4), i < 3 ? 2 : 1, 1); } break; }
      }
    }
    s.globalAlpha = g.globalAlpha = 1;
    for (const q of this.beams) { const f = q.l / q.L; this.line(e, q.x0, q.y0, q.x1, q.y1, q.c, q.w * f, f); }
    for (const q of this.bolts) this.zap(e, q.x0, q.y0, q.x1, q.y1, q.c, q.w * (.4 + .6 * q.l / q.L), q.jag, q.s + Math.floor(q.l * 34), q.l / q.L);
    e.globalAlpha = 1;
  },
  line(e, x0, y0, x1, y1, c, w, a = 1) { e.globalAlpha = a * .3; e.strokeStyle = c; e.lineWidth = w * 2.6; e.beginPath(); e.moveTo(x0, y0); e.lineTo(x1, y1); e.stroke(); e.globalAlpha = a; e.lineWidth = w; e.stroke(); e.strokeStyle = '#ffffff'; e.lineWidth = w * .42; e.stroke(); e.globalAlpha = 1; },
  zap(e, x0, y0, x1, y1, c, w, jag, seed, a = 1) { const d = hyp(x1 - x0, y1 - y0), n = Math.max(3, Math.min(26, Math.round(d / 9))), nx = -(y1 - y0) / (d || 1), ny = (x1 - x0) / (d || 1); e.beginPath(); e.moveTo(x0, y0); for (let i = 1; i < n; i++) { const t = i / n, k = (h01(i, Math.floor(seed), 3) - .5) * 13 * jag * Math.sin(t * Math.PI) ** .5; e.lineTo(lerp(x0, x1, t) + nx * k, lerp(y0, y1, t) + ny * k); } e.lineTo(x1, y1); e.lineJoin = 'round'; e.globalAlpha = a * .3; e.strokeStyle = c; e.lineWidth = w * 3; e.stroke(); e.globalAlpha = a; e.lineWidth = w; e.stroke(); e.strokeStyle = '#ffffff'; e.lineWidth = w * .4; e.stroke(); e.globalAlpha = 1; },
  drawText(e) { e.imageSmoothingEnabled = false; const u = clamp(Cam.z / 1.3, 1, 2); /* stays readable from far away */ for (const q of this.txt) { const t = 1 - q.l / q.L, k = q.k * (t < .12 ? lerp(1.9, 1, smooth(t / .12)) : 1), c = this.label(q.s, q.c), W = c.width * k * u * .8, H = c.height * k * u * .8; e.globalAlpha = Math.min(1, q.l / q.L * 2.6); e.drawImage(c, q.x - W / 2, q.y - H / 2, W, H); } e.globalAlpha = 1; },
  lights(L) { for (const q of this.lamps) { const f = q.l / q.L; L.add(q.x, q.y, q.c, q.k * f); } for (const q of this.bolts) { const c = hex2rgb(q.c).map(v => v / 255); L.add(q.x1, q.y1, c, 1.2 * q.l / q.L); L.add((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, c, .8 * q.l / q.L); } for (const q of this.beams) { const c = hex2rgb(q.c).map(v => v / 255), n = Math.ceil(hyp(q.x1 - q.x0, q.y1 - q.y0) / 40); for (let i = 0; i <= n; i++) L.add(lerp(q.x0, q.x1, i / n), lerp(q.y0, q.y1, i / n), c, .8 * q.l / q.L); } },
};
const _dh = new Map();
function dimHex(h, k) { k = Math.round(k * 16) / 16; const q = h + k; let r = _dh.get(q); if (!r) { const c = hex2rgb(h); r = rgb2hex(c[0] * k, c[1] * k, c[2] * k); if (_dh.size > 4000) _dh.clear(); _dh.set(q, r); } return r; }
