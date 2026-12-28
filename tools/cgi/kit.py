"""Procedural model kit for the Genstratum image world. Units are metres. +X is forward, Y is depth, Z is up."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

INK, PAPER, COBALT, CYAN, ORANGE, CONCRETE = '#101B25', '#F4F1E9', '#235BFF', '#19C7D8', '#F28A36', '#D8D7D0'

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (1,)

_m = {}
def mat(color, rough=.45, metal=0., coat=0., emit=0., noise=0.):
    k = (color, rough, metal, coat, emit, noise)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    if emit:
        b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    if noise:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 8
        bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = noise; bp.inputs['Distance'].default_value = .05
        c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs['Vector'])
        l.new(t.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal'])
    _m[k] = m
    return m

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o

def group(parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    o = bpy.data.objects.new('g', None); link(o, parent); o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3
    return o

def mesh(verts, faces, m, parent=None, bevel=0, smooth=True, mats=None, seg=3, angle=35):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('m', me), parent)
    for x in ([m] if not isinstance(m, (list, tuple)) else m): me.materials.append(x)
    if mats: me.polygons.foreach_set('material_index', mats)
    if smooth: me.shade_smooth()
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(30); b.harden_normals = True
    elif smooth:
        me.set_sharp_from_angle(angle=math.radians(angle))
    return o

def box(w, d, h, loc, m, parent=None, bevel=.02, rot=None):
    x, y, z = w / 2, d / 2, h / 2
    v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, parent, min(bevel, min(w, d, h) * .45))
    o.location = loc
    if rot: o.rotation_euler = rot
    return o

def prism(profile, width, m, parent=None, bevel=.05, loc=(0, 0, 0), seg=4):
    """Extrudes an (x, z) outline across Y."""
    n = len(profile); y = width / 2
    v = [(p[0], -y, p[1]) for p in profile] + [(p[0], y, p[1]) for p in profile]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh(v, f, m, parent, bevel, seg=seg); o.location = loc
    return o

def lathe(profile, m, parent=None, seg=64, axis='Y', loc=(0, 0, 0), closed=False, matfn=None, angle=35):
    """Spins (radius, position) pairs around an axis."""
    v, f, mi = [], [], []; n = len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg; c, s = math.cos(a), math.sin(a)
        for r, p in profile:
            v.append({'Y': (r * c, p, r * s), 'X': (p, r * c, r * s), 'Z': (r * c, r * s, p)}[axis])
    for i in range(seg):
        for j in range(n if closed else n - 1):
            k = (j + 1) % n; i2 = (i + 1) % seg
            f.append((i * n + j, i * n + k, i2 * n + k, i2 * n + j)); mi.append(matfn(i / seg, j / n) if matfn else 0)
    o = mesh(v, f, m, parent, mats=mi, angle=angle); o.location = loc
    return o

def cyl(r, h, loc, m, parent=None, axis='Z', seg=40, bevel=.02):
    b = min(bevel, r * .4, h * .4)
    return lathe([(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r, h / 2 - b), (r - b, h / 2), (0, h / 2)], m, parent, seg, axis, loc)

def tube(a, b, r, m, parent=None):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(r, d.length, (a + b) / 2, m, parent, seg=12, bevel=0); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    return o

# ---------------------------------------------------------------- vehicles
def wheel(parent, x, y, spin, r=.5, w=.32, twin=False):
    g = group(parent, (x, y, r)); g['wheel'] = 1; g.rotation_euler[1] = spin
    side = 1 if y > 0 else -1
    t, rim, dark = mat('#14181B', .75), mat('#E9E8E3', .28, .6), mat('#20272C', .5)
    W = w * (1.95 if twin else 1)
    lathe([(r * .56, -W / 2), (r * .9, -W / 2), (r, -W / 2 + .06), (r, -.015), (r - .02, 0), (r, .015), (r, W / 2 - .06), (r * .9, W / 2), (r * .56, W / 2)], t, g, 48)
    for i in range(36):
        a = i / 36 * 2 * math.pi
        box(.03, W * .86, .03, (math.cos(a) * r, 0, math.sin(a) * r), t, g, 0, (0, -a, 0))
    f = side * W / 2
    lathe([(r * .57, f), (r * .5, f - side * .03), (r * .46, f - side * (.13 if twin else .04)), (r * .2, f - side * (.12 if twin else .0)), (r * .17, f + side * .02), (0, f + side * .03)], rim, g, 40)
    for i in range(10):
        a = i / 10 * 2 * math.pi; cyl(.022, .06, (math.cos(a) * r * .3, f - side * (.1 if twin else 0), math.sin(a) * r * .3), dark, g, 'Y', 10, .004)
    return g

def cab(parent, color=PAPER, accent=COBALT):
    body, dark, glass = mat(color, .32, 0, .6), mat('#1B2429', .5), mat('#0B1217', .06, 0, 1)
    g = group(parent)
    prism([(-1.15, .95), (1.02, .95), (1.13, 1.25), (1.12, 1.95), (.86, 3.12), (.6, 3.34), (-1.15, 3.42)], 2.46, body, g, .11, seg=5)
    prism([(-1.1, 3.38), (.42, 3.3), (.1, 3.72), (-.55, 3.98), (-1.1, 4.02)], 2.1, body, g, .12, seg=5)          # roof fairing
    # windscreen, following the rake
    a, b = Vector((1.14, 0, 1.98)), Vector((.885, 0, 3.08)); d = (b - a).normalized(); nrm = Vector((d.z, 0, -d.x)) * .012
    q = [a + nrm, b + nrm]; mesh([(q[0].x, -1.08, q[0].z), (q[0].x, 1.08, q[0].z), (q[1].x, 1.0, q[1].z), (q[1].x, -1.0, q[1].z)], [(0, 1, 2, 3)], glass, g)
    prism([(.86, 3.1), (1.22, 3.0), (1.2, 3.06), (.84, 3.2)], 2.2, dark, g, .015)                                    # visor
    for y in (-.45, .3): tube((1.17, y, 1.98), (1.06, y + .62, 2.38), .014, dark, g)
    for s in (-1, 1):
        y = s * 1.236
        mesh([(-.12, y, 2.02), (.98, y, 2.02), (.77, y, 2.98), (-.12, y, 3.02)], [(0, 1, 2, 3)], glass, g)
        mesh([(-1.0, y, 2.3), (-.28, y, 2.3), (-.28, y, 2.98), (-1.0, y, 2.98)], [(0, 1, 2, 3)], mat(accent, .35, 0, .5), g)
        for x in (-.2, 1.0): box(.012, .012, 1.05 if x > 0 else 2.2, (x, y, 1.5 if x > 0 else 2.0), dark, g, 0)
        box(.2, .03, .045, (.02, y + s * .012, 1.82), dark, g, .012)
        for i, z in enumerate((.5, .82)): box(.5, .22, .06, (.72, s * 1.12, z), dark, g, .015)                     # steps
        tube((1.0, s * 1.2, 2.95), (1.16, s * 1.42, 2.9), .022, dark, g)
        box(.1, .24, .62, (1.17, s * 1.45, 2.58), body, g, .045); box(.09, .2, .26, (1.17, s * 1.45, 2.1), body, g, .04)
        box(.05, .5, .24, (1.235, s * .9, .86), mat('#FFFFFF', .1, 0, 1, 1.6), g, .05)                                 # lamps
        box(.05, .26, .07, (1.17, s * 1.0, .62), mat(ORANGE, .3, 0, 0, .6), g, .02)
        prism([(-.62, .55), (.5, .55), (.42, .86), (.18, 1.08), (-.3, 1.08), (-.54, .86)], .36, dark, g, .05, (0, s * 1.03, 0))
    prism([(.72, .36), (1.16, .36), (1.24, .5), (1.24, 1.04), (.72, 1.04)], 2.46, body, g, .06)                      # bumper
    box(.04, 1.5, .26, (1.24, 0, .56), dark, g, .02)
    box(.03, 1.75, .74, (1.135, 0, 1.52), dark, g, .03)
    for i in range(5): box(.05, 1.66, .055, (1.16, 0, 1.24 + i * .14), body if i != 4 else mat(accent, .3, 0, .5), g, .015)
    return g

def corrugated(w, h, waves, depth, m, parent, loc, rot=(0, 0, 0)):
    """A wall in XZ with trapezoid ribs."""
    xs, ys = [0], [0]; p = w / waves
    for i in range(waves):
        x = i * p; xs += [x + p * .18, x + p * .32, x + p * .68, x + p * .82]; ys += [0, -depth, -depth, 0]
    xs.append(w); ys.append(0); n = len(xs)
    v = [(x - w / 2, y, 0) for x, y in zip(xs, ys)] + [(x - w / 2, y, h) for x, y in zip(xs, ys)]
    o = mesh(v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m, parent, angle=20); o.location = loc; o.rotation_euler = rot
    return o

def container(parent, color=ORANGE, length=6.06, loc=(0, 0, 0), rot=(0, 0, 0)):
    g = group(parent, loc, rot); m = mat(color, .42, 0, .25); d = mat('#1B2429', .5); steel = mat('#B9BDBE', .35, .8)
    w, h, L = 2.44, 2.59, length
    box(L - .1, w - .16, h - .1, (0, 0, h / 2), m, g, 0)
    for s in (-1, 1):
        corrugated(L - .2, h - .3, int(L * 3.4), .045, m, g, (0, s * (w / 2 - .012), .15), (0, 0, 0 if s < 0 else math.pi))
        box(L, .09, .16, (0, s * (w / 2 - .045), .08), m, g, .012); box(L, .09, .12, (0, s * (w / 2 - .045), h - .06), m, g, .012)
        for e in (-1, 1):
            box(.15, .15, h, (e * (L / 2 - .075), s * (w / 2 - .075), h / 2), m, g, .015)
            for z in (.07, h - .07): box(.19, .18, .14, (e * (L / 2 - .08), s * (w / 2 - .08), z), d, g, .015)
    corrugated(w - .3, h - .3, 9, .04, m, g, (L / 2 - .015, 0, .15), (0, 0, math.pi / 2))
    for s in (-1, 1):
        box(.05, w / 2 - .1, h - .3, (-L / 2 + .02, s * (w / 4 - .02), h / 2), m, g, .01)
        for k in (.32, .82):
            tube((-L / 2 - .045, s * k, .16), (-L / 2 - .045, s * k, h - .16), .022, steel, g); box(.05, .24, .04, (-L / 2 - .06, s * k, 1.05), steel, g, .008)
    for z in (.08, h - .06): box(.12, w, .14, (-L / 2 + .06, 0, z), m, g, .012); box(.12, w, .14, (L / 2 - .06, 0, z), m, g, .012)
    corrugated(L - .3, w - .2, int(L * 2.6), .02, m, g, (0, w / 2 - .1, h - .035), (math.pi / 2, 0, 0))
    return g

def semi(parent=None, spin=0, color=PAPER, load=ORANGE, accent=COBALT, length=7.6):
    g = group(parent); d = mat('#1B2429', .5); cab(g, color, accent)
    for s in (-1, 1):
        box(length + 3.2, .1, .24, (-(length / 2 + .55), s * .42, .98), d, g, .01)
        for x, tw in ((.02, 0), (-2.55, 1)): wheel(g, x, s * (1.03 if not tw else .9), spin, twin=bool(tw))
        for x in (-length - .35, -length - 1.45): wheel(g, x, s * .9, spin, twin=True)
        cyl(.3, 1.0, (-1.55, s * .92, .78), mat('#D9DAD6', .22, .9), g, 'X', 32, .05)
        box(1.1, .55, .05, (-2.55, s * .92, 1.14), d, g, .02); box(2.5, .5, .05, (-length - .9, s * .92, 1.13), d, g, .02)
        box(length * .42, .03, .5, (-length * .55 - .4, s * 1.16, .72), mat(PAPER, .4), g, .012)
        box(.05, .3, .16, (-length - 2.18, s * .95, .8), mat('#D6321F', .3, 0, 0, .9), g, .02)
    container(g, load, length, (-length / 2 - 1.55, 0, 1.12))
    return g

def mixer(parent=None, spin=0, drum=0., color=PAPER, a=ORANGE, b=PAPER):
    g = group(parent); d = mat('#1B2429', .5); cab(g, color, a); body = mat(color, .32, 0, .6)
    for s in (-1, 1):
        box(8.1, .1, .26, (-3.4, s * .42, .98), d, g, .01); wheel(g, .02, s * 1.03, spin)
        for x in (-3.9, -5.2): wheel(g, x, s * .9, spin, twin=True)
        box(2.75, .56, .06, (-4.55, s * .92, 1.18), body, g, .02)
        cyl(.27, .9, (-1.95, s * .92, .74), mat('#D9DAD6', .22, .9), g, 'X', 32, .05)
        tube((-6.4, s * .75, 1.05), (-6.25, s * .55, 3.0), .07, body, g); tube((-7.2, s * .75, 1.05), (-6.45, s * .55, 3.0), .05, body, g)
        box(.05, .3, .16, (-7.42, s * .95, .86), mat('#D6321F', .3, 0, 0, .9), g, .02)
    box(.5, 1.5, 1.35, (-1.75, 0, 1.75), d, g, .06); cyl(.42, .7, (-1.72, .55, 2.75), body, g, 'Y', 32, .06)
    piv = group(g, (-4.35, 0, 2.62), (0, math.radians(12), 0)); sp = group(piv); sp['drum'] = 1; sp.rotation_euler[0] = drum
    pr = [(0, 2.45), (.55, 2.45), (.62, 2.38), (.95, 2.1), (1.17, 1.2), (1.2, .5), (1.17, -.2), (1.02, -1.1), (.74, -2.0), (.6, -2.35), (.64, -2.45), (.54, -2.45), (.45, -2.2)]
    fine = []
    for (r0, p0), (r1, p1) in zip(pr, pr[1:]):
        k = max(1, int(abs(p1 - p0) / .025))
        for i in range(k): t = i / k; fine.append((r0 + (r1 - r0) * t, p0 + (p1 - p0) * t))
    fine.append(pr[-1]); n = len(fine)
    o = lathe(fine, [mat(b, .36, 0, .5), mat(a, .36, 0, .5)], sp, 420, 'X', matfn=lambda i, j: int(((i * 3 + j * 2.6) % 1) < .42), angle=50)
    lathe([(1.2, .42), (1.27, .44), (1.27, .66), (1.2, .68)], mat('#C9CCCB', .25, .9), sp, 96, 'X')
    prism([(-7.05, 3.55), (-6.3, 3.55), (-6.55, 2.9), (-6.8, 2.9)], 1.1, body, g, .04)
    prism([(-6.75, 2.75), (-6.45, 2.55), (-7.75, 1.55), (-7.95, 1.75)], .6, body, g, .04)
    return g

# ---------------------------------------------------------------- goods and plant
def pallet(parent, loc, rows=(2, 2, 3), color='#C99B68', seed=1, wrap=False, tape=COBALT):
    rnd = random.Random(seed); g = group(parent, loc); wood = mat('#B98A55', .7, noise=.15); card = [mat(color, .75), mat('#D3A877', .75), mat('#BC8D59', .75)]
    for y in (-.5, 0, .5): box(1.2, .1, .1, (0, y, .06), wood, g, .006)
    for i in range(6): box(.14, 1.1, .03, (-.53 + i * .212, 0, .127), wood, g, .005)
    nx, ny, nz = rows; bx, by = 1.16 / nx, 1.06 / ny; bh = .36
    for k in range(nz):
        for i in range(nx):
            for j in range(ny):
                if k == nz - 1 and rnd.random() < .18: continue
                p = (-.58 + bx * (i + .5) + rnd.uniform(-.008, .008), -.53 + by * (j + .5) + rnd.uniform(-.008, .008), .145 + bh * (k + .5))
                box(bx - .012, by - .012, bh - .006, p, rnd.choice(card), g, .012); box(bx - .008, .06, bh - .002, p, mat(tape, .3), g, .004)
    return g

def rack(parent, bays=3, levels=3, bw=2.7, lh=1.75, depth=1.1, fill=.9, seed=3, up=COBALT, beam=ORANGE):
    g = group(parent); rnd = random.Random(seed); u, b = mat(up, .4, 0, .4), mat(beam, .4, 0, .4)
    for i in range(bays + 1):
        for y in (-depth / 2, depth / 2):
            box(.1, .09, levels * lh + .5, (i * bw, y, (levels * lh + .5) / 2), u, g, .012)
            for k in range(int((levels * lh + .4) / .16)): box(.106, .02, .05, (i * bw, y, .1 + k * .16), mat('#0C1B4F', .7), g, 0)
        for k in range(levels * 2): s = (-1) ** k; tube((i * bw, -s * depth / 2, k * lh / 2 + .15), (i * bw, s * depth / 2, (k + 1) * lh / 2 + .15), .02, u, g)
    for k in range(levels):
        for i in range(bays):
            if k:
                for y in (-depth / 2, depth / 2): box(bw - .1, .05, .13, (i * bw + bw / 2, y, k * lh), b, g, .012)
            for j in (0, 1):
                if rnd.random() < fill: pallet(g, (i * bw + .7 + j * 1.3, 0, k * lh + (.07 if k else 0)), rows=(2, 2, rnd.choice((2, 3, 3))), seed=rnd.random(), tape=rnd.choice((COBALT, PAPER, ORANGE)), color=rnd.choice(('#C99B68', '#CFA06B', '#E9E4D8')))
    return g

def silo(parent, loc, r=1.5, h=6, legs=3.2, color=PAPER, band=COBALT):
    g = group(parent, loc); m, s = mat(color, .38, 0, .3), mat('#2A353C', .5); z = legs
    lathe([(.25, z - 1.7), (r - .02, z), (r, z + .05), (r, z + h), (r - .15, z + h + .22), (.3, z + h + .62), (0, z + h + .64)], m, g, 72, 'Z')
    for k in range(4): lathe([(r + .001, z + .3 + k * h / 4), (r + .05, z + .33 + k * h / 4), (r + .05, z + .41 + k * h / 4), (r + .001, z + .44 + k * h / 4)], m, g, 72, 'Z')
    lathe([(r + .012, z + h * .56), (r + .014, z + h * .57), (r + .014, z + h * .77), (r + .012, z + h * .78)], mat(band, .4, 0, .4), g, 72, 'Z')
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; x, y = math.cos(a) * r * .92, math.sin(a) * r * .92; box(.2, .2, z + .5, (x, y, (z + .5) / 2), s, g, .02)
        a2 = a + math.pi / 2; tube((x, y, .3), (math.cos(a2) * r * .92, math.sin(a2) * r * .92, z - .3), .045, s, g)
    for k in range(int(h / .32) + 8): tube((-.22, -r - .16, z - 1.9 + k * .32), (.22, -r - .16, z - 1.9 + k * .32), .018, s, g)
    for x in (-.22, .22): tube((x, -r - .16, z - 2.4), (x, -r - .16, z + h + .5), .028, s, g)
    for k in range(3): lathe([(r + .02, z + h + .3 + k * .32), (r + .05, z + h + .3 + k * .32), (r + .05, z + h + .33 + k * .32), (r + .02, z + h + .33 + k * .32)], s, g, 48, 'Z')
    return g

def gravel(parent, loc, r, h, n=900, seed=2, color='#9A968C'):
    """A heap of loose stone."""
    rnd = random.Random(seed); src = []
    ms = [mat(color, .9), mat('#7F7C75', .9), mat('#B3AEA2', .9)]
    for i in range(6):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); o = bpy.context.object
        for v in o.data.vertices: v.co *= rnd.uniform(.7, 1.15)
        o.data.materials.append(ms[i % 3]); src.append(o.data); bpy.data.objects.remove(o)
    lathe([(r, 0), (r * .5, h * .52), (0, h * .97)], ms[1], parent, 40, 'Z', loc)
    for i in range(n):
        a, q = rnd.uniform(0, 6.283), math.sqrt(rnd.random()) * 1.08
        o = link(bpy.data.objects.new('s', rnd.choice(src)), parent); s = rnd.uniform(.05, .13) * (r / 1.6)
        o.location = (loc[0] + math.cos(a) * q * r, loc[1] + math.sin(a) * q * r, loc[2] + max(.02, h * (1 - q))); o.scale = (s, s * rnd.uniform(.7, 1), s * rnd.uniform(.6, 1)); o.rotation_euler = [rnd.uniform(0, 6) for _ in range(3)]

# ---------------------------------------------------------------- scene
def studio(floor, wall=None, sun=3.2, sky=.9, angle=(52, 0, -38), soft=9, horizon=None, sunc=(1, .95, .86), skyc=None, z=0, size=400):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    n = w.node_tree.nodes; bg = n['Background']; bg.inputs[0].default_value = lin(skyc or '#DDE6F5'); bg.inputs[1].default_value = sky
    if wall:   # camera sees the wall colour, light sees the sky
        l = w.node_tree.links; lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMixShader'); b2 = n.new('ShaderNodeBackground'); b2.inputs[0].default_value = lin(wall); b2.inputs[1].default_value = 1
        l.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); l.new(bg.outputs[0], mx.inputs[1]); l.new(b2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], n['World Output'].inputs[0])
    if floor:
        mesh([(-size, -size, z), (size, -size, z), (size, size, z), (-size, size, z)], [(0, 1, 2, 3)], floor if not isinstance(floor, str) else mat(floor, .85))
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = sun; L.angle = math.radians(soft); L.color = sunc
    o = link(bpy.data.objects.new('sun', L)); o.rotation_euler = [math.radians(a) for a in angle]
    return o

def area(loc, target, size, power, color=(1, 1, 1)):
    L = bpy.data.lights.new('a', 'AREA'); L.size = size; L.energy = power; L.color = color; o = link(bpy.data.objects.new('a', L)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def camera(loc, target, lens=70, ortho=None, fstop=None, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); o = link(bpy.data.objects.new('c', c)); o.location = loc; c.lens = lens; c.clip_end = 2000; c.shift_x, c.shift_y = shift
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = (Vector(target) - Vector(loc)).length; c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o; return o

def render(path, w, h, samples=48, alpha=False, exposure=0.):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.caustics_reflective = c.caustics_refractive = False
    s.render.use_persistent_data = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = exposure
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.render.film_transparent = alpha
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'; s.render.filepath = path
    bpy.ops.render.render(write_still=True)
