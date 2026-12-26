'use strict';
/* War in the air. Once a war starts, the other side sends jets, bombs and guided missiles:
   a first strike soon after the declaration, more now and then while the war lasts, and air support in every battle.
   Everything that flies here can be shot down, by you, your soldiers or your turrets. A roof or solid ground stops most of a blast. */
Object.assign(SFX, {
  siren: [['sawtooth', 300, 640, 1, .1], ['sawtooth', 640, 300, 1, .1, 1], ['sawtooth', 300, 640, .8, .08, 2]], whistle: [['sine', 1500, 380, .95, .07]],
  launch: [['n', 'lowpass', 260, 2200, 1, .4], ['sawtooth', 90, 210, .7, .07]], flyby: [['n', 'bandpass', 420, 2600, .55, .3, 0, .8], ['n', 'bandpass', 2600, 300, .8, .28, .5, .8], ['sawtooth', 210, 80, 1.2, .05]],
});
for (const [k, n, cls, o] of [['war_jet', 'War jet', 'WarJet', { w: 46, h: 18, hp: 1.5, dmg: 1, def: 1.2, metal: 1, loot: [G1('bar_ferrox', 2, 4, .9), G1('circuit', 1, 2, .5), G1('embercoal', 1, 3, .6), G1('gear_cuprel', 1, 2, .5)], d: 'Drops bombs and fires at the ground. Shoot it down before it turns around.' }], ['war_missile', 'Missile', 'WarMissile', { w: 18, h: 14, hp: .32, dmg: 1.5, def: .5, metal: 1, loot: [], d: 'Flies to the red circle. Move away, or shoot it in the air.' }]])
  mob(k, n, cls, '#ff6a5a', Object.assign({ kb: 0, touch: 0, fly: 1, hide: 1, aggro: 900, glow: .5 }, o));

