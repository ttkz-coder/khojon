/* ───────────── เวลา ตำแหน่ง และกล้อง ───────────── */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = {
  t: Date.now(), rate: 86400, playing: true, auto: true,     // rate = วินาทีในฉากต่อวินาทีจริง
  focus: null, p: P_ART, pTo: P_ART, m: 0, mTo: 0,           // p = สัดส่วนระยะ  m = โหมดเทียบขนาด
  orbits: 1, names: 1, dust: 1, figs: 0,
  front: 0, frontV: 0, live: false, W: 1, H: 1, dpr: 1, ui: { l: 0, r: 0, t: 0, b: 0 },
};
const T_MIN = Date.UTC(1900, 0, 1), T_MAX = Date.UTC(2120, 0, 1);
const sK = () => (S.p - P_ART) / (1 - P_ART);                // 0 = ย่อส่วน  1 = สัดส่วนจริง
const tmpA = new V3(), tmpB = new V3(), tmpC = new V3(), Y_UP = new V3(0, 1, 0);
const poleW = {}; for (const id in SPIN) poleW[id] = { P: W(raDecVec(SPIN[id][0], SPIN[id][1])).normalize(), N: W(raDecVec(SPIN[id][0] + 90, 0)).normalize() };
for (const id in poleW) poleW[id].M = new V3().crossVectors(poleW[id].P, poleW[id].N);
const LINE_X = { sun: -115.5, mercury: 0, venus: 4.6, earth: 9.7, moon: 9.7, mars: 14.6, jupiter: 30, saturn: 67, uranus: 97, neptune: 108.5, pluto: 115, eris: 116.6, haumea: 118.2, makemake: 119.6, ceres: 120.8 };
const LINE_C = 52, LINE_W = 140;
const lineAxis = () => S.W / S.H < .9;                        // จอตั้งเรียงบนลงล่าง จอนอนเรียงซ้ายไปขวา
const linePos = (id, o) => { const q = id === 'moon' ? -2.3 : 0; return lineAxis() ? o.set(q, -LINE_X[id], 0) : o.set(LINE_X[id], q, 0); };
const sysOf = id => id && BODY[id] ? (BODY[id].of || id) : null;
const lnMix = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));

