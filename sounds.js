'use strict';
/* Recorded sound: six soundtracks and a set of effects made with ElevenLabs. Every one of them has a stand-in that the
   game makes by itself (audio.js), so nothing goes silent while a file is loading or when it cannot be loaded. */
const Rec = {
  /* effect: [file, volume, slowest and fastest playback] */
  FX: {
    hit: ['hit.wav', .5, .92, 1.12], hitHeavy: ['hitHeavy.wav', .62, .9, 1.06], swing: ['swing.wav', .2, .9, 1.2], parry: ['parry.wav', .42, .96, 1.06], boomBig: ['boomBig.mp3', .95, .9, 1.05], launch: ['launch.mp3', .5, .94, 1.08], flyby: ['flyby.mp3', .62, .92, 1.08], siren: ['siren.mp3', .3, 1, 1],
    liftoff: ['liftoff.mp3', .9, .97, 1.03], touchdown: ['touchdown.mp3', .5, .97, 1.03], fieldzap: ['fieldzap.wav', .5, .95, 1.08], gate: ['gate.mp3', .5, 1, 1], alarm: ['alarm.mp3', .26, 1, 1], field: ['field.wav', 1, 1, 1],
  },
  /* soundtrack: [file, the written one it stands in for, seconds of music in it, volume] */
  TR: { r_day: ['m_day.mp3', 'dawn', 69, .6], r_village: ['m_village.mp3', 'dawn', 64, .6], r_city: ['m_city.mp3', 'ember', 68, .55], r_space: ['m_space.mp3', 'sky', 65, .62], r_war: ['m_war.mp3', 'boss', 67, .6], r_boss: ['m_boss.mp3', 'boss', 68, .55] },
  b: {}, w: {}, use: [], shut: 0, field: 0,
  /* one file, decoded. A file that fails is not asked for again until the next visit */
  get(f, done) {
    if (this.w[f]) return; this.w[f] = 1; const c = Snd.ac, ok = a => { try { c.decodeAudioData(a, q => { this.b[f] = q; if (done) done(q); }, () => {}); } catch (e) { /* the built-in sound stays */ } };
    const x = new XMLHttpRequest(); x.open('GET', 'audio/' + f); x.responseType = 'arraybuffer'; x.onload = () => { if (x.response && x.response.byteLength > 500 && (x.status === 200 || x.status === 0)) ok(x.response); }; x.onerror = () => {}; try { x.send(); } catch (e) { /* the built-in sound stays */ }
  },
  start() { for (const k in this.FX) this.get(this.FX[k][0], k === 'field' ? q => this.hum(q) : null); },
  /* a barrier hums while you stand near it */
  hum(q) { const c = Snd.ac, s = c.createBufferSource(), g = c.createGain(); s.buffer = q; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(Snd.sfx); s.start(); this.hg = g; },
  /* the track that fits, or the written one while it loads. Three at a time stay in memory */
  track(k) {
    const T0 = this.TR[k]; if (this.b[T0[0]]) { const i = this.use.indexOf(k); if (i >= 0) this.use.splice(i, 1); this.use.push(k); if (this.use.length > 3) { const o = this.use.find(q => q !== k && !(Snd.cur && Snd.cur.k === q)); if (o) { this.use.splice(this.use.indexOf(o), 1); const f = this.TR[o][0]; delete this.b[f]; delete this.w[f]; } } return k; } if (Settings.music > 0) this.get(T0[0]); return '';
  },
  /* where are we, and what is going on? */
  place(o) {
    const p = Game.me; if (Snd.disk || Snd.sc === 'menu' || !p || Game.mode !== 'play') return ''; if (Game.boss) return 'r_boss'; if (Game.raid || (typeof Nat !== 'undefined' && (Nat.b || Nat.sk)) || (typeof Air !== 'undefined' && Air.B.length)) { this.wt = Snd.ac.currentTime; return 'r_war'; } if (this.wt && Snd.ac.currentTime - this.wt < 6) return 'r_war';
    const v = this.town(p); if (v && (v.adv || Env.night < .6)) return v.adv ? 'r_city' : 'r_village'; if (p.y < SPY * T) return 'r_space'; if (o === 'cave' || o === 'night' || o === 'sky') return ''; return Math.floor(Snd.ac.currentTime / 205) % 2 === 0 ? 'r_day' : '';
  },
  town(p) { for (const N of Civ.on.values()) { const v = N[0] && (N[0].v || (N[0].town && N[0].town)); if (!v) continue; if (v.x0 === undefined) { if (hyp(v.x * T - p.x, v.y * T - p.y) < 460) return v; continue; } if (p.x > (v.x0 - 12) * T && p.x < (v.x1 + 12) * T && Math.abs(v.y * T - p.y) < 560) return v; } return null; },
  /* play it once, and once more a little before it ends, so there is never a gap */
  loop(C, t) {
    const T0 = this.TR[C.k], q = this.b[T0[0]] || C.q; if (!q) return; C.q = q; if (C.nx !== undefined && t < C.nx) return; const c = Snd.ac, s = c.createBufferSource(), g = c.createGain(), e = T0[2], again = C.nx !== undefined, t0 = Math.max(t, C.nx || 0) + .02; s.buffer = q; s.connect(g); g.connect(C.g); g.gain.setValueAtTime(again ? 0 : T0[3], t0); if (again) g.gain.linearRampToValueAtTime(T0[3], t0 + 1.6); g.gain.setValueAtTime(T0[3], t0 + e - 2.2); g.gain.linearRampToValueAtTime(0, t0 + e); s.start(t0); s.stop(t0 + e + .1); C.nx = t0 + e - 2.2; (C.src = C.src || []).push(s); if (C.src.length > 3) C.src.shift();
  },
};
for (const k in Rec.TR) MUSIC[k] = Object.assign({}, MUSIC[Rec.TR[k][1]], { rec: 1 });
/* stand-ins for the effects that only exist as recordings */
Object.assign(SFX, { liftoff: [['n', 'lowpass', 300, 1800, 2.6, .6], ['sine', 60, 38, 2.4, .5]], touchdown: [['n', 'lowpass', 1600, 220, 1.5, .4]], fieldzap: [['sawtooth', 900, 120, .2, .14], ['n', 'highpass', 2600, 6000, .16, .16]], gate: [['sine', 900, 220, .6, .14], ['triangle', 180, 120, .2, .16, .5]], alarm: [['square', 880, 880, .16, .06], ['square', 660, 660, .16, .06, .2], ['square', 880, 880, .16, .06, .4], ['square', 660, 660, .16, .06, .6]], field: [] });
{
  const st = Snd.start, pl = Snd.play, pt = Snd.pickTrack, bg = Snd.begin, cm = Snd.compose, fr = Snd.frame;
  Snd.start = function () { const had = this.ac; st.call(this); if (this.ac && !had) Rec.start(); };
  Snd.play = function (k, v = 1, pan = 0, rate) {
    const D = Rec.FX[k], q = D && Rec.b[D[0]], c = this.ac; if (!q || !c) return pl.call(this, k, v, pan, rate); if (Settings.sfx <= 0 || c.state !== 'running') return; const now = c.currentTime; if (now - (this.last[k] || -1) < .028) return; this.last[k] = now;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = q; s.playbackRate.value = rate && rate !== 1 ? clamp(rate, .7, 1.5) : rnd(D[2], D[3]); g.gain.value = D[1] * v; s.connect(g); let o = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; } o.connect(this.sfx); s.start();
  };
  Snd.pickTrack = function () { const o = pt.call(this), k = this.ac && Rec.place(o); return k ? Rec.track(k) || o : o; };
  Snd.begin = function (k) { const o = this.cur; bg.call(this, k); if (o && o.src) for (const s of o.src) try { s.stop(this.ac.currentTime + 6); } catch (e) { /* it had ended */ } };
  Snd.compose = function (t) { if (this.cur && this.cur.M.rec) { Rec.loop(this.cur, t); this.cur.nt = t; return; } return cm.call(this, t); };
  Snd.frame = function (dt) { fr.call(this, dt); if (Rec.hg && this.ac) Rec.hg.gain.setTargetAtTime(Game.mode === 'play' ? Rec.field * .2 : 0, this.ac.currentTime, .12); Rec.field = 0; };
}
