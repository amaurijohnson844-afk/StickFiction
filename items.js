'use strict';
/* Every block, wall, item and recipe. Items are built from material tables so each one has
   its own name, icon, stats and a way to get it. */

const RAR = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Sunforged'];
const RARC = ['#f3ead6', '#8ff0a4', '#7cc8ff', '#cfa2ff', '#ffb84d', '#ff7f9e', '#fff2a8'];
const CATS = { block: 'Blocks', wall: 'Walls', furn: 'Furniture', tool: 'Tools', melee: 'Weapons', gun: 'Guns', armor: 'Armor', acc: 'Gear', jet: 'Gear', hook: 'Gear', food: 'Food', potion: 'Potions', mat: 'Materials', seed: 'Plants', critter: 'Critters', dye: 'Materials', note: 'Lore', disc: 'Lore', special: 'Special' };

const BLOCKS = [{ id: 0, key: 'air', name: 'Air', solid: 0, light: null, hard: 0 }], BLOCK = { air: BLOCKS[0] };
const WALLS = [{ id: 0, key: 'air', name: 'Air' }], WALL = { air: WALLS[0] };
const ITEMS = [], ITEM = {}, RECIPES = [], GROUPS = {};

function addItem(key, name, kind, o = {}) {
  const it = Object.assign({ key, name, kind, id: ITEMS.length, tier: 0, rar: 0, stack: 999, cat: CATS[kind] }, o);
  ITEMS.push(it); ITEM[key] = it;
  if (it.group) for (const g of [].concat(it.group)) (GROUPS[g] = GROUPS[g] || []).push(key);
  return it;
}
function addBlock(key, name, o = {}) {
  const b = Object.assign({ key, name, id: BLOCKS.length, solid: 1, hard: 30, need: 0, tool: 'pick', pat: 'stone', col: '#888888' }, o);
  BLOCKS.push(b); BLOCK[key] = b;
  if (!b.noItem) { addItem(key, name, b.furn ? 'furn' : b.kind || 'block', { block: b.id, rar: b.rar || 0, desc: b.desc, group: b.group, icon: b.icon }); if (b.drop === undefined) b.drop = key; }
  return b;
}
function addWall(key, name, o = {}) {
  const w = Object.assign({ key, name, id: WALLS.length, pat: 'stone', col: '#888888' }, o);
  WALLS.push(w); WALL[key] = w;
  if (!w.noItem) addItem('w_' + key, name, 'wall', { wall: w.id });
  return w;
}
/* 'bar_cuprel:8 #wood:4' - a leading # means "any item of that group" */
function rec(out, n, st, ins) {
  RECIPES.push({ out, n, st, in: ins.split(' ').map(s => { const i = s.lastIndexOf(':'); return i < 0 ? [s, 1] : [s.slice(0, i), +s.slice(i + 1)]; }) });
}

/* ---------- materials ---------- */
const TIERS = [
  { k: 'twig', n: 'Twig', c: '#a8743f', t2: '#6b4526' },
  { k: 'flint', n: 'Flint', c: '#7f8a9b', t2: '#8a5a34' },
  { k: 'cuprel', n: 'Cuprel', c: '#e07b3c', t2: '#7a4630' },
  { k: 'ferrox', n: 'Ferrox', c: '#b7c3d8', t2: '#59412f' },
  { k: 'cryon', n: 'Cryon', c: '#7fe6ff', t2: '#3d5d8a' },
  { k: 'solite', n: 'Solite', c: '#ffcf4a', t2: '#8a5a24' },
  { k: 'verdite', n: 'Verdite', c: '#4fd18a', t2: '#4b3a22' },
  { k: 'coralite', n: 'Coralite', c: '#ff8a9e', t2: '#2f6f86' },
  { k: 'voltite', n: 'Voltite', c: '#d6ff45', t2: '#3a3f55' },
  { k: 'cindrite', n: 'Cindrite', c: '#ff5e2e', t2: '#3a2328' },
  { k: 'prismite', n: 'Prismite', c: '#e79bff', t2: '#5a4a8a' },
  { k: 'astralite', n: 'Astralite', c: '#8fb0ff', t2: '#2f3568' },
  { k: 'umbrite', n: 'Umbrite', c: '#8b4dff', t2: '#1f1433' },
  { k: 'sunsteel', n: 'Sunsteel', c: '#fff0a6', t2: '#c4602a' },
];
const TIER = {}; TIERS.forEach((t, i) => { t.i = i; TIER[t.k] = t; });
const tierRar = i => i < 2 ? 0 : i < 4 ? 1 : i < 8 ? 2 : i < 10 ? 3 : i < 12 ? 4 : i < 13 ? 5 : 6;
const METALS = TIERS.slice(2);

const WOODS = [
  { k: 'dawnoak', n: 'Dawnoak', c: '#b98149', bark: '#7a5233', leaf: '#62b04a', tree: 'round' },
  { k: 'emberbirch', n: 'Emberbirch', c: '#e3bd8f', bark: '#d9d0c3', leaf: '#ee7f30', tree: 'round' },
  { k: 'frostpine', n: 'Frostpine', c: '#94889f', bark: '#565066', leaf: '#3f8a80', tree: 'pine' },
  { k: 'sunpalm', n: 'Sunpalm', c: '#dcab68', bark: '#aa8052', leaf: '#7cc04c', tree: 'palm' },
  { k: 'tanglewood', n: 'Tanglewood', c: '#87633f', bark: '#54422d', leaf: '#2fa055', tree: 'jungle' },
  { k: 'petalwood', n: 'Petalwood', c: '#e8afa6', bark: '#74464e', leaf: '#ff9fc2', tree: 'cherry' },
  { k: 'charwood', n: 'Charwood', c: '#554b58', bark: '#332c36', leaf: '#ff6a2e', tree: 'dead' },
  { k: 'glowcap', n: 'Glowcap', c: '#cdd6f5', bark: '#b3bde6', leaf: '#46d9cf', tree: 'mushroom' },
  { k: 'prismwood', n: 'Prismwood', c: '#c8b6ff', bark: '#8f7dc9', leaf: '#df9bff', tree: 'crystal' },
  { k: 'rustbark', n: 'Rustbark', c: '#b0683f', bark: '#754634', leaf: '#cf8036', tree: 'rust' },
  { k: 'skywillow', n: 'Skywillow', c: '#e2ebf6', bark: '#aab9cd', leaf: '#9fe3ef', tree: 'willow' },
  { k: 'hollowroot', n: 'Hollowroot', c: '#614a7c', bark: '#3b2c54', leaf: '#b04dff', tree: 'dead' },
];
const WOOD = {}; WOODS.forEach(w => WOOD[w.k] = w);

const STONES = [
  ['greystone', 'Greystone', '#8b9099', 42], ['basalt', 'Basalt', '#50535f', 60], ['marblite', 'Marblite', '#e6e2d9', 55],
  ['limestone', 'Limestone', '#cfc09b', 40], ['sandstone', 'Sandstone', '#dfb271', 38], ['redrock', 'Redrock', '#b96642', 42],
  ['frostrock', 'Frostrock', '#93b4cf', 45], ['glacier', 'Glacier ice', '#a6e2ff', 34], ['cinderrock', 'Cinderrock', '#604043', 56],
  ['nightglass', 'Nightglass', '#362c52', 110], ['hollowstone', 'Hollowstone', '#4b3b66', 80], ['skystone', 'Skystone', '#c3d3ea', 44],
  ['prismrock', 'Prismrock', '#a987d6', 58], ['coralrock', 'Coralrock', '#ec9785', 40], ['rustrock', 'Rustrock', '#94603f', 46],
  ['mossrock', 'Mossrock', '#73905e', 42], ['clay', 'Baked clay', '#c67d5d', 36], ['mudstone', 'Mudstone', '#76614e', 32],
  ['sunstone', 'Sunstone', '#f1c65c', 64], ['moonstone', 'Moonstone', '#a7b2e4', 64],
];
const DYES = [
  ['crimson', 'Crimson', '#e0264b'], ['scarlet', 'Scarlet', '#ff4433'], ['ember', 'Ember', '#ff7a2a'], ['amber', 'Amber', '#ffab2e'],
  ['gold', 'Gold', '#ffd23f'], ['lemon', 'Lemon', '#fff04d'], ['lime', 'Lime', '#b6f53b'], ['moss', 'Moss', '#7fa63a'],
  ['leaf', 'Leaf', '#3fc455'], ['mint', 'Mint', '#6ff2b0'], ['teal', 'Teal', '#1fb8a6'], ['cyan', 'Cyan', '#2fe6ff'],
  ['sky', 'Sky', '#6cbcff'], ['azure', 'Azure', '#2f86ff'], ['cobalt', 'Cobalt', '#3350e0'], ['indigo', 'Indigo', '#5a3df0'],
  ['violet', 'Violet', '#9b4dff'], ['plum', 'Plum', '#9a3f96'], ['magenta', 'Magenta', '#ff3dd0'], ['rose', 'Rose', '#ff6a9c'],
  ['blush', 'Blush', '#ffc2cf'], ['bone', 'Bone', '#f3eee2'], ['ash', 'Ash', '#8d93a0'], ['ink', 'Ink', '#31313f'],
];
const GEMS = [
  ['emberstone', 'Emberstone', '#ff4a3d', 'dmg', 'damage'], ['tideglass', 'Tideglass', '#3f8cff', 'ereg', 'energy recovery'],
  ['leafjade', 'Leafjade', '#38d977', 'regen', 'health recovery'], ['dawnopal', 'Dawnopal', '#ff9a3d', 'speed', 'move speed'],
  ['duskpearl', 'Duskpearl', '#a860ff', 'crit', 'critical chance'], ['frostlume', 'Frostlume', '#b8f4ff', 'def', 'defence'],
  ['honeyagate', 'Honeyagate', '#ffd23f', 'mine', 'mining speed'], ['rosequartz', 'Rosequartz', '#ff8fc0', 'hp', 'max health'],
  ['nightonyx', 'Nightonyx', '#5b5f78', 'aspd', 'attack speed'], ['starsapphire', 'Starsapphire', '#6b7bff', 'cool', 'gun recharge'],
];
const INFUSIONS = [
  ['blazing', 'Blazing', '#ff6a2a', 'Sets targets on fire.', 'burn'], ['frozen', 'Frozen', '#8fe9ff', 'Chills targets and slows them.', 'chill'],
  ['storm', 'Storm', '#ffe95a', 'Lightning jumps to a second target.', 'shock'], ['venom', 'Venom', '#7dff5a', 'Poisons targets over time.', 'poison'],
  ['radiant', 'Radiant', '#fff3b0', 'Every hit gives back a little health.', 'radiant'], ['void', 'Void', '#b04dff', 'Ignores half of all armour.', 'void'],
];

