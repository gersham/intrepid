// Exercise the published plan and its routes with the actual generated script.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {viewRoute} from '../viewer/routes.js'
import {drawingHash} from '../viewer/drawings.js'
import {presets} from '../viewer/presets.js'

const {Window} = createRequire(new URL('../viewer/package.json', import.meta.url))('happy-dom')
const source = readFileSync(new URL('../index.html',import.meta.url),'utf8')
const window = new Window({url:'https://example.invalid/intrepid/plans.html',settings:{
  disableJavaScriptFileLoading:true,disableCSSFileLoading:true,disableJavaScriptEvaluation:true,disableIframePageLoading:true
}})
const {document,location,history}=window
const script = source.match(/<script>([\s\S]+?)<\/script>/)[1]
document.write(source.replace(/<script>[\s\S]*?<\/script>/,''))
const context={document,window,location,history,URL,URLSearchParams,structuredClone,Blob}
const evaluate=script=>runInNewContext(script,context)
evaluate(script)
const {views,sheets,rooms}=evaluate('({views:Object.values(sheetViews).map(v=>v[0]),sheets:Object.keys(sheetPresets),rooms:Object.keys(s.rooms)})')
const byID=id=>document.getElementById(id)
const model=byID('openModel')
const checkLink=key=>{
  const url=new URL(model.href)
  assert.equal(url.pathname,'/intrepid/viewer/index.html')
  const routed=viewRoute(url.hash)
  assert.ok(routed,'Missing 3D camera for '+key+' at '+model.href)
  return url.hash
}
const expected={
 'guest-night':'#guest?bunks=1','guest':'#guest','quarters-night':'#quarters?bunks=1',
 'airframe':'#foredeck','refuel':'#refuel','gear':'#gear','gear-stowed':'#ventral','scoops':'#intake',
 'loading':'#loadingplan?ramp=0&load=freight','loading-closed':'#loadingplan?cargo=0&ramp=0&load=freight',
 'bridge-seats':'#commandplan?bridgeSeats=1','workshop-seats':'#shopplan?shopSeats=1',
 'lift-stowed':'#boarding?lift=0','vehicle-bay-closed':'#loadingplan?cargo=0&ramp=0',
 'main':'#deckplan','tubes':'#overhead','engines':'#torchplan','side':'#section','armament':'#magazine','dorsal-closed':'#magazine?doors=0',
 'escape-pod':'#lifeboat','launch-deck':'#probeplan','tankage':'#tankage',
 'armament-16':'#magazine','compact-closed':'#magazine?doors=0'
}
// Allow pending DOM events to release each large SVG before moving on.
for(const key of new Set([...views,...sheets,'armament-16','loading?shut=1&hatches=1'])){
  await new Promise(setImmediate)
  evaluate('readHash('+JSON.stringify(key)+')')
  const current=checkLink(key)
  if(expected[key])assert.equal(current,expected[key],key)
  if(key.startsWith('loading?'))assert.equal(current,'#loadingplan?ramp=0&load=freight')
  assert.ok(document.getElementById('plan').innerHTML.length>5000,key)
}
evaluate("readHash('airframe')")
for(const [feature,view] of Object.entries({dome:'foredeck',tipP:'wing',join:'rescuelid',tipS:'winghead',scoopS:'wingline'})){
  assert.equal(evaluate("modelView('airframe',"+JSON.stringify(feature)+")"),'viewer/index.html#'+view)
  const hash=drawingHash({id:view})
  assert.equal(hash,view==='foredeck'?'#airframe':'#airframe?view='+view)
  evaluate('readHash('+JSON.stringify(hash.slice(1))+')')
  assert.equal(checkLink(feature),'#'+view)
  const tile=document.querySelector('#plan [data-id="'+feature+'"]')
  assert.equal(tile.getAttribute('role'),'button')
  document.getElementById('plan').onkeydown({target:tile,key:'Enter',preventDefault(){}})
  assert.equal(document.querySelector('#plan [data-id="'+feature+'"]').getAttribute('aria-pressed'),'true')
  assert.equal(location.hash,hash)
}
evaluate("readHash('airframe?view=bad')")
assert.equal(checkLink('invalid feature'),'#foredeck')
// The picker counts each fitted jacket once. Only the isolated crew supply
// opens the bow camera, even though all 143 vessels contain water.
evaluate("readHash('tankage')")
const picker=byID('tankPicker'),tanks=JSON.parse(evaluate('JSON.stringify(tankage.cells)'))
const cameraByBank={A:'attictanks',F:'wingtanks',K:'keeltanks',T:'tailtanks',W:'water'}
const serviceNames={combined:'Carbon + water',fresh:'Crew water'}
assert.equal(tanks.length,143)
const csv=byID('tankCSV')
assert.equal(csv.hidden,false)
assert.equal(csv.download,'tankage.csv')
assert.ok(csv.href.startsWith('data:text/csv;charset=utf-8;base64,'))
const rows=Buffer.from(csv.href.split(',')[1],'base64').toString('utf8').trim().split(/\r?\n/)
assert.equal(rows.length,tanks.length+1)
assert.deepEqual(rows.slice(1).map(line=>line.split(',')[0]),tanks.map(c=>c.id))
for (const [i,c] of tanks.entries()){
 const fields=rows[i+1].split(',')
 assert.ok(Math.abs(Number(fields.at(-1))-c.massKg)<1e-5,c.id+' CSV mass')
 assert.ok(Math.abs(Number(fields[13])-c.water)<1e-7,c.id+' CSV water')
}
assert.equal(tanks.filter(c=>c.kind==='combined').length,137)
assert.equal(tanks.filter(c=>c.kind==='fresh').length,6)
assert.equal(tanks.filter(c=>c.bank==='Fixed tail').length,24)
assert.equal(picker.hidden,false)
assert.equal(picker.querySelectorAll('optgroup').length,5)
const options=[...picker.querySelectorAll('option')].filter(o=>o.value)
assert.deepEqual(options.map(o=>o.value).sort(),tanks.map(c=>c.id).sort())
assert.match(byID('area').textContent,/1,115\.140 t propellant/)
assert.match(byID('info').textContent,/Reference load.*1,116\.124 m³.*569\.223 t graphite.*545\.917 t water.*27,131 L.*574,032 L/)
assert.match(byID('plan').textContent,/30% GRAPHITE.*20% PORE WATER.*29% FREE WATER.*21% MARGIN/s)
assert.match(byID('plan').textContent,/9\.642 g.*9\.520 g/s)
assert.equal(drawingHash({id:'tankage'}),'#tankage')
const examples=new Map()
for(const c of tanks){
 const camera=cameraByBank[c.id[0]]
 assert.equal(evaluate(`modelView('tankage','${c.id}')`),'viewer/index.html#'+camera+'?tank='+c.id,c.id)
 assert.equal(camera==='water',c.kind==='fresh',c.id)
 assert.equal(options.find(o=>o.value===c.id).textContent,c.id+' · '+serviceNames[c.kind])
 const marks=document.querySelectorAll('#plan [data-id="'+c.id+'"][data-service="'+c.kind+'"]')
 assert.equal(marks.length,c.zone==='wing'?2:1,c.id)
 const combined=c.kind==='combined'
 const fractions=combined?{solid:.30,pores:.20,freeWater:.29,margin:.21}:{solid:0,pores:0,freeWater:.98,margin:.02}
 for(const [field,fraction] of Object.entries(fractions))assert.ok(Math.abs(c[field]-c.volume*fraction)<1e-8,c.id+' '+field)
 assert.ok(Math.abs(c.water-c.pores-c.freeWater)<1e-8,c.id)
 assert.ok(Math.abs(c.massKg-c.solid*1700-c.water*998.2)<1e-7,c.id)
 examples.set(camera+'/'+c.kind,c)
}
assert.equal(examples.size,5)
for(const c of examples.values()){
 const camera=cameraByBank[c.id[0]]
 assert.equal(drawingHash({id:camera}),'#tankage')
 assert.equal(drawingHash({id:camera,tank:c.id}),'#tankage?tank='+c.id)
 picker.value=c.id
 picker.dispatchEvent(new window.Event('change'))
 assert.equal(location.hash,'#tankage?tank='+c.id)
 assert.equal(checkLink(c.id),'#'+camera+'?tank='+c.id)
 evaluate("readHash('main')")
 assert(picker.hidden && csv.hidden)
 evaluate('readHash('+JSON.stringify('tankage?tank='+c.id)+')')
 assert.equal(picker.value,c.id)
 assert.equal(document.querySelectorAll('#plan [data-id="'+c.id+'"][aria-current="true"]').length,c.zone==='wing'?2:1)
 assert.equal(byID('name').value,c.id+' · '+c.bank)
 assert.equal(byID('area').textContent,c.volume.toFixed(3)+' m³ internal')
 assert.ok(byID('info').textContent.startsWith(serviceNames[c.kind]))
 assert.match(byID('info').textContent,c.kind==='combined'?/60% packing.*kg graphite.*kg water.*in the bed.*free.*margin/:/ L at 98% fill/)
 assert.match(byID('info').textContent,/ · STA /)
 assert.equal(checkLink(c.id),'#'+camera+'?tank='+c.id)
}
evaluate("readHash('tankage?tank=missing')")
assert.equal(picker.value,'')
assert.equal(checkLink('invalid tank'),'#tankage')
evaluate("readHash('tankage?tank=F01P&released=fuelS')")
assert.equal(checkLink('tank and released socket'),'#wingtanks?tank=F01P&open=fuelS')
assert.equal(evaluate('writeView();location.hash'),'#tankage?tank=F01P&released=fuelS')
picker.value=''
picker.dispatchEvent(new window.Event('change'))
assert.equal(location.hash,'#tankage?released=fuelS')
assert.equal(checkLink('cleared tank'),'#tankage?open=fuelS')
evaluate("readHash('main')")
for (const [room,camera] of Object.entries({storeP1:'store',storeS1:'stores',storeP2:'supplyp',storeS2:'supplys',join:'rescue'}))
  assert.equal(evaluate(`modelView('main','${room}')`),'viewer/index.html#'+camera)
