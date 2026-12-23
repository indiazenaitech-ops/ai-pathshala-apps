"""Word file of the blank question paper, called by tools/forms_pdf.js:
   node tools/forms.js --json-word | python -X utf8 tools/forms_docx.py forms/files
Questions are a numbered list (a new line gets its own number); the lines to write on are tab leaders, so they shrink while you type."""
import json, os, sys
from datetime import datetime
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

OUT, DATA = sys.argv[1], json.load(sys.stdin)
WIDE = Mm(178)
LCID = {'en': 'en-IN', 'hi': 'hi-IN', 'bn': 'bn-IN', 'mr': 'mr-IN', 'gu': 'gu-IN', 'pa': 'pa-IN', 'or': 'or-IN', 'ta': 'ta-IN', 'te': 'te-IN', 'kn': 'kn-IN', 'ml': 'ml-IN', 'ur': 'ur-PK'}


def fonts(rpr, lang, size, bold=False):
    f = rpr.find(qn('w:rFonts'))
    if f is None:
        f = OxmlElement('w:rFonts'); rpr.insert(0, f)
    for a in list(f.attrib):
        del f.attrib[a]
    for k in ('ascii', 'hAnsi', 'eastAsia', 'cs'):      # all four: Word takes the first two for Indian letters too
        f.set(qn('w:' + k), {'en': 'Calibri', 'ur': 'Arial'}.get(lang, 'Nirmala UI'))
    for tag in ('w:b', 'w:bCs', 'w:sz', 'w:szCs', 'w:lang', 'w:rtl'):
        for e in rpr.findall(qn(tag)):
            rpr.remove(e)
    def add(tag, **at):
        e = OxmlElement(tag)
        for k, v in at.items():
            e.set(qn('w:' + k), v)
        rpr.append(e)
    if bold:
        add('w:b'); add('w:bCs')
    add('w:sz', val=str(int(size * 2))); add('w:szCs', val=str(int(size * 2)))
    if lang == 'ur':
        add('w:rtl')
    add('w:lang', val='en-IN', bidi=LCID[lang])


class Paper:
    def __init__(self, lang, d):
        self.l, self.doc = lang, Document()
        s = self.doc.sections[0]
        s.page_width, s.page_height = Mm(210), Mm(297)
        s.left_margin = s.right_margin = Mm(16); s.top_margin, s.bottom_margin, s.footer_distance = Mm(13), Mm(14), Mm(7)
        for n in ('Normal', 'List Number'):
            fonts(self.doc.styles[n].element.get_or_add_rPr(), lang, 11)
        for e in self.doc.styles['List Number'].element.iter(qn('w:contextualSpacing')):
            e.set(qn('w:val'), '0')      # Word drops the space between lines of a list otherwise
        c = self.doc.core_properties
        c.author, c.title, c.comments, c.created, c.modified = 'AI Pathshala, apnipathshala.ai', d['title'], '', datetime(2026, 12, 24), datetime(2026, 12, 24)
        f = s.footer.paragraphs[0]; self.fmt(f, 0, 0); f.alignment = WD_ALIGN_PARAGRAPH.RIGHT if lang != 'ur' else WD_ALIGN_PARAGRAPH.LEFT
        self.run(f, 'apnipathshala.ai', 8).font.color.rgb = RGBColor(0x77, 0x77, 0x77)

    def fmt(self, p, before=2, after=2, keep=False):
        f = p.paragraph_format
        f.space_before, f.space_after, f.line_spacing, f.keep_with_next = Pt(before), Pt(after), 1.0, keep
        if self.l == 'ur':
            b = OxmlElement('w:bidi'); p._p.get_or_add_pPr().insert_element_before(b, 'w:adjustRightInd', 'w:snapToGrid', 'w:spacing', 'w:ind', 'w:contextualSpacing', 'w:jc', 'w:rPr')
        return p

    def run(self, p, text, size=11, bold=False):
        r = p.add_run(text); fonts(r._r.get_or_add_rPr(), self.l, size, bold); return r

    def text(self, text, size=11, bold=False, mid=False, before=2, after=2, keep=False, box=None):
        p = self.fmt((box or self.doc).add_paragraph(), before, after, keep)
        if mid:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        self.run(p, text, size, bold); return p

    def line(self, label, width, size=11, bold=False, p=None, end='', before=3, after=3, value='', keep=False):
        """label ______ end: the leader fills what is left"""
        p = self.fmt(p if p is not None else self.doc.add_paragraph(), before, after, keep)
        t = p.paragraph_format.tab_stops
        t.add_tab_stop(width, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.SPACES if value else WD_TAB_LEADER.DOTS)
        self.run(p, label, size, bold)
        if value:
            self.run(p, value, size, True)
        self.run(p, '\t' + end, size); return p

    def pairs(self, cells):
        t = self.doc.add_table(rows=0, cols=2); t.autofit = False
        if self.l == 'ur':
            t._tbl.tblPr.append(OxmlElement('w:bidiVisual'))
        for i in range(0, len(cells), 2):
            row = t.add_row()
            for k, (label, value) in enumerate(cells[i:i + 2]):
                c = row.cells[k]; c.width = Mm(89); self.line(label + ': ', Mm(84), p=c.paragraphs[0], value=value)
        return t


def paper(lang, d):
    w = Paper(lang, d)
    w.line(d['head'][0] + ': ', WIDE, 13, True); w.line(d['head'][1] + ': ', WIDE, 12, True)
    w.pairs([[x, ''] for x in d['meta']] + [[d['max'], d['total']], [d['student'][1], '']]); w.line(d['student'][0] + ': ', WIDE)
    w.text(d['instr_h'], 11, True, before=8, keep=True)
    for x in d['instr']:
        w.text('•  ' + x, 10.5, before=0, after=1)
    for s in d['sections']:
        p = w.text(s['h'], 13, True, mid=True, before=12, after=0, keep=True); p.paragraph_format.page_break_before = s is d['sections'][1]
        w.line(s['sub'], WIDE, 10 if len(s['sub'] + s['marks']) > 70 else 11, True, end=s['marks'], value=' ', before=1, after=4, keep=True)
        for i in range(s['n']):
            p = w.doc.add_paragraph(style='List Number'); w.line('', WIDE, p=p, end=f"  ({s['m']})", before=10 if s['n'] < 10 else 6, after=3, keep=s.get('mcq', 0) > i or s.get('lines', 1) > 1)
            if s.get('mcq', 0) > i:
                p = w.fmt(w.doc.add_paragraph(), 0, 4); p.paragraph_format.left_indent = Mm(7)
                for k in range(1, 4):
                    p.paragraph_format.tab_stops.add_tab_stop(Mm(7 + 43 * k), WD_TAB_ALIGNMENT.LEFT, WD_TAB_LEADER.DOTS)
                p.paragraph_format.tab_stops.add_tab_stop(WIDE, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
                w.run(p, '\t'.join(f'({x}) ' for x in 'abcd') + '\t')
            if s.get('lines', 1) > 1:
                p = w.line('', WIDE, before=3, after=3); p.paragraph_format.left_indent = Mm(7)
        if s.get('or'):
            w.text(d['or'], 11, True, mid=True, before=2, after=2, keep=True)
            for _ in range(2):
                p = w.line('', WIDE, before=3, after=3); p.paragraph_format.left_indent = Mm(7)
    w.doc.save(os.path.join(OUT, f'question-paper-{lang}.docx'))


n = 0
for lang, forms in DATA.items():
    for fid, d in forms.items():
        if fid != 'question-paper':
            sys.exit('no Word layout for ' + fid)
        paper(lang, d); n += 1
print(n, 'Word files')
