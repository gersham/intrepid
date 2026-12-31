// Nacre • abandoned pressure habitat. Metres in the shore's local frame.
// The spine is sighted on the landing lights. Left and right at the lit
// cross-passage are the crew berths and the cold lab. The far end is Control.
import { seedRandom } from './math.mjs'

const pi = Math.PI, half = pi / 2, tau = 2 * pi
const sides = [-1,1]
const soot = 0x111a21, rubber = 0x202a30, iron = 0x35434a, slate = 0x50616a
const zinc = 0x879399, bone = 0xd8d1bc, tile = 0xa6aaa0, chalk = 0xede7ce
const oxide = 0xa0442b, rust = 0x713e30, ochre = 0xe6a33b, petrol = 0x21646b
const ice = 0x92ebe0, amber = 0xffb251, ivory = 0xffecc9, coral = 0xff5531
const light = (hex, gain = 1, layer = 'light') => ({hex, gain, layer})
const white = light(ivory,1.4), cold = light(ice,1.6), warm = light(amber,1.6)
const alarm = light(coral,1.9,'fault'), failing = light(0xc5e2d9,1.45,'fault')
const signal = light(0xff653a,2.7,'echo')
const panel = light(0x101f22), phosphor = light(0x42878a)
const guide = id => light(0xffffff,1.1,id)

// Station signwriter. Paths on a 6 × 8 drafting grid, top left first.
// A single alpha atlas keeps the stencils sharp without a DOM, downloaded
// fonts, a text renderer or a mesh for every line of type.
const paths = {
  A:'080220406268 0565', B:'08005061635404 5465675808', C:'6150100107185867',
  D:'08004062664808', E:'60000868 0454', F:'600008 0454', G:'61501001071858676434',
  H:'0008 6068 0464', I:'1050 3038 1858', J:'10606758180705',
  K:'0008 6005 2468', L:'000868', M:'0800356068', N:'08006860',
  O:'100107185867615010', P:'08005061635404', Q:'100107184866615010 4568',
  R:'08005061635404 3468', S:'615010010314546567581807', T:'0060 3038',
  U:'000718586760', V:'0002386260', W:'00081834586860',
  X:'0068 0860', Y:'003460 3438', Z:'00600868',
  0:'100107185867615010 0662', 1:'123038 1858', 2:'0110506163060868',
  3:'0060345465675808', 4:'5058 500565', 5:'600003536467581807',
  6:'60100107185867655404', 7:'006028', 8:'100103146463615010 1405071858676564',
  9:'64140301105061674818', '-':'1454', '+':'0464 3137', '/':'0860',
  ':':'3233 3637', '.':'3738', '<':'510457', '>':'116417', '^':'063066',
  '!':'3035 3738', '?':'01105061633435 3738'
}

