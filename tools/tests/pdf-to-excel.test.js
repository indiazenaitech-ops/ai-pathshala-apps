/* Interaction test for PDF to Excel & Excel to PDF (run by tools/verify.js in en and hi).
   Makes its own PDFs (most of them written by hand below, some printed by the browser), turns each one into a table in the tool and compares
   the result cell by cell with what went in. No file from outside is used. */
const fs = require('fs'), zlib = require('zlib'), crypto = require('crypto');

/* ------------------------------------------------------------------ a small PDF writer */
const HELV = {}; ('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584').split(' ').forEach((w, i) => { HELV[String.fromCharCode(32 + i)] = +w; });
const wide = (s, z) => [...s].reduce((a, c) => a + (HELV[c] || 556), 0) * z / 1000;
const esc = (s) => s.replace(/[\\()]/g, '\\$&');
const FONT = (name, extra) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding ${extra || ''} >>`;
const FONTS = { F1: FONT('Helvetica'), F2: FONT('Helvetica-Bold'), F3: FONT('Helvetica-Oblique'), F4: FONT('Times-Roman'), F5: FONT('Courier') };
function rc4(key, data) { const s = [...Array(256).keys()]; let j = 0; for (let i = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; } const out = Buffer.alloc(data.length); let a = 0, b = 0; for (let i = 0; i < data.length; i++) { a = (a + 1) & 255; b = (b + s[a]) & 255; [s[a], s[b]] = [s[b], s[a]]; out[i] = data[i] ^ s[(s[a] + s[b]) & 255]; } return out; }
const md5 = (b) => crypto.createHash('md5').update(b).digest();

/* pages: [{ w, h, rot, ops, fonts, xobj: { name: { dict, data } }, annots: [string] }] */
function makePdf(pages, o = {}) {
  const objs = [null, null], add = (body, data) => { objs.push({ body, data }); return objs.length; };
  const catalog = 1, tree = 2, fonts = new Map(), font = (d) => { if (!fonts.has(d)) fonts.set(d, add(d)); return fonts.get(d); }, kids = [], fields = [];
  pages.forEach((p) => {
    const f = Object.entries({ ...FONTS, ...(p.fonts || {}) }).map(([k, d]) => `/${k} ${font(d)} 0 R`).join(' ');
    const x = Object.entries(p.xobj || {}).map(([k, v]) => `/${k} ${add(v.dict.replace('@FONTS', `<< ${f} >>`), v.data)} 0 R`).join(' ');
    const an = (p.annots || []).map((a) => { const n = add(a); if (/\/FT/.test(a)) fields.push(n); return n + ' 0 R'; }).join(' ');
    const data = zlib.deflateSync(Buffer.from(p.ops, 'latin1')), c = add('<< /Filter /FlateDecode @LEN >>', data);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.w || 595} ${p.h || 842}]${p.rot ? ' /Rotate ' + p.rot : ''} /Resources << /Font << ${f} >>${x ? ` /XObject << ${x} >>` : ''} >> /Contents ${c} 0 R${an ? ` /Annots [${an}]` : ''} >>`));
  });
  objs[catalog - 1] = { body: `<< /Type /Catalog /Pages 2 0 R${fields.length ? ` /AcroForm << /Fields [${fields.map((n) => n + ' 0 R').join(' ')}] /DA (/Helv 0 Tf 0 g) /DR << /Font << /Helv ${font(FONTS.F1)} 0 R >> >> >>` : ''} >>` };
  objs[tree - 1] = { body: `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((n) => n + ' 0 R').join(' ')}] >>` };
  let trailer = '', key = null; const id = md5(Buffer.from('pdf-to-excel test'));
  if (o.password) {
    const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex'), pad = (s) => Buffer.concat([Buffer.from(s, 'latin1'), PAD]).subarray(0, 32), xor = (k, i) => Buffer.from(k.map((b) => b ^ i));
    let h = md5(pad('owner')); for (let i = 0; i < 50; i++) h = md5(h); let O = pad(o.password); for (let i = 0; i < 20; i++) O = rc4(xor(h, i), O);
    const P = Buffer.alloc(4); P.writeInt32LE(-44); key = md5(Buffer.concat([pad(o.password), O, P, id])); for (let i = 0; i < 50; i++) key = md5(key);
    let U = md5(Buffer.concat([PAD, id])); for (let i = 0; i < 20; i++) U = rc4(xor(key, i), U); U = Buffer.concat([U, Buffer.alloc(16)]);
    trailer = ` /Encrypt << /Filter /Standard /V 2 /R 3 /Length 128 /P -44 /O <${O.toString('hex')}> /U <${U.toString('hex')}> >>`;
  }
  const out = [Buffer.from('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n', 'latin1')], at = []; let len = out[0].length; const push = (b) => { b = Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1'); out.push(b); len += b.length; };
  objs.forEach((q, i) => {
    at.push(len); let d = q.data; if (d && key) { const n = i + 1; d = rc4(md5(Buffer.concat([key, Buffer.from([n & 255, n >> 8 & 255, n >> 16 & 255, 0, 0])])), d); }
    push(`${i + 1} 0 obj\n${d ? q.body.replace('@LEN', '/Length ' + d.length) : q.body}\n`); if (d) { push('stream\n'); push(d); push('\nendstream\n'); } push('endobj\n');
  });
  const xref = o.broken ? 77 : len; if (!o.broken) push(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, '0') + ' 00000 n \n').join('')}`);
  push(`trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>]${o.by ? ` /Info << /Producer (${o.by}) >>` : ''}${trailer} >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(out);
}
/* text at a place */
const T = (x, y, s, z = 11, f = 'F1') => `BT /${f} ${z} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${esc(s)}) Tj ET\n`;
const TR = (x, y, s, z = 11, f = 'F1') => T(x - wide(s, z) * (f === 'F2' && /[a-z]/i.test(s) ? 1.09 : 1), y, s, z, f);

/* ------------------------------------------------------------------ the PDFs written by hand */
const line = (x1, y1, x2, y2, w = 0.6) => `${w} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`;
const box = (x, y, w, h, g) => `${g} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 0 0 rg\n`;
/* a table: rows of texts, "a|b" in a cell = two lines; o: { x, y, w: [widths], al: 'lrc' per column, z, lead, gap (space between two rows), lines: 'all' 'h' 'v' 'head' 'box' '', head: rows, bold, stripe, mid } */
function tab(rows, o) {
  const z = o.z || 9, lead = o.lead || z * 1.2, pad = o.pad === undefined ? 4 : o.pad, x0 = o.x || 40, gap = o.gap === undefined ? 5 : o.gap, W = o.w.reduce((a, b) => a + b, 0), L = o.lines || '', edge = [x0]; o.w.forEach((w) => edge.push(edge[edge.length - 1] + w));
  let y = o.y || 780, ops = '', top = y; const ys = [y];
  rows.forEach((r, i) => {
    const cells = r.map((c) => String(c).split('|')), n = Math.max(1, ...cells.map((c) => c.length)), h = n * lead + gap;
    if (o.stripe && i % 2 && i >= (o.head || 0)) ops += box(x0, y - h, W, h, '0.92 0.95 0.92'); if (o.shade && i < (o.head || 0)) ops += box(x0, y - h, W, h, '0.8 0.85 0.95');
    cells.forEach((c, k) => { const a = (o.al || '')[k] || 'l', f = i < (o.head || 0) && o.bold !== false ? 'F2' : 'F1', down = o.mid ? (n - c.length) * lead / 2 : 0; c.forEach((s, q) => { if (!s) return; const yy = y - gap / 2 - z * 0.82 - q * lead - down; ops += a === 'r' ? TR(edge[k + 1] - pad, yy, s, z, f) : a === 'c' ? T((edge[k] + edge[k + 1]) / 2 - wide(s, z) * (f === 'F2' ? 1.05 : 1) / 2, yy, s, z, f) : T(edge[k] + pad, yy, s, z, f); }); });
    y -= h; ys.push(y);
  });
  if (L === 'all' || L === 'h') ys.forEach((v) => { ops += line(x0, v, x0 + W, v); }); if (L === 'all' || L === 'v') edge.forEach((v) => { ops += line(v, top, v, y); });
  if (L === 'v' || L === 'box') { ops += line(x0, top, x0 + W, top) + line(x0, y, x0 + W, y); if (o.head) ops += line(x0, ys[o.head], x0 + W, ys[o.head]); } if (L === 'box') ops += line(x0, top, x0, y) + line(x0 + W, top, x0 + W, y); if (L === 'head') ops += line(x0, ys[o.head || 1], x0 + W, ys[o.head || 1]);
  return { ops, y, edge, ys };
}
const truth = (rows) => rows.map((r) => r.map((c) => String(c).replace(/\|/g, ' ').trim()));
const inr = (n, d = 2) => { const s = Math.abs(n).toFixed(d), [a, b] = s.split('.'), t = a.length > 3 ? a.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + a.slice(-3) : a; return (n < 0 ? '-' : '') + t + (b ? '.' + b : ''); };
const usd = (n, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const eur = (n, d = 2) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const NAMES = 'Asha Kumari,Ravi Das,Meena Joshi,Imran Khan,Kavya Rao,John Mathew,Sunita Devi,Harpreet Singh,Farida Begum,Arjun Nair,Lakshmi Iyer,Bipin Patel,Nandini Roy,Tashi Dorje,Om Prakash,Rekha Pillai'.split(',');
const GOODS = 'Basmati rice 5 kg,Toor dal 1 kg,Sunflower oil 1 l,Sugar,Iodised salt,Tea leaves 250 g,Wheat flour 10 kg,Red chilli powder,Turmeric,Soap bar,Exercise book 200 pages,Ball pen blue,Geometry box,Milk powder 500 g,Biscuits,Matchbox pack of 10'.split(',');
const WORDS = ['UPI/DR/604512/ASHA STORES/HDFC', 'NEFT-SBIN0001234-RAVI TRADERS-INVOICE 118', 'ATM WDL MG ROAD PUNE', 'BY SALARY MARCH 2026', 'POS 4591XXXX1123 BIG BAZAAR MUMBAI', 'ACH D- LIC PREMIUM 00981', 'CHEQUE PAID TO MEENA JOSHI', 'INTEREST CREDIT'];
const S = [
  'The committee met on the first Monday of the month and looked at the accounts of every branch before it wrote this short report for the members.',
  'Nobody expected the rain to stop so early, but the fields had already taken in enough water for the seeds that were sown in the last week.',
  'Please read the list below with care and tell the office within ten days if anything in it is wrong, so that it can be put right in time.'];
const para = (x, y, w, s, z = 10) => { const out = []; let cur = ''; s.split(' ').forEach((q) => { if (cur && wide(cur + ' ' + q, z) > w) { out.push(cur); cur = q; } else cur = cur ? cur + ' ' + q : q; }); out.push(cur); return { ops: out.map((l, i) => T(x, y - i * z * 1.35, l, z)).join(''), y: y - out.length * z * 1.35 }; };
/* a bank statement: rows with wrapped words, money out, money in, balance */
function statement(n, o = {}) {
  const rows = []; let bal = o.open || 25000.5; for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(2026, 3, 1 + Math.floor(i / 1.7))), out = i % 4 !== 3, amt = Math.round((37 + (i * 7919) % 48211) * 100 + (i * 37) % 100) / 100, w = WORDS[i % 8] + ' ' + (100200300 + i * 7331); bal = Math.round((bal + (out ? -amt : amt * 3)) * 100) / 100;
    const day = o.day ? o.day(d) : String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/2026', cut = []; let cur = '';
    w.split(' ').forEach((q) => { if (cur && wide(cur + ' ' + q, 8) > (o.ww || 170)) { cut.push(cur); cur = q; } else cur = cur ? cur + ' ' + q : q; }); cut.push(cur);
    rows.push([day, cut.join('|'), out ? inr(amt) : '', out ? '' : inr(amt * 3), inr(bal)]);
  } return rows;
}

