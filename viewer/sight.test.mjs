// Every render-time visibility rule, on against off, compared per pixel. Then
// the joined fittings against their separate parts.
// From viewer/, with the deployed GLB in payload/:
//   WIDTH=640 HEIGHT=360 SIGHT=1 node build.mjs --test
// SIGHT is the stride through the deck cells: 1 for the release check, or
// for example 6 for a quick look. SIGHT_ONLY=deck,bay,apron,orbit,join selects
// parts, SIGHT_AT=text just the views whose label contains it, and SIGHT_DIR
// keeps the pairs that differ. A failure names the sections it hid.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {PNG} from 'pngjs'
import visibility from './payload/visibility.json' with {type:'json'}
import design from '../ship.json' with {type:'json'}
import {meta} from './model.js'
import {presets} from './presets.js'

const cube=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]

export function sightCheck({ship,stage,state,camera,action,model,controls},gl,canvas){
  const env=process.env,stride=Math.max(1,Number(env.SIGHT)||1)
  const only=(env.SIGHT_ONLY||'deck,bay,apron,orbit,join').split(',')
  const W=canvas.width,H=canvas.height
  const full=Buffer.alloc(W*H*4),kept=Buffer.alloc(W*H*4)
  // Hairline gaps between hull panels can show a pixel of a room behind them.
  const limit=Math.max(6,W*H*.0001)
  // An orbit never draws the crew rooms. Without the filter their doors and
  // the load do draw, and glint through the seams of the closed hull.
  let glints=false
  const total={frames:0,glints:0,changed:0,peak:0,draws:[0,0],triangles:[0,0]},failures=[]
  let saved=0
  function image(buffer,filtered){
    stage.filter(filtered)
    stage.render(0,state)
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
    total.draws[+filtered]+=stage.renderer.info.render.calls
    total.triangles[+filtered]+=stage.renderer.info.render.triangles
    assert.equal(gl.getError(),gl.NO_ERROR)
  }
  function difference(){
    let count=0,worst=0
    for(let i=0;i<full.length;i+=4){
      const d=Math.max(Math.abs(full[i]-kept[i]),Math.abs(full[i+1]-kept[i+1]),Math.abs(full[i+2]-kept[i+2]))
      if(d>4)count++
      if(d>worst)worst=d
    }
    return [count,worst]
  }
  // Hide the same sections by hand, one at a time, to find the one in sight.
  function blame(){
    const {renderer}=stage,draw=renderer.render,hidden=new Map(),found=[]
    renderer.render=function(scene,...rest){
      ship.traverse(node=>{
        const area=meta.groups[node.name]
        if(!area||node.visible)return
        const key=env.SIGHT_AT?node.name:area.split(' / ').slice(0,2).join(' / ')
        hidden.set(key,(hidden.get(key)||new Set()).add(node))
      })
      return draw.call(this,scene,...rest)
    }
    stage.filter(true)
    stage.render(0,state)
    renderer.render=draw
    stage.filter(false)
    for(const [area,nodes] of hidden){
      const list=[...nodes].filter(n=>n.visible)
      for(const n of list)n.visible=false
      stage.render(0,state)
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,kept)
      for(const n of list)n.visible=true
      const [count]=difference()
      if(count)found.push(area+' '+count+'px')
    }
    return found.join(', ')||'no whole section'
  }
  function compare(label){
    if(env.SIGHT_AT&&!label.includes(env.SIGHT_AT))return
    image(full,false)
    image(kept,true)
    const [count,worst]=difference()
    total.frames++
    total.changed+=count
    total.peak=Math.max(total.peak,count)
    if(count<=limit)return
    const from=blame()
    if(glints&&count<=W*H*.001&&from.split(', ').every(s=>/^(Crew deck \/ Doors|Vehicle deck|Load) /.test(s))){
      total.glints++
      return
    }
    failures.push(label)
    if(env.SIGHT_DIR&&saved++<24)save(label)
    console.log('Out of sight, but visible:',label,count,'px, worst',worst,'from',from)
  }
  function save(label){
    mkdirSync(env.SIGHT_DIR,{recursive:true})
    image(kept,true)  // The blame reuses this buffer.
    for(const [tag,pixels] of [['full',full],['kept',kept]]){
      const png=new PNG({width:W,height:H})
      for(let y=0;y<H;y++)png.data.set(pixels.subarray(y*W*4,(y+1)*W*4),(H-1-y)*W*4)
      writeFileSync(env.SIGHT_DIR+'/'+label.replace(/[^\w.-]+/g,'_')+'-'+tag+'.png',PNG.sync.write(png))
    }
  }
  function settle(id,seconds=8){
    action('id',id)
    for(let t=0;t<seconds;t+=1/20){model.update(1/20,state);controls.update(1/20,state);Object.assign(state,controls.read())}
    stage.render(0,state)
  }
  // Hold every leaf at one point of its stroke. The interlocks forbid some
  // of these states, which makes them a superset of what a walk can show.
  function leaves(progress){
    for(const g of state.gates){
      if(g.kind==='external'||g.id==='ramp'||g.kind==='cargo'||g.kind==='mission'||g.kind==='cover'||g.kind==='lift')continue
      g.open=progress>0
      g.progress=g.time=progress
    }
    for(const {node,gate,delta,rest} of model.sliders){
      const t=state.gateIndex[gate].progress
      node.position.fromArray(delta).multiplyScalar(t-rest)
      node.visible=t<1
    }
  }
  function look(label,position,zone,views=cube,fov=91){
    state.zone=zone
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.position.set(...position)
    for(const [x,y,z] of views){
      camera.up.set(0,y&&!x&&!z?0:1,y&&!x&&!z?1:0)
      camera.lookAt(position[0]+x,position[1]+y,position[2]+z)
      camera.updateMatrixWorld()
      compare([label,position.map(v=>+v.toFixed(2)),[x,y,z]].join(' '))
    }
    camera.up.set(0,1,0)
  }
  const {bayStairs:s}=design
  const floor=(x,z)=>z<s.fore?0:z>=s.aft?design.bayElevation:design.bayElevation*Math.min(1,Math.max(0,(s.top-Math.abs(x))/(s.top-s.bottom)))
  if(only.includes('deck')){
    const cells=Object.keys(visibility.cells).map(k=>[(k%64-32+.5)/2,(Math.floor(k/64)+.5)/2])
    for(const [place,progress,offset] of [['earth',0,0],['earth',.5,5],['berth',.5,11]]){
      settle('lounge?env='+place)
      leaves(progress)
      for(let i=offset;i<cells.length;i+=17*stride){
        const [x,z]=cells[i]
        look('deck '+place+' '+progress,[x,floor(x,z)+1.54,z],'deck')
      }
    }
  }
  // A long lens down each aisle, from beyond the last cell that sees the hold.
  if(only.includes('deck'))for(const [id,progress] of [['lounge?env=earth',0],['lounge?env=berth',0],['lounge?env=berth',1]]){
    settle(id)
    leaves(progress)
    for(const side of [-1,1])for(const x of [3.8,4.2,4.55,4.9,5.2])for(const z of [28.6,29.3,29.6,29.74,29.9,30.6,34,42,50])
      look('aisle '+id+' '+progress,[x*side,1.54,z],'deck',[[0,-.02,1],[0,-.05,1]],40)
  }
  if(only.includes('bay')){
    const lock=[design.engineering.torchDoor,56.02,57.2,57.8,58.7,59.48,59.63]
    for(const [id,progress] of [['stairs?env=earth&shut=ramp',0],['stairs?env=earth&shut=ramp',1],['stairs?env=berth&open=cargoP,cargoS',.5],['stairs?env=berth&load=freight&shut=ramp',.5],['walkout?open=ramp',0]])for(const side of [-1,1]){
      settle(id)
      leaves(progress)
      const spots=[...lock.map(z=>[4.55,1.54,z]),[3.8,1.54,60.3],[2.6,.42,60.3],[1.35,-.8,60.3],[0,-.96,60.3],[3,-1,62.3],[3,-1,67],[5.19,-1,73.2],[6.3,-1,73.2],[7,-1,79.49],[0,-.96,74.2]]
      for(const [i,[x,y,z]] of spots.entries())if(i%Math.min(stride,3)===0)look('bay '+id+' '+progress,[x*side,y,z],'deck')
    }
  }
  if(only.includes('apron')){
    for(const id of ['walkout?open=ramp','walkout?shut=ramp','walkout?open=ramp,cargoP,cargoS'])for(const progress of [0,.5]){
      settle(id)
      leaves(progress)
      if(state.rampProgress)for(const x of [-2.9,0,1.6,3.1])for(const [y,z] of [[-.96,74.34],[-.96,74.48],[-1,74.7],[-1.15,75.5],[-2.1,77.5],[-3.2,80]])look('ramp '+id+' '+progress,[x,y,z],'ramp')
      // Straight up from under the lift, the pod and the machinery bays.
      for(const [x,z] of [[0,-.2],[.95,.02],[-1.8,3.65],[0,4.4],[0,8],[-3,1],[2,34],[0,45],[3,51],[6,48],[-9,34]])look('belly '+id+' '+progress,[x,-3.455,z],'apron',[[0,1,.01],[.7,2,.7],[-.7,2,-.7]])
      const spots=[]
      for(const z of [-12,-2,8,20,28,34,42,50,60,68,76,81,84,88,96,104])for(const x of [-30,-19,-11,-5,0,3.3,8,14,24])spots.push([x,-3.455,z])
      // The front wall of the open bay stays put however far back one stands.
      const wall=ship.getObjectByName(Object.keys(meta.groups).find(n=>meta.groups[n]==='Crew deck / Workshop'))
      camera.position.set(0,-3.455,104)
      state.zone='apron'
      stage.render(0,state)
      assert.equal(wall.visible,!!(state.rampProgress||state.pose.cargo),'The bay lost its front wall')
      for(let i=progress?1:0;i<spots.length;i+=2*stride)look('apron '+id+' '+progress,spots[i],'apron',[[1,.12,0],[-1,.12,0],[0,1,0],[0,.12,1],[0,.12,-1]])
    }
  }
  if(only.includes('orbit')){
    glints=true
    for(const [id,progress] of [['orbit?env=earth',0],['orbit?env=jovian&load=freight',.5],['surface?open=ramp',.5],['surface?open=ramp,cargoP,cargoS&load=freight',0],['surface?shut=ramp',0]]){
      settle(id)
      leaves(progress)
      assert.equal(state.mode,'orbit')
      assert.equal(state.landed,id.startsWith('surface'))
      for(let i=0;i<120;i+=stride){
        const y=1-2*(i+.5)/120,a=i*2.399963,q=Math.sqrt(1-y*y),d=[36,60,96][i%3]
        const p=[Math.cos(a)*q*d,1+y*d*.8,38+Math.sin(a)*q*d*1.2]
        if(state.landed)p[1]=Math.abs(p[1]+3.7)-3.7
        if(Math.abs(p[0])<18&&p[1]<12&&p[1]>-8&&p[2]>-10&&p[2]<86)continue
        look('orbit '+id,p,state.zone,[[-p[0],1-p[1],38-p[2]]],50)
      }
    }
  }
  if(only.includes('join')){
    // Some castings of the gear share a face exactly. Drawn one by one, the
    // last wins, and the order changes with the camera. Allow for those.
    let frames=0,worst=0
    const saved=[0,0]
    for(const [id,position,target,zone] of [
      ['walkout?open=ramp',[0,-3.4,84],[0,-1,70],'apron'],['walkout?open=ramp',[-9,-3.4,92],[0,-1,70],'apron'],
      ['walkout?open=ramp',[-17,-3.4,60],[0,-1,50],'apron'],['walkout?open=ramp',[0,-1.6,77],[0,-1,60],'ramp'],
      ['walkout?open=ramp',[3.5,-3.4,24],[0,-3.4,30],'apron'],['surface'],['gear'],['gearrock'],['noserock'],['nosepad'],
      ['guardtop'],['guardlow'],['guardclosed'],['refuel'],['canisters'],['orbit?env=earth'],['ventral?env=earth'],
      // The tank views hide sections of their own.
      ...presets.filter(p=>p.tanks).flatMap(p=>[[p.id],[p.id+'?env=berth']])]){
      settle(id)
      // Catch the wing posts part way through their travel.
      if(id==='guardlow'){
        action('gate','guard')
        for(let t=0;t<1.2;t+=1/20)model.update(1/20,state)
      }
      if(position){
        camera.position.set(...position)
        camera.lookAt(...target)
        camera.updateMatrixWorld()
        state.zone=zone
      }
      stage.filter(true,false)
      stage.render(0,state)
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,full)
      saved[0]+=stage.renderer.info.render.calls
      stage.filter(true)
      stage.render(0,state)
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,kept)
      saved[1]+=stage.renderer.info.render.calls
      const [count]=difference()
      frames++
      worst=Math.max(worst,count)
      if(count>W*H*.0025){failures.push('join '+id);console.log('Joined parts differ:',id,count);if(env.SIGHT_DIR)save('join '+id)}
    }
    console.log('Joined parts:',frames,'views, peak',worst+'px, draws',saved.map(n=>Math.round(n/frames)).join(' -> '))
    assert(saved[1]<saved[0]*.8,'The fittings are drawn part by part')
  }
  stage.filter(true)
  if(!total.frames)return assert.deepEqual(failures,[],'A joined fitting looks different')
  const mean=(k,i)=>Math.round(total[k][i]/total.frames)
  console.log('Visibility:',total.frames,'pairs,',failures.length,'failed, peak',total.peak+'px,',total.glints,'glints,',(1e6*total.changed/(total.frames*W*H)).toFixed(2),'changed per million.',
    'Mean draws',mean('draws',0),'->',mean('draws',1),'triangles',mean('triangles',0),'->',mean('triangles',1))
  assert.deepEqual(failures,[],'A visibility rule hid something in sight')
  assert(total.changed<total.frames*W*H*2e-5)
}
