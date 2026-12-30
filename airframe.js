// The elevations are projected from the native flight shell in web/airframe.py.
// All coordinates on this plate use the assembled station datum.
const outerFeatures={
 dome:['Foredeck turret','foredeck','0.88 m rise','The twin rails rest at 2°. Use Turret in the 3D view to remove the entire assembly, including its fairing.'],
 join:['Rescue lid','rescuelid','Ø 1.20 m','The top follows the centre plate. The seal is level at +5.04 m, above the junction facing the bridge.'],
 tipP:['Port emitter','wing','45.61 m span','The optical bench stays inside the wingtip. Two flat facets meet the outer side plate.'],
 scoopS:['Dorsal form','wingline','88.20 m overall','Straight creases run aft to the wing root and continue over each engine housing.'],
 tipS:['Bow elevation','winghead','32° cant','The fin angles repeat in the paired shoulder folds and the two wingtip casings.']
}
function shellProjection(view,x,y,k,edgeWidth=1.18){
 const {paths,ppm}=outerLines[view],width=edgeWidth*ppm/k
 const fill=['#293f52','#0c1c2c','#203749','#365368','#53768b','#eba958','#bdd6e5']
 let body=''
 paths.forEach((d,j)=>{
  if(d)body+='<path d="'+d+'" fill-rule="evenodd" fill="'+fill[j]+'" stroke="'+(j?'#10212e':'#93bbcc')+'" stroke-width="'+(width*(j?.30:1))+'"/>'
 })
 body+='<path d="'+paths[0]+'" fill="none" stroke="#a5cddd" stroke-width="'+width+'"/>'
 return groupAt(x,y,k/ppm,body)
}
function outerPlate(){
 const area=(id,x,y,w,h,body)=>{
  const select=active(id)?amber:edge
  return '<g class="room" tabindex="0" role="button" data-id="'+id+'" aria-pressed="'+!!active(id)+'" aria-label="'+outerFeatures[id][0]+'"><title>'+outerFeatures[id][0]+'</title>'+
     roundBox(x,y,w,h,4,'#0b1b29',select,active(id)?1.65:.85)+body+'</g>'
 }
 const k=6.45,cx=191,y0=140,Y=station=>y0+station*k
 let out=subTitle(24,100,'01    /    DORSAL PLAN','start')+micro(350,100,'FORE ↑',muted,'end')
 let plane=shellProjection('top',cx-23.1*k,Y(-2.54),k,1)
 plane+=dimension(34,126,88.202*k,'88.20 m',90,muted,-4)
 for(const n of [0,10,20,30,40,50,60,70,80]){
  plane+=rule(`M52 ${Y(n)}h6`,muted,.8)
  if(n<56||n===80)plane+=micro(65,Y(n)+3,String(n),muted,'start',9.2)
 }
 plane+=leader(cx-5,Y(17.93),134,184,'Twin rails','STA 17.93',paper,'end',70)
 plane+=leader(cx+4,Y(29.775),255,277,'Rescue lid','STA 29.775',paper,'start',88)
 plane+=leader(cx-48,Y(47),115,378,'Intake','',paper,'end',75)
 plane+=leader(cx+48,Y(52),285,422,'Wing root','',paper,'start',63)
 plane+=dimension(cx-22.807*k,730,45.614*k,'45.61 m over fittings',0,muted,-6)
 out+=area('scoopS',24,112,326,643,plane)
 out+=subTitle(369,100,'02    /    TWIN RAIL TURRET','start')
 const mount=shellProjection('mount',390,155,38.3,1.05)
    +dimension(394.5,143,7.132*38.3,'7.13 m upper assembly')
    +font(388,254,'2° rest angle',13,paper,'start')+font(677,254,'0.88 m above bearing',13,amber,'end')
 out+=area('dome',369,112,327,165,mount)
 out+=subTitle(369,310,'03    /    FLUSH RESCUE LID','start')
 const lid=shellProjection('rescue',370,329,68,.84)
    +font(524,372,'1.20 m clear',14,paper,'start',true)
    +font(524,400,'Above the junction',12.5,muted,'start')
    +font(524,420,'on the centreline',12.5,muted,'start')
    +font(524,462,'Seal at +5.04 m',12.6,amber,'start')
 out+=area('join',369,323,327,174,lid)
 out+=subTitle(369,531,'04    /    WINGTIP OPTICS','start')
 const optic=shellProjection('optic',386,575,38,.89)
    +font(539,604,'Emitter housing',14,paper,'start',true)
    +font(539,632,'Recessed lens',12.5,muted,'start')
    +font(539,652,'Eight-sided bezel',12.5,muted,'start')
    +font(539,685,'Port and starboard',12.5,amber,'start')
    +micro(532,732,'MIRRORED PAIR',muted)
 out+=area('tipP',369,544,327,211,optic)
 out+=subTitle(24,790,'05    /    BOW ELEVATION','start')+micro(695,790,'TWIN FINS   /   32° OUTBOARD',muted,'end')
 out+=area('tipS',24,803,672,257,shellProjection('front',39,812,13.9,1))
 return out
}
