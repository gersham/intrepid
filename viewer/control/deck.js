import geometry from './deck.json' with { type: 'json' };

// The baked loops are already inset by the walker's radius. Index by metre
// of ship length so even a sprint touches only the local wall segments.
function buildIndex(rings) {
  const rows = [];
  const edges = [];
  for (const loop of rings) {
    const first = edges.length;
    for (let i = 0; i < loop.length; i += 2) {
      const j = (i + 2) % loop.length;
      const x = loop[i] / 1000, z = loop[i + 1] / 1000;
      const endX = loop[j] / 1000, endZ = loop[j + 1] / 1000;
      const length = Math.hypot(endX - x, endZ - z);
      const tx = (endX - x) / length, tz = (endZ - z) / length;
      const edge = { x, z, endX, endZ, length, tx, tz, nx: -tz, nz: tx };
      edges.push(edge);
      for (let row = Math.floor(Math.min(z, endZ)); row <= Math.max(z, endZ); row++) {
        (rows[row] ??= []).push(edge);
      }
    }
    for (let i = first; i < edges.length; i++) {
      edges[i].prev = edges[i === first ? edges.length - 1 : i - 1];
      edges[i].next = edges[i + 1] ?? edges[first];
    }
  }
  return {rows,edges};
}

const layouts = new Map([['apc', buildIndex(geometry.rings)]]);
function index(load) {
  if (!geometry.layouts?.[load]) return layouts.get('apc');
  if (!layouts.has(load)) layouts.set(load, buildIndex(geometry.layouts[load]));
  return layouts.get(load);
}

// Keep every stack footprint reserved through pickup, lowering and reverse
// seeks. This leaves both side aisles clear without changing the ship's fit.
export const walkLoad = state => state.handling ? 'freight' : state.load;

export function inside(x, z, load) {
  const {rows} = index(load);
  const row = rows[Math.floor(z)];
  if (!row) return false;
  let inBounds = false;
  for (const e of row) {
    if ((e.z > z) !== (e.endZ > z) && x < e.x + (z - e.z) * e.tx / e.tz) {
      inBounds = !inBounds;
    }
  }
  return inBounds;
}

// Only needed on arrivals and leaving free flight. A point under the high
// landing can be closer to the hold than to the landing directly overhead.
// Compare heights locally without changing a valid authored starting pose.
export function place(p, feet, load) {
  const {edges} = index(load);
  const onDeck = inside(p.x, p.z, load);
  const end = geometry.stairs.aft ?? geometry.stairs.end;
  const split = Number.isFinite(feet) && p.z > geometry.bayFore - 3 && p.z < end + 1;
  const height = split ? floorHeight() : null;
  if (onDeck && (!split || Math.abs(height(p.x, p.z) - feet) < .45)) return;
  let min = onDeck ? (height(p.x, p.z) - feet) ** 2 : Infinity, hit, t;
  for (const e of edges) {
    const x = p.x - e.x, z = p.z - e.z;
    const u = Math.max(0, Math.min(e.length, x * e.tx + z * e.tz));
    let d2 = (x - u * e.tx) ** 2 + (z - u * e.tz) ** 2;
    if (d2 >= min) continue;
    if (split) {
      const level = height(e.x + u * e.tx + e.nx * .001, e.z + u * e.tz + e.nz * .001);
      d2 += (level - feet) ** 2;
    }
    if (d2 < min) {
      min = d2;
      hit = e;
      t = u;
    }
  }
  if (!hit) return;
  // At a corner step into the interior wedge, clear of both incident edges.
  const adj = t === 0 ? hit.prev : t === hit.length ? hit.next : hit;
  const nx = hit.nx + adj.nx, nz = hit.nz + adj.nz;
  const x = hit.x + hit.tx * t, z = hit.z + hit.tz * t;
  for (let step = .035 / Math.hypot(nx, nz); step > 1e-10; step *= .25) {
    p.x = x + nx * step;
    p.z = z + nz * step;
    if (inside(p.x, p.z, load)) return;
  }
  // A projection within floating-point error of an endpoint.
  p.x = (hit.x + hit.endX) * .5 + hit.nx * 1e-6;
  p.z = (hit.z + hit.endZ) * .5 + hit.nz * 1e-6;
}

