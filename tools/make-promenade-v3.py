"""Redraw the Nacre Promenade map plans, version 3 (docs/lido-mile-map-v3a.png).

Version 3 follows the creator's second brief (26 Dec 2026):
  * the existing coast map (arcade pier, Eastern Pier, Black Sand Cove,
    Coonglove & Glass, the Sig) is drawn from the real world coordinates;
  * the Nacre Promenade runs south from Black Sand Cove; every shop is
    doubled (twice as wide, twice as deep: 32 m deep, 44-56 m fronts);
  * Lido Beach lies west of the promenade, Nacre Heights east of it;
  * the tall stair (6.72 m wide: half of the 13.44 m tile walkway) climbs
    from the bottom floor to the first floor (Lido Mile city, y +12.0 m);
  * Freeride Pier (the skatepark) is turned 90 degrees and placed on the
    beach at the south, south of the promenade, with the gates G2..G7 on its
    north edge (enter from the beach);
  * the v2 sports-park plot is replaced by The Tidal Lido.

Plan only: no game code, data, test or map v1 changed. Run from the repo:

    python tools/make-promenade-v3.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
"""
import math
import os
import sys

from PIL import Image, ImageDraw

from promenade_kit import (B, QUARTERS, SHOPS, sand_color, rect, line, dashed, circle, ellipse,
                           poly, txt, vtxt, tag, fit_text, wrap)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')

W, H = 2920, 3980
SS = 2

# ---------- palette ----------
BG = (26, 13, 43)
BAY = (20, 44, 72)
BAY_L = (34, 70, 104)
SAND_EDGE = (60, 44, 68)
PAVE = (86, 60, 110)
PAVE_DK = (62, 40, 86)
BOARD = (118, 88, 136)
DECK_LT = (138, 102, 154)
COAST_DECK = (98, 74, 118)
SHORE_COL = (46, 40, 54)
GLASS_FILL = (54, 86, 122)
GLASS_LINE = (150, 212, 255)
NH_BG = (38, 30, 58)
CHECK_A = (247, 214, 226)
CHECK_B = (166, 223, 203)
HILL1, HILL2, HILL3, HILL4 = (36, 92, 76), (52, 130, 96), (92, 160, 132), (122, 92, 176)
TILE = (112, 78, 132)
GREEN_FILL, GREEN_LINE = (28, 94, 78), (127, 224, 194)

TXT = (246, 231, 200)
SUB = (185, 167, 201)

# ---------- bottom-floor plan frame (north up: X east, Y south, metres) ----------
S3 = 5.0
OX, OY = 60.0, 780.0
PL_BOX = (60, 740, 1920, 3840)


def PX(x):
    return OX + x * S3


def PY(y):
    return OY + y * S3


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def ink_on(c):
    return (28, 15, 46) if lum(c) > 140 else (246, 231, 200)


# ---------- real data: coast room (coast-geometry.js) ----------
COAST_SHORE = [(53.944, 6.127), (77, 5.293), (76.556, 13.627), (77, 23.071), (76.278, 30.849),
               (77, 36.738), (54.611, 36.738), (54.611, 35.404), (55.611, 33.071), (55.167, 30.849),
               (56.167, 28.627), (55.167, 27.071), (54.389, 25.738), (54.50, 25.30), (53.14, 25.00),
               (53.14, 21.40), (54, 20.8), (54.389, 20.071), (54.056, 18.904), (53.79, 17.995),
               (54.90, 18.15), (56.80, 18), (56.70, 17.10), (54.60, 16.70), (53.44, 16.76),
               (53.333, 16.404), (53.611, 13.627), (54.222, 10.849), (54.722, 7.793)]
COAST_DECKS = [(26.0, 51.3333, 11.7378, 15.6822), (47.5556, 51.3333, 15.6822, 22.0711),
               (45.3889, 53.3889, 22.0711, 24.4044)]
EAST_PIER = (3.435, 26.0, 10.375, 17.045)
GLASS = (58.0, 74.0, 13.71, 33.71)
GLASS_WEST_DOOR = (58.0, 19.21)
GLASS_GARDEN_DOOR = (66.9, 13.71)
SIG = (55.65, 25.85)
MOON_POOL = (68.0, 29.71, 2.5)

# ---------- real data: Freeride Pier (rooftop-course.js; park units x 0.42 m) ----------
K = 0.42
PARK_X0, PARK_Z0, PARK_Z1 = -108, -520, 306
NH_APTS = (-134, -110, 174, 292)
NH_AVENUE = (-80, -48, 262, 430)
NH_GATE = (-97, -31, 309)
NH_TOWERS = [('Opal Arms', -112, -86, 314, 348, 46), ('Angelwing', -42, -16, 312, 344, 38),
             ('Nacre Tower', -114, -88, 360, 392, 60), ('Moon Row', -42, -16, 356, 386, 50),
             ('Tide Court', -112, -88, 404, 432, 54), ('Pearl Spire', -42, -16, 398, 428, 64)]
PARK_LIDO_BEACH = (-106, 106, -518, -432)
PARK_CHECKER = (-36, 36, -474, -446)
PARK_PAVILION = (42, 80, -504, -478)
PARK_LIFEGUARD = (16, 28, -488, -476)
PARK_MOTEL = (52, 88, -392, -348)
PARK_LIDO_RAMP = (58, 82, -422, -400)
PARK_BOWLS = [('Venice main pool', -75, -28, -195, -184, 12), ('Venice clover pool', 15, 30, -200, -181, 9),
              ('Venice square pool', 65, 85, -206, -184, 10), ('Chromatide serpentine', -38, 44, -412, -262, 8),
              ('Pearl drop pool', -88, -80, -430, -412, 6)]
PARK_HILLS = [(62, 98, 51, 105), (64, 106, -334, -250), (-104, -64, -478, -438), (64, 102, -484, -440)]
PARK_TOWERS = [('Signal Spire', 100, 108, -124, -44, 20.6), ('Pirate TV', 100, 108, -40, 32, 18.6),
               ('Dreampunk Relay', 86, 108, 224, 300, 18.6)]
# gates: code, park z0, park z1 (park x 108 edge; enter from the beach side)
PARK_GATES = [('G2', 208.4, 222.7), ('G3', 60.8, 70.3), ('G4', -183.3, -195.2), ('G5', -242.8, -249.7),
              ('G6', -390.4, -402.3), ('G7', -506.0, -516.0)]

# ---------- new: doubled shops on the Nacre Promenade ----------
SHOP_X0, SHOP_X1 = 70.0, 102.0          # 32 m deep (doubled)
SHOP_SPANS = [(44, 96), (104, 152), (160, 204), (212, 256), (272, 320), (328, 376), (384, 436), (444, 500)]
TWO_ROOM = {'ritual', 'unfinished', 'molting', 'pelagic'}
LANES = [(96, 104), (152, 160), (204, 212), (256, 272), (320, 328), (376, 384), (436, 444)]
PROM_Y0, PROM_Y1 = 36.74, 510.0
PROM_X0, PROM_X1 = 54.0, 110.0
BOARD_X1 = 70.0
APTS_X = (114.0, 114.0 + (NH_APTS[1] - NH_APTS[0]) * K)
NH_X0, NH_X1 = 114.0, 114.0 + (-16 + 134) * K     # 114 .. 163.56
NH_Y1, NH_Y0 = 358.36, 358.36 - (432 - 174) * K    # 250 .. 358.36
STAIR_X = (140.04, 146.76)                        # 6.72 m wide = half of 13.44 m
STAIR_Y = (300.4, 322.0)
CITY_Y = 12.0
NH_DY = 0.0
VARIANT = 'A'
VARIANT_NAME = 'THE STAIR AT NACRE HEIGHTS'
PARK_ORIGIN = (30.0, 520.0)                       # X0, Y0 of the rotated park in the plan
TIDAL = (14, 50, 388, 458)


def nx(x):
    return NH_X0 + (x + 134) * K


def ny(z):
    return NH_Y1 + NH_DY - (z - 174) * K


def rx(z):
    """Rotated Freeride Pier: X (east) from park z; north end (z 306) -> west."""
    return PARK_ORIGIN[0] + (PARK_Z1 - z) * K


def ry(x):
    """Rotated Freeride Pier: Y (south) from park x; park east edge x 108 -> north."""
    return PARK_ORIGIN[1] + (108 - x) * K


SHORE_PTS = [(37, 52), (60, 47), (110, 40), (170, 34), (240, 28), (310, 22), (390, 16), (470, 12), (520, 10)]


