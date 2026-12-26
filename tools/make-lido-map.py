"""Redraw docs/lido-mile-map.png from the tables in docs/LIDO-MILE-CITY-PLAN.md.

The plan stays the single source. This tool reads the plan's tables (park
ribbon, cross-section, cross streets, gates, lots, sightseeing, ride features,
races, sign boards, walk anchors), draws the two-panel map at 10 px per metre
and writes docs/lido-mile-map.png (2240 x 2760, RGB). Run from anywhere:

    python tools/make-lido-map.py

Needs Pillow and the Georgia, Calibri and Consolas fonts in C:/Windows/Fonts.
Plan only: the picture is a diagram of the plan, not game data.
"""
import math
import os
import re
import sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PLAN = os.path.join(ROOT, 'docs', 'LIDO-MILE-CITY-PLAN.md')
OUT = os.path.join(ROOT, 'docs', 'lido-mile-map.png')

W, H, SS, S = 2240, 2760, 2, 10.0   # final pixels, supersample, pixels per metre

# ---------- palette (pastels on a plum night, CRT feel) ----------
BG = (26, 13, 43)
BAR = (34, 18, 52)
RIBBON = (34, 50, 76)
LINE = (60, 84, 122)
LANE = (74, 47, 94)
FRONT = (74, 48, 85)
PLAZA = (88, 60, 110)
SIDEWALK = (112, 78, 134)
TRAM = (59, 37, 80)
ISLAND = (91, 62, 114)
VIOLET = (159, 127, 196)
TEAL = (76, 128, 143)
TEAL_DK = (47, 95, 115)
SHOULDER = (78, 56, 84)
RAILBAND = (59, 43, 71)
BAY1 = (20, 48, 85)
BAY2 = (22, 53, 94)
BAY3 = (18, 41, 74)
WAVE = (70, 105, 150)
CREAM = (246, 231, 200)
GOLD = (243, 200, 107)
GOLD2 = (255, 216, 107)
INK = (28, 15, 46)
KEYBG = (24, 11, 40)
MINT = (141, 241, 207)
MINT2 = (92, 203, 158)
MINT_DK = (52, 130, 102)
PINK = (255, 95, 168)
LILAC = (185, 167, 201)
WHITE = (237, 227, 208)
GREEN_FILL = (28, 94, 78)
GREEN_LINE = (127, 224, 194)
LOT_COLORS = [(255, 207, 154), (255, 179, 209), (168, 230, 207), (169, 214, 245),
              (255, 229, 154), (212, 184, 245), (255, 181, 158), (190, 225, 220)]

# ---------- fonts ----------
FONT_FILES = {'serif': 'georgia.ttf', 'serif_b': 'georgiab.ttf', 'serif_i': 'georgiai.ttf',
              'serif_bi': 'georgiaz.ttf', 'body': 'calibri.ttf', 'body_b': 'calibrib.ttf',
              'body_i': 'calibrii.ttf', 'body_bi': 'calibriz.ttf', 'mono': 'consola.ttf',
              'mono_b': 'consolab.ttf'}


def find_font_dir():
    for cand in (os.path.join(os.environ.get('WINDIR', ''), 'Fonts'), 'C:/Windows/Fonts'):
        if cand and os.path.isfile(os.path.join(cand, 'georgiab.ttf')):
            return cand
    raise SystemExit('Georgia, Calibri and Consolas fonts not found in C:/Windows/Fonts')


FONT_DIR = find_font_dir()
_fcache = {}


def font(kind, size):
    key = (kind, max(1, round(size * SS)))
    f = _fcache.get(key)
    if f is None:
        f = ImageFont.truetype(os.path.join(FONT_DIR, FONT_FILES[kind]), key[1])
        _fcache[key] = f
    return f


# ---------- read the plan ----------
def find_table(text, marker, max_wait=25):
    """Return the next markdown table after the first line that holds marker."""
    lines = text.splitlines()
    start = None
    for i, ln in enumerate(lines):
        if marker in ln:
            start = i
            break
    if start is None:
        raise ValueError('plan marker not found: %r' % marker)
    for j in range(start, min(len(lines), start + max_wait + 1)):
        if lines[j].startswith('|'):
            rows = []
            k = j
            while k < len(lines) and lines[k].startswith('|'):
                rows.append([c.strip() for c in lines[k].strip().strip('|').split('|')])
                k += 1
            head = rows[0]
            body = [r for r in rows[1:] if not all(set(c) <= set('-: ') for c in r)]
            if any(len(r) != len(head) for r in body):
                raise ValueError('bad table after %r' % marker)
            return [dict(zip(head, r)) for r in body]
    raise ValueError('no table after plan marker: %r' % marker)


def ranges(s):
    """All 'a..b' / 'a -> b' / single 'a' numbers, as (a, b) pairs."""
    out = []
    for m in re.finditer(r'(\d+(?:\.\d+)?)(?:\s*(?:\.\.|->)\s*(\d+(?:\.\d+)?))?', s):
        a = float(m.group(1))
        out.append((a, float(m.group(2)) if m.group(2) else a))
    return out


def first_range(s):
    return ranges(s)[0]


def num(x):
    return ('%.4f' % x).rstrip('0').rstrip('.')


def h1(x):
    """Heights read like the plan: 6.0, 5.4, 2.0, 4.8."""
    return '%.1f' % x


def feature_code(name):
    m = re.search(r'\((H\d+|W\d+)\)', name)
    code = m.group(1) if m else ''
    base = re.sub(r'\s*\((?:H\d+|W\d+)\)', '', name)
    return code, base


def load_plan(path):
    text = open(path, encoding='utf-8').read()
    d = {'text': text}

    m = re.search(r'\*\*Footprint\.\*\*\s*u ([\d.]+)\.\.([\d.]+),\s*v ([\d.]+)\.\.([\d.]+)', text)
    if not m:
        raise ValueError('footprint line not found')
    d['u_max'] = float(m.group(2))
    d['v_sea'] = float(m.group(4))
    m = re.search(r'joined at u (\d+(?:\.\d+)?)', text)
    d['split'] = float(m.group(1)) if m else 204.0
    m = re.search(r'bay, v \d+\.\.(\d+)', text)
    d['bay_to'] = float(m.group(1)) if m else 97.0
    m1 = re.search(r'Split 1 gantry at u (\d+)', text)
    m2 = re.search(r'Split 2 gantry at u (\d+)', text)
    d['splits'] = [float(m1.group(1)), float(m2.group(1))] if (m1 and m2) else [104.0, 204.0]

    # Park ribbon
    d['ribbon'] = []
    for r in find_table(text, "**The park's east edge, from north to south.**"):
        u0, u1 = first_range(r['u (m)'])
        d['ribbon'].append({'name': r['Park landmark'], 'u0': u0, 'u1': u1})

    # Cross-section
    d['xsec'] = []
    for r in find_table(text, '**Typical cross-section (v, metres).**'):
        vc = r['v']
        if vc.endswith('+'):
            v0, v1 = float(vc[:-1]), None
        else:
            v0, v1 = first_range(vc)
        d['xsec'].append({'v0': v0, 'v1': v1, 'band': r['Band'], 'width': r['Width'], 'use': r['Use']})

    # Cross streets
    d['streets'] = []
    for r in find_table(text, '**Cross streets** cut v 2..52.'):
        name = re.sub(r'^[A-F]\s+', '', r['Street']).strip()
        u0, u1 = first_range(r['u (m)'])
        d['streets'].append({'name': name, 'u0': u0, 'u1': u1, 'full': r['Street']})
    d['streets'].sort(key=lambda s: s['u0'])

    # Gates
    d['gates'] = []
    for r in find_table(text, '**Gates.** Every gate is a seam'):
        m = re.match(r'(G\d+)\s+(.*)', r['Gate'])
        where = r['Where in the city']
        mu = re.search(r'u\s*(\d+(?:\.\d+)?)(?:\.\.(\d+(?:\.\d+)?))?', where)
        mv = re.search(r'v\s*(\d+(?:\.\d+)?)\.\.(\d+(?:\.\d+)?)', where)
        if not (m and mu and mv):
            raise ValueError('bad gate row: ' + r['Gate'])
        u0 = float(mu.group(1))
        d['gates'].append({'code': m.group(1), 'name': m.group(2), 'u0': u0,
                           'u1': float(mu.group(2)) if mu.group(2) else u0,
                           'v0': float(mv.group(1)), 'v1': float(mv.group(2)),
                           'opens': r['Opens onto']})

    # Lots
    def lots(marker, row):
        out = []
        for r in find_table(text, marker):
            u0, u1 = first_range(r['u (m)'])
            out.append({'code': r['Code'], 'u0': u0, 'u1': u1, 'name': r['Front'],
                        'what': r['What it is'], 'row': row})
        return out

    d['west'] = lots('### West row, north to south', (10.5, 19.5))
    d['east'] = lots('### East row, north to south', (31.0, 39.0))
    d['lots'] = d['west'] + d['east']

    # Hinge Plaza spots
    d['plaza'] = {}
    for r in find_table(text, '### Hinge Plaza (u 0..34) sightseeing'):
        m = re.search(r'u\s*([\d.]+)\.\.([\d.]+),\s*v\s*([\d.]+)\.\.([\d.]+)', r['u, v'])
        if not m:
            raise ValueError('bad plaza spot: ' + r['Spot'])
        d['plaza'][r['Spot']] = {'u0': float(m.group(1)), 'u1': float(m.group(2)),
                                 'v0': float(m.group(3)), 'v1': float(m.group(4))}

    # More sightseeing
    d['sight'] = {r['Spot']: r['u (m)'] + ' | ' + r['What it is']
                  for r in find_table(text, '### More sightseeing along the mile')}

    def sight_u(name):
        s = d['sight'][name]
        m = re.match(r'\s*([\d.]+)\.\.([\d.]+)', s)
        if not m:
            raise ValueError('no u range for sightseeing spot ' + name)
        return float(m.group(1)), float(m.group(2))

    d['shelters'] = [sight_u('Tram bell and shelter')]
    m = re.search(r'stops u (\d+)\.\.(\d+) and u (\d+)\.\.(\d+)', d['sight']['Tram bell and shelter'])
    if m:
        d['shelters'] += [(float(m.group(1)), float(m.group(2))), (float(m.group(3)), float(m.group(4)))]
    d['diner'] = sight_u('Ding Ding Diner')
    s = d['sight']['The Hairpin Pier']
    m = re.match(r'\s*([\d.]+)\.\.([\d.]+),\s*v\s*([\d.]+)\.\.([\d.]+)', s)
    d['pier'] = {'u0': float(m.group(1)), 'u1': float(m.group(2)), 'v0': float(m.group(3)), 'v1': float(m.group(4))}
    m = re.search(r'semicircle radius ([\d.]+), centre u ([\d.]+), v ([\d.]+)', s)
    d['pier'].update({'r': float(m.group(1)), 'cu': float(m.group(2)), 'cv': float(m.group(3))})
    m = re.search(r'(\d+)\s*m timber pier', s)
    d['pier']['len'] = float(m.group(1)) if m else None
    d['steps'] = sight_u('Lido Steps')
    s = d['sight'].get('The Slot postcard view', '')
    m = re.match(r'\s*([\d.]+)\.\.([\d.]+),\s*v\s*([\d.]+)\.\.([\d.]+)', s)
    d['slot_view'] = {'u0': float(m.group(1)), 'u1': float(m.group(2)),
                      'v0': float(m.group(3)), 'v1': float(m.group(4))} if m else {'u0': 149, 'u1': 151, 'v0': 4, 'v1': 6}

    # Walk anchors
    d['anchors'] = []
    for r in find_table(text, '### Walk anchors and lines'):
        m = re.match(r'\s*([\d.]+),\s*([\d.]+)', r['u, v'])
        d['anchors'].append({'id': r['id'], 'u': float(m.group(1)), 'v': float(m.group(2)),
                             'prompt': r['Prompt']})
    d['stones'] = []
    stone_names = {'lmStoneA': '1/4 stone', 'lmStoneB': '1/2 stone', 'lmStoneC': '3/4 stone'}
    for a in d['anchors']:
        if a['id'] in stone_names:
            d['stones'].append({'u': a['u'], 'v': a['v'], 'label': stone_names[a['id']]})
    d['slot_anchor'] = next((a for a in d['anchors'] if a['id'] == 'lmSlot'), None)
    d['pier_telescope'] = next((a for a in d['anchors'] if a['id'] == 'lmPierTelescope'), None)
    d['pier_plaque'] = next((a for a in d['anchors'] if a['id'] == 'lmPierPlaque'), None)

    # Ride features
    d['features'] = find_table(text, '### Feature table')
    d['hills'], d['walls'], d['rails'], d['roofs'] = [], [], [], {}
    d['start'] = d['finish'] = d['slot'] = d['kick'] = d['drop'] = d['level'] = None
    for f in d['features']:
        typ, code, base = f['Type'], *feature_code(f['Feature'])
        if typ == 'hill':
            u0, u1 = first_range(f['u (m)'])
            h = float(re.search(r'([\d.]+)\s*high', f['Size / height']).group(1))
            d['hills'].append({'code': code, 'name': base, 'u0': u0, 'u1': u1, 'h': h, 'v0': 42.0, 'v1': 50.0})
        elif typ == 'magnet wall':
            u0, u1 = first_range(f['u (m)'])
            h = float(re.search(r'([\d.]+)\s*high', f['Size / height']).group(1))
            mr = re.search(r'([A-Z][a-z]+ Roof)\s+y\s+([\d.]+)', f['Size / height'])
            mx = re.search(r'([A-Z][a-z]+ Roof)\s*\(u\s*([\d.]+)\.\.([\d.]+),\s*v\s*31\.\.39\)', f['Exit'])
            wall = {'code': code, 'name': base, 'u0': u0, 'u1': u1, 'h': h,
                    'v': float(re.search(r'[\d.]+', f['v (m)']).group(0)),
                    'roof': mr.group(1) if mr else '', 'roof_y': float(mr.group(2)) if mr else 0.0}
            d['walls'].append(wall)
            if mx:
                d['roofs'][mx.group(1)] = {'name': mx.group(1), 'u0': float(mx.group(2)),
                                           'u1': float(mx.group(3)),
                                           'y': wall['roof_y']}
        elif typ.startswith('rail'):
            u0, u1 = first_range(f['u (m)'])
            if 'loop' in typ:
                mv = re.search(r'([\d.]+)\s+at the ends, legs at ([\d.]+) and ([\d.]+), arc to v ([\d.]+)', f['v (m)'])
                ml = re.search(r'y\s*([\d.]+),\s*([\d.]+)\s+near the far end, about\s+([\d.]+)\s*m long', f['Size / height'])
                label = ('rail y %s–%s · about %s m long' % (num(float(ml.group(1))), num(float(ml.group(2))),
                                                           num(float(ml.group(3))))) if ml else f['Size / height']
                d['rails'].append({'name': base, 'kind': 'loop', 'u0': u0, 'u1': u1,
                                   'v': float(mv.group(1)), 'leg0': float(mv.group(2)),
                                   'leg1': float(mv.group(3)), 'v_arc': float(mv.group(4)),
                                   'label': label})
            else:
                mv = re.search(r'([\d.]+)\s*->\s*([\d.]+)', f['v (m)'])
                v0 = float(mv.group(1)) if mv else float(re.search(r'([\d.]+)', f['v (m)']).group(1))
                v1 = float(mv.group(2)) if mv else v0
                dips = {'one': 1, 'two': 2, 'three': 3, 'four': 4}
                md = re.search(r'(one|two|three|four)\s+shallow dips', f['Size / height'])
                d['rails'].append({'name': base, 'kind': 'rail', 'u0': u0, 'u1': u1, 'v0': v0, 'v1': v1,
                                   'dips': dips[md.group(1)] if md else 0, 'size': f['Size / height']})
        elif typ == 'roof gap':
            u0, u1 = first_range(f['u (m)'])
            v0, v1 = first_range(f['v (m)'])
            gap = float(re.search(r'([\d.]+)\s*m gap', f['Size / height']).group(1))
            up = re.search(r'([\d.]+)\s+up to\s+([\d.]+)', f['Size / height'])
            d['slot'] = {'u0': u0, 'u1': u1, 'v0': v0, 'v1': v1, 'gap': gap,
                         'up': (up.group(1) + '→' + up.group(2)) if up else ''}
        elif typ == 'two wedges':
            rs = ranges(f['u (m)'])
            v0, v1 = first_range(f['v (m)'])
            gap = float(re.search(r'([\d.]+)\s*m gap', f['Size / height']).group(1))
            d['kick'] = {'a': rs[0], 'b': rs[1], 'v0': v0, 'v1': v1, 'gap': gap}
        elif typ == 'roof drop':
            u0, u1 = first_range(f['u (m)'])
            d['drop'] = {'u0': u0, 'u1': u1, 'drop': float(re.search(r'([\d.]+)\s*drop', f['Size / height']).group(1))}
        elif typ == 'flush tracks':
            u0, u1 = first_range(f['u (m)'])
            v0, v1 = first_range(f['v (m)'])
            d['level'] = {'u0': u0, 'u1': u1, 'v0': v0, 'v1': v1}
        elif typ == 'gantry':
            u0, u1 = first_range(f['u (m)'])
            v0, v1 = first_range(f['v (m)'])
            g = {'u': u0, 'v0': v0, 'v1': v1, 'name': base}
            if 'start' in base.lower():
                d['start'] = g
            else:
                d['finish'] = g
    gs = next((l for l in d['lots'] if l['code'] == 'GS'), None)
    m = re.search(r'Pit Roof u ([\d.]+)\s*\(y ([\d.]+)\)', ' '.join(f['Exit'] for f in d['features']))
    if gs and m:
        d['roofs']['Pit Roof'] = {'name': 'Pit Roof', 'u0': gs['u0'] - 1.0, 'u1': gs['u1'] + 1.0,
                                  'y': float(m.group(2))}
    for lm in d['ribbon']:
        if lm['name'].lower().startswith('gap'):
            d['ribbon_gap'] = lm
    d.setdefault('ribbon_gap', None)

    # Races and sign boards (one row can list several board ids, e.g. the three sector boards)
    d['races'] = find_table(text, '### The three races')
    d['signs'] = find_table(text, '### New sign-art boards')
    d['n_boards'] = sum(len([x for x in s['Id'].split(',') if x.strip()]) for s in d['signs'])
    d['live_boards'] = sum(len([x for x in s['Id'].split(',') if x.strip()])
                           for s in d['signs'] if s['Kind'].lower().startswith('live'))
    d['shopfronts'] = sum(1 for l in d['lots'] if l['code'] not in ('P', 'GS'))
    return d


