"""Redraw the Nacre Promenade map plans, version 8 (docs/lido-mile-map-v8.png).

Version 8 follows the creator's notes of 27 Dec 2026 (seventh pass, after v7):
  * real park metres: the Freeride Pier heights are given in real metres,
    park unit x 0.42 m (PARK_SCALE in mobility/rooftop-course.js). v6 and v7
    printed park roof heights in park units and called them metres; v8 corrects
    them (Signal Spire 8.65 m, Slush House / Pirate TV / Dreampunk Relay 7.81 m,
    Lido lifeguard tower 8.82 m, opal pavilion 3.61 m, colonnade 7.06 m);
  * a new fourth panel, the clearance view: a north-looking elevation of
    Freeride Pier and Nacre Heights against the +16.0 m first floor, with
    clearance arrows and a height ladder of every real piece. Result: nothing
    in the park reaches +16.0 m; the tallest piece, the Nacre Riviera west hill,
    is 9.66 m -> 6.34 m clear;
  * the glass house in the mini skatepark (Kelp House) and everything from v7
    and v6 stay.

Sheet: two plans stacked, north up, plan scale 4 px = 1 m, then the vertical
view, then the clearance view. Plan only: no game code, data, test or earlier
map changed. Run from the repo:

    python tools/make-promenade-v8.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
"""
import math
import os

from PIL import Image, ImageDraw

from promenade_kit import (QUARTERS, SHOPS, sand_color, rect, line, dashed, circle, ellipse,
                           poly, txt, vtxt, tag, wrap)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')

W, H = 3950, 8340
SS = 2

# ---------- palette ----------
BG = (26, 13, 43)
BAY = (20, 44, 72)
BAY_L = (34, 70, 104)
AIR = (16, 11, 30)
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
GREEN_FILL, GREEN_LINE = (28, 94, 78), (127, 224, 194)
TERR = (238, 218, 198)
LIME, MAGENTA, SKY = (164, 245, 59), (229, 62, 172), (81, 121, 232)
TXT = (246, 231, 200)
SUB = (185, 167, 201)
GOLD = (243, 200, 107)
MINT = (141, 241, 207)
LIDO = (40, 86, 108)
LIDO_LT = (58, 116, 138)
LIDO_DK = (22, 50, 72)
SHELL_FILL = (240, 232, 214)
CONC = (226, 222, 214)
PAD_LIME = (164, 245, 59)
PAD_PINK = (255, 95, 168)
XENO_G = (34, 132, 108)
XENO_L = (127, 224, 194)

# ---------- plan frame (north up: X east, Y south, metres) ----------
S3 = 4.0
FR_X0, FR_X1, FR_Y0, FR_Y1 = -340.0, 380.0, 0.0, 664.0
PLAN_W = int((FR_X1 - FR_X0) * S3)
PLAN_H = int((FR_Y1 - FR_Y0) * S3)
P1_TOP = 344
P2_TOP = P1_TOP + PLAN_H + 84
P3_TOP = P2_TOP + PLAN_H + 84
P3_H = 1120
P4_TOP = P3_TOP + P3_H + 84
P4_H = 1180
FOOT_Y = P4_TOP + P4_H + 56
OX, OY = 60.0 - FR_X0 * S3, float(P1_TOP)
PL_BOX = (60, P1_TOP, 60 + PLAN_W, P1_TOP + PLAN_H)
XR = 60 + PLAN_W + 50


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
               (74.167, 36.738), (53.14, 36.738)]
COAST_DECKS = [(26.0, 51.3333, 11.7378, 15.6822), (47.5556, 51.3333, 15.6822, 22.0711),
               (45.3889, 53.3889, 22.0711, 24.4044)]
EAST_PIER = (3.435, 26.0, 10.375, 17.045)
ARCADE = (5.0, 24.5, 11.4, 16.2)
GLASS = (58.0, 74.0, 13.71, 33.71)
GLASS_WEST_DOOR = (58.0, 19.21)
GLASS_GARDEN_DOOR = (66.9, 13.71)
SIG = (55.65, 25.85)
MOON_POOL = (68.0, 29.71, 2.5)

# ---------- real data: Freeride Pier (rooftop-course.js; park units x 0.42 m) ----------
K = 0.42
PARK_X0, PARK_X1 = -108.0, 108.0
PARK_Z0, PARK_Z1 = -520.0, 306.0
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
              ('Chromatide serpentine', -38, 44, -412, -262, 20), ('Tide pool', -60, -36, -110, -84, 8),
              ('Clamshell bowl', 30, 58, -120, -96, 8)]
PARK_HILLS = [(62, 98, 51, 105), (64, 106, -334, -250), (-104, -64, -478, -438), (64, 102, -484, -440)]
PARK_TOWERS = [('Signal Spire', 100, 108, -124, -44, 20.6), ('Pirate TV', 100, 108, -40, 32, 18.6),
               ('Nacre Gate', 100, 108, 68, 120, 16.0), ('Dreampunk Relay', 86, 108, 224, 300, 18.6)]
PARK_GATES = [('G2', 208.4, 222.7), ('G3', 60.8, 70.3), ('G4', -183.3, -195.2), ('G5', -242.8, -249.7),
              ('G6', -390.4, -402.3), ('G7', -506.0, -516.0)]

# ---------- real data: park edge (true park units x 0.42 m), used by the plan ----------
PARK_PLAN_X0 = -292.08        # park z -520 at plan X -292.08 (old north end -> west tip)
PARK_PLAN_Y_EDGE = 610.72     # park x -108 at plan Y 610.72 (old west edge -> south edge)


def prx(z):
    """Freeride Pier park, version 6: reflected on the X axis from v5 and moved west.
    Plan X = -292.08 + (z + 520) * 0.42: old north (z 306) -> east end X 54.84,
    old south (z -520, Nacre Riviera / Lido shore) -> west tip X -292.08."""
    return PARK_PLAN_X0 + (z - PARK_Z0) * K


def pry(x):
    """Freeride Pier park, version 6: plan Y = 610.72 - (x + 108) * 0.42.
    Old east edge (x 108, the gates) -> north edge Y 520; old west edge -> south edge Y 610.72."""
    return PARK_PLAN_Y_EDGE - (x - PARK_X0) * K


PARK_Y0 = pry(PARK_X1)                               # 520.0  (north edge, gates)
PARK_Y1 = pry(PARK_X0)                               # 610.72 (south edge)
PARK_PX0, PARK_PX1 = prx(PARK_Z0), prx(PARK_Z1)      # -292.08 .. 54.84

# ---------- Nacre Heights, attached at the park east end (same reflection) ----------
NH_X0, NH_X1 = prx(304), prx(432)                    # 54.0 .. 107.76
NH_Y0, NH_Y1 = pry(112), pry(-112)                   # 518.32 .. 612.40
APT_X0, APT_X1 = prx(NH_APTS[2]), prx(NH_APTS[3])    # -0.6 .. 48.96
APT_Y0, APT_Y1 = pry(NH_APTS[0]), pry(NH_APTS[1])    # 611.56 .. 621.64  (at the south)
AV_X0, AV_X1 = NH_X0, prx(NH_AVENUE[3])              # 54.0 .. 106.92 (z 304..430)
AV_Y0, AV_Y1 = pry(NH_AVENUE[1]), pry(NH_AVENUE[0])  # 585.52 .. 598.96
GATE_X = prx(NH_GATE[2])                             # 56.10
GATE_Y0, GATE_Y1 = pry(NH_GATE[1]), pry(NH_GATE[0])  # 578.38 .. 606.10
LIDO_SHORE_X = (prx(-518), prx(-432))                # -291.24 .. -255.12 (park Lido beach)
LIDO_SEA_X = prx(-500)                               # -283.68 (shore bank to the sea)
FORECOURT = (NH_X0, NH_X1, 510.0, NH_Y0)             # steps from the promenade south end

# ---------- doubled shops (first floor behind the promenade) ----------
SHOP_X0, SHOP_X1 = 70.0, 102.0
SHOP_SPANS = [(44, 96), (104, 152), (160, 204), (212, 256), (272, 320), (328, 376), (384, 436), (444, 500)]
TWO_ROOM = {'ritual', 'unfinished', 'molting', 'pelagic'}
LANES = [(96, 104), (152, 160), (204, 212), (256, 272), (320, 328), (376, 384), (436, 444)]
PROM_Y0, PROM_Y1 = 36.74, 510.0
PROM_X0, PROM_X1 = 54.0, 110.0
BOARD_X1 = 70.0
TOP_Y = 16.0
CITY_X0, CITY_U0 = 114.0, 36.74
CITY_W, CITY_L = 55.0, 345.2

# ---------- new: the stair (Nacre Plaza lane, X 70..102, Y 260.64..267.36) ----------
STAIR_X = (70.0, 102.0)
STAIR_Y = (260.64, 267.36)

# ---------- new: Tidal Lido, Sunset Courts, beach, peninsula ----------
COURTS = (-18.0, 30.0, 368.0, 448.0)
POOL = (120.0, 148.0, 452.0, 490.0)                  # communal waterfront pool, first floor


def chaikin(pts, it=2):
    """Smooth a polyline with corner cutting; both ends stay fixed."""
    for _ in range(it):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            out.append((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25))
            out.append((a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75))
        out.append(pts[-1])
        pts = out
    return pts


def chaikin_closed(pts, it=2):
    """Smooth a closed polygon with corner cutting."""
    for _ in range(it):
        out = []
        n = len(pts)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            out.append((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25))
            out.append((a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75))
        pts = out
    return pts


def path_len(pts, closed=False):
    seq = pts + [pts[0]] if closed else pts
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(seq, seq[1:]))


def along(pts, frac):
    """Point and heading at a fraction of the arc length of a polyline (metres)."""
    segs = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]
    s = frac * sum(segs)
    for i, ((a, b), d) in enumerate(zip(zip(pts, pts[1:]), segs)):
        if s <= d or i == len(segs) - 1:
            f = 0.0 if d == 0 else min(1.0, s / d)
            return a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, math.atan2(b[1] - a[1], b[0] - a[0])
        s -= d
    return pts[-1][0], pts[-1][1], 0.0


def offset_path(pts, dist):
    out = []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(dx, dy) or 1.0
        out.append((x - dy / ln * dist, y + dx / ln * dist))
    return out


def shoelace(pts):
    a = 0.0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        a += x0 * y1 - x1 * y0
    return abs(a) / 2.0


def qcurve(p0, p1, p2, n=16):
    out = []
    for i in range(n + 1):
        u = i / float(n)
        a, b, c = (1 - u) ** 2, 2 * (1 - u) * u, u ** 2
        out.append((a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]))
    return out


# ---------- new in v7: the Tidal Lido grows into a curling wave ----------
# Outer edge (north-east tip -> along the shore -> south arm -> lip) then the
# inner edge back (the courtyard that holds the Sunset Courts, open east).
LIDO_OUT = [(46, 322), (36, 308), (12, 300), (-14, 300), (-40, 306), (-64, 316), (-83, 332),
            (-94, 352), (-98, 376), (-99, 402), (-96, 428), (-87, 450), (-72, 466), (-50, 476),
            (-24, 480), (2, 480), (24, 475), (40, 469), (44, 466)]
LIDO_IN = [(40, 464), (28, 460), (8, 457), (-10, 455), (-20, 450), (-25, 442), (-26, 430),
           (-26, 410), (-26, 390), (-25, 374), (-20, 364), (-8, 360), (10, 359.5), (28, 358),
           (40, 353), (46, 347)]
LIDO_POLY = chaikin(LIDO_OUT + LIDO_IN, 2)
LIDO_AREA = shoelace(LIDO_OUT + LIDO_IN)                      # m2
LIDO_HECT = LIDO_AREA / 10000.0
LIDO_RATIO = LIDO_AREA / (48.0 * 86.0)

# Flow Track: closed pump-track loop in the Flow Yard (west body, north half)
FLOW_CTRL = [(-82, 358), (-66, 354), (-48, 356), (-36, 366), (-32, 382), (-38, 396),
             (-54, 402), (-72, 400), (-86, 390), (-90, 374)]
FLOW = chaikin_closed(FLOW_CTRL, 2)
FLOW_LEN = int(round(path_len(FLOW, closed=True)))

# Boost Run: 5 m hoverboard sightseeing track, open path Tidegate -> deck lip
BOOST_CTRL = [(47, 342.5), (33, 343.5), (14, 345.5), (-6, 345), (-20, 340.5), (-31, 346),
              (-35, 364), (-35.5, 384), (-37, 402), (-39.5, 420), (-42.5, 436), (-42, 448),
              (-36, 457.5), (-20, 460.5), (2, 461.5), (22, 462), (34, 462.5), (39, 463)]
BOOST = chaikin(BOOST_CTRL, 2)
BOOST_LEN = int(round(path_len(BOOST)))
BOOST_W = 5.0
PAD_FRACS = [0.045, 0.13, 0.215, 0.30, 0.42, 0.56, 0.70, 0.84, 0.94]
PAD_COUNT = len(PAD_FRACS)

# Tide Lagoon (three pools, two of them open water; the third holds the stage)
POOL1 = chaikin([(-88, 409), (-78, 407), (-66, 408), (-58, 413), (-56, 421), (-60, 430),
                 (-72, 434), (-86, 432), (-91, 422)], 2)
POOL2 = chaikin([(-84, 438), (-76, 436.5), (-68, 440), (-66, 446), (-70, 451), (-78, 452),
                 (-84, 447)], 2)
STAGE = (-55.0, 446.0)
STAGE_POOL_R = 8.0
STAGE_R = 5.0

# Xenoflora beds (south arm) and patches on the open sand north of the Lido
XENO_BEDS = [
    chaikin([(-34, 468), (-24, 466.5), (-13, 468), (-11, 475.5), (-21, 478), (-32, 476.5)], 2),
    chaikin([(-7, 467.5), (4, 467), (11, 469), (9, 475.5), (-2, 477.5), (-8, 474.5)], 2),
    chaikin([(15, 467), (24, 466), (30, 467), (29, 471), (21, 473), (15, 471.5)], 2),
]
XENO_PATCHES = [(40.0, 256.0, 6.0), (30.0, 214.0, 5.2), (15.0, 172.0, 4.6)]

# Shell pavilions on the north arm (after the creator's shell reference)
KELP_H = chaikin([(-22, 306), (-13, 302.5), (-2, 303), (5, 309), (5, 321), (1, 331),
                  (-10, 333.5), (-19, 329), (-23, 318)], 2)
BARREL = chaikin([(9, 309), (15, 304.8), (22, 305.2), (27, 311), (27.5, 322), (24, 329.5),
                  (17, 331.5), (10.5, 328), (7.5, 318)], 2)
BOWL = (17.5, 319.0, 7.0, 6.2)
FAN_APEX = (45.0, 338.0)
FAN_PTS = [(FAN_APEX[0] + 19.5 * math.cos(math.radians(a)), FAN_APEX[1] + 19.5 * math.sin(math.radians(a)))
           for a in (188, 206, 224, 242, 262)]


# Shoreline control points (X, Y), north (cove) to south and around the peninsula:
# Lido Beach west shore (out to X -106), the bay corner at (-78, 494), the peninsula
# north shore, the west tip (hugging the park Lido Beach), the south shore and the
# east corner of Nacre Heights, back up to the promenade east edge.
SHORE_CTRL = [(52.5, 36.74), (47, 58), (36, 88), (20, 122), (-2, 156), (-30, 192), (-58, 230),
              (-82, 272), (-97, 318), (-105, 364), (-106, 408), (-100, 448), (-88, 478), (-78, 494),
              (-90, 501), (-112, 506), (-140, 509), (-175, 511), (-215, 512), (-255, 512), (-280, 513),
              (-292, 519), (-296, 530), (-298, 548), (-298, 566), (-296, 586), (-292, 602),
              (-284, 618), (-266, 630), (-240, 638), (-205, 644), (-165, 648), (-120, 650),
              (-70, 651), (-20, 649), (25, 644), (65, 638), (95, 631), (108, 624), (112, 616),
              (111, 606), (110, 595)]
SHORE_SMOOTH = chaikin(SHORE_CTRL, 2)
SAND_POLY = SHORE_SMOOTH + [(110.0, 510.0), (54.0, 510.0), (54.0, 36.74)]
BEACH_PTS = [(y, x) for (x, y) in SHORE_SMOOTH if y <= 494.5]


def shore_x(y):
    pts = BEACH_PTS
    if y <= pts[0][0]:
        return pts[0][1]
    if y >= pts[-1][0]:
        return pts[-1][1]
    for (y0, x0), (y1, x1) in zip(pts, pts[1:]):
        if y0 <= y <= y1 and y1 > y0:
            t = (y - y0) / (y1 - y0)
            return x0 + (x1 - x0) * t
    return pts[-1][1]


def sand_at(y):
    u = (y - PROM_Y0) / (520.0 - PROM_Y0) * 346.0
    return sand_color(max(0.0, min(346.0, u)))


def in_poly(x, y, pts):
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside


# =====================================================================
# header and top band
# =====================================================================
def draw_header(d):
    txt(d, 60, 20, 'THE LIDO MILE · NACRE PROMENADE', 'serif_b', 44, TXT, 'la', spacing=1.3)
    txt(d, 62, 84, 'VERSION 8 · REAL PARK METRES · CLEARANCE VIEW: THE +16.0 m FIRST FLOOR OVER FREERIDE PIER', 'serif_b', 31, GOLD, 'la', spacing=1.2)
    txt(d, 62, 130,
        'Built from v7: park heights corrected to real metres (park units × 0.42 m) and a new fourth panel, the clearance view — a north-looking elevation of Freeride Pier and Nacre Heights against the +16.0 m first floor, plus a height ladder · '
        'north up, plan scale 4 px = 1 m · frame X −340…380 m, Y 0…664 m · '
        'existing coast map, Freeride Pier and Nacre Heights in true metres · 27 Dec 2026 · plan only, not built',
        'body', 10.2, SUB, 'la', spacing=0.2)
    line(d, [(60, 152), (3890, 152)], (86, 62, 58), 1.4)


def _block(d, x, y, items, width, size=10.0):
    yy = y
    for ln in items:
        for s in wrap(d, ln, 'body', size, width, spacing=0.15):
            txt(d, x, yy, s, 'body', size, TXT, 'la')
            yy += 14.6
        yy += 3
    return yy


