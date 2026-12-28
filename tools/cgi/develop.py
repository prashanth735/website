"""Film lab. Reads the renderer's HDR frames with depth and applies haze, bloom, tone curve and grade.
python develop.py IN.exr|FOLDER OUT.png|FOLDER [exposure] [haze_metres]"""
import sys, os, json, cv2, numpy as np, OpenEXR
def load(p):
    f = OpenEXR.File(p, separate_channels=True); c = {k: v for q in f.parts for k, v in q.channels.items()}; g = lambda e: next(np.asarray(v.pixels, np.float32) for k, v in c.items() if k.endswith(e) and 'Noisy' not in k)
    z = next((np.asarray(v.pixels, np.float32) for k, v in c.items() if 'Depth' in k), None); a = next((np.asarray(v.pixels, np.float32) for k, v in c.items() if k.endswith('Combined.A')), None)
    return np.dstack([g('Combined.R'), g('Combined.G'), g('Combined.B')]), z, a
def develop(im, z, ev=1., haze=900., sun=None, glow=.13, warm=1.):
    h, w = im.shape[:2]; im = np.maximum(im * ev, 0)
    if z is not None and haze:
        d = np.minimum(z, 6000.); f = 1 - np.exp(-np.maximum(d - 60, 0) / haze); f = np.where(z > 8000, .0, f)[..., None] * .86
        # haze is warm around the sun and blue away from it
        sx, sy = sun or (.5, .3); yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx / w - sx) * w / h, (yy / h - sy) * .8); k = np.exp(-r / .55)[..., None]; hue = np.array((.17, .235, .315), np.float32) * (1 - k) + np.array((1.0, .56, .32), np.float32) * k
        im = im * (1 - f) + hue * f
    s = cv2.resize(np.minimum(im, 14), (w // 4, h // 4), interpolation=cv2.INTER_AREA); b = np.maximum(s - .9, 0); g = sum(cv2.GaussianBlur(b, (0, 0), k * w / 1600) * q for k, q in ((3, .5), (10, .3), (34, .2)))
    im = im + cv2.resize(g, (w, h), interpolation=cv2.INTER_LINEAR) * glow * 3
    q = im.mean(-1, keepdims=True); k = np.clip((im.max(-1, keepdims=True) - 1.6) / 5, 0, 1); im = im * (1 - k * .75) + np.maximum(q, im.max(-1, keepdims=True) * .8) * np.array([1.0, .93, .8], np.float32) * k * .75   # hot light turns white, not yellow
    a, b_, c, d_, e = 2.51, .03, 2.43, .59, .14; x = im * .72; im = np.clip((x * (a * x + b_)) / (x * (c * x + d_) + e), 0, 1); im = np.power(im, 1 / 2.2)
    L = im.mean(-1, keepdims=True); im = im + (np.array([.975, 1.0, 1.03]) - 1) * (1 - L) ** 2 * 1.2 + (np.array([1.04, 1.0, .94]) - 1) * L * warm
    im = np.clip(L + (im - L) * 1.06, 0, 1); yy, xx = np.mgrid[0:h, 0:w]; v = 1 - .2 * (((xx / w - .5) ** 2 + (yy / h - .5) ** 2) / .5) ** 1.4; return (np.clip(im * v[..., None], 0, 1) * 255 + .5).astype(np.uint8)
if __name__ == '__main__':
    s, t = sys.argv[1:3]; ev = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; hz = float(sys.argv[4]) if len(sys.argv) > 4 else 900.
    J = [(f'{s}/{f}', f'{t}/{f[:-4]}.png') for f in sorted(os.listdir(s)) if f.endswith('.exr')] if os.path.isdir(s) else [(s, t)]
    if os.path.isdir(s): os.makedirs(t, exist_ok=True)
    for a, b in J:
        if os.path.exists(b) and os.path.isdir(s): continue
        j = a[:-4] + '.json'; im, z, _ = load(a); cv2.imwrite(b, develop(im, z, ev, hz, json.load(open(j)) if os.path.exists(j) else None)[..., ::-1])
