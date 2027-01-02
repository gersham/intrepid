import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Sphere, Vector3 } from 'three';

// Fittings built from many small moving parts, each a node of its own with
// up to a dozen materials. They hold still nearly all the time and show or
// hide together. Draw each set as one mesh per material, and rewrite the
// vertices of a part only when it moves. The parts stay in the graph, where
// the controllers, bounds and picking use them. They move to a layer that no
// camera draws: `visible` belongs to the controllers, and some parts are meshes.
// Each leg and each side is a set of its own, to be culled out of a close view.
const sets = /^Airframe \/ (Landing gear \/ (Nose|Port|Starboard)|Watch posts \/ .[PS]|Atmosphere processors \/ (Port|Starboard)|Fuel covers \/ (Port|Starboard)) /;

export const joinedLayer = 30;

const scale = new Vector3(), origin = new Vector3();
const turn = new Quaternion(), rigid = new Matrix4();
const snorm = v => Math.round(v * 32767);
// The exported attributes are quantized, and may be interleaved.
const units = new Map([[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]]);
const raw = attribute => {
  const array = attribute.data?.array ?? attribute.array;
  return { array, stride: attribute.data?.stride ?? attribute.itemSize, from: attribute.offset ?? 0,
    unit: attribute.normalized ? 1 / units.get(array.constructor) : 1 };
};
const fields = ['position', 'normal', 'partOrigin', 'partTurn'];