def shore_x(y):
    pts = SHORE_PTS
    if y <= pts[0][0]:
        return pts[0][1]
    if y >= pts[-1][0]:
        return pts[-1][1]
    for (y0, x0), (y1, x1) in zip(pts, pts[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            t = t * t * (3 - 2 * t)
            return x0 + (x1 - x0) * t
    return pts[-1][1]


def sand_at(y):
    """Black at Coonglove & Glass, violet, pink, shell, pale gold at the Lido."""
    u = (y - PROM_Y0) / (520.0 - PROM_Y0) * 346.0
    return sand_color(u)


# =====================================================================
# header
# =====================================================================
def draw_header(d):
    txt(d, 60, 20, 'THE LIDO MILE · NACRE PROMENADE', 'serif_b', 44, TXT, 'la', spacing=1.3)
    txt(d, 62, 84, 'VERSION 3 · PLAN %s · “%s”' % (VARIANT, VARIANT_NAME), 'serif_b', 31, (243, 200, 107), 'la', spacing=1.2)
    txt(d, 62, 134,
        'Bottom-floor plan, north up, built on the real map: coast room (Coonglove & Glass, Eastern Pier, arcade pier) and Freeride Pier '
        'in true metres · first floor = Lido Mile city, y +12.0 m · 26 Dec 2026 · plan only, not built · plan scale 5 px = 1 m',
        'body', 10.2, SUB, 'la', spacing=0.2)
    line(d, [(60, 158), (2860, 158)], (86, 62, 58), 1.4)


# =====================================================================
# insets: existing coast map + park original orientation + how to read
# =====================================================================
def draw_coast(d, cx, cy, sc, big):
    """Existing coast room in true world coordinates (metres). cx/cy map metres to px."""
    # water
    rect(d, cx(-4), cy(3), cx(80), cy(40), fill=BAY, r=4)
    for i in range(6):
        z = 7.5 + i * 5.2
        dashed(d, [(cx(-2), cy(z)), (cx(52), cy(z))], BAY_L, max(1.0, sc * 0.14), dash=sc * 1.6, gap=sc * 1.4)
    # shore polygon (black sand cove)
    poly(d, [(cx(x), cy(z)) for x, z in COAST_SHORE], fill=SHORE_COL, outline=(128, 100, 118), width=max(0.8, sc * 0.1))
    # decks: Eastern Pier
    for (a, b, c, e) in COAST_DECKS:
        rect(d, cx(a), cy(c), cx(b), cy(e), fill=COAST_DECK, outline=(190, 160, 200), width=max(0.7, sc * 0.08))
    rect(d, cx(EAST_PIER[0]), cy(EAST_PIER[2]), cx(EAST_PIER[1]), cy(EAST_PIER[3]), fill=COAST_DECK,
         outline=(190, 160, 200), width=max(0.7, sc * 0.08))
    # arcade building (Sticky Ghosts Arcade on the East Pier)
    rect(d, cx(5.0), cy(11.4), cx(24.5), cy(16.2), fill=(255, 179, 209), outline=(28, 15, 46), width=max(0.8, sc * 0.1), r=sc * 0.5)
    # glasshouse shell
    rect(d, cx(58), cy(13.71), cx(74), cy(33.71), fill=GLASS_FILL, outline=GLASS_LINE, width=max(1.0, sc * 0.13), r=sc * 0.4)
    circle(d, cx(MOON_POOL[0]), cy(MOON_POOL[1]), MOON_POOL[2] * sc, fill=(36, 70, 104), outline=GLASS_LINE, width=max(0.7, sc * 0.08))
    for (px, pz, col) in [(GLASS_WEST_DOOR[0], GLASS_WEST_DOOR[1], (243, 200, 107)), (GLASS_GARDEN_DOOR[0], GLASS_GARDEN_DOOR[1], (243, 200, 107))]:
        circle(d, cx(px), cy(pz), max(2.0, sc * 0.45), fill=col, outline=(28, 15, 46), width=1.0)
    # the Sig
    circle(d, cx(SIG[0]), cy(SIG[1]), max(2.2, sc * 0.5), fill=(141, 241, 207), outline=(28, 15, 46), width=1.0)
    if big:
        f = 8.6
        txt(d, cx(14.7), cy(13.8), 'STICKY GHOSTS ARCADE', 'body_b', f, (28, 15, 46), 'mm', spacing=0.3)
        txt(d, cx(14.7), cy(15.4), 'East Pier (arcade pier)', 'body', f - 1.0, (60, 30, 60), 'ma')
        txt(d, cx(66), cy(21.4), 'COONGLOVE & GLASS', 'body_b', f + 1.0, TXT, 'mm', spacing=0.4)
        txt(d, cx(66), cy(23.0), '16 × 20 m · x 58–74 · z 13.71–33.71', 'body', f - 1.2, TXT, 'ma')
        txt(d, cx(66), cy(24.4), 'west door (58, 19.21) · garden door (66.9, 13.71)', 'body', f - 1.4, (214, 228, 240), 'ma')
        txt(d, cx(66), cy(31.6), 'Moon Pool', 'body_i', f - 1.6, (214, 228, 240), 'ma')
        txt(d, cx(42), cy(13.4), 'EASTERN PIER', 'body_b', f - 0.6, TXT, 'mm', spacing=0.5)
        txt(d, cx(48), cy(19.0), 'Tide Head', 'body', f - 1.6, TXT, 'mm')
        txt(d, cx(49), cy(23.2), 'Landing Quay', 'body', f - 1.6, TXT, 'mm')
        txt(d, cx(62.5), cy(8.6), 'BLACK SAND COVE', 'body_b', f - 0.2, (240, 220, 232), 'mm', spacing=0.5)
        txt(d, cx(56), cy(28.6), 'the Sig (55.65, 25.85)', 'body_b', f - 2.2, (28, 15, 46), 'lm')
        txt(d, cx(13), cy(8.2), 'Coastal Alley (start)', 'body', f - 1.6, TXT, 'mm')
        txt(d, cx(10), cy(23), 'open water →', 'body_i', f - 1.6, (150, 190, 220), 'mm')
    else:
        f = 7.6
        txt(d, cx(14.7), cy(13.8), 'ARCADE', 'body_b', f, (28, 15, 46), 'mm')
        txt(d, cx(66), cy(22.0), 'Coonglove & Glass', 'body_b', f + 0.4, TXT, 'mm')
        txt(d, cx(66), cy(23.6), '16 × 20 m', 'body', f - 0.8, TXT, 'ma')
        txt(d, cx(58), cy(8.6), 'BLACK SAND COVE', 'body_b', f - 0.6, (240, 220, 232), 'mm')
        txt(d, cx(36), cy(13.4), 'EASTERN PIER', 'body', f - 1.2, TXT, 'mm')
        txt(d, cx(11), cy(23.5), 'water', 'body_i', f - 1.2, (150, 190, 220), 'mm')


def draw_insets(d):
    # --- coast inset: 11 px/m ---
    sc = 11.0
    x0, y0 = 60, 218
    txt(d, x0, y0 - 26, 'EXISTING MAP · coast room · true coordinates (metres · 11 px = 1 m)', 'body_b', 10.4, (243, 200, 107), 'la', spacing=0.4)
    cx = lambda x: x0 + (x + 4) * sc
    cy = lambda z: y0 + (z - 3) * sc
    draw_coast(d, cx, cy, sc, True)
    # rulers
    for xv in range(0, 80, 10):
        line(d, [(cx(xv), cy(40)), (cx(xv), cy(40) + 5)], TXT, 1.0)
        txt(d, cx(xv), cy(40) + 8, 'x %d' % xv, 'body_b', 7.6, TXT, 'ma')
    for zv in range(5, 40, 5):
        line(d, [(cx(-4) - 5, cy(zv)), (cx(-4), cy(zv))], TXT, 1.0)
        txt(d, cx(-4) - 7, cy(zv), 'z %d' % zv, 'body_b', 7.6, TXT, 'ra')
    rect(d, cx(-4), cy(3), cx(80), cy(40), outline=(122, 94, 138), width=1.2, r=4)

    # --- park inset: original orientation, 1.35 px/m ---
    sc2 = 0.95
    px0, py0 = 1000, 236
    txt(d, px0 - 10, 206, 'FREERIDE PIER · original orientation', 'body_b', 9.2, (243, 200, 107), 'la', spacing=0.2)
    txt(d, px0 - 10, 218, 'north up · true coordinates', 'body', 7.8, SUB, 'la')
    # X east: park x -134..108 -> 0..101.64 m ; Y north: park z 432..-520 -> 0..399.84 m
    qx = lambda xm: px0 + xm * sc2
    qy = lambda zn: py0 + (432 - zn) * K * sc2
    rect(d, qx(0), qy(432), qx(101.64), qy(-520), fill=(32, 40, 62), outline=(122, 94, 138), width=1.0)
    # Nacre Heights city band (z 304..432)
    rect(d, qx((-134 + 134) * K), qy(432), qx((108 + 134) * K), qy(304), fill=(70, 50, 92), outline=(214, 160, 220), width=0.8)
    txt(d, qx(54), qy(368), 'NACRE HEIGHTS', 'body_b', 7.6, TXT, 'mm', spacing=0.3)
    txt(d, qx(54), qy(350), 'avenue 13.44 m', 'body', 6.8, SUB, 'mm')
    # avenue
    rect(d, qx((64 - 134 + 0) * K), qy(430), qx((64 - 134 + 0) * K) + 13.44 * sc2, qy(262), fill=(200, 190, 210))
    # apartments
    rect(d, qx(0), qy(292), qx(24 * K), qy(174), fill=(239, 198, 216), outline=(28, 15, 46), width=0.8)
    # Lido beach
    rect(d, qx((106 - 134) * K) + 0.6 * sc2 * 0, qy(-432), qx(101.64), qy(-518), fill=(243, 216, 164))
    # bowl band + skate core
    rect(d, qx((64 - 134 + 0) * K), qy(120), qx(100.8), qy(-420), fill=(41, 56, 84), outline=(90, 120, 170), width=0.7)
    txt(d, qx(64), qy(-150), 'SKATEPARK', 'body_b', 7.4, (166, 200, 240), 'mm', spacing=0.4)
    txt(d, qx(64), qy(-170), 'turned 90° →', 'body', 6.8, (166, 200, 240), 'mm')
    txt(d, qx(50), qy(-490), 'Lido Beach', 'body_b', 7.0, (60, 40, 60), 'mm')
    txt(d, qx(18), qy(230), 'Moon Basin Apts', 'body', 6.4, (60, 40, 60), 'mm')
    rect(d, qx(0), qy(432), qx(101.64), qy(-520), outline=(122, 94, 138), width=1.0)

    # --- how to read ---
    x = 1150
    txt(d, x, 200, 'HOW TO READ THIS SHEET · VERSION 3 · PLAN %s' % VARIANT, 'body_b', 11.0, (243, 200, 107), 'la', spacing=0.5)
    lines = [
        ('MEASURED (real game data, unchanged)', [
            'Coast room: Coastal Alley, East Pier (arcade pier, x 3.4–26, z 10.4–17.0), Eastern Pier decks (x 26–53.4, z 11.7–24.4), Black Sand Cove, Coonglove & Glass shell (x 58–74, z 13.71–33.71, 16 × 20 m), the Sig (55.65, 25.85).',
            'Freeride Pier park (rooftop-course.js × 0.42 m): 90.72 × 346.92 m, x −108..108, z −520..306. Nacre Heights: Moon Basin Apartments (x −134..−110, z 174..292, roof +16.0 m), tile avenue (x −80..−48, z 262..430, 13.44 m wide), gate z 309, six towers, Lido Beach, checker terrace, opal pavilion, bowls, hills.',
        ]),
        ('PROPOSED (new, not measured)', [
            'Nacre Promenade runs south from the cove (Y 36.74–510, deck X 54–110 m): boardwalk 16 m, shop row 32 m deep, back lane 8 m. Every shop is doubled: twice the width and twice the depth of v2c.',
            'Lido Beach lies west of the promenade (shore bends out from X 52 to X 10 m). Nacre Heights sits east of the promenade (X 114–163.6, Y 250–358.4) in its real layout. The tall stair (6.72 m wide, half the 13.44 m walkway) climbs from Y 322 to Y 300.4 up to the first floor at +12.0 m, inside an alien botanical hill, beside Moon Basin Apartments.',
            'Freeride Pier skatepark is turned 90° (north → west): 346.92 m wide (X 30–376.9), 90.72 m deep (Y 520–610.7), on the beach south of the promenade. Gates G2..G7 sit on its north edge (Y 520): enter from the beach. G1 stays on the cove at world (77, 21.5).',
            'The Tidal Lido (tide pools, floating stage, night market) replaces the version 2 sports-park plot on the west beach (X 14–50, Y 388–458).',
        ]),
    ]
    yy = 228
    for head, items in lines:
        txt(d, x, yy, head, 'body_b', 9.4, (141, 241, 207), 'la', spacing=0.4)
        yy += 16
        for it in items:
            out = wrap(d, '• ' + it, 'body', 8.9, 1500, spacing=0.1)
            for ln in out:
                txt(d, x, yy, ln, 'body', 8.9, TXT, 'la')
                yy += 13.5
            yy += 3
        yy += 6


# =====================================================================
# bottom-floor plan (north up)
# =====================================================================
def plan_water(d):
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], fill=BAY)
    for i in range(28):
        y = 24 + i * 22
        dashed(d, [(PX(-1), y), (PX(60), y)], BAY_L, 1.0, dash=18, gap=16, alpha=120)
    txt(d, PX(12), PY(70), 'THE BAY', 'serif_b', 16, (120, 160, 196), 'mm', spacing=2.0)
    txt(d, PX(12), PY(82), '(Lido Beach west of the promenade)', 'body_i', 8.4, (120, 160, 196), 'mm')