def draw_change_block(d):
    y = 170
    txt(d, 60, y, 'WHAT CHANGED FROM V7 · THE CREATOR’S NOTES OF 27 DEC (SEVENTH PASS)', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    _block(d, 60, y + 20, [
        '1 · Real park metres. Every park height now uses the real scale: park unit × 0.42 m (PARK_SCALE in mobility/rooftop-course.js). v6 and v7 printed park roof heights in park units and called them metres. '
        'Corrected: Signal Spire 8.65 m (was +20.6 m), Pirate TV, Slush House and Dreampunk Relay 7.81 m (was +18.6 m), Lido lifeguard tower 8.82 m (was +21.0 m), opal pavilion 3.61 m with a colonnade of 7.06 m (was +8.6 / +16.8 m), '
        'Motel Nacre 2.94 m (was +7.0 m), Moonspire deck 3.78 m (was +9.0 m). Nacre Heights towers keep their values: 15.96–26.88 m.',
        '2 · New fourth panel: the clearance view. A north-looking elevation of Freeride Pier and Nacre Heights in real metres against the +16.0 m first floor, with clearance arrows and a height ladder of every real piece. '
        'Result: nothing in the park reaches +16.0 m. The tallest piece, the Nacre Riviera west hill, is 9.66 m — 6.34 m of clear air below the first floor. The first-floor plate (X 46–170) ends at Y 510, 10 m north of the park gates (Y 520).',
    ], 1350)
    _block(d, 1500, y + 20, [
        '3 · The glass house in the mini skatepark stays: the Kelp House glasshouse (X −23…5, Y 303–333, 8.8 m), Barrel Shell (9.0 m, the Barrel Bowl under it) and the Tidegate shade fan (7.5 m) at the promenade entry. '
        'The curling Tidal Lido, Flow Track, Boost Run, Tide Lagoon, Xenoflora beds and the vertical view (panel 3) stay as v7. The first floor (+16.0 m), the shops, the pool and Lido Mile city stay as v6.',
        '4 · Moon Basin Apartments roof reads 15.96 m = 38 units × 0.42 — flush with the first floor (+16.0 m). The park, the coast room, the city and every earlier sheet stay unchanged.',
    ], 1350)
    # right: how to read
    xr = XR
    txt(d, xr, y, 'HOW TO READ THIS SHEET · VERSION 8', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    notes = ['Four panels, same frame (X −340–380 m, Y 0–664 m), north up. Plan 1: BOTTOM FLOOR (y 0). Plan 2: FIRST FLOOR (y +16.0 m). Panel 3: VERTICAL VIEW — two sections through the Tidal Lido, promenade, shops and city. '
             'Panel 4: CLEARANCE VIEW — the north-looking elevation and height ladder of Freeride Pier and Nacre Heights in real metres, under the +16.0 m first floor.',
             'Existing pieces (coast room, Freeride Pier, Nacre Heights, Moon Basin Apartments) keep their measured layout. New pieces are proposals (N22–N35).',
             'Version 1, the v2 plans, v3a/v3b, v4, v5, v6 and v7 stay on the shelf for comparison. Nothing is decided.']
    yy = y + 20
    for ln in notes:
        for s in wrap(d, '• ' + ln, 'body', 9.2, 860, spacing=0.1):
            txt(d, xr, yy, s, 'body', 9.2, TXT, 'la')
            yy += 13.6
    return yy


# =====================================================================
# shared pieces
# =====================================================================
# =====================================================================
# shared pieces
# =====================================================================
def draw_coast(d, cx, cy, sc, big, alpha=255):
    rect(d, cx(-4), cy(3), cx(80), cy(40), fill=BAY, r=4, alpha=alpha)
    for i in range(6):
        z = 7.5 + i * 5.2
        dashed(d, [(cx(-2), cy(z)), (cx(52), cy(z))], BAY_L, max(1.0, sc * 0.14), dash=sc * 1.6, gap=sc * 1.4, alpha=alpha)
    poly(d, [(cx(x), cy(z)) for x, z in COAST_SHORE], fill=SHORE_COL, outline=(128, 100, 118), width=max(0.8, sc * 0.1), alpha=alpha)
    for (a, b, c, e) in COAST_DECKS:
        rect(d, cx(a), cy(c), cx(b), cy(e), fill=COAST_DECK, outline=(190, 160, 200), width=max(0.7, sc * 0.08), alpha=alpha)
    rect(d, cx(EAST_PIER[0]), cy(EAST_PIER[2]), cx(EAST_PIER[1]), cy(EAST_PIER[3]), fill=COAST_DECK,
         outline=(190, 160, 200), width=max(0.7, sc * 0.08), alpha=alpha)
    rect(d, cx(ARCADE[0]), cy(ARCADE[2]), cx(ARCADE[1]), cy(ARCADE[3]), fill=(255, 179, 209), outline=(28, 15, 46), width=max(0.8, sc * 0.1), r=sc * 0.5, alpha=alpha)
    rect(d, cx(GLASS[0]), cy(GLASS[2]), cx(GLASS[1]), cy(GLASS[3]), fill=GLASS_FILL, outline=GLASS_LINE, width=max(1.0, sc * 0.13), r=sc * 0.4, alpha=alpha)
    circle(d, cx(MOON_POOL[0]), cy(MOON_POOL[1]), MOON_POOL[2] * sc, fill=(36, 70, 104), outline=GLASS_LINE, width=max(0.7, sc * 0.08), alpha=alpha)
    for (px, pz) in (GLASS_WEST_DOOR, GLASS_GARDEN_DOOR):
        circle(d, cx(px), cy(pz), max(2.0, sc * 0.45), fill=GOLD, outline=(28, 15, 46), width=1.0, alpha=alpha)
    circle(d, cx(SIG[0]), cy(SIG[1]), max(2.2, sc * 0.5), fill=MINT, outline=(28, 15, 46), width=1.0, alpha=alpha)
    if big:
        f = 7.4
        txt(d, cx(14.7), cy(13.8), 'STICKY GHOSTS ARCADE', 'body_b', f, (28, 15, 46), 'mm', spacing=0.2)
        txt(d, cx(66), cy(21.4), 'COONGLOVE & GLASS', 'body_b', f + 0.6, TXT, 'mm', spacing=0.3)
        txt(d, cx(66), cy(23.0), '16 × 20 m · x 58–74 · z 13.71–33.71', 'body', f - 1.0, TXT, 'ma')
        txt(d, cx(66), cy(31.6), 'Moon Pool', 'body_i', f - 1.6, (214, 228, 240), 'ma')
        txt(d, cx(42), cy(13.0), 'EASTERN PIER', 'body_b', f - 0.6, TXT, 'mm', spacing=0.4)
        txt(d, cx(62.5), cy(8.6), 'BLACK SAND COVE', 'body_b', f - 0.2, (240, 220, 232), 'mm', spacing=0.4)
        txt(d, cx(56), cy(28.6), 'the Sig (55.65, 25.85)', 'body_b', f - 2.2, (28, 15, 46), 'lm')


def plan_water(d, sub):
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], fill=BAY)
    yy = PL_BOX[1] + 16
    while yy < PL_BOX[3] - 8:
        dashed(d, [(PL_BOX[0] + 8, yy), (PL_BOX[2] - 8, yy)], BAY_L, 1.0, dash=18, gap=16, alpha=120)
        yy += 26
    txt(d, PX(215), PY(180), 'THE BAY', 'serif_b', 16, (120, 160, 196), 'mm', spacing=2.0)
    txt(d, PX(215), PY(193), sub, 'body_i', 8.4, (120, 160, 196), 'mm')
    txt(d, PX(-226), PY(246), 'THE OCEAN', 'serif_b', 14, (110, 150, 186), 'mm', spacing=2.0)
    txt(d, PX(-226), PY(258), 'open water west of Lido Beach and the peninsula', 'body_i', 8.2, (110, 150, 186), 'mm')


def sand_fill_poly(d, pts):
    """Fill a polygon (metres) with the vertical sand gradient (sand_at by Y)."""
    img = d._image
    w, h = img.size
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).polygon([(PX(x) * SS, PY(y) * SS) for x, y in pts], fill=255)
    grad = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    step = 4
    for yy in range(int(PL_BOX[1] * SS), int(PL_BOX[3] * SS) + step, step):
        ym = (yy / SS - OY) / S3
        gd.rectangle([0, yy, w, yy + step], fill=sand_at(ym) + (255,))
    img.paste(grad, (0, 0), mask)


def plan_beach(d):
    sand_fill_poly(d, SAND_POLY)
    shore_px = [(PX(x), PY(y)) for x, y in SHORE_SMOOTH]
    line(d, shore_px, (236, 242, 250), 6.0, 55)
    poly(d, [(PX(x), PY(y)) for x, y in SAND_POLY], outline=(242, 232, 244), width=2.0)
    line(d, shore_px, (250, 246, 250), 1.8, 170)
    for yy in (90, 200, 320, 470):
        sx = shore_x(yy)
        line(d, [(PX(sx), PY(yy)), (PX(sx) - 12, PY(yy))], (250, 236, 240), 1.1)
        txt(d, PX(sx) - 16, PY(yy) - 9, 'Y %d' % yy, 'body_b', 7.4, (226, 214, 232), 'ra')


def plan_speckles(d, n=1150, seed=7):
    cols_lo = [(217, 169, 218), (166, 224, 222), (120, 150, 200), (200, 170, 214)]
    cols_mid = [(247, 196, 217), (251, 227, 160), (166, 223, 203), (184, 186, 244)]
    cols_hi = [(255, 236, 190), (250, 214, 170), (242, 166, 182), (255, 246, 220)]
    s = seed
    placed = 0
    tries = 0
    while placed < n and tries < n * 14:
        tries += 1
        s = (s * 1103515245 + 12345) & 0x7fffffff
        x = -308 + (s % 10000) / 10000.0 * 424
        s = (s * 1103515245 + 12345) & 0x7fffffff
        y = 40 + (s % 10000) / 10000.0 * 616
        if not in_poly(x, y, SAND_POLY):
            continue
        if 54 <= x <= 110 and y <= 510:
            continue
        cols = cols_lo if y < 150 else (cols_mid if y < 330 else cols_hi)
        circle(d, PX(x), PY(y), 1.6 + (placed % 3) * 0.4, fill=cols[placed % 4], alpha=165)
        placed += 1


def plan_palapas(d):
    # 6 palapas along the shore north of the Lido, 2 south of it by the bay corner
    spots = [(shore_x(yy) + 9.0, float(yy)) for yy in (96, 130, 164, 198, 232, 262)]
    spots += [(-84.5, 470.0), (-76.0, 486.0)]
    for i, (xx, yy) in enumerate(spots):
        cx, cy = PX(xx), PY(yy)
        circle(d, cx + 2, cy + 3, 2.4 * S3, fill=(0, 0, 0), alpha=70)
        circle(d, cx, cy, 2.4 * S3, fill=(247, 196, 217) if i % 2 == 0 else (251, 227, 160), outline=(28, 15, 46), width=1.0)
        circle(d, cx, cy, 3.0, fill=(28, 15, 46))
    for (xx, yy) in ((40, 380), (44, 398), (40, 420), (44, 438)):
        cx, cy = PX(xx), PY(yy)
        circle(d, cx, cy, 2.3 * S3, fill=None, outline=GOLD, width=1.8)
        circle(d, cx, cy, 1.25 * S3, fill=None, outline=(255, 160, 90), width=1.2)
        circle(d, cx, cy, 4.0, fill=(255, 196, 120))


def _xeno_spots(d, pts, n, seed, r_dot=2.4):
    cols = [PAD_PINK, PAD_LIME, MINT, (255, 220, 150)]
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    cx, cy = (min(xs) + max(xs)) / 2.0, (min(ys) + max(ys)) / 2.0
    rx, ry = (max(xs) - min(xs)) / 2.0, (max(ys) - min(ys)) / 2.0
    s = seed
    for i in range(n):
        s = (s * 1103515245 + 12345) & 0x7fffffff
        ax = (s % 1000) / 1000.0 - 0.5
        s = (s * 1103515245 + 12345) & 0x7fffffff
        ay = (s % 1000) / 1000.0 - 0.5
        px, py = cx + ax * rx * 1.25, cy + ay * ry * 1.25
        if in_poly(px, py, pts):
            circle(d, PX(px), PY(py), r_dot + (i % 2), fill=cols[i % 4], alpha=235)


def _xeno_patch(d, cx, cy, r, seed):
    pts = [(cx + r * math.cos(2 * math.pi * k / 8) * (1 + 0.15 * math.sin(k * 2.3 + seed)),
            cy + r * math.sin(2 * math.pi * k / 8) * (1 + 0.13 * math.cos(k * 1.7 + seed))) for k in range(8)]
    smooth = chaikin_closed(pts, 2)
    poly(d, [(PX(x) + 2, PY(y) + 3) for x, y in smooth], fill=(0, 0, 0), alpha=60)
    poly(d, [(PX(x), PY(y)) for x, y in smooth], fill=XENO_G, outline=XENO_L, width=1.4)
    _xeno_spots(d, smooth, 5 + int(r), seed)


def plan_tidal(d):
    # ---------- the deck: a curling wave on the sand (v7) ----------
    poly(d, [(PX(x) + 3, PY(y) + 5) for x, y in LIDO_POLY], fill=(0, 0, 0), alpha=85)
    poly(d, [(PX(x), PY(y)) for x, y in LIDO_POLY], fill=LIDO, outline=LIDO_DK, width=5.0)
    poly(d, [(PX(x), PY(y)) for x, y in LIDO_POLY], fill=None, outline=GOLD, width=2.0)
    # soft zone tints: Flow Yard (north) and Tide Lagoon (south)
    ellipse(d, PX(-60), PY(380), 33 * S3, 27 * S3, fill=LIDO_LT, alpha=72)
    poly(d, [(PX(x), PY(y)) for x, y in chaikin([(-93, 403), (-70, 402), (-56, 404), (-53, 428),
                                                  (-56, 452), (-78, 458), (-90, 442), (-95, 422)], 2)],
         fill=(28, 104, 132), alpha=228)

    # ---------- Flow Track: closed pump-track loop, 3.6 m ribbon ----------
    flow_px = [(PX(x), PY(y)) for x, y in FLOW]
    flow_closed = flow_px + [flow_px[0]]
    line(d, flow_closed, LIDO_DK, 3.6 * S3 + 5.0)
    line(d, flow_closed, CONC, 3.6 * S3)
    # rollers / berm ticks across the ribbon
    fl = path_len(FLOW, closed=True)
    k = 0
    s = 5.0
    while s < fl - 2:
        px, py, ang = along(FLOW + [FLOW[0]], s / fl)
        nx, ny = -math.sin(ang), math.cos(ang)
        hw = 1.55
        line(d, [(PX(px - nx * hw), PY(py - ny * hw)), (PX(px + nx * hw), PY(py + ny * hw))], (122, 118, 128), 1.2, 190)
        s += 8.5
        k += 1
    txt(d, PX(-50), PY(371.6), 'FLOW TRACK', 'body_b', 8.6, (244, 236, 222), 'mm', spacing=0.4)
    txt(d, PX(-50), PY(378.6), 'pump loop · 3.6 m', 'body', 6.8, (206, 236, 240), 'mm')
    txt(d, PX(-50), PY(384.8), '≈ %d m · rollers' % FLOW_LEN, 'body_b', 6.6, GOLD, 'mm')
    txt(d, PX(-82), PY(351.2), 'FLOW YARD', 'body_b', 7.4, (244, 236, 222), 'mm', spacing=0.6)

    # ---------- V-ramp duo (20 x 12 m, 4.6 m high) ----------
    vx0, vx1, vy0, vy1 = -92.0, -72.0, 336.0, 348.0
    rect(d, PX(vx0), PY(vy0), PX(vx1), PY(vy1), fill=CONC, outline=(60, 40, 60), width=1.2, r=3)
    for i in range(4):
        sh = (i + 1) / 5.0
        rect(d, PX(vx0), PY(vy0), PX(vx0 + 10 * sh), PY(vy1), fill=(240, 236, 228) if i % 2 == 0 else (206, 200, 194), r=2)
        rect(d, PX(vx1 - 10 * sh), PY(vy0), PX(vx1), PY(vy1), fill=(240, 236, 228) if i % 2 == 0 else (206, 200, 194), r=2)
    line(d, [(PX(-82), PY(vy0 + 0.6)), (PX(-82), PY(vy1 - 0.6))], GOLD, 1.8)
    txt(d, PX(-82), PY(340.0), 'V-RAMP', 'body_b', 6.6, (28, 15, 46), 'mm', spacing=0.4)
    txt(d, PX(-82), PY(344.4), '×2 · 4.6 m', 'body', 6.0, (28, 15, 46), 'mm')

    # ---------- ocean ledge ----------
    led = [(-93.2, 409.0), (-94.6, 418.0), (-94.6, 428.0), (-93.0, 437.0)]
    line(d, [(PX(x), PY(y)) for x, y in led], (24, 20, 40), 1.7 * S3 + 4.0)
    line(d, [(PX(x), PY(y)) for x, y in led], (214, 208, 198), 1.7 * S3)
    vtxt(d, PX(-90.6), PY(423), 'OCEAN LEDGE', 'body_b', 5.8, (206, 236, 240), spacing=0.8)

    # ---------- Tide Lagoon ----------
    for pts, lab, lx, ly in ((POOL1, 'KELP POOL', -75.5, 420.0), (POOL2, 'GLASS POOL', -76.0, 444.0)):
        poly(d, [(PX(x), PY(y)) for x, y in pts], fill=(54, 122, 150), outline=(180, 230, 240), width=1.6)
        inner = [(PX(-75 + (x + 75) * 0.72), PY(ly + (y - ly) * 0.68)) for x, y in pts]
        poly(d, inner, fill=None, outline=(140, 205, 224), width=1.0, alpha=150)
        txt(d, PX(lx), PY(ly), lab, 'body_b', 6.4, (224, 244, 250), 'mm', spacing=0.4)
    for (kx, ky, n, sd) in ((-80, 425, 5, 11), (-68, 414, 4, 17), (-78, 443, 4, 23)):
        _xeno_spots(d, chaikin([(kx - 5, ky - 3), (kx + 5, ky - 3), (kx + 5, ky + 3), (kx - 5, ky + 3)], 1), n, sd, 1.8)
    # stage pool + floating stage disc
    circle(d, PX(STAGE[0]), PY(STAGE[1]), STAGE_POOL_R * S3, fill=(54, 122, 150), outline=(180, 230, 240), width=1.6)
    circle(d, PX(STAGE[0]), PY(STAGE[1]), (STAGE_R - 0.6) * S3, fill=None, outline=(140, 205, 224), width=1.0, alpha=150)
    circle(d, PX(STAGE[0]), PY(STAGE[1]), STAGE_R * S3, fill=GOLD, outline=(28, 15, 46), width=1.4)
    txt(d, PX(STAGE[0]), PY(STAGE[1]), 'STAGE', 'body_b', 6.4, (28, 15, 46), 'mm', spacing=0.4)
    txt(d, PX(-76), PY(403.2), 'TIDE LAGOON', 'body_b', 7.2, (206, 236, 240), 'mm', spacing=0.5)

    # ---------- Xenoflora beds in the south arm ----------
    for i, bed in enumerate(XENO_BEDS):
        poly(d, [(PX(x), PY(y)) for x, y in bed], fill=XENO_G, outline=XENO_L, width=1.5)
        _xeno_spots(d, bed, 7, 31 + i * 7)
    txt(d, PX(-22.5), PY(472.2), 'XENOFLORA', 'body_b', 6.2, (240, 250, 255), 'mm', spacing=0.4)

    # ---------- Boost Run: hoverboard sightseeing track, 5 m, 9 boost pads ----------
    boost_px = [(PX(x), PY(y)) for x, y in BOOST]
    line(d, boost_px, (18, 14, 38), BOOST_W * S3 + 5.0)
    line(d, boost_px, (70, 62, 132), BOOST_W * S3)
    for sgn in (-1.0, 1.0):
        edge = [(PX(x), PY(y)) for x, y in offset_path(BOOST, sgn * (BOOST_W / 2.0 - 0.25))]
        line(d, edge, MINT, 1.5, 220)
    for fr in PAD_FRACS:
        mx, my, ang = along(BOOST, fr)
        cx, cy = PX(mx), PY(my)
        ca, sa = math.cos(ang), math.sin(ang)

        def rp(lx, ly):
            return (cx + lx * ca - ly * sa, cy + lx * sa + ly * ca)

        circle(d, cx, cy, 9.0, fill=PAD_LIME, alpha=60)
        line(d, [rp(-8.5, 0), rp(8.5, 0)], (20, 30, 22), 15.0)
        line(d, [rp(-7.0, 0), rp(7.0, 0)], PAD_LIME, 11.0)
        for off in (-3.6, 1.6):
            line(d, [rp(off - 2.2, -3.6), rp(off + 1.4, 0), rp(off - 2.2, 3.6)], (20, 30, 22), 1.8)
    txt(d, PX(20), PY(351.2), 'BOOST RUN · 5 m · 9 boost pads', 'body_b', 6.4, MINT, 'mm', spacing=0.3)

    # ---------- shell pavilions (north arm) ----------
    # Kelp House: alien botanic glasshouse
    poly(d, [(PX(x) + 2, PY(y) + 3) for x, y in KELP_H], fill=(0, 0, 0), alpha=70)
    poly(d, [(PX(x), PY(y)) for x, y in KELP_H], fill=(58, 122, 148), outline=SHELL_FILL, width=2.6, alpha=238)
    for rib in (qcurve((-10, 332.5), (-11, 314), (-22, 307.5), 14), qcurve((-10, 332.5), (-7, 314), (4.5, 311), 14),
                [(-10, 332.0), (-8.5, 303.5)]):
        line(d, [(PX(x), PY(y)) for x, y in rib], SHELL_FILL, 1.5, 215)
    for (gx, gy) in ((-15, 316), (-9, 323), (-3, 314), (-13, 309)):
        circle(d, PX(gx), PY(gy), 2.6, fill=PAD_PINK if (gx + gy) % 2 == 0 else PAD_LIME, alpha=225)
    tag(d, PX(-8.0), PY(321.0), [('KELP HOUSE', 'body_b', 7.2, (244, 250, 255)), ('alien botanic glasshouse', 'body', 5.8, (214, 240, 248))],
        anchor='mm', fill=(30, 62, 84), outline=SHELL_FILL, padx=4, pady=2, lead=1.3, radius=3, ow=0.8, shadow=False)
    # Barrel Shell with the Barrel Bowl
    poly(d, [(PX(x) + 2, PY(y) + 3) for x, y in BARREL], fill=(0, 0, 0), alpha=70)
    poly(d, [(PX(x), PY(y)) for x, y in BARREL], fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=245)
    for rib in (qcurve((17.5, 331.4), (17.5, 314), (10, 309), 12), qcurve((17.5, 331.4), (17.5, 314), (25.6, 311), 12),
                [(17.5, 331.2), (17.5, 305.6)]):
        line(d, [(PX(x), PY(y)) for x, y in rib], (170, 148, 152), 1.2, 210)
    bw = BOWL
    ellipse(d, PX(bw[0]), PY(bw[1]), bw[2] * S3, bw[3] * S3, fill=(54, 122, 150), outline=(180, 230, 240), width=1.6)
    for kf in (0.72, 0.44):
        ellipse(d, PX(bw[0]), PY(bw[1]), bw[2] * S3 * kf, bw[3] * S3 * kf, fill=None, outline=(140, 205, 224), width=1.0, alpha=170)
    txt(d, PX(bw[0]), PY(bw[1] - 0.6), 'BARREL BOWL', 'body_b', 6.2, (236, 248, 255), 'mm', spacing=0.3)
    txt(d, PX(bw[0]), PY(bw[1] + 4.6), '2.8 m deep', 'body', 5.6, (214, 240, 248), 'mm')
    rect(d, PX(10.4), PY(306.9), PX(24.6), PY(310.2), fill=SHELL_FILL, r=2)
    txt(d, PX(17.5), PY(308.5), 'BARREL SHELL', 'body_b', 6.2, (70, 40, 62), 'mm', spacing=0.4)
    # Tidegate shade fan at the promenade entry
    fan = [FAN_APEX] + FAN_PTS
    poly(d, [(PX(x) + 2, PY(y) + 3) for x, y in fan], fill=(0, 0, 0), alpha=70)
    poly(d, [(PX(x), PY(y)) for x, y in fan], fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=228)
    for p in FAN_PTS:
        line(d, [(PX(FAN_APEX[0]), PY(FAN_APEX[1])), (PX(p[0]), PY(p[1]))], (168, 146, 150), 1.2, 210)
    arc_mid = [(FAN_APEX[0] + 10.6 * math.cos(math.radians(a)), FAN_APEX[1] + 10.6 * math.sin(math.radians(a)))
               for a in (188, 206, 224, 242, 262)]
    line(d, [(PX(x), PY(y)) for x, y in arc_mid], (168, 146, 150), 1.1, 190)
    txt(d, PX(37.2), PY(326.8), 'TIDEGATE', 'body_b', 7.0, (48, 28, 50), 'mm', spacing=0.4)
    txt(d, PX(37.2), PY(322.0), 'shade fan', 'body_b', 5.8, (48, 28, 50), 'mm')
    # entry steps from the promenade (X 46..54, Y 340..348)
    rect(d, PX(46.0), PY(340.0), PX(54.0), PY(348.0), fill=(226, 206, 220), outline=(28, 15, 46), width=0.9, r=2)
    for xx in (47.6, 49.2, 50.8, 52.4):
        line(d, [(PX(xx), PY(340.6)), (PX(xx), PY(347.4))], (120, 96, 120), 1.0, 200)
    _xeno_visible(d)


