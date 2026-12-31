import {test as run} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createMenus} from '../menus.mjs'

// The simulation suite also runs in checkouts without the viewer's dev dependencies.
const require = createRequire(new URL('../../viewer/package.json', import.meta.url))
let dom
try {
  dom = require.resolve('happy-dom')
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error
}
const test = (name, fn) => run(name, {skip: !dom && 'Needs viewer dev dependency happy-dom or NODE_PATH'}, fn)

function setup(t) {
  const {Window} = require(dom)
  const win = new Window()
  const doc = win.document
  const root = doc.createElement('div')
  const trigger = doc.createElement('button')
  root.append(trigger)
  doc.body.append(root)
  trigger.focus()
  const actions = [], sounds = []
  const menus = createMenus(root, a => actions.push(a), e => sounds.push(e))
  t.after(() => { menus.dispose(); win.close() })
  const get = selector => root.querySelector(selector)
  const all = selector => [...root.querySelectorAll(selector)]
  const button = type => get(`[data-action="${type}"]`)
  const key = (key, options) => doc.activeElement.dispatchEvent(
    new win.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options}))
  return {menus, win, doc, get, all, key, button, trigger, actions, sounds}
}

test('title offers only available actions and links to the ship file and viewer', t => {
  const {menus, doc, get, all, button, actions} = setup(t)
  assert.ok(get('[role="dialog"]').hidden)
  menus.show('title', null)
  assert.match(get('h1').textContent, /Intrepid\s+Dead Reckoning/)
  assert.match(get('header').textContent, /SC-07/)
  assert.equal(get('kbd'), null)
  assert.deepEqual(all('a').map(a => a.getAttribute('href')), ['../', '../viewer/'])
  assert.equal(button('continue'), null)
  assert.equal(doc.activeElement, button('start'))
  button('start').querySelector('span').click()
  menus.show('title', null, {saved: true})
  for (const type of ['continue', 'start', 'sandbox', 'help']) button(type).click()
  assert.deepEqual(actions, ['start', 'continue', 'start', 'sandbox', 'help'].map(type => ({type})))
  menus.hide()
  menus.show('title', null, {saved: true})
  assert.equal(doc.activeElement, button('continue'))
  assert.equal(all('style').length, 1)
})

test('keyboard selection wraps and restores focus without leaking into the scene', t => {
  const {menus, doc, win, key, get, button, trigger, actions, sounds} = setup(t)
  menus.show('title')
  assert.deepEqual(sounds, [])
  assert.equal(key('ArrowDown'), false)
  assert.equal(doc.activeElement, button('sandbox'))
  assert.equal(get('[data-current]'), doc.activeElement)
  assert.deepEqual(sounds, [{type: 'select'}])
  const sky = get('[role="dialog"]')
  assert.equal(sky.dispatchEvent(new win.PointerEvent('pointerdown', {pointerType: 'mouse', cancelable: true})), false)
  assert.equal(sky.dispatchEvent(new win.PointerEvent('pointerdown', {pointerType: 'touch', cancelable: true})), true)
  key('Home')
  key('Tab', {shiftKey: true})
  assert.equal(doc.activeElement, get('a[href="../viewer/"]'))
  key('Tab')
  assert.equal(doc.activeElement, button('start'))
  key('ArrowDown', {altKey: true})
  assert.equal(doc.activeElement, button('start'))
  const start = button('start')
  menus.hide()
  assert.ok(get('[role="dialog"]').hidden)
  assert.equal(doc.activeElement, trigger)
  start.click()
  menus.show('title')
  const stale = button('sandbox')
  menus.dispose()
  stale.click()
  assert.deepEqual(actions, [])
  assert.equal(get('style'), null)
  assert.equal(get('[role="dialog"]'), null)
  assert.equal(doc.activeElement, trigger)
})

test('pointer feedback and shell preferences update without rebuilding focused buttons', t => {
  const {menus, doc, win, get, button, sounds, actions} = setup(t)
  menus.show('pause', {}, {quality: 'balanced'})
  const hover = node => node.dispatchEvent(new win.PointerEvent('pointerover', {bubbles: true, pointerType: 'mouse'}))
  hover(button('help').querySelector('span'))
  assert.equal(get('[data-current]'), button('help'))
  assert.deepEqual(sounds, [{type: 'select'}])
  const mute = button('mute')
  assert.equal(mute.getAttribute('aria-pressed'), 'true')
  mute.focus()
  mute.click()
  menus.show('pause', {}, {muted: true, quality: 'high'})
  assert.equal(doc.activeElement, mute)
  assert.equal(mute.getAttribute('aria-pressed'), 'false')
  assert.match(button('quality').textContent, /High/)
  button('quality').click()
  assert.deepEqual(actions, [{type: 'mute'}, {type: 'quality'}])
  const silent = setup(t)
  silent.menus.show('title', null, {muted: true})
  hover(silent.button('help'))
  silent.key('ArrowDown')
  assert.deepEqual(silent.sounds, [])
})

test('Help lists the shell bindings and returns to Pause without resuming flight', t => {
  const {menus, doc, key, get, all, button, actions} = setup(t)
  const objective = 'Recover <strong>the pod</strong> & return'
  const s = {time: 90061.7, mission: {objective}}
  menus.show('pause', s)
  assert.match(get('.drm-kicker').textContent, /25:01:01/)
  assert.equal(get('.drm-objective').textContent, objective)
  assert.equal(get('.drm-objective strong'), null)
  button('help').click()
  menus.show('help', s, {returnTo: 'pause'})
  assert.deepEqual(all('kbd').map(node => node.textContent).sort(),
    'W S A D ↑ ↓ ← → Q E Shift X Space R F Tab T G V C J N P B H I Esc'.split(' ').sort())
  assert.match(get('.drm-notes').textContent, /400 m.*25 m\/s/)
  assert.match(get('.drm-notes').textContent, /650 m.*45 m\/s/)
  assert.equal(key('ArrowDown'), true)
  key('Escape')
  menus.show('pause', s)
  assert.equal(doc.activeElement, button('help'))
  key('Escape', {repeat: true})
  key('Escape')
  menus.show('help', null, {returnTo: 'title'})
  doc.activeElement.click()
  assert.deepEqual(actions, [{type: 'help'}, {type: 'help'}, {type: 'resume'}, {type: 'title'}])
})

test('debrief reflects flight records, with separate loss and sandbox recovery paths', t => {
  const {menus, get, all, button, actions} = setup(t)
  const s = {time: 625.9, stats: {rescued: 2, scans: 4, jumps: 1},
    damage: {hull: 78.8}, power: {propellant: 876540}, survey: {probes: 3}}
  menus.show('won', s)
  assert.match(get('.drm-kicker').textContent, /01 jump$/)
  assert.deepEqual(all('.drm-log dd').map(node => node.textContent), ['02', '04', '79%', '00:10:25', '876.5 t', '03'])
  button('title').click()
  menus.show('lost', {...s, damage: {hull: -3, breach: true}})
  assert.match(get('.drm-objective').textContent, /repair robot/)
  assert.equal(all('.drm-log dd')[2].textContent, '0%')
  button('retry').click()
  menus.show('lost', {mode: 'sandbox'})
  assert.doesNotMatch(get('.drm-frame').textContent, /undefined|NaN/)
  button('sandbox').click()
  assert.deepEqual(actions, [{type: 'title'}, {type: 'retry'}, {type: 'sandbox'}])
})
