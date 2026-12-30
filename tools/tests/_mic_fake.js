/* A stand-in for the browser's recogniser and voice, for p.addInitScript(fake, codes): used by _ai_only.check.js and _world_site.check.js */
/* __hear: what the recogniser will hear, one entry for each time it is started: 'words', ['first guess', 'second guess'] or {error: 'no-speech'}.
   __said: every sentence spoken, [language, text, rate]; __slow: how long one sentence takes (ms) */
module.exports = codes => {
  window.__hear = []; window.__rec = []; window.__said = []; window.__slow = 25; window.__cancel = 0;
  class R {
    start() { const turn = window.__hear.shift() || { error: 'no-speech' }; window.__rec.push(this.lang); this.timers = []; const at = (ms, f) => this.timers.push(setTimeout(() => { if (!this.dead) f(); }, ms)); at(10, () => this.onstart && this.onstart());
      if (turn.error) return at(400, () => { this.onerror({ error: turn.error }); this.end(); });
      const g = [].concat(turn); at(350, () => this.onresult({ results: [Object.assign([{ transcript: g[0].split(' ')[0] }], { isFinal: false })] })); at(600, () => { this.onresult({ results: [Object.assign(g.map(t => ({ transcript: t })), { isFinal: true })] }); if (!this.continuous) at(60, () => this.end()); }); }
    end() { if (this.dead) return; this.dead = true; this.onend && this.onend(); } stop() { setTimeout(() => this.end(), 40); } abort() { this.dead = true; this.timers.forEach(clearTimeout); } }
  window.SpeechRecognition = window.webkitSpeechRecognition = R;
  const line = []; let now = null; const next = () => { if (now || !line.length) return; now = line.shift(); const me = now; if (now.volume !== 0) window.__said.push([now.lang, now.text, now.rate]); setTimeout(() => { if (now !== me) return; now = null; me.onend && me.onend({}); next(); }, window.__slow); };
  const s = { get speaking() { return !!now; }, pending: false, getVoices: () => codes.map(c => ({ lang: c + '-IN', name: c, localService: true, default: false })), addEventListener() { }, resume() { }, pause() { }, cancel() { window.__cancel++; line.length = 0; const old = now; now = null; if (old && old.onerror) setTimeout(() => old.onerror({ error: 'canceled' }), 0); }, speak(u) { line.push(u); next(); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s }); window.SpeechSynthesisUtterance = function (t) { this.text = t; this.volume = 1; this.rate = 1; this.lang = ''; };
};
