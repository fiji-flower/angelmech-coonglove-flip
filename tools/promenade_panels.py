"""Bottom strip: section, palettes, shop index and plan notes."""
from promenade_kit import *


def _panel(d, box, title=None, sub=None):
    x0, y0, x1, y1 = box
    rect(d, x0 + 3, y0 + 4, x1 + 3, y1 + 4, fill=(0, 0, 0), r=12, alpha=110)
    rect(d, x0, y0, x1, y1, fill=KEYBG, outline=(126, 96, 70), width=1.4, r=12, alpha=246)
    if title:
        txt(d, x0 + 16, y0 + 17, title, 'body_b', 10.6, GOLD, 'lm', spacing=1.5)
    if sub:
        txt(d, x1 - 14, y0 + 17, sub, 'body_i', 8.4, LILAC, 'rm')


def draw_section(d, box, V):
    _panel(d, box, 'SECTION at u = %s m · looking south · heights in metres' % V['section']['u'],
           'right = the bay')
    x0, y0, x1, y1 = box
    S_ = V['section']
    VMIN, VMAX = -8.0, 162.0
    base = y1 - 34.0
    hscale = (y1 - y0 - 72.0) / 14.0   # px per metre of height

    def sx(v):
        return x0 + 26 + (v - VMIN) / (VMAX - VMIN) * (x1 - x0 - 42)

    def sy(y):
        return base - y * hscale

    u = S_['u']
    shore = V['shore'](u)
    inner = S_['inner']
    deck_v0, deck_v1 = S_['prom']
    # water and sand
    rect(d, sx(inner), sy(-0.5), sx(VMAX), sy(-1.6), fill=BAY2, outline=None)
    rect(d, sx(shore), sy(-0.55), sx(VMAX), sy(-1.0), fill=BAY1)
    for k in range(5):
        arc(d, sx(shore + 6 + k * 9), sy(-0.75), 8, 2.4, 200, 340, WAVE, 1.1, 210)
    rect(d, sx(inner), sy(-0.5), sx(shore), sy(0.0), fill=sand_color(u))
    # park deck
    line(d, [(sx(VMIN), sy(0)), (sx(0), sy(0))], (170, 150, 120), 2.0)
    txt(d, sx(VMIN + 1), sy(0) - 8, 'park deck y 0', 'body', 7.6, (160, 146, 126), 'lm')
    # top floor city
    rect(d, sx(0), sy(7.0) - 3, sx(55), sy(7.0) + 2, fill=(246, 231, 200), outline=INK, width=1.0)
    cols = [(255, 207, 154), (255, 179, 209), (168, 230, 207), (169, 214, 245), (212, 184, 245)]
    for i, (va, vb) in enumerate([(4, 9), (11, 16), (20, 26), (31, 37), (41, 46), (48, 52)]):
        h = 3.2 + (i * 7 % 3) * 0.9
        rect(d, sx(va), sy(7.0 + h), sx(vb), sy(7.0) - 2, fill=cols[i % 5], outline=INK, width=0.8, r=2)
    txt(d, sx(27), sy(12.6), 'TOP FLOOR · LIDO MILE · y +7.0 m', 'body_b', 8.4, CREAM, 'mm', spacing=0.8)
    # levels guide
    for yv, lab in ((0, '0'), (4.0, '+4'), (7.0, '+7')):
        dashed(d, [(sx(VMIN) + 4, sy(yv)), (sx(VMAX), sy(yv))], (120, 100, 140), 0.8, 4, 5, 120)
        txt(d, sx(VMAX) + 2, sy(yv), lab, 'mono', 7.0, (150, 132, 170), 'lm')
    # stair / vertical structure
    kind = S_['kind']
    if kind == 'long':
        pts = [(sx(55), sy(7.0)), (sx(68), sy(3.5)), (sx(72), sy(3.5)), (sx(83), sy(0))]
        line(d, pts, STAIR, 5.0)
        for a, b in ((55, 68), (72, 83)):
            for k in range(1, 8):
                t = k / 8.0
                xx = sx(a + (b - a) * t)
                yy = sy(7.0 + (3.5 - 7.0) * t) if a == 55 else sy(3.5 + (0 - 3.5) * t)
                line(d, [(xx, yy - 2), (xx, yy + 2)], STAIR_DK, 1.0)
        txt(d, sx(69), sy(3.5) - 8, 'mezzanine +3.5', 'body', 7.4, GOLD2, 'mm')
        txt(d, sx(61), sy(2.0), 'GRAND STAIR 7.0 m', 'body_b', 8.0, (240, 204, 190), 'mm')
    elif kind == 'crescent':
        rect(d, sx(55), sy(7.0) - 3, sx(67), sy(7.0) + 2, fill=BRIDGE_UP, outline=INK, width=1.0)
        line(d, [(sx(55), sy(0)), (sx(55), sy(6.8))], (170, 140, 190), 2.4)
        txt(d, sx(65), sy(8.6), 'UPPER NACRE · y +7.0 cantilever', 'body_b', 7.8, GOLD2, 'lm')
        # crescent pier on piles over the sand
        rect(d, sx(deck_v0), sy(0.0) - 2, sx(deck_v1), sy(0.0) + 2, fill=DECK_LT, outline=INK, width=0.9)
        for pv in (deck_v0 + 2, (deck_v0 + deck_v1) / 2, deck_v1 - 2):
            line(d, [(sx(pv), sy(0)), (sx(pv), sy(-0.5))], (150, 120, 100), 1.2)
        txt(d, sx((deck_v0 + deck_v1) / 2), sy(1.3), 'crescent pier + shops', 'body_b', 7.6, CREAM, 'mm')
        txt(d, sx(70), sy(0.9), 'sand, then bay', 'body', 7.2, (150, 190, 200), 'mm')
    else:
        # undercroft: upper flight is the shop roof
        rect(d, sx(56), sy(3.4), sx(69), sy(0), fill=(217, 169, 218), outline=INK, width=0.9, r=2)
        txt(d, sx(62.5), sy(2.2), 'SHOPS', 'body_b', 7.4, INK, 'mm')
        txt(d, sx(62.5), sy(1.0), 'under the stair', 'body_i', 6.8, INK, 'mm')
        line(d, [(sx(55), sy(7.0)), (sx(70), sy(4.0))], STAIR, 5.0)
        for k in range(1, 8):
            t = k / 8.0
            xx = sx(55 + 15 * t)
            yy = sy(7.0 - 3.0 * t)
            line(d, [(xx, yy - 2), (xx, yy + 2)], STAIR_DK, 1.0)
        rect(d, sx(70), sy(4.0) - 2, sx(75), sy(4.0) + 2, fill=STAIR_LT, outline=INK, width=0.9)
        txt(d, sx(72.5), sy(4.0) - 9, 'mezz +4.0', 'body', 7.2, GOLD2, 'mm')
        dashed(d, [(sx(75), sy(4.0)), (sx(92), sy(0))], STAIR_LT, 2.2, 4, 3, 220)
        txt(d, sx(94), sy(2.0), 'stair blade (at lanes)', 'body', 7.0, (226, 200, 190), 'lm')
        rect(d, sx(75), sy(0.0) - 2, sx(84), sy(0.0) + 2, fill=DECK_LT, outline=INK, width=0.9)
        txt(d, sx(79.5), sy(1.0), 'boardwalk', 'body', 7.0, CREAM, 'mm')
    # promenade deck + shops for long plan (crescent/undercroft already drawn)
    if kind == 'long':
        rect(d, sx(deck_v0), sy(0.0) - 2, sx(deck_v1), sy(0.0) + 2, fill=DECK_LT, outline=INK, width=0.9)
        sh = SHOPS[2]
        rect(d, sx(95), sy(3.4), sx(107), sy(0), fill=sh['fill'], outline=INK, width=0.9, r=2)
        txt(d, sx(101), sy(1.7), sh['name'], 'body_b', 7.0, INK, 'mm')
        txt(d, sx(101), sy(3.4) - 7, 'promenade shop y 0', 'body', 7.0, GOLD2, 'mm')
    # two-storey bridge cut: supports stand beyond the shop deck
    bv = S_['bridge_v']
    for pv in (117.0, 135.0):
        line(d, [(sx(pv), sy(-0.45)), (sx(pv), sy(7.0))], (190, 170, 210), 1.6, 220)
    line(d, [(sx(55), sy(7.0)), (sx(150), sy(7.0))], BRIDGE_UP, 3.4)
    line(d, [(sx(68), sy(3.5)), (sx(150), sy(3.5))], LILAC, 2.6, 220)
    txt(d, sx(151), sy(7.0), 'bridge upper y +7.0', 'body', 7.2, CREAM, 'lm')
    txt(d, sx(151), sy(3.5), 'bridge lower y +3.5', 'body', 7.2, LILAC, 'lm')
    # labels
    txt(d, sx(shore + 8), sy(-1.0) + 11, 'bay −0.8', 'body', 7.2, (150, 190, 220), 'lm')
    txt(d, sx((inner + shore) / 2), sy(-0.5) + 12, 'sand −0.45', 'body', 7.2, (240, 226, 200), 'mm')


