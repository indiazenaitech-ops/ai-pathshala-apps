/* Interaction test for PDF to Word (run by tools/verify.js in en and hi).
   Makes its own PDFs (half of them written by hand below, half printed by the browser), converts each one in the tool and compares the
   words of the Word file with the words that went in: none lost, none doubled, same order. No file from outside is used. */
const fs = require('fs'), zlib = require('zlib'), crypto = require('crypto');

/* ------------------------------------------------------------------ a small PDF writer */
const HELV = {}; ('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584').split(' ').forEach((w, i) => { HELV[String.fromCharCode(32 + i)] = +w; });
const wide = (s, z) => [...s].reduce((a, c) => a + (HELV[c] || 556), 0) * z / 1000;
const esc = (s) => s.replace(/[\\()]/g, '\\$&');
const FONT = (name, extra) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding ${extra || ''} >>`;
const FONTS = { F1: FONT('Helvetica'), F2: FONT('Helvetica-Bold'), F3: FONT('Helvetica-Oblique'), F4: FONT('Times-Roman') };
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
  let trailer = '', key = null; const id = md5(Buffer.from('pdf-to-word test'));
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
  push(`trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>]${trailer} >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(out);
}
/* text at a place */
const T = (x, y, s, z = 11, f = 'F1') => `BT /${f} ${z} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${esc(s)}) Tj ET\n`;
const TR = (x, y, s, z = 11, f = 'F1') => T(x - wide(s, z) * (f === 'F2' && /[a-z]/i.test(s) ? 1.09 : 1), y, s, z, f);
/* a paragraph: lines broken to a width; \u00AD = where a word may be cut; just = both edges straight; tj = gaps instead of spaces, as TeX writes */
function flow(x, y, w, text, o = {}) {
  const z = o.z || 11, lead = o.lead || z * 1.3, f = o.f || 'F1', lines = []; let cur = [], n = 0; const sp = 0.278 * z, W = (s) => wide(s.replace(/\u00AD/g, ''), z);
  text.split(' ').forEach((word) => {
    let rest = word; const room = () => w - n - (cur.length ? sp : 0);
    if (W(rest) > room()) {
      const p = rest.split('\u00AD'); let k = p.length - 1; while (k > 0 && W(p.slice(0, k).join('') + '-') > room()) k--;
      if (k > 0) { cur.push(p.slice(0, k).join('') + '-'); rest = p.slice(k).join('\u00AD'); }
      lines.push(cur); cur = []; n = 0;
    }
    n += (cur.length ? sp : 0) + W(rest); cur.push(rest.replace(/\u00AD/g, ''));
  }); lines.push(cur);
  let ops = ''; lines.forEach((l, i) => {
    const own = l.reduce((a, q) => a + wide(q, z), 0), gap = o.just && i < lines.length - 1 && l.length > 1 ? (w - own) / (l.length - 1) : sp, yy = y - i * lead, xx = x + (i ? 0 : o.first || 0);
    const lig = (s) => o.lig ? esc(s).replace(/fi/g, '\\001').replace(/fl/g, '\\002') : esc(s);
    ops += o.tj ? `BT /${f} ${z} Tf 1 0 0 1 ${xx.toFixed(2)} ${yy.toFixed(2)} Tm [${l.map((q, k) => `(${lig(q)})${k < l.length - 1 ? (-gap / z * 1000).toFixed(0) : ''}`).join('')}] TJ ET\n` : `BT /${f} ${z} Tf ${(gap - sp).toFixed(3)} Tw 1 0 0 1 ${xx.toFixed(2)} ${yy.toFixed(2)} Tm (${esc(l.join(' '))}) Tj 0 Tw ET\n`;
  });
  return { ops, y: y - lines.length * lead, text: text.replace(/\u00AD/g, '') };
}
const S = [
  'The district office received forty two applications during the first week of March, and each one was checked by two people before it went to the next desk.',
  'Most of the delays came from missing papers. A copy of the electricity bill, a passport size photograph and the signed declaration were the three things that people forgot most often.',
  'We therefore suggest a short checklist at the entrance. It should be printed in large letters, in English and in the local language, so that nobody has to come back a second time.',
  'The cost of this change is small. Printing two hundred sheets costs about 450 rupees, and the staff will save close to six hours every week, which is almost one working day.',
  'Complaints will be written into one register with a number and a date. Every Friday the supervisor reads the open entries aloud and names the person who will close them.'];
const HY = 'Not\u00ADwith\u00ADstand\u00ADing admin\u00ADis\u00ADtra\u00ADtive com\u00ADpli\u00ADca\u00ADtions, the of\u00ADfi\u00ADcial rep\u00ADre\u00ADsen\u00ADta\u00ADtives ac\u00ADknowl\u00ADedged the ex\u00ADtra\u00ADor\u00ADdi\u00ADnary re\u00ADspon\u00ADsi\u00ADbil\u00ADi\u00ADties con\u00ADcern\u00ADing en\u00ADvi\u00ADron\u00ADmen\u00ADtal sus\u00ADtain\u00ADabil\u00ADity, a well-known and long-term flow of in\u00ADter\u00ADgov\u00ADern\u00ADmen\u00ADtal com\u00ADmu\u00ADni\u00ADca\u00ADtion.';
const bmp = (w, h) => { const d = Buffer.alloc(w * h * 3); for (let i = 0; i < d.length; i++) d[i] = (i * 37 + (i >> 7) * 11) & 255; return { dict: `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode @LEN >>`, data: zlib.deflateSync(d) }; };

