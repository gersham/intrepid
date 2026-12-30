import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { hullCentre } from './stations.js'

// An inertially level camera follows heading and pitch with some lag. Express
// the final eye in ship space, just like the environment and both wall feeds.
// The seated eyes stay in their harness, even when the exterior is on screen.
export function makeChase() {
  const camera = new PerspectiveCamera(39, 1, .22, 2400)
  const centre = new Vector3(0, 1.15, hullCentre + 5)
  const north = new Vector3(0, 1, 0)
  const worldUp = new Vector3(), bearing = new Vector3()
  const origin = new Vector3(), level = new Matrix4()
  const follow = new Quaternion(), desired = new Quaternion(), relative = new Quaternion()
  let previous
  return function chase(dt, state, eyes) {
    if (!state.chase || !state.seat || state.landed) {
      previous = undefined
      return eyes
    }
    const q = state.attitude
    bearing.set(0, 0, -1).applyQuaternion(q)
    // At a vertical heading carry the previous up vector through the pole.
    if (Math.abs(bearing.y) > .978) worldUp.set(0, 1, 0).applyQuaternion(follow)
    else worldUp.copy(north)
    desired.setFromRotationMatrix(level.lookAt(origin, bearing, worldUp))
    if (previous !== state.chase) follow.copy(desired)
    else follow.slerp(desired, -Math.expm1(-4.1 * dt))
    previous = state.chase
    relative.copy(q).invert().multiply(follow)
    const { azimuth, elevation } = state.chase
    const radius = 92 * Math.max(1, 1.13 / eyes.aspect)
    const horizontal = radius * Math.cos(elevation)
    camera.position.set(horizontal * Math.sin(azimuth), radius * Math.sin(elevation),
      horizontal * Math.cos(azimuth)).applyQuaternion(relative).add(centre)
    camera.up.set(0, 1, 0).applyQuaternion(relative)
    camera.lookAt(centre)
    if (camera.aspect !== eyes.aspect) {
      camera.aspect = eyes.aspect
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    return camera
  }
}