/* ---------- natural ground ---------- */
const soil = (k, n, c, o) => addBlock(k, n, Object.assign({ pat: 'soil', col: c, nat: 1, tool: 'shovel', hard: 14 }, o));
soil('loam', 'Loam', '#7d5538'); soil('silt', 'Silt', '#8d7c68'); soil('mire', 'Mire', '#524536', { pat: 'mud' });
soil('ashsoil', 'Ash', '#5c545f', { pat: 'sand' }); soil('sunsand', 'Sunsand', '#eac97e', { pat: 'sand' }); soil('redsand', 'Redsand', '#cb7446', { pat: 'sand' });
soil('whitesand', 'Shellsand', '#f0e5cb', { pat: 'sand' }); soil('powder', 'Powder', '#e6f1fb', { pat: 'snow' }); soil('scree', 'Scree', '#87827e', { pat: 'gravel', drop: 'scree' });
soil('claybed', 'Claybed', '#b8745d', { pat: 'mud' }); soil('sporesoil', 'Sporesoil', '#4c4d7c'); soil('prismsoil', 'Prismsoil', '#6f5e9c');
soil('peat', 'Peat', '#4d392b'); soil('cloud', 'Cloud', '#eef3ff', { pat: 'cloud', hard: 8 }); soil('raincloud', 'Raincloud', '#8d99b2', { pat: 'cloud', hard: 8 });
const GRASS = { dawn: ['Dawngrass', 'loam', '#83c24c'], ember: ['Embergrass', 'loam', '#dd8f3c'], tangle: ['Tanglegrass', 'mire', '#3cab52'], petal: ['Petalgrass', 'loam', '#f3a3bf'], rust: ['Rustgrass', 'silt', '#c39246'], prism: ['Prismgrass', 'prismsoil', '#86e0d4'], glimmer: ['Glimmermoss', 'sporesoil', '#41dccf', 1], char: ['Chargrass', 'ashsoil', '#a8503c'], sky: ['Skygrass', 'loam', '#9fe6b4'], frost: ['Frosted loam', 'loam', '#e8f3ff'], hollow: ['Hollowmoss', 'hollowstone', '#9a45ff', 1] };
for (const k in GRASS) { const g = GRASS[k], b = BLOCK[g[1]]; addBlock('grass_' + k, g[0], { pat: b ? b.pat : 'stone', col: b ? b.col : '#4b3b66', nat: 1, top: g[2], topGlow: g[3], tool: 'shovel', hard: 16, drop: g[1] }); }

/* ---------- stones and their building sets ---------- */
const VARIANTS = [['brick', 'bricks', 'brick'], ['tile', 'tiles', 'tile'], ['polish', 'slab', 'polish'], ['pillar', 'pillar', 'pillar'], ['carved', 'carving', 'carved'], ['mosaic', 'mosaic', 'mosaic'], ['cracked', 'cracked bricks', 'cracked']];
const VKEYS = VARIANTS.map(v => v[0]);
for (const [k, n, c, h] of STONES) {
  addBlock(k, n, { pat: k === 'glacier' ? 'ice' : k === 'nightglass' ? 'glassrock' : k === 'marblite' ? 'marble' : ['sandstone', 'redrock', 'limestone', 'mudstone', 'clay'].includes(k) ? 'strata' : 'stone', col: c, nat: 1, hard: h, need: k === 'nightglass' ? 5 : k === 'hollowstone' ? 3 : 0, group: 'stone', slip: k === 'glacier' ? 1 : 0 });
  addWall(k, n + ' wall', { pat: BLOCK[k].pat, col: c, nat: 1 });
}
for (const s of ['loam', 'mire', 'sporesoil', 'prismsoil', 'ashsoil', 'powder', 'cloud']) addWall(s, BLOCK[s].name + ' wall', { pat: BLOCK[s].pat, col: BLOCK[s].col, nat: 1 });
const BUILD = STONES.map(s => [s[0], s[1].replace(' ice', ''), s[2], s[3], s[0], 1]).concat(METALS.map(m => [m.k, m.n, m.c, 60, 'bar_' + m.k, 4]));
for (const [k, n, c, h, src, out] of BUILD) for (const [vk, vn, vp] of VARIANTS) {
  const metal = out === 4, key = vk + '_' + k, nm = metal && vk === 'cracked' ? 'Riveted ' + n : n + ' ' + vn;
  addBlock(key, nm, { pat: metal && vk === 'cracked' ? 'rivet' : vp, col: c, hard: h, metal: metal ? 1 : 0 });
  addWall(key, nm + ' wall', { pat: metal && vk === 'cracked' ? 'rivet' : vp, col: c });
  rec(key, out, 'mason', src + ':1'); rec('w_' + key, 4, 'bench', key + ':1');
}
for (const [k] of STONES) rec('w_' + k, 4, 'bench', k + ':1');

/* ---------- woods ---------- */
for (const w of WOODS) {
  addBlock('log_' + w.k, w.n + ' log', { pat: 'log', col: w.bark, col2: w.c, tool: 'axe', hard: 26, group: 'wood' });
  addBlock('trunk_' + w.k, w.n + ' tree', { solid: 0, sprite: 'trunk', wood: w.k, col: w.bark, col2: w.c, tool: 'axe', hard: w.k === 'charwood' ? 24 : 30, drop: 'log_' + w.k, noItem: 1, trunk: 1 });
  addBlock('sapling_' + w.k, w.n + ' sapling', { solid: 0, sprite: 'sapling', wood: w.k, col: w.leaf, hard: 1, tool: 'any', floor: 1, kind: 'seed', grow: 1, plant: 1 });
  addBlock('plank_' + w.k, w.n + ' planks', { pat: 'plank', col: w.c, tool: 'axe', hard: 24, group: 'wood' });
  addBlock('beam_' + w.k, w.n + ' beam', { pat: 'beam', col: w.c, tool: 'axe', hard: 24 });
  addBlock('parquet_' + w.k, w.n + ' parquet', { pat: 'parquet', col: w.c, tool: 'axe', hard: 24 });
  addBlock('shingle_' + w.k, w.n + ' shingles', { pat: 'shingle', col: w.c, tool: 'axe', hard: 24 });
  addBlock('leaves_' + w.k, w.n + ' hedge', { pat: 'leaf', col: w.leaf, tool: 'axe', hard: 6, nat: 1 });
  for (const [p, nn] of [['plank', 'plank'], ['beam', 'beam'], ['parquet', 'parquet']]) { addWall(p + '_' + w.k, `${w.n} ${nn} wall`, { pat: p, col: w.c }); rec(`w_${p}_${w.k}`, 4, 'bench', `${p}_${w.k}:1`); }
  rec('plank_' + w.k, 4, 'hand', `log_${w.k}:1`); rec('beam_' + w.k, 1, 'bench', `plank_${w.k}:1`); rec('parquet_' + w.k, 1, 'bench', `plank_${w.k}:1`);
  rec('shingle_' + w.k, 1, 'bench', `plank_${w.k}:1`); rec('leaves_' + w.k, 4, 'hand', `sapling_${w.k}:1`);
}

/* ---------- raw materials ---------- */
const mat = (k, n, icon, c, o) => addItem(k, n, 'mat', Object.assign({ icon: [icon, c] }, o));
mat('fiber', 'Fiber', 'fiber', '#9fd06a', { desc: 'Pulled from tall grass. Weaves into rope, cloth and your first armour.' });
mat('flint', 'Flint', 'shard', '#7f8a9b', { desc: 'Found in scree and loose stones.' });
mat('resin', 'Resin', 'glob', '#ffb03a', { desc: 'Sticky, slow-burning tree sap.' });
mat('embercoal', 'Embercoal', 'coal', '#ff7a2a', { desc: 'Coal that never quite goes out. Fuel for kilns.' });
mat('leather', 'Leather', 'hide', '#a9744a'); mat('cloth', 'Cloth', 'cloth', '#eadfc8'); mat('rope', 'Rope', 'coil', '#cda86a'); mat('bone', 'Bone', 'bone', '#f0e9d8'); mat('paper', 'Paper', 'paper', '#f5ecd2');
rec('cloth', 1, 'loom', 'fiber:4'); rec('rope', 2, 'hand', 'fiber:3'); rec('paper', 3, 'bench', '#wood:1');
for (const m of METALS) {
  const r = tierRar(m.i);
  if (m.k !== 'sunsteel') {
    const need = { cuprel: 0, ferrox: 2, cryon: 3, solite: 3, verdite: 3, coralite: 3, voltite: 4, cindrite: 5, prismite: 7, astralite: 8, umbrite: 9 }[m.k];
    mat('ore_' + m.k + '_raw', 'Raw ' + m.n.toLowerCase(), 'ore', m.c, { rar: r, tier: m.i });
    addBlock('ore_' + m.k, m.n + ' ore', { pat: 'stone', col: '#8b9099', ore: m.c, nat: 1, hard: 44 + m.i * 14, need, drop: `ore_${m.k}_raw`, light: m.i > 7 ? hex2rgb(m.c).map(v => v / 255 * .28) : null, glow: m.i > 3 ? 1 : 0, noItem: 1, oreOf: m.k });
  }
  mat('bar_' + m.k, m.n + ' bar', 'bar', m.c, { rar: r, tier: m.i, group: 'bar' });
  mat('wire_' + m.k, m.n + ' wire', 'coil', m.c, { rar: r, tier: m.i, group: 'wire' });
  mat('plate_' + m.k, m.n + ' plate', 'plate', m.c, { rar: r, tier: m.i });
  mat('gear_' + m.k, m.n + ' gear', 'gear', m.c, { rar: r, tier: m.i });
  if (m.k !== 'sunsteel') rec('bar_' + m.k, 1, 'kiln', `ore_${m.k}_raw:${m.i > 9 ? 4 : 3}`);
  rec('wire_' + m.k, 4, 'forge', `bar_${m.k}:1`); rec('plate_' + m.k, 1, 'forge', `bar_${m.k}:2`); rec('gear_' + m.k, 2, 'forge', `bar_${m.k}:1`);
}
addBlock('ore_embercoal', 'Embercoal seam', { pat: 'stone', col: '#8b9099', ore: '#2c2630', ore2: '#ff7a2a', nat: 1, hard: 36, drop: 'embercoal', noItem: 1, glow: 1 });
for (const [k, n, c] of GEMS) {
  mat(k, n, 'gem', c, { rar: 2, group: 'gem' });
  addBlock('ore_' + k, n + ' cluster', { pat: 'stone', col: '#8b9099', ore: c, gem: 1, nat: 1, hard: 60, need: 2, drop: k, noItem: 1, glow: 1, light: hex2rgb(c).map(v => v / 255 * .3) });
  mat('dust_' + k, n + ' dust', 'dust', c, { rar: 1 }); rec('dust_' + k, 3, 'mason', k + ':1');
  addBlock('gemblock_' + k, n + ' block', { pat: 'crystal', col: c, hard: 60, light: hex2rgb(c).map(v => v / 255 * .55), glow: 1, rar: 2 }); rec('gemblock_' + k, 4, 'mason', k + ':1');
  addBlock('crystal_' + k, n + ' crystal', { solid: 0, sprite: 'crystal', col: c, hard: 10, floor: 1, light: hex2rgb(c).map(v => v / 255 * .75), glow: 1, drop: 'dust_' + k, rar: 1 }); rec('crystal_' + k, 1, 'mason', `dust_${k}:4`);
}
const DROPS = [
  ['globgel', 'Globgel', 'glob', '#6fe06a', 'Wobbly and flammable. Craft wicklights with it.'], ['chitin', 'Strider chitin', 'plate', '#6b5a7c'], ['hollowash', 'Hollow ash', 'dust', '#a55cff', 'What is left when a Hollow goes out.'],
  ['feather', 'Glidewing feather', 'feather', '#cfe3ff'], ['tusk', 'Tusk', 'fang', '#f3e3c0'], ['silk', 'Crawler silk', 'coil', '#f2f2ff'], ['emberscale', 'Emberscale', 'scale', '#ff6a3a'],
  ['frostfur', 'Frostfur', 'hide', '#d5ecff'], ['scrap', 'Cog scrap', 'gear', '#a9794f'], ['sporesac', 'Spore sac', 'glob', '#54e0d0'], ['tidescale', 'Tidescale', 'scale', '#4fb9e8'],
  ['carapace', 'Dune carapace', 'plate', '#e0b05c'], ['voidthread', 'Voidthread', 'coil', '#8b4dff'], ['stardust', 'Stardust', 'dust', '#ffe9a0', 'Falls at night. Look for the light trails.'], ['venomgland', 'Venom gland', 'glob', '#a8ff4a'],
  ['circuit', 'Circuit', 'circuit', '#4fe08a'], ['prismshard', 'Prism shard', 'shard', '#e79bff'], ['thornvine', 'Thornvine', 'fiber', '#3f8f4a'], ['pearl', 'Pearl', 'orb', '#ffeef6'], ['windsilk', 'Windsilk', 'cloth', '#dff6ff'],
];
for (const [k, n, i, c, d] of DROPS) mat(k, n, i, c, { rar: 1, desc: d });
INFUSIONS.forEach(([k, n, c]) => mat('core_' + k, n + ' core', 'core', c, { rar: 3, desc: 'Fuses into a weapon at an Infuser.' }));
rec('core_blazing', 1, 'infuse', 'emberscale:6 emberstone:2'); rec('core_frozen', 1, 'infuse', 'frostfur:6 frostlume:2'); rec('core_storm', 1, 'infuse', 'circuit:6 honeyagate:2');
rec('core_venom', 1, 'infuse', 'venomgland:6 leafjade:2'); rec('core_radiant', 1, 'infuse', 'stardust:6 dawnopal:2'); rec('core_void', 1, 'infuse', 'voidthread:6 duskpearl:2');

