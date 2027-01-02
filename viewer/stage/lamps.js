import { Data3DTexture, LinearFilter, MathUtils, Vector3, Vector4 } from 'three';
import { makeCabin, cabinPars, cabinLength, cabinWidth, profile } from './cabin.js';
import { metres, nozzleStation, rampStation, rampToe, design } from './stations.js';

// A third of a metre per cell includes the ceiling coves, the lowered hold,
// the launch cells and the two illuminated exhausts. Empty border texels keep
// clamped samples outside the field black. No per-frame baking or shadow cubes.
const min = new Vector3(-16, -4, 0);
const span = new Vector3(32, 12, Math.max(cabinLength, Math.ceil(nozzleStation + 6)));
const density = 3;
const capacity = 6;
const hatch = design.cargoHatches;
const rampGrade = (design.bayElevation - design.groundElevation) / (rampToe - rampStation);
const swing = MathUtils.degToRad(hatch.swing);
const [pinX, pinZ] = hatch.pivot;
const bound = (n, hi, scale = density) => MathUtils.clamp(Math.floor(n * scale), 1, hi - 2);

function prepare(light) {
  const p = new Vector3().fromArray(light.position);
  const aim = new Vector3().fromArray(light.target ?? light.position).sub(p).normalize();
  const point = light.kind === 'POINT' || aim.lengthSq() === 0;
  const cone = point ? -2 : light.kind === 'SPOT' ? Math.cos(MathUtils.degToRad((light.spot ?? 65) * 0.5)) : 0;
  const w = Math.max(0.04, light.size ?? 0.1), h = light.sy ?? w;
  // A finite source avoids singular pools at the mounting surface. Approximate
  // the angular size of long opal ceiling strips using both dimensions.
  const radius2 = point ? w * w : (w * w + h * h) * 0.074;
  const range = MathUtils.clamp(1.18 + 0.74 * Math.sqrt(light.power) + Math.sqrt(radius2), 1.5, 8);
  const rgb = new Vector3().fromArray(light.color).multiplyScalar(light.power * (point ? 0.092 : 0.143));
  // The two warm lights on the fixed stern are attached to the airframe.
  // Their beams fall on the inner tread of the ramp with the bay sealed.
  const interior = light.group?.startsWith('Crew deck /') || light.group?.startsWith('Vehicle deck /') ||
    light.name === 'Cargo pin' && light.group === 'Airframe / Stern door frames';
  const beam = interior ? profile(light) : null;
  const axis = new Vector3(1, 0, 0);
  if (Math.abs(aim.x) + Math.abs(aim.z) > 0.01) axis.set(-aim.z, 0, aim.x).normalize();
  if (h > w) axis.cross(aim).normalize();
  return { p, aim, cone, rgb, size: w, sy: h, axis, beam, radius2: radius2 + 0.045, invRange2: 1 / (range * range), range, score: 0 };
}

