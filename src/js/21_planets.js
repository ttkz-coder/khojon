/* ───────────── ดาวเคราะห์และบริวาร ───────────── */
const PV = /* glsl */`
uniform vec3 uInvS; varying vec2 vUv; varying vec3 vN,vP,vO,vV;
#ifdef LUMP
uniform highp sampler3D uNoise; uniform float uLump;
vec3 lump(vec3 p){ return p*(1.+uLump*(texture(uNoise,p*.21+.4).r*2.-1.)*2.2+uLump*.5*(texture(uNoise,p*.5).g*2.-1.)); }
#endif
void main(){
  vUv=vec2(uv.x,1.-uv.y); vec3 p=position,n=normal;
#ifdef LUMP
  vec3 a=normalize(abs(p.y)<.9?cross(p,vec3(0.,1.,0.)):cross(p,vec3(1.,0.,0.))),b=cross(p,a); vec3 q=lump(p);
  n=normalize(cross(lump(normalize(p+a*.02))-q,lump(normalize(p+b*.02))-q)); if(dot(n,p)<0.) n=-n; p=q;
#endif
  vO=position; vec4 w=modelMatrix*vec4(p,1.); vP=mat3(modelMatrix)*p; vV=cameraPosition-w.xyz;
  vN=normalize(mat3(modelMatrix)*(n*uInvS)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const PF = GL_NOISE + CUT_GLSL + /* glsl */`
