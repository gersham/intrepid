// All distances below are metres. The flight shell owns the transform from
// inertial coordinates to the ship, as well as the sun, sky and camera.
import { seedRandom } from './math.mjs'

const tau = 2 * Math.PI
const { sin, cos } = Math
const sides = [-1, 1]
const chalk = 0xded9c7, tin = 0xa1b0b6, slate = 0x435666, steel = 0x263744
const carbon = 0x111c28, navy = 0x19384a, glass = 0x102137, cell = 0x234272
const brass = 0xbd8952, orange = 0xe65c25, gold = 0xffad36, teal = 0x237683
// Lamp colours are linear radiance. The stage handles exposure and bloom.
const aqua = [.47,3.6,4.1], warm = [3.1,1.77,.85], red = [4,.19,.05]
const glow = [4.8,1.16,.12], pulse = [1,1,1], mint = [.26,4.2,1.96]

function tile(T, size, pixel) {
  const bytes = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y*size + x) * 4
      bytes[i] = bytes[i+1] = bytes[i+2] = pixel(x,y)
      bytes[i+3] = 255
    }
  }
  const grain = new T.DataTexture(bytes, size, size)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = grain.needsUpdate = true
  return grain
}

function mineral(T) {
  // Periodic value noise from coarse fracture lines down to ice crystals.
  // The same samples drive albedo and bump so the dark seams catch a rim.
  const rng = seedRandom(0x1ce), size = 128
  const relief = new Float32Array(size*size)
  for (let n = 4; n <= size; n *= 2) {
    const grid = Float32Array.from({length:n*n},rng)
    const weight = 1/Math.sqrt(n)
    for (let i = 0; i < relief.length; i++) {
      const u = (i%size)*n/size, v = Math.floor(i/size)*n/size
      const x = Math.floor(u), y = Math.floor(v), next = (x+1)%n
      const a = y*n, b = (y+1)%n*n
      const top = grid[a+x] + (u-x)*(grid[a+next]-grid[a+x])
      const bottom = grid[b+x] + (u-x)*(grid[b+next]-grid[b+x])
      relief[i] += weight * (top + (v-y)*(bottom-top) - .5)
    }
  }
  return tile(T,size,(x,y) => {
    const h = relief[y*size+x]
    const crack = Math.max(0,1-Math.abs(h+.073)*24)
    return Math.min(255, 205 + h*108 - crack*93 + rng()*16)
  })
}

function materials(T) {
  // Metre-scale brushed streaks and isolated pits on painted hull plates.
  const rng = seedRandom(0x5c07)
  const streaks = Float32Array.from({length:128},rng)
  const grain = tile(T,128,(x,y) => 218 + streaks[y]*12 + rng()*23 - (rng() < .012 ? rng()*102 : 0))
  const rock = mineral(T)
  const lamp = () => new T.MeshBasicMaterial({ vertexColors:true })
  return {
    grain, rock,
    hull:new T.MeshStandardMaterial({ vertexColors:true, metalness:.36, roughness:.55, map:grain }),
    stone:new T.MeshStandardMaterial({ vertexColors:true, roughness:.94, map:rock, bumpMap:rock, bumpScale:.76 }),
    steady:lamp(), ping:lamp(), reply:lamp(), fault:lamp(),
    runway:new T.MeshBasicMaterial(),
    gas:new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide, forceSinglePass:true,
      transparent:true, depthWrite:false, blending:T.AdditiveBlending }),
    flecks:new T.LineBasicMaterial({ vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending }),
  }
}

// Bake all rigid fittings of a moving assembly into one indexed mesh per
// finish. A hundred window reveals or truss members cost no extra draws.
function assembly(T, paint, parent, name) {
  const node = new T.Group()
  node.name = name
  parent.add(node)
  const batches = new Map(), shapes = new Map(), colors = new Map()
  const up = new T.Vector3(0,1,0), v = new T.Vector3(), q = new T.Quaternion()
  const angles = new T.Euler(), matrix = new T.Matrix4()
  const cube = new T.BoxGeometry()
  let flasher

  function batch(c) {
    const material = c === pulse ? paint.ping : Array.isArray(c) ? paint.steady : paint.hull
    if (!batches.has(material)) batches.set(material, { xyz:[], rgb:[], index:[] })
    if (!colors.has(c)) colors.set(c, Array.isArray(c) ? c : new T.Color(c).toArray())
    return batches.get(material)
  }
  function stamp(c, geo, x,y,z, sx,sy,sz) {
    const { xyz, rgb, index } = batch(c)
    const color = colors.get(c), base = xyz.length / 3
    matrix.makeRotationFromQuaternion(q).scale(v.set(sx,sy,sz)).setPosition(x,y,z)
    const position = geo.attributes.position
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(matrix)
      xyz.push(v.x,v.y,v.z)
      rgb.push(...color)
    }
    for (const i of geo.index.array) index.push(i + base)
  }
  function box(c, x,y,z, w,h,d, roll=0, yaw=0, pitch=0) {
    q.setFromEuler(angles.set(pitch,yaw,roll,'ZYX'))
    stamp(c, cube, x,y,z, w,h,d)
  }
  function tube(c, a,b, radius, end=radius, facets=10) {
    v.set(b[0]-a[0], b[1]-a[1], b[2]-a[2])
    const h = v.length()
    q.setFromUnitVectors(up, v.normalize())
    const key = facets + '/' + end/radius
    if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(end/radius,1,1,facets))
    stamp(c, shapes.get(key), (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, radius,h,radius)
  }
  function quad(c, a,b,d,e) {
    const { xyz, rgb, index } = batch(c), i = xyz.length / 3
    xyz.push(...a,...b,...d,...e)
    for (let j = 0; j < 4; j++) rgb.push(...colors.get(c))
    index.push(i,i+1,i+2, i,i+2,i+3)
  }
  // Solid annular sectors, including the cut faces between adjacent segments.
  function band(c, x,y,z, inner,outer,depth, start=0, arc=tau, steps=Math.ceil(arc*8)) {
    function cut(t) {
      const p = (r,d) => [x+cos(t)*r, y+sin(t)*r, z+d]
      return [p(inner,depth/2),p(outer,depth/2),p(outer,-depth/2),p(inner,-depth/2)]
    }
    let a = cut(start)
    if (arc < tau) quad(c,...a.slice().reverse())
    for (let i = 1; i <= steps; i++) {
      const b = cut(start+arc*i/steps)
      for (let j = 0; j < 4; j++) {
        const k = (j+1)%4
        quad(c,a[j],a[k],b[k],b[j])
      }
      a = b
    }
    if (arc < tau) quad(c,...a)
  }
  function finish(copies=0) {
    for (const [material,{ xyz,rgb,index }] of batches) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('color', new T.Float32BufferAttribute(rgb,3))
      geo.setIndex(index)
      geo.computeVertexNormals()
      if (material === paint.hull) {
        const n = geo.attributes.normal, uv = new Float32Array(n.count*2)
        for (let i = 0; i < n.count; i++) {
          const x = xyz[i*3], y = xyz[i*3+1], z = xyz[i*3+2]
          uv[i*2] = (Math.abs(n.getX(i)) > .7 ? z : x) * .17
          uv[i*2+1] = (Math.abs(n.getY(i)) > .7 ? z : y) * .17
        }
        geo.setAttribute('uv', new T.BufferAttribute(uv,2))
      }
      const mesh = copies ? new T.InstancedMesh(geo,material,copies) : new T.Mesh(geo,material)
      if (copies) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if (material === paint.ping) flasher = mesh
      node.add(mesh)
    }
    cube.dispose()
    for (const shape of shapes.values()) shape.dispose()
    batches.clear()
    shapes.clear()
    colors.clear()
  }
  return { node, box, tube, quad, band, finish, flash(material) {
    if (flasher) flasher.material = material
  } }
}

