"""Check freight envelopes against the fitted ship, in assembled metres.

Fixed faces are clipped against complete straight-line cargo sweeps. The
transfer sequence, including tier order and coupling, is checked independently
in the viewer with its actual animation functions.
"""
import os
import math
import numpy as np
import kit
from kit import SHIP
import freight
from cargo_hatches import PIVOTS, SWING
from hold_check import clipped
from ramp_check import boxes, bvh
import render


def ensure_clear(label, mesh, limits):
    vertices, faces, materials = mesh
    errors = {}
    for low, high in limits:
        lo, hi = np.asarray(low), np.asarray(high)
        reject = np.packbits(np.hstack((vertices < lo, vertices > hi)), axis=1)[:, 0]
        for face, material in zip(faces, materials):
            outside = 255
            for i in face:
                outside &= reject[i]
                if not outside:
                    break
            if not outside:
                key=(*material,math.floor(vertices[face[0],1]))
                if key in errors: continue
                poly = clipped(vertices[list(face)], lo, hi)
                if poly:
                    errors[key] = np.mean(poly, axis=0).round(4).tolist()
    assert not errors, (label, errors)
    print(label, len(limits), 'clear prisms')


def fixed(opened):
    def fixed_part(name):
        return name not in PIVOTS and not name.startswith('Load / ')
    mesh = boxes(fixed_part, [-8.56, 59.8, -5.10], [8.56, 88, 4.15])
    v, f, labels = mesh
    for name, pivot in PIVOTS.items():
        p, faces, tags = boxes(lambda part: part == name)
        a = math.copysign(SWING, pivot[0]) if opened else 0
        c, s = math.cos(a), math.sin(a)
        q = (p-pivot) @ np.array([[c,-s,0], [s,c,0], [0,0,1]]) + pivot
        f.extend(tuple(i+len(v) for i in face) for face in faces)
        labels.extend(tags)
        v = np.vstack((v,q))
    return v, f, labels


def brace_check(opened):
    """Sweep the folding end supports through both open freight doorways."""
    vertices,faces,labels=opened
    # Include the entire jamb and the door at its stop, not only the ceiling.
    near=vertices[:,1] > SHIP['cargoEnd']-1.1
    indices=[i for i,face in enumerate(faces) if any(near[j] for j in face)]
    frame=bvh((vertices,[faces[i] for i in indices],[]))
    spare=math.inf
    for bay in ('P','S'):
        for role,hand in [('stay',1),('jack',-1)]:
            name='Load / '+bay+' / '+role
            rule=freight.RIG[name]
            x,h,y=rule['pivot']
            v,f,_=boxes(lambda group:group==name)
            pivot=np.array([x,y,h])
            folded=math.acos(rule['span']/(2*rule['link']))
            # The elbow moves only along and down the side of the hold.
            # Its end pin must also clear the container being hoisted.
            spare=min(spare,abs(v[:,0]-x).min()-SHIP['freight']['box'][0]/2)
            for run in np.linspace(0,rule['run'],121):
                turn=hand*(math.acos((rule['span']+run)/(2*rule['link']))-folded)
                c,s=math.cos(turn),math.sin(turn)
                moved=(v-pivot)@np.array([[1,0,0],[0,c,-s],[0,s,c]])+pivot
                if role=='jack':moved[:,1]+=run
                for idx,part in frame.overlap(bvh((moved,f,[]))):
                    i=indices[idx]
                    # Only the stationary 32 mm radius pin bears in the hub.
                    tri=vertices[list(faces[i])]
                    on_axis=labels[i]==(freight.RUNWAY+bay,'iron') and np.hypot(tri[:,1]-y,tri[:,2]-h).max()<.033
                    assert role=='stay' and on_axis,(name,run,labels[i],moved[list(f[part])].mean(0))
    assert spare>.03,spare
    print('484 folding brace positions clear. Minimum lateral cargo margin %.1f mm.' % (spare*1000))


