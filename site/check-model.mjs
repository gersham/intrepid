// A cache key alone can agree with a stale export. Compare the file in the
// public release to the renderer’s groups, including instanced hardware and
// the optional cargo, mission and operator scenes. No decoder or GPU is required for these counts.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const mesh = 'viewer/payload/Intrepid.glb'
const root = new URL('../', import.meta.url)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

// Keep the exporter's actual input hashes. Recomputing them when assembling
// the site would silently stamp an old hull with a new revision's sources.
export function meshRecord() {
  const read = name => JSON.parse(readFileSync(new URL('renders/work/viewer-refresh/'+name, root)))
  const {inputs, outputs} = read('.mesh.json')
  const published = read('.published.json')
  const record = {...inputs}
  for (const [path, value] of Object.entries(outputs)) {
    if (!path.startsWith('viewer/')) continue
    assert.equal(published.outputs[path], value, 'Unpublished export for '+path)
    record[path] = value
  }
  return record
}

export function checkExport(record, glb) {
  for (const key of ['ship.json', 'model/plan.json', 'viewer/payload/manifest.json', mesh])
    assert(record[key], 'Missing export record for '+key)
  const mismatched = Object.keys(record).filter(path =>
    hash(path === mesh ? glb : readFileSync(new URL(path, root))) !== record[path])
  assert(!mismatched.length, 'Stale ship export. Run python studio.py model for '+mismatched.join(', '))
}

export function checkModel(model, manifest) {
  function triangles(id) {
    const node = model.nodes[id]
    const attributes = node.extensions?.EXT_mesh_gpu_instancing?.attributes
    const copies = attributes ? model.accessors[Object.values(attributes)[0]].count : 1
    const primitives = model.meshes[node.mesh]?.primitives ?? []
    let count = 0
    for (const primitive of primitives) {
      assert.equal(primitive.mode ?? 4, 4, 'The release mesh uses triangle lists')
      count += model.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3
    }
    return count * copies + (node.children ?? []).reduce((total, child) => total + triangles(child), 0)
  }

  const groups = new Map()
  for (const scene of model.scenes) {
    for (const id of scene.nodes) {
      const {name, extras} = model.nodes[id]
      assert(!groups.has(name), 'Duplicate group ' + name)
      assert.equal(extras.section, manifest.groups[name], 'Wrong section for ' + name)
      assert.equal(triangles(id), manifest.meshStats[name]?.triangles, 'Stale geometry in ' + name)
      groups.set(name, scene.name)
    }
  }
  assert.deepEqual(new Set(groups.keys()), new Set(Object.keys(manifest.groups)))
  const primary = model.scenes[model.scene].name
  assert.equal(groups.get(manifest.apc), primary, 'Boarding trim must carry the APC')
  const {missionBays, magazine} = JSON.parse(readFileSync(new URL('ship.json',root)))
  for (const bay of missionBays) {
    const parts = Object.entries(manifest.modules).filter(([, p]) => p.bay === bay.id)
    assert.equal(parts.filter(([, p]) => p.pack === 'missiles').length, magazine.doors + 1)
    assert.equal(parts.filter(([, p]) => p.pack === 'survey').length, 1)
    for (const [name, part] of parts)
      assert.equal(groups.get(name), part.pack === bay.default ? primary : 'Exchange packs', name)
  }
  assert.equal(Object.keys(manifest.modules).length, missionBays.length*(magazine.doors+2))

  const saddles = manifest.loadRig.filter(part => part.role === 'vehicles')
  assert.deepEqual(saddles.map(r => r.slot).sort(), ['P1','S1'])
  for (const rig of saddles) assert.equal(groups.get(rig.name), primary, rig.slot)
  for (const unit of ['mule','aegis','trail1','trail2']) {
    const parts = manifest.fieldRig.filter(part => part.unit === unit)
    const joints = new Set(parts.map(part => part.joint))
    for (const k of ['body','lead',...(unit.startsWith('trail')?['fork','front','rear','stand','shoes']:['footL','footR','yoke','dogs'])])
      assert(joints.has(k), 'Missing '+unit+' '+k)
    assert.equal(joints.has('pilot'), unit !== 'aegis')
    for (const part of parts)
      assert.equal(groups.get(part.name), part.joint === 'pilot' ? 'Field operators' : primary, part.name)
  }
  for (const tier of ['lower', 'upper']) {
    const boxes = manifest.loadRig.filter(part => part.role === tier)
    assert.deepEqual(boxes.filter(b=>b.locked).map(b=>b.slot).sort(), ['P2','S2'])
    for (const box of boxes)
      assert.equal(groups.get(box.name), box.locked ? primary : 'ISO freight', box.name)
    for (const [bay, count] of Object.entries({P: 3, C: 6, S: 3}))
      assert.equal(new Set(boxes.filter(b => b.bay === bay).map(b => b.slot)).size, count, bay + ' ' + tier)
  }

  for (const part of [...manifest.roof, ...manifest.fuel, ...manifest.gates, ...manifest.scoops])
    assert.equal(groups.get(part.name), primary, 'Missing fitting ' + part.name)
  assert.deepEqual(manifest.roof.map(part => part.role).sort(),
    ['columns', 'filler', 'inner', 'inner', 'outer', 'outer', 'platen'])
  assert.deepEqual(manifest.fuel.map(part => part.gate).sort(),
    ['fuelP', 'fuelP', 'fuelS', 'fuelS', 'reactP', 'reactP', 'reactS', 'reactS'])
  console.log('Verified', groups.size, 'ship groups, three interchangeable packs, both field saddles, survey and 24 TEU layouts, roof lift and four service ports.')
}
