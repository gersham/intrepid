// Exercise the same render filter as the GLB, including quantized child
// transforms, without needing a graphics context in the publication checks.
import assert from 'node:assert/strict';
import { Box3, BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { makeWalkView, throughOpening } from './walk.js';
import { cellAt, inCell, leafBit, sectionBit } from './sight.js';
import { design } from './stations.js';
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

// The real sections at the places where a plain rule once took one that was
// in sight. No meshes: this is about which nodes stay on.
const fleet = new Group();
for (const name in manifest.groups) {
  const node = new Group();
  node.name = name;
  fleet.add(node);
}
fleet.updateMatrixWorld(true);
const sight = makeWalkView(fleet, manifest);
const lens = new PerspectiveCamera(50, 1.6, .02, 400);
function seen(at, look, given) {
  lens.position.set(...at);
  lens.lookAt(...look);
  lens.updateMatrixWorld();
  sight.prepare(lens, lens.position, { mode: 'walk', gates: [], ...given });
  const on = new Set(fleet.children.filter(n => n.visible).map(n => manifest.groups[n.name]));
  sight.restore();
  assert(fleet.children.every(n => n.visible));
  return on;
}
const all = area => Object.values(manifest.groups).filter(name => area.test(name));
const down = { landed: true, rampProgress: 1 };
const { bayStairs, crossroads, stations } = design;

// The ramp zone starts two thirds of a metre inside the stern opening. The
// whole bay is in sight from there, as it is one step further in or out.
const bay = all(/^(Load \/|Vehicle deck \/ Survey APC|Crew deck \/ (Workshop|Transit \/|Pressure frames))/);
assert(bay.length > 4);
for (const z of [-.67, -.6, -.52, -.3, .1, 1]) {
  const on = seen([0, .5, stations.at(-1) + z], [0, .5, 40], { zone: 'ramp', ...down });
  assert.deepEqual(bay.filter(name => !on.has(name)), [], 'Part of the bay is off at the lip of the ramp');
}
// The pack over the front wall of the bay stops the sky at the joint in the
// ceiling. The other packs are out of sight, and so are all of them forward.
const packs = Object.keys(manifest.groups).filter(name => /^Machinery \/ Magazine [A-Z]$/.test(manifest.groups[name]));
const over = packs.filter(name => manifest.bounds[name][0][2] < bayStairs.fore && manifest.bounds[name][1][2] > bayStairs.fore).map(name => manifest.groups[name]);
assert(over.length === 1 && packs.length > 1);
for (const [zone, z] of [['deck', 64.4], ['deck', 73.8], ['ramp', 74.4]])
  assert.deepEqual([...seen([1, -.96, z], [1, 4, 61], { zone, ...down })].filter(name => /Magazine [A-Z]$/.test(name)), over);
assert(!over.some(name => seen([0, 1.5, 30], [0, 1.5, 60], { zone: 'deck' }).has(name)));
// The front camera looks back up the ramp. Both corridor ends behind the
// stairs remain visible around the carrier. Service runs stay behind plate.
for(const x of [-.4,.4]){
  const watch={zone:'apron',driver:'trail1',...down};
  const close=seen([x,-3.45,83],[0,0,65],watch);
  for(const room of ['Port','Starboard'])assert(close.has('Crew deck / Transit / '+room));
  assert(close.has('Vehicle deck / Survey APC'));
  assert(!close.has('Crew deck / Jeffries tubes'));
  assert(seen([x,-3.45,93],[0,0,65],watch).has('Crew deck / Jeffries tubes'));
}
// Joints beside the stairs show the ventral trays from a few exact spots,
// too few for the table to find them all.
for (const x of [-4.96, 0, 4.75]) assert(seen([x, -.96, 66.72], [x, -.96, 50], { zone: 'deck' }).has('Airframe / Ventral'));
// The gap around the belly plug shows the fore lift from right underneath.
const lift = 'Crew deck / Fore lift';
assert(seen([0, -4, 2], [0, 0, 2.2], { zone: 'apron', ...down }).has(lift));
assert(!seen([40, -4, 2], [0, 0, 2.2], { zone: 'apron', ...down }).has(lift));
// An open docking port shows some of the stores and the sealed rooms, on its
// own side.
const command = 'Crew deck / Command';
const abeam = outerP => seen([-24.5, -3.46, 34.1], [0, 5, 34.1], { zone: 'apron', landed: true, gateIndex: { outerP: { progress: outerP } } });
assert(abeam(1).has(command) && !abeam(0).has(command));
assert(!seen([24.5, -3.46, 34.1], [0, 5, 34.1], { zone: 'apron', landed: true, gateIndex: { outerP: { progress: 1 } } }).has(command));
for (const [side, gate, name] of [[-1, 'outerP', 'Port'], [1, 'outerS', 'Starboard']]) for (const progress of [0, 1])
  assert.equal(seen([side * 16, -3.4, .6], [side * 11, 0, 34], { zone: 'apron', landed: true, gateIndex: { [gate]: { progress } } }).has(`Crew deck / ${name} stores`), progress > 0);
// The stair doors show the stores from up the ramp, with the stern open.
const stores = 'Crew deck / Port stores';
assert(seen([-bayStairs.entry, 1.6, stations.at(-1) + 1], [-bayStairs.entry, 1.6, 40], { zone: 'ramp', ...down }).has(stores));
assert(!seen([0, -3, 140], [0, 0, 40], { zone: 'apron' }).has(stores));
// The load follows the table, on both sides of the junction.
const hold = sectionBit(Object.keys(manifest.groups).find(name => manifest.groups[name] === 'Vehicle deck / Hold'));
const load = all(/^Load \//), sliding = new Set(manifest.gates.map(part => part.name));
const sections = Object.keys(manifest.groups).filter(name => !sliding.has(name));
let ahead = 0, without = 0;
for (const [key, cell] of Object.entries(visibility.cells)) {
  const at = [(key % 64 - 32 + .5) / 2, 1.5, (Math.floor(key / 64) + .5) / 2];
  if (!cell || !cellAt({ mode: 'walk', zone: 'deck' }, new Vector3(...at))) continue;
  const on = seen(at, [at[0], 1.5, 100], { zone: 'deck' });
  assert.equal(load.every(name => on.has(name)), inCell(cell, hold));
  if (inCell(cell, hold)) ahead += at[2] < crossroads.rescue;
  else ++without;
  // No rule by name may take what the table shows. This holds the rules to
  // the ship after a new export or another stowage.
  for (const n of sections) if (inCell(cell, sectionBit(n))) assert(on.has(manifest.groups[n]), manifest.groups[n] + ' is off but in sight at ' + at);
}
assert(ahead > 0 && without > 100, 'The load must both show and cull from the crew deck');
sight.dispose();
