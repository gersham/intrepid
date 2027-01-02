// From control/ with the viewer dependencies installed:
// esbuild test.mjs --bundle --platform=node --format=esm | node --input-type=module
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import ship from '../../ship.json' with { type: 'json' };
import { cabinPresets } from './cabins.js';
import plan from '../../model/plan.json' with { type: 'json' };
import data from './deck.json' with { type: 'json' };
import { move, place, inside, floorHeight } from './deck.js';
import { travel, glide, apronLimit } from './hull.js';
import { initializeGates, advanceGates, refreshGates, isolate } from './gates.js';
import { tubeEye } from './trunks.js';
import { shafts, tubeContains, moveTube } from './tubes.js';
import { podSeats } from './seats.js';
import { viewHash, viewRoute } from '../routes.js';
import { createControls } from './index.js';
import { presets, forAspect } from '../presets.js';

const floor = floorHeight();
const { stairs, entry, access, junction, crossing, bend: landing } = data;
const { apcStation: apc, bayElevation: lower } = ship;
const exterior = presets.filter(p => p.mode === 'orbit');
const flight = presets.filter(p => p.mode !== 'walk');
const near = (a, b, tolerance = 1e-6) =>
  assert.ok(Math.abs(a - b) <= tolerance, a + ' should be within ' + tolerance + ' of ' + b);
const vectorNear = (v, arr) => v.toArray().forEach((n, i) => near(n, arr[i]));
const orbit = { mode: 'orbit', eye: [0, 0, 135], target: [0, 0, 35], fov: 40 };
const deckplan = { mode: 'cutaway', eye: [0, 111, 35], target: [0, 0, 35], fov: 46 };
const bridge = { mode: 'walk', eye: [0, 1.5, crossing], target: [0, 1.5, 28], fov: 68 };
const passage = { mode: 'walk', eye: [entry, 1.54, 47], target: [entry, 1.54, 40], fov: 68 };

function route(...waypoints) {
  const p = { x: waypoints[0][0], z: waypoints[0][1] };
  assert.ok(inside(p.x, p.z));
  for (const [x, z] of waypoints.slice(1)) {
    const count = Math.ceil(Math.hypot(x - p.x, z - p.z) / .04);
    const dx = (x - p.x) / count, dz = (z - p.z) / count;
    for (let i = 0; i < count; i++) {
      const before = floor(p.x, p.z);
      move(p, dx, dz);
      assert.ok(inside(p.x, p.z));
      assert.ok(Math.abs(floor(p.x, p.z) - before) < .05, 'unexpected jump in floor height');
    }
    near(p.x, x);
    near(p.z, z);
  }
}

test('lift, bridge, both transverse stairs, freight rooms and APC form one continuous route', () => {
  assert.deepEqual(stairs, plan.stairs);
  assert.equal(stairs.axis, 'x');
  near(stairs.top - (stairs.risers - 1) * stairs.going, stairs.bottom);
  near(-stairs.risers * stairs.rise, lower);
  near(stairs.bottom * 2, stairs.landing);
  const fore = apc - 6.425, aft = apc + 5.4;
  route([0, 2], [0, junction], [-entry, junction], [-entry, crossing], [entry, crossing],
    [entry, landing], [0, landing], [0, fore], [2.5, fore], [2.5, access],
    [6.425, access], [6.425, aft], [6.425, access], [2.5, access], [2.5, aft],
    [-2.5, aft], [-2.5, access], [-6.425, access], [-6.425, aft], [-6.425, access],
    [-2.5, access], [-2.5, fore], [0, fore], [0, landing], [-entry, landing],
    [-entry, junction], [0, junction], [0, 2]);
  for (const side of [-1, 1]) {
    const flight = x => floor(side * x, landing);
    near(flight(entry), 0);
    near(flight(stairs.top), 0);
    const landingStep = stairs.bottom - stairs.going;
    near(flight((stairs.top + landingStep) / 2), lower / 2);
    near(flight(landingStep), lower);
    near(flight(stairs.top - .001), 0, .000006);
    near(flight(landingStep + .001), lower, .000006);
    for (let i = 1; i < stairs.risers; i++) {
      const x = stairs.top - i * stairs.going;
      near(flight(x), -i * stairs.rise, .047);
    }
    for (let n = 0; n <= 100; n++) {
      const s = (stairs.run + stairs.going) * n / 100;
      const forward = flight(stairs.top - s), reverse = flight(landingStep + s);
      near(forward + reverse, lower);
      near(forward, lower * n / 100, .06);
    }
    near(floor(side * entry, access), lower);
  }
});

test('steps follow both recessed operator floors, the raised command platform and fore lift', () => {
  near(junction, 29.78);
  near(crossing, ship.bridge.exitStation);
  const [inner, fore, outer, aft] = ship.bridge.well;
  const [half, start, end, height] = ship.bridge.dais;
  const depth = ship.bridge.wellDepth;
  for (const side of [-1, 1]) {
    const x = side * 1.03;
    route([0, crossing], [x, crossing], [x, 33.3], [x, crossing]);
    near(floor(x, 33.3), -depth);
    near(floor(x, crossing), 0);
    near(floor(side * ship.bridge.crewOffset, aft), -depth / 2);
    near(floor(inner * side, 33.1), -depth / 2);
    near(floor(outer * side, 33.1), -depth / 2);
    near(floor(x, fore - .2), 0);
    near(floor(half * side, data.dais.station), height / 2);
  }
  near(floor(0, start), height / 2);
  near(floor(0, end), height / 2);
  near(floor(0, start + .2), height);
  route([0, crossing], [0, 31.5]);
  assert.equal(inside(0, ship.bridge.screenCentre), false);
  assert.equal(inside(0, ship.stations[6]), false);
  const p = { x: 0, z: junction };
  move(p, 0, 5);
  assert.ok(p.z < ship.stations[6], 'the forward bridge bulkhead is sealed');
  near(floor(0, ship.lift.station), .04);
  route([0, 4.5], [0, 2], [.75, 2], [-.75, 2]);
  for (const side of [-1, 1]) {
    const q = { x: 0, z: 2 };
    move(q, 3 * side, 0);
    assert.ok(Math.abs(q.x) < 1.12, 'cylindrical lift wall');
    assert.ok(!inside(side, 3.53), 'no route around the lift');
  }
});

test('the autodoctor transfer aisle stays clear from the spine to the scanner and back', () => {
  const middle = [-1.435, 7.5], arch = [-1.435, 5.26], spine = [0, 7.5];
  route(spine, middle, arch, middle, [-2.2, 8.1], middle, spine);
  assert.equal(inside(-2.278, 6.111), false, 'cradle footprint');
});

