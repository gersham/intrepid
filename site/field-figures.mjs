// All artwork is vector. The silhouettes come from the same flight projections as the plan.
import {readFileSync} from 'node:fs'
import {earth,moon,separation,routeCoords,burnCoords,loadPlan} from '../docs/field.mjs'

const projection=JSON.parse(readFileSync(new URL('../airframe-data.js',import.meta.url),'utf8').split('const outerLines=')[1])
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function figure(id,w,h,title,alt,body,attrs='') {
  return `<svg id="${id}" class="schematic" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${id}-title ${id}-desc" viewBox="0 0 ${w} ${h}" ${attrs}>
  <title id="${id}-title">${title}</title><desc id="${id}-desc">${alt}</desc>
  <defs><pattern id="${id}-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#1c3445" stroke-width=".75"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="#0b1926"/><rect width="${w}" height="${h}" fill="url(#${id}-grid)"/>
  ${body}</svg>`
}
const hardware={
  wing:'M1 23 10 8 33 3 40 6 34 13 12 20ZM1 23V29L12 26 34 17V13M13 13 33 7M12 16 32 10',
  sea:'M1 15Q6 10 11 15T21 15T31 15T41 15M1 22Q6 17 11 22T21 22T31 22T41 22M24 10L30 2 38 10M10 9L14 4 18 9',
  spin:'M1 16H10L26 5H34L22 16 34 27H26L10 16M26 5V27M17 12V20M34 5H40M34 27H40',
  coil:'M15 4V1M28 4V1M15 28V31M28 28V31M12 4H31V28H12ZM8 7 35 12 8 17 35 22 8 27',
  filter:'M1 16H8M34 16H41M8 6H34V26H8ZM13 10V22M18 10V22M23 10V22M28 10V22M21 26V31',
  hopper:'M8 3H34V16L25 25V30H17V25L8 16ZM13 9H15M20 9H22M27 9H29M16 15H18M23 15H25M20 20H22',
  tank:'M4 8Q4 3 11 3T18 8V24Q18 29 11 29T4 24ZM24 8Q24 3 31 3T38 8V24Q38 29 31 29T24 24ZM4 12H18M24 12H38M18 20H24',
  torch:'M1 7H17L26 11 40 5V27L26 21 17 25H1ZM7 7V25M12 7V25M17 7V25M22 16H36M29 13 36 11M29 19 36 21'
}
function block(x,y,icon,head,line,kind) {
  return `<g transform="translate(${x} ${y})" class="${kind}">
    <rect width="156" height="79" rx="5" fill="#112739" stroke="#527185"/>
    <path d="${hardware[icon]}" transform="translate(60 5) scale(.85)" stroke="currentColor" stroke-linejoin="round" fill="none" stroke-width="2.2"/>
    <text x="78" y="51" class="diagram-head">${head}</text>
    <text x="78" y="68" class="diagram-sub">${line}</text></g>`
}
export function flowMap(){
  const arrow=(d,kind)=>`<path class="${kind}" d="${d}" fill="none" stroke="currentColor" stroke-width="2" marker-end="url(#pipe-${kind})"/>`
  const defs=['carbon','hydrogen','water','gas','energy'].map(cls=>`<marker id="pipe-${cls}" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path class="${cls}" d="M0 0L6 3 0 6Z" fill="currentColor"/></marker>`).join('')
  return figure('feed-map',430,580,'From intake to plasma exhaust',
    'Wing gas separates into free hydrogen and methane. The cracker releases more hydrogen and carbon. Hydrogen goes straight to the torches. Carbon pellets and cleaned water share screened tanks with independent metered feeds. Both plants supply power.',
    `<defs>${defs}</defs>
    ${arrow('M136 96V129','gas')}${arrow('M136 212V245','carbon')}
    ${arrow('M136 328V361','carbon')}${arrow('M330 96V129','water')}
    ${arrow('M330 212V361','water')}
    ${arrow('M58 169H33Q22 169 22 180V493Q22 504 33 504H81','hydrogen')}
    ${arrow('M58 286H24','hydrogen')}<circle cx="22" cy="286" r="3.5" fill="#a8caff" class="hydrogen"/>
    ${arrow('M136 444V473','carbon')}${arrow('M330 444V473','water')}
    ${block(58,17,'wing','Wing scoops','Powered intake','gas')}
    ${block(58,133,'spin','Separator','Sort by species','gas')}
    ${block(58,249,'coil','Cracker','Split methane','gas')}
    <g class="combined">
      <rect x="58" y="365" width="350" height="79" rx="5" fill="#112739" stroke="#527185"/>
      <text class="diagram-head" x="233" y="392">Combined tanks</text>
      <path class="carbon" d="${hardware.hopper}" transform="translate(74 398) scale(.8)" stroke="currentColor" fill="none" stroke-width="2"/>
      <path class="water" d="${hardware.tank}" transform="translate(252 398) scale(.8)" stroke="currentColor" fill="none" stroke-width="2"/>
      <text class="diagram-sub carbon" x="160" y="416">Pellet meter</text>
      <text class="diagram-sub water" x="342" y="416">Water screen</text>
    </g>
    ${block(252,17,'sea','Sea or ice','Pump or melt','water')}
    ${block(252,133,'filter','Water plant','Filter and desalt','water')}
    <g class="diagram-mark">
      <text class="carbon" x="166" y="234">CH₄</text><text class="carbon" x="155" y="351">C</text>
      <text class="water" x="363" y="291">H₂O</text>
      <text class="hydrogen" x="41" y="158">H₂</text><text class="hydrogen" x="41" y="274">H₂</text>
      <text class="hydrogen" transform="translate(42 396) rotate(-90)">Direct feed</text>
    </g>
    <rect x="84" y="476" width="299" height="63" rx="5" fill="#193347" stroke="#9eb5c4"/>
    <path d="${hardware.torch}" transform="translate(98 491)" fill="none" stroke="#e9f4f8" stroke-width="1.8"/>
    <text class="diagram-head" x="255" y="501">Twin plasma torches</text>
    <text class="diagram-sub" x="255" y="522">Condition · ionise · accelerate</text>
    <path d="M126 562H223Q233 562 233 552V541" fill="none" stroke="#f4efe6" stroke-dasharray="4 4" stroke-width="1.7" marker-end="url(#pipe-energy)"/>
    <text class="diagram-mark" x="70" y="567">Plant power</text>`,'data-stream="all"')
}