def _xeno_visible(d):
    # Xenoflora patches on the open sand north of the Lido (drawn over the sand speckles)
    for i, (cx, cy, r) in enumerate(XENO_PATCHES):
        _xeno_patch(d, cx, cy, r, 5 + i * 13)
        txt(d, PX(cx), PY(cy), 'XENO', 'body_b', 6.0, (240, 250, 255), 'mm', spacing=0.4)

def draw_court(d, x0, x1, y0, y1, surface, line_col, key_col):
    X0, Y0, X1, Y1 = PX(x0), PY(y0), PX(x1), PY(y1)
    rect(d, X0 + 2, Y0 + 2.5, X1 + 2, Y1 + 2.5, fill=(0, 0, 0), r=3, alpha=80)
    rect(d, X0, Y0, X1, Y1, fill=surface, outline=line_col, width=2.0, r=2)
    rect(d, X0 + 5, Y0 + 5, X1 - 5, Y1 - 5, outline=line_col, width=1.0, alpha=210)
    mx, my = (X0 + X1) / 2, (Y0 + Y1) / 2
    line(d, [(mx, Y0 + 5), (mx, Y1 - 5)], line_col, 1.2, 210)
    circle(d, mx, my, 8, fill=None, outline=line_col, width=1.2)
    kw, kh = (X1 - X0) * 0.26, (Y1 - Y0) * 0.42
    rect(d, X0 + 5, my - kh / 2, X0 + 5 + kw, my + kh / 2, fill=key_col, outline=line_col, width=1.0, alpha=210)
    circle(d, X0 + 12, my, 4.0, fill=None, outline=GOLD, width=1.4)
    circle(d, X1 - 12, my, 4.0, fill=None, outline=GOLD, width=1.4)


def plan_courts(d):
    x0, x1, y0, y1 = COURTS
    # sand apron tint
    rect(d, PX(x0) - 4, PY(y0) - 4, PX(x1) + 4, PY(y1) + 4, fill=(18, 20, 28), outline=LIME, width=1.4, r=10, alpha=52)
    # bleachers along the north edge
    rect(d, PX(8), PY(y0 + 3), PX(36), PY(y0 + 8), fill=(226, 214, 196), outline=(28, 15, 46), width=1.1, r=2)
    xx = 9.2
    while xx < 36:
        line(d, [(PX(xx), PY(y0 + 3) + 1), (PX(xx), PY(y0 + 8) - 1)], (110, 90, 104), 0.9, 190)
        xx += 1.2
    # full + half basketball
    draw_court(d, x0 + 4, x0 + 32, y0 + 16, y0 + 31, SKY, LIME, (55, 92, 190))
    draw_court(d, x0 + 28, x1 - 2, y0 + 38, y0 + 49, SKY, (255, 140, 220), (55, 92, 190))
    # roller rink
    cx, cy = x0 + 26, y0 + 68
    ellipse(d, PX(cx) + 2, PY(cy) + 3, 16 * S3, 8.2 * S3, fill=(0, 0, 0), alpha=80)
    ellipse(d, PX(cx), PY(cy), 16 * S3, 8.2 * S3, fill=(96, 36, 100), outline=(255, 140, 220), width=2.0)
    for k in (0.72, 0.46):
        ellipse(d, PX(cx), PY(cy), 16 * S3 * k, 8.2 * S3 * k, fill=None, outline=(255, 190, 236), width=1.1, alpha=190)
    ellipse(d, PX(cx), PY(cy), 16 * S3 * 0.16, 8.2 * S3 * 0.16, fill=(255, 220, 150), outline=(28, 15, 46), width=1.0)
    txt(d, PX(cx), PY(cy) - 8.2 * S3 - 12, 'ROLLER RINK', 'body_b', 7.6, (255, 226, 244), 'mm', spacing=1.2)


def draw_shop_bays(d, label_mode):
    """Shop row X 70..102. label_mode 'top' = full shop drawing; 'ground' = open deck under the shops."""
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        tcol = ink_on(col)
        two = sh['key'] in TWO_ROOM
        if label_mode == 'ground':
            rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, alpha=46, outline=col, width=1.2, r=6)
            circle(d, PX(SHOP_X0) + 13, PY(y0) + 14, 10, fill=(28, 15, 46), outline=GOLD, width=1.2)
            txt(d, PX(SHOP_X0) + 13, PY(y0) + 14, str(sh['n']), 'body_b', 10.4, GOLD, 'mm')
            txt(d, PX(SHOP_X0) + 30, PY(y0) + 14, sh['name'].upper(), 'serif_b', 11.0, col, 'lm', spacing=0.4)
            continue
        rect(d, PX(SHOP_X0) + 4, PY(y0) + 5, PX(SHOP_X1) + 4, PY(y1) + 5, fill=(0, 0, 0), alpha=70, r=6)
        rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, outline=(28, 15, 46), width=1.6, r=6)
        if two:
            line(d, [(PX(86), PY(y0)), (PX(86), PY(y1))], (28, 15, 46), 1.4, 170)
            txt(d, PX(80.2), PY(y0 + 1.0), 'FRONT ROOM', 'body_b', 5.8, tcol, 'ma', spacing=0.1)
            txt(d, PX(95.2), PY(y0 + 1.0), 'REAR ROOM', 'body_b', 5.8, tcol, 'ma', spacing=0.1)
            sx, sy = PX(86.2), PY(y0 + 4.0)
            for k in range(1, 5):
                line(d, [(sx + k * 4, sy), (sx + k * 4, sy - 9)], (28, 15, 46), 0.9)
            for k in range(1, 4):
                line(d, [(sx, sy), (sx + 16, sy - k * 3)], (28, 15, 46), 0.9)
        circle(d, PX(SHOP_X0) + 13, PY(y0) + 14, 10, fill=(28, 15, 46), outline=GOLD, width=1.2)
        txt(d, PX(SHOP_X0) + 13, PY(y0) + 14, str(sh['n']), 'body_b', 10.4, GOLD, 'mm')
        wide = int(y1 - y0)
        cy_mid = (y0 + y1) / 2
        if two:
            rect(d, PX(70.8), PY(cy_mid - 17.5), PX(101.2), PY(cy_mid + 27.5), fill=col, alpha=232, r=6)
        nm_s = sh['name'].upper()
        nsz = 11.4 if len(nm_s) <= 13 else (10.2 if len(nm_s) <= 15 else 9.6)
        txt(d, PX(86), PY(cy_mid) - 15, nm_s, 'serif_b', nsz, tcol, 'mm', spacing=0.2)
        txt(d, PX(86), PY(cy_mid) + 0, sh['kind'], 'body_b', 6.4, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 11, '%d × 32 m · doubled from %d × 16 m' % (wide, wide // 2), 'body_b', 6.4, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 22, ('2 rooms + upstairs (+4.2 m)' if two else 'single storey · one room'), 'body_i', 6.4, tcol, 'mm')
        if not two:
            txt(d, PX(SHOP_X1) - 6, PY(y0) + 5, 'DOUBLED ×2', 'body_b', 6.0, tcol, 'ra', spacing=0.2)


def draw_stair_plan(d, mode):
    """The stair in the Nacre Plaza lane: X 70..102, Y 260.64..267.36. mode 'ground' or 'first'."""
    x0, x1 = STAIR_X
    y0, y1 = STAIR_Y
    rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(206, 178, 162), outline=(56, 36, 52), width=1.6, r=2)
    n = 32
    for i in range(1, n):
        xx = x0 + (x1 - x0) * i / n
        line(d, [(PX(xx), PY(y0)), (PX(xx), PY(y1))], (74, 50, 62), 0.9)
    line(d, [(PX(x0), PY(y0)), (PX(x1), PY(y0))], GOLD, 1.5)
    line(d, [(PX(x0), PY(y1)), (PX(x1), PY(y1))], GOLD, 1.5)
    # label plate
    rect(d, PX(76.6), PY(262.3), PX(95.4), PY(265.7), fill=(30, 18, 48), alpha=235, r=3)
    txt(d, PX(86), PY(264), 'STAIR UP' if mode == 'ground' else 'STAIR DOWN', 'body_b', 6.8, GOLD, 'mm', spacing=0.4)
    if mode == 'ground':
        line(d, [(PX(96.6), PY(264)), (PX(100.6), PY(264))], GOLD, 1.8)
        poly(d, [(PX(101.4), PY(264)), (PX(99.6), PY(262.9)), (PX(99.6), PY(265.1))], fill=GOLD)
    else:
        line(d, [(PX(75.4), PY(264)), (PX(71.4), PY(264))], GOLD, 1.8)
        poly(d, [(PX(70.6), PY(264)), (PX(72.4), PY(262.9)), (PX(72.4), PY(265.1))], fill=GOLD)


# =====================================================================
# BOTTOM FLOOR (y 0)
# =====================================================================
def plan_promenade_ground(d):
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE)
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(BOARD_X1), PY(PROM_Y1), fill=BOARD)
    yy = PROM_Y0 + 2
    while yy < PROM_Y1:
        line(d, [(PX(PROM_X0), PY(yy)), (PX(BOARD_X1), PY(yy))], (96, 70, 116), 0.8, 170)
        yy += 3.0
    rect(d, PX(SHOP_X1), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE_DK)
    # under-croft row: open deck under the shops above
    rect(d, PX(SHOP_X0), PY(PROM_Y0), PX(SHOP_X1), PY(PROM_Y1), fill=(72, 50, 96))
    draw_shop_bays(d, 'ground')
    line(d, [(PX(PROM_X0), PY(PROM_Y0)), (PX(PROM_X1), PY(PROM_Y0))], GOLD, 2.0)
    txt(d, PX(PROM_X1) + 6, PY(PROM_Y0) - 8, 'cove south edge · Y 36.74 → promenade', 'body_b', 8.0, GOLD, 'la')
    for (a, b) in LANES:
        rect(d, PX(PROM_X0), PY(a + 1.5), PX(PROM_X0 + 3), PY(b - 1.5), fill=(206, 178, 162), outline=(74, 50, 62), width=0.8, r=2)
    a, b = LANES[3]
    rect(d, PX(PROM_X0), PY(a), PX(PROM_X0 + 18), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    txt(d, PX(62), PY((a + b) / 2) - 5, 'NACRE', 'body_b', 7.6, TXT, 'mm', spacing=0.6)
    txt(d, PX(62), PY((a + b) / 2) + 5, 'PLAZA', 'body_b', 7.6, TXT, 'mm', spacing=0.6)
    draw_stair_plan(d, 'ground')
    for name, q0, q1 in [('ARTISAN QUARTER', 44, 256), ('COASTAL POP QUARTER', 272, 436), ('COMMUNAL WATERFRONT', 444, 500)]:
        rect(d, PX(PROM_X1 - 2.2), PY(q0 + 1), PX(PROM_X1 - 0.6), PY(q1 - 1), fill=GOLD, r=1.5)
        vtxt(d, PX(PROM_X1 - 5.6), PY((q0 + q1) / 2), name, 'body_b', 8.2, TXT, spacing=1.2)
    vtxt(d, PX(PROM_X0 + 8), PY(150), 'BOARDWALK · 16 m', 'body_b', 9.2, (240, 226, 250), spacing=1.4)
    txt(d, PX(86), PY(LANES[0][0]) + 9, 'SHOPS ABOVE', 'body_b', 8.0, GOLD, 'mm', spacing=0.5)
    txt(d, PX(86), PY(LANES[0][0]) + 21, 'FIRST FLOOR +16.0 m', 'body_b', 7.2, GOLD, 'mm', spacing=0.4)
    rect(d, PX(44), PY(462), PX(54), PY(498), fill=DECK_LT, outline=GOLD, width=1.2, r=8)
    txt(d, PX(49), PY(472), 'FREE', 'body_b', 9.0, (28, 15, 46), 'mm', spacing=0.8)
    txt(d, PX(49), PY(481), 'OBSERVATION', 'body_b', 7.2, (28, 15, 46), 'mm')
    txt(d, PX(49), PY(489), 'DECK', 'body_b', 7.2, (28, 15, 46), 'mm')
    # view rays: the deck looks south and west over the skatepark
    for (xa, ya, xb, yb) in [(47.0, 498.5, 24.0, 518.5), (52.0, 498.5, 44.0, 518.5)]:
        dashed(d, [(PX(xa), PY(ya)), (PX(xb), PY(yb))], GOLD, 1.5, dash=9, gap=6, alpha=220)
    rect(d, PX(PROM_X0), PY(500), PX(PROM_X1), PY(PROM_Y1), fill=DECK_LT, outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(503.4), 'PROMENADE SOUTH END · Y 510', 'body_b', 8.2, (28, 15, 46), 'mm', spacing=0.4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(507.4), 'steps down to Nacre Heights and the park', 'body_i', 6.8, (28, 15, 46), 'mm')
    vtxt(d, PX(128), PY(260), 'NACRE PROMENADE · y 0 · deck X 54–110 m', 'serif_b', 13, (250, 236, 250), spacing=1.8)


def plan_park(d):
    """Freeride Pier skatepark, version 6: reflected on the X axis from v5 and moved west.
    Old north (z 306) -> east end X 54.84; old south (z -520, Nacre Riviera / Lido shore) -> west tip
    X -292.08; old east edge (x 108, gates) -> north edge Y 520; old west edge -> south edge Y 610.72."""
    def prect(z0, z1, x0, x1, **kw):
        xa, xb = sorted((PX(prx(z0)), PX(prx(z1))))
        ya, yb = sorted((PY(pry(x0)), PY(pry(x1))))
        rect(d, xa, ya, xb, yb, **kw)

    prect(PARK_Z0, PARK_Z1, PARK_X0, PARK_X1, fill=(28, 44, 70), outline=(110, 150, 200), width=1.8, r=4)
    # old Lido shore (z -518..-432) -> west end of the block
    z = -518.0
    while z < -432:
        z2 = min(-432.0, z + 6.0)
        col = sand_color(max(0, min(346, (-(z + z2) / 2 - 432) / (518 - 432) * 300 + 46)))
        col = (min(255, col[0] + 20), min(255, col[1] + 22), min(255, col[2] + 16))
        prect(z, z2, -106, 106, fill=col)
        z = z2
    prect(-520, -518, -106, 106, fill=(238, 222, 200))
    # shore bank (z -518..-500) and sea line at z -500: the park Lido Beach drops off to the ocean
    prect(-518, -500, -106, 106, fill=(206, 182, 166), alpha=80)
    for zz, col, w in [(-500.0, (240, 247, 252), 2.2), (-505.0, (226, 240, 248), 1.0)]:
        line(d, [(PX(prx(zz)), PY(pry(-106))), (PX(prx(zz)), PY(pry(106)))], col, w, 200)
    vtxt(d, PX(-287.6), PY(566), 'LIDO BEACH · SHORE DROP TO THE OCEAN', 'body_b', 6.0, (56, 36, 56), spacing=0.6)
    prect(PARK_CHECKER[2], PARK_CHECKER[3], PARK_CHECKER[0], PARK_CHECKER[1], fill=(236, 214, 230), outline=(120, 80, 130), width=1.0, r=3)
    for (b, nm, col) in [(PARK_PAVILION, 'OPAL PAVILION', (226, 196, 222)), (PARK_LIFEGUARD, 'LIFEGUARD', (226, 180, 200)),
                         (PARK_MOTEL, 'MOTEL NACRE', (239, 198, 216))]:
        prect(b[2], b[3], b[0], b[1], fill=col, outline=(28, 15, 46), width=1.2, r=3)
        xa, xb = sorted((PX(prx(b[2])), PX(prx(b[3]))))
        ya, yb = sorted((PY(pry(b[0])), PY(pry(b[1]))))
        if xb - xa > 120:
            vtxt(d, (xa + xb) / 2, (ya + yb) / 2, nm, 'body_b', 7.0, (28, 15, 46), spacing=0.6)
        else:
            txt(d, (xa + xb) / 2, (ya + yb) / 2, nm, 'body_b', 6.2, (28, 15, 46), 'mm')
    prect(PARK_LIDO_RAMP[2], PARK_LIDO_RAMP[3], PARK_LIDO_RAMP[0], PARK_LIDO_RAMP[1], fill=GOLD, outline=(28, 15, 46), width=1.0, r=2)
    for (x0, x1, z0, z1) in PARK_HILLS:
        prect(z0, z1, x0, x1, fill=(44, 104, 92), outline=(24, 64, 58), width=1.2, r=14)
    for (nm, x0, x1, z0, z1, hw) in PARK_BOWLS:
        cxm = (PX(prx(z0)) + PX(prx(z1))) / 2
        cym = (PY(pry(x0)) + PY(pry(x1))) / 2
        rxx = max(8.0, abs(PX(prx(z1)) - PX(prx(z0))) / 2 + 3)
        ryy = max(8.0, abs(PY(pry(x1)) - PY(pry(x0))) / 2 + 3)
        if nm == 'Chromatide serpentine':
            pts = []
            for i in range(13):
                t = i / 12
                zz = -262 + t * (-412 + 262)
                xx = -38 + 82 * (0.5 - 0.5 * math.cos(t * math.tau * 1.5))
                pts.append((PX(prx(zz)), PY(pry(xx))))
            line(d, pts, (88, 150, 210), 5.0)
            line(d, pts, (166, 214, 250), 1.6)
        else:
            ellipse(d, cxm, cym, rxx, ryy, fill=(58, 108, 170), outline=(166, 214, 250), width=1.4)
    for (nm, x0, x1, z0, z1, h) in PARK_TOWERS:
        prect(z0, z1, x0, x1, fill=(120, 110, 170), outline=(28, 15, 46), width=1.2, r=3)
        xa, xb = sorted((PX(prx(z0)), PX(prx(z1))))
        ya, yb = sorted((PY(pry(x0)), PY(pry(x1))))
        if nm == 'Dreampunk Relay':
            txt(d, (xa + xb) / 2, (ya + yb) / 2, 'DREAMPUNK RELAY', 'body_b', 6.6, TXT, 'mm', spacing=0.3)
        else:
            vtxt(d, (xa + xb) / 2, (ya + yb) / 2, nm.upper(), 'body_b', 6.4, TXT, spacing=0.6)
    # gates on the north edge (old east edge, Y 520..522.2), labels above the park
    for (code, z0, z1) in PARK_GATES:
        xa, xb = sorted((prx(z0) + 0.8, prx(z1) - 0.8))
        rect(d, PX(xa), PY(PARK_Y0), PX(xb), PY(PARK_Y0 + 2.2), fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=2)
        txt(d, PX((xa + xb) / 2), PY(PARK_Y0) - 14, code, 'body_b', 9.4, MINT, 'ma', spacing=0.5)
    txt(d, PX(-88), PY(PARK_Y0) - 14, 'GATES G2..G7 · enter the park from the north sand', 'body_i', 7.8, MINT, 'ma')
    # Nacre Riviera: the park's own west district (z -520..-234), as it always was
    txt(d, PX(-222), PY(591), 'NACRE RIVIERA', 'serif_b', 10.5, (238, 214, 236), 'mm', spacing=1.6)
    txt(d, PX(-222), PY(598.5), 'west district of Freeride Pier · z −520…−234 · X −292…−172', 'body_i', 7.2, (214, 196, 224), 'mm')
    tag(d, PX(-118.6), PY(568), [('FREERIDE PIER · skatepark · reflected on the X axis from v5 · moved west', 'body_b', 10.0, GOLD),
                                 ('true coordinates: park x −108..108, z −520..306 · 90.72 × 346.92 m', 'body', 8.2, TXT),
                                 ('old north → east end (X 54.8) · old south, Lido shore → west tip (X −292.1) · old east edge (gates) → north edge Y 520', 'body', 8.2, TXT),
                                 ('X −292.1…54.8, Y 520–610.7 · on the sand peninsula · ocean west and south, the bay north · nothing inside changed', 'body_b', 8.2, MINT),
                                 ('Nacre Riviera = the west district (z −520…−234 → X −292…−172) · Dreampunk Relay building (real, x 86–108, z 224–300, roof 7.81 m) → X 20.4–52.3, Y 520–529.2', 'body_i', 7.6, (226, 196, 230))],
        anchor='mm', fill=(24, 16, 40), outline=(166, 214, 250), padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)


def plan_nacre_heights(d):
    """Nacre Heights at the promenade south end, reflected with the park (measured layout, 0.42 m per park unit)."""
    # forecourt steps from the promenade south end (Y 510) to Nacre Heights (Y 518.32)
    fx0, fx1, fy0, fy1 = FORECOURT
    rect(d, PX(fx0), PY(fy0), PX(fx1), PY(fy1), fill=(206, 178, 162), outline=GOLD, width=1.4, r=2)
    yy = fy0 + 0.9
    while yy < fy1 - 0.1:
        line(d, [(PX(fx0), PY(yy)), (PX(fx1), PY(yy))], (74, 50, 62), 0.9)
        yy += 0.9
    rect(d, PX(fx0 + 2), PY(fy0 + 1.6), PX(fx1 - 2), PY(fy1 - 1.6), fill=(30, 18, 48), alpha=228, r=3)
    txt(d, PX((fx0 + fx1) / 2), PY((fy0 + fy1) / 2), 'NH STEPS · promenade south end → Nacre Heights', 'body_b', 6.4, GOLD, 'mm', spacing=0.2)
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=NH_BG, outline=(170, 140, 190), width=1.4, r=4)
    # tile walkway (avenue) x -80..-48, z 262..430 -> X 54..106.92, Y 585.52..598.96
    rect(d, PX(AV_X0), PY(AV_Y0), PX(AV_X1), PY(AV_Y1), fill=(210, 196, 220), outline=(28, 15, 46), width=0.9)
    step = 2.1
    yy = AV_Y0
    while yy < AV_Y1 - 0.1:
        xx = AV_X0
        while xx < AV_X1 - 0.1:
            ci = int(round((yy - AV_Y0) / step)) + int(round((xx - AV_X0) / step))
            rect(d, PX(xx), PY(yy), PX(min(xx + step, AV_X1)), PY(min(yy + step, AV_Y1)), fill=CHECK_A if ci % 2 == 0 else CHECK_B)
            xx += step
        yy += step
    # gate line z 309 (X 56.1), x -97..-31 -> Y 578.38..606.1
    dashed(d, [(PX(GATE_X), PY(GATE_Y0)), (PX(GATE_X), PY(GATE_Y1))], GOLD, 2.0, dash=9, gap=5)
    txt(d, PX(58.4), PY(584.2), 'gate (z 309) · X 56.1', 'body_b', 6.2, GOLD, 'lm')
    # towers (measured, reflected with the park)
    for (nm, x0, x1, z0, z1, h) in NH_TOWERS:
        X0, X1 = prx(z0), prx(z1)
        Y0, Y1 = pry(x1), pry(x0)
        rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.1, r=3)
        rect(d, PX(X0) + 2, PY(Y0) + 2, PX(X1) - 2, PY(Y1) - 2, outline=(170, 120, 176), width=0.7)
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) - 5, nm.upper(), 'body_b', 6.0, (28, 15, 46), 'mm')
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) + 6, '+%.1f m' % (h * K), 'body', 5.8, (60, 30, 60), 'mm')
    # Moon Basin Apartments x -134..-110, z 174..292 -> X -0.6..48.96, Y 611.56..621.64 (at the south)
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    rect(d, PX(prx(181)), PY(pry(-131)), PX(prx(283)), PY(pry(-113)), fill=(212, 170, 198), outline=(120, 80, 130), width=0.8, r=2)
    txt(d, PX((APT_X0 + APT_X1) / 2), PY((APT_Y0 + APT_Y1) / 2) - 3, 'MOON BASIN APARTMENTS', 'body_b', 7.6, (28, 15, 46), 'mm', spacing=0.7)
    txt(d, PX((APT_X0 + APT_X1) / 2), PY((APT_Y0 + APT_Y1) / 2) + 5, 'roof 15.96 m ≈ +16.0 m · at the south', 'body', 5.8, (60, 30, 60), 'mm')
    # labels
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(543), 'NACRE HEIGHTS', 'serif_b', 11.0, (238, 214, 236), 'mm', spacing=1.3)
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(551.5), 'meets the promenade south end · north of Moon Basin Apartments', 'body_i', 7.2, (214, 196, 224), 'mm')
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(558.5), 'city x −112..112 · z 304..432 (reflected with the park)', 'body', 6.8, (190, 174, 206), 'mm')
    txt(d, PX(82.0), PY((AV_Y0 + AV_Y1) / 2), 'TILE WALKWAY · 13.44 m · z 262–430', 'body_b', 6.2, (28, 15, 46), 'mm', spacing=0.4)
    tag(d, PX(122), PY(566), [('NACRE HEIGHTS · meets the promenade south end', 'body_b', 9.8, GOLD),
                              ('measured layout reflected with the park: city z 304..432 → X 54–107.8, x −112..112 → Y 518.3–612.4', 'body', 8.2, TXT),
                              ('tile walkway 13.44 m wide (starts inside the park at z 262) · gate z 309 · six towers', 'body', 8.2, TXT),
                              ('Moon Basin Apartments at the south: X −0.6…49.0, Y 611.6–621.6 · roof 15.96 m ≈ +16.0 m (x −134..−110, z 174..292)', 'body_b', 8.2, MINT)],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)
    line(d, [(PX(122), PY(566)), (PX(NH_X1) + 2, PY(566))], GOLD, 1.2)
    tag(d, PX(126), PY(632), [('MOON BASIN APARTMENTS · at the south', 'body_b', 9.6, (247, 196, 217)),
                              ('x −134..−110, z 174..292 → X −0.6…49.0, Y 611.6–621.6 · roof 15.96 m ≈ +16.0 m', 'body', 8.2, TXT),
                              ('south of the park and Nacre Heights · on the peninsula sand', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=(247, 196, 217), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(126), PY(632)), (PX(APT_X1) + 4, PY(APT_Y1))], (247, 196, 217), 1.2)


