import ship from '../../ship.json' with { type: 'json' }
import { trunks, tubeContains, tubeFloor } from '../control/trunks.js'
import { probeSkin } from '../control/mission.js'
import { manifest } from '../control/freight.js'

// +X is starboard and +Z is station aft. SVG's Y already increases aft.
// Both the local walking map and the camera picker use the same plan.
const [, liftAft, labAft, cabinFore, , junctionFore, bridgeFore, bridgeAft,
  driveFore, plantFore, workshopFore, stairsFore, rampHinge] = ship.stations
const spine = ship.passage / 2
const bridgeHalf = 3.8
const corridor = 5.3
const airlockFore = ship.crossroads.split
const airlockAft = ship.storeStations[0]
const stores = ship.storeEdges.map((edge, i) => ({
  fore: ship.storeStations[i], aft: ship.storeStations[i + 1], edge,
  label: [' EVA', ' stores', ' stores', ' torch access'][i]
}))
const { fore:serviceStart, aft:serviceEnd, casing:[[a,r],[b,q]] } = ship.torchAccess
const torchSide = z => ship.engine.offset - r - (q-r)*(z-a)/(b-a)
const cabins = Object.entries(ship.accommodation)
const [wellInner, wellFore, wellOuter, wellAft] = ship.bridge.well
const [daisHalf, daisFore, daisAft, daisHeight] = ship.bridge.dais
const hatch = ship.cargoHatches
const service = ship.serviceWidth
const sides = [-1, 1]
const mm = value => Math.round(value * 1000) / 1000

const bearing = `<g class="iv-bearing">
  <path fill="currentColor" opacity=".16" d="M0 0-7.5-12H7.5Z"/>
  <path fill="currentColor" stroke="#0b1420" stroke-width=".3" stroke-linejoin="round"
    d="M0-1.75 1.26 1.18 0 .68-1.26 1.18Z"/>
</g>`

export function deckBounds(plan = {}) {
  const stairs = plan.stairs ?? ship.bayStairs
  return {
    stairs, fore: stairs.aft, aft: rampHinge, half: ship.bayWidth / 2,
    edge: ship.cargoEdge, cargoAft: ship.cargoEnd,
    floor: plan.areas?.find(area => area.id === 'bay')?.elevation ?? ship.bayElevation
  }
}

const defaults = deckBounds()
const contour = ship.hullHalfWidths
const beam = Math.max(...contour.map(point => point[1]))
const stern = contour.at(-1)[0]
const nose = ship.bow.projection
const flank = contour.map(([station, halfWidth]) => [halfWidth, station])
const mirrored = points => points.slice().reverse().map(([x, z]) => [-x, z])
const line = points => points.map(([x, z]) => mm(x) + ' ' + mm(z)).join('L')
const box = (x, z, w, h) => `M${mm(x)} ${mm(z)}h${mm(w)}v${mm(h)}h${mm(-w)}Z`
const doorway = (x, from, to, at, clear) =>
  `M${x} ${from}V${mm(at - clear / 2)}M${x} ${mm(at + clear / 2)}V${to}`

// The extended accommodation changes the slope on both sides of the bow.
function widthAt(z) {
  for (let i = 1; i < contour.length; ++i) {
    const [end, outer] = contour[i]
    if (z > end) continue
    const [start, inner] = contour[i - 1]
    return inner + (outer - inner) * (z - start) / (end - start)
  }
  return 0
}

function addPath(parent, className, d, mirror = false) {
  const path = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('class', className)
  path.setAttribute('d', d)
  if (mirror) path.setAttribute('transform', 'scale(-1 1)')
  parent.append(path)
  return path
}

