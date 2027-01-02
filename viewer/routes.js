import { hasUnit,vehiclePreset } from './control/vehicles.js'
import { validLoad } from './control/freight.js'
import { vesselFor } from './tanks.js'
// Walks start on a safe floor. A paused freight drill may also carry a
// normalized time, so the stern, gantry and aisle can resume the same lift.
import { defaultPacks, fitted } from './control/mission.js'
import { byId } from './presets.js'
import { seatById } from './control/seats.js'
import { compartment } from './interface/deck.js'
import { environments } from './environments.js'

function defaults(preset) {
  const {id,group,mode} = preset
  if (group === 'Landed') {
    if (mode === 'walk') return {}
    return {
      cargo: id === 'hatches' || id === 'loadingplan' || !!preset.handling,
      ramp: !preset.handling,
      lift: id === 'boarding' || id === 'sleeves'
    }
  }
  if (mode === 'orbit') return id === 'magazine' ? { doors: true } : {}
  return { bunks:false, bridgeSeats:false, shopSeats:false }
}

export function viewRoute(fragment) {
  const [path, query] = fragment.replace(/^#/, '').split('?')
  const preset = byId.get(path.split('/')[0])
  if (!preset) return
  const options = new URLSearchParams(query)
  const pose = {}
  const tank = vesselFor(preset, options.get('tank'))
  if (tank) pose.tank = tank.id
  for (const name of Object.keys(defaults(preset))) {
    const value = options.get(name)
    if (value === '0' || value === '1') pose[name] = value === '1'
  }
  const load=options.get('load')
  if(!preset.handling&&validLoad(load))pose.load=load
  const at=options.get('at')
  if(preset.handling&&at?.trim()&&Number(at)>=0&&Number(at)<=1){
    pose.handlingAt=Number(at)
    pose.loadingRun=false
  }
  const turret=options.get('turret')
  if(turret==='0'||turret==='1')pose.turret=turret==='1'
  const environment=environments.find(e=>e.id===options.get('env'))?.id
  // IDs are resolved only against the authored hardware list by restoreGates.
  const changes=new Map()
  for(const action of ['open','shut'])for(const id of (options.get(action)||'').split(','))
    if(/^[a-zA-Z][a-zA-Z0-9-]{0,20}$/.test(id))changes.set(id,action==='open')
  const packs={...defaultPacks,...preset.packs}
  for(const bay of Object.keys(defaultPacks)){
    const type=options.get('bay'+bay)
    if(type==='missiles'||type==='survey') {
      packs[bay]=type
      pose.packs=packs
    }
  }
  const drive = options.get('drive')
  if (preset.mode==='walk' && hasUnit(drive) && preset.id===vehiclePreset(drive))
    return {preset,pose:{...pose,load:'apc'},environment:'berth',changes:new Map(),drive}
  const candidate = preset.mode === 'walk' ? seatById.get(options.get('seat')) : undefined
  const seat = candidate && !!candidate.pod===!!preset.pod ? candidate : undefined
  const chase = seat && !seat.pod && options.get('chase') === '1' && environment !== 'berth'
  return { preset, pose, environment, changes, ...(seat && { seat }), ...(chase && { chase }) }
}

export function viewHash(preset, state) {
  const options = new URLSearchParams()
  if(hasUnit(state.driver))options.set('drive',state.driver)
  // The last bookmarked view can be several compartments behind a walker.
  // Give shared seats a nearby, valid place to stand when leaving them.
  const seat = state.seat
  if (seat && preset.mode === 'walk' && compartment(...preset.eye) !== seat.room) {
    const candidates = [...byId.values()].filter(p => p.mode === 'walk' && p.group !== 'Landed' &&
      compartment(...p.eye) === seat.room)
    const distance = p => Math.hypot(p.eye[0] - seat.eye[0], p.eye[2] - seat.eye[2])
    preset = candidates.sort((a,b) => distance(a)-distance(b))[0] ?? preset
  }
  const selected=vesselFor(preset,state.tank)
  if (selected) options.set('tank',selected.id)
  if(!preset.handling&&validLoad(state.load)&&state.load!==(preset.load??'apc'))options.set('load',state.load)
  if(preset.handling&&state.loadingRun===false&&Number.isFinite(state.handlingAt))
    options.set('at',Number(state.handlingAt.toFixed(6)))
  const baseline=defaults(preset)
  for (const [name, value] of Object.entries(baseline)) {
    if (typeof state[name] === 'boolean' && state[name] !== value)
      options.set(name, state[name] ? '1' : '0')
  }
  for (const [bay,fallback] of Object.entries(defaultPacks)) {
    const type=state.packs?.[bay]
    if(type && type!==(preset.packs?.[bay]??fallback))options.set('bay'+bay,type)
  }
  if(state.turret===false)options.set('turret','0')
  const env=state.environment
  if(env && env!==(preset.group==='Landed'?'berth':'earth'))options.set('env',env)
  if (seat && preset.mode === 'walk') options.set('seat',seat.id)
  if (seat && state.chase && !state.landed) options.set('chase','1')
  const open=[],shut=[]
  for(const g of state.gates??[]){
    let normal=!g.closed
    // Only the magazine camera encodes the whole bank with ?doors=.
    // A partial opening elsewhere must name the open covers explicitly.
    if(g.kind==='cover')normal=fitted(state,g)&&baseline.doors&&state.doors!==false
    if(g.kind==='mission')normal=preset.preview?.includes(g.id)??false
    if(g.kind==='cargo')normal=preset.group==='Landed'&&
      (preset.mode==='walk'?preset.id==='receiving':state.cargo)
    if(g.kind==='ramp')normal=state.landed&&(preset.group==='Landed'&&preset.mode!=='walk'?state.ramp:true)
    if(g.kind==='lift'){
      if(!g.manual)continue
      normal=true
    }
    const release=!!(g.open||g.pending)
    if(release!==!!normal)(release?open:shut).push(g.id)
  }
  if(open.length)options.set('open',open.join(','))
  if(shut.length)options.set('shut',shut.join(','))
  return '#' + preset.id + (options.size ? '?' + options.toString().replaceAll('%2C',',') : '')
}
