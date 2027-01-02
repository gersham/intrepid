"""Rebuild navigation and camera bounds from the model's Blender Python.

Run from this directory with python -B bake.py in the modelling environment.
Pass --check to validate a work in progress without replacing either map.
The bundle uses only the connected outline (mm), deck dimensions and hull bounds.
"""
import argparse
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely as sh

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[1] / "model"))

import kit
import seatmap

spec = kit.SHIP
bay = spec["bayElevation"]
plan = json.loads((kit.ROOT / "model" / "plan.json").read_text())
stairs = plan["stairs"]
bridge = spec["bridge"]
crossing = bridge["exitStation"]
junction = round(next(a["y"] for a in plan["areas"] if a["id"] == "join") + 1e-8, 2)
commander = bridge["commanderStation"]
well_in, well_fore, well_out, well_aft = bridge["well"]
dais_width, dais_fore, dais_aft, dais_height = bridge["dais"]
well_floor = sh.union_all([sh.box(min(side*well_in, side*well_out), well_fore,
                                  max(side*well_in, side*well_out), well_aft)
                           for side in (-1, 1)])
lift_spec = spec.get("lift")
lift = None
lift_floor = None
if lift_spec:
    station = lift_spec["station"]
    half = lift_spec["clearDoor"] / 2
    lift = {"station": station, "radius": 1.32, "height": .04}
    lift_floor = sh.Point(0, station).buffer(lift["radius"], quad_segs=16).union(
        sh.box(-half, station, half, spec["stations"][1]))
entry = stairs["entry"]
bend = stairs["station"]
access = spec["cargoAccess"]
half_bay = spec["bayWidth"] / 2
floors = defaultdict(list)
obstacles = defaultdict(list)
vehicle = []
field_vehicles = []
cells = defaultdict(list)
rigs = {}
moving = defaultdict(list)
panels = defaultdict(list)
trays = []
seat_hinges = {}
bunk_hinges = {}


def routes():
    yield "lift to fore junction", [(0, 2), (0, junction)]
    yield "transverse junction", [(-entry, junction), (entry, junction)]
    yield "aligned bridge and docking doors", [(-6.55, crossing), (6.55, crossing)]
    for threshold in ("coilS", "driveS", "plantS"):
        z = next(d["z"] for d in plan["gates"] if d["id"] == threshold)
        yield threshold + " grating", [(-entry, z), (entry, z)]
    for cabin, details in spec["accommodation"].items():
        door, x = details["door"], details["side"] * 1.77
        yield cabin + " door", [(0, door), (x, door)]
        if "ensuite" in details:
            yield cabin + " ensuite", [(x, door), (x, details["ensuite"][3] - .44)]
    centre = spec["apcStation"]
    fore = centre - 5.4
    for side, name in [(-1, "port"), (1, "starboard")]:
        door = side * entry
        yield name + " passage", [(door, junction), (door, bend)]
        for i, at in enumerate(spec["tubes"]["ladders"]):
            aisle = side*spec["tubes"]["x"]
            start = (spec["storeStations"][1]+spec["storeStations"][2])/2
            yield f"{name} shaft {i+1}", [(door, start), (aisle, start), (aisle, at)]
        torch = spec["engineering"]["torchDoor"]
        casing = spec["engine"]["offset"] - kit.sample(spec["torchAccess"]["casing"], torch)
        yield name + " torch aisle", [(door, torch), (side*(casing-.66), torch)]
        shop = spec["engineering"]["door"]
        yield name + " workshop", [(door, shop), (side*3.12, shop)]
        eva = spec["crossroads"]["suitDoor"]
        yield name + " EVA", [(door, eva), (side*6.32, eva), (side*6.32, crossing)]
        yield name + " robot bay", [(door, junction), (side*5.85, junction)]
        yield name + " transverse stairs", [(door, bend), (0, bend), (0, fore)]
        mid = side * (half_bay + spec["cargoEdge"]) / 2
        yield name + " freight", [(side*2.5, access), (mid, access), (mid, spec["cargoEnd"]-.6)]
    yield "walk around the APC", [(x, centre+z) for x, z in [
        (-2.5, -5.4), (2.5, -5.4), (2.5, 5.4), (-2.5, 5.4), (-2.5, -5.4)]]