function bake(lights) {
  const nx = span.x * density, ny = span.y * density, nz = Math.min(256, span.z * density);
  const stations = nz / span.z;
  const sums = new Float32Array(nx * ny * nz * 3);
  for (const { p, aim, cone, rgb, radius2, invRange2, range } of lights) {
    const x0 = bound(p.x - min.x - range, nx), x1 = bound(p.x - min.x + range, nx);
    const y0 = bound(p.y - min.y - range, ny), y1 = bound(p.y - min.y + range, ny);
    const z0 = bound(p.z - min.z - range, nz, stations), z1 = bound(p.z - min.z + range, nz, stations);
    for (let z = z0; z <= z1; ++z) {
      const dz = min.z + (z + 0.5) / stations - p.z;
      for (let y = y0; y <= y1; ++y) {
        const dy = min.y + (y + 0.5) / density - p.y;
        const yz = dz * dz + dy * dy;
        if (yz * invRange2 >= 1) continue;
        let i = ((z * ny + y) * nx + x0) * 3;
        for (let x = x0; x <= x1; ++x, i += 3) {
          const dx = min.x + (x + 0.5) / density - p.x;
          const d2 = dx * dx + yz;
          const window = 1 - d2 * invRange2;
          if (window <= 0) continue;
          let angular = 1;
          if (cone > -1) {
            const lobe = (aim.x * dx + aim.y * dy + aim.z * dz) / Math.sqrt(d2 + 1e-6);
            angular = 0.095 + 0.905 * Math.max(0, (lobe - cone) / Math.max(0.001, 1 - cone));
          }
          const weight = angular * window * window / (d2 + radius2 + 0.29);
          sums[i] += rgb.x * weight;
          sums[i + 1] += rgb.y * weight;
          sums[i + 2] += rgb.z * weight;
        }
      }
    }
  }
  // Compress very close pools before interpolation. RGBA8 is filterable on
  // WebGL 2 even on devices without floating-point colour attachments.
  const field = new Uint8Array(nx * ny * nz * 4);
  for (let i = 0, j = 0; i < sums.length; i += 3, j += 4) {
    if (!(sums[i] || sums[i + 1] || sums[i + 2])) continue;
    const gain = 255 / (4.5 + Math.max(sums[i], sums[i + 1], sums[i + 2]));
    field[j] = Math.round(sums[i] * gain);
    field[j + 1] = Math.round(sums[i + 1] * gain);
    field[j + 2] = Math.round(sums[i + 2] * gain);
    field[j + 3] = 255;
  }
  const texture = new Data3DTexture(field, nx, ny, nz);
  texture.name = 'Intrepid / practical light field';
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function makeLamps(metadata = [], ship, groups, depth, furniture, leaf) {
  const lights = metadata.filter(l => l.power > 0 && l.position && l.color).map(prepare);
  const field = bake(lights);
  const vectors = () => ({ value: Array.from({ length: capacity }, () => new Vector4()) });
  const stow = leaf?.stow ?? 0;
  const closedRise = design.ramp[1] * Math.sin(stow);
  const uniforms = {
    ...makeCabin(ship, groups, lights, depth, furniture),
    cabinLight: { value: 0 },
    lightBands: { value: new Vector4(1e4, -1e4, 1e4, -1e4) },
    escapeDrop: {value:0}, apronWash: {value:0}, workLights: {value:0},
    cargoOpen: { value: 0 },
    rampOpen: { value: 0 },
    rampRise: { value: closedRise },
    lampField: { value: field },
    lampOrigin: { value: min },
    lampScale: { value: new Vector3(1, 1, 1).divide(span) },
    lampCount: { value: 0 },
    lampCentre: vectors(), lampFlux: vectors(), lampAim: vectors(), lampAxis: vectors(),
  };
  const selected = new Array(capacity + 1);
  const offset = new Vector3();

  // The field carries diffuse light throughout the ship. Only the nearest few
  // sources need individual, view-dependent GGX highlights during a walkthrough.
  // Rank slightly ahead of the eye and taper to the next candidate instead of
  // snapping a highlight off when two neighbouring fixtures swap rank.
  function update(eye, forward, cabin, high, cargo = 0, ramp = 0, pod = 0, landed=false, wing = 0) {
    uniforms.escapeDrop.value=pod*design.escapePod.release;
    uniforms.apronWash.value=landed?1:0;
    uniforms.workLights.value=landed ? MathUtils.smoothstep(wing,.02,.42) : 0;
    uniforms.cabinLight.value = Number(cabin);
    // Rotate the free edge about the offset gooseneck, then project the
    // exposed width onto the opening. The second hatch is its mirror.
    const angle = swing * cargo;
    const edge = pinX + (hatch.inner - pinX) * Math.cos(angle) + (hatch.face - pinZ) * Math.sin(angle);
    uniforms.cargoOpen.value = MathUtils.clamp((edge - hatch.inner) / (hatch.outer - hatch.inner), 0, 1);
    // The ramp driver supplies raw travel. Its toe clears the full vertical
    // opening at deck height, before the final descent to the apron.
    const pitch = stow - (leaf?.angle ?? 0) * MathUtils.smoothstep(ramp, 0, 1);
    uniforms.rampOpen.value = closedRise > 0 ? MathUtils.clamp(1 - design.ramp[1] * Math.sin(pitch) / closedRise, 0, 1) : 0;
    uniforms.lampCount.value = 0;
    if (!cabin) return;
    const limit = high ? capacity : 4;
    let count = 0;
    for (const light of lights) {
      if (!light.beam) continue;
      offset.subVectors(light.p, eye);
      const d2 = offset.lengthSq();
      if (d2 > 100) continue;
      const bias = MathUtils.clamp(offset.dot(forward), -2, 2.65);
      const score = Math.sqrt(Math.max(light.beam.rgb.x, light.beam.rgb.y, light.beam.rgb.z)) *
        Math.min(1, (100 - d2) / 36) / (1.25 + d2 - bias * 1.45);
      light.score = score;
      let slot = count;
      while (slot && selected[slot - 1].score < score) {
        if (slot <= limit) selected[slot] = selected[slot - 1];
        --slot;
      }
      if (slot <= limit) selected[slot] = light;
      count = Math.min(limit + 1, count + 1);
    }
    const cutoff = count > limit ? selected[limit].score : 0;
    count = Math.min(limit, count);
    for (let i = 0; i < count; i++) {
      const { p, aim, axis, size, sy, radius2, invRange2, score, beam } = selected[i];
      const { rgb, exponent } = beam;
      const fade = MathUtils.smoothstep(score - cutoff, 0, 0.009 + cutoff * 0.65);
      uniforms.lampCentre.value[i].set(p.x, p.y, p.z, radius2);
      uniforms.lampFlux.value[i].set(rgb.x * fade, rgb.y * fade, rgb.z * fade, invRange2);
      uniforms.lampAim.value[i].set(aim.x, aim.y, aim.z, exponent);
      uniforms.lampAxis.value[i].set(axis.x, axis.y, axis.z, 0.5 * Math.max(size, sy));
    }
    uniforms.lampCount.value = count;
  }
  return {
    uniforms, update,
    dispose() {
      field.dispose();
      uniforms.cabinCeiling.value.dispose();
      uniforms.cabinFlux.value.dispose();
      uniforms.cabinDirection.value.dispose();
    },
  };
}

export const lampPars = /* glsl */ `
  ${cabinPars}
  #define SHIP_LIGHT_BANDS
  uniform vec4 lightBands;
  uniform float cabinLight;
  uniform float cargoOpen, escapeDrop, apronWash, workLights;
  uniform float rampOpen, rampRise;
  uniform sampler2D cabinCeiling;
  uniform highp sampler3D lampField;
  uniform vec3 lampOrigin, lampScale;
  uniform int lampCount;
  uniform vec4 lampCentre[${capacity}], lampFlux[${capacity}], lampAim[${capacity}], lampAxis[${capacity}];

  // Admit sky through just the exposed part of each opening. The side
  // leaves uncover the sill from the inboard edge, the ramp from above.
  // Both sides of the threshold must see the same light on the rollers.
  vec3 sternLight(vec3 p, vec3 n) {
    float x = abs(p.x);
    bool side = x >= ${metres(design.bayWidth / 2)};
    float amount = side ? cargoOpen : rampOpen;
    if (amount <= 0.0) return vec3(0.0);
    vec2 size = side ? vec2(${metres(hatch.outer - hatch.inner)} * amount, ${metres(hatch.height)})
                     : vec2(${metres(design.ramp[0])}, rampRise * amount);
    vec2 centre = side ? vec2(${metres(hatch.inner)}, ${metres(hatch.sill)}) + 0.5 * size
                       : vec2(0.0, ${metres(design.bayElevation)} + rampRise - 0.5 * size.y);
    float z = side ? ${metres(hatch.station)} : ${metres(rampStation)};
    vec3 aperture = vec3(vec2(x, p.y) - centre, p.z - z);
    vec2 edge = abs(aperture.xy) - 0.5 * size;
    // The curved tread drops below the old deck plane. Fade beneath the
    // running surface instead of leaving a black strip across the hinge.
    float drop = side ? 0.0 : max(0.0, aperture.z) * ${metres(rampGrade)};
    float aboveDeck = p.y - ${metres(design.bayElevation)} + drop;
    if (!side && aperture.y < 0.0) edge.y -= drop;
    float soft = 0.21 + 0.27 * max(0.0, -aperture.z);
    float spill = 1.0 - smoothstep(0.0, soft, max(edge.x, edge.y));
    spill *= smoothstep(-3.75, -0.12, aperture.z) * (1.0 - smoothstep(0.80, 1.22, aperture.z));
    spill *= side ? smoothstep(-0.17, -0.01, aboveDeck) : smoothstep(-0.19, -0.095, aboveDeck);
    if (side) {
      // Keep the light inside the freight bulkheads.
      spill *= smoothstep(${metres(design.bayWidth / 2)}, ${metres(hatch.inner)}, x)
        * (1.0 - smoothstep(${metres(hatch.outer)}, ${metres(design.cargoEdge)}, x));
    }
    vec3 L = normalize(vec3(-sign(p.x) * aperture.x, 0.54 - aperture.y, max(0.3, 1.2 - aperture.z)));
    vec3 sky = vec3(0.35, 0.51, 0.81) * (0.15 + 0.85 * saturate(dot(n, L)));
    // The two warm sill lamps in flood.ramp_lamps cross the wheel paths.
    // Evaluate only inside the opening, without more scene-wide spotlights.
    if (!side && apronWash > 0.0 && spill > 0.0 && aboveDeck < 1.5) {
      for (int i = 0; i < 2; i++) {
        float hand = 2.0 * float(i) - 1.0;
        vec3 ray = vec3(2.119 * hand - p.x, -0.097 - p.y, 0.092 - aperture.z);
        float d2 = max(dot(ray, ray), 0.01);
        ray *= inversesqrt(d2);
        vec3 aim = normalize(vec3(1.629 * hand, 3.081, -0.882));
        float beam = smoothstep(0.888, 0.979, dot(aim, ray));
        sky += vec3(1.0, 0.543, 0.246) * (57.0 * beam * saturate(dot(n, ray)) / d2);
      }
    }
    return sky * (amount * spill);
  }
`;

// Insert between lights_fragment_maps and lights_fragment_end so Three's
// normal, BRDF, Fresnel and energy compensation stay in charge of shading.
export const lampLighting = /* glsl */ `
  vec3 lowFrequency = texture(lampField, (vShipPoint - lampOrigin) * lampScale).rgb;
  vec3 N = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix);
  // The cove strips travel with the capsule. Evaluate their two finite
  // segments in pod space so separation never leaves a light in the socket.
  vec3 podPoint = vShipPoint + vec3(0., escapeDrop, -${metres(design.escapePod.station)});
  if (cabinLight>0.0 && abs(podPoint.x)<1.82 && abs(podPoint.z)<1.41 &&
      podPoint.y<-.328 && podPoint.y>-2.23) {
    vec3 podView = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
    vec3 outRay = reflect(-podView,N);
    irradiance += vec3(.114,.138,.175);
    for(int side=0;side<2;side++){
      vec3 dir = vec3(float(side)*1.52-.76,-.545,clamp(podPoint.z,-.985,.985))-podPoint;
      float d2=dot(dir,dir);
      vec3 L=dir*inversesqrt(max(d2,.0001));
      vec3 flux=vec3(2.24,1.61,.985)*(.25+.75*max(0.,L.y))/(.74+d2);
      irradiance+=flux*(.186+max(0.,dot(L,N)));
      radiance+=flux*(.08+.56*pow(max(0.,dot(L,outRay)),mix(24.,3.,material.roughness)));
    }
    lowFrequency=vec3(0.);
  }
  if(apronWash>0.0 && cabinLight<1.0 && vShipPoint.y<1.0) {
    float down=1.-smoothstep(-3.6,1.0,vShipPoint.y);
    float skirt=1.-smoothstep(.4,1.,N.y);
    float pool=1.-smoothstep(.9,3.3,length(vec2(abs(vShipPoint.x)-${metres(design.sentries.offset)},vShipPoint.z-${metres(design.sentries.lower)})));
    vec3 bounceLight=vec3(.195,.247,.32)*(.8*down+1.56*pool)*(.37+skirt);
    irradiance+=bounceLight;
    radiance+=bounceLight*.225;
  }
  // The two strips on the well returns light the moving links from
  // underneath. Mirror the lower pair and fade the spill beyond the rim.
  if(workLights>0.0 && cabinLight<1.0) {
    vec3 p=vShipPoint;
    p.x=abs(p.x)-${metres(design.sentries.offset)};
    bool upper=p.y>1.4;
    p.z-=upper?${metres(design.sentries.upper)}:${metres(design.sentries.lower)};
    float radius2=dot(p.xz,p.xz);
    if(radius2<6.25) {
      float wash=workLights*(1.-smoothstep(1.3,6.25,radius2))*(1.-cabinLight);
      vec3 view=transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
      vec3 reflected=reflect(-view,N);
      for(int i=0;i<2;i++){
        vec3 dir=vec3(float(i)*1.247-.6235,upper?2.453:.305,clamp(p.z,-.541,-.351))-p;
        dir.x*=sign(vShipPoint.x);
        float d2=dot(dir,dir);
        vec3 L=dir*inversesqrt(max(d2,.0001));
        vec3 flux=vec3(2.23,1.58,.94)*wash/(.46+d2);
        irradiance+=flux*(.19+.75*max(0.,dot(N,L)));
        radiance+=flux*(.095+.57*pow(max(0.,dot(reflected,L)),9.));
      }
    }
  }
  if ((cargoOpen > 0.0 || rampOpen > 0.0) && vShipPoint.z > ${metres(rampStation - 3.75)}
      && vShipPoint.z < ${metres(hatch.face + .13)}) {
    irradiance += sternLight(vShipPoint, N);
  }
  if (cabinLight < 1.0) {
    vec3 spill = lowFrequency * (1.0 - cabinLight);
    #ifdef AIRFRAME
      // Keep amber/blue leakage local to the magazine and torch cowls.
      float deckSeal = max(smoothstep(4.3, 5.1, vShipPoint.y),
        smoothstep(${metres(design.engine.throat + 1)}, ${metres(design.engine.throat + 4)}, vShipPoint.z));
      spill *= deckSeal;
    #endif
    irradiance += spill * (3.12 + 2.60 * max(0.0, shipNormal.y));
    radiance += spill * (0.22 + 0.38 * max(0.0, shipNormal.y));
  }
  if (cabinLight > 0.0) {
    // The second pair of bay lamps has a loading circuit aimed aft along
    // the two rails. Restrict its spill to the short span between frames.
    // Both lamps share the hatch dimmer and require no new shadow passes.
    if (cargoOpen > 0.0 && abs(vShipPoint.z - ${metres(design.freight.centre.stations[1])}) < 6.5
        && abs(vShipPoint.x) < ${metres(design.cargoEdge)} && vShipPoint.y < 4.1) {
      vec3 bayLamp = vec3(${metres(design.bayWidth / 2 - .353)}, 2.817, ${metres(design.bayStairs.aft + 5.764)});
      vec3 view = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
      vec3 reflected = reflect(-view, N);
      for (int i=0; i<2; i++) {
        bayLamp.x = -bayLamp.x;
        vec3 ray = bayLamp - vShipPoint;
        float d2 = dot(ray,ray) + .52;
        vec3 L = ray * inversesqrt(d2);
        vec3 aim = vec3(sign(bayLamp.x)*.34, .29, -.895);
        float beam = smoothstep(.44, .91, dot(aim,L)) * (1.0 - smoothstep(28.,63.,d2));
        vec3 light = vec3(.83,.91,1.) * (beam * cargoOpen * cabinLight * 12.0 / d2);
        irradiance += light * (.13 + .87*max(0.,dot(N,L)));
        radiance += light * (.055 + .64*pow(max(0.,dot(reflected,L)),13.));
      }
    }
    vec3 probe = probeCoords(vShipPoint + shipNormal * 0.065);
    vec3 lightField = texture(cabinFlux, probe).rgb;
    vec4 moment = texture(cabinDirection, probe);
    vec3 incident = moment.xyz * 2.0 - moment.w;
    // Compress the falloff very near an emitter, preserving the hue.
    vec3 flux = 8.0 * lightField / (1.0 - 0.77 * max3(lightField));
    float spread = 1.0 - min(1.0, length(incident));
    float facing = max(0.0, dot(N, incident) + 0.17 * spread);
    // Low-frequency bounce from the same fixtures opens up the recesses
    // below a worktop without projecting the downlight through the worktop.
    vec3 bounce = lowFrequency;
    bounce *= 1.0 - 0.54 * smoothstep(${metres(design.bayStairs.aft - 1)}, ${metres(design.bayStairs.aft + 6)}, vShipPoint.z);
    irradiance += (flux * (0.083 + 0.96 * facing) + bounce * 0.238) * cabinLight;
    radiance += bounce * (0.055 * cabinLight);
    vec3 V = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
    vec3 R = reflect(-V, N);
    float response = max(0.0, dot(incident, R));
    radiance += flux * cabinLight * (0.024 + 0.072 * facing +
      0.95 * pow(response, mix(15.0, 1.2, material.roughness)));
    if (shipNormal.y > 0.44 && vShipPoint.y < 1.75 && R.y > 0.07) {
      vec3 ray = mix(R, reflect(-V, shipNormal), 0.74);
      float path = (2.29 - vShipPoint.y) / max(ray.y, 0.05);
      vec2 hit = vShipPoint.xz + ray.xz * path;
      vec2 uv = (hit + vec2(${cabinWidth / 2}.0, 0.0)) / vec2(${cabinWidth}.0, ${cabinLength}.0);
      float footprint = path * material.roughness * material.roughness * 6.0;
      vec3 panel = textureLod(cabinCeiling, uv, log2(1.0 + footprint)).rgb;
      float gloss = 1.0 - smoothstep(0.31, 0.65, material.roughness);
      float weight = gloss * (1.0 - smoothstep(3.6, 6.5, path)) * smoothstep(0.44, 0.93, shipNormal.y);
      weight *= (1.0 - smoothstep(1.52, 1.75, vShipPoint.y)) * smoothstep(0.07, 0.18, R.y);
      radiance += panel * weight * saturate(0.12 + 0.70 * max3(flux)) * (1.80 * cabinLight);
    }
    // The nearby luminaires contribute view-dependent strip highlights. Use
    // the point on each segment closest to the reflection ray as the GGX
    // representative point, reducing the peak as angular length increases.
    for (int j = 0; j < lampCount; ++j) {
      vec3 delta = lampCentre[j].xyz - vShipPoint;
      float d2 = dot(delta, delta);
      float window = max(0.0, 1.0 - d2 * lampFlux[j].a);
      vec3 axis = lampAxis[j].xyz;
      float extent = lampAxis[j].w;
      // The centre can be below the local horizon on a curved seat even
      // when the far tip of the strip is still visible in the surface.
      if (window <= 0.0 || dot(N, delta) + extent * abs(dot(N, axis)) <= 0.0) continue;
      vec3 side = axis - R * dot(R, axis);
      float along = -dot(delta, side) / max(0.001, dot(side, side));
      vec3 representative = delta + axis * clamp(along, -extent, extent);
      vec3 L = representative * inversesqrt(max(0.000001, dot(representative, representative)));
      float cone = saturate(-dot(lampAim[j].xyz, L));
      float power = lampAim[j].w;
      float lobe = power < 0.0 ? smoothstep(-power, -power + 0.62 * (1.0 + power), cone) * pow3(cone)
        : (power > 0.0 ? pow(cone, power) : 1.0);
      float area = 1.0 / (1.0 + 0.53 * extent / max(0.075, material.roughness * sqrt(d2)));
      vec3 incidentFlux = lampFlux[j].rgb * lobe * window * window / (d2 + lampCentre[j].w + 0.11);
      float reach = min(1.0, 0.24 + 1.35 * max3(flux));
      vec3 direct = incidentFlux * (saturate(dot(N, L)) * reach * area * cabinLight);
      reflectedLight.directSpecular += direct * BRDF_GGX(mat3(viewMatrix) * L, geometryViewDir,
        geometryNormal, material);
    }
    float peak = max3(reflectedLight.directSpecular);
    reflectedLight.directSpecular /= 1.0 + 0.34 * cabinLight * max(peak - 0.92, 0.0);
  }
`;
