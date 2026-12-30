// Stable location IDs are independent of the camera presets.
export const environments = [
  { id: 'earth', title: 'Low Earth orbit' },
  { id: 'berth', title: 'Landed on Caldera 09' },
  { id: 'atmosphere', title: 'Atmospheric flight', intakes: true },
  { id: 'jovian', title: 'Jovian fuel scoop', intakes: true },
  { id: 'moon', title: 'Low lunar orbit' },
  { id: 'rings', title: 'Ringed world' },
  { id: 'belt', title: 'Asteroid belt' },
  { id: 'deep', title: 'Deep space' },
  { id: 'warp', title: 'At warp' },
  { id: 'rocky', title: 'Alien rocky world', intakes: true }
]

const intakeWorlds = new Set(environments.filter(e => e.intakes).map(e => e.id))
export const inAtmosphere = state => !state.landed && intakeWorlds.has(state.environment)

