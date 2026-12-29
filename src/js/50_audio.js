/* ───────────── เสียง ─────────────
   สังเคราะห์สดทั้งหมด ไม่มีไฟล์เสียง: ดนตรีบรรยากาศ เสียงประจำดาว ระฆังคาบโคจร และเสียงบรรยาย */
const AC = self.AudioContext || self.webkitAudioContext;
const snd = { ctx: null, on: false, vol: store.get('vol', .8), nodes: {}, scene: null, mood: null, tick: 0, next: 0, bell: 0, chord: 0 };
// ระดับเสียงของดาวแต่ละดวง = 1 ÷ คาบโคจร แล้วเลื่อนขึ้นทีละอ็อกเทฟจนหูได้ยิน
const TONE = {}; { const oct = { mercury: 1100, venus: 860, earth: 530, moon: 430, mars: 280, ceres: 240, jupiter: 178, saturn: 142, uranus: 100, neptune: 101, pluto: 68, haumea: 60, makemake: 56, eris: 60, halley: 230, encke: 640 }; for (const id in oct) { const T = id === 'moon' ? 29.530588 : TEXT[id]?.yr; let f = 1 / (T * 86400); while (f < oct[id]) f *= 2; TONE[id] = f; } }
const semis = (r, s) => r * 2 ** (s / 12);
// อารมณ์ดนตรีของแต่ละที่: โน้ตหลัก (Hz) คอร์ด (ครึ่งเสียง) ความสว่าง ความถี่ระฆัง
const MOOD = {
  all: { r: 73.42, c: [[0, 7, 14, 18, 21], [-3, 4, 12, 16, 21], [-7, 5, 12, 14, 21], [-5, 7, 14, 16, 23]], b: .5, bell: 3.4 },
  sun: { r: 73.42, c: [[0, 7, 12, 16, 19], [5, 12, 16, 21, 24], [-2, 5, 12, 14, 21]], b: .85, bell: 5 },
  mercury: { r: 92.5, c: [[0, 7, 14, 18, 23], [2, 9, 14, 18, 21]], b: .8, bell: 1.1 },
  venus: { r: 69.3, c: [[0, 1, 7, 13, 15], [-2, 5, 8, 13, 15]], b: .22, bell: 7 },
  earth: { r: 98, c: [[0, 7, 11, 14, 19], [-3, 4, 11, 12, 19], [-7, 5, 9, 12, 16], [-5, 7, 11, 14, 21]], b: .55, bell: 2.2 },
  moon: { r: 98, c: [[0, 7, 14, 19], [-3, 7, 14, 21]], b: .4, bell: 4.2 },
  mars: { r: 82.41, c: [[0, 7, 13, 15], [-2, 5, 12, 13], [1, 8, 13, 17]], b: .3, bell: 5.5 },
  belt: { r: 73.42, c: [[0, 7, 10, 15], [-4, 3, 10, 14]], b: .3, bell: 3 },
  jupiter: { r: 65.41, c: [[0, 7, 12, 16, 22], [-2, 5, 10, 14, 17], [-7, 5, 9, 12, 16]], b: .5, bell: 6 },
  saturn: { r: 61.74, c: [[0, 7, 14, 15, 22], [-4, 3, 10, 14, 19], [-2, 5, 12, 14, 21]], b: .55, bell: 1.3 },
  uranus: { r: 73.42, c: [[0, 6, 12, 16, 20], [2, 8, 14, 18, 22]], b: .45, bell: 2.8 },
  neptune: { r: 69.3, c: [[0, 7, 14, 15, 19], [-4, 3, 8, 15, 19], [-2, 5, 10, 14, 17]], b: .5, bell: 3.6 },
  pluto: { r: 55, c: [[0, 7, 14], [-2, 5, 12]], b: .28, bell: 6.5 },
};
const moodOf = id => MOOD[id] || MOOD[sysOf(id)] || (id === 'kuiper' || DWARFS.includes(id) || CRAFTS.includes(id) ? MOOD.pluto : COMETS.includes(id) ? MOOD.mercury : MOOD.all);

