#!/usr/bin/env node
/* Writes the tunes of shared/music.js as WAV files to listen to: node tools/music_wav.js [ids] [--turn 0..4] [--out folder]   (default: tools/reports/music/) */
'use strict';
const fs = require('fs'), path = require('path'), M = require('../shared/music.js'), arg = process.argv.slice(2);
const opt = (k, d) => { const i = arg.indexOf('--' + k); return i < 0 ? d : arg.splice(i, 2)[1]; };
const turn = +opt('turn', 0), out = opt('out', path.join(__dirname, 'reports/music')); fs.mkdirSync(out, { recursive: true });
for (const id of arg.length ? arg : Object.keys(M.TUNES)) {
  const t0 = Date.now(), r = M.render(id, turn), n = r.left.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(r.rate, 24); b.writeUInt32LE(r.rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r.left[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r.right[i])) * 32767), 46 + i * 4); }
  const f = path.join(out, id + (turn ? '-' + turn : '') + '.wav'); fs.writeFileSync(f, b); console.log(id.padEnd(10), r.seconds.toFixed(1) + ' s', 'mixed in', Date.now() - t0, 'ms', f);
}
