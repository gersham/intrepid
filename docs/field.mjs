// The build and the browser use these same models. Masses are tonnes unless marked.
export const giants = {
  jupiter: {name:'Jupiter', methane:0.20, hydrogen:0.86},
  saturn:  {name:'Saturn', methane:0.47, hydrogen:0.90},
  neptune: {name:'Neptune', methane:5.00, hydrogen:0.85}
}

const H2=2.016, He=4.003, C=12.011, CH4=C+2*H2
// hydrogen is the mole fraction within the non-methane carrier gas.
export function assay(planet, methanePercent=giants[planet].methane) {
  const x=methanePercent/100, h=giants[planet].hydrogen
  const mean=x*CH4+(1-x)*(h*H2+(1-h)*He)
  return {mean, carbon:x*C/mean, methane:x*CH4/mean, freeH2:(1-x)*h*H2/mean}
}

// Each propulsion tank has a screened pellet bed and a separate liquid pickup.
// The packing limit leaves insufficient clearance for the tank fittings.
export const refit={volume:1126.384132,crewWater:27.130566,bedFraction:.50,packing:.60,
  waterFill:.98,graphiteDensity:1.70,waterDensity:.9982}
export const example={loadCase:'reference',volume:300,planet:'neptune',methane:5,capture:90,
  waterYield:45,crew:false,payload:0}
// Embed the flight ratings in both guides so the browser needs no additional
// requests. The build and the tests read the same values from the ship file.
function readRatings() {
  if(typeof document!=='undefined')
    return JSON.parse(document.getElementById('guide-module').dataset.ratings)
  const fs=process.getBuiltinModule('node:fs')
  const {systems}=JSON.parse(fs.readFileSync(new URL('../ship.json',import.meta.url),'utf8'))
  const pick=(record,...keys)=>Object.fromEntries(keys.map(k=>[k,record[k]]))
  return {
    power:pick(systems.power,'plants','maxGWEach','conversion','fuel','rodKgEach'),
    jump:pick(systems.jump,'ratingC','drawGW','nominalDays'),
    peakAllocation:pick(systems.peakAllocation,'defenceGW','servicesGW'),
    torch:pick(systems.torch,'units','thrustMNEach','sustainedG'),
    reference:pick(systems.torch.reference,'dryTonnes','plantsTW','drawGW','jetEfficiency','thrustGain','reserve')
  }
}
export const ratings=readRatings()
export const {power,jump,torch,reference,peakAllocation}=ratings
// All fuel readings are ship totals. Each isolated plant takes its own rod offline.
export const capacityKg=power.plants*power.rodKgEach
export const supplied=power.plants*power.maxGWEach/1000 // TW at the bus
export const torchTW=reference.drawGW/1000 // the pair's electrical demand
export const jetTW=torchTW*reference.jetEfficiency
export const effectiveTW=jetTW*reference.thrustGain
const gravity=9.80665, effectiveW=effectiveTW*1e12
const maxThrust=torch.units*torch.thrustMNEach*1e6
export function thrustPlan(wetTonnes){
  const kg=wetTonnes*1000, cap=torch.sustainedG*gravity
  const thrust=Math.min(maxThrust,kg*cap)
  const exhaust=2*effectiveW/thrust
  const rate=thrust/exhaust
  return {wetTonnes,thrust,exhaust,rate,acceleration:thrust/kg/gravity,
    untilCap:Math.max(0,(kg-maxThrust/cap)/rate)}
}
export function stores(loadCase,volume){
  const v=loadCase==='study'?volume:refit.volume
  // At the packing limit both nominal allocations grow by 25%.
  // Only solid graphite displaces water. Flooded voids are part of the water load.
  const bed=v*refit.bedFraction*(loadCase==='bound'?1.25:1)
  const solid=bed*refit.packing
  const pores=bed-solid, liquid=bed*refit.waterFill
  const free=liquid-pores, margin=v-solid-liquid
  return {v,bed,solid,pores,liquid,free,margin}
}
export function loadPlan(settings=example) {
  const {loadCase,volume,planet,methane,capture,waterYield,crew,payload}=settings
  const space=stores(loadCase,volume)
  const water=space.liquid*refit.waterDensity
  const carbon=space.solid*refit.graphiteDensity
  const crewMass=crew?refit.crewWater*refit.waterDensity:0
  const flight=thrustPlan(reference.dryTonnes+water+carbon+crewMass+payload)
  const gas=assay(planet,methane)
  const rawWater=water/(waterYield/100)
  // 100 t/h of ambient gas, 5 t/h pure methane and 20 t/h raw water.
  // Assume steady operation and complete conversion of captured methane.
  const feed=carbon*CH4/C
  const rawGas=feed/(gas.methane*capture/100)
  const intakeHours=rawGas/100, crackingHours=feed/5
  return {space,water,carbon,crewMass,flight,total:water+carbon,feed,hydrogen:feed-carbon,rawGas,
    recovered:carbon*1000/rawGas,carbonHours:Math.max(intakeHours,crackingHours),
    limiter:crackingHours>intakeHours?'Methane cracker':'Gas separator',
    rawWater,brine:rawWater-water,waterHours:rawWater/20}
}

