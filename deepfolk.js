'use strict';
/* Three peoples who live under the ground, the halls they carved, and the shafts that lead down to them. */

Object.assign(CIVS, {
  delvers: { n: 'Delvers', biome: 'under', c1: '#5f8dff', c2: '#ffd24a', post: 'pillar_greystone', floor: 'polish_greystone', roof: 'polish_ferrox', bg: 'brick_greystone', win: 'glass_gold', set: 'greystone', shape: 'hall', path: 'tile_greystone', ban: 'cobalt', hat: 'lamp', like: 'They dug down to see what was there. Then they kept going.', want: ['bread', 'embercoal', 'rope'], give: ['bar_ferrox', 'pot_miner_1', 'emberstone', 'banner_cobalt'], sig: 'relic_headlamp', a: ['Lode', 'Stone', 'Lamp', 'Delver'], z: ['gate', 'vault', 'deep', 'hall'] },
  shardlings: { n: 'Shardlings', biome: 'crystal', c1: '#9dff7a', c2: '#ff8ad8', post: 'pillar_moonstone', floor: 'polish_prismrock', roof: 'polish_verdite', bg: 'brick_prismrock', win: 'glass_rose', set: 'prismwood', shape: 'geode', path: 'mosaic_prismrock', ban: 'lime', hat: 'shard', like: 'They grew here, one very slow winter at a time.', want: ['globgel', 'moonsquash', 'glass'], give: ['rosequartz', 'frostlume', 'pot_fortune_1', 'banner_lime'], sig: 'relic_geode', a: ['Gleam', 'Shard', 'Hum', 'Clear'], z: ['nest', 'hollow', 'choir', 'root'] },
  slagborn: { n: 'Slagborn', biome: 'magma', c1: '#ff4048', c2: '#ffd24a', post: 'pillar_cinderrock', floor: 'polish_basalt', roof: 'cracked_basalt', bg: 'brick_cinderrock', win: 'glass_ember', set: 'charwood', shape: 'slag', path: 'polish_basalt', ban: 'crimson', hat: 'flame', like: 'They swim in it. They would like you to know the trick is confidence.', want: ['cocoa', 'bar_cuprel', 'emberstone'], give: ['plate_ferrox', 'pot_rage_1', 'emberscale', 'banner_crimson'], sig: 'relic_slag', a: ['Slag', 'Molten', 'Furnace', 'Red'], z: ['mouth', 'pit', 'sump', 'works'] },
});
const HALLK = ['delvers', 'shardlings', 'slagborn'];
CIV_KEYS.push(...HALLK); BIOME.under.civ = 'delvers'; BIOME.crystal.civ = 'shardlings'; BIOME.magma.civ = 'slagborn';
for (const [k, n, i, c, s, d] of [['relic_headlamp', 'Delver headlamp', 'core', '#5f8dff', { mine: 30, light: 1 }, '+30% dig speed, and you glow.'], ['relic_geode', 'Shardling geode', 'orb', '#9dff7a', { luck: 15, crit: 8 }, '+15% luck, +8% critical chance.'], ['relic_slag', 'Slagborn heart', 'coilheart', '#ff4048', { lava: 1, thorns: 8 }, 'Magma cannot burn you. Whoever hits you gets burned.']]) addItem(k, n, 'acc', { stats: s, desc: d + ' Given only to an ally.', stack: 1, rar: 4, icon: [i, c, '#c9a24a'] });
Object.assign(KINP, { delvers: { mine: 10 }, shardlings: { luck: 5 }, slagborn: { thorns: 3 } });
Object.assign(FOLKN, { delvers: 'Pick Ledge Gravel Lodie Hew Rubble Cobble Adit Winch', shardlings: 'Chime Twinkle Lattice Sliver Prism Facet Ping Crystal Trill', slagborn: 'Magda Flint Scoria Crucible Smelt Pumice Vulca Ember Glow' });
Object.assign(SAYS, {
  delvers: ['Mind your head. Mind everybody\'s head.', 'My grandfather dug this room. My father dug the door.', 'Up there you have weather. Down here we have walls. Walls are honest.', 'We heard a noise below us last week. We have stopped digging in that direction.'],
  shardlings: ['Hold still. You are making the walls hum.', 'I was a very small crystal once. It took ages.', 'Please do not lick anything. People always ask.', 'When we all think the same thought, the ceiling rings.'],
  slagborn: ['Cold in here. Somebody poke the lake.', 'Bridges are for guests. We take the lake.', 'You are holding it wrong. If it is not dripping, it is not ready.', 'The fire up top is a candle. This is the fire.'],
});

