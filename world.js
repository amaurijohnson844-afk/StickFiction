'use strict';
/* The world: endless in both directions, generated on demand from one random seed.
   Every tile is a pure function of (seed, x, y), so nothing is stored except what players change. */

const B_ = k => BLOCK[k].id, W_ = k => WALL[k] ? WALL[k].id : 0;
const CELL = 300, DEEP = 300, CORE = 436;

/* ---------- biomes ---------- */
const BIOME = {
  dawn: { n: 'Dawnmeadow', c: [.52, .5], temp: 0, lvl: 1, soil: 'loam', grass: 'grass_dawn', stone: 'greystone', sub: 'limestone', trees: [['dawnoak', .10]], tuft: 'dawn', td: .5, flowers: ['suncup', 'redwick', 'skybell'], fd: .09, bush: 'sunberry', civ: 'dawnfolk', map: '#83c24c', crit: ['bf_gold', 'bf_azure', 'hopkin', 'snail', 'firefly'] },
  ember: { n: 'Emberwood', c: [.4, .56], temp: -.1, lvl: 2, soil: 'loam', grass: 'grass_ember', stone: 'greystone', sub: 'mossrock', trees: [['emberbirch', .2], ['dawnoak', .03]], tuft: 'ember', td: .45, flowers: ['emberlily', 'cobaltthistle'], fd: .06, bush: 'glowplum', civ: 'emberkin', map: '#dd8f3c', crit: ['bf_ember', 'ladybit', 'firefly'], boss: 'thornmother' },
  petal: { n: 'Petalgrove', c: [.55, .62], temp: 0, lvl: 2, soil: 'loam', grass: 'grass_petal', stone: 'limestone', sub: 'marblite', trees: [['petalwood', .15]], tuft: 'petal', td: .5, flowers: ['blushpetal', 'violetrope'], fd: .12, bush: 'petalpeach', civ: 'petalcourt', map: '#f3a3bf', crit: ['bf_rose', 'firefly', 'snail'] },
  tangle: { n: 'Tanglemire', c: [.72, .9], temp: .45, lvl: 3, soil: 'mire', grass: 'grass_tangle', stone: 'mossrock', sub: 'mudstone', trees: [['tanglewood', .17]], tuft: 'tangle', td: .75, flowers: ['mintcurl', 'violetrope'], fd: .06, bush: 'tanglefruit', civ: 'rootbound', map: '#3cab52', crit: ['bf_jade', 'mirehop', 'firefly'], vines: 1 },
  beach: { n: 'Mirrorsea', c: [.62, .8], temp: .2, lvl: 3, soil: 'whitesand', grass: null, stone: 'limestone', sub: 'coralrock', trees: [['sunpalm', .1]], tuft: 'sand', td: .12, flowers: [], fd: 0, bush: 'corallime', civ: 'tidesingers', map: '#4fb0e8', crit: ['hopkin', 'snail'], boss: 'maw' },
  sand: { n: 'Sunscar Dunes', c: [.95, .12], temp: 1, lvl: 4, soil: 'sunsand', grass: null, stone: 'sandstone', sub: 'redrock', trees: [['sunpalm', .025]], tuft: 'sand', td: .1, flowers: [], fd: 0, bush: 'dunefig', civ: 'sunkeepers', map: '#eac97e', crit: ['dunehop'], cactus: .06, boss: 'wyrm' },
  frost: { n: 'Paleveil', c: [.06, .5], temp: -1, lvl: 4, soil: 'powder', under: 'loam', grass: 'powder', stone: 'frostrock', sub: 'glacier', trees: [['frostpine', .17]], tuft: 'frost', td: .2, flowers: ['bonebloom'], fd: .03, bush: 'frostmelon', civ: 'nivari', map: '#e6f1fb', crit: ['snowhop', 'bf_snow'], boss: 'rimeheart' },
  rust: { n: 'Rustlands', c: [.7, .24], temp: .4, lvl: 6, soil: 'silt', grass: 'grass_rust', stone: 'rustrock', sub: 'basalt', trees: [['rustbark', .08]], tuft: 'rust', td: .3, flowers: ['limespike'], fd: .04, bush: 'voltberry', civ: 'gearwrights', map: '#c39246', crit: ['tick', 'sparkfly'], boss: 'foreman' },
  prism: { n: 'Prism Fields', c: [.35, .35], temp: -.2, lvl: 7, soil: 'prismsoil', grass: 'grass_prism', stone: 'prismrock', sub: 'moonstone', trees: [['prismwood', .1]], tuft: 'prism', td: .45, flowers: ['tealstar'], fd: .08, bush: 'prismapple', civ: 'facetine', map: '#86e0d4', crit: ['bf_prism', 'gembug'], crystals: 1 },
  char: { n: 'Cinderlands', c: [.99, .3], temp: 1, lvl: 8, soil: 'ashsoil', grass: 'grass_char', stone: 'cinderrock', sub: 'basalt', trees: [['charwood', .09]], tuft: 'char', td: .3, flowers: ['inkroot'], fd: .04, bush: 'emberpear', civ: 'cinderborn', map: '#a8503c', crit: ['emberfly', 'magmasnail'], boss: 'cinderwing' },
  /* below and above */
  under: { n: 'The Undermines', temp: 0, lvl: 3, map: '#8b9099', crit: ['gembug'] }, glimmer: { n: 'Glimmerdeep', temp: 0, lvl: 5, map: '#41dccf', crit: ['gembug', 'firefly'], boss: 'sporequeen', civ: 'glimmerkin', bush: 'duskcherry' },
  crystal: { n: 'Shardhollows', temp: -.1, lvl: 6, map: '#a987d6', crit: ['gembug'] }, magma: { n: 'The Slowburn', temp: .9, lvl: 8, map: '#ff7a2a', crit: ['magmasnail', 'emberfly'] }, hollow: { n: 'The Hollow', temp: 0, lvl: 11, map: '#4b3b66', crit: ['voidfly'] },
  sky: { n: 'Skyreach', temp: -.3, lvl: 7, map: '#c3d3ea', crit: ['bf_azure'], civ: 'aetherians', bush: 'skygrape' },
};
for (const k in BIOME) { const b = BIOME[k]; b.k = k; if (b.soil) { b.soilI = B_(b.soil); b.underI = B_(b.under || b.soil); b.grassI = b.grass ? B_(b.grass) : b.soilI; b.stoneI = B_(b.stone); b.subI = B_(b.sub); b.wallS = W_(b.under || b.soil) || W_('loam'); b.wallR = W_(b.stone); if (['sand', 'beach'].includes(k)) b.wallS = b.wallR; } }
const SURFACE = ['ember', 'petal', 'tangle', 'beach', 'sand', 'frost', 'rust', 'prism', 'char'];
/* Generation 2: the seed also picks the land you wake up in, how the hills roll, how thick the woods are and how hollow the ground is.
   Worlds saved before that are generation 1. They always began in the meadow and keep their land tile for tile. */
const GEN = 2, STARTS = ['dawn', 'ember', 'petal', 'tangle', 'beach', 'sand', 'frost'];
const homeOf = s => STARTS[Math.floor(Rng(ihash(5, 71, s >>> 0))() * STARTS.length)];
/* a new random seed that also begins somewhere other than your last three worlds did */
const lastStarts = () => { const L = Store.get('starts', []); return Array.isArray(L) ? L.slice(0, 3) : []; };
function freshSeed() { const L = lastStarts(); let s = newSeed(); for (let k = 0; k < 90 && L.includes(homeOf(s)); k++) s = newSeed(); return s; }

