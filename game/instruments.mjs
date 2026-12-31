import {dist,targetOf,clamp} from './math.mjs'
import {paintHUD} from './hud.mjs'

const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':')
const pad=n=>String(n).padStart(2,'0')
const title=n=>n?n[0].toUpperCase()+n.slice(1):'Deck'
const common=[['view','V','Camera'],['walk','C','Leave seat'],['logbook','L','Log']]
const seat=['walk','C','Take seat']
const seals=['isolate','Y','Isolate']
const repair=['repair','H','Send Patch']
const fire=['fire','Space','Fire']
const assist=on=>['assist','G',on?'Tracking':'Approach']
const station=['station-bay','','Vehicle deck']
const map=['nav','N','Chart']
const scan=['scan','F','Scan']
const crew=['station-engineering','','Workshop']
const next=['objectiveTarget','T','Orders']
const gate=['jump','J','Jump']
const pickup=['interact','I','Recover']
const probe=['probe','B','Probe']
const threat=['cycle','Tab','Target']
const engage=['skirmish','K','Skirmish']
function controls(s){
  const {flight:f,mission:m,damage:d}=s
  if(s.view==='walk'){
    const actions=[['interact','I','Interact'],seat]
    if(d.breach&&!d.bot&&!d.manual)actions.push(repair)
    if(d.breach&&!d.isolated)actions.push(seals)
    return [...actions,station,crew,['logbook','L','Stations']]
  }
  if(s.landed)return [['takeoff','Enter','Takeoff'],...common]
  if(s.nav.jumping)return [['view','V','Camera'],['logbook','L','Log']]
  const target=targetOf(s), hostiles=s.entities.some(e=>e.hostile&&!e.dead)
  const tracking=assist(f.assist)
  if(d.breach&&!hostiles){
    const options=[!d.isolated&&seals,!(d.bot||d.manual)&&repair,crew].filter(Boolean)
    return [...options,...common]
  }
  if(hostiles)return [target?.hostile?fire:threat,tracking,['missile','R','Missile'],target?.hostile?threat:fire,...common]
  if(s.mode==='sandbox')return [target?tracking:map,threat,scan,probe,engage,...common]
  const near=target&&dist(f.p,target.p)
  const actions=[]
  if(m.targetId&&m.targetId!==s.target)actions.push(next)
  if(!target)return [...actions,threat,map,...common]
  if(target.id==='gate'){
    const ready=near<650&&f.speed<45
    actions.push(...(ready?[gate,tracking]:[tracking,gate]))
  }else if(target.id==='pod'&&m.phase==='pod'){
    actions.push(...(near<400&&f.speed<25?[pickup,tracking]:[tracking,pickup]))
  }else if(!target.scanned&&target.kind!=='station'){
    actions.push(...(near<1500?[scan,tracking,probe]:[tracking,scan,probe]))
  }else actions.push(tracking)
  return [...actions,threat,...common]
}

function element(tag,cls,value){
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(value)node.textContent=value
  return node
}
function button(action,key,label,main){
  const b=element('button',main?'main':'',label)
  b.type='button'
  b.dataset.do=action
  if(key)b.append(element('kbd','',key))
  return b
}
function populateLog(el,s,records) {
  const wrap=element('section','log')
  const header=element('header'),box=element('div','glass-controls')
  box.append(button('close','Esc','Close'))
  header.append(element('div','kicker','SC–07   /   '+clock(s.time)),box)
  wrap.append(header,element('h2','',s.mode==='sandbox'?'Flight recorder':'Mission record'))
  const columns=element('div','columns')
  const messages=element('ol','scroll')
  for(const row of [...records].reverse()){
    const li=element('li','entry')
    li.append(element('small','',clock(row.time)+'   /   '+row.from),element('p','',row.text))
    messages.append(li)
  }
  if(!messages.childElementCount)messages.append(element('li','entry','No transmissions.'))
  const deck=element('section')
  deck.append(element('h3','','Crew stations'),element('p','lead',s.mission.objective+'. '+s.mission.hint))
  const stations=element('div','deck glass-controls')
  for(const [id,room,sub] of [['bridge','Bridge','Command'],['lounge','Lounge','Crew deck'],['engineering','Workshop','Engineering'],['bay','Vehicle bay','Lower deck']]){
    const b=button('station-'+id,'',room)
    b.append(element('span','',sub))
    stations.append(b)
  }
  deck.append(stations)
  columns.append(messages,deck);wrap.append(columns)
  el.replaceChildren(wrap)
  box.firstChild.focus()
}

