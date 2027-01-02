"""Longitudinal assembly. ship.json and the assembled scene use physical metres.
Rigid modules aft of the accommodation have their own datum. Only the continuous
pressure skin and its service runs are lofted through the accommodation span.
"""
from copy import deepcopy
from pathlib import Path
import json,os
SHIP=json.loads((Path(__file__).resolve().parents[1]/'ship.json').read_text())
if os.environ.get('INTREPID_MAGAZINE')=='16':SHIP['magazine']=SHIP['compactMagazine']
FORE=SHIP['extension']['fore']
AFT=SHIP['extension']['aft']
SHIFT=SHIP['extension']['length']
SPAN=AFT-FORE-SHIFT
def physical(y):
 if y<=FORE:return y
 if y>=AFT-SHIFT:return y+SHIFT
 return y+(y-FORE)*(SHIFT/SPAN)
def local(y):
 if y<=FORE:return y
 if y>=AFT:return round(y-SHIFT,9)
 return round(FORE+(y-FORE)*SPAN/(SPAN+SHIFT),9)
def aft(y):return round(y+SHIFT,9)
def module_spec():
 """Resolve rigid-module reference planes for fabrication. Cabins use SHIP."""
 spec=deepcopy(SHIP)
 spec['stations']=[local(y) for y in SHIP['stations']]
 for key in ('tailProfile','mechanicalDepths','hullHalfWidths'):
  spec[key]=[[local(y),v] for y,v in SHIP[key]]
 spec['landingGear']=[[x,local(y)] for x,y in SHIP['landingGear']]
 spec['storeStations']=[local(y) for y in SHIP['storeStations']]
 for key in ('apcStation','cargoAccess','cargoFore','cargoEnd'):spec[key]=local(SHIP[key])
 bays=spec['vehicleBays']
 bays['columns']=[local(y) for y in bays['columns']]
 for vehicle in ('mech','bike'):bays[vehicle]['station']=local(bays[vehicle]['station'])
 for part,keys in {'engine':['throat'],'tip':['front','base'],'fuel':['scoopStart','scoopEnd'],
                   'mainGear':['wellFore'],'noseGear':['wellFore','wellAft'],'bridge':['exitStation','commanderStation','crewStation','jumpMount'],
                   'magazine':['station'],'compactMagazine':['station'],'bayStairs':['fore','station','aft'],
                   'cargoHatches':['station']}.items():
  for k in keys:spec[part][k]=local(SHIP[part][k])
 for part,keys in {'crossroads':('rescue','split','lockAft','suitDoor','bayLock'),'engineering':('door','torchDoor'),'tubes':('cross','end','tailBend','tailRise','tail')}.items():
  for k in keys:spec[part][k]=local(SHIP[part][k])
 spec['cargoHatches']['pivot'][1]=local(SHIP['cargoHatches']['pivot'][1])
 spec['cargoHatches']['face']=local(SHIP['cargoHatches']['face'])
 for deck in ('side','centre'):
  spec['freight'][deck]['stations']=[local(y) for y in SHIP['freight'][deck]['stations']]
 for attr in ('pickup','end'):spec['freight']['side'][attr]=local(SHIP['freight']['side'][attr])
 spec['isolation']=[local(y) for y in SHIP['isolation']]
 for k in ('fore','aft'):spec['torchAccess'][k]=local(SHIP['torchAccess'][k])
 spec['torchAccess']['casing']=[[local(y),r] for y,r in SHIP['torchAccess']['casing']]
 spec['tubes']['ladders']=[local(y) for y in SHIP['tubes']['ladders']]
 return spec
SPEC=module_spec()