// Above the switch mass the torches are thrust limited. After the governor
// engages, reciprocal mass rises linearly at a fixed acceleration.
const departure=loadPlan().flight
function tankSeconds(accelG,reserve) {
  const start=departure.wetTonnes*1000
  const dry=reference.dryTonnes*1000
  const end=dry+(start-dry)*reserve
  const a=accelG*gravity
  const transition=Math.max(end,Math.min(start,maxThrust/a))
  const ramp=(start-transition)/departure.rate
  return ramp+2*effectiveW*(1/end-1/transition)/a**2 // seconds
}
// The throttle holds the specified torch input. An additional watch load
// affects plant endurance without changing the exhaust.
export function torchLimits(accelG,reserve=reference.reserve,watchGW=0) {
  const tanks=tankSeconds(accelG,reserve)
  const feed=plantFeed(torchTW+watchGW/1000).mg/1e6
  const plants=capacityKg*(1-reserve)/feed
  const seconds=Math.min(tanks,plants)
  return {seconds,tanks,plants,usedKg:seconds*feed}
}
export function endurance(accelG,reserve=reference.reserve) {
  return torchLimits(accelG,reserve).seconds
}
export function burnAt(seconds) {
  const start=departure.wetTonnes*1000
  const switchMass=start-departure.rate*departure.untilCap
  const mass=seconds<=departure.untilCap ? start-seconds*departure.rate :
    1/(1/switchMass+(seconds-departure.untilCap)*(gravity*torch.sustainedG)**2/(2*effectiveW))
  return thrustPlan(mass/1000)
}
export function burnText(seconds) {
  const b=burnAt(seconds)
  return {burnTime:fmt(seconds,0)+' s',burnForce:fmt(b.thrust/1e6,1)+' MN',
    burnSpeed:fmt(b.exhaust/1000,2)+' km/s',burnRate:fmt(b.rate,0)+' kg/s',
    burnMass:fmt(b.wetTonnes,1)+' t',burnG:fmt(b.acceleration,2)+' g',
    governor:seconds<departure.untilCap?'Thrust limit':'Acceleration limit'}
}
export const chartFloor=Math.floor(burnAt(240).thrust/1e6/5)*5
export function burnCoords(seconds) {
  const b=burnAt(seconds)
  return {x:84+seconds*1.6, upper:104-(b.acceleration-9.5)*120,
    lower:247-(b.thrust/1e6-chartFloor)*72/(maxThrust/1e6-chartFloor)}
}

export const c=299792458 // m/s
const daysPerYear=365.25
export const stepKm=c/1000*jump.ratingC/1e6
export const routeHours=4.25*daysPerYear*24/jump.ratingC
export function plantFeed(busTW=supplied) {
  const released=busTW/power.conversion
  return {released,lossKW:released*(1-power.conversion)*1e9,mg:released*1e12/(c*c)*1e6}
}

