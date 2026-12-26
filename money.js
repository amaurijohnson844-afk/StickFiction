'use strict';
/* Dollars. Your town earns them, creatures drop them, and every other people takes them:
   for goods from their stores and for calling new people to your town. */
const CASHMAX = 1e14;
addItem('cash', 'Dollar bills', 'special', { icon: ['bill', '#5fd884'], stack: 1000, rar: 1, desc: 'Goes straight to your money. Spend it in shops or call new people to your town.' });
const bucks = (n, full) => { n = Math.max(0, Math.floor(n + 1e-6)); if (full || n < 1e6) return '$' + n.toLocaleString('en-US'); const [u, s] = n >= 1e12 ? [1e12, 'T'] : n >= 1e9 ? [1e9, 'B'] : [1e6, 'M'], v = n / u, d = v >= 100 ? 0 : v >= 10 ? 1 : 2, m = 10 ** d; return '$' + (Math.floor(v * m) / m).toFixed(d).replace(/\.0+$/, '') + s; };
/* prices people can say out loud: 1,140 becomes 1,150 */
const nice = n => { if (n < 10) return Math.max(1, Math.round(n)); const e = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1), s = e / 2 >= 1 ? e / 2 : 1; return Math.round(n / s) * s; };

/* ---------- the look of a bill: our own money, with a stick figure on it ---------- */
FONT['$'] = '.#####...##...#####.'; if (!FONT[',']) FONT[','] = '.............#..#...'; if (!FONT['.']) FONT['.'] = '................#...';
const glyphs = (g, s, x, y, c) => { g.fillStyle = c; for (const ch of s) { const f = FONT[ch]; if (f) for (let i = 0; i < 20; i++) if (f[i] === '#') g.fillRect(x + (i & 3), y + (i >> 2), 1, 1); x += 5; } };
const BILC = { ink: '#07351f', dark: '#15713f', mid: '#3fb56a', lite: '#7fdf9a', pap: '#c9f7cf', hi: '#f0fff0' };
function billOn(g, x, y, w, h, tag, o = {}) {
  const C = o.gold ? { ink: '#4a2c06', dark: '#94600f', mid: '#d99a2a', lite: '#ffd46a', pap: '#fff0b8', hi: '#fffbe8' } : BILC, R0 = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(x + a, y + b, c, d); }, cx = w >> 1, cy = h >> 1, ry = (h >> 1) - 2, rx = Math.min(ry + 1, w * .2);
  R0(1, 0, w - 2, h, C.ink); R0(0, 1, w, h - 2, C.ink); R0(1, 1, w - 2, h - 2, C.pap); R0(1, 1, w - 2, 1, C.hi); R0(2, 2, w - 4, h - 4, C.mid); R0(3, 3, w - 6, h - 6, C.lite); g.fillStyle = C.mid; for (let j = 3; j < h - 3; j++) for (let i = 3; i < w - 3; i++) if ((i + j * 2) % 5 === 0) g.fillRect(x + i, y + j, 1, 1);
  for (let j = -ry; j <= ry; j++) { const q = Math.round(rx * Math.sqrt(1 - j * j / ((ry + .4) * (ry + .4)))); R0(cx - q, cy + j, q * 2 + (w & 1), 1, C.dark); if (q > 1) R0(cx - q + 1, cy + j, q * 2 - 2 + (w & 1), 1, Math.abs(j) === ry ? C.dark : C.hi); }
  const k = Math.max(1, Math.round(ry * .38)); g.fillStyle = C.ink; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (i * i + j * j <= k * k + .6) g.fillRect(x + cx + i - (w & 1 ? 0 : 0), y + cy - Math.round(ry * .24) + j, 1, 1); const sy = cy - Math.round(ry * .24) + k + 1; for (let j = sy; j < cy + ry; j++) { const q = Math.min(Math.round(rx * .62), 1 + (j - sy)); R0(cx - q, j, q * 2 + 1, 1, C.ink); }
  if (tag) { const n = tag.length * 5 - 1; if (h >= 22) { glyphs(g, tag, x + 5, y + 5, C.ink); glyphs(g, tag, x + w - 5 - n, y + h - 10, C.ink); glyphs(g, '$', x + w - 9, y + 5, C.dark); glyphs(g, '$', x + 5, y + h - 10, C.dark); } else { glyphs(g, tag, x + 3, y + ((h - 5) >> 1), C.ink); glyphs(g, tag, x + w - 3 - n, y + ((h - 5) >> 1), C.ink); } }
}
IP.bill = p => { const c = mkCanvas(20, 20), g = c.getContext('2d'); g.save(); billOn(g, 2, 2, 17, 9, ''); billOn(g, 0, 7, 18, 10, ''); g.restore(); const d = g.getImageData(0, 0, 20, 20).data; for (let i = 0; i < 400; i++) if (d[i * 4 + 3] > 40) p.set(i % 20, (i / 20) | 0, (255 << 24 | d[i * 4 + 2] << 16 | d[i * 4 + 1] << 8 | d[i * 4]) >>> 0); };
const _bl = new Map(), billArt = (w, h, tag, gold) => { const k = w + ',' + h + tag + (gold ? 1 : 0); let c = _bl.get(k); if (!c) { c = mkCanvas(w, h); billOn(c.getContext('2d'), 0, 0, w, h, tag, { gold }); _bl.set(k, c); } return c; };
/* one bill, a few, a wad, or a pile: what lies on the ground depends on how much it is */
const pileArt = n => {
  const l = n < 15 ? 0 : n < 60 ? 1 : n < 400 ? 2 : n < 5e4 ? 3 : 4, k = 'p' + l; let c = _bl.get(k); if (c) return c; c = mkCanvas(38, 28); const g = c.getContext('2d'); if (l === 0) billOn(g, 7, 14, 24, 12, '$'); else if (l === 1) { billOn(g, 3, 8, 24, 12, '$'); billOn(g, 11, 11, 24, 12, '$'); billOn(g, 6, 15, 24, 12, '$'); }
  else { const wad = (x, y) => { g.fillStyle = BILC.ink; g.fillRect(x, y, 22, 10); for (let j = 1; j < 9; j++) { g.fillStyle = j === 1 ? BILC.hi : j < 4 ? BILC.lite : j & 1 ? BILC.pap : BILC.mid; g.fillRect(x + 1, y + j, 20, 1); } g.fillStyle = '#fff3dc'; g.fillRect(x + 8, y + 1, 6, 8); g.fillStyle = '#e0b04a'; g.fillRect(x + 8, y + 1, 1, 8); g.fillRect(x + 13, y + 1, 1, 8); glyphs(g, '$', x + 9, y + 3, BILC.dark); }; for (const [x, y] of l === 2 ? [[8, 17]] : l === 3 ? [[1, 17], [15, 17], [8, 8]] : [[-3, 18], [19, 18], [8, 18], [2, 10], [14, 10], [8, 2]]) wad(x, y); }
  _bl.set(k, c); return c;
};
const billEl = (w, h, tag, s, gold) => { const v = el('canvas', 'bil'); v.width = w; v.height = h; v.style.width = w * s + 'px'; v.style.height = h * s + 'px'; v.getContext('2d').drawImage(billArt(w, h, tag, gold), 0, 0); return v; };
const priceEl = (n, ok) => { const e = el('span', 'prc' + (ok === false ? ' no' : '')); e.append(billEl(18, 10, '', 1.5), el('b', '', bucks(n))); return e; };