// Painted stencil glyphs. Flat faces share the hull batch and its weathering.
const glyph = {
  A:[6,9,15,9,9], C:[15,8,8,8,15], D:[14,9,9,9,14], E:[15,8,14,8,15],
  G:[15,8,11,9,15], I:[14,4,4,4,14], L:[8,8,8,8,15], M:[9,15,15,9,9],
  N:[9,13,11,9,9], O:[6,9,9,9,6], P:[14,9,14,8,8], R:[14,9,14,10,9],
  S:[15,8,15,1,15], T:[15,6,6,6,6], V:[9,9,9,9,6],
  0:[15,9,9,9,15], 7:[15,1,2,4,4], '-':[0,0,7,0,0],
}
function stencil(b, c, text, x,y,z, unit) {
  for (let j = 0; j < text.length; j++) {
    const left = x + (5*j - (5*text.length-1)/2) * unit
    glyph[text[j]].forEach((row,i) => {
      const top = y + (2.5-i) * unit
      for (let k = 0; k < 4; k++) {
        if (!(row & (8 >> k))) continue
        const l = left + k*unit
        while (k < 3 && (row & (4 >> k))) k++
        const r = left + (k+1)*unit
        b.quad(c, [l,top-unit,z],[r,top-unit,z],[r,top,z],[l,top,z])
      }
    })
  }
}

function dish(b, x,y,z, r) {
  // Parabolic face, titanium backing, feed horn and three tripod legs.
  const p = (a,t) => [x+r*t*cos(a), y+r*t*sin(a), z+r*t*t*.32]
  for (let i = 0; i < 24; i++) {
    const a = tau*i/24, d = tau*(i+1)/24
    for (let j = 0; j < 4; j++) {
      const l = .12+.22*j, h = l+.22
      const v = [p(a,l), p(a,h), p(d,h), p(d,l)]
      b.quad(i%6 ? chalk : tin, ...v)
      b.quad(slate, ...v.reverse())
    }
    if (i%8 === 0) b.tube(steel, p(a,.94), [x,y,z+r*.8], r*.022)
  }
  b.band(steel,x,y,z+r*.32,r*.97,r*1.02,r*.048)
  b.tube(brass,[x,y,z-r*.13],[x,y,z+r*.12],r*.16)
  b.tube(orange,[x,y,z+r*.74],[x,y,z+r*.9],r*.115,r*.06)
}

// Photovoltaics: separate dark cover glass, cell strings and bus bars.
function array(b, x,y,z, w,h, columns) {
  b.box(steel,x,y,z,w,h,.74)
  b.box(cell,x,y,z+.4,w-.5,h-.5,.12)
  for (let j = 0; j <= columns; j++)
    b.box(j%3 ? slate : tin, x-w/2+j*w/columns,y,z+.52,.15,h,.1)
  for (let j = -2; j <= 2; j++)
    b.box(j ? brass : tin,x,y+j*h*.22,z+.54,w,j ? .065 : .22,.12)
  for (const side of sides) b.box(tin,x,y+side*h*.5,z,w,.18,1.2)
}

function jumpBeacon(b, place) {
  const { box, band, tube } = b
  // A clear bore framed by three widely separated range-finding heads.
  band(steel,0,0,-3,72,79,8)
  band(ports[place]?.trim ?? teal,0,0,1,68,72,6)
  band(aqua,0,0,4,68.2,69.2,1.2)
  band(aqua,0,0,-2,68.2,69.2,1.2)
  for (let i = 0; i < 24; i++) {
    const t = i*tau/24, x = cos(t), y = sin(t)
    const at = (r,z) => [r*x,r*y,z]
    band(i%4 ? chalk : slate,0,0,3,72.5,80,8,t-.121,.242,3)
    box(i%4 ? navy : gold,...at(76,7.3),5,2.6,1,t)
    box(i%2 ? aqua : warm,...at(70,4.5),1.6,5,1.3,t)
    if (i%8 !== 2) continue
    box(carbon,...at(80,0),24,20,18,t)
    box(orange,...at(87,1),13,21,19,t)
    box(chalk,...at(79,11),23,14,5,t)
    box(steel,...at(77,14),16,10,2,t)
    tube(steel,at(76,14),at(76,26),4.5,2.8)
    tube(pulse,at(76,26),at(76,28),2.65)
    for (const s of sides) {
      box(tin,90*x-s*11*y,90*y+s*11*x,0,5,2,25,t)
      box(glow,90*x-s*11*y,90*y+s*11*x,13,4,1.5,1.5,t)
    }
  }
  // Split the angle between the inbound fix and the launch point, so the
  // aperture reads clearly both on arrival and after leaving the port.
  const yaw = {orbit:.7,jovian:.56,rocky:.49,moon:-.52,earth:-.53,belt:.42,deep:-.43,atmosphere:-.55}
  b.node.rotation.set(.14,yaw[place] ?? -.21,0)
}

function relay(b) {
  const { box, tube, band } = b
  tube(steel,[0,-41,0],[0,32,0],4)
  tube(chalk,[0,-21,0],[0,16,0],8.5,10,8)
  for (const s of sides) {
    tube(slate,[s*8,-7,0],[s*61,-7,0],1.12)
    tube(tin,[s*6,-18,0],[s*26,-7,0],.5)
    array(b,s*37,-7,1,44,18,12)
    box(brass,s*13,-7,0,3,8,6)
    box(pulse,s*61,-7,0,2.2,2.3,2.4)
    tube(orange,[s*6,-18,3],[s*6,-34,3],2.1)
    tube(slate,[s*6,-34,3],[s*6,-50,3],.52)
  }
  for (let i = 0; i < 5; i++) box(i%2 ? teal : tin,0,-18+i*4,8,15,3.6,3)
  box(aqua,0,-10,9.6,12,1,1)
  tube(brass,[0,20,0],[0,20,8],6.5)
  dish(b,0,22,7,23)
  band(teal,0,22,14.5,21,22,1.2)
  tube(tin,[0,-40,0],[0,-59,0],1.5,.42)
  box(red,0,-59,0,1.6,2,1.6)
  b.node.rotation.set(-.25,.16,.18)
}

function buoy(b) {
  const { box, tube } = b
  tube(steel,[0,-22,0],[0,23,0],.66)
  tube(chalk,[0,-8,0],[0,9,0],4,5.6,8)
  for (let i = 0; i < 4; i++) {
    const t = i*tau/4 + .4, x = cos(t), z = sin(t)
    box(orange,x*6,0,z*6,3,13,3,0,-t)
    tube(tin,[x*5,6,z*5],[x*13,14,z*13],.36)
    box(aqua,x*13,14,z*13,1,1.25,1)
  }
  for (const y of [-6,-4,5]) tube(navy,[0,y,0],[0,y+1,0],5.7)
  tube(tin,[0,-14,0],[0,-10,0],8,3.3,12)
  tube(pulse,[0,18,0],[0,21,0],1.95)
  box(carbon,0,0,5.5,7,5,2)
  box(gold,0,0,6.6,5,2.6,.3)
  b.node.rotation.z = -.25
}

