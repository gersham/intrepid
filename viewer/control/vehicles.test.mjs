import test from 'node:test'
import assert from 'node:assert/strict'
import {available,clearOfVehicles,driving,dismount,embark,groundAt,hinge,lane,leavePoint,
  maxTrail,nearestVehicle,obstruction,rollOut,stepVehicle,toe,toggleReturn,vehicles} from './vehicles.js'
import ship from '../../ship.json' with {type:'json'}

const start=(id='mule',options={})=>{
  const s={landed:true,load:'apc',rampProgress:1,...options}
  assert(embark(s,id))
  return s
}
const dt=1/60
const forward={throttle:1},stop={brake:true}
const wait=(s,when,input={},limit=3200)=>{
  for(let i=0;i<limit&&!when(driving(s));i++)stepVehicle(s,dt,input)
  assert(when(driving(s)),JSON.stringify(driving(s))?.slice(0,220))
}
const cruise=(s,z=90)=>wait(s,d=>d.z>=z,forward)
const park=s=>{wait(s,d=>d.speed===0,stop);return dismount(s)}
const near=(a,b,t=.0001)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b)

test('release requires a landed survey ship and one assigned pilot',()=>{
  for(const options of [{landed:false},{handling:true},{load:'empty'},{load:'trade'},{load:'freight'},{rough:true}]){
    const s={landed:true,...options}
    assert(!embark(s,'mule'))
    assert(!s.vehicles)
  }
  assert(!embark({landed:true},'__proto__'))
  const s=start('trail2',{gateIndex:{ramp:{open:false}}})
  assert(s.gateIndex.ramp.open&&s.ramp)
  assert(!embark(s,'trail1'))
  assert(!dismount(s))
  assert(available(s))
  assert.equal(driving(s).id,'trail2')
  toggleReturn(s)
  assert.equal(stepVehicle(s,.14),'stowed')
  assert.deepEqual(s.vehicles,{})
})

for(const u of vehicles){
  test(u.title+' releases, waits for the ramp, parks, remounts and stows',()=>{
    const s=start(u.id,{rampProgress:.998})
    const d=driving(s)
    near(d.x,u.x)
    near(d.z,u.z)
    wait(s,p=>p.blocked==='Lowering ramp',forward)
    assert(d.z<hinge-2.79&&d.speed===0)
    assert(!dismount(s))
    s.rampProgress=1
    cruise(s,hinge+2)
    assert.equal(d.phase,'lane')
    assert(groundAt(d,d.x,d.z)<ship.bayElevation)
    assert(!leavePoint(s))
    cruise(s,91)
    assert.equal(d.phase,'field')
    assert(d.trail.length>1)
    assert(!dismount(s))
    const p=park(s)
    assert(p&&!driving(s))
    assert(clearOfVehicles(s,p.x,p.z))
    assert(!clearOfVehicles(s,d.x,d.z))
    s.zone='apron'
    assert.equal(nearestVehicle(s,p.x,p.z),u.id)
    assert(embark(s,u.id))
    assert.equal(d,driving(s))
    toggleReturn(s)
    wait(s,p=>!p)
    assert.deepEqual(s.vehicles,{})
  })

  test(u.title+' clears both trim limits, can brake on the leaf and reverse up',()=>{
    for(const steer of [-1,1]){
      const s=start(u.id)
      const d=driving(s)
      wait(s,p=>p.z>=hinge+1,{throttle:1,steer})
      wait(s,p=>p.speed===0,stop)
      const hold=[d.x,d.z,d.distance]
      for(let j=0;j<6;j++)stepVehicle(s,.11,stop)
      assert.deepEqual([d.x,d.z,d.distance],hold)
      assert(Math.abs(d.x)+u.radius<ship.ramp[0]/2)
      wait(s,p=>p.phase==='field',{throttle:1,steer})
      assert.equal(d.blocked,'')
      cruise(s,88)
      wait(s,p=>!p,{throttle:-1})
    }
  })
}

test('the marshaller follows smooth arcs and never steers a tyre into the actuator',()=>{
  for(const u of vehicles){
    for(let z=u.staging;z<rollOut;z+=.01){
      const p=lane(u,z),q=lane(u,z+.01)
      assert(Math.abs(q.yaw-p.yaw)<.016)
      if(u.bike)near((q.x-p.x)*100,Math.tan(p.yaw),.02)
      if(z>hinge)assert(Math.abs(q.x)+u.radius<ship.ramp[0]/2-.35)
    }
    near(groundAt({phase:'lane'},0,toe+.4),ship.groundElevation)
  }
})

