import {
  Group, Mesh, BufferGeometry, Float32BufferAttribute, PlaneGeometry, MeshStandardMaterial, Texture, SRGBColorSpace,
  RepeatWrapping, SpotLight, FogExp2, MathUtils
} from 'three'
import { lightBands, workLights } from './worklights.js'
import { exteriorLayer } from './worlds.js'
import apronJpg from '../payload/concrete.jpg'
import { metres, rampStation, rampToe, design } from './stations.js'

const { lift, mainGear, noseGear, groundElevation: groundY } = design
const [[noseX,noseZ],,[mainX,mainZ]] = design.landingGear

// The same -5 m datum and worklight positions as the surveyed landing
// configuration. A repeating concrete scan carries millimetre-level detail.
const markings = /* glsl */ `
  varying vec2 pApron;
  uniform sampler2D berthDetail;
  uniform float airlockDrop, rampContact;
  uniform vec2 bedding;
  float band(float t, float b) {
    float width = max(0.00045, fwidth(t));
    return 1.0-smoothstep(b-width*.5,b+width*.5, abs(t));
  }
  float falloff(vec2 p,vec2 r) { vec2 q=p/r; return exp(-dot(q,q)); }
  // Ambient contact falls off past the tread blocks, including their
  // clipped corners. The nose skid is mounted across the folding axis.
  float skid(vec2 p, vec2 footprint) {
    vec2 d=abs(p)-footprint+vec2(.37);
    float edge=length(max(d,vec2(0.))) + min(max(d.x,d.y),0.)-.32;
    return .8*(1.-smoothstep(-.12,.36,edge))+.22*(1.-smoothstep(.0,1.04,edge));
  }
`
const paint = /* glsl */ `
  vec2 p=pApron;
  vec2 q=vec2(abs(p.x),p.y);
  if(all(lessThan(abs(q-vec2(${metres(noseX)},${metres(noseZ)})),bedding)) ||
     all(lessThan(abs(q-vec2(${metres(mainX)},${metres(mainZ)})),bedding))) discard;
  // The apron itself stays put. The loading lane, lamps and surface party
  // are laid out relative to the ship's ramp hinge in outpost.boarding().
  float aft=p.y-${metres(rampStation)};
  float fore=p.y-${metres(lift.station)};
  vec4 micro=texture2D(berthDetail,p*.13);
  vec4 stain=texture2D(berthDetail,p*.018);
  vec2 joint=mod(p+vec2(4.,5.),vec2(8.,10.)) - vec2(4.,5.);
  float seam = max(band(joint.x,.011),band(joint.y,.011));
  float flake = smoothstep(.18,.48,micro.r*.6+micro.g*.27+stain.b*.19);
  float yellow=band(q.x-${metres(design.ramp[0]/2+.9)},.054)*band(aft-6.,5.)*step(.35,mod(aft+1.1,2.5))
    + band(q.x-2.82,.042)*band(fore,5.)*step(.46,mod(fore,2.))
    + band(length(vec2(p.x,fore))-2.231,.047)*step(.21,fract(atan(p.x,fore)*1.91));
  float white=band(q.x-${metres(design.ramp[0]/2+1.68)},.051)*band(aft-18.,7.8)*step(1.65,mod(aft+1.65,3.5))
    + band(q.x-27.63,.075)*band(p.y-41.,49.)*step(1.53,mod(p.y+1.,3.4));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.273,.033),clamp(yellow,0.,1.)*flake);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.602,.65),clamp(white,0.,1.)*flake*.96);
  float damp=(1.0-seam*.79)*(.86+.19*stain.r+.11*micro.g);
  float ambientDrop=.63*falloff(p-vec2(0.,${metres((rampStation+3)/2)}),vec2(6.5,${metres((rampStation+9)/2)}))
        +.21*falloff(q-vec2(10.,${metres(mainZ+2)}),vec2(9.61,14.6));
  float contact=skid(p-vec2(${metres(noseX)},${metres(noseZ)}),vec2(${metres(noseGear.halfLength)},${metres(noseGear.halfPad)}))
        +skid(q-vec2(${metres(mainX)},${metres(mainZ)}),vec2(${metres(mainGear.halfPad)},${metres(mainGear.halfLength)}))
        +.9*rampContact*falloff(p-vec2(0.,${metres(rampToe-.45)}),vec2(${metres(design.ramp[0]/2+.35)},1.267))
        +airlockDrop*falloff(vec2(p.x,fore),vec2(1.623,1.638));
  contact+=falloff(vec2(p.x+3.786,aft-5.952),vec2(.38,.34))
          +falloff(vec2(p.x-4.068,aft-8.69),vec2(.37,.34))
          +falloff(p-vec2(-8.25,13.24),vec2(.35,.32))
          +falloff(vec2(p.x-5.62,aft-6.61),vec2(1.27,.92))
          +falloff(vec2(p.x+6.52,aft-7.87),vec2(1.27,.92))
          +falloff(p-vec2(-9.67,14.43),vec2(1.27,.92));
  float beam=.175*falloff(vec2(q.x-25.82,mod(p.y+8.55,10.)-5.),vec2(2.317,1.16));
  float rimLight=falloff(vec2(q.x-8.18,mod(aft-6.497,2.872)-1.436),vec2(.66,.66))*step(6.497,aft)*step(aft,23.729);
  rimLight+=falloff(vec2(q.x-26.,abs(mod(p.y,10.)-5.)-3.53),vec2(.58,.92));
  diffuseColor.rgb*=damp*(1.-min(.8,ambientDrop))*(1.-min(.899,contact));
`
// Reconstruct the same triangles as the contact solver, including the
// diagonal direction. The outer edge of every tray returns to apron level.
export function terrainPatch({width:w,depth:d,step,heights,centres},i) {
  const bytes=Uint8Array.from(atob(heights[i]),s=>s.charCodeAt(0))
  const view=new DataView(bytes.buffer)
  const p=[], colors=[], uv=[], faces=[]
  const [cx,cz]=centres[i]
  for(let row=0;row<=d;row++)for(let col=0;col<=w;col++){
    const n=row*(w+1)+col, h=view.getInt16(n*2,true)*.0001
    const x=cx+(col-w*.5)*step, z=cz+(row-d*.5)*step
    const rock=.88+h*1.72+.075*Math.sin(x*3.72+z*6.3)+.032*Math.cos(z*19+x*12.8)
    const shade=.65+.35*MathUtils.smoothstep(h,-.069,.027)
    p.push(x,groundY+h,z)
    colors.push(rock*shade,rock*shade*.874,rock*shade*.741)
    uv.push(x*.15,z*.15)
    if(col<w&&row<d)faces.push(n,n+w+2,n+1,n,n+w+1,n+w+2)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(p,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

export function makeBerth(scene, grain, apron, field) {
  const group=new Group()
  group.name='Survey berth'
  group.visible=false
  const lights=[],geometry=[],materials=[]
  const terrain=new Texture()
  terrain.wrapS=terrain.wrapT=RepeatWrapping
  terrain.repeat.setScalar(44.58)
  terrain.colorSpace=SRGBColorSpace
  terrain.anisotropy=4
  const soil=new MeshStandardMaterial({color:0x555966,roughness:.565,metalness:.26})
  let disposed=false
  if(typeof createImageBitmap!=='undefined')createImageBitmap(new Blob([apronJpg],{type:'image/jpeg'}),{imageOrientation:'none',colorSpaceConversion:'none'}).then(picture=>{
    if(disposed)return picture.close()
    terrain.image=picture;terrain.needsUpdate=true
    soil.map=terrain;soil.bumpMap=terrain;soil.bumpScale=.061;soil.needsUpdate=true
  }).catch(()=>{})
  const drop={value:0}, contact={value:0}
  const trays=new Group(), bedding={value:new Float32Array(2)}
  group.add(trays)
  trays.visible=false
  function rocks(enabled){
    if(!field || trays.visible===enabled)return
    if(enabled&&!trays.children.length){
      const mat=new MeshStandardMaterial({color:0x766e68,roughness:.873,vertexColors:true,bumpMap:grain,bumpScale:.034})
      mat.onBeforeCompile=workLights
      materials.push(mat)
      for(let i=0;i<field.centres.length;i++){
        const patch=terrainPatch(field,i)
        geometry.push(patch)
        const mesh=new Mesh(patch,mat)
        mesh.receiveShadow=true
        mesh.castShadow=true
        trays.add(mesh)
      }
    }
    trays.visible=enabled
    bedding.value[0]=enabled?field.step*field.width*.5:0
    bedding.value[1]=enabled?field.step*field.depth*.5:0
  }
  soil.onBeforeCompile = p=>{
    workLights(p)
    p.uniforms.bedding=bedding
    p.uniforms.berthDetail={value:grain}
    p.uniforms.airlockDrop=drop
    p.uniforms.rampContact=contact
    p.vertexShader='varying vec2 pApron;\n'+p.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npApron=(modelMatrix*vec4(position,1.)).xz;')
    p.fragmentShader=markings+p.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+paint)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.72,.84,1.) * (.036*rimLight + beam*.56) * (.6+micro.r);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.174+micro.r*.272+stain.r*.173+seam*.55-yellow*.104,.12,.78);')
  }
  const panel=new PlaneGeometry(430,430)
  geometry.push(panel)
  materials.push(soil)
  const ground=new Mesh(panel,soil)
  ground.rotation.x=-Math.PI/2;ground.position.set(0,groundY-.002,39);ground.receiveShadow=true
  group.add(ground)
  // Fixed lamp count prevents shader churn as the pressure cylinder moves.
  function worklight(p,t,intensity,spread,color=0xcadfff,reach=12){
    const l=new SpotLight(color,intensity,reach,spread*Math.PI/360,.61,2)
    l.position.fromArray(p);l.target.position.fromArray(t)
    group.add(l,l.target);lights.push(l)
    return l
  }
  // Offsets from the sill match the four paired fixtures in flood.ramp_lamps.
  for(const i of [-1,1]) {
    // Low apron bounce reaches each recessed service plate, with a
    // short throw so the rest of the belly stays in the ship's shadow.
    worklight([4.215*i,groundY+.09,43.22],[4.941*i,-2.916,43.7],15.7,77,0xc5daf5,3.65)
    worklight([1.468*i,-1.588,.350],[.742*i,groundY,-.615],131,74)
    worklight([4.364*i,.926,rampStation+4.114],[2.832*i,groundY,rampStation+6.336],426,52)
    worklight([2.629*i,2.242,rampStation+8.393],[1.798*i,groundY,rampStation+9.281],496,60,0xe3f2ff,15)
    worklight([1.68*i,1.469,rampStation+2.27],[.68*i,-3.73,rampStation+2.35],240,43)
    worklight([5.733*i,-2.886,rampStation+2.258],[5.071*i,-4.985,rampStation+4.76],52,69,0xf9a771)
  }
  if (apron) {
    // This is the actual outpost export, with its own vertex occlusion.
    // Leave it outside the spacecraft so it never appears in orbit or sections.
    const used=new Set()
    apron.traverse(o=>{
      if(!o.isMesh)return
      const mat=o.material
      if(!used.has(mat)){
        if(mat.emissiveMap)materials.push(mat.emissiveMap)
        materials.push(mat)
        if(mat.emissiveIntensity>1)mat.emissiveIntensity*=.52
        used.add(mat)
        if(mat.isMeshStandardMaterial)mat.onBeforeCompile=workLights
      }
      geometry.push(o.geometry)
      o.castShadow=o.receiveShadow=!!mat.vertexColors
    })
    group.add(apron)
  }
  // Reflected light from the approach floods reaches the underside of
  // the closed shoe. The cabin occludes this bounce as it descends.
  const returnLight=worklight([-1.34,groundY+.04,-.41],[.23,-lift.keelDepth,2.4],47,70,0xb2cced,6.8)
  const cabin=worklight([0,2,2],[0,0,2],21,106,0xffcc83,3.02)
  const wash=worklight([0,1,.8],[0,-1,.32],11.4,82,0xffd09b,3.8)
  group.traverse(object=>object.layers.enable(exteriorLayer))
  scene.add(group)
  const fog=new FogExp2(0x17283c,.0057)
  return {
    bands:lightBands(lights),
    update(visible,height=0,ramp=0,rough=false) {
      rocks(!!(visible&&rough))
      group.visible=visible
      scene.fog=visible?fog:null
      returnLight.intensity=47*(1-MathUtils.smoothstep(height,1.28,2.95))
      drop.value=Math.min(1,height/lift.travel)**2
      contact.value=MathUtils.smoothstep(ramp,.80,1)
      cabin.position.y=2.1-height;cabin.target.position.y=.017-height
      wash.position.y=2.144-height;wash.target.position.y=-.201-height
    },
    dispose(){
      disposed=true
      if(scene.fog===fog)scene.fog=null
      scene.remove(group)
      terrain.image?.close?.()
      terrain.dispose()
      for(const o of [...materials,...geometry,...lights])o.dispose()
    }
  }
}
