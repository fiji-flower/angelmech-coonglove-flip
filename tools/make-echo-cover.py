"""Rebuild assets/echo-ddt/cover.js from assets/echo-ddt/skate-plex-cover.png.

The EchoDDT TV stack hologram (echo-holo.js) paints the Skate Plex cover on the
three little CRT screens with a canvas. A file:// page cannot draw a PNG into a
canvas and read it back (the canvas gets tainted), so the cover also ships as a
900 px JPEG data URL in cover.js. Run from anywhere:

    python tools/make-echo-cover.py

Needs Pillow. The output is deterministic: the same 900 px JPEG q86 (progressive,
optimised) as the first build, 225,290 bytes of base64.
"""
from PIL import Image
import base64
import io
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'assets', 'echo-ddt', 'skate-plex-cover.png')
OUT = os.path.join(ROOT, 'assets', 'echo-ddt', 'cover.js')

src = Image.open(SRC).convert('RGB')
w = 900
h = round(src.size[1] * w / src.size[0])
small = src.resize((w, h), Image.LANCZOS)
buf = io.BytesIO()
small.save(buf, 'JPEG', quality=86, optimize=True, progressive=True)
jpg = buf.getvalue()
b64 = base64.b64encode(jpg).decode('ascii')
out = ('// Generated from assets/echo-ddt/skate-plex-cover.png (900 px JPEG data URL,\r\n'
       '// so the cover draws into a canvas without tainting a file:// page).\r\n'
       '// Rebuild with: python tools/make-echo-cover.py\r\n'
       'window.ECHO_DDT_COVER="data:image/jpeg;base64,' + b64 + '";\r\n')
with open(OUT, 'w', encoding='ascii', newline='') as f:
    f.write(out)
print('wrote', OUT, '-', w, 'x', h, 'JPEG', len(jpg), 'bytes ->', len(out), 'chars')