/* ---------- the purse ---------- */
const Cash = {
  sh: 0, rateV: 0, rt: 0, acc: 0,
  get have() { return Civ.D ? Civ.D.cash || 0 : 0; }, can(n) { return Game.creative || this.have >= n; },
  add(n) { const D = Civ.D; if (!D || !(n > 0)) return; const a = D.cash || 0; D.cash = Math.min(CASHMAX, a + n); D.made = (D.made || 0) + n; if (n >= 1) this.bump(); if (a < CASHMAX && D.cash >= CASHMAX) { D.cash = CASHMAX; UI.banner('100 trillion dollars', 'That is every bill there is. The printers have gone home.'); Snd.ui('award'); Game.ev('rich'); } UI.dirty = 1; },
  pay(n) { if (!this.can(n)) return false; if (!Game.creative) Civ.D.cash = Math.max(0, Civ.D.cash - n); UI.dirty = 1; return true; },
  bump() { const e = this.e; if (!e || Game.tick - (this.bt || 0) < 20) return; this.bt = Game.tick; e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); },
  /* bills that come down out of the air */
  rain(x, y, n, k = 10) { k = Math.min(k, Math.max(1, Math.floor(n))); const a = Math.floor(n / k); for (let i = 0; i < k; i++) { Drops.a.push({ k: 'cash', n: i ? a : n - a * (k - 1), x: x + rnd(-50, 50), y: y - rnd(0, 46), px: x, py: y, vx: rnd(-60, 60), vy: rnd(-130, -30), t: 0, wait: .7 + rnd(.5), gr: false, seed: rnd(TAU) }); if (Drops.a.length > 260) Drops.a.shift(); } },
  draw(e, d, x, y) { const c = pileArt(d.n), l = Math.max(lum(x, y), .55); e.save(); e.translate(x, y + 5); if (!d.gr) e.rotate(Math.sin(d.t * 5 + d.seed) * .5); const w = Math.abs(Math.cos(d.t * 4 + d.seed)) * .45 + .55, k = d.gr ? 1 : w; e.globalAlpha = .28 + Math.sin(R.time * 3 + d.seed) * .1; e.fillStyle = '#5fe08a'; e.beginPath(); e.arc(0, -4, 8, 0, TAU); e.fill(); e.globalAlpha = 1; e.drawImage(c, -9.5 * k, -13.4, 19 * k, 14); if (l < 1) { e.globalAlpha = (1 - l) * .5; } e.restore(); e.globalAlpha = 1; },
  /* what comes in every minute */
  boost(n = Civ.D.sum || 0) { return 1.4 ** Math.min(n, 72); },
  rate() { const D = Civ.D; if (!D || Game.rec.guest) return 0; let n = 0; for (const t of D.t) { let a = 0; for (const q of t.pop) a += People.wage(q, t); n += a * (1 + .15 * t.age + .1 * Nat.count('market', t)); } n += Object.keys(D.held).length * 40; for (const c of CIV_KEYS) { const s = Nat.st(c); n += s === 'one' ? 90 : s === 'ally' ? 30 : s === 'pact' ? 20 : 0; } return n * this.boost(); },
  price(n = Civ.D.sum || 0) { return Math.min(CASHMAX, nice(100 * 1.5 ** n)); },
  tick() {
    const D = Civ.D; if (!D || Game.mode !== 'play' || Game.rec.guest) return; if (Game.tick % 60 === 9) { this.rateV = this.rate(); if (this.rateV) { const a = D.cash || 0; if (a < CASHMAX) { D.cash = Math.min(CASHMAX, a + this.rateV / 60); D.made = (D.made || 0) + this.rateV / 60; if (D.cash >= CASHMAX) { D.cash = a; this.add(CASHMAX); } } } }
    if (Game.tick % 30 === 4) { const I = Game.me.inv; for (let i = 0; i < I.length; i++) if (I[i] && I[i].k === 'cash') { this.add(I[i].n); I[i] = null; UI.dirty = 1; } }
  },
  hud(dt) {
    if (!this.e) { const e = this.e = el('div'); e.id = 'cash'; this.cv = el('canvas', 'bil'); this.cv.width = 24; this.cv.height = 12; const m = el('div'); m.append(this.b = el('b'), this.s = el('span')); e.append(this.cv, m); $('vit').insertBefore(e, $('cre')); }
    const on = Game.mode === 'play' && !!Civ.D; this.e.classList.toggle('on', on); if (!on) return; const h = this.have, d = h - this.sh; this.sh = Math.abs(d) < 1 || Math.abs(d) > h * .995 + 1e5 ? h : this.sh + d * Math.min(1, dt * 7); UI.set(this.b, 't', bucks(this.sh)); const r = this.rateV; UI.set(this.s, 't', h >= CASHMAX ? 'All the money there is' : r >= 1 ? `+${bucks(r)} a minute` : ''); const g = h >= 1e9; if (g !== this.gd) { this.gd = g; const c = this.cv.getContext('2d'); c.clearRect(0, 0, 24, 12); c.drawImage(billArt(24, 12, '$', g), 0, 0); this.e.classList.toggle('gold', g); }
  },
};
{
  const a = Bag.add, c = Bag.count, t = Bag.take, r = Bag.room, me = I => Game.me && I === Game.me.inv && Civ.D;
  Bag.add = function (I, k, n, ...q) { if (k === 'cash' && me(I)) { Cash.add(n); return 0; } return a.call(this, I, k, n, ...q); }; Bag.count = function (I, w) { return w === 'cash' && me(I) ? Math.floor(Cash.have) : c.call(this, I, w); };
  Bag.take = function (I, w, n) { if (w === 'cash' && me(I)) { Civ.D.cash = Math.max(0, Cash.have - n); return 0; } return t.call(this, I, w, n); }; Bag.room = function (I, k, n) { return k === 'cash' && me(I) ? true : r.call(this, I, k, n); };
  const pk = UI.pickup, lt = Ents.loot, lc = Loot.chest, pz = Bosses.prize, qs = Civ.quest, wn = Nat.won, ld = Civ.load, hd = UI.hud, ct = Civ.tick;
  UI.pickup = function (k, n) { if (k !== 'cash') return pk.call(this, k, n); const F = $('feed'); let q = this.feedM.get(k); if (!q || !q.e.isConnected) { const e = el('div', 'pk csh'), b = el('b'); e.append(billEl(24, 12, '$', 1.5), b); F.appendChild(e); q = { e, b, n: 0 }; this.feedM.set(k, q); while (F.children.length > 6) F.firstChild.remove(); } q.n += n; q.b.textContent = '+' + bucks(q.n); clearTimeout(q.h); q.h = setTimeout(() => { q.e.classList.add('off'); this.feedM.delete(k); setTimeout(() => q.e.remove(), 400); }, 2600); };
  /* creatures, chests, bosses, favors and battles all pay */
  Ents.loot = function (m, p) { lt.call(this, m, p); if (!m.D.foe || m.side === 'me' || !chance(m.elite ? 1 : .7)) return; Drops.add('cash', Math.max(1, Math.round((2 + Math.pow(m.lvl, 1.25) * 3) * rnd(.6, 1.5) * (m.elite ? 5 : m.side ? 3 : 1))), m.x, m.cy); };
  Loot.chest = function (l, r2) { const L = lc.call(this, l, r2); L.push({ k: 'cash', n: Math.round(18 + Math.pow(clamp(l, 1, 14), 1.5) * 9) }); return L; };
  Bosses.prize = function (m) { pz.call(this, m); if (Math.abs(Game.me.x - m.x) < 2200) Cash.rain(m.x, Math.min(m.cy, Game.me.y - 30), nice(900 * Math.pow(1.45, Math.min(12, m.lvl || 1))), 24); };
  Civ.quest = function (n) { const q = qs.call(this, n); if (q && q.r && !q.r.some(z => z[0] === 'cash')) q.r.push(['cash', nice((q.k === 'boss' ? 2500 : q.k === 'light' ? 400 : 45 + (q.rep || 5) * 6) * (1 + BIOME[CIVS[n.civ].biome].lvl * .25))]); return q; };
  Nat.won = function () { const B = this.b, p = Game.me; wn.call(this); if (B) Cash.rain(p.x, p.y - 60, nice(220 * (1 + B.lv) * B.n / 4), 16); };
  Civ.load = function (rec) { ld.call(this, rec); const D = this.D; if (D.cash === undefined) { let n = 0; for (const t of D.t) n += t.pop.length; D.cash = 100 + n * 60; } if (!D.sum) D.sum = 0; Cash.sh = D.cash; Cash.rateV = Game.rec && Game.world ? Cash.rate() : 0; };
  UI.hud = function (dt) { hd.call(this, dt); Cash.hud(dt); }; Civ.tick = function () { ct.call(this); Cash.tick(); };
}