function texture(T, w, h, data) {
  const map = new T.DataTexture(data,w,h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

function stencil(T) {
  const glyphs = Object.keys(paths), width = 8*48, height = 8*64
  const ink = new Uint8Array(width*height*4).fill(255)
  for (let k=3; k<ink.length; k+=4) ink[k]=0
  glyphs.forEach((glyph,i) => {
    const ox = (i%8)*48 + 9, oy = Math.floor(i/8)*64 + 52
    for (const path of paths[glyph].split(' ')) {
      let ax = ox + path[0]*5, ay = oy - path[1]*5
      for (let j=2; j<path.length; j+=2) {
        const bx = ox + path[j]*5, by = oy - path[j+1]*5
        const u = bx-ax, v = by-ay, len = u*u+v*v || 1
        for (let y=Math.min(ay,by)-4; y<=Math.max(ay,by)+4; y++) {
          for (let x=Math.min(ax,bx)-4; x<=Math.max(ax,bx)+4; x++) {
            const t = Math.max(0,Math.min(1, ((x-ax)*u+(y-ay)*v)/len))
            const d = Math.hypot(x-ax-u*t,y-ay-v*t)
            const k = (y*width+x)*4+3
            ink[k] = Math.max(ink[k],Math.min(255, (3.28-d)*255))
          }
        }
        ax=bx
        ay=by
      }
    }
  })
  return {map:texture(T,width,height,ink), glyphs}
}

function finishes(T,seed) {
  const random = seedRandom(seed)
  const n=128, plate=new Uint8Array(n*n*4), spot=new Uint8Array(n*n*4).fill(255)
  const shadow=spot.slice()
  for (let y=0; y<n; y++) {
    const streak = random()*9
    for (let x=0; x<n; x++) {
      const k=(y*n+x)*4
      const m=213+streak+random()*32-(random()<.011 ? 91 : 0)
      plate[k]=plate[k+1]=plate[k+2]=m
      plate[k+3]=255
      const r2=((x-63.5)**2+(y-63.5)**2)/4096
      const a=Math.max(0,1-r2)
      spot[k+3]=255*a*a/(1+r2*6)
      shadow[k+3]=255*Math.min(1,a*1.8)**2
    }
  }
  const grain=texture(T,n,n,plate), halo=texture(T,n,n,spot), shade=texture(T,n,n,shadow)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  const {map,glyphs}=stencil(T)
  const basic = settings => new T.MeshBasicMaterial({vertexColors:true, ...settings})
  const flare = () => basic({map:halo, transparent:true, depthWrite:false, blending:T.AdditiveBlending})
  // The landscape's helmet spotlight must still rake across the walls.
  // Keep Three's own spotlight code and attenuation, but block exterior
  // light sources and substitute our local light bake for the sky fill.
  const indoorLights=T.ShaderChunk.lights_fragment_begin.replace(/NUM_(DIR|SUN|HEMI|POINT)_LIGHTS/g,'0')
  const power={value:1}
  function indoor() {
    const m=new T.MeshLambertMaterial({vertexColors:true, map:grain})
    m.onBeforeCompile=shader=>{
      shader.uniforms.nacrePower=power
      shader.vertexShader=`
        attribute vec3 nacreFixed, nacreFailing;
        uniform float nacrePower;
        varying vec3 vNacreLight;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vNacreLight = 8.0 * (nacreFixed*nacreFixed + nacrePower*nacreFailing*nacreFailing);
      `)
      shader.fragmentShader='varying vec3 vNacreLight;\n'+shader.fragmentShader
        .replace('#include <lights_fragment_begin>',indoorLights)
        .replace('#include <lights_fragment_end>','reflectedLight.indirectDiffuse = diffuseColor.rgb * vNacreLight;')
    }
    return m
  }
  const materials = {
    shell:new T.MeshStandardMaterial({vertexColors:true, map:grain, metalness:.23, roughness:.72}),
    cabin:indoor(), specimen:indoor(), impeller:indoor(), lettering:basic({map, alphaTest:.32}),
    shade:basic({map:shade, transparent:true, depthWrite:false, opacity:.78}),
    glass:basic({transparent:true, depthWrite:false, opacity:.13}),
    halo:flare(), flutter:flare(), response:flare(),
    light:basic(), echo:basic(), fault:basic(),
    airlock:basic(), quarters:basic(), lab:basic(), recorder:basic(), lift:basic()
  }
  return {materials, glyphs, power, dispose(){
    for (const m of Object.values(materials)) m.dispose()
    for (const t of new Set(Object.values(materials).map(m=>m.map))) t?.dispose()
  }}
}

// Intrepid's shadow frustum ends well short of the habitat. The sun is
// fixed and the landing field is level, so project the actual shell (even
// the aerials and the stays on the dish) once onto a single ground decal.
function groundShadow(T,root,materials) {
  const shell=root.getObjectByName('Nacre / shell').geometry
  const p=shell.attributes.position, index=shell.index.array
  const n=512, span=64, x0=-38, z0=-52
  const mask=new Uint32Array(n*n), u=new Float32Array(p.count), v=new Float32Array(p.count)
  for (let i=0;i<p.count;i++) {
    const t=p.getY(i)/48
    u[i]=(p.getX(i)-80*t-x0)*n/span
    v[i]=(z0-p.getZ(i)-55*t)*n/span
  }
  for (let i=0;i<index.length;i+=3) {
    let a=index[i], b=index[i+1], c=index[i+2]
    if (v[a]>v[b]) [a,b]=[b,a]
    if (v[b]>v[c]) [b,c]=[c,b]
    if (v[a]>v[b]) [a,b]=[b,a]
    // Fill between the long edge and whichever short edge crosses this
    // row. Coverage is a union, so overlapping panels don't darken twice.
    for (let y=Math.max(0,Math.ceil(v[a]-.5));y<n && y+.5<v[c];y++) {
      const j=y+.5<v[b]?a:c
      const left=u[a]+(u[c]-u[a])*(y+.5-v[a])/(v[c]-v[a])
      const right=u[j]+(u[b]-u[j])*(y+.5-v[j])/(v[b]-v[j])
      const start=Math.max(0,Math.ceil(Math.min(left,right)-.5))
      const end=Math.min(n,Math.ceil(Math.max(left,right)-.5))
      if (end>start) mask.fill(0xffffffff,y*n+start,y*n+end)
    }
  }
  const map=texture(T,n,n,new Uint8Array(mask.buffer))
  materials.penumbra=new T.MeshBasicMaterial({
    map,color:0x081324,transparent:true,opacity:.69,depthWrite:false
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(span,span),materials.penumbra)
  mesh.rotation.x=-half
  mesh.position.set(x0+span/2,.007,z0-span/2)
  mesh.name='Nacre / penumbra'
  root.add(mesh)
}

// Store the two power circuits separately, using a square root curve to
// keep detail in the shadows at six bytes per vertex. The glow and the
// light it casts die together, without modulating the suit's own beam.
const encode = value => Math.min(255,Math.round(255*Math.sqrt(value/8)))
function illuminate(p,n,lamps,fixed,variable,i) {
  const sky = .11+.055*n.y
  let r=sky*.72, g=sky, b=sky*1.16, dr=0, dg=0, db=0
  for (const lamp of lamps) {
    const dx=lamp.x-p.x, dy=lamp.y-p.y, dz=lamp.z-p.z
    const d2=dx*dx+dy*dy+dz*dz
    if (d2 >= lamp.limit) continue
    const dot=(n.x*dx+n.y*dy+n.z*dz)/Math.sqrt(d2+.04)
    const k=(.15+Math.max(0,dot))*(1-d2/lamp.limit)**2/(1+.34*d2)
    if (lamp.unstable) {
      dr += lamp.r*k
      dg += lamp.g*k
      db += lamp.b*k
    } else {
      r += lamp.r*k
      g += lamp.g*k
      b += lamp.b*k
    }
  }
  // Grime and contact darkening along the skirting. Keep tread faces clear.
  const edge = n.y > .8 ? 1 : .62+.38*Math.min(1,p.y*2)
  fixed[i]=encode(r*edge)
  fixed[i+1]=encode(g*edge)
  fixed[i+2]=encode(b*edge)
  variable[i]=encode(dr*edge)
  variable[i+1]=encode(dg*edge)
  variable[i+2]=encode(db*edge)
}

// One indexed mesh per finish or independently dimmable circuit. Keep the
// source primitives only during assembly, and allocate each final array once.
function workshop(T, root, paint, colliders) {
  const batches=new Map(), shapes=new Map(), colors=new Map(), lamps=[]
  const up=new T.Vector3(0,1,0), dir=new T.Vector3(), size=new T.Vector3()
  const rotation=new T.Quaternion(), euler=new T.Euler()
  let frame=new T.Matrix4(), skin='cabin'
  function at(x,y,z,yaw,draw,pitch=0) {
    const before=frame
    frame=before.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    if (pitch) frame.multiply(new T.Matrix4().makeRotationX(pitch))
    draw()
    frame=before
  }
  function exterior(draw) {
    const before=skin
    skin='shell'
    draw()
    skin=before
  }
  function shape(id,make) {
    if (!shapes.has(id)) shapes.set(id,make())
    return shapes.get(id)
  }
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry()
  function stamp(c,geo,x,y,z,w,h,d,slot) {
    const layer=c.layer??skin, hex=c.hex??c
    if (!colors.has(hex)) colors.set(hex,new T.Color(hex))
    if (!batches.has(layer)) batches.set(layer, {parts:[], vertices:0, indices:0})
    const batch=batches.get(layer)
    const matrix=new T.Matrix4().compose(dir.set(x,y,z),rotation,size.set(w,h,d)).premultiply(frame)
    batch.parts.push({matrix,geo,slot,tint:colors.get(hex),gain:c.gain??1})
    batch.vertices+=geo.attributes.position.count
    batch.indices+=geo.index.count
  }
  function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    stamp(c,cube,x,y,z,w,h,d)
  }
  // Rolled edge on the working face of pressed panels. Keep each facet's
  // own normals so the bevel catches a moving beam even in a dark aisle.
  function plate(c,x,y,z,w,h,d) {
    const geo=shape('plate'+w+'/'+h+'/'+d,()=>{
      const xyz=[], index=[]
      const cut=Math.min(.093,w*.13,h*.13), lip=Math.min(.029,d*.42,cut*.43)
      function outline(a,b,z) {
        return [[-a+cut,-b,z],[a-cut,-b,z],[a,-b+cut,z],[a,b-cut,z],
          [a-cut,b,z],[-a+cut,b,z],[-a,b-cut,z],[-a,-b+cut,z]]
      }
      function facet(...points) {
        const v=xyz.length/3
        for (const p of points) xyz.push(...p)
        for (let i=2;i<points.length;i++) index.push(v,v+i-1,v+i)
      }
      const back=outline(w/2,h/2,-d/2)
      const rim=outline(w/2,h/2,d/2-lip)
      const front=outline(w/2-lip,h/2-lip,d/2)
      for (let i=0;i<8;i++) {
        const j=(i+1)%8
        facet(back[i],back[j],rim[j],rim[i])
        facet(rim[i],rim[j],front[j],front[i])
      }
      facet(...back.reverse())
      facet(...front)
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setIndex(index)
      g.computeVertexNormals()
      return g
    })
    rotation.identity()
    stamp(c,geo,x,y,z,1,1,1)
  }
  function quilt(c,x,y,z) {
    const cloth=shape('blanket',()=>{
      const g=new T.BoxGeometry(1.624,.129,.852,20,1,8)
      const p=g.attributes.position
      for (let i=0;i<p.count;i++) {
        if (p.getY(i)<0) continue
        const u=p.getX(i), v=p.getZ(i)
        const fullness=Math.min(1,Math.max(0,(u+.16)*3.1))
        const fold=.027*Math.sin(18*u+5*v)+.012*Math.cos(13*v-u*4)
        const roll=.041*(v/.426)**8 + .022*(u/.812)**10
        p.setY(i,p.getY(i)+fullness*fold-roll)
      }
      g.computeVertexNormals()
      return g
    })
    rotation.identity()
    stamp(c,cloth,x,y,z,1,1,1)
  }
  function face(c,x,y,z,w,h,pitch=0,yaw=0,roll=0,slot) {
    rotation.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
    stamp(c,plane,x,y,z,w,h,1,slot)
  }
  function ball(c,x,y,z,rx,ry=rx,rz=rx) {
    rotation.identity()
    const globe=Math.max(rx,ry,rz)<.14?shape('elbow',()=>new T.SphereGeometry(1,8,5)):
      shape('globe',()=>new T.SphereGeometry(1,12,8))
    stamp(c,globe,x,y,z,rx,ry,rz)
  }
  function pipe(c,a,b,r,end=r,sides=r<.054?6:r<.12?8:10) {
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=dir.length()
    if (!length) return
    rotation.setFromUnitVectors(up,dir.normalize())
    const id='c'+sides+'/'+(end/r)
    const geo=shape(id,()=>new T.CylinderGeometry(end/r,1,1,sides))
    stamp(c,geo,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r)
  }
  function ring(c,x,y,z,r,wire,pitch=0,yaw=0,roll=0,arc=tau) {
    const segments=r<.17?14:r<.48?22:r<1.75?32:42
    const id='r'+segments+'/'+wire/r+'/'+arc
    const geo=shape(id,()=>new T.TorusGeometry(1,wire/r,r<.17?5:6,segments,arc))
    rotation.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
    stamp(c,geo,x,y,z,r,r,r)
  }
  function dish() {
    const profile=[[.07,-.17],[1,-.086],[2,.19],[2.65,.452],[3.23,.76],
      [3.23,.93],[2.65,.63],[2,.36],[1,.09],[.07,0]]
    const reflector=shape('dish',()=>new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),40))
    rotation.identity()
    stamp(tile,reflector,0,0,0,1,1,1)
  }
  function text(hex,words,x,y,z,height,hand=false) {
    const ink=light(hex,1,'lettering')
    const pitchX=height*.935
    for (let i=0;i<words.length;i++) {
      const slot=paint.glyphs.indexOf(words[i])
      if (slot<0) continue
      const wobble=hand?Math.sin(i*4.46+y*11.5):0, size=height*(1+.065*wobble)
      face(ink,x+(i-(words.length-1)/2)*pitchX,y+height*.07*wobble,z,
        size*1.2,size*1.6,0,0,wobble*.117,slot)
    }
  }
  function cast(hex,x,y,z,w,h,gain,pitch=0,layer='halo') {
    face(light(hex,gain,layer),x,y,z,w,h,pitch)
  }
  function shadow(x,z,w,d,y=.043) {
    face(light(0x000000,1,'shade'),x,y,z,w,d,-half)
  }
  function lamp(hex,x,y,z,radius,gain,unstable=false) {
    dir.set(x,y,z).applyMatrix4(frame)
    const c=new T.Color(hex).multiplyScalar(gain)
    lamps.push({x:dir.x,y:dir.y,z:dir.z,limit:radius*radius,r:c.r,g:c.g,b:c.b,unstable})
  }
  // All landings are flush. Only hard obstructions at boot or eye height
  // go into the shore map. Compute bounds in the very same fitting frame.
  function block(x,z,w,d) {
    const m=frame.elements
    const dx=(Math.abs(m[0])*w+Math.abs(m[8])*d)*.5
    const dz=(Math.abs(m[2])*w+Math.abs(m[10])*d)*.5
    dir.set(x,0,z).applyMatrix4(frame)
    colliders.push([dir.x-dx,dir.z-dz,dir.x+dx,dir.z+dz])
  }
  function finish() {
    const p=new T.Vector3(), n=new T.Vector3(), normal=new T.Matrix3(), rgb=new T.Color()
    for (const [layer,batch] of batches) {
      const {parts,vertices,indices}=batch
      const material=paint.materials[layer], indoor=material.isMeshLambertMaterial
      // Keep positions in metres and radiance in HDR. Paint reflectance
      // and unit normals fit normalized shorts, even on the large shell.
      const xyz=new Float32Array(vertices*3)
      const normals=layer==='shell'||indoor?new Int16Array(vertices*3):null
      const color=normals?new Uint16Array(vertices*3):new Float32Array(vertices*3)
      const fixed=indoor?new Uint8Array(vertices*3):null
      const variable=indoor?new Uint8Array(vertices*3):null
      const uv=material.map?new Float32Array(vertices*2):null
      const index=vertices>65535 ? new Uint32Array(indices) : new Uint16Array(indices)
      let base=0, offset=0
      for (const {matrix,geo,slot,tint,gain} of parts) {
        const a=geo.attributes
        normal.getNormalMatrix(matrix)
        for (let i=0;i<a.position.count;i++) {
          const k=base+i
          p.fromBufferAttribute(a.position,i).applyMatrix4(matrix).toArray(xyz,3*k)
          rgb.copy(tint).multiplyScalar(gain)
          if (normals) {
            n.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize()
            if (indoor) illuminate(p,n,lamps,fixed,variable,3*k)
            uv[2*k]=(Math.abs(n.x)>.7?p.z:p.x)*.71
            uv[2*k+1]=(Math.abs(n.y)>.7?p.z:p.y)*.71
            n.multiplyScalar(32767).toArray(normals,3*k)
            rgb.multiplyScalar(65535)
          } else if (slot!==undefined) {
            uv[2*k]=(slot%8+a.uv.getX(i))/8
            uv[2*k+1]=(Math.floor(slot/8)+a.uv.getY(i))/8
          } else if (uv) {
            uv[2*k]=a.uv.getX(i)
            uv[2*k+1]=a.uv.getY(i)
          }
          rgb.toArray(color,k*3)
        }
        for (const i of geo.index.array) index[offset++]=base+i
        base+=a.position.count
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(xyz,3))
      geo.setAttribute('color',new T.BufferAttribute(color,3,!!normals))
      if (normals) geo.setAttribute('normal',new T.BufferAttribute(normals,3,true))
      if (uv) geo.setAttribute('uv',new T.BufferAttribute(uv,2))
      if (indoor) {
        geo.setAttribute('nacreFixed',new T.BufferAttribute(fixed,3,true))
        geo.setAttribute('nacreFailing',new T.BufferAttribute(variable,3,true))
      }
      geo.setIndex(new T.BufferAttribute(index,1))
      const mesh=new T.Mesh(geo,material)
      mesh.name='Nacre / '+layer
      mesh.renderOrder=layer==='shade'?1:layer==='glass'?2:material.transparent?3:0
      root.add(mesh)
    }
    for (const geometry of [cube,plane,...shapes.values()]) geometry.dispose()
    batches.clear()
    shapes.clear()
  }
  return {at,exterior,box,plate,quilt,face,ball,pipe,ring,dish,text,cast,shadow,lamp,block,finish}
}

