// Access between decks. In plan both flights begin OUTBOARD on deck 01.
// Their last risers meet the same clear landing on the vehicle deck.
// Offset the end sockets a quarter going onto the first and last trays.
// These are the same tread positions as the four rails in hangar.stair_guard.
function stairPosts(f){
 const n=f.risers-1
 return [.25,2.5,n/2,n-2.5,n-.25]
}
function stairPlan(){
 const f=stairFlight(),{fore,aft,station:y,top,bottom,entry,going,width,risers}=f
 const lip=y-width/2,rail=width/2-.065,posts=stairPosts(f)
 let out=fillPath(box(-5.3,fore,10.6,aft-fore),'#0c1b28','#87a9ba',.052)
 out+=fillPath(box(-bottom,fore,f.landing,aft-fore),'#294254','#7799ab',.049)
 out+=line(`M${-bottom} ${aft}h${f.landing}`,'#294254',.172)
 for(const i of [-1,1]){
  out+=`<g transform="scale(${i} 1)">`
  out+=fillPath(box(top,fore,5.3-top,aft-fore),'#1d4a4f','#afc5ce',.052)
  for(let k=1;k<risers;k++){
   const x=top-k*going,end=k===1||k===risers-1
   // Keep the heel joint visible at sheet scale. The upper tray reaches
   // the edge of the turn and every nosing stays on its true centreline.
   out+=roundBox(x,lip,going-(k===1?0:.034),width,.019,'#345268')
   out+=line(`M${x} ${lip+.018}v${width-.036}`,end?amber:'#a7c0cc',end?.043:.025)
   if(detail==='workshop'){
    for(const dx of [.068,.126])out+=line(`M${x+dx} ${lip+.14}v${width-.28}`,'#1a3548',.016)
    out+=line(`M${x} ${lip+.071}v.104M${x} ${lip+width-.071}v-.104`,amber,.037)
   }
  }
  for(const sign of [-1,1]){
   const v=y+sign*rail
   out+=line(`M${bottom+going/4} ${v}H${top-going/4}`,amber,.046)
   for(const k of posts)out+=dot(top-k*going,v,.05,ink,'#f6cf94',.019)
   out+=line(`M${bottom-.102} ${y+sign*.431}v${-sign*.171}`,amber,.028)
  }
  const tip=bottom*.61
  const route=`M${entry} ${fore+.139}V${y-.196}q0 .196 -.196 .196H${tip}l.284 -.172M${tip} ${y}l.284 .172`
  out+=line(route,ink,.152)+line(route,amber,.079)
  out+='</g>'
 }
 const exit=`M0 ${y-.267}V${aft+.331}l-.191 -.228m.191 .228l.191 -.228`
 out+=line(exit,ink,.149)+line(exit,aqua,.081)
 return roomGroup('bay',out)
}
function observationWindows(){
 const {windowWidth:w,windowCenters:centres}=s.engineering,y=s.bayStairs.fore
 let out=''
 for(const x of centres)out+=roundBox(x-w/2,y-.122,w,.244,.015,'#0b1f34',glass,.06)+line(`M${x-w/2} ${y}h${w}`,glass,.049)
 return roomGroup('eng',out)
}
function stairElevation(){
 const f=stairFlight(),{rise,top,bottom,risers,going}=f,D=-s.bayElevation
 const posts=stairPosts(f),slope=rise/going
 let out=fillPath(box(-5.3,-2.5,10.6,D+2.5),'#142c40','#9cbacc',.046)
 for(let j=-6;j<=6;j++)out+=roundBox(.763*j-.333,.145,.666,D-.295,.073,'#1b3446','#3e6075',.026)
 out+=line(`M-5.30 0H5.30M-5.3 ${D}H5.3`,'#90abb9',.048)
 for(const x of s.engineering.windowCenters){
  out+=roundBox(x-.725,-2.018,1.45,1.214,.059,'#152838',glass,.051)
  out+=roundBox(x-.65,-1.956,1.30,1.09,.046,'#27526a','#5891aa',.026)
  out+=line(`M${x-.531} -1.141l.58 -.66m-.32 .743l.49 -.576`,'#497d95',.036)
  out+=line(`M${x-.669} -.781h1.338`,'#a9cfdd',.065)
 }
 out+=roundBox(-2.255,.107,4.51,.351,.032,'#101c2b','#4d6d80',.021)
 out+=text(0,.359,'INTREPID   /   VEHICLE BAY',.208,paper)
 for(const sign of [-1,1]){
  out+=`<g transform="scale(${sign} 1)">`
  out+=roundBox(3.85,-2.242,1.403,2.242,.076,'#132032','#7695ac',.043)
  out+=roundBox(3.999,-2.124,1.11,2.124,.056,'#1c4750','#73999d',.046)
  out+=line('M4.05 -.119v-1.913h1.01v1.913',aqua,.056)
  out+=fillPath(box(top,0,5.3-top,.118),'#516e7e')
  out+=line(`M${top} 0H5.30`,'#cadce4',.053)
  // Bulkhead seams and low lighting are seen through the open structure.
  for(const j of [3,4,5]){
   const x=j*.763
   out+=line(`M${x-.275} ${D-.215}h.55`,'#caa884',.03)
   if(j>3){
    out+=roundBox(x-.275,D-.817,.55,.4,.048,'#102637','#426478',.022)
    for(let k=0;k<4;k++)out+=line(`M${x-.216} ${D-.723+k*.073}h.432`,'#47677b',.023)
   }
  }
  // A slim, flanged stringer meets a shoe at each deck. Each tread bears
  // on a short cleat and leaves the rest of the riser fully open.
  const toe=bottom+(.118+.026)/slope,head=top+(rise+.118-.145)/slope
  const beam=`M${toe} ${D-.026}L${head} .145`
  out+=line(beam,'#92aabe',.086)+line(beam,'#34526a',.049)
  for(const [x,z] of [[toe,D-.045],[head,.11]])out+=roundBox(x-.143,z,.286,.046,.014,'#91adbb')
  for(let k=1;k<risers;k++){
   const x=top-k*going,z=k*rise
   out+=fillPath(`M${x+.064} ${z+.039}h.132v.061l-.088 .067Z`,'#7191a2')
   out+=roundBox(x,z,going-(k===1?0:.012),.055,.012,paper)
   out+=line(`M${x} ${z+.026}h${k===1||k===risers-1?going:.053}`,amber,.055)
  }
  // Return the continuous handrail into its terminal sockets with the
  // same tangent elbows as the model. SVG heights increase downwards.
  const x0=bottom+going/4,x1=top-going/4,R=.062,L=Math.hypot(1,slope)
  const level=x=>(top-x)*slope
  const c0=level(x0+R)-.948+R*L,c1=level(x1-R)-.948+R*L
  for(const k of posts){
   const x=top-k*going,z=Math.ceil(k)*rise
   const cap=k===posts[0]?c1:k===posts.at(-1)?c0:k*rise-.948
   out+=line(`M${x} ${z}V${cap}`,'#b0c9d3',.043)
   out+=line(`M${x} ${z}v-.115`,'#6a8c9f',.072)
   out+=dot(x,z-.074,.031,amber)
  }
  out+=line(`M${x0} ${level(x0)-.442}L${x1} ${level(x1)-.442}`,'#a1c9cf',.03)
  const arc=`A${R} ${R} 0 0 1`
  out+=line(`M${x0} ${c0}${arc} ${x0+R-R*slope/L} ${c0-R/L}L${x1-R-R*slope/L} ${c1-R/L}${arc} ${x1} ${c1}`,amber,.059)
  out+='</g>'
 }
 out+=line(`M${-bottom} ${D}H${bottom}`,aqua,.084)
 return out
}
function workshopSheet(rooms){
 const f=stairFlight(),k=43.6,ox=360,oy=133-54.005*k,X=x=>ox+x*k,Y=y=>oy+y*k
 let out=outlineGrid(k,ox,oy,sheetViews.workshop[3])
 out+=subTitle(23,99,'01    /    ACCESS FROM BOTH PASSAGES','start')
 out+=micro(697,99,workshopDown?'SEATS   /   DEPLOYED':'SEATS   /   FOLDED',amber,'end')
 out+=`<clipPath id="bench"><rect x="111" y="127" width="498" height="${Y(61.523)-127}"/></clipPath><g clip-path="url(#bench)">`
 out+=groupAt(ox,oy,k,planGeometry(rooms,['eng','port','stbd','bay','baylockP','baylockS']))+'</g>'
 for(const i of [-1,1]){
  out+=micro(X(i*f.entry),121,i<0?'PORT':'STBD',aqua)
  out+=rule(`M${X(i*f.entry)} 148V${Y(s.crossroads.bayLock-.23)}l-4 -7m4 7l4 -7`,aqua,1.3)
  out+=font(X(i*f.entry),Y(s.crossroads.bayLock+.95),'LOCK',11.1,amber,'middle',true)
 }
 out+=leader(X(-3.04),Y(55.54),107,Y(56.755),'Tool wall','','#daedf5','end',81,'eng')
 out+=leader(X(.768),Y(57.32),613,Y(56.755),'Work island','STA 57.32',paper,'start',91,'eng')
 out+=leader(X(-3.071),Y(59.194),107,Y(f.fore-1.035),'Crash seats','2 fold up',amber,'end',83,'eng')
 out+=leader(X(s.engineering.windowCenters.at(-1)),Y(f.fore),613,Y(f.fore-1.035),'Windows','3 × '+fixed(s.engineering.windowWidth)+' m',glass,'start',94,'eng')
 out+=leader(X(-f.entry),Y(f.station+.316),107,Y(f.aft+.15),'Upper turn','Deck 01',aqua,'end',93,'bay')
 out+=leader(X(f.bottom+f.run/2),Y(f.station+.316),613,Y(f.aft+.15),fixed(f.width)+' m wide','Each flight',amber,'start',92,'bay')
 out+=font(360,480,f.landing.toFixed(2)+' m shared landing     /     To vehicle bay',12.6,aqua)
 out+=rule('M22 500H698')
 out+=subTitle(23,526,'02    /    TRANSVERSE SECTION','start')+micro(695,526,'FROM HOLD    /    LOOKING FORWARD',muted,'end')
 const q=49,cy=687,sectionX=x=>360+x*q,drop=-s.bayElevation,deck=cy+drop*q
 out+=groupAt(360,cy,q,stairElevation())
 const run=f.run.toFixed(2)+' m',landing=f.landing.toFixed(2)+' m'
 for(const x of [-f.top,-f.bottom,f.bottom,f.top])
  out+=rule(`M${sectionX(x)} ${deck+4}v15`,'#608195',.75)
 out+=dimension(sectionX(-f.top),deck+19,f.run*q,run,0,paper,17)
 out+=dimension(sectionX(-f.bottom),deck+19,f.landing*q,landing,0,aqua,17)
 out+=dimension(sectionX(f.bottom),deck+19,f.run*q,run,0,paper,17)
 for(const z of [cy,deck])out+=rule(`M65 ${z}H${sectionX(-5.3)-4}M${sectionX(5.3)+3} ${z}h8`,'#608195',.75)
 out+=dimension(65,deck,drop*q,drop.toFixed(2)+' m drop',-90,aqua)
 out+=font(635,cy+4,'0.00 m',12,aqua,'start')
 out+=font(635,deck+4,'−'+drop.toFixed(2)+' m',12,amber,'start')
 out+=font(360,879,`${f.risers} open risers at ${fixed(f.rise*1000,1)} mm    /    ${f.risers-1} goings at ${fixed(f.going*1000)} mm per flight`,13,paper)
 return out
}