# ---------- drawing helpers (all coordinates in final px) ----------
def c4(c, a=255):
    return (c[0], c[1], c[2], a)


def rect(d, x0, y0, x1, y1, fill=None, outline=None, width=1.0, r=0.0, alpha=255):
    if x1 < x0:
        x0, x1 = x1, x0
    if y1 < y0:
        y0, y1 = y1, y0
    box = [x0 * SS, y0 * SS, x1 * SS, y1 * SS]
    w = max(1, int(round(width * SS)))
    f = c4(fill, alpha) if fill else None
    o = c4(outline) if outline else None
    if r > 0:
        rr = min(r * SS, (box[2] - box[0]) / 2, (box[3] - box[1]) / 2)
        d.rounded_rectangle(box, radius=rr, fill=f, outline=o, width=w)
    else:
        d.rectangle(box, fill=f, outline=o, width=w)


def line(d, pts, fill, width=1.0, alpha=255):
    d.line([(x * SS, y * SS) for x, y in pts], fill=c4(fill, alpha),
           width=max(1, int(round(width * SS))), joint='curve')


def dashed(d, pts, fill, width=1.2, dash=5.0, gap=4.0, alpha=255):
    """Dashed polyline; dash and gap in final px along each segment."""
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        dx, dy = xb - xa, yb - ya
        ln = (dx * dx + dy * dy) ** 0.5
        if ln < 1e-6:
            continue
        ux, uy = dx / ln, dy / ln
        pos = 0.0
        while pos < ln:
            e = min(pos + dash, ln)
            line(d, [(xa + ux * pos, ya + uy * pos), (xa + ux * e, ya + uy * e)], fill, width, alpha)
            pos = e + gap


def circle(d, cx, cy, r, fill=None, outline=None, width=1.0, alpha=255):
    box = [(cx - r) * SS, (cy - r) * SS, (cx + r) * SS, (cy + r) * SS]
    d.ellipse(box, fill=c4(fill, alpha) if fill else None,
              outline=c4(outline) if outline else None, width=max(1, int(round(width * SS))))


