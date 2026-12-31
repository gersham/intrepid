"""Sweep moving machinery against the actual neighbouring faces and each other.

Coordinates and distances are in metres. Rigid assemblies sharing one transform
are tested as a unit. No force or flight performance assumptions are made.
"""
from kit import *
from collections import Counter
from ramp_check import boxes,bvh
from clearance import obstructions
import mechanisms as rig
import render,numpy as np

def position(mesh,spec,t,dep=0.):
    p=np.array(spec['pivot']);d,q=rig.transform(spec,t)
    if spec.get('host')=='separate':d.y-=SHIP['escapePod']['release']*rig.eased(dep)
    v=(mesh[0][:,[0,2,1]]-p)@np.array(q.to_matrix()).T+p+np.array(d)
    return (v[:,[0,2,1]],*mesh[1:])

def sweep(keys,lo,hi,steps=60,distinct=(),pose=None):
    """Check full and intermediate travel. Print the first contact per pair."""
    if isinstance(keys,str):keys=(keys,)
    if pose is None:pose=lambda key,t:t if key in keys else 0.
    moving=defaultdict(list)
    for path,spec in rig.MOTION.items():
        if spec['gate'] in keys or spec.get('host') in keys:
            same='capsule' if 'separate' in keys and 'separate' in (spec.get('host'),spec['gate']) else repr(spec)
            moving[same].append(path)
    assert moving,keys
    parts={x for ps in moving.values() for x in ps}
    fixed=boxes(lambda x:x not in parts,lo,hi)
    tree=bvh(fixed)
    walkers=[]
    for paths in moving.values():
        m=boxes(set(paths).__contains__)
        assert len(m[1]),paths
        lead=next((p for p in paths if rig.MOTION[p]['gate'] in keys),paths[0])
        walkers.append((m,rig.MOTION[lead]))
    print('Sweep',keys,len(parts),'groups in',len(moving),'rigid assemblies, against',len(fixed[1]),'faces.')
    errors=Counter()
    for i in range(steps+1):
        t=i/steps
        prior=[(tree,fixed)]
        for m,spec in walkers:
            at=position(m,spec,pose(spec['gate'],t),pose('separate',t))
            move=bvh(at)
            for other,n in prior:
                for a,b in move.overlap(other):
                    pair=(m[2][a],n[2][b])
                    if pair not in errors and len(errors)<25:
                        x=at[0][list(m[1][a])];y=n[0][list(n[1][b])]
                        print(round(t,3),pair,np.round(np.maximum(x.min(0),y.min(0)),4),
                              np.round(np.minimum(x.max(0),y.max(0)),4))
                    errors[pair]+=1
            prior.append((move,at))
    print('Contacts',len(errors),errors.most_common(4),'across',steps+1,'poses')
    return not errors

def pod():
    import escape as e
    y=e.Y0
    assert len([name for name in rig.MOTION if name.startswith(e.LIFEBOAT+' / Couch ')])==6
    checks=[sweep('podHatch',[-1.2,y-.68,-.58],[1.2,y+.68,.12]),
            sweep('separate',[-2.16,y-1.79,-9.],[2.16,y+1.79,-.21],72)]
    # Full diameter clear where a suited shoulder would pass through the bore.
    for path,spec in rig.MOTION.items():
        if spec['gate']!='podHatch':continue
        m=position(boxes(lambda name:name==path),spec,1)
        assert abs(m[0][:,0]).min()>=e.R
    bore=boxes(lambda name:name not in rig.MOTION,[-.54,y-.54,-1.4],[.54,y+.54,.03])
    from mathutils.bvhtree import BVHTree
    ring=[(r*cos(i*tau/64),y+r*sin(i*tau/64),z) for z in (-1.39,.04) for r in (.518,) for i in range(64)]
    shaft=BVHTree.FromPolygons(ring,[(j,(j+1)%64,(j+1)%64+64,j+64) for j in range(64)])
    hits=shaft.overlap(bvh(bore))
    if hits:print('Bore contacts',Counter(bore[2][j] for _,j in hits).most_common(6))
    return all(checks) and not hits

