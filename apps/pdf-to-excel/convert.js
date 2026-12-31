/* PDF to Excel: runs the steps one after the other.
   CONVERT.pages(pdf, bytes, { from, to, onPage, stopped, needKruti }) -> { pages, ctx }
   CONVERT.grade(pages, ctx, tables) -> { level: 'good' | 'scan' | 'letters' | 'empty' | 'none', why: [[key, number]] }
   CONVERT.how(tables, home) -> { dot, askDot, num, mdy, askDay, day }    what the whole PDF says about 1.000,00 and 01/02/2027; ask...: it does not say it
   CONVERT.typed(table, how) -> { head: [[text]], sp, cols: [{ name, kind, vals, sum, ... }], n, rtl, total }   the table with numbers and dates */
(function () {
  'use strict';
  function rest() { return new Promise(function (r) { setTimeout(r, 0); }); }

  async function pages(pdf, bytes, o) {
    var raw = null, ctx = { fonts: {}, kruti: o.kruti || null, raw: function () { if (raw === null) { try { raw = bytes ? window.RAW.open(bytes) : false; } catch (e) { raw = false; } } return raw || null; } }, out = [];
    try { var by = String(((await pdf.getMetadata()).info || {}).Producer); ctx.word = /Microsoft.*(Word|Excel|PowerPoint|Publisher|Office|365)/i.test(by); ctx.told = /Skia|LibreOffice/i.test(by); } catch (e) { }
    for (var n = o.from; n <= o.to; n++) {
      if (o.stopped && o.stopped()) throw new Error('stopped');
      var pg = await pdf.getPage(n), r = await window.PDFREAD.page(pg, ctx), turn = 0;
      /* a page that lies on its side */
      if (r.turned.length > 20 && r.turned.length > 3 * r.glyphs.length) {
        var c = { a: 0, b: 0, c: 0 }; r.turned.forEach(function (g) { if (Math.abs(g.ang - Math.PI / 2) < 0.1) c.a++; else if (Math.abs(g.ang + Math.PI / 2) < 0.1) c.b++; else if (Math.abs(g.ang) > 3) c.c++; });
        turn = c.a > 0.7 * r.turned.length ? 270 : c.b > 0.7 * r.turned.length ? 90 : c.c > 0.7 * r.turned.length ? 180 : 0;
        if (turn) r = await window.PDFREAD.page(pg, ctx, turn);
      }
      if (r.legacy.kruti && !ctx.kruti && o.needKruti) ctx.kruti = await o.needKruti();
      var L = window.LINES.page(r, ctx); L.no = n; L.turn = turn; r = null; pg.cleanup(); out.push(L);
      if (o.onPage) o.onPage(n - o.from + 1, o.to - o.from + 1);
      if (n % 2 || o.to - o.from < 6) await rest();
    }
    return { pages: out, ctx: ctx };
  }

  function grade(P, ctx, tables) {
    var n = P.length, chars = 0, bad = 0, scans = 0, empty = 0, old = 0, ocr = 0, marks = ctx.noMarks || 0, why = [];
    P.forEach(function (p) {
      chars += p.n; bad += p.bad; if (p.ocr) ocr++; old += p.legacy.old || 0; if (p.legacy.kruti && !ctx.kruti) old += p.legacy.kruti;
      if (p.n < 12 && p.images) scans++; else if (p.n < 1) empty++;
    });
    if (chars < 5 * Math.max(1, n - empty) && scans >= Math.max(1, (n - empty) * 0.5)) return { level: 'scan', why: [] };
    if (chars < 3) return { level: scans ? 'scan' : 'empty', why: [] };
    if ((bad + old) / Math.max(1, chars) > 0.25) return { level: 'letters', why: old > bad ? [['why_old', 0]] : [] };
    if (bad) why.push(['why_bad', bad]);
    if (old) why.push(['why_old', 0]);
    if (marks) why.push(['why_marks', 0]);
    if (scans) why.push(['why_scan', scans]);
    /* Excel prints a column that did not fit on pages of its own: such a page is no table, but it must be said */
    var used = new Set(), lone = 0; tables.forEach(function (T) { T.parts.forEach(function (q) { used.add(q.page); }); });
    if (tables.length) P.forEach(function (p, i) { var l = used.has(i) || !p.lines ? [] : p.lines.filter(function (q) { return !q.edge; }); if (l.length > 3 && l.filter(function (q) { return q.ph.length === 1 && /[adn]/.test(window.VALUES.kind(window.LINES.join(q.ph[0].w))); }).length >= 0.7 * l.length) lone++; });
    if (lone) why.push(['why_lone', lone]);
    if (ocr) why.push(['why_ocr', ocr]);
    if (P.some(function (p) { return p.legacy.kruti; }) && ctx.kruti) why.push(['why_kruti', 0]);
    return { level: tables.length ? 'good' : 'none', why: why };
  }

  /* o: { dot, mdy } what is usual in the reader's country: it decides where the PDF itself does not say it, and then the person is asked */
  function how(tables, o) {
    o = o || {}; var all = [], home = o.dot || '.'; tables.forEach(function (T) { T.rows.forEach(function (r) { r.c.forEach(function (s) { if (s && /[0-9\u0660-\u06F9\u0966-\u0D6F]/.test(s) && s.length < 40) all.push(s); }); }); });
    var s = window.VALUES.style(all), w = window.VALUES.order(all);
    /* 1,234 in a country that writes 1,234.50 is a thousand; 1.234 can be both */
    return { dot: s.dot || home, askDot: !s.dot && !!(s.first && s.first[home]), num: s.first && s.first[home] || '', mdy: w.mdy === null ? !!o.mdy : w.mdy, askDay: w.open > 0 && !w.sure, day: w.first };
  }

  var TOTAL = /^\W*(sub ?-?|grand |net |page |overall )?(total|totals|sum)\b|\btotals?\W*$|^(carried|brought) (forward|over)|^\W*(\u0915\u0941\u0932|\u092F\u094B\u0917|\u091C\u094B\u0921\u093C|\u090F\u0915\u0942\u0923|\u0915\u0941\u0932 \u092F\u094B\u0917|\u0AB8\u0AB0\u0AB5\u0ABE\u0AB3\u0ACB|\u0A95\u0AC1\u0AB2|\u09AE\u09CB\u099F|\u0A15\u0A41\u0A32|\u0B2E\u0B4B\u0B1F|\u0BAE\u0BCA\u0BA4\u0BCD\u0BA4\u0BAE\u0BCD|\u0C2E\u0C4A\u0C24\u0C4D\u0C24\u0C02|\u0C92\u0C9F\u0CCD\u0C9F\u0CC1|\u0D06\u0D15\u0D46|\u06A9\u0644|\u0645\u06CC\u0632\u0627\u0646|\u062C\u0645\u0639|summe|gesamt|total g\u00E9n\u00E9ral|totale|somme|suma|totaal)(?=[\s:.\-]|$)/i;
  var RUNNING = /^\W*%|%\W*$|\bhsn\b|\bsac\b|\broll\b|\bcode\b|\byear\b|balance|\bbal\b|closing|saldo|\u092C\u0948\u0932\u0947\u0902\u0938|\u0936\u0947\u0937|\u092C\u093E\u0915\u0940|rate\b|price|\u0926\u0930\b|\u092D\u093E\u0935|m\.?r\.?p/i;
  function typed(T, h) {
    var H = T.rows.slice(0, T.head), B = T.rows.slice(T.head), n = (T.rows[0] || { c: [] }).c.length, cols = [], map = [], totals = B.map(function (r) { var a = r.c.filter(Boolean); return r.c.some(function (s, i) { return s && i < Math.max(2, n - 1) && TOTAL.test(s) && s.length < 40; }) && a.length > 1; });
    for (var c = 0; c < n; c++) {
      var name = H.map(function (r) { return r.c[c]; }).filter(Boolean).join(' '), V = window.VALUES.column(B.map(function (r) { return r.c[c]; }), { dot: h.dot, mdy: h.mdy, code: window.VALUES.codeName(name) }); map.push(cols.length);
      var col = { name: name, kind: V.kind, vals: V.vals, dec: V.dec || 0, brackets: V.brackets, long: V.long, from: c };
      if (V.sum !== undefined && !RUNNING.test(name)) {
        /* the sum without the rows that are sums themselves; the last of them is what the PDF says, but only when no other number comes after it */
        var k = Math.pow(10, V.dec), s = 0, m = 0, told = null, sub = 0; V.vals.forEach(function (v, i) { if (!v || v.t !== 'n') return; if (totals[i]) { told = v.v; sub++; } else { s += Math.round(v.v * k); m++; told = null; } });
        if (m) { col.sum = s / k; col.told = told; col.same = told !== null && Math.abs(told - col.sum) < 0.5 / k; }
      }
      cols.push(col);
      if (V.side) cols.push({ name: '', side: 1, kind: 's', vals: V.side.map(function (s) { return s ? { t: 's', s: s } : null; }), from: c });
    }
    var head = H.map(function (r) { var o = cols.map(function () { return ''; }), sp = {}; r.c.forEach(function (s, i) { o[map[i]] = s; if (r.sp[i]) { var e = i + r.sp[i]; sp[map[i]] = (e < n ? map[e] : cols.length) - map[i]; } }); return { c: o, sp: sp }; });
    if (head.length) cols.forEach(function (q, i) { if (q.side) head[head.length - 1].c[i] = q.name = 'Dr / Cr'; });
    return { head: head, cols: cols, n: B.length, rows: B, rtl: !!T.rtl, totals: totals };
  }

  window.CONVERT = { pages: pages, grade: grade, how: how, typed: typed };
})();
