#!/usr/bin/env python3
"""ต่อไฟล์ใน src/ ให้เป็น docs/index.html หน้าเดียวที่ยังอ่านและแก้ไขต่อได้"""
import glob, os, sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S=R+'/src/'
rd=lambda p: open(p,encoding='utf8').read()
js='\n'.join(rd(f).rstrip()+'\n' for f in sorted(glob.glob(S+'js/*.js')))
html=rd(S+'index.html').replace('/*CSS*/',rd(S+'style.css').rstrip()).replace('/*JS*/',js.rstrip())
open(R+'/docs/index.html','w',encoding='utf8').write(html)
print('index.html',len(html.encode())//1024,'KB')