def plan_beach(d):
    # sand between the shoreline and the boardwalk, Y 36.74..520
    step = 2.0
    y = PROM_Y0
    while y < 520:
        y2 = min(520.0, y + step)
        col = sand_at((y + y2) / 2)
        poly(d, [(PX(shore_x(y)), PY(y)), (PX(PROM_X0), PY(y)), (PX(PROM_X0), PY(y2)), (PX(shore_x(y2)), PY(y2))], fill=col)
        y = y2
    # shoreline and wet edge
    pts = [(PX(shore_x(yy)), PY(yy)) for yy in [PROM_Y0 + i * 4 for i in range(0, 121)]]
    line(d, pts, (238, 226, 240), 1.6)
    line(d, [(PX(PROM_X0), PY(PROM_Y0)), (PX(PROM_X0), PY(520))], SAND_EDGE, 1.0)
    # south apron between promenade end and the park
    rect(d, PX(8), PY(500), PX(54), PY(520), fill=sand_at(512))
    # labels
    txt(d, PX(40), PY(118), 'LIDO BEACH', 'serif_b', 17, (252, 238, 232), 'mm', spacing=1.6)
    txt(d, PX(40), PY(126), 'sand: black → violet → pink → shell → pale gold', 'body_i', 8.2, (60, 40, 66), 'mm')
    txt(d, PX(41), PY(190), 'the shore bends west', 'body_i', 8.2, (250, 226, 240), 'mm')
    txt(d, PX(35), PY(372), 'beach widens to ~44 m', 'body_i', 8.4, (56, 36, 60), 'mm')
    # shoreline tick: Y ticks on the west
    yy = 50
    while yy <= 510:
        line(d, [(PX(shore_x(yy)), PY(yy)), (PX(shore_x(yy)) - 10, PY(yy))], (250, 236, 240), 1.1)
        txt(d, PX(shore_x(yy)) - 14, PY(yy) - 9, 'Y %d' % yy, 'body_b', 7.6, (226, 214, 232), 'ra')
        yy += 40


