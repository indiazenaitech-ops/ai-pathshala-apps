/* Files for the apps that need no screen (vapps.js), made on the device from what was said and put into its downloads: text, table (CSV), contacts, calendar, Word, sound.
   Each maker gives [ending, Blob]. Check: node tools/tests/_vapps.check.mjs */
const enc = new TextEncoder(), BOM = '\ufeff';        /* the mark at the start tells Windows and Excel that these are Indian letters */
export const txt = (title, lines) => ['txt', new Blob([BOM + [title, '', ...lines].join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' })];
const cell = c => { let s = String(c); if (typeof c !== 'number' && /^[=+\-@]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const csv = rows => ['csv', new Blob([BOM + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' })];

/* contacts and calendar: lines of at most 75 bytes, the rest goes on in the next line after a space */
const wrap = line => { let out = '', n = 0; for (const c of line) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; }, safe = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
export const vcf = list => ['vcf', new Blob([list.map(p => ['BEGIN:VCARD', 'VERSION:3.0', 'N:;' + safe(p.t) + ';;;', 'FN:' + safe(p.t), 'TEL;TYPE=CELL:' + p.n, 'END:VCARD'].map(wrap).join('\r\n')).join('\r\n') + '\r\n'], { type: 'text/vcard;charset=utf-8' })];
/* list: [{ t: what, at: '20270105T170000' (the clock on the wall, wherever the person is), id }]; it rings a quarter of an hour before and at the time */
export const ics = (list, now = new Date()) => { const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), bell = (w, t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + safe(t), 'TRIGGER:' + w, 'END:VALARM'];
  return ['ics', new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AI Pathshala//Talk only//EN', 'CALSCALE:GREGORIAN', ...list.flatMap(e => ['BEGIN:VEVENT', 'UID:' + e.id + '@apnipathshala.ai', 'DTSTAMP:' + stamp, 'DTSTART:' + e.at, 'DURATION:PT15M', 'SUMMARY:' + safe(e.t), ...bell('-PT15M', e.t), ...bell('PT0M', e.t), 'END:VEVENT']), 'END:VCALENDAR'].map(wrap).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' })]; };

/* a Word file is a zip of a few small texts; stored as they are, not pressed together */
const CRC = Array.from({ length: 256 }, (x, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const parts = [], dir = []; let at = 0; const le = (...f) => { const b = new Uint8Array(f.reduce((n, [s]) => n + s, 0)), v = new DataView(b.buffer); let i = 0; for (const [s, x] of f) { if (s === 2) v.setUint16(i, x, true); else v.setUint32(i, x, true); i += s; } return b; };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), both = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5c21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    dir.push(le([4, 0x02014b50], [2, 20], ...both, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n); const h = le([4, 0x04034b50], ...both); parts.push(h, n, d); at += h.length + n.length + d.length;
  }
  const size = dir.reduce((n, x) => n + x.length, 0); return new Blob([...parts, ...dir, le([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* blocks: [{ lines: ['...'], bold }], each a paragraph */
export function docx(title, blocks, lang) {
  const rtl = lang === 'ur', font = { en: 'Calibri', ur: 'Arial' }[lang] || 'Nirmala UI', code = lang === 'ur' ? 'ur-PK' : lang + '-IN', head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', OX = 'http://schemas.openxmlformats.org/';
  const run = (t, bold) => '<w:r>' + (bold || rtl ? '<w:rPr>' + (bold ? '<w:b/><w:bCs/>' : '') + (rtl ? '<w:rtl/>' : '') + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + X(t) + '</w:t></w:r>';
  const body = blocks.map(b => '<w:p>' + (rtl ? '<w:pPr><w:bidi/></w:pPr>' : '') + b.lines.map(t => run(t, b.bold)).join('<w:r><w:br/></w:r>') + '</w:p>').join('');
  return ['docx', zip([
    ['[Content_Types].xml', head + '<Types xmlns="' + OX + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels', head + '<Relationships xmlns="' + OX + 'package/2006/relationships"><Relationship Id="rId1" Type="' + OX + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="' + OX + 'package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', head + '<Relationships xmlns="' + OX + 'package/2006/relationships"><Relationship Id="rId1" Type="' + OX + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/styles.xml', head + `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-IN" w:bidi="${code}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="200" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`],
    ['word/document.xml', head + `<w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>${rtl ? '<w:bidi/>' : ''}</w:sectPr></w:body></w:document>`],
    ['docProps/core.xml', head + '<cp:coreProperties xmlns:cp="' + OX + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + X(title) + '</dc:title></cp:coreProperties>']])];
}

/* into the downloads. The name is said aloud afterwards, so it is made of plain words */
export function save(name, [end, blob]) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob), file = name.replace(/[\\/:*?"<>|\u0000-\u001f\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); a.href = u; a.download = file + '.' + end; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 120000); return file;
}