test('all four cabins, private ensuites and shared head are reachable from the spine', () => {
  assert.equal(data.trays.length, 4);
  for (const cabin of Object.values(ship.accommodation)) {
    const { side, door, ensuite } = cabin;
    const x = side * 1.77;
    const tray = data.trays.find(([u, z]) =>
      Math.sign(u) === side && z > cabin.fore && z < cabin.aft);
    if (cabin === ship.accommodation.guest) {
      assert.equal(tray, undefined);
      route([0, door], [x, door], [0, door]);
      continue;
    }
    const [tx, tz, , , height] = tray;
    const path = [[0, door], [x, door]];
    if (ensuite) path.push([x, cabin.fore + 1.36], [tx, cabin.fore + 1.16]);
    path.push([tx, tz]);
    route(...path, ...path.slice(0, -1).reverse());
    near(floor(tx, tz), height);
    near(floor(x, door), 0);
    assert.ok(!inside(side * ship.passage / 2, door + .72), 'the jamb stops the walker');
  }
  assert.deepEqual(cabinPresets.map(p => p.id), ['captain', 'guest', 'crew', 'crew2', 'wash', 'shower']);
  for (const preset of cabinPresets) {
    assert.equal(preset.mode, 'walk');
    assert.equal(preset.group, 'Crew deck');
    assert.ok(inside(preset.eye[0], preset.eye[2]), preset.id);
  }
});

test('science, EVA, avionics, service runs and engineering remain connected', () => {
  route([-1.42, 8.41], [-1.42, 7.5], [1.65, 7.5], [1.65, 5.6]);
  route([-entry, 40.2], [entry, 40.2]);
  route([-entry, 42.4], [entry, 42.4]);
  route([-entry, 48.4], [entry, 48.4], [0, 48.4], [0, 54.4], [entry, 54.4]);
  for (const side of [-1, 1]) {
    route([entry * side, junction], [5.79 * side, junction], [5.79 * side, 31.2]);
    route([entry * side, crossing], [6.32 * side, crossing], [6.32 * side, 39], [entry * side, 39]);
    route([entry * side, 56.72], [2 * side, 56.72], [2 * side, 58.84], [0, 58.84], [0, 58.9]);
    route([entry * side, 56.55], [9.03 * side, 56.55]);
    for(const z of ship.tubes.ladders)route([entry*side,45],[ship.tubes.x*side,45],[ship.tubes.x*side,z]);
  }
});

test('furniture, glazing, stores, pressure hull and stair rails block crossing', () => {
  for (const [x, z] of [...plan.stations, [-2.41, 12.94], [2.4, 13.76], [-2.278, 6.11],
    [0, 44.6], [2.1, 50.6], [0, 57.03], [0, apc], [ship.cargoEdge, apc], [entry, 75], [0, 77.25]]) {
    assert.equal(inside(x, z), false, x + ', ' + z);
  }
  const p = { x: 0, z: 58.89 };
  move(p, 0, 15);
  assert.ok(p.z > 58.9 && p.z < 59.6, 'observation glazing');
  for (const side of [-1, 1]) {
    const state = {};
    initializeGates(state);
    for (const z of [29.775, 45, 51, 56.55, ...ship.tubes.ladders]) {
      const s = { x: entry * side, z };
      move(s, 20 * side, 0, state.gates);
      assert.ok(side * s.x < 5.3);
    }
    for (const x of [stairs.bottom + .48, 2.5, 3, entry]) {
      for (const direction of [-1, 1]) {
        if (x === entry && direction < 0) continue;
        const s = { x: x * side, z: landing };
        assert.ok(inside(s.x, s.z));
        move(s, 0, direction * 8);
        assert.ok(Math.abs(s.z - landing) < .6, 'stair rail at ' + s.x);
      }
    }
    const a = { x: 6.3 * side, z: 35 };
    move(a, 3 * side, 0);
    // The open collar ends at a raised sill, with no floor beyond it.
    const plug = state.gateIndex[side < 0 ? 'outerP' : 'outerS'];
    assert.ok(a.x * side < Math.abs(plug.x) - .36);
    assert.equal(inside(plug.x, plug.z), false);
  }
  const corridor = { x: 0, z: 49 };
  move(corridor, 1, 2);
  near(corridor.x, .165, .012);
  assert.ok(corridor.z > 50.9);
});

test('the bay floor stops at the under-stair locker banks with every load', () => {
  for (const load of ['apc', 'trade', 'empty', 'freight']) {
    for (const side of [-1, 1]) {
      // Approach each locker door from the working aisle below.
      // The projected surface over this footprint belongs to the stairs.
      for (let i = 0; i <= 60; i++) {
        const p = { x: side * (2.45 + i * .025), z: stairs.aft + .60 };
        assert.ok(inside(p.x, p.z, load));
        move(p, 0, -2.65, [], load);
        assert.ok(p.z >= stairs.aft && p.z < stairs.aft + .60);
        near(floor(p.x, p.z), lower);
      }
    }
  }
});

test('projection and swept movement stay on deck from arbitrary arrivals', () => {
  let seed = 16607;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let n = 0; n < 1000; n++) {
    const p = { x: rand() * 26 - 13, z: rand() * 88 - 5 };
    place(p);
    assert.ok(inside(p.x, p.z));
    for (let j = 0; j < 40; j++) {
      const angle = rand() * 2 * Math.PI;
      const len = rand() * .48;
      const x = p.x, z = p.z;
      move(p, Math.sin(angle) * len, Math.cos(angle) * len);
      assert.ok(inside(p.x, p.z));
      assert.ok(Math.hypot(x - p.x, z - p.z) <= len + 1e-8);
      // The steepest step easing has derivative 1.5 x .20 / .32.
      // A step discontinuity, even on a very short stride, must fail.
      assert.ok(Math.abs(floor(x, z) - floor(p.x, p.z)) <= Math.max(.94, -lower / (stairs.run + .5 * stairs.going)) * len + 1e-7);
    }
  }
});

class Events {
  handlers = new Map();
  addEventListener(key, fn) {
    if (!this.handlers.has(key)) this.handlers.set(key, new Set());
    this.handlers.get(key).add(fn);
  }
  removeEventListener(key, fn) { this.handlers.get(key).delete(fn); }
  fire(type, init = {}) {
    const event = { type, target: this, button: 0, pointerId: 1, pointerType: 'mouse',
      clientX: 600, clientY: 400, timeStamp: 0, preventDefault() { this.defaultPrevented = true; }, ...init };
    for (const fn of this.handlers.get(type) || []) fn(event);
    return event;
  }
}

function setup({ reduced = false, pick } = {}) {
  const win = new Events(), doc = new Events(), canvas = new Events();
  const capture = new Set();
  win.matchMedia = () => ({ matches: reduced });
  doc.defaultView = win;
  doc.exitPointerLock = () => {
    doc.pointerLockElement = null;
    doc.fire('pointerlockchange');
  };
  Object.assign(canvas, {
    ownerDocument: doc, style: { touchAction: 'auto' }, clientHeight: 800,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 800 }),
    setPointerCapture: id => capture.add(id),
    hasPointerCapture: id => capture.has(id),
    releasePointerCapture: id => capture.delete(id),
    focus: () => { doc.activeElement = canvas; },
    requestPointerLock() {
      doc.pointerLockElement = canvas;
      doc.fire('pointerlockchange');
      return Promise.resolve();
    }
  });
  const camera = new PerspectiveCamera(42, 1.5, .03, 1000);
  const state = { ghost: false, spin: false };
  const action = (key, value) => { state[key] = value; };
  const c = createControls({ canvas, camera, state, action, plan, pick });
  const run = (seconds, hz = 60) => {
    for (let i = 0; i < Math.round(seconds * hz); i++) c.update(1 / hz, state);
  };
  const down = code => win.fire('keydown', { code });
  const up = code => win.fire('keyup', { code });
  return { c, camera, doc, canvas, win, state, run, down, up };
}