/* ---------- glass, dyes and painted building sets ---------- */
addBlock('glass', 'Clear glass', { pat: 'glass', col: '#cfefff', conn: 1, alpha: 1, hard: 8 }); rec('glass', 2, 'kiln', 'sunsand:2');
addWall('glass', 'Clear glass wall', { pat: 'glass', col: '#cfefff', see: 1 }); rec('w_glass', 4, 'bench', 'glass:1');
addBlock('thatch', 'Thatch', { pat: 'thatch', col: '#d8b45c', tool: 'axe', hard: 10 }); rec('thatch', 4, 'hand', 'fiber:3'); addWall('thatch', 'Thatch wall', { pat: 'thatch', col: '#d8b45c' }); rec('w_thatch', 4, 'bench', 'thatch:1');
const FLOWERS = [
  ['suncup', 'Suncup', '#ffd23f', 'gold', 'dawn'], ['redwick', 'Redwick', '#e0264b', 'crimson', 'dawn'], ['skybell', 'Skybell', '#6cbcff', 'sky', 'dawn'], ['emberlily', 'Emberlily', '#ff7a2a', 'ember', 'ember'],
  ['cobaltthistle', 'Cobalt thistle', '#3350e0', 'cobalt', 'ember'], ['mintcurl', 'Mintcurl', '#6ff2b0', 'mint', 'tangle'], ['violetrope', 'Violet rope', '#9b4dff', 'violet', 'tangle'], ['blushpetal', 'Blushpetal', '#ff6a9c', 'rose', 'petal'],
  ['bonebloom', 'Bonebloom', '#f3eee2', 'bone', 'frost'], ['tealstar', 'Tealstar', '#1fb8a6', 'teal', 'prism'], ['inkroot', 'Inkroot', '#4a4a63', 'ink', 'char'], ['limespike', 'Limespike', '#b6f53b', 'lime', 'rust'],
];
for (const [k, n, c, , b] of FLOWERS) addBlock('flower_' + k, n, { solid: 0, sprite: 'flower', col: c, hard: 1, tool: 'any', floor: 1, plant: 1, kind: 'seed', group: 'flower', biome: b, desc: 'Grind it into dye at a Dye vat.' });
for (const [k, n, c] of DYES) addItem('dye_' + k, n + ' dye', 'dye', { icon: ['bottle', c, 1], hex: c, desc: 'Colours blocks at a Dye vat.' });
for (const [k, , , d] of FLOWERS) rec('dye_' + d, 3, 'dye', `flower_${k}:1`);
for (const [a, b, c] of [['scarlet', 'crimson', 'ember'], ['amber', 'ember', 'gold'], ['lemon', 'gold', 'bone'], ['moss', 'lime', 'ink'], ['leaf', 'lime', 'teal'], ['cyan', 'teal', 'sky'], ['azure', 'sky', 'cobalt'], ['indigo', 'cobalt', 'violet'], ['plum', 'violet', 'crimson'], ['magenta', 'violet', 'rose'], ['blush', 'rose', 'bone'], ['ash', 'bone', 'ink']]) rec('dye_' + a, 2, 'dye', `dye_${b}:1 dye_${c}:1`);
const DYEBLOCKS = [
  ['neon', 'neon block', 'neon', { conn: 1, glow: 1, hard: 20, lit: .8 }, 'glass:4 #wire:1'], ['tube', 'neon tube', 'tube', { solid: 0, sprite: 'tube', glow: 1, hard: 4, lit: .7, tubeLike: 1 }, 'glass:2 #wire:1'],
  ['glass', 'glass', 'glass', { conn: 1, alpha: 1, hard: 8 }, 'glass:8', 1], ['plaster', 'plaster', 'plaster', { hard: 24 }, 'limestone:8', 1], ['dbrick', 'painted bricks', 'brick', { hard: 40 }, 'clay:8', 1],
  ['dtile', 'glazed tiles', 'tile', { hard: 34 }, 'clay:8', 1], ['weave', 'weave', 'weave', { hard: 10, tool: 'axe' }, 'cloth:2', 1], ['lamp', 'lamp', 'lamp', { glow: 1, hard: 14, lit: 1.1 }, 'glass:4 resin:1'],
  ['panel', 'panelling', 'plank', { hard: 24, tool: 'axe' }, '#wood:8', 1], ['roof', 'roof tiles', 'shingle', { hard: 28 }, 'clay:8'],
];
for (const [vk, vn, vp, o, src, wall] of DYEBLOCKS) for (const [k, n, c] of DYES) {
  const key = `${vk}_${k}`, b = Object.assign({ pat: vp, col: c }, o);
  if (o.lit) b.light = hex2rgb(c).map(v => Math.pow(v / 255, .8) * o.lit);
  addBlock(key, `${n} ${vn}`, b); rec(key, 8, 'dye', `${src} dye_${k}:1`);
  if (wall) { addWall(key, `${n} ${vn} wall`, { pat: vp, col: c, see: vk === 'glass' ? 1 : 0 }); rec('w_' + key, 4, 'bench', key + ':1'); }
}

/* ---------- furniture: 17 pieces in 20 materials ---------- */
const FURN = [
  ['platform', 'platform', 1, 1, 1, { solid: 2, hard: 6 }, 2], ['door', 'door', 1, 3, 6, { solid: 3, act: 'door', floor: 1 }], ['chair', 'chair', 1, 2, 4, { act: 'sit', floor: 1, comfy: 1 }],
  ['table', 'table', 3, 2, 8, { floor: 1, flat: 1, comfy: 1 }], ['bed', 'bed', 4, 2, 12, { act: 'bed', floor: 1, cloth: 5 }], ['sofa', 'sofa', 3, 2, 8, { act: 'sit', floor: 1, cloth: 3, comfy: 1 }],
  ['bench', 'bench', 3, 1, 6, { act: 'sit', floor: 1 }], ['shelf', 'bookshelf', 3, 4, 16, { floor: 1, flat: 1, extra: 'paper:6' }], ['cabinet', 'cabinet', 2, 3, 12, { floor: 1, act: 'chest', slots: 20 }],
  ['clock', 'clock', 2, 4, 10, { floor: 1, act: 'clock', extra: '#wire:1' }], ['lamp', 'floor lamp', 1, 3, 4, { floor: 1, light: [1, .82, .5], glow: 1, extra: 'resin:1' }],
  ['lantern', 'lantern', 1, 2, 4, { hang: 1, light: [1, .8, .48], glow: 1, extra: 'resin:1' }], ['candles', 'candelabra', 2, 2, 5, { floor: 1, light: [1, .78, .42], glow: 1, extra: 'resin:2' }],
  ['chest', 'chest', 2, 2, 8, { floor: 1, act: 'chest', slots: 40 }], ['desk', 'desk', 3, 2, 10, { floor: 1, flat: 1, comfy: 1 }], ['planter', 'planter', 2, 1, 4, { floor: 1, extra: '#flower:1' }], ['fence', 'fence', 1, 1, 1, { hard: 6, conn: 1 }, 2],
];
const FSETS = WOODS.map(w => [w.k, w.n, w.c, 'plank_' + w.k, 'bench', 'axe']).concat([
  ['greystone', 'Greystone', '#8b9099', 'greystone', 'mason'], ['marblite', 'Marblite', '#e6e2d9', 'marblite', 'mason'], ['sandstone', 'Sandstone', '#dfb271', 'sandstone', 'mason'], ['glacier', 'Glacier', '#a6e2ff', 'glacier', 'mason'],
  ['cuprel', 'Cuprel', '#e07b3c', 'plate_cuprel', 'forge'], ['ferrox', 'Ferrox', '#b7c3d8', 'plate_ferrox', 'forge'], ['solite', 'Solite', '#ffcf4a', 'plate_solite', 'forge'], ['prismite', 'Prismite', '#e79bff', 'plate_prismite', 'forge']]);
for (const [k, n, c, src, st, tool] of FSETS) for (const [fk, fn, w, h, cost, o, out] of FURN) {
  const key = `${fk}_${k}`, metal = st === 'forge';
  addBlock(key, `${n} ${fn}`, Object.assign({ solid: 0, furn: 1, sprite: fk, fw: w, fh: h, col: c, tool: tool || 'pick', hard: 12, set: k }, o));
  rec(key, out || 1, st, `${src}:${metal ? Math.max(1, Math.ceil(cost / 4)) : cost}` + (o.cloth ? ` cloth:${o.cloth}` : '') + (o.extra ? ' ' + o.extra : ''));
}

