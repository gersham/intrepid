// Positions are in the same ship frame as the deck, ramp and landing party.
// Steering is positive to the driver's right. Heading zero looks aft (+Z).
import ship from '../../ship.json' with {type:'json'}
import {rampFoot,rampHeight} from './ramp.js'
import {apronObjects,clearPad,driveWalls} from './apron.js'

const {vehicleBays:bay, bayElevation:deck, groundElevation:ground}=ship
export const hinge=ship.stations.at(-1)
export const toe=hinge+rampFoot
const min=(a,b)=>Math.min(a,b), max=(a,b)=>Math.max(a,b)
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v))
const mix=(a,b,t)=>a+(b-a)*t
export const ease=(v,a=0,b=1)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)}
const approach=(a,b,d)=>a+clamp(b-a,-d,d)
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t))
const aisle=3.52
const rampEntry=hinge-.12, arcStart=hinge-4
export const rollOut=toe+2.15
const units=[
  ['mule','Mule-IV','Cargo loader',-1,false,3.3],
  ['trail1','Trail 01','Electric motorcycle',-1,true,13.6],
  ['aegis','Aegis-Wall','Boarding frame',1,false,4.2],
  ['trail2','Trail 02','Electric motorcycle',1,true,13.6],
]
export const vehicles=units.map(([id,title,role,side,bike,speed])=>{
  const {x,station:z}=bike?bay.bike:bay.mech
  return {id,title,role,side,bike,speed,slot:side<0?'P1':'S1',x:side*x,z,
    heading:bike?0:-side*Math.PI/2, staging:z+(bike?.864:0),
    height:bike?1.77:id==='aegis'?2.86:2.71, track:bike?1.78:1.48,
    draw:bike?3.25:3.72, radius:bike?.44:1.027}
})
export const vehicleById=Object.fromEntries(vehicles.map(u=>[u.id,u]))
export const hasUnit=id=>typeof id==='string'&&Object.hasOwn(vehicleById,id)
export const vehiclePreset=id=>vehicleById[id].bike?'cycles':id
export function vehicleFocus(s) {
  if(s.mode!=='walk'||s.ghost||s.seat||s.climb||s.driver||!available(s))return
  if(s.zone==='apron')return nearestVehicle(s,s.position[0],s.position[2])
  if(s.zone!=='deck'||s.position[1]>.05||s.position[2]<61||s.position[2]>68)return
  const near=nearestVehicle(s,s.position[0],s.position[2],3.06)
  if(near)return near
  if(s.id==='mule'||s.id==='aegis'||s.id==='cycles'){
    const id=s.id==='cycles'?'trail2':s.id,u=vehicleById[id]
    if(!s.vehicles?.[id]&&Math.hypot(s.position[0]-u.x,s.position[2]-u.z)<4.5)return id
  }
}
export const driving=s=>s.vehicles?.[s.driver]
export const deployed=s=>!!s.vehicles&&Object.keys(s.vehicles).length>0
export const available=s=>!s.handling&&(!s.load||s.load==='apc')&&!s.rough
export function nearestVehicle(s,x,z,range=2.6) {
  if(!available(s)||s.driver)return
  let found
  for(const u of vehicles){
    const d=s.vehicles?.[u.id]
    if(!d&&s.zone==='apron'||d&&s.zone!=='apron')continue
    const distance=Math.hypot((d||u).x-x,(d||u).z-z)
    if(distance<=range){found=u.id;range=distance}
  }
  return found
}

// The two wheel shoes travel on a powered transverse slide. Both tyres
// have run off the wedges before the slide can retract. The walkers
// clear the dogs first, then pivot only in the full-width aisle.
export function drawPose(u,t) {
  const slide=ease(t,.12,u.bike?.58:.72)
  const run=u.bike?ease(t,.58,.86):0
  return {x:mix(u.x,u.side*aisle,slide),z:mix(u.z,u.staging,run),
    yaw:u.heading*(1-ease(t,.72,1)),
    rail:slide*(1-ease(t,.86,1)), release:ease(t,0,.119)}
}

