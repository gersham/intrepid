import {orbits, portProbes, starboardProbes, services, defaultPacks} from '../control/mission.js'
import {vehicles} from '../control/vehicles.js'
import ship from '../../ship.json' with {type:'json'}

// Static action names and view IDs. Reuse the live interlocks and switches
// shown in Doors, so both panels follow the same mechanism while it moves.
const cameras=(...pairs)=>'<div class="iv-shot-list">'+pairs.map(([id,title])=>
  `<button type="button" data-shot="${id}">${title}</button>`).join('')+'</div>'
const switcher=(title,ids)=>`<button type="button" class="iv-cycle" data-run="${ids.join(' ')}">
  <span>${title}</span><b></b></button>`
const pack=(id,title)=>`<div class="iv-pack" role="group" aria-label="Bay ${id}">
  <span><strong>${id}</strong>${title}</span>
  <button type="button" data-pack="${id} missiles">Missiles</button>
  <button type="button" data-pack="${id} survey">Survey</button>
  </div>`
const rows=`
  <h3>Mission bays <span data-capacity></span></h3>
  ${pack('A','Fore')}${pack('B','Mid')}${pack('C','Aft')}
  ${cameras(['bays','Mission deck'],['magazine','Open covers'])}
  <h3>Vehicle deck <span data-stowage></span></h3>
  <div class="iv-shot-list iv-load-options" role="group" aria-label="Hold loadout">
    <button type="button" data-load="apc">Survey + 4 TEU</button>
    <button type="button" data-load="trade">APC + 8 TEU</button>
    <button type="button" data-load="empty">Empty</button>
    <button type="button" data-load="freight">24 TEU</button>
  </div>
  <h3>Drive out <span>Caldera 09</span></h3>
  <div class="iv-shot-list iv-load-options" aria-label="Drive a vehicle">
    ${vehicles.map(u=>`<button type="button" data-drive="${u.id}">${u.title}</button>`).join('')}
  </div>
  ${cameras(['mule','P1 · Mule'],['aegis','S1 · Aegis'],['cycles','Bikes'])}
  ${cameras(['bayplan','Deck plan'],['crossstairs','Lockers'],['freightentry','Side aisle'])}
  ${cameras(['stowage','Stowage'],['hoists','Hoists'],['gantry','Gantry'],['crossrail','Aisle'])}
  <h3>Roof access <span>Dorsal airlock</span></h3>
  ${cameras(['rescue','Ride lift'],['rescuelid','Roof doors'])}
  <h3>Escape pod <span>6 seats</span></h3>
  ${switcher('Bridge hatch',['podHatch'])}${switcher('Separation preview',['separate'])}
  ${cameras(['rescuedeck','Bridge floor'],['lifeboat','Inside pod'],['eject','Separation'])}
  <h3>Survey craft <span>6 orbital · 8 atmospheric</span></h3>
  ${switcher('All survey probes',orbits)}
  ${switcher('Port · 01 / 03 / 05',portProbes)}${switcher('Starboard · 02 / 04 / 06',starboardProbes)}
  ${cameras(['orbitalrack','Hatches'],['probeplan','Attic'],['orbitalpair','Both banks'])}
  ${cameras(['orbitalout','Port launch'],['orbitalprobe','Starboard launch'])}
  ${switcher('Quadcopters',['quad'])}
  ${cameras(['quadrack','Bow magazine'],['quadout','Deployed'])}
  <h3>Machinery <span>3 service hatches</span></h3>
  ${switcher('Drive and reactor hatches',services)}
  ${cameras(['overhaul','Closed'],['overhaulopen','Service deck'])}
  <h3>Tankage <span>137 propulsion · 6 crew</span></h3>
  ${cameras(['tankage','Overview'],['attictanks','Upper hull'],['keeltanks','Keel'])}
  ${cameras(['wingtanks','Wings'],['tailtanks','Fixed tail'],['water','Fresh water'])}
  <h3>On the ground <span>Port and starboard</span></h3>
  ${switcher('Wing security mounts',['guard'])}
  ${cameras(['guardclosed','Stowed'],['guardtop','Upper'],['guardlow','Lower'])}
  <h3>Landing gear <span>Independent treads</span></h3>
  ${cameras(['gear','Flat pad'],['gearrock','Main on rock'],['noserock','Nose on rock'])}
  <p>Choose a view to inspect a system. Use Doors for individual hatches and probes.</p>`

export function missionPanel({panel,on,select,action}){
  const inner=panel.querySelector('.iv-scroll')
  inner.innerHTML=rows
  const capacity=inner.querySelector('[data-capacity]')
  const stowage=inner.querySelector('[data-stowage]')
  const loads=[...inner.querySelectorAll('[data-load]')]
  const packs=[...inner.querySelectorAll('[data-pack]')]
  const shots=[...inner.querySelectorAll('[data-shot]')]
  const commands=[...inner.querySelectorAll('[data-run]')].map(button=>({
    button, ids:button.dataset.run.split(' '), indicator:button.querySelector('b')
  }))
  on(inner,'click',e=>{
    const button=e.target.closest('button')
    if(!button||button.disabled)return
    const {shot,pack,run}=button.dataset
    if(button.dataset.drive)action('drive',button.dataset.drive)
    else if(button.dataset.load)action('load',button.dataset.load)
    else if(shot)select(shot)
    else if(pack)action('pack',pack.split(' '))
    else if(run)action('equipment',run.split(' '))
  })
  const press=(b,v)=>{
    if(b.getAttribute('aria-pressed')!==String(v))b.setAttribute('aria-pressed',String(v))
  }
  return state=>{
    for(const button of loads)press(button,!state.handling&&(state.load||'apc')===button.dataset.load)
    const status=state.handling?'Loading freight':state.load==='freight'?'12 stacks':
      state.load==='empty'?'Deck clear':state.load==='trade'?'APC · 4 stacks':'APC · 2 mechs · 2 bikes'
    if(stowage.textContent!==status)stowage.textContent=status
    const fit=state.packs??defaultPacks
    const count=Object.values(fit).filter(p=>p==='missiles').length
    const cells=count*ship.magazine.doors*ship.magazine.perDoor
    const info=cells+' cells · '+(Object.keys(fit).length-count)+' survey'
    if(capacity.textContent!==info)capacity.textContent=info
    for(const b of packs){
      const [id,type]=b.dataset.pack.split(' ')
      press(b,fit[id]===type)
    }
    for(const b of shots){
      press(b,b.dataset.shot===state.id)
      b.disabled=b.dataset.shot==='magazine'&&!count
    }
    for(const {button,ids,indicator} of commands){
      const gates=ids.map(id=>state.gateIndex?.[id]).filter(Boolean)
      const block=gates.find(g=>g.blocked)?.blocked
      button.disabled=!gates.length||!!block
      const open=gates.length>0&&gates.every(g=>g.open)
      const travel=gates.some(g=>g.progress!==+g.open)
      const action=ids[0]==='separate'?(open?'Return':'Separate'):
        gates[0]?.deploy?(open?'Stow':'Deploy'):(open?'Close':'Open')
      press(button,open)
      const label=block||action
      if(indicator.textContent!==label)indicator.textContent=label
      const stroke=gates.reduce((n,g)=>n+g.progress,0)/(gates.length||1)
      if(travel||button.dataset.progress!==String(stroke)){
        button.dataset.progress=stroke
        button.style.setProperty('--stroke',stroke)
      }
    }
  }
}