// Shared industrial fittings. Local +Z is out of a panel toward its reader.
function chevron(b,c,x,z,width) {
  for (const s of sides) b.box(c,x+s*width*.22,.044,z,width*.52,.008,.058,0,-s*.51)
}

function caution(b,x,y,z,w,h) {
  b.box(soot,x,y,z,w,h,.022)
  const count=Math.max(2,Math.round(w/(h*1.55)))
  for (let i=0;i<count;i++) {
    b.box(ochre,x+((i+.5)/count-.5)*w,y,z+.015,.49*h,h*.94,.012,0,0,-.52)
  }
}

function conduit(b,c,r,...points) {
  for (let i=1;i<points.length;i++) {
    b.pipe(c,points[i-1],points[i],r)
    if (i<points.length-1) b.ball(c,...points[i],r*1.07)
  }
}

function grille(b,x,y,z,w,h,n=8) {
  b.box(soot,x,y,z,w,h,.04)
  for (let j=0;j<n;j++) {
    b.box(slate,x,y+h*((j+.5)/n-.5),z+.028,w*.94,h*.42/n,.048,-.17)
  }
}

function lampBar(b,x,y,z,w,hex,broken=false) {
  const c=broken?failing:light(hex,1.85)
  b.box(rubber,x,y,z,w+.31,.16,.47)
  b.box(zinc,x,y-.075,z,w+.12,.08,.37)
  b.box(c,x,y-.127,z,w,.037,.225)
  for (const s of sides) b.box(iron,x+s*w*.34,y-.15,z,.033,.02,.3)
  const haze=broken?'flutter':'halo'
  b.cast(hex,x,y-.17,z,w*2.3,1.25,.22,half,haze)
  b.cast(hex,x,.052,z,w*2.95,3.2,.12,-half,haze)
  b.lamp(hex,x,y-.38,z,5.2,broken?3.25:4.35,broken)
}

function room(b,x0,z0,x1,z1,height) {
  const w=x1-x0, d=z1-z0, x=(x0+x1)/2, z=(z0+z1)/2
  b.box(soot,x,.004,z,w,.022,d)
  b.box(rubber,x,height+.08,z,w,.16,d)
  b.exterior(()=>{
    b.box(tile,x,height+.25,z,w+.18,.195,d+.18)
    for (let u=x0+.5;u<x1;u+=2) b.box(zinc,u,height+.38,z,.105,.08,d)
  })
  const nx=Math.ceil(w/1.3), nz=Math.ceil(d/1.65)
  for (let i=0;i<nx;i++) {
    const px=x0+(i+.5)*w/nx
    for (let j=0;j<nz;j++) {
      const pz=z0+(j+.5)*d/nz
      const edge=i===0||i===nx-1
      b.face(edge?iron:(i+j)%4===0?0x59666a:slate,px,.026,pz,w/nx-.019,d/nz-.023,-half)
      b.face((i+j)%5===0?slate:iron,px,height-.003,pz,w/nx-.05,d/nz-.052,half)
      if (edge) {
        b.face(soot,px,.03,pz,.34,.61,-half)
        for (let k=-2;k<=2;k++) b.face(slate,px,.033,pz+.108*k,.278,.041,-half)
      } else {
        for (const s of sides) {
          b.face(rubber,px+s*(w/nx*.5-.13),.03,pz+d/nz*.5-.091,.135,.036,-half)
        }
      }
    }
  }
}

function wall(b,x,z,yaw,length,h) {
  const {at,exterior,box,block}=b
  at(x,0,z,yaw,()=>{
    block(0,0,length,.82)
    box(rubber,0,h/2,0,length,h,.34)
    const count=Math.ceil(length/1.58), step=length/count
    for (let i=0;i<count;i++) {
      const u=(i+.5)*step-length/2
      b.plate(i%4===2?slate:zinc,u,1.42,.185,step-.056,1.76,.062)
      box(iron,u,.31,.21,step-.038,.43,.13)
      box(slate,u,(h+2.34)*.5,.18,step-.052,h-2.38,.08)
      box(rubber,u,2.175,.222,step*.68,.049,.028)
      for (const s of sides) box(tile,u+s*step*.39,2.16,.219,.055,.052,.021)
      if (i%3===1) {
        box(soot,u,.765,.223,step*.63,.236,.033)
        for (let k=-3;k<=3;k++) box(slate,u+k*step*.08,.765,.25,.032,.206,.049)
      }
      if (i) box(iron,u-step/2,1.29,.25,.063,2.36,.127)
    }
    box(iron,0,.12,.29,length,.21,.16)
    box(zinc,0,.466,.285,length,.064,.091)
    box(iron,0,2.41,.253,length,.159,.165)
    box(rubber,0,h-.29,.41,length,.12,.77,-.72)
    exterior(()=>{
      box(tile,0,h/2,-.233,length,h,.19)
      box(iron,0,.41,-.349,length,.81,.21)
      box(slate,0,h-.13,-.385,length,.26,.19)
      box(oxide,0,h-.67,-.343,length,.32,.045)
      for (let j=0;j<count;j++) {
        const u=(j+.5)*step-length/2
        box(zinc,u,1.6,-.356,.072,2.97,.12)
        box(bone,u,1.51,-.39,.133,.41,.065)
      }
    })
  })
}

function portal(b,x,z,yaw,width,h,label,back,id,high=h) {
  const {at,box,block,text}=b
  const throat=1.65, edge=width/2, jamb=(throat+edge)*.5
  at(x,0,z,yaw,()=>{
    box(slate,0,(high+2.69)*.5,0,width,high-2.69,.52)
    box(iron,0,2.668,0,3.44,.117,.56)
    for (const s of sides) {
      box(iron,s*jamb,1.36,0,edge-throat,2.72,.53)
      block(s*jamb,0,edge-throat+.12,.91)
      box(rubber,s*1.63,1.315,0,.066,2.63,.62)
      box(zinc,s*1.585,1.315,0,.04,2.63,.39)
      box(iron,s*1.466,2.493,0,.13,.573,.59,0,0,s*pi/4)
    }
    for (const k of [0,1]) at(0,0,0,k*pi,()=>{
      const way=k?'lift':id
      b.plate(rubber,0,3.071,.288,3.51,.59,.084)
      box(guide(way),0,2.787,.345,3.28,.025,.016)
      text(k?ice:ivory,k?back:label,0,3.1,.344,.194)
      for (const s of sides) {
        box(zinc,s*jamb,1.37,.296,edge-throat-.08,2.68,.069)
        box(oxide,s*jamb,1.96,.339,edge-throat-.08,.239,.028)
        box(soot,s*1.774,1.3,.355,.168,1.58,.068)
        box(guide(way),s*1.774,1.35,.4,.048,1.29,.032)
        for (let i=0;i<4;i++) box(rubber,s*jamb,.39+i*.578,.367,.26,.1,.087)
        b.cast(k?ice:amber,s*1.76,1.39,.419,.5,2.22,.142)
      }
    })
    for (const s of sides) {
      box(rubber,0,.034,s*.285,3.36,.014,.212)
      for (let i=-7;i<=7;i++) box(ochre,i*.204,.045,s*.285,.091,.01,.17,0,.44)
    }
    b.shadow(0,0,5.64,1.97)
  })
}

