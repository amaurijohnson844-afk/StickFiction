'use strict';
/* Fire. It starts from lightning, a dry hot day, or your own hand; it runs with the wind, climbs trees, eats wood and cloth, and dies in rain, in water or under a good shovel. */
addItem('sparker', 'Firestarter', 'special', { icon: ['sparker', '#c9d6e2'], rar: 1, stack: 1, pours: 'spark', desc: 'Click on grass, trees or anything wooden to set it alight. Mind the wind.' }); rec('sparker', 1, 'hand', 'flint:2 #wood:2');
addItem('firepot', 'Fire bottle', 'special', { icon: ['firepot', '#ff7a2a'], rar: 2, stack: 30, pours: 'firepot', desc: 'Throw it at grass, trees or anything wooden. It bursts into flame.' }); rec('firepot', 3, 'bench', 'glass:1 resin:2 embercoal:1');
{ const pi = paintIcon; paintIcon = function (it) {
  if (it.key !== 'sparker' && it.key !== 'firepot') return pi(it); const p = new Pix(IC, IC), M = RP('#a9b6c6'), F = RP('#ff8a2a'), Y = RP('#ffe27a');
  if (it.key === 'sparker') { const W = RP('#8a5a34'); p.line(3, 16, 9, 10, W[4], 3); p.line(8, 11, 12, 7, M[4], 3); p.line(9, 9, 12, 6, M[6]); p.rect(12, 11, 5, 5, RP('#5b6472')[4]); p.rect(13, 12, 2, 2, RP('#5b6472')[6]); for (const [x, y, c] of [[14, 4, F[5]], [16, 6, Y[6]], [15, 8, F[4]], [17, 3, Y[5]], [12, 3, F[6]], [18, 8, F[5]]]) p.set(x, y, c); }
  else { const G = RP('#7fb7a8'); p.rect(8, 6, 4, 3, G[5]); p.rect(6, 9, 8, 8, G[3]); p.rect(7, 11, 6, 5, F[4]); p.rect(7, 11, 6, 1, Y[5]); p.rect(6, 9, 1, 7, G[6]); p.rect(9, 3, 2, 4, RP('#e8dccb')[5]); p.set(9, 2, F[5]); p.set(10, 1, Y[6]); p.set(11, 2, F[5]); p.set(10, 0, F[4]); }
  p.outline(); return p.canvas();
}; }

/* what burns, for how long, and how easily it catches */
const BURNS = [], BURNW = [];
{
  const F = { tuft: [2.4, .5], flower: [2, .5], bush: [4.5, .34], crop: [2.4, .42], sapling: [3, .4], vine: [2.4, .5], grass: [3.6, .3], trunk: [12, .24], leaves: [4.5, .42], thatch: [6, .32], weave: [5, .26], log: [14, .13], plank: [11, .15], beam: [12, .13], parquet: [11, .13], shingle: [10, .15], panel: [11, .13], platform: [7, .18], fence: [7, .17], door: [9, .15], chair: [7, .17], table: [9, .15], sofa: [8, .2], bench: [8, .16], shelf: [9, .16], planter: [6, .16] }, COLD = /_(charwood|glowcap|prismwood|prism|glimmer|frost|char)$/, SOFT = /^(tuft|flower|bush|crop|sapling|vine|grass)$/;
  for (const b of BLOCKS) { if (!b || !b.key) continue; const k = b.key.split('_')[0], f = F[k]; if (f && !COLD.test(b.key) && !b.slots && !b.station) BURNS[b.id] = { l: f[0], c: f[1], k, soft: SOFT.test(k) }; }
  for (const a of WALLS) { if (!a || !a.key) continue; const k = a.key.split('_')[0]; if (/^(plank|beam|parquet|thatch|weave|panel)$/.test(k) && !COLD.test(a.key)) BURNW[a.id] = { l: 7, c: .14, k: 'wall' }; }
}
const DRY = { ember: 2, rust: 1.7, dawn: 1, petal: .8, tangle: .6 };