export function instruments(doc){
  const el=id=>doc.getElementById(id)
  const canvas=el('instruments'),ctx=canvas.getContext('2d')
  const bar=el('actions'),touch=el('touch')
  const alert=el('caution'),radio=el('transmission'),centre=el('walk-centre')
  const padinput=(...items)=>{
    const row=element('div')
    for(const [code,label] of items){
      const b=element('button','',label)
      b.dataset.hold=code
      row.append(b)
    }
    return row
  }
  const stick=padinput(['KeyA','◀'],['ArrowUp','▲'],['KeyD','▶'],['KeyQ','Roll L'],['ArrowDown','▼'],['KeyE','Roll R'])
  const drive=padinput(['KeyW','Fwd'],['ShiftLeft','Boost'],['KeyS','Back'],['KeyX','Brake'])
  drive.className='turn'
  touch.append(stick,drive)
  const hasTouch=!!doc.defaultView.matchMedia?.('(any-pointer:coarse)')?.matches
  let w,h,ratio,barKey,records=[],queue=[],now=null,lastPaint=-1
  function resize(width,height,dpr){
    w=width;h=height;ratio=clamp(dpr,1,2)
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
  }
  function say(e,s) {
    if(e.type!=='log'||!e.text)return
    const entry={from:e.speaker||'Flight computer',time:s.time,text:e.text,tone:e.tone||'info'}
    if(records.at(-1)?.text===entry.text&&s.time-records.at(-1).time<3.5)return
    records.push(entry)
    if(records.length>120)records.shift()
    if(entry.tone==='warn'){
      queue=queue.filter(r=>r.from!=='Flight computer')
      now=null
      queue.unshift(entry)
    }else{
      if(!e.speaker)queue=queue.filter(r=>r.from!==entry.from)
      if(queue.length>=5)queue.shift()
      queue.push(entry)
    }
  }
  function announcements(s){
    if(!now||s.time>=now.until){
      now=queue.shift()
      radio.hidden=!now
      if(now){
        const life=now.from==='Flight computer'?2.55:clamp(1+now.text.length/21,3.5,6.8)
        now.until=s.time+life
        text(el('sender'),now.from)
        text(el('message'),now.text)
        radio.dataset.tone=now.tone
      }
    }
  }
  function setButtons(s,scanHeld){
    const commands=controls(s)
    const key=commands.map(t=>t[0]+t[2]).join('|')
    if(barKey!==key){
      barKey=key
      const first=commands[0]?.[0]
      bar.replaceChildren(...commands.map(([name,k,label],idx)=>button(name,k,label,idx===0&&!['view','walk'].includes(first))))
    }
    for(const b of bar.children){
      const id=b.dataset.do
      if(id==='assist'||id==='scan'){
        const state=id==='assist'?s.flight.assist:scanHeld
        if(b.getAttribute('aria-pressed')!==String(!!state))b.setAttribute('aria-pressed',!!state)
      }
    }
  }
  function refresh(s,walk,held){
    const {mission:m,damage:d}=s
    const foot=s.view==='walk',free=s.mode==='sandbox'
    const label=foot?title(s.room):free?'Free flight':m.title
    text(el('mission-code'),label)
    text(el('stage-index'),foot?'SC–07':free?title(s.place):pad(m.stage+1)+'  /  06')
    text(el('directive'),m.objective)
    text(el('instruction'),foot?'WASD to move · Drag to look · I to interact':s.nav.jumping?'Transit under way. Hold present course.':m.hint)
    const caution=d.breach?(d.manual||d.bot?(d.manual?'Workshop':'Patch')+'  /  Repair '+Math.floor(d.repair*100)+'%':d.isolated?'Hull breach · Section isolated':'Pressure loss · Isolate section'):
      s.combat.overheated?'Cooling barrels':d.hull<30?'Hull critical':''
    alert.hidden=!caution
    if(caution)text(alert,caution)
    const prompt=foot?walk.prompt(s):''
    el('station').hidden=!prompt
    if(prompt)text(el('station'),prompt)
    centre.hidden=!foot
    touch.hidden=!hasTouch||foot||s.landed||s.nav.jumping
    announcements(s)
    setButtons(s,held)
  }
  function draw(s,markers,walk,scanHeld){
    ctx.clearRect(0,0,w,h)
    if(s.view!=='walk'){
      ctx.save()
      paintHUD(ctx,w,h,s,markers)
      ctx.restore()
    }
    if(Math.abs(s.time-lastPaint)>.055||barKey===null){
      refresh(s,walk,scanHeld)
      lastPaint=s.time
    }
  }
  function reset(log=[]){
    records=log.slice(-120);barKey=null;queue=[];now=null;lastPaint=-1
    radio.hidden=true
  }
  return {draw,say,resize,reset,log:s=>populateLog(el('logbook'),s,records),records:()=>records,
    clear:()=>{ctx.clearRect(0,0,w,h);barKey=null},force:()=>{lastPaint=-1}}
}