// The clear opening is at the room bulkhead. Outside the coaming the moving
// armour follows the raked cheek. Rotate it around the actual offset gooseneck.
function hatchPose(t,z=0){
 const {inner,outer,pivot:[x,y],swing,face}=s.cargoHatches
 const angle=swing*t,a=angle*Math.PI/180,lip=face+.045*z
 const rotate=(u,v)=>[x+(u-x)*Math.cos(a)+(v-y)*Math.sin(a),y-(u-x)*Math.sin(a)+(v-y)*Math.cos(a)]
 const inside=inner+.08,outside=outer-.035
 const body=[[inside,lip-.308],[outside,lip-.308],[outside,lip-.115],[outer+.087,lip-.106],
  [outer+.087,lip],[inner-.087,lip],[inner-.087,lip-.106],[inside,lip-.115]].map(([u,v])=>rotate(u,v))
 return {x,y,lip,rotate,angle,body,arm:[rotate(outer-.42,lip+.078),rotate(x-.03,y+.043)]}
}
// The frame leans aft as it rises. The most obstructing point can be at
// either end of that rake, so use the projected envelope, including the arms.
function hatchOpening(t){
 const {sill,height,inner,outer}=s.cargoHatches
 const points=[]
 for(const z of [sill+.10,sill+height-.035])points.push(...hatchPose(t,z).body)
 for(const z of s.cargoHatches.pins)points.push(...hatchPose(t,z).arm)
 const edge=Math.min(...points.map(([x])=>x))
 return {margin:edge-outer,width:Math.max(0,Math.min(outer,edge)-inner)}
}
function cargoLeaves(){
 const {inner,outer,station:Y,face,pins,sill,height}=s.cargoHatches
 const top=hatchPose(hatchProgress,sill+height-.035),low=hatchPose(hatchProgress,sill+.10)
 const clear=hatchOpening(hatchProgress).margin>=0
 const arc=trace(Array.from({length:51},(_,j)=>hatchPose(j/50,sill+.10).body[5]))
 let out=''
 for(const i of [-1,1]){
  let side=`<g transform="scale(${i} 1)">`
  side+=fillPath(box(inner,Y-.06,outer-inner,face-Y-.15),'#182f41')
  for(const x of [inner,outer])side+=line(`M${x} ${Y-.026}V${face-.09}`,'#a6b9c8',.077)
  for(let j=0;j<4;j++)side+=line(`M${inner+.10} ${Y+.08+j*.086}h${outer-inner-.2}`,'#648698',.04)
  side+=line(`M${inner} ${Y}H${outer}`,aqua,.061)
  side+=`<g stroke-dasharray=".153 .13">${line(arc,'#cc9456',.059)}</g>`
  if(clear){
   const x=(inner+outer)/2
   side+='<g class="clear-freight-route">'+line(`M${x} ${face+1.61}V${Y+.697}l-.264 .364m.264 -.364l.264 .364`,aqua,.093)+'</g>'
  }
  // Show the full rake in plan, with the head over the projected sill.
  const outline=[...low.body.slice(0,4),...top.body.slice(3,7),...low.body.slice(6)]
  side+=fillPath(trace(outline,true),'#583e32',amber,.053)
  side+=fillPath(trace(top.body,true),'#98623d','#ffc27b',.044)
  side+=line(trace([top.rotate(inner+.363,top.lip-.183),top.rotate(outer-.415,top.lip-.183)]),'#442f26',.057)
  for(const z of [pins[0],pins.at(-1)])side+=line(trace(hatchPose(hatchProgress,z).arm),'#dbbe91',.09)
  side+=dot(top.x,top.y,.126,'#162737',amber,.052)+dot(top.x,top.y,.045,amber)
  out+=roomGroup(i<0?'cargoP':'cargoS',side+'</g>')
 }
 return out
}
// Aft elevation with the centre bulkhead cut away above the ramp. The
// raised pressure skin still masks the load and the two outboard rams.
function aftElevation(){
 const {inner,outer,height,sill,pivot,pins}=s.cargoHatches
 const D=-sill,T=D-height,G=-s.groundElevation,b=s.bayWidth/2
 const [width]=s.ramp,edge=width/2,ram=rampActuator(closed)
 const brow=s.tailProfile.at(-2)[1],z=closed?brow:G
 const {side,centre}=s.freight,mid=(s.cargoEdge+b)/2
 const top=hatchPose(hatchProgress,-T-.035),low=hatchPose(hatchProgress,sill+.10)
 const [head,foot]=[top,low].map(p=>p.body.map(([x])=>x))
 const lo=Math.min(...head),hi=Math.max(...head)
 // Project each field on the raked armour. Its face goes edge-on
 // at 90°, while the frame still has the full depth of its return.
 const field=(x0,x1,z0,z1,depth)=>{
  const end=(x,z)=>{
   const pose=hatchPose(hatchProgress,z)
   return [pose.rotate(x,pose.lip-depth)[0],-z]
  }
  return trace([end(x0,z0),end(x1,z0),end(x1,z1),end(x0,z1)],true)
 }
 let out=fillPath(`M-8.99 ${T+.18}l.45 -.46H8.54l.45 .46V${D-.15}l-.414 .437H-8.576l-.414 -.437Z`,'#294557','#a1bccb',.056)
 let centreCut=fillPath(box(-b,T,2*b,height),'#112433','#89a8b9',.051)
 for(const x of centre.lanes)centreCut+=freightEndStack(x)
 // End-on projection of the travelling bridge and its cross trolley.
 const rail=T+.32,contact=T+centre.hoist-.06
 centreCut+=line(`M${-centre.gauge/2} ${rail+.048}h${centre.gauge}`,aqua,.148)
 centreCut+=roundBox(-.801,rail+.15,1.602,.138,.038,'#446178',paper,.047)
 centreCut+=line(`M${-s.freight.fittings[0]/2} ${contact-.103}h${s.freight.fittings[0]}`,amber,.13)
 for(const i of [-1,1]){
  centreCut+=roundBox(i*centre.gauge/2-.168,T+.068,.336,.35,.037,'#243e4e','#a9c0cb',.052)
  centreCut+=line(`M${.69*i} ${rail+.226}V${contact-.154}`,paper,.054)
  centreCut+=dot(.69*i,rail+.246,.09,ink,paper,.035)
 }
 out+=roomGroup('bay',centreCut)
 for(const i of [-1,1]){
  let leaf=`<g transform="scale(${i} 1)">`
  leaf+=roundBox(inner-.089,T-.088,outer-inner+.178,height+.162,.078,'#172332','#b6cad2',.046)
  leaf+=fillPath(box(inner,T,outer-inner,height),'#102131',aqua,.046)
  leaf+=freightEndStack(mid)
  for(const t of [-1,1]){
   const u=mid+t*side.gauge/2
   leaf+=line(`M${u} ${T+.066}v.188`,'#a6c7d7',.224)
   leaf+=roundBox(u-.097,T+.081,.194,.281,.023,'#426276','#aec6cf',.028)
   leaf+=line(`M${u} ${T+.234}L${mid+t*1.317} ${T+.413}`,amber,.114)
  }
  leaf+=line(`M${inner} ${D}H${outer}`,amber,.082)
  // The endpoints of the raked armour project to different abscissae.
  leaf+=fillPath(trace([[lo,T],[hi,T],[Math.max(...foot),D],[Math.min(...foot),D]],true),'#754f38',amber,.057)
  const back=top.angle>90,z0=sill+.10
  for(const [a,b] of [[.16,.93],[1.11,1.93],[2.11,3.19],[3.37,4.56],[4.74,height-.295]])
   leaf+=fillPath(field(inner+.28,outer-.235,z0+a,z0+b,back?.285:0),'#563f34','#bd8a61',.031)
  leaf+=fillPath(field(inner+.275,outer-.315,-T-.366,-T-.21,back?.29:0),amber)
  for(const z of pins){
   const [[a],[b]]=hatchPose(hatchProgress,z).arm
   leaf+=line(`M${a} ${-z}H${b}`,'#d5b17e',.091)
   leaf+=roundBox(pivot[0]-.085,-z-.189,.17,.378,.028,'#374c5c','#c3cbd2',.031)
  }
  out+=roomGroup(i<0?'cargoP':'cargoS',leaf+'</g>')
 }
 let ramp=`<g stroke-dasharray=".18 .125">${line(`M${-edge} ${D}V${brow}h${width}V${D}`,amber,.061)}</g>`
 for(const i of [-1,1]){
  ramp+=line(`M${i*edge} ${ram.shoe[1]}H${i*ram.pin}`,'#688290',.215)
  ramp+=drawRam([i*ram.pin,ram.head[1]],[i*ram.pin,ram.shoe[1]])
 }
 const L=Math.abs(z-D),lip=Math.min(z,D),half=s.rampSkinWidth/2
 ramp+=fillPath(box(-half,lip,2*half,L),'#1d3646',aqua,.066)
 ramp+=fillPath(box(-edge,lip,width,L),'#314c61','#efb076',.068)
 for(let j=0;j<12;j++)ramp+=line(`M${-edge+.091} ${lip+L*(j+.5)/12}h${width-.182}`,'#7994a3',.035)
 for(const i of [-1,1]){
  ramp+=line(`M${i*(edge-.117)} ${D}V${z}`,amber,.068)
  ramp+=line(`M${i*(half-.107)} ${lip+.077}v${L-.154}`,'#7899a9',.055)
 }
 ramp+=line(`M${-edge} ${D}H${edge}`,amber,.114)
 out+=roomGroup('ramp',ramp)
 out+=line(`M-9.65 ${G}H9.65`,'#8ba9b6',.048)
 return out
}

