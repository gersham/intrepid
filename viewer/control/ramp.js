// The running surface over the ramp hinge is a true arc, tangent to the bay
// deck and to the lowered leaf. Distances are in metres aft of the hinge.
import ship from '../../ship.json' with {type:'json'}

const drop = ship.bayElevation-ship.groundElevation
const slope = Math.asin(drop/ship.ramp[1])
const radius = ship.rampCrest
export const crestRun = radius*Math.tan(slope/2)

// The folding plate at the foot. Its pose is solved from the pin height and
// thickness, as in model/ramp_motion.py. The tip rests on the apron.
const plate = ship.rampToe
const under = plate.face+plate.thickness
const pinY = -plate.hinge*Math.sin(slope)+plate.pin*Math.cos(slope)
const pinZ = plate.hinge*Math.cos(slope)+plate.pin*Math.sin(slope)
const lay = Math.asin((drop+pinY-.003)/Math.hypot(plate.length,under))-Math.atan2(under,plate.length)
// Distance from the ramp hinge to the far edge of the lowered plate.
export const rampFoot = pinZ+plate.length*Math.cos(lay)-under*Math.sin(lay)

// Height from the deck of a point carried `offset` above the surface.
// The raised tread bars end at the toe, so a wheel may stand lower on the apron.
export function rampHeight(d,offset=0,foot=offset) {
  const t=d+crestRun, r=radius+offset
  if(t<=0)return offset
  if(t<r*Math.sin(slope))return Math.sqrt(r*r-t*t)-radius
  return Math.max(foot-drop,offset/Math.cos(slope)-d*Math.tan(slope),
    pinY+(offset-plate.face)/Math.cos(lay)-(d-pinZ)*Math.tan(lay))
}
