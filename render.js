'use strict';
/* The picture. The world is painted at low resolution on small canvases, then a chain of WebGL2
   shaders lights it, floods it, lets the sun shine through and over it, and scales it up cleanly.
   Coordinates in every intermediate texture run downwards, like the world. */

/* ---------- tiles to pixels ---------- */
const EDGE = [0, 1, 2, 3].map(k => { const a = new Uint8Array(256); for (let i = 0; i < 256; i++) { const g = i / 4, j = Math.floor(g), f = smooth(g - j), v = lerp(h01(j & 63, k, 77), h01((j + 1) & 63, k, 77), f) * .7 + h01(i >> 1, k, 78) * .3; a[i] = Math.min(2, Math.floor(v * 2.7)); } return a; });
const lit = (c, k) => ((c & 0xff000000) | (Math.min(255, (c >> 16 & 255) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0;
const opaque = id => id !== 0 && BLOCKS[id].solid === 1 && !BLOCKS[id].alpha;
const STATIC = new Set(['tube', 'cactus', 'platform', 'ladder', 'fence']);
const isDyn = b => b.id && b.solid !== 1 && !b.furn && !STATIC.has(b.sprite) || b.sprite === 'door';
const _f = new Uint16Array(9), _w = new Uint16Array(9);
/* paints one 12x12 tile into `o` (stride st, offset at0). Returns true if it also glows. */
function paintTile(x, y, m, o, gl, st, at0) {
  const id = _f[4], b = BLOCKS[id], wi = _w[4], X = mod(x, 4) * 12, Y = mod(y, 4) * 12, ex = mod(x, 21) * 12, ey = mod(y, 21) * 12; let glow = false;
  const sU = opaque(_f[1]), sD = opaque(_f[7]), sL = opaque(_f[3]), sR = opaque(_f[5]), solid = opaque(id);
  for (let j = 0; j < 12; j++) { const r = at0 + j * st; for (let i = 0; i < 12; i++) { o[r + i] = 0; gl[r + i] = 0; } }
  /* back wall */
  if (wi && !(solid && sU && sD && sL && sR)) {
    const W = WALLS[wi], t = wallTex(W).px, k0 = W.nat ? .4 : .58, eU = !_w[1] && !sU, eD = !_w[7] && !sD, eL = !_w[3] && !sL, eR = !_w[5] && !sR;
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
      const c = t[(Y + j) * TX + X + i]; if (W.see) { o[at0 + j * st + i] = c; continue; } let k = k0;
      if (W.nat) { if ((eU && j < EDGE[0][ex + i & 255]) || (eD && 11 - j < EDGE[1][ex + i & 255]) || (eL && i < EDGE[2][ey + j & 255]) || (eR && 11 - i < EDGE[3][ey + j & 255])) continue; if ((eU && j < 3) || (eD && j > 8) || (eL && i < 3) || (eR && i > 8)) k *= .72; } else if ((eU && j < 1) || (eD && j > 10) || (eL && i < 1) || (eR && i > 10)) k *= .6;
      if (sU && j < 6) k *= .58 + j * .07; if (sL && i < 4) k *= .74 + i * .065; if (sR && i > 7) k *= .74 + (11 - i) * .065; if (sD && j > 8) k *= .82 + (11 - j) * .06;
      o[at0 + j * st + i] = dim(c, k);
    }
  }
  if (!id) return glow;
  if (b.solid === 1) {
    if (b.pat === 'neon') {                                    // a glowing outline runs around connected neon
      const R = RP(b.col), cn = q => _f[q] === id, U = !cn(1), D = !cn(7), L = !cn(3), E = !cn(5), c1 = dim(R[2], .5), c2 = dim(R[2], .34);
      for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const e = Math.min(U ? j : 9, D ? 11 - j : 9, L ? i : 9, E ? 11 - i : 9, !U && !L && !cn(0) ? Math.max(i, j) : 9, !U && !E && !cn(2) ? Math.max(11 - i, j) : 9, !D && !L && !cn(6) ? Math.max(i, 11 - j) : 9, !D && !E && !cn(8) ? Math.max(11 - i, 11 - j) : 9), q = at0 + j * st + i; o[q] = e === 0 ? c2 : e < 3 ? R[e === 1 ? 6 : 5] : e === 3 ? c1 : (i + j) % 6 === 0 ? c1 : c2; if (e === 1 || e === 2) gl[q] = e === 1 ? R[6] : R[5]; }
      return true;
    }
    if (b.alpha) { const t = blockTex(b).px, R = RP(b.col), cn = q => _f[q] === id || opaque(_f[q]), U = !cn(1), D = !cn(7), L = !cn(3), E = !cn(5); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const e = (U && j < 1) || (D && j > 10) || (L && i < 1) || (E && i > 10), q = at0 + j * st + i, c = e ? alphaP(R[5], 215) : t[(Y + j) * TX + X + i], a = (c >>> 24) / 255; o[q] = o[q] ? alphaP(mixP(o[q], c, a), 255) : c; } return false; }
    const T2 = blockTex(b, b.ore ? m : 0), t = T2.px, g = T2.gl, nat = b.nat, U = !sU, D = !sD, L = !sL, E = !sR, soft = b.pat === 'leaf' || b.pat === 'cloud';
    let nt = null; if (nat && !b.ore) for (const [q, d] of [[1, 0], [7, 1], [3, 2], [5, 3]]) { const n = BLOCKS[_f[q]]; if (n.nat && n.solid === 1 && _f[q] > id && !n.ore && n.col !== b.col) (nt || (nt = []))[d] = blockTex(n).px; }
    for (let j = 0; j < 12; j++) {
      const e2 = nat ? EDGE[2][ey + j & 255] : 0, e3 = nat ? EDGE[3][ey + j & 255] : 0;
      for (let i = 0; i < 12; i++) {
        const q = at0 + j * st + i, p = (Y + j) * TX + X + i, e0 = nat ? EDGE[0][ex + i & 255] : 0, e1 = nat ? EDGE[1][ex + i & 255] : 0; let c = t[p];
        const du = U ? j - e0 : 99, dd = D ? 11 - j - e1 : 99, dl = L ? i - e2 : 99, dr = E ? 11 - i - e3 : 99; let e = Math.min(du, dd, dl, dr);
        if (nat) { if (U && L) e = Math.min(e, Math.floor((i + j) * .72 - 2.6)); if (U && E) e = Math.min(e, Math.floor((11 - i + j) * .72 - 2.6)); if (D && L) e = Math.min(e, Math.floor((i + 11 - j) * .72 - 2)); if (D && E) e = Math.min(e, Math.floor((22 - i - j) * .72 - 2)); if (e < 0) continue; }
        if (nt) { if (nt[0] && j < 1 + e0 * 1.6) c = nt[0][p]; else if (nt[1] && 11 - j < 1 + e1 * 1.6) c = nt[1][p]; else if (nt[2] && i < 1 + e2 * 1.6) c = nt[2][p]; else if (nt[3] && 11 - i < 1 + e3 * 1.6) c = nt[3][p]; }
        if (b.top) {
          const G = grassRamp(b), hang = 3 + ((EDGE[1][ex + i * 2 & 255] + EDGE[3][ex + i & 255]) * .9 | 0), gd = U ? du : 99, side = (L && dl < 2 && j < 6 + e2) || (E && dr < 2 && j < 6 + e3);
          if (gd < hang || (U && side)) { c = G[gd <= 0 ? 6 : gd === 1 ? 5 : gd < hang - 1 ? (h01(ex + i, j, 9) > .6 ? 5 : 4) : 3]; if (b.topGlow) { gl[q] = alphaP(c, gd < 2 ? 210 : 110); glow = true; } if (e === 0 && (dl === 0 || dr === 0) && gd > 1) c = dim(c, .7); o[q] = c; continue; }
          if (gd === hang || gd === hang + 1) c = dim(c, gd === hang ? .62 : .8);
        }
        if (e === 0) { c = soft ? dim(c, .72) : du === 0 && !b.top ? (nat ? lit(c, 1.12) : lit(c, 1.18)) : dim(c, nat ? .5 : .6); if (nat && du === 0 && !b.top) c = lit(t[p], 1.3); }
        else if (e === 1 && du === 1 && !b.top) c = lit(c, 1.1); else if (e === 1 && nat) c = dim(c, .8);
        o[q] = c; if (g && g[p]) { gl[q] = g[p]; glow = true; }
      }
    }
    return glow;
  }
  if (isDyn(b)) return glow;
  if (b.sprite === 'tube') { const R = RP(b.col), cn = q => BLOCKS[_f[q]].tubeLike || BLOCKS[_f[q]].pat === 'neon', U = cn(1), D = cn(7), L = cn(3), E = cn(5), any = U || D || L || E; const put = (i, j, c, g2) => { const q = at0 + j * st + i; o[q] = c; if (g2) gl[q] = g2; }; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const h = j > 3 && j < 8, v = i > 3 && i < 8, on = (h && v) || (h && ((L && i < 6) || (E && i > 5) || !any)) || (v && ((U && j < 6) || (D && j > 5))); if (!on) continue; const core = (j > 4 && j < 7 && (h && ((L && i < 6) || (E && i > 5) || !any))) || (i > 4 && i < 7 && (v && ((U && j < 6) || (D && j > 5)))) || (i > 4 && i < 7 && j > 4 && j < 7); put(i, j, core ? R[6] : R[4], core ? WHITE : R[5]); } return true; }
  /* furniture and other fixed sprites */
  const fw = b.fw || 1, cx = m % fw, cy = Math.floor(m / fw), sp = blockSprite(b, b.sprite === 'cactus' ? m : 0), P = sp.p, ox = b.sprite === 'cactus' ? 2 : 0;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const sx = cx * 12 + i + ox, sy = cy * 12 + j; if (sx >= P.w || sy >= P.h) continue; const c = P.d[sy * P.w + sx], q = at0 + j * st + i; if (c) { const a = c >>> 24; o[q] = a > 250 || !o[q] ? c : alphaP(mixP(o[q], c, a / 255), 255); } if (sp.gp) { const g = sp.gp.d[sy * P.w + sx]; if (g) { gl[q] = g; glow = true; } } }
  return glow;
}
const Tiles = {
  buf: null, gbuf: null, im: null, gim: null, sim: null, sgim: null, job: null,
  init() { const g = mkCanvas(1, 1).getContext('2d'); this.im = g.createImageData(CPX, CPX); this.gim = g.createImageData(CPX, CPX); this.buf = new Uint32Array(this.im.data.buffer); this.gbuf = new Uint32Array(this.gim.data.buffer); this.sim = g.createImageData(12, 12); this.sgim = g.createImageData(12, 12); this.sb = new Uint32Array(this.sim.data.buffer); this.sg = new Uint32Array(this.sgim.data.buffer); },
  near(w, x, y) { for (let j = -1, q = 0; j <= 1; j++) for (let i = -1; i <= 1; i++, q++) { const c = w.chunk((x + i) >> 5, (y + j) >> 5), k = ((y + j) & 31) << 5 | ((x + i) & 31); _f[q] = c.fg[k]; _w[q] = c.bg[k]; } },
  /* paints a chunk a few rows at a time */
  work(w, ms) {
    const t0 = performance.now(); do { let J = this.job; if (!J) { if (!this.want.length) return; const c = this.want.shift(); if (c.canvas && !c.full) continue; J = this.job = { c, j: 0, glow: false }; }
      const { c } = J, X = c.cx * 32, Y = c.cy * 32; for (let i = 0; i < 32; i++) { this.near(w, X + i, Y + J.j); if (paintTile(X + i, Y + J.j, c.meta[J.j * 32 + i], this.buf, this.gbuf, CPX, J.j * 12 * CPX + i * 12)) J.glow = true; }
      if (++J.j === 32) { if (!c.canvas) { c.canvas = mkCanvas(CPX, CPX); c.cg = c.canvas.getContext('2d'); } c.cg.putImageData(this.im, 0, 0); if (J.glow || c.glow) { if (!c.glow) { c.glow = mkCanvas(CPX, CPX); c.gg = c.glow.getContext('2d'); } c.gg.putImageData(this.gim, 0, 0); } c.full = false; c.dirty = null; this.job = null; }
    } while (performance.now() - t0 < ms);
  },
  want: [],
  now(w, c) { if (this.job && this.job.c !== c) this.job = null; if (!this.job) this.job = { c, j: 0, glow: false }; while (this.job && this.job.c === c) this.work(w, 0); },
  fix(w, c) { if (!c.dirty) return; const d = c.dirty; c.dirty = null; for (const k of d) { const i = k & 31, j = k >> 5; this.near(w, c.cx * 32 + i, c.cy * 32 + j); const g = paintTile(c.cx * 32 + i, c.cy * 32 + j, c.meta[k], this.sb, this.sg, 12, 0); c.cg.putImageData(this.sim, i * 12, j * 12); if (g || c.glow) { if (!c.glow) { c.glow = mkCanvas(CPX, CPX); c.gg = c.glow.getContext('2d'); } c.gg.putImageData(this.sgim, i * 12, j * 12); } } },
  /* swaying and changing things: grass, flowers, trees, doors */
  objs(w, c) {
    if (c.objs) return c.objs; const L = c.objs = { back: [], crowns: [], front: [], fire: [] }, X = c.cx * 32, Y = c.cy * 32;
    for (let k = 0; k < 1024; k++) {
      const b = BLOCKS[c.fg[k]]; if (!b.id || b.solid === 1) continue; const x = X + (k & 31), y = Y + (k >> 5), m = c.meta[k]; if (b.fire && (!b.furn || m === 0)) L.fire.push([x, y, b]); if (!isDyn(b)) continue;
      if (b.trunk) { L.back.push({ s: blockSprite(b, m & 8 ? 0 : m & 7), x: x * 12 - 6, y: y * 12, w: 0 }); if (m & 8) { const W = WOOD[b.wood], bk = w.col(x).bk; let n = 1; while (n < 20 && BLOCKS[w.fgAt(x, y + n)].trunk) n++; const v = W.tree === 'pine' ? (bk === 'frost' ? 1 : 0) : (m >> 4) & 3, cr = crown(W.tree, W.leaf, v, 1), drop = W.tree === 'pine' ? Math.min(64, (n - 2) * 12) : W.tree === 'crystal' ? Math.min(30, n * 10) : 8; L.crowns.push({ c: cr, x: x * 12 + 6, y: y * 12 + drop, tree: W.tree, id: x }); } }
      else if (b.sprite === 'door') { if (m === 0) L.back.push({ door: b, x: x * 12, y: y * 12, o: 0 }); }
      else { const s = blockSprite(b, m), hang = b.hang || b.sprite === 'vine'; (b.sprite === 'tuft' || b.sprite === 'crop' ? L.front : L.back).push({ s, x: x * 12 + 6 - s.c.width / 2, y: hang ? y * 12 : y * 12 + 13 - s.c.height, w: b.sprite === 'pebble' || b.sprite === 'stalactite' || b.sprite === 'crystal' || b.sprite === 'coral' ? 0 : b.sprite === 'vine' ? 2 : 1, tx: x, b }); }
    }
    return L;
  },
};

