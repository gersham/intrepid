// The wings are drawn on both plans. Count each vessel once, before
// rounding, and keep the six potable tanks off the torch circuit.
const tankServices={
 combined:{name:'Carbon + water',col:paper,fill:'url(#tankBed)',hatch:'tankMesh'},
 fresh:{name:'Crew water',col:glass,fill:'#154c77',hatch:'tankFresh'}
}
const tankNumber=new Intl.NumberFormat('en-US',{minimumFractionDigits:3,maximumFractionDigits:3})
const tankDecimal=v=>tankNumber.format(+v.toPrecision(13))
const tankLitres=v=>Math.round(v*1000).toLocaleString('en-US')+' L'
const tankPercent=v=>Math.round(v*100)+'%'
function tankTotals(cells){
 const result={count:cells.length}
 for(const key of ['volume','bed','solid','pores','water','freeWater','margin','carbonKg','waterKg','massKg']){
  result[key]=cells.reduce((n,c)=>n+c[key],0)
 }
 return result
}
const propulsionTanks=tankage.cells.filter(c=>c.kind==='combined')
const tankStock={
 propulsion:tankTotals(propulsionTanks),
 fresh:tankTotals(tankage.cells.filter(c=>c.kind==='fresh'))
}
function tankInfo(c){
 const stations=c.polygon.map(p=>p[1])
 const detail=c.kind==='fresh'?
   tankLitres(c.water)+' at '+tankPercent(tankage.waterFill)+' fill · '+tankDecimal(c.waterKg)+' kg':
   tankDecimal(c.bed)+' m³ bed at '+tankPercent(tankage.packing)+' packing · '+tankDecimal(c.carbonKg)+
   ' kg graphite ('+tankDecimal(c.solid)+' m³ solid) · '+tankDecimal(c.waterKg)+' kg water ('+tankDecimal(c.water)+
   ' m³ total, '+tankDecimal(c.pores)+' m³ in the bed and '+tankDecimal(c.freeWater)+' m³ free) · '+tankDecimal(c.margin)+' m³ margin'
 return tankServices[c.kind].name+' · '+detail+' · STA '+fixed(Math.min(...stations),3)+'–'+fixed(Math.max(...stations),3)+' m'
}
// 1 MN per tonne is 1,000 m/s². Apply the flight-control cap only after
// dividing the available thrust by the reference mass.
function tankPerformance(){
 const {units,thrustMNEach,sustainedG,reference:{dryTonnes}}=s.systems.torch
 const thrust=units*thrustMNEach
 const mass=dryTonnes+tankStock.propulsion.massKg/1000
 const withCrewWater=mass+tankStock.fresh.massKg/1000
 const acceleration=t=>Math.min(sustainedG,thrust*1000/t/9.80665)
 return {thrust,dryTonnes,mass,withCrewWater,g:acceleration(mass),gWithWater:acceleration(withCrewWater)}
}