/* what they wear on their heads */
HATF.lamp = (e, r, C, t) => {
  e.fillStyle = C.b; e.beginPath(); e.arc(0, -r * .12, r * 1.1, Math.PI, TAU); e.closePath(); e.fill(); e.fillStyle = C.c2far; e.fillRect(-r * 1.3, -r * .34, r * 2.75, r * .3); e.beginPath(); e.arc(r * .74, -r * .74, r * .4, 0, TAU); e.fill(); e.fillStyle = C.c2core; e.beginPath(); e.arc(r * .82, -r * .74, r * .24, 0, TAU); e.fill();
  const a = e.globalAlpha; e.globalAlpha = a * (.2 + Math.sin(t * 5) * .03); poly(e, [r * 1.05, -r * .92, r * 4.6, -r * 1.9, r * 4.6, r * .5, r * 1.05, -r * .56], C.b); e.globalAlpha = a;
};
HATF.shard = (e, r, C, t) => { const g = Math.sin(t * 2) * r * .06; poly(e, [-r * .8, -r * .62, -r * 1.35, -r * 1.7 - g, -r * .3, -r * .96], C.c2far); poly(e, [r * .8, -r * .62, r * 1.3, -r * 1.55 + g, r * .3, -r * .96], C.c2far); poly(e, [-r * .5, -r * .84, 0, -r * 2.5 - g, r * .5, -r * .84], C.b); poly(e, [-r * .04, -r * .9, r * .02, -r * 2.2 - g, r * .36, -r * .88], C.c2core); };
if (!HATF.flame) HATF.flame = (e, r, C, t) => { for (let i = -2; i <= 2; i++) { const h = r * (1.5 - Math.abs(i) * .36 + Math.sin(t * 9 + i * 2) * .22), x = i * r * .4; poly(e, [x - r * .36, -r * .78, x + Math.sin(t * 7 + i) * r * .16, -r * .7 - h, x + r * .36, -r * .78], i & 1 ? C.c2far : C.b); } poly(e, [-r * .3, -r * .84, Math.sin(t * 8) * r * .1, -r * 1.6, r * .3, -r * .84], C.c2core); };

/* roofs: a stepped hall, a cut stone, and a furnace with its chimney */
roofs.hall = (bp, x, top, base, w, n, C, r, cx) => {
  bp.rect(x - 1, top - 1, w + 2, 1, C.floor); bp.rect(x, top - 2, w, 1, C.roof); bp.rect(x + 2, top - 3, w - 4, 1, C.roof); bp.rect(x + 3, top - 4, w - 6, 1, 'carved_greystone'); for (let i = x + 3; i < x + w - 3; i += 2) bp.set(i, top - 5, 'polish_greystone');
  for (const a of [x - 1, x + w]) { bp.set(a, top - 2, C.post); bp.set(a, top - 3, 'lamp_gold'); } bp.rect(cx - 1, top - 3, 3, 1, 'neon_cobalt');
};
roofs.geode = (bp, x, top, base, w, n, C, r, cx) => {
  const h = 3 + (w >> 2), G = r.pick(['leafjade', 'rosequartz', 'frostlume']); for (let i = -1; i <= w; i++) { const u = Math.abs(i - (w - 1) / 2) / (w / 2 + 1), t = Math.min(h, Math.max(1, Math.round((1 - u) * h * 1.3))); for (let j = 1; j <= t; j++) bp.set(x + i, top - j, j === t ? 'gemblock_' + G : j === 1 ? C.floor : C.roof); }
  for (const q of [-2, 0, 2]) bp.furn(cx + q, top - h - 1, 'crystal_' + G);
};
roofs.slag = (bp, x, top, base, w, n, C, r, cx) => {
  for (let j = 1; j <= 4; j++) { const a = x - 2 + j, q = w + 4 - j * 2; bp.rect(a, top - j, q, 1, j === 1 ? C.floor : C.roof); if (j === 2) for (let i = 2; i < q - 2; i += 3) bp.set(a + i, top - j, 'neon_ember'); }
  const px = r.chance(.5) ? x + 2 : x + w - 4; bp.rect(px, top - 9, 2, 5, C.post); bp.rect(px - 1, top - 10, 4, 1, C.floor); bp.set(px, top - 11, 'lamp_scarlet'); bp.set(px + 1, top - 11, 'lamp_scarlet');
};

