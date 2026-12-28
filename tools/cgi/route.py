"""Projects the highway through the last film camera, for the route drawn over the film."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film import *
import json
from bpy_extras.object_utils import world_to_camera_view as wv
clear(); w=build(100); c=track(HERO_CAM,1); C=cam(c[:3],c[3:6],c[6]); setup(1440,604,1); bpy.context.scene.camera=C; bpy.context.view_layer.update(); s=bpy.context.scene
pts=[]; x0=track([(a,(b,0.,0.)) for a,b in HERO_TRUCK],1)[0]+240
for d in range(int(x0),4200,14):
    try: q,a=follow(w['main'],d,-3.4)
    except Exception: break
    v=wv(s,C,Vector((q.x,q.y,.1)))
    if v.z<0 or not 0<=v.x<=1 or not 0<=v.y<=1: 
        if pts: break
        continue
    n=[round(v.x,4),round(1-v.y,4)]
    if not pts or abs(n[0]-pts[-1][0])+abs(n[1]-pts[-1][1])>.004: pts.append(n)
pts = pts[:max(range(len(pts)), key=lambda i: pts[i][0]) + 1]   # stop where the road turns out of sight
J = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/data/film-route.json'); D = json.load(open(J)); D['main'] = pts; json.dump(D, open(J, 'w')); print(len(pts),pts[:3],pts[-3:])
