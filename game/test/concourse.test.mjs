import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createConcourse} from '../concourse.mjs'

// Use the viewer's copy of Three (on NODE_PATH for a source-only checkout).
const T=createRequire(import.meta.url)('three')

function occupied(colliders,x,z,r=.38){
  return colliders.some(([l,b,u,t])=>x>=l-r && x<=u+r && z>=b-r && z<=t+r)
}

function checkRoutes({sites,colliders}){
  assert.deepEqual(sites.map(a=>a.id),['exchange','notice','scope'])
  for(const [l,b,r,t] of colliders)assert.ok(l<r && b<t)
  // From the return lift, straight down the aisle through the spawn, then
  // perpendicular to each interaction and the centre of the gallery.
  for(let z=-43;z>=-124;z-=.125)assert.ok(!occupied(colliders,0,z))
  for(const {p:[x,y,z],range,name} of sites){
    assert.ok(name && range===3 && y>0 && y<2)
    for(let i=0;i<=50;i++)assert.ok(!occupied(colliders,x*i/50,z),name)
  }
  for(let x=0;x>=-7;x-=.25)assert.ok(!occupied(colliders,x,-84.18))
  for(let x=-7;x<=17;x++)for(const z of [-42.25,-125])assert.ok(occupied(colliders,x,z,0))
  for(let z=-43;z>=-124;z--)for(const x of [-8,18])assert.ok(occupied(colliders,x,z,0))
}

test('four distinct ports have clear, enclosed routes and a bounded geometry cost',()=>{
  const names=new Set(),planets=new Set()
  for(const place of ['orbit','jovian','earth','deep']){
    const group=new T.Group(),hall=createConcourse(T,group,place,7)
    names.add(group.children[0].name)
    const planet=group.getObjectByName('Armillary / fittings').geometry.attributes.color
    planets.add(new T.Color().fromBufferAttribute(planet,0).getHex())
    checkRoutes(hall)
    let triangles=0,draws=0,bytes=0
    const v=new T.Vector3()
    group.updateMatrixWorld(true)
    group.traverse(m=>{
      if(!m.geometry)return
      draws++
      for(const attr of Object.values(m.geometry.attributes))bytes+=attr.array.byteLength
      if(!m.isMesh)return
      const g=m.geometry,pos=g.attributes.position
      assert.ok(g.index.array instanceof Uint16Array,m.name)
      bytes+=g.index.array.byteLength
      triangles+=g.index.count/3
      assert.ok(pos.array.every(Number.isFinite))
      // No solid fixtures intersect a player's torso outside the collision
      // map. Ignore paint on the floor, suspended signs and off-deck scenery.
      for(let i=0;i<pos.count;i++){
        const {x,y,z}=v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld)
        if(x< -7.63 || x>17.35 || z< -124.71 || z> -42.41 || y<=.04 || y>2.1)continue
        if(!occupied(hall.colliders,x,z,.31))assert.fail(m.name+' at '+v.toArray())
      }
    })
    assert.ok(draws<=12,place+' batches '+draws)
    assert.ok(triangles<72000,place+' triangles '+triangles)
    assert.ok(bytes<4*1024**2,place+' buffer bytes '+bytes)
    hall.dispose()
  }
  assert.equal(names.size,4)
  assert.equal(planets.size,4)
})

test('the lift approach, shopkeeper, board and telescope are visible at eye level',()=>{
  const group=new T.Group(),hall=createConcourse(T,group,'orbit',42)
  group.updateMatrixWorld(true)
  const meshes=[]
  group.traverse(m=>{if(m.isMesh)meshes.push(m)})
  function cast(from,to){
    const origin=new T.Vector3(...from),dir=new T.Vector3(...to).sub(origin)
    const range=dir.length()
    const ray=new T.Raycaster(origin,dir.normalize(),0,range+.15)
    return {range,hits:ray.intersectObjects(meshes,false)}
  }
  for(const [eye,sign] of [
    [[0,1.68,-48],[6.04,3.21,-58.96]],
    [[0,1.68,-65.6],[8.75,6.26,-73.92]],
    [[0,1.68,-67],[4.59,2.77,-76.316]],
    [[0,1.68,-94],[-1.12,3.54,-98.893]],
    [[0,1.68,-94.4],[8.75,6.26,-102.92]],
    [[-5.5,1.68,-84.18],[-7.543,.528,-84.18]],
    [[0,1.68,-98],[8.6,2.83,-90.927]],
    [[0,1.68,-86],[4.59,2.46,-76.894]],
    [[0,1.68,-71.5],[6.04,2.83,-65.157]],
    [[0,1.68,-48],[0,3.15,-42.32]],
  ]){
    const {range,hits}=cast(eye,sign)
    assert.ok(Math.abs(hits[0]?.distance-range)<.1,'Sign at '+sign+' blocked from '+eye)
  }
  const eye=i=>[hall.sites[i].p[0],1.68,hall.sites[i].p[2]]
  assert.equal(cast([0,1.68,-43],[0,1.68,-124]).hits.length,0)
  for(const [i,site] of hall.sites.entries()){
    assert.equal(cast([0,1.68,site.p[2]],eye(i)).hits.length,0,site.name)
  }
  assert.match(cast(eye(0),[4.43,1.63,-61.47]).hits[0].object.name,/Exchange clerk/)
  assert.match(cast(eye(2),[-5.3,1.537,-108.59]).hits[0].object.name,/Five taps/)
  const beacon=cast([-7.354,2.3924,-109.9356],[-107.21,43.978,-175.158])
  assert.match(beacon.hits.find(h=>!h.object.material.transparent).object.name,/Five taps/)

  // Cast through both the gallery and the transparent boarding sleeve.
  const clear=[[[0,1.68,-80],[0,11,-80]]]
  for(const z of [-42,-75,-84.18,-104,-126])clear.push([[-5.5,1.68,-84.18],[-49,.25,z]])
  for(const [from,to] of clear){
    const {hits}=cast(from,to)
    assert.ok(hits.length && hits.every(h=>h.object.material.opacity<.1),String(to))
  }
  hall.dispose()
})