// Equal, opposed tangent arcs give the motorcycle a continuous heading
// through the dogleg past the aft chain anchors. A walker can crab across
// the deck, keeping its armour square to the slope.
export function lane(u,z,trim=0) {
  const offset=aisle-u.track, run=rampEntry-arcStart
  let x=aisle,yaw=0,steer=0
  if(u.bike){
    const radius=(run*run+offset*offset)/(4*offset)
    const t=clamp(z-arcStart,0,run), first=t<run/2
    const a=Math.asin((first?t:run-t)/radius)
    yaw=-u.side*a
    x=(first?aisle:u.track)+(first?-1:1)*radius*(1-Math.cos(a))
    steer=u.side*Math.atan(1.462/radius)*(ease(t,0,.35)-2*ease(t,run/2-.33,run/2+.33)+ease(t,run-.35,run))
  }else x-=offset*ease(z,hinge-2.32,hinge-1.02)
  // The deck marshal limits lateral trim while the APC is still abeam.
  const width=.32+.15*ease(z,hinge-1,hinge+.5)
  return {x:x*u.side-trim*width*ease(z,u.staging,u.staging+.85),z,yaw,steer}
}

export function groundAt(d,x,z,offset=0) {
  if(d.phase==='field')return ground+offset
  const u=vehicleById[d.id]
  if(d.phase==='draw'){
    // Height of the two stands above the deck. Wheels reach the slope
    // together, the walker's forefoot leaves its stand before the heel.
    // The roller shoe has a 391 mm run-out. Project each tyre radius
    // along its normal. Both foot treads clear the full-width wedge.
    const slope=.101/.391
    const h=u.bike?clamp(.114-(d.z-u.z-.301)*slope+offset*(Math.hypot(1,slope)-1),0,.114):
      clamp(.146-((u.x-x)*u.side-.501)*(.132/.742),0,.146)
    return deck+h+offset
  }
  return deck+rampHeight(z-hinge,offset)
}

export function vehicleHull(u,x,z,yaw,pad=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const r=u.radius+pad
  return u.bike?[[x-.684*s,z-.684*c,r],[x,z,r],[x+.684*s,z+.684*c,r]]:[[x,z,r]]
}
const nearRect=(x,z,r,x0,z0,x1,z1)=>Math.hypot(x-clamp(x,x0,x1),z-clamp(z,z0,z1))<r

export function clearOfVehicles(state,x,z,r=.28,except='') {
  if(!state.vehicles)return true
  for(const d of Object.values(state.vehicles)){
    if(d.id===except)continue
    for(const [px,pz,pr] of vehicleHull(vehicleById[d.id],d.x,d.z,d.yaw)){
      if(Math.hypot(px-x,pz-z)<pr+r)return false
    }
  }
  return true
}

// In the game the landing party and pallets are replaced by the actual
// site furniture, with the local origin translated to the ship frame.
export function obstruction(s,d,x,z,yaw) {
  const field=s.drivingGround
  for(const [px,pz,r] of vehicleHull(vehicleById[d.id],x,z,yaw,.06)){
    if(!clearOfVehicles(s,px,pz,r,d.id))return 'Vehicle ahead'
    if(field){
      if(px-r<field.left||px+r>field.right||pz-r<field.fore||pz+r>field.aft)return 'Survey boundary'
      for(const box of field.walls)if(nearRect(px,pz,r,...box))return 'Site obstruction'
    }else{
      if(Math.abs(px)+r>24.95||pz+r>111.5||pz-r< -28)return 'Apron boundary'
      for(const ob of apronObjects){
        const dx=px-ob.x,dz=pz-ob.z
        if(nearRect(dx*ob.c+dz*ob.s,dz*ob.c-dx*ob.s,r,-ob.halfX,-ob.halfZ,ob.halfX,ob.halfZ))
          return ob.height===2?'Ground crew':'Pallet ahead'
      }
      for(const box of driveWalls)if(nearRect(px,pz,r,...box))return pz>=hinge?'Align with ramp':'Hull clearance'
    }
    // Do not let the bike turn underneath the leaf or a closing cargo door.
    if(nearRect(px,pz,r,-10,hinge-1,10,toe+.05))return 'Align with ramp'
  }
  return ''
}

