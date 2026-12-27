"""Redraw the Nacre Promenade map plans, version 5 (docs/lido-mile-map-v5.png).

Version 5 follows the creator's notes of 27 Dec 2026 (after v4):
  * the Freeride Pier turn of v4 is right; nothing inside the park changes;
  * Lido Beach is much wider from west to east, with room on the sand for
    The Tidal Lido (back from v3) and Sunset Courts (the v2 sports park);
  * Freeride Pier sits on a sand peninsula (sand all round, ocean south and
    east, the bay north);
  * Nacre Heights is attached at the park east end again (rotated with the
    park, true park units x 0.42 m); the separate block by the promenade is
    removed;
  * the new Dreampunk Relay zone is deleted; the existing Dreampunk Relay
    building on the park is marked; Nacre Riviera is part of Freeride Pier;
  * the first floor is +16.0 m; the stair stands in the Nacre Plaza lane.

Sheet: two plans stacked, north up, plan scale 4 px = 1 m — bottom floor
(y 0) on top, first floor (y +16.0 m) below. Plan only: no game code, data,
test or earlier map changed. Run from the repo:

    python tools/make-promenade-v5.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
"""
import math
import os

from PIL import Image, ImageDraw

from promenade_kit import (QUARTERS, SHOPS, sand_color, rect, line, dashed, circle, ellipse,
                           poly, txt, vtxt, tag, wrap)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')

W, H = 3280, 5840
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

# ---------- plan frame (north up: X east, Y south, metres) ----------
S3 = 4.0
FR_X0, FR_X1, FR_Y0, FR_Y1 = -100.0, 460.0, 0.0, 660.0
P1_TOP = 344
P2_TOP = 3068
OX, OY = 60.0 - FR_X0 * S3, float(P1_TOP)
PL_BOX = (60, P1_TOP, 2300, P1_TOP + int((FR_Y1 - FR_Y0) * S3))
XR = 2350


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
TIDAL = (-62.0, -14.0, 362.0, 448.0)
COURTS = (-4.0, 44.0, 366.0, 446.0)
SHORE_PTS = [(36.74, 52.5), (48, 49), (70, 40), (100, 24), (140, 2), (190, -26), (245, -50),
             (305, -66), (365, -76), (420, -80), (465, -74), (495, -58)]
PEN_PTS = [(-40, 510), (-18, 522), (-8, 548), (-10, 590), (2, 622), (35, 640), (100, 648),
           (190, 650), (290, 648), (380, 642), (430, 626), (455, 600), (458, 566), (446, 538),
           (430, 514), (395, 508), (340, 502), (280, 498), (210, 497), (150, 500), (110, 508)]
SAND_POLY = [(x, y) for (y, x) in SHORE_PTS] + PEN_PTS + [(54.0, 510.0), (54.0, 36.74)]


def prx(z):
    """Freeride Pier park, turned 180 degrees from v3b: old north (z -520) -> west end."""
    return 30.0 + (z - PARK_Z0) * K


def pry(x):
    """Freeride Pier park: old east edge (x 108, gates) -> south edge Y 610.72."""
    return 520.0 + (x - PARK_X0) * K


PARK_Y1 = pry(PARK_X1)                               # 610.72


# ---------- Nacre Heights, attached at the park east end (same rotation) ----------
NH_X0, NH_X1 = prx(304), prx(432)                    # 376.08 .. 429.84
NH_Y0, NH_Y1 = pry(-112), pry(112)                   # 518.32 .. 612.40
APT_X0, APT_X1 = prx(NH_APTS[2]), prx(NH_APTS[3])    # 321.48 .. 371.04
APT_Y0, APT_Y1 = pry(NH_APTS[0]), pry(NH_APTS[1])    # 509.08 .. 519.16
AV_X0, AV_X1 = NH_X0, prx(NH_AVENUE[3])              # 376.08 .. 429.00 (z 304..430)
AV_Y0, AV_Y1 = pry(NH_AVENUE[0]), pry(NH_AVENUE[1])  # 531.76 .. 545.20
GATE_X = prx(NH_GATE[2])                             # 378.18
GATE_Y0, GATE_Y1 = pry(NH_GATE[0]), pry(NH_GATE[1])  # 524.62 .. 552.34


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
    txt(d, 62, 84, 'VERSION 5 · THE WIDE BEACH · THE PENINSULA · FIRST FLOOR +16.0 m', 'serif_b', 31, GOLD, 'la', spacing=1.2)
    txt(d, 62, 130,
        'Built from v4: Lido Beach widened west–east, The Tidal Lido and Sunset Courts back on the sand, Freeride Pier on a sand peninsula, Nacre Heights attached at the park east end again · '
        'north up, plan scale 4 px = 1 m · frame X −100…460 m, Y 0…660 m · existing coast map, Freeride Pier and Nacre Heights in true metres · 27 Dec 2026 · plan only, not built',
        'body', 10.2, SUB, 'la', spacing=0.2)
    line(d, [(60, 152), (3240, 152)], (86, 62, 58), 1.4)