// The parked plan is a cut through the three lifting frames, bow up.
// The side trolleys run fore and aft. Only the centre trolley traverses.
function freightHoistPlan(bay){
 const {centre,side,fittings:[w,l]}=s.freight
 const main=bay==='C',g=(main?centre:side).gauge/2
 const hx=w/2,hy=l/2
 let out='',frame='',braces='',cross='',feet=''
 for(const i of [-1,1]){
  const x=i*g
  out+=line(`M${x} -3.34V3.34`,'#46687e',.25)
  for(const j of [-1,1])out+=line(`M${x+j*.102} -3.34V3.34`,'#9cb6c4',.04)
  frame+=`M${.692*i} ${-hy}V${hy}`
  cross+=`M${-hx} ${hy*i}H${hx}`
  for(const j of [-1,1]){
   const u=i*hx,v=j*hy
   braces+=`M${.692*i} ${2.451*j}L${u} ${v}`
   feet+=roundBox(u-.117,v-.117,.234,.234,.029,'#624329',amber,.048)
   feet+=dot(u,v,.059,paper)
   out+=roundBox(x-.168,j*.867-.2545,.336,.509,.067,'#203847','#98b5c5',.049)
  }
  out+=line(`M${-g} ${i*.773}H${g}`,'#101e2c',.25)+line(`M${-g} ${i*.773}H${g}`,aqua,.132)
 }
 out+=line(frame+braces+cross,ink,.229)+line(braces,paper,.084)+line(frame,'#be844f',.155)+line(cross,amber,.127)+feet
 out+=roundBox(-.801,-.741,1.602,1.482,.094,'#325568',glass,.057)
 for(const i of [-1,1]){
  out+=roundBox(.696*i-.122,-.959,.244,1.918,.046,'#668799',paper,.034)
  out+=line(`M${.36*i} -.555v1.11`,'#162a39',.225)
  for(const j of [-1,1])out+=dot(.69*i,.773*j,.095,ink,amber,.043)
 }
 return `<g class="freight-spreader" data-bay="${bay}">${out}</g>`
}
// Side projection of the bridge (or a side hoist), trolley, reeving
// and spreader. The contact ordinate is the top of a suspended unit.
function freightHoistProfile(main,at,contact){
 const roof=-s.bayElevation-s.bayHeight,rail=roof+.32
 const {centre,side,fittings:[,l]}=s.freight,half=l/2
 const upper=rail+(main?.196:.104),anchor=upper+.072
 const foot=contact??roof+(main?centre:side).hoist-.06
 let out=roundBox(-1.077,rail-.036,2.154,.108,.027,'#365369',paper,.04)
 for(const i of [-1,1]){
  const u=i*.773
  out+=roundBox(i*.867-.2545,rail-.046,.509,.148,.041,'#163244',glass,.034)
  for(const j of [-1,1])out+=dot(.867*i+.136*j,rail,.073,ink,paper,.027)
  out+=line(`M${u} ${anchor}V${foot-.2}`,'#bed4de',.06)
  out+=roundBox(u-.09,rail-.029,.18,.154,.02,amber)
 }
 out+=roundBox(-.959,upper-.073,1.918,.153,.03,'#40677a',aqua,.039)
 out+=roundBox(-.724,foot-.177,1.448,.145,.026,'#294455','#aec9d0',.033)
 out+=line(`M${-half} ${foot-.126}H${half}`,'#805133',.18)
 out+=line(`M${-half} ${foot-.177}H${half}`,amber,.065)
 for(const i of [-1,1]){
  for(const z of [anchor,foot-.2])out+=dot(i*.773,z,.085,ink,paper,.032)
  out+=roundBox(i*half-.087,foot-.18,.174,.18,.018,amber)
  out+=line(`M${i*half} ${foot}v.055`,glass,.05)
 }
 return groupAt(at,0,1,out)
}

