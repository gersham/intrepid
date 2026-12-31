import { Box3, BufferAttribute, BufferGeometry, Frustum, Matrix4, Vector3 } from 'three';
import { design, rampStation, rampToe } from './stations.js';

const { bayStairs, isolation, cargoHatches } = design;
const bulkhead = isolation.at(-1);
const halfWidth = cargoHatches.pivot[0] + 1;
const openings = new Box3(new Vector3(-halfWidth, cargoHatches.sill - 1, rampStation - 1),
  new Vector3(halfWidth, cargoHatches.sill + cargoHatches.height + 1, cargoHatches.pivot[1] + 1));

// The export joins fittings by material across the length of the ship. Keep
// a second index into the same vertex buffers for the enclosed bay. Retain
// complete triangles crossing a boundary, a guard band around the pressure
// shell, the entire roof and everything beyond the ramp (including through
// the side hatches). Never trim the passages, their windows or moving parts.
function baySubset(source, world, outpost) {
  const { index, attributes: { position } } = source;
  if (!index || source.groups.length || index.count < 3000) return;
  const v = new Vector3();
  const outside = new Uint8Array(position.count);
  for (let i = 0; i < position.count; ++i) {
    v.fromBufferAttribute(position, i).applyMatrix4(world);
    if (v.z >= openings.min.z) continue;
    outside[i] = outpost ? 1 :
      (v.z < bulkhead - 2 ? 1 : 0) | (v.x < -halfWidth ? 2 : 0) | (v.x > halfWidth ? 4 : 0);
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

// Looking forward from engineering, the only sightlines to earlier crew
// compartments run down the two straight passages. Project each opening
// back to both ends of the box. Keep the *same* passage through each
// bulkhead, including the glass of closed doors and the far junction.
const stations = [...isolation, design.stations.find(z => z > design.crossroads.rescue)];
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

// Keep unknown groups, the articulated stern, lower gear and underbody.
// The latter are visible underneath the ramp on approach from the apron.
const upperWorks = /^(Roof lift \/|Crew deck \/ Fore lift|Airframe \/ (Magazine|Survey [AB]|Watch posts|Atmosphere processors|Escape pod|Overhaul deck|Orbital |Atmospheric |Foredeck turret)|Machinery \/ (Magazine|Escape |Wing systems))/;
const underbody = /^Airframe \/ (Tip emitters|Ventral|Fuel covers|Boarding socket|Landing |Doors)/;
const shell = /^(Airframe \/ (Hull|Stern)|Crew deck \/ Jeffries tubes|Machinery \/ (Deck services|Tanks \/ .+))$/;
const rooms = /^(Crew deck \/ (Workshop|Transit \/ .+|Pressure frames)|Vehicle deck \/ (Hold|Survey APC))$/;

export function makeWalkView(ship, meta, apron) {
  const sliders = new Map((meta.gates ?? []).map(part => [part.name, part]));
  const frustum = new Frustum(), view = new Matrix4();
  const fore = [], upper = [], lower = [], doors = [], fixed = [], hidden = [], swapped = [];
  const hide = node => {
    if (node.visible) {
      hidden.push(node);
      node.visible = false;
    }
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
    const slider = sliders.get(node.name), box = meta.bounds?.[node.name];
    if (slider && box) {
      const bounds = new Box3(new Vector3(...box[0]), new Vector3(...box[1]));
      // The manifest box is at the exported rest pose. Include the entire
      // stroke, in either direction, without taking ownership of the door.
      const delta = new Vector3(...slider.delta);
      bounds.union(bounds.clone().translate(delta.multiplyScalar(slider.rest ? -1 : 1))).expandByScalar(.02);
      doors.push({ node, bounds, internal: area.startsWith('Crew deck /') });
    }
    if (/^(Load|Vehicle deck) \/|^Machinery \/ Magazine /.test(area)) fore.push(node);
    if (upperWorks.test(area)) upper.push(node);
    if (underbody.test(area)) lower.push(node);
    const store = /^Crew deck \/ (Port|Starboard) stores$/.test(area);
    const trim = shell.test(area);
    if (store || trim || rooms.test(area)) collect(node, trim, store);
  });
  if (apron) {
    apron.updateWorldMatrix(true, true);
    collect(apron, true);
  }

  return {
    prepare(camera, eye, state) {
      if (state.mode !== 'walk' || state.ghost || state.climb || state.seat) return;
      const deck = state.zone === 'deck';
      if (!deck && state.zone !== 'ramp' && state.zone !== 'apron') return;
      const x = Math.abs(eye.x);
      const bay = deck && eye.z >= bulkhead + .5 &&
        x <= (eye.z < bayStairs.fore ? bayStairs.entry + clearance : design.cargoEdge);
      const lane = !deck && x < design.ramp[0] / 2 && eye.z >= rampStation - 1 && eye.z < rampToe + 5;
      const forward = deck && eye.z < design.crossroads.rescue;
      if (bay || (lane && !state.gates?.some(g => g.kind === 'mission' && g.progress > 0)))
        for (const node of upper) hide(node);
      if (bay) for (const node of lower) hide(node);
      if (forward) for (const node of fore) hide(node);
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        camera.coordinateSystem, camera.reversedDepth);
      if (apron && bay && !frustum.intersectsBox(openings)) hide(apron);
      for (const { node, bounds, internal } of doors) {
        if (!node.visible) continue;
        if (!frustum.intersectsBox(bounds) || (forward && bounds.min.z > isolation[0]) ||
            ((bay || lane) && internal && !throughPassage(eye, bounds))) hide(node);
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
