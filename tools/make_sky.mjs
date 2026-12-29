import fs from 'fs';
process.chdir(new URL('..',import.meta.url).pathname); const W=new URL('../node_modules/@johnmorrisdotca/wakusei-planets/dist/',import.meta.url).href;
const {stars}=await import(W+'stars.js');
let out='ra,dec,mag,bv\n';
for(const s of stars()){ out+=`${(s.rightAscension).toFixed(3)},${s.declination.toFixed(3)},${s.magnitude.toFixed(2)},${(s.colourIndex??0.4).toFixed(2)}\n`; }
fs.writeFileSync('docs/data/stars.csv',out);
console.log('stars',stars().length,out.length, out.slice(0,120));
const L=JSON.parse(fs.readFileSync('node_modules/d3-celestial/data/constellations.lines.json'));
const pick=['Ari','Tau','Gem','Cnc','Leo','Vir','Lib','Sco','Sgr','Cap','Aqr','Psc','Oph','Ori','UMa','UMi','Cas','Cru','Cyg','Lyr','Aql','CMa','Peg','And','Cen','Car','Per','Aur','Boo','Her'];
const o={};
for(const f of L.features){ if(pick.includes(f.id)) (o[f.id]??=[]).push(...f.geometry.coordinates.map(l=>l.map(([a,d])=>[+(((a%360)+360)%360).toFixed(2),+d.toFixed(2)]))); }
fs.writeFileSync('docs/data/constellations.json','{\n'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
console.log(Object.keys(o).length,'constellations',fs.statSync('docs/data/constellations.json').size);
