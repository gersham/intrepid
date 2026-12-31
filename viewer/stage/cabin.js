import { Data3DTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Vector3 } from 'three';
import { design } from './stations.js';
import plan from '../../model/plan.json' with { type: 'json' };

// Pack three longitudinal runs vertically. One overlapping slice per end
// keeps filtering continuous at each seam. The wider torch rooms and the
// raised trunk over the hoists now fit a 144 × 180 × 174 texture, below the
// WebGL 2 minimum limit of 256 texels on every axis.
const density = 6;
// Include the whole swing of each leaf and the recessed seal and hinge arms.
const { pivot: [pinX, pinZ], inner, face } = design.cargoHatches;
const sweepRadius = Math.hypot(pinX - inner, pinZ - face);
export const cabinLength = 2 * Math.ceil((pinZ + sweepRadius + 0.35) / 2);
// Include the upper service grates and the inboard walls of both torches.
export const cabinWidth = 24, cabinHeight = 10, cabinRuns = 3;
const nx = cabinWidth * density, ny = cabinHeight * density, nz = cabinLength * density;
const runDepth = nz / cabinRuns;
const slice = nx * ny;
const origin = new Vector3(-cabinWidth / 2, -3, 0);
const voxels = 2 * density, stride = 2 * nx, plane = stride * 2 * ny;
const voxelIndex = (x, y, z) => Math.floor(x) + stride * Math.floor(y) + plane * Math.floor(z);