// Front elevation from the design. The recovery hose below it is a proposed fitting.
export function waterRig(){
  const {paths,ppm,box}=projection.front
  const scale=446/(ppm*box[2])
  const plating=['#132839','#1a3447','#264458','#446177','#506e84','#f8b334']
  const vessel=paths.map((p,i)=>p?`<path d="${p}" fill="${plating[i]||'#d9e9f3'}" fill-rule="evenodd" stroke="${i?'#0a1824':'#b1cdda'}" stroke-width="${i?1.4:4}"/>`:'').join('')
  const wave=y=>`M-16 ${y}q15 -8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0`
  return figure('hose',520,364,'Proposed hover pickup, bow elevation',
    'The hose hangs below the belly, away from engine wash. A submerged screen stays beneath the troughs while a reel takes up the changing distance to the surface.',
    `<g class="diagram-mark" fill="#b9cbd3"><text x="260" y="31">Bow elevation</text></g>
    <g transform="translate(37 5) scale(${scale})">${vessel}</g>
    <path d="${wave(232)}V366H0Z" fill="#103146" stroke="#62d7d1" stroke-width="2"/>
    ${series(6,i=>`<path d="${wave(250+i*19)}" stroke="#326178" stroke-width=".8" fill="none"/>`)}
    <path d="M286 166V195C286 226 264 224 267 252L270 283" stroke="#f8b334" stroke-width="4" fill="none"/>
    <rect x="278" y="157" width="16" height="14" rx="3" fill="#f8b334"/>
    <rect x="257" y="281" width="26" height="34" rx="5" stroke="#a6f9ec" stroke-width="2" fill="#0b1926"/>
    <path d="M262 289H278M262 296H278M262 303H278M262 310H278" stroke="#63cfc7" stroke-width="2"/>
    <path d="M297 163H321Q326 163 326 168V184Q326 189 331 189H483M250 298H192M154 186V222M148 186H160M148 222H160" stroke="#89a2b3" stroke-width="1.5" fill="none"/>
    <g class="sketch-label"><text x="409" y="181">Reel + shutoff</text><text x="101" y="210">Air gap</text>
    <text x="112" y="304">Intake screen</text><text x="407" y="268">Wave trough</text></g>
    <path d="M389 251V236L385 242M389 236L393 242" stroke="#74e1d9" fill="none" stroke-width="1.5"/>
    <text x="260" y="346" class="diagram-mark">Concept · hose length schematic</text>`)
}

