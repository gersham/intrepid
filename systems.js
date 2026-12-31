// Mechanical deck and observation workshop. All locations in ship coordinates.
function plantDetails(keep){
 let out=''
 if(keep('core')){
  for(const i of [-1,1])for(let j=0;j<6;j++){
   const x=-2.775+j*1.1,y=40.201+i*1.182
   out+=roundBox(x-.484,y-.416,.968,.832,.052,'#142635','#82a1b6',.04)
   for(let n=0;n<4;n++)out+=line(`M${x-.326} ${y-.231+n*.144}h.645`,'#5b788a',.046)
   out+=line(`M${x-.27} ${y-.345*i}h.431`,glass,.054)
  }
  out+=line('M-3.64 39.798h7.28M-3.64 40.602h7.28','#547788',.046)
 }
 if(keep('jump')){
  for(const [x,y,r,accent] of [[0,45.4,2.222,glass],[-2.1,51.4,1.311,amber],[2.1,51.4,1.311,amber]]){
   out+=dot(x,y,r+.092,'#172837','#7590a3')+dot(x,y,.936*r,'#36536a',accent,.036)
   out+=dot(x,y,.754*r,'#15293b','#a3bfca',.045)+dot(x,y,.467*r,'#263d51',accent,.033)
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8,at=n=>[x+r*n*Math.cos(a),y+r*n*Math.sin(a)]
    out+=line(trace([at(.812),at(1.066)]),'#b6c6ce',r*.056)
    out+=line(trace([at(.519),at(.674)]),'#476679',r*.063)
   }
   if(x===0){
    for(const i of [-1,1])for(let j=0;j<6;j++){
     const cy=45.4+(j-2.5)*.795
     out+=roundBox(i*3.29-.347,cy-.319,.694,.638,.105,'#395368','#7896a7')
     out+=dot(i*3.29,cy,.148,'#1c2836','#ad9878')
    }
   }else{
    for(const i of [-1,1]){
     const cy=y+i*2.242
     out+=roundBox(x-1.282,cy-.246,2.564,.492,.061,'#132a3a','#93aab1')
     for(let j=0;j<9;j++)out+=line(`M${x-1.104+j*.276} ${cy-.132}v.264`,j%3?'#84a2ac':amber,.064)
    }
   }
  }
 }
 if(keep('eng')){
  const mid=57.32
  for(const i of [-1,1]){
   const y=55.52
   out+=roundBox(i*3.05-.367,y-.479,.734,.958,.073,'#395063','#a6b4b7',.051)
   for(let j=0;j<4;j++)out+=line(`M${i*3.05-.231} ${y-.333+j*.224}h.462`,'#688197',.076)
   out+=line(`M${i*2.74} ${y-.323}v.646`,amber,.052)
   out+=roundBox(i*2.145-.656,54.976,1.312,.332,.056,'#13283b','#849fa9')
   for(const j of [-1,0,1])out+=dot(i*2.145+j*.348,55.214,.136,'#395365',glass,.022)
   const mount=s.bayStairs.fore-.155
   out+=roundBox(i*3.071-.5855,mount-.0495,1.171,.099,.021,'#405469','#94b7cf')
   out+=wallSeat(i*3.071,mount-.056,90,workshopDown,'crash')
  }
  out+=roundBox(-1.184,55.07,2.368,.418,.071,'#374e61','#88a2b3')
  for(let j=0;j<4;j++)out+=roundBox(-1.107+j*.558,55.11,.541,.312,.039,'#1c3546','#5c7c91')
  out+=roundBox(-1.309,mid-1.20,2.618,2.40,.217,'#425c6b','#97b3c5',.052)
  out+=roundBox(-1.166,mid-1.065,2.332,2.13,.147,'#13283b','#a2b1b9')
  out+=roundBox(-.907,mid-.424,1.82,.848,.09,'#2e4858','#8098a3')
  for(let j=0;j<7;j++)out+=line(`M${-.697+j*.234} ${mid-.284}v.568`,j%3?'#8297ae':amber,.074)
  out+=line('M-1.523 56.022v2.58M1.523 56.022v2.58','#dfaa65',.045)
 }
 return out
}
function machinerySheet(rooms){
 const k=40,Y=y=>123+(y-42)*k,X=x=>360+k*x
 let out=outlineGrid(k,360,Y(0),sheetViews.machinery[3])
 out+=`<clipPath id="plant"><rect x="130" y="119" width="460" height="${Y(54.8)-116}"/></clipPath><g clip-path="url(#plant)">`
  +groupAt(360,Y(0),k,planGeometry(rooms,['jump','p1','p2','port','stbd','service']))+'</g>'
 for(const [id,x,y,c] of [['jump',0,45.4,glass],['p1',-2.1,51.4,amber],['p2',2.1,51.4,amber]]){
  out+=roomGroup(id,font(X(x),Y(y)+4,idText(id),fitLabel(idText(id),x?47:78,12.5),c,'middle',true))
 }
 for(const [y,name] of [[42.4,'FORE DRIVE ACCESS'],[48.4,'0.80 m   /   OPEN GRATING'],[54.4,'PLANT ACCESS']])out+=font(360,Y(y)+4,name,11.6,aqua,'middle',true,.5)
 out+=leader(X(-4.55),Y(44.61),111,Y(44.61),'Port aisle','1.50 m',aqua,'end',88,'port')
 out+=leader(X(4.55),Y(44.61),609,Y(44.61),'Stbd aisle','1.50 m',aqua,'start',88,'stbd')
 out+=leader(X(-3.11),Y(49.12),111,Y(49.12),'Plant 01',s.systems.power.maxGWEach+' GW',amber,'end',92,'p1')
 out+=leader(X(3.11),Y(49.12),609,Y(49.12),'Plant 02',s.systems.power.maxGWEach+' GW',amber,'start',92,'p2')
 out+=leader(X(0),Y(52.659),609,Y(52.659),'Service','0.80 m',aqua,'start',92,'service')
 out+=subTitle(360,101,'FORE    /    AVIONICS')
 out+=font(360,666,'AFT    /    ENGINEERING',12.5,aqua,'middle',true,.64)
 return out+scaleBar(28,657,k,2)
}
function engineSheet(rooms){
 const k=18.4,oy=139-52*k,exit=s.engine.throat+s.engine.nozzle
 const ids=['engineP','engineS','tankP1','tankS1','bay','ramp','cargoP','cargoS','eng','port','stbd','storeP2','storeS2','storeP4','storeS4','baylockP','baylockS','shaftP2','shaftS2','jump','p1','p2','service']
 const Y=y=>oy+k*y,X=x=>360+k*x
 let out=outlineGrid(k,360,oy,sheetViews.torches[3])
 out+=`<clipPath id="torches"><rect x="32" y="${Y(52)-1}" width="656" height="${Y(81.85)-Y(52)+3}"/></clipPath><g clip-path="url(#torches)">`
  +groupAt(360,oy,k,planGeometry(rooms,ids))+'</g>'
 for(const i of [-1,1]){
  const {centre,width}=torchOutlet(i)
  out+=subTitle(X(i*s.engine.offset),103,i<0?'PORT  /  01':'STARBOARD  /  02')
  out+=dimension(X(centre-width/2),Y(exit)+24,width*k,width.toFixed(2)+' m',0,glass,16)
 }
 out+=subTitle(360,104,'INJECTORS')
 out+=dimension(33,Y(71),k*19,'19.00 m core',-90)
 out+=dimension(686,Y(71),k*19,'19.00 m core',-90,muted,15)
 out+=font(360,Y(59.016),'ENGINEERING',11.2,muted)
 out+=font(360,Y(81.65)+28,'Exhausts at station '+exit.toFixed(2),13,paper)
 // Full-size station data also drives the enlarged tank / access boundary.
 out+=rule('M22 731H698')+subTitle(24,754,'STARBOARD    /    S4 SERVICE ACCESS','start')
 out+=micro(696,754,'PORT P4 MIRRORED',muted,'end')
 const l=52,u=x=>25+(x-3.8)*l,v=y=>775+(y-54)*l
 const {fore,aft}=s.torchAccess,mid=(fore+aft)/2
 const wall=trace([[torchContact(fore),fore],[torchContact(aft),aft]])
 out+='<clipPath id="access-inset"><rect x="24" y="774" width="493" height="293"/></clipPath><g clip-path="url(#access-inset)">'
  +groupAt(u(0),v(0),l,planGeometry(rooms,['stbd','baylockS','engineS','tankS1','storeS4'])+torchDetails()+storageDetails(id=>id==='storeS4')+line(wall,amber,.077))+'</g>'
 out+=font(u(6.26),v(54.65),'S4',14,aqua,'middle',true)
 out+=font(u(6.26),v(55),'ACCESS',11.5,aqua)
 for(const y of [54.45,58.51])out+=font(u(8.53),v(y),'TANKS',11.5,aqua,'middle',true)
 out+=leader(u(8.53),v(54.7),534,804,'Combined tanks','0.30 m setback',aqua,'start',159,'tankS1')
 out+=leader(u(torchContact(mid)),v(mid),534,894,'Torch casing',fixed(aft-fore)+' m exposed',amber,'start',158,'engineS')
 out+=leader(u(8.42),v(aft-.18),534,980,'Diagnostic panel','Inside S4',glass,'start',160,'storeS4')
 out+=scaleBar(534,1041,l,2)
 return out
}
function intakeState(x,open){
 // The six transverse leaves stow three deep inside each edge.
 const c=open?aqua:amber
 let out=roundBox(0,0,76,41,3,'#0d2434',muted,1)
 for(let j=0;j<15;j++)out+=rule(`M${3+4.82*j} 6l2.7 29`,glass,1.3)
 for(let i=0;i<6;i++){
  if(!open){
   out+=roundBox(2,5.7+4.98*i,72,4.31,.48,'#33546b')
   out+=rule(`M${40-1.6*i} ${5.7+4.98*i}l-1.6 4.31`,amber,3)
  }else out+=rule(`M4 ${i<3?1.4+i*1.4:39.6-(i-3)*1.4}h68`,aqua,.76)
 }
 out+=subTitle(86,17,open?'OPEN':'SEALED','start',c)
 out+=font(86,33,open?'In atmosphere':'Ground or space',11.2,muted,'start')
 return groupAt(x,107,1,out)
}
function intakeSheet(rooms){
 const k=61.4,oy=150-45*k,ox=94-9.1*k
 const X=x=>ox+k*x,Y=y=>oy+k*y
 let out=localPlan(rooms,['scoopS'],k,ox,oy)
 for(const [x,y,v,sub] of [[11.496,45.771,'Flush shutters','Retract into each lip'],[10.201,46.8,'Compressor','Atmospheric intake'],[11.565,48.539,'Water separator','Methane cracker alongside'],[12.562,50.214,'Direct hydrogen feed','To torches during collection']]){
  out+=leader(X(x),Y(y),522,Y(y),v,sub,paper,'start',170,'scoopS')
 }
 out+=subTitle(29,107,'STARBOARD    /    FLOW AFT','start')
 out+=intakeState(313,false)+intakeState(515,true)
 out+=leader(X(8.637),Y(51.39),205,592,'Water and carbon recovery','Separate lines to combined tanks',aqua,'start',264)
 out+=dimension(44,Y(51.5),6.5*k,'6.50 m',-90)
 return out+scaleBar(535,591,k,2)
}
function processPlant(){
 const {scoopStart:a,scoopEnd:b,scoopDepth:d,plantInner:x}=s.fuel
 const rim=y=>beam(y)-d
 let out=fillPath(`M${x} ${a}H${rim(a)}L${rim(b)} ${b}H${x}Z`,'#183549','#aac7d6',.052)
 out+=line(`M${rim(45.24)-.11} 45.24L${rim(51.3)-.11} 51.3M${rim(46.8)-.11} 46.8H10.2V48.64H11.553V49.237`,glass,.075)
 for(const [x,y,r] of [[10.2,46.8,.496],[10.285,48.64,.609],[11.553,48.539,.506]]){
  out+=dot(x,y,r,'#243e53','#a4c6cf',.054)+dot(x,y,r*.835,'#0f2535','#7f97a3')
  for(let i=0;i<12;i++)out+=`<g transform="translate(${x} ${y}) rotate(${30*i})">${line(`M.118 0L${r*.694} .118`,'#79dbe3',.043)}</g>`
  out+=dot(x,y,.118,'#a0633c',amber,.03)
 }
 for(let j=0;j<3;j++){
  const x=10.158+1.049*j,y=50.214
  const col=[glass,amber,aqua][j]
  out+=line(`M11.173 49.23Q${x} 49.25 ${x} ${y}V${50.827+.114*j}L8.634 ${51.319+j*.074}`,col,.049)
  out+=dot(x,y,.397,'#183146',muted,.05)+dot(x,y,.313,'#0c2130',col,.033)
  if(detail==='scoops')out+=text(x,y+.073,['H₂O','C','H₂'][j],.218,col)
 }
 return out
}
function wingDetails(keep){
 let out=''
 for(const side of [-1,1]){
  if(side<0&&!keep('scoopP'))continue
  const {scoopStart:a,scoopEnd:b,scoopDepth:depth}=s.fuel
  let slats=''
  for(let k=0;k<15;k++){
   const y=a+.25+k*(b-a)/15
   slats+=`M${side*(beam(y)-.12)} ${y}l${-side*(depth-.15)} .17`
  }
  out+=line(slats,'#82e5ff',.07)+`<g transform="scale(${side} 1)">${processPlant()}</g>`
  if(!keep('tankS1'))continue
  const cells=wingCells()
  for(const key of ['1','1aft','2']){
   const points=cells[key]
   let seams=''
   for(const y of [46,50,54,58,62,66,70,74]){
    const xs=[]
    points.forEach(([x1,y1],j)=>{
     const [x2,y2]=points[(j+1)%points.length]
     if((y1>y)!==(y2>y))xs.push(x1+(x2-x1)*(y-y1)/(y2-y1))
    })
    if(xs.length===2)seams+=`M${side*xs[0]} ${y}H${side*xs[1]}`
   }
   out+=line(seams,'#478780',.065)
  }
  for(const [x,y] of [[8.38,50],[8.38,64],[15,60.5],[16,68],[15,72.5]])
   out+=line(circle(side*x,y,.43)+circle(side*x,y,.25),'#73bcb9')
  out+=beamDetail(side)
 }
 return out
}
function storageDetails(keep){
 let out=''
 for(const i of [-1,1]){
  const side=i<0?'P':'S'
  if(keep('store'+side+1)){
   const a=s.stations[5],dock=y=>i*(beam(y)-.612)
   for(let j=0;j<s.maintenanceBots.humanoidsPerBay;j++){
    const y=a+1.694+.833*j,x=dock(y)
    out+=roundBox(x-.318,y-.357,.636,.714,.041,'#224649','#83aeb4',.039)
    out+=roundBox(x-.176,y-.305,.352,.61,.092,'#536d75','#a4c7c9',.033)
    out+=dot(x-i*.061,y,.132,'#101f2b',aqua,.037)
    for(const k of [-1,1])out+=line(`M${x-i*.193} ${y+k*.223}h${-i*.125}`,amber,.077)
   }
   const y=a+.79,x=dock(y)
   out+=roundBox(x-.262,y-.48,.524,.96,.067,'#112834',aqua,.046)
   for(const k of [-1,1])for(const tier of [-1,1]){
    const z=y+k*.222,u=x+tier*.12
    out+=dot(u,z,.089,'#668489',glass,.028)
    for(const sign of [-1,1])out+=line(`M${u-.076} ${z+sign*.168}l.076 ${-sign*.074}l.076 ${sign*.074}`,amber,.034)
   }
   out+=roundBox(6.018*i-.476,s.crossroads.split-.31,.952,.24,.031,'#526167','#a5c5c4',.04)
  }
  for(const k of [1,2])if(keep('store'+side+2)){
   const start=k===1?42.19:48.19,end=k===1?47.81:52.02,x=i*(s.storeEdges[k]-.44)
   let shelves=box(x-.31,start,.62,end-start)
   for(let j=1;j<6;j++)shelves+=`M${x-.31} ${start+j*(end-start)/6}h.62`
   out+=line(shelves,'#9fb6b5')
  }
  if(keep('store'+side+4)){
   const {fore,aft}=s.torchAccess
   for(let j=0;j<3;j++)out+=dot(i*(7.63+.734*j),fore+.35,.285,'#223647',amber)+dot(i*(7.63+.734*j),fore+.35,.173,'#182735',muted)
   out+=roundBox(i*8.444-.981,aft-.291,1.962,.28,.045,'#355063','#9cb3b4')
   out+=line(`M${i*7.68} ${aft-.328}h${i*1.523}`,glass,.073)
   out+=line(`M${i*6.41} ${s.engineering.torchDoor}H${i*(torchContact(s.engineering.torchDoor)-.3)}l${-.26*i} -.19m${.26*i} .19l${-.26*i} .19`,amber,.067)
  }
  for(const [k,y] of s.tubes.ladders.entries())if(keep('shaft'+side+(k+1))){
   for(let j=0;j<4;j++)out+=line(`M${i*(5.52+j*.229)} ${y-.341}v.682`,amber,.065)
  }
 }
 const {projection:l,faceWidth:w}=s.bow
 const optics=box(-w*.39,-l+.07,.78*w,.35)+'M-.55 -.03L-.33 -1.77M.55 -.03L.33 -1.77'
 return out+(keep('dome')?line(optics,'#6cdedc',.075):'')
}
function suitRacks(){
 let d=''
 for(const i of [-1,1])for(let j=0;j<4;j++){
  const y=39.19+j*.69,x=i*(s.storeEdges[0]-.57)
  d+=box(x-.38,y-.3,.76,.6)+circle(x,y,.21)
 }
 let doors=''
 for(const i of [-1,1])for(let j=0;j<3;j++){
  const x=i*(s.storeEdges[0]-.39),y=36.65+j*.6
  doors+=box(x-.245,y-.275,.49,.55)+circle(x-i*.13,y,.045)
 }
 return line(d,'#91b8ca',.045)+line(doors,'#ffc57a',.045)
}
function serviceOpenings(){
 let result='',bars='',ties=''
 const [core,fore,aft]=s.stations.slice(8,11),width=s.serviceWidth
 const gap=detail==='main'?.25:.093
 for(const side of [-1,1])for(const y of [core+width,fore,aft])
  result+=line(`M${side*3.8} ${y}v-${width}`,'#16464b',.29)
 // The transverse bearing bars bridge the pipe runs below the walkway.
 for(const y of [core+width,fore,aft]){
  for(let x=-3.74;x<3.78;x+=gap)bars+=`M${x} ${y-width+.021}v${width-.042}`
  for(const i of [-1,1])ties+=`M-3.77 ${y-width*(.5+i*.278)}h7.54`
 }
 for(let y=fore;y<aft-width;y+=gap)bars+=`M${.016-width/2} ${y}h${width-.032}`
 for(const i of [-1,1])ties+=`M${width*i*.278} ${fore}v${aft-fore-width}`
 return result+line(bars,'#356365',gap*.22)+line(ties,'#518181',gap*.19)
}
// All actual openings are expressed once, so detail crops cannot acquire
// a door in an adjacent compartment. The workshop's aft wall is glass only.
// The drawing, pressure-door rig and walkthrough share the same opening centres.
// x and y are metres from the centreline and bow. The web viewer calls station z.
function doorSchedule(){
 const d=[]
 const put=(id,x,y,angle,w,key,title,group,kind='interior',other,closed=false)=>
  d.push({id,x,y,angle,w,key,title,group,kind,other,closed})
 const home='Living quarters',foreGroup='Forward deck',flight='Command',drive='Machinery',holds='Vehicle deck'
 const {fore,entry}=s.bayStairs,junction=s.extension.aft
 put('lock',0,4,0,1.396,'upper','Lift · deck gate',foreGroup,'lift','forward')
 for(const i of [-1,1]){
  const med=i<0
  put(med?'med':'lab',i*s.passage/2,7.5,90,1.06,med?'med':'lab',med?'Medical bay':'Survey lab',foreGroup,'interior','forward')
 }
 put('mess',0,10,0,1.51,'fore','Mess · science passage',foreGroup,'pressure','forward')
 put('mess',0,16,0,1.51,'mess','Mess · quarters',home,'pressure','spine')
 for(const [id,room] of Object.entries(s.accommodation)){
  const name={capt:'Captain',guest:'Guest office',crew:'Crew 01',crew2:'Crew 02',wc:'Shared washroom'}[id]
  put(id,room.side*s.passage/2,room.door,90,room.clear,id,name,home,'interior','spine')
  if(room.ensuite)put(id,room.side*1.77,room.ensuite[3],0,.82,id+'-wc',name+' · en suite',home)
 }
 put('join',0,junction,0,1.55,'spine','Quarters · junction',flight,'pressure','spine')
 for(const i of [-1,1]){
  const port=i<0,side=port?'P':'S',aisle=port?'port':'stbd',label=port?'Port':'Starboard',suffix=' · '+label.toLowerCase()
  const air=label+' airlock'
  put('join',i*4.55,s.stations[6],0,1.34,'aisle'+side,'Junction'+suffix,flight,'pressure',aisle)
  put('bridge',i*3.8,s.bridge.exitStation,90,s.bridge.clearOpening,'bridge'+side,'Bridge'+suffix,flight,'pressure')
  put('core',i*3.8,40.2,90,1.15,'core'+side,'Avionics'+suffix,flight)
  const {rescue,lockAft,suitX,suitDoor,bayLock}=s.crossroads
  const docking=s.bridge.exitStation
  put('store'+side+'1',i*5.3,rescue,90,1.26,'store'+side+'1',label+' robot bay','Maintenance','interior','join',true)
  put('eva'+side,i*5.3,suitDoor,90,1.26,'eva'+side,'EVA · weapons',air,'pressure',aisle)
  put('eva'+side,i*suitX,lockAft,0,1.15,'inner'+side,'Airlock · suits',air,'pressure','lock'+side)
  put('lock'+side,i*5.3,docking,90,1.12,'lock'+side,'Airlock · passage',air,'pressure',aisle)
  put('lock'+side,i*beam(docking),docking,90-i*Math.atan(beam(35)-beam(34))*180/Math.PI,1.54,'outer'+side,'Outer docking hatch',air,'external',undefined,true)
  for(const [k,wall] of s.isolation.entries())
   put(aisle,i*entry,wall,0,1.15,(k?'aft':'fwd')+side,(k?'Aft':'Forward')+' bulkhead'+suffix,drive,'pressure')
  for(const [prefix,station,name] of [['coil',s.stations[8]+s.serviceWidth,'Fore drive'],['drive',s.stations[9],'Aft drive'],['plant',s.stations[10],'Plant']])
   put('service',i*3.8,station-s.serviceWidth/2,90,s.serviceWidth,prefix+side,name+' access'+suffix,drive,'pressure',aisle)
  if(s.engineering.entrances.includes(aisle))put('eng',i*3.8,s.engineering.door,90,1.14,'shop'+side,'Workshop'+suffix,drive,'pressure')
  for(const k of [1,3]){
   const key='store'+side+(k+1)
   const y=k===3?s.engineering.torchDoor:(s.storeStations[k]+s.storeStations[k+1])/2
   put(key,i*5.3,y,90,1.2,key,label+(k===3?' torch access':' stores'),k===3?drive:'Stores','interior',aisle,true)
  }
  for(const [k,y] of s.tubes.ladders.entries()){
   const key='shaft'+side+(k+1)
   put(key,i*s.tubes.x,y+(k?-1:1)*s.tubes.width/2,0,s.tubes.entry,key,label+' ladder 0'+(k+1),'Jeffries tubes','pressure','store'+side+2,true)
  }
  put('baylock'+side,i*entry,bayLock,0,1.15,'baylock'+side,'Bay lock · inner'+suffix,holds,'pressure',aisle)
  put('bay',i*entry,fore,0,1.25,'stair'+side,'Bay lock · stairhead'+suffix,holds,'pressure','baylock'+side,true)
  put('bay',i*s.bayWidth/2,s.cargoAccess,90,2,'hold'+side,'Freight passage'+suffix,holds,'pressure','cargo'+side)
 }
 return d
}
// Each pair reads as seen from local +Y and −Y. A 90° door has its first
// reader to port. The room name stays on the frame even with the leaf parked.
function destinations(g){
 const k=g.key,id=g.id,side=g.x<0?'PORT':'STBD',corridor=side+' PASSAGE'
 if(k.endsWith('-wc'))return ['SHOWER / WC',s.rooms[id].toUpperCase()]
 const two={upper:['LIFT LOCK','SCIENCE PASSAGE'],fore:['SCIENCE PASSAGE','MESS / LOUNGE'],
  mess:['MESS / LOUNGE','CREW PASSAGE'],spine:['CREW PASSAGE','JUNCTION'],
  aisle:['JUNCTION',corridor],inner:[side+' AIRLOCK','EVA / WEAPONS'],
  fwd:['COMMAND PASSAGE','PLANT PASSAGE'],aft:['PLANT PASSAGE','WORKSHOP PASSAGE'],
  stair:[side+' BAY LOCK','VEHICLE BAY'],baylock:[corridor,side+' BAY LOCK']}
 const root=k.replace(/[PS]$/,'')
 if(two[root])return two[root]
 const along=(name,returnTo)=>g.x>0?[name,returnTo]:[returnTo,name]
 if(k.startsWith('outer'))return along('EXTERIOR',side+' AIRLOCK')
 if(k.startsWith('hold'))return along(side+' CARGO','VEHICLE BAY')
 if(k.startsWith('shaft')){
  const faces=['LADDER '+k.slice(-2),side+' STORES']
  return k.endsWith('1')?faces:faces.reverse()
 }
 if(k.startsWith('store'))return along(k.endsWith('4')?'TORCH SERVICE':k.endsWith('1')?'ROBOT BAY':side+' STORES',k.endsWith('1')?'JUNCTION':corridor)
 if(k.startsWith('eva'))return along('EVA / WEAPONS',corridor)
 if(k.startsWith('lock'))return along(side+' AIRLOCK',corridor)
 if(k==='med'||k==='lab')return along(s.rooms[id].toUpperCase(),'SCIENCE PASSAGE')
 if(s.accommodation[id])return along(id==='guest'?'GUEST / OFFICE':s.rooms[id].toUpperCase(),'CREW PASSAGE')
 const inboard={bridge:'BRIDGE',core:'AVIONICS',coil:'JUMP / FORE',drive:'JUMP / AFT',plant:'POWER PLANTS',shop:'WORKSHOP'}
 if(!inboard[root])throw Error('Unknown threshold '+k)
 return along(corridor,inboard[root])
}
function bayMate(key){
 if(!/^(baylock|stair)[PS]$/.test(key))return
 return (key.startsWith('stair')?'baylock':'stair')+key.at(-1)
}
function doorInventory(){
 return doorSchedule().map(g=>{
  const {key:id,title,group,kind,closed,x,y:z,w:width,angle}=g
  const travel=/^(aisle|fwd|aft|baylock|stair|hold|inner|shaft|store[PS][14]|shop|coil|drive|plant)/.test(id)?'up':'split'
  return {id,title,group,kind,closed,x,z,y:id.startsWith('hold')?s.bayElevation:0,
   axis:angle===0?'x':'z',width,angle,travel,faces:destinations(g),mate:bayMate(id)}
 })
}
const changedDoors=new Map()
function gateOpen(g){
 if(g.kind==='lift')return liftPose(liftProgress).entry>.99
 return changedDoors.get(g.key)??!g.closed
}
function writeGate(g,open){
 if(open===!g.closed)changedDoors.delete(g.key)
 else changedDoors.set(g.key,open)
}
const supplyCovers={fuelP:'Port · Dry carbon',fuelS:'Starboard · Torch water',
 reactP:'Port · Diamond rod',reactS:'Starboard · Diamond rod'}
