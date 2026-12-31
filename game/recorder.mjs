// A campaign has a safe checkpoint in addition to its resumable flight.
// A sandbox sortie never replaces either one.
import {loadGame,saveGame} from './core.mjs'

export function recorder(storage){
  const prefix='intrepid.dead-reckoning.v1.'
  const memory=new Map()
  let durable=!!storage
  function get(key){
    if(memory.has(key))return memory.get(key)
    try{return storage?.getItem(prefix+key)??null}catch{durable=false;return null}
  }
  function put(key,v) {
    memory.set(key,v)
    try{storage?.setItem(prefix+key,v)}catch{durable=false}
  }
  function read(key='resume'){
    try{
      const data=get(key)
      if(!data||data.length>2500000)return null
      const {state,log}=JSON.parse(data)
      const s=loadGame(state)
      if(s.mission.result!=='playing'||s.mode!=='campaign')return null
      const records=Array.isArray(log)?log.filter(r=>r&&typeof r.text==='string'&&typeof r.from==='string'&&Number.isFinite(r.time)).slice(-120):[]
      return {s,records}
    }catch{return null}
  }
  function write(s,log,checkpoint=false) {
    if(s.mode!=='campaign'||s.mission.result!=='playing')return
    const data=JSON.stringify({state:saveGame(s),log:log.slice(-120)})
    if(checkpoint)put('checkpoint',data)
    put('resume',data)
  }
  return {
    write,read,durable:()=>durable,available:()=>!!(read()||read('checkpoint')),
    preferences:()=>({muted:get('muted')==='1',quality:get('quality')==='high'?'high':'balanced'}),
    configure:(muted,quality)=>{put('muted',muted?'1':'0');put('quality',quality)}
  }
}