/* ---------- workstations, lights and landmarks ---------- */
const STATIONS = { hand: 'By hand', bench: 'Tinker bench', kiln: 'Kiln', forge: 'Wireforge', pot: 'Cookpot', loom: 'Loom', volt: 'Volt bench', brew: 'Brewglass', mason: "Mason's saw", dye: 'Dye vat', infuse: 'Infuser', sun: 'Sun altar' };
const stn = (k, w, h, c, ins, st, o) => { addBlock('st_' + k, STATIONS[k], Object.assign({ solid: 0, furn: 1, sprite: 'st_' + k, fw: w, fh: h, col: c, station: k, act: 'craft', floor: 1, flat: 1, hard: 14, rar: 1 }, o)); rec('st_' + k, 1, st, ins); };
stn('bench', 2, 2, '#b98149', '#wood:10', 'hand'); stn('kiln', 3, 3, '#8b7f7a', '#stone:20 #wood:4', 'bench', { light: [1, .5, .2], glow: 1, fire: 1 });
stn('forge', 3, 2, '#6f7a8c', 'bar_cuprel:5 #stone:10', 'bench', { light: [.5, .25, .1], glow: 1 }); stn('pot', 2, 2, '#5b5f6b', '#stone:8 #wood:6', 'bench', { light: [1, .55, .25], glow: 1, fire: 1 });
stn('loom', 3, 3, '#c99a5f', '#wood:14 rope:2', 'bench'); stn('volt', 3, 2, '#4d6b7d', 'bar_cuprel:8 wire_cuprel:8 #wood:8', 'forge', { light: [.2, .7, .9], glow: 1 });
stn('brew', 2, 2, '#7fd6c9', 'glass:8 bar_cuprel:3', 'forge', { light: [.2, .6, .5], glow: 1 }); stn('mason', 2, 2, '#9aa3b0', '#wood:8 #stone:8 flint:4', 'bench'); stn('dye', 2, 2, '#b98a6a', '#wood:12 globgel:2', 'bench');
stn('infuse', 3, 3, '#6a4fa0', 'plate_voltite:4 #gem:5 bar_ferrox:6', 'forge', { light: [.6, .3, 1], glow: 1 }); stn('sun', 3, 3, '#f1c65c', 'sunstone:30 plate_solite:4 stardust:10', 'forge', { light: [1.1, .85, .4], glow: 1 });
const WICKS = [['plain', 'Wicklight', '#ffb347', 'globgel:1 #wood:1'], ...GEMS.slice(0, 8).map(g => [g[0], g[1] + ' wicklight', g[2], `globgel:1 #wood:1 dust_${g[0]}:1`]), ['frost', 'Coldwick', '#9fe8ff', 'frostfur:1 #wood:1'], ['hollow', 'Hollowwick', '#a55cff', 'hollowash:1 #wood:1']];
for (const [k, n, c, ins] of WICKS) { addBlock('wick_' + k, n, { solid: 0, sprite: 'wick', furn: 1, fw: 1, fh: 1, col: c, light: hex2rgb(c).map(v => Math.pow(v / 255, .7) * 1.12), glow: 1, fire: 1, hard: 1, tool: 'any', anyside: 1, wick: 1, desc: 'A small steady light. Sticks to floors, sides and walls.' }); rec('wick_' + k, 4, 'hand', ins); }
addBlock('campfire', 'Campfire', { solid: 0, furn: 1, sprite: 'campfire', fw: 2, fh: 1, col: '#8a5a3a', light: [1.2, .7, .3], glow: 1, fire: 1, floor: 1, hard: 6, tool: 'any', warm: 1, desc: 'Keeps you warm and slowly heals anyone nearby.' }); rec('campfire', 1, 'hand', '#wood:8 #stone:4');
addBlock('ladder', 'Rope ladder', { solid: 0, sprite: 'ladder', col: '#cda86a', hard: 3, tool: 'any', climb: 1, conn: 1 }); rec('ladder', 4, 'hand', 'rope:1 #wood:1');
addBlock('beacon', 'Town beacon', { solid: 0, furn: 1, sprite: 'beacon', fw: 3, fh: 4, col: '#ffcf6a', light: [1.2, .95, .5], glow: 1, act: 'beacon', floor: 1, hard: 40, rar: 3, desc: 'Plant it to found your own civilization. Build rooms nearby and people will move in.' }); rec('beacon', 1, 'bench', '#wood:20 #stone:20 bar_cuprel:4 wick_plain:4');
addBlock('shrine', 'Sun shrine', { solid: 0, furn: 1, sprite: 'shrine', fw: 5, fh: 5, col: '#f1c65c', light: [1.1, .8, .35], glow: 1, act: 'shrine', noItem: 1, hard: 1e9 });
addBlock('swordstone', 'First Dawn stone', { solid: 0, furn: 1, sprite: 'swordstone', fw: 3, fh: 3, col: '#c3d3ea', light: [1.1, 1, .7], glow: 1, act: 'excalibur', noItem: 1, hard: 1e9 });
addBlock('civbeacon', 'Old beacon', { solid: 0, furn: 1, sprite: 'civbeacon', fw: 3, fh: 5, col: '#c3d3ea', act: 'civbeacon', noItem: 1, hard: 1e9 });
addBlock('civbeacon_lit', 'Lit beacon', { solid: 0, furn: 1, sprite: 'civbeacon_lit', fw: 3, fh: 5, col: '#ffcf6a', light: [1.3, 1, .55], glow: 1, act: 'civbeacon', noItem: 1, hard: 1e9 });
addBlock('daybreak', 'Daybreak Engine', { solid: 0, furn: 1, sprite: 'daybreak', fw: 5, fh: 4, col: '#ffcf4a', light: [1.3, 1, .5], glow: 1, act: 'daybreak', floor: 1, hard: 30, rar: 6, desc: 'Seven shards of the sun, wired together. Set it down under open sky and switch it on.' }); rec('daybreak', 1, 'sun', 'shard_thorn:1 shard_dune:1 shard_rime:1 shard_forge:1 shard_cinder:1 shard_tide:1 shard_spore:1 bar_astralite:10');
addBlock('lifecoil', 'Life coil', { solid: 0, furn: 1, sprite: 'lifecoil', fw: 2, fh: 2, col: '#ff5a7a', light: [1, .3, .4], glow: 1, hard: 24, floor: 1, drop: 'lifecoil_item', noItem: 1 });
addItem('lifecoil_item', 'Life coil', 'special', { icon: ['coilheart', '#ff5a7a'], rar: 3, stack: 20, use: 'life', desc: 'Wind it into yourself. Raises max health by 20, up to 400.' });
addItem('voltcell', 'Volt cell', 'special', { icon: ['core', '#5affd0'], rar: 3, stack: 20, use: 'volt', desc: 'Raises max energy by 10, up to 200.' }); rec('voltcell', 1, 'volt', 'stardust:8 wire_voltite:2');
addBlock('fallenstar', 'Fallen star', { solid: 0, sprite: 'star', col: '#ffe9a0', light: [1, .9, .5], glow: 1, hard: 1, tool: 'any', floor: 1, drop: 'stardust', dropN: 3, noItem: 1 });
addBlock('corewall', 'Corewall', { pat: 'glassrock', col: '#1d1626', hard: 1e9, need: 99, nat: 1, noItem: 1 });
for (const [k, n, c] of DYES) { addBlock('banner_' + k, n + ' banner', { solid: 0, furn: 1, sprite: 'banner', fw: 1, fh: 3, col: c, hang: 1, wallOk: 1, hard: 4, tool: 'any' }); rec('banner_' + k, 1, 'loom', `cloth:2 dye_${k}:1`); }
addBlock('banner_mine', 'Your banner', { solid: 0, furn: 1, sprite: 'banner_mine', fw: 2, fh: 3, col: '#ffffff', hang: 1, wallOk: 1, hard: 4, tool: 'any', rar: 2, desc: 'Shows the emblem you painted on your skin.' }); rec('banner_mine', 1, 'loom', 'cloth:4');
const ARTS = ['First Light', 'Dunes at Noon', 'The Long Night', 'Petal Rain', 'Rust Skyline', 'Tidepool', 'Cinder Peak', 'Glimmer Hall', 'Sky Harbour', 'The Cracked Sun', 'Two Moons', 'Harvest', 'Frost Window', 'Thornmother', 'Wyrm Rising', 'The Foreman', 'Leviathan', 'Eclipse', 'Self-portrait', 'Old Road', 'Lanterns', 'Storm Front', 'Orchard', 'Daybreak'];
ARTS.forEach((n, i) => { addBlock('art_' + i, `Painting: ${n}`, { solid: 0, furn: 1, sprite: 'art', art: i, fw: i % 3 === 0 ? 3 : 2, fh: 2, col: '#8a5a34', wallOk: 1, hard: 3, tool: 'any', rar: 1 }); rec('art_' + i, 1, 'loom', `cloth:3 #wood:4 dye_${DYES[i][0]}:1`); });

