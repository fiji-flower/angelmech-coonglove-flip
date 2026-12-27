"""The three two-level layout variants: A Long Stair, B Twin Stairs & Crescent, C Undercroft."""
from promenade_kit import *

SHOP = {s['key']: s for s in SHOPS}


def _common_sky(d):
    draw_skybridge(d, 8, 14, -92.0, 'MOON BASIN SKYBRIDGE', '92 m span · leaves Hinge Plaza at city y 7.0',
                   'rises to y +16.0 · lands on the Moon Basin roof', -38.0, 'r', 14)
    rect(d, X(4), Y(-101.4), X(17), Y(-92.4), fill=(255, 226, 154), outline=GOLD, width=1.8, r=5)
    tag(d, X(18.5), Y(-93.2), [('MOON BASIN SKYDECK', 'body_b', 8.0, INK),
                                ('roof +16.0 · stairs to the billboard · lip rail down', 'body', 6.8, INK)],
        anchor='lm', fill=(255, 226, 154), outline=GOLD, padx=5, pady=1.8, lead=0.95,
        radius=4, ow=1.0, shadow=False)
    draw_skybridge(d, 270, 277, -81.0, 'RIVIERA SKYBRIDGE', '81 m span · leaves Motel Row at city y 7.0',
                   'rises to y +18.3 · lands on the billboard top', -40.0, 'r', 277)
    rect(d, X(271), Y(-90.5), X(276), Y(-71.6), fill=(255, 226, 154), outline=GOLD, width=1.8, r=4)
    tag(d, X(269.5), Y(-64.0), [('BOARD-TOP SKYDECK', 'body_b', 8.0, INK),
                                 ('y +18.3 · hands riders to the gateway coaster rail', 'body', 6.8, INK)],
        anchor='rm', fill=(255, 226, 154), outline=GOLD, padx=5, pady=1.8, lead=0.95,
        radius=4, ow=1.0, shadow=False)


def _stair_flights(d, u0, u1, lanes, v_top=55.0, v1=57.0, v2=68.0, v3=72.0, v_end=83.0):
    """Two-flight stair: terrace v_top..v1, flights v1..v2 and v3..v_end, mezzanine v2..v3."""
    rect(d, X(u0), Y(v_top), X(u1), Y(v_end), fill=STAIR_DK)
    rect(d, X(u0), Y(v_top), X(u1), Y(v1), fill=STAIR_LT, outline=INK, width=1.2)
    for a, b in step_segments(u0, u1, lanes):
        rect(d, X(a), Y(v1), X(b), Y(v2), fill=STAIR)
        draw_steps(d, a, b, v1, v2, 23)
        rect(d, X(a), Y(v2), X(b), Y(v3), fill=STAIR_LT)
        uu = a + 1.0
        while uu < b:
            line(d, [(X(uu), Y(v2) + 1), (X(uu), Y(v3) - 1)], (150, 124, 112), 0.8, 170)
            uu += 2.0
        rect(d, X(a), Y(v3), X(b), Y(v_end), fill=STAIR)
        draw_steps(d, a, b, v3, v_end, 23)
    for a, b in lanes:
        aa, bb = max(a, u0), min(b, u1)
        if bb <= aa:
            continue
        rect(d, X(aa), Y(v_top), X(bb), Y(v_end), fill=STAIR_LT)
        vv = v_top + 3.0
        while vv < v_end:
            line(d, [(X(aa) + 2, Y(vv)), (X(bb) - 2, Y(vv))], (160, 132, 120), 0.8, 130)
            vv += 2.2
    rect(d, X(u0), Y(v_top), X(u1), Y(v_end), outline=INK, width=1.4)


def _deck_strip(d, u0, u1, v0, v1, fill=DECK, plank=1.3, light_top=0.0, light_col=DECK_LT):
    rect(d, X(u0), Y(v0), X(u1), Y(v1), fill=fill, outline=INK, width=1.4)
    if light_top > 0:
        rect(d, X(u0), Y(v0), X(u1), Y(v0 + light_top), fill=light_col)
        line(d, [(X(u0), Y(v0 + light_top)), (X(u1), Y(v0 + light_top))], (206, 178, 214), 1.2, 200)
    u = u0 + plank
    while u < u1:
        line(d, [(X(u), Y(v0) + 1), (X(u), Y(v1) - 1)], (62, 42, 80), 0.8, 120)
        u += plank