// ความเร็วหมุนที่ตามองแล้วไม่เวียนหัว ถ้าเวลาเดินเร็วเกินจะหมุนด้วยความเร็วคงที่แทน แล้วค่อยไหลกลับเข้าค่าจริง
function visAngle(o, key, exact, degPerSec, cap, dt) {
  const k = o['_' + key] ??= { v: exact, e: 0, c: false };
  if (Math.abs(degPerSec) <= cap) { if (k.c) { k.e = wrap180(k.v - exact); k.c = false; } k.e *= Math.exp(-dt * 1.4); if (Math.abs(k.e) < .02) k.e = 0; k.v = exact + k.e; }
  else { k.v += Math.sign(degPerSec) * cap * dt; k.c = true; }
  return k.v;
}
function setBasis(mesh, X, Y, Z, R, sq) {
  const e = mesh.matrix.elements, a = R * sq[0], b = R * sq[1], c = R * sq[2];
  e[0] = X.x * a; e[1] = X.y * a; e[2] = X.z * a; e[4] = Y.x * b; e[5] = Y.y * b; e[6] = Y.z * b; e[8] = Z.x * c; e[9] = Z.y * c; e[10] = Z.z * c; mesh.matrixWorldNeedsUpdate = true;
}
const Xb = new V3(), Zb = new V3();
function toScene(au, flat, o) {                              // AU → หน่วยฉาก
  o.set(au[0], au[2] * flat, -au[1]); const r = o.length(); return r < 1e-9 ? o.set(0, 0, 0) : o.multiplyScalar(UNIT * r ** (S.p - 1));
}
function step(dt) {
  const spd = S.playing ? S.rate : 0;
  S.t = clamp(S.t + spd * dt * 1000, T_MIN, T_MAX);
  S.p = Math.abs(S.pTo - S.p) < 1e-4 ? S.pTo : damp(S.p, S.pTo, 2.2, dt); S.m = Math.abs(S.mTo - S.m) < 1e-3 ? S.mTo : damp(S.m, S.mTo, 2.4, dt);
  if (S.frontV) S.front = Math.min(S.front + S.frontV * dt * (1 + S.front * .02), 5000);
  const k = sK(), m = S.m, me = m * m * (3 - 2 * m), days = (S.t - J2000) / DAY, dps = spd / 86400;
  uExp.value = S.p; uDays.value = days; uTime.value += dt; dustU.uFront.value = S.front; const fl = lerp(.3, 1, k); uFlatS.value = lerp(.55, 1, k);
  // ดวงอาทิตย์
  const sb = BODY.sun; sb.R = lnMix(lnMix(sb.art, trueR(sb.r), k), 109.1, me); linePos('sun', tmpA); sb.pos.set(0, 0, 0).lerp(tmpA, me); sun.grp.position.copy(sb.pos); sb.lit = smooth(0, 8, S.front);
  for (const id of [...PLANETS, ...DWARFS, ...COMETS]) {
    const b = BODY[id]; b.au = helio(id, S.t); b.rAU = vlen(b.au);
    b.flat.value = PLANETS.includes(id) ? fl : id === 'ceres' ? uFlatS.value : 1;
    toScene(b.au, b.flat.value, b.pos); b.R = lnMix(b.art, COMETS.includes(id) ? .01 : trueR(b.r), k);
  }
  for (const id of CRAFTS) { const b = BODY[id], a = craftAt(id, S.t); b.gone = !a; b.au = a || [0, 0, 0]; b.rAU = vlen(b.au); if (a) toScene(a, 1, b.pos); b.R = lnMix(b.art, .012, k); }
  for (const id of MOONS) {
    const b = BODY[id], par = BODY[b.of], rt = moonRate(id), a = id === 'moon' ? 384400 : MOON_EL[id][1];
    const va = visAngle(b, 'o', rt * days, rt * dps, 40, dt), v = moonVec(id, S.t, va - rt * days), r = vlen(v);
    b.rel ??= new V3(); b.rel.set(v[0], v[2], -v[1]).normalize(); b.R = lnMix(b.art, trueR(b.r), k);
    const dist = lnMix(par.art * b.orb * (r * AU_KM / a), trueR(r * AU_KM), k); b.dist = dist; b.pos.copy(par.pos).addScaledVector(b.rel, dist); b.au = par.au; b.rAU = par.rAU;
  }
  if (me > 0) for (const id in LINE_X) if (id !== 'sun') { const b = BODY[id]; b.pos.lerp(linePos(id, tmpA), me); b.R = lnMix(b.R, b.r / 6378.1, me); }
  const sys = sysOf(S.focus);
  for (const id in BODY) {
    const b = BODY[id]; if (id === 'sun') continue;
    b.grp.position.copy(b.pos); const out = me > .02 && !(id in LINE_X), far = b.of && k > .6 && sys !== b.of;
    b.grp.visible = !out && !far && !b.gone && !(b.of && me > .02 && id !== 'moon');
    const r = b.pos.length(); b.lit = me > .5 ? 1 : smooth(-2, 3, S.front - r); if (b.lit < .002) b.grp.visible = false; b.ping = Math.max(0, b.ping - dt * .55);   // แสงยังไปไม่ถึง ก็ยังไม่มีใครเห็น
    b.L ??= new V3(); b.L.copy(b.pos).multiplyScalar(-1 / Math.max(r, 1e-6)); if (me > 0) b.L.lerp(tmpB.copy(camera.position).sub(b.grp.getWorldPosition(tmpC)).normalize().multiplyScalar(.7).add(lineAxis() ? tmpA.set(-.55, .55, 0) : tmpA.set(-.7, .4, 0)).normalize(), me).normalize();
    if (!b.spin) continue;
    const u = b.u, q = poleW[id];
    if (q && id !== 'moon') {                                 // หมุนตามค่าจริงของ IAU
      const sp = SPIN[id], a = visAngle(b, 's', sp[2] + sp[3] * days, sp[3] * dps, 26, dt) * RAD;
      Xb.copy(q.N).multiplyScalar(Math.cos(a)).addScaledVector(q.M, Math.sin(a)); Zb.crossVectors(Xb, q.P); setBasis(b.spin, Xb, q.P, Zb, b.R, b.sq); u.uPole.value.copy(q.P); b.poleV = q.P;
    } else {                                                  // บริวารหันหน้าเดียวเข้าหาดาวแม่
      const P = id === 'moon' ? q.P : poleW[b.of]?.P || Y_UP; Xb.copy(b.rel).negate(); Xb.addScaledVector(P, -Xb.dot(P)).normalize(); Zb.crossVectors(Xb, P); setBasis(b.spin, Xb, P, Zb, b.R, b.sq); u.uPole.value.copy(P); b.poleV = P;
    }
    u.uSun.value.copy(b.L); u.uLit.value = b.lit; u.uI.value = lerp(lerp(2.0, 1.32, smooth(.3, 9, b.rAU)), 1.08, me); u.uPing.value = b.ping * (S.focus === id ? .3 : 1); u.uAmb.value = lerp(b.of ? .055 : S.focus === id ? .020 : .036, .035, me);
    b.near = damp(b.near, S.focus === id ? smooth(6, 2.2, cam.d / b.R) : 0, 3, dt); u.uNear.value = b.near; b.surf = damp(b.surf, b.surfTo || 0, 3, dt); u.uSurf.value = b.surf; u.uSunAng.value = id === 'jupiter' ? .016 : .00465 / Math.max(b.rAU, .3);
    if (b.shell) { b.shell.visible = b.grp.visible && b.cut < .5; }
    if (b.ringMesh) {
      const Rr = b.R; b.ringMesh.scale.setScalar(Rr); b.ringMesh.visible = me < .5 || id === 'saturn'; b.ringMesh.quaternion.setFromUnitVectors(Y_UP, b.poleV); b.ringMesh.material.uniforms.uR.value = Rr; const g = RINGS[b.ring].rad; u.uRing.value.set(g[0] * Rr, g[1] * Rr, b.ringK);
    }
    // เงาทาบ: ดาวแม่บังบริวาร และบริวารทอดเงาลงดาวแม่
    const oc = u.uOcc.value; if (b.of) { const par = BODY[b.of]; oc[0].set(par.pos.x - b.pos.x, par.pos.y - b.pos.y, par.pos.z - b.pos.z, me > .02 ? 0 : b.dist * par.r / (id === 'moon' ? 384400 : MOON_EL[id][1])); }
    else if (b.moons.length) {                               // ใช้ระยะจริงคิดเงา ไม่อย่างนั้นจะเกิดสุริยุปราคาทุกเดือน (ดาวพฤหัสบดีใช้ระยะในภาพ เพราะเงาบริวารตกทุกรอบอยู่แล้ว)
      let n = 0; for (const mn of b.moons) { const o = BODY[mn], real = id !== 'jupiter', D = real ? (mn === 'moon' ? vlen(moonGeo(S.t)) * AU_KM : MOON_EL[mn][1]) / b.r * b.R : o.dist, rr = real ? o.r / b.r * b.R : o.R; tmpA.copy(o.rel).multiplyScalar(D); const al = tmpA.dot(b.L); if (al > 0 && n < 4 && me < .02 && rr > b.R * .01 && tmpB.copy(tmpA).addScaledVector(b.L, -al).length() < b.R * 1.4 + rr) oc[n++].set(tmpA.x, tmpA.y, tmpA.z, rr); }
      while (n < 4) oc[n++].set(0, 0, 0, 0);
    }
  }
  BODY.earth.u.uCloudU.value = (BODY.earth.u.uCloudU.value + dt * .00035) % 1;
  // ดาวหาง
  for (const id of COMETS) {
    const b = BODY[id], u = b.cu, r = b.rAU, act = smooth(5.2, .7, r) ** 1.3; const v2 = helio(id, S.t + DAY * .2); toScene(v2, 1, tmpA).sub(b.pos).normalize(); u.uDir.value.copy(b.pos).normalize(); u.uVel.value.copy(tmpA);
    const L = lerp(15 * b.tail, 8 * b.tail, k); u.uLen.value = Math.max(.01, L * act * (1.1 - .35 * smooth(.9, .3, r))); u.uAct.value = act; u.uLit.value = b.lit * (1 - me); b.coma.material.uniforms.uR.value = (.35 + 1.15 * act) * lerp(1, .5, k); b.nuc.scale.setScalar(b.R * .8); b.nuc.rotation.set(uTime.value * .1, uTime.value * .17, 0); b.nuc.material.uniforms.uSun.value.copy(b.L); b.tail3.visible = act > .004; b.nuc.visible = S.focus === id && !cam.F;
  }
  for (const id of CRAFTS) { const b = BODY[id]; if (b.gone) continue; b.model.scale.setScalar(b.R); b.csun.value.copy(b.L); b.clit.value = b.lit * (1 - me); tmpA.copy(b.pos).multiplyScalar(-1).normalize(); b.model.quaternion.setFromUnitVectors(Y_UP, tmpA); if (paths[id].mesh) { const on = S.focus === id ? 1 : 0; b.pa = damp(b.pa || 0, on * (1 - me), 2.5, dt); paths[id].mesh.material.uniforms.uA.value = b.pa * .34; paths[id].mesh.visible = b.pa > .01; } }
  // วงโคจร
  for (const id of [...PLANETS, ...DWARFS, ...COMETS]) {
    const b = BODY[id], u = b.orbit.material.uniforms, o = elementsAt(id, S.t), P = planeVec(o, o.a, 0), Q = planeVec(o, 0, o.a * Math.sqrt(1 - o.e * o.e)); u.uP.value.set(P[0], P[2], -P[1]); u.uQ.value.set(Q[0], Q[2], -Q[1]); u.uE.value = o.e; u.uE0.value = solveKepler(o.M * RAD, o.e);
    const main = PLANETS.includes(id), sel = S.focus === id || (S.focus && sys === id); let a = main ? .32 : id === 'pluto' ? .10 : id === 'ceres' ? .06 : id === 'encke' ? .07 : 0; if (S.focus && S.focus !== 'sun') a = sel ? .5 : main ? .2 : S.focus === 'kuiper' && DWARFS.includes(id) ? .3 : .05; a = lerp(a, main || sel ? .8 : id === 'pluto' ? .3 : 0, k * .8);
    b.oa = damp(b.oa ?? a, a * S.orbits * (1 - me), 3, dt); u.uA.value = b.oa; u.uHi.value = b.ping * 3; b.orbit.visible = b.oa > .004;
  }
  // ฝุ่น แถบหิน
  const close = S.focus && S.focus !== 'sun' ? .62 : 1; S.dk = damp(S.dk ?? 1, S.dust * close * (1 - k) ** 2 * (1 - me), 2.4, dt); dustU.uHole.value = damp(dustU.uHole.value, S.focus === 'sun' ? 3.2 : 1.6, 2, dt); dustU.uOp.value = S.dk; dust.visible = S.dk > .004; { const f = S.focus && S.focus !== 'sun' && info(S.focus), q = dustU.uFoc.value; if (f && f.pos) { q.x = f.pos.x; q.y = f.pos.y; q.z = f.pos.z; q.w = damp(q.w, Math.max(f.R * (S.focus === 'saturn' ? 1.5 : 1), .3), 2.5, dt); } else { q.w = damp(q.w, 0, 3, dt); if (q.w < .02) q.w = 0; } } dustU.uSunR.value = sb.R; dustU.uClear.value = damp(dustU.uClear.value, S.focus && S.focus !== 'sun' ? cam.d * .5 : Math.min(2, cam.d * .1), 4, dt);
  PLANETS.forEach((id, i) => { const b = BODY[id]; dustU.uPl.value[i].set(b.pos.x, b.pos.z, b.R, b.lit > .002 ? 1 : 0); }); { const c = BODY.ceres; dustU.uPl.value[8].set(c.pos.x, c.pos.z, c.R, Math.abs(c.pos.y) < 1 ? 1 : 0); }
  if (belts.motes) { belts.motes.visible = S.dk > .01; moteU.uO.value = S.dk * 1.1; moteU.uDays.value += clamp(dps, -2.5, 2.5) * dt; }
  const fd = 1 - me; for (const n of ['rocks', 'fine', 'ice', 'iceFine']) if (belts[n]) belts[n].visible = fd > .01 && S.front > 20 && (n !== 'rocks' || k < .9); beltU.uA.value = fd * (n => n)(1); S.rs = damp(S.rs ?? 1, S.focus === 'belt' ? 2.1 : 1, 2, dt); beltU.uScale.value = lerp(S.rs, .02, k); if (belts.big) { const on = S.focus === 'kuiper' && k < .5; KB.big.value = damp(KB.big.value, on ? 1 : 0, 2.4, dt); belts.big.visible = KB.big.value > .01 && fd > .01; KB.dim.value = lerp(.34, .95, KB.big.value); KB.px.value = lerp(.5, .95, KB.big.value); }
  for (const id of ['belt', 'kuiper']) { const P = PLACE[id]; P.pos ??= new V3(); const a = (id === 'belt' ? 70 : KB.lon + KB.n * (days - BELT_EPOCH)) * RAD; P.pos.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(mapDist(P.au, S.p)); P.R = id === 'belt' ? 1.5 : 5; P.rAU = P.au; }
}

