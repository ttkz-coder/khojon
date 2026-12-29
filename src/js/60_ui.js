/* ───────────── หน้าจอใช้งาน ───────────── */
const SHORT = { sun: 'ดวงอาทิตย์', belt: 'แถบหิน', kuiper: 'ไคเปอร์', halley: 'ฮัลเลย์', encke: 'เองเคอ', newhorizons: 'นิวฮอไรซันส์', voyager1: 'วอยเอเจอร์ 1', voyager2: 'วอยเอเจอร์ 2' };
const short = id => SHORT[id] || info(id).th.replace(/^ดาว/, '');
const THUMB = [...STOPS, ...MOONS.filter(m => m !== 'moon')];
const thumb = id => `--im:url(tex/thumbs.webp);background-position:${THUMB.indexOf(id) / (THUMB.length - 1) * 100}% 0`;
const side = () => matchMedia('(min-width:860px),(max-height:520px) and (min-width:600px)').matches;
const lightShort = au => { const m = Math.round(au * LIGHT_AU / 60); return m < 60 ? `${m} นาที` : `${Math.floor(m / 60)}:${two(m % 60)} ชม.`; };
const RATES = [[-31557600, 'ถอยหลัง 1 ปี'], [-2592000, 'ถอยหลัง 1 เดือน'], [-86400, 'ถอยหลัง 1 วัน'], [-3600, 'ถอยหลัง 1 ชม.'], [1, 'เวลาจริง'], [600, '10 นาที'], [3600, '1 ชั่วโมง'], [21600, '6 ชั่วโมง'], [86400, '1 วัน'], [604800, '1 สัปดาห์'], [2592000, '1 เดือน'], [31557600, '1 ปี']];
const U = { open: null, full: false, sheet: null, mode: 'intro', nowT: 0, dateT: 0, me: store.get('me', { kg: 60, born: '' }) };
let toastT = 0;
function toast(msg, ms = 3600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* ── ไม้บรรทัดแสงด้านล่าง ── สีเส้นไล่จากทองข้างดวงอาทิตย์ไปน้ำเงินที่ขอบระบบ */
{
  const ramp = [[0, [255, 214, 138]], [.25, [214, 142, 88]], [.5, [160, 132, 128]], [.75, [118, 144, 200]], [1, [96, 124, 206]]], at = t => { let i = 0; while (i < ramp.length - 2 && t > ramp[i + 1][0]) i++; const [a, A] = ramp[i], [b, B] = ramp[i + 1], k = (t - a) / (b - a); return `rgb(${A.map((v, j) => Math.round(lerp(v, B[j], k)))})`; };
  $('#rail').innerHTML = STOPS.map((id, i) => `<button type="button" data-id="${id}" aria-label="${esc(info(id).th)}" style="--c:${info(id).col};--rail:linear-gradient(90deg,${at(Math.max(0, (i - .5) / STOPS.length))},${at((i + .5) / STOPS.length)})"><i style="${thumb(id)}"></i><b>${short(id)}</b><span></span></button>`).join('');
  $('#rail').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tap(); go(b.dataset.id); } });
}
const railBtn = {}; $$('#rail button').forEach(b => railBtn[b.dataset.id] = b);
function railTimes() { for (const id of STOPS) { const b = info(id), s = railBtn[id].lastElementChild, t = id === 'sun' ? 'ต้นทาง' : b.gone ? 'ยังไม่ปล่อย' : lightShort(b.rAU || b.au); if (s.textContent !== t) s.textContent = t; } }

/* ── ไปหาดาว ── */
function go(id, opt = {}) {
  if (id && !info(id)) return; if (id && info(id).gone) return toast(`${info(id).th} ยังไม่ออกเดินทางในวันที่เลือกไว้`);
  if (U.mode === 'show' && !opt.show) endShow(true); if (S.focus !== id) clearCut();
  closePanel(); $('#toast').classList.remove('on'); const same = S.focus === id && !opt.view; if (!same) flyTo(id, opt.view, opt.dur);
  document.body.classList.toggle('focus', !!id); document.documentElement.style.setProperty('--acc', id ? info(id).col : '#ffcf86');
  $$('#rail [aria-current]').forEach(b => b.removeAttribute('aria-current'));
  const r = id && (railBtn[id] || railBtn[sysOf(id)]); if (r) { r.setAttribute('aria-current', 'true'); const R = $('#rail'); R.scrollTo({ left: r.offsetLeft - R.clientWidth / 2 + r.offsetWidth / 2, behavior: REDUCED ? 'auto' : 'smooth' }); }
  if (!opt.show) { if (id) showSheet(id, same ? !U.full : false); else hideSheet(); }
  setWorld(id); if (id) { sharpen(id); if (!same) setTimeout(() => chime(id, .15), (opt.dur ? opt.dur : 1.6) * 700); }
  autoRate(); const h = id || ''; if (!opt.show && location.hash.slice(1) !== h) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch { /* กรอบที่ไม่อนุญาต */ } }
}
function autoRate() {                                // เวลาเดินช้าลงเองเมื่อเข้าใกล้ ให้เห็นดาวหมุนพอดีตา
  if (!S.auto) return; const id = S.focus; let r = 86400;
  if (id && id !== 'sun' && SPIN[id]) r = clamp(360 / Math.abs(SPIN[id][3]) * 86400 / 110, 300, 43200); else if (id && BODY[id]?.of) r = clamp(360 / Math.abs(moonRate(id)) * 86400 / 120, 300, 21600); else if (id === 'sun') r = 43200; else if (COMETS.includes(id)) r = 43200;
  if (id === 'moon') r = 14400; S.rate = r; paintRate();
}