# ---------- Plan A · The Long Stair ----------
def shore_a(u):
    return smooth([(0, 116), (50, 120), (110, 128), (170, 124), (230, 134), (270, 150), (310, 160), (346, 168)], u)


A_SHOPS = [('bloom', 42, 68), ('circuit', 70, 94), ('frequency', 100, 124), ('afterimage', 126, 146),
           ('ritual', 156, 180), ('unfinished', 182, 204), ('molting', 210, 236), ('pelagic', 242, 280)]


def draw_a(d, D):
    sh = shore_a
    draw_water(d, sh)
    draw_sand(d, sh, lambda u: 80.0)
    _stair_flights(d, 10, 340, LANES)
    tag(d, X(124), Y(61.5), [('GRAND STAIR · 330 m wide', 'body_b', 8.8, GOLD2),
                              ('7.0 m rise over 28 m · two flights + mezzanine y +3.5', 'body', 7.2, WHITE)],
        anchor='mm', fill=INK, outline=GOLD, padx=6, pady=2.1, lead=1.0, radius=4, ow=1.0)
    draw_rail(d, 65, 57, 83, 'The Longline Rail Goes Down', 'r', 78.0)
    draw_rail(d, 176, 57, 83, 'Slot Rail', 'l', 78.2)
    draw_rail(d, 262, 57, 83, 'Freeride Rail', 'r', 78.2)
    # promenade deck and shops
    _deck_strip(d, 24, 292, 83, 108, DECK, light_top=7.0)
    for key, u0, u1 in A_SHOPS:
        draw_shop(d, u0, u1, 90, 108, SHOP[key])
    # Pelagic ocean-window deck
    rect(d, X(250), Y(108), X(274), Y(117), fill=(150, 222, 222), outline=INK, width=1.4, r=4)
    txt(d, X(262), Y(112.5), 'free observation deck · no purchase', 'body_i', 7.2, INK, 'mm')
    # sand steps in the gaps
    for a, b in ((94, 100), (204, 210), (236, 242)):
        for k in range(4):
            vv = 91.0 + k * 4.2
            line(d, [(X(a) + 3, Y(vv)), (X(b) - 3, Y(vv))], (238, 222, 198), 1.4, 190)
    # sports park
    sp_cfg = {'box': (264, 334, 116, 156), 'bleachers': (266, 332, 118.5, 121.5),
              'courts': [(268, 294, 123, 138, (81, 121, 232), (164, 245, 59), (55, 92, 190)),
                         (298, 314, 123, 134, (81, 121, 232), (255, 140, 220), (55, 92, 190))],
              'rink': (318, 147, 14.0, 6.8),
              'sub': 'full + half basketball · roller rink · bleachers · sand steps to the skatepark',
              'tag_at': (334, 113.6, 'rt')}
    draw_sports_park(d, sp_cfg)
    # two-storey bridges over the beach
    draw_two_storey_bridge(d, 94, 100, 55, 142, 'TIDE LINE BRIDGE', 'over the beach · 87 m from the Longline', 149.0)
    draw_two_storey_bridge(d, 204, 210, 55, 150, 'THE UNDERTOW', 'over the beach · 95 m from the Longline', 157.0)
    draw_two_storey_bridge(d, 284, 290, 55, 152, 'FREERIDE FLYOVER', 'over the sports park · 97 m', 159.0)
    _common_sky(d)
    # quarter tags on the sand
    draw_quarter_tags(d, [('artisan', 42, 86)], 86.4)
    draw_quarter_tags(d, [('pop', 156, 190)], 86.4)
    draw_quarter_tags(d, [('water', 242, 280)], 86.4)
    draw_quarter_tags(d, [('freeride', 300, 344)], 110.6)
    # end links
    tag(d, X(4), Y(112), [('G1L · COVE PATH (LOWER)', 'body_b', 8.2, MINT),
                           ('black sand → Black Sand Cove → Coonglove & Glass', 'body', 7.2, WHITE)],
        anchor='lm', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)
    tag(d, X(345), Y(170), [('G7L · LIDO SANDS (LOWER)', 'body_b', 8.2, MINT),
                             ('→ existing Lido beach → Freeride Pier skatepark', 'body', 7.2, WHITE)],
        anchor='rb', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)
    tag(d, X(11), Y(63.5), [('TOP OF THE STAIRS', 'body_b', 8.2, GOLD2), ('Longline balcony → promenade 7.0 m below', 'body', 7.2, WHITE)],
        anchor='lm', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)