assert.equal(evaluate("modelView('main','tankS1')"),'viewer/index.html#wingtanks')
for(const [room,camera] of [['probeP','orbitalout'],['probeS','orbitalprobe']]){
  for(const view of ['main','drones','side'])assert.equal(evaluate(`modelView('${view}','${room}')`),'viewer/index.html#'+camera)
  assert.ok(document.querySelector('#plan [data-id="'+room+'"]'))
  assert.equal(drawingHash({id:camera}),'#launch-deck')
}
for(const room of rooms){
  const url=evaluate("modelView('main',"+JSON.stringify(room)+")")
  assert.ok(viewRoute(url.split('#')[1]),room)
}
for(const [key,button,after] of [
  ['bridge','jumpState',expected['bridge-seats']],
  ['guest','berthState',expected['guest-night']],
  ['workshop','workshopState',expected['workshop-seats']],
  ['loading','hatchState','#loadingplan?cargo=0&ramp=0&load=freight']
]){
  await new Promise(setImmediate)
  evaluate('readHash('+JSON.stringify(key)+')')
  const start=checkLink(key)
  document.getElementById(button).click()
  assert.equal(checkLink(key),after)
  document.getElementById(button).click()
  assert.equal(checkLink(key),start)
}
evaluate("readHash('main')")
const planDoors=[...document.querySelectorAll('#plan [data-gate]')].map(e=>e.dataset.gate).sort()
assert.equal(planDoors.length,54)
assert.deepEqual(planDoors,Array.from(evaluate('doorInventory().map(g=>g.id)')).sort())
for(const id of ['guest-wc','storeP3','storeS3','holdP','holdS'])assert.ok(!planDoors.includes(id))
for(const id of ['storeP2','storeS2','shaftP1','shaftS1','shaftP2','shaftS2'])assert.ok(planDoors.includes(id))
const testDoor=id=>document.querySelector('#plan [data-gate="'+id+'"]').getAttribute('data-open')
assert.equal(testDoor('bridgeP'),'1')
assert.equal(testDoor('storeS1'),'0')
document.getElementById('sealDoors').click()
assert.equal(testDoor('bridgeP'),'0')
assert.equal(testDoor('stairS'),'0')
assert.equal(testDoor('crew'),'1')
assert.equal(viewRoute(checkLink('isolated')).changes.get('bridgeP'),false)
assert.match(evaluate("planGate('outerP')"),/open/)
assert.match(evaluate("planGate('innerP')"),/outer hatch/)
const link=evaluate("writeView();location.hash")
evaluate('readHash('+JSON.stringify(link.slice(1))+')')
assert.equal(testDoor('outerP'),'1')
assert.equal(testDoor('innerP'),'0')
document.getElementById('sealDoors').click()
assert.equal(testDoor('outerP'),'0')
assert.equal(testDoor('bridgeP'),'1')
assert.equal(checkLink('main'),'#deckplan')
for(const side of ['P','S']){
 const p='baylock'+side,s='stair'+side
 assert.equal(testDoor(p),'1')
 assert.equal(testDoor(s),'0')
 evaluate("planGate('"+s+"');writeView();draw()")
 assert.equal(testDoor(s),'1')
 assert.equal(testDoor(p),'0')
 const link=viewRoute(checkLink('main'))
 assert.equal(link.changes.get(p),false)
 assert.equal(link.changes.get(s),true)
 evaluate("planGate('"+p+"');writeView();draw()")
 assert.equal(testDoor(s),'0')
 assert.equal(testDoor(p),'1')
 for(const [area,camera] of [['store'+side+'4','torch'+side],['shaft'+side+'1','ladder'+side.toLowerCase()],[p,p]]){
  assert.equal(evaluate("modelView('main','"+area+"')"),'viewer/index.html#'+camera)
 }
}
evaluate("readHash('refuel')")
assert.equal(testDoor('fuelP'),'0')
assert.equal(testDoor('fuelS'),'0')
assert.match(byID('info').textContent,/Port P 01.*dry carbon.*Starboard S 02.*torch water/)
const socket=id=>[...document.querySelectorAll('#plan [data-gate="'+id+'"] text')].map(el=>el.textContent).join(' ')
assert.doesNotMatch(socket('fuelP')+socket('fuelS'),/DRY CARBON|TORCH WATER/)
assert(document.getElementById('sealDoors').hidden)
evaluate("planGate('fuelS');writeView();draw()")
assert.equal(testDoor('fuelS'),'1')
assert.equal(testDoor('fuelP'),'0')
assert.match(socket('fuelS'),/FUEL\s+\/\s+S 02 TORCH WATER/)
assert.doesNotMatch(socket('fuelP'),/DRY CARBON/)
assert.equal(checkLink('refuel'),'#refuel?open=fuelS')
const refuelLink=drawingHash({id:'refuel',landed:true,gates:[{id:'fuelS',kind:'fuel',closed:true,open:true}]})
assert.equal(refuelLink,'#refuel?released=fuelS')
evaluate('readHash('+JSON.stringify(refuelLink.slice(1))+')')
assert.equal(testDoor('fuelS'),'1')
const covers=document.getElementById('doorState')
assert(!covers.hidden)
covers.click()
assert.equal(checkLink('refuel'),'#refuel')
covers.click()
assert.equal(testDoor('fuelP'),'1')
assert.equal(testDoor('fuelS'),'1')
assert.match(socket('fuelP'),/FUEL\s+\/\s+P 01 DRY CARBON/)
assert.match(socket('fuelS'),/FUEL\s+\/\s+S 02 TORCH WATER/)
assert.equal(checkLink('refuel'),'#refuel?open=fuelP,fuelS')
const plantCovers=byID('canisterState')
assert(!plantCovers.hidden)
assert.equal(plantCovers.textContent,'Open rod covers')
assert.equal(testDoor('reactP'),'0')
plantCovers.click()
assert.equal(testDoor('reactP'),'1')
assert.equal(testDoor('reactS'),'1')
assert.equal(checkLink('plant covers'),'#canisters?open=fuelP,fuelS,reactP,reactS')
plantCovers.click()
assert.equal(testDoor('reactS'),'0')
assert.equal(testDoor('fuelP'),'1')
const fromPlant=drawingHash({id:'canisters',landed:true,gates:[{id:'reactP',kind:'fuel',closed:true,open:true}]})
assert.equal(fromPlant,'#refuel?view=canisters&released=reactP')
evaluate('readHash('+JSON.stringify(fromPlant.slice(1))+')')
assert.equal(testDoor('reactP'),'1')
assert.equal(testDoor('reactS'),'0')
assert.match(socket('reactP'),/ROD/)
assert.match(document.querySelector('#plan [data-gate="reactP"] title').textContent,/Diamond rod P 01/)
assert.equal(checkLink('rod port'),'#canisters?open=reactP')
evaluate("planGate('reactP');writeView();draw()")
assert.equal(location.hash,'#refuel?view=canisters')
assert.equal(checkLink('rod sealed'),'#canisters')
const known=new Set([...views,...sheets])
for(const preset of presets) {
  for (const down of [false,true]) {
    const hash=drawingHash({...preset,cargo:down,ramp:down,bunks:down,bridgeSeats:down,shopSeats:down,doors:down,lift:down})
    assert.ok(known.has(hash.slice(1).split('?')[0]),preset.id+' returns to an unknown drawing '+hash)
  }
}
for (const [id,flag,sheet,key] of [
  ['guest','bunks','guest-night','bunks'],['command','bridgeSeats','bridge-seats','bridgeSeats'],
  ['auxseat','shopSeats','workshop-seats','shopSeats']
]){
  const hash=drawingHash({id,[flag]:true})
  assert.equal(hash,'#'+sheet)
  evaluate('readHash('+JSON.stringify(sheet)+')')
  assert.equal(viewRoute(checkLink(sheet)).pose[key],true)
}
assert.match(evaluate("systemNote('magazineB')"),/vehicle bay/)
assert.match(byID('spec').textContent,/450 c jump.*10 g limit/)
assert.match(byID('ratings').textContent,/below 10⁻¹¹ s⁻² from entry through exit/)
assert.match(byID('ratings').textContent,/days at cruise/)
assert.match(byID('ratings').textContent,/90 days.*10\.4 kg of synthetic diamond.*100× thrust.*360 GW.*450 GW apiece/)
assert.match(byID('ratings').textContent,/2 × 100 MN.*200 MN.*9\.642 g.*9\.520 g/)
assert.match(byID('ratings').textContent,/field-induced matter conversion.*5\.2 kg diamond rod.*graphite pellets.*methane.*hydrogen/i)
assert.match(evaluate("systemNote('scoopP')"),/No hydrogen is stored/)
assert.match(evaluate("systemNote('tankP1')"),/flooded graphite bed/)
assert.match(evaluate("systemNote('jump')"),/Velocity retained/)
assert.match(evaluate("systemNote('engineP')"),/100 MN each.*200 MN total.*10 g flight-control limit/)

