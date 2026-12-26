'use strict';
/* Space. It lies above the sky of the very same world, so a ship climbs straight into it without a loading screen.
   It has no end: every rock, station and planet is a pure function of the seed and the place. */
const SPY = -460, SPT = -560, SW = 132, SH = 96; // the edge of space, the first things in it, the size of one sector (all in tiles)
const SPACEZ = ['orbit', 'belt', 'nebula', 'abyss'];
Object.assign(BIOME, {
  orbit: { n: 'Low Orbit', temp: 0, lvl: 4, map: '#5f7bd0', crit: [], civ: 'orbiters', space: 1 },
  belt: { n: 'The Belt', temp: 0, lvl: 6, map: '#8a7f9c', crit: [], civ: 'lunari', space: 1 },
  nebula: { n: 'The Bright Clouds', temp: 0, lvl: 8, map: '#d86ad8', crit: [], civ: 'orbiters', space: 1 },
  abyss: { n: 'The Long Dark', temp: 0, lvl: 11, map: '#3a2f66', crit: [], civ: 'voidfolk', space: 1 },
});
for (const k of SPACEZ) BIOME[k].k = k;
const SKYC = { orbit: [[.13, .24, .62], [.36, .2, .62], .42], belt: [[.42, .22, .2], [.18, .2, .56], .5], nebula: [[.95, .2, .66], [.12, .5, .95], 1], abyss: [[.26, .06, .5], [.02, .3, .36], .6] };

/* ---------- three peoples who live up here ---------- */
Object.assign(CIVS, {
  orbiters: { n: 'Orbiters', biome: 'orbit', c1: '#7fe6ff', c2: '#ff8a3c', post: 'dtile_bone', floor: 'polish_ferrox', roof: 'dtile_bone', bg: 'panel_ash', win: 'glass_cyan', set: 'ferrox', shape: 'pod', path: 'polish_ferrox', ban: 'cyan', hat: 'bubble', like: 'They live in tin cans in the sky and will fight anyone who says so.', want: ['circuit', 'glass', 'bar_ferrox'], give: ['circuit', 'gear_ferrox', 'pot_energy_1', 'banner_cyan'], sig: 'relic_dish', a: ['Halo', 'Vega', 'Relay', 'Apogee', 'Beacon', 'Tether', 'Comet', 'Pulsar', 'Echo', 'Harbor', 'Zenith', 'Aurora', 'Signal', 'Kestrel', 'Meridian', 'Tin Can'], z: [' Station', ' Dock', ' Ring', ' Outpost', ' Port', ' Platform', ' Array'] },
  lunari: { n: 'Lunari', biome: 'belt', c1: '#d8ceff', c2: '#8f7bff', post: 'pillar_moonstone', floor: 'polish_moonstone', roof: 'roof_indigo', bg: 'brick_moonstone', win: 'glass_lemon', set: 'marblite', shape: 'dome', path: 'tile_moonstone', ban: 'indigo', hat: 'crescent', like: 'Farmers on a very small world. Everyone here has met everyone.', want: ['sunwheat', 'embercoal', 'stardust'], give: ['moonstone', 'stardust', 'moonsquash', 'banner_indigo'], sig: 'relic_moon', a: ['Luna', 'Mare', 'Selen', 'Crater', 'Silver'], z: ['ville', ' Rest', 'stead', ' Basin'] },
  voidfolk: { n: 'Voidfolk', biome: 'abyss', c1: '#ff5ad0', c2: '#5affc8', post: 'pillar_nightglass', floor: 'polish_nightglass', roof: 'brick_hollowstone', bg: 'brick_nightglass', win: 'glass_magenta', set: 'hollowroot', shape: 'obelisk', path: 'tile_nightglass', ban: 'magenta', hat: 'ring', like: 'They walked into the dark to see how far it went. They are still walking.', want: ['stardust', 'voidthread', 'crystal_duskpearl'], give: ['voidthread', 'stardust', 'dust_duskpearl', 'banner_magenta'], sig: 'relic_void', a: ['Null', 'Umbra', 'Nadir', 'Quiet', 'Last', 'Still', 'Hush', 'Far'], z: [' Light', ' Hold', ' Shore', ' Fall', ' Lantern', ' Rest'] },
});
for (const k of ['orbiters', 'lunari', 'voidfolk']) CIV_KEYS.push(k);
for (const [k, n, i, c, s, d] of [['relic_dish', 'Orbiter dish', 'gear', '#7fe6ff', { cool: 20, energy: 30 }, '+20% gun recharge, +30 max energy.'], ['relic_moon', 'Lunari crescent', 'orb', '#d8ceff', { nofall: 1, jump: 10 }, 'No fall damage. You jump a little higher.'], ['relic_void', 'Voidfolk ring', 'core', '#ff5ad0', { crit: 14, dmg: 8 }, '+14% critical chance, +8% damage.']]) addItem(k, n, 'acc', { stats: s, desc: d + ' Given only to an ally.', stack: 1, rar: 4, icon: [i, c, '#c9a24a'] });
Object.assign(KINP, { orbiters: { ereg: 8 }, lunari: { speed: 4 }, voidfolk: { crit: 4 } });
Object.assign(FOLKN, { orbiters: 'Vela Orion Juno Cass Rigel Nova Atlas Lyra Altair', lunari: 'Selene Pebble Crater Dusty Moona Silver Hopper Tycho Halley', voidfolk: 'Nix Umbra Echo Null Vesper Noct Lull Shade Rune' });
Object.assign(SAYS, {
  orbiters: ['Wipe your feet. We only have one floor.', 'That thumping noise is the station thinking. When it stops thinking, we worry.', 'You flew that here? On purpose?', 'We can see your whole world from the kitchen. It looks better from up here.'],
  lunari: ['We jump over the fields. It saves time and it saves the wheat.', 'Our world is so small that my neighbor lives on both sides of me.', 'Do not throw anything upward. It comes back on Thursday.', 'When the sun broke, a piece went past our window. It waved.'],
  voidfolk: ['There is no dark side. It is all dark, and we have counted all of it.', 'Speak up. Sound gets lonely out here.', 'We keep one lamp lit. We take turns being the lamp.', 'You are the brightest thing that has come by in years.'],
});

/* roofs for them: a round capsule with a dish, and a black spire with a light in it */
roofs.pod = (bp, x, top, base, w, n, C, r, cx) => {
  bp.rect(x, top - 1, w, 1, C.roof); bp.rect(x + 1, top - 2, w - 2, 1, 'dtile_ember'); bp.rect(x + 2, top - 3, w - 4, 1, C.roof); for (let i = 2; i < w - 2; i += 4) bp.set(x + i, top - 3, 'lamp_cyan'); const a = r.chance(.5) ? x + 3 : x + w - 4; for (let y = top - 8; y < top - 3; y++) bp.set(a, y, 'pillar_ferrox'); bp.set(a, top - 9, 'neon_crimson'); if (r.chance(.6)) { bp.rect(a - 2, top - 7, 5, 1, 'polish_ferrox'); bp.set(a - 3, top - 8, 'polish_ferrox'); bp.set(a + 3, top - 8, 'polish_ferrox'); }
};
roofs.obelisk = (bp, x, top, base, w, n, C, r, cx) => { let a = x - 1, b = x + w, y = top - 1; while (b - a > 1) { bp.rect(a, y, b - a + 1, 1, C.roof); if (b - a > 5 && y % 3 === 0) { bp.set(a, y - 1, 'neon_magenta'); bp.set(b, y - 1, 'neon_magenta'); } y--; if (y % 2 === 0 || b - a > w - 2) { a++; b--; } } for (let k = 0; k < 4; k++) bp.set(cx, y - k + 1, k === 3 ? 'lamp_magenta' : 'pillar_nightglass'); };

