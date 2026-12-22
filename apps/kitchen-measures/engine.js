/* Kitchen cups to grams: weights, amounts, recipe sizes and oven heat. No page code here.
   Weight of 1 ml in grams. Dry things: the ingredient weight chart of King Arthur Baking (a US cup is 236.6 ml); liquids and fats: their density. */
(function () {
  'use strict';
  const D = { maida: 0.507, atta: 0.478, besan: 0.359, suji: 0.689, rice_flour: 0.6, corn: 0.473, sugar: 0.837, psugar: 0.478, brown: 0.9, butter: 0.955, ghee: 0.91, oil: 0.92, milk: 1.03, curd: 1.03, cream: 1, water: 1, honey: 1.42, cocoa: 0.355, choc: 0.719, raisins: 0.63, dcoco: 0.359, rice: 0.837, oats: 0.376, mpowder: 0.423, salt: 1.217, bp: 0.81, soda: 1.2, yeast: 0.63 };
  const ING = Object.keys(D), CUPS = [200, 240, 250], KATORI = 150, UNITS = ['cup', 'kat', 'tbsp', 'tsp', 'g', 'kg', 'ml', 'l'];
  /* "1", "1.5", "1,5", "1/2", "1 1/2", "1½" → number; anything else → null */
  function parse(s) {
    s = String(s).trim().replace(/[¼½¾⅓⅔⅛]/g, (c) => ' ' + { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8' }[c]).trim().replace(',', '.');
    let m = /^(?:(\d{1,5})\s+)?(\d{1,3})\/(\d{1,3})$/.exec(s), n = null; if (m) { if (+m[3]) n = (+m[1] || 0) + m[2] / m[3]; } else if (/^(\d{1,6}(\.\d*)?|\.\d+)$/.test(s)) n = +s;
    return n > 0 && n <= 100000 ? n : null;
  }
  const size = (u, cup) => ({ cup, kat: KATORI, tbsp: 15, tsp: 5, ml: 1, l: 1000 }[u]);
  /* any amount → { ml, g } */
  function weigh(ing, n, u, cup) { const d = D[ing]; if (u === 'g' || u === 'kg') { const g = n * (u === 'kg' ? 1000 : 1); return { g, ml: g / d }; } const ml = n * size(u, cup); return { ml, g: ml * d }; }
  /* a number as a cook says it: 1.52 → "1 1/2" */
  function nice(n) {
    if (n >= 10) return String(Math.round(n)); const w = Math.floor(n + 1e-9), r = n - w, F = [[0, ''], [1 / 8, '1/8'], [1 / 4, '1/4'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [3 / 4, '3/4'], [1, '']]; let b = F[0]; F.forEach((f) => { if (Math.abs(f[0] - r) < Math.abs(b[0] - r)) b = f; });
    const whole = w + (b[0] === 1 ? 1 : 0); return b[1] ? (whole ? whole + ' ' : '') + b[1] : String(whole);
  }
  const grams = (g) => (g < 10 ? Math.round(g * 10) / 10 : Math.round(g));
  /* the spoon or cup that suits an amount best */
  function spoon(ml, cup) { return ml >= cup / 4 * 0.95 ? ['cup', ml / cup] : ml >= 14 ? ['tbsp', ml / 15] : ['tsp', ml / 5]; }
  const c2f = (c) => c * 9 / 5 + 32, f2c = (f) => (f - 32) * 5 / 9;
  /* oven heat: celsius from any scale, then every scale; gas marks 1 to 9 go up by 25 °F from 275 °F */
  function oven(n, u) { const c = u === 'f' ? f2c(n) : u === 'gas' ? (n >= 1 && n <= 9 ? f2c(250 + 25 * n) : NaN) : n; if (!(c >= 89 && c <= 290)) return null; const five = (x) => Math.round(x / 5) * 5, m = Math.round((c2f(c) - 250) / 25); return { c: u === 'c' ? n : five(c), f: u === 'f' ? n : five(c2f(c)), gas: m >= 1 && m <= 9 ? m : 0, fan: five(c - 20), level: c < 155 ? 'low' : c < 195 ? 'mod' : c < 225 ? 'hot' : 'vhot' }; }
  window.KITCHEN = { D, ING, CUPS, KATORI, UNITS, parse, weigh, nice, grams, spoon, oven };
})();
