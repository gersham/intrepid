"""Joint origins of the two field walkers and the two trail bikes.

Only the live export splits the pieces. The fabrication master, cargo
clearance runs and deck bake still see complete, unoccupied saddles.
"""
from contextlib import contextmanager
import kit
import share

RIG = {}
_active = None


@contextmanager
def vehicle(bay, kind):
    global _active
    if not share.WEB:
        yield
        return
    assert _active is None
    home = kit.PART
    code = {'mech': {'P': 'mule', 'S': 'aegis'},
            'bike': {'P': 'trail1', 'S': 'trail2'}}[kind][bay]
    _active = (home, bay+'1', code)
    try:
        yield
    finally:
        kit.part(home)
        _active = None


def link(name=None, centre=(0, 0, 0), side=0):
    """Switch fabrication batches. Repeated calls retain the first pivot."""
    if _active is None:
        return
    home, slot, unit = _active
    if name is None:
        kit.part(home)
        return
    joint = name + ('L' if side > 0 else 'R' if side < 0 else '')
    key = f'Load / {slot} / {unit} / {joint}'
    if key not in RIG:
        x, z, h = kit.MAT @ kit.V(centre)  # includes the aft module offset
        RIG[key] = dict(unit=unit, slot=slot, joint=joint,
                        pivot=[round(v, 5) for v in (x, h, z)])
    kit.part(key)


def operator(bike):
    if _active is None:
        return
    import atelier_suit
    link('pilot')
    with kit.in_service(None):
        atelier_suit.seated(bike)
    link()
