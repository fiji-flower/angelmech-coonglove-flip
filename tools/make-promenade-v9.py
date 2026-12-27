"""Redraw the Nacre Promenade map plans, version 9 (docs/lido-mile-map-v9.png).

Version 9 follows the builder's notes of 27 Dec 2026 (eighth pass, after
Angel City build 1 and the v8 sheet):
  * the Nacre Promenade stays at grade (y 0), level with Freeride Pier,
    Nacre Heights and the beach: boardwalk 16 m, eight shops at grade 32 m,
    back lane 8 m, open to the sky; no undercroft, no shops upstairs, no
    stair in Nacre Plaza; the forecourt to Nacre Heights is level;
  * the eight shops are at ground level (single storey now; some may get a
    second storey later, designed one by one);
  * the +16.0 m first floor begins east of the promenade: plate X 110-170,
    Y 36.74-612.085 on piles over the bay: east gallery X 110-114, Lido
    Mile city (unchanged), south terrace + pool, Nacre East Terrace;
  * the Grand Stair begins on the Nacre Heights walkway between the two
    tower rows (foot X 107.34, east of the ANGEL CITY arch) and climbs east
    to +16.0 m at X 147.34: 16.8 m wide, 80 risers x 0.2 m, 3 flights,
    landings +6.0 and +11.0 m, 40.0 m run;
  * building east of Angel City: the bay ends at z 431 (X 107.34); the side
    balustrades at x +/-111.25 (plan Y 518.635 and 612.085) continue east
    to X 170: ground slab X 107.34-170 with the East Court under the plate
    (6 future plots to design later) and the East Terrace above.

Sheet: two plans stacked, north up, plan scale 4 px = 1 m, the vertical view
(sections A-A' at Y 330 and C-C' along the walkway at Y 592.24) and a zoomed
East Extension panel (ground + first floor, 12 px = 1 m). Plan only: no game
code, data, test or earlier map changed. Run from the repo:

    python tools/make-promenade-v9.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
The v8 sheet (tools/make-promenade-v8.py) is the base: its frame, coast,
park, Tidal Lido and city-strip drawing are reused; that file is unchanged.
"""
import importlib.util
import math
import os

from PIL import Image, ImageDraw

from promenade_kit import (QUARTERS, SHOPS, sand_color, rect, line, dashed, circle,
                           poly, txt, vtxt, tag, wrap)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, 'docs')
HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('promenade_v8_base', os.path.join(HERE, 'make-promenade-v8.py'))
V8 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(V8)

W, H = 3950, 9100
SS = V8.SS
S3 = V8.S3
FR_X0, FR_X1, FR_Y0, FR_Y1 = V8.FR_X0, V8.FR_X1, V8.FR_Y0, V8.FR_Y1
PLAN_W, PLAN_H = V8.PLAN_W, V8.PLAN_H

# ---------- panel layout ----------
P1_TOP = 344
P2_TOP = P1_TOP + PLAN_H + 84
P3_TOP = P2_TOP + PLAN_H + 84
P3_H = 1310
P4_TOP = P3_TOP + P3_H + 84
P4_H = 1730
FOOT_Y = P4_TOP + P4_H + 56
XR = 60 + PLAN_W + 50

# ---------- v8 base palette ----------
BG, BAY, BAY_L, AIR = V8.BG, V8.BAY, V8.BAY_L, V8.AIR
PAVE, PAVE_DK, BOARD, DECK_LT = V8.PAVE, V8.PAVE_DK, V8.BOARD, V8.DECK_LT
NH_BG, CHECK_A, CHECK_B = V8.NH_BG, V8.CHECK_A, V8.CHECK_B
TERR, TXT, SUB, GOLD, MINT = V8.TERR, V8.TXT, V8.SUB, V8.GOLD, V8.MINT
LIDO_LT = V8.LIDO_LT
SHELL_FILL, CONC = V8.SHELL_FILL, V8.CONC
GLASS_FILL = V8.GLASS_FILL
LIME = V8.LIME

# ---------- v8 base data ----------
prx, pry, sand_at = V8.prx, V8.pry, V8.sand_at
NH_X0, NH_X1, NH_Y0, NH_Y1 = V8.NH_X0, V8.NH_X1, V8.NH_Y0, V8.NH_Y1
APT_X0, APT_X1, APT_Y0, APT_Y1 = V8.APT_X0, V8.APT_X1, V8.APT_Y0, V8.APT_Y1
AV_X0, AV_X1, AV_Y0, AV_Y1 = V8.AV_X0, V8.AV_X1, V8.AV_Y0, V8.AV_Y1
NH_TOWERS, GATE_X, GATE_Y0, GATE_Y1 = V8.NH_TOWERS, V8.GATE_X, V8.GATE_Y0, V8.GATE_Y1
PARK_Y0, PARK_Y1 = V8.PARK_Y0, V8.PARK_Y1
SHOP_X0, SHOP_X1, SHOP_SPANS, TWO_ROOM, LANES = V8.SHOP_X0, V8.SHOP_X1, V8.SHOP_SPANS, V8.TWO_ROOM, V8.LANES
PROM_Y0, PROM_Y1, PROM_X0, PROM_X1, BOARD_X1 = V8.PROM_Y0, V8.PROM_Y1, V8.PROM_X0, V8.PROM_X1, V8.BOARD_X1
CITY_X0, CITY_U0, CITY_W, CITY_L, POOL, COURTS = V8.CITY_X0, V8.CITY_U0, V8.CITY_W, V8.CITY_L, V8.POOL, V8.COURTS

# ---------- v9 numbers (plan metres, north up: X east, Y south) ----------
PLATE_X0, PLATE_X1 = 110.0, 170.0
CITY_END_X = 107.34                      # park z 431 -> bay end (Angel City build 1)
EXT_X0, EXT_X1 = CITY_END_X, 170.0       # East Extension ground slab, east of Angel City
EXT_Y0, EXT_Y1 = pry(111.25), pry(-111.25)   # side balustrades x +/-111.25 -> 518.635 / 612.085
PLATE_Y0, PLATE_Y1 = PROM_Y0, EXT_Y1
STAIR_CY = pry(-64.0)                    # 592.24: the Nacre Heights walkway axis (park x -64)
STAIR_Y0, STAIR_Y1 = STAIR_CY - 8.4, STAIR_CY + 8.4   # 16.8 m wide (park x -84..-44)
STAIR_X0, STAIR_X1 = 107.34, 147.34      # foot at the bay end, head at +16.0 m (40.0 m run)
ST_F1 = (107.34, 119.94, 0.0, 6.0)       # 30 risers x 0.2 m, 30 x 0.42 m treads
ST_L1 = (119.94, 123.14, 6.0)            # landing 3.2 m
ST_F2 = (123.14, 133.64, 6.0, 11.0)      # 25 risers
ST_L2 = (133.64, 136.84, 11.0)           # landing 3.2 m
ST_F3 = (136.84, 147.34, 11.0, 16.0)     # 25 risers
COURT_PLOTS = [(112.0, 129.0, 521.0, 547.0), (131.5, 148.5, 521.0, 547.0), (151.0, 168.0, 521.0, 547.0),
               (112.0, 129.0, 551.0, 577.0), (131.5, 148.5, 551.0, 577.0), (151.0, 168.0, 551.0, 577.0)]
PAVILION_PLOTS = [(152.0, 168.0, 523.0, 546.0), (152.0, 168.0, 550.0, 573.0)]
TERRACE_C = (136.0, 546.0)
TERRACE_MED_R = 11.0
TERRACE_LAMP_R = 13.0
TERRACE_PALMS = [(116.0, 556.0), (116.0, 579.0), (148.0, 556.0), (148.0, 580.5)]
TERRACE_BENCHES = [(126.0, 564.6), (136.0, 564.6), (146.0, 564.6)]

# ---------- panel origin sync (v8 PX/PY read V8.OX / V8.OY) ----------
OX = OY = 0.0
PL_BOX = (0, 0, 0, 0)
PX = V8.PX
PY = V8.PY


def set_panel(top):
    global OX, OY, PL_BOX
    OX = 60.0 - FR_X0 * S3
    OY = float(top)
    PL_BOX = (60, top, 60 + PLAN_W, top + PLAN_H)
    V8.OX, V8.OY, V8.PL_BOX = OX, OY, PL_BOX


def terrace_lamps():
    out = []
    for k in range(8):
        a = k * math.pi / 4.0 + 0.39
        out.append((TERRACE_C[0] + TERRACE_LAMP_R * math.cos(a), TERRACE_C[1] + TERRACE_LAMP_R * math.sin(a)))
    return out


def _rail(d, pts, col=GOLD, w=2.8, alpha=255):
    line(d, pts, (54, 36, 70), w + 1.8, alpha)
    line(d, pts, col, w, alpha)
    line(d, pts, (255, 240, 204), max(0.7, w - 2.0), alpha)