const Air = {
  B: [], Q: [], wait: 60, t0: 0, warned: new Set(), advT: {}, mendT: 0,
  clear() { this.B.length = this.Q.length = 0; this.wait = rnd(50, 90); this.warned.clear(); this.advT = {}; },
  at(c) { return Nat.st(c) === 'war'; },
  up(s) { return Ents.a.reduce((n, m) => n + (m.avia && !m.dead && !m.down && (!s || m.side === s) ? 1 : 0), 0); },
  /* does this people have a super advanced city around here? */
  adv(c) { const q = this.advT[c]; if (q && Game.tick - q[0] < 1200) return q[1]; const w = Game.world, p = Game.me, i0 = w.cellAt(Math.floor(p.x / T)); let a = 0; if (this.sp(p.y)) a = w.townsNear(p.x, p.y, 6000).some(o => o.v.adv && o.v.civ === c) ? 1 : 0; else for (let i = i0 - 6; i <= i0 + 6 && !a; i++) { const v = w.villageOf(i); if (v && v.adv && v.civ === c) a = 1; } this.advT[c] = [Game.tick, a]; return a; },
  tech(c) { return clamp(1 + (Game.world.day > 5 ? 1 : 0) + (this.sp(Game.me.y) ? 1 : 0) + (this.adv(c) ? 2 : 0), 1, 4); },
  level(c, x, y) { return Math.max(1, Game.world.level(x, y) + (this.adv(c) ? 1.5 : 0)); },
  /* the first solid thing under the open sky at x, so roofs take the hit */
  land(x, y, up = 300, far) { const w = Game.world, X = Math.floor(x / T), Y = Math.floor((y - up) / T); if (w.solid(X, Y)) return y; for (let q = 0; q < 75; q++) if (w.solid(X, Y + q)) { const g = (Y + q) * T; return !far && this.sp(y) && g > y + 70 ? y : g; } return y; },
  /* up in space, and is there nothing to stand on below him? Then it is a dogfight: no bombs, shots from the side */
  sp(y) { return y / T < SPY && !Game.world.menu; }, open(x, y) { if (!this.sp(y)) return false; const w = Game.world, X = Math.floor(x / T), Y = Math.floor(y / T); for (let i = -1; i < 2; i++) for (let q = -1; q < 7; q++) if (w.solid(X + i * 2, Y + q)) return false; return true; },
  under(x, y) { const w = Game.world, z = w.zone(x, y); return !(BIOME[z] && BIOME[z].space) && y / T - w.surf(x / T) > 14; },
  from(c, p) { if (p.ride && Math.abs(Ship.vx) > 260) return Math.sign(Ship.vx); const q = Game.world.nearestVillage(p.x, p.y, 3400); return q && q.v.civ === c && Math.abs(q.v.cx * T - p.x) > 300 ? Math.sign(q.v.cx * T - p.x) : chance(.5) ? 1 : -1; },
  later(s, fn) { this.Q.push([s, fn]); },

  jet(c, x, y, o = {}) { const s = o.side || c, m = Ents.spawn('war_jet', x, y, this.level(c, x, y), Object.assign({ side: s, civ: c, keep: 1, avia: 1, tech: this.tech(c), dir: o.dir || 1, seed: rint(1, 1e9) }, o)); if (m) Snd.at('flyby', x, y); return m; },
  missile(c, x, y, tx, ty, o = {}) { const m = Ents.spawn('war_missile', x, y, this.level(c, tx, ty), Object.assign({ side: c, civ: c, keep: 1, avia: 1, p0: [x, y], p2: [tx, ty], smart: this.tech(c) > 2 ? 1 : 0, seed: rint(1, 1e9) }, o)); if (m) { Snd.at('launch', x, y); FX.puff(x, y, '#cfc6bd', 12, 70, { r: 14, size: 4 }); } return m; },
  salvo(c, n, o = {}) {
    const p = o.at || Game.me, low = this.under(p.x, p.y), s = o.dir || this.from(c, p); for (let i = 0; i < n; i++) this.later(i * .55, () => { const q = o.at || Game.me, d = i ? (i & 1 ? 1 : -1) * (54 + (i >> 1) * 62) : 0, tx = q.x + d + rnd(-12, 12), ty = low ? q.y : this.land(tx, q.y); let x, y; if (o.v) { x = o.v.cx * T + (Math.abs(o.v.cx * T - q.x) < 160 ? s * 260 : 0) + rnd(-50, 50); y = Nat.floor(x, o.v.y * T, 16) || o.v.y * T; } else { x = q.x + s * rnd(620, 760); y = q.y - (this.open(q.x, q.y) ? rnd(-300, 300) : rnd(260, 420)); } this.missile(c, x, y, tx, ty, { low, side: o.side || c }); });
  },
  flight(c, n, o = {}) { const p = o.at || Game.me, s = o.dir || this.from(c, p); for (let i = 0; i < n; i++) this.later(i * 1.1, () => { const q = o.at || Game.me; this.jet(c, q.x + s * (640 + i * 40), this.open(q.x, q.y) ? q.y + rnd(-190, 150) : q.y - 230 - i * 34, { dir: -s, side: o.side || c, goal: o.goal || null }); }); },
  /* one strike on you or your town */
  strike(c, first) {
    const C = CIVS[c], k = this.tech(c), adv = this.adv(c), kind = first ? 'jets' : adv && chance(.45) ? 'both' : chance(.5) ? 'jets' : 'missiles', nj = Math.min(3, 1 + (k >> 1)), nm = 1 + k; Snd.ui('siren'); const S = this.sp(Game.me.y), J = S ? 'star jet' : 'jet', w = kind === 'missiles' ? `${nm} missiles from the ${C.n}` : kind === 'jets' ? `${nj > 1 ? nj + ' ' + J + 's' : 'A ' + J} of the ${C.n}` : `${S ? 'Star jets' : 'Jets'} and missiles of the ${C.n}`;
    if (!this.warned.has(c)) { this.warned.add(c); UI.banner(S ? 'Under attack' : 'Air raid', `${w}. ${S ? 'Shoot them down, or outrun them' : 'Get under a roof, or shoot them down'}.`); } else UI.toast(`${S ? 'Under attack' : 'Air raid'}: ${w}.`, C.c1); if (kind !== 'missiles') this.later(2.4, () => this.flight(c, nj)); if (kind !== 'jets') this.later(kind === 'both' ? 6 : 2.4, () => this.salvo(c, nm)); for (const [, L] of Civ.on) for (const n of L) if (n.town && !n.dead && chance(.5) && n.say) n.say(pick(['Get inside!', 'Take cover!', 'Jets!', 'Under the roof, quick!']), 2.6);
  },

  /* ----- explosions ----- */
  blast(x, y, r, dmg, o) {
    FX.boom(x, y, o.c || '#ffa54a', r); FX.puff(x, y - 4, '#6a5f66', 10, 60, { r: r * .4, size: 4 }); FX.flash(x, y, '#ffd9a0', 2, .22); Snd.at('boomBig', x, y); if (FX.onView(x, y, 160)) Cam.shake(clamp(r / 150, .15, .5)); const p = Game.me, s = o.side, w = Game.world;
    if (p && !p.dead && Nat.vs(s, 'me')) { const d = hyp(clamp(x, p.x - 5, p.x + 5) - x, clamp(y, p.y - p.h, p.y) - y); if (d < r) { const open = Phys.clear(w, x, y - 6, p.x, p.y - 16); if (open || d < r * .4) p.hurt(dmg * (1 - d / r * .5) * (open ? 1 : .35), { from: o.by, dx: Math.sign(p.x - x) || 1, kb: 240, shot: 1, name: o.name || 'a bomb' }); } }
    for (const m of Ents.a.slice()) { if (m.dead || m.down || m === o.by || !Nat.vs(s, Nat.side(m))) continue; const b = m.box(), d = hyp(clamp(x, b[0], b[2]) - x, clamp(y, b[1], b[3]) - y); if (d < r) strikeMob(m, dmg * (1 - d / r * .5), { by: { side: s, x, y }, dx: Math.sign(m.cx - x) || 1, kb: 190, up: 1, kind: 'blast' }); }
    if (!Nat.b && !Nat.sk) this.crater(x, y, r);
  },
  /* a hit leaves a hole. Chests, machines, furniture, doors and trees are spared, and near your town or in a building everything is put back later */
  crater(x, y, r) {
    const w = Game.world, X = Math.floor(x / T), Y = Math.floor(y / T), R = clamp(r / T * .5, 1, 2.6), F = Civ.D.fix || (Civ.D.fix = []), i0 = w.cellAt(X); for (let i = i0 - 1; i <= i0 + 1; i++) { const v = w.villageOf(i); if (v && X >= v.x0 - 3 && X <= v.x1 + 3 && Math.abs(Y - v.y) < 70) return; } if (Y < SPY) for (const { v } of w.townsNear(x, y, 1100)) if (X >= v.x0 - 3 && X <= v.x1 + 3 && Math.abs(Y - v.y) < 60) return;
    const town = Civ.D.t.some(t => Math.abs(t.x - X) < 90 && Math.abs(t.y - Y) < 70); if (F.length > 500) return; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      if (hyp(i, j) > R) continue; const cx = X + i, cy = Y + j, b = BLOCKS[w.fgAt(cx, cy)]; if (!b.id || b.solid !== 1 || b.furn || b.mach || b.trunk || b.door || b.noItem || b.hard > 60 || (b.fw || 1) * (b.fh || 1) > 1 || w.te.has(cx + ',' + cy)) continue; const u = BLOCKS[w.fgAt(cx, cy - 1)]; if (u.id && (u.furn || u.mach || u.trunk || u.door)) continue;
      if (town || !b.nat) F.push([cx, cy, b.key]); if (u.id && !u.solid) w.setFg(cx, cy - 1, 0); w.setFg(cx, cy, 0); if (chance(.5)) FX.chips(cx * T + 6, cy * T + 6, b.col, 3, 140);
    }
  },
  mend() {
    const F = Civ.D.fix; if (!F || !F.length || this.up() || this.B.length || this.Q.length || Game.raid) { this.mendT = 0; return; } this.mendT += DT; if (this.mendT < 9 || Game.tick % 7) return; const w = Game.world, p = Game.me; if (!this.mendS) { this.mendS = 1; if (F.length > 3) UI.toast('The holes from the bombs are being repaired.', '#8dffb0'); }
    let k = -1; for (let i = F.length - 1; i >= 0 && k < 0; i--) if (w.has(F[i][0] >> 5, F[i][1] >> 5)) k = i; if (k < 0) return; F.sort((a, b) => a[1] - b[1]); k = -1; for (let i = F.length - 1; i >= 0 && k < 0; i--) if (w.has(F[i][0] >> 5, F[i][1] >> 5) && !(Math.abs(F[i][0] * T + 6 - p.x) < 14 && F[i][1] * T < p.y + 2 && F[i][1] * T > p.y - 46)) k = i; if (k < 0) return;
    const [x, y, key] = F.splice(k, 1)[0], b = BLOCK[key]; if (b && !BLOCKS[w.fgAt(x, y)].solid) { w.setFg(x, y, b.id); FX.dots(x * T + 6, y * T + 6, '#8dffb0', 3, 30); if (FX.onView(x * T, y * T, 20)) Snd.at('place', x * T, y * T); } if (!F.length) this.mendS = 0;
  },

  bomb(m, o) { this.B.push(Object.assign({ x: m.x, y: m.y, px: m.x, py: m.y, vx: m.vx, vy: 30, t: 0, r: 50, side: m.side, by: m, dmg: m.dmg * 1.15, gy: this.land(m.x, m.y + 300, 300, 1) }, o)); Snd.at('whistle', m.x, m.y); },
  tick() {
    const p = Game.me, w = Game.world; for (let i = this.Q.length - 1; i >= 0; i--) if ((this.Q[i][0] -= DT) <= 0) { const f = this.Q.splice(i, 1)[0][1]; if (!p.dead) f(); }
    for (let i = this.B.length - 1; i >= 0; i--) { const b = this.B[i]; b.px = b.x; b.py = b.y; b.t += DT; b.vy += 380 * DT; b.x += b.vx * DT; b.y += b.vy * DT; if (Game.tick % 4 === 0) FX.add('puff', b.x, b.y, 0, -4, .4, 1.8, '#8a8494', 0, 1, { a: .3 }); if (w.solidPx(b.x, b.y + 3) || b.t > 6) { this.B.splice(i, 1); if (b.t <= 6) this.blast(b.x, b.y, b.r, b.dmg, { side: b.side, by: b.by }); } }
    if (!Nat.ok) return; this.mend(); if (Game.peaceful || p.dead) return; const B = Nat.b, r = Game.raid && Game.raid.civ ? Game.raid : null, S = Nat.sk, n = this.up() + this.Q.length;
    if (B) { if (Nat.st(B.c) !== 'war') return; /* a battle in their village: they call for help from the air */
      if (B.air === undefined) { B.air = 6; B.an = 0; } const far = hyp(B.v.cx * T - p.x, B.v.y * T - p.y) > 900; if (!far && B.out + B.left > 1 && (B.air -= DT) <= 0) { if (n > 2) B.air = 2; else { const k = this.tech(B.c), low = this.under(p.x, p.y); if (B.an++ % 2 && !low) { this.flight(B.c, B.v.adv ? 2 : 1); Game.say(`The ${CIVS[B.c].n} called a jet.`); } else { this.salvo(B.c, low ? 1 : Math.min(4, k + 1), { v: B.v }); if (B.an < 2) Game.say('Missiles! Get out of the red circles.'); } B.air = rnd(15, 21) - k * 1.5; } }
      const A = CIV_KEYS.filter(c => Nat.st(c) === 'ally' && c !== B.c); if (A.length && !B.wing && B.t > 9 && !this.under(p.x, p.y)) { B.wing = 1; const c = pick(A); Game.say(`A jet of the ${CIVS[c].n} is here to help.`); this.flight(c, 1, { side: 'me', dir: -this.from(c, p) }); } return;
    }
    if (r) { if (r.air === undefined) r.air = 5; if ((r.air -= DT) <= 0) { if (n > 2) r.air = 3; else { const k = this.tech(r.civ), low = this.under(p.x, p.y); if (chance(.5) && !low) this.flight(r.civ, Math.min(2, 1 + (k >> 2))); else this.salvo(r.civ, low ? 1 : k + 1); r.air = rnd(20, 30) - k * 2; } } return; }
    if (S && S.t > 6 && !S.air && !this.under(S.v.cx * T, S.v.y * T)) { S.air = 1; const at = { x: S.v.cx * T, y: S.v.y * T }; this.flight(S.b, 1, { at }); if (this.adv(S.a) || w.day > 6) this.later(5, () => { if (Nat.sk) this.flight(S.a, 1, { at }); }); return; }
    if (S) return; const W = CIV_KEYS.filter(c => Nat.st(c) === 'war'); if (!W.length) return; if ((this.wait -= DT) > 0) return; const S1 = this.sp(p.y); if (Game.boss || (p.ride && !(S1 && Ship.on && !Ship.seq)) || UI.win || n || this.under(p.x, p.y) || (!S1 && p.y / T < SPY + 200)) { this.wait = 6; return; } if (S1) { /* up here it is mostly the peoples of space who come */ const L = W.filter(c => BIOME[CIVS[c].biome].space); if (L.length && chance(.8)) W.splice(0, W.length, ...L); }
    const fresh = W.filter(c => !this.warned.has(c)), c = fresh.length ? pick(fresh) : pick(W); this.strike(c, !this.warned.has(c)); this.wait = rnd(110, 190) / (1 + .25 * (W.length - 1));
  },

  /* ----- pictures that are not creatures: circles where it will land, falling bombs, arrows at the edge ----- */
  draw(e) {
    const t = Game.t, bl = .5 + .5 * Math.sin(t * 12); e.lineCap = 'round'; for (const m of Ents.a) {
      if (!m.avia || m.dead) continue; if (m.p2 && FX.onView(m.p2[0], m.p2[1], 90) && Nat.vs(m.side, 'me')) { const [x, y] = m.p2, R = m.R, u = m.u; e.globalAlpha = .1 + .16 * u; e.fillStyle = '#ff3a3a'; e.beginPath(); e.arc(x, y, R * u, 0, TAU); e.fill(); e.globalAlpha = .55 + .4 * bl; e.strokeStyle = '#ff5a4a'; e.lineWidth = 1.6; e.setLineDash([7, 6]); e.lineDashOffset = -t * 30; e.beginPath(); e.arc(x, y, R, 0, TAU); e.stroke(); e.setLineDash([]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t; seg(e, x + Math.cos(a) * (R - 9), y + Math.sin(a) * (R - 9), x + Math.cos(a) * (R + 5), y + Math.sin(a) * (R + 5), 2, '#ff8a6a'); } e.globalAlpha = 1; }
      if (!m.down && !FX.onView(m.x, m.y, 6) && Nat.vs(m.side, 'me') && hyp(m.x - Cam.x, m.y - Cam.y) < 1500) { const X = Cam.ix + Cam.fx + Cam.w / 2, Y = Cam.iy + Cam.fy + Cam.h / 2, dx = m.x - X, dy = m.y - Y, k = Math.min((Cam.w / 2 - 20) / Math.max(1, Math.abs(dx)), (Cam.h / 2 - 24) / Math.max(1, Math.abs(dy))), x = X + dx * k, y = Y + dy * k; e.save(); e.translate(x, y); e.rotate(Math.atan2(dy, dx)); e.globalAlpha = .5 + .5 * bl; poly(e, [11, 0, -5, -8, -1, 0, -5, 8], '#ff4a4a'); poly(e, [8, 0, -2, -4.4, 0, 0, -2, 4.4], '#ffd0b0'); e.restore(); }
    }
    for (const b of this.B) { if (!FX.onView(b.x, b.y, 40)) continue; if (Nat.vs(b.side, 'me')) { const tf = Math.sqrt(2 * Math.max(4, b.gy - b.y) / 380), x = b.x + b.vx * tf * .8; e.globalAlpha = .4 + .4 * bl; e.strokeStyle = '#ff5a4a'; e.lineWidth = 1.4; e.beginPath(); e.ellipse(x, b.gy, 26, 5, 0, 0, TAU); e.stroke(); e.globalAlpha = 1; } e.save(); e.translate(b.x, b.y); e.rotate(Math.atan2(b.vy, b.vx)); e.imageSmoothingEnabled = false; e.drawImage(this.bombPic(), -9, -5); e.restore(); }
  },
  bombPic() { if (this.pic) return this.pic; const p = new Pix(18, 10), D = DARKS || STEEL; p.rect(5, 2, 9, 6, D[3]); p.rect(5, 2, 9, 1, D[6]); p.rect(5, 3, 9, 1, D[5]); p.rect(5, 7, 9, 1, D[1]); p.rect(14, 3, 2, 4, D[4]); p.rect(16, 4, 1, 2, D[5]); const R = RP('#ff4a4a'); p.rect(11, 2, 2, 6, R[4]); p.rect(11, 2, 2, 1, R[6]); p.rect(3, 3, 2, 4, D[2]); p.rect(0, 1, 3, 2, D[4]); p.rect(0, 7, 3, 2, D[4]); p.rect(1, 4, 3, 2, D[5]); return this.pic = p.outline ? p.outline(.3).canvas() : p.canvas(); },
  shot(o) { Game.ev('aced'); FX.text(o.x, o.y - 26, 'Shot down!', '#8dffb0', 1); },
};

