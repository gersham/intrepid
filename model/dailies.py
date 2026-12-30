"""Encode 720p reels from Cycles or WebGL frames and check every decoded frame."""
from pathlib import Path
import argparse, subprocess, json, os, struct
from flights import tests,FPS,second,salon,surface,sortie,watch,loading,fittings,safety
ROOT=Path(__file__).resolve().parents[1]
def encode(name,reels,dest,walk='walk',*,sequence=None):
 shots=[s for s in tests if s.stage==('inside' if name=='interior' else 'orbit')]
 if walk=='salon':shots=[salon] if name=='interior' else second
 if walk in ('fittings','safety'):
  assert name=='interior'
  shots=safety if walk=='safety' else fittings
 if sequence is not None:shots=sequence
 if walk in ('surface','loading'):
  assert name=='exterior'
  shots=[surface if walk=='surface' else loading]
 if walk=='sortie':shots=[watch] if name=='interior' else sortie
 files=[reels/(walk if shot.name=='walk' else shot.name)/f'{k:04}.png' for shot in shots for k in range(1,shot.frames+1)]
 web=walk in ('survey','frontier','pilot')
 if web:
  assert name=='exterior'
  files=[reels/walk/f'{k:04}.png' for k in range(1,10*FPS+1)]
 size=(1920,1080) if web else (1280,720)
 assert len(files)==10*FPS
 for f in files:
  if not f.exists():raise FileNotFoundError(f)
  with f.open('rb') as fp:
   assert fp.read(8)==b'\x89PNG\r\n\x1a\n',f
   fp.seek(16);assert struct.unpack('>II',fp.read(8))==size,f
   fp.seek(-8,2);assert fp.read(4)==b'IEND',f
 dest.parent.mkdir(parents=True,exist_ok=True)
 temp=dest.with_suffix('.part.mp4')
 comment={
    'safety':'Machinery isolation, power plant grating and vehicle bay stairs.',
    'surface':'Ground airlock on uneven terrain.',
    'loading':'Vehicle ramp at the night berth.',
    'fittings':'Folding jump seats, workshop seats and guest berths.',
    'pilot':'From the helm over alien mesas to the captain’s chair at warp.',
    'survey':'Caldera 09, atmospheric flight, Jovian scoop and lunar orbit.',
    'frontier':'Earth orbit, asteroid belt, ringed world and deep space.',
    'salon':'Through the crew lounge.' if name=='interior' else 'Orbital flyby.',
 }.get(walk, 'Orbital flyby.' if name=='exterior' else 'Bridge approach, '+walk+' camera.')
 if name=='exterior' or walk in ('salon','sortie'):
  comment+=' Earth maps by Solar System Scope, https://www.solarsystemscope.com/textures/ licensed under https://creativecommons.org/licenses/by/4.0/ with adjusted colour and atmosphere.'
 args=['ffmpeg','-v','error','-xerror','-y','-f','image2pipe','-framerate',str(FPS),'-vcodec','png','-i','pipe:0',
       '-vf','scale=1280:720:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','slow','-crf','14',
       '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','48',
       '-profile:v','high','-movflags','+faststart','-threads','12','-metadata','title=Intrepid • '+name.title(),
       '-metadata','comment=Intrepid • '+comment,
       '-an',str(temp)]
 with subprocess.Popen(args,stdin=subprocess.PIPE) as p:
  for f in files:p.stdin.write(f.read_bytes())
  p.stdin.close()
  if p.wait():raise RuntimeError('ffmpeg failed')
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_entries',
               'stream=codec_name,nb_read_frames,width,height,r_frame_rate,duration,pix_fmt','-of','json',str(temp)]))
 stream=probe['streams'][0]
 assert (stream['width'],stream['height'],stream['r_frame_rate'],float(stream['duration']),int(stream['nb_read_frames']))==(1280,720,'24/1',10,240)
 # Decode every output frame in a second process. Exact duplicates flag a frozen move.
 md5=subprocess.check_output(['ffmpeg','-loglevel','error','-xerror','-i',str(temp),'-f','framemd5','-']).decode().splitlines()
 hashes=[row.split(',')[-1].strip() for row in md5 if not row.startswith('#')]
 assert len(hashes)==240 and len(set(hashes))==240
 os.replace(temp,dest)
 print(dest,stream,round(dest.stat().st_size/1048576,2),'MiB',len(set(hashes)),'unique frames')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('reel',choices=['interior','exterior','both'])
 p.add_argument('--frames',default='rush');p.add_argument('--cut',default='test')
 p.add_argument('--walk',choices=['walk','arrival','salon','surface','sortie','loading','fittings','safety','survey','frontier','pilot'],default='walk')
 args=p.parse_args()
 for name in (['interior','exterior'] if args.reel=='both' else [args.reel]):
  encode(name,ROOT/'renders'/args.frames,ROOT/'films'/f'Intrepid-{name}-{args.cut}.mp4',args.walk)