export function stepPlot(){
  const {paths,ppm,box}=projection.top
  const width=box[2]*ppm, height=box[3]*ppm
  const pos=i=>56+100*i
  return figure('translations',512,193,'Five successive positions during four jump steps',
    'Each outline is the same ship, translated sideways by the field. Upward arrows stay parallel and equal because the local velocity stays constant.',
    `<defs><g id="scout" transform="scale(${74/height}) translate(${-width/2} ${-height/2})">
    <path stroke="currentColor" stroke-width="52" stroke-linejoin="round" fill="currentColor" fill-opacity=".3" d="${paths[0]}"/>
    <path d="M${width/2} 260V${height-200}" stroke="currentColor" stroke-width="32"/></g></defs>
    ${series(4,i=>`<path d="M${pos(i)+28} 91h44l-7 -5m7 5-7 5" stroke="#7593a6" stroke-dasharray="3 3" stroke-width="1.5" fill="none"/>`)}
    ${series(5,i=>`<g data-tick="${i}" class="${i===1?'current':i?'future':'passed'}" transform="translate(${pos(i)} 91)">
     <use href="#scout"/>
     <path d="M0 -42V-74L-5 -68M0 -74L5 -68" fill="none" stroke="#66ddd3" stroke-width="2"/>
     <text y="70" font-size="17" fill="currentColor">${i} µs</text></g>`)}
    <path d="M56 172V177H456V172" fill="none" stroke="#4e687c"/>`)
}

export function transitPlot() {
  const {from,to,y}=routeCoords('chord')
  return figure('transit',580,525,'Earth and Moon jump exclusion regions',
    'The Moon is within Earth’s exclusion circle. The shortcut starts and ends outside both circles but crosses Earth’s exclusion.',
    `<defs>
      <pattern id="shade" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V11" stroke="#587d96" stroke-width="1"/></pattern>
    </defs>
    <circle cx="290" cy="280" r="${earth/2000}" fill="#294764" fill-opacity=".4" stroke="#7cb7dc" stroke-width="1.6"/>
    <circle cx="290" cy="280" r="${earth/2000}" fill="url(#shade)"/>
    <circle cx="${290+separation/2000}" cy="280" r="${moon/2000}" fill="#384856" fill-opacity=".88" stroke="#d5e4eb" stroke-width="2"/>
    <path d="M290 280H482.2M290 289V310M482.2 289V310M290 304H482.2" fill="none" stroke="#91afbd" stroke-width="1.6"/>
    <g fill="#deeffa"><circle cx="290" cy="280" r="5"/><circle cx="482.2" cy="280" r="3.3"/></g>
    <g class="map-letters"><text x="290" y="253">Earth</text><text x="482.2" y="266">Moon</text>
    <text x="389" y="332" font-size="18">384,400 km</text><text x="289" y="431" fill="#a6d3ed" font-size="18">Earth exclusion</text></g>
    <g class="track-ink">
      <path id="course" d="M${from} ${y}H${to}" stroke="currentColor" stroke-width="4" fill="none"/>
      <g id="departure" transform="translate(${from} ${y})"><circle r="7" fill="#0b1926" stroke="currentColor" stroke-width="4"/></g>
      <g id="arrival" transform="translate(${to} ${y})"><path d="M-11 -9 6 0 -11 9Z" fill="currentColor"/></g>
    </g>
    <path d="M20 477V486H70V477" stroke="#b3c5cf" stroke-width="2" fill="none"/>
    <text x="20" y="508" style="text-anchor:start" class="diagram-mark">100,000 km</text>`,'data-track="chord"')
}