def cove_bridge(d):
    """Cove Bridge (N29): Black Sand Cove (G1, 77, 21.5) over the bay to the promenade north deck."""
    pts = chaikin([(77.0, 21.5), (80.5, 25.0), (85.5, 28.6), (91.5, 32.0), (97.5, 36.74)], 3)
    hw = 2.0
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        x0, y0 = pts[max(0, i - 1)]
        x1, y1 = pts[min(len(pts) - 1, i + 1)]
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L, dx / L
        left.append((x + nx * hw, y + ny * hw))
        right.append((x - nx * hw, y - ny * hw))
    rib = left + right[::-1]
    poly(d, [(PX(x) + 2, PY(y) + 3) for x, y in rib], fill=(0, 0, 0), alpha=80)
    poly(d, [(PX(x), PY(y)) for x, y in rib], fill=(206, 178, 162), outline=(28, 15, 46), width=1.5)
    for i in range(2, len(pts) - 1, 3):
        line(d, [(PX(left[i][0]), PY(left[i][1])), (PX(right[i][0]), PY(right[i][1]))], (116, 86, 98), 0.8)
    line(d, [(PX(x), PY(y)) for x, y in left], GOLD, 1.5)
    line(d, [(PX(x), PY(y)) for x, y in right], GOLD, 1.5)
    for (px, py) in ((83.0, 26.8), (91.0, 32.0)):
        circle(d, PX(px), PY(py), 2.2 * S3, fill=(138, 102, 154), outline=(28, 15, 46), width=1.0)
    circle(d, PX(77.0), PY(21.5), 5, fill=MINT, outline=(28, 15, 46), width=1.0)
    txt(d, PX(77.0) + 8, PY(19.4), 'G1', 'body_b', 8.0, MINT, 'lm')
    tag(d, PX(126), PY(16), [('COVE BRIDGE · Black Sand Cove (G1) → north promenade', 'body_b', 9.6, GOLD),
                             ('18 m over the bay · 4 m wide · lands on the promenade north deck at X 94–98, Y 36.74', 'body', 8.2, TXT),
                             ('two piers in the water · the cove south edge also meets the boardwalk at Y 36.74 (X 54–74)', 'body', 8.2, TXT),
                             ('new proposal, N29', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(126), PY(16)), (PX(99.0), PY(30.0))], GOLD, 1.2)


def plan_coast(d):
    draw_coast(d, PX, PY, S3, True)
    txt(d, PX(38), PY(31), 'EXISTING MAP · true coordinates (coast room)', 'body_b', 8.6, GOLD, 'ma', spacing=0.4)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], TXT, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')
    cove_bridge(d)


def plan_beach_labels(d):
    # Lido Beach
    txt(d, PX(-14), PY(268), 'LIDO BEACH', 'serif_b', 15.5, (64, 42, 60), 'mm', spacing=1.6)
    txt(d, PX(-14), PY(279), 'west of the promenade · sand −0.45 m · the Tidal Lido stage now takes the middle of the beach (X −99…47, Y 300–480)', 'body_i', 7.8, (64, 42, 60), 'mm')
    # Tidal Lido tag: over the ocean, leader to the deck
    tag(d, PX(-188), PY(338), [('THE TIDAL LIDO · a much larger stage: a curling wave on the sand (v7) · X −99…47, Y 300–480', 'body_b', 9.6, GOLD),
                               ('%.2f ha · ≈ %.1f× the v6 stage · curls around the Sunset Courts, open to the promenade' % (LIDO_HECT, LIDO_RATIO), 'body_b', 8.2, MINT),
                               ('Flow Yard: Flow Track (3.6 m ribbon, ≈ %d m) · V-ramp duo 4.6 m · ocean ledge · Barrel Bowl' % FLOW_LEN, 'body', 8.0, TXT),
                               ('Boost Run: 5 m hoverboard track, ≈ %d m, %d boost pads → Tide Lagoon + Xenoflora beds' % (BOOST_LEN, PAD_COUNT), 'body', 8.0, TXT),
                               ('3 shell pavilions: Kelp House · Barrel Shell · Tidegate fan · vertical view: panel 3', 'body_i', 7.8, (226, 196, 230))],
        anchor='mm', fill=(24, 44, 66), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(-136), PY(340)), (PX(-92), PY(352))], GOLD, 1.3)
    # Sunset Courts tag: over the ocean, leader to the court apron
    tag(d, PX(-188), PY(420), [('SUNSET COURTS · unchanged from v6, now inside the Lido curl', 'body_b', 9.4, LIME),
                               ('full + half basketball · roller rink · bleachers · X −18…30, Y 368–448', 'body', 8.2, TXT),
                               ('bonfire rings on the sand by the boardwalk · Xenoflora beds just south of it', 'body_i', 7.8, (229, 190, 240))],
        anchor='mm', fill=(18, 20, 28), outline=LIME, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    dashed(d, [(PX(-136), PY(420)), (PX(-24), PY(430))], LIME, 1.3, dash=10, gap=6, alpha=210)
    # stair tag (ground floor)
    tag(d, PX(44), PY(246), [('THE STAIR · 6.72 m wide · X 70–102, Y 260.64–267.36', 'body_b', 9.6, GOLD),
                             ('in the Nacre Plaza lane, between Afterimage and Little Ritual', 'body', 8.2, TXT),
                             ('ground floor y 0 → FIRST FLOOR +16.0 m (head at X 102)', 'body_b', 8.2, MINT),
                             ('back lane X 102–110 → shops and Lido Mile city', 'body_i', 7.8, (226, 196, 230))],
        anchor='rb', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(45), PY(249)), (PX(70), PY(263))], GOLD, 1.2)
    # observation deck tag
    tag(d, PX(20), PY(492), [('OBSERVATION DECK · free · on the sand at the promenade south end', 'body_b', 9.2, GOLD),
                             ('looks south and west over the Lido lip, Freeride Pier and Nacre Heights', 'body', 8.2, TXT),
                             ('the Boost Run ends at the lip below it (X 39, Y 463)', 'body_i', 7.8, (226, 196, 230))],
        anchor='rm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(21), PY(492)), (PX(43.5), PY(484))], GOLD, 1.2)
    # the park Lido beach at the west tip
    tag(d, PX(-282), PY(494), [('LIDO BEACH · FREERIDE PIER (the park)', 'body_b', 9.4, (84, 44, 56)),
                                ('the park Lido beach: z −518…−432 → X −291…−255, at the west tip', 'body', 8.0, (96, 66, 70)),
                                ('its shore bank (z −500, X −284) drops to the ocean · the curved shoreline wraps the tip', 'body_b', 8.0, (28, 15, 46))],
        anchor='mb', fill=(244, 232, 212), outline=(120, 80, 60), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(-286), PY(492)), (PX(-288), PY(521))], (120, 80, 60), 1.2)
    # peninsula notes
    txt(d, PX(-150), PY(641), 'SAND PENINSULA · the park, Nacre Heights and Moon Basin Apartments sit on the sand · ocean west and south, the bay north', 'body_b', 7.8, (64, 42, 60), 'mm', spacing=0.4)
    vtxt(d, PX(-262), PY(628), 'PENINSULA SAND', 'body_b', 6.8, (72, 50, 68), spacing=1.2)


def plan_section_marks(d):
    # A-A': west -> east at Y 330
    yA = PY(330.0)
    xa0, xa1 = PX(-114), PX(193)
    dashed(d, [(xa0, yA), (xa1, yA)], GOLD, 2.4, dash=26, gap=14, alpha=235)
    for xx, lab in ((xa0, 'A'), (xa1, 'A′')):
        circle(d, xx, yA, 15, fill=(28, 18, 46), outline=GOLD, width=1.8)
        txt(d, xx, yA - 1.2, lab, 'body_b', 12.0, GOLD, 'mm')
    # B-B': north -> south at X -58
    xB = PX(-58.0)
    yb0, yb1 = PY(288), PY(504)
    dashed(d, [(xB, yb0), (xB, yb1)], MINT, 2.4, dash=26, gap=14, alpha=235)
    for yy, lab in ((yb0, 'B'), (yb1, 'B′')):
        circle(d, xB, yy, 15, fill=(16, 30, 34), outline=MINT, width=1.8)
        txt(d, xB, yy - 1.2, lab, 'body_b', 12.0, MINT, 'mm')


def plan_rulers(d, ymax, sb_y, sb_x=300):
    for xv in range(-340, 381, 20):
        px = PX(xv)
        line(d, [(px, PL_BOX[1]), (px, PL_BOX[1] + 6)], TXT, 1.0)
        txt(d, px + 2, PL_BOX[1] + 8, ('X %d' % xv).replace('-', '−'), 'body_b', 7.2, SUB, 'la')
    for yv in range(0, ymax + 1, 20):
        py = PY(yv)
        if py <= PL_BOX[3]:
            line(d, [(PL_BOX[0], py), (PL_BOX[0] + 6, py)], TXT, 1.0)
            txt(d, PL_BOX[0] + 8, py - 8, 'Y %d' % yv, 'body_b', 7.2, SUB, 'la')
    bx, by = PX(sb_x), PY(sb_y)
    seg = 32
    for i in range(5):
        rect(d, bx + i * seg, by, bx + (i + 1) * seg, by + 8, fill=TXT if i % 2 == 0 else GOLD, outline=(28, 15, 46), width=0.8)
    for i, lab in ((0, '0'), (5, '40 m')):
        txt(d, bx + i * seg, by - 9, lab, 'body_b', 8.6, TXT, 'mm')
    txt(d, bx + 5 * seg + 10, by + 4, 'plan scale · 4 px = 1 m · north up · X = east · Y = south', 'body_i', 8.0, SUB, 'lm')
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], outline=(122, 94, 138), width=1.8)


def draw_bottom_plan(d):
    plan_water(d, '(the bay north of the sand peninsula · Lido Beach and the ocean at the west)')
    plan_beach(d)
    plan_speckles(d)
    plan_palapas(d)
    plan_tidal(d)
    plan_courts(d)
    plan_promenade_ground(d)
    plan_park(d)
    plan_nacre_heights(d)
    plan_coast(d)
    plan_beach_labels(d)
    plan_rulers(d, 664, 110, sb_x=200)
    plan_section_marks(d)


