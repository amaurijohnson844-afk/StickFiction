'use strict';
/* Swords. Every metal has its own reach, weight and trick, and holding the attack stops you in mid-air
   until you let go and cut through everyone around you. */
const SWORDS = {
  /* r reach, u how slow, m how hard; cut: happens along the swing, hit: happens to whoever it touches */
  twig: { r: 32, u: 1, m: 1, n: 'Springy', d: 'tosses its target into the air', hit(p, e) { if (!e.boss && !e.owner && !e.remote) { e.vy = -330; e.gr = false; } FX.ring(e.cx, e.y, '#d8c08a', 14, .25, 2, { flat: .34 }); } },
  flint: { r: 30, u: .82, m: .88, n: 'Sparks', d: 'throws a spray of burning sparks', cut(p, A, D) { for (let i = -2; i <= 2; i++) Shots.add({ k: 'fire', x: p.x + p.face * 10, y: p.y - 20, a: A.dir + i * .17 + rnd(-.05, .05), sp: rnd(300, 380), g: 260, dmg: D * .28, by: p, c: '#ff9a3a', life: .42, r: 2.2, inf: 'blazing', kb: 40 }); Snd.at('fizz', p.x, p.y); } },
  cuprel: { r: 37, u: 1, m: 1, n: 'Echo', d: 'rings again a moment later and cuts a second time', hit(p, e, A, D) { Blade.later(.32, () => { if (e.dead) return; FX.ring(e.cx, e.cy, '#ffb27a', 22, .3, 2.2); FX.star(e.cx, e.cy, '#ffe0c0', 10, .16); Blade.deal(p, e, D * .65, { kb: 60 }); Snd.at('clink', e.cx, e.cy); }); } },
  ferrox: { r: 36, u: 1.08, m: 1.14, n: 'Guard', d: 'nothing can hurt you while the blade passes', cut(p) { p.guard = Math.max(p.guard, .55); FX.ring(p.x, p.y - 17, '#dfe8f6', 25, .4, 3); Snd.at('clink', p.x, p.y); } },
  cryon: { r: 43, u: 1.04, m: 1, n: 'Frostbite', d: 'chills its target and bursts into ice shards', hit(p, e, A, D) { Ents.status(e, 'chill', 4); for (let i = 0; i < 6; i++) Shots.add({ k: 'ice', x: e.cx, y: e.cy, a: i / 6 * TAU + rnd(.3), sp: 280, dmg: D * .26, by: p, c: '#9fe8ff', life: .38, r: 3, inf: 'frozen', kb: 40 }).hit.add(e); Snd.at('ice', e.cx, e.cy); } },
  solite: { r: 57, u: 1.1, m: .96, n: 'Sunlance', d: 'sends a ray of light through a whole line', cut(p, A, D) { const [x, y] = p.shoulder(), h = Phys.ray(Game.world, x, y, A.dir, 190), d = h ? h.d : 190; FX.beam(x, y, x + Math.cos(A.dir) * d, y + Math.sin(A.dir) * d, '#ffe07a', 4, .26); lineHit(p, x, y, A.dir, d, 7, D * .6, { by: p, kb: 60, dx: p.face, inf: 'blazing', kind: 'ray' }); Snd.at('rail', x, y); } },
  verdite: { r: 61, u: 1.22, m: 1.02, n: 'Thorn whip', d: 'poisons its target and drags it to you', hit(p, e) { Ents.status(e, 'poison', 5); if (!e.boss && !e.owner && !e.remote) { const d = e.cx - p.x; e.vx = -Math.sign(d) * clamp(Math.abs(d) * 4.4, 60, 300); e.vy = -90; } FX.beam(p.x, p.y - 20, e.cx, e.cy, '#7dff9e', 1.6, .2); FX.add('leaf', e.cx, e.cy, 0, 0, 1, 2, '#4fd18a', 0, 0, { w: 3 }); } },
  coralite: { r: 42, u: 1, m: 1, n: 'Tide', d: 'rolls out a wave that sweeps everything away', cut(p, A, D) { Shots.add({ k: 'wave', x: p.x, y: p.y - 18, a: p.face > 0 ? 0 : Math.PI, sp: 330, dmg: D * .5, by: p, c: '#5ad0ff', life: .6, r: 15, pierce: 9, kb: 380 }); for (let i = 0; i < 9; i++) FX.add('drop', p.x + p.face * rnd(8, 26), p.y - 6, p.face * rnd(60, 170), rnd(-160, -40), .5, 1, '#bfe6ff', 520, 0); Snd.at('splash', p.x, p.y); } },
  voltite: { r: 36, u: .7, m: .76, n: 'Chain', d: 'sends lightning through three more enemies', hit(p, e, A, D) { let from = e; const done = new Set([e.owner || e]); for (let i = 0; i < 3; i++) { const t = near2(p, from, 130, done); if (!t) break; FX.bolt(from.cx, from.cy, t.cx, t.cy, '#e6ff7a', 2.2, .2); Blade.deal(p, t, D * .5, { inf: 'storm', kb: 40 }); done.add(t.owner || t); from = t; } FX.spark(e.cx, e.cy, '#e6ff7a', 8, 160, { white: 1 }); Snd.at('arc', e.cx, e.cy); } },
  cindrite: { r: 46, u: 1.16, m: 1.14, n: 'Eruption', d: 'makes its target explode', hit(p, e, A, D) { Shots.add({ k: 'orb', x: e.cx, y: e.cy, vx: 0, vy: 0, life: .01, boom: 46, dmg: D * .55, by: p, c: '#ff7a2a', inf: 'blazing', kb: 120 }); } },
  prismite: { r: 45, u: .96, m: .95, n: 'Prism', d: 'splits into three bolts that find their own way', cut(p, A, D) { ['#ff8ad0', '#8affea', '#ffe98a'].forEach((c, i) => Shots.add({ k: 'dart', x: p.x + p.face * 8, y: p.y - 20, a: A.dir + (i - 1) * .5, sp: 430, dmg: D * .42, by: p, c, life: .85, r: 3, len: 14, home: 7, kb: 50 })); Snd.at('stitch', p.x, p.y); } },
  astralite: { r: 51, u: 1.04, m: 1, n: 'Starfall', d: 'calls a star down on its target', hit(p, e, A, D) { const x = e.cx + rnd(-60, 60); Shots.add({ k: 'star', x, y: e.cy - 210, a: Math.atan2(210, e.cx - x), sp: 720, dmg: D * .8, by: p, c: '#a8c0ff', life: .42, r: 5, boom: 34, thru: 1, kb: 90 }); Snd.at('zap', e.cx, e.cy); } },
  umbrite: { r: 38, u: .8, m: .9, n: 'Shadow step', d: 'puts you right behind the closest enemy', step: 1 },
  sunsteel: { r: 57, u: .96, m: 1.06, n: 'Daybreak', d: 'throws a crescent of sunrise that heals you', cut(p, A, D) { Shots.add({ k: 'wave', x: p.x, y: p.y - 20, a: A.dir, sp: 430, dmg: D * .7, by: p, c: '#ffcf6a', life: .75, r: 17, pierce: 9, inf: 'radiant' }); Snd.at('wave', p.x, p.y); } },
};
const isBlade = it => !!it && it.kind === 'melee' && (it.melee === 'sword' || it.melee === 'great');
for (const it of ITEMS) if (isBlade(it)) {
  const g = it.melee === 'great'; if (it.key === 'excalibur') { it.range = 66; it.edge = Object.assign({}, SWORDS.sunsteel, { n: 'First Dawn', d: 'and freeze to cut down up to ten enemies at once', all: 1, cut: null }); }
  else { const E = it.edge = SWORDS[TIERS[it.tier].k]; it.range = Math.round(g ? E.r * 1.26 + 4 : E.r); it.use = +(it.use * E.u).toFixed(3); it.dmg = Math.max(1, Math.round(it.dmg * E.m)); }
  it.sz = clamp((it.range - 10) / 23, .85, g ? 1.7 : 2);
}
/* the bag tells you about all of it */
{ const ds = UI.desc; UI.desc = function (it) { const o = ds.call(this, it); if (isBlade(it)) { const E = it.edge, i = o.findIndex(q => q[1] === 'ds'), L = [[`Reaches ${((it.range + 6) / T).toFixed(1)} blocks`, 'st'], [`${E.n}: ${it.key === 'excalibur' ? 'every cut throws a crescent of sunrise. Hold ' + E.d : `every ${it.melee === 'great' ? '' : 'third '}cut ${E.d}`}.`, 'gd'], ['Hold the attack to freeze in place, let go to cut through everyone nearby.', 'dm']]; o.splice(i < 0 ? o.length : i, 0, ...L); } return o; }; }

