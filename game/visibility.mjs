// A pilot's eye, the exterior tracking camera and the camera inside
// the ship's nose all see different subsets of the same GLB. A viewer
// cutaway could expose these spaces, but the flight camera never cuts
// through the shell. Never change transforms or drop a controller node.
import {exteriorLayer} from '../viewer/stage/worlds.js'

const bridge=/^Crew deck \/ (Command(?: \/|$)|Transit \/ Command threshold|Doors \/ bridge[PS] |Pressure frames)/
const enclosed=/^(?:Vehicle deck|Load) \/ /
const rare=/^(Machinery \/ (?:Magazine|Escape pod|Tanks)|Airframe \/ (?:Orbital|Atmospheric) drone)/
const isJoined=name=>name.startsWith('Joined / ')

export function sightlines(ship,meta,state,world,apron){
  const concealed=[],behindPanel=[],inside=[],magazine=[],airborne=[],survey=[],hidden=[]
  const doorIDs={orb:[],lid:[]}
  for(const gate of state.gates){
    if(gate.id.startsWith('orb'))doorIDs.orb.push(gate.id)
    if(gate.id.startsWith('lid'))doorIDs.lid.push(gate.id)
  }
  ship.traverse(o=>{
    if(isJoined(o.name)){behindPanel.push(o);return}
    const area=meta.groups[o.name]
    if(!area)return
    if(!bridge.test(area))behindPanel.push(o)
    if(enclosed.test(area))inside.push(o)
    if(rare.test(area)){
      if(area.startsWith('Machinery / Magazine'))magazine.push(o)
      else if(area.startsWith('Airframe / Atmospheric drone'))airborne.push(o)
      else if(area.startsWith('Airframe / Orbital drone'))survey.push(o)
      else concealed.push(o)
    }
  })
  const closed=id=>state.gateIndex[id]?.progress===0
  function hide(o){
    if(o.visible){hidden.push(o);o.visible=false}
  }
  function omit(list){for(const o of list)hide(o)}
  function before(camera){
    const feed=camera.layers.mask===1<<exteriorLayer
    if(state.mode==='walk'&&state.seat&&!feed){
      // The seat is bolted to the deck. Every line of sight in front of
      // the commander terminates on the wraparound display or a bulkhead.
      omit(behindPanel)
      hide(apron)
      hide(world)
      return
    }
    if(state.mode==='orbit'||state.zone==='apron'||feed){
      if(!state.rampProgress&&!state.pose?.cargo&&!state.handling)omit(inside)
      if(closed('separate')&&closed('podHatch')&&!state.roofUp)omit(concealed)
    }else if(state.zone!=='deck')return
    if(doorIDs.lid.length&&doorIDs.lid.every(closed))omit(magazine)
    if(doorIDs.orb.length&&doorIDs.orb.every(closed))omit(survey)
    if(closed('quad'))omit(airborne)
  }
  function after(){
    for(const o of hidden)o.visible=true
    hidden.length=0
  }
  return {before,after}
}