def _rail_ticks(d, x0, y0, x1, y1, step=6.2):
    L = math.hypot(x1 - x0, y1 - y0) or 1.0
    n = int(L // step)
    nx, ny = -(y1 - y0) / L, (x1 - x0) / L
    for i in range(1, n + 1):
        t = i * step / L
        if t > 1.0:
            break
        xx, yy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        line(d, [(PX(xx - nx * 0.42), PY(yy - ny * 0.42)), (PX(xx + nx * 0.42), PY(yy + ny * 0.42))], GOLD, 1.5)


def _newel(d, fx, fy, r=5.0):
    circle(d, fx, fy, r + 1.2, fill=(40, 26, 56))
    circle(d, fx, fy, r, fill=(255, 236, 190), outline=GOLD, width=1.2)
    circle(d, fx - 1.2, fy - 1.4, r * 0.36, fill=(255, 255, 255), alpha=220)


# =====================================================================
# header and change block
# =====================================================================
def draw_header(d):
    txt(d, 60, 20, 'THE LIDO MILE · NACRE PROMENADE', 'serif_b', 44, TXT, 'la', spacing=1.3)
    txt(d, 62, 84, 'VERSION 9 · THE PROMENADE AT GRADE · FIRST FLOOR EAST OF IT (X 110+) · GRAND STAIR FROM THE NACRE HEIGHTS WALKWAY · EAST EXTENSION', 'serif_b', 29, GOLD, 'la', spacing=1.0)
    _sub = ('Built from v8 and the builder’s notes of 27 Dec 2026 (eighth pass), after Angel City build 1: the Nacre Promenade and its eight shops stay at grade (y 0), level with Freeride Pier and the beach; '
            'the +16.0 m first floor now begins east of the promenade at X 110 and runs to Y 612.09 beside Angel City; the Grand Stair starts on the Nacre Heights walkway between the two tower rows (X 107.34) and climbs east to +16.0 m at X 147.34; '
            'the East Extension carries the bay east from z 431 to X 170 · north up, plan scale 4 px = 1 m · frame X −340…380 m, Y 0…664 m · 27 Dec 2026 · plan only, not built')
    _yy = 132
    for _s in wrap(d, _sub, 'body', 9.7, 3790, spacing=0.2):
        txt(d, 62, _yy, _s, 'body', 9.7, SUB, 'la', spacing=0.2)
        _yy += 14.5
    line(d, [(60, max(152, _yy + 6)), (3890, max(152, _yy + 6))], (86, 62, 58), 1.4)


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
    txt(d, 60, y, 'WHAT CHANGED FROM V8 · THE BUILDER’S NOTES OF 27 DEC (EIGHTH PASS, AFTER ANGEL CITY BUILD 1)', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    _block(d, 60, y + 20, [
        '1 · The Nacre Promenade stays at grade (y 0), level with Freeride Pier and the beach. The v8 first-floor plate X 46–170 is cut back to X 110–170: no west balcony over the sand, no undercroft, no shops upstairs, no stair in Nacre Plaza. '
        'The promenade is boardwalk 16 m (X 54–70) + eight shops at grade 32 m (X 70–102) + back lane 8 m (X 102–110), Y 36.74–510, open to the sky. The forecourt to Nacre Heights is level (y 0).',
        '2 · The eight doubled shops now stand at ground level (same spans Y 44–500, 32 m deep, same colours and quarters). Each is single storey for now (+6.0 m roofs); some may get a second storey later, designed one shop at a time (N36).',
        '3 · The first floor (+16.0 m, unchanged height) now begins east of the promenade: plate X 110–170, Y 36.74–612.09 (60 × 575.35 m, 3.45 ha) on piles over the bay — east gallery 4 m, Lido Mile city X 114–169 (unchanged layout), '
        'south terrace with the communal pool, and the new Nacre East Terrace beside Angel City.',
    ], 1350)
    _block(d, 1500, y + 20, [
        '4 · The steps begin on the Nacre Heights walkway between the two rows of buildings. The Grand Stair starts at the bay end X 107.34 (just east of the ANGEL CITY arch at X 106.65), is 16.8 m wide (Y 583.84–600.64, centred on the 13.44 m tile avenue) '
        'and climbs east to +16.0 m at X 147.34: 80 risers × 0.2 m, tread 0.42 m, flights of 30 / 25 / 25 risers, landings at +6.0 and +11.0 m, 40.0 m run.',
        '5 · Building east of Angel City: the bay ends at z 431 → X 107.34 and the side balustrades at x ±111.25 → Y 518.635 / 612.085 continue east to X 170. Ground slab X 107.34–170, Y 518.635–612.085 (62.66 × 93.45 m, 5,855.6 m²) on piles over the bay: '
        'the East Court under the plate (columns, 6 future plots to design later, south gallery) and the East Terrace above (halo medallion, ring lamps, palms, 2 future pavilion plots).',
        '6 · Unchanged from v8: Tidal Lido & Sunset Courts, Lido Beach, reflected Freeride Pier, Nacre Heights & Angel City build 1, Moon Basin Apartments, Lido Mile city, the communal pool, Cove Bridge, observation deck. '
        'The park stays open above +16.0 m (N34); the skybridge stays deferred (N35).',
    ], 1350)
    xr = XR
    txt(d, xr, y, 'HOW TO READ THIS SHEET · VERSION 9', 'body_b', 10.6, GOLD, 'la', spacing=0.5)
    notes = ['Four panels, same frame (X −340–380 m, Y 0–664 m), north up. Plan 1: BOTTOM FLOOR (y 0) — promenade at grade, shops at grade, East Extension ground and Grand Stair. Plan 2: FIRST FLOOR (+16.0 m) — begins at X 110. '
             'Panel 3: VERTICAL VIEW — section A–A′ at Y 330 (promenade at grade, first floor at X 110) and section C–C′ along the walkway at Y 592.24 (the Grand Stair). Panel 4: EAST EXTENSION ZOOM — ground and first floor at 12 px = 1 m.',
             'Existing pieces (coast room, Freeride Pier, Nacre Heights, Angel City build 1, Moon Basin Apartments) keep their measured layout. New pieces are proposals (N36–N40).',
             'Version 1, the v2 plans, v3a/v3b, v4, v5, v6, v7 and v8 stay on the shelf for comparison. Nothing is decided.']
    yy = y + 20
    for ln in notes:
        for s in wrap(d, '• ' + ln, 'body', 9.2, 860, spacing=0.1):
            txt(d, xr, yy, s, 'body', 9.2, TXT, 'la')
            yy += 13.6
    return yy

# =====================================================================
# BOTTOM FLOOR (y 0)
# =====================================================================
def draw_shop_bays_ground(d):
    """The eight doubled shops at grade, X 70..102, same spans Y 44..500. Single storey now."""
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        tcol = V8.ink_on(col)
        two = sh['key'] in TWO_ROOM
        rect(d, PX(SHOP_X0) + 4, PY(y0) + 5, PX(SHOP_X1) + 4, PY(y1) + 5, fill=(0, 0, 0), alpha=70, r=6)
        rect(d, PX(SHOP_X0), PY(y0), PX(SHOP_X1), PY(y1), fill=col, outline=(28, 15, 46), width=1.8, r=6)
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
        cy_mid = (y0 + y1) / 2.0
        if two:
            rect(d, PX(70.8), PY(cy_mid - 17.5), PX(101.2), PY(cy_mid + 27.5), fill=col, alpha=232, r=6)
        nm_s = sh['name'].upper()
        nsz = 11.4 if len(nm_s) <= 13 else (10.2 if len(nm_s) <= 15 else 9.6)
        txt(d, PX(86), PY(cy_mid) - 17, nm_s, 'serif_b', nsz, tcol, 'mm', spacing=0.2)
        txt(d, PX(86), PY(cy_mid) - 1, sh['kind'], 'body_b', 6.4, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 10, '%d × 32 m · at grade · doubled from %d × 16 m' % (wide, wide // 2), 'body_b', 6.0, tcol, 'mm')
        txt(d, PX(86), PY(cy_mid) + 21, ('front + rear room · single storey now' if two else 'one room · single storey now'), 'body_i', 6.4, tcol, 'mm')
        # shop front door marks on the boardwalk edge (X 70)
        line(d, [(PX(70), PY(y0 + 4.0)), (PX(70), PY(y0 + 9.5))], (28, 15, 46), 2.6)
        line(d, [(PX(70), PY(y1 - 9.5)), (PX(70), PY(y1 - 4.0))], (28, 15, 46), 2.6)


def plan_promenade_ground(d):
    """Nacre Promenade at grade (y 0), X 54..110, Y 36.74..510, open to the sky."""
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE)
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(BOARD_X1), PY(PROM_Y1), fill=BOARD)
    yy = PROM_Y0 + 2
    while yy < PROM_Y1:
        line(d, [(PX(PROM_X0), PY(yy)), (PX(BOARD_X1), PY(yy))], (96, 70, 116), 0.8, 170)
        yy += 3.0
    rect(d, PX(SHOP_X0), PY(PROM_Y0), PX(SHOP_X1), PY(PROM_Y1), fill=(86, 62, 112))
    rect(d, PX(SHOP_X1), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=PAVE_DK)
    draw_shop_bays_ground(d)
    line(d, [(PX(PROM_X0), PY(PROM_Y0)), (PX(PROM_X1), PY(PROM_Y0))], GOLD, 2.0)
    txt(d, PX(PROM_X1) + 6, PY(PROM_Y0) - 8, 'cove south edge · Y 36.74 → promenade at grade (y 0)', 'body_b', 8.0, GOLD, 'la')
    # lanes off the boardwalk + the wide Nacre Plaza lane (no stair now)
    for (a, b) in LANES:
        rect(d, PX(PROM_X0), PY(a + 1.5), PX(PROM_X0 + 3), PY(b - 1.5), fill=(206, 178, 162), outline=(74, 50, 62), width=0.8, r=2)
    a, b = LANES[3]
    rect(d, PX(PROM_X0), PY(a), PX(PROM_X0 + 18), PY(b), fill=(104, 76, 126), outline=(214, 170, 230), width=0.8, r=3)
    txt(d, PX(62), PY((a + b) / 2) - 5, 'NACRE', 'body_b', 7.6, TXT, 'mm', spacing=0.6)
    txt(d, PX(62), PY((a + b) / 2) + 5, 'PLAZA', 'body_b', 7.6, TXT, 'mm', spacing=0.6)
    # quarter bars on the back-lane edge, names in the bay beside the plate line
    for name, q0, q1 in [('ARTISAN QUARTER', 44, 256), ('COASTAL POP QUARTER', 272, 436), ('COMMUNAL WATERFRONT', 444, 500)]:
        rect(d, PX(PROM_X1 - 1.3), PY(q0 + 1), PX(PROM_X1 - 0.3), PY(q1 - 1), fill=GOLD, r=1.5)
        vtxt(d, PX(PROM_X1 + 3.4), PY((q0 + q1) / 2), name, 'body_b', 7.4, GOLD, spacing=1.0)
    vtxt(d, PX(61.6), PY(150), 'BOARDWALK · 16 m · AT GRADE', 'body_b', 9.0, (240, 226, 250), spacing=1.3)
    vtxt(d, PX(106.2), PY(98), 'BACK LANE · 8 m', 'body_b', 7.6, (236, 222, 214), spacing=0.9)
    # observation deck (same as v8)
    rect(d, PX(44), PY(462), PX(54), PY(498), fill=DECK_LT, outline=GOLD, width=1.2, r=8)
    txt(d, PX(49), PY(472), 'FREE', 'body_b', 9.0, (28, 15, 46), 'mm', spacing=0.8)
    txt(d, PX(49), PY(481), 'OBSERVATION', 'body_b', 7.2, (28, 15, 46), 'mm')
    txt(d, PX(49), PY(489), 'DECK', 'body_b', 7.2, (28, 15, 46), 'mm')
    for (xa, ya, xb, yb) in [(47.0, 498.5, 24.0, 518.5), (52.0, 498.5, 44.0, 518.5)]:
        dashed(d, [(PX(xa), PY(ya)), (PX(xb), PY(yb))], GOLD, 1.5, dash=9, gap=6, alpha=220)
    # promenade south end, level with Nacre Heights
    rect(d, PX(PROM_X0), PY(500), PX(PROM_X1), PY(PROM_Y1), fill=DECK_LT, outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(503.4), 'PROMENADE SOUTH END · Y 510 · y 0', 'body_b', 8.2, (28, 15, 46), 'mm', spacing=0.4)
    txt(d, PX((PROM_X0 + PROM_X1) / 2), PY(507.4), 'level with Nacre Heights and the park (no steps)', 'body_i', 6.8, (28, 15, 46), 'mm')


def draw_grand_stair_plan(d):
    """Grand Stair in plan: X 107.34..147.34, Y 583.84..600.64 (ground, rising east)."""
    x0, x1, y0, y1 = STAIR_X0, STAIR_X1, STAIR_Y0, STAIR_Y1
    rect(d, PX(x0) + 3, PY(y0) + 4, PX(x1) + 3, PY(y1) + 4, fill=(0, 0, 0), alpha=80, r=2)
    rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(214, 190, 220), outline=(56, 36, 52), width=1.8, r=2)
    for (fa, fb, ha, hb) in (ST_F1, ST_F2, ST_F3):
        shade = (228, 208, 232) if ha < 6 else ((214, 190, 224) if ha < 11 else (200, 176, 216))
        rect(d, PX(fa), PY(y0 + 1.3), PX(fb), PY(y1 - 1.3), fill=shade)
        xx = fa + 2.1
        while xx < fb - 0.1:
            line(d, [(PX(xx), PY(y0 + 1.5)), (PX(xx), PY(y1 - 1.5))], (104, 78, 116), 0.8, 190)
            xx += 2.1
    for (la, lb, h) in (ST_L1, ST_L2):
        rect(d, PX(la), PY(y0 + 1.3), PX(lb), PY(y1 - 1.3), fill=(242, 226, 204), outline=(120, 90, 100), width=0.8)
    _rail(d, [(PX(x0), PY(y0)), (PX(x1), PY(y0))], GOLD, 2.2)
    _rail(d, [(PX(x0), PY(y1)), (PX(x1), PY(y1))], GOLD, 2.2)
    _rail(d, [(PX(x0), PY(y0)), (PX(x0), PY(y1))], GOLD, 2.6)
    for (px_, py_) in ((x0, y0), (x0, y1)):
        _newel(d, PX(px_), PY(py_), 4.6)
    # labels
    rect(d, PX(108.6), PY(584.3), PX(146.2), PY(586.9), fill=(30, 18, 48), alpha=235, r=3)
    txt(d, PX(127.4), PY(585.6), 'GRAND STAIR · 16.8 m wide · 80 risers × 0.2 m · 40.0 m run · foot X 107.34 → head X 147.34 (+16.0 m)', 'body_b', 6.0, GOLD, 'mm', spacing=0.1)
    txt(d, PX((ST_F1[0] + ST_F1[1]) / 2), PY(590.6), 'FLIGHT 1 · 30 risers → +6.0 m', 'body_b', 6.0, (44, 24, 52), 'mm')
    txt(d, PX((ST_L1[0] + ST_L1[1]) / 2), PY(592.24), '+6.0', 'body_b', 6.6, (44, 24, 52), 'mm')
    txt(d, PX((ST_F2[0] + ST_F2[1]) / 2), PY(590.6), 'FLIGHT 2 · 25 risers → +11.0 m', 'body_b', 6.0, (44, 24, 52), 'mm')
    txt(d, PX((ST_L2[0] + ST_L2[1]) / 2), PY(592.24), '+11.0', 'body_b', 6.6, (44, 24, 52), 'mm')
    txt(d, PX((ST_F3[0] + ST_F3[1]) / 2), PY(590.6), 'FLIGHT 3 · 25 risers → +16.0 m', 'body_b', 6.0, (44, 24, 52), 'mm')
    txt(d, PX((x0 + x1) / 2), PY(597.2), 'tread 0.42 m · landings 3.2 m at +6.0 and +11.0 m', 'body_i', 6.0, (56, 32, 64), 'mm')
    # up arrow at the foot
    line(d, [(PX(108.0), PY(592.24)), (PX(110.2), PY(592.24))], (44, 24, 52), 1.8)


def plan_east_ground(d):
    """East Extension ground (y 0), X 107.34..170, Y 518.635..612.085, on piles over the bay."""
    rect(d, PX(EXT_X0) + 3, PY(EXT_Y0) + 4, PX(EXT_X1) + 3, PY(EXT_Y1) + 4, fill=(0, 0, 0), alpha=70, r=3)
    rect(d, PX(EXT_X0), PY(EXT_Y0), PX(EXT_X1), PY(EXT_Y1), fill=(88, 62, 112), outline=GOLD, width=1.8, r=3)
    # pastel 12 m paving grid
    xx = 120.0
    while xx < EXT_X1 - 1:
        line(d, [(PX(xx), PY(EXT_Y0 + 1)), (PX(xx), PY(EXT_Y1 - 1))], (120, 92, 140), 0.7, 150)
        xx += 12.0
    yy = 530.0
    while yy < EXT_Y1 - 1:
        line(d, [(PX(EXT_X0 + 1), PY(yy)), (PX(EXT_X1 - 1), PY(yy))], (120, 92, 140), 0.7, 150)
        yy += 12.0
    # side balustrades at x +/-111.25 continued east, end balustrade at X 170
    for yb in (EXT_Y0, EXT_Y1):
        _rail(d, [(PX(CITY_END_X), PY(yb)), (PX(EXT_X1), PY(yb))], GOLD, 2.4)
        _rail_ticks(d, CITY_END_X, yb, EXT_X1, yb, 2.6)
    _rail(d, [(PX(EXT_X1), PY(EXT_Y0)), (PX(EXT_X1), PY(EXT_Y1))], GOLD, 2.4)
    _rail_ticks(d, EXT_X1, EXT_Y0, EXT_X1, EXT_Y1, 2.6)
    # 6 future plots in the East Court, north of the stair
    for i, (x0, x1, y0, y1) in enumerate(COURT_PLOTS):
        rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(98, 72, 128), alpha=165, outline=(237, 200, 120), width=1.1, r=4)
        dashed(d, [(PX(x0 + 1.4), PY(y0 + 1.4)), (PX(x1 - 1.4), PY(y0 + 1.4)), (PX(x1 - 1.4), PY(y1 - 1.4)), (PX(x0 + 1.4), PY(y1 - 1.4)), (PX(x0 + 1.4), PY(y0 + 1.4))], (247, 214, 150), 0.9, dash=6, gap=4, alpha=200)
        txt(d, PX((x0 + x1) / 2), PY((y0 + y1) / 2) - 4, 'FUTURE PLOT %d' % (i + 1), 'body_b', 6.4, (247, 226, 180), 'mm', spacing=0.3)
        txt(d, PX((x0 + x1) / 2), PY((y0 + y1) / 2) + 5, '%d × %d m · design later' % (int(x1 - x0), int(y1 - y0)), 'body', 5.6, (236, 220, 240), 'mm')
    # columns under the plate (X 110, 140, 170), over the plots so they stay visible
    for cx_ in (110.0, 140.0, 170.0):
        for cy_ in (523.0, 537.0, 551.0, 565.0, 579.0, 606.36):
            rect(d, PX(cx_) - 3.0, PY(cy_) - 3.0, PX(cx_) + 3.0, PY(cy_) + 3.0, fill=(226, 206, 240), outline=(60, 40, 74), width=0.8, r=1)
    # centre bar across the middle aisle
    rect(d, PX(111.0), PY(547.3), PX(169.0), PY(550.7), fill=(26, 15, 46), alpha=232, r=3)
    txt(d, PX(140.0), PY(549.0), 'EAST COURT · y 0 · under the first-floor plate (+16.0 m)', 'body_b', 6.8, GOLD, 'mm', spacing=0.2)
    draw_grand_stair_plan(d)
    # stair head zone at ground (under the first-floor stair head)
    txt(d, PX(158.6), PY(589.0), 'UNDER THE STAIR HEAD', 'body_b', 6.0, (236, 222, 244), 'mm', spacing=0.3)
    txt(d, PX(158.6), PY(596.6), 'East Court floor · y 0', 'body', 5.8, (214, 196, 226), 'mm')
    # south gallery
    rect(d, PX(111.0), PY(602.4), PX(169.0), PY(606.8), fill=(26, 15, 46), alpha=200, r=3)
    txt(d, PX(140.0), PY(604.6), 'SOUTH GALLERY · Y 600.64–612.09 · 11.5 m', 'body_b', 6.2, (236, 222, 244), 'mm', spacing=0.2)
    # callout under the stair foot
    txt(d, PX(140.6), PY(580.9), 'STEPS BEGIN ON THE NACRE HEIGHTS WALKWAY · FOOT X 107.34 · EAST OF THE ANGEL CITY ARCH · 16.8 m WIDE', 'body_b', 6.4, GOLD, 'mm', spacing=0.2)
    # labels
    txt(d, PX(159.5), PY(513.2), 'EAST EXTENSION · ground y 0 · X 107.34–170 · Y 518.63–612.09 · 62.66 × 93.45 m on piles over the bay', 'body_b', 7.0, GOLD, 'mm', spacing=0.2)
    txt(d, PX(101.5), PY(580.2), 'NACRE HEIGHTS', 'body_b', 6.4, (238, 214, 236), 'mm', spacing=0.6)


def plan_plate_outline(d):
    """Dashed first-floor plate outline above the bay (X 110..170, Y 36.74..612.085) + column dots."""
    dashed(d, [(PX(PLATE_X0), PY(PLATE_Y0)), (PX(PLATE_X1), PY(PLATE_Y0)), (PX(PLATE_X1), PY(PLATE_Y1)), (PX(PLATE_X0), PY(PLATE_Y1)), (PX(PLATE_X0), PY(PLATE_Y0))], GOLD, 1.3, dash=10, gap=7, alpha=170)
    yy = 44.0
    while yy < PLATE_Y1 - 2:
        for cx_ in (PLATE_X0, PLATE_X1):
            if not (cx_ == PLATE_X0 and 583.84 < yy < 600.64):
                rect(d, PX(cx_ - 0.45), PY(yy - 0.45), PX(cx_ + 0.45), PY(yy + 0.45), fill=(226, 206, 240), outline=(60, 40, 74), width=0.6, alpha=200)
        yy += 12.0
    vtxt(d, PX(175.0), PY(268), 'FIRST FLOOR +16.0 m ABOVE · X 110–170 · BEGINS AT X 110 (EAST OF THE PROMENADE) · PANEL 2', 'body_b', 8.0, GOLD, spacing=1.1)
    # strip X 107.34..110 open to the sky
    vtxt(d, PX(108.7), PY(470), '2.66 m open strip', 'body_i', 5.8, (236, 222, 244), spacing=0.5)


def plan_nacre_heights(d):
    """Nacre Heights at the promenade south end (measured layout, 0.42 m per park unit); forecourt is level."""
    fx0, fx1, fy0, fy1 = NH_X0, NH_X1, 510.0, NH_Y0
    rect(d, PX(fx0), PY(fy0), PX(fx1), PY(fy1), fill=(138, 108, 160), outline=GOLD, width=1.4, r=2)
    yy = fy0 + 1.4
    while yy < fy1 - 0.1:
        line(d, [(PX(fx0 + 1.5), PY(yy)), (PX(fx1 - 1.5), PY(yy))], (104, 80, 126), 0.8, 180)
        yy += 1.4
    rect(d, PX(fx0 + 2), PY(fy0 + 1.5), PX(fx1 - 2), PY(fy1 - 1.5), fill=(30, 18, 48), alpha=228, r=3)
    txt(d, PX((fx0 + fx1) / 2), PY(fy0 + 2.0), 'NACRE FORECOURT · y 0', 'body_b', 6.0, GOLD, 'mm', spacing=0.2)
    txt(d, PX((fx0 + fx1) / 2), PY(fy0 + 4.4), 'level with the promenade and Nacre Heights', 'body_b', 5.4, (244, 232, 250), 'mm')
    txt(d, PX((fx0 + fx1) / 2), PY(fy0 + 6.6), 'no steps', 'body_i', 5.4, (244, 232, 250), 'mm')
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=NH_BG, outline=(170, 140, 190), width=1.4, r=4)
    # tile walkway (avenue) X 54..106.92, Y 585.52..598.96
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
    dashed(d, [(PX(GATE_X), PY(GATE_Y0)), (PX(GATE_X), PY(GATE_Y1))], GOLD, 2.0, dash=9, gap=5)
    for (nm, x0, x1, z0, z1, h) in NH_TOWERS:
        X0, X1 = prx(z0), prx(z1)
        Y0, Y1 = pry(x1), pry(x0)
        rect(d, PX(X0), PY(Y0), PX(X1), PY(Y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.1, r=3)
        rect(d, PX(X0) + 2, PY(Y0) + 2, PX(X1) - 2, PY(Y1) - 2, outline=(170, 120, 176), width=0.7)
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) - 5, nm.upper(), 'body_b', 6.0, (28, 15, 46), 'mm')
        txt(d, PX((X0 + X1) / 2), PY((Y0 + Y1) / 2) + 6, '+%.1f m' % (h * 0.42), 'body', 5.8, (60, 30, 60), 'mm')
    txt(d, PX(58.6), PY(600.2), 'gate X 56.1 (z 309)', 'body_b', 5.8, GOLD, 'lm')
    # Moon Basin Apartments
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(239, 198, 216), outline=(28, 15, 46), width=1.4, r=3)
    rect(d, PX(prx(181)), PY(pry(-131)), PX(prx(283)), PY(pry(-113)), fill=(212, 170, 198), outline=(120, 80, 130), width=0.8, r=2)
    txt(d, PX((APT_X0 + APT_X1) / 2), PY((APT_Y0 + APT_Y1) / 2) - 3, 'MOON BASIN APARTMENTS', 'body_b', 7.6, (28, 15, 46), 'mm', spacing=0.7)
    txt(d, PX((APT_X0 + APT_X1) / 2), PY((APT_Y0 + APT_Y1) / 2) + 5, 'roof 15.96 m ≈ +16.0 m · at the south', 'body', 5.8, (60, 30, 60), 'mm')
    # labels
    txt(d, PX(76.0), PY(543), 'NACRE HEIGHTS', 'serif_b', 11.0, (238, 214, 236), 'mm', spacing=1.3)
    txt(d, PX(76.0), PY(551.0), 'meets the promenade south end · y 0', 'body_i', 7.2, (214, 196, 224), 'mm')
    txt(d, PX(76.0), PY(558.0), 'city x −112..112 · z 304..432', 'body', 6.8, (190, 174, 206), 'mm')
    txt(d, PX(80.0), PY(592.24), 'TILE WALKWAY · 13.44 m · z 262–430', 'body_b', 6.2, (28, 15, 46), 'mm', spacing=0.4)
    tag(d, PX(176), PY(566), [('NACRE HEIGHTS · meets the promenade south end', 'body_b', 9.8, GOLD),
                              ('measured layout reflected with the park: city z 304..432 → X 54–107.8, x −112..112 → Y 518.3–612.4', 'body', 8.2, TXT),
                              ('tile walkway 13.44 m wide (starts inside the park at z 262) · gate z 309 · six towers', 'body', 8.2, TXT),
                              ('Moon Basin Apartments at the south: X −0.6…49.0, Y 611.6–621.6 · roof 15.96 m ≈ +16.0 m (x −134..−110, z 174..292)', 'body_b', 8.2, MINT)],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=7, pady=3.5, lead=1.75, radius=5, ow=1.1, shadow=True)
    line(d, [(PX(176), PY(566)), (PX(170.8), PY(566))], GOLD, 1.2)
    tag(d, PX(126), PY(632), [('MOON BASIN APARTMENTS · at the south', 'body_b', 9.6, (247, 196, 217)),
                              ('x −134..−110, z 174..292 → X −0.6…49.0, Y 611.6–621.6 · roof 15.96 m ≈ +16.0 m', 'body', 8.2, TXT),
                              ('south of the park and Nacre Heights · on the peninsula sand', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=(247, 196, 217), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(126), PY(632)), (PX(APT_X1) + 4, PY(APT_Y1))], (247, 196, 217), 1.2)


