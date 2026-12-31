// Run from stage/ with the viewer dependencies resolvable by esbuild:
// esbuild verify.js --bundle --platform=node --format=cjs --loader:.jpg=binary | node
// Set STAGE_GLES=1 EGL_PLATFORM=surfaceless for a second compiler. Neither
// path draws pixels. Three assembles the actual WebGL 2 shader pairs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import {
  AgXToneMapping, BufferGeometry, Color, DataUtils, DoubleSide, Group, LinearSRGBColorSpace,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Scene, ShaderLib,
  SRGBColorSpace, Texture, Vector3,
} from 'three';
import { WebGLProgram } from 'three/src/renderers/webgl/WebGLProgram.js';
import { createStage } from './index.js';
import { makeSky } from './sky.js';
import { makeBelt } from './belt.js';
import { makeSlipstream } from './slipstream.js';
import { makeDisplays } from './displays.js';
import { environmentFor, exteriorLayer } from './worlds.js';
import { makeOptics } from './optics.js';
import { makeExhaust } from './exhaust.js';
import { makeBerth } from './berth.js';
import { workLights } from './worklights.js';
import { hullCentre, nozzleStation, nozzleWidth, rampStation, rampToe, design } from './stations.js';
import { makeGrain, makeEnvironment } from './textures.js';
import { makeLamps } from './lamps.js';
import { finishShip } from './materials.js';

function pair(material, { clipped = false, reverse = false, hdr = true, spots = 0, instancing = false } = {}) {
  const lib = material.isShaderMaterial ? material : material.isMeshBasicMaterial ? ShaderLib.basic : ShaderLib.standard;
  const spec = {
    uniforms: {}, defines: material.defines, precision: 'highp', instancing,
    vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader,
    shaderType: material.type, shaderName: material.name,
    numSunLights: 0, numDirLights: 2, numSpotLights: spots, numRectAreaLights: 0,
    fog: !!spots, useFog: !!spots, fogExp2: !!spots,
    numPointLights: 0, numHemiLights: 1, numLightProbeGrids: 0,
    numSunLightShadows: 0, numDirLightShadows: 1, numPointLightShadows: 0,
    numSpotLightShadows: 0, numSpotLightShadowsWithMaps: 0, numSpotLightMaps: 0,
    numClippingPlanes: clipped ? 1 : 0, numClipIntersection: 0,
    shadowMapType: PCFShadowMap, shadowMapEnabled: true,
    envMap: !!material.isMeshStandardMaterial && hdr, envMapMaxLod: 5, envMapSize: 256,
    envMapPMREM: !!material.isMeshStandardMaterial && hdr, doubleSided: material.side === DoubleSide,
    map: !!material.map, mapUv: material.map ? 'uv' : false,
    normalMap: !!material.normalMap, normalMapTangentSpace: !!material.normalMap,
    vertexTangents: !!material.normalMap, flatShading: false,
    normalMapUv: material.normalMap ? 'uv' : false,
    metalnessMap: !!material.metalnessMap, metalnessMapUv: material.metalnessMap ? 'uv' : false,
    roughnessMap: !!material.roughnessMap, roughnessMapUv: material.roughnessMap ? 'uv' : false,
    vertexColors: material.vertexColors, vertexAlphas: material.vertexColors,
    reversedDepthBuffer: reverse, toneMapping: hdr ? NoToneMapping : AgXToneMapping,
    outputColorSpace: hdr ? LinearSRGBColorSpace : SRGBColorSpace,
  };
  material.onBeforeCompile(spec);
  const sources = {};
  const recorder = {
    VERTEX_SHADER: 'vert', FRAGMENT_SHADER: 'frag',
    createShader: type => type, shaderSource: (type, code) => { sources[type] = code; },
    createProgram() {}, compileShader() {}, attachShader() {}, linkProgram() {},
  };
  new WebGLProgram({ getContext: () => recorder }, '', spec, {});
  return { ...sources, uniforms: spec.uniforms };
}

const gl = process.env.STAGE_GLES
  ? createRequire(process.cwd() + '/verify.js')('node-gles-webgl2').createWebGLRenderingContext({
      majorVersion: 3, minorVersion: 0, width: 1, height: 1,
    })
  : null;
