// Live captain's instruments. Draw into the existing four-to-one face and
// five-to-one repeaters in the GLB, so the same plot is seen on foot and
// from the acceleration couch. These are instruments, never saved state.
import {clamp,dot,len,sub,targetOf,unrotate} from './math.mjs'
import {design,hullCentre,nozzleOffset,nozzleWidth,nozzleStation} from '../viewer/stage/stations.js'
import {CAPACITY,hold} from './trade.mjs'
import {rating} from './power.mjs'

const paper='#e5eae4',amber='#ffb153',cyan='#85c8ce',ice='#93adb1',good='#9dcead',alarm='#ff6e50'
const line='#25444e',trace='#4a717c',tau=Math.PI*2
const names={orbit:'Caldera',berth:'Caldera 09',rings:'The rings',belt:'Outer belt',moon:'Nacre',earth:'Meridian',deep:'Lantern',jovian:'Pelagos',rocky:'Vesper',atmosphere:'Estuary'}
const pad=n=>String(n).padStart(2,'0')
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(pad).join(':')
const unit=x=>clamp(x,0,1)
const distance=m=>m<1000?Math.round(m)+' M':(m/1000).toFixed(2)+' KM'
const pct=n=>Math.round(unit(n)*100)

export function readings(s){
  const {flight:f,damage:d,nav:n,voyage:v,approach:a,scoop:q,power:p}=s
  const active=targetOf(s)
  const rel=active&&sub(active.p,f.p),range=rel?len(rel):0
  const closing=range?dot(sub(f.v,active.v),rel)/range:0
  const locked=s.landed||v.docked||n.jumping
  const auto=a.active?a.guided:q.active?q.guided:f.assist
  const name=names[s.place]||'Transit'
  let course=active?.name?.split(' · ')[0]||'Open space'
  let state=auto?'Guided':'Manual'
  let value=active?distance(range):'No fix',unit='Range'
  if(n.jumping){
    state='In transit'
    course=names[n.destination]||'Transit'
    unit='Passage'
    value=pct(n.progress)+'%'
  }else if(v.docked||s.landed){
    state=v.docked?'Moored':'Landed'
    course=v.docked?course:s.place==='berth'?'Pad 09':name
    unit=v.docked?'Collar':'Gear'
    value='Locked'
  }else if(q.active){
    course='Pelagos stream'
    unit='Pressure'
    value=q.pressure.toFixed(1)+' kPa'
  }else if(a.active){
    unit=a.surface?'Altitude':'Clearance'
    value=distance(Math.max(0,a.clearance))
  }
  const thrust=q.active?q.open:locked?0:f.thrust
  const speed=n.jumping?rating.fieldC:q.active?q.speed:locked?0:f.speed
  return {name,course,range,closing,state,auto,unit,value,thrust,speed,
    fuel:p.propellant/rating.propellant,shield:d.shield/100,hull:d.hull/100,
    watts:p.draw,manifest:hold(s.trade),clock:clock(s.time)}
}

function display(c,w,h){
  c.textBaseline='middle'
  const paint=(ink,x,y,dx,dy)=>{c.fillStyle=ink;c.fillRect(x,y,dx,dy)}
  const stroke=(ink,t)=>{c.strokeStyle=ink;c.lineWidth=t;c.stroke()}
  const text=(v,x,y,size=19,ink=paper,align='left',width=w)=>{
    c.font='bold '+size+'px Arial,sans-serif'
    c.fillStyle=ink
    c.textAlign=align
    c.fillText(String(v).toUpperCase(),x,y,width)
  }
  const path=(ink,t,...coords)=>{
    c.beginPath()
    for(let j=0;j<coords.length;j+=2)c.lineTo(coords[j],coords[j+1])
    stroke(ink,t)
  }
  const arc=(x,y,r,ink,t=2,from=0,to=tau)=>{
    c.beginPath();c.arc(x,y,r,from,to)
    stroke(ink,t)
  }
  const ticks=(x,y,r,n,from=0,span=tau,lit=0,ink=cyan)=>{
    c.save()
    c.translate(x,y)
    c.rotate(from)
    for(let i=0;i<n;i++){
      paint(i<lit*n?ink:trace,r-(i%5?7:14),-1.3,i%5?7:14,2.6)
      c.rotate(span/n)
    }
    c.restore()
  }
  const meter=(x,y,r,label,n,v,ink)=>{
    const from=.381*tau,span=.738*tau
    arc(x,y,r,line,8,from,from+span)
    if(n>.001)arc(x,y,r,ink,8,from,from+span*unit(n))
    ticks(x,y,r+17,46,from,span,unit(n),ink)
    text(v,x,y-2,r*.54,paper,'center',r*1.65)
    text(label,x,y+.58*r,r*.265,ink,'center',r*1.6)
  }
  function deck(){
    // An anti-glare surface catches the overhead strip along its lip.
    // Dim the grid and keep the bright ink for the live needles.
    const background=c.createLinearGradient(0,0,0,h)
    if(background){
      background.addColorStop(0,'#17272d')
      background.addColorStop(.23,'#07141c')
      background.addColorStop(1,'#050d14')
    }
    paint(background||'#08151d',0,0,w,h)
    for(let x=0;x<=w;x+=36)paint('#15262c',x,0,1,h)
    for(let y=0;y<=h;y+=36)paint('#15262c',0,y,w,1)
    paint(trace,0,0,w,2)
    for(const x of [0,w-54]){
      paint(cyan,x,0,54,4)
      paint(trace,x,h-4,54,4)
    }
  }
  return {paint,text,path,arc,ticks,meter,deck}
}

