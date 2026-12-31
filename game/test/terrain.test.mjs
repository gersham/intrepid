import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import { createTerrain } from '../terrain.mjs'

const require = createRequire(new URL('../../viewer/package.json', import.meta.url))
let THREE
try {
  THREE = require('three')
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error
}

const options = { skip: !THREE && 'Requires the viewer Three.js dependency' }
const worlds = ['rocky', 'moon', 'atmosphere']

for (const place of worlds) {
  test(place + ' has a level landing plain, unobstructed paths and a bounded scene', options, () => {
    const group = new THREE.Group()
    const api = createTerrain(THREE, group, place, 7)
    const part = name => group.children.find(o => o.name.endsWith('/ ' + name))
    assert(group.children.length <= 6)
    assert(group.children.every(o => o.isMesh && o.layers.mask === 1))
    assert.equal(part('Sky').material.transparent, false)
    assert.equal(part('Sky').material.depthWrite, false)
    assert.equal(part('Basin').receiveShadow, true)
    const resources = new Set()
    let triangles = 0
    for (const mesh of group.children) {
      const { geometry, material } = mesh
      resources.add(material).add(geometry)
      if (mesh.isInstancedMesh) resources.add(mesh)
      for (const uniform of Object.values(material.uniforms)) {
        if (!uniform.value?.isTexture) continue
        assert(uniform.value.isDataTexture)
        resources.add(uniform.value)
      }
      for (const a of Object.values(geometry.attributes)) assert(a.array.every(Number.isFinite))
      triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3 *
                   (geometry.instanceCount ?? mesh.count ?? 1)
    }
    assert(triangles < 125000)

    // Intersection tests use a probe with normal raycasting. Scene scenery
    // itself is excluded from gameplay picking.
    const basin = new THREE.Mesh(part('Basin').geometry, part('Basin').material)
    const ray = new THREE.Raycaster()
    for (const [x, z] of [[-115, -175], [115, -175], [115, 100], [-115, 100],
      [0, -48], [0, 0], [0, 44], [-75, -155], [75, -65]]) {
      ray.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0))
      const [hit] = ray.intersectObject(basin, false)
      assert(hit && Math.abs(hit.point.y) < .00001, 'ground at ' + [x, z])
      assert(hit.face.normal.y > .99999)
    }
    const free = new THREE.Box3(new THREE.Vector3(-115, -5, -175), new THREE.Vector3(115, 50, 100))
    for (const mesh of group.children.filter(o => o.isInstancedMesh)) {
      const transform = new THREE.Matrix4(), bounds = new THREE.Box3()
      assert(mesh.count > 0)
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; ++i) {
        mesh.getMatrixAt(i, transform)
        bounds.copy(mesh.geometry.boundingBox).applyMatrix4(transform).expandByScalar(.5)
        assert(!free.intersectsBox(bounds), mesh.name + ' intrudes into the walking area')
      }
    }
    if (place === 'rocky') {
      const cap = part('Caprock')
      const p = cap.geometry.attributes.position
      for (let i = 0; i < p.count; ++i) assert(!free.containsPoint(new THREE.Vector3().fromBufferAttribute(p, i)))
      const cliffs = new THREE.Mesh(cap.geometry, cap.material)
      for (const landmark of [[.53, .155, -1], [-.36, .322, -1]]) {
        ray.set(new THREE.Vector3(0, 1.68, -48), new THREE.Vector3(...landmark).normalize())
        assert.equal(ray.intersectObjects([basin, cliffs], false).length, 0)
      }
    } else if (place === 'moon') {
      assert(!part('Wind'))
      const ice = part('Sky').material.uniforms.divisions.value
      assert(ice.generateMipmaps)
      const alpha = r => ice.image.data[4*Math.floor((r-1.1)*ice.image.width/1.2)+3]
      assert(alpha(1.73) > 160 && alpha(1.875) === 0 && alpha(2) > 128)
      ray.set(new THREE.Vector3(0, 1.68, -48), new THREE.Vector3(-.175, .267, -1).normalize())
      assert.equal(ray.intersectObject(basin, false).length, 0)
    } else {
      part('Lagoon').geometry.computeBoundingBox()
      basin.geometry.computeBoundingBox()
      const seaLevel = part('Lagoon').geometry.boundingBox.max.y
      assert(seaLevel < 0 && basin.geometry.boundingBox.min.y < seaLevel)
      assert(part('Shore pine').count > 30)
    }

    const uniforms = part('Basin').material.uniforms
    const flight = { approach: { active: true, kind: 'land', progress: .55 } }
    api.update(flight, .25, { position: { y: 140 } })
    assert.equal(uniforms.settled.value, 0)
    if (part('Wind')) assert(!part('Wind').visible)
    api.update({ paused: true }, 1, { position: { y: 1.68 } })
    assert.equal(uniforms.settled.value, 1)
    if (part('Wind')) assert(part('Wind').visible)
    assert.equal(uniforms.seconds.value, .25)

    const otherLayer = new THREE.Group()
    group.add(otherLayer)
    let disposed = 0
    for (const r of resources) r.addEventListener('dispose', () => { ++disposed })
    api.dispose()
    api.dispose()
    assert.equal(disposed, resources.size)
    assert.deepEqual(group.children, [otherLayer])
  })
}
