/* ───────────── แผ่นฝุ่น วงโคจร แถบหิน ดาวหาง ยาน ───────────── */
const R0 = 6.1, R1 = 178, LR = Math.log(R1 / R0);
// อบลายฝุ่นลงบนพิกัดมุม × ลอการิทึมของรัศมี  R=ความสูง G=ความลาดตามแนวรัศมี B=ริ้วละเอียดที่ปูซ้ำได้ A=ความหนา
const DUST_BAKE = /* glsl */`
varying vec2 vUv;
float H(float a,float l){
  float s=a-l*1.05; vec2 d=vec2(cos(s),sin(s));
  vec3 w=n3(vec3(d*.24,l*.38)+.3).rga-.5,w2=n3(vec3(d*.58,l*1.2)+w*.3).rga-.5;
  vec3 p=vec3(d*.30,l*.80)+vec3(w.xy*.14,w.z*.30)+vec3(w2.xy*.04,w2.z*.07);
  float h1=n3(p).a,h2=n3(vec3(p.xy*1.7,p.z*3.7)+.37).a,h3=n3(vec3(p.xy*3.0,p.z*8.6)+.71).a,h4=n3(vec3(p.xy*5.2,p.z*17.)+.13).a;
  return h1*.46+h2*.26+h3*.17+h4*.11;
}
float F(float a,float v){ // ริ้วสั้น ๆ ปูซ้ำได้ทั้งสองแกน
  vec2 d=vec2(cos(a),sin(a)); vec3 q=vec3(d*.36,v*3.); q.z+=(n3(vec3(d*.36,v*1.)+.6).r-.5)*.07+(n3(vec3(d*.7,v*3.)+.1).r-.5)*.045;
  return n3(q).a*.38+n3(vec3(q.xy*2.2,q.z*2.)+.4).a*.35+n3(vec3(q.xy*5.,q.z*4.)+.8).a*.27; }
void main(){
  float a=vUv.x*6.2831853,l=vUv.y*${LR.toFixed(5)},e=.0055,h=H(a,l),g=(H(a,l+e)-H(a,l-e))/(2.*e);
  float s=a-l*1.05; vec2 d=vec2(cos(s),sin(s)); float k=.0018,f=(F(a,vUv.y+k)-F(a,vUv.y-k))/(2.*k);
  float m=n3(vec3(d*.21,l*.33)+.62).a;
  gl_FragColor=vec4(h,.5+g*.070,clamp(.5+f*.020,0.,1.),m);
}`;
const dustU = {
  tDust: { value: TEX_BLANK }, uTime, uPl: { value: Array.from({ length: 9 }, () => new THREE.Vector4()) }, uOp: { value: 1 }, uFront: { value: 0 }, uDim: { value: 1 }, uPulse: { value: new THREE.Vector2(0, 0) }, uSunR: { value: 6.4 }, uHole: { value: 1.5 }, uFoc: { value: new THREE.Vector4(0, 0, 0, 0) }, uClear: { value: 2 },
};
const dust = new THREE.Mesh((() => {
  const S = 256, Rr = 80, p = [], uv = [], ix = [];
  for (let j = 0; j <= Rr; j++) for (let i = 0; i <= S; i++) { const v = j / Rr, r = R0 * Math.exp(v * LR), a = i / S * TAU; p.push(r * Math.cos(a), 0, -r * Math.sin(a)); uv.push(i / S, v); }
  for (let j = 0; j < Rr; j++) for (let i = 0; i < S; i++) { const k = j * (S + 1) + i; ix.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
})(), new THREE.ShaderMaterial({
  uniforms: dustU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vP,vV; void main(){ vUv=uv; vP=position; vec4 w=modelMatrix*vec4(position,1.); vV=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
uniform sampler2D tDust; uniform vec4 uPl[9]; uniform float uTime,uOp,uFront,uDim,uSunR,uHole; uniform vec2 uPulse; uniform vec4 uFoc; uniform float uClear; varying vec2 vUv; varying vec3 vP,vV;
void main(){
  float r=length(vP.xz); vec2 P=vP.xz,rd=P/r;
  // ฝุ่นชั้นในหมุนเร็วกว่า ใช้สองจังหวะสลับกันเพื่อไม่ให้ลายยืดจนขาด
  float T=uTime/56.,f1=fract(T),f2=fract(T+.5),b=abs(f1*2.-1.),om=.34*pow(12./r,1.15);
  vec4 A=texture2D(tDust,vec2(vUv.x-om*(f1-.5)*.38,vUv.y)),B=texture2D(tDust,vec2(vUv.x+.37-om*(f2-.5)*.38,vUv.y)),D=mix(A,B,smoothstep(0.,1.,b));
  float h=D.r,g=(D.g-.5)*2.,sx=vUv.y*.30,ua=vUv.x-om*(f1-.5)*.38-sx,ub=vUv.x+.37-om*(f2-.5)*.38-sx,k=smoothstep(0.,1.,b);
  float fine=(mix(texture2D(tDust,vec2(ua*3.,vUv.y*3.)).b,texture2D(tDust,vec2(ub*3.,vUv.y*3.)).b,k)-.5)*1.5+(mix(texture2D(tDust,vec2(ua*9.,vUv.y*10.+.3)).b,texture2D(tDust,vec2(ub*9.,vUv.y*10.+.3)).b,k)-.5)*1.3;   // ริ้วละเอียดและเม็ดฝุ่นไหลไปด้วยกัน
  float den=smoothstep(.34,.66,h*.66+D.a*.40)*.62+.38; den*=.94+.14*fine;
  float relief=.80+g*.52+fine*.40+(h-.5)*1.25; relief=relief>.5?relief:.5*exp((relief-.5)*1.3);             // ด้านที่หันเข้าหาดวงอาทิตย์สว่าง เงาไม่ดำสนิท
  float E=1.12*pow(10./r,1.15)+.012*smoothstep(150.,30.,r);
  vec3 c=mix(vec3(1.,.74,.40),vec3(.90,.55,.29),smoothstep(8.,28.,r)); c=mix(c,vec3(.62,.41,.30),smoothstep(26.,60.,r)); c=mix(c,vec3(.30,.33,.50),smoothstep(56.,122.,r));
  c=mix(c,c*vec3(1.12,.93,.80),D.a); c*=mix(vec3(1.02,.80,.66),vec3(1.06,1.03,.96),smoothstep(.35,1.25,relief));
  float sh=0.,gap=1.;
  for(int i=0;i<9;i++){ vec4 q=uPl[i]; if(q.w<=0.) continue; float ql=length(q.xy); vec2 dr=q.xy/ql; float al=dot(P,dr),pe=abs(P.x*dr.y-P.y*dr.x),ex=al-ql;
    gap*=1.-(1.-smoothstep(q.z*1.05,q.z*2.5,distance(P,q.xy)))*.96;        // ดาวกวาดฝุ่นรอบตัว
    gap*=1.-.40*exp(-pow((r-ql)/(q.z*.9+.35),2.));                         // ร่องตามแนววงโคจร
    if(ex>-q.z*.2){ float w=q.z*mix(.96,1.04,clamp(ex/40.,0.,1.)),so=q.z*.10+max(ex,0.)*.030; float s=(1.-smoothstep(w-so,w+so,pe))*exp(-max(ex,0.)/(q.z*11.+9.))*smoothstep(-q.z*.2,q.z*.8,ex); sh=max(sh,s); } }
  vec3 V=normalize(vV); float ph=dot(vec3(rd.x,0.,rd.y),-V),hg=.55/pow(1.36-1.2*ph,1.5)*.62+.62;       // ฝุ่นย้อนแสงสว่างกว่า
  float graze=smoothstep(.0,.10,abs(V.y));
  float lit=smoothstep(uFront+2.,uFront-6.,r);
  vec3 o=c*E*relief*hg*(1.-sh*.93)*lit; o+=c*vec3(.62,.27,.15)*.11*(1.-lit)*relief*pow(14./max(r,9.),1.25);
  if(uPulse.y>0.){ float d=uPulse.x-r; o+=vec3(1.,.82,.55)*uPulse.y*(exp(-abs(d)*1.5)*1.1+step(0.,d)*exp(-d*.22)*.24)*(.5+relief*.6); }
  float a=den*gap*uOp*smoothstep(uSunR*.97,uSunR*uHole,r)*smoothstep(176.,96.,r)*mix(.25,1.,graze)*.94;
  if(uFoc.w>0.) a*=mix(1.,smoothstep(uFoc.w*1.6,uFoc.w*9.,distance(vP,uFoc.xyz)),.96);   // เปิดทางให้เห็นดาวที่กำลังดู
  a*=smoothstep(uClear*1.1,uClear*4.,length(vV));                                         // ฝุ่นที่จ่อหน้ากล้องจางไป ไม่บังดาวและไม่ขาดเป็นขอบแข็ง
  gl_FragColor=vec4(o*a*uDim,a);
}` }));
dust.renderOrder = 2; dust.frustumCulled = false; root.add(dust);

/* ── เส้นวงโคจร ── คำนวณตำแหน่งในเชดเดอร์ เริ่มจากตัวดาวแล้วจางไปตามทางที่ผ่านมา */
const W = v => new V3(v[0], v[2], -v[1]);           // สุริยวิถี → แกนของฉาก
const ORBN = 420;
const orbGeo = (() => { const t = [], ix = []; for (let i = 0; i <= ORBN; i++) { const k = i / ORBN, q = k ** 1.25; t.push(q, -1, 0, q, 1, 0); if (i < ORBN) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(ix); return g; })();
const uRes = { value: new THREE.Vector2(1, 1) }, uPx = { value: 1 };
const RIBBON = /* glsl */`
uniform vec2 uRes; uniform float uPx;
vec4 ribbon(vec3 a,vec3 b,float side,float w){ vec4 p=projectionMatrix*modelViewMatrix*vec4(a,1.),q=projectionMatrix*modelViewMatrix*vec4(b,1.); vec2 d=(q.xy/max(q.w,1e-4)-p.xy/max(p.w,1e-4))*uRes; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.); p.xy+=vec2(-d.y,d.x)/uRes*side*w*uPx*max(p.w,0.)*2.; return p; }`;
function makeOrbit(c, flat) {
  const u = { uP: { value: new V3() }, uQ: { value: new V3() }, uE: { value: 0 }, uE0: { value: 0 }, uExp, uFlat: flat, uRes, uPx, uC: { value: c }, uA: { value: .5 }, uW: { value: .8 }, uFront: dustU.uFront, uHi: { value: 0 } };
  const m = new THREE.Mesh(orbGeo, new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, ...ADD,
    vertexShader: RIBBON + /* glsl */`uniform vec3 uP,uQ; uniform float uE,uE0,uExp,uFlat,uW,uFront; varying float t,s,lt;
vec3 at(float k){ float E=uE0-k*6.28318531; vec3 p=uP*(cos(E)-uE)+uQ*sin(E); p.y*=uFlat; float r=length(p); return p*${UNIT}.*pow(r,uExp-1.); }
void main(){ t=position.x; s=position.y; vec3 a=at(t); lt=smoothstep(uFront+3.,uFront-3.,length(a)); gl_Position=ribbon(a,at(t+.0012),s,uW+1.); }`,
    fragmentShader: /* glsl */`uniform vec3 uC; uniform float uA,uW,uHi; varying float t,s,lt; void main(){ float e=smoothstep(1.,.25,abs(s)); float a=mix(1.,.16,pow(max(t,0.),.55)); gl_FragColor=vec4(uC*e*(a+uHi*(1.-t))*uA*lt,1.); }` }));
  m.renderOrder = 3; m.frustumCulled = false; root.add(m); return m;
}

/* ── หินและน้ำแข็งก้อนเล็ก ── แต่ละก้อนมีวงโคจรของตัวเอง */
const ORB_GLSL = /* glsl */`
attribute vec3 aP,aQ; attribute vec4 aK; uniform float uDays,uExp,uFlat;
vec3 where(){ float e=aK.x,M=mod(aK.y+aK.z*uDays,6.28318531),E=M+e*sin(M)*(1.+e*cos(M)); E-=(E-e*sin(E)-M)/(1.-e*cos(E)); E-=(E-e*sin(E)-M)/(1.-e*cos(E));
  vec3 p=aP*(cos(E)-e)+aQ*sin(E); p.y*=uFlat; return p*${UNIT}.*pow(length(p),uExp-1.); }`;
const uDays = { value: 0 }, uFlatS = { value: .55 };
const BELT_EPOCH = (1780963200000 - J2000) / DAY;
function orbitAttrs(rows) {                        // แถว {a,e,i,node,w,M(ณ epoch),s,k}
  const n = rows.length, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), K = new Float32Array(n * 4);
  rows.forEach((o, i) => { const p = planeVec(o, o.a, 0), q = planeVec(o, 0, o.a * Math.sqrt(1 - o.e * o.e)), nr = .9856076686 / o.a ** 1.5 * RAD; P.set([p[0], p[2], -p[1]], i * 3); Q.set([q[0], q[2], -q[1]], i * 3); K.set([o.e, ((o.M * RAD - nr * BELT_EPOCH) % TAU + TAU) % TAU, nr, o.s], i * 4); });
  return { P, Q, K, n };
}
const beltU = { uDays, uExp, uFlat: uFlatS, uTime, uSizeK: { value: 1 }, uFront: dustU.uFront, uA: { value: 1 }, uScale: { value: 1 }, uNoise };
function makeRocks(rows, tone = [[.30, .215, .150], [.17, .155, .150]], own = {}) {
  const ico = new THREE.IcosahedronGeometry(1, 2).attributes.position, rn = mulberry(5), seen = {}, pts = [], ix = [];   // รวมจุดซ้ำเพื่อให้ผิวเรียบต่อกัน
  for (let i = 0; i < ico.count; i++) { const x = ico.getX(i), y = ico.getY(i), z = ico.getZ(i), k = [x, y, z].map(v => v.toFixed(3)).join(); if (!(k in seen)) { const s = (.80 + rn() * .30) * (1 + .20 * Math.sin(x * 2.3 + 1) * Math.cos(z * 1.9)); seen[k] = pts.length / 3; pts.push(x * s * 1.22, y * s * .84, z * s); } ix.push(seen[k]); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g0.setIndex(ix); g0.computeVertexNormals();
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(ix); g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal);
  const A = orbitAttrs(rows); g.setAttribute('aP', new THREE.InstancedBufferAttribute(A.P, 3)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(A.Q, 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(A.K, 4)); g.instanceCount = A.n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...beltU, uRa: { value: new V3(...tone[0]) }, uRb: { value: new V3(...tone[1]) }, ...own }, vertexShader: ORB_GLSL + /* glsl */`uniform float uTime,uScale,uFront; varying vec3 vN,vL,vV,vO; varying float vS,vF;
void main(){ vec3 c=where(); float sd=fract(aK.y*7.13); float a=uTime*(.05+.25*sd)*(sd>.5?1.:-1.)+aK.y*9.; mat3 R=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a)); float t=sd*6.; R=R*mat3(1.,0.,0.,0.,cos(t),-sin(t),0.,sin(t),cos(t));
  vec3 q=position*vec3(1.,.7+.5*sd,.8+.4*fract(sd*5.)); vO=position+sd*9.; vN=R*normal; vec3 p=c+R*q*aK.w*uScale; vL=-normalize(c); vS=sd; vF=smoothstep(uFront+2.,uFront-2.,length(c)); vec4 w=modelMatrix*vec4(p,1.); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GL_NOISE + /* glsl */`varying vec3 vN,vL,vV,vO; varying float vS,vF; uniform float uA; uniform vec3 uRa,uRb; void main(){ vec3 N=normalize(normalize(vN)+(n3(vO*.9).rgb-.5)*.7); float d=max(dot(N,vL),0.); vec3 c=mix(uRa,uRb,vS)*(.6+.8*n3(vO*.5).a); float rim=pow(1.-max(dot(N,normalize(vV)),0.),3.)*max(dot(-normalize(vV),vL)*-1.,0.); gl_FragColor=vec4((c*d*1.55+c*.03)*vF*uA,1.); }` }));
  m.frustumCulled = false; root.add(m); return m;
}
function makeSpecks(rows, colA, colB, px, op, own = {}) {
  const A = orbitAttrs(rows), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A.n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(A.P, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(A.Q, 3)); g.setAttribute('aK', new THREE.BufferAttribute(A.K, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...beltU, uPx, uS: { value: px }, uCa: { value: col(colA) }, uCb: { value: col(colB) }, uO: { value: op }, ...own }, ...ADD,
    vertexShader: ORB_GLSL + /* glsl */`uniform float uPx,uS,uFront; varying float vS,vB; void main(){ vec3 c=where(); vS=fract(aK.y*5.7); vec4 v=modelViewMatrix*vec4(c,1.); float s=aK.w*uS*uPx*(60./max(-v.z,.5)); vB=min(1.,s/(1.1*uPx))*smoothstep(uFront+2.,uFront-2.,length(c))*smoothstep(.2,2.,-v.z); gl_PointSize=clamp(s,1.1*uPx,9.*uPx); gl_Position=projectionMatrix*v; }`,
    fragmentShader: /* glsl */`uniform vec3 uCa,uCb; uniform float uO,uA; varying float vS,vB; void main(){ vec2 d=gl_PointCoord-.5; float a=smoothstep(.5,.12,length(d)); gl_FragColor=vec4(mix(uCa,uCb,vS)*a*vB*uO*uA,1.); }` }));
  m.renderOrder = 4; m.frustumCulled = false; root.add(m); return m;
}
const belts = { rocks: null, fine: null, ice: null, iceFine: null, motes: null };
const KB = { n: .9856076686 / 43.5 ** 1.5, lon: 10, big: { value: 0 }, dim: { value: .34 }, px: { value: .5 } };   // กลุ่มก้อนน้ำแข็งใหญ่ที่จุดแวะชมแถบไคเปอร์ เคลื่อนไปพร้อมกัน
const moteU = { uDays: { value: 0 }, uO: { value: 0 }, uFlat: { value: 1 } };   // ละอองฝุ่นที่ล้อแสง เดินตามเวลาของตัวเองเพื่อไม่ให้กะพริบตอนเร่งเวลา
function buildBelts(csv) {
  const rows = csv.trim().split('\n').slice(1).map(l => { const q = l.split(','); return { k: q[0], a: +q[1], e: +q[2], i: +q[3], node: +q[4], w: +q[5], M: +q[6], H: +q[7] }; });
  const near = rows.filter(r => r.k !== 'k' && r.e < .75).map(r => ({ ...r, s: clamp(.12 * 10 ** (-(r.H - 6) * .07), .022, .12) * (r.k === 't' ? 1.4 : 1) }));
  const far = rows.filter(r => r.k === 'k' && r.e < .8).map(r => ({ ...r, s: clamp(2.6 * 10 ** (-(r.H - 3) * .09), .8, 3) }));
  belts.rocks = makeRocks(near); belts.ice = makeSpecks(far, '#cfe0ff', '#ffc9ae', .62, .8);
  const R = mulberry(77), fine = [], ice = [];         // เติมก้อนเล็กเชิงสถิติ เว้นช่องว่างเคิร์กวูด
  const gaps = [[2.065, .03], [2.502, .028], [2.825, .02], [2.958, .016], [3.279, .035]];
  while (fine.length < 9000) { const a = 2.08 + R() * 1.24, t = R(); if (gaps.some(([g, w]) => Math.abs(a - g) < w * (.6 + t))) continue; fine.push({ a, e: R() * .2, i: Math.abs(R() + R() - 1) * 16, node: R() * 360, w: R() * 360, M: R() * 360, s: .35 + R() * R() * .9 }); }
  while (ice.length < 5200) { const c = R(), a = c < .72 ? 41.5 + (R() + R()) * 3 : c < .86 ? 39.4 + R() * .4 : 36 + R() * 26; ice.push({ a, e: c < .72 ? R() * .09 : R() * .24, i: Math.abs(R() + R() - 1) * (c < .5 ? 7 : 26), node: R() * 360, w: R() * 360, M: R() * 360, s: .5 + R() * 1.1 }); }
  belts.fine = makeSpecks(fine, '#e8c79a', '#b99d86', .22, .85); belts.iceFine = makeSpecks(ice, '#9db8f0', '#e6c2b4', .5, .34, { uO: KB.dim, uS: KB.px });
  const big = []; while (big.length < 120) { const a = 43.5 + (R() + R() - 1) * 4.2, node = R() * 360, w = R() * 360, M = KB.lon + (R() + R() - 1) * 9 - node - w; big.push({ a, e: R() * .02, i: (R() + R() - 1) * 5, node, w, M, s: .09 + R() ** 4 * .74 }); }
  belts.big = makeRocks(big, [[.60, .66, .76], [.46, .27, .19]], { uScale: KB.big });
  const mote = []; while (mote.length < 5200) { const a = .32 * (34 / .32) ** (R() ** .85); mote.push({ a, e: R() * .05, i: (R() + R() - 1) * 4.2, node: R() * 360, w: R() * 360, M: R() * 360, s: (.35 + R() ** 5 * 2.6) * a ** -.18 }); }
  belts.motes = makeSpecks(mote, '#ffe3ae', '#ffb872', .46, 1, moteU);
}