# ---------- Plan B · Twin Stairs & Crescent ----------
def shore_b(u):
    return smooth([(0, 118), (60, 126), (110, 132), (160, 124), (200, 132), (240, 148), (280, 160), (320, 166), (346, 172)], u)


def pc_b(u):
    t = clamp((u - 84.0) / 212.0)
    return 96.0 + 12.0 * math.sin(math.pi * t)


B_SHOPS = [('bloom', 96, 120), ('circuit', 126, 146), ('frequency', 154, 176), ('afterimage', 182, 202),
           ('ritual', 208, 230), ('unfinished', 236, 256), ('molting', 260, 280), ('pelagic', 286, 308)]


def draw_b(d, D):
    sh = shore_b
    draw_water(d, sh)
    draw_sand(d, sh, lambda u: 72.0)
    # stairs at the two ends
    _stair_flights(d, 16, 92, [(34.0, 42.0)])
    _stair_flights(d, 308, 342, [])
    draw_rail(d, 38, 57, 83, 'Steps Lane Rail Goes Down', 'r', 78.0)
    draw_rail(d, 325, 57, 83, 'Lido Rail', 'l', 78.2)
    # sea wall face below the upper boardwalk
    rect(d, X(92), Y(55), X(308), Y(72), fill=(44, 28, 62), outline=INK, width=1.2)
    # The Upper Nacre: cantilevered boardwalk at y +7.0
    rect(d, X(92), Y(55) + 3, X(308), Y(67) + 3, fill=(0, 0, 0), r=0, alpha=70)
    rect(d, X(92), Y(55), X(308), Y(67), fill=BRIDGE_UP, outline=INK, width=1.6, r=4)
    v = 56.5
    while v < 67:
        line(d, [(X(92) + 2, Y(v)), (X(308) - 2, Y(v))], (150, 120, 96), 0.8, 150)
        v += 1.5
    dashed(d, [(X(92) + 3, Y(61)), (X(308) - 3, Y(61))], (164, 245, 59), 1.4, 6, 4, 215)
    line(d, [(X(92), Y(55.3)), (X(308), Y(55.3))], GOLD, 1.4, 220)
    line(d, [(X(92), Y(66.7)), (X(308), Y(66.7))], GOLD, 1.4, 220)
    # stair towers down to the promenade
    for tu in (121.0, 177.0, 258.0):
        v_low = pc_b(tu) - 12.0
        rect(d, X(tu - 2.2), Y(67), X(tu + 2.2), Y(v_low), fill=STAIR_LT, outline=INK, width=1.4, r=3)
        n = max(4, int((v_low - 67) / 1.6))
        for k in range(1, n):
            vv = 67 + (v_low - 67) * k / n
            line(d, [(X(tu - 2.2) + 2, Y(vv)), (X(tu + 2.2) - 2, Y(vv))], STEPLINE, 0.9, 200)
        txt(d, X(tu), Y(v_low + 2.2), 'stairs', 'body_b', 6.6, CREAM, 'mm')
    # crescent promenade pier (on piles over the sand)
    u = 88.0
    while u < 312.0:
        u2 = min(312.0, u + 2.0)
        for off0, off1, col in ((-12.0, -4.0, DECK_LT), (-4.0, 12.0, DECK)):
            pts = [(X(u) + 2.5, Y(pc_b(u) + off0) + 3), (X(u2) + 2.5, Y(pc_b(u2) + off0) + 3),
                   (X(u2) + 2.5, Y(pc_b(u2) + off1) + 3), (X(u) + 2.5, Y(pc_b(u) + off1) + 3)]
            if off0 == -12.0:
                poly(d, pts, fill=(0, 0, 0), alpha=70)
        u = u2
    u = 88.0
    while u < 312.0:
        u2 = min(312.0, u + 2.0)
        poly(d, [(X(u), Y(pc_b(u) - 12)), (X(u2), Y(pc_b(u2) - 12)),
                 (X(u2), Y(pc_b(u2) - 4)), (X(u), Y(pc_b(u) - 4))], fill=DECK_LT)
        poly(d, [(X(u), Y(pc_b(u) - 4)), (X(u2), Y(pc_b(u2) - 4)),
                 (X(u2), Y(pc_b(u2) + 12)), (X(u), Y(pc_b(u) + 12))], fill=DECK)
        u = u2
    u = 88.0
    while u < 312.0:
        px = [X(u), Y(pc_b(u) - 12), Y(pc_b(u) + 12)]
        line(d, [(px[0], px[1] + 1), (px[0], px[2] - 1)], (62, 42, 80), 0.8, 120)
        u += 1.3
    for off, col in ((-12.0, (238, 222, 198)), (12.0, (238, 222, 198)), (-4.0, (206, 178, 214))):
        pts = [(X(u), Y(pc_b(u) + off)) for u in range(88, 313, 4)]
        line(d, pts, col, 1.3, 200)
    # shops on the crescent
    for key, u0, u1 in B_SHOPS:
        draw_shop_quad(d, u0, u1, lambda uu: pc_b(uu) - 4.0, 16.0, SHOP[key])
    # sports park on the wide south beach
    sp_cfg = {'box': (310, 342, 90, 152), 'bleachers': (312, 340, 90, 93),
              'courts': [(312, 338, 96, 111, (81, 121, 232), (164, 245, 59), (55, 92, 190)),
                         (314, 330, 116, 127, (81, 121, 232), (255, 140, 220), (55, 92, 190))],
              'rink': (326, 138, 10.5, 7.2),
              'sub': 'full + half basketball · roller rink · bleachers · opens onto the Lido sand',
              'tag_at': (342, 152, 'rb')}
    draw_sports_park(d, sp_cfg)
    # bridges
    draw_two_storey_bridge(d, 148, 154, 55, 142, 'TIDE LINE BRIDGE', 'over the crescent · 87 m from the city', 149.0)
    draw_two_storey_bridge(d, 230, 236, 55, 148, 'THE UNDERTOW', 'over the crescent · 93 m from the city', 155.0)
    draw_two_storey_bridge(d, 280, 286, 55, 158, 'FREERIDE FLYOVER', 'over the south beach · 103 m', 165.0)
    _common_sky(d)
    # labels
    tag(d, X(182), Y(61.4), [('THE UPPER NACRE · y +7.0 m', 'body_b', 8.6, GOLD2),
                               ('12 m boardwalk over the beach · boards + walkers · stair towers at u 121, 177, 258', 'body', 7.0, WHITE)],
        anchor='lm', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)
    tag(d, X(24), Y(63.5), [('NORTH STAIR', 'body_b', 8.2, GOLD2), ('u 16–92 · 7.0 m down to the Artisan Quarter', 'body', 7.0, WHITE)],
        anchor='lm', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)
    tag(d, X(310), Y(63.5), [('SOUTH STAIR', 'body_b', 8.2, GOLD2), ('u 308–342 · down to the sports park', 'body', 7.0, WHITE)],
        anchor='rt', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)
    # quarter tags on the sand seaward of the crescent
    draw_quarter_tags(d, [('artisan', 118, 144)], 122.0)
    draw_quarter_tags(d, [('pop', 216, 280)], 122.0)
    draw_quarter_tags(d, [('water', 286, 308)], 113.0)
    tag(d, X(4), Y(112), [('G1L · COVE PATH (LOWER)', 'body_b', 8.2, MINT),
                           ('black sand → Black Sand Cove → Coonglove & Glass', 'body', 7.2, WHITE)],
        anchor='lm', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)
    tag(d, X(345), Y(170), [('G7L · LIDO SANDS (LOWER)', 'body_b', 8.2, MINT),
                             ('→ existing Lido beach → Freeride Pier skatepark', 'body', 7.2, WHITE)],
        anchor='rb', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)