test('orbit preserves vertical field of view and keeps the bow up at the pole', () => {
  const { c, camera, run } = setup();
  c.go(orbit);
  vectorNear(camera.position, orbit.eye);
  near(camera.fov, orbit.fov);
  c.go(deckplan);
  run(.25);
  assert.ok(camera.position.y > 1 && camera.position.y < 111);
  assert.ok(camera.fov > orbit.fov && camera.fov < deckplan.fov);
  run(1);
  vectorNear(camera.position, deckplan.eye);
  vectorNear(camera.getWorldDirection(new Vector3()), [0, -1, 0]);
  vectorNear(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), [0, 0, -1]);
  near(camera.fov, deckplan.fov);
  c.go(orbit, true);
  vectorNear(camera.position, orbit.eye);
  c.go(deckplan);
  run(.17);
  c.go(bridge);
  vectorNear(camera.position, bridge.eye);
  run(1);
  vectorNear(camera.position, bridge.eye);
  c.go(orbit);
  vectorNear(camera.position, orbit.eye);
  const reduced = setup({ reduced: true });
  reduced.c.go(orbit);
  reduced.c.go(deckplan);
  vectorNear(reduced.camera.position, deckplan.eye);
});

test('all three freight cameras can share and resume a paused transfer', () => {
  for (const id of ['hoists','gantry','crossrail']) {
    const {preset,pose}=viewRoute('#'+id+'?at=.05&load=trade');
    assert.equal(preset.handling,true);
    assert.equal(pose.handlingAt,.05);
    assert.equal(pose.loadingRun,false);
    assert(!('load' in pose));
    assert.equal(viewHash(preset,pose),'#'+id+'?at=0.05');
    assert.equal(viewHash(preset,{...pose,loadingRun:true}),'#'+id);
  }
});

test('tank cameras clear the ship in both orientations and restore apron clearance on return', () => {
  const { c, camera, state, run } = setup();
  const apron = viewRoute('#apron').preset;
  for (const aspect of [16 / 9, 9 / 19.5]) {
    state.landed = true;
    c.go(forAspect(apron, aspect), true);
    for (const id of ['tankage', 'tailtanks', 'attictanks', 'keeltanks', 'wingtanks', 'water']) {
      const { preset } = viewRoute('#' + id);
      assert.equal(viewHash(preset, {}), '#' + id);
      assert.equal(preset.mode, 'cutaway');
      const p = forAspect(preset, aspect);
      state.section = p.section;
      c.go(p);
      run(1);
      vectorNear(camera.position, p.eye);
      assert.equal(travel(camera.position, camera.position), 1, id);
      assert.equal(camera.position.y < p.target[1], id === 'keeltanks');
      assert.ok(state.landed);
    }
    state.section = -.05;
    c.go(forAspect(viewRoute('#keeltanks').preset, aspect), true);
    assert.ok(camera.position.y < apronLimit);
    c.go(forAspect(apron, aspect));
    assert.ok(camera.position.y > apronLimit);
    assert.equal(travel(camera.position, camera.position, Infinity, undefined, true), 1);
  }
  c.dispose();
});

test('fixed-rate spin, orbit drag, right pan, wheel anchor and inspection focus', () => {
  let calls = 0;
  const selected = new Vector3(3, 1.7, 65);
  const { c, camera, canvas, state, run } = setup({ pick: () => { calls++; return selected; } });
  c.go(orbit);
  state.spin = true;
  run(1, 30);
  near(c.read().yaw, -.115);
  canvas.fire('pointerdown');
  canvas.fire('pointermove', { clientX: 750, clientY: 480 });
  canvas.fire('pointerup');
  run(.2);
  assert.equal(state.spin, false);
  assert.ok(c.read().yaw > 0 && camera.position.y > 1);
  near(camera.position.distanceTo(new Vector3(...orbit.target)), 100);
  c.go(orbit, true);
  const anchor = new Vector3(.5, -.25, 0).unproject(camera).sub(camera.position);
  anchor.multiplyScalar(-100 / anchor.z).add(camera.position);
  canvas.fire('wheel', { deltaY: -120, clientX: 900, clientY: 500 });
  run(1);
  const after = anchor.clone().project(camera);
  near(after.x, .5);
  near(after.y, -.25);
  assert.ok(camera.position.z < 135);
  const before = camera.position.clone();
  canvas.fire('pointerdown', { button: 2 });
  canvas.fire('pointermove', { clientX: 700, clientY: 500 });
  canvas.fire('pointerup');
  run(.1);
  assert.ok(camera.position.x < before.x && camera.position.y > before.y);
  assert.equal(calls, 0);
  const distance = camera.position.distanceTo(selected);
  canvas.fire('dblclick');
  run(1);
  assert.equal(calls, 1);
  const ndc = selected.clone().project(camera);
  near(ndc.x, 0);
  near(ndc.y, 0);
  near(camera.position.distanceTo(selected), distance * .5);
});

test('two-finger pan and pinch preserve the point below their midpoint', () => {
  let calls = 0;
  const { c, camera, canvas, run } = setup({ pick: () => { calls++; return null; } });
  c.go(orbit);
  const touch = (type, pointerId, clientX, timeStamp) =>
    canvas.fire('pointer' + type, { pointerId, clientX, pointerType: 'touch', timeStamp });
  touch('down', 1, 500, 1);
  touch('down', 2, 700, 5);
  touch('move', 1, 425, 18);
  touch('move', 2, 825, 34);
  touch('up', 1, 425, 88);
  touch('up', 2, 825, 90);
  run(.2);
  near(camera.position.z, 85);
  near(new Vector3(...orbit.target).project(camera).x, 25 / 600);
  near(c.read().yaw, 0);
  assert.equal(calls, 0);
  touch('down', 3, 600, 140);
  touch('up', 3, 600, 180);
  touch('down', 4, 603, 320);
  touch('up', 4, 603, 375);
  assert.equal(calls, 1);
});

