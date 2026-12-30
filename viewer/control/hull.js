import { Vector3 } from 'three';
import hull from './hull.json' with { type: 'json' };
import ship from '../../ship.json' with { type: 'json' };
import { apronObjects } from './surface.js';

// One small collection of convex volumes covers the whole airframe. Their
// first three slabs are the X/Y/Z bounds, so most never need a detailed test.
// The clearance includes the corners of the near plane at wide screen angles.
const padding = .22;
const axes = hull.axes.map(axis => new Vector3(...axis).normalize());
const pad = cell => ({
  limits: cell.map((cm, i) => cm * .01 + (i % 2 ? padding : -padding)), firstSide: -1
});
const cells = hull.cells.map(pad);
const parked = cells.concat((hull.landed ?? []).map(pad));
for (const { x, z, c, s, halfX, halfZ, height } of apronObjects) {
  // Project oriented crate and crew bounds onto the same axes as the ship.
  const limits = axes.flatMap(axis => {
    const mid = axis.x * x + axis.y * (ship.groundElevation + height / 2) + axis.z * z;
    const span = halfX * Math.abs(c * axis.x + s * axis.z) + height / 2 * Math.abs(axis.y)
      + halfZ * Math.abs(c * axis.z - s * axis.x) + padding;
    return [mid - span, mid + span];
  });
  parked.push({ limits, firstSide: 1 });
}
// The annexes, beacons and floodlights live in the berth asset, outside
// the hull bake. Long camera flights can cross the perimeter of the pad.
function berthBox(left, right, fore, aft, top, base = ship.groundElevation, mirrored = false) {
  const limits = [left - padding, right + padding, base - padding, top + padding,
    fore - padding, aft + padding];
  parked.push({ limits, firstSide: mirrored ? -1 : 1 });
  return limits;
}
for (const x of [-46.94, 34.4]) {
  berthBox(x - 3.31, x + 3.31, 12.1, 20, -1.74);
  berthBox(x - 3.31, x + 3.31, 20.26, 24.06, 1.54);
}
for (const [x, z, high] of [[45, -9, 24], [45, 37, 16], [45, 86, 24], [-45, 86, 24], [-55, 70, 30]]) {
  berthBox(x - 1.76, x + 1.76, z - 1.76, z + 1.76, high + .16);
}
berthBox(-63.51, -54.24, 10.12, 65.89, -1.13);
berthBox(-62.5, -48.86, 63.05, 82.95, 7.81);
berthBox(28.06, 75.38, 64.05, 73.88, 8.29);
const arrivals = berthBox(-58.83, 58.83, -49.68, -33.96, 5.31);
const freight = berthBox(-61.33, 61.33, 116.96, 132.68, 8.61);
for (let z = -7; z <= 93; z += 20) {
  berthBox(27.67, 28.33, z - .33, z + .33, -3.22, undefined, true);
}
berthBox(25.44, 26.82, -20, 100, -4.74, undefined, true);
berthBox(63.38, 64.62, -31.24, 105, -4.13, undefined, true);
for (const z of [-29, 112.5]) berthBox(-61.4, 62.3, z - .4, z + .4, -4.22);
// Four pairs of work lights hang under the fixed tail, measured aft of
// the ramp sill. Leave the ground below the fixtures free for low orbits.
const sill = ship.stations.at(-1);
for (const [x, h, z, w] of [[1.68, 1.469, 2.27, .46], [4.364, .926, 4.114, .46],
  [5.733, -2.886, 2.258, .47], [2.629, 2.242, 8.393, .6]]) {
  berthBox(x - w, x + w, sill + z - .3, sill + z + .3, h + .3, h - .28, true);
}
export const apronLimit = ship.groundElevation + .29;
const normal = new Vector3();
const radial = new Vector3();
const probe = new Vector3();
const top = Math.max(...parked.map(c => c.limits[3])) + 1;
const bottom = Math.min(...parked.map(c => c.limits[2])) - 1;