function audioStart() {                              // ต้องเรียกจากการแตะปุ่มเท่านั้น
  if (!AC) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* iOS รุ่นเก่า */ }
  if (!snd.ctx) {
    const c = snd.ctx = new AC({ latencyHint: 'playback' }), N = snd.nodes;
    N.master = c.createGain(); N.master.gain.value = 0; N.comp = c.createDynamicsCompressor(); N.comp.threshold.value = -16; N.comp.ratio.value = 3.2; N.comp.attack.value = .01; N.comp.release.value = .3; N.master.connect(N.comp).connect(c.destination);
    N.verb = c.createConvolver(); N.verb.buffer = impulse(c, 5.2); N.wet = c.createGain(); N.wet.gain.value = .85; N.verb.connect(N.wet).connect(N.master);
    for (const [k, g, s] of [['music', .5, .55], ['world', .6, .25], ['fx', .7, .5]]) { const b = N[k] = c.createGain(); b.gain.value = g; b.connect(N.master); const e = c.createGain(); e.gain.value = s; b.connect(e).connect(N.verb); }
    N.white = noiseBuf(c, 5, 0); N.brown = noiseBuf(c, 7, 1);
    snd.next = c.currentTime + .1; snd.bell = c.currentTime + 1.5;
  }
  if (!say.ready && self.speechSynthesis) { say.ready = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { /* ไม่มีเสียงพูด */ } }   // iOS ให้พูดได้ต่อเมื่อเคยเริ่มจากการแตะ
  snd.ctx.resume?.(); setSound(true); return true;
}
function setSound(on) {
  snd.on = on; const c = snd.ctx; if (!c) return; if (on) c.resume?.();
  const g = snd.nodes.master.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? snd.vol : 0, t, on ? .5 : .12); store.set('snd', on);
  if (!on) { hush(); setTimeout(() => { if (!snd.on) c.suspend?.(); }, 700); }
}
function setVol(v) { snd.vol = v; store.set('vol', v); if (snd.ctx && snd.on) snd.nodes.master.gain.setTargetAtTime(v, snd.ctx.currentTime, .06); }
function impulse(c, len) { const n = c.sampleRate * len | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, e = (1 - t) ** 3.1 * (i < 1200 ? i / 1200 : 1); lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * t); d[i] = lp * e; } } return b; }
function noiseBuf(c, len, brown) { const n = c.sampleRate * len | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.4; } else d[i] = w * .5; } const k = 4000; for (let i = 0; i < k; i++) { const t = i / k; d[i] = d[i] * t + d[n - k + i] * (1 - t); } return b; }
/* เครื่องมือประกอบเสียง */
function voice() { const c = snd.ctx, out = c.createGain(), list = []; out.gain.value = 0; return { c, out, list, add(n) { list.push(n); return n; } }; }
function osc(v, type, f, g, det = 0) { const o = v.add(v.c.createOscillator()), a = v.c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; a.gain.value = g; o.connect(a); o.start(); return { o, a }; }
function hiss(v, { brown = 1, type = 'lowpass', f = 400, q = .7, g = .3, rate = 1 }) { const s = v.add(v.c.createBufferSource()), b = v.c.createBiquadFilter(), a = v.c.createGain(); s.buffer = brown ? snd.nodes.brown : snd.nodes.white; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b).connect(a).connect(v.out); s.start(0, Math.random() * 3); return { s, b, a }; }
function lfo(v, param, rate, depth, type = 'sine') { const o = v.add(v.c.createOscillator()), a = v.c.createGain(); o.type = type; o.frequency.value = rate; a.gain.value = depth; o.connect(a).connect(param); o.start(v.c.currentTime + Math.random() * .01); return o; }
/* เสียงประจำดาว */
const WORLD = {
  all(v) { const w = hiss(v, { f: 210, g: .10 }); lfo(v, w.b.frequency, .05, 90); const d = osc(v, 'sine', 36.7, .16); d.a.connect(v.out); lfo(v, d.a.gain, .07, .05); },
  sun(v) { const r = hiss(v, { f: 130, g: .75 }); lfo(v, r.b.frequency, .11, 55); lfo(v, r.a.gain, .19, .25); for (const [f, g, k] of [[41, .34, .13], [55, .2, .17], [82, .09, .23]]) { const o = osc(v, 'sine', f, g); o.a.connect(v.out); lfo(v, o.a.gain, k, g * .6); lfo(v, o.o.frequency, k * .7, 1.2); } const h = hiss(v, { brown: 0, type: 'bandpass', f: 1500, q: .6, g: .028 }); lfo(v, h.a.gain, .31, .02); },
  mercury(v) { [1, 2.76, 5.4, 8.93, 11.3].forEach((m, i) => { const o = osc(v, 'sine', 311 * m, .034 / (i + 1)); o.a.connect(v.out); lfo(v, o.a.gain, .09 + i * .061, .03 / (i + 1)); lfo(v, o.o.detune, .07 + i * .03, 9); }); const h = hiss(v, { brown: 0, type: 'highpass', f: 5200, g: .02 }); lfo(v, h.a.gain, .16, .018); },
  venus(v) { const r = hiss(v, { f: 95, q: 1.6, g: 1.05 }); lfo(v, r.b.frequency, .06, 30); lfo(v, r.a.gain, .09, .35); const o = osc(v, 'triangle', 34.6, .30); o.a.connect(v.out); lfo(v, o.o.frequency, .05, .8); const b = hiss(v, { type: 'bandpass', f: 240, q: 5, g: .42 }); lfo(v, b.b.frequency, .043, 80); },
  earth(v) { const s = hiss(v, { brown: 0, type: 'lowpass', f: 700, g: .10 }); lfo(v, s.a.gain, .105, .085); lfo(v, s.b.frequency, .105, 430); const s2 = hiss(v, { brown: 0, type: 'lowpass', f: 900, g: .06 }); lfo(v, s2.a.gain, .083, .055); const w = hiss(v, { f: 320, g: .16 }); lfo(v, w.b.frequency, .07, 140); for (const [f, r, g] of [[4180, 13.5, .0085], [4630, 17.2, .006], [3790, 9.6, .005]]) { const o = osc(v, 'sine', f, 0), a = v.c.createGain(); a.gain.value = 0; lfo(v, a.gain, r, g, 'square'); o.a.gain.value = 1; o.a.connect(a); const m = v.c.createGain(); m.gain.value = .5; a.connect(m).connect(v.out); lfo(v, m.gain, .13 + r * .01, .5); } },
  moon(v) { const o = osc(v, 'sine', 110, .10); o.a.connect(v.out); lfo(v, o.a.gain, .05, .07); const p = osc(v, 'sine', 164.8, .045); p.a.connect(v.out); lfo(v, p.a.gain, .037, .04); const r = hiss(v, { f: 70, g: .22 }); lfo(v, r.a.gain, .08, .1); },
  mars(v) { const w = hiss(v, { type: 'bandpass', f: 230, q: 1.7, g: .95 }); lfo(v, w.b.frequency, .071, 110); lfo(v, w.a.gain, .113, .5); const g = hiss(v, { type: 'bandpass', f: 520, q: 3.2, g: .34 }); lfo(v, g.b.frequency, .19, 190); lfo(v, g.a.gain, .087, .28); const t = osc(v, 'sine', 41.2, .15); t.a.connect(v.out); lfo(v, t.a.gain, .9, .10); },
  belt(v) { const w = hiss(v, { f: 150, g: .32 }); lfo(v, w.a.gain, .13, .16); v.grit = .55; },
  jupiter(v) { const r = hiss(v, { f: 105, g: 1.1 }); lfo(v, r.a.gain, .14, .4); const s = hiss(v, { brown: 0, type: 'bandpass', f: 1150, q: 1.1, g: .045 }); lfo(v, s.a.gain, .23, .04); lfo(v, s.b.frequency, .09, 600); const o = osc(v, 'sawtooth', 32.7, .055); const f = v.c.createBiquadFilter(); f.frequency.value = 170; o.a.connect(f).connect(v.out); lfo(v, f.frequency, .05, 70); v.whistle = [2600, 420, 1.5]; v.crackle = .5; },
  saturn(v) { for (const [f, d, k] of [[392, 90, .061], [587, 130, .043], [294, 60, .077]]) { const o = osc(v, 'sine', f, .026); o.a.connect(v.out); lfo(v, o.o.frequency, k, d); lfo(v, o.a.gain, k * 1.7, .022); } const h = hiss(v, { brown: 0, type: 'bandpass', f: 6400, q: 2.2, g: .022 }); lfo(v, h.a.gain, .21, .02); const r = hiss(v, { f: 120, g: .4 }); lfo(v, r.a.gain, .07, .15); v.whistle = [300, 1250, 3.6]; v.glass = .8; },
  uranus(v) { const w = hiss(v, { type: 'bandpass', f: 640, q: 3.4, g: .42 }); lfo(v, w.b.frequency, .049, 260); lfo(v, w.a.gain, .08, .22); for (const [f, g] of [[207.4, .05], [293.2, .035], [414.8, .022]]) { const o = osc(v, 'sine', f, g); o.a.connect(v.out); lfo(v, o.o.detune, .063 + g, 34); lfo(v, o.a.gain, .05 + g, g * .8); } },
  neptune(v) { const w = hiss(v, { brown: 0, type: 'bandpass', f: 760, q: 7, g: .22 }); lfo(v, w.b.frequency, .083, 420); lfo(v, w.a.gain, .061, .13); const x = hiss(v, { type: 'bandpass', f: 300, q: 2.4, g: .8 }); lfo(v, x.b.frequency, .121, 150); lfo(v, x.a.gain, .097, .4); const o = osc(v, 'sine', 52.8, .16); o.a.connect(v.out); },
  pluto(v) { const w = hiss(v, { f: 120, g: .14 }); lfo(v, w.a.gain, .05, .08); const o = osc(v, 'sine', 140.3, .035); o.a.connect(v.out); lfo(v, o.a.gain, .031, .034); v.glass = .22; },
  comet(v) { const h = hiss(v, { brown: 0, type: 'highpass', f: 3200, g: .05 }); lfo(v, h.a.gain, .33, .03); lfo(v, h.b.frequency, .11, 1400); const b = hiss(v, { type: 'bandpass', f: 420, q: 1.3, g: .4 }); lfo(v, b.b.frequency, .09, 170); v.glass = .5; },
  craft(v) { const h = hiss(v, { brown: 0, type: 'bandpass', f: 2100, q: 5, g: .035 }); lfo(v, h.a.gain, .7, .02); const o = osc(v, 'sine', 70, .09); o.a.connect(v.out); v.beep = 2.7; },
};
const LEVEL = { all: .8, sun: .85, mercury: 1.8, venus: .72, earth: 1.9, comet: 1.8, moon: .9 };   // ปรับให้แต่ละที่ดังใกล้เคียงกัน
const worldOf = id => !id ? 'all' : WORLD[id] ? id : CRAFTS.includes(id) ? 'craft' : COMETS.includes(id) ? 'comet' : id === 'kuiper' || DWARFS.includes(id) ? 'pluto' : id === 'titan' ? 'venus' : BODY[id]?.of ? 'moon' : 'all';
function setWorld(id) {
  snd.want = id; snd.mood = moodOf(id); if (!snd.ctx) return; const k = worldOf(id); if (snd.scene?.k === k) return;
  const t = snd.ctx.currentTime, old = snd.scene; if (old) { old.v.out.gain.cancelScheduledValues(t); old.v.out.gain.setTargetAtTime(0, t, .9); setTimeout(() => { old.v.list.forEach(n => { try { n.stop(); } catch { /* หยุดแล้ว */ } }); old.v.out.disconnect(); }, 5200); }
  const v = voice(); WORLD[k](v); v.out.connect(snd.nodes.world); v.out.gain.setTargetAtTime(LEVEL[k] || 1, t + .1, 1.3); snd.scene = { k, v };
}
/* โน้ตเดี่ยว */
function pan(x) { const c = snd.ctx; if (!c.createStereoPanner) return c.createGain(); const p = c.createStereoPanner(); p.pan.value = x; return p; }
function bell(f, g = .2, { at = 0, len = 3.2, x = 0, bus = 'music', soft = false } = {}) {
  if (!snd.on || !snd.ctx) return; const c = snd.ctx, t = c.currentTime + at + .01, p = pan(x); p.connect(snd.nodes[bus]);
  for (const [m, a, d] of soft ? [[1, 1, 1], [2, .18, .5]] : [[1, 1, 1], [2.005, .42, .62], [3.01, .16, .4], [5.4, .07, .2]]) { if (f * m > 15000) continue; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * a, t + (soft ? .05 : .006)); e.gain.exponentialRampToValueAtTime(.0001, t + len * d); o.connect(e).connect(p); o.start(t); o.stop(t + len * d + .05); }
}
const chime = (id, g = .22) => TONE[id] && bell(TONE[id], g, { len: 4.2, bus: 'fx' });
function sweep(f0, f1, len, g, bus = 'world') { const c = snd.ctx, t = c.currentTime, o = c.createOscillator(), e = c.createGain(), p = pan(Math.random() * 1.2 - .6); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + len * .25); e.gain.linearRampToValueAtTime(0, t + len); o.connect(e).connect(p).connect(snd.nodes[bus]); o.start(t); o.stop(t + len + .05); }
function burst(f, q, len, g, bus = 'world', type = 'bandpass', f1) { const c = snd.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(), p = pan(Math.random() * 1.4 - .7); s.buffer = snd.nodes.white; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + len); b.Q.value = q; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(e).connect(p).connect(snd.nodes[bus]); s.start(t, Math.random() * 4); s.stop(t + len + .05); }
/* เสียงประกอบการกด การบิน และการจุดดวงอาทิตย์ */
function tap(k = 0) { if (snd.on && snd.ctx) bell([1174.7, 1568, 880, 587.3][k] || 1174.7, .035, { len: .28, bus: 'fx', soft: true }); }
function whoosh(len = 2.4) {
  if (!snd.on || !snd.ctx) return; const c = snd.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = snd.nodes.brown; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(130, t); b.frequency.exponentialRampToValueAtTime(980, t + len * .45); b.frequency.exponentialRampToValueAtTime(110, t + len);
  e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.62, t + len * .42); e.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(e).connect(snd.nodes.fx); s.start(t, Math.random() * 4); s.stop(t + len + .1);
}
function ignite() {
  if (!snd.on || !snd.ctx) return; const c = snd.ctx, t = c.currentTime, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(27, t + 2.6); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.95, t + .05); e.gain.exponentialRampToValueAtTime(.0001, t + 4.2); o.connect(e).connect(snd.nodes.fx); o.start(t); o.stop(t + 4.4); burst(240, .5, 3.6, .55, 'fx', 'lowpass', 60); burst(1800, .4, 2.2, .10, 'fx', 'bandpass', 300);
}
/* วงดนตรีเดินเอง */
function pad(freqs, dur, bright) {
  const c = snd.ctx, t = snd.next, f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.setValueAtTime(240 + bright * 500, t); f.frequency.linearRampToValueAtTime(420 + bright * 1900, t + dur * .5); f.frequency.linearRampToValueAtTime(240 + bright * 420, t + dur * 1.35); f.connect(snd.nodes.music);
  freqs.forEach((q, i) => { const e = c.createGain(), g = [.23, .13, .09, .07, .055][i] || .05; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + dur * .42); e.gain.setValueAtTime(g, t + dur * .8); e.gain.linearRampToValueAtTime(0, t + dur * 1.36); e.connect(f); for (const [ty, d, m] of i ? [['triangle', -6, 1], ['sawtooth', 7, .26]] : [['sine', 0, 1.1], ['triangle', 4, .5]]) { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.value = q; o.detune.value = d; a.gain.value = m; o.connect(a).connect(e); o.start(t); o.stop(t + dur * 1.4); } });
}
function audioTick() {
  if (!snd.on || !snd.ctx || snd.ctx.state !== 'running') return; const c = snd.ctx, t = c.currentTime, M = snd.mood ||= MOOD.all;
  if (snd.next < t - 1) snd.next = t + .05;
  if (snd.next < t + .4) { const ch = M.c[snd.chord++ % M.c.length]; snd.cur = ch.map(s => semis(M.r, s)); pad(snd.cur, 9.5, M.b); snd.next += 9.5; }
  if (t > snd.bell && snd.cur) { const f = snd.cur[1 + Math.random() * (snd.cur.length - 1) | 0] * (Math.random() < .55 ? 4 : 8); if (f < 2600) bell(f, .028 + Math.random() * .035, { x: Math.random() * 1.6 - .8, len: 3.6 + Math.random() * 2 }); snd.bell = t + M.bell * (.45 + Math.random() * 1.1); }
  const v = snd.scene?.v; if (!v) return; const r = Math.random;
  if (v.whistle && r() < .035) { const [a, b, l] = v.whistle; sweep(a * (.8 + r() * .5), b * (.8 + r() * .5), l * (.7 + r() * .8), .028); }
  if (v.crackle && r() < v.crackle * .22) for (let i = 0; i < 1 + r() * 4; i++) setTimeout(() => snd.on && burst(900 + r() * 2600, 2.4, .03 + r() * .09, .05 + r() * .06), r() * 260);
  if (v.glass && r() < v.glass * .16) bell(1800 + r() * 3400, .012 + r() * .016, { len: 1.4 + r(), x: r() * 1.8 - .9, bus: 'world' });
  if (v.grit && r() < v.grit * .12) burst(260 + r() * 900, 3.5, .06 + r() * .22, .16 * r());
  if (v.beep && t > (v.nb || 0)) { v.nb = t + v.beep; bell(987.8, .035, { len: .5, soft: true, bus: 'world', x: -.25 }); setTimeout(() => snd.on && bell(1318.5, .022, { len: .6, soft: true, bus: 'world', x: .3 }), 230); }
}
setInterval(audioTick, 110);
document.addEventListener('visibilitychange', () => { if (!snd.ctx) return; if (document.hidden) snd.ctx.suspend?.(); else if (snd.on) snd.ctx.resume?.(); });

