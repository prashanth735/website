"""Realistic building kit for the Genstratum dusk campus. Metres, +X east (towards the sun and the destination), +Y north, Z up."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, noise
from kit import reset, link, group, mesh, box, prism, lathe, cyl, tube, corrugated, container as _container, lin, wheel, mat as _flat

FLAT = False   # plain materials, for models that are exported to the browser
SKY = os.environ.get('GEN_SKY', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sky'))
_c = {}
def pbr(name, color, rough=.6, metal=0., var=.0, scale=2., bump=0., wet=0., emit=0., coat=0., color2=None, detail=6, stretch=(1, 1, 1)):
    """One procedural material model: base colour with noise variation, roughness breakup, optional wet patches."""
    if name in _c: return _c[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if emit: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    if (var or bump or wet) and not FLAT:
        geo = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(geo.outputs['Position'], mp.inputs['Vector'])
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = .62; l.new(mp.outputs['Vector'], t.inputs['Vector'])
        if var:
            r = n.new('ShaderNodeMix'); r.data_type = 'RGBA'; c = lin(color); c2 = lin(color2) if color2 else tuple(v * (1 - var) for v in c[:3]) + (1,)
            rmp = n.new('ShaderNodeMapRange'); rmp.inputs[1].default_value = .35; rmp.inputs[2].default_value = .65; l.new(t.outputs['Fac'], rmp.inputs[0]); l.new(rmp.outputs[0], r.inputs['Factor']); r.inputs['A'].default_value = c; r.inputs['B'].default_value = c2; l.new(r.outputs['Result'], b.inputs['Base Color'])
        if wet:
            t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = scale * .12; t2.inputs['Detail'].default_value = 4; l.new(mp.outputs['Vector'], t2.inputs['Vector'])
            q = n.new('ShaderNodeMapRange'); q.inputs[1].default_value = .5; q.inputs[2].default_value = .68; q.inputs[3].default_value = rough; q.inputs[4].default_value = max(.16, rough - wet); l.new(t2.outputs['Fac'], q.inputs[0]); l.new(q.outputs[0], b.inputs['Roughness'])
        if bump:
            bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03; l.new(t.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    _c[name] = m; return m

def M(k):
    return {
        'asphalt': lambda: pbr('asphalt', '#3a3c3f', .72, var=.28, scale=.9, bump=.25, wet=.5), 'yard': lambda: pbr('yard', '#66686a', .7, var=.32, scale=.22, bump=.1, wet=.3, detail=9),
        'concrete': lambda: pbr('concrete', '#8b8a86', .8, var=.25, scale=.7, bump=.2), 'grass': lambda: pbr('grass', '#4a5230', .95, var=1, color2='#2c3a22', scale=.03, bump=.8, detail=12),
        'clad': lambda: pbr('clad', '#9aa0a3', .42, .35, var=.12, scale=.3), 'clad_d': lambda: pbr('clad_d', '#39424a', .42, .35, var=.15, scale=.3), 'roof': lambda: pbr('roof', '#6d7377', .5, .3, var=.3, scale=.12),
        'steel': lambda: pbr('steel', '#4a5157', .45, .6, var=.2, scale=1.2), 'galv': lambda: pbr('galv', '#a7adb0', .34, .85, var=.2, scale=.8), 'silo': lambda: pbr('silo', '#c3c6c5', .36, .5, var=.25, scale=.25, stretch=(1, 1, .15)),
        'rust': lambda: pbr('rust', '#b4551f', .5, .1, var=.35, scale=.8), 'line': lambda: pbr('line', '#d9d6cb', .55, var=.35, scale=3), 'yellow': lambda: pbr('yellow', '#e0a21c', .45, var=.25, scale=2), 'dark': lambda: pbr('dark', '#15191d', .5),
        'glass': lambda: pbr('glass', '#0c1319', .05, .2, coat=1), 'warm': lambda: pbr('warm', '#ffb468', .5, emit=5.5), 'warm_lo': lambda: pbr('warm_lo', '#ff9d4a', .5, emit=1.6), 'cool': lambda: pbr('cool', '#d9ecff', .5, emit=6), 'lamp': lambda: pbr('lamp', '#ffdcb0', .5, emit=60),
        'red': lambda: pbr('red', '#ff2a12', .4, emit=16), 'head': lambda: pbr('head', '#fff0d8', .3, emit=45), 'amber': lambda: pbr('amber', '#ff8a1c', .4, emit=9), 'crane': lambda: pbr('crane', '#2a5fa8', .42, .1, var=.2, scale=.6), 'orange': lambda: pbr('orange', '#d9681e', .45, .05, var=.2, scale=.7),
        'paint_w': lambda: pbr('paint_w', '#d7d9d8', .28, .0, coat=.8, var=.08, scale=.6), 'paint_s': lambda: pbr('paint_s', '#7f878d', .25, .7, coat=.8), 'paint_b': lambda: pbr('paint_b', '#1d3f78', .28, .1, coat=.8), 'paint_k': lambda: pbr('paint_k', '#20262b', .25, .3, coat=.8), 'paint_o': lambda: pbr('paint_o', '#c9561a', .3, .05, coat=.8),
        'trailer': lambda: pbr('trailer', '#c9cccb', .38, .1, var=.16, scale=.35, stretch=(1, 1, .3)), 'rubber': lambda: pbr('rubber', '#121416', .8), 'leaf': lambda: pbr('leaf', '#34451f', .85, var=1, color2='#1c2a12', scale=.6), 'trunk': lambda: pbr('trunk', '#3c3126', .9), 'gravel': lambda: pbr('gravel', '#8a8378', .95, var=.4, scale=1.5, bump=1), 'wood': lambda: pbr('wood', '#a77b4a', .75, var=.3, scale=3), 'card': lambda: pbr('card', '#b58a58', .8, var=.15, scale=2), 'wrap': lambda: pbr('wrap', '#cfd4d6', .22, 0, var=.1, scale=2),
        'vest': lambda: pbr('vest', '#ff7a1f', .7), 'cloth': lambda: pbr('cloth', '#1f2a35', .85), 'skin': lambda: pbr('skin', '#8a5a3c', .6), 'hat': lambda: pbr('hat', '#f1f1ec', .35),
    }[k]()

# ------------------------------------------------------------ instancing
_p = {}
def proto(key, fn):
    """Builds a model once and returns a collection that can be instanced thousands of times."""
    if key in _p: return _p[key]
    sc = bpy.context.scene; before = set(sc.collection.objects); fn(); new = [o for o in sc.collection.objects if o not in before]
    c = bpy.data.collections.new(key); [(c.objects.link(o), sc.collection.objects.unlink(o)) for o in new]; _p[key] = c; return c
def put(c, loc, rz=0., s=1., parent=None):
    o = bpy.data.objects.new(c.name, None); o.instance_type = 'COLLECTION'; o.instance_collection = c; link(o, parent); o.location = loc; o.rotation_euler = (0, 0, rz); o.scale = (s,) * 3 if not isinstance(s, tuple) else s; return o
def clear(): reset(); _c.clear(); _p.clear()

def merged(boxes, m, bevel=0., parent=None):
    """Many axis-aligned boxes in one mesh: (w, d, h, x, y, z)."""
    v, f = [], []
    for w, d, h, x, y, z in boxes:
        i = len(v); v += [(x + sx * w / 2, y + sy * d / 2, z + sz * h / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        f += [tuple(i + k for k in q) for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    return mesh(v, f, m, parent, bevel, smooth=bevel > 0, seg=2)

# ------------------------------------------------------------ vehicles, true to size
def tyre(x, y, r=.52, w=.3, twin=False):
    s = 1 if y > 0 else -1; W = w * (2.05 if twin else 1); g = group(None, (x, y, r)); g['wheel'] = 1
    lathe([(r * .58, -W / 2), (r * .93, -W / 2), (r, -W / 2 + .05), (r, W / 2 - .05), (r * .93, W / 2), (r * .58, W / 2)], M('rubber'), g, 40)
    f = s * W / 2; lathe([(r * .59, f), (r * .52, f - s * .03), (r * .48, f - s * (.16 if twin else .06)), (r * .22, f - s * (.14 if twin else .02)), (r * .18, f + s * .03), (0, f + s * .04)], M('galv'), g, 32)
    for i in range(8): a = i * math.pi / 4; box(.05, .03, .05, (math.cos(a) * r * .34, f - s * (.12 if twin else .02), math.sin(a) * r * .34), M('dark'), g, 0)
    return g

def tractor(paint='paint_w', lights=True):
    """Cab-over tractor unit, 2.5 m wide, 3.85 m high with fairing. Origin on the road under the front axle."""
    P, D, G = M(paint), M('dark'), M('glass')
    prism([(-.95, 1.05), (1.3, 1.05), (1.38, 1.3), (1.38, 2.0), (1.12, 3.08), (.9, 3.3), (-.95, 3.42)], 2.42, P, None, .13, seg=6)
    prism([(-.95, 3.36), (.72, 3.24), (.35, 3.62), (-.3, 3.82), (-.95, 3.86)], 2.2, P, None, .16, seg=6)
    a, b = Vector((1.395, 0, 1.98)), Vector((1.145, 0, 3.02)); mesh([(a.x, -1.09, a.z), (a.x, 1.09, a.z), (b.x, 1.0, b.z), (b.x, -1.0, b.z)], [(0, 1, 2, 3)], G)
    prism([(1.12, 3.06), (1.5, 2.96), (1.48, 3.02), (1.1, 3.16)], 2.1, D, None, .02)
    prism([(.72, .32), (1.4, .32), (1.5, .48), (1.5, 1.02), (.72, 1.08)], 2.44, P, None, .09, seg=5)
    box(.05, 1.7, .62, (1.4, 0, 1.46), D, None, .03)
    for i in range(6): box(.05, 1.6, .028, (1.425, 0, 1.2 + i * .1), M('galv'), None, .006)
    box(.05, 1.3, .22, (1.5, 0, .56), D, None, .02); box(.03, .5, .11, (1.52, 0, .74), M('line'), None, .008)
    for s in (-1, 1):
        y = s * 1.215
        mesh([(.05, y, 2.0), (1.2, y, 2.0), (.99, y, 2.95), (.05, y, 2.98)], [(0, 1, 2, 3)], G); box(.02, .012, 1.9, (.0, y, 2.1), D, None, 0); box(.02, .012, .95, (1.24, y, 1.5), D, None, 0); box(.2, .03, .05, (.16, y + s * .012, 1.8), D, None, .01)
        for z in (.45, .75, 1.02): box(.5, .2, .05, (.86, s * 1.12, z), D, None, .015)
        tube((1.2, s * 1.2, 2.95), (1.4, s * 1.42, 2.86), .025, D); box(.12, .22, .56, (1.4, s * 1.46, 2.5), D, None, .05); box(.1, .2, .24, (1.4, s * 1.46, 2.06), D, None, .04)
        box(.06, .46, .17, (1.49, s * .92, .84), M('head') if lights else M('glass'), None, .05); box(.05, .2, .06, (1.5, s * 1.02, .52), M('amber'), None, .015); box(.03, .16, .04, (.9, s * .6, 3.5), M('amber'), None, .01)
        prism([(-.68, .5), (.62, .5), (.54, .85), (.24, 1.12), (-.3, 1.12), (-.6, .85)], .3, D, None, .05, (0, s * 1.06, 0))
        cyl(.32, 1.15, (-1.75, s * .92, .78), M('galv'), None, 'X', 28, .06); box(3.7, .09, .26, (-2.4, s * .42, .95), M('steel'), None, .01)
        tyre(0, s * 1.05); tyre(-3.55, s * .92, twin=True)
        prism([(-4.35, 1.1), (-4.2, 1.24), (-2.9, 1.24), (-2.75, 1.1), (-2.8, 1.18), (-2.95, 1.2), (-4.15, 1.2), (-4.3, 1.14)], .62, D, None, 0, (0, s * .92, 0))
    box(.5, 1.0, .12, (-3.2, 0, 1.2), D, None, .03)

def rig(paint='paint_w', body='box', load='trailer', brake=False):
    """Tractor with a 13.6 m trailer. Total length 16.5 m."""
    tractor(paint); D = M('dark'); x0, x1 = -1.55, -15.0; L = x0 - x1; cx = (x0 + x1) / 2
    if body == 'box':
        box(L, 2.55, 2.72, (cx, 0, 2.62), M(load), None, .05)
        merged([(.05, 2.575, 2.66, x0 - .7 - i * 1.22, 0, 2.62) for i in range(11)], M(load)); box(L + .02, 2.6, .1, (cx, 0, 1.28), D, None, .01); box(L + .02, 2.58, .07, (cx, 0, 3.96), M('galv'), None, .01)
        for s in (-1, 1): box(.03, .03, 2.6, (x1 - .02, s * .03, 2.6), D, None, 0); [tube((x1 - .04, s * k, 1.35), (x1 - .04, s * k, 3.9), .02, M('galv')) for k in (.4, .9)]
    else:
        box(L, 1.1, .3, (cx, 0, 1.12), D, None, .02); real_container(12.19, load, (cx, 0, 1.3))
    for s in (-1, 1):
        for x in (-10.6, -11.95, -13.3): tyre(x, s * .95, .5, .36)
        box(4.2, .04, .62, (-7.6, s * 1.22, .82), M('trailer'), None, .02); box(.05, .42, .13, (x1 - .03, s * .98, 1.08), M('red'), None, .02); box(.12, .12, .8, (-5.0, s * .9, .75), D, None, .01)
        for i in range(5): box(.09, .02, .05, (-3 - i * 2.7, s * 1.3, 1.22), M('amber'), None, 0)
    box(.1, 2.3, .12, (x1 + .1, 0, .55), D, None, .02)

def real_container(L, color, loc):
    g = group(None, loc); m = M(color) if isinstance(color, str) else color; W, H = 2.44, 2.59
    box(L - .1, W - .14, H - .1, (0, 0, H / 2), m, g, 0)
    for s in (-1, 1):
        corrugated(L - .24, H - .3, int(L * 3.6), .036, m, g, (0, s * (W / 2 - .012), .15), (0, 0, 0 if s < 0 else math.pi)); box(L, .08, .15, (0, s * (W / 2 - .04), .075), m, g, .01); box(L, .07, .1, (0, s * (W / 2 - .035), H - .05), m, g, .01)
        for e in (-1, 1): box(.16, .16, H, (e * (L / 2 - .08), s * (W / 2 - .08), H / 2), m, g, .012)
        for k in (.32, .86): tube((-L / 2 - .04, s * k, .16), (-L / 2 - .04, s * k, H - .16), .02, M('galv'), g)
    corrugated(W - .3, H - .3, 8, .035, m, g, (L / 2 - .015, 0, .15), (0, 0, math.pi / 2)); box(.05, W - .2, H - .3, (-L / 2 + .02, 0, H / 2), m, g, .01)
    return g

def mixer_real(paint='paint_w', drum='trailer'):
    tractor(paint)
    for s in (-1, 1):
        box(8.3, .1, .28, (-3.6, s * .42, .98), M('steel'), None, .01); tyre(-4.9, s * .92, twin=True); box(2.8, .56, .05, (-4.2, s * .94, 1.22), M('dark'), None, .02)
        tube((-6.6, s * .75, 1.05), (-6.4, s * .55, 2.9), .07, M('steel')); box(.05, .34, .14, (-7.75, s * .95, .9), M('red'), None, .02)
    box(.6, 1.5, 1.4, (-1.55, 0, 1.75), M('dark'), None, .06)
    piv = group(None, (-4.3, 0, 2.66), (0, math.radians(13), 0)); sp = group(piv); sp['drum'] = 1
    lathe([(0, 2.45), (.6, 2.45), (.98, 2.05), (1.17, 1.2), (1.2, .4), (1.12, -.6), (.95, -1.4), (.7, -2.2), (.62, -2.5), (.5, -2.4)], M(drum), sp, 72, 'X')
    for z in range(3): pass
    prism([(-7.1, 3.6), (-6.3, 3.6), (-6.55, 2.95), (-6.85, 2.95)], 1.1, M(paint), None, .04); prism([(-6.8, 2.75), (-6.5, 2.55), (-7.9, 1.5), (-8.1, 1.7)], .6, M('steel'), None, .04)

def car(paint='paint_k'):
    prism([(-2.1, .35), (2.15, .35), (2.2, .7), (1.3, .92), (.55, 1.42), (-1.1, 1.46), (-1.95, 1.0), (-2.15, .9)], 1.76, M(paint), None, .1, seg=4); prism([(1.12, .95), (.5, 1.38), (-1.05, 1.41), (-1.7, 1.02)], 1.79, M('glass'), None, .06)
    for s in (-1, 1): box(.05, .36, .1, (2.16, s * .62, .68), M('head'), None, .02); box(.05, .36, .1, (-2.12, s * .62, .82), M('red'), None, .02); [cyl(.32, .2, (x, s * .8, .32), M('rubber'), None, 'Y', 20, .03) for x in (-1.35, 1.35)]

def forklift(mast=0., load=None):
    """Counterbalance truck, 2.5 t class. +X is the fork side."""
    y, d = M('yellow'), M('dark')
    prism([(-1.25, .3), (.55, .3), (.6, .75), (.1, .85), (.05, .95), (-.55, 1.0), (-.6, 1.25), (-1.25, 1.22), (-1.4, .9)], 1.1, y, None, .09, seg=4); box(.5, 1.06, .5, (-1.15, 0, .7), d, None, .1)
    for s in (-1, 1):
        cyl(.34, .24, (.35, s * .5, .34), M('rubber'), None, 'Y', 28, .05); cyl(.26, .2, (-.95, s * .45, .26), M('rubber'), None, 'Y', 28, .05)
        tube((.38, s * .47, .9), (.12, s * .45, 2.12), .035, d); tube((-1.1, s * .45, 1.2), (-.9, s * .45, 2.12), .035, d); box(.1, .1, 2.15, (.72, s * .3, 1.2), d, None, .01); box(.06, .14, .1, (.4, s * .42, 1.95), M('head'), None, .02)
    box(1.2, 1.0, .05, (-.38, 0, 2.14), d, None, .02); box(.45, .48, .12, (-.45, 0, 1.12), d, None, .04); box(.12, .46, .5, (-.72, 0, 1.38), d, None, .05); box(.04, .1, .1, (-1.0, 0, 2.24), M('amber'), None, .02)
    g = group(None, (.8, 0, mast)); g['mast'] = 1; box(.06, .9, .42, (0, 0, .35), d, g, .01)
    for s in (-1, 1): box(1.12, .12, .045, (.6, s * .27, .1), M('steel'), g, .008); box(.05, .12, .5, (.03, s * .27, .32), M('steel'), g, .008)
    return g

def person(rz=0, vest='vest', hat='hat', pose=0):
    for s in (-1, 1): cyl(.085, .84, (0, s * .1, .45), M('cloth'), None, bevel=.04); box(.28, .11, .1, (.04, s * .1, .05), M('dark'), None, .03); b = Vector((.1 + .3 * pose * (s > 0), s * .28, 1.0 + .3 * pose * (s > 0))); tube((0, s * .24, 1.42), b, .05, M('cloth'))
    cyl(.19, .62, (0, 0, 1.18), M(vest), None, bevel=.1); cyl(.105, .25, (.01, 0, 1.64), M('skin'), None, bevel=.09); lathe([(0, 1.83), (.1, 1.81), (.14, 1.74), (.15, 1.68), (.19, 1.67), (0, 1.66)], M(hat), None, 28, 'Z')

def pallet_real(seed=1, kind='card', h=3):
    r = random.Random(seed); merged([(1.2, .1, .1, 0, y, .06) for y in (-.36, 0, .36)] + [(.14, .8, .022, -.53 + i * .212, 0, .122) for i in range(6)], M('wood'))
    if kind == 'card':
        for k in range(h): [box(.385, .385, .33, (-.39 + i * .39 + r.uniform(-.006, .006), -.2 + j * .4 + r.uniform(-.006, .006), .3 + k * .335), M('card'), None, .008) for i in range(3) for j in range(2)]
    elif kind == 'wrap': box(1.16, .78, .33 * h, (0, 0, .135 + .165 * h), M('wrap'), None, .05)
    elif kind == 'drum': [cyl(.28, .85, (-.29 + i * .58, 0, .56), M('paint_b'), None, bevel=.03) for i in range(2)]
    elif kind == 'crate': box(1.12, .76, .6, (0, 0, .44), M('wood'), None, .012); merged([(.09, .78, .62, x, 0, .44) for x in (-.5, 0, .5)], M('wood'))
    elif kind == 'bags': [box(.58, .78, .15, (-.29 + i * .58, 0, .21 + k * .15), M('wrap'), None, .06) for i in range(2) for k in range(h + 1)]

def tree(seed=1, h=9., n=5200):
    """Trunk plus thousands of leaf cards scattered through a few crown volumes."""
    r = random.Random(seed); cyl(.16, h * .55, (0, 0, h * .27), M('trunk'), None, seg=8); blobs = [(Vector((r.gauss(0, h * .11), r.gauss(0, h * .11), h * r.uniform(.42, .86))), h * r.uniform(.12, .2)) for _ in range(9)]; v, f = [], []
    for i in range(n):
        c, q = r.choice(blobs); d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, .85))).normalized(); p = c + d * q * (r.random() ** .28); u = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(); w = u.cross(d + Vector((.01, .02, .03))).normalized(); s = r.uniform(.12, .26) * h / 9; k = len(v)
        v += [p - u * s, p + w * s * .6, p + u * s, p - w * s * .6]; f.append((k, k + 1, k + 2, k + 3))
    mesh(v, f, M('leaf'), None, 0, False)

def lamp_post(h=12., arms=2):
    tube((0, 0, 0), (0, 0, h), .09, M('steel'))
    for s in ((-1, 1) if arms == 2 else (1,)): tube((0, 0, h - .1), (0, s * 1.6, h + .1), .05, M('steel')); box(.34, .8, .1, (0, s * 1.9, h + .1), M('steel'), None, .03); box(.28, .66, .03, (0, s * 1.9, h + .03), M('lamp'), None, 0)

# ------------------------------------------------------------ roads
def path(pts, step=2.):
    P = [Vector((*p, 0)) if len(p) == 2 else Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; c = []
    for a, b, d, e in zip(P, P[1:], P[2:], P[3:]):
        k = max(4, int((d - b).length / step)); c += [.5 * ((2 * b) + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (-a + 3 * b - 3 * d + e) * t ** 3) for t in [i / k for i in range(k)]]
    c.append(P[-2]); out, acc = [c[0]], 0.
    for a, b in zip(c, c[1:]):
        L = (b - a).length
        if L < 1e-6: continue
        t = step - acc
        while t <= L: out.append(a.lerp(b, t / L)); t += step
        acc = L - (t - step)
    return out
def normals(c): return [(lambda v: Vector((-v.y, v.x, 0)))((c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]).normalized()) for i in range(len(c))]
def ribbon(c, o0, o1, z, m, dash=None, th=0.):
    nn = normals(c); v, f = [], []; run = [(0, len(c))] if not dash else [(i, min(i + dash[0] + 1, len(c))) for i in range(0, len(c) - 1, dash[0] + dash[1])]
    for a, b in run:
        for i in range(a, b):
            p, q = c[i] + nn[i] * o0, c[i] + nn[i] * o1; k = len(v); v += [(p.x, p.y, p.z + z), (q.x, q.y, q.z + z)]
            if i > a: f.append((k - 2, k - 1, k + 1, k))
        if th:
            pass
    return mesh(v, f, m, None, 0, False)
def road(pts, w=8., lanes=2, z=.06, step=2., median=False, rail=False):
    c = path(pts, step); ribbon(c, -w / 2, w / 2, z, M('asphalt'))
    for s in (-1, 1): ribbon(c, s * (w / 2 - .35) - .08, s * (w / 2 - .35) + .08, z + .012, M('line'))
    lw = (w - .7) / lanes
    for i in range(1, lanes):
        o = -w / 2 + .35 + i * lw
        if median and i == lanes // 2: ribbon(c, o - .3, o + .3, z + .012, M('concrete')); continue
        ribbon(c, o - .07, o + .07, z + .012, M('line'), (2, 3))
    return c
def follow(c, d, off=0., step=2.):
    """Position and heading at distance d metres along a path, offset sideways."""
    i = max(0., min(len(c) - 1.001, d / step)); k = int(i); p = c[k].lerp(c[k + 1], i - k); v = c[min(k + 2, len(c) - 1)] - c[max(k - 1, 0)]; n = Vector((-v.y, v.x, 0)).normalized()
    return p + n * off, math.atan2(v.y, v.x)

# ------------------------------------------------------------ light and camera
def sky(name='dusk', rot=0., strength=1., tint=(1, 1, 1), sat=1.):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{SKY}/{name}.hdr'); mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(rot)); tc = n.new('ShaderNodeTexCoord')
    hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; mu = n.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1; mu.inputs['B'].default_value = (*tint, 1)
    l.new(tc.outputs['Generated'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], e.inputs['Vector']); l.new(e.outputs['Color'], hs.inputs['Color']); l.new(hs.outputs['Color'], mu.inputs['A']); l.new(mu.outputs['Result'], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = strength
def sun(elev, azim, energy, color, soft=1.2):
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = energy; L.angle = math.radians(soft); L.color = color; o = link(bpy.data.objects.new('sun', L)); e, a = math.radians(elev), math.radians(azim)
    o.rotation_euler = (-Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))).to_track_quat('-Z', 'Y').to_euler(); return o
def spot(loc, target, power, size=70, color=(1, .78, .5), r=.3, blend=.7):
    L = bpy.data.lights.new('s', 'SPOT'); L.energy = power; L.spot_size = math.radians(size); L.spot_blend = blend; L.color = color; L.shadow_soft_size = r; o = link(bpy.data.objects.new('s', L)); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def rect(loc, target, sx, sy, power, color=(1, .8, .55)):
    L = bpy.data.lights.new('r', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y = sx, sy; L.energy = power; L.color = color; o = link(bpy.data.objects.new('r', L)); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def cam(loc, target, lens=35, o=None, sx=0, sy=0):
    if o is None: c = bpy.data.cameras.new('c'); o = link(bpy.data.objects.new('c', c)); c.clip_end = 9000; c.clip_start = .3; bpy.context.scene.camera = o
    o.data.lens = lens; o.data.shift_x, o.data.shift_y = sx, sy; o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def setup(w, h, samples=24, exr=True, alpha=False, blur=False):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 1; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_light_tree = True
    s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.film_transparent = alpha; s.view_settings.view_transform = 'Standard'
    s.render.use_motion_blur = blur; s.render.motion_blur_shutter = .5; s.view_layers[0].use_pass_z = True
    s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE' if exr and hasattr(s.render.image_settings, 'media_type') else getattr(s.render.image_settings, 'media_type', 'IMAGE')
    s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if exr else 'PNG'
    if exr: s.render.image_settings.color_depth = '16'; s.render.image_settings.exr_codec = 'DWAA'
def shoot(p, sun_dir=None):
    """Renders, and notes where the sun sits in frame so the film lab can colour the haze."""
    from bpy_extras.object_utils import world_to_camera_view as wv
    import json
    s = bpy.context.scene; s.render.filepath = p
    if sun_dir: bpy.context.view_layer.update(); q = wv(s, s.camera, s.camera.matrix_world.translation + Vector(sun_dir) * 5000); json.dump([q.x if q.z > 0 else (-3 if q.x > .5 else 4), 1 - q.y], open(p[:-4] + '.json', 'w'))
    bpy.ops.render.render(write_still=True)
