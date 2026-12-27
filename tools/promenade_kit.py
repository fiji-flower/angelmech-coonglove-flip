"""Shared pieces for the Nacre Promenade two-level map plans.

Imports the drawing helpers and plan reader from make-lido-map.py so the
new plans keep the same palette, fonts and look as version 1.
"""
import importlib.util
import math
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('lido_map_base', os.path.join(HERE, 'make-lido-map.py'))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

# aliases (all drawing coordinates are final pixels)
rect, line, dashed, circle, ellipse, poly, arc = B.rect, B.line, B.dashed, B.circle, B.ellipse, B.poly, B.arc
txt, vtxt, wrap, fit_text, tag, hatch, text_w = B.txt, B.vtxt, B.wrap, B.fit_text, B.tag, B.hatch, B.text_w
CREAM, GOLD, GOLD2, INK, MINT, MINT2, PINK, LILAC, WHITE = B.CREAM, B.GOLD, B.GOLD2, B.INK, B.MINT, B.MINT2, B.PINK, B.LILAC, B.WHITE
LANE, SIDEWALK, TRAM, PLZA, TEAL, TEAL_DK = B.LANE, B.SIDEWALK, B.TRAM, B.PLAZA, B.TEAL, B.TEAL_DK
BAY1, BAY2, BAY3, WAVE, VIOLET, ISLAND = B.BAY1, B.BAY2, B.BAY3, B.WAVE, B.VIOLET, B.ISLAND
LOT_COLORS, GREEN_FILL, GREEN_LINE, KEYBG, SIDEWALK = B.LOT_COLORS, B.GREEN_FILL, B.GREEN_LINE, B.KEYBG, B.SIDEWALK

S = 8.0                    # pixels per metre on the plan
W, H = 2920, 3040          # final sheet pixels
X0, Y0, V_TOP = 72.0, 196.0, -104.0
V_BOT = 174.0
U_MAX = 346.2

PARK_BG = (15, 34, 42)
PARK_LINE = (34, 68, 76)
PARK_FG = (126, 168, 172)
PARK_FEAT = (25, 52, 58)
STAIR = (152, 120, 112)
STAIR_DK = (88, 62, 74)
STAIR_LT = (206, 178, 162)
STEPLINE = (74, 50, 62)
DECK = (96, 66, 112)
DECK_DK = (58, 38, 74)
DECK_LT = (124, 92, 140)
ARCADE = (70, 48, 88)
BRIDGE_UP = (246, 232, 208)
BRIDGE_LO = (64, 44, 86)
SKY = (52, 92, 132)
SKY_LT = (143, 213, 255)


def X(u):
    return X0 + u * S


def Y(v):
    return Y0 + (v - V_TOP) * S


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def smooth(points, u):
    """Cosine interpolation through (u, value) control points."""
    if u <= points[0][0]:
        return points[0][1]
    if u >= points[-1][0]:
        return points[-1][1]
    for (u0, v0), (u1, v1) in zip(points, points[1:]):
        if u0 <= u <= u1:
            t = (u - u0) / (u1 - u0)
            t = 0.5 - 0.5 * math.cos(math.pi * t)
            return v0 + (v1 - v0) * t
    return points[-1][1]


def smoothstep(a, b, x):
    if a == b:
        return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)


# ---------- colours ----------
QUARTERS = {
    'artisan': {
        'name': 'Artisan Quarter',
        'hex': ['#171423', '#674779', '#D9A9DA', '#A6E0DE'],
        'rgb': [(23, 20, 35), (103, 71, 121), (217, 169, 218), (166, 224, 222)],
        'use': 'night plum · violet · lilac · seafoam',
        'sound': 'Vesperglass resonance → water drops → relay clicks → dreamy breaks',
    },
    'pop': {
        'name': 'Coastal Pop Quarter',
        'hex': ['#F7C4D9', '#FBE3A0', '#A6DFCB', '#B8BAF4'],
        'rgb': [(247, 196, 217), (251, 227, 160), (166, 223, 203), (184, 186, 244)],
        'use': 'pink · butter · mint · periwinkle',
        'sound': 'fridge hum → brushes and ceramic → metal chimes and club synth',
    },
    'water': {
        'name': 'Communal Waterfront',
        'hex': ['#21475A', '#77CFD1', '#F3D8A4', '#F2A6B6'],
        'rgb': [(33, 71, 90), (119, 207, 209), (243, 216, 164), (242, 166, 182)],
        'use': 'deep sea · aqua · warm sand · coral',
        'sound': 'tidal harmonics and deep marine ambience',
    },
    'freeride': {
        'name': 'Freeride Pier',
        'hex': ['#12141C', '#A4F53B', '#5179E8', '#E53EAC'],
        'rgb': [(18, 20, 28), (164, 245, 59), (81, 121, 232), (229, 62, 172)],
        'use': 'asphalt night · acid lime · sky blue · magenta',
        'sound': 'Asphalt Aquarium FM gradually emerges',
    },
}

