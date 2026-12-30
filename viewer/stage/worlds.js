import { Vector3 } from 'three';

// Radiance is linear. Keep the original Earth and Caldera light rig as the
// reference for the cabin, the boarding transition and the section cameras.
const direction = (x, y, z) => new Vector3(x, y, z).normalize();
export const sunlight = direction(-65, 24, 47);
export const exteriorLayer = 1; // isolated cameras for the ship's two displays
export const lighting = {
  atmosphere: {
    sun: direction(-.72, .59, -.36), key: [1, .919, .785], power: 7.15,
    rim: [.54, .78, 1], bounce: 2.26, sky: [.55, .79, 1], ground: [.24, .48, .59],
    fill: 1.56, probe: 1.52, rotation: -.42, exposure: 1.03,
  },
  jovian: {
    sun: direction(-.77, .31, .56), key: [1, .597, .293], power: 7.7,
    rim: [1, .79, .552], bounce: 2.74, sky: [.80, .60, .55], ground: [.89, .345, .135],
    fill: 1.25, probe: 1.23, rotation: .54, exposure: 1.04,
  },
  moon: {
    sun: direction(-.94, .202, -.28), key: [.962, .975, 1], power: 9.2,
    rim: [.51, .72, 1], bounce: 1.27, sky: [.37, .53, .77], ground: [.86, .843, .82],
    fill: .77, probe: 1.12, rotation: -.22, exposure: 1.11,
  },
  rings: {
    sun: direction(.19, .68, -.71), key: [1, .824, .595], power: 7.87,
    rim: [.51, .849, 1], bounce: 3.38, sky: [.74, .87, 1], ground: [.39, .67, .77],
    fill: .81, probe: 1.37, rotation: -.78, exposure: 1.12,
  },
  belt: {
    sun: direction(-.89, .385, .222), key: [1, .808, .653], power: 8.48,
    rim: [.477, .654, 1], bounce: 2.37, sky: [.56, .77, 1], ground: [.67, .457, .34],
    fill: .68, probe: 1.24, rotation: .27, exposure: 1.1,
  },
  warp: {
    sun: direction(-.56, .38, -.74), key: [.48, .82, 1], power: 7.1,
    rim: [.31, .685, 1], bounce: 4.13, sky: [.38, .55, .96], ground: [.28, .224, .46],
    fill: .74, probe: 1.07, rotation: .3, exposure: 1.09,
  },
  rocky: {
    sun: direction(-1, .36, -.28), key: [1, .59, .323], power: 7.4,
    rim: [.47, .785, 1], bounce: 2.14, sky: [.406, .72, .83], ground: [.94, .388, .205],
    fill: 1.19, probe: 1.19, rotation: -.51, exposure: 1.05,
  },
  deep: {
    sun: direction(-.56, .38, .74), key: [.678, .811, 1], power: 6.83,
    rim: [.907, .617, .97], bounce: 2.46, sky: [.56, .59, .92], ground: [.26, .323, .57],
    fill: .525, probe: 1.16, rotation: -.59, exposure: 1.12,
  },
};

export function environmentFor(state) {
  if (state.landed || state.environment === 'berth') return 'berth';
  return Object.hasOwn(lighting, state.environment) ? state.environment : 'earth';
}

// Inertial directions shared by the ray intersections, star masks and display
// cameras. Radii are expressed as a fraction of each object's distance.
export const earth = { axis: direction(.446, -.884, .136), radius: .610 };
export const moon = { axis: direction(.081, -.977, -.198), radius: .971 };
export const earthrise = { axis: direction(.389, -.283, .876), radius: .0325 };
export const giant = { axis: direction(.755, -.347, .557), radius: .141 };
export const ringPole = direction(-.148, .944, .295);
export const dustPole = direction(-.132, .808, .574);