def draw_change_block(d):
    x, y = 60, 170
    txt(d, x, y, 'WHAT CHANGED FROM V4 · THE CREATOR’S NOTES OF 27 DEC (FOURTH PASS)', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    lines = [
        '1 · Lido Beach is much wider from west to east: the shore bends out to X −80 m, so the sand is up to ~135 m wide. The Tidal Lido (tide pools · floating stage · night market) and '
        'Sunset Courts (the v2 sports park: full + half basketball, roller rink, bleachers) are back, on the sand.',
        '2 · Freeride Pier sits on a sand peninsula in the south: the park keeps the v4 turn (nothing inside changed) and has sand all round (X 0–458, Y 497–650), with the bay to the north and the ocean '
        'to the south and east. Nacre Heights is attached again at the park east end (X 376–430, Y 518–612), rotated with the park. The new Dreampunk Relay zone is deleted; the existing park building is marked. '
        'Nacre Riviera is part of Freeride Pier (its west district).',
        '3 · The first floor is +16.0 m. The eight doubled shops, the back lane, the south terrace and Lido Mile city stay in place. The stair now stands in the Nacre Plaza lane '
        '(X 70–102, Y 260.64–267.36) and leads from the ground floor up to the shops.',
    ]
    yy = y + 20
    for ln in lines:
        for s in wrap(d, ln, 'body', 10.0, 2200, spacing=0.15):
            txt(d, x, yy, s, 'body', 10.0, TXT, 'la')
            yy += 14.6
        yy += 3
    # right: how to read
    xr = XR
    txt(d, xr, y, 'HOW TO READ THIS SHEET · VERSION 5', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    notes = ['Two plans, same frame (X −100–460 m, Y 0–660 m), north up. Top: BOTTOM FLOOR (y 0). Bottom: FIRST FLOOR (y +16.0 m).',
             'Existing pieces (coast room, Freeride Pier, Nacre Heights, Moon Basin Apartments) keep their measured layout. New pieces are proposals (N22–N25).',
             'Version 1, the v2 plans, v3a/v3b and v4 stay on the shelf for comparison. Nothing is decided.']
    yy = y + 20
    for ln in notes:
        for s in wrap(d, '• ' + ln, 'body', 9.2, 860, spacing=0.1):
            txt(d, xr, yy, s, 'body', 9.2, TXT, 'la')
            yy += 13.6
    return yy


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
    txt(d, PX(305), PY(168), 'THE BAY', 'serif_b', 16, (120, 160, 196), 'mm', spacing=2.0)
    txt(d, PX(305), PY(180), sub, 'body_i', 8.4, (120, 160, 196), 'mm')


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
    poly(d, [(PX(x), PY(y)) for x, y in SAND_POLY], outline=(242, 232, 244), width=2.0)
    for yy in (90, 200, 320, 470):
        sx = shore_x(yy)
        line(d, [(PX(sx), PY(yy)), (PX(sx) - 12, PY(yy))], (250, 236, 240), 1.1)
        txt(d, PX(sx) - 16, PY(yy) - 9, 'Y %d' % yy, 'body_b', 7.4, (226, 214, 232), 'ra')


def plan_speckles(d, n=900, seed=7):
    cols_lo = [(217, 169, 218), (166, 224, 222), (120, 150, 200), (200, 170, 214)]
    cols_mid = [(247, 196, 217), (251, 227, 160), (166, 223, 203), (184, 186, 244)]
    cols_hi = [(255, 236, 190), (250, 214, 170), (242, 166, 182), (255, 246, 220)]
    s = seed
    placed = 0
    tries = 0
    while placed < n and tries < n * 14:
        tries += 1
        s = (s * 1103515245 + 12345) & 0x7fffffff
        x = -96 + (s % 10000) / 10000.0 * 552
        s = (s * 1103515245 + 12345) & 0x7fffffff
        y = 40 + (s % 10000) / 10000.0 * 606
        if not in_poly(x, y, SAND_POLY):
            continue
        if 54 <= x <= 110 and y <= 510:
            continue
        cols = cols_lo if y < 150 else (cols_mid if y < 330 else cols_hi)
        circle(d, PX(x), PY(y), 1.6 + (placed % 3) * 0.4, fill=cols[placed % 4], alpha=165)
        placed += 1


def plan_tidal(d):
    x0, x1, y0, y1 = TIDAL
    # sun deck
    rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(206, 168, 190), outline=GOLD, width=1.4, r=10)
    # tide pools
    rect(d, PX(x0 + 4), PY(y0 + 8), PX(x0 + 20), PY(y0 + 42), fill=(54, 122, 150), outline=(180, 230, 240), width=1.4, r=8)
    rect(d, PX(x0 + 24), PY(y0 + 14), PX(x0 + 40), PY(y0 + 50), fill=(54, 122, 150), outline=(180, 230, 240), width=1.4, r=8)
    for p in [(x0 + 30, y0 + 23), (x0 + 32, y0 + 34)]:
        dashed(d, [(PX(p[0] - 3), PY(p[1])), (PX(p[0] + 3), PY(p[1]))], (180, 230, 240), 1.0)
    txt(d, PX(x0 + 12), PY(y0 + 25), 'TIDE POOL', 'body_b', 6.8, (214, 240, 248), 'mm', spacing=0.4)
    txt(d, PX(x0 + 32), PY(y0 + 32), 'TIDE POOL', 'body_b', 6.8, (214, 240, 248), 'mm', spacing=0.4)
    # floating stage: a round tidal pool with a gold stage disc
    sx, sy = x0 + 22, y1 - 18
    circle(d, PX(sx), PY(sy), 11 * S3, fill=(54, 122, 150), outline=(180, 230, 240), width=1.4)
    circle(d, PX(sx), PY(sy), 5.5 * S3, fill=GOLD, outline=(28, 15, 46), width=1.2)
    txt(d, PX(sx), PY(sy), 'STAGE', 'body_b', 6.6, (28, 15, 46), 'mm')
    # night market stalls along the north edge of the lido
    for i in range(5):
        sx0 = x0 + 2 + i * 9.6
        rect(d, PX(sx0), PY(y0 - 10), PX(sx0 + 6.4), PY(y0 - 4), fill=(247, 196, 217) if i % 2 == 0 else (166, 223, 203),
             outline=(28, 15, 46), width=0.9, r=2)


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
    rect(d, PX(PROM_X0), PY(500), PX(PROM_X1), PY(PROM_Y1), fill=DECK_LT, outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(503.4), 'PROMENADE SOUTH END · Y 510', 'body_b', 8.2, (28, 15, 46), 'mm', spacing=0.4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(507.4), 'steps down to the peninsula sand', 'body_i', 6.8, (28, 15, 46), 'mm')
    vtxt(d, PX(128), PY(260), 'NACRE PROMENADE · y 0 · deck X 54–110 m', 'serif_b', 13, (250, 236, 250), spacing=1.8)


def plan_park(d):
    """Freeride Pier skatepark, turned 180 degrees from v3b: old north -> west, old east edge (gates) -> south. Same as v4."""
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
    # gates on the south edge (old east edge, Y 608.5..610.7), labels below the park
    for (code, z0, z1) in PARK_GATES:
        xa, xb = sorted((prx(z0) + 0.8, prx(z1) - 0.8))
        rect(d, PX(xa), PY(PARK_Y1 - 2.2), PX(xb), PY(PARK_Y1), fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=2)
        txt(d, PX((xa + xb) / 2), PY(PARK_Y1) + 5, code, 'body_b', 9.4, MINT, 'ma', spacing=0.5)
    txt(d, PX(prx(-150)), PY(PARK_Y1) + 5, 'GATES G2..G7 · enter the park from the sand', 'body_i', 7.8, MINT, 'ma')
    # Nacre Riviera: the park's west district (old z -520..-234)
    txt(d, PX(92), PY(529), 'NACRE RIVIERA', 'serif_b', 11.0, (238, 214, 236), 'mm', spacing=1.6)
    txt(d, PX(92), PY(535.6), 'west district of Freeride Pier · old z −520…−234 · old Lido shore X 30–66', 'body_i', 7.4, (214, 196, 224), 'mm')
    txt(d, PX(prx(PARK_Z0)) - 8, PY(pry(0)), '← WEST END', 'body_b', 7.6, (240, 226, 214), 'rm', spacing=0.8)
    tag(d, PX(215), PY(567), [('FREERIDE PIER · skatepark · turned 180° from v3b · same as v4', 'body_b', 10.0, GOLD),
                              ('true coordinates: park x −108..108, z −520..306 · 90.72 × 346.92 m', 'body', 8.2, TXT),
                              ('old north → west end · old east edge (gates) → south edge Y 610.7 · old Lido shore = west end (X 30–66)', 'body', 8.2, TXT),
                              ('on the sand peninsula · the bay north, sand all round, ocean south and east · nothing inside changed from v4', 'body_b', 8.2, MINT),
                              ('Dreampunk Relay building (real, x 86–108, z 224–300, +18.6 m) at X 342.5–374.4, Y 601.5–610.7 · Nacre Heights attached at the east end', 'body_i', 7.8, (226, 196, 230))],
        anchor='mm', fill=(24, 16, 40), outline=(166, 214, 250), padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)


def plan_nacre_heights(d):
    """Nacre Heights at the park's east end, rotated 180 degrees with the park (measured layout, 0.42 m per park unit)."""
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=NH_BG, outline=(170, 140, 190), width=1.4, r=4)
    # tile walkway (avenue) x -80..-48, z 304..430 -> Y 531.76..545.2, X 376.08..429.0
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
    # gate line z 309 (X 378.18), x -97..-31 -> Y 524.62..552.34
    dashed(d, [(PX(GATE_X), PY(GATE_Y0)), (PX(GATE_X), PY(GATE_Y1))], GOLD, 2.0, dash=9, gap=5)
    txt(d, PX(375.4), PY(538), 'gate (z 309) →', 'body_b', 6.4, GOLD, 'rm')
    # towers
    for (nm, x0, x1, z0, z1, h) in NH_TOWERS:
        X0, X1 = prx(z0), prx(z1)
        Y0, Y1 = pry(x0), pry(x1)
        rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.1, r=3)
        rect(d, PX(X0) + 2, PY(Y0) + 2, PX(X1) - 2, PY(Y1) - 2, outline=(170, 120, 176), width=0.7)
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) - 5, nm.upper(), 'body_b', 6.0, (28, 15, 46), 'mm')
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) + 6, '+%.1f m' % (h * K), 'body', 5.8, (60, 30, 60), 'mm')
    # Moon Basin Apartments x -134..-110, z 174..292 -> X 321.48..371.04, Y 509.08..519.16, roof +16.0 m
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    rect(d, PX(prx(181)), PY(pry(-131)), PX(prx(283)), PY(pry(-113)), fill=(212, 170, 198), outline=(120, 80, 130), width=0.8, r=2)
    txt(d, PX((APT_X0 + APT_X1) / 2), PY((APT_Y0 + APT_Y1) / 2) - 1, 'MOON BASIN APARTMENTS', 'body_b', 8.0, (28, 15, 46), 'mm', spacing=0.8)
    # labels
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(577), 'NACRE HEIGHTS', 'serif_b', 11.0, (238, 214, 236), 'mm', spacing=1.3)
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(584.5), 'east end of the park · attached', 'body_i', 7.4, (214, 196, 224), 'mm')
    txt(d, PX((NH_X0 + NH_X1) / 2), PY(590.5), 'city x −112..112 · z 304..432', 'body', 7.0, (190, 174, 206), 'mm')
    vtxt(d, PX(AV_X0 + 9.0), PY((AV_Y0 + AV_Y1) / 2) - 12, 'TILE WALKWAY · 13.44 m', 'body_b', 6.0, (28, 15, 46), spacing=0.6)
    tag(d, PX(403), PY(478), [('NACRE HEIGHTS · attached at the park east end (reverted)', 'body_b', 9.8, GOLD),
                              ('measured layout rotated 180° with the park: city z 304..432 → X 376.1–429.8, x −112..112 → Y 518.3–612.4', 'body', 8.2, TXT),
                              ('tile walkway 13.44 m wide (starts inside the park at z 262) · gate z 309 · six towers · Moon Basin Apartments', 'body', 8.2, TXT),
                              ('Moon Basin Apartments X 321.5–371.0, Y 509.1–519.2 · roof +16.0 m (x −134..−110, z 174..292) · attached to the park', 'body_b', 8.2, MINT),
                              ('the separate block by the promenade (X 114–163.56, Y 396–504.36) is removed', 'body_i', 7.8, (226, 196, 230))],
        anchor='mm', fill=(24, 16, 40), outline=GOLD, padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)
    line(d, [(PX(403), PY(478) - 42), (PX(410), PY(NH_Y0))], GOLD, 1.2)