function landingFix(b, place) {
  const { box, tube } = b
  const moon = place === 'moon', rocky = place === 'rocky'
  const trim = moon ? 0x446a91 : rocky ? orange : teal
  // The descending chevrons are structural, with two recessed sets of
  // lights. The code on the crossbar identifies the ground party.
  box(steel,0,10,0,91,16,12)
  box(trim,0,12,6,68,14,4)
  box(navy,0,12,8,58,12,2)
  stencil(b,warm,moon ? 'NACRE' : rocky ? 'VESPER' : 'AERO',0,12,9.4,1.72)
  tube(tin,[0,16,0],[0,39,0],4.5,2.5)
  if (moon) dish(b,0,36,2,16)
  else {
    tube(steel,[0,29,0],[0,39,0],10,6)
    tube(aqua,[0,38,0],[0,40,0],7)
    tube(tin,[0,40,0],[0,55,0],1.6,.55)
    box(red,0,55,0,2,3,2)
  }
  for (const side of sides) {
    tube(chalk,[side*42,-15,0],[side*42,24,0],4.6,6)
    tube(trim,[side*42,16,0],[side*42,24,0],6.45)
    tube(pulse,[side*42,24,0],[side*42,28,0],4)
    if (moon) array(b,side*27,30,0,15,21,4)
    else if (rocky) {
      tube(slate,[side*34,14,0],[side*34,46,0],1)
      box(aqua,side*34,46,0,1.8,3,2)
    } else box(tin,side*49,6,-4,11,36,3,-side*.31)
    for (const h of [0,-18]) {
      tube(steel,[side*42,h+4,0],[0,h-31,0],4)
      tube(tin,[side*42,h+4,2.5],[0,h-31,2.5],2.8)
      tube(h ? glow : aqua,[side*37,h,5],[side*2,h-29,5],1.85)
    }
    tube(slate,[side*16,-17,-1],[side*16,-35,-1],2)
  }
  b.node.rotation.set(-.13,moon ? .23 : -.19,0)
}

function collectionPass(T, paint, b, seed) {
  // Two samplers bracket a fast vein of gas. The forks and their running
  // lights leave a clear flight path along the centre of the stream.
  for (const side of sides) {
    const mid = side > 0 ? 0 : Math.PI
    b.band(steel,0,0,0,132,147,16,mid-.69,1.38,20)
    b.band(chalk,0,0,8,135,144,7,mid-.66,1.32,20)
    b.band(mint,0,0,11,132,135,3,mid-.68,1.36,20)
    b.tube(slate,[side*154,-68,0],[side*154,68,0],6)
    b.box(teal,side*150,0,0,28,52,28)
    b.box(navy,side*150,0,15,19,39,4)
    for (let i = -2; i <= 2; i++) b.box(i ? aqua : pulse,side*150,i*7,18,14,3.8,3)
    for (const k of sides) {
      b.tube(brass,[side*154,k*50,0],[side*128,k*50,0],4)
      b.tube(chalk,[side*154,k*49,0],[side*154,k*70,0],10,7)
      b.tube(pulse,[side*154,k*70,0],[side*154,k*73,0],5.5)
      b.box(orange,side*110,88*k,0,15,18,22,side*k*.67)
    }
  }

  // Soft, folded sheets in the same 3D volume as the fast-moving grains.
  // Alpha falls off to zero on all four edges, including the wrap seam.
  const veil = new T.BufferGeometry(), xyz = [], rgba = [], index = []
  for (let layer = 0; layer < 4; layer++) {
    for (let i = 0; i <= 40; i++) {
      const v = i/40, z = (v-.5)*280, a = z*.024 + layer*1.55
      for (let j = -2; j <= 2; j++) {
        const k = xyz.length/3
        xyz.push(.36*z+32*cos(a)+j*6*sin(a), 23*sin(a)+j*12, z)
        rgba.push(.23,1.67,1.8, .16*sin(v*Math.PI)*(1-Math.abs(j)/2))
        if (i && j > -2) index.push(k-6,k-5,k, k,k-1,k-6)
      }
    }
  }
  veil.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  veil.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  veil.setIndex(index)
  const gas = new T.Mesh(veil,paint.gas)
  gas.name = 'Pelagos filaments'
  b.node.add(gas)

  const rng = seedRandom(seed ^ 0x5c00), count = 340
  const grains = Float32Array.from({length:count*3},rng)
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  const rgb = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',rgb)
  geo.boundingSphere = new T.Sphere(new T.Vector3(),190)
  const flow = new T.LineSegments(geo,paint.flecks)
  flow.name = 'Pelagos current'
  b.node.add(flow)
  return (time,s) => {
    if (s.scoop?.complete) b.flash(paint.reply)
    gas.rotation.z = .12*sin(time*.57)
    for (let i = 0; i < count; i++) {
      const r = 12+grains[i*3]*36
      const v = (grains[i*3+1]+time*(.13+.097*grains[i*3]))%1
      const z = 139-v*278, a = grains[i*3+2]*tau+z*.018
      const intensity = Math.min(1,v*10,(1-v)*10) * (s.scoop?.active ? 2.5 : 1.4)
      for (let j = 0; j < 2; j++) {
        const h = z+j*6, angle = a+j*.108
        pos.setXYZ(2*i+j,.36*h+r*cos(angle),r*sin(angle),h)
        const light = intensity * (j ? .07 : 1)
        rgb.setXYZ(2*i+j,light*.51,light,light*1.08)
      }
    }
    pos.needsUpdate = rgb.needsUpdate = true
  }
}

function recorder(b) {
  const { box, tube } = b
  box(orange,0,0,0,17,10,10)
  box(chalk,0,0,5.2,16.5,5,.6)
  box(steel,0,0,5.65,7.8,3,.4)
  box(aqua,0,0,5.9,5,.6,.2)
  for (const s of sides) {
    box(carbon,s*8,0,0,2,12,12)
    box(tin,s*8,0,0,.75,12.3,12.3)
    box(brass,s*5,0,0,.8,10.8,11.5)
    for (const k of sides) tube(tin,[-9,s*6,k*6],[9,s*6,k*6],.4)
    tube(slate,[s*3,5,0],[s*6,11,0],.22)
    box(pulse,s*6,11,0,.9,1,.9)
  }
  b.node.rotation.set(.32,-.48,-.22)
}

function lifeboat(b) {
  const { box, tube, band } = b
  tube(carbon,[0,-6,0],[0,-4,0],7.4,7.9,16)
  tube(orange,[0,-4,0],[0,3,0],7.7,6.15,16)
  tube(chalk,[0,3,0],[0,6.5,0],6.1,3.75,16)
  tube(steel,[0,6.5,0],[0,7.5,0],3.55,3.2,16)
  tube(tin,[0,7.5,0],[0,8,0],2.8)
  for (const s of sides) {
    tube(steel,[s*7,-6,0],[s*5,4.8,0],.78)
    tube(chalk,[s*7.55,-4,0],[s*6.1,3.6,0],.75)
    tube(slate,[s*4,5,0],[s*7,7.5,0],.18)
    box(pulse,s*7,7.5,0,.9,.96,.9)
    for (let i = 0; i < 3; i++) box(tin,s*5,-3+i*.6,5.1,1.3,.25,1.4)
  }
  box(glass,0,3.9,5.26,7,2.1,1.18,0,0,-.51)
  box(aqua,0,3.94,5.97,5,.5,.28,0,0,-.51)
  band(steel,0,-.84,6.8,2.8,3.41,1.4)
  tube(chalk,[0,-.84,6.64],[0,-.84,7.68],2.86,2.86,24)
  box(orange,0,-.84,7.72,4.3,1.24,.14)
  box(orange,0,-.84,7.72,1.24,4.3,.15)
  for (let i = 0; i < 12; i++) {
    const t = i*tau/12
    tube(i%3 ? steel : warm,[cos(t)*7.6,-5.5,sin(t)*7.6],[cos(t)*7.6,-4.6,sin(t)*7.6],.25)
  }
  b.node.rotation.set(.05,-.58,.16)
}