const kgPerTWh=plantFeed(1).mg*3600/1e6
const jumpKgDay=jump.drawGW*24/1000*kgPerTWh
// Watch loads run continuously. The field and the torch pair draw separately.
// The three legs occupy separate intervals. Only rods on line are available.
export const patrol={jumpDays:30,coastDays:0,watchGW:0,burnMinutes:0,reserve:20}
export const nominal={...patrol,jumpDays:jump.nominalDays,reserve:0}
export const patrolOrder={...patrol,watchGW:10,burnMinutes:15}
export const peakOrder={...nominal,jumpDays:0,watchGW:peakAllocation.defenceGW+peakAllocation.servicesGW,burnMinutes:15}
export function passage(settings=patrol) {
  const {jumpDays,coastDays,watchGW,burnMinutes,reserve,online=power.plants}=settings
  if(!Number.isInteger(online)||online<1||online>power.plants)
    return {error:'Select one or both power plants.'}
  const availableKg=online*power.rodKgEach
  if(![jumpDays,coastDays,watchGW,burnMinutes,reserve].every(Number.isFinite) ||
    jumpDays<0 || coastDays<0 || watchGW<0 || burnMinutes<0)
    return {error:'Fill in each entry. Use zero for any leg or load you can omit.'}
  if(!Number.isInteger(reserve) || reserve<0 || reserve>99)
    return {error:'Enter a whole reserve percentage from 0 to 99.'}
  const busGW=online*power.maxGWEach
  if(watchGW>busGW)
    return {error:`Watch loads exceed the ${fmt(busGW,0)} GW bus limit.`}
  if(burnMinutes>0 && watchGW+reference.drawGW>busGW)
    return {error:`The torches need ${reference.drawGW} GW. Reduce watch loads to ${fmt(busGW-reference.drawGW,0)} GW or less.`}
  if(jumpDays>0 && watchGW+jump.drawGW>busGW)
    return {error:`The jump drive needs ${jump.drawGW} GW. Reduce watch loads to ${fmt(busGW-jump.drawGW,0)} GW or less.`}
  const burnHours=burnMinutes/60, hours=(jumpDays+coastDays)*24+burnHours
  if(hours===0)return {error:'Enter time in jump, on the coast or under thrust.'}
  const watch=hours*watchGW/1000, burn=burnHours*torchTW, field=jumpDays*24*jump.drawGW/1000
  const energy=watch+burn+field // TWh drawn at the electrical bus
  const used=energy*kgPerTWh, load=used/(1-reserve/100)
  const distance=jumpDays*jump.ratingC/daysPerYear
  if(![hours,energy,distance,load].every(Number.isFinite))return {error:'Enter a shorter passage.'}
  // Keep the entered coast and burn times when solving for available jump time.
  const fixed=((coastDays*24+burnHours)*watchGW/1000+burn)*kgPerTWh
  const allowed=availableKg*(1-reserve/100)
  const dayCost=jumpKgDay+watchGW*24/1000*kgPerTWh
  const jumpAvailable=watchGW+jump.drawGW<=busGW
  const maxJumpDays=jumpAvailable?Math.max(0,allowed-fixed)/dayCost:0
  const balance=availableKg-used
  // Compare unrounded inventories. Suppress floating-point noise at equality.
  const tolerance=1e-12
  const state=balance < -tolerance?'short':used>allowed+tolerance?'reserve':'clear'
  return {hours,distance,averageTW:energy/hours,state,maxJumpDays,availableKg,online,
    balance:Math.abs(balance)<tolerance?0:balance,allowed,
    onWatch:watch*kgPerTWh,onBurn:burn*kgPerTWh,inJump:field*kgPerTWh,
    used,remaining:load-used,load}
}
export function passageText(settings=patrol,p=passage(settings)) {
  if(p.error)return p
  const mass=(kg,minimum=false)=>{
    if(kg===0)return '0 g'
    const [factor,digits,unit]=kg<.001?[1e6,2,' mg']:kg<1?[1000,2,' g']:[1,4,' kg']
    const amount=kg*factor, precision=10**digits
    return fmt(minimum?Math.ceil(amount*precision)/precision:amount,digits)+unit
  }
  const minutes=Math.floor(p.maxJumpDays*1440)
  const duration=fmt(Math.floor(minutes/1440),0)+' d '+fmt(Math.floor(minutes%1440/60),0)+' h '+fmt(minutes%60,0)+' min'
  const fuelStatus=p.state==='short'?'Fuel exhausted before arrival':
    p.state==='reserve'?'Below the selected reserve':'Within capacity'
  const left=p.balance<0?mass(-p.balance,true)+' short':
    mass(p.balance)+' left ('+fmt(p.balance/p.availableKg*100,1)+'%)'
  const average=p.averageTW<.001?fmt(p.averageTW*1e6,2)+' MW':fmt(p.averageTW*1e3,2)+' GW'
  return {fuelStatus,fullBalance:left,availableTime:duration,onlineMass:fmt(p.availableKg,1)+' kg',
    perRod:mass(p.load/p.online,true),
    patrolTime:p.hours<1?fmt(p.hours*60,2)+' min':fmt(p.hours,2)+' h',
    jumpRange:fmt(p.distance,2)+' ly',averagePower:average,
    watchFuel:mass(p.onWatch),burnFuel:mass(p.onBurn),jumpFuel:mass(p.inJump),
    expended:mass(p.used),remaining:mass(p.remaining),required:mass(p.load,true),
    reserveTarget:fmt(settings.reserve,0)+'%'}
}

