import {vehicleById,hinge,toe} from '../control/vehicles.js'

// Short, dry cues travel through the vehicle frame and suit. The rotor
// follows the gear ratio. Foot strikes come from the gait, never a timer.
export function drivetrain(ctx,output){
  let rotor,gear,id,lastSide,lastZ,attack,drive
  const rate=24000
  const samples=(duration,shape)=>{
    const clip=ctx.createBuffer(1,Math.round(duration*rate),rate)
    const a=clip.getChannelData(0)
    let low=0,seed=14953
    for(let i=0;i<a.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const grit=seed/2147483648-1
      low+=(grit-low)*.17
      a[i]=shape(i/rate,grit,low)
    }
    return clip
  }
  function start(){
    const sin=Math.sin, tau=2*Math.PI
    drive??=samples(1,(t,grit,low)=>{
      // A rotating bearing with a little play, and the uneven hiss
      // of oil through the bypass. Integer cycles meet at the loop.
      const a=tau*t,shaft=71*a+.16*sin(3*a)
      return .23*sin(shaft)+.091*sin(shaft*3+.8*sin(a*17))+
        .031*sin(shaft*9)+(.46*low+.07*grit)*sin(Math.PI*t)**2
    })
    attack??=samples(.27,(t,grit,low)=>{
      const ring=.55*sin(tau*(49*t+2.3*(1-Math.exp(-t*31))))
      return Math.min(1,t*800)*(ring*Math.exp(-t*22)+.56*grit*Math.exp(-t*190)+.79*low*Math.exp(-t*42))
    })
    rotor=ctx.createBufferSource()
    gear=ctx.createGain()
    gear.gain.value=0
    rotor.buffer=drive
    rotor.loop=true
    rotor.connect(gear)
    gear.connect(output)
    rotor.start(ctx.currentTime)
  }
  function strike(gain,pitch){
    const source=ctx.createBufferSource(),level=ctx.createGain()
    source.buffer=attack
    source.playbackRate.value=pitch
    level.gain.value=gain
    source.connect(level)
    level.connect(output)
    source.start(ctx.currentTime)
  }
  function stop(){
    if(rotor){
      gear.gain.setTargetAtTime(0,ctx.currentTime,.015)
      rotor.stop(ctx.currentTime+.1)
      rotor=gear=id=undefined
    }
  }
  function update(d){
    if(!d)return stop()
    const u=vehicleById[d.id]
    const side=d.feet?.side, draw=d.phase==='draw'
    const pace=Math.min(1,Math.abs(d.speed)/u.speed)
    const effort=draw?.48:Math.max(pace,(!u.bike&&d.feet?.from) ? .18 : 0)
    const metal=d.z<toe
    if(id!==u.id){
      stop()
      start()
      id=u.id
      strike(.29,1.6)
    }else if(!u.bike&&lastSide&&lastSide!==side){
      strike(metal?.28:.2,(metal?1:.81)*(side>0?.96:1.03))
    }else if(u.bike&&[hinge,toe].some(z=>(d.z>=z)!==(lastZ>=z))){
      strike(.2,1.26)
    }
    const now=ctx.currentTime
    rotor.playbackRate.setTargetAtTime(u.bike?.85+pace*2.83:.63+effort*.69,now,.082)
    gear.gain.setTargetAtTime(.027+effort*(u.bike?.158:.19),now,.08)
    lastSide=side
    lastZ=d.z
  }
  return {update,stop}
}
