/* Outside India (EDU.abroad): the example address and rent, the paper, how people pay, and amounts in words. Not used for visitors in India.
   Nothing here says what the law of a country asks of a rent receipt. Runs after strings.js and changes the texts only in memory. */
window.RENT_WORLD = function (EDU) {
  'use strict';
  var C = EDU.region.c, CUR = EDU.region.cur, among = function (s) { return (' ' + s + ' ').indexOf(' ' + C + ' ') >= 0; };
  var ADDR = { US: 'Apt 4B, 120 Market Street, Denver, CO 80202', CA: 'Unit 4, 120 Market Street, Halifax, NS', GB: 'Flat 4, 12 Market Street, Leeds', IE: 'Apartment 4, 12 Market Street, Cork', AU: 'Unit 4, 12 Market Street, Adelaide SA', NZ: 'Unit 4, 12 Market Street, Dunedin', ZA: 'Flat 4, 12 Market Street, Durban',
    DE: 'Marktstraße 12, 10115 Berlin', AT: 'Marktgasse 12, 8010 Graz', CH: 'Marktgasse 12, 3011 Bern', FR: '12 rue du Marché, 44000 Nantes', BE: 'Marktstraat 12, 9000 Gent', NL: 'Marktstraat 12, Utrecht', ES: 'Calle Mayor 12, 2º B, 46001 Valencia', IT: 'Via Roma 12, 40121 Bologna', PT: 'Rua do Mercado 12, Porto', PL: 'ul. Rynkowa 12, Poznań',
    SE: 'Marknadsgatan 12, Uppsala', NO: 'Torggata 12, Bergen', DK: 'Torvegade 12, Aarhus', FI: 'Torikatu 12, Tampere', BR: 'Rua do Mercado, 12, Curitiba', MX: 'Calle Mercado 12, Puebla', JP: '1-2-3 Chuo, Aoba-ku, Sendai', SG: '12 Market Street, #04-02, Singapore', AE: 'Flat 4, 12 Market Street, Sharjah', NG: 'Flat 4, 12 Market Street, Ibadan', KE: 'House 4, 12 Market Street, Nakuru', PH: 'Unit 4, 12 Market Street, Cebu City' };
  /* only a number to start with, in the size of a usual rent; the visitor types their own */
  var RENT = { USD: 1500, CAD: 1800, GBP: 1100, EUR: 900, CHF: 1800, SGD: 2500, SEK: 9000, NOK: 12000, DKK: 9000, JPY: 80000, AUD: 550, NZD: 550 };
  /* the texts */
  var S = window.APP_STRINGS, T = window.APP_WORLD, addr = ADDR[C] || 'Flat 4, 12 Market Street, ' + EDU.region.n;
  Object.keys(S).forEach(function (l) {
    S[l].s_address = addr; S[l].intro = S[l].x_intro; S[l].app_title = S[l].app_title.replace(/\s*\(HRA\)/, '');
  });
  T.s_address = addr;
  T.mode_cheque = S.en.mode_cheque; T.r_cheque = S.en.r_cheque;
  if (C === 'US') Object.keys(T).forEach(function (k) { T[k] = T[k].replace(/cheque/g, 'check').replace(/Cheque/g, 'Check'); });
  var thousandths = /^(KWD|BHD|OMR|JOD|TND)$/.test(CUR), D = !EDU.region.d ? 0 : thousandths ? 3 : 2, UNIT = Math.pow(10, D);
  var nf = new Intl.NumberFormat(EDU.tag, { minimumFractionDigits: D, maximumFractionDigits: D });
  function round(n) { return Math.round((n || 0) * UNIT + 1e-6) / UNIT; }
  return {
    digits: D, round: round, weekly: among('AU NZ'), rent: RENT[CUR] || EDU.sample(15000), paper: EDU.region.p ? 'letter' : 'a4',
    /* ways to pay: a cheque is left out where hardly anybody writes one, a money order is there for North America; "bank transfer" and "cash" always */
    modes: ['bank', 'app', 'card', 'cash'].concat(among('DE AT CH NL BE LU SE NO DK FI PL CZ SK HU EE LV LT NZ JP KR CN') ? [] : ['cheque'], among('US CA') ? ['mo'] : []),
    money: function (n) { n = round(n); return (n < 0 ? '−' : '') + EDU.cur + nf.format(Math.abs(n)); },
    /* "One thousand two hundred and 50/100 US dollars"; outside North America "five hundred and fifty" */
    say: function (n) {
      var A = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), Z = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
      function low(x) { return x >= 100 ? A[Math.floor(x / 100)] + ' hundred' + (x % 100 ? AND + low(x % 100) : '') : x < 20 ? A[x] : Z[Math.floor(x / 10)] + (x % 10 ? '-' + A[x % 10] : ''); }
      var AND = among('US CA PH MX') ? ' ' : ' and ', all = Math.round(Math.abs(n) * UNIT), v = Math.floor(all / UNIT), cents = all % UNIT, one = v === 1 && !cents, out = [];
      [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].forEach(function (g) { var k = Math.floor(v / g[0]); if (k) { out.push(low(Math.min(k, 999)) + ' ' + g[1]); v %= g[0]; } });
      if (v || !out.length) out.push((out.length && v < 100 ? AND.trim() + ' ' : '').trimStart() + low(v));
      var name = CUR; try { name = new Intl.NumberFormat('en', { style: 'currency', currency: CUR, currencyDisplay: 'name', maximumFractionDigits: 0 }).format(one ? 1 : 5).replace(/^[\d\s]+/, '').replace(/nairas$/, 'naira'); } catch (e) { }
      var s = out.join(' ') + (cents ? ' and ' + String(UNIT + cents).slice(1) + '/' + UNIT : '') + ' ' + name; return s.charAt(0).toUpperCase() + s.slice(1);
    }
  };
};
