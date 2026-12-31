// Ship-space axes and pan dimensions shared by plan, cross section and side cut.
// A positive local distance from the hinge points inboard on the port side.
const guestFit={pivot:-5.401,station:24.548,length:2.211,reach:.925,heights:[.257,1.329],
 header:2.336,plinth:.1245,ladder:25.855,rail:[.918,.294,.019]}
function bunkPose(t){
 const degrees=(1-t)*90,a=degrees*Math.PI/180,c=Math.cos(a),sn=Math.sin(a)
 const project=(u,z)=>u*c-z*sn,up=(u,z)=>u*sn+z*c
 const [x,z,r]=guestFit.rail
 const bedding=up(.9125,.343)
 return {degrees,project,up,railTop:up(x,z)+r,high:Math.max(bedding,up(.925,.101),up(x,z)+r),
  low:Math.min(up(.018,-.093),-.065),moving:t>0&&t<1,flat:t===1}
}
// All four en-suites face aft into the cabin. Fittings are drawn first on
// the starboard half and mirrored into the captain's and guest cabins.
function cabinFittings(keep){
 const steel='#95b7c6',dark='#102433',canvas='#c5c3b1',wood='#80553d',welt='#c09165'
 let out=''
 const plate=(x,y,w,h,f,c=steel,r=.049,sw=.028)=>out+=roundBox(x,y,w,h,r,f,c,sw)
 const wire=(d,c=steel,w=.03)=>out+=line(d,c,w)
 function basin(x,y,width){
  plate(x,y,width,.342,'#526776',steel,.044)
  plate(x+.078,y+.037,width-.156,.221,dark,glass,.081)
  wire(`M${x+width/2} ${y+.314}v-.161`,paper,.039)
 }
 function wc(x,y){
  plate(x-.302,y,.604,.216,'#486675',steel)
  plate(x-.236,y+.114,.472,.634,'#b3c4c5','#e1efeb',.222)
  plate(x-.153,y+.239,.306,.412,'#31505f','#7195a6',.143)
 }
 function shower(x,y,w,h){
  plate(x,y,w,h,'#164051',glass,.123)
  const paths=[]
  for(let j=1;j<=5;j++)paths.push(`M${x+.09} ${y+h*j/6}h${w-.18}`)
  wire(paths.join(''),'#4c8193',.023)
  out+=dot(x+w-.173,y+h-.181,.076,dark,glass,.024)
  wire(`M${x+.064} ${y+h}h${w*.35}`,aqua,.044)
 }
 function wetRoom(room){
  const [x,a,edge,b]=room.ensuite,y=a-room.fore,entry=s.passage/2
  const R=b-a,c=(x+edge)/2
  plate(entry,y,edge-entry,R,'#112d3b','#aac4cf',.025,.048)
  wc(c+.455,y+.18)
  shower(c-.329-.413,y+.687-.993/2,.826,.993)
  wire(`M${c+.091} ${y+.153}v.51`,glass,.038)
  out+=`<g transform="translate(${edge-.09} ${y+R/2+.541}) rotate(90)">`
  basin(-.246,0,.492)
  out+='</g>'
  wire(`M${entry+.156} ${y+1.365}v.301M${entry+.229} ${y+1.365}v.301`,'#c09165',.034)
 }
 function bunk(x,y,w,kind){
  const capt=kind==='capt',guest=kind==='guest'
  const blanket=capt?'#92614b':guest?'#907455':kind==='crew2'?'#48685e':'#366573'
  const L=guest?guestFit.length:capt?2.20:2.276
  if(guest){
   const pivot=x+w
   plate(pivot-.16,y-.068,.599,L+.136,'#52463c',welt,.035)
   for(const q of [-1,1]){
    const end=y+L/2+q*1.141
    plate(pivot-.161,end-.0265,.599,.053,'#725941',welt,.007)
    out+=dot(pivot,end,.051,amber,dark,.022)
   }
   const ladderX=pivot-.19,ladderY=guestFit.ladder-s.accommodation.guest.fore
   plate(ladderX-.065,ladderY-.1485,.098,.297,'#223443',steel,.021)
   for(const i of [-1,1])wire(`M${ladderX-.035} ${ladderY+i*.134}h.201`,amber,.037)
   const pose=bunkPose(bunkProgress)
   if(pose.moving){
    // True orthographic projections of the rotating pan, mattress and upper rail.
    const layer=(a,b,c,d,u,v,f,edge)=>{
     const left=pivot-pose.project(b,c),right=pivot-pose.project(a,d)
     plate(left,y+u,right-left,v,f,edge,.032,.024)
    }
    layer(.018,.918,-.0695,.0375,0,L,wood,amber)
    layer(.045,.891,.023,.185,.05,2.111,'#657b7f',steel)
    layer(.037,.899,.1475,.2865,.686,1.456,blanket,welt)
    layer(.161,.775,.173,.317,.151,.422,canvas,'#ebe5cb')
    const [u,z,r]=guestFit.rail,rail=pivot-pose.project(u,z)
    wire(`M${rail} ${y+L/2-.601}v1.202`,amber,r*2)
    for(const i of [-1,1])wire(`M${rail} ${y+L/2+.601*i}H${pivot-pose.project(u,.046)}`,amber,.034)
    return
   }
   if(!pose.flat){
    out+=`<g stroke-dasharray=".079 .059">`
    wire(box(x,y,w,L),'#bd9463',.034)
    out+='</g>'
    plate(pivot-.103,y,.446,L,wood,welt,.056)
    for(const j of [-1,1]){
     const yy=y+L/2+.614*j
     wire(`M${pivot-.073} ${yy}h.387`,amber,.038)
     wire(`M${pivot-.256} ${yy}h-.432l.15 -.139m-.15 .139l.15 .139`,amber,.038)
    }
    return
   }
  }
  plate(x,y,w,L,'#1a303d',guest?amber:steel,.097)
  plate(x+.057,y+.069,w-.114,L-.138,'#647a81','#afc2c2',.114)
  const count=capt?2:1,pad=(w-.234)/count
  for(let j=0;j<count;j++)plate(x+.123+j*pad,y+.163,pad-.055,.442,canvas,'#eadfc9',.099)
  plate(x+.062,y+.673,w-.124,L-.764,blanket,capt||guest?welt:'#759ba9',.059)
  plate(x+.063,y+.678,w-.126,.235,capt?'#aa7a57':guest?'#bb9065':'#548793','none',.035)
  for(const dy of [.92,L-.393])wire(`M${x+.087} ${y+dy}h${w-.174}`,capt||guest?amber:aqua,.024)
  wire(`M${x+.141} ${y+1.043}v.585M${x+w-.167} ${y+1.041}v.586`,capt?'#b18061':'#7b9094',.025)
  if(guest){
   wire(`M${x+.007} ${y+L/2-.601}v1.202`,amber,.046)
   for(const k of [-1,1])wire(`M${x+.024} ${y+L/2+k*.697}h.884`,'#ab845d',.042)
  }
 }
 function desk(x,y,w){
  plate(x,y-.7,w,.655,wood,welt,.086)
  plate(x+.141,y-.355,w*.56,.199,dark,steel,.025)
  wire(`M${x+.189} ${y-.245}h${w*.49}`,glass,.063)
  plate(x+.216,y-.623,.709,.205,'#203744',steel,.034,.021)
  for(let j=0;j<3;j++)wire(`M${x+.268} ${y-.578+j*.053}h.593`,'#7ca5b4',.017)
  out+=dot(x+w-.246,y-.302,.097,dark,amber,.024)
  plate(x+w-.633,y-.574,.31,.293,'#173546','#a4b9b7',.024,.024)
 }
 // Tub back and cushion face opposite the local positive y axis.
 function chair(x,y,angle,color='#4d736d'){
  out+=`<g transform="translate(${x} ${y}) rotate(${angle})">`
  plate(-.316,-.317,.632,.621,'#243c47','#84a1a8',.175)
  plate(-.256,-.272,.512,.503,color,'#b0b8ad',.129,.023)
  const ring='M-.273 -.158C-.511 .476 .511 .476 .273 -.158'
  wire(ring,'#122b38',.094);wire(ring,'#af8b68',.056)
  wire('M-.173 -.076H.173','#a0bab1',.021)
  out+='</g>'
 }
 function table(x,y,w,h){
  plate(x-w/2,y-h/2,w,h,wood,welt,.086)
  out+=dot(x-.054,y+.092,.074,dark,'#e6c090',.022)
  plate(x-.117,y-.174,.264,.141,'#183a48','#aebcae',.021,.019)
 }
 function store(x,y,n,width=.54){
  for(let j=0;j<n;j++){
   const left=x+width*j
   plate(left,y,width-.041,.54,'#2b4353','#829eae',.034)
   wire(`M${left+.115} ${y+.143}h${width-.266}m${.266-width} .082h${width-.266}`,'#79a2b1',.021)
   wire(`M${left+width*.36} ${y+.468}h${width*.232}`,amber,.039)
  }
 }
 for(const [id,room] of Object.entries(s.accommodation)){
  if(!keep(id))continue
  const {side,fore,aft}=room,len=aft-fore
  out+=`<g transform="translate(0 ${fore}) scale(${side} 1)">`
  if(room.ensuite)wetRoom(room)
  if(id==='wc'){
   // The outboard triangle is a sealed service volume, separate from the
   // shared head's usable floor. Draw the six recovery cylinders directly.
   const left=room.edge,bf=beam(fore),ba=beam(aft),middle=len/2
   out+='<g class="water-recovery">'
   out+=fillPath(`M${left} 0H${bf}L${ba} ${len}H${left}Z`,'#152a38','#a9c6d5',.05)
   for(let j=0;j<3;j++){
    const x=4.044+.895*j
    plate(x-.407,middle-.829,.814,1.658,'#1a3544','#516d7d',.049,.022)
    for(const i of [-1,1]){
     const y=middle+i*.433
     out+=dot(x,y,.378,'#2a4759','#83a8ba',.026)
     out+=dot(x,y,.32,j?'#294050':'#244e57','#637e8d',.023)
     out+=dot(x,y,.111,'#395a68','#99b9bf',.022)
     wire(`M${x} ${y}h-.241l-.111 ${-i*.433}`,'#c49067',.045)
    }
   }
   out+='</g>'
   const cx=room.edge-.642
   shower(cx-.943/2,len/2-.884,.943,1.768)
   wc(1.55,.188)
   basin(1.521-.51,len-.487,1.021)
   for(const i of [-1,1])wire(`M2.245 ${len/2+.688*i-.244}v.488`,glass,.04)
  }else if(id==='capt'){
   bunk(4.086-.734,.315,1.468,id)
   out+='<g transform="translate(4.986 4.182) rotate(-7.475)">'
   plate(-.36,-.9495,.72,1.899,'#273b47',welt,.124)
   for(let j=0;j<2;j++)plate(-.29,-.879+j*.889,.556,.867,'#865844','#c09577',.094)
   out+='</g>'
   table(4.18,4.20,.52,.92)
   chair(3.339,4.072,-82,'#845337')
   desk(1.319,6.202,2.05);chair(2.44,5.22,-192,'#986344')
   store(3.607,5.603,3,.608)
   wire('M3.482 2.74h1.485',amber,.038)
  }else if(id==='guest'){
   const {pivot,station,length,reach}=guestFit
   bunk(-pivot-reach,station-length/2-fore,reach,id)
   store(4.142-2*.583,.161,4,.583)
   plate(1.125,.179,1.674,.586,wood,welt,.042)
   for(let j=0;j<8;j++)plate(1.935+j*.087,.293,.054,.181,j%3?amber:steel,welt,.011)
   plate(1.349,.393,.382,.246,dark,glass,.019)
   desk(2.681-2.827/2,len-.125,2.827)
   chair(2.734,len-1.21,-187,'#935a43')
   // The chart return and the folio cabinet beside the spine.
   plate(4.149,len-.794,1.258,.588,wood,welt,.047)
   plate(4.378,len-.63,.374,.201,dark,glass,.019)
   out+=dot(5.162,len-.62,.104,'#477057','#8bac8e',.023)
   plate(.938,27.223-fore-.636,.578,1.272,wood,welt,.038)
   wire(`M1.062 ${27.223-fore-.558}v1.116`,glass,.05)
   for(let j=0;j<6;j++)wire(`M1.214 ${27.223-fore-.309+.108*j}h.173`,j%2?steel:amber,.066)
   out+=`<g transform="translate(5.766 ${27.149-fore}) rotate(-7.475)">`
   plate(-.3545,-.843,.709,1.686,'#233e43',welt,.125)
   for(let j=0;j<2;j++)plate(-.288,-.77+j*.778,.544,.754,'#4a695f','#94aa97',.095)
   wire('M.23 -.708v1.416',glass,.044)
   table(-.815,.237,.445,.635)
   out+='</g>'
   chair(3.711,26.424-fore,-201,'#975c41')
   chair(2.384,26.41-fore,-156,'#597969')
  }else{
   const j=id==='crew'?1:2,x=j===1?4.356:4.925
   bunk(x-.5475,1.39-1.138,1.095,id)
   wire(`M${x+.519} .854v1.426`,glass,.043)
   plate(x+.117-.443,2.499,.885,.248,wood,welt,.032)
   out+=dot(x+.4,2.623,.066,amber)
   store((j===1?2.993:3.329)-j*.477/2,.176,j,.477)
   desk(1.129,len-.127,2.05)
   chair(2.237,len-1.144,j===1?168:198,j===1?'#406671':'#4b7560')
   store(3.378,len-.712,j+2,.514)
   chair(x-.117,3.448,j===1?-61:-72,j===1?'#4b7560':'#9b5f42')
   table(x-.88,3.164,.439,.526)
   for(let n=0;n<3;n++)plate(x+.526,2.725+n*.463,.237,.442,'#4d4440','#977c66',.013,.017)
  }
  out+='</g>'
 }
 if(detail==='quarters'){
  for(const [id,x,y,label,sub] of [
   ['capt',-2.316,19.07,'CAPTAIN','Double berth'],
   ['guest',-3.078,24.998,'OFFICE / GUEST',bunkProgress===1?'2 bunks down':bunkProgress?'Bunks moving':'2 bunks folded'],
   ['crew',2.334,18.891,'CREW 01','Single berth'],
   ['crew2',2.416,24.363,'CREW 02','Single berth']
  ]){
   const name=idText(id,label)
   out+=text(x,y,name,fitLabel(name,2.77,.329),paper)
   out+=text(x,y+.436,sub,.29,aqua)
  }
 }
 return out
}
function quartersSheet(rooms){
 const k=41.6,ox=360,oy=144-s.extension.fore*k,X=x=>ox+x*k,Y=y=>oy+y*k
 let out=localPlan(rooms,['spine',...Object.keys(s.accommodation)],k,ox,oy)
 out+=micro(26,104,'PORT',aqua,'start')+micro(694,104,'STARBOARD',aqua,'end')
 out+=font(360,114,'To mess & lounge',13,muted)
 out+=font(335,Y(29)+31,'To bridge junction',12.4,muted)
 out+=dimension(34,Y(22.35),6.35*k,'6.35 m',-90)
 out+=dimension(X(-s.passage/2),Y(29)+6,k*s.passage,s.passage.toFixed(2)+' m',0,aqua,-10)
 for(const [x,id,v,c] of [[2.18,'wc',idText('wc','Shared head'),paper],[5.116,null,'Water recovery',glass]]){
  out+=rule(`M${X(x)} ${Y(29)-7}v21`,c,1.07)
  const tag=font(X(x),Y(29)+31,v,fitLabel(v,id?93:142,12.5),c)
  out+=id?roomGroup(id,tag):tag
 }
 out+=leader(X(guestFit.pivot),Y(guestFit.station),89,Y(24.517),'Guest','Bunks × 2',amber,'end',66,'guest')
 out+=leader(X(2.563),Y(17.363),630,Y(17.363),'Private','Wet room',glass,'start',74,'crew')
 out+=scaleBar(39,725,k,2)
 out+=font(690,742,'Each crew cabin has a private WC and shower',12.4,paper,'end')
 return out
}
function guestSheet(rooms){
 const {guest:room}=s.accommodation,k=69,ox=637,oy=146-room.fore*k,X=x=>ox+k*x,Y=y=>oy+k*y
 const pose=bunkPose(bunkProgress)
 let out=localPlan(rooms,['guest'],k,ox,oy)
 out+=subTitle(24,101,'01    /    PORT CABIN','start')
 out+=micro(694,101,pose.moving?'BUNK TRAVEL    /    '+fixed(90-pose.degrees,1)+'°':pose.flat?'NIGHT    /    TWO BERTHS':'DAY    /    OFFICE',amber,'end')
 out+=dimension(X(-s.passage/2)+44,Y(room.aft),k*(room.aft-room.fore),'6.65 m',-90)
 out+=leader(X(guestFit.pivot),Y(guestFit.station),167,Y(guestFit.station),'Stacked bunks',pose.moving?'In transit':pose.flat?'Lowered':'Folded',amber,'end',140,'guest')
 out+=leader(X(-5.811),Y(27.2),136,Y(27.2),'Settee','',paper,'end',104,'guest')
 out+=leader(X(-2.43),Y(28.53),180,633,'Work desk','',paper,'end',120,'guest')
 out+=font(X(-1.962),Y(23.622),'CHART ARCHIVE',10.0,glass)
 out+=font(X(-3.094),Y(24.853),'OFFICE',15,paper,'middle',true,1.03)
 out+=font(X(-3.094),Y(25.185),'Guest cabin',12.5,aqua)
 out+=font(X(-s.passage/2)+18,Y(25.5)+4,'→',17,aqua)
 out+=scaleBar(31,158,k,1)
 out+=rule('M23 655H697')+subTitle(25,680,'02    /    OUTBOARD WALL','start')
 out+=micro(694,680,'LOOKING FORWARD',muted,'end')
 const floor=887,u=68,x=151,axis=.447
 let section=fillPath('M0 -2.5H3.4V0H0Z','#123043','#8ba6b6',.029)
 section+=line('M0 -2.5V0H3.4','#bed4dd',.055)
 section+=roundBox(0,-2.455,.058,2.342,.012,'#664836','#b58e65',.024)
 section+=roundBox(.0275,-guestFit.plinth,.515,.119,.019,'#554438','#a88867',.024)
 section+=roundBox(-.0775,-2.432,.583,2.432-guestFit.header,.026,'#745439','#c29b77',.022)
 for(const [index,h] of guestFit.heights.entries()){
  section+=roundBox(axis-.3905,-h-.9995,.025,.741,.018,'#426374','#839ba9',.023)
  const angle=-pose.degrees,dy=-h,w=guestFit.reach
  section+=`<g class="berth-tray" transform="translate(${axis} ${dy}) rotate(${angle})">`
  section+=roundBox(.018,-.0375,.90,.107,.024,'#7a543c',amber,.021)
  section+=roundBox(.045,-.185,.846,.162,.046,'#687c79','#a9c1b2',.017)
  section+=roundBox(.037,-.2865,.863,.139,.046,index?'#bac1ac':'#698879','#e8debe',.016)
  section+=line('M.025 -.316H.91V.021','#a97952',.023)
  if(index){
   const [u,z,r]=guestFit.rail
   section+=line(`M${u} -.046V${-z}`,'#cfdee3',.034)+dot(u,-z,r,'#cfdee3')
  }
  section+=dot(0,0,.061,'#916d4d',amber,.018)+'</g>'
  section+=`<g stroke-dasharray=".051 .056">${line(`M${axis} ${dy-w}A${w} ${w} 0 0 1 ${axis+w} ${dy}`,'#8aa6b4',.018)}</g>`
  section+=line(`M1.568 ${dy}h.344`,amber,.021)
  section+=text(2.019,dy+.066,h.toFixed(3)+' m',.195,amber,'start')
 }
 out+=groupAt(x,floor,u,section)
 out+=dimension(123,floor,2.5*u,'2.50 m',-90)
 out+=micro(319,739,'HINGE AXES',muted,'middle',9.3)
 out+=font(427,758,pose.moving?'Folding berths':pose.flat?'Two guest berths':'Office configuration',16,paper,'start',true)
 out+=font(427,784,pose.moving?fixed(pose.degrees,1)+'° above horizontal':pose.flat?'Both bunks lowered':'Both bunks against the wall',13,amber,'start')
 out+=font(427,807,'0.925 × 2.211 m per tray',12.5,paper,'start')
 out+=font(427,838,'Guests use the shared head',12.5,muted,'start')
 out+=font(427,857,'across the passage.',12.5,muted,'start')
 return out
}