/* ── แผงข้อมูล ── */
function sizeSVG(id) {
  const b = BODY[id]; if (!b || id === 'earth' || b.r < 60 || CRAFTS.includes(id)) return ''; const k = b.r / 6378.1; let Re, Rb;
  if (k > 40) { Rb = 330; Re = Rb / k; } else if (k > 1) { Rb = 62; Re = 62 / k; } else { Re = 62; Rb = Math.max(1.2, 62 * k); }
  const cx = k > 40 ? -210 : Rb + 4, ex = k > 40 ? 176 : cx + Rb + 34 + Re, cy = 70, w = 330, ball = (x, r, c, g) => `<circle cx="${x}" cy="${cy}" r="${r}" fill="url(#${g})"/>`;
  const gr = (g, c, x, r) => r > 200 ? `<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${cy}" r="${r}"><stop offset=".62" stop-color="#ffe9c0"/><stop offset=".9" stop-color="#ffc56c"/><stop offset="1" stop-color="#e9782a"/></radialGradient>` : `<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${x - r * .45}" cy="${cy - r * .35}" r="${r * 1.5}"><stop offset="0" stop-color="${c}"/><stop offset=".55" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity=".12"/></radialGradient>`;
  const ring = id === 'saturn' ? `<ellipse cx="${cx}" cy="${cy}" rx="${Rb * 1.9}" ry="${Rb * .42}" fill="none" stroke="#d8c49a" stroke-width="7" stroke-opacity=".55" transform="rotate(-14 ${cx} ${cy})"/>` : '', shift = id === 'saturn' ? 52 : 0;
  return `<div class="siz"><svg viewBox="${-shift} 0 ${w} 164" role="img" aria-label="เทียบขนาด${esc(b.th)}กับโลก"><defs>${gr('ga', b.col, cx, Rb)}${gr('gb', '#7db4ee', ex + (shift ? 34 : 0), Re)}</defs>${ball(cx, Rb, b.col, 'ga')}${ring}${ball(ex + (shift ? 34 : 0), Re, '#7db4ee', 'gb')}<g font-size="14" fill="#cbbba4" text-anchor="middle"><text x="${k > 40 ? 50 : Math.max(cx, 34)}" y="156"${k > 40 ? ' fill="#3a1c06"' : ''}>${esc(b.th)}</text><text x="${ex + (shift ? 34 : 0)}" y="156">โลก</text></g></svg></div>`;
}
const lis = (a, f) => a.map(f).join('');
function sheetHTML(id) {
  const b = info(id), x = TEXT[id], B = BODY[id], out = [];
  out.push(`<p class="lead">${x.line}</p><div class="now" id="now"></div>`);
  const acts = []; if (x.layers) acts.push(`<button type="button" data-a="cut" aria-pressed="false">ผ่าดูข้างใน</button>`); if (id === 'venus') acts.push('<button type="button" data-a="surf" aria-pressed="false">มองทะลุเมฆ</button>'); if (id === 'titan') acts.push('<button type="button" data-a="surf" aria-pressed="false">มองทะลุหมอก</button>');
  acts.push('<button type="button" data-a="say" aria-pressed="false">ฟังคำบรรยาย</button>'); if (B?.of) acts.push(`<button type="button" data-go="${B.of}">กลับไป${BODY[B.of].th}</button>`); if (id === 'belt') acts.push('<button type="button" data-go="ceres">ไปหาซีรีส</button>'); if (id === 'kuiper') acts.push('<button type="button" data-go="pluto">ไปหาพลูโต</button>'); if (COMETS.includes(id)) acts.push(`<button type="button" data-a="peri">ไปวันที่ใกล้ดวงอาทิตย์ที่สุด</button>`);
  out.push(`<div class="acts">${acts.join('')}</div>`);
  if (x.facts) out.push(`<dl class="facts">${lis(x.facts, ([k, v, n]) => `<div><dt>${k}</dt><dd>${v}</dd>${n ? `<dd>${n}</dd>` : ''}</div>`)}</dl>`);
  out.push(sizeSVG(id));
  if (B?.moons.length) out.push(`<div><p class="sec-t">ดวงจันทร์ที่แวะไปดูได้</p><div class="moons">${lis(B.moons, m => `<button type="button" data-go="${m}"><i style="${thumb(m)}"></i>${BODY[m].th}</button>`)}</div></div>`);
  out.push(`<div class="story">${lis(x.story, ([h, p]) => `<article><h3>${h}</h3><p>${p}</p></article>`)}</div>`);
  if (x.air) out.push(`<div><p class="sec-t">${x.air.t}</p><div class="mix">${lis(x.air.p, ([n, v, c]) => `<div><span>${n}</span><span>${v}%</span><i style="--k:${c};--p:${Math.max(v, .8)}%"></i></div>`)}</div><p class="note" style="margin-top:10px">${x.air.n}</p></div>`);
  if (x.layers) out.push(`<div><p class="sec-t">ข้างในมีอะไร</p><ol class="lay">${lis([...x.layers].reverse(), ([n, , c, t, d]) => `<li style="--k:${c}"><i></i><span><b>${n}</b>${t ? ` ${t}` : ''}${d ? `<small>${d}</small>` : ''}</span></li>`)}</ol><p class="note" style="margin-top:10px">สีในภาพผ่าใช้แยกชั้นให้ดูง่าย ไม่ใช่สีจริง</p></div>`);
  if (x.g) out.push(`<div class="you"><p class="sec-t">ถ้าคุณอยู่บน${b.th}</p><div class="in"><label>น้ำหนักบนโลก (กก.)<input id="u-kg" type="number" inputmode="decimal" min="1" max="400" step="0.5" value="${esc(U.me.kg)}"></label>${x.yr && id !== 'earth' ? `<label>วันเกิดของคุณ<input id="u-born" type="date" value="${esc(U.me.born)}"></label>` : ''}</div><output id="u-out"></output></div>`);
  if (x.trips) out.push(`<div><p class="sec-t">ใครเคยไปแล้วบ้าง</p><ul class="trip">${lis(x.trips, ([y, t]) => `<li><b>${y}</b>${t}</li>`)}</ul></div>`);
  if (x.snd) out.push(`<div><p class="sec-t">เสียงที่กำลังได้ยิน</p><p class="note">${x.snd}</p>${TONE[id] ? `<div class="acts" style="margin-top:12px"><button type="button" data-a="tone">ฟังโน้ตประจำดาว</button></div><p class="note" style="margin-top:8px">โน้ตนี้คือคาบโคจรจริงของ${b.th} เร่งให้เร็วขึ้น ${Math.round(Math.log2(TONE[id] * (id === 'moon' ? 29.530588 : x.yr) * 86400))} อ็อกเทฟจนหูได้ยิน (${num(TONE[id], 0)} เฮิรตซ์)</p>` : ''}</div>`);
  return out.join('');
}
function youOut() {
  const o = $('#u-out'), id = U.sheet; if (!o) return; const x = TEXT[id], b = BODY[id], kg = parseFloat($('#u-kg').value), born = $('#u-born')?.value; U.me.kg = $('#u-kg').value; if (born !== undefined) U.me.born = born; store.set('me', U.me); const L = [];
  if (kg > 0) L.push(id === 'sun' ? `ถ้ามีที่ให้ยืน ตาชั่งจะขึ้น <b>${num(kg * x.g)}</b> กก.` : `ตาชั่งจะขึ้น <b>${numAuto(kg * x.g)}</b> กก.`);
  if (born) { const t0 = new Date(born + 'T00:00').getTime(), d = (Date.now() - t0) / DAY; if (d > 0 && isFinite(d)) { const y = d / x.yr, nx = t0 + Math.ceil(y) * x.yr * DAY; L.push(`อายุ <b>${numAuto(y)}</b> ปี${short(id)} วันเกิดครั้งหน้า ${thDate(nx, true)}`); } }
  o.innerHTML = L.join('<br>');
}
function paintNow() {
  const el = $('#now'), id = U.sheet; if (!el || !id) return; const L = [], b = info(id), B = BODY[id];
  if (PLACE[id]) L.push(`แสงจากดวงอาทิตย์ใช้เวลาราว <b>${thDur(Math.round(b.au * LIGHT_AU / 60) * 60)}</b>`);
  else if (id === 'sun') { const r = vlen(helio('earth', S.t)); L.push(`ห่างจากโลก <b>${num(r * AU_KM / 1e6, 1)} ล้าน กม.</b> แสงใช้เวลา <b>${thDur(r * LIGHT_AU)}</b>`); }
  else if (id === 'earth') { const h = new Date(S.t + 252e5).getUTCHours(), m = new Date(S.t + 252e5).getUTCMinutes(), e = helio('earth', S.t), T = (S.t - J2000) / DAY / 36525, sl = Math.atan2(-e[1], -e[0]) + 1.39697 * T * RAD, q = ecl2eq(Math.cos(sl), Math.sin(sl), 0), al = altAz(Math.atan2(q[1], q[0]) * DEG, Math.asin(q[2]) * DEG, S.t).alt; L.push(`ในฉากนี้ประเทศไทยเป็นเวลา <b>${two(h)}:${two(m)} น.</b> ${al > 0 ? 'ดวงอาทิตย์ยังอยู่บนฟ้า' : al > -12 ? 'ฟ้ากำลังโพล้เพล้' : 'มืดแล้ว'}`); L.push(`ห่างจากดวงอาทิตย์ <b>${num(b.rAU * AU_KM / 1e6, 1)} ล้าน กม.</b>`); }
  else {
    const s = id === 'moon' ? skyOf('moon', S.t) : (() => { const e = helio('earth', S.t), p = B.au; return { dist: Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) }; })();
    if (id === 'moon') { const f = moonPhase(S.t); L.push(`ห่างจากโลก <b>${num(s.dist * AU_KM)} กม.</b>`); L.push(`<b>${f.name}</b> สว่าง ${num(f.lit * 100)}% ของดวง`); }
    else if (!B.of) L.push(`ห่างจากโลก <b>${num(s.dist, 2)} AU</b> (${num(s.dist * AU_KM / 1e6)} ล้าน กม.) สัญญาณใช้เวลา <b>${thDur(s.dist * LIGHT_AU > 3600 ? Math.round(s.dist * LIGHT_AU / 60) * 60 : s.dist * LIGHT_AU)}</b>`);
    if (PLANETS.includes(id) || id === 'moon') { const n = U.night?.id === id ? U.night.v : (U.night = { id, v: tonight(id, Date.now()) }).v; const w = id === 'moon' || n.mag < 1.6 ? 'สว่างเห็นชัด' : n.mag < 5 ? 'เห็นได้ด้วยตาเปล่า' : n.mag < 6.4 ? 'ต้องใช้กล้องสองตา' : 'ต้องใช้กล้องดูดาว'; L.push(n.ok ? `คืนนี้ที่กรุงเทพฯ <b>เห็นได้ ${n.from}–${n.to} น.</b> ${n.evening ? 'เริ่มจาก' : 'ก่อนสว่างอยู่'}ทิศ${n.dir} ใกล้กลุ่มดาว${n.zodiac} ${w}` : 'คืนนี้ที่กรุงเทพฯ <b>มองไม่เห็น</b> เพราะอยู่ใกล้ดวงอาทิตย์เกินไป'); }
  }
  const h = L.map(t => `<p>${t}</p>`).join(''); if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