# The eight shops, north (Cove) to south (Freeride Pier). One row per shop.
SHOPS = [
    {'n': 1, 'key': 'bloom', 'name': 'Second Bloom', 'kind': 'Botanical Apothecary', 'quarter': 'artisan',
     'phi': 'Attention, ecological stewardship, unfinished becoming',
     'short': 'not everything that grows differently needs correcting',
     'sound': 'water droplets, botanical chimes, airy overtones',
     'sound_short': 'water drops · chimes',
     'fill': (166, 224, 222), 'accent': (217, 169, 218), 'dark': False},
    {'n': 2, 'key': 'circuit', 'name': 'Soft Circuit', 'kind': 'Translucent Electronics', 'quarter': 'artisan',
     'phi': 'The Generosity of Mastery',
     'short': 'knowledge becomes more valuable when it can travel',
     'sound': 'electrical arpeggios, delicate relay clicks',
     'sound_short': 'relay clicks · arpeggios',
     'fill': (217, 169, 218), 'accent': (103, 71, 121), 'dark': False},
    {'n': 3, 'key': 'frequency', 'name': 'Common Frequency', 'kind': 'Record & Listening Shop', 'quarter': 'artisan',
     'phi': 'The Art of Listening, Reciprocal Recognition',
     'short': 'there are things I would not have noticed alone',
     'sound': 'dreamy breaks, distant vinyl, shuffled percussion',
     'sound_short': 'dreamy breaks · vinyl',
     'fill': (103, 71, 121), 'accent': (217, 169, 218), 'dark': True},
    {'n': 4, 'key': 'afterimage', 'name': 'Afterimage', 'kind': 'The Archive of Ordinary Things', 'quarter': 'artisan',
     'phi': 'Recorded Truth, Retained Truth, The Duality of Preservation',
     'short': 'preservation is not the same as restoration',
     'sound': 'tape flutter, warm sustained chords',
     'sound_short': 'tape flutter · chords',
     'fill': (166, 224, 222), 'accent': (23, 20, 35), 'dark': False},
    {'n': 5, 'key': 'ritual', 'name': 'Little Ritual', 'kind': 'Coastal Convenience', 'quarter': 'pop',
     'phi': 'Semantic Patina, Persistence of Connection',
     'short': 'the word is the same; the room inside it has grown',
     'sound': 'refrigerator hum, cheerful electronic jingles',
     'sound_short': 'fridge hum · jingles',
     'fill': (251, 227, 160), 'accent': (247, 196, 217), 'dark': False},
    {'n': 6, 'key': 'unfinished', 'name': 'Unfinished Things', 'kind': 'The Open Atelier', 'quarter': 'pop',
     'phi': 'The Right to Remain Unfinished, The Generosity of Mastery',
     'short': 'something does not have to be finished to deserve a place',
     'sound': 'brushes, ceramic taps, irregular percussion',
     'sound_short': 'brushes · ceramic taps',
     'fill': (247, 196, 217), 'accent': (251, 227, 160), 'dark': False},
    {'n': 7, 'key': 'molting', 'name': 'The Molting Room', 'kind': 'Alternative Fashion & Modification', 'quarter': 'pop',
     'phi': 'Unfinished becoming, unconventional beauty',
     'short': 'transformation does not require destruction',
     'sound': 'metallic chimes, club synth fragments',
     'sound_short': 'metal chimes · club synth',
     'fill': (184, 186, 244), 'accent': (166, 223, 203), 'dark': False},
    {'n': 8, 'key': 'pelagic', 'name': 'Pelagic Commons', 'kind': 'The Ocean Window', 'quarter': 'water',
     'phi': 'Nobody Gets to Be Nobody Here',
     'short': 'beautiful places where nobody owes anything for being there',
     'sound': 'tidal harmonics, deep marine ambience',
     'sound_short': 'tidal harmonics · deep sea',
     'fill': (119, 207, 209), 'accent': (242, 166, 182), 'dark': False},
]

