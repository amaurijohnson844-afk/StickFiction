'use strict';
/* The space ship: five parts built at a launch pad, then yours to fly from the ground to the end of space. */
const later = (...a) => { rec(...a); const r = RECIPES[RECIPES.length - 1]; r.i = RECIPES.length - 1; (RBY[r.out] = RBY[r.out] || []).push(r); };
const PARTS = [
  ['hull', 'Ship hull', '#dfe6f2', 'The body everything bolts on to. Keeps the inside in.', 'plate_ferrox:10 bar_cuprel:8'],
  ['engine', 'Twin engines', '#ff8a3c', 'Two of them, in case one gets lonely.', 'gear_ferrox:4 bar_ferrox:6 embercoal:20'],
  ['tank', 'Fuel tank', '#ffcf4a', 'Full of globgel. It burns far better than it smells.', 'plate_cuprel:8 glass:8 globgel:12'],
  ['cabin', 'Glass cabin', '#7fe6ff', 'A seat, a stick and the best view there is.', 'glass:20 wire_cuprel:12 cloth:4'],
  ['wings', 'Heat-shield wings', '#ff5a4a', 'For steering up there and for not burning on the way back.', 'plate_ferrox:6 clay:20 wire_cuprel:6'],
];
for (const [k, n, c, d, r] of PARTS) { addItem('ship_' + k, n, 'mat', { icon: ['shippart', c, '#5b6478', k], desc: d + ' One of five space ship parts. Fit it at a Launch pad.', rar: 3, stack: 1 }); later('ship_' + k, 1, 'forge', r); }
addItem('ship_caller', 'Ship caller', 'special', { icon: ['orb', '#7fe6ff', '#c9a24a'], desc: 'Use it anywhere and your ship comes to you.', rar: 4, stack: 1 });
addBlock('launch_pad', 'Launch pad', { solid: 0, furn: 1, sprite: 'launchpad', fw: 8, fh: 4, col: '#8d93a0', act: 'launch', floor: 1, hard: 14, rar: 2, light: [.25, .7, .8], glow: 1, desc: 'Build a space ship here out of five parts, then lift off. Needs open sky above it.' });
later('launch_pad', 1, 'bench', '#stone:20 bar_ferrox:4');
IP.shippart = (p, R, F, k) => {
  const D = RP('#3a4152'), G = RP('#7fe6ff'); if (k === 'hull') { p.each((x, y) => { const u = (x - 9) / 9.5, v = (y - 10) / (5.4 - Math.max(0, x - 9) * .42), e = u * u + v * v; return e > 1 ? 0 : R[v < -.4 ? 6 : v < .1 ? 5 : v < .5 ? 4 : 2]; }); p.rect(3, 11, 11, 2, RP('#3fe6ff')[4]); for (const x of [6, 11]) p.rect(x, 6, 1, 8, R[2]); }
  else if (k === 'engine') for (const y of [3, 11]) { p.rect(7, y, 10, 6, D[4]); p.rect(7, y, 10, 1, D[6]); p.rect(7, y + 5, 10, 1, D[2]); p.rect(5, y + 1, 2, 4, D[3]); p.rect(2, y + 1, 3, 4, R[5]); p.rect(3, y + 2, 2, 2, WHITE); p.rect(12, y, 1, 6, R[4]); }
  else if (k === 'tank') { p.each((x, y) => { const d = Math.max(0, Math.abs(x - 9.5) - 4), r = hyp(d, y - 10); return r > 5 ? 0 : R[y < 7 ? 6 : y < 10 ? 5 : y < 13 ? 4 : 2]; }); for (const x of [6, 13]) p.rect(x, 5, 1, 10, D[3]); p.rect(9, 3, 2, 2, D[4]); }
  else if (k === 'cabin') { p.each((x, y) => { const r = hyp(x - 9.5, (y - 13) * 1.05); return y > 13 || r > 9 ? 0 : r > 7.6 ? RP('#dfe6f2')[x + y < 16 ? 6 : 3] : x + y < 13 && x + y > 10 ? WHITE : G[r > 5 ? 3 : 2]; }); p.rect(0, 14, 20, 3, RP('#dfe6f2')[4]); p.rect(0, 14, 20, 1, RP('#dfe6f2')[6]); }
  else { p.each((x, y) => { const a = y - 4, q = 17 - a * .55; return a >= 0 && a < 12 && x > 2 + a * .9 && x < q ? R[a > 9 ? 2 : x < 5 + a ? 6 : 4] : 0; }); p.rect(5, 6, 9, 1, D[2]); p.rect(8, 10, 6, 1, D[2]); p.set(13, 15, RP('#ff3a3a')[6]); }
};
SP.launchpad = (p, R, g) => {
  const S = RP('#8d93a0'), D = RP('#4a5162'), Y = RP('#ffcf4a'); p.rect(0, 41, 96, 7, S[3]); p.rect(0, 41, 96, 1, S[6]); p.rect(0, 47, 96, 1, S[1]); for (let x = 0; x < 96; x++) for (let y = 42; y < 45; y++) p.set(x, y, (x + y) % 10 < 5 ? Y[4] : INK); for (let x = 6; x < 92; x += 12) { p.rect(x, 45, 6, 2, D[2]); g.rect(x + 1, 45, 4, 1, P32('#7fe6ff')); }
  for (let y = 2; y < 41; y++) { p.set(84, y, D[5]); p.set(85, y, D[3]); p.set(93, y, D[4]); p.set(94, y, D[2]); const q = (y - 2) % 9; p.set(85 + q, y, D[4]); p.set(93 - q, y, D[3]); if (q === 0) p.rect(84, y, 11, 1, D[5]); } p.rect(80, 14, 5, 2, D[4]); p.rect(80, 27, 5, 2, D[4]); p.rect(83, 0, 13, 2, S[5]); g.rect(88, 0, 3, 2, P32('#ff4a4a')); g.rect(79, 14, 1, 2, P32('#7fe6ff')); g.rect(79, 27, 1, 2, P32('#7fe6ff')); p.rect(1, 30, 9, 11, S[4]); p.rect(1, 30, 9, 1, S[6]); g.rect(3, 32, 5, 3, P32('#5affc8')); for (let i = 0; i < 3; i++) g.set(3 + i * 2, 37, P32(['#ff6a5a', '#ffd23f', '#5affc8'][i]));
};
for (const [i, a] of [[0, ['ship', 'Rocket science', 'Build a space ship out of five parts.', 'ship', 1]], [1, ['space', 'Leaving home', 'Fly past the edge of the sky.', 'z_orbit', 1]], [2, ['planet', 'Small step', 'Stand on another world.', 'planet', 1]], [3, ['worlds', 'Grand tour', 'Land on 5 different worlds.', 'worlds', 5]]]) ACH.splice(ACH.length - 1, 0, a);
GOALS.splice(12, 0, ['Build a Launch pad (Tinker bench) and make the five ship parts at a Wireforge.', s => s.ship], ['Fly your ship above the sky. Hold {jump} to climb and {sprint} to boost.', s => s.z_orbit]);
CGOALS.push(['Put down a Launch pad and open it to build a space ship.', s => s.ship], ['Fly your ship above the sky.', s => s.z_orbit]);

