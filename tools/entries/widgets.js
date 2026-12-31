/* The small tools on the pages quick/<id>/ as HTML in one language, and the words their script needs (shared/entries.js, EDU.t). o: { S(key) = a word of the full tool, C(key) = a word of the whole site (edu.js), w = own words of the page, l, world }.
   apps = the way to the folder of the tools.
   -> { html, s = the words for the script, c = other values for it, more: { h, html } = a chart or list with its own heading under the button into the full tool (it stands ready in the page: good to find, and nothing jumps) }.
   Every value the visitor sees is worked out in the browser; the boxes keep their size while they are empty, so nothing jumps.
   Every box has autocomplete="off": else the browser puts only some of the old values back after Back or in a tab the phone had closed, after the script has run, and boxes and answer do not agree. */
'use strict';
const { esc } = require('../site_blocks');
const COMMON = (() => { let c = null; return (k, l) => { if (!c) { const s = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'shared', 'edu.js'), 'utf8'), i = s.indexOf('var COMMON = {'); const j = s.indexOf('\n  };', i); c = new Function(s.slice(i, j + 5) + ' return COMMON;')(); } const v = (c[l] || {})[k]; if (!v) throw new Error('entries: edu.js COMMON has no ' + k + ' in ' + l); return v; }; })();
const { wordsOf, engine, textOf } = require('./index'), TYPING = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'typing.json'), 'utf8')), months = l => Array.from({ length: 12 }, (x, i) => wordsOf('printable-calendar-maker')('m' + (i + 1), l));
const field = (id, label, input, cls) => `<div class="field ${cls || ''}"><label for="${id}">${esc(label)}</label>${input}</div>`;
const num = (id, v, more) => `<input type="text" id="${id}" class="no-i18n" dir="ltr" inputmode="decimal" autocomplete="off" value="${esc(v)}" ${more || ''}>`;
const opts = list => list.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
const seg = (id, list, on, label) => `<div class="en-seg" id="${id}" role="group" aria-label="${esc(label)}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${esc(t)}</button>`).join('')}</div>`;
const facts = list => `<dl class="en-facts">${list.map(([id, t]) => `<div><dt>${esc(t)}</dt><dd class="no-i18n" id="${id}"></dd></div>`).join('')}</dl>`;
const msg = '<p class="en-msg" id="en-msg" role="status"></p>';
/* many small cells in as many columns as fit: a list, so that it reads well aloud. A Roman numeral is read out letter by letter */
const cells = (id, list, cls) => `<ul class="en-chart ${cls || ''} no-i18n" id="${id}" dir="ltr">${list.join('')}</ul>`;
const roman = r => `<span class="en-rom"><span aria-hidden="true">${r}</span><span class="edu-sr">${[...r].join(' ')}</span></span>`;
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
  'roman-numerals': o => {
    const { S, C, w } = o, N = engine('apps/number-to-words/engine.js').NTW, y = 2027, letters = Object.entries(N.VAL);
    return { s: Object.assign(take(o, ['e_letter', 'e_once', 'e_four', 'e_two', 'e_pair', 'e_order', 'e_range', 'e_fix', 'n_clock']), { dmy: w.dmy, mdy: w.mdy }), html: `${field('en-n', S('r_box'), num('en-n', String(y), 'maxlength="40" autocapitalize="characters" spellcheck="false"').replace('decimal', 'text'))}
      <p class="en-big no-i18n" id="en-out" dir="ltr" aria-live="polite"></p>
      <ul class="en-parts no-i18n" id="en-parts" dir="ltr" aria-label="${esc(S('r_parts'))}">${N.parts(y).map(p => `<li>${roman(p.r)} = ${p.how ? p.how + ' = ' : ''}${p.v}</li>`).join('')}</ul>${msg}
      <p class="en-go2"><button type="button" class="btn" id="en-copy">${esc(C('copy'))}</button></p>
      <h3>${esc(S('d_title'))}</h3>
      ${field('en-date', S('c_date'), '<input type="date" id="en-date" autocomplete="off" min="0001-01-01" max="3999-12-31">')}
      <p class="en-big no-i18n" id="en-day" dir="ltr" aria-live="polite"></p>
      <p class="en-note" id="en-order"></p>
      <p class="en-go2"><button type="button" class="btn" id="en-copyday">${esc(C('copy'))}</button></p>`,
      more: { h: S('c_title'), html: `<p class="no-i18n en-seven" dir="ltr">${letters.map(([c, v]) => `<span>${roman(c)} = ${v}</span>`).join(' ')}</p>
      ${cells('en-chart', Array.from({ length: 100 }, (x, i) => `<li><span>${i + 1}</span>${roman(N.roman(i + 1))}</li>`), 'en-hundred')}` } };
  },
  'cm-to-feet-and-inches': o => {
    const { w } = o, F = engine('apps/unit-converter/units.js').UC_FEET, both = (cm, d) => { const x = F.split(cm / 100, d); return [x, w.both.replace('{f}', x.ft).replace('{i}', x.in)]; };
    return { s: { both: w.both, bad: w.bad }, html: `<div class="en-row">${field('en-cm', w.cm, num('en-cm', '170', 'maxlength="9"'))}
        <div class="en-pair">${field('en-ft', w.feet, num('en-ft', '5', 'maxlength="10"'))}${field('en-in', w.inches, num('en-in', '6.9', 'maxlength="7"'))}</div></div>
      <p class="en-big no-i18n" id="en-out" aria-live="polite"></p>
      ${facts([['en-form', w.form], ['en-dec', w.dec], ['en-all', w.all]])}${msg}`,
      more: { h: w.chart, html: `<p class="muted small">${esc(w.marks)}</p>
      ${cells('en-chart', Array.from({ length: 61 }, (x, i) => { const cm = 140 + i, [a, say] = both(cm, 1); return `<li data-cm="${cm}"><span>${cm} cm</span><b><span aria-hidden="true">${a.ft}′ ${a.in}″</span><span class="edu-sr" dir="auto">${esc(say)}</span></b></li>`; }), 'en-tall')}` } };
  },
  'islamic-date-today': o => {
    const { S, w, l } = o, names = S('hm').split('|'), wd = k => wordsOf('age-date-calculator', o.world)(k, l);
    return { s: Object.assign(take(o, ['hm']), Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['wd' + i, wd('wd' + i)])), { asia: w.asia, saudi: w.saudi, moved: w.moved }), c: o.world ? {} : { months: months(l) }, html: `<p class="en-day no-i18n" id="en-day"></p>
      ${facts([['en-until', w.until], ['en-after', w.after]]).replace('en-facts', 'en-facts en-lead')}${msg}
      <h3 id="en-move-h">${esc(w.move)}</h3>
      <p class="en-go2 en-two" role="group" aria-labelledby="en-move-h"><button type="button" class="btn" id="en-less">${esc(w.less)}</button> <button type="button" class="btn" id="en-more">${esc(w.more)}</button></p>
      <p class="muted small">${esc(w.kept)}</p>
      <h3>${esc(w.any)}</h3>
      ${field('en-date', w.date, '<input type="date" id="en-date" autocomplete="off" min="1900-01-01" max="2099-12-31">')}
      <p class="en-big no-i18n" id="en-out" aria-live="polite"></p>`,
      more: { h: w.list, html: `<ol class="en-months no-i18n" id="en-months">${names.map((n, i) => `<li><span>${i + 1}</span> ${esc(n)}</li>`).join('')}</ol>` } };
  },
  'moon-phase-today': o => {
    const { w, l } = o, names = w.names.split('|'), wd = k => wordsOf('age-date-calculator', o.world)(k, l);
    return { s: Object.assign({ names: w.names, today: w.today, tomorrow: w.tomorrow, days: w.days, grow: w.grow, shrink: w.shrink, whole: w.whole, dark: w.dark }, Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['wd' + i, wd('wd' + i)]))), c: o.world ? {} : { months: months(l) }, html: `<p class="en-day no-i18n" id="en-day"></p>
      <svg class="en-moon" viewBox="-44 -44 88 88" aria-hidden="true" focusable="false"><circle r="41" class="rim"/><path class="lit" id="en-moon" d=""/></svg>
      <p class="en-big" id="en-out"></p>
      <p class="en-note" id="en-way"></p>
      ${facts([['en-lit', w.lit], ['en-new', w.next_new], ['en-full', w.next_full]]).replace('en-facts', 'en-facts en-first')}
      <p class="en-label en-gap" id="en-half-l">${esc(w.half)}</p>
      ${seg('en-half', [['north', w.north], ['south', w.south]], 'north', w.half)}`,
      more: { h: w.list, html: `<table class="en-tab" id="en-moons"><thead><tr><th scope="col">${esc(w.moon)}</th><th scope="col">${esc(w.clock)}</th></tr></thead><tbody>${Array.from({ length: 12 }, (x, i) => `<tr><th scope="row"><span class="en-dot${i % 2 ? ' is-full' : ''}" aria-hidden="true"></span> <span>${esc(names[i % 2 * 4])}</span></th><td class="no-i18n"></td></tr>`).join('')}</tbody></table>` } };
  },
  'typing-speed-test': o => {
    const { S, w, l } = o, own = l !== 'en', native = { hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', ur: 'اردو' }[l];
    return { s: Object.assign(take(o, ['speed_wpm', 'speed_cpm', 'no_paste', 'res_done', 'res_time_up', 'start_hint']), { res_w: w.res_w, res_c: w.res_c }), c: { texts: own ? { [l]: TYPING[l], en: TYPING.en } : { en: TYPING.en } }, html: `${own ? `<p class="en-label">${esc(w.which)}</p>${seg('en-which', [[l, native], ['en', 'English']], l, w.which)}` : ''}
      ${facts([['en-time', S('time_left')], ['en-speed', S(own ? 'speed_cpm' : 'speed_wpm')], ['en-acc', S('accuracy')], ['en-err', S('errors')]]).replace('en-facts', 'en-facts en-four')}
      <div class="en-left" aria-hidden="true"><i id="en-left"></i></div>
      <p class="en-type no-i18n" id="en-text" lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}" aria-hidden="true">${esc(TYPING[l][0])}</p>
      <div class="edu-sr no-i18n" id="en-read" role="group" aria-label="${esc(S('target_aria'))}" lang="${l}">${esc(TYPING[l][0])}</div>
      <div class="field"><label for="en-ta">${esc(S('type_here'))}</label><textarea id="en-ta" class="no-i18n" rows="2" lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="en-msg" placeholder="${esc(S('type_ph'))}"></textarea></div>
      <p class="en-msg" id="en-msg" role="status">${esc(S('start_hint'))}</p>
      <p class="en-big" id="en-out"></p>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-again">${esc(w.again)}</button></p>` };
  },
  'jpg-to-pdf': o => {
    const { S, w, l } = o;
    return { s: Object.assign(take(o, ['engine_failed', 'busy_save', 'i_failed', 'i_up', 'i_down', 'i_rotate', 'remove']), { page: w.page, one: w.one, many: w.many, moved: w.moved, most: w.most, bad: w.bad, empty: w.empty }), html: `<label class="en-drop" id="en-drop"><input type="file" id="en-file" class="edu-sr" accept="image/*" multiple><span class="btn btn-primary btn-lg">${esc(S('choose_imgs'))}</span> <span class="muted small">${esc(w.hint)}</span></label>
      ${msg}<p class="en-go2" id="en-heic" hidden><a class="btn" href="../heic-to-jpg/">${esc(textOf('heic-to-jpg', l, o.world).name)}</a></p>
      <ol class="en-files" id="en-files"></ol>
      <p class="en-label en-gap">${esc(S('i_page_size'))}</p>
      ${seg('en-size', [['a4', 'A4'], ['letter', 'US Letter'], ['fit', S('i_fit')]], 'a4', S('i_page_size'))}
      <p class="en-go2 en-beside"><button type="button" class="btn btn-primary btn-lg" id="en-save" aria-disabled="true">${esc(w.save)}</button> <span id="en-info" role="status">${esc(w.empty)}</span></p>
      <p class="en-help">${esc(w.small)} <a href="${o.apps}pdf-compress-convert/#compress">${esc(w.smaller)}</a></p>` };
  },
  'remove-password-from-pdf': o => {
    const { S, w } = o;
    return { s: Object.assign(take(o, ['engine_loading', 'engine_failed', 'not_pdf', 'pw_wrong', 'busy_page', 'busy_save', 'stopped']), { one: w.one, many: w.many, locked: w.locked, none: w.none, bad: w.bad, open: w.open, done: w.done, failed: w.failed }), html: `<label class="en-drop" id="en-drop"><input type="file" id="en-file" class="edu-sr" accept="application/pdf,.pdf"><span class="btn btn-primary btn-lg">${esc(S('choose_pdf'))}</span> <span class="muted small">${esc(w.hint)}</span></label>
      ${msg}<div class="en-card" id="en-card" hidden><span class="en-thumb" aria-hidden="true"><img id="en-thumb" alt="" hidden></span><span class="en-ftx"><b class="no-i18n" dir="auto" id="en-name"></b><span class="muted small" id="en-pages"></span></span></div>
      <form class="en-lock" id="en-lock" hidden>
        ${field('en-pw', S('pw_label'), '<input type="password" id="en-pw" class="no-i18n" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="en-msg">')}
        <label class="check"><input type="checkbox" id="en-show" autocomplete="off"> ${esc(S('pw_show'))}</label>
        <button type="submit" class="btn btn-primary btn-lg" id="en-open">${esc(S('pw_unlock'))}</button>
      </form>
      <div id="en-ready" hidden><p class="en-warn">${esc(w.warn)}</p>
      <p class="en-go2"><button type="button" class="btn btn-primary btn-lg" id="en-save">${esc(w.save)}</button> <button type="button" class="btn btn-lg" id="en-stop" hidden>${esc(w.stop)}</button></p>
      <p class="en-note" id="en-info"></p></div>` };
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
  'cd-calculator': o => {
    const { w } = o;
    return { s: { err_range: w.err }, html: `<div class="en-row">${field('en-amt', w.amt, num('en-amt', '', 'maxlength="18"'))}
        ${field('en-rate', w.rate, num('en-rate', '4', 'maxlength="6"'))}
        <div class="en-pair">${field('en-time', w.time, num('en-time', '5', 'maxlength="3"').replace('decimal', 'numeric'))}${field('en-u', w.unit, `<select id="en-u" autocomplete="off">${opts([['1', w.months], ['12', w.years]]).replace('value="12"', 'value="12" selected')}</select>`)}</div></div>
      ${facts([['en-value', w.value], ['en-gain', w.gain], ['en-grow', w.grow]])}${msg}
      <table class="en-tab" id="en-years"><thead><tr><th scope="col">${esc(w.years)}</th><th scope="col">${esc(w.gain)}</th><th scope="col">${esc(w.value)}</th></tr></thead><tbody></tbody></table>` };
  },
  'fd-calculator': o => {
    const { S, w } = o;
    return { s: Object.assign(take(o, ['w_cr', 'w_l', 'err_range', 'fd_maturity', 'fd_back', 'fd_yield', 'fd_per_month', 'fd_per_quarter'])), html: `<div class="en-row">${field('en-amt', S('fd_amt') + ' (₹)', num('en-amt', '100000', 'maxlength="16"'))}
        ${field('en-rate', S('f_rate') + ' %', num('en-rate', '7', 'maxlength="5"'))}
        <div class="en-pair">${field('en-time', w.time, num('en-time', '1', 'maxlength="3"').replace('decimal', 'numeric'))}${field('en-u', w.unit, `<select id="en-u" autocomplete="off">${opts([['1', S('f_months')], ['12', S('f_years')]]).replace('value="12"', 'value="12" selected')}</select>`)}</div></div>
      <p class="en-label" id="en-pay-l">${esc(S('fd_payout'))}</p>
      ${seg('en-pay', [['cum', w.end], ['month', S('payout_month')], ['quarter', S('payout_quarter')]], 'cum', S('fd_payout'))}
      ${facts([['en-value', S('fd_maturity')], ['en-gain', S('fd_interest')], ['en-third', S('fd_yield')]])}${msg}
      <table class="en-tab" id="en-years"><thead><tr><th scope="col">${esc(S('f_years'))}</th><th scope="col">${esc(S('fd_interest'))}</th><th scope="col" id="en-value-h">${esc(S('fd_maturity'))}</th></tr></thead><tbody></tbody></table>` };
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
