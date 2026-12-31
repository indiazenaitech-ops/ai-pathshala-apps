/* The maths of EMI, SIP, FD, RD and PPF (no page, no words): window.FINCALC. Also used by the page "SIP calculator" (tools/build_entries.js). */
(function (root) {
  'use strict';
  var F = {};
  /* EMI = P r (1+r)^n / ((1+r)^n - 1); r = monthly rate (fraction), n = months. 0 % -> P / n */
  F.emi = function (P, r, n) {
    if (n <= 0) return P;
    if (Math.abs(r) < 1e-12) return P / n;
    var f = Math.pow(1 + r, n);
    return P * r * f / (f - 1);
  };
  /* present value of n monthly payments */
  F.pv = function (pmt, i, n) { return Math.abs(i) < 1e-12 ? pmt * n : pmt * (1 - Math.pow(1 + i, -n)) / i; };
  /* months needed to clear bal with this EMI (Infinity if the EMI does not even cover the interest) */
  F.nper = function (bal, r, emi) {
    if (bal <= 0.005) return 0;
    if (!(emi > 0)) return Infinity;
    if (Math.abs(r) < 1e-12) return Math.max(1, Math.ceil(bal / emi - 1e-6));
    var x = 1 - bal * r / emi;
    if (x <= 1e-12) return Infinity;
    return Math.max(1, Math.ceil(-Math.log(x) / Math.log(1 + r) - 1e-6));
  };
  /* monthly rate i with pv = pmt * (1 - (1+i)^-n) / i  (IRR of a level loan) */
  F.rateFor = function (pv, pmt, n) {
    if (!(pv > 0) || !(pmt > 0) || !(n > 0)) return NaN;
    if (pmt * n <= pv * (1 + 1e-12)) return 0;
    var lo = 0, hi = 0.05;
    while (F.pv(pmt, hi, n) > pv && hi < 1e6) hi *= 2;
    for (var k = 0; k < 200; k++) {
      var mid = (lo + hi) / 2;
      if (F.pv(pmt, mid, n) > pv) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  /* Loan schedule. o = { P, rate (% a year), n (months),
       pp: [{ amt, at (month no.), freq: once|yearly|monthly }], ppMode: tenure|emi, charge (% of prepayment),
       rc: [{ at (month no.), rate }], rcMode: tenure (keep EMI) | emi (keep tenure) } */
  F.loan = function (o) {
    var rate = o.rate, r = rate / 1200, bal = o.P, emi = F.emi(o.P, r, o.n), emi0 = emi;
    var pp = (o.pp || []).filter(function (p) { return p.amt > 0 && p.at >= 1; });
    var rc = (o.rc || []).filter(function (c) { return c.at >= 1 && c.rate >= 0; }).sort(function (a, b) { return a.at - b.at; });
    var rows = [], totI = 0, totPP = 0, totC = 0, totPay = 0, warnLow = false, capped = null, m, k;
    for (m = 1; bal > 0.005 && m <= 1200; m++) {
      var changed = false;
      for (k = 0; k < rc.length; k++) {
        if (rc[k].at !== m || rc[k].rate === rate) continue;
        var left = F.nper(bal, r, emi);                       /* months left at the old rate */
        if (!isFinite(left)) left = Math.max(1, o.n - m + 1);
        rate = rc[k].rate; r = rate / 1200; changed = true;
        if (o.rcMode === 'emi') emi = F.emi(bal, r, left);
        else {
          /* keep EMI: if it no longer covers the interest (or the loan would run past 100 years), raise it */
          var nNew = F.nper(bal, r, emi);
          if (!isFinite(nNew) || m - 1 + nNew > 1200) { emi = F.emi(bal, r, left); warnLow = true; }
        }
      }
      var interest = bal * r, pay = emi, prin = pay - interest;
      if (prin >= bal - 0.005) { prin = bal; pay = bal + interest; }   /* final (smaller) EMI */
      bal -= prin;
      var extra = 0;
      for (k = 0; k < pp.length; k++) {
        var p = pp[k];
        if (m === p.at || (m > p.at && (p.freq === 'monthly' || (p.freq === 'yearly' && (m - p.at) % 12 === 0)))) extra += p.amt;
      }
      var charge = 0;
      if (extra > 0 && bal > 0.005) {
        if (extra > bal + 0.005) { capped = { m: m, need: bal, asked: extra }; extra = bal; }
        var leftB = F.nper(bal, r, emi);
        bal -= extra;
        charge = extra * (o.charge || 0) / 100;
        if (o.ppMode === 'emi' && bal > 0.005 && isFinite(leftB)) emi = F.emi(bal, r, Math.max(1, leftB));
      } else extra = 0;
      if (bal < 0.005) bal = 0;
      totI += interest; totPP += extra; totC += charge; totPay += pay;
      rows.push({ m: m, rate: rate, emi: pay, prin: prin, int: interest, pp: extra, charge: charge, bal: bal, ev: changed || extra > 0 });
    }
    var last = rows[rows.length - 1] || { emi: 0 };
    return {
      emi0: emi0, emiEnd: emi, rows: rows, months: rows.length, totInt: totI, totPP: totPP, totCharge: totC,
      totPay: totPay, lastPay: last.emi, warnLow: warnLow, capped: capped, unpaid: bal > 0.005
    };
  };

  /* Flat rate: interest on the full amount for the whole tenure. flatYear = % a year. */
  F.flat = function (P, flatYear, n) {
    var interest = P * flatYear / 100 * n / 12, emi = (P + interest) / n, i = F.rateFor(P, emi, n);
    return { emi: emi, interest: interest, real: i * 1200, reducingEmi: F.emi(P, flatYear / 1200, n) };
  };

  /* "No-cost EMI": EMIs add up to the price; the bank's interest is given as an upfront discount. */
  F.noCost = function (o) {
    var emi = o.price / o.n, loan = F.pv(emi, o.rate / 1200, o.n), hidden = Math.max(0, o.price - loan);
    var gst = hidden * 0.18, feeG = o.fee * 1.18, extra = gst + feeG + o.cash;
    return { emi: emi, loan: loan, hidden: hidden, gst: gst, feeG: feeG, extra: extra, pct: extra / o.price * 100 };
  };

  /* SIP at the start of every month (annuity due), growth = rate / 12 each month; step-up once a year.
     One-time (lumpsum) amount grows once a year: L (1 + rate)^years. */
  F.sip = function (o) {
    var i = o.ret / 1200, a = o.ret / 100, val = 0, inv = 0, sip = o.amt, rows = [];
    for (var y = 1; y <= o.yrs; y++) {
      var invY = 0;
      for (var m = 0; m < 12; m++) { val = (val + sip) * (1 + i); invY += sip; }
      inv += invY;
      var lumpV = (o.lump || 0) * Math.pow(1 + a, y), total = val + lumpV, invested = inv + (o.lump || 0);
      rows.push({ y: y, sip: sip, invY: invY, invested: invested, value: total, gain: total - invested, real: total / Math.pow(1 + (o.inf || 0) / 100, y) });
      sip = sip * (1 + (o.step || 0) / 100);
    }
    var last = rows[rows.length - 1] || { invested: 0, value: 0, gain: 0, real: 0 };
    return { rows: rows, invested: last.invested, value: last.value, gain: last.gain, real: last.real };
  };
  /* monthly SIP needed to reach goalFuture */
  F.sipNeeded = function (goalFuture, o) {
    var unit = F.sip({ amt: 1, step: o.step, ret: o.ret, yrs: o.yrs, lump: 0, inf: 0 }).value;
    var lumpFV = (o.lump || 0) * Math.pow(1 + o.ret / 100, o.yrs);
    return Math.max(0, (goalFuture - lumpFV) / unit);
  };

  /* FD value after `months` (cumulative): quarterly compounding for whole quarters, simple interest for the
     months left over; under 6 months banks pay simple interest. */
  F.fdValue = function (P, rate, months) {
    var a = rate / 100;
    if (months < 6) return P * (1 + a * months / 12);
    var q = Math.floor(months / 3), rem = months % 3;
    return P * Math.pow(1 + a / 4, q) * (1 + a * rem / 12);
  };
  F.fd = function (o) {          /* { P, rate, months, payout: cum|month|quarter } */
    var a = o.rate / 100, rows = [], y, mm, prev = 0, tot = 0;
    var monthly = o.P * (a / 4) / (1 + (1 + a / 12) + Math.pow(1 + a / 12, 2));   /* discounted monthly payout */
    var quarterly = o.P * a / 4;
    function paidBy(months) {      /* interest paid out by month `months` (payout modes) */
      if (o.payout === 'month') return monthly * months;
      var q = Math.floor(months / 3), extra = months === o.months ? o.P * a * (months % 3) / 12 : 0;
      return quarterly * q + extra;
    }
    for (y = 1; (y - 1) * 12 < o.months; y++) {
      mm = Math.min(y * 12, o.months);
      var cumInt = o.payout === 'cum' ? F.fdValue(o.P, o.rate, mm) - o.P : paidBy(mm);
      rows.push({ y: y, months: mm, intY: cumInt - prev, cumInt: cumInt, value: o.payout === 'cum' ? o.P + cumInt : o.P });
      prev = cumInt; tot = cumInt;
    }
    var maturity = o.payout === 'cum' ? o.P + tot : o.P;
    var yieldPct = o.payout === 'cum' && o.months > 0 ? (Math.pow((o.P + tot) / o.P, 12 / o.months) - 1) * 100 : NaN;
    return { rows: rows, maturity: maturity, interest: tot, monthly: monthly, quarterly: quarterly, yieldPct: yieldPct };
  };
  /* RD: each monthly deposit compounds quarterly for the time it stays (fractional quarters). */
  F.rdValueAt = function (R, rate, t) {
    var g = Math.pow(1 + rate / 400, 1 / 3), s = 0, f = 1;
    for (var k = 1; k <= t; k++) { f *= g; s += R * f; }
    return s;
  };
  F.rd = function (o) {          /* { R, rate, months } */
    var rows = [];
    for (var y = 1; (y - 1) * 12 < o.months; y++) {
      var mm = Math.min(y * 12, o.months), v = F.rdValueAt(o.R, o.rate, mm);
      rows.push({ y: y, months: mm, depY: o.R * (mm - (y - 1) * 12), dep: o.R * mm, cumInt: v - o.R * mm, value: v });
    }
    var maturity = F.rdValueAt(o.R, o.rate, o.months);
    return { rows: rows, maturity: maturity, deposited: o.R * o.months, interest: maturity - o.R * o.months };
  };
  /* PPF: yearly compounding; interest on the lowest balance between the 5th and month end, credited on 31 March. */
  F.ppf = function (o) {         /* { D, rate, monthly, ext (extra years), extDep } */
    var a = o.rate / 100, bal = 0, rows = [], dep = Math.min(Math.max(0, o.D), 150000), totD = 0, totI = 0, years = 15 + (o.ext || 0);
    for (var y = 1; y <= years; y++) {
      var d = (y <= 15 || o.extDep) ? dep : 0, yi = 0;
      if (o.monthly) { for (var m = 0; m < 12; m++) { bal += d / 12; yi += bal * a / 12; } }
      else { bal += d; yi = bal * a; }
      bal += yi; totD += d; totI += yi;
      rows.push({ y: y, dep: d, int: yi, cumDep: totD, cumInt: totI, bal: bal });
    }
    return { rows: rows, deposited: totD, interest: totI, maturity: bal, years: years };
  };
  root.FINCALC = F;
})(typeof window === 'undefined' ? globalThis : window);
