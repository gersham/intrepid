import {seedRandom} from './math.mjs'

// All fittings are in metres relative to the passenger lift. The ship, sun
// and sky belong to the scene outside this layer.
const pi=Math.PI, half=pi/2, turn=pi*2
const {sin,cos,abs}=Math
const ink=0x101b26, recess=0x192b38, steel=0x435768, pewter=0x92a5ac, enamel=0xe1ddcb
const bronze=0xb27844, brass=0xe0ae69, rubber=0x202329, wood=0x965d3d, leaf=0x3c775f
const chalk=[1.14,1.08,.91], blue=[.31,1.95,2.35], amber=[2.8,1.14,.23]
const warm=[3.4,2.1,1.14], red=[2.8,.13,.045], glass=Symbol('glass')
const ports={
  orbit:{name:'CALDERA',suffix:'EXCHANGE',code:'C09',cargo:'REFINERY',bar:'CITRUS',paint:0xc35226,
    cloth:0x823327,light:[2.2,.85,.22],globe:0xd8893e,band:0xffbd67},
  jovian:{name:'PELAGOS',suffix:'ANCHORAGE',code:'P16',cargo:'SKIMMERS',bar:'BRINE',paint:0x217d86,
    cloth:0x115365,light:[.25,1.95,1.66],globe:0xebbb8d,band:0xac5446},
  earth:{name:'MERIDIAN',suffix:'STATION',code:'M01',cargo:'NURSERY',bar:'ORCHARD',paint:0x36856a,
    cloth:0x28564d,light:[.69,2.2,1.33],globe:0x257ab4,band:0xa7d4b5},
  deep:{name:'DEEP SPACE',suffix:'TRANSIT',code:'D05',cargo:'SALVAGE',bar:'NIGHT SHIFT',paint:0x745586,
    cloth:0x473655,light:[1.5,.85,2.4],globe:0x58456c,band:0xa285b9},
}

// Station sign enamel is cut from the same single-line lettering as the
// cargo stencils. Points are XY digit pairs on a six by eight unit grid.
const alphabet={
  A:'083068 1555',B:'08005061635404 045465675808',C:'6150100107185867',
  D:'08004062764808',E:'60000868 0454',F:'080060 0454',G:'61501001071858676434',
  H:'0008 6068 0464',I:'0060 3038 0868',J:'10606758180705',K:'0008 6005 2368',
  L:'000868',M:'0800346068',N:'08006860',O:'100107185867615010',P:'08005061635404',
  Q:'100107185867615010 4568',R:'08005061635404 3468',S:'615010010314546567581807',
  T:'0060 3038',U:'000718586760',V:'003860',W:'0018345860',X:'0068 6008',
  Y:'003460 3438',Z:'00600868',0:'100107185867615010 1661',1:'123038 1858',
  2:'01105061630868',3:'005061635465675808 2454',4:'5058 500565',
  5:'600004546567581807',6:'6050100107185867655404',7:'006018',8:'100103145463615010 1405071858676554',
  9:'64140301105061675818','-':'1454','/':'0860','.':'2838','+':'0454 3137',
  '<':'510457','>':'116417','^':'063066',
}

function texture(T,size,pixel){
  const data=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x),v=pixel(x,y)
    data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,v))
    data[i+3]=255
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

function finishes(T){
  const rng=seedRandom(1509)
  const streaks=Float32Array.from({length:128},rng)
  const grain=texture(T,128,(x,y)=>221+streaks[y]*14+rng()*20-(rng()<.002?90:0))
  // Recessed fasteners, twin seams and an anti-slip insert on the deck panels.
  const plate=texture(T,256,(x,y)=>{
    const u=Math.min(x,255-x),v=Math.min(y,255-y),edge=Math.min(u,v)
    if(edge<1)return 68
    if(edge===1)return 245
    if(edge===4)return 144
    const d=Math.hypot(u-10,v-10)
    if(d<1.6)return 74
    if(d<2.5)return 234
    const grip=u>16 && v>16 && ((x+y)%9<2 || (256+x-y)%9<2)
    return 192+streaks[y%128]*12+rng()*32-(grip?16:0)
  })
  const metal=new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.49,metalness:.32,emissive:0x0b1014})
  const deck=new T.MeshStandardMaterial({vertexColors:true,map:plate,bumpMap:plate,bumpScale:.014,
    roughness:.46,metalness:.28,emissive:0x090d12})
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const pane=new T.MeshStandardMaterial({color:0xaedbea,roughness:.13,metalness:.24,transparent:true,
    opacity:.056,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  return {metal,deck,lit,pane,grain,plate}
}

// Project the metal grain after assembly. That lets us share the UV seams
// and cap centres of repeated parts, retaining the normals at hard edges.
function template(g){
  const {position,normal}=g.attributes,points=[],slots=[],seen=new Map()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const key=[x,y,z,normal.getX(i),normal.getY(i),normal.getZ(i)].map(n=>Math.round(n*1e6)).join()
    if(!seen.has(key)){
      seen.set(key,points.length/3)
      points.push(x,y,z)
    }
    slots.push(seen.get(key))
  }
  const indices=Array.from(g.index.array,i=>slots[i])
  g.dispose()
  return {points,indices}
}

