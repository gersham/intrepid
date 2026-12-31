# Intrepid SC-07 · Flight and navigation

Use this reference for navigation orders and load planning. The [passage calculator](https://gersham.github.io/intrepid/power/#diamond) budgets the diamond rods on line. The [load planner](https://gersham.github.io/intrepid/refuel/#load) tracks carbon, water and cargo separately.

## Electrical power and diamond rods

Intrepid has two **450 GW field-induced matter converters** on a common **900 GW** bus. Each plant holds one **5.2 kg synthetic diamond rod**, giving **10.4 kg** of fuel aboard. A motor advances the tip into a confined field. Only material in the field converts to energy. The conversion mechanism and **99.999999%** electrical efficiency are assumptions of the setting.

The feed brake stops the rod if power fails. The field collapses and the remaining crystal stays solid. A damaged plant can still discharge stored electrical energy or release hot coolant. Independent batteries supply emergency controls and restart power. A surviving plant can run both torches at 360 GW with 90 GW left for other loads. Allow 40 GW for services and 50 GW remains for discretionary loads.

Replace one keyed cartridge at a time through the [ventral ports](https://gersham.github.io/intrepid/viewer/#canisters?open=reactS) at station 51.075. Port serves Plant 01 and starboard serves Plant 02. The larger forward sockets take graphite and water for the torches. The scoops cannot replenish the rods.

For electrical load `P` in watts and elapsed time `t` in seconds, calculate the **total diamond mass** in kilograms across the active rods. Add the energies of successive legs before applying the reserve. Add simultaneous loads on the bus only once.

```text
c = 299,792,458 m/s                     η = 0.99999999
diamond consumed = Σ(P × t) / (η c²)
departure mass = diamond consumed / (1 − arrival fraction)
```

At maximum output each rod supplies **5.007 mg/s**. Combined consumption is **10.014 mg/s** or **36.050 g/h**. A 20% arrival reserve requires dividing consumption by 0.80. Divide the result between the active rods for equal load sharing. With one plant isolated, count only its partner’s fuel. A single full rod supports 54.09 days of jump alone, or 43.27 days with a 20% reserve.

### Peak load order

At **900 GW continuous output** a fresh pair of rods lasts **288.49 hours** (12 days 29 minutes) or **230.79 hours** (9 days 14 hours 47 minutes) with a 20% arrival reserve. One plant at 450 GW on a single full rod lasts just as long.

| Peak circuit | Power allowance |
| --- | ---: |
| Both plasma torches | 360 GW |
| Shields and weapons, shared | 500 GW |
| Ship services and auxiliaries | 40 GW |
| **Total** | **900 GW** |

This is a peak operating order. Meter actual shield, weapon and service loads during cruise. The jump field replaces the torch load during superluminal transit. A 90-day field-only passage leaves enough energy for **48.49 hours** at full plant output. To make the same passage with simultaneous services, their average load must stay under 20.20 GW even with no arrival reserve.

## Jump drive

The drive draws **100 GW at 450 c**, or 11.11% of combined plant capacity. The drive uses plant electricity and leaves the torch tanks untouched. At equal load sharing, each plant supplies 50 GW to the field. The torches remain idle through transit.

**Nominal jump range is 110.88 light-years in 90 days**. The field uses 8.65197 kg of diamond, leaving 1.74803 kg, or 16.81%. The same fuel also powers normal ship services and torch burns. Every additional continuous gigawatt over 90 days costs 86.52 g of diamond.

| Jump at 450 c, field only | Days | Light-years | Diamond left |
| --- | ---: | ---: | ---: |
| 20% arrival reserve | 86.55 | 106.63 | 2.080 kg |
| Nominal three-month passage | 90.00 | 110.88 | 1.748 kg |
| Both rods spent | 108.18 | 133.29 | 0 kg |

For shorter passages, the following example budgets **30 days** independently of the full complement.

| 30 days in continuous jump | Port rod | Starboard rod | Total |
| --- | ---: | ---: | ---: |
| Consumed | 1.44199 kg | 1.44199 kg | 2.88399 kg |
| Load for 20% remaining | 1.80249 kg | 1.80249 kg | 3.60499 kg |
| Remaining at arrival | 0.36050 kg | 0.36050 kg | 0.72100 kg |

The field uses **259.2 PJ** in 720 hours and covers **36.96 light-years** on a clear track. Allow **3.605 kg total** with a 20% reserve. When ordering each rod to whole grams, issue at least 1.803 kg per side. This allocation covers the drive alone. Add 28.84 g of diamond per extra GW of continuous ship services over the same 30 days. Budget the departure and braking burns separately. For example, an hour of rated torch operation on either side of the jump brings consumption to **2.913 kg total**, requiring **3.642 kg** when rounded up to whole grams with the same reserve.

The field cuts out at a tidal gradient of **10⁻¹¹ s⁻²**. Check every external gravitating body independently.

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

The two matter converters supply energy. The plasma torches use **carbon pellets and water** as stored reaction mass. Each feed has its own metering circuit. The torches turn the feed into plasma and accelerate it aft through magnetic nozzles.

In atmosphere the wing plants separate the incoming stream. They can recover water, crack methane into carbon and hydrogen, and pass collected or recovered hydrogen straight to the torches during the collection run. The 137 propulsion vessels carry no liquid hydrogen. The six forward crew tanks have a separate water system. On the ground, the ventral connectors are keyed for dry carbon on the port side (P 01) and torch water to starboard (S 02).

**Each torch is rated for 100 MN.** The pair can supply 200 MN. Flight control limits acceleration to **10 g**. At mass `m` in kg, available thrust in newtons is `min(200e6, 10 × 9.80665 × m)`. Intrepid starts at 9.64 g for the reference load below. She reaches 10 g as mass falls and then trims thrust. Propellant supply and heat rejection limit the duration of a high-thrust burn. The same load provides **days at cruise**.

The torch field multiplies thrust per jet watt by **100** at a given exhaust velocity. The torches draw **360 GW together**, or 180 GW per torch. Of this draw 80% reaches the two accelerators, **288 GW** in all. The other 540 GW of installed bus capacity remains available for ship services. A single 450 GW plant can carry both torches. Use **28.8 TW equivalent jet power** only when calculating thrust and reaction-mass flow. Meter the actual bus draw at the plants. The gain does not apply to jump, plant conversion or the gravity systems.

For a combined thrust `F` and effective exhaust velocity `vₑ`, the [variable-exhaust equations](https://descanso.jpl.nasa.gov/SciTechBook/series4/Electric_Propulsion_2nd_edition.pdf#page=44) use the field-adjusted power.

```text
P_effective = 100 × 0.80 × P_torch
F = ṁ vₑ = 2 P_effective / vₑ
ṁ = F² / (2 P_effective)
```

At 200 MN the two nozzles deliver a combined **694.44 kg/s** at **288 km/s**. To extend a burn, raise the exhaust velocity and meter less reaction mass. At full power, halving thrust quarters the flow. The torch circuit draws **14.420 g/h** of diamond at the rated setting. Check both supplies before departure.

Grav plates provide deck gravity and inertial compensation. The separate null-g system supports planetary hover and approximately −0.5 g of acceleration in the ship’s sign convention. The compensation limit is unspecified. Neither system erases external velocity or reduces the mass used for torch calculations.

## Installed storage

All **137 propulsion tanks** carry a flooded bed of graphite pellets. A screen retains the solids while water flows through them. A pellet meter and a separate water pickup allow either feed to vary without keeping a slurry suspended. The six forward crew tanks share neither circuit.

The [tank register](docs/diagrams/tankage.csv) integrates four sections of each liner, allowing 80 mm for structure and insulation on propulsion tanks and 40 mm on crew tanks. Count each wing bank once. The fixed tail above and aft of the ramp carries 24 of the propulsion vessels. The [load planner](https://gersham.github.io/intrepid/refuel/#load) uses these figures.

Follow [A23C on the plan](https://gersham.github.io/intrepid/plans.html#tankage?tank=A23C) to its [upper hull mount](https://gersham.github.io/intrepid/viewer/#attictanks?tank=A23C). A23C runs across the gap between packs A and B. Its twin A24C sits between B and C. The [section through its jacket](https://gersham.github.io/intrepid/refuel/#a23c) shows how 1,197 litres of water fit between the pellets. Another 1,735 litres outside the bed bring A23C’s total to 2,932 litres.

The separate crew system holds 27,131 litres at 98% fill. Counting both systems gives **574,032 litres** of water aboard. Only the 546,901 litres in the propulsion tanks contribute to torch endurance.

| Bank | Vessels | Net interior | Reference mass |
| --- | ---: | ---: | ---: |
| Upper hull | 46 | 449.011 m³ | 448.615 t |
| Lower hull | 33 | 229.374 m³ | 229.172 t |
| Wings | 34 | 259.718 m³ | 259.489 t |
| Fixed tail | 24 | 178.021 m³ | 177.864 t |
| **Propulsion** | **137** | **1,116.124 m³** | **1,115.140 t** |
| Crew water | 6 | 27.684 m³ | 27.082 t |

### Where the water goes

The reference load divides the liner volume into equal nominal allowances for a bulk pellet bed and liquid. Graphite occupies 60% of the bed at [1,700 kg/m³](https://www.uk-cg.com/wp-content/uploads/2024/04/specialty-graphites-2024.pdf#page=2) for a representative grade. The water load uses 98% of the liquid allowance at [998.2 kg/m³ at 20 °C](https://pubs.usgs.gov/wri/1984/4369/report.pdf#page=33). Packing, fill and liner thickness are design assumptions.

| Interior use | Share | All propulsion tanks |
| --- | ---: | ---: |
| Graphite in the bed | 30% | 334.837 m³ |
| Water between pellets | 20% | 223.225 m³ |
| Water outside the bed | 29% | 323.676 m³ |
| Screens, feed gear and expansion margin | 21% | 234.386 m³ |

The two water rows add up to **546,901 L** of torch water. The mass split is **569.223 t carbon and 545.917 t water**. The six forward crew tanks add 27,131 L at 98% fill, for **574,032 L of water** aboard. The spaces between pellets are counted once.

If a larger basket occupied 62.5% of every liner at the same packing, keeping an equal nominal liquid allowance and its 2% headroom would use 98.75% of the interior. This geometric illustration gives 1,393.925 t of propellant and 8.52 g initially before crew water or cargo. It leaves just 1.25% of the liner for all headroom and makes no allowance for service equipment. The reference load retains the 21% margin. Structural load, cooling, feed hardware and landing capacity remain open engineering questions.

## Worked endurance estimates

Use **1,000 tonnes dry** plus the reference propellant load. Before cargo and crew water that is **2,115.140 t** at **9.64 g**. Adding the crew water gives **2,142.222 t** at **9.52 g**. Add any vehicle, equipment or cargo outside the dry mass before calculating the initial acceleration.

The maximum command starts at 200 MN. After **109.02 s** the ship reaches **2,039.43 t** and the governor begins holding 10 g. The throttles reduce thrust as mass falls. The table assumes a 360 GW torch draw throughout the burn, with no scooping, coasting or cooling stops.

**Carbon and water run out first** at all five commands below. The two rods alone could sustain the 360 GW torch demand for 721.22 hours or 576.98 hours with a 20% reserve. The figures assume full rods at departure. Auxiliary systems, previous jumps or a different payload can change the limiting supply.

| Command | To empty | To first 20% reserve | Total diamond used to empty |
| --- | ---: | ---: | ---: |
| Survey, 0.5 g | 350.86 h | 229.50 h | 5.059 kg |
| Cruise, 0.75 g | 155.94 h | 102.00 h | 2.249 kg |
| Fast transit, 1 g | 87.71 h | 57.37 h | 1.265 kg |
| High acceleration, 2 g | 21.93 h | 14.34 h | 316.21 g |
| Maximum, 9.64 to 10 g | 52 min 42 s | 34 min 29 s | 12.66 g |

**Planning a burn.** Use 360 GW to maximise time under thrust on a full load. At fixed thrust, reducing the torch draw to a fraction `k` of rated power lowers exhaust velocity and increases reaction-mass flow by `1/k`. If a long jump has left little plant fuel, compare the two limits and trim the torch draw only when that extends the burn. The flight calculation accounts for concurrent auxiliary loads and the requested arrival reserve. At 900 GW across all systems the rods last 288.49 hours in total.

**Mixed missions.** A 30-day passage at 450 c followed by a 1 g burn down to 20% reaction mass consumes 3.711 kg of diamond. Issue **4.640 kg total** to retain a 20% diamond reserve. A 90-day jump leaves enough energy for 121.22 hours at the rated torch draw. A fresh carbon and water load then supports 87.71 hours at 1 g and leaves about 483 g of diamond. These figures exclude ship services. Budget those and both approach burns before departure.

With all six crew tanks full and no cargo, the maximum command lasts **50 min 43 s** to empty or **33 min 22 s** to reserve. A 1 g burn lasts **84.32 h** or **55.42 h** respectively. Add the actual payload when using the planner. Thermal or feed limits can shorten the burn.

For constant force use `t = 2 P_effective (m_initial − m_final) / F²`. For constant acceleration use `t = 2 P_effective (1/m_final − 1/m_initial) / a²`. Split at `m = 200e6 / a` when the burn crosses the thrust limit, using SI units. The [burn trace](https://gersham.github.io/intrepid/power/#thrust) shows the first four minutes. Run `python3 model/propulsion.py` to reproduce the reference load and passages.

## Mission planning examples

### Earth to the Moon and back

The standard target is **three hours each way** without refuelling, plus a surface stop. An idealised straight-line check at the mean 384,400 km distance allows 30 minutes per leg for null-g ascent and landing and two minutes to reverse for braking. Each leg uses two 4,440-second burns at 1.94 g with a 120-second coast between them. With the reference mass and power, four burns leave roughly **64%** of the propellant on return. The plants use 71.14 g of diamond for those burns. The calculation excludes gravity losses, orbital motion, cargo and crew water. It is a timing check only.

### Earth to Mars

For the [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) example on 30 December 2026, separation was about 138 million km. A straight four-day leg on the torches, reversing at midpoint, takes about 0.47 g and leaves 60% of the reference propellant at arrival. Allow 1.385 kg of diamond for the four days. A real itinerary depends on the changing geometry, thrust schedule and reserve requirement.

With a clear jump route, budget **several hours** for departure and arrival under conventional propulsion. At 450 c, traversing 138 million km takes only 1.02 seconds. The actual jump starts outside Earth’s exclusion zone and ends outside Mars’s. If the direct path cuts the Sun’s zone, plot a clear route around it.