def plan_promenade(d):
    # deck
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE)
    # boardwalk
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(BOARD_X1), PY(PROM_Y1), fill=BOARD)
    yy = PROM_Y0 + 2
    while yy < PROM_Y1:
        line(d, [(PX(PROM_X0), PY(yy)), (PX(BOARD_X1), PY(yy))], (96, 70, 116), 0.8, 170)
        yy += 3.0
    # back lane
    rect(d, PX(SHOP_X1), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE_DK)
    # seam with the cove
    line(d, [(PX(PROM_X0), PY(PROM_Y0)), (PX(PROM_X1), PY(PROM_Y0))], (243, 200, 107), 2.0)
    txt(d, PX(PROM_X1) + 6, PY(PROM_Y0) - 8, 'cove south edge · Y 36.74 → promenade', 'body_b', 8.0, (243, 200, 107), 'la')
    # steps to the sand at the lanes
    for (a, b) in LANES:
        rect(d, PX(PROM_X0), PY(a + 1.5), PX(PROM_X0 + 3), PY(b - 1.5), fill=(206, 178, 162), outline=(74, 50, 62), width=0.8, r=2)
    # shops
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        rect(d, PX(SHOP_X0) + 4, PY(y0) + 5, PX(SHOP_X1) + 4, PY(y1) + 5, fill=(0, 0, 0), alpha=70, r=6)
        rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, outline=(28, 15, 46), width=1.6, r=6)
        tcol = ink_on(col)
        two = sh['key'] in TWO_ROOM
        if two:
            # two rooms: front room X 70..86, rear room X 86..102
            line(d, [(PX(86), PY(y0)), (PX(86), PY(y1))], (28, 15, 46), 1.4, 170)
            txt(d, PX(78), PY(y0 + 2.0), 'FRONT ROOM', 'body_b', 7.6, tcol, 'ma', spacing=0.6)
            txt(d, PX(94), PY(y0 + 2.0), 'REAR ROOM', 'body_b', 7.6, tcol, 'ma', spacing=0.6)
            # stair to the upper floor
            sx, sy = PX(88.6), PY(y0 + 5.6)
            for k in range(5):
                line(d, [(sx + k * 5, sy + 16), (sx + k * 5, sy)], (28, 15, 46), 1.0)
            for k in range(5):
                line(d, [(sx + k * 5, sy), (sx + 25, sy - k * 4)], (28, 15, 46), 1.0)
            txt(d, sx + 30, sy + 6, 'up', 'body_b', 7.6, tcol, 'lm')
        circle(d, PX(SHOP_X0) + 13, PY(y0) + 15, 10, fill=(28, 15, 46), outline=(243, 200, 107), width=1.2)
        txt(d, PX(SHOP_X0) + 13, PY(y0) + 15, str(sh['n']), 'body_b', 10.4, (243, 200, 107), 'mm')
        wide = int(y1 - y0)
        cy_mid = (y0 + y1) / 2
        if two:
            rect(d, PX(70.8), PY(cy_mid - 17.5), PX(101.2), PY(cy_mid + 27.5), fill=col, alpha=232, r=6)
        txt(d, PX(86), PY(cy_mid) - 16, sh['name'].upper(), 'serif_b', 13.8, tcol, 'mm', spacing=0.4)
        txt(d, PX(86), PY(cy_mid) + 0, sh['kind'], 'body_b', 7.4, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 11, '%d × 32 m · doubled from %d × 16 m' % (wide, wide // 2), 'body_b', 7.2, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 22, ('2 rooms + upstairs (+4.0 m)' if two else 'single storey · one room'), 'body_i', 7.2, tcol, 'mm')
        tagtxt = 'DOUBLED ×2' if not two else 'DOUBLED ×2 · 2 ROOMS + UPSTAIRS'
        txt(d, PX(SHOP_X1) - 6, PY(y0) + 6, tagtxt, 'body_b', 6.8, tcol, 'ra', spacing=0.2)
    # Nacre Plaza between Afterimage and Little Ritual
    a, b = LANES[3]
    rect(d, PX(PROM_X0), PY(a), PX(BOARD_X1), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    txt(d, PX((PROM_X0 + BOARD_X1) / 2), PY((a + b) / 2), 'NACRE PLAZA', 'body_b', 9.0, TXT, 'mm', spacing=1.0)
    # quarter bars along the back lane
    for name, q0, q1 in [('ARTISAN QUARTER', 44, 256), ('COASTAL POP QUARTER', 272, 436), ('COMMUNAL WATERFRONT', 444, 500)]:
        rect(d, PX(PROM_X1 - 2.2), PY(q0 + 1), PX(PROM_X1 - 0.6), PY(q1 - 1), fill=(243, 200, 107), r=1.5)
        vtxt(d, PX(PROM_X1 - 5.6), PY((q0 + q1) / 2), name, 'body_b', 8.2, TXT, spacing=1.2)
    vtxt(d, PX(PROM_X0 + 8), PY(270), 'BOARDWALK · 16 m', 'body_b', 9.2, (240, 226, 250), spacing=1.4)
    vtxt(d, PX(SHOP_X1 + 4), PY(405), 'BACK LANE · 8 m', 'body_i', 7.4, (236, 222, 200), spacing=1.0)
    # observation deck (free) at Pelagic Commons
    rect(d, PX(44), PY(462), PX(54), PY(498), fill=DECK_LT, outline=(243, 200, 107), width=1.2, r=8)
    txt(d, PX(49), PY(472), 'FREE', 'body_b', 9.0, (28, 15, 46), 'mm', spacing=0.8)
    txt(d, PX(49), PY(481), 'OBSERVATION', 'body_b', 7.2, (28, 15, 46), 'mm')
    txt(d, PX(49), PY(489), 'DECK', 'body_b', 7.2, (28, 15, 46), 'mm')
    # land end deck
    rect(d, PX(PROM_X0), PY(500), PX(PROM_X1), PY(PROM_Y1), fill=DECK_LT, outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(505), 'PROMENADE SOUTH END · Y 510', 'body_b', 8.8, (28, 15, 46), 'mm', spacing=0.8)
    # promenade name
    vtxt(d, PX(5.5), PY(250), 'NACRE PROMENADE · y 0 · deck X 54–110 m', 'serif_b', 13, (250, 236, 250), spacing=1.8)


def plan_nacre_heights(d):
    # block
    rect(d, PX(NH_X0), PY(NH_Y0 + NH_DY), PX(NH_X1), PY(NH_Y1 + NH_DY), fill=NH_BG, outline=(170, 140, 190), width=1.4, r=4)
    # tile walkway (avenue) with pastel checker
    ax0, ax1 = nx(NH_AVENUE[0]), nx(NH_AVENUE[1])
    ay0, ay1 = ny(NH_AVENUE[3]), ny(NH_AVENUE[2])
    rect(d, PX(ax0), PY(ay0), PX(ax1), PY(ay1), fill=(210, 196, 220), outline=(28, 15, 46), width=0.9)
    step = 2.1
    yy = ay0
    while yy < ay1 - 0.1:
        xx = ax0
        while xx < ax1 - 0.1:
            ci = int(round((yy - ay0) / step)) + int(round((xx - ax0) / step))
            col = CHECK_A if ci % 2 == 0 else CHECK_B
            rect(d, PX(xx), PY(yy), PX(min(xx + step, ax1)), PY(min(yy + step, ay1)), fill=col)
            xx += step
        yy += step
    # gate line
    gy = ny(NH_GATE[2])
    dashed(d, [(PX(nx(NH_GATE[0])), PY(gy)), (PX(nx(NH_GATE[1])), PY(gy))], (243, 200, 107), 2.0, dash=10, gap=6)
    txt(d, PX(ax1) + 5, PY(gy) - 6, 'NACRE HEIGHTS gate (z 309)', 'body_b', 7.8, (243, 200, 107), 'la')
    # towers
    for (nm, x0, x1, z0, z1, h) in NH_TOWERS:
        X0, X1, Y0, Y1 = nx(x0), nx(x1), ny(z1), ny(z0)
        rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.1, r=3)
        rect(d, PX(X0) + 2, PY(Y0) + 2, PX(X1) - 2, PY(Y1) - 2, outline=(170, 120, 176), width=0.7)
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) - 5, nm.upper(), 'body_b', 7.0, (28, 15, 46), 'mm')
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) + 7, '+%.1f m' % (h * K), 'body', 6.8, (60, 30, 60), 'mm')
    # Moon Basin Apartments
    X0, X1, Y0, Y1 = nx(NH_APTS[0]), nx(NH_APTS[1]), ny(NH_APTS[3]), ny(NH_APTS[2])
    rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    # lobby inner rect
    rect(d, PX(nx(-131)), PY(ny(283)), PX(nx(-113)), PY(ny(181)), fill=(212, 170, 198), outline=(120, 80, 130), width=0.8, r=2)
    vtxt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2), 'MOON BASIN APARTMENTS', 'body_b', 8.2, (28, 15, 46), spacing=1.0)
    txt(d, PX(X1) + 12, PY(Y0) + 4, 'roof +16.0 m', 'body_b', 7.6, (226, 180, 220), 'la')
    txt(d, PX(X1) + 12, PY(Y0) + 13, 'billboard', 'body', 7.2, (226, 180, 220), 'la')
    txt(d, PX(X1) + 12, PY(Y0) + 22, '(east face)', 'body', 7.2, (226, 180, 220), 'la')
    # alien botanical hill, framing the stair
    hx0, hx1 = NH_X0 + 10.5, ax0 - 1.0
    blobs = [(hx0 + 2, 306, 6.2, 8), (hx0 + 7.5, 316, 5, 7), (hx0 + 3, 330, 6, 9), (hx0 + 8, 340, 4.6, 7),
             (hx0 + 3, 346, 4.4, 6), (hx1 - 3, 305, 4.6, 6), (hx1 - 2, 314, 3.4, 5), (hx1 - 6, 322, 4.2, 7)]
    for i, (bx, by, rx_, ry_) in enumerate(blobs):
        circle(d, PX(bx), PY(by), max(rx_, ry_) * S3, fill=[HILL1, HILL2, HILL3, HILL4][i % 4], outline=(20, 50, 46), width=1.0)
    for (mx, my) in [(hx0 + 3, 300), (hx0 + 8, 311), (hx0 + 4, 323), (hx0 + 9, 334), (hx0 + 4, 341), (hx1 - 3, 309), (hx1 - 2, 318)]:
        # little alien plant glyphs
        for a in range(5):
            an = a * math.tau / 5 + mx
            line(d, [(PX(mx), PY(my)), (PX(mx + 1.8 * math.cos(an)), PY(my - 1.8 * math.sin(an)))], (200, 240, 200), 1.4)
        circle(d, PX(mx), PY(my), 4.5, fill=(226, 150, 224), outline=(20, 50, 46), width=0.8)
    txt(d, PX(NH_X0 - 3), PY(332), 'ALIEN BOTANICAL HILL', 'body_b', 8.4, (160, 226, 182), 'rm', spacing=0.6)
    txt(d, PX(NH_X0 - 3), PY(339), 'frames the stair', 'body_i', 7.8, (160, 226, 182), 'rm')
    # the stair (6.72 m wide) climbing from Y 322 to Y 300.4, +12.0 m
    sx0, sx1 = STAIR_X
    sy0, sy1 = STAIR_Y
    rect(d, PX(sx0), PY(sy0), PX(sx1), PY(sy1), fill=(206, 178, 162), outline=(56, 36, 52), width=1.6, r=2)
    n = 20
    for i in range(1, n):
        yy = sy1 + (sy0 - sy1) * i / n
        line(d, [(PX(sx0), PY(yy)), (PX(sx1), PY(yy))], (74, 50, 62), 1.0)
        # rail lines
    line(d, [(PX(sx0), PY(sy0)), (PX(sx0), PY(sy1))], (243, 200, 107), 1.6)
    line(d, [(PX(sx1), PY(sy0)), (PX(sx1), PY(sy1))], (243, 200, 107), 1.6)
    # arrow up
    ax, ay = PX((sx0 + sx1) / 2), PY((sy0 + sy1) / 2)
    poly(d, [(ax, ay - 22), (ax + 7, ay), (ax - 7, ay)], fill=(243, 200, 107))
    line(d, [(ax, ay), (ax, ay + 18)], (243, 200, 107), 2.0)
    # stair tag below the block, with a leader to the stair foot
    tx, ty = PX(NH_X0), PY(378)
    if NH_DY:
        line(d, [(PX(sx0), PY(378) - 30), (PX(sx0), PY(sy0))], (243, 200, 107), 1.4)
    else:
        line(d, [(PX(NH_X0 + 14), PY(378) - 26), (PX(sx0), PY(sy1))], (243, 200, 107), 1.4)
    tag(d, tx, ty, [('THE STAIR · 6.72 m wide · Y 300.4–322.0', 'body_b', 9.8, (243, 200, 107)),
                    ('half of the 13.44 m tile walkway · starts at the beginning, where the buildings end', 'body', 8.2, TXT),
                    ('rise +12.0 m → FIRST FLOOR · LIDO MILE CITY (panel at right)', 'body_b', 8.6, (141, 241, 207)),
                    ('Moon Basin Apartments beside it · alien botanical hill frames it', 'body_i', 8.0, (226, 196, 230))],
        anchor='lm', fill=(30, 18, 48), outline=(243, 200, 107), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    # block labels
    txt(d, PX(NH_X0), PY(NH_Y0 + NH_DY) - 26, 'NACRE HEIGHTS · east of the promenade (measured layout, 0.42 m per park unit)', 'body_b', 8.6, (226, 196, 230), 'la', spacing=0.4)
    vtxt(d, PX(ax1) + 20, PY(ay0 + 16), 'TILE WALKWAY · 13.44 m', 'body_b', 8.0, (250, 230, 240), spacing=1.2)


def plan_coast(d):
    # existing coast room at its true coordinates inside the plan (X east, Y south)
    draw_coast(d, PX, PY, S3, False)
    # a few extra plan labels
    txt(d, PX(38), PY(31), 'EXISTING MAP · true coordinates (coast room)', 'body_b', 8.6, (243, 200, 107), 'ma', spacing=0.4)
    txt(d, PX(77) + 6, PY(21.5), 'G1 →', 'body_b', 8.0, (141, 241, 207), 'lm')
    circle(d, PX(77), PY(21.5), 5, fill=(141, 241, 207), outline=(28, 15, 46), width=1.0)
    # scale ticks on the existing map region
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], TXT, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')


