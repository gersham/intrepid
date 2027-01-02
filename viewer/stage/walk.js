import { Box3, BufferAttribute, BufferGeometry, Frustum, Matrix4, Vector3 } from 'three';
import { design, rampStation, rampToe } from './stations.js';
import { cellAt, inCell, leafBit, sectionBit } from './sight.js';

const { bayStairs, isolation, cargoHatches, crossroads } = design;
const bulkhead = isolation.at(-1);
const halfWidth = cargoHatches.pivot[0] + 1;
const openings = new Box3(new Vector3(-halfWidth, cargoHatches.sill - 1, rampStation - 1),
  new Vector3(halfWidth, cargoHatches.sill + cargoHatches.height + 1, cargoHatches.pivot[1] + 1));

// The export joins fittings by material across the length of the ship. Keep
// a second index into the same vertex buffers for the enclosed bay. Retain
// complete triangles crossing a boundary, a guard band around the pressure
// shell, the entire roof and everything beyond the ramp (including through
// the side hatches). Never trim the passages, their windows or moving parts.
// The torch rooms open off the lock through a shutter in the side wall, so
// the wings are only out of sight from the stairheads aft.
function baySubset(source, world, outpost) {
  const { index, attributes: { position } } = source;
  if (!index || source.groups.length || index.count < 3000) return;
  const v = new Vector3();
  const outside = new Uint8Array(position.count);
  for (let i = 0; i < position.count; ++i) {
    v.fromBufferAttribute(position, i).applyMatrix4(world);
    if (v.z >= openings.min.z) continue;
    outside[i] = outpost ? 1 : v.z < bulkhead - 2 ? 1 : v.z < bayStairs.fore ? 0 :
      (v.x < -halfWidth ? 2 : 0) | (v.x > halfWidth ? 4 : 0);
  }
  const src = index.array, dst = new src.constructor(index.count);
  let count = 0;
  for (let i = 0; i < index.count; i += 3) {
    const a = src[i], b = src[i + 1], c = src[i + 2];
    if (outside[a] & outside[b] & outside[c]) continue;
    dst[count++] = a;
    dst[count++] = b;
    dst[count++] = c;
  }
  if (count > .9 * src.length) return;
  const geometry = new BufferGeometry();
  for (const key in source.attributes) geometry.setAttribute(key, source.attributes[key]);
  geometry.setIndex(new BufferAttribute(dst.slice(0, count), 1));
  // Keep the same draw ordering, particularly at coplanar seams.
  if (!source.boundingSphere) source.computeBoundingSphere();
  geometry.boundingSphere = source.boundingSphere;
  return geometry;
}

// Can any point of a box be seen through a rectangular opening? The hole
// lies across one axis at `plane`, facing `side`. Compare the box with the
// four planes from the eye through its edges. Conservative for every box.
const axes = ['x', 'y', 'z'];
export function throughOpening(eye, box, hole) {
  const { axis, plane, side } = hole;
  const reach = (eye[axis] - plane) * side;
  // Standing in the opening, or with the box straddling it.
  if (reach < .5 || (side > 0 ? box.max[axis] >= plane : box.min[axis] <= plane)) return reach > -.5;
  const near = (side > 0 ? eye[axis] - box.max[axis] : box.min[axis] - eye[axis]) / reach;
  const far = (side > 0 ? eye[axis] - box.min[axis] : box.max[axis] - eye[axis]) / reach;
  for (const k of axes) {
    if (k === axis) continue;
    const lo = hole.min[k] - eye[k], hi = hole.max[k] - eye[k];
    if (box.max[k] < eye[k] + lo * (lo < 0 ? far : near) || box.min[k] > eye[k] + hi * (hi > 0 ? far : near)) return false;
  }
  return true;
}

// Looking forward from engineering, the only sightlines to earlier crew
// compartments run down the two straight passages. Keep the *same* passage
// through each bulkhead, including the glass of closed doors and the far
// junction.
const stations = [...isolation, design.stations.find(z => z > crossroads.rescue)];
const clearance = design.passage / 2 + .1;
function downAisle(eye, box, centre) {
  for (const z of stations) {
    if (box.max.z >= z) continue;
    const near = (eye.z - box.max.z) / (eye.z - z);
    const far = (eye.z - box.min.z) / (eye.z - z);
    const dx = centre - eye.x;
    const left = (dx - clearance) * (dx < clearance ? far : near) + eye.x;
    const right = (dx + clearance) * (dx < -clearance ? near : far) + eye.x;
    if (left > box.max.x || right < box.min.x) return false;
  }
  return true;
}
function throughPassage(eye, box) {
  return downAisle(eye, box, -bayStairs.entry) || downAisle(eye, box, bayStairs.entry);
}