def plan_beach_labels(d):
    txt(d, PX(-14), PY(268), 'LIDO BEACH', 'serif_b', 15.5, (64, 42, 60), 'mm', spacing=1.6)
    txt(d, PX(-14), PY(279), 'west of the promenade · sand −0.45 m · the Tidal Lido stage takes the middle of the beach (X −99…47, Y 300–480)', 'body_i', 7.8, (64, 42, 60), 'mm')
    tag(d, PX(-188), PY(338), [('THE TIDAL LIDO · a curling wave on the sand (v7) · X −99…47, Y 300–480', 'body_b', 9.6, GOLD),
                               ('%.2f ha · ≈ %.1f× the v6 stage · curls around the Sunset Courts, open to the promenade' % (V8.LIDO_HECT, V8.LIDO_RATIO), 'body_b', 8.2, MINT),
                               ('Flow Yard: Flow Track (3.6 m ribbon, ≈ %d m) · V-ramp duo 4.6 m · ocean ledge · Barrel Bowl' % V8.FLOW_LEN, 'body', 8.0, TXT),
                               ('Boost Run: 5 m hoverboard track, ≈ %d m, %d boost pads → Tide Lagoon + Xenoflora beds' % (V8.BOOST_LEN, V8.PAD_COUNT), 'body', 8.0, TXT),
                               ('3 shell pavilions: Kelp House · Barrel Shell · Tidegate fan · unchanged from v7/v8', 'body_i', 7.8, (226, 196, 230))],
        anchor='mm', fill=(24, 44, 66), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(-136), PY(340)), (PX(-92), PY(352))], GOLD, 1.3)
    tag(d, PX(-188), PY(420), [('SUNSET COURTS · unchanged, inside the Lido curl', 'body_b', 9.4, LIME),
                               ('full + half basketball · roller rink · bleachers · X −18…30, Y 368–448', 'body', 8.2, TXT),
                               ('bonfire rings on the sand by the boardwalk · Xenoflora beds just south of it', 'body_i', 7.8, (229, 190, 240))],
        anchor='mm', fill=(18, 20, 28), outline=LIME, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    dashed(d, [(PX(-136), PY(420)), (PX(-24), PY(430))], LIME, 1.3, dash=10, gap=6, alpha=210)
    # Nacre Promenade at grade tag (over the bay, east of the plate outline)
    tag(d, PX(200), PY(92), [('NACRE PROMENADE · AT GRADE · y 0 · LEVEL WITH FREERIDE PIER, NACRE HEIGHTS AND THE BEACH', 'body_b', 9.2, GOLD),
                              ('X 54–110 m, Y 36.74–510 m · boardwalk 16 m · eight shops 32 m at grade · back lane 8 m', 'body', 8.0, TXT),
                              ('no elevation, no undercroft, no plate above: open to the sky (v9)', 'body_b', 8.0, MINT),
                              ('the +16.0 m first floor begins at X 110, east of the promenade (panel 2)', 'body', 8.0, TXT),
                              ('some shops may get a second storey later, designed one by one (N36)', 'body_i', 7.6, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(200), PY(96)), (PX(108), PY(160))], GOLD, 1.2)
    # East Extension tag
    tag(d, PX(214), PY(452), [('BUILDING EAST OF ANGEL CITY · THE EAST EXTENSION', 'body_b', 9.4, GOLD),
                               ('bay ends z 431 → X 107.34 · side balustrades x ±111.25 → Y 518.63 & 612.09 · continue east to X 170', 'body', 8.0, TXT),
                               ('ground slab X 107.34–170, Y 518.63–612.09 · 62.66 × 93.45 m on piles over the bay', 'body', 8.0, TXT),
                               ('GRAND STAIR on the walkway axis between the two tower rows: foot X 107.34 → head X 147.34 (+16.0 m)', 'body_b', 8.0, MINT),
                               ('East Court under the plate: 6 future plots · East Terrace above (panel 4 zoom)', 'body_i', 7.6, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(214), PY(480)), (PX(152), PY(545))], GOLD, 1.2)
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
    # C-C': along the Nacre Heights walkway centreline Y 592.24
    yC = PY(STAIR_CY)
    xc0, xc1 = PX(56.0), PX(180.0)
    dashed(d, [(xc0, yC), (xc1, yC)], MINT, 2.4, dash=26, gap=14, alpha=235)
    for xx, lab in ((xc0, 'C'), (xc1, 'C′')):
        circle(d, xx, yC, 15, fill=(16, 30, 34), outline=MINT, width=1.8)
        txt(d, xx, yC - 1.2, lab, 'body_b', 12.0, MINT, 'mm')


def draw_bottom_plan(d):
    V8.plan_water(d, '(the bay north of the sand peninsula · Lido Beach and the ocean at the west)')
    V8.plan_beach(d)
    V8.plan_speckles(d)
    V8.plan_palapas(d)
    V8.plan_tidal(d)
    V8.plan_courts(d)
    plan_promenade_ground(d)
    V8.plan_park(d)
    plan_nacre_heights(d)
    plan_east_ground(d)
    plan_plate_outline(d)
    V8.plan_coast(d)
    plan_beach_labels(d)
    V8.plan_rulers(d, 664, 110, sb_x=200)
    plan_section_marks(d)

# =====================================================================
# FIRST FLOOR (y +16.0 m)
# =====================================================================
def plan_ghost(d):
    """Ground floor below, faint."""
    poly(d, [(PX(x), PY(y)) for x, y in V8.SAND_POLY], fill=(74, 58, 86), alpha=120)
    poly(d, [(PX(x), PY(y)) for x, y in V8.SAND_POLY], outline=(110, 96, 130), width=1.2)
    poly(d, [(PX(x), PY(y)) for x, y in V8.LIDO_POLY], fill=(150, 110, 140), alpha=90)
    rect(d, PX(COURTS[0]), PY(COURTS[2]), PX(COURTS[1]), PY(COURTS[3]), fill=(60, 96, 74), alpha=90)
    rect(d, PX(PROM_X0), PY(PROM_Y0), PX(PROM_X1), PY(PROM_Y1), fill=(104, 78, 124), alpha=130)
    rect(d, PX(V8.PARK_PX0), PY(PARK_Y0), PX(V8.PARK_PX1), PY(PARK_Y1), fill=(40, 60, 98), alpha=140, outline=(110, 150, 200), width=1.2)
    rect(d, PX(NH_X0), PY(NH_Y0), PX(NH_X1), PY(NH_Y1), fill=(84, 70, 104), alpha=140, outline=(170, 140, 190), width=1.2)
    rect(d, PX(EXT_X0), PY(EXT_Y0), PX(EXT_X1), PY(EXT_Y1), fill=(84, 70, 104), alpha=140, outline=(170, 140, 190), width=1.2)
    rect(d, PX(APT_X0), PY(APT_Y0), PX(APT_X1), PY(APT_Y1), fill=(130, 100, 124), alpha=130)
    V8.draw_coast(d, PX, PY, S3, False, alpha=90)
    g = (128, 118, 148)
    txt(d, PX(-14), PY(270), 'BELOW: LIDO BEACH', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(-62), PY(386), 'BELOW: THE TIDAL LIDO', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(6), PY(409), 'BELOW: SUNSET COURTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(215), PY(180), 'BELOW: THE BAY', 'body_b', 10.0, g, 'mm', spacing=1.2)
    txt(d, PX(-242), PY(420), 'BELOW: THE OCEAN', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(38), PY(31), 'BELOW: EXISTING COAST MAP (ground floor, true coordinates)', 'body_b', 8.0, g, 'ma', spacing=0.3)
    txt(d, PX(-118.6), PY(565), 'BELOW: FREERIDE PIER · y 0', 'body_b', 9.0, g, 'mm', spacing=0.8)
    txt(d, PX(81), PY(543), 'BELOW: NACRE HEIGHTS', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(140), PY(566), 'BELOW: EAST COURT & GRAND STAIR (y 0)', 'body_b', 8.0, g, 'mm', spacing=0.6)
    txt(d, PX(24.2), PY(616.6), 'BELOW: MOON BASIN APARTMENTS', 'body_b', 7.0, g, 'mm', spacing=0.3)
    for xv in range(0, 80, 20):
        line(d, [(PX(xv), PY(3) - 2), (PX(xv), PY(3) - 9)], SUB, 1.0)
        txt(d, PX(xv), PY(3) - 18, 'X %d' % xv, 'body_b', 7.4, SUB, 'ma')


def draw_east_terrace_plan(d):
    """Nacre East Terrace on the first floor: X 110..170, Y 518.635..612.085."""
    # stair well (open above the Grand Stair) and stair head
    xa, xb, ya, yb = 110.0, STAIR_X1, STAIR_Y0, STAIR_Y1
    rect(d, PX(xa), PY(ya), PX(xb), PY(yb), fill=(20, 14, 36), outline=(247, 214, 150), width=1.6, r=2)
    for (fa, fb, ha, hb) in (ST_F1, ST_F2, ST_F3):
        rect(d, PX(fa), PY(ya + 1.2), PX(fb), PY(yb - 1.2), fill=(150, 124, 174), alpha=130)
        xx = fa + 2.1
        while xx < fb - 0.1:
            line(d, [(PX(xx), PY(ya + 1.4)), (PX(xx), PY(yb - 1.4))], (232, 214, 236), 0.7, 110)
            xx += 2.1
    for (la, lb, h) in (ST_L1, ST_L2):
        rect(d, PX(la), PY(ya + 1.2), PX(lb), PY(yb - 1.2), fill=(232, 214, 190), alpha=150)
    rect(d, PX(112.2), PY(591.3), PX(145.4), PY(594.1), fill=(30, 18, 48), alpha=238, r=3)
    txt(d, PX(128.8), PY(592.7), 'STAIR WELL · OPEN ABOVE THE GRAND STAIR · y 0 → +16.0 m', 'body_b', 6.2, GOLD, 'mm', spacing=0.2)
    line(d, [(PX(112.6), PY(587.2)), (PX(118.0), PY(587.2))], GOLD, 1.6)
    poly(d, [(PX(111.6), PY(587.2)), (PX(113.2), PY(586.3)), (PX(113.2), PY(588.1))], fill=GOLD)
    txt(d, PX(119.0), PY(587.2), 'DOWN TO THE WALKWAY', 'body_b', 5.6, (236, 222, 244), 'lm')
    txt(d, PX((ST_L1[0] + ST_L1[1]) / 2), PY(597.2), '+6.0 m', 'body_b', 5.6, GOLD, 'mm')
    txt(d, PX((ST_L2[0] + ST_L2[1]) / 2), PY(597.2), '+11.0 m', 'body_b', 5.6, GOLD, 'mm')
    rect(d, PX(STAIR_X1), PY(ya), PX(170), PY(yb), fill=(128, 96, 150), outline=GOLD, width=1.2, r=3)
    txt(d, PX(158.6), PY(590.2), 'STAIR HEAD', 'body_b', 7.4, TXT, 'mm', spacing=0.4)
    txt(d, PX(158.6), PY(593.8), '+16.0 m · X 147.34–170', 'body', 6.2, (236, 222, 244), 'mm')
    # halo medallion (r 11 at 136, 546)
    cx_, cy_ = TERRACE_C
    circle(d, PX(cx_), PY(cy_), TERRACE_MED_R * S3, fill=(52, 36, 92), outline=(214, 170, 230), width=1.3)
    circle(d, PX(cx_), PY(cy_), 7.0 * S3, fill=(72, 52, 118), outline=(150, 120, 196), width=1.0)
    for k in range(16):
        a = k * math.pi / 8.0
        r0 = 7.3
        r1 = 10.6 if k % 2 == 0 else 9.4
        line(d, [(PX(cx_ + r0 * math.cos(a)), PY(cy_ + r0 * math.sin(a))), (PX(cx_ + r1 * math.cos(a)), PY(cy_ + r1 * math.sin(a)))], GOLD if k % 2 == 0 else (150, 214, 240), 2.0)
    circle(d, PX(cx_), PY(cy_), 10.4 * S3, fill=None, outline=GOLD, width=1.4)
    circle(d, PX(cx_), PY(cy_), 2.6 * S3, fill=(247, 196, 217), outline=GOLD, width=1.2)
    circle(d, PX(cx_), PY(cy_), 1.2 * S3, fill=(255, 236, 190))
    # 8 ring lamps at r 13
    for (lx, ly) in terrace_lamps():
        circle(d, PX(lx), PY(ly), 4.6, fill=(30, 18, 48))
        circle(d, PX(lx), PY(ly), 3.6, fill=GOLD, outline=(28, 15, 46), width=0.8)
        circle(d, PX(lx) - 0.8, PY(ly) - 0.9, 1.3, fill=(255, 250, 230))
    # benches
    for (bx_, by_) in TERRACE_BENCHES:
        rect(d, PX(bx_ - 1.6), PY(by_ - 0.4), PX(bx_ + 1.6), PY(by_ + 0.4), fill=(247, 196, 217), outline=(28, 15, 46), width=0.8, r=2)
        line(d, [(PX(bx_ - 1.6), PY(by_)), (PX(bx_ + 1.6), PY(by_))], GOLD, 0.9)
    # palms
    for (px_, py_) in TERRACE_PALMS:
        circle(d, PX(px_), PY(py_), 2.2 * S3, fill=(92, 140, 110), outline=(28, 60, 50), width=0.8)
        circle(d, PX(px_) - 3, PY(py_) - 3, 2.6, fill=(180, 226, 170))
    # 2 future pavilion plots
    for i, (x0, x1, y0, y1) in enumerate(PAVILION_PLOTS):
        rect(d, PX(x0), PY(y0), PX(x1), PY(y1), fill=(84, 60, 108), alpha=170, outline=(237, 200, 120), width=1.1, r=4)
        dashed(d, [(PX(x0 + 1.3), PY(y0 + 1.3)), (PX(x1 - 1.3), PY(y0 + 1.3)), (PX(x1 - 1.3), PY(y1 - 1.3)), (PX(x0 + 1.3), PY(y1 - 1.3)), (PX(x0 + 1.3), PY(y0 + 1.3))], (247, 214, 150), 0.9, dash=6, gap=4, alpha=200)
        txt(d, PX((x0 + x1) / 2), PY((y0 + y1) / 2) - 4, 'FUTURE PAVILION %d' % (i + 1), 'body_b', 6.6, (247, 226, 180), 'mm', spacing=0.3)
        txt(d, PX((x0 + x1) / 2), PY((y0 + y1) / 2) + 5, '%d × %d m · design later' % (int(x1 - x0), int(y1 - y0)), 'body', 5.8, (236, 220, 240), 'mm')
    # labels
    txt(d, PX(cx_), PY(523.2), 'EAST TERRACE · +16.0 m', 'serif_b', 9.8, (250, 236, 250), 'mm', spacing=0.5)
    txt(d, PX(cx_), PY(527.6), 'over the East Court, the bay and Angel City', 'body_i', 6.4, (226, 214, 236), 'mm')
    txt(d, PX(cx_), PY(532.0), 'halo medallion r 11 m · 8 ring lamps r 13 m · 3 benches · 4 palms', 'body', 5.8, (226, 214, 236), 'mm')
    txt(d, PX(140.0), PY(606.4), 'SOUTH GALLERY · 11.5 m', 'body_b', 6.8, (236, 222, 244), 'mm', spacing=0.4)


def draw_top_plan(d):
    rect(d, PL_BOX[0], PL_BOX[1], PL_BOX[2], PL_BOX[3], fill=AIR)
    plan_ghost(d)
    # first-floor plate: X 110..170, Y 36.74..612.085 (begins east of the promenade)
    rect(d, PX(PLATE_X0) + 4, PY(PLATE_Y0) + 5, PX(PLATE_X1) + 4, PY(PLATE_Y1) + 5, fill=(0, 0, 0), alpha=80, r=4)
    rect(d, PX(PLATE_X0), PY(PLATE_Y0), PX(PLATE_X1), PY(PLATE_Y1), fill=PAVE, outline=(206, 180, 226), width=2.0, r=4)
    # east gallery X 110..114 along the city
    rect(d, PX(110), PY(36.74), PX(114), PY(381.94), fill=(138, 102, 154))
    vtxt(d, PX(112), PY(118), 'EAST GALLERY · 4 m', 'body_b', 6.8, (40, 22, 54), spacing=0.9)
    vtxt(d, PX(112), PY(250), 'rail over the bay', 'body_i', 6.0, (40, 22, 54), spacing=0.7)
    # south terrace X 110..170, Y 381.94..518.635 with the communal waterfall pool
    rect(d, PX(110), PY(CITY_U0 + CITY_L), PX(170), PY(EXT_Y0), fill=(98, 70, 122), outline=(214, 170, 230), width=1.0, r=4)
    txt(d, PX(140), PY(396), 'SOUTH TERRACE · +16.0 m', 'body_b', 9.0, TXT, 'mm', spacing=0.6)
    txt(d, PX(140), PY(404.5), 'looks south to Nacre Heights and west over the Freeride Pier park', 'body_i', 7.4, (226, 214, 236), 'mm')
    txt(d, PX(140), PY(412.5), 'X 110–170 · Y 381.94–518.63', 'body', 7.0, SUB, 'mm')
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
    for (tx, ty) in ((114.0, 448.0), (162.0, 448.0), (114.0, 512.5), (162.0, 512.5)):
        circle(d, PX(tx), PY(ty), 5.5, fill=(92, 140, 110), outline=(28, 60, 50), width=0.8)
        circle(d, PX(tx) - 3, PY(ty) - 3, 2.6, fill=(180, 226, 170))
    # Nacre East Terrace X 110..170, Y 518.635..612.085
    rect(d, PX(110), PY(EXT_Y0), PX(170), PY(EXT_Y1), fill=(102, 74, 128), outline=(214, 170, 230), width=1.0, r=4)
    draw_east_terrace_plan(d)
    # Lido Mile city strip X 114..169, Y 36.74..381.94 (unchanged v1 layout)
    V8.draw_city_strip(d)
    # ---- balustrades and plate edges ----
    _rail(d, [(PX(110), PY(36.74)), (PX(170), PY(36.74))], GOLD, 2.2)
    _rail(d, [(PX(110), PY(36.74)), (PX(110), PY(STAIR_Y0))], GOLD, 2.8)
    _rail_ticks(d, 110, 36.74, 110, STAIR_Y0, 6.2)
    _rail(d, [(PX(110), PY(STAIR_Y1)), (PX(110), PY(PLATE_Y1))], GOLD, 2.8)
    _rail_ticks(d, 110, STAIR_Y1, 110, PLATE_Y1, 6.2)
    _rail(d, [(PX(170), PY(36.74)), (PX(170), PY(PLATE_Y1))], GOLD, 2.8)
    _rail_ticks(d, 170, 36.74, 170, PLATE_Y1, 6.2)
    _rail(d, [(PX(110), PY(STAIR_Y0)), (PX(STAIR_X1), PY(STAIR_Y0))], GOLD, 2.6)
    _rail_ticks(d, 110, STAIR_Y0, STAIR_X1, STAIR_Y0, 6.2)
    _rail(d, [(PX(110), PY(STAIR_Y1)), (PX(STAIR_X1), PY(STAIR_Y1))], GOLD, 2.6)
    _rail_ticks(d, 110, STAIR_Y1, STAIR_X1, STAIR_Y1, 6.2)
    _rail(d, [(PX(110), PY(PLATE_Y1)), (PX(170), PY(PLATE_Y1))], GOLD, 2.2)
    for (nx_, ny_) in ((110, 36.74), (170, 36.74), (110, STAIR_Y0), (110, STAIR_Y1), (STAIR_X1, STAIR_Y0), (STAIR_X1, STAIR_Y1), (110, PLATE_Y1), (170, PLATE_Y1)):
        _newel(d, PX(nx_), PY(ny_), 4.8)
    # tags
    tag(d, PX(196), PY(470), [('COMMUNAL WATERFRONT POOL · first floor +16.0 m', 'body_b', 9.6, GOLD),
                               ('on the south terrace at the shop-row south end, beside Pelagic Commons (Y 444–500)', 'body', 8.2, TXT),
                               ('upstairs right next to Nacre Heights and the Freeride Pier skatepark', 'body_b', 8.2, MINT),
                               ('pool X 120–148, Y 452–490 (28 × 38 m) · sun deck, loungers, palms · view west over the park', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=(166, 214, 240), padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(196), PY(470)), (PX(171), PY(470))], (166, 214, 240), 1.2)
    tag(d, PX(196), PY(556), [('GRAND STAIR HEAD · X 147.34–170, Y 583.84–600.64', 'body_b', 9.6, GOLD),
                              ('arrives at +16.0 m from the Nacre Heights walkway between the two tower rows', 'body', 8.2, TXT),
                              ('the stair well X 110–147.34 is open above the stair (no plate)', 'body_b', 8.2, MINT),
                              ('East Terrace around it: halo medallion r 11 m, 8 ring lamps, 3 benches, 4 palms, 2 future pavilion plots', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(30, 18, 48), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(196), PY(556)), (PX(171), PY(575))], GOLD, 1.2)
    tag(d, PX(196), PY(300), [('FIRST FLOOR +16.0 m · BEGINS AT X 110, EAST OF THE NACRE PROMENADE', 'body_b', 9.6, GOLD),
                              ('the v8 west balcony (X 46–70), the shops upstairs and the Nacre Plaza stair are gone (v9)', 'body', 8.2, TXT),
                              ('plate X 110–170, Y 36.74–612.09 · 60 × 575.35 m · 3.45 ha · on piles over the bay', 'body_b', 8.2, MINT),
                              ('east of X 170: open air for now (N39)', 'body_i', 7.8, (226, 196, 230))],
        anchor='lm', fill=(24, 16, 40), outline=GOLD, padx=6, pady=3, lead=1.7, radius=4, ow=1.0, shadow=True)
    line(d, [(PX(196), PY(300)), (PX(171), PY(300))], GOLD, 1.2)
    # open air note east of the plate
    xa, ya = PX(232), PY(56)
    txt(d, xa, ya, 'OPEN AIR · bottom floor below (y 0)', 'body_b', 10.6, (150, 140, 170), 'la', spacing=0.5)
    for i, ln in enumerate(['the bay below, north of the sand peninsula (X −80…380, Y 37–505)',
                            'Lido Beach and the Tidal Lido below at the west: the curling wave X −99…47, Y 300–480, with the Sunset Courts in its curl',
                            'Freeride Pier below at the south-west: X −292.1…54.8, Y 520–610.7 (reflected on the X axis)',
                            'Nacre Heights below: X 54–107.8, Y 518.3–612.4 · the East Extension ground slab X 107.34–170, Y 518.63–612.09 with the East Court and the Grand Stair',
                            'the Nacre Promenade below (X 54–110, Y 36.74–510) at grade y 0: open to the sky, no first-floor deck above it (v9)',
                            'no first-floor deck east of X 170 in this plan (N39)']):
        for s in wrap(d, '• ' + ln, 'body', 9.0, 555, spacing=0.1):
            txt(d, xa, ya + 18, s, 'body', 9.0, TXT, 'la')
            ya += 14
        ya += 2
    V8.plan_rulers(d, 664, 140, sb_x=210)


# =====================================================================
# right column panels
# =====================================================================
def draw_shops_panel(d, x, y):
    panel_title = V8.panel_title
    panel_title(d, x, y, 'THE EIGHT SHOPS · AT GRADE ON THE NACRE PROMENADE (y 0) · DOUBLED · SINGLE STOREY NOW · SOME MAY GET A SECOND STOREY LATER, DESIGNED ONE BY ONE')
    yy = y + 30
    for i, sh in enumerate(SHOPS):
        y0, y1 = SHOP_SPANS[i]
        col = sh['fill']
        two = sh['key'] in TWO_ROOM
        rect(d, x, yy, x + 900, yy + 128, fill=(36, 22, 54), outline=(70, 50, 86), width=1.0, r=6)
        rect(d, x + 10, yy + 10, x + 120, yy + 118, fill=col, outline=(28, 15, 46), width=1.2, r=5)
        tcol = V8.ink_on(col)
        circle(d, x + 30, yy + 30, 12, fill=(28, 15, 46), outline=GOLD, width=1.2)
        txt(d, x + 30, yy + 30, str(sh['n']), 'body_b', 11.0, GOLD, 'mm')
        txt(d, x + 65, yy + 68, '%d m' % int(y1 - y0), 'serif_b', 21, tcol, 'mm')
        txt(d, x + 65, yy + 86, 'front', 'body_i', 8.2, tcol, 'mm')
        txt(d, x + 65, yy + 98, '× 32 m deep', 'body_b', 8.0, tcol, 'mm')
        txt(d, x + 136, yy + 12, sh['name'], 'serif_b', 17, TXT, 'la', spacing=0.3)
        txt(d, x + 136, yy + 37, sh['kind'], 'body_b', 9.6, SUB, 'la')
        q = QUARTERS[sh['quarter']]
        txt(d, x + 136, yy + 53, '%s · ground floor y 0 · Y %d–%d m · %s' % (q['name'], y0, y1, ('front + rear room · single storey now' if two else 'one room · single storey now')), 'body_b', 9.2, GOLD, 'la')
        txt(d, x + 136, yy + 69, sh['short'], 'body_i', 9.0, TXT, 'la')
        txt(d, x + 136, yy + 85, 'sound: ' + sh['sound_short'], 'body', 8.8, SUB, 'la')
        w2 = int(y1 - y0) // 2
        rect(d, x + 136, yy + 100, x + 136 + w2 * 4, yy + 110, fill=(120, 90, 140), r=2)
        txt(d, x + 136 + w2 * 4 + 6, yy + 105, 'v2c %d m' % w2, 'body', 8.0, SUB, 'lm')
        rect(d, x + 136, yy + 112, x + 136 + (y1 - y0) * 4, yy + 122, fill=GOLD, r=2)
        txt(d, x + 136 + (y1 - y0) * 4 + 6, yy + 117, 'v3–v9 %d m ×2 · at grade' % int(y1 - y0), 'body_b', 8.0, TXT, 'lm')
        if sh['key'] == 'pelagic':
            txt(d, x + 640, yy + 69, 'the pool is on the terrace beside →', 'body_b', 8.4, (166, 214, 240), 'la')
        yy += 136
    return yy


def draw_levels_panel(d, x, y):
    V8.panel_title(d, x, y, 'LEVELS · ONE STACK · V9')
    yy = y + 34
    rows = [('+22.5 m', 'Lido Mile city east row roofs (unchanged) · west row +21.0 m', SUB),
            ('+16.0 m', 'FIRST FLOOR · begins at X 110, east of the promenade: east gallery, Lido Mile city, south terrace with the communal pool, Nacre East Terrace and stair head', GOLD),
            ('+16.0 m', 'Moon Basin Apartments roof (existing) · level with the first floor, at the south of the peninsula', (226, 180, 220)),
            ('+9.0 m', 'Barrel Shell roof · Barrel Bowl floor −2.8 m below the deck (v7)', SHELL_FILL),
            ('+8.8 m', 'Kelp House glasshouse for the alien botanics (v7)', MINT),
            ('+7.5 m', 'Tidegate shade fan at the promenade entry (v7)', SHELL_FILL),
            ('+6.0 m', 'the eight shops at grade · single-storey roofs now (X 70–102) · a second storey later? up to ~+10 m per shop (N36)', (247, 196, 217)),
            ('+4.6 m', 'V-ramp duo top in the Flow Yard (v7)', SHELL_FILL),
            ('+1.5 m', 'Flow Track rollers and banked berms · ≈ %d m loop (v7)' % V8.FLOW_LEN, (240, 232, 214)),
            ('+0.5 m', 'floating stage in the Tide Lagoon (r %d m)' % V8.STAGE_R, GOLD),
            ('+0.3 m', 'Tidal Lido deck: the curling wave, X −99…47, Y 300–480', MINT),
            ('0.0 m', 'BOTTOM FLOOR at grade: NACRE PROMENADE (boardwalk · eight shops · back lane, open to the sky) · forecourt · Nacre Heights & Angel City · East Extension ground & East Court · Freeride Pier · coast room · Sunset Courts', TXT),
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


def draw_measured_panel(d, x, y):
    V8.panel_title(d, x, y, 'MEASURED COORDINATES · REAL GAME DATA + V9 NUMBERS (metres)')
    secs = [('COAST ROOM · coast-geometry.js (X = x east, Y = z south)', [
        ('Coastal Alley (start)', 'x 0–3.4 · z 10.4–17.0'),
        ('East Pier · Sticky Ghosts Arcade', 'x 3.435–26 · z 10.375–17.045 (22.57 × 6.67 m)'),
        ('Eastern Pier decks · landing quay', 'x 26–53.39 · z 11.74–24.40'),
        ('Black Sand Cove shore', 'x 53.14–77 · z 5.293–36.738'),
        ('Coonglove & Glass shell', 'x 58–74 · z 13.71–33.71 (16.0 × 20.0 m)'),
        ('Doors · the Sig · Moon Pool', '(58, 19.21) · (66.9, 13.71) · (55.65, 25.85) · (68, 29.71) r 2.5'),
    ]), ('FREERIDE PIER + NACRE HEIGHTS · mobility/rooftop-course.js (park units × 0.42 m)', [
        ('Park bounds', 'x −108..108 · z −520..306 (90.72 × 346.92 m) · plan X −292.1…54.8, Y 520–610.7'),
        ('Moon Basin Apartments', 'x −134..−110 · z 174..292 · roof 15.96 m ≈ +16.0 m · plan X −0.6…49.0, Y 611.6–621.6'),
        ('Nacre Heights tile avenue', 'x −80..−48 · z 262..430 (13.44 × 70.56 m) · plan X 54–106.9, Y 585.5–599.0'),
        ('Nacre Heights gate · towers', 'x −97..−31 · z 309 (gate 6.3 m) · six towers z 312–432, 15.96–26.88 m · plan gate X 56.1'),
        ('Angel City build 1 (in the game)', 'play bay x ±111, z 304..431 · plan X 54–107.34, Y 518.74–611.98 · north balustrade z 431.25, side balustrades x ±111.25'),
    ]), ('V9 · THE PROMENADE AT GRADE, THE FIRST FLOOR AND THE EAST EXTENSION', [
        ('Nacre Promenade at grade', 'X 54–110 · Y 36.74–510 · boardwalk X 54–70 (16 m) · shops X 70–102 (32 m) · back lane X 102–110 (8 m) · y 0'),
        ('Forecourt (level)', 'X 54–107.76 · Y 510–518.32 · y 0 · no steps'),
        ('First-floor plate', 'X 110–170 · Y 36.74–612.085 · 60 × 575.35 m = 34,521 m² (3.45 ha) · +16.0 m · on piles over the bay'),
        ('East gallery · city · pool', 'gallery X 110–114 · city X 114–169, Y 36.74–381.94 (unchanged) · pool X 120–148, Y 452–490 · south terrace to Y 518.635'),
        ('Grand Stair', 'foot X 107.34 · head X 147.34 · width 16.8 m, Y 583.84–600.64 (axis Y 592.24) · park x −84..−44, z 431.0–526.2'),
        ('Grand Stair rise', '80 risers × 0.2 m = 16.0 m · tread 0.42 m · flights 30 / 25 / 25 risers · landings 3.2 m at +6.0 and +11.0 m · run 40.0 m'),
        ('Stair well · stair head', 'well X 110–147.34, Y 583.84–600.64 (open above the stair) · head X 147.34–170, Y 583.84–600.64 at +16.0 m'),
        ('East Extension ground', 'X 107.34–170 · Y 518.635–612.085 · 62.66 × 93.45 m = 5,855.6 m² · park x ±111.25, z 431.0–580.2 · y 0 on piles'),
        ('East Court future plots', '6 plots 17 × 26 m: X 112–129, 131.5–148.5, 151–168 · Y 521–547 and 551–577 · under the plate · Y 600.64–612.085 south gallery'),
        ('East Terrace (first floor)', 'X 110–170 · Y 518.635–612.085 · halo medallion r 11 m at (136, 546) · 8 ring lamps r 13 m · 2 future pavilion plots X 152–168, Y 523–546 and 550–573'),
    ])]
    yy = y + 32
    for head, rows in secs:
        txt(d, x, yy, head, 'body_b', 9.4, MINT, 'la', spacing=0.3)
        yy += 17
        for a, b in rows:
            txt(d, x, yy, a, 'body_b', 8.6, TXT, 'la')
            txt(d, x + 190, yy, b, 'body', 8.6, SUB, 'la')
            yy += 14.4
        yy += 8
    return yy


def draw_compare_panel(d, x, y):
    V8.panel_title(d, x, y, 'V8 → V9 AT A GLANCE')
    rows = [('Nacre Promenade', 'v8: promenade deck y 0 under the first-floor plate; the eight shops on the first floor (+16.0 m); back lane 8 m; stair in Nacre Plaza · v9: the whole promenade at grade y 0, open to the sky — boardwalk 16 m, eight shops at grade 32 m, back lane 8 m'),
            ('The eight shops', 'v8: on the first floor X 70–102, +16.0 → +22.0 m, four with 2 rooms + upstairs (+20.2 m) · v9: at grade X 70–102, single storey now (+6.0 m roofs); some may get a second storey later, designed one by one'),
            ('First-floor plate', 'v8: X 46–170, Y 36.74–510 (124 × 473.26 m = 58,684 m²) · v9: X 110–170, Y 36.74–612.085 (60 × 575.35 m = 34,521 m²) — begins at X 110, east of the promenade; no west balcony, no undercroft'),
            ('Stair', 'v8: in the Nacre Plaza lane, X 70–102, Y 260.64–267.36 · v9: the Grand Stair on the Nacre Heights walkway axis (Y 592.24): foot X 107.34 → head X 147.34 at +16.0 m; 16.8 m wide, 3 flights, 2 landings, 40.0 m run'),
            ('East of Angel City', 'new: East Extension ground slab X 107.34–170, Y 518.635–612.085 on piles over the bay (the side balustrades at x ±111.25 continue east); East Court with 6 future plots under the plate; East Terrace above with the halo medallion'),
            ('City · pool · terrace', 'Lido Mile city X 114–169, Y 36.74–381.94 unchanged · communal pool X 120–148, Y 452–490 unchanged · south terrace now X 110–170, Y 381.94–518.635'),
            ('Stays as v8', 'curling Tidal Lido · Flow Track · Boost Run · Tide Lagoon · Xenoflora · shell pavilions · Sunset Courts · Lido Beach · reflected Freeride Pier · Nacre Heights & Angel City build 1 · Moon Basin Apartments · Cove Bridge · observation deck')]
    yy = y + 32
    for a, b in rows:
        txt(d, x, yy, a, 'body_b', 9.4, GOLD, 'la')
        for ln in wrap(d, b, 'body', 9.3, 650, spacing=0.1):
            txt(d, x + 250, yy, ln, 'body', 9.3, TXT, 'la')
            yy += 14.2
        yy += 4
    return yy

# =====================================================================
# VERTICAL VIEW · panel 3: sections A-A' (Y 330) and C-C' (walkway Y 592.24)
# =====================================================================
def draw_vertical_panel(d):
    x0, x1 = 60, 60 + PLAN_W
    top = P3_TOP
    rect(d, x0, top, x1, top + P3_H, fill=(20, 14, 36), outline=(122, 94, 138), width=1.8)

    # ---------- Section A-A': west -> east at Y 330 ----------
    SXA, XA0 = 9.2, -116.0
    datA = top + 470.0
    SV = 17.0
    ax = lambda x: x0 + 22 + (x - XA0) * SXA
    ay = lambda h: datA - h * SV
    for h in (-4, 0, 4, 8, 12, 16, 20, 24):
        col = GOLD if h == 16 else ((170, 156, 190) if h == 0 else (64, 48, 84))
        dashed(d, [(ax(XA0), ay(h)), (ax(193), ay(h))], col, 1.3 if h == 16 else 0.9, dash=14, gap=10, alpha=220 if h == 16 else 160)
        txt(d, ax(XA0) - 8, ay(h) - 1, (('+%d' % h) if h else '0') if h >= 0 else ('−%d' % -h), 'body_b', 8.4, col if h in (0, 16) else SUB, 'rm')
    txt(d, ax(XA0) - 8, ay(24) - 18, 'm', 'body_b', 8.4, SUB, 'rm')
    txt(d, x0 + 22, top + 20, 'SECTION A–A′ · WEST → EAST AT Y 330 m · THROUGH THE LIDO NORTH ARM, THE NACRE PROMENADE AT GRADE (BOARDWALK 16 m · EIGHT SHOPS 32 m AT GRADE · BACK LANE 8 m) AND THE FIRST FLOOR +16.0 m STARTING AT X 110', 'body_b', 10.2, GOLD, 'la', spacing=0.3)
    txt(d, x0 + 22, top + 40, 'along the cut 9.2 px = 1 m · heights 17 px = 1 m (×1.85) · X −116…193 m · cut down to −4 m · section C–C′ below at the same scale', 'body_i', 8.4, SUB, 'la')

    def hrect(xa, xb, ha, hb, **kw):
        rect(d, ax(xa), ay(hb), ax(xb), ay(ha), **kw)

    SH = V8.shore_x(330.0)
    sandc = sand_at(330.0)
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
    poly(d, [(ax(px), ay(h)) for px, h in vr] + [(ax(-72), ay(0.3)), (ax(-92), ay(0.3))], fill=(190, 184, 180), outline=(60, 40, 60), width=1.1)
    line(d, [(ax(px), ay(h)) for px, h in vr], (250, 246, 240), 2.0)
    txt(d, ax(-82), ay(5.2), 'V-RAMP DUO · +4.6 m', 'body_b', 8.0, (250, 246, 240), 'mb')

    def bump(cx, w, h):
        pts = [(ax(cx - w / 2.0 + w * i / 12.0), ay(0.3 + h * math.sin(math.pi * i / 12.0))) for i in range(13)]
        poly(d, pts + [(ax(cx + w / 2.0), ay(0.3)), (ax(cx - w / 2.0), ay(0.3))], fill=CONC, outline=(60, 40, 60), width=1.0)

    for cx, w, h in ((-62, 9, 1.3), (-50, 10, 1.5), (-38, 9, 1.2)):
        bump(cx, w, h)
    txt(d, ax(-48), ay(2.5), 'FLOW TRACK · rollers +1.2–1.5 m', 'body_b', 7.6, (240, 232, 214), 'mb')
    # Kelp House glasshouse
    kp = V8.qcurve((-22, 0.3), (-11, 11.2), (5, 0.3), 22)
    poly(d, [(ax(px), ay(h)) for px, h in kp], fill=GLASS_FILL, outline=SHELL_FILL, width=2.2, alpha=235)
    for f in (0.3, 0.5, 0.7, 0.9):
        px = -22 + 27 * f
        hh = 0.3 + 8.5 * math.sin(math.pi * f)
        line(d, [(ax(px), ay(0.5)), (ax(px), ay(hh))], SHELL_FILL, 1.0, 190)
    line(d, [(ax(-22), ay(0.3)), (ax(5), ay(0.3))], SHELL_FILL, 2.2)
    txt(d, ax(-9), ay(9.4), 'KELP HOUSE · +8.8 m', 'body_b', 8.0, MINT, 'mb')
    # Barrel Shell + Barrel Bowl
    bp = V8.qcurve((7, 0.3), (17, 12.6), (27.5, 0.3), 24)
    poly(d, [(ax(px), ay(h)) for px, h in bp], fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=240)
    for f in (0.25, 0.45, 0.65, 0.82):
        px = 7 + 20.5 * f
        hh = 0.3 + 8.9 * math.sin(math.pi * f) + 0.15
        line(d, [(ax(px), ay(0.5)), (ax(px), ay(hh))], (170, 148, 152), 1.0, 200)
    bowl = [(11.5, 0.3), (12.6, -1.3), (15, -2.3), (17.5, -2.8), (20, -2.3), (22.4, -1.3), (23.5, 0.3)]
    poly(d, [(ax(px), ay(h)) for px, h in bowl] + [(ax(23.5), ay(0.3)), (ax(11.5), ay(0.3))], fill=(54, 122, 150), outline=(180, 230, 240), width=1.4)
    txt(d, ax(17.2), ay(9.5), 'BARREL SHELL · +9.0 m · Bowl −2.8 m', 'body_b', 8.0, GOLD, 'mb')
    # Tidegate fan
    tg = V8.qcurve((27.5, 0.3), (31, 10.2), (45, 7.2), 20)
    poly(d, [(ax(px), ay(h)) for px, h in tg] + [(ax(45), ay(0.3)), (ax(27.5), ay(0.3))], fill=SHELL_FILL, outline=(110, 90, 104), width=1.8, alpha=225)
    for f in (0.25, 0.5, 0.75):
        px = 27.5 + 17.5 * f
        line(d, [(ax(43.5), ay(0.4)), (ax(px), ay(6.6 - 3.2 * f))], (150, 128, 140), 1.0, 190)
    txt(d, ax(36.2), ay(8.2), 'TIDEGATE FAN · +7.5 m', 'body_b', 8.0, (240, 226, 206), 'mb')
    # entry steps X 46..54
    for i in range(4):
        hrect(46.0 + i * 2.0, 54.0, -0.45 + i * 0.19, -0.45 + (i + 1) * 0.19, fill=(214, 196, 210), outline=(60, 40, 60), width=0.6)
    # promenade at grade X 54..110
    hrect(54.0, 110.0, -0.8, 0.0, fill=PAVE, outline=(206, 180, 226), width=1.2)
    # eight shops at grade X 70..102, 0 -> +6.0 (single storey now); optional second storey dashed to +10.0
    hrect(70.0, 102.0, 0.0, 6.0, fill=(104, 76, 126), outline=(246, 231, 200), width=1.6)
    for i in range(6):
        wx = 72.0 + i * 5.0
        hrect(wx, wx + 3.4, 1.5, 3.7, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    hrect(70.0, 102.0, 5.4, 5.9, fill=(128, 96, 150))
    dashed(d, [(ax(70), ay(10.0)), (ax(102), ay(10.0))], (247, 196, 217), 1.3, dash=8, gap=6, alpha=220)
    for xx_ in (70.0, 102.0):
        dashed(d, [(ax(xx_), ay(6.0)), (ax(xx_), ay(10.0))], (247, 196, 217), 1.1, dash=6, gap=5, alpha=200)
    txt(d, ax(86), ay(10.7), 'SECOND STOREY LATER? PER SHOP (N36)', 'body_b', 7.4, (247, 196, 217), 'mb', spacing=0.2)
    txt(d, ax(86), ay(6.9), 'THE EIGHT SHOPS AT GRADE · y 0 → +6.0 m · SINGLE STOREY NOW', 'body_b', 8.4, (250, 236, 250), 'mb')
    txt(d, ax(54), ay(12.8), 'OPEN TO THE SKY · no first-floor plate above the promenade', 'body_b', 7.8, MINT, 'lb')
    txt(d, ax(54.5), ay(1.2), 'BOARDWALK · 16 m · y 0', 'body_b', 7.4, (240, 230, 250), 'lb')
    txt(d, ax(103), ay(1.2), 'BACK LANE · 8 m', 'body_b', 6.8, (236, 222, 214), 'lb')
    # first-floor plate X 110..170 on piles over the bay (begins at X 110)
    for xp in (110, 116, 128, 140, 152, 164, 170):
        rect(d, ax(xp) - 2.2, ay(16.0), ax(xp) + 2.2, ay(-3.6), fill=(128, 102, 156))
    hrect(110.0, 170.0, 15.2, 16.0, fill=(160, 132, 184), outline=GOLD, width=1.4)
    line(d, [(ax(110), ay(16.0)), (ax(110), ay(17.2))], GOLD, 1.6)
    line(d, [(ax(110), ay(17.2)), (ax(114), ay(17.2))], GOLD, 1.4)
    hrect(114.0, 140.0, 16.0, 21.0, fill=(84, 60, 108), outline=(246, 231, 200), width=1.6)
    hrect(140.0, 169.0, 16.0, 22.5, fill=(92, 66, 116), outline=(246, 231, 200), width=1.6)
    for i in range(4):
        wx = 117.0 + i * 5.6
        hrect(wx, wx + 3.6, 17.6, 20.2, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    for i in range(4):
        wx = 143.0 + i * 6.0
        hrect(wx, wx + 3.8, 17.6, 20.6, fill=(60, 96, 130), outline=(150, 212, 255), width=0.8)
    txt(d, ax(141.5), ay(23.4), 'LIDO MILE CITY · +16.0 m', 'body_b', 8.6, GOLD, 'mb')
    txt(d, ax(112.6), ay(16.0) + 30, 'EAST GALLERY · 4 m', 'body_b', 6.6, GOLD, 'mb')
    txt(d, ax(109.4), ay(17.4), 'FIRST FLOOR BEGINS AT X 110', 'body_b', 8.2, GOLD, 'rb', spacing=0.2)
    txt(d, ax(-108.0), ay(-1.3), 'OCEAN · −0.8 m', 'body_b', 8.0, (150, 200, 230), 'lb')
    txt(d, ax(50.0), ay(-1.6), 'sand −0.45 m', 'body_b', 7.4, (64, 42, 60), 'ma')
    txt(d, ax(176.0), ay(-1.3), 'THE BAY', 'body_b', 8.4, (150, 200, 230), 'lb')
    txt(d, x0 + 22, top + 572,
        'LEFT → RIGHT: ocean · Lido deck from X −94 (the curling wave) · V-ramp duo · Flow Track rollers · Kelp House glasshouse · Barrel Shell over the Barrel Bowl · Tidegate fan · entry steps · sand · '
        'NACRE PROMENADE AT GRADE y 0 (boardwalk 16 m · eight shops 32 m · back lane 8 m, open to the sky) · FIRST FLOOR +16.0 m begins at X 110: east gallery 4 m, Lido Mile city on piles over the bay · open air east of X 170.',
        'body', 8.6, SUB, 'la')

    # ---------- Section C-C': along the Nacre Heights walkway at Y 592.24 ----------
    topC = top + 650.0
    SYC, XC0 = 9.2, 52.0
    datC = topC + 520.0
    SVC = 17.0
    cx = lambda x: x0 + 22 + (x - XC0) * SYC
    cy = lambda h: datC - h * SVC
    txt(d, x0 + 22, topC, 'SECTION C–C′ · WEST → EAST ALONG THE NACRE HEIGHTS WALKWAY AT Y 592.24 m (the tile avenue between the two tower rows) · ANGEL CITY ARCH · BAY END X 107.34 · GRAND STAIR · STAIR HEAD +16.0 m · EAST COURT', 'body_b', 10.2, MINT, 'la', spacing=0.3)
    txt(d, x0 + 22, topC + 20, 'along the cut 9.2 px = 1 m · heights 17 px = 1 m (×1.85) · X 52…186 m · cut down to −4 m · the stair rises 16.0 m over a 40.0 m run in three flights', 'body_i', 8.4, SUB, 'la')
    for h in (-4, 0, 4, 8, 12, 16, 20, 24, 28):
        col = GOLD if h == 16 else ((170, 156, 190) if h == 0 else (64, 48, 84))
        dashed(d, [(cx(XC0), cy(h)), (cx(186), cy(h))], col, 1.3 if h == 16 else 0.9, dash=14, gap=10, alpha=220 if h == 16 else 160)
        txt(d, cx(XC0) - 8, cy(h) - 1, (('+%d' % h) if h else '0') if h >= 0 else ('−%d' % -h), 'body_b', 8.4, col if h in (0, 16) else SUB, 'rm')
    txt(d, cx(XC0) - 8, cy(28) - 18, 'm', 'body_b', 8.4, SUB, 'rm')

    def crect(xa, xb, ha, hb, **kw):
        rect(d, cx(xa), cy(hb), cx(xb), cy(ha), **kw)

    # bay and shore
    crect(52.0, 109.6, -3.2, -0.45, fill=sand_at(592.24))
    crect(109.6, 186.0, -3.2, -0.8, fill=BAY)
    line(d, [(cx(109.6), cy(-0.8)), (cx(186.0), cy(-0.8))], (150, 200, 230), 1.3, 210)
    # faded tower rows behind the cut
    for (nm, xa, xb, hgt) in (('Angelwing', 57.36, 70.8, 15.96), ('Moon Row', 75.84, 88.44, 21.0), ('Pearl Spire', 93.48, 106.08, 26.88),
                              ('Opal Arms', 58.2, 72.48, 19.32), ('Nacre Tower', 77.52, 90.96, 25.2), ('Tide Court', 96.0, 107.34, 22.68)):
        rect(d, cx(xa), cy(hgt), cx(xb), cy(0.0), fill=(224, 194, 220), outline=(247, 226, 240), width=1.0, alpha=44, r=2)
    txt(d, cx(57.2), cy(27.2), 'THE TWO TOWER ROWS BEHIND THE CUT · north: Angelwing 15.96 · Moon Row 21.00 · Pearl Spire 26.88 m · south: Opal Arms 19.32 · Nacre Tower 25.20 · Tide Court 22.68 m', 'body_i', 7.8, (226, 214, 236), 'lb', spacing=0.2)
    # Nacre Heights slab and the East Extension slab at y 0
    crect(52.0, CITY_END_X, -0.45, 0.0, fill=(150, 130, 170), outline=(206, 180, 226), width=1.0)
    crect(CITY_END_X, EXT_X1, -0.8, 0.0, fill=(150, 130, 170), outline=GOLD, width=1.2)
    for xp in (112.0, 124.0, 136.0, 148.0, 160.0, 170.0):
        rect(d, cx(xp) - 1.8, cy(0.0), cx(xp) + 1.8, cy(-3.2), fill=(22, 54, 76))
    # Angel City arch cut (marquee band X 106.3-107.0, halo bar at +28.0)
    rect(d, cx(106.25), cy(20.5), cx(107.05), cy(12.75), fill=(226, 196, 222), outline=GOLD, width=1.2, alpha=235)
    line(d, [(cx(106.65), cy(20.5)), (cx(106.65), cy(21.4))], GOLD, 1.4)
    rect(d, cx(106.65 - 4.9), cy(28.15), cx(106.65 + 4.9), cy(27.85), fill=(255, 236, 190), outline=GOLD, width=1.0)
    txt(d, cx(108.2), cy(21.6), 'ANGEL CITY arch · X 106.65', 'body_b', 6.8, GOLD, 'lb')
    txt(d, cx(108.2), cy(23.8), 'marquee 12.75–20.5 m · halo +28.0 m', 'body', 6.6, GOLD, 'lb')
    # Grand Stair profile
    prof = [(CITY_END_X, 0.0), (ST_F1[1], 6.0), (ST_L1[1], 6.0), (ST_F2[0], 6.0), (ST_F2[1], 11.0), (ST_L2[1], 11.0), (ST_F3[1], 16.0)]
    poly(d, [(cx(x), cy(h)) for x, h in prof] + [(cx(ST_F3[1]), cy(0.0)), (cx(CITY_END_X), cy(0.0))], fill=(196, 174, 212), outline=(60, 40, 64), width=1.6, alpha=235)
    line(d, [(cx(x), cy(h)) for x, h in prof], GOLD, 2.4)
    # handrail 0.9 m above the steps
    rail = [(CITY_END_X, 0.9), (ST_F1[1], 6.9), (ST_L1[1], 6.9), (ST_F2[0], 6.9), (ST_F2[1], 11.9), (ST_L2[1], 11.9), (ST_F3[1], 16.9)]
    line(d, [(cx(x), cy(h)) for x, h in rail], (255, 236, 190), 1.4, 230)
    for xp in (CITY_END_X, ST_F1[1], ST_F2[0], ST_F3[1]):
        hh = 0.0 if xp == CITY_END_X else (6.0 if xp in (ST_F1[1], ST_F2[0]) else 16.0)
        line(d, [(cx(xp), cy(hh)), (cx(xp), cy(hh + 0.9))], (255, 236, 190), 1.2, 230)
    txt(d, cx(113.6), cy(5.2), 'flight 1 · 30 risers → +6.0 m', 'body_b', 7.0, (247, 226, 180), 'mb')
    txt(d, cx(121.54), cy(8.1), 'landing +6.0 m', 'body_b', 7.0, (247, 226, 180), 'mb')
    txt(d, cx(128.39), cy(10.8), 'flight 2 · 25 risers → +11.0 m', 'body_b', 7.0, (247, 226, 180), 'mb')
    txt(d, cx(135.24), cy(13.2), 'landing +11.0 m', 'body_b', 7.0, (247, 226, 180), 'mb')
    txt(d, cx(142.09), cy(15.7), 'flight 3 · 25 risers → +16.0 m', 'body_b', 7.0, (247, 226, 180), 'mb')
    txt(d, cx(122.5), cy(3.0), 'GRAND STAIR', 'body_b', 8.4, (44, 24, 52), 'mm', spacing=0.5)
    txt(d, cx(122.5), cy(1.2), '16.8 m wide · 80 risers × 0.2 m', 'body', 6.8, (44, 24, 52), 'mm')
    # stair well (no plate above the stair, X 110..147.34) and the stair head plate X 147.34..170
    dashed(d, [(cx(110.0), cy(16.0)), (cx(STAIR_X1), cy(16.0))], GOLD, 1.1, dash=6, gap=5, alpha=160)
    dashed(d, [(cx(110.0), cy(15.2)), (cx(STAIR_X1), cy(15.2))], GOLD, 1.1, dash=6, gap=5, alpha=160)
    line(d, [(cx(110.0), cy(15.2)), (cx(110.0), cy(17.6))], GOLD, 1.3)
    txt(d, cx(127.5), cy(17.4), 'STAIR WELL · X 110–147.34 · NO PLATE ABOVE THE STAIR', 'body_b', 7.4, GOLD, 'mb', spacing=0.2)
    crect(STAIR_X1, 170.0, 15.2, 16.0, fill=(160, 132, 184), outline=GOLD, width=1.4)
    for xp in (STAIR_X1, 158.5, 170.0):
        rect(d, cx(xp) - 2.2, cy(16.0), cx(xp) + 2.2, cy(0.0), fill=(128, 102, 156))
    line(d, [(cx(170.0), cy(16.0)), (cx(170.0), cy(17.2))], GOLD, 1.6)
    txt(d, cx(158.6), cy(20.2), 'STAIR HEAD & EAST TERRACE · +16.0 m', 'body_b', 7.8, GOLD, 'mb', spacing=0.2)
    txt(d, cx(158.6), cy(2.0), 'EAST COURT · y 0', 'body_b', 7.4, (240, 226, 250), 'lb', spacing=0.3)
    txt(d, cx(158.6), cy(0.5), 'under the plate, on the East Extension slab', 'body', 6.6, (214, 196, 228), 'lb')
    txt(d, cx(70.0), cy(-1.5), 'NACRE HEIGHTS WALKWAY · y 0 · the tile avenue between the two tower rows', 'body_b', 7.4, (64, 42, 60), 'mm')
    txt(d, cx(107.8), cy(-1.2), 'bay end X 107.34 → stair foot', 'body_b', 7.0, GOLD, 'lb')
    txt(d, cx(178.0), cy(-1.3), 'THE BAY', 'body_b', 8.0, (150, 200, 230), 'lb')
    txt(d, cx(174.5), cy(24.5), 'open air', 'body_i', 7.8, (150, 140, 170), 'mm')
    txt(d, x0 + 22, topC + 624,
        'LEFT → RIGHT: the Nacre Heights tile walkway at grade (y 0) between the two tower rows · the ANGEL CITY arch at X 106.65 (marquee 12.75–20.5 m · halo +28.0 m) · bay end X 107.34 · GRAND STAIR foot X 107.34: 30 risers to +6.0 m, landing, 25 risers to +11.0 m, landing, '
        '25 risers to +16.0 m at X 147.34 · no plate above the stair (well X 110–147.34) · STAIR HEAD and EAST TERRACE at +16.0 m to X 170 · EAST COURT at y 0 under the plate on the East Extension slab (X 107.34–170) · the bay −0.8 m · open air east of X 170.',
        'body', 8.6, SUB, 'la')


def draw_height_panel(d, x, y):
    V8.panel_title(d, x, y, 'HEIGHTS IN THE VERTICAL VIEW (metres above the promenade deck, y 0)')
    rows = [('+22.5', 'Lido Mile city roofs (east row; west row +21.0 m)', SUB),
            ('+16.0', 'FIRST FLOOR · begins at X 110: east gallery, Lido Mile city, south terrace with the communal pool, Nacre East Terrace and stair head', GOLD),
            ('+9.0', 'Barrel Shell roof · Barrel Bowl floor −2.8 m below the deck', SHELL_FILL),
            ('+8.8', 'Kelp House glasshouse (X −22…5, Y 303–333)', MINT),
            ('+7.5', 'Tidegate shade fan at the promenade entry (X 26…45, Y 320–339)', SHELL_FILL),
            ('+6.0', 'the eight shops at grade · single-storey roofs now · a second storey later? up to ~+10 m (dashed)', (247, 196, 217)),
            ('+4.6', 'V-ramp duo top (Flow Yard, X −92…−72, Y 336–348)', SHELL_FILL),
            ('+1.5', 'Flow Track rollers and banked berms (≈ %d m loop)' % V8.FLOW_LEN, (240, 232, 214)),
            ('+0.5', 'floating stage in the Tide Lagoon (r %d m at −55, 446)' % V8.STAGE_R, GOLD),
            ('+0.3', 'Tidal Lido deck — the curling wave, X −99…47, Y 300–480', LIDO_LT),
            ('0.0', 'promenade deck at grade (y 0) · boardwalk · shops · back lane · forecourt · Nacre Heights · East Court · bottom floor', MINT),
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
# EAST EXTENSION ZOOM · panel 4: ground (y 0) and first floor (+16.0 m)
# =====================================================================
Z_X0, Z_X1, Z_Y0, Z_Y1, ZS = 92.0, 186.0, 504.0, 626.0, 12.0
Z_W = int((Z_X1 - Z_X0) * ZS)
Z_H = int((Z_Y1 - Z_Y0) * ZS)
Z_SHORE = [(Z_X0, 612.085), (Z_X0, 626.0), (99.5, 626.0), (106.5, 622.5), (110.3, 615.5), (111.2, 608.0), (110.4, 600.5), (CITY_END_X, 597.0), (CITY_END_X, 612.085)]


def _zaxes(ox, oy):
    return (lambda x: ox + (x - Z_X0) * ZS), (lambda y: oy + (y - Z_Y0) * ZS)


def _zrail(d, fx, fy, pts, w=3.2):
    pp = [(fx(x), fy(y)) for x, y in pts]
    line(d, pp, (54, 36, 70), w + 1.8)
    line(d, pp, GOLD, w)
    line(d, pp, (255, 240, 204), max(0.7, w - 2.0))


def _zticks(d, fx, fy, x0, y0, x1, y1, step=2.6, half=0.40):
    L = math.hypot(x1 - x0, y1 - y0) or 1.0
    n = int(L // step)
    nx, ny = -(y1 - y0) / L, (x1 - x0) / L
    for i in range(1, n + 1):
        t = i * step / L
        if t > 1.0:
            break
        xx, yy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        line(d, [(fx(xx - nx * half), fy(yy - ny * half)), (fx(xx + nx * half), fy(yy + ny * half))], GOLD, 1.7)


def _znewel(d, fx, fy, x, y, r=7.0):
    circle(d, fx(x), fy(y), r + 1.6, fill=(40, 26, 56))
    circle(d, fx(x), fy(y), r, fill=(255, 236, 190), outline=GOLD, width=1.4)
    circle(d, fx(x) - 1.6, fy(y) - 1.9, r * 0.36, fill=(255, 255, 255), alpha=220)


def _zstair(d, fx, fy, below=False, with_labels=True):
    """Grand Stair in plan for the zoom (foot X 107.34 -> head X 147.34)."""
    x0, x1, y0, y1 = STAIR_X0, STAIR_X1, STAIR_Y0, STAIR_Y1
    if not below:
        rect(d, fx(x0) + 4, fy(y0) + 5, fx(x1) + 4, fy(y1) + 5, fill=(0, 0, 0), alpha=80, r=3)
        rect(d, fx(x0), fy(y0), fx(x1), fy(y1), fill=(214, 190, 220), outline=(56, 36, 52), width=2.0, r=3)
    for (fa, fb, ha, hb) in (ST_F1, ST_F2, ST_F3):
        shade = (228, 208, 232) if ha < 6 else ((214, 190, 224) if ha < 11 else (200, 176, 216))
        if below:
            rect(d, fx(fa), fy(y0 + 1.3), fx(fb), fy(y1 - 1.3), fill=(150, 124, 174), alpha=130)
            col = (232, 214, 236)
            a = 110
        else:
            rect(d, fx(fa), fy(y0 + 1.3), fx(fb), fy(y1 - 1.3), fill=shade)
            col = (104, 78, 116)
            a = 190
        xx = fa + 2.1
        while xx < fb - 0.1:
            line(d, [(fx(xx), fy(y0 + 1.5)), (fx(xx), fy(y1 - 1.5))], col, 1.1 if not below else 0.8, a)
            xx += 2.1
    for (la, lb, h) in (ST_L1, ST_L2):
        if below:
            rect(d, fx(la), fy(y0 + 1.3), fx(lb), fy(y1 - 1.3), fill=(232, 214, 190), alpha=150)
        else:
            rect(d, fx(la), fy(y0 + 1.3), fx(lb), fy(y1 - 1.3), fill=(242, 226, 204), outline=(120, 90, 100), width=1.0)
    if below:
        return
    _zrail(d, fx, fy, [(x0, y0), (x1, y0)], 2.8)
    _zrail(d, fx, fy, [(x0, y1), (x1, y1)], 2.8)
    _zrail(d, fx, fy, [(x0, y0), (x0, y1)], 3.2)
    _znewel(d, fx, fy, x0, y0, 6.5)
    _znewel(d, fx, fy, x0, y1, 6.5)
    if not with_labels:
        return
    rect(d, fx(108.7), fy(584.2), fx(146.0), fy(587.0), fill=(30, 18, 48), alpha=238, r=4)
    txt(d, fx(127.35), fy(585.6), 'GRAND STAIR · 16.8 m wide · 80 risers × 0.2 m = 16.0 m · run 40.0 m', 'body_b', 7.6, GOLD, 'mm', spacing=0.2)
    txt(d, fx((ST_F1[0] + ST_F1[1]) / 2), fy(591.2), 'FLIGHT 1 · 30 risers → +6.0 m', 'body_b', 7.6, (44, 24, 52), 'mm')
    txt(d, fx((ST_L1[0] + ST_L1[1]) / 2), fy(592.24), '+6.0', 'body_b', 8.2, (44, 24, 52), 'mm')
    txt(d, fx((ST_F2[0] + ST_F2[1]) / 2), fy(591.2), 'FLIGHT 2 · 25 risers → +11.0 m', 'body_b', 7.6, (44, 24, 52), 'mm')
    txt(d, fx((ST_L2[0] + ST_L2[1]) / 2), fy(592.24), '+11.0', 'body_b', 8.2, (44, 24, 52), 'mm')
    txt(d, fx((ST_F3[0] + ST_F3[1]) / 2), fy(591.2), 'FLIGHT 3 · 25 risers → +16.0 m', 'body_b', 7.6, (44, 24, 52), 'mm')
    txt(d, fx((x0 + x1) / 2), fy(596.9), 'tread 0.42 m · landings 3.2 m at +6.0 and +11.0 m', 'body_i', 7.0, (56, 32, 64), 'mm')


def draw_zoom_ground(d, ox, oy):
    fx, fy = _zaxes(ox, oy)
    rect(d, ox, oy, ox + Z_W, oy + Z_H, fill=BAY, outline=(122, 94, 138), width=1.8)
    for i in range(10):
        yy = Z_Y0 + 5 + i * 12
        dashed(d, [(fx(Z_X0 + 1), fy(yy)), (fx(Z_X1 - 1), fy(yy))], BAY_L, 1.0, dash=18, gap=16, alpha=110)
    # peninsula sand at the south-west corner
    sandc = sand_at(604.0)
    poly(d, [(fx(x), fy(y)) for x, y in Z_SHORE], fill=sandc, outline=(242, 232, 244), width=1.6)
    line(d, [(fx(110.4), fy(600.5)), (fx(CITY_END_X), fy(597.0))], (250, 246, 250), 1.4, 200)
    # Angel City slab (east part in view)
    rect(d, fx(Z_X0), fy(EXT_Y0), fx(CITY_END_X), fy(EXT_Y1), fill=NH_BG, outline=(170, 140, 190), width=1.6)
    for (x0, x1, y0, y1, nm, hh) in ((93.48, 106.08, 572.08, 583.0, 'PEARL SPIRE', '+26.88 m'), (96.0, 107.34, 601.48, 612.085, 'TIDE COURT', '+22.68 m')):
        rect(d, fx(x0), fy(y0), fx(x1), fy(y1), fill=(226, 196, 222), outline=(28, 15, 46), width=1.4, r=4)
        rect(d, fx(x0) + 3, fy(y0) + 3, fx(x1) - 3, fy(y1) - 3, outline=(170, 120, 176), width=0.9)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) - 4, nm, 'body_b', 7.8, (28, 15, 46), 'mm', spacing=0.4)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) + 5, hh, 'body', 7.4, (60, 30, 60), 'mm')
    # tile avenue checker X 92..106.92, Y 585.52..598.96
    step = 2.1
    yy = AV_Y0
    while yy < AV_Y1 - 0.05:
        xx = 91.8
        while xx < AV_X1 - 0.05:
            ci = int(round((yy - AV_Y0) / step)) + int(round((xx - AV_X0) / step))
            rect(d, fx(max(xx, Z_X0)), fy(yy), fx(min(xx + step, AV_X1)), fy(min(yy + step, AV_Y1)), fill=CHECK_A if ci % 2 == 0 else CHECK_B)
            xx += step
        yy += step
    rect(d, fx(Z_X0), fy(AV_Y0), fx(AV_X1), fy(AV_Y1), outline=(28, 15, 46), width=1.2)
    txt(d, fx(98.6), fy(592.24), 'TILE AVENUE · 13.44 m', 'body_b', 7.4, (28, 15, 46), 'mm', spacing=0.3)
    # ANGEL CITY arch line and pylons
    dashed(d, [(fx(106.65), fy(584.57)), (fx(106.65), fy(600.0))], GOLD, 2.4, dash=8, gap=5, alpha=235)
    for py_ in (584.57, 600.0):
        circle(d, fx(106.65), fy(py_), 1.25 * ZS, fill=GOLD, outline=(28, 15, 46), width=1.4)
    txt(d, fx(104.8), fy(584.15), 'ANGEL CITY arch · X 106.65', 'body_b', 6.8, GOLD, 'rm')
    # ---------------- East Extension slab (ground y 0) ----------------
    rect(d, fx(EXT_X0) + 4, fy(EXT_Y0) + 5, fx(EXT_X1) + 4, fy(EXT_Y1) + 5, fill=(0, 0, 0), alpha=80, r=3)
    rect(d, fx(EXT_X0), fy(EXT_Y0), fx(EXT_X1), fy(EXT_Y1), fill=(88, 62, 112), outline=GOLD, width=2.2, r=3)
    xx = 120.0
    while xx < EXT_X1 - 1:
        line(d, [(fx(xx), fy(EXT_Y0 + 1)), (fx(xx), fy(EXT_Y1 - 1))], (120, 92, 140), 0.9, 150)
        xx += 12.0
    yy = 530.0
    while yy < EXT_Y1 - 1:
        line(d, [(fx(EXT_X0 + 1), fy(yy)), (fx(EXT_X1 - 1), fy(yy))], (120, 92, 140), 0.9, 150)
        yy += 12.0
    # side balustrades continued from Angel City (x +/-111.25) and the end balustrade X 170
    for yb in (EXT_Y0, EXT_Y1):
        _zrail(d, fx, fy, [(Z_X0, yb), (EXT_X1, yb)], 3.4)
        _zticks(d, fx, fy, CITY_END_X, yb, EXT_X1, yb, 2.6)
    _zrail(d, fx, fy, [(EXT_X1, EXT_Y0), (EXT_X1, EXT_Y1)], 3.4)
    _zticks(d, fx, fy, EXT_X1, EXT_Y0, EXT_X1, EXT_Y1, 2.6)
    # 6 future plots in the East Court
    for i, (x0, x1, y0, y1) in enumerate(COURT_PLOTS):
        rect(d, fx(x0), fy(y0), fx(x1), fy(y1), fill=(98, 72, 128), alpha=165, outline=(237, 200, 120), width=1.4, r=5)
        dashed(d, [(fx(x0 + 1.2), fy(y0 + 1.2)), (fx(x1 - 1.2), fy(y0 + 1.2)), (fx(x1 - 1.2), fy(y1 - 1.2)), (fx(x0 + 1.2), fy(y1 - 1.2)), (fx(x0 + 1.2), fy(y0 + 1.2))], (247, 214, 150), 1.0, dash=8, gap=5, alpha=200)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) - 4, 'FUTURE PLOT %d' % (i + 1), 'body_b', 8.8, (247, 226, 180), 'mm', spacing=0.4)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) + 7, '%d × %d m · design later' % (int(x1 - x0), int(y1 - y0)), 'body', 7.6, (236, 220, 240), 'mm')
    # columns under the plate (X 110, 140, 170), over the plots so they stay visible
    for cx_ in (110.0, 140.0, 170.0):
        for cy_ in (523.0, 537.0, 551.0, 565.0, 579.0, 606.36):
            rect(d, fx(cx_) - 6, fy(cy_) - 6, fx(cx_) + 6, fy(cy_) + 6, fill=(226, 206, 240), outline=(60, 40, 74), width=1.1, r=2)
    rect(d, fx(111.2), fy(547.5), fx(168.8), fy(550.5), fill=(26, 15, 46), alpha=236, r=4)
    txt(d, fx(140.0), fy(549.0), 'EAST COURT · y 0 · under the first-floor plate (+16.0 m) · 6 future plots, design later', 'body_b', 7.8, GOLD, 'mm', spacing=0.2)
    # stair head zone at ground + south gallery
    txt(d, fx(158.6), fy(588.4), 'UNDER THE STAIR HEAD', 'body_b', 7.4, (236, 222, 244), 'mm', spacing=0.3)
    txt(d, fx(158.6), fy(593.8), 'East Court floor · y 0', 'body', 7.0, (214, 196, 226), 'mm')
    rect(d, fx(111.2), fy(602.6), fx(168.8), fy(606.6), fill=(26, 15, 46), alpha=210, r=4)
    txt(d, fx(140.0), fy(604.6), 'SOUTH GALLERY · Y 600.64–612.09 · 11.5 m', 'body_b', 7.4, (236, 222, 244), 'mm', spacing=0.2)
    # the stair
    _zstair(d, fx, fy)
    txt(d, fx(127.4), fy(580.7), 'STEPS BEGIN ON THE WALKWAY · FOOT X 107.34 · EAST OF THE ARCH · 16.8 m WIDE', 'body_b', 7.6, GOLD, 'mm', spacing=0.2)
    # labels
    txt(d, fx(159.5), fy(511.2), 'EAST EXTENSION · ground y 0 · X 107.34–170 · Y 518.63–612.09', 'body_b', 8.0, GOLD, 'mm', spacing=0.3)
    txt(d, fx(98.0), fy(509.0), 'THE BAY', 'body_b', 8.4, (150, 200, 230), 'mm', spacing=0.6)
    txt(d, fx(98.6), fy(584.2), 'NACRE HEIGHTS', 'body_b', 7.6, (238, 214, 236), 'mm', spacing=0.5)
    txt(d, fx(178.0), fy(528.0), 'ocean →', 'body_i', 7.4, (150, 200, 230), 'mm')
    txt(d, fx(178.0), fy(538.0), 'east of X 170:', 'body_b', 7.4, (200, 186, 214), 'mm')
    txt(d, fx(178.0), fy(546.0), 'open water /', 'body', 7.0, (200, 186, 214), 'mm')
    txt(d, fx(178.0), fy(553.0), 'next extension later', 'body', 7.0, (200, 186, 214), 'mm')
    txt(d, fx(158.6), fy(618.0), 'peninsula shore', 'body_i', 7.0, (56, 36, 48), 'mm')