def plan_tidal(d):
    x0, x1, y0, y1 = TIDAL
    # sun deck
    rect(d, PX(x0 - 2), PY(y0 - 4), PX(x1 + 2), PY(y1 + 2), fill=(206, 168, 190), outline=(243, 200, 107), width=1.2, r=10)
    # pools
    rect(d, PX(x0 + 2), PY(y0), PX(x0 + 16), PY(y0 + 30), fill=(54, 122, 150), outline=(180, 230, 240), width=1.4, r=12)
    rect(d, PX(x0 + 20), PY(y0 + 6), PX(x0 + 34), PY(y0 + 38), fill=(54, 122, 150), outline=(180, 230, 240), width=1.4, r=12)
    for p in [(x0 + 26, y0 + 15), (x0 + 28, y0 + 26)]:
        dashed(d, [(PX(p[0] - 3), PY(p[1])), (PX(p[0] + 3), PY(p[1]))], (180, 230, 240), 1.0)
    # floating stage
    circle(d, PX(x0 + 27), PY(y0 + 44), 5.5 * S3, fill=(243, 200, 107), outline=(28, 15, 46), width=1.2)
    txt(d, PX(x0 + 27), PY(y0 + 44), 'STAGE', 'body_b', 7.2, (28, 15, 46), 'mm')
    # night market stalls along the north edge of the lido
    for i in range(5):
        sx = x0 + 2 + i * 6.4
        rect(d, PX(sx), PY(y1 + 6), PX(sx + 4.6), PY(y1 + 11.5), fill=(247, 196, 217) if i % 2 == 0 else (166, 223, 203),
             outline=(28, 15, 46), width=0.9, r=2)
    tag(d, PX(34), PY(486), [('THE TIDAL LIDO · new', 'body_b', 9.8, (243, 200, 107)),
                                      ('tide pools · floating stage · night market', 'body', 8.2, TXT),
                                      ('replaces the v2 sports-park / Freeride Pier plot', 'body_i', 8.0, (226, 196, 230))],
        anchor='mm', fill=(30, 18, 48), outline=(243, 200, 107), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)


