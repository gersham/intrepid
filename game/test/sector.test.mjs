import test from 'node:test'
import assert from 'node:assert/strict'
import { add, byId, clamp, dist, dot, len, mul, sub } from '../math.mjs'
import { initSector, loadSector, tickSector } from '../sector.mjs'

function flight(place='berth', seed=7) {
  const s = {
    place, seed, time:0, events:[], nav:{jumping:false}, flight:{},
    combat:{missiles:72}, damage:{hits:[]}, survey:{probes:6},
  }
  initSector(s)
  return s
}

test('Caldera, the rings and Earth have the published approach fixes', () => {
  const s = flight()
  assert.equal(s.landed,true)
  assert.deepEqual(s.entities,[])
  loadSector(s,'orbit')
  assert.equal(s.landed,false)
  assert.deepEqual(byId(s,'gate').p,[0,0,-5000])
  assert.equal(byId(s,'buoy').kind,'buoy')
  loadSector(s,'rings')
  for (const [id,kind,p] of [
    ['relay','beacon',[300,160,-4300]], ['wreck','derelict',[-2900,400,-9400]],
    ['pod','pod',[2200,-480,-15700]], ['gate','beacon',[3100,-150,-21100]],
  ]) {
    assert.equal(byId(s,id).kind,kind)
    assert.deepEqual(byId(s,id).p,p)
  }
  assert.equal(byId(s,'cache').kind,'cache')
  assert.ok(byId(s,'gate').r+240 < 650)
  assert.ok(byId(s,'pod').r+120 < 400)
  assert.ok(len(byId(s,'pod').v) < 25)
  loadSector(s,'earth')
  assert.deepEqual(byId(s,'station').p,[0,0,-5600])
  assert.equal(byId(s,'station').kind,'station')
  assert.equal(byId(s,'pod'),undefined)
})

test('a change of origin drops local references and motion but preserves supplies', () => {
  const s = flight('orbit')
  const oldGate = byId(s,'gate')
  oldGate.scanned = true
  s.target = 'gate'
  Object.assign(s.flight, { p:[1,2,3], v:[4,0,0], q:[1,0,0,0], omega:[1,2,3],
    assist:true, speed:4, thrust:1 })
  Object.assign(s.combat,{ bolts:[{}], incoming:[{}], lock:.85, missiles:35 })
  Object.assign(s.survey,{ active:[{target:'gate'}], progress:.75, probes:2 })
  loadSector(s,'rings')
  assert.deepEqual(s.flight,flight().flight)
  assert.equal(s.target,'')
  assert.deepEqual(s.combat,{ bolts:[], incoming:[], lock:0, missiles:35 })
  assert.deepEqual(s.survey,{ active:[], progress:0, probes:2 })
  assert.notEqual(byId(s,'gate'),oldGate)
  assert.equal(byId(s,'gate').scanned,false)
})

test('every location has unique, reproducible, serializable contacts', () => {
  for (const place of ['berth','orbit','rings','earth','belt','deep','moon','jovian','rocky','atmosphere','warp']) {
    const { entities } = flight(place)
    assert.deepEqual(JSON.parse(JSON.stringify(entities)),flight(place).entities)
    assert.equal(new Set(entities.map(e=>e.id)).size,entities.length)
    for (const e of entities) {
      assert.ok(e.id && e.name && e.r > 0 && e.hp === e.maxHp && e.hp > 0)
      assert.equal(e.dead || e.scanned || e.hostile,false)
      assert.ok([e.p,e.v].every(a => a.length === 3 && a.every(Number.isFinite)))
      assert.ok(len(e.p) > e.r + 33)
    }
  }
  assert.notDeepEqual(flight('rings',0).entities, flight('rings',1).entities)
})

function separation(p,a,b) {
  const v = sub(b,a)
  return dist(p,add(a,mul(v,clamp(dot(sub(p,a),v)/dot(v,v),0,1))))
}

test('clear sight lines between all fixes and room to manoeuvre around the wreck, even after drift', () => {
  for (const seed of [0,1,7,2027,0xffffffff]) {
    const s = flight('rings',seed)
    const rocks = s.entities.filter(e=>e.kind==='rock')
    assert.ok(rocks.length > 0)
    const fixes = [s.flight.p,...s.entities.filter(e=>e.kind!=='rock').map(e=>e.p)]
    for (const dt of [0,300,600,900,1800]) {
      tickSector(s,dt)
      for (const rock of rocks) {
        assert.ok(dist(rock.p,byId(s,'wreck').p) > rock.r + 1500)
        for (let i = 0; i < fixes.length; i++) for (let j = i+1; j < fixes.length; j++)
          assert.ok(separation(rock.p,fixes[i],fixes[j]) > rock.r + 350, rock.id)
      }
    }
  }
})

test('only live local contacts drift, with the same result on checkpoint reload', () => {
  const s = flight('rings')
  const pod = byId(s,'pod'), cache = byId(s,'cache')
  const drone = { ...cache, id:'d', kind:'drone', p:[10,0,0] }
  s.entities.push(drone)
  cache.dead = true
  const original = structuredClone(s)
  tickSector(s,1/60)
  assert.deepEqual(pod.p,add(byId(original,'pod').p,mul(pod.v,1/60)))
  assert.deepEqual(cache.p,byId(original,'cache').p)
  assert.deepEqual(drone,byId(original,'d'))
  const reload = JSON.parse(JSON.stringify(s))
  tickSector(s,1/60)
  tickSector(reload,1/60)
  assert.deepEqual(reload,s)
  s.nav.jumping = true
  tickSector(s,1/60)
  assert.deepEqual(s.entities,reload.entities)
})

test('impact resolves on the surface, preserves tangential motion and queues a single spatial hit', () => {
  for (const id of ['wreck','rock-01']) {
    const s = flight('rings'), e = byId(s,id)
    s.flight.p = add(e.p,[0,0,e.r+30])
    s.flight.v = [12,3,-280]
    tickSector(s,1/60)
    assert.ok(dist(s.flight.p,e.p) >= e.r+33)
    assert.deepEqual(s.flight.v.slice(0,2),[12,3])
    assert.ok(s.flight.v[2] > 0 && s.flight.v[2] < 280)
    assert.equal(s.flight.speed,len(s.flight.v))
    tickSector(s,1/60)
    assert.equal(s.damage.hits.length,1)
    const hit = s.damage.hits[0]
    assert.ok(hit.amount > 0 && hit.source === e.name)
    assert.deepEqual(hit.p,add(e.p,[0,0,e.r]))
    assert.deepEqual(s.events,[{type:'impact',amount:hit.amount,p:hit.p}])
  }
})

test('resting and separating overlaps recover without damage and dead contacts are inert', () => {
  const s = flight('rings'), wreck = byId(s,'wreck')
  s.flight.p = wreck.p.slice()
  tickSector(s,1/60)
  assert.ok(dist(s.flight.p,wreck.p) >= wreck.r+33)
  s.flight.p = add(wreck.p,[wreck.r,0,0])
  s.flight.v = [180,0,0]
  tickSector(s,1/60)
  assert.deepEqual(s.flight.v,[180,0,0])
  wreck.dead = true
  s.flight.p = wreck.p.slice()
  tickSector(s,1/60)
  assert.deepEqual(s.flight.p,wreck.p)
  assert.deepEqual(s.damage.hits,[])
})
