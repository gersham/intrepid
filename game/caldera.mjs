// Caldera 09 at shift change. The wind is blowing out of the pass, and
// light from the terminal falls across the rain-darkened service apron.
const dawn=/* glsl */ `
  float ridgeAt(vec2 dir, float layer) {
    vec2 p = dir * (.37+.029*layer) + vec2(.43,.27)*layer;
    float shoulder = texture2D(grain,p*.21).g;
    float face = texture2D(grain,p).r;
    float scree = abs(texture2D(grain,p*4.7).r-.5);
    return .17*shoulder + .064*face + .04*scree + .009*texture2D(grain,p*16.).g;
  }
  vec3 badWeather(vec3 ray) {
    vec2 bearing = ray.xz/max(.0001,length(ray.xz));
    vec3 east = normalize(vec3(-.69,.067,-1.));
    float a = max(0.,dot(ray,east));
    float slant = pow(a,14.);
    float horizon = smoothstep(-.017,.16,ray.y);
    vec2 uv = .037*ray.xz / max(.042,ray.y+.068);
    vec2 scud = texture2D(grain,uv*2.09).rg;
    float vapour = texture2D(grain,(uv+scud*.039)*.93).r;
    float light = .42+.68*scud.g;
    vec3 result = mix(vec3(.22,.279,.386),vec3(.048,.098,.186),horizon);
    result += vec3(.86,.393,.116)*slant*(.34+.77*(1.-horizon));
    result += vec3(1.65,.883,.315)*pow(a,430.);
    float cloud = smoothstep(.29,.758,.72*vapour+.28*scud.x);
    result *= light*(1.-.8*cloud);
    result += vec3(.29,.161,.081)*slant*smoothstep(.54,.78,vapour);
    // Layered caldera rim. The foremost ridge falls into the fog colour
    // of the actual apron where the last concrete slab ends.
    float back = ridgeAt(bearing,1.)-.031;
    float front = ridgeAt(bearing,2.)*.81-.048;
    float lit = max(.0,back-ridgeAt(bearing + .0021*vec2(-bearing.y,bearing.x),1.)+.031);
    vec3 ash = vec3(.059,.097,.151)+slant*vec3(.351,.155,.036);
    ash += lit * vec3(3.8,2.4,1.4);
    result = mix(ash,result,smoothstep(back-.002,back+.002,ray.y));
    vec3 ridge = vec3(.011,.025,.057)+.31*ash;
    result = mix(ridge,result,smoothstep(front-.001,front+.001,ray.y));
    vec3 veil = (.64+.64*scud.x)*vec3(.077,.101,.14)+vec3(.285,.136,.052)*slant;
    result = mix(result,veil,.71*exp(-abs(ray.y-.023)*40.));
    return mix(vec3(.0086,.0212,.045),result,smoothstep(-.054,.039,ray.y));
  }
`
export const calderaSky={view:[dawn,'badWeather(ray)']}

// Intersect reflected sight lines with the physical floodlight stations.
// Break up their highlights with the existing aggregate texture. No mirror
// camera, planar render target or shadow pass.
const wetApron=/* glsl */ `
  float runoff = smoothstep(.372,.648,stain.g*.71+micro.r*.29);
  vec2 reflection = (p-cameraPosition.xz)/max(.6,cameraPosition.y+5.);
  vec2 sheen = p + reflection * 6.85;
  float wear = .28*stain.b + .44*micro.r + .28*texture2D(berthDetail,p*vec2(.5,.086)).g;
  sheen += (micro.rg-.5)*vec2(2.7,3.1);
  float catchLight = falloff(vec2(abs(sheen.x)-26.,abs(mod(sheen.y,10.)-5.)-3.53),vec2(.93,1.82));
  float bar = band(abs(sheen.x)-3.28,2.1)*falloff(vec2(.0,sheen.y+34.),vec2(1.,4.6));
  float lamp = falloff(vec2(abs(sheen.x)-14.,sheen.y+34.),vec2(1.35,3.4));
  float pool = falloff(vec2(abs(p.x)-3.3,p.y+33.42),vec2(2.5,4.21));
  float train = falloff(vec2(abs(q.x)-4.68, mod(p.y+3.3,6.35)-3.175),vec2(1.08,2.92));
  float tyre = max(band(q.x-4.,1.45),band(q.x-1.93,.56));
  diffuseColor.rgb *= (.56 + .27*wear) * (1.-.49*runoff-.13*tyre);
  roughnessFactor = mix(roughnessFactor,.125+.14*wear,runoff*.8*(1.-seam));
  totalEmissiveRadiance += (.63*runoff+.12)*(.29+wear)*
      (vec3(.81,.447,.175)*(bar*.41+lamp*.8) + vec3(.34,.56,.87)*catchLight*.27);
  totalEmissiveRadiance += vec3(.182,.102,.043)*pool*wear + .008*train*vec3(.42,.52,1.);
`

