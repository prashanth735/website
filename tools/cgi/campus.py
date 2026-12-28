"""The Genstratum campus: plant, halls, dock warehouse, container yard, crane, highway, destination. Dusk."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from world import *
SUN_AZ = 14

def hall(x0, x1, y0, y1, h, wall='clad', roof='roof', skylights=True, lit=True, band=None):
    cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    box(w, d, h, (cx, cy, h / 2), M(wall), None, .08); box(w + .6, d + .6, .5, (cx, cy, h + .1), M('clad_d'), None, .06); box(w - 1.4, d - 1.4, .1, (cx, cy, h + .34), M(roof), None, 0)
    corrugated(w - .4, h - 3, int(w * 1.2), .07, M(wall), None, (cx, y0 - .02, 2.6)); corrugated(d - .4, h - 3, int(d * 1.2), .07, M(wall), None, (x0 - .02, cy, 2.6), (0, 0, -math.pi / 2)); corrugated(d - .4, h - 3, int(d * 1.2), .07, M(wall), None, (x1 + .02, cy, 2.6), (0, 0, math.pi / 2))
    if band: box(w + .1, .1, 1.1, (cx, y0 - .1, h - 1.6), M(band), None, 0)
    if skylights:
        r = random.Random(int(x0)); merged([(2.2, d * .32, .35, x0 + 8 + i * 11, cy + s * d * .22, h + .5) for i in range(int((w - 12) / 11)) for s in (-1, 1)], M('warm_lo' if lit else 'glass')); merged([(r.uniform(2, 4), r.uniform(1.6, 2.6), r.uniform(1.2, 2.2), r.uniform(x0 + 6, x1 - 6), cy + r.uniform(-3, 3), h + 1.2) for _ in range(int(w / 16))], M('galv'))
def docks(x0, x1, y, z=1.2, pitch=5.2, seed=1):
    r = random.Random(seed); n = int((x1 - x0) / pitch); out = []
    for i in range(n):
        x = x0 + pitch * (i + .5); lit = r.random() < .72; out.append((x, lit))
        box(3.0, .1, 3.2, (x, y - .16, z + 1.6), M('warm' if lit else 'clad_d'), None, 0); merged([(.42, .7, 3.5, x + s * 1.75, y - .4, z + 1.6) for s in (-1, 1)] + [(3.9, .7, .45, x, y - .4, z + 3.5)], M('dark')); merged([(.3, .35, .8, x + s * 1.2, y - .3, z - .5) for s in (-1, 1)], M('yellow'))
    box(x1 - x0, 1.9, .16, ((x0 + x1) / 2, y - 1.0, z + 4.4), M('clad_d'), None, .02); merged([(.5, .16, .08, x, y - 1.7, z + 4.28) for x, _ in out], M('lamp')); return out
def silos(x, y, nx, ny, r=3.6, h=19, legs=7):
    def one():
        lathe([(.4, legs - 3.4), (r, legs), (r, legs + h), (r - .4, legs + h + .5), (.6, legs + h + 1.4), (0, legs + h + 1.42)], M('silo'), None, 56, 'Z'); [lathe([(r, legs + k), (r + .07, legs + k + .03), (r + .07, legs + k + .2), (r, legs + k + .23)], M('galv'), None, 56, 'Z') for k in [i * 2.35 + .3 for i in range(8)]]
        for i in range(6): a = i * math.pi / 3; box(.32, .32, legs + .6, (math.cos(a) * r * .92, math.sin(a) * r * .92, (legs + .6) / 2), M('steel'), None, .02)
        for k in range(3): lathe([(r + .5, legs + h + .3 + k * .45), (r + .54, legs + h + .3 + k * .45), (r + .54, legs + h + .35 + k * .45), (r + .5, legs + h + .35 + k * .45)], M('yellow'), None, 48, 'Z')
        lathe([(r, legs + h + .1), (r + .6, legs + h + .1), (r + .6, legs + h + .2), (r, legs + h + .2)], M('steel'), None, 48, 'Z'); [tube((-.25, -r - .2, legs + k * .9), (.25, -r - .2, legs + k * .9), .02, M('galv')) for k in range(int(h / .9))]; [tube((s * .25, -r - .2, 0), (s * .25, -r - .2, legs + h + 1), .03, M('galv')) for s in (-1, 1)]
    c = proto('silo', one)
    for i in range(nx):
        for j in range(ny): put(c, (x + i * (2 * r + .7), y + j * (2 * r + .7), 0))
def conveyor(a, b, w=2.2):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; g = group(None, a); g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(d)
    box(L, w, .3, (L / 2, 0, 0), M('steel'), g, 0); box(L, w - .1, 1.5, (L / 2, 0, 1.0), M('clad_d'), g, .1); n = int(L / 2.4)
    for s in (-1, 1): [tube((i * L / n, s * w / 2, -1.0), ((i + 1) * L / n, s * w / 2, -.1), .05, M('steel'), g) for i in range(n)]; tube((0, s * w / 2, -1.0), (L, s * w / 2, -1.0), .07, M('steel'), g)
    for k in (.3, .62, .9): p = a.lerp(b, k); [tube((p.x, p.y + s * 1.4, 0), (p.x, p.y + s * .7, p.z - 1), .12, M('steel')) for s in (-1, 1)]
def tower(x, y, w, d, h, levels):
    merged([(.45, .45, h, x + sx * w / 2, y + sy * d / 2, h / 2) for sx in (-1, 1) for sy in (-1, 1)] + [(w + .8, d + .8, .3, x, y, h * (i + 1) / levels) for i in range(levels)], M('steel')); r = random.Random(int(x))
    for i in range(levels):
        z = h * i / levels; H = h / levels
        if r.random() < .6 or i == levels - 1: box(w * .82, d * .82, H * .72, (x, y, z + H * .42), M('clad' if i % 2 else 'clad_d'), None, .05); box(w * .5, .06, H * .22, (x, y - d * .41 - .03, z + H * .5), M('warm'), None, 0)
        else: cyl(min(w, d) * .3, H * .75, (x, y, z + H * .42), M('galv'), None, bevel=.3)
        merged([(w + .8, .05, .05, x, y - d / 2 - .4, z + H + k) for k in (.6, 1.1)], M('yellow'))
def stack_chimney(x, y, h=52, r=1.7):
    lathe([(r * 1.35, 0), (r, h), (r * .86, h), (r * .86, h - 1), (0, h - 1)], M('concrete'), None, 40, 'Z', (x, y, 0)); [lathe([(r + .32, z), (r + .36, z), (r + .36, z + .14), (r + .32, z + .14)], M('steel'), None, 32, 'Z', (x, y, 0)) for z in (h * .5, h * .78, h - 2)]
    for z in (h * .5, h - 1.4): [box(.3, .3, .3, (x + math.cos(a) * (r + .5), y + math.sin(a) * (r + .5), z), M('red'), None, .05) for a in (0, 2.1, 4.2)]
def gantry(x, y, span=30, h=17):
    """Rail-mounted gantry crane. Returns the parts that move."""
    g = group(None, (x, y, 0)); c, d = M('crane'), M('dark')
    for s in (-1, 1):
        for e in (-1, 1): box(.75, .85, h, (e * 5, s * span / 2, h / 2), c, g, .06); box(2.4, 1.1, .9, (e * 5, s * span / 2, .5), d, g, .1)
        box(10.6, .8, .8, (0, s * span / 2, 2.6), c, g, .05); box(10.6, .8, .9, (0, s * span / 2, h - .4), c, g, .05); tube((-5, s * span / 2, 3), (5, s * span / 2, h - 1), .16, c, g)
        for k in range(16): tube((5.6, s * span / 2 - .3, 1 + k), (5.6, s * span / 2 + .3, 1 + k), .03, d, g)
    for e in (-1, 1): box(1.0, span + 13, 1.7, (e * 3.2, 0, h + 1), c, g, .06); merged([(.06, span + 13, .06, e * 3.9, 0, h + 2.4 + k * .5) for k in (0, 1)], M('yellow'), 0, g)
    merged([(7.4, .7, 1.3, 0, s * (span / 2 + 6), h + 1) for s in (-1, 1)], c, 0, g); [box(.7, .7, .15, (e * 3.2, s * span * .3, h + .05), M('lamp'), g, 0) for e in (-1, 1) for s in (-1, 1)]
    t = group(g); box(7.6, 3.4, 1.1, (0, 0, h + 2.2), d, t, .1); box(3, 2.4, 1.8, (0, .3, h + 3.4), M('clad'), t, .1); box(1.9, 1.9, 2.1, (2.2, 2.8, h - 1.2), M('paint_w'), t, .08); box(1.95, 1.5, 1.0, (2.2, 3.05, h - 1.1), M('glass'), t, .05)
    sp = group(t); box(12.2, .5, .4, (0, 0, .3), M('yellow'), sp, .04); [box(.35, 2.4, .35, (e * 6, 0, .2), M('yellow'), sp, .03) for e in (-1, 1)]; cab = [cyl(.05, 1, (e * 2.4, s * .9, 0), d, t, seg=8, bevel=0) for e in (-1, 1) for s in (-1, 1)]; ld = real_container(12.19, 'orange', (0, 0, -2.5)); ld.parent = sp
    def pose(ty, z):
        t.location.y = ty; sp.location.z = z
        for q in cab: q.scale.z = h + 1.6 - z; q.location.z = (h + 1.6 + z) / 2 + .2
    pose(0, 9); return g, pose
def boxes(x, y, nx, ny, hmax, seed=1, along=True):
    r = random.Random(seed); cols = ['paint_b', 'orange', 'rust', 'trailer', 'paint_k', 'crane', 'clad']; P = {c: proto('cn_' + c, lambda c=c: real_container(12.19, c, (0, 0, 0))) for c in cols}
    for i in range(nx):
        for j in range(ny): [put(P[r.choice(cols)], (x + i * 12.8, y + j * 2.65, k * 2.6), math.pi if r.random() < .5 else 0) for k in range(r.randint(max(1, hmax - 2), hmax))]

def terrain():
    """Rolling ground beyond a flat site, with hills on the horizon."""
    n, S = 170, 3400.; v, f = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, w = i / n * 2 - 1, j / n * 2 - 1; x, y = math.copysign(abs(u) ** 1.8, u) * S + 500, math.copysign(abs(w) ** 1.8, w) * S; d = max(0, abs(y) - 230) if -320 < x < 1500 else max(0, math.hypot(max(0, -320 - x, x - 1500), y) - 60)
            z = -.12 + min(1, d / 420) ** 2 * (26 * (noise.noise(Vector((x, y, 0)) * .0021) + .35) + 9 * noise.noise(Vector((x, y, 9)) * .008)) + max(0, (d - 700) / 900) ** 1.4 * max(8, 38 + 95 * noise.noise(Vector((x, y, 3)) * .0011)); v.append((x, y, z if d > 0 else -.12))
    for j in range(n):
        for i in range(n): k = j * (n + 1) + i; f.append((k, k + 1, k + n + 2, k + n + 1))
    o = mesh(v, f, M('grass')); return o
def ground_z(x, y): return None

def build(trees=1400):
    terrain(); T = [proto(f'tree{i}', lambda i=i: tree(i + 1, 8 + i * 1.6)) for i in range(4)]
    # site
    box(470, 262, .1, (15, -8, .0), M('yard'), None, 0); r = random.Random(4)
    hall(-20, 136, 28, 96, 13.5, 'clad', band='orange'); dk = docks(-14, 130, 28)
    hall(-196, -46, 40, 108, 16, 'clad_d'); hall(-196, -130, 14, 40, 9, 'clad'); 
    box(34, 13, 13, (-88, 33, 6.5), M('glass'), None, .1); merged([(34.3, 13.3, .35, -88, 33, 4.3 * i) for i in (1, 2, 3)], M('clad_d')); merged([(1.7, .05, 3, -104 + i * 2.05, 26.5, 2.1 + 4.3 * j) for i in range(16) for j in range(3) if r.random() < .55], M('warm')); merged([(.05, 1.6, 3, -70.95, 28 + i * 2, 2.1 + 4.3 * j) for i in range(6) for j in range(3) if r.random() < .5], M('warm'))
    silos(-190, -52, 5, 2); tower(-140, -48, 13, 11, 34, 6); tower(-120, -30, 9, 9, 24, 4); stack_chimney(-206, -20); stack_chimney(-176, 4, 40, 1.3)
    conveyor((-60, -96, 1.5), (-133, -50, 31)); conveyor((-146, -44, 29), (-160, -46, 28.5)); conveyor((-120, -26, 23), (-150, 26, 11), 1.8)
    for x, y, q, h, c in ((-58, -100, 13, 8.5, 0), (-84, -108, 11, 7, 1), (-110, -110, 9, 6, 2)): lathe([(q * 1.05, 0), (q * .55, h * .5), (q * .12, h * .96), (0, h)], pbr(f'heap{c}', ('#8a8378', '#a58a63', '#6d6c69')[c], .95, var=.4, scale=1.2, bump=1, detail=12), None, 60, 'Z', (x, y, 0))
    merged([(.5, 4, 7, -200 + i * 13, -76, 3.5) for i in range(9)] + [(.5, .5, 7, -200 + i * 13, -74, 3.5) for i in range(9)], M('steel')); [tube((-202, -77.5 + k * .8, 6 + (k % 2) * .9), (-92, -77.5 + k * .8, 6 + (k % 2) * .9), .26, M(('galv', 'silo', 'rust', 'galv', 'yellow')[k])) for k in range(5)]
    # container yard
    boxes(52, -96, 5, 4, 4, 1); boxes(52, -78, 5, 4, 3, 2); boxes(126, -96, 5, 6, 4, 3); g1 = gantry(140, -84, 32); g2 = gantry(176, -84, 32); g2[1](-6, 12)
    # yard markings and lights
    merged([(.14, 17, .02, x + 2.6, 17, .07) for x, _ in dk], M('line')); merged([(260, .16, .02, 80, y, .07) for y in (-2, -24)], M('line')); merged([(3.2, .16, .02, -46 + i * 8, -13, .07) for i in range(33)], M('yellow'))
    merged([(.5, 3.2, .02, 188 + k * 1.1, -7.5 - j * 11, .075) for k in range(7) for j in range(2)], M('line'))
    for i in range(14): box(.22, .22, 1.1, (-24, -30 + i * 1.0, .55), M('yellow'), None, .03) if i in (0, 13) else None
    dk_ = pbr('joint', '#3b3d3f', .8); merged([(.07, 236, .02, x, -8, .056) for x in range(-216, 250, 6)] + [(468, .07, .02, 15, y, .056) for y in range(-134, 120, 6)], dk_)
    sk = pbr('skid', '#4a4b4c', .62)
    for i in range(26):   # tyre marks where trucks swing off the lane into the bays
        x = r.uniform(-10, 170); s = r.choice((-1, 1)); q = path([(x, -9), (x + s * 9, -14 - r.uniform(0, 3)), (x + s * 20, -30), (x + s * 21, -46)] if i % 2 else [(x, -9), (x + s * 8, -4), (x + s * 13, 6), (x + s * 13.4, 14)], 1.5); [ribbon(q, o - .16, o + .16, .058, sk) for o in (-1, 1)]
    merged([(.14, 15, .02, -66 + i * 4, -54, .07) for i in range(24)], M('line')); merged([(2.2, .2, .02, 30 + i * 26, -8, .078) for i in range(6)] + [(.9, .9, .02, 31.6 + i * 26, -8, .078) for i in range(6)], M('line'))
    merged([(1.2, .5, .03, x, -27, .06) for x in range(-40, 180, 20)], M('steel'))
    L = proto('lamp', lambda: lamp_post(13)); [put(L, (x, y, 0)) for x in (-40, -4, 32, 68, 104, 140, 176) for y in (-.6,)]; [put(L, (x, 112, 0)) for x in range(-180, 200, 45)]; [put(L, (x, -118, 0)) for x in range(-40, 230, 40)]
    for x in (-22, 14, 50, 86, 122, 158): spot((x - 18, -1, 13), (x - 18, -12, 0), 5600, 116)
    rect((55, 24, 4.8), (55, 8, 0), 140, 1.2, 5200, (1, .7, .4)); rect((140, -84, 16.5), (140, -84, 0), 8, 22, 3600, (1, .86, .66)); spot((-128, -70, 26), (-140, -50, 6), 16000, 80, (1, .72, .42)); spot((-60, -80, 20), (-60, -98, 2), 9000, 80); spot((-160, 8, 20), (-168, -40, 12), 15000, 90)
    # parked trailers and standing vehicles
    RG = [proto('rg0', lambda: rig('paint_w', 'box', 'trailer')), proto('rg1', lambda: rig('paint_b', 'box', 'trailer')), proto('rg2', lambda: rig('paint_k', 'cont', 'orange')), proto('rg3', lambda: rig('paint_s', 'cont', 'paint_b')), proto('rg4', lambda: rig('paint_w', 'cont', 'rust'))]
    MX = proto('mx', lambda: mixer_real('paint_w', 'trailer')); CR = [proto('car0', lambda: car('paint_k')), proto('car1', lambda: car('paint_s')), proto('car2', lambda: car('paint_w'))]
    for i, (x, lit) in enumerate(dk):
        if i in (3, 4, 7, 10, 11, 14, 18, 21, 24): put(RG[(i * 3) % 5], (x, 11.6, .06), -math.pi / 2)
    for i in range(6): put(MX, (-100 - i * 4.4, -84 + (i % 2) * .4, .06), -math.pi / 2)
    for i in range(21): put(RG[(i * 7 + 2) % 5], (-60 + i * 4, -47.5 + r.uniform(-.5, .5), .06), math.pi / 2) if i not in (3, 4, 9, 12, 17) else None
    for i in range(22): put(CR[i % 3], (-116 + i * 2.9, 18.5, .06), math.pi / 2) if r.random() < .8 else None
    FK = proto('fk', lambda: forklift(.25)); PE = [proto('pe0', person), proto('pe1', lambda: person(pose=1))]; PL = [proto('pl0', lambda: pallet_real(1)), proto('pl1', lambda: pallet_real(2, 'wrap', 4))]
    for x, y, a in ((20, 6, .6), (74, 3, 2.6), (108, 5, -1)): put(FK, (x, y, .06), a); put(PL[0], (x + math.cos(a) * 1.55, y + math.sin(a) * 1.55, .3), a)
    for i in range(16): put(PL[i % 2], (28 + (i % 8) * 1.5, 7 + (i // 8) * 1.5, .06), r.uniform(-.1, .1))
    for x, y, a in ((48, 1, -2), (49.4, 1.4, 2), (24, 3, 0), (90, 2, 1), (180, -3, 3), (-20, -9, .5), (112, 1, 2)): put(PE[int(x) % 2], (x, y, .06), a)
    # gate
    box(5, 3.2, 3.1, (196, -20, 1.55), M('clad'), None, .08); box(5.05, 3.25, 1.1, (196, -20, 1.95), M('warm'), None, 0); box(26, 17, .5, (196, -13, 6.4), M('clad_d'), None, .1); [box(.4, .4, 6.2, (x, y, 3.1), M('steel'), None, .02) for x in (185, 207) for y in (-20.5, -5.5)]; merged([(.4, 14, .06, x, -13, 6.12) for x in (188, 194, 200, 206)], M('lamp')); rect((196, -13, 6), (196, -13, 0), 20, 12, 2600, (1, .85, .65))
    # roads: exit road becomes the highway to the destination; a second highway crosses it
    main = road([(-240, -8), (-60, -8), (60, -8), (200, -8), (330, -4), (470, 22), (640, 40), (840, 14), (1060, -30), (1330, -40), (1700, 0)], 15, 4, .06, median=True); road([(-240, -8), (-60, -8), (60, -8), (188, -8)], 14, 2, .05)
    cross = road([(400, -1300), (420, -700), (452, -300), (470, -90), (486, 40), (520, 260), (600, 640), (760, 1200)], 24, 6, 0.0, median=True)
    for q in cross: pass
    ramp = road([(330, -12), (400, -34), (440, -80), (446, -150)], 7, 1, .07); back = road([(540, 170), (520, 100), (560, 60), (640, 48)], 7, 1, .07); loop = road([(-240, -8), (-320, -30), (-420, -120), (-620, -200), (-1100, -260)], 11, 2, .06)
    lm = proto('lampr', lambda: lamp_post(12, 2)); [put(lm, (*follow(main, d)[0][:2], 0), follow(main, d)[1]) for d in range(470, 1500, 44)]; [put(lm, (*follow(cross, d)[0][:2], 0), follow(cross, d)[1]) for d in range(900, 1900, 46)]
    # neighbours along the highway, and the destination: a lit port town and a tower under construction
    for x0, x1, y0, y1, h in ((250, 330, 60, 120, 11), (350, 430, 70, 150, 12), (560, 660, 90, 170, 12), (690, 800, 80, 150, 10), (540, 640, -140, -50, 12), (680, 800, -150, -60, 11), (860, 960, 70, 150, 11), (860, 980, -170, -80, 12)): hall(x0, x1, y0, y1, h, r.choice(('clad', 'clad_d')), lit=r.random() < .7); merged([(3.2, .1, 3.4, x0 + 6 + i * 6, (y0 if y0 > 0 else y1) + (-.2 if y0 > 0 else .2), 2.4) for i in range(int((x1 - x0) / 6) - 1) if r.random() < .5], M('warm'))
    for i in range(70):
        x, y, w, h = r.uniform(1240, 1900), r.uniform(-420, 420), r.uniform(18, 40), r.uniform(14, 74) * (1.2 - abs(i % 9 - 4) * .08); box(w, w * .8, h, (x, y, h / 2), M(r.choice(('clad_d', 'glass', 'concrete'))), None, 0); merged([(.1, 1.6, 1.7, x - w / 2 - .06, y - w * .4 + 1.6 + a * 3, 2 + b * 3.6) for a in range(int(w * .8 / 3)) for b in range(int(h / 3.6)) if r.random() < .3], M('warm'))
    for x, y, h, a in ((1190, 70, 70, 2.6), (1215, 130, 84, 3.5)):   # tower cranes
        n_ = int(h / 2.2); merged([(.24, .24, h, x + p * .9, y + q * .9, h / 2) for p in (-1, 1) for q in (-1, 1)] + [(2, .12, .12, x, y + q * .9, 2.2 * k) for k in range(n_) for q in (-1, 1)] + [(.12, 2, .12, x + p * .9, y, 2.2 * k) for k in range(n_) for p in (-1, 1)], M('yellow')); [tube((x + (-1) ** k * .9, y + q * .9, 2.2 * k), (x - (-1) ** k * .9, y + q * .9, 2.2 * k + 2.2), .06, M('yellow')) for k in range(n_) for q in (-1, 1)]; g = group(None, (x, y, h), (0, 0, a)); box(56, 1.5, 1.8, (22, 0, 1), M('yellow'), g, 0); box(18, 1.5, 1.2, (-10, 0, 1), M('yellow'), g, 0); box(5, 3, 3, (-17, 0, -.6), M('concrete'), g, 0); box(.8, .8, .8, (49, 0, 2.4), M('red'), g, 0); box(.8, .8, .8, (0, 0, 9), M('red'), g, 0); box(1, 1, 8, (0, 0, 5), M('yellow'), g, 0)
    for k in range(9): box(34, 34, .5, (1222, 98, 4 * k + 4), M('concrete'), None, 0); merged([(.9, .9, 4, 1222 + a * 15, 98 + b * 15, 4 * k + 2) for a in (-1, 0, 1) for b in (-1, 0, 1)], M('concrete')); box(20, .3, 1.2, (1212, 80.9, 4 * k + 2.6), M('warm_lo'), None, 0)
    # planting
    lanes = [(main, 17), (cross, 20), (loop, 11), (ramp, 9), (back, 9)]; pts = [(p.x, p.y, w) for c, w in lanes for p in c[::4]]; hb = [(250, 430, 55, 155), (540, 810, 45, 175), (530, 810, -155, -45), (850, 990, -175, 155), (1180, 1950, -440, 440), (1040, 1280, -24, 160), (425, 640, -62, 12), (-232, 262, -146, 130)]; k = 0
    while k < trees:
        x, y = (r.uniform(-420, 1250), r.gauss(0, 230)) if r.random() < .84 else (r.uniform(-900, 1500), r.uniform(-700, 700))
        if any(a < x < b and c < y < d for a, b, c, d in hb) or any((x - a) ** 2 + (y - b) ** 2 < w * w for a, b, w in pts): continue
        if noise.noise(Vector((x, y, 0)) * .012) < (-.02 if k % 5 else -.4): continue
        put(r.choice(T), (x, y, -.3 if abs(y) < 230 else -.3 + 0), r.uniform(0, 6.3), r.uniform(.7, 1.5)); k += 1
    for i in range(64): put(T[i % 4], (-222 + i * 7.4, 122 + r.uniform(-2, 2), 0), r.uniform(0, 6), r.uniform(.5, .8)) if i % 9 else None
    for i in range(40): put(T[i % 4], (24 + i * 5.4, -34.5 if i < 0 else -112, 0), r.uniform(0, 6), r.uniform(.45, .7))
    return dict(main=main, cross=cross, ramp=ramp, RG=RG, CR=CR, MX=MX, g1=g1, g2=g2, loop=loop)

_e, _a = math.radians(5.5), math.radians(SUN_AZ); SUN_DIR = (math.cos(_e) * math.cos(_a), math.cos(_e) * math.sin(_a), math.sin(_e))
def dusk():
    sky('dusk', 300 + (14 - SUN_AZ), .55, (.98, .95, .97), 1.1); sun(5.5, SUN_AZ, 2.0, (1, .5, .24), 2.2)

def traffic(w, seed=3):
    """Vehicles on the public roads. Returns (object, path, start, speed, lateral offset, direction)."""
    r = random.Random(seed); out = []; V = w['RG'] + w['CR'] * 3 + [w['MX']]
    for c, L, lanes, n in ((w['main'], 1500, (-5.4, -2.2, 2.2, 5.4), 34), (w['cross'], 2300, (-9.4, -5.8, -2.4, 2.4, 5.8, 9.4), 62)):
        for off in lanes:
            d = r.uniform(0, 30)
            for _ in range(n // len(lanes) + 3):
                base = 470 if c is w['main'] else 250; o = put(r.choice(V), (0, 0, 0)); out.append((o, c, base + d, 21 + r.uniform(-1.5, 1.5) if abs(off) < 4 else 18, off)); d += r.uniform(34, 95)
    return out
def drive(tr, t):
    for o, c, s, v, off in tr:
        fwd = off < 0; L = (len(c) - 3) * 2.; d = s + v * t if fwd else s - v * t; d = min(max(d, 2), L); p, a = follow(c, d, off); o.location = (p.x, p.y, .1); o.rotation_euler = (0, 0, a if fwd else a + math.pi)
