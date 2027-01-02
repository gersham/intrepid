// Small moving contact pools. A walker may have one boot on the curved
// crest and the other on the flat, so project each contact separately.
// Updating the sun shadow of the whole hull for every footfall is wasteful.
import {Group,PlaneGeometry,Mesh,ShaderMaterial,AdditiveBlending,NormalBlending,Euler} from 'three'
import {vehicleById,groundAt,ease} from '../control/vehicles.js'
import {footPose,axles} from '../vehicles.js'

export function fieldLights(scene){
  const group=new Group()
  group.name='Vehicle contact pools'
  const geometry=new PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const passes=[]
  const turn=new Euler(0,0,0,'YXZ')
  let drawn=0
  function pool(x,y,z,yaw,pitch,w,h,alpha,light=false){
    let obj=passes[drawn]
    if(!obj){
      const material=new ShaderMaterial({
        transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
        uniforms:{alpha:{value:0},lamp:{value:0}},
        vertexShader:`varying vec2 point;
          void main(){
            point=uv*2.-1.;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader:`varying vec2 point;
          uniform float alpha, lamp;
          void main(){
            float q=1.-smoothstep(.03,1.,dot(point,point));
            float falloff=q*q;
            if(lamp>0.){
              // Soft fan spreading ahead of the lamp with a tighter hot spot
              // at the nearside cutoff. The far edge fades into the surface.
              float s=.5-.5*point.y;
              float x=point.x/(.29+.71*s);
              float wash=exp(-x*x*3.5);
              float spot=exp(-x*x*11.-18.*(s-.39)*(s-.39));
              falloff=(.47*wash+.68*spot)*smoothstep(0.,.35,s)*(1.-smoothstep(.55,1.,s));
            }
            gl_FragColor=vec4(mix(vec3(.001,.002,.004),vec3(.85,.92,1.),lamp),falloff*alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      })
      obj=new Mesh(geometry,material)
      obj.raycast=()=>{}
      group.add(obj)
      passes.push(obj)
    }
    drawn++
    obj.visible=true
    obj.position.set(x,y+.021,z)
    obj.quaternion.setFromEuler(turn.set(pitch,yaw,0))
    obj.scale.set(w,1,h)
    obj.material.blending=light?AdditiveBlending:NormalBlending
    obj.material.uniforms.lamp.value=Number(light)
    obj.material.uniforms.alpha.value=alpha
  }
  function update(s){
    drawn=0
    if(s.vehicles&&s.landed&&s.mode!=='cutaway'&&s.tally?.field){
      for(const d of Object.values(s.vehicles)){
        const u=vehicleById[d.id],dx=Math.sin(d.yaw),dz=Math.cos(d.yaw)
        const surface=(range)=>groundAt(d,d.x+dx*range,d.z+dz*range)
        const slope=t=>Math.atan2(surface(t-.33)-surface(t+.33),.66)
        const intensity=ease(d.t,.16,.5)
        const y=surface(0)
        pool(d.x,y,d.z,d.yaw,slope(0),u.bike?1.45:2.78,u.bike?3.44:2.36,.52*intensity)
        if(u.bike){
          const {pitch}=axles(d)
          for(const side of [-1,1]){
            const offset=side*.731*Math.cos(pitch)
            const t=offset-.331*Math.sin(slope(offset))
            pool(d.x+t*dx,surface(t),d.z+t*dz,d.yaw,slope(t),.54,1.01,.87*intensity)
          }
        }else{
          for(const side of [-1,1]){
            const f=footPose(d,side)
            pool(f.x,f.y,f.z,f.yaw,f.pitch,.97+f.up,1.34+f.up,(.84-3*f.up)*intensity)
          }
        }
        if(d.id!==s.driver)continue
        const reach=u.bike?2.47:2.99
        // Fade at the two changes of grade rather than throwing a decal
        // out into empty space beyond the edge of the ramp.
        const fade=1-ease(Math.abs(slope(reach+1)-slope(reach-1)),.03,.19)
        const power=(d.phase==='field'?.034:.073)*intensity*fade
        pool(d.x+dx*reach,surface(reach),d.z+dz*reach,d.yaw,slope(reach),
          u.bike?3.45:4.62,4.5,power,true)
      }
    }
    for(let i=drawn;i<passes.length;i++)passes[i].visible=false
    if(drawn&&!group.parent)scene.add(group)
    group.visible=!!drawn
  }
  function dispose(){
    group.removeFromParent()
    geometry.dispose()
    for(const mesh of passes)mesh.material.dispose()
  }
  return {update,dispose}
}
