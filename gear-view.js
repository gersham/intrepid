function gearMount(p){
 const {pivot,depth,nose,side}=p,top=nose ? .298 : .12
 let out=`<g transform="translate(${pivot} 0)">`
 if(side){
  for(const j of [-1,1])out+=line(`M${j*1.46} ${top}V${depth}`,'#7694ab',.34)
 }else{
  out+=`<path d="M-1.06 ${top}H.79v.27L.44 ${depth+.29}H-.44L-1.06 ${top+.31}Z" stroke="#9cb4c6" stroke-width=".045" fill="#344f63"/>`
  out+=line(`M-.95 ${top+.12}L0 ${depth}L.65 ${top+.12}M0 ${top}V${depth}`,'#122939',.15)
 }
 return out+line(`M${side?-1.91:-1.11} ${top+.068}H${side?1.91:.83}`,'#a3bece',.136)+'</g>'
}
function gearLeg(p){
 const {pivot,depth,angle,length:L,x,y,padAngle,padDrop:h,nose,side}=p
 const edge='#abc4d4',dark='#102535',gold='#ffbf66'
 const plate=(d,fill,stroke=edge)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width=".04"/>`
 const joint=(a,b,r)=>plate(circle(a,b,r),dark)+plate(circle(a,b,r*.81),'#456279')+plate(circle(a,b,r*.46),gold,dark)+plate(circle(a,b,r*.25),dark,dark)
 const r=nose ? .59 : .63
 const w=side?p.halfLength:nose?p.halfPad:p.hingeOffset
 let out=`<g transform="translate(${pivot} ${depth}) rotate(${angle*180/Math.PI})">`
 if(side){
  // Looking along the main pan, the two girders flank the feed lines.
  out+=plate(box(0,-.33,L,.66),dark)
  for(const j of [-1,1]){
   out+=line(`M0 ${j*.15}H${L}`,'#a27b52',.13)
   out+=plate(box(.13,j*.688-.39,L-.25,.78),'#49667d')
   out+=plate(box(.53,j*.688-.26,L-1.06,.52),dark)
   out+=plate(box(L/2-.18,j*.688-.16,.36,.32),gold,gold)
  }
  for(const u of [0,L]){
   out+=plate(box(u-.5,-1.61,1,3.22),'#46637a')
   for(const j of [-1,1])out+=plate(box(u-.42,j*1.6-.21,.84,.42),dark,gold)
  }
 }else{
  out+=plate(box(0,-r,L,2*r),'#415d72')
  out+=plate(box(.44,-.48,L-.88,.96),dark,'#6d8da1')
  for(const j of [-1,1]){
   out+=line(`M.53 ${j*.38}L${L-.49} ${-j*.38}`,j<0?'#6d8899':edge,.157)
   for(const u of [.53,L-.49])out+=plate(circle(u,.38*j,.109),gold,dark)
  }
 }
 out+='</g>'
 // The pan profile is measured upward from the rubber contact plane.
 const pan=(a,b,n,drop,top=.4,tread=a)=>{
  let q=plate(`M${a} ${drop-.29}l.115 ${.29-top}H${b-.115}L${b} ${drop-.29}Z`,'#597487')
  q+=plate(box(a,drop-.29,b-a,.106),gold,gold)
  const pitch=(b-tread)/n
  for(let j=0;j<n;j++){
   const cx=tread+(j+.5)*pitch,l=cx-pitch*.5+.047,r=cx+pitch*.5-.047
   q+=plate(`M${l} ${drop-.131}H${r}l-.057 .131H${l+.057}Z`,dark,'#94b3c4')
   q+=plate(box(cx-.131,drop-.235,.262,.083),'#5c7685','#9eafa9')+joint(cx,drop-.17,.084)
   for(let i=1;i<5;i++)q+=line(`M${l+(r-l)*i/5} ${drop}v-.056`,'#7898a9',.035)
  }
  return q
 }
 out+=`<g transform="translate(${x} ${y}) rotate(${padAngle*180/Math.PI})">`
 const toe=side?w-.16:nose?w-.305:w-.216,heel=nose?1.735:toe
 out+=plate(`M-.235 -.29H.235L${heel} ${h-.49}V${h-.36}H${-toe}V${h-.49}Z`,'#486478')
 for(const edge of [-toe,heel])out+=line(`M${Math.sign(edge)*.29} 0L${edge} ${h-.405}`,'#263d51',.12)
 out+=side||nose?pan(-w,w,side?3:4,h):pan(.152-w,w-.04,1,h,.45)
 out+='</g>'
 if(!side){
  for(const wing of p.wings){
   out+=`<g transform="translate(${wing.x} ${wing.y}) scale(${wing.side} 1)">`
   out+=pan(.151,wing.span,2,p.hingeHeight,.445,wing.side<0?p.hingeHeight+.024:.037)
   // The stay runs down to the spar, folding flat along it at retraction.
   const phase=Math.min(1,Math.max(0,(gearProgress-.8)/.16)),u=phase*phase*(3-2*phase)
   const a=.926-.977*u,angle=u*Math.atan2(.574,1.837),b=a+Math.hypot(1.837,.574)*Math.cos(angle)
   const z=p.hingeHeight-.483
   out+=line(`M${a} ${z-Math.hypot(1.837,.574)*Math.sin(angle)}L${b} ${z}`,'#a0b9c5',.165)
   out+=joint(b,z,.126)+joint(0,0,.133)+'</g>'
  }
  out+=joint(pivot,depth,r)+joint(x,y,.539)
 }
 return out
}
function gearSection(){
 const gold='#ffca79',mint='#72dfcd',steel='#a5bbcc'
 const rect=(x,y,w,h,fill,stroke=steel)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width=".035"/>`
 const title=(y,v,c=mint)=>text(360,y,v,13,c)
 const t=gearProgress
 const main=gearPose(t),nose=gearPose(t,true)
 const sweep=isNose=>{
  const a=gearPose(0,isNose),b=gearPose(1,isNose)
  return `<g opacity=".15">${gearLeg(t===0?b:a)}</g><g stroke-dasharray=".13 .12">`
   +line(`M${a.x} ${a.y}A${a.length} ${a.length} 0 0 0 ${b.x} ${b.y}`,gold,.04)+'</g>'
 }
 const {wellEdge}=main
 const shoeSize=p=>gearFootprint(p.nose).map(v=>v.toFixed(2)).join(' × ')+' m'
 const keel=mechanicalDepth(main.station)
 let r=title(24,`MAIN GEAR   /   TRANSVERSE AT ${main.station} m`)+'<g transform="translate(360 124) scale(30)">'
 r+=rect(-8.28,-1.9,16.56,1.9,'#172c3b')+rect(-3.8,-1.9,7.6,1.9,'#253c51')
 const chine=6.29,shoulder=8.06
 const inner=keel*.86,outer=keel*.63
 const rim=inner+(outer-inner)*(wellEdge-chine)/(shoulder-chine)
 const profile=`M0 ${keel}L2.05 ${keel*.98}L${chine} ${inner}L${wellEdge} ${rim}`
 r+=text(0,-.91,'ENGINEERING',.415)+text(0,-.32,'GEAR BAY BELOW',.27,mint)
 for(const side of [-1,1]){
  r+=`<g transform="scale(${side} 1)">`
  r+=rect(3.8,-1.9,1.5,1.9,'#16464b')
  r+=`<path d="${profile}V.12H0Z" fill="#102537"/>`
  r+=line(`M8.28 0L${shoulder} ${outer}L${wellEdge} ${rim}V0`,steel,.06)
  r+=gearMount(main)
  if(!t)r+=line(profile,steel,.07)
  r+=sweep(false)+gearLeg(main)+'</g>'
  r+=text(side*6.71,-.84,'Torch access',.29,steel)+text(side*4.55,-.84,'Passage',.3,mint)
 }
 if(t===1)r+=line('M-11.42 5H11.42',steel,.045)
 r+='</g>'+title(313,'15 ARTICULATED BLOCKS PER MAIN SHOE    /    SLIDING STAYS')
 r+=title(346,`Shoes ${shoeSize(main)}   /   Fixed legs ${main.length.toFixed(2)} m   /   ${(2*main.pivot).toFixed(2)} m stance`,steel)
 r+=line('M26 377H694','#314655',1)+title(414,'NOSE GEAR    /    16 BLOCKS    /    FORWARD OF RESCUE POD')
 const {wellFore,wellAft}=nose
 r+='<g transform="translate(360 490) scale(34) translate(-32 0)">'
 r+=rect(24,-1.6,16,1.6,'#172c3b')+rect(s.stations[6],-1.6,s.stations[7]-s.stations[6],1.6,'#253c51')
 r+=text((s.stations[6]+s.stations[7])/2,-.68,'BRIDGE',.38)+text(26.5,-.68,'← FORE',.34,mint)+text(39.32,-.68,'AFT →',.34,mint)
 r+=rect(wellFore,.298,wellAft-wellFore,mechanicalDepth(nose.station)-.298,'#102537','none')
 r+=line(`M24 ${mechanicalDepth(24)}L${wellFore} ${mechanicalDepth(wellFore)}V0M${wellAft} 0V${mechanicalDepth(wellAft)}L40 ${mechanicalDepth(40)}`,steel,.07)
 r+=groupAt(s.escapePod.station,0,1,podSide())+gearMount(nose)
 if(!t)r+=line(`M${wellFore} ${mechanicalDepth(wellFore)}L${wellAft} ${mechanicalDepth(wellAft)}`,steel,.07)
 r+=sweep(true)+gearLeg(nose)
 if(t===1)r+=line('M24 5H40',steel,.045)
 return r+'</g>'+title(697,`Shoe ${shoeSize(nose)}   /   Fixed leg ${nose.length.toFixed(2)} m   /   90° aft swing at ${nose.station} m`,steel)
}