/* ---------- the halls themselves ---------- */
const HALLW = 96, HALLUP = 36, HALLDN = 9;
/* rock around, room inside. o: top(x) the ceiling, wall(x,y,t), shell(x,y,t), low(bp) what is under the floor */
const carve = (bp, W, gy, C, side, o) => {
  const tp = []; for (let x = 0; x < W; x++) tp.push(clamp(Math.round(o.top(clamp(x, 3, W - 4))), 3, gy - 13));
  for (let x = 0; x < W; x++) { const edge = x < 3 || x > W - 4, t = tp[x]; for (let y = t - 3; y < gy + 3; y++) { if (y < t || edge && y < gy) bp.set(x, y, o.shell(x, y, t)); else if (y < gy) { bp.set(x, y, 0); bp.wall(x, y, o.wall(x, y, t)); } else bp.set(x, y, y === gy ? o.floor(x) : o.shell(x, y, t)); } }
  /* the ceiling may drop between two columns: close the gap */
  for (let x = 1; x < W; x++) for (let y = Math.min(tp[x], tp[x - 1]); y < Math.max(tp[x], tp[x - 1]); y++) { const q = tp[x] > tp[x - 1] ? x : x - 1; for (let k = 0; k < 2; k++) if (bp.get(q + (q === x ? k : -k), y) === 0 && y < tp[clamp(q + (q === x ? k : -k), 0, W - 1)]) bp.set(q, y, o.shell(q, y, tp[q])); }
  if (side) for (let k = 0; k < 3; k++) { const x = side > 0 ? W - 1 - k : k; for (let y = gy - 5; y < gy; y++) { bp.set(x, y, 0); bp.wall(x, y, C.bg); } bp.set(x, gy - 6, C.floor); }
  if (o.low) o.low(tp);
};
const HALLB = {
  delvers(bp, W, gy, C, r, side) {
    const bay = x => ((x - W / 2 + 808) % 16 - 8) / 8, S = seedOf(r);
    carve(bp, W, gy, C, side, {
      top: x => (Math.abs(x - W / 2) < 24 ? 4 : 11) + (1 - Math.sqrt(Math.max(0, 1 - bay(x) * bay(x)))) * 6, floor: x => x % 8 === 0 ? 'polish_solite' : C.path,
      shell: (x, y, t) => y === t - 1 ? 'polish_greystone' : 'brick_greystone', wall: (x, y, t) => { const u = Math.abs(bay(x)), d = gy - y; return u > .8 ? 'pillar_greystone' : d === 17 || d === 18 ? 'carved_greystone' : u < .3 && y > t + 3 && d > 18 && d < 27 ? 'glass_cobalt' : h01(x, y, S) > .9 ? 'cracked_greystone' : 'brick_greystone'; },
      low: tp => { for (let x = 16; x < W - 8; x += 16) { const t = tp[x], n = Math.abs(x - W / 2) < 24 ? 5 : 2; for (let y = t; y < t + n; y++) bp.set(x, y, 'pillar_ferrox'); bp.rect(x - 2, t + n, 5, 1, 'polish_ferrox'); bp.set(x - 2, t + n + 1, 'lamp_gold'); bp.set(x + 2, t + n + 1, 'lamp_gold'); bp.set(x, t + n + 1, 'lamp_cobalt'); } },
    });
  },
  shardlings(bp, W, gy, C, r, side) {
    const S = seedOf(r), G = ['leafjade', 'rosequartz', 'frostlume'], big = []; for (let x = 8; x < W - 8; x += r.int(7, 12)) big.push([x, r.int(10, 21), r.int(3, 5), r.int(-3, 3) / 10, r.pick(['glass_leaf', 'glass_rose', 'glass_sky', 'glass_violet'])]);
    carve(bp, W, gy, C, side, {
      top: x => { const f = Math.abs(x - (W - 1) / 2) / (W / 2 - 2); return 4 + 19 * Math.pow(f, 2.3) + Math.abs((x + S) % 10 - 5) * .7; }, floor: x => x % 9 === 4 ? 'gemblock_leafjade' : C.path, shell: (x, y, t) => y === t - 1 ? 'gemblock_' + G[Math.floor((noise1(x / 6, S) + 1) * 1.49)] : h01(x, y, S) > .82 ? 'gemblock_duskpearl' : 'polish_prismrock',
      wall: (x, y, t) => { const d = gy - y; for (const [bx, h, w, k, c] of big) { const m = bx + d * k, q = w * Math.min(1, (h - d) / (h * .4)); if (d < h && Math.abs(x - m) <= q) return x - m > q * .3 ? 'polish_moonstone' : c; } return (x + y * 2 + S) % 13 < 2 ? 'polish_prismrock' : 'prismrock'; },
      low: tp => { for (let x = 7; x < W - 8; x += r.int(5, 9)) { const t = tp[x], n = Math.min(r.int(4, 11), gy - 19 - t), g = r.pick(G); for (let j = 0; j < n; j++) { const w = Math.round((1 - j / n) * 1.6); for (let i = -w; i <= w; i++) if (bp.get(x + i, t + j) === 0) bp.set(x + i, t + j, 'gemblock_' + g); } } },
    });
  },
  slagborn(bp, W, gy, C, r, side) {
    const S = seedOf(r), glassy = x => x > 8 && x < W - 9 && (x + 3) % 9 > 4;
    carve(bp, W, gy, C, side, {
      top: x => 5 + 12 * Math.pow(Math.abs(x - (W - 1) / 2) / (W / 2 - 2), 3) + (noise1(x / 5, S) + 1) * 1.6, floor: x => glassy(x) ? 'glass_ember' : C.path, shell: (x, y) => h01(x, y, S) > .7 ? 'cracked_basalt' : h01(x, y, S + 1) > .93 ? 'gemblock_emberstone' : 'basalt',
      wall: (x, y, t) => { const u = Math.abs((x + 6) % 12 - 6), d = gy - y; return u < 1 ? 'pillar_cinderrock' : d > 17 && d < 19 ? 'polish_basalt' : u > 2 && u < 6 && d > 19 && y > t + 2 && d < 27 ? 'glass_scarlet' : h01(x, y, S) > .86 ? 'cracked_cinderrock' : 'brick_cinderrock'; },
      low: tp => {
        for (let x = 0; x < W; x++) for (let y = gy + 1; y < gy + 7; y++) bp.set(x, y, 'polish_basalt'); bp.water(7, gy + 1, W - 15, 4, 1);
        /* a glass gutter full of fire over the square */
        const a = 28, b = W - 29, y = gy - 22; for (let x = a; x <= b; x++) { bp.set(x, y, x % 8 < 2 ? 'polish_basalt' : 'glass_ember'); } bp.water(a + 1, y - 2, b - a - 1, 2, 1); for (const q of [a, b]) for (let j = tp[q]; j < y; j++) bp.set(q, j, 'pillar_cinderrock');
      },
    });
  },
};
const seedOf = r => r.int(1, 9999);