def runway_check(opened=None):
    """Probe the built tyres and track faces, including the two handoffs."""
    cfg=SHIP['freight']
    side=cfg['side']
    mid=freight.MID
    dock=cfg['centre']['stations'][-1]
    home=side['stations'][1]
    def at(key,dx=0,dy=0,dz=0):
        vertices,faces,tags=boxes(lambda part:part==key)
        return vertices+[dx,dy,dz],faces,tags
    def bearing(tree,x,y,h):
        hit=tree.ray_cast((x,y,h+.003),(0,0,-1),.006)[0]
        return hit is not None and abs(hit.z-h)<.00001
    def clear(tree,mesh,offset,label):
        v,f,t=mesh
        # Lift the tyres 0.3 mm off their intentional contact faces.
        moving=(v+offset+[0,0,.0003],f,t)
        hit=tree.overlap(bvh(moving))
        assert not hit,(label,offset,[(t[j],moving[0][list(f[j])].mean(0)) for i,j in hit[:3]])
    centre=at('Load / C / bridge')
    links=bvh(at(freight.RUNWAY+'links'))
    surround=None
    if opened is not None:
        v,f,tags=opened
        high=v[:,2]>freight.ROOF-.71
        faces=[face for face,(name,_) in zip(f,tags)
               if not name.startswith(freight.RUNWAY) and any(high[i] for i in face)]
        # Keep only the high faces and their vertices for the carriage test.
        used=sorted({i for face in faces for i in face})
        index={v:i for i,v in enumerate(used)}
        surround=bvh((v[used],[tuple(index[i] for i in face) for face in faces],[]))
    for bay,sign in [('C',0),('P',-1),('S',1)]:
        fixed=bvh(at(freight.RUNWAY+bay))
        y0=home if sign else dock
        bridge=at('Load / '+bay+' / bridge')
        wheels=bridge[0][np.abs(bridge[0][:,2]-freight.RACE)<1.e-5]
        # Two vertices on the bearing edge of each of the polygonal tyres.
        assert len(wheels)==(64 if sign else 32),(bay,len(wheels))
        rails=[fixed]
        lo,hi=cfg['centre']['stations']
        if sign:
            name='Load / '+bay+' / extension'
            slide=freight.RIG[name]['run']
            rails.append(bvh(at(name,dy=slide)))
            lo,hi=side['stations'][0],side['pickup']
            if surround:
                trolley_home=at('Load / '+bay+' / trolley')
                tip=at(name)
                for d in np.linspace(0,slide,31):
                    clear(surround,tip,[0,d,0],bay+' extension')
        if surround:rails.append(surround)
        axles={}
        for x,y,_ in wheels:
            hand=np.sign(x-sign*mid)
            axis=sign*mid+hand*(side if sign else cfg['centre'])['gauge']/2
            axles.setdefault((round(y-y0,4),hand,np.sign(x-axis)),[]).append(x)
        assert len(axles)==16
        for pos in np.linspace(lo,hi,81):
            for rail in rails:clear(rail,bridge,[0,pos-y0,0],bay+' truck')
            for (dy,_,_),xs in axles.items():
                # Either the outer or the inner tyre has full tread support.
                pairs=np.reshape(sorted(xs),(-1,2))
                assert any(all(bearing(rail,x,pos+dy,freight.RACE) for x in edges)
                           for rail in rails if rail is not surround for edges in pairs),(bay,pos,dy,xs)
            if sign and surround:
                clear(surround,trolley_home,[0,pos-home,0],bay+' winch')
        if not sign:continue
        # A trolley crosses the links on four wheel pairs per beam. At most
        # one pair may be over a joint at any instant, even when reversing.
        paths=[bvh(centre),links,bvh(at('Load / '+bay+' / bridge',dy=dock-home))]
        trolley=at('Load / '+bay+' / trolley',dy=dock-home)
        h=freight.ROOF-.450
        gauge=cfg['transfer']['gauge']/2
        joints=cfg['transfer']['bridgeEnd'],cfg['transfer']['wingEnd']
        wheel_x=[s*.61+k*.098 for s in (-1,1) for k in (-1,1)]
        samples=[*np.linspace(0,mid,78),*(j+u for j in joints for u in wheel_x)]
        for pos in samples:
            for rail in paths:clear(rail,trolley,[sign*(pos-mid),0,0],bay+' trolley')
            if surround:clear(surround,trolley,[sign*(pos-mid),0,0],bay+' crossover')
            for y in (dock-gauge,dock+gauge):
                count=sum(any(all(bearing(rail,sign*pos+u,y+t*.063,h) for t in (-1,1))
                              for rail in paths) for u in wheel_x)
                assert count>=3,(bay,pos,y,count)
    print('Wheel contact verified on fixed and sliding longitudinal tracks and both crossover joints.')


