import assert from 'node:assert/strict'
import {mountGuide,loadPlan,example,refit,torch,assay,plantFeed,burnAt,thrustPlan,
  stepKm,routeHours,tracks,clearance,radius,threshold} from '../docs/field.mjs'

const near=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<tolerance,`${a} differs from ${b}`)
const external=new Set(['arxiv.org','cameochemicals.noaa.gov','doi.org','home.cern',
  'github.com','lasp.colorado.edu','ntrs.nasa.gov','physics.nist.gov','pubs.usgs.gov',
  'science.nasa.gov','ssd.jpl.nasa.gov','webbook.nist.gov','www.ceramaterials.com',
  'www.jpl.nasa.gov','www.mdpi.com','www.nasa.gov','www.usgs.gov','www.uk-cg.com',
  'descanso.jpl.nasa.gov'])

function checkNumbers(ship){
  const {storage}=ship.fuel
  assert.equal(storage.layout,'floodedPelletBed')
  assert(storage.potableIsolated)
  near(storage.bedFraction,refit.bedFraction)
  near(storage.packing,refit.packing)
  near(storage.waterFill,refit.waterFill)
  near(storage.pelletKgM3,1000*refit.graphiteDensity)
  near(storage.waterKgM3,1000*refit.waterDensity)
  for(const [key,value] of Object.entries(torch))assert.equal(ship.systems.torch[key],value)
  assert.equal(ship.systems.jump.cutoff.thresholdPerSecondSquared,threshold)
  assert.equal(ship.systems.jump.ratingC,1000)
  const {reference}=ship.systems.torch
  assert.equal(reference.dryTonnes,1000)
  near(reference.plantsTW*reference.jetEfficiency,13.112)
  assert.equal(reference.reserve,.2)
  const full=loadPlan()
  near(full.water,550.934754)
  near(full.carbon,574.455907)
  near(full.space.pores,225.276826)
  near(full.space.free,326.651398)
  near(full.space.margin,236.540668)
  near(full.flight.wetTonnes,2125.390661)
  near(full.flight.acceleration,9.595565)
  near(full.flight.rate,1525.320317)
  near(full.flight.untilCap,56.354219)
  near(loadPlan({...example,crew:true}).flight.acceleration,9.474837)
  const dense=loadPlan({...example,loadCase:'bound'})
  near(dense.total,1406.738326)
  near(dense.space.margin,.0125*refit.volume)
  near(dense.flight.acceleration,8.473844)
  near(loadPlan({...example,loadCase:'study'}).total,299.7354)
  for(const loadCase of ['study','reference','bound']){
    for(const planet of ['jupiter','saturn','neptune']){
      const {carbon,water,rawWater,brine,feed,hydrogen,space,flight}=loadPlan({...example,loadCase,planet})
      near(space.solid+space.pores+space.free+space.margin,space.v)
      near(space.solid+space.pores,space.bed)
      near(space.free+space.pores,space.liquid)
      near(feed,hydrogen+carbon)
      near(rawWater,water+brine)
      near(flight.rate*flight.exhaust,flight.thrust,.001)
      near(flight.thrust*flight.exhaust/2,13.112e12,.01)
      assert(flight.thrust<=200e6 && flight.acceleration<=10+1e-10)
    }
  }
  near(assay('jupiter').carbon*1000,10.347,.001)
  near(assay('saturn').carbon*1000,24.763,.001)
  near(assay('neptune').carbon*1000,200.15,.001)
  near(plantFeed(100).mg,91.181,.003)
  near(plantFeed(50).mg,2*plantFeed(100).mg)
  near(plantFeed(50).loss,16.39)
  near(stepKm*1e6,299792458)
  near(routeHours,37.2555)
  near(radius(398600.435507),430384,1)
  assert.deepEqual(Object.values(tracks).map(t=>clearance(t).clear),[false,false,false,true])
  near(clearance(tracks.tangent).earth,0)
  near(thrustPlan(1500).acceleration,10)
  near(burnAt(full.flight.untilCap).acceleration,10)
  for(let i=0;i<=240;i++){
    const burn=burnAt(i)
    const next=burnAt(i+.01)
    assert(next.wetTonnes<burn.wetTonnes)
    near((burn.wetTonnes-next.wetTonnes)*100000,burn.rate,.02)
    if(i<full.flight.untilCap)near(burn.thrust,2e8)
    else near(burn.acceleration,10)
  }
}

