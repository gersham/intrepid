import {
  IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix3, Matrix4, Quaternion,
  ShaderMaterial, Vector3,
} from 'three';
import { randomSequence } from './textures.js';
import { exteriorLayer } from './worlds.js';
import { hullCentre } from './stations.js';

// Carve actual silhouettes. A few intersecting fracture planes take chunks
// off a battered ellipsoid. The same seed gives the same outcrop from any eye.
function fragment(random, detail) {
  const geometry = new IcosahedronGeometry(1, detail);
  const p = new Vector3(), position = geometry.attributes.position;
  const phase = random() * Math.PI * 2;
  const planes = Array.from({ length: 9 }, () => ({
    n: new Vector3(random() - .5, random() - .5, random() - .5).normalize(),
    d: .608 + .387 * random(),
  }));
  for (let i = 0; i < position.count; ++i) {
    p.fromBufferAttribute(position, i);
    const { x, y, z } = p;
    let r = 1 + .123 * Math.sin(4.6 * x + 1.7 * z + phase) * Math.cos(3.8 * y + 1.42 * x)
      + .083 * Math.sin(7.82 * y - 4.33 * z + phase) + .047 * Math.cos(11.8 * z + 8.9 * x - 2.9 * y);
    for (const { n, d } of planes) r = Math.min(r, d / Math.max(.01, p.dot(n)));
    r += .036 * Math.cos(16.16 * x + 21.82 * y + 12.71 * z + phase);
    position.setXYZ(i, x * r, y * r, z * r);
  }
  geometry.computeVertexNormals();
  // Average shared corners without splitting at the source's UV seam.
  const normals = geometry.attributes.normal;
  const byCorner = new Map(), smooth = [];
  for (let i = 0; i < position.count; ++i) {
    const key = Math.round(position.getX(i) * 4096) + 16384 *
      (Math.round(position.getY(i) * 4096) + 16384 * Math.round(position.getZ(i) * 4096));
    if (!byCorner.has(key)) byCorner.set(key, new Vector3());
    smooth.push(byCorner.get(key).add(p.fromBufferAttribute(normals, i)));
  }
  for (const n of byCorner.values()) n.normalize();
  for (let i = 0; i < normals.count; ++i) {
    p.fromBufferAttribute(normals, i).lerp(smooth[i], .793).normalize();
    normals.setXYZ(i, p.x, p.y, p.z);
  }
  return geometry;
}

const rockVertex = /* glsl */ `
  attribute vec4 motion;
  uniform mat3 bodyToWorld;
  uniform float seconds;
  varying vec3 localPoint, localNormal, stoneNormal, point;
  varying float iron;
  void main() {
    vec3 centre = instanceMatrix[3].xyz;
    // The observer flies towards -Z. A long conveyor recirculates outside
    // the near field and fades at the wrap point in front and behind.
    float range = motion.x;
    float track = mod(centre.z + range + seconds * motion.y, 2.0 * range) - range;
    centre.z = track + ${hullCentre.toFixed(4)};
    float scale = 1.0 - smoothstep(.84, 1.0, abs(track) / range);
    const vec3 pivot = vec3(0., 0., ${hullCentre.toFixed(4)});
    centre = pivot + (centre - pivot) * bodyToWorld;
    scale *= smoothstep(22.0, 87.0, length(cameraPosition - centre));
    float angle = seconds * motion.z;
    vec3 axis = normalize(vec3(.33, motion.w - .5, .57));
    vec3 a = axis * sin(angle);
    float c = cos(angle);
    mat3 rotation = mat3(c) + (1.0 - c) * outerProduct(axis, axis)
      + mat3(.0, a.z, -a.y, -a.z, .0, a.x, a.y, -a.x, .0);
    mat3 axes = mat3(instanceMatrix);
    localPoint = position + motion.w;
    localNormal = normal;
    vec3 radial = normalize(position);
    vec3 n = normalize(mix(normal, radial, .17));
    vec3 length2 = vec3(dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2]));
    stoneNormal = normalize(rotation * (axes * (n / length2)));
    point = centre + (rotation * (axes * position * scale)) * bodyToWorld;
    iron = motion.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.0);
  }
`;

