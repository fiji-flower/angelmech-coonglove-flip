"""Redraw the Nacre Promenade map plans, version 4 (docs/lido-mile-map-v4.png).

Version 4 follows the creator's third brief (26 Dec 2026, after v3b):
  * start from v3b and turn the Freeride Pier skatepark 180 degrees from its
    v3b position (old north / Lido shore now the west end, the old east edge
    with the gates now the south edge, facing the beach);
  * Moon Basin Apartments stay in the same spot at the beginning of the pier
    (X 114-124.08, Y 454.9-504.36), beside the park;
  * the eight doubled shops move to the top floor (+12.0 m) behind the Nacre
    Promenade, and the stair leads up to them;
  * Lido Beach and Nacre Riviera sit close to the west shore; Dreampunk Relay
    is at the south-east on the ground floor; Lido Mile city is on the top
    floor, east of everything, running north-south;
  * the existing coast map and all measured pieces keep their real
    coordinates; the Tidal Lido (v3) is dropped.

Sheet: two plans stacked, north up, plan scale 5 px = 1 m — bottom floor
(y 0) on top, top floor (y +12.0 m) below. Plan only: no game code, data,
test or earlier map changed. Run from the repo:

    python tools/make-promenade-v4.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
"""
import math
import os
import sys

from PIL import Image, ImageDraw

from promenade_kit import (B, QUARTERS, SHOPS, sand_color, rect, line, dashed, circle, ellipse,
                           poly, txt, vtxt, tag, wrap)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')

W, H = 2920, 6340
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
HILL1, HILL2, HILL3, HILL4 = (36, 92, 76), (52, 130, 96), (92, 160, 132), (122, 92, 176)
GREEN_FILL, GREEN_LINE = (28, 94, 78), (127, 224, 194)
RIV = (238, 218, 198)
LIME, MAGENTA, SKY = (164, 245, 59), (229, 62, 172), (81, 121, 232)
TXT = (246, 231, 200)
SUB = (185, 167, 201)
GOLD = (243, 200, 107)
MINT = (141, 241, 207)

# ---------- plan frame (north up: X east, Y south, metres) ----------
S3 = 5.0
OX, OY = 60.0, 356.0
PL_BOX = (60, 356, 1960, 3556)          # X 0..380, Y 0..640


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
             ('Nacre Tower', -108, -84, 408, 432, 64), ('Moon Row', -44, -20, 412, 432, 50),
             ('Tide Court', -108, -84, 362, 388, 40), ('Pearl Spire', -44, -20, 360, 394, 62)]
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
               ('Nacre Gate', 100, 108, 68, 120, 16.0)]
PARK_GATES = [('G2', 208.4, 222.7), ('G3', 60.8, 70.3), ('G4', -183.3, -195.2), ('G5', -242.8, -249.7),
              ('G6', -390.4, -402.3), ('G7', -506.0, -516.0)]

# ---------- new: doubled shops (now on the top floor behind the promenade) ----------
SHOP_X0, SHOP_X1 = 70.0, 102.0
SHOP_SPANS = [(44, 96), (104, 152), (160, 204), (212, 256), (272, 320), (328, 376), (384, 436), (444, 500)]
TWO_ROOM = {'ritual', 'unfinished', 'molting', 'pelagic'}
LANES = [(96, 104), (152, 160), (204, 212), (256, 272), (320, 328), (376, 384), (436, 444)]
PROM_Y0, PROM_Y1 = 36.74, 510.0
PROM_X0, PROM_X1 = 54.0, 110.0
BOARD_X1 = 70.0
TOP_Y = 12.0

# ---------- new: Nacre Heights block (same place as v3b) ----------
NH_DY = 146.0
APTS_X = (114.0, 114.0 + (NH_APTS[1] - NH_APTS[0]) * K)
NH_X0, NH_X1 = 114.0, 114.0 + (-16 + 134) * K
NH_Y1, NH_Y0 = 358.36, 358.36 - (432 - 174) * K
STAIR_X = (140.04, 146.76)
STAIR_Y = (STAIR_Y0, STAIR_Y1) = (300.4 + NH_DY, 322.0 + NH_DY)     # Y 446.4 .. 468.0
RIV_Y = (150.0, 400.0)
DREAMPUNK = (182.0, 368.0, 404.0, 514.0)
CITY_X0, CITY_U0 = 114.0, 36.74
CITY_W, CITY_L = 55.0, 345.2


def nx(x):
    return NH_X0 + (x + 134) * K


def ny(z):
    return NH_Y1 + NH_DY - (z - 174) * K


def prx(z):
    """Freeride Pier park, turned 180 degrees from v3b: old north (z -520) -> west end."""
    return 30.0 + (z - PARK_Z0) * K


def pry(x):
    """Freeride Pier park: old east edge (x 108, gates) -> south edge Y 610.72."""
    return 520.0 + (x - PARK_X0) * K


PARK_Y1 = pry(PARK_X1)                               # 610.72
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
    u = (y - PROM_Y0) / (520.0 - PROM_Y0) * 346.0
    return sand_color(u)


# =====================================================================
# header and top band
# =====================================================================
def draw_header(d):
    txt(d, 60, 20, 'THE LIDO MILE · NACRE PROMENADE', 'serif_b', 44, TXT, 'la', spacing=1.3)
    txt(d, 62, 84, 'VERSION 4 · THE TWO FLOORS · SHOPS ON THE TOP FLOOR', 'serif_b', 31, GOLD, 'la', spacing=1.2)
    txt(d, 62, 130,
        'Built from plan B (v3b) with the Freeride Pier skatepark turned 180° and the eight doubled shops moved up behind the Nacre Promenade · '
        'north up, plan scale 5 px = 1 m · existing coast map, Nacre Heights and Freeride Pier in true metres · 26 Dec 2026 · plan only, not built',
        'body', 10.2, SUB, 'la', spacing=0.2)
    line(d, [(60, 152), (2880, 152)], (86, 62, 58), 1.4)


