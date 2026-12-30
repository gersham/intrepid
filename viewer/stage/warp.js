// The ship runs down -Z. Conformal cylindrical coordinates send the two
// vanishing points to infinity, so a streak can cross the whole sky without
// changing tracks or respawning in view.
export const warp = /* glsl */ `
  vec3 warpStars(vec2 uv, float footprint, float count, float pitch, float speed, float width) {
    float px = footprint * count * .15915494;
    if (px >= .68) return vec3(.0);
    float lane = uv.x * count;
    float id = floor(lane);
    float phase = fract(fract(id * .31721) * fract(id * .11927 + .41) * 87.36);
    float track = (uv.y - seconds * speed * (.72 + .56 * phase)) * pitch + phase * 13.17;

    // One moving segment per cell. Leave room for both tips and the
    // cross-track filter, including where the longitude wraps.
    vec3 key = fract(vec3(id, floor(track), id + floor(track)) * vec3(.1031, .11369, .13787));
    key += dot(key, key.yzx + 17.71);
    vec3 star = fract((key.xxy + key.yxx) * key.zyx);
    float behind = .873 - fract(track);
    float tail = max(.0, 1.0 - max(.0, behind) / (.19 + .65 * star.y));
    float head = smoothstep(-.121, .013, behind);
    float light = head * tail * (.35 + .65 * tail);
    float power = star.z * star.z;
    light *= .067 + 2.63 * power * power * star.z;

    // Conserve the energy of subpixel cores on the bridge feed. Fade the
    // individual strands into the continuous corona at either pole.
    float w = width * (.64 + .53 * power + .25 * tail);
    float span = inversesqrt(w * w + .28 * px * px);
    float x = fract(lane) - .5;
    float d = (x - .52 * (star.x - .5)) * span;
    light *= 1.0 - smoothstep(.379, .5, abs(x));
    float line = exp2(-1.62 * d * d) + .071 * exp2(-.186 * d * d);
    light *= line * w * span * (1.0 - smoothstep(.22, .68, px));

    float hue = fract(star.x * 8.27 + star.y * 2.41);
    vec3 ice = mix(vec3(.148, .417, 1.16), vec3(.385, .982, 1.09), hue);
    vec3 tint = mix(ice, vec3(1.24, .649, .208), smoothstep(.923, .957, hue));
    return mix(tint, vec3(1.0), .52 * tail * tail) * light;
  }

  // Two turbulent light sheets seen nearly edge-on. The broad eddies bend
  // the caustics, while the fine fibres follow the unperturbed flow.
  vec2 warpSheet(vec2 uv, float tilt, float lod) {
    vec2 gas = textureLod(grain, uv, max(.0, lod - 2.13)).rg - .5;
    vec3 fold = textureLod(grain, uv * vec2(4.0, 1.74) + .171 * gas, max(.0, lod - .3)).rgb - .5;
    vec3 silk = textureLod(grain, uv * vec2(11.0, 2.35) + .21 * fold.rg + .32 * gas.yx,
                           max(.0, lod + 1.19)).rgb - .5;
    float height = tilt + .91 * gas.r + .32 * fold.g + .103 * silk.g;
    float dust = max(.0, .58 + 1.64 * gas.g + .93 * fold.r + .57 * silk.r);
    float density = dust * dust * (.94 + .87 * fold.b + .49 * silk.b);
    float bank = exp2(-3.47 * abs(height));
    float rim = exp2(-23.0 * abs(height + .144 + .052 * fold.b));
    return vec2(bank * (.26 + density), rim * density);
  }

  vec3 warpTransit(vec3 ray) {
    float radius = length(ray.xy);
    float r = max(.00001, radius);
    float pixel = max(length(dFdx(ray)), length(dFdy(ray)));
    float footprint = max(.000001, pixel / r);
    vec2 spoke = ray.xy / r;
    float angle = abs(spoke.x) > .000001 ? atan(spoke.y, spoke.x) : 1.57079633 * sign(spoke.y);
    float depth = sign(ray.z) * log((1.0 + abs(ray.z)) / r);
    vec2 uv = vec2(angle * .15915494 + .5, depth);
    float lod = log2(256.0 * footprint);
    float drift = depth - .39 * seconds;
    float front = .5 - .5 * ray.z;
    float bend = dot(spoke, vec2(.592, .806));
    float shear = dot(spoke, vec2(.888, .46));
    vec2 farField = warpSheet(vec2(uv.x + .031 * depth, .152 * drift),
                             bend + .261 * sin(1.43 * drift), lod);
    vec2 nearField = warpSheet(vec2(uv.x - .048 * depth + .325, .19 * depth - .178 * seconds),
                              shear - .21 + .189 * sin(2.13 * depth - .68 * seconds), lod);
    vec3 glow = vec3(.038, .218, .752) * dot(farField, vec2(.44, .93));
    glow += vec3(.014, .438, .516) * dot(nearField, vec2(.244, .598));
    glow += vec3(.69, .29, .083) * nearField.y * smoothstep(-.24, .63, spoke.x);
    vec3 sky = vec3(.0023, .0058, .019) + glow * smoothstep(.0, .085, r);

    sky += .395 * warpStars(uv, footprint, 1277.0, 4.76, .387, .052);
    sky += 1.24 * warpStars(uv, footprint, 521.0, 1.93, .976, .039);
    sky += 2.45 * warpStars(uv, footprint, 197.0, .91, 1.82, .023);

    vec3 pole = mix(vec3(.23, .465, .994), vec3(.236, .84, 1.21), front);
    float flare = exp2(-214.0 * abs(ray.y) - 8.9 * r);
    sky += pole * (.151 * exp2(-5.1 * r) + .68 * exp2(-26.0 * r) + .31 * flare);
    sky += vec3(.941, 1.14, 1.32) * (2.06 * exp2(-144.0 * r) + 8.9 * exp2(-604.0 * r));
    return sky;
  }
`;
