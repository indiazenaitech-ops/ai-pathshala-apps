"""Excel files of the blank forms (attendance sheet, salary slip, timetable), called by tools/forms_pdf.js:
   node tools/forms.js --json | python -X utf8 tools/forms_xlsx.py forms/files
The totals are formulas. No names, no sample data, no macros."""
import json, os, sys
from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as col
from openpyxl.worksheet.datavalidation import DataValidation
from datetime import datetime

OUT, DATA = sys.argv[1], json.load(sys.stdin)
thin = Side(style='thin', color='555555')
BOX, LINE = Border(left=thin, right=thin, top=thin, bottom=thin), Border(bottom=Side(style='dotted', color='333333'))
HEAD, SOFT = PatternFill('solid', fgColor='E8F3F1'), PatternFill('solid', fgColor='F5F5F5')
MID, LEFT = Alignment(horizontal='center', vertical='center', wrap_text=True), Alignment(horizontal='general', vertical='center', wrap_text=True)
TITLE = {'en': str.title}


def book(lang, d, wide):
    wb = Workbook(); ws = wb.active; ws.title = d['title'][:31]
    ws.sheet_view.rightToLeft = lang == 'ur'; ws.sheet_view.showGridLines = False
    ws.page_setup.orientation = 'landscape' if wide else 'portrait'; ws.page_setup.paperSize = 9
    ws.page_setup.fitToWidth, ws.page_setup.fitToHeight, ws.sheet_properties.pageSetUpPr.fitToPage = 1, 0, True
    m = ws.page_margins; m.left = m.right = .35; m.top, m.bottom, m.footer = .4, .65, .3
    ws.oddFooter.right.text = 'apnipathshala.ai'
    wb.properties.creator, wb.properties.title = 'AI Pathshala, apnipathshala.ai', d['title']
    wb.properties.created = wb.properties.modified = datetime(2026, 12, 24)
    return wb, ws


def put(ws, r, c, v=None, bold=False, box=True, fill=None, al=LEFT, size=11, to=None, fmt=None):
    x = ws.cell(r, c, v); x.font = Font(name='Nirmala UI', size=size, bold=bold); x.alignment = al
    for k in range(c, (to or c) + 1):
        y = ws.cell(r, k)
        if box: y.border = BOX
        if fill: y.fill = fill
    if to and to > c: ws.merge_cells(start_row=r, start_column=c, end_row=r, end_column=to)
    if fmt: x.number_format = fmt
    return x


def field(ws, r, c, label, a, b):
    """a label and a line to write on, from column a to b"""
    put(ws, r, c, label, bold=True, box=False, to=a - 1, size=10)
    for k in range(a, b + 1): ws.cell(r, k).border = LINE
    ws.merge_cells(start_row=r, start_column=a, end_row=r, end_column=b); ws.cell(r, a).font = Font(name='Nirmala UI', size=11)


def attendance(lang, d):
    wb, ws = book(lang, d, True); last = 2 + d['days']; P, A = d['keys'][0][0], d['keys'][1][0]
    put(ws, 1, 1, TITLE.get(lang, str)(d['title']), True, False, al=MID, size=16, to=last + 2); ws.row_dimensions[1].height = 30
    field(ws, 2, 1, d['head'][0], 2, 9); field(ws, 2, 11, d['head'][1], 14, 17); field(ws, 2, 19, d['head'][2], 22, 26); field(ws, 2, 28, d['head'][3], 31, last + 2); ws.row_dimensions[2].height = 24
    for i, v in enumerate([d['cols'][0], d['cols'][1]] + list(range(1, d['days'] + 1)) + [d['cols'][3], d['cols'][4]]): put(ws, 4, i + 1, v, True, fill=HEAD, al=MID, size=9)
    ws.row_dimensions[4].height = 30
    for r in range(5, 5 + d['rows']):
        put(ws, r, 1, r - 4, al=MID, size=10); put(ws, r, 2, size=10)
        for c in range(3, last + 1): put(ws, r, c, al=MID, size=9)
        rng = f'{col(3)}{r}:{col(last)}{r}'
        for c, k in ((last + 1, P), (last + 2, A)): put(ws, r, c, f'=IF(COUNTA({rng})=0,"",COUNTIF({rng},"{k}"))', True, fill=SOFT, al=MID, size=10)
    end = 4 + d['rows']; area = f'C5:{col(last)}{end}'
    dv = DataValidation(type='list', formula1='"' + ','.join(k[0] for k in d['keys']) + '"', allow_blank=True, showErrorMessage=False); ws.add_data_validation(dv); dv.add(area)
    ws.conditional_formatting.add(area, CellIsRule(operator='equal', formula=[f'"{A}"'], fill=PatternFill('solid', bgColor='FBD5D5'), font=Font(color='B91C1C', bold=True)))
    put(ws, end + 2, 1, '   '.join(f'{k} = {v}' for k, v in d['keys']), box=False, to=17, size=9); field(ws, end + 2, 19, d['sign'][0], 24, 27); field(ws, end + 2, 28, d['sign'][1], 32, last + 2)
    ws.column_dimensions['A'].width, ws.column_dimensions['B'].width = 7, 26
    for c in range(3, last + 1): ws.column_dimensions[col(c)].width = 4
    ws.column_dimensions[col(last + 1)].width = ws.column_dimensions[col(last + 2)].width = 9
    ws.freeze_panes = 'C5'; ws.print_title_rows = '4:4'
    return wb


