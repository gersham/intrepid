import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,basinSave,carryReport,clock,crew,newBasin,orders,recoverBasin,score,testRoll} from '../tern.mjs'
import {createGame,loadGame,saveGame} from '../core.mjs'
import {callTender,tenderQuote} from '../fuel.mjs'
import {fixOf} from '../whispers.mjs'

function play(q,route,decision='stand'){
  for(const id of route.split(' ')){
    if(q.report)assert.ok(advance(q,'continue'))
    assert.ok(advance(q,id),q.phase+' → '+id)
    if(decision&&q.pending)assert.ok(advance(q,decision))
  }
  return q
}
const expedition='lin tomas launch west relay echo camp core fan law splint sound return'
const actions=q=>orders(q).map(o=>o.id)

test('Action gets Edge or Drag. The Effect die stays independent and margin raises its tier',()=>{
  const dice={action:4,other:17,modifier:8,effect:11,tn:15}
  const high=testRoll({...dice,edge:1})
  assert.deepEqual([high.face,high.ok,high.quality,high.tier],[17,true,15,2])
  const low=testRoll({...dice,action:17,other:4,edge:-1,pushed:true})
  assert.deepEqual([low.face,low.ok,low.quality,low.tier],[4,false,11,0])
  const one=testRoll({...dice,action:1,modifier:40,effect:20})
  assert.ok(!one.ok&&one.quality===1&&one.tier===0)
  const twenty=testRoll({...dice,action:20,tn:50,effect:15})
  assert.ok(twenty.ok&&twenty.quality===19&&twenty.tier===3)
})

test('the two locked seats and relay record survive a reload without rerolling later checks',()=>{
  const q=newBasin(27)
  assert.equal(clock(q),'12:17')
  assert.equal(advance(q,'launch'),false)
  play(q,'lin ada tomas')
  assert.deepEqual(q.team,['ada','tomas'])
  assert.deepEqual(recoverBasin(basinSave(q)),q)
  play(q,'launch west relay')
  const before=basinSave(q),same=recoverBasin(before)
  for(const id of ['box','land','box']){
    assert.ok(advance(q,id))
    assert.equal(q.report.minutes,0)
    assert.equal(q.phase,'relay')
    // Hints are disposable. Never persist an incorrect timestamp as evidence.
    assert.deepEqual(recoverBasin(basinSave(q)),same)
    assert.ok(advance(q,'continue'))
  }
  assert.equal(basinSave(q),before)
  play(q,'echo camp core fan law')
  assert.deepEqual(q,play(same,'echo camp core fan law'))
  assert.deepEqual(recoverBasin(basinSave(q)),q)
  assert.equal(advance(q,'file'),false)
  assert.equal(score(q),undefined)
})

test('a failed landing still takes flight time. Pushing is deliberate, costs stress and restores both dice',()=>{
  const q=play(newBasin(50),'lin ada launch silt',null)
  assert.deepEqual(actions(q),['stand','push'])
  assert.equal(q.pending.roll.tier,3)
  assert.equal(q.minutes,0)
  const bytes=basinSave(q)
  assert.deepEqual(recoverBasin(bytes),q)
  const stood=play(recoverBasin(bytes),'stand')
  assert.equal(stood.minutes,30)
  assert.equal(stood.alert,0)
  assert.deepEqual(stood.report.roll,q.pending.roll)
  assert.doesNotMatch(stood.report.line,/went under/)
  const pushed=play(q,'push')
  assert.equal(pushed.stress.ada,2)
  assert.ok(pushed.report.roll.pushed)
  assert.deepEqual(pushed,play(recoverBasin(bytes),'push'))
  assert.deepEqual(pushed,recoverBasin(basinSave(pushed)))
  assert.equal(advance(pushed,'push'),false)
})

test('no crew pairing or bad roll can strand the rescue. Readiness, evidence and warm transfer affect pay',()=>{
  const outcomes=new Set(),nights=new Set()
  for(const a of Object.keys(crew))for(const b of Object.keys(crew))if(a!==b){
    for(let seed=0;seed<48;seed++){
      const q=play(newBasin(seed),a+' '+b+' launch silt coulee camp writ fan writLaw hoist sound',seed&1?'stand':'push')
      assert.ok(advance(q,'continue'))
      assert.equal(orders(q).find(o=>o.id==='return').dest,'silt')
      play(q,'return')
      assert.equal(q.site,'silt')
      play(q,seed&2?'file':'hold')
      assert.ok(q.marks.alive&&q.marks.signed&&q.marks.truce)
      assert.equal(q.phase,'end')
      assert.equal(q.marks.warm,q.minutes<=360)
      assert.ok(Object.values(q.stress).every(n=>n<=4))
      assert.equal(score(q).credits,5500+1500*q.marks.warm+5000*q.marks.filed)
      assert.deepEqual(recoverBasin(basinSave(q)),q)
      outcomes.add(q.marks.filed)
      nights.add(q.marks.warm)
    }
  }
  assert.equal(outcomes.size,2)
  assert.equal(nights.size,2)
})

test('the full claim pays the charter and transports one signed record to Order 42',()=>{
  for(const file of [true,false]){
    const q=play(newBasin(0),expedition)
    const s=createGame('campaign',7)
    assert.ok(!carryReport(q,s))
    play(q,file?'file':'hold')
    assert.equal(score(q).credits,file?14500:9500)
    assert.equal(score(q).pp,file?4:3)
    assert.equal(orders(q).length,0)
    assert.ok(!carryReport(q,createGame('sandbox')))
    assert.ok(carryReport(q,s))
    assert.ok(!carryReport(q,s))
    assert.equal(s.trade.credits,900)
    const restored=loadGame(saveGame(s))
    assert.equal(restored.voyage.signalSeed,0)
    assert.equal(fixOf(restored),fixOf({seed:0}))
    assert.notEqual(fixOf(restored),fixOf({seed:7}))
    const r=restored.voyage.records
    assert.ok(r.tern&&r.ternCore&&r.ternLog&&r.ternCavity&&r.ternWarm&&r.ternTruce)
    assert.equal(r.directive14,file)
    restored.power.propellant=0
    assert.equal(tenderQuote(restored).price,file?0:90)
    callTender(restored)
    assert.equal(restored.trade.credits,file?900:810)
    assert.equal(restored.power.propellant,120000)
    assert.equal(tenderQuote(restored),undefined)
  }
})

test('physical custody can outlive missing proof, and filing late leaves a solved instrument alone',()=>{
  const q=play(newBasin(0),'lin tomas launch west camp brace fan parley splint return hold')
  assert.ok(q.marks.cylinder)
  assert.equal(score(q).core,false)
  const s=createGame()
  s.voyage.records.bearing=true
  const known=fixOf(s)
  assert.ok(carryReport(q,s)&&s.voyage.records.ternCore&&!s.voyage.records.ternLog)
  assert.equal(fixOf(loadGame(saveGame(s))),known)
})

test('field recorder rejects impossible, oversized and out of order inputs',()=>{
  const data=JSON.parse(basinSave(play(newBasin(33),'ada lin launch')))
  for(const bad of [{version:0},{team:['lin']},{seed:NaN},{seed:2**32},{report:1},{route:Array(33).fill('launch')},
    {route:['launch']},{route:['lin','lin','launch']},{route:[...data.route,'file']},{route:[...data.route,'box']},
    {route:[...data.route,'west','relay','continue']},{route:[...data.route,{}]}]){
    assert.equal(recoverBasin(JSON.stringify({...data,...bad})),undefined)
  }
  for(const bad of [null,'','{',' '.repeat(1601)])assert.equal(recoverBasin(bad),undefined)
})
