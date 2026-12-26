'use strict';
/* Tools wear out. Every material lasts a different while, a bar on the slot shows how long, and in the end it snaps. Mending costs a little of what it is made of. */
const DURA = [90, 150, 260, 360, 460, 560, 680, 800, 960, 1150, 1400, 1700, 2100, 3000];
const Wear = {
  max(k) { const it = ITEM[k]; return it && it.kind === 'tool' ? DURA[clamp(it.tier || 0, 0, DURA.length - 1)] : 0; },
  left(s) { return Math.max(0, this.max(s.k) - (s.w || 0)); },
  col: u => u > .5 ? '#7dff8a' : u > .22 ? '#ffd24a' : '#ff5a5a',
  /* n: how much this took out of the tool in hand */
  use(p, n = 1) {
    if (Game.creative || !p || p !== Game.me) return; const i = p.sel, s = p.inv[i], M = s && this.max(s.k); if (!M) return; const a = this.left(s); s.w = (s.w || 0) + n; const b = this.left(s), it = ITEM[s.k]; UI.dirty = 1;
    if (b > 0) { if (a > M * .12 && b <= M * .12) { UI.toast(`Your ${it.name} is about to break.`, '#ffb35a'); Snd.at('clink', p.x, p.y); } return; }
    p.inv[i] = null; Snd.at('break', p.x, p.y); Snd.at('clink', p.x, p.y); const [x, y] = p.shoulder(); FX.chips(x + p.face * 14, y, it.icon && it.icon[1] || '#c9d6e2', 16, 170); FX.spark(x + p.face * 14, y, '#ffffff', 10, 160); FX.text(p.x, p.y - 46, 'Snap!', '#ff8a7a', 1.2); Cam.shake(.2); Game.ev('snap'); p.mine = null;
    /* the next one of its kind comes to hand by itself */
    let j = -1; p.inv.forEach((q, m) => { const t = q && ITEM[q.k]; if (t && t.kind === 'tool' && t.tool === it.tool && (j < 0 || t.pow > ITEM[p.inv[j].k].pow)) j = m; }); if (j >= 0) { p.inv[i] = p.inv[j]; p.inv[j] = null; UI.toast(`Your ${it.name} broke. You took out your ${ITEM[p.inv[i].k].name}.`, '#ffb35a'); } else UI.toast(`Your ${it.name} broke. Craft a new one.`, '#ff8a7a'); p.refresh();
  },
  cost(s) { const r = RECIPES.find(q => q.out === s.k); if (!r) return null; const [k, n] = r.in[0]; return { r, k, n: Math.max(1, Math.ceil(n * (s.w || 0) / this.max(s.k) * .5)) }; },
  mend(i) { const p = Game.me, s = p.inv[i], c = s && this.cost(s); if (!c || !s.w || !Game.stations().has(c.r.st) || Bag.count(p.inv, c.k) < c.n) { Snd.ui('error'); return; } Bag.take(p.inv, c.k, c.n); delete s.w; Snd.ui('craft'); FX.spark(p.x, p.y - 20, '#ffcf5a', 12, 130); UI.toast(`Your ${ITEM[s.k].name} is as good as new.`, '#8dffb0'); UI.dirty = 1; },
  /* the row under the bag */
  list() {
    const B = document.querySelector('.mends'); if (!B) return; const p = Game.me, L = p.inv.map((s, i) => [s, i]).filter(([s]) => s && s.w && s.w >= this.max(s.k) * .1).sort((a, b) => this.left(a[0]) / this.max(a[0].k) - this.left(b[0]) / this.max(b[0].k)).slice(0, 3), S = L.length ? Game.stations() : null, sig = L.map(([s, i]) => { const c = this.cost(s); return [i, s.k, c && c.n, c && S.has(c.r.st), c && Bag.count(p.inv, c.k) >= c.n].join(); }).join('|'); if (B.sig === sig) return; B.sig = sig; B.textContent = ''; B.hidden = !L.length || Game.creative; if (B.hidden) return; B.append(el('h3', '', 'Worn tools'));
    for (const [s, i] of L) { const c = this.cost(s); if (!c) continue; const near = S.has(c.r.st), have = Bag.count(p.inv, c.k) >= c.n, b = el('button', 'mend' + (near && have ? '' : ' no')), ic = el('i'), t = el('span'), nm = c.k[0] === '#' ? GROUPN[c.k] : ITEM[c.k].name; b.type = 'button'; ic.style.backgroundImage = UI.icon(s.k); t.append(el('b', '', `Mend for ${c.n} ${nm}`), el('em', '', !near ? `Needs a ${STATIONS[c.r.st]} nearby` : !have ? `You have ${fmt(Bag.count(p.inv, c.k))}` : `${ITEM[s.k].name}, ${this.left(s)} of ${this.max(s.k)} left`)); b.append(ic, t); b.onclick = () => this.mend(i); B.append(b); }
  },
};
{
  const dg = Game.dig, dm = Game.damage, sc = Game.scoop, pt = UI.paint, tp = UI.tip, ds = UI.desc, iv = UI.W.inv, cr = UI.crafts;
  Game.dig = function (p, x, y, it, wall) { const w = this.world, own = p === this.me && it && it.kind === 'tool' && !this.creative, a = own ? wall ? w.bgAt(x, y) : w.fgAt(x, y) : 0; const r = dg.call(this, p, x, y, it, wall); if (a && (wall ? w.bgAt(x, y) : w.fgAt(x, y)) !== a) Wear.use(p, !wall && BLOCKS[a].trunk ? 2 : 1); return r; };
  Game.damage = function (e, d, o) { const p = this.me, A = p && p.act; if (o && o.by === p && A && A.k === 'tool' && !A.worn) { A.worn = 1; Wear.use(p, 1); } return dm.call(this, e, d, o); };
  if (sc) Game.scoop = function (p, ...a) { const r = sc.call(this, p, ...a); if (r) Wear.use(p, 1); return r; };
  UI.paint = function () { pt.call(this); for (const s of this.slots) { const v = this.get(s), M = v && v.w ? Wear.max(v.k) : 0, g = M ? Math.ceil((1 - v.w / M) * 40) : 0; if (g === (s.lw || 0)) continue; s.lw = g; if (!s.wb) { s.wb = el('u', 'wrb'); s.e.append(s.wb); } s.wb.style.display = g ? 'block' : 'none'; s.wb.style.setProperty('--w', g / 40); s.wb.style.setProperty('--c', Wear.col(g / 40)); s.wb.classList.toggle('lo', g > 0 && g < 6); } };
  UI.desc = function (it) { const o = ds.call(this, it), M = Wear.max(it.key); if (M) o.splice(1, 0, [`Lasts for ${fmt(M)} uses`, 'st']); return o; };
  UI.tip = function (v, ev) { tp.call(this, v, ev); if (v && v.w && Wear.max(v.k)) { const p = [...$('tip').querySelectorAll('p')].find(q => /^Lasts for/.test(q.textContent)); if (p) { const u = Wear.left(v) / Wear.max(v.k); p.textContent = `Durability ${fmt(Wear.left(v))} of ${fmt(Wear.max(v.k))}`; p.style.color = Wear.col(u); } } };
  UI.W.inv = function (B, ...a) { const r = iv.call(this, B, ...a); const H = [...B.querySelectorAll('.hint')].find(q => /^Shift-click moves/.test(q.textContent)); if (H) { const m = el('div', 'mends'); m.hidden = true; H.after(m); } return r; };
  UI.crafts = function (...a) { Wear.list(); return cr.apply(this, a); };
}
