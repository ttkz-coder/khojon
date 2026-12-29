/* ───────────── แกนกราฟิก: ตัววาด สัญญาณรบกวน และการเรืองแสง ───────────── */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // ขั้นสุดท้ายแปลงสีเอง
const GLX = renderer.getContext();
const FLOAT_OK = !!(GLX.getExtension('EXT_color_buffer_float') || GLX.getExtension('EXT_color_buffer_half_float'));
const HDR = FLOAT_OK ? THREE.HalfFloatType : THREE.UnsignedByteType;
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const TIER = [{ dpr: 2.2, s: 4, px: 4.6e6 }, { dpr: 1.75, s: 4, px: 3.2e6 }, { dpr: 1.35, s: 2, px: 2.2e6 }, { dpr: 1, s: 0, px: 1.5e6 }, { dpr: .75, s: 0, px: .9e6 }];   // ความคมสูงสุด การลบรอยหยัก และจำนวนพิกเซลรวม
const MSAA = FLOAT_OK ? Math.max(0, ...(GLX.getInternalformatParameter(GLX.RENDERBUFFER, GLX.RGBA16F, GLX.SAMPLES) || [])) : 0;   // บางเครื่องรองรับน้อยกว่า 4
const Q = { i: store.get('q', 'auto') === 'low' ? 3 : 0, mode: store.get('q', 'auto'), acc: 0, buf: [], hold: 2, tried: 0, from: 0, lock: 0 };
const V3 = THREE.Vector3;
const col = h => { const c = new THREE.Color(h); return new V3(c.r, c.g, c.b); };   // sRGB → เชิงเส้น

/* เนื้อสัญญาณรบกวน 3 มิติแบบต่อกันได้ไร้รอย ใช้ทั้งดวงอาทิตย์ เมฆ และฝุ่น
   R = Perlin หยาบ  G = Perlin ละเอียด  B = เซลล์ (Worley)  A = ผสมหลายชั้น */
function makeNoise(n = 64) {
  const data = new Uint8Array(n * n * n * 4), rnd = mulberry(20261228);
  const perm = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = rnd() * (i + 1) | 0;[perm[i], perm[j]] = [perm[j], perm[i]]; }
  const P = new Uint8Array(1024); for (let i = 0; i < 1024; i++) P[i] = perm[i & 255];
  const G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]];
  const F = t => t * t * t * (t * (t * 6 - 15) + 10);
  function perlin(per, seed) {                     // เติมทั้งก้อนในครั้งเดียว
    const out = new Float32Array(n * n * n), s = per / n, idx = new Uint8Array(n), nx = new Uint8Array(n), fr = new Float32Array(n), fd = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * s, c = Math.floor(x); idx[i] = c % per; nx[i] = (c + 1) % per; fr[i] = x - c; fd[i] = F(x - c); }
    const h = (x, y, z) => G[P[P[P[x + seed] + y] + z] & 15];
    let k = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) {
      const Y = idx[y], Y1 = nx[y], Z = idx[z], Z1 = nx[z], fy = fr[y], fz = fr[z], v = fd[y], w = fd[z];
      let last = -1, a, b, c, d, e, f, g, i2;
      for (let x = 0; x < n; x++, k++) {
        const X = idx[x], X1 = nx[x], fx = fr[x], u = fd[x];
        if (X !== last) { a = h(X, Y, Z); b = h(X1, Y, Z); c = h(X, Y1, Z); d = h(X1, Y1, Z); e = h(X, Y, Z1); f = h(X1, Y, Z1); g = h(X, Y1, Z1); i2 = h(X1, Y1, Z1); last = X; }
        const D = (q, px, py, pz) => q[0] * px + q[1] * py + q[2] * pz;
        const x1 = lerp(D(a, fx, fy, fz), D(b, fx - 1, fy, fz), u), x2 = lerp(D(c, fx, fy - 1, fz), D(d, fx - 1, fy - 1, fz), u);
        const x3 = lerp(D(e, fx, fy, fz - 1), D(f, fx - 1, fy, fz - 1), u), x4 = lerp(D(g, fx, fy - 1, fz - 1), D(i2, fx - 1, fy - 1, fz - 1), u);
        out[k] = lerp(lerp(x1, x2, v), lerp(x3, x4, v), w);
      }
    }
    return out;
  }
  const a = perlin(4, 0), b = perlin(8, 101), c = perlin(16, 211), a2 = perlin(4, 307);
  const cells = 8, pts = new Float32Array(cells ** 3 * 3); for (let i = 0; i < pts.length; i++) pts[i] = rnd();
  let k = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    const px = x / n * cells, py = y / n * cells, pz = z / n * cells, cx = px | 0, cy = py | 0, cz = pz | 0; let m = 9;
    for (let dz = -1; dz < 2; dz++) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      const q = (((cz + dz + cells) % cells) * cells + (cy + dy + cells) % cells) * cells + (cx + dx + cells) % cells;
      const ex = cx + dx + pts[q * 3] - px, ey = cy + dy + pts[q * 3 + 1] - py, ez = cz + dz + pts[q * 3 + 2] - pz, d = ex * ex + ey * ey + ez * ez; if (d < m) m = d;
    }
    const o = k * 4, C = v => clamp(Math.round(127.5 + v * 127.5), 0, 255);
    data[o] = C(a[k] * 1.15); data[o + 1] = C(b[k] * 1.15); data[o + 2] = clamp(Math.round((1 - Math.sqrt(m)) * 255), 0, 255); data[o + 3] = C((a2[k] * .62 + b[k] * .34 + c[k] * .2) * 1.15);
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 4; t.needsUpdate = true;
  return t;
}
const uNoise = { value: null }, uTime = { value: 0 }, uExp = { value: P_ART };
const GL_NOISE = /* glsl */`
uniform highp sampler3D uNoise;
vec4 n3(vec3 p){ return texture(uNoise,p); }
float fb(vec3 p){ return n3(p).a*.62+n3(p*2.7+.31).a*.27+n3(p*6.9+.77).a*.11; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
`;