let compiled = 0;
function link(material, options) {
  const { vert, frag, uniforms } = pair(material, options);
  if (gl) {
    const program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      assert(gl.getShaderParameter(shader, gl.COMPILE_STATUS), gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    assert(gl.getProgramParameter(program, gl.LINK_STATUS), gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
  }
  const dir = mkdtempSync('./.glsl-');
  try {
    const paths = [dir + '/test.vert', dir + '/test.frag'];
    writeFileSync(paths[0], vert);
    writeFileSync(paths[1], frag);
    // glslang reserves 'average' for an extension, Three uses it as a
    // function name. Only the offline validator needs this macro alias.
    const result = spawnSync('glslangValidator', ['-l', '-Daverage=threeAverage', ...paths], { encoding: 'utf8' });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, material.name + '\n' + result.stdout + result.stderr);
    compiled++;
    return uniforms;
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const scene = new Scene();
const grain = makeGrain(), environment = makeEnvironment();
assert.deepEqual(grain.image.data, makeGrain().image.data);
for (const channel of environment.image.data) assert(Number.isFinite(DataUtils.fromHalfFloat(channel)));
const sun = new Vector3(51, 44, -65).normalize();
const sky = makeSky(scene, grain, sun);
for (const object of scene.children) {
  assert(object.frustumCulled);
  link(object.material);
  link(object.material, { hdr: false, reverse: true });
}
const eye = new Vector3(-64, 51, -39);
sky.update(eye, true);
assert(scene.children.every(n => n.position.equals(eye)));
assert(!scene.children.find(n => n.isPoints).visible);
sky.update(eye, false);
assert(scene.children.find(n => n.isPoints).visible);
assert.equal(environmentFor({}), 'earth');
assert.equal(environmentFor({ environment: 'unknown' }), 'earth');
assert.equal(environmentFor({ landed: true }), 'berth');
const orbitSky = scene.getObjectByName('Orbital sky');
for (const place of ['moon', 'rings', 'deep', 'belt', 'rocky', 'warp', 'jovian', 'atmosphere']) {
  assert.equal(environmentFor({ environment: place }), place);
  sky.update(eye, false, false, place, 6.5, true);
  assert.equal(orbitSky.material.uniforms.seconds.value, 6.5);
  assert.equal(orbitSky.material.uniforms.giantWeather.value, place === 'jovian');
  assert.equal(scene.getObjectByName('Fixed stars').visible, !['jovian', 'atmosphere', 'warp', 'rocky'].includes(place));
  link(orbitSky.material);
  link(orbitSky.material, { hdr: false, reverse: true });
}
const output = { name: 'main' };
let destination = output, wallPasses = 0;
const displayRenderer = {
  shadowMap: { needsUpdate: true }, capabilities: { maxTextureSize: 4096 },
  getRenderTarget: () => destination, setRenderTarget: target => { destination = target; },
  render(mesh) {
    assert.equal(mesh, orbitSky);
    assert(destination.width * destination.height < 851000);
  },
};
sky.prepareWeather(displayRenderer, new PerspectiveCamera(), { x: 2560, y: 1440 }, false, true);
assert.equal(destination, output);
assert(displayRenderer.shadowMap.needsUpdate);
assert(orbitSky.material.uniforms.cloudLayer);
link(orbitSky.material);
const belt = makeBelt(scene, grain, sun), flow = makeSlipstream(scene, grain);
belt.update(true, 2.6);
flow.update('jovian', 2.6, true);
const rocks = scene.children.filter(n => n.isInstancedMesh);
assert(rocks.length > 1 && rocks.every(n => n.visible && n.layers.isEnabled(exteriorLayer)));
link(rocks[0].material, { instancing: true });
link(rocks[0].material, { instancing: true, reverse: true, hdr: false });
const collection = scene.getObjectByName('Port and starboard collection');
const mist = scene.getObjectByName('Cloud wisps');
assert(collection.visible && mist.visible);
link(collection.material);
link(mist.material, { reverse: true, hdr: false });
flow.update('jovian', 3, false);
assert(!collection.visible && mist.visible);
flow.update('atmosphere', 4);
assert(!collection.visible && mist.visible);
flow.dispose();
belt.dispose();
sky.dispose();
assert.equal(scene.children.length, 0);

// A still stores meshopt's scale and crop. The render target has a bottom
// origin, so its vertical flip must be applied after the packed UV transform.
const panelMap = new Texture();
panelMap.flipY = false;
panelMap.repeat.set(4, 3);
panelMap.offset.set(0, .125);
const wall = new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ name: 'lcd.panorama', map: panelMap }));
wall.position.set(0, 1, 31);
const observer = new PerspectiveCamera(60, 1.8, .024, 2400);
observer.position.set(0, 1, 35);
observer.updateMatrixWorld();
const displays = makeDisplays(wall, displayRenderer, true);
function drawWall(camera) {
  assert(camera.layers.isEnabled(exteriorLayer) && !camera.layers.isEnabled(0));
  assert(!displayRenderer.shadowMap.needsUpdate && destination.texture.isRenderTargetTexture);
  wallPasses++;
}
displays.update(observer, 'moon', 'orbit', 1, false, drawWall);
assert.equal(wallPasses, 0);
displays.update(observer, 'moon', 'walk', 1, false, drawWall);
assert.equal(wallPasses, 1);
assert.equal(destination, output);
assert(displayRenderer.shadowMap.needsUpdate);
assert.equal(wall.material.map.matrix.elements[4], -3);
assert.equal(wall.material.map.matrix.elements[7], .875);
displays.update(observer, 'moon', 'walk', 1.001, false, drawWall);
assert.equal(wallPasses, 1);
displays.update(observer, 'jovian', 'walk', 1.002, false, drawWall);
assert.equal(wallPasses, 2);
displays.update(observer, 'earth', 'walk', 2, false, drawWall);
assert.equal(wall.material.map, panelMap);
displays.dispose();
wall.geometry.dispose();
wall.material.dispose();
panelMap.dispose();