// Small typographic markers, not observational imagery.
export function planetArt(id){
  const sat=id==='saturn',blue=id==='neptune'
  const tones=blue?['#315982','#6696c1','#4a82b8','#3883ae','#81aed4']:sat?['#c1a674','#f5d998','#b19e82','#cec6a9','#d6b678']:['#b17b57','#b5755c','#f1cdaa','#d4aa90','#ead8c1']
  return `<svg viewBox="0 0 85 62" width="85" height="62" aria-hidden="true">
    <defs><clipPath id="disc-${id}"><circle cx="42" cy="31" r="${sat?21:26}"/></clipPath>
      <radialGradient id="light-${id}" cx=".28" cy=".33" r=".72"><stop stop-color="#fff" stop-opacity=".24"/><stop offset=".6" stop-opacity=".09"/><stop offset="1" stop-color="#061321" stop-opacity=".83"/></radialGradient>
    </defs>
    <g transform="rotate(${sat?-18:blue?18:7} 42 31)">
      ${sat?'<ellipse cx="42" cy="31" rx="39" ry="7" stroke="#dbca9d" stroke-width="6" fill="none"/>':''}
      <g clip-path="url(#disc-${id})"><rect width="85" height="62" fill="${tones[0]}"/>
        ${series(11,i=>`<path d="M15 ${6+5*i}q27 6 55 0" stroke="${tones[(i*i+2*i+1)%5]}" stroke-width="${i%3+2}" fill="none"/>`)}
        ${!sat?`<ellipse cx="${blue?31:49}" cy="38" rx="8" ry="3.9" fill="${blue?'#2e567e':'#9d553d'}"/>`:''}
        <circle cx="42" cy="31" r="${sat?21:26}" fill="url(#light-${id})"/>
      </g>
      ${sat?'<path d="M3 31A39 7 0 0 0 81 31" stroke="#ead7ac" stroke-width="6" fill="none"/><path d="M3 31A39 7 0 0 0 81 31" stroke="#9f8662" stroke-width="1" fill="none"/>':''}
    </g></svg>`
}


// The water in the interstices is part of the water load. Show it around
// the pellets, then account for the two volumes separately in the key.
export function bedSection(){
  return figure('bed-section',486,435,'One combined tank at the reference fill',
    'The lower half has thirty percent solid graphite and twenty percent water between pellets. The other half has twenty-nine percent free water and twenty-one percent margin. A screen holds pellets away from the water outlet. The solid outlet meters the pellets separately.',
    `<defs>
      <pattern id="pellets" width="20" height="20" x="32" y="202" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="#246775"/>
        <circle cx="10" cy="10" r="8.7" fill="#1a2632" stroke="#f8b334" stroke-width="1.1"/>
        <path d="M5 9Q6 5 11 5" fill="none" stroke="#d5a15a" stroke-width="1.3"/>
      </pattern>
      <pattern id="void" width="9" height="9" patternTransform="rotate(42)" patternUnits="userSpaceOnUse"><path d="M0 0V9" stroke="#576e81" stroke-width="1.5"/></pattern>
    </defs>
    <text x="132" y="32" class="diagram-mark">Reference fill</text>
    <rect x="30" y="50" width="204" height="304" rx="3" fill="#162b3b" stroke="#a0b9ca" stroke-width="3"/>
    <path d="M32 52H232V115H32Z" fill="url(#void)"/>
    <path d="M32 115H232V202H32Z" fill="#194752"/>
    <path d="M32 115H232" stroke="#69ddd1" stroke-width="2.5"/>
    <path d="M32 202H232V352H32Z" fill="url(#pellets)"/>
    <path d="M32 201H232M32 347H232" stroke="#accbd4" stroke-width="3" stroke-dasharray="3 3"/>
    <g stroke="#99acbb" stroke-width="1.4" fill="none">
      <path d="M219 83H280M219 154H280M182 252H280M202 302H248Q258 302 258 312V319Q258 329 268 329H280"/>
    </g>
    <g fill="#f5f3ed"><circle cx="219" cy="83" r="3"/><circle cx="219" cy="154" r="3"/></g>
    <circle cx="182" cy="252" r="4" fill="#f8b334"/><circle cx="202" cy="302" r="4" fill="#69ddd1"/>
    <g class="sketch-label" style="text-anchor:start">
      <text x="293" y="79">21% margin</text>
      <text x="293" y="150" fill="#86e0d7">29% free water</text>
      <text x="293" y="248" fill="#f8b334">30% graphite</text>
      <text x="293" y="325" fill="#86e0d7">20% pore water</text>
    </g>
    <g class="diagram-sub" style="text-anchor:start">
      <text x="293" y="99">Expansion and fittings</text>
      <text x="293" y="170">Above the bed</text>
      <text x="293" y="268">Retained pellets</text>
      <text x="293" y="345">Between the pellets</text>
    </g>
    <path d="M84 353V389L79 383M84 389L89 383" stroke="#f8b334" stroke-width="3" fill="none"/>
    <path d="M186 353V389L181 383M186 389L191 383" stroke="#69ddd1" stroke-width="3" fill="none"/>
    <path d="M66 359H102V375H66Z" fill="#192e40" stroke="#f8b334" stroke-width="1.5"/>
    <path d="M68 373 76 361 84 373 92 361 100 373" stroke="#f8b334" stroke-width="1.5" fill="none"/>
    <path d="M171 359H201V366H171Z" stroke="#69ddd1" stroke-width="1.5" fill="#192e40"/>
    <path d="M176 359V366M181 359V366M186 359V366M191 359V366M196 359V366" stroke="#69ddd1"/>
    <g class="diagram-mark"><text x="84" y="412">Meter</text><text x="186" y="412">Screen</text></g>
    <text x="293" y="405" style="text-anchor:start" class="diagram-mark">Proposed section</text>`)
}

