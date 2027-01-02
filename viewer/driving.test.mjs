// Exercise real DOM actions, model animation and chase cameras against the
// packed hull. Use DRIVE=1 node viewer/build.mjs --test to render the route.
import assert from 'node:assert/strict'
import {vehicles, driving,vehiclePreset} from './control/vehicles.js'

export function testDrive({state,action,model,stage},canvas,snap,frame) {
  const doc=canvas.ownerDocument, win=doc.defaultView
  const key=(code,down=true)=>win.dispatchEvent(new win.KeyboardEvent(down?'keydown':'keyup',
    {code,key:code.replace('Key','').toLowerCase(),bubbles:true,cancelable:true}))
  const press=code=>{key(code);key(code,false)}
  const render=stage.render
  let now=performance.now()
  const skip=()=>{}
  const tick=(label)=>{
    stage.render=label?render:skip
    frame(now+=1000/30)
    assert(!state.error,state.error)
    if(label)snap(label)
  }
  const wait=fn=>{
    let left=2000
    while(!fn()){
      tick()
      if(!--left)throw Error('Vehicle stalled '+JSON.stringify(driving(state)).slice(0,280))
    }
  }
  const panel=doc.querySelector('.rv-console')
  const touch=(code,down=true)=>{
    const button=panel.querySelector('[data-rv-hold='+code+']')
    button.dispatchEvent(new win.PointerEvent(down?'pointerdown':'pointerup',
      {bubbles:true,cancelable:true,pointerType:'touch',pointerId:22}))
    assert.equal(button.classList.contains('rv-down'),down)
  }
  const all=process.env.DRIVE==='1'
  try{
    tick()
    for(const u of vehicles){
      if(!all&&!process.env.DRIVE.split(',').includes(u.id))continue
      const id=u.id
      const shot=label=>tick(id+'-'+label)
      const d=()=>driving(state)
      action('id',vehiclePreset(id))
      tick()
      if(id==='mule')press('KeyX')
      else if(id==='aegis')doc.querySelector('[data-board-vehicle]').click()
      else doc.querySelector('[data-drive='+id+']').click()
      assert.equal(state.driver,id)
      assert.equal(panel.hidden,false)
      assert.equal(state.landed,true)
      assert.ok(win.location.hash.includes('drive='+id))
      wait(()=>d().t>=.18)
      shot('release')
      wait(()=>d().phase==='lane')
      shot('aisle')
      assert.equal(state.load,'apc')
      assert.equal(state.pose.cargo,0)
      if(id==='trail1')touch('KeyW')
      else key('KeyW')
      wait(()=>d().z>=69.3)
      shot('roll')
      if(u.bike){
        wait(()=>d().z>=71.8)
        const blends=model.field.rigs[id].gloves
        assert.ok(blends.length)
        assert.ok(blends.every(b=>b[0]+b[1]+b[2]+b[3]>.99))
        assert.equal(blends[0][0]>0,u.side<0)
      }
      wait(()=>d().z>=73.88)
      shot('turn')
      wait(()=>d().z>=76.6)
      shot('ramp')
      press('KeyV')
      shot('visor')
      press('KeyV')
      wait(()=>d().z>=78.47)
      shot('descent')
      press('KeyV')
      wait(()=>d().z>=80.58)
      shot('toe')
      wait(()=>d().z>=88)
      if(id==='trail1')touch('KeyW',false)
      else key('KeyW',false)
      key('Space')
      wait(()=>d().speed===0)
      key('Space',false)
      shot('field')
      const {x,z}=d()
      assert(d().phase==='field')
      const body=model.field.rigs[id].body.node
      assert(Math.abs(body.position.z-z)<.01)
      press('KeyX')
      tick()
      assert(!state.driver&&panel.hidden)
      assert.equal(state.zone,'apron')
      assert(state.vehicles[id]&&Math.hypot(state.position[0]-x,state.position[2]-z)<2.5)
      shot('parked')
      press('KeyX')
      tick()
      assert.equal(d().id,id)
      doc.querySelector('[data-ride="recover"]').click()
      win.dispatchEvent(new win.KeyboardEvent('keydown',{code:'KeyW',key:'w',repeat:true}))
      tick()
      assert(d().returning,'an old held key cancelled recall')
      wait(()=>!state.driver)
      tick()
      assert(!state.vehicles[id])
      assert.equal(panel.hidden,true)
      const home=model.field.rigs[id].body
      assert.deepEqual(home.node.position.toArray(),home.pivot)
      assert.equal(state.tally.count,4)
      assert.equal(state.pose.cargo,0)
      console.log('Returned',id,'to',u.slot)
    }
    action('load','trade')
    tick()
    assert(model.field.parts.every(e=>!e.node.visible))
    action('load','apc')
    tick()
    for(const e of model.field.parts)assert.equal(e.node.visible,e.joint!=='pilot')
    for(const u of vehicles){
      action('id',vehiclePreset(u.id)+'?drive='+u.id)
      tick()
      assert.equal(state.driver,u.id)
      assert.equal(state.ramp,true)
      press('KeyR')
      wait(()=>!state.driver)
    }
  }finally{stage.render=render}
}
