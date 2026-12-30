"""Registered axes and animation for the folding fittings in both scene formats.
The source coordinate order is starboard, station, height. Converting to either
Blender or glTF changes handedness, so the signed hinge angles change too.
"""
from kit import *
import crashseat
BUNKS={}
def hinges():
 for key,d in crashseat.HINGES.items():
  yield key,('shopSeats' if 'Workshop' in key else 'bridgeSeats'),d
 for key,d in BUNKS.items():yield key,'bunks',d
def axis_for(d):
 i=max(range(3),key=lambda k:abs(d['axis'][k]))
 assert i in (0,1) and abs(abs(d['axis'][i])-1)<1.e-4
 return i,d['axis'][i]*d['open']
def rig():
 items={}
 for key,kind,d in hinges():
  x,y,z=d['pivot'];idx,a=axis_for(d)
  items[key]=dict(pivot=[x,z,y],axis='xz'[idx],angle=-a,kind=kind)
 return items
def attach():
 for key,kind,d in hinges():
  if key not in groups:continue
  origin=MIRROR@V(d['pivot'])
  items=list(groups[key].objects)
  ctrl=bpy.data.objects.new(key.rsplit(' / ',1)[-1],None)
  groups[key].objects.link(ctrl)
  ctrl.location=origin;ctrl.empty_display_type='ARROWS';ctrl.empty_display_size=.061
  ctrl['fitting']=kind
  for item in items:
   item.parent=ctrl;item.matrix_parent_inverse=tr(-origin)
def pose(bunks=0,seats=0,frame=None):
 for key,kind,d in hinges():
  item=bpy.data.objects.get(key.rsplit(' / ',1)[-1])
  if item is None:continue
  idx,a=axis_for(d)
  item.rotation_euler[idx]=(a if idx==1 else -a)*(bunks if kind=='bunks' else seats)
  if frame is not None:item.keyframe_insert('rotation_euler',index=idx,frame=frame)