const Ship = {
  x: 0, y: 0, px: 0, py: 0, rx: 0, ry: 0, vx: 0, vy: 0, w: 46, h: 26, a: 0, face: 1, thr: 0, boost: 0, gr: false, seq: null, cool: 0, mis: 0, rec: null, out: 0, heat: 0, gear: 1, hitT: new Map(), step: false, door: false, cv: null, t: 0, side: 1,
  get S() { return Game.rec ? Game.rec.ship || (Game.rec.ship = { parts: [] }) : { parts: [] }; },
  has(k) { return this.S.parts.includes(k); }, get done() { return !!this.S.built; }, get on() { return !!(Game.me && Game.me.ride); },
  load() { this.rec = Game.rec; const S = this.S; this.x = this.px = this.rx = S.x || 0; this.y = this.py = this.ry = S.y || 0; this.vx = this.vy = this.a = this.thr = this.heat = 0; this.face = S.f || 1; this.seq = null; this.gr = false; this.hitT.clear(); if (S.built && S.ride && Game.me) this.board(1); },
  /* standing spot on the pad */
  spot() { const q = this.S.pad; return q ? [(q[0] + 3.4) * T, (q[1] + 4) * T - 7] : null; },
  fit(k) { const S = this.S; if (S.parts.includes(k)) return; S.parts.push(k); const q = this.spot(), n = PARTS.find(p => p[0] === k)[1]; if (q) { FX.spark(q[0], q[1] - 14, '#ffcf5a', 22, 170, { white: 1 }); FX.ring(q[0], q[1] - 12, '#7fe6ff', 46, .5, 3); } Snd.ui('craft'); Snd.ui('equip'); if (S.parts.length < 5) { Game.say(`${n} fitted. ${5 - S.parts.length} to go.`); return; }
    S.built = 1; this.toPad(); Game.ev('ship'); UI.close(); UI.banner('Your ship is ready', 'All five parts are in. Open the pad to lift off.'); Snd.ui('award'); Cam.shake(.4); if (!Game.me.inv.some(s => s && s.k === 'ship_caller')) Game.give('ship_caller', 1); Game.save(); },
  toPad() { const q = this.spot(); if (!q) return false; this.x = this.px = q[0]; this.y = this.py = q[1]; this.vx = this.vy = this.a = 0; this.face = 1; this.gr = true; this.keep(); return true; },
  keep() { const S = this.S; S.x = Math.round(this.x); S.y = Math.round(this.y); S.f = this.face; S.ride = this.on ? 1 : 0; },
  /* whistle, and it is there */
  call() {
    const p = Game.me, w = Game.world; if (!this.done) return Game.say('You have no ship yet. Build a Launch pad and five ship parts.'); if (p.ride) return; const y0 = p.y - (p.gk < .3 ? 40 : 16); for (const [dx, dy] of [[70, 0], [-70, 0], [90, -60], [-90, -60], [0, -90], [40, -130], [-40, -130]]) { const x = p.x + dx * p.face, y = y0 + dy; if (Phys.box(w, x - 27, y - 32, x + 27, y, false)) continue; FX.ring(this.x, this.y - 12, '#7fe6ff', 60, .4, 3); this.x = this.px = x; this.y = this.py = y; this.vx = this.vy = 0; this.a = 0; this.face = p.face; FX.ring(x, y - 12, '#7fe6ff', 80, .6, 4); FX.star(x, y - 12, '#ffffff', 26, .4); FX.dots(x, y - 12, '#7fe6ff', 30, 160); Snd.at('power', x, y); this.keep(); return; }
    Game.say('There is no room for the ship here. Try a more open place.');
  },
  near(d = 58) { const p = Game.me; return this.done && !p.ride && !p.dead && !this.seq && Math.abs(p.x - this.x) < d && p.y > this.y - 62 && p.y < this.y + 46; },
  prompt() { const p = Game.me; if (p.ride) return this.seq || hyp(this.vx, this.vy) > 90 || (Game.rec.flown > 2 && !this.gr && !Phys.ray(Game.world, this.x, this.y - 4, Math.PI / 2, 120)) ? '' : 'Get out'; return this.near() ? 'Fly the ship' : ''; },
  board(quiet) { const p = Game.me; if (p.dead) return; p.ride = true; p.act = null; p.hk = null; p.emo = null; p.free = false; p.vx = p.vy = 0; p.jetOn = false; p.go('sit'); this.seat(p); p.px = p.x; p.py = p.y; this.out = 0; if (!quiet) { Snd.at('jetOn', this.x, this.y); Snd.ui('equip'); FX.ring(this.x, this.y - 12, p.rig.sk.c1, 40, .4, 2); } if (!Game.rec.flown) { Game.rec.flown = 1; UI.banner('You have the controls', bindText('{left} {right} {up} {down} to fly, {sprint} to boost, click to shoot, right click for missiles, {use} to get out.')); } else if (!quiet) Game.rec.flown++; this.keep(); },
  leave(force) {
    const p = Game.me, w = Game.world; if (!p.ride) return; const low = force || p.gk < .3 || p.y / T < SPY || Game.creative || this.gr || !!p.jetItem || Phys.ray(w, this.x, this.y - 4, Math.PI / 2, 230); if (!low && !(this.out > 0)) { this.out = 2.4; Game.say('It is a long way down. Press again to jump out.'); return; } p.ride = false; this.seq = null; p.y = p.py = this.y; p.x = p.px = this.x; for (let i = 0; i < 14 && !Phys.free(p, w, p.x, p.y, p.h0); i++) p.y = p.py = p.y - 4; p.h = p.h0; p.vx = this.vx * .6; p.vy = Math.min(0, this.vy * .5) - (this.gr ? 150 : 60); p.top = p.y; p.go('air'); p.iv = Math.max(p.iv, .5); Snd.at('jump', p.x, p.y); FX.puff(p.x, p.y - 10, '#dfeef5', 8, 60); this.keep();
  },
  seat(p) { p.face = this.face; p.x = this.x + this.face * 7; p.y = this.y - 7; p.vx = this.vx; p.vy = this.vy; p.top = p.y; p.gr = false; p.seat = 6; p.hold = 0; p.crouch = false; p.h = Math.min(p.h, 22); },
  /* 3, 2, 1 */
  launch() {
    const p = Game.me, w = Game.world, q = this.spot(); if (!this.done || !q) return; if (hyp(this.x - q[0], this.y - q[1]) > 30) this.toPad(); for (let y = 6; y < 46; y++) for (let x = -2; x < 3; x++) if (Phys.wall(w, Math.floor(this.x / T) + x, Math.floor(this.y / T) - y, false)) return Game.say('Something is in the way. The pad needs open sky above it.'); UI.close(); this.board(1); this.seq = { t: 0, n: 0 };
  },
  countdown(p, w) {
    const q = this.seq; q.t += DT; const n = Math.floor(q.t); if (q.t < 3) { if (n + 1 > q.n) { q.n = n + 1; UI.banner(String(3 - n), ''); Snd.ui('discover'); } this.thr = damp(this.thr, .35 + q.t * .16, 4, DT); this.x = this.px + Math.sin(q.t * 71) * .4 * q.t; this.x = clamp(this.x, this.spot()[0] - 1.4, this.spot()[0] + 1.4); Cam.shake(.02 + q.t * .025); Snd.jet = 1; if (Game.tick % 2 === 0) for (const s of [-1, 1]) FX.puff(this.x + s * rnd(10, 40), this.y + 4, pick(['#e8e2da', '#c9c2bc', '#ffd9a0']), 1, 90, { size: rnd(4, 8), vy: -12 }); return; }
    if (q.n < 4) { q.n = 4; UI.banner('Lift-off', ''); Snd.at('boomBig', this.x, this.y); Cam.shake(.9); R.shockwave(this.x, this.y, 5); FX.boom(this.x, this.y + 6, '#ffb04a', 60); for (let i = 0; i < 40; i++) FX.puff(this.x + rnd(-20, 20), this.y + 4, pick(['#e8e2da', '#c9c2bc', '#8f8a90']), 1, 190, { size: rnd(5, 11), vy: -20 }); this.gr = false; }
    /* straight up through everything, faster and faster */
    this.thr = 1.6; this.boost = 1; this.gr = false; this.vy = toward(this.vy, -1500, (300 + (q.t - 3) * 620) * DT); this.vx = damp(this.vx, Ctl.x * 160, 2, DT); this.x += this.vx * DT; this.y += this.vy * DT; this.a = damp(this.a, 0, 3, DT); this.up = damp(this.up || 0, 1, 2.6, DT); Snd.jet = 1; Cam.shake(.05); const alt = this.y / T;
    if (alt < SPY - 70) { this.seq = null; this.vy = -520; UI.banner('Space', 'Follow the arrows on the left to worlds and stations.'); Snd.ui('discover'); }
  },
  fly(p, I, w) {
    this.t += DT; if (this.out > 0) this.out -= DT; if (this.cool > 0) this.cool -= DT; if (this.mis > 0) this.mis -= DT; this.px = this.x; this.py = this.y; if (this.seq) { this.countdown(p, w); this.trail(w); this.seat(p); return; }
    if (I.useKey && I.altHit) { this.leave(); if (!p.ride) return; }
    const sp = clamp((SPY + 60 - this.y / T) / 90, 0, 1), up = (I.jump || I.up ? -1 : 0) + (I.down ? 1 : 0), b = I.sprint && (I.x || up) ? 1 : 0, top = lerp(b ? 800 : 500, b ? 1320 : 680, sp) * (I.x && up ? .76 : 1), acc = lerp(3, 2.2, sp); this.boost = damp(this.boost, b, 5, DT); this.up = damp(this.up || 0, 0, 2.4, DT);
    this.vx = damp(this.vx, I.x * top, I.x ? acc : lerp(2, .8, sp), DT); this.vy = damp(this.vy, up * top, up ? acc : lerp(2.6, .9, sp), DT); if (I.x) this.face = I.x; this.thr = damp(this.thr, I.x || up ? .8 + b * .7 : .16, 7, DT); if (I.dash && !this.cdD) { this.cdD = .8; this.vx = I.dash * top * 1.25; FX.ring(this.x, this.y - 12, '#7fe6ff', 50, .35, 3); Snd.at('dash', this.x, this.y); } if (this.cdD) this.cdD = Math.max(0, this.cdD - DT);
    this.body(w); if (I.x || up) Snd.jet = 1; this.guns(p, I, w); this.ram(p); this.trail(w); this.seat(p); p.contact(w);
  },
  body(w) {
    const vx = this.vx, vy = this.vy; Phys.move(this, w, DT); if (this.gr) this.vy = Math.min(this.vy, 0); const hit = this.hitX ? Math.abs(vx) : this.hitY ? Math.abs(vy) : 0; if (hit > 250) { this.vx = this.hitX ? -vx * .35 : this.vx; this.vy = this.hitY ? -vy * .28 : this.vy; const x = this.x + this.hitX * 24, y = this.hitX ? this.y - 12 : this.hitY > 0 ? this.y : this.y - 26; FX.spark(x, y, '#ffcf8a', 20, 220, { white: 1 }); FX.puff(x, y, '#c8b8a8', 8, 70); Cam.shake(clamp(hit / 1200, .15, .7)); Snd.at('landHard', x, y); }
    const v = hyp(this.vx, this.vy), t = this.gr ? 0 : clamp(Math.atan2(this.vy, Math.max(150, Math.abs(this.vx))), -.85, .7) * clamp(v / 260, 0, 1); this.a = damp(this.a, t, 7, DT); this.gear = damp(this.gear, this.gr || Phys.ray(w, this.x, this.y - 4, Math.PI / 2, 46) ? 1 : 0, 9, DT);
  },
  guns(p, I, w) {
    if (UI.block()) return; const lv = Math.min(13, w.level(p.x, p.y)), d = 9 + hpAt(lv) * .13, f = this.face, a0 = I.mouse ? Math.atan2(I.wy - this.y + 12, I.wx - this.x) : f > 0 ? this.a : Math.PI - this.a; if (I.fire && this.cool <= 0) { this.cool = .13; this.side *= -1; if (I.mouse && Math.abs(I.wx - this.x) > 20) this.face = I.wx > this.x ? 1 : -1; const x = this.x + Math.cos(a0) * 40, y = this.y - 12 + Math.sin(a0) * 30 + this.side * 5; Shots.add({ x, y, a: a0, sp: 900 + hyp(this.vx, this.vy) * .5, dmg: d, by: p, c: p.rig.sk.c1, r: 3.6, len: 18, life: .8, crit: p.crit(), kb: 90 }); FX.flash(x, y, p.rig.sk.c1, 1, .08); FX.star(x, y, '#ffffff', 6, .08); Snd.at('blast', x, y); }
    if (I.alt && this.mis <= 0) { this.mis = 1.1; for (const s of [-1, 1]) Shots.add({ k: 'orb', x: this.x - f * 6, y: this.y - 8, a: a0 + s * .3, sp: 460, acc: .8, home: 5, dmg: d * 3.4, by: p, c: '#ffb04a', r: 4.4, life: 1.9, boom: 56, kb: 200 }); Snd.at('boomer', this.x, this.y); }
  },
  ram(p) { const v = hyp(this.vx, this.vy); if (v < 330) return; const b = [this.x - 34, this.y - 28, this.x + 34, this.y + 2]; for (const e of Game.targets(p)) { if (!overlap(b, e.box()) || (this.hitT.get(e) || 0) > Game.tick) continue; this.hitT.set(e, Game.tick + 40); Game.damage(e, 14 + hpAt(Math.min(12, e.lvl || 4)) * v * .0007, { by: p, kb: 260, dx: Math.sign(this.vx) || 1, up: 1, kind: 'ram' }); Cam.shake(.3); FX.star(e.cx, e.cy, '#ffffff', 14, .2); p.iv = Math.max(p.iv, .35); } if (this.hitT.size > 60) this.hitT.clear(); },
  /* where a point of the ship is right now */
  at(x, y) { const a = this.ang(), s = Math.sin(a), c = Math.cos(a), X = x * this.face; return [this.x + X * c - y * s, this.y - 13 + X * s + y * c]; }, ang() { return this.a * this.face - (this.up || 0) * 1.45 * this.face; },
  trail(w) {
    const k = this.thr, y = this.y / T, sp = y < SPY; if (k > .25) for (const q of [-7, 5]) { const [x, Y] = this.at(-44, q), a = this.ang() + (this.face > 0 ? Math.PI : 0), v = 160 + k * 160; if (Game.tick % (k > 1 ? 1 : 2) === 0) FX.add('spark', x, Y, Math.cos(a) * v + this.vx * .4 + rnd(-20, 20), Math.sin(a) * v + this.vy * .4 + rnd(-20, 20), rnd(.2, .5), k > 1 ? 2 : 1, pick(['#ffb04a', '#ff7a2a', '#fff0b0', '#7fe6ff']), 0, 1); if (!sp && Game.tick % 3 === 0) FX.puff(x, Y, '#d8d2cc', 1, 20, { size: rnd(2, 4), a: .5 }); }
    /* coming home hot */
    const hot = !sp && y > SPY && y < -100 && this.vy > 330 ? clamp((this.vy - 330) / 400, 0, 1) : 0; this.heat = damp(this.heat, hot, 3, DT); if (this.heat > .1) { for (let i = 0; i < 3; i++) { const [x, Y] = this.at(rnd(-30, 38), 14); FX.add('ember', x, Y, rnd(-30, 30), -this.vy * .25 - rnd(40, 120), rnd(.3, .7), rnd(1, 2.6), pick(['#ffb04a', '#ff7a2a', '#fff0b0'])); } Cam.shake(.03 * this.heat); }
  },
  /* parked: it settles down softly, or hangs still where nothing pulls */
  rest(w, p) { this.t += DT; if (this.cool > 0) this.cool -= DT; this.px = this.x; this.py = this.y; if (hyp(this.x - p.x, this.y - p.y) > 1500) { this.vx = this.vy = 0; return; } const g = Space.gkAt(w, this.x, this.y - 6); this.vx = damp(this.vx, 0, this.gr ? 9 : 1.4, DT); this.vy = g < .05 ? damp(this.vy, 0, 1.4, DT) : Math.min(this.vy + 420 * g * DT, 150); const q = this.spot(); if (q && Math.abs(this.x - q[0]) < 34 && this.y >= q[1] - 3 && this.y < q[1] + 9 && w.fgAt(this.S.pad[0], this.S.pad[1]) === B_('launch_pad')) { this.y = q[1]; this.vy = 0; this.gr = true; } else Phys.move(this, w, DT); this.thr = damp(this.thr, this.gr ? 0 : .16, 4, DT); this.a = damp(this.a, 0, 5, DT); this.up = damp(this.up || 0, 0, 3, DT); this.boost = 0; this.heat = 0; this.gear = damp(this.gear, this.gr || g > .05 ? 1 : 0, 6, DT); },
  tick() {
    const p = Game.me, w = Game.world; if (Game.mode !== 'play' || !p) return; if (this.rec !== Game.rec) this.load(); Space.tick(); if (p.dead && p.ride) { p.ride = false; this.seq = null; } if (this.done && !p.ride) this.rest(w, p); if (typeof Car !== 'undefined' && Car.on) return; if (this.done && Game.tick % 20 === 0) this.keep();
  },
  view(a) { this.rx = lerp(this.px, this.x, a); this.ry = lerp(this.py, this.y, a); },

  /* ----- how it looks: painted pixel by pixel, like everything alive ----- */
  mats(c1, c2) {
    if (this.mk === c1 + c2) return this.M; this.mk = c1 + c2; const seams = (u, v, t) => { const g = Math.abs(v + .5 - u * .03) < .55 || Math.abs(u + 13) < .5 || Math.abs(u - 6) < .5 || Math.abs(u - 24) < .5; if (v > 1.6 - u * .04 && v < 5 - u * .05) return t + 10; if (v >= 5 - u * .05 && v < 6.2 - u * .05) return t - .3; const riv = (Math.abs(Math.abs(u + 13) - 2) < .5 || Math.abs(Math.abs(u - 6) - 2) < .5) && (Math.floor(v) & 1); return t - (g ? .3 : riv ? .22 : 0) + (grain(u, v) - .5) * .05; };
    return this.M = { hull: MT('#dbe3f0', { sh: '#26306a', hi: '#ffffff', m2: MT(c1, { sh: '#1d1047' }), p: seams }), dark: MT('#5b6580', { sh: '#121433' }), eng: MT('#6f7a96', { sh: '#121433', m2: MT('#ff8a3c'), p: (u, v, t) => Math.abs(u + 32) < 1.1 ? t + 10.1 : Math.abs(u + 38) < .6 || Math.abs(u + 27) < .6 ? t - .28 : t }), noz: MT('#39405a'), gold: MT('#ffc23c', { sh: '#7a2a1a', hi: '#fff6c8', m2: MT('#5b6580'), p: (u, v, t) => Math.abs(u + 10) < 1.1 || Math.abs(u - 6) < 1.1 ? t + 10 : t }), wing: MT(c2, { sh: '#1d1047', m2: MT('#dbe3f0', { sh: '#26306a' }) }), shield: MT('#8a3b30', { sh: '#1a0d22' }), frame: MT('#c6d0e2', { sh: '#26306a' }), glass: MT('#4fb7e6', { sh: '#101a4a' }), leg: MT('#8d97ad', { sh: '#121433' }) };
  },
  /* back: what sits behind the pilot; the rest goes in front. has(k) says which parts are there */
  paint(P, o) {
    const M = this.mats(o.c1, o.c2), t = o.t || 0, H = k => o.parts.includes(k); P.push().scale(o.face, 1).turn(o.a * o.face + 0);
    if (o.back) { if (H('wings')) P.poly(M.wing, [-20, -5, -33, -6, -44, -22, -37, -22], { t: .3, bev: 1.2 }); if (H('cabin')) { P.body(M.noz, 1, [3, -9, 9.4, 12, -9, 9.4]); P.poly(M.dark, [-1, -1, -3, -15, 1, -16, 4, -3], { t: .35 }); } P.pop(); return; }
    const g = o.gear || 0; if (H('hull') && g > .05) for (const x of [-20, 16]) { P.limb(M.leg, x, 8, 1.6, x + (x < 0 ? -3 : 3) * g, 8 + 6 * g, 1.2); P.limb(M.leg, x - 4, 8 + 6 * g, 1.1, x + 5, 8 + 6 * g, 1.1); }
    if (H('engine')) for (const y of [-7, 5]) { P.body(M.eng, 1, [-39, y, 4.6, -24, y, 5.8]); P.body(M.noz, 1, [-43.5, y, 4.4, -41, y, 3.6]); P.dot(uc(o.thr > .5 ? '#fff6d0' : '#ff8a3c'), -45.5, y, 2, 4); }
    if (H('tank')) { P.body(M.gold, 1, [-13, 11, 5, 9, 11.4, 5]); P.limb(M.leg, -2, 5, 1.2, -2, 9, 1.2); }
    if (H('hull')) { P.body(M.hull, 5, [-28, -1, 8.6, 4, -.4, 10.4, 4, -.4, 10.4, 33, 2.4, 3.6]); P.poly(M.dark, [31, 0, 40, 2.6, 31, 5.4], { t: .6, bev: 1 }); P.line(P.tone(M.dark, 5), 40, 2.6, 47, 2.6); for (let i = 0; i < 3; i++) P.dot(uc(i === Math.floor(t * 3) % 3 ? '#fff6c0' : '#ffb04a'), -22 + i * 4, -4, 2, 2); }
    if (H('cabin')) { const fr = M.frame; for (let i = 0; i < 15; i++) { const q0 = Math.PI + i / 15 * Math.PI, q1 = Math.PI + (i + 1) / 15 * Math.PI, f = q => [8 + Math.cos(q) * 14.4, -6 + Math.sin(q) * 14.6]; const [x0, y0] = f(q0), [x1, y1] = f(q1); P.line(P.tone(fr, i < 6 ? 6 : i < 10 ? 5 : 3), x0, y0, x1, y1); P.line(P.tone(fr, i < 6 ? 4 : 2), x0 * .94 + .5, y0 * .94 - .4, x1 * .94 + .5, y1 * .94 - .4); } P.body(fr, 1, [-7, -5.4, 1.5, 23, -4.6, 1.5]); for (let i = 0; i < 5; i++) P.glint(uc(i < 3 ? '#e8fbff' : '#9fdcf5'), -3.4 + i * .9, -11 - i * 1.5); P.glint(uc('#ffffff'), 18, -11, 1, 2); }
    if (H('wings')) { P.poly(M.wing, [10, 3, -14, 4, -34, 18, -24, 18.6], { t: .62, bev: 1.6, p: (u, v, q) => v > 14 ? q + 10 : Math.abs(u + v * 1.5 + 2) < 1 ? q - .3 : q }); P.poly(M.shield, [-24, 18.6, -34, 18, -30, 20.6, -20, 20.4], { t: .5 }); P.dot(uc(Math.sin(t * 6) > 0 ? '#ff4a5a' : '#7a1a2a'), -33, 17.6, 2, 2); P.dot(uc(Math.sin(t * 6) < 0 ? '#5affa0' : '#1a5a3a'), -40, -21, 2, 2); }
    P.pop();
  },
  sprite(o, slot) { const cv = this[slot] || (this[slot] = mkCanvas(132, 132)); PX.begin(132, 132, 66, 66, o.lit === undefined ? 1 : o.lit); this.paint(PX, o); PX.end(cv, {}); return cv; },
  look(back) { const p = Game.me, sk = p.rig.sk, ang = this.ang() * this.face; return { parts: this.done ? ['hull', 'engine', 'tank', 'cabin', 'wings'] : this.S.parts, c1: sk.c1, c2: sk.c2, face: this.face, a: ang, thr: this.thr, t: R.time || 0, gear: this.gear, back, lit: Math.max(.45, lum(this.rx, this.ry - 14)) }; },
  flames(e, X, Y) {
    const k = this.thr; if (k < .1) return; e.save(); e.translate(X, Y); e.rotate(this.ang()); e.scale(this.face, 1); const t = R.time || 0; for (const y of [-7, 5]) { const L = (8 + k * 26 + this.boost * 16) * (1 + Math.sin(t * 57 + y) * .12), w = 3 + k * 1.3; al(e, .5); e.imageSmoothingEnabled = true; e.drawImage(haze('#ff9a3c'), -46 - L * .4 - 18, y - 18, 36, 36); al(e, .92); for (const [q, c, h] of [[1, '#ff6a2a', w], [.72, '#ffc04a', w * .72], [.42, '#fffbe0', w * .46]]) { e.fillStyle = c; e.beginPath(); e.moveTo(-45, y - h); e.quadraticCurveTo(-45 - L * q * .5, y - h * .9, -45 - L * q, y + Math.sin(t * 41 + y) * 1.2); e.quadraticCurveTo(-45 - L * q * .5, y + h * .9, -45, y + h); e.fill(); } }
    if (this.heat > .05) { al(e, this.heat * .8); e.drawImage(haze('#ff8a2a'), -50, -34, 110, 90); } al(e, 1); e.restore();
  },
  draw(e, p) {
    const X = Math.round(this.rx * 2) / 2, Y = Math.round((this.ry - 13 - (this.gr || this.on ? 0 : Math.sin(this.t * 1.6) * 1.5)) * 2) / 2, put = (b, s) => { e.imageSmoothingEnabled = false; al(e, 1); e.drawImage(this.sprite(this.look(b), s), X - 66, Y - 66); }; this.flames(e, X, Y); put(true, 'cvB');
    if (p) { e.save(); e.translate(X, Y); e.rotate(this.ang()); e.beginPath(); e.arc(this.face * 8, -6, 13.6, Math.PI, TAU); e.rect(this.face * 8 - 14, -7, 28, 12); e.clip(); e.scale(.94, .94); const S = p.S, nh = p.noHold; e.translate(-S.x + this.face * 8, -S.y + 5.6); p.noHold = true; p.drawIn(e); p.noHold = nh; e.restore(); } put(false, 'cvF');
  },
};
{
  const h = Player.prototype.hurt, d = Player.prototype.draw, st = Game.step, db = Game.drawBack, it = Game.interact, us = Game.useItem, ac = Game.act, lt = Game.lights, sm = Game.summon;
  Player.prototype.hurt = function (n, o = {}) { return this.ride ? h.call(this, n * .4, Object.assign({}, o, { kb: 0 })) : h.call(this, n, o); };
  Player.prototype.drawIn = d; Player.prototype.draw = function (e) { return this.ride && this === Game.me ? Ship.draw(e, this) : d.call(this, e); };
  Game.step = function () { st.call(this); Ship.tick(); };
  Game.drawBack = function (s, g, e, a) { db.call(this, s, g, e, a); if (this.mode !== 'play' || !this.me) return; Ship.view(a); if (Ship.done ? !Ship.on && FX.onView(Ship.x, Ship.y, 90) : Ship.S.parts.length) { if (!Ship.done) { const q = Ship.spot(); if (!q || this.world.fgAt(Ship.S.pad[0], Ship.S.pad[1]) !== B_('launch_pad')) return; Ship.rx = q[0]; Ship.ry = q[1]; Ship.gr = true; Ship.gear = 1; Ship.a = 0; Ship.face = 1; Ship.thr = 0; } Ship.draw(e); } };
  Game.interact = function (I, hit) { const p = this.me; if (p.ride) return true; if (hit && Ship.near(I.useKey ? 58 : 80) && (I.useKey || (I.mouse && Math.abs(I.wx - Ship.x) < 46 && Math.abs(I.wy - Ship.y + 13) < 26))) { const t = I.useKey ? null : this.tileAt(p, I, 92); if (!t || !BLOCKS[this.world.fgAt(...t)].act) { Ship.board(); return true; } } return it.call(this, I, hit); };
  Game.useItem = function (p, q, i) { if (q.key === 'ship_caller') { Ship.call(); return true; } if (q.key.startsWith('ship_')) { this.say('Fit it at a Launch pad.'); return true; } return us.call(this, p, q, i); };
  Game.act = function (x, y, b, p) { if (b.act === 'launch') { Ship.S.pad = [x, y]; UI.open('ship'); return true; } return ac.call(this, x, y, b, p); };
  Game.lights = function (L) { lt.call(this, L); if (this.mode !== 'play' || !this.me || !Ship.done || !FX.onView(Ship.x, Ship.y, 200)) return; const f = Ship.face, a = Ship.ang(); L.add(Ship.rx, Ship.ry - 16, [.5, .75, .9], .8); if (Ship.thr > .1) L.add(Ship.rx - f * 46, Ship.ry - 12, [1.1, .6, .25], .5 + Ship.thr * .7); if (Ship.on) for (const d of [60, 120, 190]) L.add(Ship.rx + Math.cos(a) * d * f, Ship.ry - 12 + Math.sin(a) * d * f, [.9, .95, 1], .9 - d * .002); };
}

