import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {vessels} from '../viewer/tanks.js'
import {viewRoute} from '../viewer/routes.js'
import {fmt,refit,loadPlan,example} from '../docs/field.mjs'

const banks=[
  ['A','Upper hull','attictanks','atticcut',46],
  ['T','Fixed tail','tailtanks','tailcut',24],
  ['K','Lower hull','keeltanks','keelcut',33],
  ['F','Wings','wingtanks','wingcut',34],
  ['W','Fresh water','water','watercut',6]
]

// The generator writes simple, unquoted records. Reject a schema change here
// before a shifted column can make a plausible but incorrect instrument reading.
export function tankRegister(file){
  const csv=readFileSync(file,'utf8').replaceAll('\r\n','\n')
  const [head,...rows]=csv.trimEnd().split('\n')
  assert.equal(head,'id,service,zone,bank,fore_m,aft_m,bottom_m,top_m,internal_m3,bed_m3,solid_carbon_m3,pore_water_m3,free_water_m3,total_water_m3,margin_m3,carbon_kg,water_kg,total_kg')
  const index=new Map(vessels.map(v=>[v.id,v]))
  const records=rows.map(line=>{
    const fields=line.split(',')
    assert.equal(fields.length,18)
    const [id,service,zone,bank]=fields
    const values=fields.slice(4).map(Number)
    assert(values.every(Number.isFinite))
    const [start,end,,,volume,,,pores,free,water,,carbon,waterKg,mass]=values
    const tank=index.get(id)
    assert(tank && tank.bank===bank,id)
    assert(/^[ATKFW]\d{2}[CPS]$/.test(id))
    assert.equal(service,id[0]==='W'?'Crew water':'Flooded bed')
    assert(['attic','belly','wing'].includes(zone))
    assert(Math.abs(volume-tank.volume)<1e-7 && Math.abs(carbon-tank.carbon)<1e-5,id)
    assert(Math.abs(water*1000-tank.water)<1e-5 && Math.abs(water-free-pores)<1e-7,id)
    assert(Math.abs(mass-waterKg-carbon)<1e-7 && end>start,id)
    return {id,bank,start,end,volume,pores,free,water,carbon,mass}
  })
  const byId=new Map(records.map(r=>[r.id,r]))
  assert.equal(byId.size,143)
  assert.equal(records.length,index.size)
  const groups=banks.map(([code,name,view,photo,count])=>{
    const cells=records.filter(c=>c.id[0]===code)
    assert.equal(cells.length,count)
    for(const c of cells){
      assert.equal(c.bank,name)
      assert.equal(viewRoute(view+'?tank='+c.id).pose.tank,c.id)
    }
    return {name,view,photo,count,cells}
  })
  const sum=(key,crew=false)=>records.reduce((t,row)=>t+((row.id[0]==='W')===crew?row[key]:0),0)
  assert(Math.abs(sum('volume')-refit.volume)<1e-6)
  assert(Math.abs(sum('water',true)-refit.crewWater)<1e-6)
  return {csv,groups,a23:byId.get('A23C'),sum}
}

// Use the same fitted load as the bridge calculator for the static copy.
// Those figures must remain valid when the reader edits the planning case.
export function installedStores(){
  const {carbon,water,total,space,flight}=loadPlan()
  const withCrew=loadPlan({...example,crew:true})
  const dense=loadPlan({...example,loadCase:'bound'})
  const cubic=v=>fmt(v,3)+' m³'
  const tonnes=t=>fmt(t,3)+' t'
  const litres=v=>fmt(v*1000,0)+' L'
  return {
    SOLIDS:cubic(space.solid), CARBON_MASS:tonnes(carbon),
    TORCH_WATER:cubic(space.liquid), TORCH_WATER_MASS:tonnes(water),
    TORCH_LITRES:litres(space.liquid), CREW_LITRES:litres(refit.crewWater),
    ALL_LITRES:litres(space.liquid+refit.crewWater),
    REFERENCE_MASS:tonnes(total), LINER_TOTAL:cubic(space.v),
    BETWEEN:cubic(space.pores), OCCUPIED:cubic(space.solid+space.liquid),
    HEADSPACE:cubic(space.margin), PACKED_MASS:tonnes(dense.total),
    INITIAL_G:fmt(flight.acceleration,2)+' g', CREW_G:fmt(withCrew.flight.acceleration,2)+' g'
  }
}

export function tankFigures(register,{e,icon,byId}){
  const {a23,groups}=register
  const image=(id,mode)=>{
    const {width,height,caption}=byId.get(id)
    const url='../photos/'+id
    assert.equal(width/height,16/9)
    return `<img class="${mode}" src="${url}-md.webp" srcset="${url}-sm.webp 736w, ${url}-md.webp 1700w, ${url}.webp ${width}w" sizes="(max-width:900px) 95vw, (max-width:1450px) 56vw, 840px" alt="${e(caption)}" width="${width}" height="${height}" decoding="async" loading="lazy" draggable="false">`
  }
  const options=groups.map(({name,view,cells})=>`<optgroup label="${e(name)}">${cells.map(c=>
    `<option value="${c.id}" data-view="${view}" data-start="${c.start}" data-end="${c.end}" data-volume="${c.volume}" data-carbon="${c.carbon}" data-water="${c.water}"${c===a23?' selected':''}>${c.id} · ${e(name)}</option>`).join('')}</optgroup>`).join('\n')
  const bankPrints=groups.map(({name,view,photo,count})=>{
    const p=byId.get(photo)
    return `<figure><a class="plate-link" href="../#photo/${photo}" aria-label="Enlarge ${e(p.title)}"><img src="../photos/${photo}-sm.webp" alt="${e(p.caption)}" width="${p.width}" height="${p.height}" loading="lazy"><span>${icon('expand')}</span></a>
      <figcaption><a class="link" href="../viewer/#${view}">${e(name)} ${icon('upRight')}</a>${count} tanks</figcaption></figure>`
  }).join('\n')
  return {
    JACKETS:image('cellcut','section-print')+'<div class="jacket-window">'+image('cellclosed','jacket-print')+'</div>',
    TANK_OPTIONS:options,
    BANK_PRINTS:bankPrints,
    POSITION:fmt(a23.start,3)+'–'+fmt(a23.end,3)+' m',
    LINER:fmt(a23.volume,3)+' m³',
    GRAPHITE:fmt(a23.carbon,0)+' kg',
    WATER:fmt(1000*a23.water,0)+' L',
    PORES:fmt(1000*a23.pores,0)+' L',
    FREE:fmt(1000*a23.free,0)+' L'
  }
}
