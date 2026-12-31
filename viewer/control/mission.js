import ship from '../../ship.json' with {type:'json'}

const {missionBays, magazine, orbital, atmospheric, escapePod, sentries} = ship
const bayIds=missionBays.map(b=>b.id)
export const defaultPacks=Object.fromEntries(missionBays.map(b=>[b.id,b.default]))
export const orbits=orbital.stations.flatMap((_,row)=>['orb'+(2*row+1),'orb'+(2*row+2)])
export const services=ship.overhauls.map(p=>p.id)
export const portProbes=orbits.filter((_,i)=>i%2===0)
export const starboardProbes=orbits.filter((_,i)=>i%2===1)
const [[start,tip],[end,shoulder]]=orbital.shoulder
const rake=(shoulder-tip)/(end-start)
export const probeSkin=(y,h=orbital.height)=>tip+(y-start)*rake-(h-orbital.lip)*Math.tan(ship.stabilizers.cant*Math.PI/180)

const [[deckFore,deckLow],[deckAft,deckHigh]]=ship.overhaulDeck
export const deckHeight=z=>deckLow+(deckHigh-deckLow)*Math.min(1,Math.max(0,(z-deckFore)/(deckAft-deckFore)))

export const covers=missionBays.flatMap(({id:bay,station,rise},i)=>
  Array.from({length:magazine.doors},(_,k)=>({
    id:'lid'+(i*magazine.doors+k+1),bay,
    title:bay+' · '+(k<2?'Forward':'Aft')+' · '+(k%2?'starboard':'port'),
    group:'Launch covers',kind:'cover',x:(k%2?1:-1)*magazine.doorSpan[0]/2,
    y:magazine.roof+rise+.403,z:station+(k<2?-.5:.5)*magazine.doorSpan[1],
    width:magazine.doorSpan[0],axis:'x',closed:true
  })))
const plate=(id,title,group,x,y,z,width,duration,deploy=false)=>({
  id,title,group,x,y,z,width,axis:'x',kind:'mission',closed:true,duration,deploy
})
export const equipment=[
  plate('podHatch','Bridge escape hatch','Rescue capsule',0,0,escapePod.station,escapePod.hatch,1.74),
  plate('separate','Pod separation','Rescue capsule',0,escapePod.base,escapePod.station,escapePod.width,3.8,true),
  ...ship.overhauls.map(d=>plate(d.id,d.title+' access','Engineering access',d.x,deckHeight(d.station),d.station,d.width,2.17)),
  ...orbits.map((key,i)=>{
    const z=orbital.stations[i>>1], side=i%2?1:-1
    const title=(side<0?'Port':'Starboard')+' · Probe '+String(i+1).padStart(2,'0')
    return {...plate(key,title,'Drone bays',side*probeSkin(z),orbital.height,z,orbital.well[0],4.2,true),axis:'z'}
  }),
  plate('quad','Quadcopter magazine','Drone bays',0,4.95,atmospheric.station,atmospheric.width,4.6,true),
  plate('guard','Wing security mounts','Ground security',sentries.offset,3.08,sentries.upper,sentries.width,3.2,true)
]
export const fitted=(s,g)=>!g.bay || (s.packs?.[g.bay]??defaultPacks[g.bay])==='missiles'
const busy=g=>g?.open||g?.time>0
export function missionBlock(s,g) {
  if(!fitted(s,g))return 'Survey package fitted'
  if(g.id==='guard'&&!s.landed)return 'Land first'
  if(g.id==='separate'){
    if(s.landed)return 'Flight preview only'
    if(busy(s.gateIndex.podHatch))return 'Seal the bridge hatch first'
  }
  if(g.id==='podHatch'){
    if(busy(s.gateIndex.separate))return 'Return the pod first'
    if(s.mode==='walk'&&s.zone!=='pod'&&!s.ghost&&s.position&&Math.hypot(s.position[0],s.position[2]-g.z)<.73)
      return 'Step clear of the hatch'
  }
  return ''
}
export function fitPack(s,bay,type) {
  if(!bayIds.includes(bay)||!['missiles','survey'].includes(type)||s.packs[bay]===type)return false
  s.packs={...s.packs,[bay]:type}
  for(const g of s.gates)if(g.bay===bay){
    g.open=false
    g.time=g.progress=0
  }
  s.doors=s.gates.some(g=>g.kind==='cover'&&g.open)
  return true
}

export function resetIncompatible(s){
  for (const g of s.gates) {
    if (!busy(g))continue
    const overhead=g.id==='podHatch'&&s.mode==='walk'&&s.zone!=='pod'&&!s.ghost&&s.position&&
      Math.hypot(s.position[0],s.position[2]-g.z)<.73
    if(overhead||g.id==='guard'&&!s.landed||g.id==='separate'&&s.landed||!fitted(s,g)){
      g.open=false
      g.progress=g.time=0
      s.gatesChanged=true
    }
  }
}

// Camera tours can request a tableau. Keep a closed bridge on both the
// departure and return legs. The preview is reversible at any point.
export function missionView(s,preset,changes,shared=false) {
  const requested=new Set(preset.preview??[])
  for(const g of s.gates)if(g.kind==='mission'){
    g.open=changes.get(g.id)??requested.has(g.id)
    if(shared)g.time=g.progress=+g.open
  }
  const {podHatch,separate}=s.gateIndex
  if(separate.open)podHatch.open=false
  if(separate.open&&podHatch.time)podHatch.time=podHatch.progress=0
  if(podHatch.open&&separate.time)separate.time=separate.progress=0
  resetIncompatible(s)
}
