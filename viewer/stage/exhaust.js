import { AdditiveBlending, BoxGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import { nozzleStation, nozzleOffset, nozzleWidth, metres } from './stations.js';

// Integrate the low-density gas inside two world-sized boxes, only over the
// pixels they cover. Dimensions and five sheet centres follow nozzle.py. The
// solid lips and vanes still occlude the bright throat on the ship itself.
export function makeExhaust(scene, grain, time) {
  const half = new Vector3(nozzleWidth / 2 + .44, 1.43, 5.85);
  const box = new BoxGeometry(2 * half.x, 2 * half.y, 2 * half.z);
  const material = new ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
    uniforms: { extent: { value: half }, grain: { value: grain }, thrust: time },
    vertexShader: /* glsl */ `
      varying vec3 entry, eye;
      void main() {
        entry = position;
        eye = cameraPosition - modelMatrix[3].xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 entry, eye;
      uniform vec3 extent;
      uniform sampler2D grain;
      uniform float thrust;
      void main() {
        vec3 ray = normalize(entry - eye);
        vec3 signs = step(vec3(0.0), ray) * 2.0 - 1.0;
        vec3 exits = (extent - entry * signs) / max(abs(ray), vec3(1e-6));
        float ds = max(0.0, min(exits.x, min(exits.y, exits.z))) / 12.0;
        vec3 p = entry + ray * (ds * 0.5);
        // Suppress undersampled throat ripples at steep incidence.
        float sharpness = 1.0 - smoothstep(0.045, 0.18, abs(ds * ray.y));
        float energy = 0.0;
        for (int j = 0; j < 12; j++) {
          float t = clamp(p.z / (2.0 * extent.z) + 0.5, 0.0, 1.0);
          vec2 uv = p.xy * vec2(0.38, 0.82) + vec2(p.z * 0.073 - thrust * 0.23, 0.11 * p.x);
          vec2 flow = textureLod(grain, uv, 1.0).rg;
          vec2 edge = abs(p.xy) / (vec2(${metres(nozzleWidth / 2 - .18)}, 0.84) + t * vec2(0.29, 0.41));
          vec2 envelope = 1.0 - smoothstep(vec2(0.45, 0.55), vec2(1.0), edge);
          float wave = 0.5 + sharpness * 0.5 * cos(19.896 * p.y + 1.25 * (flow.g - 0.5));
          float jet = pow(1.0 - t, 3.5) * smoothstep(0.0, 0.026, t);
          float strength = (0.006 + 0.042 * pow(wave, 4.0)) * (0.35 + flow.r);
          energy += ds * jet * envelope.x * envelope.y * strength;
          p += ray * ds;
        }
        gl_FragColor = vec4(energy * vec3(0.006, 0.18, 1.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const jets = [-1, 1].map(side => {
    const mesh = new Mesh(box, material);
    mesh.name = side < 0 ? 'Port discharge' : 'Starboard discharge';
    mesh.position.set(side * nozzleOffset, 1.25, nozzleStation + 0.024 + half.z);
    mesh.raycast = () => {};
    scene.add(mesh);
    return mesh;
  });
  return {
    update(inFlight) {
      for (const jet of jets) jet.visible = inFlight;
    },
    dispose() {
      scene.remove(...jets);
      box.dispose();
      material.dispose();
    },
  };
}
