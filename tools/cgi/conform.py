"""Builds the final film frames: extra in-betweens where the camera only drifts from above, real frames near the ground.
python conform.py FRAMES_DIR OUT_DIR   Writes OUT_DIR/*.png and the time table in src/data/film-route.json"""
import sys, os, glob, json, shutil, re, cv2
from between import flows, mid
src, out = sys.argv[1:3]; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); have = {int(re.search(r'(\d+)\.png', f)[1]): f for f in glob.glob(src + '/*.png')}; K = sorted(have); last = K[-1]; n = 0; at = {}
for p, q in zip(K, K[1:]):
    a, b = cv2.imread(have[p]), cv2.imread(have[q]); each = 5 if p < 18 else 2 if p < 56 or p >= 122 else 1; k = each * (q - p) if q <= 57 or p >= 122 else 1
    at[p] = n; cv2.imwrite(f'{out}/{n:04d}.png', a); n += 1
    if k > 1:
        f, r = flows(a, b)
        for j in range(1, k): cv2.imwrite(f'{out}/{n:04d}.png', mid(a, b, f, r, j / k)); n += 1
at[last] = n; cv2.imwrite(f'{out}/{n:04d}.png', b); T = []
for i in range(last + 1):   # frames that were never rendered sit between their neighbours
    if i in at: T.append(at[i]); continue
    p = max(k for k in K if k < i); q = min(k for k in K if k > i); T.append(at[p] + (at[q] - at[p]) * (i - p) / (q - p))
j = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/data/film-route.json'); d = json.load(open(j)); d['time'] = [round(t / n, 4) for t in T]; json.dump(d, open(j, 'w')); print(n + 1, 'frames')