// In plan only the upper roof is visible. The pocket codes are the
// loadmaster's row and lane designations, read from forward to aft.
function freightStackPlan({x,y,slot}){
 const {box:[w,l],fittings:[dx,dy],tiers}=s.freight
 let out=roundBox(-w/2,-l/2,w,l,.062,'#213c51','#b3ccd7',.057)
 out+=roundBox(.127-w/2,.156-l/2,w-.254,l-.312,.035,'#35566e','#658da4',.04)
 for(let i=-3;i<=3;i++){
  const v=i*.80
  out+=line(`M${.139-w/2} ${v+.046}h${w-.278}`,'#1a3449',.107)
  out+=line(`M${.139-w/2} ${v}h${w-.278}`,'#7291a1',.062)
 }
 for(const i of [-1,1]){
  const u=i*dx/2
  for(const t of [-1,1]){
   const v=t*dy/2
   out+=roundBox(u-.088,v-.089,.176,.178,.018,'#c1d6dc')
   out+=line(`M${u} ${v-.052}v.104`,ink,.074)
  }
  out+=line(`M${i*.542-.363} ${l/2-.09}h.726`,amber,.086)
 }
 out+=roundBox(-1.066,-.608,2.132,1.216,.093,'#112635','#6d94a7',.041)
 out+=text(0,.256,slot,.772,paper)
 return `<g class="freight-stack" data-slot="${slot}" data-tiers="${tiers}" transform="translate(${x} ${y})"><title>${slot} · ${tiers} high</title>${out}</g>`
}
// One 1CC unit seen broadside, origin at the centre of the lower rail.
function freightSideUnit(station,base,upper){
 const {box:[,l,h],fittings:[,d]}=s.freight,c=upper?amber:aqua
 let out=roundBox(-l/2,-h,l,h,.047,'#2c495d','#adcad6',.061)
 let ribs=''
 for(let j=0;j<20;j++)ribs+=`M${(l-.38)*((j+.5)/20-.5)} -.12V${.12-h}`
 out+=line(ribs,'#152d40',.147)+line(ribs,'#507185',.058)
 for(const i of [-1,1]){
  const x=i*d/2
  out+=line(`M${x} 0V${-h}`,'#8ba6b2',.117)
  for(const y of [-h+.068,-.068])out+=roundBox(x-.087,y-.064,.174,.128,.012,paper)
  out+=roundBox(i*1.832-.514,-2.021,1.028,.588,.029,'#142b3b','#829dab',.036)
  out+=line(`M${i*1.832-.461} -1.93h.922`,c,.101)
  for(let k=0;k<4;k++)out+=line(`M${i*1.832-.343+k*.116} -1.741v.195`,'#88a9b8',.054)
 }
 return groupAt(station,base,1,out)
}
// Door ends face the stern. Each tier has its own set of bottom fittings.
// The two 60 mm seats account for the full rise above the deck.
function freightEndStack(x){
 const {box:[w,,h],fittings:[d],seat,tiers}=s.freight
 let out=''
 for(let j=0;j<tiers;j++){
  const stripe=j?amber:aqua,base=-s.bayElevation-seat-j*(seat+h)
  let unit=roundBox(-w/2,-h,w,h,.035,'#203a4c','#b5cad1',.045)
  for(const i of [-1,1]){
   const u=i*.525,corner=i*d/2
   unit+=roundBox(u-.511,.116-h,1.022,h-.232,.045,'#3a5c72','#0c2030',.048)
   for(const z of [.466,1.09,1.727,2.22])
    unit+=roundBox(u-.447,-z-.144,.894,.288,.036,'#213b50')
   unit+=line(`M${u-.276} -1.86h.552`,stripe,.103)
   unit+=roundBox(u-.138,-.686,.276,.169,.016,'#deaa6a')
   for(const t of [.145,.886]){
    const v=i*t
    unit+=line(`M${v} -.132V${.132-h}M${v} -.862L${v+.68*(u-v)} -.837`,'#b2c7d2',.045)
    for(const z of [.199,.75,1.69,2.392])unit+=line(`M${v-.05} ${-z}h.1`,'#8fa9b9',.076)
   }
   for(const z of [.378,1.315,2.235])unit+=line(`M${1.035*i} ${-z}h${.118*i}`,paper,.068)
   for(const y of [-h,-.115])unit+=roundBox(corner-.088,y,.176,.115,.01,'#bcced6')
   unit+=fillPath(box(corner-.078,0,.156,seat),amber)
  }
  out+=groupAt(x,base,1,unit)
 }
 return out
}

