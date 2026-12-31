import table from './tank-table.js'

// The GLB sections describe locations. Every propulsion tank carries both
// graphite and water. Only the six forward W vessels supply the crew.
const root = 'Machinery / Tanks / '
const banks = { T: 'Fixed tail', A: 'Upper hull', K: 'Lower hull', F: 'Wings', W: 'Fresh water' }
const bank = code => root + banks[code]
const view = (id, title, code, eye, target, fov, framing, portrait, note, options) => ({
  id, title, group: 'Tankage', mode: 'cutaway', eye, target, fov, framing, portrait,
  note: 'Tap a tank or choose a code from Tanks. The plan link follows your selection. ' + note,
  tanks: new Set((code ? [code] : Object.keys(banks)).map(bank)),
  ...options
})

// The height control slices the selected bank. Keep the surrounding skin
// below it at hullCut so the roof never crosses the service plates.
export const tankPresets = [
  view('tankage', 'Carbon & water tanks', null, [-76.02,73.04,27.08], [0,1.2,40.46], 30, 1.74,
    {eye:[-4.57,156.9,130.24], target:[1.2,1.2,47.65], fov:40, framing:.42},
    'All 137 propulsion tanks hold beds of graphite pellets flooded with water. Look for the gold harnesses and teal water feeds. The six blue crew tanks are separate. Lower the cut to reveal the keel.',
    {section:5.45, hullCut:.55, context:['Machinery / Wing systems', 'Machinery / Stern lattice'], walkTo:'grating'}),
  view('tailtanks', 'Fixed tail tanks', 'T', [-2.5,19.44,94.52], [-.27,3.61,80.44], 34, 1.25,
    {eye:[-13.24,40.75,81.06], target:[-.48,3.61,80.16], fov:36, framing:.48},
    'All 24 T positions sit aft of the ramp hinge. The centre pair nest between the longitudinal trusses and the outer rows taper toward the transom.',
    {section:5, hullCut:1.25, context:['Machinery / Stern lattice', 'Airframe / Swing ramp'], walkTo:'ramp'}),
  view('attictanks', 'Upper hull tanks', 'A', [-34.43,57.6,31.53], [-.24,3.65,43.97], 33, 1.74,
    {eye:[-16.41,118.52,113.4], target:[1.87,3.65,49.65], fov:36, framing:.35},
    'The 46 A positions follow the roof above the cabins and vehicle bay. The rows part amidships around the jump drive and twin antimatter plants.',
    {section:5.45, hullCut:2.55, context:['Machinery / Jump drive', 'Machinery / Power plants'], walkTo:'overhead'}),
  view('keeltanks', 'Keel tanks', 'K', [-19.15,-38.67,33.4], [.36,-1.3,37.19], 33, 1.74,
    {eye:[-6.3,-78.18,77.68], target:[1.85,-1.3,39.36], fov:36, framing:.39},
    'Look up at 33 K tanks around the escape dock. At the reference load, graphite occupies 30% of each tank. Water takes up 20% between pellets and 29% outside the bed, leaving 21% spare.',
    {section:-.05, context:['Machinery / Escape dock', 'Machinery / Jump drive', 'Machinery / Power plants'], walkTo:'bilge'}),
  view('wingtanks', 'Wing tanks', 'F', [-4.25,43.02,106.2], [.46,1.01,61.4], 31, 1.4,
    {eye:[-69.15,93.81,59.72], target:[-1.73,1.01,58.55], fov:37, framing:.48},
    'Each wing carries 17 F tanks. Screened baskets keep graphite pellets out of the water lines. Gravity can assist either feed. The torches can meter pellets, water or both. Choose Walk for the starboard torch.',
    {section:3.15, hullCut:.55, context:['Airframe / Tip emitters'], walkTo:'torchS'}),
  view('water', 'Fresh water', 'W', [-8.75,14.64,9.75], [.65,-.79,11.92], 35, 1.53,
    {eye:[-.59,30.37,24.36], target:[.51,-.79,11.82], fov:36, framing:.48},
    'Two long centreline tanks and two mirrored pairs carry 27,131 litres at 98% fill. Blue jackets and white bands mark the crew supply, isolated from the torch water circuit.',
    {section:-.05, hullCut:-.1, context:[], walkTo:'mess'})
]

const inspections = new Map(tankPresets.map(p => [p.id, p]))
export const tankInspection = state => state.mode === 'cutaway' && inspections.get(state.id)

// A jacket and its fittings share draw calls with a whole bank. Resolve the
// hit in the true swept section, including the pitched wing and tail floors.
const inventory = new Map(table.map(([id, volume, carbon, water, loft]) => [
  id, { id, volume, carbon, water, loft, group:bank(id[0]), bank:banks[id[0]] }
]))
export const vessels = Array.from(inventory.values())
export function vesselFor(view, id) {
  const cell = inventory.get(id)
  return cell && inspections.get(view?.id)?.tanks.has(cell.group) ? cell : undefined
}

export function vesselAt(view, point) {
  const inspection = inspections.get(view?.id)
  if (!inspection || !point) return
  const x=point.x*1000, y=point.y*1000, station=point.z*1000
  let closest, best=47 // outside face of a mounting shoe, including mesh quantisation
  for (const cell of vessels) {
    if (!inspection.tanks.has(cell.group)) continue
    const f=cell.loft
    let dist=Math.max(f[0][0]-station,station-f[3][0])
    if (dist>=best) continue
    const i=station<f[1][0]?0:station<f[2][0]?1:2
    const a=f[i], b=f[i+1], t=Math.max(0,Math.min(1,(station-a[0])/(b[0]-a[0])))
    const lerp=j=>a[j]+t*(b[j]-a[j])
    // When looking from the front, the port copy reverses winding.
    const sign=cell.id.endsWith('P')?-1:1
    let px=lerp(15), py=lerp(16)
    for (let j=1; j<=15 && dist<best; j+=2) {
      const nx=lerp(j), ny=lerp(j+1)
      const dx=nx-px, dy=ny-py
      dist=Math.max(dist,sign*(dx*(y-py)-dy*(x-px))/Math.hypot(dx,dy))
      px=nx; py=ny
    }
    if (dist<best) { closest=cell; best=dist }
  }
  return closest
}
