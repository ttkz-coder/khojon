/* ───────────── การแสดง แสง สี เสียง ─────────────
   f = จุดสนใจ  v = [มุมราบ, มุมเงย, ซูม]  mv = ความเร็วกล้องระหว่างฉาก [องศา/วิ, องศา/วิ, ซูม/วิ]  fly = เวลาบิน  */
const SHOW = [
  { f: null, v: [0, 9, .36], best: 1, mv: [1.2, .12, .004], fly: 2.6, say: 'สี่พันหกร้อยล้านปีก่อน ตรงนี้มีแค่ก๊าซกับฝุ่นก้อนมหึมา ลอยเงียบ ๆ อยู่ในความมืด', pre() { S.frontV = 0; S.front = 0; } },
  { f: null, v: [16, 17, .50], best: 1, mv: [1.6, .25, .012], fly: 9, say: 'แรงโน้มถ่วงบีบมันเข้าหากัน ร้อนขึ้น แน่นขึ้น จนวันหนึ่งใจกลางก็จุดติด และดาวฤกษ์ดวงหนึ่งก็ลืมตาขึ้นมา', at: [[4.6, () => { ignite(); S.front = 1; S.frontV = 15; dustU.uPulse.value.set(6, 1.7); PU.r = 6; PU.v = 17; PU.k = 1.7; PU.bells = true; }]], out() { S.front = 4000; } },
  { f: 'sun', v: [150, 7, 1.0], mv: [1.6, .1, -.012], say: 'ดวงอาทิตย์เก็บมวลไว้ 99.8 เปอร์เซ็นต์ของทั้งระบบ ทุกอย่างที่เหลือ รวมถึงตัวเราด้วย คือเศษที่ตกอยู่รอบ ๆ' },
  { f: 'mercury', v: [112, 6, 1.0], mv: [2.2, .3, -.012], say: 'ดาวพุธ โลกหินใบเล็กที่วิ่งเร็วที่สุด กลางวันร้อน 430 องศา กลางคืนเย็นลงไปถึงลบ 180' },
  { f: 'venus', v: [140, 14, 1.0], mv: [-1.8, 0, -.010], say: 'ดาวศุกร์ ขนาดเกือบเท่าโลก แต่ใต้เมฆหนานั้นร้อนพอจะละลายตะกั่ว และดวงอาทิตย์ขึ้นทางทิศตะวันตก', at: [[7.5, () => BODY.venus.surfTo = 1]], out() { BODY.venus.surfTo = 0; } },
  { f: 'earth', v: [98, 14, 1.0], mv: [2.4, .1, -.008], say: 'แล้วก็บ้านของเรา ไม่ร้อนไป ไม่หนาวไป น้ำยังเป็นน้ำ เท่าที่รู้ตอนนี้ ที่นี่คือที่เดียวที่มีใครเงยหน้าขึ้นมองดาวดวงอื่น' },
  { f: 'moon', v: [150, 4, 1.15], mv: [-1.6, .2, -.010], say: 'ดวงจันทร์เกิดจากการชนครั้งใหญ่ เมื่อเมษายน 2569 มนุษย์สี่คนเพิ่งบินอ้อมมันอีกครั้ง เป็นครั้งแรกในรอบกว่าห้าสิบปี' },
  { f: 'mars', v: [108, 8, 1.0], mv: [2, .2, -.012], say: 'ดาวอังคาร ทะเลทรายสีสนิมที่ยังมีร่องแม่น้ำแห้ง ครั้งหนึ่งน้ำเคยไหลที่นี่ และเรายังตามหาคำตอบว่าเคยมีชีวิตด้วยหรือเปล่า' },
  { f: 'belt', v: [158, 5, .8], mv: [1.6, .3, .004], say: 'ถัดออกไปคือแถบดาวเคราะห์น้อย เศษที่ไม่เคยได้รวมกันเป็นดาว เพราะมียักษ์ใหญ่คอยกวนอยู่ข้าง ๆ' },
  { f: 'jupiter', v: [138, 5, 1.0], mv: [-1.7, .1, -.014], say: 'ดาวพฤหัสบดี หนักกว่าดาวเคราะห์อื่นทั้งหมดรวมกันกว่าสองเท่า จุดแดงนั่นคือพายุที่หมุนมาเป็นร้อยปี และกว้างพอจะกลืนโลกได้ทั้งใบ' },
  { f: 'saturn', v: [96, 24, 1.15], mv: [2.6, -.75, -.020], say: 'ดาวเสาร์ วงแหวนกว้างสองแสนเจ็ดหมื่นกิโลเมตร แต่หนาแค่ราวสิบเมตร มันคือเศษน้ำแข็งที่วันหนึ่งจะร่วงหายไป เราโชคดีที่เกิดมาทันเห็น' },
  { f: 'uranus', v: [118, 10, 1.05], mv: [1.8, .2, -.008], say: 'ดาวยูเรนัสนอนตะแคงโคจร ขั้วหนึ่งได้แดดนาน 42 ปี แล้วก็มืดต่ออีก 42 ปี' },
  { f: 'neptune', v: [142, 9, 1.0], mv: [-1.7, .1, -.010], say: 'ดาวเนปจูน ถูกค้นพบด้วยการคำนวณก่อนจะมีใครเห็น ลมที่นี่แรงเกินสองพันกิโลเมตรต่อชั่วโมง ทั้งที่แสงอาทิตย์อ่อนกว่าบนโลก 900 เท่า' },
  { f: 'pluto', v: [116, 10, 1.05], mv: [1.8, .2, -.010], say: 'พลูโต โลกใบเล็กที่มีหัวใจเป็นธารน้ำแข็ง กับเพื่อนอีกหลายพันดวงในความมืดของแถบไคเปอร์' },
  { f: 'voyager1', mv: [.9, -.1, .012], say: 'และนี่คือสิ่งที่มนุษย์ส่งไปไกลที่สุด วอยเอเจอร์ 1 แสงต้องใช้เวลาราวหนึ่งวันเต็มกว่าจะตามไปทัน' },
  { f: 'voyager1', v: [4, 41, 5.2], mv: [.7, .05, .10], fly: 8, say: 'จากตรงนี้ โลกทั้งใบเล็กกว่าหนึ่งพิกเซล แต่ทุกเรื่องที่เพิ่งเล่ามา ถูกค้นพบโดยคนที่อยู่บนจุดนั้นเอง' },
];
const sh = { i: -1, t: 0, need: 0, spoke: false, held: false, fired: 0, at0: 0 };
const spoken = s => s.replace(/99\.8/, 'เก้าสิบเก้าจุดแปด').replace(/ ๆ/g, 'ๆ').replace(/2569/, 'สองห้าหกเก้า');
$('#c-bar').innerHTML = SHOW.map((c, i) => `<button type="button" data-i="${i}" aria-label="ฉากที่ ${i + 1} ${c.f ? info(c.f).th : 'กำเนิดระบบสุริยะ'}"></button>`).join('');
function startShow(i = 0) {
  if (!snd.on) { audioStart(); paintSnd(); } if (S.mTo) setLine(false); if (S.pTo > P_ART) { S.pTo = P_ART; $('#k-true').setAttribute('aria-checked', 'false'); } if (L.on) stopLight(); hideSheet(); closePanel(); clearCut(); $('#toast').classList.remove('on');
  sh.keep = { t: S.t, auto: S.auto, rate: S.rate, dust: S.dust }; S.dust = 1; S.auto = true; S.playing = true; U.mode = 'show'; document.body.classList.remove('intro', 'held'); document.body.classList.add('show'); $('#show').hidden = false; sh.held = false; sh.i = -1; scene_(i);
}
function scene_(i) {
  if (sh.i >= 0) SHOW[sh.i].out?.(); if (i >= SHOW.length) return endShow(); if (i < 0) i = 0; if (i > 1 && S.front < 3000) { S.front = 4000; }
  const c = SHOW[i]; sh.i = i; sh.t = 0; sh.fired = 0; sh.spoke = false; sh.talk = false; c.pre?.(); layoutUI();
  const v = c.v && [(c.best ? bestAz() : 0) + c.v[0], c.v[1], c.v[2]]; go(c.f, { show: true, view: v || undefined, dur: REDUCED ? .01 : c.fly || undefined }); if (!v && c.f === S.focus) flyTo(c.f);
  const wait = c.fly ? 1.2 : 2.3; sh.say = wait; sh.need = wait + c.say.length / 13.2 + 2.2; const el = $('#c-text'); el.classList.add('off'); setTimeout(() => { if (sh.i === i && U.mode === 'show') { el.textContent = c.say; el.classList.remove('off'); layoutUI(); } }, 420);
  if (SHOW[i + 1]?.f) sharpen(SHOW[i + 1].f);
}
const stepShow = d => { tap(d > 0 ? 1 : 2); hush(); scene_(sh.i + d); };
function holdShow() { sh.held = !sh.held; document.body.classList.toggle('held', sh.held); S.playing = !sh.held; try { sh.held ? speechSynthesis.pause() : speechSynthesis.resume(); } catch { /* ไม่มีเสียงพูด */ } }
function endShow(quiet) {
  if (U.mode !== 'show') return; if (sh.i >= 0) SHOW[sh.i].out?.(); hush(); sh.i = -1; U.mode = 'free'; document.body.classList.remove('show', 'held'); $('#show').hidden = true; S.front = 4000; S.frontV = 0; Object.assign(S, { dust: sh.keep.dust, auto: true, playing: true }); BODY.venus.surfTo = 0; layoutUI(); autoRate();
  if (!quiet) { go(null); toast(`จบการแสดงแล้ว ${TAP}ดาวดวงไหนก็ได้เพื่อสำรวจต่อ`, 4800); }
}
$('#c-prev').addEventListener('click', () => stepShow(-1)); $('#c-next').addEventListener('click', () => stepShow(1)); $('#c-play').addEventListener('click', () => { tap(); holdShow(); }); $('#c-exit').addEventListener('click', () => { tap(2); endShow(); });
$('#c-bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { hush(); scene_(+b.dataset.i); } });

/* ── คลื่นแสงบนแผ่นฝุ่น ── ผ่านดาวดวงไหนดวงนั้นดัง */
const PU = { r: 0, v: 0, k: 0, bells: false };
function quickPulse() { PU.r = 6; PU.v = 26; PU.k = 1.25; PU.bells = true; ignite(); }
/* ── ปล่อยแสงจับเวลา ── */
const L = { on: false, t: 0, hit: [], next: '' };
function fireLight() {
  if (S.mTo) setLine(false); go(null); flyTo(null, [bestAz(), 40, 1]); L.on = true; L.t = 0; L.a = 1; L.hit = []; wave.visible = true; $('#light').hidden = false; ignite(); layoutUI();
  L.seq = [...PLANETS, 'pluto'].map(id => [BODY[id].rAU * LIGHT_AU, id]).sort((a, b) => a[0] - b[0]); $('#l-n').textContent = `กำลังไปหา${BODY[L.seq[0][1]].th}`; S.wasRate = S.rate; S.rate = 3600; S.auto = false; paintRate();
}
function stopLight() { if (!L.on) return; L.on = false; $('#light').hidden = true; S.auto = true; autoRate(); layoutUI(); }
$('#l-x').addEventListener('click', () => { tap(2); stopLight(); });
function frameShow(dt) {
  if (PU.v) {
    const r0 = PU.r; PU.r += PU.v * dt; dustU.uPulse.value.set(PU.r, PU.k * smooth(175, 90, PU.r)); if (PU.bells) for (const id of [...PLANETS, 'pluto']) { const d = BODY[id].pos.length(); if (d > r0 && d <= PU.r) { BODY[id].ping = 1; chime(id, .20); } }
    if (PU.r > 180) { PU.v = 0; dustU.uPulse.value.set(0, 0); }
  }
  if (L.on) {
    const v = L.t < 800 ? 90 : Math.min(900, 90 * Math.exp((L.t - 800) / 1100)); L.t += v * dt; const au = L.t / LIGHT_AU, R = mapDist(au, S.p); wave.scale.setScalar(R); wave.material.uniforms.uA.value = damp(wave.material.uniforms.uA.value, 1, 3, dt); if (!PU.v) dustU.uPulse.value.set(R, .8 * smooth(178, 120, R));
    const s = thDur(L.t > 3600 ? Math.floor(L.t / 60) * 60 : L.t); if ($('#l-t').textContent !== s) $('#l-t').textContent = s;
    while (L.seq.length && L.t >= L.seq[0][0]) { const [, id] = L.seq.shift(); BODY[id].ping = 1; chime(id, .32); const n = L.seq[0]?.[1]; $('#l-n').textContent = `ถึง${BODY[id].th}แล้ว ${n ? `ถัดไป${BODY[n].th}` : 'ครบทุกดวง'}`; }
    if (!L.seq.length) { L.end = (L.end || 0) + dt; if (L.end > 5) { L.end = 0; stopLight(); toast('แสงที่เร็วที่สุดในจักรวาลยังใช้เวลาหลายชั่วโมงกว่าจะพ้นบ้านเรา', 5000); } }
  } else if (wave.visible) { const u = wave.material.uniforms.uA; u.value = damp(u.value, 0, 4, dt); if (!PU.v) dustU.uPulse.value.y *= Math.exp(-4 * dt); if (u.value < .01) wave.visible = false; }
  if (S.spin0 === undefined) S.spin0 = {}; // ดาวที่ครบรอบ (ผ่านทิศวสันตวิษุวัต) ส่งเสียงประจำตัว ยิ่งเร่งเวลายิ่งกลายเป็นเพลง
  if (S.playing && Math.abs(S.rate) > 5e5 && U.mode === 'free') for (const id of PLANETS) { const a = Math.atan2(BODY[id].au[1], BODY[id].au[0]), p = S.spin0[id]; if (p !== undefined && Math.abs(a) < 1.2 && Math.abs(p) < 1.2 && Math.sign(a) !== Math.sign(p)) { chime(id, .13); BODY[id].ping = .8; } S.spin0[id] = a; } else S.spin0 = {};
  if (U.mode === 'show' && !sh.held) {
    const c = SHOW[sh.i]; sh.t += dt; if (!cam.grab) { cam.V.az += c.mv[0] * RAD * dt; cam.V.el += c.mv[1] * RAD * dt; cam.V.z *= 1 + c.mv[2] * dt; } cam.idle = 0;
    if (!sh.spoke && sh.t > sh.say) { sh.spoke = true; sh.talk = speak(spoken(c.say), () => { sh.talk = false; }); }
    while (c.at && c.at[sh.fired] && sh.t > c.at[sh.fired][0]) c.at[sh.fired++][1]();
    $$('#c-bar button').forEach((b, i) => b.style.setProperty('--p', (i < sh.i ? 100 : i > sh.i ? 0 : Math.min(100, sh.t / sh.need * 100)) + '%'));
    if (sh.t > sh.need && !sh.talk) scene_(sh.i + 1); else if (sh.talk && sh.t > sh.need + 14) { sh.talk = false; }
  }
}