def ellipse(d, cx, cy, rx, ry, fill=None, outline=None, width=1.0, alpha=255):
    box = [(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS]
    d.ellipse(box, fill=c4(fill, alpha) if fill else None,
              outline=c4(outline) if outline else None, width=max(1, int(round(width * SS))))


def poly(d, pts, fill=None, outline=None, width=1.0, alpha=255):
    pp = [(x * SS, y * SS) for x, y in pts]
    if fill:
        d.polygon(pp, fill=c4(fill, alpha))
    if outline:
        d.line(pp + [pp[0]], fill=c4(outline), width=max(1, int(round(width * SS))), joint='curve')


def arc(d, cx, cy, rx, ry, a0, a1, fill, width=1.5, alpha=255):
    d.arc([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], a0, a1,
          fill=c4(fill, alpha), width=max(1, int(round(width * SS))))


def text_w(d, s, kind, size, spacing=0.0):
    f = font(kind, size)
    if spacing <= 0:
        return d.textlength(s, font=f) / SS
    return sum(d.textlength(ch, font=f) / SS for ch in s) + spacing * (len(s) - 1)


def txt(d, x, y, s, kind='body', size=10, fill=CREAM, anchor='la', spacing=0.0, alpha=255):
    f = font(kind, size)
    col = c4(fill, alpha)
    if spacing <= 0:
        d.text((x * SS, y * SS), s, font=f, fill=col, anchor=anchor)
        return text_w(d, s, kind, size)
    ws = [d.textlength(ch, font=f) / SS for ch in s]
    total = sum(ws) + spacing * (len(s) - 1)
    h, v = anchor[0], anchor[1] if len(anchor) > 1 else 'a'
    if h == 'm':
        x -= total / 2
    elif h == 'r':
        x -= total
    for ch, w in zip(s, ws):
        d.text((x * SS, y * SS), ch, font=f, fill=col, anchor='l' + v)
        x += w + spacing
    return total


def vtxt(d, cx, cy, s, kind='body_b', size=10, fill=CREAM, spacing=0.0):
    """Vertical text reading bottom to top, centred at (cx, cy)."""
    w = text_w(d, s, kind, size, spacing)
    tile_w, tile_h = int((w + 10) * SS), int((size * 1.7 + 4) * SS)
    tile = Image.new('RGBA', (tile_w, tile_h), (0, 0, 0, 0))
    td = ImageDraw.Draw(tile, 'RGBA')
    txt(td, 5, (tile_h / SS) / 2, s, kind, size, fill, anchor='lm', spacing=spacing)
    rot = tile.rotate(90, expand=True)
    d._image.alpha_composite(rot, (int(cx * SS - rot.width / 2), int(cy * SS - rot.height / 2)))


def wrap(d, s, kind, size, max_w, spacing=0.0):
    lines, cur = [], ''
    for word in s.split():
        trial = (cur + ' ' + word).strip()
        if cur and text_w(d, trial, kind, size, spacing) > max_w:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def fit_text(d, s, kind, max_w, max_h, sizes, spacing=0.0, lead=1.17):
    """Largest size whose wrapped lines fit the box."""
    for sz in sizes:
        lines = wrap(d, s, kind, sz, max_w, spacing)
        hh = len(lines) * sz * lead
        if hh <= max_h and all(text_w(d, ln, kind, sz, spacing) <= max_w + 2 for ln in lines):
            return sz, lines, hh
    sz = sizes[-1]
    lines = wrap(d, s, kind, sz, max_w, spacing)
    return sz, lines, len(lines) * sz * lead


def tag(d, x, y, parts, anchor='mm', fill=INK, outline=GOLD, padx=5.0, pady=2.4, lead=1.6,
        radius=4.0, ow=1.1, alpha=240, shadow=True):
    """Boxed label. parts = [(text, font kind, size, color[, spacing]), ...]."""
    ws = [text_w(d, p[0], p[1], p[2], p[4] if len(p) > 4 else 0) for p in parts]
    hs = [p[2] * 1.2 for p in parts]
    w = max(ws) + 2 * padx
    h = sum(hs) + lead * (len(parts) - 1) + 2 * pady
    hx, hy = anchor[0], anchor[1] if len(anchor) > 1 else 'm'
    x0 = x - w / 2 if hx == 'm' else (x - w if hx == 'r' else x)
    y0 = y - h / 2 if hy == 'm' else (y - h if hy == 'b' else y)
    if shadow:
        rect(d, x0 + 1.2, y0 + 2.0, x0 + w + 1.2, y0 + h + 2.0, fill=(0, 0, 0), r=radius, alpha=110)
    rect(d, x0, y0, x0 + w, y0 + h, fill=fill, outline=outline, width=ow, r=radius, alpha=alpha)
    cy = y0 + pady
    for p, sz, hh in zip(parts, hs, hs):
        sp = p[4] if len(p) > 4 else 0
        txt(d, x0 + w / 2, cy + hh / 2, p[0], p[1], p[2], p[3], anchor='mm', spacing=sp)
        cy += hh + lead
    return x0, y0, x0 + w, y0 + h


def hatch(d, x0, y0, x1, y1, gap=7.5, color=WHITE, alpha=92, width=1.3):
    """Diagonal '/' hatch clipped to the box."""
    c = x0 + y0
    while c < x1 + y1:
        xa, xb = max(x0, c - y1), min(x1, c - y0)
        if xb - xa > 1.0:
            line(d, [(xa, c - xa), (xb, c - xb)], color, width, alpha)
        c += gap


def pack_items(d, items, sep, kind, size, max_w):
    lines, cur = [], ''
    for it in items:
        trial = (cur + sep + it) if cur else it
        if cur and text_w(d, trial, kind, size) > max_w:
            lines.append(cur)
            cur = it
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


# ---------- header, footer, panel bars ----------
def draw_header(d, D):
    txt(d, 62, 28, 'THE LIDO MILE', 'serif_b', 62, CREAM, 'la', spacing=1.6)
    txt(d, 64, 106, ('CITY FLOOR PLAN · PARK EDGE TO THE BAY · u 0 – %s m · v 0 – %s m + bay'
                     % (num(D['u_max']), num(D['v_sea']))), 'body_b', 12.5, GOLD, 'la', spacing=2.0)
    txt(d, 64, 128, ('Drawn map for docs/LIDO-MILE-CITY-PLAN.md · 25 Dec 2026 · plan only, not built · '
                     'to scale: 10 px = 1 m, grid 10 m (bold 50 m)'), 'body', 11.5, LILAC, 'la', spacing=0.25)
    line(d, [(62, 150), (2100, 150)], (86, 62, 58), 1.4)

    # compass and notes, top right
    notes = ['top = park edge (west)', 'bottom = the bay (east)', 'left = Hinge (north)', 'right = Lido (south)']
    for i, s in enumerate(notes):
        txt(d, 2014, 25 + i * 16.5, s, 'body', 10.8, LILAC, 'ra')
    cx, cy, r = 2098, 58, 33
    circle(d, cx, cy, r, fill=None, outline=(176, 150, 120), width=1.6)
    circle(d, cx, cy, r - 4.0, fill=None, outline=(96, 74, 104), width=1.0)
    line(d, [(cx - r + 5, cy), (cx + r - 5, cy)], (176, 150, 120), 1.2)
    line(d, [(cx, cy - r + 5), (cx, cy + r - 5)], (176, 150, 120), 1.2)
    poly(d, [(cx - r + 2, cy), (cx - r + 13, cy - 5.5), (cx - r + 13, cy + 5.5)], GOLD)
    for s, dx, dy in (('W', 0, -r - 11), ('N', -r - 10, 0), ('S', r + 10, 0), ('E', 0, r + 11)):
        txt(d, cx + dx, cy + dy, s, 'body_b', 11.5, GOLD, 'mm')
    # scale bar: 20 m = 200 px in four 5 m blocks
    bx, by = 1984, 122
    for i in range(4):
        rect(d, bx + i * 50, by, bx + (i + 1) * 50, by + 9, fill=CREAM if i % 2 == 0 else GOLD,
             outline=INK, width=0.8)
    for i, lab in ((0, '0'), (2, '10 m'), (4, '20 m')):
        txt(d, bx + i * 50, by + 20, lab, 'body_b', 10, CREAM, 'mm')


def draw_footer(d):
    s = ('THE LIDO MILE · drawn map pass, 25 Dec 2026 · source: docs/LIDO-MILE-CITY-PLAN.md · '
         'plan only: no game code, data or test changed · not built, so nothing to see in a game browser yet')
    txt(d, 64, 2738, s, 'body', 11, (154, 134, 174), 'lm', spacing=0.2)


def panel_defs(D):
    return [
        {'i': 1, 'u0': 0.0, 'u1': D['split'], 'bar': (62, 152, 2102, 191), 'ry': (200, 434), 'v0': 437,
         'sub': 'Hinge Plaza, Nook Row, Tram Row, The Slot, Signal Row', 'cont': 'continues on Panel 2 →'},
        {'i': 2, 'u0': D['split'], 'u1': D['u_max'], 'bar': (62, 1438, 1491, 1477), 'ry': (1486, 1721), 'v0': 1724,
         'sub': 'Bowl Lane, Pit Stop, Motel Row, Lido Landing, Lido Gate', 'cont': ''},
    ]


def draw_bar(d, P):
    x0, y0, x1, y1 = P['bar']
    rect(d, x0, y0, x1, y1, fill=BAR, outline=(110, 84, 120), width=1.4, r=8)
    w = txt(d, x0 + 18, (y0 + y1) / 2, 'PANEL %d' % P['i'], 'serif_b', 20, GOLD, 'lm')
    txt(d, x0 + 24 + w, (y0 + y1) / 2 + 0.5, '· u %s – %s m · %s' % (num(P['u0']), num(P['u1']), P['sub']),
        'body_b', 13.5, (235, 203, 139), 'lm')
    if P['cont']:
        txt(d, x1 - 16, (y0 + y1) / 2, P['cont'], 'body_b', 12, (235, 203, 139), 'rm')


# ---------- ribbon ----------
def ribbon_label(name):
    s = re.sub(r'\(x [^)]*?,\s*(h [\d.]+)\)', r'(\1)', name)
    s = re.sub(r'\s*\((?:x|z)\s[^)]*\)', '', s)
    s = s.replace('; square pool rim at x 97.5', ' · square pool rim x 97.5')
    s = s.replace('East giant hill, Lantern rolling street', 'East giant hill · Lantern rolling street')
    return s.strip()


def ribbon_color(name):
    n = name.lower()
    if 'tower' in n:
        return (108, 96, 158)
    if 'pier' in n:
        return (140, 112, 92)
    if 'hill' in n:
        return (72, 146, 124)
    if 'plaza' in n or 'pool' in n:
        return (86, 140, 190)
    if 'motel' in n:
        return (176, 126, 156)
    if 'ramp' in n:
        return (158, 132, 84)
    if 'beach' in n:
        return (184, 160, 110)
    return (108, 96, 158)


def draw_ribbon(d, D, P, X, Y):
    rx0, rx1 = X(P['u0']), X(P['u1'])
    ry0, ry1 = P['ry']
    rect(d, rx0, ry0, rx1, ry1, fill=RIBBON, outline=LINE, width=1.4, r=6)
    # ribbon grid
    u = (int(P['u0']) // 10 + 1) * 10.0
    while u < P['u1']:
        a = 26 if u % 50 == 0 else 11
        line(d, [(X(u), ry0 + 3), (X(u), ry1 - 3)], WHITE, 0.8, a)
        u += 10.0
    txt(d, rx0 + 12, ry0 + 13, 'PARK RIBBON · FREERIDE PIER EAST EDGE', 'body_b', 10.5, (124, 159, 203), 'lm', spacing=1.5)

    box_top, box_bot = ry0 + 21, ry0 + 102
    for lm in D['ribbon']:
        if lm['u1'] <= P['u0'] or lm['u0'] >= P['u1'] or lm['name'].lower().startswith('gap'):
            continue
        bx0, bx1 = max(rx0 + 4, X(lm['u0'])), min(rx1 - 4, X(lm['u1']))
        if bx1 - bx0 < 6:
            continue
        col = ribbon_color(lm['name'])
        rect(d, bx0, box_top, bx1, box_bot, fill=col, outline=(20, 34, 58), width=1.5, r=7)
        cx, mid = (bx0 + bx1) / 2, (box_top + box_bot) / 2
        n = lm['name'].lower()
        if 'tower' in n:
            line(d, [(cx, box_top + 9), (cx, box_bot - 9)], (170, 158, 222), 1.6, 150)
        elif 'hill' in n:
            for dx in (-22, 4):
                arc(d, cx + dx, mid, 12, 7, 200, 340, (150, 212, 188), 1.8, 220)
        elif bx1 - bx0 > 40:
            line(d, [(bx0 + 8, mid), (bx1 - 8, mid)], (255, 255, 255), 1.0, 26)
        if lm['u0'] < P['u0']:
            continue   # label only on the panel where the landmark starts
        start_x = bx0 if lm['u0'] >= P['u0'] else rx0 + 8
        wrap_w = max(60.0, min(max(bx1 - bx0 + 50, 110.0), rx1 - start_x - 8))
        tc = min(max(cx, start_x + 30), rx1 - 8 - 30)
        sz, lines, hh = fit_text(d, ribbon_label(lm['name']), 'body_b', wrap_w, 50, [11, 10.5, 10, 9.5, 9, 8.5, 8])
        yy = box_bot + 9
        for ln in lines:
            txt(d, tc, yy + sz * 0.6, ln, 'body_b', sz, WHITE, 'mm')
            yy += sz * 1.22


def draw_ribbon_gates(d, D, P, X, Y):
    rx0, rx1 = X(P['u0']), X(P['u1'])
    ry0, ry1 = P['ry']
    for g in D['gates']:
        if g['code'] == 'G1' or g['u1'] <= P['u0'] or g['u0'] >= P['u1']:
            continue
        cx = X((g['u0'] + g['u1']) / 2)
        py = ry1 - 52
        line(d, [(cx, ry0 + 4), (cx, py - 4)], (72, 100, 140), 1.0, 190)
        label = '%s %s' % (g['code'], g['name'])
        tw = text_w(d, label, 'body_b', 11, 0.3)
        half = tw / 2 + 9
        if cx - half < rx0 + 4:
            cx = rx0 + 4 + half
        if cx + half > rx1 - 4:
            cx = rx1 - 4 - half
        tag(d, cx, py, [(label, 'body_b', 11, MINT, 0.3)], anchor='mm', fill=GREEN_FILL,
            outline=GREEN_LINE, padx=8, pady=3.2, radius=9, ow=1.4)
        gx = X((g['u0'] + g['u1']) / 2)
        poly(d, [(gx - 7, ry1 - 12), (gx + 7, ry1 - 12), (gx, P['v0'] - 1)], MINT, outline=INK, width=0.8)


# ---------- map body ----------
def draw_waves(d, D, P, X, Y):
    rows = [58.0, 62.5, 67.0, 71.5, 76.0, 80.5, 85.0, 89.5, 94.0]
    keep = [(0, 41, 59, 70), (46, 84, 60, 71), (2, 20, 55.5, 60.5)]
    if P['i'] == 2:
        keep.append((D['pier']['u0'] - 3, D['u_max'], 50, 94))
    for ri, v in enumerate(rows):
        u = P['u0'] + 3.2 + (ri * 5.9) % 9.0
        while u < P['u1'] - 2.5:
            blocked = any(a <= u <= c and b <= v <= e for a, b, c, e in keep)
            if not blocked:
                arc(d, X(u), Y(v), 9, 4.5, 200, 340, WAVE, 1.4, 210)
            u += 10.7 + ((ri * 7 + int(u * 3)) % 5) * 1.35


def draw_bands(d, D, P, X, Y):
    x0, x1 = X(P['u0']), X(P['u1'])
    bands = [(0, 2, FRONT), (2, 8, LANE), (8, 10.5, SIDEWALK), (10.5, 19.5, LANE),
             (19.5, 28.5, TRAM), (28.5, 31, SIDEWALK), (31, 39, LANE),
             (39, 42, TEAL), (42, 50, TEAL_DK), (50, 52, TEAL),
             (52, 53, RAILBAND), (53, D['v_sea'], SHOULDER),
             (D['v_sea'], 66, BAY1), (66, 74, BAY2), (74, D['bay_to'], BAY3)]
    for a, b, col in bands:
        rect(d, x0, Y(a), x1, Y(b), fill=col)
    # map grid: 10 m light, 50 m bold
    u = (int(P['u0']) // 10 + 1) * 10.0
    while u < P['u1']:
        a = 22 if u % 50 == 0 else 9
        line(d, [(X(u), Y(0)), (X(u), Y(D['bay_to']))], WHITE, 0.8, a)
        u += 10.0
    v = 10.0
    while v < D['bay_to']:
        a = 22 if v % 50 == 0 else 9
        line(d, [(x0, Y(v)), (x1, Y(v))], WHITE, 0.8, a)
        v += 10.0
    # frontage top line and sea rail
    line(d, [(x0, Y(0)), (x1, Y(0))], (233, 189, 98), 2.2)
    pier_u0, pier_u1 = D['pier']['u0'], D['pier']['u1']
    sx0, sx1 = x0, x1
    if P['i'] == 2 and pier_u1 > P['u0'] and pier_u0 < P['u1']:
        line(d, [(sx0, Y(52)), (max(sx0, X(pier_u0)), Y(52))], (233, 189, 98), 2.2)
        line(d, [(min(sx1, X(pier_u1)), Y(52)), (sx1, Y(52))], (233, 189, 98), 2.2)
    else:
        line(d, [(sx0, Y(52)), (sx1, Y(52))], (233, 189, 98), 2.2)


def draw_overlays(d, D, P, X, Y):
    if P['i'] == 1:
        st0 = D['streets'][0]['u0'] if D['streets'] else 34.0
        rect(d, X(0), Y(2), X(st0), Y(39), fill=PLAZA, r=3)
        txt(d, X(2.0), Y(4.3), 'HINGE PLAZA', 'body_b', 12, CREAM, 'lm', spacing=2.6)
        txt(d, X(st0 - 2.0), Y(4.3), 'u 0–%s' % num(st0), 'body', 9.5, (220, 205, 235), 'rm')
    else:
        st0 = min(D['steps'][0], D['u_max']) if D.get('steps') else 334.0
        rect(d, X(st0), Y(2), X(P['u1']), Y(39), fill=PLAZA, r=3)
        cx = X((st0 + D['u_max']) / 2 + 0.4)
        txt(d, cx, Y(19.6), 'LIDO', 'serif_b', 21, CREAM, 'mm', spacing=1.8)
        txt(d, cx, Y(24.3), 'STEPS', 'serif_b', 21, CREAM, 'mm', spacing=1.8)
        # compass rose and finish bell
        rx, ry = X(st0 + 7.4), Y(32.2)
        circle(d, rx, ry, 20, fill=(40, 26, 58), outline=GOLD, width=1.6)
        circle(d, rx, ry, 13, fill=None, outline=(150, 120, 80), width=1.0)
        line(d, [(rx - 14, ry), (rx + 14, ry)], GOLD, 1.2)
        line(d, [(rx, ry - 14), (rx, ry + 12)], GOLD, 1.2)
        poly(d, [(rx, ry - 22), (rx - 4, ry - 12), (rx + 4, ry - 12)], GOLD)
        txt(d, rx, ry - 34, 'N', 'body_b', 9, GOLD, 'mm')


def draw_streets(d, D, P, X, Y):
    for st in D['streets']:
        if st['u1'] <= P['u0'] or st['u0'] >= P['u1']:
            continue
        a, b = max(st['u0'], P['u0']), min(st['u1'], P['u1'])
        rect(d, X(a), Y(2), X(b), Y(52), fill=LANE)
        line(d, [(X(a), Y(2)), (X(a), Y(52))], (40, 24, 60), 1.0, 160)
        line(d, [(X(b), Y(2)), (X(b), Y(52))], (40, 24, 60), 1.0, 160)
        u0, u1 = st['u0'], st['u1']
        cx = X((u0 + u1) / 2)
        if abs(u0 - 0) > 0.01 and st['name'] != 'The Slot':   # plaza heading and the view plate own those tops
            sz, _, _ = fit_text(d, st['name'].upper(), 'body_b', (b - a) * S - 6, 12, [10.5, 9.5, 8.5])
            txt(d, cx, Y(4.9), st['name'].upper(), 'body_b', sz, CREAM, 'mm', spacing=1.2)
        vtxt(d, cx, Y(45.8), st['name'].upper(), 'body_b', 10.5, CREAM, spacing=1.8)
        txt(d, cx, Y(49.9), '%s m' % num(u1 - u0), 'body', 7.5, (220, 205, 235), 'mm')


def draw_tram(d, D, P, X, Y):
    x0, x1 = X(P['u0']), X(P['u1'])
    # tracks u 22..332
    a, b = max(22.0, P['u0']), min(332.0, P['u1'])
    if b > a:
        for v in (21.6, 26.4):
            line(d, [(X(a), Y(v)), (X(b), Y(v))], VIOLET, 1.8, 235)
            u = 22.0
            while u <= 332.0:
                if P['u0'] <= u <= P['u1']:
                    line(d, [(X(u), Y(v - 0.85)), (X(u), Y(v + 0.85))], VIOLET, 1.3, 175)
                u += 1.0
        for v in (21.6, 26.4):
            if P['i'] == 1:
                rect(d, X(21.2), Y(v - 0.9), X(22.0), Y(v + 0.9), fill=GOLD, outline=INK, width=0.8, r=1)
    # stop islands v 23.2..25.6
    islands = [(24.0, 33.8), (104.0, 146.0), (154.0, 204.0), (236.0, 250.0), (264.0, 288.0)]
    for a0, a1 in islands:
        if a1 <= P['u0'] or a0 >= P['u1']:
            continue
        aa, bb = max(a0, P['u0']), min(a1, P['u1'])
        rect(d, X(aa), Y(23.2), X(bb), Y(25.6), fill=ISLAND, outline=VIOLET, width=1.1, r=10)
        u = (int(aa) // 2 + 1) * 2.0
        while u < bb - 0.5:
            line(d, [(X(u), Y(23.8)), (X(u), Y(25.0))], VIOLET, 0.9, 90)
            u += 2.0
    # shelter pills
    for i, (s0, s1) in enumerate(D['shelters']):
        if s1 <= P['u0'] or s0 >= P['u1']:
            continue
        label = ('tram stop · shelter %s–%s' % (num(s0), num(s1))) if i == 0 else 'empty shelter'
        cx = X((s0 + s1) / 2)
        tag(d, cx, Y(24.4), [(label, 'mono', 8.2, (232, 216, 248), 0.1)], anchor='mm', fill=(78, 54, 102),
            outline=VIOLET, padx=8, pady=2.6, radius=8, ow=1.1, shadow=False)
    # Ding Ding Diner tram on the west track
    d0, d1 = D['diner']
    if d1 > P['u0'] and d0 < P['u1']:
        rect(d, X(d0), Y(20.0), X(d1), Y(22.9), fill=(255, 179, 209), outline=INK, width=1.5, r=4)
        txt(d, X((d0 + d1) / 2), Y(21.15), 'Ding Ding Diner', 'body_b', 8.4, INK, 'mm')
        txt(d, X((d0 + d1) / 2), Y(22.15), 'walk in from the island', 'body_i', 6.8, INK, 'mm')
        # tram number 12 on a little tag above the diner car
        tx = X(d0 + 8.6)
        tag(d, tx, Y(19.86), [('12', 'mono_b', 7.2, INK)], anchor='mm', fill=(212, 184, 245), outline=INK,
            padx=3.6, pady=1.2, radius=2.5, ow=0.9, shadow=False)
        line(d, [(tx, Y(20.4)), (X(d0 + 10.2), Y(21.3))], (212, 184, 245), 1.3, 220)
    # tram street caption
    cap = (66.0 if P['i'] == 1 else 315.0)
    if P['u0'] < cap < P['u1']:
        txt(d, X(cap), Y(24.4), 'TRAM STREET', 'body_b', 10.5, CREAM, 'mm', spacing=3.2)


def lot_color(i):
    return LOT_COLORS[i % len(LOT_COLORS)]


def lot_layout(D, P, X, Y):
    """Boxes for the lots that touch this panel (labels come later, above rails)."""
    out, idx = [], 0
    roofs = list(D['roofs'].values())
    for lot in D['lots']:
        ci = idx
        idx += 1
        if lot['u1'] <= P['u0'] or lot['u0'] >= P['u1']:
            continue
        v0, v1 = lot['row']
        a, b = max(lot['u0'], P['u0']), min(lot['u1'], P['u1'])
        x0, y0, x1, y1 = X(a) + 1.5, Y(v0) + 1.5, X(b) - 1.5, Y(v1) - 1.5
        if x1 - x0 < 4:
            continue
        col = (101, 70, 124) if lot['code'] == 'P' else ((212, 184, 245) if lot['code'] == 'GS' else lot_color(ci))
        hatched = False
        if v0 >= 31.0:
            for rf in roofs:      # roof deck for east-row lots under a roof
                if lot['u0'] >= rf['u0'] - 0.01 and lot['u1'] <= rf['u1'] + 0.01:
                    hatched = True
                    break
        out.append({'lot': lot, 'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1, 'col': col, 'hatched': hatched})
    return out


def draw_lot_boxes(d, layout):
    for g in layout:
        lot, x0, y0, x1, y1 = g['lot'], g['x0'], g['y0'], g['x1'], g['y1']
        rect(d, x0 + 2.2, y0 + 2.6, x1 + 2.2, y1 + 2.6, fill=(0, 0, 0), r=4, alpha=95)
        rect(d, x0, y0, x1, y1, fill=g['col'], outline=INK, width=1.6, r=4)
        if g['hatched']:
            hatch(d, x0 + 2, y0 + 2, x1 - 2, y1 - 2, gap=7.2, alpha=96, width=1.2)
        if lot['code'] == 'GS':
            rect(d, x0 + 2, y0 + 2, x1 - 2, y1 - 2, outline=(233, 189, 98), width=1.2, r=3, alpha=190)
        if lot['code'] == 'P':
            for dx in (0.20, 0.38, 0.56):
                line(d, [(x0 + dx * (x1 - x0), y1 - 7), (x0 + (dx + 0.20) * (x1 - x0), y1 - 24)], (255, 246, 225), 2.2, 225)


def draw_lot_labels(d, layout):
    for g in layout:
        lot, x0, y0, x1, y1 = g['lot'], g['x0'], g['y0'], g['x1'], g['y1']
        txt(d, x0 + 5, y0 + 4.2, lot['code'], 'body_b', 8.6, INK, 'la')
        bottom_extra = 0.0
        caption = ''
        if lot['code'] == 'P':
            bottom_extra = 20.0
        if lot['code'] == 'PS':
            m = re.search(r'open flat bay \(u ([\d.]+)\.\.([\d.]+)\)', lot['what'])
            if m:
                caption = 'open bay u %s–%s' % (num(float(m.group(1))), num(float(m.group(2))))
                bottom_extra = 13.0
        if lot['code'] == 'GS':
            caption = 'bleachers above'
            bottom_extra = 12.0
        max_w = x1 - x0 - 10
        max_h = y1 - y0 - 17 - bottom_extra
        sz, lines, hh = fit_text(d, lot['name'], 'body_b', max_w, max_h, [10.6, 10.2, 9.8, 9.4, 9.0, 8.6, 8.2, 7.8, 7.4, 7.0])
        ty = y0 + 12.5 + max(0.0, (max_h - hh) / 2)
        for ln in lines:
            txt(d, (x0 + x1) / 2, ty + sz * 0.58, ln, 'body_b', sz, INK, 'mm')
            ty += sz * 1.17
        if caption:
            txt(d, (x0 + x1) / 2, y1 - 7.5, caption, 'body_i', 7.6, INK, 'mm')


def draw_plaza_items(d, D, P, X, Y):
    if P['i'] != 1:
        return
    sp = D['plaza']
    order = [("World's Largest Receipt", "World's Largest Receipt"), ('Board rack', 'Board rack'),
             ('City map board', 'City map board'), ('The Hinge', 'The Hinge'),
             ('The Last Shop Before the City', 'Last Shop kiosk'), ('Pigeon Clocktower', 'Pigeon Clocktower')]
    r = sp["World's Largest Receipt"]
    # receipt (cream strip)
    rx0, ry0, rx1, ry1 = X(r['u0']), Y(r['v0']), X(r['u1']), Y(r['v1'])
    rect(d, rx0 + 1.5, ry0 + 2, rx1 + 1.5, ry1 + 2, fill=(0, 0, 0), r=3, alpha=90)
    rect(d, rx0, ry0, rx1, ry1, fill=(255, 243, 217), outline=INK, width=1.5, r=3)
    for k in range(1, 5):
        yy = ry0 + k * (ry1 - ry0) / 5.5
        line(d, [(rx0 + 4, yy), (rx1 - 4, yy)], (150, 120, 90), 0.9, 190)
    line(d, [(rx0 + 8, ry1 - 5), (rx1 - 8, ry1 - 5)], (150, 120, 90), 1.4, 220)
    # board rack: the plan puts receipt (18..22) and rack (20..24) in the same v band,
    # so the rack is drawn just east of the receipt to keep all 8 slots visible.
    k = sp['Board rack']
    rk0 = max(X(k['u0']), rx1 + 2)
    rk1 = min(max(rk0 + 2.9 * S, X(k['u1']) - 4), X(27.0) - 2)
    rky0, rky1 = Y(k['v0']) + 8, Y(k['v1']) - 6
    rect(d, rk0, rky0, rk1, rky1, fill=(56, 40, 96), outline=INK, width=1.4, r=2.5)
    slots = 8
    for i in range(slots):
        sa = rk0 + 2 + i * (rk1 - rk0 - 4) / slots
        sb = sa + (rk1 - rk0 - 4) / slots - 1.6
        rect(d, sa, rky0 + 2, sb, rky1 - 2, fill=(120, 94, 190) if i % 2 == 0 else (74, 54, 128), r=1.2)
    # city map board
    mb = sp['City map board']
    bx0, by0, bx1, by1 = X(mb['u0']), Y(mb['v0']) - 1, X(mb['u1']), Y(mb['v1'])
    rect(d, bx0, by0, bx1, by1, fill=(169, 214, 245), outline=(233, 189, 98), width=1.6, r=2.5)
    for j in range(3):
        line(d, [(bx0 + 4, by0 + 4 + j * 4.2), (bx1 - 4 - j * 3, by0 + 4 + j * 4.2)], (50, 70, 120), 1.0, 190)
    # Hinge: diamond at the centre of its square
    hi = sp['The Hinge']
    hcx, hcy = X((hi['u0'] + hi['u1']) / 2), Y((hi['v0'] + hi['v1']) / 2)
    hd = 21.0
    poly(d, [(hcx, hcy - hd), (hcx + hd, hcy), (hcx, hcy + hd), (hcx - hd, hcy)], MINT, outline=INK, width=1.8)
    poly(d, [(hcx, hcy - hd + 7), (hcx + hd - 7, hcy), (hcx, hcy + hd - 7), (hcx - hd + 7, hcy)],
         None, outline=(60, 120, 108), width=1.3)
    txt(d, hcx, hcy, 'H', 'serif_b', 15, (20, 60, 52), 'mm')
    # Last Shop kiosk
    ks = sp['The Last Shop Before the City']
    kx0, ky0, kx1, ky1 = X(ks['u0']), Y(ks['v0']), X(ks['u1']), Y(ks['v1'])
    rect(d, kx0 + 2, ky0 + 2.5, kx1 + 2, ky1 + 2.5, fill=(0, 0, 0), r=3, alpha=95)
    rect(d, kx0, ky0, kx1, ky1, fill=(255, 214, 160), outline=INK, width=1.6, r=3)
    txt(d, (kx0 + kx1) / 2, ky0 + 15, 'LS', 'serif_b', 14, INK, 'mm')
    txt(d, (kx0 + kx1) / 2, ky1 - 10, 'directions only', 'body_i', 6.6, INK, 'mm')
    # Pigeon Clocktower
    ct = sp['Pigeon Clocktower']
    cx0, cy0, cx1, cy1 = X(ct['u0']), Y(ct['v0']), X(ct['u1']), Y(ct['v1'])
    rect(d, cx0 + 2, cy0 + 2.5, cx1 + 2, cy1 + 2.5, fill=(0, 0, 0), r=3, alpha=95)
    rect(d, cx0, cy0, cx1, cy1, fill=(226, 196, 240), outline=INK, width=1.6, r=3)
    ccx, ccy = (cx0 + cx1) / 2, cy0 + 25
    circle(d, ccx, ccy, 13, fill=(255, 247, 230), outline=INK, width=1.3)
    line(d, [(ccx, ccy), (ccx, ccy - 8)], INK, 1.5)
    line(d, [(ccx, ccy), (ccx + 6.5, ccy + 2)], INK, 1.5)
    for ang in range(0, 360, 30):
        a = ang * math.pi / 180
        circle(d, ccx + 11 * math.cos(a), ccy + 11 * math.sin(a), 0.7, fill=INK)
    txt(d, ccx, cy1 - 17, 'CT', 'body_b', 9.5, INK, 'mm')
    txt(d, ccx, cy1 - 7.5, '3 min fast', 'body_i', 6.6, INK, 'mm')
    # numbered markers
    mk = [
        (1, rx0 - 9, ry0 - 7),
        (2, rk1 + 4, (rky0 + rky1) / 2 - 1),
        (3, (bx0 + bx1) / 2, Y(mb['v1']) + 11),
        (4, hcx - hd - 13, hcy - 18),
        (5, (kx0 + kx1) / 2 + 2, ky1 + 13),
        (6, cx1 - 4, cy1 + 11),
    ]
    for n, mx, my in mk:
        circle(d, mx + 1.2, my + 1.6, 9.5, fill=(0, 0, 0), alpha=120)
        circle(d, mx, my, 9.2, fill=INK, outline=GOLD, width=1.8)
        txt(d, mx, my - 0.3, str(n), 'mono_b', 9.6, GOLD, 'mm')
    # G1 Cove Gate bar on the west wall and its label
    g1 = next((g for g in D['gates'] if g['code'] == 'G1'), None)
    if g1:
        rect(d, X(0) - 2, Y(g1['v0']), X(0) + 5, Y(g1['v1']), fill=GREEN_LINE, outline=INK, width=1.1, r=2)
        tag(d, X(0) + 11, Y((g1['v0'] + g1['v1']) / 2) - 6, [
            ('G1 COVE GATE', 'body_b', 9.6, MINT, 0.4),
            ('→ Black Sand Cove', 'body', 8.6, WHITE)], anchor='lm', fill=GREEN_FILL, outline=GREEN_LINE,
            padx=6, pady=2.4, lead=1.0, radius=6, ow=1.3)
    # numbered legend box in the bay
    lx, ly, lw = X(0.6), Y(60.3), 372.0
    rect(d, lx + 2, ly + 3, lx + lw + 2, ly + 78 + 3, fill=(0, 0, 0), r=8, alpha=110)
    rect(d, lx, ly, lx + lw, ly + 78, fill=KEYBG, outline=(126, 96, 70), width=1.3, r=8, alpha=242)
    txt(d, lx + 11, ly + 13, 'HINGE PLAZA (u 0–%s) · numbered spots' % num(D['streets'][0]['u0'] if D['streets'] else 34),
        'body_b', 9.8, GOLD, 'lm', spacing=0.3)
    for i, (spot_name, nm) in enumerate(order):
        s = sp[spot_name]
        rngs = '%s–%s, %s–%s' % (num(s['u0']), num(s['u1']), num(s['v0']), num(s['v1']))
        colx = lx + 12 + (i // 3) * 184
        yy = ly + 30 + (i % 3) * 15.5
        txt(d, colx, yy, str(i + 1), 'mono_b', 8.4, GOLD, 'lm')
        txt(d, colx + 12, yy, nm, 'body', 8.6, WHITE, 'lm')
        txt(d, colx + 168, yy, rngs, 'mono', 7.0, (160, 146, 176), 'rm')


def draw_features(d, D, P, X, Y):
    x0, x1 = X(P['u0']), X(P['u1'])

    # --- hills ---
    for h in D['hills']:
        if h['u1'] <= P['u0'] or h['u0'] >= P['u1']:
            continue
        a, b = max(h['u0'], P['u0']), min(h['u1'], P['u1'])
        hx0, hy0, hx1, hy1 = X(a) + 2, Y(h['v0']) + 2, X(b) - 2, Y(h['v1']) - 2
        rect(d, hx0, hy0 + 4, hx1, hy1 + 4, fill=(0, 0, 0), r=36, alpha=85)
        rect(d, hx0, hy0, hx1, hy1, fill=MINT2, outline=(28, 92, 72), width=1.8, r=36)
        rect(d, hx0 + 7, hy0 + 6, hx1 - 7, hy1 - 6, outline=(200, 245, 226), width=1.0, r=30, alpha=95)
        arc(d, (hx0 + hx1) / 2, (hy0 + hy1) / 2 - 4, (hx1 - hx0) / 2 - 26, 16, 200, 340, (196, 242, 224), 1.3, 115)
        cy = (hy0 + hy1) / 2
        txt(d, (hx0 + hx1) / 2, cy - 8, '%s %s' % (h['code'], h['name']), 'body_b', 10.2, (16, 58, 44), 'mm')
        txt(d, (hx0 + hx1) / 2, cy + 9, 'hill · %s m' % h1(h['h']), 'body', 8.6, (22, 72, 56), 'mm')

    # --- rails ---
    for r in D['rails']:
        if r['kind'] == 'rail':
            span = r['u1'] - r['u0']
            t0 = max(0.0, (P['u0'] - r['u0']) / span) if span else 0.0
            t1 = min(1.0, (P['u1'] - r['u0']) / span) if span else 1.0
            if t1 <= t0:
                continue     # this rail lives in the other panel
            pts = []
            n = 72
            for i in range(n + 1):
                t = t0 + (t1 - t0) * i / n
                u = r['u0'] + span * t
                v = r['v0'] + (r['v1'] - r['v0']) * t
                if r['dips']:
                    v += 0.55 * math.sin(r['dips'] * math.pi * t)
                pts.append((X(u), Y(v)))
            line(d, [(min(px + 1, x1 - 1.5), py + 2) for px, py in pts], (0, 0, 0), 4.4, 100)
            line(d, pts, GOLD2, 3.0)
            ends = []
            if t0 <= 0.0:
                ends.append(pts[0])
            if t1 >= 1.0:
                ends.append(pts[-1])
            for end in ends:
                circle(d, end[0], end[1], 5.4, fill=None, outline=GOLD2, width=2.0)
                circle(d, end[0], end[1], 1.5, fill=GOLD2)
    # loop rail: legs out on the pier and a round turn
    for r in D['rails']:
        if r['kind'] != 'loop':
            continue
        pier = D['pier']
        cx, top = X(pier['cu']), Y(pier['cv'])
        rr = (pier['r'] - 2.0) * S   # the rail sits inside the round end of the pier
        pts = [(X(r['u0']), Y(r['v'])), (X(r['leg0']), Y(r['v'])), (X(r['leg0']), top)]
        for i in range(25):
            ang = math.pi + math.pi * i / 24
            pts.append((cx + rr * math.cos(ang), top - rr * 0.92 * math.sin(ang)))
        pts += [(X(r['leg1']), top), (X(r['leg1']), Y(r['v'])), (X(r['u1']), Y(r['v']))]
        line(d, [(px + 1, py + 2) for px, py in pts], (0, 0, 0), 4.4, 90)
        line(d, pts, GOLD2, 3.0)
        for end in (pts[0], pts[-1]):
            circle(d, end[0], end[1], 5.4, fill=None, outline=GOLD2, width=2.0)
            circle(d, end[0], end[1], 1.5, fill=GOLD2)

    # --- walls ---
    for w in D['walls']:
        if w['u1'] <= P['u0'] or w['u0'] >= P['u1']:
            continue
        a, b = max(w['u0'], P['u0']), min(w['u1'], P['u1'])
        wy = Y(w['v'])
        line(d, [(X(a), wy + 1.5), (X(b), wy + 1.5)], (0, 0, 0), 5.5, 90)
        line(d, [(X(a), wy), (X(b), wy)], PINK, 4.2)
        for ue in (a, b):
            circle(d, X(ue), wy, 4.6, fill=PINK, outline=INK, width=1.2)
        if w['u0'] >= P['u0'] - 0.01 and w['roof']:
            label = '%s %s %s m → %s' % (w['code'], w['name'], h1(w['h']), w['roof'])
            tag(d, X((w['u0'] + w['u1']) / 2), Y(40.42), [(label, 'body_b', 8.2, WHITE)],
                anchor='mt', fill=INK, outline=GOLD, padx=5, pady=2.1, radius=4, ow=1.0)

    # --- level crossing ---
    lv = D['level']
    if lv and lv['u1'] > P['u0'] and lv['u0'] < P['u1']:
        cx = X((lv['u0'] + lv['u1']) / 2)
        rect(d, X(lv['u0']), Y(lv['v0']), X(lv['u1']), Y(lv['v1']), fill=TRAM, alpha=150)
        for uu in (lv['u0'] + 0.35, lv['u1'] - 0.35):
            line(d, [(X(uu), Y(lv['v0'])), (X(uu), Y(lv['v1']))], VIOLET, 1.8, 230)
        v = lv['v0'] + 0.6
        while v < lv['v1']:
            line(d, [(X(lv['u0'] + 0.35), Y(v)), (X(lv['u1'] - 0.35), Y(v))], VIOLET, 1.4, 190)
            v += 1.1
        tag(d, cx, Y(50.8), [('Level crossing', 'body_b', 8.0, GOLD2)],
            anchor='mm', fill=INK, outline=GOLD, padx=5, pady=2.0, radius=4, ow=1.0)

    # --- slot jump ---
    sj = D['slot']
    if sj and sj['u1'] > P['u0'] and sj['u0'] < P['u1']:
        a, b = max(sj['u0'], P['u0']), min(sj['u1'], P['u1'])
        rect(d, X(a) + 3, Y(sj['v0']) + 2, X(b) - 3, Y(sj['v1']) + 2, fill=GOLD2, r=5, alpha=46)
        rect(d, X(a) + 3, Y(sj['v0']) + 2, X(b) - 3, Y(sj['v1']) + 2, outline=GOLD2, width=1.6, r=5, alpha=235)
        tag(d, X((sj['u0'] + sj['u1']) / 2), Y((sj['v0'] + sj['v1']) / 2), [
            ('Slot jump', 'body_b', 9.2, GOLD2),
            ('%s m gap%s' % (num(sj['gap']), (' · ' + sj['up']) if sj['up'] else ''), 'body', 7.8, WHITE)],
            anchor='mm', fill=INK, outline=GOLD, padx=6, pady=2.2, lead=1.2, radius=4, ow=1.2)

    # --- kicker and landing wedges ---
    kk = D['kick']
    if kk:
        for key, label in (('a', 'K'), ('b', 'L')):
            (ka, kb) = kk[key]
            if kb <= P['u0'] or ka >= P['u1']:
                continue
            aa, bb = max(ka, P['u0']), min(kb, P['u1'])
            ax0, ax1 = X(aa), X(bb)
            ay0, ay1 = Y(kk['v0']), Y(kk['v1'])
            if key == 'a':   # kicker rises to the right
                pts = [(ax0, ay1), (ax1, ay0), (ax1, ay1)]
            else:            # landing runs down to the right
                pts = [(ax0, ay0), (ax1, ay1), (ax0, ay1)]
            poly(d, [(px + 2, py + 3) for px, py in pts], fill=(0, 0, 0), alpha=80)
            poly(d, pts, fill=(255, 196, 107), outline=INK, width=1.6)
            txt(d, (ax0 + ax1) / 2 + (4 if key == 'a' else -4), (ay0 + ay1) / 2 + 5, label, 'body_b', 10, INK, 'mm')
        if kk['a'][0] >= P['u0'] and kk['a'][1] <= P['u1']:
            tag(d, x1 - 7, Y(50.75), [('K Bowl Kicker → landing p.2', 'body_b', 8.0, GOLD2)],
                anchor='rm', fill=INK, outline=GOLD, padx=5, pady=2.0, radius=4, ow=1.0)
        if kk['b'][0] >= P['u0'] - 0.01 and kk['b'][1] <= P['u1']:
            tag(d, X(kk['b'][0] + 1.1), Y(50.7),
                [('L Bowl landing (u %s–%s)' % (num(kk['b'][0]), num(kk['b'][1])), 'body_b', 8.0, GOLD2)],
                anchor='lm', fill=INK, outline=GOLD, padx=5, pady=2.0, radius=4, ow=1.0)
        # zebra crossing on Bowl Lane, beside the kicker (kept clear of the street name)
        if P['i'] == 2:
            st = next((s for s in D['streets'] if s['u0'] == P['u0']), None)
            if st:
                for i in range(3):
                    v = kk['v1'] + 1.1 + i * 0.95
                    rect(d, X(st['u0'] + 0.5), Y(v), X(st['u1'] - 0.5), Y(v + 0.5), fill=WHITE, alpha=165, r=1)

    # --- pit drop ---
    dp = D['drop']
    if dp and dp['u1'] > P['u0'] and dp['u0'] < P['u1']:
        px0, px1 = X(dp['u0']) + 2, X(dp['u1']) - 2
        py0, py1 = Y(41.9), Y(45.5)
        rect(d, px0, py0, px1, py1, fill=(96, 30, 62), outline=(255, 123, 156), width=1.4, r=3)
        for i in range(1, 4):
            xx = px0 + i * (px1 - px0) / 4
            line(d, [(xx, py0 + 4), (xx, py1 - 4)], (255, 123, 156), 1.6, 190)
        for i, yy in enumerate([py0 + 12, py0 + 24]):
            poly(d, [(px0 + 12 + i * 6, yy), (px0 + 20 + i * 6, yy + 7), (px0 + 12 + i * 6, yy + 14)],
                 None, outline=GOLD2, width=1.5)
        tag(d, X((dp['u0'] + dp['u1']) / 2), Y(46.6), [('Pit Drop %s m' % num(dp['drop']), 'body_b', 8.2, WHITE)],
            anchor='mm', fill=INK, outline=GOLD, padx=5, pady=2.0, radius=4, ow=1.0)
        # roof tag for Pit Roof
        gs = next((l for l in D['lots'] if l['code'] == 'GS'), None)
        pr = D['roofs'].get('Pit Roof')
        if gs and pr and gs['u0'] >= P['u0']:
            tag(d, X(gs['u0'] - 0.3), Y(40.42), [('Pit Roof y %s' % h1(pr['y']), 'body_b', 8.2, WHITE)],
                anchor='lt', fill=INK, outline=GOLD, padx=5, pady=2.1, radius=4, ow=1.0)

    # --- arches: start and finish ---
    for g, label in ((D['start'], 'START'), (D['finish'], 'FINISH')):
        if not g or not (P['u0'] <= g['u'] <= P['u1']):
            continue
        gx, v0, v1 = X(g['u']), g['v0'], g['v1']
        cols, rows = 2, int(round((v1 - v0) / 0.65))
        cw = 7.0
        ch = (Y(v1) - Y(v0)) / rows
        for r in range(rows):
            for c in range(cols):
                col = (255, 243, 217) if (r + c) % 2 == 0 else (32, 18, 48)
                rect(d, gx - cw + c * cw, Y(v0) + r * ch, gx - cw + (c + 1) * cw, Y(v0) + (r + 1) * ch, fill=col)
        rect(d, gx - cw, Y(v0), gx + cw, Y(v1), outline=INK, width=1.2)
        if label == 'START':
            tag(d, X(g['u'] - 0.6), Y(57.1), [('START · u %s' % num(g['u']), 'body_b', 9.4, GOLD2)],
                anchor='lm', fill=INK, outline=GOLD, padx=7, pady=2.6, radius=6, ow=1.3)
        else:
            tag(d, x1 - 8, Y(57.1), [('FINISH · u %s' % num(g['u']), 'body_b', 9.4, GOLD2)],
                anchor='rm', fill=INK, outline=GOLD, padx=7, pady=2.6, radius=6, ow=1.3)

    # --- rail tags ---
    for r in D['rails']:
        if r['kind'] == 'rail':
            if r['name'] == 'Washing Line' and P['i'] == 1:
                tag(d, X(r['u0'] + 0.67 * (r['u1'] - r['u0'])), Y(40.42),
                    [('%s (rail)' % r['name'], 'body_b', 8.2, GOLD2)], anchor='mt',
                    fill=INK, outline=GOLD, padx=5, pady=2.1, radius=4, ow=1.0)
            elif r['name'] == 'Drop Line' and P['i'] == 2:
                tag(d, X(P['u0'] + 4.25), Y(32.4),
                    [('Drop Line', 'body_b', 8.2, GOLD2), ('rail · v %s' % num(r['v0']), 'body', 7.4, WHITE)],
                    anchor='mm', fill=INK, outline=GOLD, padx=4.5, pady=1.8, lead=1.0, radius=4, ow=1.0)
            elif r['name'] == 'Sundae Rail' and P['i'] == 2:
                tag(d, X(r['u0'] + 0.66 * (r['u1'] - r['u0'])), Y(40.42),
                    [('%s (rail)' % r['name'], 'body_b', 8.2, GOLD2)], anchor='mt',
                    fill=INK, outline=GOLD, padx=5, pady=2.1, radius=4, ow=1.0)
        else:
            if P['i'] == 2 and r['u1'] > P['u0']:
                tag(d, X(r['u1'] + 1.6), Y(60.6), [('Hairpin Pier loop', 'body_b', 8.8, GOLD2),
                                                     (r['label'], 'body', 7.8, WHITE)],
                    anchor='lt', fill=INK, outline=GOLD, padx=6, pady=2.4, lead=1.1, radius=5, ow=1.2)


def draw_pier(d, D, P, X, Y):
    if P['i'] != 2:
        return
    pr = D['pier']
    u0, u1, v0, v1 = pr['u0'], pr['u1'], pr['v0'], pr['v1']
    cu, cv, rad = pr['cu'], pr['cv'], pr['r']
    timber, dark, plank = (185, 127, 88), (110, 73, 48), (142, 95, 63)
    top = Y(cv)
    # rectangle from the wall out to the round end, plus the semicircle
    rect(d, X(u0) + 2, Y(v0 + 2) + 3, X(u1) + 2, top + 3, fill=(0, 0, 0), r=4, alpha=80)
    circle(d, X(cu) + 2, top + 3, rad * S + 2, fill=(0, 0, 0), alpha=80)
    rect(d, X(u0), Y(v0 + 2), X(u1), top, fill=timber, outline=dark, width=1.8)
    rect(d, X(u0), top - 2, X(u1), top + 2, fill=timber)
    ellipse(d, X(cu), top, rad * S, rad * S * 0.92, fill=timber, outline=None)
    # plank lines
    v = v0 + 3.0
    while v < cv - 0.5:
        line(d, [(X(u0) + 3, Y(v)), (X(u1) - 3, Y(v))], plank, 1.2, 220)
        v += 1.15
    for k in range(-2, 3):
        half = (rad * rad - (k * rad / 2.6) ** 2) ** 0.5 if abs(k * rad / 2.6) < rad else 0
        if half > 0:
            yy = top + k * (rad * S * 0.92) / 2.8
            line(d, [(X(cu) - half * S + 4, yy), (X(cu) + half * S - 4, yy)], plank, 1.2, 200)
    # outline again over the circle join
    arc(d, X(cu), top, rad * S, rad * S * 0.92, 0, 180, dark, 1.8)
    line(d, [(X(u0), top), (X(u0), Y(v0 + 2))], dark, 1.8)
    line(d, [(X(u1), top), (X(u1), Y(v0 + 2))], dark, 1.8)
    # telescope, plaque and turbine (marker positions come from the pier anchors)
    ts = D.get('pier_telescope') or {'u': cu - 2, 'v': cv + 1}
    pl = D.get('pier_plaque') or {'u': cu + 2, 'v': cv + 1}
    circle(d, X(ts['u']), Y(ts['v']) + 2, 4.4, fill=GOLD, outline=INK, width=1.2)
    poly(d, [(X(pl['u']), Y(pl['v']) - 6), (X(pl['u']) + 6, Y(pl['v'])), (X(pl['u']), Y(pl['v']) + 6),
             (X(pl['u']) - 6, Y(pl['v']))], fill=GOLD2, outline=INK, width=1.2)
    txt(d, X(ts['u']), Y(ts['v'] + 2.2), 'telescope', 'body_i', 7.4, (190, 212, 238), 'mm')
    txt(d, X(pl['u']) + 2, Y(pl['v'] + 2.2), 'plaque', 'body_i', 7.4, (190, 212, 238), 'mm')
    circle(d, X(pr['cu']), Y(57.2), 4.2, fill=None, outline=GOLD2, width=1.5)
    line(d, [(X(pr['cu']) - 2.4, Y(57.2) - 2.4), (X(pr['cu']) + 2.4, Y(57.2) + 2.4)], GOLD2, 1.3)
    tag(d, X(u1 + 2.6), Y(66.4), [
        ('HAIRPIN PIER' + (' · %s m' % num(pr['len']) if pr['len'] else ''), 'body_b', 9.0, GOLD2),
        ('timber pier, u %s–%s, v %s–%s' % (num(u0), num(u1), num(v0), num(v1)), 'body', 7.8, WHITE),
        ('tide turbine under the deck', 'body_i', 7.6, (160, 214, 236))],
        anchor='lt', fill=INK, outline=GOLD, padx=6, pady=2.6, lead=1.1, radius=5, ow=1.2)


def draw_gates_in_map(d, D, P, X, Y):
    for g in D['gates']:
        if g['code'] == 'G1':
            continue
        if g['u1'] <= P['u0'] or g['u0'] >= P['u1']:
            continue
        a, b = max(g['u0'], P['u0']), min(g['u1'], P['u1'])
        rect(d, X(a), Y(g['v0']), X(b), Y(g['v1']), fill=LANE)
        line(d, [(X(a), Y(g['v0'])), (X(a), Y(g['v1']))], GREEN_LINE, 1.8)
        line(d, [(X(b), Y(g['v0'])), (X(b), Y(g['v1']))], GREEN_LINE, 1.8)


def draw_map_labels(d, D, P, X, Y):
    x0, x1 = X(P['u0']), X(P['u1'])
    # band captions
    caps = []
    if P['i'] == 1:
        caps += [('WEST LANE', 123.0, 4.95), ('WEST SIDEWALK', 71.0, 9.35), ('EAST SIDEWALK', 71.0, 29.75)]
    else:
        caps += [('WEST LANE', 264.5, 4.95), ('WEST SIDEWALK', 317.0, 9.35), ('EAST SIDEWALK', 318.5, 29.75)]
    for s, u, v in caps:
        if P['u0'] < u < P['u1']:
            txt(d, X(u), Y(v), s, 'body_b', 9.6, (240, 228, 210), 'mm', spacing=2.0)
    # big Longline caption in the free gap between hills
    lu = 69.5 if P['i'] == 1 else 280.5
    txt(d, X(lu), Y(44.6), 'LONGLINE', 'serif_b', 25, (246, 236, 218), 'mm', spacing=5.0)
    if P['i'] == 1:
        txt(d, X(lu), Y(47.25), 'promenade · town strip, hills, sea strip', 'body_i', 10.4, (216, 232, 230), 'mm')

    # quarter stones
    for st in D['stones']:
        if not (P['u0'] <= st['u'] <= P['u1']):
            continue
        sx_, sy_ = X(st['u']), Y(st['v'])
        poly(d, [(sx_, sy_ - 7), (sx_ + 7, sy_), (sx_, sy_ + 7), (sx_ - 7, sy_)], GOLD2, outline=INK, width=1.3)
        txt(d, sx_, sy_ - 15, st['label'], 'body_b', 7.6, (240, 226, 200), 'mm')

    # slot view plate and sight line
    sv = D['slot_view']
    if P['i'] == 1:
        gap = D.get('ribbon_gap') or {'u0': 145.3, 'u1': 147.0}
        gap_u = (gap['u0'] + gap['u1']) / 2
        sa = D['slot_anchor'] or {'u': (sv['u0'] + sv['u1']) / 2, 'v': (sv['v0'] + sv['v1']) / 2}
        dashed(d, [(X(gap_u), Y(-1.2)), (X(sa['u']), Y(sa['v'] - 0.6))], (143, 213, 255), 1.4, 5, 4, 215)
        txt(d, X(gap_u) + 6, Y(-3.0), 'tower gap u %s–%s' % (num(gap['u0']), num(gap['u1'])),
            'body', 7.8, (160, 208, 242), 'lm')
        rect(d, X(sv['u0']), Y(sv['v0']), X(sv['u1']), Y(sv['v0'] + 1.3), fill=GOLD2, outline=INK, width=1.0, r=1.5)
        txt(d, X((sv['u0'] + sv['u1']) / 2), Y(sv['v0'] + 5.2), 'Slot view plate', 'body_i', 7.2, (240, 226, 200), 'mm')

    # the bay title (Panel 1) and waves label
    if P['i'] == 1:
        txt(d, X(63.5), Y(64.9), 'THE BAY', 'serif_i', 25, (74, 122, 178), 'mm', spacing=3.0)
        txt(d, X(63.5), Y(67.6), '%s m of town, then water · the bay runs to v %s' % (num(D['v_sea']), num(D['bay_to'])),
            'body_i', 10.2, (94, 140, 192), 'mm')

    # Lido Steps extras: one finish-bell marker on the finish arch
    if P['i'] == 2:
        fu = D['finish']['u'] if D['finish'] else D['split'] + 134.0
        fv = (D['finish']['v0'] + D['finish']['v1']) / 2 if D['finish'] else 45.5
        circle(d, X(fu), Y(fv), 5.6, fill=GOLD, outline=INK, width=1.2)
        txt(d, X(fu) + 10, Y(fv), 'finish bell', 'body_i', 7.6, (235, 225, 240), 'lm')


def draw_panel(canvas, d, D, P):
    X = lambda u: 62 + (u - P['u0']) * S
    Y = lambda v: P['v0'] + v * S
    draw_bar(d, P)
    draw_ribbon(d, D, P, X, Y)
    draw_bands(d, D, P, X, Y)
    draw_overlays(d, D, P, X, Y)
    # grid again lightly over the plaza overlays
    if P['i'] == 1:
        st0 = D['streets'][0]['u0'] if D['streets'] else 34.0
        u = 10.0
        while u < st0:
            line(d, [(X(u), Y(2)), (X(u), Y(39))], WHITE, 0.8, 13)
            u += 10.0
        v = 10.0
        while v < 39:
            line(d, [(X(0), Y(v)), (X(st0), Y(v))], WHITE, 0.8, 13)
            v += 10.0
    else:
        st0 = min(D['steps'][0], D['u_max'])
        u = ((int(st0) // 10) + 1) * 10.0
        while u < P['u1']:
            line(d, [(X(u), Y(2)), (X(u), Y(39))], WHITE, 0.8, 13)
            u += 10.0
        v = 10.0
        while v < 39:
            line(d, [(X(st0), Y(v)), (X(P['u1']), Y(v))], WHITE, 0.8, 13)
            v += 10.0
    draw_waves(d, D, P, X, Y)
    draw_streets(d, D, P, X, Y)
    draw_pier(d, D, P, X, Y)
    draw_tram(d, D, P, X, Y)
    layout = lot_layout(D, P, X, Y)
    draw_lot_boxes(d, layout)
    draw_plaza_items(d, D, P, X, Y)
    draw_gates_in_map(d, D, P, X, Y)
    draw_features(d, D, P, X, Y)
    draw_lot_labels(d, layout)      # names stay crisp above rails and rings
    draw_map_labels(d, D, P, X, Y)
    draw_ribbon_gates(d, D, P, X, Y)
    # frame and cut edges
    x0, x1 = X(P['u0']), X(P['u1'])
    rect(d, x0, Y(0), x1, Y(D['bay_to']), outline=(122, 94, 138), width=1.8)
    if P['i'] == 1:
        dashed(d, [(x1 + 4, Y(0)), (x1 + 4, Y(D['bay_to']))], (233, 189, 98), 1.6, 8, 5, 235)
    else:
        dashed(d, [(x0 - 4, Y(0)), (x0 - 4, Y(D['bay_to']))], (233, 189, 98), 1.6, 8, 5, 235)
        dashed(d, [(x0, Y(D['bay_to']) + 4), (x1, Y(D['bay_to']) + 4)], (233, 189, 98), 1.6, 8, 5, 235)


# ---------- key ----------
def draw_key(d, D):
    kx0, ky0, kx1, ky1 = 1504, 1478, 2182, 2496
    ix, iw = kx0 + 20, kx1 - kx0 - 40
    rect(d, kx0 + 3, ky0 + 4, kx1 + 3, ky1 + 4, fill=(0, 0, 0), r=14, alpha=120)
    rect(d, kx0, ky0, kx1, ky1, fill=KEYBG, outline=(126, 96, 70), width=1.6, r=14, alpha=246)
    txt(d, ix, ky0 + 26, 'KEY', 'serif_b', 27, GOLD, 'lm', spacing=1.6)
    y = ky0 + 50
    colx = (ix, ix + 322)
    row_h = 20.5
    # swatches and legend text (2 columns, 7 rows)
    left = [
        ('shop', 'shop (pastel box)'), ('roof', 'roof deck (hatched lot)'), ('hill', 'hill'),
        ('jump', 'jump / drop'), ('bay', 'water / bay'), ('pave', 'paving / street'), ('gate', 'gate (mint)')]
    right = [
        ('open', 'open lot / plaza'), ('wall', 'magnet wall'), ('rail', 'rail + yellow ring ends'),
        ('pier', 'timber pier'), ('ribbon', 'park edge ribbon'), ('tram', 'tram track / island'),
        ('stone', 'quarter stone')]
    for ci, items in enumerate((left, right)):
        for ri, (kind, label) in enumerate(items):
            sx_, sy_ = colx[ci], y + ri * row_h
            cy_ = sy_ + row_h / 2
            if kind == 'shop':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=(255, 207, 154), outline=INK, width=1.0, r=2)
            elif kind == 'roof':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=(255, 179, 209), outline=INK, width=1.0, r=2)
                hatch(d, sx_ + 2, cy_ - 5, sx_ + 20, cy_ + 5, gap=4.5, alpha=170, width=1.0)
            elif kind == 'hill':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=MINT2, outline=(28, 92, 72), width=1.2, r=6.5)
            elif kind == 'jump':
                poly(d, [(sx_, cy_ + 6), (sx_ + 22, cy_ - 6), (sx_ + 22, cy_ + 6)], fill=(255, 196, 107), outline=INK, width=1.0)
            elif kind == 'bay':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=BAY1, outline=(70, 100, 150), width=1.0, r=2)
                arc(d, sx_ + 11, cy_, 6, 3, 200, 340, WAVE, 1.2, 230)
            elif kind == 'pave':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=LANE, outline=(120, 100, 150), width=1.0, r=2)
            elif kind == 'gate':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=GREEN_FILL, outline=GREEN_LINE, width=1.4, r=3)
            elif kind == 'open':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=(101, 70, 124), outline=INK, width=1.0, r=2)
            elif kind == 'wall':
                line(d, [(sx_, cy_), (sx_ + 22, cy_)], PINK, 3.2)
                circle(d, sx_, cy_, 3, fill=PINK)
                circle(d, sx_ + 22, cy_, 3, fill=PINK)
            elif kind == 'rail':
                line(d, [(sx_ + 3, cy_ + 4), (sx_ + 19, cy_ - 4)], GOLD2, 2.4)
                circle(d, sx_ + 3, cy_ + 4, 3.2, fill=INK, outline=GOLD2, width=1.3)
                circle(d, sx_ + 19, cy_ - 4, 3.2, fill=INK, outline=GOLD2, width=1.3)
            elif kind == 'pier':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=(185, 127, 88), outline=(110, 73, 48), width=1.0, r=2)
                line(d, [(sx_ + 3, cy_), (sx_ + 19, cy_)], (142, 95, 63), 1.0)
            elif kind == 'ribbon':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=RIBBON, outline=LINE, width=1.0, r=2)
                rect(d, sx_ + 4, cy_ - 3.5, sx_ + 18, cy_ + 3.5, fill=(108, 96, 158), r=2)
            elif kind == 'tram':
                rect(d, sx_, cy_ - 6.5, sx_ + 22, cy_ + 6.5, fill=TRAM, outline=(110, 90, 140), width=1.0, r=2)
                line(d, [(sx_ + 2, cy_ + 2.5), (sx_ + 20, cy_ + 2.5)], VIOLET, 1.4)
                for tx in (sx_ + 6, sx_ + 11, sx_ + 16):
                    line(d, [(tx, cy_ - 0.5), (tx, cy_ + 5.5)], VIOLET, 1.0)
            elif kind == 'stone':
                cx_, cy2 = sx_ + 11, cy_
                poly(d, [(cx_, cy2 - 7), (cx_ + 7, cy2), (cx_, cy2 + 7), (cx_ - 7, cy2)], GOLD2, outline=INK, width=1.0)
            txt(d, sx_ + 31, cy_, label, 'body', 10.2, (233, 220, 198), 'lm')
    y += 7 * row_h + 8
    line(d, [(ix, y), (ix + iw, y)], (64, 46, 78), 1.0)

    # GATES
    y += 12
    txt(d, ix, y, 'GATES · SEAMS TO THE PARK AND COVE', 'body_b', 10.0, GOLD, 'lm', spacing=1.6)
    y += 16
    gate_notes = {
        'G1': 'u {u0} wall, v {v0}–{v1} → Black Sand Cove (world 77, 21.5)',
        'G2': 'u {u0}–{u1} → Lantern pier stairs lane',
        'G3': 'u {u0}–{u1} → lane east of the east hill foot',
        'G4': 'u {u0}–{u1} → square pool deck lane',
        'G5': 'u {u0}–{u1} → Nacre gateway line',
        'G6': 'u {u0}–{u1} → Motel Nacre lane',
        'G7': 'u {u0}–{u1} → Lido sand (timber threshold ramp)',
    }
    for g in D['gates']:
        note = gate_notes.get(g['code'], 'u {u0}–{u1} → ' + g['opens']).format(
            u0=num(g['u0']), u1=num(g['u1']), v0=num(g['v0']), v1=num(g['v1']))
        x = ix
        x += txt(d, x, y, g['code'], 'body_b', 9.6, MINT, 'lm') + 5
        x += txt(d, x, y, g['name'], 'body_b', 9.6, WHITE, 'lm') + 6
        txt(d, x, y, note, 'body', 9.3, (186, 170, 200), 'lm')
        y += 17.2
    y += 3
    line(d, [(ix, y), (ix + iw, y)], (64, 46, 78), 1.0)

    # RIDE FEATURES
    y += 12
    txt(d, ix, y, 'RIDE FEATURES', 'body_b', 10.0, GOLD, 'lm', spacing=1.6)
    y += 17

    def subblock(title, lines, lead=13.2):
        nonlocal y
        txt(d, ix, y, title, 'body_b', 8.8, (214, 172, 110), 'lm', spacing=1.2)
        y += 11.5
        for ln in lines:
            txt(d, ix, y, ln, 'body', 9.2, WHITE, 'lm')
            y += lead
        y += 4

    hills_items = ['%s %s %s m' % (h['code'], h['name'], h1(h['h'])) for h in D['hills']]
    subblock('HILLS', pack_items(d, hills_items, ' · ', 'body', 9.2, iw))
    wall_items = []
    for w in D['walls']:
        rf = D['roofs'].get(w['roof'])
        rtxt = ' (%s %s–%s)' % (w['roof'], num(rf['u0']), num(rf['u1'])) if rf else ''
        wall_items.append('%s %s %s m%s' % (w['code'], w['name'], h1(w['h']), rtxt))
    pr = D['roofs'].get('Pit Roof')
    if pr:
        wall_items.append('%s %s–%s, y %s' % (pr['name'], num(pr['u0']), num(pr['u1']), h1(pr['y'])))
    if D['walls']:
        wall_items.append('walls stand at v %s' % num(D['walls'][0]['v']))
    subblock('WALLS', pack_items(d, wall_items, ' · ', 'body', 9.2, iw))
    rail_items = []
    for r in D['rails']:
        if r['kind'] == 'loop':
            rail_items.append('%s %s→%s' % (r['name'], num(r['u0']), num(r['u1'])))
        else:
            vv = ('v %s' % num(r['v0'])) if r['v0'] == r['v1'] else ('v %s→%s' % (num(r['v0']), num(r['v1'])))
            rail_items.append('%s %s→%s (%s)' % (r['name'], num(r['u0']), num(r['u1']), vv))
    subblock('RAILS', pack_items(d, rail_items, ' · ', 'body', 9.2, iw))
    jump_items = []
    if D['slot']:
        sj = D['slot']
        jump_items.append('Slot jump %s→%s (%s m%s)' % (num(sj['u0']), num(sj['u1']), num(sj['gap']),
                                                        (', ' + sj['up']) if sj['up'] else ''))
    if D['kick']:
        kk = D['kick']
        jump_items.append('Bowl Kicker %s→%s → landing %s→%s (%s m)' % (
            num(kk['a'][0]), num(kk['a'][1]), num(kk['b'][0]), num(kk['b'][1]), num(kk['gap'])))
    if D['drop']:
        jump_items.append('Pit Drop %s→%s (%s m)' % (num(D['drop']['u0']), num(D['drop']['u1']), num(D['drop']['drop'])))
    if D['level']:
        jump_items.append('Level crossing %s→%s' % (num(D['level']['u0']), num(D['level']['u1'])))
    subblock('JUMPS', pack_items(d, jump_items, ' · ', 'body', 9.2, iw))
    mark_items = []
    if D['start']:
        mark_items.append('Start arch u %s' % num(D['start']['u']))
    if D['finish']:
        mark_items.append('Finish arch u %s' % num(D['finish']['u']))
    mark_items.append('Sector splits u %s and u %s' % (num(D['splits'][0]), num(D['splits'][1])))
    if D['stones']:
        mark_items.append('Quarter stones u ' + ', '.join(num(s['u']) for s in D['stones']) + ' (approx.)')
    if D['slot_anchor']:
        mark_items.append('Slot view plate (%s, %s)' % (num(D['slot_anchor']['u']), num(D['slot_anchor']['v'])))
    subblock('MARKS', pack_items(d, mark_items, ' · ', 'body', 9.2, iw), lead=13.0)
    y -= 4
    line(d, [(ix, y), (ix + iw, y)], (64, 46, 78), 1.0)

    # RACES
    y += 12
    txt(d, ix, y, 'RACES', 'body_b', 10.0, GOLD, 'lm', spacing=1.6)
    y += 16
    race_lines = []
    if len(D['races']) >= 3:
        def short(n):
            return re.sub(r'^The\s+', '', n)
        r0, r1, r2 = D['races'][:3]
        m0 = re.search(r'([\d.]+)\s*m', r0['Length'])
        st0 = re.search(r'u\s*(\d+(?:\.\d+)?)', r0['Start'])
        fi0 = re.search(r'u\s*(\d+(?:\.\d+)?)', r0['Finish'])
        if m0 and st0 and fi0:
            su, fu = float(st0.group(1)), float(fi0.group(1))
            sp1, sp2 = D['splits']
            secs = [sp1 - su, sp2 - sp1, fu - sp2]
            race_lines.append('%s: u %s → %s, %s m · sectors %s m / %s m / %s m' % (
                short(r0['Race']), num(su), num(fu), num(float(m0.group(1))),
                num(secs[0]), num(secs[1]), num(secs[2])))
        mh = re.search(r'about\s+([\d.]+)\s*m', r1['Length'])
        mc = re.search(r'about\s+([\d.]+)\s*km', r2['Length'])
        if mh and mc:
            race_lines.append('%s: roofs and rails, about %s m · %s: G7, park east line, G2, about %s km' % (
                short(r1['Race']), num(float(mh.group(1))), short(r2['Race']), num(float(mc.group(1)))))
    for ln in race_lines:
        txt(d, ix, y, ln, 'body', 9.2, WHITE, 'lm')
        y += 13.5
    y += 3
    line(d, [(ix, y), (ix + iw, y)], (64, 46, 78), 1.0)

    # HOW TO READ
    y += 12
    txt(d, ix, y, 'HOW TO READ', 'body_b', 10.0, GOLD, 'lm', spacing=1.6)
    y += 16
    split_name = next((s['name'] for s in D['streets'] if abs(s['u0'] - D['split']) < 0.01), '')
    how = ['u = metres south from the Cove Gate and Hinge (left → right).',
           'v = metres east of the park edge line (top → bottom). Bay past v %s.' % num(D['v_sea']),
           'Panels 1 and 2 join at u %s%s. Same scale in both.' % (
               num(D['split']), (' (%s)' % split_name) if split_name else ''),
           'Shop names are window displays: the plan text holds the jokes and lines.',
           'Yellow rings = rail ends (on a roof, a pier or the Longline).']
    for ln in how:
        txt(d, ix, y, ln, 'body', 9.2, WHITE, 'lm')
        y += 13.4
    y += 3
    line(d, [(ix, y), (ix + iw, y)], (64, 46, 78), 1.0)

    # CROSS-SECTION
    y += 12
    txt(d, ix, y, 'CROSS-SECTION (v, metres · top → bottom of the map)', 'body_b', 10.0, GOLD, 'lm', spacing=1.2)
    y += 14
    bar_x0, bar_x1 = ix, ix + iw
    vspan = D['v_sea'] + 7.0
    bar_h = 17
    seg_col = {'park frontage': FRONT, 'west lane': LANE, 'west sidewalk': SIDEWALK, 'west row': (107, 74, 134),
               'tram street': TRAM, 'east sidewalk': SIDEWALK, 'east row': (90, 62, 112),
               'longline': TEAL, 'sea rail': (233, 189, 98), 'shoulder': SHOULDER, 'the bay': BAY1}
    for b in D['xsec']:
        v0 = b['v0']
        v1 = b['v1'] if b['v1'] is not None else vspan
        bx0 = bar_x0 + v0 / vspan * (bar_x1 - bar_x0)
        bx1 = bar_x0 + v1 / vspan * (bar_x1 - bar_x0)
        col = seg_col.get(b['band'].lower(), LANE)
        rect(d, bx0, y, bx1, y + bar_h, fill=col, outline=INK, width=0.9)
        if b['band'].lower() == 'sea rail':
            continue
        lab = b['band'].lower()
        if lab == 'park frontage':
            lab = 'front'
        elif lab == 'longline':
            lab = 'Longline %s–%s' % (num(v0), num(v1))
            if D['hills']:
                lab += ' · hills %s–%s' % (num(D['hills'][0]['v0']), num(D['hills'][0]['v1']))
        else:
            vc = ('%s–%s' % (num(v0), num(v1))) if b['v1'] is not None else ('%s+' % num(v0))
            lab = '%s %s' % (b['band'].lower() if lab not in ('west row', 'east row') else lab, vc)
            if lab.startswith('the bay'):
                lab = 'the bay %s+ · to v %s' % (num(v0), num(D['bay_to']))
        vtxt(d, bx0 + 5, y + bar_h + 8 + 56, lab, 'body_b', 8.4, (233, 220, 198))
    y += bar_h + 128

    # AT A GLANCE
    txt(d, ix, y, 'AT A GLANCE', 'body_b', 10.0, GOLD, 'lm', spacing=1.6)
    y += 16
    line1 = ('%d lots · %d shopfronts · open lot P · grandstand GS · %d gates · %d ride features' % (
        len(D['lots']), D['shopfronts'], len(D['gates']), len(D['features'])))
    line2 = ('%d race formats · %d walk anchors · %d sign boards (%d live) · 1 pier · bay to v %s' % (
        len(D['races']), len(D['anchors']), D['n_boards'], D['live_boards'], num(D['bay_to'])))
    for ln in (line1, line2):
        txt(d, ix, y, ln, 'body', 9.3, WHITE, 'lm')
        y += 14.5


# ---------- main ----------
def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    out = argv[0] if argv else OUT
    D = load_plan(PLAN)
    canvas = Image.new('RGBA', (W * SS, H * SS), BG + (255,))
    d = ImageDraw.Draw(canvas, 'RGBA')
    draw_header(d, D)
    for P in panel_defs(D):
        draw_panel(canvas, d, D, P)
    draw_key(d, D)
    draw_footer(d)
    img = canvas.convert('RGB').resize((W, H), Image.LANCZOS)
    img.save(out, 'PNG', optimize=True)
    shown = os.path.relpath(out, os.getcwd())
    if shown.startswith('..'):
        shown = out
    print('wrote %s (%d x %d): %d lots, %d gates, %d ride features, %d sign boards (%d live)' % (
        shown, W, H, len(D['lots']), len(D['gates']), len(D['features']),
        D['n_boards'], D['live_boards']))


if __name__ == '__main__':
    main()