/* every case: { name, pdf, want: [tables: rows of texts], head: [number of head rows], ... } */
function byHand() {
  const out = [], add = (name, pages, want, more) => out.push({ ...(more || {}), name, want, pdf: makePdf(Array.isArray(pages) ? pages : [pages], more && more.pdf) });
  let r, t, u, p;
  /* 1: all lines drawn */
  r = [['No', 'Article', 'Quantity', 'Rate', 'Amount']]; GOODS.slice(0, 12).forEach((g, i) => { const q = 2 + (i * 5) % 11, m = 18.5 + (i * 73.25) % 640; r.push([i + 1, g, q, inr(m), inr(q * m)]); });
  add('ruled', { ops: T(40, 800, 'Price list for April', 15, 'F2') + tab(r, { w: [35, 200, 70, 90, 100], al: 'llrrr', head: 1, lines: 'all' }).ops + T(40, 470, 'Prices are for the shop at Station Road.', 9) }, [truth(r)], { head: [1] });
  /* 2: no line at all */
  add('bare', { ops: T(40, 800, 'Price list for April', 15, 'F2') + tab(r, { w: [35, 200, 70, 90, 100], al: 'llrrr', head: 1 }).ops + T(40, 470, 'Prices are for the shop at Station Road.', 9) }, [truth(r)], { head: [1] });
  /* 3: a statement over three pages, words in several lines, heads and page numbers again on every page */
  r = statement(66); const H3 = ['Date', 'Description', 'Withdrawal', 'Deposit', 'Balance']; p = []; for (let k = 0; k < 3; k++) { const part = [H3].concat(r.slice(k * 22, k * 22 + 22)); p.push({ ops: T(40, 810, 'City Bank Ltd', 12, 'F2') + T(400, 810, 'Account 00112233445', 9) + T(40, 794, 'Statement from 01/04/2026 to 30/06/2026', 9) + tab(part, { w: [65, 200, 85, 80, 90], al: 'llrrr', z: 8, y: 770, head: 1, gap: 6 }).ops + T(270, 24, `Page ${k + 1} of 3`, 8) }); }
  add('statement', p, [truth([H3].concat(r))], { head: [1], repeats: 2 });
  /* 4: only upright lines, rows close together */
  p = []; for (let k = 0; k < 2; k++) p.push({ ops: T(40, 810, 'Statement of account', 12, 'F2') + tab([H3].concat(r.slice(k * 24, k * 24 + 24)), { w: [65, 200, 85, 80, 90], al: 'llrrr', z: 8, y: 780, head: 1, gap: 1.5, lines: 'v' }).ops + T(270, 24, `Page ${k + 1} of 2`, 8) });
  add('upright', p, [truth([H3].concat(r.slice(0, 48)))], { head: [1], repeats: 1 });
  /* 5: Dr and Cr behind the amount */
  const dr = [['Date', 'Particulars', 'Vch No', 'Amount', 'Balance']]; for (let i = 0; i < 14; i++) dr.push([`${String(i + 3).padStart(2, '0')}-Apr-26`, WORDS[i % 8].slice(0, 26), 100 + i * 3, inr(500 + i * 1311.4) + (i % 3 ? ' Dr' : ' Cr'), inr(90500 - i * 811.25) + (i % 5 ? ' Cr' : ' Dr')]);
  add('dr-cr', { ops: tab(dr, { w: [65, 190, 60, 95, 105], al: 'llrrr', head: 1, lines: 'head' }).ops }, [truth(dr)], { head: [1] });
  /* 6: marks, coloured rows, roll numbers with 0 in front */
  r = [['Roll no', 'Name', 'Hindi', 'English', 'Maths', 'Total', '%']]; NAMES.forEach((n, i) => { const a = 40 + (i * 17) % 60, b = 35 + (i * 29) % 65, c = 30 + (i * 41) % 70; r.push(['00' + (12 + i), n, a, b, i === 5 ? 'AB' : c, a + b + (i === 5 ? 0 : c), ((a + b + (i === 5 ? 0 : c)) / 3).toFixed(1) + '%']); });
  add('stripes', { ops: T(40, 806, 'Class 7 B, half-yearly examination', 13, 'F2') + tab(r, { w: [60, 160, 55, 55, 55, 55, 55], al: 'llccccr', head: 1, stripe: 1, shade: 1, gap: 7 }).ops }, [truth(r)], { head: [1] });
  /* 7: heads in two lines, a line only under them */
  r = [['Item|code', 'Name of|the article', 'Opening|stock', 'Received|in the month', 'Closing|stock']]; GOODS.slice(0, 10).forEach((g, i) => r.push(['A' + (110 + i), g, 100 + i * 7, i % 3 ? 50 + i : 0, 80 + i * 3]));
  add('two-line-head', { ops: tab(r, { w: [60, 180, 75, 90, 75], al: 'llrrr', head: 1, lines: 'head' }).ops }, [truth(r)], { head: [1] });
  /* 8: a head over three columns, with lines */
  r = [['Roll', 'Name', 'Hindi', 'Maths', 'Science']]; NAMES.slice(0, 9).forEach((n, i) => r.push([i + 1, n, 50 + i * 3, 90 - i * 4, 61 + i]));
  t = tab(r, { w: [40, 150, 70, 70, 70], y: 760, al: 'llrrr', head: 1, lines: 'all' }); u = line(40, 760, 40, 778) + line(40, 778, 440, 778) + line(80, 760, 80, 778) + line(230, 760, 230, 778) + line(440, 760, 440, 778) + T(300, 765, 'Marks in', 9, 'F2');
  add('span-ruled', { ops: t.ops + u }, [[['', '', 'Marks in', '', '']].concat(truth(r))], { head: [2] });
  /* 9: the same without lines */
  add('span-bare', { ops: tab(r, { w: [40, 150, 70, 70, 70], y: 762, al: 'llrrr', head: 1 }).ops + T(318, 768, 'Marks in', 9, 'F2') }, [[['', '', 'Marks in', '', '']].concat(truth(r))], { head: [2], span: 1 });
  /* 10: two tables side by side */
  const a10 = [['Item', 'Price']].concat(GOODS.slice(0, 9).map((g, i) => [g, inr(20 + i * 31.5)])), b10 = [['Name', 'Phone', 'Days']].concat(NAMES.slice(0, 6).map((n, i) => [n, '98220' + (10000 + i * 137), 20 + i]));
  add('side-by-side', { ops: tab(a10, { x: 40, w: [140, 70], al: 'lr', head: 1, lines: 'all' }).ops + tab(b10, { x: 300, w: [110, 80, 45], al: 'llr', head: 1, lines: 'all' }).ops }, [truth(a10), truth(b10)], { head: [1, 1] });
  /* 11: the same without lines, not at the same heights */
  add('side-bare', { ops: tab(a10, { x: 40, w: [140, 70], al: 'lr', head: 1 }).ops + tab(b10, { x: 330, y: 773, w: [110, 80, 45], al: 'llr', head: 1, gap: 8 }).ops }, [truth(a10), truth(b10)], { head: [1, 1] });
  /* 12: text, a table, text, another table with other columns */
  u = para(40, 790, 500, S[0] + ' ' + S[2]); t = tab(a10, { y: u.y - 12, w: [170, 80], al: 'lr', head: 1 }); let v = para(40, t.y - 26, 500, S[1]); const w12 = tab(b10, { y: v.y - 12, w: [150, 110, 60], al: 'llr', head: 1 }), z12 = para(40, w12.y - 26, 500, S[1] + ' ' + S[0]);
  add('text-between', { ops: u.ops + t.ops + v.ops + w12.ops + z12.ops }, [truth(a10), truth(b10)], { head: [1, 1] });
  /* 13: 1.000,00 and 31.12.2026 */
  r = [['Datum', 'Text', 'Betrag', 'Saldo']]; let b13 = 10250.4; for (let i = 0; i < 12; i++) { const a = (i % 3 ? -1 : 1) * (18.2 + i * 377.31); b13 += a; r.push([`${String(i * 2 + 3).padStart(2, '0')}.12.2026`, ['Miete', 'Lohn', 'Einkauf Markt', 'Strom'][i % 4], eur(a), eur(b13)]); }
  add('european', { w: 595, ops: tab(r, { w: [80, 180, 90, 90], al: 'llrr', head: 1, lines: 'h' }).ops }, [truth(r)], { head: [1], mode: { dot: ',' } });
  /* 14: American dates and dollars */
  r = [['Date', 'Description', 'Amount', 'Balance']]; for (let i = 0; i < 12; i++) r.push([`${String(1 + i % 12).padStart(2, '0')}/${String(9 + i).padStart(2, '0')}/2026`, ['Rent', 'Payroll', 'Groceries', 'Refund'][i % 4], (i % 2 ? '-$' : '$') + usd(12.5 + i * 401.7), '$' + usd(8000 + i * 77.77)]);
  add('american', { w: 612, h: 792, ops: tab(r, { y: 740, w: [80, 180, 90, 90], al: 'llrr', head: 1 }).ops }, [truth(r)], { head: [1], mode: { mdy: true } });
  /* 15: all ways to write a minus */
  r = [['Account', 'This year', 'Last year'], ['Sales', '1,250.00', '1,100.00'], ['Returns', '(75.50)', '(60.00)'], ['Discount', '-12.25', '-8.00'], ['Freight', '33.10-', '20.00-'], ['Difference', '\u2212 4.00'.replace('\u2212', '-'), '-1.00'], ['Total', '1,125.15', '1,011.00']];
  add('minus', { ops: tab(r, { w: [150, 90, 90], al: 'lrr', head: 1, lines: 'head' }).ops }, [truth(r)], { head: [1] });
  /* 16: numbers that are no numbers */
  r = [['Card number', 'Mobile', 'PIN code', 'Ref', 'Paid']]; for (let i = 0; i < 8; i++) r.push(['50412233445566' + (71 + i) + '12', '+91 98220 ' + (41000 + i), 411001 + i, '000' + (451 + i), inr(100 * (i + 1), 0)]);
  add('codes', { ops: tab(r, { w: [140, 110, 70, 60, 70], al: 'llllr', head: 1, lines: 'all' }).ops }, [truth(r)], { head: [1] });
  /* 17: texts that begin like a formula */
  r = [['Key', 'Formula', 'Result'], ['1', '=SUM(A1:A9)', '45'], ['2', '=1+1', '2'], ['3', '@home', '7'], ['4', '-ve', '3'], ['5', '=HYPERLINK("x","y")', '0']];
  add('formula', { ops: tab(r, { w: [50, 200, 80], al: 'llr', head: 1, lines: 'all' }).ops }, [truth(r)], { head: [1] });
  /* 18: lines, cells with several lines, short ones in the middle */
  r = [['No', 'Work', 'Who', 'Until']]; for (let i = 0; i < 7; i++) r.push([i + 1, ['Count the chairs in|the big hall and tell|the office', 'Call the printer', 'Write to the parents|about the bus'][i % 3], ['Ravi Das|and Meena', 'Asha'][i % 2], `${i + 3} May 2026`]);
  add('tall-cells', { ops: tab(r, { w: [35, 190, 110, 90], al: 'clll', head: 1, lines: 'all', mid: 1 }).ops }, [truth(r)], { head: [1] });
  /* 19: lines, three pages, no heads again */
  r = [['No', 'Name', 'Village', 'Amount']]; for (let i = 0; i < 100; i++) r.push([i + 1, NAMES[i % 16], ['Rampur', 'Sultanpur', 'Devgaon'][i % 3], inr(250 + i * 13.5)]);
  p = [r.slice(0, 41), r.slice(41, 81), r.slice(81)].map((q, k) => ({ ops: tab(q, { w: [50, 170, 120, 100], al: 'rllr', head: k ? 0 : 1, lines: 'all' }).ops + T(290, 20, String(k + 1), 8) }));
  add('three-pages', p, [truth(r)], { head: [1] });
  /* 20: lines, heads again, wide page that lies on its side */
  r = [['Month', 'North', 'South', 'East', 'West', 'Central', 'Total']]; 'January,February,March,April,May,June,July,August,September'.split(',').forEach((m, i) => { const q = [3100, 4200, 2900, 5100, 3300].map((x) => x + i * 173); r.push([m].concat(q.map((x) => usd(x, 0)), [usd(q.reduce((a, b) => a + b, 0), 0)])); });
  t = tab(r, { x: 60, y: 540, w: [110, 90, 90, 90, 90, 90, 100], al: 'lrrrrrr', head: 1, lines: 'all' }); add('turned-page', { w: 595, h: 842, rot: 90, ops: '0 1 -1 0 595 0 cm\n' + t.ops }, [truth(r)], { head: [1] });
  /* 21: the sign of the money stands alone at the left edge of the cell */
  r = [['Item', 'Budget', 'Spent']]; for (let i = 0; i < 8; i++) r.push([GOODS[i], usd(1200 + i * 311.1), usd(90 + i * 211.7)]);
  t = tab(r, { w: [170, 100, 100], al: 'lrr', head: 1, lines: 'head' }); u = ''; for (let i = 1; i < 9; i++) u += T(222, t.ys[i] - 2.5 - 9 * 0.82, '$', 9) + T(322, t.ys[i] - 2.5 - 9 * 0.82, '$', 9);
  add('sign-apart', { ops: t.ops + u }, [[truth(r)[0]].concat(truth(r).slice(1).map((q) => [q[0], '$ ' + q[1], '$ ' + q[2]]))], { head: [1] });
  /* 22: fourteen narrow columns in small letters */
  r = [['Product'].concat('Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'.split(','), ['Total'])]; GOODS.forEach((g, i) => { const q = [...Array(12)].map((x, k) => (i * 31 + k * 57) % 900 + (k === i % 12 ? 1000 : 0)); r.push([g].concat(q.map((x) => usd(x, 0)), [usd(q.reduce((a, b) => a + b, 0), 0)])); });
  add('many-columns', { w: 842, h: 595, ops: tab(r, { y: 540, x: 30, w: [120].concat(Array(12).fill(47), [55]), al: 'l' + 'r'.repeat(13), z: 6.5, head: 1, gap: 4 }).ops }, [truth(r)], { head: [1] });
  /* 23: a report of an old program: typewriter letters, each line one text with spaces */
  r = [['DATE', 'PARTICULARS', 'DEBIT', 'CREDIT', 'BALANCE']]; u = ''; const C = (s, n, right) => right ? String(s).padStart(n) : String(s).padEnd(n); let yy = 790; const row = (q) => { u += T(40, yy, (C(q[0], 11) + C(q[1], 26) + C(q[2], 13, 1) + C(q[3], 13, 1) + C(q[4], 14, 1)).trimEnd(), 9, 'F5'); yy -= 12; };
  row(r[0]); u += T(40, yy, '-'.repeat(78), 9, 'F5'); yy -= 12; statement(30).forEach((q) => { const z = [q[0], q[1].split('|')[0].slice(0, 24).trim(), q[2], q[3], q[4]]; r.push(z); row(z); });
  add('typewriter', { ops: u }, [truth(r)], { head: [1] });
  /* 24: every letter placed on its own */
  r = [['Code', 'Name', 'Units', 'Value']]; for (let i = 0; i < 10; i++) r.push(['K-' + (20 + i), NAMES[i], 11 + i * 9, inr(1500 + i * 975.5)]);
  t = tab(r, { w: [70, 160, 60, 100], al: 'llrr', head: 1 }).ops.replace(/BT \/(F\d) ([\d.]+) Tf 1 0 0 1 ([\d.]+) ([\d.]+) Tm \((.*)\) Tj ET\n/g, (m, f, z, x, y, s) => { let X = +x, o = `BT /${f} ${z} Tf `; [...s].forEach((c) => { if (c !== ' ') o += `1 0 0 1 ${X.toFixed(2)} ${y} Tm (${esc(c)}) Tj `; X += wide(c, +z) * (f === 'F2' ? 1.06 : 1); }); return o + 'ET\n'; });
  add('letter-by-letter', { ops: t }, [truth(r)], { head: [1] });
  /* 25: rows that name a group, and sums between */
  r = [['Item', 'Quantity', 'Amount'], ['Kitchen', '', ''], ['Rice', '12', '1,440.00'], ['Oil', '4', '620.00'], ['Total kitchen', '16', '2,060.00'], ['Office', '', ''], ['Paper', '10', '2,900.00'], ['Pens', '50', '500.00'], ['Total office', '60', '3,400.00'], ['Grand total', '76', '5,460.00']];
  add('groups', { ops: tab(r, { w: [200, 80, 100], al: 'lrr', head: 1, lines: 'head' }).ops }, [truth(r)], { head: [1] });
  /* 26: a bill: address, small facts, the table of the goods, the sum under it */
  r = [['Sl', 'Description of goods', 'HSN', 'Qty', 'Rate', 'Amount']]; for (let i = 0; i < 5; i++) r.push([i + 1, GOODS[i], 1006 + i * 11, 5 + i, inr(120 + i * 7.5), inr((5 + i) * (120 + i * 7.5))]);
  const s26 = [['Taxable value', '4,410.00'], ['GST 5%', '220.50'], ['Total', '4,630.50']]; t = tab(r, { y: 640, w: [30, 190, 60, 45, 80, 95], al: 'llrrrr', head: 1, lines: 'all' });
  add('bill', { ops: T(40, 800, 'TAX INVOICE', 16, 'F2') + T(40, 780, 'Asha Stores, 14 Market Road, Pune 411001') + T(40, 755, 'Invoice no: 118') + T(330, 755, 'Date: 4 May 2026') + T(40, 740, 'Buyer: Ravi Traders') + T(330, 740, 'Place: Nashik') + t.ops + s26.map((q, i) => T(380, t.y - 20 - i * 15, q[0], 9) + TR(536, t.y - 20 - i * 15, q[1], 9)).join('') + T(40, 300, 'Thank you for your order.') }, [truth(r)], { head: [1], also: 1 });
  /* 27: closely set columns, no lines, no bold */
  r = [['Sr', 'Party name', 'Town', 'Opening', 'Sales', 'Paid', 'Closing']]; for (let i = 0; i < 25; i++) r.push([i + 1, NAMES[i % 16] + (i % 4 ? '' : ' and Sons'), ['Pune', 'New Delhi', 'Kolkata', 'Navi Mumbai'][i % 4], inr(2000 + i * 991), inr(10500 + i * 1207), inr(9000 + i * 1100), inr(3500 + i * 1098)]);
  add('close', { ops: tab(r, { w: [24, 118, 66, 62, 62, 62, 62], al: 'rllrrrr', z: 8, pad: 2.5, bold: false, gap: 3 }).ops }, [truth(r)], { head: [1] });
  /* 28: many empty cells */
  r = [['Day', 'Morning', 'Noon', 'Evening', 'Note']]; 'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday'.split(',').forEach((d, i) => r.push([d, i % 2 ? 'Ravi' : '', i % 3 ? '' : 'Asha', i % 4 === 1 ? 'Meena' : '', i === 4 ? 'Hall closed' : '']));
  add('holes', { ops: tab(r, { w: [90, 80, 80, 80, 110], head: 1, lines: 'all', gap: 8 }).ops }, [truth(r)], { head: [1] });
  /* 29: two lists on two pages, with other heads: the second one does not go on with the first */
  r = [['Bill no', 'Supplier', 'Amount']]; for (let i = 0; i < 18; i++) r.push(['P-' + (301 + i), ['Gupta and Sons', 'Metro Paper', 'City Gas'][i % 3], inr(410 + i * 1733.2)]);
  u = [['Month', 'Adults', 'Children', 'Total']]; 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug'.split(',').forEach((m, i) => u.push([m, 310 + i * 17, 120 + i * 9, 430 + i * 26]));
  add('two-lists', [{ ops: T(40, 806, 'Purchases', 13, 'F2') + tab(r, { w: [90, 190, 100], al: 'llr', head: 1 }).ops }, { ops: T(40, 806, 'Visitors by month', 13, 'F2') + tab(u, { w: [90, 90, 90, 90], al: 'lrrr', head: 1 }).ops }], [truth(r), truth(u)], { head: [1, 1] });
  /* 30: every class on a page of its own, with the same heads: only the title says that it is another table */
  t = ['Class 7 A', 'Class 7 B', 'Class 8 A'].map((c, k) => [c, [['Roll', 'Name', 'Hindi', 'Maths']].concat(NAMES.slice(k, k + 10).map((n, i) => [i + 1, n, 41 + (i * 13 + k * 7) % 55, 38 + (i * 29 + k * 5) % 60]))]);
  add('classes', t.map(([c, q]) => ({ ops: T(40, 808, 'Green Valley School', 14, 'F2') + T(40, 790, c, 11, 'F2') + tab(q, { y: 776, w: [50, 160, 70, 70], al: 'llrr', head: 1 }).ops })), t.map((q) => truth(q[1])), { head: [1, 1, 1] });
  /* 31: a font whose hyphen is called U+2010 and whose brackets are called U+FD3E and U+FD3F, as several programs write them */
  const odd = (n) => `<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [40 /uniFD3E /uniFD3F 45 /uni2010] >> >>`;
  r = [['Date', 'Item (new)', 'Rate (Rs)', 'Change']]; for (let i = 0; i < 9; i++) r.push([`${String(i + 1).padStart(2, '0')}-Jan-26`, GOODS[i] + ' (A)', inr(100 + i * 71.5), (i % 2 ? '-' : '') + (0.4 + i * 1.3).toFixed(1) + '%']);
  add('odd-signs', { fonts: { F1: odd('Helvetica'), F2: odd('Helvetica-Bold') }, ops: tab(r, { w: [90, 200, 90, 80], al: 'llrr', head: 1 }).ops }, [truth(r)], { head: [1] });
  /* 32: Excel itself printed it: no space on the whole page, a number and a text very close together */
  r = [['Room', 'Floor', 'Key']]; for (let i = 0; i < 8; i++) r.push(['R' + (101 + i), i >> 2, 'K-00' + (i + 1)]);
  add('excel-tight', { ops: tab(r, { w: [70, 38, 80], al: 'lrl', pad: 2.2, head: 1, bold: false }).ops }, [truth(r)], { head: [1], pdf: { by: 'Microsoft Excel for Microsoft 365' } });
  /* 33: the days of a month as heads, letters below */
  r = [['Name'].concat([...Array(14)].map((x, i) => i + 1))]; NAMES.slice(0, 10).forEach((n, i) => r.push([n].concat([...Array(14)].map((x, k) => (i * 5 + k * 3) % 11 ? 'P' : 'A'))));
  add('register', { ops: tab(r, { w: [120].concat(Array(14).fill(26)), al: 'l' + 'c'.repeat(14), head: 1, bold: false, lines: 'all' }).ops }, [truth(r)], { head: [1] });
  /* 34: a sum in the middle, more lines after it: nothing to warn about */
  r = [['Assets', '2026', '2025'], ['Cash', '1,200.00', '1,100.00'], ['Stock', '3,300.00', '2,900.00'], ['Total current assets', '4,500.00', '4,000.00'], ['Machines', '8,000.00', '8,500.00'], ['Land', '5,000.00', '5,000.00']];
  add('sum-in-between', { ops: tab(r, { w: [200, 90, 90], al: 'lrr', head: 1, lines: 'head' }).ops }, [truth(r)], { head: [1], calm: 1 });
  return out;
}

