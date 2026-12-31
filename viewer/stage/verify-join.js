// The joined fittings, without a graphics context: the same points, normals
// and part axes as the separate meshes, before and after a part moves.
import assert from 'node:assert/strict';
import { BoxGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Raycaster, Vector3 } from 'three';
import { joinedLayer, makeJoins } from './join.js';

const ship = new Group(), groups = {};
const steel = new MeshStandardMaterial({ name: 'steel' }), rubber = new MeshStandardMaterial({ name: 'rubber', vertexColors: true });
const glass = new MeshStandardMaterial({ name: 'glass', transparent: true });
const box = () => {
  const geometry = new BoxGeometry(20, 30, 40);
  geometry.clearGroups();
  return geometry;
};
function part(name, area, turn, at, solo) {
  // Quantized children: a small uniform scale and an offset under the part.
  const node = solo ? new Mesh(box(), steel) : new Group();
  node.name = name;
  node.position.set(...at);
  node.quaternion.setFromAxisAngle(new Vector3(1, 2, 3).normalize(), turn);
  if (!solo) for (const material of [steel, rubber, glass]) {
    const mesh = new Mesh(box(), material);
    if (material === rubber) mesh.geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: 24 }, (_, i) => new Color(i / 24, .5, at[0] / 9).toArray()).flat(), 3));
    mesh.position.set(.3, -.1, .2);
    mesh.scale.setScalar(.01);
    node.add(mesh);
  }
  groups[name] = 'Airframe / Landing gear / ' + area;
  ship.add(node);
  return node;
}
const nodes = [part('a', 'Nose shoe', 0, [0, 0, 0]), part('b', 'Nose shoe / Tread 01', .7, [3, 1, 2]), part('c', 'Nose strut', -1.2, [-4, 0, 9], true)];
const port = [part('e', 'Port strut', .3, [-6, 0, 30]), part('f', 'Port inboard / Tread 01', .1, [-7, 0, 30])];
for (const n of port) n.visible = false;
const other = new Mesh(new BoxGeometry(1, 1, 1), steel);
other.name = 'd';
groups.d = 'Airframe / Hull';
ship.add(other);

const joins = makeJoins(ship, groups, material => material);
const shown = () => ship.children.filter(n => n.name.startsWith('Joined') && n.visible);
const v = new Vector3(), w = new Vector3();
function check() {
  ship.updateMatrixWorld(true);
  let points = 0;
  for (const { batches } of joins.list) for (const { joined, parts } of batches) {
    if (!joined.visible) continue;
    const { position, normal, partOrigin, partTurn, color } = joined.geometry.attributes;
    const { boundingSphere } = joined.geometry;
    for (const { mesh, at, count } of parts) for (let i = 0; i < count; ++i, ++points) {
      const own = mesh.geometry.attributes;
      v.fromBufferAttribute(own.position, i).applyMatrix4(mesh.matrixWorld);
      assert(v.distanceTo(w.fromBufferAttribute(position, at + i)) < 1e-5 && boundingSphere.distanceToPoint(v) < 1e-5);
      v.fromBufferAttribute(own.normal, i).transformDirection(mesh.matrixWorld);
      assert(v.distanceTo(w.fromBufferAttribute(normal, at + i).normalize()) < 2e-4);
      assert(w.fromBufferAttribute(partOrigin, at + i).distanceTo(v.setFromMatrixPosition(mesh.matrixWorld)) < 1e-5);
      const turn = new Quaternion(...[0, 1, 2, 3].map(k => partTurn.getComponent(at + i, k))).normalize();
      assert(turn.angleTo(mesh.getWorldQuaternion(new Quaternion())) < 2e-3);
      if (color) assert(Math.abs(color.getX(at + i) - own.color.getX(i)) < 1e-6);
    }
  }
  return points;
}
joins.update();
assert.equal(joins.list.length, 2, 'each leg is a set of its own');
assert.equal(shown().length, 2, 'one mesh per opaque material');
assert.equal(check(), 5 * 24);
assert(nodes[2].visible && nodes[2].layers.mask === 1 << joinedLayer, 'a part that is a mesh keeps its own visibility');
assert.equal(other.layers.mask, 1);
assert(nodes[0].children[2].layers.isEnabled(0), 'glass still sorts part by part');

// Repeated frames must not flip between the two, or upload anything.
const version = shown()[0].geometry.attributes.position.version;
for (let i = 0; i < 3; ++i) { joins.update(); assert.equal(shown().length, 2); }
assert.equal(shown()[0].geometry.attributes.position.version, version);
nodes[1].position.y += 2;
nodes[1].rotateX(.4);
joins.update();
assert.equal(shown()[0].geometry.attributes.position.version, version + 1);
check();

// A click finds the part itself, never the joined copy.
const ray = new Raycaster(v.setFromMatrixPosition(nodes[2].matrixWorld).clone().add(new Vector3(0, 60, 0)), new Vector3(0, -1, 0));
ray.layers.enable(joinedLayer);
assert.equal(ray.intersectObject(ship)[0].object, nodes[2]);

// Hidden together, shown separately, switched off, and moved while hidden.
for (const n of nodes) n.visible = false;
joins.update();
assert.equal(shown().length, 0);
nodes[0].position.x = 5;
nodes[0].visible = true;
joins.update();
assert.equal(shown().length, 0);
assert(nodes.every(n => (n.isMesh ? n : n.children[0]).layers.isEnabled(0)), 'a mixed set falls back to its parts');
for (const n of nodes) n.visible = true;
joins.update();
assert.equal(shown().length, 2);
check();
joins.update(false);
assert.equal(shown().length, 0);
assert(nodes[0].children[0].layers.isEnabled(0));
joins.update();
joins.dispose();
assert(!ship.children.some(n => n.name.startsWith('Joined')) && nodes[2].layers.mask === 1);
assert(new Matrix4().equals(ship.matrix));
console.log('Passed joined fitting checks.');
