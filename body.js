'use strict';
/* Moving boxes through a world of tiles, plus the shared base for everyone who has a skeleton. */
const DT = 1 / 60;
const Phys = {
  wall(w, x, y, door) { const s = BLOCKS[w.fgAt(x, y)].solid; return s === 1 || (s === 3 && !door); },
  box(w, x0, y0, x1, y1, door) { const a = Math.floor(x0 / T), b = Math.floor((x1 - .01) / T), c = Math.floor(y0 / T), d = Math.floor((y1 - .01) / T); for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (this.wall(w, x, y, door)) return true; return false; },
  free(b, w, x = b.x, y = b.y, h = b.h) { return !this.box(w, x - b.w / 2, y - h, x + b.w / 2, y, b.door); },
  plat(w, x0, x1, y0, y1) { const r = Math.floor((y1 - .01) / T), top = r * T; if (y0 > top + .02 || y1 < top) return null; for (let x = Math.floor(x0 / T); x <= Math.floor((x1 - .01) / T); x++) if (BLOCKS[w.fgAt(x, r)].solid === 2) return top; return null; },
  /* b: x centre, y feet, w, h, vx, vy. Sets gr, hitX, hitY and stepped (for smooth stairs). */
  move(b, w, dt) {
    const was = b.gr; b.gr = false; b.hitX = 0; b.hitY = 0; const hw = b.w / 2; let dx = b.vx * dt, dy = b.vy * dt;
    while (dx) {
      const s = clamp(dx, -5, 5); dx -= s; if (Math.abs(dx) < 1e-6) dx = 0; const nx = b.x + s;
      if (!this.box(w, nx - hw, b.y - b.h, nx + hw, b.y, b.door)) { b.x = nx; continue; }
      if (b.step && (was || b.stepAir)) { const top = Math.floor((b.y - .02) / T) * T, up = b.y - top; if (up > 0 && up <= T + .1 && !this.box(w, nx - hw, top - b.h, nx + hw, top, b.door) && !this.box(w, b.x - hw, top - b.h, b.x + hw, b.y, b.door)) { b.y = top; b.stepped = (b.stepped || 0) + up; b.x = nx; b.gr = true; continue; } }
      b.x = s > 0 ? Math.floor((nx + hw - .001) / T) * T - hw - .002 : Math.floor((nx - hw) / T + 1) * T + hw + .002; b.hitX = Math.sign(s); b.hv = b.vx; b.vx = 0; break;
    }
    while (dy) {
      const s = clamp(dy, -5, 5); dy -= s; if (Math.abs(dy) < 1e-6) dy = 0; const ny = b.y + s;
      if (s > 0) {
        if (this.box(w, b.x - hw, ny - 2, b.x + hw, ny, b.door)) { b.y = Math.floor((ny - .01) / T) * T; b.gr = true; b.hitY = 1; b.fallV = b.vy; b.vy = 0; break; }
        if (!b.drop) { const p = this.plat(w, b.x - hw, b.x + hw, b.y, ny); if (p !== null) { b.y = p; b.gr = true; b.onPlat = true; b.hitY = 1; b.fallV = b.vy; b.vy = 0; break; } }
      } else if (this.box(w, b.x - hw, ny - b.h, b.x + hw, ny, b.door)) { let ok = false; if (b.nudge) for (const q of [1, -1, 2, -2, 3, -3, 4, -4]) if (!this.box(w, b.x + q - hw, ny - b.h, b.x + q + hw, b.y, b.door)) { b.x += q; ok = true; break; } if (!ok) { b.y = Math.floor((ny - b.h) / T + 1) * T + b.h + .001; b.hitY = -1; b.vy = 0; break; } }
      b.y = ny;
    }
    /* keep to the ground when walking down a step */
    if (was && !b.gr && b.vy >= 0 && b.step && !b.drop) { for (let k = 1; k <= T + 1; k += 1) { if (this.box(w, b.x - hw, b.y + k - 1, b.x + hw, b.y + k, b.door) || this.plat(w, b.x - hw, b.x + hw, b.y, b.y + k) !== null) { const top = Math.floor((b.y + k - .01) / T) * T; b.stepped = (b.stepped || 0) + b.y - top; b.y = top; b.gr = true; b.vy = 0; break; } } }
    if (b.gr && !b.onPlat) b.onPlat = false; return b;
  },
  /* first solid tile along a line, or null: {x, y, tx, ty, d} */
  ray(w, x, y, a, max, step = 3) { const cx = Math.cos(a), cy = Math.sin(a); for (let d = 0; d <= max; d += step) { const px = x + cx * d, py = y + cy * d; if (w.solidPx(px, py)) { let e = d; for (let q = 0; q < step; q++) { if (!w.solidPx(x + cx * (e - 1), y + cy * (e - 1))) break; e--; } return { x: x + cx * e, y: y + cy * e, tx: Math.floor(px / T), ty: Math.floor(py / T), d: e }; } } return null; },
  clear(w, x0, y0, x1, y1) { const d = hyp(x1 - x0, y1 - y0); return !this.ray(w, x0, y0, Math.atan2(y1 - y0, x1 - x0), d, 5); },
};
const lum = (x, y) => { const l = Light.at(x, y); return clamp(Math.max(l[0], l[1], l[2]) * 1.02, .2, 1); };
/* how a held item is carried */
const carry = it => !it ? 'fists' : it.kind === 'gun' ? 'gun' : it.kind === 'melee' ? (it.style === 'punch' ? 'fists' : it.melee === 'sword' ? 'one' : 'big') : it.kind === 'tool' ? 'one' : 'item';
const arcColor = it => it ? it.glow || (it.icon && it.tier > 2 ? mixHex(it.icon[1], '#ffffff', .35) : '#dfeef5') : '#dfeef5';