def draw_zoom_first(d, ox, oy):
    fx, fy = _zaxes(ox, oy)
    rect(d, ox, oy, ox + Z_W, oy + Z_H, fill=AIR, outline=(122, 94, 138), width=1.8)
    # ghost of the ground floor below
    poly(d, [(fx(x), fy(y)) for x, y in Z_SHORE], fill=(96, 78, 100), alpha=110)
    rect(d, fx(Z_X0), fy(EXT_Y0), fx(CITY_END_X), fy(EXT_Y1), fill=(84, 70, 104), alpha=130, outline=(150, 130, 170), width=1.2)
    rect(d, fx(EXT_X0), fy(EXT_Y0), fx(EXT_X1), fy(EXT_Y1), fill=(70, 50, 96), alpha=140, outline=(150, 130, 170), width=1.2)
    rect(d, fx(92.0), fy(AV_Y0), fx(AV_X1), fy(AV_Y1), fill=(140, 126, 160), alpha=90)
    for (x0, x1, y0, y1) in COURT_PLOTS:
        rect(d, fx(x0), fy(y0), fx(x1), fy(y1), outline=(190, 160, 190), width=1.0, alpha=110)
    rect(d, fx(STAIR_X0), fy(STAIR_Y0), fx(STAIR_X1), fy(STAIR_Y1), fill=(120, 100, 150), alpha=80)
    gcol = (146, 134, 166)
    txt(d, fx(157.0), fy(559.0), 'BELOW: EAST COURT & GRAND STAIR (y 0)', 'body_b', 8.0, gcol, 'mm', spacing=0.5)
    txt(d, fx(99.5), fy(553.0), 'BELOW: ANGEL CITY', 'body_b', 8.0, gcol, 'mm', spacing=0.5)
    txt(d, fx(99.0), fy(509.0), 'BELOW: THE BAY', 'body_b', 8.0, gcol, 'mm', spacing=0.5)
    txt(d, fx(178.0), fy(559.0), 'open air', 'body_b', 8.0, gcol, 'mm', spacing=0.5)
    # first-floor plate: X 110..170, from above Y 504 (continues north) to Y 612.085
    rect(d, fx(110.0) + 5, fy(504.0) + 6, fx(170.0) + 5, fy(612.085) + 6, fill=(0, 0, 0), alpha=85, r=4)
    rect(d, fx(110.0), fy(504.0), fx(170.0), fy(612.085), fill=PAVE, outline=(206, 180, 226), width=2.2, r=4)
    # south gallery
    rect(d, fx(110.0), fy(600.64), fx(170.0), fy(612.085), fill=(98, 70, 122))
    txt(d, fx(140.0), fy(606.4), 'SOUTH GALLERY · 11.5 m', 'body_b', 7.6, (236, 222, 244), 'mm', spacing=0.4)
    # East Terrace north of the stair well
    rect(d, fx(110.0), fy(EXT_Y0), fx(170.0), fy(583.84), fill=(102, 74, 128), outline=(214, 170, 230), width=1.2)
    # halo medallion r 11 at (136, 546)
    cx_, cy_ = TERRACE_C
    circle(d, fx(cx_), fy(cy_), TERRACE_MED_R * ZS, fill=(52, 36, 92), outline=(214, 170, 230), width=1.6)
    circle(d, fx(cx_), fy(cy_), 7.0 * ZS, fill=(72, 52, 118), outline=(150, 120, 196), width=1.2)
    for k in range(16):
        a = k * math.pi / 8.0
        r0 = 7.3
        r1 = 10.6 if k % 2 == 0 else 9.4
        line(d, [(fx(cx_ + r0 * math.cos(a)), fy(cy_ + r0 * math.sin(a))), (fx(cx_ + r1 * math.cos(a)), fy(cy_ + r1 * math.sin(a)))], GOLD if k % 2 == 0 else (150, 214, 240), 3.0)
    circle(d, fx(cx_), fy(cy_), 10.4 * ZS, fill=None, outline=GOLD, width=2.0)
    circle(d, fx(cx_), fy(cy_), 2.6 * ZS, fill=(247, 196, 217), outline=GOLD, width=1.6)
    circle(d, fx(cx_), fy(cy_), 1.2 * ZS, fill=(255, 236, 190))
    # 8 ring lamps r 13
    for (lx, ly) in terrace_lamps():
        circle(d, fx(lx), fy(ly), 7.5, fill=(30, 18, 48))
        circle(d, fx(lx), fy(ly), 5.8, fill=GOLD, outline=(28, 15, 46), width=1.1)
        circle(d, fx(lx) - 1.4, fy(ly) - 1.6, 2.2, fill=(255, 250, 230))
    # benches
    for (bx_, by_) in TERRACE_BENCHES:
        rect(d, fx(bx_ - 1.6), fy(by_ - 0.4), fx(bx_ + 1.6), fy(by_ + 0.4), fill=(247, 196, 217), outline=(28, 15, 46), width=1.2, r=3)
        line(d, [(fx(bx_ - 1.6), fy(by_)), (fx(bx_ + 1.6), fy(by_))], GOLD, 1.3)
    # palms
    for (px_, py_) in TERRACE_PALMS:
        circle(d, fx(px_), fy(py_), 2.2 * ZS, fill=(92, 140, 110), outline=(28, 60, 50), width=1.1)
        circle(d, fx(px_) - 5, fy(py_) - 5, 4.0, fill=(180, 226, 170))
    # 2 future pavilion plots
    for i, (x0, x1, y0, y1) in enumerate(PAVILION_PLOTS):
        rect(d, fx(x0), fy(y0), fx(x1), fy(y1), fill=(84, 60, 108), alpha=175, outline=(237, 200, 120), width=1.5, r=5)
        dashed(d, [(fx(x0 + 1.2), fy(y0 + 1.2)), (fx(x1 - 1.2), fy(y0 + 1.2)), (fx(x1 - 1.2), fy(y1 - 1.2)), (fx(x0 + 1.2), fy(y1 - 1.2)), (fx(x0 + 1.2), fy(y0 + 1.2))], (247, 214, 150), 1.0, dash=8, gap=5, alpha=200)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) - 4, 'FUTURE PAVILION %d' % (i + 1), 'body_b', 8.6, (247, 226, 180), 'mm', spacing=0.3)
        txt(d, fx((x0 + x1) / 2), fy((y0 + y1) / 2) + 7, '%d × %d m · design later' % (int(x1 - x0), int(y1 - y0)), 'body', 7.4, (236, 220, 240), 'mm')
    # stair well (open above the Grand Stair) and stair head
    xa, xb, ya, yb = 110.0, STAIR_X1, STAIR_Y0, STAIR_Y1
    rect(d, fx(xa), fy(ya), fx(xb), fy(yb), fill=(20, 14, 36), outline=(247, 214, 150), width=2.0, r=3)
    _zstair(d, fx, fy, below=True, with_labels=False)
    rect(d, fx(112.4), fy(591.2), fx(145.2), fy(594.2), fill=(30, 18, 48), alpha=238, r=4)
    txt(d, fx(128.8), fy(592.7), 'STAIR WELL · OPEN ABOVE THE GRAND STAIR · y 0 → +16.0 m', 'body_b', 7.8, GOLD, 'mm', spacing=0.2)
    line(d, [(fx(112.8), fy(587.4)), (fx(118.4), fy(587.4))], GOLD, 2.0)
    poly(d, [(fx(111.6), fy(587.4)), (fx(113.6), fy(586.2)), (fx(113.6), fy(588.6))], fill=GOLD)
    txt(d, fx(119.6), fy(587.4), 'DOWN TO THE WALKWAY', 'body_b', 7.2, (236, 222, 244), 'lm')
    txt(d, fx(121.54), fy(597.3), '+6.0 m', 'body_b', 7.4, GOLD, 'mm')
    txt(d, fx(135.24), fy(597.3), '+11.0 m', 'body_b', 7.4, GOLD, 'mm')
    rect(d, fx(STAIR_X1), fy(ya), fx(170.0), fy(yb), fill=(128, 96, 150), outline=GOLD, width=1.8, r=4)
    txt(d, fx(158.6), fy(589.8), 'STAIR HEAD', 'body_b', 10.4, TXT, 'mm', spacing=0.5)
    txt(d, fx(158.6), fy(594.4), '+16.0 m · X 147.34–170', 'body', 7.8, (236, 222, 244), 'mm')
    # balustrades: west edge X 110 (north of the well and south of it), east edge X 170, south edge, well edges
    _zrail(d, fx, fy, [(110.0, 504.0), (110.0, STAIR_Y0)], 3.6)
    _zticks(d, fx, fy, 110.0, 504.0, 110.0, STAIR_Y0, 6.2)
    _zrail(d, fx, fy, [(110.0, STAIR_Y1), (110.0, 612.085)], 3.6)
    _zticks(d, fx, fy, 110.0, STAIR_Y1, 110.0, 612.085, 6.2)
    _zrail(d, fx, fy, [(170.0, 504.0), (170.0, 612.085)], 3.6)
    _zticks(d, fx, fy, 170.0, 504.0, 170.0, 612.085, 6.2)
    _zrail(d, fx, fy, [(110.0, 612.085), (170.0, 612.085)], 3.2)
    _zticks(d, fx, fy, 110.0, 612.085, 170.0, 612.085, 6.2)
    _zrail(d, fx, fy, [(110.0, STAIR_Y0), (STAIR_X1, STAIR_Y0)], 3.4)
    _zrail(d, fx, fy, [(110.0, STAIR_Y1), (STAIR_X1, STAIR_Y1)], 3.4)
    for (nx_, ny_) in ((110.0, STAIR_Y0), (110.0, STAIR_Y1), (STAIR_X1, STAIR_Y0), (STAIR_X1, STAIR_Y1), (110.0, 612.085), (170.0, 612.085)):
        _znewel(d, fx, fy, nx_, ny_, 7.0)
    # labels
    txt(d, fx(140.0), fy(507.4), 'FIRST FLOOR +16.0 m · BEGINS AT X 110 (west balustrade) · continues north to the south terrace & pool ↑', 'body_b', 8.2, GOLD, 'mm', spacing=0.2)
    txt(d, fx(136.0), fy(524.6), 'EAST TERRACE · +16.0 m', 'serif_b', 12.4, (250, 236, 250), 'mm', spacing=0.6)
    txt(d, fx(136.0), fy(531.4), 'halo medallion r 11 m · 8 ring lamps r 13 m · 3 benches · 4 palms', 'body_i', 7.6, (226, 214, 236), 'mm')
    txt(d, fx(111.9), fy(566.2), 'WEST RAIL · X 110', 'body_b', 6.6, (247, 226, 180), 'lm', spacing=0.3)
    txt(d, fx(175.0), fy(548.0), 'EAST EDGE X 170', 'body_b', 7.4, GOLD, 'mm', spacing=0.3)
    txt(d, fx(175.0), fy(557.0), 'balustrade now ·', 'body', 6.8, (214, 196, 226), 'mm')
    txt(d, fx(175.0), fy(564.0), 'future extension later', 'body', 6.8, (214, 196, 226), 'mm')
    txt(d, fx(176.0), fy(522.0), 'east of X 170:', 'body_b', 7.4, (200, 186, 214), 'mm')
    txt(d, fx(176.0), fy(529.0), 'open air', 'body', 7.0, (200, 186, 214), 'mm')