test('walk keys, sprint and analogue movement at different frame rates', () => {
  for (const hz of [20, 30, 60, 120]) {
    const { c, camera, down, up, run } = setup();
    c.go(passage);
    const z = passage.eye[2];
    down('KeyW');
    run(1, hz);
    near(camera.position.z, z - 2.25 * (1 - (1 - Math.exp(-16)) / 16));
    up('KeyW');
    run(.5, hz);
    assert.ok(camera.position.z > z - 2.27 && camera.position.z < z - 2.12);
    c.go(passage);
    down('ShiftLeft');
    down('KeyW');
    run(1, hz);
    near(camera.position.z, z - 4.5);
    up('KeyW');
    up('ShiftLeft');
    c.go(passage);
    c.joystick([0, -.5]);
    run(1, hz);
    near(camera.position.z, z - 1.125 * (1 - (1 - Math.exp(-16)) / 16));
    c.joystick([0, 0]);
    run(1, hz);
    assert.ok(camera.position.z > z - 1.15 && camera.position.z < z - 1.05);
  }
});

test('walk follows deck on both stairs even while looking down', () => {
  for (const sign of [-1, 1]) {
    const { c, camera, down, up, run } = setup();
    const x = entry * sign;
    c.go({ mode: 'walk', eye: [x, 1.54, landing], target: [0, -1, landing], fov: 74 });
    down('KeyW');
    run(1.1);
    assert.ok(camera.position.y > -.3 && camera.position.y < 1);
    run(.95);
    near(camera.position.y, -.96);
    up('KeyW');
    run(.5);
    near(camera.position.z, landing);
    assert.ok(Math.abs(camera.position.x) < .12);
    down('KeyS');
    run(2.2);
    near(camera.position.y, 1.54);
    assert.ok(camera.position.x * sign > stairs.top);
  }
});

test('leaving ghost below an upper landing finds the adjacent hold at the right height', () => {
  const { c, camera, state, run } = setup();
  for (const side of [-1, 1]) {
    c.go(passage);
    const x = side * entry;
    state.ghost = true;
    c.teleport([x, -.96, landing]);
    state.ghost = false;
    run(.05);
    const inHold = camera.position.toArray();
    assert.ok(inside(camera.position.x, camera.position.z));
    near(camera.position.y, -.96);
    assert.ok(camera.position.z >= stairs.aft && camera.position.z < stairs.aft + 1);
    c.teleport([x, 0, landing]);
    vectorNear(camera.position, [x, 1.54, landing]);
    c.teleport([x, -2.5, landing]);
    vectorNear(camera.position, inHold);
  }
});

test('positive yaw turns starboard, ghost flight follows pitch, Q/E go down/up', () => {
  const { c, camera, canvas, down, up, run, state } = setup();
  c.go(bridge);
  canvas.fire('pointerdown');
  canvas.fire('pointermove', { clientX: 600 + 400 * Math.PI / 2.65, clientY: 260 });
  canvas.fire('pointerup');
  run(.1);
  near(c.read().yaw, Math.PI / 2);
  assert.ok(camera.getWorldDirection(new Vector3()).x > .85);
  state.ghost = true;
  down('KeyW');
  run(2);
  assert.ok(camera.position.x > 6 && camera.position.y > 4);
  up('KeyW');
  run(.5);
  const height = camera.position.y;
  down('KeyE');
  run(.5);
  assert.ok(camera.position.y > height + 1.5);
  up('KeyE');
  down('KeyQ');
  run(1);
  assert.ok(camera.position.y < height);
  up('KeyQ');
  c.teleport([99, 14, 29]);
  vectorNear(camera.position, [99, 14, 29]);
  c.update(1 / 60, { ...state, ghost: false });
  assert.ok(inside(camera.position.x, camera.position.z));
  near(camera.position.y, 1.54);
  c.teleport([0, -2.5, 62]);
  assert.ok(inside(camera.position.x, camera.position.z));
  near(camera.position.y, -.96);
});

test('pointer lock, denied lock, focus loss and cleanup', async () => {
  const { c, doc, canvas, win, run, down, camera } = setup();
  c.go(orbit);
  c.lock();
  assert.equal(c.read().locked, false);
  c.go(bridge);
  c.lock();
  assert.equal(c.read().locked, true);
  doc.fire('mousemove', { movementX: 100, movementY: -50 });
  run(.1);
  near(c.read().yaw, .22);
  assert.ok(camera.getWorldDirection(new Vector3()).y > 0);
  doc.exitPointerLock();
  doc.fire('mousemove', { movementX: 100, movementY: 0 });
  near(c.read().yaw, .22);
  c.lock();
  c.go(orbit);
  assert.equal(c.read().locked, false);
  c.go(bridge);
  canvas.requestPointerLock = () => Promise.reject(new Error('unavailable'));
  c.lock();
  await Promise.resolve();
  assert.equal(c.read().locked, false);
  canvas.requestPointerLock = () => { throw new Error('unsupported'); };
  assert.doesNotThrow(() => c.lock());
  doc.activeElement = { closest: () => true };
  down('KeyW');
  run(1);
  vectorNear(camera.position, bridge.eye);
  canvas.focus();
  down('KeyW');
  run(.25);
  win.fire('blur');
  const paused = c.read();
  run(1);
  assert.deepEqual(c.read(), paused);
  down('KeyW');
  doc.fire('focusin', { target: { isContentEditable: true } });
  run(.2);
  assert.deepEqual(c.read(), paused);
  c.joystick([1, 0]);
  doc.hidden = true;
  doc.fire('visibilitychange');
  run(.2);
  assert.deepEqual(c.read(), paused);
  canvas.fire('pointerdown');
  c.dispose();
  c.dispose();
  assert.equal(canvas.hasPointerCapture(1), false);
  assert.equal(canvas.style.touchAction, 'auto');
  for (const t of [win, doc, canvas]) for (const callbacks of t.handlers.values()) assert.equal(callbacks.size, 0);
});

test('an off-centre detail in the overhead plan remains bow-up after focusing', () => {
  const selected = new Vector3(4, .5, 27);
  const { c, camera, canvas, run } = setup({ pick: () => selected });
  c.go(deckplan);
  canvas.fire('dblclick');
  run(.9);
  vectorNear(camera.getWorldDirection(new Vector3()), [0, -1, 0]);
  vectorNear(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), [0, 0, -1]);
  near(camera.position.x, 4);
  near(camera.position.z, 27);
});

test('a stride ending exactly on the service wall keeps sliding on the next frame', () => {
  const p = { x: .15, z: 48.8 };
  for (let i = 0; i < 140; i++) move(p, .02 * .0375, .0375);
  near(p.z, 54.05, .002);
  assert.ok(inside(p.x, p.z));
});

test('keyboard orbit, pan, zoom and shortcut handling do not consume driver keys', () => {
  const { c, camera, state, down, up, run, win } = setup();
  c.go(orbit);
  for (const code of ['Digit1', 'KeyR', 'KeyF', 'KeyB', 'KeyG', 'KeyH', 'KeyC', 'KeyU', 'KeyL', 'KeyT', 'Escape']) {
    assert.ok(!down(code).defaultPrevented);
  }
  state.loading = true;
  assert.ok(!down('ArrowRight').defaultPrevented);
  state.loading = false;
  assert.ok(!win.fire('keydown', { code: 'Equal', ctrlKey: true }).defaultPrevented);
  down('Equal');
  run(.25);
  up('Equal');
  assert.ok(camera.position.z < 105);
  down('ShiftRight');
  down('ArrowRight');
  run(.1);
  up('ShiftRight');
  assert.ok(camera.position.x > 0);
  near(c.read().yaw, 0);
  run(.2);
  up('ArrowRight');
  near(c.read().yaw, .33);
  c.go(bridge);
  assert.ok(!down('KeyQ').defaultPrevented);
  down('ArrowLeft');
  run(.2);
  near(c.read().yaw, -.33);
});