varying vec2 vUv; varying vec3 vN,vP,vO,vV;
uniform sampler2D tMap,tCloud,tNight,tTopo,tRing;
uniform vec3 uSun,uPole,uTint,uAir,uIceA,uIceB,uPingC; uniform vec4 uOcc[4]; uniform vec3 uRing;
uniform float uTime,uI,uLit,uAmb,uBump,uSat,uGain,uFlow,uSurf,uAirK,uPing,uNear,uSunAng,uHas,uCloudU;
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
float shade(vec3 P,vec3 L){ // เงาที่ดาวดวงอื่นทอดลงมา
  float s=1.; for(int i=0;i<4;i++){ float r=uOcc[i].w; if(r<=0.) continue; vec3 D=uOcc[i].xyz-P; float al=dot(D,L); if(al<=0.) continue; float d=length(D-L*al),pen=al*uSunAng+r*.06; s*=mix(1.,smoothstep(max(r-pen,0.),r+pen,d),clamp(r/pen,0.,1.)*.97); }
  return s;
}
float ringShade(vec3 P,vec3 L){
  if(uRing.z<=0.) return 1.; float d=dot(L,uPole); if(abs(d)<1e-4) return 1.; float t=-dot(P,uPole)/d; if(t<0.) return 1.;
  float u=(length(P+L*t)-uRing.x)/(uRing.y-uRing.x); if(u<0.||u>1.) return 1.; return 1.-texture2D(tRing,vec2(u,.5)).a*uRing.z;
}
vec3 bump(sampler2D t,vec2 uv,vec3 N,float k){ // นูนต่ำจากความสว่างของแผนที่
  vec2 e=1./vec2(textureSize(t,0)); vec3 T=normalize(cross(uPole,N)),B=cross(N,T); float c=max(.12,sqrt(1.-pow(dot(N,uPole),2.)));
  float h=lum(texture2D(t,uv).rgb),x=lum(texture2D(t,uv+vec2(e.x,0.)).rgb),y=lum(texture2D(t,uv-vec2(0.,e.y)).rgb);
  return normalize(N-k*((x-h)/c*T+(y-h)*B));
}
void main(){
  if(cutAway(vP)) discard;
  vec3 G=normalize(vN),N=G,V=normalize(vV),L=uSun; vec2 uv=vUv; vec3 c; float spec=0.; vec3 glow=vec3(0.);
#ifdef EARTH
  vec3 day=texture2D(tMap,uv).rgb; float sea=smoothstep(.004,.035,day.b-day.r*1.15);
  vec3 T=normalize(cross(uPole,G)),B=cross(G,T); vec2 e=1.6/vec2(2048.,1024.); float cs=max(.15,sqrt(1.-pow(dot(G,uPole),2.)));
  float h=texture2D(tTopo,uv).r; N=normalize(G-(1.-sea)*7.*((texture2D(tTopo,uv+vec2(e.x,0.)).r-h)/cs*T+(texture2D(tTopo,uv-vec2(0.,e.y)).r-h)*B));
  vec2 cu=uv+vec2(uCloudU,0.); vec3 wv=n3(vO*2.1+vec3(uTime*.004)).rga-.5; cu+=wv.xy*.004;
  float cl=texture2D(tCloud,cu).r; cl=smoothstep(.06,.92,cl*(1.+.45*(n3(vO*6.5+wv*.5).a-.5)));
  vec2 so=vec2(dot(L,T)/cs,-dot(L,B))*.0032; float cs2=smoothstep(.1,.9,texture2D(tCloud,cu+so).r);
  c=mix(day*vec3(1.05,1.02,1.),vec3(.012,.045,.12)+day*.75,sea*.75)*1.35; c*=1.-cs2*.55*(1.-cl);
  c=mix(c,vec3(.93,.95,.98),cl*.94);
  float nl0=dot(G,L),nv0=clamp(dot(G,V),0.,1.); vec3 H=normalize(L+V);
  spec=(pow(max(dot(G,H),0.),160.)*1.3+pow(max(dot(G,H),0.),26.)*.08)*sea*(1.-cl)*step(0.,nl0);
  float nt=smoothstep(.10,-.14,nl0); vec3 li=texture2D(tNight,uv).rrr; glow+=li*vec3(1.,.64,.30)*3.4*nt*(1.-cl*.75)*uHas;
  c+=vec3(.08,.20,.50)*pow(1.-nv0,2.8)*.62;
#elif defined(GAS)
  vec3 s=vO; vec3 wv=n3(vec3(s.x*1.5,s.y*4.6,s.z*1.5)+vec3(uTime*.0025,0.,0.)).rga-.5;
  vec3 w2=n3(vec3(s.x*3.4,s.y*12.,s.z*3.4)+wv*.5-vec3(uTime*.004,0.,0.)).rga-.5;
  vec2 u=uv+vec2(wv.x*.010+w2.x*.004,wv.y*.0036+w2.y*.0018)*uFlow; c=texture2D(tMap,u).rgb;
  float fi=n3(vec3(s.x*2.2,s.y*19.,s.z*2.2)+wv*.7+vec3(uTime*.003,0.,0.)).a-.5, f2=n3(vec3(s.x*7.,s.y*52.,s.z*7.)+w2*.9).a-.5;
  c*=1.+(fi*.34+f2*.22*uNear)*uFlow; c=mix(vec3(lum(c)),c,uSat)*uTint;
  c+=(n3(vec3(s.x*.8,s.y*7.,s.z*.8)+.5).a-.5)*.05*(1.-uFlow);
#elif defined(VENUS)
  vec3 s=vO; float r=sqrt(max(1.-s.y*s.y,0.)),an=atan(s.z,s.x)-uTime*.004+abs(s.y)*1.7; vec3 p=vec3(cos(an)*r,s.y*2.3,sin(an)*r);
  vec3 wv=n3(p*.35+uTime*.0015).rga-.5; float a=fb(p*.42+wv*.34),b=n3(vec3(p.x*.42,p.y*1.25,p.z*.42)+wv*.55).a,k=smoothstep(.34,.66,a*.55+b*.45);
  c=mix(vec3(.56,.375,.185),vec3(.80,.665,.43),k); c=mix(c,vec3(.90,.80,.60),smoothstep(.52,.76,b)*.35);
  if(uSurf>.001){ vec3 m=texture2D(tMap,uv).rgb*1.25; vec3 n2=bump(tMap,uv,G,2.2); c=mix(c,m,uSurf); N=normalize(mix(G,n2,uSurf)); }
#elif defined(HAZE)
  float bn=n3(vec3(.2,vO.y*.9,.4)).a,b2=fb(vec3(vO.x*.3,vO.y*1.1,vO.z*.3)+uTime*.001); c=vec3(.70,.355,.085)*(.74+.30*bn+.34*(b2-.3)); c=mix(c,vec3(.40,.21,.09),smoothstep(.35,.95,vO.y)*.5);
  if(uSurf>.001){ float m=lum(texture2D(tMap,uv).rgb); c=mix(c,vec3(1.,.72,.42)*(m*1.5+.03),uSurf); }
#elif defined(ICE)
  float a=fb(vO*.55+.2),b=n3(vO*1.7).a; c=mix(uIceA,uIceB,smoothstep(.46,.70,a)*.8); c*=.82+.36*b; N=normalize(G+(n3(vO*2.4).rgb-.5)*.35+(n3(vO*6.).rgb-.5)*.22);
#else
  c=texture2D(tMap,uv).rgb; c=mix(vec3(lum(c)),c,uSat)*uTint*uGain; N=bump(tMap,uv,G,uBump*mix(1.,1.35,uNear));
  if(uNear>.01){ vec3 d=n3(vO*7.3).rgb-.5,d2=n3(vO*19.).rgb-.5; N=normalize(N+(d*.16+d2*.13)*uNear); c*=1.+(d2.r*.35+d.g*.2)*uNear; }
#endif
  float nl=dot(N,L),ng=dot(G,L),nv=clamp(dot(G,V),0.,1.),lit;
#if defined(GAS)
  lit=pow(max(ng,0.),.78)*smoothstep(-.02,.12,ng); c*=mix(vec3(.62,.50,.42),vec3(1.),pow(nv,.5));
#elif defined(VENUS)||defined(HAZE)
  lit=smoothstep(-.14,.95,ng)*1.05; lit=mix(lit,max(nl,0.),uSurf); c*=mix(.72,1.,pow(nv,.6));
#elif defined(EARTH)
  lit=max(mix(nl,ng,cl*.6),0.)*smoothstep(-.02,.10,ng)+smoothstep(-.10,.10,ng)*.03;
#else
  lit=mix(max(nl,0.),clamp(max(nl,0.)/(max(nl,0.)+nv+.02)*1.5,0.,1.),.42)*smoothstep(-.03,.09,ng);
#endif
  float sh=shade(vP,L)*ringShade(vP,L); vec3 warm=mix(vec3(1.),vec3(1.,.97,.92),.6);
  vec3 o=c*lit*sh*uI*uLit*warm+c*uAmb*mix(vec3(1.,.72,.5),vec3(.55,.7,1.),.5+.5*G.y)*(.35+.65*uLit);
  o+=spec*vec3(1.,.88,.7)*sh*uI*uLit;
  float rim=pow(1.-nv,3.2),dayR=smoothstep(-.22,.42,ng); vec3 airC=mix(mix(uAir,vec3(1.,.42,.18),.62)*.7,uAir,smoothstep(-.10,.16,ng));
  o+=airC*rim*dayR*uAirK*uI*uLit*sh*(1.-uCut*.7);
#ifdef EARTH
  o+=vec3(1.,.40,.14)*exp(-pow(ng*11.,2.))*.016*uI*uLit;
#endif
  o+=glow*mix(.4,1.,uLit); o+=uPingC*uPing*(pow(1.-nv,1.6)*1.6+.10);
  gl_FragColor=vec4(o,1.);
}`;
const AV = /* glsl */`varying vec3 q; uniform float uH; void main(){ q=position*(1.+uH*1.25); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`;
const AF = /* glsl */`
varying vec3 q; uniform vec3 uCamL,uSunL,uAir; uniform float uH,uK;
void main(){ // แสงฟุ้งเหนือขอบดาว คิดจากจุดที่แนวสายตาเฉียดใกล้ผิวที่สุด
  vec3 rd=normalize(q-uCamL),c=uCamL-rd*dot(uCamL,rd); float b=length(c),h=(b-1.)/uH;
  float d=h>0.?exp(-h*4.4)*(1.-smoothstep(.9,1.22,h)):exp(h*uH*34.); float mu=dot(c/max(b,1e-4),uSunL);
  float day=smoothstep(-.30,.34,mu); vec3 k=mix(mix(uAir,vec3(1.,.40,.15),.7)*.75,uAir,smoothstep(-.18,.10,mu));
  gl_FragColor=vec4(k*d*day*uK,1.);
}`;
const RV = /* glsl */`varying vec3 vL,vP,vV; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vP=mat3(modelMatrix)*position; vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const RF = GL_NOISE + /* glsl */`
varying vec3 vL,vP,vV; uniform sampler2D tRing; uniform vec2 uRad; uniform vec3 uSun,uPole; uniform float uR,uI,uLit,uNear,uTime,uPol;
void main(){
  float r=length(vL.xz),u=(r-uRad.x)/(uRad.y-uRad.x); if(u<0.||u>1.) discard;
  vec4 t=texture2D(tRing,vec2(u,.5)); float a=t.a;
  float gr=n3(vec3(r*9.,.31,.7)).a*.55+n3(vec3(r*31.,.13,.2)).a*.45; a*=1.+(gr-.5)*.5*uNear; // ลายร่องละเอียด
  vec3 V=normalize(vV); float sl=dot(uSun,uPole),vl=dot(V,uPole),mu=sqrt(clamp(abs(sl)*1.6+.05,0.,1.));
  float al=dot(-vP,uSun),d=length(vP+uSun*al); float rp=uR*mix(1.,uPol,abs(sl)); float sh=al>0.?smoothstep(rp*.985,rp*1.035,d):1.;
  float fw=pow(max(dot(-V,uSun),0.),10.);
  vec3 lit=t.rgb*(.42+.88*mu)*.94,un=t.rgb*(a*(1.-a)*2.6+.05)*(.35+.65*mu); float same=smoothstep(-.02,.02,sl*vl); lit*=mix(1.,.80,smoothstep(.73,.77,u));
  vec3 c=mix(un,lit,same)+t.rgb*fw*1.5*(1.-a*.6);
  gl_FragColor=vec4(c*sh*uI*uLit+t.rgb*.012,clamp(a,0.,1.)*smoothstep(0.,.012,u)*smoothstep(1.,.99,u));
}`;
const AIR0 = new V3(0, 0, 0);
function ringLines(r0, r1, lines, n = 2048) {     // วงแหวนบางเป็นเส้น ๆ ของดาวดวงอื่น
  const px = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * (i + .5) / n; let a = 0, c = [200, 200, 200]; for (const [q, w, k, cc] of lines) { const d = Math.abs(r - q) / w, v = k * Math.exp(-d * d); if (v > a) { a = v; c = cc || c; } } px.set([c[0], c[1], c[2], Math.round(clamp(a, 0, 1) * 255)], i * 4); }
  return strip(px, n);
}
const RINGS = {
  saturn: { rad: [74794 / 60268, 137035 / 60268], k: .92 },
  uranus: { rad: [1.58, 2.06], k: .25, make: r => ringLines(...r, [[1.637, .0014, .17], [1.652, .0014, .17], [1.666, .0014, .17], [1.75, .0022, .26], [1.786, .0022, .26], [1.834, .0014, .16], [1.863, .0016, .2], [1.9, .0018, .22], [1.957, .003, .07], [2.001, .0042, .62, [200, 202, 200]]]) },
  neptune: { rad: [1.6, 2.62], k: .1, make: r => ringLines(...r, [[1.69, .026, .018], [2.148, .0032, .14], [2.2, .04, .014], [2.31, .003, .04], [2.541, .0036, .18]]) },
  haumea: { rad: [1.9, 2.06], k: .3, make: r => ringLines(...r, [[1.97, .025, .55]]) },
  jupiter: { rad: [1.4, 1.85], k: 0, make: r => ringLines(...r, [[1.76, .035, .07, [214, 160, 120]], [1.6, .12, .02, [214, 160, 120]]]) },
};
BODY.jupiter.ring = 'jupiter';
function ringGeo(r0, r1, seg = 256) {
  const p = [], ix = []; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); p.push(c * r0, 0, s * r0, c * r1 * 1.002, 0, s * r1 * 1.002); if (i < seg) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
