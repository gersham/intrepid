import {
  DataTexture, DataUtils, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat,
} from 'three';

// A 10.24 km repeating strip. Store (x, z - 0.28x) so the sunset runs exactly
// along a row. The ship can fly down -Z indefinitely, including over the seam.
export function makeBadlands(grain) {
  const size = 512, mask = size - 1, count = size * size, cell = .02;
  const rock = new Float32Array(count), fracture = new Float32Array(count);
  const tile = grain.image.data;
  const noise = (i, j, c) => tile[4 * ((i & 255) + 256 * (j & 255)) + c] / 255 - .5;
  for (let j = 0, k = 0; j < size; ++j) {
    for (let i = 0; i < size; ++i, ++k) {
      const bed = noise(i, j, 0), fault = noise(j - i, j + i, 1);
      const chips = noise(3 * i + j, 2 * j - i, 0);
      fracture[k] = .263 * bed + .118 * fault - .09 * Math.abs(chips);
      const flank = Math.min(1, Math.max(0, (Math.abs(i - size / 2) * cell - 1.8) * .56));
      rock[k] = -.644 + .413 * fault - .27 * Math.abs(bed) + .113 * chips
        + flank * (.738 + .83 * bed - .57 * Math.abs(fault));
    }
  }

  // Each caprock breaks into angled joints, a softer bench and a scree fan.
  // Place the larger masses in groups with gaps clear through to the ranges.
  function mesa(x, z, width, depth, top, angle) {
    const cx = size / 2 + x / cell, cz = size / 2 + (z - .28 * x) / cell;
    const c = Math.cos(angle), s = Math.sin(angle), scale = Math.min(width, depth);
    const reach = Math.ceil((Math.hypot(width, depth) + 1.05) / cell * 1.13);
    for (let j = Math.floor(cz) - reach; j <= cz + reach; ++j) {
      for (let i = Math.floor(cx) - reach; i <= cx + reach; ++i) {
        const k = (i & mask) + (j & mask) * size;
        const dx = (i - cx) * cell, dz = (j - cz) * cell + .28 * dx;
        const u = (dx * c + dz * s) / width, v = (dz * c - dx * s) / depth;
        const edge = Math.max(Math.abs(u + .16 * v), Math.abs(v - .17 * u),
          .79 * Math.abs(u + v), .68 * Math.abs(u - v));
        const radius = Math.sqrt((dx * dx + dz * dz + .001) / (edge * edge + .001 / (scale * scale)));
        const d = (1 - edge) * radius + fracture[k] * (.5 + scale);
        const cap = top - 4.8 * Math.max(0, .024 - d) - .092 * edge;
        const bench = .5 * top - .329 - 1.42 * Math.max(0, -.084 - d);
        const apron = -.564 + .66 * Math.min(0, .107 + d);
        rock[k] = Math.max(rock[k], Math.max(cap, bench, apron) + .71 * fracture[k]);
      }
    }
  }
  mesa(1.61, .51, .54, .28, .122, -.31);
  mesa(1.19, .271, .137, .17, .281, .32);
  mesa(1.21, .579, .136, .077, -.123, .58);
  mesa(.394, 1.73, .223, .273, -.293, .24);
  mesa(1.64, 2.47, .51, .322, .136, -.63);
  mesa(1.95, 1.92, .242, .153, .372, -.95);
  mesa(-1.57, 1.87, .66, .34, .163, .24);
  mesa(-.88, 2.25, .197, .284, -.088, -.47);
  mesa(-1.04, .23, .36, .428, -.229, -.53);
  mesa(-1.49, -1.89, .533, .312, .118, -.51);
  mesa(-.96, -1.74, .147, .173, .346, .62);
  mesa(-.776, -1.64, .108, .092, .09, -.47);
  mesa(-1.81, -1.03, .49, .28, .021, .57);
  mesa(.864, -1.079, .174, .139, -.073, .87);
  mesa(1.36, -1.91, .633, .293, -.013, .28);
  mesa(1.69, -2.14, .298, .17, .247, -.61);
  mesa(.744, -2.72, .227, .183, -.142, -.23);
  mesa(-1.66, -4.24, .64, .717, .293, .73);
  mesa(-.677, -4.13, .244, .269, -.094, -.69);
  mesa(.951, -4.61, .382, .337, .204, .59);
  mesa(1.32, -4.14, .191, .225, .313, .73);
  mesa(2.3, -4.86, .522, .876, .076, -.65);
  mesa(-1.27, 4.24, .52, .249, .143, -.71);
  mesa(-1.14, 3.86, .124, .115, .262, -.42);
  mesa(1.87, 4.27, .744, .195, -.086, .64);

  // Build a cone for stepping across empty air. Grow a neighbourhood of
  // maxima by doubling its radius, keeping just the steepest horizon slope.
  const slope = fracture;
  for (let k = 0; k < count; ++k) {
    const x = Math.abs((k & mask) - size / 2) * cell;
    rock[k] = Math.min(rock[k], .58, -.464 + 1.78 * Math.max(0, x - .24));
    slope[k] = .48;
  }
  let peaks = rock.slice(), next = new Float32Array(count);
  for (let radius = 1; radius <= 64; radius *= 2) {
    const r = Math.max(1, radius >> 1);
    for (let j = 0, k = 0; j < size; ++j) {
      const a = ((j - r) & mask) * size, b = ((j + r) & mask) * size;
      for (let i = 0; i < size; ++i, ++k) {
        const l = (i - r) & mask, h = (i + r) & mask;
        let peak = Math.max(peaks[a + l], peaks[a + h], peaks[b + l], peaks[b + h]);
        if (radius === 1) peak = Math.max(peak, rock[k], rock[a + i], rock[b + i],
          rock[j * size + l], rock[j * size + h]);
        next[k] = peak;
        slope[k] = Math.max(slope[k], (peak - rock[k]) * 1.28 / (cell * radius));
      }
    }
    [peaks, next] = [next, peaks];
  }

  // One fixed sun (-1, .36, -.28). Carry its shadow across the tile border.
  // The other two channels hold local sky visibility and the sun penumbra.
  const data = new Uint16Array(4 * count), half = DataUtils.toHalfFloat;
  const unit = n => Math.min(1, Math.max(0, n));
  for (let j = 0; j < size; ++j) {
    let horizon = -2, caster = -size;
    for (let i = -size; i < size; ++i) {
      const k = j * size + (i & mask), y = rock[k];
      horizon -= cell * .36;
      if (i >= 0) {
        const near = rock[j * size + ((i - 3) & mask)] + rock[j * size + ((i + 3) & mask)]
          + rock[((j - 3) & mask) * size + i] + rock[((j + 3) & mask) * size + i];
        const sky = unit(.987 - 1.24 * (near - 4 * y) - .071 * slope[k]);
        const sun = unit(.59 + (y - horizon) / (.006 + .00057 * (i - caster)));
        data[4 * k] = half(y);
        data[4 * k + 1] = half(slope[k]);
        data[4 * k + 2] = half(sky);
        data[4 * k + 3] = half(sun);
      }
      if (y >= horizon) {
        horizon = y;
        caster = i;
      }
    }
  }
  const map = new DataTexture(data, size, size, RGBAFormat, HalfFloatType);
  map.name = 'Intrepid / escarpments';
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const rocky = /* glsl */ `
  uniform bool fine;
  uniform sampler2D badlands;

  vec2 rockCoords(vec3 p) {
    return vec2(p.x, p.z - .28 * p.x) / 10.24;
  }

  // The G channel is the rise per unit horizontal travel in the sheared
  // map. One filtered fetch per step, including in the mouths of canyons.
  float rockTrace(vec3 eye, vec3 ray) {
    vec2 uv = rockCoords(eye) + .5009765625;
    vec2 stepUV = rockCoords(ray);
    float rate = 10.24 * max(abs(stepUV.x), abs(stepUV.y));
    float t = .06, last = .0, above = .5, gap = .0;
    float stride = fine ? .0024 : .0036;
    // Most rays finish in 12–22 steps. Allow longer grazing paths along a ridge.
    for (int i = 0; i < 128; ++i) {
      float height = eye.y + t * ray.y;
      if (height > .58 || t >= 6.35) return 6.35;
      vec2 field = textureLod(badlands, uv + t * stepUV, .0).rg;
      gap = height - field.r;
      if (gap <= .0) break;
      if (gap < .00022) return t;
      last = t;
      above = gap;
      float advance = gap / max(.12, rate * field.g - ray.y);
      float minimum = min(.012 + .002 * t, stride + .216 * gap);
      t += clamp(advance, minimum, .72);
    }
    if (gap > .0) return 6.35;

    // Refine in the bracket. This stabilises the strata on grazing faces.
    for (int i = 0; i < 4; ++i) {
      float mid = mix(last, t, clamp(above / (above - gap), .15, .85));
      float h = eye.y + mid * ray.y - textureLod(badlands, uv + mid * stepUV, .0).r;
      if (h > .0) { last = mid; above = h; }
      else { t = mid; gap = h; }
    }
    return mix(last, t, above / (above - gap));
  }

  vec3 rockSurface(vec3 p, vec3 ray, float pixel) {
    vec2 uv = rockCoords(p) + .5009765625;
    vec2 offset = vec2(.37 / 512.0, .0);
    float dx = textureLod(badlands, uv + offset, .0).r - textureLod(badlands, uv - offset, .0).r;
    float dz = textureLod(badlands, uv + offset.yx, .0).r - textureLod(badlands, uv - offset.yx, .0).r;
    vec3 normal = normalize(vec3(.28 * dz - dx, .0148, -dz));
    vec2 light = textureLod(badlands, uv, .0).ba;

    // A single tilted bedding plane cuts across all the spires. The broad
    // iron seams and thin, splintered ledges show most on vertical faces.
    float lod = log2(max(.001, 256.0 * pixel / max(.29, -dot(normal, ray))));
    vec2 fault = textureLod(grain, p.xz * .675 + p.y * .09, max(.0, lod - .57)).rg - .5;
    float level = p.y + .047 * p.x - .021 * p.z + .039 * fault.r;
    vec2 bed = vec2(level, dot(p.xz, vec2(.27, .174)));
    vec3 seam = textureLod(grain, bed * vec2(.63, 1.3), max(.0, lod - .67)).rgb - .5;
    float ledge = textureLod(grain, bed * vec2(2.57, .81), max(.0, lod + 1.24)).b - .5;
    vec2 q = p.xz + p.y * vec2(-.61, .83);
    vec3 grit = textureLod(grain, q * 3.48 + .11 * fault, max(.0, lod + 1.78)).rgb - .5;
    float cliff = 1.0 - smoothstep(.29, .86, normal.y);
    float strata = seam.b + .39 * seam.r + .48 * ledge;
    vec2 chip = .43 * grit.rg + .27 * fault.gr;
    normal = normalize(normal + vec3(chip.x, cliff * (.57 * ledge + .31 * seam.b), chip.y));

    float rust = smoothstep(-.24, .22, fault.g + .64 * seam.g + .64 * cliff * strata + .31 * grit.x);
    vec3 stone = mix(vec3(.106, .061, .066), vec3(.419, .166, .068), rust);
    float vein = smoothstep(.082, .26, strata + .21 * grit.g);
    stone = mix(stone, vec3(.624, .362, .187), (.12 + .58 * cliff) * vein);
    stone *= max(.19, .94 + .82 * grit.g + .57 * grit.b + (.32 + .89 * cliff) * strata);
    vec3 bounce = mix(vec3(.033, .014, .015), vec3(.025, .047, .081), normal.y * .5 + .5);
    float sun = max(.0, dot(normal, sunAxis)) * light.y;
    vec3 shade = (bounce + stone * vec3(.078, .112, .193)) * (.21 + .79 * light.x);
    return shade * (.921 + .66 * grit.r) + stone * vec3(1.77, 1.116, .742) * sun;
  }

  vec3 rockMoon(vec3 sky, vec3 ray, vec3 axis, float radius, float pixel) {
    float along = dot(ray, axis);
    vec3 radial = ray * along - axis;
    float d = length(radial);
    if (along <= .0 || d > radius + pixel) return sky;
    vec3 n = radial / radius - ray * sqrt(max(.0, 1.0 - d * d / (radius * radius)));
    float phase = dot(n, sunAxis);
    vec2 uv = n.xy + n.z * vec2(.317, -.271);
    float lod = max(.0, log2(256.0 * pixel / radius));
    vec2 basin = textureLod(grain, uv * .66, lod).rg - .5;
    float crags = textureLod(grain, uv * 2.87 + .17 * basin, lod + 1.49).g - .5;
    float rock = .874 + .62 * basin.x - .46 * abs(basin.y) + .58 * crags;
    float light = sqrt(max(.0, phase + .061 * crags)) * rock;
    vec3 disc = sky * .69 + vec3(.011, .029, .057) + vec3(1.54, 1.39, 1.184) * light;
    return mix(disc, sky, smoothstep(radius - pixel, radius + pixel, d));
  }

  vec3 rockSky(vec3 ray, vec3 eye, float pixel, float sunward) {
    float elevation = max(.0, ray.y);
    vec3 high = mix(vec3(.024, .196, .269), vec3(.009, .037, .102), smoothstep(.25, .93, elevation));
    vec3 horizon = vec3(.93, .373, .218) + vec3(.81, .524, .251) * sunward;
    vec3 sky = mix(high, horizon, exp2(-10.36 * elevation));
    sky += vec3(.117, .021, .078) * exp2(-12.0 * abs(elevation - .113));
    sky = rockMoon(sky, ray, normalize(vec3(-.211, .084, -1.0)), .097, pixel);
    sky = rockMoon(sky, ray, normalize(vec3(.496, .111, 1.0)), .052, pixel);

    // Backlit high-altitude streaks pass in front of the two moons.
    vec2 q = ray.xz / (elevation + .127) + .178 * eye.xz;
    q = mat2(.868, .497, -.497, .868) * q;
    vec2 lane = vec2(.073, .237) * q - vec2(.0031 * seconds, .0);
    float lod = max(.0, log2(69.0 * pixel / ((elevation + .127) * (elevation + .127))));
    vec2 jet = textureLod(grain, lane, lod).rg - .5;
    float cirrus = textureLod(grain, lane * 3.43 + .31 * jet, lod + 1.62).r - .5;
    float plume = smoothstep(.031, .35, jet.r + .57 * cirrus) * smoothstep(.0, .092, elevation);
    sky = mix(sky, vec3(1.31, .742, .453) + .54 * sunward, .39 * plume);
    float solar = length(ray - sunAxis);
    sky += vec3(1.0, .624, .326) * (.63 * exp2(-4.2 * solar) + 3.47 * exp2(-32.0 * solar)
      + 26.0 * (1.0 - smoothstep(.012 - pixel, .012 + pixel, solar)));
    if (ray.y > .242) return sky;

    // Successively cooler ranges beyond the traced valley, separated by
    // shafts of suspended dust. Sample directions continuously around 360°.
    vec2 bearing = ray.xz / max(.001, length(ray.xz));
    vec2 ridge = textureLod(grain, 1.276 * bearing + .059 * eye.xz, .0).rg - .5;
    vec2 ridgelet = textureLod(grain, 6.47 * bearing + .153 * eye.xz, max(.0, log2(pixel * 1656.0))).rg - .5;
    float flank = smoothstep(.135, .85, abs(bearing.x));
    float farPeak = .031 + .057 * flank + .147 * ridge.x + .043 * ridgelet.y;
    float nearPeak = -.023 + .053 * flank + .113 * ridge.y + .039 * ridgelet.x;
    vec3 flare = vec3(.595, .346, .147) * sunward;
    vec3 distant = vec3(.56, .259, .222) + flare + .091 * ridgelet.x;
    vec3 valley = vec3(.316, .158, .175) + .62 * flare + .077 * ridgelet.y;
    sky = mix(sky, distant, .85 * smoothstep(ray.y - pixel, ray.y + pixel, farPeak));
    return mix(sky, valley, smoothstep(ray.y - pixel, ray.y + pixel, nearPeak));
  }

  vec3 rockyWorld(vec3 ray) {
    vec3 eye = (cameraPosition - vec3(.0, 1.0, 42.0)) * .001;
    eye.z -= .127 * seconds;
    float pixel = max(.00001, max(length(dFdx(ray)), length(dFdy(ray))));
    float sunward = pow(max(.0, dot(ray, sunAxis)), 5.0);
    float dist = rockTrace(eye, ray);
    vec3 sky = vec3(.0);
    if (dist > 4.36) sky = rockSky(ray, eye, pixel, sunward);
    if (dist >= 6.35) return sky;
    vec3 p = eye + ray * dist;
    vec3 stone = rockSurface(p, ray, dist * pixel);
    vec3 haze = mix(vec3(.178, .133, .175), vec3(.549, .243, .179), smoothstep(.4, 6.2, dist));
    haze += vec3(.503, .256, .131) * sunward;
    vec3 view = mix(stone, haze, 1.0 - exp2(-dist * (.111 + .057 * dist)));

    // Crosswind raises low streamers of ochre dust. Stop the line of sight
    // at the first rock, leaving the high outcrops clear of the valley haze.
    float crossing = min(.81 * dist, (.32 + eye.y) / max(.068, -ray.y));
    vec3 mist = eye + crossing * ray;
    vec2 drift = (mist.xz - vec2(.016, .003) * seconds) * vec2(.324, 1.17);
    vec2 dust = textureLod(grain, drift + .17 * mist.y, .0).rg - .5;
    float wisp = textureLod(grain, 2.74 * drift + .38 * dust + .37 * mist.y, .37).g - .5;
    float veil = smoothstep(-.127, .292, dust.x + .57 * wisp) * smoothstep(.083, .414, -mist.y);
    view = mix(view, vec3(.636, .31, .146) + .32 * sunward, .225 * veil);
    return mix(view, sky, smoothstep(4.36, 6.35, dist));
  }
`;