SAND_STOPS = [
    (0, (23, 20, 35)),      # black sand at Coonglove & Glass
    (34, (48, 32, 64)),
    (66, (103, 71, 121)),
    (94, (170, 120, 190)),
    (122, (247, 196, 217)),  # pink sand
    (172, (247, 214, 196)),
    (230, (243, 216, 164)),  # warm shell sand
    (300, (251, 227, 160)),  # pale Lido sand
    (346, (251, 227, 160)),
]


def sand_color(u):
    if u <= SAND_STOPS[0][0]:
        return SAND_STOPS[0][1]
    if u >= SAND_STOPS[-1][0]:
        return SAND_STOPS[-1][1]
    for (u0, c0), (u1, c1) in zip(SAND_STOPS, SAND_STOPS[1:]):
        if u0 <= u <= u1:
            t = (u - u0) / (u1 - u0)
            return tuple(int(round(c0[i] + (c1[i] - c0[i]) * t)) for i in range(3))
    return SAND_STOPS[-1][1]


def ink_on(c):
    return INK if (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) > 110 else CREAM


# ---------- park band (west of the town) ----------
PARK_FEATURES = [
    ('Dreampunk Relay', 2.5, 34.4, -12.6, -1.5),
    ('Lantern pier stairs', 35.3, 41.6, -9.6, -1.5),
    ('East hill · h 6', 84.4, 107.1, -19.3, -4.2),
    ('Pirate TV', 115.1, 145.3, -5.9, -1.5),
    ('Signal Spire', 147.0, 180.6, -5.9, -1.5),
    ('Square pool', 181.4, 226.8, -4.4, -1.5),
    ('East giant hill · h 21', 233.5, 268.8, -18.5, -0.8),
    ('Motel Nacre', 274.7, 293.2, -23.5, -8.4),
    ('Lido ramp', 296.5, 305.8, -21.0, -10.9),
]


