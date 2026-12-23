/* Crochet Chart & Row Counter: the rules, without the page.
   A chart is { w, h, pal: ['#rrggbb'], cells: one letter per stitch ('a' = first colour), top row first }. Rows are counted the way a person makes them: row 1 first.
   way: 'rows' = back and forth from the bottom, 'round' = always one way from the bottom, 'cross' = cross stitch, from the top. */
(function () {
  'use strict';
  const MAXW = 120, MAXH = 160, MAXC = 12, ch = (i) => String.fromCharCode(97 + i), ix = (c) => c.charCodeAt(0) - 97;
  const rowY = (p, n) => (p.way === 'cross' ? n - 1 : p.h - n);
  /* true = this row is worked from right to left */
  function toLeft(p, n) { if (p.way === 'cross') return false; const r = p.way === 'round' || n % 2 === 1; return p.left ? !r : r; }
  /* the row as a person makes it: [[colour, how many], ...] */
  function runs(p, n) { let l = [...p.cells.substr(rowY(p, n) * p.w, p.w)]; if (toLeft(p, n)) l.reverse(); const out = []; l.forEach((c) => { const k = ix(c), z = out[out.length - 1]; if (z && z[0] === k) z[1]++; else out.push([k, 1]); }); return out; }
  function counts(p) { const c = p.pal.map(() => 0); for (const x of p.cells) c[ix(x)]++; return c; }
  /* height of a stitch when its width is 1: from the sample's stitches and rows in 10 cm */
  const shape = (p) => (p.s10 > 0 && p.r10 > 0 ? Math.min(3, Math.max(1 / 3, p.s10 / p.r10)) : 1), size = (p) => (p.s10 > 0 && p.r10 > 0 ? [p.w / p.s10 * 10, p.h / p.r10 * 10] : null);
  /* rows a picture needs so that it does not look squashed */
  const rowsFor = (w, ratio, s10, r10) => Math.max(1, Math.min(MAXH, Math.round(w * ratio / shape({ s10, r10 }))));
  function blank(w, h) { return { w, h, pal: ['#f5efe0', '#c0392b', '#1f5fa8', '#2e7d4f'], cells: 'a'.repeat(w * h) }; }
  function set(p, x, y, k) { const i = y * p.w + x; if (x < 0 || y < 0 || x >= p.w || y >= p.h) return p.cells; return p.cells.slice(0, i) + ch(k) + p.cells.slice(i + 1); }
  function fill(p, x, y, k) { const c = [...p.cells], from = c[y * p.w + x], to = ch(k); if (from === to) return p.cells; const st = [[x, y]]; while (st.length) { const [a, b] = st.pop(), i = b * p.w + a; if (a < 0 || b < 0 || a >= p.w || b >= p.h || c[i] !== from) continue; c[i] = to; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return c.join(''); }

  /* ---------- photo to chart ---------- */
  function lab(r, g, b) { const f = (v) => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; }, R = f(r), G = f(g), B = f(b), h = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), X = h((.4124 * R + .3576 * G + .1805 * B) / .95047), Y = h(.2126 * R + .7152 * G + .0722 * B), Z = h((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  /* rgb: [[r,g,b], ...] one per stitch. The same photo always gives the same chart. */
  function fromPhoto(rgb, w, h, k, tidy) {
    const L = rgb.map((c) => lab(...c)), n = L.length, mean = [0, 1, 2].map((j) => L.reduce((s, c) => s + c[j], 0) / n); let far = 0, bd = -1; L.forEach((c, i) => { const d = d2(c, mean); if (d > bd) { bd = d; far = i; } });
    const cen = [L[far].slice()], near = L.map((c) => d2(c, cen[0])); while (cen.length < k) { let b = 0, bv = 0; near.forEach((d, i) => { if (d > bv) { bv = d; b = i; } }); if (bv < 9) break; cen.push(L[b].slice()); L.forEach((c, i) => { near[i] = Math.min(near[i], d2(c, L[b])); }); }
    let own = new Array(n).fill(0); for (let t = 0; t < 14; t++) { let ch2 = 0; L.forEach((c, i) => { let b = 0, bv = Infinity; cen.forEach((m, j) => { const d = d2(c, m); if (d < bv) { bv = d; b = j; } }); if (own[i] !== b) { own[i] = b; ch2++; } }); cen.forEach((m, j) => { const s = [0, 0, 0]; let q = 0; L.forEach((c, i) => { if (own[i] === j) { q++; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; } }); if (q) for (let z = 0; z < 3; z++) m[z] = s[z] / q; }); if (!ch2 && t) break; }
    if (tidy) for (let t = 0; t < 2; t++) { const was = own.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : was[y * w + x]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const me = at(x, y); if ([at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].includes(me)) continue; const c = {}; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const v = at(x + a, y + b); if ((a || b) && v >= 0) c[v] = (c[v] || 0) + (a && b ? 1 : 1.5); } const best = Object.keys(c).sort((p, q) => c[q] - c[p] || p - q)[0]; if (best !== undefined) own[y * w + x] = +best; } }
    const sum = cen.map(() => [0, 0, 0, 0]); own.forEach((j, i) => { const s = sum[j]; for (let z = 0; z < 3; z++) s[z] += rgb[i][z]; s[3]++; }); const order = sum.map((s, j) => j).filter((j) => sum[j][3]).sort((a, b) => sum[b][3] - sum[a][3] || a - b), to = {}; order.forEach((j, i) => { to[j] = i; });
    return { w, h, pal: order.map((j) => hex(sum[j].slice(0, 3).map((v) => v / sum[j][3]))), cells: own.map((j) => ch(to[j])).join('') };
  }
  /* what comes back from the device's storage is checked before it is used */
  function ok(p) { return !!p && typeof p.id === 'string' && Number.isInteger(p.cur) && p.cur >= 1 && (!p.cells || (p.w >= 1 && p.w <= MAXW && p.h >= 1 && p.h <= MAXH && Array.isArray(p.pal) && p.pal.length >= 1 && p.pal.length <= MAXC && p.pal.every((c) => /^#[0-9a-f]{6}$/.test(c)) && p.cells.length === p.w * p.h && [...p.cells].every((c) => ix(c) >= 0 && ix(c) < p.pal.length))); }
  window.CrochetEngine = { MAXW, MAXH, MAXC, ch, ix, rowY, toLeft, runs, counts, shape, size, rowsFor, blank, set, fill, fromPhoto, ok };
})();