// Fittings outside the pressure shell that no point of the deck can see. An
// ID buffer from every part of the floor, with the doors open and shut, is
// the evidence. The escape pod and the overhaul deck do show, close by.
const outboard = /^(Airframe \/ (Magazine|Watch posts|Atmosphere processors|Orbital |Atmospheric |Foredeck turret)|Machinery \/ (Magazine|Wing systems))/;
const beside = /^((Airframe|Machinery) \/ Escape |Airframe \/ Overhaul deck)/;
// Keep unknown groups, the articulated stern, lower gear and underbody.
// The latter are visible underneath the ramp on approach from the apron.
// The ventral trays stay on: joints beside the stairs show them in a line.
const upperWorks = /^(Roof lift \/|Crew deck \/ Fore lift)/;
const underbody = /^Airframe \/ (Tip emitters|Fuel covers|Boarding socket|Landing |Doors)/;
const shell = /^(Airframe \/ (Hull|Stern)|Crew deck \/ Jeffries tubes|Machinery \/ (Deck services|Tanks \/ .+))$/;
const rooms = /^(Crew deck \/ (Workshop|Transit \/ .+|Pressure frames)|Vehicle deck \/ (Hold|Survey APC))$/;
// Compartments with no opening to the outside, seen only through an open
// docking port. The others can also be seen from the ground through the
// stern, or past the glass of a port on their own side.
const enclosed = /^(Crew deck \/ (Command|Accommodation|Science|Avionics|Service runs)|Machinery \/ (Jump drive|Power plants|Water recovery|Stern lattice))/;
const aft = /^(Crew deck \/ (Workshop|Transit \/|Pressure frames)|Vehicle deck \/ Survey APC|Load \/)/;
const docking = /^Crew deck \/ (Transit \/|Pressure frames|(Port|Starboard) EVA)/;
const storeroom = /^Crew deck \/ (Port|Starboard) stores$/;
// Except where one reaches the belly. The stores only show from right
// underneath. The drive bays hang well below the deck, low enough to break
// the skyline from further along.
const belly = -.6;
const beneath = new Vector3(2, 8, 2), along = new Vector3(28, 8, 28), round = new Vector3(14, 8, 14);
// The body of the mission pack over the front wall of the bay shuts out the
// sky above the joint in the ceiling there.
const pack = /^(Machinery \/ Magazine|Airframe \/ Survey) [A-Z]$/;
// Stowed behind closed covers for as long as the ship flies.
const stowed = /^Airframe \/ (Landing gear|Ramp actuator)/;
const berthed = /^(Airframe \/ Atmospheric drone|Machinery \/ Escape pod)/;
// Low, directly aft of the sill, the deckhead hides the dorsal fittings.
// The hold liner and the two stair bulkheads screen the service runs.
// Keep the workshop window, the stair doors and the hold detail.
const screened = /^(Crew deck \/ (Jeffries tubes|(Port|Starboard) stores)|Machinery \/ Tanks \/)/;