export function embark(s,id) {
  if(!s.landed||!available(s)||s.driver||!hasUnit(id))return false
  const u=vehicleById[id]
  s.vehicles??={}
  s.vehicles[id]??={id,x:u.x,z:u.z,yaw:u.heading,phase:'draw',t:0,
    speed:0,steer:0,distance:0,trim:0,trail:[],blocked:'',returning:false}
  s.driver=id
  s.ramp=true
  if(s.gateIndex?.ramp)s.gateIndex.ramp.open=true
  return true
}

export function leavePoint(s,d=driving(s)) {
  if(!d||d.phase!=='field'||Math.abs(d.speed)>.12||d.returning)return null
  const u=vehicleById[d.id]
  for(const gap of (u.bike?[1.91,1.49,1.12]:[2.42,1.94,1.53]))for(const delta of [Math.PI/2,-Math.PI/2,Math.PI,0,2.36,-2.36,.79,-.79]){
    const a=d.yaw+delta
    const x=d.x+gap*Math.sin(a),z=d.z+gap*Math.cos(a)
    const f=s.drivingGround
    if(!clearOfVehicles(s,x,z,.32))continue
    // The entire step out of the saddle must clear adjacent bikes and
    // fences. A clear landing point alone can be on the far side of a rail.
    let safe=true
    const steps=Math.ceil(gap/.2)
    for(let i=steps;i>0;i--){
      const px=mix(d.x,x,i/steps),pz=mix(d.z,z,i/steps)
      if(!clearOfVehicles(s,px,pz,.32,d.id)||(f ?
        px<f.left+.32||px>f.right-.32||pz<f.fore+.32||pz>f.aft-.32||
        f.walk.some(w=>nearRect(px,pz,.32,...w)) : !clearPad(px,pz))){
        safe=false
        break
      }
    }
    if(safe)return {x,z,yaw:angle(a+Math.PI)}
  }
  return null
}

export function dismount(s){
  const where=leavePoint(s)
  if(!where)return
  const d=driving(s)
  d.speed=d.steer=0
  // A parking pawl can engage between two animation frames. Don't
  // leave an unoccupied machine standing on one foot indefinitely.
  if(d.feet)delete d.feet
  s.driver=''
  return where
}

export function toggleReturn(s) {
  const d=driving(s)
  if(!d)return
  d.returning=!d.returning
  delete d.recallPace
  d.blocked=''
}

// Leave a sparse reversible track of free driving. Following the track
// back to the ramp avoids inventing a shortcut through a wall or a pallet.
// Prune loops and coalesce straight sections so long patrols fit the flight
// recorder. Keep both approaches to a tight corner and always keep the toe.
export const maxTrail=3072
function remember(d) {
  const path=d.trail, a=path.at(-1), b=path.at(-2)
  if(a&&Math.hypot(d.x-a[0],d.z-a[1])<=.29&&Math.abs(angle(d.yaw-a[2]))<=.143)return
  if(b&&Math.abs(angle(d.yaw-b[2]))<.002&&Math.abs(angle(a[2]-b[2]))<.002&&
    Math.hypot(d.x-b[0],d.z-b[1])<3&&
    Math.abs((d.x-b[0])*Math.cos(d.yaw)-(d.z-b[1])*Math.sin(d.yaw))<.0005)path.pop()
  if(path.length>16&&path.length%7===0){
    for(let i=1;i<path.length-8;i++){
      const p=path[i]
      if(Math.abs(p[0]-d.x)<.12&&Math.hypot(p[0]-d.x,p[1]-d.z)<.12&&Math.abs(angle(p[2]-d.yaw))<.09){
        path.length=i+1
        break
      }
    }
  }
  if(path.length>=maxTrail){
    // Drop only shallow midpoints in the oldest half, never the start.
    const relief=[]
    for(let i=1;i<path.length/2;i+=2){
      const [x,z,y]=path[i],l=path[i-1],r=path[i+1]
      relief.push([i,Math.hypot(x-(l[0]+r[0])/2,z-(l[1]+r[1])/2,angle(y-l[2])+angle(y-r[2]))])
    }
    const skip=new Set(relief.sort((a,b)=>a[1]-b[1]).slice(0,maxTrail/8).map(v=>v[0]))
    d.trail=path.filter((_,i)=>!skip.has(i))
  }
  d.trail.push([d.x,d.z,d.yaw,d.distance])
}
function recover(s,d,dt) {
  const u=vehicleById[d.id]
  const was=d.recallPace||0
  d.recallPace=approach(was,u.bike?4.7:2.6,dt*4.8)
  let remaining=dt*(was+d.recallPace)/2
  while(d.trail.length){
    const p=d.trail.at(-1), dx=p[0]-d.x,dz=p[1]-d.z,dy=angle(p[2]-d.yaw)
    const len=Math.max(Math.hypot(dx,dz),Math.abs(dy)*(u.bike?2:1.53))
    const t=min(1,remaining/(len||.000001))
    const x=d.x+dx*t,z=d.z+dz*t,yaw=d.yaw+dy*t
    const hit=obstruction(s,d,x,z,yaw)
    if(hit){d.blocked=hit;d.speed=0;d.returning=false;delete d.recallPace;return}
    d.x=x;d.z=z;d.yaw=yaw
    const sign=Math.sign(dx*Math.sin(yaw)+dz*Math.cos(yaw))
    d.distance+=sign*Math.hypot(dx,dz)*t
    d.speed=sign*d.recallPace
    d.steer=clamp(-dy/(len||1)*1.46,-.55,.55)*Math.sign(d.speed)
    if(t<1)return
    remaining-=len
    d.trail.pop()
  }
  d.phase='lane'
  delete d.recallPace
  d.speed=0
}

