import {
  Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGFormat,
} from 'three';
import { randomSequence } from './textures.js';

// One repeating volume, generated on first use. R is smooth pressure noise,
// G is the distance to the closest condensation nucleus. Eroding a pressure
// isosurface with the cellular field gives round lobes and torn edges.
export function makeVapour() {
  const size = 64, length = size ** 3, random = randomSequence(0x3a1b57);
  const pressure = new Float32Array(length);
  const data = new Uint8ClampedArray(length * 2);
  for (let cells = 4, gain = .676; cells <= size; cells *= 2, gain *= .517) {
    const grid = Float32Array.from({ length: cells ** 3 }, () => random() - .5);
    const mix = x => x * x * (3 - 2 * x);
    const next = n => (n + 1) % cells;
    let i = 0;
    for (let z = 0; z < size; ++z) {
      const w = z * cells / size, k = Math.floor(w), fz = mix(w - k);
      for (let y = 0; y < size; ++y) {
        const v = y * cells / size, j = Math.floor(v), fy = mix(v - j);
        const a = cells * (j + cells * k), b = cells * (next(j) + cells * k);
        const c = cells * (j + cells * next(k)), d = cells * (next(j) + cells * next(k));
        for (let x = 0; x < size; ++x) {
          const u = x * cells / size, n = Math.floor(u), m = next(n), fx = mix(u - n);
          const lo = (1 - fy) * ((1 - fx) * grid[a + n] + fx * grid[a + m]) +
            fy * ((1 - fx) * grid[b + n] + fx * grid[b + m]);
          const hi = (1 - fy) * ((1 - fx) * grid[c + n] + fx * grid[c + m]) +
            fy * ((1 - fx) * grid[d + n] + fx * grid[d + m]);
          pressure[i++] += gain * ((1 - fz) * lo + fz * hi);
        }
      }
    }
  }
  const points = Float32Array.from({ length: 3 * 8 ** 3 }, () => random());
  for (let i = 0; i < length; ++i) {
    const x = (i & 63) / 8, y = ((i >> 6) & 63) / 8, z = (i >> 12) / 8;
    let distance = 1;
    for (let k = Math.floor(z) - 1; k <= Math.floor(z) + 1; ++k) {
      for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; ++j) {
        for (let n = Math.floor(x) - 1; n <= Math.floor(x) + 1; ++n) {
          const p = ((n & 7) + 8 * (j & 7) + 64 * (k & 7)) * 3;
          const dx = n + points[p] - x, dy = j + points[p + 1] - y, dz = k + points[p + 2] - z;
          distance = Math.min(distance, dx * dx + dy * dy + dz * dz);
        }
      }
    }
    data[2 * i] = 255 * (.5 + pressure[i]);
    data[2 * i + 1] = 255 * (1 - Math.sqrt(distance));
  }
  const texture = new Data3DTexture(new Uint8Array(data.buffer), size, size, size);
  texture.name = 'Intrepid / pressure and condensation';
  texture.format = RGFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

export const galactic = /* glsl */ `
  uniform highp sampler3D vapour;
  uniform vec3 dustPole;

  vec3 nebula(vec3 ray) {
    // All coordinates are directions in space. The filaments cross cube
    // edges, the longitude seam and the poles without a change of scale.
    vec3 p = ray * .824 + vec3(.12, .172, .27);
    vec2 st = vec2(dot(ray, vec3(-.76, .116, .63)), dot(ray, dustPole));
    vec2 warp = texture2D(grain, .84 * st + .13 * ray.xz).rg - .5;
    vec2 twist = texture2D(grain, 2.32 * st + .183 * warp).rg - .5;
    p += .23 * vec3(warp, twist.y) + .112 * vec3(twist.xy, warp.y);
    float gas = textureLod(vapour, p * 2.137, .0).r;
    float cloud = textureLod(vapour, p * 5.4 + .129 * gas, .0).r;
    vec2 knot = texture2D(grain, st * 3.22 + .37 * twist + .19 * warp).rg - .5;
    vec2 filigree = texture2D(grain, st * 9.93 + .22 * knot + .49 * twist).rg - .5;
    float dust = .62 * gas + .38 * cloud + .27 * knot.x + .25 * filigree.x;
    float lat = st.y + .34 * warp.x + .103 * twist.x + .039 * knot.x;
    float arm = exp(-abs(lat) * 14.4);
    float field = exp(-abs(lat + .027) * 4.7);
    float flare = max(0.0, dust + .22 * warp.y - .255);
    vec3 hydrogen = vec3(.417, .059, .027);
    vec3 blue = vec3(.023, .158, .371);
    vec3 tint = mix(blue, hydrogen, smoothstep(.392, .725, gas + .83 * twist.x + .46 * warp.y));
    vec3 haze = tint * flare * flare * (.19 + 2.69 * field);
    float rift = .76 * warp.y + .64 * twist.y + .24 * knot.y + .191 * filigree.y;
    float absorption = smoothstep(-.111, .144, rift + .56 * (dust - .5));
    vec3 light = vec3(.28, .238, .217) * arm * (.074 + .472 * dust) * (.71 + knot.x);
    vec3 stars = night(ray) * .73;
    return stars + (haze + light) * (.036 + .964 * absorption);
  }
`;
