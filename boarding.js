// Forward boarding lock. t is the motion control, not a distance fraction.
// Door tracks and the travelling guides follow model/drop.py.
function liftPose(t){
 const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
 const closed=ease(0,.134),car=ease(.152,.812),exit=ease(.855,1)
 const {travel,baseClearance,stepHeight,stepProjection,keelDepth,collarSeat}=s.lift
 const down=car*travel,step=ease(.819,.949),stop=s.groundElevation+travel-down
 return {entry:1-closed,exit,car,down,step,guide:down/2,
  floor:.04-down,bottom:Math.min(-keelDepth,stop+baseClearance),sleeve:Math.max(0,down-keelDepth-collarSeat),tread:Math.min(-keelDepth+stepHeight-baseClearance,stop+stepHeight),projection:Math.max(0,stepProjection-.513*(1-step))}
}
function liftPlan(t,follow=false){
 const {radius:r,station:y}=s.lift,p=liftPose(t)
 const swept=(r,a,b)=>trace(Array.from({length:27},(_,j)=>{
  const angle=(a+(b-a)*j/26)*Math.PI/180
  return [Math.cos(angle)*r,Math.sin(angle)*r]
 }))
 let out=dot(0,0,1.786,'#0b1c2a','#9cbccc',.049)
 if(!follow){
  out+=line(swept(1.832,-68,60)+swept(1.832,120,248),'#517a8c',.059)
  for(const i of [-1,1]){
   const x=i*(.387+.773*p.entry)
   out+=roundBox(x-.382,1.733,.764,.136,.021,'#2e5367','#96b7cd',.029)
   out+=line(`M${x-i*.324} 1.744v.115`,amber,.052)
  }
 }
 let car=dot(0,0,r,'#214554','#a2c6cf',.035)+dot(0,0,1.265,'#112d36','#618998',.037)
 for(const i of [-1,1]){
  car+=`<g transform="scale(${i} 1)">`
  car+=line(swept(1.378,-62,62),'#537585',.234)+line(swept(1.255,-62,62),'#abced7',.034)
  car+=roundBox(1.507,-.178,.196,.356,.037,'#6c929e','#c2d8de')
  for(const dir of [-1,1]){
   const open=dir===1?p.entry:p.exit
   const a=61.58-open*29.4,b=89.96-open*29.4
   car+=`<g transform="scale(1 ${dir})">`
   car+=line(swept(1.378,a,b),'#061827',.151)+line(swept(1.378,a,b),open>.99?aqua:amber,.092)
   for(let j=0;j<4;j++)car+=line(swept(1.115,19+j*9,25+j*9),'#678b9a',.036)
   car+='</g>'
  }
  car+=line(`M.393 -1.099V1.099M.971 -.209v.418`,'#426775',.034)
  car+='</g>'
 }
 if(p.projection>0){
  const n=-r-p.projection,l=Math.min(.105,p.projection)
  car+=fillPath(trace([[-.578,-r+.02],[-.578,n+l],[-.49,n+l*.32],[-.36,n],[.36,n],[.49,n+l*.32],[.578,n+l],[.578,-r+.02]],true),'#71563d',amber,.036)
  for(let j=.077;j<p.projection-.014;j+=.051)car+=line(`M-.445 ${n+j}h.89`,'#d1ad85',.016)
 }
 car+=line('M0 .56V-.59l-.19 .196M0 -.59l.19 .196',aqua,.054)
 
 out+=!follow&&p.car>.18?`<g opacity=".5">${car}</g>`+line('M0 -.71V.71l-.37 -.37M0 .71l.37 -.37',amber,.11):car
 return groupAt(0,y,1,out)
}
// A true transverse elevation (looking aft) or a centreline side projection.
// The boarding sole sits above the apron. The sliding step faces the bow.
function liftSection(t,front){
 const p=liftPose(t),{radius:r,cabinHeight:h,clearDoor:w}=s.lift
 const rim=front?1.788:1.772
 let out=fillPath(`M${-rim} 1.376V-2.49H${rim}V1.376`,'#0e2330','#547988',.04)
 out+=line('M-1.82 -2.494H1.82','#91adbb',.079)
 for(const i of [-1,1]){
  out+=`<g transform="scale(${i} 1)">`
  out+=roundBox(rim,-2.49,.083,3.904,.013,'#304d62','#7196ac')
  out+=roundBox(rim-.025,1.098,.169,.322,.032,'#496577','#91aebe')
  out+=line(`M${rim-.027} 1.403h.198`,amber,.066)
  if(front){
   out+=roundBox(1.633,-2.404,.111,3.748,.012,'#243d4f','#b1c7ce')
   out+=roundBox(1.561,-2.417+p.guide,.141,3.104,.014,'#39556a','#a9bfc9')
   for(const z of [-.539,.137,1.487,2.258])
    out+=roundBox(1.54,p.guide-z-.061,.181,.122,.013,'#688ca3','#9eb7bf',.018)
   out+=roundBox(1.507,p.down-2.389,.108,2.41,.037,'#4f758d','#a2b7c2')
  }else{
   out+=roundBox(.315,-2.404,.124,3.748,.012,'#304858','#6e94a5',.028)
   out+=roundBox(.1775,-2.417+p.guide,.121,3.104,.014,'#48677a','#acc7cf',.028)
   for(const z of [-.539,.137,1.487,2.258])
    out+=roundBox(.169,p.guide-z-.081,.143,.162,.016,'#6c90a4','#a4c5ce',.023)
  }
  out+='</g>'
 }
 if(!front){
  out+=roundBox(1.725,-2.197,.094,2.197*(1-p.entry),.012,'#31546b',p.entry===1?'none':amber,.04)
  out+=line('M1.724 -2.18V-2.443M1.724 .066v.224','#8cabbe',.066)
 }
 let cabin=roundBox(-r,-h,2*r,h+.055,.103,'#214757','#b2d4db',.049)
 cabin+=roundBox(-r,-h,2*r,.236,.046,'#314e60','#9cbacc',.033)
 cabin+=roundBox(-r,-.04,2*r,.095,.036,'#4f7a84',aqua,.032)
 cabin+=line('M-1.354 -2.249H1.354M-1.382 .025H1.382','#9bd4d3',.032)
 if(front){
  cabin+=roundBox(-w/2-.064,-2.186,w+.128,2.144,.043,ink,'#a4bbbe',.031)
  for(const i of [-1,1]){
   const part=w/2*(1-p.exit)
   cabin+=`<g transform="scale(${i} 1)">`
   if(part>.001)cabin+=roundBox(w/2-part,-2.151,part,2.091,.02,'#365768','#91abbb',.028)
   cabin+=line(`M${w/2-part} -2.113V-.089`,p.exit>.99?aqua:amber,.029)
   cabin+=roundBox(.781,-2.081,.49,1.918,.069,'#2d5163','#678b9a',.031)
   for(const x of [.827,1.04,1.227])cabin+=line(`M${x} -1.927V-.285`,'#718998',.021)
   cabin+=line('M.812 -1.867h.401',amber,.061)+'</g>'
  }
  if(p.projection>0)cabin+=roundBox(-.578,.121,1.156,.045,.011,amber)
 }else{
  cabin+=roundBox(-1.251,-2.198,2.502,2.154,.031,'#112f3b','#5e8698',.028)
  cabin+=line('M-.302 -2.16h.604M-.8 -.093H.8','#b3dedb',.048)
  for(const i of [-1,1]){
   const opening=i<0?p.exit:p.entry
   if(opening<1)cabin+=line(`M${i*1.366} -2.144V-.057`,amber,.084)
  }
  cabin+=roundBox(-.201,-1.818,.402,1.261,.057,'#233e50','#88aab8',.028)
  cabin+=line('M-.131 -1.601h.262M-.131 -1.49h.262',aqua,.061)
  if(p.projection>0)cabin+=roundBox(-r-p.projection,.12,p.projection+.03,.047,.009,amber)
 }
 out+=groupAt(0,p.down,1,cabin)
 // The base stays in the skin until the cabin engages it. The two roof
 // sleeves telescope only as the top of the cabin clears the fixed seat.
 const keel=s.lift.keelDepth
 out+=roundBox(-1.52,-p.bottom-.081,3.04,.081,.014,'#436078',aqua,.023)
 for(const i of [-1,1]){
  out+='<g transform="scale('+i+' 1)">'
  if(front)out+=roundBox(1.508,-p.bottom-.05,.192,.05,.006,'#527185',aqua,.018)
  for(const [radius,end,colour] of [[1.72,keel+p.sleeve,'#48657a'],[1.757,keel+p.sleeve/2,'#324e62']]){
   out+=roundBox(radius-.026,end-s.lift.sleeveLength,.043,s.lift.sleeveLength,.006,colour,'#a6c7cb',.013)
   out+=rule('M'+(radius-.03)+' '+end+'h.049',amber,.024)
  }
  out+=roundBox(1.541,keel+p.sleeve-.055,.187,.055,.007,'#587687','#b4d2da',.014)+'</g>'
 }
 if(front&&p.sleeve>.001){
  for(const [y,radius,shade] of [[keel,1.757,'#2b4456'],[keel+p.sleeve/2,1.72,'#39576b']]){
   out+=roundBox(-radius,y,2*radius,p.sleeve/2,.011,shade,'#94b6c3',.025)
   if(p.sleeve>.27)for(let j=-3;j<=3;j++)out+=line('M'+j*.44+' '+(y+.036)+'v'+(p.sleeve/2-.072),'#7391a4',.02)
  }
  out+=line('M-1.724 '+(keel+p.sleeve)+'h3.448',amber,.035)
 }
 return out
}
function boardingSheet(){
 const t=liftProgress,p=liftPose(t),r=s.lift.radius,k=56,origin=284,x0=188,ground=origin-s.groundElevation*k
 const stage=p.entry>.999?'At crew deck':p.entry>0?'Sealing':p.car<1?'In transit':p.exit<1?'Opening':'At ground stop'
 let out=outlineGrid(k,x0,origin,sheetViews.lift[3])
 out+=subTitle(23,100,'01    /    FORE ELEVATION','start')
 out+=subTitle(696,100,'02    /    CABIN PLAN','end')
 out+=rule('M375 90V593M390 375H697M23 603H697',edge)
 out+=roomGroup('lock',groupAt(x0,origin,k,liftSection(t,true)))
 out+=rule(`M23 ${ground}H355`,muted,1.1)
 for(let j=0;j<32;j++)out+=rule(`M${26+j*10} ${ground+1}l-6 5`,edge,.75)
 out+=rule(`M29 ${origin}H82M294 ${origin}H308`,aqua,1.8)
 out+=dimension(43,origin+s.lift.travel*k,s.lift.travel*k,s.lift.travel.toFixed(2)+' m travel',-90,aqua)
 out+=dimension(x0-r*k,origin-2.78*k,2*r*k,'Ø '+(2*r).toFixed(2)+' m')
 out+=dimension(321,origin+p.down*k,s.lift.cabinHeight*k,s.lift.cabinHeight.toFixed(2)+' m cabin',-90,paper,16)
 out+=font(25,origin-12,'0.00 m',12,aqua,'start')
 out+=font(23,ground+24,'−5.00 m    /    Apron',12,muted,'start')
 out+=font(352,ground+24,stage,12,amber,'end',true)
 if(p.car>.9)out+=font(x0,origin+28,'SEALED GATE',11.1,muted,'middle',true,1)
 out+=roomGroup('lock',groupAt(540,235-s.lift.station*49.5,49.5,liftPlan(t,true)))
 out+=font(540,123,'Forward exit',12.6,p.exit>.98?aqua:muted,'middle',true)
 out+=font(540,358,'Crew entrance',12.6,p.entry>.98?aqua:muted,'middle',true)
 out+=font(540,341,s.lift.clearDoor.toFixed(2)+' m clear',11.2,paper)
 out+=subTitle(696,399,'03    /    GROUND STOP','end')
 // Enlarged sill at the design stop. Ground is a datum, not the car floor.
 const z=liftPose(1),g=535,q=179,X=537,Y=v=>g-(v-s.groundElevation)*q
 out+=rule(`M394 ${g}H696`,muted,1.15)
 out+=fillPath(`M${X} 423H694V${Y(z.bottom)}H${X}Z`,'#1d3949')
 out+=fillPath(box(X,Y(z.floor),157,Y(z.bottom)-Y(z.floor)),'#3b6172','#8db6c4',1)
 out+=rule(`M${X} ${Y(z.floor)}H695`,aqua,2.5)
 out+=fillPath(box(X-z.projection*q,Y(z.tread),z.projection*q+43,.047*q),'#b47641',amber,1.3)
 out+=rule(`M${X} 420V${Y(z.floor)}`,'#a9c6d2',3)
 const elevation=h=>(h<0?'−':'+')+Math.abs(h).toFixed(2)+' m'
 out+=dimension(X-z.projection*q,450,z.projection*q,z.projection.toFixed(2)+' m',0,amber)
 out+=rule(`M${X-z.projection*q} 452V${Y(z.tread)-4}`,amber,.75)
 out+=font(690,457,'Floor   '+elevation(z.floor),12.3,paper,'end')
 out+=font(392,492,'Step   +'+Math.round(s.lift.stepHeight*100)+' cm',11.7,amber,'start')
 out+=rule(`M639 ${Y(z.bottom)}V535m-5 0h10m-10 ${Y(z.bottom)-g}h10`,aqua,1.2)
 out+=font(542,558,'Underside   '+elevation(z.bottom)+'    /    '+Math.round(s.lift.baseClearance*100)+' cm above apron',12.6,paper)
 out+=font(542,577,'Step slides '+Math.round(z.projection*100)+' cm towards the bow',11.9,muted)
 out+=subTitle(24,629,'BOARDING SEQUENCE','start')+font(695,629,'Cabin floor    '+elevation(p.floor),13,aqua,'end',true)
 const progress=[['01','Seal deck gate',.134],['02','Lower cabin',.812],['03','Extend step',.949],['04','Open exit',1]]
 for(const [j,[number,title,end]] of progress.entries()){
  const x=24+j*171,c=t>=end?aqua:t>=(progress[j-1]?.[2]||0)?amber:muted
  out+=rule(`M${x} 653h157`,c,1.8)
  out+=micro(x,675,number,c,'start')+font(x+25,675,title,12.7,paper,'start',true)
 }
 out+=font(24,713,'The base seats flush with the hull. Two overlapping sleeves shield the guides below the nose.',13,paper,'start')
 out+=font(24,735,'Curved leaves retract into the cylinder walls. The two entrances open at opposite stops.',12.5,muted,'start')
 return out
}
