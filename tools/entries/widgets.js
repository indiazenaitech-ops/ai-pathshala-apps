/* The small tools on the pages quick/<id>/ as HTML in one language, and the words their script needs (shared/entries.js, EDU.t). o: { S(key) = a word of the full tool, U(key) = a word all these pages share, w = own words of the page, l, world }.
   Every value the visitor sees is worked out in the browser; the boxes keep their size while they are empty, so nothing jumps.
   Every box has autocomplete="off": else the browser puts only some of the old values back after Back or in a tab the phone had closed, after the script has run, and boxes and answer do not agree. */
'use strict';
const { esc } = require('../site_blocks');
const COMMON = (() => { let c = null; return (k, l) => { if (!c) { const s = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'shared', 'edu.js'), 'utf8'), i = s.indexOf('var COMMON = {'); const j = s.indexOf('\n  };', i); c = new Function(s.slice(i, j + 5) + ' return COMMON;')(); } const v = (c[l] || {})[k]; if (!v) throw new Error('entries: edu.js COMMON has no ' + k + ' in ' + l); return v; }; })();
const { wordsOf } = require('./index'), months = l => Array.from({ length: 12 }, (x, i) => wordsOf('printable-calendar-maker')('m' + (i + 1), l));
const field = (id, label, input, cls) => `<div class="field ${cls || ''}"><label for="${id}">${esc(label)}</label>${input}</div>`;
const num = (id, v, more) => `<input type="text" id="${id}" class="no-i18n" dir="ltr" inputmode="decimal" autocomplete="off" value="${esc(v)}" ${more || ''}>`;
const opts = list => list.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
const seg = (id, list, on, label) => `<div class="en-seg" id="${id}" role="group" aria-label="${esc(label)}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${esc(t)}</button>`).join('')}</div>`;
const facts = list => `<dl class="en-facts">${list.map(([id, t]) => `<div><dt>${esc(t)}</dt><dd class="no-i18n" id="${id}"></dd></div>`).join('')}</dl>`;
const msg = '<p class="en-msg" id="en-msg" role="status"></p>';
const take = (o, keys) => Object.fromEntries(keys.map(k => [k, o.S(k)]));

const DAYS = [7, 10, 14, 21, 30, 45, 60, 90, 100, 120, 180, 365], WEEKS = [2, 3, 4, 6, 8, 10, 12, 16, 24, 26, 52];
const X = {
  'days-from-today': o => {
    const { S, l } = o, row = u => n => `<tr data-n="${n}"><th scope="row"><b class="no-i18n">${n}</b> ${esc(S('unit_' + u))}</th><td></td></tr>`;
    const table = (u, list, off) => `<table class="en-tab" id="en-${u}"${off ? ' hidden' : ''}><thead><tr><th scope="col">${esc(S(u === 'days' ? 'lbl_days' : 'lbl_weeks'))}</th><th scope="col">${esc(S('a_result'))}</th></tr></thead><tbody>${list.map(row(u)).join('')}</tbody></table>`;
    return { s: take(o, ['unit_days', 'unit_weeks', 'err_num', 'err_range', ...[0, 1, 2, 3, 4, 5, 6].map(i => 'wd' + i)]), c: o.world ? {} : { months: months(l) },
      html: `<div class="en-row">${field('en-date', S('a_start'), '<input type="date" id="en-date" autocomplete="off" min="1900-01-01" max="2199-12-31">')}
        ${seg('en-unit', [['days', S('lbl_days')], ['weeks', S('lbl_weeks')]], 'days', S('a_unit'))}</div>
      ${table('days', DAYS)}${table('weeks', WEEKS, true)}
      <h3>${esc(o.w.own)}</h3>
      <div class="en-row">${field('en-op', S('a_op'), `<select id="en-op" autocomplete="off">${opts([['1', S('a_op_add')], ['-1', S('a_op_sub')]])}</select>`)}
        ${field('en-n', S('a_n'), num('en-n', '75', 'maxlength="9"').replace('decimal', 'numeric'))}
        ${field('en-u', S('a_unit'), `<select id="en-u" autocomplete="off">${opts([['days', S('unit_days')], ['weeks', S('unit_weeks')], ['months', S('unit_months')], ['years', S('unit_years')]])}</select>`)}</div>
      <p class="en-big no-i18n" id="en-out" aria-live="polite"></p>${msg}` };
  },
  'hours-between-two-times': o => {
    const { S } = o;
    return { s: take(o, ['h1', 'hn', 'm1', 'mn', 'next_day', 'e_brk']), html: `<div class="en-row">${field('en-from', S('from_t'), '<input type="time" id="en-from" autocomplete="off" value="09:15">')}
        ${field('en-to', S('to_t'), '<input type="time" id="en-to" autocomplete="off" value="17:00">')}
        ${field('en-brk', S('brk') + ' (' + S('mins') + ')', num('en-brk', '30', 'maxlength="6"').replace('decimal', 'numeric'))}</div>
      <p class="en-big no-i18n" id="en-out" aria-live="polite"></p>${facts([['en-dec', S('dech')], ['en-min', S('mins')]])}${msg}` };
  },
  stopwatch: o => {
    const { S, C } = o;
    return { s: Object.assign(take(o, ['lap', 'lap_n', 'fastest', 'slowest']), { start: C('start'), pause: C('pause'), resume: C('resume') }), html: `<p class="en-clock no-i18n" id="en-clock" role="timer" dir="ltr">00:00.00</p>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-start">${esc(C('start'))}</button> <button type="button" class="btn btn-lg" id="en-lap" disabled>${esc(S('lap'))}</button> <button type="button" class="btn btn-lg" id="en-reset" disabled>${esc(C('reset'))}</button></p>
      <table class="en-tab en-laps" id="en-laps" hidden><thead><tr><th scope="col">${esc(S('lap'))}</th><th scope="col">${esc(S('lap_time'))}</th><th scope="col">${esc(C('total'))}</th></tr></thead><tbody></tbody></table>` };
  },
  'spin-the-wheel': o => {
    const { S, w } = o;
    return { s: Object.assign(take(o, ['w_yes', 'w_no', 'w_aria', 'wheel_empty']), { sample: w.sample }), html: `${seg('en-kind', [['yesno', S('w_yesno')], ['ten', S('w_ten')], ['mine', w.mine]], 'yesno', S('w_label'))}
      <div class="en-wheel"><canvas id="en-wheel" width="640" height="640" role="img"></canvas></div>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-start">${esc(S('spin'))}</button></p>
      <p class="en-big" id="en-out" aria-live="assertive"></p>
      <div class="field" id="en-names-box" hidden><label for="en-names">${esc(w.names)}</label><textarea id="en-names" autocomplete="off" rows="6" maxlength="4000"></textarea></div>` };
  },
  'coin-toss': o => {
    const { S } = o;
    return { s: take(o, ['heads', 'tails', 'or_q']), html: `<div class="en-coin" id="en-coin" aria-hidden="true"><div class="en-coin-in"><span class="en-face">${esc(S('heads'))}</span><span class="en-face en-back">${esc(S('tails'))}</span></div></div>
      <p class="en-big" id="en-out" aria-live="assertive"></p>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-start">${esc(S('go_coin'))}</button></p>
      ${facts([['en-heads', S('heads')], ['en-tails', S('tails')]])}` };
  },
  'random-number-generator': o => {
    const { S } = o;
    return { s: take(o, ['m_swap', 'm_only', 'm_whole', 'm_big']), html: `<div class="en-row en-three">${field('en-from', S('from_l'), num('en-from', '1', 'maxlength="24"').replace('decimal', 'text'))}
        ${field('en-to', S('to_l'), num('en-to', '100', 'maxlength="24"').replace('decimal', 'text'))}
        ${field('en-count', S('nums_l'), num('en-count', '1', 'maxlength="3"').replace('decimal', 'numeric'))}</div>
      <p class="en-checks"><label class="check"><input type="checkbox" id="en-once" autocomplete="off" checked> ${esc(S('norep'))}</label> <label class="check"><input type="checkbox" id="en-sort" autocomplete="off"> ${esc(S('sorted'))}</label></p>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-start">${esc(S('go_num'))}</button></p>
      <p class="en-big en-list no-i18n" id="en-out" dir="ltr" aria-live="polite"></p>${msg}` };
  },
  'ratio-calculator': o => {
    const { S } = o, box = (id, v) => `<input type="text" id="${id}" class="no-i18n" dir="ltr" inputmode="decimal" autocomplete="off" maxlength="20" value="${v}" aria-label="${esc(o.w[id.slice(3)])}">`;
    return { s: take(o, ['e_two', 'e_ratio', 'e_long', 'r_eq', 'r_ne']), html: `<div class="en-ratio" dir="ltr"><span>${box('en-a', '24')}<i>:</i>${box('en-b', '36')}</span><i>=</i><span>${box('en-c', '10')}<i>:</i>${box('en-d', '')}</span></div>
      <p class="muted small">${esc(o.w.hint)}</p>
      ${facts([['en-low', S('r_low')], ['en-miss', S('r_miss')]])}${msg}` };
  },
  'heic-to-jpg': o => {
    const { S, C } = o;
    return { s: Object.assign(take(o, ['st_working', 'heic_loading', 'heic_failed', 'err_open']), { download: C('download'), most: o.w.hint }), html: `<label class="en-drop" id="en-drop"><input type="file" id="en-file" class="edu-sr" accept="image/*,.heic,.heif" multiple><span class="btn btn-primary btn-lg">${esc(S('pick_photos'))}</span> <span class="muted small">${esc(o.w.hint)}</span></label>
      ${msg}<ul class="en-files" id="en-files"></ul>
      <p class="en-go2"><button type="button" class="btn" id="en-all" hidden>${esc(o.w.all)}</button></p>` };
  },
  'tip-calculator': o => {
    const { S } = o;
    return { s: take(o, ['tp_real', 'err_amount', 'err_tax']), html: `<div class="en-row en-three">${field('en-bill', S('tp_bill'), num('en-bill', '', 'maxlength="14"'))}
        ${field('en-pct', S('tp_pct'), num('en-pct', '', 'maxlength="5"'))}
        ${field('en-n', S('tp_people'), num('en-n', '2', 'maxlength="3"').replace('decimal', 'numeric'))}</div>
      <p class="en-checks"><label class="check"><input type="checkbox" id="en-up" autocomplete="off"> ${esc(S('tp_round'))}</label></p>
      ${facts([['en-each', S('tp_each')], ['en-tip', S('tp_amount')], ['en-total', S('tp_total')]])}${msg}
      <table class="en-tab" id="en-tips"><thead><tr><th scope="col">${esc(S('tp_pct'))}</th><th scope="col">${esc(S('tp_amount'))}</th><th scope="col">${esc(S('tp_total'))}</th><th scope="col">${esc(S('tp_each'))}</th></tr></thead><tbody></tbody></table>` };
  },
  'sip-calculator': o => {
    const { S } = o;
    return { s: take(o, ['w_cr', 'w_l', 'err_range']), html: `<div class="en-row en-three">${field('en-amt', S('sip_amt') + ' (₹)', num('en-amt', '5000', 'maxlength="16"'))}
        ${field('en-ret', S('sip_ret') + ' %', num('en-ret', '10', 'maxlength="5"'))}
        ${field('en-yrs', S('sip_yrs'), num('en-yrs', '10', 'maxlength="2"').replace('decimal', 'numeric'))}</div>
      <p class="muted small">${esc(S('sip_ret_hint'))}</p>
      ${facts([['en-value', S('sip_value')], ['en-inv', S('sip_invested')], ['en-gain', S('sip_gains')]])}${msg}
      <div class="en-bar" aria-hidden="true"><i id="en-bar"></i></div>
      <table class="en-tab" id="en-years"><thead><tr><th scope="col">${esc(S('sip_yrs'))}</th><th scope="col">${esc(S('sip_invested'))}</th><th scope="col">${esc(S('sip_value'))}</th></tr></thead><tbody></tbody></table>` };
  },
  'aadhaar-pan-front-back-one-page': o => {
    const { S, C, w } = o, side = (k, t) => `<div class="en-side"><label class="en-drop"><input type="file" id="en-${k}" class="edu-sr" accept="image/*"><span class="btn btn-primary">${esc(t)}</span></label><button type="button" class="btn btn-sm" id="en-${k}-turn" disabled>↻ ${esc(S('i_rotate'))}</button></div>`;
    return { s: Object.assign(take(o, ['i_bad_img']), { front: w.front, back: w.back }), html: `<div class="en-sides">${side('front', w.front)}${side('back', w.back)}</div>
      <div class="en-paper" id="en-paper" role="img" aria-label="${esc(S('i_preview'))}"><span class="en-slot" id="en-slot-front"><b>1</b></span><span class="en-slot" id="en-slot-back"><b>2</b></span></div>
      <p class="muted small center">${esc(w.size)}</p>${msg}
      <p class="en-go2"><button type="button" class="btn btn-primary" id="en-print" disabled>${esc(C('print'))}</button> <button type="button" class="btn" id="en-save" disabled>${esc(w.save)}</button></p>` };
  }
};
/* the small tool of a page: { html, s, c } */
module.exports = (id, o) => X[id](Object.assign({ C: k => COMMON(k, o.l) }, o));
module.exports.COMMON = COMMON; module.exports.months = months; module.exports.IDS = Object.keys(X);