/* ── ดาวหาง ── */
function buildComet(b) {
  const N = 3400, R = mulberry(b.id.length * 31), a = new Float32Array(N * 4), z = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) a.set([R(), (R() + R() + R()) / 1.5 - 1, (R() + R() + R()) / 1.5 - 1, R()], i * 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(z, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
  const u = b.cu = { uTime, uPx, uRes, uDir: { value: new V3(1, 0, 0) }, uVel: { value: new V3(0, 0, 1) }, uLen: { value: 1 }, uAct: { value: 0 }, uLit: { value: 0 } };
  b.tail3 = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, ...ADD,
    vertexShader: /* glsl */`attribute vec4 aR; uniform float uTime,uPx,uLen,uAct; uniform vec2 uRes; uniform vec3 uDir,uVel; varying vec3 c; void main(){
  float ion=step(aR.w,.36),s=fract(aR.x+uTime*mix(.018,.045,ion)); s=mix(s,s*s,.35); vec3 sd=normalize(cross(uDir,uVel)),up=normalize(cross(sd,uDir));
  float wd=mix(.018+.115*s,.006+.022*s,ion); vec3 p=uDir*uLen*s*mix(.86,1.35,ion)-uVel*uLen*.46*s*s*(1.-ion)+(sd*aR.y+up*aR.z*mix(1.7,1.,ion))*uLen*wd;
  p+=(sd*sin(s*19.-uTime*1.4)+up*cos(s*13.-uTime))*uLen*.007*s*ion;
  vec4 v=modelViewMatrix*vec4(p,1.); float f=pow(max(1.-s,0.),1.5)*smoothstep(0.,.03,s); float px=uLen*(.035+.15*s)*mix(1.,.45,ion)*projectionMatrix[1][1]*uRes.y*.5/max(-v.z,.1); gl_PointSize=clamp(px,1.,64.*uPx);
  c=mix(vec3(1.,.84,.62)*.115,vec3(.26,.56,1.)*.17,ion)*f*uAct*clamp(pow(5.*uPx/max(px,1.),1.15),.05,1.); gl_Position=projectionMatrix*v; }`,
    fragmentShader: /* glsl */`varying vec3 c; uniform float uLit; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*exp(-d*d*16.)*smoothstep(.5,.3,d)*uLit,1.); }` }));
  b.coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...u, uR: { value: 1 } }, ...ADD, vertexShader: /* glsl */`uniform float uR; varying vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=q*uR; gl_Position=projectionMatrix*c; }`, fragmentShader: /* glsl */`varying vec2 q; uniform float uAct,uLit; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4((vec3(.55,.92,.85)*.34*pow(max(1.-r,0.),2.4)+vec3(1.,.95,.85)*exp(-r*r*140.)*1.8)*(.12+uAct)*uLit,1.); }` }));
  b.nuc = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ uniforms: { uNoise, uSun: { value: new V3() }, uLit: u.uLit }, vertexShader: /* glsl */`uniform highp sampler3D uNoise; varying vec3 n,o; void main(){ float k=1.+(texture(uNoise,position*.2+.3).r-.5)*1.3; vec3 p=position*k*vec3(1.5,.8,.85); o=position; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader: GL_NOISE + /* glsl */`varying vec3 n,o; uniform vec3 uSun; uniform float uLit; void main(){ vec3 N=normalize(normalize(n)+(n3(o*1.3).rgb-.5)*.9); gl_FragColor=vec4(vec3(.16,.14,.13)*(max(dot(N,uSun),0.)*2.2+.05)*(.6+.9*n3(o).a)*uLit,1.); }` }));
  [b.tail3, b.coma].forEach(m => { m.frustumCulled = false; m.renderOrder = 7; }); b.nuc.frustumCulled = false; b.grp.add(b.tail3, b.coma, b.nuc);
}

/* ── ยานอวกาศ ── โมเดลย่อจากรูปทรงง่าย ๆ */
function buildCraft(b) {
  const uSun = b.csun = { value: new V3(1, 0, 0) }, uLit = b.clit = { value: 0 }, mk = (c, s) => new THREE.ShaderMaterial({ uniforms: { uSun, uLit, uC: { value: col(c) }, uS: { value: s } }, side: THREE.DoubleSide, vertexShader: /* glsl */`varying vec3 n,v; void main(){ vec4 w=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */`varying vec3 n,v; uniform vec3 uSun,uC; uniform float uS,uLit; void main(){ vec3 N=normalize(n),V=normalize(v); if(dot(N,V)<0.) N=-N; float d=max(dot(N,uSun),0.); vec3 H=normalize(uSun+V); gl_FragColor=vec4((uC*(d*1.05+.10+.10*max(dot(N,V),0.))*vec3(1.,.95,.88)+vec3(1.,.9,.75)*pow(max(dot(N,H),0.),30.)*uS)*uLit+uC*vec3(.13,.17,.25)*(.5+.5*max(dot(N,V),0.))*uLit,1.); }` });
  const white = mk('#e9e4da', .4), gold = mk('#b98a3c', 1.3), dark = mk('#5d5a58', .3), g = new THREE.Group(), nh = b.id === 'newhorizons';
  const add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
  const dish = []; for (let i = 0; i <= 18; i++) { const x = i / 18; dish.push(new THREE.Vector2(.04 + x * .96, x * x * .34)); }
  add(new THREE.LatheGeometry(dish, 48), white, [0, .1, 0]); add(new THREE.CylinderGeometry(.13, .2, .34, 20), white, [0, .5, 0]); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; add(new THREE.CylinderGeometry(.012, .012, .72, 5), dark, [Math.cos(a) * .36, .42, Math.sin(a) * .36], [Math.sin(a) * .75, 0, -Math.cos(a) * .75].map(v => -v)); }
  if (nh) { add(new THREE.CylinderGeometry(.72, .72, .34, 3), gold, [0, -.1, 0]); add(new THREE.CylinderGeometry(.13, .13, .75, 12), dark, [1.05, -.1, 0], [0, 0, Math.PI / 2]); }
  else {
    add(new THREE.CylinderGeometry(.46, .46, .26, 10), gold, [0, -.06, 0]); add(new THREE.CylinderGeometry(.018, .018, 1.5, 6), dark, [-1.1, -.05, 0], [0, 0, Math.PI / 2]); for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(.1, .1, .3, 12), dark, [-1.1 - k * .33, -.05, 0], [0, 0, Math.PI / 2]);
    add(new THREE.CylinderGeometry(.018, .018, 1.3, 6), dark, [1, 0, 0], [0, 0, Math.PI / 2]); add(new THREE.BoxGeometry(.3, .28, .24), white, [1.65, .06, 0]); add(new THREE.CylinderGeometry(.06, .06, .3, 12), dark, [1.72, .1, .22], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(.012, .012, 5.2, 5), white, [.7, -.5, 2.4], [Math.PI / 2 - .12, 0, .2]); add(new THREE.CylinderGeometry(.006, .006, 3.4, 4), dark, [-.8, -.9, -1.1], [.9, 0, .8]); add(new THREE.CylinderGeometry(.006, .006, 3.4, 4), dark, [.8, -.9, -1.1], [.9, 0, -.8]);
    const rec = add(new THREE.CylinderGeometry(.17, .17, .02, 32), mk('#e0b04a', 2.2), [.2, -.06, .44], [Math.PI / 2 - .32, 0, 0]); rec.rotation.order = 'YXZ'; rec.rotation.y = .31;
  }
  g.traverse(o => o.frustumCulled = false); b.model = g; b.grp.add(g);
}
const paths = {};                                   // เส้นทางจริงของยาน
function buildPaths(json) {
  for (const id of CRAFTS) {
    const raw = json[id], pts = [], p = [], q = [], k = [], ix = []; b_path(id, raw);
    for (let i = 0; i < raw.length - 1; i++) {             // แทรกจุดให้โค้งเนียนตอนย่อระยะ
      const a = raw[Math.max(i - 1, 0)], b = raw[i], c = raw[i + 1], d = raw[Math.min(i + 2, raw.length - 1)], M = 8;
      for (let j = 0; j < M; j++) { const u = j / M, h = c[0] - b[0], f = [b[0] + h * u]; for (let x = 1; x < 4; x++) { const m0 = (c[x] - a[x]) / Math.max(c[0] - a[0], 1e-6) * h, m1 = (d[x] - b[x]) / Math.max(d[0] - b[0], 1e-6) * h, u2 = u * u, u3 = u2 * u; f.push((2 * u3 - 3 * u2 + 1) * b[x] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[x] + (u3 - u2) * m1); } pts.push(f); }
    }
    pts.push(raw[raw.length - 1]); const n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[Math.min(i + 1, n - 1)], c = pts[Math.max(i - 1, 0)], nx = i < n - 1 ? b : [0, 2 * a[1] - c[1], 2 * a[2] - c[2], 2 * a[3] - c[3]]; for (const s of [-1, 1]) { p.push(a[1], a[3], -a[2]); q.push(nx[1], nx[3], -nx[2]); k.push(a[0], s); } if (i < n - 1) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uExp, uRes, uPx, uDays, uC: { value: col('#ffd9a0') }, uA: { value: 0 } }, side: THREE.DoubleSide, ...ADD, vertexShader: RIBBON + /* glsl */`attribute vec3 aN; attribute vec2 aK; uniform float uExp; varying float s,d; vec3 m(vec3 p){ return p*${UNIT}.*pow(max(length(p),1e-3),uExp-1.); } void main(){ s=aK.y; d=aK.x; gl_Position=ribbon(m(position),m(aN),s,1.5); }`, fragmentShader: /* glsl */`uniform vec3 uC; uniform float uA,uDays; varying float s,d; void main(){ if(d>uDays) discard; gl_FragColor=vec4(uC*uA*smoothstep(1.,.2,abs(s)),1.); }` }));
    m.frustumCulled = false; m.renderOrder = 3; root.add(m); paths[id].mesh = m;
  }
}
const b_path = (id, pts) => { paths[id] = { pts }; };
function craftAt(id, ms) {                          // ตำแหน่งยาน (AU) หรือ null ถ้ายังไม่ปล่อย
  const P = paths[id]?.pts, d = (ms - J2000) / DAY; if (!P || d < P[0][0]) return null;
  let i = P.findIndex(q => q[0] > d); if (i < 0) i = P.length - 1; const a = P[i - 1], b = P[i], t = (d - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map(k => lerp(a[k], b[k], t));
}
for (const id of COMETS) buildComet(BODY[id]);
for (const id of CRAFTS) buildCraft(BODY[id]);
for (const id of [...PLANETS, ...DWARFS, ...COMETS]) { const b = BODY[id]; b.flat = { value: 1 }; b.orbit = makeOrbit(b.accent, b.flat); }

/* ── วงแสงตอนปล่อยแสงจากดวงอาทิตย์ ── */
const wave = new THREE.Mesh(ringGeo(.72, 1.04, 200), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 } }, side: THREE.DoubleSide, ...ADD, vertexShader: /* glsl */`varying float r; void main(){ r=length(position.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: /* glsl */`varying float r; uniform float uA; void main(){ float d=1.-r; float a=smoothstep(-.012,0.,d)*exp(-max(d,0.)*60.)*1.6+step(0.,d)*exp(-d*13.)*.22; gl_FragColor=vec4(vec3(1.,.82,.55)*a*uA,1.); }` }));
wave.renderOrder = 4; wave.visible = false; wave.frustumCulled = false; root.add(wave);
