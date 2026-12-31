/* Money and the maths of Split Bill (no page, no words): window.SPLIT. Also used by the page "tip calculator" (tools/build_entries.js).
   Needs EDU (country, currency). All amounts are whole hundredths (paise, cents), so that every total is right to the last one. */
(function (root) {
  'use strict';
  var EDU = root.EDU;
  var NF0 = new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: 0 });
  var NF2 = new Intl.NumberFormat(EDU.tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function rs(p) {
    p = Math.round(p || 0);
    var neg = p < 0; p = Math.abs(p);
    return (neg ? '−' : '') + EDU.cur + (p % 100 === 0 ? NF0.format(p / 100) : NF2.format(p / 100));
  }
  /* abroad: yen, won and a few others have no smaller coin, so amounts are kept and shared in whole ones there. In India and everywhere else UNIT is 1 (a paisa, a cent). */
  var UNIT = EDU.abroad && !EDU.region.d ? 100 : 1;
  function whole(p) { return Math.round(p / UNIT) * UNIT; }
  function rsNum(p) { return (Math.round(p) / 100).toFixed(UNIT > 1 && p % 100 === 0 ? 0 : 2); }        /* "1598.50" for UPI am= and CSV */
  function fmtN(v, d) { return new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: d === undefined ? 2 : d }).format(v); }
  var ZEROS = [0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0x660, 0x6F0];
  function toLatin(s) {
    return String(s == null ? '' : s).replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]/g, function (c) {
      var code = c.charCodeAt(0);
      for (var i = 0; i < ZEROS.length; i++) if (code >= ZEROS[i] && code <= ZEROS[i] + 9) return String(code - ZEROS[i]);
      return c;
    });
  }
  /* "1,250", "₹1250.5", "Rs. 1,250/-", Devanagari digits -> paise. '' -> null, junk -> NaN */
  function parseMoney(s) {
    s = toLatin(s).replace(/[\s,₹$€£¥₩₦₱₫฿₺₽₴₪৳₵₸₾]/g, '').replace(/^(rs\.?|inr)/i, '').replace(/\/[-=]$/, '').replace(/[٫]/g, '.');
    if (s === '') return null;
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return whole(Math.round(parseFloat(s) * 100));
  }
  function parseNum(s) {
    s = toLatin(s).replace(/[\s,%]/g, '').replace(/[٫]/g, '.');
    if (s === '') return null;
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return parseFloat(s);
  }

  /* Split totalP paise in proportion to weights; largest-remainder rounding so the parts always add up exactly. */
  function allocate(totalP, weights) {
    var n = weights.length, out = [], raw = [], sumW = 0, base = 0, i, w;
    for (i = 0; i < n; i++) { w = weights[i] > 0 ? +weights[i] : 0; sumW += w; out.push(0); raw.push(0); }
    totalP = Math.round(totalP || 0);
    if (!(sumW > 0) || totalP <= 0) return out;
    var u = totalP % UNIT === 0 ? UNIT : 1; totalP /= u;
    for (i = 0; i < n; i++) {
      w = weights[i] > 0 ? +weights[i] : 0;
      raw[i] = totalP * w / sumW;
      out[i] = Math.floor(raw[i] + 1e-9);
      base += out[i];
    }
    var rem = totalP - base, order = [];
    for (i = 0; i < n; i++) if (weights[i] > 0) order.push(i);
    order.sort(function (a, b) { return (raw[b] - out[b]) - (raw[a] - out[a]) || a - b; });
    for (i = 0; i < rem && order.length; i++) out[order[i % order.length]]++;
    return u > 1 ? out.map(function (x) { return x * u; }) : out;
  }
  /* Fewest transfers from net balances (paise, sum = 0): exact pairs first, then greedy largest-with-largest. */
  function settlePlan(net) {
    var debt = [], cred = [], out = [];
    Object.keys(net).forEach(function (id) {
      if (net[id] < 0) debt.push({ id: id, v: -net[id] });
      else if (net[id] > 0) cred.push({ id: id, v: net[id] });
    });
    debt.sort(function (a, b) { return b.v - a.v; }); cred.sort(function (a, b) { return b.v - a.v; });
    for (var i = 0; i < debt.length; i++) {               /* one payment clears both sides */
      for (var j = 0; j < cred.length; j++) {
        if (cred[j].v > 0 && cred[j].v === debt[i].v) { out.push({ from: debt[i].id, to: cred[j].id, amt: debt[i].v }); debt[i].v = 0; cred[j].v = 0; break; }
      }
    }
    debt = debt.filter(function (d) { return d.v > 0; }); cred = cred.filter(function (c) { return c.v > 0; });
    var a = 0, b = 0;
    while (a < debt.length && b < cred.length) {
      var amt = Math.min(debt[a].v, cred[b].v);
      out.push({ from: debt[a].id, to: cred[b].id, amt: amt });
      debt[a].v -= amt; cred[b].v -= amt;
      if (debt[a].v === 0) a++;
      if (cred[b].v === 0) b++;
    }
    return out;
  }
  /* Restaurant bill: items -> each person's subtotal; GST and service charge shared in proportion to it. */
  function itemsCalc(memberIds, items, gst, sc) {
    var sub = {}, subTotal = 0;
    memberIds.forEach(function (id) { sub[id] = 0; });
    (items || []).forEach(function (it) {
      var lineP = Math.round((it.priceP || 0) * (it.qty > 0 ? it.qty : 1));
      if (lineP <= 0) return;
      var who = (it.who || []).filter(function (id) { return memberIds.indexOf(id) >= 0; });
      if (!who.length) who = memberIds;
      var a = allocate(lineP, who.map(function () { return 1; }));
      who.forEach(function (id, i) { sub[id] += a[i]; });
      subTotal += lineP;
    });
    var gstP = whole(subTotal * (gst > 0 ? gst : 0) / 100), scP = whole(subTotal * (sc > 0 ? sc : 0) / 100);
    var order = memberIds.filter(function (id) { return sub[id] > 0; }), ws = order.map(function (id) { return sub[id]; });
    var ga = allocate(gstP, ws), sa = allocate(scP, ws), perTotal = {}, perGst = {}, perSc = {};
    order.forEach(function (id, i) { perGst[id] = ga[i]; perSc[id] = sa[i]; perTotal[id] = sub[id] + ga[i] + sa[i]; });
    return { sub: sub, subTotal: subTotal, gstP: gstP, scP: scP, totalP: subTotal + gstP + scP, perTotal: perTotal, perGst: perGst, perSc: perSc, order: order };
  }

  /* what people usually give: the buttons, and the first value of a country */
  var RC = EDU.abroad ? EDU.region.c : 'IN', US_TIP = /^(US|CA)$/.test(RC);
  var TIPS = US_TIP ? [15, 18, 20, 25] : [0, 5, 10, 15, 18, 20, 25], TIP0 = US_TIP ? 18 : /^(JP|KR|CN|TW)$/.test(RC) ? 0 : 10;
  /* bill in hundredths -> { tip, total, each }: every amount in units people can pay (yen have no cents), what each pays covers the bill, and rounded up on wish */
  function tipCalc(billP, pct, n, up) {
    var unit = EDU.region.d ? 1 : 100, tip = Math.round(billP * pct / 100 / unit) * unit, total = billP + tip, each = Math.ceil(total / n / unit - 1e-9) * unit;
    if (up && each > 0) {
      var step = 100; if (EDU.sample(20) > 10) step = 100 * Math.max(1, Math.pow(10, Math.floor(Math.log(each / 100) / Math.LN10 + 1e-9) - 1));
      each = Math.ceil(each / step - 1e-9) * step; total = each * n; tip = total - billP;
    }
    return { tip: tip, total: total, each: each };
  }
  root.SPLIT = { rs: rs, rsNum: rsNum, fmtN: fmtN, whole: whole, UNIT: UNIT, parseMoney: parseMoney, parseNum: parseNum, allocate: allocate, settlePlan: settlePlan, itemsCalc: itemsCalc, tipCalc: tipCalc, TIPS: TIPS, TIP0: TIP0, US_TIP: US_TIP };
})(typeof window === 'undefined' ? globalThis : window);
