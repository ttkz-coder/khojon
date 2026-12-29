/* ───────────── ท้องฟ้าไกล: ดาวฤกษ์จริง ทางช้างเผือก กลุ่มดาว ───────────── */
const sky = new THREE.Scene(), skyCam = new THREE.PerspectiveCamera(42, 1, .1, 10);
const eqDir = (ra, dec) => W(raDecVec(ra, dec));
const skyU = { uMw: { value: 1 }, uStar: { value: 1 } };
// ทางช้างเผือก: อบเป็นแผนที่ในพิกัดดาราจักร
const MW_BAKE = /* glsl */`
varying vec2 vUv;
void main(){
  float l=(vUv.x-.5)*6.2831853,b=(vUv.y-.5)*3.1415927; vec3 p=vec3(cos(b)*cos(l),sin(b),cos(b)*sin(l));
  vec3 w=n3(p*.55+.2).rga-.5; vec3 q=p+w*.22;
  float c1=fb(q*.9),c2=fb(q*2.3+.4),c3=n3(q*7.).a;
  float cen=exp(-l*l*1.1),wd=mix(.105,.22,cen); float bb=b+(n3(vec3(l*.12,.3,.6)).a-.5)*.10;
  float band=exp(-pow(bb/wd,2.)),core=exp(-(l*l/.18+bb*bb/.035)),halo=exp(-abs(bb)*2.6);
  float cl=pow(clamp(c1*.65+c2*.45+c3*.12-.16,0.,1.),1.7)*1.6;
  float rift=smoothstep(.10,.0,abs(bb-.012+(c2-.5)*.10))*smoothstep(.44,.60,c1*.55+c2*.55+.06*cen)*smoothstep(2.4,.6,abs(l));
  float fil=smoothstep(.52,.70,fb(q*3.1+.9))*band*.55;
  float I=(band*(.22+cl*.95)+core*.85)*(1.-rift*.88)*(1.-fil)+halo*.055*(.5+c1);
  vec3 k=mix(vec3(.62,.74,1.),vec3(1.,.84,.64),clamp(cen*.75+core*.5,0.,1.)); k=mix(k,vec3(1.,.55,.52),smoothstep(.66,.80,c2)*band*.35);
  gl_FragColor=vec4(sqrt(clamp(k*I*.62,0.,1.)),1.);
}`;
const mwMesh = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 32), new THREE.ShaderMaterial({
  uniforms: { t: { value: TEX_BLANK }, uK: skyU.uMw, uG: { value: new THREE.Matrix3() } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: /* glsl */`varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`uniform sampler2D t; uniform float uK; uniform mat3 uG; varying vec3 d; void main(){ vec3 g=uG*normalize(d); vec2 u=vec2(atan(g.y,g.x)/6.2831853+.5,asin(clamp(g.z,-1.,1.))/3.1415927+.5); vec2 dx=dFdx(u),dy=dFdy(u); dx.x-=floor(dx.x+.5); dy.x-=floor(dy.x+.5); vec3 c=textureGrad(t,u,dx,dy).rgb; c*=c; gl_FragColor=vec4((c*.125+vec3(.0009,.0011,.0021))*uK,1.); }` }));
{ const X = eqDir(266.405, -28.936), Z = eqDir(192.8595, 27.1283), Y = new V3().crossVectors(Z, X).normalize(); mwMesh.material.uniforms.uG.value.set(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z); sky.userData = { X, Y, Z }; }
mwMesh.renderOrder = -10; sky.add(mwMesh);
function bvColor(bv) {                              // ดัชนีสี B−V → สีจริงของดาว (โดยประมาณ)
  const T = 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62)), t = T / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.7 * (t - 60) ** -.1332; g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -.0755; b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  return [r, g, b].map(v => (clamp(v, 0, 255) / 255) ** 2.2);
}
function buildStars(csv) {
  const rows = csv ? csv.trim().split('\n').slice(1).map(l => l.split(',').map(Number)) : [], R = mulberry(99), { X, Y, Z } = sky.userData;
  const n = rows.length, extra = n ? 9000 : 13000, p = new Float32Array((n + extra) * 3), c = new Float32Array((n + extra) * 4); const v = new V3();
  rows.forEach(([ra, dec, m, bv], i) => { v.copy(eqDir(ra, dec)); p.set([v.x, v.y, v.z], i * 3); c.set([...bvColor(bv), m], i * 4); });
  for (let k = 0; k < extra; k++) {                 // ดาวจางกว่าที่ตาเห็น กระจุกตามแนวทางช้างเผือก
    const l = R() * TAU, b = R() < .62 ? (R() + R() + R() - 1.5) * .34 : Math.asin(R() * 2 - 1), cb = Math.cos(b);
    v.set(0, 0, 0).addScaledVector(X, cb * Math.cos(l)).addScaledVector(Y, cb * Math.sin(l)).addScaledVector(Z, Math.sin(b));
    const i = n + k; p.set([v.x, v.y, v.z], i * 3); c.set([...bvColor(R() * R() * 1.7 - .1), n ? 6 + R() * 2.1 : R() ** .4 * 7.5], i * 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uPx, uTime, uK: skyU.uStar }, ...ADD, depthTest: false,
    vertexShader: /* glsl */`attribute vec4 aC; uniform float uPx,uTime,uK; varying vec3 c; varying float s; void main(){ float f=pow(10.,-.4*(aC.w-2.2)); float tw=1.+.10*sin(uTime*(1.1+fract(aC.w*77.)*2.4)+aC.w*91.); float I=pow(f,.62)*1.05*tw; float z=1.25+clamp(pow(f,.36)*1.55,0.,5.2); gl_PointSize=max(z*uPx,1.6); s=z; c=mix(vec3(1.),aC.rgb,.8)*I*uK*min(1.,.55+.45*uPx); gl_Position=projectionMatrix*modelViewMatrix*vec4(position*4.,1.); }`,
    fragmentShader: /* glsl */`varying vec3 c; varying float s; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.2)*1.15+exp(-d*d*26.)*step(2.4,s)*1.6; gl_FragColor=vec4(c*a*smoothstep(1.,.72,d),1.); }` }));
  m.frustumCulled = false; sky.add(m); sky.userData.stars = m;
}
const CONST_TH = { Ari: 'แกะ', Tau: 'วัว', Gem: 'คนคู่', Cnc: 'ปู', Leo: 'สิงโต', Vir: 'หญิงสาว', Lib: 'คันชั่ง', Sco: 'แมงป่อง', Sgr: 'คนยิงธนู', Cap: 'แพะทะเล', Aqr: 'คนแบกหม้อน้ำ', Psc: 'ปลา', Oph: 'คนแบกงู', Ori: 'นายพราน', UMa: 'หมีใหญ่', UMi: 'หมีเล็ก', Cas: 'ค้างคาว', Cru: 'กางเขนใต้', Cyg: 'หงส์', Lyr: 'พิณ', Aql: 'นกอินทรี', CMa: 'สุนัขใหญ่', Peg: 'ม้าบิน', And: 'เจ้าหญิงแอนโดรเมดา', Cen: 'คนครึ่งม้า', Per: 'เพอร์ซิอุส', Boo: 'คนเลี้ยงสัตว์', Her: 'เฮอร์คิวลีส', Aur: 'สารถี', Car: 'กระดูกงูเรือ' };
const ZOD = new Set(['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Sgr', 'Cap', 'Aqr', 'Psc', 'Oph']);
const figs = { grp: new THREE.Group(), names: [], a: { value: 0 } }; figs.grp.visible = false; sky.add(figs.grp);
function buildFigures(json) {
  const p = [], z = [];
  for (const k in json) {
    const c = new V3(); let n = 0; const zod = ZOD.has(k) ? 1 : 0;
    for (const line of json[k]) for (let i = 0; i < line.length; i++) { const v = eqDir(...line[i]); c.add(v); n++; if (i) { const u = eqDir(...line[i - 1]); p.push(u.x * 4, u.y * 4, u.z * 4, v.x * 4, v.y * 4, v.z * 4); z.push(zod, zod); } }
    if (n && CONST_TH[k]) figs.names.push({ k, th: CONST_TH[k], dir: c.normalize(), zod });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aZ', new THREE.Float32BufferAttribute(z, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: { uA: figs.a }, ...ADD, depthTest: false, vertexShader: 'attribute float aZ; varying float z; void main(){ z=aZ; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uA; varying float z; void main(){ gl_FragColor=vec4(mix(vec3(.20,.28,.44),vec3(.62,.50,.30),z)*uA,1.); }' }));
  m.frustumCulled = false; figs.grp.add(m);
}