def salary(lang, d):
    wb, ws = book(lang, d, False); money = '#,##0.00'
    for c, w in zip('ABCD', (34, 17, 34, 17)): ws.column_dimensions[c].width = w
    field(ws, 1, 1, d['head'][0], 2, 4); field(ws, 2, 1, d['head'][1], 2, 4)
    put(ws, 4, 1, TITLE.get(lang, str)(d['title']), True, False, al=MID, size=16, to=4); ws.row_dimensions[4].height = 30
    field(ws, 5, 1, d['month'], 2, 2); put(ws, 7, 1, d['emp_h'], True, fill=HEAD, to=4); r = 8
    for i in range(0, len(d['emp']), 2):
        for k, x in enumerate(d['emp'][i:i + 2]): put(ws, r, 1 + 2 * k, x, size=10); put(ws, r, 2 + 2 * k)
        if len(d['emp'][i:i + 2]) == 1: put(ws, r, 3); put(ws, r, 4)
        r += 1
    r += 1
    for c, v in enumerate((d['earn_h'], d['amount'], d['ded_h'], d['amount'])): put(ws, r, c + 1, v, True, fill=HEAD)
    a = r + 1
    for i in range(8):
        r += 1
        put(ws, r, 1, d['earn'][i] if i < len(d['earn']) else None, size=10); put(ws, r, 2, fmt=money); put(ws, r, 3, d['ded'][i] if i < len(d['ded']) else None, size=10); put(ws, r, 4, fmt=money)
    b = r; r += 1
    put(ws, r, 1, d['total_e'], True, fill=SOFT); put(ws, r, 2, f'=SUM(B{a}:B{b})', True, fill=SOFT, fmt=money); put(ws, r, 3, d['total_d'], True, fill=SOFT); put(ws, r, 4, f'=SUM(D{a}:D{b})', True, fill=SOFT, fmt=money)
    r += 2; put(ws, r, 1, d['net'], True, size=13, fill=HEAD); put(ws, r, 2, f'=B{r - 2}-D{r - 2}', True, size=13, fill=HEAD, to=4, fmt='"₹" ' + money); ws.row_dimensions[r].height = 28
    r += 1; put(ws, r, 1, d['words'], size=10); put(ws, r, 2, to=4)
    for k in range(1, r + 1):
        if k not in (4, r - 1): ws.row_dimensions[k].height = 21
    r += 4; field(ws, r, 1, d['sign'][1], 2, 2); field(ws, r, 3, d['sign'][0], 4, 4)
    return wb


def timetable(lang, d):
    wb, ws = book(lang, d, True); n = len(d['periods']) + 2
    put(ws, 1, 1, TITLE.get(lang, str)(d['title']), True, False, al=MID, size=16, to=n); ws.row_dimensions[1].height = 30
    field(ws, 2, 1, d['head'][0], 2, 4); field(ws, 2, 5, d['head'][1], 6, 6); field(ws, 2, 7, d['head'][2], 8, n); ws.row_dimensions[2].height = 24
    heads = d['periods'][:d['after']] + [''] + d['periods'][d['after']:]
    for r, first in ((4, d['corner']), (5, d['time'])):
        put(ws, r, 1, first, True, fill=HEAD, al=MID)
        for i, h in enumerate(heads): put(ws, r, i + 2, h if r == 4 else None, True, fill=HEAD, al=MID, size=10)
    for k, day in enumerate(d['days']):
        put(ws, 6 + k, 1, day, True, fill=HEAD, al=MID); ws.row_dimensions[6 + k].height = 50
        for c in range(2, n + 1): put(ws, 6 + k, c, al=MID)
    b = d['after'] + 2; ws.merge_cells(start_row=6, start_column=b, end_row=5 + len(d['days']), end_column=b)
    x = ws.cell(6, b, d['lunch']); x.font = Font(name='Nirmala UI', size=11, bold=True); x.alignment = Alignment(horizontal='center', vertical='center', text_rotation=90)
    for k in range(len(d['days'])): ws.cell(6 + k, b).fill = SOFT
    for c in range(1, n + 1): ws.column_dimensions[col(c)].width = 7 if c == b else 16
    return wb


MAKE = {'attendance-sheet': attendance, 'salary-slip': salary, 'class-timetable': timetable}
made = 0
for lang, forms in DATA.items():
    for k, d in forms.items():
        MAKE[k](lang, d).save(os.path.join(OUT, f'{k}-{lang}.xlsx')); made += 1
print(f'{made} Excel files')
