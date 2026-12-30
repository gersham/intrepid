"""Fetch the lighting and material maps needed only by the Cycles renderer."""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import hashlib
import io
import json
from pathlib import Path
import zipfile

import requests

ROOT = Path(__file__).resolve().parent
CHECKSUMS = json.loads((ROOT / 'textures.json').read_text())


def request(url):
    response = requests.get(url, timeout=75, headers={'User-Agent':'Intrepid-SC07/1.0 (+https://github.com/gersham/intrepid)'})
    response.raise_for_status()
    return response


@lru_cache
def files(asset):
    return request('https://api.polyhaven.com/files/' + asset).json()


def download(name):
    if name.startswith('8k_earth_'):
        return request('https://www.solarsystemscope.com/textures/download/' + name).content
    if '_2K-JPG_' in name:
        archive = name.split('_2K-JPG_')[0] + '_2K-JPG.zip'
        response = request('https://ambientcg.com/get?file=' + archive)
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            return z.read(name)
    stem, ext = name.rsplit('.', 1)
    asset, map_type = stem.rsplit('_', 1)
    size = '4k' if ext == 'hdr' else '1k' if asset == 'brown_leather' else '2k'
    url = files(asset)[map_type][size][ext]['url']
    return request(url).content


def fetch(name):
    path = ROOT / name
    if path.is_file():
        data = path.read_bytes()
    else:
        data = download(name)
    if hashlib.sha256(data).hexdigest() != CHECKSUMS[name]:
        raise ValueError('Unexpected map contents for ' + name)
    if not path.exists():
        temp = path.with_suffix('.tmp')
        temp.write_bytes(data)
        temp.replace(path)
    print('Verified', name, flush=True)


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=3) as workers:
        list(workers.map(fetch, CHECKSUMS))