// The following cuts share one floor with the openings in their common
// walls. The landing stays on y=0. Only the dress plates sit above it.
function habitat(b) {
  const {at,box,pipe}=b
  const ceiling=3.65
  for (const [a,d] of [[-83.4,-68],[-99.5,-88.6]]) {
    room(b,-2.3,a,2.3,d,ceiling)
    for (const s of sides) wall(b,s*2.3,(a+d)/2,-s*half,d-a,ceiling)
  }
  room(b,-5.5,-88.6,5.5,-83.4,ceiling)
  for (const s of sides) {
    wall(b,s*3.9,-83.4,pi,3.2,ceiling)
    wall(b,s*3.9,-88.6,0,3.2,ceiling)
    const h=s<0?ceiling:4.35
    room(b,s<0?-16.5:5.5,-92,s<0?-5.5:16.5,-80,h)
    wall(b,s*16.5,-86,-s*half,12,h)
    wall(b,s*11,-80,pi,11,h)
    wall(b,s*11,-92,0,11,h)
    for (const z of [-90.3,-81.7]) wall(b,s*5.5,z,s*half,3.4,h)
    portal(b,s*5.5,-86,-s*half,5.2,ceiling,s<0?'03 QUARTERS':'04 RELIQUARY',
      'TO AIRLOCK',s<0?'quarters':'lab',h)
  }
  room(b,-7.5,-112,7.5,-99.5,5.55)
  wall(b,0,-112,0,6.7,5.55)
  for (const s of sides) {
    wall(b,s*4.9,-99.5,pi,5.2,5.55)
    wall(b,s*7.5,-110.6,-s*half,2.8,5.55)
    wall(b,s*7.5,-101.4,-s*half,3.8,5.55)
  }
  portal(b,0,-68,0,4.6,ceiling,'02 AIRLOCK','01 LANDING PAD','airlock')
  portal(b,0,-74.8,0,4.6,ceiling,'TRANSIT','02 AIRLOCK','airlock')
  portal(b,0,-99.5,0,4.6,ceiling,'05 CONTROL','02 AIRLOCK','recorder',5.55)

  // Clipped-corner pressure frames, paired overhead service bundles and
  // continuous tread lines let the eye read the route even on reserve power.
  for (const z of [-77.5,-80.45,-83.21,-88.8,-91.9,-95,-98]) {
    for (const s of sides) {
      box(iron,s*1.989,1.34,z,.218,2.66,.19)
      box(tile,s*1.88,1.23,z,.047,1.68,.109)
      box(iron,s*1.62,2.854,z,.175,1.117,.22,0,0,s*.82)
      box(ochre,s*1.902,.344,z,.081,.15,.26)
      box(white,s*1.844,.344,z,.044,.05,.072)
      b.shadow(s*1.91,z,.78,1.15)
    }
    box(iron,0,3.225,z,2.64,.174,.22)
    box(zinc,0,3.126,z,1.78,.036,.09)
  }
  for (const s of sides) {
    for (const [a,d] of [[-83.4,-75.12],[-99.14,-88.6]]) {
      for (let i=0;i<3;i++) {
        const x=s*(.79+i*.32), y=3.44-i*.056
        pipe([zinc,rubber,oxide][i],[x,y,a],[x,y,d],.098)
      }
      for (let i=0;i<2;i++) box(i?ochre:rubber,s*(1.12+i*.055),.036+i*.004,
        (a+d)/2,i?.047:.204,.005,d-a)
      const x=s*1.916
      pipe(slate,[x,.67,a],[x,.67,d],.048)
    }
    for (const z of [-70.5,-73,-76.8,-81.7,-89.5,-94,-97.35]) {
      box(guide('lift'),s*1.27,.039,z,.044,.009,.93)
      b.cast(ice,s*1.27,.046,z,.55,1.5,.04,-half)
    }
  }
  for (const z of [-76.53,-82,-90.55,-96.6]) {
    lampBar(b,0,3.24,z,1.41,z< -89?0xb2d7db:ivory,z===-90.55||z===-76.53)
  }
  // A suspended cable drops from the failed bank clear of the helmet.
  conduit(b,rubber,.035,[-1.11,3.3,-94.4],[-1.05,2.86,-94.9],[-.86,2.55,-95.45],
    [-.59,2.51,-96.01],[-.35,2.61,-96.47],[.19,3.28,-97.08])
  airReturn(b)
  for (const [z,gap,word,hex] of [[-83.72,0,'< HAB   ^ CTRL   LAB >',ivory],
    [-88.25,pi,'< LAB   ^ EXIT   HAB >',ice]]) at(0,0,z,gap,()=>{
      box(iron,0,3.28,0,4.16,.57,.146)
      box(soot,0,3.28,.079,4.035,.488,.021)
      b.text(hex,word,0,3.29,.104,.177)
      for (const s of sides) box(zinc,s*1.76,3.58,0,.055,.31,.08)
    })
  lampBar(b,0,3.41,-86,2.36,0xc8ffed)
  b.ring(zinc,0,.023,-86,1.57,.027,-half)
  for (const s of sides) {
    const id=s<0?'quarters':'lab'
    for (const offset of [-.86,.86]) {
      box(guide(id),s*3.29,.037,-86+offset,3.48,.009,.046)
    }
    for (const d of [2.36,2.97,3.58]) at(s*d,0,-86,-s*half,()=>chevron(b,guide(id),0,0,.68))
  }
  for (const z of [-86.77,-87.37,-93.56,-94.16,-97.5]) chevron(b,guide('recorder'),0,z,.81)
}

// One extraction fan is seized. The other nearly stops each time the
// reserve bus sags. Viewed from the passage, the live axle points east.
const axle=[-1.818,1.61,-93.526]
function airReturn(b) {
  const {box,pipe,ring}=b
  b.at(-1.88,0,-94,half,()=>{
    b.block(0,0,2.012,.39)
    b.plate(iron,0,1.61,-.073,1.976,1.12,.178)
    for (const s of sides) {
      const x=s*.474
      pipe(soot,[x,1.61,.011],[x,1.61,.023],.442,.442,24)
      ring(zinc,x,1.61,.061,.432,.034)
      for (let i=0;i<7;i++) {
        const a=i*tau/7+s*.28
        const c=i===0?ochre:s>0?slate:tile
        box(s<0?light(c,1,'impeller'):c,x+Math.sin(a)*.237,1.61+Math.cos(a)*.237,
          .062,.113,.297,.046,0,0,-a+.21)
      }
      pipe(rubber,[x,1.61,.034],[x,1.61,.122],.128,.115,12)
      pipe(iron,[x,1.61,.12],[x,1.61,.169],.072,.062)
      ring(iron,x,1.61,.138,.335,.014)
      for (let j=-2;j<=2;j++) {
        const y=Math.sqrt(.432**2-(j*.164)**2)
        pipe(slate,[x+j*.164,1.61-y,.135],[x+j*.164,1.61+y,.135],.014,.014,6)
      }
    }
    box(rubber,0,2.251,.016,1.979,.171,.181)
    b.text(ice,'O2 RETURN / B',-.224,2.253,.121,.097)
    box(alarm,.66,2.251,.117,.36,.052,.06)
    b.cast(coral,.66,2.251,.174,2.7,1.3,.27,0,'flutter')
    b.lamp(coral,.6,2.1,.51,4.2,2.3,true)
  })
}

function surface(b) {
  const {at,box,pipe,ring,block,shadow,cast,text}=b
  b.exterior(()=>{
    // The equipment rafts project from the narrow pressure tube. From the
    // landing the eye goes from a dead solar wing past the lock to the dish.
    box(iron,0,4.49,-71.5,7.86,1.62,8.72)
    box(bone,0,4.56,-67.035,7.57,1.65,.27)
    box(soot,0,4.55,-66.88,7.26,1.35,.055)
    text(ivory,'NACRE',-.48,4.729,-66.82,.786)
    text(0xa3c1c6,'LUNAR LISTENING POST',-.48,4.098,-66.816,.16)
    for (let i=-2;i<=2;i++) box(i===0?signal:warm,2.51+i*.154,4.542,-66.809,.079,
      [.26,.61,.98,.61,.26][i+2],.095)
    box(slate,0,5.45,-70.99,7.9,.22,8.4)
    box(oxide,0,5.339,-66.785,7.9,.126,.073)
    for (const s of sides) {
      box(tile,s*3.22,1.9,-71.19,1.39,3.8,7.49)
      block(s*3.22,-71.19,1.52,7.65)
      box(iron,s*3.17,1.92,-67.225,1.288,3.7,.47)
      block(s*3.17,-67.08,1.45,.92)
      box(oxide,s*3.21,1.66,-66.939,.97,2.69,.17)
      box(soot,s*3.21,2.292,-66.823,.67,1.15,.1)
      box(white,s*3.21,2.292,-66.735,.16,.86,.087)
      cast(amber,s*3.21,2.292,-66.65,2,3.7,.32)
      caution(b,s*3.21,.7,-66.822,.808,.129)
      pipe(zinc,[s*3.12,5.5,-68.2],[s*3.12,6.05,-68.2],.073)
      ballBeacon(b,s*3.12,6.1,-68.2)
      for (const z of [-71.26,-74.37]) {
        pipe(rust,[s*4.8,.28,z],[s*3.55,3.96,z],.176)
        block(s*4.32,z,1.31,.44)
        box(iron,s*4.84,.157,z,1.07,.314,1.24)
        block(s*4.84,z,1.07,1.24)
      }
      // Low landing strobes and steel plates, flush with the regolith.
      for (let j=0;j<5;j++) {
        const z=-66.2+2.69*j, x=s*(2.35+.16*j)
        box(iron,x,.018,z,.31,.046,.63)
        box(guide('airlock'),x,.049,z,.105,.019,.475)
        cast(amber,x,.062,z,1.47,1.73,.18,-half)
      }
    }
    for (let i=0;i<3;i++) {
      box(slate,0,.006,-67.52+i*.98,4.98,.029,.956)
      for (const s of sides) box(ochre,s*1.57,.026,-67.52+i*.98,.094,.012,.944)
    }
    shadow(-2.21,-67.17,14.5,6.8,.012)
    shadow(-11.53,-79.18,18,6.7,.013)
    shadow(9.75,-78.12,17.8,11.52,.013)
    // Short wave receiver. The bowl, back ribs, feed stays and the yoke
    // all pitch as one assembly. A broken stay hangs beneath the focus.
    at(8.23,0,-73.8,-.436,()=>{
      block(0,0,4.24,4.24)
      box(iron,0,.284,0,4.22,.571,4.22)
      pipe(slate,[0,.55,0],[0,6.71,0],1.49,.73,12)
      for (let j=0;j<7;j++) ring(j===5?oxide:zinc,0,1+j*.86,0,1.45-j*.102,.078,half)
      for (const s of sides) {
        pipe(oxide,[s*1.66,.48,1.51],[s*.54,5.6,.51],.16)
        box(iron,s*1.09,7.06,-.5,.46,3.61,.657)
      }
      pipe(slate,[-1.45,8.49,-.54],[1.45,8.49,-.54],.53)
      at(0,8.55,0,0,()=>{
        b.dish()
        ring(bone,0,.906,0,3.22,.087,half)
        ring(slate,0,.34,0,1.96,.058,half)
        for (let i=0;i<12;i++) {
          const x=Math.cos(i*pi/6), z=Math.sin(i*pi/6)
          pipe(zinc,[x*.64,-.166,z*.64],[x*3.22,.72,z*3.22],.062)
          if (i%4===1) pipe(iron,[x*3.01,.917,z*3.01],[x*.15,2.11,z*.15],.057)
        }
        pipe(soot,[0,1.87,0],[0,2.38,0],.27,.19)
        pipe(oxide,[0,2.38,0],[0,2.73,0],.186)
      },1.14)
      ring(iron,0,.586,0,1.82,.085,half)
      shadow(-2.32,1.91,11.84,7.46,.013)
    })
    // The missing lower panel and dangling cable interrupt the regular grid.
    at(-10.14,0,-74.16,.27,()=>{
      for (const s of sides) {
        block(s*2.86,0,1.67,1.67)
        box(iron,s*2.86,.29,0,1.66,.58,1.66)
        pipe(tile,[s*2.86,.49,0],[s*2.86,5.97,0],.276,.149)
        pipe(slate,[s*2.86,1.68,0],[s*.31,5.84,0],.082)
      }
      at(0,6.06,0,0,()=>{
        for (let i=-2;i<=2;i++) for (const s of sides) {
          const x=i*2.03, y=s*1.06
          box(slate,x,y,0,2.024,2.11,.142)
          if (i===-1 && s<0) { grille(b,x,y,.11,1.7,1.93); continue }
          for (let j=-2;j<=2;j++) box(0x213955,x+j*.39,y,.084,.367,2.02,.049)
          for (let j=-1;j<=1;j++) box(0x556676,x,y+j*.598,.117,1.96,.022,.011)
        }
      },-.41)
      conduit(b,rubber,.049,[-2.65,4.6,.93],[-2.55,3.24,.84],[-1.48,2.65,.72],
        [-.74,2.88,.69],[-.41,3.83,.52])
    })
    // Twin gas receivers, their manifold and a grounded servicing skid.
    for (const s of sides) {
      const x=s*5.89,z=-77.195
      block(x,z,2.11,4.57)
      box(iron,x,.32,z,2.06,.64,4.57)
      for (let i=-1;i<=1;i+=2) {
        const d=z+i*1.02, h=i===1?4.89:6.49
        pipe(tile,[x,.64,d],[x,h,d],.84,.84,16)
        b.ball(bone,x,h,d,.84,.6,.84)
        for (const y of [1.1,1.46,h-.45]) pipe(y===1.46?oxide:slate,[x,y,d],[x,y+.14,d],.879,.879,16)
        conduit(b,zinc,.105,[x,h+.44,d],[x,h+.96,d],[x-s*.89,h+.96,d],[x-s*.89,2.44,d])
      }
    }
    at(-6.48,0,-67.97,-.26,()=>{
      block(0,0,3.69,2.28)
      box(iron,0,.34,0,3.69,.53,2.23)
      box(ochre,0,.67,0,3.64,.164,2.15)
      for (let i=-1;i<=1;i++) {
        const x=1.105*i
        box(zinc,x,1.21,0,1.054,1.02,1.81)
        box(slate,x,1.31,.91,.81,.61,.037)
        for (const s of sides) box(rubber,x+s*.414,1.218,0,.09,1.069,1.887)
        text(ivory,'O2',x,1.38,.956,.142)
      }
      shadow(-.58,.51,6.71,4.31,.015)
    })
    for (const [x,z,h] of [[-2.26,-73,12.1],[15,-89,9.5],[5.69,-106,15.2]]) {
      const y=x<0?5.5:x>10?4.65:5.88
      pipe(slate,[x,y,z],[x,h,z],.122,.043)
      for (let k=0;k<4;k++) box(zinc,x,h-1.19-k*.561,z,1.1+k*.466,.061,.096)
      for (const s of sides) pipe(iron,[x,y+2.73,z],[x+s*1.41,y,z],.054)
      ballBeacon(b,x,h,z)
    }
  })
}

