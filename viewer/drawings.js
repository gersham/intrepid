// Identifiers from the illustrated drawing index in plates.js. For fittings
// link to the commanded end position, which is stable during a reversal.
const sheets=new Map([
  ['main','orbit registry deckplan passage store'],
  ['airframe','wing foredeck wingline winghead rescuelid'],
  ['bridge','commandplan command bridge jumpseats consoles helm sealed'],
  ['access','junction airlock suits lockers docking rescue'],
  ['quarters','captain crew crew2 quarters wash shower habitation'],
  ['guest','guest'],
  ['lounge','lounge mess galley'],
  ['clinic','med lab'],
  ['lift','lift ride liftbutton sleeves boarding bow keel'],
  ['workshop','shopplan workshop auxseat workbench overlook stairs crossstairs baylockP baylockS'],
  ['vehicle-bay','bayplan hold restraints ramp walkout freightentry'],
  ['loading','apron loadingplan hatches receiving freight'],
  ['machinery','plant jump core service grating containment drivefore jumpstatus plantstatus'],
  ['engines','stern torchP torchS torchplan'],
  ['refuel','refuel'],
  ['tubes','overhead bilge ladderp ladderpa ladders laddersa tubeplan crossover'],
  ['scoops','intake'],
  ['dorsal-open','magazine'],
  ['gear','surface ventral gear nosepad'],
  ['side','section stabilizers transom sternmark']
].flatMap(([sheet, ids])=>ids.split(' ').map(id=>[id,sheet])))

function sheetHash(state){
  let sheet=sheets.get(state.id)||'main'
  if(state.mode==='walk' && state.fitting) {
    if(state.fitting==='bridgeSeats')sheet='bridge'
    else if(state.fitting==='shopSeats')sheet='workshop'
    else if(state.fitting==='bunks')sheet='guest'
  }
  if(sheet==='airframe' && state.id!=='foredeck')return '#airframe?view='+state.id
  if(sheet==='bridge' && state.bridgeSeats)return '#bridge-seats'
  if(sheet==='workshop' && state.shopSeats)return '#workshop-seats'
  if((sheet==='quarters'||sheet==='guest') && state.bunks)return '#'+sheet+'-night'
  if(sheet==='loading'||sheet==='vehicle-bay'){
    const doors=state.cargo??['hatches','receiving','loadingplan'].includes(state.id)
    const ramp=state.ramp??['hatches','receiving','loadingplan','apron','walkout'].includes(state.id)
    return '#'+sheet+(doors ? (ramp?'':'?shut=1') : (ramp?'?hatches=0':'-closed'))
  }
  if(sheet==='lift' && !(state.lift??state.id==='boarding'))return '#lift-stowed'
  if(state.id==='magazine' && state.doors===false)return '#dorsal-closed'
  if(state.id==='ventral')return '#gear-stowed'
  return '#'+sheet
}

export function drawingHash(state){
  let url=sheetHash(state)
  for(const [name,open] of [['sealed',false],['released',true]]){
    const ids=(state.gates||[]).filter(g=>(['pressure','interior','external'].includes(g.kind)||g.kind==='fuel'&&state.landed!==false)&&
      !!(g.open||g.pending)===open&&g.closed===open).map(g=>g.id)
    if(ids.length)url+=(url.includes('?')?'&':'?')+name+'='+ids.join(',')
  }
  return url
}
