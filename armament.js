// Locations are in ship space. The magazine and its doors belong to the dorsal layer.
// The external armour sits around the narrower optical bed in the room table.
// Offsets in metres from the beam axis, measured from the fitted tip casing.
function beamCase(side){
 const {offset,front}=s.tip
 return trace([[-1.020,.328],[-1.091,6.811],[-.862,10.064],[1.426,10.094],[1.953,6.720],
  [1.955,4.518],[1.166,.322],[.465,-.680],[-.581,-.620]].map(([x,y])=>[side*(offset+x),front+y]),true)
}
function beamDetail(side){
 const t=s.tip.offset*side,f=s.tip.front
 let d=box(t-.79,f,1.58,.56)+box(t-.64,f+1.34,1.28,2.47)+box(t-.76,f+4.08,1.52,4.97)
 for(let j=0;j<6;j++)d+=box(t-.48,f+1.64+.341*j,.96,.132)
 for(const i of [-1,1])d+='M'+(t+.51*i)+' '+(f+4.56)+'v3.83'
 return line(d,'#ff9276',.082)+line('M'+(t-.47)+' '+(f-.047)+'h.94','#ffcc87',.15)
}
function magazineProfile(){
 return missionPacks().map(packProfile).join('')
}
function packProfile(m){
 const l=m.station-m.length/2
 const fill=(d,c,a='#ffd090',w=.034)=>'<path d="'+d+'" fill="'+c+'" stroke="'+a+'" stroke-width="'+w+'"/>'
 let p=fill(box(l,-m.roof,m.length,m.roof-m.base),'#1f2431','#ffbd68',.063)
 if(m.type==='survey'){
  // One cold telescope barrel beneath the flush pressure lid.
  const y=m.station-.33
  p+=fill(box(l+.03,-m.roof-.403,m.length-.06,.3),'#37677a','#9fe0ea')
  p+=fill(box(y-.95,-m.roof+.03,1.9,1.5),'#29485a','#9fe0ea')+fill(box(y-.5,-m.base-.72,1,.6),'#1a3040','#9fe0ea')
  p+=fill(box(m.station+1.2,-m.roof+.12,.95,.9),'#29485a','#9fe0ea')
  return '<g data-id="'+m.key+'" class="room">'+p+'</g>'
 }
 for(const j of [-1,1]){
  const y=m.station+j*m.doorSpan[1]*.5
  if(detail!=='arms'||!lidsOpen)p+=fill(box(y-m.doorSpan[1]/2+.022,-m.roof-.403,m.doorSpan[1]-.044,.274),'#b77146')
  const z=m.station+j*(m.length/2+.034)
  p+=fill(box(z-.14,-m.roof-.231,.28,.242),'#864b31')
  const n=Math.sqrt(m.perDoor)
  for(let k=0;k<n;k++){
   const c=y+(k-(n-1)/2)*m.pitch[1],z=-(m.base+.318)
   p+=fill(box(c-.252,-m.roof+.057,.504,m.roof-m.base-.163),'#0e171e','#74909e')
   p+=fill('M'+(c-.152)+' '+z+'h.304v-'+(m.missileLength-.32)+'l-.152 -.32l-.152 .32Z','#bf8250')
   p+=line('M'+(c-.16)+' '+(z-.38)+'h.32M'+(c-.16)+' '+(z-1.396)+'h.32','#63453d',.068)
  }
 }
 return '<g data-id="'+m.key+'" class="room">'+p+'</g>'
}
// Main shutter, spectrometer and guide windows on the sensor lid, bow up.
function surveyPlan(cx,cy,k){
 const g=1.27*k,m=selectedMagazine()
 return roundBox(cx-m.width*k/2+4,cy-m.length*k/2+3,m.width*k-8,m.length*k-6,6,'#254355','#9fe0ea',1.5)
  +dot(cx-.335*g,cy-.26*g,.98*g,'#0a171f','#9fe0ea',2)+dot(cx-.335*g,cy-.26*g,.74*g,'#18394b','#66a9bd',1.2)
  +dot(cx-.335*g,cy-.26*g,.24*g,'#0a171f','#9fe0ea',1)
  +dot(cx+1.337*g,cy-.296*g,.3*g,'#0a171f','#9fe0ea',1.4)+dot(cx+1.278*g,cy+1.41*g,.25*g,'#0a171f','#9fe0ea',1.4)
}
function armament(){
 const m=selectedMagazine(),packs=missionPacks(),total=packs.filter(u=>u.type==='missiles').length*m.doors
 let out=subTitle(360,30,total*m.perDoor+' CELLS     /     '+total+' INDEPENDENT COVERS     /     '+m.missileLength+' m ROUNDS')
 for(const [i,unit] of packs.entries()){
  const k=compact?233/m.length:37,cx=compact?360:135+225*i,cy=207
  out+=subTitle(cx,68,'BAY '+unit.id+'    /    STA '+unit.station.toFixed(2),'middle',paper)
  const col=active(unit.key)?amber:'#7797aa'
  let body=roundBox(cx-m.width*k/2-5,cy-m.length*k/2-4,m.width*k+10,m.length*k+8,7,'#19303f',col,1.7)
  if(unit.type==='survey')body+=surveyPlan(cx,cy,k)
  else for(const row of [-1,1])for(const side of [-1,1]){
   const n=1+4*i+(side>0?1:0)+(row>0?2:0),w=m.doorSpan[0]*k,d=m.doorSpan[1]*k
   const x=cx+side*w/2,y=cy+row*d/2
   let bay=roundBox(-w/2+3,-d/2+2,w-6,d-4,4,'#091723','#6f8594',1)
   const count=Math.sqrt(m.perDoor)
   for(let p=0;p<count;p++)for(let j=0;j<count;j++){
    const a=(p-(count-1)/2)*k*m.pitch[0],b=(j-(count-1)/2)*k*m.pitch[1]
    bay+=dot(a,b,.251*k,'#0a171f','#91adbb',1.7)+dot(a,b,.18*k,'#6e4931',amber,1)
    bay+=dot(a,b,.078*k,'#d49759','#ffe2bc',1)
   }
   if(!lidsOpen){
    bay+=roundBox(-w/2+3,-d/2+2,w-6,d-4,4,'#254355','#8ea9bb',1.5)
    bay+=roundBox(-w/2+9,-d/2+10,w-18,d-20,4,'#1a3445','#547388',1)
    bay+=font(0,4,String(n).padStart(2,'0'),26,paper)+font(0,23,m.perDoor+' CELLS',10,amber)
   }
   const hinge=side*(w*.5+1)
   bay+=line('M'+hinge+' -35v18M'+hinge+' 17v18',amber,4.6)
   if(lidsOpen){
    bay+=roundBox(hinge+(side>0?6:-16),-d/2+5,10,d-10,2,'#5f4937',amber,1.4)
    out+=font(x,cy+row*(m.length*k/2+13)+4,String(n).padStart(2,'0'),11,amber)
   }
   body+=groupAt(x,y,1,bay)
  }
  out+=roomGroup(unit.key,body)
  out+=font(cx,355,(unit.type==='survey'?'Sensors · ':'')+(unit.host==='eng'?'Above engineering':'Above the vehicle bay'),13,paper)
 }
 out+=font(360,385,(lidsOpen?'Covers open':'Covers closed')+'    /    '+m.width.toFixed(2)+' × '+m.length.toFixed(2)+' m per pack',13,muted)
 const end=s.stations.at(-1),start=54
 out+=rule('M24 408H696')+subTitle(360,435,'LONGITUDINAL SECTION     /     STATIONS '+start+'–'+end)
 const k=510/(end-start),base=642,X=u=>105+(u-start)*k,Y=z=>base-z*k
 let cut=fillPath(trace([[start,0],[start,-deckAt(start)],...freightCrown().slice(1),[end,0]],true),'#172939','#7595a6',.051)
 cut+=fillPath(box(54.8,-s.crewHeight,4.8,s.crewHeight),'#163b41',aqua,.053)
 cut+=fillPath(box(54,-5.5,.8,5.5),'#364557','#60778b',.07)
 const lid=s.bayHeight+s.bayElevation
 cut+=fillPath(box(59.6,-lid,end-59.6,lid),'#1c3446','#7393ab',.055)
 cut+=rule('M59.6 -2.018V-.804',glass,.154)+rule('M54.8 -2.66H59.6V-'+(lid+.16)+'H'+end,'#a3b6c7',.039)
 cut+=magazineProfile()
 out+=groupAt(X(0),base,k,cut)
 out+=font(X(57.2),618,'Engineering',13,aqua)+font(X((end+59.6)/2),618,'Vehicle bay',14,paper)
 for(const u of packs)out+=micro(X(u.station),Y(u.roof)-28,'PACK '+u.id,amber)
 for(const [x,top,bottom,label,sub] of [[92,packs[0].roof,packs[0].base,(m.roof-m.base).toFixed(2)+' m','Bay depth'],[628,packs.at(-1).base+.318+m.missileLength,packs.at(-1).base+.318,m.missileLength.toFixed(2)+' m','Round length']]){
  out+=rule('M'+(x-6)+' '+Y(top)+'h12m-6 0V'+Y(bottom)+'m-6 0h12',amber,1.2)
  out+=font(x<360?47:673,Y((top+bottom)/2)-3,label,16,amber)+font(x<360?47:673,Y((top+bottom)/2)+16,sub,11,muted)
 }
 out+=font(360,695,'A · '+(packs[0].base-s.crewHeight).toFixed(2)+' m above the deckhead    /    Covers flush with reactor deck',13,muted)
 return out
}

