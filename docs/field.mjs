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
// Model a reference volume, a scaled example or a tighter theoretical packing case.
export const refit={volume:1126.384132,crewWater:27.130566,bedFraction:.50,packing:.60,
  waterFill:.98,graphiteDensity:1.70,waterDensity:.9982}
export const example={loadCase:'reference',volume:300,planet:'neptune',methane:5,capture:90,
  waterYield:45,crew:false,payload:0}
export const torch={units:2,thrustMNEach:100,sustainedG:10}
const gravity=9.80665,jetPower=13.112e12
export function thrustPlan(wetTonnes){
  const kg=wetTonnes*1000, cap=torch.sustainedG*gravity
  const ceiling=torch.units*torch.thrustMNEach*1e6
  const thrust=Math.min(ceiling,kg*cap)
  const exhaust=2*jetPower/thrust
  const rate=thrust/exhaust
  return {wetTonnes,thrust,exhaust,rate,acceleration:thrust/kg/gravity,
    untilCap:Math.max(0,(kg-ceiling/cap)/rate)}
}
export function stores(loadCase,volume){
  const v=loadCase==='study'?volume:refit.volume
  // In the tighter illustration both nominal allocations grow by 25%.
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
  const flight=thrustPlan(1000+water+carbon+crewMass+payload)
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

// First four minutes at maximum command in the reference example. The ship
// starts thrust limited. At the acceleration cap, 1/m increases linearly.
const departure=loadPlan().flight
export function burnAt(seconds) {
  const start=departure.wetTonnes*1000
  const switchMass=start-departure.rate*departure.untilCap
  const mass=seconds<=departure.untilCap ? start-seconds*departure.rate :
    1/(1/switchMass+(seconds-departure.untilCap)*(gravity*torch.sustainedG)**2/(2*jetPower))
  return thrustPlan(mass/1000)
}
export function burnText(seconds) {
  const b=burnAt(seconds)
  return {burnTime:fmt(seconds,0)+' s',burnForce:fmt(b.thrust/1e6,1)+' MN',
    burnSpeed:fmt(b.exhaust/1000,2)+' km/s',burnRate:fmt(b.rate,0)+' kg/s',
    burnMass:fmt(b.wetTonnes,1)+' t',burnG:fmt(b.acceleration,2)+' g',
    governor:seconds<departure.untilCap?'Thrust limit':'Acceleration limit'}
}
export function burnCoords(seconds) {
  const b=burnAt(seconds)
  return {x:84+seconds*1.6, upper:104-(b.acceleration-9.5)*120,
    lower:247-(b.thrust/1e6-170)*2.4}
}

export const c=299792458 // m/s
export const supplied=8.18+8.21 // TW, a pair of display readings
export function plantFeed(efficiency) {
  const released=supplied/(efficiency/100)
  return {released,loss:released-supplied,mg:released*1e12/(2*c*c)*1e6}
}

export const stepKm=(c/1000)*1000/1e6
export const routeHours=4.25*365.25*24/1000
export const threshold=1e-11
export const radius=mu=>Math.cbrt(2*mu/threshold) // mu in km³/s²
export const earth=radius(398600.435507), moon=radius(4902.800118)
export const separation=384400
// Frozen positions illustrate one geometric test, never a flight clearance.
export const tracks={
  lunar:   {name:'Lunar run', start:7000, end:separation-1900, y:0,
    note:'The Moon lies inside Earth’s exclusion radius. The two zones overlap, so fly the entire leg on the torches.'},
  chord:   {name:'Shortcut',start:-540000,end:540000,y:276000,
    note:'Both endpoints are clear, but the path crosses Earth’s zone. Even a single translation spanning the crossing must be inhibited.'},
  tangent: {name:'Tangent',start:-540000,end:540000,y:earth,
    note:'The route just touches Earth’s limit. Equality trips the interlock. Add clearance before committing to the jump.'},
  outside: {name:'Outer track',start:-540000,end:540000,y:505000,
    note:'This track clears both circles in the drawing. Check the moving bodies, Sun and every other source of gravity before departure.'}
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
export function powerText(percent) {
  const {released,loss,mg}=plantFeed(percent)
  return {efficiency:fmt(percent,0)+'%',feed:fmt(mg,1)+' mg/s',release:fmt(released,2)+' TW',
    lost:fmt(loss,2)+' TW',electric:fmt(supplied,2)+' TW'}
}
export function stepText(n) {
  return {ticks:n+' µs',distance:fmt(n*stepKm,6)+' km',drift:fmt(n*2,0)+' cm'}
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
    model.href='../viewer/#'+t.view+'?tank='+id
    plan.href='../plans.html#tankage?tank='+id
    model.querySelector('span').textContent=id+' in 3D'
    plan.querySelector('span').textContent=id+' on plan'
  }
  picker.addEventListener('change',inspect)
  inspect()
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
  if(one('#efficiency')){
    const updatePower=()=>{
      const value=Number(one('#efficiency').value)
      const t=powerText(value)
      write(t)
      one('#efficiency').setAttribute('aria-valuetext',t.efficiency)
      one('#delivered').style.width=value+'%'
      one('#power-summary').textContent=`${t.feed} each of matter and antimatter. ${t.lost} outside the electrical bus.`
    }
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
      one('#cycle').setAttribute('aria-valuetext',n+' of 4 steps')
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
    one('#efficiency').oninput=updatePower
    one('#burn-time').oninput=updateBurn
    one('#cycle').oninput=updateSteps
    for(const [id,delta] of [['#next',1],['#previous',-1]])one(id).onclick=()=>{
      one('#cycle').value=Number(one('#cycle').value)+delta
      updateSteps()
    }
    for(const el of all('[name="track"]'))el.onchange=()=>{if(el.checked)updateTrack(el.value)}
    updatePower()
    updateBurn()
    updateSteps()
    updateTrack(choice('track'))
  }
  for(const el of all('[data-interactive]'))el.hidden=false
}
if(typeof document!=='undefined')mountGuide(document)