export function makeWalkView(ship, meta, apron) {
  const sliders = new Map((meta.gates ?? []).map(part => [part.name, part]));
  const frustum = new Frustum(), view = new Matrix4();
  const bits = new Map(), cover = new Set();
  let hold = -1, well = null;
  const fore = [], upper = [], lower = [], outer = [], near = [], closed = [], inner = [], lift = [], gear = [], pods = [];
  const doors = [], fixed = [], hidden = [], swapped = [], ports = [], behindLiner = [];
  const stern = { axis: 'z', plane: rampStation, side: 1, min: openings.min, max: openings.max };
  // The two stairheads are the only way from the bay to the crew deck doors.
  const heads = [-1, 1].map(side => ({ axis: 'z', plane: bayStairs.fore, side: 1,
    min: new Vector3(side * bayStairs.entry - clearance, -.2, 0), max: new Vector3(side * bayStairs.entry + clearance, 2.4, 0) }));
  const release = new Map((meta.mechanisms ?? []).map(part => [part.name, part.gate]));
  const hide = node => {
    if (node.visible) {
      hidden.push(node);
      node.visible = false;
    }
  };
  const box = name => {
    const b = meta.bounds?.[name];
    return b && new Box3(new Vector3(...b[0]), new Vector3(...b[1]));
  };
  function collect(node, trim, store = false) {
    node.traverse(mesh => {
      if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences || !mesh.geometry.attributes.position) return;
      // A nested hinge (for example a folding jump seat) owns its bounds.
      for (let parent = mesh; parent !== node; parent = parent.parent) {
        if (meta.groups?.[parent.name]) return;
      }
      const source = mesh.geometry;
      const bounds = new Box3().setFromObject(mesh).expandByScalar(.02);
      const subset = trim && !mesh.isInstancedMesh && !mesh.material.transparent && !Array.isArray(mesh.material)
        ? baySubset(source, mesh.matrixWorld, node === apron) : null;
      fixed.push({ node, mesh, source, subset, bounds, store });
    });
  }
  ship.traverse(node => {
    const area = meta.groups?.[node.name];
    if (!area) return;
    const slider = sliders.get(node.name), bounds = box(node.name);
    if (screened.test(area)) behindLiner.push(node);
    bits.set(node, sectionBit(node.name));
    if (pack.test(area) && bounds?.min.z < bayStairs.fore && bounds.max.z > bayStairs.fore) cover.add(node);
    if (slider && bounds) {
      // The manifest box is at the exported rest pose. Include the entire
      // stroke, in either direction, without taking ownership of the door.
      const delta = new Vector3(...slider.delta);
      bounds.union(bounds.clone().translate(delta.multiplyScalar(slider.rest ? -1 : 1))).expandByScalar(.02);
      const internal = !area.startsWith('Airframe /');
      doors.push({ node, bounds, internal, crew: area.startsWith('Crew deck /'), bit: leafBit(node.name) });
      if (!internal) {
        // Both plugs of a docking port. The deck is visible past their glass.
        const side = Math.sign(bounds.min.x + bounds.max.x);
        let port = ports.find(p => p.side === side);
        if (!port) ports.push(port = { axis: 'x', side, gate: slider.gate, plane: Infinity * side, min: bounds.min.clone(), max: bounds.max.clone() });
        port.plane = side > 0 ? Math.min(port.plane, bounds.min.x) : Math.max(port.plane, bounds.max.x);
        port.min.min(bounds.min);
        port.max.max(bounds.max);
      }
    }
    const store = storeroom.test(area);
    if (/^(Load|Vehicle deck) \/|^Machinery \/ Magazine /.test(area)) fore.push(node);
    if (upperWorks.test(area)) upper.push(node);
    if (area.startsWith('Crew deck / Fore lift')) lift.push(node);
    if (area === 'Crew deck / Fore lift' && bounds) well = bounds.clone().expandByVector(round);
    if (area === 'Vehicle deck / Hold') hold = sectionBit(node.name);
    if (stowed.test(area)) gear.push(node);
    if (berthed.test(area) && release.has(node.name)) pods.push({ node, gate: release.get(node.name) });
    if (underbody.test(area)) lower.push(node);
    // Any socket can take the survey array, including the aftmost bay.
    if (meta.modules?.[node.name]?.pack === 'survey' || outboard.test(area)) outer.push(node);
    if (beside.test(area) && bounds) near.push({ node, bounds: bounds.expandByScalar(8) });
    const sealed = enclosed.test(area), low = sealed && !(bounds?.min.y > belly);
    if (sealed && !low) closed.push({ node, bounds });
    else if (!slider && bounds && (low || store || aft.test(area) || docking.test(area)))
      inner.push({ node, bounds: bounds.expandByScalar(.1), stern: store || aft.test(area), store, sealed, port: docking.test(area), moves: /^(Load|Vehicle deck) \//.test(area),
        under: low || store ? bounds.clone().expandByVector(low ? along : beneath) : null });
    const trim = shell.test(area);
    if (store || trim || rooms.test(area)) collect(node, trim, store);
  });
  if (apron) {
    apron.updateWorldMatrix(true, true);
    collect(apron, true);
  }

  // The ship from outside, walking or in orbit. Its interior can only be
  // seen through the stern while that stands open, and the docking ports.
  function exterior(eye, state) {
    const open = !!state.landed && (state.rampProgress > 0 || state.pose?.cargo > 0);
    const docked = bounds => ports.some(hole => throughOpening(eye, bounds, hole));
    // An open port also shows a little of the stores and the sealed rooms.
    const inside = bounds => bounds && ports.some(hole => state.gateIndex?.[hole.gate]?.progress > 0 && throughOpening(eye, bounds, hole));
    // The ramp zone starts inside the bay, a little forward of the opening.
    const aboard = state.zone === 'ramp' && eye.z < rampStation + .5;
    const astern = bounds => open && (aboard || throughOpening(eye, bounds, stern));
    const upstairs = bounds => heads.some(hole => throughOpening(eye, bounds, hole));
    // Even shut, the hatches and ramp show slivers of the load along their
    // seams from astern and from underneath.
    const load = open || eye.z > bulkhead;
    for (const { node, bounds, crew, internal } of doors) {
      if (!internal || docked(bounds)) continue;
      if (!astern(bounds) || (crew && !(upstairs(bounds) && (bounds.max.z >= bulkhead || throughPassage(eye, bounds))))) hide(node);
    }
    if (state.mode === 'orbit') {
      if (!state.landed) for (const node of gear) hide(node);
      for (const { node, gate } of pods) if (!state.gateIndex?.[gate]?.progress) hide(node);
      if (!load) for (const { node, moves } of inner) if (moves && !node.userData.released) hide(node);
      return;
    }
    for (const { node, bounds } of closed) if (!inside(bounds)) hide(node);
    // The belly plug hides the fore lift until its car starts down, except
    // for the gap around it, from close underneath.
    if (!state.lockProgress && !well?.containsPoint(eye)) for (const node of lift) hide(node);
    // The load rig moves its own cargo.
    for (const { node, bounds, stern: aftward, store, sealed, port, moves, under } of inner) {
      if (node.userData.released) continue;
      if (moves ? load : under?.containsPoint(eye) || (port && docked(bounds)) || ((sealed || store) && inside(bounds)) ||
          (aftward && astern(bounds) && (!store || upstairs(bounds)))) continue;
      hide(node);
    }
  }

  return {
    prepare(camera, eye, state) {
      if (state.ghost || state.climb || state.seat) return;
      if (state.mode === 'orbit') {
        // An orbit camera can be flown into the ship.
        if (Math.abs(eye.x) > 18 || eye.y > 12 || eye.y < -8 || eye.z < -10 || eye.z > rampToe + 5) exterior(eye, state);
        return;
      }
      if (state.mode !== 'walk') return;
      const deck = state.zone === 'deck';
      if (!deck && state.zone !== 'ramp' && state.zone !== 'apron') return;
      const cell = deck ? cellAt(state, eye) : null;
      const x = Math.abs(eye.x);
      const bay = deck && eye.z >= bulkhead + .5 &&
        x <= (eye.z < bayStairs.fore ? bayStairs.entry + clearance : design.cargoEdge);
      const lane = !deck && x < design.ramp[0] / 2 && eye.z >= rampStation - 1 && eye.z < rampToe + 5;
      const lowAft = state.driver && !deck && x < design.ramp[0] / 2 && eye.y < -.4 &&
        eye.z >= rampStation - .8 && eye.z <= rampToe + 7;
      if (lowAft) {
        for (const node of behindLiner) hide(node);
        for (const {node, bounds, crew} of doors) if (crew && bounds.max.z < bulkhead - 1) hide(node);
      }
      const forward = deck && eye.z < crossroads.rescue;
      const above = bay || ((lane || lowAft) && !state.gates?.some(g => g.kind === 'mission' && g.progress > 0));
      // The baked table overrules the names: a later export may open a seam.
      const drop = node => { if (!cell || !inCell(cell, bits.get(node))) hide(node); };
      if (cell || above) {
        for (const node of outer) if (!above || !cover.has(node)) drop(node);
        for (const { node, bounds } of near) if (above || !bounds.containsPoint(eye)) drop(node);
      }
      if (above) for (const node of upper) drop(node);
      if (bay) for (const node of lower) drop(node);
      // Wherever the table shows no part of the hold, its load is out of sight.
      if (cell && hold >= 0 && !inCell(cell, hold)) for (const node of fore) drop(node);
      if (!deck) exterior(eye, state);
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        camera.coordinateSystem, camera.reversedDepth);
      if (apron && bay && !frustum.intersectsBox(openings)) hide(apron);
      for (const { node, bounds, crew, bit } of doors) {
        if (!node.visible) continue;
        if (!frustum.intersectsBox(bounds) || ((bay || lane) && crew && !throughPassage(eye, bounds)) ||
            (bit < 0 ? forward && bounds.min.z > isolation[0]
              : cell && !inCell(cell, bit) && bounds.distanceToPoint(eye) > 1.55)) hide(node);
      }
      for (const entry of fixed) {
        const { node, mesh, bounds, subset, store } = entry;
        if (!node.visible || !mesh.visible || (node === apron && !state.landed)) continue;
        if (!frustum.intersectsBox(bounds) || ((bay || lane) && store && !throughPassage(eye, bounds))) hide(mesh);
        else if (bay && subset) {
          mesh.geometry = subset;
          swapped.push(entry);
        }
      }
    },
    // Picking, the load rig, pressure controller and next shadow pass must
    // see exactly their own state, even if the renderer throws.
    restore() {
      for (const node of hidden) node.visible = true;
      for (const entry of swapped) entry.mesh.geometry = entry.source;
      hidden.length = swapped.length = 0;
    },
    dispose() {
      for (const entry of fixed) entry.subset?.dispose();
    },
  };
}