test('cancelled gestures and interrupted transitions do not overwrite the next view', () => {
  const { c, camera, canvas, run, state } = setup();
  c.go(orbit);
  c.go(deckplan);
  run(.2);
  canvas.fire('pointerdown');
  canvas.fire('pointermove', { clientX: 667 });
  canvas.fire('pointercancel');
  run(.1);
  const paused = c.read();
  canvas.fire('pointermove', { clientX: 1077 });
  run(1);
  assert.deepEqual(c.read(), paused);
  canvas.fire('wheel', { deltaY: 300 });
  c.go(bridge);
  c.joystick([1, 1]);
  c.go(orbit);
  run(1);
  vectorNear(camera.position, orbit.eye);
  c.go(bridge);
  const before = c.read();
  for (const invalid of [undefined, [], [1, NaN, 3], [1, 2, Infinity]]) c.teleport(invalid);
  c.update(NaN, state);
  assert.deepEqual(c.read(), before);
});

test('late pointer lock after leaving walk mode is released immediately', async () => {
  const { c, doc, canvas } = setup();
  let acquire;
  canvas.requestPointerLock = () => new Promise(resolve => { acquire = resolve; });
  c.go(bridge);
  c.lock();
  c.go(orbit);
  doc.pointerLockElement = canvas;
  acquire();
  await Promise.resolve();
  assert.equal(c.read().locked, false);
});

test('long pans and dollies hit the near face of the hull from either side', () => {
  for (const side of [-1, 1]) {
    const from = new Vector3(60 * side, 1, 32);
    const to = new Vector3(-60 * side, 1, 32);
    const t = travel(from, to);
    assert.ok(t > 0 && t < .5);
    const contact = from.clone().lerp(to, t);
    assert.ok(contact.x * side > 8);
    assert.equal(travel(contact, from), 1, 'can retreat from contact');
    assert.equal(travel(from, to, -1), 1);
    const pan = contact.clone().add(new Vector3(-.08 * side, 0, .38));
    glide(contact, pan);
    assert.equal(travel(contact, pan), 1);
    assert.ok(pan.z > contact.z + .2, 'can pan along the wall');
  }
});

test('fully zoomed exterior cameras complete a turn in either direction without losing their pivot', () => {
  const { c, camera, run, down, up, state } = setup();
  const narrowApron = forAspect(exterior.find(p => p.id === 'apron'), .31);
  const narrowFreight = forAspect(exterior.find(p => p.id === 'hatches'), .31);
  const portraitFreight = forAspect(exterior.find(p => p.id === 'hatches'), .71);
  const exhaust = exterior.find(p => p.id === 'exhaust');
  const cases = [...exterior.map(p => [p, 60]), [narrowApron, 60], [narrowFreight, 24],
    [portraitFreight, 90], [exhaust, 24], [exhaust, 120]];
  for (const [p, fps] of cases) {
    state.landed = p.group === 'Landed';
    for (const sign of [-1, 1]) {
      c.go(p, true);
      down('Equal');
      run(4);
      up('Equal');
      const target = new Vector3(...p.target);
      const previous = camera.position.clone();
      let angle = 0, last = c.read().yaw;
      down(sign > 0 ? 'ArrowRight' : 'ArrowLeft');
      for (let i = 0; i < 4.5 * fps; i++) {
        c.update(1 / fps);
        assert.equal(travel(previous, camera.position, Infinity, undefined, state.landed), 1, p.id);
        if (state.landed) assert.ok(camera.position.y >= apronLimit, p.id);
        const point = target.clone().project(camera);
        near(point.x, 0);
        near(point.y, 0);
        const next = c.read().yaw;
        angle += Math.atan2(Math.sin(next - last), Math.cos(next - last));
        last = next;
        previous.copy(camera.position);
      }
      assert.ok(angle * sign > 2 * Math.PI, p.id + ' blocked on a close turn ' + [sign,angle,...camera.position.toArray()].join(' '));
    }
  }
});

test('flights from the pod to the forward sections stay above the uncut bow',()=>{
  const {c,camera,state}=setup()
  const from=flight.find(p=>p.id==='eject')
  state.landed=false
  for(const id of ['quarters','probeplan','habitation']){
    const end=flight.find(p=>p.id===id)
    c.go(from,true)
    state.section=end.section??1.75
    c.go(end)
    for(let k=0;k<48;k++){
      c.update(1/60)
      assert.equal(travel(camera.position,camera.position),1,id+' frame '+k)
    }
    vectorNear(camera.position,end.eye)
  }
})

test('all close-up resets and preset changes land safely at wide and phone aspect ratios', () => {
  const { c, camera, state, run, down, up } = setup();
  for (const aspect of [16 / 9, 9 / 19.5]) {
    camera.aspect = aspect;
    for (const p of flight) for (const dest of flight) {
      state.section = p.section ?? (p.id === 'plant' ? 1.55 : 1.75);
      state.landed = p.group === 'Landed';
      c.go(forAspect(p, aspect), true);
      down('Equal');
      run(4, 20);
      up('Equal');
      const end = forAspect(dest, aspect);
      state.section = end.section ?? (end.id === 'plant' ? 1.55 : 1.75);
      const cut = end.mode === 'cutaway' ? state.section : Infinity;
      const nextLanded = end.group === 'Landed';
      const cutToBerth = state.landed !== nextLanded;
      state.landed = nextLanded;
      c.go(end, cutToBerth);
      for (let k = 0; k < 26; k++) {
        c.update(1 / 30);
        assert.equal(travel(camera.position, camera.position, cut, undefined, state.landed),
          1, p.id + ' to ' + end.id);
      }
      vectorNear(camera.position, end.eye);
      near(camera.fov, end.fov);
    }
  }
});