const Blade = {
  q: [], CD: 1.1, COST: 22, FULL: 1.9,
  later(t, f) { this.q.push([t, f]); },
  tick() { for (let i = this.q.length - 1; i >= 0; i--) if ((this.q[i][0] -= DT) <= 0) { const f = this.q[i][1]; this.q.splice(i, 1); f(); } },
  deal(p, e, d, o) { return Game.damage(e, e.remote ? d / HITK : d, Object.assign({ by: p, dx: Math.sign(e.cx - p.x) || p.face, kind: 'edge' }, o)); },
  /* a trick goes off on every third cut of a sword, and on every cut of a greatblade */
  on(A) { const it = A.it; return it && it.edge && !it.edge.all && A.k === 'swing' && (it.melee === 'great' || A.n % 3 === 2); },
  /* umbrite: the third cut starts behind them */
  step(p, it, n) { if (!it.edge || !it.edge.step || (it.melee !== 'great' && n % 3 !== 2)) return; const e = Game.autoAim(p, 175); if (!e || Math.abs(e.cx - p.x) < 20) return; const s = Math.sign(e.cx - p.x) || 1, w = Game.world, b = e.box(), hw = (b[2] - b[0]) / 2; for (const x of [e.cx + s * (hw + 14), e.cx - s * (hw + 14)]) for (const y of [e.y, p.y]) if (Phys.free(p, w, x, y, p.h0)) { FX.puff(p.x, p.y - 14, '#2a1840', 10, 46); FX.beam(p.x, p.y - 18, x, y - 18, '#8b4dff', 3, .24); p.rig.ghost('#8b4dff', .4); p.x = p.px = x; p.y = p.py = y; p.vx = 0; p.vy = Math.min(p.vy, 0); p.top = y; p.face = Math.sign(e.cx - x) || -s; p.aim = Math.atan2(e.cy - (y - 21), e.cx - x); p.iv = Math.max(p.iv, .25); FX.puff(x, y - 14, '#8b4dff', 8, 40); Snd.at('dodge', x, y); return; } },

  /* ---- hold: stop in mid-air ---- */
  wants(p, I, it) {
    if (!I.fire) { p.fireT = 0; return false; } if (I.fireHit) p.fireT = 0; p.fireT = (p.fireT || 0) + DT; if (p.fireT < .24 || !isBlade(it) || p.cdSlash > 0 || p.kbT > 0 || p.hk) return false; if (['roll', 'climb', 'slide', 'dash', 'dodge', 'sit', 'sleep'].includes(p.st)) return false; const A = p.act; if (A && A.p < .6) return false; if (p.en < this.COST && !Game.creative) return false;
    if (!Game.creative) p.en -= this.COST; p.sinceUse = 0; p.aim = p.aimAt(I, 220); p.chg = { t: 0, lv: 0, L: [], gr: p.gr }; p.jumping = false; p.jetOn = false; p.vx = p.vy = 0; p.cdHit = p.ready = p.bufA = 0; p.begin('draw', 60, { dir: p.aim, it, arc: null, len: weaponLen(it) }); FX.ring(p.x, p.y - 16, p.rig.sk.c1, 34, .3, 2); Snd.at('grab', p.x, p.y); return true;
  },
  col(it) { return arcColor(it); },
  many(it, lv) { return it.key === 'excalibur' ? [0, 4, 7, 10][lv] : [0, 2, 4, 7][lv]; },
  far(it, lv) { return 80 + it.range * 1.35 + lv * 30; },
  foe(e) { return e.remote || e.owner || e.angry || (e.D && e.D.foe); },
  /* who gets cut, nearest first, each from where the last one stood */
  plan(p, it, lv) {
    const L = [], had = new Set(), n = this.many(it, lv), R0 = this.far(it, lv), w = Game.world; let x = p.x, y = p.y - 18, r = R0;
    while (L.length < n) { let b = r, t = null; for (const e of Game.targets(p)) { if (had.has(e.owner || e) || !this.foe(e) || e.dead) continue; const d = hyp(e.cx - x, e.cy - y), q = d + (L.length ? 0 : Math.abs(angDiff(p.aim, Math.atan2(e.cy - y, e.cx - x))) * 26); if (d < r && q < b + 60 && Phys.clear(w, x, y, e.cx, e.cy) && (!t || q < b)) { b = q; t = e; } } if (!t) break; had.add(t.owner || t); L.push(t); x = t.cx; y = t.cy; r = R0 * .85; }
    /* nobody else around: the same one again, from the other side */
    const one = L.length; if (one) for (let i = 0; L.length < Math.min(n, one + lv - 1); i++) L.push(L[i % one]); return L;
  },
  run(p, I, w) {
    p.vx = p.vy = 0; p.top = p.y; p.crouch = false; p.jetOn = false; p.hold = 0; p.sinceUse = 0; if (p.cut) return this.go(p, w); const c = p.chg, it = p.item; if (!isBlade(it) || I.jumpHit || I.dash || I.dodge || I.roll || I.kick || UI.block()) { this.drop(p); return; }
    c.t += DT; const lv = c.t > 1.25 ? 3 : c.t > .65 ? 2 : 1, A = p.act; if (lv > c.lv) { c.lv = lv; FX.ring(p.x, p.y - 16, this.col(it), 16 + lv * 9, .3, 2 + lv * .5); FX.star(p.x + p.face * 9, p.y - 24, '#ffffff', 5 + lv * 2.4, .2); Snd.at(lv === 3 ? 'perfect' : 'tick', p.x, p.y); }
    p.go(c.gr && Phys.box(w, p.x - 4, p.y, p.x + 4, p.y + 2, true) ? 'ground' : 'fly'); p.gr = p.st === 'ground'; p.aim = p.aimAt(I, 220); p.turnTo(p.aim); if (A && A.k === 'draw') A.dir = p.aim; else p.begin('draw', 60, { dir: p.aim, it, arc: null, len: weaponLen(it) });
    if (Game.tick % 5 === 0) c.L = this.plan(p, it, lv); if (Game.tick % 3 === 0) { const a = rnd(TAU), r = rnd(22, 38); FX.add('spark', p.x + Math.cos(a) * r, p.y - 16 + Math.sin(a) * r, -Math.cos(a) * r * 3.4, -Math.sin(a) * r * 3.4, .28, 1, chance(.4) ? '#ffffff' : this.col(it), 0, 0); }
    if (!I.fire || c.t > this.FULL) this.loose(p, w, it, lv);
  },
  /* called off: jump, dash or dodge out of it */
  drop(p) { if (p.chg && !Game.creative) p.en = Math.min(p.maxEn, p.en + this.COST * .6); p.chg = null; p.fireT = 0; if (p.act && p.act.k === 'draw') p.act = null; p.cdSlash = .3; p.go(p.gr ? 'ground' : 'air'); },
  /* ---- let go: through all of them ---- */
  loose(p, w, it, lv) {
    const L = this.plan(p, it, lv); p.chg = null; p.fireT = 0; p.cdSlash = this.CD; p.act = null; const C = p.cut = { it, lv, L, i: -1, t: 0, hit: [], line: null, dur: .085, c: this.col(it) };
    if (!L.length) { const d = 70 + it.range + lv * 34, cx = Math.cos(p.aim), cy = Math.sin(p.aim); let e = 0; while (e < d && Phys.free(p, w, p.x + cx * (e + 4), p.y + cy * (e + 4), p.h0)) e += 4; C.line = [p.x + cx * e, p.y + cy * e]; C.dur = .05 + e / 1500; } Snd.at('dash', p.x, p.y); FX.puff(p.x, p.y - 4, '#e8e0d4', 7, 40); this.next(p, w); Game.ev('slash');
  },
  next(p, w) {
    const C = p.cut; C.i++; C.t = 0; C.a = [p.x, p.y]; const e = C.L[C.i]; if (!e && !(C.line && C.i === 0)) { C.end = .16; p.begin('sheath', .42, { dir: p.face > 0 ? 0 : Math.PI, it: C.it, arc: null, len: weaponLen(C.it) }); Snd.at('clink', p.x, p.y); return; }
    if (e) { const b = e.box(), hw = (b[2] - b[0]) / 2, s = Math.sign(e.cx - p.x) || p.face; C.b = [p.x, p.y]; out: for (const x of [e.cx + s * (hw + 17), e.cx + s * (hw + 34), e.cx - s * (hw + 17)]) for (const y of [e.y, e.cy + 16, p.y]) if (Phys.free(p, w, x, y, p.h0)) { C.b = [x, y]; break out; } } else C.b = C.line;
    const dx = C.b[0] - p.x; if (Math.abs(dx) > 2) p.face = Math.sign(dx); const a = Math.atan2(C.b[1] - p.y, dx || p.face); p.go('dash'); p.dashY = Math.abs(Math.sin(a)) > .5 ? Math.sign(C.b[1] - p.y) : 0; p.begin('swing', C.dur * 2.1, { n: C.i, dir: a, it: C.it, arc: C.c, len: weaponLen(C.it), big: C.it.melee === 'great' ? 1 : 0 }); Snd.at(C.it.melee === 'great' ? 'swingBig' : 'swing', p.x, p.y);
  },
  go(p, w) {
    const C = p.cut; p.iv = Math.max(p.iv, .2); p.gr = false; if (C.end !== undefined) { C.end -= DT; if (C.end <= 0) this.pay(p, C); return; }
    C.t += DT; const k = Math.min(1, C.t / C.dur), f = easeOut(k), x = lerp(C.a[0], C.b[0], f), y = lerp(C.a[1], C.b[1], f); p.x = x; p.y = y; p.rig.ghost(C.c, .34); FX.streak(x + rnd(-6, 6), y - rnd(4, 30), -p.face * 60, 0, C.c, rnd(14, 26), .2, 1.2); if (k < 1) return;
    const e = C.L[C.i], h = p.y - 18; FX.beam(C.a[0], C.a[1] - 18, x, h, C.c, 3.2, .34); FX.beam(C.a[0], C.a[1] - 18, x, h, '#ffffff', 1.2, .42);
    if (e) { C.hit.push(e); this.mark(e); } else { const a = Math.atan2(C.b[1] - C.a[1], C.b[0] - C.a[0]), d = hyp(C.b[0] - C.a[0], C.b[1] - C.a[1]); for (const q of Game.targets(p)) { const t = clamp((q.cx - C.a[0]) * Math.cos(a) + (q.cy - C.a[1] + 18) * Math.sin(a), 0, d + C.it.range * .6), px = C.a[0] + Math.cos(a) * t, py = C.a[1] - 18 + Math.sin(a) * t, b = q.box(); if (px > b[0] - 15 && px < b[2] + 15 && py > b[1] - 15 && py < b[3] + 15 && !C.hit.some(z => (z.owner || z) === (q.owner || q))) { C.hit.push(q); this.mark(q); } } }
    this.next(p, w);
  },
  mark(e) { FX.star(e.cx, e.cy, '#ffffff', 9, .16); if (!e.boss && !e.owner && !e.remote && e.stun !== undefined) e.stun = Math.max(e.stun, .5); Game.stop(.018); Snd.at('cut', e.cx, e.cy); },
  /* one breath later every cut opens at once */
  pay(p, C) {
    const it = C.it, D = it.dmg * HITK * (1.05 + C.lv * .27), A = { k: 'swing', dir: p.face > 0 ? 0 : Math.PI, it, n: 2 }, seen = new Set(); p.cut = null; p.iv = .3; p.vy = p.gr ? 0 : -110; p.go('air'); C.hit.forEach((e, i) => { if (e.dead || (e.owner && e.owner.dead)) return; const a = (i * 2.1 + 1) % 3 - 1.2, r = 22 + it.range * .3; FX.beam(e.cx - Math.cos(a) * r, e.cy - Math.sin(a) * r, e.cx + Math.cos(a) * r, e.cy + Math.sin(a) * r, '#ffffff', 2.6, .22); FX.beam(e.cx - Math.cos(a) * r, e.cy - Math.sin(a) * r, e.cx + Math.cos(a) * r, e.cy + Math.sin(a) * r, C.c, 5, .16); const crit = p.crit() || chance((p.stat.crit + (it.crit || 0)) / 100); this.deal(p, e, D * (seen.has(e) ? .7 : 1), { crit, kb: it.kb * 1.2, up: 1, inf: it.inf, kind: 'slash', melee: 1 }); if (!seen.has(e)) { if (it.edge.hit && !e.dead) it.edge.hit(p, e, A, it.dmg * HITK); seen.add(e); } FX.spark(e.cx, e.cy, C.c, 14, 240, { white: 1 }); });
    if (it.edge.cut) it.edge.cut(p, A, it.dmg * HITK); if (C.hit.length) { Cam.shake(.2 + Math.min(.3, C.hit.length * .05)); Game.stop(.07); if (C.hit.length > 1) Game.slow(.16); Snd.at('cutHeavy', p.x, p.y); if (seen.size > 2) FX.text(p.x, p.y - 48, `${seen.size} at once!`, C.c, 1.2); } p.rest(.12, it.use); p.combo = 0;
  },
  /* the ring that fills around him, and a line through everybody it will reach */
  draw(p, e) {
    const c = p.chg; if (!c) return; const x = p.S.x, y = p.S.y - 16, col = this.col(p.item || {}), t = R.time; e.save(); e.lineCap = 'round'; const k = clamp(c.t / 1.25, 0, 1); e.strokeStyle = 'rgba(5,9,15,.6)'; e.lineWidth = 4; e.beginPath(); e.arc(x, y, 27, 0, TAU); e.stroke(); e.strokeStyle = col; e.lineWidth = 2; e.beginPath(); e.arc(x, y, 27, -Math.PI / 2, -Math.PI / 2 + TAU * k); e.stroke(); for (let i = 1; i <= 3; i++) { const a = -Math.PI / 2 + [0, 0, .52, 1][i] * TAU; e.fillStyle = c.lv >= i ? '#ffffff' : rgba(col, .4); e.fillRect(x + Math.cos(a) * 27 - 2, y + Math.sin(a) * 27 - 2, 4, 4); }
    let ax = x, ay = y; const seen = new Set(); e.setLineDash([4, 5]); e.lineDashOffset = -t * 60; for (const m of c.L) { if (m.dead || seen.has(m)) continue; seen.add(m); e.strokeStyle = rgba(col, .75); e.lineWidth = 1.4; e.beginPath(); e.moveTo(ax, ay); e.lineTo(m.cx, m.cy); e.stroke(); ax = m.cx; ay = m.cy; } e.setLineDash([]); for (const m of seen) { const r = 9 + Math.sin(t * 9) * 1.5; e.strokeStyle = '#ffffff'; e.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; e.beginPath(); e.moveTo(m.cx + Math.cos(a) * r, m.cy + Math.sin(a) * r); e.lineTo(m.cx + Math.cos(a) * (r + 5), m.cy + Math.sin(a) * (r + 5)); e.stroke(); } }
    if (!c.L.length) { const L = 70 + (p.item ? p.item.range : 30) + c.lv * 34; e.setLineDash([4, 5]); e.lineDashOffset = -t * 60; e.strokeStyle = rgba(col, .7); e.lineWidth = 1.6; e.beginPath(); e.moveTo(x + Math.cos(p.aim) * 30, y + Math.sin(p.aim) * 30); e.lineTo(x + Math.cos(p.aim) * L, y + Math.sin(p.aim) * L); e.stroke(); } e.restore();
  },
};
{
  const P = Player.prototype, dr = P.drawRest, st = P.strike, cn = P.connect, dy = P.die;
  P.drawRest = function (e) { Blade.draw(this, e); if (!this.chg && !this.cut) dr.call(this, e); };
  P.strike = function (A, w) { if (A.k === 'draw' || A.k === 'sheath') return; if (!A.trick && A.p > .3 && Blade.on(A)) { A.trick = 1; if (A.it.edge.cut) A.it.edge.cut(this, A, A.it.dmg * HITK); } return st.call(this, A, w); };
  P.connect = function (e, A, k) { cn.call(this, e, A, k); if (Blade.on(A) && A.it.edge.hit && !e.dead && !e.remote) A.it.edge.hit(this, e, A, A.it.dmg * HITK); };
  P.die = function (o) { this.chg = this.cut = null; dy.call(this, o); };
}
