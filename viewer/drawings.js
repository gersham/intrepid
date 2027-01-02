// Identifiers from the illustrated drawing index in plates.js. For fittings
// link to the commanded end position, which is stable during a reversal.
import { vesselFor } from './tanks.js'

const sheets=new Map([
  ['main','orbit registry deckplan passage'],
  ['airframe','wing foredeck wingline winghead rescuelid'],
  ['bridge','commandplan command bridge jumpseats consoles helm sealed'],
  ['access','junction airlock suits lockers docking rescue store stores crawlers'],
  ['quarters','captain crew crew2 quarters wash shower habitation'],
  ['guest','guest'],
  ['lounge','lounge mess galley nameplate'],
  ['clinic','med lab'],
  ['lift','lift ride liftbutton sleeves boarding bow keel apronkeel'],
  ['workshop','shopplan workshop auxseat workbench overlook stairs crossstairs hydraulics compressor baylockP baylockS'],
  ['vehicle-bay','bayplan hold mule aegis cycles restraints ramp crest rampfoot walkout freightentry stowage'],
  ['loading','apron loadingplan hatches receiving freight hoists gantry crossrail'],
  ['machinery','plant jump core service grating containment drivefore jumpstatus plantstatus'],
  ['engines','stern exhaust wingroot torchP torchS torchplan'],
  ['tankage','tankage tailtanks attictanks keeltanks wingtanks water'],
  ['refuel','refuel canisters'],
  ['tubes','overhead bilge ladderp ladderpa ladders laddersa tubeplan crossover tailtrunk bowtrunk supplyp supplys'],
  ['scoops','intake'],
  ['dorsal-open','magazine'],
  ['dorsal-closed','bays baya payload'],
  ['launch-deck','probeplan overhaul overhaulopen orbitalout orbitalprobe orbitalpair probeclose orbitalrack quadout quadflight quadrack guardclosed guardlow guardtop'],
  ['escape-pod','rescuedeck rescueopen lifeboat eject capsule bellyseal'],
  ['gear','surface ventral gear nosepad gearrock noserock'],
  ['side','section stabilizers transom sternmark']
].flatMap(([sheet, ids])=>ids.split(' ').map(id=>[id,sheet])))

function sheetHash(state){
  let sheet=sheets.get(state.id)||'main'
  if(state.mode==='walk' && state.fitting) {
    if(state.fitting==='bridgeSeats')sheet='bridge'
    else if(state.fitting==='shopSeats')sheet='workshop'
    else if(state.fitting==='bunks')sheet='guest'
  }
  if(sheet==='refuel'&&state.id==='canisters')return '#refuel?view=canisters'
  if(sheet==='airframe' && state.id!=='foredeck')return '#airframe?view='+state.id
  if(sheet==='bridge' && state.bridgeSeats)return '#bridge-seats'
  if(sheet==='workshop' && state.shopSeats)return '#workshop-seats'
  if((sheet==='quarters'||sheet==='guest') && state.bunks)return '#'+sheet+'-night'
  if(sheet==='loading'||sheet==='vehicle-bay'){
    const doors=state.cargo??['hatches','receiving','loadingplan'].includes(state.id)
    const ramp=state.ramp??['hatches','receiving','loadingplan','apron','crest','rampfoot','walkout'].includes(state.id)
    if(sheet==='loading')return ramp?'#loading?shut=0'+(doors?'':'&hatches=0'):doors?'#loading':'#loading-closed'
    return '#'+sheet+(doors ? (ramp?'':'?shut=1') : (ramp?'?hatches=0':'-closed'))
  }
  if(sheet==='lift' && !(state.lift??state.id==='boarding'))return '#lift-stowed'
  if(state.id==='magazine' && state.doors===false)return '#dorsal-closed'
  if(state.id==='ventral')return '#gear-stowed'
  return '#'+sheet
}

export function drawingHash(state){
  let url=sheetHash(state)
  const selected=vesselFor(state,state.tank)
  if(selected && url==='#tankage')url+='?tank='+selected.id
  for(const [name,open] of [['sealed',false],['released',true]]){
    const ids=(state.gates||[]).filter(g=>(['pressure','interior','external'].includes(g.kind)||g.kind==='fuel'&&state.landed!==false)&&
      !!(g.open||g.pending)===open&&g.closed===open).map(g=>g.id)
    if(ids.length)url+=(url.includes('?')?'&':'?')+name+'='+ids.join(',')
  }
  return url
}
