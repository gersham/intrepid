import ship from '../../ship.json' with {type:'json'};
import deck from './deck.json' with { type: 'json' };
import { compartment } from '../interface/deck.js';

// Every place, including repeated furniture instances, is recorded by the
// modelling pass in its installed frame. Room matching prevents a shortcut
// through a partition, e.g. from the spine to a closed cabin.
export const seats = deck.seats.map(s => ({
  ...s, room: compartment(...s.eye), station: ['captain', 'helm', 'operations'].includes(s.kind)
}));
const pod=ship.escapePod;
export const podSeats=Array.from({length:pod.seats},(_,i)=>{
  const s=i%2?1:-1, n=String(i+1).padStart(2,'0');
  return {id:'pod'+n, kind:'pod',pod:true,title:'Pod couch '+n,room:'Rescue pod',
    eye:[s*1.086,-.905,pod.station+(Math.floor(i/2)-1)*.871],yaw:-s*Math.PI/2,pitch:-.116};
});
export const podDrop=s=>pod.release*(s.gateIndex?.separate?.progress??0);
export const seatById = new Map([...seats,...podSeats].map(s => [s.id, s]));

export function findSeat(state, position, yaw, hit) {
  if (state.mode !== 'walk' || state.ghost || !['deck','pod'].includes(state.zone) || state.seat) return null;
  const {x,z}=position, inPod=state.zone==='pod';
  const offset=inPod?podDrop(state):0, y=position.y+offset;
  const room=inPod?'Rescue pod':compartment(x,y,z);
  let best = Infinity, focus = null;
  for (const seat of inPod?podSeats:seats) {
    if (room !== seat.room) continue;
    const [sx, sy, sz] = seat.eye;
    const dx = sx - x, dz = sz - z, d = Math.hypot(dx, dz);
    if (d > (hit ? 4.9 : seat.station ? 2.85 : 1.68) || Math.abs(sy - y) > .98) continue;
    let score;
    if (hit) {
      // Test the first visible surface in the seat's own axes. No click
      // targets behind a closed door, under a desk or through a bulkhead.
      const hx = hit.x - sx, hz = hit.z - sz, hy = hit.y + offset - sy;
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