function ballBeacon(b,x,y,z) {
  b.ball(signal,x,y,z,.116,.165,.116)
  b.cast(coral,x,y,z+.16,1.64,1.64,.87,0,'response')
}

// Every discoverable object carries the same split brass bracket and
// acknowledgement bars. They cool to green once its entry is in the log.
function tag(b,id,x,y,z) {
  b.box(rubber,x,y,z,.377,.207,.042)
  for (const s of sides) b.box(ochre,x+s*.166,y,z+.027,.031,.197,.033)
  for (let i=-2;i<=2;i++) b.box(guide(id),x+i*.052,y,z+.031,.022,i===0?.131:.089,.027)
}

function consoleKeys(b,x,y,z,n) {
  b.box(rubber,x,y,z,n*.074+.036,.043,.263)
  for (let j=0;j<3;j++) for (let i=0;i<n;i++) {
    const c=i===n-1?(j===2?warm:oxide):j===0?slate:zinc
    b.box(c,x+(i-(n-1)/2)*.074,y+.027,z+(j-1)*.076,.061,.031,.061)
  }
}

function airlock(b) {
  const {at,box,pipe,cast,block,text}=b
  lampBar(b,0,3.37,-71.12,1.65,0xffcd91)
  at(-2.3,0,-71.2,half,()=>{
    block(0,.574,2.41,.772)
    box(iron,0,1.27,.472,2.36,2.41,.407)
    b.plate(tile,0,1.57,.69,2.231,1.65,.099)
    b.plate(rubber,0,1.617,.773,2.049,1.137,.097)
    box(panel,-.28,1.673,.833,1.321,.86,.039)
    text(coral,'NO PRESSURE',-.28,1.884,.864,.101)
    text(ice,'03:06  MIC',-.28,1.422,.866,.085)
    for (let j=0;j<17;j++) {
      const h=.035+.154*Math.max(0,Math.min(1,(11-j)/4))
      box(j>=11?alarm:phosphor,-.812+j*.066,1.566+h/2,.865,.047,h,.011)
    }
    for (const y of [1.45,1.893]) {
      b.ring(zinc,.666,y,.83,.173,.028)
      pipe(bone,[.666,y,.827],[.666,y,.853],.155,.155,18)
      box(oxide,.644,y+.026,.869,.026,.167,.014,0,0,.9)
    }
    box(slate,0,1.009,.793,2.25,.112,.414)
    consoleKeys(b,-.31,1.083,.815,12)
    tag(b,'airlock',.742,1.014,1.002)
    caution(b,0,.788,.762,2.16,.116)
    grille(b,0,.488,.706,1.74,.39,5)
    box(alarm,0,2.452,.74,1.41,.113,.159)
    cast(coral,0,2.428,.85,3.1,1.67,.35,0,'flutter')
    b.lamp(0xff6b32,0,2.34,1.01,3.48,1.9,true)
  })
  at(2.3,0,-71.45,-half,()=>{
    block(0,.626,3.33,.771)
    for (let i=-2;i<=2;i++) {
      const x=i*.634
      box(iron,x,1.31,.372,.572,2.524,.223)
      box(soot,x,.359,.652,.592,.117,.73)
      if (i===1) continue
      pipe(i===-2?ochre:tile,[x,.462,.711],[x,1.883,.711],.242,.242,12)
      b.ball(i===-2?oxide:bone,x,1.881,.711,.242,.217,.242)
      for (const y of [.72,1.58]) pipe(slate,[x,y,.711],[x,y+.086,.711],.263)
      pipe(zinc,[x,2.062,.711],[x,2.223,.711],.063)
      b.ring(oxide,x,2.219,.711,.113,.022,half)
    }
    box(zinc,0,2.58,.599,3.38,.282,.599)
    text(0x202b30,'RESERVE AIR',0,2.593,.925,.134)
    b.shadow(0,.945,4.31,1.34)
  })
  for (const s of sides) {
    box(iron,s*1.42,3.196,-71.39,.26,.35,6.143)
    for (const z of [-69.51,-71.41,-73.31]) box(oxide,s*1.42,3.133,z,.277,.251,.143)
  }
}

function mug(b,x,y,z) {
  b.pipe(bone,[x,y,z],[x,y+.119,z],.046,.053,14)
  b.pipe(rust,[x,y+.119,z],[x,y+.12,z],.044,.044,14)
  b.ring(bone,x+.053,y+.06,z,.035,.009)
}

function bunks(b,x,id,z=-92,yaw=0) {
  const {at,box,ball,pipe,shadow}=b
  at(x,0,z,yaw,()=>{
    b.block(0,1.012,2.854,1.617)
    box(iron,0,1.42,.433,2.831,2.77,.309)
    for (const s of sides) {
      box(tile,s*1.341,1.42,1.045,.163,2.77,1.33)
      box(iron,s*1.341,1.402,1.707,.116,2.65,.054)
    }
    box(slate,0,2.73,1.04,2.821,.213,1.47)
    for (let k=0;k<2;k++) {
      const y=.419+k*1.133
      box(zinc,0,y,1.071,2.574,.138,1.38)
      box(rubber,0,y+.601,.612,2.53,1.031,.074)
      box(0x8e8a7d,0,y+.16,1.114,2.382,.179,.816)
      ball(bone,-.874,y+.303,1.147,.286,.131,.381)
      b.quilt(k?petrol:rust,.332,y+.278,1.146)
      for (let j=0;j<3;j++) box(tile,-.347+j*.083,y+.333,1.151,.028,.035,.799)
      box(iron,.736,y+.38,1.67,1.04,.142,.044)
      for (const u of [.26,1.22]) pipe(slate,[u,y,1.671],[u,y+.441,1.671],.025)
      const open=(id+k)%2===0
      // A partly drawn acoustic curtain, with its own running track.
      pipe(zinc,[-1.21,y+.99,1.696],[1.19,y+.99,1.696],.017)
      for (let j=0;j<(open?4:12);j++) {
        box(j%2?0x4b6469:0x354852,1.162-j*.107,y+.548,1.693,.115,.86,.092,0,j%2?.38:-.38)
      }
      box(iron,-.875,y+.811,.688,.58,.128,.115)
      box(open?warm:bone,-.875,y+.796,.759,.451,.049,.04)
      if (open) {
        b.cast(amber,-.875,y+.76,.822,1.36,.854,.25)
        b.lamp(0xffb46b,-.91,y+.763,1.159,2.52,2.28)
      }
      b.text(ivory,'B-0'+(id+k),-.912,y,1.778,.077)
      if (id+k===6) {
        box(petrol,-.27,y,1.771,.752,.127,.036)
        b.text(ivory,'K. VALE',-.27,y,1.797,.079)
      }
    }
    grille(b,0,.19,1.442,2.54,.258,4)
    shadow(0,1.43,4.15,1.74)
  })
}

// Kit's private spool. The amber microphone key is still wedged down by
// one pressure boot, with a pair of reels on the other side of the deck.
function bunkMic(b) {
  const {box,ball,pipe,ring}=b
  b.plate(iron,1.297,1.152,1.131,1.144,.145,.726)
  box(rubber,1.301,1.226,1.131,1.091,.024,.676)
  box(warm,1.223,1.253,1.312,.223,.035,.254)
  box(alarm,1.223,1.151,1.499,.127,.04,.017)
  b.text(ivory,'MIC',.947,1.151,1.502,.064)
  for (const z of [.973,1.287]) {
    pipe(zinc,[1.628,1.237,z],[1.628,1.275,z],.137,.137,16)
    pipe(soot,[1.628,1.276,z],[1.628,1.284,z],.087)
    pipe(tile,[1.628,1.284,z],[1.628,1.302,z],.038)
  }
  box(soot,1.085,1.292,1.302,.457,.05,.22)
  for (let i=0;i<7;i++) box(rubber,.891+i*.063,1.276,1.302,.041,.035,.237)
  ball(0x957456,1.105,1.347,1.305,.244,.087,.111)
  ball(zinc,1.243,1.339,1.303,.114,.071,.116)
  pipe(bone,[.977,1.321,1.302],[.946,1.597,1.302],.119,.099)
  for (const y of [1.418,1.469,1.582]) ring(y>1.5?oxide:rubber,.95,y,1.302,.106,.016,half)
  pipe(soot,[.946,1.597,1.302],[.946,1.605,1.302],.082)
  box(ochre,.961,1.526,1.413,.062,.063,.018)
  conduit(b,soot,.016,[1.854,1.15,.976],[1.912,1.16,.798],[1.914,1.362,.581],
    [1.711,1.581,.571],[1.542,1.622,.659])
}