def draw_change_block(d):
    x, y = 60, 170
    txt(d, x, y, 'WHAT CHANGED FROM V3B · THE CREATOR’S NOTES OF 26 DEC (THIRD PASS)', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    lines = [
        '1 · Freeride Pier is turned 180° from v3b: the old Lido shore is the west end (X 30–66), the old east edge with the gates is the south edge (Y 610.7). '
        'Moon Basin Apartments stay in the same spot at the beginning of the pier, beside the park (X 114–124, Y 454.9–504.4).',
        '2 · The eight doubled shops move to the top floor (+12.0 m) behind the Nacre Promenade. The stair leads up to them. The ground floor under the shops is open deck; a top-floor landing plaza joins the stair to the shops and to Lido Mile.',
        '3 · Lido Beach and Nacre Riviera sit close to the west shore. Dreampunk Relay is a new zone at the south-east on the ground floor. Lido Mile city is on the top floor, east of everything, and runs north–south. The Tidal Lido (v3) is dropped.',
    ]
    yy = y + 20
    for ln in lines:
        for s in wrap(d, ln, 'body', 10.0, 1840, spacing=0.15):
            txt(d, x, yy, s, 'body', 10.0, TXT, 'la')
            yy += 14.6
        yy += 3
    # right: how to read
    xr = 1990
    txt(d, xr, y, 'HOW TO READ THIS SHEET · VERSION 4', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    notes = ['Two plans, same frame (X 0–380 m, Y 0–640 m), north up. Top: BOTTOM FLOOR (y 0). Bottom: TOP FLOOR (y +12.0 m).',
             'Existing pieces (coast room, Nacre Heights, Freeride Pier) keep their real coordinates. New pieces are proposals (N18–N20).',
             'Version 1, v2 and v3 maps stay on the shelf for comparison. Nothing is decided.']
    yy = y + 20
    for ln in notes:
        for s in wrap(d, '• ' + ln, 'body', 9.2, 890, spacing=0.1):
            txt(d, xr, yy, s, 'body', 9.2, TXT, 'la')
            yy += 13.6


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
    for i in range(30):
        y = 16 + i * 22
        dashed(d, [(PX(-1), PL_BOX[1] + y - OY + 360), (PX(62), PL_BOX[1] + y - OY + 360)], BAY_L, 1.0, dash=18, gap=16, alpha=120)
    txt(d, PX(14), PY(74), 'THE BAY', 'serif_b', 16, (120, 160, 196), 'mm', spacing=2.0)
    txt(d, PX(16), PY(86), sub, 'body_i', 8.4, (120, 160, 196), 'mm')


def plan_beach(d):
    step = 2.0
    y = PROM_Y0
    while y < 520:
        y2 = min(520.0, y + step)
        col = sand_at((y + y2) / 2)
        poly(d, [(PX(shore_x(y)), PY(y)), (PX(PROM_X0), PY(y)), (PX(PROM_X0), PY(y2)), (PX(shore_x(y2)), PY(y2))], fill=col)
        y = y2
    pts = [(PX(shore_x(yy)), PY(yy)) for yy in [PROM_Y0 + i * 4 for i in range(0, 121)]]
    line(d, pts, (238, 226, 240), 1.6)
    line(d, [(PX(PROM_X0), PY(PROM_Y0)), (PX(PROM_X0), PY(520))], SAND_EDGE, 1.0)
    rect(d, PX(8), PY(500), PX(54), PY(520), fill=sand_at(512))
    # Nacre Riviera: a 7 m pale terrace ribbon along the west shore, Y 150..400
    a, b = RIV_Y
    ys = [a + i * 5 for i in range(int((b - a) / 5) + 1)]
    poly(d, [(PX(shore_x(yy)), PY(yy)) for yy in ys] + [(PX(shore_x(yy) + 7), PY(yy)) for yy in reversed(ys)],
         fill=RIV, outline=(120, 90, 100), width=1.2)
    yy = a + 12
    while yy < b - 6:
        circle(d, PX(shore_x(yy) + 3.5), PY(yy), 4.2, fill=(92, 140, 110), outline=(28, 60, 50), width=0.8)
        circle(d, PX(shore_x(yy) + 3.5) - 2, PY(yy) - 2, 2.0, fill=(180, 226, 170))
        yy += 24
    vtxt(d, PX(shore_x(275) + 3.5), PY(275), 'NACRE RIVIERA', 'body_b', 8.0, (60, 36, 60), spacing=1.2)
    # labels
    txt(d, PX(35), PY(426), 'LIDO BEACH', 'serif_b', 14.5, (64, 42, 60), 'mm', spacing=1.4)
    txt(d, PX(35), PY(435), 'west of the promenade · sand −0.45 m', 'body_i', 7.6, (64, 42, 60), 'mm')
    txt(d, PX(31), PY(486), 'widens to ~44 m · palest gold', 'body_i', 7.6, (64, 42, 60), 'mm')
    for yy in (60, 112, 440, 498):
        line(d, [(PX(shore_x(yy)), PY(yy)), (PX(shore_x(yy)) - 10, PY(yy))], (250, 236, 240), 1.1)
        txt(d, PX(shore_x(yy)) - 14, PY(yy) - 9, 'Y %d' % yy, 'body_b', 7.4, (226, 214, 232), 'ra')


def draw_shop_bays(d, label_mode):
    """Shop row X 70..102. label_mode 'top' = full shop drawing; 'ground' = open deck under the shops."""
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        tcol = ink_on(col)
        two = sh['key'] in TWO_ROOM
        if label_mode == 'ground':
            rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, alpha=46, outline=col, width=1.2, r=6)
            circle(d, PX(SHOP_X0) + 13, PY(y0) + 15, 10, fill=(28, 15, 46), outline=GOLD, width=1.2)
            txt(d, PX(SHOP_X0) + 13, PY(y0) + 15, str(sh['n']), 'body_b', 10.4, GOLD, 'mm')
            txt(d, PX(SHOP_X0) + 30, PY(y0) + 15, sh['name'].upper(), 'serif_b', 11.0, col, 'lm', spacing=0.4)
            continue
        rect(d, PX(SHOP_X0) + 4, PY(y0) + 5, PX(SHOP_X1) + 4, PY(y1) + 5, fill=(0, 0, 0), alpha=70, r=6)
        rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, outline=(28, 15, 46), width=1.6, r=6)
        if two:
            line(d, [(PX(86), PY(y0)), (PX(86), PY(y1))], (28, 15, 46), 1.4, 170)
            txt(d, PX(78), PY(y0 + 2.0), 'FRONT ROOM', 'body_b', 7.6, tcol, 'ma', spacing=0.6)
            txt(d, PX(94), PY(y0 + 2.0), 'REAR ROOM', 'body_b', 7.6, tcol, 'ma', spacing=0.6)
            sx, sy = PX(88.6), PY(y0 + 5.6)
            for k in range(5):
                line(d, [(sx + k * 5, sy + 16), (sx + k * 5, sy)], (28, 15, 46), 1.0)
            for k in range(5):
                line(d, [(sx + k * 5, sy), (sx + 25, sy - k * 4)], (28, 15, 46), 1.0)
            txt(d, sx + 30, sy + 6, 'up', 'body_b', 7.6, tcol, 'lm')
        circle(d, PX(SHOP_X0) + 13, PY(y0) + 15, 10, fill=(28, 15, 46), outline=GOLD, width=1.2)
        txt(d, PX(SHOP_X0) + 13, PY(y0) + 15, str(sh['n']), 'body_b', 10.4, GOLD, 'mm')
        wide = int(y1 - y0)
        cy_mid = (y0 + y1) / 2
        if two:
            rect(d, PX(70.8), PY(cy_mid - 17.5), PX(101.2), PY(cy_mid + 27.5), fill=col, alpha=232, r=6)
        nm_s = sh['name'].upper()
        nsz = 13.8 if len(nm_s) <= 13 else (12.4 if len(nm_s) <= 15 else 11.4)
        txt(d, PX(86), PY(cy_mid) - 16, nm_s, 'serif_b', nsz, tcol, 'mm', spacing=0.3)
        txt(d, PX(86), PY(cy_mid) + 0, sh['kind'], 'body_b', 7.4, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 11, '%d × 32 m · doubled from %d × 16 m' % (wide, wide // 2), 'body_b', 7.2, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 22, ('2 rooms + upstairs (+4.0 m over the shop)' if two else 'single storey · one room'), 'body_i', 7.2, tcol, 'mm')
        tagtxt = 'DOUBLED ×2' if not two else 'DOUBLED ×2 · 2 ROOMS + UPSTAIRS'
        txt(d, PX(SHOP_X1) - 6, PY(y0) + 6, tagtxt, 'body_b', 6.8, tcol, 'ra', spacing=0.2)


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
    rect(d, PX(PROM_X0), PY(a), PX(BOARD_X1), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    txt(d, PX((PROM_X0 + BOARD_X1) / 2), PY((a + b) / 2), 'NACRE PLAZA', 'body_b', 9.0, TXT, 'mm', spacing=1.0)
    for name, q0, q1 in [('ARTISAN QUARTER', 44, 256), ('COASTAL POP QUARTER', 272, 436), ('COMMUNAL WATERFRONT', 444, 500)]:
        rect(d, PX(PROM_X1 - 2.2), PY(q0 + 1), PX(PROM_X1 - 0.6), PY(q1 - 1), fill=GOLD, r=1.5)
        vtxt(d, PX(PROM_X1 - 5.6), PY((q0 + q1) / 2), name, 'body_b', 8.2, TXT, spacing=1.2)
    vtxt(d, PX(PROM_X0 + 8), PY(270), 'BOARDWALK · 16 m', 'body_b', 9.2, (240, 226, 250), spacing=1.4)
    txt(d, PX(86), PY((SHOP_SPANS[3][1] + SHOP_SPANS[4][0]) / 2) - 6, 'SHOPS ABOVE', 'body_b', 8.4, GOLD, 'mm', spacing=0.5)
    txt(d, PX(86), PY((SHOP_SPANS[3][1] + SHOP_SPANS[4][0]) / 2) + 6, 'TOP FLOOR +12.0 m', 'body_b', 7.6, GOLD, 'mm', spacing=0.4)
    rect(d, PX(44), PY(462), PX(54), PY(498), fill=DECK_LT, outline=GOLD, width=1.2, r=8)
    txt(d, PX(49), PY(472), 'FREE', 'body_b', 9.0, (28, 15, 46), 'mm', spacing=0.8)
    txt(d, PX(49), PY(481), 'OBSERVATION', 'body_b', 7.2, (28, 15, 46), 'mm')
    txt(d, PX(49), PY(489), 'DECK', 'body_b', 7.2, (28, 15, 46), 'mm')
    rect(d, PX(PROM_X0), PY(500), PX(PROM_X1), PY(PROM_Y1), fill=DECK_LT, outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(505), 'PROMENADE SOUTH END · Y 510', 'body_b', 8.8, (28, 15, 46), 'mm', spacing=0.8)
    vtxt(d, PX(5.5), PY(250), 'NACRE PROMENADE · y 0 · deck X 54–110 m', 'serif_b', 13, (250, 236, 250), spacing=1.8)


def plan_nacre_heights(d):
    rect(d, PX(NH_X0), PY(NH_Y0 + NH_DY), PX(NH_X1), PY(NH_Y1 + NH_DY), fill=NH_BG, outline=(170, 140, 190), width=1.4, r=4)
    ax0, ax1 = nx(NH_AVENUE[0]), nx(NH_AVENUE[1])
    ay0, ay1 = ny(NH_AVENUE[3]), ny(NH_AVENUE[2])
    rect(d, PX(ax0), PY(ay0), PX(ax1), PY(ay1), fill=(210, 196, 220), outline=(28, 15, 46), width=0.9)
    step = 2.1
    yy = ay0
    while yy < ay1 - 0.1:
        xx = ax0
        while xx < ax1 - 0.1:
            ci = int(round((yy - ay0) / step)) + int(round((xx - ax0) / step))
            rect(d, PX(xx), PY(yy), PX(min(xx + step, ax1)), PY(min(yy + step, ay1)), fill=CHECK_A if ci % 2 == 0 else CHECK_B)
            xx += step
        yy += step
    gy = ny(NH_GATE[2])
    dashed(d, [(PX(nx(NH_GATE[0])), PY(gy)), (PX(nx(NH_GATE[1])), PY(gy))], GOLD, 2.0, dash=10, gap=6)
    txt(d, PX(ax1) + 5, PY(gy) - 6, 'gate (z 309)', 'body_b', 7.6, GOLD, 'la')
    for (nm, x0, x1, z0, z1, h) in NH_TOWERS:
        X0, X1, Y0, Y1 = nx(x0), nx(x1), ny(z1), ny(z0)
        rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.1, r=3)
        rect(d, PX(X0) + 2, PY(Y0) + 2, PX(X1) - 2, PY(Y1) - 2, outline=(170, 120, 176), width=0.7)
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) - 5, nm.upper(), 'body_b', 6.8, (28, 15, 46), 'mm')
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) + 7, '+%.1f m' % (h * K), 'body', 6.6, (60, 30, 60), 'mm')
    X0, X1, Y0, Y1 = nx(NH_APTS[0]), nx(NH_APTS[1]), ny(NH_APTS[3]), ny(NH_APTS[2])
    rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    rect(d, PX(nx(-131)), PY(ny(283)), PX(nx(-113)), PY(ny(181)), fill=(212, 170, 198), outline=(120, 80, 130), width=0.8, r=2)
    vtxt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2), 'MOON BASIN APARTMENTS', 'body_b', 8.2, (28, 15, 46), spacing=1.0)
    txt(d, PX(X1) + 10, PY(Y1) + 14, 'roof +16.0 m', 'body_b', 7.6, (226, 180, 220), 'la')
    # alien botanical hill framing the stair (base Y 300..346 shifted by NH_DY)
    hx0, hx1 = NH_X0 + 10.5, ax0 - 1.0
    blobs = [(hx0 + 2, 306, 6.2, 8), (hx0 + 7.5, 316, 5, 7), (hx0 + 3, 330, 6, 9), (hx0 + 8, 340, 4.6, 7),
             (hx0 + 3, 346, 4.4, 6), (hx1 - 3, 305, 4.6, 6), (hx1 - 2, 314, 3.4, 5), (hx1 - 6, 322, 4.2, 7)]
    for i, (bx, by, rx_, ry_) in enumerate(blobs):
        circle(d, PX(bx), PY(by + NH_DY), max(rx_, ry_) * S3, fill=[HILL1, HILL2, HILL3, HILL4][i % 4], outline=(20, 50, 46), width=1.0)
    for (mx, my) in [(hx0 + 3, 300), (hx0 + 8, 311), (hx0 + 4, 323), (hx0 + 9, 334), (hx0 + 4, 341), (hx1 - 3, 309), (hx1 - 2, 318)]:
        for a in range(5):
            an = a * math.tau / 5 + mx
            line(d, [(PX(mx), PY(my + NH_DY)), (PX(mx + 1.8 * math.cos(an)), PY(my + NH_DY - 1.8 * math.sin(an)))], (200, 240, 200), 1.4)
        circle(d, PX(mx), PY(my + NH_DY), 4.5, fill=(226, 150, 224), outline=(20, 50, 46), width=0.8)
    txt(d, PX(NH_X0 - 4), PY(480), 'ALIEN BOTANICAL HILL', 'body_b', 8.4, (160, 226, 182), 'rm', spacing=0.6)
    txt(d, PX(NH_X0 - 4), PY(487), 'frames the stair', 'body_i', 7.8, (160, 226, 182), 'rm')
    # the stair: X 140.04..146.76 (6.72 m), Y 446.4 (top) .. 468.0 (foot)
    sx0, sx1 = STAIR_X
    sy0, sy1 = STAIR_Y
    rect(d, PX(sx0), PY(sy0), PX(sx1), PY(sy1), fill=(206, 178, 162), outline=(56, 36, 52), width=1.6, r=2)
    n = 20
    for i in range(1, n):
        yy = sy1 + (sy0 - sy1) * i / n
        line(d, [(PX(sx0), PY(yy)), (PX(sx1), PY(yy))], (74, 50, 62), 1.0)
    line(d, [(PX(sx0), PY(sy0)), (PX(sx0), PY(sy1))], GOLD, 1.6)
    line(d, [(PX(sx1), PY(sy0)), (PX(sx1), PY(sy1))], GOLD, 1.6)
    ax, ay = PX((sx0 + sx1) / 2), PY((sy0 + sy1) / 2)
    poly(d, [(ax, ay - 22), (ax + 7, ay), (ax - 7, ay)], fill=GOLD)
    line(d, [(ax, ay), (ax, ay + 18)], GOLD, 2.0)
    # tag above the block, leader down to the stair head
    tx, ty = PX(NH_X0), PY(378)
    line(d, [(PX(sx0), PY(378) - 30), (PX(sx0), PY(sy0))], GOLD, 1.4)
    tag(d, tx, ty, [('THE STAIR · 6.72 m wide · Y 446.4–468.0', 'body_b', 9.8, GOLD),
                    ('half of the 13.44 m tile walkway · starts at the beginning, where the buildings end', 'body', 8.2, TXT),
                    ('rise +12.0 m → TOP FLOOR: the eight shops and Lido Mile (lower plan)', 'body_b', 8.6, MINT),
                    ('Moon Basin Apartments beside it · alien botanical hill frames it', 'body_i', 8.0, (226, 196, 230))],
        anchor='lm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    txt(d, PX(NH_X0), PY(NH_Y0 + NH_DY) - 26, 'NACRE HEIGHTS · east of the promenade · same spot as v3b (measured layout, 0.42 m per park unit)', 'body_b', 8.6, (226, 196, 230), 'la', spacing=0.4)
    vtxt(d, PX(ax1) + 20, PY(ay0 + 20), 'TILE WALKWAY · 13.44 m', 'body_b', 8.0, (250, 230, 240), spacing=1.2)


def plan_coast(d):
    draw_coast(d, PX, PY, S3, True)
    txt(d, PX(38), PY(31), 'EXISTING MAP · true coordinates (coast room)', 'body_b', 8.6, GOLD, 'ma', spacing=0.4)
    txt(d, PX(77) + 6, PY(21.5), 'G1 →', 'body_b', 8.0, MINT, 'lm')
    circle(d, PX(77), PY(21.5), 5, fill=MINT, outline=(28, 15, 46), width=1.0)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], TXT, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')


