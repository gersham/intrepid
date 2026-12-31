// The loading register drives the model, operator's tally and cutaway.
import {Matrix4} from 'three'
import {manifest,transform,handlingTime} from './control/freight.js'
import {cycle} from './control/roof.js'
import design from '../ship.json' with {type:'json'}

const clamp=t=>Math.min(1,Math.max(0,t))
const [halfX,halfZ]=design.freight.fittings.map(d=>d/2)
function spindles(seat){
  const heads=[]
  seat.node.traverse(group=>{
    if(!group.userData.twistHead)return
    group.traverse(mesh=>{
      if(!mesh.isInstancedMesh)return
      for(let i=0;i<mesh.count;i++){
        // gltfpack can shift each quantised mesh origin. Turn about the
        // surveyed socket centre rather than the vertex quantisation centre.
        const local=new Matrix4()
        mesh.getMatrixAt(i,local)
        const x=Math.sign(local.elements[12])*halfX
        const z=Math.sign(local.elements[14])*halfZ
        local.elements[12]-=x
        local.elements[14]-=z
        heads.push({mesh,i,x,z,local})
      }
    })
  })
  if(heads.length<4)throw new Error('Missing twistlocks on '+seat.slot)
  return heads
}

export function bindHandling(meta,ship,mount) {
  const cargoRig=mount(meta.loadRig??[]), hatch=mount(meta.roof??[])
  const vehicle=meta.apc&&ship.getObjectByName(meta.apc)
  const mat=new Matrix4()
  let lastKey,lastProgress
  for(const r of cargoRig)if(['seat','upper','spreader'].includes(r.role))r.heads=spindles(r)

  function load(s,dt) {
    const ready=s.handling&&s.landed&&s.rampProgress===1&&
      s.gateIndex.cargoP.progress===1&&s.gateIndex.cargoS.progress===1
    if(ready&&s.loadingRun) {
      s.handlingAt=clamp(s.handlingAt+dt/handlingTime)
      if(s.handlingAt===1)s.loadingRun=false
    }
    const phase=ready?s.handlingAt:null
    const key=s.handling?'empty':s.load||'apc'
    if(phase===lastProgress&&key===lastKey)return
    lastProgress=phase
    lastKey=key
    const tally=manifest(key,phase)
    s.tally=tally
    if(vehicle)vehicle.visible=tally.vehicle
    for(const r of cargoRig) {
      const pos=transform(r,tally), n=r.node
      n.visible=!!pos
      if(!pos)continue
      n.position.set(pos.x,pos.y,pos.z)
      n.scale.y=pos.scale??1
      n.rotation.x=pos.angle??0
      if(r.heads&&pos.turn!==r.turn){
        for(const {mesh,i,x,z,local} of r.heads){
          // The four occupied patrol stations start with their cams turned.
          mat.makeRotationY(pos.turn-(r.locked?Math.PI/2:0)).multiply(local)
          mat.elements[12]+=x
          mat.elements[14]+=z
          mesh.setMatrixAt(i,mat)
          mesh.instanceMatrix.needsUpdate=true
        }
        r.turn=pos.turn
      }
    }
  }

  function lift(s,dt) {
    const up=s.landed&&s.roofUp
    s.roofProgress=s.landed?clamp((s.roofProgress||0)+(up?dt:-dt)/design.roofLift.seconds):0
    const pose=cycle(s.roofProgress)
    for(const {role,side,node,pivot} of hatch) {
      const p=node.position.fromArray(pivot)
      if(role==='outer'){p.x+=side*pose.outer;p.y+=pose.release}
      if(role==='inner')p.x+=side*pose.inner
      if(role==='platen')p.y+=pose.travel
      if(role==='filler')p.y+=pose.filler
      if(role==='columns'){
        node.visible=pose.columns>1
        node.scale.y=pose.columns
      }
    }
  }
  return {cargoRig,hatch,vehicle,update(s,dt){load(s,dt);lift(s,dt)}}
}
