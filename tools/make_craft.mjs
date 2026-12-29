import fs from 'fs';
process.chdir(new URL('..',import.meta.url).pathname); const W=new URL('../node_modules/@johnmorrisdotca/wakusei-planets/dist/',import.meta.url).href;
const S=await import(W+'spacecraft.js');
const AU=149597870.7, J2000=Date.UTC(2000,0,1,12);
const out={};
for(const id of ['voyager1','voyager2','newhorizons']){
  await S.loadSpacecraft(id);
  const r=S.SPACECRAFT[id].record; 
  const pos=ms=>S.spacecraftPosition(id,ms).map(v=>v/AU);
  const a=r.start+864e5, b=Math.min(r.end,Date.UTC(2035,0,1))-864e5;
  // adaptive: subdivide while the midpoint is far from the chord
  const pts=[];
  const add=(t0,p0,t1,p1,d)=>{const tm=(t0+t1)/2; let pm; try{pm=pos(tm)}catch{return pts.push([t1,...p1])}
    const e=Math.hypot(...pm.map((v,i)=>v-(p0[i]+p1[i])/2)); const len=Math.hypot(...p1.map((v,i)=>v-p0[i]));
    if((e>0.012*Math.max(1,Math.hypot(...pm)*0.12)|| len>12) && d<14){add(t0,p0,tm,pm,d+1);add(tm,pm,t1,p1,d+1);} else pts.push([t1,...p1]);};
  const p0=pos(a); pts.push([a,...p0]);
  const N=8; for(let k=0;k<N;k++){const t0=a+(b-a)*k/N,t1=a+(b-a)*(k+1)/N; add(t0,pos(t0),t1,pos(t1),0);}
  out[id]=pts.map(p=>[+((p[0]-J2000)/864e5).toFixed(1),+p[1].toFixed(4),+p[2].toFixed(4),+p[3].toFixed(4)]);
  const now=Date.UTC(2026,11,28,13,36); const q=pos(now); const v=S.spacecraftVelocity(id,now);
  console.log(id,new Date(r.start).toISOString().slice(0,10),new Date(r.end).toISOString().slice(0,10),'pts',pts.length,'now r=',Math.hypot(...q).toFixed(2),'AU lon',(Math.atan2(q[1],q[0])*180/Math.PI).toFixed(1),'lat',(Math.asin(q[2]/Math.hypot(...q))*180/Math.PI).toFixed(1),'speed',Math.hypot(...v).toFixed(2),'km/s', S.SPACECRAFT[id].name.en);
}
fs.writeFileSync('docs/data/craft.json','{\n'+Object.entries(out).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
console.log(fs.statSync('docs/data/craft.json').size);
