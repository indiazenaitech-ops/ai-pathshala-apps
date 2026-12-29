/* Talk & Fix. First the proof, away from the page: over thousands of codes every part of every machine has exactly one right repair that follows from the
   book, read here by a second reader that shares no code with the engine. Then the real thing: a mechanic on one page, helpers on another page in another
   language, who find every answer by comparing pictures only; mistakes, tries, clock, one phone for all, paper, reload, bad codes and damaged data. */
module.exports = async ({ page, lang, expect, log }) => {
  const other = lang === 'en' ? 'ta' : 'en', ev = (f, a) => page.evaluate(f, a), ready = (p) => p.waitForFunction(() => window.__appTest && window.EDU && EDU.lang), st = () => ev(() => __appTest.s());
  await ready(page);

  /* ---------- the proof ---------- */
  const proof = await ev(() => {
    const E = FIXIT, R = (n) => [...Array(n).keys()], prod = (...a) => a.reduce((x, y) => x.flatMap((p) => y.map((q) => p.concat([q]))), [[]]), J = JSON.stringify, out = []; let parts = 0;
    const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map((p) => [x].concat(p)))), four = perms(R(4)), sw = prod([0, 1], [0, 1], [0, 1], [0, 1]), d3 = prod(R(10), R(10), R(10)), pi = prod(R(4), R(4), R(4)).filter((x) => new Set(x).size === 3), be = prod(R(3), R(3), R(3), R(3));
    /* is this action what the book asks for? written from the words of the book, not from the engine */
    const obeys = [
      (b, p, a) => { const no = b.num[p.w[0]] + 1, rule = b.rule[no - 1]; if (rule.last) return a === p.w.length - 1; if ('col' in rule && p.w.some((c) => c === rule.col)) return p.w[a] === rule.col; return a + 1 === rule.at; },
      (b, p, a) => { let no = -1; b.sign.forEach((s, i) => { if (s === p.sign) no = i; }); return no >= 0 && a.every((v, i) => v === b.pat[no][i]); },
      (b, p, a) => { let no = -1; b.col.forEach((l, i) => b.col.forEach((r, k) => { if (l === p.a && r === p.b) no = b.num[i * 3 + k]; })); return no >= 0 && p.ring[a] === b.sign[no]; },
      (b, p, a) => { const how = b.order[b.col.findIndex((c) => c === p.lamp)], n = a.map((i) => b.num[p.s[i]] + 1), up = (x) => x.every((v, i) => !i || x[i - 1] < v), even = n.filter((x) => x % 2 === 0), odd = n.filter((x) => x % 2); if (how === 0) return up(n); if (how === 1) return up(n.slice().reverse()); const first = how === 2 ? even : odd, then = how === 2 ? odd : even; return up(first) && up(then) && J(n) === J(first.concat(then)); },
      (b, p, a) => p.f.every(([s, m], i) => { const v = b.val[s], o = E.OPS[b.op[m]]; return a[i] === (o[0] === '×' ? v * o[1] : v + o[1]); }),
      (b, p, a) => p.zones[a] === b.col[b.num[p.dir]],
      (b, p, a) => p.rings.every((n, i) => p.out[a[i]] === b.col[b.num[n - 1]]),
      (b, p, a) => { const lit = p.lamps.filter(Boolean).length; return J(a) === J(b.seq[b.num[p.lamps[0] ? lit - 1 : 3 + lit]]); }];
    const acts = (p) => [() => R(p.w.length), () => sw, () => R(6), () => four, () => d3, () => R(6), () => pi, () => be][p.k]();
    let moved = 0, seen = 0; const kinds = new Set();
    for (let n = 0; n < 6000; n++) {
      const no = (n * 7919) % 10000, helpers = 1 + (n % 7), level = n % 3, id = (n * 611953) % E.MACHINES, code = E.code(no, helpers), c = E.parse(code), m = E.machine(no, helpers, level, id), b = E.book(no), hold = new Set();
      if (!c || c.book !== no || c.helpers !== helpers) out.push('code ' + code); if (J(m) !== J(E.machine(no, helpers, level, id))) out.push('not the same machine twice ' + code);
      if (m.parts.length < 3 || m.parts.length > 6 || new Set(m.parts.map((p) => p.k)).size !== m.parts.length) out.push('parts ' + code);
      m.parts.forEach((p) => { parts++; kinds.add(p.k); const good = acts(p).filter((a) => obeys[p.k](b[E.KINDS[p.k]], p, a)); if (good.length !== 1) out.push(good.length + ' solutions, code ' + code + ' ' + E.KINDS[p.k]); else if (!E.check(no, p, good[0])) out.push('the page says no to the book, code ' + code + ' ' + E.KINDS[p.k]);
        [1, 2].forEach((s) => hold.add(E.owner(p.k, s, helpers))); if (p.k === 1 || p.k === 5) { seen++; const q = (no + 1) % 10000, x = E.solve(q, p); if (J(x) !== J(E.solve(no, p))) moved++; } });
      if (hold.size !== helpers) out.push('a helper has nothing to do: ' + code + ' level ' + level);
    }
    let typo = 0; for (let n = 0; n < 400; n++) { const c = E.code((n * 97) % 10000, 1 + (n % 7)); for (let i = 0; i < 6; i++) { for (let d = 1; d < 10; d++) if (E.parse(c.slice(0, i) + ((+c[i] + d) % 10) + c.slice(i + 1))) typo++; if (i < 5 && c[i] !== c[i + 1] && E.parse(c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2))) typo++; } }
    return { out: out.slice(0, 6), parts, kinds: kinds.size, typo, moved: moved / seen };
  });
  expect(proof.out.length === 0, 'exactly one solution everywhere: ' + proof.out.join(' | ')); expect(proof.parts > 20000 && proof.kinds === 8, proof.parts + ' parts of ' + proof.kinds + ' kinds looked at'); expect(proof.typo === 0, 'a wrong digit or two swapped digits are always noticed'); expect(proof.moved > .7, 'another code needs another repair: ' + proof.moved.toFixed(2));

  /* ---------- codes that are wrong, codes in other digits ---------- */
  await page.click('#open'); expect(await page.isVisible('#err'), 'no code: a message'); const good = await ev(() => FIXIT.code(4821, 3));
  await page.fill('#code', good.slice(0, 5)); await page.click('#open'); expect(await page.isVisible('#err') && (await st()).S === 'home', 'five digits are not enough');
  await page.fill('#code', good.slice(0, 5) + (+good[5] + 1) % 10); await page.click('#fix'); expect(await page.isVisible('#err') && (await st()).S === 'home', 'a mistyped digit does not open a wrong book'); await page.fill('#code', '1'); expect(!(await page.isVisible('#err')), 'the message goes away while typing');
  await page.fill('#code', ' ' + [...good].map((d) => String.fromCodePoint(0x966 + Number(d))).join('') .replace(/^(.{3})/, '$1-')); await page.click('#open'); expect(await page.isVisible('#who-1') && await page.isVisible('#who-3') && !(await page.$('#who-4')), 'Hindi digits work, and three helpers can choose'); await page.click('#own');
  expect((await st()).S === 'home' && !page.url().includes('#b='), 'back to the start');

  /* ---------- starting: choose, start ---------- */
  await page.click('#people [data-n="5"]'); await page.click('#levels [data-lv="2"]'); expect((await page.textContent('#levels [data-lv="2"]')).includes('6'), 'hard: six parts'); await page.click('#people [data-n="8"]'); expect((await page.textContent('#levels [data-lv="0"]')).includes('4'), 'eight people need four parts, so that everyone has something'); await page.click('#people [data-n="5"]');
  await page.click('#go'); let s = await st(); expect(s.S === 'give' && s.G.code.length === 6 && s.G.code[4] === '4' && s.M.parts.length === 6, 'a code for four helpers: ' + s.G.code);
  const url = await ev(() => __appTest.link()); expect(/#b=\d{6}$/.test(url) && !url.includes('lang='), 'the link carries only the code: ' + url); expect(decodeURIComponent(await page.getAttribute('#wa', 'href')).includes(url), 'WhatsApp gets the link'); await page.click('#qrb'); expect(await page.isVisible('#qr svg'), 'QR code'); await page.click('#begin');
  expect(await page.isVisible('#clock') && !(await page.$('#say')), 'hard: a clock, and help only when asked'); await page.click('#hint'); expect(await page.isVisible('#say'), 'help comes');

  /* ---------- a whole machine by comparing pictures: mechanic here, helpers on another page in another language ---------- */
  const book = await page.context().newPage(); book.on('pageerror', (e) => log('book page: ' + e.message)); await book.goto(page.url().split('#')[0].split('?')[0] + '?lang=' + other + '#b=' + s.G.code); await ready(book);
  expect(await book.isVisible('#who-4') && !(await book.$('.step')), 'the link asks which helper'); await book.click('#who-2'); expect(await book.evaluate(() => location.hash.endsWith('-2')), 'the choice stays in the address'); await book.reload(); await ready(book); expect(await book.isVisible('.step'), 'and is still there after a reload');
  const helper = async (k, step) => { const h = await book.evaluate(([k, s, c]) => { const h = FIXIT.owner(k, s, 4); location.hash = '#b=' + c + '-' + h; return h; }, [k, step, s.G.code]); await book.waitForFunction((h) => __appTest.s().book.who === h, h); await book.evaluate((k) => document.getElementById('k-' + k).click(), k); return book.$eval('[data-step="' + k + '-' + step + '"]', (c, k) => {
      const fill = (e) => (e && e.querySelector('rect') ? e.querySelector('rect').getAttribute('fill') : null), num = (e) => (e ? Number(e.textContent.replace(/[^0-9]/g, '')) : null);
      return { tiles: [...c.querySelectorAll('.tile')].map((x) => ({ no: num(x.querySelector('.nn')), op: x.querySelector('.op') ? x.querySelector('.op').textContent : '', col: fill(x.querySelector('.chipc')), pic: x.querySelector('.pic svg, .pipepic svg') ? x.querySelector('.pic svg, .pipepic svg').innerHTML : '', name: x.querySelector('.pic') ? x.querySelector('.pic').getAttribute('aria-label') : '', text: x.querySelector('.txt') ? x.querySelector('.txt').textContent : '', up: [...x.querySelectorAll('.lv')].map((l) => (l.classList.contains('up') ? 1 : 0)), bells: [...x.querySelectorAll('.bl')].map((b) => b.querySelectorAll('path').length - 2) })),
        heads: [...c.querySelectorAll('th .chipc')].map(fill), cells: [...c.querySelectorAll('td .nn')].map(num), orders: [0, 1, 2, 3].map((i) => EDU.t('or_' + i)), marks: [0, 1, 2, 3].map((i) => EDU.t('mk_' + i)) }; }, k); };
  const fills = (q) => page.$$eval(q, (x) => x.map((e) => (e.querySelector('.core') ? e.querySelector('.core').getAttribute('stroke') : e.querySelector('rect').getAttribute('fill')))), pics = (q) => page.$$eval(q, (x) => x.map((e) => e.querySelector('svg').innerHTML)), row = (b, f) => b.tiles.find(f);
  const WORK = [
    async (a, b) => { const w = await fills('.wire'), no = row(a, (x) => x.col === w[0]).no, r = row(b, (x) => x.no === no), n = (r.text.match(/\d+/g) || []).map(Number).pop(); await page.click('#w-' + (r.col && w.includes(r.col) ? w.indexOf(r.col) : n ? n - 1 : w.length - 1)); },
    async (a, b) => { const [p] = await pics('.sign'), want = row(b, (x) => x.no === row(a, (y) => y.pic === p).no).up; for (let i = 0; i < 4; i++) if ((await page.$eval('#s-' + i + ' .lv', (e) => (e.classList.contains('up') ? 1 : 0))) !== want[i]) await page.click('#s-' + i); },
    async (a, b) => { const [l, r] = await fills('.lamp'), c = a.heads.slice(0, 3), no = a.cells[c.indexOf(l) * 3 + c.indexOf(r)], ring = await pics('.dial button'); await page.click('#d-' + ring.indexOf(row(b, (x) => x.no === no).pic)); },
    async (a, b) => { const [l] = await fills('.lamp'), p = await pics('.signs button'), n = p.map((x) => row(a, (y) => y.pic === x).no), how = b.orders.indexOf(row(b, (x) => x.col === l).text), key = [(x) => x, (x) => -x, (x) => (x % 2) * 100 + x, (x) => (1 - x % 2) * 100 + x][how]; for (const x of n.slice().sort((x, y) => key(x) - key(y))) await page.click('#g-' + n.indexOf(x)); },
    async (a, b) => { const p = await pics('.fig'), f = (await st()).M.parts.find((x) => x.k === 4).f; for (let i = 0; i < 3; i++) { const v = row(a, (x) => p[i].startsWith(x.pic)).no, o = row(b, (x) => x.name === b.marks[f[i][1]]).op, w = o.includes('×') ? v * 2 : v + Number(o.replace(/\D/g, '')); for (let j = 1; j < w; j++) await page.click('#u-' + i); expect(Number(await page.textContent('#o-' + i)) === w, 'the number is set'); } },
    async (a, b) => { const [p] = await pics('.arrowp'), col = row(b, (x) => x.no === row(a, (y) => y.pic === p).no).col, at = (await fills('.meter .lamp')).indexOf(col); await page.click('#needle'); await page.waitForTimeout(650); await page.waitForFunction((at) => __appTest.s().act.v === at, at, { timeout: 25000, polling: 40 }); },
    async (a, b) => { const p = await pics('.ins button'), out = await fills('.outs button'); for (let i = 0; i < 3; i++) { const no = row(a, (x) => x.pic === p[i]).no; await page.click('#i-' + i); await page.click('#e-' + out.indexOf(row(b, (x) => x.no === no).col)); } },
    async (a, b) => { const on = await page.$$eval('.bulb', (x) => x.map((e) => (e.querySelector('.s') ? 1 : 0))), no = a.cells[(on[0] ? 0 : 4) + on.reduce((x, y) => x + y, 0) - 1]; for (const n of row(b, (x) => x.no === no).bells) await page.click('#b-' + (n - 0 - 0)); }];
  const part = async (i) => { const k = (await st()).M.parts[i].k; if ((await st()).cur !== i) await page.click('#pc-' + i); const a = await helper(k, 1), b = await helper(k, 2); await page.bringToFront(); await WORK[k](a, b); await page.click(k === 5 ? '#needle' : '#try'); return k; };
  const code = s.G.code, no = +code.slice(0, 4); /* two machines that hold all eight kinds between them */
  const ids = await ev((no) => { const has = (i) => FIXIT.machine(no, 4, 2, i).parts.map((p) => p.k); for (let a = 0; a < 400; a++) for (let b = a + 1; b < 40 + a; b++) if (new Set(has(a).concat(has(b))).size === 8) return [a, b]; }, no);
  const did = new Set(); for (const id of ids) { await ev(([c, id]) => __appTest.begin(c, 2, id), [code, id]); const all = (await st()).M.parts; for (let i = 0; i < 6; i++) { if (id === ids[1] && did.has(all[i].k)) { /* done once by pictures: now straight away */ await ev(([i]) => { if (__appTest.s().cur !== i) document.getElementById('pc-' + i).click(); }, [i]); const v = await ev(() => { const a = __appTest.solve(); __appTest.s().act.v = a; return __appTest.s().M.parts[__appTest.s().cur].k; }); if (v === 5) { await page.click('#needle'); await page.waitForTimeout(650); const at = await ev(() => __appTest.solve()); await page.waitForFunction((at) => __appTest.s().act.v === at, at, { timeout: 25000, polling: 40 }); await page.click('#needle'); } else { await ev(() => { document.getElementById('try').disabled = false; }); await page.click('#try'); } } else did.add(await part(i)); const now = await st(); expect(now.G.done[i] === 1 && now.G.wrong === 0, 'repaired from the book alone: ' + all[i].k); } expect((await st()).S === 'end' && await page.isVisible('#result') && await page.isVisible('#scene .fin'), 'the machine works'); }
  expect(did.size === 8, 'all eight kinds by pictures'); expect((await page.$$('#talk li')).length === 3, 'three questions to talk over');

  /* ---------- the next machine: same book, someone else ---------- */
  await page.click('#levels2 [data-lv="1"]'); await page.click('#next'); s = await st(); expect(s.S === 'play' && s.G.code === code && s.G.level === 1 && s.M.parts.length === 4 && !(await page.$('#tries')), 'next machine, same book, other level');

  /* a mistake costs time, nothing more; then the time is up; then finish calmly */
  const wrong = async () => { const k = await ev(() => { const x = __appTest.s(), a = __appTest.solve(); if (x.M.parts[x.cur].k === 5) return 5; let b = JSON.parse(JSON.stringify(a)); if (typeof b === 'number') b = b ? 0 : 1; else if (b.every((v) => v === b[0])) b[0] = b[0] ? 0 : 1; else b = b.map((v, i) => b[(i + 1) % b.length]); if (JSON.stringify(a) === JSON.stringify(b)) b[0] = b[0] ? 0 : 1; x.act.v = b; document.getElementById('try').disabled = false; return x.M.parts[x.cur].k; }); if (k !== 5) return page.click('#try'); const at = await ev(() => __appTest.solve()); await page.click('#needle'); await page.waitForTimeout(650); await page.waitForFunction((at) => __appTest.s().act.v !== at, at); await page.click('#needle'); };
  const left = (await st()).G.left; await wrong(); s = await st(); expect(s.G.wrong === 1 && left - s.G.left >= 20000 && left - s.G.left < 32000 && !s.G.done.some(Boolean) && (await page.textContent('#msg')).includes('20'), 'normal: a mistake costs 20 seconds and says so');
  await ev(() => __appTest.hurry(300)); await page.waitForSelector('#calm'); expect((await st()).S === 'end' && !(await page.$('#result')), 'time is up: no blame, two ways on'); await page.click('#calm'); expect(await page.isVisible('#part') && !(await page.$('#clock')), 'the same machine without a clock');

  /* three tries */
  await ev(([c, i]) => __appTest.begin(c, 2, i), [code, ids[0]]); await wrong(); expect((await st()).G.tries === 2 && !(await page.$('#calm')), 'one try less'); await wrong(); await wrong(); expect(await page.isVisible('#calm'), 'after the third the round ends gently');

  /* ---------- gentle: one after the other, help, no clock, no limit ---------- */
  await ev((c) => __appTest.begin(c, 0, 5), await ev(() => FIXIT.code(77, 1))); expect(await page.isVisible('#say') && !(await page.$('#clock')) && await page.isDisabled('#pc-1'), 'gentle: help, no clock, one part at a time'); for (let i = 0; i < 5; i++) await wrong(); expect((await st()).S === 'play' && (await st()).G.wrong === 5, 'mistakes never end a gentle round');
  /* another language in the middle: the hand on the machine stays where it is */
  await ev(() => { let i = 0; while (FIXIT.machine(77, 1, 0, i).parts[0].k !== 0) i++; __appTest.begin(FIXIT.code(77, 1), 0, i); }); await page.click('#w-2'); await ev((l) => EDU.setLang(l), other); await page.waitForTimeout(150); expect((await page.getAttribute('#w-2', 'aria-pressed')) === 'true', 'the chosen wire stays chosen in ' + other); await ev((l) => EDU.setLang(l), lang);
  /* keys alone */
  await page.focus('#w-1'); await page.keyboard.press('Enter'); expect((await page.getAttribute('#w-1', 'aria-pressed')) === 'true' && await ev(() => document.activeElement.id === 'w-1'), 'keyboard: chosen, and the place is kept');

  /* ---------- pause, reload, resume ---------- */
  await page.click('#pause'); expect(!(await page.$('.plate')), 'a pause hides the machine'); await page.click('#resume'); const before = await st(); await page.reload(); await ready(page); expect(await page.isVisible('#again'), 'the machine waits after a reload'); await page.click('#back'); await page.click('#resume'); s = await st(); expect(s.G.id === before.G.id && JSON.stringify(s.M) === JSON.stringify(before.M), 'the same machine again'); await page.click('#leave');

  /* ---------- one phone for all ---------- */
  await page.click('#people [data-n="2"]'); await page.click('#levels [data-lv="1"]'); await page.click('#go'); await page.click('[data-way="one"]'); await page.click('#begin'); await page.click('#pass'); const stopped = (await st()).G.left; await page.waitForTimeout(700); expect(!(await page.$('.plate')) && !(await page.$('.step')) && (await st()).G.left === stopped, 'on its way: nothing to see, and the clock waits');
  await page.click('#show'); s = await st(); expect(await page.isVisible('[data-step="' + s.M.parts[s.cur].k + '-1"]') && !(await page.$('.plate')), 'the book opens at the right page, the machine is hidden'); await page.click('#passback'); await page.click('#show'); expect(await page.isVisible('.plate') && !(await page.$('.step')), 'back to the machine'); await page.click('#leave');

  /* ---------- on paper ---------- */
  await page.click('#go'); await page.click('[data-way="paper"]'); await ev(() => { window.print = () => { window.__printed = document.querySelectorAll('#paper .step').length; }; }); await page.click('#print'); expect(await ev(() => window.__printed) === 16, 'the whole book: 8 kinds, 2 steps'); await page.emulateMedia({ media: 'print' }); expect(await page.isVisible('#paper .step') && !(await page.isVisible('#view')) && await ev(() => getComputedStyle(document.querySelector('.f0')).fill === 'rgb(255, 255, 255)' && getComputedStyle(document.getElementById('defs')).display !== 'none'), 'on paper: only the book, black and white, with the patterns'); await page.emulateMedia({ media: null }); await ev(() => window.dispatchEvent(new Event('afterprint'))); expect(!(await page.$('#paper .step')), 'and away again');

  /* on paper a colour has its name too: the one who repairs may say only "red" */
  await page.click('#print'); expect(await ev(() => { const x = [...document.querySelectorAll('#paper .chipn small')]; return x.length > 20 && x.every((e) => e.textContent.trim()); }) && !(await page.$('#view .chipn')), 'the name of the colour stands under every pattern on paper'); await ev(() => window.dispatchEvent(new Event('afterprint')));

  /* ---------- the roles change: a helper takes over with the code of the book, the old mechanic takes the book ---------- */
  const base = page.url().split('#')[0].split('?')[0] + '?lang=' + lang; await book.goto('about:blank'); await book.goto(base + '#b=' + code + '-2'); await ready(book); await book.click('#takeb');
  expect(await book.isVisible('#levels3') && !(await book.$('.plate')) && await book.evaluate(() => __appTest.s().S === 'take'), 'the new mechanic chooses a level first, no clock runs yet'); await book.click('#quit2'); expect(await book.isVisible('.step'), 'and can go back to the book'); await book.click('#takeb'); await book.click('#levels3 [data-lv="1"]'); await book.click('#begin2');
  expect(await book.evaluate((c) => { const s = __appTest.s(); return s.S === 'play' && s.G.code === c && s.G.level === 1 && !location.hash; }, code) && await book.isVisible('.plate'), 'a machine for the same book');
  await page.bringToFront(); await ev(([c, i]) => { __appTest.s().cfg.way = 'phone'; __appTest.begin(c, 1, i); }, [code, ids[0]]); for (let i = 0; i < 4; i++) { if (await ev(() => __appTest.s().M.parts[__appTest.s().cur].k) === 5) { const at = await ev(() => __appTest.solve()); await page.click('#needle'); await page.waitForTimeout(650); await page.waitForFunction((at) => __appTest.s().act.v === at, at, { timeout: 25000, polling: 40 }); await page.click('#needle'); } else { await ev(() => { __appTest.s().act.v = __appTest.solve(); document.getElementById('try').disabled = false; }); await page.click('#try'); } }
  await page.click('#openb'); expect(await page.isVisible('#who-1') && page.url().includes('#b=' + code), 'the old mechanic opens the book at the end'); await page.click('#own');

  /* ---------- the book in a second tab never puts back what the machine has already reached ---------- */
  await ev(([c, i]) => __appTest.begin(c, 0, i), [code, ids[0]]); await book.bringToFront(); await book.goto('about:blank'); await book.goto(base + '#b=' + code + '-1'); await ready(book); await page.bringToFront();
  await ev(() => { __appTest.s().act.v = __appTest.solve(); document.getElementById('try').disabled = false; }); if (await page.$('#try')) await page.click('#try'); else { const at = await ev(() => __appTest.solve()); await page.click('#needle'); await page.waitForTimeout(650); await page.waitForFunction((at) => __appTest.s().act.v === at, at, { timeout: 25000, polling: 40 }); await page.click('#needle'); }
  await page.click('#leave'); await book.bringToFront(); await book.goto('about:blank'); await page.bringToFront(); expect(await ev(() => EDU.store('talk-and-fix').get('game').done.filter(Boolean).length) === 1, 'closing the book keeps the repaired part');
  /* a double tap on the needle is no answer */
  await ev(() => { let i = 0; while (FIXIT.machine(5, 1, 2, i).parts[0].k !== 5) i++; __appTest.begin(FIXIT.code(5, 1), 2, i); }); await page.dblclick('#needle'); s = await st(); expect(s.G.tries === 3 && s.act.on, 'a double tap on the needle costs no try'); await page.click('#leave'); await page.click('#go');

  /* ---------- damaged links and data ---------- */
  for (const h of ['#b=', '#b=123', '#b=<b>x</b>', '#b=%E0%A4%A']) { await book.goto('about:blank'); await book.goto(page.url().split('#')[0].split('?')[0] + '?lang=' + lang + h); await ready(book); expect(await book.isVisible('#err') && await book.isVisible('#go'), 'a damaged link says so and the game can start: ' + h); }
  await book.goto('about:blank'); await book.goto(page.url().split('#')[0].split('?')[0] + '?lang=' + lang + '#b=' + code + '-9'); await ready(book); expect(await book.isVisible('#who-4'), 'a helper who does not exist: choose again');
  for (const g of [{ code: 5 }, { code, level: 9, id: 1, done: [] }, { code, level: 1, id: 1, done: 'x' }, { code, level: 1, id: 1, done: [0, 0, 0, 0], left: 'x', tries: -3, spent: null }]) { await book.evaluate((g) => { EDU.store('talk-and-fix').set('game', g); EDU.store('talk-and-fix').set('cfg', [1]); }, g); await book.goto('about:blank'); await book.goto(page.url().split('#')[0].split('?')[0] + '?lang=' + lang); await ready(book); expect(await book.isVisible('#go'), 'damaged data does not break the page'); }

  /* ---------- a small, narrow phone in both languages: nothing wider than the screen ---------- */
  await book.setViewportSize({ width: 360, height: 640 }); await book.goto('about:blank'); await book.goto(page.url().split('#')[0].split('?')[0] + '?lang=' + other + '#b=' + code + '-0'); await ready(book); const wide = async (w) => expect(await book.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'fits 360 px: ' + w);
  for (let k = 0; k < 8; k++) { await book.evaluate((k) => document.getElementById('k-' + k).click(), k); await wide('page ' + k); } for (const id of ids) { await book.evaluate(([c, id]) => __appTest.begin(c, 2, id), [code, id]); for (let i = 0; i < 6; i++) { await book.evaluate((i) => { if (__appTest.s().cur !== i) document.getElementById('pc-' + i).click(); }, i); await wide('machine ' + i); } }
  await book.close(); await page.click('#begin'); await page.setViewportSize({ width: 390, height: 844 });
};
