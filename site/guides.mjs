import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tankFigures} from './tanks.mjs'
import {flowMap,planetArt,waterRig,bedSection,burnPlot,stepPlot,transitPlot} from './field-figures.mjs'
import {example,loadText,assay,giants,fmt,powerText,burnText,stepText,routeText,routeHours,earth,moon} from '../docs/field.mjs'

const guides={
  refuel:{
    number:'01',title:'Refuelling',heading:'Refuelling',photo:'world-orbit-jovian',
    lead:'The first tonne through the scoops helps hold the ship up. How much of it can you take home?',
    about:'Trace the scout’s wing intakes, skim a gas giant, lift water from an ocean and calculate a mixed load of carbon and water.',
    primary:['load','Plan a load'],secondary:['a23c','Inside a tank'],
    index:{flow:'Intake to torch',giants:'Gas giants',water:'Water & ice',titan:'Titan',stores:'Tankage',load:'Load planner'}
  },
  power:{
    number:'02',title:'Power plants &amp; jump drive',heading:'Power plants <br>&amp; jump drive',photo:'drives',
    lead:'Intrepid can cross four light-years in a day and a half. To reach the Moon, she has to use the torches.',
    about:'Step into the twin antimatter plants, balance the power budget, advance the jump drive one step at a time and test a route past Earth.',
    primary:['limits','Test a route'],secondary:['plants','Tour the plants'],
    index:{plants:'Twin plants',budget:'Energy budget',thrust:'Torch burn',steps:'Jump sequence',limits:'Tidal limits'}
  }
}
const references={
  jupiter:['https://lasp.colorado.edu/mop/files/2015/08/jupiter_ch4.pdf#page=5','Galileo probe'],
  saturn:['https://doi.org/10.1016/j.icarus.2008.09.019','Cassini CIRS'],
  neptune:['https://arxiv.org/abs/2101.01063','VLT MUSE model']
}
function comparisons(icon){
  return Object.entries(giants).map(([id,g])=>{
    const [url,source]=references[id]
    const perTonne=1000*assay(id).carbon
    return `<div class="planet">
      ${planetArt(id)}
      <div><h3>${g.name}</h3><a class="source" href="${url}">${source}</a></div>
      <div class="fraction"><b>${fmt(g.methane,2)}%</b> CH₄</div>
      <div class="yield"><strong>${fmt(perTonne,1)} kg</strong><span><i style="width:${100*perTonne/210}%"></i></span></div>
      <a class="link" href="#load" data-planet="${id}" data-interactive hidden aria-label="Plan with ${g.name}">Use in planner ${icon('down')}</a>
    </div>`
  }).join('\n')
}