function drawCabins(chart) {
  for (const [, room] of cabins) {
    const { side, fore, aft, edge, door, clear, ensuite } = room
    const x = side * spine
    let walls = doorway(x, fore, aft, door, clear) +
      `M${x} ${aft}H${side * (edge ?? mm(widthAt(aft)))}`
    if (edge) {
      walls += `V${fore}`
      addPath(chart, 'iv-void', `M${line([[edge, fore], [widthAt(fore), fore], [widthAt(aft), aft], [edge, aft]])}Z`, side < 0)
    }
    addPath(chart, 'iv-cabin', walls)
    if (ensuite) {
      const [, front, outer, back] = ensuite
      // The 82 cm doors are centred at |x| = 1.77, facing aft into the cabins.
      addPath(chart, 'iv-ensuite', `M${side * outer} ${front}V${back}H${side * 2.18}` +
        `M${x} ${back}H${side * 1.36}`)
    }
  }
  const { capt, crew, crew2 } = ship.accommodation
  addPath(chart, 'iv-berths', box(-5.037, capt.fore + .211, 1.604, 2.23) +
    box(3.868, crew.fore + .221, 1.082, 2.23) + box(4.391, crew2.fore + .221, 1.082, 2.23))
  // The two bunks are stacked and share the same footprint in plan.
  addPath(chart, 'iv-bunks', bunks(0))
}

// Compact plan symbols follow the same folded and extended footprints as
// the accommodation, flight deck and engineering detail drawings.
const bunks = amount => box(-5.925, ship.accommodation.guest.fore + 1.05, .226 + .857 * amount, 2.3)
const seatDepth = amount => .292 + (.64 - .292) * amount
const jumpSeats = amount => ship.bridge.jumpOffsets
  .map(x => box(x-.34, ship.bridge.jumpMount, .68, -seatDepth(amount))).join('')
const crashSeats = amount => sides
  .map(side => box(side * 3.071 - .34, stairsFore - .153, .68, -seatDepth(amount))).join('')

function drawBridge(chart, plan) {
  const { exitStation, clearOpening, screen, screenCentre, screenEnds } = ship.bridge
  // Each bulkhead spans the full bridge. Leave the two side doors clear.
  const bulkhead = (station, direction) => {
    const jamb = mm(exitStation + direction * clearOpening / 2)
    return `M-${bridgeHalf} ${jamb}V${station}H${bridgeHalf}V${jamb}`
  }
  addPath(chart, 'iv-bridge', bulkhead(bridgeFore, -1) + bulkhead(bridgeAft, 1))
  addPath(chart, 'iv-wells', sides.map(side =>
    box(side * wellInner, wellFore, side * (wellOuter - wellInner), wellAft - wellFore)).join(''))
  addPath(chart, 'iv-dais', box(-daisHalf, daisFore, 2 * daisHalf, daisAft - daisFore))
  const half = screen[0] / 2
  const sag = screenEnds - screenCentre
  const radius = mm((half ** 2 + sag ** 2) / (2 * sag))
  addPath(chart, 'iv-screen', `M-${half} ${screenEnds}A${radius} ${radius} 0 0 1 ${half} ${screenEnds}`)
  const { crewOffset, crewStation, commanderStation } = ship.bridge
  const seats = plan.stations ?? [[-crewOffset, crewStation], [crewOffset, crewStation], [0, commanderStation]]
  const stations = seats.map(([x, z]) => box(x - .41, z - .29, .82, .58))
  addPath(chart, 'iv-seats', stations.join(''))
  for (const side of sides) addPath(chart, 'iv-jump-seats', jumpSeats(0), side < 0)
}