# ---------- Plan C · The Undercroft ----------
def shore_c(u):
    return smooth([(0, 112), (60, 116), (120, 122), (170, 118), (220, 126), (260, 140), (300, 154), (330, 162), (346, 168)], u)


C_SHOPS = [('bloom', 20, 46), ('circuit', 48, 72), ('frequency', 78, 100), ('afterimage', 102, 124),
           ('ritual', 132, 156), ('unfinished', 158, 182), ('molting', 184, 210), ('pelagic', 220, 248)]

C_BLADES = [(8, 16), (34, 42), (98, 104), (146, 154), (204, 212), (228, 236), (290, 298), (334, 342)]


def draw_c(d, D):
    sh = shore_c
    draw_water(d, sh)
    draw_sand(d, sh, lambda u: 84.0)
    # open boardwalk at y 0
    _deck_strip(d, 16, 334, 75, 84, DECK_LT)
    # mezzanine strip over the covered arcade
    rect(d, X(8), Y(70), X(342), Y(75), fill=ARCADE, outline=GOLD, width=1.4, r=2)
    hatch(d, X(8) + 3, Y(70) + 3, X(342) - 3, Y(75) - 3, gap=9.0, color=(206, 178, 214), alpha=80, width=1.0)
    dashed(d, [(X(8), Y(70)), (X(342), Y(70))], GOLD, 1.3, 6, 4, 220)
    tag(d, X(56), Y(72.5), [('mezzanine y +4.0 over the arcade', 'body_b', 7.8, GOLD2)],
        anchor='mm', fill=INK, outline=GOLD, padx=5, pady=1.8, radius=4, ow=0.9, shadow=False)
    # upper stair flight (the roof of the shops)
    rect(d, X(16), Y(55), X(334), Y(70), fill=STAIR_DK)
    for a, b in step_segments(16, 334, LANES):
        rect(d, X(a), Y(55), X(b), Y(70), fill=STAIR)
        draw_steps(d, a, b, 55, 70, 20)
    for a, b in LANES:
        rect(d, X(a), Y(55), X(b), Y(70), fill=STAIR_LT)
    rect(d, X(16), Y(55), X(334), Y(70), outline=INK, width=1.4)
    # shops tucked under the flight
    for key, u0, u1 in C_SHOPS:
        draw_shop(d, u0, u1, 56, 69, SHOP[key])
    tag(d, X(310), Y(62.5), [('UPPER FLIGHT · y +7.0 → +4.0', 'body_b', 8.2, GOLD2),
                               ('shops under it (u 20–262) · headroom 4.0–7.0 m', 'body', 6.8, WHITE)],
        anchor='mm', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)
    # stair blades at the cross lanes, from the mezzanine to the sand
    for a, b in C_BLADES:
        rect(d, X(a), Y(75), X(b), Y(92), fill=STAIR, outline=INK, width=1.3)
        draw_steps(d, a, b, 75, 92, 27)
    draw_rail(d, 150, 75, 92, 'The Slot Blade Rail', 'r', 80.5)
    # sports park
    sp_cfg = {'box': (268, 338, 98, 152), 'bleachers': (270, 336, 98, 101),
              'courts': [(274, 302, 104, 119, (81, 121, 232), (164, 245, 59), (55, 92, 190)),
                         (306, 322, 104, 115, (81, 121, 232), (255, 140, 220), (55, 92, 190))],
              'rink': (318, 133, 13.0, 7.0),
              'sub': 'full + half basketball · roller rink · bleachers · sand path to the skatepark',
              'tag_at': (336, 93.0, 'rt')}
    draw_sports_park(d, sp_cfg)
    # two-storey bridges
    draw_two_storey_bridge(d, 124, 132, 55, 144, 'TIDE LINE BRIDGE', 'over the beach · 89 m from the city', 151.0)
    draw_two_storey_bridge(d, 248, 254, 55, 146, 'THE UNDERTOW', 'over the south beach · 91 m', 153.0)
    draw_two_storey_bridge(d, 284, 290, 55, 148, 'FREERIDE FLYOVER', 'over the sports park · 93 m', 155.0)
    _common_sky(d)
    # quarter tags
    draw_quarter_tags(d, [('artisan', 20, 124)], 87.4)
    draw_quarter_tags(d, [('pop', 170, 210)], 87.4)
    draw_quarter_tags(d, [('water', 220, 246)], 87.4)
    tag(d, X(4), Y(108), [('G1L · COVE PATH (LOWER)', 'body_b', 8.2, MINT),
                           ('black sand → Black Sand Cove → Coonglove & Glass', 'body', 7.2, WHITE)],
        anchor='lm', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)
    tag(d, X(345), Y(158), [('G7L · LIDO SANDS (LOWER)', 'body_b', 8.2, MINT),
                             ('→ existing Lido beach → Freeride Pier skatepark', 'body', 7.2, WHITE)],
        anchor='rm', fill=GREEN_FILL, outline=GREEN_LINE, padx=5, pady=2.0, lead=1.0, radius=5, ow=1.1)
    tag(d, X(70), Y(80.6), [('UNDER THE STAIR', 'body_b', 8.0, GOLD2), ('boardwalk y 0 · sand starts at v 84', 'body', 7.0, WHITE)],
        anchor='mm', fill=INK, outline=GOLD, padx=5, pady=2.0, lead=1.0, radius=4, ow=1.0)


