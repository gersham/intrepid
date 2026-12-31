import { BufferAttribute, BufferGeometry, Matrix3, Matrix4, Mesh, Quaternion, Vector3 } from 'three';

// Fittings built from many small moving parts, each a node of its own with
// up to a dozen materials. They hold still nearly all the time and show or
// hide together. Draw each set as one mesh per material, and rewrite the
// vertices of a part only when it moves. The parts stay in the graph, where
// the controllers, bounds and picking use them. They move to a layer that no
// camera draws: `visible` belongs to the controllers, and some parts are meshes.
const sets = [
  /^Airframe \/ Landing gear( \/|$)/,
  /^Airframe \/ Watch posts( \/|$)/,
  /^Airframe \/ Atmosphere processors( \/|$)/,
  /^Airframe \/ Fuel covers( \/|$)/,
];

export const joinedLayer = 30;

const a = new Vector3(), scale = new Vector3(), origin = new Vector3();
const turn = new Quaternion(), linear = new Matrix3(), rigid = new Matrix4();
const snorm = v => Math.round(Math.max(-1, Math.min(1, v)) * 32767);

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
    parts.push({ mesh, node: owners.get(mesh), at, count });
    at += count;
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  const joined = new Mesh(geometry, material);
  joined.matrixAutoUpdate = false;
  joined.name = 'Joined / ' + material.name;
  joined.raycast = () => {};
  return { joined, parts };
}

function place({ mesh, at, count }, geometry) {
  const { position, normal } = mesh.geometry.attributes;
  const out = geometry.attributes;
  mesh.updateWorldMatrix(true, false);
  mesh.matrixWorld.decompose(origin, turn, scale);
  linear.setFromMatrix4(rigid.makeRotationFromQuaternion(turn));
  for (let i = 0; i < count; ++i) {
    a.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    out.position.array.set([a.x, a.y, a.z], (at + i) * 3);
    a.fromBufferAttribute(normal, i).applyMatrix3(linear);
    a.divideScalar(Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z), 1e-6));
    out.normal.array.set([snorm(a.x), snorm(a.y), snorm(a.z)], (at + i) * 4);
    out.partOrigin.array.set([origin.x, origin.y, origin.z], (at + i) * 3);
    out.partTurn.array.set([snorm(turn.x), snorm(turn.y), snorm(turn.z), snorm(turn.w)], (at + i) * 4);
  }
}

export function makeJoins(ship, groups = {}, joinedMaterial) {
  const list = [];
  ship.updateMatrixWorld(true);
  for (const pattern of sets) {
    const nodes = [], buckets = new Map(), owners = new Map();
    ship.traverse(node => {
      if (!pattern.test(groups[node.name] ?? '')) return;
      nodes.push(node);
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
    });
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
        const together = enabled && nodes.every(node => shown(node) === visible);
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
          for (const name of ['position', 'normal', 'partOrigin', 'partTurn']) joined.geometry.attributes[name].needsUpdate = true;
          joined.geometry.computeBoundingSphere();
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