function showSheet(id, full) {
  const s = $('#sheet'); if (U.sheet !== id) { U.sheet = id; U.saying = false; $('#s-name').textContent = info(id).th; $('#s-name').classList.toggle('long', info(id).th.length > 13); $('#s-kind').textContent = `${info(id).en}  ${info(id).kind}`; $('#s-body').innerHTML = sheetHTML(id); $('#s-body').scrollTop = 0; youOut(); paintNow(); }
  const first = s.hidden; s.hidden = false; if (first) { if (side()) { s.classList.add('out'); s.offsetWidth; s.classList.remove('out'); } else { s.style.setProperty('--vis', '0px'); s.offsetWidth; } }
  setFull(full);
}
const peekH = () => { const l = $('#s-body .lead'), a = $('#now'); return Math.min($('#s-head').offsetHeight + 8 + (l?.offsetHeight || 30) + 14 + Math.min(a?.offsetHeight || 0, 78) + 14, S.H * .36); };
function setFull(f) { U.full = f; const s = $('#sheet'); s.classList.toggle('full', f); const v = side() ? 0 : f ? s.offsetHeight : peekH(); s.style.setProperty('--vis', v + 'px'); if (!f && !side()) $('#s-body').scrollTop = 0; $('#s-body').style.overflowY = f || side() ? 'auto' : 'hidden'; layoutUI(); }
function hideSheet() { const s = $('#sheet'); U.sheet = null; U.full = false; hush(); if (s.hidden) return layoutUI(); if (side()) s.classList.add('out'); else s.style.setProperty('--vis', '0px'); setTimeout(() => { if (!U.sheet) { s.hidden = true; s.classList.remove('out'); } }, 460); layoutUI(); }
function layoutUI() {
  const rh = U.mode === 'show' ? 0 : $('#ruler').offsetHeight, s = $('#sheet'), u = S.ui, on = U.sheet && !s.hidden; u.l = 0; u.t = $('#home').getBoundingClientRect().bottom || 50;
  if (U.mode === 'intro') { u.t = S.H * .30; u.b = S.W > 860 ? 0 : S.H * .10; u.r = 0; if (S.W > 860) u.t = S.H * .12; return; }
  if (U.mode === 'show') { u.r = 0; u.b = $('#show').offsetHeight * .72; u.t = 20; return; }
  u.r = on && side() ? s.offsetWidth + 18 : 0; u.b = rh * .86 + (on && !side() ? (U.full ? s.offsetHeight : peekH()) : 0); if (!$('#light').hidden && !on) u.t = $('#light').getBoundingClientRect().bottom;
}
{ // ลากแผงขึ้นลงด้วยนิ้ว
  const h = $('#s-head'), s = $('#sheet'); let y0 = 0, v0 = 0, on = false, mv = 0, tt = 0;
  h.addEventListener('pointerdown', e => { if (side() || e.target.closest('#s-close')) return; on = true; mv = 0; y0 = e.clientY; v0 = U.full ? s.offsetHeight : peekH(); tt = performance.now(); h.setPointerCapture(e.pointerId); s.classList.add('drag'); });
  h.addEventListener('pointermove', e => { if (!on) return; mv = e.clientY - y0; s.style.setProperty('--vis', clamp(v0 - mv, 40, s.offsetHeight) + 'px'); });
  const up = () => { if (!on) return; on = false; s.classList.remove('drag'); const v = mv / Math.max(60, performance.now() - tt); if (Math.abs(mv) < 6) setFull(!U.full); else if (U.full) setFull(!(mv > 70 || v > .5)); else if (mv > 60 || v > .6) go(null); else setFull(mv < -36 || v < -.3); };
  h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); $('#s-grab').addEventListener('click', e => { if (e.detail === 0) setFull(!U.full); });   // คีย์บอร์ดและโปรแกรมอ่านจอ
  const b = $('#s-body'); let ty = 0, top = 0; b.addEventListener('touchstart', e => { ty = e.touches[0].clientY; top = b.scrollTop; }, { passive: true });
  b.addEventListener('touchend', e => { if (side()) return; const d = e.changedTouches[0].clientY - ty; if (!U.full && d < -24) setFull(true); else if (U.full && top <= 0 && b.scrollTop <= 0 && d > 60) setFull(false); }, { passive: true });
  b.addEventListener('wheel', e => { if (!side() && !U.full && e.deltaY > 0) setFull(true); }, { passive: true });
}
$('#s-body').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { tap(); return go(b.dataset.go); }
  const a = b.dataset.a, id = U.sheet, p = b.getAttribute('aria-pressed') !== 'true'; if (a !== 'tone') tap(p ? 1 : 2);
  if (a === 'cut') { b.setAttribute('aria-pressed', p); b.textContent = p ? 'ปิดรอยผ่า' : 'ผ่าดูข้างใน'; if (p) { setCut(id); if (!side()) setFull(false); } else clearCut(); }
  if (a === 'surf') { b.setAttribute('aria-pressed', p); BODY[id].surfTo = p ? 1 : 0; if (p) { sharpen(id); if (!side()) setFull(false); toast(id === 'venus' ? 'แผนที่เรดาร์จากยานแมกเจลแลน สีสว่างคือผิวขรุขระ' : 'แผนที่อินฟราเรดจากยานแคสซีนี บริเวณมืดคือทะเลเนินทราย'); } }
  if (a === 'say') readOut(id, b, p);
  if (a === 'tone') { if (!snd.on) audioStart(); setTimeout(() => chime(id, .4), snd.on ? 0 : 200); }
  if (a === 'peri') { const T = SMALL[id].tp, n = T.find(t => t > Date.now()) || T[T.length - 1]; jump(n); toast(`${thDate(n, true)} วันที่${BODY[id].th}ใกล้ดวงอาทิตย์ที่สุด`); }
});
$('#s-body').addEventListener('input', e => { if (e.target.id?.startsWith('u-')) youOut(); });
S.onCut = id => { const l = $('#lg'); if (id) l.innerHTML = [...TEXT[id].layers].reverse().map(q => `<li style="--k:${q[2]}"><i></i>${q[0]}</li>`).join(''); l.classList.toggle('on', !!id); const r = id && l.getBoundingClientRect(); U.lg = r ? [r.left, r.top - 4, r.right + 14, r.bottom + 4] : null; };
function readOut(id, btn, on) {
  const off = () => { btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'ฟังคำบรรยาย'; }; if (!on) { hush(); return off(); }
  if (!snd.on) audioStart(); const x = TEXT[id], txt = [info(id).th, x.line, ...x.story.map(s => s.join(' '))].join('. ').replace(/−/g, 'ลบ ').replace(/ ๆ/g, 'ๆ').replace(/°C/g, 'องศาเซลเซียส').replace(/กม\.\/ชม\./g, 'กิโลเมตรต่อชั่วโมง').replace(/กม\./g, 'กิโลเมตร');
  const parts = txt.match(/.{1,170}(?:\s|$)/g) || [txt]; let i = 0; const next = () => { if (U.sheet !== id || btn.getAttribute('aria-pressed') !== 'true') return; if (i < parts.length) { if (!speak(parts[i++], next)) { off(); toast('เครื่องนี้ไม่มีเสียงอ่านภาษาไทย ลองเพิ่มเสียงภาษาไทยในตั้งค่าของเครื่อง'); } } else off(); };
  btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'หยุดบรรยาย'; next();
}
$('#s-close').addEventListener('click', () => { tap(2); go(null); });
$('#home').addEventListener('click', () => { tap(2); if (S.mTo) setLine(false); if (S.focus) go(null); else flyTo(null); });