{
  const F = MT('#ff9a3a', { glow: 1, rim: 0, sh: '#ff4a2a', hi: '#fff6c8' }), FB = MT('#6fdcff', { glow: 1, rim: 0, sh: '#3f7dff', hi: '#ffffff' }), ST2 = MT('#aebccd', { hi: '#ffffff' }), DK2 = MT('#3a4156', { hi: '#8fa0bd' }), GL2 = MT('#7fe6ff', { glow: 1, hi: '#ffffff' }), RD2 = MT('#ff4a4a', { hi: '#ffd0c0' }), _m = new Map(), CM = c => _m.get(c) || (_m.set(c, MT(c, { hi: '#ffffff' })), _m.get(c)), mine = o => o.by && (o.by === Game.me || o.by.side === 'me' || (o.by.me));
  class AirMob extends Mob {
    init() { const C = CIVS[this.civ] || CIVS.dawnfolk, me = this.side === 'me'; if (!this.side) this.side = 'wild'; this.C = C; this.D = Object.assign(Object.create(this.D), { c: C.c1, foe: me ? 0 : 1 }); if (me) this.D.loot = []; this.foe = me ? 0 : 1; this.ghost = 1; this.spc = Air.sp(this.y) ? 1 : 0; this.adv = (this.tech || 1) > 2 || this.spc ? 1 : 0; this.setup(); }
    /* they are allowed to fly where the land is not loaded yet */
    tick() { this.px = this.x; this.py = this.y; this.dt = DT; this.t += DT; this.stT += DT; if (this.flash > 0) this.flash -= DT; if (this.bar > 0) this.bar -= DT; if (this.net) return this.puppet(); this.stun = 0; this.fx = {}; this.fly_(Game.world, Game.me); this.x += this.vx * DT; this.y += this.vy * DT; }
    shot(o) { const b = { by: this, dmg: this.dmg, c: this.D.c, x: this.x, y: this.cy }; if (this.side !== 'me' && Nat.vs(this.side, 'me')) b.foe = 1; return Shots.add(Object.assign(b, o)); }
  }
  MOBC.WarJet = class extends AirMob {
    setup() { this.sp = (this.spc ? 400 : 300) + (this.tech || 1) * 22; this.sp0 = this.sp; this.lost = 0; this.dir = this.dir || 1; this.vx = this.dir * this.sp; this.yaw = this.dir; this.pass = 0; this.max = 2 + (this.adv ? 1 : 0); this.nb = 0; this.fire = 0; this.bank = 0; this.alt = rnd(150, 190); this.mode = 0; this.al2 = rnd(-26, 46); }
    aimed() { const s = this.side; if (this.away) return null; if (s !== 'me' && Nat.vs(s, 'me')) { const p = Game.me; if (!p.dead) return p; return null; } let b = 900, t = null; for (const m of Ents.a) { if (m === this || m.dead || m.avia || !m.side || !Nat.vs(s, m.side)) continue; const d = hyp(m.x - this.x, (m.y - this.y) * .5); if (d < b) { b = d; t = m; } } return t; }
    fly_(w, p) {
      if (this.down) { this.vy = Math.min(420, this.vy + 330 * DT); this.vx *= .996; this.spin = (this.spin || 0) + DT * 7; if (Game.tick % 2 === 0) { FX.add('puff', this.x + rnd(-6, 6), this.cy, rnd(-10, 10), -20, .9, 4, '#4a434c', 0, 1, { a: .6 }); FX.add('ember', this.x + rnd(-8, 8), this.cy, rnd(-20, 20), rnd(-30, 10), .5, 2, '#ff9a3a'); } if (w.solidPx(this.x, this.y) || (this.dn += DT) > 5) { FX.boom(this.x, this.cy, '#ffa54a', 58); Snd.at('boomBig', this.x, this.y); if (FX.onView(this.x, this.y, 90)) Cam.shake(.35); super.die(this.lastO || {}); } return; }
      const q = this.aimed(); if (!q && !this.away) { this.away = 1; } if (this.away) { this.vx = toward(this.vx, this.dir * this.sp * 1.3, 500 * DT); this.vy = toward(this.vy, -130, 200 * DT); if (hyp(this.x - p.x, this.y - p.y) > 1000) { this.dead = 1; } return; }
      const tx = this.goal && this.pass & 1 ? this.goal[0] : q.x, ty = q.y, s = this.dir, ahead = (tx - this.x) * s, op = this.spc && Air.open(tx, ty), chs = this.spc && q === p && p.ride; if (this.spc) { if (op && this.mode === 0) this.mode = 1; this.sp = chs ? clamp(Math.abs(Ship.vx) * 1.04, this.sp0, 760) : this.sp0; if (hyp(q.x - this.x, ty - this.y) > 1500) { if ((this.lost += DT) > 5) { this.away = 1; return; } } else this.lost = 0; } this.vx = toward(this.vx, s * this.sp, (this.spc ? 1250 : 640) * DT); let gy = Air.land(tx, ty) - this.alt; const ns = w.surf((this.x + s * 130) / T) * T - 84; if (!Air.under(this.x, this.y)) gy = Math.min(gy, ns); if (this.mode === 1 && ahead > 60) gy += 62; const vm = this.spc ? 460 : 190; if (op) gy = ty - 8 - this.al2; this.vy = toward(this.vy, clamp((gy - this.y) * 2.2, -vm, vm), (this.spc ? 1300 : 520) * DT);
      if (Game.tick % 46 === 0 && FX.onView(this.x, this.y, 260)) Snd.at('flyby', this.x, this.y); if (ahead < -430) { if (++this.pass >= this.max) { this.away = 1; return; } this.dir = -s; this.nb = 0; this.fire = 0; this.mode = (this.mode + 1) % (this.adv ? 3 : 2); return; } if (Math.sign(this.vx) !== s) return;
      if (this.mode === 0) { const n = 3 + (this.tech || 1), h = Air.land(tx, ty) - this.y, tf = (-30 + Math.sqrt(900 + 760 * Math.max(10, h))) / 380; if (this.nb < n && (this.x + this.vx * tf - (tx + s * (this.nb * 46 - (n - 1) * 23))) * s >= 0) { this.nb++; Air.bomb(this); } }
      else if (this.mode === 1) { if (ahead > 40 && ahead < (this.spc ? 460 : 330) && Game.tick % 5 === 0) { const a = Math.atan2(ty - 16 - this.cy, tx - this.x) + rnd(-.09, .09), X = this.x + Math.cos(a) * 26, Y = this.cy + Math.sin(a) * 12 + 4; this.shot({ k: 'bolt', x: X, y: Y, a, sp: this.spc ? 760 : 470, r: 2.6, len: 12, life: 1.2, dmg: this.dmg * .42, c: this.adv ? '#7fe6ff' : '#ffb04a' }); FX.flash(X, Y, '#ffd08a', .7, .06); Snd.at('shot', X, Y); } }
      else if (!this.fire && ahead < 420) { this.fire = 1; Air.missile(this.civ, this.x, this.cy + 8, tx, Air.land(tx, ty), { side: this.side, near: 1, smart: 1 }); }
    }
    take(d, o) { super.take(d, Object.assign({}, o, { kb: 0 })); }
    die(o = {}) { if (this.down || this.dead) return; this.down = 1; this.dn = 0; this.hp = 1; this.safe = 1; this.safeText = ' '; this.lastO = o; FX.boom(this.x, this.cy, '#ffa54a', 34); Snd.at('boom', this.x, this.y); if (mine(o)) Air.shot(this); }
    anim(dt) { this.yaw = damp(this.yaw, clamp(this.vx / this.sp, -1, 1), 9, dt); this.bank = damp(this.bank, this.down ? 0 : clamp(this.vy / 420, -.42, .42), 7, dt); if (!this.down && chance(dt * 26)) FX.add('puff', this.rx - Math.sign(this.yaw) * 34, this.ry - 9, 0, 0, .7, 2, this.adv ? '#8fdcff' : '#cfc9d2', 0, 1, { a: .28 }); }
    draw(e) {
      const C = CM(this.C.c1), C2 = CM(this.C.c2), sx = (this.yaw < 0 ? -1 : 1) * Math.max(.34, Math.abs(this.yaw)), t = this.t, adv = this.adv, j = 9 + Math.sin(t * 46) * 3;
      this.art(e, 108, 84, 54, 51, P => {
        P.push().move(0, -9).scale(sx, 1).turn(this.down ? Math.sin(this.spin) * .5 + .4 : this.bank * (this.yaw < 0 ? -1 : 1) * (this.yaw < 0 ? -1 : 1));
        P.poly(adv ? FB : F, [-27, -3.4, -27 - j, 0, -27, 3.4], { t: .7, sep: 0 }); if (adv) { P.poly(ST2, [32, 0, 14, -5, -14, -6, -27, -4, -27, 4, -12, 6, 16, 4], { bev: 2, t: .6 }); P.poly(C, [8, -1, -20, -1, -30, 12, -18, 10, 4, 3], { bev: 1.4, t: .56 }); P.poly(C, [-14, -5, -27, -15, -29, -4], { t: .6 }); P.poly(GL2, [18, -4, 9, -8.6, -2, -6.4, 4, -3.6], { t: .74 }); P.poly(GL2, [12, 1.2, -22, 1.2, -22, 2.6, 10, 2.6], { t: .8, sep: 0 }); }
        else { P.poly(DK2, [-6, 4, -17, 13, -24, 13, -19, 4], { t: .42 }); P.poly(ST2, [34, 1, 25, -3, 10, -6, -18, -6, -27, -4, -27, 4, -14, 6.4, 14, 6, 28, 3.6], { bev: 2, t: .56 }); P.poly(C, [-13, -5, -20, -19, -28, -19, -26, -4], { bev: 1.2, t: .56 }); P.poly(C, [9, 1, -9, 1, -24, 10, -14, 10, 3, 4], { bev: 1.2, t: .6 }); P.poly(C2, [-6, -6, -10, -6, -10, 6, -6, 6], { t: .56, sep: 0 }); P.poly(RD2, [34, 1, 25, -3, 24, 4, 28, 3.6], { t: .6 }); P.poly(GL2, [20, -4.6, 13, -10, 3, -9.6, -1, -6], { t: .7 }); P.line(P.tone(DK2, 2), 11, -9.6, 10, -5); for (const x of [-20, -15, 17, 21]) P.dot(P.tone(ST2, 2), x, 1, 1, 1); if (this.mode === 0 && this.nb < 3) for (const x of [-4, 5]) P.limb(DK2, x - 3, 9, 1.8, x + 3, 9, 1.5); }
        P.pop();
      }); if (!this.down) glowAt(this, e, -Math.sign(this.yaw) * 31, -9, 5, adv ? '#6fdcff' : '#ff9a3a', .9);
    }
    gone() {}
  };
  MOBC.WarMissile = class extends AirMob {
    setup() { const [x, y] = this.p0 || [this.x, this.y], [a, b] = this.p2 || (this.p2 = [this.x, this.y]); this.R = 58 + (this.smart ? 8 : 0); this.u = 0; this.dur = clamp(hyp(a - x, b - y) / 300, this.near ? 1.7 : 2.7, 4.4); this.fre = this.spc && Air.open(a, b); if (this.spc) this.smart = 1; this.p1 = [(x + a) / 2, this.fre ? (y + b) / 2 + (y < b ? -90 : 90) : Math.min(y, b) - (this.low ? 80 : this.near ? 40 : 330)]; this.ang = -Math.PI / 2; }
    fly_(w, p) {
      if (!this.p0) return; this.u += DT / this.dur; const u = Math.min(1, this.u), v = 1 - u, A = this.p0, B = this.p1, C = this.p2; if (this.smart && u < .72 && !p.dead && Nat.vs(this.side, 'me')) { const k = (this.fre ? 170 : 66) * DT; C[0] += clamp(p.x - C[0], -k, k); if (this.fre) C[1] += clamp(p.y - 14 - C[1], -k, k); else if (Game.tick % 6 === 0) C[1] = this.low ? C[1] : Air.land(C[0], p.y); }
      const X = v * v * A[0] + 2 * v * u * B[0] + u * u * C[0], Y = v * v * A[1] + 2 * v * u * B[1] + u * u * C[1]; this.vx = (X - this.x) / DT; this.vy = (Y + 7 - this.y) / DT; if (hyp(this.vx, this.vy) > 20) this.ang = Math.atan2(this.vy, this.vx); if (u > .5 && Game.tick % 40 === 0) Snd.at('whistle', this.x, this.y); if (u >= 1 || (u > .55 && w.solidPx(X, Y))) this.land();
    }
    land() { if (this.dead) return; this.dead = 1; Air.blast(this.x, this.y - 6, this.R, this.dmg, { side: this.side, by: this, c: this.smart ? '#7fd8ff' : '#ffa54a', name: 'a missile' }); }
    take(d, o) { super.take(d, Object.assign({}, o, { kb: 0 })); }
    die(o = {}) { if (this.dead) return; if (mine(o)) Air.shot(this); super.die(o); }
    gone() { FX.boom(this.x, this.cy, '#ffa54a', 32); Snd.at('boom', this.x, this.y); }
    anim(dt) { if (chance(dt * 60)) FX.add('puff', this.rx - Math.cos(this.ang) * 12, this.ry - 7 - Math.sin(this.ang) * 12, rnd(-6, 6), rnd(-6, 6), .9, 2.6, '#d8d2d6', 0, 1, { a: .4 }); if (chance(dt * 30)) FX.add('ember', this.rx - Math.cos(this.ang) * 13, this.ry - 7 - Math.sin(this.ang) * 13, 0, 0, .3, 1, this.smart ? '#7fe6ff' : '#ffcf5a'); }
    draw(e) {
      const C = CM(this.C.c1), j = 6 + Math.sin(this.t * 50) * 2; this.art(e, 48, 48, 24, 31, P => { P.push().move(0, -7).turn(this.ang); P.poly(this.smart ? FB : F, [-11, -2.4, -11 - j, 0, -11, 2.4], { t: .7, sep: 0 }); P.poly(C, [-5, -2, -11, -7, -12, -2], { t: .6 }); P.poly(C, [-5, 2, -11, 7, -12, 2], { t: .4 }); P.limb(ST2, -9, 0, 3, 7, 0, 3); P.poly(RD2, [6, -3.2, 14, 0, 6, 3.2], { t: .6 }); P.poly(C, [-1, -3, 2, -3, 2, 3, -1, 3], { t: .56, sep: 0 }); P.pop(); }); glowAt(this, e, -Math.cos(this.ang) * 13, -7 - Math.sin(this.ang) * 13, 3.6, this.smart ? '#6fdcff' : '#ff9a3a', .9);
    }
  };
}