/* ---------- what planets are made of ---------- */
const WORLDS = {
  verdant: { n: 'Living world', soil: 'loam', grass: 'grass_dawn', stone: 'greystone', sub: 'limestone', deep: 'basalt', wood: ['dawnoak', 'emberbirch'], td: .13, tuft: 'dawn', fl: ['suncup', 'skybell', 'redwick'], bush: 'sunberry', ore: ['cuprel', 'ferrox', 'verdite'], sky: '#4aa8ff', lq: 0, map: '#83c24c', civ: 'lunari' },
  rose: { n: 'Petal world', soil: 'loam', grass: 'grass_petal', stone: 'marblite', sub: 'limestone', deep: 'moonstone', wood: ['petalwood'], td: .15, tuft: 'petal', fl: ['blushpetal', 'violetrope'], bush: 'petalpeach', ore: ['solite', 'verdite', 'ferrox'], sky: '#ff8fc8', lq: 0, map: '#f3a3bf', civ: 'lunari' },
  ice: { n: 'Frozen world', soil: 'powder', grass: null, stone: 'frostrock', sub: 'glacier', deep: 'glacier', wood: ['frostpine'], td: .12, tuft: 'frost', fl: ['bonebloom'], bush: 'frostmelon', ore: ['cryon', 'cryon', 'prismite'], sky: '#a0e4ff', lq: 0, map: '#e6f1fb', temp: -.7, civ: 'lunari' },
  spore: { n: 'Mushroom world', soil: 'sporesoil', grass: 'grass_glimmer', stone: 'moonstone', sub: 'greystone', deep: 'prismrock', wood: ['glowcap'], td: .13, tuft: 'glimmer', fl: ['tealstar'], bush: 'duskcherry', ore: ['verdite', 'coralite', 'cuprel'], sky: '#3ff0c4', lq: 2, map: '#41dccf', civ: 'lunari' },
  dune: { n: 'Desert world', soil: 'redsand', grass: null, stone: 'redrock', sub: 'sandstone', deep: 'sunstone', wood: ['sunpalm'], td: .02, tuft: 'sand', fl: [], bush: 'dunefig', cactus: .07, ore: ['solite', 'solite', 'ferrox'], sky: '#ffb060', lq: 0, map: '#eac97e', temp: .4, civ: 'lunari' },
  rust: { n: 'Dead machine world', soil: 'silt', grass: 'grass_rust', stone: 'rustrock', sub: 'basalt', deep: 'basalt', wood: ['rustbark'], td: .07, tuft: 'rust', fl: ['limespike'], bush: 'voltberry', ore: ['voltite', 'ferrox', 'ferrox'], sky: '#e0a050', lq: 1, map: '#c39246', civ: 'orbiters' },
  glass: { n: 'Crystal world', soil: 'prismsoil', grass: 'grass_prism', stone: 'prismrock', sub: 'moonstone', deep: 'prismrock', wood: ['prismwood'], td: .1, tuft: 'prism', fl: ['tealstar'], bush: 'prismapple', cry: .07, ore: ['prismite', 'prismite', 'astralite'], sky: '#c08bff', lq: 0, map: '#86e0d4', civ: 'lunari' },
  ember: { n: 'Burning world', soil: 'ashsoil', grass: 'grass_char', stone: 'cinderrock', sub: 'basalt', deep: 'nightglass', wood: ['charwood'], td: .08, tuft: 'char', fl: ['inkroot'], bush: 'emberpear', ore: ['cindrite', 'embercoal', 'solite'], sky: '#ff6a3a', lq: 1, map: '#a8503c', temp: .7 },
  dark: { n: 'Dark world', soil: 'hollowstone', grass: 'grass_hollow', stone: 'hollowstone', sub: 'nightglass', deep: 'nightglass', wood: ['hollowroot'], td: .07, tuft: 'hollow', fl: [], bush: null, ore: ['umbrite', 'astralite', 'cindrite'], sky: '#7a4aff', lq: 2, map: '#4b3b66', civ: 'voidfolk' },
};
for (const k in WORLDS) { const w = WORLDS[k]; w.k = k; w.soilI = B_(w.soil); w.grassI = B_(w.grass || w.soil); w.stoneI = B_(w.stone); w.subI = B_(w.sub); w.deepI = B_(w.deep); w.wS = W_(w.soil) || W_('loam'); w.wR = W_(w.stone); w.oreI = w.ore.map(o => B_('ore_' + o)); w.tuftI = BLOCK['tuft_' + w.tuft] ? B_('tuft_' + w.tuft) : 0; }
const ROCKS = {
  stone: { a: 'basalt', b: 'greystone', ore: ['cuprel', 'ferrox', 'embercoal', 'astralite'] }, ice: { a: 'frostrock', b: 'glacier', ore: ['cryon'], tail: '#a8f0ff' }, metal: { a: 'rustrock', b: 'basalt', ore: ['ferrox', 'voltite', 'solite'] },
  glass: { a: 'moonstone', b: 'prismrock', ore: ['prismite', 'astralite'], cry: .22 }, dark: { a: 'hollowstone', b: 'nightglass', ore: ['umbrite', 'astralite'] },
};
for (const k in ROCKS) { const w = ROCKS[k]; w.aI = B_(w.a); w.bI = B_(w.b); w.wR = W_(w.a); w.oreI = w.ore.map(o => B_('ore_' + o)); }
const planetName = s => { const r = Rng(s); return r.pick(['Kel', 'Or', 'Vex', 'Thal', 'Ny', 'Zor', 'Ama', 'Quo', 'Lir', 'Sae', 'Ix', 'Bel', 'Tor', 'Mee']) + r.pick(['dra', 'ion', 'ara', 'eth', 'umi', 'os', 'ella', 'axis', 'une', 'bo', 'mir']) + (r.chance(.35) ? ' ' + r.int(2, 9) : ''); };
const isSpace = z => !!(BIOME[z] && BIOME[z].space);