// The plate uses assembled physical stations, projected at a common scale.
function missionPlate(){
 const {orbital:o,atmospheric:q,sentries:u,overhauls:ports}=s
 const ink='#0b1926',plate='#223c50',sea='#7fe6cf',blue='#84cbf4'
 const rect=(x,y,w,h,c,r=.11)=>roundBox(x-w/2,y-h/2,w,h,r,ink,c,.118)
 const k=7.55,X=193,Y=v=>144+v*k
 let out=subTitle(24,102,'01    /    ROOF PLAN','start')+micro(357,102,'FORE ↑',aqua,'end')
 let body=fillPath(hull(),plate,'#698c9f',.153)
 body+=fillPath(layout().find(r=>r.id==='dome').path,'#215164','#91d8e2',.127)
 for(const i of [-1,1]){
  body+=fillPath(torchPlan(i).path,'#102539','#6390a6',.104)
  body+=fillPath(beamCase(i),'#1d303c','#9ab7c4',.097)
  body+=rule('M'+(i*3.8)+' 34.08V55.4L'+(i*3.1)+' 60V74.1','#5c8092',.09)
  body+=rect(i*u.offset,u.upper,u.width,u.length,amber)
  body+='<g stroke-dasharray=".46 .24">'+rect(i*u.offset,u.lower,u.width,u.length,'#9fb0bf')+'</g>'
 }
 for(const d of ports)body+=rect(d.x,d.station,d.width,d.length,blue)
 body+=dot(0,s.crossroads.rescue,.68,ink,blue,.14)
 body+=rect(0,q.station,q.width,q.length,sea)
 for(const m of missionPacks()){
  body+=roomGroup(m.key,rect(0,m.station,m.width,m.length,amber))
  body+=rule('M0 '+(m.station-m.length/2)+'v'+m.length+'M'+(-m.width/2)+' '+m.station+'h'+m.width,amber,.105)
 }
 for(const side of [-1,1]){
  const bank=probePlan(side)
  body+=roomGroup(bank.id,fillPath(bank.path,'#214750',sea,.104)+probeDoors(bank))
  for(const v of [o.stations[0],o.stations[2]]){
   const x=side*(beam(v)+1.76)
   body+=rule('M'+x+' '+v+'h'+(side*2.47)+'l'+(-side*.67)+' -.55m0 1.1l'+(side*.67)+' -.55',sea,.164)
  }
 }
 out+=groupAt(X,Y(0),k,body)
 out+=rule('M382 87V889M400 363H696M400 631H696')
 for(const [v,dx,dy,title,sgn,col] of [
  [q.station,0,0,'Quadcopters',-1,sea],[s.crossroads.rescue,0,0,'Roof lift',1,blue],
  [ports[0].station,0,-12,'Jump drive',-1,blue],[ports[2].station,ports[2].x,-11,'Reactors',1,blue],
  ...s.missionBays.map((b,i)=>[b.station,-2,[-55,93,88][i],'Bay '+b.id,-1,amber]),
  [o.stations[1],probePlan(1).center[0],-13,'Bow hatches',1,sea],[u.upper,u.offset,-67,'Wing posts',1,amber]
 ]){
  const a=X+dx*k,b=Y(v),c=X+sgn*133,end=c+sgn*31
  out+=rule('M'+a+' '+b+'L'+c+' '+(b+dy)+'H'+end,col,.97)+dot(a,b,2.76,col)
  out+=font(end,b+dy-6,title,12,col,sgn<0?'start':'end',true)
  out+=micro(end,b+dy+14,v.toFixed(v===s.crossroads.rescue?3:2),paper,sgn<0?'start':'end')
 }
 out+=scaleBar(40,855,k,20)
 out+=subTitle(402,102,'02    /    ATMOSPHERIC SCOUTS','start')
 out+=roundBox(422,129,q.width*50,q.length*50,8,ink,sea,1.5)
 for(let i=0;i<q.rows;i++)for(let j=0;j<q.columns;j++){
  const x=422+q.width*25+(j-.5)*q.pitch*50,y=129+q.length*25+(i-1.5)*q.pitch*50
  out+='<g class="quad-unit">'+rule('M'+(x-11)+' '+(y-11)+'l22 22m0 -22l-22 22','#d6b575',4)
  for(const a of [-10,10])for(const b of [-10,10]){
   out+=dot(x+a,y+b,8.2,'#273c47','#97bac7',1.25)+dot(x+a,y+b,2,sea)
   out+=rule('M'+(x+a-4)+' '+(y+b-4)+'l8 8','#83b7c2',.9)
  }
  out+=dot(x,y,4.1,amber)+'</g>'
 }
 out+=font(541,155,'8 craft',19,paper,'start',true)+font(541,178,'One flush hatch',13,sea,'start')
 out+=micro(541,220,'FOREDECK',muted,'start')+font(541,242,'Two abreast',14,paper,'start')
 out+=font(541,263,'Four rows deep',14,paper,'start')
 out+=font(541,307,q.width.toFixed(2)+' × '+q.length.toFixed(2)+' m',13,muted,'start')
 out+=subTitle(402,394,'03    /    ORBITAL SCOUTS','start')
 for(const [j,y] of o.stations.entries())for(let i=0;i<2;i++){
  const x=449+63*i,v=445+j*58
  out+='<g class="probe-unit">'+roundBox(x-27,v-25,54,50,5,ink,sea,1.3)
  out+=roundBox(x-21,v-17,42,34,4,plate,'#88a9b7',1.3)+dot(x,v,12,'#0c2335','#738897',1)
  out+=micro(x,v+4,'D'+(j*2+i+1),paper)
  const d=i?1:-1
  out+=rule('M'+(x+d*19)+' '+v+'h'+(d*21)+'l'+(-d*6)+' -5m0 10l'+(d*6)+' -5',sea,1.6)+'</g>'
 }
 out+=micro(449,609,'PORT',sea)+micro(512,609,'STBD',sea)
 out+=font(563,444,'6 probes',19,paper,'start',true)+font(563,466,'Three per side',13,sea,'start')
 out+=font(563,507,'2 m³ each',14,paper,'start')+font(563,529,[o.envelope[0],o.envelope[2],o.envelope[1]].join(' × ')+' m',13,muted,'start')
 out+=font(563,551,'Above cabins',13,muted,'start')+font(563,572,'Hatches slide aft',13,paper,'start')+font(563,593,'Horizontal launch',13,sea,'start')
 out+=subTitle(402,662,'04    /    POWER & DRIVE','start')
 const [j,p,t]=ports
 for(const d of ports){
  const x=542+d.x*41,y=714+(d.station-j.station)*.41*33
  out+=roundBox(x-20*d.width,y-10*d.length,40*d.width,20*d.length,7,'#183248',blue,1.4)
  out+=rule('M'+(x-d.width*16)+' '+(y-d.length*10)+'h'+(d.width*32),amber,3)
  out+=micro(x,y+4,d===j?'JUMP':d===p?'PORT':'STBD',paper)
 }
 out+=font(542,858,'Three flush service hatches',13,muted)
 return out
}