// Loading drills are separate from the live hatch and ramp projections.
// Show the pickup with the stays out and their folded position in phantom.
function freightStay(){
 const end=s.freight.side.end,root=s.cargoEnd-.812,park=s.cargoEnd-.312
 const z=-s.bayElevation-s.bayHeight+.413
 const link=(end-root)*.524
 const knee=y=>[(root+y)/2,z+Math.sqrt(link**2-((y-root)/2)**2)]
 return {root,park,end,z,joint:knee(end),fold:knee(park)}
}
function sidePickup(){
 const {side,box:[,l,h],seat,carry}=s.freight
 const D=-s.bayElevation,G=-s.groundElevation,T=D-s.bayHeight
 const start=side.stations[1]-l/2-.11,stop=side.pickup+l/2+.11
 const {root,park,end,z,joint,fold}=freightStay()
 let out=fillPath(box(start,T,s.cargoEnd-start,D-T),'#142b3d')
 out+=line(`M${start} ${T}H${s.cargoEnd}M${start} ${D}H${s.cargoEnd}`,'#adc5d0',.125)
 out+=line(`M${start} ${G}H${stop}`,'#617f92',.063)
 for(let tier=0;tier<s.freight.tiers;tier++)
  out+=freightSideUnit(side.stations[1],D-seat-tier*(h+seat),tier)
 // The third pocket is clear while the lower unit is being picked up.
 for(const i of [-1,1])out+=line(`M${side.stations[2]+i*s.freight.fittings[1]/2-.156} ${D-.035}h.312`,amber,.097)
 const track=T+.172
 out+=line(`M${start} ${track}H${s.cargoEnd-.378}`,'#6e93a6',.192)
 out+=line(`M${park-1.21} ${track}H${end}`,'#bfd4de',.14)
 out+=line(`M${end} ${track}V${z}`,amber,.149)
 const bottom=G-.006
 out+=freightSideUnit(side.pickup,bottom,false)
 out+=freightHoistProfile(false,side.pickup,bottom-h)
 const stowed=trace([[root,z],fold,[park,z]])
 out+=`<g stroke-dasharray=".152 .114">${line(stowed,'#839dab',.067)}</g>`+dot(...fold,.082,ink,'#90acbb',.046)
 const extended=trace([[root,z],joint,[end,z]])
 out+=line(extended,ink,.208)+line(extended,amber,.11)
 for(const [u,v] of [[root,z],joint,[end,z]])out+=dot(u,v,.115,ink,amber,.057)
 // Lift to travelling height, run the trolley in, then land on the seats.
 const at=side.stations[2],travel=D-1.5*h-2*seat-carry,place=D-seat-h/2
 const travelPath=`M${side.pickup} ${bottom-h-.36}V${travel}H${at}V${place}l-.224 -.354m.224 .354l.224 -.354`
 out+=line(travelPath,ink,.154)+line(travelPath,aqua,.078)
 return out
}
// Heights in SVG increase downward. Each bogie rides its own tangent at
// the deck break, on the slope and at the toe. The forks remain level.
function sledWheelDepth(y){
 const r=s.freight.carrier.wheel,d=y-hingeStation(),D=-s.bayElevation
 const slope=Math.asin(rampDrop()/s.ramp[1]),R=s.rampCrest,q=R+r+.015,t=d+crestRun()
 if(t<=0)return D-r-.015
 if(t<q*Math.sin(slope))return D+R-Math.sqrt(q*q-t*t)
 const p=toePlate()
 return Math.min(-s.groundElevation-r,D+Math.tan(slope)*d-(r+.015)/Math.cos(slope),
  D+p.z+(d-p.x)*Math.tan(p.lay)-(r+.015-s.rampToe.face)/Math.cos(p.lay))
}
function poweredSled(at){
 const {carrier:{jacking,wheel,axles,stages}}=s.freight,base=-s.bayElevation-jacking
 let out=freightSideUnit(at,base,false)
 out+=roundBox(at-2.7375,base-.281,5.475,.276,.056,'#193245','#95b3c7',.041)
 out+=line(`M${at-2.545} ${base-.143}h5.09`,amber,.102)
 for(const axle of axles){
  const x=at+axle,z=sledWheelDepth(x)
  const travel=z+wheel-jacking-base
  for(let j=stages-1;j>=1;j--){
   const w=(.202-.037*j)*1.18,v=base+travel*j/(stages-1)
   out+=roundBox(x-w/2,v-.976,w,.985,.012,j===stages-1?'#9db9c6':'#527388','#a7c0cb',.023)
   out+=line(`M${x-w/2-.02} ${v-.046}h${w+.04}`,paper,.068)
  }
  out+=roundBox(x-.16,base-1.16,.32,.904,.026,'#172735','#8eadc2',.048)
  for(let k=0;k<4;k++)out+=line(`M${x-.064} ${base-.598-.062*k}h.128`,amber,.03)
  out+=line(`M${x-.198} ${z-.079}h.396`,'#8d9da5',.082)
  for(const t of [-1,1]){
   const u=x+.133*t
   out+=dot(u,z,wheel,ink,'#c6d8de',.028)+dot(u,z,wheel*.47,amber)
  }
 }
 return `<g class="powered-sled">${out}</g>`
}
function centreTransfer(){
 const {centre,box:[,l,h],seat,carry}=s.freight,at=centre.stations.at(-1)
 const A=hingeStation(),D=-s.bayElevation,G=-s.groundElevation,T=D-s.bayHeight
 const start=at-l/2-.16
 // The brow is fixed. Only the lower leaf folds to meet the apron.
 const [tail,brow,heel]=s.tailProfile.slice(-3)
 const stop=tail[0]
 let out=fillPath(trace([[A,T],heel,brow,tail,[stop,T]],true),'#1e3547')
 out+=fillPath(box(start,T,A-start,D-T),'#142b3d')
 out+=line(trace([[start,T],[A,T],heel,brow,tail]),'#a8c3d1',.107)
 out+=line(`M${start} ${D}H${A-crestRun()}M${start} ${G}H${stop}`,'#99aeba',.085)
 out+=line(rampSurface(),amber,.135)
 out+=dot(A,D,.138,ink,amber,.056)
 for(let j=0;j<12;j++){
  const t=(j+.5)/12
  out+=line(`M${A+t*rampRun()} ${D+t*rampDrop()}l-.076 .139`,'#bc9466',.072)
 }
 out+=line(`M${start} ${T+.16}H${A-.247}`,'#7c9aaf',.137)
 // C2M is the last pair. Hold the upper unit on the bridge until
 // the sled seats the lower unit and withdraws its two side frames.
 const upper=D-h-2*seat-carry
 out+=freightSideUnit(at,upper,true)+freightHoistProfile(true,at,upper-h)
 out+=groupAt(at,upper-h/2,1,roundBox(-.968,-.494,1.936,.988,.071,'#142b3d')+text(0,.217,'C2M',.69,paper))
 out+=poweredSled(A+2.10)
 const arrow=`M${A+1.27} ${D-s.freight.carrier.jacking-h/2}H${at-.76}l.354 -.207M${at-.76} ${D-s.freight.carrier.jacking-h/2}l.354 .207`
 out+=line(arrow,ink,.171)+line(arrow,aqua,.086)
 return out
}