/* ---------- anyone with a skeleton: you, friends, villagers, Hollow fighters ---------- */
class Actor {
  constructor(x, y, skin, k = 1) {
    this.x = this.px = x; this.y = this.py = y; this.vx = this.vy = 0; this.w = 10 * k; this.h0 = this.h = 31 * k; this.k = k; this.face = 1; this.st = 'air'; this.stT = 0; this.stD = .4; this.act = null; this.actId = 0; this.jid = 0; this.jk = 'flip'; this.hold = 0; this.aim = 0; this.aimT = 0; this.gr = false; this.step = true; this.door = true; this.crouch = false; this.emo = null; this.emoT = 0; this.landV = 0; this.muz = 0; this.thrust = 0; this.fight = 0; this.hookA = 0; this.flashT = 0; this.alpha = 1; this.S = {}; this.rig = new Rig(skin, { k });
    this.item = null; this.armor = null; this.jetItem = null;
  }
  go(st, d) { if (this.st !== st) { this.st = st; this.stT = 0; } if (d) this.stD = d; }
  begin(k, d, o) { this.act = Object.assign({ k, t: 0, d, p: 0, id: ++this.actId, hit: new Set(), dir: this.aim, n: 0 }, o); this.fight = 3; return this.act; }
  tickBase() { this.px = this.x; this.py = this.y; this.stT += DT; this.emoT += DT; this.muz = Math.max(0, this.muz - DT * 11); this.flashT = Math.max(0, this.flashT - DT); this.fight = Math.max(0, this.fight - DT); this.aimT = Math.max(0, this.aimT - DT); const A = this.act; if (A) { A.t += DT; A.p = A.t / A.d; if (A.p >= 1) { this.lastAct = A; this.act = null; } } }
  get cx() { return this.x; } get cy() { return this.y - this.h0 * .55; }
  shoulder() { return [this.x, this.y - (this.crouch || this.st === 'slide' ? 14 : 21) * this.k]; }
  view(a) {
    const S = this.S, A = this.act; S.x = lerp(this.px, this.x, a); S.y = lerp(this.py, this.y, a); S.vx = this.vx; S.vy = this.vy; S.face = this.face; S.st = this.st; S.stT = this.stT + a * DT; S.stD = this.stD; S.jid = this.jid; S.jk = this.jk; S.hold = this.hold; S.crouch = this.crouch; S.aim = this.aim; S.aiming = this.aimT > 0 && carry(this.item) === 'gun' && !A; S.hold2 = this.noHold ? '' : carry(this.item); S.fight = this.fight > 0; S.emote = this.emo; S.emoteT = this.emoT; S.hookA = this.hookA; S.seat = this.seat; S.dashY = this.dashY; S.turns = this.turns || 1; S.busy = this.fight > 0 || !!this.emo; if (this.landV) { S.land = this.landV; this.landV = 0; } else S.land = 0;
    if (A) { const V = this.av || (this.av = {}); V.k = A.k; V.p = Math.min(1, A.p + a * DT / A.d); V.n = A.n; V.id = A.id; V.dir = A.dir; V.big = A.big; V.arc = A.arc; V.len = A.len; V.spin = A.spin; S.act = V; } else S.act = null; return S;
  }
  frame(a, dt) { this.animate(a, dt); }
  animate(a, dt) { const v = this.view(a); if (this.stepped) { this.rig.stepOff += this.stepped; this.stepped = 0; } this.rig.update(v, dt); }
  look() { const o = this.o || (this.o = {}); o.lit = lum(this.x, this.y - 18); o.item = this.item; o.noItem = this.noHold || this.st === 'sleep' || this.st === 'climb'; o.armor = this.armor; o.jet = this.jetItem; o.thrust = this.thrust; o.muzzle = this.muz; o.alpha = this.alpha; return o; }
  draw(e) { this.rig.draw(e, this.look()); if (this.flashT > 0) { e.globalAlpha = Math.min(1, this.flashT * 9) * .8; e.strokeStyle = '#ffffff'; e.lineWidth = this.rig.lw + .4; e.lineCap = e.lineJoin = 'round'; this.rig.skeleton(e, this.rig.J); e.stroke(); e.fillStyle = '#ffffff'; e.beginPath(); e.arc(this.rig.J.head[0], this.rig.J.head[1], this.rig.hr, 0, TAU); e.fill(); e.globalAlpha = 1; } }
  box() { return [this.x - this.w / 2 - 1, this.y - this.h, this.x + this.w / 2 + 1, this.y]; }
}

