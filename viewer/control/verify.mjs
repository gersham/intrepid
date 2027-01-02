// Optional independent clearance check once the compressed GLB exists.
// Run like test.mjs (from viewer/control), substituting verify.mjs.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { DoubleSide, FrontSide, Matrix4, MeshBasicMaterial, PerspectiveCamera, Raycaster, Triangle, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { trunks, tubeEye } from './trunks.js';
import { shafts, tubeContains } from './tubes.js';
import { podSeats } from './seats.js';
import { createControls } from './index.js';
import { floorHeight, inside } from './deck.js';
import { clearPad, standingHeight } from './surface.js';
import { rampFoot } from './ramp.js';
import { manifest, transform } from './freight.js';
import data from './deck.json' with { type: 'json' };
import { presets, forAspect } from '../presets.js';
import { bindShip, meta } from '../model.js';
import spec from '../../ship.json' with { type: 'json' };
import { nozzleStation, nozzleOffset, nozzleWidth } from '../stage/stations.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Skip texture decoding but retain surface names and sidedness for hull probes.
loader.register(parser => ({
  name: 'GeometryOnly',
  loadMaterial: async i => {
    const {name, doubleSided} = parser.json.materials[i];
    return new MeshBasicMaterial({name, side: doubleSided ? DoubleSide : FrontSide});
  }
}));
async function geometry(name) {
  const file = readFileSync('../payload/' + name + '.glb');
  const { scene, scenes } = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '');
  for(const other of scenes)if(other!==scene)scene.add(...[...other.children]);
  scene.updateMatrixWorld(true);
  return scene;
}
const scene = await geometry('Intrepid');

// Check each throat separately. An overall bounding box would miss a false
// inboard edge because the outside corners keep their original positions.
function checkExhaust() {
  const slots = [[], []], point = new Vector3();
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.name !== 'arc') return;
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      slots[point.x < 0 ? 0 : 1].push(Math.abs(point.x));
      assert(Math.abs(point.z - (nozzleStation - .227)) < .005, 'Discharge station');
    }
  });
  for (const x of slots) {
    const low = Math.min(...x), high = Math.max(...x);
    assert(Math.abs((high + low) / 2 - nozzleOffset) < .005, 'Exhaust centre');
    assert(Math.abs(high - low - (nozzleWidth - .554)) < .005, 'Exhaust opening');
  }
}
checkExhaust();

const floor = floorHeight();
const all = new Map(), outsideAtBerth = new Map(), onFootAtBerth = new Map();
let cells = all;
const cell = n => Math.floor(n * 4);
const key = (x, z) => x + z * 8192;
const points = [], hatchSweep = new Map();
let walking = false;
function index(grid, sample) {
  const { x, z } = sample.pos;
  const code = key(cell(x), cell(z));
  if (!grid.has(code)) grid.set(code, []);
  grid.get(code).push(sample);
}
function add(x, z, y, id, berth = false) {
  const sample = { pos: new Vector3(x, y, z), min2: Infinity, id };
  index(cells, sample);
  if (berth) index(outsideAtBerth, sample);
  if (berth || walking) index(hatchSweep, sample);
  points.push(sample);
}

// Drive the actual controller through every authored arrival and every
// supported automatic flight. No browser, WebGL context or frame capture.
const canvas = new EventTarget();
canvas.style = {};
canvas.ownerDocument = Object.assign(new EventTarget(), { defaultView: new EventTarget() });
const keyEvent = (type, code) => canvas.ownerDocument.defaultView
  .dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code }));