def service():
    return sweep([d['id'] for d in SHIP['overhauls']],[-5.,43.,4.89],[5.,55.,9.53],42)

def drones():
    import probe_bays as bow
    # The fixed liners and connectors must also clear the pressure deck,
    # rerouted service trunks and upper skin. The panel lap is a fixed joint.
    lo,hi=[-6.,3.66,2.53],[6.,16.,4.52]
    liners=boxes(lambda p:p==bow.TRAY,lo,hi)
    fixed=boxes(lambda p:not p.startswith('Airframe / Orbital'),lo,hi)
    clips=bvh(liners).overlap(bvh(fixed))
    print('Bow tray contacts',len(clips),Counter(fixed[2][i] for _,i in clips).most_common(3))
    if clips:
        seen=set()
        for i,j in clips:
            kind=(liners[2][i],fixed[2][j])
            if kind in seen:continue
            seen.add(kind)
            print(kind,liners[0][list(liners[1][i])].mean(0).round(4))
        raise AssertionError('Tray crosses a fixed structural member')
    checks=[sweep('quad',[-4.6,20.,4.25],[3.,28.592,10.1],48),
            sweep([f'orb{i}' for i in range(1,7)],[-11.,3.5,2.47],[11.,16.2,4.56],64)]
    for group,count,limit in [('Orbital',6,SHIP['orbital']['envelope']),('Atmospheric',8,[.748,.748,.305])]:
        craft=[path for path in rig.MOTION if path.startswith('Airframe / '+group+' drone ')]
        assert len(craft)==count
        def stowed(name):
            v=boxes(lambda p:p==name)[0]
            if group=='Orbital':
                side=1 if name.endswith(('2','4','6')) else -1
                idx=int(name[-2:])-1
                station=bow.T[idx//2]
                centre=bow.stow(side,station)
                local=(v-np.array(centre))@np.asarray(bow.BED)[:3,:3]
                local[:,2]+=limit[2]/2
                assert np.min(v[:,2])>2.617
                assert min(bow.skin_x(y,z)-abs(x) for x,y,z in v)>.12
                assert (abs(local[:,:2])<=[.62501,.50001]).all() and local[:,2].min()>-.0001 and local[:,2].max()<=1.6
                # Check the whole trajectory in physical axes, including
                # reversal. Bank the optic out only beyond the hull.
                spec=rig.MOTION[name]
                for t in np.linspace(0,1,65):
                    d,q=rig.transform(spec,t)
                    if abs(q.angle)>.001:assert side*d.x>SHIP['orbital']['setback']+1.4
                    assert abs(d.y)<1e-7 and abs(d.z)<1e-7 and side*d.x>=0
                    if abs(d.x)>1e-6:assert t>=.38
                assert abs(side*d.x-SHIP['orbital']['travel'])<1e-5
                return local
            return v
        dims=np.asarray([np.ptp(stowed(name),axis=0) for name in craft])
        print(count,group,'vehicles',dims.max(0).round(4),'m per craft')
        assert (dims<=limit).all()
    return all(checks)

def sentries():
    group=[p for p,s in rig.MOTION.items() if s['gate']=='guard']
    assert len([p for p in group if p.endswith(' Head')])==4
    assert len([p for p in group if p.endswith((' Fore',' Aft'))])==8
    return sweep('guard',[-18.,58.,-1.9],[18.,67.72,4.37],66)
def main():
    requested=set(sys.argv[1:])
    tests={'pod':pod,'service':service,'drones':drones,'guard':sentries}
    assert requested<=tests.keys()
    render.exterior(True);render.interiors()
    print('Whole ship',len(data),'batches',len(rig.MOTION),'moving assemblies')
    results={name:test() for name,test in tests.items() if not requested or name in requested}
    print(results)
    assert all(results.values())
if __name__=='__main__':main()