/* a village on any flat base: used for stations, for towns on planets and for halls under the ground */
World.prototype.townBlue = function (v, o) {
  const C = CIVS[v.civ], r = Rng(v.seed + 1), P = o.pad || 0, W0 = o.w, W = W0 + P * 2, gy = o.up, bp = new Blue(v.cx - (W >> 1), v.y - gy, W, gy + o.dn); bp.village = v; o.base(bp, W, gy, C, r);
  const mid = W >> 1, L = P, RR = W - P; bp.stand(mid - 1, gy, 'civbeacon'); v.bx = bp.x + mid - 1; v.by = v.y - 5; bp.npcs.push([mid + 4, gy, 'elder'], [mid - 8, gy, 'child']); for (const s of [-4, 6]) bp.stand(mid + s, gy, 'lamp_' + C.set);
  const lots = []; let x = L + 4; while (x < mid - 14) { const w = r.int(9, 13); lots.push([x, w]); x += w + r.int(3, 6); } x = mid + 9; while (x < RR - 12) { const w = Math.min(RR - 4 - x, r.int(9, 13)); if (w > 8) lots.push([x, w]); x += w + r.int(3, 6); }
  const rooms = r.shuffle([['smith', 'bed'], ['shop', 'bed'], ['kitchen', 'bed', 'study'], ['study', 'brew'], ['hall', 'bed'], ['craft', 'bed'], ['bed', 'kitchen']]), roles = ['smith', 'trader', 'farmer', 'scholar', 'farmer', 'smith', 'child'];
  lots.forEach(([lx, w], k) => { house(bp, lx, gy, w, r.int(1, o.tall || 2), C, r, { rooms: rooms[k % 7] }); bp.npcs.push([lx + (w >> 1), gy, rooms[k % 7][0] === 'smith' ? 'smith' : rooms[k % 7][0] === 'shop' ? 'trader' : roles[(k + 2) % 7]]); });
  if (!bp.npcs.some(n => n[2] === 'trader')) bp.npcs.push([mid - 6, gy, 'trader']);
  for (let q = 1; q < lots.length; q++) { const gx = lots[q - 1][0] + lots[q - 1][1], gap = lots[q][0] - gx; if (gap < 3 || Math.abs(gx - mid) < 9) continue; bp.stand(gx + 1, gy, ['planter_', 'bench_', 'lamp_'][r.int(0, 2)] + C.set); }
  for (const ex of [L + 1, RR - 3]) { const s = ex === L + 1; for (let y = gy - 6; y < gy; y++) bp.set(ex + (s ? 0 : 1), y, C.post); bp.rect(ex, gy - 7, 2, 1, C.floor); bp.furn(ex + (s ? 1 : 0), gy - 6, 'lantern_' + C.set); bp.npcs.push([s ? L + 4 : RR - 5, gy, 'guard']); }
  bp.npcs.push([mid + 8, gy, 'guard']); if (o.after) o.after(bp, W, gy, C, r); return bp;
};

/* the metal under a station: a long deck, a keel full of lights and wings that drink the sun */
const deckOf = (bp, W, gy, C, r) => {
  bp.clear(0, 0, W, gy); const P = 26; for (let x = P - 3; x < W - P + 3; x++) { const u = Math.abs(x - (W - 1) / 2) / ((W - P * 2) / 2 + 3), d = 1 + Math.round(Math.pow(Math.max(0, 1 - u), .62) * 9); bp.set(x, gy, 'polish_ferrox'); for (let y = 1; y <= d; y++) bp.set(x, gy + y, y === 1 ? (x % 6 === 2 ? 'neon_cyan' : 'cracked_ferrox') : y === d ? 'polish_ferrox' : y % 3 === 0 && x % 8 < 5 ? (x % 8 === 0 ? 'lamp_amber' : 'dtile_ember') : 'dtile_bone'); }
  const m = W >> 1; for (let y = 10; y < 15; y++) bp.rect(m - 5 + (y > 12 ? 1 : 0), gy + y, 11 - (y > 12 ? 2 : 0), 1, y === 14 ? 'neon_cyan' : y === 10 ? 'polish_ferrox' : 'cracked_ferrox');
  for (const s of [0, 1]) { const X = q => s ? W - 1 - q : q; for (let q = 0; q < P - 2; q++) { bp.set(X(q), gy + 1, 'cracked_ferrox'); } for (const q0 of [1, 13]) for (const up of [1, -1]) for (let i = 0; i < 10; i++) for (let j = 1; j < 10; j++) { const e = i === 0 || i === 9 || j === 9 || j === 1; bp.set(X(q0 + i), gy + 1 + j * up, e ? 'polish_ferrox' : (i % 3 === 0 || j % 3 === 0) ? 'dtile_cobalt' : 'dtile_azure'); } bp.set(X(0), gy + 1, 'neon_crimson'); }
};

