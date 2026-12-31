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
const model=document.getElementById('openModel')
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
 'loading':'#loadingplan','loading-closed':'#loadingplan?cargo=0&ramp=0',
 'bridge-seats':'#commandplan?bridgeSeats=1','workshop-seats':'#shopplan?shopSeats=1',
 'lift-stowed':'#boarding?lift=0','vehicle-bay-closed':'#loadingplan?cargo=0&ramp=0',
 'main':'#deckplan','tubes':'#overhead','engines':'#torchplan','side':'#section','armament':'#magazine','dorsal-closed':'#magazine?doors=0',
 'armament-16':'#magazine','compact-closed':'#magazine?doors=0'
}
for(const key of new Set([...views,...sheets,'armament-16','loading?shut=1&hatches=1'])){
  evaluate('readHash('+JSON.stringify(key)+')')
  const current=checkLink(key)
  if(expected[key])assert.equal(current,expected[key],key)
  if(key.startsWith('loading?'))assert.equal(current,'#loadingplan?ramp=0')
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
evaluate("readHash('main')")
for(const room of rooms){
  const url=evaluate("modelView('main',"+JSON.stringify(room)+")")
  assert.ok(viewRoute(url.split('#')[1]),room)
}
for(const [key,button,after] of [
  ['bridge','jumpState',expected['bridge-seats']],
  ['guest','berthState',expected['guest-night']],
  ['workshop','workshopState',expected['workshop-seats']],
  ['loading','hatchState','#loadingplan?cargo=0']
]){
  evaluate('readHash('+JSON.stringify(key)+')')
  const start=checkLink(key)
  document.getElementById(button).click()
  assert.equal(checkLink(key),after)
  document.getElementById(button).click()
  assert.equal(checkLink(key),start)
}
evaluate("readHash('main')")
assert.equal(document.querySelectorAll('#plan [data-gate]').length,59)
const testDoor=id=>document.querySelector('#plan [data-gate="'+id+'"]').getAttribute('data-open')
assert.equal(testDoor('bridgeP'),'1')
assert.equal(testDoor('storeS1'),'0')
document.getElementById('sealDoors').click()
assert.equal(testDoor('bridgeP'),'0')
assert.equal(testDoor('holdS'),'0')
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
assert(document.getElementById('sealDoors').hidden)
evaluate("planGate('fuelS');writeView();draw()")
assert.equal(testDoor('fuelS'),'1')
assert.equal(testDoor('fuelP'),'0')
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
assert.equal(checkLink('refuel'),'#refuel?open=fuelP,fuelS')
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
const byID=id=>document.getElementById(id)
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
  evaluate('readHash('+JSON.stringify(name)+')')
  const parts=new Set([...plan.querySelectorAll('[data-id]')].map(item=>item.dataset.id))
  const gates=new Set([...plan.querySelectorAll('[data-gate]')].map(item=>item.dataset.gate))
  const total=parts.size+gates.size
  assert.equal(byID('partsIndex').hidden,total===0,name)
  assert.equal(byID('partChoice').options.length,parts.size+1,name)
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

assert.match(byID('spec').textContent,/1,000 c jump.*10 g limit/)
assert.match(byID('ratings').textContent,/below 10⁻¹¹ s⁻² from entry through exit/)
assert.match(byID('ratings').textContent,/days at cruise/)
assert.match(evaluate("systemNote('jump')"),/Velocity retained/)
assert.match(evaluate("systemNote('engineP')"),/100 MN each · 200 MN combined · 10 g limit/)
assert.match(evaluate("systemNote('tankS1')"),/Combined tank/)
assert.match(byID('ratings').textContent,/meter them separately/)

// Exercise the file picker with a saved plan from before the flight rules.
const loadPlan=plan=>byID('file').onchange({target:{files:[{text:async()=>JSON.stringify(plan)}]}})
const currentPlan=()=>JSON.parse(evaluate('JSON.stringify(s)'))
const saved=currentPlan()
saved.name='Wayfarer'
saved.rooms.mess='Crew lounge'
saved.passage=1.7
saved.bayWidth=9.2
const legacy=structuredClone(saved)
legacy.systems.jump.cutoff=null
delete legacy.systems.jump.preservesInertialVelocity
legacy.systems.torch.burnProfile=null
await loadPlan(legacy)
assert.deepEqual(currentPlan(),saved)
const older=structuredClone(legacy)
older.systems.torch={type:'Plasma torch',sustainedG:20,powerSource:['p1','p2'],propellant:'Atmospheric gases',
  collection:['scoopP','scoopS'],fullTankEndurance:'Days',burnProfile:null}
delete older.fuel.storage
delete older.fuel.collection
older.fuel.gases=['Nitrogen','Helium','Hydrogen']
older.name='Peregrine'
await loadPlan(older)
saved.name=older.name
assert.deepEqual(currentPlan(),saved)
const invalid=structuredClone(saved)
invalid.name='Rejected'
invalid.systems.jump.cutoff.thresholdPerSecondSquared=1e-8
await loadPlan(invalid)
assert.deepEqual(currentPlan(),saved)

console.log('Verified',views.length,'drawings,',sheets.length,'poses,',rooms.length,'compartments and the live fitting buttons.')
window.close()