def draw_park_band(d):
    rect(d, X(0), Y(V_TOP), X(U_MAX), Y(0), fill=PARK_BG)
    # faint 10 m grid
    u = 10.0
    while u < U_MAX:
        line(d, [(X(u), Y(V_TOP)), (X(u), Y(0))], WHITE, 0.7, 8)
        u += 10.0
    v = -100.0
    while v < 0:
        line(d, [(X(0), Y(v)), (X(U_MAX), Y(v))], WHITE, 0.7, 8)
        v += 10.0
    # Lido beach (existing) at the south-west of the park
    rect(d, X(296.5), Y(-90.0), X(346.1), Y(-0.9), fill=(46, 66, 52), outline=(72, 98, 76), width=1.0, r=5)
    txt(d, X(321), Y(-46), 'LIDO BEACH', 'serif_b', 20, (150, 176, 150), 'mm', spacing=3.0)
    txt(d, X(321), Y(-39), 'existing park sand · Freeride Pier', 'body_i', 9.2, (128, 152, 132), 'mm')
    rect(d, X(329), Y(-27.7), X(340), Y(-11.8), fill=(42, 60, 52), outline=(72, 98, 76), width=1.0, r=4)
    txt(d, X(334.5), Y(-19.7), 'pavilion', 'body', 7.6, (140, 164, 144), 'mm')
    # faint park features
    for name, u0, u1, v0, v1 in PARK_FEATURES:
        rect(d, X(u0), Y(v0), X(u1), Y(v1), fill=PARK_FEAT, outline=PARK_LINE, width=1.0, r=4)
        cx, cy = X((u0 + u1) / 2), Y((v0 + v1) / 2)
        sz, lines, hh = fit_text(d, name, 'body', (u1 - u0) * S - 8, (v1 - v0) * S - 4, [8.4, 7.8, 7.2, 6.6, 6.0])
        for i, ln in enumerate(lines):
            txt(d, cx, cy - hh / 2 + sz * 0.6 + i * sz * 1.16, ln, 'body', sz, PARK_FG, 'mm')
    # park west edge line
    dashed(d, [(X(0), Y(-90.72)), (X(U_MAX), Y(-90.72))], (86, 132, 138), 1.2, 7, 5, 200)
    txt(d, X(200), Y(-89.2), 'park west edge · x -108', 'body_i', 7.8, (98, 142, 148), 'mm')
    # caption
    txt(d, X(344), Y(-101.0), 'FREERIDE PIER PARK · west of the town (shown faint, to scale) · no park geometry moves in this proposal',
        'body_b', 9.4, PARK_FG, 'rm', spacing=0.3)
    line(d, [(X(0), Y(0)), (X(U_MAX), Y(0))], (233, 189, 98), 2.0)
    # Moon Basin Apartments block + billboard + skydeck
    rect(d, X(5.9), Y(-101.6), X(55.4), Y(-91.6), fill=(92, 82, 136), outline=GOLD, width=1.6, r=5)
    rect(d, X(5.5), Y(-91.5), X(55.8), Y(-90.4), fill=(255, 220, 150), outline=INK, width=1.2, r=3)
    tag(d, X(30.6), Y(-98.4), [('MOON BASIN APARTMENTS', 'body_b', 9.2, CREAM),
                               ('roof y +16.0 m · billboard top y +42.8 m · board 50 m wide', 'body', 7.6, LILAC)],
        anchor='mm', fill=INK, outline=GOLD, padx=6, pady=2.4, lead=1.1, radius=5, ow=1.1, shadow=False)
    tag(d, X(30.6), Y(-85.6), [('rooftop billboard · faces east over the park', 'body_i', 7.8, (255, 226, 154))],
        anchor='mm', fill=(34, 26, 54), outline=(126, 96, 70), padx=5, pady=1.8, radius=4, ow=0.9, shadow=False)
    # Nacre Riviera billboard (two pastel columns + board along v at u 273.4)
    for v0, v1 in ((-90.5, -86.0), (-76.0, -71.6)):
        rect(d, X(271.4), Y(v0), X(275.4), Y(v1), fill=(240, 196, 222), outline=INK, width=1.3, r=3)
        txt(d, X(273.4), Y((v0 + v1) / 2), 'col', 'body_b', 6.8, INK, 'mm')
    rect(d, X(272.6), Y(-86.0), X(274.2), Y(-76.0), fill=(255, 220, 150), outline=INK, width=1.3, r=2)
    vtxt(d, X(273.4), Y(-81.0), 'NACRE RIVIERA', 'body_b', 7.8, INK)
    tag(d, X(269.5), Y(-81.0), [('NACRE RIVIERA BILLBOARD', 'body_b', 9.0, CREAM),
                                 ('top y +18.3 m · 18.5 m wide · beam over the east hill', 'body', 7.6, LILAC),
                                 ('gateway coaster rail starts at the board top', 'body_i', 7.6, (255, 226, 154))],
        anchor='rm', fill=INK, outline=GOLD, padx=6, pady=2.4, lead=1.1, radius=5, ow=1.1, shadow=False)


# ---------- water and sand ----------
def draw_water(d, shore):
    rect(d, X(0), Y(96), X(U_MAX), Y(V_BOT), fill=BAY1)
    # deeper bands follow the shoreline
    for off, col in ((13.0, BAY2), (27.0, BAY3)):
        u = 0.0
        while u < U_MAX:
            u2 = min(U_MAX, u + 2.0)
            s0, s1 = min(V_BOT, shore(u) + off), min(V_BOT, shore(u2) + off)
            if s0 < V_BOT or s1 < V_BOT:
                poly(d, [(X(u), Y(s0)), (X(u2), Y(s1)), (X(u2), Y(V_BOT)), (X(u), Y(V_BOT))], fill=col)
            u = u2
    # wave arcs
    rows = [112.0, 118.0, 124.0, 130.0, 136.0, 143.0, 150.0, 157.0, 164.0]
    for ri, v in enumerate(rows):
        u = 2.0 + (ri * 5.3) % 9.0
        while u < U_MAX - 4:
            if v > shore(u) + 5.0 and v < V_BOT - 2:
                arc(d, X(u), Y(v), 10, 4.5, 200, 340, WAVE, 1.3, 200)
            u += 11.3 + ((ri * 7 + int(u * 3)) % 5) * 1.3
    # shoreline and foam
    pts = [(X(u * 2.0), Y(shore(u * 2.0))) for u in range(0, int(U_MAX / 2) + 1)]
    line(d, [(px, py + 3.0) for px, py in pts], (206, 232, 244), 1.8, 135)
    line(d, pts, (238, 246, 250), 2.2, 225)


