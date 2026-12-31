/* Time Calculator (apps/time-calculator): the page. The sums are in engine.js (window.TCX). Nothing leaves this device. */
(function () {
  'use strict';
  const X = window.TCX, store = EDU.store('time-calculator'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  X.HOME.comma = !!(EDU.abroad && EDU.region.k);        /* a country that writes 7,75 */
  EDU.init({ slug: 'time-calculator', title: 'app_title' });
  const MAX = 200, VIEWS = ['v_add', 'v_two', 'v_conv'], JOBS = ['j_long', 'j_end', 'j_start'], T_LEN = 40, N_LEN = 60;

  /* ---- what is remembered, cleaned when it is read ---- */
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), str = (v, d, n) => (typeof v === 'string' ? v.slice(0, n || T_LEN) : d), pick = (v, list, d) => (list.includes(v) ? v : d);
  const o = obj(store.get('s', null)), blank = () => ({ minus: false, t: '', n: '' }), fresh = () => [{ minus: false, t: '1:45', n: '' }, { minus: false, t: '2:30', n: '' }, blank()];
  const isList = Array.isArray(o.lines) && o.lines.length > 0, oa = obj(o.a), ob = obj(o.b), oc = obj(o.conv);
  const S = { mode: pick(o.mode, ['h', 'm'], 'h'), lines: isList ? o.lines.slice(0, MAX).map(obj).map((l) => ({ minus: l.minus === true, t: str(l.t, ''), n: str(l.n, '', N_LEN) })) : fresh(), ex: isList ? o.ex === true : true,
    op: pick(o.op, ['x', 'd'], 'x'), by: str(o.by, '', 12), work: pick(o.work, [true, false], null), view: pick(o.view, VIEWS, 'v_add'), job: pick(o.job, JOBS, 'j_long'), h24: pick(o.h24, [true, false], null),
    a: { t: str(oa.t, '9:00', 14), p: pick(oa.p, [0, 1], 0) }, b: { t: str(ob.t, '5:30', 14), p: pick(ob.p, [0, 1], 1) }, dur: str(o.dur, '1:45'), brk: str(o.brk, ''), same: pick(o.same, [0, 24], null), conv: { v: str(oc.v, '7:45'), from: pick(oc.from, ['t', 'd', 'm'], 't') } };
  const keep = () => store.set('s', S);
  /* the clock people have at home, until they choose the other one */
  const home24 = () => { try { return new Intl.DateTimeFormat(EDU.abroad ? EDU.tag : 'en-IN', { hour: 'numeric' }).resolvedOptions().hour12 === false; } catch (e) { return false; } };
  const is24 = () => (S.h24 === null ? H24 : S.h24), H24 = home24(); if (!ob.t && is24()) S.b.t = '17:30';

  /* ---- how times and numbers are written ---- */
  const iso = (x) => '\u2066' + x + '\u2069', num = (v, d) => EDU.fmt(v, { maximumFractionDigits: d === undefined ? 4 : d });
  const some = (n, u) => t(u + (n === 1 ? '1' : 'n'), { n: num(n, 3) });        /* 1 hour, 2 hours */
  const words = (v) => { const p = X.split(v), l = [p.h && some(p.h, 'h'), p.m && some(p.m, 'm'), p.s && some(p.s, 's')].filter(Boolean); return (p.minus ? '\u2212' : '') + (l.join(' ') || some(0, S.mode === 'm' ? 's' : 'm')); };
  const about = (v, u, d) => { const x = Math.abs(v / X[u]), k = 10 ** (d === undefined ? 4 : d); return Math.abs(Math.round(x * k) / k - x) > 1e-9; };        /* is something rounded off? */
  const dec = (v, u) => (about(v, u) ? '\u2248 ' : '') + num(v / X[u]).replace('-', '\u2212');
  const hm = (v) => X.show(v, 'h'), ampm = (v, h24) => X.face(v, h24) + (h24 ? '' : X.day(v).ms >= X.DAY / 2 ? ' PM' : ' AM');
  const press = (box, v) => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  const choices = (box, list, on) => box.replaceChildren(...list.map(([v, text]) => el('button', { type: 'button', 'data-v': String(v), text, onclick: () => on(v) })));
  const say = (e, msg) => { e.hidden = !msg; if (e.textContent !== msg) e.textContent = msg; };
  const facts = (box, rows) => box.replaceChildren(...rows.map(([k, v, cls]) => el('div', {}, el('dt', { text: k }), el('dd', { class: 'no-i18n' + (cls || ' num'), text: v }))));
  const big = (e, s) => { e.textContent = s; e.className = 'tc-val no-i18n' + (s.length > 17 ? ' long' : s.length > 10 ? ' mid' : ''); };

  /* ---- a working is a list of steps: ['s', sentence] ['m', maths] ['e', the result] ['t', { rows, sum, signs, s, h }] ---- */
  function step([k, a]) {
    if (k === 's') return el('p', { class: 'tc-say', text: a }); if (k !== 't') return el('p', { class: 'tc-m no-i18n' + (k === 'e' ? ' end' : ''), text: a });
    const units = ['h', 'm', 's'].filter((u) => u === 'm' || a[u]), cell = (r, u) => el('td', { text: num(u === 's' ? r.s / X.SEC : r[u], 3) }), row = (r, i, cls) => el('tr', { class: cls || '' }, el('td', { text: a.signs && !cls ? a.signs[i] : '' }), ...units.map((u) => cell(r, u)));
    return el('div', { class: 'scroll-x' + (a.rows.length > 12 ? ' tc-long' : ''), tabindex: '0', role: 'group', 'aria-label': t('show_w') }, el('table', { class: 'tc-tab no-i18n' }, el('thead', {}, el('tr', {}, el('td'), ...units.map((u) => el('th', { scope: 'col', text: t({ h: 'hrs', m: 'mins', s: 'secs' }[u]) })))), el('tbody', {}, ...a.rows.map((r, i) => row(r, i)), row(a.sum, 0, 'sum'))));
  }
  const show = (box, W) => box.replaceChildren(...W.map(step));
  const unitsOf = (rows, mode) => ({ h: mode === 'h' || rows.some((r) => r.h), s: mode === 'm' || rows.some((r) => r.s) });
  /* adding in columns, with the carrying of 60 */
  function add(W, list, mode, first) {
    const A = X.adding(list), all = [...A.rows, A.raw, A.out]; W.push(['s', first || t('w_cols')], ['t', { rows: A.rows, sum: A.raw, ...unitsOf(all, mode) }]);
    A.carry.forEach((c) => { const n = c.u === 's' ? c.n / X.SEC : c.n, left = c.u === 's' ? c.left / X.SEC : c.left, up = c.u === 's' ? 'm' : 'h'; W.push(['s', t('w_carry', { a: some(n, c.u), b: some(c.up, up) + (left ? ' ' + some(left, c.u) : ''), c: iso(num(left, 3)), d: iso(num(c.up)) })]); });
    return list.reduce((a, b) => a + b, 0);
  }
  /* taking away in columns, with the borrowing of 60; a is not smaller than b */
  function take(W, a, b, mode) {
    const T = X.taking(a, b); W.push(['s', t('w_col2')]);
    T.borrow.forEach((r) => { if (r.u === '0') W.push(['s', t('w_b0')]); else { const k = r.u === 's' ? X.SEC : 1, n = (v) => num(v / k, 3); W.push(['s', t(r.u === 's' ? 'w_bm' : 'w_bh', { a: some(r.a / k, r.u), b: some(r.b / k, r.u), c: iso(n(r.a) + ' + 60 = ' + n(r.c)) })]); } });
    W.push(['t', { rows: [T.mid, T.b], signs: ['', '\u2212'], sum: T.out, ...unitsOf([T.a, T.b, T.out], mode) }]); return a - b;
  }

  /* ---- the list ---- */
  let before = null, last = null, gone = 0;
  const L = { total: 0, used: [], left: 0 }, rowsOf = () => [...$('a-list').children], timeOf = (r) => r.querySelector('.tc-t');
  /* beside the example times stand Monday, Tuesday, ... in grey: they show what the name box is for */
  const weekday = (i) => { try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))); } catch (e) { return t('name'); } };
  function list(focus) {
    $('a-list').classList.toggle('tc-ex', S.ex); last = null;
    $('a-list').replaceChildren(...S.lines.map((l, i) => {
      const n = i + 1, sign = el('button', { type: 'button', class: 'tc-sign tc-ctl no-i18n', 'aria-label': t('sub_n', { n }), onclick: () => { mine(); l.minus = !l.minus; edited(); } });
      const time = el('input', { class: 'tc-box tc-t no-i18n', type: 'text', dir: 'ltr', inputmode: 'decimal', enterkeyhint: 'next', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: String(T_LEN), 'aria-label': t('time_n', { n }), 'aria-describedby': 'r' + i }); time.value = l.t;
      const name = el('input', { class: 'tc-n no-i18n', type: 'text', dir: 'auto', enterkeyhint: 'next', autocomplete: 'off', maxlength: String(N_LEN), placeholder: S.ex && l.t ? weekday(i) : t('name'), 'aria-label': t('name_n', { n }) }); name.value = l.n;
      const del = el('button', { type: 'button', class: 'tc-x tc-ctl', 'aria-label': t('del_n', { n }), text: '\u2715', onclick: () => remove(i) });
      time.oninput = () => { real(i, true); let v = time.value; const g = /^\s*([-\u2212\u2013+])\s*(?=\S)/.exec(v); if (g) { l.minus = g[1] !== '+'; v = v.slice(g[0].length); time.value = v; } l.t = v; edited(); };
      name.oninput = () => { real(i, false); l.n = name.value; edited(); };
      time.onfocus = () => { last = time; if (S.ex) time.select(); }; time.onpaste = (e) => pasted(e, i);
      time.onkeydown = name.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(i); } };
      return el('div', { class: 'tc-line', role: 'listitem' }, sign, time, name, del, el('div', { class: 'tc-read' }, el('span', { class: 'tc-is', id: 'r' + i }), el('span', { class: 'tc-guess' }), el('span', { class: 'tc-run no-i18n' })));
    }));
    sum(); if (focus !== undefined) { const f = rowsOf()[Math.min(focus, S.lines.length - 1)]; if (f) timeOf(f).focus(); }
  }
  /* the first list is only an example: as soon as somebody types, the other example times go away */
  function mine() { S.ex = false; $('a-list').classList.remove('tc-ex'); rowsOf().forEach((r) => { r.querySelector('.tc-n').placeholder = t('name'); }); }
  function real(i, own) { if (!S.ex) return; mine(); rowsOf().forEach((r, k) => { if (k === i && own) return; S.lines[k].t = ''; timeOf(r).value = ''; }); }
  function edited() { before = null; $('a-gone').hidden = true; keep(); sum(); }
  function next(i) { if (i + 1 < S.lines.length) { const f = timeOf(rowsOf()[i + 1]); f.focus(); f.select(); } else if (S.lines[i].t.trim() && S.lines.length < MAX) more(); else document.activeElement.blur(); }
  function more() { if (S.lines.length >= MAX) return note(t('many', { n: MAX })); S.lines.push(blank()); keep(); list(S.lines.length - 1); }
  /* a short message above the total, with Undo when something can be brought back */
  function note(msg, undo) { clearTimeout(gone); $('a-gone-t').textContent = msg; $('a-undo').hidden = !undo; $('a-gone').hidden = false; before = undo || null; gone = setTimeout(() => { $('a-gone').hidden = true; before = null; }, 15000); }
  const copyOf = () => ({ lines: S.lines.map((l) => ({ ...l })), ex: S.ex, mode: S.mode });
  function remove(i) { const old = copyOf(), was = S.lines[i]; if (S.lines.length === 1) S.lines = [blank()]; else S.lines.splice(i, 1); S.ex = false; keep(); list(); if (was.t.trim() || was.n.trim()) note(t('gone'), old); const b = rowsOf()[Math.min(i, S.lines.length - 1)]; b.querySelector('.tc-x').focus(); }
  $('a-undo').onclick = () => { if (before) { Object.assign(S, before); before = null; keep(); modes(); list(); } $('a-gone').hidden = true; $('a-add').focus(); };
  $('a-add').onclick = more;
  $('a-clear').onclick = () => { const old = copyOf(), some = S.lines.some((l) => l.t.trim() || l.n.trim()); S.lines = [blank(), blank(), blank()]; S.ex = false; keep(); list(0); if (some) note(t('empty'), old); };

  /* a whole column goes into the list: from line `at` on, or at the end */
  function put(got, at) {
    const old = copyOf(), have = S.ex ? [] : S.lines, used = (l) => l.t.trim() || l.n.trim(); let k = S.ex || at === undefined ? have.length : at; if (at === undefined) while (k > 0 && !used(have[k - 1])) k--;
    const head = have.slice(0, k), tail = have.slice(k), items = got.items.map((x) => ({ ...x })); if (tail[0] && !tail[0].t.trim()) { const h = tail.shift(); if (h.n.trim() && !items[0].n) items[0].n = h.n; } while (tail.length && !used(tail[tail.length - 1])) tail.pop();
    const all = [...head, ...items, ...tail], full = all.length > MAX; S.lines = all.slice(0, MAX); while (S.lines.length < 3) S.lines.push(blank()); S.ex = false; keep(); list();
    note([t('p_got', { n: items.length - Math.max(0, all.length - MAX) }), got.skipped ? t('p_skip', { n: got.skipped }) : '', full ? t('many', { n: MAX }) : ''].filter(Boolean).join(' \u00b7 '), old); return Math.min(k + items.length, MAX) - 1;
  }
  function pasted(e, i) {
    let s = ''; try { s = (e.clipboardData || window.clipboardData).getData('text') || ''; } catch (x) { return; } const many = /[\r\n\t]/.test(s.trim()), got = X.column(s, S.mode);
    if (got.items.length > 1 || (got.items.length === 1 && (many || got.items[0].n))) { e.preventDefault(); const at = put(got, i), r = rowsOf()[at]; if (r) timeOf(r).focus(); } else if (many) { e.preventDefault(); note(t('p_none')); }
  }
  const panel = (on) => { $('a-paste').hidden = !on; $('s-add').classList.toggle('tc-pasting', on); $('a-pbtn').setAttribute('aria-expanded', String(on)); if (on) { $('p-in').focus(); EDU.pane && EDU.pane.reveal && EDU.pane.reveal($('a-paste')); } else { $('p-in').value = ''; say($('p-msg'), ''); } };
  $('a-pbtn').onclick = () => panel($('a-paste').hidden); $('p-close').onclick = () => { panel(false); $('a-pbtn').focus(); }; $('p-in').oninput = () => say($('p-msg'), '');
  $('p-add').onclick = () => { const got = X.column($('p-in').value, S.mode); if (!got.items.length) { say($('p-msg'), t('p_none')); $('p-in').focus(); return; } put(got); panel(false); $('a-add').focus(); };

  function modes() { choices($('a-mode'), [['h', words(X.HOUR + 45 * X.MIN)], ['m', words(X.MIN + 45 * X.SEC)]], (v) => { S.mode = v; keep(); press($('a-mode'), v); sum(); }); press($('a-mode'), S.mode); }
  const key = (b, k) => { b.focus(); if (b.value.length < b.maxLength) { b.setRangeText(k, b.selectionStart, b.selectionEnd, 'end'); b.dispatchEvent(new Event('input')); } };
  document.querySelectorAll('.tc-colon').forEach((c) => { c.onpointerdown = (e) => e.preventDefault(); c.onclick = () => key(c.previousElementSibling, ':'); });
  $('a-keys').append(...[':', 'h', 'min', 's'].map((k) => el('button', { type: 'button', text: k, onpointerdown: (e) => e.preventDefault(), onclick: () => key(last && last.isConnected ? last : timeOf(rowsOf().find((r) => !timeOf(r).value.trim()) || rowsOf()[0]), k === ':' ? k : k + ' ') })));

  /* what else may have been meant: buttons that write it into the box */
  const offers = (r, use) => (r.guess || []).slice(0, 2).map((g) => el('button', { type: 'button', class: 'tc-ctl no-i18n', 'aria-label': t('guess', { m: g }), onclick: () => use(g) }, el('b', { text: g })));
  /* read every line and add up; the boxes themselves are never written to here */
  function sum() {
    const rows = rowsOf(); let total = 0, used = [], left = 0;
    S.lines.forEach((l, i) => {
      const r = X.read(l.t, S.mode), row = rows[i], [is, guess, run] = row.querySelector('.tc-read').children, sign = row.querySelector('.tc-sign'), time = timeOf(row); row.querySelector('.tc-read').classList.toggle('none', !!r.empty); sign.textContent = l.minus ? '\u2212' : '+'; sign.setAttribute('aria-pressed', String(l.minus));
      if (r.bad) { left++; time.setAttribute('aria-invalid', 'true'); } else time.removeAttribute('aria-invalid');
      is.className = 'tc-is' + (r.bad ? ' bad' : ''); is.textContent = r.empty ? '' : r.bad ? t(r.bad === 'long' ? 'e_long' : 'e_text') : (/^(dec|int)$/.test(r.kind) ? iso(X.plain(l.t).slice(0, 14)) + ' = ' : '') + words(r.ms);
      guess.replaceChildren(...offers(r, (g) => { l.t = g; time.value = g; mine(); edited(); time.focus(); }));
      if (!r.empty && !r.bad) { total += l.minus ? -r.ms : r.ms; used.push({ ms: r.ms, minus: l.minus, n: l.n.trim(), i }); }
      run.replaceChildren(); if (!r.empty && !r.bad && used.length > 1) run.append(el('span', { class: 'sr', text: t('so_far') + ' ' }), '= ' + X.show(total, S.mode));
    });
    Object.assign(L, { total: total || 0, used, left }); total = L.total;
    big($('a-val'), X.show(total, S.mode)); $('a-words').textContent = words(total); say($('a-left'), left ? t('e_left', { n: left }) : ''); $('a-below').hidden = total >= 0;
    const f = [['h:mm:ss', X.full(total)], [t('dech'), dec(total, 'HOUR')], [t('mins'), dec(total, 'MIN')], [t('secs'), num(total / X.SEC).replace('-', '\u2212')]];
    if (Math.abs(total) >= X.DAY) { const d = Math.floor(Math.abs(total) / X.DAY), rest = Math.abs(total) % X.DAY; f.push([t('indays'), (total < 0 ? '\u2212' : '') + some(d, 'd') + (rest ? ' ' + words(rest) : ''), ' ']); }
    if (used.length > 1 && !used.some((x) => x.minus)) { const a = X.near(total / used.length, S.mode); f.push([t('avg', { n: used.length }), (a.about ? '\u2248 ' : '') + X.show(a.ms, S.mode)]); }
    facts($('a-facts'), f); by(); $('a-print').disabled = $('a-csv').disabled = $('a-copy').disabled = !used.length; if ($('a-work').open) show($('a-steps'), listWork());
  }
  function by() {
    press($('a-op'), S.op); const s = S.by.trim(), n = s ? X.number(s) : null, bad = !!s && (!n || !(n.v > 0)), out = $('a-by-out'), msg = $('a-by-say'); $('a-by').setAttribute('aria-invalid', String(bad)); out.textContent = ''; if (!s) return say(msg, ''); if (bad) return say(msg, t('e_num'));
    const v = S.op === 'x' ? L.total * n.v : L.total / n.v; if (!(Math.abs(v) < 9e15)) return say(msg, t('e_long')); const r = X.near(v, S.mode); out.textContent = (r.about ? '\u2248 ' : '= ') + X.show(r.ms, S.mode); say(msg, words(r.ms));
  }
  $('a-op').querySelectorAll('button').forEach((b) => { b.onclick = () => { S.op = b.dataset.v; keep(); by(); }; }); $('a-by').oninput = () => { S.by = $('a-by').value; keep(); by(); };
  /* + times, then - times, then one minus the other */
  function listWork() {
    const W = [], u = L.used, P = u.filter((x) => !x.minus).map((x) => x.ms), M = u.filter((x) => x.minus).map((x) => x.ms), sum = (l) => l.reduce((a, b) => a + b, 0), p = sum(P), m = sum(M), odd = u.some((x) => x.ms % X.MIN), f = (v) => (odd && S.mode === 'h' ? X.full(v) : X.show(v, S.mode)); if (!u.length) return W;
    if (!M.length) { if (P.length > 1) add(W, P, S.mode); }
    else { if (P.length > 1) { add(W, P, S.mode, t('w_plus')); W.push(['m', '= ' + f(p)]); } if (M.length > 1) { add(W, M, S.mode, t('w_minus')); W.push(['m', '= ' + f(m)]); }
      if (P.length) { if (m > p || u.length > 2) W.push(['s', t(m > p ? 'w_swap' : 'w_diff')]); W.push(['m', f(Math.max(p, m)) + ' \u2212 ' + f(Math.min(p, m))]); take(W, Math.max(p, m), Math.min(p, m), S.mode); } }
    W.push(['e', t('total') + ' = ' + iso(f(p - m || 0))]); return W;
  }

  /* ---- copy, print, CSV ---- */
  const lineText = (x) => (x.minus ? '\u2212 ' : '') + X.show(x.ms, S.mode);
  $('a-copy').onclick = () => EDU.copy([...L.used.map((x) => (x.n || t('time_n', { n: x.i + 1 })) + ': ' + iso(lineText(x))), t('total') + ': ' + iso(X.show(L.total, S.mode)) + ' (' + words(L.total) + ')', t('dech') + ': ' + iso(dec(L.total, 'HOUR')), t('mins') + ': ' + iso(dec(L.total, 'MIN'))].join('\n'));
  $('a-csv').onclick = () => { const f = (v) => X.full(v).replace('\u2212', '-'), d = (v) => X.dec(v, 'h'); EDU.download('time-list.csv', EDU.csv.stringify([[t('name'), 'h:mm:ss', t('dech')], ...L.used.map((x) => { const v = x.minus ? -x.ms : x.ms; return [x.n || t('time_n', { n: x.i + 1 }), f(v), d(v)]; }), [t('total'), f(L.total), d(L.total)]]), 'text/csv;charset=utf-8'); };
  $('a-print').onclick = () => {
    const lt = (s) => el('td', {}, el('span', { class: 'lt', text: s })), rows = L.used.map((x, k) => el('tr', {}, el('td', { text: String(k + 1) }), el('td', {}, el('span', { dir: 'auto', text: x.n || t('time_n', { n: x.i + 1 }) })), lt(lineText(x)), lt(num((x.minus ? -x.ms : x.ms) / X.HOUR).replace('-', '\u2212'))));
    const W = $('a-work').open ? listWork() : [], O = W.map(step), foot = el('p', { class: 'foot no-i18n', text: location.hostname || '' }); $('sheet').replaceChildren(el('h2', { text: t('app_title') }), el('table', { class: 'tc-list no-i18n' }, el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { text: t('name') }), el('th', { text: t('conv_t') }), el('th', { text: t('dech') }))), el('tbody', {}, ...rows), el('tfoot', {}, el('tr', {}, el('td'), el('td', { text: t('total') }), lt(X.show(L.total, S.mode)), lt(dec(L.total, 'HOUR'))))), el('p', { class: 'say', text: words(L.total) }), ...(W.length ? [el('h3', { text: t('working') }), ...O.slice(0, -2), el('div', { class: 'tc-last' }, ...O.slice(-2), foot)] : [foot]));
    document.body.classList.add('tc-paper'); setTimeout(() => window.print(), 60);
  };
  window.addEventListener('afterprint', () => document.body.classList.remove('tc-paper'));

  /* ---- between two times ---- */
  const T = { ok: false, ms: 0 };
  function clocks() { choices($('b-job'), JOBS.map((j) => [j, t(j)]), (j) => { S.job = j; keep(); press($('b-job'), j); between(); }); press($('b-job'), S.job); choices($('b-clock'), [[12, t('c12')], [24, t('c24')]], (v) => turn(v === 24)); press($('b-clock'), is24() ? 24 : 12); choices($('b-same-p'), [[0, some(0, 'h')], [24, some(24, 'h')]], (v) => { S.same = v; keep(); between(); }); }
  /* the other clock: what stands in the boxes is written anew */
  function turn(h24) { const old = is24(); ['a', 'b'].forEach((k) => { const r = X.clock(S[k].t, S[k].p, old); if (!r.empty && !r.bad) { S[k].p = r.half; if (h24 !== old) S[k].t = X.face(r.ms, h24); } }); S.h24 = h24; keep(); press($('b-clock'), h24 ? 24 : 12); fill(); between(); }
  const fill = () => { $('b-from').value = S.a.t; $('b-to').value = S.b.t; $('b-dur').value = S.dur; $('b-brk').value = S.brk; };
  const note2 = (id, text, bad, more) => { const e = $(id + '-as'); e.replaceChildren(el('span', { text }), el('span', { class: 'tc-guess' }, ...(more || []))); e.className = 'tc-as' + (bad ? ' bad' : ''); if (bad) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid'); };
  function between() {
    const h24 = is24(), job = S.job, W = [], clock = (id, k) => { const r = X.clock(S[k].t, S[k].p, h24); document.querySelectorAll('#' + id + ' .tc-ap').forEach((b) => { b.hidden = h24; b.style.display = h24 ? 'none' : ''; press(b, r.bad || r.empty ? S[k].p : r.half); }); note2(id === 'f-from' ? 'b-from' : 'b-to', r.empty ? '' : r.bad ? t('e_clock') : '= ' + iso(ampm(r.ms, !h24)), !!r.bad); return r; };
    $('f-from').hidden = job === 'j_start'; $('f-to').hidden = job === 'j_end'; $('f-dur').hidden = job === 'j_long';
    const a = clock('f-from', 'a'), b = clock('f-to', 'b'), len = (id, v, bare) => { const r = X.read(v, 'h', bare); note2(id, r.empty ? '' : r.bad ? t(r.bad === 'long' ? 'e_long' : 'e_text') : '= ' + words(r.ms), !!r.bad, offers(r, (g) => { $(id).value = g; $(id).oninput(); $(id).focus(); })); return r; }, d = len('b-dur', S.dur, false), k = len('b-brk', S.brk, true), rest = k.empty ? 0 : k.ms, ok = (r) => !r.empty && !r.bad;
    const seen = [job !== 'j_start' && a, job !== 'j_end' && b].filter(Boolean); $('b-noon').hidden = h24 || !seen.some((r) => ok(r) && X.split(r.ms).h % 12 === 0);
    const same = job === 'j_long' && ok(a) && ok(b) && a.ms === b.ms; $('b-same').hidden = !same; $('b-same').classList.toggle('tc-ask', S.same !== 0 && S.same !== 24); press($('b-same-p'), S.same); let msg = '', out = null, F = [], sub = ''; T.ok = false;
    const at = (r) => (h24 ? '' : (ampm(r.ms, false) + ' = ' + X.face(r.ms, true)).replace(/ /g, '\u00a0')), as24 = (l) => { const x = l.map(at).filter(Boolean); if (x.length) W.push(['s', t('w_24', { a: iso(x.join(', ')) })]); }, face = (r) => X.face(r.ms, true), brk = !!rest;
    if (seen.every(ok) && !k.bad && (job === 'j_long' || ok(d)) && !(same && S.same === null)) {
      if (job === 'j_long') {
        const late = b.ms < a.ms || (same && S.same === 24), end = b.ms + (late ? X.DAY : 0), v = end - a.ms;
        if (rest > v) msg = t('e_brk'); else { out = v - rest; as24([a, b]); if (late) W.push(['s', t('w_next', { a: iso(face(b) + ' + 24:00 = ' + hm(end)) })]); if (v) take(W, end, a.ms, 'h'); W.push([brk ? 'm' : 'e', (late ? hm(end) : face(b)) + ' \u2212 ' + face(a) + ' = ' + hm(v)]); if (brk) W.push(['s', t('w_brk')], ['e', hm(v) + ' \u2212 ' + hm(rest) + ' = ' + hm(out)]);
          big($('b-val'), hm(out)); sub = words(out); F = [[t('dech'), dec(out, 'HOUR')], [t('mins'), dec(out, 'MIN')]]; if (late) F.unshift([t('to_t'), iso(ampm(b.ms, h24)) + ' \u00b7 ' + t('next_day'), ' ']); T.name = X.face(a.ms, h24) + (h24 ? '' : ampm(a.ms, false).slice(-3)) + ' \u2192 ' + ampm(b.ms, h24); }
      } else {
        const len2 = d.ms + rest, v = job === 'j_end' ? a.ms + len2 : b.ms - len2, x = X.day(v), n = Math.abs(x.days); out = x.ms; as24([job === 'j_end' ? a : b]);
        if (job === 'j_end') { add(W, brk ? [a.ms, d.ms, rest] : [a.ms, d.ms], 'h'); if (n) W.push(['s', t('w_over', { n: some(24 * n, 'h'), a: iso(hm(v) + ' \u2212 ' + 24 * n + ':00 = ' + hm(out)) })]); }
        else { if (brk) { add(W, [d.ms, rest], 'h'); W.push(['m', '= ' + hm(len2)]); } if (n) W.push(['s', t('w_under', { n: some(24 * n, 'h'), a: iso(face(b) + ' + ' + 24 * n + ':00 = ' + hm(b.ms + n * X.DAY)) })]); take(W, b.ms + n * X.DAY, len2, 'h'); }
        W.push(['e', X.face(out, true) + (h24 ? '' : ' = ' + ampm(out, false))]); big($('b-val'), ampm(out, h24)); const day = n === 0 ? '' : job === 'j_end' ? (n === 1 ? t('next_day') : t('days_on', { n: num(n) })) : n === 1 ? t('prev_day') : t('days_ago', { n: num(n) }); sub = ['= ' + iso(ampm(out, !h24)), day].filter(Boolean).join(' \u00b7 '); T.day = day;
      }
    }
    T.ok = out !== null; T.ms = out || 0; T.sub = sub; say($('b-msg'), msg); $('b-res').hidden = $('b-work').hidden = $('b-more').hidden = !T.ok; $('b-facts').hidden = !F.length; $('b-add').hidden = job !== 'j_long'; if (!T.ok) return;
    $('b-lab').textContent = t(job); $('b-words').textContent = sub; facts($('b-facts'), F); $('b-more').style.marginTop = ''; if ($('b-work').open) show($('b-steps'), W); T.W = W;
  }
  [['b-from', 'a'], ['b-to', 'b']].forEach(([id, k]) => { $(id).oninput = () => { S[k].t = $(id).value; S.same = null; keep(); between(); }; });
  [['b-dur', 'dur'], ['b-brk', 'brk']].forEach(([id, k]) => { $(id).oninput = () => { S[k] = $(id).value; keep(); between(); }; });
  [['f-from', 'a'], ['f-to', 'b']].forEach(([id, k]) => $(id).querySelectorAll('.tc-ap button').forEach((b) => { b.onclick = () => { const v = Number(b.dataset.v), r = X.clock(S[k].t, S[k].p, false); if (r.forced && r.half !== v) S[k].t = X.face(r.ms, false); S[k].p = v; S.same = null; keep(); fill(); between(); }; }));
  $('s-two').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.target.nodeName !== 'INPUT' || e.isComposing) return; e.preventDefault(); const f = [...$('s-two').querySelectorAll('.tc-f:not([hidden]) input')], n = f[f.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } else e.target.blur(); });
  $('b-add').onclick = () => { if (!T.ok) return; put({ items: [{ minus: false, t: S.mode === 'm' ? X.full(T.ms) : hm(T.ms), n: T.name }], skipped: 0 }); EDU.toast(t('p_got', { n: 1 }) + ' \u00b7 ' + t('so_far') + ': ' + iso(X.show(L.total, S.mode))); };
  $('b-copy').onclick = () => { const h24 = is24(), a = X.clock(S.a.t, S.a.p, h24), b = X.clock(S.b.t, S.b.p, h24), k = X.read(S.brk, 'h', true), R = []; if (S.job !== 'j_start') R.push(t('from_t') + ': ' + iso(ampm(a.ms, h24))); if (S.job !== 'j_end') R.push(t('to_t') + ': ' + iso(ampm(b.ms, h24))); if (S.job !== 'j_long') R.push(t('dur') + ': ' + words(X.read(S.dur, 'h').ms)); if (!k.empty) R.push(t('brk') + ': ' + words(k.ms)); R.push(t(S.job) + ' ' + iso($('b-val').textContent) + ' (' + T.sub.replace(/^= /, '') + ')'); if (S.job === 'j_long') R.push(t('dech') + ': ' + iso(dec(T.ms, 'HOUR'))); EDU.copy(R.join('\n')); };

  /* ---- hours and minutes <-> decimal hours <-> minutes ---- */
  const C = { r: null }, BOX = { t: 'c-t', d: 'c-d', m: 'c-m' }, NOTE = $('c-say');
  function convert(own) {
    const from = S.conv.from, r = X.read(S.conv.v, from === 'm' ? 'm' : 'h'), ok = !r.empty && !r.bad, v = ok ? (r.minus ? -r.ms : r.ms) : 0, text = { t: hm(v), d: (v < 0 ? '-' : '') + String(X.dec(Math.abs(v), 'h')), m: (v < 0 ? '-' : '') + String(X.dec(Math.abs(v), 'm')) }; C.r = ok ? v : null;
    Object.keys(BOX).forEach((k) => { const f = $(BOX[k]); if (k === from) { if (own) f.value = S.conv.v; if (r.bad) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); } else { f.value = ok ? text[k] : ''; f.removeAttribute('aria-invalid'); } });
    NOTE.className = 'tc-as' + (r.bad ? ' bad' : ''); NOTE.replaceChildren(el('span', { text: ok ? '= ' + words(v) : r.bad ? t(r.bad === 'long' ? 'e_long' : 'e_text') : '' }), el('span', { class: 'tc-guess' }, ...(from === 't' ? offers(r, (g) => { $('c-t').value = g; $('c-t').oninput(); $('c-t').focus(); }) : []))); const near = ok && from !== 'd' && about(v, 'HOUR'); $('c-near').hidden = !near; $('c-near').textContent = near ? t('rounded') : ''; $('c-copy').disabled = !ok; $('c-work').hidden = !ok; if (ok && $('c-work').open) show($('c-steps'), convWork(Math.abs(v)));
  }
  function convWork(v) {
    const W = [], p = X.split(v), from = S.conv.from, sec = p.s, d = sec ? 6 : 4, part = (n, by) => { const x = n / by, r = Math.round(x * 10 ** d) / 10 ** d; return { t: num(r, d), eq: Math.abs(r - x) > 1e-9 ? ' \u2248 ' : ' = ' }; };
    if (from === 't') {
      const m = part(p.m, 60), s = part(sec, 3600); if (p.m) W.push(['s', t('w_d60')], ['m', num(p.m) + ' \u00f7 60' + m.eq + m.t]); if (sec) W.push(['s', t('w_d3600')], ['m', num(sec, 3) + ' \u00f7 3600' + s.eq + s.t]);
      const l = [p.h ? num(p.h) : '', p.m ? m.t : '', sec ? s.t : ''].filter(Boolean), eq = about(v, 'HOUR') ? ' \u2248 ' : ' = '; if (l.length > 1) W.push(['s', t('w_sum')], ['m', l.join(' + ') + eq + num(v / X.HOUR)]); W.push(['e', hm(v) + eq + num(v / X.HOUR)]);
    } else if (from === 'd') {
      const n = X.number(S.conv.v.replace(/^\s*[-+\u2212]/, '')), f = n && n.dec ? Number('0.' + n.dec) : (v % X.HOUR) / X.HOUR, a = f * 60, whole = v % X.MIN === 0, m = whole ? Math.round(a) : Math.floor(a), sign = (x, y) => (Math.abs(x - y) > 1e-6 ? ' \u2248 ' : ' = ');
      if (f) { const shown = whole ? m : Math.round(a * 1e4) / 1e4; W.push(['s', t('w_x60')], ['m', num(f, 7) + ' \u00d7 60' + sign(a, shown) + num(shown)]); if (!whole) { const q = Math.round((a - m) * 1e4) / 1e4, s = Math.round((v % X.MIN) / X.SEC); W.push(['s', t('w_y60')], ['m', num(q) + ' \u00d7 60' + sign((a - m) * 60, s) + num(s)]); } } W.push(['e', num(n ? n.v : v / X.HOUR, 7) + ' = ' + hm(v)]);
    } else { const all = v / X.MIN, h = Math.floor(all / 60), eq = about(v, 'HOUR') ? ' \u2248 ' : ' = '; W.push(['s', t('w_rem')], ['m', num(all) + ' = ' + num(h) + ' \u00d7 60 + ' + num(all - h * 60)], ['s', t('w_d60')], ['m', num(all) + ' \u00f7 60' + eq + num(v / X.HOUR)], ['e', hm(v) + eq + num(v / X.HOUR)]); }
    return W;
  }
  Object.keys(BOX).forEach((k) => { const f = $(BOX[k]); f.oninput = () => { S.conv = { v: f.value, from: k }; keep(); convert(false); }; f.onkeydown = (e) => { if (e.key === 'Enter') f.blur(); }; });
  $('c-copy').onclick = () => EDU.copy(iso(hm(C.r)) + ' = ' + iso(dec(C.r, 'HOUR')) + ' (' + t('dech') + ') = ' + iso(dec(C.r, 'MIN')) + ' (' + t('mins') + ')');
  const five = () => $('c-five').replaceChildren(...Array.from({ length: 12 }, (x, i) => (i + 1) * 5).map((m) => el('tr', {}, el('td', { text: String(m) }), el('td', { text: EDU.fmt(m / 60, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }), el('td', { text: num(m / 60) }))));

  /* ---- the working is open on a wide screen until somebody closes it; one choice for all three parts ---- */
  const D = ['a-work', 'b-work', 'c-work'].map($), wide = window.matchMedia('(min-width: 900px)'), open = () => (S.work === null ? wide.matches : S.work);
  const unfold = () => D.forEach((d) => { d.open = open(); });
  D.forEach((d) => { d.querySelector('summary').addEventListener('click', () => { S.work = !d.open; keep(); setTimeout(() => { D.forEach((x) => { x.open = S.work; }); all(); }, 0); }); });
  const all = () => { sum(); between(); convert(false); };

  function draw() { modes(); clocks(); list(); $('a-by').value = S.by; fill(); between(); convert(true); five(); }
  unfold(); draw(); EDU.onLang(draw);
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.edu-views [data-view]'); if (b && VIEWS.includes(b.dataset.view)) { S.view = b.dataset.view; keep(); part.leave(S.view); } });
  if (S.view !== 'v_add' && EDU.pane && EDU.pane.view) EDU.pane.view(S.view);
  const part = EDU.part({ add: 'v_add', between: 'v_two', decimal: 'v_conv' });        /* a part by its address */
  window.__appTest = { S, X, L, T, C, words, listWork, draw, put, view: (v) => EDU.pane.view(v) };
})();
