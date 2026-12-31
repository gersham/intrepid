"""Build the selected prints and lighter contact sheets from camera originals."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from hashlib import sha256
import argparse
import json
import os
import re
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/photos'
CACHE = ROOT / 'renders/work/photo-inputs.json'
CATALOGUE = ROOT / 'site/catalogue.json'


def convert(entry):
    key = entry['id']
    if not re.fullmatch(r'[a-z0-9-]+', key):
        raise ValueError('Invalid camera ID')
    source = originals / (key + '.png')
    if source.is_symlink() or not source.is_file():
        raise FileNotFoundError(source.name)
    raw = source.read_bytes()
    if raw[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>II', raw[16:24]) != (entry['width'], entry['height']):
        raise ValueError(f'Confirm the new dimensions of {key} in the catalogue')
    # Preserve fine print in the tank sections and both registered A23C exposures.
    width = {'Tankage': 4480, 'Cutaways': 3200}.get(entry['group'], 2880)
    sizes = [('', 5120 if key == 'section' else width, 89),
             ('-sm', 736, 79)]
    if key in ('cellclosed', 'cellcut', 'orbit', 'trailing', 'parked', 'winghead', 'deck', 'world-orbit-rocky', 'section'):
        sizes.append(('-md', 1700 if key != 'section' else 2600, 86))
    digest = sha256(raw + str(sizes).encode() + Path(__file__).read_bytes()).hexdigest()
    for variant, width, quality in sizes:
        path = OUT / (key + variant + '.webp')
        if receipt.get(key) == digest and path.exists():
            continue
        command = ['magick', '-limit', 'thread', '1', str(source), '-colorspace', 'sRGB', '-strip',
                   '-resize', f'{width}x>', '-quality', str(quality), '-define', 'webp:method=5', 'webp:-']
        data = subprocess.check_output(command)
        if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
            raise ValueError(f'Bad WebP for {key}')
        if not path.exists() or path.read_bytes() != data:
            temp = path.with_suffix('.tmp')
            temp.write_bytes(data)
            temp.replace(path)
    if key == 'orbit':
        cover = OUT.parent / 'cover.jpg'
        if receipt.get(key) != digest or not cover.exists():
            data = subprocess.check_output(['magick','-limit','thread','1',str(source),'-colorspace','sRGB',
                                            '-strip','-resize','1200x675','-quality','88','jpeg:-'])
            cover.write_bytes(data)
    return key, digest


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path, help='Directory containing the final camera PNGs')
    cli.add_argument('cameras', nargs='*', help='Optional camera IDs to update')
    cli.add_argument('--jobs', type=int, default=min(4, os.cpu_count() or 1))
    args = cli.parse_args()
    originals = args.folder.resolve(strict=True)
    entries = json.loads(CATALOGUE.read_text())
    keys = [e['id'] for e in entries]
    if len(keys) != len(set(keys)) or set(args.cameras) - set(keys):
        cli.error('Camera IDs must be unique and listed in the catalogue')
    if args.cameras:
        entries = [e for e in entries if e['id'] in args.cameras]
    CACHE.parent.mkdir(exist_ok=True, parents=True)
    OUT.mkdir(exist_ok=True, parents=True)
    receipt = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        updated = dict(pool.map(convert, entries))
    CACHE.write_text(json.dumps(receipt | updated, indent=2, sort_keys=True) + '\n')
    print(f'Checked {len(updated)} cameras')