/* ---------- how it hooks in ---------- */
{
  const nt = Nat.tick, ns = Nat.set, nd = Nat.dismiss, cd = Civ.draw, cc = Civ.clear, ld = Civ.load; Nat.tick = function () { nt.call(this); Air.tick(); };
  Nat.set = function (c, s) { const was = this.st(c); ns.call(this, c, s); if (s === 'war' && was !== 'war') { Air.warned.delete(c); Air.wait = Math.min(Air.wait, rnd(14, 22)); } else if (s !== 'war') { if (!CIV_KEYS.some(k => Air.at(k))) Air.Q.length = 0; for (const m of Ents.a) if (m.avia && m.side === c) { if (m.k === 'war_missile') { m.dead = 1; FX.boom(m.x, m.y - 7, '#9fb0c8', 22); } else m.away = 1; } } };
  Nat.dismiss = function (f) { return nd.call(this, m => !m.avia && f(m)); };
  Civ.draw = function (e, a, l) { cd.call(this, e, a, l); if (l && Game.mode === 'play') Air.draw(e); }; Civ.clear = function () { cc.call(this); Air.clear(); }; Civ.load = function (rec) { ld.call(this, rec); Air.clear(); };
  ACH.splice(ACH.length - 1, 0, ['aced', 'Not over my roof', 'Shoot down 10 enemy jets or missiles.', 'aced', 10]);
}