/* ------------------------------------------------------------------ the hand-written cases: { name, pdf, text, level?, has? (parts that must be in the XML) } */
function byHand() {
  const out = [], put = (name, pages, text, more) => out.push({ name, pdf: makePdf(pages, more), text: Array.isArray(text) ? text.join('\n') : text, ...more });
  let ops = '', y, r, t = [];

  /* 1. as TeX writes: two columns, gaps instead of spaces, ligatures, words cut at the line ends */
  { const fT = { F5: FONT('Times-Roman', '').replace('/Encoding /WinAnsiEncoding', '/Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [1 /fi /fl] >>') };
    ops = T(180, 780, 'On the Flow of Papers', 17, 'F2') + T(250, 758, 'Meera Joshi', 11); t = ['On the Flow of Papers', 'Meera Joshi'];
    [54, 306].forEach((x, c) => { y = 720; ops += T(x, y, c ? '2 Method' : '1 Introduction', 13, 'F2'); t.push(c ? '2 Method' : '1 Introduction'); y -= 20; for (let k = 0; k < 6; k++) { const q = flow(x, y, 235, k % 2 ? S[(k + c) % 5] : HY, { z: 10, just: 1, tj: 1, lig: 1, f: 'F5' }); ops += q.ops; y = q.y - 6; t.push(q.text); } });
    put('tex', [{ ops, fonts: fT }], t, { has: ['w:cols w:num="2"'] }); }

  /* 2. a table with lines painted as thin boxes, one cell over two columns, right-aligned numbers */
  { const rows = [['Item', 'Qty', 'Rate', 'Amount'], ['Notebook, ruled', '40', '55.00', '2,200.00'], ['Blue pen', '6', '240.00', '1,440.00'], ['Stapler', '2', '180.00', '360.00']], xs = [60, 260, 330, 420, 535]; ops = T(60, 770, 'Bill of the week', 16, 'F2'); t = ['Bill of the week'];
    rows.forEach((l, i) => { const yy = 740 - i * 22; l.forEach((c, k) => { ops += k ? TR(xs[k + 1] - 5, yy - 15, c, 10, i ? 'F1' : 'F2') : T(xs[0] + 5, yy - 15, c, 10, i ? 'F1' : 'F2'); }); t.push(l.join('\n')); });
    ops += T(65, 740 - 4 * 22 - 15, 'Total to pay', 10, 'F2') + TR(530, 740 - 4 * 22 - 15, '4,000.00', 10, 'F2'); t.push('Total to pay\n4,000.00');
    for (let i = 0; i < 6; i++) ops += `${xs[0]} ${740 - i * 22} ${xs[4] - xs[0]} 0.6 re f\n`; xs.forEach((x, k) => { const low = k && k < 3 ? 4 : 5; ops += `${x} ${740 - low * 22} 0.6 ${low * 22} re f\n`; });
    ops += flow(60, 590, 475, S[0]).ops; t.push(S[0]); put('table', [{ ops }], t, { has: ['<w:tbl>', 'w:gridSpan w:val="3"'] }); }

  /* 3. header and page number on every page; paragraphs run over the page ends */
  { const pages = []; t = []; const all = []; for (let k = 0; k < 60; k++) all.push(S[k % 5]); let k = 0, left = null;
    for (let p = 0; p < 4; p++) { ops = T(54, 806, 'Front Office Review 2026', 9, 'F3') + TR(541, 806, 'Internal', 9, 'F3') + T(270, 30, `Page ${p + 1} of 4`, 9); y = 760; while (k < all.length && y > 70) { const q = flow(54, y, 487, all[k]); ops += q.ops; y = q.y - 8; k++; } pages.push({ ops }); }
    put('head-foot', pages, all.slice(0, k), { has: ['instrText'], hdr: 'Front Office Review 2026' }); }

  /* a chart: lines, bars and their words become one picture; its words are its description, and a line of text in clean text */
  { ops = T(54, 780, 'Visitors in spring', 16, 'F2') + T(54, 740, 'More people came in every month of this spring.', 11) + '0.2 0.45 0.8 rg 120 520 30 60 re f 190 520 30 95 re f 260 520 30 130 re f 0 g 1 w 100 660 m 100 520 l 320 520 l S 135 590 m 205 625 l 275 658 l S ' + T(124, 510, 'March', 9) + T(194, 510, 'April', 9) + T(264, 510, 'May', 9) + T(54, 460, 'The hall was open on six days a week.', 11);
    put('chart', [{ ops }], 'Visitors in spring\nMore people came in every month of this spring.\nThe hall was open on six days a week.', { level: 'simple', has: ['descr="March April May"'] }); }

  /* 4. Kruti Dev: Latin letters that look like Hindi */
  { const KR = FONT('KrutiDev010').replace('/Type1 /BaseFont', '/TrueType /BaseFont'); ops = T(200, 780, 'izkFkZuk i=', 18, 'K1') + T(60, 740, 'esjk uke jke gSA eSa fnYyh esa jgrk gw¡A', 14, 'K1') + T(60, 700, 'Roll No. 27', 11);
    put('kruti', [{ ops, fonts: { K1: KR } }], '\u092A\u094D\u0930\u093E\u0930\u094D\u0925\u0928\u093E \u092A\u0924\u094D\u0930\n\u092E\u0947\u0930\u093E \u0928\u093E\u092E \u0930\u093E\u092E \u0939\u0948\u0964 \u092E\u0948\u0902 \u0926\u093F\u0932\u094D\u0932\u0940 \u092E\u0947\u0902 \u0930\u0939\u0924\u093E \u0939\u0942\u0901\u0964\nRoll No. 27', { kruti: 1 }); }

  /* 5. opened only with a password */
  ops = T(60, 780, 'Salary letter', 18, 'F2') + flow(60, 740, 475, S[3]).ops; put('password', [{ ops }], ['Salary letter', S[3]], { password: 'Ab#12' });

  /* 6. a filled form */
  { const w = (n, x, yy, v, more) => `<< /Type /Annot /Subtype /Widget /FT /${more || 'Tx'} /T (${n}) ${more === 'Btn' ? `/V /${v} /AS /${v}` : `/V (${v}) /DA (/Helv 11 Tf 0 g)`} /Rect [${x} ${yy} ${x + (more === 'Btn' ? 12 : 200)} ${yy + 16}] /F 4 >>`;
    ops = T(60, 780, 'Library card', 18, 'F2') + T(60, 740, 'Name') + T(60, 710, 'City'); put('form', [{ ops, annots: [w('name', 150, 736, 'Asha Kumari'), w('city', 150, 706, 'Mysuru')] }], 'Library card\nName Asha Kumari\nCity Mysuru'); }

  /* 7. a page that is stored on its side and turned by the viewer */
  { ops = 'q 0 1 -1 0 595 0 cm\n' + T(60, 540, 'Turned page', 18, 'F2') + flow(60, 500, 700, S[1]).ops + 'Q\n'; put('turned', [{ ops, rot: 90 }], ['Turned page', S[1]], { has: ['w:orient="landscape"'] }); }

  /* 8. upside-down coordinates and a letter size of 1, as some programs write */
  { ops = 'q 1 0 0 -1 0 842 cm\n'; y = 60; ['Quarterly note', ...S.slice(0, 3)].forEach((s, i) => { if (!i) { ops += `BT /F2 1 Tf 18 0 0 -18 54 ${y} Tm (${s}) Tj ET\n`; y += 30; return; } const q = flow(54, 0, 487, s); q.ops.match(/BT.*?ET/g).forEach((l) => { const m = /\((.*)\) Tj/.exec(l); ops += `BT /F1 1 Tf 11 0 0 -11 54 ${y.toFixed(1)} Tm (${m[1]}) Tj ET\n`; y += 14.3; }); y += 9; }); put('flipped', [{ ops: ops + 'Q\n' }], ['Quarterly note', ...S.slice(0, 3)]); }

  /* 9. bold made by painting twice, a heading with wide letter gaps */
  { ops = `BT /F1 20 Tf 6 Tc 1 0 0 1 150 770 Tm (CERTIFICATE) Tj 0 Tc ET\n` + T(60, 720, 'Important notice', 13) + T(60.35, 720, 'Important notice', 13) + flow(60, 690, 475, S[2]).ops; put('double', [{ ops }], ['CERTIFICATE', 'Important notice', S[2]], { has: ['<w:b/>'] }); }

  /* 10. DRAFT across the page, small letters above and below the line, a link */
  { ops = 'q 0.8 g BT /F2 90 Tf 0.707 0.707 -0.707 0.707 130 230 Tm (DRAFT) Tj ET Q\n' + T(60, 780, 'The area is 12 m') + `BT /F1 7 Tf 1 0 0 1 ${60 + wide('The area is 12 m', 11)} 784.2 Tm (2) Tj ET\n` + T(60 + wide('The area is 12 m', 11) + 4.5, 780, ' and water is H') + `BT /F1 7 Tf 1 0 0 1 ${64.5 + wide('The area is 12 m and water is H', 11)} 778 Tm (2) Tj ET\n` + T(69 + wide('The area is 12 m and water is H', 11), 780, 'O.') + flow(60, 750, 475, S[4]).ops + T(60, 690, 'More at example.org today');
    put('marks', [{ ops, annots: [`<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${60 + wide('More at ', 11)} 687 ${60 + wide('More at example.org', 11)} 701] /A << /S /URI /URI (https://example.org/a?b=1&c=2) >> >>`] }], ['The area is 12 m2 and water is H2O.', S[4], 'More at example.org today'], { has: ['superscript', 'subscript', '<w:hyperlink'], loose: /DRAFT/g }); }

  /* 11. a scan; 12. a scan with hidden text; 13. text and a scan in one file */
  put('scan', [{ ops: 'q 595 0 0 842 0 0 cm /Im1 Do Q\n', xobj: { Im1: bmp(120, 170) } }], '', { level: 'scan' });
  ops = 'q 595 0 0 842 0 0 cm /Im1 Do Q\n3 Tr\n' + flow(60, 740, 475, S[0]).ops + flow(60, 680, 475, S[1]).ops; put('scan-ocr', [{ ops, xobj: { Im1: bmp(121, 170) } }], [S[0], S[1]], { level: 'simple' });
  put('mixed', [{ ops: flow(60, 740, 475, S[0]).ops + flow(60, 690, 475, S[1]).ops + flow(60, 640, 475, S[2]).ops }, { ops: 'q 595 0 0 842 0 0 cm /Im1 Do Q\n', xobj: { Im1: bmp(122, 170) } }, { ops: '' }, { ops: flow(60, 740, 475, S[3]).ops }], [S[0], S[1], S[2], S[3]], { level: 'simple' });

  /* 14. the list of places inside the file is damaged */
  ops = T(60, 780, 'Damaged file', 18, 'F2') + flow(60, 740, 475, S[2]).ops; put('damaged', [{ ops }], ['Damaged file', S[2]], { broken: 1 });

  /* 15. a statement without lines, over three pages, with the same head on each */
  { const pages = []; t = ['Account statement']; let n = 0; const head = ['Date', 'Details', 'Paid', 'Balance'];
    for (let p = 0; p < 3; p++) { ops = p ? '' : T(54, 790, 'Account statement', 15, 'F2'); y = 760; ops += T(54, y, head[0], 9, 'F2') + T(130, y, head[1], 9, 'F2') + TR(440, y, head[2], 9, 'F2') + TR(541, y, head[3], 9, 'F2') + `54 ${y - 5} 487 0.5 re f\n`; if (!p) t.push(head.join('\n')); for (let i = 0; i < 38; i++, n++) { y -= 17; const l = [String(n % 28 + 1).padStart(2, '0') + '/04/2026', 'Payment to shop ' + (880 + n * 7), (33 + n * 13) + '.50', (90000 - n * 131).toLocaleString('en-IN') + '.00']; ops += T(54, y, l[0], 9) + T(130, y, l[1], 9) + TR(440, y, l[2], 9) + TR(541, y, l[3], 9); t.push(l.join('\n')); } pages.push({ ops }); }
    put('statement', pages, t, { has: ['<w:tblHeader/>'] }); }

  /* 16. text inside a drawing block that is used on the page */
  { const inner = Buffer.from(T(0, 60, 'Inside the block', 14, 'F2') + flow(0, 40, 400, S[0], { z: 10 }).ops, 'latin1'); ops = flow(60, 780, 475, S[1]).ops + 'q 1 0 0 1 60 600 cm /Fm1 Do Q\n' + flow(60, 560, 475, S[2]).ops; put('block', [{ ops, xobj: { Fm1: { dict: '<< /Type /XObject /Subtype /Form /BBox [0 -40 500 100] /Resources << /Font @FONTS >> /Filter /FlateDecode @LEN >>', data: zlib.deflateSync(inner) } } }], [S[1], 'Inside the block', S[0], S[2]]); }

  /* 17. three narrow columns */
  { ops = T(54, 790, 'Village News', 24, 'F2'); t = ['Village News']; [54, 222, 390].forEach((x, c) => { y = 750; for (let k = 0; k < 5; k++) { const q = flow(x, y, 151, S[(k * 2 + c) % 5], { z: 9.5 }); ops += q.ops; y = q.y - 7; t.push(q.text); } }); put('three', [{ ops }], t, { has: ['w:cols w:num="3"'] }); }

  /* 18. numbered and lettered lists, a paragraph with a first-line indent, a line of dots */
  { y = 780; ops = ''; t = []; const li = (sign, s, x) => { ops += T(x, y, sign) ; const q = flow(x + 22, y, 535 - x - 22, s); ops += q.ops; y = q.y - 4; t.push(sign + ' ' + s); };
    ops += T(60, y, 'Rules', 15, 'F2'); t.push('Rules'); y -= 26; li('1.', S[0], 60); li('2.', 'Bring two photographs', 60); li('a)', 'one for the form', 82); li('b)', S[4], 82); li('3.', 'Sign in blue ink', 60); y -= 8; [S[1], S[2], S[3]].forEach((s) => { const q = flow(60, y, 453, s, { first: 22 }); ops += q.ops; y = q.y; t.push(s); }); ops += T(60, y - 20, 'Soil ' + '.'.repeat(60) + ' 12'); t.push('Soil 12'); put('lists', [{ ops }], t, { has: ['<w:numPr>', 'w:leader="dot"'] }); }

  /* ---- what a second person found: each of these once came out wrong */
  /* a box with round corners */
  const box = (x, y, w, h, c, r = 8) => { const k = r * 0.45; return `${c} rg ${x + r} ${y} m ${x + w - r} ${y} l ${x + w - k} ${y} ${x + w} ${y + k} ${x + w} ${y + r} c ${x + w} ${y + h - r} l ${x + w} ${y + h - k} ${x + w - k} ${y + h} ${x + w - r} ${y + h} c ${x + r} ${y + h} l ${x + k} ${y + h} ${x} ${y + h - k} ${x} ${y + h - r} c ${x} ${y + r} l ${x} ${y + k} ${x + k} ${y} ${x + r} ${y} c h f 0 g\n`; };
  const turn = (x, y, s, z = 11, f = 'F1') => `BT /${f} ${z} Tf 0 1 -1 0 ${x} ${y} Tm (${esc(s)}) Tj ET\n`, cells = (d) => (d.doc.match(/<w:tc>/g) || []).length;

  /* 19. three letters in one file: the same first lines are no header */
  { t = []; const who = ['Rekha Nair', 'Imran Sheikh', 'Tara Bose'], pages = who.map((n, i) => { const l = ['To,', 'The Manager,', 'State Bank of India,']; ops = l.map((q, k) => T(60, 780 - k * 15, q)).join(''); y = 720; t.push(...l); [S[i], S[i + 1], 'Yours faithfully,', n].forEach((q) => { const f = flow(60, y, 475, q); ops += f.ops; y = f.y - 10; t.push(q); }); return { ops }; });
    put('dear', pages, t, { clean: 1 }); }

  /* 20. boxes with round corners and words in them, side by side */
  { const B = [['Morning', 'Asha and Ravi open the doors at nine.'], ['Evening', 'Meena counts the money and locks up.']]; ops = T(60, 780, 'Who does what', 16, 'F2') + box(60, 660, 230, 90, '0.88 0.93 1') + box(305, 660, 230, 90, '1 0.93 0.86'); t = ['Who does what'];
    B.forEach((b, k) => { ops += T(75 + k * 245, 725, b[0], 13, 'F2') + flow(75 + k * 245, 705, 200, b[1]).ops; t.push(...b); }); ops += flow(60, 630, 475, S[0]).ops; t.push(S[0]); put('boxes', [{ ops }], t, { has: ['<w:tbl>', 'w:fill="'], ok: (d) => cells(d) >= 2 && !/<w:drawing/.test(d.doc), clean: 1 }); }

  /* 21. a chart that is nothing but coloured boxes */
  ops = T(60, 780, 'Visitors in spring', 16, 'F2') + T(60, 750, 'More people came in every month.') + '0.2 0.45 0.8 rg 120 520 30 60 re f 0.8 0.3 0.2 rg 190 520 30 95 re f 0.2 0.7 0.3 rg 260 520 30 130 re f 0 g ' + T(60, 440, 'The hall was open on six days a week.');
  put('bars', [{ ops }], ['Visitors in spring', 'More people came in every month.', 'The hall was open on six days a week.'], { level: 'simple', has: ['<w:drawing'], why: [['why_draw', 1]] });

  /* 22. a table whose head is three coloured boxes */
  { const R = [['Room', 'Seats', 'Free on'], ['Reading hall', '60', 'Monday'], ['Meeting room', '12', 'Friday']]; ops = T(60, 780, 'Rooms', 16, 'F2') + '0.15 0.35 0.65 rg 60 720 158 24 re f 218 720 158 24 re f 376 720 158 24 re f 1 g '; t = ['Rooms'];
    R.forEach((l, i) => { l.forEach((c, k) => { ops += T(68 + k * 158, 728 - i * 24, c, 11, i ? 'F1' : 'F2'); }); if (!i) ops += '0 g '; else ops += `60 ${720 - i * 24} 474 0.5 re f\n`; t.push(l.join('\n')); }); ops += flow(60, 640, 475, S[1]).ops; t.push(S[1]);
    put('coloured-head', [{ ops }], t, { ok: (d) => cells(d) === 9 && (d.doc.match(/w:fill="26/g) || []).length === 3 }); }

  /* 23. a form with drawn lines to write on */
  ops = T(60, 780, 'Registration', 16, 'F2') + T(60, 740, 'Name') + '100 738 200 0.6 re f ' + T(60, 710, 'Phone') + '100 708 200 0.6 re f ' + T(320, 710, 'Date') + '350 708 120 0.6 re f ' + flow(60, 670, 475, S[4]).ops;
  put('blanks', [{ ops }], ['Registration', 'Name', 'Phone', 'Date', S[4]], { ok: (d) => (d.text.match(/_{5,}/g) || []).length === 3, clean: 1 });

  /* 24. a code to scan: one picture, not rows of dots */
  { ops = T(60, 780, 'Scan to pay', 16, 'F2') + '0 g\n'; for (let i = 0; i < 29; i++) for (let j = 0; j < 29; j++) { const eye = (a, b) => i >= a && i < a + 7 && j >= b && j < b + 7 ? (i === a || i === a + 6 || j === b || j === b + 6 || (i > a + 1 && i < a + 5 && j > b + 1 && j < b + 5) ? 1 : 2) : 0, e = eye(0, 0) || eye(22, 0) || eye(0, 22); if (e === 1 || (!e && (i * 7 + j * 13 + i * j) % 5 < 2)) ops += `${60 + j * 4} ${740 - i * 4} 4 4 re f\n`; } ops += T(60, 580, 'Thank you for your visit.');
    put('code', [{ ops }], ['Scan to pay', 'Thank you for your visit.'], { level: 'simple', has: ['<w:drawing'], ok: (d) => (d.doc.match(/<w:drawing/g) || []).length === 1 && !/\u2022/.test(d.doc) }); }

  /* 25. cards to cut out: their borders are rows of tiny squares */
  { const C = ['Quiet place', 'No food here', 'Phones off', 'Shoes outside']; ops = ''; const dots = (x, yy, n, up) => { let o = ''; for (let i = 0; i < n; i++) o += up ? `${x} ${yy + i * 6} 1 3 re f\n` : `${x + i * 6} ${yy} 3 1 re f\n`; return o; };
    [540, 640, 740].forEach((yy) => { ops += dots(60, yy, 76); }); [60, 288, 515].forEach((x) => { ops += dots(x, 540, 34, 1); }); C.forEach((c, k) => { ops += T(130 + (k % 2) * 228, k < 2 ? 690 : 590, c, 14, 'F2'); }); put('cards', [{ ops }], C, { has: ['<w:tbl>'], ok: (d) => cells(d) === 4 }); }

  /* 26. a table with a turned word at its side */
  { const xs = [60, 100, 320, 535], ys = [740, 715, 690, 665]; ops = T(60, 780, 'Timetable', 16, 'F2'); ys.forEach((yy, i) => { ops += `${i && i < 3 ? xs[1] : xs[0]} ${yy} ${xs[3] - (i && i < 3 ? xs[1] : xs[0])} 0.6 re f\n`; }); xs.forEach((x) => { ops += `${x} 665 0.6 75 re f\n`; });
    ops += turn(84, 682, 'Monday', 11, 'F2'); t = ['Timetable', 'Monday']; [['Maths', '9 to 10'], ['Hindi', '10 to 11'], ['Games', '11 to 12']].forEach((l, i) => { ops += T(108, 723 - i * 25, l[0]) + T(328, 723 - i * 25, l[1]); t.push(...l); }); put('side-word', [{ ops }], t, { has: ['w:textDirection', '<w:vMerge'] }); }

  /* 27. a list of words with a line under each pair */
  { const W = [['Water', 'Pani'], ['Bread', 'Roti'], ['House', 'Ghar'], ['Book', 'Kitab'], ['Road', 'Sadak'], ['Friend', 'Dost']]; ops = T(60, 780, 'First words', 16, 'F2'); t = ['First words']; W.forEach((l, i) => { ops += T(66, 740 - i * 22, l[0]) + T(300, 740 - i * 22, l[1], 11, 'F2') + `60 ${733 - i * 22} 475 0.5 re f\n`; t.push(...l); }); put('pairs', [{ ops }], t, { has: ['<w:tbl>'], ok: (d) => cells(d) === 12, clean: 1 }); }

  /* 28. the line above the page names another chapter on every page */
  { t = []; const pages = ['Paper', 'Ink', 'Binding', 'Glue'].map((c, i) => { ops = T(54, 806, 'Chapter ' + (i + 1) + ': ' + c, 9, 'F3') + T(290, 30, String(i + 1), 9); y = 760; t.push('Chapter ' + (i + 1) + ': ' + c); for (let k = 0; k < 11; k++) { const q = flow(54, y, 487, S[(i + k) % 5]); ops += q.ops; y = q.y - 8; t.push(S[(i + k) % 5]); } return { ops }; }); put('chapters', pages, t, { any: 1, ok: (d) => ['Paper', 'Ink', 'Binding', 'Glue'].every((c) => d.all.includes(c)) }); }

  /* 29. small drawings beside the text: left out, and said so */
  ops = T(60, 780, 'Four steps', 16, 'F2') + ['Open the box', 'Take the paper out', 'Fold it twice', 'Put it back'].map((q, i) => `0.9 0.4 0.1 rg ${62} ${738 - i * 40} m ${74} ${738 - i * 40} l ${68} ${750 - i * 40} l h f 0 g ` + T(90, 740 - i * 40, q)).join('');
  put('icons', [{ ops }], ['Four steps', 'Open the box', 'Take the paper out', 'Fold it twice', 'Put it back'], { level: 'simple', why: [['why_small', 4]] });

  /* 30. an old Hindi font that nobody here can turn into letters; a font with an old name whose letters are proper ones */
  const TT = (n) => FONT(n).replace('/Type1 /BaseFont', '/TrueType /BaseFont');
  put('akruti', [{ ops: flow(60, 780, 475, S[0]).ops + flow(60, 720, 475, S[1]).ops + flow(60, 660, 475, S[2]).ops + flow(60, 600, 475, S[3]).ops + T(60, 540, 'cesje veece jece nw', 11, 'K1'), fonts: { K1: TT('AkrutiDevYogini') } }], [S[0], S[1], S[2], S[3], 'cesje veece jece nw'], { level: 'simple', why: [['why_old']], ok: (d) => !/[\u0900-\u097F]/.test(d.text) });
  put('jameel', [{ ops: T(60, 780, 'Order 2026', 16, 'K1') + flow(60, 740, 475, S[0]).ops, fonts: { K1: TT('JameelNooriNastaleeq').replace('/BaseFont /Jameel', '/BaseFont /ABCDEF+Jameel') } }], ['Order 2026', S[0]]);

  /* 31. a frame for the stamp between two lines of text and the signature: one row, not three */
  ops = T(60, 780, 'Receipt', 16, 'F2') + flow(60, 750, 475, S[0]).ops + '0 G 0.8 w 250 620 90 80 re S\n' + T(60, 680, 'Paid in cash') + T(60, 655, 'Balance: 250') + T(275, 655, 'Stamp') + T(430, 655, 'Signature') + flow(60, 590, 475, S[1]).ops;
  put('stamp', [{ ops }], ['Receipt', S[0], 'Paid in cash', 'Balance: 250', 'Stamp', 'Signature', S[1]], { ok: (d) => cells(d) >= 3 && (d.doc.match(/<w:tr>/g) || []).length === 1 });

  /* 32. a line at the foot, and a big heading, that stand one point higher on every page */
  { t = []; const M = ['Ash', 'Birch', 'Cedar', 'Elm', 'Fir', 'Hazel'], pages = M.map((c, i) => { ops = T(60, 780 + i, c, 26, 'F2') + T(430, 30 + i, 'Shelf list 2026', 8); y = 740 + i; t.push(c); for (let k = 0; k < 12; k++) { const q = flow(60, y, 475, S[(i + k) % 5], { z: 12 }); ops += q.ops; y = q.y - 7; t.push(S[(i + k) % 5]); } return { ops }; });
    put('creep', pages, t, { has: ['w:footerReference', 'Shelf list'], ok: (d) => !/Shelf list/.test(d.doc) && (d.doc.match(/<w:pageBreakBefore\/>|<w:br w:type="page"\/>/g) || []).length === 5 }); }

  /* 33. a page border of two lines, and a picture on each side of the title */
  ops = '0.5 0 0.1 RG 0.8 w 24 24 547 794 re S 28 28 539 786 re S 0 G\nq 34 0 0 34 50 770 cm /Im1 Do Q q 34 0 0 34 511 770 cm /Im1 Do Q\n' + T(250, 782, 'Biodata', 20, 'F2') + flow(60, 730, 475, S[0]).ops + flow(60, 670, 475, S[1]).ops;
  put('border', [{ ops, xobj: { Im1: bmp(40, 40) } }], ['Biodata', S[0], S[1]], { has: ['<w:pgBorders'], ok: (d) => (d.doc.match(/<wp:anchor/g) || []).length === 2 && !/<wp:inline|<w:pBdr>|<w:tbl>/.test(d.doc) });

  /* 34. two coloured areas side by side, no line around them: each is read by itself */
  { const B = [['0.86 0.93 0.86', 'Things to bring', 'A pencil, a ruler, two sheets of paper and the letter from the school with its stamp.'], ['0.98 0.9 0.8', 'Things to leave', 'Phones, bags, food and calculators stay with the guard at the gate until the end.']]; ops = T(60, 780, 'On the day', 16, 'F2'); t = ['On the day'];
    B.forEach((b, k) => { const x = 60 + k * 250; ops += `${b[0]} rg ${x} 640 225 105 re f 0 g ` + T(x + 12, 722, b[1], 12, 'F2') + flow(x + 12, 702, 200, b[2]).ops; t.push(b[1], b[2]); }); ops += flow(60, 610, 475, S[2]).ops; t.push(S[2]);
    put('two-areas', [{ ops }], t, { ok: (d) => cells(d) >= 2 && (d.doc.match(/w:fill="(DBED|FAE6)/gi) || []).length >= 2, clean: 1 }); }

  /* 35. one coloured bar behind the head of a table that has lines across only: white words need their colour behind them */
  { const R = [['Town', 'Stop', 'Leaves at'], ['Nashik', '4', '07:15'], ['Satara', '2', '08:40'], ['Akola', '7', '10:05']]; ops = T(60, 780, 'Morning buses', 16, 'F2') + '0.12 0.4 0.35 rg 60 720 475 24 re f 1 g '; t = ['Morning buses'];
    R.forEach((l, i) => { l.forEach((c, k) => { ops += T(68 + k * 158, 728 - i * 24, c, 11, i ? 'F1' : 'F2'); }); ops += i ? `60 ${720 - i * 24} 475 0.5 re f\n` : '0 g '; t.push(...l); }); ops += flow(60, 610, 475, S[3]).ops; t.push(S[3]);
    put('head-bar', [{ ops }], t, { ok: (d) => cells(d) === 12 && (d.doc.match(/w:fill="1F6659"/gi) || []).length === 3 && /w:color w:val="FFFFFF"/i.test(d.doc) }); }
  return out;
}
/* 300 pages */
function longPdf(n) { const pages = [], t = []; for (let p = 0; p < n; p++) { let y = 780, ops = T(54, 806, 'The long report', 9) + T(290, 30, String(p + 1), 9) + T(54, y, 'Chapter ' + (p + 1), 15, 'F2'); y -= 26; t.push('Chapter ' + (p + 1)); for (let k = 0; k < 9; k++) { const s = 'Part ' + (p + 1) + ' point ' + (k + 1) + '. ' + S[(p + k) % 5]; const q = flow(54, y, 487, s); ops += q.ops; y = q.y - 7; t.push(s); } pages.push({ ops }); } return { name: 'long', pdf: makePdf(pages), text: t.join('\n') }; }

/* ------------------------------------------------------------------ printed by the browser: [name, html, more] */
const P = (a) => a.map((s) => `<p>${s}</p>`).join('');
const LANGS = {
  kannada: ['kn', 'ರಜೆ ಅರ್ಜಿ', 'ಮ್ಯಾನೇಜರ್ ಅವರಿಗೆ, ನನಗೆ ಮೂರು ದಿನ ರಜೆ ಬೇಕು. ಡಾಕ್ಟರ್ ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಲು ಹೇಳಿದ್ದಾರೆ.', 'ವಿದ್ಯಾರ್ಥಿಗಳು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಫಾರಂ ತುಂಬಬೇಕು. ಧನ್ಯವಾದಗಳು, ಕಂಪ್ಯೂಟರ್.'],
  gujarati: ['gu', 'રજા અરજી', 'મને ગઈ રાતથી તાવ છે. ડૉક્ટરે બે દિવસ આરામ કરવાનું કહ્યું છે.', 'વિદ્યાર્થીઓએ સમયસર ફોર્મ ભરવું. પ્રશ્નપત્રની નકલ સાથે છે.'],
  punjabi: ['pa', 'ਛੁੱਟੀ ਲਈ ਅਰਜ਼ੀ', 'ਮੈਨੂੰ ਕੱਲ੍ਹ ਰਾਤ ਤੋਂ ਬੁਖ਼ਾਰ ਹੈ। ਡਾਕਟਰ ਨੇ ਦੋ ਦਿਨ ਆਰਾਮ ਕਰਨ ਦੀ ਸਲਾਹ ਦਿੱਤੀ ਹੈ।', 'ਕਿਰਪਾ ਕਰਕੇ ਮੈਨੂੰ ਦੋ ਦਿਨ ਦੀ ਛੁੱਟੀ ਦਿਓ। ਪ੍ਰਸ਼ਨ ਪੱਤਰ ਨਾਲ ਹੈ।'],
  odia: ['or', 'ଛୁଟି ପାଇଁ ଦରଖାସ୍ତ', 'ମୋତେ ଗତ ରାତିରୁ ଜ୍ୱର ହୋଇଛି। ଡାକ୍ତର ଦୁଇ ଦିନ ବିଶ୍ରାମ ନେବାକୁ କହିଛନ୍ତି।', 'ବିଦ୍ୟାର୍ଥୀମାନେ ଠିକ୍ ସମୟରେ ଫର୍ମ ପୂରଣ କରନ୍ତୁ। ପ୍ରଶ୍ନପତ୍ର ସହିତ ଅଛି।'],
  hindi: ['hi', 'छुट्टी के लिए प्रार्थना पत्र', 'सेवा में, प्रधानाचार्य महोदय, निवेदन है कि मुझे कल रात से तेज बुखार है। डॉक्टर ने दो दिन आराम करने की सलाह दी है।', 'कृपया मुझे 12 मार्च से 13 मार्च तक की छुट्टी देने की कृपा करें। विद्यार्थियों की सूची और प्रश्नपत्र संलग्न हैं।'],
  bengali: ['bn', 'ছুটির আবেদন', 'আমি আগামী সোমবার থেকে বুধবার পর্যন্ত তিন দিনের ছুটি চাই। আমার জ্বর হয়েছে এবং ডাক্তার বিশ্রাম নিতে বলেছেন।', 'কোম্পানির কর্মীদের জন্য নতুন নিয়ম প্রকাশিত হয়েছে।'],
  tamil: ['ta', 'விடுப்பு கடிதம்', 'எனக்கு மூன்று நாட்கள் விடுப்பு வேண்டும். மருத்துவர் ஓய்வு எடுக்கச் சொல்லியிருக்கிறார்.', 'மாணவர்கள் சரியான நேரத்தில் படிவத்தை நிரப்ப வேண்டும். கொடுக்கப்பட்ட கேள்விகளுக்கு பதில் எழுதவும்.'],
  telugu: ['te', 'సెలవు లేఖ', 'నాకు మూడు రోజుల సెలవు కావాలి. వైద్యుడు విశ్రాంతి తీసుకోమని చెప్పారు.', 'విద్యార్థులు సమయానికి ఫారం నింపాలి. స్త్రీ, శ్రేష్ఠ, కృష్ణ.'],
  malayalam: ['ml', 'അവധി അപേക്ഷ', 'എനിക്ക് മൂന്ന് ദിവസത്തെ അവധി വേണം. ഡോക്ടർ വിശ്രമിക്കാൻ പറഞ്ഞു.', 'വിദ്യാർത്ഥികൾ സമയത്ത് ഫോം പൂരിപ്പിക്കണം. കൊടുത്ത ചോദ്യങ്ങൾക്ക് ഉത്തരം എഴുതുക.'],
  urdu: ['ur', 'چھٹی کی درخواست', 'مؤدبانہ گزارش ہے کہ مجھے کل رات سے بخار ہے اور ڈاکٹر نے دو دن آرام کرنے کا مشورہ دیا ہے۔', 'اس لیے میں 12 مارچ 2026 سے 13 مارچ تک اسکول نہیں آ سکوں گا۔ میرا رول نمبر 27 ہے۔'],
  nastaliq: ['ur', 'شہر کی لائبریری', '2. 1950 میں اسکول کھلا اور پہلے سال میں 120 بچے آئے۔ پنجاب کے ہیڈ ماسٹر نے ٹیلی فون پر چھٹی منظور کی۔', 'کیا یہ بہت خوبصورت جگہ ہے؟ ہر جمعے کو دکانیں بند رہتی ہیں، مگر لائبریری کھلی رہتی ہے۔']
};
/* sums, numbers in brackets and lines to write on between Urdu words: Word must be told which way each piece runs */
const way = (d, piece) => { const r = (d.doc.match(/<w:r>(?:(?!<\/w:r>).)*<\/w:r>/g) || []).map((q) => ({ t: (q.match(/<w:t[^>]*>([^<]*)/) || [])[1] || '', rtl: /<w:rtl\/>/.test(q) })).filter((q) => q.t.includes(piece)); return r.length ? r.every((q) => q.rtl) ? 'rtl' : r.some((q) => q.rtl) ? 'both' : 'ltr' : 'none'; };
const SUMS = `<div lang="ur" dir="rtl"><h2>ریاضی کا پرچہ</h2><p>(1) پہلا سوال سب کے لیے ہے۔ کل نمبر 25 ہیں۔</p><p>(2) دوسرا سوال مشکل ہے۔</p><p>اگر ہم انگلیاں گنیں تب <span dir="ltr">10 × (x + y) + (5 − x) = (5 + y)</span>۔</p><table border="1" style="border-collapse:collapse;width:100%"><tr><th>سوال</th><th>جواب</th></tr><tr><td><span dir="ltr">5 × 1 = 5</span></td><td><span dir="ltr">6 × 2 = 12</span></td></tr></table><p><span dir="ltr">400 + 300 = 700</span>۔</p><p>نام: ${'_'.repeat(20)}</p><p>یہ آخری سطر ہے اور اس کے بعد کچھ نہیں لکھا گیا۔</p></div>`;
const PRINTED = [
  ['urdu-sums', SUMS, { has: ['<w:bidi/>', '<w:bidiVisual/>'], ok: (d) => ['5 × 1 = 5', '6 × 2 = 12', '10 × (x + y) + (5 − x) = (5 + y)'].every((q) => way(d, q) === 'ltr') && way(d, 'سوال') === 'rtl' && /_{10,}/.test(d.text) && !/Courier/.test(d.all) }],
  ['article', `<h1>How we changed the queue</h1>${P(S.slice(0, 2))}<h2>What we saw</h2><p>${S[2].replace('large letters', '<b>large letters</b>').replace('local language', '<i>local language</i>')}</p><ul><li>Electricity bill</li><li>One photograph</li></ul><ol><li>Print the list</li><li>Put it up</li></ol><p>${S[3]}</p>`, { has: ['<w:b/>', '<w:i/>', '<w:numPr>', 'Heading'] }],
  ['grid', `<h2>Marks</h2><table border="1" style="border-collapse:collapse;width:100%"><tr><th>Name</th><th>Maths</th><th>Hindi</th></tr><tr><td>Asha Kumari</td><td>88</td><td>91</td></tr><tr><td>Ravi Das, who came late to the second paper and wrote it on another day</td><td>74</td><td>69</td></tr><tr><td>Meena</td><td>80</td><td>85</td></tr></table>${P([S[0]])}`, { has: ['<w:tbl>'] }],
  ['resume', `<div style="display:flex;gap:30px"><div style="width:170px"><h3>Contact</h3><p>Pune</p><p>+91 90000 00000</p><h3>Skills</h3><p>Tally</p><p>Payroll</p></div><div style="flex:1"><h1>Ananya Verma</h1>${P(S.slice(0, 2))}<h3>Work</h3>${P(S.slice(2, 4))}</div></div>`, {}],
  ['letter', `<div style="text-align:right">14 Market Road<br>Mysuru 570001<br>3 March 2026</div><p>The Manager<br>State Bank<br>Mysuru</p><p><b>Subject: New cheque book</b></p><p>Dear Sir,</p><p>${S[4]}</p><p>Yours faithfully,</p><p>Kavya Rao</p>`, {}],
  ...Object.entries(LANGS).map(([n, l]) => [n, `<div lang="${l[0]}" dir="${l[0] === 'ur' ? 'rtl' : 'ltr'}"><h2>${l[1]}</h2><p>${l[2]}</p><p>${l[3]}</p><p>${l[2]} ${l[3]}</p></div>`, l[0] === 'ur' ? { has: ['<w:bidi/>'], web: n === 'nastaliq', ok: (d) => !/Courier/.test(d.all) } : { ok: (d) => !(d.doc.match(/<w:r>(?:(?!<\/w:r>).)*[\u0900-\u0D7F](?:(?!<\/w:r>).)*<\/w:r>/g) || []).some((q) => /w:hAnsi="(Arial|Liberation Sans|Calibri|Times New Roman)"/.test(q)) }])
];
async function printed(browser) {
  const ctx = await browser.newContext(), p = await ctx.newPage(), out = [];
  for (const [name, html, more] of PRINTED) {
    /* the sloping letters of Urdu, from where our own pages take them; without a connection the case runs with the letters of this computer */
    await p.setContent(`<html><head><meta charset="utf-8"><title>${name}</title>${more.web ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700">' : ''}<style>${more.web ? '*{font-family:"Noto Nastaliq Urdu",Arial!important}' : ''}body{font:15px/1.45 Arial,"Nirmala UI","Noto Sans",sans-serif;margin:0}</style></head><body>${html}</body></html>`);
    if (more.web) await p.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
    const text = await p.evaluate(() => { const o = []; (function go(n) { n.childNodes.forEach((c) => { if (c.nodeType === 3) o.push(c.data); else { const b = /^(P|H\d|LI|TR|TD|TH|DIV|BR|UL|OL|TABLE)$/.test(c.nodeName); if (b) o.push('\n'); if (c.nodeName === 'LI' && n.nodeName === 'OL') o.push([...n.children].indexOf(c) + 1 + '. '); go(c); if (b) o.push('\n'); } }); })(document.body); return o.join(''); });
    out.push({ name, pdf: await p.pdf({ format: 'A4', margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' } }), text, ...more });
  }
  /* the table "sign -> letter" taken out: nobody can know what the signs mean */
  const h = out.find((c) => c.name === 'article'); out.push({ name: 'no-letters', pdf: Buffer.from(h.pdf.toString('latin1').replace(/\/ToUnicode/g, '/ToUnicodX'), 'latin1'), text: '', level: 'letters' });
  await ctx.close(); return out;
}

/* ------------------------------------------------------------------ words */
const words = (s) => s.normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u00AD\uFEFF]/g, '').replace(/[•●▪◦]|_{3,}/g, ' ').split(/\s+/).filter(Boolean);
/* the longest common order of words: what is missing, what is too much */
function differ(a, b) {
  let i = 0, j = 0; const miss = [], more = [];
  while (i < a.length || j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } let hit = null; for (let d = 1; d < 40 && !hit; d++) for (let k = 0; k <= d; k++) { const x = i + k, y = j + d - k; if (x < a.length && y < b.length && a[x] === b[y] && (a[x + 1] === b[y + 1] || d < 6)) { hit = [x, y]; break; } } const e = hit || [a.length, b.length]; miss.push(...a.slice(i, e[0])); more.push(...b.slice(j, e[1])); [i, j] = e; }
  return { miss, more };
}

/* ------------------------------------------------------------------ reading and making a .docx without the tool's own code */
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
/* in the page: every part is proper XML, every link inside the file leads somewhere, and the words in order (with the numbers Word itself would write before the lists) */
const readDocx = (page, buf) => { const parts = unzip(buf), xml = {}; Object.keys(parts).forEach((n) => { if (/\.(xml|rels)$/.test(n)) xml[n] = parts[n].toString('utf8'); }); return page.evaluate(({ xml, names }) => {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', bad = [], D = {}; for (const n in xml) { D[n] = new DOMParser().parseFromString(xml[n], 'application/xml'); if (D[n].getElementsByTagName('parsererror').length) bad.push(n + ' is not proper XML'); }
  const types = D['[Content_Types].xml'], known = [...types.getElementsByTagName('Override')].map((e) => e.getAttribute('PartName').slice(1)), ext = [...types.getElementsByTagName('Default')].map((e) => e.getAttribute('Extension'));
  names.forEach((n) => { if (n !== '[Content_Types].xml' && !known.includes(n) && !ext.includes(n.split('.').pop())) bad.push(n + ' has no type'); }); known.forEach((n) => { if (!names.includes(n)) bad.push(n + ' is missing'); });
  for (const n in D) if (/\.rels$/.test(n)) { const ids = new Set(); [...D[n].getElementsByTagName('Relationship')].forEach((r) => { if (ids.has(r.getAttribute('Id'))) bad.push('double ' + r.getAttribute('Id')); ids.add(r.getAttribute('Id')); if (r.getAttribute('TargetMode') !== 'External') { const base = n.replace(/_rels\/.*$/, ''), t = r.getAttribute('Target').replace(/^\//, ''); if (!names.includes(t) && !names.includes(base + t)) bad.push(n + ' -> ' + t); } });
    const src = D[n.replace('_rels/', '').replace(/\.rels$/, '')]; if (src) [...src.getElementsByTagName('*')].forEach((e) => [...e.attributes].forEach((a) => { if (/^r:(id|embed)$/.test(a.name) && !ids.has(a.value)) bad.push('no target for ' + a.value); })); }
  const v = (e, n) => e && e.getAttributeNS(W, n), one = (e, n) => e && [...e.children].find((c) => c.localName === n), num = D['word/numbering.xml'], abs = {}, nums = {}, count = {};
  if (num) { [...num.getElementsByTagNameNS(W, 'abstractNum')].forEach((a) => { abs[v(a, 'abstractNumId')] = [...a.children].filter((c) => c.localName === 'lvl'); }); [...num.getElementsByTagNameNS(W, 'num')].forEach((a) => { nums[v(a, 'numId')] = { lv: abs[v(one(a, 'abstractNumId'), 'val')], from: a.getElementsByTagNameNS(W, 'startOverride') }; }); }
  const sign = (p) => { const np = one(one(p, 'pPr'), 'numPr'); if (!np) return ''; const id = v(one(np, 'numId'), 'val'), il = +(v(one(np, 'ilvl'), 'val') || 0), N = nums[id]; if (!N) { if (id !== '0') bad.push('list ' + id + ' does not exist'); return ''; }
    const C = count[id] = count[id] || []; const L = N.lv.find((l) => +v(l, 'ilvl') === il), start = +(N.from[il] ? v(N.from[il], 'val') : v(one(L, 'start'), 'val') || 1); C[il] = C[il] === undefined ? start : C[il] + 1; C.length = il + 1; if (v(one(L, 'numFmt'), 'val') === 'bullet') return '';
    return v(one(L, 'lvlText'), 'val').replace(/%(\d)/g, (m, k) => { const f = v(one(N.lv.find((l) => +v(l, 'ilvl') === k - 1), 'numFmt'), 'val'), n = C[k - 1] === undefined ? 1 : C[k - 1]; return /Letter/.test(f) ? String.fromCharCode((f[0] === 'u' ? 64 : 96) + n) : /Roman/.test(f) ? ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][n] : n; }) + ' '; };
  const body = D['word/document.xml'].getElementsByTagNameNS(W, 'body')[0], text = [...body.getElementsByTagNameNS(W, 'p')].map((p) => { let s = sign(p); [...p.getElementsByTagName('*')].forEach((e) => { if (e.namespaceURI !== W || e.closest && e.parentElement.closest('w\\:p') !== p && 0) return; if (e.localName === 't') s += e.textContent; else if ((e.localName === 'tab' && e.parentElement.localName === 'r') || e.localName === 'br') s += ' '; }); return s; }).join('\n');
  return { bad, text, all: Object.values(xml).join('\n'), doc: xml['word/document.xml'], names };
}, { xml, names: Object.keys(parts) }); };
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/* a Word file with the awkward things in it, written by hand */
function wordFile() {
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"';
  const X = (s) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s, R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', r = (s, p) => `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${s}</w:t></w:r>`, p = (s, q) => `<w:p>${q ? `<w:pPr>${q}</w:pPr>` : ''}${s}</w:p>`, li = '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>', c = (s, q) => `<w:tc><w:tcPr>${q || ''}</w:tcPr>${p(r(s))}</w:tc>`;
  const land = '<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500"/></w:sectPr>';
  const body = p(r('Plan for &lt;b&gt;2027&lt;/b&gt;'), '<w:pStyle w:val="Heading1"/>') +
    p(r('We ') + `<w:ins w:id="1" w:author="A">${r('really ')}</w:ins><w:del w:id="2" w:author="A"><w:r><w:delText>never </w:delText></w:r></w:del>` + r('start in March') + '<w:r><w:footnoteReference w:id="2"/></w:r>' + r('.') + r('secret', '<w:vanish/>')) +
    p('<w:commentRangeStart w:id="0"/>' + r('Someone remarked on this line.', '<w:rFonts w:ascii="Zapfino Nowhere" w:hAnsi="Zapfino Nowhere"/>') + '<w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r>') +
    p(r('First point'), li) + p(r('Second point'), li) + p('<m:oMath><m:r><m:t>x=5</m:t></m:r></m:oMath>') +
    p(`<w:r><w:drawing><wp:inline><wp:extent cx="900000" cy="900000"/><a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:spPr><a:prstGeom prst="ellipse"/></wps:spPr></wps:wsp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`) +
    p('<w:hyperlink r:id="rId8">' + r('a bad link') + '</w:hyperlink>' + r(' and ') + '<w:hyperlink r:id="rId9">' + r('a good link') + '</w:hyperlink>') + p(r('esjk uke jke gS', '<w:rFonts w:ascii="Kruti Dev 010" w:hAnsi="Kruti Dev 010"/>')) +
    `<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="3000"/></w:tblGrid><w:tr>${c('Month', '<w:gridSpan w:val="2"/>')}</w:tr><w:tr>${c('April', '<w:vMerge w:val="restart"/>') + c('Paint')}</w:tr><w:tr>${c('', '<w:vMerge/>') + c('Clean')}</w:tr></w:tbl>` +
    p('<w:r><w:br w:type="page"/></w:r>' + r('Second page'), '') + p('', '<w:sectPr><w:headerReference w:type="default" r:id="rId5"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="700" w:footer="700"/></w:sectPr>') + p(r('A wide page')) + land;
  return zip({
    '[Content_Types].xml': X('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': X(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}officeDocument" Target="word/document.xml"/></Relationships>`),
    'word/_rels/document.xml.rels': X(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${R}footnotes" Target="footnotes.xml"/><Relationship Id="rId4" Type="${R}comments" Target="comments.xml"/><Relationship Id="rId5" Type="${R}header" Target="header1.xml"/><Relationship Id="rId8" Type="${R}hyperlink" Target="javascript:window.__hacked=1" TargetMode="External"/><Relationship Id="rId9" Type="${R}hyperlink" Target="https://example.org/" TargetMode="External"/></Relationships>`),
    'word/styles.xml': X(`<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style></w:styles>`),
    'word/numbering.xml': X(`<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="3"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1)"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`),
    'word/footnotes.xml': X(`<w:footnotes ${NS}><w:footnote w:type="separator" w:id="0"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:id="2">${p(r('Not before the tenth.'))}</w:footnote></w:footnotes>`),
    'word/comments.xml': X(`<w:comments ${NS}><w:comment w:id="0" w:author="B">${p(r('Who says so?'))}</w:comment></w:comments>`),
    'word/header1.xml': X(`<w:hdr ${NS}>${p(r('Page ') + '<w:fldSimple w:instr=" PAGE "><w:r><w:t>9</w:t></w:r></w:fldSimple>' + r(' of ') + '<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>9</w:t></w:r></w:fldSimple>')}</w:hdr>`),
    'word/document.xml': X(`<w:document ${NS}><w:body>${body}</w:body></w:document>`)
  });
}

/* ================================================================== the test */
module.exports = async function ({ page, lang, expect, t, log }) {
  const out = []; page.on('request', (r) => { const u = r.url(); if (r.method() !== 'GET' || r.postData()) out.push(r.method() + ' ' + u); else if (/^https?:/.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u) && !u.startsWith('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/') && !/^https:\/\/(fonts\.(googleapis|gstatic)\.com|fonts\.bunny\.net)\//.test(u)) out.push(u); if (u.length > 3000 && !/^(data|blob):/.test(u)) out.push('long address'); });
  const S = (f, a) => page.evaluate(f, a), shown = (q) => page.isVisible(q);
  const state = () => S(() => { const s = window.__appTest.S; return { busy: s.busy, mode: s.mode, a: s.a && s.a.name, b: s.b && s.b.name, err: s.err, stage: document.querySelector('#stageA').dataset.page }; });
  const file = (name, buffer, type) => ({ name, mimeType: type || 'application/pdf', buffer });
  const give = async (q, f, ok) => { await S(() => { document.querySelector('#stageA').removeAttribute('data-page'); }); await page.setInputFiles(q, f); if (ok) await ok(); await page.waitForFunction((n) => { const s = window.__appTest.S; return !s.busy && (s.err || (s.mode === 'a' ? s.a && s.a.name === n && document.querySelector('#stageA').dataset.page : s.b && s.b.name === n)); }, f.name, { timeout: 90000, polling: 40 }); };
  const saved = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#save')]); return { name: dl.suggestedFilename(), buf: fs.readFileSync(await dl.path()) }; };
  const level = () => page.getAttribute('#grade', 'data-level');
  const same = (a, b, what) => { const d = differ(words(a), words(b)); expect(!d.miss.length && !d.more.length, `${what}: missing [${d.miss.slice(0, 8).join(' ')}] too much [${d.more.slice(0, 8).join(' ')}]`); };

  /* 1. the example: one touch, a good Word file */
  await page.click('#sampleA'); await page.waitForFunction(() => document.querySelector('#stageA').dataset.page, null, { timeout: 90000 });
  expect(await level() === 'good' && await shown('#save') && !(await shown('#toOcr')) && !(await shown('#range')), 'the example is good and can be saved');
  { const f = await saved(), d = await readDocx(page, f.buf); expect(f.name === 'Reading room.docx', 'the Word file has the name of the PDF: ' + f.name); expect(!d.bad.length, 'the example file is whole: ' + d.bad.join(', ')); expect(/<w:tbl>/.test(d.doc) && /Heading1|Title/.test(d.doc) && /3\. Phones on silent/.test(d.text), 'the example keeps its table, headings and list'); }

  /* 2. nearly fifty PDFs: every word, in order, once; the right verdict; a proper file */
  const cases = [...byHand(), ...await printed(page.context().browser())]; expect(cases.length >= 25, 'at least 25 PDFs'); let n = 0, count = 0;
  for (const c of cases) {
    await give('#fileA', file(c.name + '.pdf', c.pdf), c.password ? async () => {
      await page.waitForSelector('#pwInput'); await page.fill('#pwInput', 'wrong'); await page.click('#pwOk'); await page.waitForFunction((x) => { const e = document.querySelector('#pwErr'); return e && e.textContent === x; }, t('pw_wrong')); await page.fill('#pwInput', c.password); await page.keyboard.press('Enter');
    } : null);
    const st = await state(); expect(!st.err, c.name + ' opens: ' + st.err); const want = c.level || 'good', got = await level(); expect(got === want, `${c.name} is ${want}, not ${got}`);
    if (want === 'scan' || want === 'letters') { expect(!(await shown('#save')) && await shown('#toOcr') && /image-to-text/.test(await page.getAttribute('#toOcr', 'href')), c.name + ' leads to Image to Text'); n++; continue; }
    const d = await readDocx(page, (await saved()).buf); expect(!d.bad.length, c.name + ' is a proper file: ' + d.bad.join(', ')); if (!c.any) same(c.text, d.text, c.name); count += words(d.text).length; if (c.ok) expect(c.ok(d), c.name + ' is built as it should be'); (c.has || []).forEach((h) => expect(d.all.includes(h), `${c.name} has ${h}`));
    if (await page.evaluate(() => window.__appTest.S.a.n) === 1 && !c.any) { const seen = await S(() => { document.querySelectorAll('#stageA .wd-num').forEach((e) => e.append(' ')); return [...document.querySelectorAll('#stageA .wd-frame-text')].map((f) => f.innerText).join('\n'); }), A = words(c.text).sort(), B = words(seen).sort(); expect(A.join(' ') === B.join(' '), `${c.name}: the preview shows other words: ` + A.filter((x) => !B.includes(x)).slice(0, 6).join(' ') + ' | ' + B.filter((x) => !A.includes(x)).slice(0, 6).join(' ')); }
    if (c.hdr) expect(!d.text.includes(c.hdr) && d.names.some((q) => /header/.test(q) && 1) && d.all.includes(c.hdr), c.name + ': the line above every page is a header now'); if (c.why) { const y = await page.textContent('#why'); c.why.forEach((q) => expect(y.includes(t(q[0], q[1] ? { n: q[1] } : {})), `${c.name} says ${q[0]}: ${y}`)); } n++;
  }
  /* some of them once more as clean text: letters that begin with the same lines are no header and keep every line */
  const calm = () => page.waitForFunction(() => !window.__appTest.S.busy && !document.querySelector('#stageA').classList.contains('wait'));
  const twice = cases.filter((q) => q.clean); await give('#fileA', file(twice[0].name + '.pdf', twice[0].pdf)); await page.click('#clean'); await calm(); for (const c of twice) { await give('#fileA', file(c.name + '.pdf', c.pdf)); same(c.text, (await readDocx(page, (await saved()).buf)).text, c.name + ' as clean text'); n++; } await page.click('#keep'); await calm();
  log(n + ' PDFs, ' + count + ' words: none lost, none doubled');
  /* the letters themselves: a short i painted before its letter goes behind it, one that is already behind stays; fonts with an old name */
  { const L = await S(() => { const L = window.LETTERS, u = (a) => { let x = 0; return a.map(([s, w]) => { const q = { s, x0: x, x1: x + w, sz: 10 }; x += w; return q; }); };
    return { painted: L.hint(u([['\u093f', 3], ['\u0926', 6], ['\u0928', 6]])), read: L.hint(u([['\u0926', 6], ['\u093f', 6], ['\u0928', 6]])), fonts: ['Kruti Dev 010', 'ABCDEF+KrutiDev-Bold', 'DevLys 010', 'AkrutiDevYogini', 'Jameel Noori Nastaleeq', 'Mangal', 'Noto Sans Devanagari'].map(L.legacy).join() }; });
    expect(L.painted > 0 && L.read < 0, 'the short i tells in which order the letters were written: ' + L.painted + ', ' + L.read); expect(L.fonts === 'kruti,kruti,kruti,old,,,', 'which fonts are old ones: ' + L.fonts); }

  /* 3. what the choices do: the preview page by page, clean text, pages from-to, the PDF beside it */
  const hf = cases.find((c) => c.name === 'head-foot'); await S(() => { localStorage.removeItem('edu.pdf-to-word.clean'); }); await give('#fileA', file('review.pdf', hf.pdf)); let seen = '';
  for (let k = 1; k <= 4; k++) { await page.waitForFunction((x) => document.querySelector('#stageA').dataset.page === String(x), k); expect(await page.textContent('#pageNo') === t('page_of', { n: k, total: 4 }), 'the pager says page ' + k); const q = await S(() => ({ s: [...document.querySelectorAll('#stageA .wd-frame-text .wd-p')].map((e) => e.innerText).join('\n'), e: document.querySelector('#stageA .wd-sheet').innerText })); seen += '\n' + q.s; expect(new RegExp('Page ' + k + ' of 4').test(q.e.replace(/\s+/g, ' ')), 'the page number of page ' + k + ' is in the preview'); if (k < 4) await page.click('#nextP'); }
  same(hf.text, seen.replace(/-\n/g, '-'), 'the four pages of the preview'); expect(await page.isDisabled('#nextP'), 'no page after the last');
  await page.click('#vPdf'); await page.waitForSelector('#stageA canvas'); expect(await S(() => { const c = document.querySelector('#stageA canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) k++; return k; }) > 300, 'the PDF page is drawn'); await page.click('#vWord');
  await page.fill('#pTo', '2'); await page.waitForFunction(() => window.__appTest.S.a.to === 2 && document.querySelector('#nextP').disabled === false); await page.waitForFunction(() => !document.querySelector('#stageA').classList.contains('wait')); { const d = await readDocx(page, (await saved()).buf), all = words(hf.text), part = words(d.text); expect(part.length > 100 && part.length < all.length - 100 && part.join(' ') === all.slice(0, part.length).join(' '), 'pages 1 to 2 only: ' + part.length + ' of ' + all.length); }
  await give('#fileA', file('invoice.pdf', cases.find((c) => c.name === 'mixed').pdf)); expect(await shown('#why'), 'the reasons are named'); await page.click('#clean'); await page.waitForFunction(() => !document.querySelector('#stageA').classList.contains('wait')); { const d = await readDocx(page, (await saved()).buf); same(cases.find((c) => c.name === 'mixed').text, d.text, 'clean text'); expect(!/<w:drawing|<w:pict/.test(d.doc), 'clean text has no pictures'); }
  expect((await page.textContent('#why')).includes(t('why_scan_c', { n: 1 })), 'clean text says that photo pages are left out');
  { const c = cases.find((q) => q.name === 'chart'); await give('#fileA', file('chart.pdf', c.pdf)); const d = await readDocx(page, (await saved()).buf); expect(!/<w:drawing/.test(d.doc) && /March April May/.test(d.text) && words(d.text).length === words(c.text).length + 3, 'the words of a chart are in the clean text'); }
  await give('#fileA', file('tex.pdf', cases.find((c) => c.name === 'tex').pdf)); expect(await page.getAttribute('#clean', 'aria-pressed') === 'true', 'the choice is kept for the next file'); { const d = await readDocx(page, (await saved()).buf); expect(!/w:cols w:num="2"/.test(d.doc), 'clean text has no columns'); } await page.click('#keep'); await page.waitForFunction(() => !document.querySelector('#stageA').classList.contains('wait')); { const d = await readDocx(page, (await saved()).buf); expect(/w:cols w:num="2"/.test(d.doc), 'the layout is back'); }

  /* saving at once after a change gives the new file, never the one before */
  const soon = async (q) => { const [dl] = await Promise.all([page.waitForEvent('download'), S((x) => { document.querySelector(x).click(); document.querySelector('#save').click(); }, q)]); return readDocx(page, fs.readFileSync(await dl.path())); };
  { const d = await soon('#clean'); expect(!/w:cols w:num="2"/.test(d.doc), 'saved right after "Clean text": it is the clean file'); } { const d = await soon('#keep'); expect(/w:cols w:num="2"/.test(d.doc), 'and right after the way back: the layout'); }
  /* only a page that is a photo: it says so, and the pages can be chosen again; from behind to: the box typed in last counts */
  await give('#fileA', file('mixed.pdf', cases.find((c) => c.name === 'mixed').pdf)); const at = 2; await page.fill('#pFrom', String(at)); await page.fill('#pTo', String(at)); await page.waitForFunction((x) => window.__appTest.S.a.from === x && window.__appTest.S.a.to === x, at); await calm(); expect(await level() === 'scan' && await shown('#range') && !(await shown('#save')), 'a photo page alone is called a scan, and the pages can still be chosen');
  await page.fill('#pFrom', '1'); await page.fill('#pTo', '4'); await page.waitForFunction(() => window.__appTest.S.a.from === 1 && window.__appTest.S.a.to === 4); await calm(); expect(await level() === 'simple' && await shown('#save'), 'all pages are back');
  await page.fill('#pFrom', '4'); await page.fill('#pTo', '2'); await page.locator('#pTo').blur(); await calm(); expect(await S(() => [document.querySelector('#pFrom').value, document.querySelector('#pTo').value, window.__appTest.S.a.from, window.__appTest.S.a.to].join()) === '2,2,2,2', 'from behind to: the last box counts');
  /* no password after all, or a broken file: the finished file stays */
  await page.fill('#pTo', '4'); await page.waitForFunction(() => window.__appTest.S.a.to === 4); await calm();
  await page.setInputFiles('#fileA', file('salary.pdf', cases.find((c) => c.password).pdf)); await page.waitForSelector('#pwNo'); await page.click('#pwNo'); await page.waitForFunction(() => !window.__appTest.S.busy); expect((await state()).a === 'mixed.pdf' && await shown('#save'), 'without the password the file before stays');
  await page.setInputFiles('#fileA', file('half.pdf', Buffer.from('%PDF-1.4\nnothing in here'))); await page.waitForFunction(() => !window.__appTest.S.busy && window.__appTest.S.err); expect((await state()).a === 'mixed.pdf' && await shown('#save') && await shown('#err'), 'a broken file does not throw the good one away');
  expect(await S(() => ['a.pdf.pdf', 'x.docx.pdf', 'Bill 3.4.pdf', '...pdf', '<b>&.pdf', 'ab/c:d.pdf'].map(window.__appTest.bare).join('|')) === 'a|x|Bill 3.4|file|b &|ab c d', 'names of files: ' + await S(() => ['a.pdf.pdf', 'x.docx.pdf', 'Bill 3.4.pdf', '...pdf', '<b>&.pdf', 'ab/c:d.pdf'].map(window.__appTest.bare).join('|')));

  /* 4. 300 pages, and stopping in the middle */
  const long = longPdf(300), t0 = Date.now(); await give('#fileA', file('long.pdf', long.pdf || long)); const ms = Date.now() - t0; { const d = await readDocx(page, (await saved()).buf); same(long.text, d.text, '300 pages'); } log('300 pages in ' + ms + ' ms'); expect(ms < 60000, '300 pages in ' + ms + ' ms');
  await page.setInputFiles('#fileA', file('long2.pdf', long.pdf || long)); await page.waitForFunction(() => window.__appTest.S.work && window.__appTest.S.work.n > 5); await S(() => document.querySelector('#stop').click()); await page.waitForFunction(() => !window.__appTest.S.busy); expect(!(await state()).a && await shown('#openA'), 'stopping leads back to the start');

  /* 5. files that are not what they should be */
  const say = async () => page.textContent('#errTxt'), bad = async (q, name, buf, key) => { await give(q, file(name, buf, 'application/octet-stream')); expect(await shown('#err') && await say() === t(key), `${name}: ${key}, not "${await say()}"`); };
  await bad('#fileA', 'notes.txt', Buffer.from('Only a few words'), 'not_pdf'); await bad('#fileA', 'half.pdf', Buffer.from('%PDF-1.4\nnothing in here'), 'bad_pdf'); await bad('#fileA', 'empty.pdf', Buffer.alloc(0), 'not_pdf');
  { const ole = Buffer.alloc(2048); Buffer.from('D0CF11E0A1B11AE1', 'hex').copy(ole); await bad('#fileB', 'old.doc', ole, 'old_doc'); Buffer.from('EncryptedPackage', 'utf16le').copy(ole, 1200); await bad('#fileB', 'locked.docx', ole, 'locked_doc'); await bad('#fileB', 'photos.zip', zip({ 'a.txt': 'hello' }), 'not_docx'); await bad('#fileB', 'half.docx', wordFile().subarray(0, 900), 'bad_doc'); }
  await page.click('#mA'); await page.setInputFiles('#fileA', file('salary.pdf', cases.find((c) => c.password).pdf)); await page.waitForSelector('#pwNo'); await page.click('#pwNo'); await page.waitForFunction(() => !window.__appTest.S.busy); expect(!(await shown('#err')) && await shown('#openA'), 'no password: back to the start without a complaint');

  /* 6. Word to PDF: also when the Word file is given on the other side */
  await give('#fileA', file('plan.docx', wordFile(), DOCX)); let st = await state(); expect(st.mode === 'b' && st.b === 'plan.docx' && await shown('#print'), 'a Word file opens on the Word side'); await page.waitForSelector('#stageB .wd-sheet');
  const W = await S(() => ({ n: document.querySelectorAll('#stageB .wd-sheet').length, text: [...document.querySelectorAll('#stageB .wd-sheet')].map((e) => e.innerText).join('\n'), first: document.querySelector('#stageB .wd-sheet').innerText.replace(/\s+/g, ' '), diff: [...document.querySelectorAll('#diffList li')].map((e) => e.textContent), links: [...document.querySelectorAll('#stageB a')].map((a) => a.getAttribute('href')), b: document.querySelectorAll('#stageB .wd-sheet b, #stageB script').length, wide: [...document.querySelectorAll('#stageB .wd-sheet')].map((e) => Math.round(parseFloat(e.style.getPropertyValue('--w')))) }));
  expect(W.n === 3 && W.wide.join() === '595,595,842', 'three pages, the last one wide: ' + W.wide); const T1 = W.text.replace(/\s+/g, ' ');
  ['Plan for <b>2027</b>', 'We really start in March', 'Someone remarked on this line.', '3)', 'First point', '4)', 'Second point', 'x=5', 'a bad link and a good link', 'Month', 'April', 'Paint', 'Clean', 'Second page', 'A wide page', 'Not before the tenth.'].forEach((x) => expect(T1.includes(x), 'the page shows "' + x + '"'));
  ['never', 'secret', 'Who says so', 'undefined'].forEach((x) => expect(!T1.includes(x), 'the page does not show "' + x + '"')); expect(/Page 1 of 3/.test(W.first), 'the header counts the pages'); expect(!W.b, 'the words of the file are never read as HTML'); expect(W.links.join() === 'https://example.org/', 'only proper links: ' + W.links);
  expect(T1.includes('\u092E\u0947\u0930\u093E \u0928\u093E\u092E \u0930\u093E\u092E \u0939\u0948'), 'Kruti Dev becomes Hindi'); ['n_shapes', 'n_math', 'n_foot', 'n_changes', 'n_comments', 'why_kruti'].forEach((k) => expect(W.diff.includes(t(k)), 'said: ' + k)); expect(W.diff.some((x) => x.startsWith(t('n_fonts')) && x.includes('Zapfino Nowhere')), 'the missing font is named');
  await S(() => { window.print = () => { window.__printed = document.title; }; }); await page.click('#print'); await page.waitForFunction(() => window.__printed); expect(await S(() => window.__printed) === 'plan', 'the PDF gets the name of the file');
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true }), P1 = await S(async (b) => { const d = await window.pdfjsLib.getDocument({ data: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) }).promise, o = []; for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), v = p.getViewport({ scale: 1 }); o.push([Math.round(v.width), Math.round(v.height), (await p.getTextContent()).items.map((x) => x.str).join('')]); } return o; }, pdf.toString('base64'));
  expect(P1.length === 3 && Math.abs(P1[0][0] - 595) < 3 && Math.abs(P1[2][0] - 842) < 3, 'printed: three pages of the right size: ' + P1.map((x) => x[0] + 'x' + x[1])); expect(/Secondpage/.test(P1[1][2].replace(/\s/g, '')) && !P1.some((x) => x[2].includes(t('print_b'))), 'printed: only the pages of the file');

  /* 7. there and back: our own Word file read again says the same */
  await page.click('#mA'); await give('#fileA', file('statement.pdf', cases.find((c) => c.name === 'statement').pdf)); const own = (await saved()).buf; await give('#fileB', file('statement.docx', own, DOCX)); st = await state(); expect(st.b === 'statement.docx', 'our own file opens'); { const x = await S(() => ({ n: document.querySelectorAll('#stageB .wd-sheet').length, w: [...document.querySelectorAll('#stageB td')].map((e) => e.innerText).join(' ') })), a = words(cases.find((c) => c.name === 'statement').text).length; expect(x.n === 3 && words(x.w).length >= a - 4, `the statement: ${x.n} pages, ${words(x.w).length} of ${a} words`); }
  expect(!out.length, 'nothing is sent anywhere: ' + out.slice(0, 3).join(' | ').slice(0, 200));
};
module.exports.seconds = 300;
Object.assign(module.exports, { byHand, printed, longPdf, words, differ, makePdf, T, TR, flow, wordFile });
