/* Tailor Measurement Book: which measurements each garment needs, dates, balances and the check of saved data. No page code here. */
(function () {
  'use strict';
  const top = ['len', 'sho', 'chest', 'waist'], leg = ['len', 'waist', 'hip'];
  const FIELDS = {
    blouse: [...top, 'sl', 'sr', 'arm', 'fn', 'bn'], kurti: [...top, 'hip', 'sl', 'sr', 'arm', 'fn', 'bn'], salwar: [...leg, 'thigh', 'knee', 'bot', 'rise'],
    shirt: [...top, 'sl', 'sr', 'arm', 'neck'], pant: [...leg, 'thigh', 'knee', 'bot', 'rise'], kurta: [...top, 'hip', 'sl', 'sr', 'arm', 'neck'],
    frock: [...top, 'sl', 'sr', 'arm', 'fn', 'bn'], lehenga: [...leg, 'bot'], coat: [...top, 'hip', 'sl', 'sr', 'arm', 'neck']
  };
  const KINDS = Object.keys(FIELDS), STATES = ['new', 'ready', 'given'];
  const str = (s, n) => (typeof s === 'string' || typeof s === 'number' ? String(s).trim().slice(0, n) : '');
  const day = (s) => (/^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) ? s : ''), num = (v) => { const n = Math.round(Number(v)); return n > 0 && n <= 1e8 ? n : 0; };
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const gap = (s, now) => Math.round((Date.parse(s) - Date.parse(iso(now || new Date()))) / 864e5);
  const phone = (s) => { if (typeof window !== 'undefined' && window.EDU && EDU.abroad) return EDU.phoneAbroad(s); const n = String(s).replace(/\D/g, '').replace(/^0+/, ''); return n.length === 10 ? '91' + n : n.length > 10 && n.length <= 15 ? n : ''; };
  /* saved or restored data can be anything: keep only what this app understands; null = not a book at all */
  function clean(x) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.people) || !Array.isArray(x.orders)) return null;
    const people = [], seen = new Set();
    x.people.forEach((p) => { if (!p || typeof p !== 'object') return; const id = str(p.id, 40), name = str(p.name, 60); if (!id || !name || seen.has(id)) return; seen.add(id);
      const m = {}; KINDS.forEach((g) => { const a = p.m && p.m[g]; if (!a || typeof a !== 'object') return; const o = {}; FIELDS[g].forEach((k) => { const v = str(a[k], 10); if (v) o[k] = v; }); const n = str(a.more, 300); if (n) o.more = n; if (Object.keys(o).length) m[g] = o; });
      people.push({ id, name, tel: str(p.tel, 20), unit: p.unit === 'cm' ? 'cm' : 'in', m }); });
    const used = new Set(), orders = [];
    x.orders.forEach((o) => { if (!o || typeof o !== 'object') return; const id = str(o.id, 40); if (!id || used.has(id) || !seen.has(o.who) || !KINDS.includes(o.g) || !day(o.due)) return; used.add(id); const price = num(o.price);
      orders.push({ id, who: o.who, g: o.g, n: Math.min(999, num(o.n)) || 1, due: o.due, price, paid: Math.min(price, num(o.paid)), st: STATES.includes(o.st) ? o.st : 'new' }); });
    return { people, orders };
  }
  const sorted = (list) => list.slice().sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0)), owed = (list) => list.reduce((s, o) => s + o.price - o.paid, 0);
  window.TAILOR = { FIELDS, KINDS, STATES, iso, gap, phone, clean, sorted, owed };
})();