def validate(region):
    errors = []
    for name, path in routes():
        line = sh.LineString(path)
        if not region.contains(line):
            blocked = sh.to_wkt(line.difference(region), rounding_precision=3)
            errors.append(f"{name} blocked at {blocked}")
    if crossing and region.covers(sh.Point(0, spec["stations"][6])):
        errors.append("sealed forward bridge bulkhead is open")
    if lift and not region.contains(sh.LineString([(-.7, station), (.7, station)])):
        errors.append("cylindrical lift interior is obstructed")
    for x, z, name in plan["stations"]:
        if region.covers(sh.Point(x, z)):
            errors.append(name + " couch is walkable")
    for side in (-1, 1):
        for x in (stairs["bottom"]+.48, 2.5, 3, entry):
            rail = sh.LineString([(side*x, bend), (side*x, stairs["aft"] + .4)])
            if region.covers(rail):
                errors.append(f"open stair rail at x={side*x}")
    if errors:
        raise ValueError("Deck route checks failed:\n" + "\n".join(errors))


def enclose(points, cx, cz):
    """Assign each whole fitting to one convex cell, including long spars.

    Mirror both sides into the same half of the map. Fold by fitting, not
    vertex, so a part crossing the centreline still spans it at runtime.
    """
    if kit.PART.startswith('Effects /'):
        return
    if kit.PART.startswith('Airframe / Atmosphere processors / '):
        from scoops import MOTION
        motion = MOTION[kit.PART]
        # The cam passes through the aft stop before sliding under the lip.
        aft = [p + kit.X * motion['inboard'] + kit.Y * motion['setback'] for p in points]
        points = points + aft + [p + kit.Z * motion['delta'] for p in aft]
    if kit.PART in rigs:
        moving[kit.PART].extend((p.x, p.z, p.y) for p in points)
    if kit.PART in seat_hinges or kit.PART in bunk_hinges:
        panels[kit.PART].extend((p.x, p.z, p.y) for p in points)
    if '/ Lid ' in kit.PART:
        from outfitting import HINGES
        side, pivot = HINGES[kit.PART]
        x, station, y = kit.world_point(kit.V(pivot))
        # Include the full hinge arc. At 6 degrees per chord the error at
        # the tip is under 3 mm, inside the runtime camera clearance.
        for angle in range(0, 103, 6):
            c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
            for p in points:
                dx, dy = (p.x - x) * side, p.z - y
                cells['lids', round(station, 3)].append(
                    (abs(x) + c * dx + s * dy, y + c * dy - s * dx, p.y))
        return
    cell = cells[int(abs(cx) // 4), int(cz // 5)]
    side = 1 if cx >= 0 else -1
    cell.extend((p.x * side, p.z, p.y) for p in points)


def folding_clearance(fittings):
    # Keep a single navigable area through every pose. A rider can deploy a
    # pan from either side without the hinge pushing them through a wall.
    for name, rig in fittings.items():
        if not panels[name]:
            raise ValueError(f"No geometry registered for {name}")
        origin = np.asarray(rig["pivot"])
        points = np.asarray(panels[name]) - origin
        outline = []
        for angle in np.linspace(0, rig["angle"], 17):
            rotation = np.asarray(kit.Matrix.Rotation(float(angle), 3, rig["axis"].upper()))
            pose = points @ rotation.T + origin
            if pose[:, 1].max() < .25 or pose[:, 1].min() > 1.82:
                continue
            outline.append(sh.multipoints(pose[:, [0, 2]]).convex_hull)
        if outline:
            obstacles[0].append(sh.union_all(outline).convex_hull)


def landed_fittings():
    """Sweep the exported parts about their real pivots, in viewer axes.

    These few extra cells apply only at the berth. Each moving assembly
    remains safe through an entire cycle, including a mid-stroke reversal.
    """
    import drop
    import ramp_motion as ramp
    for name, raw in moving.items():
        rig = rigs[name]
        points = np.asarray(raw)
        if name in drop.MOTION:
            x, z, y = rig.get("pivot", (0, 0, 0))
            pivot = np.array([x, y, z])
            group = "lift"
        else:
            pivot = np.asarray(rig["pivot"])
            if rig.get("hatch"):
                group = "cargo"
            elif name == ramp.TOE:
                # Narrower than the leaf and rams. Its own volume keeps the
                # low orbit beside the ramp open.
                group = "toe"
            elif name == ramp.RAMP or name in ramp.STAGES:
                group = "ramp"
            else:
                group = "nose" if "Nose" in name else "mains"
        # The skids snap to the deployed pose when switching scenes.
        times = (1,) if group in ("nose", "mains") else np.linspace(0, 1, 21)
        for t in times:
            axis = rig.get("axis", "y")
            angle = rig.get("angle", 0) * t
            origin = pivot
            if group == "lift":
                p, angle = drop.transform(rig, t)
                origin = np.array([p.x, p.z, -p.y])
                axis = "y"
            elif name == ramp.TOE:
                (aft, up), pitch = ramp.toe(t)
                angle = ramp.toe(0)[1] - pitch
                origin = np.array([0, ramp.DECK+up, ramp.STATION+aft])
            elif name in ramp.STAGES:
                pitch = ramp.STOW + (ramp.DOWN-ramp.STOW) * t
                actuator, length = ramp.solve(pitch)
                angle = ramp.A0 - actuator
                offset = (length - ramp.MINIMUM) * rig["stroke"]
                origin = pivot + [0, math.sin(actuator)*offset, math.cos(actuator)*offset]
            elif "delta" in rig:
                origin = pivot + np.asarray(rig["delta"])
            rotation = np.asarray(kit.Matrix.Rotation(float(angle), 3, axis.upper()))
            vertices = (points - pivot) @ rotation.T + origin
            # Mirror a complete assembly, retaining its range across x=0.
            if np.mean(vertices[:, 0]) < 0:
                vertices[:, 0] *= -1
            yield group, vertices


def camera_bounds():
    # Slabs along these directions follow the chine, taper, roof, underside
    # and angled wingtips much more closely than axis-aligned boxes alone.
    axes = [(1, 0, 0), (0, 1, 0), (0, 0, 1)]
    for a, b, c in [(1, 1, 0), (1, 2, 0), (1, 4, 0), (2, 1, 0),
                    (0, 1, 1), (0, 2, 1), (0, 4, 1), (1, 0, 1),
                    (2, 0, 1), (5, 0, 1), (1, 0, 2)]:
        axes.extend([(a, b, c), (a, -b, c) if b else (a, b, -c)])
    for x in (-1, 1):
        for z in (-1, 1):
            axes.extend([(x, 1, z), (x, 2, z)])
    basis = np.array(axes, dtype=float)
    basis /= np.linalg.norm(basis, axis=1, keepdims=True)

    def volumes(parts):
        # Reduce extreme points per pose. Retaining all intermediate meshes
        # at once would multiply the memory cost of the largest assemblies.
        bounds = {}
        for cell, points in parts:
            vertices = np.asarray(points)
            if not np.isfinite(vertices).all():
                raise ValueError(f"Non-finite model coordinates in camera cell {cell}")
            projected = vertices @ basis.T
            low, high = bounds.get(cell, (math.inf, -math.inf))
            bounds[cell] = (np.minimum(low, projected.min(axis=0)),
                            np.maximum(high, projected.max(axis=0)))
        return [np.column_stack([np.floor(lo*100), np.ceil(hi*100)]).astype(int).ravel().tolist()
                for lo, hi in bounds.values()]

    return {"axes": axes, "cells": volumes(cells.items()), "landed": volumes(landed_fittings())}


def wall_projection(points, faces, low, high):
    # A single curved lift casing can surround a whole room. Project its
    # clipped faces separately so a convex hull cannot close the doorway
    # or fill the cabin. Vertical faces project to lines, still solid walls.
    parts = []
    for face in faces:
        vertices = [points[i] for i in face]
        for plane, sign in ((low, 1), (high, -1)):
            clipped = []
            for i, p in enumerate(vertices):
                prev = vertices[i-1]
                inside = (p.z - plane) * sign >= 0
                if inside != ((prev.z - plane) * sign >= 0):
                    clipped.append(prev.lerp(p, (plane-prev.z)/(p.z-prev.z)))
                if inside:
                    clipped.append(p)
            vertices = clipped
        if len(vertices) < 2:
            continue
        xy = [(p.x, p.y) for p in vertices]
        shape = sh.Polygon(xy) if len(xy) >= 3 else sh.LineString(xy)
        if shape.area < 1e-9:
            shape = sh.LineString(xy).buffer(.001, quad_segs=1)
        elif not shape.is_valid:
            shape = shape.buffer(0)
        parts.append(shape)
    return sh.union_all(parts, grid_size=.0001)


# The tip cases undo wing taper after batching, while their optics keep it.
# Retain these outboard batches so we can measure both after the final loft.
TIP_PREFIX = "Airframe / Tip emitters / "
batch_geometry = kit.geom


def collect(vertices, faces, *args, **kwargs):
    if kit.PART.startswith(TIP_PREFIX):
        return batch_geometry(vertices, faces, *args, **kwargs)
    # Moving leaves have live collision planes. Preserve the jambs and the clear floor.
    if " / Doors / " in kit.PART:
        return
    # Add the occupied ISO footprints per loadout. The patrol containers
    # would otherwise become permanent obstacles even on the empty deck.
    if kit.PART.startswith("Load / ") and kit.PART.endswith((" / lower", " / upper")):
        return
    # kit.geom normally mirrors station into Blender -Y. Capture the input
    # directly in ship coordinates, before mirroring and material batching.
    points = [kit.world_point(kit.MAT @ kit.V(p)) for p in vertices]
    if not points:
        return
    x, z, h = zip(*points)
    left, right, fore, aft = min(x), max(x), min(z), max(z)
    enclose(points, (left+right)/2, (fore+aft)/2)
    # The workshop reaches the casing at the new outboard torch stations.
    # Include even narrow fittings that lie entirely beyond the old room.
    limit = spec["engine"]["offset"]
    if left > limit or right < -limit or fore > spec["cargoEnd"] or aft < 0:
        return
    low, high = min(h), max(h)
    levels = []
    if aft >= stairs["fore"] and high >= bay+.25 and low <= bay+1.82:
        levels.append((bay, points))
    if fore <= stairs["aft"] and high >= .25 and low <= 1.82:
        levels.append((0, points))
    if (aft >= well_fore and fore <= well_aft and left <= well_out and right >= -well_out
            and .25 - bridge["wellDepth"] <= high < .25):
        levels.append(("wells", points))
    if (aft >= dais_fore and fore <= dais_aft and left <= dais_width and right >= -dais_width
            and 1.82 < low <= 1.82+dais_height):
        levels.append(("dais", points))
    if aft >= stairs["fore"] and fore <= stairs["aft"] and high >= bay+.25 and low <= 1.82:
        # Project each flight in its own inclined frame. Keeping this
        # transformation affine even for parts that span both flights
        # catches intrusions through the middle of a slab or long spar.
        for side in (-1, 1):
            x0, x1 = sorted((side * stairs["bottom"], side * stairs["top"]))
            if right < x0 or left > x1:
                continue
            slope = [kit.V((p.x, p.y, p.z - bay*(stairs["top"]-side*p.x)/stairs["run"]))
                     for p in points]
            levels.append((("stairs", side), slope))
    for level, points in levels:
        elevation = {"wells": -bridge["wellDepth"], "dais": dais_height, bay: bay}.get(level, 0)
        # Step over sills and the command dais. Preserve hanging displays,
        # rails and furniture even where the floor beneath them is clear.
        # Include lip trim above the 1.69 m head sample, even when a
        # thin raised marking is the outermost surface on a locker.
        low, high = elevation + .25, elevation + 1.82
        top = max(p.z for p in points)
        if top < low:
            continue
        bottom = min(p.z for p in points)
        if bottom > high:
            continue
        xy = [(p.x, p.y) for p in points if low <= p.z <= high]
        # Clip slanted ribs and chamfered door frames at head height.
        # Their overhead ends would close otherwise traversable openings.
        if bottom < low or top > high:
            for face in faces:
                for k, i in enumerate(face):
                    a, b = points[face[k - 1]], points[i]
                    if a.z > b.z:
                        a, b = b, a
                    for plane in (low, high):
                        if a.z < plane < b.z:
                            p = a.lerp(b, (plane - a.z)/(b.z - a.z))
                            xy.append((p.x, p.y))
        footprint = sh.MultiPoint(xy).convex_hull
        curved_lock = lift and elevation == 0 and footprint.area > .1 and footprint.intersects(lift_floor)
        # The trailing fairing wraps around both aft freight holds. A hull
        # over the complete loft spans the passage inside its curved lip.
        curved_stern = elevation == bay and kit.PART.startswith('Airframe / Ramp side') and footprint.area > .05
        # The display and its sill curve over two metres down either side.
        # Preserve the space between the glass and the two operator desks.
        panorama = (kit.PART.startswith('Crew deck / Command') and
                    left < -well_out and right > well_out and fore < well_fore)
        # A long curved keel crosses the inclined continuation of a flight
        # far outside the stairwell. Only its clipped faces can obstruct it.
        across_stairs = isinstance(level, tuple) and aft - fore > stairs["aft"] - stairs["fore"]
        if curved_lock or curved_stern or panorama or across_stairs:
            footprint = wall_projection(points, faces, low, high)
        if footprint.area > .0001:
            if level == bay and kit.PART.startswith("Vehicle deck / Survey APC"):
                vehicle.append(footprint)
            elif level == bay and kit.PART.startswith("Load / ") and kit.PART.endswith(" / vehicles"):
                field_vehicles.append(footprint)
            else:
                obstacles[level].append(footprint)


def deck(pts, z=0, ceiling=2.5, **kwargs):
    outline = [kit.world_point(kit.MAT @ kit.V((x, y, z))) for x, y in pts]
    floors[outline[0].z].append(sh.Polygon([(p.x, p.y) for p in outline]))


def collect_model():
    # Patch before importing consumers. Each call yields one individual
    # fitting, e.g. one seat cushion rather than all seats in a material.
    kit.geom = collect
    kit.label = lambda *args, **kwargs: None
    import interior
    interior.flatdeck = deck
    import render, realtime, cargo_hatches, drop, folding, wetroom, escape
    global seat_hinges, bunk_hinges
    seat_hinges, bunk_hinges = folding.crashseat.HINGES, folding.BUNKS
    rigs.update(realtime.ARMS)
    rigs.update(cargo_hatches.rig())
    rigs.update(drop.MOTION)
    draw_tray = wetroom.tray

    def tray(w, d):
        # The shared shower is rotated and two of the private rooms are
        # mirrored. Record the finished tread in the same frame as its walls.
        corners = [kit.world_point(kit.MAT @ kit.V((i*w/2, j*d/2, .05)))
                   for i in (-1, 1) for j in (-1, 1)]
        x, z, h = zip(*corners)
        trays.append([round(v, 4) for v in (
            (min(x)+max(x))/2, (min(z)+max(z))/2, (max(x)-min(x))/2, (max(z)-min(z))/2, max(h))])
        draw_tray(w, d)

    wetroom.tray = tray
    # Even the socket carrying the survey array can take a magazine.
    # Reserve the lid sweep on every socket before the crew change packs.
    render.exterior(True, exchange=True)
    import outfitting
    if not outfitting.COMPACT:
        assert len(outfitting.HINGES) == len(spec['missionBays']) * spec['magazine']['doors']
    # Both rigid tips share one mirrored, convex camera volume. Use the
    # completed Blender coordinates (X, -station, height) in viewer order.
    tips = [(abs(x), z, -y) for (name, *_), (verts, _, _) in kit.data.items()
            if name.startswith(TIP_PREFIX) for x, y, z in verts]
    if not tips:
        raise RuntimeError("Missing final wingtip geometry for camera bounds")
    cells["tips", 0] = tips
    # Only the APC needs its detailed collision silhouette. The other
    # layouts use empty fixtures or the ISO footprints from the register.
    import os
    os.environ["INTREPID_CARGO"] = "apc"
    seatmap.start()
    render.interiors()
    # The coaming and both leaves complete the bridge floor when closed.
    # The runtime sweep excludes the open circular bore before each stride.
    half = escape.PATCH
    floors[0].append(sh.box(-half, escape.Y0-half, half, escape.Y0+half))
    folding_clearance(folding.rig())


def containers(payload="freight"):
    # Read the same seated locks as the fitted model, in ship coordinates.
    from freight import RIG, cargo_slot
    from stations import local
    w, length, _ = spec["freight"]["box"]
    for part in RIG.values():
        if part["role"] != "seat":
            continue
        x, _, z = part["pivot"]
        if cargo_slot(payload, part["slot"], local(z)):
            yield sh.box(x-w/2, z-length/2, x+w/2, z+length/2)


def bake(payload="apc"):
    # Only the central landing opens aft into the hold. A continuous band
    # across the full beam here would let walkers climb off the stair rails.
    top, bottom = stairs["top"], stairs["bottom"]
    w = stairs["width"] / 2
    connectors = []
    for side in (-1, 1):
        left, right = sorted((side * top, side * bottom))
        rails = sh.union_all(obstacles["stairs", side])
        connectors.append(sh.box(left, bend-w, right, bend+w).difference(rails))
    for elev in (0, bay):
        outline = sh.union_all(floors[elev], grid_size=.001)
        if elev == bay:
            # The locker banks fill the space below the flights. Only
            # the central landing has headroom and opens onto the vehicle bay.
            outline = outline.difference(sh.box(-10, 0, -bottom, stairs["aft"]))
            outline = outline.difference(sh.box(bottom, 0, 10, stairs["aft"]))
        if elev == 0:
            # The station wells replace the main floor. Account for the
            # additional shin clearance there and headroom on the dais.
            outline = outline.union(well_floor)
            outline = outline.difference(sh.union_all(obstacles["wells"]).intersection(well_floor))
            dais = sh.box(-dais_width, dais_fore, dais_width, dais_aft)
            outline = outline.difference(sh.union_all(obstacles["dais"]).intersection(dais))
        if elev == 0 and lift:
            # The lift has its own raised circular floor, and a single
            # aft-facing opening aligned with the forward passage.
            left, _, right, aft = outline.bounds
            rest = outline.intersection(sh.box(left, spec["stations"][1], right, aft))
            outline = sh.union_all([rest, lift_floor], grid_size=.001)
        fittings = obstacles[elev]
        if elev == bay:
            if payload in ("apc", "trade"):
                fittings = fittings + vehicle
            if payload == "apc":
                fittings = fittings + field_vehicles
            fittings = fittings + list(containers(payload))
        furniture = sh.union_all(fittings)
        connectors.append(outline.difference(furniture))
    free = sh.union_all(connectors, grid_size=.001)
    # Expand obstacles for the walker's shoulders; round out tight corners
    # and discard tiny notches between pieces of trim that can snag movement.
    area = free.buffer(-.27, quad_segs=5).buffer(.035, quad_segs=3)
    region = max(sh.get_parts(area), key=lambda part: part.area)
    region = sh.set_precision(region.simplify(.012), .001)
    region = sh.orient_polygons(region)
    assert region.geom_type == 'Polygon' and region.is_valid
    # Keep the accessible side of every edge on its left, including holes.
    loops = [region.exterior, *region.interiors]
    rings = [[round(n*1000) for p in ring.coords[:-1] for n in p] for ring in loops]
    return region, rings


def deck_data(rings):
    return {
        "stairs": stairs,
        "tubes": spec["tubes"],
        "junction": junction,
        "crossing": crossing,
        "commander": commander,
        "dais": {"station": (dais_fore+dais_aft)/2, "halfLength": (dais_aft-dais_fore)/2,
                 "halfWidth": dais_width, "height": dais_height},
        "wells": {"station": (well_fore+well_aft)/2, "offset": (well_in+well_out)/2,
                  "halfLength": (well_aft-well_fore)/2, "halfWidth": (well_out-well_in)/2,
                  "depth": bridge["wellDepth"]},
        "lift": lift,
        "trays": trays,
        "seats": list(seatmap.seats.values()),
        "bayFore": stairs["fore"],
        "halfBay": half_bay,
        "landingEdge": stairs["bottom"],
        "entry": entry,
        "bend": bend,
        "access": access,
        "apc": spec.get("apcStation"),
        "rings": rings,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate without writing files")
    args = parser.parse_args()
    collect_model()
    region, rings = bake()
    print(f"{region.area:.2f} m², {len(rings)} rings, {sum(len(r) for r in rings)//2} edges")
    validate(region)
    out = deck_data(rings)
    assert vehicle and field_vehicles and len(list(containers())) == 12
    patrol = list(containers("apc"))
    assert len(patrol) == 2 and all(region.disjoint(box) for box in patrol)
    for side in (-1,1):
        for y in spec["vehicleBays"]["columns"]:
            assert not region.contains(sh.Point(side*half_bay, y))
        for key in ("mech", "bike"):
            item = spec["vehicleBays"][key]
            z = item["station"]
            assert not region.contains(sh.Point(side*item["x"], z)), key
            route = sh.LineString([(side*3.5, z), (side*6.01, z)])
            assert region.contains(route), (key,route.difference(region))
    out["layouts"] = {}
    for layout in ["trade", "empty", "freight"]:
        area, lines = bake(layout)
        out["layouts"][layout] = lines
        if layout == "trade":
            validate(area)
            assert len(list(containers(layout))) == 4
            assert all(area.disjoint(box) for box in containers(layout))
        elif layout == "empty":
            validate(area)
            for side in (-1,1):
                for key in ("mech", "bike"):
                    item = spec["vehicleBays"][key]
                    assert area.contains(sh.Point(side*item["x"], item["station"]))
            assert all(area.contains(box.centroid) for box in patrol)
            assert area.contains(sh.LineString([(0,bend),(0,spec["stations"][-1]-.32)]))
        else:
            # At capacity the aft column spans open into a transverse gap
            # between stacks. Follow the outside aisle to/from the steps.
            assert all(area.disjoint(box) for box in containers())
            for side in (-1,1):
                x=4.91*side
                path=sh.LineString([(0,bend),(0,61.48),(x,61.48),(x,access),(side*7,access)])
                assert area.contains(path), sh.to_wkt(path.difference(area),rounding_precision=3)
        print(f"{layout} • {area.area:.2f} m² • {len(lines)} rings")
    hull = camera_bounds()
    print(f"{len(hull['cells'])} camera cells, {len(hull['axes'])} slab directions")
    if not args.check:
        for name, contents in (("hull", hull), ("deck", out)):
            (HERE / f"{name}.json").write_text(json.dumps(contents, separators=(',', ':')) + "\n")