// Merge the whole static building by finish. The few moving assemblies
// use this same set of templates and own only their final vertex buffers.
function workshop(T,paint){
  const templates=new Map(),colours=new Map()
  const cube=template(new T.BoxGeometry()),sphere=template(new T.SphereGeometry(1,12,8))
  const detail=template(new T.SphereGeometry(1,8,5)),globe=template(new T.SphereGeometry(1,24,16))
  const v=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion()
  const euler=new T.Euler(),matrix=new T.Matrix4()
  function build(parent,name,draw){
    const node=new T.Group()
    node.name=name
    parent.add(node)
    const batches=new Map()
    let frame=new T.Matrix4()
    function at(x,y,z,yaw,fn){
      const old=frame
      frame=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).premultiply(old)
      fn()
      frame=old
    }
    function batch(c){
      const m=c===glass?paint.pane:Array.isArray(c)?paint.lit:paint.metal
      if(!batches.has(m))batches.set(m,{xyz:[],rgb:[],faces:[]})
      // Compress linear paint colours, but retain the full radiance of lamps.
      if(!colours.has(c) && c!==glass)
        colours.set(c,Array.isArray(c)?c:new T.Color(c).toArray().map(v=>Math.round(65535*v)))
      return batches.get(m)
    }
    function stamp(c,shape,x,y,z,w,h,d){
      const {xyz,rgb,faces}=batch(c),base=xyz.length/3
      const {points,indices}=shape,rgb3=colours.get(c)
      matrix.makeRotationFromQuaternion(q).scale(v.set(w,h,d)).setPosition(x,y,z).premultiply(frame)
      for(let i=0;i<points.length;i+=3){
        v.fromArray(points,i).applyMatrix4(matrix)
        xyz.push(v.x,v.y,v.z)
        rgb.push(...rgb3)
      }
      for(const i of indices)faces.push(base+i)
    }
    function box(c,x,y,z,w,h,d,pitch=0,yaw=0,roll=0){
      q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
      stamp(c,cube,x,y,z,w,h,d)
    }
    function ball(c,x,y,z,rx,ry=rx,rz=rx){
      q.identity()
      const size=Math.max(rx,ry,rz)
      stamp(c,size<.1?detail:size>.9?globe:sphere,x,y,z,rx,ry,rz)
    }
    function span(c,shape,a,b,w,d){
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      const h=v.length()
      q.setFromUnitVectors(up,v.normalize())
      stamp(c,shape,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,h,d)
    }
    function beam(c,a,b,w,d=w){ span(c,cube,a,b,w,d) }
    function rod(c,a,b,r,end=r,n=8,open=false){
      const k=n+'/'+end/r+'/'+open
      if(!templates.has(k))templates.set(k,template(new T.CylinderGeometry(end/r,1,1,n,1,open)))
      span(c,templates.get(k),a,b,r,r)
    }
    // No end caps at internal joints or under the next section of a fitting.
    function tube(c,a,b,r,end=r,n=8){ rod(c,a,b,r,end,n,true) }
    function ring(c,x,y,z,r,t,pitch=0,yaw=0,roll=0){
      const k='ring/'+t/r
      if(!templates.has(k))templates.set(k,template(new T.TorusGeometry(1,t/r,5,36)))
      q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
      stamp(c,templates.get(k),x,y,z,r,r,r)
    }
    function quad(c,a,b,d,e){
      const {xyz,rgb,faces}=batch(c),i=xyz.length/3
      for(const p of [a,b,d,e]){
        v.fromArray(p).applyMatrix4(frame)
        xyz.push(v.x,v.y,v.z)
        if(c!==glass)rgb.push(...colours.get(c))
      }
      faces.push(i,i+1,i+2,i,i+2,i+3)
    }
    function text(c,word,x,y,z,h,max=Infinity){
      const width=word.length*8-2,u=Math.min(h/8,max/width)
      for(let i=0;i<word.length;i++){
        if(word[i]===' ')continue
        const left=x+(8*i-width/2)*u
        for(const path of alphabet[word[i]].split(' ')){
          for(let j=2;j<path.length;j+=2){
            const a=left+path[j-2]*u,b=y+(4-path[j-1])*u
            const dx=(path[j]-path[j-2])*u,dy=(path[j-1]-path[j+1])*u
            const length=Math.hypot(dx,dy)
            if(!length)continue
            const nx=dx*u/length,ny=dy*u/length
            const point=(t,s)=>[a+dx*t+nx*(t-.5)*.5-ny*s,b+dy*t+ny*(t-.5)*.5+nx*s,z]
            quad(c,point(0,-.46),point(1,-.46),point(1,.46),point(0,.46))
          }
        }
      }
    }
    draw({at,box,beam,ball,rod,tube,ring,quad,text})
    for(const [material,{xyz,rgb,faces}] of batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      if(rgb.length)g.setAttribute('color',material===paint.metal?
        new T.Uint16BufferAttribute(rgb,3,true):new T.Float32BufferAttribute(rgb,3))
      g.setIndex(faces)
      if(material!==paint.lit)g.computeVertexNormals()
      if(material===paint.metal){
        const n=g.attributes.normal,uv=new Float32Array(2*n.count)
        for(let i=0;i<n.count;i++){
          uv[2*i]=xyz[i*3+(abs(n.getX(i))>.7?2:0)]*.46
          uv[2*i+1]=xyz[i*3+(abs(n.getY(i))>.7?2:1)]*.46
        }
        g.setAttribute('uv',new T.BufferAttribute(uv,2))
      }
      const mesh=new T.Mesh(g,material)
      mesh.name=name+(material===paint.lit?' / lamps':material===paint.pane?' / glazing':' / fittings')
      node.add(mesh)
    }
    return node
  }
  function close(){
    templates.clear()
    colours.clear()
  }
  return {build,close}
}

// Leave a single unobstructed picture window opposite the scout's midships.
const bays=[-42,-52,-62,-74,-90.3,-93.7,-103,-114,-125]
const pools=[
  [0,-44,3,2], [4.8,-59.3,5,2.2], [7,-66,4,2], [3.2,-76,4,2],
  [8.6,-85,4,3], [-6.9,-92,2,3], [-5.7,-109,3.3,3], [9,-106,5,3],
  [13,-52,3,3], [13,-72,3,3], [13,-96,3,3], [13,-118,3,3],
]

// Bake occlusion below furniture, tungsten light pools and sunlight crossing
// the starboard roof lights. No shadow maps or per-stall light lists.
function floor(T,root,paint,colliders,port){
  const g=new T.PlaneGeometry(27,83,42,124)
  g.rotateX(-half).translate(5.5,0,-83.5)
  const {position,uv}=g.attributes,colors=new Float32Array(position.count*3)
  const paintRGB=[.081,.113,.143],tungsten=[.35,.21,.103],sunlight=[.32,.22,.125],sill=[.02,.079,.13]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    uv.setXY(i,(x+1.5)/3,(z+42)/3)
    let d2=3,light=0,bar=2
    for(const [l,b,r,t] of colliders){
      const dx=Math.max(l-x,x-r,0),dz=Math.max(b-z,z-t,0)
      d2=Math.min(d2,dx*dx+dz*dz)
    }
    for(const [cx,cz,w,h] of pools)light+=Math.exp(-(((x-cx)/w)**2+((z-cz)/h)**2))
    for(const frame of bays)bar=Math.min(bar,abs(z-10+.33*x-frame))
    const sun=Math.max(0,Math.min(1,bar*2-.2,(x+6.5)*2,(1.2-x)*2))
    const edge=Math.exp(-(((x+6.9)/1.6)**2))
    const tint=abs(x)<1.5 ? .59 : x>12 ? .77 : 1
    const ao=1-.72*Math.exp(-d2*2.65)
    for(let k=0;k<3;k++){
      colors[i*3+k]=ao*(paintRGB[k]*tint+light*tungsten[k]+sun*sunlight[k]+
        edge*sill[k]+Math.max(0,light-.35)*port.light[k]*.036)
    }
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  const mesh=new T.Mesh(g,paint.deck)
  mesh.name='Concourse / pressure deck'
  root.add(mesh)
}

