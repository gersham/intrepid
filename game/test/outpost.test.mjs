import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { createOutpost } from '../outpost.mjs'

// Use the viewer's installed Three or NODE_PATH. No renderer or DOM needed.
const require = createRequire(new URL('../../viewer/package.json', import.meta.url))
let THREE
try {
  THREE = require('three')
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error
}

function check(name, run) {
  test(name, {skip: !THREE && 'Requires the viewer Three.js dependency'}, t => {
    const parent = new THREE.Group()
    const post = createOutpost(THREE, parent, 'moon', 7)
    t.after(post.dispose)
    parent.updateMatrixWorld(true)
    const root = parent.children[0]
    const part = id => root.getObjectByName('Nacre / ' + id)
    run({parent, root, part, ...post})
  })
}

check('a suited walker has clearance from the lift through both wing doors and into Control', ({sites, colliders}) => {
  assert.deepEqual(sites.map(s => s.id), ['airlock', 'quarters', 'lab', 'recorder'])
  for (const [x0,z0,x1,z1] of colliders) {
    assert.ok(-75 <= x0 && x0 < x1 && x1 <= 75)
    assert.ok(-155 <= z0 && z0 < z1 && z1 <= -65)
  }
  // Intersect the full swept rectangle with each wall. Include an extra
  // 10 cm beyond the .3 m shore controller radius on either side.
  function clear(x,z,u,v) {
    const obstacle = colliders.find(([a,b,c,d]) =>
      Math.min(x,u)-.4 < c && Math.max(x,u)+.4 > a &&
      Math.min(z,v)-.4 < d && Math.max(z,v)+.4 > b)
    assert.equal(obstacle, undefined, 'obstruction along ' + [x,z,u,v])
  }
  clear(0,-48,0,-104.68)
  for (const {p:[x,y,z],range} of sites) {
    assert.equal(range, 3)
    assert.ok(y >= 1 && y <= 2)
    clear(0,z,x,z)
  }
})

check('the marked instruments are visible from their approaches and the windows open onto the moon', ({root,sites}) => {
  const solid = root.children.filter(m => !m.material.transparent && !m.material.alphaTest)
  function sight(from, to, extra = 0) {
    const eye = new THREE.Vector3(...from)
    const aim = new THREE.Vector3(...to).sub(eye)
    const distance = aim.length()
    const ray = new THREE.Raycaster(eye, aim.normalize(), .04, distance + extra)
    const [first] = ray.intersectObjects(solid, false)
    return first ? first.distance - distance : Infinity
  }
  for (const {id,p} of sites) {
    const from = [0,1.68,id === 'airlock' ? p[2] : -86]
    const beyond = sight(from, p, 3)
    assert.ok(beyond >= 0 && beyond < 3, id + ' needs a visible instrument behind its marker')
  }
  assert.equal(sight([0,1.68,-48], [0,1.68,-104.68]), Infinity)
  for (const s of [-1,1]) {
    assert.equal(sight([s*4.55,1.68,-105.52], [s*19,2.1,-105.52]), Infinity)
  }
})

check('five taps answer across the station and the selected route follows the field map', ({part,update}) => {
  const s = {time:0, evidence:{next:'airlock', found:{}}, shore:{}}
  const sample = part('specimen')
  const lamp = id => part(id).material.color
  update(s,0)
  assert.ok(lamp('airlock').r > lamp('quarters').r)
  s.evidence.found.airlock = true
  s.evidence.next = 'quarters'
  s.shore.mark = 'lab'
  let peaks = 0, high = false
  for (let i=0;i<400;i++) {
    s.time = i/50
    update(s,.02)
    const next = lamp('echo').r > .75
    if (!high && next) peaks++
    high = next
    assert.equal(lamp('echo').r, part('response').material.opacity)
  }
  assert.equal(peaks,5)
  assert.ok(lamp('airlock').g > lamp('airlock').r)
  assert.ok(lamp('lab').r > lamp('quarters').r)
  const y = sample.position.y
  update({...s, paused:true, time:2},1)
  assert.equal(sample.position.y,y)
  update({...s, time:2},1)
  assert.notEqual(sample.position.y,y)
})

check('batches fit the surface budget, admit the helmet spot and release only their own resources', ({parent,root,part,dispose}) => {
  const sibling = new THREE.Group()
  parent.add(sibling)
  const objects = new Map()
  let triangles = 0
  assert.ok(root.children.length <= 22)
  for (const mesh of root.children) {
    assert.ok(mesh.isMesh && !Array.isArray(mesh.material))
    const {geometry,material} = mesh
    const {attributes,index} = geometry
    for (const a of Object.values(attributes)) {
      assert.equal(a.count,attributes.position.count)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(index.array.every(i => i < attributes.position.count))
    triangles += index.count / 3
    for (const resource of [geometry, material, material.map]) {
      if (resource && !objects.has(resource)) {
        objects.set(resource, 0)
        resource.addEventListener('dispose', () => objects.set(resource, objects.get(resource)+1))
      }
    }
  }
  assert.ok(triangles < 115000)
  const shader = {fragmentShader: THREE.ShaderLib.lambert.fragmentShader}
  part('cabin').material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /NUM_SPOT_LIGHTS/)
  assert.doesNotMatch(shader.fragmentShader, /NUM_DIR_LIGHTS/)
  assert.match(shader.fragmentShader, /indirectDiffuse = diffuseColor.rgb/)
  dispose()
  dispose()
  assert.deepEqual(parent.children, [sibling])
  for (const count of objects.values()) assert.equal(count,1)
})
