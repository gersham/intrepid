import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step} from '../core.mjs'
import {readings,createCommandDeck} from '../command-deck.mjs'
import {rating} from '../power.mjs'
import {targetOf} from '../math.mjs'

const lift=()=>{
  const s=createGame()
  step(s,1/60,{actions:[{type:'takeoff'}]})
  return s
}

test('a cold bridge reads the active tanks, locks and sealed cargo separately',()=>{
  const s=createGame()
  s.time=3678.5
  s.trade.contract={qty:2}
  s.trade.cargo.optics=3
  const before=structuredClone(s)
  const r=readings(s)
  assert.equal(r.state,'Landed')
  assert.equal(r.course,'Pad 09')
  assert.equal(r.value,'Locked')
  assert.equal(r.clock,'01:01:18')
  assert.equal(Math.round(r.fuel*100),72)
  assert.equal(r.watts,s.power.draw)
  assert.deepEqual(r.manifest,{freight:3,sealed:2,free:3})
  assert.deepEqual(before,s)
})

test('closing is the signed radial speed relative to a moving contact',()=>{
  const s=lift(),contact=targetOf(s)
  contact.p=[100,0,-240]
  contact.v=[0,1,-13]
  s.flight.v=[0,200,-26]
  assert.equal(readings(s).value,'260 M')
  assert.equal(readings(s).closing,12)
  s.flight.v=[0,0,0]
  assert.equal(readings(s).closing,-12)
  contact.dead=true
  assert.equal(readings(s).value,'No fix')
  assert.equal(readings(s).closing,0)
})

test('docking, landing, scooping and superluminal passage give the pilot distinct telemetry',()=>{
  const s=lift()
  Object.assign(s.approach,{active:true,guided:true,surface:false,clearance:27})
  assert.equal(readings(s).unit,'Clearance')
  assert.equal(readings(s).value,'27 M')
  s.approach.surface=true
  assert.equal(readings(s).unit,'Altitude')
  s.approach.active=false
  Object.assign(s.scoop,{active:true,guided:true,pressure:23.51,open:.48,speed:212})
  let r=readings(s)
  assert.equal(r.value,'23.5 kPa')
  assert.equal(r.speed,212)
  assert.equal(r.thrust,.48)
  assert.equal(r.state,'Guided')
  s.scoop.active=false
  Object.assign(s.nav,{jumping:true,destination:'moon',progress:.61})
  r=readings(s)
  assert.equal(r.course,'Nacre')
  assert.equal(r.speed,rating.fieldC)
  assert.equal(r.value,'61%')
  s.nav.jumping=false
  s.voyage.docked=true
  assert.equal(readings(s).state,'Moored')
  assert.equal(readings(s).speed,0)
})

test('console shares surfaces, sleeps out of sight and restores the original sampler on shutdown',()=>{
  const s=lift(),still={anisotropy:8},mat={name:'lcd.console4.001',map:still}
  const mesh={isMesh:true,material:mat}
  let paints=0,released=0
  const ctx=new Proxy({}, {get:(o,k)=>o[k]||(()=>{})})
  class CanvasTexture{
    set needsUpdate(v){if(v)paints++}
    dispose(){released++}
  }
  const T={CanvasTexture,Raycaster:class{},Vector2:class{}}
  const doc={createElement:()=>({getContext:()=>ctx})}
  const deck=createCommandDeck(T,{traverse(f){f(mesh);f(mesh)}},doc,(_,source)=>assert.equal(source,still))
  deck.update(s,false)
  assert.equal(mat.map,still)
  deck.update(s,true)
  s.time+=.08
  deck.update(s,true)
  assert.equal(paints,1)
  s.time+=.24
  deck.update(s,true)
  assert.equal(paints,2)
  deck.update(s,false)
  s.time+=20
  deck.update(s,false)
  assert.equal(paints,2)
  assert.equal(deck.pick({},0,0),undefined)
  deck.update(s,true)
  assert.equal(paints,3)
  deck.dispose()
  assert.equal(released,1)
  assert.equal(mat.map,still)
})

test('the engineering monitor reads the live pressure and weld, then returns avionics to the stock face',()=>{
  const s=lift(),still={anisotropy:2},mat={name:'lcd.10',map:still}
  const texts=[],ctx=new Proxy({fillText:t=>texts.push(t)}, {get:(o,k)=>o[k]||(()=>{})})
  class CanvasTexture{dispose(){}}
  const T={CanvasTexture,Raycaster:class{},Vector2:class{}}
  const doc={createElement:()=>({getContext:()=>ctx})}
  const deck=createCommandDeck(T,{traverse(f){f({isMesh:true,material:mat})}},doc,()=>{})
  Object.assign(s.damage,{breach:true,pressure:.73})
  deck.update(s,true)
  assert.equal(mat.map,still)
  deck.update(s,false,true)
  assert.ok(mat.map instanceof CanvasTexture)
  assert.ok(texts.includes('73')&&texts.includes('BREACH'))
  s.time+=1
  Object.assign(s.damage,{manual:true,repair:.62})
  deck.update(s,false,true)
  assert.ok(texts.includes('LOCAL WELD')&&texts.includes('62%')&&texts.includes('TEST SEAL'))
  deck.update(s,false)
  assert.equal(mat.map,still)
  Object.assign(s.damage,{breach:false,pressure:1,manual:false,repair:0})
  deck.update(s,false,true)
  assert.ok(texts.includes('SEALED'))
  deck.dispose()
  assert.equal(mat.map,still)
})
