// A schematic of the fictional landing zone. Contours are generated in plan view.
function contours(x, y, rx, ry, rings, angle, phase) {
  const curves = []
  for (let r=1; r<=rings; r++) {
    const t = r / rings
    const points = []
    for (let i=0; i<72; i++) {
      const a = i * Math.PI/36
      const k = t * (1 + .096*Math.sin(3*a+phase+t) + .062*Math.sin(5*a-2*t) +
          .041*Math.cos(8*a+phase) + .016*Math.sin(13*a+3*t))
      const u = rx*k*Math.cos(a) + rx*.14*t*t
      const v = ry*k*Math.sin(a)
      points.push([x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle)]
        .map(n=>n.toFixed(1)).join(' '))
    }
    curves.push(`<path d="M${points.join(' ')}Z" opacity="${r%4===0 ? '.69' : '.36'}"/>`)
  }
  return curves.join('')
}

export function chart() {
  const ridges = [
    [260, -22, 258, 140, 12, -.28, 1],
    [408, 342, 241, 131, 12, -.48, .7],
    [625, 61, 119, 192, 10, -.26, 4],
    [30, 291, 86, 138, 7, -.43, 1.8]
  ].map(args=>contours(...args)).join('')
  return `<svg class="track" viewBox="0 0 620 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="track-title track-note">
  <title id="track-title">Tern Basin recovery route</title>
  <desc id="track-note">Land on the west shelf. Take the carrier northeast to the relay on the saddle. Follow the streambed east to the field camp. Return by the same route before the basin loses light.</desc>
  <defs>
    <pattern id="grid" width="40" height="40" x="30" y="26" patternUnits="userSpaceOnUse">
      <path d="M0 40V0H40" fill="none" stroke="#8cabbd" opacity=".2"/>
      <path d="M0 5V0H5" fill="none" stroke="#aec5cf" opacity=".38"/>
    </pattern>
    <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <path stroke="#f8b334" stroke-width="2" opacity=".38" d="M0 0V8"/>
    </pattern>
    <linearGradient id="map-shade" x2=".5" y2="1" x1=".25">
      <stop stop-color="#192f3d"/><stop offset="1" stop-color="#0c1b28"/>
    </linearGradient>
  </defs>
  <path fill="url(#map-shade)" d="M0 0H620V372H0Z"/>
  <g fill="none" stroke="#628198" stroke-width="1.15">${ridges}</g>
  <path fill="url(#grid)" d="M0 0H620V372H0Z"/>
  <path d="M-5 210q55 12 77-12t70-27l35 3 37-9 59 4 31-15 31-1 24-9 42-2 41-18 27-6 29 12 40-7 42-21 42-7" fill="none" stroke="#82b6cc" stroke-width="2.5" opacity=".62"/>
  <path fill="url(#hatch)" stroke="#f8b334" stroke-dasharray="4 5" d="M398 100 451 67 505 86 513 141 465 172 408 151Z"/>
  <path class="course" fill="none" stroke="#f8b334" stroke-width="3" stroke-dasharray="8 6" d="M128 265 173 240 202 205 248 197 295 157 322 134 363 119 408 126 458 111"/>
  <g class="map-type" fill="#f4f2ed" font-weight="bold" font-size="18">
    <g id="point-1" transform="translate(128 265)"><circle r="20" fill="#0e1d29" stroke="#f8b334" stroke-width="2"/><path fill="#f8b334" d="M0-9 9 8 0 4-9 8Z"/><text x="-19" y="44">West shelf</text></g>
    <g id="point-2" transform="translate(295 157)"><circle r="20" fill="#0e1d29" stroke="#f8b334" stroke-width="2"/><path fill="#f8b334" d="m0-9 9 9-9 9-9-9Z"/><text text-anchor="end" x="-12" y="-25">Relay 04</text></g>
    <g id="point-3" transform="translate(458 111)"><circle r="20" fill="#0e1d29" stroke="#f8b334" stroke-width="2"/><path fill="#f8b334" d="M-7-7H7V7H-7Z"/><text text-anchor="middle" x="0" y="-52">Field camp</text></g>
  </g>
  <g class="map-notes" font-family="monospace" letter-spacing="2" font-size="13" fill="#bed0da">
    <text x="144" y="330">LANDING ZONE</text><text x="422" y="192">SEARCH AREA</text>
    <text x="36" y="44" text-anchor="middle">N</text>
    <path fill="#dfebf0" d="m36 51 7 25-7-5-7 5Z"/>
    <path d="M491 323v8h90v-8m-45 8v-5" fill="none" stroke="#bed0da" stroke-width="2"/>
    <text x="536" y="316" text-anchor="middle">1 KM</text>
  </g>
  </svg>`
}
