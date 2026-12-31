"""Apron watch, load inspector and lift marshaller in SC-07 survey suits."""
from atelier_suit import badges, draw
from kit import X, Y, box, frame, plane
from press import fillet


def officer(p, turn, number, paint, pose=0):
    role = ('ramp', 'check', 'guide')[pose]
    with frame(p, turn=turn):
        draw(role)
        badges(role, number, paint)
        if role == 'check':
            # Reinforced grip rails bear on the gloves. Tilt the glass
            # towards the reader and cant it with the higher left wrist.
            with frame((-.005, .471, 1.192), pitch=32, roll=-5):
                fillet((0, 0, 0), .207, .147, .020, .016, 'metal')
                plane((0, 0, .011), -X, Y, .176, .105, 'lcd.1')
                fillet((0, 0, -.014), .177, .128, .010, .012, 'slate', .004)
                for side in (-1, 1):
                    box((side*.099, -.012, 0), (.019, .105, .028), 'rubber', .009)
                    box((side*.099, .026, -.014), (.016, .010, .002), 'safety')
