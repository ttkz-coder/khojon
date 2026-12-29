/* ───────────── ตำแหน่งดาวจริง ─────────────
   ดาวเคราะห์: องค์ประกอบวงโคจรโดยประมาณของ JPL (Standish, ใช้ได้ ค.ศ. 1800–2050)
   ดวงจันทร์บริวาร: วงรีหมุนส่าย ปรับเข้ากับ JPL Horizons
   แกนหมุน: ค่าของ IAU (WGCCRE)                                            */
const jd2ms = jd => (jd - 2440587.5) * 864e5;
// a(AU) e i L ϖ Ω  ตามด้วยอัตราเปลี่ยนต่อศตวรรษ
const ELEM = {
  mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  pluto: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
};
// วัตถุเล็ก: a e i Ω ω และเวลาที่เข้าใกล้ดวงอาทิตย์ที่สุด (Tp) หรือ M ณ epoch
const SMALL = {
  ceres: { a: 2.765553, e: .079692, i: 10.58803, node: 80.24863, w: 73.29421, M: 274.41935, ep: 1780963200000 },
  haumea: { a: 43.06029, e: .194443, i: 28.20847, node: 121.78606, w: 240.69055, M: 223.21041, ep: 1780963200000 },
  makemake: { a: 45.57093, e: .158889, i: 29.02786, node: 79.29483, w: 297.09227, M: 169.938, ep: 1780963200000 },
  eris: { a: 67.93395, e: .438239, i: 43.92583, node: 36.00477, w: 150.79492, M: 211.77443, ep: 1780963200000 },
  halley: { a: 17.92864, e: .967936, i: 162.19053, node: 59.09895, w: 112.24143, tp: [2418781.678, 2446470.959, 2474034.218].map(jd2ms) },
  encke: { a: 2.218337, e: .846997, i: 11.33961, node: 334.01381, w: 187.28343, tp: [2459026.35, 2460240.028, 2461446.72].map(jd2ms) },
};
// บริวาร: กึ่งแกนเอก(กม.) e ω M i Ω อัตราเคลื่อนที่(°/วัน) dω dΩ และขั้วของระนาบอ้างอิง (RA, Dec)
const MOON_EL = {
  phobos: ['mars', 9379, .015119, 216.4977, 190.1997, 1.0774, 169.1169, 1128.8447638, .870973, -.43579, 317.7, 52.9],
  deimos: ['mars', 23459, .000272, 195.2788, 9.928, 1.8013, 54.396, 285.1618893, .036016, -.018069, 316.6, 53.5],
  io: ['jupiter', 422050, .00418, 148.587, 330.9876, .0389, 260.4378, 203.4889597, -.606701, -.132808, 268.1, 64.5],
  europa: ['jupiter', 671278, .009365, 45.0131, 345.4922, .4649, 184.0137, 101.374725, -.706875, -.032634, 268.1, 64.5],
  ganymede: ['jupiter', 1070705, .001614, 46.1946, 117.5598, .1903, 57.9276, 50.3176077, -.122518, -.007126, 268.2, 64.6],
  callisto: ['jupiter', 1883240, .007373, 44.4316, 87.3746, .2475, 308.592, 21.5710727, .00369, -.001851, 268.7, 64.8],
  mimas: ['saturn', 186020, .019682, 332.6162, 14.7362, 1.5759, 172.9916, 381.9944922, 2.000419, -.9995, 40.6, 83.5],
  enceladus: ['saturn', 238411, .004863, 347.2062, 10.8783, .0376, 184.3153, 262.7318996, .337757, .000206, 40.6, 83.5],
  tethys: ['saturn', 294976, .00103, 300.5426, 348.0806, 1.0922, 259.8208, 190.6979127, 1.005649, -.197849, 40.6, 83.5],
  dione: ['saturn', 377651, .00224, 23.6277, 322.2544, .0468, 191.074, 131.5349315, .083977, .000274, 40.6, 83.5],
  rhea: ['saturn', 527235, .001009, 213.5465, 207.7724, .3372, 350.8591, 79.6900466, .028925, -.02752, 40.6, 83.5],
  titan: ['saturn', 1222236, .028878, 182.8975, 163.2808, .3344, 25.5528, 22.5769762, .002727, -.001324, 36.4, 84],
  iapetus: ['saturn', 3561733, .028566, 275.7198, 209.3991, 7.591, 74.9006, 4.5379489, .000599, -.000314, 288.7, 78.9],
  miranda: ['uranus', 129826, .00125355, 129.85669, 97.72427, 4.42687, 100.85716, 254.690662651, .109972779, -.055413199, 77.315, 15.171],
  ariel: ['uranus', 190949, .001406, 14.684, 117.926, .0276, 70.5897, 142.8356533, .038335, -.021279, 77.311, 15.175],
  umbriel: ['uranus', 266003, .00389, 183.1711, 255.75, .0862, 172.3446, 86.8688746, .015401, -.007613, 77.311, 15.175],
  titania: ['uranus', 436315, .001582, 146.8303, 104.0204, .1313, 30.731, 41.3514151, -.491945, -.000752, 77.311, 15.175],
  oberon: ['uranus', 583539, .001617, 283.8793, 43.4715, .1409, 25.2251, 26.7394825, -.547716, -.000404, 77.311, 15.175],
  triton: ['neptune', 354841, .000247, 242.5418, 356.0407, 23.1259, 182.1782, 61.2572608, -2.038006, -.001436, 119.36, -43.46],
  charon: ['pluto', 19594, .00017, 145.5839, 148.8112, .0832, 9.7573, 56.3625307, -.000061, .000064, 132.993, -6.163],
};
// ขั้วเหนือ (RA, Dec) มุมเมริเดียนหลัก W0 และอัตราหมุน (°/วัน)
const SPIN = {
  sun: [286.13, 63.87, 84.176, 14.1844], mercury: [281.0103, 61.4155, 329.5988, 6.1385108], venus: [272.76, 67.16, 160.20, -1.4813688],
  earth: [0, 90, 190.147, 360.9856235], moon: [269.9949, 66.5392, 38.3213, 13.17635815], mars: [317.681, 52.887, 176.63, 350.89198226],
  jupiter: [268.0566, 64.4953, 284.95, 870.536], saturn: [40.589, 83.537, 38.9, 810.7939024], uranus: [257.311, -15.175, 203.81, -501.1600928],
  neptune: [299.36, 43.46, 249.978, 541.1397757], pluto: [132.993, -6.163, 302.695, 56.3625225], ceres: [291.418, 66.764, 170.65, 952.1532],
  haumea: [282.6, -13, 0, 2206.7], makemake: [330, 61, 0, 378.5], eris: [250, 55, 0, 22.8],
};
const EPS = 23.4392911 * RAD, cE = Math.cos(EPS), sE = Math.sin(EPS);
// ศูนย์สูตรฟ้า → สุริยวิถี (J2000)
const eq2ecl = (x, y, z) => [x, y * cE + z * sE, -y * sE + z * cE];
const ecl2eq = (x, y, z) => [x, y * cE - z * sE, y * sE + z * cE];
const raDecVec = (ra, dec) => { const a = ra * RAD, d = dec * RAD, c = Math.cos(d); return eq2ecl(c * Math.cos(a), c * Math.sin(a), Math.sin(d)); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = v => Math.hypot(v[0], v[1], v[2]);

function solveKepler(M, e) {         // M เรเดียน → E
  M = M % TAU; if (M > Math.PI) M -= TAU; if (M < -Math.PI) M += TAU;
  let E = e < .8 ? M : M + .85 * e * Math.sign(Math.sin(M) || 1);
  for (let k = 0; k < 14; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-11) break; }
  return E;
}
// องค์ประกอบวงโคจร ณ เวลา ms → {a,e,i,node,w,M} (องศา)
function elementsAt(id, ms) {
  const q = ELEM[id];
  if (q) {
    const T = (ms - J2000) / DAY / 36525, L = q[3] + q[9] * T, lp = q[4] + q[10] * T, node = q[5] + q[11] * T;
    return { a: q[0] + q[6] * T, e: q[1] + q[7] * T, i: q[2] + q[8] * T, node, w: lp - node, M: wrap180(L - lp) };
  }
  const s = SMALL[id], n = .9856076686 / s.a ** 1.5;
  if (s.tp) {                        // ดาวหาง: เทียบกับครั้งที่เข้าใกล้ดวงอาทิตย์ที่อยู่ใกล้เวลานั้นที่สุด
    let tp = s.tp[0]; for (const t of s.tp) if (Math.abs(t - ms) < Math.abs(tp - ms)) tp = t;
    const k = s.tp.indexOf(tp), nb = s.tp[ms > tp ? k + 1 : k - 1];
    const per = nb ? Math.abs(nb - tp) / DAY : 360 / n;   // ใช้คาบจริงระหว่างสองครั้ง
    return { a: s.a, e: s.e, i: s.i, node: s.node, w: s.w, M: (ms - tp) / DAY / per * 360 };
  }
  return { a: s.a, e: s.e, i: s.i, node: s.node, w: s.w, M: wrap180(s.M + n * (ms - s.ep) / DAY) };
}
function planeVec(o, x, y) {         // พิกัดในระนาบวงโคจร → สุริยวิถี
  const cw = Math.cos(o.w * RAD), sw = Math.sin(o.w * RAD), cn = Math.cos(o.node * RAD), sn = Math.sin(o.node * RAD), ci = Math.cos(o.i * RAD), si = Math.sin(o.i * RAD);
  return [(cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y, (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y, sw * si * x + cw * si * y];
}
function helio(id, ms) {             // ตำแหน่งรอบดวงอาทิตย์ (AU, สุริยวิถี J2000)
  if (id === 'sun') return [0, 0, 0];
  const o = elementsAt(id, ms), E = solveKepler(o.M * RAD, o.e);
  return planeVec(o, o.a * (Math.cos(E) - o.e), o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E));
}
function moonGeo(ms) {               // ดวงจันทร์ของเรา: อนุกรมย่อ (AU, สุริยวิถี)
  const d = (ms - J2000) / DAY, T = d / 36525, s = x => Math.sin(x * RAD), c = x => Math.cos(x * RAD);
  const L = 218.3164477 + 13.17639648 * d, D = 297.8501921 + 12.19074912 * d, M = 357.5291092 + .98560028 * d, Mp = 134.9633964 + 13.06499295 * d, F = 93.272095 + 13.22935024 * d;
  const lon = L + 6.288774 * s(Mp) + 1.274027 * s(2 * D - Mp) + .658314 * s(2 * D) + .213618 * s(2 * Mp) - .185116 * s(M) - .114332 * s(2 * F) + .058793 * s(2 * D - 2 * Mp) + .057066 * s(2 * D - M - Mp) + .053322 * s(2 * D + Mp) + .045758 * s(2 * D - M) - .040923 * s(M - Mp) - .03472 * s(D) - .030383 * s(M + Mp) - 1.39697 * T;
  const lat = 5.128122 * s(F) + .280602 * s(Mp + F) + .277693 * s(Mp - F) + .173237 * s(2 * D - F) + .055413 * s(2 * D - Mp + F) + .046271 * s(2 * D - Mp - F) + .032573 * s(2 * D + F);
  const r = (385000.56 - 20905.355 * c(Mp) - 3699.111 * c(2 * D - Mp) - 2955.968 * c(2 * D) - 569.925 * c(2 * Mp)) / AU_KM;
  return [r * c(lat) * c(lon), r * c(lat) * s(lon), r * s(lat)];
}
const BASIS = {};
function poleBasis(ra, dec) { const k = ra + ',' + dec; return BASIS[k] ??= (() => { const z = raDecVec(ra, dec), x = raDecVec(ra + 90, 0); return { x, y: cross(z, x), z }; })(); }
function moonVec(id, ms, dAng = 0) { // บริวารรอบดาวแม่ (AU, สุริยวิถี) dAng = มุมชดเชยตอนเร่งเวลา
  if (id === 'moon' && !dAng) return moonGeo(ms);
  if (id === 'moon') { const v = moonGeo(ms), a = dAng * RAD, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; }
  const q = MOON_EL[id], d = (ms - J2000) / DAY, w = q[3] + q[8] * d, node = q[6] + q[9] * d;
  const M = q[3] + q[6] + q[4] + q[7] * d + dAng - w - node, E = solveKepler((M % 360) * RAD, q[2]), a = q[1] / AU_KM;
  const p = planeVec({ w, node, i: q[5] }, a * (Math.cos(E) - q[2]), a * Math.sqrt(1 - q[2] * q[2]) * Math.sin(E)), B = poleBasis(q[10], q[11]);
  return [0, 1, 2].map(k => p[0] * B.x[k] + p[1] * B.y[k] + p[2] * B.z[k]);
}
const moonRate = id => id === 'moon' ? 13.17636 : MOON_EL[id][7];

/* ── มองจากโลก ── */
const BKK = { lat: 13.7563, lon: 100.5018, tz: 7 };
function skyOf(id, ms) {             // RA/Dec (องศา ปรับหมุนควงแล้ว) ระยะ และข้อมูลการมองเห็นจากโลก
  const e = helio('earth', ms), p = id === 'moon' ? null : helio(id, ms);
  const g = id === 'moon' ? moonGeo(ms) : [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const dist = vlen(g), T = (ms - J2000) / DAY / 36525;
  const lon = Math.atan2(g[1], g[0]) * DEG, lat = Math.asin(g[2] / dist) * DEG, l = (lon + 1.39697 * T) * RAD, b = lat * RAD;
  const q = ecl2eq(Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b));
  const sunLon = Math.atan2(-e[1], -e[0]) * DEG;
  return { ra: Math.atan2(q[1], q[0]) * DEG, dec: Math.asin(q[2]) * DEG, dist, lon: wrap360(lon), lat, elong: wrap180(lon - sunLon), r: p ? vlen(p) : vlen(e), R: vlen(e) };
}
function altAz(ra, dec, ms, at = BKK) {
  const gmst = 280.46061837 + 360.98564736629 * (ms - J2000) / DAY, H = (gmst + at.lon - ra) * RAD, f = at.lat * RAD, d = dec * RAD;
  return { alt: Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)) * DEG, az: wrap360(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(d) * Math.cos(f)) * DEG + 180) };
}
const COMPASS = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'];
const compass = az => COMPASS[Math.round(az / 45) % 8];
// ขอบเขตกลุ่มดาวตามแนวสุริยวิถี (ลองจิจูด J2000)
const ZODIAC = [[29, 'แกะ'], [53.4, 'วัว'], [90.1, 'คนคู่'], [118, 'ปู'], [138.1, 'สิงโต'], [173.9, 'หญิงสาว'], [217.8, 'คันชั่ง'], [241.1, 'แมงป่อง'], [247.7, 'คนแบกงู'], [266.3, 'คนยิงธนู'], [299.7, 'แพะทะเล'], [327.6, 'คนแบกหม้อน้ำ'], [351.6, 'ปลา']];
function zodiacOf(lon) { let z = ZODIAC[ZODIAC.length - 1][1]; for (const [a, n] of ZODIAC) if (lon >= a) z = n; return z; }
function magnitude(id, s) {
  const i = Math.acos(clamp((s.r * s.r + s.dist * s.dist - s.R * s.R) / (2 * s.r * s.dist), -1, 1)) * DEG, L = 5 * Math.log10(s.r * s.dist);
  switch (id) {
    case 'mercury': return -.42 + L + .038 * i - .000273 * i * i + .000002 * i ** 3;
    case 'venus': return -4.4 + L + .0009 * i + .000239 * i * i - .00000065 * i ** 3;
    case 'mars': return -1.52 + L + .016 * i;
    case 'jupiter': return -9.4 + L + .005 * i;
    case 'saturn': return -8.88 + L - .6;
    case 'uranus': return -7.19 + L;
    case 'neptune': return -6.87 + L;
    default: return 14;
  }
}
function tonight(id, ms) {           // ช่วงเวลาที่เห็นจากกรุงเทพฯ ในคืนของวันนั้น
  const loc = ms + BKK.tz * 36e5, noon = Math.floor((loc - DAY / 2) / DAY) * DAY + DAY / 2 - BKK.tz * 36e5;
  const min = 8, segs = []; let cur = null;
  for (let k = 0; k <= 240; k++) {
    const t = noon + k * 6 * 6e4, e = helio('earth', t), T = (t - J2000) / DAY / 36525;
    const sl = Math.atan2(-e[1], -e[0]) + 1.39697 * T * RAD, sq = ecl2eq(Math.cos(sl), Math.sin(sl), 0);
    const sunAlt = altAz(Math.atan2(sq[1], sq[0]) * DEG, Math.asin(sq[2]) * DEG, t).alt;
    const s = k % 10 === 0 || !cur ? skyOf(id, t) : cur.s, h = altAz(s.ra, s.dec, t), ok = sunAlt < -5 && h.alt > min;
    if (ok) { if (!cur) { cur = { a: t, azA: h.az, top: h.alt, s }; segs.push(cur); } cur.s = s; cur.b = t; cur.azB = h.az; if (h.alt > cur.top) { cur.top = h.alt; cur.azT = h.az; } } else cur = null;
  }
  const s = skyOf(id, ms), mag = magnitude(id, s);
  if (!segs.length) return { ok: false, mag, s };
  segs.sort((p, q) => (q.b - q.a) - (p.b - p.a));
  const g = segs[0], hh = t => { const d = new Date(t + BKK.tz * 36e5); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
  const evening = new Date(g.a + BKK.tz * 36e5).getUTCHours() >= 12;
  return { ok: g.b - g.a > 12e5, from: hh(g.a), to: hh(g.b), dir: compass(evening ? g.azA : g.azB), evening, top: g.top, mag, s, zodiac: zodiacOf(s.lon), long: g.b - g.a > 8 * 36e5 };
}
function moonPhase(ms) {             // มุมเฟส 0 = เดือนดับ 180 = จันทร์เพ็ญ
  const a = wrap360(skyOf('moon', ms).elong), lit = (1 - Math.cos(a * RAD)) / 2;
  const n = a < 7 || a > 353 ? 'เดือนดับ' : a < 83 ? 'ข้างขึ้น เสี้ยว' : a < 97 ? 'ข้างขึ้น ครึ่งดวง' : a < 173 ? 'ข้างขึ้น ค่อนดวง' : a < 187 ? 'จันทร์เพ็ญ' : a < 263 ? 'ข้างแรม ค่อนดวง' : a < 277 ? 'ข้างแรม ครึ่งดวง' : 'ข้างแรม เสี้ยว';
  return { a, lit, name: n };
}