/* ── แผงเวลา ── */
function paintRate() { const n = S.playing ? RATES.reduce((a, r) => Math.abs(r[0] - S.rate) < Math.abs(a[0] - S.rate) ? r : a) : null, txt = !S.playing ? 'หยุดเวลาไว้' : S.rate === 1 ? 'เดินตามเวลาจริง' : S.auto && S.focus ? `เวลาเดินเร็ว ${num(S.rate)} เท่า` : `${n[1]} ต่อวินาที`; $('#w-rate').textContent = txt; const s = $('#t-spd'); if (s) { s.textContent = txt; $('#t-play').textContent = S.playing ? 'หยุดเวลา' : 'ให้เวลาเดิน'; if (n) $('#t-r').value = RATES.indexOf(n); } }
function setRate(i) { S.auto = false; S.playing = true; S.rate = RATES[i][0]; paintRate(); }
function jump(ms, id) { S.t = clamp(ms, T_MIN, T_MAX); S.auto = true; U.night = null; if (id !== undefined && id !== S.focus) go(id); else autoRate(); if (S.rate > 3600 && !COMETS.includes(S.focus)) S.rate = 3600; if (id === 'earth') S.rate = 600; paintRate(); paintDate(true); }
function paintDate(now) { const t = performance.now(); if (!now && t - U.dateT < 120) return; U.dateT = t; const s = `${thDate(S.t)}${S.rate && Math.abs(S.rate) < 40000 || !S.playing ? ' ' + thTime(S.t) : ''}`, w = $('#w-date'); if (w.textContent !== s) w.textContent = s; }
$('#p-time').innerHTML = `<h2>เวลา <button class="ic" type="button" data-x aria-label="ปิด"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></h2>
<div><p class="spd" id="t-spd"></p><input id="t-r" type="range" min="0" max="${RATES.length - 1}" step="1" value="8" aria-label="ความเร็วของเวลา"><div class="row note" style="justify-content:space-between"><span>ย้อนอดีต</span><span style="text-align:end">ไปอนาคต</span></div></div>
<div class="big3"><button type="button" id="t-play"></button><button type="button" id="t-now">ตอนนี้</button><button type="button" id="t-real">เร็วเท่าจริง</button></div>
<label class="note" style="display:block">ไปวันที่ (ค.ศ. 1900–2119)<input class="dt" id="t-d" type="date" min="1900-01-01" max="2119-12-31" style="margin-top:6px"></label>
<div><h3>วันที่น่ากลับไปดู</h3><ul class="evs">${EVENTS.map((e, i) => `<li><button type="button" data-e="${i}"><span>${thDate(e.t)}</span><b>${e.h}</b><small>${e.p}</small></button></li>`).join('')}</ul></div>`;
$('#t-r').addEventListener('input', e => { setRate(+e.target.value); tap(3); });
$('#t-play').addEventListener('click', () => { S.playing = !S.playing; paintRate(); tap(); });
$('#t-now').addEventListener('click', () => { S.playing = true; S.auto = true; jump(Date.now()); S.rate = 1; S.auto = false; paintRate(); tap(1); });
$('#t-real').addEventListener('click', () => { setRate(4); tap(1); });
$('#t-d').addEventListener('change', e => { const v = new Date(e.target.value + 'T12:00').getTime(); if (isFinite(v) && v > T_MIN && v < T_MAX) { S.playing = true; jump(v); } });
$('#p-time').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { const v = EVENTS[b.dataset.e]; tap(1); closePanel(); S.playing = true; jump(v.t, v.f); toast(`${thDate(v.t, true)} ${v.h}`, 4600); } });

