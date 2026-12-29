/* ───────────── ดวงอาทิตย์ ───────────── */
const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
const camera = new THREE.PerspectiveCamera(42, 1, .05, 4000);
const SPHERE = new THREE.SphereGeometry(1, 160, 96), SPHERE_S = new THREE.SphereGeometry(1, 56, 36);
const CUT_GLSL = /* glsl */`
uniform float uCut; uniform vec3 uCutA,uCutB;
bool cutAway(vec3 p){ return uCut>.001 && dot(p,uCutA)>0. && dot(p,uCutB)>0.; }
`;
const cutUniforms = () => ({ uCut: { value: 0 }, uCutA: { value: new V3() }, uCutB: { value: new V3() } });

const sunMat = new THREE.ShaderMaterial({
  uniforms: { uNoise, uTime, uGain: { value: 3 }, uLit: { value: 0 }, ...cutUniforms() },
  vertexShader: /* glsl */`
varying vec3 vO,vN,vP,vV; void main(){ vO=position; vP=mat3(modelMatrix)*position; vN=normalize(vP); vV=cameraPosition-(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: GL_NOISE + CUT_GLSL + /* glsl */`
uniform float uTime,uGain,uLit; varying vec3 vO,vN,vP,vV;
void main(){
  if(cutAway(vP)) discard;
  vec3 V=normalize(vV); float mu=clamp(dot(normalize(vN),V),0.,1.);
  vec3 p=normalize(vO); float la=p.y;
  p.xz=rot(uTime*.010*(1.-.3*la*la))*p.xz;
  vec3 w=n3(p*.45+vec3(0.,uTime*.0035,0.)).rga-.5;
  vec3 q=p+w*.16;
  float big=n3(q*.62+uTime*.0021).a, mid=n3(q*1.7-uTime*.0043).a;
  float cell=n3(q*4.1+w*.5+vec3(uTime*.008)).b, fine=n3(q*9.3+vec3(0.,0.,uTime*.017)).b;
  float ridge=1.-abs(2.*n3(q*1.15+vec3(uTime*.0016)).g-1.);
  float v=.36*big+.24*mid+.25*cell+.15*fine; v=smoothstep(.33,.70,v);
  float belt=smoothstep(.62,.30,abs(la))*smoothstep(.02,.14,abs(la));       // จุดดับอยู่ในสองแถบเหนือใต้ศูนย์สูตร
  float act=smoothstep(.60,.74,n3(p*.78+vec3(.17,.31,.53)).r)*belt;
  v+=act*.45*pow(ridge,3.);
  float sp=smoothstep(.655,.70,n3(p*1.35+vec3(.71,.13,.37)).r*.8+n3(q*3.3).g*.2)*belt;
  float fil=smoothstep(.965,.995,ridge)*smoothstep(.45,.6,big)*.55;
  vec3 a=vec3(.36,.035,.002),b=vec3(.94,.21,.014),c=vec3(1.,.50,.10),d=vec3(1.,.86,.50);
  vec3 k=v<.4?mix(a,b,v/.4):v<.78?mix(b,c,(v-.4)/.38):mix(c,d,clamp((v-.78)/.4,0.,1.));
  k=mix(k,vec3(.10,.018,.004),sp*.92); k*=1.-fil;
  k*=mix(vec3(.50,.26,.10),vec3(1.12,1.06,1.),pow(mu,.62));                 // ขอบคล้ำลง
  k+=vec3(1.,.24,.05)*pow(1.-mu,6.)*1.1;                                    // โครโมสเฟียร์
  vec3 white=mix(k,vec3(1.,.80,.44)*(.9+.7*mu)*(.82+.3*v),clamp((uGain-1.2)*.5,0.,.62));
  vec3 ember=mix(k,vec3(.8,.22,.06),.5)*vec3(1.,.42,.24)*.12*pow(mu,1.5)+vec3(.085,.023,.007)*(.55+.45*mu);            // ก่อนจุดติดเป็นแค่ก้อนก๊าซคุกรุ่น
  gl_FragColor=vec4(mix(ember,white*uGain,uLit),1.);
}` });
const coronaMat = new THREE.ShaderMaterial({
  uniforms: { uNoise, uTime, uGain: sunMat.uniforms.uGain, uLit: sunMat.uniforms.uLit, uCutK: { value: 1 }, uFill: { value: 0 }, uDim: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  vertexShader: /* glsl */`varying vec2 q; void main(){ q=position.xy*7.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float s=length((modelMatrix*vec4(1.,0.,0.,0.)).xyz); c.xy+=position.xy*7.*s; gl_Position=projectionMatrix*c; }`,
  fragmentShader: GL_NOISE + /* glsl */`
uniform float uTime,uGain,uLit,uCutK,uFill,uDim; varying vec2 q;
void main(){
  float r=length(q); if(r>7.) discard; vec2 d=q/max(r,1e-4); float h=r-1.;
  float s1=n3(vec3(d*.34,uTime*.0035)).a, s2=n3(vec3(d*1.1,r*.035-uTime*.006)).r, s3=n3(vec3(d*3.1,r*.05-uTime*.010)).g;
  float ray=pow(clamp(s1*.75+s2*.45+s3*.18-.28,0.,1.),1.6)*2.2;
  float inner=exp(-max(h,0.)*3.4), outer=exp(-max(h,0.)*.92);
  vec3 c=vec3(1.,.50,.17)*inner*.75+vec3(1.,.70,.40)*outer*(.10+.42*ray);
  // เปลวสุริยะรอบขอบดวง
  float fl=n3(vec3(d*2.2,h*.9-uTime*.012)).a*.6+n3(vec3(d*5.6,h*1.8-uTime*.022)).g*.4;
  float pr=smoothstep(.50,.66,fl)*exp(-max(h,0.)*13.)*step(.985,r);
  c+=vec3(1.,.26,.07)*pr*1.5*uCutK;
  c*=smoothstep(7.,3.2,r); c=mix(c*smoothstep(.90,1.0,r),c+vec3(1.,.86,.62)*3.*smoothstep(1.1,.7,r),uFill);
  gl_FragColor=vec4((c*uDim*uLit*mix(.42,1.05,clamp((uGain-1.)*.6,0.,1.))+vec3(.115,.030,.009)*(1.-uLit)*uDim*exp(-abs(h)*1.15)*(.5+ray))*mix(smoothstep(7.,3.2,r),1.,uLit),1.);
}` });
const sun = { grp: new THREE.Group(), ball: new THREE.Mesh(SPHERE, sunMat), corona: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), coronaMat) };
sun.corona.renderOrder = 1; sun.corona.frustumCulled = false; sun.grp.add(sun.ball, sun.corona); root.add(sun.grp);
