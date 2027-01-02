// Apply rigid motion to the real castings. Each exported part carries a
// world-space hinge and the original orientation of its P1/S1 cradle.
import {Vector3,Quaternion} from 'three'
import {vehicles,drawPose,groundAt,ease,hinge,toe,rollOut} from './control/vehicles.js'
import {driveWalls} from './control/apron.js'

const v=(...args)=>new Vector3(...args)
const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1),steerer=v(0,.738,-.339).normalize()
const turn=(axis,a)=>new Quaternion().setFromAxisAngle(axis,a)
const between=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
const tilt=(a,b)=>turn(Y,a).multiply(turn(X,b))
const neutral=new Quaternion()
const clamped=x=>Math.max(-1,Math.min(1,x))
const half=.731, tyre=.331

// Radii on the inclined ramp are measured normal to the plate. Solve for
// the projected wheelbase across the cylindrical crest and the toe hinge.
export function axles(d) {
  const bank=clamped(d.steer*d.speed*d.speed/14.32)*.48
  // A banked wheel rides on its shoulder. The swept fork also changes
  // the front wheel's camber while the rider turns the bars.
  const camber=turn(Z,bank).multiply(turn(steerer,-d.steer))
  const support=s=>tyre*Math.sqrt(1-s*s)+.047*Math.abs(s)
  const frontRadius=support(X.clone().applyQuaternion(camber).y)
  const rearRadius=support(Math.sin(bank))
  let pitch=0,front,rear
  for(let i=0;i<6;i++){
    const dz=Math.cos(d.yaw)*Math.cos(pitch)*half
    front=groundAt(d,d.x,d.z+dz,frontRadius)
    rear=groundAt(d,d.x,d.z-dz,rearRadius)
    pitch=Math.asin(clamped((rear-front)/(2*half)))
  }
  return {pitch,bank,front,rear,y:(front+rear)/2}
}

function cycle(u,d,rig,write,occupied) {
  const {pitch,y,bank}=axles(d)
  const level=tilt(d.yaw,pitch)
  const frame=level.clone().multiply(turn(Z,bank))
  const front=frame.clone().multiply(turn(steerer,-d.steer))
  const spin=turn(X,d.distance/tyre)
  const base=v(d.x,y,d.z).addScaledVector(Y.clone().applyQuaternion(frame),-tyre)
  const relative=(name,q=frame)=>rig[name].local.clone().applyQuaternion(q).add(base)
  write('body',base,frame)
  write('pilot',base,frame)
  // Interpolate the two adjacent steering poses. The neutral pose is
  // the original mesh, with both gloves already on the grips.
  for(const blend of rig.gloves){
    const stops=rig.pilot.steering
    for(let i=0;i<stops.length;i++)blend[i]=Math.max(0,1-Math.abs(d.steer-stops[i])/(stops[1]-stops[0]))
  }
  write('rear',relative('rear'),frame.clone().multiply(spin))
  const fork=relative('fork')
  write('fork',fork,front)
  write('front',rig.front.local.clone().sub(rig.fork.local).applyQuaternion(front).add(fork),front.multiply(spin))
  const retract=occupied?ease(d.t,.025,.12):.084
  write('stand',relative('stand'),frame.clone().multiply(turn(X,1.17*retract)))
}

// A rigid sole bridges a local change of slope. Never push a heel or toe
// into the deck just to make the centre of a foot coincide with the floor.
export function footPose(d,side) {
  const [x,z,yaw,up]=d.feet?.[side]??
    [d.x+side*.38*Math.cos(d.yaw),d.z-side*.38*Math.sin(d.yaw),d.yaw,0]
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  const at=t=>groundAt(d,x+t*dx,z+t*dz)
  const pitch=Math.atan2(at(-.334)-at(.334),.668)
  const slope=Math.tan(pitch)
  const plane=Math.max(at(0),at(-.334)-slope*.334,at(.334)+slope*.334,
    at(-.17)-slope*.17,at(.17)+slope*.17)
  const q=tilt(yaw,pitch)
  const ankle=v(0,.306,-.092).applyQuaternion(q).add(v(x,plane+up,z))
  return {ankle,q,up,x,z,y:plane,yaw,pitch}
}