function drawChart(chart, plan, bounds) {
  const { fore, aft, half, edge, cargoAft, stairs } = bounds
  const rim = [...flank.filter(([, z]) => z < airlockAft), [widthAt(airlockAft), airlockAft],
    ...stores.flatMap((room,k) => [[room.edge, room.fore], ...(k===3 ? [
      [room.edge,serviceStart],[torchSide(serviceStart),serviceStart],
      [torchSide(serviceEnd),serviceEnd],[room.edge,serviceEnd]] : []), [room.edge, room.aft]]),
    [corridor, stairsFore], [corridor, fore], [edge, fore], [edge, cargoAft], [hatch.outer, cargoAft],
    [hatch.outer, hatch.face]]
  const sill = [[hatch.inner, hatch.face], [hatch.inner, cargoAft], [half, cargoAft], [half, aft], [ship.ramp[0] / 2, aft]]
  const floor = [...rim, ...sill]
  addPath(chart, 'iv-hull', `M${line([...flank, ...mirrored(flank)])}L-${ship.bow.faceWidth/2} -${nose}h${ship.bow.faceWidth}Z`)
  addPath(chart, 'iv-floor', 'M' + line([...floor, ...mirrored(floor)]) + 'Z')
  // Only the slim edge of each overhead opening belongs on this map.
  const {stations:ports,well:[slotWidth,slotHeight],height}=ship.orbital
  const slots=ports.map(z=>'M'+line([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
    const at=z+u*slotWidth/2
    return [probeSkin(at,height+v*slotHeight/2),at]
  }))+'Z').join('')
  for(const side of sides)addPath(chart,'iv-plant',slots,side<0)
  addPath(chart, 'iv-plant', box(-bridgeHalf, driveFore + service, 2 * bridgeHalf, plantFore - 2*service - driveFore) +
    sides.map(side => box(side * service / 2, plantFore, side * (bridgeHalf - service / 2),
      workshopFore - service - plantFore)).join(''))
  addPath(chart, 'iv-wall', `M-${ship.bow.shoulder} 0H${ship.bow.shoulder}M-${bridgeHalf} ${workshopFore}H${bridgeHalf}` +
    `M-${bridgeHalf} ${stairsFore}H${bridgeHalf}`)
  const [rampWidth, rampLength] = ship.ramp
  const reach = Math.sqrt(rampLength ** 2 - (ship.groundElevation - bounds.floor) ** 2)
  addPath(chart, 'iv-ramp-sill', `M-${rampWidth / 2} ${aft}h${rampWidth}`)
  addPath(chart, 'iv-ramp-path', `M-${rampWidth / 2} ${aft}v${mm(reach)}h${rampWidth}V${aft}`)
  drawCabins(chart)
  drawBridge(chart, plan)
  addPath(chart, 'iv-shop-seats', crashSeats(0))
  const { radius: r, station } = ship.lift
  addPath(chart, 'iv-lift', `M${-r} ${station}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
  const [width, length] = ship.apc
  const [bw,bl]=ship.freight.box
  const stacks=load=>Object.values(manifest(load).cases).filter(item=>item.tier==='lower')
    .map(({x,z})=>box(x-bw/2,z-bl/2,bw,bl)).join('')
  addPath(chart,'iv-load-grid',stacks('freight'))
  addPath(chart,'iv-side-stacks',stacks('apc'))
  addPath(chart,'iv-trade-stacks',stacks('trade'))
  const {mech,bike,columns}=ship.vehicleBays
  for(const mirror of [false,true]){
    addPath(chart,'iv-columns',columns.map(z=>box(half-.21,z-.265,.42,.53)).join(''),mirror)
    addPath(chart,'iv-field-kit',box(mech.x-.63,mech.station-.92,1.26,1.84)+
      box(bike.x-.15,bike.station-1.06,.3,2.12)+box(bike.x-.35,bike.station+.23,.7,.14),mirror)
  }
  const rear = ship.apcStation - length / 2
  addPath(chart, 'iv-vehicle', `M${-width / 2} ${rear}h${width}v${length - .6}l-.5 .6h${1 - width}l-.5-.6Z`)

  // Both runs descend inboard. Only the common landing opens into the bay.
  const { bottom, top, station: center, width: span, risers, going } = stairs
  const steps = Array.from({ length: risers }, (_, i) =>
    `M${mm(top - i * going)} ${mm(center - span / 2)}v${span}`).join('')
  addPath(chart, 'iv-landing', box(-bottom, stairsFore, bottom * 2, fore - stairsFore))
  const machinery = [plan.torch, ...Object.values(plan.wingCells || {})]
    .filter(points => points?.length)
    .map(points => 'M' + line(points) + 'Z').join('')
  const panel = (x, start, stop) => {
    let here = start, path = ''
    const doors = (plan.gates || []).filter(g => g.x===x && g.axis==='z' && g.z>start && g.z<stop)
    for(const door of doors.sort((a,b)=>a.z-b.z)){
      path += 'M'+x+' '+mm(here)+'V'+mm(door.z-door.width/2)
      here = door.z + door.width/2
    }
    return path+'M'+x+' '+mm(here)+'V'+stop
  }
  const tube = ship.tubes, h = tube.width/2
  const shafts = tube.ladders.map((z,j)=>{
    const d=j?-1:1
    return 'M'+corridor+' '+mm(z-d*h)+'H'+mm(tube.x+h)+'v'+mm(d*tube.width)+'H'+mm(tube.x+tube.entry/2)+
      'M'+mm(tube.x-tube.entry/2)+' '+mm(z+d*h)+'H'+corridor
  }).join('')
  const walls = [[liftAft, 1.396], [labAft, 1.51], [cabinFore, 1.51], [junctionFore, 1.55]].map(([z, clear]) =>
    `M${clear / 2} ${z}H${mm(widthAt(z))}`).join('') +
    doorway(spine, liftAft, labAft, 7.5, 1.06) +
    panel(corridor,junctionFore,stairsFore) +
    'M'+corridor+' '+airlockFore+'H'+mm(widthAt(airlockFore)) +
    'M'+corridor+' '+airlockAft+'H'+mm(ship.crossroads.suitX-.575)+'M'+mm(ship.crossroads.suitX+.575)+' '+airlockAft+'H'+mm(widthAt(airlockAft)) +
    shafts + stores.slice(1).map((room,k)=>'M'+(k===1?stores[k].edge:corridor)+' '+room.fore+'H'+room.edge).join('') +
    (plan.gates||[]).filter(g=>g.x===stairs.entry && g.axis==='x' && g.z<stairsFore)
      .map(g=>'M'+bridgeHalf+' '+g.z+'H'+mm(g.x-g.width/2)+'M'+mm(g.x+g.width/2)+' '+g.z+'H'+corridor).join('') +
    panel(bridgeHalf, bridgeAft, driveFore) +
    panel(bridgeHalf, workshopFore, stairsFore) +
    `M${top} ${stairsFore}H${mm(stairs.entry - .625)}M${mm(stairs.entry + .625)} ${stairsFore}H${corridor}` +
    `M${bottom} ${fore}H${corridor}`
  for (const mirror of [false, true]) {
    addPath(chart, 'iv-wall', `M${line(rim)}M${line(sill)}` + walls, mirror)
    addPath(chart, 'iv-stairs', steps, mirror)
    if (machinery) addPath(chart, 'iv-cells', machinery, mirror)
  }
  for(const level of ['upper','lower'])
    addPath(chart,'iv-tube-path iv-'+level,trunks[level].map(points=>'M'+line(points)).join(''))
  addPath(chart,'iv-ladders',sides.flatMap(i=>tube.ladders.map(z=>box(i*tube.x-h,z-h,tube.width,tube.width))).join(''))
  for (const g of plan.gates || []) {
    const path = addPath(chart, 'iv-door-line', 'M' + (-g.width/2) + ' 0h' + g.width)
    path.setAttribute('transform', 'translate(' + g.x + ' ' + g.z + ') rotate(' + g.angle + ')')
    path.setAttribute('data-sill', g.id)
    path.setAttribute('pathLength', '1')
  }
  for (const side of sides) {
    addPath(chart, 'iv-hatch', `M${side * hatch.outer} ${hatch.face}H${side * hatch.inner}`)
  }
}

// The picker clones the locator at startup. Drive both charts together,
// including animations that finish after the observer has left the room.
export function createPoseDisplay(root) {
  const symbol = (selector, draw) => {
    const nodes = root.querySelectorAll(selector)
    let last = 0
    return amount => {
      const value = Math.round(amount * 100) / 100
      if (last === value) return
      last = value
      const path = draw(value)
      for (const node of nodes) node.setAttribute('d', path)
    }
  }
  // Hinges sit outside the panels. SVG turns have the opposite sign to +Y.
  const pairs = [...root.querySelectorAll('.iv-chart')].map(chart => chart.querySelectorAll('.iv-hatch'))
  const [pivotX, pivotZ] = hatch.pivot
  const angles = []
  const cargo = (fraction, gates) => {
    sides.forEach((side, i) => {
      const amount = gates?.[side < 0 ? 'cargoP' : 'cargoS']?.progress ?? fraction
      const angle = Math.round(amount * hatch.swing * 10) / 10
      if (angle === angles[i]) return
      angles[i] = angle
      const turn = `rotate(${-side * angle} ${side * pivotX} ${pivotZ})`
      for (const pair of pairs) pair[i].setAttribute('transform', turn)
    })
  }
  const sills = [...root.querySelectorAll('[data-sill]')].map(node=>({node,id:node.getAttribute('data-sill')}))
  // The locator and the picker show the actual clear width of each opening.
  function doors(gates) {
    if (!gates) return
    for (const item of sills) {
      const gate=gates[item.id]
      if(!gate)continue
      const position=Math.round(gate.progress*50)/50
      if(item.last===position)continue
      item.last=position
      item.node.setAttribute('stroke-dasharray',position===0?'none':[(1-position)/2,position,(1-position)/2,1].join(' '))
      item.node.setAttribute('stroke',position===1?'#6dd2c2':'#ffb65e')
    }
  }
  return {
    cargo, doors,
    bunks: symbol('.iv-bunks', bunks),
    bridgeSeats: symbol('.iv-jump-seats', jumpSeats),
    shopSeats: symbol('.iv-shop-seats', crashSeats)
  }
}

export function compartment(x, y, z, bounds = defaults, load = 'apc') {
  const pod=ship.escapePod
  if (y<pod.top && y>=pod.base && Math.abs(x)<=pod.width/2 && Math.abs(z-pod.station)<=pod.length/2) return 'Rescue pod'
  const { fore, aft, half, edge, cargoAft, stairs, floor } = bounds
  const side = x < 0 ? 'Port' : 'Starboard'
  const d = Math.abs(x)
  const inWell = z >= wellFore && z <= wellAft && d >= wellInner && d <= wellOuter
  const onDais = z >= daisFore && z <= daisAft && d <= daisHalf
  const lower = z >= stairsFore ? floor : inWell ? -ship.bridge.wellDepth : onDais ? daisHeight : 0
  const {x:cx,width,ladders,lower:bilge,height}=ship.tubes
  const upper=tubeFloor('upper',z)
  if(Math.hypot(x,z-ship.crossroads.rescue)<ship.roofLift.bore&&y>ship.crewHeight)return y>=ship.roofLift.roof?'Dorsal deck':'Roof lift'
  if(y>=upper && y<=upper+height && tubeContains(x,z,'upper',true))return 'Upper Jeffries tube'
  if(y>=bilge && y<=bilge+height && tubeContains(x,z,'lower',true))return 'Lower Jeffries tube'
  if (z >= serviceStart && z <= serviceEnd && d > corridor && d <= torchSide(z) && y>=0 && y<=ship.crewHeight) return side+' torch access'
  const store = z >= airlockAft && z < stairsFore ? stores.find(room => z < room.aft) : null
  if (y > ship.crewHeight + .05 || y < lower - .05 || z < 0 ||
      z > (d < half ? aft : cargoAft) ||
      d > (z < airlockAft ? widthAt(z) : z < fore ? (store?.edge ?? corridor) : edge)) return 'Off deck'
  if (store && d > corridor) {
    const ladder = ladders.findIndex(at=>Math.abs(z-at) < width/2)
    if(ladder!==-1 && d<cx+width/2) return 'Ladder '+(x<0?'P':'S')+(ladder+1)
    return side + store.label
  }
  if (z < liftAft) return 'Lift'
  if (z < labAft) return d < spine ? 'Fore passage' : x < 0 ? 'Med bay' : 'Lab'
  if (z < cabinFore) return 'Lounge'
  if (z < junctionFore) {
    if (d < spine) return 'Spine'
    for (const [id, room] of cabins) {
      if (room.side !== Math.sign(x) || z < room.fore || z >= room.aft) continue
      if (room.edge && d > room.edge) return 'Off deck'
      if (room.ensuite) {
        const [inner, front, outer, back] = room.ensuite
        if (d >= inner && d < outer && z >= front && z < back) {
          const label = id === 'capt' ? 'Captain’s' : id === 'guest' ? 'Guest' : ship.rooms[id]
          return label + ' ensuite'
        }
      }
      return id === 'capt' ? 'Captain’s cabin' : ship.rooms[id]
    }
    return 'Off deck'
  }
  if (d > corridor && z < airlockAft) return side + (z < airlockFore ? ' robot bay' : ' airlock')
  if (z < bridgeFore) return 'Junction'
  if (z < stairsFore && d > bridgeHalf) return side + (z >= ship.crossroads.bayLock ? ' bay lock' : ' passage')
  if (z < bridgeAft) return 'Bridge'
  if (z < driveFore) return 'Avionics'
  if (z < driveFore + service) return 'Service'
  if (z < plantFore - service) return 'Jump drive'
  if (z < workshopFore) return z < plantFore || z >= workshopFore - service || d < service / 2 ? 'Service' : 'Power plant'
  if (z < stairsFore) return 'Workshop'
  if (z < fore) {
    if (d <= stairs.bottom) return 'Bay landing'
    return side + (d >= stairs.top ? ' landing' : ' stairs')
  }
  if (d < half) return 'Vehicle bay'
  if (load === 'apc' && z < ship.vehicleBays.columns[1]) return (x < 0 ? 'P1' : 'S1') + ' vehicle bay'
  return side + ' cargo'
}

export function createLocator(figure, plan) {
  const svg = figure.querySelector('svg')
  svg.innerHTML = '<g class="iv-chart"></g>' + bearing
  const chart = svg.querySelector('.iv-chart')
  const bounds = deckBounds(plan)
  drawChart(chart, plan, bounds)
  const heading = svg.querySelector('.iv-bearing')
  const caption = figure.querySelector('figcaption')
  let lastX, lastZ, lastAngle, label, inTube = false

  return function locate(position, yaw, zone, load) {
    // Cache screen-relevant precision. The driver may mutate position in place.
    const x = Math.round(position[0] * 50) / 50
    const z = Math.round(position[2] * 50) / 50
    const angle = Math.round(yaw * 180 / Math.PI)
    if (angle !== lastAngle) {
      heading.setAttribute('transform', `rotate(${angle})`)
      lastAngle = angle
    }
    if (x !== lastX || z !== lastZ) {
      // In free flight keep at least part of the deck visible as a reference.
      const distance = Math.hypot(x, Math.max(0, -z, z - bounds.aft))
      const scale = 10 / Math.max(10, distance)
      chart.setAttribute('transform', `scale(${scale}) translate(${-x} ${-z})`)
    }
    // Use the unrounded eye position when crossing a doorway or stair landing.
    if (zone==='tube')chart.classList.toggle('iv-in-bilge',position[1]<0)
    if (inTube !== (zone==='tube')) chart.classList.toggle('iv-in-tube',inTube=zone==='tube')
    const room = zone==='pod'?'Rescue pod':zone==='apron'?'Landing apron':zone==='ramp'?'Ramp':zone==='car'?'Boarding lift':
      compartment(position[0], position[1], position[2], bounds, load)
    if (label !== room) caption.textContent = label = room
    lastX = x
    lastZ = z
  }
}

// The picker shows the whole ship, bow left. A walking preset marks the
// observer's position. Exterior and section presets mark the point of interest.
export function createPreview(svg, source) {
  svg.setAttribute('viewBox', `${-nose - 4} ${-beam - 4} ${stern + nose + 8} ${2 * beam + 8}`)
  svg.innerHTML = `<g transform="rotate(-90)">
    <g class="iv-pin">
      <circle r="4.1" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width=".44"/>
      <circle r="1.75" fill="currentColor" stroke="#07111c" stroke-width=".65"/>
      <path fill="currentColor" d="M0-7.6 1.6-5.2H-1.6Z"/>
    </g>
  </g>`
  const pin = svg.querySelector('.iv-pin')
  const arrow = pin.querySelector('path')
  const chart = source.cloneNode(true)
  chart.removeAttribute('transform')
  pin.parentNode.insertBefore(chart, pin)
  return view => {
    chart.classList.toggle('iv-in-tube', !!view.tube || view.id.startsWith('ladder') || view.id==='tubeplan')
    chart.classList.toggle('iv-in-bilge',view.tube==='lower')
    const walking = view.mode === 'walk'
    const [x, , z] = walking ? view.eye : view.target
    const angle = walking ? Math.atan2(view.target[0] - x, z - view.target[2]) * 180 / Math.PI : 0
    pin.setAttribute('transform', `translate(${x} ${z}) rotate(${angle})`)
    arrow.setAttribute('visibility', walking ? 'visible' : 'hidden')
  }
}