/* ---------- civilizations: look, home and materials ---------- */
const CIVS = {
  dawnfolk: { n: 'Dawnfolk', biome: 'dawn', c1: '#ffcf5a', c2: '#ff7a4a', post: 'log_dawnoak', floor: 'plank_dawnoak', roof: 'roof_ember', bg: 'plaster_bone', win: 'glass_amber', set: 'dawnoak', shape: 'gable', path: 'brick_limestone', ban: 'amber', hat: 'straw', like: 'Farmers and beacon-keepers. Quick to feed you.', want: ['sunwheat', 'sunberry', 'plank_dawnoak'], give: ['seed_sunwheat', 'bread', 'seed_rootwick', 'banner_amber', 'sunberry_pie'], sig: 'relic_lantern', a: ['Wick', 'Dawn', 'Barley', 'Sun', 'Hearth'], z: ['ford', 'stead', 'bury', 'field'] },
  emberkin: { n: 'Emberkin', biome: 'ember', c1: '#ff9a4a', c2: '#a83a2a', post: 'log_emberbirch', floor: 'beam_emberbirch', roof: 'shingle_rustbark', bg: 'beam_dawnoak', win: 'glass_gold', set: 'emberbirch', shape: 'steep', path: 'brick_mossrock', ban: 'ember', hat: 'feather', like: 'Hunters of the falling woods. They read leaves like letters.', want: ['tusk', 'glowplum', 'leather'], give: ['tusker_roast', 'spear_ferrox', 'glowplum_tart', 'banner_ember'], sig: 'relic_quiver', a: ['Russet', 'Fall', 'Copper', 'Kindle'], z: ['wood', 'glen', 'hollow', 'march'] },
  petalcourt: { n: 'Petalcourt', biome: 'petal', c1: '#ff9fc2', c2: '#e0264b', post: 'log_petalwood', floor: 'parquet_petalwood', roof: 'roof_crimson', bg: 'plaster_blush', win: 'glass_bone', set: 'petalwood', shape: 'pagoda', path: 'tile_marblite', ban: 'rose', hat: 'cone', like: 'Duellists and poets, usually both before breakfast.', want: ['flower_blushpetal', 'petalpeach', 'silk'], give: ['tea', 'petalpeach_pie', 'sword_solite', 'banner_rose'], sig: 'relic_fan', a: ['Blossom', 'Rose', 'Petal', 'Silk'], z: ['court', 'gate', 'terrace', 'spire'] },
  rootbound: { n: 'Rootbound', biome: 'tangle', c1: '#6fe06a', c2: '#a86a3a', post: 'log_tanglewood', floor: 'plank_tanglewood', roof: 'leaves_tanglewood', bg: 'plank_tanglewood', win: 'glass_lime', set: 'tanglewood', shape: 'canopy', path: 'brick_mossrock', ban: 'leaf', hat: 'leaf', like: 'They grow their houses. Ask before you lean on anything.', want: ['thornvine', 'tanglefruit', 'mirecabbage'], give: ['pot_regrowth_1', 'thornvine', 'tanglefruit_juice', 'banner_leaf'], sig: 'relic_seed', a: ['Moss', 'Root', 'Vine', 'Tangle'], z: ['nest', 'bough', 'knot', 'rest'] },
  tidesingers: { n: 'Tidesingers', biome: 'beach', c1: '#4fc8ff', c2: '#ffe0c0', post: 'log_sunpalm', floor: 'plank_sunpalm', roof: 'thatch', bg: 'plank_sunpalm', win: 'glass_cyan', set: 'sunpalm', shape: 'stilts', path: 'brick_coralrock', ban: 'cyan', hat: 'shell', like: 'Sailors who tune their houses to the wind.', want: ['coralperch', 'pearl', 'corallime'], give: ['coralperch_roll', 'pot_gills_1', 'pearl', 'banner_cyan'], sig: 'relic_conch', a: ['Tide', 'Pearl', 'Drift', 'Coral'], z: ['port', 'quay', 'sound', 'reach'] },
  sunkeepers: { n: 'Sunkeepers', biome: 'sand', c1: '#ffd23f', c2: '#3f7dff', post: 'pillar_sandstone', floor: 'polish_sandstone', roof: 'tile_solite', bg: 'brick_sandstone', win: 'glass_azure', set: 'sandstone', shape: 'dome', path: 'mosaic_sandstone', ban: 'gold', hat: 'turban', like: 'Astronomers. They remember what the sun used to look like.', want: ['carapace', 'dunefig', 'sunstone'], give: ['pot_heatward_1', 'duneclaw_skewer', 'sunstone', 'banner_gold'], sig: 'relic_astrolabe', a: ['Sol', 'Gild', 'Noon', 'Amber'], z: ['rah', 'keep', 'helion', 'spire'] },
  nivari: { n: 'Nivari', biome: 'frost', c1: '#9fe8ff', c2: '#ff9a4a', post: 'log_frostpine', floor: 'plank_frostpine', roof: 'polish_glacier', bg: 'plank_frostpine', win: 'glass_sky', set: 'frostpine', shape: 'steep', path: 'brick_frostrock', ban: 'sky', hat: 'fur', like: 'Lantern-makers. One light means home.', want: ['frostfur', 'frostmelon', 'embercoal'], give: ['cocoa', 'pot_coldward_1', 'frostfur', 'banner_sky'], sig: 'relic_lamp', a: ['Rime', 'Pale', 'Lantern', 'Snow'], z: ['holm', 'vik', 'rest', 'fell'] },
  gearwrights: { n: 'Gearwrights', biome: 'rust', c1: '#ffb03a', c2: '#4fe0d8', post: 'cracked_ferrox', floor: 'polish_ferrox', roof: 'cracked_cuprel', bg: 'brick_rustrock', win: 'glass_teal', set: 'cuprel', shape: 'factory', path: 'tile_basalt', ban: 'teal', hat: 'goggles', like: 'If it moves, they built it. If it stopped, they are building it again.', want: ['scrap', 'circuit', 'voltberry'], give: ['circuit', 'gun_blaster_2', 'gear_ferrox', 'banner_teal'], sig: 'relic_cog', a: ['Cog', 'Bolt', 'Rust', 'Piston'], z: ['works', 'yard', 'ton', 'junction'] },
  facetine: { n: 'Facetine', biome: 'prism', c1: '#df9bff', c2: '#7fffe0', post: 'pillar_prismrock', floor: 'polish_moonstone', roof: 'polish_prismite', bg: 'tile_moonstone', win: 'glass_violet', set: 'prismite', shape: 'spire', path: 'mosaic_prismrock', ban: 'violet', hat: 'gem', like: 'They speak in refractions. Mostly compliments.', want: ['prismshard', 'prismapple', 'duskpearl'], give: ['prismshard', 'prismapple_candy', 'dust_duskpearl', 'banner_violet'], sig: 'relic_prism', a: ['Facet', 'Prism', 'Lumen', 'Glass'], z: ['reach', 'hall', 'edge', 'vale'] },
  cinderborn: { n: 'Cinderborn', biome: 'char', c1: '#ff6a2e', c2: '#ffd24a', post: 'pillar_basalt', floor: 'brick_cinderrock', roof: 'brick_nightglass', bg: 'brick_basalt', win: 'glass_scarlet', set: 'ferrox', shape: 'fort', path: 'cracked_basalt', ban: 'scarlet', hat: 'horn', like: 'Smiths who bake bread on a volcano. Stand back.', want: ['emberscale', 'emberpear', 'embercoal'], give: ['drakecut_stew', 'bar_ferrox', 'emberpear_jam', 'banner_scarlet'], sig: 'relic_brand', a: ['Cinder', 'Ash', 'Forge', 'Slag'], z: ['hold', 'gard', 'pit', 'crown'] },
  aetherians: { n: 'Aetherians', biome: 'sky', c1: '#cfe0ff', c2: '#ffd86a', post: 'pillar_marblite', floor: 'polish_marblite', roof: 'tile_solite', bg: 'brick_skystone', win: 'glass_sky', set: 'marblite', shape: 'temple', path: 'tile_marblite', ban: 'bone', hat: 'halo', like: 'They did not climb up here. The ground left.', want: ['feather', 'skygrape', 'stardust'], give: ['windsilk', 'pot_feather_1', 'skygrape_tart', 'banner_bone'], sig: 'relic_wing', a: ['Aether', 'Halo', 'Zephyr', 'Cirrus'], z: ['mere', 'rest', 'anchorage', 'deck'] },
  glimmerkin: { n: 'Glimmerkin', biome: 'glimmer', c1: '#46f0e0', c2: '#c08bff', post: 'log_glowcap', floor: 'plank_glowcap', roof: 'plaster_teal', bg: 'plank_glowcap', win: 'glass_mint', set: 'glowcap', shape: 'cap', path: 'brick_moonstone', ban: 'mint', hat: 'cap', like: 'They have never seen the sun and are very polite about it.', want: ['sporesac', 'duskcherry', 'gloomcap'], give: ['pot_nightlight_1', 'gloomcap', 'duskcherry_pie', 'banner_mint'], sig: 'relic_spore', a: ['Glim', 'Spore', 'Under', 'Dim'], z: ['cap', 'dell', 'burrow', 'hush'] },
};
const CIV_KEYS = Object.keys(CIVS);
const RELICS = [['relic_lantern', 'Dawnfolk lantern', 'coilheart', '#ffcf5a', { hp: 40, light: 1 }, '+40 max health and a warm glow.'], ['relic_quiver', 'Emberkin charm', 'fang', '#ff9a4a', { crit: 12, dmg: 6 }, '+12% critical chance, +6% damage.'], ['relic_fan', 'Petalcourt fan', 'feather', '#ff9fc2', { aspd: 14, speed: 6 }, '+14% attack speed, +6% move speed.'], ['relic_seed', 'Rootbound seed', 'glob', '#6fe06a', { regen: 1.6 }, '+1.6 health per second.'], ['relic_conch', 'Tidesinger conch', 'orb', '#4fc8ff', { gills: 1, ereg: 20 }, 'Breathe underwater. +20% energy recovery.'], ['relic_astrolabe', 'Sunkeeper astrolabe', 'gear', '#ffd23f', { compass: 1, dmg: 10 }, '+10% damage. Points at sun shrines.'], ['relic_lamp', 'Nivari lamp', 'core', '#9fe8ff', { def: 14, warm: 1 }, '+14 defence. The cold cannot reach you.'], ['relic_cog', 'Gearwright cog', 'gear', '#ffb03a', { cool: 30, mine: 15 }, '+30% gun recharge, +15% mining speed.'], ['relic_prism', 'Facetine prism', 'gem', '#df9bff', { crit: 8, energy: 30 }, '+8% critical chance, +30 max energy.'], ['relic_brand', 'Cinderborn brand', 'coal', '#ff6a2e', { lava: 1, dmg: 8 }, '+8% damage. Walk in magma.'], ['relic_wing', 'Aetherian wing', 'feather', '#cfe0ff', { djump: 1, fuel: 25 }, 'Jump again in mid-air. +25% jetpack fuel.'], ['relic_spore', 'Glimmerkin spore', 'orb', '#46f0e0', { light: 1, luck: 20 }, 'You glow brighter. Better drops.']];
for (const [k, n, i, c, s, d] of RELICS) addItem(k, n, 'acc', { stats: s, desc: d + ' Given only to an ally.', stack: 1, rar: 4, icon: [i, c, '#c9a24a'] });
for (const k of Object.keys(GRASS)) rec('grass_' + k, 2, 'hand', `${GRASS[k][1]}:2 fiber:1`);
for (const s of ['loam', 'mire', 'sporesoil', 'prismsoil', 'ashsoil', 'powder', 'cloud']) rec('w_' + s, 4, 'hand', s + ':1');

/* ---------- blueprints: hand-shaped structures stamped over the terrain ---------- */
class Blue {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; this.f = new Int16Array(w * h).fill(-1); this.b = new Int16Array(w * h).fill(-1); this.m = new Uint8Array(w * h); this.l = new Int16Array(w * h).fill(-1); this.npcs = []; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, k, m = 0) { if (this.in(x, y)) { const i = y * this.w + x; this.f[i] = typeof k === 'number' ? k : B_(k); this.m[i] = m; } }
  get(x, y) { return this.in(x, y) ? this.f[y * this.w + x] : -1; }
  wall(x, y, k) { if (this.in(x, y)) this.b[y * this.w + x] = typeof k === 'number' ? k : W_(k); }
  rect(x, y, w, h, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, k); }
  wrect(x, y, w, h, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.wall(x + i, y + j, k); }
  clear(x, y, w, h, walls) { this.rect(x, y, w, h, 0); if (walls) this.wrect(x, y, w, h, 0); }
  /* top-left anchored; refuses to overlap anything solid */
  furn(x, y, k) { const b = BLOCK[k]; if (!b) return false; const w = b.fw || 1, h = b.fh || 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!this.in(x + i, y + j) || this.get(x + i, y + j) > 0) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, b.id, j * w + i); return true; }
  stand(x, floorY, k) { const b = BLOCK[k]; return this.furn(x, floorY - (b.fh || 1), k); }
  water(x, y, w, h, type = 0) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.in(x + i, y + j)) { this.set(x + i, y + j, 0); this.l[(y + j) * this.w + x + i] = type << 4 | 8; } }
}