function quarters(b) {
  const {at,box,pipe,ball,ring,cast,shadow,block,text}=b
  bunks(b,-13.21,1)
  bunks(b,-9.09,3)
  bunks(b,-16.5,5,-88.72,half)
  lampBar(b,-11.2,3.31,-89.27,2.91,0xffca82)
  lampBar(b,-8.47,3.31,-82.54,1.86,ivory,true)
  for (const x of [-15.1,-11.08,-7.12]) {
    box(iron,x,3.388,-86,.181,.208,11.48)
    box(zinc,x,3.231,-86,.096,.115,11.54)
  }
  // One suit has gone. Leave the pressure hose looped over the vacant hook.
  at(-11.6,0,-80,pi,()=>{
    block(0,.862,5.1,1.32)
    for (let i=-2;i<=2;i++) {
      const x=i*1.01
      box(iron,x,1.365,.598,.979,2.65,.794)
      box(soot,x,1.359,1.006,.919,2.444,.041)
      if (i!==0 && i!==1) {
        b.plate(i===-2?ochre:tile,x,1.358,1.117,.893,2.388,.16)
        grille(b,x,2.23,1.214,.58,.28,4)
        box(soot,x+.319,1.306,1.211,.078,.324,.067)
      } else {
        pipe(zinc,[x-.36,2.195,1.29],[x+.36,2.195,1.29],.033)
        box(slate,x,.566,1.241,.934,.073,.481)
        if (!i) {
          box(oxide,x,1.543,1.218,.508,.682,.253)
          ring(zinc,x,1.889,1.225,.212,.037,half)
          for (const s of sides) {
            pipe(oxide,[x+s*.236,1.822,1.211],[x+s*.347,1.222,1.348],.112,.092)
            box(rubber,x+s*.121,.974,1.235,.225,.48,.245)
            box(zinc,x+s*.181,1.577,1.356,.061,.557,.036)
          }
          ball(bone,x,.32,1.233,.219,.216,.185)
          ball(soot,x,.327,1.31,.186,.13,.122)
          box(ochre,x,.34,1.435,.114,.014,.01)
        } else {
          for (let j=0;j<3;j++) ring(rust,x,1.592,1.18+j*.071,.328,.029)
          pipe(iron,[x-.295,1.597,1.22],[x-.363,.92,1.286],.038)
        }
      }
      text(i===1?amber:ice,'0'+(3+i),x,2.642,1.032,.081)
    }
    shadow(0,1.29,7,1.49)
  })

  // A clipped planet print and two attempts at the same star list, still
  // lit by a task light. On the second sheet the names have given way.
  at(-16.5,0,-85.1,half,()=>{
    block(0,.927,4.196,1.39)
    box(iron,0,.498,.771,4.135,.896,.904)
    box(zinc,0,.979,.961,4.194,.11,1.252)
    box(rust,0,1.054,.971,4.088,.047,1.205)
    box(soot,0,1.936,.439,3.91,1.54,.178)
    box(0x50473c,0,1.94,.538,3.78,1.415,.036)
    box(bone,-1.046,1.943,.587,.893,1.065,.053)
    box(0x162534,-1.046,2.008,.621,.794,.796,.021)
    pipe(petrol,[-1.041,2.022,.638],[-1.041,2.022,.643],.286,.286,28)
    pipe(0xdd9b52,[-.9,2.16,.645],[-.9,2.16,.654],.112,.112,18)
    box(ochre,-1.066,2.47,.64,.296,.055,.043,0,0,-.13)
    text(soot,'HOME',-1.046,1.503,.637,.069)
    for (const s of sides) {
      const x=.051+s*.338
      box(s>0?bone:tile,x,1.987,.588,.572,.833,.026,0,0,s*.056)
      const stars=['SIRIUS','SABIK','SPICA','SAIPH','SADR']
      for (let i=0;i<stars.length;i++) {
        text(s<0||i<2?soot:rust,s<0||i<2?stars[i]:'STARS',x,2.23-i*.13,.612,.069,true)
      }
      ball(oxide,x,2.351,.63,.027)
    }
    b.plate(slate,1.187,1.962,.624,1.082,1.072,.136)
    box(panel,1.187,1.962,.698,.954,.928,.039)
    text(ivory,'K. VALE',1.187,2.21,.727,.105)
    text(amber,'BUNK 06',1.187,1.718,.727,.09)
    for (let i=0;i<5;i++) box(signal,.897+i*.136,1.967,.732,i<3?.028:.078,.13,.013)
    box(iron,0,2.744,.941,4.122,.125,1.112)
    box(warm,-.234,2.666,1.299,2.16,.057,.204)
    b.lamp(0xffbf75,-.272,2.442,1.596,4.41,4.34)
    cast(amber,0,2.561,1.426,3.44,.732,.284)
    for (const s of sides) {
      box(bone,.108+s*.241,1.101,1.185,.466,.034,.554,0,-.09,s*.046)
      for (let i=0;i<6;i++) box(iron,.106+s*.239,1.135,.997+i*.063,.312,.006,.009,0,-.09)
    }
    mug(b,-.899,1.082,1.22)
    bunkMic(b)
    tag(b,'quarters',1.083,.945,1.595)
    for (let i=0;i<5;i++) box(soot,.31+i*.061,.994,1.592,.017,i<3?.056:.104,.012,0,0,.36)
    shadow(0,1.3,5.42,1.94)
    cast(amber,0,.05,1.891,5.22,3.39,.096,-half)
  })

  // The mess is pulled away from the route to the letter. One stool lies
  // on its side, and the other is still bolted to the rail.
  at(-9.33,0,-83.46,0,()=>{
    block(0,0,2.11,2.11)
    pipe(slate,[0,.112,0],[0,.839,0],.134)
    pipe(iron,[0,.05,0],[0,.159,0],.444,.383)
    pipe(zinc,[0,.834,0],[0,.914,0],1.003,1.003,24)
    pipe(0x946b48,[0,.915,0],[0,.945,0],.957,.957,24)
    mug(b,.526,.948,-.179)
    mug(b,-.437,.948,-.373)
    box(bone,-.107,.978,.282,.456,.045,.332,0,.38)
    shadow(0,0,3.45,3.36)
    block(-1.512,0,.64,.64)
    pipe(iron,[-1.512,0,0],[-1.512,.521,0],.081)
    pipe(rust,[-1.512,.52,0],[-1.512,.641,0],.292,.283,16)
    block(1.39,.322,.76,1.124)
    pipe(iron,[1.39,.306,-.11],[1.39,.306,.73],.057)
    pipe(iron,[1.39,.306,-.165],[1.39,.306,-.058],.301)
    pipe(rust,[1.39,.306,.692],[1.39,.306,.822],.283)
  })
}

const sample=[11.65,2.012,-86]

function labPickup(b,x) {
  const {box,pipe,ring,text}=b
  b.plate(slate,x,2.251,.846,1.128,1.844,.236)
  pipe(soot,[x,2.606,.966],[x,2.606,1.009],.386,.391,20)
  ring(zinc,x,2.606,1.014,.398,.019)
  pipe(rubber,[x,2.606,1.009],[x,2.606,1.039],.337,.131,16)
  for (let i=-4;i<=4;i++) {
    box(iron,x,2.606+.076*i,1.064,.72*Math.sqrt(1-(i/5)**2),.022,.029)
  }
  text(ice,'PLAYBACK',x,2.038,.979,.086)
  // Bare copper on both sides of the cut. The lower end hangs slack
  // under the voice coil. The input lamp is still alive.
  for (const s of sides) {
    const u=x+s*.133
    box(soot,u,1.88,1.006,.167,.123,.196)
    conduit(b,s<0?rubber:oxide,.021,[u,1.884,1.041],[u,1.783,1.214],[u+s*.052,1.624,1.212])
    pipe(ochre,[u+s*.052,1.624,1.212],[u+s*.063,1.56,1.209],.013)
    conduit(b,s<0?rubber:oxide,.022,[u,1.181,1.229],[u-s*.062,1.283,1.268],[u-s*.04,1.398,1.214])
    pipe(ochre,[u-s*.04,1.398,1.214],[u,1.45,1.19],.013)
  }
  box(signal,x+.473,1.881,1,.048,.051,.076)
}

function labWarning(b,x) {
  const {box,text}=b
  b.plate(iron,x,2.276,.843,1.135,1.839,.239)
  box(0xe8d4ad,x,2.231,.984,1.073,1.166,.026,0,0,-.029)
  for (const s of sides) box(ochre,x+s*.404,2.787,1.005,.232,.078,.027,0,0,-s*.29)
  text(soot,'DO NOT PLAY',x,2.564,1.009,.085,true)
  text(soot,'BACK A',x,2.36,1.009,.093,true)
  text(rust,'HUMAN VOICE',x,2.143,1.009,.089,true)
  box(rust,x,2.046,1.011,.906,.017,.01,0,0,.04)
  text(soot,'IN HERE.',x,1.873,1.009,.087,true)
  box(iron,x,3.112,1.071,1.082,.134,.477)
  box(warm,x,3.034,1.221,.953,.04,.146)
  b.cast(amber,x,3.02,1.348,1.811,.63,.165)
  b.lamp(0xffc182,x,2.891,1.646,3.52,3.6)
}