const camera = new PerspectiveCamera(42, 16 / 9, .024, 2400);
const state = { spin: false, ghost: false };
const controls = createControls({ canvas, camera, state });
const outside = presets.filter(p => p.mode !== 'walk');
function go(p, instant = false) {
  const landed = p.group === 'Landed';
  const changeScene = landed !== state.landed;
  Object.assign(state, { landed, mode: p.mode, zone: 'deck', section: p.section ?? (p.id === 'plant' ? 1.55 : 1.75) });
  controls.go(p, instant || changeScene);
}
for (const p of presets) {
  go(p, true);
  const eye = camera.position;
  assert.equal(camera.fov, p.fov);
  const aim = new Vector3(...p.target).sub(eye).normalize();
  assert.ok(aim.distanceTo(camera.getWorldDirection(new Vector3())) < 1e-6, p.id);
  if (p.pod)assert.equal(state.zone,'pod');
  else if (p.mode === 'walk') assert.ok((p.tube ? tubeContains : inside)(eye.x, eye.z), p.id);
  assert.ok(eye.distanceTo(new Vector3(...p.eye)) < .0001, p.id + ' needs a safe arrival point');
  add(eye.x, eye.z, eye.y, p.id, state.landed && p.mode !== 'walk');
}
for (const start of outside) {
  for (const end of outside) {
    if (start === end) continue;
    go(start, true);
    go(end);
    for (let step = 0; step < 48; step++) {
      controls.update(1 / 60, state);
      const { x, y, z } = camera.position;
      add(x, z, y, start.id + ' to ' + end.id, state.landed);
    }
    assert.ok(camera.position.distanceTo(new Vector3(...end.eye)) < .0001);
  }
}
const spins = outside.filter(p => p.mode === 'orbit');
for (const p of spins) {
  go(p, true);
  state.spin = true;
  let turn = 0, heading = controls.read().yaw;
  const target = new Vector3(...p.target);
  for (let k = 0; k < 3300; k++) {
    controls.update(1 / 60, state);
    const { x, y, z } = camera.position;
    add(x, z, y, p.id + ' spin', state.landed);
    const next = controls.read().yaw;
    turn += Math.atan2(Math.sin(next - heading), Math.cos(next - heading));
    heading = next;
    assert.ok(Math.abs(target.clone().project(camera).x) < 1e-6);
    assert.ok(Math.abs(target.clone().project(camera).y) < 1e-6);
  }
  assert.ok(Math.abs(turn) >= 2 * Math.PI, p.id + ' did not complete a full turn');
}
state.spin = false;
const closeStart = points.length;
for (const p of spins) {
  for (const key of ['ArrowRight', 'ArrowLeft']) {
    go(p, true);
    keyEvent('keydown', 'Equal');
    for (let k = 0; k < 120; k++) {
      controls.update(1 / 30, state);
      const { x, y, z } = camera.position;
      add(x, z, y, p.id + ' zoom', state.landed);
    }
    keyEvent('keyup', 'Equal');
    assert.ok(camera.position.distanceTo(new Vector3(...p.eye)) > .5);
    keyEvent('keydown', key);
    for (let k = 0; k < 270; k++) {
      controls.update(1 / 60, state);
      const { x, y, z } = camera.position;
      add(x, z, y, p.id + ' close ' + key, state.landed);
    }
    keyEvent('keyup', key);
  }
}
const manual = points.slice(closeStart);
// In portrait the aft presets can pull all the way back to the terminal.
// Include the long arcs in both directions at a deliberately low frame rate.
let portraitFlights = 0;
for (const aspect of [9 / 19.5, .37, .3]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const landed = outside.filter(p => p.group === 'Landed').map(p => forAspect(p, aspect));
  for (const start of landed) for (const end of landed) {
    if (start === end) continue;
    go(start, true);
    go(end);
    for (let step = 0; step < 20; step++) {
      controls.update(1 / 24, state);
      const { x, y, z } = camera.position;
      add(x, z, y, start.id + ' to ' + end.id + ' at ' + aspect, true);
    }
    portraitFlights++;
  }
}
controls.dispose();
console.log('Checked', presets.length, 'arrivals,', outside.length * (outside.length - 1), 'transitions,',
  portraitFlights, 'portrait flights,', spins.length, 'automatic and', spins.length * 2, 'manual orbits.');
// The eye in a harness or against a seat back is outside the walk mesh.
// Probe both its final pose and the entire short settling motion.
walking = true;
const seatedEyes = [];
for (const seat of [...data.seats,...podSeats]) {
  const [x, y, z] = seat.eye;
  for (let i = 0; i <= 7; i++) {
    add(x, z, y + .02 * i, 'seat ' + seat.id);
    seatedEyes.push(points.pop());
  }
}
// Probe from knee to head height, including the normal 1.54 m eye level.
// Include the whole perimeter at most 25 mm apart and an 80 mm inner grid.
const levels = [.47, 1.07, 1.35, 1.54, 1.69];
function addWalker(x, z) {
  const base = floor(x, z);
  for (const height of levels) add(x, z, base + height, height);
}
for (const loop of data.rings) {
  for (let i = 0; i < loop.length; i += 2) {
    const j = (i + 2) % loop.length;
    const dx = loop[j] - loop[i], dz = loop[j + 1] - loop[i + 1];
    const n = Math.ceil(Math.hypot(dx, dz) / 25);
    for (let k = 0; k < n; k++) addWalker((loop[i] + dx * k / n) / 1000, (loop[i + 1] + dz * k / n) / 1000);
  }
}
for (let x = -spec.engine.offset; x <= spec.engine.offset; x += .08) {
  for (let z = 0; z <= spec.cargoEnd; z += .08) if (inside(x, z)) addWalker(x, z);
}