def draw_east_panel(d):
    x0, x1 = 60, 60 + PLAN_W
    top = P4_TOP
    rect(d, x0, top, x1, top + P4_H, fill=(20, 14, 36), outline=(122, 94, 138), width=1.8)
    txt(d, x0 + 22, top + 18, 'EAST EXTENSION · BUILDING EAST OF ANGEL CITY · GROUND FLOOR (y 0) AND FIRST FLOOR (+16.0 m) · X 92…186 m, Y 504…626 m · 12 px = 1 m', 'serif_b', 17.0, TXT, 'la', spacing=0.5)
    txt(d, x0 + 22, top + 44, 'left: ground floor y 0 — the bay end at z 431 (X 107.34), the Grand Stair on the walkway axis, the East Court with 6 future plots · right: first floor +16.0 m — stair well, stair head, Nacre East Terrace, future pavilions · north up', 'body', 8.6, SUB, 'la')
    zt = top + 104.0
    lox, rox = 84.0, 84.0 + Z_W + 72.0
    draw_zoom_ground(d, lox, zt)
    draw_zoom_first(d, rox, zt)
    txt(d, lox, zt + Z_H + 10, 'EAST EXTENSION · GROUND FLOOR y 0 · the bay ends at z 431 (X 107.34); the side balustrades at x ±111.25 (plan Y 518.635 and 612.085) continue east to X 170; the Grand Stair begins on the Nacre Heights walkway between the two tower rows, foot X 107.34, head X 147.34.', 'body', 8.6, SUB, 'la')
    txt(d, lox, zt + Z_H + 24, 'East Court: columns on the X 110 / 140 / 170 lines, 6 future plots (17 × 26 m) to design one by one later, south gallery Y 600.64–612.09. Park units: x ±111.25, z 431.0–580.2.', 'body', 8.6, SUB, 'la')
    txt(d, rox, zt + Z_H + 10, 'FIRST FLOOR +16.0 m · plate X 110–170, Y 36.74–612.085 (begins at X 110, east of the promenade) · stair well X 110–147.34, Y 583.84–600.64 is open above the stair · stair head X 147.34–170 at +16.0 m.', 'body', 8.6, SUB, 'la')
    txt(d, rox, zt + Z_H + 24, 'Nacre East Terrace: halo medallion r 11 m at (136, 546), 8 ring lamps r 13 m, 3 benches, 4 palms, 2 future pavilion plots (16 × 23 m) at X 152–168 · south gallery Y 600.64–612.085 · balustrades on X 110, X 170 and the well.', 'body', 8.6, SUB, 'la')