/* ---------- camera ---------- */
const Cam = {
  x: 0, y: 0, z: 1, tz: 1, trauma: 0, kx: 0, ky: 0, lx: 0, ly: 0, ix: 0, iy: 0, fx: 0, fy: 0, w: 640, h: 360, roll: 0,
  shake(k) { this.trauma = Math.min(1, this.trauma + k * Settings.shake); }, kick(x, y) { this.kx += x * Settings.shake; this.ky += y * Settings.shake; },
  snap(x, y) { this.x = x; this.y = y; this.lx = this.ly = 0; },
  follow(x, y, vx, vy, dt) { this.lx = damp(this.lx, clamp(vx * .32, -90, 90), 2.2, dt); this.ly = damp(this.ly, clamp(vy * .16, -40, 70), 2.4, dt); this.x = damp(this.x, x + this.lx, 9, dt); this.y = damp(this.y, y + this.ly - 26, 7.5, dt); },
  /* the player's own zoom, on top of what ships, bosses and jetpacks ask for */
  mix(b) { const z = clamp(Settings.zoom || 1, .7, R.zcap); return z > 1 ? Math.max(b, z) : b * z; },
  /* the view only grows as fast as the land behind its edges gets painted, so zooming out never stutters */
  step(dt) { const t = Math.min(this.tz, Math.max(1.32, R.zcap)), z = damp(this.z, t, R.zoomT > 0 ? 5 : 2.4, dt); R.zoomT -= dt; if (z <= this.z || Game.mode !== 'play' || R.ready(z, t, dt)) this.z = Math.abs(t - z) < .0006 ? t : z; this.trauma = Math.max(0, this.trauma - dt * 1.7); this.kx = damp(this.kx, 0, 13, dt); this.ky = damp(this.ky, 0, 13, dt); },
  frame() { const s = this.trauma * this.trauma * 9, t = performance.now() / 1000; this.w = R.VW * this.z; this.h = R.VH * this.z; const x = this.x - this.w / 2 + this.kx + noise1(t * 24, 1) * s, y = this.y - this.h / 2 + this.ky + noise1(t * 24, 2) * s; this.ix = Math.floor(x); this.iy = Math.floor(y); this.fx = x - this.ix; this.fy = y - this.iy; },
  sx(x) { return (x - this.ix - this.fx) / this.w * innerWidth; }, sy(y) { return (y - this.iy - this.fy) / this.h * innerHeight; },
  wx(x) { return x / innerWidth * this.w + this.ix + this.fx; }, wy(y) { return y / innerHeight * this.h + this.iy + this.fy; },
};

/* ---------- shaders ---------- */
const VS = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform float uT; uniform sampler2D uN;
float n2(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return texture(uN,(i+f+.5)/256.).r; }
float fb(vec2 p){ return n2(p)*.5+n2(p*2.03+17.3)*.25+n2(p*4.1+31.7)*.125+n2(p*8.2+5.1)*.0625; }
float h1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float by(vec2 p){ ivec2 i=ivec2(p)&3; int m=i.x^i.y; return (float((((m&1)<<3)|((i.y&1)<<2)|(((m>>1)&1)<<1)|((i.y>>1)&1)))+.5)/16.; }
`;
const FS_SKY = HEAD + `
uniform vec2 uRes; uniform vec3 uTop,uMid,uHor,uGlow,uAmb,uDawn; uniform vec4 uSun,uMoon,uA,uB; uniform float uShards,uWon,uGk; uniform vec2 uCam;
uniform vec4 uL[4]; uniform vec4 uF; uniform sampler2D uT0,uT1,uT2,uT3; uniform vec2 uOff; uniform float uNight; uniform vec2 uCl; uniform vec4 uS1; uniform vec3 uNa,uNb; uniform vec2 uSh;
out vec4 o;
vec4 lay(sampler2D t,vec4 L,vec2 p){ float y=p.y-L.y; if(y<0.) return vec4(0); return texelFetch(t,ivec2(int(mod(floor(p.x)+L.x,L.z)),int(min(y,L.w-1.))),0); }
void put(sampler2D t,vec4 L,float fog,vec2 p,vec2 sd,float sg){ if(uS1.x>by(p)) return; vec4 c=lay(t,L,p); if(c.a<.5) return; float em=step(c.a,.99); float rim=1.-step(.5,lay(t,L,p+sd*2.).a);
  vec3 col=c.rgb*uAmb; float lum=dot(c.rgb,vec3(.3,.55,.15)); col+=uGlow*rim*uSun.z*(.18+.32*lum); float y=(p.y-L.y)/L.w, f=clamp(fog*mix(.62,1.18,smoothstep(.2,.95,y))+uB.w*(.25+fog*.8),0.,.96);
  vec3 fc=mix(uHor,uMid,.16)*mix(1.,.86,smoothstep(.8,1.6,y)); f=max(f,smoothstep(.72,.97,y)*.93); col=mix(col,fc,f); col+=uGlow*sg*(.12+f*.5); col=mix(col,c.rgb*1.25,em*uNight); o.rgb=mix(o.rgb,col,1.); o.a=0.; }