def draw_sand(d, shore, inner):
    u = 0.0
    while u < U_MAX:
        u2 = min(U_MAX, u + 1.5)
        v0, v1 = inner(u), inner(u2)
        s0, s1 = shore(u), shore(u2)
        poly(d, [(X(u), Y(v0)), (X(u2), Y(v1)), (X(u2), Y(s1)), (X(u), Y(s0))], fill=sand_color((u + u2) / 2))
        u = u2
    # shoreline edge
    pts = [(X(u), Y(shore(u))) for u in range(0, int(U_MAX) + 1, 2)]
    line(d, pts, (250, 240, 226), 1.6, 170)
    # speckles
    for i in range(760):
        u = (i * 37.7 + 3.1) % (U_MAX - 4) + 2.0
        a, b = inner(u) + 1.5, shore(u) - 1.5
        if b - a < 1.2:
            continue
        t = ((i * 17.3 + 0.37) % 1.0)
        v = a + t * (b - a)
        if u < 76:
            cols = [(217, 169, 218), (166, 224, 222), (103, 71, 121), (180, 150, 200)]
        elif u < 170:
            cols = [(247, 196, 217), (251, 227, 160), (166, 223, 203), (184, 186, 244)]
        elif u < 256:
            cols = [(119, 207, 209), (243, 216, 164), (242, 166, 182), (250, 236, 210)]
        else:
            cols = [(164, 245, 59), (81, 121, 232), (229, 62, 172), (255, 244, 214)]
        c = cols[i % len(cols)]
        r = 1.4 + (i % 3) * 0.35
        circle(d, X(u), Y(v), r, fill=c, alpha=170)


def draw_quarter_tags(d, spans, v):
    """spans = [(quarter_key, u0, u1), ...]; tags sit on the boardwalk line."""
    for key, u0, u1 in spans:
        q = QUARTERS[key]
        cx = X((u0 + u1) / 2)
        label = q['name'].upper()
        tw = text_w(d, label, 'body_b', 9.0, 1.0)
        bw = tw + 16 + 4 * 13 + 6
        x0 = cx - bw / 2
        rect(d, x0, Y(v) - 9, x0 + bw, Y(v) + 9, fill=INK, outline=GOLD, width=1.1, r=8, alpha=238)
        txt(d, x0 + 8, Y(v), label, 'body_b', 9.0, GOLD, 'lm', spacing=1.0)
        for i, c in enumerate(q['rgb']):
            rect(d, x0 + 8 + tw + 4 + i * 13, Y(v) - 5, x0 + 8 + tw + 13 + i * 13, Y(v) + 5, fill=c, outline=INK, width=0.7, r=2)


# ---------- stairs ----------
def draw_steps(d, u0, u1, v0, v1, n, horizontal=True):
    """Step lines across a flight; horizontal=True means steps run along u."""
    if u1 - u0 < 0.5 or v1 - v0 < 0.5:
        return
    for i in range(1, n):
        if horizontal:
            v = v0 + (v1 - v0) * i / n
            line(d, [(X(u0) + 1, Y(v)), (X(u1) - 1, Y(v))], STEPLINE, 0.8, 205)
        else:
            u = u0 + (u1 - u0) * i / n
            line(d, [(X(u), Y(v0) + 1), (X(u), Y(v1) - 1)], STEPLINE, 0.8, 205)


def step_segments(u0, u1, lanes):
    """u intervals between landing strips."""
    segs, cur = [], u0
    for a, b in lanes:
        if b <= u0 or a >= u1:
            continue
        if a > cur:
            segs.append((cur, min(a, u1)))
        cur = max(cur, b)
    if cur < u1:
        segs.append((cur, u1))
    return segs


LANES = [(34.0, 42.0), (98.0, 104.0), (146.0, 154.0), (204.0, 212.0), (228.0, 236.0), (290.0, 298.0)]


def draw_rail(d, u, v0, v1, label=None, label_side='r', label_v=None):
    pts = [(X(u), Y(v0)), (X(u), Y(v1))]
    line(d, [(px + 1, py + 1.5) for px, py in pts], (0, 0, 0), 4.6, 95)
    line(d, pts, GOLD2, 2.8)
    for px, py in pts:
        circle(d, px, py, 5.6, fill=INK, outline=GOLD2, width=1.8)
        circle(d, px, py, 1.6, fill=GOLD2)
    if label:
        lv = label_v if label_v is not None else (v0 + v1) / 2
        tag(d, X(u) + (8 if label_side == 'r' else -8), Y(lv),
            [(label, 'body_b', 8.2, GOLD2), ('rail · 7.0 m drop', 'body', 7.2, WHITE)],
            anchor='lm' if label_side == 'r' else 'rm', fill=INK, outline=GOLD,
            padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)


