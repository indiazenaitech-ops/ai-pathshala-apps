/* The converter and the key chart inside the Kruti Dev guide: people search for "kruti dev to mangal" to convert, not to read about it (Search Console, 29 Dec 2026).
 * The engine, the words in 12 languages and the key tables are those of the tool (apps/krutidev-unicode/): correct them there. What the box does: guides/kruti.js. */
'use strict';
const fs = require('fs'), path = require('path'), APP = path.resolve(__dirname, '..', '..', 'apps', 'krutidev-unicode');
const load = f => { const w = {}; new Function('window', fs.readFileSync(path.join(APP, f), 'utf8'))(w); return w; };
const T = load('strings.js').APP_STRINGS, K = load('convert.js').KRUTI;
const SAMPLE = [/SAMPLE_K = ("(?:[^"\\]|\\.)*")/, /SAMPLE_U = ("(?:[^"\\]|\\.)*")/].map(re => JSON.parse(re.exec(fs.readFileSync(path.join(APP, 'app.js'), 'utf8'))[1]));
const GROUPS = ['vowels', 'matras', 'cons', 'half', 'conj', 'punct', 'examples'];
const SAY = ['in_k', 'in_u', 'out_k', 'out_u', 'ph_k', 'ph_u', 'status_ok', 'status_unknown', 'hint_approx', 'empty_out', 'nothing', 'auto_u2k', 'auto_k2u'];
const RULES = ['rule_reph', 'rule_stem'];
function block(L, P, esc, appUrl) {
  const t = T[L], o = v => `<bdi class="g-kd-u" lang="hi">${esc(v)}</bdi>`;
  return `    <section class="card g-sec g-kd" id="convert" aria-labelledby="g-kd-h">
      <h2 id="g-kd-h">${esc(t.app_title)}</h2>
      <div class="g-kd-dir" role="group" aria-label="${esc(t.dir_label)}">
        <button type="button" class="btn" data-dir="k2u" aria-pressed="true">${esc(t.dir_k2u)}</button>
        <button type="button" class="btn" data-dir="u2k" aria-pressed="false">${esc(t.dir_u2k)}</button>
      </div>
      <div class="g-kd-two">
        <div><label for="g-kd-in" id="g-kd-inl">${esc(t.in_k)}</label>
          <textarea id="g-kd-in" class="textarea" dir="ltr" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${esc(t.ph_k)}"></textarea></div>
        <div><span class="g-kd-l" id="g-kd-outl">${esc(t.out_u)}</span>
          <div id="g-kd-out" class="g-kd-out" dir="ltr" role="region" aria-labelledby="g-kd-outl" tabindex="0"><span class="muted">${esc(t.empty_out)}</span></div></div>
      </div>
      <p id="g-kd-st" class="small" role="status"></p>
      <label class="g-kd-keep"><input type="checkbox" id="g-kd-keep"> <span>${esc(t.opt_keep)}</span></label>
      <p class="g-btns"><button type="button" class="btn btn-primary" id="g-kd-copy"><span aria-hidden="true">📋</span> ${esc(t.copy_result)}</button> <button type="button" class="btn" id="g-kd-ex">${esc(t.sample)}</button> <a class="btn" href="${esc(appUrl)}">${esc(t.open_txt)} · ${esc(t.dl_txt)}</a></p>
      <p class="small muted">${esc(t.privacy)}</p>
      <script type="application/json" id="g-kd-s">${JSON.stringify({ t: Object.fromEntries(SAY.map(k => [k, t[k]])), sample: SAMPLE }).replace(/</g, '\\u003c')}</script>
    </section>
    <section class="g-sec g-keys" id="keys" aria-labelledby="g-keys-h">
      <h2 id="g-keys-h">${esc(t.cheat_title)}</h2>
      <ul>${RULES.map(k => `<li>${esc(t[k])}</li>`).join('')}</ul>
${GROUPS.map(g => `      <h3>${esc(t['cheat_' + g])}</h3>
      <ul class="g-key-grid${g === 'examples' ? ' wide' : ''}">${K.CHEAT[g].map(([k, u]) => `<li>${o(u)}<kbd dir="ltr">${esc(k)}</kbd></li>`).join('')}</ul>`).join('\n')}
    </section>
`;
}
module.exports = { block, T };