function highlights(T,root,points){
  const map=texture(T,64,(i,j)=>{
    const x=(i-31.5)/32,y=(j-31.5)/32,d=Math.hypot(x,y)
    const rim=Math.max(0,1-d)
    return 255*(rim**5+.52*Math.exp(-abs(y)*32)*rim+.21*Math.exp(-abs(x)*34)*rim**2)
  })
  const g=new T.BufferGeometry(),c=new T.Float32BufferAttribute(new Float32Array(points.length*3),3)
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(a=>a.slice(0,3)),3))
  g.setAttribute('color',c.setUsage(T.DynamicDrawUsage))
  const material=new T.PointsMaterial({vertexColors:true,map,size:2.45,opacity:.59,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const mesh=new T.Points(g,material),eye=new T.Vector3(),ray=new T.Vector3()
  mesh.name='Sun glints and work lamps'
  root.add(mesh)
  const reflected=new T.Vector3(80,-48,55).normalize()
  function update(s,camera){
    if(s?.shore?.p)eye.fromArray(s.shore.p)
    else if(camera?.isCamera)root.worldToLocal(camera.getWorldPosition(eye))
    else eye.set(0,1.68,-48)
    for(let i=0;i<points.length;i++){
      const [x,y,z,rgb,specular]=points[i]
      // A fastener lights only where it reflects the sun into the eye.
      const cosine=specular?ray.set(x,y,z).sub(eye).normalize().negate().dot(reflected):0
      const strength=specular ? .02+2.7*Math.max(0,cosine)**112 : .24
      c.setXYZ(i,rgb[0]*strength,rgb[1]*strength,rgb[2]*strength)
    }
    c.needsUpdate=true
  }
  return {map,material,update}
}

function plaque(b,x,y,z,yaw,w,h,label,c=chalk){
  b.at(x,y,z,yaw,()=>{
    b.box(steel,0,0,0,w,h,.16)
    b.box(ink,0,0,.085,w-.08,h-.08,.025)
    b.text(c,label,0,0,.107,.6*h,w-.31)
  })
}

// Flush wayfinding strips run through the hall, with angled branches for
// the exchange, the dispatch board and the listening post at the far end.
function markings(b,p){
  function strip(c,x,z,u,v,w=.062){
    const k=w*.5/Math.hypot(u-x,v-z),dx=k*(v-z),dz=k*(x-u)
    b.quad(c,[x+dx,.012,z+dz],[u+dx,.012,v+dz],[u-dx,.012,v-dz],[x-dx,.012,z-dz])
  }
  const bone=[.47,.47,.38],paint=[.76,.39,.12]
  for(const side of [-1,1]){
    const x=side*1.44
    strip(bone,x,-43,x,-121)
    strip(paint,x*.905,-43,x*.905,-121,.032)
    for(let z=-45;z>-121;z-=3)strip(p.light,x,z,x,z-.31,.085)
  }
  for(let z=-46;z>-122;z-=6){
    for(const x of [-6.9,14.9]){
      strip(bone,x,z,x,z-4.8,.052)
      for(let i=0;i<4;i++)strip(paint,x-.15,z-i*.22,x+.15,z-i*.22-.14,.07)
    }
  }
  for(const [z,x] of [[-58.65,3.3],[-75.35,3.3],[-107.7,-4.8]]){
    const side=Math.sign(x)
    strip(p.light,side*1.44,z+1,side*2.44,z,.09)
    strip(p.light,side*2.44,z,x,z,.09)
    for(const sign of [-1,1])strip(p.light,x,z,x-side*.42,z+sign*.31,.09)
  }
  for(let z=-50;z>-119;z-=12){
    for(const side of [-1,1])strip(bone,0,z,side*.36,z+.31,.08)
  }
}

// Paired guild banners make the station identifiable from either end of
// the hall. Keep the tall silhouettes on the freight side of the aisle.
function banner(b,p,z){
  b.at(8.75,5.84,z,0,()=>{
    for(const side of [-1,1]){
      const x=side*1.04
      b.rod(bronze,[x,1.99,0],[x,2.96,0],.037)
      b.box(p.paint,side*1.23,0,0,.18,4.02,.092)
    }
    b.box(p.cloth,0,0,0,2.28,4.02,.078)
    for(const y of [-2,2])b.rod(brass,[-1.41,y,0],[1.41,y,0],.053)
    b.ring(chalk,0,.42,.079,.88,.035)
    const stroke=(x,y,u,v)=>b.beam(chalk,[x,y,.08],[u,v,.08],.065,.027)
    if(p===ports.orbit){
      stroke(-.72,-.07,-.19,.58)
      stroke(-.19,.58,.27,.07)
      stroke(.11,.24,.39,.49)
      stroke(.39,.49,.74,-.06)
      b.ball(p.light,.26,.89,.08,.172,.172,.043)
    }else if(p===ports.jovian){
      for(const y of [.08,.41,.74]){
        stroke(-.68,y-.05,-.22,y+.104)
        stroke(-.22,y+.104,.22,y-.104)
        stroke(.22,y-.104,.68,y+.05)
      }
    }else if(p===ports.earth){
      for(const s of [-1,1]){
        stroke(0,-.46,.36*s,.42)
        stroke(.36*s,.42,0,1.3)
        stroke(-.8,.42+.33*s,.8,.42+.33*s)
      }
      stroke(-.88,.42,.88,.42)
    }else{
      for(let i=-2;i<=2;i++)b.ball(p.light,i*.27,.42+sin(i*1.86)*.33,.08,.082)
    }
    b.text(chalk,p.code,0,-.98,.07,.48)
    b.text(p.light,p.name,0,-1.61,.07,.19,2.03)
    b.at(0,0,0,pi,()=>{
      b.text(chalk,p.code,0,.56,.062,.61)
      b.text(p.light,p.suffix,0,-.24,.062,.22,2.03)
      for(let i=-2;i<=2;i++)b.box(brass,.33*i,-1.38,.06,.106,.54,.029,0,0,-.32)
    })
  })
}

function shell(b,p,lights,rng){
  // A folded glazed roof on exposed transverse frames, carried entirely by
  // the gallery sill and the two-storey service arcade opposite it.
  const section=[[-7.98,.16],[-8.46,5.42],[-4.4,9.1],[6.8,9.1],[16.4,7.45],[18.85,7.45]]
  b.box(recess,5.5,-.41,-83.5,27,.8,83)
  b.box(steel,-7.98,.13,-83.5,.37,.35,83)
  b.box(bronze,-7.72,.86,-83.5,.073,.081,83)
  b.box(blue,-7.74,.17,-83.5,.038,.032,82.8)
  b.box(recess,18.85,3.8,-83.5,.42,7.6,83)
  b.box(steel,16.93,3.98,-83.5,3.9,.26,83)
  for(const y of [4.42,5.12])b.box(pewter,15.12,y,-83.5,.068,.07,83)
  for(let i=0;i<45;i++)b.box(steel,15.13,4.6,-43-1.84*i,.065,1.08,.067)
  // The freight sled runs under the amber rail, above head height.
  for(const x of [11.8,12.4]){
    b.box(steel,x,7.04,-83.5,.12,.54,82.8)
    b.box(pewter,x,6.79,-83.5,.35,.09,82.8)
  }
  for(let i=1;i<section.length;i++){
    const [x,y]=section[i]
    b.box(steel,x,y,-83.5,.31,.31,83.2)
    if(i===1 || i===3)b.box(pewter,x+.15,y-.17,-83.5,.08,.09,83)
  }
  for(const z of bays){
    for(let i=0;i<section.length-1;i++){
      const [x,y]=section[i],[u,v]=section[i+1]
      b.beam(steel,[x,y,z],[u,v,z],.28,.4)
      if(i>0)b.beam(enamel,[x,y-.25,z],[u,v-.25,z],.155,.46)
      b.box(bronze,u,v,z,.52,.53,.52)
    }
    b.beam(steel,[-8.13,4.16,z],[-3.38,8.86,z],.21,.42)
    b.beam(steel,[13.95,7.55,z],[17.99,4.26,z],.34,.48)
    b.beam(pewter,[-7.73,.1,z],[-7.73,.87,z],.064)
    b.box(p.paint,-7.98,.36,z,.55,.77,.53)
    b.box(steel,17.87,3.77,z,.66,7.48,.64)
    b.box(p.paint,17.48,1.52,z,.18,3,.48)
    for(const x of [-2.8,5.3,12.1]){
      const y=x===12.1?7.36:8.23
      for(const k of [-1,1])b.box(steel,x+k*.9,y+.37,z,.074,.7,.085)
      b.box(ink,x,y,z,2.4,.21,.44)
      b.box(x===5.3?warm:blue,x,y-.12,z,2.18,.052,.22)
    }
    for(const y of [3.8,4.8])lights.push([-8.12,y,z,warm,true])
  }
  for(let i=1;i<bays.length;i++){
    const a=bays[i-1],d=bays[i],z=(a+d)/2,w=a-d
    for(let k=0;k<4;k++){
      const [x,y]=section[k],[u,v]=section[k+1]
      b.quad(glass,[x,y,a],[u,v,a],[u,v,d],[x,y,d])
    }
    b.box(recess,17.62,7.43,z,2.48,.22,w)
    if(w<4)continue
    // Small engraved dashes at the sight rail, well below the panorama.
    for(let j=0;j<9;j++)b.box(j===4?chalk:pewter,-8.01,.56,z+(j-4)*.19,.025,j===4 ? .15 : .063,.022)
    b.at(18.37,0,z,-half,()=>{
      b.box(steel,0,1.91,0,w-.6,3.82,.45)
      b.box(ink,0,1.66,.255,w-1.22,3.32,.17)
      for(let k=0;k<8;k++)b.box(k===1?p.paint:steel,0,.22+.4*k,.36,w-1.58,.365,.065)
      b.box(recess,0,1.65,.43,.14,3.26,.14)
      b.box(warm,0,3.46,.49,w-2.08,.087,.13)
      b.text(chalk,'0'+i,1.49,1.95,.42,.95)
      for(const sign of [-1,1]){
        const x=sign*(w/2-.74)
        b.box(enamel,x,1.75,.39,.24,3.48,.22)
        for(let j=0;j<6;j++)b.box(p.paint,x,.19+j*.24,.51,.23,.115,.04,0,0,.38)
      }
      // Inhabited upper windows with uneven blinds and mullions.
      b.box(ink,0,5.77,-.04,w-.94,2.55,.37)
      const count=Math.floor(w/1.35)
      for(let j=0;j<count;j++){
        const x=(j-(count-1)/2)*(w-1.1)/count
        const bright=rng()
        const colour=bright<.26?recess:bright<.55?[.26,.44,.53]:[.92,.59,.33]
        b.box(colour,x,5.79,.17,(w-1.4)/count-.075,1.68,.08)
        b.box(steel,x,6.51,.23,(w-1.4)/count,.17+rng()*.79,.09)
      }
      b.box(pewter,0,5.42,.25,w-.95,.07,.09)
    })
    for(let k=0;k<2;k++)b.box(k?brass:steel,15.11,3.72+k*.12,z,.17,.11,w-.07)
    for(let j=1;j<4;j++)b.box(steel,1.2,9.08,d+w*j/4,11.2,.063,.065)
  }
  b.box(steel,5.5,4.54,-42.02,27,9.1,.31)
  b.at(0,0,-42.21,pi,()=>{
    b.box(ink,0,1.82,0,4.22,3.65,.14)
    for(const sign of [-1,1]){
      b.box(pewter,sign*.72,1.37,.1,1.41,2.73,.09)
      b.box(steel,sign*.75,.57,.16,1.15,.91,.054)
      b.box(recess,sign*.75,1.91,.16,1.05,.29,.05)
      b.box(amber,sign*1.56,1.39,.11,.075,2.75,.11)
    }
    b.text(chalk,'LIFT  /  SC-07',0,3.15,.112,.33,3.75)
    b.box(blue,1.89,1.24,.11,.19,.38,.08)
    b.text(p.light,p.code,-9,4.56,.02,3.2)
  })
  b.box(steel,5.5,.25,-125,27,.5,.42)
  b.quad(glass,[-8,.25,-125],[18.76,.25,-125],[18.76,8.9,-125],[-8,8.9,-125])
  for(const x of [-4.4,6.8,15])b.box(steel,x,4.49,-125,.24,9,.28)
  for(const x of [-2.7,5.1])b.rod(pewter,[x,6.1,-124.5],[x,8.8,-124.5],.055)
  plaque(b,1.2,5.71,-124.5,0,11.9,1.36,p.name+' '+p.suffix,p.light)
  plaque(b,14.92,3.65,-69,-half,8.75,.99,p.cargo+' / 04',chalk)
  for(const z of [-74,-103])banner(b,p,z)
}

function gangway(b,p){
  // A low identification rail marks the best full-length view through the
  // centre pane. Keep the lettering below the ship even for a short observer.
  plaque(b,-7.65,.528,-84.18,half,3.08,.47,'SC-07  INTREPID',chalk)
  for(const side of [-1,1]){
    b.box(bronze,-7.7,.458,-84.18+side*1.28,.12,.798,.086)
    b.box(p.light,-5.83,.009,-84.18+side*1.78,3.22,.012,.04)
    b.box(p.light,-4.24,.009,-84.18+side*1.51,.04,.012,.58)
  }
  // A sealed, non-walkable boarding sleeve. Its final bell sits on the
  // sloping starboard hull at station 34.08, centred 1.25 m above the deck.
  b.at(-7.84,0,-92,half,()=>{
    b.box(steel,0,1.93,-.17,3.58,3.87,.56)
    b.box(ink,0,1.46,.14,2.81,2.93,.16)
    for(const side of [-1,1]){
      b.box(pewter,side*.608,1.33,.235,1.18,2.66,.07)
      b.box(p.paint,side*.608,.72,.28,1.17,.23,.035)
      b.box(red,side*1.31,1.72,.242,.052,1.17,.062)
    }
    b.text(chalk,'SC-07',0,3.37,.156,.42)
    b.box(ink,0,1.66,.3,1.82,.38,.08)
    b.text(amber,'SEALED',0,1.66,.353,.19)
  })
  const end=-39.82,start=-8.08,x=(start+end)/2,w=start-end
  b.box(steel,x,-.18,-92,w,.4,2.42)
  b.box(enamel,x,2.61,-92,w,.19,2.42)
  for(const side of [-1,1]){
    const z=-92+side*1.14
    b.quad(glass,[start,0,z],[end,0,z],[end,2.56,z],[start,2.56,z])
    b.box(brass,x,.93,z,w,.08,.09)
    b.box(ink,x,2.35,z,w,.22,.21)
    b.box(blue,x,2.22,z,w,.053,.07)
    for(let i=0;i<=10;i++){
      const u=start-i*w/10
      b.box(steel,u,1.26,z,.14,2.84,.15)
      b.box(p.paint,u,-.11,z,.74,.56,.34)
      if(i%2===0)b.box(amber,u,2.81,z,.19,.21,.2)
    }
  }
  // The contact face is tilted with the hatch normal, not the ship axes.
  const tilt=half+.18725
  b.rod(ink,[-39.78,1.25,-92],[-40.96,1.25,-92],1.71,1.19,16)
  for(let i=0;i<5;i++)b.ring(i===4?brass:steel,-39.88-i*.27,1.25,-92,1.63-i*.122,.084,0,i===4?tilt:half)
  b.ring(rubber,-41.10,1.25,-92,1.02,.104,0,tilt)
}

function casework(b,c,x,y,z,w,h,d){
  b.box(c,x,y,z,w,h,d)
  b.box(steel,x,y+.34*h,z,w+.016,.07*h,d+.016)
  for(const side of [-1,1])b.box(rubber,x+side*.33*w,y,z,.067*w,h+.011,d+.024)
  b.box(enamel,x,y+.044*h,z+.5*d+.008,w*.28,.22*h,.027)
  b.box(ink,x,y+.044*h,z+.5*d+.024,w*.193,.071*h,.012)
}

function bottle(b,c,x,y,z,r,h){
  b.tube(c,[x,y,z],[x,y+.8*h,z],r,r,6)
  b.tube(c,[x,y+.8*h,z],[x,y+.91*h,z],r,r*.49,6)
  b.rod(steel,[x,y+.91*h,z],[x,y+h,z],r*.49,r*.49,6)
  b.tube(enamel,[x,y+.58*h,z],[x,y+.68*h,z],r*1.03,r*1.03,6)
}

function booth(b,p,market,rng,block){
  const x=market?6.04:8.6,z=market?-60.58:-86.35,w=market?8.82:6.7
  block(x,z-1.92,w+.1,5.17)
  b.at(x,0,z,0,()=>{
    b.box(recess,0,1.9,-4.24,w,3.8,.33)
    b.box(p.paint,0,1.55,-4.025,w-.22,2.7,.13)
    // Reverse wayfinding for the walk back from the telescope.
    plaque(b,0,2.83,-4.47,pi,w-.63,.88,market?'^ LIFT  22 M':'^ EXCHANGE  32 M',p.light)
    for(const side of [-1,1]){
      const u=side*(w*.5-.105)
      b.box(steel,u,1.9,-4.43,.162,3.8,.086)
      b.box(ink,u*.47,1.19,-4.42,w*.41,1.34,.063)
      for(let i=0;i<6;i++)b.box(steel,u*.47,.69+.19*i,-4.47,w*.39,.088,.09,.29)
      b.box(ink,u,1.69,.04,.2,3.38,.26)
      b.box(pewter,u,1.34,.18,.136,2.62,.055)
      b.box(p.light,u,2.35,.224,.095,.59,.035)
      b.box(steel,u,.47,-1.95,.16,.94,4.18)
      b.beam(brass,[u,2.51,0],[u,3.06,1.19],.096)
      b.beam(steel,[u,3.08,1.27],[u,3.8,-4.31],.12)
      b.box(steel,u,1.95,-4.05,.17,3.9,.34)
    }
    // Scalloped cloth shades, a rolled leading edge and brass stays.
    for(let i=0;i<12;i++){
      const u=(i-5.5)*w/12,c=i%3?market?p.cloth:wood:enamel
      b.box(c,u,3.51,-1.47,w/12-.008,.08,5.67,.126)
      b.box(c,u,3.036,1.32,w/12-.011,.26,.061)
    }
    b.rod(brass,[-w*.51,3.17,1.365],[w*.51,3.17,1.365],.066)
    b.box(warm,0,2.94,.05,w-.5,.073,.19)
    b.box(ink,0,3.22,1.5,w-.18,.92,.2)
    b.text(chalk,market?'EXCHANGE':p.bar,0,3.21,1.618,.57,w-.84)
    if(market){
      b.box(p.paint,0,3.96,1.42,w-.18,.64,.174)
      b.text(chalk,p.name,0,3.96,1.532,.36,w-.52)
      for(const side of [-1,1])for(let i=0;i<3;i++)
        b.box(p.light,side*(w/2-.47-i*.22),3.22,1.625,.112,.49,.034,0,0,-.31)
    }
    b.box(steel,0,.51,0,w-.21,1.02,1.13)
    b.box(market?enamel:wood,0,1.045,0,w+.036,.108,1.32)
    b.rod(bronze,[-w/2,.985,.67],[w/2,.985,.67],.041)
    b.box(p.light,0,.91,.585,w-.39,.034,.048)
    for(let i=0;i<6;i++){
      const u=(i-2.5)*(w-.42)/6
      b.box(market?p.paint:wood,u,.52,.577,(w-.66)/6,.68,.066)
      b.box(recess,u,.737,.622,.38,.075,.051)
      b.box(pewter,u,.742,.66,.305,.038,.041)
    }
    // Stock on separate racks, visible behind the trader from the queue.
    for(let j=0;j<3;j++){
      const y=.73+j*.79
      b.box(steel,0,y,-3.69,w-.24,.094,.91)
      b.box(warm,0,y-.062,-3.4,w-.44,.035,.075)
      for(let i=0;i<9;i++){
        const u=(i-4)*(w-.46)/9
        const c=[pewter,brass,p.paint,enamel,p.cloth][Math.floor(rng()*5)]
        if(market && (i+j)%3)casework(b,c,u,y+.3,-3.73,.74,.49,.68)
        else for(const side of [-1,1])bottle(b,c,u+side*.16,y+.05,-3.64,.125,.38+rng()*.23)
      }
    }
    if(!market){
      for(let i=0;i<5;i++)bottle(b,i%2?p.paint:brass,-2.4+i*.29,1.1,.1,.101,.42)
      for(const u of [.73,1.47,2.21]){
        b.rod(pewter,[u,1.08,-.2],[u,1.52,-.2],.061)
        b.rod(brass,[u,1.52,-.2],[u,1.52,.12],.061)
        b.rod(enamel,[u,1.1,.12],[u,1.29,.12],.087)
      }
      return
    }
    // A survey cell on its charger beside the order terminal.
    const cell=-3.34
    b.rod(ink,[cell,1.1,0],[cell,1.22,0],.36,.32,16)
    b.rod(blue,[cell,1.22,0],[cell,1.69,0],.163,.163,16)
    for(const y of [1.27,1.69])b.rod(brass,[cell,y-.05,0],[cell,y+.05,0],.224,.215,16)
    for(const side of [-1,1])b.box(pewter,cell+side*.197,1.46,0,.046,.4,.073)
    b.box(ink,cell,.55,.66,1.34,.42,.073)
    b.text(chalk,'SURVEY CELL',cell,.55,.709,.1)
    b.box(steel,-.86,1.24,.22,.82,.26,.54)
    b.box(ink,-.86,1.54,.085,.79,.54,.16)
    b.box(recess,-.86,1.54,.174,.71,.47,.044)
    b.text(blue,'TRADE',-.86,1.62,.208,.094)
    for(let i=0;i<5;i++)b.box(i<4?blue:amber,-1.1+i*.118,1.43,.206,.069,.039,.018)
    for(let i=0;i<8;i++)b.box(i===7?p.paint:pewter,-1.16+i*.087,1.382,.361,.07,.024,.112)
    for(const u of [.32,1.41,2.5])casework(b,u<1?p.paint:wood,u,1.316,-.02,.96,.43,.8)
    for(const [u,c] of [[.32,brass],[1.41,pewter],[2.5,p.paint]]){
      for(let i=0;i<4;i++)b.rod(c,[u-.32+i*.21,1.529,-.28],[u-.32+i*.21,1.529,.28],.091)
    }
  })
}

function board(b,p,block){
  block(4.59,-76.55,5.98,1.04)
  b.at(4.59,0,-76.55,0,()=>{
    for(const x of [-2.78,2.78]){
      b.box(steel,x,1.59,0,.18,3.18,.36)
      b.box(recess,x,.09,0,.43,.18,1.02)
      b.box(brass,x,1.92,.22,.093,1.46,.11)
    }
    b.box(ink,0,1.84,0,5.47,2.53,.34)
    b.box(p.paint,0,2.77,.19,5.3,.53,.066)
    b.text(chalk,'PORT NOTICES',0,2.77,.235,.308)
    const next=p===ports.jovian?'CALDERA':'PELAGOS'
    const routes=[['SC-07','DOCKED'],['VESPER','05.10'],['NACRE','LATE'],[next,'07.35']]
    for(let i=0;i<routes.length;i++){
      const y=2.22-i*.406,[ship,status]=routes[i]
      b.box(recess,-.91,y,.182,3.47,.366,.046)
      b.text(chalk,ship,-1.63,y,.221,.183)
      b.text(i===2?amber:blue,status,.11,y,.22,.169)
      b.box(i===2?red:blue,-2.462,y,.218,.067,.117,.03)
    }
    b.box(wood,1.73,1.63,.21,1.65,1.7,.079)
    for(let i=0;i<6;i++){
      const x=1.38+(i%2)*.68,y=2.14-Math.floor(i/2)*.512
      b.box(i%3?enamel:brass,x,y,.266,.537,.461,.022,0,0,i%2 ? .07 : -.045)
      b.box(p.paint,x,y+.127,.286,.325,.053,.009)
      for(let j=0;j<3;j++)b.box(steel,x,y+.023-j*.058,.288,.33-j*.048,.017,.009)
    }
    b.box(warm,0,3.089,.32,5.43,.071,.36)
    plaque(b,0,2.46,-.237,pi,5.34,.79,'^  LIFT  /  EXCHANGE',p.light)
    b.at(0,0,-.181,pi,()=>b.text(chalk,p.code,0,1.34,.016,.58))
  })
}

// Local +Z is forward. The stance sets the hip height and the reach of the hands.
function traveller(b,coat,pose,helmet=false,skin=0xb27050){
  const seated=pose==='sit',hips=seated ? .56 : .925
  for(const side of [-1,1]){
    const x=side*.104,knee=[x,.484,seated ? .393 : side*.075+.054]
    const foot=[x*1.26,.12,seated ? .48 : side*.096]
    b.rod(recess,[x,hips,0],knee,.099,.073)
    b.rod(steel,knee,foot,.079,.061)
    b.box(rubber,foot[0],.072,foot[2]+.035,.146,.142,.243)
    const shoulder=[side*.202,hips+.435,0]
    const elbow=[side*.247,hips+.173,pose==='read' ? .15 : .044]
    const hand=pose==='read'?[side*.141,hips+.326,.334]:
      pose==='sell'||pose==='clerk'?[side*.24,hips+.228,.343]:seated?[side*.165,hips+.033,.28]:
        [side*.266,hips-.039,.13]
    b.rod(coat,shoulder,elbow,.087,.063)
    b.rod(coat,elbow,hand,.071,.047)
    b.ball(rubber,...hand,.055,.068,.061)
    b.tube(enamel,[side*.218,hips+.349,.013],[side*.225,hips+.307,.024],.087)
  }
  b.rod(coat,[0,hips-.06,0],[0,hips+.472,0],.163,.207,10)
  b.rod(rubber,[0,hips+.015,0],[0,hips+.088,0],.183)
  b.box(steel,0,hips+.302,-.172,.27,.343,.117)
  b.box(enamel,-.075,hips+.357,.19,.129,.042,.025)
  b.rod(ink,[0,hips+.45,0],[0,hips+.595,0],.106)
  if(pose==='read')b.box(ink,0,hips+.343,.333,.297,.197,.034,-.5)
  if(pose!=='clerk')b.at(0,hips+.55,0,0,()=>portrait(b,coat,helmet,skin))
}

function portrait(b,coat,helmet,skin){
  if(helmet){
    b.ball(enamel,0,.15,0,.155,.182,.168)
    b.ball(ink,0,.159,.077,.15,.102,.126)
    b.box(blue,0,.186,.192,.103,.011,.009)
  }else{
    b.ball(skin,0,.153,.022,.118,.15,.123)
    b.ball(rubber,0,.242,-.008,.13,.083,.139)
    b.ball(coat,0,.25,.09,.135,.019,.13)
    b.box(skin,0,.142,.144,.037,.049,.034)
    b.box(0x4b2e23,0,.093,.132,.052,.008,.008)
    for(const side of [-1,1]){
      b.box(ink,side*.044,.175,.136,.029,.011,.008)
      b.rod(steel,[side*.114,.159,0],[side*.136,.159,0],.046)
    }
    b.rod(steel,[.128,.15,0],[.071,.099,.134],.006)
    b.ball(ink,.071,.099,.134,.015,.012,.013)
  }
}

function planter(b,rng,x,z,block){
  block(x,z,1.04,1.04)
  b.rod(steel,[x,0,z],[x,.68,z],.38,.51,12)
  b.rod(brass,[x,.63,z],[x,.71,z],.52,.52,12)
  b.rod(rubber,[x,.701,z],[x,.726,z],.45,.45,12)
  for(let i=0;i<12;i++){
    const a=i*2.4,d=.28+.39*rng(),y=.84+rng()*.76
    const stem=[x+cos(a)*d*.55,y,z+sin(a)*d*.55]
    b.tube(leaf,[x+cos(a)*.12,.71,z+sin(a)*.12],stem,.04,.092,5)
    b.rod(i%3?leaf:0x8aa452,stem,[x+cos(a)*d,y+.24-d*.44,z+sin(a)*d],.092,0,5)
  }
}

function bench(b,x,z,yaw,block){
  block(x-.07,z,1.12,3.33)
  b.at(x,0,z,yaw,()=>{
    for(const k of [-1,1]){
      b.box(steel,1.28*k,.23,0,.135,.46,.64)
      b.box(steel,1.28*k,.65,-.278,.124,.7,.118)
    }
    for(let i=0;i<4;i++)b.box(wood,0,.438,i*.154-.232,3.25,.058,.14)
    for(let i=0;i<3;i++)b.box(wood,0,.61+i*.178,-.314,3.25,.161,.064)
    b.box(warm,0,.324,0,2.32,.05,.32)
  })
}

function pallet(b,p,x,z,block,tall){
  block(x,z,2.56,1.65)
  b.at(x,0,z,0,()=>{
    for(const side of [-1,1])for(const k of [-1,1]){
      const u=side*.934,v=.61*k
      b.rod(rubber,[u-.084,.145,v],[u+.084,.145,v],.143)
      b.rod(steel,[u-.097,.145,v],[u+.097,.145,v],.076)
    }
    b.box(pewter,0,.304,0,2.55,.16,1.6)
    b.box(bronze,0,.303,.814,2.53,.11,.05)
    casework(b,p.paint,0,.844,0,2.41,.89,1.45)
    if(tall)for(let i=0;i<2;i++)casework(b,i?pewter:wood,i*1.14-.57,1.721,0,1.06,.818,1.26)
  })
}

function bazaar(b,p,rng,block,lights){
  booth(b,p,true,rng,block)
  booth(b,p,false,rng,block)
  board(b,p,block)
  b.at(4.43,0,-61.47,-.28,()=>traveller(b,p.paint,'clerk'))
  const quiet=p===ports.deep
  const person=(x,z,yaw,c,pose,helmet)=>{
    block(x,z,.78,.81)
    b.at(x,0,z,yaw,()=>traveller(b,c,pose,helmet))
  }
  for(const x of [7.1,8.6,10.1]){
    block(x,-84.8,.94,1.17)
    b.rod(pewter,[x,.06,-84.8],[x,.69,-84.8],.061)
    b.rod(steel,[x,0,-84.8],[x,.078,-84.8],.293,.24)
    b.rod(p.cloth,[x,.68,-84.8],[x,.783,-84.8],.251,.259,12)
    b.ring(pewter,x,.29,-84.8,.449,.023,half)
  }
  b.at(8.62,0,-87.28,0,()=>traveller(b,wood,'sell',false,0x75452f))
  for(const [x,z,stack] of [[13.5,-52,true],[13.5,-54,false],[12.86,-93.5,true],
    [4.94,-100.8,true],[7.67,-100.8,false],[12.86,-112.9,true]])pallet(b,p,x,z,block,stack)
  for(const [x,z] of [[-3.95,-57.15],[-3.95,-119.1],[4.35,-90.55],[6.55,-115]])bench(b,x,z,-half,block)
  for(const [x,z] of [[-4,-54.5],[4.35,-93.1],[-4,-116.6],[6.55,-112.58]])planter(b,rng,x,z,block)
  if(p===ports.earth)for(let i=0;i<6;i++)planter(b,rng,11.74+i%2*1.35,-63.8-1.4*Math.floor(i/2),block)
  if(!quiet){
    person(7.61,-58.84,pi+.21,0x294967,'read',true)
    person(11.67,-72.19,.87,p.paint,'idle',false)
    person(12.81,-71.43,-2.14,enamel,'read',true)
    person(9.87,-105.1,-.64,brass,'read',true)
    b.at(-3.95,0,-57.67,-half,()=>traveller(b,p.paint,'sit',false,0xd09469))
    b.at(16.11,4.11,-79,-half,()=>traveller(b,brass,'idle',false))
    b.at(7.1,.285,-84.8,pi,()=>traveller(b,pewter,'sit',false))
  }
  person(-6.91,-68.77,-half,enamel,'idle',true)
  for(const [x,z,w] of [[6,-60.5,7],[8.6,-86.5,5],[4.59,-76.12,4.4]]){
    for(const side of [-1,1])lights.push([x+side*w*.42,2.86,z,warm])
  }
}

const scope=[-6.09,1.866,-109.11]
const sight=t=>[scope[0]-.79*t,scope[1]+.329*t,scope[2]-.516*t]
function telescope(b,p,block){
  const [x,,z]=scope
  block(x,z,2.17,2.1)
  b.rod(steel,[x,0,z],[x,.09,z],1.03,.98,32)
  b.ring(brass,x,.097,z,.91,.032,half)
  for(let i=0;i<24;i++){
    const a=i*turn/24
    b.box(i%6?enamel:blue,x+.812*sin(a),.099,z+.812*cos(a),.028,.019,i%6 ? .092 : .18,0,a)
  }
  for(let i=0;i<3;i++){
    const a=i*turn/3
    b.rod(pewter,[x+.69*cos(a),.11,z+.69*sin(a)],[x,1.32,z],.045,.087)
  }
  b.rod(ink,[x,1.15,z],[x,1.42,z],.218,.241,16)
  b.rod(brass,[x,1.34,z],[x,1.86,z],.095)
  b.rod(steel,sight(-.98),sight(-.41),.082,.144,16)
  b.rod(enamel,sight(-.44),sight(1.07),.18,.267,16)
  b.rod(ink,sight(1.07),sight(1.5),.292,.314,16)
  b.rod(blue,sight(1.505),sight(1.515),.255,.255,16)
  for(const t of [-.91,-.48,.05,.71,1.05,1.4]){
    const r=t<-.5 ? .112 : t<0 ? .195 : t<.6 ? .226 : t<1 ? .267 : .319
    b.rod(bronze,sight(t),sight(t+.066),r,r,16)
  }
  b.at(x,0,z,.993,()=>{
    b.box(steel,0,1.02,.421,.89,.398,.11)
    b.box(ink,0,1.02,.489,.86,.366,.045)
    b.text(chalk,'SIGNAL',0,1.087,.519,.093)
    for(let i=-2;i<=2;i++)b.box(pewter,i*.133,.967,.519,.024,.071,.017)
  })
  for(const u of [-3.72,1.48])b.rod(pewter,[u,3.81,-99],[u,9.1,-99],.03)
  plaque(b,-1.12,3.54,-99,0,5.94,.84,'< SIGNAL SCOPE',p.light)
  plaque(b,-1.12,3.54,-99.19,pi,5.94,.84,'^ LIFT  56 M',chalk)
}

// The planets in the hanging brass armillary are physical models. The
// little moons travel on eccentric hoops with the whole mechanism turning.
function armillary(b,p){
  b.ball(p.globe,0,0,0,.957)
  b.rod(brass,[0,-1.18,0],[0,1.26,0],.067)
  b.ring(brass,0,0,0,1.15,.047)
  b.ring(pewter,0,0,0,1.71,.031,1.19)
  b.ring(p.light,0,0,0,1.96,.016,-.93)
  b.ball(enamel,1.71,0,0,.153)
  b.ball(p.light,-1.96,0,0,.094)
  if(p===ports.orbit){
    for(let i=0;i<16;i++){
      const a=i*turn/16
      b.box(i%4?brass:p.light,1.27*cos(a),1.27*sin(a),0,.193,.058,.066,0,0,a)
    }
    b.ring(p.light,0,0,0,.967,.038,.46)
  }else if(p===ports.jovian){
    for(let i=-2;i<=2;i++)b.ring(i%2?enamel:p.band,0,i*.243,0,Math.sqrt(.91-(i*.243)**2),.074,half)
    b.ring(brass,0,0,0,1.49,.11,1.19)
  }else if(p===ports.earth){
    for(let i=0;i<4;i++)b.ring(p.band,0,0,0,.965,.018,0,i*pi*.25)
    for(const y of [-.6,0,.6])b.ring(enamel,0,y,0,Math.sqrt(.93-y*y),.022,half)
  }else{
    for(let i=0;i<5;i++)b.ball(p.light,0,.34*(i-2),.97,.061)
    b.ring(p.band,0,0,0,1.43,.047,-.93)
  }
}

function carrier(b,p){
  b.box(steel,0,-.064,0,1.29,.245,2.32)
  b.box(p.paint,0,-.29,0,.49,.28,1.68)
  casework(b,enamel,0,-1.32,0,1.54,1.25,2.15)
  for(const side of [-1,1]){
    for(const k of [-1,1])b.beam(bronze,[side*.53,-.13,k*.91],[side*.827,-2.08,k*1.14],.089)
    b.box(ink,side*.84,-2,0,.18,.176,2.47)
    b.box(amber,side*.948,-1.96,0,.044,.059,2.36)
  }
  b.box(steel,0,-2.06,0,1.87,.157,2.53)
  b.box(warm,0,-2.16,0,.73,.067,.84)
}

function harbour(b,p,rng){
  // Keep the entire projected hull clear. The neighbouring berths sit
  // well beyond Intrepid, with the service truss below her keel.
  for(const [x,y,z,yaw] of [[-144,14,-22,half],[-144,-7,-172,half],[33,13,-202,-.24]]){
    b.at(x,y,z,yaw,()=>{
      b.rod(steel,[0,-45,0],[0,24,0],1.74,.88)
      b.rod(enamel,[0,-4,0],[0,3,0],6.3,5.4,12)
      b.rod(p.paint,[0,-3.3,0],[0,-.7,0],6.43,6.22,12)
      b.rod(pewter,[0,12,0],[0,19,0],1.92,1.4,12)
      b.ring(bronze,0,-1,0,7.1,.28,half)
      b.ball(red,0,24.14,0,.28)
      for(let j=0;j<24;j++){
        const a=j*turn/24
        b.box(rng()<.31?ink:warm,5.7*sin(a),1.59,5.7*cos(a),1.03,.38,.28,0,a)
      }
      for(const s of [-1,1]){
        b.beam(pewter,[0,7,0],[s*26,7,0],.66)
        b.rod(steel,[0,-6,0],[s*19,7,0],.29)
        for(let i=0;i<4;i++){
          const u=s*(5.9+i*5.14)
          b.box(0x223c5e,u,7,-.51,4.86,12.2,.22,-.27)
          for(const v of [-1,1])b.box(pewter,u+v*2.44,7,-.51,.072,12.25,.27,-.27)
        }
      }
    })
  }
  for(const y of [-29,-35])b.box(steel,-144,y,-97,1.3,1.22,150)
  for(let i=0;i<15;i++){
    const z=-22-10*i
    b.beam(pewter,[-144,-29,z],[-144,-35,z-5],.68)
    b.beam(pewter,[-144,-35,z-5],[-144,-29,z-10],.68)
    b.box(amber,-143.14,-29,z,.47,.52,1.1)
  }
  // The five-tap beacon is precisely on the telescope's optical axis.
  const [x,y,z]=sight(128)
  b.rod(pewter,[x,y-10,z],[x,y,z],.37,.16)
  b.rod(steel,[x,y-5,z],[x,y-1.7,z],1.55,.82)
  for(const side of [-1,1])b.box(0x394969,x,y-4,z+side*4.5,.32,2.49,6)
}

export function createConcourse(T,group,place,seed=7){
  const p=Object.hasOwn(ports,place)?ports[place]:ports.orbit,rng=seedRandom(seed^0x47cab)
  const root=new T.Group(),paint=finishes(T),kit=workshop(T,paint),lights=[]
  root.name=p.name+' / '+p.suffix
  group.add(root)
  const sites=[
    {id:'exchange',name:'Market exchange',p:[2.51,1.24,-58.64],range:3},
    {id:'notice',name:'Port notices',p:[2.56,1.53,-75.35],range:3},
    {id:'scope',name:'Signal telescope',p:[-4.56,1.51,-107.85],range:3},
  ]
  const colliders=[
    [-8.8,-126,-7.63,-41],[17.35,-126,19.5,-41],
    [-8.8,-126,19.5,-124.71],[-8.8,-42.41,19.5,-41],
    [-7.95,-93.8,-7.42,-90.2],
  ]
  function block(x,z,w,d){ colliders.push([x-w/2,z-d/2,x+w/2,z+d/2]) }
  kit.build(root,'Trading hall',b=>{
    shell(b,p,lights,rng)
    markings(b,p)
    gangway(b,p)
    bazaar(b,p,rng,block,lights)
    telescope(b,p,block)
    harbour(b,p,rng)
    b.rod(brass,[-.64,6.69,-64],[-.64,9.1,-64],.047)
    b.box(steel,-.64,9.045,-64,.32,.27,5.22)
  })
  floor(T,root,paint,colliders,p)
  const planets=kit.build(root,'Armillary',b=>armillary(b,p))
  planets.position.set(-.64,5.53,-64)
  const freight=kit.build(root,'Overhead freight',b=>carrier(b,p))
  const merchant=kit.build(root,'Exchange clerk',b=>portrait(b,p.paint,false,0xbd7958))
  merchant.position.set(4.43,1.475,-61.47)
  const signal=kit.build(root,'Five taps',b=>{
    b.ball(blue,...sight(128),.72)
    b.rod(blue,sight(-1.01),sight(-.978),.068)
    b.at(scope[0],0,scope[2],.993,()=>{
      for(let j=-2;j<=2;j++)b.box(blue,j*.133,.96,.531,.066,.112,.021)
    })
  })
  const pulse=paint.lit.clone()
  signal.children[0].material=pulse
  const shine=highlights(T,root,lights)
  kit.close()
  let t=0,disposed=false
  function update(s,dt,camera){
    if(disposed || s?.paused)return
    if(Number.isFinite(dt) && dt>0)t+=Math.min(.25,dt)
    planets.rotation.y=-.34+.093*t
    freight.position.set(12.1,6.73,-83.6+34.3*sin(.061*t+.35))
    // The clerk looks up from the till when a visitor joins the queue.
    const visitor=s?.shore?.p
    const dx=visitor?visitor[0]-merchant.position.x:0,dz=visitor?visitor[2]-merchant.position.z:0
    const attention=Math.max(0,Math.min(1,dz,(7-Math.hypot(dx,dz))/3))
    const turnTo=Math.max(-1,Math.min(.7,Math.atan2(dx,dz)))
    merchant.rotation.y=attention*turnTo+(1-attention)*(.08+.18*sin(t*.82))
    merchant.rotation.x=.16*(1-attention)+.027*sin(t*2)
    const beat=t%8.5
    let brightness=.08
    for(const tap of [0,.38,.76,1.69,2.31])if(beat>=tap)brightness+=1.82*Math.exp(-10*(beat-tap))
    pulse.color.setScalar(brightness)
    shine.update(s,camera)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    root.removeFromParent()
    root.traverse(o=>o.geometry?.dispose())
    root.clear()
    for(const part of Object.values(paint))part.dispose()
    pulse.dispose()
    shine.map.dispose()
    shine.material.dispose()
  }
  update(null,0)
  return {sites,colliders,update,dispose}
}
