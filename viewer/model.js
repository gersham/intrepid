import { Vector3, Vector2, Quaternion, Raycaster, MathUtils } from 'three'
import { bindVehicles } from './vehicles.js'
import { bindHandling } from './handling.js'
import { inAtmosphere } from './environments.js'
import { tankInspection } from './tanks.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { joinedLayer } from './stage/join.js'
import design from '../ship.json' with {type:'json'}
import meta from './payload/manifest.json' with {type:'json'}
import {initializeGates, advanceGates, liftGates, refreshGates, gateAtPoint} from './control/gates.js'

// The bundle can be opened as a local file, including on a laptop without internet access.
// A binary payload is also available for import in other tools.
export async function loadBinary(progress) {
  if(!globalThis.SC07_DATA && /^https?:$/.test(location.protocol)) {
    // Couple the cache entry to this exact set of pivots and navigation data.
    const version=typeof __INTREPID_REV__==='string'?'?v='+__INTREPID_REV__:''
    const response=await fetch('payload/Intrepid.glb'+version)
    if(!response.ok) throw new Error('Ship file unavailable ('+response.status+'). Reload to retry.')
    const size=Number(response.headers.get('content-length'))
    if(!response.body||!size||response.headers.get('content-encoding'))return response.arrayBuffer()
    const bytes=new Uint8Array(size)
    const reader=response.body.getReader()
    let offset=0
    while(true) {
      const {done,value}=await reader.read()
      if(done)break
      bytes.set(value,offset)
      offset+=value.byteLength
      progress(.08+.42*offset/size)
    }
    if(offset!==size)throw new Error('The ship download was interrupted. Reload to retry.')
    return bytes.buffer
  }
  const payload = globalThis.SC07_DATA || await new Promise((resolve,reject) => {
    const script = document.createElement('script')
    script.src = 'payload/scout.js'
    script.async = true
    script.onload = () => { script.remove(); resolve(globalThis.SC07_DATA) }
    script.onerror = () => { script.remove(); reject(new Error('Could not open the ship data. Keep the payload folder next to this page.')) }
    document.head.append(script)
  })
  if (!payload || payload.length<100) throw new Error('Ship data is missing from this copy.')
  const total = payload.length
  const size = total*.75 - (payload.endsWith('==')?2:payload.endsWith('=')?1:0)
  const bytes = new Uint8Array(size)
  const stride = 4*1024*1024
  for (let offset=0;offset<total;offset+=stride) {
    const code=payload.slice(offset,offset+stride)
    const p=offset*.75
    if (typeof bytes.setFromBase64==='function') bytes.subarray(p).setFromBase64(code)
    else {
      const s=atob(code)
      for (let j=0;j<s.length;j++) bytes[p+j]=s.charCodeAt(j)
    }
    progress(.08+.42*Math.min(1,(offset+stride)/total))
    if ((offset/stride)%3===2) await new Promise(r=>requestAnimationFrame(r))
  }
  globalThis.SC07_DATA=null
  return bytes.buffer
}
export async function parseShip(binary,suitMaps) {
  await MeshoptDecoder.ready
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // Both files must work alone, but the apron crew and shipboard racks use
  // the same three full-size images. Share their decode and GPU upload for
  // this viewer only. The release test checks byte identity in both GLBs.
  if (suitMaps) loader.register(parser=>{
    const suit=parser.json.materials?.find(m=>m.name==='surfaceSuit')
    const pbr=suit?.pbrMetallicRoughness
    const keys=new Map([
      [pbr?.baseColorTexture?.index,'base'],
      [pbr?.metallicRoughnessTexture?.index,'metalrough'],
      [suit?.normalTexture?.index,'normal']
    ])
    return {
      name:'IntrepidSuitMaps',
      loadTexture(index) {
        const key=keys.get(index)
        if (!key) return null
        if (!suitMaps.has(key)) suitMaps.set(key,parser.loadTexture(index))
        return suitMaps.get(key)
      }
    }
  })
  const {scene,scenes}=await loader.parseAsync(binary, '')
  // Keep the default glTF scene usable in external viewers. Fittings from
  // the alternate scene join the same coordinate system for live swaps.
  for(const alternate of scenes)if(alternate!==scene)scene.add(...[...alternate.children])
  scene.updateMatrixWorld(true)
  return scene
}

