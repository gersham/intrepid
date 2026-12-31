import { Quaternion, Vector3, Euler } from 'three';

// The ship stays in model space. The quaternion maps instrument / body axes to
// the inertial sky. Apply each increment on the right so a pilot can keep
// turning after a vertical climb or a complete roll, without a polar seam.
const inputs = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE']);
const degrees = 180 / Math.PI;

export function flightControls(state) {
  const q = state.attitude = new Quaternion();
  const dial = state.instruments = { heading: 0, pitch: 0, bank: 0 };
  const rate = new Vector3(), command = new Vector3(), impulse = new Vector3();
  const step = new Quaternion(), display = new Euler(0, 0, 0, 'YXZ');
  const buttons = new Set();
  function release() {
    rate.set(0, 0, 0);
    state.turnLoad = 0;
    buttons.clear();
  }
  function reset() {
    release();
    q.identity();
    dial.heading = dial.pitch = dial.bank = 0;
    state.manoeuvred = false;
  }
  function hold(code, down) {
    if (!inputs.has(code)) return;
    if (down) buttons.add(code);
    else buttons.delete(code);
  }
  function update(dt, keys, stickX, stickZ) {
    if (state.landed || !state.seat) { release(); return; }
    const held = code => Number(keys.has(code) || buttons.has(code));
    const limit = v => Math.max(-1, Math.min(1, v));
    command.set(.49 * limit(held('KeyW') - held('KeyS') - stickZ),
      .57 * limit(held('KeyA') - held('KeyD') - stickX),
      .86 * (held('KeyQ') - held('KeyE')));
    if (!dt || (!rate.lengthSq() && !command.lengthSq())) return;
    // Integrate the lag analytically. Releasing the controls brakes rotation
    // while retaining the new attitude, independent of the frame rate.
    const damping = command.lengthSq() ? 6.5 : 10;
    const blend = -Math.expm1(-damping * dt);
    impulse.copy(rate).multiplyScalar(blend / damping).addScaledVector(command, dt - blend / damping);
    rate.lerp(command, blend);
    if (rate.lengthSq() < 1e-8) rate.set(0, 0, 0);
    state.turnLoad = Math.min(1,rate.length());
    const angle = impulse.length();
    if (angle < 1e-10) return;
    q.multiply(step.setFromAxisAngle(impulse.divideScalar(angle), angle)).normalize();
    state.manoeuvred = true;
    display.setFromQuaternion(q, 'YXZ');
    dial.heading = (360 + Math.round(-display.y * degrees)) % 360;
    dial.pitch = Math.round(display.x * degrees);
    dial.bank = Math.round(-display.z * degrees);
  }
  reset();
  return { update, release, hold, reset };
}
