/* ───────────── เริ่มเดินเครื่อง ───────────── */
const dprAt = i => Math.min(devicePixelRatio || 1, TIER[i].dpr, Math.sqrt(TIER[i].px / (S.W * S.H)));
const lower = () => { let i = Q.i + 1; while (i < TIER.length && dprAt(i) > dprAt(Q.i) * .97 && TIER[i].s === TIER[Q.i].s) i++; return i < TIER.length ? i : Q.i; };   // ขั้นถัดไปที่ต่างจากตอนนี้จริง
function resize() {
  const r = canvas.getBoundingClientRect(); S.W = Math.max(2, r.width || innerWidth); S.H = Math.max(2, r.height || innerHeight);
  S.dpr = dprAt(Q.i); const w = Math.round(S.W * S.dpr), h = Math.round(S.H * S.dpr);
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); sizeTargets(w, h, TIER[Q.i].s);
  uRes.value.set(w, h); uPx.value = S.dpr; const asp = S.W / S.H; camera.fov = asp < .75 ? 50 : asp < 1.1 ? 44 : 38; camera.aspect = asp; camera.updateProjectionMatrix();
}
function drawFrame(target = null) {
  renderer.setRenderTarget(post.main); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, false);
  renderer.render(sky, skyCam); renderer.clearDepth(); renderer.render(scene, camera); present(target);
}
function advance(dt) { step(dt); moveCam(dt); afterCam(dt); }
let last = 0, running = false;
function loop(now) {
  if (!running) return; requestAnimationFrame(loop);
  const raw = Math.min(1, (now - last) / 1000 || .016); last = now; const dt = Math.min(raw, .05);
  advance(dt); frameUI(dt); drawFrame();
  if (Q.mode === 'auto' && S.live && !document.hidden) tune(raw, now);
}
function tune(raw, now) {                                    // ภาพช้าลงเมื่อไร ลดความละเอียดลงเอง
  Q.buf.push(raw); Q.acc += raw; if (Q.acc < 2.2) return;
  const ms = Q.buf.sort((a, b) => a - b)[Q.buf.length >> 1] * 1000; Q.buf = []; Q.acc = 0;
  if (Q.hold > 0) { Q.hold--; return; }
  if (Q.tried) {                                             // ลดแล้วไม่ลื่นขึ้น แปลว่าเครื่องจำกัดเฟรมไว้เอง (เช่นโหมดประหยัดพลังงาน) คืนความคมชัดเดิม
    if (ms > Q.tried * .9) { Q.i = Q.from; Q.lock = now + 45000; resize(); }
    Q.tried = 0; Q.hold = 1;
  } else if (ms > 24 && now > Q.lock && lower() !== Q.i) { Q.tried = ms; Q.from = Q.i; Q.i = lower(); Q.hold = 1; resize(); }
}
async function boot() {
  uNoise.value = makeNoise(); await tick(); dustU.tDust.value = bake(DUST_BAKE, 2048, 1024); mwMesh.material.uniforms.t.value = bake(MW_BAKE, 2048, 1024); resize(); await tick();
  const E = BODY.earth.u, first = [
    ['earth_1k', t => E.tMap.value = t], ['earthclouds_1k', t => E.tCloud.value = t, { one: true, srgb: false }], ['earthnight_1k', t => { E.tNight.value = t; E.uHas.value = 1; }, { one: true, srgb: false }], ['earthtopo_2k', t => E.tTopo.value = t, { one: true, srgb: false }],
    ...['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'moon'].map(id => [id + '_1k', t => BODY[id].u.tMap.value = t]),
  ];
  let done = 0; const total = first.length + 5, bump = () => S.onLoad?.(++done / total);
  const soft = p => p.catch(e => { console.warn('โหลดไม่สำเร็จ', e); return null; }).then(v => { bump(); return v; });
  const txt = f => soft(grab('data/' + f).then(b => b.text()));
  const [, stars, figsJ, beltsC, craft] = await Promise.all([
    Promise.all([...first.map(([n, f, o]) => soft(loadTex(n, o).then(f))), soft(loadStrip('saturn_ring').then(t => BODY.saturn.u.tRing.value = t))]), txt('stars.csv'), txt('constellations.json'), txt('belts.csv'), txt('craft.json')]);
  buildStars(stars); if (figsJ) buildFigures(JSON.parse(figsJ)); if (beltsC) buildBelts(beltsC); if (craft) buildPaths(JSON.parse(craft));
}
const tick = () => new Promise(r => setTimeout(r, 0));
// แผนที่ละเอียดของดาวที่กำลังดูอยู่ ค่อยโหลดตอนเข้าใกล้
const HI = { mercury: 'mercury_2k', venus: 'venus_2k', mars: 'mars_2k', jupiter: 'jupiter_2k', saturn: 'saturn_2k', uranus: 'uranus_2k', neptune: 'neptune_2k', pluto: 'pluto_2k', moon: 'moon_2k' };
async function swap(slot, name, opt) { const t = await loadTex(name, opt), old = slot.value; slot.value = t; if (old !== t && old !== TEX_BLANK) old.dispose(); }   // คืนหน่วยความจำของแผนที่เก่าทันที
async function sharpen(id) {
  const sys = sysOf(id); if (!sys || !BODY[sys]) return; const want = [id, sys, ...BODY[sys].moons];
  for (const k of [...new Set(want)]) {
    const b = BODY[k]; if (!b.u || !b.tex || b.hi) continue; b.hi = true;
    try {
      if (k === 'earth') {
        await swap(b.u.tMap, 'earth_2k'); await swap(b.u.tCloud, 'earthclouds_2k', { one: true, srgb: false }); await swap(b.u.tNight, 'earthnight_2k', { one: true, srgb: false });
        if (renderer.capabilities.maxTextureSize >= 4096 && Q.i < 2) await swap(b.u.tMap, 'earth_4k');
      } else await swap(b.u.tMap, HI[k] || b.tex + '_1k');
    } catch { b.hi = false; }
  }
}

/* ── เปิดหน้า ── */
async function start(saved = {}) {
  resize(); new ResizeObserver(() => { resize(); if (U.sheet && U.mode === 'free') setFull(U.full); else layoutUI(); }).observe(canvas);
  $('#i-date').textContent = thDate(Date.now(), true); paintSnd(); layoutUI();
  const bar = $('#i-load'); S.onLoad = k => { bar.style.setProperty('--p', Math.round(k * 100) + '%'); bar.setAttribute('aria-valuenow', Math.round(k * 100)); };
  await boot(); S.t = Date.now(); S.rate = 1; step(0); railTimes(); paintRate(); paintDate(true);
  const h = location.hash.slice(1), want = saved.f ?? (info(h) ? h : null), resume = saved.m === 'free';
  if (resume) { if (saved.t) S.t = saved.t; S.front = 4000; }
  flyTo(null, [bestAz(), 13, .60], .01); running = true; requestAnimationFrame(t => { last = t; loop(t); });
  const f0 = performance.now(), fade = () => { const k = Math.min(1, (performance.now() - f0) / 1400); mFinal.uniforms.uFade.value = k; if (k < 1) requestAnimationFrame(fade); }; fade();
  if (!resume) { S.frontV = REDUCED ? 4000 : 20; }
  bar.hidden = true; $('#i-go').hidden = false; layoutUI();
  const enter = () => { if (U.mode !== 'intro') return; document.activeElement?.blur?.(); $('#intro').inert = true; U.mode = 'free'; document.body.classList.remove('intro'); S.live = true; S.front = Math.max(S.front, 200); S.frontV = 400; layoutUI(); idleLoad(); };
  $('#go').addEventListener('click', () => { audioStart(); paintSnd(); enter(); setWorld(null); if (want) go(want); else { quickPulse(); flyTo(null, null, 4.2); autoRate(); if (!store.get('seen', false)) { setTimeout(() => U.mode === 'free' && !S.focus && toast(HOWTO, 5200), 5200); store.set('seen', true); } } });
  $('#go-show').addEventListener('click', () => { audioStart(); paintSnd(); enter(); setWorld(null); startShow(); });
  if (resume) { enter(); if (want) go(want); else { flyTo(null); autoRate(); } }
}
async function idleLoad() {                                  // ระหว่างดูอยู่ ค่อย ๆ เตรียมแผนที่ของบริวารไว้
  await new Promise(r => setTimeout(r, 9000)); for (const id of ['earth', 'jupiter', 'saturn', 'mars', 'ceres', 'uranus', 'neptune', 'pluto', 'venus', 'mercury']) { if (Q.i > 1) return; await sharpen(id); await new Promise(r => setTimeout(r, 900)); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ m: U.mode === 'show' ? 'free' : U.mode, f: S.focus, t: S.t }));
const go_ = d => start(d || {}).catch(e => { console.error(e); fail('เปิดฉากไม่สำเร็จ', 'ลองโหลดใหม่อีกครั้ง ถ้ายังไม่ได้ให้ปิดแท็บอื่นที่ใช้กราฟิกหนัก ๆ ก่อน'); });
if (hot?.ready) hot.ready(go_); else go_(hot?.data);
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; fail('เครื่องคืนหน่วยความจำกราฟิกไปแล้ว', 'แตะลองใหม่เพื่อเปิดฉากอีกครั้ง'); });
globalThis.khojon = { S, U, cam, BODY, PLACE, SHOW, sh, L, snd, say, TONE, go, flyTo, advance, drawFrame, sharpen, setCut, clearCut, setTrue, setLine, fireLight, startShow, scene_, frameUI, post, renderer, belts, figs, Q, dustU, mFinal, tonight, stop() { running = false; } };   // ไว้ลองเล่นใน console