/* PDFs that cannot simply be compared with one table: a scan, hidden letters, a password, questions, a page without a table */
const bmp = (w, h) => { const d = Buffer.alloc(w * h * 3); for (let i = 0; i < d.length; i++) d[i] = (i * 37 + (i >> 7) * 11) & 255; return { dict: `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode @LEN >>`, data: zlib.deflateSync(d) }; };
function special() {
  const day = [['Date', 'What', 'Paid'], ['01/02/2027', 'Rent', '1.234'], ['03/04/2027', 'Paper', '5.678'], ['05/06/2027', 'Water', '2.345'], ['07/08/2027', 'Tea', '9.876']], o = { w: [90, 150, 90], al: 'llr', head: 1, lines: 'all' };
  const many = [['No', 'Article', 'Amount']]; for (let i = 0; i < 4000; i++) many.push([i + 1, GOODS[i % 16], inr(10 + (i * 7919) % 100000 / 7)]);
  const long = []; for (let p = 0; p < 100; p++) long.push({ ops: T(40, 812, 'Stock of the whole year', 9) + tab([many[0]].concat(many.slice(1 + p * 40, 41 + p * 40)), { y: 796, w: [50, 250, 110], al: 'rlr', head: 1, lines: 'head', gap: 7 }).ops + T(280, 22, `Page ${p + 1} of 100`, 8) });
  const three = [['Code', 'Name', 'Units', 'Value']]; for (let i = 0; i < 9; i++) three.push(['K-' + (20 + i), NAMES[i], 11 + i * 9, inr(1500 + i * 975.5)]);
  return {
    ask: makePdf([{ ops: tab(day, o).ops }]), secret: makePdf([{ ops: tab(day, o).ops }], { password: 'open-7' }), scan: makePdf([{ ops: 'q 595 0 0 842 0 0 cm /Im1 Do Q\n', xobj: { Im1: bmp(120, 170) } }]),
    letter: makePdf([{ ops: para(60, 780, 470, S[0], 11).ops + para(60, 720, 470, S[1], 11).ops + para(60, 660, 470, S[2], 11).ops }]), empty: makePdf([{ ops: '' }]), half: makePdf([{ ops: tab(three, { w: [70, 160, 60, 100], al: 'llrr', head: 1 }).ops }, { ops: 'q 595 0 0 842 0 0 cm /Im1 Do Q\n', xobj: { Im1: bmp(121, 170) } }]),
    three, edit: makePdf([{ ops: tab(three, { w: [70, 160, 60, 100], al: 'llrr', head: 1 }).ops }]), many, long: makePdf(long)
  };
}