function fieldMove(s,u,d,dt,throttle,turn,brake,fast){
  // Complete the braking run and record those last metres before
  // engaging reverse. An in-place turn has zero wheel speed.
  if(d.returning){
    if(!d.speed||d.recallPace!==undefined)return recover(s,d,dt)
    brake=true
  }
  const old=d.speed
  const target=throttle*(throttle<0?(u.bike?3.8:2.3):u.speed*(fast?1:u.bike?.69:.77))
  const power=brake?13:throttle*old<0?8:throttle?u.bike?4.5:3.7:u.bike?4:5
  d.speed=approach(old,brake?0:target,power*dt)
  const step=dt*(old+d.speed)*.5
  const steer=u.bike?turn*.58/(1+.016*d.speed*d.speed):turn
  d.steer=approach(d.steer,steer,dt*(u.bike?2.7:5.5))
  const delta=u.bike?-Math.tan(d.steer)*step/1.462:-d.steer*dt*(u.id==='mule'?1.55:1.88)
  const yaw=angle(d.yaw+delta)
  const x=d.x+Math.sin(d.yaw+.5*delta)*step,z=d.z+Math.cos(d.yaw+.5*delta)*step
  // Back straight onto the marshaller's line when driving in reverse.
  if(d.z>=rollOut&&z<rollOut&&step<0&&Math.abs(x-u.track*u.side)<.55&&Math.abs(yaw)<.37){
    d.trim=clamp((u.track*u.side-x)/.47,-1,1)
    d.phase='lane'
    d.trail.length=0
    Object.assign(d,lane(u,rollOut,d.trim))
    return
  }
  const hit=obstruction(s,d,x,z,yaw)
  if(hit){d.blocked=hit;d.speed=0;return}
  d.distance+=step
  d.x=x;d.z=z;d.yaw=yaw
  remember(d)
}

