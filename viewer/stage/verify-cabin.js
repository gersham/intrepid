// Run from stage/ with the viewer's NODE_PATH:
// esbuild verify-cabin.js --bundle --platform=node --format=cjs | node
import assert from 'node:assert/strict';
import './verify-walk.js';
import { BoxGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three';
import { makeDepthPass } from './depth.js';
import { cabinLength, cabinWidth, cabinHeight, cabinRuns } from './cabin.js';
import { makeLamps } from './lamps.js';
import { makeWear } from './wear.js';
import { design, rampStation } from './stations.js';

const seam = cabinLength / cabinRuns;
const seams = Array.from({ length: cabinRuns - 1 }, (_, n) => (n + 1) * seam);
const room = new Group(), ship = new Group(), scene = new Scene();
room.name = 'room';
room.userData.section = 'Crew deck / Test';
ship.add(room);
scene.add(ship);

function box(position, size, material) {
  const mesh = new Mesh(new BoxGeometry(...size), new MeshStandardMaterial({ side: DoubleSide, ...material }));
  mesh.position.fromArray(position);
  room.add(mesh);
}

box([0, 1.1, 15], [1.3, 0.12, 1.3], { name: 'deck' });
box([4, 1.1, 15], [1.3, 0.12, 1.3], { name: 'glass', transparent: true });
box([0, 2.24, 8], [1.1, 0.04, 0.18], {
  name: 'amberL', emissive: new Color(1, 0.29, 0.075), emissiveIntensity: 4,
});

// A folded bunk can contain named descendants. Its panel must never mask
// the floor after raising it. Repeated, fixed fittings still block light.
const panel = new BoxGeometry(1.3, .12, 1.3);
const steel = new MeshStandardMaterial({ name: 'metal' });
const hinge = new Group(), bunk = new Mesh(panel, steel);
hinge.name = 'hinge';
hinge.userData.section = 'Crew deck / Test / Berth 01';
bunk.userData.section = 'Crew deck / Test / Berth 01 / Panel';
hinge.add(bunk);
hinge.position.set(0, 1.1, 49);
const shared = new InstancedMesh(panel, steel, 2);
shared.position.set(0, 1.1, 49);
for (const i of [0, 1]) shared.setMatrixAt(i, new Matrix4().makeTranslation(i ? 3 : -3, 0, 0));
const empty = new InstancedMesh(panel, steel, 1);
empty.position.set(6, 1.1, 49);
empty.count = 0;
room.add(hinge, shared, empty);

const practical = (x, z, kind = 'SPOT') => ({
  name: 'Pool', group: room.userData.section, kind, spot: 60,
  position: [x, 2.1, z], target: [x, 0, z], color: [1, 0.67, 0.4], power: 190, size: 0.074,
});
const depth = makeDepthPass(scene);
const bay = design.bayStairs.station;
const { inner, outer, station } = design.cargoHatches;
const centre = (inner + outer) / 2, sill = station - .6;
const screen = design.bridge.crewStation - 2;
const rig = makeLamps([
  { ...practical(5.88, 45, 'AREA'), name:'Service well', power:10,
    position:[5.88,4.05,45], target:[5.88,3,45] },
  ...[-1, 1].map(side => ({
    name:'Cargo pin', kind:'AREA', group:'Airframe / Stern door frames',
    position:[2.822 * side, 1.241, rampStation + 3.722],
    target:[2.14 * side, -2.793, rampStation + 1.5],
    color:[1, .789, .552], power:85, size:.45, sy:.31,
  })),
  practical(-10.61, 56),
  { ...practical(4.53, 64), position:[4.53,5.61,64], target:[4.53,4.71,64] },
  practical(0, 15), practical(4, 15), ...seams.map(z => practical(1, z)), practical(-3, bay, 'POINT'),
  practical(centre, sill), practical(-centre, sill),
  ...[-3, 0, 3, 6].map(x => practical(x, 49)),
  { ...practical(0, screen, 'AREA'), name: 'Bridge panorama glow', position: [0, 1.4, screen],
    target: [0, 1.4, screen + 1], power: 28 },
], ship, {}, depth, new Set([hinge.name]));
depth.commit();
const { cabinFlux, cabinDirection, cabinCeiling, lampCount, lampAim, cabinLight } = rig.uniforms;

function read(image, x, y, z) {
  const { width, height, data } = image;
  const index = 4 * ((z * height + y) * width + x);
  return Array.from(data.subarray(index, index + 4));
}
function probe(x, y, z, field = cabinFlux) {
  const image = field.value.image;
  const density = image.width / cabinWidth;
  const layer = Math.floor(z * density), run = Math.floor(layer / (image.depth - 2));
  return read(image, Math.floor((x + cabinWidth / 2) * density),
    Math.floor((y + 3) * density) + run * image.height / cabinRuns, layer % (image.depth - 2) + 1);
}

for (const x of [centre, -centre]) {
  assert(probe(x, 0.22, sill)[0] > 40, 'Light probes must reach both extended cargo decks');
  assert(probe(x, design.bayElevation + .24, sill)[0] > 4, 'Bay lamps must light the lower deck');
}
const [warm, mid, cool] = probe(0, 1.32, rampStation + 3.43);
assert(warm > mid && mid > cool && cool > 0, 'The cargo lights reach the lintel above a closed ramp');
for (const z of design.tubes.ladders) for (const sign of [-1, 1]) {
  const [red, , blue] = probe(sign * design.tubes.x, 1.69, z + Math.sign(48 - z) * (design.tubes.width/2 + .11));
  assert(blue > red && red > 0, 'The ladder sign lights its hatch on both sides');
}
const { pivot: [pinX, pinZ], face, swing } = design.cargoHatches;
assert(probe(5.88, 3.47, 45)[0], 'Light must reach above the ceiling of the crew deck');
assert(probe(4.53, 5.11, 64)[0], 'The high aft tube receives task lighting');
assert(probe(-10.61, 1.22, 56)[0], 'The torch inspection recess is inside the probe volume');
assert(cabinLength > pinZ + Math.hypot(pinX - inner, face - pinZ));
assert(cabinCeiling.value.image.height === cabinLength * 6);
const coarse = rig.uniforms.lampField.value.image;
assert(Math.max(coarse.width, coarse.height, coarse.depth) <= 256);
assert.equal(coarse.depth, Math.min(256, Math.max(cabinLength, Math.ceil(design.engine.throat + design.engine.nozzle + 6)) * 3));
const front = probe(0, 1.4, screen + Math.SQRT2)[0], oblique = probe(1, 1.4, screen + 1)[0];
assert(oblique > front * .4 && oblique < front, 'The curved screen has a wide working cone');
const lit = probe(4, 0.22, 15);
assert(lit[0] > 40 && lit[0] > lit[1] && lit[1] > lit[2], 'Warm pool through glazing');
assert(probe(0, 0.22, 15)[0] < 0.3 * lit[0], 'Solid deck blocks overhead light');
assert(probe(0, .22, 49)[0] >= .98 * lit[0], 'Foldable furniture cannot leave a static shadow');
assert(probe(6, .22, 49)[0] >= .98 * lit[0], 'An empty instance list must have no occluders');
for (const x of [-3, 3]) assert(probe(x, .22, 49)[0] < .3 * lit[0], 'Each instance blocks overhead light');
assert.equal(probe(5.6, 0.22, 15)[0], 0, 'No light outside the spot cone');
assert(probe(4, 0.22, 15, cabinDirection)[1] > 240, 'Light arrives from above');
assert(probe(-3, 2.55, bay)[0] > 0, 'Point light also reaches above its centre');
const [r, g, b] = probe(0, 2.08, 8);
assert(r > g && g > b && b > 0, 'Emissive mesh contributes coloured light without a lamp entry');
assert(cabinCeiling.value.image.data.some((value, i) => i % 4 === 0 && value > 0), 'Overhead reflection');

// Both overlapping layers of the packed field must match at the fold,
// including all three components of the incident direction.
for (const field of [cabinFlux, cabinDirection]) {
  const image = field.value.image;
  assert(Math.max(image.width, image.height, image.depth) <= 256);
  const rows = image.height / cabinRuns;
  for (const [run, station] of seams.entries()) {
    assert(probe(1, 0.3, station, field)[3], 'The seam test must sample a lit area');
    for (let z = 0; z < 2; z++) {
      for (let y = run * rows; y < (run + 1) * rows; y++) {
        for (let x = 0; x < image.width; x++) {
          assert.deepEqual(read(image, x, y, image.depth - 2 + z), read(image, x, y + rows, z));
        }
      }
    }
  }
}

const eye = new Vector3(4, 1.6, 15), forward = new Vector3(0, 0, -1);
rig.update(eye, forward, true, true);
assert(cabinLight.value && lampCount.value === 2);
assert(Math.abs(lampAim.value[0].w + Math.cos(Math.PI / 6)) < 1e-6);
assert.equal(rig.uniforms.cargoOpen.value, 0);
rig.update(eye, forward, true, true, .5);
const pivot = new Vector3(pinX, 0, pinZ);
const edge = new Vector3(inner, 0, face).sub(pivot).applyAxisAngle(new Vector3(0, 1, 0), swing * Math.PI / 360).add(pivot);
assert(Math.abs(rig.uniforms.cargoOpen.value - (edge.x - inner) / (outer - inner)) < 1e-6);
rig.update(eye, forward, true, true, 1);
assert.equal(rig.uniforms.cargoOpen.value, 1);
rig.update(eye, forward, false, true);
assert.equal(rig.uniforms.cargoOpen.value, 0);
assert(!cabinLight.value && !lampCount.value);

depth.update(true);
assert.equal(scene.children.filter(n => n.isMesh).length, 1, 'No stale depth for folding or instanced fittings');
const proxy = scene.children.find(n => n.isMesh);
assert(proxy.visible && !proxy.material.colorWrite && proxy.material.depthWrite);
assert(proxy.matrix.equals(room.children[0].matrixWorld));
scene.matrixAutoUpdate = false;
scene.updateMatrixWorld();
assert(proxy.matrixWorld.equals(room.children[0].matrixWorld));
assert.equal(proxy.geometry.attributes.position.count, 36, 'Only the solid box contributes to depth');
room.position.y = -1.7;
depth.update(true);
assert(proxy.matrix.equals(room.children[0].matrixWorld));
assert(Math.abs(proxy.matrix.elements[13] + .6) < 1e-6, 'The early pass must follow the moving section');
room.visible = false;
depth.update(true);
assert(!proxy.visible);
room.visible = true;
depth.update(false);
assert(!proxy.visible);
let released = 0;
for (const resource of [cabinFlux.value, cabinDirection.value, cabinCeiling.value, proxy.material, proxy.geometry]) {
  resource.addEventListener('dispose', () => released++);
}
depth.dispose();
rig.dispose();
assert.equal(released, 5);
assert.deepEqual(scene.children, [ship]);
const wear = makeWear(), repeat = makeWear();
assert.deepEqual(wear.image.data, repeat.image.data);
assert(wear.generateMipmaps);
wear.dispose();
repeat.dispose();
console.log('Passed cabin light, shadow, colour, fold, reflection, depth, wear and disposal checks.');