// Sweep to the first outward crossing, then use only the tangential
// component of the remaining motion. A long frame can't cross a thin wall.
export function move(p, dx, dz, gates, load) {
  const {rows} = index(load);
  for (let contact = 0; contact < 6; contact++) {
    const length = Math.hypot(dx, dz);
    if (length < 1e-8) break;
    const from = Math.max(0, Math.floor(Math.min(p.z, p.z + dz)));
    const to = Math.min(rows.length - 1, Math.floor(Math.max(p.z, p.z + dz)));
    let hit, time = 1;
    for (let row = from; row <= to; row++) {
      for (const e of rows[row] ?? []) {
        const speed = -(dx * e.nx + dz * e.nz);
        if (speed <= 1e-12) continue;
        const x = p.x - e.x, z = p.z - e.z;
        const t = (x * e.nx + z * e.nz) / speed;
        // An end point exactly on a wall may round a few ulps past t=1.
        // Count it as a hit so a grazing stride can still slide along it.
        if (t < -1e-9 || t > time + 1e-9) continue;
        const along = (x + dx * t) * e.tx + (z + dz * t) * e.tz;
        if (along < -1e-9 || along > e.length + 1e-9) continue;
        time = Math.min(time, Math.max(t, 0));
        hit = e;
      }
    }
    // The baked deck includes every open threshold. Add the two faces of
    // each shut or moving door to the same sweep, so a sprint cannot tunnel
    // through it and an oblique approach slides naturally along the panel.
    if (gates) for (const g of gates) {
      if (g.id === 'podHatch' && (g.open || g.time > 0)) {
        // Swept disc against the circular lip, including a boot clearance.
        const x = p.x - g.x, z = p.z - g.z, r = g.width / 2 + .2;
        const dot = dx*x + dz*z, a = length*length;
        const d = dot*dot - a*(x*x + z*z - r*r);
        if (d >= 0 && dot < 0) {
          const t = Math.max(0, (-dot-Math.sqrt(d))/a);
          if (t <= time) {
            const u = x+t*dx, v = z+t*dz, h = Math.hypot(u, v) || 1;
            time = t;
            hit = {tx: -v/h, tz: u/h};
          }
        }
        continue;
      }
      if (!g.passage || (g.open && g.progress === 1)) continue;
      const across = g.axis === 'x';
      const dir = across ? dz : dx;
      if (Math.abs(dir) < 1e-12) continue;
      const normal = (across ? p.z : p.x) - g.line;
      if (normal * dir >= 0) continue;
      const t = Math.max(0, (Math.abs(normal) - g.clearance) / Math.abs(dir));
      if (t > time) continue;
      const along = across ? p.x - g.x + dx*t : p.z - g.z + dz*t;
      if (Math.abs(along) > g.width / 2 + .18) continue;
      time = t;
      hit = across ? {tx: 1, tz: 0} : {tx: 0, tz: 1};
    }
    const travel = hit ? Math.max(0, time - .0001 / length) : 1;
    const x = p.x + dx * travel, z = p.z + dz * travel;
    if (!inside(x, z, load)) break;
    p.x = x;
    p.z = z;
    if (!hit) break;
    const slide = (dx * hit.tx + dz * hit.tz) * (1 - travel);
    dx = slide * hit.tx;
    dz = slide * hit.tz;
  }
}

function step(distance, height) {
  // Ease over the short raised platforms instead of snapping the camera.
  const t = Math.max(0, Math.min(1, .5 + distance / .32));
  return height * t * t * (3 - 2 * t);
}

function platform(x, z, halfWidth, halfLength, radius, height) {
  const a = halfWidth - Math.abs(x), b = halfLength - Math.abs(z);
  // A soft lip follows the actual rounded corners of each platform.
  const distance = a < radius && b < radius
    ? radius - Math.hypot(radius - a, radius - b)
    : Math.min(a, b);
  return step(distance, height);
}

export function floorHeight() {
  // Elevations and swept boundaries must describe the same ship revision,
  // even when the drawing changes before the collision mesh is regenerated.
  const stairs = geometry.stairs;
  const lower = -stairs.risers * stairs.rise;
  // One stride per rise. The last footfall is on the shared landing,
  // one going beyond the lowest nosing. This keeps a bent knee above the
  // next tread on the steep flights and eases to level before the turn.
  const strideRun = stairs.axis === 'x' ? stairs.risers * stairs.going : stairs.run;
  const blend = .5 * stairs.going / strideRun;
  const dais = geometry.dais ?? { station: 32.5, halfLength: 1.37 };
  const lift = geometry.lift ?? { station: 2, radius: 1.31, height: .084 };
  const wells = geometry.wells;
  return (x, z) => {
    const width = Math.abs(x);
    if (z >= geometry.bayFore) {
      let t;
      if (stairs.axis === 'x') {
        // Both flights meet at the centre. Only the shared lower landing
        // connects aft to the vehicle deck, which is flat across its beam.
        if (z >= stairs.aft || width <= stairs.top - strideRun) return lower;
        if (width >= stairs.top) return 0;
        t = (stairs.top - width) / strideRun;
      } else {
        const edge = z < stairs.start ? geometry.landingEdge ?? geometry.halfBay : geometry.halfBay;
        if (width <= edge || z >= stairs.end) return lower;
        if (z <= stairs.start) return 0;
        t = (z - stairs.start) / stairs.run;
      }
      // Blend the vertical velocity into each landing over half a tread.
      // The centre of the flight retains a constant slope in either direction.
      const end = Math.min(t, 1 - t);
      const progress = (end < blend ? end * end / (2 * blend) : end - blend * .5) / (1 - blend);
      return lower * (t < .5 ? progress : 1 - progress);
    }
    // Command platform and the mirrored, recessed operator floors.
    if (Math.abs(z - dais.station) < dais.halfLength + .17) {
      return platform(x, z - dais.station, dais.halfWidth ?? .845, dais.halfLength, .28, dais.height ?? .206);
    }
    if (wells && Math.abs(z - wells.station) < wells.halfLength + .17) {
      return platform(width - wells.offset, z - wells.station, wells.halfWidth, wells.halfLength, .2, -wells.depth);
    }
    if (z < 4) return step(lift.radius - Math.hypot(x, z - lift.station), lift.height);
    if (geometry.trays && z > 15 && z < geometry.junction) {
      for (const [cx, cz, w, d, height] of geometry.trays) {
        if (Math.abs(x - cx) < w + .16 && Math.abs(z - cz) < d + .16) {
          return platform(x - cx, z - cz, w, d, .069, height);
        }
      }
    }
    if (!wells && z > 22 && z < 25 && x > 3) return step(x - 3.825, .172);
    return 0;
  };
}