function plot(c,pen,s,r){
  const {paint,arc,path,ticks,text}=pen
  const cx=720,cy=178
  c.save()
  c.translate(cx,cy)
  for(let i=1;i<=4;i++)arc(0,0,34*i,i===4?trace:line,i===4?2:1.3)
  ticks(0,0,150,72)
  path(trace,1.8,-129,0,129,0)
  path(trace,1.8,0,-126,0,126)
  for(const k of [-1,1])path(line,1.6,-94,k*94,94,-k*94)
  if(s.landed||s.voyage.docked){
    // Follow the current hull stations, including the projecting nose
    // and the line of each torch. A dock lock is forward. A landed ship
    // rests on three sets of shoes.
    const project=z=>(z-hullCentre)*2.42
    for(const side of [-1,1]){
      const x=metres=>side*metres*2.42
      const outline=design.hullHalfWidths.flatMap(([z,w])=>[x(w),project(z)])
      const fore=project(-design.bow.projection)
      path(cyan,3,0,fore,x(design.bow.faceWidth*.5),fore,...outline,0,outline.at(-1))
      for(const sign of [-1,1]){
        const edge=x(nozzleOffset+sign*nozzleWidth*.5)
        path(ice,1.9,edge,project(design.engine.throat-12),edge,project(nozzleStation))
      }
      path(amber,4.3,x(nozzleOffset-nozzleWidth*.5),project(nozzleStation),
        x(nozzleOffset+nozzleWidth*.5),project(nozzleStation))
      path(trace,1.8,x(5.8),project(23),x(6.2),project(44),x(17),project(67))
      if(s.voyage.docked){
        path(amber,5,side*9,fore-7,side*21,fore-7,side*21,fore+7)
      }
    }
    if(s.voyage.docked)path(good,4,-12,-7,0,5,23,-27)
    else for(const [x,z] of design.landingGear){
      const {halfPad,halfLength}=x?design.mainGear:design.noseGear
      const w=halfPad*4.84,h=halfLength*4.84
      paint(good,x*2.42-w/2,project(z)-h/2,w,h)
    }
  }else if(s.approach.active||s.scoop.active){
    const a=s.approach,q=s.scoop
    const x=q.active?(q.targetX-q.x)/44:-a.offset[0]/Math.max(a.tolerance,.2)
    const y=q.active?(q.altitude-q.targetAltitude)/29:a.offset[1]/Math.max(a.tolerance,.2)
    const factor=42/Math.max(1,Math.hypot(x,y)/2.6)
    arc(0,0,42,good,4)
    const dx=x*factor,dy=y*factor
    path(amber,5,dx-13,dy,dx,dy-13,dx+13,dy,dx,dy+13,dx-13,dy)
  }else if(s.nav.jumping){
    arc(0,0,115,cyan,6,-tau*.25,(s.nav.progress-.25)*tau)
    text('JUMP',0,-18,27,ice,'center')
    text(pct(s.nav.progress)+'%',0,21,38,amber,'center')
  }else{
    // Forward is up. A square-root range scale keeps close contacts
    // apart from the pilot symbol, even in a belt full of small rocks.
    const limit=Math.max(1000,2**Math.ceil(Math.log2(Math.max(1,r.range))))
    for(const m of s.entities){
      if(m.dead)continue
      const v=unrotate(s.flight.q,sub(m.p,s.flight.p))
      const d=len(v)
      if(d>limit*1.6)continue
      const mag=Math.hypot(v[0],v[2])||1
      const dr=clamp(Math.sqrt(d/limit)*124,32,126)
      const x=dr*v[0]/mag,y=dr*v[2]/mag
      const selected=m.id===s.target
      const col=m.hostile?alarm:selected?amber:m.scanned?good:m.kind==='rock'?trace:cyan
      if(selected){
        path(col,2,0,0,x,y)
        path(col,4,x-13,y,x,y-13,x+13,y,x,y+13,x-13,y)
      }else if(m.kind==='rock')paint(col,x-3,y-3,6,6)
      else arc(x,y,6,col,3)
    }
    path(paper,4,-12,13,0,-17,12,13,0,7,-12,13)
  }
  c.restore()
}