export const threshold=1e-11
export const radius=mu=>Math.cbrt(2*mu/threshold) // mu in km³/s²
export const earth=radius(398600.435507), moon=radius(4902.800118)
export const separation=384400
// Frozen positions illustrate one geometric test, never a flight clearance.
export const tracks={
  lunar:   {name:'Lunar run', start:7000, end:separation-1900, y:0,
    note:'Earth’s zone covers the entire track. Use the torches for departure and braking.'},
  chord:   {name:'Shortcut',start:-540000,end:540000,y:276000,
    note:'Entry and exit are clear. The track cuts through Earth’s exclusion zone. Move the crossing farther north.'},
  tangent: {name:'Tangent',start:-540000,end:540000,y:earth,
    note:'The track grazes Earth’s boundary. The interlock trips at contact. Shift the track north and check again.'},
  outside: {name:'Outer track',start:-540000,end:540000,y:505000,
    note:'The track passes north of both zones. Check the rest of the system against the departure ephemeris before engaging the drive.'}
}
export function clearance(track) {
  const {start,end,y}=track
  const proximity=(x,r)=>{
    const nearest=Math.min(end,Math.max(start,x))
    return Math.hypot(nearest-x,y)-r
  }
  const a=proximity(0,earth), b=proximity(separation,moon)
  return {earth:a,moon:b,clear:a>0 && b>0}
}