def check():
    os.environ['INTREPID_CARGO'] = 'freight'
    # Author the raised leaf in its sealed position. Only the freight leaves swing.
    render.exterior(True)
    render.interiors()
    assert not any(k[0].startswith(freight.APC) for k in kit.data)
    cfg = SHIP['freight']
    deck, ground = SHIP['bayElevation'], SHIP['groundElevation']
    width, length, height = cfg['box']
    w, l = width/2, length/2
    bottom = deck + cfg['seat']
    top = deck + 2*(cfg['seat'] + height)
    carry = top + cfg['carry']
    mid = (SHIP['bayWidth']/2+SHIP['cargoEdge'])/2
    start, end = cfg['centre']['stations']
    pickup = cfg['side']['pickup']
    assert math.isclose(SHIP['bayHeight'], 6.60)
    assert math.isclose(top-deck, 5.302)
    assert abs(2*freight.HX-2.259)<1e-6 and abs(2*freight.HY-5.853)<1e-6
    assert len({r['slot'] for r in freight.RIG.values() if r['role']=='seat'})==12
    stowed, routes = [], []
    for name, rule in freight.RIG.items():
        role = rule['role']
        if role not in ('seat', 'lower', 'upper', 'spreader'):
            continue
        x,z,y = rule['pivot']
        v,_,_ = boxes(lambda p:p==name)
        lo,hi = v.min(axis=0), v.max(axis=0)
        if role=='spreader':
            depth = cfg['side']['hoist']
            assert lo[2] >= deck + SHIP['bayHeight'] - depth - .0001
            assert hi[2] < deck + SHIP['bayHeight']
        elif role=='seat':
            assert hi[2] - rule['rise'] < deck
            assert abs(z-deck) < .0001
            for u,t in freight.CORNERS:
                p = v[(np.abs(v[:,0]-x-u)<.083) & (np.abs(v[:,1]-y-t)<.091)]
                assert len(p) and abs(p[:,2].max()-deck-.125)<.0001, name
        else:
            assert np.max(np.abs(v[:,:2]-[x,y]),axis=0)[0] <= w+.002, (name,lo,hi)
            assert abs(hi[2]-z-height)<.0001
            if role=='lower':
                assert abs(z-bottom)<.0001
                stowed.append(([x-w,y-l,bottom],[x+w,y+l,top]))
            else:
                assert abs(z+height-top)<.0001
    assert len(stowed)==12
    ensure_clear('Stowed with side hatches sealed',fixed(False),stowed)
    # Side cranes lift outside the ship and carry in above both tiers.
    for side in (-1,1):
        x=mid*side
        routes.extend([([x-w,pickup-l,ground+.005],[x+w,pickup+l,carry]),
                       ([x-w,cfg['side']['stations'][0]-l,bottom],[x+w,pickup+l,carry])])
    reach = max(cfg['centre']['lanes'])+w
    # Transverse passage uses a single station, with the long side of the
    # load facing the posts. No longitudinal movement until fully inboard.
    posts = SHIP['vehicleBays']['columns']
    shoe, pad = SHIP['vehicleBays']['columnFoot']
    margins = [end-l-posts[-2]-pad/2, posts[-1]-pad/2-end-l]
    assert min(margins)>.30 and mid-w-SHIP['bayWidth']/2-shoe/2>.06
    routes.extend([([-mid-w,end-l,carry-height-.13],[mid+w,end+l,carry]),
                   ([-reach,start-l,bottom],[reach,end+l,carry])])
    opened = fixed(True)
    ensure_clear('Through both freight doors and across the closed ramp bay', opened, routes)
    runway_check(opened)
    brace_check(opened)
    print('Aft portal clear span %.3f m, bow and stern margins %.4f / %.4f m' %
          (posts[-1]-posts[-2]-pad, *margins))
    # Envelope from the actual pick head, including its four lifting pins.
    # Check both loaded and empty travel past the knees, lights and braces.
    head,_,_=boxes(lambda name: name=='Load / P / spreader')
    rest=deck+SHIP['bayHeight']-cfg['side']['hoist']+.06
    rw,rl=np.max(abs(head[:,:2]-[-mid,cfg['side']['stations'][1]]),axis=0)
    lower=carry+head[:,2].min()-rest
    ceiling=head[:,2].max()
    travel=[([-mid-rw,end-rl,lower],[mid+rw,end+rl,ceiling]),
            ([-reach,start-rl,lower],[reach,end+rl,ceiling])]
    for sign in (-1,1):
        x=mid*sign
        travel.append(([x-rw,cfg['side']['stations'][0]-rl,lower],[x+rw,pickup+rl,ceiling]))
    ensure_clear('Loaded and empty spreader travel',opened,travel)
    assert lower>top and ceiling<deck+SHIP['bayHeight']-.675
    from ramp_motion import RAMP
    leaf,_,_=boxes(lambda name:name==RAMP)
    assert leaf[:,2].max()>0.8 and leaf[:,1].min()>end+l, 'ramp must be sealed'
    assert all(rule['role'] not in ('loader','bogie','rod') for rule in freight.RIG.values())
    assert sorted(r['bay'] for r in freight.RIG.values() if r['role']=='spreader')==['P','S']
    print('12 lower and 12 upper containers, 48 deck pins and 48 tier locks.')


if __name__=='__main__':
    check()