function walker(u,d,rig,write) {
  const heading=turn(Y,d.yaw)
  const legs=rig.legs
  let h=groundAt(d,d.x,d.z)
  const left=footPose(d,1),right=footPose(d,-1)
  const weight=left.up-right.up
  const shift=-.31*weight
  const pelvis=v(shift,0,0).applyQuaternion(heading).add(v(d.x,0,d.z))
  // The pelvis follows the lower of the two reach limits. A downhill foot
  // can then take the load without separating a knee or stretching a shin.
  h-=Math.abs(weight)*.185
  for(const l of legs){
    l.foot=l.side==='L'?left:right
    l.socket.copy(l.hip).applyQuaternion(heading).add(pelvis)
    const {x,z}=l.socket, a=l.foot.ankle
    const height=Math.sqrt(Math.max(0,(l.top+l.bottom-.006)**2-(x-a.x)**2-(z-a.z)**2))
    h=Math.min(h,a.y+height-l.hip.y)
  }
  pelvis.y=h
  write('body',pelvis,heading)
  if(rig.pilot)write('pilot',pelvis,heading)
  for(const l of legs){
    const hip=l.socket
    hip.y+=h
    const {ankle,q}=l.foot
    const path=ankle.clone().sub(hip), length=path.length()
    const axial=(l.top*l.top-l.bottom*l.bottom+length*length)/(2*length)
    const bend=Math.sqrt(Math.max(0,l.top*l.top-axial*axial))
    const axis=path.normalize(),normal=l.chord.clone().applyQuaternion(heading)
    const pole=l.bend.clone().applyQuaternion(heading).applyQuaternion(between(normal,axis))
    const knee=hip.clone().addScaledVector(axis,axial).addScaledVector(pole,bend)
    const thigh=between(l.upper.clone().applyQuaternion(heading),knee.clone().sub(hip)).multiply(heading)
    const shin=between(l.lower.clone().applyQuaternion(heading),ankle.clone().sub(knee)).multiply(heading)
    write('thigh'+l.side,hip,thigh)
    write('shin'+l.side,knee,shin)
    write('foot'+l.side,ankle,q)
    const swing=clamped(ankle.clone().sub(hip).dot(Z.clone().applyQuaternion(heading))*3)
    write('arm'+l.side,l.arm.clone().applyQuaternion(heading).add(pelvis),
      heading.clone().multiply(turn(X,swing*(u.id==='mule'?.072:.107))))
  }
}

export function bindVehicles(meta,mount) {
  const parts=mount(meta.fieldRig??[]), rigs={}
  for(const e of parts){
    const rig=rigs[e.unit]??={}
    rig[e.joint]=e
  }
  for(const u of vehicles){
    const rig=rigs[u.id]
    if(!rig)continue
    const unturn=turn(Y,-u.heading), origin=v(...rig.body.pivot)
    rig.parts=Object.values(rig)
    for(const e of rig.parts){
      e.local=v(...e.pivot).sub(origin).applyQuaternion(unturn)
      e.node.userData.fieldUnit=e.unit
    }
    rig.write=(name,position,q)=>{
      const node=rig[name].node
      node.position.copy(position)
      node.quaternion.copy(q).multiply(unturn)
    }
    if(u.bike){
      rig.gloves=[]
      if(rig.pilot.steering)rig.pilot.node.traverse(mesh=>{
        if(mesh.morphTargetInfluences)rig.gloves.push(mesh.morphTargetInfluences)
      })
    }else rig.legs=['L','R'].map(side=>{
      const hip=rig['thigh'+side].local, mid=rig['shin'+side].local, ankle=rig['foot'+side].local
      const upper=mid.clone().sub(hip), lower=ankle.clone().sub(mid)
      const chord=ankle.clone().sub(hip).normalize()
      const bend=upper.clone().addScaledVector(chord,-upper.dot(chord)).normalize()
      return {hip,upper,lower,chord,bend,side,socket:v(),arm:rig['arm'+side].local,
        top:upper.length(),bottom:lower.length()}
    })
  }
  function update(s) {
    const survey=s.tally?.field??(!s.load||s.load==='apc')
    for(const u of vehicles){
      const r=rigs[u.id]
      if(!r)continue
      const d=survey&&s.vehicles?.[u.id]
      if(!d&&r.atRest===survey)continue
      r.atRest=d?null:survey
      for(const {node,pivot,joint} of r.parts){
        node.userData.released=!!d
        node.visible=survey&&(joint!=='pilot'||s.driver===u.id&&s.driveCam!=='visor')
        if(!d){
          node.position.fromArray(pivot)
          node.quaternion.copy(neutral)
          node.scale.setScalar(1)
        }
      }
      if(!d)continue
      const {release,rail}=drawPose(u,d.t)
      r.lead.node.scale.x=1-.86*release
      if(u.bike){
        r.shoes.node.position.x=u.x+(u.side*3.52-u.x)*rail
        cycle(u,d,r,r.write,s.driver===u.id)
      }else{
        r.dogs.node.position.y=r.dogs.pivot[1]-.123*release
        r.yoke.node.position.x=r.yoke.pivot[0]+u.side*.257*release
        walker(u,d,r,r.write)
      }
    }
  }
  return {update,parts,rigs}
}

