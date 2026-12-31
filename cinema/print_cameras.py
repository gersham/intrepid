"""Stills-only lenses. Keep the timeline and the other print negatives unchanged."""
import hashlib
import json
from pathlib import Path
import sys

# Starboard, station, height in metres, followed by focal length and roll.
# Aim higher in the suit room to keep the entire locker sign in frame.
FRAMING = {
    # Keep the bottom of the chisel and both probe banks inside the print.
    'orbitalpair': [[-.012, -14.45, 17.9], [0., 4.46, 1.76], 28.85, 0],
    'arsenal': [[4.732, 37.85, 1.304], [7.045, 37.3, 1.266], 14.74, 0],
}


def renderer(names):
    return 'cinema/print_cameras.py' if FRAMING.keys() & set(names) else 'model/render.py'


def exposure_name(name):
    """A reframe must never silently reuse the old negative."""
    if name not in FRAMING:
        return name
    spec = json.dumps(FRAMING[name], separators=(',', ':')).encode()
    return name + '-' + hashlib.sha256(spec).hexdigest()[:16]


if __name__ == '__main__':
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'model'))
    import render
    render.cams.update(FRAMING)
    render.run()
    if sys.platform == 'darwin':
        import os
        sys.stdout.flush()
        sys.stderr.flush()
        os._exit(0)