function consoleFace(c,s,r){
  const pen=display(c,1440,360)
  const {paint,text,meter}=pen
  pen.deck()
  for(const x of [374,1064]){
    paint(trace,x,19,2,316)
    paint(cyan,x,19,2,30)
  }
  text('SC–07   /   HELM',27,35,20,cyan)
  text(r.clock,350,35,20,ice,'right')
  text(r.course,27,97,32,paper,'left',322)
  paint(trace,28,127,315,2)
  text(r.unit,27,164,22,ice)
  text(r.value,347,164,25,amber,'right',192)
  const cruise=s.landed||s.voyage.docked||s.nav.jumping||s.scoop.active
  text(cruise?'Sector':'Closing',27,214,21,ice)
  text(cruise?r.name:Math.round(r.closing)+' m/s',347,214,22,paper,'right',183)
  meter(477,143,70,s.nav.jumping?'× C':'M/S',s.nav.jumping?1:r.speed/540,Math.round(r.speed),cyan)
  meter(961,143,70,'FUEL %',r.fuel,pct(r.fuel),r.fuel<.2?alarm:good)
  text(r.state,477,258,23,r.auto?amber:good,'center',157)
  text(pct(r.thrust)+'% '+(s.scoop.active?'SCOOP':'THRUST'),477,297,18,ice,'center')
  text('BUS',960,259,20,ice,'center')
  text(Math.round(r.watts)+' GW',960,296,24,paper,'center')
  plot(c,pen,s,r)
  const {free,sealed}=r.manifest
  text('CARGO',1094,35,20,cyan)
  text((CAPACITY-free)+' / '+CAPACITY+' TEU',1410,35,21,paper,'right')
  for(let i=0;i<CAPACITY;i++){
    const x=1094+40*i
    paint(i<sealed?amber:i<CAPACITY-free?cyan:line,x,66,35,39)
    if(i>=CAPACITY-free)paint('#08171e',x+2.5,69,30,33)
  }
  for(const [i,label,value] of [[0,'Hull',r.hull],[1,'Shield',r.shield]]){
    const y=157+i*51
    text(label,1094,y,21,ice)
    paint(line,1189,y-5,127,10)
    paint(value<.35?alarm:good,1189,y-5,127*unit(value),10)
    text(pct(value)+'%',1408,y,21,paper,'right')
  }
  for(const [x,label] of [[26,'N   /   CHART'],[1093,'P   /   SYSTEMS']]){
    paint('#122930',x,265,319,61)
    paint(trace,x,265,319,1.5)
    paint(amber,x,265,4,61)
    text(label,x+18,296,22,cyan)
    text('›',x+299,294,38,paper,'right')
  }
}

function repeaters(c,s,r){
  const {paint,text,meter,deck}=display(c,900,180)
  deck()
  meter(92,87,57,'HULL',r.hull,pct(r.hull),s.damage.breach?alarm:good)
  meter(258,87,57,'FUEL',r.fuel,pct(r.fuel),cyan)
  const out=r.watts/(2*rating.plant)
  meter(420,87,57,'GW',out,Math.round(r.watts),amber)
  paint(line,518,21,2,138)
  text(r.name,546,38,25,ice,'left',320)
  text(r.clock,543,96,53,paper)
  const d=s.damage
  const warn=d.manual||d.bot?'Weld  '+pct(d.repair)+'%':d.isolated?'Port isolated':'Pressure loss'
  text(d.breach?warn:r.state,547,147,22,d.breach?alarm:good)
}