/* ── แผงเครื่องมือ ── */
const SW = [['orbits', 'เส้นวงโคจร'], ['names', 'ชื่อดาว'], ['dust', 'แผ่นฝุ่น', 'ฝุ่นจริงในปัจจุบันบางกว่านี้มาก ภาพนี้ให้บรรยากาศช่วงที่ระบบเพิ่งก่อตัว'], ['figs', 'กลุ่มดาวฉากหลัง', 'สีทองคือกลุ่มดาวจักรราศีที่ดาวเคราะห์เดินผ่าน']];
$('#p-tools').innerHTML = `<h2>เครื่องมือ <button class="ic" type="button" data-x aria-label="ปิด"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></h2>
<button class="hero-act" type="button" id="k-show"><b>การแสดง แสง สี เสียง</b><span>นั่งดูเฉย ๆ ราว 3 นาทีครึ่ง ตั้งแต่จุดดวงอาทิตย์จนถึงขอบระบบสุริยะ</span></button>
<div><button class="row sw" type="button" id="k-light"><span>ปล่อยแสงจากดวงอาทิตย์<small>จับเวลาว่าแสงต้องเดินทางนานแค่ไหนกว่าจะถึงดาวแต่ละดวง</small></span><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button><button class="row sw" type="button" role="switch" id="k-line" aria-checked="false"><span>เทียบขนาด<small>จับดาวทุกดวงมาเรียงกันด้วยขนาดจริง</small></span><i></i></button><button class="row sw" type="button" role="switch" id="k-true" aria-checked="false"><span>สัดส่วนจริง<small>เลิกย่อระยะ แล้วดูว่าอวกาศโล่งแค่ไหน</small></span><i></i></button></div>
<div><h3>ภาพในฉาก</h3>${SW.map(([k, t, n]) => `<button class="row sw" type="button" role="switch" data-k="${k}" aria-checked="${!!S[k]}"><span>${t}${n ? `<small>${n}</small>` : ''}</span><i></i></button>`).join('')}</div><div><h3>เสียงและเครื่อง</h3><label class="row"><span style="flex:none">ความดัง</span><input id="k-vol" type="range" min="0" max="1" step=".02" value="${snd.vol}" aria-label="ความดัง"></label><button class="row sw" type="button" role="switch" id="k-say" aria-checked="${say.on}"><span>เสียงบรรยายในการแสดง<small>ใช้เสียงภาษาไทยที่มากับเครื่องของคุณ</small></span><i></i></button><button class="row sw" type="button" role="switch" id="k-eco" aria-checked="${Q.mode === 'low'}"><span>โหมดประหยัดแบตเตอรี่<small>ลดความละเอียดภาพลง</small></span><i></i></button></div>
<div><details><summary>วิธีใช้และปุ่มลัด</summary><div class="src"><p>ลากเพื่อหมุนมุมมอง หนีบนิ้วหรือเลื่อนล้อเพื่อซูม แตะดาวเพื่อบินไปหา ปัดแผงข้อมูลขึ้นเพื่ออ่านต่อ</p><p>คีย์บอร์ด: ลูกศรซ้ายขวาเปลี่ยนดาว เว้นวรรคหยุดเวลา Esc กลับภาพรวม M เปิดปิดเสียง + และ − ซูม</p></div></details>
<details><summary>อะไรจริง อะไรแต่ง</summary><div class="src"><p>ตำแหน่งดาวเคราะห์ ดวงจันทร์ ดาวหาง และยาน คำนวณตามวันเวลาจริง แกนเอียงและการหมุนใช้ค่าของสหพันธ์ดาราศาสตร์สากล ดาวฤกษ์ฉากหลังที่สว่างกว่าโชติมาตร 6 อยู่ตรงตำแหน่งจริง และดาวเคราะห์น้อยก้อนใหญ่ราว 2,200 ก้อนมาจากฐานข้อมูลจริง</p><p>ระยะทางถูกย่อและขนาดดาวถูกขยายให้เห็นพร้อมกัน เปิดสัดส่วนจริงเพื่อดูว่าอวกาศโล่งแค่ไหน แผ่นฝุ่นและความสว่างแต่งขึ้นเพื่อความงาม เสียงทั้งหมดสังเคราะห์สด เพราะอวกาศไม่มีอากาศให้เสียงเดินทาง</p><p>วงโคจรคำนวณแบบประมาณ แม่นราว 0.1–0.2 องศาในช่วง ค.ศ. 1900–2050 หลังจากนั้นคลาดเคลื่อนมากขึ้น</p></div></details>
<details><summary>แหล่งข้อมูลและเครดิต</summary><div class="src" id="src"></div></details></div>`;
$('#p-tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
  if (k) { S[k] = S[k] ? 0 : 1; b.setAttribute('aria-checked', !!S[k]); tap(S[k] ? 1 : 2); if (k === 'figs') figs.grp.visible = true; }
  if (b.id === 'k-say') { say.on = !say.on; store.set('say', say.on); b.setAttribute('aria-checked', say.on); if (!say.on) hush(); }
  if (b.id === 'k-eco') { Q.mode = Q.mode === 'low' ? 'auto' : 'low'; store.set('q', Q.mode); Q.i = Q.mode === 'low' ? 3 : 0; Q.hold = 3; b.setAttribute('aria-checked', Q.mode === 'low'); resize(); }
  if (b.id === 'k-show') { closePanel(); startShow(); } if (b.id === 'k-light') { closePanel(); fireLight(); }
  if (b.id === 'k-line') { closePanel(); setLine(!S.mTo); } if (b.id === 'k-true') { closePanel(); setTrue(S.pTo < 1); }
});
$('#k-vol').addEventListener('input', e => setVol(+e.target.value));
function setTrue(on) {
  if (on && S.mTo) setLine(false); S.pTo = on ? 1 : P_ART; $('#k-true').setAttribute('aria-checked', on); if (S.focus && on) go(null); else if (!S.focus) flyTo(null, null, 3.2);
  whoosh(3); toast(on ? 'นี่คือสัดส่วนจริง ดาวเล็กจนมองไม่เห็น จุดสีบอกตำแหน่งไว้ให้ ลอง' + TAP + 'โลกแล้วบินเข้าไปหา' : 'กลับมาเป็นภาพย่อส่วนที่เห็นดาวครบทุกดวง', 5600);
}
function setLine(on) { if (on && S.pTo > .9) { S.pTo = P_ART; $('#k-true').setAttribute('aria-checked', 'false'); } S.mTo = on ? 1 : 0; $('#k-line').setAttribute('aria-checked', on); if (S.focus) go(null); flyTo(null, null, 2.8); whoosh(2.6); if (on) toast('ดาวทุกดวงขนาดจริงเทียบกัน แต่จับมาเรียงชิดกัน ' + TAP + 'ดวงไหนก็ได้เพื่อเข้าไปดู', 5000); }
/* แผงทั่วไป */
function openPanel(id, btn) { if (U.open === id) return closePanel(); closePanel(); $('#toast').classList.remove('on'); U.open = id; $('#' + id).hidden = false; $('#' + id).scrollTop = 0; btn?.setAttribute('aria-expanded', 'true'); document.body.classList.add('panelopen'); if (id === 'p-time') { const d = new Date(S.t); $('#t-d').value = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; paintRate(); } }
function closePanel() { if (!U.open) return; $('#' + U.open).hidden = true; U.open = null; $$('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); document.body.classList.remove('panelopen'); }
$('#when').addEventListener('click', e => { tap(); openPanel('p-time', e.currentTarget); }); $('#b-tools').addEventListener('click', e => { tap(); openPanel('p-tools', e.currentTarget); });
$$('[data-x]').forEach(b => b.addEventListener('click', () => { tap(2); closePanel(); }));
function paintSnd() { $('#b-snd').setAttribute('aria-pressed', snd.on); }
$('#b-snd').addEventListener('click', () => { if (snd.on) setSound(false); else { audioStart(); setWorld(S.focus); } paintSnd(); });
$('#src').innerHTML = `<p>ตัวเลขทางกายภาพ: <a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/">NASA Planetary Fact Sheet</a> และ <a href="https://ssd.jpl.nasa.gov/">JPL Solar System Dynamics</a> จำนวนดวงจันทร์และสถานะยานตรวจเมื่อ 28 ธ.ค. 2569 จาก <a href="https://science.nasa.gov/solar-system/">NASA Science</a>, <a href="https://www.esa.int/">ESA</a> และข่าวที่อ้างอิงสหพันธ์ดาราศาสตร์สากล</p>
<p>สีของยูเรนัสและเนปจูน: <a href="https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0">งานวิจัยของมหาวิทยาลัยออกซ์ฟอร์ด</a> วงแหวนดาวเสาร์: <a href="https://science.nasa.gov/missions/cassini/nasas-cassini-data-show-saturns-rings-relatively-new/">NASA Cassini</a></p>
<p>แผนที่พื้นผิว: NASA, JPL-Caltech, USGS Astrogeology, Space Science Institute, Lunar and Planetary Institute, JHUAPL, SwRI, DLR (สาธารณสมบัติ) ดาวพุธ เสาร์ เนปจูน และเมฆของโลก: <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> และ Shady Tex ดาวยูเรนัสและขั้วดาวเสาร์: <a href="https://sketchfab.com/Nestaeric">NestaEric</a> ทั้งหมดใช้สัญญาอนุญาต <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ปรับสีและย่อขนาดแล้ว รวบรวมโดย <a href="https://github.com/johnmorrisdotca/wakusei-planets">Wakusei Planets</a> บางส่วนของไอโอ ยูโรปา แกนิมีด คัลลิสโต ไททัน และพลูโตที่ยานไม่เคยถ่ายชัดเป็นภาพเติมแต่ง</p>
<p>ดาวฤกษ์: Yale Bright Star Catalogue เส้นกลุ่มดาว: <a href="https://github.com/ofrohn/d3-celestial">d3-celestial</a> © 2015 Olaf Frohn (BSD) ดาวเคราะห์น้อยและเส้นทางยาน: NASA/JPL วาดด้วย <a href="https://threejs.org/">three.js</a></p>`;

/* ── ชื่อดาวลอยในฉาก ── */
const NM = {}, CN = [];
for (const id of ['sun', ...PLANETS, ...DWARFS, ...COMETS, ...CRAFTS, ...MOONS, 'belt', 'kuiper']) { const d = document.createElement('div'); d.className = 'nm' + (BODY[id]?.of ? ' sub' : ''); d.style.setProperty('--c', info(id).col); d.innerHTML = `<i></i><span>${esc(short(id))}<small></small></span>`; $('#names').append(d); NM[id] = { el: d, sp: d.lastChild, sm: d.lastChild.lastChild, x: -999, y: 0, r: 0, on: false, w: short(id).length * 8 + 14 }; }
const ORDER = {}; [...PLANETS, 'sun', 'pluto', 'belt', 'encke', 'halley', 'ceres', 'kuiper', 'haumea', 'makemake', 'eris', ...CRAFTS].forEach((k, i) => ORDER[k] = i);
const pj = new V3();
function placeNames() {
  const f = S.focus, sys = sysOf(f), k = sK(), line = S.m > .5, tanH = Math.tan(camera.fov * RAD / 2), list = [], quiet = U.mode === 'intro' || U.mode === 'show' || cam.F && cam.F.k < .72, boxes = U.lg ? [U.lg] : [];
  const fb = f && BODY[f], fp = fb && new V3().copy(fb.pos).add(root.position);
  for (const id in NM) {
    const n = NM[id], b = info(id); n.on = false; if (b.gone || !b.pos) continue; let show = false, pr = 50 + (ORDER[id] ?? 40);
    if (line) show = id in LINE_X && id !== f; else if (!f) show = PLANETS.includes(id) || id === 'sun' && k > .3 || id === 'pluto' || id === 'belt' && k < .5 || id === 'encke' && BODY.encke.rAU < 2.4 || id === 'halley' && BODY.halley.rAU < 6 || k > .5 && id === 'kuiper' || cam.d > 420 && CRAFTS.includes(id);
    else if (b.of) { show = b.of === sys && id !== f && cam.d < BODY[sys].R * 26; pr = 10; } else if (id === sys && id !== f) { show = true; pr = 1; } else show = id !== f && (PLANETS.includes(id) || id === 'sun' && f !== 'sun' && CRAFTS.includes(f) || f === 'kuiper' && DWARFS.includes(id) && id !== 'ceres' || f === 'belt' && id === 'ceres');
    if (id === 'earth' && (line || k > .5)) pr = 0;                // สัดส่วนจริง ให้ชื่อโลกมาก่อนเพราะอยู่ชิดกันมาก
    pj.copy(b.pos).add(root.position); const d = pj.distanceTo(camera.position); if (fp && id !== f && d > cam.d) { dirV.copy(pj).sub(camera.position).normalize(); const al = tmpA.copy(fp).sub(camera.position).dot(dirV); if (al > 0 && tmpA.addScaledVector(dirV, -al).length() < fb.R * 1.02) show = false; }
    pj.project(camera); n.x = (pj.x * .5 + .5) * S.W; n.y = (.5 - pj.y * .5) * S.H; n.z = pj.z; n.r = (b.R || .1) * (id === 'saturn' ? 1.5 : 1) / (d * tanH) * S.H / 2; n.vis = pj.z < 1 && n.x > -20 && n.x < S.W + 20 && n.y > 0 && n.y < S.H; if (PLACE[id]) n.r = 0;
    if (show && n.vis && S.names && !quiet && n.y > S.ui.t && n.y < S.H - S.ui.b - 6 && n.x > 4 && n.x < S.W - S.ui.r - 4) list.push([pr, id]);
  }
  list.sort((a, b) => a[0] - b[0]);
  const col_ = line && lineAxis(), hit = q => boxes.some(p => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
  for (const [, id] of list) {
    const n = NM[id]; if (n.r > S.H * .4) continue; const big = line && (PLANETS.includes(id) || id === 'pluto'), h = line && !col_ ? 40 : 21, W0 = line ? n.w + (col_ ? 62 : 26) : n.w;
    let oy = clamp(n.r, 0, S.H) + 9, ld = 0, bx, ex = 0;
    if (col_) { const x = n.x + n.r * (id === 'saturn' ? 1.35 : 1) + 12; ex = x - n.x; bx = [x, n.y - 10, x + W0, n.y + 10]; }
    else { ex = clamp(n.x, W0 / 2 + 8, S.W - S.ui.r - W0 / 2 - 8) - n.x; const mk = () => [n.x + ex - W0 / 2, n.y - oy - ld - h, n.x + ex + W0 / 2, n.y - oy - ld]; bx = mk(); while (big && hit(bx) && ld < 260) { ld += 44; bx = mk(); } }
    if (hit(bx) || bx[1] < S.ui.t - 6 || col_ && bx[2] > S.W - S.ui.r - 4) continue; boxes.push(bx); n.on = true; n.el.style.transform = `translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px)`; n.sp.style.left = ex.toFixed(0) + 'px'; n.sp.style.top = col_ ? '0' : -(oy + ld) + 'px'; n.sp.style.setProperty('--ld', ld + 'px');
    n.el.classList.toggle('rt', !!col_); n.el.classList.toggle('dot', n.r < 2.2 && !PLACE[id]); const s = line ? (id === 'earth' ? 'ตัวเทียบ' : `${numAuto(BODY[id].r / 6378.1)} เท่า`) : ''; if (n.sm.textContent !== s) n.sm.textContent = s;
  }
  for (const id in NM) { const n = NM[id]; if (n.was !== n.on) { n.was = n.on; n.el.classList.toggle('on', n.on); } }
  if (figs.grp.visible) {                             // ชื่อกลุ่มดาว
    if (!CN.length && figs.names.length) for (const q of figs.names) { const d = document.createElement('div'); d.className = 'nm cn' + (q.zod ? '' : ' o'); d.innerHTML = `<span>${q.th}</span>`; $('#names').append(d); CN.push({ q, el: d }); }
    for (const c of CN) { pj.copy(c.q.dir).multiplyScalar(4).project(skyCam); const x = (pj.x * .5 + .5) * S.W, y = (.5 - pj.y * .5) * S.H, on = S.figs && !quiet && pj.z < 1 && x > 20 && x < S.W - S.ui.r - 20 && y > 80 && y < S.H - S.ui.b - 10; if (on) c.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (c.on !== on) { c.on = on; c.el.classList.toggle('on', on); } }
  }
}
/* ── นิ้ว เมาส์ คีย์บอร์ด ── */
{
  const P = new Map(); let mv = 0, t0 = 0, pd = 0, lastTap = 0; canvas.addEventListener('pointerdown', e => { if (U.mode === 'intro') return; canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); cam.grab = true; cam.idle = 0; cam.vaz = cam.vel = 0; if (P.size === 1) { mv = 0; t0 = performance.now(); } else { mv = 99; pd = 0; } canvas.classList.add('drag'); if (U.open) { closePanel(); mv = 99; } });
  let hv = 0; canvas.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) { if (MOUSE && U.mode === 'free' && e.timeStamp - hv > 60) { hv = e.timeStamp; const id = pick(e.clientX, e.clientY, 14); canvas.style.cursor = id && id !== S.focus ? 'pointer' : ''; } return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; cam.idle = 0;
    if (P.size === 1) { mv += Math.abs(dx) + Math.abs(dy); if (mv > 5) { const s = 4.4 / Math.min(S.W, S.H) * (U.mode === 'show' ? .5 : 1); cam.V.az -= dx * s; cam.V.el = clamp(cam.V.el + dy * s, -1.5, 1.5); const dt = Math.max(8, e.timeStamp - (p[2] || e.timeStamp - 16)) / 1000; cam.vaz = lerp(cam.vaz, -dx * s / dt, .35); cam.vel = lerp(cam.vel, dy * s / dt, .35); } }
    else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) cam.V.z = clamp(cam.V.z * (pd / d) ** 1.25, minZ(), 30); pd = d; } p[2] = e.timeStamp; });
  const up = e => { if (!P.delete(e.pointerId)) return; pd = 0; if (P.size) return; cam.grab = false; canvas.classList.remove('drag'); if (Math.abs(cam.vaz) > 6) cam.vaz = Math.sign(cam.vaz) * 6; if (performance.now() - (e.timeStamp || 0) > 1e9) cam.vaz = 0;
    if (e.type === 'pointerup' && mv <= 8 && performance.now() - t0 < 450) { const id = pick(e.clientX, e.clientY, e.pointerType === 'touch' ? 30 : 16); const dbl = performance.now() - lastTap < 320; lastTap = performance.now(); if (U.mode === 'show') return; if (id && id !== S.focus) { tap(); go(id); } else if (dbl) cam.V.z = clamp(cam.V.z * .55, minZ(), 30); else if (!id && U.full && !side()) setFull(false); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (U.mode === 'intro') return; cam.idle = 0; cam.V.z = clamp(cam.V.z * Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160) * .0016), minZ(), 30); }, { passive: false });
  addEventListener('gesturestart', e => e.preventDefault());
}
function pick(x, y, tol) { let best = null, bd = 1e9; for (const id in NM) { const n = NM[id], b = info(id); if (!n.vis || b.gone) continue; if (!n.on && !(BODY[id] && b.grp?.visible && n.r > 2.5)) continue; let d = Math.hypot(n.x - x, n.y - y) - Math.min(n.r, 400); if (n.on && Math.abs(x - n.x) < n.w / 2 + 4 && y < n.y - n.r + 2 && y > n.y - n.r - 36) d = Math.min(d, 2); if (d < tol) { const s = Math.max(d, 0) + n.z * 8 + (n.r > 200 ? 20 : 0); if (s < bd) { bd = s; best = id; } } } return best; }
addEventListener('keydown', e => {
  if (e.target.matches?.('input') || U.mode === 'intro' || e.metaKey || e.ctrlKey) return; const k = e.key;
  if (k === 'Escape') { if (U.open) closePanel(); else if (U.mode === 'show') endShow(); else if (S.mTo) setLine(false); else go(null); }
  else if ((k === 'ArrowRight' || k === 'ArrowLeft') && !e.target.closest?.('.panel')) { e.preventDefault(); if (U.mode === 'show') return stepShow(k === 'ArrowRight' ? 1 : -1); const i = STOPS.indexOf(S.focus), n = (i + (k === 'ArrowRight' ? 1 : -1) + STOPS.length) % STOPS.length; go(STOPS[i < 0 ? (k === 'ArrowRight' ? 0 : STOPS.length - 1) : n]); }
  else if (k === ' ' && !e.target.closest?.('button')) { e.preventDefault(); if (U.mode === 'show') return holdShow(); S.playing = !S.playing; paintRate(); } else if (k === 'm' || k === 'M' || k === 'ท') $('#b-snd').click(); else if (k === '+' || k === '=') cam.V.z = clamp(cam.V.z * .85, minZ(), 30); else if (k === '-') cam.V.z = clamp(cam.V.z * 1.18, minZ(), 30);
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (U.mode !== 'intro' && info(h) && h !== S.focus) go(h); });
S.onFly = d => whoosh(d * .9);
function frameUI(dt) {
  placeNames(); paintDate(); U.nowT += dt; if (U.nowT > .5) { U.nowT = 0; railTimes(); if (U.sheet) paintNow(); }
  figs.a.value = damp(figs.a.value, S.figs, 3, dt); if (!S.figs && figs.a.value < .01) figs.grp.visible = false; frameShow(dt);
}