# =====================================================================
# FIRST FLOOR (y +16.0 m)
# =====================================================================
def draw_city_strip(d):
    """Lido Mile city (version 1, 345.2 x 55 m) on the first floor, east of the shops, running north-south."""
    cx = lambda v: PX(CITY_X0 + v)
    cy = lambda u: PY(CITY_U0 + u)
    rect(d, cx(0), cy(0), cx(CITY_W), cy(CITY_L), fill=(34, 20, 52), outline=GOLD, width=1.6, r=4)
    bands = [(0, 2, (74, 48, 85)), (2, 8, (74, 47, 94)), (8, 10.5, (112, 78, 134)), (10.5, 19.5, (74, 47, 94)),
             (19.5, 28.5, (59, 37, 80)), (28.5, 31, (112, 78, 134)), (31, 39, (74, 47, 94)),
             (39, 42, (76, 128, 143)), (42, 50, (47, 95, 115)), (50, 52, (76, 128, 143)), (52, 53, (59, 43, 71)), (53, 55, (78, 56, 84))]
    for a, b, col in bands:
        rect(d, cx(a), cy(0), cx(b), cy(CITY_L), fill=col)
    rect(d, cx(2), cy(0), cx(39), cy(34), fill=(88, 60, 110), r=3)
    rect(d, cx(2), cy(336), cx(39), cy(CITY_L), fill=(88, 60, 110), r=3)
    for (a, b) in [(34, 42), (98, 104), (146, 154), (204, 212), (228, 236), (290, 298)]:
        rect(d, cx(2), cy(a), cx(CITY_W), cy(b), fill=(74, 47, 94), alpha=220)
    for v in (21.6, 26.4):
        line(d, [(cx(v), cy(22)), (cx(v), cy(332))], (159, 127, 196), 1.1, 220)
    for (a, b) in [(8, 26), (110, 134), (154, 178), (240, 272), (300, 320)]:
        rect(d, cx(42) + 2, cy(a) + 2, cx(50) - 2, cy(b) - 2, fill=(168, 230, 207), outline=(28, 92, 72), width=1.0, r=10)
    for (code, a, b) in [('G2', 35, 41), ('G3', 99, 103), ('G4', 205.5, 210.5), ('G5', 230.5, 233.4), ('G6', 292.5, 297.5), ('G7', 341, 345.2)]:
        rect(d, cx(0), cy(a), cx(2), cy(b), fill=GREEN_FILL, outline=GREEN_LINE, width=1.2)
        txt(d, cx(0) - 5, cy((a + b) / 2), code, 'body_b', 7.2, MINT, 'rm')
    rect(d, cx(12), cy(0), cx(24), cy(3), fill=GREEN_FILL, outline=GREEN_LINE, width=1.2)
    vtxt(d, cx(46), cy(169), 'LONGLINE', 'body_b', 8.6, GOLD, spacing=1.6)
    vtxt(d, cx(24.2), cy(60), 'TRAM STREET', 'body_b', 7.0, TXT, spacing=0.8)
    vtxt(d, cx(15), cy(69), 'WEST ROW', 'body_b', 7.0, TXT, spacing=0.8)
    vtxt(d, cx(35), cy(69), 'EAST ROW', 'body_b', 7.0, TXT, spacing=0.8)
    txt(d, cx(20.5), cy(17), 'HINGE', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    txt(d, cx(20.5), cy(340.6), 'LIDO', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    txt(d, cx(0), cy(0) - 24, 'LIDO MILE · first floor y +16.0 m · east of the shops · runs north–south', 'body_b', 10.0, GOLD, 'la', spacing=0.4)
    txt(d, cx(0), cy(0) - 10, 'version 1 layout, unchanged: 345.2 × 55 m · 42 lots · rotated (u 0 Hinge north → u 345.2 Lido south · v 0 park frontage west → v 55 bay east)', 'body', 7.6, SUB, 'la')


def plan_ghost(d):
    """Ground floor below, faint."""
    poly(d, [(PX(x), PY(y)) for x, y in SAND_POLY], fill=(74, 58, 86), alpha=120)
    poly(d, [(PX(x), PY(y)) for x, y in SAND_POLY], outline=(110, 96, 130), width=1.2)
    poly(d, [(PX(x), PY(y)) for x, y in LIDO_POLY], fill=(150, 110, 140), alpha=90)
    rect(d, PX(COURTS[0]), PY(COURTS[2]), PX(COURTS[1]), PY(COURTS[3]), fill=(60, 96, 74), alpha=90)
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=(104, 78, 124), alpha=130)
    rect(d, PX(PARK_PX0), PY(PARK_Y0), PX(PARK_PX1), PY(PARK_Y1), fill=(40, 60, 98), alpha=140, outline=(110, 150, 200), width=1.2)
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=(84, 70, 104), alpha=140, outline=(170, 140, 190), width=1.2)
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(130, 100, 124), alpha=130)
    draw_coast(d, PX, PY, S3, False, alpha=90)
    g = (128, 118, 148)
    txt(d, PX(-14), PY(270), 'BELOW: LIDO BEACH', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(-62), PY(386), 'BELOW: THE TIDAL LIDO', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(6), PY(409), 'BELOW: SUNSET COURTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(215), PY(180), 'BELOW: THE BAY', 'body_b', 10.0, g, 'mm', spacing=1.2)
    txt(d, PX(-242), PY(420), 'BELOW: THE OCEAN', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(38), PY(31), 'BELOW: EXISTING COAST MAP (ground floor, true coordinates)', 'body_b', 8.0, g, 'ma', spacing=0.3)
    txt(d, PX(-118.6), PY(565), 'BELOW: FREERIDE PIER · y 0', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(81), PY(543), 'BELOW: NACRE HEIGHTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(24.2), PY(616.6), 'BELOW: MOON BASIN APARTMENTS', 'body_b', 7.0, g, 'mm', spacing=0.3)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], SUB, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')


def draw_top_plan(d):
    # open air over the bottom floor (ghost)
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], fill=AIR)
    plan_ghost(d)
    # first-floor plate: X 46..170, Y 36.74..510
    rect(d, PX(46), PY(PROM_Y0), PX(170), PY(PROM_Y1), fill=PAVE, outline=(206, 180, 226), width=1.8, r=4)
    # west balcony X 46..70 (24 m) in front of the shops, over the beach
    rect(d, PX(46), PY(PROM_Y0), PX(70), PY(PROM_Y1), fill=TERR)
    yy = PROM_Y0 + 12
    i = 0
    while yy < PROM_Y1 - 8:
        px = PX(51 if i % 2 == 0 else 65)
        circle(d, px, PY(yy), 5.0, fill=(92, 140, 110), outline=(28, 60, 50), width=0.8)
        circle(d, px - 3, PY(yy) - 3, 2.4, fill=(180, 226, 170))
        yy += 26
        i += 1
    vtxt(d, PX(58), PY(150), 'WEST BALCONY · 24 m over the beach', 'body_b', 8.6, (60, 36, 60), spacing=1.2)
    vtxt(d, PX(58), PY(392), 'open terrace in front of the shops', 'body_i', 7.6, (60, 36, 60), spacing=1.0)
    # shops on the first floor
    rect(d, PX(SHOP_X0), PY(PROM_Y0), PX(SHOP_X1), PY(PROM_Y1), fill=(72, 50, 96))
    draw_shop_bays(d, 'top')
    # back lane / gallery X 102..110
    rect(d, PX(SHOP_X1), PY(PROM_Y0), PX(CITY_X0 - 4), PY(PROM_Y1), fill=PAVE_DK)
    vtxt(d, PX(SHOP_X1 + 4), PY(150), 'BACK LANE · 8 m', 'body_i', 7.4, (236, 222, 214), spacing=1.0)
    # Nacre Plaza lane link (X 70..110, Y 256..272) with the stair well (head at X 102)
    a, b = LANES[3]
    rect(d, PX(SHOP_X0), PY(a), PX(PROM_X1), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    draw_stair_plan(d, 'first')
    # first-floor seam with the cove
    line(d, [(PX(46), PY(PROM_Y0)), (PX(170), PY(PROM_Y0))], GOLD, 2.0)
    # south terrace X 110..170, Y 381.94..510 with the communal waterfront pool (N28)
    rect(d, PX(110), PY(CITY_U0 + CITY_L), PX(170), PY(PROM_Y1), fill=(98, 70, 122), outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX(140), PY(398), 'SOUTH TERRACE · +16.0 m', 'body_b', 9.0, TXT, 'mm', spacing=0.6)
    txt(d, PX(140), PY(407), 'looks south to Nacre Heights and west over the Freeride Pier park', 'body_i', 7.6, (226, 214, 236), 'mm')
    txt(d, PX(140), PY(415), 'X 110–170 · Y 381.94–510', 'body', 7.0, SUB, 'mm')
    px0, px1, py0, py1 = POOL
    rect(d, PX(px0 - 3), PY(py0 - 3), PX(px1 + 3), PY(py1 + 3), fill=TERR, outline=GOLD, width=1.2, r=12)
    for (sx, sy) in ((px0 - 1.2, py0 + 10), (px0 - 1.2, py0 + 26), (px1 + 1.2, py0 + 10), (px1 + 1.2, py0 + 26)):
        rect(d, PX(sx) - 5, PY(sy) - 2, PX(sx) + 5, PY(sy) + 2, fill=(247, 196, 217) if sy < py0 + 18 else (251, 227, 160), outline=(28, 15, 46), width=0.7, r=1)
    rect(d, PX(px0), PY(py0), PX(px1), PY(py1), fill=(54, 122, 150), outline=(180, 230, 240), width=1.8, r=10)
    for k in range(1, 4):
        xx = px0 + (px1 - px0) * k / 4.0
        line(d, [(PX(xx), PY(py0 + 2)), (PX(xx), PY(py1 - 2))], (140, 205, 224), 1.2, 150)
    for k in range(3):
        yy = py1 - 6 - k * 8.5
        line(d, [(PX(px0 + 2), PY(yy)), (PX(px1 - 2), PY(yy))], (176, 226, 240), 1.0, 130)
    rect(d, PX(px0 + 9), PY(py1 - 9), PX(px1 - 9), PY(py1 - 4.6), fill=GOLD, outline=(28, 15, 46), width=0.8, r=2)
    txt(d, PX((px0 + px1) / 2), PY(py0 + 9.5), 'COMMUNAL WATERFRONT POOL', 'body_b', 7.0, (240, 250, 255), 'mm', spacing=0.3)
    txt(d, PX((px0 + px1) / 2), PY(py0 + 16.2), 'Pelagic Commons · +16.0 m', 'body_b', 6.2, (214, 240, 248), 'mm')
    for (tx, ty) in ((114.0, 448.0), (162.0, 448.0)):
        circle(d, PX(tx), PY(ty), 5.5, fill=(92, 140, 110), outline=(28, 60, 50), width=0.8)
        circle(d, PX(tx) - 3, PY(ty) - 3, 2.6, fill=(180, 226, 170))
    # pool tag: east of the plate, in the open air over the bay
    tag(d, PX(196), PY(470), [('COMMUNAL WATERFRONT POOL · first floor +16.0 m', 'body_b', 9.6, GOLD),
                               ('on the south terrace at the shop-row south end, beside Pelagic Commons (Y 444–500)', 'body', 8.2, TXT),
                               ('upstairs right next to Nacre Heights and the Freeride Pier skatepark', 'body_b', 8.2, MINT),
                               ('pool X 120–148, Y 452–490 (28 × 38 m) · sun deck, loungers, palms · view west over the park', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=(166, 214, 240), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(196), PY(470)), (PX(171), PY(470))], (166, 214, 240), 1.2)
    # stair tag (first floor): east of the plate, in the open air, leader to the lane
    tag(d, PX(196), PY(264), [('THE STAIR ARRIVES HERE · FIRST FLOOR +16.0 m', 'body_b', 9.6, GOLD),
                              ('head at X 102, Y 260.64–267.36 · steps run west down to Nacre Plaza (y 0)', 'body', 8.2, TXT),
                              ('back lane X 102–110 → shops and Lido Mile city', 'body_b', 8.2, MINT)],
        anchor='lm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(196), PY(264)), (PX(171), PY(264))], GOLD, 1.2)
    vtxt(d, PX(114), PY(150), 'SHOPS · FIRST FLOOR +16.0 m', 'serif_b', 10.6, (250, 236, 250), spacing=1.4)
    # city strip
    draw_city_strip(d)
    # open air note east of the plate
    xa, ya = PX(190), PY(60)
    txt(d, xa, ya, 'OPEN AIR · bottom floor below (y 0)', 'body_b', 10.6, (150, 140, 170), 'la', spacing=0.5)
    for i, ln in enumerate(['the bay below, north of the sand peninsula (X −80…380, Y 37–505)',
                            'Lido Beach and the Tidal Lido below at the west: the curling wave X −99…47, Y 300–480, with the Sunset Courts in its curl',
                            'Freeride Pier below at the south-west: X −292.1…54.8, Y 520–610.7 (reflected on the X axis)',
                            'Nacre Heights below: X 54–107.8, Y 518.3–612.4, meets the promenade south end · Moon Basin Apartments at the south (X −0.6…49.0, Y 611.6–621.6)',
                            'sand peninsula X −302…112, Y 510–651 · ocean west and south, the bay north',
                            'no first-floor deck east of X 170 in this plan (N20)']):
        txt(d, xa, ya + 18 + i * 14, '• ' + ln, 'body', 9.0, TXT, 'la')
    plan_rulers(d, 664, 140, sb_x=210)


# =====================================================================
# right column panels
# =====================================================================
def panel_title(d, x, y, s, w=900):
    txt(d, x, y, s, 'body_b', 11.2, GOLD, 'la', spacing=0.5)
    line(d, [(x, y + 17), (x + w, y + 17)], (86, 62, 58), 1.1)


def draw_notes_panel(d, x, y, title, blocks):
    panel_title(d, x, y, title)
    yy = y + 30
    for col, head, items in blocks:
        txt(d, x, yy, head, 'body_b', 10.0, col, 'la', spacing=0.4)
        yy += 16
        for it in items:
            for ln in wrap(d, '• ' + it, 'body', 9.3, 895, spacing=0.1):
                txt(d, x, yy, ln, 'body', 9.3, TXT, 'la')
                yy += 14.2
            yy += 3
        yy += 6
    return yy


def draw_levels_panel(d, x, y):
    panel_title(d, x, y, 'LEVELS · ONE STACK, TWO DRAWN FLOORS')
    yy = y + 34
    rows = [('+22.0 m', 'shop roofs on the first floor (single storey; the four two-room shops +20.2 m upstairs, N25)', SUB),
            ('+16.0 m', 'FIRST FLOOR: west balcony, eight shops, back lane, south terrace with the communal waterfront pool, Lido Mile city', GOLD),
            ('+16.0 m', 'Moon Basin Apartments roof (existing) · level with the first floor, at the south of the peninsula', (226, 180, 220)),
            ('+9.0 m', 'Barrel Shell roof · Barrel Bowl floor −2.8 m below the deck (new, N31)', SHELL_FILL),
            ('+8.8 m', 'Kelp House glasshouse for the alien botanics (new, N31)', MINT),
            ('+7.5 m', 'Tidegate shade fan at the promenade entry (new, N31)', SHELL_FILL),
            ('+4.6 m', 'V-ramp duo top in the Flow Yard (new, N32)', SHELL_FILL),
            ('+1.5 m', 'Flow Track rollers and banked berms · ≈ %d m loop (new, N32)' % FLOW_LEN, (240, 232, 214)),
            ('+0.5 m', 'floating stage in the Tide Lagoon (r %d m)' % STAGE_R, GOLD),
            ('+0.3 m', 'Tidal Lido deck: the curling wave, X −99…47, Y 300–480 · bottom floor y 0: promenade deck, Sunset Courts, Freeride Pier, Nacre Heights, Moon Basin Apartments, coast room', MINT),
            ('−0.2 m', 'tide-pool surface · pool bed −2.6 m', (166, 214, 250)),
            ('−0.45 m', 'Lido Beach sand (wide west beach and peninsula)', (243, 216, 164)),
            ('−0.8 m', 'the bay and the ocean', (120, 160, 196))]
    for h, s, col in rows:
        txt(d, x + 96, yy, h, 'body_b', 9.4, col, 'ra')
        for i, ln in enumerate(wrap(d, s, 'body', 9.3, 790, spacing=0.1)):
            txt(d, x + 108, yy, ln, 'body', 9.3, TXT, 'la')
            yy += 14.2
        yy += 5
        line(d, [(x, yy - 6), (x + 900, yy - 6)], (58, 40, 74), 0.8)
    return yy


def draw_shops_panel(d, x, y):
    panel_title(d, x, y, 'THE EIGHT SHOPS · DOUBLED · ON THE FIRST FLOOR (+16.0 m), BEHIND THE PROMENADE')
    yy = y + 30
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        two = sh['key'] in TWO_ROOM
        rect(d, x, yy, x + 900, yy + 128, fill=(36, 22, 54), outline=(70, 50, 86), width=1.0, r=6)
        rect(d, x + 10, yy + 10, x + 120, yy + 118, fill=col, outline=(28, 15, 46), width=1.2, r=5)
        tcol = ink_on(col)
        circle(d, x + 30, yy + 30, 12, fill=(28, 15, 46), outline=GOLD, width=1.2)
        txt(d, x + 30, yy + 30, str(sh['n']), 'body_b', 11.0, GOLD, 'mm')
        txt(d, x + 65, yy + 68, '%d m' % int(y1 - y0), 'serif_b', 21, tcol, 'mm')
        txt(d, x + 65, yy + 86, 'front', 'body_i', 8.2, tcol, 'mm')
        txt(d, x + 65, yy + 98, '× 32 m deep', 'body_b', 8.0, tcol, 'mm')
        txt(d, x + 136, yy + 12, sh['name'], 'serif_b', 17, TXT, 'la', spacing=0.3)
        txt(d, x + 136, yy + 37, sh['kind'], 'body_b', 9.6, SUB, 'la')
        q = QUARTERS[sh['quarter']]
        txt(d, x + 136, yy + 53, '%s · first floor · Y %d–%d m · %s' % (q['name'], y0, y1, ('2 rooms + upstairs (+20.2 m)' if two else 'one room, single storey')), 'body_b', 9.2, GOLD, 'la')
        txt(d, x + 136, yy + 69, sh['short'], 'body_i', 9.0, TXT, 'la')
        txt(d, x + 136, yy + 85, 'sound: ' + sh['sound_short'], 'body', 8.8, SUB, 'la')
        w2 = int(y1 - y0) // 2
        rect(d, x + 136, yy + 100, x + 136 + w2 * 4, yy + 110, fill=(120, 90, 140), r=2)
        txt(d, x + 136 + w2 * 4 + 6, yy + 105, 'v2c %d m' % w2, 'body', 8.0, SUB, 'lm')
        rect(d, x + 136, yy + 112, x + 136 + (y1 - y0) * 4, yy + 122, fill=GOLD, r=2)
        txt(d, x + 136 + (y1 - y0) * 4 + 6, yy + 117, 'v3–v8 %d m ×2' % int(y1 - y0), 'body_b', 8.0, TXT, 'lm')
        if sh['key'] == 'pelagic':
            txt(d, x + 700, yy + 69, 'the pool is on the terrace beside →', 'body_b', 8.4, (166, 214, 240), 'la')
        yy += 136
    return yy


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
    sy = yy + 34
    txt(d, x, sy - 16, 'SAND · black at Coonglove & Glass → violet → pink → shell → pale gold at the Lido', 'body_b', 9.2, GOLD, 'la')
    n = 180
    for i in range(n):
        yb = PROM_Y0 + i / n * (650 - PROM_Y0)
        rect(d, x + i * 5, sy, x + (i + 1) * 5 + 1, sy + 26, fill=sand_at(yb))
    rect(d, x, sy, x + n * 5, sy + 26, outline=(28, 15, 46), width=1.2)
    for (ym, lab) in [(37, 'black · cove'), (150, 'violet'), (250, 'pink'), (360, 'shell'), (510, 'pale gold · Lido')]:
        px = x + (ym - PROM_Y0) / (650 - PROM_Y0) * n * 5
        line(d, [(px, sy + 26), (px, sy + 32)], TXT, 1.0)
        txt(d, px, sy + 35, lab, 'body_b', 7.8, TXT, 'ma')
        txt(d, px, sy + 46, 'Y %d' % ym, 'body', 7.4, SUB, 'ma')
    return sy + 60


def draw_compare_panel(d, x, y):
    panel_title(d, x, y, 'V6 → V7 AT A GLANCE')
    rows = [('Tidal Lido', 'v6: X −78…−30, Y 366–452 (48 × 86 m) · v7: a curling wave on the sand, X −99…47, Y 300–480 (%.2f ha, ≈ %.1f×), open to the promenade, wraps the Sunset Courts' % (LIDO_HECT, LIDO_RATIO)),
            ('Flow Yard', 'new: Flow Track pump loop (3.6 m ribbon, rollers + banked berms, ≈ %d m) · V-ramp duo 20 × 12 m (4.6 m) · ocean ledge · Barrel Bowl 2.8 m deep' % FLOW_LEN),
            ('Boost Run', 'new: 5 m hoverboard sightseeing track, ≈ %d m, X 47, Y 342 → X 39, Y 463 · %d boost pads (lime chevrons)' % (BOOST_LEN, PAD_COUNT)),
            ('Tide Lagoon', 'v6: 2 tide pools + a floating stage · v7: 3 tide pools (X −91…−56, Y 407–454) with kelp, floating stage r 5 m at (−55, 446)'),
            ('Xenoflora', 'new: 3 alien botanic beds in the south arm (X −34…30, Y 465–478) and 3 patches on the open sand north of the Lido (Y 172, 214, 256)'),
            ('Shell pavilions', 'new: Kelp House glasshouse (8.8 m) · Barrel Shell (9.0 m) · Tidegate shade fan (7.5 m) at the promenade entry'),
            ('Sunset Courts', 'unchanged: X −18…30, Y 368–448 · bleachers, basketball, roller rink · now inside the Lido curl'),
            ('Palapas', 'v6: 7 along the shore Y 100–340 · v7: 6 along the shore Y 96–262 and 2 south of the Lido (Y 470, 486); bonfire rings stay'),
            ('Vertical view', 'new panel 3: section A–A′ west → east at Y 330 · section B–B′ north → south at X −58 · heights 17 px = 1 m (×1.85)'),
            ('Unchanged from v6', 'Freeride Pier reflected (X −292.1…54.8, Y 520–610.7) · Nacre Heights · Moon Basin Apartments · curved shoreline and peninsula · Cove Bridge · pool upstairs · observation deck · stair, eight shops, back lane, Lido Mile city')]
    yy = y + 32
    for a, b in rows:
        txt(d, x, yy, a, 'body_b', 9.4, GOLD, 'la')
        for ln in wrap(d, b, 'body', 9.3, 650, spacing=0.1):
            txt(d, x + 250, yy, ln, 'body', 9.3, TXT, 'la')
            yy += 14.2
        yy += 4
    return yy


def draw_measured_panel(d, x, y):
    panel_title(d, x, y, 'MEASURED COORDINATES · REAL GAME DATA (metres)')
    secs = [('COAST ROOM · coast-geometry.js (X = x east, Y = z south)', [
        ('Coastal Alley (start)', 'x 0–3.4 · z 10.4–17.0'),
        ('East Pier · Sticky Ghosts Arcade', 'x 3.435–26 · z 10.375–17.045 (22.57 × 6.67 m)'),
        ('Eastern Pier deck 1', 'x 26–51.33 · z 11.74–15.68 (25.33 × 3.94 m)'),
        ('Eastern Pier landing apron', 'x 47.56–51.33 · z 15.68–22.07'),
        ('Landing Quay deck', 'x 45.39–53.39 · z 22.07–24.40'),
        ('Black Sand Cove shore', 'x 53.14–77 · z 5.293–36.738'),
        ('Coonglove & Glass shell', 'x 58–74 · z 13.71–33.71 (16.0 × 20.0 m)'),
        ('Doors · the Sig · Moon Pool', '(58, 19.21) · (66.9, 13.71) · (55.65, 25.85) · (68, 29.71) r 2.5'),
    ]), ('FREERIDE PIER · mobility/rooftop-course.js (park units × 0.42 m)', [
        ('Park bounds', 'x −108..108 · z −520..306 (90.72 × 346.92 m) · plan X −292.1…54.8, Y 520–610.7'),
        ('Moon Basin Apartments', 'x −134..−110 · z 174..292 · roof 15.96 m ≈ +16.0 m · plan X −0.6…49.0, Y 611.6–621.6'),
        ('Nacre Heights tile avenue', 'x −80..−48 · z 262..430 (13.44 × 70.56 m) · plan X 54–106.9, Y 585.5–599.0'),
        ('Nacre Heights gate · towers', 'x −97..−31 · z 309 (gate 6.3 m) · six towers z 312–432, 15.96–26.88 m · plan gate X 56.1'),
        ('Lido Beach · checker terrace', 'z −518..−432 · x −36..36, z −474..−446 · plan tip X −291.2…−255.1'),
        ('Park beach shore · shoreZ', 'z −500 (bank drop 0.42 m) · plan X −283.7, the west tip at the ocean'),
        ('Opal pavilion · lifeguard', 'x 42..80, z −504..−478 · x 16..28, z −488..−476'),
        ('Motel Nacre · launch ramp', 'x 52..88, z −392..−348 · x 58..82, z −422..−400'),
        ('Dreampunk Relay · Signal Spire', 'x 86..108, z 224..300 (roof 7.81 m) · x 100..108, z −124..−44 (roof 8.65 m)'),
        ('Nacre Riviera district', 'z −520..−234 · riviera.z0 = bounds.z0 in the game data · plan X −292…−172 (west tip)'),
    ])]
    yy = y + 32
    for head, rows in secs:
        txt(d, x, yy, head, 'body_b', 9.4, MINT, 'la', spacing=0.3)
        yy += 17
        for a, b in rows:
            txt(d, x, yy, a, 'body_b', 8.8, TXT, 'la')
            txt(d, x + 230, yy, b, 'body', 8.8, SUB, 'la')
            yy += 14.4
        yy += 8
    return yy


# =====================================================================
# VERTICAL VIEW · panel 3: sections A-A' and B-B'
# =====================================================================
def draw_vertical_panel(d):
    x0, x1 = 60, 60 + PLAN_W
    top = P3_TOP
    rect(d, x0, top, x1, top + P3_H, fill=(20, 14, 36), outline=(122, 94, 138), width=1.8)

    # ---------- Section A-A': west -> east at Y 330 ----------
    SXA, XA0 = 9.2, -116.0
    datA = top + 504.0
    SV = 17.0

    def ax(x):
        return x0 + 22 + (x - XA0) * SXA

    def ay(h):
        return datA - h * SV

    for h in (-4, 0, 4, 8, 12, 16, 20, 24):
        col = GOLD if h == 16 else ((170, 156, 190) if h == 0 else (64, 48, 84))
        dashed(d, [(ax(XA0), ay(h)), (ax(193), ay(h))], col, 1.3 if h == 16 else 0.9, dash=14, gap=10, alpha=220 if h == 16 else 160)
        txt(d, ax(XA0) - 8, ay(h) - 1, (('+%d' % h) if h else '0') if h >= 0 else ('−%d' % -h), 'body_b', 8.4, col if h in (0, 16) else SUB, 'rm')
    txt(d, ax(XA0) - 8, ay(24) - 18, 'm', 'body_b', 8.4, SUB, 'rm')
    txt(d, x0 + 22, top + 40, 'SECTION A–A′ · WEST → EAST AT Y 330 m · THROUGH THE LIDO NORTH ARM (V-RAMP, FLOW TRACK, KELP HOUSE, BARREL SHELL, TIDEGATE), THE PROMENADE, THE SHOPS AND LIDO MILE CITY', 'body_b', 10.2, GOLD, 'la', spacing=0.4)
    txt(d, x0 + 22, top + 60, 'along the cut 9.2 px = 1 m · heights 17 px = 1 m (×1.85) · X −116…193 m · cut down to −4 m · section B below at ×2.4', 'body_i', 8.4, SUB, 'la')

    def hrect(xa, xb, ha, hb, **kw):
        rect(d, ax(xa), ay(hb), ax(xb), ay(ha), **kw)

    SH = shore_x(330.0)
    sandc = sand_at(330.0)
    # ocean, sand, bay
    hrect(XA0, SH, -3.6, -0.8, fill=BAY)
    hrect(SH, 110.0, -3.6, -0.45, fill=sandc)
    hrect(110.0, 193.0, -3.6, -0.8, fill=BAY)
    for xa, xb in ((XA0, SH), (110.0, 193.0)):
        line(d, [(ax(xa), ay(-0.8)), (ax(xb), ay(-0.8))], (150, 200, 230), 1.3, 210)
    line(d, [(ax(SH), ay(-0.45)), (ax(54), ay(-0.45))], (250, 236, 240), 1.3, 230)
    # Lido deck + piles
    for xp in (-90, -78, -66, -54, -42, -30, -18, -6, 6, 18, 30, 42):
        rect(d, ax(xp) - 1.5, ay(-0.2), ax(xp) + 1.5, ay(-3.6), fill=(22, 54, 76))
    hrect(-94.0, 46.0, -0.2, 0.3, fill=LIDO_LT, outline=GOLD, width=1.3)
    # V-ramp duo
    vr = [(-92, 0.3), (-90, 0.75), (-88, 1.5), (-86, 2.6), (-84.5, 3.8), (-83, 4.45), (-82, 4.6),
          (-81, 4.45), (-79.5, 3.8), (-78, 2.6), (-76, 1.5), (-74, 0.75), (-72, 0.3)]
    poly(d, [(ax(px), ay(h)) for px, h in vr] + [(ax(-72), ay(0.3)), (ax(-92), ay(0.3))],
         fill=(190, 184, 180), outline=(60, 40, 60), width=1.1)
    line(d, [(ax(px), ay(h)) for px, h in vr], (250, 246, 240), 2.0)
    txt(d, ax(-82), ay(5.2), 'V-RAMP DUO · +4.6 m', 'body_b', 8.0, (250, 246, 240), 'mb')

    # Flow Track rollers
    def bump(cx, w, h):
        pts = [(ax(cx - w / 2.0 + w * i / 12.0), ay(0.3 + h * math.sin(math.pi * i / 12.0))) for i in range(13)]
        poly(d, pts + [(ax(cx + w / 2.0), ay(0.3)), (ax(cx - w / 2.0), ay(0.3))], fill=CONC, outline=(60, 40, 60), width=1.0)

    for cx, w, h in ((-62, 9, 1.3), (-50, 10, 1.5), (-38, 9, 1.2)):
        bump(cx, w, h)
    txt(d, ax(-48), ay(2.5), 'FLOW TRACK · rollers +1.2–1.5 m', 'body_b', 7.6, (240, 232, 214), 'mb')

    # Kelp House glasshouse
    kp = qcurve((-22, 0.3), (-11, 11.2), (5, 0.3), 22)
    poly(d, [(ax(px), ay(h)) for px, h in kp], fill=GLASS_FILL, outline=SHELL_FILL, width=2.2, alpha=235)
    for f in (0.3, 0.5, 0.7, 0.9):
        px = -22 + 27 * f
        hh = 0.3 + 8.5 * math.sin(math.pi * f)
        line(d, [(ax(px), ay(0.5)), (ax(px), ay(hh))], SHELL_FILL, 1.0, 190)
    line(d, [(ax(-22), ay(0.3)), (ax(5), ay(0.3))], SHELL_FILL, 2.2)
    txt(d, ax(-9), ay(9.4), 'KELP HOUSE · +8.8 m', 'body_b', 8.0, MINT, 'mb')
    # Barrel Shell + Barrel Bowl
    bp = qcurve((7, 0.3), (17, 12.6), (27.5, 0.3), 24)
    poly(d, [(ax(px), ay(h)) for px, h in bp], fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=240)
    for f in (0.25, 0.45, 0.65, 0.82):
        px = 7 + 20.5 * f
        hh = 0.3 + 8.9 * math.sin(math.pi * f) + 0.15
        line(d, [(ax(px), ay(0.5)), (ax(px), ay(hh))], (170, 148, 152), 1.0, 200)
    bowl = [(11.5, 0.3), (12.6, -1.3), (15, -2.3), (17.5, -2.8), (20, -2.3), (22.4, -1.3), (23.5, 0.3)]
    poly(d, [(ax(px), ay(h)) for px, h in bowl] + [(ax(23.5), ay(0.3)), (ax(11.5), ay(0.3))],
         fill=(54, 122, 150), outline=(180, 230, 240), width=1.4)
    txt(d, ax(17.2), ay(9.5), 'BARREL SHELL · +9.0 m · Bowl −2.8 m', 'body_b', 8.0, GOLD, 'mb')
    # Tidegate fan
    tg = qcurve((27.5, 0.3), (31, 10.2), (45, 7.2), 20)
    poly(d, [(ax(px), ay(h)) for px, h in tg] + [(ax(45), ay(0.3)), (ax(27.5), ay(0.3))],
         fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=225)
    for f in (0.25, 0.5, 0.75):
        px = 27.5 + 17.5 * f
        line(d, [(ax(43.5), ay(0.4)), (ax(px), ay(6.6 - 3.2 * f))], (150, 128, 140), 1.0, 190)
    txt(d, ax(36.2), ay(8.2), 'TIDEGATE FAN · +7.5 m', 'body_b', 8.0, (240, 226, 206), 'mb')
    # entry steps X 46..54
    for i in range(4):
        hrect(46.0 + i * 2.0, 54.0, -0.45 + i * 0.19, -0.45 + (i + 1) * 0.19, fill=(214, 196, 210), outline=(60, 40, 60), width=0.6)

    # promenade deck X 54..110 at 0.0
    hrect(54.0, 110.0, -0.8, 0.0, fill=PAVE, outline=(206, 180, 226), width=1.2)
    # columns and first-floor plate
    for xp in (56, 66, 78, 90, 100, 110):
        rect(d, ax(xp) - 2.2, ay(16.0), ax(xp) + 2.2, ay(0.0), fill=(128, 102, 156))
    for xp in (116, 140, 164, 170):
        rect(d, ax(xp) - 2.2, ay(16.0), ax(xp) + 2.2, ay(-3.6), fill=(128, 102, 156))
    hrect(46.0, 170.0, 15.2, 16.0, fill=(160, 132, 184), outline=GOLD, width=1.4)
    # balcony rail X 46..70
    line(d, [(ax(46), ay(16.0)), (ax(46), ay(17.2))], GOLD, 1.6)
    line(d, [(ax(46), ay(17.2)), (ax(70), ay(17.2))], GOLD, 1.4)
    # shops X 70..102 (+16.0 .. +22.0)
    hrect(70.0, 102.0, 16.0, 22.0, fill=(104, 76, 126), outline=(246, 231, 200), width=1.6)
    for i in range(6):
        wx = 72.0 + i * 5.0
        hrect(wx, wx + 3.4, 17.4, 20.4, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    txt(d, ax(86), ay(23.2), 'THE EIGHT SHOPS · +16.0 → +22.0 m', 'body_b', 8.6, (250, 236, 250), 'mb')
    # Lido Mile city X 114..169
    hrect(114.0, 140.0, 16.0, 21.0, fill=(84, 60, 108), outline=(246, 231, 200), width=1.6)
    hrect(140.0, 169.0, 16.0, 22.5, fill=(92, 66, 116), outline=(246, 231, 200), width=1.6)
    for i in range(4):
        wx = 117.0 + i * 5.6
        hrect(wx, wx + 3.6, 17.6, 20.2, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    for i in range(4):
        wx = 143.0 + i * 6.0
        hrect(wx, wx + 3.8, 17.6, 20.6, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    txt(d, ax(141.5), ay(23.8), 'LIDO MILE CITY · +16.0 m', 'body_b', 8.6, GOLD, 'mb')
    # small labels
    txt(d, ax(57.0), ay(1.2), 'PROMENADE · y 0 · open undercroft', 'body_b', 7.6, (240, 230, 250), 'lb')
    txt(d, ax(52.0), ay(16.0) + 30, 'WEST BALCONY', 'body_b', 6.8, GOLD, 'mb')
    hrect(102.0, 110.0, 16.0, 16.02, fill=(160, 132, 184))
    txt(d, ax(106.0), ay(16.0) + 22, 'BACK LANE', 'body_b', 6.6, (236, 222, 214), 'mb')
    txt(d, ax(-108.0), ay(-1.3), 'OCEAN · −0.8 m', 'body_b', 8.0, (150, 200, 230), 'lb')
    txt(d, ax(50.0), ay(-1.6), 'sand −0.45 m', 'body_b', 7.4, (64, 42, 60), 'ma')
    txt(d, ax(176.0), ay(-1.3), 'THE BAY', 'body_b', 8.4, (150, 200, 230), 'lb')
    txt(d, x0 + 22, top + 592,
        'LEFT → RIGHT: ocean · Lido deck from X −94 (the curling wave) · V-ramp duo · Flow Track rollers · Kelp House glasshouse · Barrel Shell over the Barrel Bowl · Tidegate fan · entry steps · sand · '
        'promenade y 0 under the shops · FIRST FLOOR +16.0 m: west balcony, eight shops, back lane, Lido Mile city on piles over the bay · open air east of X 170.',
        'body', 8.6, SUB, 'la')

    # ---------- Section B-B': north -> south at X -58 ----------
    topB = top + 640.0
    SYB, YB0 = 12.5, 278.0
    SV = 30.0
    datB = topB + 310.0

    def bx(y):
        return x0 + 22 + (y - YB0) * SYB

    def by(h):
        return datB - h * SV

    def vrect(ya, yb, ha, hb, **kw):
        rect(d, bx(ya), by(hb), bx(yb), by(ha), **kw)

    txt(d, x0 + 22, topB, 'SECTION B–B′ · NORTH → SOUTH AT X −58 m · THROUGH FLOW YARD, THE FLOW TRACK, THE TIDE LAGOON (POOL −2.6 m) AND THE FLOATING STAGE · Y 278–502 m', 'body_b', 10.2, MINT, 'la', spacing=0.4)
    txt(d, x0 + 22, topB + 20, 'along the cut 12.5 px = 1 m · heights 30 px = 1 m (×2.4) · grid −4 … +6 m', 'body_i', 8.4, SUB, 'la')
    for h in (-4, 0, 3, 6):
        col = (170, 156, 190) if h == 0 else (64, 48, 84)
        dashed(d, [(bx(YB0), by(h)), (bx(502), by(h))], col, 1.0, dash=14, gap=10, alpha=170)
        txt(d, bx(YB0) - 8, by(h) - 1, (('+%d' % h) if h else '0') if h >= 0 else ('−%d' % -h), 'body_b', 8.4, (200, 186, 214) if h == 0 else SUB, 'rm')
    # bay + sand
    vrect(494.0, 502.0, -3.2, -0.8, fill=BAY)
    line(d, [(bx(494), by(-0.8)), (bx(502), by(-0.8))], (150, 200, 230), 1.3, 210)
    vrect(YB0, 494.0, -3.2, -0.45, fill=sand_at(410.0))
    line(d, [(bx(472), by(-0.45)), (bx(494), by(-0.45))], (250, 236, 240), 1.3, 230)
    # deck + piles
    for yp in (318, 332, 348, 366, 384, 404, 420, 434, 458, 468):
        rect(d, bx(yp) - 1.5, by(0.3), bx(yp) + 1.5, by(-3.2), fill=(22, 54, 76))
    vrect(313.0, 472.0, -0.2, 0.3, fill=LIDO_LT, outline=GOLD, width=1.3)
    # Boost Run crossing
    vrect(342.8, 347.8, 0.3, 0.58, fill=(96, 86, 170), outline=MINT, width=1.2)
    txt(d, bx(345.3), by(1.3), 'BOOST RUN · 5 m', 'body_b', 7.8, MINT, 'mb')
    # Flow Track rollers at Y 355.5 and 401
    for cy, w, h in ((355.5, 9, 1.4), (401.0, 9, 1.2)):
        pts = [(bx(cy - w / 2.0 + w * i / 12.0), by(0.3 + h * math.sin(math.pi * i / 12.0))) for i in range(13)]
        poly(d, pts + [(bx(cy + w / 2.0), by(0.3)), (bx(cy - w / 2.0), by(0.3))], fill=CONC, outline=(60, 40, 60), width=1.0)
    txt(d, bx(362), by(2.0), 'FLOW TRACK rollers', 'body_b', 7.8, (240, 232, 214), 'mb')
    # tide pools
    def pool(edges, bed):
        pts = [(bx(y), by(h)) for y, h in edges]
        poly(d, pts, fill=(54, 122, 150), outline=(180, 230, 240), width=1.5)
        line(d, [(bx(edges[0][0] + 0.8), by(-0.2)), (bx(edges[-1][0] - 0.8), by(-0.2))], (190, 232, 246), 1.2, 210)
        for ky in bed:
            line(d, [(bx(ky), by(-2.4)), (bx(ky + 0.6), by(-1.6)), (bx(ky - 0.4), by(-0.7))], (126, 214, 168), 1.4, 210)

    pool([(409.5, 0.3), (411, -1.0), (413, -2.4), (421, -2.6), (428, -2.4), (430, -1.0), (431.5, 0.3)], (416, 420, 426))
    pool([(437.5, 0.3), (439, -1.0), (441.5, -2.4), (446, -2.6), (450.5, -2.4), (453, -1.0), (454.5, 0.3)], (439.5, 452.5))
    txt(d, bx(420.5), by(-1.25), 'TIDE POOL · −2.6 m', 'body_b', 7.2, (236, 248, 255), 'mm')
    # floating stage: float + disc
    vrect(442.4, 449.6, 0.02, 0.3, fill=(196, 150, 70), outline=(28, 15, 46), width=1.0)
    vrect(441.2, 450.8, 0.3, 0.55, fill=GOLD, outline=(28, 15, 46), width=1.2)
    txt(d, bx(446.0), by(1.5), 'FLOATING STAGE · +0.5 m', 'body_b', 7.8, GOLD, 'mb')
    # labels
    txt(d, bx(284.0), by(-0.6), 'LIDO BEACH · sand −0.45 m', 'body_b', 7.4, (64, 42, 60), 'mb')
    txt(d, bx(320.0), by(0.55), 'DECK +0.3 m', 'body_b', 7.0, (244, 236, 222), 'lb')
    txt(d, bx(498.0), by(0.9), 'THE BAY', 'body_b', 8.0, (150, 200, 230), 'mb')
    txt(d, bx(482.0), by(-0.6), 'sand', 'body_b', 7.0, (64, 42, 60), 'mb')
    txt(d, x0 + 22, topB + 448,
        'LEFT → RIGHT: Lido Beach sand · the Lido deck (X −58 cut, from Y 313 to 472) · Boost Run · Flow Track rollers · two tide pools (surface −0.2 m, bed −2.6 m) · the floating stage on its float · '
        'the Xenoflora beds sit east of this cut · sand · the bay at the corner (Y 494).',
        'body', 8.6, SUB, 'la')


def draw_height_panel(d, x, y):
    panel_title(d, x, y, 'HEIGHTS IN THE VERTICAL VIEW (metres above the promenade deck, y 0)')
    rows = [('+22.0', 'shop roofs on the first floor (single storey; two-room shops +20.2 m upstairs, N25)', SUB),
            ('+16.0', 'FIRST FLOOR: west balcony, eight shops, back lane, south terrace with the communal pool, Lido Mile city', GOLD),
            ('+9.0', 'Barrel Shell roof · Barrel Bowl floor −2.8 m below the deck', SHELL_FILL),
            ('+8.8', 'Kelp House glasshouse (X −22…5, Y 303–333)', MINT),
            ('+7.5', 'Tidegate shade fan at the promenade entry (X 26…45, Y 320–339)', SHELL_FILL),
            ('+4.6', 'V-ramp duo top (Flow Yard, X −92…−72, Y 336–348)', SHELL_FILL),
            ('+1.5', 'Flow Track rollers and banked berms (≈ %d m loop)' % FLOW_LEN, (240, 232, 214)),
            ('+0.5', 'floating stage in the Tide Lagoon (r %d m at −55, 446)' % STAGE_R, GOLD),
            ('+0.3', 'Tidal Lido deck — the curling wave, X −99…47, Y 300–480', LIDO_LT),
            ('0.0', 'promenade deck · bottom floor (y 0)', MINT),
            ('−0.2', 'tide-pool surface · pool bed −2.6 m', (166, 214, 250)),
            ('−0.45', 'Lido Beach sand', (243, 216, 164)),
            ('−0.8', 'the bay and the ocean', (120, 160, 196))]
    yy = y + 32
    for h, s, col in rows:
        txt(d, x + 64, yy, h.replace('-', '−'), 'body_b', 9.4, col, 'ra')
        for ln in wrap(d, s, 'body', 9.3, 815, spacing=0.1):
            txt(d, x + 76, yy, ln, 'body', 9.3, TXT, 'la')
            yy += 14.2
        yy += 4
        line(d, [(x, yy - 5), (x + 900, yy - 5)], (58, 40, 74), 0.8)
    return yy



# =====================================================================
# CLEARANCE VIEW · panel 4: real park heights vs the +16.0 m first floor
# =====================================================================
RK = 0.42                      # real metres per park unit (PARK_SCALE, mobility/rooftop-course.js)
CLC_X0, CLC_X1 = -300.0, 180.0
CLC_SX = 2780.0 / (CLC_X1 - CLC_X0)
CLC_SY = 18.0
CLC_LEFT = 104.0
CLC_GROUND = P4_TOP + 600.0
CLC_RAIL = 0        # placeholder, set in draw_clearance_panel


def CX(x):
    return CLC_LEFT + (x - CLC_X0) * CLC_SX


def CY(h):
    return CLC_GROUND - h * CLC_SY


LAD_COL = {'tower': (226, 196, 222), 'apt': (247, 196, 217), 'hill': (96, 204, 176), 'bldg': (160, 148, 228),
           'slush': (150, 136, 214), 'rail': (166, 214, 250), 'pavilion': (232, 206, 226), 'lifeguard': (232, 160, 190)}

# name, park z0, z1, park x0, x1, top (park units), kind
ELEV = [
    ('Moon Basin Apartments', 174, 292, -134, -110, 38, 'apt'),
    ('Opal Arms', 314, 348, -112, -86, 46, 'tower'),
    ('Nacre Tower', 360, 392, -114, -88, 60, 'tower'),
    ('Tide Court', 404, 432, -112, -88, 54, 'tower'),
    ('Nacre Heights gate', 308.4, 309.6, -97, -31, 15, 'gate'),
    ('Angelwing', 312, 344, -42, -16, 38, 'tower'),
    ('Moon Row', 356, 386, -42, -16, 50, 'tower'),
    ('Pearl Spire', 398, 428, -42, -16, 64, 'tower'),
    ('Nacre Riviera west hill', -340, -250, -104, -66, 23, 'hill'),
    ('Nacre Riviera east hill', -334, -250, 64, 106, 21, 'hill'),
    ('Breakwater descent', -114, 14, -96, -60, 17, 'hill'),
    ('west Lido dune', -478, -438, -104, -64, 4.6, 'hill'),
    ('east Lido dune', -484, -440, 64, 102, 4.4, 'hill'),
    ('Slush House', 16, 88, 16, 88, 18.6, 'slush'),
    ('rooftop deck', 36, 102, 36, 102, 7.2, 'deck'),
    ('Tidal ridge', -42, 54, -24, 48, 11, 'hill'),
    ('Lantern rolling street', 51, 105, 62, 98, 6, 'hill'),
    ('Signal Spire', -124, -44, 100, 108, 20.6, 'bldg'),
    ('Pirate TV', -40, 32, -40, 32, 18.6, 'bldg'),
    ('Dreampunk Relay', 224, 300, 86, 108, 18.6, 'bldg'),
    ('Moonspire terrace', 192, 250, -36, -12, 9, 'deck'),
    ('Moonspire bridge', 250, 264, -12, -6, 9, 'deck'),
    ('Moonspire overlook', 264, 294, -6, 24, 9, 'deck'),
    ('Lantern balcony', 150, 207, -64, -40, 8.2, 'deck'),
    ('Tideglass annex', 174, 250, -36, -12, 8.2, 'deck'),
    ('Motel Nacre', -392, -348, 52, 88, 7, 'bldg'),
    ('opal pavilion', -504, -478, 42, 80, 8.6, 'pavilion'),
    ('Lido lifeguard tower', -488, -476, 16, 28, 21, 'lifeguard'),
]


def draw_clearance_panel(d):
    x0, x1 = 60, 60 + PLAN_W
    top = P4_TOP
    rect(d, x0, top, x1, top + P4_H, fill=(20, 14, 36), outline=(122, 94, 138), width=1.8)
    txt(d, x0 + 22, top + 20, 'CLEARANCE VIEW · FREERIDE PIER + NACRE HEIGHTS · NORTH-LOOKING ELEVATION IN REAL METRES ABOVE THE PARK DECK (y 0)',
        'serif_b', 17.0, TXT, 'la', spacing=0.6)
    txt(d, x0 + 22, top + 46, 'Far → near: Moon Basin Apartments and Nacre Heights at the back, the park in front · horizontal: plan X in metres, 5.79 px = 1 m · vertical: 18 px = 1 m · real metre = park unit × 0.42 m · tall pieces are cut at 30 m',
        'body', 8.6, SUB, 'la')
    # grid
    for h in (0, 4, 8, 12, 16, 20, 24, 28):
        yy = CY(h)
        if h == 16:
            continue
        if h == 0:
            line(d, [(CX(CLC_X0), yy), (CX(CLC_X1), yy)], (170, 152, 190), 1.6)
        else:
            dashed(d, [(CX(CLC_X0), yy), (CX(CLC_X1), yy)], (84, 66, 104), 1.0, dash=6, gap=6)
        txt(d, CX(CLC_X0) - 8, yy, ('+%d' % h) if h else '0', 'body_b', 8.6, SUB, 'rm')
    # ground strip
    gy = CY(0.0)
    rect(d, CX(CLC_X0), gy, CX(-283.7), gy + 22, fill=(20, 44, 72))
    rect(d, CX(-283.7), gy, CX(112.0), gy + 22, fill=(150, 122, 100))
    rect(d, CX(112.0), gy, CX(CLC_X1), gy + 22, fill=(20, 44, 72))
    txt(d, (CX(CLC_X0) + CX(-283.7)) / 2, gy + 11, 'OCEAN', 'body_b', 7.4, (196, 222, 246), 'mm', spacing=0.3)
    txt(d, CX(-115.0), gy + 11, 'PARK · FREERIDE PIER (reflected) · plan X −292.1…54.8', 'body_b', 7.8, (56, 36, 40), 'mm', spacing=0.2)
    txt(d, CX(83.0), gy + 11, 'NACRE HEIGHTS · X 54–107.8', 'body_b', 7.8, (56, 36, 40), 'mm', spacing=0.2)
    txt(d, (CX(112.0) + CX(CLC_X1)) / 2, gy + 11, 'THE BAY', 'body_b', 7.4, (196, 222, 246), 'mm', spacing=0.3)

    # structures, far -> near
    def mound(xa, xb, h, col, edge):
        pts = [(CX(xa), CY(0.0))]
        n = 26
        for i in range(n + 1):
            t = i / n
            pts.append((CX(xa + (xb - xa) * t), CY(h * math.sin(math.pi * t) ** 2)))
        pts.append((CX(xb), CY(0.0)))
        poly(d, pts, fill=col, outline=edge, width=1.4, alpha=235)

    def slab(xa, xb, h, col, edge, alpha=255, post_every=None):
        rect(d, CX(xa), CY(h), CX(xb), CY(h) + 7, fill=col, outline=edge, width=1.3, r=2, alpha=alpha)
        if post_every:
            n = max(2, int(round((xb - xa) / post_every)) + 1)
            for i in range(n):
                px_ = xa + 0.6 + (xb - xa - 1.2) * i / (n - 1)
                line(d, [(CX(px_), CY(h) + 7), (CX(px_), CY(0.0))], col, 2.0, 140)

    def towerbox(xa, xb, h, fill, edge, band=44):
        rect(d, CX(xa), CY(h), CX(xb), CY(0.0), fill=fill, outline=edge, width=1.4, r=3)
        rect(d, CX(xa) + 4, CY(h) + 4, CX(xb) - 4, CY(h) + band, fill=(255, 255, 255), alpha=30, r=2)
        n = max(3, int((xb - xa) / 4.5))
        for i in range(1, n):
            xx = xa + (xb - xa) * i / n
            line(d, [(CX(xx), CY(h) + band + 6), (CX(xx), CY(0.0) - 3)], (40, 26, 56), 0.6, 70)

    items = []
    for (nm, z0, z1, xa, xb, hu, kind) in ELEV:
        ya, yb = prx(z0), prx(z1)
        if ya > yb:
            ya, yb = yb, ya
        yc = pry((xa + xb) / 2.0)
        items.append((yc, ya, yb, xa, xb, hu * RK, kind, nm))
    items.sort(key=lambda t: -t[0])
    for (yc, ya, yb, xa, xb, h, kind, nm) in items:
        if kind == 'hill':
            mound(ya, yb, h, (40, 96, 86), (127, 224, 194))
        elif kind == 'apt':
            towerbox(ya, yb, h, (206, 164, 196), (247, 196, 217))
        elif kind == 'tower':
            towerbox(ya, yb, h, (224, 194, 220), (247, 226, 240))
        elif kind == 'gate':
            rect(d, CX(ya), CY(h), CX(ya + 0.8), CY(0.0), fill=(224, 194, 220), outline=(247, 226, 240), width=1.2, r=2)
        elif kind == 'bldg':
            towerbox(ya, yb, h, (136, 124, 202), (204, 194, 242), band=32)
        elif kind == 'slush':
            towerbox(ya, yb, h, (124, 110, 188), (204, 194, 242), band=32)
            line(d, [(CX(ya), CY(19.6 * RK)), (CX(yb), CY(19.6 * RK))], (166, 214, 250), 2.0)
        elif kind == 'deck':
            slab(ya, yb, h, (176, 156, 202), (40, 28, 60), post_every=7.0)
        elif kind == 'pavilion':
            slab(ya, yb, h, (232, 206, 226), (40, 28, 60), post_every=3.6)
            for i in range(6):
                px_ = ya + (yb - ya) * i / 5.0
                line(d, [(CX(px_), CY(16.8 * RK)), (CX(px_), CY(0.0))], (232, 206, 226), 2.4, 220)
            line(d, [(CX(ya), CY(16.8 * RK)), (CX(yb), CY(16.8 * RK))], (232, 206, 226), 2.4, 220)
        elif kind == 'lifeguard':
            for f in (0.2, 0.8):
                line(d, [(CX(ya + (yb - ya) * f), CY(15.3 * RK)), (CX(ya + (yb - ya) * f), CY(0.0))], (232, 160, 190), 2.2)
            towerbox(ya, yb, 21 * RK, (232, 160, 190), (252, 214, 228), band=12)

    # first-floor plate (dashed band X 46-170, 16.0 -> 15.2 m)
    for yy in (CY(16.0), CY(15.2)):
        dashed(d, [(CX(46), yy), (CX(170), yy)], (255, 230, 170), 1.3, dash=6, gap=4)
    for xx in (46.0, 170.0):
        dashed(d, [(CX(xx), CY(16.0)), (CX(xx), CY(15.2))], (255, 230, 170), 1.3, dash=6, gap=4)
    # the +16.0 m first-floor datum
    dashed(d, [(CX(CLC_X0), CY(16.0)), (CX(CLC_X1), CY(16.0))], GOLD, 2.6, dash=14, gap=8)
    txt(d, CX(CLC_X0) - 8, CY(16.0) - 11, '+16.0', 'body_b', 9.8, GOLD, 'rm')
    txt(d, CX(CLC_X1) - 6, CY(16.0) - 6, 'FIRST FLOOR +16.0 m', 'body_b', 10.4, GOLD, 'rb', spacing=0.4)

    # labels
    txt(d, CX(14.0), CY(14.5), 'MOON BASIN APARTMENTS', 'body_b', 8.6, (58, 28, 58), 'mm', spacing=0.4)
    txt(d, CX(14.0), CY(13.2), 'roof 15.96 m ≈ +16.0 m', 'body_b', 7.8, (58, 28, 58), 'mm')
    for (cxm, hy, nm, vs) in [(65.3, 19.32, 'OPAL ARMS', '19.32 m'), (84.2, 25.20, 'NACRE TOWER', '25.20 m'), (101.9, 22.68, 'TIDE COURT', '22.68 m'),
                              (64.1, 15.96, 'ANGELWING', '15.96 m'), (82.1, 21.00, 'MOON ROW', '21.00 m'), (99.8, 26.88, 'PEARL SPIRE', '26.88 m')]:
        txt(d, CX(cxm), CY(hy - 1.2), nm, 'body_b', 7.6, (60, 30, 60), 'mm', spacing=0.2)
        txt(d, CX(cxm), CY(hy - 2.9), vs, 'body_b', 7.2, (60, 30, 60), 'mm')
    txt(d, CX(-109.0), CY(8.65) - 5, 'SIGNAL SPIRE · 8.65 m', 'body_b', 8.0, TXT, 'mb', spacing=0.2)
    txt(d, CX(-75.4), CY(7.81) - 5, 'PIRATE TV · 7.81 m', 'body_b', 8.0, TXT, 'mb', spacing=0.2)
    txt(d, CX(-51.9), CY(9.3), 'SLUSH HOUSE · 7.81 m', 'body_b', 8.0, TXT, 'mb', spacing=0.2)
    txt(d, CX(-36.0), CY(19.6 * RK), 'sky rail 8.23 m', 'body_b', 7.4, (166, 214, 250), 'lm')
    txt(d, CX(-44.7), CY(3.02) - 4, 'ROOFTOP DECK · 3.02 m', 'body_b', 7.6, TXT, 'mb', spacing=0.2)
    txt(d, CX(-229.0), CY(2.94) - 5, 'MOTEL NACRE · 2.94 m', 'body_b', 7.8, TXT, 'mb', spacing=0.2)
    txt(d, CX(-197.6), CY(6.5), 'NACRE RIVIERA HILLS', 'body_b', 7.6, (226, 246, 238), 'mm', spacing=0.2)
    txt(d, CX(-197.6), CY(5.3), 'west 9.66 m · east 8.82 m', 'body_b', 7.2, (226, 246, 238), 'mm', spacing=0.1)
    txt(d, CX(-94.7), CY(3.5), 'BREAKWATER DESCENT · 7.14 m', 'body_b', 7.6, (226, 246, 238), 'mm', spacing=0.2)
    txt(d, CX(11.0), CY(2.3), 'MOONSPIRE TERRACE · BRIDGE · OVERLOOK 3.78 m', 'body_b', 7.4, (58, 28, 58), 'mm', spacing=0.1)
    tag(d, CX(36.4), CY(7.81) - 6, [('DREAMPUNK RELAY', 'body_b', 7.8, TXT), ('roof 7.81 m', 'body', 7.4, GOLD)], anchor='mb',
        fill=(24, 16, 40), outline=(166, 214, 250), padx=5, pady=2.5, lead=1.5, radius=4, ow=1.0, shadow=True)
    tag(d, CX(-266.0), CY(8.82) - 6, [('LIDO LIFEGUARD TOWER · 8.82 m', 'body_b', 7.8, TXT),
                                       ('OPAL PAVILION · 3.61 m · colonnade 7.06 m', 'body', 7.4, (247, 226, 240))], anchor='mb',
        fill=(24, 16, 40), outline=(232, 160, 190), padx=5, pady=2.5, lead=1.5, radius=4, ow=1.0, shadow=True)

    # clearance arrows + tags
    def arrow(x, h0, h1, col=GOLD):
        line(d, [(x, CY(h0)), (x, CY(h1))], col, 1.8)
        poly(d, [(x, CY(h1) - 1), (x - 5.5, CY(h1) + 8), (x + 5.5, CY(h1) + 8)], fill=col)
        poly(d, [(x, CY(h0) + 1), (x - 5.5, CY(h0) - 8), (x + 5.5, CY(h0) - 8)], fill=col)

    def ctag(x, ymid, l1, l2, edge=GOLD):
        tag(d, x, ymid, [(l1, 'body_b', 9.6, edge), (l2, 'body', 7.8, TXT)], anchor='mm',
            fill=(24, 16, 40), outline=edge, padx=6, pady=3, lead=1.55, radius=4, ow=1.1, shadow=True)

    arrow(CX(-190.0), 9.66, 16.0)
    ctag(CX(-190.0), (CY(16.0) + CY(9.66)) / 2, '6.34 m clear', 'over the west hill · 9.66 m')
    arrow(CX(-266.0), 8.82, 16.0)
    ctag(CX(-266.0), (CY(16.0) + CY(8.82)) / 2, '7.18 m clear', 'over the lifeguard tower · 8.82 m')
    arrow(CX(36.4), 7.81, 16.0, (166, 214, 250))
    ctag(CX(36.4), (CY(16.0) + CY(7.81)) / 2, '8.19 m clear', 'Dreampunk Relay · 7.81 m', (166, 214, 250))
    line(d, [(CX(24.8), CY(15.96)), (CX(24.8), CY(17.66))], (247, 196, 217), 1.3)
    ctag(CX(24.8), CY(19.15), 'Apartments roof 15.96 m ≈ +16.0 m', 'flush with the first floor', (247, 196, 217))

    # ---------- height ladder ----------
    lt = top + 648
    txt(d, x0 + 22, lt, 'HEIGHT LADDER · EVERY REAL PIECE IN METRES ABOVE THE PARK DECK · park units × 0.42 m · GOLD TICK = FIRST FLOOR +16.0 m', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    lad = [('Pearl Spire tower', 64, 'tower'), ('Nacre Tower', 60, 'tower'), ('Tide Court tower', 54, 'tower'), ('Moon Row tower', 50, 'tower'),
           ('Opal Arms tower', 46, 'tower'), ('Angelwing tower', 38, 'tower'), ('Moon Basin Apartments roof', 38, 'apt'), ('Nacre Riviera west hill', 23, 'hill'),
           ('Lido lifeguard tower', 21, 'lifeguard'), ('Nacre Riviera east hill', 21, 'hill'), ('Signal Spire roof', 20.6, 'bldg'), ('Slush House sky rail', 19.6, 'rail'),
           ('Slush House roof', 18.6, 'slush'), ('Pirate TV roof', 18.6, 'bldg'), ('Dreampunk Relay roof', 18.6, 'bldg'), ('Breakwater descent hill', 17, 'hill'),
           ('Opal pavilion colonnade', 16.8, 'pavilion'), ('Nacre Heights gate', 15, 'tower')]
    colx = 1040.0
    bscale = 24.0
    baroff = 290.0
    for i, (nm, u, kind) in enumerate(lad):
        c, r = divmod(i, 9)
        bx = x0 + 22 + c * colx
        by = lt + 28 + r * 46
        col = LAD_COL[kind]
        h = u * RK
        txt(d, bx, by + 8, nm, 'body_b', 9.2, TXT, 'lm')
        bxr = bx + baroff
        rect(d, bxr, by + 2, bxr + 28 * bscale, by + 14, fill=(42, 32, 62), r=2)
        rect(d, bxr, by + 2, bxr + h * bscale, by + 14, fill=col, r=2, alpha=235)
        line(d, [(bxr + 16 * bscale, by - 4), (bxr + 16 * bscale, by + 20)], GOLD, 1.8)
        txt(d, bxr + 28 * bscale + 8, by + 8, '%.2f m' % h, 'body_b', 9.2, col, 'lm')
    yy = lt + 442
    for s_ in ['REAL METRES = PARK UNITS × 0.42 m (PARK_SCALE in mobility/rooftop-course.js) · each bar is the top of the piece above the park deck (y 0) · scale 24 px = 1 m, cut at 28 m.',
               'Below the deck: bowls — main −4.62…−7.25 m deep, clover −4.83…−5.67, square −4.62, serpentine −3.95…−4.28, pearl −3.99…−4.20 · ramps: Lido launch 2.35 m (lip 2.31), Moonspire 1.93, Lantern 1.76, Freestyle 1.26, original 1.18 (lip 1.47) · deck posts 0.36 m.',
               'CORRECTION: v6 and v7 printed park roof heights in park units and called them metres (+18.6, +20.6, +21.0, +16.8 m). The real heights are 7.81, 8.65, 8.82 and 7.06 m. Monorail, sky rails, towers, hills, beach and every other measured piece keep their value.']:
        txt(d, x0 + 22, yy, s_, 'body', 8.4, (200, 186, 214), 'la')
        yy += 13.4


def draw_clearance_notes(d, x, y):
    return draw_notes_panel(d, x, y, 'CLEARANCE CHECK · THE +16.0 m FIRST FLOOR vs REAL PARK HEIGHTS · QUESTIONS N34–N35', [
        (GOLD, 'THE ANSWER: THE FIRST FLOOR CLEARS THE WHOLE PARK', [
            'Nothing in Freeride Pier reaches +16.0 m. The tallest piece is the Nacre Riviera west hill: 23 park units = 9.66 m (plan X −216.5…−178.7, Y 593.1–609.0) → 6.34 m of clear air below the first floor. The east hill is 21 units = 8.82 m → 7.18 m clear.',
            'Clearance at each tall piece: west hill 9.66 m → 6.34 m · east hill and Lido lifeguard tower 8.82 m → 7.18 m · Signal Spire 8.65 m → 7.35 m · Slush House sky rail 8.23 m → 7.77 m · three roofs at 7.81 m (Slush House, Pirate TV, Dreampunk Relay) → 8.19 m · Breakwater descent hill 7.14 m → 8.86 m · opal pavilion colonnade 7.06 m → 8.94 m · Nacre Heights gate 6.30 m → 9.70 m.',
            'Everything else in the park is lower: Moonspire terrace, bridge and overlook 3.78 m · opal pavilion deck 3.61 m · Tideglass annex and Lantern balcony 3.44 m · rooftop deck 3.02 m · Motel Nacre 2.94 m · rolling hills 4.62, 2.52 and 1.9 m.',
        ]),
        (MINT, 'WHERE THE FIRST FLOOR SITS · THE VERTICAL VIEW', [
            'The first-floor plate is plan X 46–170 and ends at Y 510. The park north gates G2..G7 sit at Y 520, 10 m further south. No part of the first floor is above the park: the whole 90.72 × 346.92 m block is open to the sky.',
            'The nearest thing to the plate is Dreampunk Relay (X 20.4–52.3, Y 520–529.2, roof 7.81 m). It overlaps the plate in X (46–52.3) but not in Y: 10 m north of the plate at its closest point. Its roof is 8.19 m below the floor.',
            'Moon Basin Apartments roof: 38 units = 15.96 m, 4 cm below the first floor and flush with it (panel 4, left). The apartment block (Y 611.6–621.6) and Nacre Heights (Y 518.3–612.4) stand outside the park on the same deck; their towers rise above +16.0 m: Opal Arms 19.32, Angelwing 15.96, Moon Row 21.00, Tide Court 22.68, Nacre Tower 25.20, Pearl Spire 26.88 m.',
        ]),
        ((166, 214, 250), 'PARK HEIGHT CORRECTION: v6 AND v7 → v8', [
            'The park data gives heights in park units. One park unit = 0.42 m (PARK_SCALE in mobility/rooftop-course.js; the cabin 5.52 units ≈ 2.3 m confirms it). The coast room, Nacre Heights towers and Moon Basin Apartments already used real metres; v6 and v7 printed the park heights in park units and called them metres.',
            'Corrected on this sheet: Signal Spire +20.6 → 8.65 m · Pirate TV, Slush House, Dreampunk Relay +18.6 → 7.81 m · Lido lifeguard tower +21.0 → 8.82 m · opal pavilion +8.6 → 3.61 m, colonnade +16.8 → 7.06 m · Motel Nacre +7.0 → 2.94 m · rooftop deck +7.2 → 3.02 m · Moonspire terrace, bridge, overlook +9.0 → 3.78 m · Lantern balcony, Tideglass annex +8.2 → 3.44 m · Slush House sky rail +19.6 → 8.23 m · hills: Tidal ridge +11.0 → 4.62 m, Breakwater descent +17.0 → 7.14 m, Lantern rolling street +6.0 → 2.52 m, Nacre Riviera west hill +23.0 → 9.66 m, east hill +21.0 → 8.82 m, Lido dunes 1.93 and 1.85 m.',
            'Panels 1–3 keep their v7 layout and drawings; only the park height labels change. Bowls and ramps keep their values in metres.',
        ]),
        ((247, 196, 217), 'QUESTIONS N34–N35', [
            'N34. The +16.0 m first floor gives 6.34 m of clear air or more over the whole park (panel 4). Keep the park fully open above, or add a balcony or skybridge from the first floor out over the park?',
            'N35. A skybridge from the south terrace (Y 510, +16.0 m) to the Moon Basin Apartments roof (Y 611.6, 15.96 m) would be level and 101.6 m long, over the park east side (X 46–52 at Dreampunk Relay, 8.19 m below). Build it?',
            'Still open from v6 and v7: N13, N15, N20, N22, N25, N28, N29, N30–N33.',
        ]),
    ])


# =====================================================================
# build
# =====================================================================
def gate_x(code):
    for (c, z0, z1) in PARK_GATES:
        if c == code:
            a, b = sorted((prx(z0) + 0.8, prx(z1) - 0.8))
            return ('%.1f–%.1f' % (a, b)).replace('-', '−')
    return '?'


def build():
    global OX, OY, PL_BOX
    canvas = Image.new('RGBA', (W * SS, H * SS), BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d)
    draw_change_block(d)

    # ---------- plan 1: bottom floor ----------
    OX, OY = 60.0 - FR_X0 * S3, float(P1_TOP)
    PL_BOX = (60, P1_TOP, 60 + PLAN_W, P1_TOP + PLAN_H)
    txt(d, 60, P1_TOP - 28, 'BOTTOM FLOOR · y 0 · THE WEST PENINSULA · REFLECTED PARK · COVE BRIDGE · north up · existing coast map, Freeride Pier and Nacre Heights in true metres · new pieces are proposed', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_bottom_plan(d)
    txt(d, 60, PL_BOX[3] + 12, 'BOTTOM FLOOR · the promenade deck is open under the shops · the eight shops sit on the first floor (+16.0 m) · the park is reflected on the X axis on the west peninsula · Nacre Heights meets the promenade south end', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yn = draw_notes_panel(d, XR, PL_BOX[1] + 24, 'BOTTOM FLOOR · MEASURED · THE TIDAL LIDO IN V7 · GATES · QUESTIONS', [
        (MINT, 'MEASURED, NOT MOVED', [
            'Coast room: Coastal Alley; East Pier (arcade pier) x 3.435–26, z 10.375–17.045; Eastern Pier decks x 26–53.39, z 11.74–24.40; Black Sand Cove; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), doors (58, 19.21) and (66.9, 13.71); the Sig (55.65, 25.85).',
            'Freeride Pier: x −108..108, z −520..306 (90.72 × 346.92 m). Reflected on the X axis from v5 and moved west: X −292.08…54.84, Y 520–610.72. Nothing inside the park changes but the reflection. Nacre Riviera is the park’s own south district (z −520…−234, riviera.z0 = bounds.z0 in the game data) → the west tip, X −292…−172; its Lido beach (z −518…−432) is the ocean tip, X −291…−255. Dreampunk Relay building x 86–108, z 224–300 (roof 7.81 m = 18.6 park units × 0.42) → X 20.4–52.3, Y 520–529.2.',
            'Nacre Heights attached at the park east end: city x −112..112, z 304..432 → X 54–107.8, Y 518.3–612.4; tile walkway x −80..−48, z 262..430 → Y 585.5–599.0 (13.44 m wide); gate z 309 → X 56.1 (6.3 m); six towers (15.96–26.88 m); Moon Basin Apartments x −134..−110, z 174..292 → X −0.6…49.0, Y 611.6–621.6, roof 15.96 m ≈ +16.0 m, at the south.',
        ]),
        (GOLD, 'THE TIDAL LIDO REBUILT IN VERSION 7 (PROPOSED, N30–N33)', [
            'A much larger stage with a dynamic shape: the Lido grows from 48 × 86 m to a curling wave on the sand, X −99…47, Y 300–480 (%.2f ha, ≈ %.1f× the v6 deck). It hugs the Sunset Courts on three sides; the courts keep their v6 place (X −18…30, Y 368–448). The open mouth faces the promenade and the bonfire rings.' % (LIDO_HECT, LIDO_RATIO),
            'Flow Yard (west body, north half): Flow Track, a closed pump-track loop with a 3.6 m concrete ribbon, rollers and banked berms (≈ %d m); the V-ramp duo (20 × 12 m, 4.6 m high) after the scooter-ramp photo; the ocean ledge; and the Barrel Bowl (2.8 m deep) under the Barrel Shell.' % FLOW_LEN,
            'Boost Run: a 5 m hoverboard sightseeing track (≈ %d m) with %d boost pads (lime chevrons). It starts at Tidegate (promenade entry, X 47, Y 342), runs along the north arm, south between the Tide Lagoon and the courts, then east along the south arm to the observation-deck lip (X 39, Y 463).' % (BOOST_LEN, PAD_COUNT),
            'Tide Lagoon (west body, south half): three tide pools with kelp — Kelp Pool and Glass Pool, plus the stage pool with the floating stage (r %d m at −55, 446).' % STAGE_R,
            'Xenoflora Garden: 3 alien botanic beds in the south arm (X −34…30, Y 465–478) and 3 Xenoflora patches on the open sand north of the Lido (Y 172, 214, 256); the Kelp House glasshouse tends the collection.',
            'Shell pavilions (after the creator’s shell reference): Kelp House (glasshouse, X −23…5, Y 303–333, 8.8 m), Barrel Shell (X 7…27.5, Y 305…332, 9.0 m) and the Tidegate shade fan at the entry (X 26…45, Y 320–339, 7.5 m).',
            'Palapas: 6 along the shore north of the Lido (Y 96–262) and 2 south of it (Y 470, 486). Bonfire rings, the observation deck, the stair, the eight shops, Lido Mile city, the park, Nacre Heights, the pool and the Cove Bridge stay as v6. The vertical view is panel 3.',
        ]),
        ((166, 214, 250), 'GATES · ENTER THE PARK FROM THE NORTH SAND', [
            'G1 Cove Gate stays on the cove at world (77, 21.5) — the Cove Bridge starts here. G2..G7 sit on the park north edge (Y 520) at their true park z: G2 X %s · G3 %s · G4 %s · G5 %s · G6 %s · G7 %s.' % (gate_x('G2'), gate_x('G3'), gate_x('G4'), gate_x('G5'), gate_x('G6'), gate_x('G7')),
        ]),
        ((247, 196, 217), 'ANSWERS AND OPEN QUESTIONS', [
            'Answered by the creator: v6 approved (fifth brief: the reflected park, Nacre Heights, the pool upstairs and the Cove Bridge). Sixth brief: a much larger Tidal Lido with a dynamic shape, skate and hoverboard tracks, mini ramps, boost pads, aquatic and alien botanics, creative architecture and a vertical view — built here.',
            'Open: N13 stair landing on the city side. N15 enlarge Coonglove & Glass later? N20 city rotation. N22 Nacre Plaza lane stair? N25 shop upstairs at +20.2 m? N28 pool place and size. N29 Cove Bridge route and width.',
            'New: N30 Tidal Lido size and curling-wave shape, X −99…47, Y 300–480, around the Sunset Courts? N31 shell pavilions: Kelp House, Barrel Shell, Tidegate fan? N32 Boost Run route, %d boost pads, V-ramp duo, Barrel Bowl and Xenoflora beds? N33 the vertical view (sections A–A′ and B–B′)?' % PAD_COUNT,
        ]),
    ])
    ycmp = draw_compare_panel(d, XR, yn + 26)
    ypal = draw_palette_panel(d, XR, ycmp + 26)
    draw_levels_panel(d, XR, ypal + 24)

    # ---------- plan 2: first floor ----------
    OX, OY = 60.0 - FR_X0 * S3, float(P2_TOP)
    PL_BOX = (60, P2_TOP, 60 + PLAN_W, P2_TOP + PLAN_H)
    txt(d, 60, P2_TOP - 28, 'FIRST FLOOR · y +16.0 m · THE SHOPS, THE COMMUNAL WATERFRONT POOL AND LIDO MILE · north up · same frame (X −340…380 m, Y 0…664 m) · ground floor below shown faint', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_top_plan(d)
    txt(d, 60, PL_BOX[3] + 12, 'FIRST FLOOR · west balcony, the eight doubled shops, the back lane, the Nacre Plaza lane stair (down to y 0), the south terrace with the communal waterfront pool, and Lido Mile city east of everything, running north–south', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yy = draw_shops_panel(d, XR, P2_TOP + 24)
    yy = draw_measured_panel(d, XR, yy + 30)
    draw_notes_panel(d, XR, yy + 30, 'FIRST FLOOR · FROM VERSION 6, STILL CURRENT · OPEN QUESTIONS', [
        (GOLD, 'FIRST FLOOR (y +16.0 m, PROPOSED)', [
            'West balcony X 46–70 (24 m) in front of the shops, over the beach. Nacre Riviera is not here: it is the park’s west district (X −292…−172).',
            'Eight doubled shops X 70–102, same Y spans as v3/v4/v5 (44–500). Fronts 44–56 m, 32 m deep. Four with 2 rooms + upstairs (+20.2 m, N25).',
            'The communal waterfront pool (N28): X 120–148, Y 452–490 (28 × 38 m) on the south terrace (+16.0 m), beside Pelagic Commons (shop 8, Y 444–500) — upstairs right next to Nacre Heights and the Freeride Pier skatepark. Sun deck, loungers, palms.',
            'The stair arrives in the Nacre Plaza lane: head at X 102, Y 260.64–267.36; steps run west down to the ground floor. Back lane X 102–110.',
            'South terrace X 110–170, Y 381.94–510 (+16.0 m): the pool, sun deck and palms; looks south to Nacre Heights and west over the park.',
            'Lido Mile city X 114–169, Y 36.74–381.94 (55 × 345.2 m), first floor +16.0 m, version 1 layout rotated. Gates G2..G7 on the west edge face the back lane.',
            'East of X 170 is open air. Moon Basin Apartments roof (15.96 m ≈ +16.0 m) is down at the south of the peninsula.',
        ]),
        ((247, 196, 217), 'QUESTIONS FOR THIS FLOOR', [
            'N28. Is the pool right on the south terrace (X 120–148, Y 452–490)? N25. Shop upstairs at +20.2 m? N22. Stair in the Nacre Plaza lane? N20. City rotation right (Hinge north, Lido south)?',
        ]),
    ])

    # ---------- panel 3: vertical view ----------
    txt(d, 60, P3_TOP - 28, 'VERTICAL VIEW · SECTIONS A–A′ (WEST → EAST AT Y 330 m) AND B–B′ (NORTH → SOUTH AT X −58 m) · THROUGH THE TIDAL LIDO, PROMENADE, SHOPS AND LIDO MILE CITY · heights exaggerated ×1.85', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_vertical_panel(d)
    yh = draw_height_panel(d, XR, P3_TOP + 24)
    draw_notes_panel(d, XR, yh + 30, 'THE TIDAL LIDO IN V7 · SIX IDEAS · QUESTIONS N30–N33', [
        (GOLD, 'THE SIX IDEAS OF THE NEW TIDAL LIDO', [
            '1 · A much larger stage: from 48 × 86 m to a curling wave, X −99…47, Y 300–480 (%.2f ha, ≈ %.1f× the v6 deck) that wraps the Sunset Courts and opens to the promenade.' % (LIDO_HECT, LIDO_RATIO),
            '2 · A dynamic shape: the deck follows the shore, curls around the courts and ends in a lip by the observation deck; no straight edges.',
            '3 · Tracks and mini ramps for skaters and hoverboarders: Flow Track pump loop (3.6 m ribbon, rollers, banked berms, ≈ %d m), V-ramp duo (4.6 m), ocean ledge, Barrel Bowl (2.8 m deep).' % FLOW_LEN,
            '4 · Boost pads: Boost Run is a 5 m hoverboard sightseeing line (≈ %d m) with %d boost pads (lime chevrons) from Tidegate, along the north arm, past the Tide Lagoon and the Xenoflora beds, to the observation-deck lip.' % (BOOST_LEN, PAD_COUNT),
            '5 · Sightseeing aquatic and alien botanics: Tide Lagoon (three tide pools, kelp, floating stage r %d m), Xenoflora Garden (3 beds in the south arm; 3 patches on the open sand at Y 172, 214 and 256), tended from the Kelp House glasshouse.' % STAGE_R,
            '6 · Creative architecture: three shell pavilions after the creator’s shell reference — Kelp House (glass, 8.8 m), Barrel Shell (cream, 9.0 m, Barrel Bowl under it) and the Tidegate shade fan (7.5 m). Plus the vertical view: sections A–A′ and B–B′ through the whole stack.',
        ]),
        ((247, 196, 217), 'QUESTIONS N30–N33', [
            'N30. Is the Tidal Lido size and curling-wave shape right (X −99…47, Y 300–480, around the Sunset Courts)?',
            'N31. Three shell pavilions — Kelp House, Barrel Shell, Tidegate fan: keep this style, or push further?',
            'N32. Boost Run route with %d boost pads, the V-ramp duo, Barrel Bowl and the Xenoflora beds — right mix?' % PAD_COUNT,
            'N33. Is the vertical view (A–A′ at Y 330, B–B′ at X −58, heights ×1.85) the right kind of extra view?',
            'Still open from v6: N13, N15, N20, N22, N25, N28, N29.',
        ]),
    ])

    # ---------- panel 4: clearance view ----------
    txt(d, 60, P4_TOP - 28, 'CLEARANCE VIEW · NORTH-LOOKING ELEVATION OF FREERIDE PIER AND NACRE HEIGHTS IN REAL METRES (park units × 0.42 m) · THE +16.0 m FIRST FLOOR OVER EVERYTHING THE PARK BUILDS', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_clearance_panel(d)
    draw_clearance_notes(d, XR, P4_TOP + 24)

    # footer
    line(d, [(60, FOOT_Y), (3890, FOOT_Y)], (86, 62, 58), 1.2)
    txt(d, 60, FOOT_Y + 20,
        'NACRE PROMENADE · VERSION 8 · REAL PARK METRES · CLEARANCE VIEW: THE +16.0 m FIRST FLOOR OVER FREERIDE PIER · THE GLASS HOUSE IN THE MINI SKATEPARK STAYS · FIRST FLOOR +16.0 m · 27 DEC 2026 · PLAN ONLY — no game code, data, test or earlier map changed · '
        'version 1 (docs/lido-mile-map.png), the v2 plans, v3a/v3b, v4, v5, v6 and v7 stay for comparison · measured pieces use the real game coordinates',
        'body', 10.0, (154, 134, 174), 'lm', spacing=0.2)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, 'lido-mile-map-v8.png')
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    out = build()
    print('wrote %s (%d x %d): version 8' % (os.path.relpath(out, os.getcwd()), W, H))


if __name__ == '__main__':
    main()
