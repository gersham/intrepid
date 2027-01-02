import { drivetrain } from './traction.js'
import { soundMix } from './mix.js'
import cues from './cues.json' with {type:'json'}

const settings = 'intrepid.sound.v1'

// Crossfade *after* decoding. Both MP3 encoder delay and the device's
// sample rate can otherwise introduce a click at the loop boundary.
export function seamless(ctx, bank, [start, duration]) {
  const hz=bank.sampleRate, first=Math.round(start*hz)
  const overlap=Math.round(Math.min(.86,duration*.26)*hz)
  const length=Math.round(duration*hz)-overlap
  const clip=ctx.createBuffer(bank.numberOfChannels,length,hz)
  for(let ch=0; ch<bank.numberOfChannels; ++ch) {
    const src=bank.getChannelData(ch), dst=clip.getChannelData(ch)
    dst.set(src.subarray(first,first+length))
    for(let i=0;i<overlap;++i) {
      const a=i/(overlap-1)*Math.PI/2
      dst[i]=src[first+length+i]*Math.cos(a)+dst[i]*Math.sin(a)
    }
  }
  return clip
}

export function createSound(state, bytes, doc, on) {
  const win=doc.defaultView
  const Audio=win.AudioContext || win.webkitAudioContext
  let saved
  try {saved=JSON.parse(win.localStorage.getItem(settings))} catch {}
  state.sound=!!Audio && saved?.enabled!==false
  state.volume=Number.isFinite(saved?.volume)?Math.max(0,Math.min(1,saved.volume)):.54
  state.soundAvailable=!!Audio
  let ctx,master,motor,decoding=false,retired=false,next=0,timer
  const tracks=new Map()
  const ramp=(param,value,tc)=>{
    if(Math.abs((param.goal??-1)-value)<.002 && (value!==0 || param.goal===0))return
    param.goal=value
    param.setTargetAtTime(value,ctx.currentTime,tc)
  }
  function update(force=false) {
    if(!master || retired || !tracks.size || (!force && ctx.currentTime<next))return
    next=ctx.currentTime+.0625
    motor.update(state.sound&&!doc.hidden&&state.driver?state.vehicles[state.driver]:null)
    const {room,levels}=soundMix(state)
    state.soundRoom=room
    for(const [name,track] of tracks) {
      ramp(track.gain,levels[name]||0,name==='thrust'?.44:.19)
      if(name==='thrust') {
        const rate=state.environment==='warp'?1.16:state.environment==='jovian'?1.055:.945
        ramp(track.pitch,rate+(state.seat?.pod?0:state.turnLoad||0)*.075,.48)
      }
    }
    ramp(master.gain,state.sound && !doc.hidden && !state.loading && !state.error ? state.volume**1.35 : 0,.055)
  }
  async function load() {
    decoding=true
    const bank=await ctx.decodeAudioData(bytes.slice().buffer)
    if(retired)return
    for(const [key,cue] of Object.entries(cues)){
      const source=ctx.createBufferSource(), level=ctx.createGain()
      level.gain.value=0
      source.buffer=seamless(ctx,bank,cue)
      source.loop=true
      source.connect(level).connect(master)
      source.start()
      tracks.set(key,{gain:level.gain,pitch:source.playbackRate})
    }
    update(true)
  }
  function unavailable() {
    if(retired)return
    state.sound=state.soundAvailable=false
    dispose()
  }
  function wake() {
    if(!state.sound || retired || doc.hidden || !Audio)return
    clearTimeout(timer)
    try {
      if(!ctx) {
        ctx=new Audio({latencyHint:'playback'})
        master=ctx.createGain()
        master.gain.value=0
        master.connect(ctx.destination)
        motor=drivetrain(ctx,master)
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{}) // retry on the next gesture
      if(!decoding)load().catch(unavailable)
      else update(true)
    } catch { unavailable() }
  }
  function hush() {
    update(true)
    clearTimeout(timer)
    timer=setTimeout(()=>{if(ctx && !retired && (!state.sound || doc.hidden))ctx.suspend().catch(()=>{})},340)
  }
  function change(key,value) {
    if(!state.soundAvailable)return
    if(key==='sound'){
      state.sound=!!value
      if(!state.volume)state.volume=.54
    } else {
      if(!Number.isFinite(value))return
      state.volume=Math.max(0,Math.min(1,value))
      state.sound=state.volume>0
    }
    try {win.localStorage.setItem(settings,JSON.stringify({enabled:state.sound,volume:state.volume}))} catch {}
    if(state.sound)wake()
    else hush()
  }
  function dispose() {
    if(retired)return
    retired=true
    clearTimeout(timer)
    tracks.clear()
    motor?.stop()
    ctx?.close().catch(()=>{})
  }
  // No AudioContext until a deliberate gesture, including on touch devices.
  const gesture=event=>{
    if(event.target?.closest?.('.iv-sound')||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return
    if(!ctx||ctx.state!=='running')wake()
  }
  // A direct vehicle link can start with W. Listen before the driving
  // console consumes the key so that first throttle also wakes the motor.
  on(win,'keydown',gesture,true)
  on(doc,'pointerup',gesture)
  on(doc,'visibilitychange',()=>{if(ctx) doc.hidden?hush():wake()})
  return {update,change,dispose}
}