/* ---------- the map of space ---------- */
Object.assign(World.prototype, {
  spaceZone(x, y) { const A = SPY - y; if (A < 620) return 'orbit'; const n = noise2(x / 520, y / 400, this.s + 801); if (A < 1700) return n > .2 ? 'nebula' : 'belt'; const k = clamp((A - 1700) / 6000, 0, .3); return n > .2 + k * .3 ? 'nebula' : n < -.16 + k ? 'abyss' : 'belt'; },
  /* one world in most stretches of 660 by 480 tiles */
  planet(A, B) {
    if (B < 0) return null; return this.cached('pl' + A + ',' + B, () => {
      const r = Rng(ihash(A, B, this.s + 821)), home = A === 0 && B === 0; if (!home && r() > .74) return null; const R = home ? 82 : r.int(58, 112), x0 = A * 660, y0 = SPT - (B + 1) * 480, m = R + 20, x = home ? 330 : r.int(x0 + m, x0 + 660 - m), y = home ? SPT - 250 : r.int(y0 + R + 54, y0 + 480 - m), z = this.spaceZone(x, y);
      const kind = home ? r.pick(['verdant', 'rose', 'ice', 'spore']) : r.pick({ orbit: ['verdant', 'dune', 'ice', 'rust', 'spore'], belt: ['verdant', 'dune', 'ice', 'rust', 'rose', 'ember', 'spore'], nebula: ['rose', 'glass', 'glass', 'spore', 'verdant', 'ember'], abyss: ['dark', 'dark', 'ice', 'ember', 'glass'] }[z]), k = WORLDS[kind], seed = ihash(A, B, this.s + 822), P = { A, B, x, y, r: R, k, z, seed, o: seed % 911, name: planetName(seed), fw: 0, id: A + '_' + B };
      if (k.civ && (home || r.chance(.5)) && R > 64) { P.fw = 78; P.fy = y - R + 2; const v = P.vil = { i: A, j: B, k: 'p' + P.id, civ: z === 'abyss' ? 'voidfolk' : k.civ, cx: x, x0: x - 38, x1: x + 38, y: P.fy, seed: ihash(A, B, this.s + 823), sp: 1 }; v.bx = x - 1; v.by = v.y - 5; v.name = P.name + ', ' + this.townName(v.civ, v.seed); }
      const N = P.tops = new Int32Array(R * 2 + 1); for (let i = 0; i <= R * 2; i++) { const dx = i - R, u = clamp(dx / R, -.985, .985), v = -Math.sqrt(1 - u * u), e = R + this.hill(P, u, v); let t = y - Math.sqrt(Math.max(0, e * e - dx * dx)); if (P.fw) t = lerp(P.fy, t, smooth((Math.abs(dx) - P.fw / 2) / 15)); N[i] = Math.round(t); }
      return P;
    });
  },
  hill(P, u, v) { return noise2(u * P.r / 21 + P.o, v * P.r / 21, 7011) * 6 + noise2(u * P.r / 7, v * P.r / 7 + P.o, 7012) * 1.6; },
  planetTile(P, x, y) {
    const dx = x - P.x, dy = y - P.y, R = P.r, q = dx * dx + dy * dy; if (q > (R + 8) * (R + 8)) return -1; const d = Math.sqrt(q), ax = Math.abs(dx), K = P.k; let dep, top = 0;
    if (dy < 0 && ax < R * .74) { dep = y - P.tops[dx + R]; if (dep < 0) return -1; top = 1; dep = Math.min(dep, d > 1 ? 1e9 : 1e9); } else if (d > R - 9) { const e = R + this.hill(P, dx / d, dy / d); if (d > e) return -1; dep = e - d; if (dy < 0) top = 1; } else dep = R - d + 2;
    const S = P.seed % 9973, sd = 4 + noise2(x / 9, y / 9, S) * 3; let st, w; if (dep < sd) { st = top && dep < 1 ? K.grassI : K.soilI; w = dep < 1 ? 0 : K.wS; } else { const p = noise2(x / 15, y / 11, S + 1), dp = d < R * .36; st = dp ? K.deepI : p > .4 ? K.subI : p < -.52 ? K.deepI : K.stoneI; w = K.wR; if (dep > 5 && noise2(x / 3.6, y / 3.6, S + 2) > (dp ? .4 : .5)) { const L = K.oreI; st = L[Math.floor(clamp(noise2(x / 34, y / 34, S + 3) * .9 + .5, 0, .999) * L.length)]; } }
    if (dep > (P.fw && ax < P.fw / 2 + 6 && dy < 0 ? 13 : 5) && d > 12) { const wx = x + noise2(x / 22, y / 22, S + 4) * 6, n = Math.abs(noise2(wx / 30, y / 19, S + 5)); if (n < .07 + (1 - d / R) * .035 || (d < R * .8 && noise2(x / 40, y / 24, S + 6) > .43)) st = 0; }
    return st + 4096 * w;
  },
  rockTile(R, x, y) {
    const dx = x - R.x, dy = (y - R.y) * R.q, d = Math.sqrt(dx * dx + dy * dy) || .01, e = R.r * (1 + noise2(dx / d * 1.7 + R.o, dy / d * 1.7, 7021) * .42) + noise2(x / 4, y / 4, 7022) * 1.3; if (d > e) return -1; const K = R.k, dep = e - d; let st = noise2(x / 9, y / 7, R.o + 1) > .16 ? K.bI : K.aI; if (dep > 1.4 && noise2(x / 3.1, y / 3.1, R.o + 2) > .42) st = K.oreI[Math.floor(clamp(noise2(x / 21, y / 21, R.o + 3) + .5, 0, .999) * K.oreI.length)];
    if (R.r > 10 && dep > 2.6 && Math.abs(noise2(x / 11, y / 8, R.o + 4)) < .1) st = 0; return st + 4096 * (dep > 1.4 ? K.wR : 0);
  },
  sector(a, b) {
    return this.cached('se' + a + ',' + b, () => {
      const o = { rocks: [], blues: [], vil: null, a, b }; if (b < 0) return o; const x0 = a * SW, y0 = SPT - (b + 1) * SH, r = Rng(ihash(a, b, this.s + 811)), P = this.planet(Math.floor(a / 5), Math.floor(b / 5));
      if (P) { const dx = Math.max(x0 - P.x, 0, P.x - x0 - SW), dy = Math.max(y0 - P.y, 0, P.y - y0 - SH), m = P.r + 16; if (dx * dx + dy * dy < m * m || (P.vil && P.vil.y - 50 < y0 + SH && P.vil.y > y0 && P.vil.x0 - 8 < x0 + SW && P.vil.x1 + 8 > x0)) return o; }
      const z = this.spaceZone(x0 + SW / 2, y0 + SH / 2), W = { orbit: [.16, .16, .2, .34], belt: [.09, .1, .05, .7], nebula: [.1, .08, .02, .66], abyss: [.1, .12, 0, .56] }[z], first = a === -2 && b === 0; let q = r();
      if (first || (q -= W[0]) < 0) { const v = o.vil = { i: a, j: b, k: 'o' + a + '_' + b, civ: z === 'abyss' ? 'voidfolk' : 'orbiters', cx: x0 + 66, x0: x0 + 27, x1: x0 + 105, y: y0 + 58, seed: ihash(a, b, this.s + 812), sp: 1 }; v.bx = v.cx - 1; v.by = v.y - 5; v.name = this.townName(v.civ, v.seed); return o; }
      if ((q -= W[1]) < 0) { o.blues.push(this.wreckBlue(x0 + r.int(10, 60), y0 + r.int(14, 54), r)); if (r.chance(.6)) o.rocks.push(this.rockOf(r, x0 + r.int(100, 114), y0 + r.int(20, 74), r.f(4, 8), z)); return o; }
      if ((q -= W[2]) < 0) { o.blues.push(this.satBlue(x0 + r.int(20, 90), y0 + r.int(16, 70), r)); return o; }
      if ((q -= W[3]) < 0) { const n = z === 'belt' ? r.int(4, 8) : r.int(2, 5); for (let t = 0; t < 26 && o.rocks.length < n; t++) { const R = o.rocks.length ? r.f(3.4, 12) : r.f(9, z === 'orbit' ? 16 : 24), m = R * 1.5 + 2, x = Math.round(r.f(x0 + m, x0 + SW - m)), y = Math.round(r.f(y0 + m, y0 + SH - m)); if (o.rocks.some(k => hyp(k.x - x, k.y - y) < (k.r + R) * 1.45 + 3)) continue; const k = this.rockOf(r, x, y, R, z); o.rocks.push(k); if (R > 14 && r.chance(.6)) o.blues.push(this.denBlue(x, y, k.k, r)); } }
      return o;
    });
  },
  rockOf(r, x, y, R, z) { const kind = r.pick({ orbit: ['stone', 'stone', 'ice', 'metal'], belt: ['stone', 'metal', 'metal', 'ice', 'stone'], nebula: ['glass', 'glass', 'ice', 'stone'], abyss: ['dark', 'dark', 'ice', 'glass'] }[z]); return { x, y, r: R, q: r.f(.8, 1.3), k: ROCKS[kind], o: r.int(1, 900) }; },
  denBlue(x, y, K, r) { const bp = new Blue(x - 6, y - 3, 13, 7); bp.rect(0, 0, 13, 7, 'brick_' + K.a); bp.clear(1, 1, 11, 5); bp.wrect(1, 1, 11, 5, 'cracked_' + K.a); bp.stand(5, 6, 'chest_' + r.pick(['cuprel', 'solite', 'prismite'])); bp.furn(2, 2, 'wick_plain'); bp.furn(10, 2, 'wick_plain'); return bp; },
  /* a ship that did not make it */
  wreckBlue(x, y, r) {
    const W = 50, H = 22, bp = new Blue(x, y, W, H), hole = (i, j) => noise2(i / 6, j / 5, r.o) > .3; r.o = r.int(1, 9999); for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const u = (i - 24) / 25, v = (j - 11) / (8.4 * (i > 38 ? 1 - (i - 38) / 17 : 1)), e = u * u + v * v; if (e > 1) continue; const wall = e > .74 || j === 11 || (i % 13 === 6 && j !== 9 && j !== 10 && j !== 8), gone = hole(i, j); bp.wall(i, j, gone && e > .4 ? 0 : 'cracked_ferrox'); bp.set(i, j, wall && !gone ? (e > .74 ? (j < 9 ? 'dtile_ash' : 'cracked_ferrox') : 'polish_ferrox') : 0); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (i + j < 9 && !hole(i + 9, j)) bp.set(i, 7 + j + (i >> 1), 'polish_cuprel'); for (const q of [r.int(9, 16), r.int(26, 34)]) if (!bp.stand(q, 11, 'chest_ferrox')) { bp.rect(q, 11, 2, 1, 'polish_ferrox'); bp.stand(q, 11, 'chest_ferrox'); } bp.set(21, 5, 'neon_crimson'); bp.set(30, 17, 'neon_amber'); bp.wreck = 1; return bp;
  },
  satBlue(x, y, r) { const bp = new Blue(x, y, 27, 13); for (let i = 0; i < 27; i++) for (let j = 3; j < 9; j++) if (i < 9 || i > 17) bp.set(i, j, j === 3 || j === 8 || i % 4 === 0 || i === 26 ? 'polish_ferrox' : 'dtile_azure'); bp.rect(9, 5, 9, 2, 'cracked_ferrox'); bp.rect(10, 2, 7, 8, 'dtile_bone'); bp.clear(11, 3, 5, 5); bp.wrect(11, 3, 5, 5, 'polish_ferrox'); bp.stand(12, 8, 'chest_ferrox'); bp.rect(10, 5, 1, 3, 0); bp.furn(10, 5, 'door_ferrox'); bp.rect(9, 5, 1, 2, 0); bp.rect(13, 0, 1, 2, 'pillar_ferrox'); bp.set(13, 10, 'neon_cyan'); bp.set(13, 11, 'neon_cyan'); return bp; },
  spaceTown(v) { return this.cached('st' + v.k, () => v.k[0] === 'o' ? this.townBlue(v, { w: 78, pad: 27, up: 42, dn: 17, tall: 2, base: deckOf }) : this.townBlue(v, { w: 76, up: 46, dn: 7, tall: 2, base: (bp, W, gy, C, r) => { bp.clear(0, 4, W, gy - 4); for (let x = 0; x < W; x++) bp.set(x, gy, C.path); }, after: (bp, W, gy) => { for (let x = 6; x < W - 6; x++) if (bp.get(x, gy - 1) === 0 && bp.get(x + 1, gy - 1) === 0 && x % 11 === 3) bp.set(x, gy - 1, 'planter_marblite'); } })); },
  /* everything that touches a box of tiles */
  spaceThings(x0, y0, x1, y1) {
    const o = { P: [], rocks: [], blues: [] }, a0 = Math.floor(x0 / SW), a1 = Math.floor(x1 / SW), b0 = Math.floor((SPT - 1 - y1) / SH), b1 = Math.floor((SPT - 1 - y0) / SH), hit = f => f.x <= x1 && f.x + f.w > x0 && f.y <= y1 && f.y + f.h > y0;
    for (let A = Math.floor(a0 / 5); A <= Math.floor(a1 / 5); A++) for (let B = Math.max(0, Math.floor(b0 / 5)); B <= Math.floor(b1 / 5); B++) { const P = this.planet(A, B); if (!P) continue; const R = P.r + 9; if (P.x + R >= x0 && P.x - R <= x1 && P.y + R >= y0 && P.y - R <= y1) o.P.push(P); if (P.vil && P.vil.y - 48 <= y1 && P.vil.y + 8 >= y0 && P.vil.x0 - 4 <= x1 && P.vil.x1 + 4 >= x0) { const f = this.spaceTown(P.vil); if (hit(f)) o.blues.push(f); } const c = this.coreBlue(P); if (hit(c)) o.blues.push(c); }
    for (let a = a0; a <= a1; a++) for (let b = Math.max(0, b0); b <= b1; b++) { const S = this.sector(a, b); if (!S) continue; for (const R of S.rocks) { const m = R.r * 1.45 + 3; if (R.x + m >= x0 && R.x - m <= x1 && R.y + m / R.q >= y0 && R.y - m / R.q <= y1) o.rocks.push(R); } for (const f of S.blues) if (hit(f)) o.blues.push(f); if (S.vil) { const f = this.spaceTown(S.vil); if (hit(f)) o.blues.push(f); } } return o;
  },
  /* the heart of a planet: a small bright room worth digging for */
  coreBlue(P) { return this.cached('co' + P.id, () => { const bp = new Blue(P.x - 9, P.y - 8, 19, 17), r = Rng(P.seed + 5); for (let i = 0; i < 19; i++) for (let j = 0; j < 17; j++) { const d = hyp(i - 9, j - 8); if (d > 8.4) continue; bp.set(i, j, d > 7 ? 'brick_nightglass' : 0); bp.wall(i, j, 'polish_nightglass'); } bp.rect(3, 12, 13, 1, 'polish_solite'); for (let j = 13; j < 15; j++) bp.rect(5, j, 9, 1, 'brick_nightglass'); bp.stand(8, 12, 'chest_prismite'); bp.stand(4, 12, 'crystal_' + r.pick(GEMS)[0]); bp.stand(14, 12, 'crystal_' + r.pick(GEMS)[0]); bp.stand(11, 12, 'lifecoil'); bp.set(9, 1, 'lamp_gold'); return bp; }); },
  genSpace(cx, cy) {
    const ch = new Chunk(cx, cy), X0 = cx * 32, Y0 = cy * 32, X1 = X0 + 31, Y1 = Y0 + 31, { fg, bg, lq, meta } = ch, Q = this.spaceThings(X0, Y0, X1, Y1), put = (R, x0, x1, y0, y1, fn, host) => { for (let y = Math.max(Y0, y0); y <= Math.min(Y1, y1); y++) for (let x = Math.max(X0, x0); x <= Math.min(X1, x1); x++) { const v = fn.call(this, R, x, y); if (v < 0) continue; const k = (y - Y0) * 32 + x - X0, f = v % 4096; fg[k] = f; bg[k] = (v - f) / 4096; if (f && BLOCKS[f].ore) meta[k] = host & 255; } };
    for (const P of Q.P) { const m = P.r + 8; put(P, P.x - m, P.x + m, P.y - m, P.y + m, this.planetTile, P.k.stoneI); } for (const R of Q.rocks) { const m = Math.ceil(R.r * 1.45 + 3), n = Math.ceil(m / R.q); put(R, R.x - m, R.x + m, R.y - n, R.y + n, this.rockTile, R.k.aI); }
    /* pools in the caves of a planet */
    for (const P of Q.P) for (let i = 0; i < 32; i++) { let n = 0; for (let j = 30; j >= 0; j--) { const k = j * 32 + i, x = X0 + i, y = Y0 + j; if (fg[k] || !bg[k] || hyp(x - P.x, y - P.y) > P.r - 5) { n = 0; continue; } if ((fg[k + 32] || lq[k + 32]) && n < 4 && noise2(x / 36, y / 17, P.seed % 9973 + 8) > .2) { lq[k] = P.k.lq << 4 | 8; n++; } } }
    for (const f of Q.blues) this.stamp(ch, f); this.spaceLife(ch, Q); const ed = this.edits.get(ck(cx, cy)); if (ed) { for (const [k, v] of ed) { fg[k] = v[0]; bg[k] = v[1]; meta[k] = v[2]; } if (ed.lq) lq.set(ed.lq); }
    for (let k = 0; k < 1024; k++) if (lq[k] && !isOpenLq(this, X0 + (k & 31), Y0 + (k >> 5), ch, k)) this.active.add(tk(X0 + (k & 31), Y0 + (k >> 5))); return ch;
  },
  stamp(ch, f) { const X0 = ch.cx * 32, Y0 = ch.cy * 32, { fg, bg, lq, meta } = ch; for (let y = Math.max(Y0, f.y); y < Math.min(Y0 + 32, f.y + f.h); y++) for (let x = Math.max(X0, f.x); x < Math.min(X0 + 32, f.x + f.w); x++) { const q = (y - f.y) * f.w + x - f.x, k = (y - Y0) * 32 + x - X0; if (f.f[q] >= 0) { fg[k] = f.f[q]; meta[k] = f.m[q]; lq[k] = 0; } if (f.l[q] >= 0) lq[k] = f.l[q]; if (f.b[q] >= 0) bg[k] = f.b[q]; } },
  /* trees, flowers and crystals on worlds and rocks */
  spaceLife(ch, Q) {
    const X0 = ch.cx * 32, Y0 = ch.cy * 32, { fg, lq, meta, bg } = ch; for (const P of Q.P) {
      const K = P.k, R = P.r, S = P.seed % 9973, free = x => !P.fw || Math.abs(x - P.x) > P.fw / 2 + 3; for (let x = X0 - 3; x < X0 + 35; x++) { const i = x - P.x + R; if (i < R * .2 || i > R * 1.8 || !free(x)) continue; const t = P.tops[i]; if (x >= X0 && x < X0 + 32 && t - 30 < Y0 + 32 && t > Y0 && h01(x, 201, S) < K.td && Math.abs(P.tops[i - 1] - t) < 2 && Math.abs(P.tops[i + 1] - t) < 2 && ![1, 2, 3].some(o => h01(x - o, 201, S) < K.td)) { const wood = K.wood[Math.floor(h01(x, 202, S) * K.wood.length)], L = { pine: [7, 13], palm: [6, 11], dead: [4, 8], crystal: [2, 5], mushroom: [5, 10], rust: [6, 10] }[WOOD[wood].tree] || [6, 11]; this.putTree(ch, { x, y: t - 1, wood, n: L[0] + Math.floor(h01(x, 203, S) * (L[1] - L[0] + 1)) }); } }
      for (let j = 0; j < 31; j++) for (let i = 0; i < 32; i++) { const k = j * 32 + i; if (fg[k] || lq[k]) continue; const dn = fg[k + 32]; if (!dn || !isSolid(dn)) continue; const D = BLOCKS[dn]; if (!D.nat) continue; const x = X0 + i, y = Y0 + j, h = h01(x, y, S + 1), h2 = h01(x, y, S + 2); if (hyp(x - P.x, y - P.y) > R + 9) continue;
        if (!bg[k]) { if (dn !== K.grassI) continue; if (K.cactus && h < K.cactus) { const n = 1 + Math.floor(h2 * 3); for (let t = 0; t < n && j - t >= 0 && !fg[k - 32 * t]; t++) { fg[k - 32 * t] = B_('cactus'); meta[k - 32 * t] = t === n - 1 ? 1 : 0; } } else if (K.cry && h < K.cry) fg[k] = B_('crystal_' + GEMS[Math.floor(h2 * 10)][0]); else if (h < .1 && K.fl.length) fg[k] = B_('flower_' + K.fl[Math.floor(h2 * K.fl.length)]); else if (h < .125 && K.bush) { fg[k] = B_('bush_' + K.bush); meta[k] = 1; } else if (h > .5 && K.tuftI) { fg[k] = K.tuftI; meta[k] = h2 * 3; } else if (h > .46) fg[k] = B_('pebble'); }
        else if (h < .05) fg[k] = B_('crystal_' + GEMS[mod(Math.floor(x / 9) + Math.floor(y / 9), 10)][0]); else if (h < .09) fg[k] = B_('pebble'); else if (h < .13 && K.k === 'spore') { fg[k] = B_('gloomcap'); meta[k] = h2 * 2; } }
    }
    for (const R of Q.rocks) if (R.k.cry || R.r > 9) { const m = R.r * 1.5 + 3; for (let j = 0; j < 31; j++) for (let i = 0; i < 32; i++) { const k = j * 32 + i, x = X0 + i, y = Y0 + j; if (fg[k] || !fg[k + 32] || Math.abs(x - R.x) > m || Math.abs(y - R.y) > m || !isSolid(fg[k + 32]) || !BLOCKS[fg[k + 32]].nat) continue; const h = h01(x, y, 7031); if (h < (R.k.cry || .05)) fg[k] = B_('crystal_' + GEMS[mod(R.o, 10)][0]); else if (h > .93) fg[k] = B_('pebble'); } }
  },
  /* the nearest worlds and towns up here, closest first; px, py and max in pixels */
  worldsNear(px, py, max) { const X = px / T, Y = py / T, A = Math.floor(X / 660), B = Math.floor((SPT - Y) / 480), n = Math.ceil(max / T / 480), o = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const P = this.planet(A + i, B + j); if (P) { const d = hyp(X - P.x, Y - P.y) - P.r; if (d * T < max) o.push([d, P]); } } return o.sort((a, b) => a[0] - b[0]); },
  townsNear(px, py, max) { const X = px / T, Y = py / T, o = [], add = v => { if (v) { const d = hyp(v.cx - X, (v.y - Y) * .8) * T; if (d < max) o.push({ d, v }); } }; for (const [, P] of this.worldsNear(px, py, max + 1600)) add(P.vil); const a = Math.floor(X / SW), b = Math.floor((SPT - 1 - Y) / SH), n = Math.ceil(max / T / SH); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const S = b + j < 0 ? null : this.sector(a + i, b + j); if (S) add(S.vil); } return o.sort((p, q) => p.d - q.d); },
  /* a town by its key: 'o' floats in a sector, 'p' stands on a planet */
  townAt(k) { const [i, j] = k.slice(1).split('_').map(Number); if (k[0] === 'o') { const S = this.sector(i, j); return S && S.vil; } const P = this.planet(i, j); return P && P.vil; },
});
{
  const W = World.prototype, g = W.generate, z = W.zone, l = W.level, n = W.nearestVillage, t = W.touch, none = mkCanvas(1, 1);
  /* empty chunks share one empty picture, so flying fast costs almost nothing */
  W.generate = function (cx, cy) { const c = cy * 32 + 31 < SPY && !this.menu ? this.genSpace(cx, cy) : g.call(this, cx, cy); if (cy < -1) { let any = 0; for (let k = 0; k < 1024 && !any; k++) any = c.fg[k] || c.bg[k]; if (!any) { c.void = 1; c.canvas = none; c.full = false; } } return c; };
  W.touch = function (x, y) { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = this.chunks.get(ck((x + i) >> 5, (y + j) >> 5)); if (c && c.void) { c.void = 0; c.canvas = null; c.full = true; } } return t.call(this, x, y); };
  W.zone = function (px, py) { const y = py / T; return y < SPY && !this.menu ? this.spaceZone(Math.floor(px / T), Math.floor(y)) : z.call(this, px, py); };
  W.level = function (px, py) { const y = py / T; return y < SPY ? BIOME[this.zone(px, py)].lvl + Math.min(6, Math.abs(px / T) / 2600 + (SPY - y) / 1900) + (this.shards || 0) * .55 : l.call(this, px, py); };
  W.nearestVillage = function (px, py, max = 2400) { return py / T < SPY + 60 && !this.menu ? this.townsNear(px, py, max)[0] || null : n.call(this, px, py, max); };
}
Object.assign(HOMES, {
  orbit: { a: [['voidray', 5], ['wreckdrone', 4], ['starjelly', 2]] }, belt: { a: [['rockmite', 6], ['voidray', 3], ['wreckdrone', 2], ['starwhale', .35]] },
  nebula: { a: [['starjelly', 5], ['gulper', 3], ['voidray', 3], ['rockmite', 2], ['starwhale', .5]] }, abyss: { a: [['gulper', 5], ['hollow_fly', 3], ['rockmite', 3], ['wisp_void', 2], ['starwhale', .3]] },
});
TRACKOF.orbit = TRACKOF.belt = TRACKOF.nebula = TRACKOF.abyss = 'sky';
{ const f = Snd.pickTrack; Snd.pickTrack = function () { return !this.disk && this.sc !== 'menu' && !Game.boss && isSpace(Game.zone) ? 'sky' : f.call(this); }; }