let canisterView=false
function planGate(key){
 if(Object.hasOwn(supplyCovers,key)){
  canisterView=key.startsWith('react')
  const open=!!changedDoors.get(key)
  writeGate({key,closed:true},!open)
  return supplyCovers[key]+' · '+(open?'sealed':'open')
 }
 const all=doorSchedule(),g=all.find(item=>item.key===key)
 if(!g)return ''
 const side=key.at(-1),open=gateOpen(g)
 if(g.kind==='lift')liftProgress=open?1:0
 else{
  if(!open&&g.kind==='external'&&all.some(v=>['lock'+side,'inner'+side].includes(v.key)&&gateOpen(v)))
   return 'Seal both inner hatches in the '+g.group.toLowerCase()+' first.'
  if(!open&&/^(inner|lock)[PS]$/.test(key)&&gateOpen(all.find(v=>v.key==='outer'+side)))
   return 'Seal the outer hatch in the '+g.group.toLowerCase()+' first.'
  if(!open&&bayMate(key)){
   const mate=bayMate(key)
   writeGate(all.find(v=>v.key===mate),false)
  }
  writeGate(g,!open)
 }
 return g.title+' · '+(open?'closed':'open')
}
function doors(keep){
 let out=''
 for(const g of doorSchedule()){
  const {id,x,y,angle,w,other,key,kind,title}=g
  if(!keep(id)&&!(other&&keep(other)))continue
  const open=gateOpen(g),pressure=kind==='pressure'||kind==='external'
  const sw=detail==='main'?.113:.061,c=open?aqua:amber
  out+=`<g transform="translate(${x} ${y}) rotate(${angle})" class="sheet-gate" data-gate="${key}" data-open="${Number(open)}"><title>${esc(title)} · ${open?'Open':'Closed'}</title>`
   +line(`M${-w/2} 0h${w}`,'#113138',sw*2.71)
   +line(`M${-w/2} -.149v.298M${w/2} -.149v.298`,c,sw)
  if(open)out+=line(`M${-w/2} 0h${w*.23}M${w/2} 0h-${w*.23}`,c,sw)
  else out+=line(`M${-w/2} 0h${w}M0 -.119v.238`,c,sw*1.53)
  if(pressure)for(const i of [-1,1])out+=line(`M${i*(w/2+.101)} -.131v.262`,'#b7d7db',sw*.71)
  out+=`<path d="M${-w/2} 0h${w}" fill="none" stroke="transparent" stroke-width=".57" pointer-events="stroke"/></g>`
 }
 return out
}
function sheetBody(rooms){
 switch(detail){
  case 'main':return generalSheet(rooms)
  case 'bay':return baySheet(rooms)
  case 'workshop':return workshopSheet(rooms)
  case 'loading':return loadingSheet(rooms)
  case 'lift':return boardingSheet()
  case 'side':return longitudinal()
  case 'machinery':return machinerySheet(rooms)
  case 'tubes':return tubeSheet(rooms)
  case 'torches':return engineSheet(rooms)
  case 'scoops':return intakeSheet(rooms)
  case 'refuel':return fuelSheet()
  case 'tankage':return tankageSheet(rooms)
  case 'airframe':return outerPlate()
  case 'rescue':return escapePlate()
  case 'drones':return missionPlate()
  case 'arms':return groupAt(0,73,1,armament())
  case 'cuts':return groupAt(0,73,1,sections(rooms))
  case 'gear':return groupAt(0,73,1,gearSection())
  default:return crewSheet(rooms)
 }
}
function sheetData(){
 const [key,title,,h]=sheetViews[detail],mid=(h+26)/2,rooms=layout()
 const svg=backdrop(720,h)
  +`<g clip-path="url(#viewport)"><g stroke-linejoin="round" transform="translate(${360+px} ${mid+py}) scale(${zoom}) translate(-360 ${-mid})">${sheetBody(rooms)}</g></g>`
  +frameTitle()+frameFoot()
 return {width:720,height:h,key,title,svg,rooms}
}
function sheetSVG(data,factor=4){
 const {width,height,title,svg}=data
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width*factor}" height="${height*factor}" viewBox="0 0 ${width} ${height}" role="img"><title>${esc(s.name)} · ${esc(title)}</title>${svg}</svg>`
}