const exhaust = makeExhaust(scene, grain, { value: 0 });
assert.equal(scene.children.length, 2);
for (const jet of scene.children) {
  const { offset, exitWidth, exitInset } = design.engine;
  const x = Math.abs(jet.position.x);
  assert(Math.abs(x + nozzleWidth / 2 - (offset + exitWidth / 2)) < 1e-6);
  assert(Math.abs(x - nozzleWidth / 2 - (offset - exitWidth / 2 + exitInset)) < 1e-6);
  assert(Math.abs(jet.geometry.parameters.width - nozzleWidth - .88) < 1e-6);
  assert(Math.abs(jet.position.z - jet.geometry.parameters.depth / 2 - nozzleStation - .024) < 1e-6);
}
link(scene.children[0].material);
link(scene.children[1].material, { hdr: false, reverse: true });
exhaust.update(false);
assert(scene.children.every(jet => !jet.visible));
exhaust.dispose();
assert.equal(scene.children.length, 0);

const berth = makeBerth(scene, grain);
const pad = scene.getObjectByName('Survey berth');
const fixtures = pad.children.filter(n => n.isSpotLight);
const spots = fixtures.length;
assert.equal(spots, 15);
// Switch the same material back to an already-compiled berth program.
// Both view-space and cabin lamp arrays follow Three's light refresh.
{
  const source = { value: [], needsUpdate: false };
  const uniforms = { spotLights: source, ambientLightColor: source, lampAim: { value: [] } };
  const shader = { fragmentShader: '#include <lights_fragment_begin>', uniforms, numSpotLights: 0 };
  workLights(shader);
  assert(!uniforms.workSpots.needsUpdate && !uniforms.lampAim.needsUpdate);
  assert.equal(uniforms.workSpots.value.length, 0);
  const light = { position: new Vector3(1, 2, 3), distance: 4, direction: new Vector3(5, 6, 7), decay: 8,
    color: new Color(9, 10, 11), coneCos: .5, penumbraCos: .75 };
  source.value = [light, light];
  source.needsUpdate = true;
  assert(uniforms.workSpots.needsUpdate && uniforms.lampAim.needsUpdate);
  assert.deepEqual([...uniforms.workSpots.value.slice(16)], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, .5, .75, 0, 0, 0]);
  light.position.y -= 3;
  assert.equal(uniforms.workSpots.value[1], -1);
  for (const option of ['numSpotLightShadows', 'numSpotLightMaps']) {
    const fallback = { ...shader, uniforms: { spotLights: source }, numSpotLights: 2, [option]: 1 };
    workLights(fallback);
    assert.equal(fallback.fragmentShader, '#include <lights_fragment_begin>');
  }
}
// Sample the boundary of each real cone and its tip. A gap in the three
// station ranges must never cut the long throw of an angled ramp lamp.
const { x: foreEnd, y: keelStart, z: keelEnd, w: rampStart } = berth.bands;
assert(foreEnd < keelStart && keelEnd < design.bayStairs.station && rampStart > design.bayStairs.station);
for (const light of fixtures) {
  const direction = light.target.position.clone().sub(light.position).normalize();
  const edge = new Vector3(1, 0, 0).cross(direction).normalize();
  for (let i = 0; i <= 64; ++i) {
    const ray = direction.clone().applyAxisAngle(edge, light.angle).applyAxisAngle(direction, i * Math.PI / 32);
    const z = light.position.z + ray.z * (i ? light.distance : 0);
    assert(z <= foreEnd || z >= rampStart || (z >= keelStart && z <= keelEnd));
  }
}
const reflected=fixtures.find(n=>n.position.y===design.groundElevation+.04);
assert(reflected && reflected.target.position.y===-design.lift.keelDepth);
for (const side of [-1, 1]) {
  const bounce=fixtures.find(n=>n.position.x===4.215*side);
  assert(bounce && bounce.target.position.x===4.941*side && bounce.target.position.z===43.7);
  for (const [x, z, targetZ] of [[4.364, 4.114, 6.336], [2.629, 8.393, 9.281], [1.68, 2.27, 2.35], [5.733, 2.258, 4.76]]) {
    const lamp = fixtures.find(n => n.position.x === x * side);
    assert(lamp);
    assert.equal(lamp.position.z, rampStation + z);
    assert.equal(lamp.target.position.z, rampStation + targetZ);
  }
}
const ground = pad.children.find(n => n.isMesh);
assert.equal(ground.position.y, design.groundElevation - .002);
const padUniforms = link(ground.material, { spots });
link(ground.material, { spots, hdr: false, reverse: true });
berth.update(true, design.lift.travel, 1);
assert(pad.visible && scene.fog?.isFogExp2);
assert.equal(padUniforms.rampContact.value, 1);
assert.equal(padUniforms.airlockDrop.value, 1);
berth.update(true, 0, .9);
assert(Math.abs(padUniforms.rampContact.value - .5) < 1e-6);
berth.update(false);
assert(!pad.visible && !scene.fog && !padUniforms.rampContact.value && !padUniforms.airlockDrop.value);
berth.update(true);
berth.dispose();
assert.equal(scene.fog, null);
assert.equal(scene.children.length, 0);