export function bindShip(ship,state) {
  initializeGates(state)
  const v=new Vector3()
  const doors=meta.doors.map(d=>{
    const node=ship.getObjectByName(d.name)
    if(!node || node.position.distanceTo(v.fromArray(d.pivot))>.001) throw new Error('The magazine hinges do not match the supplied ship file.')
    return {...d,node}
  })
  const mount = moving => moving.map(e=>{
    const node=ship.getObjectByName(e.name)
    const pivot=e.pivot||[0,0,0]
    if(!node||node.position.distanceTo(v.fromArray(pivot))>.001)throw new Error('Incorrect pivot for '+e.name)
    return {...e,node,pivot}
  })
  const handling=bindHandling(meta,ship,mount)
  const field=bindVehicles(meta,mount)
  const arms=mount(meta.landing||[]), lock=mount(meta.lock||[])
  const panel=lock.find(e=>e.button)?.node
  const indicators=new Map()
  let shown
  function carLights(s) {
    if(!panel)return
    const inMotion=s.lockProgress!==(s.lift?1:0)
    const phase=!s.landed?'off':inMotion?'transit':s.lift?'deck':'surface'
    if(phase===shown)return
    shown=phase
    if(!indicators.size)panel.traverse(m=>{
      const material=m.material
      if(material?.name?.startsWith('car')&&material.color)
        indicators.set(material,{key:material.name,lit:material.color.clone()})
    })
    for(const [mat,{key,lit}] of indicators){
      const on=key==='carTravel'?inMotion:key==='carReady'?!inMotion:
        key==='carDeck'?s.lift:key==='carSurface'?!s.lift:false
      mat.color.copy(lit).multiplyScalar(s.landed&&on?1:.025)
    }
  }
  const cargo=mount(meta.deployment?.cargo||[]), cabin=mount(meta.deployment?.cabin||[])
  const fittings = [

    ...['bunks','bridgeSeats','shopSeats'].map(kind=>[kind,cabin.filter(e=>e.kind===kind),kind==='bunks'?2.4:1.25])
  ]
  const consoles=mount(meta.consoles??[])
  const scoops=mount(meta.scoops)
  const fuel=mount(meta.fuel??[])
  let stroke
  function intakes(dt,state) {
    const open=inAtmosphere(state)
    // First frame is already in the requested environment. Subsequent
    // transitions and reversals advance the same uneased 1.65 s clock.
    const next=MathUtils.clamp((stroke??Number(open))+(open?dt:-dt)/1.65,0,1)
    if(next===stroke)return
    stroke=next
    state.pose.scoops=MathUtils.smoothstep(next,0,1)
    // Draw each strip aft into the swept wing before the upper and
    // lower stacks part. Reversals follow exactly the same two tracks.
    const recess=MathUtils.smoothstep(next,0,.36)
    const slide=MathUtils.smoothstep(next,.36,1)
    for(const {node,delta,setback,inboard} of scoops){
      node.position.x=inboard*recess
      node.position.z=setback*recess
      node.position.y=delta*slide
    }
  }
  const travel={}
  function deploy(dt,state) {
    const pose=state.pose??={}
    for(const unit of consoles){
      const active=state.seat?.id===unit.seat
      const k=unit.progress??Number(active)
      unit.progress=MathUtils.clamp(k+(active?dt:-dt)/.63,0,1)
      unit.node.position.y=-unit.drop*MathUtils.smoothstep(unit.progress,0,1)
    }
    for(const [key,items,duration] of fittings){
      const out=state[key]
      const prior=travel[key]??(out?1:0)
      // Reverse at the exact current parameter, including through the easing.
      const next=MathUtils.clamp(prior+(out?dt:-dt)/duration,0,1)
      if(travel[key]===next&&pose[key]!==undefined)continue
      travel[key]=next
      pose[key]=MathUtils.smoothstep(next,0,1)
      for(const e of items)e.node.rotation[e.axis]=e.angle*pose[key]
    }
  }
  const leaf=arms.find(e=>e.leaf)
  const rams=arms.filter(e=>e.stroke!==undefined)
  const flap=arms.find(e=>e.flap)
  // The deck pin follows a circle. Aim the head at that pin on every frame.
  // Linear interpolation between the two end positions would pull the rod free.
  function ramAt(pitch) {
    const [along,up]=leaf.shoe, c=Math.cos(pitch), s=Math.sin(pitch)
    const y=leaf.pivot[1]+along*s+up*c-leaf.head[1]
    const z=leaf.pivot[2]+along*c-up*s-leaf.head[2]
    return {y,z,angle:Math.atan2(y,z),length:Math.hypot(y,z)}
  }
  const folded=leaf&&ramAt(leaf.stow)
  let progress=-1
  function ramp(dt,state,snap) {
    if(!leaf)return
    const down=state.landed&&state.ramp!==false
    // A game checkpoint includes the actuator position, even halfway down.
    const next=state.rampActuator??(snap ? (down?1:0) : MathUtils.clamp(progress+(down?dt:-dt)/6.25,0,1))
    if(next===progress)return
    state.rampProgress=progress=next
    const angle=leaf.angle*MathUtils.smoothstep(next,0,1)
    leaf.node.rotation.x=angle
    if(flap){
      // Folded on the tread for the first half of the drop. It then swings
      // over its pin and lands with the leaf. Closing runs the same path back.
      const a=leaf.stow-angle, k=MathUtils.smoothstep(MathUtils.smoothstep(next,0,1),flap.start,1)
      flap.node.position.y=leaf.pivot[1]+flap.along*Math.sin(a)+flap.up*Math.cos(a)
      flap.node.position.z=leaf.pivot[2]+flap.along*Math.cos(a)-flap.up*Math.sin(a)
      flap.node.rotation.x=angle+flap.fold*k
    }
    const now=ramAt(leaf.stow-angle)
    for(const e of rams) {
      e.node.rotation.x=folded.angle-now.angle
      const d=(now.length-folded.length)*e.stroke/now.length
      e.node.position.fromArray(e.pivot)
      e.node.position.y+=d*now.y
      e.node.position.z+=d*now.z
    }
  }
  const sliders=mount(meta.gates??[])
  const mechanisms=mount(meta.mechanisms??[])
  const packs=Object.entries(meta.modules??{}).map(([name,slot])=>({...slot,node:ship.getObjectByName(name)}))
  const q=new Quaternion(), up=new Vector3(0,1,0), bearing=new Vector3()
  function refit(state) {
    for(const e of packs)e.node.visible=state.packs[e.bay]===e.pack
    for(const {node,gate,pivot,steps,host} of mechanisms){
      const t=state.gateIndex[gate].time
      node.position.fromArray(pivot)
      node.quaternion.identity()
      for(const step of steps){
        const f=MathUtils.smoothstep(t,step.start,step.end)
        if(step.by)node.position.addScaledVector(v.fromArray(step.by),f)
        else node.quaternion.premultiply(q.setFromAxisAngle(v.fromArray(step.axis),step.angle*f))
      }
      if(host==='separate')node.position.y-=design.escapePod.release*state.gateIndex.separate.progress
    }
  }
  // The contact plane for every shoe was solved against the quantized
  // terrain in the GLB manifest. Springs take up the vertical stroke.
  function tread(e) {
    const [rise,a,b]=e.bed
    const p=bearing.fromArray(e.contact), n=e.node
    if(e.spring){
      const k=1-rise/meta.terrain.travel
      n.scale[e.axis==='z'?'x':'y']=k
      n.position.y=p.y+(n.position.y-p.y)*k
    }else{
      q.setFromUnitVectors(up,v.set(-a,1,-b).normalize())
      n.quaternion.premultiply(q)
      n.position.sub(p).applyQuaternion(q).add(p)
      n.position.y+=rise
    }
  }
  const gateNodes=new Map()
  for(const part of [...sliders,...fuel,...mechanisms])gateNodes.set(part.node,part.gate)
  cargo.forEach(part=>gateNodes.set(part.node,part.pivot[0]<0?'cargoP':'cargoS'))
  doors.forEach((part,k)=>gateNodes.set(part.node,part.gate??'lid'+(k+1)))
  for(const part of lock)if(part.action==='close'||part.action==='open')
    gateNodes.set(part.node,part.action==='close'?'upper':'lower')
  if(leaf)gateNodes.set(leaf.node,'ramp')
  if(flap)gateNodes.set(flap.node,'ramp')
  let first=true, cycle=state.lift?1:0, deployed=null, onRocks=false
  function landing(dt,state) {
    const landed=!!state.landed
    const arrive=!!state.dockArrival
    if(!landed)state.lift=false
    const depart=!landed&&deployed===true
    state.dockArrival=false
    if(arrive)cycle=0
    ramp(dt,state,landed!==deployed||arrive)
    const rough=landed&&!!state.rough
    if(landed!==deployed||rough!==onRocks){
      onRocks=rough
      for(const e of arms){
        if(e.leaf||e.flap||e.stroke!==undefined)continue
        e.node.position.fromArray(e.pivot)
        if(e.contact){e.node.quaternion.identity();e.node.scale.setScalar(1)}
        if(e.delta && landed)e.node.position.add(v.fromArray(e.delta))
        if(e.axis)e.node.rotation[e.axis]=landed?e.angle:0
        if(rough&&e.contact)tread(e)
      }
      deployed=landed
    }
    const next=landed?MathUtils.clamp(cycle+dt*(state.lift?1:-1)/6.95,0,1):0
    state.lockProgress=cycle=next
    const curve=key=>MathUtils.smoothstep(cycle,...meta.tracks[key])
    state.lockHeight=lock.length?Math.max(...lock.map(e=>e.travel||0))*curve('travel'):0
    carLights(state)
    liftGates(state,dt,curve('close'),curve('open'),first||arrive||depart||state.snapGates)
    for(const e of lock){
      const amount=e.action==='close'?1-state.gateIndex.upper.progress:
        e.action==='open'?state.gateIndex.lower.progress:e.action?curve(e.action):0
      const p=e.node.position.fromArray(e.pivot)
      if(e.travel)p.y-=Math.max(0,e.travel*curve('travel')-(e.pickup||0))
      if(e.shift)p.x+=e.shift*amount
      if(e.forward)p.z-=e.forward*amount
      if(e.axis)e.node.rotation[e.axis]=e.angle*amount
    }
  }
  const areas=Object.entries(meta.groups).map(([name,group])=>{
    const node=ship.getObjectByName(name)
    if (!node) throw new Error('Missing ship section '+group)
    return {node,group}
  })
  const pointer=new Vector2(),ray=new Raycaster(),targets=[]
  // Parts drawn together are still picked one by one.
  ray.layers.enable(joinedLayer)
  const collectMesh = m => { if(m.isMesh) targets.push(m) }
  function rayHit(event,camera,canvas) {
    const rect=canvas.getBoundingClientRect()
    if(state.locked)pointer.set(0,0)
    else pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
    ray.setFromCamera(pointer,camera)
    // Raycaster traverses children of invisible containers. Collect the visible meshes explicitly.
    targets.length=0
    // Inspection visibility is scoped to the render pass. Between frames
    // only the chosen jackets should be double-click or double-tap targets.
    const inspection=tankInspection(state)
    if(inspection) {
      for(const {node,group} of areas) if(inspection.tanks.has(group))node.traverseVisible(collectMesh)
    } else ship.traverseVisible(collectMesh)
    return ray.intersectObjects(targets,false).find(hit=>state.mode!=='cutaway'||hit.point.y<=state.section+.001)
  }
  function pick(event,camera,canvas) {
    return rayHit(event,camera,canvas)?.point??null
  }
  function pickGate(event,camera,canvas,hit=rayHit(event,camera,canvas)) {
    if(!hit||tankInspection(state)||state.mode==='walk'&&hit.distance>6)return null
    for(let obj=hit.object;obj;obj=obj.parent){
      if(obj===panel&&state.mode==='walk'&&!state.ghost)return 'carCall'
      if(gateNodes.has(obj))return gateNodes.get(obj)
    }
    return gateAtPoint(state,hit.point)
  }
  function update(dt,state,elapsed=dt) {
    landing(dt,state)
    deploy(dt,state)
    intakes(dt,state)
    advanceGates(state,dt,first||state.snapGates,elapsed)
    first=false
    state.snapGates=false
    const byId=state.gateIndex
    byId.ramp.progress=MathUtils.smoothstep(state.rampProgress??0,0,1)
    byId.ramp.open=!!state.landed&&state.ramp!==false
    let maxCargo=0
    for(const e of cargo){
      const amount=byId[gateNodes.get(e.node)].progress
      e.node.rotation[e.axis]=e.angle*amount
      maxCargo=Math.max(maxCargo,amount)
    }
    state.pose.cargo=maxCargo
    handling.update(state,dt)
    field.update(state)
    refit(state)
    for(const d of doors)d.node.rotation.z=d.angle*byId[gateNodes.get(d.node)].progress
    // Clear the lip before sliding behind the fixed belly armour. Keep
    // the mesh inside its sleeve, even when viewed from below the skin.
    for(const {node,gate,drop,slide,release} of fuel){
      const p=byId[gate].time
      node.position.fromArray(drop).multiplyScalar(MathUtils.smoothstep(p,0,release))
        .addScaledVector(v.fromArray(slide),MathUtils.smoothstep(p,release,1))
    }
    for(const {node,gate,delta,rest} of sliders){
      const t=byId[gate].progress
      node.position.fromArray(delta).multiplyScalar(t-rest)
      // Fully retracted leaves are entirely inside their wall pockets.
      node.visible=t<1
    }
    refreshGates(state)
  }
  return {handling,field,doors,arms,mechanisms,packs,lock,cargo,cabin,areas,sliders,scoops,fuel,consoles,update,pick,pickGate,rayHit}
}
export {meta}