test('berth flights animate over the outpost even on narrow screens and slow frames', () => {
  const { c, camera, state } = setup();
  const landed = exterior.filter(p => p.group === 'Landed');
  state.landed = true;
  for (const aspect of [16 / 9, 9 / 19.5, 9 / 21, 1.4, 1.15, .90, .37, .31, .3, .22]) {
    camera.aspect = aspect;
    for (const from of landed) for (const to of landed) {
      if (from === to) continue;
      const end = forAspect(to, aspect);
      c.go(forAspect(from, aspect), true);
      const start = camera.position.clone();
      c.go(end);
      assert.ok(camera.position.distanceTo(start)<1e-6, from.id+' to '+to.id+' cut at '+aspect);
      for (let i = 0; i < 8; i++) {
        const before = camera.position.clone();
        c.update(.1);
        assert.ok(before.distanceTo(camera.position) > .00001, from.id + ' to ' + to.id);
        assert.equal(travel(camera.position, camera.position, Infinity, undefined, true), 1);
      }
      const focus = new Vector3(...end.target).project(camera);
      near(focus.x, 0);
      near(focus.y, 0);
      near(camera.position.x, end.eye[0]);
      near(camera.position.z, end.eye[2]);
      assert.ok(camera.position.y >= end.eye[1] - .00001);
      if (camera.position.z > 111) {
        // The sightline must clear the freight roof and the curb lights
        // before entering the open pad. Zooming should reach the ship.
        const eye = camera.position;
        const pad = eye.clone().lerp(new Vector3(...end.target), (eye.z - 110) / (eye.z - end.target[2]));
        assert.equal(travel(eye, pad, Infinity, undefined, true), 1, end.id + ' obscured');
      }
    }
  }
});

test('low passes to the main skids keep a steady bearing under the wing', () => {
  const { c, camera, state } = setup();
  state.landed = true;
  const gear = exterior.find(p => p.id === 'gear');
  const approaches = exterior.filter(p => p.group === 'Landed' && p !== gear);
  const previous = new Vector3(), facing = new Vector3();
  for (const aspect of [16 / 9, .83, .46, .31, .24]) {
    camera.aspect = aspect;
    for (const other of approaches) for (const [a,b] of [[other,gear],[gear,other]]) {
      const route = a.id + ' to ' + b.id + ' at ' + aspect;
      c.go(forAspect(a, aspect), true);
      previous.copy(camera.position);
      c.go(forAspect(b, aspect));
      assert.ok(previous.distanceTo(camera.position) < 1e-6, route);
      for (let i = 0; i < 48; i++) {
        camera.getWorldDirection(previous);
        c.update(1 / 60);
        assert.ok(previous.angleTo(camera.getWorldDirection(facing)) < .25, route);
        assert.equal(travel(camera.position, camera.position, Infinity, undefined, true), 1, route);
      }
      const aim = new Vector3(...b.target).sub(camera.position).normalize();
      assert.ok(aim.distanceTo(facing) < 1e-6, route);
    }
  }
});

test('landed pans slide along the apron and a reversed drag lifts off immediately', () => {
  const { c, camera, canvas, state } = setup();
  state.landed = true;
  c.go({ mode: 'orbit', eye: [12, 0, 108], target: [12, 0, 86], fov: 45 });
  canvas.fire('pointerdown', { button: 2 });
  canvas.fire('pointermove', { clientY: -550 });
  c.update(1 / 60);
  near(camera.position.y, apronLimit, .0001);
  canvas.fire('pointermove', { clientX: 700, clientY: -580 });
  c.update(1 / 60);
  assert.ok(camera.position.x < 11);
  near(camera.position.y, apronLimit, .0001);
  canvas.fire('pointermove', { clientX: 700, clientY: -500 });
  c.update(1 / 60);
  assert.ok(camera.position.y > apronLimit + 1);
  canvas.fire('pointerup');
});

test('landed close-ups stop outside deployed gear, the ramp, the lift and the moving freight doors', () => {
  const [[, nose], , [main, station]] = ship.landingGear;
  for (const [x, y, z] of [[0, -4.55, nose], [main, -4.49, station], [main + 3.54, -4.76, station],
    [-main + 3.54, -4.76, station], [0, -4.55, 79.43],
    [0, -3.42, 2], [7.5, -.62, 84]]) {
    const p = new Vector3(x, y, z);
    assert.equal(travel(p, p, Infinity, undefined, true), 0, p.toArray().join(', '));
    assert.equal(travel(p, p), 1, 'deployment envelope is inactive in flight');
  }
});

test('landed camera paths clear the freight lights, crew, containers and perimeter buildings', () => {
  for (const v of [[-5.494, -3.34, 77.116], [5.494, -3.34, 77.116], [-7.52, -3.46, 13.12],
    [3.418, -3.767, 83.671], // close zoom at the load inspector’s glove
    [10.62, -4.35, 83.83], [-45.99, -3.286, 23.955], [45, 17, 86], [34.4, 1, 22.16],
    [12, -4.35, 112.5], [-56, 6, 68], [32, 5, 70], [0, 3, -37]]) {
    const p = new Vector3(...v);
    assert.equal(travel(p, p, Infinity, undefined, true), 0, v.join(', '));
    assert.equal(travel(p, p), 1, 'the berth is absent during flight');
  }
  // Approach the padded starboard edge of the ramp just above the apron.
  const from = new Vector3(ship.rampSkinWidth / 2 + .31, apronLimit + .00001, 80.61592);
  const next = new Vector3(from.x - .12455, from.y, 80.70152);
  assert.ok(travel(from, next, Infinity, undefined, true) < 1);
  glide(from, next, Infinity, undefined, true);
  assert.ok(next.y >= apronLimit && next.z > from.z + .07 && next.x < from.x - .08);
  assert.equal(travel(from, next, Infinity, undefined, true), 1);
});

test('moving the section plane through a close plan view leaves the camera free to move', () => {
  const { c, state, camera, down, up, run } = setup();
  state.section = -.45;
  c.go(deckplan);
  down('Equal');
  run(4);
  up('Equal');
  assert.ok(camera.position.y < 1);
  for (let i = 0; i < 64; i++) {
    state.section += .1;
    c.update(1 / 60);
    assert.ok(camera.position.y > state.section);
    assert.equal(travel(camera.position, camera.position, state.section), 1);
  }
  const start = camera.position.y;
  down('Minus');
  run(.5);
  assert.ok(camera.position.y > start);
});

test('repeated detail inspections approach the surface along the selected ray without overshoot', () => {
  const selected = new Vector3(2.7, 4.1, 31.5);
  const { c, camera, canvas } = setup({ pick: () => selected });
  c.go(exterior[0]);
  const from = camera.position.clone();
  const ray = selected.clone().sub(from).normalize();
  const old = new Vector3();
  for (let i = 0; i < 9; i++) {
    canvas.fire('dblclick');
    for (let j = 0; j < 32; j++) {
      old.copy(camera.position);
      c.update(1 / 60);
      assert.ok(camera.position.distanceTo(selected) <= old.distanceTo(selected) + 1e-7);
      assert.equal(travel(old, camera.position), 1);
      near(camera.position.clone().sub(from).cross(ray).length(), 0);
    }
    near(selected.clone().project(camera).x, 0);
    near(selected.clone().project(camera).y, 0);
  }
  assert.ok(camera.position.distanceTo(selected) < 12);
});

