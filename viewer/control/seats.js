import deck from './deck.json' with { type: 'json' };
import { compartment } from '../interface/deck.js';

// Every place, including repeated furniture instances, is recorded by the
// modelling pass in its installed frame. Room matching prevents a shortcut
// through a partition, e.g. from the spine to a closed cabin.
export const seats = deck.seats.map(s => ({
  ...s, room: compartment(...s.eye), station: ['captain', 'helm', 'operations'].includes(s.kind)
}));
export const seatById = new Map(seats.map(s => [s.id, s]));

export function findSeat(state, position, yaw, hit) {
  if (state.mode !== 'walk' || state.ghost || state.zone !== 'deck' || state.seat) return null;
  const { x, y, z } = position;
  const room = compartment(x, y, z);
  let best = Infinity, focus = null;
  for (const seat of seats) {
    if (room !== seat.room) continue;
    const [sx, sy, sz] = seat.eye;
    const dx = sx - x, dz = sz - z, d = Math.hypot(dx, dz);
    if (d > (hit ? 4.9 : seat.station ? 2.85 : 1.68) || Math.abs(sy - y) > .98) continue;
    let score;
    if (hit) {
      // Test the first visible surface in the seat's own axes. No click
      // targets behind a closed door, under a desk or through a bulkhead.
      const hx = hit.x - sx, hz = hit.z - sz, hy = hit.y - sy;
      const c = Math.cos(seat.yaw), s = Math.sin(seat.yaw);
      const width = seat.station ? .49 : seat.kind === 'sofa' || seat.kind === 'bench' ? .48 : .34;
      const forward = hx * s - hz * c;
      if (Math.abs(hx * c + hz * s) > width || hy < -1.12 ||
          hy > (seat.station || seat.fitting ? .38 : -.06) ||
          forward < (seat.station ? -.56 : -.43) || forward > (seat.station ? .51 : .37)) continue;
      score = hx * hx + hz * hz;
    } else {
      const align = (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / Math.max(.001, d);
      if (align < .16 && d > .94) continue;
      score = d * .6 + (1 - align) * 1.42;
    }
    if (score < best) { best = score; focus = seat; }
  }
  return focus;
}
