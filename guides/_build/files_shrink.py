"""Makes the PDFs of files_pdf.js small enough for a phone: Chrome writes dotted letters as thousands of very exact numbers;
this rounds them (no visible change) and packs the file again; the preview PNG becomes WebP.  Needs: pip install pymupdf pillow
   python guides/_build/files_shrink.py guides/pdf/handwriting-*.png      (called by files_pdf.js)"""
import re, sys, os
import pymupdf
from PIL import Image

NUM = re.compile(rb'(?<![\w/#.])-?\d+\.\d+')

def shrink(pdf):
    d = pymupdf.open(pdf)
    for x in range(1, d.xref_length()):
        if not d.xref_is_stream(x):
            continue
        kind = d.xref_object(x, compressed=True)
        s = d.xref_stream(x)
        if s is None or len(s) < 3000 or b'/Length1' in kind.encode() or '/Subtype/Image' in kind or b' c' not in s:
            continue
        if re.search(rb'[^\x09\x0a\x0d\x20-\x7e]', s[:2000]):      # not a page or glyph drawing
            continue
        big = max((abs(float(m)) for m in NUM.findall(s)[:4000]), default=0) > 400      # letters are drawn in units of 1/1000 or finer
        fmt = (lambda m: b'%d' % round(float(m.group()))) if big and b'BT' not in s else (lambda m: (b'%.2f' % float(m.group())).rstrip(b'0').rstrip(b'.'))
        d.update_stream(x, NUM.sub(fmt, s))
    tmp = pdf + '.tmp'
    d.save(tmp, garbage=4, deflate=True, clean=False, use_objstms=1)
    d.close()
    os.replace(tmp, pdf)

WIDTH = next((int(a[8:]) for a in sys.argv if a.startswith('--width=')), 480)
for png in (a for a in sys.argv[1:] if not a.startswith('--')):
    pdf = png[:-4] + '.pdf'
    before = os.path.getsize(pdf)
    shrink(pdf)
    if png == pdf:      # a PDF of many pages (tools/learn_pdf.js): the picture is its first page
        d = pymupdf.open(pdf); x = d[0].get_pixmap(dpi=150); d.close()
        im = Image.frombytes('RGB', (x.width, x.height), x.samples)
    else:
        im = Image.open(png).convert('RGB')
    im.resize((WIDTH, round(WIDTH * im.height / im.width)), Image.LANCZOS).save(png[:-4] + '.webp', quality=72, method=6)
    if png != pdf:
        os.remove(png)
    print(os.path.basename(pdf), before // 1024, '->', os.path.getsize(pdf) // 1024, 'KB, picture', os.path.getsize(png[:-4] + '.webp') // 1024, 'KB')
