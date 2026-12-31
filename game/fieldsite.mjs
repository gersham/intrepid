import { add, clamp, cross, dot, len, mul, norm, seedRandom, sub } from './math.mjs'

// Vesper. The shore controller walks on y=0. The three survey points are
// standing positions beside the instruments, clear of their solid footprints.
const stops = [
  ['mast', 'Recorder mast', -8.1, -69],
  ['fossil', 'Glass fossil', -18, -108],
  ['resonator', 'Resonator', 29, -121],
]
const footprints = [
  [-15.55,-71.35,-9.73,-67.3], // mast and field cases
  [-13.13,-72.7,-11.9,-71],    // rear stabiliser
  [-31.6,-126.4,-13.2,-113.7], // buried end of the coil
  [-24,-114,-14.9,-110.18],    // exposed section and optical bench
  [24.45,-129.8,33.55,-122.5], // sounding stones
]
const { sin, cos, PI } = Math, tau = 2 * PI
const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], sides = [-1,1]
const slate = 0x34444f, black = 0x111b26, steel = 0x778a94, foil = 0xb6c7c7
const chalk = 0xe6dac1, enamel = 0xeb692a, yellow = 0xffb339, brass = 0xb07948
const shale = 0x342e36, flint = 0x1b1d29, tar = 0x100f17, bronze = 0x956047
const white = [3.5,3.15,2.5], amber = [4.8,1.38,.16], ice = [.18,3.48,4.4]
const tones = { mast: amber, fossil: white, resonator: ice, lift: [.42,1.9,2.4] }
const socketZ = -124.78

function centre(points) {
  return mul(points.reduce(add), 1 / points.length)
}

// Flat facets, hard paint edges and separate cut faces. Each finish is one
// indexed draw, including the small stencils, cable clips and instrument legs.
function batch(T, alpha = false) {
  const xyz = [], rgb = [], indices = [], colours = new Map()
  function face(paint, points, inside, opacity) {
    const base = xyz.length / 3, [a,b,c] = points
    const flip = inside && dot(cross(sub(b,a), sub(c,a)), sub(a,inside)) < 0
    if (!colours.has(paint)) colours.set(paint, Array.isArray(paint) ? paint : new T.Color(paint).toArray())
    const tint = colours.get(paint)
    for (let i = 0; i < points.length; i++) {
      xyz.push(...points[i])
      rgb.push(...tint)
      if (alpha) rgb.push(opacity?.[i] ?? 1)
      if (i >= 2) indices.push(base, base + i - (flip ? 0 : 1), base + i - (flip ? 1 : 0))
    }
  }
  function loft(paint, rows) {
    const colour = typeof paint === 'function' ? paint : () => paint
    function cap(k, neighbour) {
      const rim = rows[k], c = centre(rim), inside = centre(rows[neighbour])
      if (rim.length <= 12) return face(colour(k,-1),rim,inside)
      // Chipped edges on the exposed cross-section make it concave.
      for (let j = 0; j < rim.length; j++) face(colour(k,-1),[c,rim[j],rim[(j+1)%rim.length]],inside)
    }
    cap(0,1)
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i+1]
      const inside = mul(add(centre(a), centre(b)), .5)
      for (let j = 0; j < a.length; j++) {
        const k = (j+1) % a.length
        face(colour(i,j), [a[j],a[k],b[k],b[j]], inside)
      }
    }
    cap(rows.length-1,rows.length-2)
  }
  function box(paint, p, width, height, depth, yaw = 0) {
    const x = mul([cos(yaw),0,-sin(yaw)], width/2), z = mul([sin(yaw),0,cos(yaw)], depth/2)
    loft(paint, sides.map(side => {
      const q = add(p, [0,side*height/2,0])
      return [sub(sub(q,x),z), add(sub(q,z),x), add(add(q,x),z), add(sub(q,x),z)]
    }))
  }
  function rod(paint, a, b, radius, tip = radius, count = 6) {
    const axis = norm(sub(b,a))
    const x = norm(cross(axis, Math.abs(axis[2]) > .94 ? X : Z)), z = cross(x,axis)
    const row = (p,r) => Array.from({ length: count }, (_,i) => {
      const t = i * tau / count
      return add(p, add(mul(x,r*cos(t)), mul(z,r*sin(t))))
    })
    loft(paint, [row(a,radius),row(b,tip)])
  }
  function mount(root, name, material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb,alpha ? 4 : 3))
    g.setIndex(indices)
    if (!material.isMeshBasicMaterial) g.computeVertexNormals()
    if (material.map) {
      const normals = g.attributes.normal, uv = new Float32Array(normals.count * 2)
      for (let i = 0; i < normals.count; i++) {
        const x = xyz[3*i], y = xyz[3*i+1], z = xyz[3*i+2]
        uv[2*i] = (Math.abs(normals.getX(i)) > .74 ? z : x) * .22
        uv[2*i+1] = (Math.abs(normals.getY(i)) > .74 ? z : y) * .26 + x * .03
      }
      g.setAttribute('uv', new T.BufferAttribute(uv,2))
    }
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g,material)
    mesh.name = name
    root.add(mesh)
    xyz.length = rgb.length = indices.length = 0
    colours.clear()
    return mesh
  }
  return { face, loft, box, rod, mount, get offset() { return rgb.length } }
}