export function publishGuides({put,stamp,icon,e,byId,register}) {
  function photo(key,hero=false) {
    const p=byId.get(key)
    assert(p,'Unknown plate '+key)
    const path='../photos/'+p.id
    const width=Math.min(p.width,p.group==='Tankage'?4480:p.group==='Cutaways'?3200:2880)
    return `<a class="${hero?'cover-art':'plate-link'}" href="../#photo/${p.id}" aria-label="Enlarge ${e(p.title)}">
      <img width="${p.width}" height="${p.height}" src="${path}.webp" srcset="${path}-sm.webp 736w, ${path}.webp ${width}w" sizes="(max-width:850px) 100vw, ${hero?'75vw':'46vw'}" alt="${e(p.caption)}" ${hero?'fetchpriority="high"':'loading="lazy" decoding="async"'}>
      <span>${hero?e(p.title):''} ${icon('expand')}</span></a>`
  }
  for(const [id,g] of Object.entries(guides)){
    const companion=id==='refuel'?'power':'refuel', next=guides[companion]
    const readings=id==='refuel'?loadText(example):{...powerText(100),...burnText(0),...stepText(1),...routeText('chord')}
    const inserts=id==='refuel'?{...tankFigures(register,{e,icon,byId}),FLOW:flowMap(),HOSE:waterRig(),BED:bedSection(),WORLDS:comparisons(icon)}:
      {BURN:burnPlot(),STEPS:stepPlot(),ROUTE:transitPlot(),DURATION:fmt(routeHours,1),EARTH:fmt(earth,0),MOON:fmt(moon,0)}
    const body=readFileSync('site/'+id+'.html','utf8').replace(/\{\{(\w+)(?::([\w-]+))?\}\}/g,(_,token,key)=>{
      if(token==='ICON')return icon(key)
      if(token==='photo')return photo(key)
      if(token==='read'){
        assert(key in readings,key)
        return `<span data-reading="${key}">${e(readings[key])}</span>`
      }
      assert(token in inserts,token)
      return inserts[token]
    }).replace(/[ \t]+$/gm,'')
    const chapters=Object.entries(g.index).map(([part,name],i)=>`<a href="#${part}"><span>0${i+1}</span> ${e(name)}</a>`).join('')
    const nav=(key,title)=>`<a href="${key===id?'#top':'../'+key+'/'}"${key===id?' aria-current="page"':''}>${title}</a>`
    put('docs/'+id+'/index.html',`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#080e16">
  <title>${g.title} · Intrepid SC-07</title>
  <meta name="description" content="${e(g.about)}">
  <meta property="og:title" content="Intrepid SC-07 · ${g.title}">
  <meta property="og:description" content="${e(g.about)}">
  <meta property="og:image" content="https://gersham.github.io/intrepid/photos/${g.photo}.webp">
  <meta property="og:image:alt" content="${e(byId.get(g.photo).caption)}">
  <meta property="og:type" content="article">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="../mark.svg" type="image/svg+xml">
  <link rel="preload" href="../fonts/barlowcondensed-BarlowCondensed-SemiBold.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="../flight.css?v=${stamp('docs/flight.css')}">
  <link rel="stylesheet" href="../field.css?v=${stamp('docs/field.css')}">
  <script type="module" src="../field.mjs?v=${stamp('docs/field.mjs')}"></script>
</head>
<body id="top" class="guide ${id}">
<a class="skip" href="#main">Skip to guide</a>
<header class="mast">
  <div class="frame bar">
    <a class="brand" href="../" aria-label="Survey Command, Intrepid home"><img src="../mark.svg" width="42" height="42" alt=""> Survey Command</a>
    <nav aria-label="Ship file"><a href="../#systems">Ship file</a>${nav('refuel','Refuelling')}${nav('power','Power &amp; jump')}<a href="../#plans">Plans</a></nav>
    <a class="entry" href="../viewer/#orbit">${icon('cube')} 3D viewer ${icon('upRight')}</a>
  </div>
</header>
<main id="main">
  <div class="cover">
    ${photo(g.photo,true)}
    <div class="frame">
      <div class="cover-copy">
        <p class="folio"><span></span>SC-07 <i></i> Field guide ${g.number}</p>
        <h1>${g.heading}</h1>
        <p class="intro">${e(g.lead)}</p>
        <div class="actions"><a class="button" href="#${g.primary[0]}">${g.primary[1]} ${icon('down')}</a>
          <a class="link" href="#${g.secondary[0]}">${g.secondary[1]} ${icon('down')}</a></div>
      </div>
    </div>
  </div>
  <nav class="chapters" aria-label="In this guide"><div class="frame">${chapters}</div></nav>
${body}
  <aside class="other">
    <div class="frame"><a href="../${companion}/">
      <img src="../photos/${next.photo}-sm.webp" width="736" height="${next.photo==='drives'?437:414}" alt="" loading="lazy">
      <div><span class="folio">Field guide ${next.number}</span><strong>${next.title}</strong></div>${icon('right')}
    </a></div>
  </aside>
</main>
<footer>
  <div class="frame">
    <div class="foot-line">
      <a class="brand" href="../"><img src="../mark.svg" alt="" width="36" height="36"> Intrepid <span>SC-07</span></a>
      <a href="../#briefing">Mission briefing ${icon('upRight')}</a><a href="#top">Back to top ${icon('up')}</a>
    </div>
    <div class="credits">
      <p>Intrepid is a fictional scout. See the <a href="https://github.com/gersham/intrepid/blob/main/FLIGHT.md">flight specification</a> for operating rules. The calculations here are illustrations.</p>
      <p><a href="https://github.com/gersham/intrepid/blob/main/CREDITS.md">Asset credits</a> &nbsp;·&nbsp; <a href="../fonts/OFL.txt">Barlow fonts</a> &nbsp;·&nbsp; <a href="https://github.com/gersham/intrepid">Project on GitHub</a></p>
    </div>
  </div>
</footer>
</body>
</html>
`)
  }
}
