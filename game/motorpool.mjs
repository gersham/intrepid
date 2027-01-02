// Field vehicles keep ship coordinates throughout the transfer. Only the
// suit camera, the field map and the survey instruments use landing-site metres.
import {hullCentre} from '../viewer/stage/stations.js'
import {deployed,driving,dismount,embark,hasUnit,maxTrail,nearestVehicle,stepVehicle,
  vehicleById,vehicleHull,vehicles,rollOut,toe} from '../viewer/control/vehicles.js'
import {cargoFit} from './trade.mjs'

export function fieldReady(s){
  return !!s.landed&&!!s.voyage?.landedAt&&s.voyage.landedAt===s.place&&
    !s.approach?.active&&!s.nav?.jumping&&!s.scoop?.active&&cargoFit(s.trade)==='apc'
}

export function besideVehicle(s){
  const m=s.voyage?.motor
  if(!fieldReady(s)||m?.driver)return
  if(s.voyage.outside){
    if(m&&s.shore?.p)return nearestVehicle({...m,zone:'apron'},s.shore.p[0],s.shore.p[2]+hullCentre)
  }else if(s.view==='walk'&&s.room==='bay'&&s.walkEye){
    return nearestVehicle({...m,zone:'deck'},s.walkEye[0],s.walkEye[2],3.1)
  }
}

export function motorCommand(s){
  if(!fieldReady(s)||s.voyage.motor?.driver)return
  const near=besideVehicle(s)
  if(near)return ['ride-'+near,'X','Drive '+vehicleById[near].title]
  if(!s.voyage.outside)return ['garage','X','Field vehicles']
}

export function launchHold(s){
  if(!s.voyage.motor)return ''
  return deployed(s.voyage.motor)?'Field vehicles out. Return them to their clamps before lift-off.':'Ramp closing. Stand by for the seal.'
}

export function groundLayout(site,hull){
  const offset=([x,z,a,b])=>[x,z+hullCentre,a,b+hullCentre]
  const walls=hull.concat(site.colliders).map(offset)
  return {left:-115,right:115,fore:hullCentre-175,aft:hullCentre+100,walls,walk:walls}
}

function parked(m){
  return Object.values(m?.vehicles??{}).filter(d=>d.id!==m.driver)
}

export function parkedWalls(m){
  // Fit the suit's rectangular collision map inside the circular wheel
  // and foot clearances used to choose a dismount. Several overlapping
  // rectangles keep the corners rounded in a narrow parking space.
  return parked(m).flatMap(d=>vehicleHull(vehicleById[d.id],d.x,d.z,d.yaw)
    .flatMap(([x,z,r])=>[[.707,.707],[.95,.31],[.31,.95]]
      .map(([a,b])=>[x-r*a,z-hullCentre-r*b,x+r*a,z-hullCentre+r*b])))
}

export function fieldPoints(s,layout){
  const extra=parked(s.voyage.motor).map(d=>({
    id:'ride-'+d.id,name:vehicleById[d.id].title,p:[d.x,1.4,d.z-hullCentre],range:2.58,vehicle:true
  }))
  return extra.length?[...layout.sites,...extra]:layout.sites
}

function atVehicle(d,place,old){
  return {place,p:[d.x,1.68,d.z-hullCentre],yaw:Math.PI-d.yaw,pitch:-.08,
    mark:old?.mark==='ride-'+d.id?'':old?.mark||'',torch:old?.torch!==false}
}

// Keep collider geometry, the physical camera and the console out of saves.
function pose(m,drivingGround){
  return {...m,landed:true,drivingGround}
}

export function takeVehicle(s,id){
  if(!hasUnit(id)||!fieldReady(s))return
  const v=s.voyage
  const m=v.motor??{driver:'',vehicles:{},rampProgress:0}
  if(v.outside?besideVehicle(s)!==id:!!m.vehicles[id])return
  const state=pose(m)
  if(!embark(state,id))return
  m.driver=id
  v.motor=m
  v.outside=true
  s.view='walk'
  s.room='bay'
  s.walkEye=null
  s.shore=atVehicle(driving(m),s.place,s.shore)
  s.events.push({type:'mount',id})
}

export function leaveVehicle(s,ground){
  const m=s.voyage.motor
  if(!m?.driver)return
  const where=dismount(pose(m,ground))
  if(!where)return
  const id=m.driver
  m.driver=''
  s.shore=atVehicle({...where,id},s.place,s.shore)
  s.room='surface'
  s.events.push({type:'dismount',id})
}

