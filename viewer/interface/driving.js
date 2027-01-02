import {driving,vehicleById,hinge,leavePoint,toggleReturn} from '../control/vehicles.js'

const lenses=['Follow','Visor','Front']
const slots=['follow','visor','front']
const actions={KeyX:'leave',KeyR:'recover',KeyV:'lens'}
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'ShiftLeft','ShiftRight','Space'])
const pad=(code,key,label)=>'<button type="button" data-rv-hold="'+code+'" aria-label="'+label+'">'+key+'</button>'
const button=(id,key,label)=>'<button type="button" data-ride="'+id+'"><kbd>'+key+'</kbd><span>'+label+'</span></button>'
const markup=`
  <header>
    <div class="rv-model"><small></small><b></b></div>
    <div class="rv-tools">${button('lens','V','Follow')}${button('recover','R','Stow')}${button('leave','X','Dismount')}</div>
  </header>
  <div class="rv-lower">
    <div class="rv-pad rv-turn">${pad('KeyA','‹','Steer left')}${pad('KeyD','›','Steer right')}</div>
    <div class="rv-panel">
      <div class="rv-dial"><strong>00</strong><small>KM/H</small></div>
      <div class="rv-read"><b></b><output></output></div>
      <i></i>
    </div>
    <div class="rv-pad rv-drive">${pad('KeyW','⌃','Forward')}${pad('Space','■','Brake')}${pad('KeyS','⌄','Reverse')}</div>
  </div>
  <div class="rv-keys"><span><kbd>W</kbd><kbd>S</kbd> Drive</span><span><kbd>A</kbd><kbd>D</kbd> Steer</span>
    <span><kbd>Space</kbd> Brake</span><span><kbd>Shift</kbd> Boost</span><span>Drag to look</span></div>
`
const set=(n,x)=>{if(n.textContent!==x)n.textContent=x}

