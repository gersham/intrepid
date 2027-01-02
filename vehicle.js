// The two poses of the bottom leaf share the same hinge and developed length.
// Tail-profile ordinates are already in drawing convention (positive down).
const hingeStation=()=>s.stations.at(-1)
const bayFore=()=>s.bayStairs.aft
function rampProjection(shut){
 const z=shut?s.tailProfile.at(-2)[1]:-s.groundElevation
 return Math.sqrt(s.ramp[1]**2-(z+s.bayElevation)**2)
}
// The lowered leaf and the bay sill share a tangent arc over the hinge.
const crestRun=()=>s.rampCrest*Math.tan(Math.asin(rampDrop()/s.ramp[1])/2)
// Folding plate at the foot, solved as in model/ramp_motion.py. Distances aft
// of the hinge and depths below the bay deck.
function toePlate(){
 const p=s.rampToe,a=Math.asin(rampDrop()/s.ramp[1]),u=p.face+p.thickness
 const x=p.hinge*Math.cos(a)+p.pin*Math.sin(a),z=p.hinge*Math.sin(a)-p.pin*Math.cos(a)
 const lay=Math.asin((rampDrop()-z-.003)/Math.hypot(p.length,u))-Math.atan2(u,p.length)
 return {x,z,lay,tip:x+p.length*Math.cos(lay)-u*Math.sin(lay)}
}
function rampSurface(){
 const A=hingeStation(),D=-s.bayElevation,T=crestRun(),a=Math.asin(rampDrop()/s.ramp[1])
 return `M${A-T} ${D}Q${A} ${D} ${A+T*Math.cos(a)} ${D+T*Math.sin(a)}L${A+rampRun()} ${-s.groundElevation}M${A+toePlate().x} ${D+toePlate().z}L${A+toePlate().tip} ${-s.groundElevation}`
}
// Both outboard cylinders use the same pins and true motion as the 3D ramp.
// Returned ordinates are stations and depths in drawing coordinates.
function rampActuator(shut){
 const yaw=Math.asin(((shut?-s.tailProfile.at(-2)[1]:s.groundElevation)-s.bayElevation)/s.ramp[1])
 const pin=s.ramp[0]/2+s.rampPinOffset,hinge=hingeStation()
 const head=[hinge+.42,-1.6]
 const shoe=[hinge+4.05*Math.cos(yaw)-.24*Math.sin(yaw),-s.bayElevation-4.05*Math.sin(yaw)-.24*Math.cos(yaw)]
 return {pin,head,shoe}
}
function drawRam(top,bottom,showEnds=true){
 const [x,y]=top,[u,v]=bottom
 let out=''
 for(const [ratio,tint,gauge] of [[1,'#b1c2ca',.184],[.7,'#486375',.272],[.4,'#132731',.345],[.4,'#668396',.247]])
  out+=line('M'+x+' '+y+'L'+(x+(u-x)*ratio)+' '+(y+(v-y)*ratio),tint,gauge)
 if(showEnds)for(const [a,b] of [top,bottom])out+=dot(a,b,.184,'#1e3341',amber,.047)+dot(a,b,.061,glass)
 return out
}
const axleStations=()=>Array.from({length:4},(_,j)=>-2.69+1.79*j)
function restraints(){
 const ties=[],shoes=[]
 for(const sx of [-1,1])for(const sy of [-1,1]){
  ties.push([.684*sx,4.027*sy,-.951*sx,(4.342+.049*sx)*sy,'cross'],
   [.861*sx,4.04*sy,1.522*sx,4.287*sy,'diagonal'],
   [1.453*sx,1.793*sy,1.603*sx,1.904*sy,'clamp'])
  shoes.push([sx*1.309,sy*((sy<0?3.034:3.024)+.089),.437,.535])
 }
 return {ties,shoes}
}
function parkedAPC(){
 let out=''
 const light='#bdcdbc',green='#415d59',rim='#839f9d',tread='#0b1922'
 for(const x of [-1.309,1.309])for(const y of axleStations()){
  out+=roundBox(x-.268,y-.564,.536,1.128,.1,tread,rim,.05)
  for(let j=0;j<9;j++)out+=line(`M${x-.217} ${y-.47+j*.112}l.209 .054 .209 -.054`,'#71898f',.046)
 }
 out+=fillPath('M-1.17 -3.87H1.17L1.403 -3.62V2.94L1.04 3.86H-1.04L-1.403 2.94V-3.62Z',green,light,.049)
 out+=fillPath('M-1.009 -3.65H1.009L1.192 -3.49V1.86L.798 2.45H-.798L-1.192 1.86V-3.49Z','#30484a',rim,.047)
 for(const i of [-1,1]){
  out+=`<g transform="scale(${i} 1)">`
  for(let j=0;j<4;j++)out+=roundBox(1.27,-3.686+j*1.663,.235,1.549,.063,'#597573',light,.026)
  for(let j=0;j<3;j++){
   const y=-2.817+j*.544
   out+=roundBox(.657,y-.256,.482,.512,.035,tread,rim)
   for(let k=0;k<5;k++)out+=line(`M.73 ${y+(k-2)*.09}h.34`,rim,.036)
  }
  out+=dot(.493,1.37,.392,green,rim)+dot(.493,1.37,.318,'#273942',rim)
  out+=roundBox(.359,1.41,.27,.16,.016,glass)
  out+=fillPath('M.07 2.67H.93L1.03 3.397L.07 3.49Z','#1b4052','#85d7e7',.044)
  out+=line('M.16 3.304L.785 2.803M.07 2.56H.934M.17 3.7H.98',rim,.055)
  out+=line('M1.009 3.762l.265 -.118','#ffdf9d',.095)
  out+='</g>'
 }
 out+=roundBox(-.646,-3.33,1.292,1.717,.106,'#20353c',rim)
 out+=line('M-.492 -3.15H.492V-1.8H-.492ZM0 -3.15V-1.8M-.43 -3.943H.43',light,.039)
 out+=dot(0,-.092,.92,tread,rim)+dot(0,-.092,.807,green,amber,.057)
 out+=`<g transform="translate(0 -.092) rotate(23)">`
 out+=roundBox(-.619,-.494,1.238,.988,.16,green,light)+roundBox(-.479,-.315,.952,.748,.086,tread,rim)
 out+=roundBox(-.321,-.007,.642,.441,.069,'#345969',light)+line('M-.27 .333h.54',glass,.089)+'</g>'
 const {ties,shoes}=restraints()
 for(const [x,y,w,h] of shoes){
  out+=roundBox(x-w/2,y-h/2,w,h,.046,'#9e672f',amber,.035)
  for(const j of [-1,0,1])out+=line(`M${x-.148} ${y+j*.122}h.296`,'#ffcd77',.048)
 }
 for(const [x1,y1,x2,y2,kind] of ties){
  const d=`M${x1} ${y1}L${x2} ${y2}`
  out+=line(d,ink,.104)+line(d,amber,.054)
  if(kind!=='clamp')out+=`<g stroke-dasharray=".039 .071">${line(d,'#ffe4b0',.09)}</g>`
  out+=dot(x2,y2,.099,'#9d643d',amber,.032)+dot(x2,y2,.043,ink)
 }
 return `<g id="survey-apc" transform="translate(0 ${s.apcStation})">${out}</g>`
}
// Port and starboard share the four-corner skid. Motorcycles face aft,
// walkers face the centre aisle, and both travel through the first span.
function fieldSaddle({slot,x,y,bay}){
 const {mech,bike}=s.vehicleBays,port=bay==='P',sign=port?-1:1
 const {fittings:[u,v]}=s.freight,c=port?amber:aqua
 let out=roundBox(x-u/2,y-v/2,u,v,.085,'#102538','#658295',.054)
 for(const k of [-1,1]){
  for(const j of [-1,1])out+=dot(x+u*k/2,y+v*j/2,.089,amber)
  out+=line(`M${x-u/2} ${bike.station+.731*k}h${u}`,'#486678',.095)
 }
 out+=text(x,y-v/2+.785,slot,.525,amber)
 let wheels=''
 for(const k of [-1,1]){
  wheels+=roundBox(-.108,k*.731-.329,.216,.658,.081,ink,paper,.038)
  wheels+=line(`M0 ${k*.731-.221}v.442`,muted,.031)
 }
 wheels+=fillPath('M-.161 -.647H.161L.108 -.143L.184 .266L.096 .558H-.096L-.184 .266L-.108 -.143Z','#8c5e29',amber,.051)
 wheels+=roundBox(-.113,-.53,.226,.489,.041,ink)
 wheels+=line('M-.358 .296L0 .39L.358 .296',paper,.073)
 out+=groupAt(sign*bike.x,bike.station,1,wheels)
 out+='<g transform="translate('+sign*mech.x+' '+mech.station+') scale('+(-sign)+' 1)">'
 out+=roundBox(-.91,-.558,.23,1.116,.053,'#43566e',muted,.036)
 for(const k of [-1,1]){
  out+=roundBox(-.41,.68*k-.195,.75,.39,.128,port?'#91652d':'#607d89',c,.056)
  out+=dot(-.121,k*.677,.136,ink,c,.042)
  out+=roundBox(.175,k*.674-.141,.454,.282,.055,ink,c,.059)
  if(port)out+=line(`M.409 ${k*.576}h.302M.409 ${k*.765}h.302`,amber,.058)
 }
 out+=roundBox(-.542,-.471,.903,.942,.135,port?'#855a2d':'#b6c9cf',c,.062)
 out+=roundBox(-.308,-.338,.779,.676,.103,'#122537',c,.066)
 if(port)out+=line('M.172 -.322v.644M-.176 -.322v.644',amber,.058)
 else out+=roundBox(.411,.361,.216,.664,.074,'#1d625f',aqua,.065)+line('M.36 -.224v.448',glass,.052)
 return '<g class="vehicle-saddle" data-slot="'+slot+'"><title>'+slot+' · '+(port?mech.port:mech.starboard)+' + trail bike</title>'+out+'</g></g>'
}
function bayFrames(){
 let out=''
 for(const side of [-1,1]){
  const x=side*s.bayWidth/2
  for(const y of s.vehicleBays.columns){
   out+='<g class="bay-column">'+roundBox(x-.216,y-.265,.432,.53,.052,ink,amber,.068)
   out+=line(`M${x} ${y-.176}v.352m-.139 0h.278m-.278 -.352h.278`,paper,.068)+'</g>'
  }
 }
 return out
}
function freightCells(){
 const {centre,side}=s.freight,mid=(s.bayWidth/2+s.cargoEdge)/2
 const cells=[]
 for(const bay of ['P','C','S']){
  const main=bay==='C',lanes=main?centre.lanes:[bay==='P'?-mid:mid]
  const rows=(main?centre:side).stations
  for(const [j,y] of rows.entries())for(const [i,x] of lanes.entries())
   cells.push({bay,x,y,slot:bay+(j+1)+(main?'LMR'[i]:''),survey:!main&&y+s.freight.box[1]/2<s.cargoAccess})
 }
 return cells
}
function freightPocket({slot,x,y,bay}){
 const {box:[w,l],fittings:[dx,dy]}=s.freight
 const small=detail!=='bay'
 let out='',marks='',edges=''
 for(const i of [-1,1]){
  const u=i*(w/2+.102)
  edges+=`M${u} ${(.081-l)/2}v${l-.081}`
  if(!small)for(let j=-3;j<=3;j++)marks+=`M${u} ${.773*j-.079}v.158`
  for(const t of [-1,1]){
   const a=i*dx/2,b=t*dy/2
   out+='<g class="deck-lock">'
   out+=roundBox(a-.1475,b-.154,.295,.308,.044,'#102230','#93b0ba',small?.055:.038)
   if(!small)out+=roundBox(a-.088,b-.092,.176,.184,.028,'#496475')+line(`M${a} ${b-.088}v.176`,ink,.031)
   marks+=`M${a-.588*i} ${b-.242*t}h${.342*i}v${-.351*t}`
   out+='</g>'
  }
 }
 out+=line(edges,'#517182',.031)+line(marks,'#ce9e65',small?.054:.043)
 if(!small&&bay!=='C')out+=text(0,.17,slot,.57,'#acc2cc')
 return `<g class="freight-pocket" data-slot="${slot}" transform="translate(${x} ${y})">${out}</g>`
}
function freightSole(bay,loaded){
 const main=bay==='C',b=s.bayWidth/2,side=bay==='P'?-1:1
 const a=main?bayFore():s.cargoFore,end=main?hingeStation():s.cargoEnd
 const x=main?0:side*(b+s.cargoEdge)/2,w=main?2*b:s.cargoEdge-b
 const nx=main?6:2,ny=main?8:12
 let out='',seams='',rails='',grips=''
 for(let j=1;j<ny;j++)seams+=`M${x-w/2} ${a+(end-a)*j/ny}h${w}`
 for(let j=1;j<nx;j++)seams+=`M${x-w/2+w*j/nx} ${a}V${end}`
 out+=line(seams,'#355165',.033)
 // Crossover marks sit under the overhead joints, clear of the tyres.
 for(const i of [-1,1]){
  if(main){
   for(const d of [-1,1]){
    const y=s.freight.centre.stations.at(-1)+d*s.freight.transfer.gauge/2
    for(let j=0;j<4;j++){
     const x=(b-.483-j*.087)*i
     out+=line(`M${x-.078*i} ${y-.107*d}l${.078*i} ${.214*d}`,amber,.04)
    }
   }
   for(let j=0;j<8;j++){
    const y=a+.896+j*1.73
    rails+=`M${i*4.629} ${y-.735}v1.47`
    if(detail==='bay')for(let k=0;k<10;k++)grips+=`M${i*4.629-.05} ${y+(k-4.5)*.14}h.1`
   }
   out+=line(`M${i*4.798} ${a+.22}v10.46`,'#b18856',.036)
  }else if(!loaded){
   const u=x+i*.858
   for(let j=0;j<13;j++){
    const y=a+(j+.5)*(end-a)/13
    rails+=`M${u} ${y-.7165}v1.433`
    if(detail==='bay')for(let k=-2;k<=2;k++)grips+=`M${u} ${y+.286*k-.0845}v.169`
   }
  }
 }
 if(rails)out+=line(rails,'#0b1d2c',main?.162:.098)
 if(grips)out+=line(grips,'#648596',.058)
 if(!main){
  // Loadmaster’s station in the aft receiving lane.
  const u=side*(s.cargoEdge-.172)
  out+=roundBox(u-.075,s.cargoAccess-.296,.15,.592,.032,ink,glass,.046)
  for(const i of [-1,1])for(let k=0;k<6;k++)
   out+=line(`M${x+i*.701+(k-2.5)*.149-.045} ${end-.3}l.09 .166`,amber,.063)
 }
 return out
}
function bayLevel(){
 const loaded=detail==='loading',cells=freightCells()
 let out=''
 for(const bay of ['P','C','S']){
  let floor=freightSole(bay,loaded)
  for(const cell of cells)if(cell.bay===bay)
   floor+=!loaded&&s.vehicleBays.slots.includes(cell.slot)?fieldSaddle(cell):
     loaded||cell.survey?freightStackPlan(cell):freightPocket(cell)
  out+=roomGroup(bay==='C'?'bay':'cargo'+bay,floor)
 }
 out+=bayFrames()+stairPlan()+observationWindows()+cargoLeaves()
 if(!loaded){
  const a=s.apc[0]/2+s.walkClearance,l=s.apc[1]+2*s.walkClearance
  out+=`<path d="${box(-a,s.apcStation-l/2,2*a,l)}" fill="none" stroke="${aqua}" stroke-width="${detail==='main'?.077:.055}" stroke-dasharray=".19 .14"/>`
  out+=roomGroup('bay',parkedAPC())
 }
 return out
}
function rampPlan(){
 const w=s.ramp[0],f=hingeStation(),run=rampProjection(closed),half=s.rampSkinWidth/2
 // The pressure skin continues under both ram channels, outside the tread.
 let out=''
 for(const i of [-1,1]){
  out+='<g transform="scale('+i+' 1)">'
  out+=fillPath(box(w/2,f,half-w/2,run),'#203b4c','#90aebd',.055)
  out+=line(`M${half-.066} ${f+.05}v${run-.1}`,aqua,.045)
  out+='</g>'
 }
 // The toe plate takes the place of the last tread bay while the ramp is down.
 if(!closed){
  const p=toePlate(),q=s.rampToe.width
  out+=fillPath(box(-q/2,f+p.x,q,p.tip-p.x),'#35556a','#efb076',.055)
  out+=line(`M${-q/2+.12} ${f+p.tip-.12}h${q-.24}`,amber,.06)
 }
 for(let k=0;k<(closed?12:10);k++){
  const y=f+run*(k+.5)/12
  out+=line(`M${-w/2+.105} ${y}h${w-.21}`,'#6a8899',.043)
  for(const i of [-1,1]){
   out+=line(`M${(w/2-.127)*i} ${y-.123}v.246`,amber,.059)
   out+=line(`M${2.324*i-.414} ${y-.087}h.828m-.828 .174h.828`,'#91afbe',.031)
   out+=line(`M${1.26*i-.383} ${y-.087}h.766m-.766 .174h.766`,'#91afbe',.031)
  }
 }
 const a=rampActuator(closed)
 for(const i of [-1,1]){
  out+=line(`M${i*w/2} ${a.shoe[0]}H${i*a.pin}`,'#748e9a',.211)
  out+=drawRam([i*a.pin,a.head[0]],[i*a.pin,a.shoe[0]])
 }
 out+=line(`M${-w/2} ${f}h${w}M${-w/2} ${f+run}h${w}`,amber,.124)
 if(closed)out+=line(`M-1.51 ${f+.39}l3.02 ${run-.78}m0 ${.78-run}l-3.02 ${run-.78}`,amber,.07)
 else if(detail!=='loading')out+=line(`M0 ${f+.63}v${run-1.26}l-.34 -.419m.34 .419l.34 -.419`,amber,.087)
 return out
}
// Elevations and both ramp insets use a common cut through the actual 14 m hold.
function vehicleElevation(shut){
 const F=bayFore(),A=hingeStation(),G=-s.groundElevation,D=-s.bayElevation,T=D-s.bayHeight
 const tip=shut?s.tailProfile.at(-2):[A+rampRun(),G]
 const skin=s.tailProfile
 let m=fillPath(trace([...skin,[F,T]],true),'#1c3546','#98b9c7',.078)
 m+=fillPath(box(F,T,A-F,D-T),active('bay')?'#413629':'#172d3e','#95b2c2',.083)
 if(detail==='main')m+=line(`M${F} ${T}V${D}`,'#708c9e',.062)
 m+=line(`M${F} ${D}H${shut?A:A-crestRun()}`,'#d3e6eb',.137)
 // Equipment on the ceiling stays above the clear walkaround space.
 for(let j=0;j<8;j++){
  const x=F+j*(A-F)/8
  m+=line(box(x+.12,T-1.025,(A-F)/8-.24,.815),'#53768a',.069)
  m+=line(`M${x} ${T-1.16}l${(A-F)/16} -1.338l${(A-F)/16} 1.338`,'#577a8e',.068)
 }
 // The vacant centre bridge docks at the aft crossover.
 const left=F+.125,right=A-.247
 m+=line(`M${left} ${T+.093}H${right}M${left} ${T+.251}H${right}`,'#8eabbb',.068)
 for(let j=0;j<9;j++){
  const x=left+(j+.5)*(right-left)/9
  m+=line(`M${x} ${T}v.19`,'#a1bcca',.139)
 }
 m+=freightHoistProfile(true,s.freight.centre.stations.at(-1))
 m+=line('M75 -5.25V-2.5L77.28 -4.78L79.5 -1L80.89 -4.77L82.7 -2.4L84.6 -4.77L86 -3.8','#5c7c8e',.081)
 m+=line(trace(skin.slice(4)),aqua,.13)
 if(shut)m+=fillPath(trace([skin.at(-1),tip,[A,D]],true),'#173040')
 m+=line(shut?trace([[A,D],tip]):rampSurface(),amber,.235)+dot(A,D,.207,ink,amber,.09)
 const {head,shoe}=rampActuator(shut)
 m+=drawRam(head,shoe)
 // A vehicle facing aft, with the sensor pod, front glazing and four axles projected.
 let v=fillPath('M-3.89 -.62V-1.53L-3.66 -2.34L-3.54 -2.45H2.39L3.85 -1.54L3.982 -.99L3.64 -.53H-3.58Z','#435d5e','#c2d2c1',.069)
 v+=fillPath('M-1 -2.45V-2.68H-.61V-2.952L-.27 -3.025V-3.321H.331V-2.952H.562V-2.666H.828V-2.45Z','#38535b','#b5c9c2',.056)
 v+=line('M-3.23 -3.41l.308 .554v.406M-3.77 -1.47H3.87M2.727 -2.346L3.437 -1.848',glass,.076)
 for(const x of [-2.13,-.948,1.406])v+=roundBox(x,-2.17,.798,.288,.047,'#173446',glass,.048)
 for(const x of axleStations()){
  v+=dot(x,-.566,.566,'#101e2a','#a1b9bf',.061)+dot(x,-.566,.31,'#35505e','#91adbd',.058)+dot(x,-.566,.128,'#25343a')
  v+=line(`M${x-.693} -.889l.29 -.343h.806l.29 .343`,'#809a9b',.069)
 }
 for(const i of [-1,1]){
  v+=line(`M${i*3.946} -.817L${i*4.337} 0M${i*1.79} -.906L${i*1.9} 0`,amber,.071)
  v+=fillPath(`M${i*2.934} 0l${.29*i} -.273l${.132*i} .273Z`,amber)
 }
 return roomGroup('bay',m+groupAt(s.apcStation,D,1,v))
}
function baySheet(rooms){
 const k=21,X=x=>360+x*k,Y=y=>119+(y-s.crossroads.bayLock)*k
 const A=hingeStation(),b=s.bayWidth/2,m=(b+s.cargoEdge)/2
 const {side,centre}=s.freight,h=s.cargoHatches,f=stairFlight()
 const ids=['bay','cargoP','cargoS','ramp','eng','port','stbd','baylockP','baylockS']
 let out=outlineGrid(k,X(0),Y(0),sheetViews.bay[3])
 out+=subTitle(23,99,'01    /    SURVEY TEAM   /   4 TEU','start')
 out+=micro(697,99,'TRADE   8 TEU     /     FREIGHT   24 TEU',amber,'end')
 // Include the full 100° leaf sweep in this crop, even at the header.
 out+='<clipPath id="hold"><rect x="151" y="116" width="418" height="572"/></clipPath><g clip-path="url(#hold)">'
 out+=groupAt(X(0),Y(0),k,planGeometry(rooms,ids))+'</g>'
 out+=font(360,132,'WORKSHOP',12,paper,'middle',true,.65)
 for(const i of [-1,1]){
  const x=X(i*f.entry)
  out+=rule(`M${x} 122v22l-4 -6m4 6l4 -6`,aqua,1.55)
  out+=micro(X(i*m),125,i===1?'STBD':'PORT',aqua)
 }
 const mark=(i,x,y,base,label,sub,id,c=paper)=>{
  out+=leader(X(i*x),Y(y),360+i*207,base,label,sub,c,i===1?'start':'end',130,id)
 }
 const win=s.engineering,step=f.station+f.width*.23
 mark(-1,win.windowCenters.at(-1),f.fore,135,'Hold windows',win.windowCenters.length+' × '+win.windowWidth.toFixed(2)+' m','eng',glass)
 mark(1,f.entry+.302,f.station,135,'Upper turn','Deck 01  /  0.00 m','stbd',aqua)
 mark(-1,f.bottom+f.run/2,step,190,'Stair lockers',f.risers+' closed risers','bay',amber)
 mark(1,f.bottom*.47,step,190,'Shared landing',f.landing.toFixed(2)+' m clear','bay',aqua)
 mark(-1,m-.58,s.vehicleBays.mech.station-.77,243,'P1 · Mule-IV','Loader + trail bike','cargoP',amber)
 mark(1,m-.58,s.vehicleBays.mech.station-.77,243,'S1 · Aegis-Wall','Mech + trail bike','cargoS',aqua)
 mark(-1,b,s.vehicleBays.columns[1],298,'Columns','Three per side','cargoP',aqua)
 mark(1,1.60,s.apcStation-1.90,298,'Side clamps','Recessed anchors','bay',amber)
 mark(-1,s.apc[0]/2+s.walkClearance,s.apcStation,350,'Walkaround',s.walkClearance.toFixed(2)+' m clear','bay',aqua)
 mark(1,1.15,s.apcStation,350,'Survey APC',s.apc.map(d=>d.toFixed(2)).join(' × ')+' m','bay')
 mark(-1,m,side.stations[1]+1.23,404,'P2 · Freight','2 TEU','cargoP',paper)
 mark(1,m,side.stations[1]+1.23,404,'S2 · Freight','2 TEU','cargoS')
 mark(-1,b,s.cargoAccess,457,'Open bay','Shared pressure','cargoP',aqua)
 mark(1,b-.62,centre.stations.at(-1),457,'Rail crossing','STA '+centre.stations.at(-1).toFixed(2),'bay',glass)
 mark(-1,s.ramp[0]/2,A,499,'Ramp hinge','STA '+A.toFixed(2),'ramp',amber)
 mark(1,rampActuator(closed).pin,A+1.14,499,'Outboard rams','Clear of tread','ramp',amber)
 mark(-1,m,h.station,566,'Freight hatch',(h.outer-h.inner).toFixed(2)+' × '+h.height.toFixed(2)+' m','cargoP',aqua)
 mark(1,s.ramp[0]/2-.08,A+rampProjection(closed)-.36,566,closed?'Ramp raised':'Ramp lowered',rampProjection(closed).toFixed(2)+' m in plan','ramp',amber)
 out+=dimension(X(-b),Y(82.40),2*b*k,s.bayWidth.toFixed(2)+' m between frames',0,paper)
 out+=dimension(X(-s.ramp[0]/2),Y(83.87),s.ramp[0]*k,s.ramp[0].toFixed(2)+' m clear',0,amber)
 out+=scaleBar(24,625,k,3)
 out+=micro(24,654,'CENTRE HOLD',aqua,'start')+font(24,674,(A-bayFore()).toFixed(2)+' m long',12.5,paper,'start')
 out+=micro(696,634,'ALL BAYS',aqua,'end')+font(696,654,s.bayHeight.toFixed(2)+' m high',12.5,paper,'end')
 out+=font(696,674,'Deck −'+(-s.bayElevation).toFixed(2)+' m',12.5,paper,'end')
 out+=rule('M22 696H698')
 out+=subTitle(23,721,'02    /    TRANSFER BRIDGES','start')+micro(697,721,'OVERHEAD    /    PARKED',muted,'end')
 for(const [x,bay] of [[48,'P'],[110,'S'],[432,'C']])out+=groupAt(x,784,15.4,freightHoistPlan(bay))
 const note=(x,name,role,cfg)=>{
  out+=micro(x,758,name,aqua,'start')
  for(const [j,str] of [role,cfg.gauge.toFixed(2)+' m rail gauge',cfg.hoist?cfg.hoist.toFixed(2)+' m overhead':'Takes both hoists'].entries())
   out+=font(x,782+21*j,str,12.5,j?muted:paper,'start')
 }
 note(153,'PORT  /  STBD','Independent hoists',side)
 note(540,'CENTRE','Travelling bridge',centre)
 return out
}
