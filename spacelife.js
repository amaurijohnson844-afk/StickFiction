'use strict';
/* What lives between the worlds. Nothing here needs air, and most of it glows. */
SFX.whale = [['sine', 190, 120, 1.9, .3], ['sine', 285, 170, 1.7, .14, .25], ['triangle', 95, 70, 2.2, .16]]; SFX.chomp = [['n', 'lowpass', 1400, 200, .14, .4], ['sine', 180, 60, .16, .34]];
MOBC.Ray = class extends Mob {
  init() { this.tail = new Chain(9, 4.6, this.x, this.y); this.fl = rnd(TAU); this.gk = .001; }
  think(w, P) {
    this.fl += this.dt * (this.st === 'dive' ? 13 : 5); this.gk = .001; const near = P && hyp(P.x - this.x, P.cy - this.cy) < this.D.aggro;
    if (this.st === 'dive') { this.vx = damp(this.vx, this.dx * 430, 5, this.dt); this.vy = damp(this.vy, this.dy * 430, 5, this.dt); if (P) this.swipe(this.x + this.face * 10, this.cy, 15); if (this.stT > .75 || this.hitX) { this.go('idle'); this.cd = rnd(1.4, 2.6); } return; }
    if (this.st === 'wind') { this.vx *= .93; this.vy *= .93; this.look(P); if (this.stT > .55 && P) { const a = Math.atan2(P.cy - this.cy, P.x - this.x); this.dx = Math.cos(a); this.dy = Math.sin(a); this.go('dive'); Snd.at('dash', this.x, this.y); } return; }
    if (near) { const a = this.t * .9 + this.fl * .02 + this.id, d = 120; this.steer(P.x + Math.cos(a) * d, P.cy + Math.sin(a) * d * .7, 190, 420); if (Math.abs(this.vx) > 20) this.face = Math.sign(this.vx); if (this.cd <= 0 && hyp(P.x - this.x, P.cy - this.cy) < 210) this.go('wind'); } else { this.wt -= this.dt; if (this.wt <= 0) { this.wt = rnd(2, 5); this.wa = rnd(TAU); } this.vx = toward(this.vx, Math.cos(this.wa || 0) * 70, 90 * this.dt); this.vy = toward(this.vy, Math.sin(this.wa || 0) * 38, 60 * this.dt); if (Math.abs(this.vx) > 8) this.face = Math.sign(this.vx); }
  }
  anim() { this.tail.lead(this.rx - this.face * 13, this.ry - 8, .2); this.ang = damp(this.ang, clamp(this.vy / 340, -.6, .6), 6, .016); }
  draw(e) {
    const c = this.D.c, M = this.M || (this.M = { b: MT(c, { sh: '#1a0f52', hi: '#eaf6ff', m2: MT(this.D.c2, { glow: 1 }), p: (u, v, t) => { const q = hyp((u + 2) % 8 - 4, v + 1); return Math.abs(v) < 5 && q < 1 ? t + 10.3 : t; } }), w: MT(mixHex(c, '#1a0f52', .28), { sh: '#120a3a' }), t: MT(mixHex(c, '#120a3a', .35)) }), f = Math.sin(this.fl) * (this.st === 'dive' ? 1.2 : 1), wd = this.st === 'wind' ? .7 : 1;
    this.art(e, 96, 72, 48, 44, P => { P.tube(M.t, rel(this, this.tail), 2, .6); P.push().move(0, -8).scale(this.face, 1).turn(this.ang); P.poly(M.w, [8, 0, -4, 2, -16, -4 - f * 13 * wd, 2, -5 - f * 8], { t: .34, bev: 1.4 }); P.body(M.b, 4, [-13, 0, 2.6, 4, 0, 5.6, 4, 0, 5.6, 15, .6, 3]); P.poly(M.b, [11, 1, -6, 3, -19, 5 + f * 15 * wd, 3, 6 + f * 9], { t: .66, bev: 1.8 }); for (const s of [-1, 1]) P.limb(M.b, 15, s * 2.4, 1.5, 20, s * 3.4 - 1, .8); eyeP(P, 12, -1.4, this.st === 'wind' ? '#ff5a7a' : '#fff6b0', 3, 2); P.pop(); });
    glowAt(this, e, 0, -8, this.st === 'wind' ? 9 : 5, this.D.c2, .5);
  }
};
MOBC.Star = class extends Mob {
  init() { this.ch = [0, 1, 2, 3, 4].map(i => new Chain(8, 4.4, this.x + i * 4 - 8, this.y)); this.pu = rnd(TAU); this.gk = .001; }
  think(w, P) {
    this.gk = .001; this.pu += this.dt * 2.6; const beat = Math.max(0, Math.sin(this.pu)); if (this.st === 'nova') { this.vx *= .95; this.vy *= .95; if (this.at(.8)) { for (let i = 0; i < 9; i++) this.shot({ k: 'orb', a: i / 9 * TAU + this.t, sp: 150, r: 4, life: 2.4, c: this.D.c2 }); Snd.at('zapBig', this.x, this.y); FX.ring(this.x, this.cy, this.D.c2, 40, .4, 3); } if (this.stT > 1.2) { this.go('idle'); this.cd = rnd(2.6, 4); } return; }
    if (P && this.foe) { this.steer(P.x, P.cy - 60, 46 + beat * 90, 170); if (this.cd <= 0 && hyp(P.x - this.x, P.cy - this.cy) < 230) this.go('nova'); if (hyp(P.x - this.x, P.cy - this.cy) < 22) this.swipe(this.x, this.cy, 18); } else { this.vx = toward(this.vx, Math.sin(this.t * .3) * 26, 40 * this.dt); this.vy = toward(this.vy, -beat * 34 + 12, 70 * this.dt); }
  }
  anim() { const b = Math.sin(this.pu); this.ch.forEach((c, i) => c.lead(this.rx + (i - 2) * (4.6 - b * .6), this.ry - 8, .34 + Math.sin(this.t * 2 + i) * .3)); }
  draw(e) {
    const M = this.M || (this.M = { b: MT(this.D.c, { sh: '#3a0f6a', hi: '#ffffff', m2: MT(this.D.c2, { glow: 1 }), p: (u, v, t) => { const r = hyp(u, v + 4); return Math.abs(r - 9 + Math.sin(u * 1.3) * 1.2) < 1 || hyp(u - 5, v + 7) < 1.3 || hyp(u + 5, v + 7) < 1.3 || hyp(u, v + 10) < 1.3 ? t + 10.2 : t; } }), t: MT(this.D.c2, { sh: '#5a1a8a' }) }), b = Math.sin(this.pu), nv = this.st === 'nova' ? Math.min(1, this.stT / .8) : 0;
    this.art(e, 72, 92, 36, 42, P => { this.ch.forEach((c, i) => P.tube(M.t, rel(this, c), i & 1 ? 1.5 : 2.2, .5)); P.push().move(0, -12).scale(1 + b * .1, 1 - b * .12); P.body(M.b, 3, [-7, 0, 7, 7, 0, 7, 0, -4, 11, 0, -4, 11]); for (let i = -2; i < 3; i++) P.ball(M.t, i * 5.4, 6.4, 2.6); P.pop(); });
    glowAt(this, e, 0, -14, 8 + nv * 12, nv ? '#ffffff' : this.D.c2, .5 + nv * .4);
  }
};
MOBC.Gulper = class extends Mob {
  init() { this.sp = new Chain(12, 6, this.x, this.y); this.gk = .001; this.jaw = 0; }
  think(w, P) {
    this.gk = .001; const d = P ? hyp(P.x - this.x, P.cy - this.cy) : 1e9; if (this.st === 'lunge') { this.vx = damp(this.vx, this.dx * 520, 6, this.dt); this.vy = damp(this.vy, this.dy * 520, 6, this.dt); this.jaw = damp(this.jaw, this.stT < .34 ? 1 : 0, 16, this.dt); if (this.stT < .5) this.swipe(this.x + this.face * 14, this.cy, 20, 1.25); if (this.stT > .8) { this.go('idle'); this.cd = rnd(1.2, 2.2); } return; }
    if (this.st === 'gape') { this.vx *= .92; this.vy *= .92; this.look(P); this.jaw = damp(this.jaw, .8, 8, this.dt); if (this.stT > .6 && P) { const a = Math.atan2(P.cy - this.cy, P.x - this.x); this.dx = Math.cos(a); this.dy = Math.sin(a); this.go('lunge'); Snd.at('chomp', this.x, this.y); } return; }
    this.jaw = damp(this.jaw, .12 + Math.sin(this.t * 2) * .08, 5, this.dt); if (d < this.D.aggro) { this.steer(P.x - this.face * 40, P.cy + Math.sin(this.t * 1.7) * 34, 200, 330); this.look(P); if (this.cd <= 0 && d < 150) this.go('gape'); } else { this.wt -= this.dt; if (this.wt <= 0) { this.wt = rnd(2, 5); this.wa = rnd(TAU); } this.vx = toward(this.vx, Math.cos(this.wa || 0) * 60, 80 * this.dt); this.vy = toward(this.vy, Math.sin(this.wa || 0) * 40, 60 * this.dt); if (Math.abs(this.vx) > 6) this.face = Math.sign(this.vx); }
  }
  anim() { this.sp.lead(this.rx - this.face * 6, this.ry - 13 + Math.sin(this.t * 5) * 1.5, 0); this.ang = damp(this.ang, clamp(this.vy / 420, -.5, .5), 6, .016); }
  draw(e) {
    const M = this.M || (this.M = { b: MT(this.D.c, { sh: '#070318', hi: '#d8c8ff', m2: MT(this.D.c2, { glow: 1 }), p: (u, v, t, q, x, y) => q > .3 && grain(u, v, .3) > .93 ? t + 10.3 : t }), m: MT('#ff5a8a', { sh: '#2a0522' }), t: MT('#f4ecff', { rim: 0 }) }), j = this.jaw;
    this.art(e, 150, 96, 75, 56, P => { const c = rel(this, this.sp); P.tube(M.b, c, 8, 1); for (let i = 3; i < 11; i += 2) { const [x, y] = c[i]; P.tuft(M.b, x, y - 5 + i * .4, -1.9 * 1, 5 - i * .3, 1.6, .7); } const L = c[c.length - 1]; P.ball(M.t, L[0], L[1], 1.6); P.push().move(0, -13).scale(this.face, 1).turn(this.ang); P.push().turn(j * .62); P.body(M.b, 3, [-6, 4, 6, 14, 7, 4.4]); for (let i = 0; i < 4; i++) P.poly(M.t, [3 + i * 4, 4.6, 5 + i * 4, .4, 7 + i * 4, 4.6], { t: .8, sep: 0 }); P.pop(); if (j > .2) P.body(M.m, 2, [-2, 1, 4 + j * 3, 7, 2, 2 + j * 3]); P.push().turn(-j * .4); P.body(M.b, 3, [-8, -2, 9.4, 4, -4, 8, 4, -4, 8, 17, -1, 4.2]); for (let i = 0; i < 4; i++) P.poly(M.t, [5 + i * 4, 1, 7 + i * 4, 5.4, 9 + i * 4, 1], { t: .8, sep: 0 }); eyeP(P, 8, -7, this.st === 'gape' ? '#ffffff' : this.D.c2, 4, 4); P.limb(M.b, 4, -11, 1.3, 16, -20 + Math.sin(this.t * 3) * 2, .7); P.pop(); P.pop(); });
    const a = this.ang * this.face; glowAt(this, e, this.face * 16, -33 + Math.sin(this.t * 3) * 2, 6, this.D.c2, .9);
  }
};
MOBC.Whale = class extends Mob {
  init() { this.sp = new Chain(9, 17, this.x, this.y); this.gk = .001; this.wa = rnd(TAU); this.sg = rnd(6, 16); }
  think(w) { this.gk = .001; this.wt -= this.dt; if (this.wt <= 0 || this.hitX || this.hitY) { this.wt = rnd(7, 14); this.wa = this.hitX ? Math.PI - (this.wa || 0) : pick([0, Math.PI]) + rnd(-.3, .3); } const v = this.angry ? 210 : 62; this.vx = toward(this.vx, Math.cos(this.wa) * v, 46 * this.dt); this.vy = toward(this.vy, Math.sin(this.wa) * v * .6 + Math.sin(this.t * .7) * 12, 34 * this.dt); if (Math.abs(this.vx) > 5) this.face = Math.sign(this.vx); if ((this.sg -= this.dt) < 0) { this.sg = rnd(12, 24); Snd.at('whale', this.x, this.y); FX.ring(this.x + this.face * 60, this.cy, '#bfe8ff', 80, 1.4, 2); } }
  anim() { this.sp.lead(this.rx - this.face * 18, this.ry - 32 + Math.sin(this.t * 1.4) * 3, Math.sin(this.t * 1.4) * .7); this.ang = damp(this.ang, clamp(this.vy / 220, -.24, .24), 2, .016); }
  draw(e) {
    const M = this.M || (this.M = { b: MT(this.D.c, { sh: '#070a3a', hi: '#d8f4ff', m2: MT('#eaf6ff', { sh: '#3a4aa0' }), m3: MT(this.D.c2, { glow: 1 }), p: (u, v, t, q) => { if (v > 7 + Math.sin(u * .12) * 2) return t + 10 + (Math.floor(v) % 3 === 0 ? -.24 : .06); const g = grain(u, v, .26); return g > .955 ? t + 20.4 : t + (grain(u, v, .7) - .5) * .06; } }), f: MT(mixHex(this.D.c, '#070a3a', .3), { sh: '#050624' }) }), s = Math.sin(this.t * 1.4);
    this.art(e, 330, 170, 165, 104, P => {
      const c = rel(this, this.sp), n = c.length - 1, L = c[n], K = c[n - 1], a = Math.atan2(L[1] - K[1], L[0] - K[0]); P.push().move(L[0], L[1]).turn(a + s * .24); for (const q of [-1, 1]) P.poly(M.f, [-3, 0, 8, q * 5, 26, q * 20, 13, q * 3], { t: q < 0 ? .7 : .45, bev: 1.6 }); P.pop(); P.push(); for (let i = 1; i < n; i++) { const [x0, y0] = c[i], [x1, y1] = c[i + 1]; P.body(M.b, 4, [x0, y0, 20 - i * 2.3, x1, y1, 20 - (i + 1) * 2.3]); } P.pop();
      P.push().move(0, -32).scale(this.face, 1).turn(this.ang); P.poly(M.f, [-6, 8, 14, 10, -10, 40 + s * 8, -24, 36 + s * 9], { t: .34, bev: 1.8 }); P.body(M.b, 9, [-30, 0, 21, 8, 0, 25, 8, 0, 25, 46, 5, 15]); P.line(P.tone(M.b, 1), 60, 9, 26, 12); P.line(P.tone(M.b, 1), 26, 12, 20, 8); P.poly(M.f, [2, 12, 22, 14, 4, 44 + s * 12, -10, 41 + s * 12], { t: .6, bev: 2 }); P.dot(DK1, 31, 3, 5, 5); P.dot(uc('#fff6c0'), 32, 2, 2, 2); P.line(P.tone(M.b, 2), 27, -1, 35, -2); P.pop(); });
    for (let i = 0; i < 5; i++) glowAt(this, e, this.face * (30 - i * 17), -40 + Math.sin(this.t + i) * 3, 5, this.D.c2, .5 + .3 * Math.sin(this.t * 2 + i));
  }
};
mob('voidray', 'Void ray', 'Ray', '#6f7dff', { w: 26, h: 15, hp: .95, fly: 1, kb: 1, c2: '#7fffe0', aggro: 340, glow: .7, loot: [G1('stardust', 1, 3, .9), G1('leather', 1, 2, .4), G1('voidthread', 1, 1, .3)], d: 'Glides on light. Turns sharply when it is hungry.' });
mob('starjelly', 'Star jelly', 'Star', '#ff9ae8', { w: 24, h: 24, hp: 1.3, fly: 1, kb: .8, c2: '#8affff', aggro: 260, shots: 1, glow: 1, loot: [G1('globgel', 2, 5, 1), G1('stardust', 1, 3, .7)], d: 'Swallowed a star once and never quite got over it.' });
mob('gulper', 'Gulper', 'Gulper', '#4a3a8f', { w: 34, h: 26, hp: 2.1, dmg: 1.3, fly: 1, kb: .5, c2: '#ffcf5a', aggro: 400, glow: .6, loot: [G1('voidthread', 1, 3, .9), G1('stardust', 2, 4, .8), G1('bone', 1, 2, .6)], d: 'The small light is bait. The large mouth is the rest.' });
mob('starwhale', 'Star whale', 'Whale', '#3f63d8', { w: 120, h: 52, hp: 9, foe: 0, fly: 1, kb: .05, c2: '#aef2ff', touch: 0, glow: 1, loot: [G1('stardust', 8, 16, 1), G1('pearl', 1, 3, .6)], d: 'Older than the sun you broke. Sings to anyone who slows down.' });
mob('rockmite', 'Rock mite', 'Crawler', '#b7a0ff', { w: 18, h: 17, hp: 1.2, c2: '#ffb04a', aggro: 250, loot: [G1('chitin', 1, 2, .9), G1('stardust', 1, 2, .5)], d: 'Eats asteroids from the inside. Sleeps badly.' });
mob('wreckdrone', 'Wreck drone', 'Drone', '#ff6a5a', { w: 22, h: 16, hp: 1.15, fly: 1, metal: 1, c2: '#7fe6ff', aggro: 380, loot: [G1('scrap', 2, 4, 1), G1('circuit', 1, 2, .5)], d: 'Its ship is gone. Nobody has told it.' });
/* anything that walks weighs as little out here as you do */
{ const f = Mob.prototype.tick; Mob.prototype.tick = function () { if (!this.fly && !this.boss && this.y < SPY * T) { if (Game.tick % 6 === 0 || this.gk === undefined) this.gk = Math.max(.001, Space.gkAt(Game.world, this.x, this.y)); } else if (this.gk !== undefined && !this.fly && !this.boss) this.gk = undefined; f.call(this); }; }
