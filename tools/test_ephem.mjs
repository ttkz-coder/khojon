import fs from 'fs'; import vm from 'vm'; import {createRequire} from 'module';
process.chdir(new URL('..',import.meta.url).pathname); const A=createRequire(import.meta.url)('astronomy-engine');
const src=['01_util.js','02_ephem.js'].map(f=>fs.readFileSync('src/js/'+f,'utf8')).join('\n');
const ctx={matchMedia:()=>({matches:false}),console,Math,Date,document:{},localStorage:{getItem(){return null}},Object,String,Number,Array,JSON}; vm.createContext(ctx);
vm.runInContext(src+'\n;globalThis.X={helio,moonGeo,moonVec,skyOf,tonight,moonPhase,zodiacOf,altAz,thDate,thDur,SPIN,poleBasis,raDecVec,magnitude,ZODIAC};',ctx);
const {X}=ctx; const D=180/Math.PI;
const dates=['1969-07-20T20:17Z','1986-02-09T11:00Z','2020-12-21T18:20Z','2026-12-28T13:36Z','2027-08-02T10:07Z','2045-06-01T00:00Z'];
const rot=A.Rotation_EQJ_ECL(); let worst={};
for(const ds of dates){const t=new Date(ds),at=A.MakeTime(t);
 for(const b of ['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']){
  const v=A.RotateVector(rot,A.HelioVector(b,at)),p=X.helio(b.toLowerCase(),t.getTime());
  const l1=Math.atan2(v.y,v.x)*D,l2=Math.atan2(p[1],p[0])*D; let dl=Math.abs(((l1-l2+540)%360)-180); const dr=Math.abs(Math.hypot(v.x,v.y,v.z)-Math.hypot(...p));
  worst[b]??=[0,0]; worst[b][0]=Math.max(worst[b][0],dl); worst[b][1]=Math.max(worst[b][1],dr);}
 const m=A.RotateVector(rot,A.GeoMoon(at)),q=X.moonGeo(t.getTime()); const dl=Math.abs(((Math.atan2(m.y,m.x)*D-Math.atan2(q[1],q[0])*D+540)%360)-180); worst.Moon??=[0,0,0]; worst.Moon[0]=Math.max(worst.Moon[0],dl); worst.Moon[1]=Math.max(worst.Moon[1],Math.abs(Math.asin(m.z/Math.hypot(m.x,m.y,m.z))-Math.asin(q[2]/Math.hypot(...q)))*D);
}
console.log('max longitude error (deg), radius error (AU):'); for(const k in worst) console.log(k.padEnd(8),worst[k].map(x=>x.toFixed(4)).join('  '));
// Jupiter moons vs astronomy-engine
{const t=new Date('2026-12-28T13:36Z'),j=A.JupiterMoons(A.MakeTime(t)); for(const n of ['io','europa','ganymede','callisto']){const v=A.RotateVector(rot,new A.Vector(j[n].x,j[n].y,j[n].z,j[n].t)),p=X.moonVec(n,t.getTime()); const c=(v.x*p[0]+v.y*p[1]+v.z*p[2])/(Math.hypot(v.x,v.y,v.z)*Math.hypot(...p)); console.log(n,'angle error',(Math.acos(Math.min(1,c))*D).toFixed(2),'deg');}}
// rise/set vs engine, Bangkok, tonight
const ob=new A.Observer(13.7563,100.5018,5); const now=Date.parse('2026-12-28T13:36Z');
for(const b of ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune']){const r=X.tonight(b.toLowerCase(),now); const noon=A.MakeTime(new Date('2026-12-28T05:00Z')); const up=A.SearchRiseSet(b,ob,+1,noon,1.2),dn=A.SearchRiseSet(b,ob,-1,noon,1.2); const f=x=>x?new Date(x.date.getTime()+7*36e5).toISOString().slice(11,16):'-'; const ill=A.Illumination(b,A.MakeTime(new Date(now)));
 console.log(b.padEnd(8),r.ok?`${r.from}-${r.to} ${r.dir} top ${r.top.toFixed(0)} ${r.zodiac}`:'not visible','mag',r.mag.toFixed(1),'| engine rise',f(up),'set',f(dn),'mag',ill.mag.toFixed(1),A.Constellation(...(()=>{const e=A.Equator(b,A.MakeTime(new Date(now)),ob,false,true);return [e.ra,e.dec]})()).name);}
console.log('phase',X.moonPhase(now),'engine',A.MoonPhase(A.MakeTime(new Date(now))).toFixed(2));
// zodiac boundaries
let prev='';for(let l=0;l<360;l+=0.1){const v=X.raDecVec(0,0);const e=l*Math.PI/180,eps=23.4392911*Math.PI/180;const x=Math.cos(e),y=Math.sin(e)*Math.cos(eps),z=Math.sin(e)*Math.sin(eps);const c=A.Constellation((Math.atan2(y,x)*D/15+24)%24,Math.asin(z)*D).symbol;if(c!==prev){process.stdout.write(l.toFixed(1)+':'+c+' ');prev=c;}} console.log();
// eclipse 2027 & 2070
let ec=A.SearchGlobalSolarEclipse(new Date('2027-07-01')); console.log('eclipse',ec.kind,ec.peak.date.toISOString(),ec.latitude.toFixed(1),ec.longitude.toFixed(1)); let l1=A.SearchLocalSolarEclipse(new Date('2027-07-20'),ob); console.log('BKK next',l1.kind,l1.peak.time.date.toISOString(),l1.obscuration.toFixed(3));
let l=A.SearchLocalSolarEclipse(new Date('2070-04-01'),ob); console.log('BKK 2070',l.kind,l.peak.time.date.toISOString(),l.obscuration.toFixed(3)); ec=A.SearchGlobalSolarEclipse(new Date('2070-04-01')); console.log(ec.kind,ec.peak.date.toISOString(),ec.latitude,ec.longitude);
for(const [la,lo,n] of [[13.6,99.3,'ratchaburi'],[12.8,99.9,'phetchaburi'],[11.8,99.8,'prachuap'],[12.2,102.5,'trat'],[13.7,100.5,'bkk'],[14.5,100,'suphan']]){const q=A.SearchLocalSolarEclipse(new Date('2070-04-01'),new A.Observer(la,lo,0));console.log(n,q.kind,q.obscuration.toFixed(3));}