/* ---------- food ---------- */
const FRUITS = [['sunberry', 'Sunberry', '#ffb02e', 'dawn'], ['glowplum', 'Glowplum', '#a45cff', 'ember'], ['emberpear', 'Emberpear', '#ff6a3a', 'char'], ['frostmelon', 'Frostmelon', '#9fe8ff', 'frost'], ['dunefig', 'Dunefig', '#c06a7a', 'sand'], ['petalpeach', 'Petalpeach', '#ffa9a0', 'petal'], ['tanglefruit', 'Tanglefruit', '#6fd04a', 'tangle'], ['skygrape', 'Skygrape', '#7fb0ff', 'sky'], ['corallime', 'Coral lime', '#b6f07a', 'beach'], ['voltberry', 'Voltberry', '#e6ff4a', 'rust'], ['prismapple', 'Prism apple', '#ff9bf0', 'prism'], ['duskcherry', 'Duskcherry', '#d02a5a', 'glimmer']];
const VEGS = [['rootwick', 'Rootwick', '#ff8c3a'], ['wirebean', 'Wirebean', '#8fd04a'], ['moonsquash', 'Moonsquash', '#cfd6ff'], ['cindercorn', 'Cindercorn', '#ffb83a'], ['mirecabbage', 'Mirecabbage', '#6fae5a'], ['stargourd', 'Stargourd', '#ffd86a'], ['rustbeet', 'Rustbeet', '#b03a4a'], ['snowonion', 'Snowonion', '#f3ecff'], ['sunwheat', 'Sunwheat', '#f0c04a']];
const MEATS = [['strider', 'Strider leg', '#c0705a'], ['tusker', 'Tusker ham', '#e07a7a'], ['duneclaw', 'Dune claw', '#e89a5a'], ['drakecut', 'Drake cut', '#c0403a'], ['glider', 'Glider breast', '#f0b08a'], ['hopper', 'Hopper filet', '#a0d08a']];
const FISH = [['lanternfish', 'Lanternfish', '#ffd86a', 'any'], ['glassfin', 'Glassfin', '#bfe8ff', 'any'], ['mudskip', 'Mudskip', '#8a7a5a', 'tangle'], ['emberkoi', 'Emberkoi', '#ff7a3a', 'ember'], ['frosttrout', 'Frosttrout', '#9fc8e8', 'frost'], ['sandeel', 'Sandeel', '#e0c080', 'sand'], ['wiretetra', 'Wire tetra', '#3affd0', 'glimmer'], ['voltray', 'Voltray', '#d6ff45', 'rust'], ['coralperch', 'Coralperch', '#ff8a9e', 'beach'], ['prismcarp', 'Prismcarp', '#e79bff', 'prism'], ['skyminnow', 'Skyminnow', '#a0c0ff', 'sky'], ['voidangler', 'Voidangler', '#8b4dff', 'hollow']];
const food = (k, n, icon, c, heal, en, o) => addItem(k, n, 'food', Object.assign({ icon: [icon, c], heal, en, stack: 99 }, o));
const FBUFF = ['swift', 'regrowth', 'rage', 'ironhide', 'heatward', 'keen', 'skybound', 'feather', 'gills', 'jetstream', 'fortune', 'nightlight'];
FRUITS.forEach(([k, n, c, b], i) => {
  const bf = FBUFF[i];
  addBlock('bush_' + k, n + ' bush', { solid: 0, sprite: 'bush', col: c, hard: 3, tool: 'any', floor: 1, plant: 1, fruit: k, biome: b, act: 'harvest', noItem: 1, drop: null });
  food(k, n, 'fruit', c, 14, 14, { group: 'fruit' }); addItem('seed_' + k, n + ' pips', 'seed', { icon: ['seeds', c], plants: 'bush_' + k });
  food(k + '_jam', n + ' jam', 'jar', c, 24, 26, { rar: 1 }); food(k + '_juice', n + ' juice', 'glass', c, 18, 45, { rar: 1, buff: [bf, 60] }); food(k + '_pie', n + ' pie', 'pie', c, 55, 50, { rar: 2, buff: [bf, 180] });
  food(k + '_tart', n + ' tart', 'tart', c, 36, 36, { rar: 1, buff: [bf, 90] }); food(k + '_candy', 'Candied ' + n.toLowerCase(), 'candy', c, 20, 40, { rar: 1, buff: ['swift', 45] });
  rec(k + '_jam', 1, 'pot', k + ':3'); rec(k + '_juice', 1, 'pot', k + ':2'); rec(k + '_pie', 1, 'pot', `${k}:4 flour:2`); rec(k + '_tart', 2, 'pot', `${k}:3 flour:1`); rec(k + '_candy', 2, 'pot', `${k}:2 resin:1`); rec('seed_' + k, 2, 'hand', k + ':1');
});
VEGS.forEach(([k, n, c], i) => {
  addBlock('crop_' + k, n + ' crop', { solid: 0, sprite: 'crop', col: c, hard: 1, tool: 'any', floor: 1, plant: 1, crop: k, noItem: 1, drop: null, grow: 1 });
  addItem('seed_' + k, n + ' seeds', 'seed', { icon: ['seeds', c], plants: 'crop_' + k });
  food(k, n, k === 'sunwheat' ? 'wheat' : 'veg', c, 10, 12);
  if (k === 'sunwheat') return;
  const bf = FBUFF[(i + 3) % 12];
  food(k + '_soup', n + ' soup', 'bowl', c, 45, 40, { rar: 1, buff: [bf, 120] }); food(k + '_salad', n + ' salad', 'bowl', '#8fd04a', 30, 34, { rar: 1, buff: ['regrowth', 60] });
  food(k + '_roast', 'Roasted ' + n.toLowerCase(), 'veg', mixHex(c, '#6b3a1a', .35), 28, 28); food(k + '_pickle', 'Pickled ' + n.toLowerCase(), 'jar', c, 22, 22, { buff: ['ironhide', 45] });
  rec(k + '_soup', 1, 'pot', k + ':3'); rec(k + '_salad', 1, 'hand', `${k}:2 fiber:1`); rec(k + '_roast', 1, 'pot', k + ':1'); rec(k + '_pickle', 1, 'pot', `${k}:2 #fruit:1`);
});
mat('flour', 'Sunflour', 'dust', '#f3e3b8'); rec('flour', 1, 'hand', 'sunwheat:2');
MEATS.forEach(([k, n, c], i) => {
  const bf = ['rage', 'ironhide', 'heatward', 'rage', 'feather', 'skybound'][i], cc = mixHex(c, '#5a2a14', .45);
  food(k, 'Raw ' + n.toLowerCase(), 'meat', c, 6, 8, { group: 'meat' }); food(k + '_roast', 'Roast ' + n.toLowerCase(), 'meat', cc, 50, 40, { rar: 1, buff: [bf, 120] }); food(k + '_jerky', n + ' jerky', 'jerky', cc, 26, 30);
  food(k + '_stew', n + ' stew', 'bowl', cc, 75, 60, { rar: 2, buff: [bf, 240] }); food(k + '_skewer', n + ' skewer', 'skewer', cc, 40, 44, { rar: 1, buff: [bf, 90] }); food(k + '_potpie', n + ' pot pie', 'pie', cc, 90, 70, { rar: 2, buff: [bf, 300] });
  rec(k + '_roast', 1, 'pot', k + ':1'); rec(k + '_jerky', 2, 'pot', k + ':1'); rec(k + '_stew', 1, 'pot', `${k}:2 rootwick:1 snowonion:1`); rec(k + '_skewer', 2, 'pot', `${k}:1 #wood:1`); rec(k + '_potpie', 1, 'pot', `${k}:2 flour:2 moonsquash:1`);
});
FISH.forEach(([k, n, c, b], i) => {
  const bf = FBUFF[(i + 5) % 12]; food(k, n, 'fish', c, 6, 8, { group: 'fish', fish: b, desc: 'Scoop them out of the water with a scooper.' }); food(k + '_grill', 'Grilled ' + n.toLowerCase(), 'fish', mixHex(c, '#6b3a1a', .4), 42, 36, { rar: 1, buff: [bf, 100] });
  food(k + '_roll', n + ' roll', 'sushi', c, 34, 48, { rar: 1, buff: [bf, 120] }); food(k + '_chowder', n + ' chowder', 'bowl', mixHex(c, '#fff3d8', .55), 70, 58, { rar: 2, buff: [bf, 240] });
  rec(k + '_grill', 1, 'pot', k + ':1'); rec(k + '_roll', 2, 'hand', `${k}:1 sunwheat:1`); rec(k + '_chowder', 1, 'pot', `${k}:2 rootwick:1`);
});
for (const [k, n, i, c, h, e, ins, bf] of [['bread', 'Sunbread', 'bread', '#e0a050', 34, 40, 'flour:2'], ['toast', 'Buttered toast', 'toast', '#e8b860', 40, 44, 'bread:1 #fruit:1'], ['cookie', 'Star cookie', 'cookie', '#d89a50', 22, 40, 'flour:1 resin:1', 'swift'], ['noodles', 'Wire noodles', 'noodles', '#ffe08a', 80, 90, 'flour:2 #meat:1', 'jetstream'], ['burger', 'Tinker burger', 'burger', '#c07040', 95, 80, 'bread:1 #meat:1 mirecabbage:1', 'rage'], ['pizza', 'Kiln pie', 'pizza', '#ffb04a', 90, 90, 'flour:3 #meat:1 rootwick:1', 'ironhide'], ['cake', 'Dawn cake', 'cake', '#ffd0dc', 120, 100, 'flour:4 #fruit:4 resin:2', 'regrowth'], ['tea', 'Petal tea', 'glass', '#ff9fc2', 24, 70, '#flower:2', 'regrowth'], ['cocoa', 'Ember cocoa', 'glass', '#8a4a2a', 40, 70, 'embercoal:1 #fruit:1', 'coldward'], ['ramen', 'Civ feast bowl', 'noodles', '#ff8a5a', 140, 140, 'noodles:1 #fish:1 #meat:1 snowonion:1', 'fortune']]) { food(k, n, i, c, h, e, { rar: h > 80 ? 2 : 1, buff: bf ? [bf, 200] : undefined }); rec(k, k === 'cookie' ? 4 : 1, k === 'toast' ? 'hand' : 'pot', ins); }

/* ---------- potions ---------- */
const BUFFS = {
  swift: ['Swiftness', '#7dff9e', 'Move 25% faster.', 0], skybound: ['Skybound', '#8fd0ff', 'Jump 30% higher.', 0], ironhide: ['Ironhide', '#c0c8d8', '+14 defence.', 0], rage: ['Rage', '#ff6a5a', '+20% damage.', 0],
  keen: ['Keen', '#ffd86a', '+15% critical chance.', 0], regrowth: ['Regrowth', '#ff9fc2', 'Health slowly returns.', 0], feather: ['Featherfall', '#eaf6ff', 'Fall softly. No fall damage.', 0], nightlight: ['Nightlight', '#fff3a0', 'You glow much brighter.', 0],
  gills: ['Deepbreath', '#4fc8ff', 'Breathe underwater.', 0], coldward: ['Coldward', '#ffb06a', 'The cold cannot reach you.', 0], heatward: ['Heatward', '#8fe9ff', 'The heat cannot reach you.', 0], fortune: ['Fortune', '#ffe25a', 'More loot from everything.', 0],
  miner: ['Miner', '#e0a86a', 'Dig 35% faster.', 0], jetstream: ['Jetstream', '#ff9a4a', 'Jetpack burns half the fuel.', 0], charged: ['Charged', '#d6ff45', 'Energy returns twice as fast.', 0], mending: ['Mending', '#ff5a7a', 'Health returns quickly.', 0],
  cozy: ['Cosy', '#ffb347', 'Warm by the fire.', 0], rested: ['Rested', '#b8c8ff', 'Slept well. +10% to everything.', 0], hidden: ['Unseen', '#8b6bff', 'Foes lose track of you.', 0],
  burn: ['Burning', '#ff6a2a', 'Losing health to fire.', 1], chill: ['Chilled', '#8fe9ff', 'Slowed by cold.', 1], poison: ['Poisoned', '#7dff5a', 'Losing health to venom.', 1], shock: ['Shocked', '#ffe95a', 'Twitchy and slow.', 1],
  cold: ['Freezing', '#a8d8ff', 'Energy returns slowly. Find warmth.', 1], hot: ['Overheated', '#ff9a5a', 'Energy returns slowly. Find shade or water.', 1], dimmed: ['Dimmed', '#a55cff', 'The Hollow drinks your light.', 1],
};
const POTIONS = [['health', 'Mending', '#ff4a5a', 'heal', 'sunberry:3'], ['energy', 'Spark', '#5affd0', 'energy', 'voltberry:3'], ['swift', 'Swiftness', '#7dff9e', 'swift', 'feather:2'], ['skybound', 'Skybound', '#8fd0ff', 'skybound', 'skygrape:3'], ['ironhide', 'Ironhide', '#c0c8d8', 'ironhide', 'chitin:3'], ['rage', 'Rage', '#ff6a5a', 'rage', 'tusk:2'], ['keen', 'Keen', '#ffd86a', 'keen', 'carapace:2'], ['regrowth', 'Regrowth', '#ff9fc2', 'regrowth', 'petalpeach:3'], ['feather', 'Featherfall', '#eaf6ff', 'feather', 'feather:3'], ['nightlight', 'Nightlight', '#fff3a0', 'nightlight', 'sporesac:2'], ['gills', 'Deepbreath', '#4fc8ff', 'gills', 'tidescale:2'], ['coldward', 'Coldward', '#ffb06a', 'coldward', 'emberscale:2'], ['heatward', 'Heatward', '#8fe9ff', 'heatward', 'frostfur:2'], ['fortune', 'Fortune', '#ffe25a', 'fortune', 'pearl:1'], ['miner', 'Digger', '#e0a86a', 'miner', 'honeyagate:1'], ['jetstream', 'Jetstream', '#ff9a4a', 'jetstream', 'stardust:2']];
for (const [k, n, c, b, ing] of POTIONS) for (let l = 1; l <= 3; l++) {
  const key = `pot_${k}_${l}`, pre = ['Small', 'Strong', 'Grand'][l - 1];
  addItem(key, `${pre} ${n} brew`, 'potion', { icon: ['potion', c, l], stack: 30, rar: l, heal: b === 'heal' ? [0, 60, 130, 260][l] : 0, en: b === 'energy' ? [0, 80, 150, 300][l] : 0, buff: b === 'heal' || b === 'energy' ? undefined : [b, [0, 180, 420, 900][l]] });
  rec(key, l === 1 ? 2 : 1, 'brew', l === 1 ? `glass:1 ${ing}` : `pot_${k}_${l - 1}:2 ${l === 2 ? 'stardust:1' : 'prismshard:1 stardust:2'}`);
}