test('the tilted docking seal meets the measured starboard hatch in ship coordinates',()=>{
  const group=new T.Group(),hall=createConcourse(T,group,'earth')
  group.position.set(49,0,126.08)
  group.updateMatrixWorld(true)
  const m=group.getObjectByName('Trading hall / fittings')
  const pos=m.geometry.attributes.position,v=new T.Vector3(),centre=new T.Vector3(7.9,1.25,34.08)
  const normal=new T.Vector3(Math.cos(.18725),0,-Math.sin(.18725))
  let ring=0
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).sub(centre)
    if(Math.abs(v.dot(normal))<.11 && Math.abs(v.length()-1.02)<.11)ring++
  }
  assert.ok(ring>180)
  hall.dispose()
})

test('the clerk turns toward visitors and the sun catches the gallery from the same world and local views',()=>{
  const group=new T.Group(),hall=createConcourse(T,group,'orbit')
  group.position.set(49,0,126.08)
  const head=group.getObjectByName('Exchange clerk')
  hall.update({shore:{p:[2.51,1.68,-58.64]}},0)
  assert.ok(head.rotation.y<-.4)
  hall.update({shore:{p:[6.22,1.68,-58.64]}},0)
  assert.ok(head.rotation.y>.4)
  const {position,color}=group.getObjectByName('Sun glints and work lamps').geometry.attributes
  const post=new T.Vector3().fromBufferAttribute(position,2)
  const view=post.clone().addScaledVector(new T.Vector3(80,-48,55),(post.y-1.68)/48)
  hall.update({shore:{p:view.toArray()}},0)
  const bright=color.getX(2)
  hall.update({shore:{p:[0,1.68,-84]}},0)
  assert.ok(bright>20*color.getX(2))
  const camera=new T.PerspectiveCamera()
  camera.position.copy(group.localToWorld(view))
  hall.update({},0,camera)
  assert.ok(Math.abs(color.getX(2)-bright)<1e-4)
  hall.dispose()
})

test('the five taps and loading rail pause, and disposal releases only this layer',()=>{
  const group=new T.Group(),other=new T.Group()
  group.add(other)
  const hall=createConcourse(T,group,'jovian',-5)
  const pulse=group.getObjectByName('Five taps / lamps').material.color
  const sled=group.getObjectByName('Overhead freight')
  const before=sled.position.z
  let flashes=0,on=false
  const state=Object.freeze({shore:{p:[0,1.68,-48]}})
  for(let i=0;i<510;i++){
    if(pulse.r>.68 && !on)flashes++
    on=pulse.r>.68
    hall.update(state,1/60)
  }
  assert.equal(flashes,5)
  assert.notEqual(sled.position.z,before)
  const stopped=[pulse.r,sled.position.z]
  hall.update({paused:true},.25)
  assert.deepEqual([pulse.r,sled.position.z],stopped)
  const resources=new Set(),releases=new Map()
  group.traverse(o=>{
    for(const item of [o.geometry,o.material,o.material?.map,o.material?.bumpMap])if(item)resources.add(item)
  })
  for(const item of resources)item.addEventListener('dispose',()=>releases.set(item,(releases.get(item)??0)+1))
  hall.dispose()
  hall.dispose()
  hall.update(state,1/60)
  assert.deepEqual(group.children,[other])
  for(const item of resources)assert.equal(releases.get(item),1,item.type)
})