const DEFS = { rock: '', gas: 'GAS', earth: 'EARTH', venus: 'VENUS', haze: 'HAZE', ice: 'ICE' };

function buildBody(b) {
  b.grp = new THREE.Group(); b.pos = new V3(); b.R = b.art; b.lit = 0; b.ping = 0; b.near = 0; b.surf = 0; b.cut = 0; b.accent = col(b.col);
  root.add(b.grp);
  if (!(b.mat in DEFS)) return;                    // ดวงอาทิตย์ ดาวหาง ยาน สร้างแยก
  const sq = b.squash || [1, 1 - b.f || 1, 1], D = DEFS[b.mat], defs = {}; if (D) defs[D] = 1; if (b.lump) defs.LUMP = 1;
  const air = b.air ? { c: col(b.air[0]), h: b.air[1], k: b.air[2] } : null;
  const u = b.u = {
    uNoise, uTime, tMap: { value: TEX_BLANK }, tCloud: { value: TEX_BLANK }, tNight: { value: TEX_BLANK }, tTopo: { value: TEX_BLANK }, tRing: { value: TEX_BLANK },
    uInvS: { value: new V3(1 / sq[0] ** 2, 1 / sq[1] ** 2, 1 / sq[2] ** 2) }, uLump: { value: b.lump || 0 }, uSun: { value: new V3(1, 0, 0) }, uPole: { value: new V3(0, 1, 0) }, uTint: { value: new V3(...(b.tint || [1, 1, 1])) },
    uAir: { value: air ? air.c : AIR0 }, uAirK: { value: air ? air.k * .8 : 0 }, uIceA: { value: b.ice ? col(b.ice[0]) : AIR0 }, uIceB: { value: b.ice ? col(b.ice[1]) : AIR0 },
    uOcc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uRing: { value: new V3() }, uI: { value: 1.6 }, uLit: { value: 0 }, uAmb: { value: .02 }, uBump: { value: b.bump || 0 }, uSat: { value: b.sat ?? 1 }, uGain: { value: b.gain || 1 },
    uFlow: { value: b.flow || 0 }, uSurf: { value: 0 }, uPing: { value: 0 }, uPingC: { value: b.accent }, uNear: { value: 0 }, uSunAng: { value: .02 }, uHas: { value: 0 }, uCloudU: { value: 0 }, ...cutUniforms(),
  };
  b.sq = sq; b.spin = new THREE.Mesh(b.of || b.art < .6 ? SPHERE_S : SPHERE, new THREE.ShaderMaterial({ defines: defs, uniforms: u, vertexShader: PV, fragmentShader: PF }));
  b.spin.matrixAutoUpdate = false; b.spin.frustumCulled = false; b.grp.add(b.spin);
  if (air) {
    b.shell = new THREE.Mesh(SPHERE_S, new THREE.ShaderMaterial({ uniforms: { uCamL: { value: new V3() }, uSunL: { value: new V3() }, uAir: { value: air.c }, uH: { value: air.h }, uK: { value: air.k } }, vertexShader: AV, fragmentShader: AF, ...ADD }));
    b.shell.renderOrder = 6; b.shell.frustumCulled = false; b.airK = air.k; b.spin.add(b.shell);
  }
  if (b.ring) {
    const r = RINGS[b.ring]; b.ringK = r.k;
    b.ringMesh = new THREE.Mesh(ringGeo(...r.rad), new THREE.ShaderMaterial({ uniforms: { uNoise, uTime, tRing: u.tRing, uRad: { value: new THREE.Vector2(...r.rad) }, uSun: u.uSun, uPole: u.uPole, uR: { value: 1 }, uI: u.uI, uLit: u.uLit, uNear: u.uNear, uPol: { value: sq[1] } }, vertexShader: RV, fragmentShader: RF, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
    b.ringMesh.renderOrder = 5; b.ringMesh.frustumCulled = false; b.grp.add(b.ringMesh);
    if (r.make) u.tRing.value = r.make(r.rad);
  }
}
for (const id in BODY) buildBody(BODY[id]);

/* ── ผ่าดูข้างใน: ตัดเป็นลิ่มแล้วปิดหน้าตัดด้วยแผ่นครึ่งวงกลมสองแผ่น ── */
const CAPV = /* glsl */`varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const CAPF = GL_NOISE + /* glsl */`
varying vec2 q; uniform float uN,uTime,uK,uHot,uSide; uniform vec4 uLay[5];
void main(){
  float r=length(q); if(r>1.) discard; float w=fwidth(r)*1.2; vec3 c=uLay[0].rgb; float edge=0.,glow=1.; float inner=0.;
  float wob=(n3(vec3(q*1.4,uSide)).a-.5)*.012; float R=r+wob*(1.-smoothstep(.9,1.,r));
  for(int i=0;i<5;i++){ if(float(i)>=uN) break; float o=uLay[i].w; float k=smoothstep(o-w,o+w,R); if(i<4&&float(i+1)<uN){ c=mix(c,uLay[i+1].rgb,k); } edge=max(edge,(1.-smoothstep(0.,w*2.+.003,abs(R-o)))*step(o,.995)); }
  float t=n3(vec3(q*3.2,uSide*.37+uTime*.003)).a, t2=n3(vec3(q*8.,uSide)).a; c*=.62+.62*t+.30*(t2-.5); c*=mix(1.10,.60,smoothstep(.15,1.,r));
  float core=exp(-r*2.6); c+=uLay[0].rgb*core*.75*uHot; c*=1.-edge*.5; c*=.74+.26*uSide;
  gl_FragColor=vec4(c*uK*1.05,1.);
}`;
const capGeo = new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI);
const cutter = { on: null, grp: new THREE.Group(), u: { uNoise, uTime, uN: { value: 0 }, uK: { value: 1 }, uHot: { value: 1 }, uLay: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4()) } } };
cutter.caps = [0, 1].map(k => { const m = new THREE.Mesh(capGeo, new THREE.ShaderMaterial({ uniforms: { ...cutter.u, uSide: { value: k } }, vertexShader: CAPV, fragmentShader: CAPF, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; cutter.grp.add(m); return m; });
cutter.core = new THREE.Mesh(SPHERE_S, new THREE.ShaderMaterial({ uniforms: { uNoise, uTime, uC: { value: new V3() } }, vertexShader: /* glsl */`varying vec3 o,n,v; void main(){ o=position; vec4 w=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: GL_NOISE + /* glsl */`varying vec3 o,n,v; uniform vec3 uC; uniform float uTime; void main(){ float m=max(dot(normalize(n),normalize(v)),0.); float t=fb(o*.6+uTime*.004); gl_FragColor=vec4(uC*(.55+.75*t)*(.45+.9*m)*1.25,1.); }` }));
cutter.grp.add(cutter.core); cutter.grp.visible = false; root.add(cutter.grp);
