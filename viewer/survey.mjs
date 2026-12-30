// Offline shots made with the viewer's WebGL renderer, visibility, skies,
// moving intake flow and lighting. Each move spans 60 frames at 24 fps.
// Keys are eye XYZ, look-at XYZ, vertical FOV and horizon roll in degrees.
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {MathUtils} from 'three'
import {environments} from './environments.js'
const tracks={
  survey:[
    ['berth',[-34.13,6.42,-39.11,-0.1,-0.27,30.53,33.3,0],[-46.93,10.7,-31.2,0,-0.063,31.4,33.73,0]],
    ['atmosphere',[-34.21,61.78,-32.7,0,0.48,34.794,42.76,-5.3],[-52.47,54.789,-31.34,0,1.53,39.471,35.29,2.12]],
    ['jovian',[-33.26,9.477,23.382,-12.131,1.31,47.94,30.66,-9.273],[-26.22,5.115,34.141,-14.32,1.334,49.6,32.1,-2.04]],
    ['moon',[-65.18,56.86,-38.19,0,1.12,39.1,31.12,-0.27],[-59.571,58.52,-46.221,0,1.12,35.49,32.175,-3.12]],
  ],
  pilot:[
    ['rocky',[-43.48,23.21,-39,.3,.8,34.7,35.4,-6],[-60.6,18.52,-24.27,-.5,1.48,36.7,32.8,1]],
    ['rocky','helm',[.22,-1,.36]],
    ['warp',[-26.857,12.4,135,.18,1.95,46.32,34.25,-3],[22.04,22.83,127.43,1.6,1.56,44.7,36.4,4.25]],
    ['warp','captain',[.18,.75,-.4]],
  ],
  frontier:[
    ['earth',[-58.23,47.988,-42.788,0,0.15,33.42,30.52,5.2],[-76.253,46.517,-25.431,0,1.087,39.712,31.43,0.86]],
    ['belt',[-29.89,8.177,-45.22,0,1.02,28.2,31.92,3],[-50.94,13.62,-36.28,0.14,0.96,29.76,33.21,-4]],
    ['rings',[-70.318,54.146,-36.623,0.31,0.97,40.75,32.53,1.87],[-56.812,55.67,-46.157,0.3,1.41,37.458,33.3,-3.04]],
    ['deep',[-27.613,11.941,102.28,0.16,1.356,66.241,44.17,-4.1],[-19.97,6.757,137.823,0.03,2.622,53.671,32.84,1.15]],
  ]
}
assert.deepEqual([...new Set(Object.values(tracks).flat().map(s=>s[0]))].sort(),environments.map(e=>e.id).sort())

function shutter(gl,width,height,passes) {
  const frame = new Uint8Array(width*height*4)
  const sum = new Float32Array(frame.length)
  const decode = Float32Array.from({length:256},(_,j)=>{
    const v=j/255
    return (v<=.04045?v/12.92:((v+.055)/1.055)**2.4)*65535/passes
  })
  const encode = Uint8ClampedArray.from({length:65536},(_,j)=>{
    const v=j/65535
    return 255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)
  })
  return {
    expose(){
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,frame)
      assert.equal(gl.getError(),gl.NO_ERROR)
      for(let k=0;k<frame.length;k++)sum[k]+=decode[frame[k]]
    },
    save(file){
      const image=new PNG({width,height})
      for(let y=0;y<height;y++){
        let from=(height-1-y)*width*4
        const stop=(y+1)*width*4
        for(let k=y*width*4;k<stop;k++)image.data[k]=encode[Math.round(sum[from++])]
      }
      writeFileSync(file+'.part',PNG.sync.write(image,{colorType:2,deflateLevel:2,filterType:1}))
      renameSync(file+'.part',file)
      sum.fill(0)
    }
  }
}

// Fly through the same input integrator as the on-screen controls. Short
// substeps give frame studies and the full exposure the same flight path.
function steer(controls, state, commands, from, to) {
  while (from < to) {
    const next = Math.min(from + 1/120, to)
    const t = (from + next) / 2
    const [pitch, bank, turn] = commands
    const manoeuvre = (left, right, value, start, reverse) => {
      const length = Math.abs(value)
      const sign = t >= start && t < start + length ? value :
        t >= reverse && t < reverse + length * .78 ? -value : 0
      controls.hold('Key'+left, sign < 0)
      controls.hold('Key'+right, sign > 0)
    }
    manoeuvre('S','W',pitch,.12,1.64)
    manoeuvre('Q','E',bank,.06,1.31)
    manoeuvre('A','D',turn,.69,1.81)
    controls.update(next - from, state)
    from = next
  }
  Object.assign(state, controls.read())
}

export function survey({stage,model,camera,state,action,controls},gl,snap,dir,width,height) {
  const proof=!!process.env.FRAME_STUDY
  const passes=proof?1:4
  const film=shutter(gl,width,height,passes)
  action('quality','high')
  action('id','orbit')
  const step=1/24
  for(const [name,moves] of Object.entries(tracks)) {
    if(!['all',name].includes(process.env.SURVEY))continue
    mkdirSync(dir+'/'+name,{recursive:true})
    for(const [i,[id,start,end]] of moves.entries()){
      const seated=typeof start==='string'
      if(seated){
        action('id', 'bridge?env='+id+'&seat='+start)
        assert.equal(state.seat?.id,start)
        controls.resetFlight()
      }else{
        if(state.seat){
          controls.resetFlight()
          action('id','orbit')
        }
        action('environment',id)
      }
      assert.equal(state.environment,id)
      assert.equal(state.mode,seated?'walk':'orbit')
      assert.equal(state.landed,id==='berth')
      model.update(8,state)
      stage.render(0,state)
      let previous=0
      for(let frame=0;frame<60;frame++){
        if(proof&&![0,30,59].includes(frame))continue
        for(let sub=0;sub<passes;sub++){
          const time=(frame+.5+((sub+.5)/passes-.5)*.47)*step
          if(seated)steer(controls,state,end,previous,time)
          else{
            const pose=start.map((v,j)=>MathUtils.lerp(v,end[j],time/2.5))
            camera.position.fromArray(pose)
            camera.lookAt(pose[3],pose[4],pose[5])
            camera.rotateZ(MathUtils.degToRad(pose[7]))
            camera.fov=pose[6]
            camera.updateProjectionMatrix()
            state.position=camera.position.toArray()
          }
          stage.render(time-previous,state)
          previous=time
          if(!proof)film.expose()
        }
        if(proof)snap((seated?start+'-':'')+id+'-'+frame)
        else film.save(dir+'/'+name+'/'+String(60*i+frame+1).padStart(4,'0')+'.png')
      }
      console.log(name,id,'complete')
    }
  }
}
