"""The film and the scenario shots.  python film.py hero|clear|jam|site OUT_DIR WIDTH HEIGHT SAMPLES FRAMES [only,these,frames]"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from campus import *

def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
def track(keys, u):
    """Smooth curve through (u, values) with no stops: the camera keeps moving until it settles at the end."""
    K = [k[0] for k in keys]; V = [[c for part in k[1:] for c in (part if isinstance(part, tuple) else (part,))] for k in keys]; n = len(K); i = max(0, min(n - 2, sum(u >= k for k in K) - 1)); h = K[i + 1] - K[i]; t = (u - K[i]) / h
    def m(j, d):
        if j == 0: return (V[1][d] - V[0][d]) / (K[1] - K[0]) * .55
        if j == n - 1: return (V[j][d] - V[j - 1][d]) / (K[j] - K[j - 1]) * .25
        a, b = (V[j][d] - V[j - 1][d]) / (K[j] - K[j - 1]), (V[j + 1][d] - V[j][d]) / (K[j + 1] - K[j]); return 0 if a * b <= 0 else 2 * a * b / (a + b) if d == 2 else (a + b) / 2
    return [(2 * t ** 3 - 3 * t * t + 1) * V[i][d] + (t ** 3 - 2 * t * t + t) * h * m(i, d) + (-2 * t ** 3 + 3 * t * t) * V[i + 1][d] + (t ** 3 - t * t) * h * m(i + 1, d) for d in range(len(V[0]))]

HERO_CAM = [(0, (-372, -226, 104), (150, 12, 2), 31.), (.24, (-236, -172, 74), (96, 4, 2), 31.), (.45, (-78, -92, 28), (66, 4, 3), 32.), (.6, (22, -43, 8.5), (76, -8, 3), 33.), (.74, (82, -35, 5.6), (120, -10, 2.8), 34.), (.87, (150, -44, 14), (214, -10, 3), 33.), (1, (226, -84, 44), (560, 26, 0), 31.)]
HERO_TRUCK = [(0, 64.), (.47, 64.), (.6, 78.), (.74, 122.), (.87, 186.), (1, 268.)]

def main(shot, out, W, H, spp, N, only=None):
    os.makedirs(out, exist_ok=True); clear(); w = build(3600 if shot != 'site' else 2600); dusk(); H_ = proto('hero', lambda: rig('paint_o', 'box', 'trailer')); truck = put(H_, (64, -11.5, .06)); C = None
    jam = shot == 'jam'; tr = traffic(w, 3)
    lead = [spot((0, 0, 0), (1, 0, 0), 5200, 42, (1, .92, .78), .05, .9) for _ in range(2)]
    if shot != 'hero':   # keep the subject's lane clear of other vehicles
        keep = []
        for q in tr:
            o, c, s, v, off = q; p, _ = follow(c, min(s, 2 * (len(c) - 3)), off)
            if c is w['main'] and off < 0: bpy.data.objects.remove(o); continue
            keep.append(q)
        tr = keep
    extra = []
    if shot in ('clear', 'jam'):
        r = random.Random(8); V = w['RG'] + w['CR'] * 2
        for off in (-5.4, -2.2):
            d = 676 if jam else 742
            while d < 1500: extra.append((put(r.choice(V), (0, 0, 0)), d, off)); d += r.uniform(17.5, 19.5) if jam else r.uniform(52, 90)
        if jam:
            hz = proto('hz', lambda: [box(.12, .5, .2, (0, s * .9, 1.1), M('red'), None, 0) for s in (-1, 1)] + [box(.12, .3, .16, (0, s * 1.2, 1.35), M('amber'), None, 0) for s in (-1, 1)])
            for o, d, off in extra: q = put(hz, (0, 0, 0)); q.parent = o; q.location = (-15.2 if o.instance_collection in w['RG'] else -2.25, 0, 0)
            vms = group(None, (*follow(w['main'], 640, 9.5)[0][:2], 0)); box(.4, 9, 2.6, (0, -9.5, 7.6), M('dark'), vms, .1); [box(.4, .4, 9, (0, s, 4.5), M('steel'), vms, .03) for s in (-19, 0)]; box(.4, 19, .5, (0, -9.5, 9.1), M('steel'), vms, 0); merged([(.06, .9, .16, -.24, -13 + i * 1.15, 7.2 + (i % 2) * .7) for i in range(7)], M('amber'), 0, vms)
    if shot in ('clear', 'jam'):   # nothing may stand between the camera and the exit, where the decision is made
        eye = Vector((264, -77, 38)); road = [follow(w['main'], d, -5)[0] for d in range(500, 640, 6)] + [follow(w['ramp'], d, 0)[0] for d in range(0, 60, 6)]
        for o in [o for o in bpy.data.objects if o.instance_collection and o.instance_collection.name.startswith('tree')]:
            c = o.location + Vector((0, 0, 6)); near = lambda q: (lambda a, b: (c - (a + (b - a) * max(0, min(1, (c - a).dot(b - a) / (b - a).length_squared)))).length)(eye, Vector((q.x, q.y, 2)))
            if min(near(q) for q in road) < 8.5: bpy.data.objects.remove(o)
    if shot == 'site':
        box(120, 90, .1, (1190, 84, .02), M('concrete'), None, 0); merged([(.12, 3.0, 2.2, 1146, 44 + i * 3.1, 1.1) for i in range(5)] + [(.12, 3, 2.2, 1146, 74 + i * 3.1, 1.1) for i in range(14)] + [(3, .12, 2.2, 1147.6 + i * 3.1, 42.4, 1.1) for i in range(20)], M('clad_d')); road([(1080, -34), (1106, 0), (1120, 40), (1140, 62), (1176, 66)], 9, 2, .09)
        gate = group(None, (1147, 59, 1.1)); box(.2, 11.5, .16, (0, 6, 0), M('orange'), gate, .02); merged([(.21, 1.1, .165, 0, 1.2 + i * 2.3, 0) for i in range(5)], M('line'), 0, gate); box(.5, .5, 1.3, (0, 0, -.4), M('yellow'), gate, .05); box(3, 2.4, 2.7, (1151, 55, 1.4), M('clad'), None, .06); box(3.05, 1.4, .9, (1151, 55, 1.9), M('warm'), None, 0)
        cyl(.09, 3.2, (1145.6, 71.8, 1.6), M('steel')); box(.4, .5, 1.1, (1145.4, 71.8, 3.5), M('dark'), None, .05); cyl(.16, .1, (1145.18, 71.8, 3.8), M('red'), None, 'X')
        for x, y, a in ((1150, 62, 3.1), (1153, 70, 2.4), (1170, 58, 1), (1196, 76, 0)): put(proto('pe1', lambda: person(pose=1)), (x, y, .1), a)
        [put(proto(k, lambda k=k: pallet_real(3, k, 3)), (1160 + i * 1.7, 50 + (i % 3) * 1.4, .1), .1 * i) for i, k in enumerate(('wrap', 'crate', 'bags', 'wrap', 'bags', 'crate', 'wrap'))]
        for x, y in ((1165, 78), (1185, 50), (1204, 60)): put(proto('lamp', lambda: lamp_post(13)), (x, y, 0)); spot((x, y, 13), (x, y, 0), 7000, 120)
        put(w['MX'], (1186, 70, .1), .3); load = group(None, (1196, 84, 20)); box(5, 2, 1.2, (0, 0, 0), M('orange'), load, .02); [tube((s * 2.2, 0, .6), (0, 0, 5), .04, M('dark'), load) for s in (-1, 1)]; tube((0, 0, 5), (0, 0, 50), .05, M('dark'), load)
    setup(W, H, spp); bpy.context.scene.cycles.adaptive_threshold = .055
    for i in (only or range(N)):
        p = f'{out}/{i:04d}.exr'
        if os.path.exists(p): continue
        t0 = time.time(); u = i / (N - 1); drive(tr, u * (11 if shot == 'hero' else 3.4))
        w['g1'][1](8 - 14 * ease(u * 1.3), 6 + 8 * math.sin(math.pi * min(1, u * 1.2)) if shot == 'hero' else 9); w['g2'][1](-8 + 12 * ease(u), 12)
        if shot == 'hero':
            x = track([(a, (b, 0., 0.)) for a, b in HERO_TRUCK], u)[0]; q, a = follow(w['main'], x + 240, 0); truck.location = (q.x, q.y - 3.4, .07); truck.rotation_euler = (0, 0, a); c = track(HERO_CAM, u); C = cam(c[:3], c[3:6], c[6], C)
        elif shot in ('clear', 'jam'):
            for o, d, off in extra: q, a = follow(w['main'], d + (0 if jam else 19 * 3.4 * u), off); o.location = (q.x, q.y, .1); o.rotation_euler = (0, 0, a)
            if jam and u > .30: d = 6 + 98 * ease((u - .3) / .95) ** 1.0; q, a = follow(w['ramp'], d, 0)
            else: q, a = follow(w['main'], (520 + 62 * u / .30 if jam else 545 + 128 * u), -5.0)
            if jam and .2 < u <= .30: pass
            truck.location = (q.x, q.y, .1); truck.rotation_euler = (0, 0, a); e = ease(u); C = cam((262 + 10 * e, -78 + 4 * e, 40 - 2 * e), (398 + 14 * e, -6 - 6 * e, 0), 34, C)
        else:
            rd = path([(1080, -34), (1106, 0), (1120, 40), (1140, 62), (1176, 66)], 2.); q, a = follow(rd, 74 + 28 * (1 - (1 - min(1, u * 1.15)) ** 2.4), 0); truck.location = (q.x, q.y, .12); truck.rotation_euler = (0, 0, a); load.location = (1196 + 5 * math.sin(u * 1.6), 84, 21 + 7 * ease(u)); e = ease(u); C = cam((1086 + 5 * e, 22 + 5 * e, 12 - 1.6 * e), (1158, 66, 6.4), 31, C)
        m = truck.matrix_world if False else Matrix.Translation(truck.location) @ Matrix.Rotation(truck.rotation_euler.z, 4, 'Z')
        for L, y in zip(lead, (-.92, .92)): a_, b_ = m @ Vector((1.6, y, .85)), m @ Vector((22, y * 1.7, 0)); L.location = a_; L.rotation_euler = (b_ - a_).to_track_quat('-Z', 'Y').to_euler()
        shoot(p, SUN_DIR); print(shot, i, round(time.time() - t0, 1), flush=True)
if __name__ == '__main__':
    a = sys.argv; main(a[1], a[2], int(a[3]), int(a[4]), int(a[5]), int(a[6]), [int(x) for x in a[7].split(',')] if len(a) > 7 else None)
