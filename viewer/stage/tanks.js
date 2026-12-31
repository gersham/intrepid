import { BufferGeometry, DoubleSide, Float32BufferAttribute, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, Vector3 } from 'three'
import { vesselFor } from '../tanks.js'

// Draw one thin, clipped contour in ship coordinates. Keep it out of the
// model, shadow passes, picking and the next camera's draw.
function selection() {
  const clip=new Plane(new Vector3(0,-1,0),0)
  const options={clippingPlanes:[clip],transparent:true,depthWrite:false,depthTest:false,toneMapped:false}
  const edge=new LineSegments(new BufferGeometry(),new LineBasicMaterial({...options,color:0xffda68,opacity:.92}))
  const tint=new Mesh(new BufferGeometry(),new MeshBasicMaterial({...options,color:0xffb136,opacity:.145,side:DoubleSide}))
  tint.material.forceSinglePass=true
  tint.renderOrder=1001
  edge.renderOrder=1002
  tint.add(edge)
  tint.name='Tank locator'
  let previous
  const lines=[],faces=[]
  for(let i=0;i<24;i++){
    const j=i%8===7?i-7:i+1
    faces.push(i,j,j+8,i,j+8,i+8)
    lines.push(i,i+8)
    if(i<8)lines.push(i,j,i+24,j+24)
  }
  for(let i=1;i<=6;i++)faces.push(0,i,i+1,24,24+i+1,24+i)
  edge.geometry.setIndex(lines)
  tint.geometry.setIndex(faces)
  const positions=new Float32BufferAttribute(new Float32Array(32*3),3)
  for(const obj of [tint,edge]){
    obj.geometry.setAttribute('position',positions)
    obj.frustumCulled=false
  }
  return {
    show(ship,cell,section) {
      if(!cell)return
      if(cell!==previous) {
        previous=cell
        let k=0
        for(const row of cell.loft)for(let i=1;i<row.length;i+=2)
          positions.setXYZ(k++,row[i]/1000,row[i+1]/1000,row[0]/1000)
        positions.needsUpdate=true
      }
      clip.constant=section
      ship.add(tint)
    },
    hide(){tint.removeFromParent()},
    dispose(){for(const obj of [edge,tint]){obj.geometry.dispose(); obj.material.dispose()}}
  }
}

// The GLB batches the skin, paint, glazing and lamps into the same sections.
// Give that shell one quiet finish and its own cut, independent of the plane
// slicing the tank jackets. Never edit a material shared with another part.
export function makeTankCut(ship, meta) {
  const plane = new Plane(new Vector3(0,-1,0), 0)
  const liner = new MeshStandardMaterial({
    color:0x364b60, roughness:.71, metalness:.28, side:DoubleSide, clippingPlanes:[plane]
  })
  const sections = [], skin = [], hidden = []
  ship.traverse(node => {
    const area = meta.groups?.[node.name] ?? node.userData.section
    if (!area) return
    const shell = area === 'Airframe / Hull' || area === 'Airframe / Stern'
    sections.push({node, area, shell})
    if (shell) node.traverse(mesh => {
      if (mesh.isMesh) skin.push({mesh, material:null})
    })
  })

  const locator=selection()
  function render(view, section, draw, id) {
    const backdrop = view.hullCut !== undefined
    let painted = 0
    try {
      // Work after normal culling, including the controller-owned sliders,
      // launch covers and payload modules which bypass the section tracker.
      for (const {node, area, shell} of sections) {
        if (!node.visible || (shell && backdrop) || view.tanks.has(area) || view.context.includes(area)) continue
        hidden.push(node)
        node.visible = false
      }
      if (backdrop) {
        plane.constant = Math.min(section, view.hullCut)
        for (const part of skin) {
          part.material = part.mesh.material
          part.mesh.material = liner
          painted++
        }
      }
      locator.show(ship,vesselFor(view,id),section)
      draw()
    } finally {
      locator.hide()
      while (painted) {
        const part = skin[--painted]
        part.mesh.material = part.material
      }
      for (const node of hidden) node.visible = true
      hidden.length = 0
    }
  }
  return { render, dispose:() => {locator.dispose();liner.dispose()} }
}