function loadingSheet(rooms){
 const h=s.cargoHatches,opening=hatchOpening(hatchProgress)
 const {box:[,l,bh],side,centre,seat,tiers}=s.freight
 const k=16.15,X=x=>186+k*x,Y=y=>135+k*(y-s.bayStairs.fore)
 const D=-s.bayElevation,T=D-s.bayHeight,mid=(s.bayWidth/2+s.cargoEdge)/2
 let out=outlineGrid(k,186,Y(0),sheetViews.loading[3])
 out+=subTitle(23,99,'01    /    FULL STOWAGE','start')+font(345,100,'24 TEU',18,amber,'end',true,.72)
 const count=side.stations.length*tiers,pockets=2*side.stations.length+centre.lanes.length*centre.stations.length
 for(const [x,label] of [[-mid,'PORT  '+count],[0,'CENTRE   '+centre.lanes.length*centre.stations.length*tiers],[mid,'STBD  '+count]])
  out+=micro(X(x),123,label,aqua)
 out+='<clipPath id="berth"><rect x="23" y="133" width="326" height="413"/></clipPath><g clip-path="url(#berth)">'
 out+=groupAt(186,Y(0),k,planGeometry(rooms,['bay','ramp','cargoP','cargoS']))+'</g>'
 out+=micro(186,493,closed?'RAMP RAISED':'RAMP LOWERED',amber)
 out+=dimension(X(-s.ramp[0]/2),524,s.ramp[0]*k,s.ramp[0].toFixed(2)+' m clear',0,paper)
 out+=font(186,557,pockets+' pockets   /   4 locks each   /   '+tiers+' high',12.6,paper)
 out+=rule('M360 86V561M375 314H698M22 572H698')
 // These two sections are operating positions, independent of the
 // stowage plan and the live elevation below.
 out+=subTitle(375,99,'02    /    SIDE HOISTS','start')
 out+=micro(697,99,'PICKUP DRILL',muted,'end')
 const k1=14.85,X1=y=>379+(y-side.stations[1]+l/2)*k1
 out+=groupAt(X1(0),134-T*k1,k1,sidePickup())
 out+=micro(377,123,'P  /  S    INDEPENDENT',aqua,'start')
 const {park,fold}=freightStay(),reach=side.end-park
 out+=dimension(X1(park),125,reach*k1,reach.toFixed(2)+' m',0,amber,-6)
 out+=font(377,259,'Folding stays',12,amber,'start')
 out+=rule(`M456 255H${X1(fold[0])}V${134+k1*(fold[1]-T)+3}`,'#a28766',.95)
 out+=font(377,286,'Extend the rails with the hatch fully open.',12.4,paper,'start')
 out+=font(377,303,'Lock all four corners before lifting.',12.4,paper,'start')
 out+=subTitle(375,338,'03    /    POWERED SLED','start')
 out+=micro(697,338,'RAMP DRILL',muted,'end')
 const first=centre.stations.at(-1)-l/2,brow=s.tailProfile.at(-2)
 const k2=314/(s.tailProfile.at(-3)[0]-first),X2=y=>382+(y-first)*k2,Y2=z=>357+(z-T)*k2
 out+=groupAt(X2(0),Y2(0),k2,centreTransfer())
 out+=font(X2(brow[0]),380,'Fixed brow',12.1,paper)
 out+=rule(`M${X2(brow[0])} ${Y2(brow[1])}H673M${X2(rampEnd())} ${Y2(D)}H673`,'#708fa0',.95)
 out+=dimension(668,Y2(D),(D-brow[1])*k2,(D-brow[1]).toFixed(2)+' m',-90,paper)
 out+=font(377,501,'Lower leaf',12.1,amber,'start')
 out+=rule(`M443 497H${X2(hingeStation()+rampRun()*.55)}`,'#b58c5c',.95)
 out+=font(377,540,'Keep the load level on the ramp.',12.4,paper,'start')
 out+=font(377,557,'At C2M, sling the upper unit first.',12.4,paper,'start')
 out+=subTitle(23,595,'04    /    STERN ELEVATION','start')
 out+=micro(697,595,'CENTRE BULKHEAD CUT AWAY',muted,'end')
 const q=22.25,cy=705,deck=cy+D*q,head=cy+T*q,stack=tiers*(bh+seat)
 out+=groupAt(360,cy,q,aftElevation())
 for(const y of [head,deck])out+=rule(`M109 ${y}H152`,'#597589',.91)
 out+=dimension(111,deck,h.height*q,h.height.toFixed(2)+' m',-90,paper)
 for(const [y,value] of [[head,s.bayHeight+s.bayElevation],[deck,s.bayElevation],[cy-s.groundElevation*q,s.groundElevation]])
  out+=font(23,y+4,(value<0?'−':'+')+Math.abs(value).toFixed(2)+' m',12.2,muted,'start')
 for(const i of [-1,1]){
  const left=360+(i<0?-h.outer:h.inner)*q,width=h.outer-h.inner
  for(const x of [left,left+width*q])out+=rule(`M${x} ${deck+7}V795`,'#577488',.82)
  out+=dimension(left,795,width*q,width.toFixed(2)+' m',0,paper)
 }
 out+=micro(599,631,'ISO 20 FT',paper,'start')
 out+=font(599,653,'Stack '+stack.toFixed(3)+' m',12.2,muted,'start')
 for(const [j,label] of ['Lower tier','Upper tier'].entries()){
  const y=deck-(j+.5)*(bh+seat)*q,c=j?amber:aqua
  out+=rule(`M599 ${y}h16`,c,3)+font(622,y+4,label,12.1,paper,'start')
 }
 const angle=+(h.swing*hatchProgress).toFixed(1)
 const status=hatchProgress===1?'Hatches open '+angle+'°    /    '+opening.width.toFixed(2)+' m clear per side':
  hatchProgress===0?'Both freight hatches sealed':'Hatches in transit    /    '+angle+'°    /    '+(Math.floor(opening.width*1000)/1000).toFixed(3)+' m clear per side'
 out+=font(360,840,status,13.2,opening.margin>=0?aqua:paper)
 return out
}