export function burnPlot(){
  const cursor=burnCoords(0)
  const points=Array.from({length:241},(_,s)=>s).concat(loadPlan().flight.untilCap).sort((a,b)=>a-b).map(burnCoords)
  const line=k=>'M'+points.map(p=>p.x.toFixed(2)+' '+p[k].toFixed(2)).join('L')
  const change=burnCoords(loadPlan().flight.untilCap).x
  return figure('burn-plot',502,297,'Initial acceleration and combined thrust over four minutes',
    'Acceleration rises to ten g after fifty-six seconds. From there, it stays constant while combined thrust falls with mass. The vertical cursor selects the time shown below.',
    `<g class="diagram-mark">
      <text x="84" y="24" style="text-anchor:start" fill="#f8b334">Acceleration · g</text>
      <text x="84" y="154" style="text-anchor:start" fill="#69ddd1">Thrust · MN</text>
      <text x="468" y="24" style="text-anchor:end">Reference load</text>
      <text x="468" y="154" style="text-anchor:end">Pair</text>
    </g>
    <g fill="none" stroke="#456179" stroke-width="1.2"><path d="M468 44H84V104H468M468 175H84V247H468"/></g>
    <g font-size="15" fill="#c2cfd8" style="text-anchor:end">
      <text x="72" y="49">10.0</text><text x="72" y="109">9.5</text>
      <text x="72" y="180">200</text><text x="72" y="252">170</text>
    </g>
    <path d="M${change} 36V116M${change} 166V253" stroke="#91a8b8" stroke-width="1.8" stroke-dasharray="4 4"/>
    <path d="${line('upper')}" stroke="#f8b334" stroke-width="3" fill="none"/>
    <path d="${line('lower')}" stroke="#69ddd1" stroke-width="3" fill="none"/>
    ${series(5,i=>`<text x="${84+96*i}" y="277" font-size="15">${i*60} s</text>`)}
    <g id="burn-cursor" transform="translate(${cursor.x} 0)">
      <path d="M0 36V115M0 165V255" stroke="#f5f3ed" stroke-width="2.4"/>
      <circle id="g-dot" r="6" cy="${cursor.upper}" fill="#f8b334" stroke="#f5f3ed" stroke-width="2"/>
      <circle id="mn-dot" r="6" cy="${cursor.lower}" fill="#69ddd1" stroke="#f5f3ed" stroke-width="2"/>
    </g>`)
}
