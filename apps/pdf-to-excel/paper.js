/* Excel to PDF, step 3: a sheet -> pages of paper.
   PAPER.make(grid, book, { paper: 'a4' | 'letter', way: 'auto' | 'up' | 'side', fit, head: [first, last] | null, lines, bench, page(node, info), stopped() }) -> Promise<{ pages, scale, land }>
   The pages are cut here and not by the browser: so the preview shows exactly what is printed, the heading comes again on every page, and no row is cut in two.
   Nothing is hidden: a text that does not fit its cell runs over the empty cells beside it, else into a second line; a column that is too narrow for its numbers gets wider (Excel prints ##### there). */
(function () {
  'use strict';
  var MM = 72 / 25.4, SIDE = 10, TOP = 10, FOOT = 14, SIZE = { a4: [210, 297], letter: [215.9, 279.4] };
  function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  function rest() { return new Promise(function (r) { setTimeout(r, 0); }); }
  var pen = null, memo = {};
  /* the width of a text in pt */
  function wide(s, font) { pen = pen || document.createElement('canvas').getContext('2d'); if (pen.font !== memo.f || memo.set !== font) { pen.font = font; memo.set = font; memo.f = pen.font; } return pen.measureText(s).width * 0.75; }

  async function make(G, B, o) {
    var cols = [], left = [], map = [], i, r, c, W = 0, S = SIZE[o.paper] || SIZE.a4, rows = [], many = G.rows.length;
    for (c = 0; c < G.cols.length; c++) if (!G.cols[c].hidden) { map[c] = cols.length; cols.push({ i: c, w: Math.max(4, G.cols[c].w) }); }
    for (r = 0; r < many; r++) if (!G.rows[r].hidden) rows.push(r);
    if (!cols.length || !rows.length) return { pages: 0, scale: 1, land: false };
    /* merged cells: every cell that is seen knows the merged one it belongs to (x0, x1: columns on the paper; y0, y1: rows that are seen) */
    var owner = {}; G.merges.forEach(function (m) {
      m.x0 = m.y0 = -1; for (var x = m.c0; x <= m.c1; x++) if (map[x] !== undefined) { if (m.x0 < 0) m.x0 = map[x]; m.x1 = map[x]; } for (var y = m.r0; y <= m.r1 && y < many; y++) if (!G.rows[y].hidden) { if (m.y0 < 0) m.y0 = y; m.y1 = y; }
      if (m.x0 >= 0 && m.y0 >= 0) for (y = m.y0; y <= m.y1; y++) for (x = m.x0; x <= m.x1; x++) owner[y + ':' + x] = m;
    });
    /* numbers need their whole width */
    rows.forEach(function (y) { G.rows[y].c.forEach(function (e, x) { if (!e || !e.s || e.t === 's' || map[x] === undefined || owner[y + ':' + map[x]]) return; var X = B.xfs[e.k] || B.xfs[0]; if (X.wrap && /\s/.test(e.s) || X.up) return; var q = cols[map[x]]; if (e.s.length * X.z * 0.75 + 6 < q.w) return; var w = wide(e.s, X.font) * 1.04 + 7; if (w > q.w) q.w = w; }); });
    cols.forEach(function (q) { left.push(W); W += q.w; });

    var land, roomW, roomH; function room(l) { return ((l ? S[1] : S[0]) - 2 * SIDE) * MM; }
    land = o.way === 'side' || o.way !== 'up' && (G.land || W > room(false) * 1.25); roomW = room(land); roomH = ((land ? S[0] : S[1]) - TOP - FOOT) * MM;
    /* a text that is cut by the cell beside it gets a wider column while there is free paper; only what is left over goes into a second line */
    var free = roomW - W, wish = []; if (free > 4) {
      rows.forEach(function (y) { var q = G.rows[y]; q.c.forEach(function (e, x) {
        var a = map[x], X, own, z, n, w; if (!e || !e.s || e.t !== 's' || a === undefined || owner[y + ':' + a]) return; X = B.xfs[e.k] || B.xfs[0]; if (X.wrap || X.up || /\n/.test(e.s)) return; own = cols[a].w; if (e.s.length * X.z * 0.6 + 4 < own) return;
        w = wide(e.s, X.font) * 1.03 + 6; if (w <= own) return; if (!X.h || X.h === 'left' || X.h === 'general') for (z = a + 1; z < cols.length && w > own; z++) { n = q.c[cols[z].i]; if (n && (n.s || n.x || B.xfs[n.k] && (B.xfs[n.k].bg || B.xfs[n.k].line)) || owner[y + ':' + z]) break; own += cols[z].w; }
        if (z === cols.length || w <= own) return; wish[a] = Math.max(wish[a] || 0, Math.min(w - own, 220));
      }); });
      wish.map(function (v, x) { return [v, x]; }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q, i, all) { var v = Math.min(q[0], free / (all.length - i)); cols[q[1]].w += v; free -= v; });
      W = 0; cols.forEach(function (q, x) { left[x] = W; W += q.w; });
    }
    /* text that runs out of the last column may use the free paper beside the table */
    var spare = 0; if (W < roomW) rows.forEach(function (y) { var q = G.rows[y], x = q.c.length - 1; while (x >= 0 && !(q.c[x] && q.c[x].s)) x--; var e = q.c[x], X; if (!e || e.t !== 's' || map[x] === undefined || owner[y + ':' + map[x]]) return; X = B.xfs[e.k] || B.xfs[0]; if (X.wrap || X.up || X.h && X.h !== 'left' && X.h !== 'general') return; spare = Math.max(spare, Math.min(roomW, left[map[x]] + wide(e.s, X.font) * 1.03 + 6) - W); });
    if (spare > 2) { cols.push({ i: G.cols.length, w: spare }); left.push(W); W += spare; }
    /* the columns of one page: all of them made smaller, or as many as fit */
    var groups = [], k = 1;
    if (o.fit || W <= roomW * 1.005) { groups.push([0, cols.length - 1]); k = Math.min(1, roomW / W); }
    else { var a = 0, sum = 0; cols.forEach(function (q, x) { if (sum + q.w > roomW && x > a) { groups.push([a, x - 1]); a = x; sum = 0; } sum += q.w; }); groups.push([a, cols.length - 1]); cols.forEach(function (q) { if (q.w > roomW) k = Math.min(k, roomW / q.w); }); }
    var cap = roomH / k, head = o.head ? rows.filter(function (y) { return y >= o.head[0] && y <= o.head[1]; }) : [], lineFrom = G.head ? G.head[0] : 0;

    /* m: the merged cell that begins here on this page, or goes on here from the page before (then without its text) */
    function cell(y, x, m, to, last) {
      var q = G.rows[y], e = m ? G.rows[m.r0].c[m.c0] : q.c[cols[x].i], X = e ? B.xfs[e.k] || B.xfs[0] : null, td = el('td', e ? 'xs' + e.k : cols[x].i >= G.cols.length ? 'px-free' : ''), span = 1, down = 1, z;
      if (m) { span = Math.min(m.x1, to) - x + 1; for (var v = y + 1; v <= Math.min(m.y1, last); v++) if (!G.rows[v].hidden) down++; var low = G.rows[m.r1] && G.rows[m.r1].c[m.c0], far = G.rows[m.r0].c[m.c1], lb = low && B.xfs[low.k].border, fb = far && B.xfs[far.k].border; if (lb && lb.bottom) td.style.borderBottom = lb.bottom; if (fb && fb.right) td.style.borderRight = fb.right; }
      if (e && e.s && (!m || y === m.y0 && x === m.x0)) {
        var h = X.h, s = e.s, al = h === 'center' || h === 'centerContinuous' || h === 'distributed' ? 'center' : h === 'right' ? 'right' : h === 'left' || h === 'fill' ? 'left' : h === 'justify' ? 'justify' : e.t === 'n' ? 'right' : e.t === 'b' || e.t === 'e' ? 'center' : '';
        if (al) td.style.textAlign = al; if (e.t === 's' && !h) td.dir = 'auto'; if (e.t === 's' && !h && G.rtl) td.style.textAlign = 'right';
        if (X.up) { var sp = el('span', 'px-up' + X.up); sp.textContent = s; td.appendChild(sp); if (e.color) sp.style.color = e.color; }
        else {
          var own = 0; for (z = x; z < x + span; z++) own += cols[z].w; if (!X.wrap) s = s.replace(/\n/g, ' ');
          var need = e.t !== 's' || s.length * X.z * 1.1 + 6 < own ? 0 : wide(s, X.font) * 1.03 + 6;
          if (need > own && !X.wrap && !m && (!al || al === 'left' || al === 'center')) while (need > own && x + span <= to) { var n = q.c[cols[x + span].i]; if (n && (n.s || n.x || B.xfs[n.k] && (B.xfs[n.k].bg || B.xfs[n.k].line)) || owner[y + ':' + (x + span)]) break; own += cols[x + span].w; span++; }
          td.className += X.wrap || need > own ? ' px-w' : ''; if (e.color) td.style.color = e.color; td.textContent = s;
        }
      }
      if (e && e.x) td.style.cssText += ';' + e.x; if (span > 1) td.colSpan = span; if (down > 1) td.rowSpan = down; td.skip = span; return td;
    }
    /* from, last: the first and the last row of this piece */
    function line(y, g, from, last) {
      var q = G.rows[y], tr = el('tr', y >= lineFrom ? 'px-l' : ''); tr.style.height = (q.h || G.dh) + 'pt';
      for (var x = g[0]; x <= g[1];) { var m = owner[y + ':' + x]; if (m && y !== Math.max(m.y0, from)) { x = m.x1 + 1; continue; } var td = cell(y, x, m, g[1], last); tr.appendChild(td); x += td.skip; }
      return tr;
    }
    function table(g) { var t = el('table', 'px-t' + (o.lines ? ' px-lines' : '')), cg = el('colgroup'), w = 0; for (var x = g[0]; x <= g[1]; x++) { var ce = el('col'); ce.style.width = cols[x].w + 'pt'; w += cols[x].w; cg.appendChild(ce); } t.appendChild(cg); t.style.width = w + 'pt'; if (G.rtl) t.dir = 'rtl'; t.wide = w; return t; }

    var total = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi], high = [], hh = 0;
      /* how high is every row? laid out once, out of sight, some at a time */
      for (i = 0; i < rows.length; i += 120) {
        if (o.stopped && o.stopped()) throw new Error('stopped');
        var t = table(g), tb = el('tbody'), z = Math.min(rows.length, i + 120), part = rows.slice(i, z); part.forEach(function (y) { tb.appendChild(line(y, g, part[0], part[part.length - 1])); }); t.appendChild(tb); o.bench.appendChild(t);
        [].forEach.call(tb.children, function (tr, j) { high[part[j]] = tr.getBoundingClientRect().height * 0.75; }); t.remove(); if (o.step) o.step(gi * rows.length + z, groups.length * rows.length); if (rows.length > 300) await rest();
      }
      head.forEach(function (y) { hh += high[y]; }); if (hh > cap * 0.4) { hh = 0; head = []; }
      /* rows that hang together in a merged cell stay together when they fit on a page */
      var at = 0, tie = {}; G.merges.forEach(function (m) { if (m.r1 > m.r0) for (var y = m.r0 + 1; y <= m.r1; y++) tie[y] = 1; });
      while (at < rows.length) {
        var start = at, again = head.length && rows[start] > head[head.length - 1] ? head : [], used = again.length ? hh : 0, end = start;
        while (end < rows.length) { if (used + high[rows[end]] > cap && end > start) break; used += high[rows[end]]; end++; if (end < rows.length && breakAt(rows[end - 1], rows[end])) break; }
        if (end < rows.length && !breakAt(rows[end - 1], rows[end])) { var b = end; while (b > start && tie[rows[b]]) b--; if (b > start && end - b < 40) end = b; }
        var page = el('div', 'px-page'), hold = el('div', 'px-hold'), T = table(g), body = el('tbody'), last = rows[end - 1], hi = 0;
        again.forEach(function (y) { body.appendChild(line(y, g, again[0], again[again.length - 1])); hi += high[y]; }); for (i = start; i < end; i++) { body.appendChild(line(rows[i], g, rows[start], last)); hi += high[rows[i]]; }
        for (i = 0; i < body.children.length; i++) body.children[i].style.height = high[i < again.length ? again[i] : rows[start + i - again.length]] + 'pt';
        /* a row higher than a page: made smaller, so that nothing is lost */
        var kk = Math.min(k, roomH / hi); T.appendChild(body); hold.appendChild(T); hold.style.transform = 'scale(' + kk + ')'; hold.style.width = T.wide + 'pt'; if (G.rtl) { hold.style.left = 'auto'; hold.style.right = SIDE + 'mm'; hold.style.transformOrigin = '100% 0'; } else hold.style.left = SIDE + 'mm'; hold.style.top = TOP + 'mm';
        page.appendChild(hold); page.style.setProperty('--w', (land ? S[1] : S[0]) + 'mm'); page.style.setProperty('--h', (land ? S[0] : S[1]) + 'mm'); page.mm = land ? S[1] : S[0]; page.land = land; total++;
        o.page(page, { n: total, name: G.name, from: rows[start], to: last }); at = end; if (total % 4 === 0) { if (o.stopped && o.stopped()) throw new Error('stopped'); await rest(); }
      }
    }
    return { pages: total, scale: k, land: land, wide: W, cols: cols.length, rows: rows.length };
    function breakAt(a, b) { for (var y = a + 1; y <= b; y++) if (G.breaks[y]) return true; return false; }
  }
  window.PAPER = { make: make, wide: wide };
})();