test('a vehicle parked at the foot blocks the next release but permits a safe retreat',()=>{
  const s=start('mule')
  wait(s,d=>d.phase==='field',forward)
  assert(park(s))
  const first=s.vehicles.mule
  assert(embark(s,'trail1'))
  wait(s,p=>p.blocked==='Vehicle ahead',forward)
  assert(driving(s).z<toe-1.48)
  toggleReturn(s)
  wait(s,p=>!p)
  assert.equal(s.vehicles.mule,first)
  assert(embark(s,'mule'))
  toggleReturn(s)
  wait(s,p=>!p)
})

test('recall brakes before reversing, then accelerates along the actual stopping run',()=>{
  const s=start('trail2')
  cruise(s,93)
  const d=driving(s),{z,speed}=d
  assert(speed>7)
  toggleReturn(s)
  stepVehicle(s,.05)
  assert(d.speed>0&&d.speed<speed&&d.z>z)
  wait(s,p=>p.recallPace>0)
  assert(d.speed<=0&&d.speed>-.1&&d.z>z+1.5)
  wait(s,p=>!p)
})

test('a dismount cannot pass through a thin barrier to the clear ground beyond it',()=>{
  const s=start('trail1')
  cruise(s)
  wait(s,d=>!d.speed,stop)
  const d=driving(s)
  const {x,z}=d
  s.drivingGround={left:-115,right:115,fore:-150,aft:145,walls:[],
    walk:[[x+.82,z-4,x+.85,z+4]]}
  assert(leavePoint(s).x<x)
  s.drivingGround.walk=[]
  assert(leavePoint(s).x>x)
})

test('walkers turn in place and bikes need rolling wheels to steer',()=>{
  for(const u of vehicles){
    const s=start(u.id),d=driving(s)
    cruise(s)
    wait(s,p=>p.speed===0,stop)
    const a=d.yaw
    for(let i=0;i<25;i++)stepVehicle(s,dt,{steer:1})
    if(u.bike)near(d.yaw,a)
    else assert(d.yaw<a-.3)
    const x=d.x
    for(let i=0;i<60;i++)stepVehicle(s,dt,{steer:1,throttle:1})
    assert(d.x<x-.15)
    toggleReturn(s)
    stepVehicle(s,.05)
    assert(d.returning)
    stepVehicle(s,.05,stop)
    assert(!d.returning)
    toggleReturn(s)
    wait(s,p=>!p)
  }
})

test('the apron goes around the hull, protects the ramp watch, pallets and lift',()=>{
  const s=start('aegis'),d=driving(s)
  const blocked=(x,z)=>obstruction(s,d,x,z,0)
  assert.equal(blocked(-3.78,80.95),'Ground crew')
  assert.equal(blocked(10.62,83.83),'Pallet ahead')
  assert.equal(blocked(6.8,57.3),'Hull clearance')
  assert.equal(blocked(0,2),'Hull clearance')
  assert.equal(blocked(0,110.95),'Apron boundary')
  for(let z=-20;z<105;z+=.2)for(const side of [-1,1])assert(!blocked(18*side,z))
  for(let x=-18;x<=18;x+=.2)assert(!blocked(x,-5))
  assert(!blocked(0,96))
  // Reversing beyond the nose must never capture the far-side ramp lane.
  d.phase='field';d.x=1.48;d.z=-10;d.yaw=0
  stepVehicle(s,.18,{throttle:-1})
  assert.equal(d.phase,'field')
  assert(d.z< -10)
})

test('even a fast, delayed frame stops before a narrow barrier',()=>{
  const s=start('trail1',{drivingGround:{left:-115,right:115,fore:-130,aft:142,
    walls:[[-10,98,10,98.02]],walk:[]}})
  const d=driving(s)
  cruise(s,90)
  for(let i=0;i<30;i++)stepVehicle(s,.2,{throttle:1,fast:true})
  assert.equal(d.blocked,'Site obstruction')
  assert(d.z<97&&d.z>96.65)
  assert(d.speed===0)
  toggleReturn(s)
  wait(s,p=>!p)
})

test('the recorder bounds a long service patrol and reverses every loop',()=>{
  const s=start('trail1')
  cruise(s,93)
  for(let i=0;i<13000;i++)stepVehicle(s,dt,{throttle:.48,steer:.72})
  assert(driving(s).trail.length<maxTrail)
  toggleReturn(s)
  wait(s,p=>!p,{},32000)
})
