"""Adds in-between frames with dense optical flow.  python between.py FRAMES_DIR OUT_DIR FACTOR
Each new frame is pulled from both neighbours; where the two disagree, the one whose motion is self-consistent wins."""
import sys, os, glob, cv2, numpy as np
def flows(a, b):
    g = [cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b)]; d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); d.setPatchSize(12); d.setPatchStride(4); d.setGradientDescentIterations(40); d.setVariationalRefinementIterations(8)
    return d.calc(g[0], g[1], None), d.calc(g[1], g[0], None)
def warp(im, gx, gy): return cv2.remap(im, gx, gy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def mid(a, b, f, r, t):
    h, w = a.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    # flow seen from the new frame: look it up where the pixel would have come from, twice, so moving edges settle
    fa, fb = f * t, r * (1 - t)
    for _ in range(3): fa = t * cv2.remap(f, X - fa[..., 0], Y - fa[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); fb = (1 - t) * cv2.remap(r, X - fb[..., 0], Y - fb[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    A, B = warp(a, X - fa[..., 0], Y - fa[..., 1]).astype(np.float32), warp(b, X - fb[..., 0], Y - fb[..., 1]).astype(np.float32)
    def err(f1, f2, s): q = cv2.remap(f2, X + s[..., 0], Y + s[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(99, 99)); return np.linalg.norm(f1 + q, axis=2)
    ea = cv2.remap(err(f, r, f), X - fa[..., 0], Y - fa[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=99); eb = cv2.remap(err(r, f, r), X - fb[..., 0], Y - fb[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=99)
    wa, wb = (1 - t) * np.exp(-ea / 1.5) + 1e-4, t * np.exp(-eb / 1.5) + 1e-4; k = cv2.GaussianBlur((wa / (wa + wb)).astype(np.float32), (0, 0), 1.2)[..., None]
    return (A * k + B * (1 - k)).clip(0, 255).astype(np.uint8)
if __name__ == '__main__':
    src, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(out, exist_ok=True); F = sorted(glob.glob(src + '/*.png')); i = 0
    for p, q in zip(F, F[1:]):
        a, b = cv2.imread(p), cv2.imread(q); cv2.imwrite(f'{out}/{i:04d}.png', a); i += 1; f, r = flows(a, b)
        for k in range(1, n): cv2.imwrite(f'{out}/{i:04d}.png', mid(a, b, f, r, k / n)); i += 1
    cv2.imwrite(f'{out}/{i:04d}.png', b)