const plan=byID('plan')
const pick=(id,value)=>{
  const el=byID(id)
  el.value=value
  el.dispatchEvent(new window.Event('change',{bubbles:true}))
}
const key=(target,name)=>{
  let handled=false
  plan.onkeydown({target,key:name,preventDefault(){handled=true}})
  assert(handled,'Unrecognised key '+name)
}
for(const name of new Set([...views,...sheets])){
  await new Promise(setImmediate)
  evaluate('readHash('+JSON.stringify(name)+')')
  const parts=new Set([...plan.querySelectorAll('[data-id]')].map(item=>item.dataset.id))
  const gates=new Set([...plan.querySelectorAll('[data-gate]')].map(item=>item.dataset.gate))
  const total=parts.size+gates.size
  assert.equal(byID('partsIndex').hidden,name==='tankage'||total===0,name)
  assert.equal(byID('partChoice').options.length,name==='tankage'?1:parts.size+1,name)
  assert.equal(byID('gateChoice').options.length,gates.size,name)
  assert.equal(plan.getAttribute('role'),'group')
  assert.equal(plan.querySelectorAll('[role="button"]').length,total,name)
  assert.equal(plan.querySelectorAll('[tabindex="0"]').length,Number(!!total),name)
  for(const target of plan.querySelectorAll('[role="button"]')){
    const label=target.getAttribute('aria-label')
    assert(label && !/undefined|null/.test(label),name)
    assert(['true','false'].includes(target.getAttribute('aria-pressed')))
  }
  for(const id of parts){
    const hash=evaluate('modelView(detail,'+JSON.stringify(id)+')').split('#')[1]
    assert(viewRoute(hash),name+' / '+id)
  }
}
evaluate("readHash('main')")
const tabbable=()=>plan.querySelector('[tabindex="0"]')
const firstPart=tabbable()
key(firstPart,'ArrowRight')
assert.notEqual(tabbable(),firstPart)
key(tabbable(),'ArrowLeft')
assert.equal(tabbable(),firstPart)
key(firstPart,'End')
assert.equal(tabbable(),[...plan.querySelectorAll('[role="button"]')].at(-1))
key(tabbable(),'Home')
assert.equal(tabbable(),firstPart)
key(plan.querySelector('[data-id="med"]'),'Enter')
assert.equal(tabbable().dataset.id,'med')
assert.equal(byID('partChoice').value,'med')
assert.equal(byID('partLink').href,model.href)
assert.match(byID('partFacts').textContent,/Med bay/)
pick('partChoice','guest')
assert.equal(checkLink('guest'),'#guest')
assert.equal(byID('partLink').href,model.href)
key(plan.querySelector('[data-gate="bridgeP"]'),' ')
assert.equal(tabbable().dataset.gate,'bridgeP')
assert.equal(tabbable().getAttribute('aria-pressed'),'false')
assert.equal(byID('gateChoice').value,'bridgeP')
assert.equal(viewRoute(checkLink('after sealing')).changes.get('bridgeP'),false)
byID('toggleGate').click()
assert.equal(plan.querySelector('[data-gate="bridgeP"]').dataset.open,'1')
assert.equal(byID('gateChoice').value,'bridgeP')
evaluate("readHash('refuel')")
pick('gateChoice','fuelS')
byID('toggleGate').click()
assert.equal(checkLink('cover'),'#refuel?open=fuelS')
assert.equal(byID('gateChoice').value,'fuelS')
assert.equal(byID('toggleGate').textContent,'Close cover')