def plan_dreampunk(d):
    x0, x1, y0, y1 = DREAMPUNK
    rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(26, 20, 48), outline=LIME, width=1.8, r=10)
    # loop track
    ellipse(d, PX((x0 + x1) / 2 + 14), PY((y0 + y1) / 2 + 6), (x1 - x0 - 60) * S3 / 2, (y1 - y0 - 44) * S3 / 2, outline=MAGENTA, width=5.0)
    ellipse(d, PX((x0 + x1) / 2 + 14), PY((y0 + y1) / 2 + 6), (x1 - x0 - 60) * S3 / 2, (y1 - y0 - 44) * S3 / 2, outline=SKY, width=1.6)
    # relay mast
    mx, my = x0 + 22, y1 - 22
    for rr, col in ((26, LIME), (16, MAGENTA), (7, LIME)):
        circle(d, PX(mx), PY(my), rr, outline=col, width=2.0)
    line(d, [(PX(mx), PY(my) - 34), (PX(mx), PY(my) + 34)], LIME, 2.0)
    line(d, [(PX(mx) - 34, PY(my)), (PX(mx) + 34, PY(my))], LIME, 2.0)
    txt(d, PX(mx), PY(my) + 42, 'RELAY MAST', 'body_b', 7.4, LIME, 'ma', spacing=0.8)
    # signal sheds along the north edge
    for i in range(4):
        sx = x0 + 48 + i * 36
        col = [MAGENTA, SKY, LIME, MAGENTA][i]
        rect(d, PX(sx), PY(y0 + 8), PX(sx + 26), PY(y0 + 30), fill=(36, 28, 60), outline=col, width=1.4, r=4)
        txt(d, PX(sx + 13), PY(y0 + 19), 'SHED %d' % (i + 1), 'body_b', 6.8, col, 'mm')
    tag(d, PX(286), PY(478), [('DREAMPUNK RELAY · new zone · south-east', 'body_b', 10.0, LIME),
                               ('ground floor y 0 · X 182–368 · Y 404–514 · north-east of the turned park', 'body', 8.2, TXT),
                               ('relay mast · loop track · signal sheds (first guess, N19)', 'body_i', 8.0, (226, 196, 230))],
        anchor='mm', fill=(22, 16, 40), outline=LIME, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)