def draw_palette_panel(d, box):
    _panel(d, box, 'THE CHROMATIC PROGRESSION · quarter palettes · and the sand line on the bottom floor')
    x0, y0, x1, y1 = box
    for i, key in enumerate(('artisan', 'pop', 'water', 'freeride')):
        q = QUARTERS[key]
        gx = x0 + 16 + i * 408
        rect(d, gx, y0 + 29, gx + 4, y0 + 92, fill=q['rgb'][2] if key != 'freeride' else q['rgb'][1], r=2)
        txt(d, gx + 10, y0 + 36, q['name'].upper(), 'body_b', 9.4, CREAM, 'lm', spacing=0.9)
        for j, col in enumerate(q['rgb']):
            cx = gx + 10 + j * 96
            rect(d, cx, y0 + 46, cx + 58, y0 + 72, fill=col, outline=(200, 184, 174), width=0.8, r=3)
            txt(d, cx + 29, y0 + 82, q['hex'][j], 'mono', 7.4, (224, 212, 196), 'mm')
        sz, lines, _ = fit_text(d, q['sound'], 'body_i', 388, 22, [7.4, 7.0, 6.6])
        yy = y0 + 98
        for ln in lines:
            txt(d, gx + 10, yy, ln, 'body_i', sz, LILAC, 'lm')
            yy += sz * 1.14
    # sand line
    by0, by1 = y0 + 132, y0 + 146
    bx0, bx1 = x0 + 16, x1 - 16
    steps = 96
    for k in range(steps):
        ua = U_MAX * k / steps
        ub = U_MAX * (k + 1) / steps
        rect(d, bx0 + (bx1 - bx0) * k / steps, by0, bx0 + (bx1 - bx0) * (k + 1) / steps + 0.5, by1,
             fill=sand_color((ua + ub) / 2))
    rect(d, bx0, by0, bx1, by1, outline=CREAM, width=1.0, r=2)
    for frac, lab, anchor in ((0.0, 'BLACK SAND · Coonglove & Glass · #171423', 'lm'),
                              (0.30, 'violet #674779 → pink #F7C4D9', 'mm'),
                              (0.62, 'shell #F3D8A4', 'mm'),
                              (1.0, 'PALE LIDO SAND #FBE3A0 → Freeride Pier', 'rm')):
        txt(d, bx0 + (bx1 - bx0) * frac + (4 if anchor == 'lm' else (-4 if anchor == 'rm' else 0)), by1 + 12,
            lab, 'body_b', 7.6, (228, 214, 196), anchor)
    txt(d, bx0, by0 - 4, 'THE SAND LINE · north (left) → south (right) · the beach colour changes along u, not in a straight line',
        'body_i', 7.4, (200, 184, 206), 'lm')