function researchShip(b, debris) {
  const { box, tube, band } = b
  // The port elevation faces the approach from the relay. Two pressure
  // hulls still hang together by the lower keel. The broken side is open.
  const barrel = (c,l,r,a,d=a) => tube(c,[l,0,0],[r,0,0],a,d,12)
  barrel(steel,-116,-48,16,19)
  barrel(slate,-106,-84,21)
  barrel(tin,-79,-54,19.6)
  barrel(orange,-64,-60,20)
  barrel(carbon,-55,-49,21,17)
  barrel(steel,11,68,17,21)
  barrel(chalk,17,55,20.5)
  barrel(teal,24,31,21)
  barrel(brass,54,62,21.5)
  barrel(chalk,64,107,23,20)
  barrel(tin,107,125,20,14)
  barrel(steel,125,134,14,7)
  barrel(gold,132,136,9,6)
  for (const x of [-104,-99,-86,-77,-69,-58,14,20,46,52,63,105,115])
    barrel(x === 63 ? navy : slate,x-1,x+1,x > 60 ? 23.3 : 21.6)
  for (const s of sides) {
    // Armoured bells, feed plumbing, and two outboard silos per engine.
    tube(carbon,[-133,13*s,0],[-112,13*s,0],12,7,12)
    tube(slate,[-129,13*s,0],[-116,13*s,0],11.4,8,12)
    tube(tin,[-116,13*s,0],[-88,13*s,0],8.8,9.5,12)
    tube(brass,[-109,s*14,14],[-64,s*14,14],5,5,12)
    tube(slate,[-111,s*14,14],[-108,s*14,14],2.8,5.3)
    for (const x of [-103,-94,-74,-66])
      tube(steel,[x,s*14,14],[x+1.7,s*14,14],5.35)
    tube(tin,[-111,s*11,19],[-75,s*11,19],.63)
    tube(tin,[-75,s*11,19],[-60,s*5,20],.63)
    box(steel,-92,s*24,-1,23,12,11)
    box(teal,-92,s*28,1,18,5,11)
    tube(tin,[-100,s*26,-3],[-95,s*46,-3],1.5)
    tube(tin,[-84,s*26,-3],[-89,s*46,-3],1.5)
    box(slate,-92,s*48,-3,6,35,4)
    array(b,-92,s*44,0,35,16,9)
    if (s === -1) array(b,-92,-62,0,35,16,9)
    else {
      // One radiator has been torn off its hinges.
      box(cell,-102,61,4,14,15,1,.31,.2,.38)
      tube(tin,[-93,52,0],[-85,61,-4],.55)
      tube(tin,[-96,60,0],[-98,67,4],.72)
    }
    for (let j = 0; j < 6; j++) {
      box(navy,-108+j*8,s*4,20,6.3,6,3.2)
      box(j%3 ? slate : brass,-108+j*8,s*4,21.7,4,2.6,.6)
    }
  }

  // A sheared truss, exposed service lines and jagged, charred sheet metal.
  const rng = seedRandom(0xd5512)
  for (const s of sides) {
    tube(steel,[-56,-12,s*10],[18,-12,s*10],2.25)
    tube(brass,[-54,-9,s*11],[16,-9,s*11],.72)
    tube(steel,[-53,11,s*10],[-27,14,s*10],2)
    tube(tin,[-27,14,s*10],[-20,22,s*17],1.5,.45)
    tube(steel,[14,12,s*10],[-7,13,s*10],2)
    tube(tin,[-7,13,s*10],[-13,9,s*12],1,.38)
    for (let i = 0; i < 6; i++) {
      const x = -54 + i*12
      if (i === 2 || i === 3) continue
      tube(slate,[x,-12,s*10],[x+6,12,s*10],.84)
      tube(tin,[x+6,12,s*10],[x+12,-12,s*10],.76)
    }
    for (let j = 0; j < 10; j++) {
      const t = j*tau/10, r = 17+rng()*3
      const x = s > 0 ? 10 : -48
      const edge = [x,r*cos(t),r*sin(t)]
      const tip = [x-s*(5+rng()*16),(r+rng()*10)*cos(t),(r+rng()*10)*sin(t)]
      tube(j%3 ? carbon : tin,edge,tip,1.8,.38,5)
      box(j%3 ? steel : slate,x-s*3,edge[1],edge[2],7+rng()*10,4,2.5,s*rng()*.72,.3,t)
    }
  }
  box(carbon,-17,-15,0,72,5,19)
  for (let j = 0; j < 9; j++) box(j%3 ? slate : carbon,-49+j*8,-14,10,7.4,7,3)
  for (let j = 0; j < 4; j++) {
    const x = -7+j*4
    tube(j%2 ? glow : pulse,[x,2,11],[x+3,8-j,12],.62)
    tube(slate,[-48,6-j*3,0],[-31,-1-j*3,3+j],.8)
  }

  // The working end: raised wheelhouse, sensor mast and an empty orange
  // launch collar matching the lifeboat. Only part of the deck has power.
  box(navy,82,17,0,41,15,29)
  box(chalk,86,24,0,38,7,31)
  box(glass,86,21,15,33,4,3)
  for (let j = 0; j < 8; j++)
    box(j === 2 || j === 6 ? warm : slate,72+j*4,21,16.6,3,1.9,.5)
  box(teal,86,26,16,24,1.4,1)
  box(navy,84,3,21,38,14,3)
  stencil(b,chalk,'DSS',84,3,22.95,1.8)
  for (const s of sides) {
    box(orange,84+s*15,-12,16,4,8,6,0,0,.42)
    tube(slate,[70,s*16,-8],[114,s*17,-8],2.8)
    tube(tin,[114,s*17,-8],[136,s*17,-8],.5)
  }
  box(slate,37,21,0,10,13,11)
  tube(steel,[37,23,0],[37,55,0],2.2,1)
  tube(tin,[23,15,0],[37,44,0],.75)
  tube(tin,[53,13,0],[37,44,0],.75)
  dish(b,37,42,1,11)
  box(red,37,55,0,1.7,1.6,1.7)
  box(steel,37,-14,12,34,24,15)
  tube(carbon,[37,-14,19],[37,-14,20],10)
  band(orange,37,-14,21,8.3,10,3.4)
  band(slate,37,-14,20.5,6.8,8.2,1)
  for (const s of sides) {
    box(chalk,37+s*13,-14,20,2,19,2)
    box(pulse,37+s*12,-23,22,2,1,1.3)
  }
  for (let j = 0; j < 7; j++) box(j%2 ? tin : navy,21+j*5.3,7,19,4.2,10,3)

  // Coasting wreckage, with a piece of the missing blue radiator still
  // recognisable amongst the shards. This turns independently of the hull.
  debris.node.position.set(-16,2,2)
  debris.box(cell,-8,45,14,19,11,1.3,-.6,.4,-.7)
  debris.box(tin,-5,49,11,20,.72,1,-.6,.4,-.7)
  const scrap = [tin,slate,chalk,steel,orange]
  for (let j = 0; j < 48; j++) {
    const t = rng()*tau, r = 24+rng()*65, size = .45+rng()**3*5
    debris.box(scrap[j%5],(rng()-.5)*66,cos(t)*r,sin(t)*r,
      size,size*(.2+rng()),size*.22,rng()*4,rng()*3,rng()*4)
  }
  b.node.rotation.set(.05,.31,.13)
}

