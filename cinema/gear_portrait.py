"""Photograph the actual landing assemblies, with the adjoining hull suppressed."""
from pathlib import Path
import argparse
import sys
import os
import math
ROOT=Path(__file__).resolve().parents[1]
# Resolve the Cycles material library ahead of the film mastering module.
sys.path.insert(0,str(ROOT/'model'))
import kit as k
import render
import undercarriage as gear
from finish import material
import bpy
import landing_pads as pads

lenses={
 'main':((7.9,-13.8,2.32),(0,0,-2.88),43.5,0),
 'nose':((12.5,-9.61,1.55),(0,0,-2.81),45.4,0),
 'sole':((5.2,-7.6,-13.48),(0,0,-3.24),36.8,0),
 'heel':((5.26,-7.53,-2.56),(1.533,-.62,-4.25),58,0),
 'link':((5.664,-4.432,-2.344),(1.65,-1.42,-4.281),48,0),
 'level':((1.304,-11.952,-3.26),(0,0,-3.37),39,0),
 'shoe':((4.425,-6.145,-4.163),(1.812,-1.308,-4.664),66,0),
 'fault':((6.322,-8.807,-3.94),(1.524,-1.71,-4.456),57,0),
 'slope':((7.104,-13.77,.588),(0,-.135,-3.03),47,0),
 'bear':((5.134,-5.273,-3.335),(1.377,-1.352,-4.033),48,0),
 'pivot':((4.386,-5.08,-4.717),(2.221,-1.457,-4.604),57,0),
 'nosebed':((4.249,-7.373,-3.713),(.2,-1.07,-4.246),42,0),
 'stow':((-6.01,-12.58,-4.724),(-2.903,0,-1.271),41,0),
 'partial':((3.063,-16.4,1.764),(-2.3,0,-2.354),47,0),
}
def spoil(index):
 # Undisturbed chips outside the surveyed area. Keep individual
 # pebbles away from the solved interfaces under the load plates.
 import rockbed
 import random
 import numpy as np
 from scipy.spatial import ConvexHull
 rng=random.Random(1701+index)
 k.part('Terrain / Fragment field')
 tree=rockbed.tree(index)
 w,d=(2.686,2.79) if not index else (3.9,2.08)
 for _ in range(1400):
  x,y=rng.uniform(-5.0,5.0),rng.uniform(-4.2,4.2)
  gap=max(abs(x)-w,abs(y)-d)
  if gap<.085:continue
  r=min(gap*.56,.011+(.153 if gap>.37 else .06)*rng.random()**4.5)
  q=tree.ray_cast((x,y,1.),(0.,0.,-1.))[0]
  z=(q.z if q else 0.)+rockbed.DATUM
  v=np.array([[rng.uniform(-1.,1.),rng.uniform(-.67,.67),rng.uniform(-.54,.48)] for j in range(11)])*r
  h=ConvexHull(v)
  fs=[tuple(f if np.dot(np.cross(v[f[1]]-v[f[0]],v[f[2]]-v[f[0]]),p[:3])>0 else f[::-1]) for f,p in zip(h.simplices,h.equations)]
  k.geom((v+[x,y,z]).tolist(),fs,'rock',min(.004,r*.076))

def rig(args):
 k.bpy.ops.object.select_all(action='SELECT')
 k.bpy.ops.object.delete(use_global=False)
 render.settings(args)
 k.scene.render.use_border=False
 k.scene.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL'
 k.scene.cycles.denoising_prefilter='ACCURATE'
 k.scene.cycles.max_bounces=5
 k.scene.cycles.adaptive_min_samples=min(12,args.samples)
 k.scene.world=bpy.data.worlds.new('Luminous sweep')
 k.scene.world.use_nodes=True
 back=k.scene.world.node_tree.nodes.get('Background')
 back.inputs['Color'].default_value=(.068,.091,.131,1)
 back.inputs['Strength'].default_value=.271
 k.part('Studio')
 if args.rock:
  import rockbed
  rockbed.place(0 if args.nose else 2)
  spoil(0 if args.nose else 2)
 elif not args.float:
  k.box((0,0,-5.054),(155.,155.,.108),'carbon')
 for name,where,to,watt,color,size,sy in [
     ('Cool softbox',(-4.72,-4.72,4.98),(-.3,0,-2.29),1420,(.87,.934,1.),6.0,5.),
     ('Warm edge',(6.18,2.94,.37),(.12,0,-2.025),1240,(1.,.769,.49),5.51,1.417),
     ('Cove',(-3.27,4.5,.84),(-.481,.116,-3.73),1120,(.435,.63,1.),4.82,1.51),
     ('Right bookend',(6.22,-4.23,-1.62),(0,-1,-2.7),687,(.81,.911,1.),1.56,3.78),
     ('Rebound',(0,-7.22,-4.46),(.28,-.52,-3.41),294,(.64,.78,1.),5.74,.51),
     ('Roof strip',(-.82,-.115,3.57),(0,-.15,-4.72),142,(.706,.819,.998),.748,4.1)]:
  k.light(name,where,to,watt,color,size,sy)
 if args.rock:
  k.light('Sole grazing strip',(4.716,-5.29,-4.515),(.852,-1.6,-4.744),112,(1,.689,.361),1.4,.15)
  k.light('Ground rim',(-3.13,-3.5,-4.764),(1,-1.4,-4.788),53,(.578,.716,1),1.6,.162)
 if args.float:k.light('Lower softbox',(-2.,-5.7,-8.16),(0,0,-3.05),1488,(.79,.824,1),6.,2.34)
 k.part(pads.PREFIX+('Nose' if args.nose else 'Starboard'))
 with k.frame(turn=90 if args.nose else 0):gear.leg(args.nose,args.travel)
 k.bake(material)
 if args.rock:rockbed.seat()
 print('Gear generated',len(k.scene.objects),flush=True)

def run():
 parser=argparse.ArgumentParser()
 parser.add_argument('angles',nargs='+',choices=list(lenses))
 parser.add_argument('--width',type=int,default=950)
 parser.add_argument('--samples',type=int,default=16)
 parser.add_argument('--threads',type=int,default=10)
 parser.add_argument('--metal',action='store_true')
 parser.add_argument('--float',action='store_true')
 parser.add_argument('--rock',action='store_true')
 parser.add_argument('--nose',action='store_true')
 parser.add_argument('--travel',type=float,default=1)
 parser.add_argument('--exposure',type=float,default=.32)
 parser.add_argument('--out',type=Path,required=True)
 parser.add_argument('--prefix',choices=('','strut-'),default='')
 args=parser.parse_args()
 assert 0<=args.travel<=1
 if args.rock and (args.float or args.travel!=1.):parser.error('Test strip requires deployed gear')
 args.out.mkdir(exist_ok=True,parents=True)
 rig(args)
 for key in args.angles:
  path=args.out/(args.prefix+key+'.png')
  k.scene.camera=render.camera('Portrait '+key,lenses[key])
  k.scene.render.filepath=str(path.with_suffix('.pending.png').absolute())
  bpy.ops.render.render(write_still=True)
  path.with_suffix('.pending.png').replace(path)
if __name__=='__main__':
 run()
 if sys.platform=='darwin':
  sys.stdout.flush()
  sys.stderr.flush()
  os._exit(0)
