// Distances here are kilometres. Rays cross a finite bank of clouds, with
// independent high cirrus and ground planes. The foreground mist and intake
// flow in slipstream.js use the metre-scale coordinates of the actual hull.
export const weatherSky = /* glsl */ `
  uniform highp sampler3D vapour;
  uniform bool fine;
  uniform bool giantWeather;

  vec3 daylight(vec3 ray, vec3 eye) {
    float light = dot(ray, sunAxis);
    float elevation = max(.0, ray.y);
    vec3 zenith = vec3(.032, .174, .46);
    vec3 horizon = mix(vec3(.401, .633, .876), vec3(1.55, 1.22, .857), pow(max(.0, light), 4.0));
    vec3 sky = mix(zenith, horizon, exp(-5.4 * elevation));
    vec2 p = eye.xz + 3.47 * ray.xz / max(.018, ray.y);
    vec2 cirrus = texture2D(grain, p * vec2(.018, .059)).rg;
    float veil = texture2D(grain, p * vec2(.136, .106) + .28 * cirrus).g;
    if (hasMaps) veil = .48 * veil + .52 * texture2D(weather, .004 * p + vec2(.224, .363)).r;
    float feather = smoothstep(.36, .86, .71 * cirrus.x + .44 * veil);
    sky = mix(sky, vec3(1.29, 1.30, 1.34), .43 * feather * smoothstep(.0, .22, elevation));
    float solar = length(ray - sunAxis);
    return sky + vec3(1.0, .874, .664) * (.71 * exp(-solar * 3.4) + 9.0 * exp(-solar * 31.0)
      + 39.0 * (1.0 - smoothstep(.006, .008, solar)));
  }

  vec3 coast(vec3 ray, vec3 eye, vec3 sky) {
    float distanceKM = (4.85 + eye.y) / max(.018, -ray.y);
    vec2 p = eye.xz + ray.xz * distanceKM;
    vec2 q = p * .017 + vec2(.395, .201);
    vec2 fold = texture2D(grain, q * .592).gr - .5;
    vec2 rock = texture2D(grain, q * 1.76 + .267 * fold).rg - .5;
    vec2 fineRock = texture2D(grain, q * 9.57 + .22 * rock).gr - .5;
    vec2 surf = texture2D(grain, p * .68).rg - .5;
    float height = .49 * fold.x + .45 * rock.r + .102 * fineRock.r + .023 * surf.x - .067;
    float island = smoothstep(.017, .023, height);
    float shoal = smoothstep(-.063, .018, height);
    float sand = 1.0 - smoothstep(.019, .033, height);
    float glint = dot(normalize(reflect(ray, vec3(.0, 1.0, .0))), sunAxis);
    vec3 water = mix(vec3(.002, .032, .117), vec3(.006, .204, .226), shoal * shoal);
    water += vec3(.72, .649, .49) * pow(max(.0, glint), 43.0) * (.69 + surf.y);
    water *= .99 + .234 * surf.x + .18 * rock.y;
    vec3 hills = mix(vec3(.024, .063, .024), vec3(.148, .127, .058), smoothstep(.061, .24, height));
    hills *= .81 + 1.71 * fineRock.y + .49 * surf.y;
    vec3 beach = mix(hills, vec3(.492, .391, .245), .74 * sand);
    vec2 above = p + sunAxis.xz * (3.97 / sunAxis.y);
    float shade = texture(vapour, vec3(above.x * .181, -.182, above.y * .181)).r;
    vec3 terrain = mix(water, beach, island) * (1.16 - .71 * smoothstep(.42, .63, shade));
    vec3 haze = mix(vec3(.073, .198, .448), sky, smoothstep(13.0, 76.0, distanceKM));
    // The lower stratocumulus deck is much more distant than the towers.
    // Filter the real cloud survey in its own moving tangent plane.
    if (hasMaps) {
      vec2 level = eye.xz + ray.xz * (2.86 / max(.018, -ray.y));
      vec2 uv = vec2(.189 + level.y * .025, .478 + .29 * sin(.152 * level.x));
      float cover = texture2D(weather, uv).r;
      float away = texture2D(weather, uv + vec2(-.0014, -.0031)).r;
      float high = clamp(.13 + 1.18 * cover + .83 * (cover - away), .0, 1.0);
      float cloud = smoothstep(.103, .63, cover + .107 * rock.y);
      vec3 tops = mix(vec3(.086, .158, .304), vec3(1.196, 1.333, 1.49), high);
      terrain = mix(terrain, tops, .872 * cloud);
    }
    return mix(terrain, haze, 1.0 - exp(-.026 * distanceKM));
  }

  vec3 belts(vec3 ray, vec3 eye) {
    float mu = max(.0, dot(ray, sunAxis));
    vec2 p = eye.xz + ray.xz * (3.64 / (.081 + abs(ray.y)));
    vec2 jet = mat2(.791, .612, -.612, .791) * p;
    // Counter-rotating jets wrap the band boundary around a long-lived oval.
    vec2 centre = vec2(-1.49, 8.23);
    vec2 r = (jet - centre) * vec2(.52, 1.21);
    float distance2 = dot(r, r);
    float twist = (2.84 + .47 * sin(.197 * seconds)) * exp(-distance2 * .514);
    jet = centre + mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * r / vec2(.52, 1.21);
    vec2 shear = texture2D(grain, jet * vec2(.024, .061) + vec2(.017 * seconds, .0)).rg - .5;
    vec2 uv = vec2(.027 * jet.x + .032 * seconds + .14 * shear.x, .123 * jet.y + .54 * shear.y);
    vec2 eddy = texture2D(grain, uv).rg - .5;
    vec2 stream = texture2D(grain, uv * vec2(1.67, 3.2) + .37 * eddy).rg - .5;
    float threads = texture2D(grain, vec2(uv.y * .55 + .17 * eddy.x, .36 * uv.x)).b - .5;
    float lane = .465 + 1.43 * shear.x + .77 * eddy.x + .406 * stream.y + .27 * threads;
    vec2 cells = texture2D(grain, uv * vec2(8.3, 5.8) + 1.32 * stream + .37 * shear).rg - .5;
    float froth = .49 + .73 * cells.x + .36 * cells.y;
    if (hasMaps) {
      vec2 front = vec2(.187 + .052 * jet.x, .493 + .317 * sin(jet.y * .48 + .36 * shear.y));
      froth = .38 * froth + .64 * texture2D(weather, front + .043 * eddy + .011 * stream).r;
    }
    lane += .14 * cells.r + .32 * (froth - .41);
    vec3 gas = mix(vec3(.034, .012, .017), vec3(.496, .113, .024), smoothstep(.071, .61, lane));
    gas = mix(gas, vec3(1.478, .994, .667), smoothstep(.527, .91, lane));
    gas = mix(gas, vec3(.536, .126, .032), .8 * exp(-distance2 * 1.65));
    gas *= .62 + .69 * stream.x + .43 * shear.y + .68 * froth;
    gas += vec3(.411, .248, .173) * smoothstep(.463, .826, froth);
    if (ray.y > 0.0) gas *= vec3(.32, .238, .344);
    vec3 horizon = vec3(1.044, .48, .175) + vec3(1.892, .99, .348) * pow(mu, 4.0);
    return mix(gas, horizon, exp(-abs(ray.y) * 8.6)) + vec3(.9, .56, .3) * pow(mu, 24.0);
  }

  vec3 cloudscape(vec3 ray) {
    vec3 eye = (cameraPosition - vec3(.0, 1.0, 42.0)) * .001;
    eye.z -= seconds * (giantWeather ? .512 : .254);
    vec3 farLight;
    if (giantWeather) {
      eye.x += .48;
      farLight = belts(ray, eye);
    } else {
      eye.x += 1.131;
      farLight = daylight(ray, eye);
      if (ray.y < 0.0) farLight = coast(ray, eye, farLight);
    }
    float sun = max(.0, dot(sunAxis, ray));
    float end = min(15.0, (ray.y > 0.0 ? (giantWeather ? 1.93 : .67) - eye.y : 2.22 + eye.y) / max(.01, abs(ray.y)));
    float steps = fine ? 29.0 : 20.0;
    float samplePhase = .526;
    vec3 sum = vec3(.0);
    float transmission = 1.0;
    float forward = pow(sun, 12.0);
    vec3 scale = giantWeather ? vec3(.128, .173, .165) : vec3(.178, .189, .178);
    for (int i = 0; i < 29; ++i) {
      if (float(i) >= steps || transmission < .023) break;
      float t = (float(i) + samplePhase) / steps;
      float dist = .085 + (end - .085) * t * (.46 + .54 * t);
      float ds = end * (.46 + 1.08 * t) / steps;
      vec3 p = eye + ray * dist;
      vec3 uv = p * scale;
      float h = p.y;
      if (giantWeather) {
        uv.x += .197 * p.y + .013 * seconds;
        uv.z += .117 * p.x;
      }
      vec2 field = textureLod(vapour, uv, 0.0).rg;
      // Clear the centre of the flight corridor. The towering parts of the
      // banks can still pass above the camera, even on a shallow sight line.
      float cap = giantWeather ?
        .176 * (1.0 - smoothstep(.03, .93, abs(h))) + .18 * smoothstep(1.62, 2.22, abs(h)) :
        .338 * smoothstep(-1.23, .47, h) + .5 * (1.0 - smoothstep(-2.22, -1.61, h));
      float density = field.x + .17 * (field.y - .44) - cap - (giantWeather ? .586 : .504);
      if (density < -.102) continue;
      vec2 curl = textureLod(vapour, uv * 4.9 + vec3(.0, seconds * .012, .0), .0).gr - .5;
      density += .124 * curl.x + .139 * curl.y;
      vec2 billows = textureLod(grain, p.xz * .614 + p.y * .163 + curl * .166, max(.0, log2(dist * .27))).rg - .5;
      density += .154 * billows.x;
      if (density < .0) continue;
      float shadow = textureLod(vapour, uv + sunAxis * scale * .46, .47).r;
      float light = clamp(.448 + 3.89 * (field.r - shadow) + .41 * curl.x + .31 * curl.y + .74 * billows.g, .0, 1.0);
      light *= 1.0 - .69 * smoothstep(.43, .77, shadow);
      float tuft = 1.0 - smoothstep(.0, .23, density);
      vec3 radiance;
      if (giantWeather) {
        float band = .51 + .39 * sin(5.68 * h + 4.8 * field.y + .98 * p.x) + .28 * curl.y;
        vec3 core = mix(vec3(.093, .025, .021), vec3(.489, .154, .043), band);
        vec3 top = mix(vec3(.727, .228, .061), vec3(1.683, .969, .433), .54 * band + .46 * tuft);
        radiance = mix(core, top, light) * (h > .0 ? .715 : .96);
        radiance += vec3(.977, .628, .274) * tuft * (.11 + forward);
        radiance = mix(radiance, vec3(.976, .477, .217), .55 * (1.0 - exp(-.098 * dist)));
      } else {
        float altitude = smoothstep(-2.12, .16, h);
        vec3 core = mix(vec3(.037, .089, .175), vec3(.232, .307, .482), altitude);
        vec3 lit = mix(vec3(.526, .688, .897), vec3(1.54, 1.51, 1.484), altitude);
        radiance = mix(core, lit, light) * (.973 + .54 * billows.r);
        radiance += tuft * vec3(.689, .658, .613) * (.133 + 2.7 * forward);
        radiance = mix(radiance, vec3(.476, .72, .958), .41 * (1.0 - exp(-.089 * dist)));
      }
      float opacity = 1.0 - exp(-density * ds * (giantWeather ? 3.31 : 14.86));
      sum += transmission * opacity * radiance;
      transmission *= 1.0 - opacity;
    }
    return sum + transmission * farLight;
  }
`;
