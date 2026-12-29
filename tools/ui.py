"""เดินหน้าจอจริงแล้วถ่ายภาพ: python3 ui.py W H DPR ชื่อชุด  <<< [["ชื่อ","js"],...]"""
import sys,json
from shot import *
W,H,D,name=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; steps=json.load(sys.stdin); s=serve()
with sync_playwright() as p:
    b,c,pg=open_page(p,W,H,D,touch=W<800); pg.goto('http://127.0.0.1:8123/'+(sys.argv[5] if len(sys.argv)>5 else '')); pg.wait_for_function('window.khojon&&!document.getElementById("i-go").hidden',timeout=120000)
    pg.evaluate('''()=>{const k=khojon;k.stop();k.S.front=4000;k.S.drift=0;k.mFinal.uniforms.uFade.value=1;k.settle=(n=70)=>{for(let i=0;i<n;i++){k.advance(.05);} for(let i=0;i<3;i++)k.frameUI(.3);k.drawFrame();};k.sleep=ms=>new Promise(r=>setTimeout(r,ms));k.click=q=>document.querySelector(q).click();}''')
    for n,js in steps:
        pg.evaluate('async()=>{const k=khojon;'+js+'}'); pg.wait_for_timeout(700); pg.evaluate('khojon.drawFrame()'); pg.wait_for_timeout(120); pg.screenshot(path=f'{R}/shots/{name}_{n}.png'); print(n)
    b.close()