// Sample large triangles from the actual static GLB. A binary grid at twice
// probe resolution blocks transmission through partitions, cabinets and seats.
// Small fasteners, glass and luminaires are deliberately not occluders.
function traceDeck(ship, groups, depth, furniture) {
  const solid = new Uint8Array(plane * 2 * nz);
  const emitters = new Map();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const ab = new Vector3(), ac = new Vector3(), cross = new Vector3();
  const color = new Vector3(), placement = new Matrix4();
  function triangle(A, B, C, glow, record, index, deck) {
    const ab2 = A.distanceToSquared(B), ac2 = A.distanceToSquared(C), bc2 = B.distanceToSquared(C);
    // Sweep from the vertex opposite the shortest edge to keep thin bevels cheap.
    if (ab2 < bc2 && ab2 <= ac2) { const t = A; A = C; C = t; }
    else if (ac2 < bc2) { const t = A; A = B; B = t; }
    ab.subVectors(B, A);
    ac.subVectors(C, A);
    const area2 = cross.crossVectors(ab, ac).lengthSq();
    if (area2 < (glow ? 0.00000002 : 0.000006)) return;
    // Cover the broad tread and wall panels as well as the main slabs.
    // Large faces on the stern and cargo rig can reject fragments too,
    // but must never bake their movable silhouettes into the light field.
    if (record && area2 > 0.000144) record(index);
    if (!deck) return;
    const rows = Math.ceil(Math.sqrt(Math.max(ab2, ac2, bc2)) * voxels);
    const cols = Math.ceil(Math.sqrt(Math.min(ab2, ac2, bc2)) * voxels);
    const energy = glow ? Math.sqrt(area2) / ((rows + 1) * (cols + 2)) : 0;
    for (let i = 0; i <= rows; ++i) {
      const v = i / rows;
      const n = Math.ceil(cols * v);
      for (let j = 0; j <= n; ++j) {
        const w = n ? v * j / n : 0;
        const x = (A.x + ab.x * (v - w) + ac.x * w - origin.x) * voxels;
        const y = (A.y + ab.y * (v - w) + ac.y * w - origin.y) * voxels;
        const z = (A.z + ab.z * (v - w) + ac.z * w) * voxels;
        if (x < 0 || y < 0 || z < 0 || x >= stride || y >= 2 * ny || z >= 2 * nz) continue;
        if (!glow) {
          solid[voxelIndex(x, y, z)] = 1;
          continue;
        }
        const cell = Math.floor(x / 2) + nx * Math.floor(y / 2) + slice * Math.floor(z / 2);
        let lamp = emitters.get(cell);
        if (!lamp) {
          lamp = { p: new Vector3(), rgb: new Vector3(), area: 0 };
          emitters.set(cell, lamp);
        }
        lamp.p.x += x * energy;
        lamp.p.y += y * energy;
        lamp.p.z += z * energy;
        lamp.rgb.addScaledVector(color, energy);
        lamp.area += energy;
      }
    }
  }
  let transformed = new Float32Array(0);
  ship?.updateWorldMatrix(true, true);
  ship?.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry.attributes.position) return;
    // A nested primitive can have its own section below the actual hinge.
    // Never imprint a moving seat or bunk into static probes or early depth.
    let area, section;
    for (let node = mesh; node; node = node.parent) {
      if (furniture?.has(node.name)) return;
      if (area) continue;
      area = groups?.[node.name] ?? node.userData.section;
      section = node;
    }
    const deck = area?.startsWith('Crew deck /') || area?.startsWith('Vehicle deck /');
    if (!deck && !/^(Load \/|Airframe \/ (Stern$|Swing ramp$|Cargo hatch \/))/.test(area)) return;
    const mat = mesh.material;
    if (Array.isArray(mat) || !mat.visible || !mesh.visible || mat.transparent || mat.name === 'glass') return;
    const glow = mat.emissive?.getHex() > 0;
    if (glow) {
      if (mat.name.startsWith('lcd.')) color.set(0.14, 0.48, 0.98);
      else color.setFromColor(mat.emissive).multiplyScalar(Math.min(6, mat.emissiveIntensity));
    }
    const { index, attributes: { position } } = mesh.geometry;
    const count = index?.count ?? position.count;
    // Shared fittings block light at every position, but stay out of the depth
    // proxy: it holds one transform per section.
    if (mesh.isInstancedMesh && !mesh.count) return;
    const copies = mesh.isInstancedMesh ? mesh.count : 0;
    const record = !glow && !copies && !/(^|\.)(glass|canopy)$/.test(mat.name) && depth?.collect(section, mesh);
    if (!deck && !record) return;
    if (transformed.length < position.count * 3) transformed = new Float32Array(position.count * 3);
    for (let copy = 0; copy < Math.max(1, copies); ++copy) {
      placement.copy(mesh.matrixWorld);
      if (copies) {
        mesh.getMatrixAt(copy, placement);
        placement.premultiply(mesh.matrixWorld);
      }
      for (let i = 0; i < position.count; ++i) {
        a.fromBufferAttribute(position, i).applyMatrix4(placement).toArray(transformed, i * 3);
      }
      for (let i = 0; i < count; i += 3) {
        a.fromArray(transformed, (index ? index.getX(i) : i) * 3);
        b.fromArray(transformed, (index ? index.getX(i + 1) : i + 1) * 3);
        c.fromArray(transformed, (index ? index.getX(i + 2) : i + 2) * 3);
        triangle(a, b, c, glow, record, i, deck);
      }
    }
  });
  for (const lamp of emitters.values()) lamp.p.divideScalar(voxels * lamp.area).add(origin);
  return { solid, emitters };
}