const rockFragment = /* glsl */ `
  uniform sampler2D grain;
  uniform vec3 sunAxis;
  uniform mat3 bodyToWorld;
  varying vec3 localPoint, localNormal, stoneNormal, point;
  varying float iron;
  void main() {
    vec3 w = localNormal * localNormal;
    vec3 p = localPoint * 1.38;
    vec3 crust = w.x * texture2D(grain, p.zy).rga + w.y * texture2D(grain, p.xz).rga
      + w.z * texture2D(grain, p.xy).rga;
    vec3 chips = texture2D(grain, p.xz * 3.57 + p.y * vec2(-2.8, 2.1)).rgb - .5;
    vec3 basalt = mix(vec3(.147, .161, .184), vec3(.326, .212, .147), iron);
    float fracture = smoothstep(.02, .18, abs(crust.y - .48 + .31 * chips.x));
    float strata = smoothstep(.0, .27, abs(.77 * chips.r + .016));
    float rock = .22 + 1.06 * crust.r + .27 * fracture + .97 * chips.g + .19 * strata;
    vec3 n = normalize(stoneNormal + .95 * chips + .752 * (crust - .5));
    float day = max(.0, dot(n, sunAxis)) * smoothstep(-.31, .21, dot(stoneNormal, sunAxis));
    vec3 eye = normalize(bodyToWorld * (cameraPosition - point));
    float edge = pow(1.0 - clamp(dot(n, eye), .0, 1.0), 4.0);
    vec3 sky = vec3(.016, .032, .067) * (.52 + .48 * n.y + .25 * edge);
    vec3 color = basalt * rock * (sky + day * vec3(1.26, 1.11, 1.046));
    float depth = smoothstep(240.0, 1760.0, length(cameraPosition - point));
    color = mix(color, vec3(.006, .008, .014), .51 * depth);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function makeBelt(scene, grain, sunAxis, bodyToWorld = new Matrix3()) {
  const random = randomSequence(0x5077a7);
  const seconds = { value: 0 };
  const material = new ShaderMaterial({
    name: 'Carbonaceous chondrites', vertexShader: rockVertex, fragmentShader: rockFragment,
    uniforms: { grain: { value: grain }, sunAxis: { value: sunAxis }, bodyToWorld: { value: bodyToWorld }, seconds },
  });
  const rocks = [];
  const matrix = new Matrix4(), orientation = new Quaternion();
  const point = new Vector3(), scale = new Vector3(), axis = new Vector3();
  // Low and high orbits of the largest bodies bracket the ship's path.
  const pass = [[225, -79, 59, 21], [40, -162, 260, 24], [215, -53, 247, 13], [132, -158, -382, 30]];
  function swarm(detail, count, extent, far, lo, hi, anchor) {
    const geo = fragment(random, detail);
    const motion = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    geo.setAttribute('motion', motion);
    const mesh = new InstancedMesh(geo, material, count);
    mesh.name = 'Asteroid drift / ' + (rocks.length + 1);
    mesh.layers.enable(exteriorLayer);
    // Positions are advanced in the vertex shader, outside the baked bounds.
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    for (let i = 0; i < count; ++i) {
      const azimuth = 2 * Math.PI * random();
      const radius = 146 + far * random();
      point.set(radius * Math.cos(azimuth), radius * Math.sin(azimuth), (2 * random() - 1) * extent);
      let size = lo + (hi - lo) * random() ** 2;
      if (!i && anchor) {
        point.fromArray(anchor);
        size = anchor[3];
      }
      axis.set(random() - .5, random() - .5, random() - .5).normalize();
      orientation.setFromAxisAngle(axis, Math.PI * 2 * random());
      scale.set(1, .59 + random() * .719, .56 + random() * .62).multiplyScalar(size);
      mesh.setMatrixAt(i, matrix.compose(point, orientation, scale));
      motion.setXYZW(i, extent, 36 + 9 * random(), (random() - .5) * (size > 10 ? .31 : .69), random());
    }
    rocks.push(mesh);
    scene.add(mesh);
  }
  for (const boulder of pass) swarm(8, 17, 769, 383, 12, 36, boulder);
  for (let i = 0; i < 3; ++i) swarm(2, 134, 1142, 835, 3.5, 17);
  for (let i = 0; i < 2; ++i) swarm(1, 748, 1460, 1063, 1.06, 6.8);
  return {
    update(visible, time) {
      seconds.value = time;
      for (const mesh of rocks) mesh.visible = visible;
    },
    dispose() {
      for (const mesh of rocks) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
    },
  };
}
