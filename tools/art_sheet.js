#!/usr/bin/env node
/* node tools/art_sheet.js <category> [slug,slug]      a picture of the tools' drawings (shared/art/<category>.js), three moments of each, on the card's glass and on a light tile:
   tools/shots/art/<category>.png (or <category>-pick.png with slugs). Also checks them: every tool has one, none stands still, none runs out of its square, none is empty, not even for a moment.
   node tools/art_sheet.js --check     only the check, all categories */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), { chromium } = require('playwright-core');
(async () => {
  global.window = {}; require(path.join(R, 'catalog.js')); const all = window.APP_CATALOG || window.CATALOG || Object.values(window)[0], cats = {}; (Array.isArray(all) ? all : all.apps || Object.values(all)).forEach(a => (cats[a.category || a.cat] = cats[a.category || a.cat] || []).push(a.slug));
  const { HOLO } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(R, 'ai/js/holo.js'), 'utf8').match(/export const HOLO = \{[\s\S]*?\n\};/)[0]));
  const arg = process.argv[2], only = process.argv[3] && process.argv[3].split(','), list = arg === '--check' ? Object.keys(cats) : [arg]; if (!cats[arg] && arg !== '--check') { console.log('categories: ' + Object.keys(cats).join(' ')); process.exit(1); }
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true }), p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.setContent('<body style="margin:0;background:#07090c"></body>'); await p.addScriptTag({ content: fs.readFileSync(path.join(R, 'shared/art.js'), 'utf8') });
  let wrong = 0, n = 0; const outDir = path.join(R, 'tools/shots/art'); fs.mkdirSync(outDir, { recursive: true });
  for (const cat of list) {
    const file = path.join(R, 'shared/art', cat + '.js'); if (fs.existsSync(file)) { try { await p.addScriptTag({ content: fs.readFileSync(file, 'utf8') }); } catch (e) { console.log('WRONG ' + cat + ': ' + e.message); wrong++; } }
    const slugs = cats[cat].filter(s => !only || only.includes(s));
    const res = await p.evaluate(({ slugs, color, sheet }) => {
      EDU_ART.strict = true; document.body.textContent = ''; const out = []; document.body.style.cssText = 'margin:0;background:#07090c;display:grid;grid-template-columns:repeat(2,1fr);align-content:start;gap:8px;padding:8px;width:1484px;color:#fff;font:600 13px system-ui';
      for (const s of slugs) {
        const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }), bad = []; if (!EDU_ART.has(s)) { out.push([s, ['no drawing']]); continue; }
        let sums = [], edge = 0, ink = 0; try { for (let i = 0; i < 24; i++) { EDU_ART.paint(c, s, .37 + i * .83, color); const d = x.getImageData(0, 0, 128, 128).data; let h = 0, k = 0, e = 0; for (let j = 3; j < d.length; j += 4) if (d[j] > 90) { k++; h = (h * 31 + j * d[j]) % 1e9; const q = j >> 2, X = q % 128, Y = q >> 7; if (X < 2 || Y < 2 || X > 125 || Y > 125) e++; } sums.push(h); ink = Math.max(ink, k); edge = Math.max(edge, e); } } catch (e) { bad.push(e.message); } const cc = document.createElement('canvas'); cc.width = cc.height = 288; let cost = performance.now(); try { for (let i = 0; i < 40; i++) EDU_ART.paint(cc, s, i * .21, color); } catch (e) { } cost = (performance.now() - cost) / 40;
        const all = []; try { for (let i = 0; i < 100; i++) { EDU_ART.paint(c, s, i * .17, color); const d = x.getImageData(0, 0, 128, 128).data; let k = 0; for (let j = 3; j < d.length; j += 4) if (d[j] > 40) k++; all.push(k); } } catch (e) { } all.sort((a, b) => a - b); if (all[0] < all[50] * .08) bad.push('empty for a moment (a tile may rest there)');
        if (new Set(sums).size < 8) bad.push('hardly moves (' + new Set(sums).size + ' of 24 moments differ)'); if (ink < 500) bad.push('almost empty (' + ink + ')'); if (edge > 3) bad.push('runs out of its square (' + edge + ')'); if (cost > 1.2) bad.push('slow: ' + cost.toFixed(1) + ' ms'); out.push([s, bad]);
        if (sheet) { const w = document.createElement('div'); w.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:2px;border:1px solid #2a3038;border-radius:10px;padding:4px'; w.innerHTML = '<span style="grid-column:1/-1">' + s + '</span>';
          [1.1, 2.6, 4.7, 2.6].forEach((t, i) => { const v = document.createElement('canvas'); v.width = v.height = 236; v.style.cssText = 'width:100%;border-radius:8px;background:' + (i === 3 ? '#fbf9f4' : 'linear-gradient(#0a1016,#0f1a20)'); try { EDU_ART.paint(v, s, t, color, i === 3); } catch (e) { } w.append(v); }); document.body.append(w); }
      } return out;
    }, { slugs, color: HOLO[cat], sheet: arg !== '--check' });
    res.forEach(([s, bad]) => { n++; if (bad.length) { wrong++; console.log('WRONG ' + cat + '/' + s + ': ' + bad.join('; ')); } });
    if (arg !== '--check') { const f = path.join(outDir, cat + (only ? '-pick' : '') + '.png'); await p.screenshot({ path: f, fullPage: true }); console.log('picture: ' + f); }
  }
  console.log(n + ' drawings looked at, ' + wrong + ' wrong'); await b.close(); process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(2); });