// Sample both sides of the usable crawl lanes, the upper and lower
// transfer elbows, the vertical ladder paths and the step through each sill.
const t = spec.tubes;
for (const level of ['upper','lower']) for(const line of trunks[level]) {
  for(let j=1;j<line.length;j++){
    const [x,z]=line[j-1], [u,v]=line[j], n=Math.ceil(Math.hypot(x-u,z-v)/.04)
    for(let k=0;k<=n;k++)for(const delta of [-.16,0,.16]){
      const px=x+(u-x)*k/n+(x===u?delta:0), pz=z+(v-z)*k/n+(z===v?delta:0)
      if(tubeContains(px,pz,level))add(px,pz,tubeEye(level,pz),level+' passage')
    }
  }
}
for(const {x,z,approach,name} of shafts) {
  for(let h=t.lower+.747; h <= t.upper+.747; h+=.025) add(x,z,h,'ladder '+name);
  for(let k=0;k<=60;k++) add(x,z+(approach-z)*k/60,1.54,'sill '+name);
}

// Index the samples and stream triangles through that index. The minimum
// clearance is exact at the sampled points up to a 25 cm search radius.
let triangles = 0, instances = 0;
const tri = new Triangle(), q = new Vector3(), extent = .25;
const instance = new Matrix4();
const { a, b, c } = tri;
function checkMesh(mesh) {
  if (!mesh.isMesh) return;
  if (!mesh.isInstancedMesh) return checkGeometry(mesh, mesh.matrixWorld);
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, instance);
    checkGeometry(mesh, instance.premultiply(mesh.matrixWorld));
    instances++;
  }
}
function checkGeometry(mesh, matrix) {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const ix = geo.index;
  const count = ix?.count ?? pos.count;
  for (let i = 0; i < count; i += 3) {
    triangles++;
    a.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(matrix);
    b.fromBufferAttribute(pos, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(matrix);
    c.fromBufferAttribute(pos, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(matrix);
    const lo = Math.min(a.y, b.y, c.y) - extent, hi = Math.max(a.y, b.y, c.y) + extent;

    const x0 = cell(Math.min(a.x, b.x, c.x) - extent), x1 = cell(Math.max(a.x, b.x, c.x) + extent);
    const z0 = cell(Math.min(a.z, b.z, c.z) - extent), z1 = cell(Math.max(a.z, b.z, c.z) + extent);

    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const samples = cells.get(key(x, z));
        if (!samples) continue;
        for (const sample of samples) {
          const p = sample.pos;
          if (p.y < lo || p.y > hi) continue;
          const dist2 = tri.closestPointToPoint(p, q).distanceToSquared(p);
          if (dist2 < sample.min2) {
            sample.min2 = dist2;
            sample.name = mesh.name;
          }
        }
      }
    }
  }
}
// The default walk ring includes the carrier and both forward stacks in
// each side hold. Hide the alternative payloads merged in by geometry().
const patrol = manifest();
for (const r of meta.loadRig) scene.getObjectByName(r.name).visible = !!transform(r, patrol);
// Operators in the fourth scene are only present when someone boards.
for (const r of meta.fieldRig) if (r.joint === 'pilot') scene.getObjectByName(r.name).visible = false;
scene.traverseVisible(checkMesh);
const closedTriangles = triangles;
// Bunks, seats, magazine covers and cargo doors must clear the walker
// throughout the swing, including when the animation reverses.
const hinges = [...meta.doors, ...meta.deployment.cabin, ...meta.deployment.cargo];
for (const door of hinges) {
  // Freight hatches are mechanically interlocked in flight. Test every
  // berth orbit and walking sample through their swing. All flight orbits
  // have already been swept against both closed leaves above.
  cells=meta.deployment.cargo.includes(door) ? hatchSweep : all;
  const node = scene.getObjectByName(door.name);
  assert.ok(node, door.name);
  for (let i = 1; i <= 8; i++) {
    node.rotation[door.axis ?? 'z'] = door.angle * i / 8;
    node.updateMatrixWorld(true);
    node.traverse(checkMesh);
  }
  node.rotation[door.axis ?? 'z'] = 0;
}
cells=all;
for (const { name, drop, slide } of meta.fuel) {
  const node = scene.getObjectByName(name);
  assert.ok(node, name);
  for (let i=1; i<=10; i++) {
    node.position.fromArray(drop).multiplyScalar(Math.min(1,i/2))
      .addScaledVector(new Vector3(...slide), Math.max(0, (i-2)/8));
    node.updateMatrixWorld(true);
    node.traverse(checkMesh);
  }
  node.position.set(0,0,0);
  node.updateMatrixWorld(true);
}
for (const { name, delta, setback, inboard } of meta.scoops) {
  const node = scene.getObjectByName(name);
  for (let i = 1; i <= 8; i++) {
    node.position.x = inboard * Math.min(1, i / 3);
    node.position.z = setback * Math.min(1, i / 3);
    node.position.y = delta * Math.max(0, (i-3) / 5);
    node.updateMatrixWorld(true);
    node.traverse(checkMesh);
  }
  node.position.x = node.position.y = node.position.z = 0;
}
// Only external cameras are free to move during deployment. A walker
// riding the car changes elevation with it, and the ramp is interlocked.
const parked = { landed: true, ramp: false, lift: false, cargo: false };
const model = bindShip(scene, parked);
model.update(0, parked);
// Inspect the compressed model too. Thin backing plates must survive the
// simplifier and welds, especially where a shallow view crosses two skins.
function checkSkin() {
  scene.updateMatrixWorld(true);
  const surfaces = [];
  scene.traverseVisible(mesh => { if (mesh.isMesh) surfaces.push(mesh); });
  const misses = [];
  const ray = new Raycaster();
  for (const side of [-1, 1]) {
    function inspect(label, x, y, z, dx = 0, dz = 0, up = 1) {
      // Aim from clear air toward the fitting under the plating.
      const direction = new Vector3(-side * dx, -up, -dz);
      ray.set(new Vector3(side * x, y, z).addScaledVector(direction, -5), direction.normalize());
      const hit = ray.intersectObjects(surfaces, false)[0];
      let part = hit?.object;
      while (part && !meta.groups[part.name]) part = part.parent;
      const group = meta.groups[part?.name], finish = hit?.object.material.name;
      if (!group?.startsWith('Airframe /') || (hit.point.y - y) * up <= 0 || finish === 'hull.cu')
        misses.push({ side, label, group, finish, height: hit?.point.y });
    }
    inspect('coolant entry', 8.65, 3.28, 55.47);
    inspect('coolant cover', 9.18, 4.20, 64);
    inspect('shoulder door', 6.07, 3.24, 37.25);
    inspect('torch bonnet', 13.83, 3.24, 56.37);
    inspect('aft coolant cover', 8.95, 4.20, 70.78);
    inspect('Bay A cabinet', 2.53, 5.71, 60.1);
    inspect('slope foot', 2.24, 5.46, 60.622);
    inspect('jump drive shoulder', 2.831, 5.104, 44.042, -1.05, -1.33);
    inspect('upper passage', 4.33, 5.771, 60.314, -1.05, -1.33);
    inspect('upper tank', 6.554, 5.102, 58.819, -2.6, .77);
    inspect('fore lift chine', 2.498, 2.46, 2.912, 2.6, .77);
    inspect('lift guide', 1.689, -.55, 1.75, 0, 0, -1);
    inspect('lifeboat joint', .008, -2.34, 32.87, 0, 0, -1);
    inspect('lifeboat corner', 1.969, -2.34, 36.07, 0, 0, -1);
    inspect('jump return', 3.648, -2.68, 46.2, 0, 0, -1);
    inspect('reactor return', 3.56, -2.68, 52.4, 0, 0, -1);
    inspect('keel plate joint', 2.05, -2.65, 73.49, 0, 0, -1);
    inspect('freight lock', 2.045, -2.69, 74.06, 0, 0, -1);
    inspect('hinge seal', 3.896, -2.51, 75.05, 0, 2.8, -1);
  }
  assert.deepEqual(misses, [], 'Exposed fittings in the compressed ship');
}
checkSkin();
cells = outsideAtBerth;
parked.lift = parked.ramp = parked.cargo = true;
for (let k = 0; k <= 28; k++) {
  model.update(k ? .25 : 0, parked);
  for (const part of [...model.arms, ...model.lock]) {
    if (k && !part.leaf && !part.flap && part.stroke === undefined && !part.action && !part.travel) continue;
    part.node.updateMatrixWorld(true);
    part.node.traverse(checkMesh);
  }
}
assert.equal(parked.rampProgress, 1);
assert.equal(parked.lockProgress, 1);
assert.equal(parked.pose.cargo, 1);
const movingTriangles = triangles - closedTriangles;
cells = onFootAtBerth;
function atBerth(zone, x, z) {
  parked.zone = zone;
  const base = standingHeight(parked, x, z);
  for (const h of levels) add(x, z, base + h, zone + ' at ' + h, true);
}
const hinge = spec.stations.at(-1);
const rampLimit = spec.ramp[0] / 2 - .275;
for (const x of [-rampLimit, -2.2, -1.48, -.74, 0, .74, 1.48, 2.2, rampLimit]) {
  for (let z = hinge - .65; z < hinge + rampFoot; z += .04) atBerth('ramp', x, z);
}
for (const x of [-.35, 0, .35]) {
  for (let z = -.18; z <= spec.lift.station; z += .03) atBerth('car', x, z);
}
for (let i = 0; i <= 1000; i++) {
  atBerth('apron', -12, -3.7 + (hinge + 15) * i / 1000);
  if (i <= 150) {
    atBerth('apron', -12 * i / 150, -3.7);
    atBerth('apron', -12 * i / 150, hinge + 11.3);
  }
}
// Probe beneath the machinery, around the pressure guides, and beside
// the personnel and skids. Ground markings are well below knee height.
function apronGrid(left, right, fore, aft, step) {
  for (let x = left; x <= right; x += step) {
    for (let z = fore; z <= aft; z += step) if (clearPad(x, z)) atBerth('apron', x, z);
  }
}
apronGrid(-2.5, 2.5, -.5, 4.5, .0625);
apronGrid(-11, -6.75, 12, 16, .0625);
apronGrid(-8, 8, hinge - 1, hinge + 10, .125);
for (const x of [-3.5, 2.5]) apronGrid(x, x + 1, spec.landingGear[0][1], hinge, .125);
scene.updateMatrixWorld(true);
// The covers are removed from the landed ship by the stage. Their stowed
// positions have already been tested in the flight pass above.
for (const { group, node } of model.areas) if (group === 'Airframe / Landing covers') node.visible = false;
scene.traverseVisible(checkMesh);
cells = outsideAtBerth;
const pad = await geometry('Berth');
pad.traverse(checkMesh);
const seatLimit = seatedEyes.reduce((a,b) => a.min2 < b.min2 ? a : b);
console.log('Seated clearances', data.seats.length + podSeats.length, 'seats, minimum', Math.sqrt(seatLimit.min2), seatLimit.id, seatLimit.name);
assert.ok(seatLimit.min2 > .095 ** 2, 'Seated eye too close to ' + seatLimit.name + ' at ' + seatLimit.id);
const nearest = points.reduce((a, b) => a.min2 < b.min2 ? a : b);
const nearHull = manual.reduce((a, b) => a.min2 < b.min2 ? a : b);
const eye = points.reduce((d, p) => p.id === 1.54 ? Math.min(d, p.min2) : d, Infinity);
console.log({ triangles: closedTriangles, instances, movingTrianglesChecked: movingTriangles,
  hinges: hinges.length, samples: points.length, eyeMetres: Math.sqrt(eye), minMetres: Math.sqrt(nearest.min2),
  closeOrbitMetres: Math.sqrt(nearHull.min2), closeOrbit: nearHull.id,
  at: nearest.pos.toArray(), mesh: nearest.name, viewOrHeight: nearest.id });
assert.ok(closedTriangles > 100000 && triangles > closedTriangles && Number.isFinite(eye));
assert.ok(nearest.min2 >= .19 ** 2, 'clearance less than 19 cm');
