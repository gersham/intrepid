import { Vector3 } from 'three';
import { flightControls } from './flight.js';
import design from '../../ship.json' with {type:'json'};
import { findSeat, seatById, podDrop } from './seats.js';
import { compartment } from '../interface/deck.js';
import { arriveTube, moveTube, ladderAt, beginClimb, advanceClimb } from './tubes.js';
import { ride } from './roof.js';
import { stepSurface } from './surface.js';
import { floorHeight, move, place, walkLoad } from './deck.js';
import { apronLimit, clearArrival, clearHeight, glide, spinHeight, travel } from './hull.js';

const HALF_PI = Math.PI / 2;
const EYE = 1.54;
const PATH_STEPS = 64;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const editable = el => el?.isContentEditable || el?.closest?.(
  'input, textarea, select, [role="slider"], [role="textbox"], [contenteditable="true"]'
);

function view(eye, target, fov) {
  const x = target.x - eye.x, y = target.y - eye.y, z = target.z - eye.z;
  const span = Math.hypot(x, z);
  return {
    target, fov, radius: Math.hypot(span, y),
    // Straight overhead has no heading. Keep the bow at the top of the plan.
    yaw: span < 1e-9 ? 0 : Math.atan2(x, -z),
    pitch: Math.atan2(y, span)
  };
}

function offset(out, yaw, pitch, radius) {
  const span = radius * Math.cos(pitch);
  return out.set(-span * Math.sin(yaw), -radius * Math.sin(pitch), span * Math.cos(yaw));
}

function sample(out, path, t) {
  const { from, end, turn, lift, rise } = path;
  if (rise >= 16) {
    // Climb clear of the roof before moving away from a close-up. Reserve
    // the same interval for a vertical approach at the other end.
    t = clamp((t - .08) / .84, 0, 1);
    // Ease into lateral motion over the first tenth of the remaining arc.
    const endProgress = Math.min(t, 1 - t);
    const advance = (endProgress < .1 ? 5 * endProgress * endProgress : endProgress - .05) / .9;
    t = t < .5 ? advance : 1 - advance;
  }
  const arc = 4 * t * (1 - t);
  out.yaw = wrap(from.yaw + turn * t);
  out.pitch = from.pitch + (end.pitch - from.pitch) * t;
  out.radius = from.radius + (end.radius - from.radius) * t + lift * arc;
  out.fov = from.fov + (end.fov - from.fov) * t;
  if (path.focus) {
    // Approach the picked detail in a straight line. Interpolating around
    // the old pivot here would first pull the user away from the detail.
    offset(out.target, out.yaw, out.pitch, -out.radius)
      .addScaledVector(from.eye, 1 - t).addScaledVector(end.eye, t);
  } else {
    out.target.lerpVectors(from.target, end.target, t);
  }
}