def plan_park(d):
    """Freeride Pier skatepark, true coordinates, rotated 90 degrees (north -> west)."""
    bx0, bx1 = rx(PARK_Z1), rx(PARK_Z0)
    by0, by1 = ry(108), ry(-108)
    # hitbox: px from metres in rotated frame
    def px_(z):
        return PX(rx(z))

    def py_(x):
        return PY(ry(x))

    rect(d, px_(PARK_Z1), py_(108), px_(PARK_Z0), py_(-108), fill=(28, 44, 70), outline=(110, 150, 200), width=1.8, r=4)
    # Lido shore (park south end z -518..-432) -> east end of the rotated block
    step = 6.0
    z = -518.0
    while z < -432:
        z2 = min(-432.0, z + step)
        col = sand_color(max(0, min(346, (-(z + z2) / 2 - 432) / (518 - 432) * 300 + 46)))
        # pale gold at the Lido: lighten
        col = (min(255, col[0] + 20), min(255, col[1] + 22), min(255, col[2] + 16))
        rect(d, px_(z2), py_(106), px_(z), py_(-106), fill=col)
        z = z2
    rect(d, px_(-518), py_(106), px_(-520), py_(-106), fill=(238, 222, 200))
    # checker terrace
    rect(d, px_(PARK_CHECKER[2]), py_(PARK_CHECKER[1]), px_(PARK_CHECKER[3]), py_(PARK_CHECKER[0]),
         fill=(236, 214, 230), outline=(120, 80, 130), width=1.0, r=3)
    # opal pavilion, lifeguard, motel
    for (x0, x1, z0, z1, nm, col) in [(PARK_PAVILION[0], PARK_PAVILION[1], PARK_PAVILION[2], PARK_PAVILION[3], 'OPAL PAVILION', (226, 196, 222)),
                                      (PARK_LIFEGUARD[0], PARK_LIFEGUARD[1], PARK_LIFEGUARD[2], PARK_LIFEGUARD[3], 'LIFEGUARD', (226, 180, 200)),
                                      (PARK_MOTEL[0], PARK_MOTEL[1], PARK_MOTEL[2], PARK_MOTEL[3], 'MOTEL NACRE', (239, 198, 216))]:
        rect(d, px_(z0), py_(x1), px_(z1), py_(x0), fill=col, outline=(28, 15, 46), width=1.2, r=3)
        xc, yc = (px_(z0) + px_(z1)) / 2, (py_(x0) + py_(x1)) / 2
        if z1 - z0 > 30:
            vtxt(d, xc, yc, nm, 'body_b', 7.2, (28, 15, 46), spacing=0.6)
        else:
            txt(d, xc, yc, nm, 'body_b', 6.4, (28, 15, 46), 'mm')
    # launch ramp
    rect(d, px_(PARK_LIDO_RAMP[2]), py_(PARK_LIDO_RAMP[1]), px_(PARK_LIDO_RAMP[3]), py_(PARK_LIDO_RAMP[0]),
         fill=(243, 200, 107), outline=(28, 15, 46), width=1.0, r=2)
    # hills
    for (x0, x1, z0, z1) in PARK_HILLS:
        rect(d, px_(z0), py_(x1), px_(z1), py_(x0), fill=(44, 104, 92), outline=(24, 64, 58), width=1.2, r=14)
    # bowls
    for (nm, x0, x1, z0, z1, hw) in PARK_BOWLS:
        cxm, cym = (px_(z0) + px_(z1)) / 2, (py_(x0) + py_(x1)) / 2
        rxx = max(8.0, abs(px_(z1) - px_(z0)) / 2 + 3)
        ryy = max(8.0, abs(py_(x1) - py_(x0)) / 2 + 3)
        if nm == 'Chromatide serpentine':
            pts = []
            for i in range(13):
                t = i / 12
                zz = -262 + t * (-412 + 262)
                xx = -38 + 82 * (0.5 - 0.5 * math.cos(t * math.tau * 1.5))
                pts.append((px_(zz), py_(xx)))
            line(d, pts, (88, 150, 210), 5.0)
            line(d, pts, (166, 214, 250), 1.6)
        else:
            ellipse(d, cxm, cym, rxx, ryy, fill=(58, 108, 170), outline=(166, 214, 250), width=1.4)
    # old east-edge towers (now on the park's north edge, facing the beach)
    for (nm, x0, x1, z0, z1, h) in PARK_TOWERS:
        rect(d, px_(z0), py_(x1), px_(z1), py_(x0), fill=(120, 110, 170), outline=(28, 15, 46), width=1.2, r=3)
        vtxt(d, (px_(z0) + px_(z1)) / 2, (py_(x0) + py_(x1)) / 2, nm.upper(), 'body_b', 6.6, TXT, spacing=0.6)
    # gates on the north edge (Y 520.0..522.0), park x 108 edge
    for (code, z0, z1) in PARK_GATES:
        xa, xb = sorted((rx(z0) + 0.8, rx(z1) - 0.8))
        rect(d, PX(xa), PY(PARK_ORIGIN[1]), PX(xb), PY(PARK_ORIGIN[1] + 2.2), fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=2)
        txt(d, PX((xa + xb) / 2), PY(PARK_ORIGIN[1]) - 9, code, 'body_b', 9.4, (141, 241, 207), 'mm', spacing=0.5)
    # beach path to the gates
    rect(d, PX(6), PY(514), PX(32), PY(520), fill=(238, 222, 200), outline=(120, 80, 100), width=0.8, r=3)
    txt(d, PX(19), PY(517), 'beach path', 'body_i', 7.4, (50, 34, 56), 'mm')
    # labels
    tag(d, PX(rx(-150)), PY(ry(-70)) + 0, [('FREERIDE PIER · skatepark · turned 90°', 'body_b', 10.6, (243, 200, 107)),
                                           ('true coordinates: park x −108..108, z −520..306 · 90.72 × 346.92 m', 'body', 8.2, TXT),
                                           ('north → west: the old east edge (gates) now faces the beach at Y 520', 'body', 8.2, TXT),
                                           ('the old Lido shore is the east end; the old north end is the west end', 'body_i', 8.0, (226, 196, 230))],
        anchor='mm', fill=(24, 16, 40), outline=(166, 214, 250), padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)
    txt(d, px_(-520) - 6, py_(0), 'EAST END →', 'body_b', 7.6, (240, 226, 214), 'rm', spacing=0.8)
    txt(d, px_(-520) + 8, py_(0), '← WEST END', 'body_b', 7.6, (240, 226, 214), 'la', spacing=0.8)
    txt(d, px_(-518) - 4, py_(-100) + 4, 'old Lido shore (z −518…−432)', 'body_i', 7.4, (70, 46, 68), 'lm')


def plan_city_mini(d):
    """First-floor Lido Mile city (version 1 layout) as a mini panel inside the plan's empty north-east bay."""
    VX0, VX1 = 196.0, 252.0
    UY0 = 30.0
    cx = lambda v: PX(VX0 + v)
    cy = lambda u: PY(UY0 + u)
    rect(d, cx(0), cy(0), cx(55), cy(345.2), fill=(34, 20, 52), outline=(243, 200, 107), width=1.6, r=4)
    bands = [(0, 2, (74, 48, 85)), (2, 8, (74, 47, 94)), (8, 10.5, (112, 78, 134)), (10.5, 19.5, (74, 47, 94)),
             (19.5, 28.5, (59, 37, 80)), (28.5, 31, (112, 78, 134)), (31, 39, (74, 47, 94)),
             (39, 42, (76, 128, 143)), (42, 50, (47, 95, 115)), (50, 52, (76, 128, 143)), (52, 53, (59, 43, 71)), (53, 55, (78, 56, 84))]
    for a, b, col in bands:
        rect(d, cx(a), cy(0), cx(b), cy(345.2), fill=col)
    # plaza and Lido steps
    rect(d, cx(2), cy(0), cx(39), cy(34), fill=(88, 60, 110), r=3)
    rect(d, cx(2), cy(336), cx(39), cy(345.2), fill=(88, 60, 110), r=3)
    # cross streets
    for (a, b) in [(34, 42), (98, 104), (146, 154), (204, 212), (228, 236), (290, 298)]:
        rect(d, cx(2), cy(a), cx(55), cy(b), fill=(74, 47, 94), alpha=220)
    # tram tracks
    for v in (21.6, 26.4):
        line(d, [(cx(v), cy(22)), (cx(v), cy(332))], (159, 127, 196), 1.1, 220)
    # hills
    for (a, b) in [(8, 26), (110, 134), (154, 178), (240, 272), (300, 320)]:
        rect(d, cx(42) + 2, cy(a) + 2, cx(50) - 2, cy(b) - 2, fill=(168, 230, 207), outline=(28, 92, 72), width=1.0, r=10)
    # gates
    for (code, a, b) in [('G2', 35, 41), ('G3', 99, 103), ('G4', 205.5, 210.5), ('G5', 230.5, 233.4), ('G6', 292.5, 297.5), ('G7', 341, 345.2)]:
        rect(d, cx(0), cy(a), cx(2), cy(b), fill=GREEN_FILL, outline=GREEN_LINE, width=1.2)
        txt(d, cx(0) - 5, cy((a + b) / 2), code, 'body_b', 7.6, (141, 241, 207), 'rm')
    rect(d, cx(12), cy(0), cx(24), cy(3), fill=GREEN_FILL, outline=GREEN_LINE, width=1.2)
    # labels (vertical inside the strip)
    vtxt(d, cx(46), cy(169), 'LONGLINE', 'body_b', 8.6, (243, 200, 107), spacing=1.6)
    vtxt(d, cx(24.2), cy(60), 'TRAM STREET', 'body_b', 7.2, TXT, spacing=1.0)
    vtxt(d, cx(15), cy(69), 'WEST ROW', 'body_b', 7.2, TXT, spacing=1.0)
    vtxt(d, cx(35), cy(69), 'EAST ROW', 'body_b', 7.2, TXT, spacing=1.0)
    txt(d, cx(20.5), cy(17), 'HINGE', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    txt(d, cx(20.5), cy(340.6), 'LIDO', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    # u ticks on the right
    for uv in (0, 100, 200, 300, 345.2):
        line(d, [(cx(55), cy(uv)), (cx(55) + 6, cy(uv))], (243, 200, 107), 1.0)
        txt(d, cx(55) + 9, cy(uv), 'u %g' % uv, 'body_b', 7.4, SUB, 'lm')
    # titles
    txt(d, cx(0) - 30, cy(0) - 44, 'FIRST FLOOR · LIDO MILE CITY (version 1, unchanged)', 'body_b', 10.6, (243, 200, 107), 'la', spacing=0.4)
    txt(d, cx(0) - 30, cy(0) - 27, 'y +12.0 m · 345.2 × 55 m · 42 lots · the stair climbs to this floor · landing point open (N13)', 'body', 8.6, SUB, 'la')
    vtxt(d, cx(55) + 46, cy(172), 'v 0 = park frontage (left) → bay v 55 (right) · u 0 Hinge (top) → u 345.2 Lido (bottom)', 'body_i', 8.2, (200, 186, 214), spacing=0.8)
    # arrow from the stair up to this panel
    x1, y1 = PX(150.5), PY(306 + NH_DY)
    x2, y2 = PX(196), PY(296 if not NH_DY else 380)
    dashed(d, [(x1, y1), ((x1 + x2) / 2, y1 - 26), (x2, y2)], (243, 200, 107), 2.0, dash=10, gap=6)
    poly(d, [(x2 + 2, y2), (x2 - 14, y2 - 9), (x2 - 8, y2 + 8)], fill=(243, 200, 107))
    txt(d, (x1 + x2) / 2 + 6, (y1 + y2) / 2 - 24, 'UP +12.0 m', 'body_b', 9.4, (243, 200, 107), 'mm', spacing=0.6)


def plan_rulers(d):
    # X ticks on top edge of the plan
    for xv in range(0, 380, 20):
        px = PX(xv)
        if px < PL_BOX[2]:
            line(d, [(px, PL_BOX[1]), (px, PL_BOX[1] + 6)], TXT, 1.0)
            txt(d, px + 2, PL_BOX[1] + 8, 'X %d' % xv, 'body_b', 7.4, SUB, 'la')
    for yv in range(0, 640, 20):
        py = PY(yv)
        if py < PL_BOX[3]:
            line(d, [(PL_BOX[0], py), (PL_BOX[0] + 6, py)], TXT, 1.0)
            txt(d, PL_BOX[0] + 8, py - 8, 'Y %d' % yv, 'body_b', 7.4, SUB, 'la')
    # scale bar
    bx, by = PX(300), PY(120)
    for i in range(5):
        rect(d, bx + i * 40, by, bx + (i + 1) * 40, by + 8, fill=TXT if i % 2 == 0 else (243, 200, 107), outline=(28, 15, 46), width=0.8)
    for i, lab in ((0, '0'), (5, '40 m')):
        txt(d, bx + i * 40, by - 9, lab, 'body_b', 8.6, TXT, 'mm')
    txt(d, bx + 200, by + 4, 'plan scale · 5 px = 1 m · north up · X = east · Y = south', 'body_i', 8.0, SUB, 'lm')
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], outline=(122, 94, 138), width=1.8)


