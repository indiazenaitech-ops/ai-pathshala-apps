/* GST calculator outside India: what the tax is called and which rates there are, only for countries whose own official
   page was opened on 31 Dec 2026 (the address stands in src and is shown with the date). Everywhere else the visitor
   types the name and the rate. To add a country: open its tax office's page, copy the rates, write address and date. */
window.GST_WORLD = (function () {
  var READ = '2026-12-31', T = {};
  function add(c, name, rates, src) { T[c] = { name: name, rates: rates.split(' '), src: src, read: READ }; }
  add('GB', 'VAT', '20 5 0', 'gov.uk/vat-rates');
  add('AU', 'GST', '10', 'business.gov.au');
  add('NZ', 'GST', '15', 'ird.govt.nz/gst');
  add('CA', 'GST/HST', '5 13 14 15', 'canada.ca');
  add('SG', 'GST', '9', 'iras.gov.sg');
  add('ZA', 'VAT', '15', 'sars.gov.za');
  add('CH', 'VAT', '8.1 2.6 3.8', 'estv.admin.ch');
  add('NO', 'VAT', '25 15 12', 'skatteetaten.no');
  add('AE', 'VAT', '5', 'u.ae');
  add('JP', 'Consumption tax', '10 8', 'nta.go.jp');
  /* two where the EU table was behind their own pages: 4.9 % on basic food since July 2026, 13 % on accommodation since 2025 */
  add('AT', 'VAT', '20 10 13 4.9', 'usp.gv.at');
  add('EE', 'VAT', '24 9 13', 'emta.ee');
  /* standard rate first, then the reduced and the super-reduced ones, as the table there lists them (its last check: 13 Jul 2026) */
  'BE:21 6 12|BG:20 9|CY:19 5 9 3|CZ:21 12 0|DE:19 7|DK:25 0|GR:24 6 13 17 4|ES:21 10 4|FI:25.5 10 13.5|FR:20 5.5 10 2.1|HR:25 5 13|HU:27 5 18|IE:23 9 13.5|IT:22 5 10 4|LT:21 5 12|LU:17 8 3|LV:21 5 12|MT:18 5 7|NL:21 9|PL:23 5 8|PT:23 6 13|RO:21 11|SE:25 6 12|SI:22 5 9.5|SK:23 5 19'
    .split('|').forEach(function (x) { var p = x.split(':'); add(p[0], 'VAT', p[1], 'europa.eu/youreurope'); });
  /* no single rate in the country (usa.gov/state-taxes: states and municipalities charge different percentages) */
  T.US = { name: 'Sales tax', rates: [] };
  return {
    of: function (c) { return T[c] || { name: 'Tax', rates: [], ask: ['VAT', 'GST', 'Sales tax'] }; },
    example: '10',                                                              // where we know no rate: a round number, and the page says that it is only an example
    decimals: function (r) { return /^(KWD|BHD|OMR|JOD|TND)$/.test(r.cur) ? 3 : r.d ? 2 : 0; }
  };
})();