const wallWear=/* glsl */ `
  vec3 spot = cameraPosition-(vViewPosition*mat3(viewMatrix));
  float altitude = spot.y + 5.;
  vec2 plane = vec2(spot.x+.82*spot.z,spot.y);
  vec3 fleck = texture2D(gritMap,.32*plane).rgb;
  vec3 drips = texture2D(gritMap,vec2(.15,.022)*plane).rgb;
  float streak = smoothstep(.47,.68,.35*fleck.r+.65*drips.g);
  float dirt = smoothstep(.0,.91,.49*(1.-smoothstep(.26,3.,altitude))+.6*streak);
  float clearance = smoothstep(.0,.58,altitude);
  diffuseColor.rgb *= (.82-.43*dirt-.32*drips.r)*(.74+.28*clearance);
  roughnessFactor = clamp(roughnessFactor + .23*dirt + .17*(fleck.r-.5),.18,.88);
  // Pairs of recessed downlights above the pressure doors, plus the
  // old orange sodium lamps under the flanking equipment galleries.
  vec3 sh = vec3(abs(spot.x), altitude, spot.z+37.);
  float gate = smoothstep(-5.,1.,sh.z)*(1.-smoothstep(1.2,8.,sh.z));
  vec2 dl = vec2(sh.x-3.28,sh.y-5.5);
  vec2 wl = vec2(sh.x-14.,sh.y-6.61);
  float arc = exp(-dot(dl*vec2(.62,.43),dl*vec2(.62,.43))) * gate;
  float heater = exp(-dot(wl*vec2(.74,.37),wl*vec2(.74,.37))) * gate;
  totalEmissiveRadiance += (diffuseColor.rgb+.017) * (arc*vec3(3.89,3.12,2.06)+heater*vec3(4.85,1.71,.39));
`

