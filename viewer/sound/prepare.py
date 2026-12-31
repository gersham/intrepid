"""Cut the Intrepid films' own, music-free stereo effects reels into a single bank.
Optional authoring tool. Pass the directory containing the original 48 kHz WAVs.
The viewer decodes this once and blends the overlaps at the actual device rate.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfiltfilt

here = Path(__file__).parent
rate = 24000
# Avoid the synchronized switch throws, heavy hits and dialogue-sized silences.
cuts = {
    'thrust': ('orbit', 42.15, 49.82, 28, 146),
    'air': ('cloud', 27.22, 34.68, 116, 2700),
    'yard': ('apron', 8.45, 14.64, 61, 3500),
    'bay': ('watch', 2.98, 5.64, 52, 710),
    'extractor': ('watch', 10.85, 14.45, 191, 1460),
    'plant': ('watch', 15.6, 19.61, 40, 1040),
    'duct': ('watch', 24.54, 27.61, 90, 1150),
    'quiet': ('watch', 31.38, 34.04, 80, 785),
    'mess': ('watch', 39.85, 43.46, 70, 1050),
    'rack': ('watch', 47.42, 50.79, 283, 1520),
    'bridge': ('watch', 51.42, 53.77, 59, 743)
}
stems, bank, blocks, pos = {}, {}, [], 0
for key, (reel, start, end, low, high) in cuts.items():
    if reel not in stems:
        buf = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(Path(sys.argv[1])/(reel+'.wav')),
                                      '-ar', str(rate), '-ac', '2', '-f', 'f32le', '-'])
        stems[reel] = np.frombuffer(buf, '<f4').reshape((-1, 2))
    samples = stems[reel][round(start*rate):round(end*rate)]
    y = sosfiltfilt(butter(3, [low, high], 'bandpass', fs=rate, output='sos'), samples, axis=0)
    y *= .084 / np.sqrt(np.mean(y**2))
    assert abs(y).max() < .85
    pad = np.zeros((int(.10*rate), 2))
    blocks.extend([pad, y, pad])
    bank[key] = [round((pos+len(pad))/rate, 4), round(len(y)/rate, 4)]
    pos += 2*len(pad)+len(y)
subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                '-map_metadata','-1','-b:a','80k','-y',str(here/'intrepid.mp3')],
                input=np.concatenate(blocks).astype('<f4').tobytes(),check=True)
(here/'cues.json').write_text(json.dumps(bank, indent=2)+'\n')