export function tickVehicles(s,dt,input,ground){
  const v=s.voyage,m=v.motor
  if(!m)return
  m.rampProgress=Math.min(1,Math.max(0,m.rampProgress+(deployed(m)?dt:-dt)/6.25))
  if(!m.driver){
    if(!deployed(m)&&m.rampProgress===0)delete v.motor
    return
  }
  const state=pose(m,ground),id=m.driver
  if(stepVehicle(state,dt,input)==='stowed'){
    m.driver=''
    v.outside=false
    s.shore=null
    s.view='walk'
    s.room='bay'
    s.events.push({type:'stow',id})
    return
  }
  const d=driving(m)
  const a=s.shore
  a.p[0]=d.x
  a.p[2]=d.z-hullCentre
  a.yaw=Math.PI-d.yaw
  s.room=d.phase==='field'?'surface':'bay'
}

const finite=x=>Number.isFinite(x)&&Math.abs(x)<1e8
const point=p=>Array.isArray(p)&&p.length===4&&p.every(finite)
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const unit=x=>finite(x)&&x>=0&&x<=1
function validFeet(f){
  return record(f)&&[1,-1].includes(f.side)&&point(f[1])&&point(f[-1])&&
    (f.from==null||point(f.from)&&unit(f.t)&&f.duration>=.1&&f.duration<.3&&unit(f.reach))
}
export function validMotor(s){
  const v=s.voyage,m=v.motor
  if(m===undefined)return true
  if(!record(m)||!record(m.vehicles)||!fieldReady(s)||!unit(m.rampProgress)||
    (m.driver!==''&&(!hasUnit(m.driver)||!driving(m)||!v.outside||s.view!=='walk'||!s.shore)))return false
  for(const [key,d] of Object.entries(m.vehicles)){
    if(!hasUnit(key)||!record(d)||key!==d.id||!['draw','lane','field'].includes(d.phase)||
      ![d.x,d.z,d.yaw,d.steer,d.speed,d.trim,d.distance].every(finite)||!unit(d.t)||
      Math.abs(d.x)>115||d.z<hullCentre-175||d.z>hullCentre+100||Math.abs(d.speed)>15||
      typeof d.returning!=='boolean'||typeof d.blocked!=='string'||(d.feet!==undefined&&!validFeet(d.feet))||
      (d.recallPace!==undefined&&(!d.returning||d.phase!=='field'||!finite(d.recallPace)||
        d.recallPace<0||d.recallPace>(vehicleById[key].bike?4.7:2.6)))||
      !Array.isArray(d.trail)||d.trail.length>maxTrail||!d.trail.every(point))return false
    if(d.phase==='field'){
      if(!d.trail.length||Math.abs(d.trail[0][1]-rollOut)>.001||m.rampProgress!==1)return false
    }else if(d.z>rollOut||d.z<vehicleById[key].z||d.trail.length||d.z>=toe&&m.rampProgress!==1)return false
    if(key!==m.driver&&(d.phase!=='field'||d.speed!==0||d.returning))return false
  }
  return true
}

export function showGarage(panel,s){
  const parked=s.voyage.motor?.vehicles
  const tiles=vehicles.map(u=>{
    const out=parked?.[u.id]
    const label=out?'On site · board on foot':'Drive out'
    return '<button type="button" data-do="ride-'+u.id+'"'+(out?' disabled':'')+'><small>'+
      (u.side<0?'Port':'Starboard')+' / '+u.slot+'</small><b>'+u.title+'</b><span>'+u.role+'</span><em>'+label+'</em></button>'
  })
  panel.innerHTML='<section class="tablet" role="dialog" aria-modal="true" aria-labelledby="garage-title">'+
    '<div class="kicker">SC–07 / Surface operations</div><h2 id="garage-title">Field vehicles</h2>'+
    '<div class="motor-grid">'+tiles.join('')+'</div><p>The deck crew will release the clamps and lower the ramp. Hold W to drive past the carrier. The guide releases once you clear the foot of the ramp.</p>'+
    '<footer class="glass-controls"><button type="button" data-do="close">Back <kbd>Esc</kbd></button>'+
    '<button type="button" data-do="station-bay">Walk the bay</button></footer></section>'
  panel.querySelector('button:not(:disabled)')?.focus()
}

export function drawBearing(el,s,layout){
  const d=driving(s.voyage.motor),[x,,z]=s.shore.p
  const mark=s.shore.mark
  const sites=mark?fieldPoints(s,layout):layout.sites
  const dest=sites.find(site=>site.id===(mark||s.evidence?.next))
  let text='Site map'
  if(d.phase==='field'){
    const [tx,,tz]=dest?.p??[0,0,toe-hullCentre]
    const turn=Math.atan2(tx-x,z-tz)-s.shore.yaw
    const right=Math.atan2(Math.sin(turn),Math.cos(turn))
    const direction=Math.abs(right)<.12?'↑':Math.abs(right)>2.95?'↓':right>0?'→':'←'
    text=(dest?.name||'Intrepid')+'  ·  '+Math.round(Math.hypot(tx-x,tz-z))+' m '+direction
  }
  if(el.textContent!==text)el.textContent=text
}