// The same striations modulate the albedo and bump. Wind has polished the
// raised glassy layers, leaving fine dark, pitted inclusions between them.
function laminae(T, random) {
  const size = 128, pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x*tau/size, v = y*tau/size
      const fold = v + .16*sin(2*u + v) + .045*cos(5*u - 3*v)
      const vein = Math.abs(sin(7*fold + .4*sin(3*u)))
      const grain = 209 + 15*sin(33*fold) + 24*random() - 76*(1-vein)**7
      const g = random() < .012 ? grain * .48 : grain
      pixels.set([g,g,Math.min(g+5,255),255], 4*(y*size+x))
    }
  }
  const map = new T.DataTexture(pixels,size,size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// Soft contact occlusion and pools of reflected light on the shared ground.
// The sun projects towards -X,+Z. No light or shadow pass is added to the ship.
function pool(layer, paint, x, z, rx, rz, strength, yaw = 0) {
  const centre = [x,.013,z]
  const edge = (t,r) => [x+r*(rx*cos(t)*cos(yaw)-rz*sin(t)*sin(yaw)),.013,
    z+r*(rx*cos(t)*sin(yaw)+rz*sin(t)*cos(yaw))]
  for (let i = 0; i < 18; i++) {
    const a = tau*i/18, b = tau*(i+1)/18
    layer.face(paint, [centre,edge(b,.53),edge(a,.53)], null, [strength,strength*.61,strength*.61])
    layer.face(paint, [edge(a,.53),edge(b,.53),edge(b,1),edge(a,1)], null, [strength*.61,strength*.61,0,0])
  }
}

// A broken, slightly twisted basalt prism. Its cross-section is deliberately
// irregular so the warm rim and the cold sky reflection split on separate faces.
function blade(b, foot, tip, radius, phase, paint = flint) {
  const axis = norm(sub(tip,foot))
  const u = norm(cross(axis, Math.abs(axis[2]) > .9 ? X : Z)), v = cross(axis,u)
  const rows = [[0,.81],[.22,1],[.8,.53],[1,.065]].map(([t,r]) => {
    const c = add(foot, mul(sub(tip,foot), t))
    return Array.from({ length: 6 }, (_,j) => {
      const a = phase + j*tau/6 + t*.24
      const w = radius * r * (j % 2 ? 1 : .82)
      return add(c, add(mul(u,w*cos(a)), mul(v,w*.72*sin(a))))
    })
  })
  b.loft((i,j) => j === 2 ? shale : j === 4 ? tar : paint, rows)
}

// A chambered organism fossilised in black glass. Follow its dorsal ridge
// from the buried tail up over the field and back through its own silhouette.
// The chamber walls roll about the spine as it recedes from the landing site.
function coil(t, across = 0, front = 0) {
  const a = -2.27 - 8.88*t, twist = .26*sin(12*t) - .11
  const width = 5.08 - 3.46*t
  const r = 29 - 23.4*t + width * (across*cos(twist) - front*sin(twist))
  const z = -120 - 15*t - 1.5*sin(8*t) + width * (front*cos(twist) + across*sin(twist))
  return [1 + r*cos(a), 20.65 + r*sin(a), z]
}

function fossilSpine({ stone, glow, shade, signal, random }) {
  const section = [[-1,-.12],[-.89,.5],[-.58,.86],[-.12,1.06],[.34,.98],
    [.8,.68],[1.05,.10],[.94,-.56],[.42,-.94],[-.31,-.9],[-.83,-.62]]
  const slateGlass = [0x161823,0x282c36,0x34333d,0x222630,0x181c27]
  const count = 35
  for (let i = 0; i < count; i++) {
    // Five conspicuous fractures. There is only sky between the pieces.
    const fracture = i % 7 === 3
    const start = (i + .035) / count, end = (i + (fracture ? .6 : .96)) / count
    const t = (start+end)/2, size = 1 - .66*t
    const strata = section.map(() => .93 + .14*random())
    const rows = [[0,.78],[.1,.95],[.36,1.05],[.85,1],[1,.79]].map(([k,w]) =>
      section.map(([x,z],j) => {
        const r = w * strata[j]
        return coil(start+(end-start)*k, x*r, z*r)
      }))
    stone.loft((k,j) => {
      if (j < 0) return tar
      if (k === 3) return (i+j)%4 ? 0x55505a : bronze
      if (!k) return flint
      return slateGlass[(i+j+k) % slateGlass.length]
    }, rows)

    // Calcite seams split the dark face. A thin second seam picks up the
    // rhythm of the resonator, in banks of five chambers.
    const seam = (k,f) => add(add(mul(rows[k][2],1-f), mul(rows[k][3],f)), [0,0,.025])
    for (let k = 0; k < 4; k++) {
      stone.rod(i%3 ? bronze : 0xbba785, seam(k,.21), seam(k+1,.21), .074*size)
    }
    signal(i % 5, () => {
      glow.rod([.12,1.28,1.55],seam(1,.34),seam(2,.34),.04*size)
      glow.rod([.12,1.28,1.55],seam(2,.34),seam(3,.34),.04*size)
    })

    if (i > 1 && t < .49) {
      const reach = 1.64 + random()*.62 + (i%3 === 1 ? .63 : 0)
      blade(stone,coil(t,.64,.05),coil(t-.015,reach,.19),1.86*size,random()*tau)
      blade(stone,coil(t,.55,.49),coil(t-.008,reach*.71,1.19),1.02*size,random()*tau,shale)
    }
    if (fracture) {
      for (let k = 0; k < 6; k++) {
        const side = random()*1.65-.85, front = random()*1.34-.51
        blade(stone, coil(end+.004,side,front), coil(end+.009,side+.13,front-.07),
          (.11+.3*random())*size, random()*tau)
      }
    }
    const [x,y,z] = coil(t)
    if (y > 0) pool(shade,0x201426,x-y*80/48,z+y*55/48,12*size,6*size,.135,-.6)
  }
  pool(shade,0x160e16,-21,-118,13,8,.76)
  for (let i = 0; i < 23; i++) {
    const x = -30 + random()*15, z = -124 + 8.6*random()
    blade(stone, [x,-.55,z], [x+random()*2-1,.3+random()**2*4,z-.8],
      .4+random()*.76, random()*tau, i%3 ? shale : flint)
  }
}

// The excavated cross-section repeats the skyline at hand scale. Warm
// mineral septa and a travelling sheet of survey light reveal the chambers.
function sectionFace({ stone, glow, shade, spill, scan, random, signal }) {
  const face = (a,r,z = 0) => [-19.5+1.83*r*cos(a),1.27+1.46*r*sin(a),-110.73+z]
  const edge = Array.from({ length: 28 }, (_,i) => .97+.14*random()+.055*sin(i*1.6))
  const cuts = [[1.73,-6.6],[1.38,-2.15],[1.21,-.48],[1.01,-.03],[.9,0]]
  stone.loft((k,j) => j < 0 ? flint : k === 3 ? bronze : (k+j)%3 ? shale : 0x554449,
    cuts.map(([r,z]) => edge.map((f,i) => face(i*tau/edge.length,r*f,z))))
  const spiral = t => face(-.9+10.7*t,.85-.79*t,.04)
  for (let i = 0; i < 72; i++) {
    const t = i/72, a = spiral(t), b = spiral((i+1)/72)
    stone.rod(i%5 ? 0xd5b781 : brass, a, b, .053-.034*t)
    if (i % 3 === 0 && t < .87) {
      const c = face(-.9+10.7*t+.14, Math.max(.065,.54-.79*t),.017)
      stone.rod(0x967151,a,c,.031,.012)
      signal('wave', () => glow.rod([1.5,.55,.15],add(a,[0,0,.028]),c,.014),t)
    }
  }
  scan.box([.3,2.1,2.9],[-19.5,0,-110.575],3.96,.018,.024)
  scan.face([.09,.8,1.24],[[-21.46,-.28,-110.574],[-17.54,-.28,-110.574],
    [-17.54,0,-110.574],[-21.46,0,-110.574]],null,[0,0,.22,.22])
  for (const x of [-21.49,-17.51]) scan.box(ice,[x,0,-110.46],.17,.092,.054)
  pool(shade,0x1a1018,-19.5,-111.7,4.45,2.7,.72)
  pool(spill,[1,.55,.23],-19.5,-109.9,2.8,2.2,.25)
}

// A common field kit. Cut the lettering into the same batch as the lamps so
// the name and station number survive backlighting without a canvas or font.
const letters = {
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 6:[7,8,16,30,17,17,14],
  7:[31,1,2,4,8,8,8], A:[14,17,17,31,17,17,17], E:[31,16,16,30,16,16,31],
  F:[31,16,16,30,16,16,16], I:[14,4,4,4,4,4,14], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
}

function stencil(b, p, paint, text, x, y, scale) {
  for (let i = 0; i < text.length; i++) {
    letters[text[i]].forEach((row,j) => {
      for (let k = 0; k < 5; k++) {
        if (!(row & (16>>k))) continue
        const left = x + (6*i+k)*scale
        while (k < 4 && (row & (8>>k))) k++
        const right = x + (6*i+k+1)*scale, top = y - j*scale
        b.face(paint, [p(left,top-scale,.254),p(right,top-scale,.254),p(right,top,.254),p(left,top,.254)])
      }
    })
  }
}

function instrument({ gear, glow, signal, shade }, index, x, z, yaw) {
  const id = stops[index][0], tone = tones[id]
  const p = (u,h,v) => [x+u*cos(yaw)+v*sin(yaw),h,z-u*sin(yaw)+v*cos(yaw)]
  const box = (c,u,h,v,w,b,d) => gear.box(c,p(u,h,v),w,b,d,yaw)
  for (const s of sides) {
    box(slate,s*.59,.51,0,.105,1,.12)
    box(steel,s*.59,.055,0,.29,.11,.68)
    box(enamel,s*.59,.42,0,.115,.15,.13)
    box(steel,s*.83,1.28,0,.08,.98,.46)
  }
  box(black,0,1.27,0,1.64,1.02,.4)
  box(chalk,0,1.73,0,1.76,.115,.55)
  box(slate,0,1.29,.212,1.56,.72,.072)
  box(black,.25,1.41,.242,.94,.34,.018)
  box(steel,0,.8,.045,1.74,.1,.57)
  box(enamel,-.79,1.27,.214,.065,.84,.08)
  // The field map reserves number 01 for the ship's lift.
  stencil(glow,p,[1.16,1.09,.9],'0'+(index+2),-.71,1.57,.037)
  stencil(glow,p,[.83,.92,.9],id.toUpperCase(),-.705,1.167,.026)
  // Each little scope repeats the signature the player will tune in the reader.
  if (id === 'resonator') {
    for (let i = 0; i < 5; i++) {
      const u = -.086+i*.17, h = i < 3 ? .095 : .212
      signal(i, () => glow.box(tone,p(u,1.32+h/2,.268),.052,h,.023,yaw))
    }
  } else {
    const peaks = id === 'mast' ? [.32,.45,.58] : [.39,.65]
    function trace(t,offset) {
      let h = 1.316 + offset
      for (const peak of peaks) {
        const d = (t-peak)/(id === 'mast' ? .019 : .081)
        h += .194*Math.exp(-d*d)
      }
      return p(-.18+.86*t,h,.266)
    }
    for (let i = 0; i < 48; i++) {
      const a = i/48, b = (i+1)/48
      glow.face(tone,[trace(a,0),trace(b,0),trace(b,.016),trace(a,.016)])
    }
  }
  for (let i = 0; i < 5; i++) box(i === 0 ? enamel : steel,-.086+i*.17,1.605,.245,.082,.026,.016)
  signal(id, () => glow.box(tone,p(0,1.795,.04),1.32,.035,.31,yaw))
  pool(shade,black,x,z,1.52,.87,.63,-yaw)
}

function caseBox({ gear, shade }, x, z) {
  gear.box(slate,[x,.31,z],1.14,.57,.71)
  gear.box(enamel,[x,.62,z],1.19,.115,.76)
  gear.box(black,[x,.365,z+.37],.36,.11,.046)
  for (const s of sides) {
    gear.box(black,[x+s*.51,.34,z],.085,.68,.78)
    gear.box(foil,[x+s*.36,.52,z+.378],.082,.16,.055)
    gear.box(steel,[x+s*.36,.675,z],.09,.05,.68)
  }
  pool(shade,black,x,z,1.03,.77,.7)
}

// The weather dish has seized with one sector torn away. Only the stripped
// signal lead below it still moves, tugging against the insulation at each tap.
function weatherStation({ gear, glow, lead }) {
  const hub = [-12.31,8.17,-69.38], axis = norm([.55,.29,.84])
  const right = norm(cross(Y,axis)), up = cross(axis,right)
  const at = d => add(hub,mul(axis,d))
  const rim = (a,r=1) => add(at(.47*r*r),add(mul(right,1.74*r*cos(a)),mul(up,1.74*r*sin(a))))
  gear.rod(slate,at(-.83),at(.07),.42,.24,12)
  gear.rod(enamel,at(-.34),at(-.21),.45,.45,12)
  for (let i = 0; i < 24; i++) {
    const a = tau*i/24, b = tau*(i+1)/24
    for (let j = 0; j < 4; j++) {
      if (i === 9 && j > 0) continue
      const r = .12+j*.22
      const panel = [rim(a,r),rim(a,r+.22),rim(b,r+.22),rim(b,r)]
      gear.face(i%6 ? chalk : foil,panel)
      gear.face(slate,panel.reverse())
    }
    if (i !== 9) gear.rod(i%6 === 0 ? enamel : black,rim(a),rim(b),.055)
    if (i%8 === 0) gear.rod(steel,rim(a,.97),at(1.28),.041)
  }
  gear.rod(black,at(1.1),at(1.44),.19,.11,10)
  gear.rod(yellow,at(1.29),at(1.4),.159,.148,10)
  gear.box(black,[-12.67,3.06,-69.49],.71,.54,.12)
  stencil(glow,(x,y,z) => [-12.67+x,y,-69.67+z],[.85,.75,.58],'06',-.26,3.22,.047)
  const point = t => [-12.44+1.43*t*t+.27*sin(PI*t),5.31-3.78*t,-69.72+.3*t+.38*sin(PI*t)]
  for (let i = 0; i < 20; i++) {
    const a = point(i/20), b = point((i+1)/20)
    if (i >= 11 && i < 15) {
      for (const s of [-1,0,1]) {
        const strand = p => add(p,[.027*s,0,.036*s])
        lead.rod(s ? 0xf49850 : brass,strand(a),strand(b),.017)
      }
    } else {
      const collar = i === 10 || i === 15
      lead.rod(collar ? yellow : black,a,b,collar ? .077 : .059)
    }
  }
}

function mast(field) {
  const { gear, glow, shade, spill, signal } = field
  const x = -12.67, z = -70
  const p = (y,r = 0,a = 0) => [x+r*cos(a),y,z+r*sin(a)]
  const post = (paint,y,h,r,tip = r) => gear.rod(paint,p(y),p(y+h),r,tip,12)
  // Three outriggers, screw jacks, and a telescopic triangular lattice.
  for (let j = 0; j < 3; j++) {
    const a = .61 + j*tau/3
    gear.rod(black,p(.02,2.23,a),p(.15,2.23,a),.31,.24,8)
    gear.rod(steel,p(.12,2.23,a),p(.71,2.23,a),.1)
    gear.rod(chalk,p(.55,2.23,a),p(3.18,.23,a),.138,.1)
    gear.rod(enamel,p(.51,2.23,a),p(1.03,1.84,a),.162,.158)
    gear.rod(slate,p(.59,2.23,a),p(.95,.22,a),.06)
    gear.rod(steel,p(2.94,.39,a),p(8.24,.19,a),.062)
    for (let i = 0; i < 7; i++) {
      const r = .39 - .2*i/7, y = 2.94 + i*.757
      gear.rod(i%2 ? chalk : steel,p(y,r,a),p(y+.757,r-.2/7,a+tau/3),.029)
    }
  }
  post(slate,.12,2.96,.29,.22)
  post(steel,.94,.57,.39)
  post(black,2.78,.52,.52)
  post(enamel,3.18,.22,.56)
  post(slate,3.35,4.8,.116)
  post(chalk,5.09,.57,.405,.38)
  post(enamel,5.64,.19,.4)
  post(black,8.06,.37,.39)
  post(chalk,8.25,2.75,.103,.055)
  post(slate,10.85,.24,.14)
  signal('mast', () => glow.rod(amber,p(11.07),p(11.38),.121,.078,10))

  weatherStation(field)
  // Split swallowtail in the prevailing wind, sewn stripe through both faces.
  const cloth = (u,v) => [x-.12-2.81*u,10.56-.86*v-.37*u+.11*sin(u*8),z+.23*sin(9*u)-.22*u]
  for (let i = 0; i < 12; i++) {
    const l = i/12, r = (i+1)/12
    for (const s of [0,1]) {
      const edge = t => .5 + (s-.5)*Math.max(0,(t-.71)*3.4)
      const points = [cloth(l,s),cloth(r,s),cloth(r,edge(r)),cloth(l,edge(l))]
      const paint = i === 1 || i === 8 ? chalk : enamel
      gear.face(paint,points)
      gear.face(paint,points.reverse())
    }
  }
  // Hinged battery panel, individual strings and a spare cable reel.
  gear.box(slate,[-14.67,1.23,-70.9],1.36,2.15,.14)
  gear.box(0x1a3051,[-14.67,1.23,-70.8],1.25,2.03,.09)
  for (let j = -3; j <= 3; j++) gear.box(steel,[-14.67,1.23+j*.29,-70.744],1.25,.019,.022)
  for (let j = -1; j <= 1; j++) gear.box(brass,[-14.67+j*.31,1.23,-70.739],.018,2.03,.024)
  for (const s of sides) gear.box(steel,[-14.67+s*.51,.225,-70.9],.085,.45,.45)
  gear.rod(black,[-12.9,.47,-68.9],[-12.9,.47,-68.3],.4)
  for (const y of [-68.9,-68.3]) gear.rod(enamel,[-12.9,.47,y],[-12.9,.47,y+.055],.46,.46,12)
  instrument(field,0,-10.65,-69.72,.97)
  caseBox(field,-11.33,-67.93)
  pool(shade,black,x,z,3.85,3.1,.63)
  pool(shade,black,x-8.2,z+5.65,11.3,.85,.34,-.6)
  pool(spill,[1,.41,.1],-10.09,-69.3,1.9,1.1,.32,-.76)
}

function opticalBench(field) {
  const { gear, glow, signal } = field
  for (const side of sides) {
    const x = -19.5+side*1.99
    gear.box(black,[x,.076,-110.64],.39,.15,.5)
    gear.box(slate,[x,1.48,-110.64],.138,2.92,.14)
    gear.rod(steel,[x,.07,-112.72],[x,2.22,-110.66],.056)
    for (let i = 0; i < 13; i++) {
      gear.box(i%2 ? enamel : chalk,[x,.32+i*.2,-110.55],.138,.2,.05)
      gear.box(black,[x-side*.04,.38+i*.2,-110.516],.06,.019,.027)
    }
    gear.box(yellow,[x,2.94,-110.65],.24,.26,.34)
    glow.box(white,[x,2.94,-110.465],.12,.14,.045)
  }
  gear.box(slate,[-19.5,2.9,-110.65],3.97,.115,.146)
  gear.box(black,[-19.5,2.97,-110.61],2.08,.24,.44)
  signal('fossil', () => glow.box(white,[-19.5,2.84,-110.48],1.92,.045,.18))
  caseBox(field,-23.08,-111.9)
  instrument(field,1,-15.94,-111.01,.04)
}

// The survey cell fits the open case below the resonator. The divots cut
// through the paint on the lid are a physical copy of the short/long clue.
function fieldCase({ gear, glow, shade, signal, cell }) {
  const x = 29.45, z = -123.1
  const p = (u,h,v) => [x+u,h,z+v]
  gear.box(slate,p(0,.29,0),1.36,.56,.64)
  gear.box(enamel,p(0,.6,0),1.55,.24,.78)
  gear.box(black,p(0,.724,0),1.38,.035,.66)
  gear.box(enamel,p(0,1.05,-.33),1.55,.76,.13)
  gear.box(slate,p(0,1.05,-.254),1.42,.61,.055)
  gear.box(black,p(.16,1.12,-.214),1.02,.22,.035)
  stencil(glow,(u,h,v) => p(u,h,v-.47),[1.2,.98,.65],'27',-.65,1.2,.022)
  for (const s of sides) {
    gear.box(steel,p(s*.625,.62,.4),.1,.18,.045)
    gear.box(black,p(s*.686,.28,0),.083,.56,.69)
    gear.box(steel,p(s*.33,.777,.025),.082,.112,.46)
    gear.box(brass,p(s*.28,.773,.025),.028,.082,.32)
    gear.rod(black,p(s*.69,.675,.21),p(s*.69,1.13,-.24),.024)
  }
  let left = -.29
  for (let i = 0; i < 5; i++) {
    const w = i < 3 ? .07 : .205
    const u = left+w/2
    gear.box(foil,p(u,1.12,-.191),w+.018,.061,.017)
    signal(i, () => glow.box(amber,p(u,1.12,-.18),w,.031,.012))
    left += w+.063
  }
  for (let i = -2; i <= 2; i++) gear.box(brass,p(i*.087,.758,-.11),.032,.053,.133)
  cell.box(chalk,p(0,.851,.03),.53,.215,.36)
  cell.box(black,p(0,.967,.03),.39,.04,.266)
  cell.box(enamel,p(0,.997,.03),.28,.039,.081)
  for (const s of sides) cell.box(brass,p(s*.214,.947,.03),.058,.044,.38)
  pool(shade,black,x,z,1.27,.69,.78)
}

function resonator(field) {
  const { stone, glow, shade, spill, signal, suspended, core, random } = field
  // The stone forks have no manufactured edges. Their five inner channels
  // carry the same five pulses as the traces on the survey boxes.
  const heights = [9.4,13.8,10.3,15.2,8.7]
  for (let i = 0; i < 5; i++) {
    const a = PI + i*PI/4, x = 29+2.51*cos(a), z = -125.28+3.24*sin(a)
    const h = heights[i]
    const rows = [[-.06,.96],[.19,.82],[.67,.56],[.94,.37],[1,.039]].map(([t,w]) => {
      const flare = (1.35*sin(t*PI)+.63*t)*cos(a)
      const point = [x+flare,h*t,z+.37*sin(4*t+i)-.72*t]
      return Array.from({ length: 7 }, (_,k) => {
        const q = k*tau/7+.14*t
        return add(point,[w*sin(q),.31*w*sin(2*q),w*cos(q)])
      })
    })
    stone.loft((j,k) => k===0 || k===6 ? 0x123a43 : j===3 ? steel : (k+i)%3 ? flint : shale, rows)
    signal(i, () => {
      for (let j = 0; j < 4; j++) {
        const p = add(rows[j][0],[0,0,.022]), q = add(rows[j+1][0],[0,0,.022])
        glow.rod(ice,p,q,.055,.042)
      }
    })
    pool(shade,black,x-.78*h,z+.535*h,h*1.18,1.1,.38,-.6)
  }
  // Leave the socket and the open case in front clear of splinters.
  for (let i = 0; i < 15; i++) {
    const a = PI*(.9+1.2*i/14), r = 1.67+random()*.69
    const x = 29+r*cos(a), z = -126+r*sin(a)
    blade(stone,[x,-.32,z],[x+.47*cos(a),.48+random()*.98,z+.26*sin(a)],.37+random()*.28,a)
  }
  stone.rod(tar,[29,-.06,socketZ],[29,.36,socketZ],1.13,.85,10)
  stone.rod(steel,[29,.35,socketZ],[29,.4,socketZ],.85,.82,10)
  glow.rod(ice,[29,.405,socketZ],[29,.433,socketZ],.59,.63,10)

  // A double-ended shard hangs unsupported over its empty socket. Rind and
  // luminous inclusions rotate together rather than facing the camera.
  const rings = [[-1.85,.035],[-.43,.67],[.23,.73],[1.31,.31],[2.27,.028]]
    .map(([y,r]) => Array.from({ length: 5 }, (_,i) => {
      const a = i*tau/5 + y*.22
      return [r*sin(a),y,r*cos(a)]
    }))
  suspended.loft((j,k) => (j+k)%2 ? flint : 0x216172,rings)
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < rings.length-1; j++) core.rod(ice,rings[j][i],rings[j+1][i],.025)
    const a = i*tau/5, p = [1.04*sin(a),.64*sin(2*a),1.04*cos(a)]
    blade(suspended,add(p,[0,-.24,0]),add(p,[0,.39,0]),.113,a)
    core.rod(white,add(p,[0,-.26,0]),add(p,[0,-.21,0]),.038)
  }
  pool(shade,black,29,-126,5.1,4.7,.77)
  pool(spill,[.09,1,1.36],29,-124.3,3.45,3.3,.36)
  instrument(field,2,26.64,-123.55,.52)
  fieldCase(field)
  caseBox(field,31.88,-123.53)
}