const passes = new Set();
const optics = makeOptics({
  capabilities: { reversedDepthBuffer: true },
  getContext: () => ({ getInternalformatParameter: () => [4] }),
  setRenderTarget() {},
  render: mesh => { if (mesh.material) passes.add(mesh.material); },
});
optics.resize(1920, 1080, true);
optics.render(scene, null, false);
assert.equal(passes.size, 3);
assert.equal([...passes].find(m => m.uniforms.diffusion).uniforms.smoothEdges.value, false);
for (const mat of passes) {
  link(mat, { hdr: !mat.uniforms.diffusion });
  if (mat.uniforms.viewDepth) link(mat, { reverse: true });
}
optics.resize(3840, 2160, true);
optics.render(scene, new PerspectiveCamera(), true);
assert([...passes].find(m => m.uniforms.diffusion).uniforms.smoothEdges.value);
optics.render(scene, new PerspectiveCamera(), .5);
const lens = [...passes].find(m => m.uniforms.diffusion).uniforms;
assert.equal(lens.diffusion.value, .88);
assert.equal(lens.cabin.value, .5);
assert.equal([...passes].find(m => m.uniforms.contact).uniforms.contact.value, .5);
optics.dispose();

const meta = JSON.parse(readFileSync('../payload/manifest.json'));
const lamps = makeLamps(meta.lights);
const plane = new Plane(new Vector3(0, -1, 0), 1.745);
const ship = new Group(), materialByName = new Map();
const blob = readFileSync('../payload/Intrepid.glb');
const doc = JSON.parse(blob.subarray(20, 20 + blob.readUInt32LE(12)));
const occluded = new Set(doc.meshes.flatMap(m => m.primitives)
  .filter(p => p.attributes.COLOR_0 !== undefined).map(p => doc.materials[p.material].name));