/* ---------- what every people sells ---------- */
const Shop = {
  _g: new Map(), KIND: { food: 'Food', seed: 'Food', potion: 'Potions', tool: 'Tools', hook: 'Tools', melee: 'Weapons', gun: 'Weapons', armor: 'Armor', mat: 'Materials', dye: 'Materials', block: 'Building', wall: 'Building', furn: 'Building' }, cat(k) { return this.KIND[ITEM[k].kind] || 'Rare'; },
  ROLE: { smith: ['Tools', 'Weapons', 'Armor', 'Materials'], farmer: ['Food'], scholar: ['Potions', 'Rare'], guard: ['Weapons', 'Armor'], elder: ['Building', 'Rare'], child: ['Food'] },
  /* one of these costs so many dollars before anybody haggles */
  base(k) { const i = ITEM[k], r = i.rar || 0; if (i.kind === 'jet') return k === 'jet_puff' ? 900 : k === 'jet_thruster' ? 5200 : 9000 * r; if (i.kind === 'acc') return [200, 400, 1300, 4200, 15000, 60000, 2e5][r]; if (i.kind === 'hook') return 500 * (1 + (i.tier || r) * 1.4); if (i.kind === 'special') return 4200; if (i.kind === 'critter') return 60; return Math.pow(worth(k), 1.4) * 5; },
  off(c) { const s = Nat.st(c); return [1.25, 1.1, 1, .9, .8][Civ.lvl(c)] * (s === 'one' ? .85 : s === 'ally' || s === 'pact' ? .92 : 1); },
  cost(c, q, far) { return Math.max(1, nice(this.base(q.k) * q.n * this.off(c) * (q.x || 1) * (far ? 1.15 : 1))); },
  likes(c, k) { return !!c && CIVS[c].want.includes(k); }, gets(c, k, n) { return Math.floor(this.base(k) * n * (this.likes(c, k) ? .6 : .4) + 1e-6); }, takes(k) { const i = ITEM[k]; return i && k !== 'cash' && i.kind !== 'special'; },
  goods(c) {
    const w = Game.world, day = w.day, key = c + ',' + day + ',' + w.s; let L = this._g.get(key); if (L) return L; if (this._g.size > 60) this._g.clear(); L = []; const C = CIVS[c], r = Rng(ihash(strHash(c), day, w.s & 0xffffff)), t = Civ.tier(c), N = Civ.tn, b = N[t], b0 = N[t - 1], b1 = N[Math.min(11, t + 1)], gl = clamp(1 + (t >> 1), 1, 5), pl = clamp(1 + (t >> 2), 1, 3);
    const add = (n, ks, x) => { for (const k of ks) if (ITEM[k] && !L.some(q => q.k === k)) L.push({ k, n: ITEM[k].stack > 1 ? n : 1, cat: this.cat(k), x }); }, some = (a, n) => r.shuffle(a.filter(k => ITEM[k])).slice(0, n), of = (f, n) => some(ITEMS.filter(f).map(i => i.key), n); for (const k of C.give) add({ Food: 3, Materials: 5, Building: 5 }[this.cat(k)] || 1, [k]);
    add(3, ['bread', ...of(i => i.kind === 'food' && worth(i.key) > 2, 6)]); add(5, ['seed_sunwheat', ...of(i => i.kind === 'seed', 3)]); add(1, ['pot_health_' + pl, 'pot_energy_' + pl]); add(1, of(i => i.kind === 'potion' && i.key.endsWith('_' + pl), 4)); add(1, ['pick_' + b, 'axe_' + b, 'shovel_' + b, 'scoop_' + b, t > 5 ? 'hook_voltite' : 'hook_ferrox']);
    add(1, r.shuffle(['sword_', 'great_', 'spear_', 'hammer_', 'scythe_', 'fists_']).slice(0, 4).map(k => k + b)); add(1, ['sword_' + b1]); add(1, r.shuffle(['blaster', 'scatter', 'stitcher', 'longshot', 'boomer', 'lancer', 'arcgun']).slice(0, 4).map(k => `gun_${k}_${gl}`));
    const A = [ASETS[clamp(t - 1, 0, 14)], ASETS[clamp(t, 0, 14)]]; for (const q of A) if (q) add(1, ['head', 'chest', 'legs', 'boots'].map(k => `arm_${k}_${q.k}`)); add(5, ['bar_' + b0, 'bar_' + b, 'cloth', 'leather', 'stardust', 'glass', 'circuit', 'gear_cuprel', 'wire_cuprel', 'rope']); add(50, of(i => i.kind === 'block' && i.key.endsWith('_' + C.set), 5)); add(50, of(i => i.kind === 'wall' && i.key.endsWith('_' + C.set), 2)); add(1, ['bed_' + C.set, 'door_' + C.set, 'lantern_' + C.set, 'lamp_' + C.set, 'banner_' + C.ban]); add(10, ['wick_plain']); add(1, of(i => i.kind === 'furn' && i.key.endsWith('_' + C.set), 5));
    add(1, ['lifecoil_item', 'voltcell', 'jet_puff'], 1); if (t > 4) add(1, ['jet_thruster'], 1); add(1, of(i => i.kind === 'acc' && !i.key.startsWith('relic_') && (i.rar || 0) >= 2 && (i.rar || 0) <= 2 + (t >> 1), 5)); add(1, of(i => i.kind === 'gun' && (i.rar || 0) >= 3 && i.dmg && worth(i.key) < 40 + t * 26, 2), 1.6); add(1, of(i => i.kind === 'disc', 1), 3); this._g.set(key, L); return L;
  },
  buy(c, q, far) { const n = this.cost(c, q, far), V = Civ.D.spent || (Civ.D.spent = {}), p = Game.me; if (!Cash.pay(n)) { Snd.ui('no'); return false; } Game.give(q.k, q.n); V[c] = (V[c] || 0) + n; Game.ev('trade'); const d = Game.world.day, S = Civ.D.shopd || (Civ.D.shopd = {}); if (S[c] === undefined || S[c][0] !== d) S[c] = [d, 0]; if (S[c][1]++ < 5) Civ.addRep(c, 1); Snd.ui('craft'); if (far) { FX.beam(p.x, p.y, p.x, p.y - 420, CIVS[c].c1, 7, .35); FX.dots(p.x, p.y - 16, CIVS[c].c1, 10, 70); } UI.dirty = 1; return true; },
  sell(c, k, n) { const p = Game.me, h = Bag.count(p.inv, k); n = Math.min(n, h); if (n <= 0) return 0; const m = Game.creative ? 0 : this.gets(c, k, n); Bag.take(p.inv, k, n); if (m) { Cash.add(m); UI.pickup('cash', m); } Game.ev('sold', n); Snd.ui('craft'); UI.dirty = 1; return m; },
};

