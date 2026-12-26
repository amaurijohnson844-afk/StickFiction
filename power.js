'use strict';
/* Electricity. Generators make power, poles carry it, batteries keep it, and machines and turrets use it.
   Everything in reach of the same poles is one grid and shares what there is. Machines far away sleep and catch up
   when you come back, so a mine keeps filling its chest while you are out. */
const MACH = {
  gen_burn: { make: 14, burn: 1 }, gen_sun: { make: 9, sun: 1 }, gen_wind: { make: 12, wind: 1 }, gen_star: { make: 46 }, battery: { cap: 420 }, pole: { pole: 1 },
  miner: { use: 6, rate: .17, half: 8, deep: 42, tier: 7 }, miner2: { use: 15, rate: .55, half: 14, deep: 80, tier: 99 }, smelter: { use: 6, rate: .34 },
  turret_dart: { use: 5, tur: 1, r: 330, cd: .42, cost: .9, lv: 3, k: .75, c: '#ffcf5a' }, turret_arc: { use: 8, tur: 2, r: 215, cd: 1.05, cost: 3, lv: 7, k: .9, c: '#6fe8ff' }, turret_beam: { use: 12, tur: 3, r: 470, cd: 1.9, cost: 6.5, lv: 11, k: 2.3, c: '#ff9a4a' },
  lamp_volt: { use: .6, lamp: 1 },
};
for (const [k, n, c, w, h, st, out, need, rar, d, o] of [
  ['gen_burn', 'Coal burner', '#8a5a4a', 3, 2, 'forge', 1, 'bar_cuprel:6 #stone:12 #wire:4', 2, 'Burns embercoal, wood or gel and makes 14 power. Open it to put fuel in.', { act: 'chest', slots: 5, flat: 1 }],
  ['gen_sun', 'Sun panel', '#3f7fd8', 3, 2, 'volt', 1, 'glass:6 bar_ferrox:3 #wire:5', 2, 'Makes up to 9 power by day. Needs open sky above it.', {}],
  ['gen_wind', 'Windmill', '#e6d3b4', 3, 6, 'forge', 1, '#wood:20 bar_cuprel:6 gear_cuprel:4', 2, 'Makes 4 to 16 power, day and night. More when it is windy and when it stands high up.', {}],
  ['gen_star', 'Star core', '#c79bff', 3, 3, 'volt', 1, 'bar_astralite:8 stardust:20 circuit:10', 5, 'A small star in a bottle. Makes 46 power and never stops.', { glow: 1, light: [.7, .5, 1.1] }],
  ['battery', 'Battery', '#4fe0a0', 2, 2, 'volt', 1, 'bar_ferrox:4 circuit:2 embercoal:4', 2, 'Keeps 420 power for the night. Power that nobody uses goes in here.', { flat: 1 }],
  ['pole', 'Power pole', '#a9743f', 1, 4, 'bench', 2, '#wood:4 #wire:1', 1, 'Carries power. Poles find each other up to 26 blocks apart and connect everything up to 13 blocks around them.', {}],
  ['miner', 'Mining drill', '#ff9a3c', 3, 3, 'volt', 1, 'bar_ferrox:8 gear_cuprel:6 circuit:2', 3, 'Digs up the ore below it by itself. Uses 6 power. Put a chest or a smelter right next to it and it fills that.', { act: 'chest', slots: 10 }],
  ['miner2', 'Deep drill', '#46e0d0', 3, 3, 'volt', 1, 'bar_cindrite:8 gear_voltite:6 circuit:6', 4, 'Three times faster, twice as deep and hard enough for every ore. Uses 15 power.', { act: 'chest', slots: 20 }],
  ['smelter', 'Volt smelter', '#ff6a4a', 3, 2, 'volt', 1, '#stone:20 bar_ferrox:6 circuit:2', 3, 'Turns raw ore into bars by itself, two ore for one bar. Takes ore from a chest next to it and puts the bars back. Uses 6 power.', { act: 'chest', slots: 10, flat: 1 }],
  ['turret_dart', 'Bolt turret', '#ffcf5a', 2, 2, 'volt', 1, 'bar_ferrox:6 gear_cuprel:4 circuit:2', 3, 'Shoots fast at anything that attacks. Uses 5 power while it charges.', {}],
  ['turret_arc', 'Arc turret', '#6fe8ff', 2, 2, 'volt', 1, 'bar_voltite:8 circuit:6 #gem:3', 4, 'Lightning that jumps between up to 5 enemies. Short range. Uses 8 power.', {}],
  ['turret_beam', 'Sunbeam turret', '#ff9a4a', 2, 2, 'volt', 1, 'bar_prismite:8 circuit:10 #gem:5', 5, 'A long hot beam that goes through everyone in the way. Uses 12 power.', {}],
  ['lamp_volt', 'Volt lamp', '#d8f4ff', 1, 3, 'forge', 2, 'glass:2 bar_cuprel:1 #wire:2', 1, 'Very bright as long as it has power.', {}],
]) { addBlock(k, n, Object.assign({ solid: 0, furn: 1, sprite: k, fw: w, fh: h, col: c, floor: 1, hard: 12, rar, desc: d, mach: 1 }, o)); later(k, out, st, need); }