function reliquary(b) {
  const {at,box,ball,pipe,ring,cast,block,shadow,text}=b
  lampBar(b,8.83,3.623,-90.19,2.313,0xa5e3f6)
  lampBar(b,14.25,3.736,-82.188,1.827,0x82e6e2,true)
  for (const s of sides) {
    const x=sample[0]+s*1.146
    box(iron,x,4.02,-86,.192,.402,11.53)
    for (const z of [-90.87,-88.62,-83.38,-81.13]) {
      box(zinc,x,3.942,z,.249,.334,.089)
      pipe(slate,[6,3.964,z],[16,3.964,z],.051)
    }
    conduit(b,petrol,.084,[x,3.966,-81.36],[x,3.65,-84.54],
      [x,3.631,-85.61],[sample[0],3.49,-86])
  }
  // Enamelled sample drawers and the bank of other, empty, isolation bells.
  for (const s of sides) at(11.1,0,-86+6*s,s<0?0:pi,()=>{
    block(0,.921,8.454,1.24)
    box(iron,0,.552,.849,8.448,1.055,1.091)
    box(bone,0,1.116,.874,8.561,.119,1.195)
    for (let i=-3;i<=3;i++) {
      const x=i*1.187
      for (const y of [.282,.59,.898]) {
        b.plate(i===1?petrol:tile,x,y,1.411,1.134,.27,.088)
        box(iron,x,y+.018,1.464,.362,.068,.066)
      }
      if (s<0) {
        box(rubber,x,2.192,.569,1.139,1.995,.338)
        if (i===-3) { labWarning(b,x); continue }
        if (i===-2) { labPickup(b,x); continue }
        pipe(slate,[x,1.18,1.01],[x,1.312,1.01],.413,.371,16)
        pipe(light(0x74daca,1,'glass'),[x,1.326,1.01],[x,2.297,1.01],.302,.302,14)
        for (const side of sides) pipe(zinc,[x+side*.324,1.314,1.039],[x+side*.324,2.361,1.039],.025)
        pipe(i===3?alarm:phosphor,[x,2.293,1.01],[x,2.321,1.01],.312,.312,16)
        pipe(iron,[x,2.325,1.01],[x,2.45,1.01],.358,.336,16)
        pipe(zinc,[x,2.454,1.01],[x,2.819,1.01],.062)
        box(slate,x,2.839,.929,.916,.265,.484)
        text(ice,'R-0'+(i===3?6:i+2),x,2.84,1.187,.115)
      } else {
        box(zinc,x,2.366,.694,1.126,1.116,.586)
        grille(b,x,2.559,1.021,.871,.364,6)
        box(rubber,x,2.062,.998,.821,.219,.084)
        for (let j=-2;j<=2;j++) box(j===i?alarm:cold,x+j*.135,2.062,1.053,.089,.049,.019)
        if (i%2) {
          box(soot,x,1.254,.897,.69,.132,.598)
          for (let k=-2;k<=2;k++) {
            const y=1.497+k*.02
            pipe(k===i?ochre:petrol,[x+k*.123,1.32,.959],[x+k*.123,y,.959],.047)
            pipe(tile,[x+k*.123,y,.959],[x+k*.123,y+.034,.959],.05)
          }
        }
      }
    }
    shadow(0,1.227,10.35,2.01)
  })
  at(16.5,0,-86,-half,()=>{
    block(0,.493,7.134,.761)
    box(iron,0,1.875,.5,7.113,3.648,.42)
    for (const s of sides) {
      grille(b,s*2.133,1.976,.776,1.83,2.824,20)
      box(cold,s*1.104,1.982,.811,.052,2.83,.061)
      cast(ice,s*1.104,1.982,.85,1.51,4.63,.244)
    }
    box(soot,0,2.121,.75,2.023,2.866,.133)
    text(ice,'R-05',0,3.217,.842,.281)
    text(ivory,'DO NOT OPEN',0,.989,.842,.121)
    b.lamp(ice,0,2.33,1.084,4.05,3.721)
  })

  at(sample[0],0,sample[2],-half,()=>{
    block(0,0,2.906,2.906)
    shadow(0,0,5.03,5.03)
    cast(ice,0,.053,0,7.795,7.795,.29,-half)
    for (const [y,r,h,c] of [[.032,1.437,.133,iron],[.165,1.296,.262,slate],
      [.427,1.173,.055,cold],[.482,1.217,.344,tile],[.826,1.23,.131,rubber],
      [.957,1.087,.062,cold],[3.029,1.084,.046,cold],[3.075,1.234,.176,iron],
      [3.251,1.132,.199,tile],[3.45,.574,.761,slate]]) {
      pipe(c,[0,y,0],[0,y+h,0],r,r,32)
    }
    pipe(light(0x6dcfcf,1,'glass'),[0,1.019,0],[0,3.029,0],1.016,1.016,40)
    for (let k=0;k<8;k++) {
      const a=(k+.5)*pi/4, x=Math.sin(a), z=Math.cos(a)
      at(x*1.217,0,z*1.217,a,()=>{
        box(iron,0,.651,0,.128,.391,.107)
        box(ochre,0,.689,.06,.076,.087,.043)
      })
      if (k%2) continue
      pipe(zinc,[x*1.13,.993,z*1.13],[x*1.13,3.07,z*1.13],.044)
      pipe(phosphor,[x*1.158,1.164,z*1.158],[x*1.158,2.891,z*1.158],.022)
    }
    for (const s of sides) {
      box(iron,s*.916,2.022,.64,.127,2.312,.151)
      box(cold,s*.877,2.021,.728,.033,1.719,.02)
      cast(ice,s*.89,2.027,.791,.762,2.972,.24)
      for (let i=-6;i<=6;i++) box(phosphor,s*.621,2.003+i*.116,.83,
        i%3?.031:.095,.012,.016)
      b.lamp(ice,s*.893,2.24,.67,4.257,3.21)
    }
    // A five-fold mineral spiral suspended clear of the magnets. The
    // tapered black vanes do not meet, and their lit edges turn as a unit.
    const jet=light(0x15282c,1,'specimen'), jade=light(0x48938c,1,'specimen')
    const ore=light(0x9ed5c5,1,'specimen')
    for (let k=0;k<5;k++) {
      const a=tau*k/5
      const pt=(r,t,z)=>[r*Math.sin(a+t),sample[1]+r*Math.cos(a+t),z]
      pipe(jet,pt(.216,0,-.191),pt(.665,.65,.103),.119,.176,5)
      pipe(jet,pt(.665,.65,.103),pt(.862,1.03,.259),.176,.005,5)
      pipe(jade,pt(.278,.18,.041),pt(.73,.79,.262),.025,.008,5)
      pipe(ore,pt(.73,.79,.262),pt(.859,1.03,.271),.009,.002,4)
      pipe(jet,pt(.22,-.37,.303),pt(.67,.33,.36),.087,.012,5)
      for (let j=0;j<3;j++) {
        const u=.091*j
        pipe(jade,pt(.54+u,.35+u,-.26),pt(.747+u,-.09+u,-.352),.037,.004,4)
      }
    }
    ball(jet,0,sample[1],0,.243)
    ring(ore,0,sample[1],.086,.228,.015)
    ball(signal,0,sample[1],.253,.046,.046,.027)
    cast(coral,0,sample[1],.281,.883,.883,.46,0,'response')
    cast(ice,0,2.041,-.811,2.426,2.858,.29)
    tag(b,'lab',0,.702,1.262)
    for (const s of sides) {
      ring(zinc,0,2.022+s*.903,0,1.037,.018,half)
      cast(ice,0,2.012+s,.989,2.42,.451,.287)
    }
  })
}

// Control looks out on the moon through two banks of pressure glass. The
// aperture above the parapet really opens onto the parent terrain and sky.
function windows(b,s) {
  const {at,box,block,pipe}=b
  at(s*7.5,0,-106.25,-s*half,()=>{
    block(0,.13,5.9,1.28)
    box(iron,0,.54,0,5.941,1.08,.693)
    box(slate,0,4.885,0,5.932,1.338,.683)
    box(zinc,0,1.055,0,6.03,.173,.896)
    box(zinc,0,4.236,0,6.03,.15,.882)
    b.face(light(0x426879,1,'glass'),0,2.662,.096,5.89,3.17)
    for (let i=-2;i<=2;i++) {
      const u=i*1.433
      box(soot,u,2.665,0,.162,3.134,.492)
      box(zinc,u,2.666,.267,.076,3.105,.069)
      for (const j of sides) {
        box(iron,u,2.663+j*1.272,.305,.139,.694,.53,j*.56)
        box(ochre,u,2.66+j*1.075,.325,.181,.105,.133)
      }
    }
    for (const y of [1.38,3.96]) pipe(iron,[-3,y,.377],[3,y,.377],.042)
    b.lamp(0x8ebcff,0,2.633,.3,6.96,s>0?5.51:2.211)
    b.exterior(()=>{
      for (const y of [.254,4.915]) box(tile,0,y,-.336,5.912,.463,.198)
      for (let i=-1;i<=1;i++) box(oxide,i*1.74,4.848,-.48,.641,.254,.132)
    })
  })
}

// The giant sits just to port of the boresight. Leave the centre of each
// optical bay clear, so it can be seen over the darkened watch desks.
function observatory(b,s) {
  const {box,at,block}=b
  at(s*5.425,0,-112,0,()=>{
    block(0,0,4.15,.91)
    box(iron,0,.864,0,4.15,1.728,.632)
    box(iron,0,5.336,0,4.15,.428,.632)
    b.face(light(0x42627d,1,'glass'),0,3.424,.081,4.076,3.448)
    for (const j of sides) {
      box(rubber,j*1.898,3.426,0,.351,3.426,.692)
      box(slate,j*1.794,3.426,.399,.16,3.473,.173)
      box(zinc,j*1.739,3.426,.496,.034,2.336,.044)
      box(j===s?phosphor:slate,j*1.806,2.647,.506,.093,.242,.046)
      box(zinc,0,3.421+j*1.672,.311,4.137,.121,.416)
      for (const k of sides) {
        box(slate,j*1.508,3.416+k*1.432,0,.191,.903,.833,0,0,j*k*pi/4)
        box(iron,j*1.508,3.416+k*1.432,.421,.092,.821,.082,0,0,j*k*pi/4)
      }
    }
    b.exterior(()=>{
      for (const k of sides) box(tile,k*1.882,3.424,-.388,.34,3.707,.159)
      box(tile,0,.86,-.349,4.15,1.699,.231)
      box(oxide,0,1.372,-.478,4.15,.161,.063)
      box(tile,0,5.361,-.324,4.15,.388,.45)
      box(slate,0,5.157,-.549,4.15,.14,.961)
    })
    b.lamp(0x8fb6f0,0,3.781,.694,6.26,2.49)
    b.cast(0x95bbef,0,.049,2.43,4.665,6.262,.092,-half)
  })
}