export const fmt=(n,decimals=1)=>n.toLocaleString('en-US',{
  minimumFractionDigits:decimals,maximumFractionDigits:decimals
})
export function loadText(settings) {
  const l=loadPlan(settings)
  const hours=t=>fmt(t,1)+' h'
  const mass=t=>fmt(t,1)+' t'
  const volume=n=>fmt(n,3)+' m³'
  const {v,bed,solid,pores,liquid,free,margin}=l.space
  const {wetTonnes,thrust,rate,acceleration,untilCap}=l.flight
  return {
    volume:fmt(v,settings.loadCase==='study'?0:3)+' m³',
    bed:volume(bed),solid:volume(solid),pores:volume(pores),liquidSpace:volume(liquid),
    free:volume(free),margin:volume(margin),payload:mass(settings.payload),crewMass:mass(l.crewMass),
    wet:mass(wetTonnes),thrust:fmt(thrust/1e6,1)+' MN',rate:fmt(rate,0)+' kg/s',
    acceleration:fmt(acceleration,2)+' g',untilCap:untilCap>0?fmt(untilCap,1)+' s':'At cap',
    water:mass(l.water),carbon:mass(l.carbon),total:mass(l.total),gas:mass(l.rawGas),
    methaneFeed:mass(l.feed),byproduct:mass(l.hydrogen),liquid:mass(l.rawWater),reject:mass(l.brine),
    carbonTime:hours(l.carbonHours),waterTime:hours(l.waterHours),limiter:l.limiter,
    carbonYield:fmt(l.recovered,1)+' kg/t',methane:fmt(settings.methane,2)+'%',
    capture:fmt(settings.capture,0)+'%', waterYield:fmt(settings.waterYield,0)+'%',
    world:giants[settings.planet].name
  }
}
export function powerText() {
  const {lossKW,mg}=plantFeed()
  const hourly=jumpKgDay*1000/24
  const rated=passage(nominal)
  const survey=torchLimits(.5,0)
  const torchMg=plantFeed(torchTW).mg
  const month=passage()
  return {monthRange:fmt(month.distance,2)+' light-years',monthUse:fmt(month.used*1000,0)+' g',
    monthOrder:fmt(Math.ceil(month.load*1000),0)+' g',quarterHour:fmt(torchMg*.9,2)+' g',
    watchMonth:fmt(kgPerTWh*24*patrol.jumpDays,2)+' g',
    patrolBalance:fmt(1000*(4-passage(patrolOrder).used),0)+' g',
    peakUse:fmt(passage(peakOrder).used*1000,2)+' g',
    nominalRange:fmt(rated.distance,2)+' light-years',nominalUse:fmt(rated.used,3)+' kg',
    nominalLeft:fmt(rated.balance*1000,0)+' g',nominalPercent:fmt(rated.balance/capacityKg*100,1)+'%',
    emptyDays:fmt(rated.maxJumpDays,2)+' days',reserveDays:fmt(passage().maxJumpDays,2)+' days',
    fullBusHours:fmt(capacityKg*1e6/mg/3600,2)+' h',tankHours:fmt(survey.tanks/3600,2)+' h',
    torchHours:fmt(survey.plants/3600,2)+' h',torchPerHour:fmt(torchMg*3.6,3)+' g/h',
    surveyMass:fmt(survey.usedKg,3)+' kg',
    efficiency:fmt(power.conversion*100,6)+'%',feed:fmt(mg,2)+' mg/s',
    perPlant:fmt(mg/power.plants,3)+' mg/s',perHour:fmt(mg*3.6,3)+' g/h',electric:fmt(supplied*1000,0)+' GW',lost:fmt(lossKW,1)+' kW',
    jumpDay:fmt(hourly*24,2)+' g',jumpPerLy:fmt(hourly*24*daysPerYear/jump.ratingC,2)+' g',
    crossingFuel:fmt(hourly*routeHours,2)+' g',switchTime:fmt(departure.untilCap,2)+' s',
    fullRate:fmt(departure.rate,2)+' kg/s',exhaust:fmt(departure.exhaust/1000,0)+' km/s',endForce:burnText(240).burnForce,
    stepLength:fmt(stepKm,7)+' km',secondDistance:fmt(stepKm*1e6,1)+' km',
    fourSteps:fmt(stepKm*4,2)+' km',maxMinutes:fmt(endurance(torch.sustainedG)/60,2)+' minutes'}
}
export function stepText(n) {
  return {ticks:n+' µs',distance:fmt(n*stepKm,7)+' km',drift:fmt(n*2,0)+' cm'}
}
export function routeText(id) {
  const track=tracks[id], result=clearance(track)
  function margin(d) {
    if(d===0)return 'On the limit'
    return fmt(Math.abs(d),0)+' km '+(d>0?'outside':'inside')
  }
  return {verdict:result.clear?'Clear of both':'Jump inhibited',earthGap:margin(result.earth),
    moonGap:margin(result.moon),routeNote:track.note}
}
// One SVG unit equals 2,000 km. Origin is the centre of Earth.
export function routeCoords(id) {
  const {start,end,y}=tracks[id]
  return {from:290+start/2000,to:290+end/2000,y:280-y/2000}
}
// Keep the registered exposures on one fixed canvas. The native range owns
// keyboard, touch and pointer input, including Home, End and small steps.
function mountInspection(doc){
  const one=selector=>doc.querySelector(selector)
  const split=one('#tank-split'), frame=one('.compare-print')
  const choices=Array.from(doc.querySelectorAll('[data-split]'))
  const reveal=()=>{
    const pct=Number(split.value)
    frame.style.setProperty('--split',pct+'%')
    split.setAttribute('aria-valuetext',pct+'% jacket, '+(100-pct)+'% section')
    for(const button of choices){
      const active=button.dataset.split==='62'?pct>0&&pct<100:pct===Number(button.dataset.split)
      button.setAttribute('aria-pressed',String(active))
    }
  }
  split.addEventListener('input',reveal)
  for(const button of choices)button.addEventListener('click',()=>{
    split.value=button.dataset.split
    reveal()
  })
  reveal()

  const picker=one('#tank-code'), plan=one('#tank-plan'), model=one('#tank-view')
  picker.value=picker.querySelector('option[selected]').value
  function inspect(){
    const option=picker.options[picker.selectedIndex]
    if(!option)return
    const {value:id,dataset:t}=option
    const fresh=id.startsWith('W')
    one('#tank-name').textContent=option.textContent
    one('#tank-position').textContent=fmt(+t.start,3)+'–'+fmt(+t.end,3)+' m'
    one('#tank-volume').textContent=fmt(+t.volume,3)+' m³'
    one('#carbon-row').hidden=fresh
    one('#tank-carbon').textContent=fmt(+t.carbon,0)+' kg'
    one('#water-use').textContent=fresh?'Crew water':'Torch water'
    one('#tank-water').textContent=fmt(1000*t.water,0)+' L'
    model.hash=t.view+'?tank='+id
    plan.hash='tankage?tank='+id
    model.querySelector('span').textContent=id+' in 3D'
    plan.querySelector('span').textContent=id+' on plan'
  }
  picker.addEventListener('change',inspect)
  inspect()
}

