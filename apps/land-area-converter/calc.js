/* Land Area Converter: pure maths (no DOM). window.LAC
   Base unit everywhere: square feet. Unit values come from data.js (window.LAND_DATA). */
window.LAC = (function () {
  'use strict';
  var D = window.LAND_DATA;
  var STD_BY = {}, ST_BY = {};
  D.STD.forEach(function (u) { STD_BY[u.id] = u; });
  D.STATES.forEach(function (s) { ST_BY[s.id] = s; });
  var MAX = 1e15;

  function state(id) { return ST_BY[id] || ST_BY.other; }
  function customUnit(st) { return st.main || st.custom || 'bigha'; }

  /* digits typed on Indian keyboards (०-९, ০-৯, ٠-٩ …) → 0-9 */
  function latinDigits(s) {
    return String(s).replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, function (ch) {
      var c = ch.charCodeAt(0);
      if (c >= 0x660 && c <= 0x669) return String(c - 0x660);
      if (c >= 0x6F0 && c <= 0x6F9) return String(c - 0x6F0);
      return String((c & 0xF) - 6);
    }).replace(/٫/g, '.').replace(/٬/g, ',');
  }

  /* "1,200" "2.5" "1/2" "2 1/2" "१२००" → { ok, v } or { ok:false, err: 'empty'|'num'|'neg'|'big' } */
  function parseNum(s) {
    s = latinDigits(s == null ? '' : s).replace(/,/g, '').replace(/\s+/g, ' ').trim();
    if (!s) return { ok: false, err: 'empty' };
    var v = null, m;
    if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) v = Number(s);
    else if ((m = /^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s))) {
      if (+m[4] === 0) return { ok: false, err: 'num' };
      v = (m[2] ? +m[2] : 0) + (+m[3]) / (+m[4]);
      if (m[1] === '-') v = -v;
    }
    if (v === null || !isFinite(v)) return { ok: false, err: isFinite(v) || v === null ? 'num' : 'big' };
    if (v < 0) return { ok: false, err: 'neg' };
    if (v > MAX) return { ok: false, err: 'big' };
    return { ok: true, v: v === 0 ? 0 : v };
  }

  /* a side length in the chosen unit; feet also accept 30'6", 30' 6, 30ft 6in, "30 6" (feet inches) */
  function parseLen(s, lu) {
    var raw = latinDigits(s == null ? '' : s).trim();
    if (lu === 'ft') {
      var x = raw.replace(/[’′‘`´]/g, "'").replace(/[”″“]|''/g, '"').replace(/,/g, '').replace(/\s+/g, ' ').toLowerCase();
      var N = '(\\d+(?:\\.\\d+)?|\\.\\d+)';
      var m = new RegExp('^' + N + "\\s*(?:'|ft|feet|foot)\\s*(?:" + N + '\\s*(?:"|in|inch|inches)?)?$').exec(x) ||
              new RegExp('^' + N + ' ' + N + '\\s*(?:"|in|inch|inches)?$').exec(x);
      if (m) { var f = +m[1], i = m[2] ? +m[2] : 0; return check(f + i / 12, { f: f, i: i }); }
      m = new RegExp('^' + N + '\\s*(?:"|in|inch|inches)$').exec(x);
      if (m) return check(+m[1] / 12, { f: 0, i: +m[1] });
      x = x.replace(/\s*(ft|feet|foot|')$/, '');
      return check(parseNum(x), null);
    }
    return check(parseNum(raw.replace(/\s*(m|metre|meter|metres|meters|yd|yard|yards|gaj)$/i, '')), null);
    function check(r, fi) {
      if (typeof r === 'number') r = r > MAX ? { ok: false, err: 'big' } : { ok: true, v: r };
      if (!r.ok) return r;
      if (!(r.v > 0)) return { ok: false, err: 'zero' };
      r.fi = fi && fi.i ? fi : null;
      return r;
    }
  }

  /* all rows for a state.  opts = { pick: variantId|'custom'|'none', custom: { v, u } } */
  function customSqft(c) {
    if (!c) return null;
    var p = parseNum(c.v);
    if (!p.ok || !(p.v > 0)) return null;
    return p.v * ({ sqft: 1, sqyd: 9, sqm: 1 / D.SQM }[c.u] || 1);
  }
  function units(stateId, opts) {
    var st = state(stateId); opts = opts || {};
    var cu = customUnit(st);
    var own = opts.pick === 'custom' ? customSqft(opts.custom) : null;
    var variant = null;
    if (st.main) variant = (st.variants || []).filter(function (v) { return v.id === opts.pick; })[0] || st.variants[0];
    var rows = [], by = {};
    function add(r) { rows.push(r); by[r.id] = r; }
    st.units.forEach(function (u) {
      var r = { id: u.id, grp: 'local', varies: !!u.varies };
      if (u.main) {
        r.kind = 'main';
        if (own) { r.f = own; r.own = true; r.varies = false; } else { r.f = variant.f; r.variant = variant.id; r.varies = !!variant.varies; }
      } else if (u.of) {
        var p = by[u.of[0]];
        r.kind = 'part'; r.of = u.of; r.f = p.f / u.of[1]; r.own = !!p.own; r.varies = !!p.varies;
      } else {
        r.kind = 'fixed'; r.f = u.f;
        if (own && u.id === cu) { r.f = own; r.own = true; r.varies = false; }
      }
      add(r);
    });
    if (own && !by[cu]) add({ id: cu, f: own, grp: 'local', kind: 'fixed', own: true });
    st.pri.forEach(function (id) { if (!by[id]) add({ id: id, f: STD_BY[id].f, grp: 'local', kind: 'std' }); });
    D.STD.forEach(function (u) { if (!by[u.id]) add({ id: u.id, f: u.f, grp: 'std', kind: 'std' }); });
    return { st: st, rows: rows, by: by, cu: cu, own: own, variant: variant, ownBad: opts.pick === 'custom' && !own };
  }

  /* Heron's formula; invalid when the two shorter sides do not add up to more than the longest */
  function heron(a, b, c) {
    var s3 = [a, b, c].sort(function (x, y) { return x - y; });
    if (!(s3[0] > 0) || s3[0] + s3[1] <= s3[2] * (1 + 1e-12)) return { ok: false, x: s3[0], y: s3[1], z: s3[2] };
    var s = (a + b + c) / 2, p = s * (s - a) * (s - b) * (s - c);
    return { ok: true, s: s, p: Math.max(p, 0), area: Math.sqrt(Math.max(p, 0)) };
  }

  /* third corner of a triangle with base P0→P1 (length d01), |P0P2| = d02, |P1P2| = d12, on the side `sign` */
  function apex(P0, P1, d02, d12, sign) {
    var dx = P1[0] - P0[0], dy = P1[1] - P0[1], d = Math.sqrt(dx * dx + dy * dy);
    var x = (d * d + d02 * d02 - d12 * d12) / (2 * d), h = Math.sqrt(Math.max(d02 * d02 - x * x, 0));
    var ux = dx / d, uy = dy / d;
    return [P0[0] + ux * x - uy * h * sign, P0[1] + uy * x + ux * h * sign];
  }

  /* write an area in a chain of local units: [['bigha',1],['biswa',12],…] or null */
  function compound(sq, chain, by) {
    var list = (chain || []).filter(function (id) { return by[id]; });
    if (list.length < 2 || !(sq > 0) || sq > 1e13) return null;
    var rem = sq, out = [];
    for (var i = 0; i < list.length; i++) {
      var f = by[list[i]].f;
      if (i < list.length - 1) { var n = Math.floor(rem / f + 1e-9); rem = Math.max(0, rem - n * f); out.push([list[i], n]); }
      else out.push([list[i], Math.round(rem / f * 100) / 100]);
    }
    var nz = out.filter(function (p) { return p[1] > 0; });
    return nz.length ? nz : null;
  }

  return { MAX: MAX, STD_BY: STD_BY, ST_BY: ST_BY, state: state, customUnit: customUnit, latinDigits: latinDigits,
    parseNum: parseNum, parseLen: parseLen, units: units, heron: heron, apex: apex, compound: compound };
})();
