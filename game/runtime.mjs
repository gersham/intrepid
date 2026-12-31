import {createGame,step} from './core.mjs'
import {createWorld} from './draw-world.mjs'
import {createDrones} from './drone-art.mjs'
import {createProbes} from './probe-art.mjs'
import {createEffects} from './effects.mjs'
import {createAudio} from './audio.mjs'
import {createChart} from './chart.mjs'
import {createEngineering} from './engineering.mjs'
import {createMenus} from './menus.mjs'
import {createWalk} from './walk.mjs'
import {loadStage} from './graphics.mjs'
import {instruments} from './instruments.mjs'
import {makeInput} from './input.mjs'
import {recorder} from './recorder.mjs'

const DT=1/60
const PANELS=['nav','engineering','logbook']
const PAGES=['title','help','pause','won','lost']
const idle=()=>{}
const modals=new Set([...PANELS,...PAGES])
const stations=new Set(['bridge','engineering','lounge','bay'])

export function start(doc,{load=loadStage,readBinary,animate=true}={}){
  const win=doc.defaultView,el=id=>doc.getElementById(id)
  const canvas=el('scene')
  const listeners=[]
  const on=(target,name,fn)=>{
    target.addEventListener(name,fn)
    listeners.push(()=>target.removeEventListener(name,fn))
  }
  let storage
  try{storage=win.localStorage}catch{}
  const archive=recorder(storage)
  const sounds=createAudio()
  const options=archive.preferences()
  const reduced=!!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  sounds.mute(options.muted)
  let s=createGame('campaign'),page='loading',helpFrom='title',inMenu=true
  let graphics,input,menus,chart,engineering,walk,hud,disposed=false,raf=0,prev=null
  let accum=0,queued=[],markers=[],pendingStation='',activeWalk=false
  let lastSave=0,pausedDraw=true,warning=false,dirty=true,blink,bootTimer
  const read=()=>({s,page,markers,graphics})
  const progress=value=>{
    const n=Math.round(value*100)
    el('loader').querySelector('.bar i').style.width=n+'%'
    el('progress').firstElementChild.textContent=n<55?'Receiving hull telemetry':n<78?'Pressure and power checks':n<93?'Aligning flight displays':'Standing by'
    el('progress').lastElementChild.textContent=String(n).padStart(2,'0')+'%'
  }
  function fail(e){
    if(disposed||page==='fault')return
    page='fault'
    win.clearTimeout(bootTimer)
    s.paused=true
    input?.reset()
    sounds.mute(true)
    console.error(e)
    el('loader').hidden=false
    el('loader').removeAttribute('data-finished')
    el('fault').hidden=false
    el('fault').textContent=e?.message||'Flight controls offline.'
    el('progress').firstElementChild.textContent='Flight link suspended'
    el('retry').hidden=false
  }
  function pick(x,y){
    let best=null,d=44
    for(const m of markers){
      if(!m.visible)continue
      const distance=Math.hypot(m.x-x,m.y-y)
      if(distance<d){best=m.id;d=distance}
    }
    return best
  }
  function resize(){
    if(!graphics||disposed)return
    const w=canvas.clientWidth||win.innerWidth,h=canvas.clientHeight||win.innerHeight
    const dpr=win.devicePixelRatio||1
    graphics.resize(w,h,dpr)
    hud.resize(w,h,dpr)
    pausedDraw=dirty=true
  }
  function save(checkpoint=false){
    if(!hud||inMenu||s.mode!=='campaign'||s.mission.result!=='playing'||page==='fault')return
    try{
      archive.write(s,hud.records(),checkpoint)
      lastSave=s.time
      if(!archive.durable()&&!warning){
        warning=true
        hud.say({type:'log',tone:'warn',text:'Storage disabled. Keep this tab open to retain the flight.'},s)
      }
    }catch(e){
      if(!warning){
        warning=true
        hud.say({type:'log',tone:'warn',text:'Flight recorder offline. The last checkpoint is safe.'},s)
        console.error(e)
      }
    }
  }
  function pageTo(next=''){
    if(next&&!modals.has(next))return
    const old=page
    if(next==='help'&&old!=='help')helpFrom=old||'pause'
    page=next
    s.paused=!!next
    if(input&&next!==old)input.reset()
    accum=0
    pausedDraw=dirty=true
    const menu=PAGES.includes(next)
    for(const id of PANELS)el(id).hidden=next!==id
    el('chrome').hidden=!!next
    if(next)hud.clear()
    if(!menu)menus.hide()
    el('menus').hidden=!menu
    if(menu)menus.show(next,s,{...options,saved:archive.available(),returnTo:helpFrom})
    if(next==='nav')chart.update(s)
    if(next==='engineering')engineering.update(s)
    if(next==='logbook')hud.log(s)
    if(!next)canvas.focus({preventScroll:true})
    if(next&&next!=='title'&&!inMenu)save()
    if(next)walk?.update(s,0)
    sounds.update(s,0)
  }
  function switchWalk(){
    const onFoot=s.view==='walk'
    if(!onFoot&&activeWalk){walk.leave();activeWalk=false}
    if(onFoot&&(!activeWalk||pendingStation)){
      graphics.camera.clearViewOffset()
      graphics.camera.up.set(0,1,0)
      graphics.camera.updateProjectionMatrix()
      walk.enter(s,pendingStation||undefined)
      activeWalk=true
      pendingStation=''
    }
  }
  function sortie(data){
    if(activeWalk)walk.leave()
    activeWalk=false
    pendingStation=''
    inMenu=false
    s=data.s
    lastSave=s.time
    queued=[];markers=[]
    input.reset()
    input.orbit.zoom=1
    hud.reset(data.records)
    graphics.reset()
    graphics.viewerState.landed=s.landed
    graphics.viewerState.environment=s.landed?'berth':s.place
    graphics.viewerState.quality=options.quality
    switchWalk()
    pageTo()
    if(s.damage.isolated)graphics.openDoors(true)
    if(data.fresh)save(true)
    else hud.say({type:'log',text:'Flight recorder restored. You have the ship.'},s)
  }
  function audioEvent(e){
    if(!options.muted)sounds.event(e,s)
  }
  function notify(e){
    hud.say(e,s)
    audioEvent(e)
    graphics.event(e,s)
    if(['takeoff','arrival','dock'].includes(e.type)&&!reduced){
      const curtain=el('curtain')
      curtain.classList.add('blackout')
      win.clearTimeout(blink)
      blink=win.setTimeout(()=>curtain.classList.remove('blackout'),170)
    }
  }
  function tick(commands,actions){
    const wasIsolated=s.damage.isolated
    const events=step(s,DT,{...commands,actions})
    switchWalk()
    if(s.damage.isolated!==wasIsolated)graphics.openDoors(s.damage.isolated)
    let checkpoint=false
    for(const e of events){
      if(e.type==='checkpoint')checkpoint=true
      else notify(e)
    }
    if(checkpoint||s.time-lastSave>=12)save(checkpoint)
    if(s.mission.result!=='playing'){
      pageTo(s.mission.result)
      if(s.mission.result==='lost'){
        const prior=archive.read('checkpoint')
        if(prior&&s.mode==='campaign')archive.write(prior.s,prior.records)
      }
    }
  }
  function command(action){
    if(!page){queued.push(action);return}
    if(!PANELS.includes(page))return
    // Plotting and engineering suspend flight. Commit each command in one
    // real simulation tick so that both panels see exactly what the helm sees.
    s.paused=false
    tick({},[action])
    s.paused=!!page
    if(page==='nav')chart.update(s)
    if(page==='engineering')engineering.update(s)
    dirty=pausedDraw=true
  }
  function dispatch(action){
    if(!action||disposed)return
    const type=action.type
    if(type==='reload'){win.location.reload();return}
    if(page==='loading'||page==='fault')return
    if(type==='start'||type==='sandbox'){
      sortie({s:createGame(type==='start'?'campaign':'sandbox'),fresh:true})
      if(type==='sandbox'){
        command({type:'travel',place:'rings'})
        command({type:'select',id:'relay'})
      }
      return
    }
    if(type==='continue'||type==='retry'){
      const last=type==='retry'?(s.mode==='campaign'&&archive.read('checkpoint')):archive.read()||archive.read('checkpoint')
      if(last)sortie(last)
      else dispatch({type:type==='retry'&&s.mode==='sandbox'?'sandbox':'start'})
      return
    }
    if(type==='title'){
      save()
      if(activeWalk)walk.leave()
      inMenu=true
      activeWalk=false
      queued=[];markers=[]
      s=createGame('campaign')
      graphics.reset()
      return pageTo('title')
    }
    if(type==='help'){
      if(page==='help')pageTo(helpFrom)
      else pageTo('help')
      return
    }
    if(type==='pause'){if(!page)pageTo('pause');return}
    if(type==='close'||type==='resume'){
      if(!inMenu&&s.mission.result==='playing')pageTo()
      return
    }
    if(type==='mute'||type==='quality'){
      if(type==='mute'){options.muted=!options.muted;sounds.mute(options.muted)}
      else{
        options.quality=options.quality==='balanced'?'high':'balanced'
        graphics.viewerState.quality=options.quality
        resize()
      }
      archive.configure(options.muted,options.quality)
      if(page)pageTo(page)
      else hud.say({type:'log',text:options.muted?'Sound off.':'Sound on.'},s)
      return
    }
    if(PAGES.includes(page))return
    if(PANELS.includes(type)||type==='panel'){
      const id=type==='panel'?action.id:type
      if(PANELS.includes(id))pageTo(page===id?'':id)
      return
    }
    if(type==='station'||type.startsWith('station-')){
      if(s.nav.jumping)return
      const id=action.id||type.slice(8)
      if(!stations.has(id))return
      pendingStation=id
      if(page)pageTo()
      command({type:'view',view:'walk'})
      return
    }
    if(type==='walk'||type==='view'){
      if(s.nav.jumping&&type==='walk')return
      const view=action.view||(type==='walk'?(s.view==='walk'?'cockpit':'walk'):(s.view==='chase'?'cockpit':'chase'))
      input.reset()
      command({type:'view',view})
      return
    }
    if(type==='primary'){
      if(s.view==='walk')return walk.interact(s)
      const choice=el('actions').querySelector('button.main')?.dataset.do
      if(choice)return dispatch({type:choice})
      return
    }
    if(type==='interact'&&s.view==='walk'){walk.interact(s);return}
    if(type==='scan'){input.scan(s);hud.force();return}
    if(type==='fire'){input.fire();return}
    if(type==='skirmish'&&s.mode!=='sandbox')return
    if(type==='manualRepair'&&!(s.view==='walk'&&s.room?.match(/workshop|engineering/i)))return
    command(action)
  }
  function frame(delta){
    if(disposed||page==='fault'||page==='loading')return
    const dt=Math.min(.15,Math.max(0,delta))
    const title=inMenu
    if(!page){
      accum+=dt
      while(accum>=DT&&!page){
        accum-=DT
        const actions=queued
        queued=[]
        tick(input.sample(s,DT),actions)
      }
      if(s.view==='walk'&&!page)walk.update(s,dt)
    }
    sounds.update(s,dt)
    if(!page||pausedDraw||title){
      graphics.render(s,(!page||title)?dt:0,{title,orbit:input.orbit,reduce:reduced})
      markers=title?[]:graphics.project(s)
      pausedDraw=false
    }
    if(!page)hud.draw(s,markers,walk,input.scanning())
    if(dirty){
      if(page==='nav')chart.update(s)
      if(page==='engineering')engineering.update(s)
      dirty=false
    }
  }
  function animateFrame(t){
    if(disposed||page==='fault')return
    try{
      if(!doc.hidden){
        // Keep the hangar view economical when left on the title screen.
        if(!inMenu||prev===null||t-prev>=1000/25){
          frame(prev===null?0:(t-prev)/1000)
          prev=t
        }
      }
      raf=win.requestAnimationFrame(animateFrame)
    }catch(e){fail(e)}
  }
  function dispose(){
    if(disposed)return
    disposed=true
    win.cancelAnimationFrame(raf)
    win.clearTimeout(bootTimer)
    win.clearTimeout(blink)
    for(const off of listeners)off()
    for(const x of [walk,input,menus,chart,engineering,sounds,graphics])x?.dispose()
  }
  const ready=(async()=>{
    try{
      const paint=()=>animate?new Promise(r=>win.requestAnimationFrame(r)):Promise.resolve()
      on(el('retry'),'click',e=>{if(e.target?.closest?.('[data-do=reload]'))win.location.reload()})
      progress(.02)
      await paint()
      hud=instruments(doc)
      graphics=await load(canvas,{progress,readBinary,quality:options.quality})
      if(disposed){graphics.dispose();return}
      graphics.add(createWorld)
      graphics.add(createDrones)
      graphics.add(createProbes)
      graphics.add(createEffects)
      walk=createWalk({...graphics,canvas,dispatch})
      chart=createChart(el('nav'),dispatch)
      engineering=createEngineering(el('engineering'),dispatch)
      menus=createMenus(el('menus'),dispatch,audioEvent)
      input=makeInput({doc,canvas,read,dispatch,unlock:()=>sounds.unlock(),pick})
      on(win,'resize',resize)
      on(doc,'visibilitychange',()=>{
        prev=null
        if(doc.hidden&&!page)pageTo('pause')
      })
      on(canvas,'webglcontextlost',e=>{
        e.preventDefault()
        save()
        fail(Error('Graphics link lost. Reopen the flight to restore your last position.'))
      })
      resize()
      progress(.94)
      await paint()
      pageTo('title')
      frame(0)
      progress(1)
      await paint()
      el('loader').dataset.finished='true'
      if(!animate)el('loader').hidden=true
      else{
        bootTimer=win.setTimeout(()=>{el('loader').hidden=true},660)
        raf=win.requestAnimationFrame(animateFrame)
      }
      return read()
    }catch(e){fail(e)}
  })()
  return {ready,read,frame,dispatch,save,dispose}
}
