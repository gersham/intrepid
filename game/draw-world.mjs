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
const glow = [4.8,1.16,.12], pulse = [1,1,1]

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
  function finish() {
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
      const mesh = new T.Mesh(geo, material)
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
  S:[15,8,15,1,15], C:[15,8,8,8,15], '-':[0,0,7,0,0],
  0:[15,9,9,9,15], 7:[15,1,2,4,4], D:[14,9,9,9,14],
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

function jumpBeacon(b) {
  const { box, band, tube } = b
  // A clear bore framed by three widely separated range-finding heads.
  band(steel,0,0,-3,72,79,8)
  band(teal,0,0,1,68,72,6)
  band(aqua,0,0,4,68.2,69.2,1.2)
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
  b.node.rotation.set(.14,-.21,0)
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

function station(b, wheel) {
  const { box, tube, band } = b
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
  tube(steel,[0,0,-84],[0,0,22],49,54,20)
  band(tin,0,0,-63,49,58,12)
  band(teal,0,0,-10,46,60,15)
  band(chalk,0,0,11,44,63,17)
  band(warm,0,0,20,52,53,2)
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
    box(teal,s*49,0,90,13,50,5)
    box(chalk,s*46,-19,96,11,13,40)
    box(navy,s*46,-19,113,12,14,9)
    box(aqua,s*46,-19,118,7,8,2)
    tube(tin,[s*51,23,55],[s*48,-14,110],1.5)
    for (let j = 0; j < 6; j++) {
      box(j%2 ? gold : carbon,s*47,-6+j*5,93,10,3.4,1.4,-s*.23)
      box(aqua,s*38.8,-13,37+j*10,2,2,5)
    }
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
  box(teal,0,40,34,44,24,24)
  box(chalk,0,51,34,58,16,26)
  box(glass,0,51,48,53,9,4)
  for (let i = -5; i <= 5; i++) box(i%4 ? warm : slate,i*4.6,51,50.3,3.7,4,1)
  tube(steel,[0,56,32],[0,95,32],3,1)
  tube(tin,[-17,54,32],[0,77,32],1)
  dish(b,0,75,33,15)
  box(pulse,0,95,32,3,4,3)
  b.node.rotation.set(.19,-.34,-.045)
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

function makeContact(T, paint, parent, e) {
  const b = assembly(T,paint,parent,e.id)
  let moving, radius
  switch (e.kind) {
    case 'derelict':
      moving = assembly(T,paint,b.node,'Free wreckage')
      researchShip(b,moving)
      radius = 144
      break
    case 'station':
      moving = assembly(T,paint,b.node,'Habitat wheel')
      station(b,moving)
      radius = 220
      break
    case 'beacon':
      if (e.id === 'relay') { relay(b); radius = 64 }
      else { jumpBeacon(b); radius = 96 }
      break
    case 'pod': lifeboat(b); radius = 11; break
    case 'buoy': buoy(b); radius = 24; break
    case 'cache': recorder(b); radius = 14; break
  }
  b.finish()
  moving?.finish()
  const node = b.node, rest = node.rotation.clone()
  return { node, update(contact, time) {
    node.visible = true
    node.position.fromArray(contact.p)
    node.scale.setScalar(contact.r / radius)
    b.flash(contact.scanned ? paint.reply : paint.ping)
    switch (contact.kind) {
      case 'station': moving.node.rotation.z = time*.011; break
      case 'derelict':
        moving.node.rotation.x = time*.022
        node.rotation.z = rest.z + .054*sin(time*.034)
        b.flash(paint.fault)
        break
      case 'beacon':
        if (contact.id !== 'relay') node.rotation.z = time*.028
        break
      case 'pod':
        node.rotation.z = rest.z + .23*sin(time*.15)
        node.rotation.x = rest.x + .13*sin(time*.24)
        b.flash(paint.fault)
        break
      case 'buoy': node.rotation.y = rest.y + time*.12; break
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
    const distress = (.5+.5*cos(t*3.35))**4 * (.5+.5*cos(t*15.5))**2
    paint.ping.color.setRGB(1.7+5*flash,.59+3.2*flash,.14+.85*flash)
    paint.fault.color.setRGB(1.6+6*distress,.09+1.2*distress,.04+.4*distress)
    paint.reply.color.setRGB(.21,2.8,2.55)
    for (const { node } of slots.values()) node.visible = false
    for (const e of s.entities) {
      if (e.dead || e.kind === 'rock' || e.kind === 'drone') continue
      if (!slots.has(e.id)) slots.set(e.id,makeContact(THREE,paint,objects,e))
      slots.get(e.id).update(e,t)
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