// Armoured signal cable laid in four runs from the lift. The low saddles
// double as directional lamps. They are flush enough to walk straight over.
function trail({ gear, glow, signal }, from, to, source, destination) {
  const ray = sub(to,from), distance = len(ray), forward = norm(ray)
  const side = [forward[2],0,-forward[0]]
  const yaw = Math.atan2(forward[0],forward[2])
  function point(t) {
    const bend = sin(PI*t)*(.74+.25*sin(t*11)+.17*sin(t*23))
    return add(add(from,mul(ray,t)),mul(side,-bend))
  }
  const count = Math.ceil(distance/5.8)
  let a = point(0)
  for (let i = 1; i <= count*3; i++) {
    const b = point(i/(count*3))
    gear.rod(black,a,b,.032)
    a = b
  }
  for (let i = 0; i < count; i++) {
    const t = (i+.5)/count, p = point(t)
    gear.box(slate,p,.48,.077,.59,yaw)
    for (const s of sides) gear.box(brass,add(p,mul(side,.203*s)),.045,.089,.49,yaw)
    // Paired arrows let a manual map selection reverse the light sequence.
    for (const d of sides) {
      const id = d === 1 ? destination : source
      signal(id, () => {
        const tip = add(add(p,[0,.06,0]),mul(forward,d*.24))
        const base = add(tip,mul(forward,-d*.194))
        for (const s of sides) glow.rod(tones[id],add(base,mul(side,s*.148)),tip,.031)
      },d === 1 ? t : 1-t)
    }
  }
}

