'use strict';
/* put a finished file in the place of the old one; Windows refuses for a moment while another program reads the old one, so ask again for up to 5 seconds */
const fs = require('fs');
module.exports = (tmp, file) => { for (let i = 0; ; i++) { try { return fs.renameSync(tmp, file); } catch (e) { if (i >= 25 || !/^(EPERM|EACCES|EBUSY)$/.test(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); } } };