def draw_plan(d):
    plan_water(d)
    plan_beach(d)
    plan_promenade(d)
    plan_nacre_heights(d)
    plan_coast(d)
    plan_tidal(d)
    plan_park(d)
    plan_city_mini(d)
    plan_rulers(d)
    txt(d, 60, 3862, 'BOTTOM FLOOR · NACRE SHORE · north up · existing coast map and rotated Freeride Pier in true metres · new pieces are proposed', 'body_b', 10.6, (243, 200, 107), 'la', spacing=0.4)


# =====================================================================
# right column panels
# =====================================================================
def panel_title(d, x, y, s):
    txt(d, x, y, s, 'body_b', 11.2, (243, 200, 107), 'la', spacing=0.5)
    line(d, [(x, y + 17), (x + 900, y + 17)], (86, 62, 58), 1.1)


def draw_section(d, x, y):
    panel_title(d, x, y, 'SECTION · looking north at the stair · west → east · vertical ×3')
    x0, yb = x + 34, y + 330
    sx, sy = 4.2, 12.6
    mx = lambda m: x0 + m * sx
    my = lambda m: yb - m * sy
    # sea / sand
    rect(d, mx(0), my(-0.8), mx(20), yb + 8, fill=BAY)
    poly(d, [(mx(20), my(-0.45)), (mx(54), my(-0.45)), (mx(54), my(0)), (mx(20), my(0))], fill=(243, 216, 164))
    line(d, [(mx(20), my(-0.45)), (mx(54), my(-0.45))], (238, 226, 240), 1.4)
    line(d, [(mx(0), my(0)), (mx(196), my(0))], (120, 96, 130), 1.0)
    # boardwalk, shop (two storeys)
    rect(d, mx(54), my(0), mx(70), my(-0.25), fill=BOARD)
    rect(d, mx(70), my(0), mx(102), my(4.2), fill=(217, 169, 218), outline=(28, 15, 46), width=1.2)
    rect(d, mx(70), my(4.2), mx(102), my(8.4), fill=(166, 224, 222), outline=(28, 15, 46), width=1.2)
    txt(d, mx(86), my(2.1), 'SHOP · 32 m deep', 'body_b', 8.0, (28, 15, 46), 'mm')
    txt(d, mx(86), my(6.3), 'UPSTAIRS +4.2…+8.4 m', 'body_b', 7.8, (28, 15, 46), 'mm')
    rect(d, mx(102), my(0), mx(110), my(-0.25), fill=PAVE_DK)
    # Moon Basin Apartments tower (X 114..124.08), roof +16.0
    rect(d, mx(114), my(0), mx(124.08), my(16.0), fill=(239, 198, 216), outline=(28, 15, 46), width=1.2)
    rect(d, mx(124.08), my(11.0), mx(125.4), my(15.0), fill=(243, 200, 107), outline=(28, 15, 46), width=0.8)
    vtxt(d, mx(119), my(7.5), 'MOON BASIN APTS', 'body_b', 7.4, (28, 15, 46), spacing=0.6)
    # alien hill (124..137)
    pts = [(mx(125.4), my(0))]
    for i in range(1, 14):
        tt = i / 13
        hm = 7.5 * math.sin(math.pi * tt) ** 0.8
        pts.append((mx(125.4 + 11.6 * tt), my(hm)))
    pts += [(mx(137), my(0))]
    poly(d, pts, fill=HILL2, outline=(20, 50, 46), width=1.2)
    for (hx, hh) in [(127.5, 3.6), (129.8, 5.6), (132.2, 6.2), (134.8, 3.8)]:
        hx_px, hy_px = mx(hx), my(hh)
        for a in range(5):
            an = a * math.tau / 5
            line(d, [(hx_px, hy_px), (hx_px + 10 * math.cos(an), hy_px - 10 * math.sin(an))], (200, 240, 200), 1.3)
        circle(d, hx_px, hy_px, 3.6, fill=(226, 150, 224), outline=(20, 50, 46), width=0.8)
    txt(d, mx(131), my(9.0), 'ALIEN BOTANICAL HILL', 'body_b', 7.6, (160, 226, 182), 'mm', spacing=0.3)
    # tile walkway with the stair rising to +12.0
    rect(d, mx(137), my(0), mx(150), my(-0.25), fill=CHECK_A, outline=(28, 15, 46), width=0.8)
    rect(d, mx(143.3), my(0), mx(150), my(CITY_Y), fill=(206, 178, 162), outline=(56, 36, 52), width=1.2)
    n = 12
    for i in range(1, n):
        y1 = my(CITY_Y * i / n)
        line(d, [(mx(143.3), y1), (mx(150), y1)], (74, 50, 62), 0.9)
    vtxt(d, mx(141.7), my(2.4), 'TILE WALKWAY', 'body_b', 6.8, (60, 36, 60), spacing=0.5)
    # first-floor city deck +12.0
    rect(d, mx(150), my(CITY_Y), mx(196), my(CITY_Y - 1.6), fill=(76, 128, 143), outline=(28, 15, 46), width=1.2)
    rect(d, mx(150), my(CITY_Y - 1.6), mx(196), my(CITY_Y - 2.3), fill=(233, 189, 98))
    txt(d, mx(173), my(CITY_Y + 2.0), 'FIRST FLOOR · LIDO MILE CITY', 'body_b', 8.8, TXT, 'mm', spacing=0.4)
    txt(d, mx(173), my(CITY_Y + 3.6), 'y +12.0 m · version 1 layout, unchanged (345.2 × 55 m)', 'body_i', 7.8, SUB, 'mm')
    # labels under the ground line
    for (xm, lab) in [(10, 'the bay −0.8 m'), (37, 'Lido Beach −0.45 m'), (62, 'boardwalk'), (108, 'lane'), (146.6, 'stair 6.72 m wide · +12.0 m')]:
        txt(d, mx(xm), yb + 16, lab, 'body_b', 7.4, TXT, 'ma')
    vtxt(d, mx(119), my(16.0) - 8, '+16.0 m', 'body_b', 7.2, (226, 180, 220), spacing=0.3)
    # height ticks
    for hm in (0, 4.2, 8.4, 12.0, 16.0):
        line(d, [(x0 - 6, my(hm)), (x0, my(hm))], SUB, 1.0)
        txt(d, x0 - 9, my(hm), '+%.1f' % hm, 'body_b', 7.4, SUB, 'rm')