const Fire = {
  m: new Map(), scar: new Map(), acc: 0, n: 0, MAX: 280, K: 3, cd: 0, w: null, puffs: 0, sayT: 0,
  clear() { this.m.clear(); this.scar.clear(); this.w = Game.world; this.cd = 100; this.acc = 0; this.swing = null; },
  fuel(w, x, y) { const id = w.fgAt(x, y); if (id) { const f = BURNS[id]; if (f) return f; if (BLOCKS[id].solid === 1) return null; } return BURNW[w.bgAt(x, y)] || null; },
  wet(w, x, y) { const q = v => v && v >> 4 !== 1; return q(w.lqAt(x, y)) || q(w.lqAt(x, y - 1)); },
  /* wild fire keeps away from people's homes and from where you wake up */
  safe(w, x, y, o) { const k = (x >> 3) + ',' + (y >> 4), z = o.z || (o.z = new Map()); let r = z.get(k); if (r === undefined) { const S = Game.rec.spawn || Game.spawn; r = !!w.nearestVillage(x * T, y * T, 380) || Civ.D && Civ.D.t.some(t => hyp(t.x - x, t.y - y) < 56) || !!S && hyp(S[0] / T - x, S[1] / T - y) < 42; z.set(k, r); } return r; },
  light(x, y, o) {
    const w = Game.world, [ax, ay] = w.origin(x, y), k = tk(ax, ay); if (this.m.size >= this.MAX || o.n <= 0 || this.m.has(k)) return false; const f = this.fuel(w, ax, ay); if (!f || (this.scar.get(k) || 0) > Game.tick || this.wet(w, ax, ay) || o.wild && this.safe(w, ax, ay, o)) return false;
    const l = f.l * rnd(.75, 1.3), b = BLOCKS[w.fgAt(ax, ay)]; this.m.set(k, { x: ax, y: ay, l, L: l, o, s: rint(0, 99), top: b.trunk && w.metaAt(ax, ay) & 8 ? 1 : 0, tr: b.trunk ? 1 : 0, w: b.fw || 1 }); o.n--; o.lit++; if (o.by && !f.soft && !o.rep) this.blame(x, y, o); return true;
  },
  /* o: by (you did it), wild, n (how much it may eat) */
  start(x, y, o = {}, r = 1) { if (Game.mode !== 'play') return null; if (Settings.fires === false) { o.n = Math.min(o.n || 0, 1); } const O = Object.assign({ n: 240, by: 0, wild: 0, lit: 0, put: 0 }, o); for (let d = 0; d <= r; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (Math.max(Math.abs(i), Math.abs(j)) === d && this.light(x + i, y + j, O)) { Snd.at('fire', x * T, y * T); if (O.by && !O.shot) Game.ev('arson'); return O; } return null; },
  blame(x, y, o) { o.rep = 1; const q = Game.world.nearestVillage(x * T, y * T, 420); if (!q || !Civ.D || Civ.D.held && Civ.D.held[q.v.k]) return; Civ.addRep(q.v.civ, -8); UI.toast(`The people of ${q.v.name || 'this village'} saw you start that fire.`, '#ff8a7a'); const n = Civ.near(x * T, y * T, 400); if (n && n.say) n.say('You! You set fire to our home!'); },
  out(k, f, mine) { this.m.delete(k); this.scar.set(k, Game.tick + 1500); FX.puff(f.x * T + 6, f.y * T + 2, '#dfe6ea', 3, 24, { life: 1, size: 3, vy: -26 }); if (mine) { f.o.put++; Game.ev('douse'); } },
  /* puts out everything within r tiles */
  douse(x, y, r, mine) { let n = 0; for (const [k, f] of this.m) if (hyp(f.x + f.w / 2 - x, f.y + .5 - y) <= r) { this.out(k, f, mine); n++; } if (n) Snd.at('hiss', x * T, y * T); return n; },
  /* what is left when it has eaten its fill */
  ash(k, f) {
    const w = Game.world, id = w.fgAt(f.x, f.y), b = BLOCKS[id], F = BURNS[id], X = f.x * T + 6, Y = f.y * T + 6; FX.dots(X, Y, '#ff9a3a', 3, 30, { vy: -24 });
    if (F) {
      if (F.k === 'grass') w.setFg(f.x, f.y, B_(b.drop)); else if (b.trunk) w.setFg(f.x, f.y, B_('trunk_charwood'), w.metaAt(f.x, f.y)); else if (F.soft) w.setFg(f.x, f.y, 0); else { const L = w.breakAt(f.x, f.y); for (const q of L) if (!ITEM[q[0]].block || q[4]) Drops.many([q]); if (chance(.16)) Drops.add('embercoal', 1, X, Y); FX.puff(X, Y, '#4a4248', 4, 26, { a: .5 }); }
    } else if (BURNW[w.bgAt(f.x, f.y)]) w.setBg(f.x, f.y, 0);
    const n = this.fuel(w, f.x, f.y); if (n && !n.soft) { f.l = f.L = n.l * rnd(.8, 1.2); f.top = f.tr = 0; } else { this.m.delete(k); this.scar.set(k, Game.tick + 2400); }
  },
  tick() {
    const w = Game.world, P = Game.me; if (this.w !== w) this.clear(); if (this.m.size) this.beat(P); this.acc += DT; if (this.acc < .1) return; this.acc -= .1; this.n++; this.cd -= .1; this.sayT -= .1; if (this.n % 100 === 0 && Net.host()) this.nature(w, P); if (!this.m.size) return; if (this.scar.size > 1500) for (const [k, t] of this.scar) if (t < Game.tick) this.scar.delete(k);
    const wind = Env.wind, wa = Math.abs(wind), ws = Math.sign(wind), wetness = clamp(Env.rain + Env.snow * .7, 0, 1), spread = Settings.fires !== false;
    for (const [k, f] of [...this.m]) {
      if (Math.abs(f.x * T - P.x) > 2600) { this.m.delete(k); continue; } const F = this.fuel(w, f.x, f.y); if (!F) { this.m.delete(k); continue; } if (this.wet(w, f.x, f.y)) { this.out(k, f); continue; } const open = f.y <= w.surf(f.x) + 1 && Env.depth < .6, rain = open ? wetness : 0; if (rain > .1 && chance(rain * (F.soft ? .035 : .018))) { this.out(k, f); continue; }
      f.l -= .1; if (f.l <= 0) { this.ash(k, f); continue; } if (!spread || f.o.n <= 0 || f.L - f.l < .5) continue;
      for (let i = this.K + (open && wa > .8 ? 1 : 0); i--;) { const x = f.x + rint(-2, 1 + f.w) + (open && chance(Math.min(.6, wa * .35)) ? ws : 0), y = f.y + pick([-3, -2, -2, -1, -1, 0, 0, 0, 1, 1, 2]), t = this.fuel(w, x, y); if (t && chance(t.c * (1 - rain * .8))) this.light(x, y, f.o); }
      /* a spark on the wind, landing further on */
      if (open && wa > .5 && chance(.0022 * wa)) { const x = f.x + ws * rint(4, 10); for (let y = f.y - 5; y < f.y + 7; y++) if (this.fuel(w, x, y)) { if (this.light(x, y, f.o)) for (let i = 0; i < 3; i++) FX.add('ember', f.x * T, f.y * T - 8, (x - f.x) * T, rnd(-60, -30), 1, 1, '#ffb050', 90); break; } }
    }
    if (this.n % 5 === 0) this.hurt(w, P); if (this.n % 5 === 2) this.brigade(); if (this.n % 10 === 4) this.ends(P);
  },
  /* the last flame of a big one */
  ends(P) { const live = new Set(); for (const f of this.m.values()) live.add(f.o); for (const o of this.big || []) if (!live.has(o) && o.lit > 24) UI.toast(o.put > o.lit * .2 ? 'The fire is out. Well done.' : 'The fire has burned itself out.', '#8dffb0'); this.big = live; },
  hurt(w, P) {
    const on = (x, y, h) => { const i = Math.floor(x / T); for (let j = Math.floor((y - h) / T); j <= Math.floor((y + 3) / T); j++) if (this.m.has(tk(i, j))) return true; return false; };
    if (!P.dead && !P.ride && !P.stat.lava && !Game.creative && (on(P.x - 4, P.y, 20) || on(P.x + 4, P.y, 20))) { P.buff('burn', 2); P.hurt(5, { fire: 1, soft: 1 }); if (!this.told) { this.told = 1; UI.toast('You are on fire. Get out of the flames.', '#ff9a5a'); } }
    for (const e of Ents.a) if (!e.dead && !e.fly && on(e.x, e.y, 10)) Ents.status(e, 'burn', 2.5);
  },
  /* people who live here carry water */
  brigade() {
    if (this.sayT < -1) for (const L of Civ.on.values()) for (const n of L) { let b = 320, t = null; for (const f of this.m.values()) { const d = hyp(f.x * T + 6 - n.x, (f.y * T - n.y) * .8); if (d < b) { b = d; t = f; } } if (!t) continue; if (b > 60 && n.st !== 'sleep') { n.tx = clamp(t.x * T + 6, n.lo === undefined ? -1e9 : n.lo, n.hi === undefined ? 1e9 : n.hi); n.wait = 1.6; }
      if (b < 78 && chance(n.st === 'sleep' ? .05 : .14)) { FX.dots(n.x + (t.x * T - n.x) * .6, n.y - 18, '#6fc3ff', 9, 60, { g: 200 }); Snd.at('splash', n.x, n.y); this.douse(t.x + .5, t.y, 2.3); if (this.said === undefined || this.said < Game.tick) { this.said = Game.tick + 300; n.say(pick(['Fire! Bring water!', 'Over here! Buckets!', 'Not our homes. Not today.', 'Keep it wet!']), 2.6); } } }
  },
  /* any swing beats flames out; a shovel or a scooper does it best */
  beat(P) { const A = P.act; if (!A || !A.reach || A === this.swing || A.p < .28) return; this.swing = A; const [sx, sy] = P.shoulder(), it = A.it, wide = it && (it.tool === 'shovel' || it.tool === 'scoop'), r = Math.min(A.reach, 24), t = A.tile, x = t ? t[0] + .5 : (sx + Math.cos(A.dir) * r) / T, y = t ? t[1] + .5 : (sy + Math.sin(A.dir) * r + 5) / T; if (this.douse(x, y, wide ? 2.9 : 1.5, 1)) this.hit = Game.tick; },
  /* how it starts by itself */
  nature(w, P) {
    if (this.cd > 0 || this.m.size || Settings.fires === false || Env.depth > .3 || Game.boss || Game.rec.still) return; const d = clamp(Env.sun.k, 0, 1) * clamp(1 - Env.rain * 2 - Env.snow * 2, 0, 1) * (DRY[Env.bio] || 0); if (chance(.035 * d)) this.wildfire(w, P, 'The heat did it.');
  },
  wildfire(w, P) { for (let i = 0; i < 12; i++) { const s = chance(.5) ? 1 : -1, x = Math.floor(P.x / T) + s * rint(38, 78), y = w.surf(x); if (Math.abs(y * T - P.y) > 900 || !DRY[w.col(x).bk]) continue; const o = this.start(x, y, { wild: 1, n: rint(130, 320) }, 2); if (o) { for (let j = -7; j <= 7; j++) for (const d of [-1, 0]) this.light(x + j, w.surf(x + j) + d, o); this.cd = 320; this.alarm(s); return o; } } return null; },
  alarm(s) { UI.banner('Wildfire', `Smoke to the ${s > 0 ? 'east' : 'west'}. Beat it out, drown it, or stay away.`); Snd.at('alarm', Game.me.x + s * 200, Game.me.y); },

  /* ----- the look ----- */
  frame(dt) {
    if (!this.m.size) return; this.puffs = Math.min(4, this.puffs + dt * 34); const wx = Env.wind * 26; let near = 1e9;
    for (const f of this.m.values()) { const X = f.x * T + 6, Y = f.y * T; near = Math.min(near, hyp(X - Cam.x, Y - Cam.y)); if (!FX.onView(X, Y, 90)) continue; const c = f.top ? 30 : 4; if (chance(dt * (f.top ? 5 : 1.4))) FX.add('ember', X + rnd(-c, c), Y - rnd(0, f.top ? 34 : 8), wx * .7 + rnd(-8, 8), rnd(-62, -26), rnd(.7, 1.9), 1, chance(.4) ? '#ffe08a' : '#ff8a3a'); if (this.puffs > 1 && chance(dt * (f.top ? 6 : 1.7))) { this.puffs--; FX.add('puff', X + rnd(-c, c), Y - (f.top ? 38 : 12), wx + rnd(-5, 5), rnd(-34, -20), rnd(2.4, 4.4), rnd(4, 8), pick(['#2e2930', '#3b353c', '#544c52']), -5, .35, { a: .42 }); } }
    if (near < 700 && (this.snd = (this.snd || 0) - dt) < 0) { this.snd = rnd(.05, .2); const v = clamp(1 - near / 700, 0, 1) * clamp(this.m.size / 14, .35, 1); Snd.play(chance(.24) ? 'blaze' : 'crackle', v, 0, rnd(.7, 1.4)); }
  },
  /* solid orange on the picture itself, and only a breath of it on the glow layer, or it turns white */
  draw(e, g) {
    if (!this.m.size) return; const t = R.time * 12, A = flameFrames('#ff5a14'), B = flameFrames('#ffa01e'); e.imageSmoothingEnabled = g.imageSmoothingEnabled = false; g.globalAlpha = .3; e.globalAlpha = 1;
    const put = (F, i, x, y, w, h) => { const q = F[mod(Math.floor(t + i), 10)], a = Math.round(x - w / 2), b = Math.round(y - h), c = Math.round(w), d = Math.round(h); e.drawImage(q, a, b, c, d); if (F === A) g.drawImage(q, a, b, c, d); };
    for (const f of this.m.values()) {
      const X = (f.x + f.w / 2) * T, Y = (f.y + 1) * T; if (!FX.onView(X, Y, 70)) continue; const z = Math.min(1, (f.L - f.l) * 1.6 + .25, f.l * .8 + .3), id = Game.world.fgAt(f.x, f.y), gr = BURNS[id] && BURNS[id].k === 'grass', by = gr ? Y - 9 : Y + 1;
      if (f.top) for (let i = 0; i < 7; i++) { const a = h01(f.s, i, 3), b = h01(f.s, i, 9), q = z * (1.1 + h01(f.s, i, 5) * 1.1); put(A, f.s + i * 3, X + (a - .5) * 54, Y + 4 - b * 34, 14 * q, 19 * q); if (i & 1) put(B, f.s + i * 5, X + (a - .5) * 50, Y + 3 - b * 34, 7 * q, 11 * q); }
      const q = z * (f.tr ? 1.15 : .95 + (f.s % 5) * .12); put(A, f.s, X + (f.tr ? (f.s & 1 ? 3 : -3) : 0), by, Math.max(12, f.w * 9) * q, 18 * q); put(B, f.s + 4, X + (f.tr ? (f.s & 1 ? 2 : -2) : (f.s % 3) - 1), by, 7 * q, 10 * q);
    } g.globalAlpha = 1;
  },
  lights(L) { let n = 0, i = 0; for (const f of this.m.values()) { if (!f.top && i++ % 3) continue; const X = f.x * T + 6, Y = f.y * T; if (!FX.onView(X, Y, 120)) continue; const k = .85 + .15 * Math.sin(R.time * 9 + f.s); L.add(X, Y - (f.top ? 14 : 4), [1.05, .5, .16], (f.top ? 1.5 : .8) * k); if (++n > 26) break; } },

  /* ----- keeping it ----- */
  pack() { const O = [], F = []; for (const f of this.m.values()) { let i = O.indexOf(f.o); if (i < 0) i = O.push(f.o) - 1; F.push([f.x, f.y, +f.l.toFixed(1), i]); } return F.length ? { o: O.map(o => [o.n, o.by, o.wild, o.lit, o.put, o.rep || 0]), f: F } : 0; },
  unpack(s) { this.clear(); if (!s || !Array.isArray(s.f) || !Array.isArray(s.o)) return; const O = s.o.map(q => ({ n: q[0] | 0, by: q[1], wild: q[2], lit: q[3] | 0, put: q[4] | 0, rep: q[5] })); for (const q of s.f.slice(0, this.MAX)) { const o = O[q[3]]; if (!o) continue; o.n++; o.lit--; if (this.light(q[0], q[1], o)) { const f = this.m.get(tk(q[0], q[1])); if (f) f.l = Math.min(f.L, q[2]); } else o.lit++; } },
};
Object.assign(SFX, { crackle: [['n', 'bandpass', 2400, 900, .035, .2, 0, 2.4], ['n', 'highpass', 4200, 2600, .016, .14, .012]], blaze: [['n', 'lowpass', 520, 240, .7, .2]] });
ACH.splice(ACH.length - 1, 0, ['arson', 'Playing with fire', 'Start a fire with your own hands.', 'arson', 1], ['brigade', 'Bucket brigade', 'Put out 50 flames.', 'douse', 50]); TINFO.arson = ['make', 1, 'sparker']; TINFO.brigade = ['folk', 2, 'scoop_water'];
{
  const st = Game.step, df = Game.drawFront, li = Game.lights, sv = Game.save, cl = Civ.load, pa = Game.placeAt, dg = Game.dig, sk = Game.struck, en = Shots.end, bo = Shots.boom, hd = UI.hud;
  Game.step = function () { st.call(this); if (this.mode === 'play' && this.me) Fire.tick(); };
  Game.drawFront = function (s, g, e, a) { const r = df.call(this, s, g, e, a); if (this.mode === 'play') Fire.draw(s, g); return r; };
  Game.lights = function (L) { li.call(this, L); if (this.mode === 'play') Fire.lights(L); };
  Game.save = function (...a) { if (this.rec && this.mode === 'play') this.rec.fire = Fire.pack(); return sv.apply(this, a); };
  Civ.load = function (r, ...a) { const q = cl.call(this, r, ...a); Fire.unpack(r && r.fire); return q; };
  UI.hud = function (dt) { hd.call(this, dt); if (!Game.paused) Fire.frame(dt); };
  Game.placeAt = function (p, I, it) {
    if (it.pours === 'spark') { if (!I.fireHit) return false; const t = this.tileAt(p, I); if (!t) return false; const x = t[0] * T + 6, y = t[1] * T + 6; FX.spark(x, y, '#ffd45a', 9, 120); Snd.at('clink', x, y); if (Fire.start(t[0], t[1], { by: 1, n: 260 }, 1)) FX.flash(x, y, '#ff9a3a', 1, .16); else this.say(this.world.lqAt(t[0], t[1]) ? 'Too wet to burn.' : 'That will not catch. Try grass, a tree or wood.'); return true; }
    if (it.pours === 'firepot') { if (!I.fireHit) return false; const [sx, sy] = p.shoulder(), a = p.aimAt(I, 60); Shots.add({ k: 'rock', x: sx, y: sy, a, sp: 430, g: 620, dmg: 14, by: p, c: '#ff8a2a', life: 3, r: 4, boom: 34, lit: 1, inf: 'burn' }); if (!this.creative) this.use1(p); Snd.at('swing', p.x, p.y); return true; }
    const t = it.pours === 'water' && I.fireHit ? this.tileAt(p, I) : null, r = pa.call(this, p, I, it); if (r && t) Fire.douse(t[0] + .5, t[1] + .5, 4.2, 1); return r;
  };
  /* the blow that beats a flame out does not also chop what was burning */
  Game.dig = function (p, x, y, it, wall) { if (Fire.m.size && !this.creative) { const [ox, oy] = this.world.origin(x, y); if (Fire.hit === this.tick || Fire.m.has(tk(ox, oy))) { Fire.douse(x + .5, y + .5, 1.2, 1); return; } } return dg.call(this, p, x, y, it, wall); };
  Game.struck = function (x, y) { if (sk) sk.call(this, x, y); if (Net.host() && Settings.fires !== false && Fire.cd <= 0 && !Fire.m.size && chance(.3)) { const o = Fire.start(Math.floor(x / T), Math.floor(y / T), { wild: 1, n: rint(120, 260) }, 2); if (o) { Fire.cd = 240; UI.toast('Lightning has started a fire.', '#ffb35a'); } } };
  /* hot shots and blasts leave flames behind */
  const hot = q => q.k === 'fire' || AILS[q.inf] === 'burn' || AILS[q.el] === 'burn';
  Shots.end = function (q, wall) { const b = q.boom; en.call(this, q, wall); if (!b && !q.vis && !q.net && hot(q) && chance(q.foe ? .16 : .1)) Fire.start(Math.floor(q.x / T), Math.floor(q.y / T), { by: q.foe ? 0 : 1, shot: 1, n: q.foe ? 50 : 120 }, 1); };
  Shots.boom = function (q) { bo.call(this, q); if (q.vis || q.net) return; const X = q.x / T, Y = q.y / T, r = q.boom / T; if (q.lit) { const o = { by: 1, n: 300 }; let O = null; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = Math.floor(X) + i, y = Math.floor(Y) + j; if (hyp(i, j) > 4.4) continue; if (!O) O = Fire.start(x, y, o, 0); else Fire.light(x, y, O); } } else if (chance(hot(q) ? .5 : .2)) Fire.start(Math.floor(X + rnd(-r, r) * .6), Math.floor(Y + rnd(-r, r) * .4), { by: q.foe ? 0 : 1, shot: 1, n: q.foe ? 40 : 90 }, 1); };
}
