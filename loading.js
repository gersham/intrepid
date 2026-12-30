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
 return {x,y,lip,rotate,angle,body,arm:[rotate(outer-.42,lip+.032),rotate(x-.03,y-.02)]}
}
// The frame leans aft as it rises. The most obstructing point can be at
// either end of that rake, so use the projected envelope, including the arms.
function hatchOpening(t){
 const {sill,height,inner,outer}=s.cargoHatches
 const points=[]
 for(const z of [sill+.10,sill+height-.035])points.push(...hatchPose(t,z).body)
 for(const z of [-2.02,-.85,.32])points.push(...hatchPose(t,z).arm)
 const edge=Math.min(...points.map(([x])=>x))
 return {margin:edge-outer,width:Math.max(0,Math.min(outer,edge)-inner)}
}
function cargoLeaves(){
 const {inner,outer,station:Y,face}=s.cargoHatches,p=hatchPose(hatchProgress)
 const clear=hatchOpening(hatchProgress).margin>=0
 const arc=trace(Array.from({length:41},(_,j)=>hatchPose(j/40).body[5]))
 let out=''
 for(const i of [-1,1]){
  let side=`<g transform="scale(${i} 1)">`
  side+=fillPath(`M${inner} ${Y-.131}H${outer}V${face-.169}H${inner}Z`,'#182f41')
  for(const x of [inner,outer])side+=line(`M${x} ${Y-.026}V${face-.09}`,'#a6b9c8',.077)
  for(let j=0;j<4;j++)side+=line(`M${inner+.109} ${Y+.17+j*.13}h${outer-inner-.218}`,'#527489',.045)
  side+=line(`M${inner} ${Y}H${outer}`,aqua,.061)
  side+=`<g stroke-dasharray=".117 .116">${line(arc,'#cc9456',.045)}</g>`
  if(clear){
   const x=(inner+outer)/2
   side+='<g class="clear-freight-route">'+line(`M${x} ${face+1.193}V${Y+.764}l-.218 .29m.218 -.29l.218 .29`,aqua,.072)+'</g>'
  }
  side+=fillPath(trace(p.body,true),'#8c5c39',amber,.047)
  side+=line(trace(p.arm),'#d7be8f',.105)
  side+=dot(p.x,p.y,.119,'#162737',amber,.046)
  side+=dot(p.x,p.y,.038,amber)
  const c=p.rotate(inner+.363,p.lip-.183),e=p.rotate(outer-.415,p.lip-.183)
  side+=line(trace([c,e]),'#442f26',.049)
  out+=roomGroup(i<0?'cargoP':'cargoS',side+'</g>')
 }
 return out
}
// Rear elevation, looking forward. The change in apparent leaf width is
// computed from the same hinge transform as the plan, including the rake.
function aftElevation(){
 const {inner,outer,height,sill,pivot}=s.cargoHatches,clear=-sill,T=clear-height
 const [width]=s.ramp,edge=width/2,ram=rampActuator(closed),web=ram.pin+.453
 let out=fillPath(`M-7.789 -1.653L-6.887 -2.526H6.887L7.789 -1.653V2.433L7.448 2.798H${web}V1H${-web}V2.798H-7.448L-7.789 2.433Z`,'#233a4c','#9eb9c8',.055)
 out+=fillPath(box(-edge,-1,width,clear+1),'#101e2a','#a5b9c9',.057)
 for(const i of [-1,1]){
  out+=`<g transform="scale(${i} 1)">`
  out+=roundBox(inner-.135,T-.098,outer-inner+.27,height+.163,.127,'#122532','#b6cad2',.043)
  out+=fillPath(box(inner,T,outer-inner,height),'#102131',aqua,.046)
  out+=line(`M${inner} ${clear}H${outer}`,amber,.094)
  for(const x of [5.04,5.529,6.533,7.02])out+=line(`M${x} ${clear-.067}l${(6.03-x)*.228} -.667`,'#54718a',.031)
  for(let k=0;k<6;k++)out+=line(`M${inner+.255} ${T+.36+k*.195}h1.89`,'#224452',.067)
  out+=line(`M${inner} -1.719H${outer}`,aqua,.071)
  out+=roundBox(web-.026,-1.419,inner-web-.171,3.663,.104,'#172a3b','#5c798d',.039)
  out+=roundBox(web+.056,-1.137,.359,.127,.036,'#f09766')
  for(let k=0;k<8;k++)out+=line(`M${web+.084} ${.54+k*.127}h.304`,'#678ba2',.051)
  out+=line(`M${edge} ${ram.shoe[1]}H${ram.pin}`,'#688290',.215)
  out+=drawRam([ram.pin,ram.head[1]],[ram.pin,ram.shoe[1]])
  const top=hatchPose(hatchProgress,-T-.035),low=hatchPose(hatchProgress,sill+.10)
  const [x1,x2]=[top,low].map(p=>p.body.map(([x])=>x))
  out+=fillPath(trace([[Math.min(...x1),T],[Math.max(...x1),T],[Math.max(...x2),clear],[Math.min(...x2),clear]],true),'#774e39',amber,.049)
  for(const z of [-2.02,-.85,.32]){
   const at=hatchPose(hatchProgress,z).arm[0][0]
   out+=line(`M${at} ${-z}H${pivot[0]}`,'#bd9364',.089)
   out+=roundBox(pivot[0]-.08,-z-.189,.16,.378,.029,'#374c5c','#c3cbd2',.026)
  }
  if(hatchProgress<.75){
   const a=Math.min(...x1),b=Math.max(...x1),w=b-a
   for(let k=0;k<3;k++)out+=roundBox(a+.137,T+.193+k*.973,w-.272,.794,.059,'#644535','#bf8d60',.027)
   out+=line(`M${a+.204} ${T+.364}v2.531`,amber,.058)
  }
  out+='</g>'
  out+=text(i*(inner+outer)/2,-1.194,i===1?'STBD':'PORT',.316,paper)
 }
 out+=line(`M${-edge} ${clear}H${edge}`,amber,.115)
 const z=closed?-1:5,L=Math.abs(z-clear)
 // From astern the outer seal covers the recessed rams when raised.
 if(closed){
  const half=s.rampSkinWidth/2
  out+=fillPath(box(-half,z,2*half,L),'#1d3646',aqua,.086)
  for(const i of [-1,1]){
   out+=line(`M${i*(half-.118)} ${z+.102}v${L-.204}`,'#7899a9',.065)
   for(let j=0;j<4;j++)out+=roundBox(i*(half+edge)*.5-.165,z+.17+j*L/4,.33,L/4-.34,.034,'#375566')
  }
 }
 out+=fillPath(box(-edge,Math.min(z,clear),width,L),'#31475b','#efb076',.071)
 for(let j=0;j<12;j++)out+=line(`M${-edge+.091} ${Math.min(z,clear)+L*(j+.5)/12}h${width-.182}`,'#7994a3',.035)
 for(const i of [-1,1])out+=line(`M${i*(edge-.117)} 2.48V${z}`,amber,.068)
 out+=line('M-8.71 5H8.71','#8ba9b6',.044)
 return out
}
function loadingSheet(rooms){
 const h=s.cargoHatches,p=hatchPose(hatchProgress),k=34.2,X=x=>360+k*x,Y=y=>148+k*(y-72.43)
 let out=outlineGrid(k,360,Y(0),sheetViews.loading[3])
 out+=subTitle(23,100,'01    /    HATCH SWEEP','start')
 out+=micro(697,100,'OPENING    /    '+fixed(p.angle,1)+'°',amber,'end')
 out+=`<clipPath id="berth"><rect x="29" y="143" width="662" height="327"/></clipPath><g clip-path="url(#berth)">`
 out+=groupAt(360,Y(0),k,planGeometry(rooms,['bay','ramp','cargoP','cargoS']))+'</g>'
 for(const i of [-1,1]){
  out+=subTitle(X(6.045*i),131,i>0?'STBD':'PORT')
  out+=roundBox(X(i*6.03)-37,Y(75.29)-18,74,24,4,ink,edge,.83)
  out+=dimension(X(i*6.03-1.2),Y(75.29)+6,2.4*k,'2.40 m',0,paper,-7)
 }
 out+=font(360,130,'2 vacant loading positions per hold',12.5,muted)
 out+=font(360,Y(73.14),'VEHICLE BAY',13,paper,'middle',true,.9)
 out+=font(360,Y(74.51),'Ramp hinge    /    STA 75.00',12.2,amber)
 out+=leader(X(-p.x),Y(p.y),54,Y(p.y)-5,'Pin','',amber,'end',36)
 out+=leader(X(7.174),Y(h.station),654,Y(h.station)-8,'Sill','',aqua,'start',45)
 out+=font(360,474,'Offset hinges    /    ±'+fixed(p.x)+' m at station '+p.y.toFixed(2),12.3,muted)
 out+=rule('M22 492H698')+subTitle(23,519,'02    /    STERN ELEVATION','start')
 out+=micro(696,519,'RAMP    /    '+(closed?'RAISED':'LOWERED'),aqua,'end')
 const q=34.6,cy=637
 out+=groupAt(360,cy,q,aftElevation())
 out+=dimension(43,cy-h.sill*q,h.height*q,'3.20 m',-90,paper)
 out+=dimension(360-s.ramp[0]*q/2,cy-1.454*q,s.ramp[0]*q,fixed(s.ramp[0])+' m clear ramp',0,glass)
 const opening=hatchOpening(hatchProgress)
 const status=hatchProgress===1?'Hatches open 100°    /    2.40 m clear on each side':hatchProgress===0?'Both freight hatches sealed':'Hatches in transit    /    '+fixed(p.angle,1)+'°    /    '+(Math.floor(opening.width*1000)/1000).toFixed(3)+' m clear per side'
 out+=font(360,840,status,13,opening.margin>=0?aqua:paper)
 return out
}