// Fixtures in the model use Blender watts. Direct more of the flux into the
// working cone of each downlight than into the spill around the luminaire.
export function profile(light) {
  const overhead = light.name === 'Overhead' || light.name === 'Cabin blade';
  const transit = light.group?.includes('Transit');
  const cargo = light.group?.startsWith('Vehicle deck');
  const screen = /Console spill|Optical repeaters|Side panels|External view|Chart reflection|Telemetry|display|panorama|exterior screen|plot reflection/.test(light.name);
  let power = 1, exponent = 3;
  if (light.kind === 'SPOT') {
    // Blender's focused sources have a much higher wattage than nearby
    // diffusers. Preserve their actual full cone angle and soft penumbra.
    power = cargo ? 0.069 : 0.135;
    exponent = -Math.cos(Math.min(89, Math.max(1, (light.spot ?? 65) * 0.5)) * Math.PI / 180);
  } else if (light.kind === 'POINT') {
    power = 0.15;
    exponent = 0;
  } else if (overhead) {
    power = transit ? 1.46 : cargo ? 0.68 : 0.54;
    exponent = transit ? 14 : cargo ? 12 : 9;
    if (light.group?.includes('Service runs')) { power = 0.82; exponent = 6; }
    // Let the two existing short strips reach the vertical cabinet fronts.
    // Keep the narrow pools over the suits and the main passages.
    if (light.group?.endsWith('EVA / Suit-up') && light.position[2] < design.crossroads.suitDoor) {
      power = 0.48;
      exponent = 2;
    }
    if (light.group?.endsWith('stores / Robot bay')) { power = 0.48; exponent = 5; }
    if (light.group?.endsWith('stores / Supply room')) { power = 0.69; exponent = 3; }
    if (light.group?.includes('Command')) power = 1.2;
    if (light.group?.includes('Captain')) power = 0.68;
    if (light.group?.includes('Workshop')) power = 0.64;
    if (/Medical|laboratory/.test(light.group)) { power = 0.24; exponent = 11; }
  } else if (screen) { power = 0.24; exponent = 3; }
  else if (light.name === 'Lock head ring') { power = .68; exponent = 2; }
  else if (light.name === 'Shelf wash') { power = .77; exponent = 2; }
  else if (light.name === 'Bin strip') { power = .47; exponent = 4; }
  else if (light.name === 'Cargo pin') { power = 0.23; exponent = 2; }
  else if (light.name === 'Command pool') { power = 2.15; exponent = 4; }
  else if (light.name === 'Diagnostic') { power = 1.03; exponent = 8; }
  else if (light.name === 'Opal light') { power = 0.48; exponent = 5; }
  else if (light.name === 'Inspection') { power = 0.81; exponent = 6; }
  else if (light.name === 'Door wash') { power = 0.36; exponent = 3; }
  else if (light.name === 'Cove' || light.name === 'Lounge wall cove') { power = 0.96; exponent = 3; }
  else if (light.name === 'Lounge table pool') { power = 0.97; exponent = 9; }
  else if (cargo && light.power > 40) power = 0.32;
  const rgb = new Vector3().fromArray(light.color);
  // A diffuse blue wash from the full-height command display. Leave the
  // small station lights warm at the centres of the three work surfaces.
  if (light.name === 'Bridge panorama glow') { power=.49; exponent=2.2; }
  if (light.name === 'Bridge aft rim') power=.86;
  if (light.name === 'Bridge station pool') { power=.076; rgb.set(.97,.784,.704); }
  if (light.name === 'Bridge exit pool') power=.78;
  if (rgb.x > rgb.z * 1.25) rgb.multiply(new Vector3(1.12, 0.82, 0.63));
  else if (rgb.x < rgb.z * 0.4) rgb.lerp(new Vector3(0.69, 0.8, 1), 0.44);
  else rgb.multiply(new Vector3(0.86, 0.96, 1));
  // Freight downlights sit over four metres above the rollers. Keep the
  // long throw through the last metre of the load stations and aft sill.
  const freight = cargo && light.name === 'Bay pool' && light.group.endsWith(' freight');
  return { rgb: rgb.multiplyScalar(power * light.power), exponent, freight, stern: light.name === 'Cargo pin' };
}

// Ceiling radiance projected onto the deck. The roughness-dependent mip
// footprint turns a sharp reflected line into a soft patch on scuffed paint.
// This includes luminaires outside the viewport, unlike screen-space glints.
function ceilingMap(emitters) {
  const pixels = new Uint8ClampedArray(nx * nz * 4);
  for (const { p, rgb } of emitters.values()) {
    if (p.y < 2.0 || p.y > 2.65) continue;
    const i = 4 * (Math.floor((p.x - origin.x) * density) + nx * Math.floor(p.z * density));
    const gain = 255 * density * density / Math.max(9.5, 5 * density * density * (rgb.x + rgb.y + rgb.z) / 12);
    pixels[i] += rgb.x * gain;
    pixels[i + 1] += rgb.y * gain;
    pixels[i + 2] += rgb.z * gain;
    pixels[i + 3] = 255;
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), nx, nz);
  map.name = 'Intrepid / overhead reflectors';
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

