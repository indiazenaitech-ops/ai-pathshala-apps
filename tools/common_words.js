/* The words every page shares (EDU.COMMON in shared/edu.js), for the page builders. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), B = { ROOT: path.resolve(__dirname, '..') };
module.exports = (() => {
  const no = () => { }, el = { setAttribute: no, getAttribute: () => null, removeAttribute: no, style: { setProperty: no }, appendChild: no, classList: { add: no } };
  const sb = { document: { currentScript: null, documentElement: el, createElement: () => el, addEventListener: no, head: el, body: el, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    navigator: { languages: ['en'] }, location: { search: '', href: 'http://localhost/', protocol: 'http:' }, localStorage: { getItem: () => null, setItem: no, removeItem: no }, URLSearchParams, console };
  sb.window = sb.self = sb; vm.runInNewContext(fs.readFileSync(path.join(B.ROOT, 'shared', 'edu.js'), 'utf8'), sb); return sb.EDU.COMMON;
})();
