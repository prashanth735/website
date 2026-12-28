"""Cleans the supplied pictures: removes painted-on network lines, pins and invented badges, and crops the spare parts.
python retouch.py SUPPLIED_PNG_DIR OUT_DIR"""
import sys, glob, cv2, numpy as np
src, out = sys.argv[1:3]
def load(n): return cv2.imread(glob.glob(f'{src}/**/{n}.png', recursive=True)[0])
def cyan(im, lo=(80, 70, 95), hi=(112, 255, 255)): return cv2.inRange(cv2.cvtColor(im, cv2.COLOR_BGR2HSV), lo, hi)
def area(im, *polys):
    m = np.zeros(im.shape[:2], np.uint8); s = np.array([im.shape[1], im.shape[0]]); [cv2.fillPoly(m, [(np.array(p) * s).astype(int)], 255) for p in polys]; return m
def paint(im, m, grow=5, r=6): return cv2.inpaint(im, cv2.dilate(m, np.ones((grow, grow), np.uint8)), r, cv2.INPAINT_TELEA)
def neutral(im, m, keep=.12, dim=.62):
    """Turns a glowing line into an ordinary reflection: same place, no colour."""
    g = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR).astype(np.float32); a = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5), np.uint8)), (0, 0), 2)[..., None] / 255.
    return (im * (1 - a) + (g * (1 - keep) + im * keep) * dim * a).clip(0, 255).astype(np.uint8)
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

im = load('connected-factory-and-distribution-network')
m = np.zeros(im.shape[:2], np.uint8); at = lambda pts: np.array([(x + 132, y) for x, y in pts])
for pts, w in (([(872, 107), (913, 116), (960, 133), (1021, 157), (1055, 181), (1110, 220)], 7), ([(906, 306), (921, 278), (936, 252), (952, 228), (970, 203), (995, 179), (1021, 157), (1052, 133), (1085, 115), (1120, 101), (1159, 92), (1215, 80), (1284, 74)], 8), ([(1165, 95), (1205, 103), (1250, 119)], 6)): cv2.polylines(m, [at(pts)], False, 255, w)
for x, y in ((913, 116), (1021, 157), (1159, 92), (936, 252), (908, 303)): cv2.circle(m, (x + 132, y), 11, 255, -1)
im = cv2.inpaint(im, m, 7, cv2.INPAINT_TELEA)
im = neutral(im, cyan(im) & area(im, [(.5, .33), (1, .3), (1, 1), (.76, 1), (.6, .68), (.5, .68)], [(.46, .48), (.6, .40), (.605, .6), (.52, .7), (.42, .7)]), dim=.7); cv2.imwrite(f'{out}/campus.png', im)

im = load('logistics-route-network-aerial'); water = area(im, box(.79, .4, .96, .49)); pins = area(im, box(.905, .755, .932, .805), box(.718, .515, .735, .56))
over = lambda im, d: cv2.inRange(cv2.cvtColor(cv2.subtract(im, cv2.medianBlur(im, 41)), cv2.COLOR_BGR2GRAY), d, 255)   # only lines, never whole surfaces
im = paint(im, (over(im, 9) & cyan(im, (78, 60, 60)) & water) | pins, 5, 7); im = neutral(im, over(im, 14) & cyan(im, (78, 90, 90)) & area(im, box(.1, .24, .78, .86), box(.78, .55, 1, .86)), dim=.75); im = neutral(im, area(im, box(.905, .76, .932, .8)), dim=.8); cv2.imwrite(f'{out}/aerial.png', im)

im = load('port-and-container-operations'); im = neutral(im, cyan(im) & area(im, [(0, .62), (1, .62), (1, 1), (0, 1)]), dim=.6); im = paint(im, area(im, box(.303, .665, .315, .69)), 3, 4); cv2.imwrite(f'{out}/port.png', im)
im = load('industrial-automation-factory'); im = neutral(im, cyan(im) & area(im, [(.55, .78), (.9, .6), (.9, 1), (.55, 1)], box(.4, .72, .62, .82)), dim=.7); cv2.imwrite(f'{out}/factory.png', im)
im = load('operations-control-room'); vest = area(im, [(.1465, .5558), (.1687, .5558), (.1902, .5037), (.1712, .5005)]); im = cv2.inpaint(im, cv2.dilate(vest & cv2.inRange(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 0, 105), np.ones((9, 9), np.uint8)) & vest, 5, cv2.INPAINT_TELEA); cv2.imwrite(f'{out}/control.png', im)
im = load('industrial-spare-parts-detail'); cv2.imwrite(f'{out}/spares.png', im[60:860, 0:668])