def draw_shops_panel(d, box, spans):
    _panel(d, box, 'THE EIGHT SHOPS · bottom floor · north (Cove) → south (Freeride Pier)',
           'numbered circles on the map match this list')
    x0, y0, x1, y1 = box
    for i, sh in enumerate(SHOPS):
        col, row = i // 4, i % 4
        cx = x0 + 14 + col * 706
        cy = y0 + 30 + row * 86
        q = QUARTERS[sh['quarter']]
        rect(d, cx, cy + 2, cx + 5, cy + 76, fill=sh['fill'] if not sh['dark'] else (166, 224, 222), r=2)
        circle(d, cx + 24, cy + 16, 11, fill=INK, outline=GOLD, width=1.5)
        txt(d, cx + 24, cy + 15.6, str(sh['n']), 'mono_b', 9.6, GOLD, 'mm')
        txt(d, cx + 40, cy + 16, sh['name'], 'body_b', 11.8, CREAM, 'lm')
        nw = text_w(d, sh['name'], 'body_b', 11.8)
        txt(d, cx + 46 + nw, cy + 16.6, sh['kind'], 'body', 8.4, GOLD2, 'lm')
        txt(d, cx + 40, cy + 32, 'PHILOSOPHY · ' + sh['phi'], 'body_b', 7.8, (214, 172, 110), 'lm')
        txt(d, cx + 40, cy + 46, '“' + sh['short'] + '”', 'body_i', 8.2, (236, 224, 206), 'lm')
        txt(d, cx + 40, cy + 60, '♪ ' + sh['sound'], 'body', 8.2, MINT, 'lm')
        pl = spans.get(sh['key'], '')
        txt(d, cx + 40, cy + 73, pl, 'mono', 7.2, (160, 146, 176), 'lm')


