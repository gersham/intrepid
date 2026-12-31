// Exercise the same render filter as the GLB, including quantized child
// transforms, without needing a graphics context in the publication checks.
import assert from 'node:assert/strict';
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { makeWalkView, throughOpening } from './walk.js';
import { cellAt, inCell, leafBit } from './sight.js';
import visibility from '../payload/visibility.json' with { type: 'json' };
import manifest from '../payload/manifest.json' with { type: 'json' };

const ship = new Group(), meta = { groups: {}, bounds: {}, gates: [] };
function section(name, area) {
  const node = new Group();
  node.name = name;
  ship.add(node);
  meta.groups[name] = area;
  return node;
}
const hull = section('skin', 'Airframe / Hull');
const plate = new BufferGeometry();
plate.setAttribute('position', new Float32BufferAttribute([
  0,0,0, 1,0,0, 0,1,0,         // fore
  0,0,2, 1,0,4, 0,1,4,         // crosses the pressure bulkhead guard band
  0,8,12, 1,8,12, 0,9,12,      // roof visible through ceiling seams
  15,0,12, 16,0,12, 15,1,12,   // wing
  15,0,31, 16,0,31, 15,1,31,   // beyond the ramp
], 3));
plate.setIndex(Array.from({ length: 3000 }, (_, i) => i % 15));
const mesh = new Mesh(plate);
mesh.position.z = 50;
hull.add(mesh);
const magazine = section('rack', 'Machinery / Magazine A');
const array = section('array', 'Airframe / Survey C');
meta.modules = { array: { bay: 'C', pack: 'survey' } };
const unused = section('other', 'Machinery / Magazine B');
unused.visible = false;
const gear = section('leg', 'Airframe / Landing gear / Port strut');
const leaf = section('leaf', 'Crew deck / Doors / stairP L');
const far = section('far', 'Crew deck / Doors / med L');
meta.gates.push({ name: 'leaf', rest: 1, delta: [0, 3, 0] }, { name: 'far', rest: 0, delta: [0, 1, 0] });
meta.bounds.leaf = [[-1, 4, 63], [0, 5, 63]];
meta.bounds.far = [[-1, 0, 6], [0, 1, 6]];
ship.updateMatrixWorld(true);
const view = makeWalkView(ship, meta);
const camera = new PerspectiveCamera(40, 1, .02, 200);
const state = { mode: 'walk', zone: 'deck' };
function prepare(z) {
  camera.position.set(0, 1, z);
  camera.updateMatrixWorld();
  view.prepare(camera, camera.position, state);
}
prepare(69);
const local = mesh.geometry;
assert.notEqual(local, plate);
assert.equal(local.attributes.position, plate.attributes.position);
assert.equal(local.index.count, 1800);
assert.deepEqual([...local.index.array.slice(0, 9)], [3,4,5, 6,7,8, 12,13,14]);
assert(leaf.visible && !far.visible && !gear.visible && !magazine.visible && !array.visible);
view.restore();
assert.equal(mesh.geometry, plate);
assert(gear.visible && magazine.visible && array.visible && far.visible && !unused.visible);
state.zone = 'apron';
prepare(84);
assert(gear.visible && !magazine.visible && !array.visible);
assert.equal(mesh.geometry, plate);
view.restore();
state.zone = 'deck';
for (const bypass of [{ ghost: true }, { seat: {} }, { climb: {} }, { zone: 'tube' }, { mode: 'cutaway' }]) {
  view.prepare(camera, camera.position, { ...state, ...bypass });
  assert(magazine.visible && gear.visible && far.visible && !unused.visible);
  assert.equal(mesh.geometry, plate);
  view.restore();
}
let released = 0;
local.addEventListener('dispose', () => released++);
plate.addEventListener('dispose', () => assert.fail('The model still owns its geometry'));
view.dispose();
assert.equal(released, 1);

// Compare the opening test with brute force. It may keep a box that is out
// of sight, but must never drop one with a clear line through the hole.
let seed = 7;
const random = (a, b) => a + (b - a) * ((seed = seed * 48271 % 2147483647) / 2147483647);
const spot = b => ['x', 'y', 'z'].map(k => random(b.min[k], b.max[k]));
let clear = 0, dropped = 0;
for (let i = 0; i < 6000; ++i) {
  const axis = i & 1 ? 'x' : 'z', across = i & 1 ? 'z' : 'x', side = i & 2 ? 1 : -1, plane = random(-4, 4);
  const hole = { axis, plane, side, min: new Vector3(), max: new Vector3() };
  for (const k of [across, 'y']) {
    hole.min[k] = random(-5, 3);
    hole.max[k] = hole.min[k] + random(.3, 4);
  }
  const eye = new Vector3(random(-12, 12), random(-6, 6), random(-12, 12));
  eye[axis] = plane + side * random(.02, 14);
  const low = new Vector3(random(-14, 10), random(-7, 5), random(-14, 10));
  const target = new Box3(low, low.clone().add(new Vector3(random(.05, 6), random(.05, 3), random(.05, 6))));
  let seen = false;
  for (let n = 0; n < 60 && !seen; ++n) {
    const p = new Vector3(...spot(target)), t = (plane - eye[axis]) / (p[axis] - eye[axis]);
    if (!(t > 0 && t <= 1)) continue;
    p.sub(eye).multiplyScalar(t).add(eye);
    seen = [across, 'y'].every(k => p[k] >= hole.min[k] && p[k] <= hole.max[k]);
  }
  const kept = throughOpening(eye, target, hole);
  assert(kept || !seen, 'Dropped a box in plain sight');
  clear += seen;
  dropped += !kept;
}
assert(clear > 200 && dropped > 2000, 'The opening test must both see and cull');

// The published table carries bits for the sliding leaves. Every leaf is in
// sight from its own threshold, and most of the ship is out of sight there.
assert.equal(visibility.leaves, true);
let total = 0, cells = 0;
for (const part of manifest.gates) {
  const bit = leafBit(part.name), [lo, hi] = manifest.bounds[part.name];
  assert(bit >= 0, part.name);
  if (manifest.groups[part.name].startsWith('Airframe /')) continue;
  // Midway through the stroke, where a split leaf has left its pocket.
  const at = [0, 2].map(k => (lo[k] + hi[k] - part.delta[k] * (part.rest ? 2 : 0)) / 2);
  const cell = [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].map(([x, z]) =>
    cellAt({ mode: 'walk', zone: 'deck' }, new Vector3(at[0] + x, 1.5, at[1] + z))).find(Boolean);
  assert(cell && inCell(cell, bit), manifest.groups[part.name] + ' is out of sight at its own threshold');
  total += manifest.gates.filter(other => inCell(cell, leafBit(other.name))).length;
  ++cells;
}
assert(total / cells < manifest.gates.length * .35, 'Leaf visibility no longer culls');
