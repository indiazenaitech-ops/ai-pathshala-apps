/* The page about the apps that need no screen: /voice-apps/ and <lang>/voice-apps/. Texts: <lang>.json here; the names of the apps and what each one can do come from ai/js/vapps/words/<lang>.js, so the page always says what the apps say.
   Built by tools/build_voice_apps.js; linked from the assistant (More), the tools in APPS and the site map. */
'use strict'; const fs = require('fs'), path = require('path'), { LANGS } = require('../site_blocks');
const DIR = 'voice-apps/', T = {}; for (const l of LANGS) { const f = path.join(__dirname, l + '.json'); if (fs.existsSync(f)) T[l] = JSON.parse(fs.readFileSync(f, 'utf8')); }
/* tools whose page gives a link to it */
const APPS = ['audio-recorder-trimmer', 'voice-to-text', 'application-letter-writer', 'renewal-reminder', 'hand-cricket', 'class-timer', 'emergency-card', 'speech-lab', 'talk-and-fix'];
module.exports = { DIR, T, APPS, pathOf: l => (l === 'en' ? '' : l + '/') + DIR };