/* ------------------------------------------------------------------ printed by the browser: [css, html, more]. What must come out is read from the page that is printed */
const td = (r, h) => '<tr>' + r.map((c) => `<${h ? 'th' : 'td'}>${String(c).replace(/\|/g, ' ')}</${h ? 'th' : 'td'}>`).join('') + '</tr>', tb = (h, rows) => `<table><thead>${h ? td(h, 1) : ''}</thead><tbody>${rows.map((r) => td(r)).join('')}</tbody></table>`;
const goods = (n, f = inr) => GOODS.slice(0, n).map((g, i) => [i + 1, g, 2 + (i * 5) % 11, f(18.5 + (i * 73.25) % 640), f((2 + (i * 5) % 11) * (18.5 + (i * 73.25) % 640))]), RIGHT = 'td:nth-child(n+3),th:nth-child(n+3){text-align:right}';
const WEB = {
  'web-under': [`table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}${RIGHT}`, `<h1>Invoice 118</h1><p>Asha Stores<br>14 Market Road<br>Pune 411001</p>${tb(['No', 'Article', 'Qty', 'Rate', 'Amount'], goods(9))}<p style="text-align:right">Total 24,118.50</p>`, { also: 1 }],
  'web-zebra': [`table{width:100%;border-collapse:collapse}td,th{padding:6px 10px;text-align:left}tr:nth-child(even) td{background:#eef4ee}th{background:#234;color:#fff}${RIGHT}`, tb(['No', 'Article', 'Qty', 'Rate', 'Amount'], goods(16, usd))],
  'web-wrap-bare': ['table{width:100%}td,th{padding:6px;text-align:left;vertical-align:top}td:last-child{text-align:right}', tb(['Date', 'What was done', 'Hours'], NAMES.slice(0, 9).map((n, i) => [`${i + 3} March 2026`, S[i % 3].slice(0, 90 + i * 9), (i + 1.5).toFixed(1)]))],
  'web-statement': ['body{font-size:11px}table{width:100%;border-collapse:collapse}td,th{padding:3px 5px;text-align:left;vertical-align:top}td:nth-child(n+3),th:nth-child(n+3){text-align:right}td:nth-child(2){width:38%}thead{border-bottom:1px solid #000}', `<h3>City Bank</h3>${tb(['Date', 'Narration', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], statement(120))}`],
  'web-spans': ['table{border-collapse:collapse}td,th{padding:5px 12px;border:1px solid #333}', `<table><tr><th rowspan=2>Class</th><th colspan=3>Boys and girls</th><th rowspan=2>Teacher</th></tr><tr><th>Boys</th><th>Girls</th><th>All</th></tr>${[['6', 21, 24, 45, 'Mrs Rao'], ['7', 19, 22, 41, 'Mr Das'], ['8', 25, 18, 43, 'Mrs Khan']].map((r) => td(r)).join('')}<tr><td>All</td><td>65</td><td>64</td><td>129</td><td></td></tr></table>`, { want: [[['Class', 'Boys and girls', '', '', 'Teacher'], ['', 'Boys', 'Girls', 'All', ''], ['6', '21', '24', '45', 'Mrs Rao'], ['7', '19', '22', '41', 'Mr Das'], ['8', '25', '18', '43', 'Mrs Khan'], ['All', '65', '64', '129', '']]] }],
  'web-rowspan': ['table{border-collapse:collapse}td,th{padding:5px 12px;border:1px solid #333}', '<table><tr><th>State</th><th>Town</th><th>Shops</th></tr><tr><td rowspan=3>Maharashtra</td><td>Pune</td><td>12</td></tr><tr><td>Nashik</td><td>7</td></tr><tr><td>Nagpur</td><td>9</td></tr><tr><td rowspan=2>Kerala</td><td>Kochi</td><td>5</td></tr><tr><td>Thrissur</td><td>4</td></tr></table>', { want: [[['State', 'Town', 'Shops'], ['Maharashtra', 'Pune', '12'], ['', 'Nashik', '7'], ['', 'Nagpur', '9'], ['Kerala', 'Kochi', '5'], ['', 'Thrissur', '4']]] }],
  'web-german': ['body{font-size:12px}table{width:100%;border-collapse:collapse}td,th{padding:4px;text-align:left;border-top:1px solid #aaa}td:nth-child(n+4),th:nth-child(n+4){text-align:right}', `<h3>Kontoauszug</h3>${tb(['Buchung', 'Vorgang', 'Zeichen', 'Betrag EUR', 'Saldo EUR'], [...Array(20)].map((x, i) => [`${String(1 + i).padStart(2, '0')}.11.2026`, ['Kartenzahlung Bäckerei Müller', 'Lastschrift Stadtwerke', 'Gutschrift Gehalt', 'Überweisung Miete'][i % 4], 'X' + i, (i % 4 === 2 ? '+' : '-') + eur(12.4 + i * 87.33), eur(5200 - i * 77.7)]))}`, { mode: { dot: ',' } }],
  'web-hindi': ['table{width:100%;border-collapse:collapse}td,th{padding:6px;border:1px solid #333;text-align:left}', `<h2>बिक्री का हिसाब</h2>${tb(['क्रम', 'सामान', 'मात्रा', 'दर', 'कुल राशि'], [[1, 'बासमती चावल 5 किलो', 3, '450.00', '1,350.00'], [2, 'अरहर दाल', 12, '140.50', '1,686.00'], [3, 'सूरजमुखी तेल', 4, '165.00', '660.00'], [4, 'नमक', 10, '22.00', '220.00'], ['', 'कुल', '', '', '3,916.00']])}`, { sum: 1 }],
  'web-tamil': ['table{border-collapse:collapse}td,th{padding:6px 10px;border:1px solid #333;text-align:left}', tb(['எண்', 'பொருள்', 'விலை'], [[1, 'அரிசி', '55.00'], [2, 'பருப்பு', '140.00'], [3, 'தேங்காய் எண்ணெய்', '210.50'], [4, 'சர்க்கரை', '44.00']])],
  'web-bengali': ['table{border-collapse:collapse}td,th{padding:6px 10px;text-align:left}thead{border-bottom:1px solid}', tb(['ক্রম', 'নাম', 'গ্রাম', 'টাকা'], [[1, 'রহিম শেখ', 'কৃষ্ণনগর', '1,250.00'], [2, 'অনিতা দাস', 'বোলপুর', '980.00'], [3, 'সুব্রত রায়', 'শান্তিপুর', '2,400.50'], [4, 'ফরিদা বেগম', 'কল্যাণী', '760.00']])],
  'web-telugu': ['body{font:12px "Nirmala UI","Noto Sans Telugu",sans-serif}table{border-collapse:collapse}td,th{padding:4px 8px;border:1px solid #444;text-align:left}', tb(['క్ర. సం.', 'పేరు', 'ఖర్చు'], [[1, 'పద్మజ', '1,250.00'], [2, 'లక్ష్మీ దేవి', '980.00'], [3, 'పద్మజ రావు', '75.50'], [4, 'కృష్ణమూర్తి', '410.00']])],
  'web-urdu': ['table{border-collapse:collapse;width:100%}td,th{padding:6px 10px;border:1px solid #333;text-align:right}', `<div dir="rtl" lang="ur"><h2>خرچ کا حساب</h2>${tb(['نمبر', 'چیز', 'تاریخ', 'رقم'], [[1, 'چاول پانچ کلو', '04/05/2026', '450.00'], [2, 'دال', '05/05/2026', '140.50'], [3, 'کھانے کا تیل', '19/05/2026', '1,165.00'], [4, 'نمک', '21/05/2026', '22.00']])}</div>`, { rtl: 1 }],
  'web-letter': ['', S.concat(S).map((s) => `<p>${s}</p>`).join('') + '<ul><li>One photograph</li><li>The bill</li></ul><ol><li>Print it</li><li>Sign it</li></ol>', { want: [] }]
};
async function printed(browser) {
  const ctx = await browser.newContext(), p = await ctx.newPage(), out = [];
  for (const [name, [css, html, more]] of Object.entries(WEB)) {
    await p.setContent(`<html><head><meta charset="utf-8"><title>${name}</title><style>body{font:14px/1.4 Arial,"Nirmala UI","Noto Sans",sans-serif;margin:0}${css}</style></head><body>${html}</body></html>`);
    const want = more && more.want || await p.evaluate(() => [...document.querySelectorAll('table')].map((t) => [...t.rows].map((r) => [...r.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()))));
    out.push({ name, want, ...(more || {}), pdf: await p.pdf({ format: 'A4', printBackground: true, margin: { top: '15mm', bottom: '15mm', left: '14mm', right: '14mm' } }) });
  }
  await ctx.close(); return out;
}

