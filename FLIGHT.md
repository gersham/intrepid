# Intrepid SC-07 · Flight and navigation

Use the rules in the first two sections for ship specifications, mission writing and future flight controls. The worked examples below them are planning estimates. The current viewer models orientation and the ship’s mechanisms. It does not fly trajectories, consume propellant or enforce jump limits.

## Jump drive

Intrepid travels at **1,000 c** in jump and consumes **no propellant**. A tidal gradient across the hull destabilizes the fictional jump field. The limit is **10⁻¹¹ s⁻²**. It applies independently to every external gravitating body.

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

The wing scoops collect atmospheric gas. The intake plants compress, separate and liquefy nitrogen, helium and hydrogen for storage in separate circuits. The two power plants supply energy. The torches ionize the stored gas and accelerate it aft through magnetic nozzles. The gas supplies reaction mass.

**Both torches together can sustain 20 g during an emergency burn.** Propellant and heat rejection limit its duration. Full tanks provide **days at cruise**. For routine manoeuvres, vary injection rate and exhaust velocity to meet commanded thrust. As the ship lightens, it can hold the same acceleration with less thrust and faster exhaust.

At fixed jet power, thrust and propellant flow follow the ideal [electric propulsion relations](https://descanso.jpl.nasa.gov/SciTechBook/series4/Electric_Propulsion_2nd_edition.pdf#page=44).

```text
F = ṁ vₑ                Pjet = F vₑ / 2
F = 2 Pjet / vₑ         ṁ = 2 Pjet / vₑ²
```

Doubling exhaust velocity halves thrust and quarters propellant flow. At a steady setting, the same tank lasts four times as long. For the same mass ratio at constant exhaust velocity, the available ideal velocity change doubles.

Grav plates provide deck gravity and inertial compensation. The separate null-g system supports planetary hover and approximately −0.5 g of acceleration in the ship’s sign convention. The compensation limit is unspecified. Neither system erases external velocity or reduces the mass used for torch calculations.

## Worked endurance estimates

Assume **1,000 tonnes loaded**, including **300 tonnes of propellant**. The [cockpit artwork](model/avionics.py) shows 8.18 and 8.21 TW. Their sum, 16.39 TW, is an illustrative power budget. The ship’s actual loaded mass, usable tank contents, conversion efficiency and cooling capacity remain open design questions.

The following upper bounds use the entire 16.39 TW as jet power, unrestricted variable exhaust velocity, empty tanks at shutdown and no thermal limit. For constant commanded acceleration `a`, use `vₑ = 2 Pjet / (m a)` and `t = 2 Pjet (1/m_final − 1/m_initial) / a²` in SI units, with `1 g = 9.80665 m/s²`.

| Mode | Acceleration | Ideal continuous burn |
| --- | ---: | ---: |
| Survey | 0.5 g | 6.8 days |
| Cruise | 0.75 g | 3.0 days |
| Fast transit | 1 g | 40.6 hours |
| High acceleration | 2 g | 10.1 hours |
| Emergency | 20 g | 6 minutes |

## Mission planning examples

For these trips, allow **80%** of the illustrative plant output for the jets (13.112 TW), cap exhaust velocity at **6,400 km/s** and aim to land with at least **20%** of the original propellant (60 tonnes). Include braking in both directions. The reserve is a planning assumption. Actual loads, trajectories and thermal limits can change the results.

### Earth to the Moon and back

The standard target is **three hours each way**, six hours of flight with no refuelling, plus time on the surface. Peak torch acceleration is about 3.8 g. Each leg allows two minutes to turn for braking and 30 minutes for null-g ascent and landing. Estimates include both bodies’ gravity and the Moon’s motion.

| Profile | Time each way | Propellant left after return |
| --- | ---: | ---: |
| Economy | 4 h | 74% |
| Standard | 3 h | 44% (132 tonnes) |
| Express | 2 h 45 min | 29% |
| Emergency | 2 h 30 min | 9% (below reserve) |

### Earth to Mars

On torches alone, budget **2–3 days** for a favourable alignment, **4–6 days** for a typical trip and **7–9 days** for an unfavourable alignment. For the [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) example on 30 December 2026, the separation was about 138 million km. Allow roughly four days one way. A slower five-day leg each way with one day on Mars could leave 23% of the propellant on return without refuelling.

With a clear jump route, budget **several hours** for departure and arrival under conventional propulsion. At 1,000 c, traversing 138 million km takes only 0.46 seconds. The actual jump starts outside Earth’s exclusion zone and ends outside Mars’s. If the direct path cuts the Sun’s zone, plot a clear route around it.