// The wall monitor and the tilted reader on the repair bench share one
// texture. Put the most urgent readings at left, clear of the test coil.
function workshopFace(c,s,r){
  const {paint,text,meter,path,deck}=display(c,1024,576)
  const d=s.damage,busy=d.manual||d.bot,held=d.isolated||d.repair>=.5
  const ink=d.breach?(held?amber:alarm):busy?cyan:good
  const status=d.breach?(d.repair>=.5?'Test seal':held?'Isolated':'Breach'):busy?'Repair':'Sealed'
  deck()
  paint(d.breach?'#491b18':'#093548',0,0,1024,77)
  paint(ink,0,0,9,77)
  text(status,31,41,43,ink)
  text(d.breach?'Port trunk   /   07':'Engineering   /   07',985,41,31,paper,'right')
  meter(175,238,102,'Air %',d.pressure,pct(d.pressure),ink)
  meter(492,238,102,'Hull %',r.hull,pct(r.hull),cyan)
  paint(trace,653,101,2,443)
  for(const [label,x] of [['P',756],['S',923]]){
    const output=r.watts/(2*rating.plant)
    text(label+'  /  450',x,126,25,ice,'center')
    paint(line,x-26,168,52,249)
    paint(cyan,x-12,168,24,249)
    for(let i=0;i<9;i++){
      const y=180+i*28
      const colour=(9-i)<=Math.ceil(9*output)?amber:ice
      path(colour,4,x-59,y-6,x-39,y-12,x+39,y-12,x+59,y-6,x+59,y+3,x+38,y+10,x-38,y+10,x-59,y+3,x-59,y-6)
      paint('#0b3241',x-48,y-6,96,11)
      paint(colour,x-41,y+3,82,3)
    }
    text((r.watts/2).toFixed(1),x,467,37,paper,'center',148)
    text('GW',x,514,22,ice,'center')
  }
  const action=busy?(d.manual?'Local weld':'Patch   /   D8'):d.breach?'Await seal':'Port torch'
  const value=busy?d.repair:d.drive
  text(action,34,418,34,ice)
  text(pct(value)+'%',610,418,38,ink,'right')
  for(let i=0;i<32;i++)paint(i<Math.round(value*32)?ink:line,35+i*18,458,14,29)
  text(d.breach?'Jump inhibited':r.clock,34,528,27,ink)
  text(Math.round(r.watts)+' GW',610,528,27,paper,'right')
}

export function createCommandDeck(T,root,doc,copySampler){
  const maps=new Map(),screens=[]
  let panel
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    for(const mat of [].concat(mesh.material||[])){
      if(!mat.map||maps.has(mat))continue
      const name=(mat.name||'').replace(/\.\d{3}$/,'')
      const command=name==='lcd.console4'
      const workshop=name==='lcd.10'
      if(!command&&!workshop&&name!=='lcd.overhead')continue
      const plane=doc.createElement('canvas')
      plane.width=workshop?1024:command?1440:900
      plane.height=workshop?576:command?360:180
      const c=plane.getContext('2d',{alpha:false})
      if(!c)continue
      const still=mat.map
      const image=new T.CanvasTexture(plane)
      copySampler(image,still)
      image.colorSpace=T.SRGBColorSpace
      image.anisotropy=Math.min(4,still.anisotropy)
      image.name=workshop?'Engineering / pressure':command?'Command / traffic':'Command / overhead'
      const screen={mat,mesh,still,image,workshop,paint:workshop?workshopFace:command?consoleFace:repeaters,c}
      maps.set(mat,screen)
      screens.push(screen)
      if(command)panel=screen
    }
  })
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  let frame=-1,previous,room=false
  function update(s,active,workshop=false){
    // Avionics also uses the stock reactor face. Restore it when the
    // operator leaves the workshop, even during the same simulation tick.
    const next=active?'bridge':workshop?'workshop':false
    if(room!==next){
      for(const {mat,still} of screens)mat.map=still
      room=next
      frame=-1
    }
    if(!room)return
    // Five refreshes per simulated second, including manual flight.
    // An open chart, a photograph and a hidden cockpit cost no uploads.
    const now=Math.floor(s.time*5)
    if(previous===s&&now===frame)return
    frame=now;previous=s
    const r=readings(s)
    for(const {mat,image,c,paint,workshop} of screens){
      if(workshop!==(room==='workshop'))continue
      paint(c,s,r)
      mat.map=image
      image.needsUpdate=true
    }
  }
  function pick(camera,x,y){
    if(room!=='bridge'||!panel)return
    pointer.set(x,y)
    ray.setFromCamera(pointer,camera)
    const hit=ray.intersectObject(panel.mesh,false)[0]
    if(!hit?.uv||hit.face&&Array.isArray(panel.mesh.material)&&panel.mesh.material[hit.face.materialIndex]!==panel.mat)return
    const uv=panel.image.transformUv(hit.uv)
    if(uv.x<.26)return 'nav'
    if(uv.x>.74)return 'engineering'
  }
  function dispose(){
    for(const {mat,still,image} of screens){mat.map=still;image.dispose()}
    screens.length=0
    maps.clear()
    panel=previous=null
  }
  return {update,pick,dispose}
}
