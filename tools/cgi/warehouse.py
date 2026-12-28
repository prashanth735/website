"""Warehouse set.  python warehouse.py plate|stocked OUT.exr [w h spp]   |   python warehouse.py models OUT_DIR
The room is rendered once. The forklift, pallets and carrier are exported as GLB and drawn live over it with the same camera."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world
from world import *
from campus import conveyor

BAY, LV, RX, RY = 2.8, 1.95, -.6, 9.0   # live rack: bay width, level height, left end, face
CAM = dict(pos=(3.4, -12.6, 4.7), look=(-1.9, 6.2, 2.15), lens=24.)
def slot(level, i): return (RX + .1 + BAY * (i // 2) + (.72 if i % 2 == 0 else 2.0), RY + .55, level * LV + (.16 if level else .02))

def rack(x, y, bays, levels, depth=1.1, bw=BAY, lh=LV, fill=None, seed=1, extra=.5):
    H = levels * lh + extra; u, b = M('crane'), M('orange'); up = []
    for i in range(bays + 1):
        for d in (0, depth): up.append((.1, .08, H, x + i * bw, y + d, H / 2)); up.append((.2, .18, .02, x + i * bw, y + d, .01))
        for k in range(int(H / .9)): tube((x + i * bw, y + (0 if k % 2 else depth), .15 + k * .85), (x + i * bw, y + (depth if k % 2 else 0), .15 + (k + 1) * .85), .018, u)
    merged(up, u, .006); merged([(.104, .02, .035, x + i * bw, y - .035, .1 + k * .1) for i in range(bays + 1) for k in range(int(H / .1) - 1)], M('dark'))
    merged([(bw - .1, .05, .13, x + (i + .5) * bw, y + d, k * lh + .08) for i in range(bays) for k in range(1, levels) for d in (0, depth)], b, .006); merged([(.03, depth, .03, x + (i + .5) * bw + o, y + depth / 2, k * lh + .13) for i in range(bays) for k in range(1, levels) for o in (-1.0, -.4, .4, 1.0)], M('galv'))
    if fill:
        r = random.Random(seed); K = [('card', 3), ('card', 4), ('wrap', 4), ('wrap', 3), ('bags', 3), ('drum', 1), ('crate', 1)]
        for i in range(bays):
            for k in range(levels):
                for j in (0, 1):
                    if r.random() < fill: kd, h = r.choice(K); put(proto(f'rp{kd}{h}', lambda kd=kd, h=h: pallet_real(h, kd, h)), (x + .1 + i * bw + (.72 if j == 0 else 2.0), y + depth / 2, k * lh + (.16 if k else .02)), r.uniform(-.03, .03))
    [box(.12, .3, .4, (x + i * bw, y - .12, .2), M('yellow'), None, .03) for i in range(bays + 1)]

def plate():
    fl = pbr('floor', '#7d7f7e', .34, var=.2, scale=.35, bump=.03, wet=.16, detail=8); box(80, 60, .1, (0, 10, -.05), fl, None, 0); jt = pbr('joint', '#55575a', .6)
    merged([(.02, 60, .004, x, 10, .001) for x in range(-36, 40, 6)] + [(80, .02, .004, 0, y, .001) for y in range(-18, 40, 6)], jt)
    ln = M('yellow'); merged([(.1, 30, .006, -10.2, 5, .004), (22, .1, .006, 1.2, 7.4, .004), (22, .1, .006, 1.2, -1.2, .004), (3.2, .08, .006, -7.6, 2.1, .004), (3.2, .08, .006, -7.6, 5.5, .004), (.08, 3.4, .006, -9.2, 3.8, .004), (.08, 3.4, .006, -6.0, 3.8, .004)], ln)
    og = M('orange'); merged([(3.0, .1, .006, 7.1, 1.0, .004), (3.0, .1, .006, 7.1, 4.2, .004), (.1, 3.2, .006, 5.6, 2.6, .004), (.1, 3.2, .006, 8.6, 2.6, .004)], og); merged([(.9, .12, .006, 9.6 + i * 1.5, 2.6, .004) for i in range(5)], og)
    # shell
    box(80, .3, 12, (0, 38, 6), M('clad'), None, 0); corrugated(80, 11, 120, .06, M('clad'), None, (0, 37.8, .5)); box(.3, 60, 12, (-13.2, 10, 6), M('clad_d'), None, 0) if False else None
    wall = M('clad'); [box(.3, w, h, (-13.2, y, z), wall, None, 0) for w, h, y, z in ((14, 12, -6.5, 6), (2.2, 12, 6.6, 6), (22, 12, 23, 6), (40, 7.6, 8, 8.2))]; corrugated(40, 7, 60, .06, wall, None, (-13.02, 8, 4.6), (0, 0, math.pi / 2)); corrugated(22, 4, 34, .06, wall, None, (-13.02, 23, .4), (0, 0, math.pi / 2)) if False else None
    merged([(80, .5, .8, 0, y, 10.6) for y in range(-14, 40, 8)] + [(.35, 60, .4, x, 10, 11.1) for x in range(-36, 40, 6)] + [(.45, .45, 11, x, y, 5.5) for x in (-12.6, 14.5) for y in (-6, 18, 30)], M('steel')); box(80, 60, .1, (0, 10, 11.7), M('clad_d'), None, 0)
    for x in (-6, 2, 10, 18):
        for y in (-8, 0, 13, 21, 29): box(.55, 1.5, .1, (x, y, 9.6), M('cool'), None, 0); rect((x, y, 9.5), (x, y, 0), .6, 1.6, 420 if y < 10 else 330, (1, .9, .76))
    # two open docks with trailers and evening light behind them
    for y, open_ in ((-.4, 1), (3.8, 1), (8.6, 0)):
        merged([(.4, .5, 4.6, -13.1, y + s * 1.75, 2.3) for s in (-1, 1)] + [(.4, 4.0, .5, -13.1, y, 4.55)], M('dark')); merged([(.16, .16, 1.2, -12.4, y + s * 1.9, .6) for s in (-1, 1)], M('yellow'), .03)
        if open_:
            box(9, .06, 2.8, (-18, y + 1.25, 1.45), M('trailer'), None, 0); box(9, .06, 2.8, (-18, y - 1.25, 1.45), M('trailer'), None, 0); box(9, 2.5, .06, (-18, y, 2.88), M('trailer'), None, 0); box(9.4, 2.5, .08, (-17.8, y, .0), M('wood'), None, 0); rect((-17.5, y, 2.7), (-14, y, .4), 4, 1.6, 170, (1, .74, .46)); box(.02, .6, .1, (-13.0, y, 4.0), M('head'), None, 0)
            for i in range(3 if y > 2 else 2): put(proto('tp', lambda: pallet_real(3, 'card', 4)), (-15.4 - i * 1.4, y + .5, .05)); put(proto('tq', lambda: pallet_real(4, 'wrap', 4)), (-15.4 - i * 1.4, y - .5, .05)) if i else None
        else: merged([(.08, 3.1, .42, -13.0, y, .3 + k * .46) for k in range(9)], M('clad_d'), .02)
    # reading portal between the dock and the rack
    merged([(.16, .3, 3.4, -4.6, y, 1.7) for y in (1.9, 5.7)] + [(.16, 4.1, .22, -4.6, 3.8, 3.45)], M('dark'), .03); merged([(.03, .05, 2.6, -4.69, y, 1.6) for y in (1.78, 5.58)], pbr('scan', '#35d8ea', .4, emit=9)); 
    # live rack, left empty here; stock racks behind
    rack(RX, RY, 4, 3, extra=.7); box(BAY * 4 + .5, .12, 7.2, (RX + BAY * 2, RY + 1.7, 3.6), pbr('panel', '#38434b', .6), None, .02); corrugated(BAY * 4 + .4, 7, 40, .05, pbr('panel', '#38434b', .6), None, (RX + BAY * 2, RY + 1.62, .1)); rack(RX, RY + 6.4, 5, 4, fill=.8, seed=8); rack(RX, RY + 11.6, 5, 4, fill=.9, seed=4); rack(-11.9, RY + 3.4, 4, 4, fill=.9, seed=5); rack(-11.5, RY + 11.6, 3, 4, fill=.9, seed=6)
    # maintenance bench with spares, right
    box(3.4, .9, .08, (13.6, 7.4, .95), M('wood'), None, .01); merged([(.08, .08, .92, 13.6 + a * 1.6, 7.4 + b * .38, .46) for a in (-1, 1) for b in (-1, 1)] + [(3.4, .05, 1.5, 13.6, 7.85, 1.8)], M('steel')); [box(.42, .5, .3, (12.3 + i * .5, 7.6, 1.16 + k * .36), M(('paint_b', 'orange', 'yellow')[(i + k) % 3]), None, .03) for i in range(6) for k in range(2)]; rect((13.6, 6.9, 3), (13.6, 7.4, 1), 2, .4, 120, (1, .95, .85))
    [put(proto('pp', lambda: person(pose=1)), p, a) for p, a in (((-7.2, 7.0, 0), -.4), ((13.0, 6.3, 0), 1.5))]; put(proto('pj', lambda: pallet_real(5, 'bags', 3)), (-11.4, 9.6, 0), .1); put(proto('fkb', lambda: forklift(.3)), (3.5, 17.4, 0), 2.9); [box(.3, .3, .9, (x, 7.0, .45), M('yellow'), None, .04) for x in ()]
    sky('dusk', 200, .35); 

def models(out):
    world.FLAT = True; os.makedirs(out, exist_ok=True)
    def export(name, fn):
        clear(); fn(); bpy.context.view_layer.update()
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o.modifiers: dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
        # join static parts by parent so the browser draws few objects
        P = {}; [P.setdefault(o.parent.name if o.parent and 'mast' in o.parent else 'root', []).append(o) for o in bpy.data.objects if o.type == 'MESH']
        for k, L in P.items():
            bpy.ops.object.select_all(action='DESELECT'); root = L[0].parent if k != 'root' else None
            for o in L:
                mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = (root.matrix_world.inverted() @ mw) if root else mw; o.select_set(True)
            bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); j = bpy.context.object; j.name = 'mast' if root else 'body'
        for o in list(bpy.data.objects):
            if o.type != 'MESH': bpy.data.objects.remove(o)
        bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', export_apply=True, export_texcoords=False, export_materials='EXPORT', export_animations=False); print(name, os.path.getsize(f'{out}/{name}.glb') // 1024, 'KB')
    export('forklift', lambda: (forklift(0), driver()))
    for k, h in (('card', 3), ('drum', 1), ('crate', 1)): export('pallet-' + k, lambda k=k, h=h: (pallet_real(1, k, h), merged([(.392, .05, .334, -.39 + i * .39, -.2 + j * .4, .3 + q * .335) for i in range(3) for j in range(2) for q in range(3)], pbr('tape', '#d9c08f', .3)) if k == 'card' else None, box(.16, .004, .11, (.35, -.402, .46), M('line'), None, 0)))
    def amr(): box(1.35, .92, .2, (0, 0, .17), M('dark'), None, .06); box(1.2, .8, .04, (0, 0, .29), M('galv'), None, .01); merged([(1.36, .02, .03, 0, s * .455, .2) for s in (-1, 1)], pbr('strip', '#35d8ea', .4, emit=6)); [cyl(.1, .1, (x, y, .1), M('rubber'), None, 'Y', 16, .02) for x in (-.45, .45) for y in (-.36, .36)]
    export('carrier', amr)
    def occ():
        merged([(.1, .08, 3 * LV + .7, RX + i * BAY, RY, (3 * LV + .7) / 2) for i in range(5)] + [(BAY - .1, .05, .13, RX + (i + .5) * BAY, RY, k * LV + .08) for i in range(4) for k in (1, 2)] + [(.12, .3, .4, RX + i * BAY, RY - .12, .2) for i in range(5)] + [(.16, .3, 3.4, -4.6, y, 1.7) for y in (1.9, 5.7)] + [(.16, 4.1, .22, -4.6, 3.8, 3.45), (.4, .5, 4.6, -13.1, 2.05, 2.3), (.4, .5, 4.6, -13.1, 5.55, 2.3), (.3, 14, 12, -13.2, -6.5, 6)], M('dark'))
    export('occluders', occ)
    json.dump(dict(cam=CAM, sensor=36, slots=[[slot(l, i) for i in range(8)] for l in range(3)], face=RY), open(f'{out}/warehouse.json', 'w'))
def driver(): 
    g = group(None, (-.42, 0, .32)); cyl(.19, .55, (0, 0, 1.12), M('vest'), g, bevel=.1); cyl(.1, .24, (.02, 0, 1.52), M('skin'), g, bevel=.09); lathe([(0, 1.71), (.1, 1.69), (.14, 1.62), (.15, 1.56), (.19, 1.55), (0, 1.54)], M('hat'), g, 24, 'Z'); [tube((.05, s * .1, .86), (.42, s * .1, .82), .08, M('cloth'), g) for s in (-1, 1)]; [tube((0, s * .22, 1.32), (.38, s * .1, 1.16), .05, M('vest'), g) for s in (-1, 1)]
def stocked():
    """The same room at work, for pages without the live layer."""
    for l, (k, h, n) in enumerate((('card', 3, 6), ('drum', 1, 5), ('crate', 1, 4))): [put(proto('s' + k, lambda k=k, h=h: pallet_real(1, k, h)), slot(l, i)) for i in range(n)]
    put(proto('fkl', lambda: (forklift(.5), driver())), (-1.9, 4.2, 0), 2.75)

if __name__ == '__main__':
    if sys.argv[1] in ('plate', 'stocked'):
        a = sys.argv; w, h, s = (int(x) for x in a[3:6]) if len(a) > 5 else (1920, 1080, 96); clear(); plate(); stocked() if a[1] == 'stocked' else None; cam(CAM['pos'], CAM['look'], CAM['lens']); setup(w, h, s); bpy.context.scene.cycles.max_bounces = 6; bpy.context.scene.cycles.diffuse_bounces = 4; shoot(a[2])
    else: models(sys.argv[2])