// The yards share an axial docking standard. Their industrial superstructures
// and skylines are specific to the work that happens at each port.
const ports = {
  orbit:  { sign:'CALDERA',  trim:0xd47222, yaw:-.48 },
  jovian: { sign:'PELAGOS',  trim:0x148c8c, yaw:-.86 },
  earth:  { sign:'MERIDIAN', trim:0x256096, yaw:.28 },
  deep:   { sign:'LANTERN',  trim:0x785792, yaw:.44 },
}

function container(b, x,y,z, paint) {
  const face = z < 0 ? -1 : 1
  b.box(paint,x,y,z,16,6.4,7)
  for (const s of sides) {
    b.box(steel,x+s*7.4,y,z,.8,6.8,7.6)
    b.box(tin,x+s*4.2,y,z+face*3.57,.3,5.8,.32)
  }
  b.box(chalk,x-4,y+.8,z+face*3.62,4.4,1.6,.3)
  b.box(carbon,x+2,y-1,z+face*3.62,6,1,.3)
}

function exchange(b, crane, rng) {
  const { box, tube } = b
  const freight = [0xc95936,0xa7a696,teal,brass,0x3c618a,0xe19825]
  // The open gantry leaves the moving spreader silhouetted against sky.
  box(steel,0,-22,-29,357,29,42)
  box(slate,0,-84,-27,328,26,48)
  box(orange,0,-91,0,318,6,10)
  box(steel,0,123,-8,276,20,49)
  box(gold,0,127,17,270,10,6)
  box(tin,0,114,21,256,5,9)
  for (const s of sides) {
    const x = s*137
    box(slate,x,19,-28,48,189,32)
    box(chalk,x,71,0,33,57,35)
    box(orange,x,61,16,35,24,11)
    box(navy,x,82,18,35,10,6)
    box(steel,x,0,21,86,5,39)
    box(gold,x,-2,41,84,4,3)
    tube(brass,[s*151,-74,10],[s*100,128,10],5.6,4.1,8)
    tube(slate,[s*183,-21,-21],[s*135,109,-23],4.5)
    tube(tin,[s*113,131,-10],[s*113,165,-10],2.1,1)
    box(pulse,s*113,165,-10,3,3,3)
    box(navy,s*174,-15,-2,22,31,41)
    for (let i = -2; i <= 2; i++) {
      box(i ? warm : aqua,x+i*6,82,21.35,4,5,1)
      box(i%2 ? gold : carbon,s*174+i*3,-15,19,2.6,18,3,-.27)
    }
    for (let i = 0; i < 4; i++) {
      const tier = 2 + Math.floor(3*rng())
      for (let j = 0; j < tier; j++)
        container(b,s*(110+18*i),6+7*j,32,freight[Math.floor(rng()*freight.length)])
    }
    for (let i = 0; i < 6; i++) {
      const u = 12+i*22
      tube(tin,[s*u,-35,0],[s*(u+11),-70,0],1.7)
      tube(tin,[s*(u+11),-70,0],[s*(u+22),-35,0],1.7)
      box(i%3 ? warm : glass,s*(u+8),-80,-1,13,4,5)
      box(slate,s*(u+6),117,20,10,4,3)
    }
    box(aqua,s*153,-81,3,8,10,4)
    crane.box(steel,s*11,0,0,8,6,11)
    crane.tube(slate,[s*9,0,0],[s*9,-19,0],.6)
    crane.box(warm,s*11,-22,0,2,3,4)
    container(crane,s*8.5,-25,0,s > 0 ? teal : orange)
  }
  crane.box(gold,0,-2,0,36,5,11)
  crane.box(chalk,0,-20,0,36,3,9)
  box(navy,0,129,21,118,21,6)
  stencil(b,warm,'CALDERA',0,129,24.6,2.99)
}

function anchorage(b) {
  const { box, tube } = b
  // A refinery: flared atmospheric intakes, ribbed separation column,
  // paired cryogenic farms and a copper return line to each manifold.
  const column = (c, y0,y1, r,d=r) => tube(c,[0,y0,-41],[0,y1,-41],r,d,16)
  column(slate,-186,178,21,26)
  column(teal,127,168,27,48)
  column(steel,168,177,50)
  column(mint,177,181,48)
  column(chalk,181,188,50,46)
  column(brass,-194,-159,12,26)
  for (let i = 0; i < 8; i++) {
    const a = tau*i/8
    tube(tin,[27*cos(a),113,-41+27*sin(a)],[48*cos(a),168,-41+48*sin(a)],1.6)
    column(i%2 ? tin : steel,-153+11*i,-147+11*i,30)
  }
  for (const s of sides) {
    const x = 115*s
    const tank = (c,y0,y1,r,d=r) => tube(c,[x,y0,-19],[x,y1,-19],r,d,16)
    tank(chalk,-95,93,29)
    tank(tin,93,116,29,16)
    tank(steel,-120,-95,14,29)
    tank(teal,67,85,30)
    tank(teal,-85,-67,30)
    tank(mint,114,117,16)
    tank(steel,117,124,14,7)
    for (const y of [-94,-60,-43,44,60,94]) tank(slate,y-2,y+2,30.5)
    for (const k of sides) {
      const y = k*64
      box(steel,s*54,y,-22,92,14,23)
      tube(tin,[s*19,y+k*38,-27],[s*92,y,-27],3.1)
      tube(brass,[s*24,y,-5],[s*99,y,14],3.4)
      tube(brass,[s*99,y,14],[x,y*1.36,14],3.4)
      tube(brass,[x,y*1.36,14],[x,y*1.36,-8],3.4)
      box(chalk,s*51,y,-7,44,13,9)
      box(aqua,s*51,y,-1,29,3.5,4)
    }
    tube(slate,[s*114,0,-24],[s*178,0,-24],11)
    for (const offset of [151,174]) {
      const a = offset*s
      tube(brass,[a,-59,-20],[a,59,-20],10.4)
      for (const y of [-52,-35,35,52]) tube(steel,[a,y-2,-20],[a,y+2,-20],11)
    }
    tube(brass,[x,119,-19],[x,142,-19],3.3)
    tube(brass,[x,142,-19],[s*36,142,-38],3.3)
    box(pulse,x,144,-19,3,4,4)
    tube(chalk,[s*8,56,-15],[s*8,128,-15],3)
    box(navy,s*8,96,-10,12,45,5)
    for (let j = 0; j < 6; j++) box(mint,s*8,81+6*j,-6.5,7,3,3)
  }
}