// This console is shared with Dead Reckoning. It owns input only while a
// driver is present. Modal dialogs, camera changes and lost captures all
// release the throttle, including on a multi-touch display.
export function drivePanel({root,canvas,state,leave,active=()=>true,notice=()=>''}) {
  const doc=root.ownerDocument,win=doc.defaultView
  const panel=doc.createElement('section')
  panel.className='rv-console'
  panel.setAttribute('aria-label','Field vehicle controls')
  panel.innerHTML=markup
  panel.hidden=true
  root.append(panel)
  const find=selector=>panel.querySelector(selector)
  const model=find('.rv-model b'),detail=find('.rv-model small'),dial=find('strong')
  const zone=find('.rv-read b'),prompt=find('output')
  const lens=find('[data-ride=lens] span'),recover=find('[data-ride=recover] span')
  const unload=find('[data-ride=leave]')
  const keys=new Set(),controls=new Map(),off=[]
  let drag
  const on=(el,event,fn,capture=false)=>{
    el.addEventListener(event,fn,capture)
    off.push(()=>el.removeEventListener(event,fn,capture))
  }
  const engaged=()=>!!driving(state)&&active()&&!doc.hidden
  function stop(){
    keys.clear()
    for(const key of controls.values())key.classList.remove('rv-down')
    controls.clear()
    drag=null
  }
  function use(key){
    if(!engaged())return
    if(key==='leave')leave()
    if(key==='recover'){stop();toggleReturn(state)}
    if(key==='lens'){
      state.driveCam=slots[(slots.indexOf(state.driveCam||'follow')+1)%slots.length]
      state.driveLook=state.drivePitch=0
    }
    canvas.focus({preventScroll:true})
    paint()
  }
  on(win,'keydown',e=>{
    if(!engaged()||e.altKey||e.ctrlKey||e.metaKey)return
    const code=e.code
    if(!movement.has(code)&&!actions[code])return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(movement.has(code))keys.add(code)
    else use(actions[code])
  },true)
  on(win,'keyup',e=>keys.delete(e.code),true)
  on(win,'blur',stop)
  on(doc,'visibilitychange',stop)
  on(panel,'click',e=>use(e.target.closest('[data-ride]')?.dataset.ride))
  on(panel,'pointerdown',e=>{
    const key=e.target.closest('[data-rv-hold]')
    if(!engaged()||!key)return
    e.preventDefault()
    key.setPointerCapture?.(e.pointerId)
    key.classList.add('rv-down')
    controls.set(e.pointerId,key)
  })
  function release(e){
    if(e.pointerId===drag?.id)drag=null
    const key=controls.get(e.pointerId)
    key?.classList.remove('rv-down')
    controls.delete(e.pointerId)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(win,type,release,true)
  on(canvas,'pointerdown',e=>{
    if(!engaged()||drag)return
    e.preventDefault()
    e.stopImmediatePropagation()
    canvas.setPointerCapture?.(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  },true)
  on(canvas,'pointermove',e=>{
    if(!engaged()||e.pointerId!==drag?.id)return
    const gain=2.6/Math.max(300,canvas.clientHeight)
    state.driveLook=(state.driveLook||0)+(e.clientX-drag.x)*gain
    state.drivePitch=Math.max(-.42,Math.min(.81,(state.drivePitch||0)+(e.clientY-drag.y)*gain))
    drag.x=e.clientX;drag.y=e.clientY
  })
  on(canvas,'dblclick',()=>{if(engaged())state.drivePitch=state.driveLook=0})
  const held=code=>{
    if(keys.has(code))return 1
    for(const key of controls.values())if(key.dataset.rvHold===code)return 1
    return 0
  }
  function sample(){
    if(!engaged()){stop();return {brake:true}}
    return {throttle:(held('KeyW')||held('ArrowUp'))-(held('KeyS')||held('ArrowDown')),
      steer:(held('KeyD')||held('ArrowRight'))-(held('KeyA')||held('ArrowLeft')),
      brake:held('Space'),fast:held('ShiftLeft')||held('ShiftRight')}
  }
  function paint(){
    const d=driving(state)
    const show=!!d&&active()&&!state.error&&!state.loading
    if(show===panel.hidden){
      panel.hidden=!show
      root.classList.toggle('rv-driving',show)
      if(!show)stop()
    }
    if(!show)return
    const u=vehicleById[d.id],free=d.phase==='field',rack=d.phase==='draw'
    const canExit=!!leavePoint(state,d)
    const ramp=!free&&d.z>=hinge-.6
    const speed=Math.round(Math.abs(d.speed)*3.6)
    const area=free?'Surface':rack?d.returning?'Securing':'Releasing':ramp?'Ramp':'Aisle'
    const label=d.returning?'Returning to '+u.slot:rack?d.t<.12?'Releasing clamps':
      u.bike?'Transfer slide':d.t<.72?'Walking clear':'Pivoting aft':
      free?canExit?'X to step out':speed?'Brake to dismount':'Find clear ground':
      d.speed<-.04?'Reverse to stow':d.speed>.04?'Steering assist':'Hold W to drive'
    set(detail,'INTREPID  /  '+u.slot)
    set(model,u.title)
    set(dial,String(speed).padStart(2,'0'))
    set(zone,area+'  ·  '+(d.blocked?'HOLD':d.speed<-.04?'REV':d.speed>.04?'FWD':'IDLE'))
    set(prompt,d.blocked||notice()||label)
    set(lens,lenses[slots.indexOf(state.driveCam||'follow')])
    set(recover,d.returning?'Cancel':'Stow')
    if(unload.disabled===canExit)unload.disabled=!canExit
    panel.classList.toggle('rv-hold',!!d.blocked)
    const pace=Math.min(1,Math.abs(d.speed)/u.speed).toFixed(2)
    if(panel.style.getPropertyValue('--pace')!==pace)panel.style.setProperty('--pace',pace)
  }
  function dispose(){
    stop()
    for(const end of off)end()
    root.classList.remove('rv-driving')
    panel.remove()
  }
  return {paint,sample,stop,dispose}
}