/* ---------- tools ---------- */
const tierIng = (m, n) => m.i === 0 ? `#wood:${n}` : m.i === 1 ? `flint:${Math.ceil(n * .7)}` : `bar_${m.k}:${n}`;
const tierSt = m => m.i < 2 ? (m.i ? 'bench' : 'hand') : m.i > 12 ? 'sun' : 'forge';
const TOOLS = [['pick', 'Pickaxe', 8, 4], ['axe', 'Axe', 7, 3], ['shovel', 'Shovel', 5, 3], ['scoop', 'Scooper', 4, 2]];
const TDESC = { pick: 'Breaks stone, ore and metal.', axe: 'Fells trees and breaks wood.', shovel: 'Moves soil, sand and snow in a hurry.', scoop: 'Scoops up water, magma, critters and fish. Right-click pours.' };
for (const m of TIERS) for (const [k, n, a, b] of TOOLS) {
  addItem(`${k}_${m.k}`, `${m.n} ${n}`, 'tool', { tool: k, pow: m.i, speed: 1 + m.i * .2, dmg: Math.round(4 + m.i * 4.4), use: .36 - m.i * .008, tier: m.i, rar: tierRar(m.i), stack: 1, icon: [k, m.c, m.t2, m.i], desc: TDESC[k], range: 30, kb: 90 });
  rec(`${k}_${m.k}`, 1, tierSt(m), `${tierIng(m, a)} #wood:${b}`);
}

/* ---------- melee weapons ---------- */
const SDMG = [8, 11, 15, 20, 26, 32, 38, 45, 54, 65, 77, 92, 112, 140];
const MELEE = [
  ['sword', 'Sword', 1, .34, 34, 130, 'swing', 8, 2, 'Fast, wide arcs. Every third swing hits harder.'], ['great', 'Greatblade', 1.75, .58, 46, 240, 'swing', 14, 3, 'Slow and huge. Sends things flying.'], ['spear', 'Spear', 1.1, .38, 54, 120, 'thrust', 6, 6, 'Long reach. Pierces a whole line.'],
  ['hammer', 'Hammer', 2.1, .72, 36, 320, 'slam', 12, 4, 'Shakes the ground and stuns.'], ['scythe', 'Scythe', 1.3, .46, 42, 150, 'spin', 10, 4, 'Reaps all the way around you.'], ['fists', 'Gauntlets', .62, .19, 24, 90, 'punch', 8, 0, 'Turns your punches and kicks into thunder. Combos fast.'],
];
for (const m of TIERS) for (const [k, n, mul, use, range, kb, style, a, b, d] of MELEE) {
  const nm = k === 'fists' ? (m.i < 2 ? ['Barkwrap', 'Flint'][m.i] + ' Knuckles' : `${m.n} Gauntlets`) : `${m.n} ${n}`;
  addItem(`${k}_${m.k}`, nm, 'melee', { melee: k, style, dmg: Math.round(SDMG[m.i] * mul), use, range: range + m.i * .8, kb, crit: 5 + m.i, tier: m.i, rar: tierRar(m.i), stack: 1, icon: [k, m.c, m.t2, m.i], desc: d, glow: m.i > 3 ? m.c : null });
  rec(`${k}_${m.k}`, 1, tierSt(m), k === 'fists' ? `${tierIng(m, a)} leather:2` : `${tierIng(m, a)} #wood:${b}`);
}
const uniq = (k, n, kind, o) => addItem(k, n, kind, Object.assign({ stack: 1, rar: 4 }, o));
uniq('excalibur', 'Excalibur', 'melee', { melee: 'sword', style: 'swing', dmg: 168, use: .27, range: 52, kb: 190, crit: 22, tier: 13, rar: 6, icon: ['excalibur', '#ffe9a0', '#3f7dff', 13], glow: '#ffe9a0', wave: 1, inf: 'radiant', desc: 'Pulled from the First Dawn stone. Each swing throws a crescent of sunrise.' });
uniq('nightreaper', 'Nightreaper', 'melee', { melee: 'scythe', style: 'spin', dmg: 120, use: .4, range: 56, kb: 160, crit: 16, tier: 12, rar: 5, icon: ['scythe', '#b04dff', '#1f1433', 12], glow: '#b04dff', inf: 'void', desc: 'Dropped by Hollow reapers. It hums when the moon is out.' });
uniq('sunfists', 'Fists of Noon', 'melee', { melee: 'fists', style: 'punch', dmg: 96, use: .15, range: 32, kb: 160, crit: 20, tier: 13, rar: 6, icon: ['fists', '#fff0a6', '#ff7a2a', 13], glow: '#ffcf4a', inf: 'blazing', desc: 'Warm to the touch. Very warm to everyone else.' }); rec('sunfists', 1, 'sun', 'fists_sunsteel:1 core_radiant:2 core_blazing:2');

/* ---------- guns: 7 families, 5 levels ---------- */
const GUNS = [
  ['blaster', 'Blaster', 1, 5.2, 5, 'Quick, accurate bolts.'], ['scatter', 'Scattergun', .56, 1.5, 17, 'A wide cone of pellets. Get close.'], ['stitcher', 'Stitcher', .44, 11.5, 2.6, 'Sews the air shut with tiny bolts.'],
  ['longshot', 'Longshot', 4.3, 1.05, 22, 'One rail through everything in a line.'], ['boomer', 'Boomer', 3.1, 1.25, 20, 'Lobs a charge that bursts on impact.'], ['lancer', 'Lancer', .3, 20, 1.7, 'Holds a steady cutting beam.'], ['arcgun', 'Arcgun', .95, 3.4, 8, 'Lightning that leaps from target to target.'],
];
const GLV = [
  { dmg: 9, c: '#ff9a4a', b: '#a86a4a', ins: 'bar_cuprel:10 wire_cuprel:4 embercoal:4' }, { dmg: 18, c: '#6fe0ff', b: '#8f9db5', ins: 'bar_ferrox:12 wire_ferrox:6 #gem:2' }, { dmg: 32, c: '#d6ff45', b: '#4d6b7d', ins: 'bar_voltite:12 circuit:6 #gem:3' },
  { dmg: 56, c: '#ff5e2e', b: '#54363c', ins: 'bar_cindrite:14 plate_prismite:2 circuit:8' }, { dmg: 92, c: '#c08bff', b: '#3a3f70', ins: 'bar_astralite:16 bar_umbrite:8 stardust:20' },
];
for (const [k, n, mul, rate, cost, d] of GUNS) for (let l = 1; l <= 5; l++) {
  const g = GLV[l - 1];
  addItem(`gun_${k}_${l}`, `Level ${l} ${n}`, 'gun', { gun: k, lvl: l, dmg: Math.max(2, Math.round(g.dmg * mul)), rate: rate * (1 + (l - 1) * .05), cost: cost * (1 - (l - 1) * .04), crit: 4 + l * 2, kb: k === 'boomer' ? 220 : k === 'longshot' ? 180 : 60, tier: [2, 3, 8, 9, 12][l - 1], rar: [1, 2, 3, 4, 5][l - 1], stack: 1, icon: ['gun', g.c, g.b, k, l], glow: g.c, desc: d });
  rec(`gun_${k}_${l}`, 1, l === 5 ? 'sun' : 'volt', l === 1 ? g.ins : `gun_${k}_${l - 1}:1 ${g.ins}`);
}
/* infused versions: a core changes what the weapon does and how it looks */
for (const [ik, iname, ic, id, eff] of INFUSIONS) {
  const inf = (base) => { const b = ITEM[base], o = Object.assign({}, b); ['id', 'key', 'name', 'cat', 'group'].forEach(p => delete o[p]); o.inf = eff; o.glow = ic; o.infC = ic; o.icon = b.icon.slice(); o.icon.inf = ic; o.rar = Math.min(6, b.rar + 1); o.dmg = Math.max(b.dmg + 1, Math.round(b.dmg * 1.12)); o.desc = `${b.desc} ${id}`; addItem(`${base}_${ik}`, `${iname} ${b.name}`, b.kind, o); rec(`${base}_${ik}`, 1, 'infuse', `${base}:1 core_${ik}:1`); };
  for (const m of TIERS) for (const k of ['sword', 'great', 'fists']) inf(`${k}_${m.k}`);
  for (const [k] of GUNS) for (let l = 1; l <= 5; l++) inf(`gun_${k}_${l}`);
}