def draw_east_legend(d, x, y):
    V8.panel_title(d, x, y, 'LEGEND · EAST EXTENSION ZOOM', 430)
    yy = y + 30
    items = [(GOLD, 'gold double line', 'balustrade (posts every 6.2 m, 2.6 m on the extension)'),
             ((247, 214, 150), 'dashed gold box', 'future plot / pavilion — design later, one by one'),
             ((214, 190, 232), 'pearl square', 'column under the first-floor plate'),
             ((255, 236, 190), 'pearl globe', 'newel post at the stair and balustrade corners'),
             ((247, 196, 217), 'dashed pink line', 'optional second storey later (section A–A′ only)'),
             ((150, 214, 240), 'cyan ray', 'halo medallion ray (16 rays, gold and cyan)'),
             (MINT, 'mint dashed line', 'section C–C′ along the walkway (Y 592.24)')]
    for col, a, b in items:
        rect(d, x, yy + 1, x + 18, yy + 11, fill=col, outline=(28, 15, 46), width=0.8, r=2)
        txt(d, x + 28, yy, a, 'body_b', 8.8, TXT, 'la')
        for ln in wrap(d, b, 'body', 8.6, 280, spacing=0.1):
            txt(d, x + 128, yy, ln, 'body', 8.6, SUB, 'la')
            yy += 12.4
        yy += 6
    yy += 8
    V8.panel_title(d, x, yy, 'V9 IN ONE BREATH', 430)
    yy += 28
    for ln in ['The Nacre Promenade stays at grade (y 0), level with Freeride Pier, Nacre Heights and the beach: boardwalk 16 m, eight shops at grade 32 m, back lane 8 m, open to the sky.',
               'The +16.0 m first floor begins east of the promenade at X 110: east gallery, Lido Mile city (unchanged), south terrace + pool, Nacre East Terrace.',
               'The steps begin on the Nacre Heights walkway between the two rows of buildings: the Grand Stair foot X 107.34 → head X 147.34, 16.8 m wide, 3 flights, 2 landings, +16.0 m.',
               'Building east of Angel City: bay end X 107.34, side balustrades x ±111.25 continued to X 170; East Court with 6 future plots under the plate; East Terrace above.',
               'Nothing is built in v9: build 1 (Angel City) is in the game and stays as it is.']:
        for s in wrap(d, '• ' + ln, 'body', 8.8, 430, spacing=0.1):
            txt(d, x, yy, s, 'body', 8.8, TXT, 'la')
            yy += 13.0
        yy += 4
    yy += 12
    V8.panel_title(d, x, yy, 'QUESTIONS N36–N40 FOR THE BUILDER', 430)
    yy += 28
    for ln in ['N36. Nacre Promenade at grade (y 0), the eight shops single storey now at X 70–102, a second storey later shop by shop?',
               'N37. First-floor plate X 110–170, Y 36.74–612.085: begin the first floor at X 110, right behind the back lane?',
               'N38. Grand Stair: 16.8 m wide, foot X 107.34 on the walkway axis, 80 risers × 0.2 m, 40.0 m run, landings +6.0 and +11.0 m, head X 147.34?',
               'N39. East Extension ground X 107.34–170, Y 518.635–612.085: is X 170 the right east end for now?',
               'N40. East Court: 6 future plots 17 × 26 m, or keep the court open? East Terrace: 2 future pavilion plots?']:
        for s in wrap(d, '• ' + ln, 'body', 8.8, 430, spacing=0.1):
            txt(d, x, yy, s, 'body', 8.8, TXT, 'la')
            yy += 13.0
        yy += 4
    return yy