test('two taps with finger jitter focus once, even with a synthesized double click', () => {
  let calls = 0;
  const { c, canvas, run, camera } = setup({ pick: () => { calls++; return new Vector3(0, 1, 61); } });
  c.go(orbit);
  for (const time of [100, 429]) {
    const finger = { pointerType: 'touch', pointerId: time };
    canvas.fire('pointerdown', { ...finger, timeStamp: time });
    canvas.fire('pointermove', { ...finger, timeStamp: time + 25, clientX: 603, clientY: 398 });
    near(c.read().yaw, 0);
    canvas.fire('pointerup', { ...finger, timeStamp: time + 60, clientX: 602, clientY: 398 });
  }
  canvas.fire('dblclick', { timeStamp: 490 });
  assert.equal(calls, 1);
  run(.6);
  const selected = new Vector3(0, 1, 61).project(camera);
  near(selected.x, 0);
  near(selected.y, 0);
  canvas.fire('pointerdown', { pointerType: 'touch', timeStamp: 730 });
  canvas.fire('pointercancel', { pointerType: 'touch', timeStamp: 750 });
  canvas.fire('pointerdown', { pointerType: 'touch', timeStamp: 880 });
  canvas.fire('pointerup', { pointerType: 'touch', timeStamp: 910 });
  assert.equal(calls, 1);
});

test('focus changes, errors and repeated keys cannot restart interrupted walking', () => {
  const { c, canvas, state, run, down, win, doc } = setup();
  c.go(passage);
  down('KeyW');
  run(.25);
  doc.fire('focusin', { target: { tagName: 'BUTTON' } });
  const stop = c.read();
  win.fire('keydown', { code: 'KeyW', repeat: true });
  run(.25);
  assert.deepEqual(c.read(), stop);
  down('KeyW');
  c.joystick([0, -1]);
  canvas.fire('pointerdown');
  state.error = 'interrupted';
  canvas.fire('pointermove', { clientX: 820 });
  c.lock();
  run(.25);
  assert.deepEqual(c.read(), stop);
  assert.ok(!canvas.hasPointerCapture(1));
  state.error = '';
  run(.25);
  assert.deepEqual(c.read(), stop);
  down('KeyW');
  run(.25);
  assert.ok(c.read().position[2] < stop.position[2]);
});

test('wheel reversal takes effect in the next frame and repeated plan focus respects the cut', () => {
  const point = new Vector3(0, -.5, 35);
  const { c, canvas, state, camera, run } = setup({ pick: () => point });
  c.go(orbit);
  canvas.fire('wheel', { deltaY: 300 });
  c.update(1 / 60);
  const last = camera.position.z;
  canvas.fire('wheel', { deltaY: -5 });
  c.update(1 / 60);
  assert.ok(camera.position.z < last);
  state.section = 1.75;
  c.go(deckplan, true);
  for (let i = 0; i < 10; i++) {
    const height = camera.position.y;
    canvas.fire('dblclick');
    run(.6);
    assert.ok(camera.position.y <= height + .00001);
    assert.ok(camera.position.y > state.section);
    near(c.read().yaw, 0);
  }
  near(camera.position.y, 1.97, .001);
});

test('both in-car views keep the push button reachable in portrait and landscape', () => {
  const { c, camera, state } = setup();
  Object.assign(state, { mode: 'walk', zone: 'deck' });
  for (const id of ['ride', 'liftbutton']) {
    const preset = presets.find(p => p.id === id);
    for (const aspect of [.22, .3, 9 / 19.5, 9 / 16, .75, 1, 1.27, 4 / 3, 1.62, 16 / 9, 21 / 9]) {
      camera.aspect = aspect;
      c.go(forAspect(preset, aspect), true);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const button = new Vector3(.948, 1.189, 1.431).project(camera);
      assert.ok(Math.abs(button.x) < .8 && Math.abs(button.y) < .8 && Math.abs(button.z) < 1,
        id + ' hides the lift button at aspect ' + aspect);
    }
  }
});

test('command deck frames the captain’s chair from a phone through widescreen', () => {
  const preset = presets.find(p => p.id === 'command');
  const eye = new Vector3(...data.seats.find(s => s.id === 'captain').eye);
  const { c, camera, state } = setup();
  Object.assign(state, { mode: 'walk', zone: 'deck' });
  for (const aspect of [.3, 9 / 19.5, 9 / 16, .75, 1, 1.16, 4 / 3, 1.62, 16 / 9, 21 / 9]) {
    camera.aspect = aspect;
    c.go(forAspect(preset, aspect), true);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const cushion = eye.clone().add(new Vector3(0, -.42, .04));
    assert.equal(c.seatAt(cushion)?.id, 'captain');
    for (const point of [eye, cushion]) {
      const ndc = point.clone().project(camera);
      assert.ok(Math.abs(ndc.x) < .8 && Math.abs(ndc.y) < .8 && Math.abs(ndc.z) < 1,
        'Captain outside the frame at aspect ' + aspect);
    }
  }
});

test('all installed seats have walk-up positions and a safe way back onto the deck', () => {
  assert.equal(data.seats.length, 37);
  assert.equal(new Set(data.seats.map(s => s.id)).size, data.seats.length);
  const { c, camera, state, run } = setup();
  Object.assign(state, { mode: 'walk', zone: 'deck' });
  c.go(bridge, true);
  for (const seat of data.seats) {
    const [x, y, z] = seat.eye;
    let reachable;
    // Look from an actual connected foot position rather than teleporting
    // directly onto the chair, which is outside the walkable polygon.
    search: for (let distance = .38; distance < 1.65; distance += .12) {
      for (let j = 0; j < 28; j++) {
        const angle = seat.yaw + (j * 2 * Math.PI) / 28;
        const onX = x + distance * Math.sin(angle), onZ = z - distance * Math.cos(angle);
        if (!inside(onX, onZ) || Math.abs(floor(onX, onZ)) > .3) continue;
        c.go({ mode: 'walk', eye: [onX, floor(onX, onZ) + 1.54, onZ], target: seat.eye, fov: 62 }, true);
        if (c.read().seatFocus?.id === seat.id && c.seatAt({ x, y: y - .76, z })?.id === seat.id) {
          reachable = c.read();
          break search;
        }
      }
    }
    assert.ok(reachable, seat.id + ' has no walk-up location');
    assert.equal(c.sit(seat.id), true, seat.id);
    run(1);
    if (seat.fitting) assert.equal(state[seat.fitting], true);
    vectorNear(camera.position, seat.eye);
    near(c.read().yaw, seat.yaw);
    assert.equal(c.read().seatFocus, null);
    assert.equal(c.stand(), true);
    vectorNear(camera.position, reachable.position);
    near(c.read().yaw, reachable.yaw);
    near(camera.fov, 62);
  }
  assert.equal(c.sit('not-a-seat'), false);
  assert.equal(c.sit('captain'), false);
  c.dispose();
});