function guide(s,u,d,dt,throttle,turn,brake) {
  if(d.phase==='draw'){
    const t=clamp(d.t+dt*(brake?0:d.returning?-1:1)/u.draw)
    const p=drawPose(u,t)
    const sign=d.returning?-1:1
    const travel=u.bike?p.z-d.z:sign*Math.hypot(p.x-d.x,p.z-d.z)
    d.distance+=travel
    d.speed=travel/dt
    Object.assign(d,{x:p.x,z:p.z,yaw:p.yaw,t})
    if(t===1&&!d.returning){d.phase='lane';d.speed=0}
    if(t===0&&d.returning){
      delete s.vehicles[d.id]
      s.driver=''
      return 'stowed'
    }
    return
  }
  const target=d.returning?-1:throttle
  const speed=target*(u.bike?3.35:u.id==='mule'?1.85:2.25)
  d.speed=approach(d.speed,brake?0:speed,(brake?9:4.8)*dt)
  const next=d.z+Math.cos(d.yaw)*d.speed*dt
  d.trim=approach(d.trim,d.returning?0:turn,dt*1.8*min(1,Math.abs(d.speed)))
  const p=lane(u,clamp(next,u.staging,rollOut),d.trim)
  if(p.z>hinge-2.8&&s.rampProgress!==1){d.speed=0;d.blocked='Lowering ramp';return}
  if(d.speed>0&&p.z>toe-1.6){
    const hit=obstruction(s,d,p.x,rollOut,0)
    if(hit){d.speed=0;d.blocked=hit;return}
  }
  const height=groundAt(d,p.x,p.z)-groundAt(d,d.x,d.z)
  d.distance+=Math.sign(d.speed)*Math.hypot(p.x-d.x,p.z-d.z,height)
  Object.assign(d,p)
  if(next>=rollOut&&d.speed>0){d.phase='field';remember(d)}
  else if(next<=u.staging&&d.speed<0){
    d.phase='draw';d.t=1;d.returning=true;d.speed=0
  }
}

// Cap individual wheel advances to 12 cm even on slow hardware.
export function stepVehicle(s,seconds,input={}) {
  const d=driving(s)
  if(!d)return
  const u=vehicleById[d.id]
  const throttle=clamp(input.throttle||0,-1,1),turn=clamp(input.steer||0,-1,1)
  if(d.returning&&(input.brake||throttle>0||turn||d.phase==='field'&&throttle<0)){
    d.returning=false
    delete d.recallPace
  }
  d.blocked=''
  let left=clamp(seconds,0,.2)
  while(left>1e-9){
    const dt=min(left,1/120)
    left-=dt
    const {x,z,yaw}=d
    if(d.phase==='field')fieldMove(s,u,d,dt,throttle,turn,input.brake,input.fast)
    else if(guide(s,u,d,dt,throttle,turn,input.brake)==='stowed')return 'stowed'
    if(!u.bike)advanceFeet(d,x,z,yaw,dt)
    if(d.blocked)break
  }
}

// Keep the bearing foot fixed in world space, including turns in place
// and the step sideways behind the carrier. A stopped frame finishes its
// current step and brings the trailing foot in before the pilot can leave.
function stance(x,z,yaw,side){
  return [x+side*.38*Math.cos(yaw),z-side*.38*Math.sin(yaw),yaw,0]
}

export function advanceFeet(d,x,z,yaw,dt){
  const a=d.feet??={1:stance(x,z,yaw,1),'-1':stance(x,z,yaw,-1),side:1}
  const dx=d.x-x,dz=d.z-z,dy=angle(d.yaw-yaw)
  const rate=(Math.hypot(dx,dz)+Math.abs(dy)*.47)/dt
  if(!a.from){
    let side=a.side
    const error=i=>{
      const to=stance(d.x,d.z,d.yaw,i),from=a[i]
      return Math.hypot(to[0]-from[0],to[1]-from[1])+Math.abs(angle(to[2]-from[2]))*.1
    }
    const threshold=rate>.001?.013:.006
    if(error(side)<threshold){
      if(error(-side)<threshold)return
      side=a.side=-side
    }
    a.from=a[side].slice()
    a.t=0
    a.duration=clamp(.435/max(rate,.01),.123,.245)
    a.reach=rate>.001?.5:0
  }
  const side=a.side, foot=a[side]
  const duration=min(a.duration,.49/max(rate,.01))
  a.t=min(1,a.t+dt/duration)
  const ahead=a.reach*duration/dt
  const end=stance(d.x+dx*ahead,d.z+dz*ahead,d.yaw+dy*ahead,side)
  const t=ease(a.t)
  foot[0]=mix(a.from[0],end[0],t)
  foot[1]=mix(a.from[1],end[1],t)
  foot[2]=a.from[2]+angle(end[2]-a.from[2])*t
  foot[3]=Math.sin(Math.PI*a.t)*(d.phase==='draw'?.174:.124)
  if(a.t===1){
    foot[3]=0
    a.from=null
    a.side=-side
  }
}