/* more roofs, for the peoples below the ground and above the sky (nations.js and space.js fill it) */
const roofs = {};
/* A house in a civilization's own style. gy is the ground row, x the left wall. Returns nothing; writes into bp. */
function house(bp, x, gy, w, n, C, r, o = {}) {
  const fh = 5; let base = gy; const S = C.shape;
  if (S === 'stilts' || S === 'canopy') { const up = S === 'canopy' ? r.int(5, 8) : 4; base = gy - up; for (const px of S === 'canopy' ? [x + (w >> 1), x + (w >> 1) + 1] : [x, x + (w >> 1), x + w - 1]) for (let y = base; y <= gy + 1; y++) bp.set(px, y, C.post); for (let y = base; y < gy; y++) bp.set(x + 1, y, 'ladder'); }
  const top = base - n * fh, lit = o.lit !== false;
  bp.rect(x, top, w, n * fh, 0); bp.wrect(x + 1, top, w - 2, n * fh, C.bg);
  for (let k = 0; k <= n; k++) { const y = base - k * fh; for (let i = 0; i < w; i++) if (!(S === 'stilts' || S === 'canopy') || k > 0 || i !== 1) bp.set(x + i, y, C.floor); else bp.set(x + i, y, 'platform_' + C.set); if (k > 0 && k < n) { const g = (k & 1) ? x + 2 : x + w - 5; for (let i = 0; i < 3; i++) bp.set(g + i, y, 'platform_' + C.set); } }
  for (let y = top; y < base; y++) { bp.set(x, y, C.post); bp.set(x + w - 1, y, C.post); }
  /* windows */
  for (let k = 0; k < n; k++) for (let i = 3; i < w - 3; i += 4) { bp.wrect(x + i, base - k * fh - 4, 2, 2, C.win); }
  /* doors */
  const both = r.chance(.6) || o.both; if (both || r.chance(.5)) { bp.rect(x, base - 3, 1, 3, 0); bp.furn(x, base - 3, 'door_' + C.set); } if (both || bp.get(x, base - 1) !== B_('door_' + C.set)) { bp.rect(x + w - 1, base - 3, 1, 3, 0); bp.furn(x + w - 1, base - 3, 'door_' + C.set); }
  /* rooms */
  const s = C.set, plans = { bed: ['bed_' + s, 'lamp_' + s, 'cabinet_' + s], kitchen: ['st_pot', 'table_' + s, 'chair_' + s, 'shelf_' + s], study: ['shelf_' + s, 'desk_' + s, 'clock_' + s, 'chair_' + s], smith: ['st_forge', 'st_kiln', 'chest_' + s], shop: ['chest_' + s, 'shelf_' + s, 'table_' + s], hall: ['sofa_' + s, 'clock_' + s, 'planter_' + s, 'candles_' + s], craft: ['st_bench', 'st_loom', 'st_dye'], brew: ['st_brew', 'shelf_' + s, 'chair_' + s] };
  const kinds = o.rooms || r.shuffle(Object.keys(plans));
  for (let k = 0; k < n; k++) { const fy = base - k * fh; let cx = x + 2; const list = plans[kinds[k % kinds.length]]; for (const f of list) { const b = BLOCK[f]; if (cx + b.fw > x + w - 2) continue; if (bp.stand(cx, fy, f)) cx += b.fw + (r.chance(.4) ? 1 : 0); } if (lit) bp.furn(x + (w >> 1), fy - fh + 1, 'lantern_' + s); if (r.chance(.45)) bp.furn(x + w - 3, fy - fh + 1, 'banner_' + C.ban); }
  /* roofs */
  const R = C.roof, cx = x + (w - 1) / 2;
  if (S === 'pod' || S === 'hall' || S === 'slag' || S === 'geode' || S === 'obelisk') return roofs[S](bp, x, top, base, w, n, C, r, Math.round(cx));
  if (S === 'gable' || S === 'steep' || S === 'spire' || S === 'stilts') {
    const st = S === 'spire' ? 3 : S === 'steep' ? 2 : 1; let y = top - 1; for (let i = 0; x - 1 + i <= x + w - i; i++) for (let k = 0; k < st; k++, y--) { const a = x - 1 + i, b = x + w - i; if (b - a < 4) bp.rect(a, y, b - a + 1, 1, R); else { bp.rect(a, y, 2, 1, R); bp.rect(b - 1, y, 2, 1, R); bp.rect(a + 2, y, b - a - 3, 1, 0); bp.wrect(a + 1, y, b - a - 1, 1, C.bg); } }
    bp.set(x - 2, top - 1, R); bp.set(x + w + 1, top - 1, R); if (S === 'spire') bp.furn(Math.round(cx), y, 'crystal_duskpearl'); if (S === 'gable' && r.chance(.7)) { bp.rect(x + w - 3, top - 5, 2, 4, C.path); }
  } else if (S === 'dome' || S === 'cap') {
    const rad = w / 2 + (S === 'cap' ? 2.5 : .5), hh = S === 'cap' ? .62 : .8; for (let i = Math.floor(-rad); i <= Math.ceil(rad); i++) { const h = Math.sqrt(Math.max(0, rad * rad - i * i)) * hh; for (let j = 0; j <= h; j++) { const X = Math.round(cx + i), Y = top - 1 - j, edge = h - j < 2 || S === 'cap'; if (edge) bp.set(X, Y, S === 'cap' && (X * 7 + Y * 5) % 11 === 0 ? 'lamp_mint' : R); else { bp.set(X, Y, 0); bp.wall(X, Y, C.bg); } } }
    if (S === 'dome') bp.rect(Math.round(cx), top - 3 - Math.floor(rad * hh), 1, 3, 'pillar_solite');
  } else if (S === 'pagoda') {
    let a = x - 3, b = x + w + 2, y = top - 1; for (let t = 0; t < 2; t++) { bp.rect(a, y, b - a + 1, 1, R); bp.set(a - 1, y - 1, R); bp.set(b + 1, y - 1, R); bp.set(a, y - 1, R); bp.set(b, y - 1, R); bp.rect(a + 3, y - 1, b - a - 5, 1, R); if (t === 0) { bp.wrect(a + 5, y - 4, b - a - 9, 3, C.bg); bp.rect(a + 5, y - 4, 1, 3, C.post); bp.rect(b - 5, y - 4, 1, 3, C.post); bp.furn(Math.round(cx), y - 4, 'lantern_' + s); } a += 3; b -= 3; y -= 5; } bp.rect(Math.round(cx), y + 1, 1, 3, 'pillar_solite');
  } else if (S === 'canopy') {
    for (const [ox, oy, q] of [[-3, 0, 4], [w + 2, 0, 4], [w * .5, -3, 6], [w * .2, -2, 5], [w * .8, -2, 5]]) for (let j = -q; j <= q; j++) for (let i = -q - 1; i <= q + 1; i++) if (i * i * .75 + j * j < q * q * .8) { const X = Math.round(x + ox + i), Y = Math.round(top - 1 + oy + j); if (Y < top && bp.get(X, Y) < 1) bp.set(X, Y, R); }
  } else if (S === 'factory') {
    bp.rect(x - 1, top - 1, w + 2, 1, R); for (let i = 0; i < w; i += 3) bp.set(x + i, top - 2, R); const px = x + (r.chance(.5) ? 2 : w - 4); bp.rect(px, top - 8, 2, 7, 'pillar_cuprel'); bp.rect(px - 1, top - 9, 4, 1, 'cracked_cuprel'); const col = r.pick(['teal', 'amber', 'magenta', 'lime']); for (let i = 2; i < w - 2; i++) if (bp.get(x + i, top - 3) < 1 && (i < px - x - 1 || i > px - x + 2)) bp.set(x + i, top - 3, 'neon_' + col);
  } else if (S === 'fort') {
    bp.rect(x - 1, top - 1, w + 2, 2, R); for (let i = -1; i <= w; i += 2) { bp.set(x + i, top - 2, R); if (i % 4 === 1) bp.set(x + i, top - 3, R); } bp.furn(x + 1, top - 2, 'wick_plain'); bp.furn(x + w - 2, top - 2, 'wick_plain');
  } else if (S === 'temple') {
    bp.rect(x - 2, top - 1, w + 4, 1, C.floor); for (let i = 0; x - 1 + i * 2 <= x + w - i * 2; i++) bp.rect(x - 1 + i * 2, top - 2 - i, w + 2 - i * 4, 1, R); for (const px of [x - 2, x + w + 1]) for (let y = top; y < base; y++) bp.set(px, y, C.post);
  }
}

/* ---------- the world ---------- */
/* chunks near the ground keep the key they are saved under; space above them goes on with its own */
const ck = (cx, cy) => cy >= -2048 && cy < 2048 ? (cx + 1048576) * 4096 + (cy + 2048) : 8589934592 + (cx + 1048576) * 2097152 + (cy + 1048576);
const tk = (x, y) => (x + 33554432) * 67108864 + (y + 33554432);
const unTk = k => { const y = k % 67108864; return [(k - y) / 67108864 - 33554432, y - 33554432]; };
/* a room is remembered by its first tile, written the way it always was */
const roomKey = k => { const [x, y] = unTk(k); return y >= -32768 && y < 32768 ? (x + 33554432) * 65536 + (y + 32768) : k + 4503599627370496; };

class Chunk {
  constructor(cx, cy) { this.cx = cx; this.cy = cy; this.fg = new Uint16Array(1024); this.bg = new Uint16Array(1024); this.lq = new Uint8Array(1024); this.meta = new Uint8Array(1024); this.dirty = null; this.full = true; this.objs = null; this.canvas = null; this.glow = null; this.seen = 0; this.mini = null; }
}

