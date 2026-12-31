// Stations and fittings are drawn in ship metres, bow up.
const bridgeStations=[
 [-s.bridge.crewOffset,s.bridge.crewStation,'HELM'],
 [s.bridge.crewOffset,s.bridge.crewStation,'OPERATIONS'],
 [0,s.bridge.commanderStation,'COMMAND']
]
// The screen is a single panel. The width is the chord across its two jambs.
function bridgePane(){
 const {screen,screenCentre:apex,screenEnds}=s.bridge,[width,height]=screen,screenSag=screenEnds-apex
 // The wrap matches atelier_bridge._vista. Offset the frame along the glass
 // normal so its depth stays constant around the tightly curved end returns.
 const n=2.45,a=width/2,b=screenSag
 function point(t,d=0){
  const c=Math.cos(t),u=Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**(2/n)
  const v=Math.abs(c)<1e-9?0:c**(2/n)
  const nx=Math.sign(u)*Math.abs(u)**(n-1)/a,ny=-(v**(n-1))/b,l=Math.hypot(nx,ny)
  return [a*u+nx*d/l,screenEnds-b*v+ny*d/l]
 }
 const path=(d=0)=>trace(Array.from({length:121},(_,j)=>point(Math.PI*(j/120-.5),d).map(x=>+x.toFixed(5))))
 return {width,height,apex,screenSag,path,point,sill:.58}
}
// A wall-mounted restraint. Its local +x points towards the bulkhead.
// The projection of the seat pan shrinks when folded against the backrest.
function wallSeat(x,y,angle,down,type='jump'){
 const trim='#d5ae80',frame='#8ca9b5',pad=down?'#a16d46':'#5c5446'
 // Mounting plane at x=0. The 87° pan folds to the backrest.
 const reach=down?.64:.292
 let out=roundBox(-.135,-.227,.135,.454,.025,'#263848',frame,.024)
 out+=roundBox(-.201,-.248,.172,.496,.043,'#574136',trim,.023)
 out+=roundBox(-.158,-.144,.12,.288,.039,'#875844',trim,.017)
 out+=roundBox(-reach,-.215,reach-.196,.43,.041,pad,trim,.024)
 for(const sign of [-1,1]){
  out+=roundBox(-.248,sign*.238-.03,.193,.06,.016,'#344c58',frame,.021)
  out+=line(`M-.103 ${sign*.173}L${-reach*.782} 0`,amber,.031)
  out+=dot(-.205,sign*.25,.032,amber,ink,.016)
 }
 out+=roundBox(-reach*.782-.039,-.042,.078,.084,.013,'#101e2b',amber,.013)
 return `<g class="${type}-seat" transform="translate(${x} ${y}) rotate(${angle})">${out}</g>`
}
function flightDeck(){
 const [fore,aft]=s.stations.slice(6,8),{exitStation:cross,commanderStation:cmdY,jumpOffsets,jumpMount,dais,well:bounds}=s.bridge
 const metal='#7897aa',teal='#69dcca',shell='#132b3c',well='#10202d',screen=bridgePane()
 let out=roundBox(-3.74,fore+.055,7.48,aft-fore-.11,.16,shell,'#4b6e81')
 out+=line(screen.path(-.059),'#0a1d2c',.315)+line(screen.path(-.051),'#547a92',.252)
 out+=line(screen.path(),'url(#glass)',.134)
 for(const sign of [-1,1]){
  out+=`<g transform="scale(${sign} 1)">`
  const y=s.bridge.screenEnds,x=screen.width/2
  out+=line(`M${x-.069} ${y+.038}l.268 -.127`,paper,.062)
  for(let j=0;j<3;j++)out+=line(`M3.51 ${y+.043+j*.083}h.14`,glass,.032)
  // Full width of both doorways stays clear, with a continuous cross-aisle.
  out+=roundBox(.92,cross-.53,2.62,1.06,.05,'#164046','#547e86',.024)
  for(let j=0;j<2;j++)out+=line(`M${3.082+j*.212} ${cross-.165}l.175 .165l-.175 .165`,teal,.047)
  for(const offset of jumpOffsets){
   out+=roundBox(offset-.453,jumpMount,.906,aft-jumpMount-.034,.034,'#2b4257',metal,.024)
   out+=wallSeat(offset,jumpMount,90,jumpDown)
  }
  for(const [x,a,b] of [[.725,31.35,35.3],[3.08,34.75,aft-.30]]){
   out+=line(`M${x} ${a}V${b}`,'#446379',.041)
   for(let t=a+.3;t+.16<b;t+=.525)out+=line(`M${x} ${t}v.16`,'#77a4a6',.023)
  }
  const [left,start,right,end]=bounds
  out+=roundBox(left,start,right-left,end-start,.147,well,'#528697',.043)
  out+=roundBox(left+.05,start+.05,right-left-.1,end-start-.1,.117,'#172e40','#39596a',.026)
  for(const x of [left+.094,right-.094])out+=line(`M${x} ${end-.45}v.305`,teal,.029)
  for(let j=0;j<2;j++)for(const x of [left+.029,right-.282])out+=line(`M${x+.12*j} ${end-.069}l.068 .063`,'#dc994c',.036)
  out+='</g>'
 }
 out+=roundBox(-1.065,aft-.212,2.13,.161,.047,'#0f2230',metal,.027)
 out+=line(`M-.964 ${aft-.17}h1.928`,glass,.049)
 out+=roundBox(-dais[0],dais[1],2*dais[0],dais[2]-dais[1],.249,'#624431',amber,.029)
 out+=roundBox(-.773,cmdY-1.47,1.546,2.393,.193,'#2b3541','#a27d52',.031)
 const y=s.escapePod.station,r=s.escapePod.hatch/2
 out+=dot(0,y,r+.088,'#102333',amber,.042)+dot(0,y,r,'#594635','#dfaa63',.018)
 out+=line('M0 '+(y-r)+'v'+(2*r),amber,.026)
 for(const side of [-1,1])out+=line('M'+(side*.26)+' '+(y-.118)+'l'+(side*.121)+' .118l'+(-side*.121)+' .118',amber,.038)
 if(detail==='flight'){
  out+=text(0,y-.771,'ESCAPE   /   06',.161,amber)
  for(const sign of [-1,1]){
   out+=line(`M${sign*2.676} ${cmdY-.61}H${sign*3.116}M${sign*3.116} ${cmdY-.83}v.44`,'#977859',.029)
   out+=text(sign*2.024,cmdY-.61,jumpDown?'DEPLOYED':'FOLDED',.175,amber)
  }
 }else if(detail==='bridge')out+=text(0,y-.8,'BRIDGE',.266,aqua)
 return out
}
function crewFittings(keep=()=>true){
 const steel='#91afc1',dark='#0d202f',panel='#263e50',teal='#65d7cd',gold='#ffbc6f',blue='#83cded',linen='#97b3b9'
 let out=''
 const plate=(d,f=panel,c=steel,w=.025)=>out+=`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
 const rect=(x,y,w,h,f=panel,c=steel,r=.05)=>out+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${c}" stroke-width=".025"/>`
 const stroke=(d,c=steel,w=.025)=>out+=line(d,c,w)
 const tag=(x,y,v,c='#d0e0e9',size=.222)=>{
  const view=y>=10?'mess':'clinic'
  if(detail!==view)return
  const room={'MED BAY':'med',LAB:'lab'}[v]
  const label=room&&s.rooms[room]!==defaults.rooms[room]?s.rooms[room]:v
  out+=text(x,y,label,fitLabel(label,view==='clinic'?1.18:2.2,size),c)
 }
 const group=(x,y,angle,fn)=>{out+=`<g transform="translate(${x} ${y}) rotate(${angle})">`;fn();out+='</g>'}
 function lockers(x,y,n,w=.54,h=.55){
  for(let k=0;k<n;k++){
   const a=x+k*w
   rect(a,y,w-.025,h,panel,steel)
   stroke(`M${a+w*.23} ${y+.09}h${w*.5}m${-w*.5} .06h${w*.5}`,'#60859c')
   stroke(`M${a+w*.37} ${y+h-.1}h${w*.23}`,gold,.04)
  }
 }
 function display(x,y,w,c=teal){
  rect(x,y,w,.24,dark,c,.025)
  for(let k=0;k<4;k++)stroke(`M${x+.06+k*(w-.12)/4} ${y+.18}v${-.055-(k*3%4)*.027}`,c,.038)
  stroke(`M${x+w*.69} ${y+.07}h${w*.21}m${-w*.21} .07h${w*.13}`,c)
 }
 if(keep('bridge')){
 const leather='#835344',seams='#dba781',metal='#617e8e'
 out+=flightDeck()
 for(const [x,y,role] of bridgeStations)group(x,y,0,()=>{
  const cmd=x===0,c=cmd?gold:teal
  plate('M-.782 -.908L-.463 -1.155Q-.356 -1.244 -.239 -1.244H.239Q.356 -1.244 .463 -1.155L.782 -.908Q.806 -.87 .749 -.733L.631 -.561L.478 -.611L.337 -.782H-.337L-.478 -.611L-.631 -.561L-.749 -.733Q-.806 -.87 -.782 -.908Z','#476276',steel,.031)
  plate('M-.704 -.905L-.389 -1.145H.389L.704 -.905L.563 -.711L.351 -.872H-.351L-.563 -.711Z',dark,'#80aab9',.017)
  rect(-.345,-1.144,.69,.277,dark,c,.024)
  if(role==='HELM'){
   stroke('M-.35 -.99h.25l.1 .05 .1 -.05h.25M0 -1.1v.1',c)
  }else if(role==='OPERATIONS'){
   stroke('M-.33 -.93L-.16 -1.06L.1 -.96L.31 -1.07',c)
   for(const [a,b] of [[-.33,-.93],[-.16,-1.06],[.1,-.96],[.31,-1.07]])plate(circle(a,b,.026),dark,blue)
  }else if(cmd){
   stroke('M-.34 -1.04h.2m-.2 .085h.14M.34 -1.04h-.2m.2 .085H.2M0 -1.085l.064 .17L0 -.95l-.064 .035Z',c)
  }
  for(const i of [-1,1]){
   group(i*.514,-.932,i*36,()=>{
    rect(-.127,-.098,.254,.196,dark,blue,.018)
    for(let j=0;j<3;j++)stroke(`M-.082 ${- .054+j*.052}h${j===2?.077:.159}`,blue,.016)
   })
   rect(i*.454-.095,-.309,.19,.636,panel,metal,.07)
   plate(circle(i*.455,-.159,.058),dark,c)
   stroke(`M${i*.455} -.027v.204`,c,.038)
   rect(i*.163-.112,-.677,.224,.214,dark,steel,.036)
   for(let j=0;j<5;j++)stroke(`M${i*.163-.08+j*.039} -.631v.127`,metal,.014)
  }
  plate('M-.251 -.288Q-.344 -.272 -.361 -.109L-.388 .271Q-.396 .514 -.26 .605H.26Q.396 .514 .388 .271L.361 -.109Q.344 -.272 .251 -.288Z',cmd?leather:'#304958',cmd?seams:steel,.033)
  rect(-.247,-.229,.494,.456,cmd?'#b77650':'#425765',cmd?'#f7bf7e':'#8ca1ae',.097)
  for(const i of [-1,1]){
   stroke(`M${i*.236} .458L${i*.073} .144L${i*.279} -.052`,cmd?seams:'#a49c85',.047)
   rect(i*.326-.046,.048,.092,.295,'#152832',metal,.039)
  }
  plate(circle(0,.155,.068),dark,gold)
  rect(-.252,.433,.504,.192,cmd?'#744633':'#2a414f',cmd?seams:steel,.08)
  rect(-.177,.55,.354,.139,cmd?leather:dark,c,.056)
  if(detail==='flight'){
   const labelY=cmd?.96:1.269
   const w=role.length*.147+.176
   rect(-w/2,labelY-.186,w,.257,cmd?'#142b3b':'#164046','none',.037)
   out+=text(0,labelY,role,.198,cmd?gold:paper)
  }
 })
 }
 if(keep('capt')||keep('guest')||keep('crew')||keep('crew2')||keep('wc'))out+=cabinFittings(keep)
 // The cushions follow the same arc length parameter as atelier_mess.settee.
 if(keep('mess')){
 const walnut='#8a5b40',leather='#9f6244',welt='#e1a76e',oak='#c58b57',stone='#b6b3a5'
 rect(-3.816,10.605,2.823,4.673,'#23313a','#566065',.218)
 rect(-3.776,10.146,2.744,.589,'#635348',stone,.069)
 for(let j=0;j<5;j++)rect(-3.698+j*.524,10.239,.485,.37,'#54453b','#ad8d6d',.039)
 for(const side of [-1,1]){
  const x=-2.404+side*.923
  for(const ofs of [.7,1.02])stroke(`M${-2.404+side*ofs} 11.61v2.66`,'#54646d',.04)
  for(let k=0;k<3;k++){
   const y=12.942+(k-1)*.857
   group(x,y,90*side,()=>{
    rect(-.27,-.291,.54,.565,'#543f37','#ddaf83',.14)
    rect(-.214,-.16,.428,.406,'#a16950','#bd8f70',.092)
    stroke('M-.233 .148Q-.333 -.353 0 -.326Q.333 -.353 .233 .148','#d2a17f',.054)
    stroke('M-.145 -.051H.145M-.145 .045H.145','#714634',.017)
   })
  }
 }
 rect(-2.984,11.489,1.16,2.906,stone,'#e2cfb2',.172)
 rect(-2.85,11.636,.892,2.612,'#584c44','#d5ba97',.095)
 for(const i of [-1,1]){
  const x=-2.404+.315*i,y=12.942-.855*i
  plate(circle(x,y,.129),'#cec7ae','#f7e5ce')
  plate(circle(x,y,.078),'#847564','#b6a38d')
  plate(circle(-2.404+.241*i,12.942-.524*i,.059),dark,stone)
 }
 rect(-2.462,12.812,.16,.446,walnut,welt,.028)
 for(let j=0;j<3;j++)plate(circle(-2.38,12.888+j*.124,.043),dark,stone)
 rect(-4.225,15.291,2.91,.573,walnut,'#be9167',.08)
 for(let j=0;j<4;j++)stroke(`M${-4.069+j*.701} 15.683h.392`,'#e5ac77',.037)
 rect(1.158,10.217,2.724,.695,stone,linen,.073)
 rect(1.41,10.351,.70,.40,dark,blue,.099)
 stroke('M1.76 10.323v.202M1.673 10.323h.179',blue,.045)
 rect(2.648,10.319,.86,.46,dark,panel,.031)
 for(const [x,r] of [[2.87,.144],[3.31,.102]]){
  plate(circle(x,10.55,r),panel,gold)
  stroke(circle(x,10.55,r*.66),oak,.016)
 }
 rect(2.16,10.41,.34,.22,walnut,oak,.04)
 rect(3.538,11.066,.62,1.72,panel,steel,.08)
 display(3.591,11.198,.501)
 rect(3.603,11.949,.489,.762,dark,steel)
 for(let j=0;j<3;j++)stroke(`M3.687 ${12.108+j*.148}h.322`,stone,.027)
 rect(1.239,13.153,3.271,2.594,'#233740','#715b43',.13)
 rect(1.312,13.232,3.089,2.427,'#2c3a41','#946944',.109)
 const R=1.027,A=1.946,B=A+R*(Math.PI/2+.1875),end=B+1.13
 const point=(u,v)=>{
  const t=Math.min(Math.max((u-A)/R,0),(B-A)/R),e=Math.max(0,u-B)
  return [1.414+Math.min(u,A)+Math.sin(t)*(R-v)+Math.cos(t)*e,14.56+Math.cos(t)*(R-v)-Math.sin(t)*e].map(a=>+a.toFixed(5))
 }
 const sweep=(a,b,v)=>Array.from({length:Math.max(2,Math.ceil(Math.abs(b-a)*12))},(_,j)=>point(a+(b-a)*j/(Math.max(2,Math.ceil(Math.abs(b-a)*12))-1),v))
 const band=(a,b,c,d,f,edge)=>plate(trace([...sweep(a,b,c),...sweep(b,a,d)],true),f,edge,.021)
 band(0,end,.01,.802,'#4e3a32',oak)
 const pads=[.115,A*.5+.06,A,(A+B)/2,B,end-.115]
 for(let j=1;j<pads.length;j++){
  const a=pads[j-1]+.014,b=pads[j]-.014
  band(a,b,.082,.248,'#663d31',welt)
  band(a,b,.249,.766,leather,'#d69663')
  stroke(trace(sweep(a,b,.51)),'#e0a67b',.017)
  for(let u=a+.136;u<b-.053;u+=.155)stroke(trace([point(u,.105),point(u,.497)]),'#663d31',.016)
 }
 for(const [x,y,angle,c] of [[1.78,15.21,-11,'#c59761'],[3.93,14.95,-48,'#59736b']])group(x,y,angle,()=>rect(-.2,-.133,.4,.266,c,welt,.073))
 rect(1.657,13.415,1.52,.705,'#5d3f32',welt,.158)
 rect(1.697,13.455,1.44,.625,walnut,oak,.125)
 group(2.317,13.737,7,()=>{
  rect(-.165,-.107,.33,.214,dark,steel,.02)
  stroke('M-.106 -.041h.2m-.2 .069h.119',teal,.023)
 })
 plate(circle(2.977,13.897,.069),dark,stone)
 rect(1.189,15.674,3.482,.222,'#263d50',steel,.061)
 rect(1.33,15.726,3.2,.114,'url(#glass)',blue,.026)
 // Raised brass nameplate on the sloping starboard liner.
 group(4.444,14.731,79.4,()=>{
  rect(-.661,-.043,1.322,.086,dark,gold,.029)
  plate(circle(-.45,0,.065),dark,gold,.031)
 })
 tag(-2.404,14.973,'WARDROOM',paper,.206)
 tag(2.262,11.832,'GALLEY',paper,.235)
 tag(2.604,12.947,'LOUNGE',paper,.206)
 }
 if(keep('med')){
 // Port autodoctor. The two instrument elbows park off the transfer aisle.
 group(-2.278,6.111,0,()=>{
  rect(-.512,-1.118,1.024,2.293,panel,steel,.229)
  rect(-.392,-1.037,.784,1.956,'#81a8ae',linen,.158)
  rect(-.286,-.969,.572,.332,linen,'#e6f1ed',.118)
  for(const y of [-.153,.413])stroke(`M-.376 ${y}h.752`,dark,.035)
  for(const x of [-.475,.475])rect(x-.042,.221,.084,.548,panel,linen,.04)
  rect(-.56,-.641,1.12,.247,'#345160',linen,.101)
  stroke('M-.391 -.415h.782',teal,.035)
  rect(-.193,-.596,.386,.143,dark,steel,.06)
  for(const x of [-.11,0,.11])plate(circle(x,-.524,.032),dark,teal,.014)
  for(const [a,b,c] of [[[-.49,-.321],[-.449,.041],[-.341,.313]],[[.49,-.298],[.467,.097],[.391,-.117]]]){
   const path='M'+a+'L'+b+'L'+c
   stroke(path,dark,.127);stroke(path,linen,.078)
   for(const p of [a,b,c])plate(circle(...p,.061),dark,steel,.023)
   plate(circle(...c,.031),teal,teal,.012)
  }
  rect(-.309,.921,.618,.218,dark,steel,.062)
  stroke('M-.2 1.04h.071l.042 -.061 .058 .105 .052 -.047h.119',teal,.02)
  plate(circle(.224,1.028,.037),panel,gold,.019)
 })
 rect(-2.74,4.17,1.53,.57,panel,steel)
 display(-2.54,4.33,1.06)
 rect(-3.39,7.14,.39,1.42,panel,steel)
 stroke('M-3.2 7.5v.67',teal,.07)
 lockers(-3.58,9.17,4,.57,.61)
 rect(1.24,4.19,1.55,.67,panel,steel)
 rect(1.47,4.28,1.05,.45,dark,blue)
 rect(2.27,5.12,.78,3.45,panel,steel)
 for(let k=0;k<3;k++)plate(circle(2.66,5.57+k*.5,.16),dark,teal)
 rect(2.37,7.01,.58,1.35,dark,steel)
 for(let j=0;j<4;j++)stroke(`M2.46 ${7.2+j*.3}h.4`,blue,.05)
 rect(1.21,9.03,2.43,.76,panel,steel)
 display(1.36,9.27,.81)
 for(const x of [2.57,3.13])plate(circle(x,9.4,.2),dark,gold)
 tag(-2.06,8.41,'MED BAY');tag(1.57,6.68,'LAB')
 }
 return out
}