// Fraction of a motion segment that stays in free space. Clip the hull by
// the same horizontal plane as the viewer so zooming into a section works.
export function travel(from, to, section = Infinity, hit, landed = false) {
  const ceiling = section + padding;
  if (Math.min(from.y, to.y) > ceiling) return 1;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const minZ = Math.min(from.z, to.z), maxZ = Math.max(from.z, to.z);
  const minY = Math.min(from.y, to.y), maxY = Math.max(from.y, to.y);
  let first = Infinity;
  // Clip the gesture itself against the apron. Moving just the camera at
  // render time would leave the orbit pivot and the next drag underground.
  if (landed && to.y < apronLimit) {
    first = from.y <= apronLimit ? 0 : (apronLimit - from.y) / dy;
    hit?.set(0, 1, 0);
  }
  for (const { limits: cell, firstSide } of landed ? parked : cells) {
    if (minZ > cell[5] || maxZ < cell[4] || minY > cell[3] || maxY < cell[2] || ceiling < cell[2]) continue;
    // Both halves of the ship share a map. Reflect the segment, including
    // any part that crosses the centreline, before clipping it to each side.
    side: for (let sign = firstSide; sign <= 1; sign += 2) {
      const x = sign * from.x, endX = sign * to.x;
      if (Math.min(x, endX) > cell[1] || Math.max(x, endX) < cell[0]) continue;
      let enter = -Infinity, leave = Math.min(first, 1), face = 0, direction = 0;
      for (let i = 0; i < cell.length / 2; i++) {
        const axis = axes[i];
        const lo = cell[i * 2], hi = i === 1 ? Math.min(cell[3], ceiling) : cell[i * 2 + 1];
        const a = axis.x * x + axis.y * from.y + axis.z * from.z;
        const speed = axis.x * sign * dx + axis.y * dy + axis.z * dz;
        if (Math.abs(speed) < 1e-12) {
          if (a < lo || a > hi) continue side;
          continue;
        }
        const near = ((speed < 0 ? hi : lo) - a) / speed;
        const far = ((speed < 0 ? lo : hi) - a) / speed;
        if (near > enter) {
          enter = near;
          face = i;
          direction = speed < 0 ? 1 : -1;
        }
        leave = Math.min(leave, far);
        if (enter > leave || leave < 0) continue side;
      }
      if (enter < first) {
        first = Math.max(0, enter);
        if (hit) {
          hit.copy(axes[face]).multiplyScalar(direction);
          hit.x *= sign;
        }
      }
    }
  }
  // Leave a hair of clearance so the next movement can run along the wall.
  return first === Infinity ? 1 : Math.max(0, first - .00001 / Math.max(.00001, Math.hypot(dx, dy, dz)));
}

// At a steep wall a purely horizontal orbit could slide along e.g. the
// leading edge for tens of metres. Find a way over the wing or under it.
export function clearHeight(point, section, above = true, landed = false) {
  probe.copy(point);
  probe.y = above ? top : bottom;
  const y = probe.y + (point.y - probe.y) * travel(probe, point, section, undefined, landed);
  // Keep the same 10 μm margin as a segment hit when converting the
  // contact back to spherical coordinates for the next orbit step.
  return landed ? Math.max(apronLimit + .00001, y) : y;
}

// Portrait framing can pull a preset right behind a terminal. Keep both
// the camera and the line to the ship above the roof and the approach lamps.
// Manual orbits can still descend to the concrete for a low-angle view.
export function clearArrival(eye, target) {
  eye.y = Math.max(eye.y, ship.groundElevation + 1.2);
  const terminal = eye.z > target.z ? freight : arrivals;
  const face = terminal === freight ? terminal[4] : terminal[5];
  const t = (face - target.z) / (eye.z - target.z);
  if (t > 0 && t <= 1) {
    const x = target.x + (eye.x - target.x) * t;
    if (x >= terminal[0] && x <= terminal[1]) {
      eye.y = Math.max(eye.y, target.y + (terminal[3] + .25 - target.y) / t);
    }
  }
  if (!travel(eye, eye, Infinity, undefined, true)) eye.y = clearHeight(eye, Infinity, true, true);
}

// A pan can slide along the surface. While rotating, prefer extending the
// orbit arm to keep the focus point centred, except near a grazing angle
// where the arm would need to grow by metres for a tiny pointer movement.
export function glide(from, to, section, pivot, landed = false) {
  for (let i = 0; i < 5; i++) {
    const t = travel(from, to, section, normal, landed);
    if (t === 1) return;
    const depth = (normal.dot(from) - normal.dot(to)) * (1 - t);
    if (depth < 1e-10) break;
    const dot = pivot ? radial.subVectors(to, pivot).normalize().dot(normal) : 0;
    if (dot > .45) to.addScaledVector(radial, depth / dot);
    else if (landed && normal.y < 0 && normal.y > -1 && to.y + normal.y * depth < apronLimit) {
      // At the foot of the ramp, sliding along the sloping underside can
      // push the camera into the concrete. Resolve the two planes together
      // so a low turn keeps travelling along their line of intersection.
      const rise = apronLimit + .00001 - to.y;
      const slide = (depth - normal.y * rise) / (normal.x ** 2 + normal.z ** 2);
      to.x += normal.x * slide;
      to.z += normal.z * slide;
      to.y += rise;
    } else to.addScaledVector(normal, depth);
  }
  to.lerpVectors(from, to, travel(from, to, section, undefined, landed));
}

// Give the turntable enough height to clear every part crossed during a full
// rotation. Check both the near and far radius of each rectangular footprint.
export function spinHeight(target, span, eyeY, landed = false) {
  let low = Infinity, high = -Infinity;
  for (const { limits: [left, right, bottom, top, fore, aft], firstSide } of landed ? parked : cells) {
    for (let sign = firstSide; sign <= 1; sign += 2) {
      const x = sign * target.x, z = target.z;
      const nearest = Math.hypot(Math.max(0, left - x, x - right), Math.max(0, fore - z, z - aft));
      if (nearest > span + .15) continue;
      const farthest = Math.hypot(Math.max(Math.abs(x - left), Math.abs(x - right)),
        Math.max(Math.abs(z - fore), Math.abs(z - aft)));
      if (farthest < span - .15) continue;
      low = Math.min(low, bottom - .28);
      high = Math.max(high, top + .28);
    }
  }
  if (eyeY >= high || eyeY <= low) return eyeY;
  return !landed && eyeY < target.y ? low : high;
}