# ---------- shops ----------
def draw_shop_text(d, x0, y0, x1, y1, sh, accent=True):
    col = CREAM if sh['dark'] else INK
    acc = sh['accent']
    if accent:
        rect(d, x0 + 4, y0 + 4, x1 - 4, y0 + 10, fill=acc, r=2.5, alpha=235)
    circle(d, x0 + 17, y0 + 24, 10.5, fill=INK, outline=GOLD, width=1.4)
    txt(d, x0 + 17, y0 + 23.6, str(sh['n']), 'mono_b', 9.4, GOLD, 'mm')
    kind = sh['kind'].upper()
    sz_k, lines_k, _ = fit_text(d, kind, 'body_b', max(30, x1 - x0 - 40), 14, [7.4, 7.0, 6.6, 6.2, 5.8], spacing=0.4)
    txt(d, x0 + 32, y0 + 23.6, lines_k[0], 'body_b', sz_k, col, 'lm', spacing=0.4, alpha=225)
    max_w = x1 - x0 - 14
    name_top, name_bot = y0 + 38, y1 - 34
    sz, lines, hh = fit_text(d, sh['name'], 'body_b', max_w, max(16, name_bot - name_top),
                             [12.4, 11.8, 11.2, 10.6, 10.0, 9.4, 8.8, 8.2, 7.6, 7.0])
    ty = name_top + max(0, (name_bot - name_top - hh) / 2)
    for ln in lines:
        txt(d, (x0 + x1) / 2, ty + sz * 0.58, ln, 'body_b', sz, col, 'mm')
        ty += sz * 1.16
    psz, plines, phh = fit_text(d, sh['short'], 'body_i', max_w, 22, [7.6, 7.2, 6.8, 6.4])
    py = y1 - 32 - phh / 2 + 3
    for ln in plines:
        txt(d, (x0 + x1) / 2, py, ln, 'body_i', psz, col, 'mm', alpha=215)
        py += psz * 1.1
    txt(d, (x0 + x1) / 2, y1 - 10, '♪ ' + sh['sound_short'], 'body', 7.2, col, 'mm', alpha=215)


def draw_shop(d, u0, u1, v0, v1, sh):
    x0, y0, x1, y1 = X(u0), Y(v0), X(u1), Y(v1)
    rect(d, x0 + 2.2, y0 + 2.8, x1 + 2.2, y1 + 2.8, fill=(0, 0, 0), r=5, alpha=95)
    rect(d, x0, y0, x1, y1, fill=sh['fill'], outline=INK, width=1.8, r=5)
    draw_shop_text(d, x0, y0, x1, y1, sh)


def draw_shop_quad(d, u0, u1, inner_fn, depth, sh):
    pts = [(X(u0), Y(inner_fn(u0))), (X(u1), Y(inner_fn(u1))),
           (X(u1), Y(inner_fn(u1) + depth)), (X(u0), Y(inner_fn(u0) + depth))]
    sp = [(px + 2.2, py + 2.8) for px, py in pts]
    poly(d, sp, fill=(0, 0, 0), alpha=95)
    poly(d, pts, fill=sh['fill'], outline=INK, width=1.8)
    # accent strip along the boardwalk edge
    acc_pts = [(X(u0) + 4, Y(inner_fn(u0) + 0.5)), (X(u1) - 4, Y(inner_fn(u1) + 0.5)),
               (X(u1) - 4, Y(inner_fn(u1) + 1.3)), (X(u0) + 4, Y(inner_fn(u0) + 1.3))]
    poly(d, acc_pts, fill=sh['accent'])
    # text tile, rotated to follow the crescent
    tw = (X(u1) - X(u0)) - 8.0
    th = depth * S - 10.0
    cx = (X(u0) + X(u1)) / 2
    cy = (Y(inner_fn(u0)) + Y(inner_fn(u1))) / 2 + depth * S / 2
    ang = math.degrees(math.atan2(Y(inner_fn(u1)) - Y(inner_fn(u0)), X(u1) - X(u0)))
    tile = Image.new('RGBA', (max(8, int(tw * B.SS)), max(8, int(th * B.SS))), (0, 0, 0, 0))
    td = ImageDraw.Draw(tile, 'RGBA')
    draw_shop_text(td, 4, -2, tw - 4, th - 4, sh, accent=False)
    rot = tile.rotate(-ang, expand=True, resample=Image.BICUBIC)
    d._image.alpha_composite(rot, (int(cx * B.SS - rot.width / 2), int(cy * B.SS - rot.height / 2)))