/* ------------------------------------------------------------------ reading and making .xlsx without the tool's own code */
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return (c ^ -1) >>> 0; };
function unzip(b) {
  const out = {}; let e = b.length - 22; while (e > 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  for (let n = b.readUInt16LE(e + 10), p = b.readUInt32LE(e + 16); n--;) {
    const len = b.readUInt16LE(p + 28), name = b.toString('utf8', p + 46, p + 46 + len), at = b.readUInt32LE(p + 42), size = b.readUInt32LE(p + 20), from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(from, from + size);
    const data = b.readUInt16LE(p + 10) === 8 ? zlib.inflateRawSync(raw) : raw; if (data.length !== b.readUInt32LE(p + 24) || crc32(data) !== b.readUInt32LE(p + 16)) throw new Error('damaged part ' + name);
    out[name] = data; p += 46 + len + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}
function zip(parts) {
  const a = [], c = []; let at = 0;
  Object.entries(parts).forEach(([n, d]) => { d = Buffer.isBuffer(d) ? d : Buffer.from(d); const nm = Buffer.from(n), z = zlib.deflateRawSync(d), h = Buffer.alloc(30), k = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(crc32(d), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    k.writeUInt32LE(0x02014b50, 0); k.writeUInt16LE(20, 4); k.writeUInt16LE(20, 6); k.writeUInt16LE(8, 10); h.copy(k, 16, 14, 28); k.writeUInt32LE(at, 42); a.push(h, nm, z); c.push(k, nm); at += 30 + nm.length + z.length; });
  const dir = Buffer.concat(c), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(parts).length, 8); e.writeUInt16LE(Object.keys(parts).length, 10); e.writeUInt32LE(dir.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...a, dir, e]);
}
/* -> { bad, sheets: [{ name, rtl, merges, rows: [[{ t: 's' | 'n', v, f } | null]] }] } */
const readXlsx = (page, buf) => { const parts = unzip(buf), xml = {}; Object.keys(parts).forEach((n) => { xml[n] = parts[n].toString('utf8'); }); return page.evaluate((xml) => {
  const bad = [], D = {}; for (const n in xml) { D[n] = new DOMParser().parseFromString(xml[n], 'application/xml'); if (D[n].getElementsByTagName('parsererror').length) bad.push(n + ' is not proper XML'); }
  const all = (d, q) => [...d.getElementsByTagName(q)], types = all(D['[Content_Types].xml'], 'Override').map((e) => e.getAttribute('PartName').slice(1)); types.forEach((n) => { if (!xml[n]) bad.push('no part ' + n); }); for (const n in xml) if (!/\.rels$|Content_Types/.test(n) && !types.includes(n)) bad.push('nobody says what ' + n + ' is');
  const rel = {}; all(D['xl/_rels/workbook.xml.rels'], 'Relationship').forEach((e) => { rel[e.getAttribute('Id')] = 'xl/' + e.getAttribute('Target').replace(/^\/xl\//, ''); }); Object.values(rel).forEach((n) => { if (!xml[n]) bad.push('a link to ' + n + ' leads nowhere'); });
  const strings = D['xl/sharedStrings.xml'] ? all(D['xl/sharedStrings.xml'], 'si').map((e) => all(e, 't').map((q) => q.textContent).join('')) : [], St = D['xl/styles.xml'], own = {}; all(St, 'numFmt').forEach((e) => { own[e.getAttribute('numFmtId')] = e.getAttribute('formatCode'); });
  const BUILT = { 0: 'General', 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 14: 'dd/mm/yyyy', 49: '@' }, xfs = [...all(St, 'cellXfs')[0].children].map((e) => { const i = e.getAttribute('numFmtId'); if (!own[i] && !BUILT[i]) bad.push('no number format ' + i); return own[i] || BUILT[i]; });
  const col = (r) => [...r.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return { bad, sheets: all(D['xl/workbook.xml'], 'sheet').map((e) => { const d = D[rel[e.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')]], rows = []; let last = 0; all(d, 'row').forEach((r) => { const n = +r.getAttribute('r'), row = []; if (n <= last) bad.push('rows out of order'); last = n; all(r, 'c').forEach((c) => { const v = all(c, 'v')[0], s = xfs[+(c.getAttribute('s') || 0)]; if (!s) bad.push('no style'); if (all(c, 'f').length) bad.push('a formula in ' + c.getAttribute('r')); if (v) row[col(c.getAttribute('r'))] = c.getAttribute('t') === 's' ? { t: 's', v: strings[+v.textContent] } : { t: 'n', v: +v.textContent, f: s }; }); rows[n - 1] = Array.from(row, (x) => x || null); });
    if (e.getAttribute('name').length > 31 || /[\[\]:*?\/\\]/.test(e.getAttribute('name'))) bad.push('sheet name'); return { name: e.getAttribute('name'), rtl: all(d, 'sheetView')[0].getAttribute('rightToLeft') === '1', merges: all(d, 'mergeCell').map((m) => m.getAttribute('ref')), freeze: all(d, 'pane').length, rows: Array.from(rows, (r) => r || []) }; }) };
}, xml); };

/* what a cell must hold, worked out here and not with the tool's rules */
const norm = (s) => String(s === undefined || s === null ? '' : s).normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u00AD\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
function numberOf(s, dot) { let x = norm(s).replace(/^(₹|\$|-\$|Rs\.?) ?/, (m) => m[0] === '-' ? '-' : ''), neg = false; if (/^\(.*\)$/.test(x)) { neg = true; x = x.slice(1, -1); } if (/^[-−]/.test(x)) { neg = true; x = x.slice(1); } else if (/-$/.test(x)) { neg = true; x = x.slice(0, -1); } x = x.replace(/^\+/, '').trim(); const pct = /%$/.test(x); x = x.replace(/%$/, ''); x = dot === ',' ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, ''); return /^\d+(\.\d+)?$/.test(x) ? (neg ? -1 : 1) * +x / (pct ? 100 : 1) : null; }
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function dayOf(s, mdy) { let m = /^(\d\d?)[.\/](\d\d?)[.\/](\d{2,4})$/.exec(s), y, a, b; if (m) { y = +m[3]; a = +m[1]; b = +m[2]; if (mdy) [a, b] = [b, a]; } else { m = /^(\d\d?)[- ]([A-Za-z]{3})[a-z]*[- ](\d{2,4})$/.exec(s); if (!m) return null; y = +m[3]; a = +m[1]; b = MON.indexOf(m[2].toLowerCase()) + 1; } if (y < 100) y += 2000; return Math.round(Date.UTC(y, b - 1, a) / 864e5) + 25569; }
/* cell and text say the same */
function says(c, s, mode) { s = norm(s); if (!s) return !c || !norm(c.v); if (!c) return false; if (c.t === 's') return norm(c.v) === s; if (/[dmy]/.test(c.f.replace(/"[^"]*"|\[[^\]]*\]/g, ''))) return c.v === dayOf(s, mode && mode.mdy); const n = numberOf(s, mode && mode.dot); return n !== null && Math.abs(n - c.v) < 1e-9 * Math.max(1, Math.abs(n)); }
/* the whole sheet against the rows; "500.00 Dr" stands in two cells */
function compare(sheet, want, mode, from = 0) {
  const wrong = [], any = want.some((r) => r.some((s) => /\d (Dr|Cr)$/.test(s))); let cells = 0;
  want.forEach((r, y) => { const row = (sheet.rows[from + y] || []).filter((c) => !(any && !y && c && c.v === 'Dr / Cr')), side = any && y > 0; let k = 0; if (side) { const have = row.filter(Boolean); r.filter((s) => s !== '').forEach((s) => { const m = /^(.*\d) (Dr|Cr)$/.exec(s); cells++; if (!says(have[k++], m ? m[1] : s, mode) || m && !says(have[k++], m[2])) wrong.push(`[${y}] ${s}`); }); return; }
    r.forEach((s, x) => { cells++; if (!says(row[x], s, mode)) wrong.push(`[${y},${x}] ${JSON.stringify(row[x])} instead of "${s}"`); }); if (row.slice(r.length).some(Boolean)) wrong.push(`[${y}] a cell too many`); });
  return { wrong, cells };
}
/* a workbook as Excel writes it, with everything the page must be able to read */
function workFile() {
  const M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const col = (i) => i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(39 + i), s = (r, c, v, st) => `<c r="${col(c)}${r}"${st ? ` s="${st}"` : ''} t="inlineStr"><is><t xml:space="preserve">${e(v)}</t></is></c>`, n = (r, c, v, st) => `<c r="${col(c)}${r}"${st ? ` s="${st}"` : ''}><v>${v}</v></c>`, row = (r, x, a = '') => `<row r="${r}"${a}>${x}</row>`;
  const one = [row(1, s(1, 0, 'Shop <b>1</b> & sons', 9)), row(3, ['Day', 'What', 'Share', 'Secret', 'Paid', 'Left'].map((h, c) => s(3, c, h, 1)).join('')),
    row(4, n(4, 0, 46421, 2) + s(4, 1, '=2+2 is text') + n(4, 2, 0.125, 3) + s(4, 3, 'hidden column') + n(4, 4, 123456.5, 4) + n(4, 5, -75.25, 5)),
    row(5, n(5, 0, 46482, 6) + '<c r="B5" t="s"><v>0</v></c>' + n(5, 2, 1, 3) + n(5, 4, 0.1, 4) + '<c r="F5" s="5"><f>E4-E5</f><v>123456.4</v></c>'), row(6, s(6, 1, 'hidden row'), ' hidden="1"'),
    row(7, '<c r="A7" t="b"><v>1</v></c><c r="B7" t="e"><v>#DIV/0!</v></c>' + '<c r="C7"><f>SUM(E4:E5)</f></c>' + n(7, 4, 1234.5, 7) + n(7, 5, 46421.75, 8))].join('');
  const two = ['Row'].concat([...Array(18)].map((x, i) => 'Column ' + (i + 1))), wide = [row(1, two.map((h, c) => s(1, c, h, 1)).join(''))]; for (let r = 2; r < 122; r++) wide.push(row(r, two.map((h, c) => c ? n(r, c, r * 1000 + c + 0.5, 4) : s(r, c, 'Line ' + (r - 1))).join('')));
  const sheet = (d, x = '', y = '') => H + `<worksheet xmlns="${M}">${x}<sheetData>${d}</sheetData>${y}</worksheet>`;
  return zip({
    '[Content_Types].xml': H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>',
    '_rels/.rels': H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': H + `<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="Shop" sheetId="1" r:id="rId1"/><sheet name="Wide" sheetId="2" r:id="rId2"/><sheet name="Private" sheetId="3" state="hidden" r:id="rId3"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${[1, 2, 3].map((i) => `<Relationship Id="rId${i}" Type="${R}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId4" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId5" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
    'xl/styles.xml': H + `<styleSheet xmlns="${M}"><numFmts count="3"><numFmt numFmtId="170" formatCode="#,##0.00;[Red]\\(#,##0.00\\)"/><numFmt numFmtId="171" formatCode="dd\\-mmm\\-yyyy"/><numFmt numFmtId="172" formatCode="[Foo]0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="10">${[0, 0, 14, 9, 4, 170, 171, 172, 22, 0].map((f, i) => `<xf numFmtId="${f}" fontId="${i === 1 ? 1 : i === 9 ? 2 : 0}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`).join('')}</cellXfs></styleSheet>`,
    'xl/sharedStrings.xml': H + `<sst xmlns="${M}"><si><r><t xml:space="preserve">Rich </t></r><r><rPr><b/></rPr><t>text</t></r></si></sst>`,
    'xl/worksheets/sheet1.xml': sheet(one, '<cols><col min="2" max="2" width="22" customWidth="1"/><col min="4" max="4" width="9" hidden="1"/></cols>', '<mergeCells count="1"><mergeCell ref="A1:F1"/></mergeCells>'), 'xl/worksheets/sheet2.xml': sheet(wide.join('')), 'xl/worksheets/sheet3.xml': sheet(row(1, s(1, 0, 'nobody may see this')))
  });
}

/* ------------------------------------------------------------------ the test */
const XL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
module.exports = async function ({ page, lang, expect, t, log }) {
  const out = []; page.on('request', (r) => { const u = r.url(); if (r.method() !== 'GET' || r.postData()) out.push(r.method() + ' ' + u); else if (/^https?:/.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u) && !u.startsWith('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/') && !/^https:\/\/(fonts\.(googleapis|gstatic)\.com|fonts\.bunny\.net)\//.test(u)) out.push(u); if (u.length > 3000 && !/^(data|blob):/.test(u)) out.push('long address'); });
  const E = (f, a) => page.evaluate(f, a), shown = (q) => page.isVisible(q), rest = () => E(() => window.__appTest.rest());
  const file = (name, buffer, type) => ({ name, mimeType: type || 'application/pdf', buffer });
  const calm = async () => { await page.waitForFunction(() => !window.__appTest.S.busy, null, { timeout: 120000, polling: 40 }); await rest(); };
  const give = async (q, f, mid) => { const j = await E(() => { window.__appTest.S.err = null; return window.__appTest.S.job; }); await page.setInputFiles(q, f); if (mid) await mid(); await page.waitForFunction((j) => { const S = window.__appTest.S; return !S.busy && (S.job !== j || S.err); }, j, { timeout: 120000, polling: 40 }); await rest(); };
  const tables = () => E(() => { const A = window.__appTest.S.a; return A && A.T.map((T, i) => ({ rows: T.rows.map((r) => r.c), head: T.head, repeats: T.repeats || 0, rtl: !!T.rtl, on: T.on, kinds: A.Y[i].cols.map((c) => c.kind).join('') })); });
  const save = async (q) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(q || '#save')]); return { name: d.suggestedFilename(), buf: fs.readFileSync(await d.path()) }; };
  const excel = async () => readXlsx(page, (await save()).buf), level = () => page.getAttribute('#grade', 'data-level'), why = () => page.textContent('#why'), same = (a, b) => a.length === b.length && a.every((r, y) => r.length === b[y].length && r.every((c, x) => norm(c) === norm(b[y][x])));

  /* 1. the example: one touch, a table with sums, a file */
  await page.click('#sampleA'); await calm(); expect(await level() === 'good' && await shown('#save') && !(await shown('#toOcr')) && !(await shown('#ask')) && await shown('#grid table'), 'the example is read and can be saved');
  { const T0 = (await tables())[0], f = await save(), X = await readXlsx(page, f.buf); expect(f.name === 'Cash book May 2027.xlsx', 'the file has the name of the PDF: ' + f.name); expect(!X.bad.length && X.sheets.length === 1, 'the example file is whole: ' + X.bad.join(', ')); expect(X.sheets[0].rows.length === T0.rows.length && T0.repeats === 1 && X.sheets[0].freeze === 1, 'two pages are one table, the heading stands in it once'); expect((await page.textContent('#dims')).includes(t('rows_n', { n: T0.rows.length - T0.head })), 'the number of rows is said'); expect(await E(() => document.querySelectorAll('#grid .px-yes').length) > 0 && (await why()).includes(t('why_same')), 'the sums are the same as in the PDF, and it says so'); }

  /* 2. forty PDFs made here: every cell in the right place, in the tool and in the Excel file */
  const cases = byHand().concat(await printed(page.context().browser())); expect(cases.length >= 25, 'at least 25 PDFs'); let n = 0, cells = 0; const KINDS = {};
  for (const c of cases) {
    await give('#fileA', file(c.name + '.pdf', c.pdf)); expect(!(await shown('#err')), c.name + ' opens: ' + await page.textContent('#errTxt')); const G = await tables();
    if (!c.want.length) { expect(!G.length && await level() === 'none' && !(await shown('#save')) && await shown('#readBig'), c.name + ': no table is made up'); n++; continue; }
    const at = c.want.map((w) => G.findIndex((g) => same(g.rows, w))); c.want.forEach((w, i) => { const g = G[at[i]]; expect(g, `${c.name}: table ${i + 1} is as in the PDF, not ${JSON.stringify((G[i] || { rows: [] }).rows.slice(0, 3))}`); expect(!c.head || g.head === c.head[i], `${c.name}: ${g.head} heading rows`); expect(c.repeats === undefined || g.repeats === c.repeats, `${c.name}: ${g.repeats} headings that came again`); expect(!c.rtl || g.rtl, c.name + ' runs from the right'); KINDS[c.name] = (KINDS[c.name] ? KINDS[c.name] + ' ' : '') + g.kinds; }); if (!c.also) expect(G.length === c.want.length, `${c.name}: ${G.length} tables instead of ${c.want.length}`);
    const X = await excel(), on = G.map((g, i) => i).filter((i) => G[i].on); expect(!X.bad.length, c.name + ' is a proper file: ' + X.bad.join(', ')); expect(X.sheets.length === on.length, c.name + ': a sheet for each table'); c.want.forEach((w, i) => { const q = X.sheets[on.indexOf(at[i])]; expect(q, c.name + ': the table is in the file'); const r = compare(q, w, c.mode); cells += r.cells; expect(!r.wrong.length && q.rows.length === w.length, `${c.name}: ${r.wrong.length} cells are wrong in the Excel file: ${r.wrong.slice(0, 3).join(' | ')}`); expect(!c.rtl || q.rtl, c.name + ': the sheet runs from the right'); }); if (c.calm) expect(!(await why()).includes(t('why_diff')), c.name + ': no false alarm about a sum'); n++;
  }
  log(n + ' PDFs, ' + cells + ' cells compared in the Excel files');
  /* which columns are numbers (n), dates (d) and texts (s): a statement without real numbers would be worth nothing, a card number as a number would lose digits */
  Object.entries({"ruled":"nsnnn","bare":"nsnnn","statement":"dsnnn","upright":"dsnnn","dr-cr":"dsnnsns","stripes":"ssnnnnn","two-line-head":"ssnnn","span-ruled":"nsnnn","span-bare":"nsnnn","side-by-side":"sn ssn","side-bare":"sn ssn","text-between":"sn ssn","european":"dsnn","american":"dsnn","minus":"snn","codes":"ssssn","formula":"nsn","tall-cells":"nssd","three-pages":"nssn","turned-page":"snnnnnn","sign-apart":"snn","many-columns":"snnnnnnnnnnnnn","typewriter":"dsnnn","letter-by-letter":"ssnn","groups":"snn","bill":"nsnnnn","close":"nssnnnn","holes":"sssss","two-lists":"ssn snnn","classes":"nsnn nsnn nsnn","odd-signs":"dsnn","excel-tight":"sns","sum-in-between":"snn","web-telugu":"nsn","web-under":"nsnnn","web-zebra":"nsnnn","web-wrap-bare":"dsn","web-statement":"dsnnn","web-spans":"nnnns","web-rowspan":"ssn","web-german":"dssnn","web-hindi":"nsnnn","web-tamil":"nsn","web-bengali":"nssn","web-urdu":"nsdn"}).forEach(([c, k]) => expect(KINDS[c] === k, `${c}: the columns are ${KINDS[c]}, not ${k}`));

  /* 3. what the choices do */
  const two = cases.find((c) => c.name === 'side-by-side'); await give('#fileA', file('two.pdf', two.pdf)); expect(await shown('#opts') && await shown('#arrange') && await E(() => document.querySelectorAll('#list .px-item').length) === 2, 'two tables are listed');
  { let X = await excel(); expect(X.sheets.map((s) => s.name).join() === [1, 2].map((i) => t('table_n', { n: i })).join(), 'a sheet for each table: ' + X.sheets.map((s) => s.name)); await page.click('#together'); await rest(); X = await excel(); const a = two.want[0].length; expect(X.sheets.length === 1 && !compare(X.sheets[0], two.want[0]).wrong.length && !X.sheets[0].rows[a].length && !compare(X.sheets[0], two.want[1], null, a + 1).wrong.length, 'all on one sheet, an empty row between'); await page.click('#each'); await page.click('#use1'); await rest(); X = await excel(); expect(X.sheets.length === 1 && !compare(X.sheets[0], two.want[0]).wrong.length && !(await shown('#arrange')), 'only the table that is ticked'); await page.click('#use1'); await rest(); }
  { await page.click('#nextP'); expect((await page.textContent('#grid th.no-i18n')) === 'Name' && await E(() => window.__appTest.S.k) === 1, 'the arrow leads to the second table'); const f = await save('#csv'), s = f.buf.toString('utf8').replace(/^\uFEFF/, ''); expect(f.name === 'two 2.csv' && s.split(/\r?\n/)[0] === 'Name,Phone,Days' && /Asha Kumari,9822010000,20/.test(s), 'the CSV of this table: ' + f.name + ' ' + s.slice(0, 80)); }
  await give('#fileA', file('formula.pdf', cases.find((c) => c.name === 'formula').pdf)); { const s = (await save('#csv')).buf.toString('utf8'); expect(!/(^|,|\n)"?[=@]/.test(s), 'no text of a CSV begins like a formula: ' + s.slice(0, 120)); }
  await give('#fileA', file('tall.pdf', cases.find((c) => c.name === 'tall-cells').pdf)); { const a = (await tables())[0].rows.length; await page.click('#optSingle'); await rest(); const b = (await tables())[0].rows.length; expect(b > a, `every line is a row: ${a} -> ${b}`); await page.click('#optSingle'); await rest(); expect((await tables())[0].rows.length === a, 'and back'); await page.click('#optHead'); await rest(); expect((await tables())[0].head === 0 && !(await excel()).sheets[0].freeze && (await page.textContent('#dims')).includes(t('rows_n', { n: a })), 'without a heading the first row counts too'); await page.click('#optHead'); await rest(); expect((await tables())[0].head === 1, 'the heading is back'); }

  /* bank statements: an address above the table (with a page number in it, on every page or only on the first), lines or none, a small table with the sums at the end. Nothing of it may slip into the long table, and the long table stays one */
  { const st = statement(54), hd = ['Date', 'Description', 'Withdrawal', 'Deposit', 'Balance'], all = truth([hd].concat(st)); let v = 0; for (const lines of ['h', 'box', 'all', 'head', undefined]) for (const every of [true, false]) {
    const ad = (k) => [['Name', 'Ravi Das', 'Account no', '00112233445'], ['Address', '14 Market Road', 'IFSC', 'CITY0001234'], ['Town', 'Pune 411001', 'Statement', `Page ${k + 1} of 3`]], pg = [0, 1, 2].map((k) => { const up = every || !k, t = tab([hd].concat(st.slice(k * 18, k * 18 + 18)), { w: [65, 180, 85, 80, 90], al: 'llrrr', z: 8, y: up ? 745 : 800, head: 1, gap: 4, lines });
      return { ops: (up ? tab(ad(k), { y: 816, w: [70, 180, 90, 120], z: 8, gap: 2 }).ops : '') + t.ops + (k === 2 ? tab([['Opening balance', 'Total debit', 'Total credit', 'Closing balance'], ['25,000.50', '1,234.00', '9,999.00', '33,765.50']], { y: t.y - 24, w: [110, 110, 110, 110], al: 'rrrr', z: 8, head: 1, gap: 3 }).ops : '') }; });
    await give('#fileA', file('address.pdf', makePdf(pg))); const G = await tables(), b = G.filter((g) => g.rows.length > 7), what = `statement with ${lines || 'no'} lines, address on ${every ? 'every page' : 'page 1'}: ` + G.map((g) => g.rows.length + 'x' + g.rows[0].length + ' ' + g.on).join(); expect(b.length === 1 && same(b[0].rows, all) && b[0].head === 1 && b[0].on, what); expect(G.filter((g) => /Ravi Das/.test(g.rows.join())).every((g) => !g.on), 'the address is not ticked, ' + what); expect(await E(() => { const S = window.__appTest.S; return S.a.T[S.k].rows.length; }) === all.length, 'the long table is shown first, ' + what); v++; }
    log(v + ' statements with an address'); }

  /* a column that did not fit stands alone on a page of its own, as Excel prints it: it is said, and the page can be read by hand */
  { const w = [['Item', 'Qty', 'Rate']].concat(GOODS.slice(0, 9).map((g, i) => [g, 3 + i, inr(20 + i * 7.5)])), alone = ['GST'].concat(w.slice(1).map((x, i) => [5, 12, 18][i % 3] + '%')); await give('#fileA', file('lone.pdf', makePdf([{ ops: tab(w, { w: [200, 80, 100], al: 'lrr', head: 1, lines: 'all' }).ops }, { ops: alone.map((x, i) => T(60, 780 - i * 16, x)).join('') }])));
    expect(same((await tables())[0].rows, truth(w)) && (await why()).includes(t('why_lone', { n: 1 })), 'a page with one column is told: ' + await why()); await page.click('#vPdf'); await rest(); await page.click('#nextP'); await rest(); await page.click('#readPage'); await rest(); const G = await tables(), q = G[G.length - 1]; expect(G.length === 2 && q.rows.map((r) => r.join('')).join() === alone.join(), 'and can be read by hand: ' + JSON.stringify(q.rows.slice(0, 3))); expect(!(await why()).includes(t('why_lone', { n: 1 })), 'then nothing is missing any more'); }

  /* 4. the lines between the columns: buttons, arrow keys, a finger; and back */
  const Q = special(), xs = () => E(() => { const S = window.__appTest.S; return S.a.T[S.k].xs.slice(); }), colsN = async () => (await tables())[0].rows[0].length;
  await give('#fileA', file('edit.pdf', Q.edit)); await page.click('#vPdf'); await page.waitForSelector('#stageA canvas'); await page.waitForFunction(() => document.querySelectorAll('#marks .px-colline').length === 3); expect(await E(() => { const c = document.querySelector('#stageA canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) k++; return k; }) > 300, 'the page of the PDF is drawn, with the lines of the table over it');
  await page.click('#editGo'); await page.waitForSelector('.px-line'); expect(await E(() => document.querySelectorAll('.px-line[role=slider]').length) === 3 && await page.textContent('#lineNo') === t('line_of', { n: 1, total: 3 }), 'three lines to move'); expect(same((await tables())[0].rows, truth(Q.three)), 'opening it for a change alters nothing');
  await page.click('#delL'); await rest(); expect(await colsN() === 3 && (await tables())[0].rows[1][0] === 'K-20 Asha Kumari', 'one line less joins two columns'); await page.click('#addL'); await rest(); expect(await colsN() === 4, 'a new line cuts a column');
  await page.click('#reset'); await page.waitForSelector('#reset', { state: 'hidden' }); await rest(); expect(same((await tables())[0].rows, truth(Q.three)) && !(await shown('#reset')), 'all changes are taken back');
  await page.click('#editGo'); await page.waitForSelector('.px-line'); await page.click('#nextL'); { const a = await xs(); await page.click('#moveR'); await page.click('#moveR'); const b = await xs(); expect(b[2] > a[2] && b[1] === a[1], 'the second line moves to the right'); await page.focus('.px-line.on'); await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('ArrowLeft'); const c = await xs(); expect(Math.abs(c[2] - (b[2] - 9)) < 0.01, 'the arrow keys move it back'); expect(await E(() => document.activeElement.classList.contains('px-line')), 'the place stays on the line'); await page.keyboard.press('ArrowUp'); expect(await page.textContent('#lineNo') === t('line_of', { n: 1, total: 3 }), 'up and down choose the line'); }
  { await page.locator('.px-line.on').scrollIntoViewIfNeeded(); const b = await page.locator('.px-line.on').boundingBox(), a = await xs(); await page.mouse.move(b.x + b.width / 2, b.y + 40); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 30, b.y + 42, { steps: 4 }); await page.mouse.up(); await rest(); const c = await xs(); expect(c[1] > a[1] + 5, 'the line can be dragged'); } await page.click('#editEnd'); expect(!(await shown('#editBar')) && await shown('#editGo'), 'done'); { const X = await excel(), T0 = (await tables())[0].rows; expect(!compare(X.sheets[0], T0).wrong.length, 'the file is the table that is shown'); }
  /* saving at once after a change gives the new file */
  { await page.click('#reset'); await page.waitForSelector('#reset', { state: 'hidden' }); await rest(); await page.click('#editGo'); await page.waitForSelector('.px-line'); const [d] = await Promise.all([page.waitForEvent('download'), E(() => { document.querySelector('#delL').click(); document.querySelector('#save').click(); })]), X = await readXlsx(page, fs.readFileSync(await d.path())); expect(X.sheets[0].rows[0].length === 3, 'saved right after the change: three columns'); }

  /* 5. 01/02/2027 and 1.234: the person decides */
  await give('#fileA', file('ask.pdf', Q.ask)); expect(await shown('#qDaya') && await shown('#qNuma'), 'both questions are asked'); { const w = /01\/02\/2027/, q = await page.textContent('#ask'); expect(w.test(q) && /1\.234/.test(q), 'with the first examples of the PDF: ' + q.slice(0, 160)); }
  { const c = async () => { const r = (await excel()).sheets[0].rows[1]; return [r[0].v, r[2].v].join(); }, F = (d, m) => dayOf(`${d}.${m}.2027`); expect(await c() === F(1, 2) + ',1.234', 'first as people here write it: ' + await c()); await page.click('#qDayb'); await rest(); expect(await c() === F(2, 1) + ',1.234' && await page.getAttribute('#qDayb', 'aria-pressed') === 'true', 'the American way'); await page.click('#qNumb'); await rest(); expect(await c() === F(2, 1) + ',1234', 'a whole number'); await page.click('#qDaya'); await page.click('#qNuma'); await rest(); expect(await c() === F(1, 2) + ',1.234', 'and back'); }

  /* 6. a password, a scan, a letter, an empty page, a photo among the pages */
  await give('#fileA', file('secret.pdf', Q.secret), async () => { await page.waitForSelector('#pwInput'); await page.fill('#pwInput', 'wrong'); await page.click('#pwOk'); await page.waitForFunction((x) => { const e = document.querySelector('#pwErr'); return e && e.textContent === x; }, t('pw_wrong')); await page.fill('#pwInput', 'open-7'); await page.keyboard.press('Enter'); }); expect((await tables())[0].rows.length === 5, 'the PDF opens with its password');
  await give('#fileA', file('secret2.pdf', Q.secret), async () => { await page.waitForSelector('#pwNo'); await page.click('#pwNo'); }); expect(await E(() => window.__appTest.S.a.name) === 'secret.pdf' && !(await shown('#err')) && await shown('#save'), 'without the password the file before stays');
  await give('#fileA', file('scan.pdf', Q.scan)); expect(await level() === 'scan' && !(await shown('#save')) && !(await shown('#csv')) && await shown('#toOcr') && /image-to-text/.test(await page.getAttribute('#toOcr', 'href')), 'a scan leads to Image to Text'); await give('#fileA', file('empty.pdf', Q.empty)); expect(!(await shown('#save')) && await level() !== 'good', 'an empty page has no table: ' + await level());
  await give('#fileA', file('half.pdf', Q.half)); expect(await shown('#save') && (await why()).includes(t('why_scan', { n: 1 })), 'pages that are photos are named: ' + await why());
  await give('#fileA', file('letter.pdf', Q.letter)); expect(await level() === 'none' && !(await shown('#save')) && await shown('#readBig'), 'a letter has no table'); await page.click('#readBig'); await rest(); await page.waitForSelector('#save', { state: 'visible' }); expect((await tables()).length === 1 && await shown('#editBar'), 'read as a table all the same, when the person wants it'); await page.click('#addL'); await rest(); expect((await tables())[0].rows[0].length >= 2, 'with own columns'); await page.click('#reset'); await page.waitForSelector('#reset', { state: 'hidden' }); expect(!(await tables()).length, 'and taken back');

  /* 7. 100 pages, and stopping in the middle */
  { const t0 = Date.now(); await give('#fileA', file('long.pdf', Q.long)); const ms = Date.now() - t0, g = await tables(); expect(g.length === 1 && g[0].repeats === 99 && same(g[0].rows, truth(Q.many)), `100 pages are one table: ${g.length}, ${g[0].rows.length} rows`); expect(await E(() => document.querySelectorAll('#grid tbody tr').length) === 100 && await shown('#more'), 'the first hundred rows are shown'); await page.click('#more'); expect(await E(() => document.querySelectorAll('#grid tbody tr').length) === 500, 'and more when asked'); const r = compare((await excel()).sheets[0], truth(Q.many)); expect(!r.wrong.length, '100 pages in the file: ' + r.wrong.slice(0, 2)); log(`100 pages, ${r.cells} cells, in ${ms} ms`); expect(ms < 60000, '100 pages in ' + ms + ' ms'); }
  await page.setInputFiles('#fileA', file('long2.pdf', Q.long)); await page.waitForFunction(() => window.__appTest.S.work && window.__appTest.S.work.n > 3, null, { polling: 20 }); await E(() => document.querySelector('#stop').click()); await calm(); expect(!(await E(() => window.__appTest.S.a)) && await shown('#openA'), 'stopping leads back to the start');

  /* 8. files that are not what they should be */
  const bad = async (q, name, buf, key) => { await give(q, file(name, buf, 'application/octet-stream')); const s = await page.textContent('#errTxt'); expect(await shown('#err') && s === t(key), `${name}: ${key}, not "${s}"`); };
  await bad('#fileA', 'notes.doc', Buffer.from('Only a few words'), 'not_pdf'); await bad('#fileA', 'half.pdf', Buffer.from('%PDF-1.4\nnothing in here'), 'bad_pdf'); await bad('#fileA', 'empty.pdf', Buffer.alloc(0), 'not_pdf'); { const ole = Buffer.alloc(2048); Buffer.from('D0CF11E0A1B11AE1', 'hex').copy(ole); await bad('#fileB', 'old.xls', ole, 'old_xls'); Buffer.from('EncryptedPackage', 'utf16le').copy(ole, 1200); await bad('#fileB', 'locked.xlsx', ole, 'locked_xls'); await bad('#fileB', 'photos.zip', zip({ 'a.txt': 'hello' }), 'not_xlsx'); await bad('#fileB', 'half.xlsx', workFile().subarray(0, 900), 'bad_xls'); }
  expect(await E(() => ['a.pdf.pdf', 'x.xlsx.pdf', 'Bill 3.4.pdf', '...pdf', '<b>&.pdf', 'ab/c:d.pdf'].map(window.__appTest.bare).join('|')) === 'a|x|Bill 3.4|file|b &|ab c d', 'names of files');

  /* 9. Excel to PDF: also when the Excel file is given on the other side */
  await page.click('#mA'); await give('#fileA', file('shop.xlsx', workFile(), XL)); expect(await E(() => window.__appTest.S.mode) === 'b' && await shown('#print'), 'an Excel file opens on the Excel side'); const sheet = () => E(() => { const f = [...document.querySelectorAll('#stageB .px-fit')]; return { n: f.length, size: f.map((x) => Math.round(parseFloat(x.style.getPropertyValue('--w')))), text: f.map((x) => x.textContent), rows: f.map((x) => [...x.querySelectorAll('tr')].map((r) => [...r.cells].map((c) => c.textContent))), html: document.querySelectorAll('#stageB .px-fit b, #stageB script').length, diff: [...document.querySelectorAll('#diffList li')].map((e) => e.textContent) }; });
  let P = await sheet(); { const all = P.text.join(' '); expect(!P.html && all.includes('Shop <b>1</b> & sons'), 'the words of a file are never read as HTML'); ['=2+2 is text', 'Rich text', '12.5%', '100%', '1,23,456.50', '(75.25)', '05-Apr-2027', 'TRUE', '#DIV/0!', '03/02/2027'].filter((x) => !all.replace(/123,456\.50/g, '1,23,456.50').includes(x) && !(x === '12.5%' && /13%/.test(all))).forEach((x) => expect(false, `the page shows "${x}": ${P.text[0].slice(0, 400)}`)); ['hidden row', 'hidden column', 'nobody may see', 'undefined', 'NaN'].forEach((x) => expect(!all.includes(x), `the page does not show "${x}"`)); expect(P.diff.includes(t('n_calc', { n: 1 })) && P.diff.includes(t('n_hidden')) && P.diff.includes(t('n_fmt', { n: 1 })), 'said: a formula without a result, hidden rows, an unknown format: ' + P.diff.join(' | ')); }
  expect(P.size[0] === 210 && P.size[1] === 297, 'the wide sheet lies on its side: ' + P.size); expect(P.rows.slice(1).every((r) => r[0][0] === 'Row' && r[0][1] === 'Column 1') && P.n > 3, 'the heading stands on every page: ' + P.n); { const seen = P.rows.slice(1).flatMap((r) => r.slice(1).map((c) => c[0])); expect(seen.length === 120 && seen[0] === 'Line 1' && seen[119] === 'Line 120', 'every row once: ' + seen.length); expect(P.rows.slice(1).every((r) => r[0].length >= 19), 'all columns fit on the page'); }
  expect(await E(() => document.querySelector('#sh2') && !document.querySelector('#sh2').checked), 'a hidden sheet is not ticked');
  const choose = async (f) => { await f(); await rest(); return sheet(); };
  { let q = await choose(() => page.click('#oHead')); expect(!q.rows.slice(2).some((r) => r[0][0] === 'Row'), 'without the heading on every page'); await choose(() => page.click('#oHead')); q = await choose(() => page.click('#sh0')); expect(q.n === P.n - 1, 'one sheet less'); expect(await shown('#oRow') && await page.inputValue('#oRow') === '1', 'the row of the heading can be set'); await page.fill('#oRow', '3'); await page.waitForTimeout(650); await rest(); q = await sheet(); expect(q.rows[1][0][0] === 'Line 2', 'another row is the heading: ' + q.rows[1][0][0]); await page.fill('#oRow', '1'); await page.waitForTimeout(650); await rest(); q = await choose(() => page.click('#wUp')); expect(q.size.every((w) => w === 210), 'upright: ' + q.size); q = await choose(() => page.click('#oFit')); expect(q.n > P.n && q.rows.every((r) => r[0].length < 19), 'not fitted: the columns go on over further pages'); await choose(() => page.click('#oFit')); await choose(() => page.click('#wAuto')); q = await choose(() => page.click('#pLe')); expect(q.size[0] === 279, 'US Letter: ' + q.size); await choose(() => page.click('#pA4')); q = await choose(() => page.click('#sh0')); expect(q.n === P.n && q.size.join() === P.size.join(), 'all as before'); }
  /* the print: pages of the right size, the words of the file and nothing else */
  await E(() => { window.print = () => { window.__printed = document.title; }; }); await page.click('#print'); await page.waitForFunction(() => window.__printed); expect(await E(() => window.__printed) === 'shop', 'the PDF gets the name of the file');
  const look = async () => { const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true }), r = await E(async (b) => { await window.__appTest.engine(); const d = await window.pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) }).promise, o = []; for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), v = p.getViewport({ scale: 1 }); o.push([Math.round(v.width), Math.round(v.height), (await p.getTextContent()).items.map((x) => x.str).join('')]); } return o; }, pdf.toString('base64')); return { pdf, r }; };
  let paper = await look(); expect(paper.r.length === P.n && Math.abs(paper.r[0][0] - 595) < 3 && Math.abs(paper.r[1][0] - 842) < 3, 'printed: ' + paper.r.map((x) => x[0] + 'x' + x[1])); expect(!paper.r.some((x) => x[2].includes(t('print_b')) || !x[2].trim()) && /Shop <b>1/.test(paper.r[0][2]), 'printed: only the pages of the file'); await choose(() => page.click('#pLe')); await E(() => { window.__printed = ''; }); await page.click('#print'); await page.waitForFunction(() => window.__printed); { const q = await look(); expect(q.r.length >= P.n && Math.abs(q.r[0][0] - 612) < 3 && Math.abs(q.r[1][0] - 792) < 3, 'printed on US Letter: ' + q.r.map((x) => x[0] + 'x' + x[1])); } await choose(() => page.click('#pA4'));

  /* 10. there and back: the pages of the wide sheet read as a PDF give the same table; our own Excel file opens on the other side; a CSV too */
  await page.click('#mA'); await give('#fileA', file('back.pdf', paper.pdf)); { const g = (await tables()).sort((a, b) => b.rows.length - a.rows.length)[0]; expect(g && g.rows.length === 121 && g.rows[0].length === 19 && g.rows[0][18] === 'Column 18' && numberOf(g.rows[120][18]) === 121018.5, 'printed and read again: ' + (g && [g.rows.length, g.rows[0].length, g.rows[120][18]])); }
  await give('#fileA', file('stripes.pdf', cases.find((c) => c.name === 'stripes').pdf)); { const f = await save(); await give('#fileB', file(f.name, f.buf, XL)); const q = await sheet(), w = cases.find((c) => c.name === 'stripes').want[0]; expect(q.n === 1 && q.rows[0].length === w.length && w.every((r, y) => r.every((c, x) => norm(q.rows[0][y][x]) === norm(c) || Math.abs(numberOf(q.rows[0][y][x]) - numberOf(c)) < 1e-9)), 'our own file on the other side: ' + JSON.stringify(q.rows[0][1])); }
  await give('#fileB', file('list.csv', Buffer.from('Name;Price\nTea;1,50\n"Rice; 5 kg";45\n'), 'text/csv')); { const q = await sheet(); expect(q.n === 1 && q.rows[0].length === 3 && q.rows[0][2][0] === 'Rice; 5 kg', 'a CSV with semicolons: ' + JSON.stringify(q.rows[0])); }
  /* a damaged file with the name of the one that is open takes nothing away; small numbers as Excel shows them */
  await give('#fileB', file('shop.xlsx', workFile(), XL)); await give('#fileB', file('shop.xlsx', workFile().subarray(0, 1500), XL)); expect(await shown('#err') && await E(() => !!window.__appTest.S.b && window.__appTest.S.b.n > 0) && await shown('#print'), 'the good file stays when a damaged one of the same name is chosen');
  { const g = await E(() => [0.00001234, 0.000012345, 0.0000123456, 0.00012345678, 1e-9, 1e-10, 99999999999, 123456789012, -1.5e-9].map((v) => { const q = window.NUMFMT.text(v, 'General', { dot: '.', comma: ',' }); return q.s === undefined ? q : q.s; }).join(' ')); expect(g === '0.00001234 0.000012345 1.23456E-05 0.000123457 0.000000001 1E-10 99999999999 1.23457E+11 -1.5E-09', 'numbers without a format, as Excel shows them: ' + g); }
  await page.click('#otherB').catch(() => { });
  await page.click('#mA'); expect(!out.length, 'nothing is sent anywhere: ' + out.slice(0, 3).join(' | ').slice(0, 200));

  /* 11. visitors from elsewhere: their dates, their paper */
  const { BY } = require('../world/regions'); if (lang === 'en') for (const [region, day, dot, size] of [[BY.US, '2,1', '.', 612], [BY.DE, '1,2', ',', 595]]) {
    const p2 = await page.context().newPage(); await p2.addInitScript((r) => { localStorage.setItem('edu.region', JSON.stringify(r)); }, { ...region, z: undefined }); await p2.goto(page.url(), { timeout: 120000 }); await p2.waitForFunction(() => window.__appTest && document.documentElement.classList.contains('edu-shown')); await p2.setInputFiles('#fileA', file('ask.pdf', Q.ask)); await p2.waitForFunction(() => !window.__appTest.S.busy && window.__appTest.S.a, null, { timeout: 90000 });
    const r = await p2.evaluate(() => { const S = window.__appTest.S, d = S.a.Y[0].cols[0].vals[0].v, n = S.a.Y[0].cols[2].vals[0].v; return { d: d.d + ',' + d.m, n, dot: S.a.how.dot, q: !!document.querySelector('#qNum') }; }); expect(r.d === day && r.n === (dot === ',' ? 1234 : 1.234) && r.q === (dot === '.'), `${region.c}: ${JSON.stringify(r)}`); await p2.setInputFiles('#fileB', file('list.csv', Buffer.from('Name,Price\nTea,2\n'), 'text/csv')); await p2.waitForFunction(() => !window.__appTest.S.busy && window.__appTest.S.b, null, { timeout: 60000 }); const w = await p2.evaluate(() => Math.round(parseFloat(document.querySelector('#stageB .px-fit').style.getPropertyValue('--w')) * 72 / 25.4)); expect(Math.abs(w - size) < 3, `${region.c}: paper ${w}`); await p2.close();
  }
  /* 12. in Urdu, on a phone 360 px wide, with every result on the screen: the page never slides sideways, and a date reads day, month, year */
  if (lang === 'en') {
    const p3 = await page.context().newPage(); await p3.setViewportSize({ width: 360, height: 740 }); await p3.goto(page.url().replace(/[?#].*$/, '') + '?lang=ur', { timeout: 120000 }); await p3.waitForFunction(() => window.__appTest && document.documentElement.classList.contains('edu-shown'));
    const wide = async (what) => { const w = await p3.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); expect(w[0] <= w[1] + 1, `Urdu, ${what}: the page is ${w[0]} px wide on ${w[1]}`); }, put = async (q, f) => { const j = await p3.evaluate(() => window.__appTest.S.job); await p3.setInputFiles(q, f); await p3.waitForFunction((j) => !window.__appTest.S.busy && window.__appTest.S.job !== j, j, { timeout: 120000 }); await p3.evaluate(() => window.__appTest.rest()); };
    expect(await p3.evaluate(() => document.documentElement.dir) === 'rtl', 'Urdu is written from the right'); await wide('empty');
    const most = cases.filter((c) => c.want.length > 1)[0]; expect(most, 'a PDF with several tables'); for (const c of [cases.find((c) => c.name === 'web-urdu'), cases.find((c) => c.name === 'web-statement'), most]) { await put('#fileA', file(c.name + '.pdf', c.pdf)); await wide(c.name); await p3.click('#vPdf'); await p3.evaluate(() => window.__appTest.rest()); await wide(c.name + ', the page'); if (c.name === 'web-urdu') { await p3.click('#editGo'); const m = await p3.evaluate(() => ['#moveL', '#moveR'].map((q) => document.querySelector(q).getBoundingClientRect().left)); expect(m[0] < m[1], 'the arrow to the left stands on the left: ' + m); await p3.click('#editEnd'); } await p3.click('#vTable'); }
    await put('#fileA', file('ask.pdf', Q.ask)); await wide('the questions'); const at = await p3.evaluate(() => { const n = document.querySelector('#qDaya').firstChild, x = (s) => { const r = document.createRange(), i = n.data.indexOf(s); r.setStart(n, i); r.setEnd(n, i + s.length); return r.getBoundingClientRect().left; }; return [x('1'), x('2027')]; }); expect(at[0] < at[1], 'the day stands in front of the year: ' + at);
    await put('#fileB', file('shop.xlsx', workFile(), XL)); await wide('an Excel file'); await p3.close();
  }
};
module.exports.seconds = 400;
Object.assign(module.exports, { byHand, printed, special, makePdf, T, TR, tab, workFile, unzip, zip });