PLANS = {
    'a': {
        'letter': 'A', 'key': 'a', 'dir': 'a', 'name': 'The Long Stair', 'file': 'lido-mile-map-v2a.png',
        'draw': draw_a, 'shore': shore_a, 'stair_mid': 66, 'prom_mid': 96, 'inner': 108,
        'section': {'u': 190, 'kind': 'long', 'prom': (83, 108), 'inner': 108, 'bridge_v': 94},
        'notes': [
            'One stair for the whole mile: u 10–340, 7.0 m rise over 28 m (two 11 m flights + a 4 m mezzanine at y +3.5).',
            'Promenade: straight pier u 24–292 along v 83–108. All eight shops face the stair; three gaps drop to the sand.',
            'Sand: black at Coonglove & Glass → violet → pink → shell → pale gold at Lido. Shore bends; widest at the sports park.',
            'Bridges: 3 two-storey bridges over the beach at u 94–100, 204–210, 284–290; upper y +7.0 (boards), lower y +3.5 (walk).',
            'Skybridges: Moon Basin (u 8–14, 92 m, y +16.0) and Nacre Riviera (u 270–277, 81 m, y +18.3, onto the board top).',
            'Sports park: Sunset Courts on the south beach — full + half basketball, roller rink, bleachers.',
            'Strongest: one big arrival moment; every shop on one legible line. Risk: a 330 m stair to detail and maintain.',
        ],
    },
    'b': {
        'letter': 'B', 'key': 'b', 'dir': 'b', 'name': 'Twin Stairs & Crescent', 'file': 'lido-mile-map-v2b.png',
        'draw': draw_b, 'shore': shore_b, 'stair_mid': 62, 'prom_mid': 101, 'inner': 118,
        'section': {'u': 190, 'kind': 'crescent', 'prom': (96, 120), 'inner': 120, 'bridge_v': 148},
        'notes': [
            'Two stairs, one crescent: North Stair u 16–92 and South Stair u 308–342. The middle of the bay front is a sea wall.',
            'The Upper Nacre: a 12 m cantilevered boardwalk at y +7.0 (u 92–300, v 55–67) over the beach — the second floor.',
            'Three stair towers (u 121, 177, 258) drop from the boardwalk to the promenade below.',
            'Crescent pier: centreline bows from v 96 to v 108 and back (u 88–312). Shops turn with the curve; sand runs under and around it.',
            'Bridges: 3 two-storey bridges at u 148–154, 230–236, 280–286. Same two skybridges to the landmarks.',
            'Sports park on the wide south beach beside the Lido sand.',
            'Strongest: the bending shoreline and a rideable second floor. Risk: more vertical links and curved shop floors to tune.',
        ],
    },
    'c': {
        'letter': 'C', 'key': 'c', 'dir': 'c', 'name': 'The Undercroft', 'file': 'lido-mile-map-v2c.png',
        'draw': draw_c, 'shore': shore_c, 'stair_mid': 64, 'prom_mid': 80, 'inner': 84,
        'section': {'u': 190, 'kind': 'undercroft', 'prom': (56, 84), 'inner': 84, 'bridge_v': 128},
        'notes': [
            'The undercroft: the top flight (v 55–70, y +7.0 → +4.0) is the roof of the eight shops. Shop fronts open onto a covered arcade.',
            'Mezzanine y +4.0 (v 70–75) runs the whole front; stair blades at the cross lanes drop from it to the boardwalk and sand.',
            'Boardwalk v 75–84 at y 0; sand starts at v 84. Shops are literally under the stairs; headroom 4.0–7.0 m.',
            'Bridges: 3 two-storey bridges at u 124–132, 264–270, 284–290, from the city (y +7.0) and mezzanine (y +4.0).',
            'Same two skybridges: Moon Basin (y +16.0) and Nacre Riviera (y +18.3).',
            'Sports park: Sunset Courts on the south beach, u 268–338.',
            'Strongest: real layers, a rain-day arcade and the strongest “under the stair” read. Risk: shade and headroom for the shops.',
        ],
    },
}
