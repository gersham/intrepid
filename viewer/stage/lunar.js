import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { randomSequence } from './textures.js';

// A small, periodic height field in texel units. Lay down old eroded basins
// first, then let younger impacts excavate their walls. The GPU only needs
// two filtered lookups, including the long shadows of the crater rims.
export function makeRegolith(grain) {
  const size = 1024, mask = size - 1;
  const random = randomSequence(0x4c756e61);
  const heights = new Float32Array(size * size);
  const rock = new Uint8ClampedArray(4 * heights.length);
  const tile = grain.image.data;
  const noise = (x, y, channel) => tile[4 * ((x & 255) + 256 * (y & 255)) + channel] / 255 - .5;
  for (let y = 0, i = 0; y < size; ++y) {
    for (let x = 0; x < size; ++x, ++i) {
      const grit = noise(x, y, 0), grain = noise(x + 2 * y, y - x, 1);
      const seam = Math.abs(grit + .34 * grain);
      const broken = noise(x - y, y + x, 3);
      heights[i] = 2.1 * seam + .77 * grain + .055 * broken;
      rock[4 * i + 2] = 126 + 57 * grit + 42 * grain + 19 * broken;
    }
  }
  // Stamp rays outwards. Tracing these narrow strips avoids evaluating a
  // polar noise function over four crater radii of otherwise untouched rock.
  const streak = randomSequence(0x71ec7a);
  function ejecta(cx, cy, radius, strength) {
    for (let i = 0; i < 22; ++i) {
      const angle = streak() * Math.PI * 2, dx = Math.cos(angle), dy = Math.sin(angle);
      const length = (1.28 + 2.39 * streak()) * radius;
      for (let j = Math.floor(radius * .94); j < length; j++) {
        const t = j / length, spread = .74 + j * .031;
        for (let k = -Math.ceil(spread); k <= spread; ++k) {
          const x = Math.round(cx + j * dx - k * dy) & mask;
          const y = Math.round(cy + j * dy + k * dx) & mask;
          const skew = k / spread + noise(x, y, 1) * 1.33;
          rock[4 * (x + y * size) + 2] += 53 * strength * (1 - t) * Math.max(0, 1 - skew * skew);
        }
      }
    }
  }
  function crater(cx, cy, radius, age) {
    const strength = .29 + .71 * (1 - age);
    const peak = Math.min(1, Math.max(0, .045 * (radius - 11)));
    if (radius > 12 && age < .38) ejecta(cx, cy, radius, strength);
    const reach = Math.ceil(radius * 1.72);
    const phase = random() * 6.28, axis = .88 + .21 * random();
    for (let dy = -reach; dy <= reach; dy++) {
      const y = (cy + dy) & mask, y2 = dy * dy / axis;
      for (let dx = -reach; dx <= reach; dx++) {
        const x = (cx + dx) & mask, i = x + y * size;
        const grit = noise(x + 41, y, 1), detail = noise(x, y, 3);
        const r = Math.sqrt(dx * dx * axis + y2) / radius * (1 + .119 * grit + .018 * detail);
        if (r > 1.65) continue;
        // A broken scarp, raised lip and a regolith apron. Large complex
        // craters have terraced slumps, a flattish floor and a central massif.
        const wall = Math.max(0, Math.min(1, (r - .22 - .26 * peak) / (.73 - .26 * peak)));
        const bowl = (.24 - .072 * peak) * (1 - wall * wall);
        const lip = Math.max(0, 1 - Math.abs(r - .954) * (r < .954 ? 4.6 : 1.55));
        const rim = .083 * lip * lip * lip;
        const mound = peak * Math.max(0, 1 - 4.9 * r) * (.111 + grit * .1);
        const terraces = peak && wall > 0 && wall < 1 ? peak * Math.sin(36 * r + phase) * .036 * wall * (1 - wall) : 0;
        heights[i] += radius * strength * ((rim - bowl + terraces) * (1 + .26 * grit) + mound);
        const dust = Math.max(0, 1 - Math.abs(r - .985) * 1.8);
        rock[4 * i + 2] += strength * (dust * (55 + 46 * detail) - 64 * bowl);
      }
    }
  }
  for (const [count, low, high] of [[26, 34, 89], [176, 10, 33], [950, 3, 10], [6300, .85, 3.7]]) {
    for (let j = 0; j < count; j++) {
      crater(Math.floor(random() * size), Math.floor(random() * size), low + (high - low) * random() ** 2, random());
    }
  }
  // Sweep from the solar azimuth, starting one maximum shadow-length
  // before the seam. Store slopes, albedo and soft penumbra in a single tile.
  for (let y = 0; y < size; ++y) {
    let horizon = -100;
    for (let x = -200; x < size; ++x) {
      const i = y * size + (x & mask), h = heights[i];
      horizon = Math.max(h, horizon - .168);
      if (x < 0) continue;
      const dx = heights[y * size + ((x + 1) & mask)] - heights[y * size + ((x - 1) & mask)];
      const dy = heights[((y + 1) & mask) * size + x] - heights[((y - 1) & mask) * size + x];
      rock[4 * i] = 128 - 74 * dx;
      rock[4 * i + 1] = 128 - 74 * dy;
      rock[4 * i + 3] = 255 - (horizon - h) * 701;
    }
  }
  const texture = new DataTexture(new Uint8Array(rock.buffer), size, size);
  texture.name = 'Intrepid / lunar relief and ejecta';
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

export const lunar = /* glsl */ `
  uniform sampler2D regolith;
  uniform vec3 moonAxis;
  uniform float moonRadius;

  vec3 lunarOrbit(vec3 ray) {
    vec3 sky = orbit(night(ray), ray);
    float along = dot(ray, moonAxis);
    vec3 radial = ray * along - moonAxis;
    float disc = moonRadius * moonRadius - dot(radial, radial);
    float edge = max(fwidth(disc), .00001);
    if (along <= 0.0 || disc < -edge) return sky;
    vec3 normal = normalize(radial - ray * sqrt(max(0.0, disc)));
    vec2 east = normalize(-sunAxis.xz);
    // Translate the ground track, leaving the limb and Earth in inertial space.
    vec2 track = normal.xz - vec2(.00021, .00192) * seconds;
    vec2 q = vec2(dot(track, east), dot(track, vec2(-east.y, east.x)));
    vec2 uv = q * 4.1 + vec2(.523, .633);
    vec4 large = texture2D(regolith, uv, -.31);
    vec4 small = texture2D(regolith, uv * 4.63 + .243);
    vec2 folds = texture2D(grain, q * 2.51 + .16).rg - .5;
    float mare = smoothstep(-.11, .16, folds.x + .32 * folds.y);
    vec2 massif = texture2D(grain, uv * .73 + folds * .39).rg - .5;
    float rock = (.67 + .61 * large.b) * (.77 + .43 * small.b);
    rock *= .80 + .58 * mare + .41 * massif.y;
    vec2 relief = (large.rg - .502) * 1.62 + (small.rg - .502) * (.49 + .4 * mare);
    float slope = relief.x + .073 * massif.x;
    float sun = dot(sunAxis, normal);
    float direct = max(0.0, sun - slope) * inversesqrt(1.0 + dot(relief, relief));
    float shadow = (.046 + .954 * large.a) * (.46 + .54 * small.a);
    float horizon = smoothstep(-.088, .081, sun);
    float irradiance = .018 + horizon * (.023 + shadow * (.048 + 1.28 * direct));
    vec3 stone = vec3(.465, .457, .436) * rock * irradiance;
    stone += vec3(.004, .0051, .0073) * (.6 + .4 * large.a);
    return mix(sky, stone, smoothstep(-edge, edge, disc));
  }
`;
