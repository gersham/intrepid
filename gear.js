// Local x is outboard in the main section and aft in the nose section.
function gearPose(t,nose=false){
 const gear=nose?s.noseGear:s.mainGear
 const {depth,padDrop}=gear
 const station=s.landingGear[nose?0:1][1]
 const pivot=nose?station:gear.pivot
 const wellAft=nose?gear.wellAft:s.bayStairs.fore
 const length=-s.groundElevation-depth-padDrop
 const angle=Math.PI*(1-t/2)
 // The saddle levels before the final descent. The wings counter-rotate
 // around its two pins and remain parallel to the apron throughout.
 const q=Math.min(1,Math.max(0,(.8-t)/.3))
 const padAngle=nose?0:(angle-Math.PI/2)*q*q*(3-2*q)
 const x=pivot+Math.cos(angle)*length,y=depth+Math.sin(angle)*length
 const wings=nose?[]:[-1,1].map(side=>{
  const u=side*gear.hingeOffset,v=padDrop-gear.hingeHeight
  return {side,span:gear.halfPad-gear.hingeOffset,
   x:x+u*Math.cos(padAngle)-v*Math.sin(padAngle),y:y+u*Math.sin(padAngle)+v*Math.cos(padAngle)}
 })
 return {...gear,nose,station,pivot,wellAft,angle,padAngle,length,x,y,wings}
}
// Width across the ship, then length along it. The nose pin runs athwartships.
function gearFootprint(nose){
 const {halfPad:w,halfLength:l}=nose?s.noseGear:s.mainGear
 return nose?[2*l,2*w]:[2*w,2*l]
}
