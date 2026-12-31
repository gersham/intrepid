import visibility from '../payload/visibility.json' with { type: 'json' };

// Potentially visible sections per half-metre deck cell, from visibility.py.
const { names, cells, leaves } = visibility;
export const sectionBit = name => names.indexOf(name);
// Tables baked before the sliding leaves were traced have no bits for them.
// Report those as unknown, which leaves the panel to frustum culling.
export const leafBit = name => leaves ? names.indexOf(name) : -1;
export const inCell = (cell, index) => index >= 0 && !!(cell[index >>> 5] & (1 << (index & 31)));

// The rays start at eye height on the open deck. Unknown squares, free
// flight, seats, ladders and the ground outside have no cell.
export function cellAt(state, eye) {
  if (state.mode !== 'walk' || state.ghost || state.seat || state.climb || state.zone === 'tube' || state.zone === 'pod') return null;
  if (state.landed && state.zone !== 'deck') return null;
  if (Math.abs(eye.x) >= 12) return null;
  return cells[Math.floor(eye.x * 2) + 32 + 64 * Math.floor(eye.z * 2)];
}
