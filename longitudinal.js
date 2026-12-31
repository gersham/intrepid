// The stepped longitudinal section passes through the lock, port accommodation,
// the port power plant, a row of dorsal cells and the centre of the vehicle deck.
function mechanicalDepth(y){
 const a=s.mechanicalDepths
 for(let j=1;j<a.length;j++){
  const [x,d]=a[j-1],[u,v]=a[j]
  if(y<=u)return d+(v-d)*(y-x)/(u-x)
 }
 return a.at(-1)[1]
}
function bowProfile(){
 const {projection:l,deckAtZero:h,deckSlope:k,keel,chin}=s.bow
 const shape=[[0,-h],[-l,-h+k*l],[-l,-chin],[0,-keel]]
 let out=fillPath(trace(shape,true),'#164858','#99cade',.086)
 for(const [z,w,d] of [[3.07,.78,.38],[1.89,.94,.82],[.94,.55,.64],[-.22,.5,.38]]){
  out+=fillPath(box(-l,-z-w/2,d,w),'#0b2032','#6dbac2',.053)
  out+=line(`M${-l} ${-z}h${d*.28}`,amber,.097)
 }
 return roomGroup('dome',out)
}
// One plane climbs from the seam ahead of the jump drive hatch to the level
// deck around all three cartridges. Both sections take their cut on this line.
function deckAt(y){
 const [[a,low],[b,high]]=s.overhaulDeck
 return low+(high-low)*Math.min(1,Math.max(0,(y-a)/(b-a)))
}
function freightCrown(){
 return [...s.overhaulDeck,[s.stations.at(-1),s.overhaulDeck[1][1]]].map(([y,z])=>[y,-z])
}
function hullSection(){
 const [bow,fore,lab,mess,cabin,junctionFore,junction,bridge,core,drive,plants,workshop,hinge]=s.stations
 const bay=bayFore()
 const {top,bottom}=s.machinerySpan,ceiling=s.crewHeight,g=-s.groundElevation
 const plate=(d,f,c='#94adbe',w=.055)=>fillPath(d,f,c,w)
 // The centre deck folds independently of the keel at the roof lift.
 const roof=[[0,-s.bow.deckAtZero],[2,-4.225],[16,-4.725],[20,-4.8173],[29,-5.082],
             ...freightCrown(),[hinge+2.4,-6.54-s.freight.crownRise],[86,-5.695]]
 const keel=s.mechanicalDepths.slice(2).toReversed()
 const outline=[...roof,...s.tailProfile.slice(3),[hinge,-s.bayElevation],[hinge,2.704],...keel,[6.1,mechanicalDepth(6.1)],[3.775,1.449],[.224,1.449],[.092,1.529],[-.05,1.49],[0,1.42]]
 let out=shellProjection('mount',12.64,-6.13,1,.048)
 out+=plate(trace(outline,true),'#1c3446','#a8c5d3',.109)+bowProfile()
 const m=selectedMagazine()
 // Service lattices flank occupied deck space, with real cut-outs for the
 // full-depth drives, gear wells, the boarding well and the dorsal magazine.
 function lattice(a,b,upper){
  const n=Math.max(1,Math.round((b-a)/1.683)),l=(b-a)/n
  let d=''
  for(let j=0;j<n;j++){
   const at=a+j*l,depth=Math.min(mechanicalDepth(at),mechanicalDepth(at+l))
   d+=plate(box(at+.095,.47,l-.19,depth-.694),'#142737','#4e7286',.049)
   d+=line(`M${at+.077} .235V${depth-.135}M${at+.113} ${depth-.26}l${l-.239} ${-depth+.81}`,'#63879d',.063)
   if(depth>2.23&&l>.78){
    d+=roundBox(at+.293,.741,l-.59,.586,.044,'#2f495c','#668497',.041)
    d+=line(`M${at+.37} .974h${l-.738}`,'#94aebe',.048)
   }
  }
  for(let j=0;j<2;j++)d+=line(`M${a} ${.203+j*.124}H${b}`,j?'#698999':'#9d7d5e',.048)
  return upper?`<g transform="translate(0 ${-ceiling}) scale(1 -1)">${d}</g>`:d
 }
 for(const [a,b] of [[4,10],[10,16],[16,cabin],[cabin,junctionFore],[junction,bridge],[bridge,core]])out+=lattice(a,b,true)
 for(const [a,b] of [[4,10],[10,16],[16,cabin],[cabin,s.noseGear.wellFore],[s.escapePod.station+s.escapePod.length/2+.16,core],[plants,s.mainGear.wellFore]])out+=lattice(a,b,false)
 let upperStart=plants
 for(const slot of missionPacks()){
  const stop=slot.station-slot.length/2
  if(stop-upperStart>.68)out+=lattice(upperStart,stop,true)
  upperStart=slot.station+slot.length/2
 }
 if(hinge-upperStart>.68)out+=lattice(upperStart,hinge,true)
 for(const [id,a,b] of [['lock',bow,fore],['med',fore,lab],['mess',lab,mess],['capt',mess,cabin],['guest',cabin,junctionFore],['join',junctionFore,junction],['bridge',junction,bridge],['core',bridge,core],['eng',plants,workshop]])
  out+=roomGroup(id,plate(box(a,-ceiling,b-a,ceiling),active(id)?'#4b3a2e':id==='join'?'#165052':'#153945'))
 const shaft=s.crossroads.rescue,topH=5.082+(shaft-29)*.508/13,roofLift=s.roofLift
 out+=plate(box(shaft-roofLift.bore,-topH,2*roofLift.bore,topH-ceiling),'#203742','#81b1bf')
 out+=line(`M${shaft-roofLift.radius} -.087h${2*roofLift.radius}`,amber,.149)
 for(const k of [-1,1])out+=line(`M${shaft+k*.49} ${-roofLift.lock}V${-roofLift.lid+.113}`,aqua,.068)
 out+=line(`M${shaft-.64} ${-topH+.025}l1.28 -.05M${shaft-.64} ${-ceiling}h1.28`,amber,.101)
 out+=line(`M${shaft-.57} ${-roofLift.lock}h1.14`,'#c5e7e9',.106)
 const {cross,width,upper,lower,height}=s.tubes
 for(const level of [upper,lower]){
  out+=plate(box(cross-width/2,-level-height,width,height),'#163032',aqua)
  out+=line(`M${cross-width/2} ${-level}h${width}`,aqua,.083)
 }
 out+=line(`M${fore} 0H${core}M${plants} 0H${workshop}`,'#bddae1',.132)
 out+=roomGroup('lock',groupAt(s.lift.station,0,1,liftSection(liftProgress,false)))
 const seat=(y,z=0)=>groupAt(y,z,1,plate('M-.158 0V-.31L-.397 -.43V-.57H.084L.338 -1.47L.567 -1.412L.36 -.32H.162V0Z','#8b644e','#d0b395',.044))
 for(const y of [12.085,12.942,13.799])out+=groupAt(y,0,.73,seat(0))
 out+=line('M11.485 -.787H14.393M12.14 -.765V0M13.74 -.765V0','#d7af85',.11)
 for(const y of [4.96,16.315]){
  out+=roundBox(y,-.635,2.2,.566,.09,'#4c6e7b','#a4b8bf',.058)
  out+=roundBox(y+.069,-.794,.49,.167,.058,'#d2c8b0')
 }
 out+=plate(box(18.643,-2.185,.22,2.185),'#476173')
 // The two writing chairs face aft. Use the same port side furniture as the plan.
 const writingSeat=y=>`<g transform="translate(${y} 0) scale(-.71 .71)">${seat(0)}</g>`
 out+=writingSeat(21.22)+writingSeat(27.79)
 out+=line('M21.457 -.78h.70V0M28.13 -.78h.70V0','#9bb6c9',.089)
 // Offset through the guest's outboard cabinet and its two hinged trays.
 const {station,length,heights}=guestFit,pose=bunkPose(bunkProgress)
 const start=station-length/2
 for(const h of heights){
  out+=roundBox(start,-h-pose.high,length,pose.high-pose.low,.037,pose.flat?'#517279':'#73513c','#c8a988',.047)
  out+=line(`M${start+.092} ${-h-.057}h${length-.184}`,amber,.057)
  for(const i of [-1,1])out+=dot(station+i*1.141,-h,.064,amber)
 }
 out+=roundBox(26.306,-.664,.876,.599,.084,'#46776e','#95bdb6')
 const exit=s.bridge.exitStation,entry=s.bridge.clearOpening
 out+=plate(box(exit-entry/2,-2.076,entry,2.025),'#0e252e',aqua,.068)
 const screen=bridgePane(),seats=s.bridge
 out+=line(`M${screen.apex} ${-screen.sill-screen.height}v${screen.height}`,glass,.175)
 // The wider nose recess passes below both operator footwells.
 const nose=gearPose(1,true),{wellFore,wellAft}=nose
 out+=plate(`M${wellFore} .298H${wellAft}V${mechanicalDepth(wellAft)+.081}L${wellFore} ${mechanicalDepth(wellFore)+.08}Z`,'#102331','none')
 out+=gearMount(nose)+gearLeg(nose)+groupAt(s.escapePod.station,0,1,podSide())
 const [,wellStart,,wellEnd]=seats.well,drop=seats.wellDepth
 out+=fillPath(box(wellStart,-.064,wellEnd-wellStart,drop+.091),'#142e3d')
 out+=line(`M${wellStart} 0v${drop}H${wellEnd}V0`,aqua,.075)
 out+=line(`M${seats.dais[1]} ${-seats.dais[3]/2}H${seats.dais[2]}`,amber,seats.dais[3])
 for(const [x,y] of bridgeStations.filter(([x])=>x<=0)){
  const z=x===0?-.204:drop
  out+=seat(y,z)
  out+=plate(`M${y-1.181} ${z-.025}v-1.254l.269 -.091l.186 .403h-.184V${z-.016}Z`,'#486275','#8cb4cb')
 }
 out+=line('M38.166 -1.943v1.012',glass,.116)
 for(const x of [39.019,41.383]){
  out+=plate(box(x-.416,-2.25,.832,2.187),'#152837')
  for(let j=0;j<9;j++)out+=line(`M${x-.247} ${-2.019+j*.2}h.494`,'#79bec4',.083)
 }
 out+=roomGroup('service',plate(box(core,-ceiling,s.serviceWidth,ceiling),'#1e5556',aqua))
 for(const [id,x,z,col] of [['jump',core+s.serviceWidth,drive-s.serviceWidth,glass],['p1',drive,plants-s.serviceWidth,amber]]){
  const w=z-x
  let d=plate(box(x,-top,w,top-bottom),active(id)?'#3e352c':'#172739',col,.095)
  d+=plate(box(x+w*.27,-top+.18,w*.46,top-bottom-.36),'#304a64',col,.045)
  for(let j=0;j<5;j++){
   const y=2.127-1.686*j
   d+=roundBox(x+.152,y-.165,w-.304,.33,.057,'#223546',col,.076)
   for(const k of [-1,1])d+=line(`M${x+.372} ${y+k*.404}h${w-.744}`,col,.055)
  }
  out+=roomGroup(id,d)
  out+=roomGroup('service',plate(box(z,-ceiling,s.serviceWidth,ceiling),'#1e5556',aqua))
 }
 out+=plate(box(56.125,-.889,2.39,.853),'#294655','#91b7bf')+plate(box(56.625,-1.39,1.39,.501),'#637382','#d2b388')
 out+=plate(box(55.08,-2.182,.428,2.17),'#2c4857')
 out+=plate(box(workshop,-s.bayElevation-s.bayHeight,bay-workshop,s.bayHeight),'#182f43')
 out+=line(`M${workshop} -2.25V2.50H${bay}`,'#b7d4de',.092)
 out+=line(`M${workshop} -2.018V-.804`,glass,.176)
 // Project the two side handrails onto the centre landing at deck 02.
 for(const i of [-1,1])out+=line(`M${s.bayStairs.station+i*.545} 2.37V1.397`,amber,.05)
 out+=vehicleElevation(closed)
 out+=magazineProfile()
 for(const port of s.overhauls.filter(p=>p.x<=0))
{
  const a=port.station-port.length*.5,b=a+port.length
  out+=fillPath(trace([[a,-deckAt(a)],[b,-deckAt(b)],[b,.203-deckAt(b)],[a,.203-deckAt(a)]],true),'#435566',glass,.055)
 }
 const q=s.atmospheric
 out+=roundBox(q.station-q.length*.5,-4.922,q.length,4.922-q.base,.086,'#1e474a',aqua,.054)
 for(let j=0;j<q.rows;j++)out+=roundBox(q.station+(j-1.5)*q.pitch-.369,-4.84,.738,.296,.058,'#426369',aqua,.041)
 // Outline the outboard trays above the unbroken cabin ceiling.
 const probes=s.orbital
 for(const at of probes.stations){
  const [w,h]=probes.well
  const body=roundBox(at-w/2,-probes.height-h/2,w,h,.091,'#163743',aqua,.055)
    +roundBox(at-.74,-probes.height-.399,1.48,.798,.089,'#10212c','#86a8b4',.048)
    +line('M'+(at-.406)+' '+(-probes.height)+'h.812m-.409 -.31v.62',aqua,.059)
  out+=roomGroup('probeP',body)
 }
 const x=s.landingGear[1][1],main={...gearPose(1),pivot:x,x,side:true}
 out+=plate(box(main.wellFore,.12,main.wellAft-main.wellFore,mechanicalDepth(x)-.12),'#102331','none')+gearMount(main)+gearLeg(main)
 out+=line(`M-3 ${g}H90`,'#6990a5',.071)
 return out
}
function longitudinal(){
 const cut=hullSection(),m=selectedMagazine()
 function strip(id,cy,from,to,tags){
  const k=(id==='aft'?599:id==='all'?625:664)/(to-from),X=x=>360+(x-(from+to)/2)*k
  let out=''
  if(id==='all'){
   // One projected silhouette represents both fins, outboard of the cut.
   const {root,cant,sections}=s.stabilizers
   const edgeAt=i=>sections.map(row=>[row[i],-root[1]-Math.cos(cant*Math.PI/180)*row[0]])
   const fore=edgeAt(1),aft=edgeAt(2)
   let fin=fillPath(trace([...fore,...aft.slice().reverse()],true),'#223e51','#91b1c2',.112)
   fin+=line(trace(fore.map(([x,y],i)=>[x+.76*(aft[i][0]-x),y])),'#7394a5',.088)
   fin+=line(trace(fore.slice(-3)),amber,.22)
   out=groupAt(X(0),cy,k,fin)
  }
  out+=`<clipPath id="slice${id}"><rect x="27" y="${cy-8.43*k}" width="666" height="${13.74*k}"/></clipPath><g clip-path="url(#slice${id})">${groupAt(X(0),cy,k,cut)}</g>`
  for(const [station,v,y,z,offset=0,c=paper] of tags){
   const x=X(station)
   out+=rule(`M${x} ${cy+z*k}V${y+(y<cy?6:-14)}h${offset}`,'#7194a6',.94)
   out+=font(x+offset,y,v,11.8,c)
  }
  return out
 }
 const stop=liftPose(liftProgress),mode=stop.car===1?'Lowered':stop.car===0?'Stowed':'In transit'
 let body=strip('all',188,-2.65,86.65,[
  [2,'Lift',99,-3.59],[10.89,'Mess',99,-4.54],[17.93,'Turret',99,-6.02,0,amber],[24.9,'Office',99,-4.61],[34,'Bridge',99,-5.03],[45.4,'Jump',99,-5.5],
  [51.4,'Plant',99,-5.5],[m.station,missionPacks().filter(u=>u.type==='missiles').length*m.doors*m.perDoor+' cells',99,-5.88,-1,amber],[68.1,'Fins  '+s.stabilizers.cant+'°',99,-8.44,-6,aqua],[85,'Tail',99,-5.1],
  [s.orbital.stations[1],'Probe trays',242,-s.orbital.height,19,aqua],[s.landingGear[0][1],'Nose gear',242,5],[s.landingGear[1][1],'Main gear × 2',242,5],[75.3,'Hinge  75.00',242,2.6,0,amber]])
 body+=rule('M22 251H698M22 531H698')
 body+=subTitle(24,274,'01    /    HABITATION & COMMAND','start')
 body+=micro(696,274,'FORE LOCK    /    '+mode.toUpperCase(),aqua,'end')
 body+=strip('front',411,-2.6,42,[
  [2,'Airlock',298,-3.61],[7,'Med bay',298,-4.07],[11.78,'Mess',298,-4.58],[17.93,'Twin turret',298,-6.02,0,amber],
  [24.9,'Guest office',298,-4.96,-7],[29.775,'Roof lift',298,-5.11,0,amber],[34.08,'Bridge',298,-5.28],[40,'Avionics',298,-5.38,-3],
  [-1.27,'Sensors',516,1.14,14],[5.22,'Underfloor services',516,1.54,27],
  [18.25,'Captain',516,.02,-13],[24.46,bunkProgress===1?'Bunks down':bunkProgress?'Bunks moving':'Bunks folded',516,2.11,-27],[s.landingGear[0][1],'Nose gear',516,5,-9],[s.escapePod.station,'Escape pod',516,2.36,29,amber]])
 body+=subTitle(24,555,'02    /    PROPULSION & VEHICLE DECK','start')
 body+=micro(696,555,'RAMP    /    '+(closed?'RAISED':'LOWERED'),aqua,'end')
 body+=strip('aft',696,41.55,86.95,[
  [45.4,'Jump drive',580,-5.5],[51.4,'Plant 01',580,-5.5],...s.missionBays.map((u,i)=>[i||!compact?u.station:m.station,compact?i?'Blank '+u.id:'Compact':'Bay '+u.id,i?572:580,i?-7.08:-5.81,0,i===1?aqua:amber]),[84,'Fixed stern',580,-5.13],[47.6,'Service',777,2.98],
  [s.landingGear[1][1],'Main gear',777,5,-18],[60.3,'Landing',777,2.5,20,aqua],[68,'Floor  −2.50 m',777,2.5],
  [77.5,closed?'Ramp raised':'Ramp lowered',777,closed?.6:3.72,0,amber]])
 return body
}