// Both levels share the same route. Draw to the same scale so the risers
// can be read straight across from one view to the other.
// Plan view of the complete run. Detail drawings below use the same ladder
// centres. Only the two overhead branches climb above the hold deckheads.
function tubeRoute(t){
 const k=7.66,X=y=>33+y*k,Y=x=>192+x*3.19
 const insideX=Y
 const route=(points,c)=>rule(trace(points.map(([x,y])=>[X(y),insideX(x)])),c,t.width*3.19)
 let out=subTitle(24,99,'01   /   UPPER RUNS','start')+micro(696,99,'BOW AT LEFT     /     METRES FROM DATUM',muted,'end')
 out+=fillPath(trace([...outerProfile().map(([y,w])=>[X(y),Y(-w)]),...outerProfile().toReversed().map(([y,w])=>[X(y),Y(w)])],true),'#112a39','#38556b',1)
 for(let n=10;n<=80;n+=10)out+=rule(`M${X(n)} 129V254`,'#28495b',1)
 out+=route([[-t.x,t.cross],[t.x,t.cross]],aqua)
 out+=route([[0,t.bow],[0,t.bowBend],[t.bowX,t.bowBend],[t.bowX,t.cross]],glass)
 for(const i of [-1,1]){
  out+=route([[i*t.x,t.cross],[i*t.x,t.tailBend],[i*t.tailX,t.tailBend],[i*t.tailX,t.tail]],glass)
  for(const [j,y] of t.ladders.entries()){
   out+=dot(X(y),insideX(i*t.x),5.8,amber,ink,1.6)
   out+=micro(X(y),insideX(i*t.x)+i*18+4,(i<0?'P':'S')+(j+1),amber)
  }
  out+=rule(`M${X(t.tail)} ${insideX(i*t.tailX)-7}v14`,glass,2)
 }
 out+=rule(`M${X(t.bow)} 185v14`,glass,2)
 out+=font(X(t.bow),164,'Bow trunk',13,paper)+micro(X(t.bow),179,'06.38',glass)
 out+=font(X(31),182,'Avionics crossing',12,aqua)+rule(`M${X(37.4)} 178h19`,aqua,1.2)
 out+=font(X(70),155,'Twin aft runs',13,paper)+micro(X(70),239,'UP TO +4.665 m',glass)
 out+=font(X(t.tail)-3,196,t.tail.toFixed(2),11,glass,'end')
 out+=font(25,282,'Enter from either supply aisle. Four ladders connect both levels.',12.4,paper,'start')
 out+=micro(695,282,'TAIL CLEARANCE   1.06 m',amber,'end')
 return out+rule('M23 302H697')
}
function tubeSheet(rooms){
 const t=s.tubes,m=t.width/2,k=22.4,start=t.cross-m
 const Y=y=>154+(y-start)*k
 let out=outlineGrid(k,184,Y(0),sheetViews.tubes[3]-231)
 for(const [u,c,title,col] of [[184,t.upper,'UPPER',glass],[536,t.lower,'LOWER',aqua]]){
  const X=x=>u+x*k
  out+=subTitle(u,107,title+' DETAIL    /    '+(c>0?'+':'−')+Math.abs(c).toFixed(2)+' m','middle',col)
  out+=micro(u,136,'AVIONICS  CROSSING',muted)
  const path=trace([[-t.x-m,start],[t.x+m,start],[t.x+m,t.end],[t.x-m,t.end],[t.x-m,t.cross+m],[-t.x+m,t.cross+m],[-t.x+m,t.end],[-t.x-m,t.end]],true)
  let deck=fillPath(path,'#16363e',col,.062)
  for(let x=-t.x;x<t.x;x+=.165)deck+=line(`M${x} ${start+.127}v${t.width-.254}`,'#547580',.038)
  for(const i of [-1,1]){
   const x=i*t.x
   for(let a=t.cross+m;a<t.end;a+=.173)deck+=line(`M${x-m+.12} ${a}h${t.width-.24}`,'#557682',.043)
   for(const [j,y] of t.ladders.entries()){
    const name='shaft'+(i<0?'P':'S')+(j+1)
    deck+=roomGroup(name,roundBox(x-m,y-m,t.width,t.width,.084,'#533b25',amber,.075)
     +line([-.29,0,.29].map(q=>`M${x+q} ${y-.369}v.738`).join(''),amber,.081))
    out+=leader(X(x-i*.55),Y(y),X(x-i*2),Y(y),name.slice(-2),'Ladder',amber,i===1?'end':'start',58,name)
   }
  }
  out+=groupAt(u,Y(0),k,deck)
  for(const [id,name] of [['jump','JUMP DRIVE'],['p1','POWER PLANTS']]){
   const y=Y(rooms.find(v=>v.id===id).y),w=k*7.6
   out+=roundBox(u-w/2+13,y-2.56*k,w-26,5.12*k,5,'none','#34495c',1.3)+micro(u,y+4,name,muted)
  }
  for(const i of [-1,1])out+=micro(X(i*t.x),Y(t.end)+22,c>0?'TO TAIL':'END',col)
 }
 out+=rule('M22 530H698')+subTitle(24,557,'LADDER S1    /    STORES','start')+micro(696,557,'LOOKING OUTBOARD',muted,'end')
 const q=44,d=766,fy=y=>d-q*y,fx=x=>78+(x-3.8)*q
 const left=fx(5.3),right=fx(t.x+m)
 out+=roundBox(fx(3.8),fy(2.5),q*1.5,q*2.5,3,'#174349','#87bec4',1.4)
 out+=roundBox(left,fy(t.upper+t.height),right-left,q*(t.upper+t.height-t.lower),3,'#202d3d','#8bafbb',1.1)
 for(const [level,col,label] of [[t.upper,glass,'Upper service run'],[t.lower,aqua,'Lower service run']]){
  const y=fy(level)
  out+=rule(`M${left} ${y}H${right}M${left} ${y-q*t.height}H${right}`,col,2)
  out+=leader(right,y,279,y-8,label,(level>0?'+':'−')+Math.abs(level).toFixed(2)+' m',col,'start',143)
 }
 for(let y=fy(t.lower)-6;y>fy(t.upper+t.height)+5;y-=q*.289)out+=rule(`M${right-14} ${y}h10`,amber,1.62)
 out+=rule(`M${right-14} ${fy(t.lower)}V${fy(t.upper+t.height)+3}`,amber,1.44)
 out+=rule(`M${left} ${d}v-${q*2.086}`,'#101e2d',4.1)+rule(`M${left-4} ${d-1}h15`,amber,2.7)
 out+=dimension(58,fy(t.upper),q*t.height,'1.24 m',-90,glass)
 out+=leader(fx(4.55),d-23,279,d-19,'Supply aisle','0.00 m',paper,'start',141)
 out+=leader(left+1,d-78,279,d-88,'Store hatch','0.88 m opening',amber,'start',146)
 out+=subTitle(468,617,'TUBE PROFILE','start')+font(468,643,'Inside the pressure lining',12,muted,'start')
 const x=535,y=788,scale=95,w=scale*t.width,h=scale*t.height
 out+=roundBox(x-w/2,y-h,w,h,8,'#192a37',paper,1.4)
 for(const i of [-1,1])for(const p of [0,1,2])out+=dot(x+i*(w/2-8),y-h+11+13*p,5,p===1?'#a17b53':'#3c5663',muted,.76)
 for(let j=-4;j<=4;j++)out+=rule(`M${x+j*11} ${y}v6`,'#8cabb3',2.2)
 out+=rule(`M${x-w/2} ${y}h${w}`,amber,2.8)
 out+=dimension(x-w/2,y+21,w,'1.12 m',0,paper,18)+dimension(x+w/2+30,y,h,'1.24 m',-90,paper,17)
 return tubeRoute(t)+groupAt(0,231,1,out)
}

