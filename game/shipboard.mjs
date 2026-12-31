// The galley ticket and the physical seal stay on their decks. Only the
// evidence marks travel in the saved flight. The serials can be reprinted
// from an older voyage with the same hull and seed.
function numbers(s){
  const seed=s.seed>>>0
  const order=String(11+seed%38)
  const seal=String(51+(seed*11)%46)
  return {order,seal}
}

export function watchLead(s){
  if(!s.trade?.cell||!s.voyage?.records)return
  const r=s.voyage.records
  if(!r.ticket)return {room:'lounge',id:'ticket',label:'Read galley ticket',hint:'A fourth order is waiting at the lounge table.'}
  if(!r.locker)return {room:'bay',id:'locker',label:'Check locker seal',hint:'Find the bonded locker in the vehicle bay.'}
  if(!r.ceramic)return {room:'lab',id:'ceramic',label:'Examine the cup',hint:'Take both numbers to the survey lab.'}
}

export function findAboard(s){
  if(s.view!=='walk'||s.voyage?.outside||s.damage?.breach)return
  const clue=watchLead(s)
  return clue?.room===s.room?clue:undefined
}

export function watchNotes(s){
  const {order,seal}=numbers(s)
  return [
    ['ticket','Galley ticket','Order '+order+'. Four cups of tea. The fourth went to the lower deck.'],
    ['locker','Bonded locker','Seal '+seal+'. Inside the cup there is a perfect cast of Kit’s thumb.'],
    ['ceramic','Ceramic memory','The thumbprint held a recording. Kit whispers “Don’t take the cup out of the box.”']
  ]
}

export function fileAboard(s,id,answer){
  if(!id||findAboard(s)?.id!==id)return
  const {order,seal}=numbers(s)
  if(id==='ceramic'&&answer!==order+seal)return
  s.voyage.records[id]=true
  const [speaker,text]={
    ticket:['Mara · Helm','That’s my sister’s order. No sugar. Look in the bonded locker down on the vehicle deck.'],
    locker:['Orr · Ops','I’ve sent it up to the lab. The reader wants the order number first, then the locker seal. Both are in your case file.'],
    ceramic:['Mara · Helm','Put it back in the box, Captain. I can hear her in mine now.']
  }[id]
  s.events.push({type:'inspect',id},{type:'log',speaker,text})
}

// Relief plots below show the cup in section, the band around its crate,
// and the ridges under the scanner. No external texture or audio is needed.
function plate(id,number){
  const ticket=id==='ticket'
  const stamp=Array.from({length:39},(_,i)=>'<path stroke-width="'+(i%3===1?1:2.4)+'" d="M'+(19+i*3.6).toFixed(1)+' 117v'+(i%7===1?24:19)+'"/>').join('')
  return `<svg aria-hidden="true" class="sample-plate" viewBox="0 0 520 162">
    <path d="M202 0v162" stroke="#85bcbc" stroke-dasharray="2 5" opacity=".42"/>
    <g fill="#b6ced4" font-family="monospace" letter-spacing="1.7">
      <text x="18" y="26" font-size="12">${ticket?'GALLEY   /   04':'HOLD   /   SC-07'}</text>
      <text x="16" y="92" font-size="60" fill="#f8bd67">${number}</text>
      <text x="101" y="90" font-size="15">${ticket?'ORDER':'SEAL'}</text>
      <text x="236" y="141" font-size="12">${ticket?'K. VALE     ·     NO SUGAR':'TRANSFER     ·     LAB'}</text>
    </g>
    <g fill="none" stroke="#81dbd0" stroke-width="1.5" stroke-linejoin="round">
      ${stamp}
      ${ticket?`<g transform="translate(305 29)">
        <ellipse cx="51" cy="13" rx="49" ry="9"/><ellipse cx="51" cy="13" rx="44" ry="6" opacity=".5"/>
        <path d="M2 13l9 53q1 7 8 8q32 6 64 0q7-1 8-8l9-53M98 25q32-4 31 11q-1 16-36 22M97 31q24-4 25 4q-1 10-28 16"/>
        <path d="M7 43q40 9 88 0M8 47q40 9 86 0M-26 7v77m-6-70h12m-12 61h12M-40 88h197" opacity=".5"/>
        <path d="M49 4l5 4l6-4" stroke="#ffc371" stroke-width="3"/>
      </g>`:`<g transform="translate(257 21)">
        <path d="M0 23h196v66H0zM0 23L24 0h148l24 23M17 23v66M179 23v66M39 23l8-23m109 23l-7-23M0 49h78m40 0h78"/>
        <path d="M40 23v66m8-66v66m101-66v66m8-66v66" opacity=".6"/>
        <path d="M78 34h40v29H78zm9 6h22v10H87z" stroke="#f4be68" stroke-width="2.4"/>
        <path d="M92 63v9h13v-9M92 23V0m13 23V0"/>
      </g>`}
    </g></svg>`
}

export function specimen(s,id){
  if(findAboard(s)?.id!==id||!id)return
  const {order,seal}=numbers(s)
  const instrument='The fourth cup'
  if(id==='ticket')return {
    kind:'read',instrument:instrument+' · Lounge',title:'One too many',
    text:'Three cups on the table. Under the fourth saucer, a ticket in the old printer’s curling script. The name is still wet.',
    illustration:plate(id,order),
    instruction:'The delivery line reads “bonded locker, vehicle bay”. File the ticket and take the stairs or use the crew stations in the log.',
    submit:'File ticket'
  }
  if(id==='locker')return {
    kind:'read',instrument:instrument+' · Vehicle bay',title:'Heat in the locker',
    text:'The lock has never been opened. Inside, a little blue cup rattles in its wrapping. The scanner shows a thumbprint on the inside of the glaze.',
    illustration:plate(id,seal),
    instruction:'Read the locker seal. The lab can recover a voice from the pattern in the ceramic.',
    submit:'Send to lab'
  }
  return {
    kind:'keypad',instrument:instrument+' · Survey lab',title:'Read the ceramic',
    text:'The ridge spacing changes under the laser. Orr has found a few seconds of sound wound around the inside of the cup.',
    instruction:'Key in the galley order, then the seal. The lab has both slips on file.',
    pattern:order+seal,label:'Order   /   Seal',order,seal,submit:'File recording'
  }
}

// A static, high-contrast waveform makes the playback accessible in
// silent mode as well. The operator can read the two slips in either order.
export function keys(p){
  return `<div class="custody">
    <details class="slips"><summary>View filed slips</summary><span>Seal <b>${p.seal}</b></span><span>Order <b>${p.order}</b></span></details>
    <div class="digits glass-controls">${[1,2,3,4,5,6,7,8,9,0].map(n=>'<button type="button" data-reader="'+n+'">'+n+'</button>').join('')}<button type="button" data-reader="clear">Clear</button></div>
    <div class="playback" hidden>
      <svg viewBox="0 0 280 50" aria-hidden="true">${Array.from({length:91},(_,i)=>{
        const y=Math.round(2+Math.abs(Math.sin(i*1.9)*Math.cos(i*.145)*Math.sin(i*.041))*21)
        return '<path stroke="currentColor" stroke-width="2.1" d="M'+(5+i*3)+' '+(25-y)+'v'+(2*y)+'"/>'
      }).join('')}</svg>
      <b>“Don’t take the cup out of the box.”</b><span>K. Vale   /   03:17:05</span>
    </div>
  </div>`
}
