// Remove triangles that do not change the shape or the shading. Runs after
// occlusion.py, on renders/work/Intrepid-ao.glb, before gltfpack.
// Limits are in metres, unlike gltfpack -si whose error grows with the section.
// Open borders are locked: painted lettering is made of open outlines, so every
// glyph, decal and screen keeps its exact form. Lamps are left alone because the
// viewer measures their area to light the cabins.
import {readFileSync, writeFileSync, renameSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {resolve, dirname} from 'node:path'
const require = createRequire(import.meta.url)
const {MeshoptSimplifier} = await import(pathToFileURL(require.resolve('meshoptimizer')))
await MeshoptSimplifier.ready

const here = dirname(fileURLToPath(import.meta.url))
const file = resolve(here, '../renders/work/Intrepid-ao.glb'), list = resolve(here, 'payload/manifest.json')
const limits = {inside: .00025, hull: .0008}
// A change in normal or contact shade counts as this many metres of movement.
const normalWeight = .0015, shadeWeight = .003

const data = readFileSync(file)
const size = data.readUInt32LE(12)
const doc = JSON.parse(data.subarray(20, 20 + size))
const blob = data.subarray(28 + size)
const extra = []
let end = blob.length
function read(i) {
  const a = doc.accessors[i], b = doc.bufferViews[a.bufferView]
  const type = {5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}[a.componentType]
  const n = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}[a.type] * a.count
  const start = blob.byteOffset + (b.byteOffset ?? 0) + (a.byteOffset ?? 0)
  return new type(blob.buffer.slice(start, start + n * type.BYTES_PER_ELEMENT))
}
function indices(array) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
  doc.bufferViews.push({buffer: 0, byteOffset: end, byteLength: bytes.length, target: 34963})
  extra.push(bytes)
  end += bytes.length
  doc.accessors.push({bufferView: doc.bufferViews.length - 1, componentType: 5125, count: array.length, type: 'SCALAR'})
  return doc.accessors.length - 1
}

const counts = new Map()
let before = 0, after = 0
function reduce(k, area) {
  if (counts.has(k)) return counts.get(k)
  let total = 0
  for (const p of doc.meshes[k].primitives) {
    const material = doc.materials[p.material], index = Uint32Array.from(read(p.indices))
    before += index.length / 3
    let result = index
    if (!material.emissiveFactor && material.alphaMode !== 'BLEND' && p.attributes.COLOR_0 !== undefined) {
      const position = read(p.attributes.POSITION), normal = read(p.attributes.NORMAL), shade = read(p.attributes.COLOR_0)
      const n = position.length / 3, attributes = new Float32Array(n * 4)
      for (let i = 0; i < n; ++i) {
        attributes.set(normal.subarray(i * 3, i * 3 + 3), i * 4)
        attributes[i * 4 + 3] = shade[i * 4] / 255
      }
      // The library measures attributes relative to the extent of the mesh.
      const extent = MeshoptSimplifier.getScale(position, 3)
      const nw = normalWeight / extent, cw = shadeWeight / extent
      result = MeshoptSimplifier.simplifyWithAttributes(index, position, 3, attributes, 4, [nw, nw, nw, cw], null,
        0, area.startsWith('Airframe') ? limits.hull : limits.inside, ['LockBorder', 'ErrorAbsolute'])[0]
      if (!result.length) result = index
      if (result.length < index.length) p.indices = indices(result)
    }
    after += result.length / 3
    total += result.length / 3
  }
  counts.set(k, total)
  return total
}

const meta = JSON.parse(readFileSync(list))
let drawn = 0
for (const i of doc.scenes[0].nodes) {
  const node = doc.nodes[i], area = node.extras.section
  let triangles = reduce(node.mesh, area)
  for (const c of node.children ?? []) triangles += reduce(doc.nodes[c].mesh, area) * doc.nodes[c].extras.placements.length
  meta.meshStats[node.name].triangles = triangles
  drawn += triangles
}
doc.buffers[0].byteLength = end
let text = Buffer.from(JSON.stringify(doc))
text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)])
const head = Buffer.alloc(20), tail = Buffer.alloc(8)
head.write('glTF')
head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + end, 8)
head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16)
tail.writeUInt32LE(end, 0); tail.writeUInt32LE(0x004e4942, 4)
const out = resolve(here, '../renders/work/Intrepid-lean.glb')
writeFileSync(out, Buffer.concat([head, text, tail, blob, ...extra]))
// visibility.py may be reading the manifest. Swap it in one step.
writeFileSync(list + '.pending', JSON.stringify(meta))
renameSync(list + '.pending', list)
console.log(`Simplified ${before} stored triangles to ${after}. ${drawn} drawn with every copy.`)