function lantern(b, sails) {
  // Three folding, dichroic collectors form a slowly turning pinwheel.
  // Tension rails and feeder traces follow the changing chord of each blade.
  sails.node.position.z = -79
  for (let k = 0; k < 3; k++) {
    const a = k*tau/3 + tau/4, x = cos(a), y = sin(a)
    const at = (r,w,z) => [x*r-y*w,y*r+x*w,z]
    const profile = [[36,9],[69,32],[119,58],[150,63],[179,39],[198,4]]
    for (let i = 1; i < profile.length; i++) {
      const [p,u] = profile[i-1], [q,v] = profile[i]
      for (const s of sides) {
        const face = [at(p,-u,s*2),at(q,-v,s*2),at(q,v,s*2),at(p,u,s*2)]
        sails.quad(i%2 ? 0x544675 : 0x363e70,...(s>0 ? face : face.reverse()))
        sails.tube(tin,at(p,s*u,0),at(q,s*v,0),2.35)
        for (let j = 1; j <= 4; j++)
          sails.tube(j === 4 ? brass : slate,at(p,u*s*j/5,2.2),at(q,v*s*j/5,2.2),.47)
      }
      sails.tube(gold,at(q,-v,3),at(q,v,3),.92)
    }
    sails.tube(steel,at(20,0,0),at(201,0,0),5,3)
    sails.tube(warm,at(58,0,5),at(197,0,5),1.35)
    sails.box(glow,...at(198,0,0),9,9,10,a)
  }
  for (const s of sides) {
    b.tube(slate,[s*60,10,25],[s*124,31,28],4)
    b.tube(tin,[s*102,-4,22],[s*124,31,28],2)
    dish(b,s*124,36,28,30)
    b.tube(steel,[s*17,-28,0],[s*17,-106,0],4)
    b.box(brass,s*17,-84,0,11,27,12)
  }
  b.box(warm,0,-101,0,30,6,5)
}

function meridian(wheel) {
  // A revolving segmented habitat behind a fixed axial reception dock.
  wheel.node.position.z = -33
  wheel.band(steel,0,0,0,159,184,23)
  wheel.band(brass,0,0,9,151,156,8)
  wheel.band(tin,0,0,-9,196,201,7)
  for (let i = 0; i < 36; i++) {
    const t = i*tau/36, x = cos(t), y = sin(t)
    const at = (r,z) => [r*x,r*y,z]
    wheel.band(i%6 ? chalk : teal,0,0,0,164,194,34,t-.079,.158,3)
    wheel.band(navy,0,0,18,170,185,4,t-.075,.15,3)
    wheel.box(slate,...at(201,-2),18,13,19,t)
    wheel.box(i%3 ? tin : gold,...at(201,9),16,8,5,t)
    for (let k = -2; k <= 2; k++) {
      const a = t+k*.029
      wheel.box((k+i)%4 ? warm : glass,178*cos(a),178*sin(a),20.3,4.2,3.8,1.1,a)
    }
    if (i%6 !== 0) continue
    wheel.box(slate,...at(97,0),134,15,15,t)
    wheel.box(chalk,...at(105,9),90,11,6,t)
    for (const s of sides) {
      wheel.tube(tin,[52*x-s*18*y,52*y+s*18*x,0],at(160,0),2)
      wheel.tube(steel,at(39,0),[158*x-s*53*y,158*y+s*53*x,0],2.4)
      wheel.box(brass,114*x-s*10*y,114*y+s*10*x,9,33,5,7,t)
    }
    wheel.box(orange,...at(154,12),23,23,12,t)
    wheel.box(aqua,...at(154,19),11,15,2,t)
    wheel.box(red,...at(211,0),3,4,5,t)
  }
}

function terminal(b, port) {
  const { box, tube, band } = b
  tube(steel,[0,0,-84],[0,0,22],49,54,20)
  band(tin,0,0,-63,49,58,12)
  band(port.trim,0,0,-10,46,60,15)
  band(chalk,0,0,11,44,63,17)
  band(warm,0,0,20,52,53,2)

  // A recessed cargo lock and outward-facing transfer pallets keep the
  // opposite elevation legible when coming back from a jump beacon.
  tube(carbon,[0,0,-83],[0,0,-92],43,39,16)
  band(slate,0,0,-101,31,43,20)
  band(port.trim,0,0,-112,31,40,6)
  band(aqua,0,0,-115,31,32.4,2)
  for (let i = 0; i < 12; i++) {
    const t = tau*i/12
    box(i%3 ? chalk : glow,36*cos(t),36*sin(t),-116,5,10,3,t)
  }
  for (const side of sides) {
    box(slate,side*56,0,-97,42,12,17)
    box(steel,side*65,-4,-110,24,5,32)
    box(orange,side*76,1,-110,3,16,33)
    box(warm,side*76,7,-127,3,3,2)
    for (let i = 0; i < 3; i++) container(b,side*64,2+7*i,-118,i ? port.trim : chalk)
  }

  // Berthing arms, hazard stripes, inset running lights and service tanks.
  for (const s of sides) {
    box(slate,s*76,0,20,72,23,23)
    box(tin,s*94,0,34,38,28,12)
    box(steel,s*97,0,40,27,13,6)
    for (let k = -2; k <= 2; k++) box(aqua,s*97+k*5,0,43,2,7,1)
    for (const z of [12,31]) {
      tube(steel,[s*74,-11,z],[s*74,11,z],8)
      tube(brass,[s*74,11,z],[s*74,28,z],7,6)
      tube(tin,[s*74,-11,z],[s*74,-28,z],7,6)
    }
    box(slate,s*46,0,54,12,58,76)
    box(chalk,s*48,0,61,12,51,54)
    box(port.trim,s*49,0,90,13,50,5)
    box(chalk,s*46,-19,96,11,13,40)
    box(navy,s*46,-19,113,12,14,9)
    box(aqua,s*46,-19,118,7,8,2)
    tube(tin,[s*51,23,55],[s*48,-14,110],1.5)
    box(steel,s*39.5,-14,73,2.7,3.6,82)
    for (let j = 0; j < 6; j++)
      box(j%2 ? gold : carbon,s*47,-6+j*5,93,10,3.4,1.4,-s*.23)
    box(steel,0,s*27,52,87,9,58)
    box(tin,0,s*28,68,88,9,23)
  }
  box(carbon,0,0,23,81,49,4)
  box(navy,0,0,26,65,40,3)
  box(glass,0,0,28,57,34,2)
  for (const s of sides) {
    box(warm,s*29,0,29,1,33,1)
    for (let j = 0; j < 6; j++) box(aqua,s*22,-21,34+j*8,1.4,4,4)
  }
  box(navy,0,29,83,78,16,8)
  stencil(b,chalk,'SC-07',0,29,87.5,2.48)
  box(port.trim,0,40,34,44,24,24)
  box(chalk,0,51,34,58,16,26)
  box(glass,0,51,48,53,9,4)
  for (let i = -5; i <= 5; i++) box(i%4 ? warm : slate,i*4.6,51,50.3,3.7,4,1)
  box(navy,0,-28,82,86,15,8)
  stencil(b,warm,port.sign,0,-28,86.5,1.94)
  if (port === ports.earth || port === ports.deep) {
    tube(steel,[0,56,32],[0,95,32],3,1)
    tube(tin,[-17,54,32],[0,77,32],1)
    dish(b,0,75,33,15)
    box(pulse,0,95,32,3,4,3)
  }
  b.node.rotation.y = port.yaw
}

