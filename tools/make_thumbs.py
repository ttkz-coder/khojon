"""ถ่ายภาพดาวแต่ละดวงจากฉากจริงมาทำเป็นภาพย่อบนไม้บรรทัดแสง"""
import sys,base64,io,re
from shot import *
from PIL import Image, ImageDraw
import random
s=serve(); N=300; T=120
with sync_playwright() as p:
    b,c,pg=open_page(p,N,N,1); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_function('window.khojon&&!document.getElementById("i-go").hidden',timeout=90000)
    pg.evaluate('''()=>{const k=khojon;k.stop();document.body.className='';k.U.mode='free';k.S.t=Date.UTC(2026,11,28,4,30);k.S.playing=false;k.S.front=4000;k.S.live=false;k.S.orbits=0;k.mFinal.uniforms.uFade.value=1;k.mFinal.uniforms.uVig.value=0;
      k.run=n=>{for(let i=0;i<n;i++){k.S.ui={l:0,r:0,t:0,b:0};k.advance(.05)}}; k.go2=(id,v)=>{k.flyTo(id,v,.01);k.run(80)};}''')
    ids=pg.evaluate('''()=>[...document.querySelectorAll('#rail button')].map(b=>b.dataset.id)'''); moons=pg.evaluate('Object.values(khojon.BODY).filter(b=>b.of&&b.id!=="moon").map(b=>b.id)')
    ids+=moons; tiles=[]
    for id in ids:
        v={'sun':'[150,10,1.02]','saturn':'[128,20,1.12]','encke':'[96,12,.62]','halley':'[-84,-14,.62]','voyager1':'[128,24,.92]','voyager2':'[232,24,.92]','newhorizons':'[128,30,.86]','belt':'[150,9,.30]','earth':'[140,12,1.0]'}.get(id,'[132,10,1.0]')
        if id=='halley': pg.evaluate('khojon.S.t=Date.UTC(1986,1,24)')
        pg.evaluate(f'''async()=>{{const k=khojon;await k.sharpen('{id}');k.S.dust={1 if id in('belt',) else 0};k.belts.rocks.visible=k.belts.fine.visible=true;k.go2('{id}',{v});k.S.dk=0;k.belts.rocks.visible=k.belts.fine.visible={'true' if id=='belt' else 'false'};k.belts.ice.visible=k.belts.iceFine.visible=false;
          for(const o of Object.values(k.BODY)) if(o.grp) o._v=o.grp.visible, o.grp.visible=o.id==='{id}'; k.mFinal.uniforms.uSun.value.z=0;}}''')
        u=pg.evaluate('()=>{const k=khojon;k.drawFrame();return k.renderer.domElement.toDataURL("image/png")}'); im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); tiles.append(im.resize((T,T),Image.LANCZOS))
        if id=='halley': pg.evaluate('khojon.S.t=Date.UTC(2026,11,28,4,30)')
    b.close()
i=ids.index('kuiper'); d=Image.new('RGB',(T*3,T*3),(5,6,12)); g=ImageDraw.Draw(d); random.seed(4)
for k in range(64):
    x,y=random.random()*T*3,random.random()*T*3; r=random.choice([1.5,2,2.5,3,4,6,9,13]) if k%5==0 else random.choice([1.2,1.6,2.2]); col=random.choice([(150,176,230),(214,190,180),(196,210,240)])
    for q in range(6): f=q/5; g.ellipse([x-r*(1-f*.8)+r*f*.35,y-r*(1-f*.8)-r*f*.3,x+r*(1-f*.8)+r*f*.35,y+r*(1-f*.8)-r*f*.3],fill=tuple(int(c*(.25+.75*f)) for c in col))
tiles[i]=d.resize((T,T),Image.LANCZOS)
S=Image.new('RGB',(T*len(tiles),T)); [S.paste(t,(j*T,0)) for j,t in enumerate(tiles)]; S.save(R+'/docs/tex/thumbs.webp',quality=86,method=6); print(len(tiles),S.size,os.path.getsize(R+'/docs/tex/thumbs.webp')//1024,'KB')
rows=(len(tiles)+10)//11; P=Image.new('RGB',(T*11,T*rows)); [P.paste(t,((j%11)*T,(j//11)*T)) for j,t in enumerate(tiles)]; P.save(R+'/shots/thumbs.png'); print(ids)