evaluate("readHash('tankage')")
assert.equal(plan.querySelectorAll('[aria-hidden="true"][data-service]').length,34)
assert.equal(plan.querySelectorAll('[data-service][role="button"]').length,143)
for (const id of ['A23C','F01P','T12C','K01C','W01C']){
 const mark=plan.querySelector('[data-id="'+id+'"]')
 assert.ok(mark.getAttribute('aria-label').includes('m³ internal'))
 key(mark,'Enter')
 assert.equal(tabbable().dataset.id,id)
 assert.equal(picker.value,id)
 assert.equal(tabbable().getAttribute('aria-pressed'),'true')
 assert.equal(location.hash,'#tankage?tank='+id)
 assert.equal(viewRoute(checkLink(id)).pose.tank,id)
}
evaluate("readHash('main')")

// Exercise the file picker with a saved plan from before the flight rules.
const loadPlan=plan=>byID('file').onchange({target:{files:[{text:async()=>JSON.stringify(plan)}]}})
const currentPlan=()=>JSON.parse(evaluate('JSON.stringify(s)'))
const saved=currentPlan()
saved.name='Wayfarer'
saved.rooms.mess='Crew lounge'
saved.passage=1.7
saved.bayWidth=11.2
const paired=structuredClone(saved)
paired.systems.power={plants:2,maxGWEach:450,conversion:.99999999,antimatterKg:5.2,matterKg:5.2}
paired.systems.torch.powerPlantType='Matter–antimatter'
await loadPlan(paired)
assert.deepEqual(currentPlan(),saved)
const partial=structuredClone(paired)
delete partial.systems.power.antimatterKg
delete partial.systems.power.matterKg
await loadPlan(partial)
assert.deepEqual(currentPlan(),saved)
for(const [source,updates] of [[paired,{matterKg:7}],[saved,{rodKgEach:6}],
                              [saved,{fuel:'Graphite'}],[paired,{rodKgEach:5.2}]]){
 const changed=structuredClone(source)
 changed.name='Invalid power plant'
 Object.assign(changed.systems.power,updates)
 await loadPlan(changed)
 assert.deepEqual(currentPlan(),saved)
}
const preRefit=structuredClone(saved)
delete preRefit.overhaulDeck
delete preRefit.missionBays[0].rise
delete preRefit.engine.exitInset
preRefit.engine.nozzle=5.5
await loadPlan(preRefit)
assert.deepEqual(currentPlan(),saved)
// A plan saved between the nozzle extension and the sloped deck used a
// scalar roof height and stepped the second pack up above the first.
const stepped=structuredClone(saved)
stepped.name='Meridian'
stepped.overhaulDeck=6.06
stepped.magazine={host:'eng',station:58,width:3.98,length:4.44,base:2.88,
 roof:5.45,missileLength:2,doors:4,perDoor:9,doorSpan:[1.9,2.1],pitch:[.605,.665]}