/* ----- the launch pad window ----- */
UI.W.ship = function (B) {
  const box = el('div', 'shw'), L = el('div', 'shl'), cv = el('canvas', 'shc'), A = el('div', 'sha'), g = cv.getContext('2d'), p = Game.me; cv.width = cv.height = 132; L.append(cv, el('p', 'hint', '')); box.append(L, A); B.append(box);
  const loop = () => { if (!cv.isConnected) return; const S = Ship.S, sk = p.rig.sk, o = { c1: sk.c1, c2: sk.c2, face: 1, a: -.06 + Math.sin(Game.t * 1.3) * .03, thr: .2, t: Game.t, gear: 1, lit: 1 }, all = PARTS.map(q => q[0]); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 132, 132); const both = (parts, k) => { g.globalAlpha = k; for (const b of [true, false]) g.drawImage(Ship.sprite(Object.assign({ parts, back: b }, o), 'cvW'), 0, Math.round(Math.sin(Game.t * 1.7) * 1.5)); g.globalAlpha = 1; }; if (S.parts.length < 5) both(all, .2); if (S.parts.length) both(S.parts, 1); requestAnimationFrame(loop); };
  const draw = () => {
    A.textContent = ''; const S = Ship.S, n = S.parts.length, H = L.lastChild; H.textContent = n < 5 ? `${n} of 5 parts fitted` : 'Ready to fly'; for (const [k, name, , d] of PARTS) {
      const has = S.parts.includes(k), r = el('div', 'tr shp' + (has ? ' has' : '')), m = el('div', 'shm'), R0 = RBY['ship_' + k][0], bag = Bag.count(p.inv, 'ship_' + k) > 0; m.append(el('b', '', name)); if (has) m.append(el('span', 'hint', 'Fitted')); else if (bag) m.append(el('span', 'hint', 'In your bag, ready to fit')); else { const q = el('div', 'rowb nd'); for (const [i, c] of R0.in) { const h = Bag.count(p.inv, i), w = el('span', 'shi'), ic = icn(wantIcon(i)); ic.title = wantName(i); w.append(ic, el('em', h >= c || Game.creative ? 'ok' : '', `${h} / ${c}`)); q.append(w); } m.append(q); } r.append(icn('ship_' + k), m); r.title = d;
      if (!has) { const b = UI.btn(bag ? 'Fit it' : 'Build', 'btn sm' + (bag || Game.canCraft(R0, 1) ? ' go' : ''), () => { if (bag) { if (!Game.creative) Bag.take(p.inv, 'ship_' + k, 1); } else { if (!Game.canCraft(R0, 1)) return; if (!Game.creative) for (const [i, c] of R0.in) Bag.take(p.inv, i, c); Game.ev('craft'); } UI.dirty = 1; Ship.fit(k); if (A.isConnected) draw(); }); b.disabled = !bag && !Game.canCraft(R0, 1); r.append(b); } A.append(r); }
    if (Ship.done) { const w = el('div', 'rowb'); w.append(UI.btn('Launch', 'btn go', () => Ship.launch()), UI.btn('Bring the ship here', 'btn', () => { Ship.toPad(); Snd.ui('equip'); UI.close(); })); if (!p.inv.some(s => s && s.k === 'ship_caller')) w.append(UI.btn('Take a ship caller', 'btn', () => { Game.give('ship_caller', 1); draw(); })); A.append(w, el('p', 'hint', bindText('Step up to the ship and press {use} to fly by hand. A Ship caller brings it to you anywhere.'))); } else A.append(el('p', 'hint', 'Ferrox and cuprel come from ore underground. Baked clay and glass come out of a Kiln, globgel out of Globs.'));
  }; draw(); requestAnimationFrame(loop);
};