/* ── กล้อง ── */
const cam = { T: new V3(), d: 260, az: 0, el: .5, V: { az: 0, el: .5, z: 1 }, vaz: 0, vel: 0, F: null, sx: 0, sy: 0, idle: 9, grab: false };
const VIEW = { sun: [150, 8], mercury: [128, 10], venus: [124, 14], earth: [128, 16], moon: [122, 8], mars: [126, 12], jupiter: [128, 7], saturn: [132, 17], uranus: [128, 12], neptune: [126, 10], pluto: [122, 12], belt: [150, 9], kuiper: [33, 13], halley: [100, 14], encke: [100, 16], titan: [118, 10], haumea: [120, 16] };
const freeBox = () => { const u = S.ui; return { w: Math.max(200, S.W - u.l - u.r), h: Math.max(200, S.H - u.t - u.b) }; };
function fitDist(R, f) { const b = freeBox(), t = Math.tan(camera.fov * RAD / 2); return R / (f * t * Math.min(b.w, b.h) / S.H); }
function goal() {
  const f = S.focus, g = { T: tmpA, d: 0, az: 0, el: cam.V.el };
  if (S.mTo > .5 && !f) { const b = freeBox(), t = Math.tan(camera.fov * RAD / 2), ax = lineAxis(); g.T.set(ax ? 0 : LINE_C, ax ? -LINE_C : 0, 0); g.d = LINE_W / 2 / (t * (ax ? b.h : b.w) / S.H) * 1.02 * cam.V.z; g.az = Math.PI * 1.5 + cam.V.az; return g; }
  if (!f) { const b = freeBox(), t = Math.tan(camera.fov * RAD / 2), asp = b.w / S.H; g.T.set(0, 0, 0); const k = mapDist(30, S.p) / mapDist(30, P_ART); g.d = clamp(62 / (t * Math.min(asp * 1.25, b.h / S.H)), 118, 330) * k * cam.V.z; g.az = cam.V.az; return g; }
  const b = info(f); g.T.copy(b.pos); const base = f === 'sun' || S.mTo > .5 ? 0 : Math.atan2(-b.pos.z, b.pos.x);
  const ext = f === 'saturn' ? 1.62 : f === 'haumea' ? 1.5 : f === 'sun' ? 1.16 : CRAFTS.includes(f) ? 1.9 : COMETS.includes(f) ? 14 * smooth(6, 1, b.rAU) + 5 : 1;
  g.d = fitDist(b.R * ext, f === 'belt' || f === 'kuiper' ? .5 : S.mTo > .5 ? .5 : .7) * cam.V.z; g.az = base + cam.V.az + (S.mTo > .5 ? Math.PI * 1.5 : 0); return g;
}
const minZ = () => { const f = S.focus; if (!f) return S.mTo > .5 ? .12 : .16; const b = info(f), full = goal().d / cam.V.z; return (b.R * (f === 'saturn' ? 1.35 : 1.16)) / full; };
function flyTo(id, view, dur) {                              // เปลี่ยนจุดสนใจ พร้อมเส้นทางซูมออกแล้วซูมเข้าที่ลื่นตา
  const from = S.focus, T0 = cam.T.clone(), rel = from && info(from)?.pos && !cam.F ? { id: from, off: T0.clone().sub(info(from).pos) } : null;
  S.focus = id; const v = view || (CRAFTS.includes(id) ? [7, Math.asin(BODY[id].au[2] / (BODY[id].rAU || 1)) * DEG + 13] : VIEW[id]) || [126, 12]; const ln = S.mTo > .5; cam.V = { az: (ln ? (id ? -8 : 0) : id ? v[0] : view ? view[0] : bestAz()) * RAD, el: (ln ? 6 : id ? v[1] : view ? view[1] : 27) * RAD, z: v[2] ?? 1 }; if (!id && !view) cam.V.z = 1;
  cam.vaz = cam.vel = 0; cam.F = { k: 0, dur: dur || 0, T0, rel, d0: cam.d, az0: cam.az, el0: cam.el, auto: !dur }; cam.idle = 0;
}
function bestAz() {                                           // หามุมภาพรวมที่เห็นดาวเคราะห์พร้อมกันมากที่สุดในเวลานั้น
  let best = 38, top = -1; const b = freeBox(), t = Math.tan(camera.fov * RAD / 2), hx = t * b.w / S.H, d = clamp(62 / (t * Math.min(b.w / S.H * 1.25, b.h / S.H)), 118, 330), el = 27 * RAD;
  for (let a = 0; a < 360; a += 6) { let s = 0; const c = Math.cos(a * RAD), q = Math.sin(a * RAD); for (const id of PLANETS) { const p = BODY[id].pos, f = p.x * c - p.z * q, x = p.x * q + p.z * c, z = d - f * Math.cos(el); const e = Math.abs(x) / (z * hx); if (e < .9 && z > 30) s += (id === 'jupiter' || id === 'saturn' ? 1.5 : 1) * (1 - e * .25) * (f > 0 ? 1.05 : 1); } if (s > top) { top = s; best = a; } }
  return best;
}
function zoomPath(D, w0, w1, t) {                            // van Wijk & Nuij: ทางเดินกล้องที่ตารู้สึกเร็วสม่ำเสมอ
  const r = 1.25, r2 = r * r, r4 = r2 * r2; if (D < Math.max(w0, w1) * 1e-4) { const Sg = Math.log(w1 / w0) / r; return { u: t, w: w0 * Math.exp(r * t * Sg), S: Math.abs(Sg) }; }
  const D2 = D * D, b0 = (w1 * w1 - w0 * w0 + r4 * D2) / (2 * w0 * r2 * D), b1 = (w1 * w1 - w0 * w0 - r4 * D2) / (2 * w1 * r2 * D), q0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), q1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), Sg = (q1 - q0) / r, s = t * Sg, c0 = Math.cosh(q0);
  return { u: w0 / (r2 * D) * (c0 * Math.tanh(r * s + q0) - Math.sinh(q0)), w: w0 * c0 / Math.cosh(r * s + q0), S: Math.abs(Sg) };
}
const T1 = new V3(), dirV = new V3();
function moveCam(dt) {
  cam.idle += dt; const V = cam.V;
  if (!cam.grab) { V.az += cam.vaz * dt; V.el += cam.vel * dt; cam.vaz *= Math.exp(-dt * 3.2); cam.vel *= Math.exp(-dt * 4); if (!REDUCED && cam.idle > 2.5 && S.live && S.m < .5) V.az += dt * .010 * smooth(2.5, 6, cam.idle) * (S.drift ?? 1); }
  V.el = clamp(V.el, S.focus || S.m > .5 ? -1.45 : -1.2, 1.5); V.z = clamp(V.z, minZ(), S.focus ? 26 : S.m > .5 ? 1.6 : 3.6);
  const g = goal(); T1.copy(g.T); let d = g.d, az = g.az, el = g.el;
  if (cam.F) {
    const F = cam.F, A = F.rel ? tmpB.copy(info(F.rel.id).pos).add(F.rel.off) : tmpB.copy(F.T0), D = A.distanceTo(T1);
    if (F.auto) { F.auto = false; F.dur = REDUCED ? .01 : clamp(zoomPath(D, F.d0, d, 1).S * .95 + .7, 1.5, 4.6); S.onFly?.(F.dur); }
    F.k += dt / F.dur; const e = easeIO(Math.min(F.k, 1)), q = zoomPath(D, F.d0, d, e), e2 = smooth(0, 1, e);
    T1.lerpVectors(A, T1, clamp(q.u, 0, 1)); d = q.w; az = F.az0 + wrap180((az - F.az0) * DEG) * RAD * e2; el = lerp(F.el0, el, e2); if (F.k >= 1) cam.F = null;
  }
  cam.T.copy(T1); cam.d = d; cam.az = az; cam.el = el;
  root.position.copy(T1).negate(); dirV.set(Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az));
  camera.position.copy(dirV).multiplyScalar(d); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0);
  // เลื่อนภาพให้ดาวอยู่กลางพื้นที่ว่างที่แผงข้อมูลไม่บัง
  const u = S.ui, tx = (u.l - u.r) / 2, ty = (u.t - u.b) / 2; cam.sx = damp(cam.sx, tx, 5, dt); cam.sy = damp(cam.sy, ty, 5, dt); camera.setViewOffset(S.W, S.H, -cam.sx, -cam.sy, S.W, S.H);
  const R = S.focus ? info(S.focus).R : 0, near = clamp((d - R) * .12, 2e-6, 1.2); camera.near = near; camera.far = Math.max(4200 * (1 + sK() * 2.5), d * 4); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  skyCam.quaternion.copy(camera.quaternion); skyCam.fov = camera.fov; skyCam.aspect = camera.aspect; skyCam.setViewOffset(S.W, S.H, -cam.sx, -cam.sy, S.W, S.H); skyCam.updateProjectionMatrix(); skyCam.updateMatrixWorld();
}
function afterCam(dt) {                                       // ค่าที่ต้องรู้ตำแหน่งกล้องก่อน
  root.updateMatrixWorld();
  const cs = sun.grp.getWorldPosition(tmpA), sd = camera.position.distanceTo(cs), sb = BODY.sun; sun.ball.scale.setScalar(sb.R); const grow = Math.max(1, sd * .0052 / sb.R); sun.corona.scale.setScalar(sb.R * grow); coronaMat.uniforms.uFill.value = smooth(1, 1.6, grow);
  const near = S.focus === 'sun' ? smooth(16, 11, sd / sb.R) : 0; S.sg = damp(S.sg ?? 3, S.m > .5 ? 1.15 : lerp(2.7, 1.0, near), 2.4, dt); sunMat.uniforms.uGain.value = S.sg; sunMat.uniforms.uLit.value = sb.lit; coronaMat.uniforms.uDim.value = (1 - S.m * .82) * lerp(1, .72, near);
  const mI = tmpM.identity();
  for (const id in BODY) {
    const b = BODY[id]; if (!b.shell || !b.shell.visible) continue; mI.copy(b.spin.matrixWorld).invert(); const u = b.shell.material.uniforms; u.uCamL.value.copy(camera.position).applyMatrix4(mI); u.uSunL.value.copy(b.L).transformDirection(mI); u.uK.value = b.airK * b.u.uI.value * b.lit * (1 - b.cut) * (1 - b.surf * .55);
  }
  // แฟลร์: ดวงอาทิตย์อยู่ในจอและไม่มีดาวดวงไหนบัง
  let vis = sb.lit; tmpB.copy(cs).project(camera); if (tmpB.z > 1 || Math.abs(tmpB.x) > 1.25 || Math.abs(tmpB.y) > 1.25) vis = 0;
  if (vis) { const dir = tmpC.copy(cs).sub(camera.position).normalize(); for (const id in BODY) { const b = BODY[id]; if (id === 'sun' || !b.grp.visible || b.R < 1e-5) continue; const p = Xb.copy(b.pos).add(root.position).sub(camera.position), al = p.dot(dir); if (al <= 0 || al > sd) continue; const dd = p.addScaledVector(dir, -al).length(); vis *= smooth(b.R * .96, b.R * 1.12, dd); } }
  S.fl = damp(S.fl ?? 0, vis * (S.focus === 'sun' ? .25 : 1) * (1 - S.m), 9, dt); mFinal.uniforms.uSun.value.set(tmpB.x * .5 + .5, tmpB.y * .5 + .5, S.fl, 0);
  mFinal.uniforms.uBloom.value = lerp(.44, .24, near);
  updateCut(dt);
}
const tmpM = new THREE.Matrix4();
/* ── ผ่าดาว ── */
function setCut(id) { if (cutter.on && cutter.on !== id) { const o = info(cutter.on); o.cutTo = 0; } cutter.on = id; S.onCut?.(id); if (!id) return; const b = BODY[id], L = TEXT[id].layers; b.cutTo = 1; cutter.id = id; cutter.u.uN.value = L.length; L.forEach((l, i) => { const c = col(l[2]); cutter.u.uLay.value[i].set(c.x, c.y, c.z, l[1]); }); cutter.core.material.uniforms.uC.value.copy(col(L[0][2])); cutter.coreR = L[0][1] * .985; cutter.u.uHot.value = id === 'sun' ? 1.6 : 1; cutter.dir = null; }
function clearCut() { if (cutter.id) BODY[cutter.id].cutTo = 0; cutter.on = null; S.onCut?.(null); }
const cA = new V3(), cB = new V3(), cD = new V3(), cS = new V3();
function updateCut(dt) {
  for (const id in BODY) { const b = BODY[id]; if (b.cutTo === undefined) continue; b.cut = damp(b.cut || 0, b.cutTo, 3.4, dt); if (b.cut < .003 && !b.cutTo) b.cut = 0; const u = id === 'sun' ? sunMat.uniforms : b.u; u.uCut.value = b.cut; }
  const id = cutter.id, b = id && BODY[id]; cutter.grp.visible = !!b && b.cut > .003; if (id === 'sun') coronaMat.uniforms.uCutK.value = 1 - (b?.cut || 0); if (!cutter.grp.visible) return;
  const P = id === 'sun' ? poleW.sun.P : b.poleV; cutter.grp.position.copy(b.pos);
  if (!cutter.dir) { const g = goal(); cutter.dir = new V3(Math.cos(g.el) * Math.cos(g.az), Math.sin(g.el), -Math.cos(g.el) * Math.sin(g.az));   // หันรอยผ่าเข้าหามุมที่กล้องจะไปหยุด
    const side = new V3().crossVectors(P, cutter.dir).normalize(); cutter.dir.addScaledVector(side, .42); cutter.dir.addScaledVector(P, -cutter.dir.dot(P)).normalize(); }
  cS.crossVectors(P, cutter.dir).normalize(); const h = (b.cut * 56) * RAD, R = b.R, py = b.sq ? b.sq[1] : 1;
  // ขอบลิ่มสองด้าน
  cA.copy(cutter.dir).multiplyScalar(Math.cos(h)).addScaledVector(cS, Math.sin(h)); cB.copy(cutter.dir).multiplyScalar(Math.cos(h)).addScaledVector(cS, -Math.sin(h));
  const u = id === 'sun' ? sunMat.uniforms : b.u; u.uCutA.value.crossVectors(P, cB).normalize(); if (u.uCutA.value.dot(cutter.dir) < 0) u.uCutA.value.negate(); u.uCutB.value.crossVectors(P, cA).normalize(); if (u.uCutB.value.dot(cutter.dir) < 0) u.uCutB.value.negate();
  [cA, cB].forEach((d, i) => { const e = cutter.caps[i].matrix.elements, z = cD.crossVectors(d, P); e[0] = d.x * R; e[1] = d.y * R; e[2] = d.z * R; e[4] = P.x * R * py; e[5] = P.y * R * py; e[6] = P.z * R * py; e[8] = z.x * R; e[9] = z.y * R; e[10] = z.z * R; cutter.caps[i].matrixWorldNeedsUpdate = true; });
  cutter.core.scale.set(R * cutter.coreR, R * cutter.coreR * py, R * cutter.coreR); cutter.grp.updateMatrixWorld(true);
}
