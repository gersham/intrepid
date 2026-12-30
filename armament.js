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
 const m=selectedMagazine(),l=m.station-m.length/2
 const fill=(d,c,a='#ffd090',w=.034)=>'<path d="'+d+'" fill="'+c+'" stroke="'+a+'" stroke-width="'+w+'"/>'
 let p=fill(box(l,-m.roof,m.length,m.roof-m.base),'#1f2431','#ffbd68',.063)
 for(const j of [-1,1]){
  const y=m.station+j*m.doorSpan[1]*.5
  if(detail!=='arms'||!lidsOpen)p+=fill(box(y-m.doorSpan[1]/2+.022,-5.893,m.doorSpan[1]-.044,.274),'#b77146')
  const z=m.station+j*(m.length/2+.034)
  p+=fill(box(z-.14,-5.681,.28,.242),'#864b31')
  const n=Math.sqrt(m.perDoor)
  for(let k=0;k<n;k++){
   const c=y+(k-(n-1)/2)*m.pitch[1],z=-(m.base+.318)
   p+=fill(box(c-.252,-m.roof+.057,.504,m.roof-m.base-.163),'#0e171e','#74909e')
   p+=fill('M'+(c-.152)+' '+z+'h.304v-'+(m.missileLength-.32)+'l-.152 -.32l-.152 .32Z','#bf8250')
   p+=line('M'+(c-.16)+' '+(z-.38)+'h.32M'+(c-.16)+' '+(z-1.396)+'h.32','#63453d',.068)
  }
 }
 return '<g data-id="magazine" class="room">'+p+'</g>'
}
function armament(){
 const m=selectedMagazine(),t=s.tip,mint='#82e5d1',gold='#ffc17a',white='#dfedf5',steel='#9bb4ca',sub='#375266'
 const fill=(d,c,a=sub,w=1.25)=>'<path d="'+d+'" fill="'+c+'" stroke="'+a+'" stroke-width="'+w+'"/>'
 const tag=(x,y,v,c=steel,size=12)=>text(x,y,v,size,c)
 const g=(p,body)=>'<g transform="'+p+'">'+body+'</g>'
 let out=subTitle(205,28,'01    /    SHIP LOCATION')+subTitle(531,28,'02    /    LAUNCH CELLS')
 out+=tag(360,55,m.doors*m.perDoor+' vertical cells    ·    '+m.missileLength+' m rounds    ·    '+m.doors+' independently hinged doors',white,13)
 let envelope=fill(hull(),'#132938','#508393',.176)+fill(layout().find(r=>r.id==='dome').path,'#164858','#99cade',.18)
 for(const side of [-1,1]){
  const id='tip'+(side<0?'P':'S')
  envelope+=roomGroup(id,fill(beamCase(side),'#49302e','#fc986e',.178)+beamDetail(side))
  envelope+=fill(torchPlan(side).path,'#1d3c4c','#7299ad',.093)
 }
 envelope+=fill(box(-3.8,54,7.6,5.6),'#203b49',mint,.096)
 envelope+=roomGroup('magazine',fill(box(-m.width/2,m.station-m.length/2,m.width,m.length),'#a55c34',gold,.222))
 out+=g('translate(204 74) scale(3.23)',envelope)
 out+=line(`M${204-m.width*1.615} ${74+m.station*3.23}H105V238H42M${204+t.offset*3.23} ${74+(t.front+t.base)*1.615}H327V226H294`,steel,.89)
 out+=tag(74,227,'MAGAZINE',gold,11)+tag(295,212,'BEAM',gold,11)
 out+=tag(149,110,'FORE  ↑',mint,11)
 out+=tag(204,382,'Centreline at station '+m.station.toFixed(2)+' m',white,13)
 out+=line('M359 83V392M28 410H692',sub,1)
 const k=274/m.length,cx=531,cy=226
 out+=fill(box(cx-m.width*k/2-4,cy-m.length*k/2-3,m.width*k+8,m.length*k+6),'#1d3444','#b0c3d0',2)
 for(const row of [-1,1])for(const col of [-1,1]){
  const n=1+(col>0?1:0)+(row>0?2:0),w=m.doorSpan[0]*k,d=m.doorSpan[1]*k
  const x=cx+col*w/2,y=cy+row*d/2
  let bay=fill(box(-w/2+3,-d/2+2,w-6,d-4),'#0a171f','#6f8594')
  const count=Math.sqrt(m.perDoor)
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
   const a=(i-(count-1)/2)*k*m.pitch[0],b=(j-(count-1)/2)*k*m.pitch[1]
   bay+=fill(circle(a,b,.251*k),'#0a171f','#a7b2b9',2.3)+fill(circle(a,b,.18*k),'#6e4931',gold,1)
   bay+=fill(circle(a,b,.078*k),'#d49759','#ffe2bc',1)
  }
  if(!lidsOpen){
   bay+=fill(box(-w/2+3,-d/2+2,w-6,d-4),'#254355','#8ea9bb',1.6)
   bay+=fill(box(-w/2+10,-d/2+11,w-20,d-22),'#1a3445','#547388')
   bay+=tag(0,5,'0'+n,white,29)+tag(0,26,m.perDoor+' CELLS',gold,10)
  }
  const hinge=col*(w*.5+1)
  bay+=line('M'+hinge+' -35v18M'+hinge+' 17v18',gold,5)
  if(lidsOpen)bay+=fill(box(hinge+(col>0?5:-19),-d/2+4,14,d-8),'#5f4937',gold,1.5)
  out+=roomGroup('magazine',g('translate('+x+' '+y+')',bay))
  if(lidsOpen)out+=tag(x+col*(w/2+30),y+4,'0'+n,gold,11)
 }
 out+=tag(cx,389,(lidsOpen?'Doors open':'Doors closed')+'    ·    '+m.width.toFixed(2)+' × '+m.length.toFixed(2)+' m',white,13)
 out+=tag(360,439,'PORT LONGITUDINAL CUT    /    STATIONS 53–63',mint,13)
 const scale=35.1,bottom=660,center=344
 let cut=fill(box(54,-5.46,7,5.46),'#183342','#7996a8',.059)
 cut+=fill(box(54,-s.crewHeight,5.6,s.crewHeight),'#163b41',mint,.063)
 cut+=line('M54 -2.66H61M54 -.1H59.6','#90c9cb',.044)
 cut+=fill(box(53,-5.5,1,5.5),'#344454','#60778b',.07)
 cut+=fill(box(59.6,-2.5,3.4,2.5),'#223143','#8198a6',.055)
 cut+=line('M59.6 -2.018V-.804',glass,.154)
 cut+=magazineProfile()
 out+=g('translate('+(center-58*scale)+' '+bottom+') scale('+scale+')',cut)
 out+=tag(302,627,'ENGINEERING',white,15)+tag(302,646,'2.50 m clear height',mint,11)
 out+=tag(457,616,'STAIR  /  BAY',steel,11)
 const left=center+(m.station-58-m.length/2)*scale,right=left+m.length*scale
 const Z=z=>bottom-z*scale,tail=m.base+.318
 out+=line(`M${left} ${Z(m.roof)}H163M180 ${Z(m.roof)}V${Z(m.base)}H163M180 ${Z(m.base)}H${left}`,gold,1)
 out+=line(`M${right} ${Z(tail+m.missileLength)}H550M536 ${Z(tail+m.missileLength)}V${Z(tail)}H550M536 ${Z(tail)}H${right}`,gold,1)
 out+=tag(107,511,(m.roof-m.base).toFixed(2)+' m',gold,17)+tag(107,531,'Magazine depth',steel)
 out+=tag(603,511,m.missileLength.toFixed(2)+' m',gold,17)+tag(603,531,'Missile length',steel)
 out+=tag(360,697,'Dorsal mechanical space    ·    0.38 m above the workshop ceiling',steel,13)
 return out
}
