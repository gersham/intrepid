const ORR = 'Orr · Ops'
const MARA = 'Mara · Helm'
const KIT = 'Kit · Archive'
const vesper = ['mast', 'fossil', 'resonator']
const nacre = ['airlock', 'quarters', 'lab', 'recorder']
const names = {
  mast: 'the mast', fossil: 'the fossil', resonator: 'the resonator',
  airlock: 'the airlock', quarters: 'Kit’s bunk', lab: 'the lab', recorder: 'the recorder'
}

function radio(s, speaker, text, tone = 'info') {
  s.events.push({ type: 'log', speaker, text, tone })
}

// Suggest the matching instrument if the player already chose a reference on
// the other world. Either route works, including finding the recording first.
function guide(s) {
  const e = s.evidence, f = e.found
  let next = '', hint = ''
  if (s.place === 'rocky') {
    if (e.vesper) next = 'lift'
    else if (!f.mast && !f.fossil) {
      next = e.nacreVia === 'lab' ? 'fossil' : 'mast'
      hint = next === 'fossil'
        ? 'Match the lab sample at the fossil or test the mast hammer.'
        : 'Test the mast hammer or listen through the fossil.'
    } else {
      next = 'resonator'
      hint = 'Compare the reading with the resonator.'
    }
  } else if (s.place === 'moon') {
    if (e.nacre) next = 'lift'
    else if (!f.airlock) {
      next = 'airlock'
      hint = 'Find the last pressure reading at the airlock.'
    } else if (!f.quarters && !f.lab) {
      next = e.vesperVia === 'fossil' ? 'lab' : 'quarters'
      hint = next === 'lab'
        ? 'Trace the fossil signal in the lab or try the bunk mic.'
        : 'Match a voice in the quarters or a vibration in the lab.'
    } else {
      next = 'recorder'
      hint = 'Separate the two tracks at the recorder.'
    }
  }
  if (next === 'lift') {
    const extra = (s.place === 'rocky' ? vesper : nacre).find(id => !f[id])
    hint = extra ? `Return to the lift or check ${names[extra]} for a second reading.` : 'Return to the lift.'
  }
  e.next = next
  e.hint = hint
}

export function initEvidence(s) {
  s.evidence = {
    vesper: false, nacre: false, found: {}, next: '', hint: '',
    vesperVia: '', nacreVia: '', echoAt: ''
  }
  guide(s)
}

function readVesper(s, id) {
  const e = s.evidence, f = e.found
  if (id !== 'resonator' && !e.vesperVia) e.vesperVia = id

  if (!f.resonator || (!f.mast && !f.fossil)) {
    if (f.mast && f.fossil) {
      radio(s, ORR, 'The fossil starts to shake just as the hammer stops. Take both strips to the resonator.')
    } else if (id === 'mast') {
      radio(s, ORR, 'Three quick taps on the mast’s test strip. Lay it over the five marks on the resonator. What’s left?')
    } else if (id === 'fossil') {
      radio(s, ORR, f.lab
        ? 'The Nacre lab sample gave us those same two slow pulses. Let’s try them against the resonator.'
        : 'Two slow pulses under the fossil. Do they fit the five marks on the resonator?')
    } else {
      radio(s, ORR, 'Kit Vale’s field kit. Five taps. In pencil, “Which ones are mine?” Try the mast or the fossil.')
    }
    return
  }

  // The third site reveals a second experiment, even if both reference
  // strips were collected before the player opened the field kit.
  if (f.mast && f.fossil) {
    radio(s, ORR, e.vesper
      ? 'I can read the second test now. Kit waits eleven minutes before tapping a third time. The rock waits with her.'
      : 'Kit Vale’s field kit, trial two. She waits eleven minutes before the third tap. The rock waits with her.')
  } else if (id === 'mast') {
    radio(s, ORR, 'Look, the first three marks cancel out. The last two came back through the ground.')
  } else if (id === 'fossil') {
    radio(s, ORR, 'The last two taps match the fossil. They came from below, just after Kit let go of the hammer key.')
  } else if (f.mast) {
    radio(s, ORR, 'Kit Vale’s field kit caught five taps. The mast made three. The last two came up through the rock.')
  } else {
    radio(s, ORR, 'The last two taps match the fossil. Kit Vale’s field kit says she fired the mast hammer just three times.')
  }
  if (e.vesper) return
  e.vesper = true
  radio(s, MARA, 'Three quick, two slow. Kit and I said goodnight through the wall that way. Her case is marked NACRE.', 'good')
}

