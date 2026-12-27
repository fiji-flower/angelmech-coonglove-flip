"""Header, top-floor city band and frame for the Nacre Promenade plans."""
from promenade_kit import *


def draw_header(d, V):
    txt(d, 62, 22, 'THE LIDO MILE · NACRE PROMENADE', 'serif_b', 44, CREAM, 'la', spacing=1.3)
    txt(d, 64, 86, 'PLAN %s · %s' % (V['letter'], V['name'].upper()), 'serif_b', 33, GOLD, 'la', spacing=1.2)
    txt(d, 64, 136,
        'Two-level layout proposal · top floor: Lido Mile city (version 1 layout, unchanged, y +7.0 m) · '
        'bottom floor: Nacre Promenade, sand, sports park and Freeride Pier (y 0) · 26 Dec 2026 · plan only, not built · 8 px = 1 m',
        'body', 10.2, LILAC, 'la', spacing=0.2)
    line(d, [(62, 158), (2858, 158)], (86, 62, 58), 1.4)
    notes = [
        'left = north (Cove · Coonglove & Glass) · right = south (Lido · Freeride Pier)',
        'top = the park (west landmarks) · bottom = the bay (east)',
        'top floor y +7.0 m · mezzanine +3.5 m · promenade 0 · sand −0.45 m · bay −0.8 m',
    ]
    for i, s in enumerate(notes):
        txt(d, 2856, 24 + i * 17, s, 'body', 10.0, LILAC, 'ra')
    # small compass: N left, S right, W up, E down (same as version 1)
    cx, cy, r = 2756, 122, 22
    circle(d, cx, cy, r, fill=None, outline=(176, 150, 120), width=1.5)
    line(d, [(cx - r + 4, cy), (cx + r - 4, cy)], (176, 150, 120), 1.1)
    line(d, [(cx, cy - r + 4), (cx, cy + r - 4)], (176, 150, 120), 1.1)
    poly(d, [(cx + r - 2, cy), (cx + r - 11, cy - 4.6), (cx + r - 11, cy + 4.6)], GOLD)
    for s, dx, dy in (('W', 0, -r - 9), ('N', -r - 8, 0), ('S', r + 8, 0), ('E', 0, r + 9)):
        txt(d, cx + dx, cy + dy, s, 'body_b', 9.4, GOLD, 'mm')
    txt(d, cx, cy + r + 22, 'N is left', 'body_i', 8.4, LILAC, 'mm')