function mountPassage(doc,write) {
  const form=doc.getElementById('passage-form')
  const controls=Object.keys(patrol).map(key=>form.querySelector('[name="'+key+'"]'))
  const note=doc.getElementById('passage-note'), result=doc.getElementById('passage-result')
  const jumpUnit=form.querySelector('[name="jumpUnit"]')
  const watchUnit=form.querySelector('[name="watchUnit"]')
  const burnUnit=form.querySelector('[name="burnUnit"]')
  const jumpUnits={days:1,hours:24,ly:jump.ratingC/daysPerYear}
  const online=form.querySelector('[name="online"]')
  const watchUnits={GW:1,MW:1000,percent:100/(power.maxGWEach*Number(online.value))}
  const burnUnits={min:1,hours:1/60}
  // Keep the entered quantity exact until the operator edits it. A rounded
  // display of 800 GW in percent, for instance, can exceed the bus limit.
  const original={}
  function update(){
    const entries=Object.fromEntries(controls.map(el=>[el.name,el.value.trim()===''?NaN:Number(el.value)]))
    entries.jumpDays=original.jumpDays??entries.jumpDays/jumpUnits[jumpUnit.value]
    entries.watchGW=original.watchGW??entries.watchGW/watchUnits[watchUnit.value]
    entries.burnMinutes=original.burnMinutes??entries.burnMinutes/burnUnits[burnUnit.value]
    entries.online=Number(online.value)
    const trip=passage(entries)
    const t=passageText(entries,trip)
    note.textContent=t.error||''
    note.hidden=!t.error
    result.hidden=!!t.error
    if(!t.error){
      const {state,balance}=trip
      result.dataset.state=state
      const gauge=doc.getElementById('fuel-gauge')
      gauge.style.setProperty('--balance',Math.max(0,balance/trip.availableKg)*100+'%')
      gauge.style.setProperty('--reserve',entries.reserve+'%')
      write(t)
    }
  }
  // Changing units must not change the voyage.
  function switchUnits(control,units,name){
    const field=form.querySelector('[name="'+name+'"]')
    let previous=control.value
    field.addEventListener('input',()=>{delete original[name]})
    control.addEventListener('change',()=>{
      if(field.value!==''){
        original[name]??=Number(field.value)/units[previous]
        field.value=String(Number((original[name]*units[control.value]).toPrecision(10)))
      }
      previous=control.value
      update()
    })
    return ()=>{previous=control.value;delete original[name]}
  }
  const resetJump=switchUnits(jumpUnit,jumpUnits,'jumpDays')
  const resetWatch=switchUnits(watchUnit,watchUnits,'watchGW')
  const resetBurn=switchUnits(burnUnit,burnUnits,'burnMinutes')
  // Preserve the watch load in watts if a plant trips while viewing percentages.
  function setCapacity(){
    const watch=form.querySelector('[name="watchGW"]')
    const percent=watchUnit.value==='percent' && watch.value!==''
    if(percent)original.watchGW??=Number(watch.value)/watchUnits.percent
    watchUnits.percent=100/(power.maxGWEach*Number(online.value))
    if(percent)watch.value=String(Number((original.watchGW*watchUnits.percent).toPrecision(10)))
  }
  online.addEventListener('change',()=>{setCapacity();update()})
  for(const el of controls)el.addEventListener('input',update)
  form.addEventListener('submit',e=>{e.preventDefault();update()})
  function apply(entries){
    form.reset()
    resetJump()
    resetWatch()
    resetBurn()
    setCapacity()
    for(const field of controls)field.value=String(entries[field.name])
    update()
  }
  doc.getElementById('restore-patrol').onclick=()=>apply(patrol)
  doc.getElementById('apply-nominal').onclick=()=>apply(nominal)
  for(const [id,order] of [['apply-patrol',patrolOrder],['apply-peak',peakOrder]]){
    doc.getElementById(id).onclick=()=>{
      apply(order)
      result.focus()
    }
  }
  update()
}

