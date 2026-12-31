/* Reads a PDF that Chrome made (page.pdf) without any library: for the checks of what a tool prints. read(buffer) → pages:
 *   { w, h (points), text: [{ s, x, x2, y, size, out }], shapes: [[x0, y0, x1, y1, kind]], words, low (where the last thing on the page ends, 0..1), full (how much of the height has something on it, 0..1), raw }
 * Measures count from the top left corner of the page, in points. out = how much of a line of writing lies outside its box or outside the paper (points), 0 = nothing. */
'use strict';
const zlib = require('zlib');
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
const box = (m, x0, y0, x1, y1) => { const X = [], Y = []; for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { X.push(m[0] * x + m[2] * y + m[4]); Y.push(m[1] * x + m[3] * y + m[5]); } return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const cross = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])], none = a => a[2] <= a[0] || a[3] <= a[1];

exports.read = buf => {
  const src = buf.toString('latin1'), obj = {}, rx = /(\d+) 0 obj\r?\n?/g; let m;
  while ((m = rx.exec(src))) { const from = rx.lastIndex, st = src.indexOf('stream', from), en = src.indexOf('endobj', from); if (en < 0) break;
    if (st > 0 && st < en) { const head = src.slice(from, st), len = +(/\/Length (\d+)\b(?! \d+ R)/.exec(head) || [])[1], at = src.indexOf('\n', st) + 1, data = Buffer.from(src.slice(at, at + len), 'latin1'); obj[m[1]] = { head, data: () => (/FlateDecode/.test(head) ? zlib.inflateSync(data) : data).toString('latin1'), size: len }; rx.lastIndex = at + len; }
    else { obj[m[1]] = { head: src.slice(from, en) }; rx.lastIndex = en; } }
  const dict = (h, key) => { const i = h.search(new RegExp('/' + key + '\\s*<<')); if (i < 0) return {}; const o = {}; let d = 0, j = h.indexOf('<<', i), k = j; for (; k < h.length; k++) { if (h.startsWith('<<', k)) { d++; k++; } else if (h.startsWith('>>', k)) { d--; k++; if (!d) break; } } h.slice(j, k).replace(/\/([\w.+-]+)\s+(\d+) 0 R/g, (a, n, r) => { o[n] = r; }); return o; };
  const fonts = {}, font = id => { if (fonts[id]) return fonts[id]; const h = obj[id].head, f = { w: {}, dw: 1000, u: {}, wide: /Type0/.test(h) }; const u = /\/ToUnicode (\d+) 0 R/.exec(h), d = /\/DescendantFonts \[(\d+) 0 R/.exec(h);
    if (u) { const c = obj[u[1]].data(), txt = x => (x.match(/.{4}/g) || []).map(y => String.fromCharCode(parseInt(y, 16))).join('');
      c.replace(/beginbfchar([\s\S]*?)endbfchar/g, (a, b) => b.replace(/<(\w+)>\s*<(\w+)>/g, (q, g, t) => { f.u[parseInt(g, 16)] = txt(t); })); c.replace(/beginbfrange([\s\S]*?)endbfrange/g, (a, b) => b.replace(/<(\w+)>\s*<(\w+)>\s*<(\w+)>/g, (q, g, e, t) => { for (let i = parseInt(g, 16), n = 0; i <= parseInt(e, 16); i++, n++) f.u[i] = txt(t.slice(0, -4)) + String.fromCharCode(parseInt(t.slice(-4), 16) + n); })); }
    const wide = (h2) => { const i = h2.indexOf('/W ['); f.dw = +((/\/DW (\d+)/.exec(h2) || [])[1] || (i < 0 ? 1000 : 0)) || 1000; if (i < 0) return; let d2 = 0, k = i + 3; for (; k < h2.length; k++) { if (h2[k] === '[') d2++; if (h2[k] === ']' && !--d2) break; }
      const tk = h2.slice(i + 4, k).match(/\[|\]|[-\d.]+/g) || []; for (let a = 0; a < tk.length;) { let g = +tk[a++]; if (tk[a] === '[') { a++; while (tk[a] !== ']') f.w[g++] = +tk[a++]; a++; } else { const e = +tk[a++], w = +tk[a++]; for (; g <= e; g++) f.w[g] = w; } } };
    if (d) wide(obj[d[1]].head); else { const fc = +(/\/FirstChar (\d+)/.exec(h) || [])[1] || 0; const w = /\/Widths \[([^\]]*)\]/.exec(h), k = /\/FontMatrix \[([-\d.e]+)/.exec(h); if (w) w[1].trim().split(/\s+/).forEach((x, i) => { f.w[fc + i] = +x * (k ? +k[1] * 1000 : 1); }); }
    return (fonts[id] = f); };
  return Object.keys(obj).map(Number).sort((a, b) => a - b).filter(id => /\/Type \/Page\b(?!s)/.test(obj[id].head)).map(id => {
    const page = obj[id], [, w, h] = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(page.head).map(Number), P = { w, h, text: [], shapes: [], raw: '' }, sheet = [0, 0, w, h];
    const run = (code, res, M0, clip0) => { const F = dict(res, 'Font'), X = dict(res, 'XObject'), stack = []; let ink = 'fill', M = M0, clip = clip0, path = null, wait = false, T = null, L = null, f = null, size = 0, tl = 0, a = [], act = '';
      const put = (x0, y0, x1, y1) => { const b = box(M, x0, y0, x1, y1); path = path ? [Math.min(path[0], b[0]), Math.min(path[1], b[1]), Math.max(path[2], b[2]), Math.max(path[3], b[3])] : b; };
      const flip = b => [b[0], h - b[3], b[2], h - b[1]];
      const paint = kind => { if (path && kind) { const b = cross(flip(path), clip); if (b[2] >= b[0] && b[3] >= b[1]) P.shapes.push([...b, kind]); } if (wait && path) clip = cross(clip, flip(path)); wait = false; path = null; };
      const tk = /<<[\s\S]*?>>|<([0-9A-Fa-f\s]*)>|\(((?:\\[\s\S]|[^\\)])*)\)|\[|\]|\/[\w.+-]+|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[A-Za-z*'"]+/g; let q;
      const show = hex => { if (!f || !T) return; const step = f.wide ? 4 : 2; let wd = 0, s = ''; for (let i = 0; i < hex.length; i += step) { const g = parseInt(hex.slice(i, i + step), 16); wd += (f.w[g] === undefined ? f.dw : f.w[g]) / 1000 * size; s += f.u[g] || ''; }
        const A = mul(T, M), b = flip(box(A, 0, -size * .2, wd, size * .75)), y = h - A[5], e = Math.max(0, clip[0] - b[0], b[2] - clip[2]), v = Math.max(0, clip[1] - b[1], b[3] - clip[3]); P.text.push({ s, x: b[0], x2: b[2], y, y0: b[1], y1: b[3], size: Math.hypot(A[2], A[3]) * size, out: Math.max(e, v) }); T = mul([1, 0, 0, 1, wd, 0], T); };
      const str = t => { if (t[0] === '<') return t.replace(/[^0-9A-Fa-f]/g, ''); return Buffer.from(t.slice(1, -1).replace(/\\([0-7]{3}|[\s\S])/g, (x, c) => (/^\d{3}$/.test(c) ? String.fromCharCode(parseInt(c, 8)) : { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[c] || c)), 'latin1').toString('hex'); };
      while ((q = tk.exec(code))) { const t = q[0]; if (!/^[A-Za-z*'"]/.test(t)) { a.push(t); continue; } const n = a.map(Number); act = (a.find(z => z[0] === '/') || '').slice(1); a = [];
        switch (t) {
          case 'q': stack.push([M, clip, ink]); break; case 'Q': [M, clip, ink] = stack.pop() || [M, clip, ink]; break; case 'rg': case 'g': ink = n.every(v => v === 1) ? 'white' : 'fill'; break; case 'cm': M = mul(n, M); break;
          case 're': put(n[0], n[1], n[0] + n[2], n[1] + n[3]); break; case 'm': case 'l': put(n[0], n[1], n[0], n[1]); break; case 'c': put(n[0], n[1], n[0], n[1]); put(n[2], n[3], n[2], n[3]); put(n[4], n[5], n[4], n[5]); break; case 'v': case 'y': put(n[0], n[1], n[0], n[1]); put(n[2], n[3], n[2], n[3]); break;
          case 'W': case 'W*': wait = true; break; case 'n': paint(''); break; case 'S': case 's': paint('line'); break; case 'f': case 'F': case 'f*': case 'B': case 'B*': case 'b': case 'b*': paint(ink); break;
          case 'BT': T = L = [1, 0, 0, 1, 0, 0]; break; case 'ET': T = null; break; case 'Tm': T = L = n; break; case 'Td': T = L = mul([1, 0, 0, 1, n[0], n[1]], L); break; case 'Tf': f = F[act] ? font(F[act]) : null; size = n[n.length - 1]; break;
          case 'Tj': show(str(q.input.slice(0, q.index).match(/(<[0-9A-Fa-f\s]*>|\((?:\\[\s\S]|[^\\)])*\))\s*$/)[1])); break;
          case 'TJ': { const all = q.input.slice(0, q.index), i = all.lastIndexOf('['); (all.slice(i).match(/<[0-9A-Fa-f\s]*>|[-\d.]+/g) || []).forEach(z => { if (z[0] === '<') show(str(z)); else if (T) T = mul([1, 0, 0, 1, -z / 1000 * size, 0], T); }); break; }
          case 'Do': { const x = X[act] && obj[X[act]]; if (!x) break; if (/\/Subtype \/Image/.test(x.head)) { path = null; put(0, 0, 1, 1); paint('image'); } else { const mt = /\/Matrix \[([^\]]*)\]/.exec(x.head); run(x.data(), x.head, mt ? mul(mt[1].trim().split(/\s+/).map(Number), M) : M, clip); } break; }
        }
      }
    };
    const code = ((/\/Contents (\[[^\]]*\]|\d+ 0 R)/.exec(page.head) || [])[1] || '').match(/\d+(?= 0 R)/g) || [];
    P.raw = code.map(c => obj[c].data()).join('\n'); run(P.raw, page.head, [1, 0, 0, 1, 0, 0], sheet);
    let was = null; P.words = P.text.map(x => { const gap = was && (Math.abs(x.y - was.y) > was.size * .6 || x.x - was.x2 > x.size * .22 || was.x - x.x2 > x.size * .22); was = x; return (gap ? ' ' : '') + x.s; }).join(''); const ends = P.text.filter(x => x.s.trim()).map(x => [x.y0, x.y1]).concat(P.shapes.filter(s => s[4] === 'image' || s[4] !== 'white' && s[3] - s[1] < h * .9 && s[2] - s[0] < w * .97 && s[3] - s[1] + s[2] - s[0] > 1).map(s => [s[1], s[3]])); P.low = ends.length ? Math.max(...ends.map(e => e[1])) / h : 0;
    P.full = 0; let to = -1e9; ends.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { a = Math.max(a - h * .015, to); b += h * .015; if (b > a) { P.full += (b - a) / h; to = b; } }); P.marks = P.text.filter(x => x.s.trim()).length + P.shapes.length;
    return P;
  });
};
