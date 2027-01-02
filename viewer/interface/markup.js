// All markup here is static. Model, camera and error strings go through textContent.
const paths = {
  orbit: 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM6 10C2.8 12.5 1 15 2 16.7c1.3 2.4 6.9 2 12.5-.9s8.9-6.7 7.5-9.1c-.9-1.6-3.8-1.9-7.2-1',
  cutaway: 'M2 8l10-5 10 5-10 5Zm0 4.3 10 5 10-5M2 16.6l10 5 10-5',
  walk: 'M16.7 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 13l1.4-4L12 7l3.1 4.4 4 1.1M12 7l-2.1 7 5 3 .7 5M9.9 14l-2.2 5L4 21',
  sound: 'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  silent: 'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6M22 9l-6 6',
  guide: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.2 9a2.8 2.8 0 1 1 4.5 2.2c-1.2.8-1.7 1.1-1.7 2.4M12 16.7v.3',
  expand: 'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5',
  exit: 'M3 9h5V4M16 4v5h5M3 15h5v5M21 15h-5v5',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  up: 'm6 15 6-6 6 6',
  close: 'M6 6l12 12M6 18 18 6',
  grid: 'M3.5 3.5h6.4v6.4H3.5Zm10.6 0h6.4v6.4h-6.4ZM3.5 14.1h6.4v6.4H3.5Zm10.6 0h6.4v6.4h-6.4Z',
  spin: 'M14.5 9 18 6l-3.5-3M18 6h-6c-5.5 0-10 2.7-10 6s4.5 6 10 6h6M20.4 8.8c2.2 2 2.2 4.4 0 6.4M8 10.5v3M12 9v6M16 10.5v3',
  turret: 'M3 19h18M6 16v-5l3-2h6l3 2v5ZM10 9V3m4 6V3',
  ramp: 'M3 4h10v9H3zM3 8h7m3 5 8 6H3m3-6v6',
  cargo: 'M2 18V6l5-2v12l-5 2ZM22 18V6l-5-2v12l5 2ZM9 7h6M9 18h6M12 10v5m-2-2 2 2 2-2',
  bunks: 'M3 3v18M21 5v16M3 10h18M3 18h18M6 7h4M6 15h4M16 10v8m0-4h5',
  seat: 'M7 12 5 5a2 2 0 0 1 4-1l2.2 7H18a2 2 0 0 1 0 4H9l-2-3ZM4 9l2 7q.5 2 3 2h9M12 18v3m-3 0h6',
  lift: 'M5 3h14v18H5zM9 10l3-3 3 3M9 14l3 3 3-3',
  doors: 'M3 5h7v14H3ZM14 5h7v14h-7ZM6.5 9h.1M17.5 9h.1M6.5 15h.1M17.5 15h.1',
  opened: 'M2 5h3v14H2ZM19 5h3v14h-3ZM9 9l3-3 3 3M12 6v11',
  bulkhead: 'M4 21V6l3-3h10l3 3v15ZM12 3v18M8.5 11v3m7-3v3',
  unseal: 'M6 4H3v16h3M18 4h3v16h-3M10 9l-3 3 3 3m4-6 3 3-3 3',
  isolate: 'M12 4v16M3 12h6L6 9m3 3-3 3m15-3h-6l3-3m-3 3 3 3',
  earth: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM5 6.5l3 1 1 3 4 1.5 1 3-2.5 1.5-.5 4m10-10-4 .5-2-2 1-4.5',
  berth: 'M2 19h20M3 15l5-7 4 5 2-2 4 4M20 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  atmosphere: 'M3 10h12a3.5 3.5 0 1 0-3.5-3.5M2 14h17a2 2 0 0 0 0-4M6 18h5a2 2 0 1 1-2 2',
  jovian: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM4.5 7a25 25 0 0 0 15 0M3 11l6 .5m8 0 4-.5M4 16q7 1.5 16 0M16.5 12a3.5 2 0 1 1-7 0 3.5 2 0 1 1 7 0Z',
  moon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM14 15h.2M17 11h.2M8 15h.2',
  rings: 'M5 13a7 7 0 1 1 14-2M7 17a7 7 0 0 0 11-1.5M5 12c-7 5-4 7 8 2s12-9 5-7',
  belt: 'M5 5l5-2 4 3-1 4-5 2-5-3ZM14 15l5-3 3 4-2 4-5 1-2-3ZM4 16l3-1 2 3-2 3-4-2ZM19 5h.2',
  warp: 'M3 3l5.5 5.5m7 0L21 3M3 21l5.5-5.5m7 0L21 21M2 12h4m12 0h4M12 2v4m0 12v4M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  rocky: 'M2 19l6-10 4 6 4-8 6 12ZM7 11l2 2 1-1m4.5-2 2 2 1-2M11 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  pilot: 'M2 13h5l2-3h6l2 3h5M12 3v3m0 11v4M6.5 5.4a8.5 8.5 0 1 0 11 0M12 13.5v.1',
  deep: 'M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 3v4m-2-2h4m-2 11v5m-2.5-2.5h5',
  reset: 'M4 10a8.3 8.3 0 1 1 1.8 7.5M4 4v6h6',
  fly: 'M2 11 22 3l-8 19-3.1-8.6ZM10.9 13.4 22 3',
  lock: 'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 11v2m-1-1h2',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15M15 6v15',
  check: 'M4 12.5 9.5 18 20 6.5',
  search: 'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l6 6',
  link: 'M5 19 19 5M6 5h13v13',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
}