def draw_city(d, D):
    """The top floor: the 345.2 m Lido Mile strip (version 1 layout)."""
    bands = [(0, 2, (74, 48, 85)), (2, 8, LANE), (8, 10.5, SIDEWALK), (10.5, 19.5, LANE),
             (19.5, 28.5, TRAM), (28.5, 31, SIDEWALK), (31, 39, LANE),
             (39, 42, TEAL), (42, 50, TEAL_DK), (50, 52, TEAL), (52, 53, B.RAILBAND), (53, 55, B.SHOULDER)]
    for a, b, col in bands:
        rect(d, X(0), Y(a), X(345.2), Y(b), fill=col)
    # grid
    u = 10.0
    while u < 345.2:
        a = 20 if u % 50 == 0 else 8
        line(d, [(X(u), Y(0)), (X(u), Y(55))], WHITE, 0.7, a)
        u += 10.0
    v = 10.0
    while v < 55:
        a = 20 if v % 50 == 0 else 8
        line(d, [(X(0), Y(v)), (X(345.2), Y(v))], WHITE, 0.7, a)
        v += 10.0
    # plaza and Lido steps
    st0 = D['streets'][0]['u0'] if D['streets'] else 34.0
    rect(d, X(0), Y(2), X(st0), Y(39), fill=PLZA, r=3)
    txt(d, X(1.6), Y(4.6), 'HINGE PLAZA', 'body_b', 8.6, CREAM, 'lm', spacing=1.6)
    steps0 = D['steps'][0] if D.get('steps') else 336.0
    rect(d, X(steps0), Y(2), X(345.2), Y(39), fill=PLZA, r=3)
    txt(d, X((steps0 + 345.2) / 2), Y(19.5), 'LIDO', 'serif_b', 11, CREAM, 'mm', spacing=1.2)
    txt(d, X((steps0 + 345.2) / 2), Y(23.0), 'STEPS', 'serif_b', 11, CREAM, 'mm', spacing=1.2)
    # cross streets
    for st in D['streets']:
        rect(d, X(st['u0']), Y(2), X(st['u1']), Y(55), fill=LANE, alpha=210)
        nm = st['name'].upper()
        sz, lines, _ = fit_text(d, nm, 'body_b', (st['u1'] - st['u0']) * S - 4, 12, [7.4, 6.8, 6.2, 5.6], spacing=0.8)
        txt(d, X((st['u0'] + st['u1']) / 2), Y(4.8), lines[0], 'body_b', sz, CREAM, 'mm', spacing=0.8)
    # lots (same order and colours as version 1)
    idx = 0
    for lot in D['lots']:
        ci = idx
        idx += 1
        v0, v1 = lot['row']
        x0, y0, x1, y1 = X(lot['u0']) + 1.0, Y(v0) + 1.0, X(lot['u1']) - 1.0, Y(v1) - 1.0
        if lot['code'] == 'P':
            col = (101, 70, 124)
        elif lot['code'] == 'GS':
            col = (212, 184, 245)
        else:
            col = B.lot_color(ci)
        rect(d, x0 + 1.5, y0 + 2.0, x1 + 1.5, y1 + 2.0, fill=(0, 0, 0), r=3, alpha=80)
        rect(d, x0, y0, x1, y1, fill=col, outline=INK, width=1.3, r=3)
        tcol = CREAM if lot['code'] == 'P' else INK
        txt(d, x0 + 4, y0 + 2.2, lot['code'], 'body_b', 6.8, tcol, 'la')
        max_w, max_h = x1 - x0 - 8, y1 - y0 - 15
        sz, lines, hh = fit_text(d, lot['name'], 'body_b', max_w, max_h,
                                 [7.4, 7.0, 6.6, 6.2, 5.8, 5.4, 5.0, 4.6])
        ty = y0 + 12 + max(0, (max_h - hh) / 2)
        for ln in lines:
            txt(d, (x0 + x1) / 2, ty + sz * 0.58, ln, 'body_b', sz, tcol, 'mm')
            ty += sz * 1.14
    # tram tracks, islands and the Diner car
    for v in (21.6, 26.4):
        line(d, [(X(22), Y(v)), (X(332), Y(v))], VIOLET, 1.3, 220)
        u = 22.0
        while u <= 332.0:
            line(d, [(X(u), Y(v - 0.7)), (X(u), Y(v + 0.7))], VIOLET, 1.0, 140)
            u += 1.0
    for a0, a1 in [(24.0, 33.8), (104.0, 146.0), (154.0, 204.0), (236.0, 250.0), (264.0, 288.0)]:
        rect(d, X(a0), Y(23.2), X(a1), Y(25.6), fill=ISLAND, outline=VIOLET, width=0.9, r=6)
    d0, d1 = D['diner']
    rect(d, X(d0), Y(20.0), X(d1), Y(22.9), fill=(255, 179, 209), outline=INK, width=1.2, r=3)
    txt(d, X((d0 + d1) / 2), Y(21.45), 'Ding Ding Diner', 'body_b', 6.4, INK, 'mm')
    # hills on the Longline
    for h in D['hills']:
        a, b = max(h['u0'], 0.0), min(h['u1'], 345.2)
        if b - a < 2:
            continue
        rect(d, X(a) + 2, Y(42.0) + 1, X(b) - 2, Y(50.0) - 1, fill=MINT2, outline=(28, 92, 72), width=1.3, r=16)
        sz, lines, hh = fit_text(d, '%s %s' % (h['code'], h['name']), 'body_b', (b - a) * S - 10, 26,
                                 [7.4, 7.0, 6.6, 6.0, 5.4])
        ty = Y(46.0) - hh / 2
        for ln in lines:
            txt(d, X((a + b) / 2), ty + sz * 0.58, ln, 'body_b', sz, (16, 58, 44), 'mm')
            ty += sz * 1.12
    # Longline label in the clear at the north
    tag(d, X(68), Y(46.0), [('LONGLINE', 'body_b', 8.0, GOLD2), ('y +7.0 m balcony', 'body', 7.0, WHITE)],
        anchor='mm', fill=INK, outline=GOLD, padx=4, pady=1.8, lead=0.9, radius=4, ow=0.9, shadow=False)
    # gates: green seams on the park edge
    for g in D['gates']:
        if g['code'] == 'G1':
            rect(d, X(0) - 1.5, Y(g['v0']), X(0) + 3.5, Y(g['v1']), fill=GREEN_LINE, outline=INK, width=1.0, r=2)
            continue
        a, b = g['u0'], g['u1']
        rect(d, X(a), Y(0), X(b), Y(2), fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=2)
        txt(d, X((a + b) / 2), Y(-4.4), g['code'], 'body_b', 7.6, MINT, 'mm',
            spacing=0.4)
    # city band outline and the stair head line
    line(d, [(X(0), Y(55)), (X(345.2), Y(55))], (233, 189, 98), 2.2)
    rect(d, X(0), Y(0), X(345.2), Y(55), outline=(122, 94, 138), width=1.5)
    txt(d, X(2.0), Y(53.4), 'version 1 city · 42 lots', 'body_i', 7.2, (236, 222, 200), 'lm')


def draw_scale_bar(d):
    bx, by = X(6), Y(169.4)
    for i in range(4):
        rect(d, bx + i * 40, by, bx + (i + 1) * 40, by + 8, fill=CREAM if i % 2 == 0 else GOLD,
             outline=INK, width=0.8)
    for i, lab in ((0, '0'), (2, '10 m'), (4, '20 m')):
        txt(d, bx + i * 40, by - 8, lab, 'body_b', 9.0, CREAM, 'mm')
    txt(d, bx + 176, by + 4, 'scale · 8 px = 1 m', 'body_i', 8.4, (200, 190, 210), 'lm')


def draw_side_labels(d, V):
    labels = [
        ('TOP FLOOR · LIDO MILE CITY · y +7.0 m', Y(27)),
        ('GRAND STAIR', Y(V.get('stair_mid', 69))),
        ('BOTTOM FLOOR · NACRE PROMENADE · y 0', Y(V.get('prom_mid', 96))),
        ('SAND & BAY', Y(140)),
    ]
    for s, cy in labels:
        vtxt(d, 30, cy, s, 'body_b', 8.6, (226, 210, 190), spacing=1.4)


def draw_frame(d):
    rect(d, X(0), Y(V_TOP), X(U_MAX), Y(V_BOT), outline=(122, 94, 138), width=1.8)
    txt(d, 64, 3018,
        'NACRE PROMENADE · two-level layout proposal, 26 Dec 2026 · plan only: no game code, data, map v1 or test changed · '
        'version 1 (docs/lido-mile-map.png) stays unchanged; choose between plans A, B and C',
        'body', 10.4, (154, 134, 174), 'lm', spacing=0.2)