def draw_notes_panel(d, box, V, spans):
    _panel(d, box, 'PLAN %s · %s' % (V['letter'], V['name'].upper()), 'proposal · not built · version 1 unchanged')
    x0, y0, x1, y1 = box
    y = y0 + 38
    max_w = x1 - x0 - 36
    for note in V['notes']:
        for ln in wrap(d, note, 'body', 9.0, max_w):
            txt(d, x0 + 18, y, ln, 'body', 9.0, (238, 228, 210), 'lm')
            y += 12.4
        y += 2.4
    # key
    y += 4
    line(d, [(x0 + 16, y), (x1 - 16, y)], (64, 46, 78), 1.0)
    y += 14
    txt(d, x0 + 18, y, 'KEY', 'body_b', 9.0, GOLD, 'lm', spacing=1.4)
    items = [('top floor city', (74, 48, 85)), ('stair', STAIR_LT), ('promenade deck', DECK_LT),
             ('shop (quarter colour)', (166, 224, 222)), ('bridge upper +7.0', BRIDGE_UP),
             ('bridge lower +3.5', BRIDGE_LO), ('skybridge', SKY_LT), ('sand line', sand_color(130)),
             ('sports park', (164, 245, 59)), ('lower gate', GREEN_LINE)]
    kx = x0 + 60
    ky = y
    for i, (lab, col) in enumerate(items):
        colx = x0 + 18 + (i % 5) * 256
        rowy = y + (i // 5) * 18
        rect(d, colx, rowy - 6, colx + 20, rowy + 6, fill=col, outline=INK, width=0.8, r=2)
        txt(d, colx + 26, rowy, lab, 'body', 8.4, (226, 214, 196), 'lm')
    y += 44
    line(d, [(x0 + 16, y), (x1 - 16, y)], (64, 46, 78), 1.0)
    y += 14
    txt(d, x0 + 18, y, 'FILES', 'body_b', 9.0, GOLD, 'lm', spacing=1.4)
    txt(d, x0 + 66, y, 'docs/%s · docs/LIDO-MILE-PROMENADE-PLAN.md · tools/make-promenade-plans.py' % V['file'],
        'mono', 7.8, (200, 186, 212), 'lm')
    y += 15
    txt(d, x0 + 18, y, 'Same in all three: the eight shops in order, the sand line, the two landmark skybridges, Sunset Courts and the G1L / G7L lower gates.',
        'body', 8.2, (226, 214, 196), 'lm')
    y += 15
    txt(d, x0 + 18, y, 'Same scale and orientation as version 1. The top floor keeps the version 1 lot layout; only the bay side and the two park skybridges are new.',
        'body_i', 8.0, LILAC, 'lm')


def draw_bottom(d, V, spans):
    draw_section(d, (74, 2428, 1176, 2604), V)
    draw_palette_panel(d, (1196, 2428, 2844, 2604))
    draw_shops_panel(d, (74, 2618, 1500, 2998), spans)
    draw_notes_panel(d, (1520, 2618, 2844, 2998), V, spans)