/* ---------- 15 armour sets ---------- */
const ASETS = [
  { k: 'fiber', n: 'Fiberweave', c: '#a8c86a', t: '#6b8a3a', def: 4, bonus: 'Move 15% faster.', ins: n => `fiber:${n * 2}`, st: 'hand', r: 0, tier: 0 },
  { k: 'bark', n: 'Barkplate', c: '#a8743f', t: '#5fa84a', def: 8, bonus: 'Stand still and your health grows back.', ins: n => `#wood:${n * 2} resin:1`, st: 'bench', r: 0, tier: 0 },
  { k: 'flint', n: 'Flintscale', c: '#7f8a9b', t: '#d8dde6', def: 12, bonus: 'Attackers cut themselves on you.', ins: n => `flint:${n} leather:1`, st: 'bench', r: 0, tier: 1 },
  { k: 'cuprel', n: 'Cuprel', c: '#e07b3c', t: '#ffd29a', def: 16, bonus: 'Dig 25% faster.', r: 1, tier: 2 },
  { k: 'ferrox', n: 'Ferrox', c: '#b7c3d8', t: '#ff6a5a', def: 22, bonus: 'You cannot be knocked back.', r: 1, tier: 3 },
  { k: 'cryon', n: 'Cryon', c: '#7fe6ff', t: '#ffffff', def: 27, bonus: 'Your hits chill. The cold cannot reach you.', r: 2, tier: 4, ex: 'frostfur:2' },
  { k: 'solite', n: 'Solite', c: '#ffcf4a', t: '#fff6c8', def: 31, bonus: '+25% damage in daylight. Heat cannot reach you.', r: 2, tier: 5, ex: 'carapace:2' },
  { k: 'verdite', n: 'Verdite', c: '#4fd18a', t: '#d0ff8a', def: 35, bonus: 'Your hits poison. Food heals twice as much.', r: 2, tier: 6, ex: 'thornvine:2' },
  { k: 'coralite', n: 'Coralite', c: '#ff8a9e', t: '#7fe6ff', def: 39, bonus: 'Breathe and swim freely underwater.', r: 2, tier: 7, ex: 'tidescale:2' },
  { k: 'voltite', n: 'Voltite', c: '#d6ff45', t: '#4fe0ff', def: 46, bonus: 'Dashes leave lightning. Energy returns 40% faster.', r: 3, tier: 8, ex: 'circuit:2' },
  { k: 'cindrite', n: 'Cindrite', c: '#ff5e2e', t: '#ffd24a', def: 54, bonus: 'Walk in magma. Attackers catch fire.', r: 3, tier: 9, ex: 'emberscale:2' },
  { k: 'prismite', n: 'Prismite', c: '#e79bff', t: '#9bffe6', def: 62, bonus: 'One shot in four bounces off you.', r: 4, tier: 10, ex: 'prismshard:2' },
  { k: 'astralite', n: 'Astralite', c: '#8fb0ff', t: '#ffe9a0', def: 71, bonus: 'Jump again in mid-air. Jetpacks last 40% longer.', r: 4, tier: 11, ex: 'stardust:3' },
  { k: 'umbrite', n: 'Umbrite', c: '#6a3fd0', t: '#ff4dd0', def: 84, bonus: 'Dodge twice as often. A perfect dodge hides you.', r: 5, tier: 12, ex: 'voidthread:3' },
  { k: 'sunforged', n: 'Sunforged', c: '#ffe27a', t: '#ff7a2a', def: 104, bonus: 'Burn everything close to you. Once a day, refuse to die.', r: 6, tier: 13, bar: 'sunsteel', ex: 'stardust:6' },
];
const ASET = {}; ASETS.forEach((s, i) => { s.i = i; ASET[s.k] = s; });
const APARTS = [['head', { fiber: 'Hood', bark: 'Mask' }, 'Helm', 8, .24], ['chest', { fiber: 'Tunic', bark: 'Cuirass' }, 'Chestplate', 14, .36], ['legs', { fiber: 'Leggings' }, 'Greaves', 11, .26], ['boots', { fiber: 'Wraps' }, 'Boots', 7, .14]];
for (const s of ASETS) for (const [p, names, base, n, share] of APARTS) {
  const key = `arm_${p}_${s.k}`; addItem(key, `${s.n} ${names[s.k] || base}`, 'armor', { slot: p, set: s.k, def: Math.max(1, Math.round(s.def * share)), rar: s.r, tier: s.tier, stack: 1, icon: ['armor', s.c, s.t, p, s.i] });
  rec(key, 1, s.st || (s.tier > 12 ? 'sun' : 'forge'), s.ins ? s.ins(n) : `bar_${s.bar || s.k}:${n}` + (s.ex ? ' ' + s.ex : ''));
}

/* ---------- jetpacks, hooks, accessories ---------- */
const JETS = [['puff', 'Puffpack', '#e07b3c', '#ffb070', 1.5, 200, 'bar_cuprel:12 gear_cuprel:4 leather:2', 0, 1], ['thruster', 'Ferrox Thruster', '#b7c3d8', '#6fe0ff', 2.1, 225, 'bar_ferrox:14 gear_ferrox:4 puff', 0, 1], ['frostjet', 'Frostjet', '#7fe6ff', '#c8f6ff', 2.6, 245, 'bar_cryon:14 gear_ferrox:4', 0, 2], ['dune', 'Dunehopper', '#ffcf4a', '#ff9a3d', 2.9, 265, 'bar_solite:14 gear_ferrox:4', 0, 2], ['leafwing', 'Leafwings', '#4fd18a', '#b6ff8a', 3.4, 250, 'bar_verdite:12 feather:10', 1, 2], ['tidejet', 'Tidejet', '#ff8a9e', '#4fc8ff', 3.7, 275, 'bar_coralite:14 pearl:2', 0, 2], ['voltrig', 'Volt Rig', '#d6ff45', '#d6ff45', 4.4, 310, 'bar_voltite:16 circuit:8', 0, 3], ['cinder', 'Cinder Rockets', '#ff5e2e', '#ffb03a', 5.2, 345, 'bar_cindrite:16 emberscale:8', 0, 3], ['astral', 'Astral Wings', '#8fb0ff', '#ffe9a0', 7, 375, 'bar_astralite:18 stardust:20 feather:10', 1, 4], ['sunwings', 'Sunwings', '#fff0a6', '#ff9a3d', 10, 430, 'bar_sunsteel:12 stardust:30 windsilk:6', 1, 6]];
JETS.forEach(([k, n, c, f, fuel, pow, ins, wings, r], i) => { addItem('jet_' + k, n, 'jet', { jet: 1, fuel, pow, wings, flame: f, stack: 1, rar: r, tier: i, icon: ['jet', c, f, wings, i], desc: wings ? 'Hold jump in the air to fly. Keep holding to glide when the fuel runs dry.' : 'Hold jump in the air to fly.' }); rec('jet_' + k, 1, i > 8 ? 'sun' : i < 2 ? 'forge' : 'volt', ins.replace(' puff', ' jet_puff:1')); });
[['cuprel', 'Cuprel', 16, 520, 1], ['ferrox', 'Ferrox', 20, 620, 1], ['voltite', 'Volt', 25, 760, 2], ['prismite', 'Prism', 30, 880, 3], ['sunsteel', 'Sun', 38, 1050, 5]].forEach(([m, n, len, sp, r], i) => { const t = TIER[m]; addItem('hook_' + m, `${n} wire hook`, 'hook', { hook: 1, len, sp, stack: 1, rar: r, tier: t.i, icon: ['hook', t.c, t.t2], hc: t.c, desc: 'Fire it at any block and reel yourself in.' }); rec('hook_' + m, 1, t.i > 12 ? 'sun' : 'forge', `bar_${m}:6 wire_${m}:8`); });
const ACCT = [['ring', 'Ring', 1, 4], ['charm', 'Charm', 1.5, 8], ['bracer', 'Bracer', 2, 5], ['anklet', 'Anklet', 2.6, 9], ['amulet', 'Amulet', 3.4, 11]];
const STATV = { dmg: 4, ereg: 9, regen: .35, speed: 4, crit: 3, def: 4, mine: 7, hp: 10, aspd: 4, cool: 8 };
const statText = (s, v) => ({ dmg: `+${v}% damage`, ereg: `+${v}% energy recovery`, regen: `+${v} health per second`, speed: `+${v}% move speed`, crit: `+${v}% critical chance`, def: `+${v} defence`, mine: `+${v}% mining speed`, hp: `+${v} max health`, aspd: `+${v}% attack speed`, cool: `+${v}% gun recharge` }[s]);
ACCT.forEach(([k, n, mul, t], ti) => GEMS.forEach(([gk, gn, gc, st]) => { const v = st === 'regen' ? +(STATV[st] * mul).toFixed(1) : Math.round(STATV[st] * mul), m = TIERS[t]; addItem(`${k}_${gk}`, `${gn} ${n.toLowerCase()}`, 'acc', { stats: { [st]: v }, desc: statText(st, v), stack: 1, rar: Math.min(5, ti + 1), tier: t, icon: [k, gc, m.c] }); rec(`${k}_${gk}`, 1, 'forge', `${gk}:${2 + ti} bar_${m.k}:3`); }));
const SPECIALS = [
  ['cloud_anklet', 'Cloud anklet', 'boot', '#eaf4ff', { djump: 1 }, 'Jump again in mid-air.', 'windsilk:4 cloud:20', 2], ['magnet_coil', 'Magnet coil', 'coil', '#ff5a5a', { magnet: 1 }, 'Loose items fly to you from far away.', 'wire_ferrox:10 circuit:2', 1], ['lava_charm', 'Magma charm', 'charm', '#ff6a2a', { lava: 1 }, 'Magma feels like bathwater.', 'emberscale:10 emberstone:4', 3],
  ['gill_ring', 'Gill ring', 'ring', '#4fc8ff', { gills: 1 }, 'Breathe underwater.', 'tidescale:8 tideglass:3', 2], ['climb_claws', 'Climbing claws', 'claw', '#b7c3d8', { climb: 1 }, 'Cling to any wall without slipping.', 'bar_ferrox:6 tusk:4', 1], ['spring_heels', 'Spring heels', 'boot', '#7dff9e', { jump: 25 }, 'Jump 25% higher.', 'gear_cuprel:6 globgel:12', 1],
  ['soft_soles', 'Soft soles', 'boot', '#f3a3bf', { nofall: 1 }, 'No fall damage.', 'cloth:8 feather:4', 1], ['thorn_band', 'Thorn band', 'ring', '#3f8f4a', { thorns: 40 }, 'Attackers take 40% of their own damage.', 'thornvine:8 leafjade:2', 2], ['leech_fang', 'Leech fang', 'fang', '#ff4a6a', { leech: 4 }, 'Melee hits return 4% as health.', 'tusk:10 hollowash:10', 3],
  ['slow_watch', 'Slow watch', 'orb', '#ffd86a', { slowmo: 1 }, 'Perfect dodges slow time for twice as long.', 'gear_solite:8 starsapphire:2', 3], ['battery', 'Dawn battery', 'core', '#5affd0', { energy: 40 }, '+40 max energy.', 'wire_voltite:8 circuit:4', 2], ['iron_shins', 'Iron shins', 'plate', '#b7c3d8', { kick: 60 }, 'Kicks and punches do 60% more damage.', 'plate_ferrox:6 leather:6', 1],
  ['lucky_clover', 'Lucky clover', 'clover', '#5fe06a', { luck: 25 }, 'Better drops.', '#flower:20 leafjade:3', 2], ['sun_compass', 'Sun compass', 'orb', '#ffb84d', { compass: 1 }, 'Points at the nearest sun shrine from any distance.', 'bar_solite:4 stardust:4', 2], ['dash_core', 'Slipstream core', 'core', '#7cc8ff', { dash: 1 }, 'Dash again twice as soon.', 'windsilk:6 circuit:4 dawnopal:2', 3],
];
for (const [k, n, i, c, s, d, ins, r] of SPECIALS) { addItem(k, n, 'acc', { stats: s, desc: d, stack: 1, rar: r + 1, icon: [i, c, '#c9a24a'] }); rec(k, 1, 'forge', ins); }