# ---------- bridges ----------
def draw_two_storey_bridge(d, u0, u1, v0, v1, name, side_txt, label_v=None, deck=True):
    """Upper deck y 7.0 (cream) + lower deck y 3.5 (lilac edge); ends in a bay deck."""
    x0, x1 = X(u0), X(u1)
    ya, yb = Y(v0), Y(v1)
    rect(d, x0 + 3, ya + 4, x1 + 3, yb + 4, fill=(0, 0, 0), r=5, alpha=85)
    rect(d, x0 - 3, ya, x1 + 3, yb, fill=BRIDGE_LO, outline=LILAC, width=1.6, r=5)
    rect(d, x0 + 2, ya, x1 - 2, yb, fill=BRIDGE_UP, outline=INK, width=1.5, r=3)
    v = v0 + 1.2
    while v < v1:
        line(d, [(x0 + 3, Y(v)), (x1 - 3, Y(v))], (150, 120, 96), 0.8, 150)
        v += 1.5
    dashed(d, [(X((u0 + u1) / 2), ya + 2), (X((u0 + u1) / 2), yb - 2)], (164, 245, 59), 1.2, 5, 4, 200)
    if deck:
        dv0, dv1 = v1 - 8.0, v1 + 5.0
        rect(d, X(u0 - 2.2) + 3, Y(dv0) + 4, X(u1 + 2.2) + 3, Y(dv1) + 4, fill=(0, 0, 0), r=9, alpha=90)
        rect(d, X(u0 - 2.2), Y(dv0), X(u1 + 2.2), Y(dv1), fill=DECK_LT, outline=GOLD, width=1.8, r=9)
        cx, cy = X((u0 + u1) / 2), Y((dv0 + dv1) / 2)
        circle(d, cx, cy, 11, fill=INK, outline=GOLD2, width=1.8)
        circle(d, cx, cy, 3.0, fill=GOLD2)
        line(d, [(cx - 5, cy - 5), (cx + 5, cy + 5)], GOLD2, 1.3)
    lv = label_v if label_v is not None else v1 + 7.0
    tag(d, X((u0 + u1) / 2), Y(lv),
        [(name, 'body_b', 9.2, GOLD2), (side_txt, 'body', 7.6, WHITE),
         ('upper y 7.0 (boards) · lower y 3.5 (walkers)', 'body_i', 7.2, LILAC)],
        anchor='mt', fill=INK, outline=GOLD, padx=6, pady=2.2, lead=1.05, radius=5, ow=1.1)


def draw_skybridge(d, u0, u1, v_end, name, span_txt, deck_txt, tag_v, tag_side='r', tag_u=None):
    x0, x1 = X(u0), X(u1)
    y0, y1 = Y(0), Y(v_end)
    ya, yb = min(y0, y1), max(y0, y1)
    rect(d, x0 + 3, ya + 4, x1 + 3, yb + 4, fill=(0, 0, 0), r=4, alpha=80)
    rect(d, x0, ya, x1, yb, fill=SKY, outline=SKY_LT, width=2.0, r=4)
    rect(d, x0 + 5, ya + 4, x1 - 5, yb - 4, fill=SKY_LT, alpha=42, r=3)
    v = -6.0
    while v > v_end + 2:
        line(d, [(x0 + 3, Y(v)), (x1 - 3, Y(v))], (204, 234, 252), 0.8, 130)
        v -= 6.0
    dashed(d, [(X((u0 + u1) / 2), ya + 3), (X((u0 + u1) / 2), yb - 3)], WHITE, 1.2, 6, 4, 170)
    line(d, [(x0 + 2, y0), (x0 + 2, y1)], GOLD, 1.4, 230)
    line(d, [(x1 - 2, y0), (x1 - 2, y1)], GOLD, 1.4, 230)
    tx = X(tag_u if tag_u is not None else ((u0 + u1) / 2))
    ty = Y(tag_v)
    tag(d, tx + (8 if tag_side == 'r' else -8), ty,
        [(name, 'body_b', 9.4, (196, 236, 255)), (span_txt, 'body', 7.8, WHITE), (deck_txt, 'body_b', 7.8, GOLD2)],
        anchor='lm' if tag_side == 'r' else 'rm', fill=(20, 34, 58), outline=SKY_LT,
        padx=6, pady=2.3, lead=1.08, radius=5, ow=1.1)


