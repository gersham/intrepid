import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { randomSequence } from './textures.js';

// Radial optical-depth profile in planetary radii. Prefilter the narrow
// resonances rather than evaluating hundreds of subpixel lines per fragment.
export function makeRings() {
  const width = 2048, random = randomSequence(0x1646f);
  const data = new Uint8ClampedArray(4 * width);
  const bands = [
    // Inner edge, outer edge, opacity, warmth of the ice.
    [1.15, 1.28, .11, .63], [1.288, 1.48, .37, .72], [1.495, 1.606, .48, .42],
    [1.625, 1.788, .85, .27], [1.793, 1.931, .96, .34], [1.934, 2.027, .90, .09],
    [2.052, 2.097, .19, .87], [2.111, 2.217, .72, .49], [2.22, 2.349, .61, .27],
    [2.368, 2.417, .59, .16], [2.46, 2.47, .28, .22], [2.495, 2.499, .42, .13],
  ];
  let cluster = .5, ripple = .5;
  for (let i = 0; i < width; ++i) {
    const r = 1 + (i + .5) * 1.6 / width;
    if (random() < .037) cluster = random();
    if (random() < .24) ripple = random();
    for (const [a, b, opacity, warmth] of bands) {
      if (r <= a || r >= b) continue;
      const frost = .84 + .20 * cluster + .29 * ripple + .144 * random() + .1 * Math.sin(179 * r);
      const ice = warmth + .18 * (cluster - .5);
      data[i * 4] = 207 * frost;
      data[i * 4 + 1] = (204 - 53 * ice) * frost;
      data[i * 4 + 2] = (195 - 95 * ice) * frost;
      data[i * 4 + 3] = 255 * opacity * (.81 + .17 * ripple + .18 * random());
    }
  }
  const profile = new DataTexture(new Uint8Array(data.buffer), width, 1);
  profile.name = 'Intrepid / ring divisions';
  profile.magFilter = LinearFilter;
  profile.minFilter = LinearMipmapLinearFilter;
  profile.generateMipmaps = profile.needsUpdate = true;
  return profile;
}

export const ringPlane = /* glsl */ `
  uniform vec3 ringPole;
  uniform vec3 giantAxis;
  uniform float giantRadius;
  uniform sampler2D divisions;
  float ringDistance(vec3 ray) {
    float c = dot(ray, ringPole);
    return abs(c) < .0001 ? -1.0 : dot(giantAxis, ringPole) / c;
  }
  vec2 ringUV(vec3 offset) {
    return vec2((length(offset) - 1.0) * .625, .5);
  }
`;

export const rings = /* glsl */ `
  ${ringPlane}
  // Parallel jets at different latitudes shear past one another. The fine
  // cirrus layer and broader ochre ovals move on different time scales.
  vec3 gasBands(vec3 n) {
    float lat = dot(n, ringPole);
    vec2 pos = vec2(dot(n, vec3(.316, .25, -.91)), lat);
    float speed = .0023 * seconds;
    vec2 storm = texture2D(grain, pos * vec2(1.3, 3.4) + vec2(speed, .27)).rg - .5;
    float y = lat + .024 * storm.x + .008 * storm.y;
    vec2 q = vec2(pos.x * .52 + speed * 1.6, y * 9.1);
    vec2 cloud = texture2D(grain, q + .21 * storm).rg;
    float jet = texture2D(grain, vec2(17.1 * y + .24 * cloud.x, .23)).b;
    float gold = smoothstep(.17, .79, .62 * cloud.g + .21 * jet + .27 * storm.x + .17);
    vec3 surface = mix(vec3(.279, .303, .285), vec3(.982, .693, .399), gold);
    surface += vec3(.305, .278, .211) * smoothstep(.21, .84, cloud.r + .22 * (jet - .5));
    surface = mix(surface, vec3(.138, .334, .363), smoothstep(.46, .92, abs(lat)) * .82);
    return surface * (.68 + .49 * cloud.r + .17 * jet);
  }

  vec4 iceAt(vec3 offset) {
    vec2 uv = ringUV(offset);
    float mip = clamp(log2(max(.001, fwidth(uv.x) * 1536.0)), .0, 4.0);
    if (uv.x < .05 || uv.x > .962) return vec4(.0);
    return textureLod(divisions, uv, mip);
  }

  vec3 ringSystem(vec3 ray) {
    vec3 sky = night(ray);
    float along = dot(ray, giantAxis);
    vec3 radial = ray * along - giantAxis;
    float d = length(radial) / giantRadius;
    if (along < 0.0 || d > 2.61) return sky;
    float border = max(fwidth(d), .00002);
    float nearFace = 1e4;
    if (d < 1.26) {
      float mu = sqrt(max(0.0, 1.0 - d * d));
      vec3 n = normalize(radial / giantRadius - mu * ray);
      float day = dot(n, sunAxis);
      vec3 air = vec3(.183, .491, .626) * smoothstep(-.28, .43, day);
      sky += air * (.42 * exp(-83.0 * abs(d - 1.0)) + .061 * exp(-16.0 * abs(d - 1.0)));
      if (d < 1.0 + border) {
        nearFace = along - giantRadius * mu;
        // The far half of the rings casts a second, striped terminator.
        float t = -dot(n, ringPole) / dot(sunAxis, ringPole);
        float veil = iceAt(n + sunAxis * t).a * step(0.0, t);
        float sun = pow(max(.0, day), .73) * (1.0 - .86 * veil);
        vec3 bounced = vec3(.013, .034, .063) * (1.11 - .83 * abs(dot(n, ringPole)));
        vec3 surface = gasBands(n) * (bounced + vec3(1.16, 1.07, .94) * sun);
        surface += air * pow(1.0 - mu, 3.24) + vec3(.001, .0024, .006);
        sky = mix(surface, sky, smoothstep(1.0 - border, 1.0 + border, d));
      }
    }
    float t = ringDistance(ray);
    if (t > .0 && t < nearFace) {
      vec3 offset = (ray * t - giantAxis) / giantRadius;
      vec4 ice = iceAt(offset);
      // The planet's umbra extends onto the back of the ring plane.
      float shadow = length(offset - sunAxis * min(0.0, dot(offset, sunAxis)));
      float lit = smoothstep(.976, 1.034, shadow);
      vec3 light = mix(vec3(.021, .034, .065), vec3(.74, .706, .667), lit);
      sky = mix(sky, ice.rgb * light, ice.a);
    }
    return sky;
  }
`;