function probeTexture(data, name) {
  const texture = new Data3DTexture(data, nx, ny * cabinRuns, runDepth + 2);
  texture.name = 'Intrepid / ' + name;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function makeCabin(ship, groups, lights, depth, furniture) {
  const { solid, emitters } = traceDeck(ship, groups, depth, furniture);
  const ceiling = ceilingMap(emitters);
  // Accumulate irradiance and its luminance-weighted first directional moment.
  // The latter distinguishes a ceiling-lit armrest from its shaded underside.
  const sums = new Float32Array(nx * ny * nz * 7);
  function add(p, rgb, range, radius2, aim, exponent) {
    const px = (p.x - origin.x) * density, py = (p.y - origin.y) * density, pz = p.z * density;
    const r = range * density;
    const x0 = Math.max(1, Math.floor(px - r)), x1 = Math.min(nx - 2, Math.floor(px + r));
    const y0 = Math.max(1, Math.floor(py - r)), y1 = Math.min(ny - 2, Math.floor(py + r));
    const z0 = Math.max(1, Math.floor(pz - r)), z1 = Math.min(nz - 2, Math.floor(pz + r));
    const luma = rgb.x * 0.24 + rgb.y * 0.65 + rgb.z * 0.11;
    const invRange = 1 / (range * range);
    for (let z = z0; z <= z1; ++z) {
      const dz = (z + 0.5 - pz) / density;
      for (let y = y0; y <= y1; ++y) {
        const dy = (y + 0.5 - py) / density;
        const yz = dz * dz + dy * dy;
        if (yz * invRange >= 1) continue;
        let i = (z * slice + y * nx + x0) * 7;
        for (let x = x0; x <= x1; ++x, i += 7) {
          const dx = (x + 0.5 - px) / density;
          const d2 = dx * dx + yz;
          const edge = 1 - d2 * invRange;
          if (edge <= 0) continue;
          const axial = aim ? aim.x * dx + aim.y * dy + aim.z * dz : 1;
          if (axial <= 0) continue;
          const d = Math.sqrt(d2 + 0.00001);
          let weight = edge * edge / (d2 + radius2);
          if (aim) {
            const cos = axial / d, c2 = cos * cos, c4 = c2 * c2;
            if (exponent < 0) {
              if (cos <= -exponent) continue;
              const t = Math.min(1, (cos + exponent) / (0.62 * (1 + exponent)));
              weight *= t * t * (3 - 2 * t) * c2 * cos;
            } else {
              const lobe = exponent === 2 ? c2 : exponent === 3 ? cos * c2 :
                exponent === 4 ? c4 : exponent === 5 ? c4 * cos :
                exponent === 6 ? c4 * c2 : exponent === 8 ? c4 * c4 :
                exponent === 10 ? c4 * c4 * c2 : Math.pow(cos, exponent);
              weight *= lobe + 0.013 * cos;
            }
            if (weight * luma < 0.014) continue;
            // Stop short of both ends so the mounting plate and the receiver
            // do not shadow themselves. Leave a little diffuse interreflection.
            const step = 1 / d;
            const sx = dx * step, sy = dy * step, sz = dz * step;
            let ix = px * 2 + sx * 1.74, iy = py * 2 + sy * 1.74, iz = pz * 2 + sz * 1.74;
            const travel = d * voxels - 3.6;
            for (let s = 0; s < travel; ++s, ix += sx, iy += sy, iz += sz) {
              if (solid[(ix | 0) + stride * (iy | 0) + plane * (iz | 0)]) {
                weight *= 0.047;
                break;
              }
            }
          }
          const moment = weight * luma * (aim ? 1 : 0.47) / d;
          sums[i] += weight * rgb.x;
          sums[i + 1] += weight * rgb.y;
          sums[i + 2] += weight * rgb.z;
          sums[i + 3] -= moment * dx;
          sums[i + 4] -= moment * dy;
          sums[i + 5] -= moment * dz;
          sums[i + 6] += weight * luma;
        }
      }
    }
  }

  for (const { p, aim, range, size, sy, beam, axis } of lights) {
    if (!beam) continue;
    if (!beam.exponent) {
      add(p, beam.rgb, Math.min(range, 2.1), 0.09 + size * size);
      continue;
    }
    // Integrate long strips along their actual length. Narrow strips light a
    // wall with a scallop, while the large opal panel has a broad footprint.
    const length = Math.max(size, sy);
    const samples = Math.min(6, Math.ceil(length / 0.84));
    const flux = beam.rgb.clone().divideScalar(samples);
    const softness = 0.13 + 0.102 * (Math.min(size, sy) ** 2 + (length / samples) ** 2);
    const reach = beam.freight ? 7.4 : aim.y < -0.93 && p.z < design.bayStairs.fore ? 3.8 : 5.9;
    // Diffuse return from the tread below the two cargo lights. The
    // reflected light catches the iron lintel above the closed pressure seal.
    if (beam.stern) {
      const patch = p.clone().addScaledVector(aim, 1.57);
      patch.x *= .80;
      patch.z -= .69;
      const up = new Vector3(-Math.sign(p.x), .96, .28).normalize();
      add(patch, beam.rgb.clone().multiplyScalar(0.76), 5.2, 1.43, up, 2);
    }
    const tap = new Vector3();
    for (let i = 0; i < samples; ++i) {
      tap.copy(p).addScaledVector(axis, ((i + 0.5) / samples - 0.5) * length);
      add(tap, flux, Math.min(range, reach), softness, aim, beam.exponent);
    }
  }
  for (const { p, rgb } of emitters.values()) {
    // Small lights not represented in the light manifest, such as the warm
    // floor guides and the cupboard indicators, still tint adjacent surfaces.
    if (rgb.lengthSq() > 0.000004) {
      const trim = p.y < 0.35 || rgb.x > 1.25 * rgb.z;
      add(p, rgb.multiplyScalar(trim ? 1.13 : 0.53), trim ? 0.60 : 0.52, 0.041);
    }
  }

  // The illuminated lintel labels are fixed to the pressure frames. Keep
  // their spill tight to the hatch, even as the split leaves slide away.
  for (const gate of plan.gates) {
    if (!gate.id.startsWith('shaft')) continue;
    // The four gates face into the store aisle from opposite ends.
    const inward = Math.sign(design.tubes.ladders[0] + design.tubes.ladders[1] - 2 * gate.z);
    const sign = new Vector3(gate.x, gate.y + 2.116, gate.z + inward * .26);
    const aim = new Vector3(0, -1, -inward * .3).normalize();
    add(sign, new Vector3(.96, 1.11, 1.34), 1.56, .13, aim, 4);
  }

  const cells = slice * cabinRuns * (runDepth + 2);
  const flux = new Uint8ClampedArray(cells * 4), direction = new Uint8ClampedArray(cells * 4);
  for (let run = 0; run < cabinRuns; ++run) {
    for (let z = 0; z < runDepth + 2; ++z) {
      const layer = Math.max(0, Math.min(z - 1 + run * runDepth, nz - 1));
      for (let y = 0; y < ny; ++y) {
        let i = (layer * slice + y * nx) * 7;
        let j = ((z * cabinRuns + run) * ny + y) * nx * 4;
        for (let x = 0; x < nx; ++x, i += 7, j += 4) {
          const energy = sums[i + 6];
          if (!energy) continue;
          const gain = 255 / (8 + Math.max(sums[i], sums[i + 1], sums[i + 2]));
          flux[j] = sums[i] * gain;
          flux[j + 1] = sums[i + 1] * gain;
          flux[j + 2] = sums[i + 2] * gain;
          flux[j + 3] = 255;
          const scale = 127.5 / energy;
          direction[j] = 127.5 + sums[i + 3] * scale;
          direction[j + 1] = 127.5 + sums[i + 4] * scale;
          direction[j + 2] = 127.5 + sums[i + 5] * scale;
          direction[j + 3] = 255;
        }
      }
    }
  }
  return {
    cabinCeiling: { value: ceiling },
    cabinFlux: { value: probeTexture(new Uint8Array(flux.buffer), 'cabin illumination') },
    cabinDirection: { value: probeTexture(new Uint8Array(direction.buffer), 'incident direction') },
  };
}

export const cabinPars = /* glsl */ `
  uniform highp sampler3D cabinFlux, cabinDirection;
  vec3 probeCoords(vec3 p) {
    vec3 q = clamp((p - vec3(${origin.x}.0, ${origin.y}.0, 0.0)) * ${density}.0,
                   vec3(0.54), vec3(${nx}.0, ${ny}.0, ${nz}.0) - 0.54);
    float run = floor(q.z / ${runDepth}.0);
    return vec3(q.x, q.y + run * ${ny}.0, q.z - run * ${runDepth}.0 + 1.0)
         / vec3(${nx}.0, ${ny * cabinRuns}.0, ${runDepth + 2}.0);
  }
`;
