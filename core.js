'use strict';
/* Sunwire core: constants, maths, seeded noise, colour, saves, input.
   Every file is a plain script sharing one global scope, loaded in order by index.html. */

const T = 12;              // world pixels per tile
const CH = 32;             // tiles per chunk side
const CPX = T * CH;        // pixels per chunk side
const TAU = Math.PI * 2;
const SEA = 8;             // sea level, in tiles (y grows downward)

/* ---------- maths ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const unlerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeOut = t => { t = 1 - clamp(t, 0, 1); return 1 - t * t * t; };
const easeIn = t => { t = clamp(t, 0, 1); return t * t * t; };
const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const backOut = t => { t = clamp(t, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const mod = (a, n) => ((a % n) + n) % n;
const sgn = v => v < 0 ? -1 : 1;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;

/* ---------- seeded randomness ---------- */
function ihash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  h = Math.imul(h ^ (h >>> 11), 2654435761 | 0); h ^= h >>> 15;
  return h >>> 0;
}
const h01 = (x, y, s) => ihash(x, y, s) / 4294967296;
function Rng(seed) {
  let a = seed >>> 0;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.f = (lo, hi) => lo + r() * (hi - lo);
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  r.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  return r;
}
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function noise1(x, s) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp(h01(i, 0, s) * 2 - 1, h01(i + 1, 0, s) * 2 - 1, u);
}
const GX = [1, -1, 0, 0, .7071, -.7071, .7071, -.7071], GY = [0, 0, 1, -1, .7071, .7071, -.7071, -.7071];
function noise2(x, y, s) {              // gradient noise, about -1..1
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = ihash(xi, yi, s) & 7, b = ihash(xi + 1, yi, s) & 7, c = ihash(xi, yi + 1, s) & 7, d = ihash(xi + 1, yi + 1, s) & 7;
  const n00 = GX[a] * xf + GY[a] * yf, n10 = GX[b] * (xf - 1) + GY[b] * yf;
  const n01 = GX[c] * xf + GY[c] * (yf - 1), n11 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
  return (n00 + (n10 - n00) * u + ((n01 + (n11 - n01) * u) - (n00 + (n10 - n00) * u)) * v) * 1.5;
}
function fbm1(x, s, o = 3) { let a = 1, f = 1, r = 0, t = 0; for (let i = 0; i < o; i++) { r += noise1(x * f, s + i * 17) * a; t += a; a *= .5; f *= 2.03; } return r / t; }
function fbm2(x, y, s, o = 3) { let a = 1, f = 1, r = 0, t = 0; for (let i = 0; i < o; i++) { r += noise2(x * f, y * f, s + i * 17) * a; t += a; a *= .5; f *= 2.03; } return r / t; }

/* ---------- colour ---------- */
const hex2rgb = h => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16).slice(1);
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  h = mod(h, 360) / 360; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = mod(t, 1); return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
const hsl = (h, s, l) => rgb2hex(...hsl2rgb(h, s, l));
const mixHex = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
const _rgba = new Map();
function rgba(h, a) { const k = h + '|' + (a * 100 | 0); let v = _rgba.get(k); if (!v) { const c = hex2rgb(h); v = `rgba(${c[0]},${c[1]},${c[2]},${a})`; if (_rgba.size > 6000) _rgba.clear(); _rgba.set(k, v); } return v; }
const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const _pk = new Map();
function P32(h) { let v = _pk.get(h); if (v === undefined) { const c = hex2rgb(h); v = pack(c[0], c[1], c[2]); _pk.set(h, v); } return v; }
/* A pixel-art ramp: shadows drift cool, highlights drift warm. 0 = deepest, 6 = brightest. */
const _ramp = new Map();
function ramp(h) {
  let r = _ramp.get(h); if (r) return r;
  const [hh, s, l] = rgb2hsl(...hex2rgb(h));
  const L = [.3, .48, .7, .88, 1.05, 1.24, 1.46], out = [];
  for (let i = 0; i < 7; i++) {
    const k = i - 4, target = k < 0 ? 255 : 48;
    let hu = hh + clamp(angDiff(hh / 360 * TAU, target / 360 * TAU) / TAU * 360, -1, 1) * Math.abs(k) * (s < .06 ? 0 : 4.5);
    const ll = clamp(l * L[i] + (i > 4 ? (i - 4) * .025 : 0), .02, .97);
    out.push(hsl(hu, clamp(s * (i < 3 ? 1.08 : i > 5 ? .92 : 1), 0, 1), ll));
  }
  _ramp.set(h, out); return out;
}
/* Any skin colour is pushed until it reads as neon: vivid and bright. */
function neonize(h) {
  let [r, g, b] = hex2rgb(h); const m = Math.max(r, g, b, 1);
  if (m < 235) { const k = 235 / m; r = Math.min(255, r * k + 6); g = Math.min(255, g * k + 6); b = Math.min(255, b * k + 6); }
  return rgb2hex(r, g, b);
}