function watchDesk(b,s) {
  const {at,box,pipe,text,block}=b
  at(s*3.815,0,-108.398,-s*.475,()=>{
    block(0,0,2.938,1.47)
    box(iron,0,.52,0,2.84,.991,1.086)
    box(zinc,0,1.019,0,2.93,.116,1.424)
    box(soot,0,1.081,.138,2.836,.019,1.049)
    box(slate,0,1.324,-.399,2.863,.566,.317,-.25)
    for (const k of sides) {
      at(k*.684,1.526,-.196,0,()=>{
        b.plate(rubber,0,0,0,1.297,.799,.175)
        box(panel,0,0,.107,1.223,.716,.053)
        const dead=s===1&&k===1
        if (!dead) {
          text(ice,k===1?'ECHO':'RELAY',0,.2,.148,.083)
          for (let j=-8;j<=8;j++) box(k===1&&j%4===0?signal:phosphor,
            j*.06,-.092,.146,.038,.046+.231*Math.sin(j*.577)**2,.016)
        } else {
          for (let i=-2;i<=2;i++) box(slate,.037*i,0,.145,.012,.456,.013,0,0,i*.472)
        }
      },-.231)
      consoleKeys(b,k*.643,1.122,.387,11)
      grille(b,k*.86,.57,.587,.943,.481,6)
    }
    b.lamp(ice,0,1.578,.34,3.943,1.464)
    b.cast(ice,0,1.456,.63,4.688,1.773,.096)
    b.shadow(0,.46,4.676,2.893)
    at(s*.41,0,1.552,s>0?.58:-.37,()=>{
      block(0,0,1.066,1.22)
      pipe(slate,[0,.029,0],[0,.137,0],.437,.37,14)
      pipe(iron,[0,.109,0],[0,.598,0],.106)
      box(rubber,0,.608,0,.678,.185,.689)
      box(slate,0,1.062,.311,.651,.904,.166,.138)
      box(iron,0,1.067,.394,.546,.595,.091,.139)
      box(rubber,0,1.649,.39,.477,.206,.189)
      for (const k of sides) {
        box(zinc,k*.384,.773,.067,.07,.312,.098)
        box(soot,k*.384,.938,-.029,.117,.067,.414)
        box(oxide,k*.244,1.167,.459,.049,.272,.051,.139)
      }
      b.shadow(0,0,1.687,1.691)
    })
  })
}

function control(b) {
  const {at,box,pipe,ring,block,shadow,cast,text}=b
  for (const s of sides) {
    windows(b,s)
    observatory(b,s)
    watchDesk(b,s)
    for (let i=-2;i<=2;i++) {
      const x=s*(3.66+i*.539), z=-106.155-i*.837
      if (s>0) b.face(light(0xaac9fc,.078,'halo'),x,.048,z,11.15,.984,-half,.597)
    }
    lampBar(b,s*3.732,4.726,-104.374,2.67,0x8ed8e4,s<0)
    box(iron,s*3.732,5.137,-104.374,.201,.828,.217)
    at(s*5.195,0,-112,0,()=>{
      block(0,.884,3.411,1.233)
      for (let i=-1;i<=1;i++) {
        box(slate,i*1.09,.853,.826,1.064,1.643,1.104)
        for (let j=0;j<3;j++) {
          box(rubber,i*1.09,.53+j*.519,1.411,.951,.465,.053)
          for (let k=0;k<3;k++) box((i+j+k)%4?slate:phosphor,
            i*1.09-.252,.412+j*.519+k*.111,1.45,.321,.043,.036)
          box((i+j)%3?zinc:alarm,i*1.09+.316,.58+j*.519,1.46,.065,.073,.032)
        }
      }
      shadow(0,1.422,4.42,1.584)
    })
  }
  for (const z of [-101.69,-105.75,-109.628]) {
    box(iron,0,5.195,z,14.592,.329,.289)
    for (const s of sides) box(slate,6.44*s,4.787,z,.207,1.62,.23,0,0,-s*.742)
  }

  // The same ident on two channels. One line goes dead after the three
  // test peaks. The second carries on, with two impossibly broad returns.
  at(0,0,-112,0,()=>{
    box(iron,0,2.754,.513,6.466,5.342,.447)
    block(0,.513,6.466,.472)
    box(panel,0,2.709,.764,6.162,4.982,.118)
    for (const r of [.52,.941,1.358,1.778,2.177]) {
      ring(r>2?zinc:phosphor,0,2.769,.868,r,r>2?.051:.011)
    }
    for (let i=0;i<48;i++) {
      const a=i*tau/48
      box(i%4?phosphor:cold,2.01*Math.sin(a),2.769+2.01*Math.cos(a),.879,
        .022,i%4?.095:.181,.021,0,0,-a)
    }
    box(phosphor,0,2.77,.889,.018,3.568,.014)
    for (const s of sides) {
      const y=2.77+.444*s
      box(phosphor,.539,y,.901,4.102,.017,.018)
      text(s>0?ice:amber,(s>0?'A':'B')+' / K. VALE',-2.207,y,.958,.112)
      for (let i=0;i<(s>0?3:5);i++) {
        const x=-1.05+i*.471+(i>=3?(i-2)*.213:0)
        for (let j=-2;j<=2;j++) {
          const h=(.676-.104*Math.sin(i*2.55))/(1+.85*j*j)
          box(i<3?cold:signal,x+j*(i<3?.045:.094),y,.938,i<3?.036:.067,h,.025)
        }
      }
    }
    text(amber,'05',-2.632,4.587,.873,.249)
    text(ice,'RX',2.632,4.587,.873,.248)
    text(ice,'NO CARRIER',0,1.563,.956,.125)
    cast(coral,0,2.761,.995,4.778,2.486,.26,0,'response')
    b.lamp(0x79bfd1,0,2.382,1.831,5.776,2.81)
  })

  // Crash-protected orange data vault. A block of tape is still threaded
  // over the two polished capstans and out through the broken copy slot.
  at(0,0,-106.23,0,()=>{
    block(0,0,2.936,1.694)
    box(slate,0,.173,0,2.913,.296,1.62)
    box(iron,0,.65,0,2.617,.812,1.421)
    box(zinc,0,1.079,0,2.821,.126,1.609)
    box(rubber,0,1.173,0,2.281,.084,1.287)
    b.plate(oxide,0,1.54,0,1.962,.696,1.079)
    box(ochre,0,1.901,0,1.987,.07,1.113)
    box(soot,0,1.548,.545,1.761,.551,.059)
    for (const s of sides) {
      pipe(zinc,[s*.569,1.562,.579],[s*.569,1.562,.653],.205,.205,20)
      pipe(soot,[s*.569,1.562,.658],[s*.569,1.562,.677],.163,.161,18)
      for (let i=0;i<3;i++) {
        const a=i*tau/3
        box(zinc,s*.569+.077*Math.sin(a),1.562+.077*Math.cos(a),.684,.045,.146,.019,0,0,-a)
      }
      box(rubber,s*.972,1.569,.024,.097,.835,1.213)
      conduit(b,zinc,.034,[s*1.037,1.394,.278],[s*1.196,1.394,.278],
        [s*1.196,1.759,.278],[s*1.037,1.759,.278])
      box(white,s*1.218,1.114,.821,.27,.039,.047)
      box(guide('recorder'),s*1.166,.625,.749,.057,.506,.062)
    }
    box(ochre,0,1.353,.68,1.146,.013,.011)
    text(ivory,'REC',0,1.692,.601,.138)
    tag(b,'recorder',0,1.477,.58)
    text(ivory,'STATION RECORDER',0,.761,.743,.119)
    caution(b,0,.434,.735,1.938,.112)
    shadow(0,0,5.876,3.912)
    cast(amber,0,.05,1.254,5.816,3.467,.126,-half)
    b.lamp(0xffb979,0,2.454,1.123,4.376,3.723)
    for (const s of sides) pipe(iron,[s*.826,5.34,0],[s*.826,3.74,0],.034)
    lampBar(b,0,3.67,0,1.921,ivory)
  })
}

// Aim markers sit just off the working face, in the walkable aisle. A
// visitor can approach from either side without having to stand in a prop.
const waypoints = [
  ['airlock','Airlock log',-.82,1.51,-71.2],
  ['quarters','Crew quarters',-14.26,1.43,-86],
  ['lab','Reliquary lab',9.62,1.68,-86],
  ['recorder','Mission recorder',0,1.56,-104.68]
]

export function createOutpost(THREE, group, place, seed=7) {
  const root=new THREE.Group()
  root.name='Nacre / listening post'
  const colliders=[], sites=waypoints.map(([id,name,...p])=>({id,name,p,range:3}))
  const paint=finishes(THREE,seed)
  const b=workshop(THREE,root,paint,colliders)
  habitat(b)
  surface(b)
  airlock(b)
  quarters(b)
  reliquary(b)
  control(b)
  b.finish()
  groundShadow(THREE,root,paint.materials)
  function pivot(layer,p) {
    const mesh=root.getObjectByName('Nacre / '+layer)
    mesh.geometry.translate(-p[0],-p[1],-p[2])
    mesh.position.fromArray(p)
    return mesh
  }
  const object=pivot('specimen',sample), fan=pivot('impeller',axle)
  group.add(root)

  const m=paint.materials
  const routes=['airlock','quarters','lab','recorder','lift']
  const tapAt=[.54,1.17,1.8,2.67,3.87]
  let time=0, disposed=false
  function update(s,dt,camera) {
    if (disposed || s.paused) return
    time=Number.isFinite(s.time)?s.time:time+(Number.isFinite(dt)?Math.max(0,dt):0)
    // Repeat the field kit cadence from Vesper. Three quick tests from
    // the mast, two long replies from the glass, then a long silence.
    const phase=time%8.6
    let tap=0
    for (let i=0;i<tapAt.length;i++) {
      const delay=phase-tapAt[i]
      tap+=Math.exp(-delay*delay*(i<3?29:6.1))
    }
    const pulse=.27+.73*tap
    m.echo.color.setScalar(pulse)
    m.response.opacity=pulse
    const cycle=.682*time-1.77
    const sag=Math.max(0,Math.sin(cycle))**10
    const reserve=.88+.061*Math.sin(3.6*time)-sag*(.63+.111*Math.sin(time*11.9))
    paint.power.value=reserve
    m.fault.color.setScalar(reserve)
    m.flutter.opacity=reserve
    fan.rotation.x=1.73*time+2.54*Math.cos(cycle)+.027*sag*Math.sin(time*17)
    object.rotation.x=.053*Math.sin(.6*time)
    object.position.y=sample[1]+.023*Math.sin(1.401*time)+.005*tap
    const evidence=s.evidence
    const destination=s.shore?.mark||s.shore?.next||evidence?.next
    for (const id of routes) {
      const next=destination===id
      const read=id==='lift'||evidence?.found?.[id]
      const output=next ? 1.16+.191*Math.sin(time*2.7) : read ? .527 : .37
      m[id].color.setHex(read?ice:amber).multiplyScalar(output)
    }
  }
  function dispose() {
    if (disposed) return
    disposed=true
    root.removeFromParent()
    for (const mesh of root.children) mesh.geometry.dispose()
    root.clear()
    paint.dispose()
  }
  update({},0)
  return {colliders,sites,update,dispose}
}