/* ---------- pockets ---------- */
/* a slot; w is how worn a tool is */
const SL = (k, n, w) => w ? { k, n, w } : { k, n };
const stackOf = k => ITEM[k] ? ITEM[k].stack || 1 : 1;
const Bag = {
  add(inv, k, n, from = 0, to = inv.length, w = 0) { const m = stackOf(k); for (let i = from; i < to && n > 0; i++) { const s = inv[i]; if (s && s.k === k && s.n < m) { const q = Math.min(n, m - s.n); s.n += q; n -= q; } } for (let i = from; i < to && n > 0; i++) if (!inv[i]) { const q = Math.min(n, m); inv[i] = SL(k, q, w); n -= q; } return n; },
  count(inv, want) { let n = 0; for (const s of inv) if (s && matches(s.k, want)) n += s.n; return n; },
  take(inv, want, n) { for (let i = inv.length - 1; i >= 0 && n > 0; i--) { const s = inv[i]; if (s && matches(s.k, want)) { const q = Math.min(n, s.n); s.n -= q; n -= q; if (!s.n) inv[i] = null; } } return n; },
  room(inv, k, n) { const m = stackOf(k); for (const s of inv) { if (!s) n -= m; else if (s.k === k) n -= m - s.n; if (n <= 0) return true; } return n <= 0; },
  sort(inv, from) { const a = inv.slice(from).filter(Boolean), out = []; for (const s of a) { const m = stackOf(s.k); let n = s.n; for (const o of out) if (o.k === s.k && o.n < m) { const q = Math.min(n, m - o.n); o.n += q; n -= q; if (!n) break; } if (n) out.push(SL(s.k, n, s.w)); } const O = Object.keys(CATS); out.sort((x, y) => { const a = ITEM[x.k], b = ITEM[y.k]; return O.indexOf(a.kind) - O.indexOf(b.kind) || b.rar - a.rar || a.id - b.id; }); for (let i = from; i < inv.length; i++) inv[i] = out[i - from] || null; },
};

/* ---------- what gear, charms and brews add up to ---------- */
const STAT0 = { dmg: 0, aspd: 0, speed: 0, crit: 5, def: 0, regen: 0, ereg: 0, hp: 0, energy: 0, jump: 0, djump: 0, mine: 0, light: 0, magnet: 0, lava: 0, gills: 0, climb: 0, nofall: 0, thorns: 0, leech: 0, slowmo: 0, kick: 0, luck: 0, compass: 0, dash: 0, fuel: 0, warm: 0, cool: 0 };
const SETFX = { fiber: { speed: 15 }, bark: {}, flint: { thorns: 25 }, cuprel: { mine: 25 }, ferrox: {}, cryon: { warm: 1 }, solite: { cool: 1 }, verdite: {}, coralite: { gills: 1 }, voltite: { ereg: 40 }, cindrite: { lava: 1 }, prismite: {}, astralite: { djump: 1, fuel: 40 }, umbrite: { dash: 1 }, sunforged: { light: 1 } };
const BUFFX = { swift: { speed: 25 }, skybound: { jump: 30 }, ironhide: { def: 14 }, rage: { dmg: 20 }, keen: { crit: 15 }, regrowth: { regen: 2.2 }, feather: { nofall: 1 }, nightlight: { light: 1 }, gills: { gills: 1 }, coldward: { warm: 1 }, heatward: { cool: 1 }, fortune: { luck: 30 }, miner: { mine: 35 }, charged: { ereg: 100 }, mending: { regen: 5 }, cozy: { regen: 1.4 }, rested: { dmg: 10, speed: 10, ereg: 10, mine: 10 }, chill: { speed: -28 }, shock: { speed: -12 }, dimmed: { light: -1 } };
function calcStats(p, G) {
  const s = Object.assign({}, STAT0), add = o => { if (o) for (const k in o) s[k] = (s[k] || 0) + o[k]; }; let set = null, n = 0;
  for (const q of ['head', 'chest', 'legs', 'boots']) { const it = ITEM[p.gear[q]]; if (it) { s.def += it.def; if (set === null || set === it.set) { set = it.set; n++; } } }
  p.set = n === 4 ? set : null; if (p.set) add(SETFX[p.set]); for (const k of p.acc) if (k && ITEM[k]) add(ITEM[k].stats); for (const b in p.buffs) add(BUFFX[b]);
  if (p.set === 'solite' && Env.night < .4 && Env.depth < .5) s.dmg += 25; if (G && G.perks) add(G.perks()); s.djump = s.djump > 0 ? 1 : 0; return s;
}
