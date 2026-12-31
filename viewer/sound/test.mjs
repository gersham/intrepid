import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {soundMix} from './mix.js'
import {seamless,createSound} from './index.js'
import cues from './cues.json' with {type:'json'}
import ship from '../../ship.json' with {type:'json'}

const walk=(x,z,extra={})=>({mode:'walk',zone:'deck',position:[x,1.62,z],landed:true,...extra})
test('Changing rooms follows the listener, independent of camera ID',()=>{
  const cabin=soundMix(walk(-2,19)), shop=soundMix(walk(0,ship.stations[10]+1))
  const bridge=soundMix(walk(0,33)), core=soundMix(walk(0,ship.stations[7]+.45))
  const power=soundMix(walk(0,ship.stations[9]+.7))
  const gain=m=>Math.hypot(...Object.values(m.levels))
  assert.ok(gain(cabin)<gain(bridge) && gain(bridge)<gain(core) && gain(cabin)<.4*gain(shop))
  assert.ok(power.levels.plant>.7 && core.levels.rack>.6)
  for(const m of [cabin,shop,bridge,core,power]){
    assert.equal(m.levels.thrust,undefined)
    for(const [id,l] of Object.entries(m.levels))assert.ok(cues[id] && Number.isFinite(l))
  }
})
test('No torch at berth. Shipborne bass builds aft, on manoeuvre and during atmospheric intake',()=>{
  const fly=(x,z,extra={})=>soundMix(walk(x,z,{environment:'earth',landed:false,...extra})).levels
  assert.ok(fly(0,33).thrust>0 && fly(0,33).thrust<fly(0,70).thrust)
  assert.ok(fly(0,33,{seat:{},turnLoad:1}).thrust>fly(0,33).thrust)
  assert.ok(fly(0,33,{environment:'jovian'}).air>0)
  assert.ok(!fly(0,33).air && !soundMix(walk(0,70)).levels.thrust)
  assert.ok(soundMix(walk(6,79,{pose:{cargo:1}})).levels.yard>0)
})
const buffer=(ch,n,hz)=>{
  const data=Array.from({length:ch},()=>new Float32Array(n))
  return {sampleRate:hz,numberOfChannels:ch,getChannelData:i=>data[i]}
}
test('Loops join consecutive source samples at the device rate',()=>{
  for(const hz of [44100,48000]){
    const b=buffer(2,hz*3,hz)
    for(let i=0;i<hz*3;i++)b.getChannelData(1)[i]=i
    const loop=seamless({createBuffer:buffer},b,[.1,2.66]).getChannelData(1)
    assert.equal(loop[0]-loop.at(-1),1)
  }
})
test('Audio starts on interaction, reuses one graph and closes on unload',async()=>{
  const events={},storage=new Map(),param=()=>({setTargetAtTime(v){this.value=v}})
  let n=0,closed=false,master
  class Context{
    state='running';currentTime=1
    constructor(){n++}
    decodeAudioData(){return Promise.resolve(buffer(2,5000,100))}
    createBuffer=buffer
    createBufferSource(){return {connect:node=>node,start(){},playbackRate:param()}}
    createGain(){const g={connect(){},gain:param()};master??=g;return g}
    async close(){closed=true}
  }
  const doc={defaultView:{AudioContext:Context,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}}}
  const s=walk(0,33)
  const sound=createSound(s,new Uint8Array(8),doc,(_,k,fn)=>{events[k]=fn})
  assert.equal(n,0)
  events.pointerup({});events.keydown({})
  await Promise.resolve()
  assert.equal(n,1)
  assert.equal(s.soundRoom,'Bridge')
  assert.ok(master.gain.value>0)
  sound.change('volume',.25)
  assert.equal(master.gain.value,.25**1.35)
  doc.hidden=true;events.visibilitychange()
  assert.equal(master.gain.value,0)
  doc.hidden=false;events.visibilitychange()
  assert.ok(master.gain.value>0)
  sound.change('sound',false)
  assert.equal(master.gain.value,0)
  sound.dispose()
  assert.ok(closed)
  const other=walk(-1,19)
  createSound(other,null,doc,()=>{}).dispose()
  assert.equal(other.sound,false)
  assert.equal(other.volume,.25)
})
test('The shipped effects bank decodes in stereo with a low-frequency drive stem',t=>{
  const bytes=readFileSync(new URL('./intrepid.mp3',import.meta.url))
  assert.ok(bytes.length<540000)
  const decode=spawnSync('ffmpeg',['-v','error','-i','-','-ar','24000','-f','f32le','-'],{input:bytes,maxBuffer:12000000})
  if(decode.error?.code==='ENOENT')return t.skip('Optional ffmpeg signal check')
  assert.equal(decode.status,0)
  const hz=24000,b=buffer(2,decode.stdout.length/8,hz)
  for(let i=0;i<decode.stdout.length/4;i++)b.getChannelData(i%2)[i>>1]=decode.stdout.readFloatLE(i*4)
  for(const [name,cue] of Object.entries(cues)){
    const clip=seamless({createBuffer:buffer},b,cue)
    for(let ch=0;ch<2;ch++){
      const v=clip.getChannelData(ch)
      let energy=0,slope=0
      for(let i=0;i<v.length;i++){
        energy+=v[i]**2
        slope+=(v[i]-v.at(i-1))**2
      }
      assert.ok(Math.sqrt(energy/v.length)>.048,name)
      assert.ok(Math.abs(v.at(-1)-v[0])<.07,name)
      if(name==='thrust')assert.ok(Math.sqrt(slope/energy)*hz/2/Math.PI<128)
    }
  }
})
