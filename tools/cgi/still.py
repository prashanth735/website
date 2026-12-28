"""The materials plant, for the industries page.  python still.py OUT.exr WIDTH HEIGHT SAMPLES"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from campus import *
if __name__ == '__main__':
    a = sys.argv; clear(); w = build(2600); dusk(); traffic(w, 3); pos, look, lens = (tuple(float(v) for v in x.split(',')) if ',' in x else float(x) for x in (a[5:8] if len(a) > 5 else ('-196,-112,17', '-112,-20,13', '30')))
    cam(pos, look, lens); setup(int(a[2]), int(a[3]), int(a[4])); shoot(a[1], SUN_DIR)