/* ---------- saves ---------- */
const Store = {
  pre: '',                                          // every account keeps its things under its own prefix
  get(k, d) { return this.raw(this.pre + k, d); }, set(k, v) { return this.put(this.pre + k, v); },
  raw(k, d) { try { const v = localStorage.getItem('sunwire.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  put(k, v) { try { localStorage.setItem('sunwire.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
/* Accounts live in this browser only. A password is never kept, just a salted hash of it. The slot called
   'free' belongs to whoever plays as a guest; a new account takes it over with everything in it. */
const Acct = {
  list: [], cur: null, in: '',
  boot() { const L = Store.raw('accts', []), s = Store.raw('in', ''); this.list = Array.isArray(L) ? L.filter(a => a && a.id && a.name) : []; this.cur = this.list.find(a => a.id === s) || null; this.in = this.cur ? s : s === 'guest' ? s : ''; this.point(); },
  point() { Store.pre = this.cur ? this.cur.pre : Store.raw('free', ''); },
  keep(a) { const L = Store.raw('accts', this.list), i = L.findIndex(q => q.id === a.id); if (i < 0) L.push(a); else L[i] = a; this.list = L; Store.put('accts', L); },
  find(n) { n = n.trim().toLowerCase(); return this.list.find(a => a.name.toLowerCase() === n); },
  async hash(pw, salt, old) {
    const S = window.crypto && crypto.subtle, e = new TextEncoder(); if (S && !(old && old[0] === 'f')) { const k = await S.importKey('raw', e.encode(pw), 'PBKDF2', false, ['deriveBits']), b = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 150000 }, k, 256); return 'p' + [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
    let a = 0xdeadbeef, b = 0x41c6ce57; const s = salt + pw; for (let n = 0; n < 4000; n++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) + n; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); a ^= b >>> 13; } return 'f' + (a >>> 0).toString(16) + (b >>> 0).toString(16);
  },
  async register(name, pw, hint, stay) { const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''), a = { id: uid(), name, salt, hash: await this.hash(pw, salt), hint, pre: Store.raw('free', ''), made: Date.now(), at: Date.now(), skin: null }; Store.put('free', 'a_' + uid() + '.'); this.keep(a); this.enter(a, stay); this.note(); return a; },
  async login(a, pw, stay) { if (await this.hash(pw, a.salt, a.hash) !== a.hash) return false; this.enter(a, stay); this.note(); return true; },
  enter(a, stay) { this.cur = a; this.in = a ? a.id : 'guest'; Store.put('in', stay ? this.in : ''); this.load(); },
  leave() { this.cur = null; this.in = ''; Store.put('in', ''); this.load(); },
  load() { this.point(); for (const k in Settings) delete Settings[k]; Object.assign(Settings, DEFS, Store.get('settings', {})); loadBinds(); Skin.load(); Snd.vol(); R.resize(); },
  note() { const a = this.cur; if (a) { a.skin = Skin.cur; a.at = Date.now(); this.keep(a); } },
  async remove(a) { const pre = a.pre, own = /^(skin|settings|binds|ach|shardsEver|wonColor|g_.*)$/; for (const w of await DB.all()) await DB.del(w.id); try { for (const k of Object.keys(localStorage)) if (k.startsWith('sunwire.' + pre) && own.test(k.slice(8 + pre.length))) localStorage.removeItem(k); } catch (e) { /* storage is off */ } this.list = Store.raw('accts', this.list).filter(q => q.id !== a.id); Store.put('accts', this.list); this.leave(); },
};
Acct.boot();
const DB = {
  mem: new Map(), db: null, tried: false,
  open() {
    if (this.db || this.tried) return Promise.resolve(this.db);
    return new Promise(res => {
      let done = false; const end = v => { if (!done) { done = true; this.tried = true; this.db = v; res(v); } };
      setTimeout(() => end(null), 2500);
      try {
        const q = indexedDB.open('sunwire', 1);
        q.onupgradeneeded = () => { q.result.createObjectStore('worlds', { keyPath: 'id' }); };
        q.onsuccess = () => end(q.result); q.onerror = () => end(null); q.onblocked = () => end(null);
      } catch (e) { end(null); }
    });
  },
  async op(mode, fn, memFn) {
    const db = await this.open(); if (!db) return memFn();
    return new Promise(res => {
      try { const q = fn(db.transaction('worlds', mode).objectStore('worlds')); q.onsuccess = () => res(q.result); q.onerror = () => res(memFn()); }
      catch (e) { res(memFn()); }
    });
  },
  put(w) { w.acc = Store.pre; this.mem.set(w.id, w); return this.op('readwrite', s => s.put(w), () => w.id); },
  get(id) { return this.op('readonly', s => s.get(id), () => this.mem.get(id)); },
  del(id) { this.mem.delete(id); return this.op('readwrite', s => s.delete(id), () => 0); },
  all() { const p = Store.pre; return this.op('readonly', s => s.getAll(), () => [...this.mem.values()]).then(L => L.filter(w => (w.acc || '') === p)); },
};

/* ---------- settings ---------- */
const DEFS = {
  music: .7, sfx: .8, shake: 1, quality: 2, pixel: 3, crt: 0, bloom: 1, rays: 1, flash: 1, hints: 1, fps: 0, dashTap: 1, zoom: 1, rumble: 1, fires: true,
}, Settings = Object.assign({}, DEFS, Store.get('settings', {}));
const saveSettings = () => Store.set('settings', Settings);

/* ---------- input ---------- */
/* id, what it does, its keys, group */
const BIND_INFO = [
  ['left', 'Move left', ['KeyA', 'ArrowLeft'], 0], ['right', 'Move right', ['KeyD', 'ArrowRight'], 0], ['up', 'Up, climb', ['KeyW', 'ArrowUp'], 0], ['down', 'Crouch, drop', ['KeyS', 'ArrowDown'], 0], ['jump', 'Jump', ['Space'], 0], ['sprint', 'Sprint', ['ShiftLeft', 'ShiftRight'], 0], ['fly', 'Fly (creative)', ['KeyJ'], 0],
  ['attack', 'Punch or hit', ['KeyF'], 1], ['kick', 'Kick', ['KeyR'], 1], ['dash', 'Dash', ['KeyQ'], 1], ['dodge', 'Back dash', ['KeyX'], 1], ['roll', 'Roll', ['KeyC'], 1], ['slide', 'Slide', ['KeyV'], 1], ['hook', 'Wire hook', ['KeyG'], 1],
  ['use', 'Use or talk', ['KeyB'], 2], ['heal', 'Quick eat', ['KeyH'], 2], ['drop', 'Drop item', ['KeyZ'], 2], ['emote', 'Emote', ['KeyY'], 2], ['inv', 'Inventory', ['KeyE'], 3], ['map', 'Map', ['KeyM'], 3], ['civ', 'Civilizations', ['KeyN'], 3], ['codex', 'Codex', ['KeyK'], 3], ['chat', 'Chat', ['KeyT'], 3], ['zoomout', 'Zoom out', ['Minus', 'NumpadSubtract'], 3], ['zoomin', 'Zoom in', ['Equal', 'NumpadAdd'], 3],
];
const Binds = {};
function loadBinds() { const s = Store.get('binds', {}), used = new Set(Object.values(s).flat()); for (const [k, , d] of BIND_INFO) Binds[k] = Array.isArray(s[k]) ? s[k].filter(c => typeof c === 'string').slice(0, 2) : d.filter(c => !used.has(c)); }
loadBinds();
const KEYN = { ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps', Backspace: 'Back', Mouse4: 'Mouse 4', Mouse5: 'Mouse 5' };
const keyName = c => !c ? 'Not set' : KEYN[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
const bindName = k => In.pad ? In.pad(k) : keyName(Binds[k][0] || Binds[k][1]), bindText = s => (In.pad ? Pad.text(s) : s).replace(/\{(\w+)\}/g, (m, k) => bindName(k));

const In = {
  held: {}, hits: {}, mx: 0, my: 0, mdown: [false, false, false], mhit: [false, false, false], wheel: 0,
  is(a) { const b = Binds[a]; for (let i = 0; i < b.length; i++) if (this.held[b[i]]) return true; return false; },
  hit(a) { const b = Binds[a]; for (let i = 0; i < b.length; i++) if (this.hits[b[i]]) return true; return false; },
  clear() { this.hits = {}; this.mhit[0] = this.mhit[1] = this.mhit[2] = false; this.wheel = 0; },
  reset() { this.held = {}; this.mdown = [false, false, false]; this.clear(); },
};

/* ---------- small helpers ---------- */
const $ = id => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
function newSeed() { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; } catch (e) { return (Math.random() * 4294967296) >>> 0; } }
