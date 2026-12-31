import { clamp, seedRandom } from './math.mjs'

const tau = 2 * Math.PI
const smooth = (lo, hi, x) => {
  const t = clamp((x - lo) / (hi - lo), 0, 1)
  return t * t * (3 - 2 * t)
}

// All maps are local, linear data. Mips matter most here at grazing angles
// where many metres of grains, ringlets or wind ripples project to one pixel.
function map(THREE, name, data, width, height, wrap = true) {
  const format = data.length === width*height ? THREE.RedFormat : THREE.RGBAFormat
  const texture = new THREE.DataTexture(data, width, height, format)
  texture.name = name
  if (wrap) texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function field(random) {
  const lattice = Float32Array.from({ length: 65536 }, random)
  return function noise(x, y, mask = 255) {
    const i = Math.floor(x), j = Math.floor(y)
    const a = i & mask, b = (i + 1) & mask, c = (j & mask) << 8, d = ((j + 1) & mask) << 8
    const u = x - i, v = y - j, s = u*u*(3 - 2*u), t = v*v*(3 - 2*v)
    return (lattice[c+a]*(1-s) + lattice[c+b]*s)*(1-t) + (lattice[d+a]*(1-s) + lattice[d+b]*s)*t
  }
}

function weatherMap(THREE, noise) {
  const data = new Uint8Array(256 * 256 * 4)
  for (let y = 0, k = 0; y < 256; ++y) {
    for (let x = 0; x < 256; ++x) {
      const a = noise(x/32, y/32, 7), b = noise(x/16, y/16, 15)
      const c = noise(x/8, y/8, 31), d = noise(x/4, y/4, 63)
      const e = noise(x/2, y/2, 127), grain = noise(x, y)
      data[k++] = 132*a + 66*b + 33*c + 16*d + 8*e
      data[k++] = 106*b + 64*c + 43*d + 27*e + 15*grain
      data[k++] = 122*c + 73*d + 39*e + 21*grain
      data[k++] = 255*grain
    }
  }
  return map(THREE, 'Jet streams and mineral grain', data, 256, 256)
}

// Keep the walking plane level. Stamp the raised lip and dark floor of each
// impact into the same relief map as the grit before taking gradients,
// including over seams.
function soilMap(THREE, place, noise, random) {
  const moon = place === 'moon', sand = place === 'rocky'
  const height = new Float32Array(65536), tone = new Float32Array(65536)
  const data = new Uint8ClampedArray(height.length * 4)
  for (let y = 0, i = 0; y < 256; ++y) {
    for (let x = 0; x < 256; ++x, ++i) {
      const coarse = noise(x/32, y/32, 7), grit = noise(x/2, y/2, 127)
      const seam = Math.abs(noise(x/8, y/8, 31) + .28*grit - .64)
      const ripple = sand ? Math.sin(tau * ((y*19 + x*3)/256 + coarse*.89 + seam*.16)) : 0
      height[i] = .58*grit + .46*seam + coarse + .39*ripple + random()*.17
      tone[i] = 97 + 55*grit + 32*random() + 14*ripple - (sand && seam < .027 ? 38 : 0)
    }
  }
  for (let j = 0; j < (moon ? 860 : 490); ++j) {
    const pit = moon && j < 125
    const x = random()*256, y = random()*256, r = 1.1 + random()**3 * (pit ? 14 : 3.7)
    const stretch = pit ? 1 : .46 + .54*random(), reach = Math.ceil(r*1.35)
    for (let dy = -reach; dy <= reach; ++dy) {
      for (let dx = -reach; dx <= reach; ++dx) {
        const u = Math.floor(x) + dx, v = Math.floor(y) + dy
        const i = (u & 255) + ((v & 255) << 8)
        const d = Math.hypot(u - x, (v - y)/stretch) / r + .08*(noise(u, v) - .5)
        if (d >= 1.3) continue
        if (pit) {
          // Low sun reaches the far wall, leaving a crescent in the lee
          // of the near rim. A broken apron of bright ejecta falls outside.
          const wall = Math.max(0, 1 - Math.abs(d - .89)*4.9)
          const bowl = Math.max(0, 1 - 1.34*d*d)
          const lee = smooth(-.61, .48, (.83*(u-x) - .55*(v-y))/r)
          const apron = Math.max(0, 1 - Math.abs(d - 1.08)*4.6) * noise(3*u, 3*v)
          height[i] += r*(.102*wall - .167*bowl) + .36*apron
          tone[i] += 68*wall + 56*apron - 37*bowl - 80*lee*(1 - smooth(.62, .87, d))
        } else {
          const mound = Math.max(0, 1 - d*d)
          height[i] += r*.49*mound
          tone[i] += 61*mound - 57*Math.max(0, 1 - 3*Math.abs(d - .94))
        }
      }
    }
  }
  for (let i = 0; i < height.length; ++i) {
    const x = i & 255, row = i - x
    const l = height[row + ((x - 1) & 255)], r = height[row + ((x + 1) & 255)]
    const a = height[(i - 256) & 65535], b = height[(i + 256) & 65535]
    data[4*i] = 128 + 79*(l-r)
    data[4*i+1] = 128 + 79*(a-b)
    data[4*i+2] = tone[i]
    data[4*i+3] = 255 - 61*Math.max(0, l+r+a+b - 4*height[i])
  }
  const texture = map(THREE, 'Surface relief and cavity mask', new Uint8Array(data.buffer), 256, 256)
  texture.anisotropy = 4
  return texture
}

// A much finer scale than the crater map. Each shard has a tilted cleavage
// plane and a dark contact edge. Alpha marks the reflective facets, so the
// glints follow the viewer and filter out with distance without any animation.
function gravelMap(THREE, random) {
  const data = new Uint8ClampedArray(256 * 256 * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 85 + 85*random()
    data[i+1] = 85 + 85*random()
    data[i+2] = 55 + 145*random()
  }
  for (let k = 0; k < 1160; ++k) {
    const x = random()*256, y = random()*256, radius = .86 + 5.4*random()**4
    const angle = random()*tau, c = Math.cos(angle), s = Math.sin(angle)
    const aspect = 1 + random()*1.7, tilt = 119*random()
    const tint = 55 + 193*random(), glint = random() < .27 ? 255 : 0
    const reach = Math.ceil(radius*1.35)
    for (let v = Math.floor(y)-reach; v <= y+reach; ++v) {
      for (let u = Math.floor(x)-reach; u <= x+reach; ++u) {
        const a = ((u-x)*c + (v-y)*s)/radius
        const b = ((v-y)*c - (u-x)*s)*aspect/radius
        const d = Math.max(Math.abs(a), Math.abs(b), .68*Math.abs(a+b), .79*Math.abs(a-b))
        if (d > 1.19) continue
        const i = ((u & 255) + ((v & 255) << 8))*4
        const bevel = 108*smooth(.47, 1., d)
        data[i] = 128 + c*tilt + (c*a - s*b)*bevel
        data[i+1] = 128 + s*tilt + (s*a + c*b)*bevel
        data[i+2] = d > .93 ? 34 : tint + 27*b
        data[i+3] = d > .85 ? 0 : glint
      }
    }
  }
  const texture = map(THREE, 'Cleaved mineral flecks', new Uint8Array(data.buffer), 256, 256)
  texture.anisotropy = 4
  return texture
}

function iceMap(THREE, random) {
  const data = new Uint8ClampedArray(2048 * 4)
  // Radii relative to the cloud tops. The dusty inner ring grades into five
  // dense families with wide empty divisions and a pair of shepherd strands.
  const arcs = [
    [1.19, 1.38, .19, .25], [1.392, 1.516, .54, .7], [1.529, 1.78, .92, .46],
    [1.786, 1.846, .85, .2], [1.897, 1.911, .14, .91], [1.942, 2.082, .79, .28],
    [2.093, 2.158, .59, .56], [2.171, 2.175, .73, .3], [2.242, 2.251, .65, .34],
  ]
  let density = 1
  for (let i = 0; i < 2048; ++i) {
    const radius = 1.1 + 1.2*(i + .5)/2048
    if (random() < .055) density = .64 + random()*.35
    for (const [inner, outer, opacity, mineral] of arcs) {
      if (radius < inner || radius > outer) continue
      const value = density*(.84 + random()*.22 + .13*Math.sin(330*radius))
      data[4*i] = 255*value
      data[4*i+1] = (246 - 52*mineral)*value
      data[4*i+2] = (248 - 124*mineral)*value
      data[4*i+3] = 255*opacity*(.58 + .42*value)
    }
  }
  return map(THREE, 'Nacre / resonant ice rings', new Uint8Array(data.buffer), 2048, 1, false)
}

const skyVertex = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    // Use the rotation of the surface layer, never its translation. Walking
    // moves the nearer ridge lines against a completely stationary planet.
    vec4 clip = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.);
    #ifdef USE_REVERSED_DEPTH_BUFFER
      clip.z = 0.;
    #else
      clip.z = clip.w;
    #endif
    gl_Position = clip;
  }
