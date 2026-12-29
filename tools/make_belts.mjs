import fs from 'fs';
process.chdir(new URL('..',import.meta.url).pathname); const W=new URL('../node_modules/@johnmorrisdotca/wakusei-planets/dist/',import.meta.url).href;
const m=await import(W+'belts/data.js'); console.log(Object.keys(m)); for(const k of Object.keys(m)) if(k!=='BELT_ROWS') console.log(k,JSON.stringify(m[k]).slice(0,300));
const R=m.BELT_ROWS; let out='g,a,e,i,node,w,M,H\n',n=0; const code={};
for(const k in R){const rows=R[k].split('\n'); code[k]=rows.length; const g={main:'m',hilda:'h',hildas:'h',trojan:'t',trojans:'t',centaur:'c',centaurs:'c'}[k]||'k';
 for(const r of rows){const p=r.split('|').map((x,i)=>i?+x:x); out+=[g,p[1].toFixed(3),p[2].toFixed(3).replace(/^0/,''),p[3].toFixed(1),p[4].toFixed(0),p[5].toFixed(0),p[6].toFixed(1),p[7].toFixed(1)].join(',')+'\n'; n++;}}
console.log(code,n); fs.writeFileSync('docs/data/belts.csv',out); console.log(fs.statSync('docs/data/belts.csv').size); console.log(out.slice(0,300));