# =====================================================================
# build
# =====================================================================
def build():
    canvas = Image.new('RGBA', (W * SS, H * SS), BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d)
    draw_change_block(d)

    # ---------- plan 1: bottom floor (y 0) ----------
    set_panel(P1_TOP)
    txt(d, 60, P1_TOP - 28, 'BOTTOM FLOOR · y 0 · NACRE PROMENADE AT GRADE · EIGHT SHOPS AT GRADE · EAST EXTENSION GROUND & GRAND STAIR · north up · frame X −340…380 m, Y 0–664 m · 4 px = 1 m', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_bottom_plan(d)
    txt(d, 60, P1_TOP + PLAN_H + 12, 'BOTTOM FLOOR · the Nacre Promenade stays at grade (y 0): boardwalk 16 m, eight shops at grade 32 m, back lane 8 m, open to the sky · the forecourt to Nacre Heights is level · the park is reflected on the X axis on the west peninsula · building east of Angel City: East Extension ground slab + Grand Stair from the walkway', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yn = V8.draw_notes_panel(d, XR, P1_TOP + 24, 'BOTTOM FLOOR y 0 · WHAT CHANGED IN V9 · WHAT STAYS · QUESTIONS N36–N40', [
        (MINT, 'THE NACRE PROMENADE AT GRADE (y 0, N36)', [
            'The whole promenade is level with Freeride Pier, Nacre Heights and the beach: X 54–110, Y 36.74–510 (56 × 473.26 m, 2.65 ha). Boardwalk X 54–70 (16 m, wood boards) · eight shops X 70–102 (32 m) at ground level · back lane X 102–110 (8 m). Open to the sky: no first-floor plate, no undercroft, no west balcony above it.',
            'The v8 first-floor plate X 46–170 is cut back to X 110–170. The v8 west balcony (X 46–70), the shops upstairs, the Nacre Plaza stair and the upper back lane are gone.',
            'The eight doubled shops stand at grade with the same Y spans, colours and quarters as v8 (44–500; 4 with front + rear room: Ritual, Unfinished, Molting, Pelagic). Each is single storey now (+6.0 m roofs); some may get a second storey later, designed one shop at a time — shops 1–4, 7 and 8 are good candidates (N36).',
            'Nacre Plaza lane stays wide (X 54–72, Y 256–272) with no stair in it. The forecourt X 54–107.76, Y 510–518.32 is level with Nacre Heights: no steps.',
        ]),
        (GOLD, 'THE GRAND STAIR · BEGINS ON THE NACRE HEIGHTS WALKWAY (N38)', [
            'Foot at X 107.34 (the bay end, park z 431, just east of the ANGEL CITY arch at X 106.65), centred on the walkway axis Y 592.24 (park x −64) between the two tower rows · 16.8 m wide, Y 583.84–600.64 (park x −84..−44) · head at X 147.34, +16.0 m · 40.0 m run.',
            '80 risers × 0.2 m = 16.0 m · tread 0.42 m · flights of 30 / 25 / 25 risers · landings 3.2 m at X 119.94–123.14 (+6.0 m) and X 133.64–136.84 (+11.0 m) · side balustrades on both edges, newel posts at the foot.',
            'The stair well X 110–147.34, Y 583.84–600.64 is open in the first-floor plate; the stair head X 147.34–170 lands on the Nacre East Terrace at +16.0 m.',
        ]),
        ((247, 196, 217), 'THE EAST EXTENSION · BUILDING EAST OF ANGEL CITY (N39, N40)', [
            'The bay ends at z 431 → X 107.34 (CITY_END_X, Angel City build 1); the side balustrades at x ±111.25 → Y 518.635 and 612.085 continue east along the new slab to X 170; a straight end balustrade closes it at X 170 for now.',
            'Ground slab X 107.34–170, Y 518.635–612.085 (62.66 × 93.45 m, 5,855.6 m²) at y 0 on piles over the bay · park units x ±111.25, z 431.0–580.2. East Court under the plate: columns on the X 110 / 140 / 170 lines, 6 future plots 17 × 26 m (X 112–129, 131.5–148.5, 151–168; Y 521–547 and 551–577) to design later, and the south gallery Y 600.64–612.085 (11.5 m).',
        ]),
        ((166, 214, 250), 'WHAT STAYS AS V8 · MEASURED PIECES NOT MOVED', [
            'Tidal Lido curling wave, Flow Track, V-ramp duo, Barrel Bowl, Kelp House, Barrel Shell, Tidegate fan, Tide Lagoon, Xenoflora beds and patches, Sunset Courts, Lido Beach, palapas, bonfire rings, observation deck · reflected Freeride Pier · Nacre Heights & Angel City build 1 · Moon Basin Apartments · Lido Mile city X 114–169, Y 36.74–381.94 · communal pool X 120–148, Y 452–490 · Cove Bridge · the park stays open above +16.0 m (N34) · the skybridge stays deferred (N35).',
        ]),
        ((243, 200, 107), 'QUESTIONS N36–N40 FOR THE BUILDER', [
            'N36. Is the promenade at grade right, with the eight shops single storey now at X 70–102 and a second storey added later shop by shop?',
            'N37. First-floor plate X 110–170, Y 36.74–612.085 (60 × 575.35 m): does the first floor begin at X 110, right behind the back lane?',
            'N38. Grand Stair: 16.8 m wide, foot X 107.34 on the walkway axis Y 592.24, 80 risers × 0.2 m, 40.0 m run, landings at +6.0 and +11.0 m, head X 147.34 — right size and place?',
            'N39. East Extension ground X 107.34–170, Y 518.635–612.085: is X 170 the right east end for now (end balustrade ready for the next extension)?',
            'N40. East Court under the plate: 6 future plots 17 × 26 m, or keep the court open? East Terrace: 2 future pavilion plots at X 152–168, or more open terrace?',
        ]),
    ])
    V8.draw_palette_panel(d, XR, yn + 26)

    # ---------- plan 2: first floor (+16.0 m) ----------
    set_panel(P2_TOP)
    txt(d, 60, P2_TOP - 28, 'FIRST FLOOR · y +16.0 m · BEGINS AT X 110, EAST OF THE NACRE PROMENADE · EAST GALLERY · LIDO MILE CITY · SOUTH TERRACE + POOL · NACRE EAST TERRACE + GRAND STAIR HEAD · north up · 4 px = 1 m', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_top_plan(d)
    txt(d, 60, P2_TOP + PLAN_H + 12, 'FIRST FLOOR · plate X 110–170, Y 36.74–612.085 (60 × 575.35 m, 3.45 ha) on piles over the bay · east gallery 4 m · Lido Mile city (unchanged) · south terrace with the communal pool · Nacre East Terrace with the stair head and the halo medallion · open air east of X 170', 'body_b', 9.6, (200, 186, 214), 'la', spacing=0.3)
    yy = draw_shops_panel(d, XR, P2_TOP + 24)
    yy = draw_measured_panel(d, XR, yy + 30)
    yy = draw_compare_panel(d, XR, yy + 30)
    V8.draw_notes_panel(d, XR, yy + 30, 'FIRST FLOOR +16.0 m · WHAT IS HERE · QUESTIONS', [
        (GOLD, 'THE PLATE AND ITS PARTS (N37)', [
            'Plate X 110–170, Y 36.74–612.085: 60 m wide, 575.35 m long, 34,521 m² (3.45 ha), at +16.0 m on piles over the bay. Columns on the X 110 / 140 / 170 lines and the Y 44…604 lines.',
            'East gallery X 110–114 (4 m): a promenade deck along the city with a rail over the bay and a view west over the Nacre Promenade at grade.',
            'Lido Mile city X 114–169, Y 36.74–381.94 (55 × 345.2 m): version 1 layout, unchanged from v8.',
            'South terrace X 110–170, Y 381.94–518.635: the communal waterfront pool X 120–148, Y 452–490 (28 × 38 m), sun deck, loungers, 4 palms; looks south to Nacre Heights and west over the Freeride Pier park.',
            'Nacre East Terrace X 110–170, Y 518.635–612.085: the Grand Stair well X 110–147.34, Y 583.84–600.64 (open above the stair), the stair head X 147.34–170 at +16.0 m, a halo medallion r 11 m at (136, 546) with 16 rays, 8 ring lamps r 13 m, 3 benches, 4 palms, 2 future pavilion plots X 152–168 (Y 523–546 and 550–573), south gallery Y 600.64–612.085.',
            'Open air east of X 170. The Nacre Promenade below (X 54–110) stays open to the sky; panel 2 shows it faint as the ground floor below.',
        ]),
        ((247, 196, 217), 'QUESTIONS FOR THIS FLOOR', [
            'N37. Does the first floor begin at X 110 (right behind the back lane)? N39. Is X 170 the right east end for now? N40. East Court 6 plots and East Terrace 2 pavilion plots — or keep them open?',
            'Still open from v8: N34 (park stays open above +16.0 m — assumed kept), N35 (skybridge — still deferred).',
        ]),
    ])

    # ---------- panel 3: vertical view ----------
    txt(d, 60, P3_TOP - 28, 'VERTICAL VIEW · SECTION A–A′ (WEST → EAST AT Y 330 m) AND SECTION C–C′ (ALONG THE WALKWAY AT Y 592.24 m) · PROMENADE AT GRADE · FIRST FLOOR AT X 110 · GRAND STAIR · heights exaggerated ×1.85', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_vertical_panel(d)
    yh = draw_height_panel(d, XR, P3_TOP + 24)
    V8.draw_notes_panel(d, XR, yh + 30, 'THE VERTICAL VIEW · SECTIONS A–A′ AND C–C′ · QUESTIONS', [
        (GOLD, 'SECTION A–A′ · WEST → EAST AT Y 330 m (through the Lido north arm, the promenade and the city)', [
            'Ocean −0.8 m → Lido deck +0.3 m from X −94 (the curling wave) → V-ramp duo +4.6 m → Flow Track rollers +1.2–1.5 m → Kelp House glasshouse +8.8 m → Barrel Shell +9.0 m over the Barrel Bowl −2.8 m → Tidegate fan +7.5 m → entry steps → sand −0.45 m.',
            'NACRE PROMENADE AT GRADE: boardwalk X 54–70 at y 0 · eight shops X 70–102, y 0 → +6.0 m (single storey now; dashed pink: an optional second storey up to ~+10 m, designed shop by shop, N36) · back lane X 102–110 at y 0 · open to the sky from X 54 to X 110.',
            'FIRST FLOOR +16.0 m begins at X 110: east gallery X 110–114 · Lido Mile city X 114–169 (west row +21.0 m, east row +22.5 m) on piles over the bay · open air east of X 170.',
        ]),
        (MINT, 'SECTION C–C′ · WEST → EAST ALONG THE NACRE HEIGHTS WALKWAY AT Y 592.24 m', [
            'The tile walkway at grade (y 0) between the two tower rows (north: Angelwing 15.96, Moon Row 21.00, Pearl Spire 26.88 m · south: Opal Arms 19.32, Nacre Tower 25.20, Tide Court 22.68 m, all behind the cut) → the ANGEL CITY arch at X 106.65 (marquee 12.75–20.5 m, halo bar +28.0 m) → bay end X 107.34.',
            'GRAND STAIR: foot X 107.34 → flight 1 (30 risers) → +6.0 m at X 119.94 · landing 3.2 m → flight 2 (25 risers) → +11.0 m at X 133.64 · landing 3.2 m → flight 3 (25 risers) → +16.0 m at X 147.34. Handrail 0.9 m above the steps; 16.8 m wide with balustrades on both edges.',
            'No plate above the stair (well X 110–147.34) · STAIR HEAD and EAST TERRACE at +16.0 m, X 147.34–170 · EAST COURT at y 0 under the plate on the East Extension slab (X 107.34–170, piles to the bay bed) · the bay −0.8 m · open air east of X 170.',
        ]),
        ((247, 196, 217), 'QUESTIONS', [
            'N38. Grand Stair: 16.8 m wide (between the tower rows the walkway is 13.44 m, the stair overlaps the tower edges by 1.68 m each side) · 80 risers × 0.2 m · tread 0.42 m · landings at +6.0 and +11.0 m · 40.0 m run — comfortable, or change the flights or the width?',
            'N36. Second storeys later: 6 shops now, or all 8? N39 / N40. East Extension end, East Court plots and East Terrace pavilions?',
        ]),
    ])

    # ---------- panel 4: East Extension zoom ----------
    txt(d, 60, P4_TOP - 28, 'EAST EXTENSION ZOOM · BUILDING EAST OF ANGEL CITY · GROUND FLOOR (y 0) AND FIRST FLOOR (+16.0 m) · X 92…186 m, Y 504…626 m · 12 px = 1 m · the bay ends at z 431 (X 107.34), side balustrades x ±111.25 go on to X 170 · Grand Stair from the walkway', 'body_b', 10.4, GOLD, 'la', spacing=0.4)
    draw_east_panel(d)
    draw_east_legend(d, 60 + Z_W + 84 + Z_W + 72 + 28, P4_TOP + 104)

    # footer
    line(d, [(60, FOOT_Y), (3890, FOOT_Y)], (86, 62, 58), 1.2)
    txt(d, 60, FOOT_Y + 20,
        'NACRE PROMENADE · VERSION 9 · THE PROMENADE AT GRADE · FIRST FLOOR +16.0 m BEGINNING AT X 110 · GRAND STAIR FROM THE NACRE HEIGHTS WALKWAY · EAST EXTENSION EAST OF ANGEL CITY · 27 DEC 2026 · PLAN ONLY — no game code, data, test or earlier map changed · '
        'version 1 (docs/lido-mile-map.png), the v2 plans, v3a/v3b, v4, v5, v6, v7 and v8 stay for comparison · measured pieces use the real game coordinates',
        'body', 10.0, (154, 134, 174), 'lm', spacing=0.2)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(OUTDIR, 'lido-mile-map-v9.png')
    img.save(out, 'PNG', optimize=True)
    return out


def main(argv=None):
    out = build()
    print('wrote %s (%d x %d): version 9' % (os.path.relpath(out, os.getcwd()), W, H))


if __name__ == '__main__':
    main()