const sources = [];
for (const m of doc.materials) {
  // glTF omits factors equal to one, especially for textured surfaces.
  const spec = m.pbrMetallicRoughness ?? {};
  const mat = new MeshStandardMaterial({
    name: m.name, side: DoubleSide, vertexColors: occluded.has(m.name),
    metalness: spec.metallicFactor ?? 1, roughness: spec.roughnessFactor ?? 1,
    color: new Color().fromArray(spec.baseColorFactor ?? [1, 1, 1]),
  });
  if (spec.baseColorTexture) mat.map = new Texture();
  if (spec.metallicRoughnessTexture) mat.roughnessMap = mat.metalnessMap = new Texture();
  if (m.normalTexture) mat.normalMap = new Texture();
  if (m.emissiveFactor) mat.emissive.fromArray(m.emissiveFactor);
  mat.emissiveIntensity = m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
  if (m.emissiveTexture) mat.emissiveMap = new Texture();
  sources.push(mat);
  ship.add(new Mesh(new BufferGeometry(), mat));
}
const finish = finishShip(ship, grain, lamps, 8, [plane]);
ship.traverse(n => {
  if (!n.isMesh) return;
  assert.equal(n.material.clippingPlanes[0], plane);
  assert(n.frustumCulled);
  materialByName.set(n.material.name, n.material);
});
for (const name of ['hull.shell', 'hull.mustard', 'metal', 'glass', 'arc', 'lcd.panorama','lcd.horizon', 'lcd.9', 'navR']) {
  const material = materialByName.get(name);
  assert(material, name);
  link(material, { hdr: false });
  link(material, { clipped: true, reverse: true });
  if (material.isMeshStandardMaterial) link(material, { spots });
}
// A shared fitting is drawn with the instance matrix applied before the
// fragment shader receives its world-space point and normal.
const suit = materialByName.get('surfaceSuit');
assert(suit.map && suit.normalMap && suit.roughnessMap && suit.metalnessMap);
link(suit, { instancing: true, spots });
link(suit, { clipped: true, reverse: true });
link(materialByName.get('metal'), { instancing: true, spots });
link(materialByName.get('metal'), { instancing: true, clipped: true, reverse: true });
assert.match(pair(materialByName.get('metal'), { spots }).frag, /if \(directLight\.visible\) \{\s+RE_Direct/);
// Wear belongs to working equipment alone. The fourth component is a height.
const wear = material => new Vector3().copy(pair(material).uniforms.service.value).length();
assert.equal(wear(materialByName.get('metal')), 0);
for (const prefix of ['bot.', 'truck.']) {
  const part = [...materialByName.values()].find(m => m.name.startsWith(prefix) && m.isMeshStandardMaterial);
  assert(wear(part) > 0);
  link(part, { spots, instancing: true });
  link(part, { hdr: false, reverse: true });
}
for (const [name, material] of materialByName) {
  if (name.startsWith('hull.')) {
    const { uniforms, frag } = pair(material);
    assert.doesNotMatch(frag, /\blivery\s*\(/, 'The exported hull already includes its markings');
    assert.equal(uniforms.finishFlags.value.x, 0, name);
    if (name === 'hull.mustard') {
      assert.equal(uniforms.finishFlags.value.y, 1);
      assert(material.polygonOffset && material.polygonOffsetUnits < 0);
      assert(material.color.equals(sources.find(s => s.name === name).color));
    }
    assert.equal(uniforms.lampField, lamps.uniforms.lampField);
  }
  if (name === 'lcd.9') {
    const { uniforms, frag } = pair(material);
    assert.equal(uniforms.monitorTime, finish.time);
    assert.match(frag, /fract\(monitorTime/);
    assert.notEqual(material.customProgramCacheKey(), materialByName.get('lcd.horizon').customProgramCacheKey());
  }
  if (name.startsWith('lcd.')) assert.equal(material.map, sources.find(s => s.name === name).emissiveMap);
}
const bridge = new Vector3(0, 1.67, design.bridge.crewStation), ahead = new Vector3(0, 0, 1);
for (const quality of [true, false]) {
  lamps.update(bridge, ahead, true, quality);
  assert.equal(lamps.uniforms.lampCount.value, quality ? 6 : 4);
  assert(lamps.uniforms.lampFlux.value[0].x > 0);
  for (const v of lamps.uniforms.lampCentre.value) assert(v.toArray().every(Number.isFinite));
}
for (const [landed,stroke,want] of [[true,0,0],[true,1,1],[false,1,0]]) {
  lamps.update(eye, ahead, false, false, 0, 0, 0, landed, stroke);
  assert.equal(lamps.uniforms.workLights.value,want);
}
lamps.update(eye, ahead, false, false);
assert.equal(lamps.uniforms.lampCount.value, 0);
finish.dispose();
ship.children.forEach((n, i) => assert.equal(n.material, sources[i]));
lamps.dispose();
environment.dispose();
grain.dispose();
if (gl) {
  // Native renderer construction only. Stub submission and fail if any
  // triangles are actually sent to GL. This test checks the stage lifecycle.
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    Object.defineProperty(gl, name, { value: () => assert.fail('Graphics submission during unit test') });
  }
  // The native addon identifies framebuffers by integer. Three expects
  // distinct object handles, like those provided by browsers.
  const createFramebuffer = gl.createFramebuffer.bind(gl);
  Object.defineProperty(gl, 'createFramebuffer', { value: () => ({ id: createFramebuffer() }) });
  for (const [method, i] of [['bindFramebuffer', 1], ['deleteFramebuffer', 0], ['isFramebuffer', 0]]) {
    const fn = gl[method].bind(gl);
    Object.defineProperty(gl, method, { value: (...args) => {
      args[i] = args[i]?.id ?? args[i];
      return fn(...args);
    } });
  }
  const canvas = gl.canvas = {
    getContext: () => gl, width: 300, height: 150, style: {},
    addEventListener() {}, removeEventListener() {}, setAttribute() {},
  };
  const state = { mode: 'orbit', section: 1.745, quality: 'balanced', ghost: false, turret: true };
  const camera = new PerspectiveCamera(42, 1.7, 0.067, 2400);
  camera.position.copy(eye);
  camera.lookAt(0, 1.1, hullCentre);
  const stage = createStage({ canvas, camera, state });
  stage.renderer.render = () => {};
  const bind = stage.renderer.setRenderTarget.bind(stage.renderer);
  stage.renderer.setRenderTarget = target => {
    bind(target);
    if (target) assert.equal(gl.checkFramebufferStatus(gl.FRAMEBUFFER), gl.FRAMEBUFFER_COMPLETE);
  };
  stage.resize(1024, 576, 2);
  assert.equal(canvas.width, 1536);
  assert.deepEqual(canvas.style, {});
  stage.resize(128, 72, 2);
  assert(stage.scene.children.some(n => n.name === 'Orbital sky'));
  assert.equal(stage.scene.getObjectByName('Sun').target.position.z, hullCentre);
  stage.render(0, state);
  state.landed = true;
  stage.render(0, state);
  const preview = stage.scene.getObjectByName('Survey berth');
  assert(preview.visible && stage.scene.fog);
  state.landed = false;
  // Exercise the motion contract while a replacement mesh is still baking.
  // Once exported, run these checks against the actual pivots and names.
  if (!meta.deployment?.cargo) {
    const cargo = [-1, 1].map(side => {
      const name = 'freight' + side;
      meta.groups[name] = 'Test hatch / ' + side;
      const { inner, outer, sill, height, face } = design.cargoHatches;
      const [lo, hi] = side > 0 ? [inner, outer] : [-outer, -inner];
      meta.bounds[name] = [[lo, sill, face - .35], [hi, sill + height, face]];
      return { name, angle: side * design.cargoHatches.swing * Math.PI / 180 };
    });
    meta.deployment = { ...meta.deployment, cargo };
  }
  assert.equal(meta.deployment.cargo.length, 2);
  // Intentionally put each stowed box wholly above a low section cut. The
  // hinge may lower its cushion into view below its original bounds.
  const folding = [
    ['Accommodation / Quarters', 'Berth 01', 'bunks'],
    ['Command', 'Bridge / Crash seat 01 pan', 'bridgeSeats'],
    ['Workshop', 'Crash seat 05 pan', 'shopSeats'],
  ].map(([room, label, kind], i) => {
    const name = 'test-fitting-' + i;
    const parent = 'Crew deck / ' + room;
    const owner = Object.keys(meta.groups).find(k => meta.groups[k] === parent);
    assert(owner);
    const [[x,,z], [x1,,z1]] = meta.bounds[owner];
    meta.bounds[name] = [[x, 1.6, z], [x + .1, 2, z + .1]];
    meta.groups[name] = parent + ' / ' + label;
    return { name, kind, parent, roomCentre: new Vector3((x + x1) / 2, 1.5, (z + z1) / 2) };
  });
  meta.deployment.cabin = [...(meta.deployment.cabin ?? []), ...folding];
  const nodes = {};
  for (const [name, area] of Object.entries(meta.groups)) {
    const part = new Group();
    part.name = name;
    ship.add(part);
    nodes[area] = part;
  }
  // The moving and fixed meshes share the same source material. Their
  // procedural texture coordinates must use different spaces.
  const hinges = [meta.deployment.cargo[0].name, folding[0].name];
  const finishes = ['hull.shell', 'metal'];
  const panels = hinges.map((name, i) => {
    const mesh = new Mesh(new BufferGeometry(), sources.find(source => source.name === finishes[i]));
    ship.getObjectByName(name).add(mesh);
    return mesh;
  });
  stage.scene.add(ship);
  const outpost = new Group();
  stage.mount(ship, meta, outpost);
  assert(!preview.parent && !stage.scene.fog);
  assert.equal(stage.scene.children.filter(n => n.name === 'Survey berth').length, 1);
  assert.equal(outpost.parent, stage.scene.getObjectByName('Survey berth'));
  for (const mesh of panels) {
    const fixed = ship.children.find(n => n.material?.name === mesh.material.name);
    assert(!fixed.material.defines.ARTICULATED);
    assert.equal(mesh.material.defines.ARTICULATED, 1);
    link(mesh.material, { clipped: true, reverse: true });
    link(mesh.material, { hdr: false, spots });
  }
  // Several moving parts in one mesh carry their own axes per vertex.
  {
    const own = new Group(), node = new Group();
    node.name = 'hinged';
    const pair = ['metal', 'rubber'].map(name => new Mesh(new BufferGeometry(), sources.find(source => source.name === name)));
    own.add(node.add(...pair));
    const set = finishShip(own, grain, lamps, 8, [plane], new Set(['hinged']));
    for (const { material } of pair) {
      const joined = set.joined(material);
      assert.notEqual(joined, material);
      assert.equal(joined, set.joined(material));
      assert.deepEqual(joined.defines, { ...material.defines, JOINED: 1 });
      assert.equal(joined.clippingPlanes[0], plane);
      link(joined, { spots });
      link(joined, { clipped: true, reverse: true, hdr: false });
    }
    set.dispose();
    assert.equal(pair[0].material, sources.find(source => source.name === 'metal'));
  }
  stage.render(0, state);
  assert(!nodes['Crew deck / Command'].visible);
  const magazines = design.missionBays.map(({ id }) => nodes['Machinery / Magazine ' + id]);
  assert.equal(magazines.length, 3);
  assert(magazines.every(m => m?.visible), 'every magazine section shows in the exterior view');
  assert(folding.every(part => !ship.getObjectByName(part.name).visible));
  stage.renderer.shadowMap.needsUpdate = false;
  stage.render(0.016, state);
  assert(!stage.renderer.shadowMap.needsUpdate);
  ship.getObjectByName(meta.doors[0].name).rotation.z = 0.2;
  stage.render(0.016, state);
  assert(stage.renderer.shadowMap.needsUpdate);
  state.landed = true;
  state.pose = { cargo: 0 };
  state.rampProgress = 0;
  stage.render(0.016, state);
  const landed = stage.scene.getObjectByName('Survey berth');
  assert(landed.visible);
  const paint = pair(landed.children.find(n => n.isMesh).material, { spots }).uniforms;
  const hull = pair(ship.children.find(n => n.material?.name === 'hull.shell').material).uniforms;
  const leaf = meta.landing.find(part => part.leaf);
  assert.equal(hull.rampOpen.value, 0);
  assert(Math.abs(hull.rampRise.value - design.ramp[1] * Math.sin(leaf.stow)) < 1e-6);
  const tip = new Vector3(0, 0, design.ramp[1]), axle = new Vector3(1, 0, 0);
  const rampPanel = ship.getObjectByName(leaf.name);
  // Measure the clear height from the transformed end of the ramp, including
  // the hold at fully open as the toe travels below the vehicle deck.
  for (let i = 0; i <= 128; ++i) {
    const t = state.rampProgress = 1 - Math.abs(i / 64 - 1);
    rampPanel.rotation.x = t * t * (3 - 2 * t) * leaf.angle;
    const rise = tip.clone().applyAxisAngle(axle, -leaf.stow).applyQuaternion(rampPanel.quaternion).y;
    stage.render(0, state);
    assert(Math.abs(hull.rampOpen.value - (1 - Math.max(0, rise) / hull.rampRise.value)) < 1e-6);
    assert.equal(hull.cargoOpen.value, 0);
    assert.equal(hull.cabinLight.value, 0);
  }
  for (const hatch of meta.deployment.cargo) {
    const leaf = ship.getObjectByName(hatch.name);
    assert(leaf.visible && Number.isFinite(hatch.angle));
    for (const amount of [.18, .72, .45, 1, 0]) {
      state.pose.cargo = amount;
      leaf.rotation.y = amount * hatch.angle;
      stage.renderer.shadowMap.needsUpdate = false;
      stage.render(.016, state);
      assert(stage.renderer.shadowMap.needsUpdate, 'Cargo movement must refresh the cached shadow');
      assert.equal(hull.cargoOpen.value > 0, amount > 0);
      assert.equal(hull.rampOpen.value, 0);
      stage.renderer.shadowMap.needsUpdate = false;
      stage.render(.016, state);
      assert(!stage.renderer.shadowMap.needsUpdate, 'A stationary door can reuse its shadow');
    }
  }
  state.mode = 'walk';
  state.zone = 'deck';
  state.pose.cargo = 1;
  camera.position.set(6, -1, design.cargoHatches.station - 1.75);
  stage.render(.016, state);
  assert(hull.cabinLight.value && hull.cargoOpen.value === 1 && paint.rampContact.value === 0);
  assert(meta.deployment.cargo.every(h => ship.getObjectByName(h.name).visible));
  assert(nodes['Airframe / Stern'].visible && nodes['Vehicle deck / Hold'].visible);
  state.zone = 'ramp';
  state.rampProgress = 1;
  const sun = stage.scene.getObjectByName('Sun');
  const sweep = i => {
    camera.position.set(0, -1, rampStation - .67 + (rampToe - rampStation + .67) * i / 96);
    stage.render(.016, state);
    return [hull.cabinLight.value, stage.renderer.toneMappingExposure, sun.intensity,
      sun.shadow.intensity, stage.scene.environmentIntensity];
  };
  const descent = Array.from({ length: 97 }, (_, i) => sweep(i));
  assert.equal(descent[0][0], 1);
  assert.equal(descent.at(-1)[0], 0);
  assert(hull.rampOpen.value === 1 && paint.rampContact.value === 1 && stage.renderer.shadowMap.needsUpdate);
  for (let i = 96; i >= 0; i--) {
    assert.deepEqual(sweep(i), descent[i], 'Changing direction must not change the lighting at the same point');
    if (!i) break;
    const previous = descent[i - 1];
    for (const [j, value] of descent[i].entries()) {
      const change = (value - previous[j]) / (descent.at(-1)[j] - descent[0][j]);
      assert(change >= 0 && change < .031, 'Light and lens must change continuously across the ramp');
    }
  }
  state.landed = false;
  // Culling must preserve the controller's A/C patrol fit across view changes.
  const patrol = design.missionBays.map(bay => bay.default === 'missiles');
  assert.deepEqual(patrol, [true, false, true]);
  magazines.forEach((m, i) => { m.visible = patrol[i]; });
  state.mode = 'cutaway';
  stage.render(0.016, state);
  assert(!landed.visible && !hull.cargoOpen.value && !hull.rampOpen.value);
  const clip = ship.children[0].material.clippingPlanes[0];
  assert(stage.renderer.localClippingEnabled && nodes['Crew deck / Command'].visible);
  assert.deepEqual(magazines.map(m => m.visible), patrol);
  for (const m of magazines) {
    const [low] = meta.bounds[m.name];
    assert(clip.distanceToPoint(new Vector3(...low)) < 0, 'cartridge lies above the crew deck cut');
  }
  assert(!nodes['Airframe / Magazine / Coaming'].visible, 'fixed coaming culled above the section');
  assert(clip.distanceToPoint(new Vector3(0, 1, 12)) > 0);
  assert(clip.distanceToPoint(new Vector3(0, 2, 12)) < 0);
  state.section = .65;
  for (const part of folding) ship.getObjectByName(part.name).rotation.z = Math.PI / 2;
  stage.render(.016, state);
  for (const part of folding) assert(ship.getObjectByName(part.name).visible, part.name);
  state.section = -1;
  stage.render(0.016, state);
  assert.equal(clip.constant, -1);
  assert(!nodes['Crew deck / Command'].visible && nodes['Vehicle deck / Hold'].visible);
  state.quality = 'high';
  state.mode = 'walk';
  for (const part of folding) {
    camera.position.copy(part.roomCentre);
    stage.render(.016, state);
    assert(nodes[part.parent].visible && ship.getObjectByName(part.name).visible, part.name);
  }
  camera.position.copy(bridge);
  stage.render(0.016, state);
  assert(!stage.renderer.localClippingEnabled && nodes['Crew deck / Command'].visible);
  assert.equal(canvas.width, 256);
  assert.deepEqual(magazines.map(m => m.visible), patrol);
  for (const m of magazines) m.visible = true;
  state.ghost = true;
  stage.render(0.016, state);
  assert(Object.values(nodes).every(n => n.visible));
  stage.dispose();
  assert(Object.values(nodes).every(n => n.visible));
  assert.equal(ship.children[0].material, sources[0]);
  for (const mesh of panels) assert(sources.includes(mesh.material));
  assert.equal(gl.getError(), gl.NO_ERROR);
  gl.destroy();
}
console.log('Passed', compiled, 'GLSL ES 3 pairs,', meta.lights.length, 'lamps and', materialByName.size, 'exported materials.');