class World {
  constructor(o) {
    Object.assign(this, { id: uid(), name: 'New world', seed: newSeed(), mode: 'survival', diff: 1, time: 7.2, day: 1, played: 0, created: Date.now(), gen: 1 }, o);
    this.s = this.seed >>> 0; const n = this.gen > 1 && !this.menu, r = Rng(ihash(6, 72, this.s)); this.home = n ? homeOf(this.s) : 'dawn'; this.tall = n ? r.f(.5, 1.7) : 1; this.wide = n ? clamp(this.tall * r.f(.75, 1.15), .7, 1.6) : 1; this.holes = n ? r.f(.85, 1.35) : 1; this.woods = n ? r.f(.65, 1.7) : 1; this.chunks = new Map(); this.edits = new Map(); this.te = new Map(); this.colC = new Map(); this.veins = new Map(); this.active = new Set(); this.feat = new Map(); this.right = []; this.left = []; this.last = null; this.explored = this.explored || new Set();
    this.host = true; this.onEdit = null;
  }
  /* ----- biome layout along x ----- */
  bound(i) { return Math.round((i - .5) * CELL + (h01(i, 11, this.s) - .5) * 110); }
  cellAt(x) { let i = Math.floor(x / CELL + .5); if (x < this.bound(i)) i--; else if (x >= this.bound(i + 1)) i++; return i; }
  biomeOf(i) {
    if (this.menu) return this.menu; if (i === 0) return this.home;
    const arr = i > 0 ? this.right : this.left, n = Math.abs(i) - 1;
    while (arr.length <= n) {
      const r = Rng(ihash(arr.length, i > 0 ? 1 : 2, this.s)); const n2 = this.gen > 1; let last = arr.length ? arr[arr.length - 1] : this.home; const deck = SURFACE.concat(arr.length || n2 ? ['dawn'] : []); if (n2 && !arr.length) deck.splice(deck.indexOf(this.home), 1);
      if (!arr.length && i < 0) { const f = this.biomeOf(1); deck.splice(deck.indexOf(f), 1); deck.push(f); }
      while (deck.length) { let best = 0, bs = 1e9; deck.forEach((k, q) => { const a = BIOME[k].c, b = BIOME[last].c, sc = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) * .7 + r() * (n2 ? .7 : .42) + (!arr.length && i < 0 && q === deck.length - 1 ? 1 : 0) + (k === last ? 5 : 0); if (sc < bs) { bs = sc; best = q; } }); last = deck.splice(best, 1)[0]; arr.push(last); }
    }
    return arr[n];
  }
  natH(b, x, i) {
    if (this.gen < 2 || b === 'char') return this.landH(b, x, i);
    if (b === 'beach') { const h = this.landH(b, x, i); return i ? h : lerp(SEA - 6 + fbm1(x / 20, this.s + 21, 2) * 3, h, smooth((Math.abs(x) - 30) / 34)); } /* waking up at the sea means waking up on an island */
    const h = this.landH(b, x / this.wide, i); return h * (h < 0 ? this.tall : Math.min(this.tall, 1.2));
  }
  landH(b, x, i) {
    const s = this.s; let h;
    switch (b) {
      case 'ember': h = fbm1(x / 62, s + 1, 3) * 13 + noise1(x / 9, s + 2) * 1.2; break;
      case 'petal': h = -2 + fbm1(x / 80, s + 3, 3) * 15 + noise1(x / 14, s + 4) * 1.4; break;
      case 'tangle': h = 4 + fbm1(x / 44, s + 5, 3) * 9 + noise1(x / 8, s + 6); break;
      case 'sand': { const d = x / 46 + noise1(x / 90, s + 7); h = -1 - Math.pow(Math.abs(Math.sin(d * 1.6)), 1.6) * 11 + fbm1(x / 120, s + 8, 2) * 6; break; }
      case 'frost': h = -8 - (1 - Math.abs(fbm1(x / 85, s + 9, 3)) * 1.6) * 30 + fbm1(x / 24, s + 10, 2) * 6 + 14; break;
      case 'rust': { const f = fbm1(x / 58, s + 12, 2) * 2.4, q = Math.floor(f); h = -4 + (q + smooth((f - q) * 5 - 2)) * 8 + noise1(x / 11, s + 13) * .8; break; }
      case 'prism': h = -3 + fbm1(x / 54, s + 14, 3) * 12 - Math.pow(Math.abs(noise1(x / 13, s + 15)), 3) * 11; break;
      case 'char': { const m = (this.bound(i) + this.bound(i + 1)) / 2, d = Math.abs(x - m); h = -4 + fbm1(x / 40, s + 16, 3) * 8 + noise1(x / 6, s + 17) * 1.4; if (d < 82) h -= Math.pow(1 - d / 82, 1.25) * 62; if (d < 9) h = -4 - Math.pow(1 - 9 / 82, 1.25) * 62 + 13; break; }
      case 'beach': { const d = Math.min(x - this.bound(i), this.bound(i + 1) - x); h = SEA - 4 + smooth((d - 22) / 70) * 44 + fbm1(x / 30, s + 18, 2) * 4 * smooth(d / 40); break; }
      default: h = fbm1(x / 72, s + 19, 3) * 11 + noise1(x / 16, s + 20) * 1.2 + (i === 0 ? -1 : 1);
    }
    return h;
  }
  rawH(x) {
    if (this.menuH) return this.menuH(x);
    const i = this.cellAt(x), b = this.biomeOf(i), a = this.bound(i), z = this.bound(i + 1), w = 26; let h = this.natH(b, x, i);
    if (x - a < w) h = lerp(this.natH(this.biomeOf(i - 1), x, i - 1), h, smooth((x - a + w) / (2 * w))); else if (z - x < w) h = lerp(h, this.natH(this.biomeOf(i + 1), x, i + 1), smooth((x - z + w) / (2 * w)));
    return h;
  }
  villageOf(i) {
    const k = 'v' + i; if (this.feat.has(k)) return this.feat.get(k); this.feat.set(k, null);
    if (this.menu) return null; const r = Rng(ihash(i, 77, this.s)), bio = this.biomeOf(i), a = this.bound(i), z = this.bound(i + 1);
    if (i !== 0 && Math.abs(i) > 1 && r() > .82) return null;
    const w = r.int(i === 0 ? 66 : 78, i === 0 ? 74 : 104); let c = i === 0 ? (r.chance(.5) ? 1 : -1) * r.int(78, 92) : Math.round(lerp(a, z, bio === 'char' ? (r.chance(.5) ? .2 : .8) : r.f(.35, .65)));
    if (bio === 'beach') c = r.chance(.5) ? a + 20 : z - 20;
    let y = Math.round(this.rawH(c)); y = Math.min(y, SEA - 3);
    const civ = BIOME[bio].civ, v = { i, k: 'v' + i, x0: c - (w >> 1), x1: c + (w >> 1), y, civ, cx: c, seed: ihash(i, 78, this.s) }; v.name = this.townName(civ, v.seed); this.feat.set(k, v); return v;
  }
  townName(civ, s) { const C = CIVS[civ], r = Rng(s); return r.pick(C.a) + r.pick(C.z); }
  col(x) {
    const q = Math.floor(x / 32); let c = this.colC.get(q);
    if (!c) { c = this.makeCols(q); if (this.colC.size > 900) this.colC.clear(); this.colC.set(q, c); }
    return c[x - q * 32];
  }
  makeCols(q) {
    const out = []; for (let k = 0; k < 32; k++) {
      const x = q * 32 + k, i = this.cellAt(x); let h = this.rawH(x), vil = null;
      for (let j = i - 1; j <= i + 1; j++) { const v = this.villageOf(j); if (!v) continue; if (x >= v.x0 && x <= v.x1) { h = v.y; vil = v; } else { const d = x < v.x0 ? v.x0 - x : x - v.x1; const bw = v.big ? 32 : 18; if (d < bw) h = lerp(v.y, h, smooth(d / bw)); } }
      /* let the ground cover change over raggedly at a border */
      const jit = x + noise1(x / 3, this.s + 60) * 7, bi = this.biomeOf(this.cellAt(jit));
      out.push({ x, h: Math.round(h), b: BIOME[bi], bk: bi, i, vil, sd: 5 + Math.round(noise1(x / 9, this.s + 61) * 2) + (bi === 'sand' ? 7 : bi === 'frost' ? 2 : 0) });
    }
    return out;
  }
  surf(x) { return this.col(Math.floor(x)).h; }
  region(x, y, d) { if (y > DEEP) return 'hollow'; if (this.menu || d < 42) return ''; const n = noise2(x / 118, y / 62, this.s + 50); if (n > .34) return 'glimmer'; if (n < -.38) return 'crystal'; return y > 190 ? 'magma' : ''; }
  cave(x, y, c) {
    const d = y - c.h; if (d < 2 || this.menu) return false; if (y > CORE - 2) return false; if ((c.bk === 'beach' || c.h > SEA) && d < 14) return false; if (c.vil && d < 12) return false;
    const s = this.s, wx = x + noise2(x / 26, y / 26, s + 31) * 7, n = noise2(wx / 36, y / 21, s + 32), t = (.052 + clamp(d, 0, 300) * .00016) * this.holes;
    if (Math.abs(n) < (d < 12 ? (noise1(x / 34, s + 33) > .22 ? t * 1.25 : 0) : t)) return true;
    if (d < 20) return false; const b = fbm2(x / 74, y / 36, s + 34, 2); return b > (y > DEEP ? .2 : .4 - clamp((d - 30) / 900, 0, .14));
  }
  vein(cx, cy) {
    const k = tk(cx, cy); let v = this.veins.get(k); if (v !== undefined) return v; v = null;
    const r = Rng(ihash(cx, cy, this.s + 70)), x = cx * 7 + 3, y = cy * 7 + 3, c = this.col(x), d = y - c.h;
    if (d > 2 && r() < .2 + clamp(d / 1400, 0, .14)) {
      const b = c.bk, reg = this.region(x, y, d), L = []; const add = (o, w) => w > 0 && L.push([o, w]);
      if (y > DEEP) { add('umbrite', 9); add('cindrite', 2); add('duskpearl', 1.5); add('nightonyx', 1.5); add('astralite', 1); }
      else {
        add('embercoal', d < 260 ? 9 : 3); add('cuprel', d < 150 ? 10 : 3); add('ferrox', d > 20 ? 8 : 0);
        if (d > 16) { add('cryon', b === 'frost' ? 9 : 0); add('solite', b === 'sand' ? 9 : 0); add('verdite', b === 'tangle' ? 9 : b === 'petal' ? 4 : 0); add('coralite', b === 'beach' ? 10 : 0); }
        if (d > 34) { add('voltite', b === 'rust' ? 9 : d > 150 ? 2.5 : 0); add('cindrite', b === 'char' ? 8 : y > 200 ? 5 : 0); add('prismite', b === 'prism' || reg === 'crystal' ? 8 : y > 230 ? 1.5 : 0); GEMS.forEach((g, q) => add(g[0], (reg === 'crystal' ? 1.6 : .42) * (q === mod(c.i, 10) ? 3 : 1))); }
      }
      let t = r() * L.reduce((a, e) => a + e[1], 0); for (const e of L) if ((t -= e[1]) <= 0) { v = { id: B_('ore_' + e[0]), x: x + r.f(-1.4, 1.4), y: y + r.f(-1.4, 1.4), r: r.f(1.1, 2.5) }; break; }
    }
    if (this.veins.size > 30000) this.veins.clear(); this.veins.set(k, v); return v;
  }
  /* base terrain: returns fg + 4096*wall. meta for ore = host stone id is packed by the caller */
  base(x, y) {
    const c = this.col(x), d = y - c.h; if (d < 0) return 0;
    const s = this.s, b = c.b; if (y >= CORE) return B_('corewall') + 4096 * W_('nightglass');
    if (this.menu) return (d === 0 ? b.grassI : d < c.sd ? b.underI : b.stoneI) + 4096 * (d < 1 ? 0 : d < c.sd ? b.wallS : b.wallR);
    const reg = this.region(x, y, d); let st, w;
    if (d < c.sd) { st = d === 0 && c.h <= SEA ? b.grassI : d < 3 || !b.under ? b.soilI : b.underI; if (d === 0 && c.h > SEA && b.k !== 'sand' && b.k !== 'beach') st = b.k === 'tangle' ? b.soilI : B_('silt'); w = d < 1 ? 0 : b.wallS; }
    else {
      const p = noise2(x / 17, y / 11, s + 40);
      if (reg === 'hollow') { st = p > .42 ? NATS.nightglass : NATS.hollowstone; w = NATW.hollowstone; }
      else if (reg === 'glimmer') { st = p > -.05 ? NATS.sporesoil : NATS.greystone; w = NATW.sporesoil; }
      else if (reg === 'crystal') { st = p > .3 ? NATS.moonstone : NATS.prismrock; w = NATW.prismrock; }
      else if (d < 74 + noise2(x / 30, y / 30, s + 41) * 16) { st = p > .44 ? b.subI : p < -.5 ? (b.k === 'frost' ? NATS.glacier : NATS.scree) : b.stoneI; w = b.wallR; }
      else if (y > 178 + noise2(x / 30, 0, s + 42) * 14) { st = p > .3 ? NATS.cinderrock : NATS.basalt; w = NATW.basalt; }
      else { st = p > .46 ? NATS.limestone : p < -.46 ? NATS.scree : p < -.38 ? NATS.claybed : NATS.greystone; w = NATW.greystone; }
      const v = this.vein(Math.floor(x / 7), Math.floor(y / 7)); if (v && hyp(x - v.x, y - v.y) + noise2(x * .7, y * .7, s + 71) * .8 < v.r) st = v.id;
    }
    if (d > 26 && noise2(x / 27, y / 19, s + 43) > (reg === 'hollow' ? -.1 : .12)) w = 0;
    if (this.cave(x, y, c)) st = 0;
    else if (st && d > 20) { if (reg === 'glimmer' && this.cave(x, y - 1, c)) st = NATS.grass_glimmer; else if (reg === 'hollow' && st === NATS.hollowstone && noise2(x / 12, y / 12, s + 44) > .05 && this.cave(x, y - 1, c)) st = NATS.grass_hollow; }
    return st + 4096 * w;
  }
  hostStone(x, y) { const c = this.col(x), d = y - c.h, reg = this.region(x, y, d); return reg === 'hollow' ? NATS.hollowstone : reg === 'crystal' ? NATS.prismrock : y > 178 ? NATS.basalt : d < 74 ? c.b.stoneI : NATS.greystone; }

  /* ----- trees ----- */
  treeAt(x) {
    const c = this.col(x); if (c.vil || c.h > SEA - 1 || (this.menu && this.menuNoTree && this.menuNoTree(x))) return null; const L = c.b.trees; if (!L) return null;
    const v = h01(x, 201, this.s); let den = 0; for (const t of L) den += t[1]; den *= .55 + .9 * unlerp(-.5, .5, noise1(x / 24, this.s + 90)); den *= this.woods; if (this.gen > 1 && c.i === 0) den = Math.max(den, Math.abs(x) < 70 ? .13 : .05); /* enough wood to begin with */ if (v > den) return null;
    for (const o of [-3, -2, -1, 1, 2, 3]) if (h01(x + o, 201, this.s) < v) return null;
    if (Math.abs(this.col(x - 1).h - c.h) > 1 || Math.abs(this.col(x + 1).h - c.h) > 1 || Math.abs(x) < 4) return null; if (c.bk === 'beach' && c.h > SEA - 2) return null;
    const m = c.b; if (m.k === 'char') { const mid = (this.bound(c.i) + this.bound(c.i + 1)) / 2; if (Math.abs(x - mid) < 30) return null; }
    let q = v / den * L.reduce((a, t) => a + t[1], 0), wood = L[0][0]; for (const t of L) if ((q -= t[1]) <= 0) { wood = t[0]; break; }
    const tall = { pine: [7, 13], palm: [6, 11], jungle: [10, 17], dead: [4, 8], crystal: [2, 5], mushroom: [5, 10], willow: [8, 12], rust: [6, 10] }[WOOD[wood].tree] || [6, 11];
    return { x, y: c.h - 1, wood, n: tall[0] + Math.floor(h01(x, 203, this.s) * (tall[1] - tall[0] + 1)) };
  }
  putTree(ch, t) {
    const id = B_('trunk_' + t.wood), kind = WOOD[t.wood].tree, X0 = ch.cx * 32, Y0 = ch.cy * 32; if (t.x < X0 || t.x > X0 + 31) return;
    for (let k = 0; k < t.n; k++) { const y = t.y - k; if (y < Y0 || y > Y0 + 31) continue; const i = (y - Y0) * 32 + t.x - X0; if (ch.fg[i] && !BLOCKS[ch.fg[i]].plant) continue; const h = h01(t.x, y, this.s + 5); let v = k === 0 ? 3 : Math.floor(h * 3); if (k > 2 && k < t.n - 2 && (kind === 'round' || kind === 'dead' || kind === 'cherry') && h > .84) v = h > .92 ? 4 : 5; if (k === t.n - 1) v = 8 | (Math.floor(h01(t.x, 9, this.s) * 3) << 4); ch.fg[i] = id; ch.meta[i] = v; }
  }
  /* ----- structures ----- */
  features(x0, y0, x1, y1) {
    if (this.menu) return this.menuFeat ? this.menuFeat(x0, y0, x1, y1) : []; const out = [], sp = [], add = f => { if (f && f.x <= x1 && f.x + f.w > x0 && f.y <= y1 && f.y + f.h > y0) out.push(f); };
    const i0 = this.cellAt(x0 - 70), i1 = this.cellAt(x1 + 70); for (let i = i0; i <= i1; i++) { if (y0 < 90) { add(this.villageBlue(i)); for (const f of this.landmarks(i)) add(f); } const c = this.sporeShrine(i); add(c); if (c) sp.push(c); }
    if (y0 < -30) for (let q = Math.floor((x0 - 60) / 170); q <= Math.floor((x1 + 60) / 170); q++) add(this.island(q));
    if (y1 > 20) for (let q = Math.floor((x0 - 44) / 96); q <= Math.floor((x1 + 44) / 96); q++) for (let p = Math.floor((y0 - 20) / 60); p <= Math.floor((y1 + 20) / 60); p++) { const v = this.vault(q, p); /* no buried room through the shrine in the glowing caves */ if (v && !sp.some(c => v.x < c.sx + 9 && v.x + v.w > c.sx - 12 && v.y < c.sy + 2 && v.y + v.h > c.sy - 8)) add(v); }
    return out;
  }
  cached(k, f) { if (this.feat.has(k)) return this.feat.get(k); this.feat.set(k, null); const v = f(); this.feat.set(k, v); return v; }
  villageBlue(i) {
    const v = this.villageOf(i); if (!v) return null; return this.cached('vb' + i, () => {
      const C = CIVS[v.civ], r = Rng(v.seed + 1), W = v.x1 - v.x0 + 1, gy = 46, bp = new Blue(v.x0, v.y - gy, W, gy + 7); bp.village = v;
      bp.clear(0, 6, W, gy - 6); for (let x = 0; x < W; x++) { bp.set(x, gy, C.path); for (let y = 1; y < 6; y++) bp.set(x, gy + y, C.floor === 'polish_ferrox' ? 'rustrock' : BIOME[C.biome].stone || 'greystone'); }
      const mid = W >> 1; bp.stand(mid - 1, gy, 'civbeacon'); v.bx = v.x0 + mid - 1; v.by = v.y - 5; bp.npcs.push([mid + 4, gy, 'elder']);
      for (const s of [-4, 6]) bp.stand(mid + s, gy, 'lamp_' + C.set);
      const lots = []; let x = 4; while (x < mid - 14) { const w = r.int(9, 13); lots.push([x, w]); x += w + r.int(3, 6); } x = mid + 9; while (x < W - 12) { const w = Math.min(W - 4 - x, r.int(9, 13)); if (w > 8) lots.push([x, w]); x += w + r.int(3, 6); }
      const rooms = r.shuffle([['smith', 'bed'], ['shop', 'bed'], ['kitchen', 'bed', 'study'], ['study', 'brew'], ['hall', 'bed'], ['craft', 'bed'], ['bed', 'kitchen']]), roles = ['smith', 'trader', 'farmer', 'scholar', 'farmer', 'smith', 'child'];
      lots.forEach(([lx, w], k) => { const n = r.int(1, C.shape === 'canopy' || C.shape === 'stilts' ? 2 : 3); house(bp, lx, gy, w, n, C, r, { rooms: rooms[k % rooms.length] }); bp.npcs.push([lx + (w >> 1), C.shape === 'stilts' || C.shape === 'canopy' ? gy : gy, rooms[k % 7][0] === 'smith' ? 'smith' : rooms[k % 7][0] === 'shop' ? 'trader' : roles[(k + 2) % 7]]); });
      if (!bp.npcs.some(n => n[2] === 'trader')) bp.npcs.push([mid - 6, gy, 'trader']);
      for (let q = 1; q < lots.length; q++) { const gx = lots[q - 1][0] + lots[q - 1][1], gap = lots[q][0] - gx; if (gap < 3 || Math.abs(gx - mid) < 9) continue; const k = r.int(0, 3); if (k === 0) bp.stand(gx + 1, gy, 'planter_' + C.set); else if (k === 1) bp.stand(gx + 1, gy, 'bench_' + C.set); else if (k === 2) bp.stand(gx + (gap >> 1), gy, 'lamp_' + C.set); else for (let e = 0; e < gap; e++) { bp.set(gx + e, gy, 'loam'); bp.set(gx + e, gy - 1, B_('crop_' + r.pick(VEGS)[0]), 3); } }
      for (const ex of [1, W - 3]) { for (let y = gy - 6; y < gy; y++) bp.set(ex + (ex === 1 ? 0 : 1), y, C.post); bp.rect(ex, gy - 7, 2, 1, C.roof === 'leaves_tanglewood' ? C.post : C.floor); bp.furn(ex + (ex === 1 ? 1 : 0), gy - 6, 'lantern_' + C.set); bp.npcs.push([ex === 1 ? 3 : W - 4, gy, 'guard']); }
      bp.npcs.push([mid - 8, gy, 'child']); return bp;
    });
  }
  landmarks(i) {
    return this.cached('lm' + i, () => {
      const r = Rng(ihash(i, 91, this.s)), a = this.bound(i), z = this.bound(i + 1), bk = this.biomeOf(i), B = BIOME[bk], v = this.villageOf(i), out = [], mid = (a + z) / 2, free = x => (!v || x < v.x0 - 26 || x > v.x1 + 26) && (bk !== 'char' || Math.abs(x - mid) > 46), spot = (lo, hi) => { for (let t = 0; t < 14; t++) { const x = Math.round(lerp(a, z, r.f(lo, hi))); if (free(x)) return x; } return null; };
      const pad = (x, w, h, floor, extra = 0) => { const y = Math.min(this.surf(x), bk === 'beach' ? SEA - 2 : 999), bp = new Blue(x - (w >> 1), y - h, w, h + 9); bp.clear(0, 0, w, h); for (let q = 0; q < w; q++) for (let e = 0; e < 9 - Math.abs(q - w / 2) * .5; e++) bp.set(q, h + e, e === 0 ? floor : B.stone); return bp; };
      if (B.boss) { let x = v && v.cx - a < (z - a) / 2 ? spot(.68, .9) : spot(.1, .32); if (bk === 'beach') x = v && v.cx - a < (z - a) / 2 ? z - 14 : a + 14; if (bk === 'char') x = v && v.cx - a < (z - a) / 2 ? Math.round(lerp(a, z, .86)) : Math.round(lerp(a, z, .14)); if (x !== null) { const bp = pad(x, 17, 14, 'polish_sandstone'); bp.stand(6, 14, 'shrine'); for (const q of [2, 14]) { for (let y = 8; y < 14; y++) bp.set(q, y, 'pillar_sandstone'); bp.furn(q, 7, 'wick_plain'); } bp.shrine = B.boss; bp.sx = x; bp.sy = bp.y + 14; out.push(bp); } }
      if (Math.abs(i) >= 2 && (Math.abs(i) + (this.s & 1)) % 3 === 0) { let x = spot(.4, .6) || spot(.05, .95); /* if that is where the sun shrine stands, move aside */ const o = out[0]; if (x !== null && o && Math.abs(x - o.sx) < 20) x = [21, -21, 32, -32, 46, -46, 64, -64].map(d => o.sx + d).find(q => q > a + 9 && q < z - 9 && free(q)) || null; if (x !== null) { const bp = pad(x, 15, 14, 'polish_marblite'); bp.stand(6, 14, 'swordstone'); for (const q of [1, 4, 10, 13]) { const h = r.int(4, 9); for (let y = 14 - h; y < 14; y++) bp.set(q, y, 'pillar_marblite'); } bp.sword = 1; bp.sx = x; bp.sy = bp.y + 14; out.push(bp); } }
      const n = r.int(1, 3); for (let q = 0; q < n; q++) { const x = spot(.05, .95); if (x === null || Math.abs(x) < 30 || this.surf(x) > SEA - 1) continue; const w = r.int(8, 12), bp = pad(x, w + 2, 12, 'cracked_greystone'); const S = B.stone, br = 'cracked_' + (BLOCK['cracked_' + S] ? S : 'greystone'); bp.wrect(2, 6, w - 2, 6, WALL['cracked_' + S] ? 'cracked_' + S : 'cracked_greystone'); for (const e of [1, w]) for (let y = 12 - r.int(2, 6); y < 12; y++) bp.set(e, y, br); for (let e = 2; e < w; e++) { if (r.chance(.45)) bp.set(e, 6, br); if (r.chance(.25)) bp.wall(e, 6 + r.int(0, 3), 0); } bp.stand(r.int(3, w - 4), 12, r.chance(.7) ? 'chest_dawnoak' : 'campfire'); /* never on top of a sun shrine or the sword in the stone */ if (!out.some(o => (o.shrine || o.sword) && bp.x < o.x + o.w + 3 && bp.x + bp.w + 3 > o.x)) out.push(bp); }
      return out;
    });
  }
  sporeShrine(i) {
    if (mod(i + (this.s % 2), 2) || this.menu) return null; return this.cached('sp' + i, () => {
      const r = Rng(ihash(i, 95, this.s)), x = Math.round(lerp(this.bound(i), this.bound(i + 1), r.f(.3, .7))), y = Math.max(this.surf(x), 0) + r.int(72, 104), W = 96, H = 40, bp = new Blue(x - 48, y - 28, W, H), C = CIVS.glimmerkin;
      for (let q = 0; q < W; q++) { const u = (q - 47.5) / 48, k = Math.sqrt(Math.max(0, 1 - u * u)), top = Math.round(28 - 27 * k + noise1(q / 5, i + 3) * 2), bot = 28 + Math.round(Math.abs(u) > .3 ? noise1(q / 7, i) * 2 * (Math.abs(u) - .3) : 0); for (let e = 0; e < H; e++) { if (e < top) continue; if (e < bot) { bp.set(q, e, 0); bp.wall(q, e, e < top + 2 ? 'sporesoil' : 0); } else if (e < bot + 6 && k > .06) { bp.set(q, e, e === bot ? 'grass_glimmer' : 'sporesoil'); } } }
      bp.stand(45, 28, 'shrine'); bp.shrine = 'sporequeen'; bp.sx = x; bp.sy = y; const v = { i, k: 'g' + i, civ: 'glimmerkin', cx: x, x0: x - 48, x1: x + 48, y, seed: ihash(i, 96, this.s), under: 1 }; v.name = this.townName('glimmerkin', v.seed); bp.village = v;
      for (const [q, w, n] of [[12, 9, 2], [25, 9, 1], [60, 10, 2], [75, 9, 1]]) { house(bp, q, 28, w, n, C, r, {}); bp.npcs.push([q + 4, 28, r.pick(['farmer', 'scholar', 'smith'])]); } bp.stand(37, 28, 'civbeacon'); v.bx = bp.x + 37; v.by = bp.y + 23; bp.npcs.push([35, 28, 'elder'], [54, 28, 'trader'], [56, 28, 'guard'], [22, 28, 'child']); return bp;
    });
  }
  island(q) {
    return this.cached('is' + q, () => {
      const r = Rng(ihash(q, 97, this.s)); if (r() > .62 || Math.abs(q) < 1) return null; const big = r.chance(.38), W = big ? 74 : r.int(26, 44), x = q * 170 + r.int(10, 150 - W), H = 46, y = Math.min(this.surf(x), this.surf(x + W), 0) - r.int(74, 104), bp = new Blue(x, y - 30, W, H), gy = 30, C = CIVS.aetherians;
      for (let e = 0; e < W; e++) { const u = (e - (W - 1) / 2) / (W / 2), k = Math.pow(1 - u * u, .55), dep = Math.round(k * (big ? 12 : 9) + noise1(e / 4, q) * 2), top = gy + Math.round(big ? 0 : noise1(e / 8, q + 9) * 1.6); for (let t = 0; t < dep; t++) bp.set(e, top + t, t === 0 ? 'grass_sky' : t < 3 ? 'loam' : r.chance(.035) ? 'ore_astralite' : 'skystone'); if (dep < 3) for (let t = 0; t < 2; t++) bp.set(e, top + t + 1, 'cloud'); }
      for (let e = 0; e < W; e += r.int(3, 6)) { const cy = gy + r.int(6, 13), cw = r.int(3, 6); for (let t = 0; t < cw; t++) if (bp.get(e + t, cy) < 0) bp.set(e + t, cy, 'cloud'); }
      if (big) { const v = { i: q, k: 's' + q, civ: 'aetherians', cx: x + 37, x0: x, x1: x + W, y: y, seed: ihash(q, 98, this.s), sky: 1 }; v.name = this.townName('aetherians', v.seed); bp.village = v; for (const [e, w, n] of [[7, 10, 1], [21, 10, 2], [46, 10, 2], [60, 9, 1]]) { house(bp, e, gy, w, n, C, r, {}); bp.npcs.push([e + 4, gy, r.pick(['scholar', 'smith', 'farmer'])]); } bp.stand(36, gy, 'civbeacon'); v.bx = x + 36; v.by = y - 5; bp.npcs.push([34, gy, 'elder'], [41, gy, 'trader'], [5, gy, 'guard']); }
      else { bp.isl = 1; const m = W >> 1; if (r.chance(.5)) { bp.water(m - 5, gy, 9, 3); } else { house(bp, m - 5, gy, 10, 1, C, r, { rooms: ['shop'] }); } bp.trees = [4, W - 6]; }
      return bp;
    });
  }
  vault(q, p) {
    return this.cached(`vt${q},${p}`, () => {
      const r = Rng(ihash(q, p, this.s + 99)); if (r() > .5) return null; const x = q * 96 + r.int(4, 56), y = p * 60 + r.int(6, 40), c = this.col(x), d = y - c.h; if (d < 22 || y > CORE - 16 || c.bk === 'beach' && d < 60) return null;
      const deep = y > DEEP, reg = this.region(x, y, d), mat = deep ? 'nightglass' : reg === 'crystal' ? 'prismrock' : reg === 'glimmer' ? 'moonstone' : y > 178 ? 'basalt' : c.b.stone === 'glacier' ? 'frostrock' : BLOCK['brick_' + c.b.stone] ? c.b.stone : 'greystone', kind = r.pick(['vault', 'vault', 'mine', 'library', 'cell']), wick = deep ? 'wick_hollow' : 'wick_plain';
      if (kind === 'mine') { const W = r.int(24, 38), bp = new Blue(x, y, W, 7); bp.clear(0, 1, W, 5); bp.wrect(0, 1, W, 5, 'plank_dawnoak'); for (let e = 0; e < W; e++) { bp.set(e, 6, r.chance(.85) ? 'plank_dawnoak' : 0); if (e % 7 === 3) { for (let t = 1; t < 6; t++) bp.set(e, t, 0), bp.wall(e, t, 'beam_dawnoak'); bp.set(e, 0, 'beam_dawnoak'); bp.furn(e, 2, wick); } } bp.stand(r.int(4, W - 6), 6, 'chest_dawnoak'); return bp; }
      const W = r.int(13, 19), H = kind === 'library' ? 10 : 8, bp = new Blue(x, y, W, H); bp.rect(0, 0, W, H, 'brick_' + mat); bp.clear(1, 1, W - 2, H - 2); bp.wrect(1, 1, W - 2, H - 2, (kind === 'library' ? 'carved_' : 'cracked_') + mat); for (const e of [0, W - 1]) { bp.rect(e, H - 4, 1, 3, 0); bp.furn(e, H - 4, 'door_' + (deep ? 'hollowroot' : 'dawnoak')); }
      for (const e of [2, W - 3]) bp.furn(e, 2, wick); const f = H - 1; if (kind === 'library') { bp.stand(3, f, 'shelf_dawnoak'); bp.stand(W - 7, f, 'shelf_dawnoak'); bp.stand((W >> 1) - 1, f, 'chest_' + (deep ? 'prismite' : 'solite')); } else if (kind === 'cell') { bp.stand((W >> 1) - 1, f, 'lifecoil'); for (const e of [4, W - 5]) for (let t = 1; t < f; t++) bp.set(e, t, t > f - 4 ? 0 : 'pillar_' + mat); } else { for (const e of [4, W - 5]) for (let t = 1; t < f - 3; t++) bp.set(e, t, 'pillar_' + mat); bp.stand((W >> 1) - 1, f, 'chest_' + (deep ? 'prismite' : y > 150 ? 'solite' : 'cuprel')); bp.furn((W >> 1) - 1, 1, 'banner_' + (deep ? 'violet' : 'crimson')); }
      return bp;
    });
  }
  /* ----- chunks ----- */
  chunk(cx, cy) { const l = this.last; if (l && l.cx === cx && l.cy === cy) return l; const k = ck(cx, cy); let c = this.chunks.get(k); if (!c) { c = this.generate(cx, cy); this.chunks.set(k, c); } this.last = c; return c; }
  has(cx, cy) { return this.chunks.has(ck(cx, cy)); }
  generate(cx, cy) {
    const ch = new Chunk(cx, cy), X0 = cx * 32, Y0 = cy * 32, s = this.s, { fg, bg, lq, meta } = ch;
    for (let i = 0; i < 32; i++) {
      const x = X0 + i, c = this.col(x); let pool = 0;
      for (let j = 31; j >= 0; j--) {
        const y = Y0 + j, k = j * 32 + i, d = y - c.h;
        if (d < 0) { if (y >= SEA && c.h > SEA) lq[k] = 8; continue; }
        const v = this.base(x, y), f = v % 4096; fg[k] = f; bg[k] = (v - f) / 4096; if (f && BLOCKS[f].ore) meta[k] = Math.min(255, this.hostStone(x, y));
        if (!f && d > 16) { const p = noise2(x / 44, y / 20, s + 45); if (y > 414) { lq[k] = 0x18; } else if (pool < 5 && (j === 31 || fg[k + 32] || lq[k + 32]) && p > .22) { lq[k] = (y > 185 ? 1 : this.region(x, y, d) === 'glimmer' && p > .34 ? 2 : 0) << 4 | 8; pool++; } else pool = 9; } else pool = f ? 0 : pool;
      }
    }
    if (!this.menu) for (let i = 0; i < 32; i++) { const x = X0 + i, c = this.col(x); if (c.bk !== 'char') continue; const m = Math.round((this.bound(c.i) + this.bound(c.i + 1)) / 2); if (Math.abs(x - m) < 9) { const rim = Math.min(this.surf(m - 10), this.surf(m + 10)) + 4; for (let y = Math.max(Y0, rim); y < Math.min(Y0 + 32, c.h); y++) lq[(y - Y0) * 32 + i] = 0x18; if (Math.abs(x - m) < 4) for (let y = Math.max(Y0, c.h); y < Math.min(Y0 + 32, c.h + 46); y++) { const k = (y - Y0) * 32 + i; fg[k] = 0; lq[k] = 0x18; } } }
    const feats = this.features(X0, Y0, X0 + 31, Y0 + 31);
    for (const f of feats) { for (let y = Math.max(Y0, f.y); y < Math.min(Y0 + 32, f.y + f.h); y++) for (let x = Math.max(X0, f.x); x < Math.min(X0 + 32, f.x + f.w); x++) { const q = (y - f.y) * f.w + x - f.x, k = (y - Y0) * 32 + x - X0; if (f.f[q] >= 0) { fg[k] = f.f[q]; meta[k] = f.m[q]; lq[k] = 0; } if (f.l[q] >= 0) lq[k] = f.l[q]; if (f.b[q] >= 0) bg[k] = f.b[q]; } }
    this.decorate(ch, feats);
    for (let x = X0; x < X0 + 32; x++) { const c = this.col(x); if (c.h < Y0 - 1 || c.h - 20 > Y0 + 31) continue; const t = this.treeAt(x); if (t && !feats.some(f => x >= f.x - 1 && x <= f.x + f.w && f.y < t.y && f.y + f.h > t.y - 2)) this.putTree(ch, t); }
    for (const f of feats) if (f.trees) for (const t of f.trees) this.putTree(ch, { x: f.x + t, y: f.y + 29, wood: 'skywillow', n: 8 });
    const ed = this.edits.get(ck(cx, cy)); if (ed) { for (const [k, v] of ed) { fg[k] = v[0]; bg[k] = v[1]; meta[k] = v[2]; } if (ed.lq) lq.set(ed.lq); }
    for (let k = 0; k < 1024; k++) if (lq[k] && !isOpenLq(this, X0 + (k & 31), Y0 + (k >> 5), ch, k)) this.active.add(tk(X0 + (k & 31), Y0 + (k >> 5)));
    return ch;
  }
  decorate(ch, feats) {
    const X0 = ch.cx * 32, Y0 = ch.cy * 32, { fg, lq, meta, bg } = ch, s = this.s;
    for (let i = 0; i < 32; i++) {
      const x = X0 + i, c = this.col(x), b = c.b;
      for (let j = 0; j < 32; j++) {
        const k = j * 32 + i; if (fg[k]) continue; const y = Y0 + j, d = y - c.h; if (d < -60) continue;
        const dn = j < 31 ? fg[k + 32] : (this.base(x, y + 1) % 4096), up = j > 0 ? fg[k - 32] : (this.base(x, y - 1) % 4096), h = h01(x, y, s + 300), h2 = h01(x, y, s + 301);
        if (lq[k]) { if (dn && isSolid(dn) && (lq[k] >> 4) === 0 && d > -50) { if (d <= 0 && h < .3) { fg[k] = B_('tuft_sea'); meta[k] = h2 * 3; } else if (c.bk === 'beach' && h < .5) fg[k] = B_('coral_' + ['pink', 'orange', 'blue', 'yellow'][Math.floor(h2 * 4)]); } continue; }
        if (dn && isSolid(dn)) {
          const D = BLOCKS[dn];
          if (D.top || D === BLOCKS[b.soilI] && d === -1) {
            const g = D.key.startsWith('grass_') ? D.key.slice(6) : c.bk === 'frost' ? 'frost' : c.bk, S = BIOME[g === 'glimmer' ? 'glimmer' : g === 'sky' ? 'sky' : c.bk];
            if (c.vil && d > -3 && d < 3) continue;
            if (g === 'glimmer') { if (h < .16) { fg[k] = B_('gloomcap'); meta[k] = h2 * 2; } else if (h < .19) { fg[k] = B_('bush_duskcherry'); meta[k] = 1; } else if (h < .62) { fg[k] = B_('tuft_glimmer'); meta[k] = h2 * 3; } continue; }
            if (g === 'hollow') { if (h < .5) { fg[k] = B_('tuft_hollow'); meta[k] = h2 * 3; } continue; }
            if (g === 'sky') { if (h < .5) { fg[k] = B_('tuft_sky'); meta[k] = h2 * 3; } else if (h < .56) { fg[k] = B_('bush_skygrape'); meta[k] = 1; } continue; }
            if (d !== -1) continue; const B = c.b;
            if (B.cactus && h < B.cactus) { const n = 1 + Math.floor(h2 * 3); for (let t = 0; t < n && j - t >= 0 && !fg[k - 32 * t]; t++) { fg[k - 32 * t] = B_('cactus'); meta[k - 32 * t] = t === n - 1 ? 1 : t === 1 && h2 > .5 ? 2 : t === 0 && h2 > .8 ? 3 : 0; } continue; }
            if (B.crystals && h < .035) { fg[k] = B_('crystal_' + GEMS[Math.floor(h2 * 10)][0]); continue; }
            if (h < .018) { fg[k] = B_('bush_' + B.bush); meta[k] = 1; } else if (h < .03) fg[k] = B_('pebble'); else if (h < .03 + B.fd && B.flowers.length) fg[k] = B_('flower_' + B.flowers[Math.floor(h2 * B.flowers.length)]); else if (h < .046 + B.fd && noise1(x / 20, s + 7) > .2) { fg[k] = B_('crop_' + VEGS[Math.floor(h2 * VEGS.length)][0]); meta[k] = 3; } else if (h > 1 - B.td && BLOCK['tuft_' + B.tuft]) { fg[k] = B_('tuft_' + B.tuft); meta[k] = h2 * 3; }
          } else if (d > 6 && D.nat) {
            const reg = this.region(x, y, d);
            if (reg === 'crystal' && h < .14) fg[k] = B_('crystal_' + GEMS[mod(Math.floor(x / 9) + Math.floor(y / 9), 10)][0]); else if (h < .035) fg[k] = B_('pebble'); else if (h > .9975 && j > 0 && i < 31 && !fg[k + 1] && !fg[k - 32] && !fg[k - 31] && j < 31 && isSolid(fg[k + 33])) { const L = B_('lifecoil'); fg[k - 32] = L; meta[k - 32] = 0; fg[k - 31] = L; meta[k - 31] = 1; fg[k] = L; meta[k] = 2; fg[k + 1] = L; meta[k + 1] = 3; }
            else if (h > .955 && h < .958) { fg[k] = B_('wick_plain'); }
          }
        } else if (up && isSolid(up) && BLOCKS[up].nat) {
          if (d > 8 && h < .1) { fg[k] = B_('stalactite'); meta[k] = h2 * 3; }
          else if ((b.vines && d > -2 && h < .3) || (BLOCKS[up].top && h < .12)) { const n = 1 + Math.floor(h2 * 5); for (let t = 0; t < n && j + t < 32 && !fg[k + 32 * t] && !lq[k + 32 * t]; t++) { fg[k + 32 * t] = B_('vine'); meta[k + 32 * t] = t === n - 1 ? 1 : 0; } }
        }
      }
    }
  }
  /* ----- access ----- */
  fgAt(x, y) { const c = this.chunk(x >> 5, y >> 5); return c.fg[((y & 31) << 5) | (x & 31)]; }
  bgAt(x, y) { const c = this.chunk(x >> 5, y >> 5); return c.bg[((y & 31) << 5) | (x & 31)]; }
  metaAt(x, y) { const c = this.chunk(x >> 5, y >> 5); return c.meta[((y & 31) << 5) | (x & 31)]; }
  lqAt(x, y) { const c = this.chunk(x >> 5, y >> 5); return c.lq[((y & 31) << 5) | (x & 31)]; }
  solid(x, y) { const s = BLOCKS[this.fgAt(x, y)].solid; return s === 1; }
  solidPx(px, py) { return this.solid(Math.floor(px / T), Math.floor(py / T)); }
  touch(x, y) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = this.chunks.get(ck((x + i) >> 5, (y + j) >> 5)); if (c && c.canvas && !c.full) (c.dirty || (c.dirty = new Set())).add((((y + j) & 31) << 5) | ((x + i) & 31)); } const c = this.chunks.get(ck(x >> 5, y >> 5)); if (c) { c.objs = null; c.mini = null; } }
  record(x, y) { const k = ck(x >> 5, y >> 5); let m = this.edits.get(k); if (!m) this.edits.set(k, m = new Map()); const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); m.set(i, [c.fg[i], c.bg[i], c.meta[i]]); if (this.onEdit && !this.quiet) this.onEdit(x, y, c.fg[i], c.bg[i], c.meta[i]); }
  setFg(x, y, id, meta = 0) { const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); c.fg[i] = id; c.meta[i] = meta; if (isSolid(id)) c.lq[i] = 0; this.touch(x, y); this.record(x, y); this.wake(x, y); }
  setBg(x, y, id) { const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); c.bg[i] = id; this.touch(x, y); this.record(x, y); }
  setMeta(x, y, m, q) { const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); if (c.meta[i] === m) return; c.meta[i] = m; this.touch(x, y); if (!q) this.record(x, y); }
  setLq(x, y, v) { const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); c.lq[i] = v; this.wake(x, y); }
  wake(x, y) { this.active.add(tk(x, y)); this.active.add(tk(x - 1, y)); this.active.add(tk(x + 1, y)); this.active.add(tk(x, y - 1)); this.active.add(tk(x, y + 1)); }
  applyEdit(x, y, f, b, m) { this.quiet = true; const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31); c.fg[i] = f; c.bg[i] = b; c.meta[i] = m; if (isSolid(f)) c.lq[i] = 0; this.touch(x, y); this.record(x, y); this.wake(x, y); this.quiet = false; }

  /* ----- multi-tile objects, placing and breaking ----- */
  origin(x, y) { const b = BLOCKS[this.fgAt(x, y)]; if (!b.furn || (b.fw === 1 && b.fh === 1)) return [x, y, b]; const m = this.metaAt(x, y); return [x - m % b.fw, y - Math.floor(m / b.fw), b]; }
  supported(x, y, b) { if (b.floor || b.sprite === 'cactus') for (let i = 0; i < (b.fw || 1); i++) { const s = BLOCKS[this.fgAt(x + i, y + (b.fh || 1))]; if (!(s.solid === 1 || (s.solid === 2 && !b.plant) || (b.furn && s.flat && !b.station) || (b.sprite === 'cactus' && s.sprite === 'cactus'))) return false; } if (b.hang) { let ok = false; for (let i = 0; i < (b.fw || 1); i++) { const s = BLOCKS[this.fgAt(x + i, y - 1)]; if (s.solid === 1 || s.solid === 2 || s === b) ok = true; } if (!ok && !(b.wallOk && this.bgAt(x, y))) return false; } else if (b.wallOk && !this.bgAt(x, y)) return false; if (b.anyside) return !!this.bgAt(x, y) || this.solid(x, y + 1) || this.solid(x - 1, y) || this.solid(x + 1, y) || BLOCKS[this.fgAt(x, y + 1)].solid === 2 || !!BLOCKS[this.fgAt(x, y + 1)].flat; return true; }
  canPlace(x, y, b) {
    const w = b.fw || 1, h = b.fh || 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = BLOCKS[this.fgAt(x + i, y + j)]; if (f.id && !f.replace) return false; if (this.lqAt(x + i, y + j) && !b.water && b.solid !== 1 && (this.lqAt(x + i, y + j) >> 4) === 1) return false; }
    if (b.solid === 1 || b.solid === 2 || b.sprite === 'tube' || b.climb || b.sprite === 'fence') { let near = this.bgAt(x, y) > 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (BLOCKS[this.fgAt(x + i, y + j)].id && !BLOCKS[this.fgAt(x + i, y + j)].plant) near = true; return near; }
    return this.supported(x, y, b);
  }
  place(x, y, b, meta = 0) { const w = b.fw || 1, h = b.fh || 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.setFg(x + i, y + j, b.id, w * h > 1 ? j * w + i : meta); if (b.slots) this.te.set(x + ',' + y, { inv: Array(b.slots).fill(null) }); }
  /* removes a tile (and whatever depended on it); returns what fell out: [[itemKey, n, x, y]] */
  breakAt(x, y, luck = 0) {
    const out = [], id = this.fgAt(x, y); if (!id) return out; const [ox, oy, b] = this.origin(x, y);
    if (b.trunk) { let yy = y; while (BLOCKS[this.fgAt(x, yy)].trunk) { const m = this.metaAt(x, yy); this.setFg(x, yy, 0); out.push([b.drop, chance(.35 + luck) ? 2 : 1, x, yy]); if (m & 8) { if (chance(.75)) out.push(['sapling_' + b.wood, rint(1, 2), x, yy]); if (chance(.35)) out.push(['resin', rint(1, 2), x, yy]); } yy--; } out.tree = { x, y, n: y - yy, wood: b.wood }; return out; }
    if (b.slots) { const t = this.te.get(ox + ',' + oy); if (t) t.inv.forEach(s => s && out.push([s.k, s.n, ox, oy, s])); else if (this.lootAt) this.lootAt(ox, oy, b).forEach(s => s && out.push([s.k, s.n, ox, oy, s])); this.te.delete(ox + ',' + oy); }
    const w = b.fw || 1, h = b.fh || 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.setFg(ox + i, oy + j, 0);
    if (b.crop) { const m = this.metaAt(x, y) || 0; } else if (b.drop && (b.dropP === undefined || chance(b.dropP))) out.push([b.drop, (b.dropN ? rint(1, b.dropN) : 1) + (b.ore && chance(luck) ? 1 : 0), ox, oy]);
    if (b.key === 'scree' && chance(.35)) out.push(['flint', 1, x, y]); if (b.key.startsWith('tuft_') && chance(.06)) out.push(['seed_' + pick(VEGS)[0], 1, x, y]); if (b.key.startsWith('leaves_') && chance(.2)) out.push(['fiber', 1, x, y]);
    /* things that stood on, hung from or leaned against it */
    for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]]) for (let q = 0; q < w; q++) for (let r = 0; r < h; r++) { const xx = ox + q + i, yy = oy + r + j, n = BLOCKS[this.fgAt(xx, yy)]; if (!n.id || n === b && b.solid) continue; if (n.trunk && j === -1 && i === 0) { out.push(...this.breakAt(xx, yy, luck)); continue; } if (n.floor || n.hang || n.wallOk || n.anyside || n.sprite === 'cactus') { const [nx, ny] = this.origin(xx, yy); if (n.sprite === 'vine' ? (BLOCKS[this.fgAt(nx, ny - 1)].solid !== 1 && BLOCKS[this.fgAt(nx, ny - 1)] !== n) : !this.supported(nx, ny, n)) out.push(...this.breakAt(xx, yy, luck)); } }
    return out;
  }
  harvest(x, y) { const b = BLOCKS[this.fgAt(x, y)], m = this.metaAt(x, y), out = []; if (b.fruit && m) { out.push([b.fruit, rint(2, 4), x, y]); this.setMeta(x, y, 0); } else if (b.crop && m === 3) { out.push([b.crop, rint(2, 4), x, y], ['seed_' + b.crop, rint(1, 2), x, y]); this.setFg(x, y, 0); } else if (b.key === 'pebble') { out.push(['flint', rint(1, 2), x, y]); this.setFg(x, y, 0); } return out; }

  /* ----- liquids ----- */
  flow() {
    if (!this.active.size) return; const now = [...this.active]; this.active.clear(); let n = 0;
    for (const k of now) {
      if (++n > 2600) { this.active.add(k); continue; } const [x, y] = unTk(k); if (!this.has(x >> 5, y >> 5)) continue; const c = this.chunk(x >> 5, y >> 5), i = ((y & 31) << 5) | (x & 31), v = c.lq[i]; if (!v) continue; const ty = v >> 4; let lv = v & 15;
      if (isSolid(c.fg[i])) { c.lq[i] = 0; continue; } if (y > CORE + 40) continue;
      const mix = (xx, yy, o) => { this.setLq(xx, yy, 0); this.setFg(xx, yy, B_(ty + (o >> 4) === 1 ? 'nightglass' : 'moonstone')); if (typeof FX !== 'undefined') FX.steam(xx, yy); };
      if (!this.has(x >> 5, (y + 1) >> 5)) continue;
      const dv = this.lqAt(x, y + 1); if (!this.solid(x, y + 1)) { if (dv && (dv >> 4) !== ty) { mix(x, y + 1, dv); continue; } const room = 8 - (dv & 15); if (room > 0) { const m = Math.min(room, lv); lv -= m; this.setLq(x, y + 1, ty << 4 | ((dv & 15) + m)); c.lq[i] = lv ? ty << 4 | lv : 0; this.wake(x, y); this.washed(x, y + 1); if (!lv) continue; } }
      const L = this.has((x - 1) >> 5, y >> 5) && !this.solid(x - 1, y), R = this.has((x + 1) >> 5, y >> 5) && !this.solid(x + 1, y), lq = L ? this.lqAt(x - 1, y) : 0, rq = R ? this.lqAt(x + 1, y) : 0; if (L && lq && (lq >> 4) !== ty) { mix(x - 1, y, lq); continue; } if (R && rq && (rq >> 4) !== ty) { mix(x + 1, y, rq); continue; }
      const l = lq & 15, r = rq & 15; if (lv === 1 && !l && !r) { if (this.solid(x, y + 1) && chance(.02)) c.lq[i] = 0; continue; }
      if (L && l < lv - 1 && (!R || l <= r)) { this.setLq(x - 1, y, ty << 4 | (l + 1)); c.lq[i] = ty << 4 | (lv - 1); this.wake(x, y); if (!l) this.washed(x - 1, y); } else if (R && r < lv - 1) { this.setLq(x + 1, y, ty << 4 | (r + 1)); c.lq[i] = ty << 4 | (lv - 1); this.wake(x, y); if (!r) this.washed(x + 1, y); }
    }
  }
  washed(x, y) { const b = BLOCKS[this.fgAt(x, y)]; if (b.id && b.plant && !b.water) this.setFg(x, y, 0); }
  /* ----- slow life: grass spreads, crops and saplings grow, fruit returns ----- */
  tickAround(px, py) {
    for (let n = 0; n < 26; n++) {
      const x = px + rint(-70, 70), y = py + rint(-40, 40); if (!this.has(x >> 5, y >> 5)) continue; const b = BLOCKS[this.fgAt(x, y)]; if (!b.id) continue;
      if (b.top && !b.topGlow && this.solid(x, y - 1)) this.setFg(x, y, B_(b.drop)); else if (b.top) { const xx = x + pick([-1, 1]), yy = y + rint(-1, 1); if (this.fgAt(xx, yy) === B_(b.drop) && !this.solid(xx, yy - 1) && chance(.5)) this.setFg(xx, yy, b.id); else if (!this.fgAt(x, y - 1) && !this.lqAt(x, y - 1) && chance(.04) && BLOCK['tuft_' + b.key.slice(6)]) this.setFg(x, y - 1, B_('tuft_' + b.key.slice(6)), rint(0, 2)); }
      else if (b.crop) { const m = this.metaAt(x, y); if (m < 3 && chance(.4)) this.setMeta(x, y, m + 1); } else if (b.fruit) { if (!this.metaAt(x, y) && chance(.12)) this.setMeta(x, y, 1); }
      else if (b.sprite === 'sapling' && chance(.35)) this.growTree(x, y, b.wood);
    }
  }
  growTree(x, y, wood) { const n = rint(6, 11); for (let k = 1; k < n + 2; k++) if (this.fgAt(x, y - k)) return false; for (let k = 0; k < n; k++) this.setFg(x, y - k, B_('trunk_' + wood), k === 0 ? 3 : k === n - 1 ? 8 | rint(0, 2) << 4 : rint(0, 2)); return true; }

  /* ----- places ----- */
  zone(px, py) { const x = Math.floor(px / T), y = Math.floor(py / T), c = this.col(x), d = y - c.h; if (y < Math.min(c.h, 0) - 52) return 'sky'; if (d < 14) return c.bk; return this.region(x, y, d) || 'under'; }
  level(px, py) { const z = this.zone(px, py), x = Math.abs(px / T); let l = BIOME[z].lvl; if (this.gen > 1 && BIOME[z].soil) l = Math.min(l, 1 + 2 * Math.abs(this.cellAt(Math.floor(px / T)))); return l + x / 1300 + Math.max(0, py / T - this.surf(px / T)) / 95 + (this.shards || 0) * .55; }
  nearestShrine(px, want) { const i0 = this.cellAt(Math.floor(px / T)); let best = null; for (let r = 0; r < 14; r++) { for (const i of r ? [i0 - r, i0 + r] : [i0]) { for (const f of this.landmarks(i).concat(this.sporeShrine(i) || [])) if (f.shrine && want(f.shrine)) { const d = Math.abs(f.sx * T - px); if (!best || d < best.d) best = { d, x: f.sx * T, y: f.sy * T, boss: f.shrine }; } } if (best && best.d < (r - 1) * CELL * T) break; } return best; }
  nearestVillage(px, py, max = 2400) { const i0 = this.cellAt(Math.floor(px / T)); let best = null; const t = v => { if (!v) return; const e = v.big ? Math.max(0, (v.x1 - v.x0) / 2 - 42) * T : 0, d = hyp(v.big ? Math.max(0, Math.abs((v.x0 + v.x1) / 2 * T - px) - e) : v.cx * T - px, (v.y * T - py) * .6); if (d < max && (!best || d < best.d)) best = { d, v }; }; for (let i = i0 - 2; i <= i0 + 2; i++) { t(this.villageOf(i)); const s = this.sporeShrine(i); if (s) t(s.village); } for (let q = Math.floor(px / T / 170) - 2; q <= Math.floor(px / T / 170) + 2; q++) { const f = this.island(q); if (f && f.village) t(f.village); } return best; }
  /* flood-fills a room for housing. Returns {ok, why, n} */
  /* a hatch or a ladder in the floor may close a room too, or tree houses and houses on stilts would never be homes */
  room(x, y) { const a = this.room1(x, y); if (a.ok) return a; const b = this.room1(x, y, 1); return b.ok ? b : a; }
  room1(x, y, hatch) {
    const seen = new Set([tk(x, y)]), q = [[x, y]]; let light = 0, bed = 0, comfy = 0, door = 0, holes = 0; if (this.solid(x, y)) return { ok: false, why: 'Stand inside the room.' };
    while (q.length) { const [a, b] = q.pop(), B = BLOCKS[this.fgAt(a, b)]; if (seen.size > 420) return { ok: false, why: 'The room is open or too big. Close every gap.' }; if (!this.bgAt(a, b)) holes++; if (B.light) light++; if (B.act === 'bed') bed++; if (B.comfy) comfy++; if (B.act === 'door' || (hatch && (B.solid === 2 || B.ladder || B.climb))) { door++; continue; } if (B.solid === 2) door++; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = tk(a + i, b + j); if (seen.has(k)) continue; if (this.solid(a + i, b + j)) continue; seen.add(k); q.push([a + i, b + j]); } }
    const n = seen.size; if (n < 24) return { ok: false, why: 'Too small. Give them some space.' }; if (holes > 3) return { ok: false, why: `Missing ${holes} back walls.` }; if (!door) return { ok: false, why: 'Needs a door.' }; if (!light) return { ok: false, why: 'Needs a light.' }; if (!bed) return { ok: false, why: 'Needs a bed.' }; return { ok: true, n, comfy, key: roomKey(Math.min(...seen)) };
  }
  /* ----- saving ----- */
  pack() { const ed = []; for (const [k, m] of this.edits) { const a = new Uint16Array(m.size * 4); let i = 0; for (const [q, v] of m) { a[i++] = q; a[i++] = v[0]; a[i++] = v[1]; a[i++] = v[2]; } const c = this.chunks.get(k); ed.push([k, a, c ? c.lq.slice() : m.lq || null]); } return { ed, te: [...this.te], pal: BLOCKS.map(b => b.key), wpal: WALLS.map(w => w.key), explored: [...this.explored] }; }
  unpack(s) { if (!s) return; const rf = (s.pal || []).map(k => BLOCK[k] ? BLOCK[k].id : 0), rw = (s.wpal || []).map(k => WALL[k] ? WALL[k].id : 0); for (const [k, a, lq] of s.ed || []) { const m = new Map(); for (let i = 0; i < a.length; i += 4) m.set(a[i], [rf[a[i + 1]] ?? a[i + 1], rw[a[i + 2]] ?? a[i + 2], a[i + 3]]); if (lq) m.lq = lq; this.edits.set(k, m); } this.te = new Map(s.te || []); this.explored = new Set(s.explored || []); }
}
function isOpenLq(w, x, y, ch, k) { const j = k >> 5, i = k & 31; if (j === 31 || i === 0 || i === 31) return j !== 31 ? false : false; const v = ch.lq[k] & 15; const ok = q => isSolid(ch.fg[q]) || (ch.lq[q] & 15) >= v - 1; return (isSolid(ch.fg[k + 32]) || (ch.lq[k + 32] & 15) === 8) && ok(k - 1) && ok(k + 1); }
const NATS = {}, NATW = {}; for (const k of ['nightglass', 'hollowstone', 'sporesoil', 'greystone', 'moonstone', 'prismrock', 'glacier', 'scree', 'cinderrock', 'basalt', 'limestone', 'claybed', 'grass_glimmer', 'grass_hollow']) { NATS[k] = B_(k); NATW[k] = W_(k); }