/* ---------- weight, air and what you see ---------- */
const Space = {
  g0: .5, near: null, warnT: 0, gone: new Set(),
  gkAt(w, px, py) {
    const y = py / T; if (y > SPY || w.menu) return 1; const at = clamp((y - SPY + 30) / 30, 0, 1), tx = Math.floor(px / T), ty = Math.floor(y); let d = 46; for (let i = 0; i < 46; i++) { const s = BLOCKS[w.fgAt(tx, ty + i)].solid; if (s === 1 || s === 2) { d = i; break; } } return Math.max(at, this.g0 * (d < 25 ? 1 : 1 - smooth((d - 25) / 20)));
  },
  /* how much of normal gravity he feels; falls are only counted where there is air */
  pull(p, w) { if (p.y > SPY * T || w.menu) { p.gk = 1; return 1; } const g = this.gkAt(w, p.x, p.y); p.gk = p.gr ? Math.max(g, .3) : g; p.top = p.y; return Math.max(p.gk, .02); },
  /* jetpacks need air, or no weight at all */
  air(p) { const y = p.y / T; return y < SPY - 8 || Game.creative ? 1 : clamp((y - SPY - 14) / 90, 0, 1); },
  crash(p) { FX.boom(p.x, p.y, '#ffb04a', 70); FX.puff(p.x, p.y - 2, '#c8b8a8', 26, 130, { size: 5 }); FX.ring(p.x, p.y, '#ffd86a', 130, .6, 5, { flat: .3 }); R.shockwave(p.x, p.y, 7); Cam.shake(1); Snd.at('boom', p.x, p.y); },
  tick() {
    const p = Game.me, w = Game.world; if (Game.mode !== 'play' || !p || w.menu) return; const y = p.y / T, t = Game.tick;
    if (t % 15 === 0) this.look(w, p, y); if (this.warnT > 0) this.warnT -= DT;
    if (p.jetOn && !p.ride && y > SPY && this.air(p) < .3 && this.warnT <= 0 && !Game.creative) { this.warnT = 14; Game.say('The air is too thin for a jetpack here. Space needs a ship: build a Launch pad and five ship parts.'); Game.rec.thin = 1; }
    /* falling back in, wrapped in fire */
    if (!p.ride && !p.dead && y > SPY && y < -110 && p.vy > 430) { for (let i = 0; i < 3; i++) FX.add('ember', p.x + rnd(-8, 8), p.y - rnd(0, 26), rnd(-40, 40), -rnd(120, 260), rnd(.3, .6), rnd(1, 2.4), pick(['#ffb04a', '#ff7a2a', '#fff0b0'])); if (t % 6 === 0) Cam.shake(.05); }
  },
  look(w, p, y) {
    this.near = null; if (y > SPY + 40) { this.g0 = .5; return; } const L = w.worldsNear(p.x, p.y, 3400), q = L[0]; this.list = L; let g = .42; if (q && q[0] < 90) { this.near = { P: q[1], d: q[0] }; g = .48 + q[1].r * .0021; } const v = w.townsNear(p.x, p.y, 1300)[0]; if (v && 'oz'.includes(v.v.k[0]) && Math.abs(p.x / T - v.v.cx) < 70 && Math.abs(y - v.v.y) < 60) g = .8; this.g0 = g; this.town = v || null;
    if (q && q[0] < 34 && p.gr) { const id = q[1].id, S = Game.rec.worlds || (Game.rec.worlds = []); if (!S.includes(id)) { S.push(id); Game.best('worlds', S.length); if (S.length === 1) Game.ev('planet'); } }
    const at = q && q[0] < 40 ? 'p' + q[1].id : v && v.d < 700 && 'oz'.includes(v.v.k[0]) ? v.v.k : ''; if (at && at !== this.at) { if (at[0] === 'p') this.card(at, q[1].name, q[1].k.n); else this.card(at, v.v.name, CIVS[v.v.civ].n); } this.at = at;
  },
  card(k, a, b) { if (this.gone.has(k)) return UI.place(a); this.gone.add(k); if ('oz'.includes(k[0]) && Civ.D) Civ.V(k).seen = 1; UI.banner(a, b); Snd.ui('discover'); },
  /* the map above the sky: night, stars and every world as a globe, also the ones he has not been to */
  paint(g, W, H, X, Y, z, mx, my) {
    const y0 = Y(SPY); if (y0 <= 0) return; const w = Game.world, G = g.createLinearGradient(0, y0 - 220 * z, 0, y0 + 150 * z); G.addColorStop(0, '#060818'); G.addColorStop(.6, '#0b1a3a'); G.addColorStop(1, '#0b2a33'); g.fillStyle = G; g.fillRect(0, 0, W, Math.min(H, y0 + 150 * z));
    for (let i = 0; i < 260; i++) { const x = mod(h01(i, 1, 77) * 2400 - mx * z * (.12 + (i % 3) * .06), W + 8), y = mod(h01(i, 2, 77) * 1700 - my * z * (.12 + (i % 3) * .06), H + 8); if (y > y0 - 30) continue; g.globalAlpha = .25 + h01(i, 3, 77) * .6; g.fillStyle = i % 7 ? '#dfe8ff' : '#ffd9a0'; const s = i % 11 ? 2 : 3; g.fillRect(x | 0, y | 0, s, s); } g.globalAlpha = 1;
    const far = Math.min(42000, (Math.max(W, H) / 2 / z + 140) * T), been = Game.rec.worlds || []; for (const [, P] of w.worldsNear(mx * T, Math.min(my, SPT) * T, far)) {
      const x = X(P.x), y = Y(P.y), r = P.r * z; if (x < -r - 90 || x > W + r + 90 || y < -r - 40 || y > H + r + 40) continue; const c = P.k.map, q = g.createRadialGradient(x, y, r * .92, x, y, r * 1.28); q.addColorStop(0, rgba(P.k.sky, .5)); q.addColorStop(1, rgba(P.k.sky, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 1.28, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = mixHex(c, '#0a1026', .25); g.fillRect(x - r, y - r, r * 2, r * 2); const S = Rng(P.seed); for (let i = 0; i < 9; i++) { g.fillStyle = mixHex(c, i & 1 ? '#ffffff' : '#0a1026', S.f(.12, .34)); g.beginPath(); g.ellipse(x + S.f(-1, 1) * r, y + S.f(-1, 1) * r, r * S.f(.16, .42), r * S.f(.07, .18), S.f(-.3, .3), 0, TAU); g.fill(); } g.fillStyle = 'rgba(4,6,20,.5)'; g.beginPath(); g.arc(x, y, r * 1.02, 0, TAU); g.arc(x - r * .34, y - r * .3, r * 1.04, 0, TAU, true); g.fill('evenodd'); g.restore();
      g.font = '15px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#05090f'; const t = P.name, k = been.includes(P.id); g.strokeText(t, x, y - r - 9); g.fillStyle = k ? '#8ff0a4' : '#ffffff'; g.fillText(t, x, y - r - 9);
    }
  },
  /* for the map: stations, the pad and the ship */
  marks(mark, mx, my) {
    const w = Game.world, S = Game.rec.ship, p = Game.me; if (my < SPY + 200 || p.y / T < SPY) { const seen = k => (Game.rec.worlds || []).includes(k), Y = Math.min(my, SPT) * T; for (const { v } of w.townsNear(mx * T, Y, 9000)) if ('oz'.includes(v.k[0]) || seen(v.k.slice(1))) mark(v.cx, v.y - 8, CIVS[v.civ].c1, 'oz'.includes(v.k[0]) ? v.name : ''); }
    if (S && S.pad) mark(S.pad[0] + 4, S.pad[1], '#ffb04a', 'Launch pad'); if (S && S.built) mark(Ship.x / T, Ship.y / T, '#7fe6ff', 'Ship');
  },
};
/* he drifts where nothing pulls: push off, glide, and steer with the same keys */
Player.prototype.drift = function (I, w, spd) {
  const up = I.jump || I.up ? -1 : I.down ? 1 : 0, j = this.jetItem, jet = j && (I.x || up) && this.fuel > 0, m = (jet ? j.pow * (I.sprint ? 1.35 : 1.05) : I.sprint ? 230 : 150) * spd * (I.x && up ? .76 : 1); if (this.hk && this.hk.s) this.reel(I); this.jetOn = !!jet; this.thrust = jet ? 1 : toward(this.thrust || 0, 0, DT * 5);
  if (I.dash && this.cdDash <= 0) { this.vx = I.dash * 520; this.cdDash = .6; this.rig.ghost(this.rig.sk.c1, .3); Snd.at('dash', this.x, this.y); FX.ring(this.x, this.y - 16, this.rig.sk.c1, 22, .3, 2); }
  this.vx = damp(this.vx, I.x * m, I.x ? 3.2 : .7, DT); this.vy = damp(this.vy, up * m, up ? 3.2 : .7, DT) + 900 * this.gk * DT; if (I.x && !this.act && this.aimT <= 0) this.face = I.x; this.crouch = false; this.jumping = false; this.hold = 0; if (Phys.free(this, w, this.x, this.y, this.h0)) this.h = this.h0;
  if (jet) { Snd.jet = 1; this.fuel = Math.max(0, this.fuel - (Game.creative ? 0 : DT / j.fuel * .25)); if (Game.tick % 2 === 0) { const J = this.rig.J, a = Math.atan2(up, I.x), bx = lerp(J.hip[0], J.neck[0], .5), by = lerp(J.hip[1], J.neck[1], .4) + 3; FX.add('spark', bx, by, -Math.cos(a) * 130 + this.vx * .4 + rnd(-24, 24), -Math.sin(a) * 130 + this.vy * .4 + rnd(-24, 24), rnd(.25, .5), chance(.4) ? 2 : 1, chance(.35) ? '#ffffff' : j.flame, 0, 1); } Game.ev('fly', DT); } else if (this.fuel < 1) this.fuel = Math.min(1, this.fuel + DT * .5);
  this.go(jet ? 'fly' : 'swim'); this.gr = false; Phys.move(this, w, DT); this.top = this.y; this.jumps = this.stat.djump; this.dashes = 1; if (this.gr) this.land(60); this.use(I, w); this.contact(w); this.trailFx();
};
{
  const f = Env.update; Env.space = 0; Env.neb = 0; Env.nebA = [0, 0, 0]; Env.nebB = [0, 0, 0]; Env.atm = 0;
  Env.update = function (dt, w, px, py, zone) {
    const k = this.space = w.menu ? 0 : smooth((-py / T - 250) / 230), sp = isSpace(zone) || (w.menu ? 0 : py / T < SPY + 10); f.call(this, dt, w, px, py, sp ? 'sky' : zone); if (k <= 0) { this.neb = 0; return; }
    const q = 1 - k, z = sp ? w.spaceZone(px / T, Math.min(py / T, SPY - 1)) : 'orbit', C = SKYC[z] || SKYC.orbit, e = 1 - Math.exp(-dt * .8), h = noise2(px / T / 900, py / T / 900, w.s + 803) * .9, hue = (c, t) => { const a = c[0] * .3 + c[1] * .5 + c[2] * .2; return c.map((v, i) => lerp(v, a + .42 * Math.cos(TAU * (t + i / 3)), z === 'nebula' || z === 'abyss' ? .55 : .2)); }, A = hue(C[0], h), B = hue(C[1], h + .4); for (let i = 0; i < 3; i++) { this.nebA[i] = lerp(this.nebA[i], Math.max(0, A[i]), e); this.nebB[i] = lerp(this.nebB[i], Math.max(0, B[i]), e); } this.neb = lerp(this.neb, C[2], e);
    for (const n of ['rain', 'snow', 'sand', 'ash', 'glint', 'fog', 'cloud', 'storm', 'aurora', 'hollowNight', 'flash']) this[n] *= q; this.meteor = 0; this.event = k > .5 ? '' : this.event; this.bolt = 0; this.stars = Math.max(this.stars, k); this.night *= q;
    const day = Math.cos(w.time / 24 * TAU), N = Space.near, at = this.atm = lerp(this.atm, N ? smooth((78 - N.d) / 78) * k : 0, 1 - Math.exp(-dt * 1.6)), sc = N ? hex2rgb(N.P.k.sky).map(v => v / 255) : this.skc || [0, 0, 0], mx = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)); this.skc = sc; this.sun.u = lerp(this.sun.u, .5 + .3 * day, k); this.sun.up = lerp(this.sun.up, .9, k); this.sun.k = lerp(this.sun.k, .95, k); this.moon.u = .5 - .34 * day; this.moon.k = lerp(this.moon.k, .5, k); this.wind *= q;
    this.top = mx(mx(this.top, [.0015, .0015, .008], k), sc, at * .3); this.mid = mx(mx(this.mid, [.003, .003, .016], k), sc, at * .48); this.hor = mx(mx(this.hor, [.006, .005, .028], k), sc.map(v => v * .8 + .1), at * .66); this.stars *= 1 - at * .55; this.neb *= 1 - at * .2; const dark = z === 'abyss' ? .74 : 1; this.light = mx(this.light, [.86 * dark, .89 * dark, 1.0 * dark], k * .9); this.light = this.light.map((v, i) => v * lerp(1, .8 + sc[i] * .3, at)); this.glow = mx(this.glow, [1, .93, .8], k);
  };
  const t = Env.temp; Env.temp = function (w, px, py, zone) { if (!isSpace(zone)) return t.call(this, w, px, py, zone); const N = Space.near; return N && N.d < 26 && N.P.k.temp ? N.P.k.temp * (N.d < -16 ? .4 : 1) : 0; };
}