/* the counter: used when you talk to somebody and in the Market */
UI.shop = function (A, { c, n, far, S = {}, again }) {
  const C = CIVS[c], md = S.md || 'buy', draw = () => again(S), purse = el('div', 'purse'), sg = el('div', 'seg'); for (const [k, s] of [['buy', 'Buy'], ['sell', 'Sell'], ...(n && !n.town ? [['swap', 'Swap goods']] : [])]) sg.append(UI.btn(s, k === md ? 'on' : '', () => { S.md = k; draw(); })); purse.append(billEl(40, 20, '$', 2, Cash.have >= 1e9), el('b', '', Game.creative ? 'Everything is free' : bucks(Cash.have)), sg); A.append(purse);
  const hov = (e, k) => { e.addEventListener('pointerenter', ev => { UI.tip({ k, n: 1 }, ev); }); e.addEventListener('pointermove', ev => UI.tipAt(ev.clientX, ev.clientY)); e.addEventListener('pointerleave', () => UI.tip(null)); }, G = el('div', 'shp');
  if (md === 'swap') { A.append(el('p', 'hint', 'No money involved. New swaps every two days.')); for (const q of Civ.trades(n)) { const V = Civ.V(n.vk), left = 3 - (V.sold[q.key] || 0), have = Bag.count(Game.me.inv, q.c), r = el('div', 'tr'), b = UI.btn(left ? 'Swap' : 'Gone', 'btn sm', () => { Civ.swap(n, q); draw(); }); b.disabled = !left || (!Game.creative && have < q.cn); const i = icn(q.g, q.gn); hov(i, q.g); r.append(i, el('b', '', ITEM[q.g].name), el('span', 'hint', 'for'), icn(q.c, q.cn), el('span', '', ITEM[q.c].name), el('em', have >= q.cn ? 'ok' : '', `${have} / ${q.cn}`), b); A.append(r); } return; }
  if (md === 'sell') {
    const I = Game.me.inv, M = new Map(); for (const s of I) if (s && Shop.takes(s.k)) M.set(s.k, (M.get(s.k) || 0) + s.n); const L = [...M].sort((a, b) => Shop.gets(c, b[0], b[1]) - Shop.gets(c, a[0], a[1])); A.append(el('p', 'hint', `The ${C.n} pay more for ${C.want.filter(k => ITEM[k]).map(k => ITEM[k].name.toLowerCase()).join(', ')}.`)); if (!L.length) A.append(el('p', 'none', 'Your bag is empty.'));
    for (const [k, h] of L) { const all = Shop.gets(c, k, h), one = Shop.gets(c, k, 1), e = el('div', 'gd'), m = el('div'), i = icn(k, h), r = el('div', 'rowb nd'); e.style.setProperty('--r', RARC[ITEM[k].rar || 0]); hov(i, k); m.append(el('b', '', ITEM[k].name)); if (h > 1 && one > 0) { const b = UI.btn('', 'btn sm', () => { Shop.sell(c, k, 1); draw(); }); b.append(el('span', '', 'One'), priceEl(one)); r.append(b); } const b = UI.btn('', 'btn sm', () => { Shop.sell(c, k, h); draw(); }); b.append(el('span', '', h > 1 ? 'All' : 'Sell'), priceEl(all)); b.disabled = !all && !Game.creative; r.append(b); m.append(r); if (Shop.likes(c, k)) m.append(el('span', 'ok2', 'They like this')); e.append(i, m); G.append(e); } A.append(G); return;
  }
  const R0 = n && Shop.ROLE[n.role], L = Shop.goods(c).filter(q => !R0 || R0.includes(q.cat)), ks = [...new Set(L.map(q => q.cat))], ct = ks.includes(S.ct) ? S.ct : ks[0]; if (!L.length) { A.append(el('p', 'none', 'Nothing for sale today.')); return; } const T0 = el('div', 'chips'); for (const k of ks) T0.append(UI.btn(k, k === ct ? 'on' : '', () => { S.ct = k; draw(); })); A.append(T0);
  for (const q of L) { if (q.cat !== ct) continue; const p = Shop.cost(c, q, far), ok = Cash.can(p), e = el('div', 'gd'), m = el('div'), i = icn(q.k, q.n), b = UI.btn('', 'btn sm' + (ok ? ' buy' : ''), () => { if (Shop.buy(c, q, far)) draw(); }); e.style.setProperty('--r', RARC[ITEM[q.k].rar || 0]); hov(i, q.k); b.append(priceEl(p, ok)); b.disabled = !ok; b.setAttribute('aria-label', `Buy ${q.n > 1 ? q.n + ' ' : ''}${ITEM[q.k].name} for ${bucks(p)}`); m.append(el('b', '', ITEM[q.k].name + (q.n > 1 ? ` ×${q.n}` : '')), b); e.append(i, m); G.append(e); }
  A.append(G, el('p', 'hint', 'New goods every morning. Friends pay less.'));
};
