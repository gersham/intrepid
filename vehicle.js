// The two poses of the bottom leaf share the same hinge and developed length.
// Tail-profile ordinates are already in drawing convention (positive down).
const hingeStation=()=>s.stations.at(-1)
const bayFore=()=>s.bayStairs.aft
function rampProjection(shut){
 const z=shut?s.tailProfile.at(-2)[1]:-s.groundElevation
 return Math.sqrt(s.ramp[1]**2-(z+s.bayElevation)**2)
}
// Both outboard cylinders use the same pins and true motion as the 3D ramp.
// Returned ordinates are stations and depths in drawing coordinates.
function rampActuator(shut){
 const yaw=Math.asin(((shut?1:s.groundElevation)-s.bayElevation)/s.ramp[1])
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
function freightPallets(i){
 let out=''
 for(let j=0;j<6;j++){
  const x=6.78*i,y=62.096+1.906*j
  out+='<g class="pallet">'
  out+=roundBox(x-.607,y-.7865,1.214,1.573,.082,'#2f485a','#8aabbe',.043)
  if(j===2){
   for(const k of [-1,0,1])out+=dot(x,y+.476*k,.214,'#1f3545','#94b0bc')+dot(x,y+.476*k,.098,'#956345',amber,.022)
  }else{
   out+=roundBox(x-.548,y-.71,1.096,1.42,.065,['#4d6462','#3b5360','#574f42'][j%3],'#87a6a8')
   out+=line(box(x-.379,y-.345,.758,.69),'#8da5ab',.023)
   for(const k of [-1,1])out+=line(`M${x-.558} ${y+.517*k}h1.116`,'#dab889',.071)
  }
  for(const dx of [-.53,.53])out+=line(`M${x+dx-.064} ${y-.875}h.128`,amber,.058)
  out+='</g>'
 }
 // The two rear positions are flush rollers, not extra occupied racks.
 out+='<g transform="scale('+i+' 1)">'
 for(const x of [4.867,5.94])out+=line(`M${x} 61.169V77.081`,'#907856',.034)
 for(const x of [5.04,5.529,6.533,7.02]){
  out+=line(`M${x} 72.487V77.099`,'#101e2a',.148)
  for(let j=0;j<25;j++)out+=line(`M${x-.061} ${72.602+j*.182}h.122`,'#78939f',.048)
 }
 for(const y of [73.481,75.384]){
  out+='<g class="return-position">'
  for(const sign of [-1,1])for(const dir of [-1,1])
   out+=line(`M${6.032+sign*.894} ${y+dir*.732}h${-sign*.191}m${sign*.191} 0v${-dir*.246}`,'#b8d6d1',.044)
  out+='</g>'
 }
 return out+'</g>'
}
function bayLevel(){
 const b=s.bayWidth/2,F=bayFore(),A=hingeStation()
 let out='',path=''
 for(let j=1;j<8;j++)path+=`M${-b} ${F+(A-F)*j/8}h${b*2}`
 for(let j=1;j<5;j++)path+=`M${b*(j*.4-1)} ${F}V${A}`
 out+=line(path,'#30485c',.025)
 for(const i of [-1,1]){
  out+=freightPallets(i)
  out+=`<g transform="scale(${i} 1)">`
  for(const x of [1.916,3.612]){
   out+=line(`M${x} ${F+.26}V${A-.26}`,'#0f202e',.15)
   for(let n=0;n<16;n++)out+=dot(x,61.486+n*.871,.064,'#102736','#71909f',.026)
  }
  out+=line('M2.061 61.45V74.66M2.135 61.45V74.66','#ad8755',.033)
  for(const y of [64.221,66.551,69.643,71.887])out+=roundBox(b-.56,y-.242,.574,.484,.06,'#50697d','#89a3ae')
  for(const y of [62.43,73.17])for(let j=0;j<6;j++)out+=line(`M${2.24+j*.207} ${y-.105}l.143 .218`,amber,.07)
  for(const y of [63.66,72.35])out+=line(`M.68 ${y}h1.071`,amber,.053)
  out+='</g>'
 }
 out+=stairPlan()+observationWindows()+cargoLeaves()
 const a=s.apc[0]/2+s.walkClearance,l=s.apc[1]+2*s.walkClearance
 out+=`<path d="${box(-a,s.apcStation-l/2,2*a,l)}" fill="none" stroke="${aqua}" stroke-width="${detail==='main'?.077:.054}" stroke-dasharray=".19 .14"/>`
 out+=parkedAPC()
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
 for(let k=0;k<12;k++){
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
 if(!closed)out+=line(`M0 ${f+.63}v${run-1.26}l-.34 -.419m.34 .419l.34 -.419`,amber,.087)
 else out+=line(`M-1.51 ${f+.39}l3.02 ${run-.78}m0 ${.78-run}l-3.02 ${run-.78}`,amber,.07)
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
 m+=line(`M${F} ${D}H${A}`,'#d3e6eb',.137)
 // Equipment on the ceiling stays above the clear walkaround space.
 for(let j=0;j<8;j++){
  const x=F+j*(A-F)/8
  m+=line(box(x+.12,T-1.025,(A-F)/8-.24,.815),'#53768a',.069)
  m+=line(`M${x} ${T-1.16}l${(A-F)/16} -1.338l${(A-F)/16} 1.338`,'#577a8e',.068)
 }
 m+=line(`M${F+.2} -1.977H${A-.1}`,'#81a1ae',.08)
 m+=roundBox(F+.994,-1.97,.93,.362,.04,'#ac7043',amber,.05)
 m+=line(`M${F+1.465} -1.68v.478`+circle(F+1.465,-1.19,.092),amber,.071)
 m+=line('M75 -5.25V-2.5L77.28 -4.78L79.5 -1L80.89 -4.77L82.7 -2.4L84.6 -4.77L86 -3.8','#5c7c8e',.081)
 m+=line(trace(skin.slice(4)),aqua,.13)
 if(shut)m+=fillPath(trace([[A,T],tip,[A,D]],true),'#173040')
 m+=line(trace([[A,D],tip]),amber,.235)+dot(A,D,.207,ink,amber,.09)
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
 const k=28,Y=y=>196+(y-bayFore())*k,X=x=>360+x*k
 const A=hingeStation(),b=s.bayWidth/2,F=bayFore(),stair=stairFlight(),h=s.cargoHatches
 const ids=['bay','cargoP','cargoS','ramp','eng','port','stbd','baylockP','baylockS']
 let out=outlineGrid(k,X(0),Y(0),sheetViews.bay[3])
 out+=`<clipPath id="hold"><rect x="110" y="${Y(57.84)}" width="500" height="${Y(81.788)-Y(57.84)}"/></clipPath><g clip-path="url(#hold)">`
 out+=groupAt(X(0),Y(0),k,planGeometry(rooms,ids))+'</g>'
 out+=subTitle(360,139,'WORKSHOP', 'middle',paper)
 for(const i of [-1,1]){
  const x=X(i*stair.entry)
  out+=rule(`M${x} 112v33l-4 -6m4 6l4 -6`,aqua,1.6)
  out+=micro(X(i*6.452),98,i===1?'STARBOARD':'PORT',aqua)
 }
 const mark=(i,x,y,label,sub,id,c=paper,dy=0)=>{
  out+=leader(X(i*x),Y(y),360+i*227,Y(y)+dy,label,sub,c,i===1?'start':'end',113,id)
 }
 // Pair the callouts on common baselines and keep their dots clear of
 // the route arrows, even where the landing opens onto the vehicle deck.
 const upper=Y(stair.fore-.96),lower=Y(stair.aft)+8
 const windowX=s.engineering.windowCenters.at(-1),treadY=stair.station+stair.width*.23
 mark(-1,windowX,stair.fore,s.engineering.windowCenters.length+' hold windows',fixed(s.engineering.windowWidth)+' m each','eng',glass,upper-Y(stair.fore))
 mark(1,stair.entry+.302,stair.station,'Top landing','Deck level 0 m','stbd',aqua,upper-Y(stair.station))
 mark(-1,stair.bottom+stair.run/2,treadY,'Cross stairs',stair.risers+' open risers','bay',amber,lower-Y(treadY))
 mark(1,stair.bottom*.47,treadY,'Centre landing',stair.landing.toFixed(2)+' m clear','bay',aqua,lower-Y(treadY))
 mark(-1,6.78,62.14,'Open pallet row','6 loads per side','cargoP',paper,10)
 mark(1,1.53,s.apcStation-4.29,'Crossed chains','Both ends','bay',amber,-9)
 mark(-1,1.62,s.apcStation-1.90,'Side clamps','Recessed anchors','bay',amber,-17)
 mark(-1,b,s.cargoAccess,'Cargo door','2.00 m opening','cargoP',aqua)
 mark(1,1.19,s.apcStation,'Survey APC','3.20 × 8.00 m','bay')
 mark(-1,3.6,70.16,'Walkway','2 m around APC','bay',aqua)
 mark(1,1.309,s.apcStation+3.12,'Wheel chocks','At both ends','bay',amber,-14)
 mark(-1,5.59,72.17,idText('cargoP','Port cargo'),'16.25 m long','cargoP')
 mark(1,5.59,72.17,idText('cargoS','Starboard cargo'),'16.25 m long','cargoS')
 mark(1,6.53,74.426,'Loading area','2 empty positions','cargoS')
 mark(-1,s.ramp[0]*.5,A,'Ramp hinge','Station '+A.toFixed(2),'ramp',amber)
 mark(1,6.44,s.cargoEnd,'Hatch sill','STA '+s.cargoEnd.toFixed(2),'cargoS',aqua)
 out+=leader(X(-h.pivot[0]),Y(h.pivot[1]),112,Y(h.pivot[1])+14,'Aft hatches',hatchProgress===0?'Sealed':fixed(h.swing*hatchProgress,1)+'° opening',amber,'end',86,'cargoP')
 out+=font(360,Y(F+1.588),'VEHICLE BAY',12.8,paper,'middle',true,.65)
 out+=font(360,Y(73.59),'FLOOR   −2.50 m',11.5,aqua,'middle',true,.52)
 out+=dimension(X(-b),Y(81.367),2*b*k,fixed(2*b)+' m between bay walls',0,paper)
 out+=dimension(X(-s.ramp[0]/2),Y(82.367),s.ramp[0]*k,fixed(s.ramp[0])+' m clear',0,amber)
 out+=scaleBar(28,817,k,3)
 out+=leader(X(s.ramp[0]/2-.07),Y(79.26),518,795,closed?'Ramp raised':'Ramp lowered',fixed(rampProjection(closed))+' m plan projection',amber,'start',171,'ramp')
 out+=font(518,835,'5.70 m along the leaf',12,muted,'start')
 return out
}