`

const skyFragment = /* glsl */ `
  uniform sampler2D weather;
  uniform float seconds;
  varying vec3 direction;

  vec3 stars(vec3 grid) {
    // A thin slice through a volume of points avoids seams at sky-box edges.
    vec3 cell = fract(floor(grid) * vec3(.1073, .1439, .1197));
    cell += dot(cell, cell.zxy + 41.5);
    vec3 key = fract((cell.xxy + cell.zyz) * cell.yxz);
    vec3 d = fract(grid) - (.22 + .56 * key);
    float px = max(length(dFdx(grid)), length(dFdy(grid)));
    float hot = pow(fract(dot(key, vec3(2.7, 6.1, 9.3))), 7.);
    float size = .002 + hot * .008;
    float area = size + .12 * px * px;
    vec3 tint = mix(vec3(.51, .72, 1.), vec3(1., .77, .51), key.y);
    return tint * (.15 + 2.5 * hot) * exp2(-dot(d, d) / area) * size / area;
  }

  #ifdef NACRE
  uniform sampler2D divisions;

  vec4 ice(float radius, float footprint) {
    if (radius < 1.1 || radius > 2.3) return vec4(0.);
    float lod = max(0., log2(max(1., footprint * 1706.67)));
    return textureLod(divisions, vec2((radius - 1.1) / 1.2, .5), lod);
  }

  vec3 belts(vec3 n, vec3 pole, vec3 east) {
    vec2 q = vec2(dot(n, east), dot(n, pole));
    // Diverging jets part around the copper oval. Turn its inner wisps
    // through a larger angle than the long trailing filaments.
    vec2 vortex = (q - vec2(.39, -.19)) * vec2(4.2, 9.3);
    float eye = dot(vortex, vortex);
    float twist = 3.6 * exp2(-1.54 * eye);
    float a = sin(twist), b = cos(twist);
    q += (mat2(b, a, -a, b) * vortex - vortex) * vec2(.238, .108);
    vec2 eddy = texture2D(weather, q * vec2(.60, 1.58) + vec2(.0011 * seconds, .17)).rg - .5;
    float lat = q.y + .037 * eddy.r + .008 * eddy.g;
    vec2 shear = vec2(.38 * q.x + .0016 * seconds * sin(29. * lat), 3.7 * lat);
    vec3 cloud = texture2D(weather, shear + .093 * eddy).rgb;
    float filament = texture2D(weather, shear * vec2(3.6, 4.1) + .22 * cloud.rg).g;
    float jet = .45 * sin(22. * lat + 3.4 * cloud.r) + .24 * sin(67. * lat)
              + .31 * (cloud.g + filament - 1.);
    vec3 gas = mix(vec3(.081, .205, .26), vec3(.67, .449, .29), smoothstep(-.42, .26, jet));
    gas = mix(gas, vec3(.98, .83, .65), smoothstep(.12, .71, jet + .62 * cloud.b - .25));
    gas += vec3(.37, .33, .24) * exp2(-9. * abs(eye - .84 + .36 * eddy.g));
    gas = mix(gas, vec3(.77, .21, .065), exp2(-2. * eye) * (.55 + .4 * cloud.r));
    gas *= .56 + .68 * cloud.r + .23 * filament;
    return mix(gas, vec3(.096, .235, .29), .68 * smoothstep(.55, 1., abs(lat)));
  }

  vec3 eclipse(vec3 ray) {
    vec2 uv = vec2(ray.x + .74 * ray.z, ray.y - .43 * ray.x + .32 * ray.z);
    vec3 nebula = texture2D(weather, uv * vec2(.48, 1.25) + .19 * ray.zy).rgb;
    float arm = exp2(-18. * abs(uv.y + .148 + .14 * (nebula.r - .5)));
    vec3 sky = vec3(.0012, .0021, .0056);
    sky += vec3(.045, .063, .12) * (.13 + arm) * nebula.g * nebula.r;
    sky += stars(ray * 143.) * (.64 + arm) + stars(ray * 53.) * 1.3;

    // Distances in equatorial radii. A close inclined orbit exposes both
    // faces of the rings. Intersect their plane independently of the disc.
    vec3 axis = normalize(vec3(-.175, .267, -1.));
    vec3 centre = axis * 4.2;
    // The last glint of the star appears through the broad ring division.
    vec3 pole = normalize(vec3(.39, .89, -.14));
    vec3 east = normalize(cross(axis, pole));
    vec3 limb = normalize(vec3(.72, .69, .05823));
    vec3 sun = normalize(axis + .244 * limb);
    float along = dot(centre, ray);
    vec3 radial = ray * along - centre;
    float rho = length(radial);
    float pixel = max(.0001, fwidth(rho));
    float nearHit = 1.e4;
    float plane = dot(ray, pole);
    float t = dot(centre, pole) / max(.001, plane);
    vec3 p = t * ray - centre;
    float ringR = length(p);
    float span = fwidth(ringR);
    if (along < 0.) return sky;
    float sunDist = length(sun - ray);
    float daybreak = exp2(-16. * sunDist);
    sky += vec3(1., .57, .21) * 1.64 * daybreak;
    if (rho < 1.52) {
      float rim = abs(rho - 1.);
      vec3 air = mix(vec3(.026, .22, .41), vec3(1.45, .52, .135),
                     smoothstep(-.18, .99, dot(radial, limb)));
      sky += air * (.69 * exp2(-188. * rim) + .10 * exp2(-21. * rim));
      sky += vec3(1., .57, .21) * (7. * exp2(-136. * sunDist)
                  + 17. * (1. - smoothstep(.004, .007, sunDist)));
      if (rho < 1. + pixel) {
        float mu = sqrt(max(0., 1. - rho * rho));
        nearHit = along - mu;
        vec3 n = normalize(radial - mu * ray);
        float noon = dot(n, sun);
        float twilight = smoothstep(-.64, .10, noon);
        float shadowT = -dot(n, pole) / dot(sun, pole);
        float shade = ice(length(n + shadowT * sun), pixel * 1.8).a * step(0., shadowT);
        vec3 light = vec3(.073, .111, .169) + vec3(.54, .38, .24) * twilight;
        vec3 surface = belts(n, pole, east) * light * (1. - .76 * shade);
        surface += air * (.24 + .65 * twilight) * exp2(-8. * mu);
        surface += vec3(1., .57, .25) * daybreak * exp2(-4. * mu) * 1.65;
        sky = mix(surface, sky, smoothstep(1. - pixel, 1. + pixel, rho));
      }
    }
    if (t < nearHit) {
      vec4 ring = ice(ringR, span);
      float shadow = length(p - sun * min(0., dot(p, sun)));
      float sunlight = smoothstep(.975, 1.037, shadow);
      vec3 frost = mix(vec3(.048, .071, .116), vec3(.65, .58, .52), sunlight);
      sky = mix(sky, ring.rgb * frost, ring.a);
    }
    return sky;
  }
  #else
  vec3 clouds(vec3 ray) {
    float h = max(0., ray.y);
    #ifdef VESPER
      vec3 sun = normalize(vec3(.53, .155, -1.));
      vec3 horizon = vec3(.60, .174, .090);
      vec3 midway = vec3(.174, .073, .155);
      vec3 high = vec3(.008, .019, .072);
      vec3 glow = vec3(1.8, .63, .15);
      vec3 under = vec3(.094, .044, .10);
      vec3 lining = vec3(.99, .27, .095);
    #else
      vec3 sun = normalize(vec3(.8, .48, -.55));
      vec3 horizon = vec3(.52, .74, .76);
      vec3 midway = vec3(.107, .391, .615);
      vec3 high = vec3(.016, .105, .32);
      vec3 glow = vec3(1.08, .97, .64);
      vec3 under = vec3(.26, .402, .53);
      vec3 lining = vec3(1.48, 1.31, 1.09);
    #endif
    float sunDist = length(ray - sun);
    float scatter = exp2(-4.3 * sunDist);
    vec3 sky = mix(high, mix(midway, horizon, exp2(-13. * h)), exp2(-2.7 * h));
    sky += glow * (scatter + 1.68 * exp2(-30. * sunDist));
    float radius = .022;
    sky += vec3(9., 6.4, 3.7) * (1. - smoothstep(radius - .0016, radius + .0016, sunDist));
    #ifdef VESPER
      // A weathered satellite catches the last sidelight above the mesas.
      vec3 axis = normalize(vec3(-.36, .322, -1.));
      vec3 limb = (ray * dot(ray, axis) - axis) / .066;
      float r = length(limb);
      float aa = max(.001, fwidth(r));
      float coverage = step(0., dot(ray, axis)) * (1. - smoothstep(1. - aa, 1. + aa, r));
      sky += stars(ray * 97.) * smoothstep(.11, .47, h) * (1. - coverage);
      if (dot(ray, axis) > 0. && r < 1. + aa) {
        vec3 n = normalize(limb - ray * sqrt(max(0., 1. - r * r)));
        vec3 maria = texture2D(weather, n.xy * .49 + n.z * .19).rgb;
        float light = smoothstep(-.08, .55, dot(n, sun));
        sky *= 1. - .16 * coverage;
        sky += vec3(.90, .615, .38) * light * (.42 + .7 * maria.g + .19 * maria.b) * coverage;
      }
    #endif
    // Two wind layers, with sheared contours and thin, sunlit lower edges.
    vec2 uv = ray.xz / (.068 + h);
    #ifdef VESPER
      uv *= vec2(.061, .19);
    #else
      uv *= vec2(.128, .16);
    #endif
    uv.x -= .0017 * seconds;
    vec3 curl = texture2D(weather, uv * .49 + .05 * ray.zy).rgb - .5;
    vec2 flow = uv + .22 * curl.rg;
    vec3 body = texture2D(weather, flow).rgb;
    float wisps = texture2D(weather, flow * 2.75 + .23 * body.gb - .0009 * seconds).g;
    float density = .57 * body.r + .19 * body.g + .24 * wisps + .25 * curl.r;
    float cover = smoothstep(.426, .67, density);
    float edge = exp2(-125. * (density - .525) * (density - .525));
    vec3 cloud = mix(under, lining, edge * (.38 + .49 * wisps));
    cloud += glow * scatter * (.49 + edge * .71);
    sky = mix(sky, cloud, cover * .84 * smoothstep(.016, .16, h));
    return sky;
  }
  #endif

  void main() {
    vec3 ray = normalize(direction);
    #ifdef NACRE
      gl_FragColor = vec4(eclipse(ray), 1.);
    #else
      gl_FragColor = vec4(clouds(ray), 1.);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const centreZ = -37.5
const clearance = (x, z) => Math.max(Math.abs(x) - 115, Math.abs(z - centreZ) - 137.5)

// A single continuous landform. Sample tightly around the landing plain,
// then grow the spacing towards the watershed about six kilometres away.
// The first ring circumscribes all four corners of the walkable rectangle.
function landscape(THREE, place, noise) {
  const sides = place === 'atmosphere' ? 320 : 384, rows = 73, angle = tau / sides
  const position = new Float32Array((1 + sides*(rows+1))*3)
  const index = new Uint16Array(sides*(2*rows + 1)*3)
  const extent = new Float32Array(sides), distance = new Float32Array(rows + 1)
  const dx = new Float64Array(sides), dz = new Float64Array(sides)
  const ridge = (r, centre, width) => Math.max(0, 1 - Math.abs(r - centre)/width)
  for (let j = 0; j <= rows; ++j) distance[j] = 46 * Math.expm1(j * .069)
  position[2] = centreZ
  let cursor = 0
  for (let i = 0; i < sides; ++i) {
    const u = dx[i] = Math.sin(i*angle), v = dz[i] = -Math.cos(i*angle)
    extent[i] = 1 / Math.max(Math.abs(u)/123, Math.abs(v)/145)
    const shoulder = noise(u*4.7, v*4.7)
    const peaks = noise(u*14.6, v*14.6)
    const horizon = 3950 + 1300*shoulder + 580*peaks
    const shelf = 845 + 476*noise(8*u, 8*v)
    // Lower saddles below the giant and in the direction of the setting sun.
    const gap = v < 0 ? smooth(.04, .295, Math.abs(u - (place === 'moon' ? -.16 : .464))) : 1
    for (let j = 0; j <= rows; ++j) {
      const d = distance[j], r = extent[i] + d
      const x = u*r, z = centreZ + v*r
      const broad = noise(x*.0014, z*.0014), joint = noise(x*.0046, z*.0046)
      const fine = noise(x*.018, z*.018), scree = noise(x*.078, z*.078)
      const fold = 1 - Math.abs(2*joint - 1)
      const divide = ridge(r, horizon + 645*(broad-.5), 1970)
      const hills = ridge(r, shelf + 215*(joint-.5), 575)
      const ledge = ridge(r, 385 + 67*peaks, 210)
      const crest = .18 + .34*shoulder + .31*peaks + .32*broad + .21*fold + .11*fine
      let h
      if (place === 'rocky') {
        h = (1090*divide*crest + 145*hills*(crest + .22*joint)) * (.33 + .67*gap)
        h += ledge*(16*joint + 9*fine) + 7.3*(fine-.39) + 2.9*(scree-.44)
      } else if (place === 'moon') {
        h = (1120*divide*crest + 182*hills*(crest + .29*fold)) * (.36 + .64*gap)
        h += (7 + 25*ledge)*fold + 12*(fine-.48) + 4*(scree-.5)
        // A young bowl interrupts the older rolling ejecta north of camp.
        const bowl = Math.hypot(x - 96, z + 357)/126
        h += 15*ridge(bowl, .96, .25) - 42*Math.max(0, 1 - 1.18*bowl*bowl)
      } else {
        const pass = v < 0 ? .56 + .44*smooth(.04, .56, Math.abs(u + .09)) : 1
        h = 1670*divide*crest*pass + 219*hills*(.34 + .82*crest)
        h += ledge*(56*joint + 29*fine - 21) - 7.4 + 9*(fine-.43) + 3*scree
        h += 27*smooth(.42, .94, Math.abs(u))*smooth(6, 112, d)*broad
      }
      const a = j*sides + 1 + i, b = j*sides + 1 + (i+1) % sides
      position[3*a] = x
      position[3*a+1] = j === 0 ? 0 : h * smooth(0, 77, d)
      position[3*a+2] = z
      if (j === 0) {
        index[cursor++] = 0; index[cursor++] = b; index[cursor++] = a
      } else {
        index[cursor++] = a-sides; index[cursor++] = b-sides; index[cursor++] = a
        index[cursor++] = b-sides; index[cursor++] = b; index[cursor++] = a
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.computeVertexNormals()

  // Interpolate the actual triangles so small stones sit flush on the slope.
  const invDet = 1 / Math.sin(angle)
  function elevation(x, z) {
    z -= centreZ
    const i = Math.floor((Math.atan2(x, -z) + tau) / angle) % sides
    const k = (i + 1) % sides
    const left = (x*dz[k] - z*dx[k]) * invDet
    const right = (z*dx[i] - x*dz[i]) * invDet
    if (left/extent[i] + right/extent[k] <= 1) return 0
    let lo = 0, hi = rows
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1, d = distance[mid]
      if (left/(extent[i]+d) + right/(extent[k]+d) > 1) lo = mid
      else hi = mid
    }
    const l = extent[i] + distance[hi], r = extent[k] + distance[hi]
    if (left/l + right/r > 1) return 0
    const span = distance[hi] - distance[lo]
    const a = lo*sides + 1 + i, b = lo*sides + 1 + k
    const hB = position[3*b+1], hC = position[3*(a+sides)+1]
    if (left/l + right/(r-span) <= 1) {
      const u = right/(r-span), v = (left - (1-u)*(l-span))/span
      return position[3*a+1]*(1-u-v) + u*hB + v*hC
    }
    const u = left/l, v = (right - (1-u)*(r-span))/span
    return hB*(1-u-v) + u*hC + v*position[3*(b+sides)+1]
  }

  // Trace the static sunward horizon once per vertex. The far side of a
  // crater or valley can be in shadow even on a sun-facing slope.
  const sun = new Uint8Array(position.length / 3).fill(255)
  const angleOfLight = place === 'moon' ? .249 : .494
  for (let i = sides+1; i < sun.length; ++i) {
    const x = position[i*3], y = position[i*3+1], z = position[i*3+2]
    const step = Math.max(6, Math.hypot(x, z) * .032)
    let grade = 0
    for (let m = step; m < 2200 && grade < angleOfLight + .064; m *= 1.73) {
      grade = Math.max(grade, (elevation(x + m*.824, z - m*.566) - y)/m)
    }
    sun[i] = 255 - 220*smooth(angleOfLight - .095, angleOfLight + .064, grade)
  }
  geometry.setAttribute('sunAccess', new THREE.BufferAttribute(sun, 1, true))
  return { geometry, elevation }
}

const terrainVertex = /* glsl */ `
  #ifdef LANDING_PLAIN
    #include <common>
    #include <shadowmap_pars_vertex>
    attribute float sunAccess;
    varying float visibleSun;
  #endif
  #ifdef STONE
    varying float stoneGrade;
  #endif
  varying vec3 surfacePoint, slope, toEye;
  void main() {
    vec3 p = position;
    vec3 n = normal;
    #ifdef STONE
      stoneGrade = 1.;
    #endif
    #if defined(STONE) && defined(USE_INSTANCING)
      // Break the common silhouette with a different split and bevel on
      // each stone, while moving shared corners by exactly the same amount.
      float seed = dot(instanceMatrix[3].xz, vec2(7.31, 5.19));
      p *= .95 + .15 * sin(dot(p, vec3(7.2, 5.1, 4.7)) + seed);
      p.xz += vec2(.16, -.07) * p.y;
      p.y = min(.73 + .09 * sin(seed + 3. * p.z), p.y);
      stoneGrade = (.97 + .32 * sin(3.41 * seed)) * (.43 + .57 * smoothstep(-.2, .41, p.y));
      mat3 m = mat3(instanceMatrix);
      n = m * (n / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
      p = (instanceMatrix * vec4(p, 1.)).xyz;
    #endif
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    surfacePoint = p;
    slope = normalize(n);
    toEye = -eye.xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * eye;
    #ifdef LANDING_PLAIN
      visibleSun = sunAccess;
      vec3 transformedNormal = normalMatrix * n;
      vec4 worldPosition = modelMatrix * vec4(p, 1.);
      vec4 mvPosition = eye;
      #include <shadowmap_vertex>
    #endif
  }
`

const terrainFragment = /* glsl */ `
  varying vec3 surfacePoint, slope, toEye;
  #ifdef LANDING_PLAIN
    #include <common>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    uniform float settled;
    varying float visibleSun;

    float hullShadow() {
      // The stage re-frames its orthographic shadow camera for the landing
      // pass. Fade at all six limits, including the far end of reversed Z.
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vec3 uvz = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
        vec3 edge = min(uvz, 1. - uvz);
        float coverage = smoothstep(.003, .071, min(edge.z, min(edge.x, edge.y)));
        return mix(1., getShadowMask(), coverage);
      #else
        return getShadowMask();
      #endif
    }

    vec3 landingLights(vec3 n, float range) {
      vec3 lamps = vec3(0.);
      #if NUM_SPOT_LIGHTS > 0
        // Keep the existing helmet and ship cones local to their pools.
        if (range < 26. || (abs(surfacePoint.x) < 35. && abs(surfacePoint.z) < 65.)) {
          vec3 point = -(mat3(viewMatrix) * toEye);
          vec3 normalVS = mat3(viewMatrix) * n;
          for (int j = 0; j < NUM_SPOT_LIGHTS; ++j) {
            SpotLight spot = spotLights[j];
            vec3 delta = spot.position - point;
            if (spot.distance > 0. && dot(delta, delta) > spot.distance * spot.distance) continue;
            IncidentLight beam;
            getSpotLightInfo(spot, point, beam);
            lamps += beam.color * max(0., dot(normalVS, beam.direction));
          }
        }
      #endif
      return .27 * lamps;
    }
  #endif
  #ifdef STONE
    varying float stoneGrade;
  #endif
  #ifndef ESTUARY
    uniform sampler2D gravel, contacts;
  #endif
  uniform sampler2D weather, regolith, shade;
  uniform float seconds;
  #ifdef NACRE
    const vec3 key = vec3(.822, .242, -.515);
  #else
    const vec3 key = vec3(.737, .442, -.507);
  #endif

  // A single planar projection turns into long streaks on nearly vertical
  // slopes. Blend the other two projections where the cliff leaves the plain.
  vec3 mineralField(vec3 p, vec3 weight) {
    vec3 bed = texture2D(weather, p.xz).rgb;
    vec3 dx = dFdx(p), dy = dFdy(p);
    if (weight.y > .999) return bed;
    return weight.y * bed +
           weight.x * textureGrad(weather, p.zy, dx.zy, dy.zy).rgb +
           weight.z * textureGrad(weather, p.xy, dx.xy, dy.xy).rgb;
  }

  #ifdef ESTUARY
  vec3 tide(vec2 p, vec3 eye, float depth) {
    vec2 drift = vec2(.008, -.002) * seconds;
    vec2 wave = texture2D(weather, p * vec2(.032, .154) - drift).rg - .5;
    vec2 ripple = texture2D(weather, p * vec2(.104, .39) + drift * 1.4).bg - .5;
    vec2 slopeXZ = .17 * wave + .10 * ripple;
    vec3 n = normalize(vec3(slopeXZ.x, 1., slopeXZ.y));
    vec3 mirror = reflect(-eye, n);
    float bough = texture2D(weather, .68 * mirror.xz + .13 * wave).r;
    float ridge = .045 + .17 * bough;
    vec3 bank = mix(vec3(.035, .084, .083), vec3(.19, .32, .38), bough);
    vec3 sky = mix(vec3(.56, .74, .79), vec3(.068, .25, .42), smoothstep(.10, .68, mirror.y));
    vec3 reflection = mix(bank, sky, smoothstep(ridge - .027, ridge + .027, mirror.y));
    float facing = clamp(dot(eye, n), 0., 1.);
    float sun = clamp(dot(mirror, key), 0., 1.);
    vec3 bed = mix(vec3(.026, .088, .078), vec3(.009, .179, .199), depth);
    return mix(bed, reflection, .21 + .76 * pow(1. - facing, 4.)) +
           vec3(1., .93, .71) * (.24 * pow(sun, 78.) + 2.3 * pow(sun, 740.));
  }
  #endif

  vec3 rock(vec3 eye, float range) {
    vec3 p = surfacePoint;
    vec3 face = normalize(cross(dFdx(p), dFdy(p)));
    #ifdef STONE
      vec3 n = normalize(mix(slope, face, .77));
      float cliff = 1.;
    #else
      vec3 n = normalize(mix(slope, face, .31));
      float cliff = 1. - smoothstep(.46, .92, n.y);
    #endif
    vec3 weight = n * n;
    weight *= weight;
    weight /= dot(weight, vec3(1.));
    vec3 broad = mineralField(p * .00139, weight);
    vec3 soil = mineralField(.018 * p + .12 * broad.rbg, weight);
    vec2 q = p.xz;
    vec4 dust = texture2D(weather, .243 * q);
    mat2 turn = mat2(.8, .6, -.6, .8);
    vec4 chips = texture2D(regolith, q * .109 + .113 * soil.rg);
    vec4 crust = texture2D(regolith, turn * q * .049 + .081 * soil.br);
    float patchMix = smoothstep(.26, .73, soil.g);
    vec2 slopeXZ = mix((crust.rg - .5) * turn, chips.rg - .5, .31 + .58 * patchMix);
    float grain = (.49 + .58 * chips.b + .39 * crust.b) * (.5 + .5 * chips.a);
    grain *= .74 + .24 * dust.g + .28 * dust.a;
    float sparkle = 0.;
    #ifndef ESTUARY
      vec2 uv = turn * q * .647 + .13 * soil.gb;
      vec2 dx = dFdx(uv), dy = dFdy(uv);
      float detail = 1. - smoothstep(14., 42., range);
      if (detail > 0.) {
        vec4 grit = textureGrad(gravel, uv, dx, dy);
        vec2 facet = (grit.rg - .5) * turn;
        vec3 flake = normalize(n + vec3(facet.x, -.19, facet.y) * 2.3);
        float glint = max(0., dot(reflect(-key, flake), eye));
        sparkle = detail * weight.y * smoothstep(.19, .87, grit.a) * pow(glint, 21.);
        grain *= 1. + detail * (1.16 * grit.b - .57);
        slopeXZ += (.74 * detail) * facet;
      }
    #endif
    #if defined(VESPER) && defined(LANDING_PLAIN)
      // The ripples run across the wind. Longer, moving streaks of pale
      // fines skim over their crests in the direction of the airborne dust.
      vec2 flow = vec2(.017 * q.x, .134 * q.y + .19 * soil.r);
      vec2 sandWave = texture2D(weather, flow).rg;
      float phase = 17.3 * q.x + 3.7 * q.y + 8. * sandWave.r + 13. * soil.b;
      float crests = (1. - smoothstep(.67, 2.87, fwidth(phase))) *
                     smoothstep(.31, .71, sandWave.g + .32 * (soil.r - .5));
      float ripple = sin(phase) + .39 * sin(2. * phase + 1.3);
      slopeXZ += vec2(.18, .036) * crests * ripple;
      float scour = texture2D(weather, flow * vec2(.51, 1.85) - vec2(.054 * seconds, 0.)).g;
      float spindrift = smoothstep(.5, .81, scour) * smoothstep(.28, .69, sandWave.r);
      grain *= 1. + weight.y * (.39 * (sandWave.g - .5) + .11 * crests * ripple + .23 * spindrift);
    #endif
    n = normalize(n + vec3(slopeXZ.x, .0, slopeXZ.y) * (1.27 * weight.y));
    grain = mix(.69 + .58 * soil.b, grain, weight.y);
    float occlusion = 1.;
    #ifdef STONE
      grain *= stoneGrade;
    #else
      float fade = 1. - smoothstep(230., 255., max(abs(p.x), abs(p.z)));
      occlusion = mix(1., texture2D(shade, p.xz / 512. + .5).r, fade);
      #ifndef ESTUARY
        vec2 local = (q + vec2(0., 86.)) / 96.;
        float closeShade = texture2D(contacts, local + .5).r;
        occlusion *= mix(closeShade, 1., smoothstep(.46, .5, max(abs(local.x), abs(local.y))));
      #endif
    #endif
    float mineral = .55 * broad.r + .35 * soil.r + .26 * soil.g;
    float light = max(0., dot(n, key));
    float backlight = pow(max(0., dot(-eye, key)), 5.);
    vec3 albedo, direct, fill, mist;
    float haze;
    #ifdef NACRE
      float rays = smoothstep(.41, .84, mineral + .28 * (broad.g - .5));
      albedo = mix(vec3(.102, .106, .127), vec3(.44, .464, .48), rays);
      albedo *= mix(1., .46 + .29 * soil.b, cliff);
      // Bluish planetshine in the bowls, warm raking light on the rims.
      albedo *= 1. + weight.y * (.31 * chips.a * crust.a - .16);
      direct = vec3(1.14, .94, .82);
      fill = vec3(.103, .156, .271);
      mist = mix(vec3(.035, .065, .117), vec3(.11, .153, .224), broad.g);
      haze = .31 * smoothstep(195., 4400., range);
    #elif defined(VESPER)
      float sand = smoothstep(.34, .78, mineral + .12 * (soil.b - .5));
      vec3 clay = mix(vec3(.227, .091, .064), vec3(.636, .309, .136), sand);
      vec3 oxide = mix(vec3(.129, .044, .037), vec3(.42, .16, .086), broad.r);
      // Irregular beds of iron and pale ash, interrupted by vertical joints.
      float fold = dot(p, vec3(.00061, .009, -.00042)) + .31 * broad.r + .026 * soil.r;
      vec3 layers = texture2D(weather, vec2(.0015 * (p.x + .67 * p.z), fold)).rgb;
      float seam = 1. - smoothstep(.026, .107, abs(layers.g + .18 * (soil.g - .5) - .35));
      float joint = smoothstep(.61, .83, soil.g + .36 * (soil.b - .5));
      oxide *= .58 + .56 * layers.r + .31 * soil.g - .24 * joint - .21 * seam;
      oxide += vec3(.171, .084, .051) * smoothstep(.51, .81, layers.r + .23 * (layers.b - .5));
      albedo = mix(clay, oxide, max(cliff, .83 * smoothstep(9., 49., p.y)));
      direct = vec3(1.18, .679, .353);
      fill = vec3(.178, .192, .354);
      float sundown = max(0., dot(-eye, normalize(vec3(.53, .155, -1.))));
      float lowDust = smoothstep(65., 430., range) * exp2(-.016 * max(0., p.y));
      mist = mix(vec3(.263, .095, .14), vec3(.61, .231, .115), backlight);
      mist += vec3(.48, .182, .077) * pow(sundown, 21.) + vec3(.11, .043, .021) * lowDust;
      haze = 1. - exp2(-.00073 * range - lowDust * (.18 + .35 * broad.g));
      haze *= .99 - .23 * smoothstep(190., 1200., p.y);
    #else
      float moss = smoothstep(.28, .70, .47 * soil.g + .42 * broad.r + .19 * dust.r);
      vec3 meadow = mix(vec3(.049, .107, .046), vec3(.292, .42, .121), moss);
      vec3 slate = mix(vec3(.117, .118, .102), vec3(.308, .291, .245), mineral);
      albedo = mix(meadow, slate, max(cliff, smoothstep(360., 730., p.y)));
      float snow = smoothstep(780., 1230., p.y + 477. * (broad.r - .51)) * smoothstep(.42, .92, n.y);
      albedo = mix(albedo, vec3(.83, .89, .94), snow);
      direct = vec3(1.41, 1.22, .87);
      fill = vec3(.31, .405, .53);
      mist = mix(vec3(.251, .478, .574), vec3(.567, .74, .743), backlight);
      haze = 1. - exp2(-.00055 * range - .24 * smoothstep(310., 1670., range));
      haze *= 1. - .28 * smoothstep(410., 1500., p.y);
    #endif
    #ifdef LANDING_PLAIN
      light *= visibleSun;
      // The stage owns a ship-sized shadow frustum. Read the existing moving
      // silhouette during descent and let the broad contact darken on landing.
      if (abs(p.x) < 63. && abs(p.z) < 78.) {
        light *= hullShadow();
        float keel = length(p.xz / vec2(14., 47.));
        float wing = length((p.xz - vec2(0., 21.)) / vec2(28., 24.));
        occlusion *= 1. - .46 * settled * (1. - smoothstep(.12, 1., min(keel, wing)));
      }
    #endif
    vec3 illumination = direct * light + fill * (.68 + .32 * n.y);
    #ifdef LANDING_PLAIN
      illumination += landingLights(n, range);
    #endif
    vec3 colour = albedo * grain * illumination;
    #ifdef NACRE
      colour += vec3(1.35, 1.56, 1.87) * sparkle * light;
    #elif defined(VESPER)
      colour += vec3(.62, .43, .28) * sparkle * light;
    #endif
    #if defined(ESTUARY) && !defined(STONE)
      // A shallow tidal channel off the path to the survey site. It remains
      // flush with the walking plane, then joins the open water beyond it.
      float channel = abs(p.x + 23. + 8. * sin(.091 * p.z) + 15. * (broad.r - .5));
      float edge = channel - 5. + (soil.r - .5) * 12. + 1.4 * (dust.r - .5);
      float wet = (1. - smoothstep(-.33, .45, edge)) * smoothstep(49., 63., -p.z);
      wet = max(wet, (1. - smoothstep(-.36, -.16, p.y)));
      wet *= 1. - smoothstep(.04, .28, p.y);
      colour *= 1. - .33 * (1. - smoothstep(.0, 2.6, edge)) * smoothstep(47., 62., -p.z);
      colour = mix(colour, tide(p.xz, eye, .22), wet);
      colour += vec3(.124, .177, .129) * (4. * wet * (1. - wet)) * dust.b;
    #endif
    return mix(colour * occlusion, mist, haze);
  }

  void main() {
    float range = max(.001, length(toEye));
    vec3 eye = toEye / range;
    #ifdef OPEN_WATER
      vec3 colour = tide(surfacePoint.xz, eye, 1.);
      colour = mix(colour, vec3(.29, .53, .61), 1. - exp2(-.00053 * range));
    #else
      vec3 colour = rock(eye, range);
    #endif
    gl_FragColor = vec4(colour, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Keep fine contact shadows around the excursion route, with a coarser
// coverage map for the outer slopes. Neither costs another shadow pass.
function contactShade(THREE, place, near = false) {
  const size = near ? 1024 : 512, scale = near ? size/96 : 1
  const data = new Uint8Array(size*size).fill(255)
  function oval(x, z, a, b, cx, cz, depth) {
    const x0 = x*scale + (size-1)*.5
    const z0 = (z + (near ? 86 : 0))*scale + (size-1)*.5
    a = Math.max(.95, a*scale)
    b = Math.max(.95, b*scale)
    const radius = Math.max(a, b)
    for (let j = Math.max(0, Math.floor(z0-radius)); j <= Math.min(size-1, z0+radius); ++j) {
      for (let i = Math.max(0, Math.floor(x0-radius)); i <= Math.min(size-1, x0+radius); ++i) {
        const u = ((i-x0)*cx + (j-z0)*cz)/a, v = ((j-z0)*cx - (i-x0)*cz)/b
        const amount = depth*(1 - smooth(.09, 1, u*u + v*v))
        data[size*j+i] = Math.min(data[size*j+i], 255*(1 - amount))
      }
    }
  }
  return {
    texture: map(THREE, near ? 'Gravel shadows' : 'Landing plain / contact shade', data, size, size, false),
    cast(x, z, radius, height) {
      const length = height * (place === 'moon' ? 1.67 : .94)
      const strength = Math.min(1, radius*scale)
      oval(x - .824*length, z + .566*length, radius + length, radius, -.824, .566, .59*strength)
      oval(x, z, radius*1.25, radius*1.13, 1, 0, .67*strength)
    },
  }
}

function stones(THREE, material, random, elevation, shade, place) {
  const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), material, 512)
  const pose = new THREE.Object3D()
  let used = 0
  for (let i = 0; i < 88; ++i) {
    const angle = random()*tau, u = Math.sin(angle), v = Math.cos(angle)
    const distance = 1/Math.max(Math.abs(u)/126, Math.abs(v)/149) + 5 + 173*random()**2
    const cx = u*distance, cz = centreZ + v*distance
    const size = 1.3 + 6.2*random()**2
    // A leading block, its fractured neighbours, then a tapering talus fan.
    for (let j = 0; j < 6 && used < 512; ++j) {
      const r = size * (j === 0 ? 1 : .113 + .58*random()**2)
      const x = cx + (random() - .5)*j*size*1.6, z = cz + (random() - .5)*j*size*1.6
      if (clearance(x, z) < 2.4*r + 1) continue
      const y = elevation(x, z)
      if (place === 'atmosphere' && y < -r*.48) continue
      const h = r*(.41 + .92*random())
      pose.position.set(x, y - .09*h, z)
      pose.rotation.set((random() - .5)*.6, random()*tau, (random() - .5)*.48)
      pose.scale.set(r, h, r*(.54 + .48*random()))
      pose.updateMatrix()
      mesh.setMatrixAt(used++, pose.matrix)
      shade.cast(x, z, r*1.28, h*.72)
    }
  }
  mesh.count = used
  return mesh
}

// Leave the lift, strobes and entire station footprint bare. On Vesper the
// armoured cable bows out by up to 1.16 m between the four survey stops.
const cable = [[0,-46.45], [-8.1,-69], [-18,-108], [29,-121], [0,-46.45]]
function onRoute(x, z, margin, moon) {
  const ax = Math.abs(x)
  if (ax < 26 + margin && z > -46 - margin && z < 48 + margin) return true
  if (ax < 2.3 + margin && z > -53 - margin && z <= -46) return true
  if (moon) {
    if (ax < 25 + margin && z < -63 + margin && z > -124 - margin) return true
    return ax < 3.6 + margin && z <= -52.5 + margin && z > -64
  }
  if (x > -17 - margin && x < -7 + margin && z > -74 - margin && z < -66 + margin) return true
  if (x > -33 - margin && x < -12 + margin && z > -128 - margin && z < -106 + margin) return true
  if (x > 23 - margin && x < 35 + margin && z > -132 - margin && z < -119 + margin) return true
  for (let j = 1; j < cable.length; ++j) {
    const [a, b] = cable[j-1], dx = cable[j][0] - a, dz = cable[j][1] - b
    const u = x - a, v = z - b, t = clamp((u*dx + v*dz)/(dx*dx + dz*dz), 0, 1)
    if ((u - dx*t)**2 + (v - dz*t)**2 < (1.72 + margin)**2) return true
  }
  return false
}

// Low, partially buried chips, all in a single draw. Concentrate the
// smallest fans at eye-level landmarks. Longer drifts of scree lead out of
// the landing zone and into the larger boulders beyond the walking area.
function scatter(THREE, material, random, shade, contacts, moon) {
  const limit = 1600
  const geometry = new THREE.IcosahedronGeometry(1, 0)
  // The stones only turn about Y. Omit the eight permanently buried
  // triangles per instance and spend those vertices on the distant skyline.
  const p = geometry.attributes.position, crown = []
  for (let i = 0; i < p.count; i += 3) {
    if (Math.max(p.getY(i), p.getY(i+1), p.getY(i+2)) > 0) crown.push(i, i+1, i+2)
  }
  geometry.setIndex(crown)
  const mesh = new THREE.InstancedMesh(geometry, material, limit)
  const pose = new THREE.Object3D()
  let used = 0
  function fan(cx, cz, size, count) {
    const bearing = moon ? tau * random() : (random() - .5)*.81
    const c = Math.cos(bearing), s = Math.sin(bearing)
    for (let j = 0; j < count && used < limit; ++j) {
      const r = j ? size * (.16 + .63*random()**2) : size
      const along = j * size * (1 + random()), across = (random() - .5)*size*j
      const x = cx + c*along - s*across, z = cz + s*along + c*across
      if (onRoute(x, z, 1.4*r, moon) || clearance(x, z) > 3) continue
      const h = Math.min(.235, r*(.39 + .54*random()))
      pose.position.set(x, -.075*h, z)
      pose.rotation.set(0, random()*tau, 0)
      pose.scale.set(r, h, r*(.51 + .46*random()))
      pose.updateMatrix()
      mesh.setMatrixAt(used++, pose.matrix)
      if (Math.abs(x) < 44 && Math.abs(z + 86) < 44) contacts.cast(x, z, r, .69*h)
      else if (r > .17) shade.cast(x, z, r, .69*h)
    }
  }
  const shoulders = moon
    ? [[-2.82,-51.2,.126], [3.57,-51.86,.21], [-4.8,-54.7,.33], [5.65,-57.1,.29],
       [-8.2,-58,.17], [10.1,-61.7,.31], [-16.3,-60.4,.4]]
    : [[-4.43,-52.1,.18], [4.91,-52.9,.155], [-.075,-53.2,.106], [1.14,-58.4,.27],
       [-6.4,-55.7,.29], [-1.1,-62.9,.18], [11,-65.8,.33], [-12.3,-63.2,.32]]
  for (const [x,z,r] of shoulders) fan(x, z, r, 11)
  for (let i = 0; i < 215 && used < limit; ++i) {
    const near = i % 2 === 0
    const x = (random() - .5) * (near ? 82 : 226)
    const z = near ? -49 - random()*82 : 97 - random()*269
    const r = .085 + (near ? .25 : .46) * random()**1.65
    fan(x, z, r, 4 + Math.floor(random()*10))
  }
  mesh.count = used
  return mesh
}

// Sweep irregular, tapered sections into a single indexed mesh. Keeping the
// same radial joints through consecutive shelves gives each cliff long splits
// through its beds of sandstone and a broken, resistant cap.
function formations(THREE, random) {
  const positions = [], indices = [], pigments = []
  function column(x, y, z, width, height, depth, profile, sides, pigment) {
    const start = positions.length / 3, bearing = random()*tau
    const lean = (random() - .5)*.38
    for (let i = 0; i < sides; ++i) {
      const a = bearing + (i + .2*random()) * tau / sides
      const r = .86 + random()*.22
      const rx = Math.sin(a)*r, rz = -Math.cos(a)*r
      const rise = .969 + random()*.061
      for (let j = 0; j < profile.length; ++j) {
        const [h, radius] = profile[j], f = radius*(.955 + .09*random())
        positions.push(x + width*(rx*f + lean*h), y + height*h*rise, z + depth*rz*f)
        pigments.push(pigment)
        if (j === 0) continue
        const lo = start + i*profile.length + j - 1
        const hi = start + ((i+1) % sides)*profile.length + j - 1
        indices.push(lo, lo+1, hi, hi, lo+1, hi+1)
      }
    }
    const top = positions.length / 3
    positions.push(x + lean*width, y + height, z)
    pigments.push(pigment)
    for (let i = 0; i < sides; ++i) {
      const a = start + (i+1)*profile.length - 1
      const b = start + ((i+1)%sides + 1)*profile.length - 1
      indices.push(top, b, a)
    }
  }
  function finish() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('pigment', new THREE.Float32BufferAttribute(pigments, 1))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  return { column, finish }
}

function buttes(THREE, random, elevation) {
  const cliffs = formations(THREE, random)
  const profile = [[0, 1.58], [.22, 1.07], [.32, 1], [.35, .84], [.74, .7],
    [.78, .58], [.86, .59], [.89, .73], [.97, .68], [1, .59]]
  // The eastern notch opens directly onto the sunset from the lift.
  const groups = [
    [-258, -509, 90, 113], [-157, -399, 27, 67], [-119, -424, 15, 44],
    [46, -703, 91, 61], [121, -661, 30, 43], [321, -441, 55, 102],
    [369, -398, 48, 76], [422, -76, 64, 86], [397, 28, 21, 57],
    [236, 338, 75, 93], [-77, 548, 59, 51], [-179, 405, 38, 65],
    [-362, 186, 82, 85], [-408, -109, 62, 112], [-397, -183, 21, 77],
  ]
  for (const [x, z, size, h] of groups) {
    for (let j = 0; j < 5; ++j) {
      const angle = j * 2.4 + random()*.4
      const cx = x + (j ? size*Math.cos(angle) : 0), cz = z + (j ? .77*size*Math.sin(angle) : 0)
      const width = j ? size*(.21 + .3*random()) : size
      const height = h*(j ? .27 + random()*.6 : 1)
      const footing = elevation(cx, cz) - .29*width - 6
      cliffs.column(cx, footing, cz, width, height + .29*width + 6, width*.78, profile, 11, 0)
    }
  }
  return cliffs.finish()
}

const treeVertex = /* glsl */ `
  attribute float pigment;
  varying vec3 colour;
  uniform float seconds;
  void main() {
    vec3 p = (instanceMatrix * vec4(position, 1.)).xyz;
    float phase = .19 * p.x + .083 * p.z;
    p.x += position.y * position.y * (.21 * sin(1.74 * seconds + phase) +
                                       .11 * sin(3.1 * seconds + 2. * phase));
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    vec3 n = normalize(mat3(instanceMatrix) * normal);
    vec3 leaf = mix(vec3(.014, .052, .038), vec3(.203, .323, .083), pigment);
    float sun = max(0., dot(n, vec3(.737, .442, -.507)));
    leaf *= .55 + .83 * sun + .17 * sin(phase);
    colour = mix(leaf, vec3(.251, .478, .574), 1. - exp2(-.00067 * length(eye.xyz)));
    gl_Position = projectionMatrix * eye;
  }
`

const treeFragment = /* glsl */ `
  varying vec3 colour;
  void main() {
    gl_FragColor = vec4(colour, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function grove(THREE, material, random, elevation, shade) {
  const pine = formations(THREE, random)
  const crown = [[0, .35], [.16, 1], [.53, .86], [1, .22]]
  pine.column(0, -.18, 0, .048, 1.08, .048, [[0, 1.36], [1, .32]], 5, .01)
  pine.column(-.061, .39, .013, .29, .31, .247, crown, 7, .36)
  pine.column(.073, .55, -.028, .271, .32, .225, crown, 8, .60)
  pine.column(0, .74, 0, .21, .29, .17, crown, 7, .86)
  const mesh = new THREE.InstancedMesh(pine.finish(), material, 296)
  const pose = new THREE.Object3D()
  let used = 0
  for (let i = 0; i < 135 && used < 296; ++i) {
    const angle = random()*tau, distance = 160 + 525*random()**2
    const cx = Math.cos(angle)*distance, cz = centreZ + Math.sin(angle)*distance
    for (let j = 0; j < 9 && used < 296; ++j) {
      const x = cx + 59*(random() - .5), z = cz + 58*(random() - .5)
      if (clearance(x, z) < 15) continue
      const y = elevation(x, z)
      if (y < .04 || y > 95) continue
      const h = 5 + 14*random()**1.5, w = h*(.69 + .62*random())
      pose.position.set(x, y, z)
      pose.rotation.set(.086*random(), random()*tau, -.13*random())
      pose.scale.set(w, h, w)
      pose.updateMatrix()
      mesh.setMatrixAt(used++, pose.matrix)
      shade.cast(x, z, w*.33, h*.74)
    }
  }
  mesh.count = used
  return mesh
}

const driftVertex = /* glsl */ `
  uniform float seconds, nearGround;
  attribute vec4 current;
  varying vec2 uvFlow, ground;
  varying float strength;
  void main() {
    float phase = fract(current.x + seconds * (.014 + .009 * current.w));
    vec2 right = vec2(modelViewMatrix[0].x, modelViewMatrix[2].x);
    right /= max(.001, length(right));
    vec2 cell = vec2(480. * (phase - .5), current.y);
    ground = cell + right * position.x * current.z;
    #ifdef VESPER
      float gust = .84 + .16 * sin(.77 * seconds + .14 * current.y);
      float height = position.y * (.57 + current.w * 2.72) * gust + .019;
    #else
      float height = position.y * (.8 + current.w * 2.7) + .05;
    #endif
    vec4 eye = modelViewMatrix * vec4(ground.x, height, ground.y, 1.);
    uvFlow = position.xy;
    strength = nearGround * smoothstep(1., 19., length(eye.xyz)) * smoothstep(0., .13, min(phase, 1. - phase));
    gl_Position = projectionMatrix * eye;
  }
`

const driftFragment = /* glsl */ `
  uniform sampler2D weather;
  uniform float seconds;
  varying vec2 uvFlow, ground;
  varying float strength;
  void main() {
    vec2 q = vec2(ground.x * .009 - seconds * .048, ground.y * .018 + uvFlow.y * .26);
    vec2 knot = texture2D(weather, q).rg;
    float fine = texture2D(weather, q * 1.79 + .14 * knot + vec2(-.041 * seconds, .21)).g;
    float veil = smoothstep(.26, .79, .43 * knot.x + .2 * knot.y + .37 * fine);
    float edge = (1. - smoothstep(.28, 1., abs(uvFlow.x))) * (1. - smoothstep(.0, .89, uvFlow.y));
    float ship = smoothstep(.9, 1.42, length(ground / vec2(24., 49.)));
    #ifdef VESPER
      vec2 trail = vec2(.0067 * ground.x - seconds * .064, .013 * ground.y + .96 * uvFlow.y);
      float stream = texture2D(weather, trail + .047 * knot).g;
      float threads = smoothstep(.46, .74, stream) * (1. - smoothstep(.04, .38, uvFlow.y));
      vec3 tint = mix(vec3(.39, .142, .076), vec3(1.16, .541, .198), .76 * fine + .24 * threads);
      float density = (.236 * veil + .29 * threads) * smoothstep(.0, .065, uvFlow.y);
    #else
      vec3 tint = vec3(.53, .763, .792);
      float density = .21 * veil * smoothstep(.0, .15, uvFlow.y);
    #endif
    gl_FragColor = vec4(tint, density * strength * edge * ship);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function wind(THREE, material, random, place) {
  const count = place === 'rocky' ? 46 : 24
  const data = new Float32Array(count*4)
  for (let i = 0; i < count; ++i) {
    data[4*i] = random()
    data[4*i+1] = place === 'rocky' ? 105 - 277*random() : -178 - random()*126
    data[4*i+2] = 18 + 49*random()
    data[4*i+3] = random()
  }
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, 1,1,0, -1,1,0], 3))
  geo.setIndex([0,1,2, 0,2,3])
  geo.setAttribute('current', new THREE.InstancedBufferAttribute(data, 4))
  geo.instanceCount = count
  const mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  return mesh
}

export function createTerrain(THREE, group, place = 'rocky', seed = 7) {
  const moon = place === 'moon', estuary = place === 'atmosphere'
  if (!moon && !estuary) place = 'rocky'
  const world = moon ? 'Nacre' : estuary ? 'Estuary' : 'Vesper'
  const defines = moon ? { NACRE: 1 } : estuary ? { ESTUARY: 1 } : { VESPER: 1 }
  const terrainSeed = seed ^ (moon ? 0x4e414352 : estuary ? 0x4645524e : 0x56455350)
  const random = seedRandom(terrainSeed)
  const noise = field(random)
  const { geometry, elevation } = landscape(THREE, place, noise)
  const shade = contactShade(THREE, place)
  const contacts = estuary ? null : contactShade(THREE, place, true)
  const uniforms = {
    seconds: { value: 0 },
    settled: { value: 1 },
    nearGround: { value: 1 },
    weather: { value: weatherMap(THREE, noise) },
    regolith: { value: soilMap(THREE, place, noise, random) },
    shade: { value: shade.texture },
  }
  if (contacts) {
    uniforms.contacts = { value: contacts.texture }
    uniforms.gravel = { value: gravelMap(THREE, seedRandom(terrainSeed ^ 0x47524954)) }
  }
  if (moon) uniforms.divisions = { value: iceMap(THREE, random) }
  const objects = [], materials = new Set()
  function shader(vertexShader, fragmentShader, flags = {}, options = {}) {
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms, defines: { ...defines, ...flags }, ...options,
    })
    materials.add(material)
    return material
  }
  function add(name, mesh) {
    mesh.name = world + ' / ' + name
    mesh.raycast = () => {}
    objects.push(mesh)
    group.add(mesh)
    return mesh
  }
  const sky = shader(skyVertex, skyFragment, {}, { side: THREE.BackSide, depthWrite: false })
  const dome = add('Sky', new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), sky))
  dome.frustumCulled = false
  dome.renderOrder = 1001
  const ground = shader(terrainVertex, terrainFragment, { LANDING_PLAIN: 1 }, {
    lights: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...uniforms },
  })
  add('Basin', new THREE.Mesh(geometry, ground)).receiveShadow = true
  const stone = shader(terrainVertex, terrainFragment, { STONE: 1 })
  add('Talus', stones(THREE, stone, random, elevation, shade, place))
  const scree = contacts && add('Scree', scatter(THREE, stone, seedRandom(terrainSeed ^ 0x524f434b), shade, contacts, moon))
  if (place === 'rocky') add('Caprock', new THREE.Mesh(buttes(THREE, random, elevation), stone))
  if (estuary) {
    const water = new THREE.PlaneGeometry(14800, 14800).rotateX(-Math.PI/2).translate(0, -.38, 0)
    add('Lagoon', new THREE.Mesh(water, shader(terrainVertex, terrainFragment, { OPEN_WATER: 1 })))
    add('Shore pine', grove(THREE, shader(treeVertex, treeFragment), random, elevation, shade))
  }
  let wisps
  if (!moon) {
    const drift = shader(driftVertex, driftFragment, {}, {
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    })
    wisps = add('Wind', wind(THREE, drift, random, place))
  }
  let disposed = false
  return {
    // View direction and distance come from each camera's model-view matrix.
    update(s, dt, camera) {
      if (disposed) return
      const altitude = camera?.position?.y ?? 0
      if (scree) scree.visible = altitude < 145
      if (wisps) {
        uniforms.nearGround.value = 1 - smooth(22, 102, altitude)
        wisps.visible = uniforms.nearGround.value > 0
      }
      const a = s?.approach
      uniforms.settled.value = a?.active && Number.isFinite(a.progress)
        ? smooth(.86, 1, a.kind === 'launch' ? 1 - a.progress : a.progress) : 1
      if (!s?.paused && Number.isFinite(dt) && dt > 0) uniforms.seconds.value += dt
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const mesh of objects) {
        group.remove(mesh)
        if (mesh.isInstancedMesh) mesh.dispose()
        mesh.geometry.dispose()
      }
      for (const material of materials) material.dispose()
      for (const uniform of Object.values(uniforms)) if (uniform.value?.isTexture) uniform.value.dispose()
    },
  }
}