/* วาดเต็มจอ ใช้กับการอบเนื้อภาพและการเรืองแสง */
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false;
const fsScene = new THREE.Scene(); fsScene.add(fsMesh);
const FSV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const fsMat = (frag, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
function blit(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
function bake(frag, w, h, { mip = true, wrap = true, uniforms = {} } = {}) {   // อบเชดเดอร์เป็นเนื้อภาพครั้งเดียว
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; rt.texture.anisotropy = ANISO;
  const m = fsMat(GL_NOISE + frag, { uNoise, ...uniforms }); blit(m, rt); m.dispose(); renderer.setRenderTarget(null);
  return rt.texture;
}

/* ── ลำดับภาพสุดท้าย: ฉาก HDR → เรืองแสง → แปลงโทน ── */
const post = { w: 0, h: 0, main: null, mips: [], levels: 5 };
const mDown = fsMat(/* glsl */`
uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
vec3 s(float x,float y){ return min(texture2D(t,vUv+vec2(x,y)*px).rgb,vec3(24.)); }
float w(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))*first); }
void main(){
  vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
  vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25;
  float w0=.5*w(q0),w1=.125*w(q1),w2=.125*w(q2),w3=.125*w(q3),w4=.125*w(q4);
  vec3 r=(q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4);
  if(first>.5){ float L=max(r.r,max(r.g,r.b)); r*=smoothstep(.55,1.9,L); }
  gl_FragColor=vec4(r,1.);
}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
const mUp = fsMat(/* glsl */`
uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
void main(){ vec3 r=s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.); gl_FragColor=vec4(r/16.*k,1.); }`,
  { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
const mFinal = fsMat(/* glsl */`
uniform sampler2D t,b; uniform float uT,uBloom,uExpo,uFade,uAspect,uVig; uniform vec4 uSun; varying vec2 vUv;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 tone(vec3 x){ // โค้งฟิล์มที่ยังรักษาสีไว้
  x*=uExpo; float L=max(x.r,max(x.g,x.b)); vec3 a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
  float m=(L*(2.51*L+.03))/(L*(2.43*L+.59)+.14); vec3 c=x/max(L,1e-5)*m; return clamp(mix(c,a,.55),0.,1.);
}
void main(){
  vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*uBloom;
  if(uSun.z>.001){ // แสงแฟลร์บาง ๆ เมื่อดวงอาทิตย์อยู่ในภาพ
    vec2 d=(vUv-uSun.xy)*vec2(uAspect,1.); float r=length(d);
    c+=uSun.z*vec3(1.,.78,.5)*.05*exp(-r*2.6);
    c+=uSun.z*vec3(1.,.7,.42)*.035*exp(-abs(d.y)*70.)*exp(-abs(d.x)*2.4);
  }
  vec2 v=vUv-.5; c*=1.-uVig*smoothstep(.25,.95,dot(v,v)*2.2);
  c=tone(c)*uFade;
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  float n=h(gl_FragCoord.xy+fract(uT)*61.); c+=(n-.5)*(.012+.004*(1.-c.g));
  gl_FragColor=vec4(c,1.);
}`, { t: { value: null }, b: { value: null }, uT: uTime, uBloom: { value: .5 }, uExpo: { value: 1 }, uFade: { value: 0 }, uAspect: { value: 1 }, uVig: { value: .55 }, uSun: { value: new THREE.Vector4() } });

function sizeTargets(w, h, samples) {
  post.main?.dispose(); post.mips.forEach(r => r.dispose()); post.mips = [];
  post.w = w; post.h = h;
  post.main = new THREE.WebGLRenderTarget(w, h, { type: HDR, samples: Math.min(samples, MSAA), depthBuffer: true });
  let a = w, b = h;
  for (let i = 0; i < post.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); post.mips.push(new THREE.WebGLRenderTarget(a, b, { type: HDR, depthBuffer: false })); }
  mFinal.uniforms.uAspect.value = w / h;
}
function present(target = null) {
  let src = post.main;
  for (let i = 0; i < post.mips.length; i++) { const d = post.mips[i], u = mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; blit(mDown, d); src = d; }
  for (let i = post.mips.length - 1; i > 0; i--) { const s = post.mips[i], u = mUp.uniforms; u.t.value = s.texture; u.px.value.set(1 / s.width, 1 / s.height); u.k.value = .92; blit(mUp, post.mips[i - 1]); }
  mFinal.uniforms.t.value = post.main.texture; mFinal.uniforms.b.value = post.mips[0].texture;
  blit(mFinal, target);
}

/* ── โหลดแผนที่พื้นผิว ── ไฟล์อยู่ข้างหน้าเว็บนี้ ใน tex/ */
const loads = { got: 0, need: 0, on: null };
async function grab(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body || !onBytes) return r.blob();
  const rd = r.body.getReader(), parts = []; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); onBytes(value.length); }
  return new Blob(parts, { type: url.endsWith('.webp') ? 'image/webp' : 'text/plain' });
}
const texCache = {};
async function decode(blob) {
  if (self.createImageBitmap) try { return await createImageBitmap(blob); } catch { /* ใช้ทางสำรอง */ }
  const im = new Image(), u = URL.createObjectURL(blob); im.src = u; await im.decode(); URL.revokeObjectURL(u); return im;
}
function loadTex(name, { srgb = true, one = false, onBytes } = {}) {
  return texCache[name] ??= (async () => {
    const blob = await grab(`tex/${name}.webp`, onBytes);
    const img = await decode(blob), t = new THREE.Texture(img);
    t.flipY = false;                               // แถวแรกของภาพคือขั้วเหนือ กลับแกนในเชดเดอร์แทน
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (one) t.format = THREE.RedFormat;
    t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO; t.generateMipmaps = true; t.needsUpdate = true;
    renderer.initTexture(t); img.close?.();
    return t;
  })().catch(e => { delete texCache[name]; throw e; });
}
async function loadStrip(name) {                   // แถบวงแหวน: อ่านทีละพิกเซลเพื่อเก็บค่าโปร่งใสให้ตรง
  const img = await decode(await grab(`tex/${name}.webp`)), c = document.createElement('canvas'); c.width = img.width; c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return strip(g.getImageData(0, 0, c.width, 1).data, c.width);
}
function strip(px, w) {
  const t = new THREE.DataTexture(new Uint8Array(px), w, 1); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = ANISO; t.needsUpdate = true; return t;
}
const dot = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const TEX_BLANK = dot(0, 0, 0);