export function icon(name) {
  return `<svg class="iv-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}

// Split delta and clipped letterforms echo the scout's swept shoulders and hull stencils.
const signature = `
  <svg class="iv-crest" viewBox="0 0 38 44" aria-hidden="true">
    <path d="M17.8 1h2.4l5.3 19.4 11.3 14.3v3.6l-13.3-7.5L19 12.4 14.5 30.8 1.2 38.3v-3.6l11.3-14.3Z"/>
    <path d="m19 22 2.8 11.8L19 43l-2.8-9.2Z"/>
  </svg>
  <span class="iv-name">
    <span class="iv-sr">INTREPID</span>
    <svg class="iv-wordmark" viewBox="0 0 156 16" fill-rule="evenodd" aria-hidden="true">
      <path d="M0 0h3.4v16H0ZM11 16V0h3.6l10.6 11.5V0h3.2v16h-3.6L14.2 4.5V16ZM35 0h17v2.9h-6.8V16h-3.4V2.9H35Z
      M58.5 16V0h14l3 3v5l-2.6 2.6h-1.8l5.1 5.4h-4.4l-5-5.4h-5V16Zm3.3-8.1h9l1.4-1.4V4.2l-1.4-1.4h-9Z
      M83 0h15v2.8H86.3v3.7H97v2.8H86.3v3.9H98V16H83ZM105 0h13.6l3 3v5.3l-3 3h-10.3V16H105Zm3.3 8.5h8.8l1.2-1.2V4l-1.2-1.2h-8.8Z
      M128 0h3.3v16H128ZM139 0h13l4 4v8l-4 4h-13Zm3.3 2.8v10.4h8.3l2.1-2.1V4.9l-2.1-2.1Z"/>
    </svg>
    <span class="iv-registration"><b>SC-07</b>Deep survey scout</span>
  </span>`

function tool(name, label, key, shortcut = '', short = label) {
  const title = shortcut ? `${label} (${shortcut})` : label
  return `<button type="button" data-tool="${key}" title="${title}" aria-label="${label}"
    ${shortcut ? `aria-keyshortcuts="${shortcut}"` : ''}>${icon(name)}
    <span class="iv-long">${label}</span><span class="iv-short">${short}</span></button>`
}

const close = `<button type="button" class="iv-close" aria-label="Close" title="Close (Esc)">${icon('close')}</button>`
const planLink = `<a data-plan href="../plans.html" target="_blank" rel="noopener">Deck plan ${icon('link')}</a>`
const download = `<a href="payload/Intrepid.glb" download="Intrepid.glb">GLB model ${icon('download')}</a>`

const guide = `
  <section id="iv-guide" class="iv-panel" aria-label="Viewer guide" hidden>
    <div class="iv-panel-head"><h2>Viewer guide</h2>${close}</div>
    <div class="iv-scroll" tabindex="0" role="region" aria-label="Controls and settings">
      <div class="iv-intro"><h3></h3><p></p></div>
      <div class="iv-quality">
        <div>Quality <span class="iv-fps"></span></div>
        <div role="group" aria-label="Rendering quality">
          <button type="button" data-quality="balanced">Balanced</button>
          <button type="button" data-quality="high">High</button>
        </div>
      </div>
      <div class="iv-quality iv-audio">
        <button type="button" class="iv-sound" aria-label="Ship ambience" aria-keyshortcuts="N"></button>
        <label for="iv-volume">Ship ambience <kbd>N</kbd></label>
        <input type="range" id="iv-volume" min="0" max="100" step="1" value="54">
        <output for="iv-volume">54%</output>
      </div>
      <div class="iv-tips">
        <p>Choose Location to change the surroundings. Flight views leave the berth and Landed views return to Caldera 09. Interior views keep your location.</p>
        <p>Press M for Mission. Change any of the three payloads, board the six-seat pod, launch survey drones or inspect the landing gear.</p>
        <p>Use Doors to operate individual doors or to open or isolate the interior. Interior doors close after 20 seconds and wait for anyone in the doorway.</p>
      </div>
      <div class="iv-tips" data-in="orbit cutaway">
        <div>Orbit <span class="iv-desktop">Drag or arrow keys</span><span class="iv-touch">Drag</span></div>
        <div>Pan <span class="iv-desktop">Right-drag</span><span class="iv-touch">Drag with two fingers</span></div>
        <div>Zoom <span class="iv-desktop">Scroll or + / −</span><span class="iv-touch">Pinch</span></div>
        <div>Focus <span class="iv-desktop">Double-click</span><span class="iv-touch">Double-tap</span></div>
        <p data-in="cutaway">Choose a deck or drag the slider to change the height of the cut.</p>
      </div>
      <div class="iv-tips" data-in="walk">
        <div>Move <span class="iv-desktop"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span class="iv-touch">Left stick</span></div>
        <div>Look around <span class="iv-desktop">Drag or arrow keys</span><span class="iv-touch">Drag</span></div>
        <div class="iv-desktop">Move faster <kbd>Shift</kbd></div>
        <div class="iv-fitting-hint iv-desktop" hidden><span></span><kbd>U</kbd></div>
        <div class="iv-desktop">Nearest door <kbd>I</kbd></div>
        <div class="iv-desktop">Free flight <kbd>G</kbd></div>
        <div class="iv-desktop">Rise / descend in flight <span><kbd>E</kbd> <kbd>Q</kbd></span></div>
        <div class="iv-lock-hint iv-desktop">Release mouse <kbd>Esc</kbd></div>
        <p>Tap a seat or press X nearby to sit. Press X to stand. Pilot takes you straight to the captain’s chair.</p>
        <p>In flight, W/S pitch up and down, A/D turn and Q/E bank. Drag to look around. Use Y to switch between Chase and your seat. Press R to return to your original heading.</p>
        <p>Click or tap a door or its control in Walk. The nearby door also has an on-screen button.</p>
        <p class="iv-touch">Tap Fly, then look up or down as you move to change altitude.</p>
        <p class="iv-map-note"></p>
      </div>
      <div class="iv-tips iv-desktop">
        <div>Choose a view <span><kbd>V</kbd> or <kbd>1</kbd>–<kbd>7</kbd></span></div>
        <div>Find a view <kbd>/</kbd></div>
        <div>Reset view <kbd>R</kbd></div>
        <div>Boarding lift <kbd>L</kbd></div>
        <div data-landed>Vehicle ramp <kbd>T</kbd></div>
        <div data-landed>Cargo hatches <kbd>C</kbd></div>
        <div>Doors panel <kbd>O</kbd></div>
        <p>The two bay locks seal the opposite door before opening. Select a cycling door again to cancel.</p>
        <div>Ladders <kbd>E</kbd> Up <kbd>Q</kbd> Down</div>
        <p>Use a ladder at P1, P2, S1 or S2 to reach the Jeffries tubes. Move along the grating to the crossover at avionics. Tap a rung or use the ladder controls to change level.</p>
        <div>Launch covers <kbd>B</kbd></div>
        <div>Hide interface <kbd>H</kbd></div>
        <div class="iv-full-hint">Full screen <kbd>F</kbd></div>
      </div>
      <div class="iv-tips iv-touch">
        <div>Choose a view <span>Tap the view name</span></div>
        <div>Change views <span>Swipe the view name</span></div>
        <div>Return to orbit <span>Tap the ship logo</span></div>
      </div>
      <div class="iv-tips" data-landed>
        <p>Use L on the yellow ring at the bridge junction to ride up through the roof lock. Return to the ring to descend. The bow lift has its own call button. The cargo hatches open above ground. In Walk, move aft and stand clear of both hatches to operate them.</p>
      </div>
      <nav class="iv-links" aria-label="Ship files">
        ${planLink}<a href="../#gallery" target="_blank" rel="noopener">Gallery ${icon('link')}</a>
        <a href="../#briefing" target="_blank" rel="noopener">Briefing ${icon('link')}</a>${download}
      </nav>
      <p class="iv-credit">Earth maps by <a target="_blank" rel="noopener" href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Rescaled and relit with a simulated atmosphere.</p>
    </div>
  </section>`

const locations = `
  <section id="iv-locations" class="iv-panel" aria-label="Location settings" hidden>
    <div class="iv-panel-head"><h2>Location</h2>${close}</div>
    <div class="iv-scroll" role="group" aria-label="Choose a location"></div>
    <a class="iv-location-stills" target="_blank" rel="noopener">View location in gallery ${icon('link')}</a>
  </section>`

const doors = `
  <section id="iv-doors" class="iv-panel" aria-label="Doors" hidden>
    <div class="iv-panel-head"><h2>Doors</h2><span class="iv-open-count"></span>${close}</div>
    <div class="iv-commands" role="group" aria-label="Interior doors">
      <button type="button" data-isolate="false">${icon('unseal')}Open interior</button>
      <button type="button" data-isolate="true">${icon('isolate')}Isolate</button>
    </div>
    <div class="iv-filters">
      <label class="iv-search">${icon('search')}
        <input type="search" placeholder="Find a door" aria-label="Find a door" aria-controls="iv-gate-list"
          spellcheck="false" autocomplete="off" enterkeyhint="go">
      </label>
      <label class="iv-group">
        <select aria-label="Door group" aria-controls="iv-gate-list"><option value="">All groups</option></select>
        ${icon('up')}
      </label>
    </div>
    <div class="iv-scroll" id="iv-gate-list"></div>
    <div class="iv-empty" hidden><span></span><button type="button">Clear filters</button></div>
    <span class="iv-sr iv-matches" role="status"></span>
  </section>`

export const template = `
  <div class="iv-surface">
    <div class="iv-top">
      <button type="button" class="iv-brand" aria-label="Intrepid, return to orbit" title="Return to orbit">${signature}</button>
      <nav class="iv-modes iv-bar" aria-label="Exploration mode">
        <button type="button" data-mode="orbit">${icon('orbit')} Orbit</button>
        <button type="button" data-mode="cutaway">${icon('cutaway')} Cutaway</button>
        <button type="button" data-mode="walk">${icon('walk')} Walk</button>
        <button type="button" class="iv-pilot" aria-keyshortcuts="P" title="Take the captain’s chair (P)">${icon('pilot')} Pilot</button>
      </nav>
      <div class="iv-utilities iv-bar">
        <button type="button" class="iv-location" aria-controls="iv-locations" aria-expanded="false">
          ${icon('earth')}<span>Location<b></b></span>${icon('up')}
        </button>
        <button type="button" class="iv-mission" aria-controls="iv-mission" aria-expanded="false" aria-keyshortcuts="M" title="Mission (M)">
          ${icon('grid')}Mission
        </button>
        <button type="button" class="iv-doors" aria-controls="iv-doors" aria-expanded="false" aria-keyshortcuts="O" title="Doors (O)">
          ${icon('bulkhead')}Doors
        </button>
        <button type="button" class="iv-sound" aria-label="Ship ambience" aria-keyshortcuts="N"></button>
        <button type="button" class="iv-help" aria-controls="iv-guide" aria-expanded="false" aria-label="Viewer guide" title="Viewer guide (?)">
          ${icon('guide')}<span>Guide</span>
        </button>
        <button type="button" class="iv-full" aria-keyshortcuts="F">${icon('expand')}</button>
      </div>
      <div class="iv-locked iv-bar"><kbd>Esc</kbd> Release mouse</div>
    </div>

    <div class="iv-transfer iv-bar" hidden role="group" aria-label="Freight handling">
      <button type="button" data-run-hoist>Start</button>
      <div class="iv-pair"><span data-transfer-mode></span><b data-transfer-route></b></div>
      <input type="range" min="0" max="1440" aria-label="Loading sequence" step="1" value="0">
      <output>0 / 24</output>
      <button type="button" data-change-hoist>Gantry</button>
    </div>
    <div class="iv-bottom">
      <nav class="iv-views iv-bar" aria-label="Camera views">
        <button type="button" class="iv-choose" aria-controls="iv-picker" aria-expanded="false" aria-keyshortcuts="V" title="Choose a view (V)">
          ${icon('grid')}<span class="iv-caption" aria-live="polite" aria-atomic="true">
            <span class="iv-category"><b></b><span></span></span>
            <span class="iv-title"></span>
          </span>${icon('up')}
        </button>
        <button type="button" class="iv-prev" aria-label="Previous view">${icon('back')}</button>
        <button type="button" class="iv-next" aria-label="Next view">${icon('next')}</button>
      </nav>

      <div class="iv-tools iv-bar" role="group" aria-label="View controls">
        <div class="iv-section" data-in="cutaway">
          <div>
            <span class="iv-level">
              <select aria-label="Cutaway level"><option value="" disabled hidden>Section</option></select>
              ${icon('up')}
            </span>
            <output for="iv-cut"></output>
          </div>
          <input type="range" id="iv-cut" min="-3" max="6" step="0.05" aria-label="Section height">
        </div>
        <span class="iv-level iv-tank" hidden>
          <select id="iv-tank" aria-label="Inspect tank"></select>${icon('up')}
        </span>
        <div data-in="orbit">${tool('spin', 'Auto-rotate', 'spin', '', 'Spin')}</div>
        <div data-trial hidden>${tool('turret','Turret','turret')}</div>
        <div data-lift hidden>${tool('lift','Boarding lift','lift','L','Lift')}</div>
        <div data-vehicle hidden>${tool('ramp','Vehicle ramp','ramp','T','Ramp')}</div>
        <div data-cargo hidden>${tool('cargo', 'Cargo hatches', 'cargo', 'C', 'Cargo')}</div>
        <div data-fitting hidden>${tool('seat', 'Fold down seats', 'fitting', 'U', 'Seats')}</div>
        <div data-covers>${tool('doors', 'Launch covers', 'doors', 'B', 'Covers')}</div>
        <div data-in="walk">
          ${tool('map', 'Deck map', 'map', '', 'Map')}
          ${tool('orbit', 'Chase', 'chase', 'Y', 'Chase')}
          ${tool('fly', 'Free flight', 'ghost', 'G', 'Fly')}
          ${tool('lock', 'Lock mouse', 'lock', '', 'Lock')}
        </div>
        ${tool('reset', 'Reset view', 'reset', 'R', 'Reset')}
      </div>
    </div>
    <figure class="iv-locator" hidden>
      <div class="iv-scope"><svg viewBox="-12 -12 24 24" aria-hidden="true"></svg><span>Bow</span></div>
      <figcaption></figcaption>
    </figure>
    <div class="iv-stick" data-in="walk" aria-hidden="true"><span></span></div>
    <button type="button" class="iv-near" data-tool="gate" aria-keyshortcuts="I" hidden>
      ${icon('bulkhead')}<span class="iv-gate-label"><strong></strong><span class="iv-reason" hidden></span></span>
      <kbd class="iv-desktop">I</kbd>
    </button>
    <div class="iv-ladder iv-bar" role="group" aria-label="Ladder access" hidden>
      <span class="iv-ladder-name"></span>
      <button type="button" data-climb="up" aria-keyshortcuts="E"><span></span><kbd class="iv-desktop">E</kbd></button>
      <button type="button" data-climb="down" aria-keyshortcuts="Q"><span></span><kbd class="iv-desktop">Q</kbd></button>
      <button type="button" data-ladder-gate aria-keyshortcuts="I"><span></span><kbd class="iv-desktop">I</kbd></button>
    </div>
    <button type="button" class="iv-near iv-drive-offer" data-board-vehicle aria-keyshortcuts="X" hidden>
      ${icon('seat')}<span></span><kbd class="iv-desktop">X</kbd>
    </button>
    <div class="iv-seating" hidden>
      <div class="iv-occupant iv-bar">
        <button type="button" class="iv-sit" aria-keyshortcuts="X">${icon('seat')}<b></b><kbd class="iv-desktop">X</kbd></button>
        <select aria-label="Bridge station" class="iv-stations" hidden>
          <option value="captain">Captain</option><option value="helm">Helm</option><option value="operations">Operations</option>
        </select>
        <span class="iv-seat-name" hidden></span>
        <button type="button" class="iv-choose-sky" hidden>Landed · Choose flight</button>
      </div>
      <div class="iv-flight iv-bar" aria-label="Flight controls" role="group" hidden>
        <div class="iv-attitude" aria-hidden="true"><i></i></div>
        ${[['Pitch','W','S','up','down'],['Turn','A','D','left','right'],['Bank','Q','E','left','right']].map(([axis,a,b,low,high])=>
          '<div class="iv-axis"><span>'+axis+' <output></output></span>'+
          [[a,low],[b,high]].map(([code,dir])=>'<button type="button" aria-keyshortcuts="'+code+'" aria-label="'+axis+' '+dir+'" title="'+axis+' '+dir+' ('+code+')" data-steer="Key'+code+'"><b>'+code+'</b><span>'+({up:'↑',down:'↓',left:axis==='Bank'?'↶':'←',right:axis==='Bank'?'↷':'→'})[dir]+'</span></button>').join('')+'</div>'
        ).join('')}
      </div>
    </div>
    <nav id="iv-picker" class="iv-panel" aria-label="Choose a view" hidden>
      <div class="iv-panel-head">
        <label class="iv-search">${icon('search')}
          <input type="search" placeholder="Find a view" aria-label="Find a view" aria-keyshortcuts="/"
            aria-controls="iv-list" spellcheck="false" autocomplete="off" enterkeyhint="go">
          <kbd>/</kbd>
        </label>
        ${close}
      </div>
      <div class="iv-preview" aria-hidden="true">
        <div><span></span><strong></strong></div>
        <svg></svg>
      </div>
      <div class="iv-scroll" id="iv-list"></div>
      <div class="iv-empty" hidden>No matching views<button type="button">Clear search</button></div>
      <span class="iv-sr iv-count" role="status"></span>
    </nav>
    ${guide}
    ${locations}
    <section id="iv-mission" class="iv-panel" aria-label="Mission" hidden>
      <div class="iv-panel-head"><h2>Mission</h2>${close}</div>
      <div class="iv-scroll"></div>
    </section>
    ${doors}
  </div>

  <div class="iv-status" hidden>
    <div class="iv-signature">${signature}</div>
    <div class="iv-loading">
      <div><span role="status">Loading model</span><span class="iv-percent"></span></div>
      <div class="iv-track" role="progressbar" aria-label="Loading model" aria-valuemin="0" aria-valuemax="100"><span></span></div>
    </div>
    <div class="iv-failure" role="alert" hidden>
      <h2>Unable to display Intrepid</h2><p></p>
      <div><button type="button" class="iv-retry">Reload viewer</button>${planLink}${download}</div>
    </div>
  </div>`