/* ----- arrows to worlds, stations, home and the ship ----- */
const Nav = {
  t: 0, box: null,
  tick(dt) {
    if ((this.t += dt) < .15) return; this.t = 0; const p = Game.me, w = Game.world, up = p.y / T < SPY + 60; if (!this.box) { this.box = el('div'); this.box.id = 'spnav'; $('vit').appendChild(this.box); } const sp = up || p.ride, G = Drops.piles(), show = Game.mode === 'play' && !!(sp || G.length), L = []; for (const g of G.slice(-3)) { const s = Math.max(0, Math.ceil(g.left)); L.push([`Your things ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, g.x, g.y, s < 60 ? '#ff5a6a' : '#ffb84d', 0]); } this.box.classList.toggle('on', show); if (!show) return;
    if (up) { for (const [, P] of (Space.list || []).slice(0, 2)) L.push([P.name, P.x * T, P.y * T, P.k.map, P.r * T]); const v = w.townsNear(p.x, p.y, 4200).slice(0, 2); for (const q of v) if ('oz'.includes(q.v.k[0])) { L.push([q.v.name, q.v.cx * T, (q.v.y - 8) * T, CIVS[q.v.civ].c1, 300]); break; } }
    const h = Game.rec.spawn || Game.spawn; if (sp) L.push(['Home', h[0], h[1], '#fff3dc', 60]); if (sp && !p.ride && Ship.done) L.push(['Ship', Ship.x, Ship.y, '#7fe6ff', 30]); while (this.box.children.length < L.length) { const r = el('div'); r.append(el('i'), el('b'), el('em')); this.box.appendChild(r); } while (this.box.children.length > L.length) this.box.lastChild.remove();
    L.forEach(([n, x, y, c, r], i) => { const q = this.box.children[i], d = Math.max(0, hyp(x - p.x, y - p.y) - r) / T; q.firstChild.style.transform = `rotate(${Math.round(Math.atan2(y - p.y, x - p.x) * 57.3)}deg)`; q.style.setProperty('--c', c); q.children[1].textContent = n; q.children[2].textContent = d < 8 ? 'here' : Math.round(d).toLocaleString('en-US'); });
  },
};
{ const f = UI.hud; UI.hud = function (dt) { f.call(this, dt); Nav.tick(dt); }; }
