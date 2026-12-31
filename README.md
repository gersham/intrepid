# Intrepid · SC-07

[![Intrepid over Earth](docs/cover.jpg)](https://gersham.github.io/intrepid/)

An 88.20 m deep-survey scout with three permanent crew, two folding guest berths and an armoured survey carrier. The bridge sits inside the pressure hull. Two side passages run aft past the jump drive and power plants to the workshop above the vehicle bay.

[Mission briefing](https://gersham.github.io/intrepid/) · [Live ship](https://gersham.github.io/intrepid/viewer/#orbit) · [Deck plans](https://gersham.github.io/intrepid/plans.html#main) · [Gallery](https://gersham.github.io/intrepid/#gallery)

## Field guides

- [Refuelling](https://gersham.github.io/intrepid/refuel/) follows a scoop pass and a water pickup. Compare gas giants and estimate a carbon and water load. The refit uses combined flooded pellet beds. The reference load excludes crew water and cargo. The hose and refinery are design concepts.
- [Power plants & jump drive](https://gersham.github.io/intrepid/power/) explores the two matter–antimatter plants, estimates their feed and tests jump tracks across the Earth–Moon system.

## Explore

- [Orbit the hull](https://gersham.github.io/intrepid/viewer/#orbit) or [cut through the deck](https://gersham.github.io/intrepid/viewer/#deckplan). Drag to orbit and pinch or scroll to zoom.
- [Board the bridge](https://gersham.github.io/intrepid/viewer/#command). Use the on-screen controls or WASD to move. **V** opens the camera list, **O** shows the doors and **?** opens the controls.
- [Visit the guest office](https://gersham.github.io/intrepid/viewer/#guest?bunks=1) and press **U** to fold the berths. [Walk down the ramp](https://gersham.github.io/intrepid/viewer/#walkout) or [take the lift](https://gersham.github.io/intrepid/viewer/#ride).
- The [interactive plans](https://gersham.github.io/intrepid/plans.html#main) carry room selection, hatches and deployed fittings into the corresponding 3D view. Use the index above each drawing to choose a part by name. On the drawing, move with the arrow keys and press **Enter** or **Space** to select a part or operate a door. The [vector sheets](docs/diagrams) are also available individually.
- The [packed glTF model](docs/viewer/payload/Intrepid.glb) contains the hull, interior, materials and articulated parts. A reader must support meshopt compression and GPU instancing. The live viewer adds collision, environmental lighting, camera feeds and controls.

## Flight specification

Intrepid’s twin plasma torches trade thrust for endurance by varying exhaust velocity. Each can deliver 100 MN. Flight control limits the combined thrust to 200 MN and acceleration to 10 g. Cruise endurance is measured in days. The electrically powered 1,000 c jump drive consumes no propellant. It preserves the ship’s velocity and must clear every body’s tidal exclusion zone along the entire route.

See [Flight and navigation](FLIGHT.md) for the jump calculation, operating modes and example Earth–Moon and Earth–Mars missions. Keep fixed ratings in [ship.json](ship.json) under `systems`. Keep illustrative power, mass, reserves and travel times in the flight reference. The [viewer guide](viewer/CONTRACT.md#seating-and-flight) describes the controls available today.

When changing a flight rule, update the [shared ratings](web/flight.mjs), [plan descriptions and import handling](template.html) and [technical readout](site/build.mjs) together. Run the full web build and site check below. The build exercises saved plans and regenerates the briefing, plans and viewer in `docs/`.

## Build the web edition

The static site is in [docs](docs). Its links are relative to the project directory. Serve that directory over HTTP or HTTPS. A WebGL 2 context is needed for the 3D viewer. The briefing, photographs and plans work independently of it.

The source has been exercised with Node.js 26 and CPython 3.13. The web build uses the checked-in mesh and prints. It does not require Blender or a running application service.

```sh
npm ci --prefix viewer
node site/build.mjs
node site/check.mjs
```

The [refuel](site/refuel.html) and [power](site/power.html) templates share a [page generator](site/guides.mjs), [vector figures](site/field-figures.mjs) and [styles](docs/field.css). The [calculation module](docs/field.mjs) supplies the worked examples at build time and updates the same figures in the browser. The briefing-only build includes both guides.

For a briefing-only change, edit [the page](site/briefing.html), [stations](site/stations.mjs), [chart](site/chart.mjs), [drawing index](site/drawings.mjs) or [catalogue](site/catalogue.json). The [CSS](docs/flight.css) and [interaction code](docs/flight.js) live in the site directory. Run `node site/build.mjs --briefing-only` and the site check. The build updates files whose contents have changed. GitHub Pages serves the `docs` directory on `main`.

## Rebuild the ship

[ship.json](ship.json) and the drawing modules in the root define the layout. [build.mjs](build.mjs) checks the clearances, emits [the plan](model/plan.json) and assembles the drawing editor. The [model modules](model) construct the ship in metres. [viewer/refresh.py](viewer/refresh.py) exports, lights and packs the geometry, bakes walk maps and tests the result. See [the viewer guide](viewer/CONTRACT.md) for the coordinate system and camera contract.

With the Node dependencies installed, use a Python 3.13 environment and the pinned [requirements](requirements.txt). The geometry pipeline uses a POSIX file lock. The optional graphics tests use an EGL driver.

```sh
python -m pip install -r requirements.txt
python studio.py model
python studio.py geometry
python studio.py check
```

The model target reuses matching geometry on subsequent runs. It also produces an offline single-file viewer locally. For a separate native graphics check, run `node viewer/build.mjs --test orbit bridge hold section`. Run the regular web build first if starting from a fresh checkout.

## Photography and native scenes

The gallery contains web prints. The [print builder](site/photos.py) takes the named full-resolution PNGs in [the catalogue](site/catalogue.json), strips metadata and makes responsive WebP sizes with ImageMagick 7. Supply a camera ID to update only that print. Omit the IDs for a complete set.

```sh
python studio.py stills flight
python site/photos.py renders/final orbit
node site/build.mjs --briefing-only
node site/check.mjs
```

The still groups include flight, landed, living, inside, sections and trials. The locations target captures the ten viewer environments with offscreen WebGL. For the large packed Blender scenes use `python studio.py native flight landed`. The camera groups and lighting are defined in [studio.py](studio.py). Lighting probes and material maps are retrieved and verified on demand by [the texture loader](model/assets/fetch.py). A new lighting or sampling pass can produce a different print.

After changing the exterior, regenerate the native flight scene. [The airframe exporter](web/airframe.py) uses the Python requirements plus OpenCV to derive the five projections from the assembled mesh. The checked-in projections support vector builds without OpenCV. Use the `--sheets` option on the root drawing build for PNGs as well as SVGs, with librsvg installed.

## Credits

See [asset credits and rights](CREDITS.md), [viewer licences](viewer/LICENSES.txt) and the [font licence](docs/fonts/OFL.txt). No licence is granted here for the original design, artwork or source code.