def plan_park(d):
    """Freeride Pier skatepark, turned 180 degrees from v3b: old north -> west, old east edge (gates) -> south."""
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
        vtxt(d, (xa + xb) / 2, (ya + yb) / 2, nm.upper(), 'body_b', 6.4, TXT, spacing=0.6)
    # gates on the south edge (old east edge, Y 608.5..610.7), labels below the park
    for (code, z0, z1) in PARK_GATES:
        xa, xb = sorted((prx(z0) + 0.8, prx(z1) - 0.8))
        rect(d, PX(xa), PY(PARK_Y1 - 2.2), PX(xb), PY(PARK_Y1), fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=2)
        txt(d, PX((xa + xb) / 2), PY(PARK_Y1) + 5, code, 'body_b', 9.4, MINT, 'ma', spacing=0.5)
    txt(d, PX(prx(-150)), PY(PARK_Y1) + 5, 'gates G2..G7 · enter the park from the south beach', 'body_i', 7.8, MINT, 'ma')
    tag(d, PX(215), PY(566), [('FREERIDE PIER · skatepark · turned 180° from v3b', 'body_b', 10.4, GOLD),
                              ('true coordinates: park x −108..108, z −520..306 · 90.72 × 346.92 m', 'body', 8.2, TXT),
                              ('old north → west end · old east edge (gates) → south edge Y 610.7, facing the beach', 'body', 8.2, TXT),
                              ('the old Lido shore is the west end (X 30–66)', 'body_i', 8.0, (226, 196, 230))],
        anchor='mm', fill=(24, 16, 40), outline=(166, 214, 250), padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)
    txt(d, PX(prx(PARK_Z0)) - 8, PY(pry(0)), '← WEST END', 'body_b', 7.6, (240, 226, 214), 'rm', spacing=0.8)
    txt(d, PX(prx(-470)), PY(553), 'old Lido shore (z −518…−432)', 'body_i', 7.4, (70, 46, 68), 'ma')