// The fore gate sits at station -37. Keep the transfer crane, heat
// exchangers and pipe bridges behind the gate, clear of the flight line.
function serviceLine(T,apron,layer){
  const iron=0x232c33,lead=0x3e4548,primer=0x9b542c,alloy=0x697071
  const frames=[],lamps=[]
  const up=new T.Vector3(0,1,0),colour=new T.Color()
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  function item(list,tint,pos,size,q){
    list.push([new T.Matrix4().compose(pos,q||new T.Quaternion(),size),tint])
  }
  function block(tint,x,y,z,w,h,d){item(frames,tint,v(x,y,z),v(w,h,d))}
  function light(tint,x,y,z,w,h,d){item(lamps,tint,v(x,y,z),v(w,h,d))}
  function bar(tint,a,b,width,depth=width){
    const axis=b.clone().sub(a)
    item(frames,tint,a.clone().lerp(b,.5),v(width,axis.length(),depth),
      new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  }
  function cable(a,b,sag,gauge=.097){
    let point=a
    for(let j=1;j<=14;j++){
      const t=j/14,next=a.clone().lerp(b,t)
      next.y-=4*sag*t*(1-t)
      bar(iron,point,next,gauge)
      point=next
    }
  }
  // A trussed travelling hoist, including tie rods and a dormant block.
  function truss(a,y,z,count,span,h){
    block(iron,a+count*span*.5,y,z,count*span,.41,1.43)
    for(const s of [-1,1]){
      const edge=z+s*.82
      block(lead,a+count*span*.5,y+h,edge,count*span,.24,.27)
      for(let j=0;j<=count;j++){
        const x=a+j*span
        block(iron,x,y+h*.5,edge,.21,h,.22)
        if(j<count)bar(lead,v(x,y+(j%2)*h,edge),v(x+span,y+((j+1)%2)*h,edge),.19)
      }
    }
  }
  function mast(x,z,h){
    block(iron,x,-.4,z,5.35,9.2,4.6)
    for(const s of [-1,1])for(const t of [-1,1]){
      block(lead,x+s*1.51,h/2,z+t*1.36,.33,h,.36)
      for(let j=3;j<h-2.9;j+=3)bar(iron,v(x+s*1.51,j,z+t*1.36),v(x-s*1.51,j+3,z+t*1.36),.16)
    }
    for(let j=5;j<h-1;j+=4)block(lead,x,j,z,3.52,.16,3.1)
    block(primer,x,h+.12,z,3.74,.78,3.54)
    block(lead,x,h+1.1,z,.73,2.1,1)
    block(iron,x,h+2.58,z,.18,3.8,.16)
    light(0xff3711,x,h+4.5,z,.26,.27,.23)
  }
  mast(-43,-82,14)
  truss(-65,9,-82,16,3.25,1.76)
  for(const x of [-64,-57,-24,-14])bar(lead,v(-43,15,-82),v(x,10.83,-82),.136)
  block(lead,-37,8.25,-81.2,3.91,2.28,2.42)
  light(0xffb868,-37,8.37,-79.96,3.25,.45,.059)
  for(const x of [-21.45,-20.55])block(iron,x,6.76,-82,.114,4.51,.108)
  block(primer,-21,4.54,-82,1.66,.84,.91)
  block(iron,-21,3.86,-82,.29,.85,.29)
  for(const side of [-1,1]){
    const z=-56
    const x=side*21.55
    mast(x,z,7.14)
    for(const n of [0,1,2])cable(v(x,6.19+n*.55,z),v(side*50,4.47+n*.53,-38.65),2.27+n*.23)
    for(const a of [0,.73])cable(v(x,6.21+a,z),v(3.46*side,3.68+a,-43.68),1.34+a*.36)
    block(iron,x,5.57,z+1.9,3.44,.91,.53)
    for(const dx of [-1,0,1])light(0xffd59b,x+dx,5.57,z+2.21,.82,.42,.27)
    for(const d of [0,1]){
      const px=side*(12.1+d*6.29)
      block(lead,px,2.87,-36.51,.25,2.81,.23)
      bar(iron,v(px,4.16,-36.49),v(px,4.75,-35.2),.22)
      block(iron,px,4.68,-35.14,1.53,.31,.58)
      light(0xffb166,px,4.53,-34.94,1.31,.15,.32)
    }
    for(let n=0;n<12;n++){
      const px=side*(3+n*7.79),pz=-110-(n*13%5)*10
      const h=5+(n*7%5)*2.64
      block(lead,px,h*.5-5,pz,7.18,h,23)
      block(iron,px,h-5,pz,7.85,.73,23.53)
      for(let j=0;j<5;j++){
        const dx=px+(j-2)*1.12
        block(iron,dx,h-6.64,pz+11.42,1.02,1.53,.94)
        if((n+j)%3)light((j+n)%2?0xffae57:0xa4d6e8,dx,h-6.23,pz+11.97,.76,.34,.071)
      }
      if(n%3===1){
        block(iron,px,h-2,pz,2.78,6.4,3.1)
        block(lead,px,h+1.8,pz,.22,3,.22)
        light(0xff4c16,px,h+3.37,pz,.43,.39,.43)
      }
    }
    // Isolated vacuum tower and flare vents on the two service spurs.
    for(let j=0;j<8;j++){
      const px=side*(85+11*(j%3)),pz=-58+j*22,top=4+.77*((j*7)%9)
      block(iron,px,0,pz,12,10,12)
      for(let k=0;k<4;k++){
        const a=px-4.1+k*2.77
        block(lead,a,top*.5+1,pz,1.76,top+3,1.54)
        block(primer,a,top+1,pz,1.87,.91,1.68)
        block(iron,a,top+2.5,pz,2.18,.57,1.92)
        if(!(k%3))light(0xff6d2c,a,top+2.93,pz,.31,.19,.32)
      }
    }
  }
  const geometry=new T.BoxGeometry()
  const fixtures=[]
  for(const [items,mat,label] of [
    [frames,new T.MeshStandardMaterial({roughness:.73,metalness:.46}),'Process line'],
    [lamps,new T.MeshBasicMaterial({color:new T.Color(4.1,3.27,2.41)}),'Gantry lights']
  ]){
    const batch=new T.InstancedMesh(geometry,mat,items.length)
    batch.name='Caldera / '+label
    for(let i=0;i<items.length;i++){
      batch.setMatrixAt(i,items[i][0])
      batch.setColorAt(i,colour.setHex(items[i][1]))
    }
    batch.layers.enable(layer)
    fixtures.push(batch)
    apron.add(batch)
  }
  return ()=>{
    for(const group of fixtures){
      group.removeFromParent()
      group.dispose()
      group.material.dispose()
    }
    geometry.dispose()
  }
}

export function dressBerth(T,ground,layer,grain){
  const apron=ground.parent
  const floor=apron.children.find(n=>n.geometry?.isPlaneGeometry||n.geometry?.type==='PlaneGeometry')
  const modified=new Map()
  function treat(mat,slab){
    if(!mat?.isMeshStandardMaterial||modified.has(mat))return
    const key=mat.customProgramCacheKey,compile=mat.onBeforeCompile
    modified.set(mat,{compile,key})
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      if(!slab)shader.uniforms.gritMap=grain
      const start='#include <lights_physical_fragment>'
      shader.fragmentShader=(slab?'':'uniform sampler2D gritMap;\n')+
        shader.fragmentShader.replace(start,(slab?wetApron:wallWear)+'\n'+start)
    }
    mat.customProgramCacheKey=()=>slab?'caldera-apron':'caldera-steel'
    mat.needsUpdate=true
  }
  treat(floor?.material,true)
  ground.traverse(o=>{
    if(o.isMesh&&/^(black|steel|silt|iron|safety|orange|metal|rim|chalk)(\.|$)/.test(o.material?.name))treat(o.material,false)
  })
  const dismantle=serviceLine(T,apron,layer)
  return {dispose(){
    dismantle()
    for(const [mat,{compile,key}] of modified){
      mat.onBeforeCompile=compile
      mat.customProgramCacheKey=key
      mat.needsUpdate=true
    }
    modified.clear()
  }}
}