function landingLights(T, paint, parent) {
  // The jambs repeat the approach sequence. At an oblique angle the near
  // row of inset lights can be hidden by its own receiving arm.
  const lamps = new T.InstancedMesh(new T.BoxGeometry(2,2.6,5),paint.runway,36)
  lamps.name = 'Arrival lights'
  parent.add(lamps)
  const matrix = new T.Matrix4(), tint = new T.Color()
  for (let i = 0; i < 18; i++) {
    const side = i%2 ? 1 : -1, step = Math.floor(i/2)
    lamps.setMatrixAt(i,matrix.makeTranslation(side*37.6,-13,37+9*step))
    lamps.setMatrixAt(i+18,matrix.makeScale(1.18,1.06,.34).setPosition(side*53.6,5*step-20,93.2))
  }
  lamps.setColorAt(0,tint)
  lamps.instanceColor.setUsage(T.DynamicDrawUsage)
  return (time,s) => {
    const rate = s.approach?.kind === 'undock' && s.approach.active ? -.65 : .65
    for (let i = 0; i < 9; i++) {
      const wave = (.5+.5*cos(tau*(i/9+time*rate)))**5
      if (s.voyage?.docked) tint.setRGB(.26,3.4,1.23)
      else tint.setRGB(.19+3*wave,1.24+5*wave,1.75+6*wave)
      lamps.setColorAt(i*2,tint)
      lamps.setColorAt(i*2+1,tint)
      lamps.setColorAt(i*2+18,tint)
      lamps.setColorAt(i*2+19,tint)
    }
    lamps.instanceColor.needsUpdate = true
  }
}

// Civilian hulls use +X forward. Opposite circuits are vertically separated,
// behind the port, well above and below all the inter-fix approach lines.
// They are scenery, so neither the contact list nor the helm sees targets.
function traffic(T, paint, parent, rng, freight) {
  const count = freight ? 3 : 5
  const b = assembly(T,paint,parent,freight ? 'Container feeders' : 'Passenger tenders')
  const { box, tube } = b
  if (freight) {
    box(steel,0,-3,0,57,6,16)
    box(chalk,21,2,0,11,14,17)
    box(navy,22,6,0,11,4,18)
    box(warm,27.8,6,0,1.1,2,14)
    box(orange,-22,2,0,9,12,14)
    for (const side of sides) {
      container(b,-9,3,side*4,side > 0 ? teal : gold)
      container(b,8,3,side*4,side > 0 ? orange : tin)
      box(aqua,20,6,side*9,6,1,1)
    }
  } else {
    tube(chalk,[-12,0,0],[10,0,0],4.1,3.3,8)
    tube(navy,[10,0,0],[17,0,0],3.3,1.4,8)
    box(warm,16,.3,0,2,1.4,3.8)
    box(orange,-9,4,0,5,7,1.5,-.46)
    for (const side of sides) {
      box(tin,-3,-1,side*6,9,1.5,12,0,-side*.58)
      box(teal,-6,0,side*10,11,2.4,2)
      for (let j = -2; j <= 2; j++) box(warm,3*j,1,side*3.6,1.8,1.2,1)
    }
  }
  for (const side of sides) {
    const x = freight ? -27 : -12, z = side*(freight ? 5 : 3), r = freight ? 3.3 : 1.85
    tube(carbon,[x+5,0,z],[x-2,0,z],r*.87,r)
    tube(aqua,[x-2,0,z],[x-6,0,z],r*.8,r*.26)
    box(side > 0 ? mint : red,x+6,1,side*(freight ? 8 : 11),1.7,1.7,1.7)
  }
  b.finish(count)
  const pose = new T.Object3D(), phase = rng()*tau
  for (const mesh of b.node.children) mesh.boundingSphere = new T.Sphere(new T.Vector3(),790)
  return time => {
    for (let i = 0; i < count; i++) {
      const t = phase + i*tau/count + time*(freight ? .063 : -.108)
      const side = freight ? 1 : -1
      const dx = -side*465*sin(t), dz = side*133*cos(t)
      pose.position.set(465*cos(t),side*198+10*sin(2*t),-405+133*sin(t))
      pose.rotation.set(.17*sin(t),Math.atan2(-dz,dx),
        Math.atan2(side*20*cos(2*t),Math.hypot(dx,dz)),'YZX')
      pose.updateMatrix()
      for (const mesh of b.node.children) mesh.setMatrixAt(i,pose.matrix)
    }
    for (const mesh of b.node.children) mesh.instanceMatrix.needsUpdate = true
  }
}

function portArt(T, paint, b, { place,seed }) {
  const port = ports[place]
  const rng = seedRandom(seed ^ 0xc409)
  terminal(b,port)
  const moving = assembly(T,paint,b.node,'Port machinery')
  if (place === 'orbit') exchange(b,moving,rng)
  if (place === 'earth') meridian(moving)
  if (place === 'deep') lantern(b,moving)
  if (place === 'jovian') anchorage(b)
  moving.finish()
  const lights = landingLights(T,paint,b.node)
  const cargo = traffic(T,paint,b.node,rng,true)
  const ferry = traffic(T,paint,b.node,rng,false)
  return (time,s) => {
    if (place === 'orbit') moving.node.position.set(96*sin(time*.12),110,22)
    if (place === 'earth') moving.node.rotation.z = time*.011
    if (place === 'deep') moving.node.rotation.z = time*.022
    lights(time,s)
    cargo(time)
    ferry(time)
  }
}

// Broken ice, with cleavage planes, an impact bowl, a raised lip and pale
// mineral seams. Deform by direction so that coincident UV corners stay shut.
function outcrop(T, rng, basalt, detail) {
  const geo = new T.IcosahedronGeometry(1, detail)
  const { position, normal, uv } = geo.attributes
  const rgb = new Float32Array(position.count*3)
  const p = new T.Vector3(), n = new T.Vector3()
  const axis = () => new T.Vector3(rng()-.5,rng()-.5,rng()-.5).normalize()
  const scar = axis(), phase = rng()*tau
  const cuts = Array.from({length:6}, () => [axis(), .74+rng()*.19])
  const dark = new T.Color(basalt ? 0x423538 : 0x344654)
  const frost = new T.Color(basalt ? 0x99846c : 0xc0d9da)
  const color = new T.Color()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position,i)
    const { x,y,z } = p
    const vein = sin(19*y+6*z+phase+1.7*cos(7*x))
    const ridge = sin(7*x-4*z+phase)*cos(6*y+2*x)
    const d = 1-scar.dot(p)
    let r = .93 + .074*ridge + .028*vein + .034*cos(13*x+9*y+5*z)
    for (const [dir,offset] of cuts) r = Math.min(r,offset/Math.max(.1,p.dot(dir)))
    r += .054*Math.exp(-((d-.136)**2)*450) - .17*Math.exp(-d*17)
    r = Math.min(1,r)
    position.setXYZ(i,x*r,y*r*.89,z*r)
    const ice = Math.min(1, .09 + .47*r**5 + .22*ridge + .37*Math.max(0,vein)**5)
    color.copy(dark).lerp(frost,Math.max(0,ice)).toArray(rgb,i*3)
    uv.setXY(i,uv.getX(i)*16,uv.getY(i)*8)
  }
  geo.computeVertexNormals()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position,i).normalize()
    n.fromBufferAttribute(normal,i).lerp(p,.29).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  geo.boundingSphere = new T.Sphere(new T.Vector3(),1)
  return geo
}