def plan_coast(d):
    draw_coast(d, PX, PY, S3, True)
    txt(d, PX(38), PY(31), 'EXISTING MAP · true coordinates (coast room)', 'body_b', 8.6, GOLD, 'ma', spacing=0.4)
    txt(d, PX(77) + 6, PY(21.5), 'G1 →', 'body_b', 8.0, MINT, 'lm')
    circle(d, PX(77), PY(21.5), 5, fill=MINT, outline=(28, 15, 46), width=1.0)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], TXT, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')


def plan_beach_labels(d):
    # Lido Beach
    txt(d, PX(-8), PY(286), 'LIDO BEACH', 'serif_b', 15.5, (64, 42, 60), 'mm', spacing=1.6)
    txt(d, PX(-8), PY(297), 'west of the promenade · sand −0.45 m · widened west–east (up to ~135 m wide)', 'body_i', 7.8, (64, 42, 60), 'mm')
    # Tidal Lido tag
    tag(d, PX(-38), PY(462), [('THE TIDAL LIDO · on the sand (back from v3)', 'body_b', 9.8, GOLD),
                              ('tide pools · floating stage · night market · X −62…−14 · Y 362–448 (48 × 86 m)', 'body', 8.2, TXT),
                              ('the creator wants it back on the wider beach (N23)', 'body_i', 7.8, (226, 196, 230))],
        anchor='mm', fill=(30, 28, 52), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    # Sunset Courts tag
    tag(d, PX(20), PY(356), [('SUNSET COURTS · FREERIDE SPORTS PARK · on the sand (back from v2)', 'body_b', 9.6, LIME),
                             ('full + half basketball · roller rink · bleachers · X −4…44 · Y 366–446 (48 × 80 m)', 'body', 8.2, TXT),
                             ('Asphalt Aquarium FM gradually emerges', 'body_i', 7.8, (229, 190, 240))],
        anchor='mb', fill=(18, 20, 28), outline=LIME, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    # stair tag (ground floor): on the sand beside the Nacre Plaza lane, leader to the stair foot
    tag(d, PX(42), PY(264), [('THE STAIR · 6.72 m wide · X 70–102, Y 260.64–267.36', 'body_b', 9.6, GOLD),
                             ('in the Nacre Plaza lane, between Afterimage and Little Ritual', 'body', 8.2, TXT),
                             ('ground floor y 0 → FIRST FLOOR +16.0 m (head at X 102)', 'body_b', 8.2, MINT),
                             ('back lane X 102–110 → shops and Lido Mile city', 'body_i', 7.8, (226, 196, 230))],
        anchor='rm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(43), PY(264)), (PX(70), PY(264))], GOLD, 1.2)
    # peninsula notes
    txt(d, PX(215), PY(637), 'SAND PENINSULA · the park and Nacre Heights sit on the sand · ocean south and east, the bay north', 'body_b', 8.0, (64, 42, 60), 'mm', spacing=0.4)
    txt(d, PX(12), PY(560), 'SAND', 'body_b', 7.4, (72, 48, 66), 'rm', spacing=1.0)
    vtxt(d, PX(14), PY(530), 'PENINSULA SAND', 'body_b', 7.4, (72, 50, 68), spacing=1.2)


def plan_rulers(d, ymax, sb_y, sb_x=300):
    for xv in range(-100, 461, 20):
        px = PX(xv)
        line(d, [(px, PL_BOX[1]), (px, PL_BOX[1] + 6)], TXT, 1.0)
        txt(d, px + 2, PL_BOX[1] + 8, 'X %d' % xv, 'body_b', 7.2, SUB, 'la')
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
    plan_water(d, '(the bay north of the sand peninsula · Lido Beach at the west shore)')
    plan_beach(d)
    plan_speckles(d)
    plan_tidal(d)
    plan_courts(d)
    plan_promenade_ground(d)
    plan_park(d)
    plan_nacre_heights(d)
    plan_coast(d)
    plan_beach_labels(d)
    plan_rulers(d, 660, 110, sb_x=250)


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
    rect(d, PX(TIDAL[0]), PY(TIDAL[2]), PX(TIDAL[1]), PY(TIDAL[3]), fill=(150, 110, 140), alpha=90)
    rect(d, PX(COURTS[0]), PY(COURTS[2]), PX(COURTS[1]), PY(COURTS[3]), fill=(60, 96, 74), alpha=90)
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=(104, 78, 124), alpha=130)
    rect(d, PX(prx(PARK_Z0)), PY(pry(PARK_X0)), PX(prx(PARK_Z1)), PY(pry(PARK_X1)), fill=(40, 60, 98), alpha=140, outline=(110, 150, 200), width=1.2)
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=(84, 70, 104), alpha=140, outline=(170, 140, 190), width=1.2)
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(130, 100, 124), alpha=130)
    draw_coast(d, PX, PY, S3, False, alpha=90)
    g = (128, 118, 148)
    txt(d, PX(-8), PY(286), 'BELOW: LIDO BEACH', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(-38), PY(405), 'BELOW: THE TIDAL LIDO', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(20), PY(405), 'BELOW: SUNSET COURTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(300), PY(112), 'BELOW: THE BAY', 'body_b', 10.0, g, 'mm', spacing=1.2)
    txt(d, PX(38), PY(31), 'BELOW: EXISTING COAST MAP (ground floor, true coordinates)', 'body_b', 8.0, g, 'ma', spacing=0.3)
    txt(d, PX(215), PY(567), 'BELOW: FREERIDE PIER · y 0', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(403), PY(577), 'BELOW: NACRE HEIGHTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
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
    # south terrace X 110..170, Y 381.94..510
    rect(d, PX(110), PY(CITY_U0 + CITY_L), PX(170), PY(PROM_Y1), fill=(98, 70, 122), outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX(140), PY(430), 'SOUTH TERRACE · +16.0 m', 'body_b', 9.0, TXT, 'mm', spacing=0.6)
    txt(d, PX(140), PY(439), 'over the bay · looks south to the Freeride Pier peninsula', 'body_i', 7.6, (226, 214, 236), 'mm')
    txt(d, PX(140), PY(447), 'X 110–170 · Y 381.94–510', 'body', 7.0, SUB, 'mm')
    # stair tag (first floor): below the south edge, leader up to the plate under the lane
    tag(d, PX(86), PY(552), [('THE STAIR ARRIVES HERE · FIRST FLOOR +16.0 m', 'body_b', 9.6, GOLD),
                             ('head at X 102, Y 260.64–267.36 · steps run west down to Nacre Plaza (y 0)', 'body', 8.2, TXT),
                             ('back lane X 102–110 → shops and Lido Mile city', 'body_b', 8.2, MINT)],
        anchor='mt', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    dashed(d, [(PX(86), PY(550)), (PX(86), PY(512))], GOLD, 1.3, dash=8, gap=5)
    vtxt(d, PX(114), PY(150), 'SHOPS · FIRST FLOOR +16.0 m', 'serif_b', 10.6, (250, 236, 250), spacing=1.4)
    # city strip
    draw_city_strip(d)
    # open air note east of the plate
    xa, ya = PX(190), PY(60)
    txt(d, xa, ya, 'OPEN AIR · bottom floor below (y 0)', 'body_b', 10.6, (150, 140, 170), 'la', spacing=0.5)
    for i, ln in enumerate(['the bay below, north of the sand peninsula (X 110–460, Y 37–497)',
                            'Lido Beach, the Tidal Lido and Sunset Courts below at the west (X −62…54)',
                            'Freeride Pier below at the south (X 30–377, Y 520–610.7) · Nacre Heights attached at its east end (X 376–430, Y 518–612)',
                            'sand peninsula X 0–458, Y 497–650 · ocean south and east',
                            'no first-floor deck east of X 170 in this plan (N20)']):
        txt(d, xa, ya + 18 + i * 14, '• ' + ln, 'body', 9.0, TXT, 'la')
    plan_rulers(d, 660, 140, sb_x=210)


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
    rows = [('+20.2 m', 'upstairs of the four two-room shops (4.2 m above the first floor; proposed, N25)', SUB),
            ('+16.0 m', 'FIRST FLOOR: west balcony, eight shops, back lane, south terrace, Lido Mile city (the creator’s note)', GOLD),
            ('+16.0 m', 'Moon Basin Apartments roof (existing) · level with the first floor, down on the peninsula', (226, 180, 220)),
            ('0.0 m', 'BOTTOM FLOOR: promenade deck, under-croft row, Tidal Lido, Sunset Courts, Freeride Pier, Nacre Heights, coast room', MINT),
            ('−0.45 m', 'Lido Beach sand (wide west beach and peninsula)', (243, 216, 164)),
            ('−0.8 m', 'the bay', (120, 160, 196))]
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
        txt(d, x + 136 + (y1 - y0) * 4 + 6, yy + 117, 'v3/v4/v5 %d m ×2' % int(y1 - y0), 'body_b', 8.0, TXT, 'lm')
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
    panel_title(d, x, y, 'V4 → V5 AT A GLANCE')
    rows = [('Lido Beach', 'v4: sand 10–44 m wide · v5: shore out to X −80, sand up to ~135 m wide'),
            ('The Tidal Lido', 'v4: dropped · v5: back on the sand, X −62…−14, Y 362–448 (48 × 86 m)'),
            ('Sunset Courts', 'v4: absent · v5: the v2 sports park back on the sand, X −4…44, Y 366–446 (48 × 80 m)'),
            ('Freeride Pier', 'the v4 180° turn kept, nothing inside changed (X 30–376.92, Y 520–610.72) · now on a sand peninsula X 0–458, Y 497–650'),
            ('Nacre Heights', 'v4: separate block X 114–163.56, Y 396–504.36 · v5: attached at the park east end, rotated with it (X 376.1–429.8, Y 518.3–612.4); Moon Basin Apartments X 321.5–371.0, Y 509.1–519.2'),
            ('Nacre Riviera', 'v4: new 7 m terrace ribbon at the shore · v5: part of Freeride Pier (its west district, old z −520…−234 → X 30–150.1); the ribbon is deleted'),
            ('Dreampunk Relay', 'v4: new zone X 182–368, Y 404–514 · v5: deleted; the existing park building is marked (x 86–108, z 224–300 → X 342.5–374.4, Y 601.5–610.7)'),
            ('First floor', 'v4: +12.0 m · v5: +16.0 m; shops and Lido Mile keep their place'),
            ('The stair', 'v4: inside Nacre Heights · v5: Nacre Plaza lane, X 70–102, Y 260.64–267.36, ground y 0 → first floor +16.0 m')]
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
        ('Park bounds', 'x −108..108 · z −520..306 (90.72 × 346.92 m)'),
        ('Moon Basin Apartments', 'x −134..−110 · z 174..292 · roof +16.0 m'),
        ('Nacre Heights tile avenue', 'x −80..−48 · z 262..430 (13.44 × 70.56 m)'),
        ('Nacre Heights gate · towers', 'x −97..−31 · z 309 · six towers z 312–432'),
        ('Lido Beach · checker terrace', 'z −518..−432 · x −36..36, z −474..−446'),
        ('Opal pavilion · lifeguard', 'x 42..80, z −504..−478 · x 16..28, z −488..−476'),
        ('Motel Nacre · launch ramp', 'x 52..88, z −392..−348 · x 58..82, z −422..−400'),
        ('Dreampunk Relay · Signal Spire', 'x 86..108, z 224..300 (+18.6 m) · x 100..108, z −124..−44 (+20.6 m)'),
        ('Nacre Riviera district', 'z −520..−234 (south district · now the park west end, X 30–150.1)'),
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
# build
# =====================================================================
def gate_x(code):
    for (c, z0, z1) in PARK_GATES:
        if c == code:
            a, b = sorted((prx(z0) + 0.8, prx(z1) - 0.8))
            return '%.1f–%.1f' % (a, b)
    return '?'


def build():
    global OX, OY, PL_BOX
    canvas = Image.new('RGBA', (W * SS, H * SS), BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d)
    draw_change_block(d)

    # ---------- plan 1: bottom floor ----------
    OX, OY = 60.0 - FR_X0 * S3, float(P1_TOP)
    PL_BOX = (60, P1_TOP, 2300, P1_TOP + int((FR_Y1 - FR_Y0) * S3))
    txt(d, 60, P1_TOP - 28, 'BOTTOM FLOOR · y 0 · THE WIDE BEACH · THE PENINSULA · north up · existing coast map, Freeride Pier and Nacre Heights in true metres · new pieces are proposed', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_bottom_plan(d)
    txt(d, 60, PL_BOX[3] + 12, 'BOTTOM FLOOR · the promenade deck is open under the shops · the eight shops sit on the first floor (+16.0 m) · the stair in the Nacre Plaza lane climbs there', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    draw_notes_panel(d, XR, PL_BOX[1] + 24, 'BOTTOM FLOOR · MEASURED · WHAT CHANGED IN V5 · GATES · QUESTIONS', [
        (MINT, 'MEASURED, NOT MOVED', [
            'Coast room: Coastal Alley; East Pier (arcade pier) x 3.435–26, z 10.375–17.045; Eastern Pier decks x 26–53.39, z 11.74–24.40; Black Sand Cove; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), doors (58, 19.21) and (66.9, 13.71); the Sig (55.65, 25.85).',
            'Freeride Pier: x −108..108, z −520..306 (90.72 × 346.92 m), the v4 turn kept: X 30–376.92, Y 520–610.72. Nothing inside changed from v4. Nacre Riviera is its west district (z −520..−234 → X 30–150.1). Dreampunk Relay building x 86–108, z 224–300 (+18.6 m → X 342.5–374.4, Y 601.5–610.7).',
            'Nacre Heights attached at the park east end, rotated with the park: city X 376.1–429.8, Y 518.3–612.4; tile walkway x −80..−48 → Y 531.8–545.2 (13.44 m wide); gate z 309 → X 378.2; six towers; Moon Basin Apartments x −134..−110, z 174..292 → X 321.5–371.0, Y 509.1–519.2, roof +16.0 m.',
        ]),
        (GOLD, 'NEW OR CHANGED IN VERSION 5 (PROPOSED)', [
            'Lido Beach widened west–east: shore from (52.5, 37) at the cove out to X −80 at Y 420; sand up to ~135 m wide.',
            'The Tidal Lido back on the sand: X −62..−14, Y 362–448 (48 × 86 m). Tide pools, floating stage, night market.',
            'Sunset Courts (v2 sports park) back on the sand: X −4..44, Y 366–446 (48 × 80 m). Full + half basketball, roller rink, bleachers.',
            'Sand peninsula X 0–458, Y 497–650; the park and Nacre Heights sit on it. The bay north, sand all round, ocean south and east.',
            'Nacre Heights separate block (X 114–163.56, Y 396–504.36) removed; the new Dreampunk Relay zone (X 182–368, Y 404–514) and the new Nacre Riviera ribbon deleted.',
            'First floor now +16.0 m (was +12.0 m).',
        ]),
        ((166, 214, 250), 'GATES · ENTER THE PARK FROM THE SAND', [
            'G1 Cove Gate stays on the cove at world (77, 21.5). G2..G7 sit on the park south edge (Y 610.7) at their true park z: G2 X %s · G3 %s · G4 %s · G5 %s · G6 %s · G7 %s.' % (gate_x('G2'), gate_x('G3'), gate_x('G4'), gate_x('G5'), gate_x('G6'), gate_x('G7')),
        ]),
        ((247, 196, 217), 'ANSWERS AND OPEN QUESTIONS', [
            'Answered by the creator: N18 the park turn is right. N19 the new Dreampunk Relay is deleted; the real one is on the park. N20 the first floor is +16.0 m. N21 Nacre Riviera is part of Freeride Pier. N17 the Tidal Lido is wanted (back).',
            'Open: N13 stair landing on the city side (now Nacre Plaza lane → back lane → city gates G4/G5). N15 enlarge Coonglove & Glass later? N22 Is the Nacre Plaza lane the right stair place? N23 Tidal Lido and Sunset Courts: sizes and places. N24 Peninsula sand shape and size. N25 Shop upstairs at +20.2 m (4.2 m over the first floor)?',
        ]),
    ])
    ycmp = draw_compare_panel(d, XR, 900)
    ypal = draw_palette_panel(d, XR, ycmp + 26)
    draw_levels_panel(d, XR, ypal + 24)

    # ---------- plan 2: first floor ----------
    OX, OY = 60.0 - FR_X0 * S3, float(P2_TOP)
    PL_BOX = (60, P2_TOP, 2300, P2_TOP + int((FR_Y1 - FR_Y0) * S3))
    txt(d, 60, P2_TOP - 28, 'FIRST FLOOR · y +16.0 m · THE SHOPS AND LIDO MILE · north up · same frame (X −100…460 m, Y 0…660 m) · ground floor below shown faint', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_top_plan(d)
    txt(d, 60, PL_BOX[3] + 12, 'FIRST FLOOR · west balcony, the eight doubled shops, the back lane, the Nacre Plaza lane stair (down to y 0), the south terrace, and Lido Mile city east of everything, running north–south', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yy = draw_shops_panel(d, XR, P2_TOP + 24)
    yy = draw_measured_panel(d, XR, yy + 30)
    draw_notes_panel(d, XR, yy + 30, 'FIRST FLOOR · NEW IN VERSION 5 · OPEN QUESTIONS', [
        (GOLD, 'FIRST FLOOR (y +16.0 m, PROPOSED)', [
            'West balcony X 46–70 (24 m) in front of the shops, over the beach. Nacre Riviera is no longer here: it is part of Freeride Pier.',
            'Eight doubled shops X 70–102, same Y spans as v3/v4 (44–500). Fronts 44–56 m, 32 m deep. Four with 2 rooms + upstairs (+20.2 m, N25).',
            'The stair arrives in the Nacre Plaza lane: head at X 102, Y 260.64–267.36; steps run west down to the ground floor. Back lane X 102–110.',
            'South terrace X 110–170, Y 381.94–510 (+16.0 m). No stair here now; it looks south to the Freeride Pier peninsula.',
            'Lido Mile city X 114–169, Y 36.74–381.94 (55 × 345.2 m), first floor +16.0 m, version 1 layout rotated. Gates G2..G7 on the west edge face the back lane.',
            'East of X 170 is open air. Moon Basin Apartments roof (+16.0 m) is level with this floor, down on the peninsula.',
        ]),
        ((247, 196, 217), 'QUESTIONS FOR THIS FLOOR', [
            'N25. Shop upstairs at +20.2 m? N22. Stair in the Nacre Plaza lane, or at another place? N20. City rotation right (Hinge north, Lido south)?',
        ]),
    ])

    # footer
    line(d, [(60, 5784), (3240, 5784)], (86, 62, 58), 1.2)
    txt(d, 60, 5804,
        'NACRE PROMENADE · VERSION 5 · THE WIDE BEACH · THE PENINSULA · FIRST FLOOR +16.0 m · 27 DEC 2026 · PLAN ONLY — no game code, data, test or earlier map changed · '
        'version 1 (docs/lido-mile-map.png), the v2 plans, v3a/v3b and v4 stay for comparison · measured pieces use the real game coordinates',
        'body', 10.0, (154, 134, 174), 'lm', spacing=0.2)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, 'lido-mile-map-v5.png')
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    out = build()
    print('wrote %s (%d x %d): version 5' % (os.path.relpath(out, os.getcwd()), W, H))


if __name__ == '__main__':
    main()
