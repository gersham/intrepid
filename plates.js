// Screen, SVG and print share one set of plates. Geometry is in ship metres.
// Dimension strings, leader lines and type use screen-independent sheet units.
const ink='#091622',paper='#e5f1f6',muted='#9ab6c6',aqua='#75e5cf',amber='#ffbe73',glass='#7cd9ff',edge='#325065'
const face='Liberation Sans,Arial,sans-serif'
const rule=(d,c=edge,w=1)=>line(d,c,w)
const groupAt=(x,y,k,body)=>`<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`
const fillPath=(d,f,c='none',w=.045)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
const roundBox=(x,y,w,h,r,f,c='none',sw=.03)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${c}" stroke-width="${sw}"/>`
const dot=(x,y,r,f,c='none',sw=.04)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="${sw}"/>`
const trace=(verts,closed=false)=>'M'+verts.map(p=>p.join(' ')).join('L')+(closed?'Z':'')
const fixed=(n,d=2)=>String(+n.toFixed(d))
const fitLabel=(v,w,size)=>Math.min(size,w/Math.max(.6,[...v].reduce((n,c)=>n+('MW@#'.includes(c)?.94:'il .,:|!'.includes(c)?.29:/[A-Z]/.test(c)?.71:.56),0)))
const idText=(id,short)=>s.rooms[id]===defaults.rooms[id]?(short||s.rooms[id]):s.rooms[id]
const active=id=>id&&id===sel
const font=(x,y,v,n=12,c=paper,a='middle',bold=false,spacing=0,mono=false)=>
 `<text x="${x}" y="${y}" fill="${c}" font-size="${n}" font-weight="${bold?700:400}" letter-spacing="${spacing}" text-anchor="${a}" font-family="${mono?'Liberation Mono,monospace':face}">${esc(v)}</text>`
const micro=(x,y,v,c=muted,a='middle',n=10.5)=>font(x,y,v,n,c,a,false,.85,true)
const roomGroup=(id,d)=>`<g class="room" data-id="${id}" pointer-events="visiblePainted"><title>${esc(s.rooms[id])}</title>${d}</g>`
const backdrop=(w,h)=>`<defs>
 <pattern id="gapFill" width=".43" height=".43" patternUnits="userSpaceOnUse"><path d="M0 .43L.43 0" stroke="#30536a" stroke-width=".026"/></pattern>
 <linearGradient id="glass" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#4aa6cd"/><stop offset=".45" stop-color="#bcf8ff"/><stop offset="1" stop-color="#5fc8fe"/></linearGradient>
 <linearGradient id="air" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#233d4f"/><stop offset="1" stop-color="#112432"/></linearGradient>
 <clipPath id="viewport"><rect x="0" y="73" width="${w}" height="${h-120}"/></clipPath>
 </defs><rect width="${w}" height="${h}" fill="${ink}"/>`
const compass=`<path d="M0 -13L9 8L0 4L-9 8Z" fill="none" stroke="${aqua}" stroke-width="1.7"/><path d="M0 -7V13M-6 13L0 10L6 13" fill="none" stroke="${aqua}" stroke-width="1.2"/>`
const sheetViews={
 main:['main','General arrangement','bridge',1352],
 bay:['vehicle-bay','Vehicle bay & freight','bay',900],
 flight:['bridge','Bridge','bridge',815],
 mess:['lounge','Mess & lounge','mess',712],
 lift:['lift','Ground-access airlock','lock',806],
 side:['side','Longitudinal section','jump',848],
 quarters:['quarters','Quarters & hygiene','crew',809],
 guest:['guest','Office & guest cabin','guest',966],
 clinic:['clinic','Medical & laboratory','med',714],
 bridge:['access','EVA & side access','join',656],
 workshop:['workshop','Workshop & stairs','eng',952],
 loading:['loading','Aft cargo hatches','cargoP',910],
 machinery:['machinery','Drive & power plants','service',744],
 torches:['engines','Plasma torches','engineP',1136],
 scoops:['scoops','Atmospheric intake','scoopS',680],
 arms:['armament','Modular mission bays','magazine',844],
 cuts:['sections','Transverse sections','jump',848],
 gear:['gear','Landing gear','eng',846],
 tubes:['tubes','Jeffries tubes','shaftS1',1150],
 refuel:['refuel','Ground refuelling','scoopS',1194],
 airframe:['airframe','Outer hull','dome',1124],
 rescue:['escape-pod','Escape pod','bridge',890],
 drones:['launch-deck','Launch & service deck','magazine',936],
 tankage:['tankage','Carbon & water tankage','tankP1',1352]
}
// These alternate plates are also URL fragments for the interactive plan.
const sheetPresets={
 'dorsal-open':['arms'],'dorsal-closed':['arms',{open:false}],
 'compact-open':['arms',{small:true}],'compact-closed':['arms',{small:true,open:false}],
 'bridge-seats':['flight',{jump:true}],
 'quarters-night':['quarters',{bunks:1}],'guest-night':['guest',{bunks:1}],
 'workshop-seats':['workshop',{workshop:true}],
 'loading-closed':['loading',{shut:true,hatches:0}],'loading-turning':['loading',{hatches:.52}],
 'vehicle-bay-closed':['bay',{shut:true,hatches:0}],'lift-stowed':['lift',{down:0}],
 'side-stowed':['side',{shut:true,down:0}],'side-compact':['side',{small:true}],
 'gear-stowed':['gear',{gear:0}],
 'main-stowed':['main',{shut:true,down:0,hatches:0}],
 'side-night':['side',{bunks:1}], 'guest-turning':['guest',{bunks:.5}]
}
function frameTitle(){
 const [key,title,id,h]=sheetViews[detail],number=String(Object.keys(sheetViews).indexOf(detail)+1).padStart(2,'0')
 const shipName=(s.name+'   /   '+s.shipClass).toUpperCase()
 const cell=tankById.get(sel)
 const [first,second]={
  main:['88.20 m overall    /    45.61 m over fittings','CREW  0.00 m     BAY  −2.50 m'],
  bay:[fixed(s.bayWidth)+' × 14 m    /    '+fixed(s.bayHeight)+' m high','DECK 02     STA 59.80 – 80.05'],
  flight:['7.60 × 7.85 m    /    3 stations','DECK 01     STA 30.55 – 38.40'],
  mess:['Wardroom, galley and lounge','DECK 01     STA 10.00 – 16.00'],
  lift:['Ø '+(s.lift.radius*2).toFixed(2)+' m    /    '+s.lift.travel.toFixed(2)+' m travel','FORE LOCK     STA 02.00'],
  side:['88.20 m overall    /    8.50 m plant span','STEPPED CUT     FORE AT LEFT'],
  quarters:['3 crew    /    2 guest berths','DECK 01     STA 16.00 – 29.00'],
  guest:['2 folding bunks    /    shared head','DECK 01     STA 22.35 – 29.00'],
  workshop:['12 closed risers per flight    /    2.50 m fall','DECK 01 – 02     STA 54.80 – 61.00'],
  loading:['2.80 × 6.60 m    /    100° swing','DECK 02     STA 80.05'],
  clinic:['Shared fore passage','DECK 01     STA 04.00 – 10.00'],
  bridge:['Twin suit rooms and docking locks','DECK 01     STA 29.00 – 42.00'],
  tubes:['Four ladders    /    two service levels','ACCESS     STA 06.38 – 82.84'],
  machinery:[s.systems.power.plants+' × '+s.systems.power.maxGWEach+' GW    /    '+s.systems.jump.drawGW+' GW in jump','SYSTEMS     STA 42.00 – 54.80'],
  torches:['Twin '+s.engine.length+' m cores    /    '+s.engine.nozzle+' m nozzles','PROPULSION     STA '+(s.engine.throat-s.engine.length).toFixed(2)+' – '+(s.engine.throat+s.engine.nozzle).toFixed(2)],
  tankage:cell?[tankDecimal(cell.volume)+' m³ internal   /   '+tankDecimal(cell.massKg)+' kg',
    (cell.id+'   /   '+(cell.kind==='fresh'?'Bow':cell.bank)+'   /   '+tankServices[cell.kind].name).toUpperCase()]:
    [tankage.cells.length+' tanks    /    '+tankStock.propulsion.count+' combined    /    '+tankStock.fresh.count+' crew','STATIONS    /    METRES AFT OF BOW'],
  airframe:['88.20 m overall    /    45.61 m span','FLIGHT     GEAR STOWED'],
  refuel:['Two torch supplies    /    Two plant ports','VENTRAL     P 01   +   S 02'],
  scoops:['Starboard recovery plant','INTAKE     STA 45.00 – 51.50'],
  arms:[(compact?'16 cells    /    compact option':'72 cells    /    1 sensor cartridge'),'DORSAL     STA '+missionPacks().map(m=>m.station.toFixed(2)).join(' + ')],
  rescue:['Six couches    /    two independent seals','KEEL    STA '+s.escapePod.station.toFixed(3)],
  drones:['Bow hatches and foredeck magazine','DORSAL    STATIONS IN METRES'],
  cuts:['Jump drive and power plants','SECTIONS    A–A   /   B–B'],
  gear:[`Three skids    /    ${(s.mainGear.pivot*2).toFixed(2)} m stance`,`UNDERCARRIAGE     STA ${s.landingGear[0][1]} & ${s.landingGear[1][1]}`]
 }[detail]
 return groupAt(33,36,1.16,compass)
  +font(60,25,shipName,fitLabel(shipName,327,11),aqua,'start',true,1.5)
  +font(59,54,title,24,paper,'start',true,-.3)
  +micro(695,25,second,muted,'end')+font(695,52,first,14,paper,'end')
  +rule('M22 72H698M22 '+(h-46)+'H698')+rule('M22 72H74M22 '+(h-46)+'h20',aqua,2)
  +micro(24,h-18,'SC-07    /    '+number,aqua,'start',10.8)
}
function frameFoot(){
 const h=sheetViews[detail][3],y=h-18
 let body=''
 if(detail==='main'||detail==='bay'){
  body+=rule(`M157 ${y-4}h20m-20 -4v8m20 -8v8`,aqua,2)+font(184,y,'Door',12,paper,'start')
  body+=rule(`M233 ${y-6}h21m-21 4h21`,glass,1.6)+font(261,y,'Window',12,paper,'start')
  body+=rule(`M330 ${y-4}h22l-5 -4m5 4l-5 4`,amber,1.8)+font(359,y,'Down',12,paper,'start')
  body+=font(695,y,detail==='main'?'Stations measured aft from bow datum':'Dashed line    /    2 m around the APC',12,muted,'end')
 }else{
  const note={
   flight:'Side doors open directly onto both passages at station 34.08',
   mess:'Exterior camera feed above the curved settee',
   quarters:'Three en suite heads    /    Shared facilities opposite the guest office',
   guest:'Both bunks fold against the port wall',
   workshop:'A pressure lock separates each stair from the crew deck',
   loading:'Each hatch swings clear of the ramp around its outboard hinge',
   clinic:'The centre passage links the airlock and mess',
   bridge:'The bridge, both inner doors and both docking collars share a centreline',
   side:'Port rooms and plant in section    /    Gear projected',
   lift:'Gates and pressure leaves seal before the cabin moves',
   tubes:'The four ladder hatches open inside the stores. Seal the hatch before climbing.',
   machinery:'Three grated crossings serve both sides of the drive and the plant banks',
   torches:s.systems.torch.units+' × '+s.systems.torch.thrustMNEach+' MN    /    '+s.systems.torch.sustainedG+' g control limit    /    Four louvres per 5.60 × 2.25 m exit',
   tankage:'Both reference masses exclude cargo. Flight controls limit acceleration to '+s.systems.torch.sustainedG+' g.',
   airframe:'Projected from the flight model    /    Details at enlarged scales',
   refuel:'Four independent covers. Confirm all four seals before lift-off.',
   scoops:'Hydrogen from the scoops or methane cracking bypasses storage.',
   gear:'Dashed arcs trace each axle. The wing panels stay level as the main saddles turn.',
   arms:compact?'Original compact fit above the workshop':'Each bay accepts a missile pack or a survey cartridge',
   drones:'Bow probes launch outboard. Dashed outlines mark the two lower wing mounts.',
   rescue:'The lower shield leaves with the capsule. The deck seal stays on the ship.',
   cuts:'Cross sections looking forward    /    Port at left'
  }[detail]
  body+=font(695,y,note,12.5,muted,'end')
 }
 return body
}
function scaleBar(x,y,k,metres,unit=1){
 let out=''
 for(let j=0;j<metres/unit;j++)out+=fillPath(box(x+j*unit*k,y-4,k*unit,4),j%2?'#244459':'#a4c5d7',muted,.7)
 return out+font(x,y+13,'0',11,muted)+font(x+k*metres,y+13,metres+' m',11,muted)
}
function leader(x,y,end,ty,v,sub='',c=paper,anchor=end>x?'start':'end',max=144,id=null){
 const dir=anchor==='start'?1:-1,edgeX=end-dir*7,dx=Math.min(Math.abs(ty-y),Math.abs(x-edgeX)*.58)
 const d=`M${x} ${y}L${x+dir*dx} ${ty}H${edgeX}`
 const emph=active(id)
 const link=emph?amber:'#7197ab',label=emph?amber:c
 const body=`<g opacity=".78">${rule(d,ink,2.7)}${rule(d,link,.92)}</g>`+dot(x,y,2.35,link,ink,.9)
   +font(end,ty+4.1,v,fitLabel(v,max,12.5),label,anchor,emph)
   +(sub?font(end,ty+19,sub,fitLabel(sub,max,11.4),muted,anchor):'')
 return id?roomGroup(id,body):body
}
function dimension(x,y,length,v,angle=0,c=muted,shift=-6){
 return `<g transform="translate(${x} ${y}) rotate(${angle})">`+rule(`M0 0H${length}M0 -5V5M${length} -5V5`,c,.9)
  +font(length/2,shift,v,fitLabel(v,length-3,12),c)+'</g>'
}
function subTitle(x,y,v,a='middle',c=aqua){return font(x,y,v,11.6,c,a,true,.9)}
function outlineGrid(k,ox,oy,h){
 let d='',major=''
 for(let i=Math.floor(-ox/k);ox+i*k<720;i++){
  const x=ox+i*k,l=`M${x} 72V${h-46}`
  if(i%5===0)major+=l;else d+=l
 }
 for(let i=Math.ceil((72-oy)/k);oy+i*k<h-46;i++){
  const y=oy+i*k,l=`M0 ${y}H720`
  if(i%5===0)major+=l;else d+=l
 }
 return rule(d,'#102736',.54)+rule(major,'#173343',.76)
}
function planFill(r){
 const id=r.id
 if(r.kind==='equipment')return '#25374b'
 if(r.kind==='fixture')return '#7a5039'
 if(id.startsWith('shaft'))return '#493626'
 if(id.startsWith('baylock'))return '#3b4947'
 if(id.startsWith('store'))return id.endsWith('4')?'#283e53':'#233d41'
 if(id.startsWith('probe'))return '#1f4751'
 if(id==='dome')return '#114357'
 if(r.elevation<0)return id==='bay'?'#1a3042':id==='ramp'?'#324250':'#23374b'
 if(id.startsWith('scoop'))return '#164567'
 if(id.startsWith('tank'))return '#123d42'
 if(id.startsWith('tip'))return '#493137'
 if(id.startsWith('eva'))return '#253f57'
 if(id.startsWith('lock'))return '#21464c'
 if(['service','join','forward','spine','port','stbd'].includes(id))return '#154448'
 return ['engineP','engineS','core','eng'].includes(id)?'#223347':'#183444'
}
function probeDoors(bank){
 const c=active(bank.id)?amber:aqua
 return bank.hatches.map(h=>fillPath(trace(h,true),'#102430',c,.086)+line(trace(h.slice(0,2)),c,.145)).join('')
}
function planGeometry(rooms,ids=null){
 const keep=id=>!ids||ids.includes(id)
 const wall=detail==='main'?.11:detail==='bay'?.07:detail==='torches'?.078:.058
 let out=ids?'':fillPath(hull(),'#102537','#81a5bc',.147)+fillPath(hull(),'url(#gapFill)')
 const pathFor=r=>{
  if(r.id==='ramp'&&closed)return box(-s.ramp[0]/2,hingeStation(),s.ramp[0],rampProjection(true))
  if(r.id==='tipP'||r.id==='tipS')return beamCase(r.id==='tipP'?-1:1)
  return r.path
 }
 // One pressure envelope. Draw only the returns beside the stairs and
 // the ramp, while keeping each zone selectable in the register.
 const boundary=r=>{
  const fore=bayFore(),aft=hingeStation(),b=s.bayWidth/2
  if(r.id==='bay')return `M${-b} ${fore}H${b}M${-b} ${aft}H${b}`
  if(r.id==='cargoP'||r.id==='cargoS'){
   const i=r.id==='cargoP'?-1:1
   return `M${i*b} ${fore}V${s.cargoFore}H${i*s.cargoEdge}V${s.cargoEnd}H${i*b}V${aft}`
  }
  return pathFor(r)
 }
 for(const r of rooms){
  if(r.kind==='overhead'||!keep(r.id))continue
  const d=pathFor(r),edge=boundary(r)
  out+=roomGroup(r.id,edge===d?fillPath(d,planFill(r),'#a9c6d5',wall):
   fillPath(d,planFill(r))+line(edge,'#a9c6d5',wall))
 }
 const crew=!ids||ids.some(id=>['bridge','mess','med','lab',...Object.keys(s.accommodation)].includes(id))
 out+='<g pointer-events="none">'
 if(crew)out+=crewFittings(keep)
 if(keep('lock'))out+=liftPlan(liftProgress)
 if(keep('jump')||keep('core')||keep('eng'))out+=plantDetails(keep)
 if(keep('engineP'))out+=torchDetails()
 if(keep('scoopS'))out+=wingDetails(keep)
 if(keep('storeP1')||keep('storeP2')||keep('dome'))out+=storageDetails(keep)
 if(keep('evaP'))out+=suitRacks()
 if(keep('join'))out+=dot(0,s.crossroads.rescue,.555,'#172936',amber,.069)+line(circle(0,s.crossroads.rescue,.38),'#c18c51',.044)
 if(keep('bay'))out+=detail==='workshop'?stairPlan()+observationWindows():bayLevel()
 if(keep('ramp'))out+=rampPlan()
 if(keep('service'))out+=serviceOpenings()
 for(const side of [-1,1]){
  const bank=probePlan(side)
  if(keep(bank.id))out+=roomGroup(bank.id,probeDoors(bank))
 }
 const selected=rooms.find(r=>active(r.id)&&r.kind!=='overhead'&&keep(r.id))
 if(selected&&sel!=='service')out+=line(boundary(selected),amber,wall*1.4)
 out+=doors(keep)
 return out+'</g>'
}
function localPlan(rooms,ids,k,cx,cy,extra=''){
 const h=sheetViews[detail][3]
 return outlineGrid(k,cx,cy,h)+groupAt(cx,cy,k,planGeometry(rooms,ids))+extra
}

// Forebody leaders sit on two quiet margins. Aft labels fan out beyond the
// crank, leaving the centre clear for the twin torches and vehicle deck.
function generalSheet(rooms){
 const k=11.15,ox=360,oy=124,X=x=>ox+x*k,Y=y=>oy+y*k
 let out=outlineGrid(k,ox,oy,sheetViews.main[3])
 out+=groupAt(ox,oy,k,planGeometry(rooms))
 out+=micro(25,104,'PORT',aqua,'start')+micro(695,104,'STARBOARD',aqua,'end')
 out+=scaleBar(27,145,k,5)+micro(28,183,'1 m GRID',muted,'start')
 out+=micro(695,145,'FORE',muted,'end')+rule('M645 153V128l-5 8m5 -8l5 8',aqua,1.6)
 const label=(id,i,x,y,loc=y,lane=161,short,sub='',c=paper)=>{
  const end=ox+i*lane
  out+=leader(X(i*x),Y(y),end,Y(loc),id==='mess'&&i>0?short:idText(id,short),sub,c,i===1?'start':'end',343-lane,id)
 }
 label('dome',1,1.4,-1.05,-1.05,121)
 label('lock',-1,1.46,2,2,116,'Ground airlock',liftProgress===0?'Car at deck':'Ø 3.02 m  /  lift',aqua)
 label('probeS',1,3.04,5.6,1.77,121,'Probe hatches S','',aqua)
 label('forward',1,0,4.55,4.55,121)
 label('med',-1,2.64,7.31,7.31,116)
 label('lab',1,2.82,7.22,7.22,121,'Survey laboratory')
 label('probeP',-1,3.766,9.4,10.05,116,'Probe hatches P','',aqua)
 label('mess',-1,3.6,12.93,12.93,116,'Wardroom','Six seats')
 label('mess',1,3.59,11.45,11.45,121,'Galley')
 label('mess',1,4.13,14.592,14.592,121,'Lounge','3.20 m exterior screen',glass)
 label('spine',-1,.18,16.94,16.94,116,undefined,fixed(s.passage)+' m wide',aqua)
 label('capt',-1,4.97,20.47,20.47,116,'Captain’s cabin','Double berth')
 label('crew',1,4.64,17.64,17.64,121,'Crew 01','Single berth')
 label('crew2',1,4.82,22.66,22.66,121,'Crew 02','Single berth')
 label('guest',-1,4.916,24.536,24.536,116,'Office / guest','2 folding bunks',amber)
 label('wc',1,2.586,27.891,27.891,121,'Shared head')
 label('join',-1,3.21,29.79,29.79,116,'Junction  /  Roof lift')
 for(const i of [-1,1]){
  const p=i===1?'S':'P'
  label('store'+p+1,i,6.32,30.58,i<0?31.42:30.12,150)
  label('lock'+p,i,7.68,34.08,i<0?33.44:32.18,150)
  label('weapons'+p,i,7.49,37.24,i<0?35.42:34.22,150)
  label('eva'+p,i,6.79,39.43,39.46,164)
  label(i<0?'port':'stbd',i,4.55,41.35,41.35,164,i===1?'Starboard passage':undefined,'',aqua)
  label('store'+p+2,i,7.52,43.74,43.74,164)
  label('scoop'+p,i,11.51,47.04,46.91,193,'Intake scoop','',glass)
  label('shaft'+p+2,i,s.tubes.x,s.tubes.ladders[1],49.2,206,'Aft ladder','Both levels',aqua)
  label(i<0?'p1':'p2',i,2.9,51.04,51.04,208)
  label('engine'+p,i,11.94,54.7,53.86,227,i>0?'Starboard torch':'Port torch',i>0?'19 m core':'',amber)
  label('tank'+p+1,i,8.41,61.11,57.51,243,'Tanks '+p+'1')
  label('store'+p+4,i,9.53,56.55,59.52,242,'Torch access',undefined,amber)
  label('tip'+p,i,21.24,62.52,62.52,263,i>0?'Stbd beam':'Port beam','',amber)
  label('tank'+p+2,i,16.39,66.21,66.21,263,'Tanks '+p+'2')
  label('cargo'+p,i,6.25,76.32,78.32,173,i<0?'Port hold':'Starboard hold',i<0?'Mule + bike  /  2 TEU':'Aegis + bike  /  2 TEU')
 }
 label('bridge',1,3.44,36.57,36.29,150,undefined,'3 stations  /  4 jump seats',glass)
 label('core',-1,2.81,40.2,37.27,150,'Avionics')
 label('jump',-1,2.21,45.15,45.23,184)
 label('service',1,3.12,48.4,45.23,184,'Service runs')
 label('eng',-1,3.17,56,55.71,233,'Workshop')
 label('bay',-1,3.2,69.13,69.13,263,'Vehicle bay',fixed(s.bayWidth)+' × 14 m',aqua)
 out+=leader(X(1.04),Y(70.73),623,Y(70.73),'Survey APC','8 × 8',paper,'start',80,'bay')
 out+=leader(X(-s.ramp[0]/2+.1),Y(75),97,Y(74.63),'Hinge','STA 75.00',amber,'end',80,'ramp')
 out+=leader(X(s.ramp[0]/2-.1),Y(78.963),502,Y(82.666),idText('ramp'),closed?'Raised':'Deployed',amber,'start',176,'ramp')
 const ribs='M-4.69 77.49H-2.53M2.53 77.49H4.69M-3.41 85.86L-4.02 80.5M3.41 85.86L4.02 80.5M-4.02 80.5H-2.51M4.02 80.5H2.51'
 out+=groupAt(ox,oy,k,line(ribs,'#527087',.074))
 const hatch=hatchPose(hatchProgress)
 out+=leader(X(-hatch.x),Y(hatch.y),205,Y(81.84),'Freight hatches',hatchProgress?fixed(hatch.angle,1)+'° open':'Closed',amber,'end',166,'cargoP')
 out+=leader(X(-3.47),Y(84.96),221,Y(84.96),'Fixed tail','Single upsweep',aqua)
 out+=dimension(X(-beam(stern())),Y(stern())+13,2*beam(stern())*k,fixed(2*beam(stern()),2)+' m',0,muted,14)
 out+=micro(695,Y(stern())+4,'AFT    /    STA 86.00',muted,'end')
 out+=rule('M22 1165H698M360 1178V1288')
 for(const shut of [false,true]){
  const x=shut?402:57,scale=9.1,base=1246
  out+=subTitle(x,1185,shut?'02    /    SEALED':'01    /    DEPLOYED','start',closed===shut?amber:aqua)
  out+=font(x+259,1185,shut?'Ramp to fixed roof':'Ramp to apron',12,muted,'end')
  out+=rule(`M${x-5} ${base+5*scale}h270`,'#5a798a',.9)
  out+=groupAt(x-bayFore()*scale,base,scale,vehicleElevation(shut))
 }
 return out
}
function crewSheet(rooms){
 let k,cx=360,oy,ret='',ids=[]
 if(detail==='flight'){
  k=58.4;oy=164-k*s.stations[6]
  const Y=y=>oy+k*y
  const y=Y(s.bridge.exitStation)
  ret+=subTitle(360,101,'WRAPAROUND VIDEO WALL')
  ret+=font(360,121,s.bridge.screen.map(x=>x.toFixed(2)).join(' × ')+' m    /    continuous display',13,glass)
  ret+=rule(`M${cx-s.bridge.screen[0]*k/2} 143h${s.bridge.screen[0]*k}M${cx-s.bridge.screen[0]*k/2} 139v16M${cx+s.bridge.screen[0]*k/2} 139v16`,glass,1.09)
  ret+=micro(94,122,'PORT',aqua)+micro(626,122,'STARBOARD',aqua)
  ret+=dimension(29,Y(s.stations[7]),(s.stations[7]-s.stations[6])*k,'7.85 m',-90)
  ret+=dimension(683,y+1.42*k/2,1.42*k,'1.42 m',-90,aqua,13)
  ret+=subTitle(360,659,'CAPTAIN    /    +0.20 m')
  ret+=font(360,683,'Helm and operations wells    /    −0.18 m',13,paper)
  ret+=font(360,711,jumpDown?'Four jump seats deployed':'Four jump seats folded against the aft wall',13,amber)
  ret+=font(360,736,'Aft wall    /    4.05 m orbital plot',12.5,muted)
  ret+=scaleBar(48,713,k,2)+micro(674,724,'AFT',muted,'end')
  // Keep the two flanking passage strips visible, without drawing the level above.
  ids=['bridge','port','stbd']
  const H=(s.stations[7]-s.stations[6])*k
  return outlineGrid(k,cx,oy,sheetViews.flight[3])+`<clipPath id="flight"><rect x="42" y="159" width="636" height="${H+8}"/></clipPath><g clip-path="url(#flight)">`
   +groupAt(cx,oy,k,planGeometry(rooms,ids))+'</g>'+ret
 }
 if(detail==='mess'){
  k=55.5;oy=174-10*k;ids=['mess']
  ret+=micro(27,105,'PORT     /     DINING',aqua,'start')+micro(693,105,'STARBOARD     /     GALLEY',aqua,'end')
  ret+=font(360,132,'To medical and lab',12.5,muted)
  ret+=leader(cx+2.93*k,oy+15.8*k,636,566,'Video wall','',glass,'start',65)
  ret+=font(690,589,'3.20 × 1.20 m',12.2,glass,'end')
  ret+=leader(cx-2.889*k,oy+12.99*k,81,oy+12.99*k,'Dining','6 seats',paper,'end',67)
  ret+=leader(cx+3.72*k,oy+14.16*k,644,oy+13.9*k,'Settee','',paper,'start',51)
  ret+=leader(cx+4.444*k,oy+14.731*k,638,oy+15.02*k,'Nameplate','',amber,'start',66)
  ret+=font(cx,543,'To quarters',12.5,muted)
  ret+=scaleBar(29,628,k,2)
  ret+=font(691,639,'Starboard wing and horizon feed',13,paper,'end')
 }
 if(detail==='quarters')return quartersSheet(rooms)
 if(detail==='guest')return guestSheet(rooms)
 if(detail==='clinic'){
  k=69;oy=160-4*k;ids=['med','lab','forward']
  ret+=micro(27,106,'PORT',aqua,'start')+micro(693,106,'STARBOARD',aqua,'end')
  ret+=font(360,111,'To ground airlock',13,paper)
  ret+=leader(cx-2.76*k,oy+5.58*k,100,oy+5.58*k,'Autodoctor','Scan arch',aqua,'end',95)
  ret+=leader(cx+2.84*k,oy+6.06*k,640,oy+6.06*k,'Sample','analysis',paper,'start',87)
  ret+=font(360,627,'To mess',12.5,muted)+scaleBar(46,632,k,2)
 }
 if(detail==='bridge')return accessSheet(rooms)
 return localPlan(rooms,ids,k,cx,oy,ret)
}
function accessSheet(rooms){
 const k=29.2,ox=360,oy=146-29*k,X=x=>ox+x*k,Y=y=>oy+y*k
 const ids=['join','port','stbd','bridge','core','storeP1','storeS1','evaP','evaS','lockP','lockS','weaponsP','weaponsS']
 let out=outlineGrid(k,ox,oy,sheetViews.bridge[3])
 out+=`<clipPath id="eva"><rect x="0" y="140" width="720" height="${Y(42)-137}"/></clipPath><g clip-path="url(#eva)">`+groupAt(ox,oy,k,planGeometry(rooms,ids))+'</g>'
 out+=font(360,112,'DR-01    /    Roof lift',12.5,amber)+rule(`M360 119V${Y(29.29)}`,amber,1.2)
 for(const i of [-1,1]){
  const p=i>0?'S':'P',a=i>0?'start':'end'
  out+=micro(360+i*331,102,i<0?'PORT':'STARBOARD',aqua,i>0?'end':'start')
  for(const [id,x,y,ty,v,sub] of [['store'+p+1,6.23,30.68,30.52,'Bay '+p+'1','2 H6  ·  4 D8'],['lock'+p,7.48,34.08,33.41,'Airlock','Docking'],['weapons'+p,7.49,37.25,37.09,'Lockers','Weapons'],['eva'+p,7.16,40.02,39.95,'Suit room','4 suits']])
   out+=leader(X(i*x),Y(y),360+i*269,Y(ty),idText(id,v),sub,bodyColor(id),a,82,id)
  out+=micro(X(i*4.55),Y(42.78),i<0?'PORT PASSAGE':'STBD PASSAGE',aqua)
  out+=rule(`M${X(i*4.55)} ${Y(40.47)}v36l-5 -7m5 7l4 -7`,aqua,1.42)
 }
 out+='<path d="M'+X(-7.9)+' '+Y(s.bridge.exitStation)+'H'+X(7.9)+'" stroke="#83f4df" stroke-dasharray="7 6" stroke-width="1.2"/>'
 out+=font(360,584,'Docking centreline   /   STA 34.08 m',13.4,paper)
 out+=scaleBar(24,570,k,3)
 return out
 function bodyColor(id){return id.startsWith('weapons')?amber:paper}
}