stepped.missionBays=[
 {id:'A',station:58,rise:.207,default:'missiles',host:'eng'},
 {id:'B',station:72.4,rise:1.6,default:'missiles',host:'bay'}
]
delete stepped.rooms.magazineC
delete stepped.engine.exitInset
await loadPlan(stepped)
assert.deepEqual(currentPlan(),{...saved,name:'Meridian'})
const legacy=structuredClone(saved)
delete legacy.roofLift
delete legacy.reactantPorts
delete legacy.systems.peakAllocation
legacy.systems.jump.ratingC=1000
delete legacy.systems.jump.nominalDays
delete legacy.systems.power
delete legacy.systems.jump.drawGW
delete legacy.systems.jump.usesTorchPropellant
delete legacy.tubes.bow
delete legacy.maintenanceBots
legacy.accommodation.guest.ensuite=[.8,22.35,2.69,24.326]
for(const side of ['P','S']) for(const k of [1,2,3])legacy.rooms['store'+side+k]='Store '+side+k
delete legacy.freight
delete legacy.cargoFore
legacy.bayWidth=9.2
legacy.bayHeight=5
legacy.cargoEnd=77.25
legacy.engine.offset=11.3
legacy.systems.jump.cutoff=null
delete legacy.systems.jump.preservesInertialVelocity
legacy.systems.torch.burnProfile=null
legacy.systems.torch.propellant='Atmospheric gases'
legacy.systems.torch.sustainedG=20
for(const key of ['units','thrustMNEach','reference','directFeed','powerPlantType'])delete legacy.systems.torch[key]
delete legacy.fuel.collection
delete legacy.fuel.storage
legacy.fuel.gases=['Nitrogen','Helium','Hydrogen']
await loadPlan(legacy)
assert.deepEqual(currentPlan(),saved)
const invalid=structuredClone(saved)
invalid.name='Rejected'
invalid.systems.jump.cutoff.thresholdPerSecondSquared=1e-8
await loadPlan(invalid)
assert.deepEqual(currentPlan(),saved)
const overfilled=structuredClone(saved)
overfilled.fuel.storage.waterFill=1
await loadPlan(overfilled)
assert.deepEqual(currentPlan(),saved)

console.log('Verified',views.length,'drawings,',sheets.length,'poses,',rooms.length,'compartments,',tanks.length,'tanks and the live fitting buttons.')
window.close()
