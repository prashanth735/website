# The set

Everything rendered on the site comes from here: one campus, one light, one film look. Needs Python 3.13 with `bpy`, `numpy`, `opencv-python` and `OpenEXR`, plus `ffmpeg` and Node. No GPU is required, but a full render takes hours on a small machine.

```bash
python film.py hero  frames/hero  1440 604 12 132     # SHOT OUT WIDTH HEIGHT SAMPLES FRAMES; finished frames are skipped
python film.py jam   frames/jam   960 540 11 40       # also: clear, site
python develop.py frames/hero  dev/hero 1.25 1500     # exposure, haze; turns linear EXR into finished frames
python develop.py frames/jam   dev/jam  1.7  1500
python conform.py dev/hero  final/hero               # smooth in-betweens for the slow opening; rewrites the time table
bash encode.sh final/hero ../../public/media/film-wide.mp4 27 6
bash encode.sh final/hero ../../public/media/film-square.mp4 28 6 crop=604:604:418:0
python between.py dev/clear final/clear 3             # in-betweens for the short clips, then encode.sh ... 25 12
python still.py plant.exr 1440 1000 32
python warehouse.py plate room.exr 1920 1080 56       # the empty room behind the live 3D layer
python warehouse.py models glb && node optimise.mjs   # the models the browser draws
```

| File | Holds |
| --- | --- |
| `kit.py` | Geometry helpers |
| `world.py` | Materials, vehicles, people, roads, sky, camera |
| `campus.py` | The campus itself |
| `film.py` | Camera and vehicle paths for each shot (`HERO_CAM`, `HERO_TRUCK`) |
| `warehouse.py` | The room, its live models and the invisible shapes that hide them behind racks |
| `develop.py` | Haze, bloom, tone and colour |
| `sky/dusk.hdr` | Light. Derived from *Venice Sunset* by Greg Zaal, Poly Haven, CC0 |

The delivered film uses every frame for the opening and every second frame near the ground (85 of 132). Running `film.py hero` again renders only the missing ones and makes slow scrolling there a little smoother.

If the warehouse camera or rack changes, copy the new values into `src/data/warehouse-set.json`. If the last film camera changes, `src/data/film-route.json` must be projected again, or the drawn route will leave the road: run `python route.py`.