def draw_shops_panel(d, x, y):
    panel_title(d, x, y, 'THE EIGHT SHOPS · DOUBLED · v2c 13–18 m deep → v3 32 m deep, fronts ×2')
    yy = y + 30
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        two = sh['key'] in TWO_ROOM
        rect(d, x, yy, x + 900, yy + 128, fill=(36, 22, 54), outline=(70, 50, 86), width=1.0, r=6)
        rect(d, x + 10, yy + 10, x + 120, yy + 118, fill=col, outline=(28, 15, 46), width=1.2, r=5)
        tcol = ink_on(col)
        circle(d, x + 30, yy + 30, 12, fill=(28, 15, 46), outline=(243, 200, 107), width=1.2)
        txt(d, x + 30, yy + 30, str(sh['n']), 'body_b', 11.0, (243, 200, 107), 'mm')
        txt(d, x + 65, yy + 68, '%d m' % int(y1 - y0), 'serif_b', 21, tcol, 'mm')
        txt(d, x + 65, yy + 86, 'front', 'body_i', 8.2, tcol, 'mm')
        txt(d, x + 65, yy + 98, '× 32 m deep', 'body_b', 8.0, tcol, 'mm')
        txt(d, x + 136, yy + 12, sh['name'], 'serif_b', 17, TXT, 'la', spacing=0.3)
        txt(d, x + 136, yy + 37, sh['kind'], 'body_b', 9.6, SUB, 'la')
        q = QUARTERS[sh['quarter']]
        txt(d, x + 136, yy + 53, '%s · Y %d–%d m · %s' % (q['name'], y0, y1, ('2 rooms + upstairs' if two else 'one room, single storey')), 'body_b', 9.2, (243, 200, 107), 'la')
        txt(d, x + 136, yy + 69, sh['short'], 'body_i', 9.0, TXT, 'la')
        txt(d, x + 136, yy + 85, 'sound: ' + sh['sound_short'], 'body', 8.8, SUB, 'la')
        # size growth bar: v2c width -> v3 width
        w2 = int(y1 - y0) // 2
        rect(d, x + 136, yy + 100, x + 136 + w2 * 4, yy + 110, fill=(120, 90, 140), r=2)
        txt(d, x + 136 + w2 * 4 + 6, yy + 105, 'v2c %d m' % w2, 'body', 8.0, SUB, 'lm')
        rect(d, x + 136, yy + 112, x + 136 + (y1 - y0) * 4, yy + 122, fill=(243, 200, 107), r=2)
        txt(d, x + 136 + (y1 - y0) * 4 + 6, yy + 117, 'v3 %d m ×2' % int(y1 - y0), 'body_b', 8.0, TXT, 'lm')
        yy += 136


def draw_palette_panel(d, x, y):
    panel_title(d, x, y, 'QUARTER PALETTES · THE SAND LINE (north → south on the plan)')
    yy = y + 32
    for key in ('artisan', 'pop', 'water', 'freeride'):
        q = QUARTERS[key]
        txt(d, x, yy, q['name'], 'body_b', 10.2, TXT, 'la')
        txt(d, x + 220, yy, q['use'], 'body', 9.2, SUB, 'la')
        for i, c in enumerate(q['rgb']):
            rect(d, x + 560 + i * 44, yy - 2, x + 600 + i * 44, yy + 16, fill=c, outline=(240, 230, 210), width=0.8, r=3)
        yy += 30
    txt(d, x, yy + 6, 'Coastal Symphony: Composite (storefront layers) · Solo (one story) · Ambient (surroundings) · Silent Detail (hidden at night)', 'body_i', 8.8, SUB, 'la')
    # sand strip
    sy = yy + 34
    txt(d, x, sy - 16, 'SAND · black at Coonglove & Glass → violet → pink → shell → pale gold at the Lido', 'body_b', 9.2, (243, 200, 107), 'la')
    n = 180
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        yb = PROM_Y0 + t0 * (520 - PROM_Y0)
        col = sand_at(yb)
        rect(d, x + i * 5, sy, x + (i + 1) * 5 + 1, sy + 26, fill=col)
    rect(d, x, sy, x + n * 5, sy + 26, outline=(28, 15, 46), width=1.2)
    for (ym, lab) in [(37, 'black · cove'), (150, 'violet'), (250, 'pink'), (360, 'shell'), (510, 'pale gold · Lido')]:
        px = x + (ym - PROM_Y0) / (520 - PROM_Y0) * n * 5
        line(d, [(px, sy + 26), (px, sy + 32)], TXT, 1.0)
        txt(d, px, sy + 35, lab, 'body_b', 7.8, TXT, 'ma')
        txt(d, px, sy + 46, 'Y %d' % ym, 'body', 7.4, SUB, 'ma')


def draw_notes_panel(d, x, y):
    panel_title(d, x, y, 'WHAT IS MEASURED · WHAT IS NEW · GATES · OPEN QUESTIONS')
    yy = y + 30
    blocks = [
        ((141, 241, 207), 'MEASURED, NOT MOVED', [
            'Coast room: Coastal Alley, East Pier (arcade pier) x 3.435–26, z 10.375–17.045; Eastern Pier decks x 26–53.39, z 11.74–24.40; Black Sand Cove polygon; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), west door (58, 19.21), garden door (66.9, 13.71); the Sig (55.65, 25.85).',
            'Park: x −108..108, z −520..306 (90.72 × 346.92 m). Nacre Heights: Moon Basin Apartments x −134..−110, z 174..292 (roof 38 units = 16.0 m), tile avenue x −80..−48 (13.44 m wide), gate z 309, six towers, Lido Beach z −518..−432, checker terrace, opal pavilion, lifeguard tower, Motel Nacre, five bowls, four hills, three edge towers.',
            'Coonglove & Glass stays at its current size now. A future enlargement is open (N15).',
        ]),
        ((243, 200, 107), 'NEW IN VERSION 3 (PROPOSED)', [
            'Nacre Promenade: deck X 54–110 m, Y 36.74–510 (473 m long, 56 m deep: boardwalk 16 + shops 32 + back lane 8). Coast seam at Y 36.74 (cove south edge z 36.74).',
            'Shops doubled: fronts 44–56 m (was 22–28 m), 32 m deep (was 13–18 m). Little Ritual, Unfinished Things, The Molting Room and Pelagic Commons: 2 rooms + upstairs (+4.0 m).',
            'Nacre Heights block X 114–163.56, Y 250–358.36. Stair X 140.04–146.76 (6.72 m = half the walkway), Y 300.4–322.0, rise +12.0 m to the first floor. Alien botanical hill frames the stair at X 124–140 and 148–164.',
            'Freeride Pier skatepark turned 90°: X 30–376.92 (346.92 m), Y 520–610.72 (90.72 m), on the beach south of the promenade. The Tidal Lido (tide pools, floating stage, night market) replaces the v2 sports-park plot at X 14–50, Y 388–458.',
        ]),
        ((166, 214, 250), 'GATES · ENTER THE PARK FROM THE BEACH', [
            'G1 Cove Gate stays on the cove at world (77, 21.5). G2..G7 sit on the park north edge (Y 520, park x 108 line) at their true park z: G2 X 65.0–71.0 · G3 128.0–132.0 · G4 235.4–240.4 · G5 260.4–263.4 · G6 322.4–327.4 · G7 370.9–375.2. Park entry by board, as before; walking is free on the beach and promenade.',
        ]),
        ((247, 196, 217), 'OPEN QUESTIONS (N13–N17)', [
            'N13. Where does the stair land on the first floor (city v 0..55, u 0..345.2)? Plan A leaves it open. N14. First-floor height: +12.0 m is proposed (v2 used +7.0 m). N15. Enlarge Coonglove & Glass later? N16. Plan B: whole Freeride Pier park (with Nacre Heights) rotated 90° at the south, promenade reaching the real Lido Beach at its west end. N17. The Tidal Lido: keep the name and the three pieces?',
        ]),
    ]
    for col, head, items in blocks:
        txt(d, x, yy, head, 'body_b', 10.0, col, 'la', spacing=0.4)
        yy += 16
        for it in items:
            for ln in wrap(d, '• ' + it, 'body', 9.4, 895, spacing=0.1):
                txt(d, x, yy, ln, 'body', 9.4, TXT, 'la')
                yy += 14.4
            yy += 3
        yy += 6


# =====================================================================
# build
# =====================================================================
VARIANTS = {
    'a': ('A', 'THE STAIR AT NACRE HEIGHTS', 0.0),
    'b': ('B', 'NACRE HEIGHTS BESIDE THE PARK', 146.0),
}


def build(variant='a'):
    global VARIANT, VARIANT_NAME, NH_DY
    VARIANT, VARIANT_NAME, NH_DY = VARIANTS[variant]
    canvas = Image.new('RGBA', (W * SS, H * SS), BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d)
    draw_insets(d)
    draw_plan(d)
    rx0 = 1950
    draw_section(d, rx0, 782)
    draw_shops_panel(d, rx0, 1180)
    draw_palette_panel(d, rx0, 2320)
    draw_notes_panel(d, rx0, 2870)
    # footer
    line(d, [(60, 3922), (2860, 3922)], (86, 62, 58), 1.2)
    txt(d, 60, 3934,
        'NACRE PROMENADE · VERSION 3 · PLAN %s · 26 DEC 2026 · PLAN ONLY — no game code, data, test or version 1 map changed · ' % VARIANT +
        'version 1 (docs/lido-mile-map.png) and the v2 plans stay for comparison · measured pieces use the real game coordinates',
        'body', 10.0, (154, 134, 174), 'lm', spacing=0.2)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, 'lido-mile-map-v3%s.png' % variant)
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    keys = [k.lower() for k in argv] or ['a', 'b']
    for key in keys:
        if key not in VARIANTS:
            raise SystemExit('unknown plan %r (use a or b)' % key)
        out = build(key)
        print('wrote %s (%d x %d): version 3, plan %s' % (os.path.relpath(out, os.getcwd()), W, H, key.upper()))


if __name__ == '__main__':
    main()