function readNacre(s, id) {
  const e = s.evidence, f = e.found
  if ((id === 'quarters' || id === 'lab') && !e.nacreVia) e.nacreVia = id

  if (!f.recorder || !f.airlock || (!f.quarters && !f.lab)) {
    if (id === 'quarters') {
      radio(s, MARA, 'That’s Kit reading her star list on the bunk mic. Hear the whistle on her S? She chipped a tooth on my bike.')
    } else if (id === 'lab') {
      radio(s, ORR, f.fossil
        ? 'That sliver under glass has the same pulse as your fossil. We can filter it out of the recording.'
        : 'A sliver of Vesper in a vacuum bell. Kit wired a pickup to it. We can use that trace as a filter.')
    } else if (id === 'airlock') {
      const chart = e.vesper && f.mast && f.fossil
        ? 'Five knocks at 03:06. Vacuum at 03:17. Eleven minutes again.'
        : 'Five kicks on the pressure chart. At 03:17 the pen hits zero.'
      const direction = f.quarters || f.lab ? ' Set the recorder to that instant.'
        : e.vesperVia === 'fossil' ? ' Try the lab pickup or the bunk mic.'
        : ' Get a sample from quarters or the lab.'
      radio(s, ORR, chart + direction)
    } else if (f.airlock) {
      radio(s, ORR, 'Two tracks marked K. VALE. I’ve set 03:17. Match one against the bunk mic or the lab pickup.')
    } else {
      radio(s, ORR, f.quarters || f.lab
        ? 'Two tracks marked K. VALE. We have a reference. Get the time the pressure hit zero at the airlock.'
        : 'Two tracks marked K. VALE. Use the airlock clock and a sample from the quarters or the lab to split them.')
    }
    return
  }

  if (e.nacre && id === 'lab') {
    radio(s, MARA, 'The lab pickup kept running. “Stars. Stars. Stars.” On the tenth try that stone gets Kit’s whistle right.')
  } else if (f.quarters && f.lab) {
    radio(s, MARA, id === 'quarters'
      ? 'Kit whistles on her S. Hear the stone practising “stars” against her bunk tape? On the tenth try it gets it right.'
      : 'Listen after 03:17. The stone in the lab is practising “stars”. On the tenth try it gets Kit’s whistle right.')
  } else if (f.quarters) {
    radio(s, MARA, id === 'quarters'
      ? 'Kit’s S whistles on the bunk tape. When the air goes at 03:17, the deck says “stars” without the whistle.'
      : 'At 03:17 the bunk mic cuts out. The deck keeps saying “stars”. Listen. The whistle’s gone.')
  } else {
    radio(s, ORR, 'At 03:17 the air went. The pickup on that chip of Vesper kept saying “stars” in Kit’s voice.')
  }
  if (e.nacre) return
  e.nacre = true
  radio(s, KIT, 'Mara, I left my bearing at the relay in the rings. If you hear me twice, listen to the first one.', 'good')
}

export function tickEvidence(s, _dt, input = {}) {
  if (s.paused || (s.mission?.result && s.mission.result !== 'playing')) return
  const e = s.evidence
  const sites = s.place === 'rocky' ? vesper : s.place === 'moon' ? nacre : null
  // Sandbox travel can skip boarding. Never play a stale return cue on arrival.
  if (e.echoAt && (!sites?.includes(e.echoAt) || s.landed === false)) e.echoAt = ''
  if (sites && s.landed !== false && !s.nav?.jumping && !s.approach?.active) {
    if (s.voyage?.outside) {
      // Shore checks physical reach. Only accept a new site on this world.
      for (const action of Array.isArray(input?.actions) ? input.actions : []) {
        if (action?.type !== 'inspect' || !sites.includes(action.id) || e.found[action.id]) continue
        const id = action.id
        e.found[id] = true
        if (s.place === 'rocky') readVesper(s, id)
        else readNacre(s, id)
        if (vesper.every(key => e.found[key]) && nacre.every(key => e.found[key])) e.echoAt = id
      }
    } else if (e.echoAt) {
      // Save this last beat across a pause or reload at the lift. It belongs
      // to the world where the player collected the seventh reading.
      radio(s, ORR, `The lift’s sealed. I still have your footsteps on the ground mic. They’re heading back to ${names[e.echoAt]}.`)
      e.echoAt = ''
    }
  }
  guide(s)
}