export function createControls({ canvas, camera, state, action, pick, activate }) {
  const doc = canvas.ownerDocument, win = doc.defaultView;
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const floor = floorHeight();
  const flight = flightControls(state);
  let feet, settle = 0;
  const keys = new Set(), pointers = new Map(), listeners = [];
  const velocity = new Vector3(), wish = new Vector3(), delta = new Vector3();
  const target = new Vector3(), before = new Vector3(), after = new Vector3();
  const pathEyes = Array.from({ length: PATH_STEPS + 1 }, () => new Vector3());
  const pose = { target: new Vector3() };
  const section = () => mode === 'cutaway' ? state.section : Infinity;
  const landed = () => mode !== 'walk' && !!state.landed && !inspectingTanks;
  const clearance = (from, to) => travel(from, to, section(), undefined, landed());
  // A preset change may lower the section plane before the flight starts.
  // Fly around the entire physical hull, including the hidden bow roof.
  // Hand navigation and focus moves can still enter an open section.
  const flightClearance = (from, to) => travel(from, to, Infinity, undefined, landed());
  const locked = () => doc.pointerLockElement === canvas;
  const blocked = () => disposed || !mode || !!state.driver || state.loading || state.error || doc.hidden;
  const held = key => Number(keys.has(key));
  const shift = () => keys.has('ShiftLeft') || keys.has('ShiftRight');
  const oldTouchAction = canvas.style.touchAction;
  canvas.style.touchAction = 'none';

  let mode, ghost, lastSection, inspectingTanks = false, disposed = false;
  let yaw = 0, pitch = 0, radius = 1, eyeHeight = EYE;
  let roofArrivalPitch;
  let transition, wheel = 0, anchorX = 0, anchorY = 0;
  let stickX = 0, stickZ = 0, lastTap, lastTouch = -Infinity;

  function sync() {
    if (mode !== 'walk') offset(camera.position, yaw, pitch, radius).add(target);
    camera.rotation.set(pitch, -yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }

  function setFov(fov) {
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  function stop() {
    keys.clear();
    flight.release();
    stickX = stickZ = wheel = 0;
    velocity.set(0, 0, 0);
    lastTap = undefined;
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
  }

  function ground(keepHeight, arrival = false) {
    const p = camera.position;
    // A map jump can supply the floor itself. A free-flight position,
    // on the other hand, always represents the camera at eye height.
    const feet = keepHeight && Math.abs(p.y) < .1 ? 0 : p.y - EYE;
    place(p, arrival ? undefined : feet, walkLoad(state));
    const y = floor(p.x, p.z);
    const lift = p.y - y;
    eyeHeight = keepHeight && lift >= .9 && lift <= 1.72 ? lift : EYE;
    p.y = y + eyeHeight;
  }

  function clearPath(path) {
    pathEyes[0].copy(camera.position);
    for (let i = 1; i <= PATH_STEPS; i++) {
      const t = i / PATH_STEPS;
      sample(pose, path, t);
      const eye = offset(pathEyes[i], pose.yaw, pose.pitch, pose.radius).add(pose.target);
      eye.y += path.rise * 4 * t * (1 - t);
      if (flightClearance(pathEyes[i - 1], eye) < 1) return false;
    }
    return true;
  }

  // A leg under the wing cannot be reached on an arc over the roof. Try
  // low cubic paths around the loading area, checking every chord against
  // the same obstacles as a drag. These paths work in either direction.
  function clearLowPath(path) {
    const start = path.from.eye;
    const finish = offset(after, path.end.yaw, path.end.pitch, path.end.radius).add(path.end.target);
    const low = Math.min(start.y, finish.y, apronLimit + .83);
    const via = new Vector3();
    // The refuelling station is inboard of the main leg. Approach it
    // through the clear space between the nose well and both aft skids.
    route: for (const [x,z] of [[16,72], [24,72], [16,84], [-32,30], [15,18], [-26,80], [-36,62]]) {
      via.set(x, low, z);
      for (let i = 1; i <= PATH_STEPS; i++) {
        const t = i / PATH_STEPS;
        const eye = pathEyes[i].lerpVectors(start, finish, t).lerp(via, 3 * t * (1 - t));
        eye.y = low + (start.y - low) * (1 - t) ** 4 + (finish.y - low) * t ** 4;
        if (flightClearance(pathEyes[i - 1], eye) < 1) continue route;
      }
      path.rise = path.lift = 0;
      path.low = true;
      return true;
    }
    // A close-up directly over a wing may have to go around its edge
    // before descending. Work in free space only, and retain the bends
    // as exact sample points for narrow screens and low frame rates.
    const guides=[start,finish];
    for(const sign of [1,-1]){
      for(const z of [60,42,75,25]){
        guides.push(new Vector3(sign*26,12,z),new Vector3(sign*26,low,z));
      }
      guides.push(new Vector3(sign*13,low,48),new Vector3(sign*13,low,76));
    }
    guides.push(new Vector3(0,15,27),new Vector3(0,15,65),new Vector3(0,low,47));
    const cost=guides.map(()=>Infinity), prev=[], used=new Set();
    cost[0]=0;
    while(true){
      let a=-1;
      for(let i=0;i<guides.length;i++)
        if(!used.has(i)&&cost[i]<(cost[a]??Infinity))a=i;
      if(a===-1)return false;
      if(a===1)break;
      used.add(a);
      for(let b=1;b<guides.length;b++){
        const next=cost[a]+guides[a].distanceTo(guides[b]);
        if(!used.has(b)&&next<cost[b]&&flightClearance(guides[a],guides[b])===1){
          prev[b]=a;
          cost[b]=next;
        }
      }
    }
    const route=[];
    for(let b=1;b!==0;b=prev[b])route.unshift(b);
    let begin=0;
    route.forEach((b,j)=>{
      const stop=clamp(Math.round(PATH_STEPS*cost[b]/cost[1]),begin+1,PATH_STEPS-route.length+j+1);
      for(let k=begin+1;k<=stop;k++)pathEyes[k].lerpVectors(guides[prev[b]],guides[b],(k-begin)/(stop-begin));
      begin=stop;
    });
    path.rise=path.lift=0;
    path.low=true;
    return true;
  }

  function apply(pose) {
    target.copy(pose.target);
    ({ yaw, pitch, radius } = pose);
    setFov(pose.fov);
  }

  function arrive(end, instant, focus = false) {
    transition = undefined;
    if (instant || reduced?.matches) {
      apply(end);
      sync();
      return;
    }
    // Fly around the pivot, allowing extra room as close-up focal points change.
    const turn = wrap(end.yaw - yaw);
    const lift = focus ? 0 : Math.max(0, Math.min(38,
      target.distanceTo(end.target) * .5 + Math.abs(turn) * 5 - Math.min(end.radius, radius) * .28
    ));
    const path = {
      from: { target: target.clone(), eye: camera.position.clone(), yaw, pitch, radius, fov: camera.fov },
      end, turn, lift, rise: 0, age: 0, duration: focus ? .48 : .78, focus
    };
    // A manual close-up can start against the hull. Try a wider arc before
    // resorting to a cut (e.g. leaving a section from inside the ship).
    if (!focus) {
      while (!clearPath(path)) {
        if (landed() && path.rise < 64) {
          path.rise = Math.max(8, path.rise * 2);
          continue;
        }
        if (path.lift >= 65 || flightClearance(camera.position, camera.position) === 0) {
          if (landed() && clearLowPath(path)) break;
          apply(end);
          sync();
          return;
        }
        path.lift = Math.max(12, path.lift * 2);
      }
    }
    transition = path;
  }

  function stand() {
    if (!feet) return false;
    stop();
    camera.position.copy(feet.position);
    if(state.seat?.pod)camera.position.y+=feet.drop-podDrop(state);
    yaw = feet.yaw;
    pitch = feet.pitch;
    eyeHeight = feet.height;
    setFov(feet.fov);
    feet = undefined;
    state.seat = null;
    state.chase = null;
    sync();
    return true;
  }

  function sit(id, arrival = false) {
    const seat = seatById.get(id);
    if (!seat || mode !== 'walk' || state.climb || state.ghost || state.zone !== (seat.pod?'pod':'deck')) return false;
    if (!seat.pod && compartment(...camera.position.toArray()) !== seat.room) return false;
    const p=new Vector3().fromArray(seat.eye), drop=seat.pod?podDrop(state):0;
    p.y-=drop;
    if (!arrival && camera.position.distanceTo(p) > 5.1) return false;
    stop();
    transition = undefined;
    feet ??= { drop, position: camera.position.clone(), yaw, pitch, height: eyeHeight, fov: camera.fov };
    if (seat.fitting) state[seat.fitting] = true;
    state.seat = seat;
    yaw = seat.yaw;
    pitch = seat.pitch;
    setFov(seat.station ? 70 : 69);
    camera.position.copy(p);
    // Settle vertically over the pan. Do not interpolate a walk through
    // the desk, harness or other furniture on the way to the seat.
    settle = arrival || reduced?.matches ? 0 : .14;
    camera.position.y += settle;
    sync();
    return true;
  }

  function chase(enabled) {
    state.chase = enabled && state.seat && !state.seat.pod && !state.landed ? { azimuth: -.135, elevation: .205 } : null;
  }

  function resetFlight() {
    if (state.chase) chase(true);
    stop();
    flight.reset();
    if (state.seat) {
      yaw = state.seat.yaw;
      pitch = state.seat.pitch;
      sync();
    }
  }

  function clearTube() {
    if (state.zone === 'tube'||state.zone==='pod') state.zone = 'deck';
    state.tubeLevel = state.climb = null;
  }

  function climb(level) {
    if (!beginClimb(state, camera.position, level, yaw, pitch, reduced?.matches)) return false;
    stop();
    transition = undefined;
    return true;
  }

  function go(preset, instant = false) {
    clearTube();
    stand();
    stop();
    const previous = mode;
    // The tank cutaways remove the apron without changing the ship's
    // location. Cut on the way back so a keel view never crosses the ground.
    if (state.landed && inspectingTanks !== !!preset.tanks) instant = true;
    inspectingTanks = !!preset.tanks;
    if (previous && previous !== 'walk') sync();
    mode = preset.mode;
    lastSection = section();
    ghost = !!state.ghost;
    const eye = new Vector3().fromArray(preset.eye);
    const aim = new Vector3().fromArray(preset.target);
    if (landed()) clearArrival(eye, aim);
    if (mode === 'walk') {
      camera.position.copy(eye);
      if(preset.pod){
        state.zone='pod';
        camera.position.y-=podDrop(state);
        aim.y-=podDrop(state);
      } else if (!ghost && !arriveTube(state, camera.position, preset.tube)) ground(true, true);
      eye.copy(camera.position);
    } else if (locked()) {
      doc.exitPointerLock();
    }
    const end = view(eye, aim, preset.fov);
    // Only the guided lift shot starts looking steeply up at the upper gate.
    // Hand the view back immediately on manual look or a free walk.
    roofArrivalPitch = preset.id === 'rescue' && !reduced?.matches ? end.pitch : undefined;
    // Walking shots are cuts. A camera flight to another room could cross
    // sealed bulkheads or dwell inside the ship's structure.
    arrive(end, instant || !previous || previous === 'walk' || mode === 'walk');
  }

  function onApron({x,z,yaw:direction}) {
    stop();
    clearTube();
    transition = undefined;
    mode = state.mode = 'walk';
    ghost = state.ghost = false;
    state.zone = 'apron';
    eyeHeight = EYE;
    yaw = Math.PI - direction;
    pitch = -.12;
    camera.position.set(x, design.groundElevation + EYE, z);
    setFov(69);
    sync();
  }

  function teleport(position) {
    roofArrivalPitch = undefined;
    if (position?.length !== 3 || !Array.from(position).every(Number.isFinite)) return;
    clearTube();
    stand();
    stop();
    transition = undefined;
    if (mode !== 'walk') yaw = pitch = 0;
    mode = 'walk';
    ghost = !!state.ghost;
    camera.position.fromArray(position);
    if (!ghost) ground(true);
    sync();
  }

  function interact() {
    transition = undefined;
    if (mode !== 'walk' && state.spin) action?.('spin', false);
  }

  function rotate(horizontal, vertical, rise = 0) {
    if (horizontal || vertical) roofArrivalPitch = undefined;
    if (mode === 'walk') {
      if (state.chase) {
        state.chase.azimuth = wrap(state.chase.azimuth - horizontal);
        state.chase.elevation = clamp(state.chase.elevation + vertical, -1.48, 1.48);
        return;
      }
      yaw = wrap(yaw + horizontal);
      if (state.seat) yaw = wrap(state.seat.yaw + clamp(wrap(yaw - state.seat.yaw), -2.23, 2.23));
      pitch = clamp(pitch + vertical, -HALF_PI + .015, HALF_PI - .015);
      return;
    }
    // Approximate even a fast drag with short chords. At close range the
    // orbit can extend around the hull or glide over a protruding fitting.
    const steps = clamp(Math.ceil(Math.max(Math.abs(horizontal), Math.abs(vertical)) / .09), 1, 80);
    for (let i = 0; i < steps; i++) {
      offset(before, yaw, pitch, radius).add(target);
      const az = wrap(yaw + horizontal / steps);
      const el = clamp(pitch + vertical / steps, -HALF_PI, HALF_PI);
      offset(after, az, el, radius).add(target);
      after.y += rise / steps;
      if (Math.abs(horizontal) > Math.abs(vertical)) {
        // Allow a horizontal turn around the nose or wingtip to climb
        // smoothly over the obstacle, without sudden changes of distance.
        if (clearance(before, after) < 1) {
          const lift = clearHeight(after, section(), before.y >= target.y, landed()) - after.y;
          // Aft close-ups pass from apron height to the fin tips. Allow
          // enough lift to keep rotating past a steep side instead of
          // pinning the view against the stowed cargo door.
          const step = before.distanceTo(after);
          const limit = step * (landed() && lift > 0 ? 2.1 : 1.5);
          after.y += clamp(lift, -limit, limit);
          glide(before, after, section(), undefined, landed());
          // Under a sloping overhang, climbing can push the orbit backwards.
          // Follow the opening outwards until the view clears its edge.
          if (landed() && step > 1e-6) {
            const dx = -Math.cos(yaw) * Math.sign(horizontal);
            const dz = -Math.sin(yaw) * Math.sign(horizontal);
            const progress = (after.x - before.x) * dx + (after.z - before.z) * dz;
            // Compare the outward route as soon as the overhang absorbs
            // most of the intended turn, before the camera stalls.
            if (progress < .4 * step) {
              offset(delta, az, el, radius).add(target);
              delta.x -= Math.sin(az) * step;
              delta.z += Math.cos(az) * step;
              glide(before, delta, section(), undefined, true);
              if ((delta.x - after.x) * dx + (delta.z - after.z) * dz > 0) after.copy(delta);
            }
          }
        }
      } else {
        glide(before, after, section(), target, landed());
      }
      after.sub(target);
      const length = after.length();
      if (length < .27999 || length > 430.001) break;
      const span = Math.hypot(after.x, after.z);
      radius = length;
      yaw = span > 1e-8 ? Math.atan2(-after.x, after.z) : az;
      pitch = Math.atan2(-after.y, span);
    }
  }

  function translate(next, right, up) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch);
    delta.set(right * cy - up * sy * sp, up * Math.cos(pitch), right * sy + up * cy * sp);
    offset(before, yaw, pitch, radius).add(target);
    offset(after, yaw, pitch, next).add(target).add(delta);
    if (next === radius) {
      glide(before, after, section(), undefined, landed());
      target.add(after.sub(before));
    } else {
      // Stop the whole gesture at first contact, including its pan component.
      // Otherwise a blocked wheel zoom would drag the pivot across the hull.
      const fraction = clearance(before, after);
      target.addScaledVector(delta, fraction);
      radius += (next - radius) * fraction;
    }
  }

  // Project pointer movement onto the focus plane. Scaling around the old
  // pointer, then translating to the new one, also handles touch pinch+pan.
  function panZoom(fromX, fromY, toX, toY, factor) {
    const rect = canvas.getBoundingClientRect();
    const next = clamp(radius * factor, Math.max(.28, camera.near * 3), 430);
    const scale = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, rect.height);
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const right = ((fromX - cx) * radius - (toX - cx) * next) * scale;
    const up = ((cy - fromY) * radius - (cy - toY) * next) * scale;
    translate(next, right, up);
  }

  function inspect(event) {
    if (blocked() || mode === 'walk' || !pick) return;
    sync();
    const point = pick(event);
    if (!point || !Number.isFinite(camera.position.distanceToSquared(point))) return;
    interact();
    wheel = 0;
    const end = view(camera.position, point.clone(), camera.fov);
    // Panning to an off-axis detail in a plan must not rotate the chart
    // around the otherwise undefined heading of a straight-down view.
    const keepAngle = mode === 'cutaway' || Math.abs(pitch) > 1.45;
    if (keepAngle) {
      end.yaw = yaw;
      end.pitch = pitch;
    }
    const distance = end.radius;
    end.radius = clamp(distance * .5, .35, 200);
    end.eye = offset(new Vector3(), end.yaw, end.pitch, end.radius).add(point);
    const fraction = clearance(camera.position, end.eye);
    if (fraction < 1) {
      if (keepAngle) {
        // A clipped deck can be well below the cut plane. Find the nearest
        // unobstructed view with the same heading, even on repeated taps.
        let lo = end.radius, hi = Math.max(distance, lo + .05);
        const clear = r => {
          offset(end.eye, end.yaw, end.pitch, r).add(point);
          return clearance(camera.position, end.eye) === 1;
        };
        while (hi <= 430 && !clear(hi)) hi *= 1.4;
        if (hi > 430) return;
        for (let i = 0; i < 18; i++) {
          const mid = (lo + hi) * .5;
          if (clear(mid)) hi = mid;
          else lo = mid;
        }
        end.radius = hi;
        offset(end.eye, end.yaw, end.pitch, end.radius).add(point);
      } else {
        end.radius = distance + (end.radius - distance) * fraction;
        end.eye.lerpVectors(camera.position, end.eye, fraction);
      }
    }
    arrive(end, false, true);
  }

  function joystick([x, z]) {
    if (blocked() || mode !== 'walk') return;
    stickX = Number.isFinite(x) ? clamp(x, -1, 1) : 0;
    stickZ = Number.isFinite(z) ? clamp(z, -1, 1) : 0;
  }

  function walk(dt) {
    if (state.climb) {
      const rotation = advanceClimb(state, camera.position, dt);
      if (rotation) ({ yaw, pitch } = rotation);
      if (!state.climb) eyeHeight = EYE;
      return;
    }
    if (state.seat) {
      if (state.ghost) stand();
      else {
        if(!state.seat.pod)flight.update(dt, keys, stickX, stickZ);
        settle *= Math.exp(-13 * dt);
        if (settle < .0001) settle = 0;
        camera.position.y = state.seat.eye[1] + settle - (state.seat.pod?podDrop(state):0);
        return;
      }
    }
    if (ghost !== !!state.ghost) {
      ghost = !!state.ghost;
      velocity.set(0, 0, 0);
      if (!ghost) ground(false);
    }
    const right = held('KeyD') - held('KeyA') + stickX;
    const forward = held('KeyW') - held('KeyS') - stickZ;
    const up = ghost ? held('KeyE') - held('KeyQ') : 0;
    if(state.zone==='pod') camera.position.y=-.869-podDrop(state);
    if (!right && !forward && !up && !velocity.lengthSq() && !state.landed) return;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const flat = forward * (ghost ? Math.cos(pitch) : 1);
    wish.set(right * cos + flat * sin, up + (ghost ? forward * Math.sin(pitch) : 0),
      right * sin - flat * cos);
    const speed = state.zone === 'pod' ? .91 : state.zone === 'tube' ? (shift() ? 1.57 : .98) : ghost ? (shift() ? 11 : 4) : (shift() ? 4.8 : 2.25);
    wish.clampLength(0, 1).multiplyScalar(speed);
    // Analytic integral of the smoothed velocity over the frame, so key
    // starts and stops cover the same distance at 30 Hz as at 120 Hz.
    const rate = wish.lengthSq() ? 16 : 24;
    const blend = -Math.expm1(-rate * dt);
    delta.copy(velocity).multiplyScalar(blend / rate).addScaledVector(wish, dt - blend / rate);
    velocity.lerp(wish, blend);
    if (velocity.lengthSq() < 1e-6) velocity.set(0, 0, 0);

    const p = camera.position;
    if(state.zone==='roof'){
      ride(state,p,delta.x,delta.z,EYE)
      if (roofArrivalPitch !== undefined) {
        // Bring the foredeck into view as the platen clears the upper ring.
        const t = clamp((state.roofProgress - .80) / .20, 0, 1);
        if (state.roofUp) pitch = roofArrivalPitch + (-.24 - roofArrivalPitch) * t * t * (3 - 2 * t);
        if (!state.roofUp || state.roofProgress === 1) roofArrivalPitch = undefined;
      }
    } else if(state.zone==='pod'){
      const centre=design.escapePod.station;
      p.x=clamp(p.x+delta.x,-.36,.36);
      p.z=clamp(p.z+delta.z,centre-1.10,centre+1.10);
    } else if (state.zone === 'tube') {
      moveTube(p, delta.x, delta.z, state.tubeLevel);
    } else if (ghost) {
      p.add(delta);
    } else {
      const surface = state.landed ? stepSurface(state, p, delta.x, delta.z) : null;
      if (surface === null) move(p, delta.x, delta.z, state.gates, walkLoad(state));
      if (delta.lengthSq() > 0) eyeHeight += (EYE - eyeHeight) * (1 - Math.exp(-5 * dt));
      p.y = (surface ?? floor(p.x, p.z)) + eyeHeight;
    }
  }

  function orbit(dt) {
    if (lastSection !== section()) {
      lastSection = section();
      // Raising the cut plane can expose a solid around the camera. Lift
      // along with it instead of allowing the controls to become trapped.
      offset(before, yaw, pitch, radius).add(target);
      if (!travel(before, before, lastSection)) {
        target.y += clearHeight(before, lastSection) - before.y;
        transition = undefined;
        wheel = 0;
      }
    }
    if (transition) {
      transition.age += dt;
      const u = Math.min(1, transition.age / transition.duration);
      const t = u * u * (3 - 2 * u);
      sample(pose, transition, t);
      if (landed() && !transition.focus) {
        // Follow the tested chords exactly. At low frame rates a single
        // straight segment between frames could cut across a tower.
        const along = t * PATH_STEPS, i = Math.min(Math.floor(along), PATH_STEPS - 1);
        after.lerpVectors(pathEyes[i], pathEyes[i + 1], along - i);
        if (transition.low) {
          // The low path can cross the interpolated pivot. Turn smoothly
          // between the two bearings rather than flipping at the crossing.
          offset(pose.target, pose.yaw, pose.pitch, -pose.radius).add(after);
          apply(pose);
        } else apply(view(after, pose.target, pose.fov));
        if (u >= 1) transition = undefined;
        return;
      }
      offset(after, pose.yaw, pose.pitch, pose.radius).add(pose.target);
      const test = transition.focus ? clearance : flightClearance;
      if (test(camera.position, after) < 1) {
        if (!transition.focus) apply(transition.end);
        transition = undefined;
      } else {
        apply(pose);
        if (u >= 1) transition = undefined;
      }
      return;
    }
    if (wheel) {
      const amount = Math.abs(wheel) < .0001 || reduced?.matches ? wheel : wheel * (1 - Math.exp(-19 * dt));
      panZoom(anchorX, anchorY, anchorX, anchorY, Math.exp(amount));
      wheel -= amount;
    }
    const zoom = held('Minus') - held('Equal') + held('NumpadSubtract') - held('NumpadAdd');
    if (zoom) translate(clamp(radius * Math.exp(zoom * dt * 1.75), .28, 430), 0, 0);
    if (state.spin && !pointers.size && !keys.size && !wheel) {
      let rise = 0;
      if (mode === 'orbit') {
        const span = radius * Math.cos(pitch);
        const eyeY = target.y - radius * Math.sin(pitch);
        const safeY = spinHeight(target, span, eyeY, landed());
        rise = (safeY - eyeY) * (1 - Math.exp(-1.35 * dt));
      }
      rotate(-.115 * dt, 0, rise);
    }
  }

  function update(dt, nextState = state) {
    state = nextState;
    if (blocked()) {
      if (!disposed) stop();
      return;
    }
    dt = Number.isFinite(dt) ? clamp(dt, 0, .1) : 0;
    const h = held('ArrowRight') - held('ArrowLeft');
    const v = held('ArrowUp') - held('ArrowDown');
    if (h || v) {
      if (mode !== 'walk' && shift()) {
        const distance = canvas.clientHeight * dt * .55;
        panZoom(0, 0, -h * distance, v * distance, 1);
      } else {
        rotate(h * dt * 1.65, v * dt * 1.4);
      }
    }
    if (mode === 'walk') walk(dt);
    else orbit(dt);
    sync();
  }

  function read() {
    return { position: camera.position.toArray(), yaw, locked: locked(),
      ladder: ladderAt(state, camera.position), seatFocus: findSeat(state, camera.position, yaw) };
  }

  function unlock() {
    if (locked()) doc.exitPointerLock();
  }

  function lock() {
    if (blocked() || mode !== 'walk' || locked() || !canvas.requestPointerLock) return;
    canvas.focus({ preventScroll: true });
    try {
      // Older browsers return void. Permission denial leaves drag-look active.
      canvas.requestPointerLock()?.then(() => {
        if (blocked() || mode !== 'walk') unlock();
      }).catch(() => {});
    } catch {
      // Some embedded documents forbid pointer lock altogether.
    }
  }

  function down(event) {
    if (blocked() || pointers.size >= 2 || event.button > 2) return;
    if (locked()) {
      if (event.button === 0) activate?.(event);
      return;
    }
    if (mode === 'walk' && pointers.size) return;
    interact();
    wheel = 0;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(event.pointerId);
    const { clientX: x, clientY: y, button, timeStamp } = event;
    const tap = event.pointerType === 'touch' && !pointers.size;
    if (event.pointerType !== 'touch') {
      lastTouch = -Infinity;
      lastTap = undefined;
    }
    if (pointers.size) {
      for (const p of pointers.values()) p.tap = p.single = false;
      lastTap = undefined;
    }
    pointers.set(event.pointerId, { x, y, startX: x, startY: y, button, tap, single: !pointers.size && button === 0, timeStamp });
  }

  function drag(event) {
    const p = pointers.get(event.pointerId);
    if (!p || locked() || blocked()) return;
    const x = event.clientX, y = event.clientY;
    if (Math.hypot(x - p.startX, y - p.startY) > 6) p.single = false;
    const dx = x - p.x, dy = y - p.y;
    // Do not turn the view under a finger while it settles for a double tap.
    // Once it is a drag, include the full movement from the initial contact.
    if (p.tap) {
      if (Math.hypot(x - p.startX, y - p.startY) <= 5) return;
      p.tap = false;
      lastTap = undefined;
    }
    if (pointers.size === 2) {
      for (const other of pointers.values()) {
        if (other === p) continue;
        const before = Math.max(8, Math.hypot(p.x - other.x, p.y - other.y));
        const after = Math.max(8, Math.hypot(x - other.x, y - other.y));
        panZoom((p.x + other.x) / 2, (p.y + other.y) / 2,
          (x + other.x) / 2, (y + other.y) / 2, before / after);
      }
    } else if (mode !== 'walk' && p.button === 1) {
      panZoom(p.startX, p.startY, p.startX, p.startY, Math.exp(clamp(dy * .008, -1, 1)));
    } else if (mode !== 'walk' && (p.button === 2 || event.shiftKey || event.ctrlKey)) {
      panZoom(p.x, p.y, x, y, 1);
    } else {
      const scale = (mode === 'walk' ? 2.65 : 4.8) / Math.max(320, canvas.clientHeight);
      rotate(dx * scale, -dy * scale);
    }
    p.x = x;
    p.y = y;
  }

  function up(event) {
    const p = pointers.get(event.pointerId);
    if (!p) return;
    pointers.delete(event.pointerId);
    if (event.pointerType === 'touch') lastTouch = event.timeStamp;
    if (event.type === 'pointerup' && p.single && !blocked() && event.timeStamp - p.timeStamp <= 425 &&
        Math.hypot(event.clientX - p.startX, event.clientY - p.startY) <= 6 && activate?.(event)) {
      lastTap = undefined;
      return;
    }
    if (event.type !== 'pointerup' || !p.tap || event.timeStamp - p.timeStamp > 300 ||
        Math.hypot(event.clientX - p.startX, event.clientY - p.startY) > 8) {
      lastTap = undefined;
      return;
    }
    // Count the interval between contacts independently of the length
    // of either tap, so a deliberate pair works as well as two quick taps.
    if (lastTap && p.timeStamp - lastTap.released < 350 &&
        Math.hypot(lastTap.x - p.x, lastTap.y - p.y) < 28) {
      inspect(event);
      lastTap = undefined;
    } else {
      lastTap = { x: p.x, y: p.y, released: event.timeStamp };
    }
  }

  function keydown(event) {
    if (blocked() || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
        event.isComposing || editable(event.target) || editable(doc.activeElement)) return;
    const key = event.code;
    if (event.repeat && !keys.has(key)) return;
    if (key === 'ShiftLeft' || key === 'ShiftRight') {
      keys.add(key);
      return;
    }
    const movement = mode === 'walk'
      ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(key) || ((state.ghost || state.seat) && (key === 'KeyE' || key === 'KeyQ'))
      : ['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(key);
    if (!movement && !key?.startsWith('Arrow')) return;
    event.preventDefault();
    if (!event.repeat) interact();
    keys.add(key);
  }

  function on(element, type, callback, options) {
    element.addEventListener(type, callback, options);
    listeners.push(() => element.removeEventListener(type, callback, options));
  }

  on(canvas, 'pointerdown', down);
  on(canvas, 'pointermove', drag);
  on(canvas, 'pointerup', up);
  on(canvas, 'pointercancel', up);
  on(canvas, 'lostpointercapture', up);
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'dblclick', event => {
    // Some touch browsers also synthesize dblclick without sourceCapabilities.
    if (event.button === 0 && !event.sourceCapabilities?.firesTouchEvents &&
        event.timeStamp - lastTouch > 500) inspect(event);
  });
  on(canvas, 'wheel', event => {
    if (blocked() || mode === 'walk' || !event.deltaY) return;
    event.preventDefault();
    interact();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    const amount = event.deltaY * unit * (event.ctrlKey ? .011 : .0018);
    if (wheel * amount < 0) wheel = 0;
    wheel = clamp(wheel + clamp(amount, -.65, .65), -1.8, 1.8);
    anchorX = event.clientX;
    anchorY = event.clientY;
  }, { passive: false });
  on(doc, 'mousemove', event => {
    if (!blocked() && locked() && mode === 'walk') rotate(event.movementX * .0022, -event.movementY * .0022);
  });
  on(doc, 'pointerlockchange', () => {
    stop();
    if (blocked() || mode !== 'walk') unlock();
  });
  on(doc, 'visibilitychange', () => { if (doc.hidden) stop(); });
  on(doc, 'focusin', event => { if (event.target !== canvas) stop(); });
  on(win, 'blur', stop);
  on(win, 'keydown', keydown);
  on(win, 'keyup', event => keys.delete(event.code));

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const off of listeners) off();
    stop();
    unlock();
    canvas.style.touchAction = oldTouchAction;
  }

  return { go, update, read, climb, onApron, unlock, stop, teleport, joystick, lock, dispose, sit, stand, resetFlight, chase,
    hold: flight.hold, seatAt: hit => hit && findSeat(state, camera.position, yaw, hit) };
}
