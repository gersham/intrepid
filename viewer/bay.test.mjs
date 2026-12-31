// EGL regression track. From viewer/, with the deployed GLB in payload/:
//   WIDTH=1280 HEIGHT=800 BAY_BENCH=2 BAY_DIR=../renders/before BAY_STAGE=055c769 BAY_CAPTURE=1 node build.mjs --test
//   WIDTH=1280 HEIGHT=800 BAY_BENCH=2 BAY_DIR=../renders/after BAY_COMPARE=../renders/before node build.mjs --test
// Use HIGH=1 and/or BAY_DPR=2 for the real quality switch and pixel budget.
// BAY_STEP=1 draws every simulation tick. BAY_ONLY=flight-P,berth-S selects routes.
// Optionally point BAY_CLOCK at the GPU's current MHz sysfs counter.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {PNG} from 'pngjs'
import {HalfFloatType,Mesh,OrthographicCamera,PlaneGeometry,ShaderMaterial,WebGLRenderTarget} from 'three'
import {refreshGates} from './control/gates.js'
import design from '../ship.json' with {type:'json'}

const dt=.05
const rad=Math.PI/180
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const digest=value=>createHash('sha256').update(value).digest('hex')

function percentile(samples,key,fraction){
  const list=samples.map(s=>s[key]).filter(Number.isFinite).sort((a,b)=>a-b)
  return list.length?+list[Math.ceil(fraction*list.length)-1].toFixed(2):null
}

// Move through the swept collision map with the live controller. No cuts
// between entering the lock, crossing the sill and walking round the APC.
function track({state,action,camera,model,controls},route,draw) {
  const {bayStairs:stairs,crossroads,engineering}=design
  let yaw,pitch
  function start(id,position){
    action('id',id)
    if(position)action('jump',position)
    model.update(0,state)
    controls.update(0,state)
    Object.assign(state,controls.read())
    yaw=state.yaw
    pitch=camera.rotation.x
  }
  function leg(label,x,z,degrees,tilt,ticks=0){
    const [x0,,z0]=state.position
    const dx=x-x0,dz=z-z0,turn=wrap(degrees*rad-yaw)
    const steps=ticks||Math.ceil(Math.hypot(dx,dz)/(2.25*dt))
    const n=steps+(ticks?0:6)
    const angle=controls.read().yaw,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=1;i<=n;i++){
      const t=i/n,heading=yaw+turn*t
      // The joystick is relative to the initial control heading. Drive
      // the cinematic pan separately, without changing the route on touch.
      const speed=i>steps?0:1/(steps*dt*2.25)
      controls.joystick([(dx*c+dz*s)*speed,(dz*c-dx*s)*speed])
      model.update(dt,state)
      controls.update(dt,state)
      Object.assign(state,controls.read())
      state.yaw=heading
      camera.rotation.set(pitch+(tilt*rad-pitch)*t,-heading,0,'YXZ')
      camera.updateMatrixWorld()
      refreshGates(state)
      for(const side of ['P','S'])assert.equal(state.gateIndex['stair'+side].progress*state.gateIndex['baylock'+side].progress,0)
      draw(label,i,n)
    }
    yaw+=turn
    pitch=tilt*rad
    assert.ok(Math.hypot(x-state.position[0],z-state.position[2])<.08,label+' blocked at '+state.position)
  }
  const look=(label,bearing,tilt,n)=>leg(label,state.position[0],state.position[2],bearing,tilt,n)
  if(route==='reference'){
    start('lounge?env=earth&load=apc&shut=stairP')
    look('lounge',yaw/rad+18,-7,60)
    return
  }
  if(route==='ramp'){
    start('walkout?load=apc&shut=ramp')
    assert.equal(state.rampProgress,0)
    look('closed',180,-12,25)
    action('ramp',true)
    look('opening',180,-12,130)
    assert.equal(state.rampProgress,1)
    leg('down',0,84,180,-16)
    assert.equal(state.zone,'apron')
    look('outside',0,10,42)
    leg('return',0,73.57,0,-3)
    assert.equal(state.zone,'deck')
    return
  }
  if(route==='cargo'){
    start('receiving?load=apc&shut=cargoP,cargoS')
    assert.equal(state.pose.cargo,0)
    look('shut',178,0,30)
    action('cargo',true)
    look('swing',180,-4,80)
    assert.equal(state.pose.cargo,1)
    look('open',194,8,30)
    start('stairs?env=berth&load=freight&shut=ramp')
    assert(!model.handling.vehicle.visible)
    assert.equal(state.tally.count,24)
    look('freight',-165,-24,42)
    return
  }
  assert.match(route,/^(flight|berth)-[PS]$/)
  const [place,side]=route.split('-'),hand=side==='P'?-1:1
  const landed=place==='berth',opened=landed&&side==='S',x=hand*stairs.entry
  const inner='baylock'+side,outer='stair'+side
  start(inner+'?load=apc&env='+(landed?'berth':'earth')+'&open='+inner+'&shut='+outer+(opened?'':',ramp'),[x,1.54,engineering.door])
  assert.equal(state.landed,landed)
  assert.equal(state.rampProgress,+opened)
  assert.equal(state.gateIndex[inner].progress,1)
  assert(model.handling.vehicle.visible)
  leg('approach',x,(crossroads.bayLock+stairs.fore)/2,180,-9)
  assert.equal(state.gateFocus,outer)
  action('gate',outer)
  look('cycle',180,-9,79)
  assert.equal(state.gateIndex[outer].progress,1)
  assert.equal(state.gateIndex[inner].progress,0)
  leg('threshold',x,stairs.station,-hand*113,-26)
  leg('stairs',0,stairs.station,-hand*133,-19)
  assert.ok(camera.position.y<-.9)
  leg('landing',0,62.27,180,-3)
  leg('turn',hand*3.31,62.27,-hand*146,-4)
  leg('APC',hand*3.31,73.58,-hand*43,-9)
  look('hold',-hand*28,1,36)
  look('stern',hand*180,-9,42)
  // All other pressure leaves have now had time to close. Catch draw
  // explosions from sealed doors elsewhere when looking forward again.
  look('sealed',-hand*26,-3,128)
  assert.equal(state.gateIndex[outer].progress,0)
}

