import { VideoTexture, SRGBColorSpace, Matrix3 } from 'three'
import { environmentFor } from './stage/worlds.js'

// Both displays always have their glTF still. Only request a movie if a
// crew member is nearby. No autoplay is needed for the rest of the ship.
function source(name) {
  const key = 'Intrepid-'+name+'-loop.mp4'
  const encoded = globalThis.SC07_FEEDS?.[name]
  if (!encoded) return {url:'../films/'+key, release(){}}
  const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded)
    : Uint8Array.from(atob(encoded), c=>c.charCodeAt(0))
  const url = URL.createObjectURL(new Blob([bytes], {type:'video/mp4'}))
  return {url,release:()=>URL.revokeObjectURL(url)}
}

export function displaySurfaces(ship) {
  const screens = []
  const camera = {panorama:34.2,horizon:13.2}
  ship.traverse(mesh=>{
    if(!mesh.isMesh)return
    for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]) {
      const name=/^lcd\.(panorama|horizon)(?:\.\d+)?$/.exec(mat?.name)?.[1]
      if(!name || !mat.map || screens.some(s=>s.mat===mat))continue
      screens.push({name,mat,mesh,still:mat.map,station:camera[name],wanted:false})
    }
  })
  return screens
}

// Meshopt moves the quantised UV decode transform into the sampler. An
// offscreen framebuffer's origin is bottom left, a decoded movie's top left.
// Invert the decoded image coordinate, never the packed vertex attribute.
export function displaySampler(map,still) {
  map.flipY=still.flipY
  map.channel=still.channel
  map.wrapS=still.wrapS
  map.wrapT=still.wrapT
  map.matrixAutoUpdate=false
  if(still.matrixAutoUpdate)still.updateMatrix()
  map.matrix.copy(still.matrix)
  if(map.isRenderTargetTexture && !still.flipY)
    map.matrix.premultiply(new Matrix3().set(1,0,0, 0,-1,1, 0,0,1))
}

export function showDisplay(s,map) {
  if(s.mat.map===map)return
  // VideoTexture uses a different sRGB shader path from a linear render target.
  if(!!s.mat.map?.isVideoTexture!==!!map.isVideoTexture)s.mat.needsUpdate=true
  s.mat.map=map
}

export function onboardFeeds(ship, doc = document) {
  const screens=displaySurfaces(ship)
  let disposed=false
  function start(s) {
    if (s.failed || disposed) return
    if (!s.video) {
      const v=doc.createElement('video')
      if (!v.canPlayType?.('video/mp4; codecs="avc1.640028"')) { s.failed=true; return }
      v.muted=v.defaultMuted=v.loop=v.playsInline=true
      v.setAttribute('playsinline','')
      v.preload='auto'
      const ref=s.ref=source(s.name)
      s.video=v
      v.onplaying=()=>{
        if(!s.wanted || disposed)return
        if(!s.map) {
          const map=s.map=new VideoTexture(v)
          map.colorSpace=SRGBColorSpace
          displaySampler(map,s.still)
        }
        showDisplay(s,s.map)
      }
      v.onerror=()=>{
        s.failed=true
        if(!disposed && s.mat.map===s.map)showDisplay(s,s.still)
      }
      v.src=ref.url
    }
    const video=s.video
    video.play()?.catch(e=>{
      if(e.name==='AbortError'||disposed||!s.wanted)return
      if(s.mat.map===s.map)showDisplay(s,s.still)
      if(e.name==='NotAllowedError')s.blocked=true
      else s.failed=true
    })
  }
  function resume() {
    for (const s of screens) if (s.wanted && s.blocked) { s.blocked=false; start(s) }
  }
  const visible=()=>{ if(doc.hidden)for(const s of screens){s.video?.pause();s.wanted=false} }
  doc.addEventListener('visibilitychange',visible)
  doc.addEventListener('pointerdown',resume)
  doc.addEventListener('keydown',resume)
  return {
    update(state) {
      if(disposed)return
      const earth=environmentFor(state)==='earth'&&!state.seat&&!state.manoeuvred
      for(const s of screens) {
        if(!earth && s.mat.map===s.map)showDisplay(s,s.still)
        const active=earth && !doc.hidden && state.mode==='walk' && Math.abs(state.position[2]-s.station)<(s.wanted?9:8)
        if (active===s.wanted)continue
        s.wanted=active
        if(active) start(s)
        else s.video?.pause()
      }
    },
    dispose() {
      disposed=true
      doc.removeEventListener('pointerdown',resume)
      doc.removeEventListener('keydown',resume)
      doc.removeEventListener('visibilitychange',visible)
      for(const s of screens) {
        if(s.video) {
          s.video.onplaying=s.video.onerror=null
          s.video.pause()
          s.video.removeAttribute('src')
          s.video.load()
        }
        if(s.mat.map===s.map)showDisplay(s,s.still)
        s.map?.dispose()
        s.ref?.release()
      }
    }
  }
}
