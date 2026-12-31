# Intrepid SC-07 · Flight and navigation

Use the rules in the first two sections for ship specifications, mission writing and future flight controls. The worked examples below them are planning estimates. The current viewer models orientation and the ship’s mechanisms. It does not fly trajectories, consume propellant or enforce jump limits.

## Jump drive

Intrepid travels at **1,000 c** in jump and consumes **no propellant**. The field draws electrical power from the two plants. It needs no separate jump fuel. A tidal gradient across the hull destabilizes the fictional jump field. The limit is **10⁻¹¹ s⁻²**. It applies independently to every external gravitating body.

For a body with gravitational parameter `μ = GM` and centre-to-ship distance `r`, use the magnitude of its radial gravity gradient.

```text
gradient = 2μ / r³
exclusion radius = (2μ / 10⁻¹¹ s⁻²)^(1/3)
```

- **Entry, path and exit** must all stay strictly below the limit for every body. A tangent contact counts as a violation. Check where each body will be when the ship passes it. Clear endpoints alone cannot certify a route.
- **Overlapping zones** form one forbidden region. Use the largest individual gradient. Opposing pulls cannot cancel an exclusion zone. Neither free fall nor onboard gravity control changes the test.
- **Velocity carries through** in a common inertial frame. The ship emerges with its entry velocity vector. Plan the approach, velocity matching and braking on the torches. The jump rating describes transit speed only.