export function checkGuides({register,base,text,verify,settings,Window,ship,fingerprint}){
  checkNumbers(ship)
  const pages=['refuel','power'].map(id=>{
    const source=text(id+'/index.html')
    assert(!source.includes('{{')&&!source.includes('Intrepid.glb'))
    const win=new Window({url:base+id+'/',settings})
    const doc=win.document
    doc.write(source)
    const one=s=>doc.querySelector(s)
    const all=s=>[...doc.querySelectorAll(s)]
    const ids=new Set(all('[id]').map(el=>el.id))
    assert.equal(ids.size,all('[id]').length,'Duplicate id on '+id)
    assert.equal(all('h1').length,1)
    const chapters=all('.chapters a').map(el=>el.getAttribute('href').slice(1))
    assert.deepEqual(chapters,all('main h2').map(el=>el.closest('section[id]').id))
    assert.deepEqual(all('.kicker span').map(el=>el.textContent),chapters.map((_,i)=>'0'+(i+1)))
    assert.equal(all('img:not([alt])').length,0)
    assert.equal(all('.schematic[role="img"]').length,3)
    assert.equal(all('script').length,1)
    assert.equal(one('script').type,'module')
    for(const el of all('label'))assert(el.htmlFor?ids.has(el.htmlFor):el.querySelector('input,select'))
    for(const el of all('[aria-labelledby],[aria-controls],[aria-describedby]'))
      for(const attr of ['aria-labelledby','aria-controls','aria-describedby'])
        for(const key of (el.getAttribute(attr)||'').split(' ').filter(Boolean))
          assert(ids.has(key),'Missing accessible target '+key)
    return {id,win,doc,one,all,ids}
  })
  for(const {id,win,doc,one,all} of pages){
    const from=base+id+'/'
    const check=url=>{
      const u=new URL(url,from)
      if(u.origin!==new URL(base).origin){
        assert(u.protocol==='https:' && external.has(u.hostname),'Unexpected external link '+u.hostname)
        return
      }
      verify(url,from)
      for(const page of pages)if(u.pathname==='/intrepid/'+page.id+'/' && u.hash)
        assert(page.ids.has(u.hash.slice(1)),'Bad chapter link '+url)
      if(u.searchParams.has('v')){
        const name=u.pathname.slice('/intrepid/'.length)
        assert.equal(u.searchParams.get('v'),fingerprint(text(name)).slice(0,12),'Stale '+name)
      }
    }
    for(const el of all('[src],[href],[srcset]')){
      for(const key of ['src','href'])if(el.hasAttribute(key))check(el.getAttribute(key))
      if(el.srcset)for(const set of el.srcset.split(','))check(set.trim().split(' ')[0])
    }
    const readings=()=>all('[data-reading]').map(el=>el.textContent)
    const expected=readings()
    assert(expected.every(Boolean),'Missing static worked example')
    const value=key=>one('[data-reading="'+key+'"]').textContent
    const set=(selector,v)=>{
      const el=one(selector)
      el.value=String(v)
      el.dispatchEvent(new win.Event('input',{bubbles:true}))
    }
    mountGuide(doc)
    assert.deepEqual(readings(),expected,'Hydration changed the worked example')
    assert.equal(all('[data-interactive][hidden]').length,0)
    if(id==='refuel'){
      assert.equal(one('#tank-code').options.length,143)
      assert.equal(one('#tank-code').value,'A23C')
      assert.equal(one('#tank-water').textContent,'5,694 L')
      assert.equal(one('#tank-carbon').textContent,'5,927 kg')
      for(const {view,cells} of register.groups)for(const c of cells){
        one('#tank-code').value=c.id
        one('#tank-code').dispatchEvent(new win.Event('change'))
        assert.equal(one('#tank-view').href,base+'viewer/#'+view+'?tank='+c.id)
        assert.equal(one('#tank-plan').href,base+'plans.html#tankage?tank='+c.id)
        assert.equal(one('#tank-name').textContent,c.id+' · '+c.bank)
        assert.equal(one('#carbon-row').hidden,!c.carbon)
        assert.equal(one('#water-use').textContent,c.carbon?'Torch water':'Crew water')
        assert.equal(one('#tank-water').textContent,Math.round(c.water*1000).toLocaleString('en-US')+' L')
        assert.equal(one('#tank-carbon').textContent,Math.round(c.carbon).toLocaleString('en-US')+' kg')
        verify(one('#tank-plan').href)
        verify(one('#tank-view').href)
      }
      const coverage=pct=>{
        assert.equal(one('.compare-print').style.getPropertyValue('--split'),pct+'%')
        assert.equal(one('#tank-split').getAttribute('aria-valuetext'),pct+'% jacket, '+(100-pct)+'% section')
        assert.equal(all('.split-options [aria-pressed=true]').length,1)
      }
      coverage(62)
      for(const pct of [0,100,62]){
        one('[data-split="'+pct+'"]').click()
        coverage(pct)
      }
      set('#tank-split',27)
      coverage(27)
      assert.equal(one('.split-options [aria-pressed=true]').textContent,'Split')
      assert.equal(value('total'),'1,125.4 t')
      assert.equal(value('untilCap'),'56.4 s')
      assert.equal(value('acceleration'),'9.60 g')
      one('[name=crew]').click()
      assert.equal(value('acceleration'),'9.47 g')
      set('[name=payload]',100)
      assert.equal(value('wet'),'2,252.5 t')
      one('[name=crew]').click()
      set('[name=payload]',0)
      one('[value=bound]').click()
      assert.equal(value('acceleration'),'8.47 g')
      assert.equal(value('margin'),'14.080 m³')
      one('[value=study]').click()
      assert(!one('[name=volume]').disabled)
      assert.equal(value('total'),'299.7 t')
      assert.equal(value('untilCap'),'At cap')
      set('[name=volume]',600)
      assert.equal(value('total'),'599.5 t')
      one('[data-planet=jupiter]').click()
      assert.equal(value('methane'),'0.20%')
      assert.equal(value('limiter'),'Gas separator')
      set('[name=planet]','saturn')
      assert.equal(value('methane'),'0.47%')
      set('[name=methane]',6)
      set('[name=capture]',95)
      set('[name=waterYield]',50)
      assert.equal(value('liquid'),'586.9 t')
      assert.equal(value('limiter'),'Methane cracker')
      one('[value=water]').click()
      assert.equal(one('#feed-map').getAttribute('data-stream'),'water')
      one('#restore-load').click()
      assert.deepEqual(readings(),expected)
      assert(one('#scale-control').hidden)
    }else{
      assert.equal(value('feed'),'91.2 mg/s')
      set('#efficiency',50)
      assert.equal(value('feed'),'182.4 mg/s')
      assert.equal(value('lost'),'16.39 TW')
      assert.equal(one('#delivered').style.width,'50%')
      set('#burn-time',57)
      assert.equal(value('governor'),'Acceleration limit')
      assert.equal(value('burnG'),'10.00 g')
      set('#burn-time',240)
      assert.notEqual(value('burnForce'),'200.0 MN')
      one('#previous').click()
      assert(one('#previous').disabled)
      assert.equal(value('distance'),'0.000000 km')
      for(let i=1;i<=4;i++)one('#next').click()
      assert(one('#next').disabled)
      assert.equal(value('drift'),'8 cm')
      assert.equal(one('#translations .current').getAttribute('data-tick'),'4')
      for(const key of ['lunar','tangent','outside','chord']){
        one('[value="'+key+'"]').click()
        assert.equal(one('#transit').getAttribute('data-track'),key)
        assert.equal(value('verdict'),key==='outside'?'Clear of both':'Jump inhibited')
        if(key==='tangent')assert.equal(value('earthGap'),'On the limit')
        assert(one('#transit-desc').textContent.includes(tracks[key].note))
      }
    }
    win.close()
  }
  console.log('Verified both field guides, six figures, combined loads, torch and plant budgets, jump steps and four tracks.')
}