export function mountGuide(doc) {
  const one=selector=>doc.querySelector(selector)
  const all=selector=>Array.from(doc.querySelectorAll(selector))
  const choice=name=>all('[name="'+name+'"]').find(el=>el.checked).value
  function write(values) {
    for(const [key,value] of Object.entries(values)){
      for(const el of all('[data-reading="'+key+'"]')){
        if(el.textContent!==value)el.textContent=value
      }
    }
  }
  if(one('#tank-split'))mountInspection(doc)
  if(one('#load-form')){
    const form=one('#load-form')
    const input=name=>form.querySelector('[name="'+name+'"]')
    function update(){
      const loadCase=choice('loadCase')
      const settings={loadCase,planet:input('planet').value,crew:input('crew').checked}
      for(const n of ['volume','methane','capture','waterYield','payload'])settings[n]=Number(input(n).value)
      input('volume').disabled=loadCase!=='study'
      one('#scale-control').hidden=loadCase!=='study'
      for(const node of all('[data-case]'))node.hidden=node.dataset.case!==loadCase
      const t=loadText(settings)
      write(t)
      for(const key of ['volume','methane','capture','waterYield','payload'])input(key).setAttribute('aria-valuetext',t[key])
      one('#load-summary').textContent=`${t.total} of reaction mass. ${t.wet} loaded. Initial acceleration ${t.acceleration}. ${t.world} pass ${t.carbonTime}. Water collection ${t.waterTime}.`
    }
    function choose(planet) {
      input('planet').value=planet
      input('methane').value=giants[planet].methane
      update()
    }
    form.addEventListener('input',e=>e.target.name==='planet'?choose(e.target.value):update())
    form.addEventListener('change',e=>e.target.name==='planet'?choose(e.target.value):update())
    one('#restore-load').onclick=()=>{
      form.reset()
      choose(example.planet)
    }
    for(const el of all('[data-planet]'))el.addEventListener('click',()=>choose(el.dataset.planet))
    const selectStream=()=>one('#feed-map').setAttribute('data-stream',choice('stream'))
    for(const el of all('[name="stream"]'))el.onchange=selectStream
    selectStream()
    update()
  }
  if(one('#passage-form'))mountPassage(doc,write)
  if(one('#burn-time')){
    const updateBurn=()=>{
      const seconds=Number(one('#burn-time').value)
      const t=burnText(seconds)
      const {x,upper,lower}=burnCoords(seconds)
      write(t)
      one('#burn-time').setAttribute('aria-valuetext',t.burnTime)
      one('#burn-cursor').setAttribute('transform','translate('+x+' 0)')
      one('#g-dot').setAttribute('cy',upper)
      one('#mn-dot').setAttribute('cy',lower)
    }
    const updateSteps=()=>{
      const n=Number(one('#cycle').value)
      write(stepText(n))
      one('#cycle').setAttribute('aria-valuetext',n+' of 4 pulses')
      for(const el of all('[data-tick]'))el.setAttribute('class',Number(el.dataset.tick)===n?'current':Number(el.dataset.tick)<n?'passed':'future')
      one('#previous').disabled=n===0
      one('#next').disabled=n===4
    }
    const updateTrack=id=>{
      const {from,to,y}=routeCoords(id)
      const svg=one('#transit')
      svg.setAttribute('data-track',id)
      one('#course').setAttribute('d',`M${from} ${y}H${to}`)
      one('#departure').setAttribute('transform',`translate(${from} ${y})`)
      one('#arrival').setAttribute('transform',`translate(${to} ${y})`)
      one('#transit-desc').textContent=tracks[id].name+'. '+tracks[id].note
      write(routeText(id))
    }
    one('#burn-time').oninput=updateBurn
    one('#cycle').oninput=updateSteps
    for(const [id,delta] of [['#next',1],['#previous',-1]])one(id).onclick=()=>{
      one('#cycle').value=Number(one('#cycle').value)+delta
      updateSteps()
    }
    for(const el of all('[name="track"]'))el.onchange=()=>{if(el.checked)updateTrack(el.value)}
    updateBurn()
    updateSteps()
    updateTrack(choice('track'))
  }
  for(const el of all('[data-interactive]'))el.hidden=false
}
if(typeof document!=='undefined')mountGuide(document)
