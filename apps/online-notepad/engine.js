/* Online Notepad: names, search, undo, boxes, text files and backups. No page code here (window.NOTEPAD).
   A note is {t: text, c: made, m: changed, p: 1 = pinned, d: 0 or the time it went into the bin}. */
(function (root) {
  'use strict';
  /* one fifth of the room all tools of the site share. Words that are typed after that still find a place (GRACE); new notes and files do not */
  const LIMIT = 1000000, GRACE = 50000, DAY = 864e5, KEEP = 30 * DAY, BOX = '\u2610', DONE = '\u2611', HAS = /[\p{L}\p{N}]/u;
  const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), num = (v) => (typeof v === 'number' && v > 0 && v < 864e13 ? Math.floor(v) : 0), lines = (s) => s.replace(/\r\n?/g, '\n');

  /* what was saved is looked at again when it is read: another version or half a file must not stop the notepad */
  function clean(r, now) {
    if (!obj(r) || typeof r.t !== 'string' || !r.t.trim()) return null; now = now || Date.now(); const m = num(r.m) || now, c = num(r.c) || m;
    return { t: r.t.includes('\r') ? lines(r.t) : r.t, c, m, p: r.p ? 1 : 0, d: Math.min(num(r.d), now) };
  }
  const size = (r) => JSON.stringify(r).length;

  /* ---------- the name of a note is its first line with something in it ---------- */
  const cut = (s, n) => { const a = [...s.slice(0, n * 2 + 2)]; return a.length > n || s.length > n * 2 + 2 ? a.slice(0, n).join('') + '…' : s; }, flat = (s) => s.replace(/[\s\u2610\u2611]+/g, ' ').trim();
  function first(t) { let a = 0; while (a < t.length) { let b = t.indexOf('\n', a); if (b < 0) b = t.length; const s = flat(t.slice(a, Math.min(b, a + 400))); if (s) return { s, b }; a = b + 1; } return { s: '', b: t.length }; }
  const title = (t) => cut(first(t).s, 80), rest = (t) => cut(flat(t.slice(first(t).b, first(t).b + 600)), 120);
  /* the place where the first searched word stands */
  function around(t, q) { const w = words(q)[0]; if (!w) return rest(t); const m = rx(w).exec(t); if (!m) return rest(t); const a = Math.max(0, m.index - 30); return (a ? '…' : '') + cut(flat(t.slice(a, m.index + 300)), 120); }

  /* ---------- search ---------- */
  const fold = (s) => s.normalize('NFKC').toLocaleLowerCase(), words = (q) => fold(q).split(/\s+/).filter(Boolean), esc = (s) => s.replace(/[.*+?^${}()|[\]\\\/-]/g, (c) => (c === '-' || c === '/' ? c : '\\' + c));
  /* letters like ड़ can be written in two ways, as one sign or as ड and a dot: whichever was typed, both are found */
  const DOT = {}; for (const c of '\u0958\u0959\u095a\u095b\u095c\u095d\u095e\u095f\u09dc\u09dd\u09df\u0a33\u0a36\u0a59\u0a5a\u0a5b\u0a5e\u0b5c\u0b5d') DOT[c.normalize('NFD')] = c;
  const rx = (q, g) => new RegExp([...new Set([q, q.normalize('NFC'), q.normalize('NFD')])].map(esc).join('|').replace(/.[\u093c\u09bc\u0a3c\u0b3c]/g, (p) => (DOT[p] ? '(?:' + p + '|' + DOT[p] + ')' : p)), 'iu' + (g || ''));
  function find(t, q) { const out = []; if (!q) return out; const r = rx(q, 'g'); let m; while ((m = r.exec(t))) { out.push([m.index, m.index + m[0].length]); if (!m[0]) r.lastIndex++; } return out; }
  function swap(t, q, w) { let n = 0; return q ? { t: t.replace(rx(q, 'g'), () => { n++; return w; }), n } : { t, n }; }

  /* ---------- one change between two texts, and undo ---------- */
  function diff(a, b) {
    if (a === b) return null; const n = Math.min(a.length, b.length); let i = 0, j = 0; while (i < n && a.charCodeAt(i) === b.charCodeAt(i)) i++;
    while (j < n - i && a.charCodeAt(a.length - 1 - j) === b.charCodeAt(b.length - 1 - j)) j++;
    return { at: i, del: a.slice(i, a.length - j), ins: b.slice(i, b.length - j) };
  }
  const apply = (t, s) => t.slice(0, s.at) + s.ins + t.slice(s.at + s.del.length), back = (s) => ({ at: s.at, del: s.ins, ins: s.del });
  /* letters typed one after the other are one step; every other change is a step of its own */
  function history() {
    let U = [], R = [], room = 0; const len = (s) => s.del.length + s.ins.length + 40;
    return {
      push(s, typed, now) {
        if (!s) return; R.forEach((x) => { room -= len(x); }); R = []; const p = U[U.length - 1];
        if (p && typed && p.typed && now - p.last < 1200 && now - p.from < 8000) {
          const e = p.at + p.ins.length, was = len(p); let ok = false;
          if (s.at + s.del.length === e && s.del.length <= p.ins.length) { p.ins = p.ins.slice(0, p.ins.length - s.del.length) + s.ins; ok = true; } else if (!s.ins && !p.ins && s.at + s.del.length === p.at) { p.at = s.at; p.del = s.del + p.del; ok = true; }
          if (ok) { room += len(p) - was; p.last = now; if (!p.ins && !p.del) room -= len(U.pop()); return; }        /* a letter typed and taken away again is no step */
        }
        U.push({ at: s.at, del: s.del, ins: s.ins, typed: !!typed, last: now, from: now }); room += len(s); while (U.length > 1 && (U.length > 500 || room > 3e6)) room -= len(U.shift());
      },
      undo(t) { const s = U.pop(); if (!s) return null; s.typed = false; R.push(s); return { t: apply(t, back(s)), a: s.at + s.del.length }; },
      redo(t) { const s = R.pop(); if (!s) return null; U.push(s); return { t: apply(t, s), a: s.at + s.ins.length }; },
      /* back to a text that was there before, whatever was typed since; null when it is not in these steps */
      to(t, goal) { let x = { t, a: 0 }, n = 0; while (x.t !== goal && U.length) { x = this.undo(x.t); n++; } if (n && x.t === goal) return x; while (n--) x = this.redo(x.t); return null; },
      get can() { return [U.length > 0, R.length > 0]; }
    };
  }

  /* ---------- boxes to tick: no box, an empty one, a ticked one, no box ---------- */
  const LINE = /^([ \t]*)([\u2610\u2611])[ \u00a0]?/, from = (t, i) => t.lastIndexOf('\n', i - 1) + 1, to = (t, i) => { const e = t.indexOf('\n', i); return e < 0 ? t.length : e; };
  function box(t, a, b) {
    const s = from(t, a), e = to(t, b > a && t[b - 1] === '\n' ? b - 1 : b), L = t.slice(s, e).split('\n'), many = L.length > 1, one = L.find((x) => x.trim()) || L[0], m = LINE.exec(one), want = !m ? BOX : m[2] === BOX ? DONE : '';
    const N = L.map((x) => { if (many && !x.trim()) return x; const k = LINE.exec(x), ind = k ? k[1] : /^[ \t]*/.exec(x)[0], body = x.slice(k ? k[0].length : ind.length); return ind + (want ? want + ' ' : '') + body; });
    const v = t.slice(0, s) + N.join('\n') + t.slice(e), end = s + N.join('\n').length; if (many) return { t: v, a: s, b: end };
    const p = Math.max(s, Math.min(end, a + N[0].length - L[0].length)); return { t: v, a: p, b: p };
  }
  /* after Enter (p = the place behind the new line): a list goes on with an empty box; a box without words ends the list */
  function enter(t, p) {
    if (t[p - 1] !== '\n') return null; const s = from(t, p - 1), l = t.slice(s, p - 1), m = LINE.exec(l); if (!m) return null;
    if (!l.slice(m[0].length).trim()) return t.slice(p, to(t, p)).trim() ? null : { t: t.slice(0, s) + t.slice(p), a: s };
    const add = m[1] + BOX + ' '; return LINE.test(t.slice(p, to(t, p))) ? null : { t: t.slice(0, p) + add + t.slice(p), a: p + add.length };
  }
  /* a tap on the box itself ticks it */
  function tap(t, p) { const s = from(t, p), m = LINE.exec(t.slice(s, to(t, p))); if (!m) return null; const i = s + m[1].length; return p === i || p === i + 1 ? { t: t.slice(0, i) + (m[2] === BOX ? DONE : BOX) + t.slice(i + 1), a: s + m[0].length } : null; }

  /* ---------- text files, also old ones from Windows (UTF-16, Windows-1252) ---------- */
  function decode(u) {
    const as = (k, o) => new TextDecoder(k, o).decode(u); let s; if (u.length > 3 && u[0] === 0x50 && u[1] === 0x4b && u[2] < 9 && u[3] < 9) return null;        /* a ZIP: Word and Excel files too */
    if (u[0] === 0xff && u[1] === 0xfe) s = as('utf-16le'); else if (u[0] === 0xfe && u[1] === 0xff) s = as('utf-16be');
    else {
      const n = Math.min(u.length, 4000); let z = [0, 0]; for (let i = 0; i < n; i++) if (!u[i]) z[i % 2]++;
      if (n > 3 && z[1] > n * .15 && z[0] < n * .02) s = as('utf-16le'); else if (n > 3 && z[0] > n * .15 && z[1] < n * .02) s = as('utf-16be'); else try { s = as('utf-8', { fatal: true }); } catch (e) { s = as('windows-1252'); }
    }
    s = s.replace(/^\ufeff/, ''); let odd = 0; const n = Math.min(s.length, 1e5); for (let i = 0; i < n; i++) { const c = s.charCodeAt(i); if (!c) return null; if (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12) odd++; }
    return odd > 4 && odd > n * .002 ? null : lines(s);
  }
  /* letters outside plain English get the mark that tells old Windows programs how to read them; Windows ends its lines with two signs */
  const encode = (t, win) => (/[^\x00-\x7f]/.test(t) ? '\ufeff' : '') + (win ? t.replace(/\n/g, '\r\n') : t);
  function file(name, ext) { let s = [...name.replace(/[\\\/:*?"<>|\u0000-\u001f\u200b-\u200f\u202a-\u202e…]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, 50).join('').replace(/[. ]+$/, ''); if (!s) s = 'note'; if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s += '_'; return s + ext; }

  /* ---------- backup: a file adds, it never takes away ---------- */
  const pack = (all, now) => JSON.stringify({ app: 'online-notepad', v: 1, made: new Date(now).toISOString(), notes: all.map(([id, r]) => Object.assign({ id }, r)) });
  const isPack = (x) => obj(x) && x.app === 'online-notepad' && Array.isArray(x.notes);
  /* have: Map id -> note. Gives [id, note] pairs to write: what is not here yet, what differs (as a second note), and what only lay in the bin here */
  function merge(have, x, id) {
    const out = [], live = new Set(), gone = new Set(), used = new Set(have.keys()); have.forEach((r) => (r.d ? gone : live).add(r.t));
    x.notes.forEach((n) => {
      const r = clean(n); if (!r) return; const k = typeof n.id === 'string' && /^[a-z0-9]{4,24}$/.test(n.id) ? n.id : '', h = k && have.get(k);
      if (live.has(r.t)) return; if (h && h.d && !r.d && h.t === r.t) { out.push([k, r]); live.add(r.t); return; } if (r.d && gone.has(r.t)) return;
      const to = k && !used.has(k) ? k : id(); used.add(to); out.push([to, r]); (r.d ? gone : live).add(r.t);
    }); return out;
  }

  /* ---------- numbers: words, and letters as the eye sees them (कि is one). In slices, so that a long note never stops the typing ---------- */
  function* count(t) {
    let sg = null; try { sg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); } catch (e) { } let w = 0, c = 0, a = 0;
    while (a < t.length) {
      let b = Math.min(t.length, a + 6000); while (b < t.length && b < a + 60000 && !/\s/.test(t[b])) b++; const s = t.slice(a, b); a = b;
      for (const x of s.split(/\s+/)) if (x && HAS.test(x)) w++; const v = s.replace(/[\r\n]/g, ''); if (/^[\x00-\x7f]*$/.test(v)) c += v.length; else if (sg) for (const x of sg.segment(v)) c += x.segment ? 1 : 0; else c += (v.match(/\P{M}/gu) || []).length;
      yield { w, c };
    }
    yield { w, c };
  }

  root.NOTEPAD = { LIMIT, GRACE, KEEP, DAY, BOX, DONE, clean, size, title, rest, around, fold, words, find, swap, diff, apply, back, history, box, enter, tap, decode, encode, file, pack, isPack, merge, count };
})(typeof window === 'undefined' ? globalThis : window);
