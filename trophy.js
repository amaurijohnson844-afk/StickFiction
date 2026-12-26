'use strict';
/* Achievements as something to look at: a wire of bulbs that lights up, pixel medals, and a proper moment when you earn one. */
const TCAT = { go: ['Explore', '#3fe6ff'], make: ['Build', '#ffb84d'], move: ['Moves', '#c58bff'], fight: ['Fight', '#ff5a8a'], folk: ['People', '#8dffb0'], space: ['Space', '#8f9bff'] };
/* metal, shine, shade, name, how rare */
const TTIER = [null, ['#c9804a', '#ffc58f', '#6e3b1e', 'Bronze'], ['#a9bccb', '#f4fbff', '#53677a', 'Silver'], ['#ffc23d', '#fff2b0', '#a35f10', 'Gold'], ['#ff7ad0', '#ffffff', '#6a2bb0', 'Sunlit']];
/* id: group, metal, picture */
const TINFO = {
  awake: ['go', 1, 'lamp_dawnoak'], highjump: ['go', 1, 'feather'], deep: ['go', 2, 'scoop_magma'], hollow: ['go', 3, 'hollowash'], sky: ['go', 2, 'windsilk'], walk: ['go', 2, 'fence_dawnoak'], biomes: ['go', 2, 'paper'], lift: ['go', 2, 'crystal_tideglass'],
  wood: ['make', 1, 'axe_twig'], dig: ['make', 1, 'pick_twig'], build: ['make', 1, 'plank_dawnoak'], room: ['make', 1, 'bed_dawnoak'], craft: ['make', 1, 'gear_cuprel'], bench: ['make', 1, 'st_bench'], forge: ['make', 1, 'st_forge'], armor: ['make', 2, 'plate_ferrox'], sets5: ['make', 2, 'cloth'], sets15: ['make', 4, 'plate_sunsteel'], car: ['make', 2, 'garage'], grid: ['make', 2, 'miner'], cook: ['make', 1, 'moonsquash_soup'], codex: ['make', 3, 'shelf_dawnoak'], bug: ['make', 1, 'scoop_twig'], fish: ['make', 1, 'scoop_water'],
  flip: ['move', 1, 'wire_cuprel'], break: ['move', 1, 'platform_dawnoak'], wall: ['move', 1, 'ladder'], jet: ['move', 2, 'core_storm'], hook: ['move', 2, 'hook_cuprel'], pogo: ['move', 2, 'globgel'], perfect: ['move', 2, 'silk'], parry: ['move', 2, 'plate_voltite'],
  slay: ['fight', 1, 'sword_twig'], slay500: ['fight', 3, 'gun_blaster_5'], punch: ['fight', 1, 'bone'], duel: ['fight', 1, 'tusk'], pvp: ['fight', 2, 'banner_crimson'], battle: ['fight', 2, 'banner_scarlet'], aced: ['fight', 2, 'gun_boomer_3'], boss1: ['fight', 2, 'trophy_thornmother'], boss7: ['fight', 3, 'trophy_cinderwing'], excal: ['fight', 3, 'excalibur'], sunrise: ['fight', 4, 'dawnheart'],
  civ1: ['folk', 1, 'flower_suncup'], civ5: ['folk', 3, 'flower_redwick'], town: ['folk', 1, 'beacon'], town8: ['folk', 2, 'table_dawnoak'], age: ['folk', 3, 'neon_crimson'], coop: ['folk', 1, 'chair_dawnoak'], friends: ['folk', 1, 'sofa_dawnoak'], nation: ['folk', 2, 'banner_scarlet'], soldier: ['folk', 2, 'sword_ferrox'], treaty: ['folk', 2, 'paper'], held: ['folk', 3, 'ballista'], unite: ['folk', 4, 'core_radiant'], summon: ['folk', 1, 'door_dawnoak'], baby: ['folk', 2, 'cloth'], grown: ['folk', 2, 'sapling_dawnoak'], million: ['folk', 2, 'cash'], rich: ['folk', 4, 'cash'], grow: ['folk', 2, 'roof_crimson'],
  ship: ['space', 2, 'ship_engine'], space: ['space', 2, 'ship_cabin'], planet: ['space', 2, 'stardust'], worlds: ['space', 3, 'ship_wings'],
};
const TRANK = [[0, 'Unlit'], [.08, 'Spark'], [.2, 'Filament'], [.35, 'Lantern'], [.55, 'Beacon'], [.75, 'Daybreak'], [1, 'The sun itself']];
{ const f = (id, o) => { const a = ACH.find(q => q[0] === id); if (a) Object.assign(a, o); }; f('friends', { 1: 'Party line' }); f('grow', { 1: 'Boom town' }); f('pvp', { 2: 'Win 5 duels against other players.', 4: 5 }); }
const Trophy = {
  c: {}, q: [], busy: 0, info(a) { const i = TINFO[a[0]] || ['go', 1, 'stardust']; return { g: i[0], t: i[1], k: ITEM[i[2]] ? i[2] : 'stardust', c: TCAT[i[0]][1] }; },
  date(t) { try { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } },
  /* a medal, dot by dot: 48 by 56, the shape tells you the metal */
  edge(t, a) { if (t === 1) return 20; if (t === 2) { const s = Math.PI / 4, b = ((a % s) + s) % s - s / 2; return 19.4 / Math.cos(b); } if (t === 3) return 19.2 + 2.6 * Math.cos(a * 10); const s = Math.PI / 4, b = Math.abs(((a + Math.PI / 2) % s + s) % s - s / 2) / (s / 2); return 15.5 + 7.6 * Math.pow(b, 1.5); },
  paint(a, on) {
    const id = a[0] + (on ? 1 : 0); if (this.c[id]) return this.c[id]; const { t, k, c } = this.info(a), M = TTIER[t], cv = document.createElement('canvas'); cv.width = 48; cv.height = 56; const g = cv.getContext('2d'), X = 24, Y = 24, px = (x, y, q) => { g.fillStyle = q; g.fillRect(x, y, 1, 1); };
    const rim = on ? M[0] : '#24414b', hi = on ? M[1] : '#38606d', lo = on ? M[2] : '#132a33', cloth = on ? c : '#1c3640', dk = on ? mixHex(c, '#05090f', .45) : '#122730';
    for (const s of [-1, 1]) for (let y = 34; y < 56; y++) for (let x = 0; x < 11; x++) { const xx = X + s * (4 + x + ((y - 34) >> 2)) - (s < 0 ? 1 : 0), cut = 55 - Math.abs(x - 5); if (y > cut) continue; px(xx, y, x === 0 || x === 10 ? dk : (x === 5) ? mixHex(cloth, '#ffffff', on ? .35 : .08) : y < 42 ? dk : cloth); }
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const dx = x + .5 - X, dy = y + .5 - Y, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx), R = this.edge(t, an); if (r > R + 1) continue; const l = -(dx * .6 + dy * .8) / (r || 1); if (r > R) { px(x, y, '#05090f'); continue; } if (r > 16) { px(x, y, r > R - 1.2 ? (l > .1 ? hi : lo) : l > .55 ? hi : l < -.55 ? lo : rim); continue; } if (r > 14.6) { px(x, y, l > 0 ? lo : hi); continue; } const f = on ? mixHex(mixHex(c, '#05090f', .72), c, clamp((14 - dy) / 46, 0, .5)) : '#0a1d25'; px(x, y, f); }
    if (on) { g.globalAlpha = .3; for (let i = 0; i < 12; i++) if (i & 1) { const an = i / 12 * TAU; for (let r = 4; r < 14; r++) for (let w = -r * .13; w <= r * .13; w++) { const x = Math.round(X - .5 + Math.cos(an) * r - Math.sin(an) * w), y = Math.round(Y - .5 + Math.sin(an) * r + Math.cos(an) * w); px(x, y, c); } } g.globalAlpha = 1; }
    const ic = iconOf(ITEM[k]), s = document.createElement('canvas'); s.width = ic.width; s.height = ic.height; const q = s.getContext('2d'); q.drawImage(ic, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = on ? '#05090f' : '#2c505c'; q.fillRect(0, 0, 99, 99); const ix = X - ic.width / 2, iy = Y - ic.height / 2; if (on) { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(s, ix + i, iy + j); g.drawImage(ic, ix, iy); } else g.drawImage(s, ix, iy);
    if (on && t > 2) for (const [x, y] of t > 3 ? [[8, 8], [39, 11], [36, 38]] : [[9, 10], [38, 34]]) { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) px(x + i, y + j, '#ffffff'); }
    return this.c[id] = cv;
  },
  medal(a, on, cls) { const e = el('span', 'md' + (cls ? ' ' + cls : '')), s = this.paint(a, on), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); e.append(c); return e; },
  /* the wire on top: one bulb for each, lit in the color of its group */
  wire(A) {
    const n = ACH.length, W = 880, rows = 2, per = Math.ceil(n / rows), svg = ['<svg viewBox="0 0 880 104" aria-hidden="true" preserveAspectRatio="xMidYMid meet">']; const sag = (u, r) => 14 + r * 46 + Math.pow(Math.sin(u * Math.PI * 4), 2) * 12;
    for (let r = 0; r < rows; r++) { let d = ''; for (let i = 0; i <= 80; i++) d += (i ? 'L' : 'M') + (i / 80 * W).toFixed(0) + ' ' + sag(i / 80, r).toFixed(1); svg.push(`<path class="ww" d="${d}"/>`); }
    ACH.forEach((a, i) => { const r = Math.floor(i / per), m = Math.min(per, n - r * per), u = ((i % per) + .5) / m, x = Math.round(u * W), y = Math.round(sag(u, r)), on = A[a[0]], c = this.info(a).c; svg.push(`<g class="bu${on ? ' on' : ''}" style="--c:${c};--i:${i}">${on ? `<circle cx="${x}" cy="${y + 14}" r="13" class="gl"/>` : ''}<path class="bs" d="M${x - 2} ${y}h4v5h-4z"/><path class="bg" d="M${x - 3} ${y + 5}h6v2h2v2h2v7h-2v3h-2v2h-6v-2h-2v-3h-2v-7h2v-2h2z"/></g>`); });
    const e = el('div', 'twire'); e.innerHTML = svg.join('') + '</svg>'; return e;
  },
  card(a, A) {
    const on = A[a[0]], i = this.info(a), e = el('div', 'tc' + (on ? ' on t' + i.t : '')); e.style.setProperty('--c', i.c); e.style.setProperty('--m', TTIER[i.t][0]); const b = el('div', 'tb'); b.append(el('b', '', a[1]), el('span', '', a[2])); const play = Game.mode === 'play', v = Math.min(a[4], Game.st[a[3]] || 0);
    if (on) { const f = el('em', 'tw'); f.append(el('i', '', TTIER[i.t][3]), el('span', '', on > 1e9 ? this.date(on) : 'Earned')); b.append(f); } else if (a[4] > 1 && play) { const p = el('div', 'tp'), q = el('i'); q.style.width = v / a[4] * 100 + '%'; p.append(q); b.append(p, el('em', '', `${fmt(v)} of ${fmt(a[4])}`)); } else b.append(el('em', 'lk', TTIER[i.t][3]));
    e.append(this.medal(a, on), b); return e;
  },
  /* ---- the moment itself ---- */
  show(a) { this.q.push(a); if (!this.busy) this.next(); },
  next() {
    const a = this.q.shift(); if (!a) { this.busy = 0; return; } this.busy = 1; const i = this.info(a), e = el('div', 'aw t' + i.t + (Game.boss ? ' low' : '')); e.setAttribute('role', 'status'); e.style.setProperty('--c', i.c); e.style.setProperty('--m', TTIER[i.t][0]); const r = el('span', 'rays'), m = this.medal(a, 1, 'big'), b = el('div', 'awt'); r.innerHTML = '<svg viewBox="-60 -60 120 120" aria-hidden="true">' + Array.from({ length: 12 }, (_, k) => `<path d="M-5 -58L5 -58L1.5 -18L-1.5 -18Z" transform="rotate(${k * 30})"/>`).join('') + '</svg>'; b.append(el('em', '', `${TTIER[i.t][3]} achievement`), el('b', '', a[1]), el('span', '', a[2])); const w = el('div', 'awm'); w.append(r, m); e.append(w, b); for (let k = 0; k < 14; k++) { const s = el('i', 'sp'); s.style.setProperty('--a', k * 25.7 + 'deg'); s.style.setProperty('--d', 60 + (k * 37 % 50) + 'px'); w.append(s); } $('ui').append(e);
    const p = Game.me; if (p && Game.mode === 'play') { FX.ring(p.x, p.y - 16, i.c, 54, .6, 3); FX.ring(p.x, p.y - 16, TTIER[i.t][0], 34, .5, 2); FX.spark(p.x, p.y - 20, TTIER[i.t][0], 16 + i.t * 6, 190, { white: 1 }); } if (i.t > 2) setTimeout(() => Snd.ui('discover'), 420);
    const T0 = this.q.length ? 3200 : 5200; setTimeout(() => e.classList.add('off'), T0); setTimeout(() => { e.remove(); this.next(); }, T0 + 480);
  },
};
UI.award = a => Trophy.show(a);
UI.W.ach = function (B) {
  const A = Store.get('ach', {}), got = ACH.filter(a => A[a[0]]), k = got.length / ACH.length, S = this.achS || (this.achS = { g: 'all' }), rk = [...TRANK].reverse().find(r => k >= r[0]), nx = TRANK[TRANK.indexOf(rk) + 1]; const H = el('div', 'thead'); H.append(Trophy.wire(A));
  const L = el('div', 'trk'), n = el('div', 'tn'); n.append(el('b', '', String(got.length)), el('span', '', `of ${ACH.length} lit`)); const r = el('div', 'trnk'); r.append(el('b', '', rk[1])); if (nx) { const need = Math.ceil(nx[0] * ACH.length) - got.length; r.append(el('span', '', `${need} more to reach ${nx[1]}`)); } else r.append(el('span', '', 'You lit every one of them.')); const m = el('div', 'tm'); for (let t = 1; t < 5; t++) { const all = ACH.filter(a => Trophy.info(a).t === t), q = el('span'); q.style.setProperty('--m', TTIER[t][0]); q.append(el('i'), el('b', '', `${all.filter(a => A[a[0]]).length}/${all.length}`), el('em', '', TTIER[t][3])); m.append(q); } L.append(n, r, m); H.append(L); B.append(H);
  /* what is almost there */
  if (Game.mode === 'play' && !Game.creative) { const N = ACH.filter(a => !A[a[0]] && a[4] > 1 && Game.st[a[3]] > 0).map(a => [a, Math.min(1, Game.st[a[3]] / a[4])]).sort((a, b) => b[1] - a[1]).slice(0, 3); if (N.length) { const g = el('div', 'tcs near'); for (const [a] of N) g.append(Trophy.card(a, A)); B.append(el('h3', '', 'Nearly there'), g); } } else if (Game.creative) B.append(el('p', 'hint', 'Creative worlds do not light any bulbs.'));
  const T0 = el('div', 'tabs tk'), G = el('div', 'tcs'), draw = () => { G.textContent = ''; const I = ACH.filter(a => S.g === 'all' || Trophy.info(a).g === S.g).map((a, i) => [a, i]).sort((x, y) => (A[y[0][0]] ? 1 : 0) - (A[x[0][0]] ? 1 : 0) || x[1] - y[1]); I.forEach(([a], i) => { const c = Trophy.card(a, A); c.style.setProperty('--i', Math.min(i, 18)); G.append(c); }); };
  for (const [g, nm, c] of [['all', 'All', '#fff3dc'], ...Object.entries(TCAT).map(([q, v]) => [q, v[0], v[1]])]) { const I = ACH.filter(a => g === 'all' || Trophy.info(a).g === g), b = this.btn('', g === S.g ? 'on' : '', () => { S.g = g; for (const q of T0.children) q.classList.toggle('on', q === b); draw(); }); b.style.setProperty('--c', c); b.append(el('span', '', nm), el('em', '', `${I.filter(a => A[a[0]]).length}/${I.length}`)); T0.append(b); } B.append(T0, G); draw();
};
/* ---- what stays with you: a pickaxe and an axe never fall out of your bag ---- */
const KEEPS = k => { const it = ITEM[k]; return !!it && it.kind === 'tool' && (it.tool === 'pick' || it.tool === 'axe'); };