function join(meshes, owners) {
  const [{ material, geometry: { attributes: { color } } }] = meshes;
  let vertices = 0, corners = 0;
  for (const { geometry: g } of meshes) {
    vertices += g.attributes.position.count;
    corners += g.index ? g.index.count : g.attributes.position.count;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Int16Array(vertices * 4), 4, true));
  geometry.setAttribute('partOrigin', new BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('partTurn', new BufferAttribute(new Int16Array(vertices * 4), 4, true));
  if (color) geometry.setAttribute('color', new BufferAttribute(new color.array.constructor(vertices * color.itemSize), color.itemSize, color.normalized));
  const index = new Uint32Array(corners);
  const parts = [];
  let at = 0, corner = 0;
  for (const mesh of meshes) {
    const { index: own, attributes } = mesh.geometry, { count } = attributes.position;
    const n = own ? own.count : count;
    for (let i = 0; i < n; ++i) index[corner++] = at + (own ? own.getX(i) : i);
    if (color) for (let i = 0; i < count; ++i) for (let k = 0; k < color.itemSize; ++k)
      geometry.attributes.color.setComponent(at + i, k, attributes.color.getComponent(i, k));
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    parts.push({ mesh, node: owners.get(mesh), at, count, sphere: new Sphere() });
    at += count;
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.boundingSphere = new Sphere();
  const joined = new Mesh(geometry, material);
  joined.matrixAutoUpdate = false;
  joined.name = 'Joined / ' + material.name;
  joined.raycast = () => {};
  return { joined, parts };
}

// This runs for every vertex of a moving part, on every frame that it moves.
function place({ mesh, at, count, sphere }, geometry) {
  mesh.updateWorldMatrix(true, false);
  mesh.matrixWorld.decompose(origin, turn, scale);
  const m = mesh.matrixWorld.elements, r = rigid.makeRotationFromQuaternion(turn).elements;
  const p = raw(mesh.geometry.attributes.position), n = raw(mesh.geometry.attributes.normal);
  const { position, normal, partOrigin, partTurn } = geometry.attributes;
  const points = position.array, normals = normal.array, origins = partOrigin.array, turns = partTurn.array;
  const qx = snorm(turn.x), qy = snorm(turn.y), qz = snorm(turn.z), qw = snorm(turn.w);
  for (let i = 0, a = p.from, b = n.from, three = at * 3, four = at * 4; i < count; ++i, a += p.stride, b += n.stride, three += 3, four += 4) {
    let x = p.array[a] * p.unit, y = p.array[a + 1] * p.unit, z = p.array[a + 2] * p.unit;
    points[three] = m[0] * x + m[4] * y + m[8] * z + m[12];
    points[three + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    points[three + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    x = n.array[b]; y = n.array[b + 1]; z = n.array[b + 2];
    const u = r[0] * x + r[4] * y + r[8] * z, v = r[1] * x + r[5] * y + r[9] * z, w = r[2] * x + r[6] * y + r[10] * z;
    const k = 32767 / Math.max(Math.abs(u), Math.abs(v), Math.abs(w), 1e-6);
    normals[four] = Math.round(u * k);
    normals[four + 1] = Math.round(v * k);
    normals[four + 2] = Math.round(w * k);
    origins[three] = origin.x;
    origins[three + 1] = origin.y;
    origins[three + 2] = origin.z;
    turns[four] = qx;
    turns[four + 1] = qy;
    turns[four + 2] = qz;
    turns[four + 3] = qw;
  }
  sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
}

export function makeJoins(ship, groups = {}, joinedMaterial) {
  const list = [];
  ship.updateMatrixWorld(true);
  const found = new Map();
  ship.traverse(node => {
    const name = groups[node.name] ?? '';
    const key = sets.exec(name)?.[1].replace(/ .([PS])$/, ' $1') ??
      /^Load \/ [PS]1 \/ (\w+) \/ (?!pilot|lead)/.exec(name)?.[1];
    if (!key) return;
    if (!found.has(key)) found.set(key, []);
    found.get(key).push(node);
  });
  for (const nodes of found.values()) {
    const buckets = new Map(), owners = new Map();
    for (const node of nodes) {
      node.traverse(mesh => {
        if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || Array.isArray(mesh.material) || mesh.material.transparent) return;
        let owner = mesh;
        while (!groups[owner.name]) owner = owner.parent;
        if (owner !== node || !mesh.geometry.attributes.normal || mesh.geometry.groups.length || mesh.matrixWorld.determinant() <= 0) return;
        owners.set(mesh, node);
        const { color } = mesh.geometry.attributes;
        const key = mesh.material.uuid + (color ? color.itemSize + color.array.constructor.name + color.normalized : '') + mesh.castShadow;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(mesh);
      });
    }
    const batches = [];
    for (const meshes of buckets.values()) {
      if (meshes.length < 2) continue;
      const batch = join(meshes, owners);
      batch.joined.material = joinedMaterial(meshes[0].material);
      batch.joined.castShadow = meshes[0].castShadow;
      batch.joined.visible = false;
      ship.add(batch.joined);
      batches.push(batch);
    }
    // An unplaced part differs from every matrix.
    if (batches.length) list.push({ nodes, batches, placed: nodes.map(() => new Matrix4().set(...Array(16).fill(NaN))) });
  }
  const shown = node => {
    for (; node && node !== ship; node = node.parent) if (!node.visible) return false;
    return true;
  };
  return {
    list,
    // Call after every change to the visibility or the pose of the parts.
    update(enabled = true) {
      for (const { nodes, batches, placed } of list) {
        const visible = shown(nodes[0]);
        // One part on show without the others, such as a fitted pack.
        // Parked vehicles batch by finish. Once a vehicle leaves its rack
        // its rigid joints are cheaper than CPU re-writes of the whole body.
        const together = enabled && !nodes[0].userData.released && nodes.every(node => shown(node) === visible);
        const drawn = visible && together;
        const moved = new Set();
        if (drawn) nodes.forEach((node, i) => {
          node.updateWorldMatrix(true, false);
          if (placed[i].equals(node.matrixWorld)) return;
          placed[i].copy(node.matrixWorld);
          moved.add(node);
        });
        for (const { joined, parts } of batches) {
          joined.visible = drawn;
          for (const { mesh } of parts) mesh.layers.set(together ? joinedLayer : 0);
          if (!drawn) continue;
          joined.receiveShadow = parts[0].mesh.receiveShadow;
          if (!moved.size) continue;
          let dirty = false;
          for (const part of parts) if (moved.has(part.node)) {
            place(part, joined.geometry);
            dirty = true;
          }
          if (!dirty) continue;
          for (const name of fields) joined.geometry.attributes[name].needsUpdate = true;
          const { boundingSphere } = joined.geometry;
          boundingSphere.makeEmpty();
          for (const { sphere } of parts) boundingSphere.union(sphere);
        }
      }
    },
    dispose() {
      for (const { batches } of list) for (const { joined, parts } of batches) {
        for (const { mesh } of parts) mesh.layers.set(0);
        joined.removeFromParent();
        joined.geometry.dispose();
      }
      list.length = 0;
    },
  };
}