function escapePlate(){
 const p=s.escapePod,y=p.station,h=p.hatch*.5
 const skin='#243c4e',shade='#101e2e',seam='#84a4b5'
 const k=91,trial=p.release
 let out=subTitle(24,102,'01    /    UNDER BRIDGE    ·    DECK 01','start')+micro(696,102,'FORE ↑',aqua,'end')
 let pan=roundBox(-p.width/2,-p.length/2,p.width,p.length,.294,skin,amber,.035)
 pan+=roundBox(-1.72,-1.388,3.44,2.776,.23,shade,seam,.016)
 for(const i of [-1,1]){
  pan+=rule('M'+i*.52+' -1.195v2.39',aqua,.028)
  for(let row=0;row<3;row++){
   const x=i*1.186,z=(row-1)*.871,n=row*2+(i===1?2:1)
   let seat=roundBox(-.385,-.322,.817,.644,.087,'#594232','#cfac80',.018)
   seat+=roundBox(-.294,-.261,.49,.522,.063,'#3f342f','#b79c7c',.016)
   seat+=roundBox(.168,-.267,.178,.534,.056,'#79604c','#dbb380',.017)
   seat+=rule('M.14 -.222L-.19 .172M.14 .222L-.19 -.172','#94755a',.036)
   pan+='<g class="rescue-seat" transform="translate('+x+' '+z+') scale('+i+' 1)">'+seat+'</g>'
   pan+=dot(x,z,.135,'#202a33',amber,.013)+text(x,z+.044,'0'+n,.135,paper)
  }
 }
 pan+='<g stroke-dasharray=".075 .047">'+dot(0,0,h,'#1b3342',aqua,.024)+'</g>'
 pan+=text(0,.039,'HATCH',.146,aqua)+text(0,.198,'Ø '+p.hatch.toFixed(2),.12,paper)
 out+=groupAt(226,279,k,pan)
 out+=dimension(226-k*p.width/2,442,k*p.width,'3.80 m')
 out+=subTitle(446,157,'SURVIVAL CAPSULE','start',amber)
 out+=font(446,194,'Six seats',23,paper,'start',true)
 out+=font(446,221,'Three facing pairs flank the aisle.',14,paper,'start')
 out+=font(446,244,'Board through the bridge floor.',14,paper,'start')
 for(const [i,[a,b]] of [['Width',p.width.toFixed(2)+' m'],['Length',p.length.toFixed(2)+' m'],['Shell height',(p.top-p.base).toFixed(2)+' m'],['Hatch diameter',p.hatch.toFixed(2)+' m']].entries()){
  const at=300+33*i
  out+=rule('M446 '+(at-20)+'H688')+font(446,at,a,13,muted,'start')+micro(686,at,b,paper,'end',12)
 }
 out+=rule('M24 471H696')+subTitle(24,500,'02    /    KEEL SECTION','start')+micro(696,500,'FORWARD ←',aqua,'end')
 function section(cx,away){
  const scale=27,deck=578,station=31.18,X=v=>cx+(v-station)*scale
  let hull=fillPath(box(-5.72,-2.01,11.44,2.02),skin,seam,.055)
  const left=y-station-p.length/2
  hull+=fillPath(box(-5.72,.04,left+5.72,2.186),'#233b4c',seam,.05)
  hull+=fillPath(box(left+p.length,.04,5.72-left-p.length,2.186),'#233b4c',seam,.05)
  hull+=rule('M-5.72 0H5.72',paper,.086)
  hull+=rule('M'+(y-station-h)+' 0h'+p.hatch,amber,.142)
  hull+=rule('M'+(y-station-h)+' .15h'+p.hatch,amber,.04)
  const gear=gearPose(0,true)
  hull+=groupAt(-station,0,1,gearLeg(gear))
  out+=groupAt(cx,deck,scale,hull)
  const a=X(y),v=deck+(away?trial:0)*scale
  if(away){
   out+=rule('M'+a+' '+(deck+25)+'v94m-7 -8l7 8l7 -8',amber,1.5)
   out+=micro(a-67,692,p.release.toFixed(2)+' m',amber,'end')
  }
  out+=groupAt(a,v,scale,podSide())
  out+=micro(X(31.5)-44,553,'BRIDGE',paper)+micro(X(y),553,'TRUNK',amber)
  out+=micro(X(30),672,'GEAR UP',muted)
  out+=font(cx,834,away?'Separated':'Docked',15,away?amber:paper)
 }
 section(186,false)
 section(534,true)
 return out
}

function podSide(){
 const p=s.escapePod,l=p.length/2
 let out=roundBox(-l,-p.top,p.length,p.top-p.base,.221,'#18334a',amber,.065)
 out+=rule('M'+(-l+.166)+' '+(-p.base-.164)+'h'+(p.length-.332),amber,.089)
 out+=rule('M'+(-p.hatch/2)+' '+(-p.top-.073)+'h'+p.hatch,aqua,.112)
 for(const i of [-1,0,1]){
  const x=i*.871
  out+=roundBox(x-.312,.718,.624,1.284,.107,'#775341','#dfbd86',.042)
  out+=roundBox(x-.212,.794,.424,.202,.053,'#253b4b',paper,.028)
  out+=rule('M'+(x-.212)+' 1.13l.424 .512m0 -.512l-.424 .512','#c7a27c',.058)
 }
 return out
}
