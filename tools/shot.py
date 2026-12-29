"""เปิดหน้าเว็บในเครื่อง แล้วถ่ายภาพเฉพาะเฟรมที่ต้องการดู"""
import sys, json, time, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
os.makedirs(R+'/shots',exist_ok=True)
def serve(port=8123):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=R+'/docs')); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
def open_page(p,w=390,h=844,dpr=1,touch=False,**k):
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch,timezone_id='Asia/Bangkok',locale='th-TH',**k); pg=c.new_page()
    pg.on('console',lambda m: print('  [console]',m.type,m.text[:600]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GroupMarker' not in m.text else None); pg.on('pageerror',lambda e: print('  [pageerror]',str(e)[:900]))
    return b,c,pg