def plan_rulers(d, ymax, sb_y, sb_x=300):
    for xv in range(0, 381, 20):
        px = PX(xv)
        line(d, [(px, PL_BOX[1]), (px, PL_BOX[1] + 6)], TXT, 1.0)
        txt(d, px + 2, PL_BOX[1] + 8, 'X %d' % xv, 'body_b', 7.4, SUB, 'la')
    for yv in range(0, ymax + 1, 20):
        py = PY(yv)
        if py <= PL_BOX[3]:
            line(d, [(PL_BOX[0], py), (PL_BOX[0] + 6, py)], TXT, 1.0)
            txt(d, PL_BOX[0] + 8, py - 8, 'Y %d' % yv, 'body_b', 7.4, SUB, 'la')
    bx, by = PX(sb_x), PY(sb_y)
    for i in range(5):
        rect(d, bx + i * 40, by, bx + (i + 1) * 40, by + 8, fill=TXT if i % 2 == 0 else GOLD, outline=(28, 15, 46), width=0.8)
    for i, lab in ((0, '0'), (5, '40 m')):
        txt(d, bx + i * 40, by - 9, lab, 'body_b', 8.6, TXT, 'mm')
    txt(d, bx + 200, by + 4, 'plan scale · 5 px = 1 m · north up · X = east · Y = south', 'body_i', 8.0, SUB, 'lm')
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], outline=(122, 94, 138), width=1.8)


def draw_bottom_plan(d):
    plan_water(d, '(Lido Beach and Nacre Riviera hug the west shore)')
    plan_beach(d)
    plan_promenade_ground(d)
    plan_nacre_heights(d)
    plan_coast(d)
    plan_dreampunk(d)
    plan_park(d)
    plan_rulers(d, 640, 118)