/* ---------- light: sky, lamps and glowing things spread tile by tile in colour ---------- */
const Light = {
  x0: 0, y0: 0, w: 0, h: 0, r: null, g: null, b: null, a: null, cap: 0, px: null, ambient: [.03, .035, .06],
  size(w, h) { this.w = w; this.h = h; const n = w * h; if (n > this.cap) { this.cap = n; for (const k of ['r', 'g', 'b', 'a']) this[k] = new Float32Array(n); this.px = new Uint8Array(n * 4); this.tile = new Uint8Array(n * 4); } if (!this.cov || this.cov.length < w) this.cov = new Uint8Array(w); this.cov.fill(0); },
  add(px, py, c, k = 1) { const x = Math.floor(px / T) - this.x0, y = Math.floor(py / T) - this.y0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; this.r[i] = Math.max(this.r[i], c[0] * k); this.g[i] = Math.max(this.g[i], c[1] * k); this.b[i] = Math.max(this.b[i], c[2] * k); },
  begin(world, x0, y0, w, h, sky, flick) {
    this.size(w, h); this.x0 = x0; this.y0 = y0; const { r, g, b, a, tile, px, cov } = this; let i = 0;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++, i++) {
      const c = world.chunk(x >> 5, y >> 5), k = ((y & 31) << 5) | (x & 31), f = c.fg[k], w2 = c.bg[k], B = BLOCKS[f], lq = c.lq[k], solid = B.solid === 1; let R = 0, G = 0, U = 0; a[i] = solid ? (B.alpha ? .93 : .7) : lq ? .87 : .925; const q4 = i * 4, open = y < world.col(x).h + 9; if (solid) cov[x - x0] = 1; tile[q4] = lq & 15; tile[q4 + 1] = lq >> 4; tile[q4 + 2] = cov[x - x0] || w2 || !open ? 255 : 0; tile[q4 + 3] = solid ? 255 : 0; px[q4 + 3] = open ? 255 : 0;
      if (!solid || B.alpha) { const top = world.col(x).h + 9; if ((!w2 || WALLS[w2].see) && y < top) { const q = w2 ? .86 : 1; R = sky[0] * q; G = sky[1] * q; U = sky[2] * q; } else if (!w2) { const A = y > DEEP ? [.07, .03, .12] : y > 178 ? [.1, .045, .03] : this.ambient; R = A[0]; G = A[1]; U = A[2]; } }
      if (B.light) { const m = B.fire ? flick(x, y) : 1; if (B.light[0] * m > R) R = B.light[0] * m; if (B.light[1] * m > G) G = B.light[1] * m; if (B.light[2] * m > U) U = B.light[2] * m; }
      if (lq) { const t = lq >> 4; if (t === 1) { R = Math.max(R, 1.05); G = Math.max(G, .46); U = Math.max(U, .16); } else if (t === 2) { R = Math.max(R, .4); G = Math.max(G, .85); U = Math.max(U, .5); } }
      r[i] = R; g[i] = G; b[i] = U;
    }
  },
  spread() {
    const { w, h, a } = this; for (const ch of [this.r, this.g, this.b]) for (let p = 0; p < 2; p++) {
      for (let y = 0; y < h; y++) { let v = 0, i = y * w; for (let x = 0; x < w; x++, i++) { const c = ch[i]; if (v > c) ch[i] = v; else v = c; v *= a[i]; } v = 0; i = y * w + w - 1; for (let x = 0; x < w; x++, i--) { const c = ch[i]; if (v > c) ch[i] = v; else v = c; v *= a[i]; } }
      for (let x = 0; x < w; x++) { let v = 0, i = x; for (let y = 0; y < h; y++, i += w) { const c = ch[i]; if (v > c) ch[i] = v; else v = c; v *= a[i]; } v = 0; i = (h - 1) * w + x; for (let y = 0; y < h; y++, i -= w) { const c = ch[i]; if (v > c) ch[i] = v; else v = c; v *= a[i]; } }
    }
  },
  finish() { const n = this.w * this.h, { r, g, b, px } = this; for (let i = 0, j = 0; i < n; i++, j += 4) { px[j] = Math.min(255, r[i] * 170); px[j + 1] = Math.min(255, g[i] * 170); px[j + 2] = Math.min(255, b[i] * 170); } return px; },
  at(px, py) { const x = Math.floor(px / T) - this.x0, y = Math.floor(py / T) - this.y0; if (!this.r || x < 0 || y < 0 || x >= this.w || y >= this.h) return [.5, .5, .5]; const i = y * this.w + x; return [this.r[i], this.g[i], this.b[i]]; },
};
