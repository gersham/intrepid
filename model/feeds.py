"""Onboard cameras. Use packed stills in a .blend and numbered source frames for film.
Run after rendering horizon.py twice (vista, ahead) to update the web feeds.
"""
from pathlib import Path
import subprocess
ROOT=Path(__file__).resolve().parents[1]
DURATION=480
FEEDS=('horizon','panorama')
def folder(name):
 return ROOT/'renders'/('horizonWing' if name=='horizon' else name)
def sequence():
 import bpy
 for name in FEEDS:
  path=folder(name)
  m=bpy.data.materials.get('lcd.'+name)
  if not m or not (path/'0480.png').exists():continue
  if not all((path/f'{n:04}.png').is_file() for n in range(1,DURATION+1)):raise ValueError('Incomplete feed '+name)
  for node in m.node_tree.nodes:
   if node.type!='TEX_IMAGE':continue
   node.image=bpy.data.images.load(str(path/'0001.png'),check_existing=False)
   node.image.source='SEQUENCE'
   user=node.image_user;user.frame_start=1;user.frame_duration=DURATION
   user.use_cyclic=True;user.use_auto_refresh=True
   print('Onboard video',m.name,user.frame_duration,flush=True)
def encode(name):
 src=folder(name)
 out=ROOT/'films'/f'Intrepid-{name}-loop.mp4'
 tmp=out.with_suffix('.working.mp4')
 assert name in FEEDS
 assert all((src/f'{n:04}.png').is_file() for n in range(1,DURATION+1))
 credit='Adapted Earth and cloud maps by Solar System Scope, https://www.solarsystemscope.com/textures/ • CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'
 subprocess.run(['ffmpeg','-y','-v','error','-framerate','24','-i',str(src/'%04d.png'),'-frames:v',str(DURATION),
   '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-threads','10','-preset','slow',
   '-crf','15','-g','48','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',
   '-metadata','comment='+credit,'-metadata','title=Intrepid  /  '+name.title(),str(tmp)],check=True)
 tmp.replace(out)
 print(out,out.stat().st_size)
if __name__=='__main__':
 import sys
 for name in sys.argv[1:] or FEEDS:encode(name)