# =====================================================================
# TOP FLOOR (y +12.0 m)
# =====================================================================
def draw_city_strip(d):
    """Lido Mile city (version 1, 345.2 x 55 m) on the top floor, east of the shops, running north-south."""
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
        txt(d, cx(0) - 5, cy((a + b) / 2), code, 'body_b', 7.4, MINT, 'rm')
    rect(d, cx(12), cy(0), cx(24), cy(3), fill=GREEN_FILL, outline=GREEN_LINE, width=1.2)
    vtxt(d, cx(46), cy(169), 'LONGLINE', 'body_b', 8.6, GOLD, spacing=1.6)
    vtxt(d, cx(24.2), cy(60), 'TRAM STREET', 'body_b', 7.2, TXT, spacing=1.0)
    vtxt(d, cx(15), cy(69), 'WEST ROW', 'body_b', 7.2, TXT, spacing=1.0)
    vtxt(d, cx(35), cy(69), 'EAST ROW', 'body_b', 7.2, TXT, spacing=1.0)
    txt(d, cx(20.5), cy(17), 'HINGE', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    txt(d, cx(20.5), cy(340.6), 'LIDO', 'body_b', 7.4, TXT, 'mm', spacing=0.8)
    txt(d, cx(0), cy(0) - 24, 'LIDO MILE · top floor y +12.0 m · east of the shops · runs north–south', 'body_b', 10.2, GOLD, 'la', spacing=0.4)
    txt(d, cx(0), cy(0) - 10, 'version 1 layout, unchanged: 345.2 × 55 m · 42 lots · rotated (u 0 Hinge north → u 345.2 Lido south · v 0 park frontage west → v 55 bay east)', 'body', 8.0, SUB, 'la')


def draw_top_plan(d):
    # open air over the bottom floor
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], fill=AIR)
    # ghost of the existing coast room below (true coordinates)
    draw_coast(d, PX, PY, S3, False, alpha=90)
    txt(d, PX(38), PY(31), 'BELOW: EXISTING COAST MAP (ground floor, true coordinates)', 'body_b', 8.0, (150, 140, 170), 'ma', spacing=0.3)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], SUB, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')
    # top-floor plate: X 46..170, Y 36.74..510
    rect(d, PX(46), PY(PROM_Y0), PX(170), PY(PROM_Y1), fill=PAVE, outline=(206, 180, 226), width=1.8, r=4)
    # Nacre Riviera terrace X 46..70 (24 m) along the west edge
    rect(d, PX(46), PY(PROM_Y0), PX(70), PY(PROM_Y1), fill=RIV)
    yy = PROM_Y0 + 10
    i = 0
    while yy < PROM_Y1 - 6:
        px = PX(51 if i % 2 == 0 else 65)
        circle(d, px, PY(yy), 6.0, fill=(92, 140, 110), outline=(28, 60, 50), width=0.9)
        circle(d, px - 3, PY(yy) - 3, 3.0, fill=(180, 226, 170))
        yy += 26
        i += 1
    vtxt(d, PX(58), PY(150), 'NACRE RIVIERA · 24 m terrace', 'body_b', 9.0, (60, 36, 60), spacing=1.4)
    vtxt(d, PX(58), PY(392), 'NACRE RIVIERA · west front', 'body_i', 8.0, (60, 36, 60), spacing=1.2)
    # shops on the top floor
    rect(d, PX(SHOP_X0), PY(PROM_Y0), PX(SHOP_X1), PY(PROM_Y1), fill=(72, 50, 96))
    draw_shop_bays(d, 'top')
    # back lane / gallery X 102..110
    rect(d, PX(SHOP_X1), PY(PROM_Y0), PX(CITY_X0 - 4), PY(PROM_Y1), fill=PAVE_DK)
    vtxt(d, PX(SHOP_X1 + 4), PY(200), 'BACK LANE · 8 m', 'body_i', 7.6, (236, 222, 214), spacing=1.0)
    # Nacre Plaza link
    a, b = LANES[3]
    rect(d, PX(94), PY(a), PX(110), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    # top-floor seam with the cove
    line(d, [(PX(46), PY(PROM_Y0)), (PX(170), PY(PROM_Y0))], GOLD, 2.0)
    # upper plaza + stair landing X 110..170, Y 381.94..510
    rect(d, PX(110), PY(CITY_U0 + CITY_L), PX(170), PY(PROM_Y1), fill=(98, 70, 122), outline=(214, 170, 230), width=1.0, r=4)
    # landing arrow from shops/back lane to the stair
    # stair head at X 140.04..146.76, Y 446.4..468.0
    sx0, sx1 = STAIR_X
    sy0, sy1 = STAIR_Y
    rect(d, PX(sx0), PY(sy0), PX(sx1), PY(sy1), fill=(206, 178, 162), outline=(56, 36, 52), width=1.6, r=2)
    for i in range(1, 20):
        yy = sy1 + (sy0 - sy1) * i / 20
        line(d, [(PX(sx0), PY(yy)), (PX(sx1), PY(yy))], (74, 50, 62), 1.0)
    line(d, [(PX(sx0), PY(sy0)), (PX(sx0), PY(sy1))], GOLD, 1.6)
    line(d, [(PX(sx1), PY(sy0)), (PX(sx1), PY(sy1))], GOLD, 1.6)
    ax, ay = PX((sx0 + sx1) / 2), PY((sy0 + sy1) / 2)
    poly(d, [(ax, ay + 22), (ax + 7, ay), (ax - 7, ay)], fill=GOLD)
    line(d, [(ax, ay), (ax, ay - 18)], GOLD, 2.0)
    # hill top around the stair
    hx0, hx1 = NH_X0 + 10.5, nx(NH_AVENUE[0]) - 1.0
    blobs = [(hx0 + 2, 306, 6.2, 8), (hx0 + 7.5, 316, 5, 7), (hx0 + 3, 330, 6, 9), (hx0 + 8, 340, 4.6, 7),
             (hx0 + 3, 346, 4.4, 6), (hx1 - 3, 305, 4.6, 6), (hx1 - 2, 314, 3.4, 5), (hx1 - 6, 322, 4.2, 7)]
    for i, (bx, by, rx_, ry_) in enumerate(blobs):
        circle(d, PX(bx), PY(by + NH_DY), max(rx_, ry_) * S3, fill=[HILL3, HILL2, HILL4, HILL1][i % 4], outline=(20, 50, 46), width=1.0)
    # Moon Basin Apartments roof +16.0 m (same spot)
    X0, X1, Y0, Y1 = nx(NH_APTS[0]), nx(NH_APTS[1]), ny(NH_APTS[3]), ny(NH_APTS[2])
    rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    vtxt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2), 'MOON BASIN APTS · ROOF +16.0 m', 'body_b', 7.8, (28, 15, 46), spacing=0.9)
    # landing tag
    tag(d, PX(152), PY(482), [('TOP-FLOOR LANDING · +12.0 m', 'body_b', 9.8, GOLD),
                               ('the stair arrives here · head X 140.04–146.76 · Y 446.4–468.0', 'body', 8.2, TXT),
                               ('joins the back lane and shops (west) to Lido Mile (north)', 'body', 8.2, TXT),
                               ('Moon Basin Apartments roof +16.0 m beside it · hill top around the stair', 'body_i', 8.0, (226, 196, 230))],
        anchor='lm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(152), PY(482) - 34), (PX(146.76), PY(468))], GOLD, 1.4)
    vtxt(d, PX(114), PY(150), 'SHOPS · TOP FLOOR +12.0 m', 'serif_b', 11.0, (250, 236, 250), spacing=1.6)
    # city strip
    draw_city_strip(d)
    # open air note east of the plate
    xa, ya = PX(205), PY(62)
    txt(d, xa, ya, 'OPEN AIR · bottom floor below (y 0)', 'body_b', 11.0, (150, 140, 170), 'la', spacing=0.5)
    for i, ln in enumerate(['sand and west shore below · Lido Beach −0.45 m, bay −0.8 m',
                            'Freeride Pier below at the south (X 30–376.9, Y 520–610.7)',
                            'Dreampunk Relay below at the south-east (X 182–368, Y 404–514)',
                            'no top-floor deck east of X 170 in this plan (N20)']):
        txt(d, xa, ya + 18 + i * 14, '• ' + ln, 'body', 9.4, TXT, 'la')
    plan_rulers(d, 520, 150, sb_x=210)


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
    rows = [('+16.0 m', 'Moon Basin Apartments roof (existing)', (226, 180, 220)),
            ('+12.0 m', 'TOP FLOOR: eight shops, landing plaza, Lido Mile city', GOLD),
            ('+4.2 → +8.4 m', 'upstairs of four two-room shops (above the top floor: +16.2 → +20.4 m, N20)', SUB),
            ('0.0 m', 'BOTTOM FLOOR: promenade deck, under-croft row, Nacre Heights, Dreampunk Relay, Freeride Pier deck', MINT),
            ('−0.45 m', 'Lido Beach sand (west of the promenade)', (243, 216, 164)),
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
    panel_title(d, x, y, 'THE EIGHT SHOPS · DOUBLED · NOW ON THE TOP FLOOR (+12.0 m), BEHIND THE PROMENADE')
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
        txt(d, x + 136, yy + 53, '%s · top floor · Y %d–%d m · %s' % (q['name'], y0, y1, ('2 rooms + upstairs' if two else 'one room, single storey')), 'body_b', 9.2, GOLD, 'la')
        txt(d, x + 136, yy + 69, sh['short'], 'body_i', 9.0, TXT, 'la')
        txt(d, x + 136, yy + 85, 'sound: ' + sh['sound_short'], 'body', 8.8, SUB, 'la')
        w2 = int(y1 - y0) // 2
        rect(d, x + 136, yy + 100, x + 136 + w2 * 4, yy + 110, fill=(120, 90, 140), r=2)
        txt(d, x + 136 + w2 * 4 + 6, yy + 105, 'v2c %d m' % w2, 'body', 8.0, SUB, 'lm')
        rect(d, x + 136, yy + 112, x + 136 + (y1 - y0) * 4, yy + 122, fill=GOLD, r=2)
        txt(d, x + 136 + (y1 - y0) * 4 + 6, yy + 117, 'v3/v4 %d m ×2' % int(y1 - y0), 'body_b', 8.0, TXT, 'lm')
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
        yb = PROM_Y0 + i / n * (520 - PROM_Y0)
        rect(d, x + i * 5, sy, x + (i + 1) * 5 + 1, sy + 26, fill=sand_at(yb))
    rect(d, x, sy, x + n * 5, sy + 26, outline=(28, 15, 46), width=1.2)
    for (ym, lab) in [(37, 'black · cove'), (150, 'violet'), (250, 'pink'), (360, 'shell'), (510, 'pale gold · Lido')]:
        px = x + (ym - PROM_Y0) / (520 - PROM_Y0) * n * 5
        line(d, [(px, sy + 26), (px, sy + 32)], TXT, 1.0)
        txt(d, px, sy + 35, lab, 'body_b', 7.8, TXT, 'ma')
        txt(d, px, sy + 46, 'Y %d' % ym, 'body', 7.4, SUB, 'ma')
    return sy + 60


def draw_compare_panel(d, x, y):
    panel_title(d, x, y, 'V3B → V4 AT A GLANCE')
    rows = [('Freeride Pier', 'v3b: old Lido shore east, gates north · v4: turned 180° — old Lido shore west, gates south'),
            ('Shops', 'v3b: ground floor y 0 · v4: top floor +12.0 m, behind the Nacre Promenade'),
            ('Nacre Heights + stair', 'same spot as v3b (X 114–163.56, Y 396–504.36) · the stair climbs to the shops and Lido Mile'),
            ('Moon Basin Apartments', 'same spot at the beginning of the pier (X 114–124.08, Y 454.9–504.36)'),
            ('Lido Beach', 'sand between promenade and shore · Nacre Riviera ribbon added along the shore, Y 150–400'),
            ('Lido Mile city', 'v3b: first-floor mini panel in the plan · v4: top floor, X 114–169, Y 36.74–381.94, north–south'),
            ('Tidal Lido (v3)', 'dropped in v4 · Dreampunk Relay added at the south-east (X 182–368, Y 404–514)')]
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
    xr = 1990

    # ---------- plan 1: bottom floor ----------
    OX, OY = 60.0, 356.0
    PL_BOX = (60, 356, 1960, 3556)
    txt(d, 60, 332, 'BOTTOM FLOOR · y 0 · NACRE SHORE · north up · existing coast map, Nacre Heights and the turned Freeride Pier in true metres · new pieces are proposed', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_bottom_plan(d)
    txt(d, 60, 3570, 'BOTTOM FLOOR · the promenade deck is open under the shops · the eight shops sit on the top floor (+12.0 m) · the stair climbs there', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    draw_notes_panel(d, xr, 380, 'BOTTOM FLOOR · MEASURED · WHAT CHANGED IN V4 · GATES · QUESTIONS', [
        (MINT, 'MEASURED, NOT MOVED', [
            'Coast room: Coastal Alley, East Pier (arcade pier) x 3.435–26, z 10.375–17.045; Eastern Pier decks x 26–53.39, z 11.74–24.40; Black Sand Cove; Coonglove & Glass x 58–74, z 13.71–33.71 (16 × 20 m), west door (58, 19.21), garden door (66.9, 13.71); the Sig (55.65, 25.85). Coonglove & Glass stays at its current size now (N15).',
            'Park: x −108..108, z −520..306 (90.72 × 346.92 m). Nacre Heights: Moon Basin Apartments x −134..−110, z 174..292 (roof 16.0 m), tile avenue x −80..−48 (13.44 m wide), gate z 309, six towers, Lido Beach z −518..−432, checker terrace, opal pavilion, lifeguard tower, Motel Nacre, five bowls, four hills, three edge towers.',
        ]),
        (GOLD, 'NEW OR CHANGED IN VERSION 4 (PROPOSED)', [
            'Freeride Pier turned 180° from v3b: X 30–376.92, Y 520–610.72. Old north → west end (old Lido shore, X 30–66); old east edge with the gates → south edge Y 610.7, facing the south beach.',
            'Nacre Heights block stays at the v3b place: X 114–163.56, Y 396–504.36. Moon Basin Apartments stay in the same spot beside the park (X 114–124.08, Y 454.9–504.36). Stair X 140.04–146.76, Y 446.4–468.0, rise +12.0 m to the top floor; alien botanical hill frames it.',
            'Shops moved up: the ground-floor row X 70–102 is open deck under the shops (shop bays tinted, numbers kept). The eight doubled shops are on the top floor behind the promenade.',
            'Lido Beach and Nacre Riviera close to the west shore: the riviera is a 7 m terrace ribbon on the sand at Y 150–400. Dreampunk Relay: new zone at the south-east, ground floor, X 182–368, Y 404–514, north-east of the park.',
            'The Tidal Lido (v3) is dropped; it came from me, not from your brief.',
        ]),
        ((166, 214, 250), 'GATES · ENTER THE PARK FROM THE BEACH', [
            'G1 Cove Gate stays on the cove at world (77, 21.5). G2..G7 sit on the park south edge (Y 610.7, old park x 108 line) at their true park z: G2 X %s · G3 %s · G4 %s · G5 %s · G6 %s · G7 %s.' % (gate_x('G2'), gate_x('G3'), gate_x('G4'), gate_x('G5'), gate_x('G6'), gate_x('G7')),
        ]),
        ((247, 196, 217), 'OPEN QUESTIONS (N13–N17 STAY OPEN · N18–N20 NEW)', [
            'N18. Did “turn it 180°” mean the Freeride Pier park (drawn so here) or the whole v3b sheet? N19. Dreampunk Relay: right place (X 182–368, Y 404–514, ground floor)? What goes in it? The name is kept as you wrote it. N20. Lido Mile and the shops both at +12.0 m, or different heights? Are the shop upstairses above the top floor (+16.2 → +20.4 m)? N13. Stair landing on the city. N14. First-floor height +12.0 m. N15. Enlarge Coonglove & Glass later? N16. Plan A or B (v4 follows B). N17. Tidal Lido: dropped in v4 — keep it out?',
        ]),
    ])
    ycmp = draw_compare_panel(d, xr, 860)
    ypal = draw_palette_panel(d, xr, ycmp + 26)
    draw_levels_panel(d, xr, ypal + 24)

    # ---------- plan 2: top floor ----------
    OX, OY = 60.0, 3644.0
    PL_BOX = (60, 3644, 1960, 6244)
    txt(d, 60, 3620, 'TOP FLOOR · y +12.0 m · THE SHOPS AND LIDO MILE · north up · same frame (X 0–380 m, Y 0–640 m)', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_top_plan(d)
    txt(d, 60, 6258, 'TOP FLOOR · Nacre Riviera terrace, the eight doubled shops, the back lane, the landing plaza where the stair arrives, and Lido Mile city east of everything, running north–south', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yy = draw_shops_panel(d, xr, 3684)
    yy = draw_measured_panel(d, xr, yy + 30)
    draw_notes_panel(d, xr, yy + 30, 'TOP FLOOR · NEW IN VERSION 4 · OPEN QUESTIONS', [
        (GOLD, 'TOP FLOOR (y +12.0 m, PROPOSED)', [
            'Nacre Riviera terrace: X 46–70 (24 m) along the west edge, in front of the shops, Y 36.74–510.',
            'Eight doubled shops: X 70–102, same Y spans as v3 (44–500). Fronts 44–56 m, 32 m deep. Four with 2 rooms + upstairs (the upstairs is above the shop: +16.2 → +20.4 m, N20).',
            'Back lane / gallery X 102–110; upper plaza X 110–170, Y 381.94–510 with the stair head (X 140.04–146.76, Y 446.4–468.0), the Moon Basin roof (+16.0 m) and the top of the alien hill.',
            'Lido Mile city: X 114–169 (55 m), Y 36.74–381.94 (345.2 m), east of the shops, running north–south. Version 1 layout, 42 lots and gates G2..G7 on the west edge facing the back lane; rotated (u 0 Hinge north → u 345.2 Lido south; v 0 park frontage west → v 55 bay east).',
            'East of X 170 the top floor is open air over the bottom floor (beach, turn park, Dreampunk Relay). North of Y 36.74 the existing coast room lies below at its true coordinates.',
        ]),
        ((247, 196, 217), 'QUESTIONS FOR THIS FLOOR', [
            'N20. Are the shops and Lido Mile both at +12.0 m? Does Lido Mile sit east of the shops as drawn, or further east on its own deck? Is the city rotation right (Hinge north, Lido south)?',
            'N21. Nacre Riviera: is it a terrace in front of the top-floor shops (as drawn), or a ground-level shore front?',
        ]),
    ])

    # footer
    line(d, [(60, 6298), (2880, 6298)], (86, 62, 58), 1.2)
    txt(d, 60, 6312,
        'NACRE PROMENADE · VERSION 4 · THE TWO FLOORS · 26 DEC 2026 · PLAN ONLY — no game code, data, test or earlier map changed · '
        'version 1 (docs/lido-mile-map.png), the v2 plans and v3a/v3b stay for comparison · measured pieces use the real game coordinates',
        'body', 10.0, (154, 134, 174), 'lm', spacing=0.2)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, 'lido-mile-map-v4.png')
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    out = build()
    print('wrote %s (%d x %d): version 4' % (os.path.relpath(out, os.getcwd()), W, H))


if __name__ == '__main__':
    main()
