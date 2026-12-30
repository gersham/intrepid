// Cartography from Solar System Scope, CC BY 4.0. See the viewer's credits.
// Decoding runs alongside the ship load. The analytic sky also works without JPEG.
import {Texture, RepeatWrapping, SRGBColorSpace} from 'three'
import terrain from './payload/daymap.jpg'
import weather from './payload/clouds.jpg'

async function decode(bytes, color) {
  const blob=new Blob([bytes],{type:'image/jpeg'})
  const picture=await createImageBitmap(blob,{imageOrientation:'none',colorSpaceConversion:'none'})
  const tex=new Texture(picture)
  if(color)tex.colorSpace=SRGBColorSpace
  tex.wrapS=RepeatWrapping
  tex.flipY=false
  tex.needsUpdate=true
  tex.addEventListener('dispose',()=>picture.close())
  return tex
}
export async function planet(stage) {
  if(typeof createImageBitmap==='undefined')return
  const results=await Promise.allSettled([decode(terrain,true),decode(weather,false)])
  if(results.every(r=>r.status==='fulfilled'))stage.setPlanet(...results.map(r=>r.value))
  else for(const r of results)r.value?.dispose()
}