// The two external controls share their identifiers with the 3D viewer.
// These are service openings in armour, outside the pressure-door schedule.
function fuelSheet(){
 const q=s.fuelPorts
 const cut=(x,y,w,h,c)=>trace([[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],
     [x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]],true)
 let out=subTitle(24,103,'01   /   TORCH SUPPLY','start')
    +micro(696,103,'SELECT A COVER TO OPERATE IT',muted,'end')
 const k=151,w=q.length*k,h=q.width*k
 for(const side of [-1,1]){
  const id=side===-1?'fuelP':'fuelS',mark=side===-1?'P 01':'S 02'
  const open=changedDoors.get(id)===true,c=open?aqua:amber
  const dry=side<0,collar=dry?amber:glass,service=dry?'DRY CARBON':'TORCH WATER'
  const x=360+side*169,y=275,action=open?'OPEN':'SEALED'
  const title=side===-1?'PORT':'STARBOARD'
  out+=subTitle(x,136,title+'     /     '+mark,'middle',paper)
  let face=fillPath(cut(-w/2-9,-h/2-9,w+18,h+18,27),'#122c3e','#52748a',1.4)
     +fillPath(cut(-w/2,-h/2,w,h,.144*k),'#07141f','#526f81',1.9)
  if(open){
   face+=fillPath(cut(-w/2+10,-h/2+14,w-20,h-28,24),'#152434',amber,2.1)
   for(const [r,fill,edge] of [[.373,'#0b1822','#7893a4'],[.351,dry?'#8f5e29':'#275978',collar],[.295,'#2e4557',muted],[.256,'#41586b',paper],[.211,'#07131e',muted]])
    face+=dot(0,6,r*k,fill,edge,1.25)
   // Match the split dust gate, water poppet and indexed master lugs on the
   // recessed couplings. The wide lug changes side with the service.
   if(dry){
    face+=dot(0,6,25.7,'#405465',muted,1.1)+rule('M0 -20v52',ink,2.2)
    for(const sign of [-1,1]){
     face+=roundBox(sign*6-3,-10,6,32,1.5,'#283e50','#819aab',.8)
     for(const y of [-5,17])face+=dot(sign*6,y,1.65,paper)
    }
   }else{
    face+=dot(0,6,27.5,'#533c2b',amber,1.1)+dot(0,6,20.7,'#24394c',muted,1.1)
      +dot(0,6,15.7,'#13202a','#91aab7',2.1)
      +fillPath(trace(Array.from({length:6},(_,i)=>[9*Math.cos(i*Math.PI/3),6+9*Math.sin(i*Math.PI/3)]),true),'#936638',amber,1)
   }
   for(const a of [0,120,240]){
    const master=a===(dry?120:240),lug=master?28:18
    face+='<g transform="translate(0 6) rotate('+a+')">'+roundBox(-lug/2,35,lug,13,2.3,'#77502c',amber,1.1)
      +roundBox(-lug/2+3,39,lug-6,5,1,collar)+'</g>'
   }
   face+=fillPath('M-5 -46h10l-5 6Z',paper)
   for(const sign of [-1,1]){
    const xx=sign*83
    face+=dot(xx,2,16,ink,muted,1.6)+dot(xx,2,10.6,sign<0?'#445c6a':'#806034',sign<0?glass:amber,1.4)
      +font(xx,-23,sign<0?'BOND':'BLEED',10.2,paper,'middle',true)
   }
   face+=micro(0,-67,'FUEL    /    '+mark,paper)+micro(0,82,service,collar)
  }else{
   for(const sign of [-1,1]){
    const a=w/2-2,b=h/2-2,t=21
    face+='<g transform="scale('+sign+' 1)">'+fillPath(trace([[1.4,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[1.4,b]],true),'#1e3c52','#516f85',1)
    for(const j of [-1,1]){
     face+=fillPath(trace([[5,j*74],[21,j*74],[30,j*85],[14,j*85]],true),amber)
      +rule('M36 '+j*91+' h63',muted,1)
    }
    face+=fillPath(cut(12,-29,99,58,7),'#0c2132')+rule('M28 -12h67',amber,1.4)+'</g>'
     +font(sign*61.5,6,sign<0?'FUEL':mark,17,paper,'middle',true,1.5)
     +micro(sign*61.5,20,sign<0?'GROUND':'SERVICE',amber,'middle',8)
   }
  }
  face+=dot(-42,135,3.6,c)+subTitle(-29,139,action,'start',c)
  out+='<g class="sheet-gate" data-gate="'+id+'" data-open="'+Number(open)+'" transform="translate('+x+' '+y+')"><title>'+title+' · '+service+' · '+action+'</title>'+face
     +roundBox(-w/2-10,-h/2-10,w+20,h+20,10,'transparent')+'</g>'
 }
 out+=rule('M24 438H696')+subTitle(24,466,'02   /   LONGITUDINAL SECTION','start')+micro(696,466,'DEPTH ENLARGED   × 3',muted,'end')
 const scale=161,depth=3*scale
 // The sealing face coincides with the fixed panels. The moving hardware
 // travels along the skin only once the plug has cleared its lip.
 for(const [step,y] of [[0,531],[1,629],[2,727]]){
  const stroke=step===2?q.slide:0,up=step===0?0:q.setback
  out+=micro(24,y-34,['SEAT','LIFT','SLIDE'][step],step===0?amber:aqua,'start')
  let drawing=roundBox(-132,-.148*depth,264,.033*depth,4,'#273a49','#5e7989',.95)
   +fillPath('M-58 -56H-44V-40H-36V-34H-27V-45H27V-34H36V-40H44V-56H58Z','#735535',amber,1)
   +rule('M-300 0H300',edge,1)
  for(const sign of [-1,1]){
   drawing+='<g transform="scale('+sign+' 1)">'+roundBox(.847*scale,-.017*depth,.984*scale,.017*depth,.7,'#3b5a70',muted,.95)
     +roundBox((.005+stroke)*scale,-(up+.013)*depth,.830*scale,.013*depth,.45,step===0?'#866437':'#2b817b',step===0?amber:aqua,1)
   if(step===1)drawing+=rule('M96 -1V-15M92 -11l4 -4 4 4',aqua,1.4)
   if(step===2)drawing+=rule('M5 -21H126M120 -26l6 5 -6 5',aqua,1.5)
   drawing+='</g>'
  }
  out+=groupAt(360,y,1,drawing)+font(360,y+18,[
   'The outer faces sit level with the belly plating.',
   'Both panels move '+Math.round(q.setback*1000)+' mm inward, clear of the retaining lip.',
   'Each panel slides '+Math.round(q.slide*1000)+' mm into its sleeve. The socket stays recessed.'
  ][step],12.5,paper)
 }
 out+=micro(24,781,'STA '+q.station.toFixed(2)+'   /   ±'+q.offset.toFixed(3)+' m',muted,'start')
   +micro(696,781,'OPENING   '+q.length.toFixed(3)+' × '+q.width.toFixed(3)+' m',muted,'end')
 const r=s.reactantPorts,p=s.systems.power,rk=155
 out+=rule('M24 805H696')+subTitle(24,835,'03   /   DIAMOND ROD PORTS','start')
   +micro(696,835,'STA '+r.station.toFixed(3)+'   /   ±'+r.offset.toFixed(3)+' m',muted,'end')
 for(const side of [-1,1]){
  const tag=side<0?'P 01':'S 02',key=side<0?'reactP':'reactS',title=side<0?'PORT':'STARBOARD'
  const open=changedDoors.get(key)===true,c=open?aqua:amber,state=open?'OPEN':'SEALED'
  const w=r.length*rk,h=r.width*rk,x=360+side*169
  let face=fillPath(cut(-149,-76,298,152,14),'#132d3f','#4a6578',1.5)
   +fillPath(cut(-w/2,-h/2,w,h,11),'#07141f',muted,1.2)
  if(open){
   for(const [radius,colour,rim] of [[.404,'#20394b',muted],[.367,'#102332',paper],[.326,'#36516a',muted],[.276,'#14273a',glass],[.245,ink,amber],[.19,'#31495b',muted],[.166,'#101f2d',amber]])
    face+=dot(0,0,radius*rk,colour,rim,1.4)
   for(let j=0;j<12;j++){
    const lock=j%3===0
    face+='<g transform="rotate('+j*30+')">'+dot(0,-.347*rk,1.7,muted)
     +(lock?roundBox(-7,-50,14,9,2,ink,muted,1)+rule('M-4 -45h8',amber,2):'')+'</g>'
   }
   for(const d of [-1,1])face+=roundBox(-8,d*18-3,16,6,1,amber)
   face+=dot(0,0,12.2,amber)+dot(0,0,10,ink)+dot(0,0,7,aqua)+dot(0,0,4,paper)
   face+=font(19,2,'ROD',5.5,paper,'middle',true)+font(-19,2,tag,5.5,paper,'middle',true)
  }
  for(const sign of [-1,1]){
   const u=sign*(open?r.slide*rk:0)
   face+='<g transform="translate('+u+' 0)">'
     +'<g transform="scale('+sign+' 1)">'+fillPath(trace([[1,-h/2+2],[w/2-12,-h/2+2],[w/2-2,-h/2+12],[w/2-2,h/2-12],[w/2-12,h/2-2],[1,h/2-2]],true),'#203e54','#57768b',1)
     +roundBox(7,-29,51,58,4,'#0e2334')+rule('M13 -14h38',amber,1.5)
     +fillPath('M11 47h11l7 10H18ZM32 47h11l7 10H39Z',amber)+'</g>'
     +font(sign*33,4,sign<0?'ROD':tag,13,paper,'middle',true)
     +micro(sign*33,18,sign<0?'DIAMOND':'LOCK',amber,'middle',7)+'</g>'
  }
  face+=dot(-39,95,3.5,c)+subTitle(-26,99,state,'start',c)
  out+=subTitle(x,868,title+'     /     '+tag,'middle',paper)
     +'<g class="sheet-gate" data-gate="'+key+'" data-open="'+Number(open)+'" transform="translate('+x+' 962)"><title>'+title+' · Diamond rod '+tag+' · '+state+'</title>'
     +face+roundBox(-150,-77,300,155,10,'transparent')+'</g>'
 }
 out+=font(360,1095,'One '+p.rodKgEach.toFixed(1)+' kg synthetic diamond rod per plant   /   '+(p.rodKgEach*p.plants).toFixed(1)+' kg total',13,paper)
   +micro(24,1126,'TRAVEL    '+Math.round(r.setback*1000)+' mm IN   /   '+Math.round(r.slide*1000)+' mm ASIDE',muted,'start')
   +micro(696,1126,'OPENING   '+r.length.toFixed(3)+' × '+r.width.toFixed(3)+' m',muted,'end')
 return out
}
