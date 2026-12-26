'use strict';
/* The pixel painter. Bodies are built from rounded shapes, lit from the upper left, cut down to seven
   tones and outlined, one pixel at a time and again for every frame. So the animals bend, breathe and
   run like puppets but every single pixel looks placed by hand. */
const u32 = c => { const v = hex2rgb(c); return (255 << 24 | v[2] << 16 | v[1] << 8 | v[0]) >>> 0; };
const PX = (() => {
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5), LX = -.5, LY = -.7, LZ = .51;
  let W = 0, H = 0, C = null, I = null, img = null, pid = 0, LV = 9, box = [0, 0, 0, 0];
  let a = 1, b = 0, c = 0, d = 1, tx = 0, ty = 0, ia = 1, ib = 0, ic = 0, id = 1, sc = 1;
  const bufs = new Map(), stack = [], rims = new Uint32Array(4096), outs = new Uint32Array(4096), gls = new Uint8Array(4096); gls[4092] = 1;
  const inv = () => { const q = a * d - b * c || 1e-6; ia = d / q; ib = -b / q; ic = -c / q; id = a / q; sc = Math.sqrt(Math.abs(q)); };
  /* seven tones of one colour: 0 is the outline, 6 the highlight. Shadows lean violet, light leans warm */
  const ramp = (m, L) => {
    let r = m.r[L]; if (r) return r; r = m.r[L] = new Uint32Array(8); const c = m.c, sh = m.sh || '#1d1047', hi = m.hi || '#fff2cf', l = L / 9, k = m.glow ? 1 : .36 + .64 * l;
    const S = [mixHex(mixHex(c, sh, .7), '#04030b', .72), mixHex(c, sh, .76), mixHex(c, sh, .56), mixHex(c, sh, .3), c, mixHex(c, hi, .34), mixHex(c, hi, .72), m.rim || mixHex(c, '#ffffff', .4)];
    for (let i = 0; i < 8; i++) { const v = hex2rgb(S[i]), n = i === 7 ? Math.max(k, .8) : k, t = 1 - n; r[i] = (255 << 24 | clamp(v[2] * (n + t * .16), 0, 255) << 16 | clamp(v[1] * n, 0, 255) << 8 | clamp(v[0] * (n - t * .06), 0, 255)) >>> 0; } return r;
  };
  const P = {
    get w() { return W; }, get h() { return H; }, get lit() { return LV; },
    /* a paint: base colour, optional pattern p(u, v, t, q, x, y) that may hand a pixel to another ramp by adding 10, 20 ... */
    mat: (c, o) => Object.assign({ c, r: [], di: .55, k: 1, up: 0 }, o),
    begin(w, h, ox, oy, lit) { W = w; H = h; const key = w * 4096 + h; let q = bufs.get(key); if (!q) { const im = new ImageData(w, h); q = { im, C: new Uint32Array(im.data.buffer), I: new Uint16Array(w * h) }; bufs.set(key, q); } img = q.im; C = q.C; I = q.I; C.fill(0); I.fill(0); pid = 0; LV = clamp(Math.round(lit * 9), 0, 9); stack.length = 0; a = d = 1; b = c = 0; tx = ox; ty = oy; inv(); box = [w, h, 0, 0]; return P; },
    push() { stack.push([a, b, c, d, tx, ty]); return P; }, pop() { [a, b, c, d, tx, ty] = stack.pop(); inv(); return P; },
    move(x, y) { tx += a * x + c * y; ty += b * x + d * y; return P; }, turn(q) { const s = Math.sin(q), k = Math.cos(q), A = a, B = b; a = A * k + c * s; b = B * k + d * s; c = c * k - A * s; d = d * k - B * s; inv(); return P; },
    scale(x, y = x) { a *= x; b *= x; c *= y; d *= y; inv(); return P; }, at(x, y) { return [a * x + c * y + tx, b * x + d * y + ty]; },
    part(m) { pid = pid % 4090 + 1; rims[pid] = m && m.rim !== 0 ? ramp(m, LV)[7] : 0; outs[pid] = m ? ramp(m, LV)[0] : 0xff120a1a; gls[pid] = m && m.glow && !m.nb ? 1 : 0; return pid; },
    /* one smooth body out of capsules [x0, y0, r0, x1, y1, r1, ...]; k is how softly they melt together */
    body(m, k, S, same) {
      const p = same || P.part(m), n = S.length / 6 | 0, R = ramp(m, LV), R2 = m.m2 ? ramp(m.m2, LV) : R, R3 = m.m3 ? ramp(m.m3, LV) : R, pat = m.p, di = m.di, K = m.k, up = m.up; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = i * 6 + j * 3, X = a * S[q] + c * S[q + 1] + tx, Y = b * S[q] + d * S[q + 1] + ty, r = S[q + 2] * Math.max(Math.abs(a) + Math.abs(c), Math.abs(b) + Math.abs(d)) + 1.5; if (X - r < x0) x0 = X - r; if (X + r > x1) x1 = X + r; if (Y - r < y0) y0 = Y - r; if (Y + r > y1) y1 = Y + r; }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); if (x0 >= x1 || y0 >= y1) return P; if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1;
      const N = n * 9, Q = P.q || (P.q = new Float64Array(900)); for (let i = 0; i < n; i++) { const s = i * 6, q = i * 9, ex = S[s + 3] - S[s], ey = S[s + 4] - S[s + 1], l = ex * ex + ey * ey; Q[q] = S[s]; Q[q + 1] = S[s + 1]; Q[q + 2] = S[s + 2]; Q[q + 3] = ex; Q[q + 4] = ey; Q[q + 5] = l > 1e-6 ? 1 / l : 0; Q[q + 6] = S[s + 5] - S[s + 2]; }
      const od = 1 / sc;
      for (let y = y0; y < y1; y++) for (let x = x0, o = y * W + x0; x < x1; x++, o++) {
        const X = x + .5 - tx, Y = y + .5 - ty, u = ia * X + ic * Y, v = ib * X + id * Y; let D = 1e9, r = 1, gx = 0, gy = 0;
        for (let q = 0; q < N; q += 9) { const dx = u - Q[q], dy = v - Q[q + 1]; let t = (dx * Q[q + 3] + dy * Q[q + 4]) * Q[q + 5]; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = dx - Q[q + 3] * t, qy = dy - Q[q + 4] * t, l = Math.sqrt(qx * qx + qy * qy) || 1e-6, rr = Q[q + 2] + Q[q + 6] * t, dd = l - rr; if (D > 1e8) { D = dd; r = rr; gx = qx / l; gy = qy / l; } else { let h = .5 + .5 * (D - dd) / k; if (h <= 0) continue; if (h > 1) h = 1; D += (dd - D) * h - k * h * (1 - h); r += (rr - r) * h; gx += (qx / l - gx) * h; gy += (qy / l - gy) * h; } }
        if (D >= 0) { if (D < od && I[o] && I[o] !== p) { C[o] = R[m.sep || 1]; I[o] = p; } continue; }
        let q = 1 + D / r; q = q < 0 ? 0 : q > 1 ? 1 : q; let nx = ia * gx + ib * gy, ny = ic * gx + id * gy; const nl = Math.sqrt(nx * nx + ny * ny) || 1; nx *= q / nl; ny *= q / nl; const nz = Math.sqrt(1 - q * q);
        let t = (nx * LX + ny * LY + nz * LZ) * .62 * K + .4 + up, w = 0; if (pat) { t = pat(u, v, t, q, x, y); if (t > 9) { w = t > 19 ? 2 : 1; t -= w * 10; } }
        let i = (t * 6 + B4[(y & 3) << 2 | x & 3] * di + .5) | 0; i = i < 1 ? 1 : i > 6 ? 6 : i; C[o] = (w ? w > 1 ? R3 : R2 : R)[i]; I[o] = p;
      }
      return P;
    },
    ball(m, x, y, r, r2) { if (r2 === undefined || r2 === r) return P.body(m, 1, [x, y, r, x, y, r]); P.push().move(x, y).scale(1, r2 / r).body(m, 1, [0, 0, r, 0, 0, r]); return P.pop(); },
    limb(m, x0, y0, r0, x1, y1, r1, x2, y2, r2) { return P.body(m, 1.2, x2 === undefined ? [x0, y0, r0, x1, y1, r1] : [x0, y0, r0, x1, y1, r1, x1, y1, r1, x2, y2, r2]); },
    chain(m, p, w0, w1, k = 1) { const S = [], n = p.length - 1; for (let i = 0; i < n; i++) S.push(p[i][0], p[i][1], lerp(w0, w1, i / n), p[i + 1][0], p[i + 1][1], lerp(w0, w1, (i + 1) / n)); return P.body(m, k, S); },
    /* a long bendy tube, link by link, all one part */
    tube(m, p, w0, w1) { const n = p.length - 1, id = P.part(m); for (let i = 0; i < n; i++) P.body(m, 1, [p[i][0], p[i][1], lerp(w0, w1, i / n), p[i + 1][0], p[i + 1][1], lerp(w0, w1, (i + 1) / n)], id); return P; },
    /* any picture made of a rule: fn(u, v, x, y) gives a tone from 0 to 1, more than 9 for the second ramp, less than 0 for nothing */
    field(m, x, y, r, fn, r2 = r) { const p = P.part(m), R = ramp(m, LV), R2 = m.m2 ? ramp(m.m2, LV) : R, R3 = m.m3 ? ramp(m.m3, LV) : R, [cx, cy] = P.at(x, y), q = r * sc, q2 = r2 * sc, x0 = Math.max(0, Math.floor(cx - q)), y0 = Math.max(0, Math.floor(cy - q2)), x1 = Math.min(W, Math.ceil(cx + q)), y1 = Math.min(H, Math.ceil(cy + q2)); if (x0 >= x1 || y0 >= y1) return P; if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1; for (let Y = y0; Y < y1; Y++) for (let X = x0, k = Y * W + x0; X < x1; X++, k++) { const a1 = X + .5 - tx, b1 = Y + .5 - ty; let t = fn(ia * a1 + ic * b1, ib * a1 + id * b1, X, Y); if (t < 0) continue; let w = 0; if (t > 9) { w = t > 19 ? 2 : 1; t -= w * 10; } let i = (t * 6 + B4[(Y & 3) << 2 | X & 3] * m.di + .5) | 0; i = i < 1 ? 1 : i > 6 ? 6 : i; C[k] = (w ? w > 1 ? R3 : R2 : R)[i]; I[k] = m.free ? 4091 : p; } return P; },
    /* a flat or cut shape: bev > 0 chisels the edges, t is its tone, g fades the tone along a line */
    poly(m, V, o = {}) {
      const p = P.part(m), n = V.length / 2 | 0, R = ramp(m, LV), R2 = m.m2 ? ramp(m.m2, LV) : R, X = [], Y = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const x = a * V[i * 2] + c * V[i * 2 + 1] + tx, y = b * V[i * 2] + d * V[i * 2 + 1] + ty; X.push(x); Y.push(y); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(W, Math.ceil(x1) + 1); y1 = Math.min(H, Math.ceil(y1) + 1); if (x0 >= x1 || y0 >= y1) return P; if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1;
      const T0 = o.t === undefined ? .5 : o.t, bev = o.bev || 0, g = o.g, pat = o.p || m.p, di = o.di === undefined ? m.di : o.di; let area = 0; const E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += X[i] * Y[j] - X[j] * Y[i]; } for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = X[j] - X[i], ey = Y[j] - Y[i], l = Math.sqrt(ex * ex + ey * ey) || 1, s = area > 0 ? 1 : -1; E.push([X[i], Y[i], ex, ey, 1 / (l * l), (ey / l * s) * LX + (-ex / l * s) * LY]); }
      let gx = 0, gy = 0, gl = 0, gX = 0, gY = 0; if (g) { gX = a * g[0] + c * g[1] + tx; gY = b * g[0] + d * g[1] + ty; gx = a * g[3] + c * g[4] + tx - gX; gy = b * g[3] + d * g[4] + ty - gY; gl = 1 / (gx * gx + gy * gy || 1); }
      for (let y = y0; y < y1; y++) { const cy = y + .5, S = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = Y[i], B = Y[j]; if ((A <= cy) !== (B <= cy)) S.push(X[i] + (cy - A) / (B - A) * (X[j] - X[i])); } S.sort((p, q) => p - q);
        for (let s = 0; s + 1 < S.length; s += 2) { const L = Math.max(x0, Math.ceil(S[s] - .5)), Rr = Math.min(x1 - 1, Math.floor(S[s + 1] - .5)); for (let x = L, k = y * W + L; x <= Rr; x++, k++) { let t = T0; if (g) { const q = clamp(((x + .5 - gX) * gx + (cy - gY) * gy) * gl, 0, 1); t = g[2] + (g[5] - g[2]) * q; } if (bev) { let md = 1e9, mt = 0; for (const e of E) { const dx = x + .5 - e[0], dy = cy - e[1], q = clamp((dx * e[2] + dy * e[3]) * e[4], 0, 1), hx = dx - e[2] * q, hy = dy - e[3] * q, l = hx * hx + hy * hy; if (l < md) { md = l; mt = e[5]; } } md = Math.sqrt(md); if (md < bev) t += mt * .42 * (o.soft ? 1 - md / bev : 1); } let w = 0; if (pat) { const xx = x + .5 - tx, yy = cy - ty; t = pat(ia * xx + ic * yy, ib * xx + id * yy, t, 0, x, y); if (t > 9) { w = 1; t -= 10; } } let i = (t * 6 + B4[(y & 3) << 2 | x & 3] * di + .5) | 0; i = i < 1 ? 1 : i > 6 ? 6 : i; C[k] = (w ? R2 : R)[i]; I[k] = p; } }
      }
      if (o.sep !== 0) P.seam(p, x0, y0, x1, y1, R[m.sep || 1]); return P;
    },
    /* darkens what lies right next to a new part so the two stay apart */
    seam(p, x0, y0, x1, y1, col) { for (let y = Math.max(1, y0); y < Math.min(H - 1, y1); y++) for (let x = Math.max(1, x0), k = y * W + x; x < Math.min(W - 1, x1); x++, k++) if (I[k] && I[k] !== p && (I[k - 1] === p || I[k + 1] === p || I[k - W] === p || I[k + W] === p) && C[k]) { C[k] = col; } },
    tuft(m, x, y, q, l, w, t = .5) { const s = Math.sin(q), k = Math.cos(q); return P.poly(m, [x - s * w, y + k * w, x + k * l, y + s * l, x + s * w, y - k * w], { t }); },
    /* single pixels and one-pixel lines, in local places */
    /* the same without an outline: sparks, dust and light */
    glint(col, x, y, w = 1, h = 1) { P.nd = 4092; P.dot(col, x, y, w, h); P.nd = 4095; return P; }, nd: 4095,
    dot(col, x, y, w = 1, h = 1) { const X = Math.round(a * x + c * y + tx - w / 2), Y = Math.round(b * x + d * y + ty - h / 2); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = X + i, v = Y + j; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u; C[k] = col; if (!I[k]) I[k] = P.nd; if (u < box[0]) box[0] = u; if (v < box[1]) box[1] = v; if (u + 1 > box[2]) box[2] = u + 1; if (v + 1 > box[3]) box[3] = v + 1; } return P; },
    line(col, x0, y0, x1, y1, on = 0) { let X = Math.floor(a * x0 + c * y0 + tx), Y = Math.floor(b * x0 + d * y0 + ty); const U = Math.floor(a * x1 + c * y1 + tx), V = Math.floor(b * x1 + d * y1 + ty), dx = Math.abs(U - X), dy = -Math.abs(V - Y), sx = X < U ? 1 : -1, sy = Y < V ? 1 : -1; let e = dx + dy; for (let g = 0; g < 400; g++) { if (X >= 0 && Y >= 0 && X < W && Y < H) { const k = Y * W + X; if (!on || I[k]) { C[k] = col; if (!I[k]) I[k] = 4094; if (X < box[0]) box[0] = X; if (Y < box[1]) box[1] = Y; if (X + 1 > box[2]) box[2] = X + 1; if (Y + 1 > box[3]) box[3] = Y + 1; } } if (X === U && Y === V) break; const q = 2 * e; if (q >= dy) { e += dy; X += sx; } if (q <= dx) { e += dx; Y += sy; } } return P; },
    tone: (m, i) => ramp(m, LV)[i],
    /* finish: glowing edge on the far side, dark outline all round, then onto the canvas */
    end(cv, o = {}) {
      const x0 = Math.max(1, box[0] - 1), y0 = Math.max(1, box[1] - 1), x1 = Math.min(W - 1, box[2] + 1), y1 = Math.min(H - 1, box[3] + 1);
      if (o.white) { for (let k = 0; k < C.length; k++) if (I[k]) C[k] = 0xffffffff; }
      else {
        if (o.tint) for (let y = y0; y < y1; y++) for (let x = x0, k = y * W + x0; x < x1; x++, k++) if (I[k]) { const v = C[k]; C[k] = (0xff000000 | ((v >> 16 & 255) * .45 + 140 | 0) << 16 | ((v >> 8 & 255) * .45 + 140 | 0) << 8 | (v & 255) * .45 + 140 | 0) >>> 0; }
        if (!o.norim) for (let y = y0; y < y1; y++) for (let x = x0, k = y * W + x0; x < x1; x++, k++) { const p = I[k]; if (!p || p > 4090 || !rims[p]) continue; if (!I[k + 1] || !I[k + W]) { if (!I[k + 1] || (!I[k + W] && x & 1)) C[k] = rims[p]; } }
        const ol = o.line; for (let y = y0; y < y1; y++) for (let x = x0, k = y * W + x0; x < x1; x++, k++) if (!I[k]) { const n1 = I[k - 1], n2 = I[k + 1], n3 = I[k - W], n4 = I[k + W], p = n1 && n1 !== 4092 && n1 !== 4091 ? n1 : n2 && n2 !== 4092 && n2 !== 4091 ? n2 : n3 && n3 !== 4092 && n3 !== 4091 ? n3 : n4 !== 4092 && n4 !== 4091 ? n4 : 0; if (p) C[k] = ((ol || (p > 4093 ? 0xff120a1a : outs[p])) & 0xffffff | 0xf0000000) >>> 0; } else if (!gls[I[k]]) C[k] = (C[k] & 0xffffff | 0xf0000000) >>> 0;
      }
      /* painted pixels are a touch see-through: that is how the shader tells paint from light */
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } (cv.g || (cv.g = cv.getContext('2d', { willReadFrequently: true }))).putImageData(img, 0, 0); return cv;
    },
    /* hand-set pixels: rows of letters, each letter a colour in pal */
    stamp(rows, pal, x, y, f = 1) { const X = Math.round(a * x + c * y + tx), Y = Math.round(b * x + d * y + ty), F = a < 0 ? -f : f, w = rows[0].length; for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) { const q = pal[rows[j][i]]; if (!q) continue; const u = X + (F > 0 ? i : -1 - i), v = Y + j; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u; C[k] = q; if (!I[k]) I[k] = 4095; if (u < box[0]) box[0] = u; if (v < box[1]) box[1] = v; if (u + 1 > box[2]) box[2] = u + 1; if (v + 1 > box[3]) box[3] = v + 1; } return P; },
  };
  return P;
})();
/* a cheap, steady grain that sticks to the body it is painted on */
const grain = (u, v, s = 1) => { let h = Math.imul(Math.floor(u * s) + 7919, 374761393) ^ Math.imul(Math.floor(v * s) + 104729, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* short strokes of fur, lying backwards */
const fur = (u, v, t, k = .12) => t + (grain(u * .34 + v * .2, v * .8) - .5) * k * 2;
