"""Redraw the Nacre Promenade two-level map plans (docs/lido-mile-map-v2a/b/c.png).

Reads the version 1 plan tables for the top-floor city strip, then draws the
three bottom-floor variants around it: water, sand line, stairs, promenade
shops, sports park, bridges and the two park skybridges. Run from anywhere:

    python tools/make-promenade-plans.py

Optional arguments select plans: a, b, c (default: all three).
Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
Plan only: the pictures are proposals, not game data.
"""
import os
import sys

from PIL import Image, ImageDraw

from promenade_kit import B, W, H, draw_park_band
from promenade_city import draw_header, draw_city, draw_side_labels, draw_frame, draw_scale_bar
from promenade_plans import PLANS, A_SHOPS, B_SHOPS, C_SHOPS
from promenade_panels import draw_bottom

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')
SPANS = {'a': A_SHOPS, 'b': B_SHOPS, 'c': C_SHOPS}


def spans_for(which):
    out = {}
    for key in ('a', 'b', 'c'):
        for name, u0, u1 in SPANS[key]:
            out.setdefault(name, []).append('%s %s–%s' % (key.upper(), int(u0), int(u1)))
    return {k: 'place · ' + ' · '.join(v) for k, v in out.items()}


def build(key, D):
    V = PLANS[key]
    canvas = Image.new('RGBA', (W * B.SS, H * B.SS), B.BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d, V)
    draw_park_band(d)
    V['draw'](d, D)
    draw_scale_bar(d)
    draw_city(d, D)
    draw_side_labels(d, V)
    draw_frame(d)
    draw_bottom(d, V, spans_for(key))
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, V['file'])
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    keys = [k.lower() for k in argv] or ['a', 'b', 'c']
    D = B.load_plan(B.PLAN)
    for key in keys:
        if key not in PLANS:
            raise SystemExit('unknown plan %r (use a, b or c)' % key)
        out = build(key, D)
        V = PLANS[key]
        print('wrote %s (%d x %d): plan %s, %s' % (os.path.relpath(out, os.getcwd()), W, H, V['letter'], V['name']))


if __name__ == '__main__':
    main()
