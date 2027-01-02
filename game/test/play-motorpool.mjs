// Fly to each survey site and drive the field machines through the same
// controls as the player. Only suppress intermediate GPU draws.
import assert from 'node:assert/strict'
import {dist,byId} from '../math.mjs'
import {saveGame,loadGame} from '../core.mjs'
import {hullCentre} from '../../viewer/stage/stations.js'

export function playMotorpool({app,doc,key,tap,checkFrame,gl}){
  const {graphics}=app.read()
  const get=()=>app.read().s,page=()=>app.read().page
  const m=()=>get().voyage.motor
  const d=()=>m()?.vehicles[m().driver]
  const frame=(dt=.1)=>app.frame(dt)
  const cmd=(type,args)=>{app.dispatch({type,...args});frame()}
  const press=code=>{tap(code);frame()}
  const click=q=>{
    const node=doc.querySelector(q)
    assert(node&&!node.disabled&&!node.closest('[hidden]'),q+' on '+page())
    node.click()
    frame()
  }
  const wait=(done,seconds=55)=>{
    for(let j=0;j<seconds*10&&!done()&&!page();j++)frame()
    assert(done(),JSON.stringify([page(),get().place,get().room,get().target,get().flight.speed,get().approach.hint,d()]).slice(0,330))
  }
  const stage=graphics.stage,render=stage?.render
  const skip=()=>{}
  const shot=name=>{
    if(gl)stage.render=render
    frame(1/60)
    checkFrame(name)
    if(gl)stage.render=skip
  }
  const restore=()=>{
    const before=loadGame(saveGame(get()))
    press('Escape')
    assert.equal(page(),'pause')
    cmd('title')
    cmd('continue-free')
    assert.equal(page(),'')
    assert.equal(m().driver,before.voyage.motor.driver)
    assert.ok(Math.hypot(get().shore.p[0]-before.shore.p[0],get().shore.p[2]-before.shore.p[2])<.65)
  }
  try{
    if(gl)stage.render=skip
    cmd('sandbox')
    for(const [place,ids] of [['rocky',['mule','trail1']],['moon',['aegis']],['atmosphere',['trail2']]]){
      cmd('travel',{place})
      cmd('select',{id:'site'})
      if(!get().flight.assist)press('KeyG')
      const fix=()=>byId(get(),'site')
      wait(()=>get().flight.speed<1&&dist(get().flight.p,fix().p)<fix().r+245,120)
      click('#actions [data-do=land]')
      if(!get().approach.guided)press('KeyG')
      wait(()=>get().landed)
      assert.equal(get().voyage.landedAt,place)
      for(const id of ids){
        if(get().view==='walk')press('KeyC')
        click('#actions [data-do=garage]')
        assert.equal(page(),'garage')
        assert.equal([...doc.querySelectorAll('#garage .motor-grid button')].filter(b=>!b.disabled).length,4)
        click('#garage [data-do=ride-'+id+']')
        assert.equal(m()?.driver,id)
        assert.equal(doc.querySelector('.rv-console').hidden,false)
        wait(()=>d().t>.38)
        shot(id+'-release')
        key('KeyW')
        wait(()=>d().z>70)
        shot(id+'-bay')
        wait(()=>d().z>76.7)
        assert.equal(m().rampProgress,1)
        assert.equal(graphics.viewerState.rampProgress,1)
        if(id==='mule'){
          key('KeyW','keyup')
          restore()
          assert.equal(d().phase,'lane')
          key('KeyW')
        }
        press('KeyV')
        shot(id+'-visor')
        press('KeyV')
        wait(()=>d().z>78.6)
        shot(id+'-ramp')
        press('KeyV')
        wait(()=>d().z>87.1)
        key('KeyW','keyup')
        key('Space')
        wait(()=>d().speed===0)
        key('Space','keyup')
        const {x,z}=d()
        assert.equal(d().phase,'field')
        assert.ok(Math.abs(get().shore.p[2]-z+hullCentre)<.001)
        shot(id+'-road')
        press('KeyN')
        assert.equal(page(),'fieldmap')
        click('#fieldmap [data-site=lift]')
        assert.equal(page(),'')
        assert(get().shore.mark==='lift')
        click('[data-ride=leave]')
        assert(!m().driver)
        assert.equal(get().room,'surface')
        assert.ok(Math.hypot(get().shore.p[0]-x,get().shore.p[2]+hullCentre-z)<2.5)
        shot(id+'-suit')
        if(id==='trail2')restore()
        press('KeyN')
        click('#fieldmap [data-site=ride-'+id+']')
        press('KeyX')
        assert.equal(m().driver,id)
        press('KeyR')
        wait(()=>!m()?.driver)
        assert.equal(get().view,'walk')
        assert(!get().voyage.outside)
        assert(!m()?.vehicles[id])
        assert.equal(get().room,'bay')
        wait(()=>!m())
        shot(id+'-home')
        assert.equal(graphics.viewerState.rampProgress,0)
        console.log('Motor pool',place,id,'secured')
      }
      press('KeyC')
      click('#actions [data-do=launch]')
      wait(()=>!get().approach.active)
      assert(!get().landed)
    }
  }finally{if(gl)stage.render=render}
}
