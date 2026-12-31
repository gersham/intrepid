import { ShaderChunk, Vector4 } from 'three';
import { design } from './stations.js';

// The spots live at the fore lift, under the fuel covers and at the ramp.
// Bound their reach along the ship, so whole walls can skip the loop. The
// car translates vertically and the aft fixtures have fixed aim. Project
// the near edge of each aft cone, including a guard for shader precision.
export function lightBands(fixtures) {
  const bands = new Vector4(-1e4, 1e4, -1e4, 1e4);
  for (const { position, target, distance, angle } of fixtures) {
    const z = position.z;
    if (!distance) return bands.set(1e4, -1e4, 1e4, -1e4);
    if (z < design.crossroads.rescue) bands.x = Math.max(bands.x, z + distance + .1);
    else if (z < design.isolation.at(-1)) {
      bands.y = Math.min(bands.y, z - distance - .1);
      bands.z = Math.max(bands.z, z + distance + .1);
    } else {
      const axis = target.position.clone().sub(position).normalize();
      const edge = Math.cos(Math.min(Math.PI, Math.acos(axis.z) + angle));
      bands.w = Math.min(bands.w, z + Math.min(edge, 0) * distance - .1);
    }
  }
  return bands;
}

// The outpost has fifteen finite work lights. Three normally inlines a
// complete GGX evaluation for every one, even for zero radiance. Most
// fragments in the ship are outside every cone. Keep Three's attenuation
// and BRDF, and its stock path for lights with shadow or projection maps.
const local = /* glsl */ `
    #ifdef SHIP_LIGHT_BANDS
    if (vShipPoint.z <= lightBands.x || vShipPoint.z >= lightBands.w ||
        (vShipPoint.z >= lightBands.y && vShipPoint.z <= lightBands.z))
    #endif
    for (int j = 0; j < NUM_SPOT_LIGHTS; ++j) {
      mat4 data = workSpots[j];
      spotLight = SpotLight(data[0].xyz, data[1].xyz, data[2].xyz,
                            data[0].w, data[1].w, data[2].w, data[3].x);
      vec3 delta = spotLight.position - geometryPosition;
      if (spotLight.distance > 0.0 && dot(delta, delta) > spotLight.distance * spotLight.distance) continue;
      getSpotLightInfo(spotLight, geometryPosition, directLight);
      if (directLight.visible) {
        RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      }
    }
`;
const lights = ShaderChunk.lights_fragment_begin.replace(
  /#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_SPOT_LIGHTS; i \+\+ \) [\s\S]*?#pragma unroll_loop_end/, local);

// Keep Three's view-space light transforms. A struct array exposes 105
// individual uniforms for the outpost. One matrix array is one upload per
// program, including the changing positions of the fore lift's lights.
function packedSpots(spots) {
  let data;
  return {
    get needsUpdate() { return spots.needsUpdate; },
    get value() {
      const count = spots.value.length;
      if (data?.length !== count * 16) data = new Float32Array(count * 16);
      for (let i = 0; i < count; ++i) {
        const s = spots.value[i], start = i * 16;
        s.position.toArray(data, start);
        data[start + 3] = s.distance;
        s.direction.toArray(data, start + 4);
        data[start + 7] = s.decay;
        s.color.toArray(data, start + 8);
        data[start + 11] = s.coneCos;
        data[start + 12] = s.penumbraCos;
      }
      return data;
    },
  };
}

export function workLights(shader) {
  const { uniforms, numSpotLights } = shader;
  // The cabin arrays also change with the view, never between materials
  // using the same program. Use the renderer's light refresh flag.
  for (const key of ['lampCentre', 'lampFlux', 'lampAim', 'lampAxis']) {
    if (uniforms[key]) uniforms[key] = {
      value: uniforms[key].value,
      get needsUpdate() { return uniforms.ambientLightColor.needsUpdate; },
    };
  }
  // Three can reuse a material's uniforms across cached variants, including
  // when returning from flight to the berth. Bind both, even in flight.
  uniforms.workSpots = packedSpots(uniforms.spotLights);
  if (!numSpotLights || shader.numSpotLightShadows || shader.numSpotLightMaps) return;
  shader.fragmentShader = 'uniform mat4 workSpots[NUM_SPOT_LIGHTS];\n' +
    shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
}