// A timer query also counts the time the GPU waits for the next command. Hold
// it on a dummy draw until the whole frame is queued, so the query covers just
// that frame. This also lets a mobile part leave its idle clock first.
function makeLoad(renderer,gl,timer,query){
  const target=new WebGLRenderTarget(1024,1024,{type:HalfFloatType,depthBuffer:false})
  const camera=new OrthographicCamera(-1,1,1,-1,0,1),count={value:200}
  const material=new ShaderMaterial({uniforms:{count},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform int count;void main(){float x=gl_FragCoord.x*.001;for(int i=0;i<count;i++)x=sin(x*1.7+gl_FragCoord.y*.01);gl_FragColor=vec4(x);}'})
  const mesh=new Mesh(new PlaneGeometry(2,2),material)
  function draw(){
    const previous=renderer.getRenderTarget(),info=renderer.info.autoReset
    renderer.setRenderTarget(target)
    renderer.render(mesh,camera)
    renderer.setRenderTarget(previous)
    renderer.info.autoReset=info
  }
  function calibrate(ms){
    if(!timer)return
    for(let i=0;i<7;i++){
      gl.finish()
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query);draw();gl.endQuery(timer.TIME_ELAPSED_EXT)
      gl.finish()
      count.value=Math.min(40000,Math.max(8,Math.ceil(count.value*ms*1e6/Math.max(1,gl.getQueryParameter(query,gl.QUERY_RESULT)))))
    }
  }
  return {draw,calibrate,dispose(){target.dispose();material.dispose();mesh.geometry.dispose()}}
}

export function bayBenchmark(app,gl,canvas){
  const {stage,state,camera,action}=app
  const env=process.env,dir=env.BAY_DIR||'../renders/work/bay'
  mkdirSync(dir,{recursive:true})
  const rounds=Number(env.BAY_BENCH),stride=Number(env.BAY_STEP||5)
  assert(Number.isSafeInteger(rounds)&&rounds>0&&Number.isSafeInteger(stride)&&stride>0)
  const routes=(env.BAY_ONLY||'reference,flight-P,flight-S,berth-P,berth-S,ramp,cargo').split(',')
  if(env.HIGH)action('quality','high')
  stage.render(0,state)
  const width=canvas.width,height=canvas.height
  assert(width<=gl.drawingBufferWidth&&height<=gl.drawingBufferHeight)
  const config={gpu:gl.getParameter(gl.RENDERER),viewport:[canvas.clientWidth,canvas.clientHeight],
    dpr:window.devicePixelRatio,buffer:[width,height],quality:state.quality,routes,stride,rounds,
    files:Object.fromEntries(['Intrepid.glb','Berth.glb','manifest.json','visibility.json'].map(name=>[name,digest(readFileSync('payload/'+name))]))}
  console.log('Bay benchmark',config)
  const reference=env.BAY_COMPARE&&JSON.parse(readFileSync(env.BAY_COMPARE+'/frames.json','utf8'))
  if(reference){
    assert.notEqual(resolve(env.BAY_COMPARE),resolve(dir),'Keep the reference output separate')
    assert.deepEqual(config,reference.config)
  }
  let worst=0,changed=0,pixels=0,absolute=0,peak=0,peakFrame
  // One frame is over 10 MB. Reuse the buffers, and collect what the PNG
  // library leaves behind, to keep the whole track in a few gigabytes.
  setFlagsFromString('--expose-gc')
  const collect=runInNewContext('gc')
  const data=Buffer.alloc(width*height*4),frame=new PNG({width,height})
  let captured=0
  function image(key){
    if(captured++%8===7)collect()
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
    for(let y=0;y<height;y++)frame.data.set(data.subarray(y*width*4,(y+1)*width*4),(height-1-y)*width*4)
    if(env.BAY_CAPTURE)writeFileSync(dir+'/'+key+'.png',PNG.sync.write(frame,{deflateLevel:1}))
    if(!reference)return
    const prev=PNG.sync.read(readFileSync(env.BAY_COMPARE+'/'+key+'.png')).data
    let count=0
    for(let j=0;j<prev.length;j+=4){
      const d=Math.max(Math.abs(prev[j]-frame.data[j]),Math.abs(prev[j+1]-frame.data[j+1]),Math.abs(prev[j+2]-frame.data[j+2]))
      if(d>4)count++
      worst=Math.max(worst,d)
      absolute+=d
    }
    if(count>0)console.log('Pixel difference >4',key,count)
    if(count>peak){peak=count;peakFrame=key}
    changed+=count
    pixels+=width*height
  }
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const query=timer&&gl.createQuery()
  if(timer)gl.getParameter(timer.GPU_DISJOINT_EXT)
  const load=makeLoad(stage.renderer,gl,timer,query)
  const mhz=()=>env.BAY_CLOCK?Number(readFileSync(env.BAY_CLOCK,'utf8')):undefined
  const frames=[],poses=[],results={},stream={}
  for(const route of routes){
    const samples=[],cadence=[]
    // Prime geometry and shaders once. Alternate paced throughput (at most
    // two frames in flight) with separate CPU and GPU cost. The latter pass
    // is serialized by gl.finish. Never convert it into a frame rate.
    let duration=0,slowest=0
    for(let pass=-1;pass<rounds*2;pass++){
      const run=1+Math.floor(pass/2),paced=pass>=0&&pass%2===0
      let index=0,pending
      const path=[]
      gl.finish()
      const begin=performance.now()
      let last=begin
      function complete(){
        if(!pending)return
        // The native EGL harness permits a blocking client wait. Do not
        // spin, read pixels or run a timer query on the throughput pass.
        const result=gl.clientWaitSync(pending,0,2e9)
        gl.deleteSync(pending)
        assert(result===gl.ALREADY_SIGNALED||result===gl.CONDITION_SATISFIED,'GPU fence failed')
        const now=performance.now()
        cadence.push({interval:now-last,mhz:mhz()})
        last=now
      }
      track(app,route,(label,i,n)=>{
        if(i!==1&&i!==n&&i%stride)return
        const key=route+'-'+label+'-'+i
        index++
        if(paced){
          stage.render(dt,state)
          const next=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
          gl.flush()
          complete()
          pending=next
          return
        }
        if(run>0&&timer)load.draw()
        const tick=process.threadCpuUsage()
        const start=performance.now()
        if(run>0&&timer)gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
        stage.render(dt,state)
        const submit=performance.now()-start
        const cpu=process.threadCpuUsage(tick)
        if(run>0&&timer)gl.endQuery(timer.TIME_ELAPSED_EXT)
        gl.finish()
        if(pass<0&&index>1)slowest=Math.max(slowest,submit)
        const gpu=run>0&&timer&&!gl.getParameter(timer.GPU_DISJOINT_EXT)&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)
          ?gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6:null
        const {calls,triangles}=stage.renderer.info.render
        const pose=[key,state.zone,camera.fov,...camera.position.toArray(),...camera.quaternion.toArray(),
          state.rampProgress,state.pose.cargo,...state.gates.map(g=>g.progress)]
        path.push(digest(JSON.stringify(pose)))
        if(pass<0){
          if(env.BAY_CAPTURE||reference)image(key)
        }else{
          const {interval,mhz:clock}=cadence[samples.length]
          assert.ok(interval>0)
          const row={route,label,i,run,interval,clock,submit,cpu:(cpu.user+cpu.system)/1000,gpu,calls,triangles,
            position:camera.position.toArray(),zone:state.zone,ramp:state.rampProgress,cargo:state.pose.cargo}
          samples.push(row)
          frames.push(row)
        }
        assert.equal(gl.getError(),gl.NO_ERROR,key)
      })
      // Submission is slowest while a program links. Allow for the busiest
      // warm frame, up to a tenth of a second.
      if(pass<0)load.calibrate(Math.min(100,Math.max(12,slowest*.5)))
      if(paced){
        complete()
        duration+=last-begin
        assert.equal(cadence.length,samples.length+index)
        assert.equal(gl.getError(),gl.NO_ERROR)
        continue
      }
      const checksum=digest(JSON.stringify(path))
      if(pass<0)poses.push(checksum)
      else assert.equal(checksum,poses.at(-1),route+' changed during replay')
    }
    stream[route]=duration/cadence.length
    console.log(route,'pipelined ms/frame',stream[route].toFixed(2))
    for(const label of new Set(['total',...samples.map(s=>s.label)])){
      const group=label==='total'?samples:samples.filter(s=>s.label===label)
      const stats={n:group.length}
      for(const key of ['interval','gpu','cpu','submit','calls','triangles']){
        stats[key]=[.5,.95,.99,1].map(f=>percentile(group,key,f))
      }
      results[route+'/'+label]=stats
      console.log(route,label,group.length,'paced p50/p95/p99/max',stats.interval.join('/'),'GPU',stats.gpu.join('/'),'CPU',stats.cpu.join('/'),'draws',stats.calls[0],'triangles',stats.triangles[0])
    }
  }
  load.dispose()
  if(query)gl.deleteQuery(query)
  if(reference)assert.deepEqual(poses,reference.poses,'Camera or door poses changed')
  const difference=pixels?{pixels,changed,peak,peakFrame,worst,mean:absolute/pixels}:null
  if(difference)console.log('Image comparison',difference)
  writeFileSync(dir+'/frames.json',JSON.stringify({config,stage:env.BAY_STAGE||'checkout',poses,results,stream,difference,frames},null,2))
  if(reference){
    // Allow tiny depth and quantization differences, including the old
    // stowed door silhouettes. A single missing object must not be lost
    // in an average over hundreds of frames.
    assert(peak<=Math.max(8,width*height*.00025),peakFrame+' differs from the reference')
    assert(changed<pixels*.00004&&difference.mean<.01,'Route image regression')
    // Clock scaling and background load affect timings. The GL work per
    // pose is deterministic. Check both normal load and the closed-door tail.
    for(const route of routes){
      const id=route+'/total',before=reference.results[id],after=results[id]
      console.log(route,'paced mean ms',reference.stream[route].toFixed(2),'->',stream[route].toFixed(2))
      if(!/^(flight|berth)-/.test(route))continue
      assert(after.triangles[0]<before.triangles[0]*.8,route+' triangle budget')
      assert(after.calls[1]<before.calls[1]*.85,route+' p95 draw budget')
    }
  }
}