// Both projections look down, with the bow at the top. The two colours on
// a jacket identify a shared vessel. The bar below gives actual proportions.
function tankageSheet(rooms){
 const {cells}=tankage
 const k=7,Y=station=>166+k*station
 const paint=(d,{fill,col,hatch})=>fillPath(d,fill,ink,.27)+fillPath(d,'url(#'+hatch+')',col,.115)
 let out=`<defs>
  <linearGradient id="tankBed" x1="0" x2="1" y1="0" y2="1">
   <stop offset="0" stop-color="#754421"/><stop offset=".49" stop-color="#a4622a"/>
   <stop offset=".51" stop-color="#16726b"/><stop offset="1" stop-color="#135552"/>
  </linearGradient>
  <pattern id="tankMesh" width="1" height="1" patternUnits="userSpaceOnUse">
   ${rule('M-.2 .2L.2 -.2M0 1L1 0M.8 1.2L1.2 .8','#ffce87',.075)}
  </pattern>
  <pattern id="tankFresh" width=".84" height=".84" patternUnits="userSpaceOnUse">
   ${dot(.42,.42,.155,'#a3dbff')}
  </pattern>
 </defs>`
 for(const [x,kind,title] of [[24,'combined','Combined graphite + torch water'],[282,'fresh','Crew water']]){
  out+=groupAt(x,89,k,paint(box(0,0,3.5,1.65),tankServices[kind]))+font(x+34,99,title,13,paper,'start')
 }
 out+=fillPath(box(433,89,24.5,11.55),'#152e40','#88acbf',.96)
    +font(467,99,'Hull & machinery',13,muted,'start')+scaleBar(615,92,k,10,2)
    +rule('M22 113H698')+micro(360,135,'STA',muted)

 // The two keels and the centre rule share a station origin. Keep the
 // station numbers clear even where the wingtip casings nearly meet.
 for(let j=0;j<=stern();j++){
  const y=Y(j)
  if(j%10===0||j===stern()){
   out+=rule(`M24 ${y}H348M372 ${y}H696`,'#193445',.85)
      +rule(`M348 ${y}h3M369 ${y}h3`,muted,.95)
      +micro(360,y+3.7,String(j).padStart(2,'0'),muted)
  }else if(j%5===0)out+=rule('M353 '+y+'h14','#597c91',1)
  else out+=rule('M358 '+y+'h4',edge,.85)
 }

 // Use only reference outlines and fittings here. All tank boundaries,
 // including split wing cells, come from the refit polygons below.
 const path=id=>rooms.find(r=>r.id===id).path
 let shell=fillPath(hull(),'#152e40','#88acbf',.16)
    +fillPath(path('dome'),'#204355','#88acbf',.16)
 const outlines=['med','lab','mess','capt','guest','crew','crew2','wc','spine','join','bridge',
  'core','port','stbd','eng','bay','cargoP','cargoS']
 shell+=line(outlines.map(path).join(''),'#36566b',.096)
    +fillPath(['jump','p1','p2'].map(path).join(''),'#102434','#4a687e',.102)
    +dot(0,s.lift.station,s.lift.radius,'#11273a','#56778c',.103)
 for(const side of [-1,1]){
  const suffix=side<0?'P':'S'
  shell+=fillPath(path('scoop'+suffix),'#0d2132','#7899aa',.116)
    +fillPath(path('engine'+suffix),'#0b1d2c','#66899d',.117)
    +fillPath(beamCase(side),'#1b3546','#88acbf',.136)
 }
 shell+='<g opacity=".48">'+torchDetails()+wingDetails(id=>id==='scoopP')+'</g>'
    +'<g stroke-dasharray=".86 .49">'+rule('M0 0V'+stern(),'#57798a',.09)+'</g>'
 const wings=cells.filter(c=>c.zone==='wing')
 const footprint=c=>{
  const note=c.id+' · '+c.bank+' · '+tankDecimal(c.volume)+' m³ internal · '+tankInfo(c)
     +' · outer limits '+tankDecimal(c.low)+' to '+tankDecimal(c.high)+' m'
  const p=trace(c.polygon,true), on=sel===c.id
  return '<g class="sheet-gate" data-id="'+c.id+'" data-service="'+c.kind+'" aria-current="'+on+'" aria-label="'+esc(note)+'"><title>'+esc(note)+'</title>'
    +(on?line(p,ink,.64)+fillPath(p,'#f5f5ef','#fff',.28):paint(p,tankServices[c.kind]))+'</g>'
 }
 for(const [cx,zone,heading,side] of [[184,'attic','01    /    UPPER PLAN    ·    ATTIC',1],
                                    [536,'belly','02    /    LOWER PLAN    ·    BELLY',-1]]){
  const local=cells.filter(c=>c.zone===zone),X=x=>cx+k*x
  // Show the major reserved footprints. None contributes to tank capacity.
  const keep='#8aa2b4', vacant='#0d202e'
  let reserved=''
  if(zone==='belly'){
   const {wellEdge:w,wellFore:f,wellAft:a}=s.noseGear, m=s.mainGear, p=s.escapePod
   reserved+=roundBox(-w,f,2*w,a-f,.35,vacant,keep,.103)
    +roundBox(-p.width/2,p.station-p.length/2,p.width,p.length,.71,vacant,keep,.108)
    +dot(0,p.station,.53,'none',keep,.085)
   for(const j of [-1,1]){
    const x=j*m.wellEdge/2
    reserved+=roundBox(x-m.wellEdge/2+.13,m.wellFore,m.wellEdge-.26,s.bayStairs.fore-m.wellFore,.26,vacant,keep,.103)
    for(let i=0;i<4;i++)for(let v=0;v<2;v++){
     reserved+=roundBox(x+(i-1.5)*1.714-.738,m.wellFore+.431+v*2.016,1.476,1.82,.16,'#1b3545','#698897',.078)
    }
   }
   for(let i=0;i<4;i++)for(let v=0;v<4;v++)reserved+=roundBox((i-1.5)*1.283-.534,f+.633+v*1.51,1.068,1.26,.093,'#1b3545','#698897',.073)
  }else{
   const m=s.magazine
   for(const bay of s.missionBays){
    reserved+=roundBox(-m.width/2,bay.station-m.length/2,m.width,m.length,.174,vacant,keep,.121)
     +font(0,bay.station+.52,bay.id,1.56,keep,'middle',true)
   }
  }
  for(const t of ['jump','p1','p2']){
   const room=rooms.find(r=>r.id===t)
   reserved+=font(room.x,room.y+.424,t==='jump'?'JUMP':t.toUpperCase(),1.182,keep,'middle',true)
  }
  // Wing and hull jackets can overlap in plan at different heights. Always
  // draw the selected jacket last so it remains visible in both projections.
  const projected=[...wings,...local],selected=projected.find(c=>c.id===sel)
  out+=subTitle(cx-160,135,heading,'start')+micro(cx+137,135,'FORE',aqua,'end')
     +rule(`M${cx+149} 136v-14l-4 6m4 -6l4 6`,aqua,1.5)
     +micro(cx-160,Y(0)-7,'PORT',muted,'start')+micro(cx+155,Y(0)-7,'STBD',muted,'end')
     +groupAt(cx,Y(0),k,shell+reserved+projected.filter(c=>c!==selected).map(footprint).join(''))
     +micro(cx,790,'AFT',aqua)

  // Register the cells against the same room boundaries in both views.
  out+='<g pointer-events="none">'
  const [,fore,lab,mess,,junction,bridge,core]=s.stations
  for(const [a,b,name] of [[fore,lab,'Med / lab'],[lab,mess,'Mess'],[mess,junction,'Quarters'],
                           [bridge,core,'Bridge'],[s.fuel.scoopStart,s.fuel.scoopEnd,'Intake']]){
   const x=X(-side*beam(b))-side*10
   out+=rule(`M${x+side*5} ${Y(a)+2}h${-side*5}V${Y(b)-2}h${side*5}`,'#57798e',.93)
      +font(x-8*side,Y((a+b)/2)+4,name,12,muted,side>0?'end':'start')
  }

  if(zone==='belly'){
   out+=micro(cx,Y(64.76),'LOWER',muted,'middle',9.64)
    +micro(cx,Y(66.36),'DECK',muted,'middle',9.64)
    +leader(cx-16,Y(29.46),cx-92,Y(31),'Nose gear','',muted,'end',68)
    +leader(cx-12,Y(s.escapePod.station),cx-92,Y(s.escapePod.station),'Escape pod','',muted,'end',68)
    +leader(cx-43,Y(57.41),cx-96,Y(46),'Main gear','',muted,'end',64)
   const hinge=Y(hingeStation()),width=k*s.ramp[0]/2
   out+=rule(`M${cx-width} ${hinge}h${2*width}m0 -3v6m${-2*width} 0v-6`,paper,1.2)
    +leader(cx-width,hinge,cx-88,Y(81.4),'Ramp hinge','STA '+hingeStation().toFixed(2),paper,'end',72)
  }else{
   out+=leader(cx+6,Y(s.missionBays[0].station),cx+96,Y(46),'Pack A','',muted,'start',64)
    +leader(cx+6,Y(s.missionBays[1].station),cx+92,Y(78),'Pack B','',muted,'start',68)
  }

  // Land leaders on an exposed edge. At each forebody station the first
  // intersection from the margin is visible, even on a concave footprint.
  const hits=[]
  for(let y=5;y<=41;y+=.5){
   let outer=0,cell
   for(const c of local)c.polygon.forEach(([x1,y1],j,p)=>{
    const [x2,y2]=p[(j+1)%p.length]
    if((y1>y)===(y2>y))return
    const x=side*(x1+(x2-x1)*(y-y1)/(y2-y1))
    if(x>outer){outer=x;cell=c}
   })
   if(cell)hits.push({x:outer*side,y,cell})
  }
  for(const [kind,at] of [['fresh',12],['combined',23]]){
   const hit=hits.filter(h=>h.cell.kind===kind).sort((a,b)=>Math.abs(a.y-at)-Math.abs(b.y-at))[0]
   if(!hit)continue
   const {x,y,cell}=hit
   const n=local.filter(c=>c.bank===cell.bank).length
   out+=leader(X(x),Y(y),cx+side*87,Y(at),kind==='fresh'?'Crew water':cell.bank,
      n+' tanks',tankServices[kind].col,side>0?'start':'end',72)
  }

  if(zone==='attic'){
   const sternTanks=local.filter(c=>c.bank==='Fixed tail')
   out+=leader(X(5.41),Y(81.4),cx+92,Y(81.4),'Fixed tail',sternTanks.length+' tanks',paper,'start',68)
  }
  // The open space aft of each trailing edge carries the common wing key.
  const tip=wings.flatMap(c=>c.polygon)
    .filter(([x,y])=>-side*x>s.engine.offset+s.engine.exitWidth/2&&y>=s.engine.throat)
    .sort((a,b)=>b[1]-a[1])[0]
  if(tip){
   const [x,y]=tip,u=cx-side*117
   out+=rule(`M${X(x)} ${Y(y)}V${Y(78)}L${u} ${Y(80)}v4`,'#7197ab',.96)
      +dot(X(x),Y(y),2.3,'#7197ab',ink,.86)
      +font(u,Y(80)+20,'Wings',12.5,paper)
      +font(u,Y(80)+36,wings.length+' tanks',11.5,muted)
  }
  out+='</g>'
  if(selected)out+=groupAt(cx,Y(0),k,footprint(selected))
 }
 out+=font(360,790,'Wing tanks appear twice and count once.',11.5,muted)

 return out+tankLedger()
}
function tankLedger(){
 const {propulsion:p,fresh}=tankStock
 const {bedFraction,packing,waterFill,pelletKgM3,waterKgM3}=tankage
 const pct=tankPercent,number=tankDecimal
 const tonnes=kg=>number(kg/1000)
 let out=rule('M22 806H698')+subTitle(24,830,'03    /    REFERENCE PROPELLANT LOAD','start')
    +font(696,830,'Each of the '+p.count+' propulsion tanks holds both materials.',12.5,paper,'end')
 const columns=[24,142,245,335,414,506,584,695]
 for(const [l,r,title,col] of [[24,245,'TANKS',paper],[264,414,'SOLID CARBON',amber],
      [433,584,'TORCH WATER',aqua],[603,695,'COMBINED',paper]]){
  out+=subTitle(l,855,title,'start',col)+rule(`M${l} 863H${r}`,col,1.15)
 }
 const headers=['Location','Qty','Internal m³','Solid m³','Mass t','Water m³','Mass t','Mass t']
 headers.forEach((v,i)=>out+=font(columns[i],882,v,12,muted,i?'end':'start',true))
 out+=rule('M22 890H698M22 916H698M22 942H698M22 968H698')
    +fillPath(box(22,994,676,32),'#163346')+rule('M22 994H698','#587e93',1.1)
 for(const [i,bank] of ['Wings','Upper hull','Lower hull','Fixed tail',null].entries()){
  const t=bank?tankTotals(propulsionTanks.filter(c=>c.bank===bank)):p
  const row=[bank||'Total',t.count,number(t.volume),number(t.solid),tonnes(t.carbonKg),number(t.water),tonnes(t.waterKg),tonnes(t.massKg)]
  row.forEach((v,j)=>{
   const col=bank?paper:j===3||j===4?amber:j===5||j===6?aqua:paper
   out+=font(columns[j],bank?908+26*i:1015,v,bank?12.6:13.3,col,j?'end':'start',!bank,0,j!==0)
  })
 }

 // The brackets deliberately overlap. Pore water is inside the basket
 // and part of the 49% torch-water inventory, never additional volume.
 out+=subTitle(24,1050,'04    /    FLOODED PELLET BED','start')
    +font(696,1050,'Screened baskets keep pellets out of the water feed.',12.5,paper,'end')
 const X=v=>24+672*v/p.volume
 const bracket=(a,b,y,label,col,dir)=>{
  const mid=(X(a)+X(b))/2
  return rule(`M${X(a)} ${y+dir*5}v${-dir*5}H${mid-88}M${mid+88} ${y}H${X(b)}v${dir*5}`,col,.95)
     +font(mid,y+4,label,12.1,col,'middle',true)
 }
 out+=bracket(0,p.bed,1071,pct(bedFraction)+' bed  ·  '+number(p.bed)+' m³',amber,1)
 let start=0
 for(const [value,title,fill,col] of [
   [p.solid,'GRAPHITE','#643c21',amber],[p.pores,'PORE WATER','#114c50',aqua],
   [p.freeWater,'FREE WATER','#165b5a',aqua],[p.margin,'MARGIN','#203849',paper]
 ]){
  const x=X(start),w=X(start+value)-x
  out+=fillPath(box(x,1081,w,41),fill,ink,1.5)
    +font(x+w/2,1098,pct(value/p.volume)+' '+title,11.4,col,'middle',true,.29)
    +font(x+w/2,1114,number(value)+' m³',12,paper)
  start+=value
 }
 out+=bracket(p.solid,p.solid+p.water,1132,pct(p.water/p.volume)+' water  ·  '+number(p.water)+' m³',aqua,-1)
 for(const [y,name,formula,material,density,mass,col] of [
   [1157,'Graphite',pct(bedFraction)+' bed × '+pct(packing)+' packing',p.solid,pelletKgM3,p.carbonKg,amber],
   [1178,'Torch water',pct(bedFraction)+' allocation × '+pct(waterFill)+' fill',p.water,waterKgM3,p.waterKg,aqua]
 ]){
  out+=font(24,y,name,12.6,col,'start',true)
    +font(144,y,formula+'  =  '+pct(material/p.volume)+' of liner',12.5,paper,'start')
    +font(695,y,number(material)+' m³ × '+density.toLocaleString('en-US')+' kg/m³  =  '+tonnes(mass)+' t',12.5,col,'end')
 }

 const flight=tankPerformance()
 out+=rule('M22 1191H698')+subTitle(24,1212,'05    /    CREW RESERVE','start',glass)
    +font(217,1212,fresh.count+' isolated bow tanks   ·   '+number(fresh.volume)+' m³ × '+pct(waterFill)+' fill',12.5,paper,'start')
    +font(695,1212,tankLitres(fresh.water),14,glass,'end',true)
    +font(24,1235,'Total water aboard',12.6,paper,'start',true)
    +font(217,1235,tankLitres(p.water)+' propulsion   +   '+tankLitres(fresh.water)+' crew',12.5,paper,'start')
    +font(695,1235,tankLitres(p.water+fresh.water),14,paper,'end',true)
    +rule('M22 1248H698')+subTitle(24,1270,'06    /    AT '+flight.thrust+' MN','start')
    +font(217,1270,flight.dryTonnes.toLocaleString('en-US')+' t dry + '+tonnes(p.massKg)+' t propellant  =  '+number(flight.mass)+' t',12.5,paper,'start')
    +font(695,1270,number(flight.g)+' g',14,paper,'end',true)
    +font(24,1293,'With crew water',12.6,glass,'start',true)
    +font(217,1293,number(flight.withCrewWater)+' t including the crew reserve',12.5,paper,'start')
    +font(695,1293,number(flight.gWithWater)+' g',14,glass,'end',true)
 return out
}
