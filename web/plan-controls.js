// Each part may appear more than once on a drawing. Offer one keyboard
// stop per drawing and one entry per actual part, in the order it is drawn.
const partChoice=$('partChoice'), gateChoice=$('gateChoice')
let targets=[], hot=null
function option(value,text) {
 const node=document.createElement('option')
 node.value=value
 node.textContent=text
 return node
}
function partName(id) {
 if(detail==='airframe')return outerFeatures[id][0]
 const side=/^(weapons|scoop)[PS]$/.test(id)?(id.endsWith('P')?' · port':' · starboard'):''
 return s.rooms[id]+side
}
function setHot(el) {
 if(hot)hot.setAttribute('tabindex','-1')
 hot=el
 if(hot)hot.setAttribute('tabindex','0')
}
function updateGateButton() {
 const key=gateChoice.value
 const el=targets.find(t=>t.dataset.gate===key)
 if(!el)return
 const open=el.dataset.open==='1'
 const name=detail==='refuel'?'cover':'door'
 $('toggleGate').textContent=(open?'Close ':'Open ')+name
 $('toggleGate').setAttribute('aria-label',$('toggleGate').textContent+' · '+el.getAttribute('aria-label').replace(/^Toggle /,''))
}
function indexPlan() {
 const parts=new Map(), gates=new Map()
 const prior=gateChoice.value
 targets=[]
 hot=null
 for(const el of plan.querySelectorAll('[data-id],[data-gate]')){
  const {id,gate,open}=el.dataset
  const options=gate?gates:parts, key=gate||id
  if(options.has(key))continue
  const label=gate?el.querySelector('title').textContent.replace(/ · [^·]+$/,''):partName(id)
  const name=gate&&detail==='refuel'?label+' fuel cover':label
  options.set(key,option(key,name+(gate?(open==='1'?' · open':' · closed'):'')))
  el.setAttribute('role','button')
  el.setAttribute('tabindex','-1')
  el.setAttribute('aria-pressed',String(gate?open==='1':id===sel))
  el.setAttribute('aria-label',gate?'Toggle '+name:name)
  targets.push(el)
 }
 $('partsIndex').hidden=!targets.length
 $('partField').hidden=!parts.size
 $('gateField').hidden=!gates.size
 $('partsHeading').textContent=parts.size&&gates.size?'Find a compartment or door':
  gates.size?'Operate a cover':'Inspect a part'
 const sorted=map=>[...map.values()].sort((a,b)=>a.textContent.localeCompare(b.textContent,'en'))
 partChoice.replaceChildren(option('','Choose a part'),...sorted(parts))
 partChoice.value=parts.has(sel)?sel:''
 gateChoice.replaceChildren(...sorted(gates))
 if(gates.has(prior))gateChoice.value=prior
 else if(gates.size)gateChoice.selectedIndex=0
 updateGateButton()
 $('partFacts').textContent=sel&&parts.has(sel)?
   [$('name').value,$('area').textContent,$('info').textContent].filter(Boolean).join(' · '):''
 $('partLink').href=modelView(detail,sel)
 setHot(targets.find(t=>t.dataset.id===sel)||targets[0])
}
function useGate(key) {
 gateChoice.value=key
 const message=planGate(key)
 writeView()
 draw(message)
}
partChoice.onchange=()=>{sel=partChoice.value||null;writeView();draw()}
gateChoice.onchange=updateGateButton
$('toggleGate').onclick=()=>useGate(gateChoice.value)
plan.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const el=e.target.closest('[role="button"]')
 const i=targets.indexOf(el)
 if(i<0)return
 const destinations={ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:targets.length-1}
 if(Object.hasOwn(destinations,e.key)){
  e.preventDefault()
  setHot(targets[(destinations[e.key]+targets.length)%targets.length])
  hot.focus()
 }else if(e.key==='Enter'||e.key===' '){
  e.preventDefault()
  if(e.repeat)return
  if(el.dataset.gate)useGate(el.dataset.gate)
  else refreshState(el.dataset.id)
  const {id,gate}=el.dataset
  setHot(targets.find(t=>gate?t.dataset.gate===gate:t.dataset.id===id)||targets[0])
  hot?.focus({preventScroll:true})
 }
}
