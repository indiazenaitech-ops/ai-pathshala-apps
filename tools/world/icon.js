/* The icon and the share picture of the world version: node tools/world/icon.js draws them into tools/world/img/ (run it after a change of the drawing or the name). */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('../node_modules/playwright-core'), W = require('./index');
/* a globe and a spanner */
const icon = (r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f6675"/><stop offset="1" stop-color="#052b33"/></linearGradient></defs>
<rect width="512" height="512" rx="${r}" fill="url(#b)"/><g fill="none" stroke="#7fe9f2" stroke-width="20"><circle cx="256" cy="256" r="164"/><ellipse cx="256" cy="256" rx="72" ry="164"/><path d="M92 256h328M116 174h280M116 338h280"/></g>
<g transform="rotate(45 256 256)"><path id="s" d="M216 74 v64 l40 28 40-28 V74 a92 92 0 0 1 14 166 V352 a54 54 0 1 1 -108 0 V240 A92 92 0 0 1 216 74z" fill="#ff8a3c" stroke="#052b33" stroke-width="20" stroke-linejoin="round"/><circle cx="256" cy="352" r="22" fill="#052b33"/></g></svg>`;
const og = n => `<body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;color:#fff;font-family:'Segoe UI',system-ui,sans-serif;background:radial-gradient(circle at 85% 15%,#14505d,#07161b 62%)"><div style="flex:none;width:270px;height:270px">${icon(112)}</div>
<div><div style="font-size:82px;font-weight:300;line-height:1.08">${W.NAME}</div><div style="font-size:32px;margin-top:10px;color:#7fe9f2">${W.FULL.slice(W.NAME.length + 1)}</div><div style="font-size:36px;margin-top:22px;color:#ffb27d;font-weight:600">The complete toolbox: ${n} free tools</div><div style="font-size:30px;margin-top:12px;color:#c9dade;line-height:1.4">For work, study, home and play.<br>No sign-up. No ads. Your files stay on your device.</div></div></body>`;
(async () => {
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), p = await b.newPage(), out = path.join(__dirname, 'img');
  fs.writeFileSync(path.join(out, 'icon.svg'), icon(112).replace(' width="100%" height="100%"', '').replace(' id="s"', ''));
  for (const [name, s, r] of [['icon-32', 32, 112], ['icon-96', 96, 112], ['icon-192', 192, 112], ['icon-512', 512, 112], ['icon-maskable-512', 512, 0]]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0;width:${s}px;height:${s}px">${icon(r)}</body>`); await p.screenshot({ path: path.join(out, name + '.png'), omitBackground: true }); }
  await p.setViewportSize({ width: 1200, height: 630 }); await p.setContent(og(process.argv[2] || '190+')); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'og.png') }); await b.close(); console.log('icons and share picture drawn');
})();
