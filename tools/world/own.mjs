/* The talking start page of the second site (toolsforeveryone.ai): what is different there from our own home page. The page, its cards, menu and movement are the same files (ai/js, ai/app.css, tools/ai-page.html);
   each of them asks SITE (ai/js/own.js, null at apnipathshala.ai) where the two sites differ. tools/build_world_site.js writes this file there as ai/js/own.js, with the name, the address and the usual country.
   It also runs in Node, where the same texts are written into the page's HTML. Check: node tools/tests/_world_site.check.js --part start */
const KEPT = r => !!r && r.c !== 'IN' && /^[A-Z]{2}$/.test(r.c) && /^[A-Z]{3}$/.test(r.cur) && /^en-[A-Z]{2}$/.test(r.tag) && /^\d{1,4}$/.test(r.tel) && typeof r.n === 'string' && typeof r.s === 'string' && !!r.s && r.s.length < 6 && !/[<>&"\d]/.test(r.s);
/* kinds of English a browser can listen to */
const EARS = ['en-US', 'en-GB', 'en-AU', 'en-CA', 'en-NZ', 'en-IE', 'en-ZA', 'en-PH', 'en-NG', 'en-KE', 'en-GH', 'en-TZ', 'en-SG'];
/* one spelling for both kinds of English, so that "color" finds "colour" */
const SPELL = [[/\b(?:blank|empty|printable) (resumes?|cv)\b/g, '$1'], [/\b(resumes?|cv)( template)? (?:to print|to fill in|printable)$/, '$1$2'], [/\bcolor/g, 'colour'], [/\bfavorite/g, 'favourite'], [/\bgray/g, 'grey'], [/\bcenter/g, 'centre'], [/\b(organ|summar|real|recogn|minim|maxim|random)iz/g, '$1is'], [/\banalyz/g, 'analys'], [/\bjewelry\b/g, 'jewellery'], [/\btheater\b/g, 'theatre'], [/\bflier/g, 'flyer']];

export function make({ name, url, usual }) {
  const here = typeof window !== 'undefined';
  const kept = () => { if (!here) return null; try { const r = JSON.parse(localStorage.getItem('edu.region')); return KEPT(r) ? r : null; } catch (e) { return null; } };
  const region = () => kept() || usual, tag = () => region().tag, R = () => (here ? window.EDU_REGION : null);
  /* the same rules as curOf() and money() in shared/edu.js */
  const curOf = r => r.s + (/[A-Za-z.]$/.test(r.s) && !/^(R|R\$)$/.test(r.s) ? '\u00a0' : '');
  const amount = (n, r) => { const d = r.d === undefined ? 2 : r.d, v = Math.round(n * 10 ** d) / 10 ** d; return curOf(r) + Math.abs(v).toLocaleString(r.tag, { minimumFractionDigits: Number.isInteger(v) ? 0 : d, maximumFractionDigits: d }); };
  const money = n => (n < 0 ? '-' : '') + amount(n, region());
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), day = d => d.toLocaleDateString(tag(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  /* what the money of the chosen country is called: "euros" */
  const spoken = () => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: region().cur, currencyDisplay: 'name', maximumFractionDigits: 0 }).formatToParts(5).find(p => p.type === 'currency').value.replace(/^US /, ''); } catch (e) { return region().cur; } };
  const last = () => spoken().split(' ').pop().toLowerCase();
  if (here && !window.EDU) window.EDU = { own: { url }, get region() { return region(); } };

  return {
    name, url, tag, money,
    read: s => { s = s.toLowerCase(); for (const [a, b] of SPELL) s = s.replace(a, b); return s; },
    /* signs and words for money in a question; "pounds" stays a weight, except where people pay with it and a number of them is meant to be paid */
    cash(s, to) {
      s = String(s).replace(/(\d+)\s?(dollars?|euros?|pounds?|bucks)\s(?:and\s)?(\d\d)(?=\s*(?:cents?|pence|p)\b|\s*$|\s+(?:for|on|at|from|to)\b)(?:\s*(?:cents?|pence|p)\b)?/gi, '$1.$3 $2');        /* 8 dollars 50 */
      const w = last(), own = /^[a-z]{3,}$/.test(w) && !/^pounds?$/.test(w) ? '|' + esc(w.replace(/s$/, '')) + 's?' : '';
      return String(s).replace(new RegExp('[$€£¥₹₩₦₱₫₺₽₪]|(?:^|\\b)' + esc(region().s.trim()) + '(?=\\s?\\d)', 'g'), to).replace(new RegExp('\\b(?:dollars?|bucks|euros?|usd|eur|gbp|' + region().cur.toLowerCase() + own + ')\\b', 'gi'), to);
    },
    /* 3/4/2027: April or March, as the country writes it */
    mdy: () => { const p = new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(2027, 0, 25)).map(x => x.type); return p.indexOf('month') < p.indexOf('day') && p.indexOf('year') > p.indexOf('day'); },
    ear() { const t = tag(); if (EARS.includes(t) && kept()) return t; const l = here ? navigator.language || '' : ''; return EARS.includes(l) ? l : 'en-US'; },
    /* numbers and money the way a voice reads them: "€1.234,50" is "1234.50 euros" */
    aloud(text) {
      const f = new Intl.NumberFormat(tag()).formatToParts(12345678.9), g = (f.find(p => p.type === 'group') || {}).value || ',', d = (f.find(p => p.type === 'decimal') || {}).value || '.';
      const one = '\\d{1,3}(?:' + esc(g) + '\\d{2,3})+(?:' + esc(d) + '\\d+)?|\\d+(?:' + esc(d) + '\\d+)?', plain = n => n.split(g).join('').replace(d, '.');
      return text.replace(new RegExp(esc(region().s.trim()) + '\\s?(' + one + ')', 'g'), (m, n) => plain(n) + ' ' + spoken()).replace(new RegExp('(^|[^\\d.,])(' + one + ')(?![\\d])', 'g'), (m, a, n) => a + plain(n));
    },
    /* there is no invoice tool there: the closest one makes quotations, not bills to share */
    same: { invoice: ['quotation', 'quote'] },
    glyphs: ['A', 'b', '7', '&', 'G', '+', 'e', '?', 'R', '%', 'k', '3', 'S', '@', 'n', '='],
    thumb: id => '/shared/img/lessons/' + id + '.webp',
    /* where the assistant may lead besides the tools */
    pages: { about: 'about/', contact: 'about/', privacy: 'privacy/', terms: 'terms/' },
    english: 'This site speaks English only. What do you need to get done?',

    /* ---- the country: suggested from the clock of the device, kept only when somebody chooses ---- */
    offer() { const r = R(), g = r && r.guess(); if (!g || kept() || g.c === usual.c) return null; return { c: g.c, label: g.c === 'IN' ? 'I am in India' : 'Use ' + g.s.trim() + ' (' + g.n + ')' }; },
    choose(code) { const r = R(); if (!r) return ''; if (code === 'IN') { r.go('IN'); return ''; } return r.set(code) ? 'Saved. The tools now use ' + r.BY[code].n + ': ' + amount(1234.5, r.BY[code]) + '.' : 'This browser does not allow saving, so the choice cannot be kept.'; },
    fill(box) { const r = R(); if (!r) return; const g = r.guess(), k = kept(); r.fill(box, k ? k.c : g ? g.c : usual.c); },
    looks(code) {
      const r = R() && R().BY[code]; if (!r) return ''; if (code === 'IN') return 'India has a site of its own, with more tools and in 12 languages. The button takes you there.';
      return 'Amounts look like ' + amount(1234.5, r) + ', dates like ' + new Date().toLocaleDateString(r.tag, { day: 'numeric', month: 'long', year: 'numeric' }) + '. The choice stays on this device; we do not look up where you are.';
    },

    /* ---- the texts ---- */
    patch(en) {
      const tax = w => ({ tip: 'tip', gratuity: 'gratuity', tax: 'tax' })[w] || String(w || 'tax').toUpperCase();
      Object.assign(en.ui, {
        loc: 'Use this country', loc_wait: '', loc_no: '', langs_h: 'Your country', learn_p: 'Full lessons in plain language, free on the YouTube channel of AI Pathshala, the team behind this site.',
        course: 'Try AI with your own hands', course_p: 'Small labs that run in your browser: train a model, look inside a chatbot, find out how AI sees.', more_h: name, more_p: 'By AI Pathshala. The complete toolbox: {n} free tools for work, study, home and play. No sign-up, no ads. Your files stay on your device.',
        about: 'About and contact', terms: 'Terms', voice_note: 'Speech is turned into text by your browser, which may use its maker’s online service. Everything else happens on this device.', app_name: name + ' Assistant',
        page_desc: 'Say or type what you need and get the right free tool: PDF, photo, split a bill, loan, letters, games and more. No sign-up, no ads.'
      });
      en.faq = [
        ['What can I ask it?', 'Tell it the job in your own words, such as “split a bill” or “make my PDF smaller”, and it brings the right tool from {n}. It also works out percentages, tips, tax, loan payments and age, converts units, and finds video lessons on AI.'],
        ['Is this like ChatGPT?', 'No. It is a small helper that runs inside this page. It matches your words to our tools and lessons and does sums. It does not write essays or answer general questions.'],
        ['Which languages does it understand?', 'English. Some tools, such as the letter writer and the word games, also work with other languages.'],
        ['Does it cost anything?', 'No. The assistant and all the tools are free, with no sign-up and no ads.'],
        ['Is my voice recorded?', 'We never receive or keep your voice. Your browser turns speech into text, and some browsers, such as Chrome, use their maker’s online service for that. You can always type instead.'],
        ['Where do my files go?', 'Nowhere. The tools run in your browser, on your own device. Some fetch a free code library, a font or an AI model from the internet the first time; your files and texts are not sent.'],
        ['Do the tools know the tax and law of my country?', 'No. You type the tax rate yourself, and letters and papers are general examples. For anything legal, ask someone who knows the rules where you live.'],
        ['Who makes this?', 'The team of AI Pathshala, a free tool library from India in 12 languages. This is its edition for the rest of the world.']
      ];
      return Object.assign(en, {
        rupees: spoken(), try: ['Split a bill', '15% tip on 84', 'Make my PDF smaller', '5 miles in km', 'Surprise me'],
        empty: 'Tell me the job, for example: split a bill.', unknown: 'I do not have a tool for that yet. Tell me the job in a few words, like “split a bill” or “resize a photo”.',
        who: 'I am the assistant of ' + name + '. I run inside this page. I find the right free tool, do quick sums, and point you to a lesson.',
        can: () => 'Tell me a job and I will find the right tool. I also work out percentages, tips, tax, loan payments and age, and I can show you lessons on AI.', course: 'Here are the AI labs. Pick one and try it.',
        time: d => 'It is ' + d.toLocaleTimeString(tag(), { hour: 'numeric', minute: '2-digit' }) + '.', date: d => 'Today is ' + day(d) + '.',
        gstAdd: (r, a, x, t, g, w) => (/^(tip|gratuity)$/.test(w) ? 'A ' + r + '% ' + w : r + '% ' + tax(w)) + ' on ' + a + ' is ' + x + '. The total is ' + t + '.', gstOut: (r, a, b, x) => a + ' with ' + r + '% tax inside is ' + b + ' plus ' + x + ' tax.',
        emi: (p, r, n, e, i) => 'For ' + p + ' at ' + r + '% over ' + n + ' months, the monthly payment is ' + e + '. You pay ' + i + ' in interest.'
      });
    },
    /* the spoken answers (ai/js/facts/en.js): without India's holidays, helplines and land measures. `data`: ai/data/facts-en.json, already without them */
    facts(w, data) {
      const have = new Set(data.hol.map(x => x[0])), W = w.words;
      for (const k in W) if (/^h:/.test(k) || ['hol', 'line', 'u:tola', 'u:cent', 'u:guntha'].includes(k) || (/^f:/.test(k) && !have.has(k.slice(2)))) delete W[k];
      W.rs = 'rs|money|bucks|dollar|dollars|euro|euros'; W['f:val'] = 'valentines day|valentine day|valentines|valentine'; W['f:hal'] = 'halloween'; W._ = W._.replace('|india|indian', ''); W['z:Asia/Kolkata'] = 'india|new delhi|delhi|mumbai|bangalore|bengaluru';
      /* the day before the month or after it, as the chosen country writes it */
      const mdy = this.mdy; for (const [k, a, b] of [['date', '{day}, {month} {d}, {y}', '{day}, {d} {month} {y}'], ['short', '{month} {d}, {y}', '{d} {month} {y}']]) Object.defineProperty(w.say, k, { get: () => (mdy() ? a : b), enumerable: true, configurable: true });
      w.say.help = 'You can ask: What day is it tomorrow? When is Easter? What is a 15% tip on 84? 5 kilometres in miles. The table of 7. You can also name a job, such as split a bill, and I tell you the tool for it. Say “repeat” to hear an answer again, “slower” or “faster” for my speed, and “close” to leave this mode.';
      return w;
    }
  };
}