/* เสียงบรรยาย: ใช้เสียงภาษาไทยที่มากับเครื่องของผู้ชม */
const say = { v: null, on: store.get('say', true), cur: null };
function findVoice() { try { const l = speechSynthesis.getVoices(); say.v = l.find(v => /^th/i.test(v.lang) && /kanya|premwadee|narisa|achara|google/i.test(v.name)) || l.find(v => /^th/i.test(v.lang)) || null; } catch { say.v = null; } }
if (self.speechSynthesis) { findVoice(); speechSynthesis.addEventListener?.('voiceschanged', findVoice); }
function duck(on) { if (snd.ctx) { const t = snd.ctx.currentTime; snd.nodes.music.gain.setTargetAtTime(on ? .26 : .5, t, .4); snd.nodes.world.gain.setTargetAtTime(on ? .26 : .6, t, .4); } }
function speak(text, done) {                         // คืน true ถ้าได้เริ่มพูด
  hush(); if (!say.on || !snd.on || !self.speechSynthesis) return false; if (!say.v) findVoice(); if (!say.v) return false;
  const u = new SpeechSynthesisUtterance(text); u.voice = say.v; u.lang = 'th-TH'; u.rate = .96; u.pitch = 1; u.volume = Math.min(1, snd.vol + .15); say.cur = u;
  u.onend = u.onerror = () => { if (say.cur === u) { say.cur = null; duck(false); done?.(); } }; duck(true); try { speechSynthesis.speak(u); } catch { say.cur = null; duck(false); return false; } return true;
}
function hush() { if (say.cur) { say.cur = null; duck(false); } try { self.speechSynthesis?.cancel(); } catch { /* ไม่มีเสียงพูด */ } }