// Limit the chase boom at walls, even with the camera swung sideways.
export function boomLength(x,z,dx,dz,walls){
  let stop=1
  for(const [x0,z0,x1,z1] of walls){
    const ax=dx||1e-8,az=dz||1e-8
    const p=(x0-.18-x)/ax,q=(x1+.18-x)/ax,r=(z0-.18-z)/az,t=(z1+.18-z)/az
    const entry=Math.max(Math.min(p,q),Math.min(r,t))
    if(entry>0&&entry<=Math.min(Math.max(p,q),Math.max(r,t)))stop=Math.min(stop,entry)
  }
  return stop
}

// One physical lens is used by the ship viewer and the game. In the hold
// the camera follows the aisle instead of sweeping through the carrier
// when the driver turns around the last pair of chains.
export function driveCamera(camera,s) {
  const d=s.vehicles[s.driver],u=vehicles.find(a=>a.id===d.id)
  const external=d.phase==='field'
  const behind=external&&d.z>=rollOut-.1&&Math.abs(d.x)<3.3&&Math.cos(d.yaw)>.84
  const outdoor=external?(behind?ease(d.z,rollOut,rollOut+3):1):0
  const high=groundAt(d,d.x,d.z)
  const h=u.bike?1.05:1.54
  let fov=64, eye=camera.position
  const forward=v(Math.sin(d.yaw),0,Math.cos(d.yaw))
  const target=v(d.x,high+h,d.z)
  const look=s.driveLook||0, lift=s.drivePitch||0
  if(s.driveCam==='visor'){
    const sight=u.bike?1.594:u.id==='aegis'?2.45:2.346
    const centres=u.bike&&axles(d)
    const downhill=u.bike?centres.pitch:
      Math.atan2(groundAt(d,d.x,d.z-.85)-groundAt(d,d.x,d.z+.85),1.7)
    if(u.bike){
      const frame=tilt(d.yaw,downhill).multiply(turn(Z,centres.bank))
      eye.copy(v(0,sight-tyre,.067).applyQuaternion(frame)).add(v(d.x,centres.y,d.z))
    }else eye.set(d.x,high+sight,d.z).addScaledVector(forward,u.id==='mule'?.461:.63)
    target.copy(eye).add(v(Math.sin(d.yaw+look),-Math.tan(downhill+.16-lift),Math.cos(d.yaw+look)))
    fov=79
  }else{
    const front=s.driveCam==='front'
    const progress=ease(d.t,.1,.85)
    const range=(u.bike?3.86:4.53)+outdoor*.96+(front?1.08:0)
    const swing=external?look:clamped(look)*.21
    const azimuth=(external?d.yaw:0)+(front?Math.PI:0)+swing
    const x=d.x-range*Math.sin(azimuth)
    const z=d.z-range*Math.cos(azimuth)
    const eyeZ=external?z:Math.max(61.535,z)
    const laneX=u.side*(3.47-(front?3.11:1.94)*ease(eyeZ,hinge-3.28,hinge-.15))
    const rack=d.phase==='draw'
    const guide=laneX-(front?-1:1)*range*Math.sin(swing)
    const eyeX=guide+(x-guide)*outdoor
    const overRamp=behind&&eyeZ>=hinge-1&&eyeZ<toe&&Math.abs(eyeX)<3.25
    const floor=groundAt(overRamp||rack?{phase:'lane'}:d,eyeX,eyeZ)
    const close=ease(eyeZ,hinge-1,hinge+1.5)
    const ceiling=(u.bike?2.3:3.34)-close*.42
    const angle=lift*range
    eye.set(eyeX,floor+Math.max(.58,Math.min(external?6.8:ceiling+.46,
      (front?u.bike?1.1:1.54:ceiling)+angle)),eyeZ)
    if(rack&&!front){
      eye.x-=u.side*(1-progress)*.72
      eye.y+=u.bike?.56*progress*(1-ease(d.t,.79,1)):.12*(1-progress)
    }
    if(external&&!overRamp){
      const walls=s.drivingGround?.walls??driveWalls
      const t=boomLength(d.x,d.z,eye.x-d.x,eye.z-d.z,walls)
      eye.x=d.x+(eye.x-d.x)*t
      eye.z=d.z+(eye.z-d.z)*t
      if(t<.75)eye.y=Math.max(eye.y,high+u.height+.58+(1-t)*.72)
    }
    if(!front)target.addScaledVector(forward,1.65*progress)
    fov=front?51:u.bike?65+7*(1-ease(d.z,u.staging,u.staging+2)):64
  }
  if(camera.view?.enabled)camera.clearViewOffset()
  camera.near=.032
  camera.fov=Math.min(98,fov+Math.max(0,1.4-camera.aspect)*13)
  camera.up.set(0,1,0)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
  s.position=eye.toArray()
  s.yaw=Math.atan2(target.x-eye.x,eye.z-target.z)
  s.zone=!external&&eye.z<hinge-.78?'deck':
    eye.z>=hinge-.78&&eye.z<toe&&Math.abs(eye.x)<4.5?'ramp':'apron'
}