# ---------- sports park ----------
def draw_bleachers(d, u0, u1, v0, v1):
    rect(d, X(u0), Y(v0), X(u1), Y(v1), fill=(226, 214, 196), outline=INK, width=1.2, r=2)
    u = u0 + 1.0
    while u < u1:
        line(d, [(X(u), Y(v0) + 1), (X(u), Y(v1) - 1)], (110, 90, 104), 0.9, 190)
        u += 1.2


def draw_court(d, u0, u1, v0, v1, surface, line_col, key_col, hoop_side='w'):
    x0, y0, x1, y1 = X(u0), Y(v0), X(u1), Y(v1)
    rect(d, x0 + 2, y0 + 2.5, x1 + 2, y1 + 2.5, fill=(0, 0, 0), r=3, alpha=80)
    rect(d, x0, y0, x1, y1, fill=surface, outline=line_col, width=2.2, r=2)
    rect(d, x0 + 6, y0 + 6, x1 - 6, y1 - 6, outline=line_col, width=1.2, alpha=210)
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    line(d, [(mx, y0 + 6), (mx, y1 - 6)], line_col, 1.3, 210)
    circle(d, mx, my, 14, fill=None, outline=line_col, width=1.3)
    # key at the west (left) end
    kw, kh = (x1 - x0) * 0.26, (y1 - y0) * 0.42
    rect(d, x0 + 6, my - kh / 2, x0 + 6 + kw, my + kh / 2, fill=key_col, outline=line_col, width=1.2, alpha=210)
    circle(d, x0 + 6 + kw, my, kh * 0.42, fill=None, outline=line_col, width=1.2)
    # hoops (little rings)
    circle(d, x0 + 15, my, 5.2, fill=None, outline=GOLD2, width=1.6)
    circle(d, x1 - 15, my, 5.2, fill=None, outline=GOLD2, width=1.6)


def draw_rink(d, cu, cv, rx, ry):
    cx, cy = X(cu), Y(cv)
    ellipse(d, cx + 2, cy + 3, rx * S, ry * S, fill=(0, 0, 0), alpha=80)
    ellipse(d, cx, cy, rx * S, ry * S, fill=(96, 36, 100), outline=(255, 140, 220), width=2.0)
    for k in (0.72, 0.46):
        ellipse(d, cx, cy, rx * S * k, ry * S * k, fill=None, outline=(255, 190, 236), width=1.1, alpha=190)
    ellipse(d, cx, cy, rx * S * 0.16, ry * S * 0.16, fill=(255, 220, 150), outline=INK, width=1.0)
    txt(d, cx, cy - ry * S - 13, 'ROLLER RINK', 'body_b', 8.0, (255, 226, 244), 'mm', spacing=1.2)


def draw_sports_park(d, cfg):
    u0, u1, v0, v1 = cfg['box']
    # sand apron tint
    rect(d, X(u0) - 4, Y(v0) - 4, X(u1) + 4, Y(v1) + 4, fill=(18, 20, 28), outline=(164, 245, 59), width=1.4, r=10, alpha=52)
    b = cfg['bleachers']
    draw_bleachers(d, b[0], b[1], b[2], b[3])
    for c in cfg['courts']:
        draw_court(d, *c)
    r = cfg['rink']
    draw_rink(d, *r)
    tu, tv, ta = cfg.get('tag_at', (u0, v0 - 2.0, 'lt'))
    tag(d, X(tu), Y(tv),
        [('SUNSET COURTS · FREERIDE SPORTS PARK', 'body_b', 9.0, (164, 245, 59)),
         (cfg['sub'], 'body', 7.6, WHITE), ('Asphalt Aquarium FM gradually emerges', 'body_i', 7.4, (229, 190, 240))],
        anchor=ta, fill=(18, 20, 28), outline=(164, 245, 59), padx=6, pady=2.2, lead=1.05, radius=5, ow=1.1)
