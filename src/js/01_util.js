/* ───────────── เครื่องมือเล็ก ๆ ที่ใช้ทั้งหน้า ───────────── */
const TAU = Math.PI * 2, RAD = Math.PI / 180, DEG = 180 / Math.PI;
const AU_KM = 149597870.7;          // 1 หน่วยดาราศาสตร์ (กม.)
const LIGHT_AU = 499.004784;        // วินาทีที่แสงใช้ต่อ 1 AU
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAY = 864e5;

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const easeOut = t => 1 - (1 - t) ** 3;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrap180 = d => ((d + 180) % 360 + 360) % 360 - 180;
const wrap360 = d => (d % 360 + 360) % 360;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const MOUSE = matchMedia('(hover:hover) and (pointer:fine)').matches, TAP = MOUSE ? 'คลิก' : 'แตะ', HOWTO = MOUSE ? 'คลิกดาวเพื่อบินไปหา ลากเพื่อหมุน เลื่อนล้อเมาส์เพื่อซูม' : 'แตะดาวเพื่อบินไปหา ลากเพื่อหมุน หนีบนิ้วเพื่อซูม';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {                      // จำค่าเล็ก ๆ ไว้ในเบราว์เซอร์นี้เท่านั้น
  get(k, d) { try { const v = localStorage.getItem('khojon.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('khojon.' + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว */ } },
};
function mulberry(a) {               // ตัวสุ่มที่ให้ผลเดิมทุกครั้ง
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MONTHF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const two = n => String(n).padStart(2, '0');
const thDate = (ms, full) => { const d = new Date(ms); return `${d.getDate()} ${(full ? MONTHF : MONTH)[d.getMonth()]} ${d.getFullYear() + 543}`; };
const thTime = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
const num = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function numAuto(n) { const a = Math.abs(n); return num(n, a >= 100 ? 0 : a >= 10 ? 1 : 2); }
function thDur(s) {                  // วินาที → ข้อความไทยสั้น ๆ
  s = Math.round(s);
  if (s < 60) return `${s} วินาที`;
  const m = Math.floor(s / 60);
  if (m < 60) { const r = s % 60; return `${m} นาที${r ? ` ${r} วินาที` : ''}`; }
  const h = Math.floor(m / 60);
  if (h < 48) { const r = m % 60; return `${h} ชม.${r ? ` ${r} นาที` : ''}`; }
  return `${num(h / 24, 1)} วัน`;
}