These approximate radii use [JPL gravitational parameters](https://ssd.jpl.nasa.gov/astro_par.html) and the [radial tidal gradient](https://www.pas.rochester.edu/~dmw/astr111/Lectures/Lect_17.pdf#page=26). Measure from the centre of the body, including when planning a surface departure. Use the unrounded formula for clearance.

| Body | Exclusion radius |
| --- | ---: |
| Moon | 99,350 km |
| Mars | 204,600 km |
| Earth | 430,400 km |
| Jupiter | 2,937,000 km |
| Sun | 29,830,000 km (0.20 AU) |

The table uses the Mars and Jupiter system masses as approximations. With the Moon at its [mean distance of 384,400 km](https://science.nasa.gov/moon/facts/), the zones overlap and extend about 484,000 km from Earth in the Moon’s direction. The direct lunar run stays on conventional propulsion. Gas giants require a long approach to reach scooping altitude. A ship near Earth’s orbit can jump to another star as soon as its route clears the local zones and the Sun’s exclusion sphere.

## Plasma torches and gravity control

The two matter–antimatter power plants supply energy. The plasma torches use **carbon pellets and water** as stored reaction mass. Each feed has its own metering circuit. The torches turn the feed into plasma and accelerate it aft through magnetic nozzles.

In atmosphere the wing plants separate the incoming stream. They can recover water, crack methane into carbon and hydrogen, and pass collected or recovered hydrogen straight to the torches during the collection run. The 137 propulsion vessels carry no liquid hydrogen. The six forward crew tanks have a separate water system. On the ground, the ventral connectors are keyed for dry carbon on the port side (P 01) and torch water to starboard (S 02).

**Each torch is rated for 100 MN.** The pair can supply 200 MN. Flight control limits acceleration to **10 g**. At mass `m` in kg, available thrust in newtons is `min(200e6, 10 × 9.80665 × m)`. Intrepid starts at 9.60 g for the reference load below. She reaches 10 g as mass falls and then trims thrust. Propellant supply and heat rejection limit the duration of a high-thrust burn. The same load provides **days at cruise**.

At fixed jet power, thrust and propellant flow follow the ideal [electric propulsion relations](https://descanso.jpl.nasa.gov/SciTechBook/series4/Electric_Propulsion_2nd_edition.pdf#page=44).

```text
F = ṁ vₑ                Pjet = F vₑ / 2
F = 2 Pjet / vₑ         ṁ = 2 Pjet / vₑ²
```

Doubling exhaust velocity halves thrust and quarters propellant flow. At a steady setting, the same tank lasts four times as long. For the same mass ratio at constant exhaust velocity, the available ideal velocity change doubles.

Grav plates provide deck gravity and inertial compensation. The separate null-g system supports planetary hover and approximately −0.5 g of acceleration in the ship’s sign convention. The compensation limit is unspecified. Neither system erases external velocity or reduces the mass used for torch calculations.

## Installed storage

All **137 propulsion tanks** carry a flooded bed of graphite pellets. A screen retains the solids while water flows through them. A pellet meter and a separate water pickup allow either feed to vary without keeping a slurry suspended. The six forward crew tanks share neither circuit.

The [tank register](docs/diagrams/tankage.csv) integrates four sections of each liner, allowing 80 mm for structure and insulation on propulsion tanks and 40 mm on crew tanks. Count each wing bank once. The fixed tail above and aft of the ramp carries 24 of the propulsion vessels. The [load planner](https://gersham.github.io/intrepid/refuel/#load) uses these figures.

Follow [A23C on the plan](https://gersham.github.io/intrepid/plans.html#tankage?tank=A23C) to its [upper hull mount](https://gersham.github.io/intrepid/viewer/#attictanks?tank=A23C). The [section through its jacket](https://gersham.github.io/intrepid/refuel/#a23c) shows how 2,324 litres of water fit between the pellets. Another 3,370 litres outside the bed bring A23C’s total to 5,694 litres.

The separate crew system holds 27,131 litres at 98% fill. Counting both systems gives **579,059 litres** of water aboard. Only the 551,928 litres in the propulsion tanks contribute to torch endurance.

| Bank | Vessels | Net interior | Reference mass |
| --- | ---: | ---: | ---: |
| Upper hull | 46 | 438.864 m³ | 438.477 t |
| Lower hull | 33 | 229.374 m³ | 229.172 t |
| Wings | 34 | 325.205 m³ | 324.918 t |
| Fixed tail | 24 | 132.941 m³ | 132.824 t |
| **Propulsion** | **137** | **1,126.384 m³** | **1,125.391 t** |
| Crew water | 6 | 27.684 m³ | 27.082 t |

### Where the water goes

The reference load divides the liner volume into equal nominal allowances for a bulk pellet bed and liquid. Graphite occupies 60% of the bed at [1,700 kg/m³](https://www.uk-cg.com/wp-content/uploads/2024/04/specialty-graphites-2024.pdf#page=2) for a representative grade. The water load uses 98% of the liquid allowance at [998.2 kg/m³ at 20 °C](https://pubs.usgs.gov/wri/1984/4369/report.pdf#page=33). Packing, fill and liner thickness are design assumptions.

| Interior use | Share | All propulsion tanks |
| --- | ---: | ---: |
| Graphite in the bed | 30% | 337.915 m³ |
| Water between pellets | 20% | 225.277 m³ |
| Water outside the bed | 29% | 326.651 m³ |
| Screens, feed gear and expansion margin | 21% | 236.541 m³ |

The two water rows add up to **551,928 L** of torch water. The mass split is **574.456 t carbon and 550.935 t water**. The six forward crew tanks add 27,131 L at 98% fill, for **579,059 L of water** aboard. The spaces between pellets are counted once.

If a larger basket occupied 62.5% of every liner at the same packing, keeping an equal nominal liquid allowance and its 2% headroom would use 98.75% of the interior. This geometric illustration gives 1,406.738 t of propellant and 8.47 g initially before crew water or cargo. It leaves just 1.25% of the liner for all headroom and makes no allowance for service equipment. The reference load retains the 21% margin. Structural load, cooling, feed hardware and landing capacity remain open engineering questions.

## Worked endurance estimates

Use **1,000 tonnes dry** plus the reference propellant load. Before cargo and crew water that is **2,125.391 t** at **9.60 g**. Adding the crew water gives **2,152.472 t** at **9.47 g**. Add any vehicle, equipment or cargo outside the dry mass before calculating the initial acceleration.

The [cockpit artwork](model/avionics.py) shows 8.18 and 8.21 TW. In this example, 80% of their combined 16.39 TW reaches the jets, giving **13.112 TW**. That fraction of delivered electrical power is independent of the conversion efficiency inside each plant. Initial full-thrust flow is 1,525 kg/s. After 56 seconds the reference mass reaches 2,039.43 t. Flight control holds 10 g by reducing force and flow.

| Command | To propellant exhaustion | Retaining 20% |
| --- | ---: | ---: |
| Survey, 0.5 g | 160.4 h | 104.8 h |
| Cruise, 0.75 g | 71.3 h | 46.6 h |
| Fast transit, 1 g | 40.1 h | 26.2 h |
| High acceleration, 2 g | 10.0 h | 6.5 h |
| Maximum, 9.60 to 10 g | 24.1 min | 15.8 min |

At fixed thrust use `ṁ = F²/(2 Pjet)`. At constant acceleration use `t = 2 Pjet (1/m_final − 1/m_initial) / a²` in SI units. These are ideal propellant limits, before thermal limits or feed losses. The [interactive burn trace](https://gersham.github.io/intrepid/power/#thrust) follows the first four minutes of the maximum command. The [calculation module](docs/field.mjs) supplies both guides.

## Mission planning examples

### Earth to the Moon and back

The standard target is **three hours each way** without refuelling, plus a surface stop. An idealised straight-line check at the mean 384,400 km distance allows 30 minutes per leg for null-g ascent and landing and two minutes to reverse for braking. Each leg uses two 4,440-second burns at 1.94 g with a 120-second coast between them. With the reference mass and power, four burns leave roughly **35%** of the propellant on return. The calculation excludes gravity losses, orbital motion, cargo and crew water. It is a timing check only.

### Earth to Mars

For the [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) example on 30 December 2026, separation was about 138 million km. A straight four-day leg on the torches, reversing at midpoint, takes about 0.47 g and leaves 29% of the reference propellant at arrival. A real itinerary depends on the changing geometry, thrust schedule and reserve requirement.

With a clear jump route, budget **several hours** for departure and arrival under conventional propulsion. At 1,000 c, traversing 138 million km takes only 0.46 seconds. The actual jump starts outside Earth’s exclusion zone and ends outside Mars’s. If the direct path cuts the Sun’s zone, plot a clear route around it.