World.deepOld = [];
Object.assign(World.prototype, {
  /* somebody already dug or built there, in a world from before the halls */
  deepBusy(x0, y0, x1, y1) { return World.deepOld.some(([a, b]) => a * 32 <= x1 && a * 32 + 31 >= x0 && b * 32 <= y1 && b * 32 + 31 >= y0); },
  hallOf(i) {
    if (this.menu || !mod(i + (this.s % 2), 2)) return null; return this.cached('hv' + i, () => {
      const r = Rng(ihash(i, 191, this.s)), civ = HALLK[mod((i - mod(i, 2)) / 2 * (this.s & 2 ? 1 : 2), 3)], cx = Math.round(lerp(this.bound(i), this.bound(i + 1), r.f(.38, .62))); let low = 0; for (let q = -48; q <= 48; q += 6) low = Math.max(low, this.surf(cx + q));
      const y = Math.min(DEEP - 14, civ === 'slagborn' ? Math.max(low + 96, r.int(210, 240)) : low + (civ === 'shardlings' ? r.int(100, 124) : r.int(60, 76))), v = { i, k: 'h' + i, civ, cx, x0: cx - 48, x1: cx + 48, y, seed: ihash(i, 192, this.s), under: 1, hall: 1 }; if (this.deepBusy(v.x0 - 2, y - HALLUP, v.x1 + 2, y + HALLDN)) return null; v.name = this.townName(civ, v.seed); v.bx = cx - 1; v.by = y - 5; return v;
    });
  },
  hallAt(k) { return this.hallOf(+k.slice(1)); },
  /* where the shaft comes up: the nearest bit of calm ground beside the hall */
  hallWay(i) {
    return this.cached('hw' + i, () => {
      const v = this.hallOf(i); if (!v) return null; const a = this.bound(i) + 22, b = this.bound(i + 1) - 22, bk = this.biomeOf(i), mid = (this.bound(i) + this.bound(i + 1)) / 2, L = this.landmarks(i), ok = x => { if (x < a || x > b || bk === 'char' && Math.abs(x - mid) < 40) return false; const h = this.surf(x); if (h > SEA - 2) return false; for (let q = -6; q <= 6; q++) { const c = this.col(x + q); if (c.vil || Math.abs(q) < 4 && Math.abs(c.h - h) > 2) return false; } return !L.some(f => x + 7 > f.x && x - 7 < f.x + f.w) && !this.deepBusy(x - 3, h - 9, x + 3, v.y + 2) && !this.deepBusy(Math.min(x, v.cx), v.y - 7, Math.max(x, v.cx), v.y + 2); };
      for (let d = 53; d < 190; d++) for (const s of (v.seed & 1 ? [1, -1] : [-1, 1])) if (ok(v.cx + d * s)) return { x: v.cx + d * s, y: this.surf(v.cx + d * s), s }; return null;
    });
  },
  hallParts(i) {
    return this.cached('hp' + i, () => {
      const v = this.hallOf(i); if (!v) return []; const C = CIVS[v.civ], q = this.hallWay(i), out = [this.townBlue(v, { w: HALLW - 16, pad: 8, up: HALLUP, dn: HALLDN, tall: 2, base: (bp, W, gy, C2, r) => HALLB[v.civ](bp, W, gy, C, r, q ? q.s : 0), after: (bp, W, gy, C2, r) => this.hallTrim(bp, W, gy, v, r) })]; if (!q) return out;
      const H = v.y + 3 - (q.y - 8), sh = new Blue(q.x - 3, q.y - 8, 7, H), fl = H - 3, st = C.set; sh.way = 1; sh.clear(0, 1, 7, 7);
      for (let y = 9; y < fl; y++) { for (const x of [1, 5]) sh.set(x, y, C.post); for (const x of [2, 3, 4]) { sh.set(x, y, 0); } sh.set(3, y, 'ladder'); if ((y - 9) % 9 === 8 && y < fl - 6) { sh.set(2, y, 'platform_' + st); sh.set(4, y, 'platform_' + st); } sh.wrect(1, y, 5, 1, C.bg); }
      for (let y = 9; y < fl - 3; y += 9) sh.furn((y / 9 | 0) % 2 ? 2 : 4, y, 'lantern_' + st); for (let k = 0; k < 7; k++) { sh.set(k, 8, k > 1 && k < 5 ? 'platform_' + st : C.path); for (let y = 9; y < 12; y++) if (k < 2 || k > 4) sh.set(k, y, C.path); sh.set(k, fl, C.path); sh.set(k, fl + 1, C.path); }
      for (const x of [0, 6]) for (let y = 2; y < 8; y++) sh.set(x, y, C.post); sh.rect(0, 1, 7, 1, C.roof); sh.rect(2, 0, 3, 1, C.roof); sh.furn(3, 2, 'lantern_' + st); sh.furn(1, 2, 'banner_' + C.ban); sh.furn(5, 2, 'banner_' + C.ban); out.push(sh);
      const x0 = q.s > 0 ? v.x0 + HALLW : q.x - 2, x1 = q.s > 0 ? q.x + 2 : v.x0 - 1, n = x1 - x0 + 1, tn = new Blue(x0, v.y - 6, n, 8); tn.way = 1;
      for (let k = 0; k < n; k++) { const X = x0 + k; if (Math.abs(X - q.x) < 2) continue; const far = X === q.x + 2 * q.s; tn.set(k, 0, C.floor); for (let y = 1; y < 6; y++) { tn.set(k, y, far ? C.post : 0); tn.wall(k, y, (X - q.x) % 8 === 0 ? C.post : C.bg); } tn.set(k, 6, C.path); tn.set(k, 7, C.floor); if (!far && Math.abs(X - q.x) % 8 === 4) tn.furn(k, 1, 'lantern_' + st); }
      out.push(tn); return out;
    });
  },
  /* the small things that make it a place */
  hallTrim(bp, W, gy, v, r) {
    const free = x => bp.get(x, gy - 1) === 0 && bp.get(x, gy - 2) === 0, put = k => { for (let t = 0; t < 12; t++) { const x = r.int(8, W - 10); if (free(x) && free(x + 1) && Math.abs(x - W / 2) > 5) return bp.stand(x, gy, k); } };
    if (v.civ === 'shardlings') for (let k = 0; k < 9; k++) put('crystal_' + r.pick(['leafjade', 'rosequartz', 'frostlume', 'duskpearl'])); else if (v.civ === 'delvers') { put('st_forge'); put('chest_greystone'); put('st_kiln'); } else { put('st_forge'); put('st_forge'); for (let k = 0; k < 4; k++) put('crystal_emberstone'); }
  },
  hallBlue(i) { return this.hallParts(i)[0]; },
  hallIn(x, y, m = 0) { if (this.menu || y < 20) return null; const v = this.hallOf(this.cellAt(Math.floor(x))); return v && x > v.x0 - m && x < v.x1 + m && y > v.y - HALLUP - m && y < v.y + 4 + m ? v : null; },
});
{ const f = World.prototype.features; World.prototype.features = function (x0, y0, x1, y1) {
    const out = f.call(this, x0, y0, x1, y1); if (this.menu || y1 < SPY) return out; const H = [], i0 = this.cellAt(x0 - 130), i1 = this.cellAt(x1 + 130); for (let i = i0; i <= i1; i++) if (this.hallOf(i)) H.push(...this.hallParts(i)); if (!H.length) return out;
    /* no buried room half inside a hall */
    const L = out.filter(q => q.village || q.shrine || !H.some(h => q.x < h.x + h.w && q.x + q.w > h.x && q.y < h.y + h.h && q.y + q.h > h.y)); for (const h of H) if (h.x <= x1 && h.x + h.w > x0 && h.y <= y1 && h.y + h.h > y0) L.push(h); return L;
  }; }
{ const f = World.prototype.nearestVillage; World.prototype.nearestVillage = function (px, py, max = 2400) { let b = f.call(this, px, py, max); if (this.menu || py < SPY * T) return b; const i0 = this.cellAt(Math.floor(px / T)); for (let i = i0 - 1; i <= i0 + 1; i++) { const v = this.hallOf(i); if (!v) continue; const d = hyp(v.cx * T - px, (v.y * T - py) * .6); if (d < max && (!b || d < b.d)) b = { d, v }; } return b; }; }
{ const f = World.prototype.zone; World.prototype.zone = function (px, py) { const v = this.hallIn(px / T, py / T, 2); return v ? CIVS[v.civ].biome : f.call(this, px, py); }; }
/* the map: halls you have seen, and the shafts that lead to them */
{ const f = Space.marks; Space.marks = function (mark, mx, my) { f.call(this, mark, mx, my); const w = Game.world; if (my < SPY) return; for (let i = w.cellAt(mx) - 5; i <= w.cellAt(mx) + 5; i++) { const saw = (x, y) => w.explored.has((x >> 5) + ',' + (y >> 5)), v = w.hallOf(i), g = (w.sporeShrine(i) || {}).village; if (g && saw(g.cx, g.y - 2)) mark(g.cx, g.y - 10, CIVS[g.civ].c1, g.name); if (!v) continue; const q = w.hallWay(i); if (saw(v.cx, v.y - 2)) mark(v.cx, v.y - 10, CIVS[v.civ].c1, v.name); if (q && saw(q.x, q.y - 2)) mark(q.x, q.y - 9, CIVS[v.civ].c1, CIVS[v.civ].n + ' shaft'); } }; }
/* a world from before the halls remembers once where people had already been digging */
{ const f = Game.enter; Game.enter = function (rec, join) { if (!rec.halls) { const e = []; for (const [k] of rec.data && rec.data.ed || []) if (k < 8589934592) { const cy = k % 4096 - 2048; if (cy > -4) e.push([Math.floor(k / 4096) - 1048576, cy]); } rec.halls = { e }; } World.deepOld = rec.halls.e || []; return f.call(this, rec, join); }; }