function paths(field) {
  const lift = [0,.032,-46.45]
  let prev = lift, source = 'lift'
  for (const [id,,x,z] of stops) {
    const p = [x,.032,z]
    trail(field,prev,p,source,id)
    prev = p
    source = id
    // Three brass survey nails mark the safe standing position.
    for (let i = 0; i < 3; i++) {
      const a = (i+.25)*tau/3, q = [x+.86*cos(a),.045,z+.86*sin(a)]
      field.gear.rod(black,add(q,[0,-.05,0]),q,.147,.128,8)
      field.signal(id, () => field.glow.rod(tones[id],q,add(q,[0,.026,0]),.082,.084,8))
    }
  }
  trail(field,prev,lift,source,'lift')
}

export function createFieldsite(T, group, place, seed) {
  const root = new T.Group(), crystal = new T.Group()
  root.name = 'Vesper • Glass beds'
  crystal.name = 'Suspended resonator'
  root.add(crystal)
  const random = seedRandom(seed ^ 0xfee1d)
  const signals = [], glow = batch(T)
  function signal(key, draw, path) {
    const start = glow.offset
    draw()
    signals.push({ key, start, end: glow.offset, path })
  }
  const field = {
    random, signal, glow, stone:batch(T), gear:batch(T), shade:batch(T,true), spill:batch(T,true),
    lead:batch(T), scan:batch(T,true), suspended:batch(T), core:batch(T), cell:batch(T),
  }
  fossilSpine(field)
  sectionFace(field)
  mast(field)
  opticalBench(field)
  resonator(field)
  paths(field)

  const map = laminae(T,random)
  const glass = new T.MeshStandardMaterial({
    vertexColors:true, roughness:.41, metalness:.26, map, bumpMap:map, bumpScale:.12,
  })
  const paint = new T.MeshStandardMaterial({ vertexColors:true, roughness:.56, metalness:.34 })
  const lamp = new T.MeshBasicMaterial({ vertexColors:true })
  const shimmer = new T.MeshBasicMaterial({ vertexColors:true })
  const shadow = new T.MeshBasicMaterial({ vertexColors:true, transparent:true, depthWrite:false })
  const poolLight = new T.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  })
  field.stone.mount(root,'Vitrified chambers',glass)
  field.gear.mount(root,'Surface survey kit',paint)
  const lead = field.lead.mount(root,'Exposed copper lead',paint)
  const wire = lead.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = wire.array.slice()
  const flex = Float32Array.from({ length:wire.count }, (_,i) =>
    sin(PI*clamp((wire.getY(i)-1.53)/3.78,0,1)))
  lead.geometry.boundingSphere.radius += .16
  const cell = field.cell.mount(root,'Seated survey cell',paint)
  const scan = field.scan.mount(root,'Section scanner',poolLight)
  field.suspended.mount(crystal,'Suspended glass',glass)
  field.core.mount(crystal,'Resonator veins',shimmer)
  field.shade.mount(root,'Contact shadows',shadow).renderOrder = 1
  field.spill.mount(root,'Reflected work lights',poolLight).renderOrder = 2
  const lights = glow.mount(root,'Survey lamps and inclusions',lamp)
  const colors = lights.geometry.attributes.color.setUsage(T.DynamicDrawUsage)
  const basis = colors.array.slice()
  const pulses = new Float32Array(5)
  const tapAt = [.54,1.17,1.8,2.67,3.87]
  group.add(root)

  let time = 0, disposed = false
  function update(s, dt = 0) {
    if (disposed) return
    if (!s.paused) time += dt
    const found = s.evidence?.found ?? {}
    const next = s.shore?.mark || s.evidence?.next || s.shore?.next || stops.find(([id]) => !found[id])?.[0] || 'lift'
    const phase = time % 8.6
    let tap = 0
    for (let i = 0; i < 5; i++) {
      const delay = phase-tapAt[i]
      pulses[i] = Math.exp(-delay*delay*(i < 3 ? 29 : 6.1))
      tap += pulses[i]
    }
    const tug = tap*(.089+.032*sin(time*36))
    for (let i = 0; i < wire.count; i++) {
      wire.setX(i,rest[3*i]+tug*flex[i])
      wire.setZ(i,rest[3*i+2]+tug*flex[i]*.59)
    }
    wire.needsUpdate = true
    cell.visible = !!found.resonator
    scan.position.y = 1.31 + .88*sin(1.21*time)
    crystal.position.set(29,2.91+.123*sin(time*.93)+.044*tap,socketZ)
    crystal.rotation.y = time*.23
    shimmer.color.setScalar((found.resonator ? .85 : .57) + .58*tap)
    const sweep = (time%5.1)/2.3
    for (const { key, start, end, path } of signals) {
      let gain
      if (typeof key === 'number') gain = .36 + pulses[key]*.96
      else if (key === 'wave') {
        const a = path-sweep, b = path+sweep-1.47
        gain = .34 + 1.6*(Math.exp(-a*a*140)+Math.exp(-b*b*140))
      } else if (path !== undefined) gain = key === next ? .82+.54*cos(tau*(path-time*.32)) : .038
      else gain = key === next ? 1+.28*sin(2.15*time) : found[key] ? .26 : .61
      for (let j = start; j < end; j++) colors.array[j] = basis[j]*gain
    }
    colors.needsUpdate = true
  }
  update({},0)

  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    root.traverse(o => o.geometry?.dispose())
    for (const m of [glass,paint,lamp,shimmer,shadow,poolLight,map]) m.dispose()
  }
  return {
    sites: stops.map(([id,name,x,z]) => ({ id, name, p:[x,1.3,z], range:3 })),
    colliders: footprints.map(bounds => [...bounds]), update, dispose,
  }
}