function iceField(T, paint, parent, state, rocks) {
  const rng = seedRandom(state.seed ^ 0x1ce), basalt = state.place === 'belt'
  const pose = new T.Object3D(), tint = new T.Color()
  const field = new T.Group()
  field.name = 'Shoals'
  parent.add(field)
  function batch(detail, count) {
    const mesh = new T.InstancedMesh(outcrop(T,rng,basalt,detail),paint.stone,count)
    field.add(mesh)
    return mesh
  }
  const bodies = Array.from({length:Math.min(4,rocks.length)}, () => batch(7, Math.ceil(rocks.length/4)))
  const splinters = batch(0,rocks.length*24)
  const spins = new Map()
  let j = 0
  for (const [i,e] of rocks.entries()) {
    spins.set(e.id,{ mesh:bodies[i%bodies.length], phase:rng()*tau, rate:(rng()-.5)*.012 })
    for (let k = 0; k < 24; k++) {
      const t = rng()*tau, d = e.r + 14 + rng()*219
      pose.position.fromArray(e.p)
      pose.position.x += cos(t)*d
      pose.position.y += (rng()-.5)*d*.86 + .2*sin(t)*d
      pose.position.z += sin(t)*d
      pose.rotation.set(rng()*tau,rng()*tau,rng()*tau)
      const r = 1.5 + rng()**3 * Math.min(20,e.r*.14)
      pose.scale.set(r,r*(.37+rng()*.66),r*(.5+rng()*.74))
      pose.updateMatrix()
      splinters.setMatrixAt(j,pose.matrix)
      splinters.setColorAt(j++,tint.setScalar(.56+rng()*.88))
    }
  }
  return function update(entities,time) {
    for (const mesh of bodies) mesh.count = 0
    for (const e of entities) {
      if (e.dead || e.kind !== 'rock') continue
      const { mesh,phase,rate } = spins.get(e.id)
      pose.position.fromArray(e.p)
      pose.rotation.set(phase*.7+time*rate,phase,phase*.47-time*rate*.3)
      pose.scale.setScalar(e.r)
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++,pose.matrix)
    }
    for (const mesh of bodies) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
}

// Short exposure tracks: fixed samples of space wrap at the invisible outer
// edge. The tail follows the actual velocity, including lateral translation.
function parallax(T, paint, parent) {
  const rng = seedRandom(0x5c07)
  const count = 1200, span = 860
  const seed = Float32Array.from({length:count*4}, rng)
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  const rgb = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',rgb)
  const motes = new T.LineSegments(geo,paint.flecks)
  motes.name = 'Ice and dust'
  motes.frustumCulled = false
  parent.add(motes)
  function wrap(offset) {
    return (offset - Math.floor(offset) - .5) * span
  }
  return function update(s) {
    const { p,v } = s.flight
    const n = s.place === 'rings' || s.place === 'belt' ? count : count/3
    const x0 = p[0]/span, y0 = p[1]/span, z0 = p[2]/span
    motes.position.fromArray(p)
    let k = 0
    for (let j = 0; j < n*4; j += 4) {
      const x = wrap(seed[j]-x0), y = wrap(seed[j+1]-y0), z = wrap(seed[j+2]-z0)
      const d = Math.sqrt(x*x+y*y+z*z)
      // Keep the chase eye, as well as the pilot's eye, inside the near fade.
      if (d <= 125 || d >= span/2) continue
      const a = Math.min(1,(d-125)/52,(span/2-d)/162) * (.085+.58*seed[j+3]**3)
      pos.setXYZ(k,x,y,z)
      rgb.setXYZ(k++,a*.79,a*.94,a)
      pos.setXYZ(k,x+.28+.015*v[0],y-.16+.015*v[1],z+.015*v[2])
      rgb.setXYZ(k++,a*.12,a*.21,a*.28)
    }
    geo.setDrawRange(0,k)
    pos.needsUpdate = rgb.needsUpdate = true
  }
}

function makeContact(T, paint, parent, e, s) {
  const b = assembly(T,paint,parent,e.id)
  let moving, radius, animate
  switch (e.kind) {
    case 'derelict':
      moving = assembly(T,paint,b.node,'Free wreckage')
      researchShip(b,moving)
      radius = 144
      break
    case 'station':
      animate = portArt(T,paint,b,s)
      radius = 220
      break
    case 'beacon':
      if (e.id === 'relay') { relay(b); radius = 64 }
      else { jumpBeacon(b,s.place); radius = 96 }
      break
    case 'pod': lifeboat(b); radius = 11; break
    case 'buoy':
      if (e.id === 'site') { landingFix(b,s.place); radius = 64 }
      else if (e.id === 'stream') { animate = collectionPass(T,paint,b,s.seed); radius = 190 }
      else { buoy(b); radius = 24 }
      break
    case 'cache': recorder(b); radius = 14; break
  }
  b.finish()
  moving?.finish()
  const node = b.node, rest = node.rotation.clone()
  return { node, update(contact, time, state) {
    node.visible = true
    node.position.fromArray(contact.p)
    node.scale.setScalar(contact.r / radius)
    b.flash(contact.scanned ? paint.reply : paint.ping)
    animate?.(time,state)
    switch (contact.kind) {
      case 'derelict':
        moving.node.rotation.x = time*.022
        node.rotation.z = rest.z + .054*sin(time*.034)
        b.flash(paint.fault)
        break
      case 'beacon':
        if (contact.id === 'relay') {
          if (!contact.scanned) b.flash(paint.fault)
        } else node.rotation.z = time*.028
        break
      case 'pod':
        node.rotation.z = rest.z + .23*sin(time*.15)
        node.rotation.x = rest.x + .13*sin(time*.24)
        b.flash(paint.fault)
        break
      case 'buoy':
        if (contact.id === 'buoy') node.rotation.y = rest.y + time*.12
        break
      case 'cache': node.rotation.x = rest.x + time*.11; break
    }
  } }
}

export function createWorld(THREE, group) {
  const paint = materials(THREE), slots = new Map()
  const local = new THREE.Group()
  local.name = 'Inertial contacts'
  group.add(local)
  const dust = parallax(THREE,paint,local)
  const objects = new THREE.Group()
  local.add(objects)
  let place, seed, ice, disposed = false

  function clear() {
    objects.traverse(n => {
      n.geometry?.dispose()
      if (n.isInstancedMesh) n.dispose()
    })
    objects.clear()
    slots.clear()
    ice = undefined
  }
  function update(s, dt) {
    if (disposed) return
    if (s.place !== place || s.seed !== seed) {
      clear()
      place = s.place
      seed = s.seed
      const rocks = s.entities.filter(e => e.kind === 'rock')
      if (rocks.length) ice = iceField(THREE,paint,objects,s,rocks)
    }
    local.visible = !s.landed && !s.nav?.jumping && place !== 'warp'
    if (!local.visible) return

    // Absolute simulation time makes pauses, checkpoint loads and retries
    // agree. No simulation references are held by the visual assemblies.
    const t = s.time ?? 0
    const flash = (.5+.5*cos(t*3.9))**8
    // The same five taps recur on the relay, broken collar and lifeboat.
    const beat = (t%6)/.6
    const distress = beat < 5 ? sin(beat*Math.PI)**6 : 0
    paint.ping.color.setRGB(1.7+5*flash,.59+3.2*flash,.14+.85*flash)
    paint.fault.color.setRGB(1.6+6*distress,.09+1.2*distress,.04+.4*distress)
    paint.reply.color.setRGB(.21,2.8,2.55)
    for (const { node } of slots.values()) node.visible = false
    for (const e of s.entities) {
      if (e.dead || e.kind === 'rock' || e.kind === 'drone') continue
      if (!slots.has(e.id)) slots.set(e.id,makeContact(THREE,paint,objects,e,s))
      slots.get(e.id).update(e,t,s)
    }
    ice?.(s.entities,t)
    dust(s)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    clear()
    group.remove(local)
    local.traverse(n => n.geometry?.dispose())
    for (const item of Object.values(paint)) item.dispose()
  }
  return { update, dispose }
}