test('pitch, yaw and roll are local, independent of free look and consistent across frame rates', () => {
  const attitudes = [];
  for (const hz of [24, 60, 120]) {
    const { c, camera, state, run, down, up, win } = setup();
    Object.assign(state, { mode: 'walk', zone: 'deck' });
    c.go(bridge, true);
    const standing = c.read();
    assert.equal(c.sit('captain'), true);
    run(1, hz);
    const seated = c.read();
    for (const [code, field, sign] of [['KeyW', 'pitch', 1], ['KeyS', 'pitch', -1],
      ['KeyD', 'heading', 1], ['KeyA', 'heading', -1], ['KeyQ', 'bank', -1], ['KeyE', 'bank', 1]]) {
      c.resetFlight();
      down(code);
      run(1, hz);
      up(code);
      run(1, hz);
      const value = state.instruments[field];
      assert.ok((value > 180 ? value - 360 : value) * sign > 22, field);
      vectorNear(camera.position, seated.position);
      near(c.read().yaw, seated.yaw);
      near(state.attitude.length(), 1);
    }
    c.resetFlight();
    down('KeyW'); down('KeyA'); down('KeyE');
    run(2, hz);
    win.fire('blur');
    const attitude = state.attitude.clone();
    attitudes.push(attitude);
    down('ArrowRight'); run(1, hz); up('ArrowRight');
    assert.ok(c.read().yaw > 1);
    assert.ok(state.attitude.equals(attitude));
    c.stand();
    vectorNear(camera.position, standing.position);
    c.resetFlight();
    state.landed = true;
    c.sit('helm');
    down('KeyW'); c.hold('KeyE', true); run(1, hz);
    assert.equal(state.attitude.w, 1);
    assert.equal(state.manoeuvred, false);
    c.go(orbit, true);
    assert.equal(state.seat, null);
    c.dispose();
  }
  for (const a of attitudes) assert.ok(attitudes[0].angleTo(a) < 1e-6);
});

test('all ladder entries wait for the hatch, protect the traveller and return to the same deck', () => {
  for (const reduced of [true, false]) for (const shaft of shafts) {
    const { c, state, camera } = setup({ reduced });
    Object.assign(state, { mode:'walk', zone:'deck', id:shaft.preset });
    initializeGates(state);
    const tick = (n = 1) => {
      while (n-- > 0) {
        advanceGates(state, .05);
        c.update(.05, state);
        Object.assign(state, c.read());
        refreshGates(state);
      }
    };
    c.go(presets.find(p => p.id === shaft.preset), true);
    tick();
    assert.equal(state.ladder, shaft);
    for (const to of ['upper', 'lower']) {
      isolate(state, true);
      tick(30);
      assert(!state.gateIndex[shaft.gate].progress);
      const before = camera.position.toArray();
      assert(c.climb(to));
      tick(14);
      vectorNear(camera.position, before);
      isolate(state, true);
      assert.equal(state.gateIndex[shaft.gate].open, true);
      assert(!c.climb(to));
      tick(93);
      assert.equal(state.tubeLevel, to);
      assert.equal(state.zone, 'tube');
      vectorNear(camera.position, [shaft.x, ship.tubes[to]+.747, shaft.z]);
      assert(!c.climb(to));
      assert(!c.climb('ghost'));
      tick(458);
      assert.equal(state.gateIndex[shaft.gate].progress, 0);
      assert(c.climb('deck'));
      tick(118);
      assert.equal(state.zone, 'deck');
      assert.equal(state.tubeLevel, null);
      assert.equal(state.id, shaft.preset);
      near(camera.position.x, shaft.x);
      near(camera.position.z, shaft.approach);
      assert.equal(state.ladder, shaft);
    }
    assert(c.climb('upper'));
    c.go(presets.find(p => p.id === 'command'), true);
    tick(3);
    assert(!state.climb && !state.ladder && !state.tubeLevel);
    assert(!c.climb('lower'));
    c.dispose();
  }
});

test('crawl runs turn at avionics, block shortcuts and stay on their own level', () => {
  const t = ship.tubes;
  for (const level of ['upper', 'lower']) for (const side of [-1, 1]) {
    const p = { x:side*t.x, z:t.ladders[1] };
    const go = (dx, dz) => {
      moveTube(p, dx, dz, level);
      assert(tubeContains(p.x, p.z,level));
      near(p.y, tubeEye(level,p.z));
    };
    go(-side*20, 0);
    assert(p.x*side >= t.x-.17);
    go(side*t.x-p.x, t.cross-p.z);
    go(-side*t.x, 0);
    go(0, 20);
    assert(p.z < t.cross+.2);
    go(-side*t.x-p.x,t.cross-p.z);
    go(0, t.ladders[0]-p.z);
    near(p.x, -side*t.x);
    near(p.z, t.ladders[0]);
    go(0, 70);
    if(level==='lower'){assert(p.z < t.end);continue}
    near(p.z,t.tailBend+.16)
    go(-side*t.tailX-p.x,t.tailBend-p.z)
    go(0, t.tail-p.z+2)
    near(p.z,t.tail-.34)
    near(p.y,t.tailHeight+.747*t.tailScale)
    assert(!tubeContains(p.x,p.z,'lower'))
    go(0,t.tailBend-p.z)
    go(-side*t.x-p.x,0)
    go(0,t.cross-p.z)
    go(t.bowX-p.x,0)
    go(0,t.bowBend-p.z)
    go(-p.x,0)
    go(0,-20)
    near(p.z,t.bow+.34)
    near(p.y,t.upper+.747)
    assert(!tubeContains(p.x,p.z,'lower'))
  }
});


test('all six pod stations follow separation and restore the aisle on the correct side of the seal', () => {
  const { c, state, camera, run, down, up } = setup({ reduced:true });
  const pod = presets.find(p=>p.id==='lifeboat');
  const stroke = ship.escapePod.release;
  Object.assign(state,{mode:'walk',landed:false,zone:'deck'});
  initializeGates(state);
  const gate = state.gateIndex.separate;
  c.go(bridge,true);
  assert.equal(podSeats.length,6);
  assert.ok(!c.sit(podSeats[0].id));
  c.go(pod,true);
  assert.equal(state.zone,'pod');
  const boarding = camera.position.clone();
  for(const [i,seat] of podSeats.entries()) {
    assert.ok(c.sit(seat.id),seat.id);
    c.chase(true);
    assert.ok(!state.chase);
    const route = viewRoute(viewHash(pod,state));
    assert.equal(route.seat?.id,seat.id);
    assert.ok(!viewRoute('#bridge?seat='+seat.id).seat);
    assert.ok(!viewRoute('#lifeboat?seat='+seat.id+'&chase=1').chase);
    const end = i%2===0 ? 1 : 0;
    gate.open=!!end;
    for(let j=1;j<=10;j++) {
      const t = gate.progress = end ? j/10 : 1-j/10;
      run(.05);
      vectorNear(camera.position,[seat.eye[0],seat.eye[1]-t*stroke,seat.eye[2]]);
    }
    assert.ok(c.stand());
    vectorNear(camera.position,[boarding.x,boarding.y-end*stroke,boarding.z]);
  }
  down('KeyW'); down('KeyD'); run(5); up('KeyW'); up('KeyD');
  assert.ok(Math.abs(camera.position.x)<=.36);
  assert.ok(Math.abs(camera.position.z-ship.escapePod.station)<=1.100001);
  c.go(bridge,true);
  assert.equal(state.zone,'deck');
  assert.ok(!state.seat);
  c.dispose();
});