/* ---------- how they look ---------- */
const plate = (p, x, y, w, h, R) => { p.rect(x, y, w, h, R[3]); p.rect(x, y, w, 1, R[6]); p.rect(x, y, 1, h, R[5]); p.rect(x + w - 1, y, 1, h, R[1]); p.rect(x, y + h - 1, w, 1, R[1]); p.set(x + 1, y + 1, R[6]); };
const STEEL = '#8f9db5', DARKS = '#3a4258';
SP.gen_burn = (p, R, g) => {
  const S = RP(STEEL), D = RP(DARKS); plate(p, 1, 9, 23, 14, R); p.rect(3, 12, 12, 8, D[1]); p.rect(3, 12, 12, 1, D[0]); for (let i = 0; i < 4; i++) p.rect(4 + i * 3, 13, 1, 7, D[4]); p.rect(17, 12, 5, 3, D[2]); p.rect(18, 17, 3, 3, RP('#ffcf5a')[4]); p.rect(0, 22, 36, 2, D[2]);
  p.rect(16, 0, 5, 9, S[3]); p.rect(16, 0, 1, 9, S[5]); p.rect(20, 0, 1, 9, S[1]); p.rect(15, 0, 7, 2, S[5]); p.rect(15, 5, 7, 1, S[2]); p.disc(29, 15, 6.4, D[2]); p.ball(29, 15, 5.6, S, 2, 6); p.disc(29, 15, 2.4, D[2]); p.rect(24, 13, 2, 5, D[3]); p.rect(26, 21, 7, 2, D[3]);
};
SP.gen_sun = (p, R) => {
  const S = RP(STEEL), D = RP(DARKS); p.rect(16, 12, 4, 10, S[3]); p.rect(16, 12, 1, 10, S[5]); p.rect(19, 12, 1, 10, S[1]); p.rect(10, 22, 16, 2, D[3]); p.rect(10, 22, 16, 1, S[4]);
  for (let x = 0; x < 34; x++) { const y = Math.round(11 - x * .29); for (let j = 0; j < 6; j++) p.set(x + 1, y + j, j === 0 ? S[6] : j === 5 ? S[1] : (x % 7 === 0) ? S[4] : j === 3 ? R[1] : R[(x * 3 + j * 5) % 11 < 3 ? 6 : j < 3 ? 5 : 3]); }
};
SP.gen_wind = (p, R) => {
  const W = RP('#a9743f'), S = RP(STEEL); for (let y = 12; y < 72; y++) { const w = 3 + (y - 12) * .1; for (let x = -Math.round(w); x <= w; x++) p.set(18 + x, y, x < -w + 1.4 ? R[6] : x > w - 1.4 ? R[1] : (y % 12 < 1) ? W[3] : x < 0 ? R[5] : R[3]); }
  p.rect(9, 70, 18, 2, S[2]); p.rect(15, 62, 6, 9, W[2]); p.rect(15, 62, 6, 1, W[5]); p.rect(16, 34, 4, 4, RP('#3a2c4a')[2]); p.rect(12, 9, 13, 7, W[4]); p.rect(12, 9, 13, 1, W[6]); p.rect(12, 15, 13, 1, W[1]); p.rect(14, 7, 9, 2, W[5]);
};
SP.gen_star = (p, R, g) => {
  const S = RP(STEEL), D = RP(DARKS); p.rect(3, 30, 30, 6, S[3]); p.rect(3, 30, 30, 1, S[6]); p.rect(3, 35, 30, 1, S[1]); p.rect(6, 32, 24, 2, D[1]); for (let i = 0; i < 6; i++) p.rect(7 + i * 4, 32, 2, 2, R[5]); p.rect(3, 0, 30, 4, S[3]); p.rect(3, 0, 30, 1, S[6]); p.rect(3, 3, 30, 1, S[1]);
  for (const x of [4, 30]) { p.rect(x, 4, 2, 26, S[4]); p.rect(x + 1, 4, 1, 26, S[2]); } p.each((x, y) => (x > 5 && x < 30 && y > 3 && y < 30) ? D[(x + y) % 9 < 1 ? 2 : 1] : 0); for (let y = 6; y < 28; y += 3) p.set(8, y, D[4]);
};
SP.battery = (p, R) => { const S = RP(STEEL), D = RP(DARKS); plate(p, 2, 4, 20, 20, S); p.rect(5, 0, 4, 4, RP('#ff7a5a')[4]); p.rect(5, 0, 4, 1, RP('#ff7a5a')[6]); p.rect(15, 0, 4, 4, R[4]); p.rect(15, 0, 4, 1, R[6]); p.rect(5, 7, 14, 14, D[1]); p.rect(5, 7, 14, 1, D[0]); for (let i = 1; i < 5; i++) p.rect(5, 7 + i * 3 - 1 + (i > 3 ? 0 : 0), 14, 1, D[2]); };
SP.pole = (p, R) => { const S = RP('#dfe9f5'); p.rect(4, 2, 4, 46, R[3]); p.rect(4, 2, 1, 46, R[5]); p.rect(7, 2, 1, 46, R[1]); for (const y of [15, 27, 39]) p.rect(4, y, 4, 1, R[2]); p.rect(0, 6, 12, 3, R[4]); p.rect(0, 6, 12, 1, R[6]); p.rect(0, 8, 12, 1, R[1]); for (const x of [1, 9]) { p.rect(x, 2, 2, 4, S[4]); p.set(x, 2, S[6]); p.set(x + 1, 5, S[2]); } p.rect(3, 46, 6, 2, R[2]); };
const drillArt = (p, R, g, deep) => {
  const S = RP(STEEL), D = RP(DARKS); for (const x of [1, 31]) { p.rect(x, 6, 4, 30, S[3]); p.rect(x, 6, 1, 30, S[6]); p.rect(x + 3, 6, 1, 30, S[1]); p.rect(x - 1, 34, 6, 2, D[2]); } p.line(5, 32, 30, 18, D[4], 2); p.line(30, 32, 5, 18, D[3], 2); plate(p, 3, 4, 30, 13, R); for (let i = 0; i < 6; i++) p.line(5 + i * 5, 15, 8 + i * 5, 12, INK, 1); p.rect(6, 7, 10, 4, D[1]); p.rect(20, 6, 9, 6, D[2]); p.disc(24, 9, 2.4, S[4]); p.set(23, 8, S[6]); p.rect(11, 0, 5, 4, S[3]); p.rect(11, 0, 5, 1, S[6]); p.rect(18, 1, 8, 3, R[5]); if (deep) { p.rect(4, 0, 4, 4, R[6]); p.rect(28, 0, 4, 4, R[6]); p.rect(6, 7, 10, 1, R[6]); }
};
SP.miner = (p, R, g) => drillArt(p, R, g, 0); SP.miner2 = (p, R, g) => drillArt(p, R, g, 1);
SP.smelter = (p, R) => { const S = RP(STEEL), D = RP(DARKS); plate(p, 1, 4, 34, 18, S); p.rect(0, 22, 36, 2, D[2]); p.rect(12, 8, 12, 11, D[1]); p.rect(11, 7, 14, 1, S[6]); p.rect(2, 7, 7, 3, R[4]); p.rect(2, 7, 7, 1, R[6]); p.rect(27, 7, 6, 3, R[4]); p.rect(27, 7, 6, 1, R[6]); p.rect(4, 0, 6, 4, S[2]); p.rect(4, 0, 6, 1, S[5]); p.rect(26, 1, 6, 3, S[2]); p.rect(26, 1, 6, 1, S[5]); for (let i = 0; i < 3; i++) { p.rect(3, 13 + i * 2, 5, 1, D[2]); p.rect(28, 13 + i * 2, 5, 1, D[2]); } };
const turBase = (p, R) => { const S = RP(STEEL), D = RP(DARKS); p.line(12, 13, 3, 22, S[3], 3); p.line(12, 13, 21, 22, D[4], 3); p.rect(0, 21, 24, 3, D[3]); p.rect(0, 21, 24, 1, S[5]); p.rect(9, 11, 6, 11, S[4]); p.rect(9, 11, 1, 11, S[6]); p.rect(14, 11, 1, 11, S[1]); p.rect(9, 16, 6, 2, R[4]); };
SP.turret_dart = SP.turret_arc = SP.turret_beam = turBase;
SP.lamp_volt = (p, R) => { const S = RP(STEEL), D = RP(DARKS); p.rect(5, 9, 2, 25, S[4]); p.rect(6, 9, 1, 25, S[2]); p.rect(2, 34, 8, 2, D[3]); p.rect(2, 34, 8, 1, S[5]); p.rect(2, 0, 8, 2, S[4]); p.rect(2, 0, 8, 1, S[6]); p.rect(2, 2, 8, 6, R[5]); p.rect(3, 3, 6, 4, R[6]); p.rect(1, 8, 10, 1, S[3]); };
/* the parts that move */
const MART = {
  c: {}, lit(k, x, y) { const l = Math.round(clamp(lum(x, y), .16, 1) * 6); if (l > 5) return this.get(k); const q = k + l; if (this.c[q]) return this.c[q]; const h = this.get(k), c = mkCanvas(h.width, h.height), g = c.getContext('2d'); g.drawImage(h, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(12,8,34,${(.82 * (1 - l / 6)).toFixed(2)})`; g.fillRect(0, 0, c.width, c.height); return this.c[q] = c; },
  get(k) { if (this.c[k]) return this.c[k]; const S = RP(STEEL), D = RP(DARKS); let p; if (k === 'blade') { const R = RP('#fff3dc'), W = RP('#a9743f'); p = new Pix(30, 9); p.rect(0, 4, 30, 1, W[4]); for (let x = 5; x < 29; x++) for (let y = 0; y < 4; y++) p.set(x, y + (x > 26 ? 1 : 0), x % 6 === 0 ? W[3] : y === 0 ? R[6] : R[4 - (y >> 1)]); p.outline(.4); }
    else if (k === 'bit' || k === 'bit2') { const R = RP(k === 'bit' ? '#c9d3e6' : '#7ff5e6'); p = new Pix(11, 40); for (let y = 0; y < 40; y++) { const w = y < 26 ? 2 : 4.6 * (1 - (y - 26) / 14); for (let x = -5; x <= 5; x++) if (Math.abs(x) <= w) p.set(5 + x, y, y < 26 ? (x < 0 ? S[5] : S[2]) : (x + y * 2) % 6 < 2 ? R[2] : x < 0 ? R[6] : R[4]); } }
    else { const M = MACH[k], R = RP(BLOCK[k].col); p = new Pix(30, 14); if (k === 'turret_dart') { p.rect(2, 4, 13, 7, R[3]); p.rect(2, 4, 13, 1, R[6]); p.rect(2, 10, 13, 1, R[1]); p.rect(0, 6, 3, 4, D[3]); for (const y of [4, 8]) { p.rect(15, y, 12, 2, S[4]); p.rect(15, y, 12, 1, S[6]); p.rect(26, y - 1, 3, 4, D[4]); } p.rect(5, 6, 5, 2, INK); } else if (k === 'turret_arc') { p.ball(8, 7, 6, R, 2, 6); p.rect(13, 6, 9, 3, S[4]); p.rect(13, 6, 9, 1, S[6]); for (const x of [15, 18, 21]) { p.rect(x, 3, 2, 9, R[4]); p.rect(x, 3, 1, 9, R[6]); } p.ball(26, 7, 3, R, 4, 6); } else { p.rect(1, 3, 17, 9, D[3]); p.rect(1, 3, 17, 1, S[5]); p.rect(1, 11, 17, 1, D[1]); p.rect(4, 5, 9, 4, R[4]); p.rect(4, 5, 9, 1, R[6]); p.rect(18, 4, 8, 7, S[3]); p.rect(18, 4, 8, 1, S[6]); p.rect(26, 2, 3, 11, S[4]); p.rect(26, 2, 1, 11, S[6]); p.rect(28, 5, 1, 5, R[6]); } p.outline(.4); }
    return this.c[k] = p.canvas(); }
};

/* ---------- the grid ---------- */
const FUEL = k => k === 'embercoal' ? 60 : k === 'globgel' || k === 'resin' ? 20 : inGroup(k, '#wood') || ITEM[k].name.endsWith(' log') ? 12 : 0;
const Pow = {
  w: null, L: [], G: [], wires: [], dirty: 1, t: 0, size: -1, by: { side: 'me', x: 0, y: 0 },
  reg(w, x, y, b) { const k = x + ',' + y, t = w.te.get(k) || {}; if (b.slots && !t.inv) t.inv = Array(b.slots).fill(null); t.m = b.key; w.te.set(k, t); this.dirty = 1; return t; },
  clock(w) { return (w.day + w.time / 24) * DAYLEN; },
  scan(w) {
    this.w = w; this.dirty = 0; this.size = w.te.size; const old = new Map(this.L.map(m => [m.k, m])); this.L = []; for (const [k, t] of w.te) { const b = t && t.m && BLOCK[t.m]; if (!b || !MACH[t.m]) continue; const o = old.get(k); if (o && o.t === t) { this.L.push(o); continue; } const [x, y] = k.split(',').map(Number); this.L.push({ k, x, y, b, D: MACH[t.m], t, cx: (x + b.fw / 2) * T, cy: (y + b.fh / 2) * T, top: y * T + (t.m === 'pole' ? 5 : 3), a: -.4, sat: 1, cd: rnd(.5), last: this.clock(w), spin: rnd(9) }); }
    const L = this.L, up = L.map((_, i) => i), f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, n = L.length; this.wires = [];
    for (let i = 0; i < n; i++) { const a = L[i]; let best = null; const P = []; for (let j = 0; j < n; j++) { if (i === j) continue; const b = L[j], d = hyp(a.cx - b.cx, a.cy - b.cy), pp = a.D.pole && b.D.pole, one = a.D.pole || b.D.pole; if (d > (pp ? 26 : one ? 13 : 5) * T + 4) continue; if (i < j) up[f(i)] = f(j); if (pp && i < j) P.push([d, b]); if (!a.D.pole && b.D.pole && (!best || d < best[0])) best = [d, b]; } P.sort((q, r) => q[0] - r[0]); for (const [, b] of P.slice(0, 3)) this.wires.push([b, a]); if (best) this.wires.push([best[1], a]); }
    const M = new Map(); L.forEach((m, i) => { const r = f(i); let g = M.get(r); if (!g) M.set(r, g = { m: [], make: 0, use: 0, E: 0, cap: 0, sat: 1 }); g.m.push(m); m.g = g; }); this.G = [...M.values()];
  },
  sky(m) { if (m.skT > R.time - 6) return m.sk; m.skT = R.time; const w = this.w; let o = 1; for (let i = 0; i < m.b.fw && o; i++) for (let j = 1; j < 26; j++) if (w.solid(m.x + i, m.y - j)) { o = 0; break; } return m.sk = o; },
  /* everything a grid does in dt seconds; dt can be a whole night when you come back from far away */
  run(g, dt, far) {
    const w = this.w; let free = 0, need = 0, cap = 0, E = 0, coal = [], pot = 0; const high = m => clamp((w.surf(m.x) - m.y) / 60, 0, 1);
    for (const m of g.m) {
      const D = m.D, t = m.t; m.out = 0; if (D.cap) { cap += D.cap; E += t.e = clamp(t.e || 0, 0, D.cap); } if (D.sun) { const d = far ? .45 : clamp(1.15 - Env.night * 1.5, 0, 1) * (1 - Env.storm * .55); m.out = this.sky(m) ? D.make * d : 0; } else if (D.wind) m.out = D.make * (.35 + clamp(Math.abs(far ? .4 : Env.wind) * .6, 0, .55) + high(m) * .4); else if (D.burn) { let f = t.f || 0; for (const s of t.inv) if (s) f += FUEL(s.k) * s.n; m.fuel = f; if (f > 0) { const s = Math.min(dt, f); coal.push([m, s]); pot += s * D.make; } } else if (D.make) m.out = D.make; free += m.out * dt;
      m.want = 0; if (D.use) { if (D.tur) m.want = (t.e || 0) < 30 ? D.use : .3; else if (D.lamp || D.pad) m.want = D.use; else if (D.deep) m.want = this.ore(m) ? D.use : 0; else if (D.rate) m.want = this.cook(m, 1) ? D.use : 0; need += m.want * dt; }
    }
    const lack = need + (cap - E) - free, k = pot > 0 ? clamp(lack / pot, 0, 1) : 0; for (const [m, s] of coal) { const D = m.D, t = m.t; m.out = D.make * k; let q = s * k; free += q * D.make; t.f = (t.f || 0) - q; while (t.f < 0) { const i = t.inv.findIndex(s => s && FUEL(s.k)); if (i < 0) { t.f = 0; break; } t.f += FUEL(t.inv[i].k); if (--t.inv[i].n <= 0) t.inv[i] = null; UI.dirty = 1; } }
    const have = free + E, sat = need > 0 ? Math.min(1, have / need) : 1; let left = clamp(have - need * sat, 0, cap); g.E = left; g.cap = cap; g.make = 0; g.use = 0; g.sat = sat; for (const m of g.m) { if (m.D.cap) m.t.e = cap ? left * m.D.cap / cap : 0; g.make += m.out; g.use += m.want; m.sat = m.want ? sat : 0; }
    for (const m of g.m) { const D = m.D, t = m.t; if (D.tur) { t.e = Math.min(30, (t.e || 0) + D.use * 1.4 * sat * dt); } else if (D.rate && m.want) { t.p = Math.min(400, (t.p || 0) + D.rate * sat * dt); while (t.p >= 1) { t.p--; if (!(D.deep ? this.dig(m) : this.cook(m))) { t.p = 0; break; } } } }
  },
  /* the chest or the smelter standing right next to a machine */
  beside(m, ore) { const w = this.w, o = []; for (const x of [m.x - 1, m.x + m.b.fw]) for (let j = 0; j < m.b.fh; j++) { const [ox, oy, b] = w.origin(x, m.y + j); if (!b.slots || o.some(q => q.x === ox && q.y === oy)) continue; if (b.mach && !(ore && b.key === 'smelter')) continue; const k = ox + ',' + oy; let t = w.te.get(k); if (!t || !t.inv) w.te.set(k, t = Object.assign(t || {}, { inv: Array(b.slots).fill(null) })); o.push({ x: ox, y: oy, b, t }); } return o.sort((a, b) => (b.b.mach || 0) - (a.b.mach || 0)); },
  give(m, k, n, ore) { for (const c of this.beside(m, ore)) if ((n = Bag.add(c.t.inv, k, n)) <= 0) return UI.dirty = 1; n = Bag.add(m.t.inv, k, n); UI.dirty = 1; return n <= 0; },
  room(m) { return m.t.inv.some(s => !s) || this.beside(m, 1).some(c => c.t.inv.some(s => !s)); },
  ore(m) {
    if (!this.room(m)) { m.why = 'Full. Empty it or put a chest next to it'; return false; } m.why = ''; if (m.q && m.q.length) return true; if (m.qT > R.time) return true; m.qT = R.time + 45; m.q = []; const w = this.w, D = m.D, x0 = m.x + 1, y0 = m.y + m.b.fh;
    for (let j = 1; j < D.deep; j++) for (let i = -D.half; i <= D.half; i++) { const b = BLOCKS[w.fgAt(x0 + i, y0 + j)]; if (b.ore && b.nat && b.drop && (b.need || 0) <= D.tier) m.q.push([x0 + i, y0 + j, b.id]); } m.q.reverse(); return true;
  },
  dig(m) {
    const w = this.w; let k = null, n = 1; while (m.q && m.q.length) { const [x, y, id] = m.q.pop(); if (w.fgAt(x, y) !== id) continue; const b = BLOCKS[id]; k = b.drop; n = chance(.3) ? 2 : 1; let f = 0; for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const q = BLOCKS[w.fgAt(x + i, y + j)]; if (q.solid === 1 && !q.ore && q.nat) { f = q.id; break; } } w.setFg(x, y, f || B_('greystone')); break; }
    /* the seam is empty: it sifts stone, and now and then finds something in it */
    if (!k) { m.t.s = (m.t.s || 0) + 1; if (m.t.s % 5) k = m.t.s % 5 === 1 ? 'embercoal' : 'greystone'; else { const L = TIERK.filter((q, i) => ITEM['ore_' + q + '_raw'] && i <= Math.min(m.D.tier, 12)); k = 'ore_' + L[Math.floor(Math.pow(Math.random(), 1.8) * L.length)] + '_raw'; } }
    m.last1 = k; m.kick = 1; m.t.n = (m.t.n || 0) + n; Game.ev('mined', n); return this.give(m, k, n, 1);
  },
  /* raw ore to bars; look only asks whether there is something to do */
  cook(m, look) {
    if (!m.rt) { m.rt = {}; for (const k of TIERK) if (ITEM['ore_' + k + '_raw'] && ITEM['bar_' + k]) m.rt['ore_' + k + '_raw'] = ['bar_' + k, 2]; m.rt.whitesand = ['glass', 1]; m.rt.sandstone = ['sunstone', 2]; } const src = [m.t.inv, ...this.beside(m).map(c => c.t.inv)]; m.why = '';
    for (const I of src) for (const s of I) { const r = s && m.rt[s.k]; if (!r || (I !== m.t.inv && s.k === 'sandstone') || Bag.count(I, s.k) < r[1]) continue; if (look) { m.why = this.room(m) ? '' : 'Full'; return !m.why; } Bag.take(I, s.k, r[1]); m.kick = 1; m.last1 = r[0]; return this.give(m, r[0], 1); } if (look) m.why = 'Waiting for raw ore'; return false;
  },
  tick() {
    const w = Game.world, p = Game.me; if (!w || !p || w.menu) return; if (this.w !== w) { this.L = []; this.dirty = 1; } if (w.te.size !== this.size) this.dirty = 1; this.t += DT; if (this.t >= .5) {
      this.t = 0; if (this.dirty) this.scan(w); if (Net.host()) { const now = this.clock(w); for (const g of this.G) { let d = 1e9; for (const m of g.m) d = Math.min(d, hyp(m.cx - p.x, m.cy - p.y)); g.near = d < 1700; if (!g.near) { g.asleep = 1; continue; } for (const m of g.m) if (w.fgAt(m.x, m.y) !== m.b.id) { w.te.delete(m.k); this.dirty = 1; } let dt = .5; const q = g.m[0].t; if (q.z && now - q.z > 3) dt = clamp(now - q.z, .5, 1500); this.run(g, dt, dt > 30); for (const m of g.m) m.t.z = Math.round(now * 10) / 10; } }
    }
    for (const m of this.L) if (m.D.tur && m.g && m.g.near !== false && FX.onView(m.cx, m.cy, 700)) this.shoot(m, w);
  },
  foes(m, r) { const o = []; for (const e of Ents.a) { if (e.dead || !e.D || !e.D.foe || !Nat.vs('me', Nat.side(e))) continue; const d = hyp(e.cx - m.cx, e.cy - m.y * T); if (d < r && Phys.clear(this.w, m.cx, m.y * T + 4, e.cx, e.cy)) o.push([d, e]); } return o.sort((a, b) => a[0] - b[0]).map(q => q[1]); },
  shoot(m, w) {
    const D = m.D, t = m.t, y0 = m.y * T + 6; m.cd -= DT; m.rec = Math.max(0, (m.rec || 0) - DT * 7); if ((m.lookT = (m.lookT || 0) - DT) <= 0) { m.lookT = .2; m.tg = (t.e || 0) >= D.cost ? this.foes(m, D.r)[0] : null; } const e = m.tg; if (!e || e.dead) { m.a += angDiff(m.a, (Math.cos(m.a) < 0 ? Math.PI : 0) + Math.sin(R.time * .7 + m.x) * .3) * .02; return; }
    const d = hyp(e.cx - m.cx, e.cy - y0), lead = D.tur === 1 ? d / 640 : 0, a = Math.atan2(e.cy - y0, e.cx + (e.vx || 0) * lead - m.cx), q = angDiff(m.a, a); m.a += clamp(q, -.16, .16); if (m.cd > 0 || Math.abs(q) > .25) return; m.cd = D.cd; t.e -= D.cost; m.rec = 1; const lv = Math.max(D.lv, w.level(m.cx, m.cy)), dmg = dmgAt(lv) * D.k, bx = m.cx + Math.cos(m.a) * 20, by = y0 + Math.sin(m.a) * 20; this.by.x = m.cx; this.by.y = y0; FX.flash(bx, by, D.c, 1.2, .12); FX.star(bx, by, D.c, 5, .1);
    if (D.tur === 1) { Shots.add({ k: 'dart', x: bx, y: by, a: m.a + rnd(-.02, .02), sp: 640, dmg, by: this.by, c: D.c, r: 3, len: 12, life: .9, kb: 60 }); Snd.at('shot', bx, by); }
    else if (D.tur === 2) { const hit = [e]; let at = e; while (hit.length < 5) { let b = null, bd = 120; for (const o of this.foes(m, D.r + 160)) { if (hit.includes(o)) continue; const k = hyp(o.cx - at.cx, o.cy - at.cy); if (k < bd) { bd = k; b = o; } } if (!b) break; hit.push(b); at = b; } let x = bx, y = by; hit.forEach((o, i) => { FX.bolt(x, y, o.cx, o.cy, D.c, 2.4 - i * .3, .2); x = o.cx; y = o.cy; FX.spark(x, y, D.c, 6, 130); Game.damage(o, dmg * (1 - i * .12), { by: this.by, dx: Math.sign(o.cx - m.cx) || 1, kb: 60, kind: 'blast', shot: 1 }); }); Snd.at('zap', bx, by); }
    else { const L = D.r, c = Math.cos(m.a), s = Math.sin(m.a); let l = 0; while (l < L && !w.solid(Math.floor((bx + c * l) / T), Math.floor((by + s * l) / T))) l += 5; FX.beam(bx, by, bx + c * l, by + s * l, D.c, 7, .28); FX.spark(bx + c * l, by + s * l, D.c, 10, 160); for (const o of this.foes(m, L + 40)) { const u = (o.cx - bx) * c + (o.cy - by) * s, v = Math.abs((o.cy - by) * c - (o.cx - bx) * s); if (u > -10 && u < l + 10 && v < 12 + (o.w || 12) / 2) Game.damage(o, dmg, { by: this.by, dx: Math.sign(c) || 1, kb: 120, up: 1, kind: 'blast', shot: 1 }); } Cam.shake(.06); Snd.at('laser', bx, by); }
  },
  say(m) {
    const g = m.g, D = m.D, t = m.t; if (!g) return ''; const n = v => v >= 10 ? Math.round(v) : Math.round(v * 10) / 10; let s = m.b.name; if (D.burn) s += m.fuel > 0 ? m.out > .1 ? `: makes ${n(m.out)}, fuel for ${Math.ceil(m.fuel / 60)} min` : ': resting, nobody needs power' : ': put coal or wood in it'; else if (D.sun) s += this.sky(m) ? `: makes ${n(m.out)}` + (m.out < 1 ? ', no sun now' : '') : ': needs open sky above it'; else if (D.make) s += `: makes ${n(m.out)}`; else if (D.cap) s += `: ${Math.round(t.e || 0)} of ${D.cap} stored`; else if (D.use) s += !m.want && m.why ? `: ${m.why.toLowerCase()}` : g.make + g.E < .5 ? ': no power' : m.sat < .97 && !D.tur ? `: only ${Math.round(m.sat * 100)}% power` : D.tur ? `: ${Math.round((t.e || 0) / .3)}% charged` : D.deep ? `: working, ${t.n || 0} dug up` : ': working';
    return s + (D.use || D.pole || D.cap ? `. Grid makes ${n(g.make)}, needs ${n(g.use)}` + (g.cap && !D.cap ? `, ${Math.round(g.E)} stored` : '') : '');
  },
  tag() { const p = Game.me; if (!this.L.length || UI.win || p.dead || p.ride) return; const mx = Ctl.mouse && !UI.block() ? [Ctl.wx, Ctl.wy] : null; let b = null, bd = 1e9; for (const m of this.L) { if (City.owns(m)) continue; const over = mx && mx[0] > m.x * T && mx[0] < (m.x + m.b.fw) * T && mx[1] > m.y * T && mx[1] < (m.y + m.b.fh) * T, d = over ? -1 : hyp(m.cx - p.x, (m.y + m.b.fh) * T - p.y); if (d < 34 && d < bd && FX.onView(m.cx, m.cy)) { bd = d; b = m; } } if (b) Tags.put('pow', b.cx, b.y * T - 8, this.say(b), 'nm'); },
  draw(e, g) {
    if (Game.mode !== 'play' || this.w !== Game.world) return; const tm = R.time; e.save(); e.imageSmoothingEnabled = g.imageSmoothingEnabled = false;
    for (const [a, b] of this.wires) { if (!FX.onView(a.cx, a.top, 200) && !FX.onView(b.cx, b.top, 200)) continue; const x0 = a.cx + (b.cx > a.cx ? 4 : -4), y0 = a.top - 2, x1 = b.cx + (b.D.pole ? b.cx > a.cx ? -4 : 4 : 0), y1 = b.top - (b.D.pole ? 2 : 0), d = hyp(x1 - x0, y1 - y0), sag = d * .13 + 3, on = a.g && a.g.make + a.g.E > .5, at = u => [lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag + Math.sin(tm * 1.3 + x0) * u * (1 - u) * 4], n = Math.max(6, Math.ceil(d / 3)); e.fillStyle = '#1c1426'; for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); e.fillRect(Math.round(x), Math.round(y), Math.ceil(Math.abs(x1 - x0) / n) + 1, 1); } if (on) { const c = a.g.sat < .5 ? '#ff7a4a' : '#ffe45a'; e.fillStyle = g.fillStyle = c; for (let i = 0; i < Math.ceil(d / 70); i++) { const u = (tm * 46 / d + i / Math.ceil(d / 70)) % 1, [x, y] = at(u); e.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); } } }
    for (const m of this.L) {
      if (!FX.onView(m.cx, m.cy, 60)) continue; const X = m.x * T, Y = m.y * T, D = m.D, t = m.t, work = m.want > 0 && m.sat > .05, put = (cv, x, y, a, fx, px, py) => { e.save(); e.translate(Math.round(x), Math.round(y)); e.rotate(a); if (fx) e.scale(1, -1); e.drawImage(cv, -px, -py); e.restore(); };
      if (D.wind) { m.spin += .012 + (m.out || 0) * .0035; for (let i = 0; i < 4; i++) put(MART.lit('blade', m.cx, Y), m.cx, Y + 12, m.spin + i * Math.PI / 2, 0, 0, 4); e.fillStyle = '#6a4a30'; e.fillRect(m.cx - 2, Y + 10, 5, 5); e.fillStyle = '#ffcf8a'; e.fillRect(m.cx - 1, Y + 11, 2, 2); }
      else if (D.burn && m.out > .2) { for (let i = 0; i < 4; i++) { const h = 2 + Math.abs(Math.sin(tm * 9 + i * 2)) * 4; for (const c of [e, g]) { c.fillStyle = i & 1 ? '#ff7a2a' : '#ffcf5a'; c.fillRect(X + 4 + i * 3, Y + 20 - h, 2, h); } } if (chance(.04)) FX.puff(X + 18, Y - 2, '#5a5560', 1, 8, { vy: -16, a: .4 }); }
      else if (D.cap) { const n = Math.ceil((t.e || 0) / D.cap * 5 - .02); for (let i = 0; i < 5; i++) if (i < n) { const c = n < 2 ? '#ff6a4a' : '#5affb0'; e.fillStyle = c; e.fillRect(X + 6, Y + 19 - i * 3 - (i > 3 ? -1 : 0), 12, 2); g.fillStyle = c; g.globalAlpha = .7; g.fillRect(X + 6, Y + 19 - i * 3 - (i > 3 ? -1 : 0), 12, 2); g.globalAlpha = 1; } }
      else if (t.m === 'gen_star') { const r = 7 + Math.sin(tm * 3) * .8; for (const c of [e, g]) { c.fillStyle = '#8f5aff'; c.beginPath(); c.arc(m.cx, Y + 17, r + 2, 0, TAU); c.fill(); c.fillStyle = '#d9b8ff'; c.beginPath(); c.arc(m.cx, Y + 17, r - 1, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(m.cx, Y + 17, r - 4, 0, TAU); c.fill(); } for (let i = 0; i < 3; i++) { const a = tm * (1.6 + i * .3) + i * 2; e.fillStyle = '#fff3dc'; e.fillRect(m.cx + Math.cos(a) * 11, Y + 17 + Math.sin(a) * 5, 2, 2); } }
      else if (D.deep) { const b = MART.lit(t.m === 'miner' ? 'bit' : 'bit2', m.cx, m.cy); m.kick = Math.max(0, (m.kick || 0) - .03); const y = Y + 14 + (work ? Math.sin(tm * 18) * 1.4 + (Math.floor(tm * 2.2) & 1) * 3 : 0); e.save(); e.beginPath(); e.rect(X, Y + 16, 36, 20); e.clip(); e.drawImage(b, 0, 12, 11, 28, m.cx - 5, y, 11, 21); e.restore(); if (work && chance(.12)) FX.chips(m.cx + rnd(-4, 4), Y + 35, '#9a8f86', 1, 60); if (work) { e.fillStyle = g.fillStyle = tm % 1 < .5 ? '#ffe45a' : '#ff9a3c'; e.fillRect(X + 7, Y + 8, 3, 2); g.fillRect(X + 7, Y + 8, 3, 2); } if (m.kick > .05 && ITEM[m.last1]) { e.globalAlpha = Math.min(1, m.kick * 2); const q = (1 - m.kick) * 14; e.drawImage(iconOf(ITEM[m.last1]), m.cx - 5, Y - 6 - q, 11, 11); e.globalAlpha = 1; } }
      else if (D.rate) { if (work) for (let i = 0; i < 5; i++) { const h = 2 + Math.abs(Math.sin(tm * 8 + i * 1.7)) * 6; for (const c of [e, g]) { c.fillStyle = i % 2 ? '#ff5a2a' : '#ffb03c'; c.fillRect(X + 13 + i * 2, Y + 19 - h, 2, h); } } m.kick = Math.max(0, (m.kick || 0) - .02); if (m.kick > .05 && ITEM[m.last1]) { e.globalAlpha = Math.min(1, m.kick * 2); e.drawImage(iconOf(ITEM[m.last1]), m.cx - 5, Y - 8 - (1 - m.kick) * 12, 11, 11); e.globalAlpha = 1; } }
      else if (D.tur) { put(MART.lit(t.m, m.cx, Y), m.cx - Math.cos(m.a) * (m.rec || 0) * 3, Y + 6 - Math.sin(m.a) * (m.rec || 0) * 3, m.a, Math.cos(m.a) < 0, 8, 7); const k = (t.e || 0) / 30, c = k < .1 ? '#ff5a4a' : D.c; e.fillStyle = '#120a1a'; e.fillRect(X + 9, Y + 19, 6, 2); e.fillStyle = g.fillStyle = c; e.fillRect(X + 9, Y + 19, Math.ceil(k * 6), 2); g.fillRect(X + 9, Y + 19, Math.ceil(k * 6), 2); }
      else if (D.lamp && work) { g.fillStyle = '#e8fbff'; g.globalAlpha = m.sat; g.fillRect(X + 3, Y + 3, 6, 4); g.globalAlpha = 1; }
      if (D.use && m.g && m.g.make + m.g.E < .5 && tm % 1 < .6) { const x = Math.round(m.cx), y = Y - 14; for (const c of [e, g]) { c.fillStyle = '#ff5a4a'; c.fillRect(x, y, 3, 2); c.fillRect(x - 1, y + 2, 3, 2); c.fillRect(x - 2, y + 4, 5, 1); c.fillRect(x, y + 5, 2, 2); c.fillRect(x - 1, y + 7, 2, 2); } }
    } e.restore();
  },
  lights(L) { if (this.w !== Game.world) return; for (const m of this.L) { if (!FX.onView(m.cx, m.cy, 200)) continue; const D = m.D; if (D.lamp && m.sat > .05) { L.add(m.cx, m.y * T + 5, [.9, 1, 1.1], 2.6 * m.sat); } else if (D.burn && m.out > .2) L.add(m.x * T + 9, m.y * T + 16, [1, .5, .2], .9); else if (m.t.m === 'gen_star') L.add(m.cx, m.cy, [.7, .5, 1.1], 1.5); else if (D.rate && !D.deep && m.want && m.sat > .05) L.add(m.cx, m.cy, [1, .45, .2], .9); else if (D.tur && m.t.e > 1) L.add(m.cx, m.y * T, hex2rgb(D.c).map(v => v / 255), .3); } },
};
{
  const pl = World.prototype.place, br = World.prototype.breakAt, st = Game.step, db = Game.drawBack, li = Game.lights, df = Game.drawFront;
  World.prototype.place = function (x, y, b, m) { pl.call(this, x, y, b, m); if (b.mach && !this.menu) Pow.reg(this, x, y, b); };
  World.prototype.breakAt = function (x, y, l) { const [ox, oy, b] = this.origin(x, y), o = br.call(this, x, y, l); if (b.mach) { this.te.delete(ox + ',' + oy); Pow.dirty = 1; } return o; };
  Game.step = function () { st.call(this); if (this.mode === 'play' && this.me) Pow.tick(); };
  Game.drawBack = function (s, g, e, a) { Pow.draw(e, g); return db.call(this, s, g, e, a); };
  Game.drawFront = function (s, g, e, a) { const r = df.call(this, s, g, e, a); if (this.mode === 'play' && this.me) Pow.tag(); return r; };
  Game.lights = function (L) { li.call(this, L); if (this.mode === 'play') Pow.lights(L); };
}