/* ---------- the sun's shards, lore and music ---------- */
const SHARDS = [['thorn', 'Thorn', '#8fe05a', 'thornmother'], ['dune', 'Dune', '#ffcf4a', 'wyrm'], ['rime', 'Rime', '#9fe8ff', 'rimeheart'], ['forge', 'Forge', '#ff9a4a', 'foreman'], ['cinder', 'Cinder', '#ff5e2e', 'cinderwing'], ['tide', 'Tide', '#4fc8ff', 'maw'], ['spore', 'Spore', '#46d9cf', 'sporequeen']];
for (const [k, n, c, boss] of SHARDS) addItem('shard_' + k, `${n} shard`, 'special', { icon: ['shardsun', c], rar: 6, stack: 9, boss, desc: 'One seventh of the broken sun. Still warm.' });
addItem('dawnheart', 'Heart of the Eclipse', 'special', { icon: ['core', '#fff0a6'], rar: 6, stack: 9, desc: 'It stopped being dark the moment you held it.' });
rec('bar_sunsteel', 1, 'sun', 'bar_astralite:1 bar_umbrite:1 bar_solite:1 stardust:2');
const TROPHIES = [['thornmother', 'Thornmother', '#8fe05a'], ['wyrm', 'Sunscar Wyrm', '#ffcf4a'], ['rimeheart', 'Rimeheart', '#9fe8ff'], ['foreman', 'The Foreman', '#ff9a4a'], ['cinderwing', 'Cinderwing', '#ff5e2e'], ['maw', 'Maw of Tides', '#4fc8ff'], ['sporequeen', 'Sporequeen', '#46d9cf'], ['eclipse', 'The Eclipse', '#fff0a6']];
for (const [k, n, c] of TROPHIES) addBlock('trophy_' + k, n + ' trophy', { solid: 0, furn: 1, sprite: 'trophy', fw: 2, fh: 2, col: c, wallOk: 1, hard: 6, tool: 'any', rar: 4 });
const LORE = [
  'The sun did not set that day. It cracked. Seven pieces fell, and the sky has limped along on what was left.', 'We are Filaments. Wire that learned to walk. We have no eyes because we never needed them: we feel where the light is.', 'The Dawnfolk say the first beacon was lit by accident, by someone who only wanted to dry their socks.',
  'Nivari children are taught to count by lanterns. One lantern is home. Two is a road. Three is a festival.', 'The Gearwrights once built a machine to count every bolt in the city. It is still counting. Nobody has the heart to stop it.', 'Something sits in front of the sun. It is not the moon. The moon is embarrassed by the comparison.',
  'Hollows are Filaments whose light ran out. If you put one down gently, the ash is warm for a moment.', 'The Sunkeepers bury their dead facing east, so they will be the first to know.', 'A Petalcourt duel ends when the first blossom lands. Nobody has ever found out who picks the blossom.', 'Dig deep enough and it gets darker. Dig deeper and it gets purple. Do not dig deeper than purple.',
  'The Aetherians did not climb to the islands. They were already there. It was the ground that left.', 'Tidesingers tune their houses. On a windy night the whole coast plays the same chord.', 'The Glimmerkin have never seen the sun and are very polite about it.', 'Excalibur was not forged. The First Dawn touched a stone, and a sword was what the light looked like when it stopped.',
  'Cinderborn bread is baked on the crater rim. The secret ingredient is standing back.', 'If a wyrm follows you, walk in a circle. It will not work, but you will feel better.', 'The Foreman was only ever told to finish the job. Nobody told it what the job was.', 'Rootbound elders grow their own chairs. A good chair takes forty years and three arguments.',
  'Seven shards. One engine. One of us to switch it on. We never worked out who.', 'When the sun comes back it will need a colour. Bring yours.',
];
LORE.forEach((t, i) => addItem('note_' + i, `Torn page ${i + 1}`, 'note', { icon: ['paper', '#f5ecd2'], rar: 1, stack: 9, text: t, desc: t }));
const TRACKS = [['menu', 'First Light'], ['dawn', 'Meadow Wire'], ['ember', 'Falling Copper'], ['sand', 'Heat Shimmer'], ['frost', 'Lantern Snow'], ['tangle', 'Green Static'], ['cave', 'Below'], ['night', 'Small Hours'], ['boss', 'Hollow Drum'], ['sky', 'Thin Air']];
TRACKS.forEach(([k, n], i) => addItem('disc_' + k, `Echo: ${n}`, 'disc', { icon: ['disc', DYES[(i * 5) % 24][2]], rar: 2, stack: 1, track: k, desc: 'Use it to play this song.' }));

/* ---------- critters and wild plants ---------- */
const CRITTERS = [
  ['firefly', 'Firefly', 'fly', '#ffe95a', 'night'], ['emberfly', 'Emberfly', 'fly', '#ff7a2a', 'char'], ['voidfly', 'Voidfly', 'fly', '#b04dff', 'hollow'], ['sparkfly', 'Sparkfly', 'fly', '#d6ff45', 'rust'],
  ['bf_gold', 'Gold butterfly', 'bfly', '#ffcf4a', 'dawn'], ['bf_azure', 'Azure butterfly', 'bfly', '#4f9aff', 'dawn'], ['bf_rose', 'Rose butterfly', 'bfly', '#ff7fae', 'petal'], ['bf_ember', 'Ember butterfly', 'bfly', '#ff7a2a', 'ember'], ['bf_jade', 'Jade butterfly', 'bfly', '#3fd98a', 'tangle'], ['bf_prism', 'Prism butterfly', 'bfly', '#e79bff', 'prism'], ['bf_snow', 'Snow moth', 'bfly', '#eaf4ff', 'frost'],
  ['hopkin', 'Hopkin', 'hop', '#6fd04a', 'dawn'], ['mirehop', 'Mire hopkin', 'hop', '#3f9a5a', 'tangle'], ['dunehop', 'Dune hopkin', 'hop', '#e0b05c', 'sand'], ['snowhop', 'Snow hopkin', 'hop', '#d5ecff', 'frost'],
  ['tick', 'Clockbeetle', 'bug', '#c08040', 'rust'], ['gembug', 'Gembug', 'bug', '#4fe0d8', 'glimmer'], ['ladybit', 'Ladybit', 'bug', '#ff4a3d', 'ember'], ['snail', 'Lampsnail', 'bug', '#ffd9a0', 'dawn'], ['magmasnail', 'Magmasnail', 'bug', '#ff5a2a', 'char'],
];
for (const [k, n, sh, c, b] of CRITTERS) addItem('crit_' + k, n, 'critter', { icon: ['critter', c, sh], stack: 99, rar: 1, critter: k, desc: 'Catch with a scooper. Use it to let it go.' });
const tuft = (k, n, c, o) => addBlock('tuft_' + k, n, Object.assign({ solid: 0, sprite: 'tuft', col: c, hard: 1, tool: 'any', plant: 1, replace: 1, floor: 1, noItem: 1, drop: 'fiber', dropP: .55, tk: k }, o));
tuft('dawn', 'Tall grass', '#83c24c'); tuft('ember', 'Ember grass', '#dd8f3c'); tuft('tangle', 'Fern', '#3cab52'); tuft('petal', 'Petal grass', '#f3a3bf'); tuft('rust', 'Dry grass', '#c39246'); tuft('prism', 'Prism grass', '#86e0d4'); tuft('glimmer', 'Glimmer sprouts', '#41dccf', { glow: 1, light: [.08, .32, .3] }); tuft('char', 'Ember weed', '#a8503c', { glow: 1 }); tuft('sky', 'Sky grass', '#9fe6b4'); tuft('frost', 'Frozen grass', '#cfe6f5'); tuft('sand', 'Dune grass', '#c9b05c'); tuft('hollow', 'Hollow sprouts', '#9a45ff', { glow: 1, light: [.25, .08, .4] }); tuft('sea', 'Kelp', '#3f9a6a', { water: 1 });
addBlock('pebble', 'Loose stones', { solid: 0, sprite: 'pebble', col: '#8b9099', hard: 1, tool: 'any', plant: 1, floor: 1, noItem: 1, drop: 'flint', dropN: 2, act: 'harvest' });
addBlock('cactus', 'Spire cactus', { solid: 0, sprite: 'cactus', col: '#5fae5a', hard: 14, tool: 'any', hurt: 6, floor: 1, desc: 'Prickly.' });
addBlock('vine', 'Hanging vine', { solid: 0, sprite: 'vine', col: '#3f9a4a', hard: 1, tool: 'any', plant: 1, hang: 1, noItem: 1, drop: 'fiber', climb: 1 });
addBlock('stalactite', 'Stalactite', { solid: 0, sprite: 'stalactite', col: '#8b9099', hard: 6, hang: 1, noItem: 1, drop: 'flint' });
addBlock('gloomcap', 'Gloomcap', { solid: 0, sprite: 'gloomcap', col: '#46d9cf', hard: 1, tool: 'any', floor: 1, plant: 1, glow: 1, light: [.15, .6, .55], kind: 'seed', desc: 'A mushroom that glows in the dark.' });
for (const [k, c] of [['pink', '#ff7fae'], ['orange', '#ff9a4a'], ['blue', '#5aa8ff'], ['yellow', '#ffe25a']]) addBlock('coral_' + k, k[0].toUpperCase() + k.slice(1) + ' coral', { solid: 0, sprite: 'coral', col: c, hard: 2, tool: 'any', floor: 1, plant: 1, water: 1, kind: 'seed' });
for (const [k, n, c] of [['water', 'Scoop of water', '#4fb0ff'], ['magma', 'Scoop of magma', '#ff7a2a'], ['lumen', 'Scoop of lumen', '#b8ff8a']]) addItem('scoop_' + k, n, 'special', { icon: ['scoopful', c], pours: k, stack: 99, desc: 'Pour it anywhere.' });
rec('st_kiln', 1, 'bench', 'clay:12 #wood:4'); rec('clay', 1, 'kiln', 'claybed:1'); rec('leather', 1, 'loom', 'frostfur:1'); rec('marblite', 2, 'kiln', 'limestone:3');
rec('resin', 1, 'pot', 'globgel:2'); rec('circuit', 1, 'volt', 'wire_cuprel:3 bar_ferrox:1'); rec('sunstone', 4, 'kiln', 'sandstone:4 embercoal:1'); rec('moonstone', 4, 'kiln', 'greystone:4 stardust:1'); rec('glass', 2, 'kiln', 'whitesand:2'); rec('nightglass', 2, 'kiln', 'basalt:2 embercoal:1');

/* ---------- lookup helpers ---------- */
const inGroup = (key, g) => { const a = GROUPS[g.slice(1)]; return !!a && a.includes(key); };
const matches = (key, want) => want[0] === '#' ? inGroup(key, want) : key === want;
const GROUPN = { '#wood': 'any wood', '#stone': 'any stone', '#gem': 'any gem', '#wire': 'any wire', '#fruit': 'any fruit', '#meat': 'any meat', '#fish': 'any fish', '#flower': 'any flower', '#bar': 'any bar' };
const RBY = {}; RECIPES.forEach((r, i) => { r.i = i; r.in = r.in.map(([k, n]) => [k, n]); (RBY[r.out] = RBY[r.out] || []).push(r); });
const isSolid = id => id !== 0 && BLOCKS[id].solid === 1;
