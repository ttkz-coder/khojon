/* ───────────── ดาวทุกดวงในฉาก ─────────────
   r = รัศมีจริง (กม.)  art = รัศมีในภาพย่อส่วน  f = ความแป้น
   orb = วงโคจรบริวารในภาพย่อส่วน (หน่วยเป็นรัศมีดาวแม่)
   col = สีประจำดาว ใช้กับเส้นวงโคจร ชื่อ และหน้าจอ                         */
const BODY = {
  sun: { th: 'ดวงอาทิตย์', en: 'Sun', r: 695700, art: 6.4, f: 0, col: '#ffcf86', mat: 'sun', kind: 'ดาวฤกษ์ชนิด G2V' },
  mercury: { th: 'ดาวพุธ', en: 'Mercury', r: 2439.7, art: .66, f: .001, col: '#e3b27a', mat: 'rock', tex: 'mercury', bump: 2.6, tint: [1.12, 1.0, .86], kind: 'ดาวเคราะห์หิน' },
  venus: { th: 'ดาวศุกร์', en: 'Venus', r: 6051.8, art: 1.06, f: 0, col: '#f1cd8a', mat: 'venus', tex: 'venus', air: ['#ffe0a0', .05, .5], kind: 'ดาวเคราะห์หิน' },
  earth: { th: 'โลก', en: 'Earth', r: 6378.1, art: 1.12, f: .00335, col: '#8fc3f2', mat: 'earth', tex: 'earth', air: ['#5a9cff', .042, .62], kind: 'ดาวเคราะห์หิน' },
  mars: { th: 'ดาวอังคาร', en: 'Mars', r: 3396.2, art: .84, f: .00589, col: '#ee9163', mat: 'rock', tex: 'mars', bump: 1.5, sat: .84, tint: [1.12, .84, .70], air: ['#e8a878', .03, .22], kind: 'ดาวเคราะห์หิน' },
  jupiter: { th: 'ดาวพฤหัสบดี', en: 'Jupiter', r: 71492, art: 3.35, f: .06487, col: '#e8bf9a', mat: 'gas', tex: 'jupiter', air: ['#ffd9b0', .016, .2], flow: 1, kind: 'ดาวเคราะห์แก๊สยักษ์' },
  saturn: { th: 'ดาวเสาร์', en: 'Saturn', r: 60268, art: 2.75, f: .09796, col: '#ecd6a4', mat: 'gas', tex: 'saturn', air: ['#ffe7b8', .016, .18], flow: .45, ring: 'saturn', kind: 'ดาวเคราะห์แก๊สยักษ์' },
  uranus: { th: 'ดาวยูเรนัส', en: 'Uranus', r: 25559, art: 1.85, f: .02293, col: '#a9dfe2', mat: 'gas', tex: 'uranus', air: ['#b9f2f4', .024, .3], sat: .46, tint: [1.50, 1.14, 1.0], flow: .12, ring: 'uranus', kind: 'ดาวเคราะห์น้ำแข็งยักษ์' },
  neptune: { th: 'ดาวเนปจูน', en: 'Neptune', r: 24764, art: 1.8, f: .01708, col: '#86b4f0', mat: 'gas', tex: 'neptune', air: ['#8fc0ff', .026, .36], sat: .60, tint: [1.02, 1.55, 1.04], flow: .3, ring: 'neptune', kind: 'ดาวเคราะห์น้ำแข็งยักษ์' },
  pluto: { th: 'ดาวพลูโต', en: 'Pluto', r: 1188.3, art: .5, f: 0, col: '#e2c0a8', mat: 'rock', tex: 'pluto', bump: 1.4, air: ['#8fb4e8', .035, .16], kind: 'ดาวเคราะห์แคระ' },
  ceres: { th: 'ซีรีส', en: 'Ceres', r: 482.2, art: .36, f: .0752, col: '#b9b2ab', mat: 'rock', tex: 'ceres', bump: 1.6, kind: 'ดาวเคราะห์แคระ' },
  haumea: { th: 'เฮาเมอา', en: 'Haumea', r: 1161, art: .42, f: 0, col: '#d9dde2', mat: 'ice', squash: [1, .442, .734], ice: ['#dfe4ea', '#8d6a5a'], ring: 'haumea', kind: 'ดาวเคราะห์แคระ' },
  makemake: { th: 'มาเกมาเก', en: 'Makemake', r: 715, art: .4, f: 0, col: '#d99a78', mat: 'ice', ice: ['#d8a284', '#7c4632'], kind: 'ดาวเคราะห์แคระ' },
  eris: { th: 'อีริส', en: 'Eris', r: 1163, art: .48, f: 0, col: '#e6ebf2', mat: 'ice', ice: ['#eef1f5', '#a9a7a4'], kind: 'ดาวเคราะห์แคระ' },
  // ── บริวาร
  moon: { th: 'ดวงจันทร์', en: 'Moon', of: 'earth', r: 1737.4, art: .305, orb: 3.1, col: '#d8d3cb', mat: 'rock', tex: 'moon', bump: 2.4 },
  phobos: { th: 'โฟบอส', en: 'Phobos', of: 'mars', r: 11.1, art: .1, orb: 2.0, col: '#b8a08c', mat: 'rock', tex: 'phobos', bump: 1.2, squash: [1.17, .82, 1.02], lump: .10 },
  deimos: { th: 'ดีมอส', en: 'Deimos', of: 'mars', r: 6.2, art: .075, orb: 3.0, col: '#c4b09a', mat: 'rock', tex: 'deimos', bump: 1, squash: [1.24, .84, .98], lump: .08 },
  io: { th: 'ไอโอ', en: 'Io', of: 'jupiter', r: 1821.6, art: .33, orb: 1.72, col: '#f0d76c', mat: 'rock', tex: 'io', bump: .8, tint: [1.06, 1, .82] },
  europa: { th: 'ยูโรปา', en: 'Europa', of: 'jupiter', r: 1560.8, art: .3, orb: 2.12, col: '#e5d9c6', mat: 'rock', tex: 'europa', bump: .7, tint: [1.12, 1.03, .9] },
  ganymede: { th: 'แกนิมีด', en: 'Ganymede', of: 'jupiter', r: 2634.1, art: .45, orb: 2.62, col: '#c3b5a3', mat: 'rock', tex: 'ganymede', bump: 1.2, sat: .6, tint: [1.06, .99, .95], gain: 1.5 },
  callisto: { th: 'คัลลิสโต', en: 'Callisto', of: 'jupiter', r: 2410.3, art: .42, orb: 3.2, col: '#a99c8d', mat: 'rock', tex: 'callisto', bump: 1.2, tint: [1.1, 1, .88], gain: 1.7 },
  mimas: { th: 'ไมมัส', en: 'Mimas', of: 'saturn', r: 198.2, art: .13, orb: 2.42, col: '#cfcbc6', mat: 'rock', tex: 'mimas', bump: 1.6 },
  enceladus: { th: 'เอนเซลาดัส', en: 'Enceladus', of: 'saturn', r: 252.1, art: .16, orb: 2.62, col: '#f2f7fb', mat: 'rock', tex: 'enceladus', bump: 1, gain: 1.65 },
  tethys: { th: 'เททิส', en: 'Tethys', of: 'saturn', r: 531.1, art: .19, orb: 2.86, col: '#ded9d1', mat: 'rock', tex: 'tethys', bump: 1.2, sat: .22, gain: 1.25 },
  dione: { th: 'ไดโอนี', en: 'Dione', of: 'saturn', r: 561.4, art: .2, orb: 3.14, col: '#d9d4cc', mat: 'rock', tex: 'dione', bump: 1.2, sat: .22, gain: 1.3 },
  rhea: { th: 'เรีย', en: 'Rhea', of: 'saturn', r: 763.8, art: .24, orb: 3.5, col: '#d5cfc5', mat: 'rock', tex: 'rhea', bump: 1.2, sat: .22, gain: 1.25 },
  titan: { th: 'ไททัน', en: 'Titan', of: 'saturn', r: 2574.7, art: .46, orb: 4.3, col: '#f0b35c', mat: 'haze', tex: 'titan', air: ['#ffb45a', .085, .5] },
  iapetus: { th: 'ไอแอพิตัส', en: 'Iapetus', of: 'saturn', r: 734.5, art: .23, orb: 5.6, col: '#b9ab98', mat: 'rock', tex: 'iapetus', bump: 1.1, tint: [1.08, 1, .9] },
  miranda: { th: 'มิแรนดา', en: 'Miranda', of: 'uranus', r: 235.8, art: .15, orb: 2.35, col: '#c4c6c8', mat: 'rock', tex: 'miranda', bump: 1.4 },
  ariel: { th: 'แอเรียล', en: 'Ariel', of: 'uranus', r: 578.9, art: .2, orb: 2.85, col: '#cdcbc8', mat: 'rock', tex: 'ariel', bump: 1.2, gain: 1.2 },
  umbriel: { th: 'อัมเบรียล', en: 'Umbriel', of: 'uranus', r: 584.7, art: .2, orb: 3.4, col: '#8f8f90', mat: 'rock', tex: 'umbriel', bump: 1.2 },
  titania: { th: 'ทิทาเนีย', en: 'Titania', of: 'uranus', r: 788.9, art: .25, orb: 4.1, col: '#c8beb4', mat: 'rock', tex: 'titania', bump: 1.2 },
  oberon: { th: 'โอเบอรอน', en: 'Oberon', of: 'uranus', r: 761.4, art: .24, orb: 4.9, col: '#b5aaa2', mat: 'rock', tex: 'oberon', bump: 1.2 },
  triton: { th: 'ไทรทัน', en: 'Triton', of: 'neptune', r: 1353.4, art: .3, orb: 3.7, col: '#e6d5cc', mat: 'rock', tex: 'triton', bump: .9, sat: .28, tint: [1.12, .97, .95] },
  charon: { th: 'แครอน', en: 'Charon', of: 'pluto', r: 606, art: .26, orb: 3.1, col: '#bdb4ac', mat: 'rock', tex: 'charon', bump: 1.2 },
  // ── ดาวหาง
  halley: { th: 'ดาวหางฮัลเลย์', en: '1P/Halley', r: 5.5, art: .12, col: '#a8d8ff', mat: 'comet', tail: 1, kind: 'ดาวหางคาบสั้น' },
  encke: { th: 'ดาวหางเองเคอ', en: '2P/Encke', r: 2.4, art: .1, col: '#bfe6d8', mat: 'comet', tail: .55, kind: 'ดาวหางคาบสั้น' },
  // ── ยานอวกาศ
  voyager1: { th: 'วอยเอเจอร์ 1', en: 'Voyager 1', r: .0019, art: .5, col: '#ffe2a8', mat: 'craft', kind: 'ยานอวกาศ' },
  voyager2: { th: 'วอยเอเจอร์ 2', en: 'Voyager 2', r: .0019, art: .5, col: '#ffe2a8', mat: 'craft', kind: 'ยานอวกาศ' },
  newhorizons: { th: 'นิวฮอไรซันส์', en: 'New Horizons', r: .0011, art: .45, col: '#ffe2a8', mat: 'craft', kind: 'ยานอวกาศ' },
};
for (const id in BODY) { const b = BODY[id]; b.id = id; b.moons = []; if (b.of) { b.kind = 'ดวงจันทร์บริวารของ' + BODY[b.of].th; } }
for (const id in BODY) if (BODY[id].of) BODY[BODY[id].of].moons.push(id);
const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const DWARFS = ['ceres', 'pluto', 'haumea', 'makemake', 'eris'];
const COMETS = ['halley', 'encke'], CRAFTS = ['voyager1', 'voyager2', 'newhorizons'];
const MOONS = Object.keys(BODY).filter(k => BODY[k].of);
// สองสถานที่ที่ไม่ใช่ดาวดวงเดียว
const PLACE = {
  belt: { id: 'belt', th: 'แถบดาวเคราะห์น้อย', en: 'Asteroid Belt', col: '#cdb497', kind: 'ระหว่างดาวอังคารกับดาวพฤหัสบดี', au: 2.72 },
  kuiper: { id: 'kuiper', th: 'แถบไคเปอร์', en: 'Kuiper Belt', col: '#a9bfe6', kind: 'เลยดาวเนปจูนออกไป', au: 43.5 },
};
const info = id => BODY[id] || PLACE[id];
// ลำดับบนไม้บรรทัดแสงด้านล่าง
const STOPS = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'belt', 'ceres', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'kuiper', 'haumea', 'makemake', 'eris', 'encke', 'halley', 'newhorizons', 'voyager2', 'voyager1'];

/* ระยะทางในภาพ: D(r) = 26·r^p   p = .46 (ย่อให้เห็นครบ) → 1 (สัดส่วนจริง) */
const UNIT = 26, P_ART = .46;
const mapDist = (r, p) => UNIT * r ** p;
const trueR = km => km / AU_KM * UNIT;