void main(){ vec2 p=floor(gl_FragCoord.xy); float hy=uA.x, v=clamp(p.y/hy,0.,1.4), b=by(p);
  vec3 c=v<.56?mix(uTop,uMid,smoothstep(0.,1.,v/.56)):mix(uMid,uHor,smoothstep(0.,1.,(v-.56)/.5)); 
  vec2 sv=p-uSun.xy; float sd=length(sv), sa=atan(sv.y,sv.x);
  /* stars */
  if(uA.y>.01){ vec2 q=p+uOff+uCam*.01; float mw=smoothstep(.42,.8,fb(vec2(q.x*.006+q.y*.009,q.y*.012-q.x*.004)+3.)); c+=vec3(.16,.14,.3)*mw*uA.y*.55; vec2 ce=floor(q/7.); vec2 h=h2(ce); vec2 sp=floor(ce*7.+h*6.); float th=.86-mw*.16; float on=step(th,h2(ce+9.).x)*step(length(q-sp-.5),.9); float tw=.55+.45*sin(uT*(1.+h.x*3.)+h.y*40.); vec3 sc=mix(vec3(.75,.85,1.),vec3(1.,.85,.7),step(.7,h.y)); c+=sc*on*tw*uA.y*(1.-v*.6);
    vec2 cb=floor(q/46.); vec2 hb=h2(cb+77.); vec2 pb=floor(cb*46.+6.+hb*34.); vec2 d=abs(q-pb-.5); float cr=step(d.x+d.y,3.2)*step(min(d.x,d.y),.6)*step(.72,h2(cb+5.).x); c+=sc*cr*uA.y*(.6+.4*sin(uT*1.7+hb.x*30.))*(1.-v*.5); }
  /* far out: glowing gas, other worlds, and the one you came from */
  if(uS1.x>.01){ float k=uS1.x; vec2 w=p+uOff+uCam*.03; float a1=fb(w*.0033+uS1.z), a2=fb(w*.0082+vec2(a1*2.6,-a1*1.9)+9.); float gs=smoothstep(.4,.88,a1*.66+a2*.5)*uS1.w; vec3 nb=mix(uNa,uNb,smoothstep(.3,.7,a2)); float gq=floor(gs*9.+b)/9.; c+=nb*gq*k*.62; float dk=smoothstep(.52,.74,fb(w*.0061+31.))*gs; c*=1.-dk*.55*k;
    for(int i=0;i<3;i++){ float fi=float(i), f=i==0?.018:i==1?.05:.115, S=i==0?190.:i==1?340.:660.; vec2 q=p+uOff+uCam*f+fi*977.; vec2 ce=floor(q/S), h=h2(ce+fi*13.7+3.1), g=h2(ce*1.7+fi*5.3+41.3); if(h.x>(i==2?.36:.5)) continue;
      float R=i==0?3.+h.y*3.5:i==1?7.+h.y*10.:22.+h.y*30.; vec2 pc=floor((ce+.5)*S+(g-.5)*(S-R*4.6)), d=q-pc; float l=length(d); if(l>R*2.2+3.) continue; float tl=(g.x-.5)*.9, rg=step(.5,g.x); vec2 rd=vec2(d.x*cos(tl)+d.y*sin(tl),(d.y*cos(tl)-d.x*sin(tl))*3.7); float rl=length(rd)/R;
      vec3 A=.5+.5*cos(6.2832*(h.y*3.+vec3(0.,.33,.62))), B=.5+.5*cos(6.2832*(g.y*2.+vec3(.1,.4,.8))); A=mix(vec3(dot(A,vec3(.33))),A,.8); vec2 lv=normalize(uSun.xy-(p-d)+.01); float dim=i==0?.62:i==1?.74:.86;
      float ring=rg*step(1.34,rl)*step(rl,2.05)*step(.2,fract(rl*4.7+h.y)), fr=step(0.,rd.y);
      if(l<R){ vec3 n=vec3(d/R,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); float lam=clamp(dot(n,normalize(vec3(lv,.5))),0.,1.); float tx=g.y>.45?n2(vec2((d.y+d.x*tl)*9./R+h.y*40.,d.x*.9/R+ce.x*3.)):fb(d*2.4/R+h*30.); vec3 col=mix(A,B*.8,floor(smoothstep(.3,.68,tx)*3.+.5)/3.); float sh=floor(lam*5.+b)/5.; col*=.045+sh; col+=A*pow(1.-n.z,3.)*.4*step(.1,lam); c=mix(c,col*dim,k); }
      else if(l<R+2.) c+=A*.2*k;
      if(ring>.5&&(fr>.5||l>=R)) c=mix(c,mix(B,vec3(1.),.25)*(.2+.45*fract(rl*2.3+g.y))*dim*(l<R?1.:.8),k*.85); }
    if(uSh.x<uRes.y+60.){ float Rp=uSh.y; vec2 o0=vec2(uRes.x*.5,uSh.x+Rp), d=p-o0; float l=length(d)-Rp;
      if(l<0.){ float dp=-l; vec2 m=vec2((p.x-o0.x)*(1.+dp*.002)+uCam.x*.03,dp*2.4); float ld=fb(m*.012+7.), cl=fb(vec2(m.x*.011+uT*.012,m.y*.034)+50.); vec3 g=ld<.46?vec3(.03,.2,.46):ld<.5?vec3(.1,.42,.6):mix(vec3(.12,.5,.28),vec3(.66,.56,.32),smoothstep(.56,.68,ld)); g=mix(g,vec3(.92,.96,1.),floor(smoothstep(.5,.64,cl)*3.+b)/3.*.8); float lit=clamp(.28+.9*dot(normalize(d),normalize(uSun.xy-o0)),.08,1.); g*=floor(lit*7.+b)/7.; g=mix(g,vec3(.38,.78,1.),floor(exp(-dp/10.)*6.+b)/6.*.85); g*=1.-smoothstep(30.,260.,dp)*.55; c=mix(c,g,k); }
      else c+=vec3(.26,.62,1.)*(exp(-l/4.)*.7+exp(-l/24.)*.3)*k; } }
  /* aurora */
  if(uB.x>.01){ float x=(p.x+uOff.x)*.012+uCam.x*.0002, w=n2(vec2(x*1.4,uT*.05))*1.5+n2(vec2(x*4.+9.,uT*.09))*.6; float y=v*2.6-.35-w*.42; float k=smoothstep(0.,.08,y)*exp(-y*2.7)*smoothstep(.2,.75,n2(vec2(x*9.+w*2.,uT*.12))); float st=.7+.3*n2(vec2(p.x*.35,uT*.8)); c+=mix(vec3(.15,1.,.62),vec3(.62,.28,1.),smoothstep(.0,.9,y))*k*st*uB.x*.75; }
  /* the sun: seven of its pieces are missing until you bring them back */
  float R=uSun.w; vec3 sg=uGlow;
  if(uSun.z>.001){ float k=uSun.z; float ray=.5+.5*n2(vec2(sa*4.+uT*.03,uT*.05+7.)); c+=sg*k*uGk*(exp(-sd/20.)*.6+exp(-sd/80.)*.34*(.7+ray*.6)*(1.-uS1.x*.72)+exp(-sd/280.)*.17*(1.-uS1.x*.9)); 
    if(sd<R+7.){ float seg=fract((sa+1.5708)/6.28318+uT*.004)*7., id=floor(seg), sf=fract(seg); float gap=step(.045,sf)*step(sf,.955); float have=step(id+.5,uShards); vec3 hot=mix(vec3(1.,.98,.9),uDawn,uWon*.35);
      float core=step(sd,R*.56), ring=step(R*.62,sd)*step(sd,R)*max(have*gap,uWon); float ghost=step(R-1.2,sd)*step(sd,R)*gap*(1.-have)*.5; float jag=step(sd,R*.56+n2(vec2(sa*3.,2.))*2.6*(1.-uWon));
      c=mix(c,hot,max(max(core,jag*step(sd,R*.7)),ring)*k); c+=sg*ghost*k; } }
  /* moon */
  if(uMoon.z>.001){ vec2 m=p-uMoon.xy; float md=length(m); c+=vec3(.55,.65,1.)*uMoon.z*(exp(-md/22.)*.3+exp(-md/90.)*.12); if(md<10.5){ float sh=step(length(m-vec2(uMoon.w,-1.5)),10.); float cr=n2(m*.42+uMoon.zz*3.+40.); vec3 mc=mix(vec3(.93,.95,1.),vec3(.68,.72,.88),step(.56,cr)); mc=mix(mc,vec3(.8,.42,1.),uB.y); c=mix(c,mc,(1.-sh)*uMoon.z); c=mix(c,c*.8+.02,sh*uMoon.z*.4); }
    vec2 m2=p-uMoon.xy-vec2(46.,26.); float d2=length(m2); if(d2<4.6) c=mix(c,vec3(1.,.86,.8)*(step(.5,n2(m2*.6+9.))*.18+.8),uMoon.z*step(length(m2-vec2(-1.8,-1.)),4.8)); }
  /* clouds, lit from the sun's side */
  if(uA.z>.02){ for(int i=0;i<2;i++){ float fi=float(i), sc=i==0?74.:128.; vec2 q=vec2(p.x+uOff.x+uCl.x*(i==0?1.:.55)+uCam.x*(.02+fi*.02),(p.y+uOff.y)*2.1+uCam.y*.05)/sc+fi*37.; float band=1.-abs(v-(i==0?.42:.2))*(i==0?1.5:2.1); float d=fb(q)+(band-1.)*.34-(.62-uA.z*.3); 
      if(d>0.){ vec2 lv=normalize(uSun.xy-p+.01)*.16; if(uNight>.6) lv=normalize(uMoon.xy-p+.01)*.16; float e=fb(q+lv*vec2(1.,2.1)); float l=clamp(.55+(d+(.62-uA.z*.3)-(band-1.)*.34-e)*5.,0.,1.); l=floor(l*4.+b)/4.; float a=smoothstep(0.,.11,d); a=floor(a*3.+b)/3.; 
        vec3 lo=mix(uMid*.72+uHor*.12,uTop*.5+.04,uA.w*.7), hi=mix(uHor*.55+uAmb*.46,uMid*.8,uA.w*.6)+uGlow*exp(-sd/150.)*.5*uSun.z; c=mix(c,mix(lo,hi,l),a*(i==0?.92:.6)*(1.-smoothstep(.75,1.05,v))); } } }
  /* the Eclipse */
  if(uB.z>.01){ float k=uB.z; float ed=sd/(R*1.5); float co=exp(-max(0.,ed-1.)*2.2)*(.6+.8*n2(vec2(sa*5.,uT*.35))); c=mix(c,c*.6+vec3(1.,.62,.32)*co*.9,k); c=mix(c,vec3(.012,.006,.03),k*step(ed,1.)); c+=vec3(1.,.8,.55)*k*step(abs(ed-1.04),.06)*(.7+.3*sin(sa*9.+uT*2.)); }
  c=mix(c,uHor,clamp(uB.w*smoothstep(.35,1.1,v),0.,.9));
  c=floor(c*46.+b)/46.; o=vec4(c,1.);
  vec2 dr=uNight>.6?normalize(uMoon.xy-p+.01):normalize(uSun.xy-p+.01); float sg2=(exp(-sd/70.)+exp(-sd/220.)*.45)*uSun.z*uGk;
  put(uT0,uL[0],uF.x,p,dr,sg2); put(uT1,uL[1],uF.y,p,dr,sg2); put(uT2,uL[2],uF.z,p,dr,sg2); put(uT3,uL[3],uF.w,p,dr,sg2); }`;
const FS_CAVE = HEAD + `
uniform vec4 uL[3]; uniform vec3 uAmb,uFogC; uniform sampler2D uT0,uT1,uT2; out vec4 o;
void put(sampler2D t,vec4 L,float fog,vec2 p){ vec4 c=texelFetch(t,ivec2(mod(floor(p)+L.xy,L.zw)),0); if(c.a<.5) return; float em=step(c.a,.99); vec3 col=mix(c.rgb*uAmb*.62,uFogC,fog); float pul=.72+.28*sin(uT*1.3+floor((p.x+L.x)/37.)*2.1+floor((p.y+L.y)/29.)); o.rgb=mix(col,c.rgb*pul,em); o.a=em*pul; }
void main(){ vec2 p=gl_FragCoord.xy; o=vec4(uFogC,0.); put(uT0,uL[0],.46,p); put(uT1,uL[1],.2,p); put(uT2,uL[2],0.,p); }`;
const FS_COMP = HEAD + `
uniform sampler2D uBA,uBB,uCA,uCB,uS,uG,uLi,uTi; uniform vec2 uMix; uniform vec2 uCam; uniform vec2 uLO,uLS; uniform vec4 uSun; uniform vec3 uGlow,uHor,uAmb; uniform vec4 uW1,uW2; uniform float uFog,uWind,uNight,uBz;
vec4 bgt(sampler2D t,vec2 p){ vec2 q=(p+.5)/uBz, i=floor(q), f=q-i-.5; float r=.5-.5/uBz; f=(f-clamp(f,-r,r))*uBz+.5; return texture(t,(i+f)/vec2(textureSize(t,0))); }
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec4 tl(ivec2 i){ return texelFetch(uTi,clamp(i,ivec2(0),ivec2(uLS)-1),0)*255.; }
void main(){ vec2 p=floor(gl_FragCoord.xy), w=p+uCam, t=(w+.5)/12.-uLO; ivec2 ti=ivec2(floor(t)); vec2 f=fract(t); vec4 L4=texture(uLi,t/uLS); vec3 L=max(L4.rgb*1.5,vec3(.05,.055,.085)); vec4 q=tl(ti); float b=by(p);
  vec3 em=vec3(0); vec2 off=vec2(0); float wet=0., surf=0., dep=0.; float ty=q.g;
  if(q.a<128.&&q.r>.5){ vec4 up=tl(ti+ivec2(0,-1)); float h=q.r/8.*.94; if(up.r>.5&&up.a<128.) h=1.2; else { vec4 l=tl(ti+ivec2(-1,0)), r=tl(ti+ivec2(1,0)); float hl=l.a<128.&&l.r>.5?l.r/8.*.94:h, hr=r.a<128.&&r.r>.5?r.r/8.*.94:h; h=f.x<.5?mix((h+hl)*.5,h,f.x*2.):mix(h,(h+hr)*.5,f.x*2.-1.); float sp=ty>.5&&ty<1.5?.35:1.; h+=(sin(w.x*.11+uT*2.1*sp)*.05+sin(w.x*.047-uT*1.4*sp)*.06+sin(w.x*.31+uT*3.3*sp)*.02)*smoothstep(.1,.5,h); }
    float y=1.-f.y; if(y<h){ wet=1.; surf=step(h-y,.1)*step(h,1.1); dep=h-y; if(ty<.5) off=vec2(sin(w.y*.24+uT*3.)+sin(w.y*.11-uT*1.7),0.)*.9; } }
  vec2 ps=p+off; ivec2 is=ivec2(ps); vec4 bA=bgt(uBA,vec2(is)), bB=bgt(uBB,vec2(is)); float mA=step(b,uMix.x); vec4 sk=mix(bA,bB,mA); vec4 cv=vec4(0); if(L4.a<.999) cv=mix(bgt(uCA,vec2(is)),bgt(uCB,vec2(is)),step(b,uMix.y));
  vec3 cave=cv.rgb*mix(vec3(.3)+L*.85,vec3(1.),cv.a); vec3 bg=mix(cave,sk.rgb,L4.a); if(wet>.5&&ty<.5) bg=mix(bg,mix(vec3(.1,.42,.6),vec3(.02,.1,.26),clamp((w.y-150.)/420.,0.,1.))*(uAmb*.8+.1),clamp((w.y-100.)/64.,0.,.94)*L4.a); em+=cv.rgb*cv.a*(1.-L4.a)*.55;
  vec4 s=texelFetch(uS,is,0); vec4 g=texelFetch(uG,is,0); vec3 Ls=floor(L*52.+b)/52.; vec3 sc=s.rgb*Ls;
  /* low sun catches every edge that faces it */
  vec2 sd=normalize(uSun.xy-p+.01); float r1=1.-texelFetch(uS,ivec2(p+sd*1.6),0).a, r2=1.-texelFetch(uS,ivec2(p+sd*3.4),0).a; float rim=s.a*L4.a*(r1*.7+r2*.3)*uSun.z; sc+=uGlow*rim*(.1+s.rgb*.62)*(q.b<128.||q.a>128.?1.:.35);
  vec3 c=bg*(1.-s.a)+sc; float vis=sk.a*(1.-s.a)*L4.a;
  float air=L4.a*(1.-s.a*.45); if(uFog>.01){ float fn=fb(vec2(w.x*.012-uT*uWind*.25,w.y*.03+uT*.02)); float k=clamp(uFog*(.35+fn*1.1)*.75,0.,.88)*air; k=floor(k*12.+b)/12.; c=mix(c,uHor*(.55+.45*min(1.,dot(uAmb,vec3(.33)))),k); }
  if(wet>.5){ if(ty<.5){ vec3 wl=mix(vec3(.16,.56,.82),vec3(.05,.2,.46),clamp(1.-dot(L,vec3(.4)),0.,1.)); float ca=smoothstep(.62,.7,n2(vec2(w.x*.09+uT*.35,w.y*.13-uT*.25))*.6+n2(vec2(w.x*.17-uT*.4,w.y*.2))*.4); c=mix(c*vec3(.5,.82,1.02),wl*(L*.72+.05),.4); c+=vec3(.35,.6,.65)*ca*L*.2*L4.a; c=mix(c,vec3(.82,.97,1.)*(L*.75+.12),surf*.85); vis*=.35; float gl=surf*step(.72,n2(vec2(w.x*.35+uT*2.,uT)))*uSun.z; c+=uGlow*gl*.8; em+=uGlow*gl*.5; }
    else if(ty<1.5){ float a=n2(vec2(w.x*.07+uT*.12,w.y*.09-uT*.08))*.62+n2(vec2(w.x*.18-uT*.1,w.y*.21))*.38; a=floor(a*5.+b*.8)/5.; vec3 mg=a<.4?vec3(.55,.09,.05):a<.6?vec3(.93,.3,.07):a<.8?vec3(1.,.56,.13):vec3(1.,.86,.4); mg=mix(mg,vec3(1.,.93,.6),surf); c=mix(c,mg,.95); em+=mg*(a>.5?.62:.26)+surf*.3; vis=0.; }
    else { float a=n2(vec2(w.x*.08+uT*.3,w.y*.1-uT*.35)); vec3 lu=mix(vec3(.32,.85,.45),vec3(.85,1.,.6),floor(a*4.+b)/4.); c=mix(c,lu*.85,.62); c=mix(c,vec3(.95,1.,.8),surf*.9); em+=lu*.34+surf*.3; vis=0.; } }
  c=c*(1.-g.a*.0)+g.rgb*(1.-.35*max(max(c.r,c.g),c.b)); em+=g.rgb*.82;
  /* weather, only where the sky can reach */
  float ex=q.b<128.&&q.a<128.&&wet<.5?1.:0.; ex*=L4.a;
  if(ex>.01){
    if(uW1.x>.01){ for(int i=0;i<3;i++){ float fi=float(i), sp=520.+fi*120.; vec2 r=w; r.x+=r.y*uWind*.16+fi*31.; float cx=floor(r.x); float h=h1(cx+fi*71.); float le=70.+h*70.; float y=fract((r.y-uT*sp)/le+h*31.); float on=step(h1(cx*1.7+fi*13.+floor((r.y-uT*sp)/le+h*31.)),.05+uW1.x*.17)*step(y,.13+uW1.x*.1); c+=(uAmb*.32+vec3(.05,.09,.14))*on*(.75-fi*.18); } }
    if(uW1.y>.01){ for(int i=0;i<4;i++){ float fi=float(i), cs=15.+fi*4.; vec2 r=w*(1.+fi*.18)+vec2(uT*uWind*(26.+fi*8.)*(1.+uW1.y),-uT*(26.+fi*9.)*(1.+uW1.y*.6)); r.x-=sin(uT*.8+floor(r.y/cs)*1.3)*5.; vec2 ce=floor(r/cs); vec2 h=h2(ce+fi*19.); if(h.x>uW1.y*.85+.1) continue; vec2 d=abs(r-ce*cs-3.-h2(ce+3.+fi)*(cs-6.)); float on=step(max(d.x,d.y),fi<2.?1.:.6); c=mix(c,(uAmb*.8+.2),on*(.95-fi*.12)); } }
    if(uW1.z>.01){ float s1=n2(vec2(w.x*.02-uT*uWind*3.4,w.y*.09)), s2=n2(vec2(w.x*.06-uT*uWind*6.,w.y*.3)); float k=clamp(uW1.z*(s1*.75+s2*.45-.12),0.,.9); k=floor(k*9.+b)/9.; c=mix(c,vec3(.86,.66,.4)*(uAmb*.8+.1),k*.85); }
    if(uW1.w>.01){ for(int i=0;i<3;i++){ float fi=float(i), cs=24.+fi*9.; float up=i==2?1.:-1.; vec2 r=w+vec2(uT*uWind*(14.+fi*6.)+sin(uT*.6+fi)*6.,up*uT*(13.+fi*6.)); vec2 ce=floor(r/cs); vec2 h=h2(ce+fi*29.); if(h.x>uW1.w*.8) continue; vec2 d=abs(r-ce*cs-3.-h2(ce+7.+fi)*(cs-6.)); float on=step(max(d.x,d.y),.8); if(i==2){ vec3 e=vec3(1.,.5,.15)*on*(.6+.4*sin(uT*7.+h.y*40.)); c+=e; em+=e*.8; } else c=mix(c,vec3(.36,.33,.37)*(uAmb*.7+.2),on*.9); } }
    if(uW2.x>.01){ vec2 r=w+vec2(uT*uWind*6.,-uT*9.); vec2 ce=floor(r/34.); vec2 h=h2(ce); if(h.x<uW2.x*.7){ vec2 d=abs(floor(r-ce*34.-5.-h2(ce+4.)*24.)); float tw=max(0.,sin(uT*2.2+h.y*50.)); float on=step(d.x+d.y,3.*tw)*step(min(d.x,d.y),.5); vec3 e=(.5+.5*cos(vec3(0.,2.1,4.2)+h.y*20.))*on; c+=e; em+=e*.7; } } }
  o0=vec4(c,1.); o1=vec4(em,vis); }`;
const FS_DOWN = HEAD + `uniform sampler2D uA; uniform vec2 uPx,uK; uniform sampler2D uE; uniform vec2 uEK; uniform float uFirst; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uK; if(uFirst>.5){ vec3 a=texture(uA,uv).rgb; vec4 e=texture(uE,gl_FragCoord.xy*uEK); float m=max(e.r,max(e.g,e.b)); float ar=smoothstep(.915,.935,e.a)-smoothstep(.975,.99,e.a); o=vec4(a+e.rgb*.95*smoothstep(.4,.92,m)*(1.-ar),1.); return; }
  vec3 c=texture(uA,uv).rgb*4.; c+=texture(uA,uv+uPx).rgb+texture(uA,uv-uPx).rgb+texture(uA,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uA,uv-vec2(uPx.x,-uPx.y)).rgb; o=vec4(c/8.,1.); }`;
const FS_UP = HEAD + `uniform sampler2D uA,uE; uniform vec2 uPx,uK,uEK; uniform float uFirst; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uK; vec2 p=uPx; vec3 c=texture(uA,uv+vec2(-p.x*2.,0)).rgb+texture(uA,uv+vec2(p.x*2.,0)).rgb+texture(uA,uv+vec2(0,p.y*2.)).rgb+texture(uA,uv-vec2(0,p.y*2.)).rgb; c+=2.*(texture(uA,uv+p).rgb+texture(uA,uv-p).rgb+texture(uA,uv+vec2(p.x,-p.y)).rgb+texture(uA,uv-vec2(p.x,-p.y)).rgb); o=vec4(c/12.*uFirst+texture(uE,gl_FragCoord.xy*uEK).rgb,1.); }`;
const FS_RAY = HEAD + `uniform sampler2D uA; uniform vec2 uSz,uUse; uniform vec4 uSun; out vec4 o;
void main(){ vec2 p=gl_FragCoord.xy*2.; vec2 d=uSun.xy-p; float L=length(d); float st=min(L,300.)/26.; vec2 s=d/max(L,.001)*st; float j=by(gl_FragCoord.xy); vec2 q=p+s*j; float a=0., k=1.; for(int i=0;i<26;i++){ vec2 u=clamp(q,vec2(1.),uUse-1.); a+=texture(uA,u/uSz).a*k; k*=.955; q+=s; } a/=15.; a*=exp(-L/420.); o=vec4(a,a,a,1.); }`;
const FS_FIN = HEAD + `
uniform sampler2D uS,uE,uB,uR; uniform vec2 uSc,uSz,uUse,uFr,uESz; uniform float uES,uPxS,uBz; uniform vec4 uSun; uniform vec3 uGlow; uniform vec4 uK; uniform vec4 uSw[4]; uniform vec4 uIris; uniform vec3 uIrisC; uniform vec4 uVig; uniform vec4 uGr; uniform float uCrt;
out vec4 o;
vec3 sharp(vec2 p){ vec2 i=floor(p), f=p-i-.5; float r=.5-.5/uPxS; f=(f-clamp(f,-r,r))*uPxS+.5; return texture(uS,(i+f)/uSz).rgb; }
void main(){ vec2 s=vec2(gl_FragCoord.x,uSc.y-gl_FragCoord.y), uv=s/uSc; float edge=1.;
  if(uCrt>.5){ vec2 q=uv*2.-1.; q*=1.+.035*dot(q.yx,q.yx); edge=step(max(abs(q.x),abs(q.y)),1.); uv=q*.5+.5; }
  vec2 p=uv*uUse+uFr; vec2 of=vec2(0);
  for(int i=0;i<4;i++){ if(uSw[i].w<=0.) continue; vec2 d=p-uSw[i].xy; float L=length(d), k=(L-uSw[i].z)/16.; of-=d/max(L,1.)*exp(-k*k)*uSw[i].w; }
  if(uGr.w>.01) of.x+=(sin(p.y*.21+uT*4.)+sin(p.y*.087-uT*2.7))*uGr.w;
  p+=of; vec3 c=sharp(p); vec4 e=texture(uE,p*uES/uESz); c=c*(1.-e.a)+e.rgb;
  vec3 b=texture(uB,p/uSz).rgb*uK.x; { float m=max(e.r,max(e.g,e.b)); float ar=smoothstep(.915,.935,e.a)-smoothstep(.975,.99,e.a); b*=1.-e.a*max(.86*ar,.8*(1.-smoothstep(.3,.85,m))); } c=1.-(1.-min(c,1.))*(1.-min(b,.92))+max(c-1.,0.)*.4;
  float d=length(p-uSun.xy)/uBz; if(uK.y>.001){ float r=texture(uR,p/uSz).r; c+=uGlow*r*uK.y*(1.-c*.45); }
  /* the sun blends over everything, terrain and all */
  float ve=(exp(-d/60.)*.34+exp(-d/190.)*.3+exp(-d/520.)*.16)*uK.z; c=1.-(1.-min(c,1.))*(1.-uGlow*ve);
  float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,uGr.x); c=(c-.5)*uGr.y+.5; c*=mix(vec3(1.),uGlow*1.12+.06,uK.w);
  vec2 v=uv*2.-1.; float vg=dot(v*vec2(.82,.92),v*vec2(.82,.92)); c*=1.-uGr.z*smoothstep(.45,1.7,vg); c=mix(c,uVig.rgb,uVig.a*smoothstep(.35,1.5,vg));
  if(uCrt>.5){ float sl=.86+.14*sin(p.y*6.28318); c*=sl*edge; c*=.94+.06*vec3(step(.5,fract(s.x/3.)),step(.5,fract(s.x/3.+.33)),step(.5,fract(s.x/3.+.66)))*2.; }
  if(uIris.w>.5){ float id=length((uv*uUse+uFr)-uIris.xy); float wob=n2(vec2(atan(uv.y-.5,uv.x-.5)*6.,uT))*7.; float k=id-uIris.z+wob*.5; float m=smoothstep(-1.,1.,k); vec3 ic=mix(uIrisC,vec3(.027,.086,.11),smoothstep(0.,90.,k)); ic+=uIrisC*exp(-abs(k)/7.)*1.1; c=mix(c+uIrisC*exp(-max(-k,0.)/26.)*.7,ic,m); }
  o=vec4(clamp(c,0.,1.),1.); }`;

/* ---------- the renderer ---------- */
const R = {
  gl: null, cv: null, VW: 640, VH: 360, BW: 0, BH: 0, ES: 2, ok: false, pr: {}, tx: {}, fb: {}, shock: [], iris: { on: 0, x: 0, y: 0, r: 0, c: '#ffb84d' }, vig: [0, 0, 0, 0], sat: 1.06, heat: 0, cur: {}, prev: {}, mix: { s: 1, c: 1 }, scr: 1, zmax: 1.32, zcap: 3, zoomT: 0, bz: 1, WB: 640, HB: 360, need: [], hold: 0, eco: 0, dark: 0,
  init(cv) {
    this.cv = cv; Tiles.init(); this.S = mkCanvas(8, 8); this.G = mkCanvas(8, 8); this.E = mkCanvas(8, 8); for (const k of ['S', 'G', 'E']) this[k.toLowerCase()] = this[k].getContext('2d');
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; }); cv.addEventListener('webglcontextrestored', () => { this.build(); this.resize(); });
    let gl = null; try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; } this.gl = gl; if (gl) this.build(); else this.c2 = cv.getContext('2d'); this.resize();
  },
  build() {
    const gl = this.gl; this.pr = {}; const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(q)); return q; };
    const vs = sh(gl.VERTEX_SHADER, VS); for (const [k, s] of Object.entries({ sky: FS_SKY, cave: FS_CAVE, comp: FS_COMP, down: FS_DOWN, up: FS_UP, ray: FS_RAY, fin: FS_FIN })) { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, s)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getProgramInfoLog(p)); this.pr[k] = { p, u: {} }; }
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const n = new Uint8Array(65536); for (let i = 0; i < 65536; i++) n[i] = Math.floor(h01(i & 255, i >> 8, 5) * 256); this.tx = {}; this.tx.noise = this.tex(256, 256, gl.R8, gl.RED, n, gl.LINEAR, gl.REPEAT); this.fb = {}; this.tx.blank = this.tex(1, 1, gl.RGBA8, gl.RGBA, new Uint8Array(4), gl.NEAREST, gl.CLAMP_TO_EDGE); for (const s of Scenery.sets.values()) for (const l of s.layers) { l.tex = null; if (l.pix) Scenery.uploads.push(l); } this.ok = !gl.isContextLost(); this.lw = 0;
  },
  tex(w, h, inf, fmt, data, fil, wrap) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, gl.UNSIGNED_BYTE, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; },
  target(k, w, h, n = 1, fil) { const gl = this.gl, o = this.fb[k]; if (o) { o.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(o.f); } const f = gl.createFramebuffer(), t = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (let i = 0; i < n; i++) { t.push(this.tex(w, h, gl.RGBA8, gl.RGBA, null, fil || gl.LINEAR, gl.CLAMP_TO_EDGE)); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); this.fb[k] = { f, t, w, h }; },
  /* buffers come in four sizes and follow the zoom */
  fit() { const z = Math.max(Cam.z, Math.min(Cam.tz, this.zcap)), L = [1.32, 1.75, 2.35, 3.01].find(l => l >= z - .0005) || 3.01; if (L > this.zmax) { this.zmax = L; this.zlo = 0; this.resize(); } else if (L < this.zmax) { if ((this.zlo = (this.zlo || 0) + 1) > 90) { this.zmax = L; this.zlo = 0; this.resize(); } } else this.zlo = 0; },
  stops() { return [.7, .85, 1, 1.2, 1.45, 1.75, 2.05, 2.35, 2.7, 3].filter(z => z < this.zcap - .12).concat(+this.zcap.toFixed(2)); },
  /* is everything a wider view would show painted already? if not, ask for it */
  ready(z, t, dt) {
    const w = Game.world, box = z => { const W = this.VW * z / 2 + 8, H = this.VH * z / 2 + 8; return [Math.floor((Cam.x - W) / CPX), Math.floor((Cam.x + W) / CPX), Math.floor((Cam.y - H) / CPX), Math.floor((Cam.y + H) / CPX)]; }, a = box(z), b = box(Math.min(t, z * 1.3)); let gen = 2, ok = true;
    for (let y = b[2]; y <= b[3]; y++) for (let x = b[0]; x <= b[1]; x++) { const on = x >= a[0] && x <= a[1] && y >= a[2] && y <= a[3]; if (!w.has(x, y)) { if (on) ok = false; if (gen-- > 0) this.need.push(w.chunk(x, y)); continue; } const c = w.chunk(x, y); if (c.full || !c.canvas) { if (on) { ok = false; this.need.unshift(c); } else this.need.push(c); } }
    this.hold = ok ? 0 : this.hold + dt; return ok || this.hold > 1.2;
  },
  resize() {
    const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight), dpr = Math.min(window.devicePixelRatio || 1, Settings.quality > 1 ? 2 : 1), cap = [1.6e6, 2.4e6, 4.2e6][Settings.quality]; let s = dpr; if (iw * ih * s * s > cap) s = Math.sqrt(cap / (iw * ih)); this.cv.width = Math.round(iw * s); this.cv.height = Math.round(ih * s);
    const area = [0, 640 * 360 * 2.1, 640 * 360 * 1.45, 640 * 360, 640 * 360 * .66, 640 * 360 * .45][Settings.pixel] || 230400, z = Math.sqrt(iw * ih / area); this.VW = Math.round(iw / z); this.VH = Math.round(ih / z); this.BW = Math.ceil(this.VW * this.zmax) + 4; this.BH = Math.ceil(this.VH * this.zmax) + 4; const q = this.eco ? 0 : Settings.quality; this.ES = q > 1 ? 2 : q > 0 ? 1.5 : 1; if (this.zmax > 1.4) this.ES = clamp(this.cv.width / (this.VW * this.zmax) * 1.1, 1, this.ES); /* never wider than about what the screen can still show */ this.zcap = clamp(Math.min(Math.sqrt(2.2e6 / (this.VW * this.VH)), this.cv.width / this.VW * 1.25), 1.7, 3);
    this.S.width = this.G.width = this.BW; this.S.height = this.G.height = this.BH; this.E.width = Math.ceil(this.BW * this.ES); this.E.height = Math.ceil(this.BH * this.ES); for (const c of [this.s, this.g, this.e]) c.imageSmoothingEnabled = false;
    if (!this.gl || !this.ok) return; const gl = this.gl, N = gl.NEAREST; for (const k of ['ba', 'bb', 'ca', 'cb']) this.target(k, this.BW, this.BH, 1); this.target('sc', this.BW, this.BH, 2); this.target('ray', Math.ceil(this.BW / 2), Math.ceil(this.BH / 2)); for (let i = 0; i < 5; i++) { const w = Math.max(2, this.BW >> (i + 1)), h = Math.max(2, this.BH >> (i + 1)); this.target('d' + i, w, h); this.target('u' + i, w, h); }
    for (const k of ['S', 'G', 'E']) { if (this.tx[k]) gl.deleteTexture(this.tx[k]); this.tx[k] = this.tex(this[k].width, this[k].height, gl.RGBA8, gl.RGBA, null, k === 'E' ? gl.LINEAR : N, gl.CLAMP_TO_EDGE); }
  },
  use(k, fb, w, h) { const gl = this.gl, P = this.P = this.pr[k]; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb ? fb.f : null); gl.viewport(0, 0, w, h); this.unit = 0; this.i('uN', this.tx.noise); this.f('uT', this.time % 3600); },
  loc(n) { const P = this.P; return n in P.u ? P.u[n] : (P.u[n] = this.gl.getUniformLocation(P.p, n)); },
  f(n, ...v) { const l = this.loc(n); if (l) this.gl[`uniform${v.length}f`](l, ...v); }, v3(n, a) { const l = this.loc(n); if (l) this.gl.uniform3f(l, a[0], a[1], a[2]); },
  i(n, t) { const gl = this.gl, l = this.loc(n); if (!l) return; gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, this.unit++); },
  tri() { this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); },
  shockwave(x, y, k = 5) { if (this.shock.length > 3) this.shock.shift(); this.shock.push({ x, y, r: 4, k }); },

  /* world -> canvases */
  world(G, a) {
    const w = G.world, W = Math.ceil(Cam.w) + 2, H = Math.ceil(Cam.h) + 2, { s, g, e } = this, ix = Cam.ix, iy = Cam.iy, ES = this.ES; this.UW = Math.min(W, this.BW); this.UH = Math.min(H, this.BH);
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); e.setTransform(1, 0, 0, 1, 0, 0); e.globalAlpha = 1; e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, Math.ceil(W * ES), Math.ceil(H * ES)); s.setTransform(1, 0, 0, 1, -ix, -iy); g.setTransform(1, 0, 0, 1, -ix, -iy); e.setTransform(ES, 0, 0, ES, -ix * ES, -iy * ES); s.globalAlpha = 1;
    /* chunks: anything on screen must be ready, the ring around it is painted in spare time */
    const c0 = Math.floor(ix / CPX), c1 = Math.floor((ix + W) / CPX), r0 = Math.floor(iy / CPX), r1 = Math.floor((iy + H) / CPX), vis = [], now = performance.now(); Tiles.want.length = 0; let gen = 2;
    for (let cy = r0 - 1; cy <= r1 + 1; cy++) for (let cx = c0 - 1; cx <= c1 + 1; cx++) { const on = cx >= c0 && cx <= c1 && cy >= r0 && cy <= r1; if (!on && !w.has(cx, cy) && gen-- <= 0) continue; const c = w.chunk(cx, cy); c.seen = now; if (on) { if (c.full || !c.canvas) Tiles.now(w, c); Tiles.fix(w, c); vis.push(c); } else if (c.full || !c.canvas) Tiles.want.push(c); else Tiles.fix(w, c); }
    const nd = this.need; if (nd.length) { Tiles.want.unshift(...nd.filter(c => c.full || !c.canvas)); nd.length = 0; if (Tiles.want.length) Tiles.work(w, 7); } else if (Tiles.want.length) Tiles.work(w, 2.2 * clamp(Cam.z, 1, 2)); if (w.chunks.size > 260 && G.tick % 120 === 0) for (const [k, c] of w.chunks) if (now - c.seen > 20000 && Math.abs(c.cx - c0) + Math.abs(c.cy - r0) > 12) { w.chunks.delete(k); if (w.last === c) w.last = null; const ed = w.edits.get(k); if (ed) ed.lq = c.lq.slice(); }
    for (const c of vis) { s.drawImage(c.canvas, c.cx * CPX, c.cy * CPX); if (c.glow) g.drawImage(c.glow, c.cx * CPX, c.cy * CPX); }
    const t = this.time, wind = Env.wind, objs = []; for (let cy = r0 - 1; cy <= r1 + 1; cy++) for (let cx = c0 - 1; cx <= c1 + 1; cx++) if (w.has(cx, cy)) objs.push(Tiles.objs(w, w.chunk(cx, cy)));
    const x0 = ix - 70, x1 = ix + W + 70, y0 = iy - 100, y1 = iy + H + 100;
    for (const L of objs) for (const q of L.back) { if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1) continue; if (q.door) { let near = 0; for (const p of G.people) if (Math.abs(p.x - q.x - 6) < 17 && p.y > q.y - 4 && p.y < q.y + 44) near = 1; if (near !== (q.o > .5 ? 1 : 0) && Snd && G.tick - (q.t || 0) > 20) { q.t = G.tick; Snd.at('door', q.x, q.y); } q.o = near; const d = blockSprite(q.door, near); s.drawImage(d.c, q.x, q.y); continue; } this.plant(q, t, wind, G); }
    for (const L of objs) for (const q of L.crowns) { if (q.x < x0 - 60 || q.x > x1 + 60 || q.y < y0 || q.y > y1 + 120) continue; const sw = q.tree === 'crystal' || q.tree === 'mushroom' ? 0 : (Math.sin(t * 1.1 + q.id * .7) * .018 + Math.sin(t * 2.3 + q.id) * .008) * (1 + Math.abs(wind)) + wind * .022; const { c, g: gg, w: cw, h: ch } = q.c; s.setTransform(1, 0, -sw, 1, q.x - ix, q.y - iy); s.drawImage(c, -cw / 2, -ch); if (gg) { g.setTransform(1, 0, -sw, 1, q.x - ix, q.y - iy); g.globalAlpha = .55; g.drawImage(gg, -cw / 2, -ch); g.globalAlpha = 1; } } s.setTransform(1, 0, 0, 1, -ix, -iy); g.setTransform(1, 0, 0, 1, -ix, -iy);
    G.drawBack(s, g, e, a); for (const L of objs) { for (const q of L.front) if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) this.plant(q, t, wind, G); } G.drawFront(s, g, e, a); this.fires = objs; g.globalAlpha = s.globalAlpha = e.globalAlpha = 1;
  },
  plant(q, t, wind, G) {
    const { s, g } = this, c = q.s.c; if (!q.w) { s.drawImage(c, q.x, q.y); if (q.s.g) g.drawImage(q.s.g, q.x, q.y); return; }
    let k = Math.sin(t * 1.7 + q.tx * .9) * .07 * (1 + Math.abs(wind) * .8) + wind * .11; for (const p of G.people) { const d = p.x - q.x - c.width / 2; if (d > -15 && d < 15 && Math.abs(p.y - q.y - c.height) < 22) k += (d > 0 ? -1 : 1) * (1 - Math.abs(d) / 15) * .55 * Math.min(1, .4 + Math.abs(p.vx || 0) / 160); }
    if (q.w === 2) { s.setTransform(1, 0, 0, 1, Math.round(q.x - Cam.ix + Math.sin(t * 1.2 + q.y * .03 + q.x) * 1.4 + k * 3), q.y - Cam.iy); s.drawImage(c, 0, 0); } else { s.setTransform(1, 0, -k, 1, q.x - Cam.ix, q.y - Cam.iy + c.height); s.drawImage(c, 0, -c.height); if (q.s.g) { g.setTransform(1, 0, -k, 1, q.x - Cam.ix, q.y - Cam.iy + c.height); g.drawImage(q.s.g, 0, -c.height); g.setTransform(1, 0, 0, 1, -Cam.ix, -Cam.iy); } } s.setTransform(1, 0, 0, 1, -Cam.ix, -Cam.iy);
  },
  light(G) {
    const w = G.world, x0 = Math.floor(Cam.ix / T) - 13, y0 = Math.floor(Cam.iy / T) - 13, W = Math.ceil(this.UW / T) + 27, H = Math.ceil(this.UH / T) + 27, t = this.time; Light.begin(w, x0, y0, W, H, Env.light, (x, y) => .88 + .12 * Math.sin(t * 9 + x * 3.7 + y) * Math.sin(t * 5.3 + x)); G.lights(Light); Light.spread(); Light.finish(); return [x0, y0, W, H];
  },
  scenery(kind, key) {
    const c = this.cur[kind]; if (c && c.key === key && c.ready) return; const n = Scenery.get(kind, key); if (n === c) return; if (!n.ready) { if (!c) { Scenery.finish(); } else return; } this.prev[kind] = c || n; this.cur[kind] = n; this.mix[kind] = c ? 0 : 1;
  },
  /* how far below ground the camera is, and the height the painted hills should sit at */
  depth(w, dt) { const E = Env, cx = Cam.x / T; if (w.menu) { E.depth = 0; E.ground = w.menuY; this.cd = -99; return; } let lo = -1e9, av = 0; for (let i = -2; i <= 2; i++) { const h = w.surf(cx + i * 11); lo = Math.max(lo, h); av += Math.min(h, SEA); } const jump = Math.abs(av / 5 * T - E.ground) > 1400; E.ground = jump ? av / 5 * T : damp(E.ground, av / 5 * T, .9, dt); this.cd = Cam.y / T - lo; const d = smooth((this.cd - 15) / 10); E.depth = jump ? d : damp(E.depth, d, 5, dt); if (E.depth < .001) E.depth = 0; if (E.depth > .999) E.depth = 1; E.skyY = E.ground - 90 * T; },
  /* far things shrink less than near ones when the view grows: hills, clouds and the sun are drawn on a smaller sheet of their own */
  farther() { const k = Math.max(1, Cam.z / 1.32); this.bz = k / (1 + .3 * (k - 1)); if (this.bz < 1.004) this.bz = 1; this.WB = this.bz === 1 ? this.UW : Math.ceil(this.UW / this.bz) + 1; this.HB = this.bz === 1 ? this.UH : Math.ceil(this.UH / this.bz) + 1; this.ox = Math.floor((this.VW - this.WB) / 2) + 1; this.oy = Math.floor((this.VH - this.HB) / 2) + 1; },
  sunPos(G) { const S = Env.sun, M = Env.moon, W = this.WB, H = this.HB, B = this.bz, hy = H * .5 + this.VH * .1; const sx = lerp(-.06, 1.06, S.u) * W, sy = hy - Math.sin(clamp(S.u, -.1, 1.1) * Math.PI) * H * .5 + 12; this.sun = Env.eclipse > .5 && G.ecl ? [G.ecl[0] - Cam.ix, G.ecl[1] - Cam.iy] : this.sunAt ? this.sunAt : [sx * B, sy * B]; this.moon = [lerp(-.05, 1.05, M.u) * W, hy - Math.sin(clamp(M.u, 0, 1) * Math.PI) * H * .52 + 14]; },

  frame(G, a, dt) {
    this.time = (this.time || 0) + dt; const E = Env; if (G.mode === 'play') this.fit(); else if (this.zmax > 1.32) { this.zmax = 1.32; this.resize(); } Cam.frame(); this.world(G, a); this.farther(); for (let i = this.shock.length - 1; i >= 0; i--) { const q = this.shock[i]; q.r += dt * 330; q.k -= dt * q.k * 3.4 + dt * 1.2; if (q.k < .2) this.shock.splice(i, 1); }
    this.depth(G.world, dt); Scenery.work(2.5); this.scenery('surface', E.bio); if (this.cd > -9) this.scenery('cave', E.cave); for (const k of ['surface', 'cave']) this.mix[k] = Math.min(1, (this.mix[k] === undefined ? 1 : this.mix[k]) + dt / 1.6); this.sunPos(G); /* a very wide view gets its light worked out every other frame */ const fresh = !this.lr || Cam.z < 1.5 || G.world !== this.lrw || Math.abs(Cam.ix - this.lrx) + Math.abs(Cam.iy - this.lry) > 60 || (this.lrn = (this.lrn || 0) + 1) & 1; if (fresh) { this.lr = this.light(G); this.lrw = G.world; this.lrx = Cam.ix; this.lry = Cam.iy; } const lr = this.lr; if (!this.gl) return this.flat(G, lr); if (!this.ok) return;
    const gl = this.gl, F = this.fb, UW = this.UW, UH = this.UH, on = 1 - E.depth, sk = E.sun.k * on, sunL = [this.sun[0], this.sun[1], E.eclipse > .3 ? .35 * E.eclipse : sk, 15]; gl.disable(gl.BLEND);
    while (Scenery.uploads.length) { const l = Scenery.uploads.shift(); l.tex = this.tex(l.w, l.h, gl.RGBA8, gl.RGBA, new Uint8Array(l.pix.d.buffer), gl.NEAREST, gl.REPEAT); const t = l.tex; l.free = () => { gl.deleteTexture(t); l.tex = null; }; if (this.gl.isContextLost()) return; }
    const up = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); }; gl.activeTexture(gl.TEXTURE0); up(this.tx.S, this.S); up(this.tx.G, this.G); up(this.tx.E, this.E);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (this.lw !== lr[2] || this.lh !== lr[3]) { for (const k of ['L', 'Ti']) if (this.tx[k]) gl.deleteTexture(this.tx[k]); this.tx.L = this.tex(lr[2], lr[3], gl.RGBA8, gl.RGBA, null, gl.LINEAR, gl.CLAMP_TO_EDGE); this.tx.Ti = this.tex(lr[2], lr[3], gl.RGBA8, gl.RGBA, null, gl.NEAREST, gl.CLAMP_TO_EDGE); this.lw = lr[2]; this.lh = lr[3]; }
    const n4 = lr[2] * lr[3] * 4; gl.bindTexture(gl.TEXTURE_2D, this.tx.L); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, lr[2], lr[3], gl.RGBA, gl.UNSIGNED_BYTE, Light.px.subarray(0, n4)); gl.bindTexture(gl.TEXTURE_2D, this.tx.Ti); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, lr[2], lr[3], gl.RGBA, gl.UNSIGNED_BYTE, Light.tile.subarray(0, n4));
    const low = Math.pow(1 - clamp(E.sun.up, 0, 1), 1.6);
    /* sky and scenery */
    this.clx = (this.clx || 0) + dt * (4 + E.wind * 9); const dc = hex2rgb(E.dawnColor || '#ffffff').map(v => v / 255);
    const { bz, WB, HB } = this, sky = (fb, set) => { this.use('sky', fb, WB, HB); this.f('uRes', WB, HB); this.f('uOff', this.ox, this.oy); this.v3('uTop', E.top); this.v3('uMid', E.mid); this.v3('uHor', E.hor); this.v3('uGlow', E.glow); this.v3('uAmb', E.light); this.v3('uDawn', dc); this.f('uSun', sunL[0] / bz, sunL[1] / bz, E.eclipse > .3 ? 1 : sk, 15); this.f('uMoon', this.moon[0], this.moon[1], E.moon.k * on, ((G.world.day % 8) - 4) * 3.4); this.f('uA', HB * .5 + this.VH * .16, E.stars, E.cloud, E.storm); this.f('uB', E.aurora, E.hollowNight, E.eclipse, E.fog * .7); this.f('uShards', G.shardN()); this.f('uWon', G.world.won ? 1 : 0); this.f('uGk', G.world.menu ? .3 : .42 + low * .62); this.f('uCam', Cam.x, Cam.y); this.f('uCl', this.clx, 0); this.f('uNight', E.night); const sp = E.space || 0, hi = -Cam.y / T; this.f('uS1', sp, 0, G.world.s % 977 * .37, E.neb || 0); if (sp) { this.v3('uNa', E.nebA); this.v3('uNb', E.nebB); this.f('uSh', HB * (.74 + clamp((hi - 300) / 1700, 0, 1) * .46), lerp(1500, 480, clamp((hi - 260) / 1500, 0, 1))); } this.layers(set, 4, 0); this.tri(); };
    if (E.depth < .999) { sky(F.bb, this.cur.surface); if (this.mix.surface < 1) sky(F.ba, this.prev.surface); }
    if (this.cd > -9 && this.cur.cave) { const cave = (fb, set) => { this.use('cave', fb, WB, HB); this.v3('uAmb', set.amb); this.v3('uFogC', set.amb.map((v, i) => v * [.05, .06, .1][i])); this.layers(set, 3, 1); this.tri(); }; cave(F.cb, this.cur.cave); if (this.mix.cave < 1) cave(F.ca, this.prev.cave); }
    /* light, water and weather */
    this.use('comp', F.sc, UW, UH); this.f('uBz', bz); this.i('uBB', F.bb.t[0]); this.i('uBA', this.mix.surface < 1 ? F.ba.t[0] : F.bb.t[0]); this.i('uCB', F.cb.t[0]); this.i('uCA', this.mix.cave < 1 ? F.ca.t[0] : F.cb.t[0]); this.i('uS', this.tx.S); this.i('uG', this.tx.G); this.i('uLi', this.tx.L); this.i('uTi', this.tx.Ti); this.f('uMix', this.mix.surface, this.mix.cave); const far = v => Math.abs(v) > 120000 ? Math.floor(v / 12288) * 12288 : 0, bx = far(Cam.ix), by = far(Cam.iy); this.f('uCam', Cam.ix - bx, Cam.iy - by); this.f('uLO', lr[0] - bx / T, lr[1] - by / T); this.f('uLS', lr[2], lr[3]); this.f('uSun', ...sunL); this.v3('uGlow', E.glow); this.v3('uHor', E.hor); this.v3('uAmb', E.light); this.f('uW1', E.rain * on, E.snow * on, E.sand * on, E.ash * on); this.f('uW2', E.glint * on, 0, 0, 0); this.f('uFog', E.fog * on * .8); this.f('uWind', E.wind); this.f('uNight', E.night); this.tri();
    /* bloom */
    const Q = this.eco ? 0 : Settings.quality, n = Q ? 5 : 3; for (let i = 0; i < n; i++) { const d = F['d' + i], s = i ? F['d' + (i - 1)] : F.sc; this.use('down', d, d.w, d.h); this.i('uA', i ? s.t[0] : s.t[1]); this.i('uE', this.tx.E); this.f('uK', i ? 1 / d.w : 2 / this.BW, i ? 1 / d.h : 2 / this.BH); this.f('uPx', .75 / s.w, .75 / s.h); this.f('uEK', 2 * this.ES / this.E.width, 2 * this.ES / this.E.height); this.f('uFirst', i ? 0 : 1); this.tri(); }
    let last = F['d' + (n - 1)]; for (let i = n - 2; i >= 0; i--) { const d = F['d' + i], u = F['u' + i]; this.use('up', u, u.w, u.h); this.i('uA', last.t[0]); this.i('uE', d.t[0]); this.f('uK', 1 / u.w, 1 / u.h); this.f('uEK', 1 / u.w, 1 / u.h); this.f('uPx', .5 / last.w, .5 / last.h); this.f('uFirst', .92); this.tri(); last = u; }
    const ray = Settings.rays && Q && sk > .02 && E.eclipse < .3; if (ray) { this.use('ray', F.ray, F.ray.w, F.ray.h); this.i('uA', F.sc.t[1]); this.f('uSz', this.BW, this.BH); this.f('uUse', UW, UH); this.f('uSun', ...sunL); this.tri(); }
    /* everything together, with the sun over the top */
    this.use('fin', null, this.cv.width, this.cv.height); this.f('uBz', bz); this.i('uS', F.sc.t[0]); this.i('uE', this.tx.E); this.i('uB', last.t[0]); this.i('uR', ray ? F.ray.t[0] : this.tx.blank); this.f('uSc', this.cv.width, this.cv.height); this.f('uSz', this.BW, this.BH); this.f('uUse', Cam.w, Cam.h); this.f('uFr', Cam.fx, Cam.fy); this.f('uESz', this.E.width, this.E.height); this.f('uES', this.ES); this.f('uPxS', Math.max(1, this.cv.width / Cam.w)); this.f('uSun', ...sunL); this.v3('uGlow', E.glow); this.f('uK', Settings.bloom ? .8 : .25, ray ? .13 + low * .5 : 0, sk * (.42 + low * .78), (.05 + low * .13) * sk);
    for (let i = 0; i < 4; i++) { const q = this.shock[i]; this.f(`uSw[${i}]`, q ? q.x - Cam.ix : 0, q ? q.y - Cam.iy : 0, q ? q.r : 0, q ? q.k : 0); } const I = this.iris; this.f('uIris', I.x - Cam.ix, I.y - Cam.iy, I.r * Math.max(1, Cam.z / 1.3), I.on); this.v3('uIrisC', hex2rgb(I.c).map(v => v / 255)); this.f('uVig', ...this.vig); this.f('uGr', this.sat - E.storm * .12, 1.05, .34 + E.night * .1, this.heat); this.f('uCrt', Settings.crt); this.tri();
  },
  layers(set, n, cave) { const E = Env, off = []; for (let i = 0; i < n; i++) { const l = set.layers[i]; this.i('uT' + i, (l && l.tex) || this.tx.blank); if (!l || !l.tex) { this.f(`uL[${i}]`, 0, 1e6, 1, 1); off.push(0); continue; } const X = Math.floor((Cam.x - this.VW / 2) * l.f) + l.o + this.ox; if (cave) this.f(`uL[${i}]`, X, Math.floor((Cam.y - this.VH / 2) * l.f) + this.oy, l.w, l.h); else { const rise = (E.ground - (Cam.y + 26)) * l.f * (set.key === 'sky' ? .35 : .9); this.f(`uL[${i}]`, mod(X, l.w), Math.floor(this.HB * .5 + this.VH * (set.key === 'sky' ? .1 : .14) - l.g + (set.key === 'sky' ? clamp((E.skyY - Cam.y) * l.f * .5, -60, 90) : rise)), l.w, l.h); } off.push(l.fog); } if (!cave) this.f('uF', ...off); },
  /* no WebGL2: still playable, just without the shaders */
  flat(G, lr) { const c = this.c2, W = this.cv.width, H = this.cv.height, k = W / Cam.w, h = v => `rgb(${v.map(q => clamp(q * 255, 0, 255) | 0)})`, gr = c.createLinearGradient(0, 0, 0, H * .7); gr.addColorStop(0, h(Env.top)); gr.addColorStop(.6, h(Env.mid)); gr.addColorStop(1, h(Env.hor)); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false; if (!this.lc || this.lc.width !== lr[2] || this.lc.height !== lr[3]) { this.lc = mkCanvas(lr[2], lr[3]); this.lcg = this.lc.getContext('2d'); this.lim = this.lcg.createImageData(lr[2], lr[3]); } const n = lr[2] * lr[3] * 4; for (let i = 0; i < n; i += 4) { this.lim.data[i] = Math.min(255, Light.px[i] * 1.5); this.lim.data[i + 1] = Math.min(255, Light.px[i + 1] * 1.5); this.lim.data[i + 2] = Math.min(255, Light.px[i + 2] * 1.5); this.lim.data[i + 3] = 255; } this.lcg.putImageData(this.lim, 0, 0); this.s.setTransform(1, 0, 0, 1, 0, 0); this.s.globalCompositeOperation = 'source-atop'; this.s.globalAlpha = 1; const b = this.lb || (this.lb = mkCanvas(this.BW, this.BH)), q = b.getContext('2d'); if (b.width !== this.BW) { b.width = this.BW; b.height = this.BH; } q.globalCompositeOperation = 'copy'; q.imageSmoothingEnabled = true; q.drawImage(this.lc, lr[0] * T - Cam.ix, lr[1] * T - Cam.iy, lr[2] * T, lr[3] * T); this.s.globalCompositeOperation = 'multiply'; this.s.drawImage(b, 0, 0); this.s.globalCompositeOperation = 'source-over'; c.drawImage(this.S, Cam.fx, Cam.fy, Cam.w, Cam.h, 0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.drawImage(this.G, Cam.fx, Cam.fy, Cam.w, Cam.h, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.drawImage(this.E, Cam.fx * this.ES, Cam.fy * this.ES, Cam.w * this.ES, Cam.h * this.ES, 0, 0, W, H); const I = this.iris; if (I.on) { c.fillStyle = '#07161c'; c.beginPath(); c.rect(0, 0, W, H); c.arc((I.x - Cam.ix) * k, (I.y - Cam.iy) * k, Math.max(0, I.r * k), 0, TAU, true); c.fill(); } },
};
