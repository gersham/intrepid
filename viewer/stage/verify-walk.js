// Exercise the same render filter as the GLB, including quantized child
// transforms, without needing a graphics context in the publication checks.
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera } from 'three';
import { makeWalkView } from './walk.js';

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
assert(leaf.visible && !far.visible && !gear.visible && !magazine.visible);
view.restore();
assert.equal(mesh.geometry, plate);
assert(gear.visible && magazine.visible && far.visible && !unused.visible);
state.zone = 'apron';
prepare(84);
assert(gear.visible && !magazine.visible);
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
