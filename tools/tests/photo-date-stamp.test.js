/* Interaction test for Photo with Date & Place Stamp (run by tools/verify.js in en and hi).
   The photo files are made here: a small JPEG drawn by the browser plus an EXIF block written byte by byte the way six kinds of phones lay it out
   (byte order, which tags, where the block stands). They are imitations, not files from real phones.
   1 sample, 2 the six files (dates, places in the south and west, accuracy), 3 no date and no place: typing, "typed by hand" on the picture and no way to
   switch it off or to type over a value of the photo, 4 a photo lying on its side, a HEIC file, a broken file, a text file, 5 the camera with a refused, a weak
   (2 km) and a good position, 6 bright and dark pictures, Urdu lines, long names, letters large enough at 640 px, 7 saving 100 photos, stop, names,
   8 what is kept after a reload, 9 the faults a second tester found (a wrong file, Done straight after the shutter, a page left open overnight, saving while
   photos are still being read ...), 10 sharing on a phone, 11 nothing was sent anywhere. */
const fs = require('fs');

/* ------------------------------------------------ EXIF, written byte by byte */
function tiff(o) {
  const le = !!o.le, parts = [], u16 = (n) => { const b = Buffer.alloc(2); le ? b.writeUInt16LE(n) : b.writeUInt16BE(n); return b; }, u32 = (n) => { const b = Buffer.alloc(4); le ? b.writeUInt32LE(n) : b.writeUInt32BE(n); return b; };
  const asc = (tag, s) => ({ tag, type: 2, count: s.length + 1, data: Buffer.from(s + '\0', 'latin1') });
  const short = (tag, n) => ({ tag, type: 3, count: 1, data: u16(n) });
  const long = (tag, n) => ({ tag, type: 4, count: 1, data: u32(n) });
  const rat = (tag, list) => ({ tag, type: 5, count: list.length, data: Buffer.concat(list.map(([a, b]) => Buffer.concat([u32(a), u32(b)]))) });
  /* degrees as three fractions: whole degrees, whole minutes, seconds with four decimals (or, "dm": minutes with decimals and no seconds) */
  const dms = (v) => { v = Math.abs(v); const d = Math.floor(v), m = Math.floor((v - d) * 60), s = ((v - d) * 60 - m) * 60; return o.dm ? [[d, 1], [Math.round((v - d) * 60 * 1e6), 1e6], [0, 1]] : [[d, 1], [m, 1], [Math.round(s * 1e4), 1e4]]; };
  const ifd = (list, at) => {
    list.sort((a, b) => a.tag - b.tag);
    const head = 2 + list.length * 12 + 4; let extra = Buffer.alloc(0); const rows = [];
    for (const e of list) {
      let val = e.data;
      if (val.length > 4) { const pos = at + head + extra.length; extra = Buffer.concat([extra, val, Buffer.alloc(val.length % 2)]); val = u32(pos); } else val = Buffer.concat([val, Buffer.alloc(4 - val.length)]);
      rows.push(Buffer.concat([u16(e.tag), u16(e.type), u32(e.count), val]));
    }
    return Buffer.concat([u16(list.length), ...rows, u32(0), extra]);
  };
  const exif = [], gps = [], main = (ex, gp) => {
    const l = [asc(0x010F, o.make || 'Phone'), asc(0x0110, o.model || 'Model'), asc(0x0132, o.changed || '2030:01:01 00:00:00')];
    if (o.turn) l.push(short(0x0112, o.turn));
    l.push(long(0x8769, ex)); if (gps.length) l.push(long(0x8825, gp));
    return l;
  };
  if (o.date) exif.push(asc(0x9003, o.date));
  if (o.stored) exif.push(asc(0x9004, o.stored));
  if (o.off) exif.push(asc(0x9011, o.off));
  if (o.note) exif.push({ tag: 0x927C, type: 7, count: o.note, data: Buffer.alloc(o.note, 7) });
  if (!exif.length) exif.push(short(0x9209, 0));
  if (o.lat !== undefined) {
    gps.push(asc(1, o.lat < 0 ? 'S' : 'N'), rat(2, dms(o.lat)), asc(3, o.lng < 0 ? 'W' : 'E'), rat(4, dms(o.lng)));
    if (o.acc) gps.push(rat(0x1F, [[Math.round(o.acc * 100), 100]]));
  }
  if (o.zero) gps.push(asc(1, 'N'), rat(2, [[0, 1], [0, 1], [0, 1]]), asc(3, 'E'), rat(4, [[0, 1], [0, 1], [0, 1]]));
  const a = 8, n1 = ifd(main(0, 0), a).length, b = a + n1, n2 = ifd(exif, b).length, c = b + n2;
  parts.push(le ? Buffer.from('II') : Buffer.from('MM'), u16(42), u32(8), ifd(main(b, c), a), ifd(exif, b)); if (gps.length) parts.push(ifd(gps, c));
  return Buffer.concat(parts);
}
const seg = (id, data) => { const h = Buffer.from([0xFF, id, 0, 0]); h.writeUInt16BE(data.length + 2, 2); return Buffer.concat([h, data]); };
/* the block goes in front of the picture data; "before" = other blocks that some phones put first */
function photo(plain, o, before) {
  const t = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff(o)]);
  let rest = plain.subarray(2);
  return Buffer.concat([plain.subarray(0, 2), ...(before || []), seg(0xE1, t), rest]);
}
function box(id, ...data) { const d = Buffer.concat(data), h = Buffer.alloc(8); h.writeUInt32BE(d.length + 8); h.write(id, 4, 'latin1'); return Buffer.concat([h, d]); }
function heic(o) {
  const t = Buffer.concat([Buffer.from([0, 0, 0, 6]), Buffer.from('Exif\0\0', 'latin1'), tiff(o)]);
  const u16 = (n) => Buffer.from([n >> 8, n & 255]), u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const infe = (id, type) => box('infe', Buffer.from([2, 0, 0, 0]), u16(id), u16(0), Buffer.from(type + '\0', 'latin1'));
  const ftyp = box('ftyp', Buffer.from('heic\0\0\0\0mif1heic', 'latin1'));
  const make = (at) => box('meta', u32(0), box('hdlr', u32(0), u32(0), Buffer.from('pict', 'latin1'), Buffer.alloc(13)), box('iinf', u32(0), u16(2), infe(1, 'hvc1'), infe(2, 'Exif')),
    box('iloc', Buffer.from([1, 0, 0, 0, 0x44, 0x00]), u16(2), u16(1), u16(0), u16(0), u16(1), u32(at + t.length), u32(64), u16(2), u16(0), u16(0), u16(1), u32(at), u32(t.length)));
  const at = ftyp.length + make(0).length + 8;
  return Buffer.concat([ftyp, make(at), box('mdat', t, Buffer.alloc(64, 1))]);
}

module.exports = async function ({ page, lang, expect, t }) {
  const app = (f, a) => page.evaluate(f, a);
  const ds = () => app(() => Object.assign({}, document.getElementById('app').dataset));
  const idle = async (ms) => { await page.waitForTimeout(60); await page.waitForFunction(() => { const d = document.getElementById('app').dataset; return d.busy === '0' && (d.reading || '0') === '0'; }, null, { timeout: ms || 60000 }); };
  const near = (a, b, e) => Math.abs(a - b) <= (e || 0.00002);
  const items = () => app(() => window.__appTest.items().map((i) => ({ name: i.name, kind: i.kind, bad: !!i.bad, sample: !!i.sample, shot: !!i.shot, date: i.date, pos: i.pos })));
  const text = () => app(() => window.__appTest.text());
  const picture = (w, h, color) => app(async ({ w, h, color }) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = '#e02020'; x.fillRect(0, 0, w / 4, h / 4);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
  }, { w, h, color }).then((b) => Buffer.from(b, 'base64'));
  const jpg = (name, buffer) => ({ name, mimeType: 'image/jpeg', buffer });
  const choose = async (list) => { await page.setInputFiles('#fileIn', list); await idle(); };
  const clear = async () => { await app(() => { window.EDU.pane.reveal('#delAll'); }); if (await app(() => !window.__appTest.isSample())) { await app(() => (document.getElementById('delAll').hidden ? document.getElementById('delOne') : document.getElementById('delAll')).click()); } await idle(); };
  const read = (buf) => app(async (b64) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const bm = await createImageBitmap(new Blob([u], { type: 'image/jpeg' })), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0);
    const at = (px, py) => Array.from(x.getImageData(Math.round(px * (c.width - 1)), Math.round(py * (c.height - 1)), 1, 1).data).slice(0, 3);
    let s = ''; for (let i = 0; i < Math.min(4000, u.length); i++) s += String.fromCharCode(u[i]);
    return { w: bm.width, h: bm.height, jpg: u[0] === 255 && u[1] === 216, exif: s.indexOf('Exif') >= 0, tl: at(0.05, 0.05), tr: at(0.95, 0.05), end: at(0.995, 0.995), mid: at(0.6, 0.3) };
  }, buf.toString('base64'));
  const sent = [];
  page.on('request', (q) => { if (q.method() !== 'GET' || q.postData()) sent.push(q.method() + ' ' + q.url().slice(0, 90)); });

  /* 1: the sample */
  await idle();
  let s = await ds();
  expect(s.sample === '1' && s.count === '0', 'opens with the sample picture');
  expect(await app(() => +document.getElementById('prev').dataset.band > 60), 'the sample shows a stamp');
  expect(await app(() => document.getElementById('save').disabled), 'the sample itself cannot be saved');
  expect((await text()).includes(t('cap_typed')) && (await text()).includes(t('cap_pc')), 'the sample names its sources: ' + await text());

  /* 2: six ways phones write it */
  const plain = await picture(640, 480, '#5080a0');
  const SIX = [
    ['apple.jpg', { le: false, make: 'Apple', date: '2026:03:14 09:05:07', stored: '2026:03:14 09:05:07', off: '+05:30', lat: 28.61394, lng: 77.20902, acc: 4.76 }, null, [28.61394, 77.20902, 4.76]],
    ['samsung.jpg', { le: true, make: 'samsung', date: '2025:12:31 23:59:58', off: '-03:00', lat: -33.44889, lng: -70.66927 }, null, [-33.44889, -70.66927, null]],
    ['pixel.jpg', { le: true, make: 'Google', date: '2024:02:29 12:00:00', off: '+11:00', lat: -33.85678, lng: 151.21530, acc: 12 }, [seg(0xE0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1'))], [-33.85678, 151.21530, 12]],
    ['xiaomi.jpg', { le: false, make: 'Xiaomi', date: '2026:07:01 18:30:00', lat: 19.07609, lng: 72.87774, dm: true, note: 30000 }, [seg(0xE1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x/>', 'latin1'))], [19.07609, 72.87774, null]],
    ['vivo.jpg', { le: true, make: 'vivo', stored: '2026:01:26 07:45:00', lat: 40.44062, lng: -79.99589 }, [seg(0xE2, Buffer.alloc(60000, 1)), seg(0xE2, Buffer.alloc(60000, 1))], [40.44062, -79.99589, null]],
    ['oppo.jpg', { le: false, make: 'OPPO', date: '2026:08:15 00:07:00', zero: true }, null, null]
  ];
  await choose(SIX.map(([n, o, b]) => jpg(n, photo(plain, o, b))));
  let L = await items();
  expect(L.length === 6 && L.every((i) => i.date && i.date.src === 'photo'), 'a date read from all six files: ' + L.map((i) => (i.date || {}).src).join());
  SIX.forEach(([n, o, , p], k) => {
    const d = L[k].date || {}, w = (o.date || o.stored).split(/[: ]/).map(Number), q = L[k].pos;
    expect([d.y, d.m, d.d, d.h, d.mi, d.s].join() === w.join(), n + ' date ' + w.join() + ', got ' + [d.y, d.m, d.d, d.h, d.mi, d.s].join());
    expect(p ? q && q.src === 'photo' && near(q.lat, p[0]) && near(q.lng, p[1]) && (p[2] === null ? q.acc === null : near(q.acc, p[2], 0.01)) : q === null, n + ' place ' + JSON.stringify(p) + ', got ' + JSON.stringify(q));
  });
  await app(() => window.__appTest.go(1)); await idle();
  let x = await text();
  expect(/33\.44889°.S, 70\.66927°.W/.test(x) && x.includes(t('cap_photo')) && !x.includes('±'), 'south and west on the stamp, no invented accuracy: ' + x);
  expect((await page.textContent('#posVal')).includes(t('acc_none')), 'the screen says that the accuracy is not known');
  expect(await page.evaluate(() => !document.getElementById('dateType') && !document.getElementById('dateEdit') && !document.getElementById('posEdit') && !document.getElementById('posType')), 'a value of the photo cannot be typed over');
  await app(() => window.__appTest.go(0)); await idle();
  expect(/±5.m/.test(await text()), 'accuracy from the file, rounded up: ' + await text());
  expect(await app(() => window.PhotoMeta.plusCode(20.3700625, 2.7821875)) === '7FG49QCJ+2V' && await app(() => window.PhotoMeta.plusCode(-41.2730625, 174.7859375)) === '4VCPPQGP+Q9', 'plus codes as in the published examples');

  /* 3: nothing in the file: typing, and what is typed stays marked */
  await clear();
  await choose([jpg('a.jpg', plain), jpg('b.jpg', plain), jpg('c.jpg', photo(plain, { le: true, date: '2026:05:05 10:00:00' }))]);
  L = await items();
  expect(!L[0].date && !L[0].pos && L[2].date && !L[2].pos, 'no date or place is made up');
  expect(await app(() => document.getElementById('noneMsg').hidden === false && document.getElementById('prev').dataset.band === '0'), 'nothing to print is said, no empty stamp');
  expect((await page.textContent('#gaps')).includes(t('gaps', { a: 2, b: 3 })), 'the missing ones are counted: ' + await page.textContent('#gaps'));
  await page.click('#dateType'); await page.fill('#dIn', '2026-11-05'); await page.fill('#tIn', '16:20'); await page.check('#dAll'); await page.click('#dOk');
  L = await items();
  expect(L[0].date.src === 'typed' && L[1].date.src === 'typed' && L[1].date.h === 16 && L[2].date.src === 'photo', 'the typed date goes only to photos without one');
  await page.click('#posType'); await page.fill('#llIn', 'somewhere'); await page.click('#pOk');
  expect(await app(() => !document.getElementById('llErr').hidden) && !(await items())[0].pos, 'words are not a position');
  await page.fill('#llIn', '-33.8568, 151.2153'); await page.click('#pOk');
  L = await items();
  expect(L[0].pos.src === 'typed' && L[0].pos.lat === -33.8568 && !L[1].pos, 'the typed place goes only to this photo');
  await page.fill('#placeIn', 'Bridge 7 <b>north</b>'); await page.fill('#linesIn', '01/01/2020 09:00\nAsha, 98xxxx');
  let g = await app(() => window.__appTest.groups());
  expect(g.length === 1 && g[0].src === 'typed' && g[0].cap === t('cap_typed') && g[0].rows.length === 6, 'typed date, place and lines all stand under "typed by hand": ' + JSON.stringify(g));
  await app(() => window.__appTest.go(2)); await idle();
  g = await app(() => window.__appTest.groups());
  expect(g.length === 2 && g[0].src === 'photo' && g[0].rows.length === 1 && g[1].cap === t('cap_typed') && g[1].rows[0].tx === 'Bridge 7 <b>north</b>', 'the date of the file and the typed words stand apart');
  for (const id of ['sTime', 'sPos', 'sCode']) await page.click('#' + id);
  g = await app(() => window.__appTest.groups());
  expect(g.length === 1 && g[0].cap === t('cap_typed'), 'with every value switched off the caption of typed words is still there');
  expect((await page.textContent('#shows')).indexOf(t('cap_typed')) < 0 && await page.evaluate(() => document.querySelectorAll('#shows input').length) === 4, 'no switch for that caption');
  for (const id of ['sTime', 'sPos', 'sCode']) await page.click('#' + id);

  /* 4: lying on its side, HEIC, broken, not a picture */
  await clear();
  await choose([jpg('side.jpg', photo(plain, { le: true, turn: 6, date: '2026:06:01 08:00:00', lat: 12.97194, lng: 77.59369 })), { name: 'IMG_1.HEIC', mimeType: 'image/heic', buffer: heic({ le: false, date: '2026:04:04 04:04:04', lat: -1.29207, lng: 36.82195, acc: 8 }) },
    jpg('broken.jpg', Buffer.concat([plain.subarray(0, 200), Buffer.alloc(40)])), { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }]);
  expect((await ds()).count === '3' && (await page.textContent('#pickMsg')).includes(t('skipped', { n: 1 })), 'a text file is left out and said');
  const pv = await app(() => ({ w: +document.getElementById('prev').dataset.w, h: +document.getElementById('prev').dataset.h }));
  expect(pv.w === 480 && pv.h === 640, 'the photo stands upright: ' + JSON.stringify(pv));
  await app(() => window.__appTest.go(1)); await idle();
  L = await items();
  expect(L[1].kind === 'heic' && L[1].date && L[1].date.h === 4 && near(L[1].pos.lat, -1.29207) && L[1].pos.acc === 8, 'date and place read from a HEIC file: ' + JSON.stringify(L[1]));
  expect((await page.textContent('#prevMsg')) === t('err_heic'), 'a browser that cannot open HEIC says what to do');
  await app(() => window.__appTest.go(2)); await idle();
  expect((await page.textContent('#prevMsg')) === t('err_open'), 'a broken photo is said');
  const got = []; const take = (d) => got.push(d); page.on('download', take);
  await page.click('#save'); await idle();
  await page.waitForTimeout(400);
  expect(got.length === 1 && got[0].suggestedFilename() === 'side_stamped.jpg', 'only the good photo is saved: ' + got.map((d) => d.suggestedFilename()).join());
  expect((await page.textContent('#badLine')).includes('IMG_1.HEIC') && (await page.textContent('#badLine')).includes('broken.jpg'), 'the others are named');
  let o = await read(fs.readFileSync(await got[0].path()));
  expect(o.jpg && !o.exif && o.w === 480 && o.h === 640 && o.tr[0] > 180 && o.tr[1] < 90, 'full size, upright, a clean new JPG: ' + JSON.stringify(o));
  expect(o.mid[2] > o.mid[0] + 40 && o.end[0] < 60 && o.end[2] < 90, 'the stamp stands on the lower edge and leaves the photo alone: ' + JSON.stringify(o));
  got.length = 0;
  /* below the photo: nothing of the photo is covered */
  await page.click('[data-set="pos"] [data-v="under"]');
  await app(() => window.__appTest.go(0)); await idle();
  const un = await app(() => ({ h: +document.getElementById('prev').dataset.h, b: +document.getElementById('prev').dataset.band }));
  expect(un.h === 640 + un.b && un.b > 30, 'below the photo the picture grows by the stamp: ' + JSON.stringify(un));
  await page.click('[data-set="pos"] [data-v="bottom"]');

  /* 5: the camera. verify.js allows only camera and microphone, so the first question for the place is refused */
  await clear();
  await page.click('#take');
  await page.waitForFunction(() => document.getElementById('app').dataset.cam === 'on', null, { timeout: 20000 });
  await page.click('#camPos');
  await page.waitForFunction(() => window.__appTest.geoState() === 'denied', null, { timeout: 15000 });
  await page.waitForTimeout(600);
  expect((await page.textContent('#camMsg')) === t('geo_denied'), 'a refused place is explained: ' + await page.textContent('#camMsg'));
  await page.click('#shutter');
  await page.waitForFunction(() => window.__appTest.items().length === 1 && !window.__appTest.isSample());
  await page.context().grantPermissions(['geolocation', 'camera', 'microphone']); await page.context().setGeolocation({ latitude: -34.60372, longitude: -58.38159, accuracy: 2100 });
  await page.click('#camPos');
  await page.waitForFunction(() => window.__appTest.G.fix, null, { timeout: 15000 });
  await page.waitForTimeout(600);
  expect((await page.textContent('#camPosTx')).includes('±2.1') && (await page.textContent('#camMsg')).includes('±2.1'), 'a place that is 2 km off says so: ' + await page.textContent('#camPosTx'));
  await page.click('#shutter');
  await page.waitForFunction(() => window.__appTest.items().length === 2);
  await page.click('#camDone'); await idle();
  L = await items();
  const now = await app(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join(); });
  expect(L.every((i) => i.shot && i.date.src === 'phone' && [i.date.y, i.date.m, i.date.d].join() === now), 'the time of the shutter from this device');
  await app(() => window.__appTest.go(1)); await idle();
  x = await text();
  expect(x.includes(t('cap_pc')) && x.includes('±2.1') && /34\.60372°.S, 58\.38159°.W/.test(x), 'printed with its accuracy: ' + x);
  expect(!/[A-Z0-9]{4,}\+/.test(x), 'no plus code for a place that is only known to 2 km');
  await page.context().setGeolocation({ latitude: -34.60391, longitude: -58.38102, accuracy: 7.2 });
  await page.click('#posAgain');
  await page.waitForFunction(() => document.getElementById('app').dataset.geo === 'ok', null, { timeout: 40000 });
  L = await items();
  expect(L.every((i) => i.pos && i.pos.src === 'phone' && near(i.pos.lat, -34.60391) && i.pos.acc === 7.2), 'measuring again takes the better place, also for the photo that had none: ' + JSON.stringify(L.map((i) => i.pos)));
  expect(/±8.m/.test(await text()) && /[2-9CFGHJMPQRVWX]{8}\+[2-9CFGHJMPQRVWX]{2}/.test(await text()), 'now with a full plus code');
  expect(await app(() => !document.getElementById('unsaved').hidden), 'photos that exist only here are pointed out');
  await page.click('#save'); await idle();
  expect(got.length === 2 && await app(() => document.getElementById('unsaved').hidden), 'saved, no warning any more');
  got.length = 0;
  /* a photo that was taken long ago never gets the place of today */
  await clear();
  await choose([jpg('old.jpg', photo(plain, { le: true, date: '2026:01:02 03:04:05' }))]);
  expect(await app(() => !document.getElementById('posGet') && !!document.getElementById('posType')), 'an old photo is not offered the place where the phone is now');
  await page.click('#delOne'); await idle();
  expect((await ds()).sample === '1', 'removed'); await page.click('#undoBtn'); await idle();
  expect((await items())[0].name === 'old.jpg', 'and brought back');

  /* 6: is it readable */
  const looks = await app(async (words) => {
    const T = window.__appTest, S = T.S(), out = { contrast: [], half: [], px: [], rtl: 0 };
    const keep = JSON.stringify(S);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const flat = (w, h, col) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = col; q.fillRect(0, 0, w, h); return c; };
    const it = T.items()[0]; it.pos = { lat: 26.91243, lng: 75.78727, acc: 9, src: 'photo' };
    for (const col of ['black', 'white', 'yellow', 'blue']) for (const back of ['#ffffff', '#000000', '#808080']) {
      S.col = col; S.lines = 'x'; S.place = '';
      const c = T.compose(flat(1600, 1200, back), it, 1600, 1200), p = Array.from(c.getContext('2d').getImageData(1597, 1200 - Math.round(c.band.h / 2), 1, 1).data), l = lum(p);
      for (const k of ['fg', 'cap']) { const m = lum(hex(T.LOOK[col][k])); out.contrast.push([col, back, k, +((Math.max(l, m) + 0.05) / (Math.min(l, m) + 0.05)).toFixed(1)]); }
    }
    S.col = 'black';
    for (const [w, h] of [[4000, 3000], [3000, 4000], [1600, 1200]]) for (const z of ['s', 'm', 'l']) { S.size = z; S.lines = words.normal; S.place = 'Nashik Road'; const m = T.measure(it, w, h, false); out.px.push([w + 'x' + h, z, +(m.f * 640 / Math.max(w, h)).toFixed(1), +(m.h / h).toFixed(2)]); }
    for (const w of ['m', 'l']) for (const tx of [words.long, words.urdu, 'W'.repeat(120), '\u0915\u094d\u0937'.repeat(40)]) { S.size = w; S.place = tx.slice(0, 120); S.lines = [tx, tx, tx].join('\n').slice(0, 400); for (const [a, b] of [[1200, 1600], [1600, 500], [320, 240]]) { const m = T.measure(it, a, b, false); out.half.push([a + 'x' + b, +(m.h / b).toFixed(2), Math.max(...m.cols.map((q) => q.x + q.w)) <= a]); } }
    Object.assign(S, JSON.parse(keep));
    return out;
  }, { normal: 'Work: pillar 3\nEngineer: Asha Patil', long: 'Sri Potti Sriramulu Nellore Zilla Parishad High School Compound Wall, Venkatachalam Mandal, Nellore District, Andhra Pradesh', urdu: '\u067e\u0644 \u06a9\u06cc \u0645\u0631\u0645\u062a: \u0633\u062a\u0648\u0646 3\u060c \u0627\u0646\u062c\u06cc\u0646\u0626\u0631 \u0622\u0634\u0627 \u067e\u0627\u0679\u0644' });
  const dim = looks.contrast.filter((c) => c[3] < 4.5);
  expect(!dim.length, 'letters stand out on bright, grey and dark photos in all four colours: ' + JSON.stringify(dim));
  const tiny = looks.px.filter((q) => q[2] < (q[1] === 's' ? 10 : 12) || q[3] > 0.5);
  expect(!tiny.length, 'large enough when the photo is seen at 640 px: ' + JSON.stringify(looks.px));
  const wild = looks.half.filter((q) => q[1] > 0.52 || !q[2]);
  expect(!wild.length, 'very long, unbroken, Urdu and joined letters stay inside, at most half of the photo: ' + JSON.stringify(wild));

  /* 7: many photos, stop, equal names */
  await clear();
  const many = lang === 'en' ? 100 : 12, list = [];
  for (let i = 0; i < many + 3; i++) list.push(jpg(i % 4 ? 'site_' + i + '.jpg' : 'same.jpg', photo(plain, { le: i % 2 === 0, date: '2026:09:' + String(1 + i % 28).padStart(2, '0') + ' 10:' + String(i % 60).padStart(2, '0') + ':00', lat: 10 + i / 10, lng: 70 + i / 10 })));
  if (many === 12) list.length = 12;
  await page.fill('#placeIn', 'Site 4'); await choose(list);
  expect((await ds()).count === String(many) && (many < 100 || (await page.textContent('#pickMsg')).includes(t('too_many', { n: 100 }))), 'up to 100 photos: ' + (await ds()).count);
  await page.click('#save'); await page.waitForFunction(() => +document.getElementById('app').dataset.done >= 2); await page.click('#stopBtn'); await idle();
  expect((await page.textContent('#doneLine')).includes(t('stopped_n', { n: (await ds()).done })) && got.length < many, 'Stop stops: ' + got.length);
  await page.waitForTimeout(400); got.length = 0;
  await page.click('#save'); await idle(110000); await page.waitForTimeout(500);
  const names = got.map((d) => d.suggestedFilename());
  expect(got.length === many && new Set(names).size === many, many + ' photos saved under ' + new Set(names).size + ' names');
  expect((await page.textContent('#doneLine')).includes(t('saved_n', { n: many })), 'and counted: ' + await page.textContent('#doneLine'));
  o = await read(fs.readFileSync(await got[many - 1].path())); expect(o.w === 640 && o.h === 480, 'the last one is complete');
  expect(await app(() => !document.getElementById('pubNote').hidden), 'the reminder that the place becomes public');
  page.off('download', take);

  /* 8: what is kept on the device */
  await page.click('[data-set="col"] [data-v="yellow"]'); await page.click('[data-set="clock"] [data-v="24"]');
  await page.reload(); await page.waitForFunction(() => window.__appTest); await idle();
  expect(await page.inputValue('#placeIn') === 'Site 4' && await app(() => window.__appTest.S().col === 'yellow' && window.__appTest.S().clock === '24' && window.__appTest.isSample()), 'words and settings are kept, photos are not');
  await app(() => { const k = Object.keys(localStorage).find((q) => q.indexOf('photo-date-stamp') >= 0), v = JSON.parse(localStorage.getItem(k)); v.day = '2026-01-01'; v.used = Date.now() - 5 * 3600000; v.lines = 5; v.plain = 'yes'; v.pos = 'x'; v.show = 'no'; v.logo = 'javascript:1'; localStorage.setItem(k, JSON.stringify(v)); });
  await page.reload(); await page.waitForFunction(() => window.__appTest); await idle();
  expect(await app(() => { const S = window.__appTest.S(); return S.place === '' && S.lines === '' && S.pos === 'bottom' && S.show.time && S.logo === '' && S.plain === false; }), 'yesterday\'s place is gone, damaged settings do no harm');

  /* 9: what a second tester broke */
  /* a wrong file chosen under "Open from files" once took the photo out of the list; the right files take the place of those that came without theirs */
  const DATED = { le: true, date: '2026:03:03 11:12:13' }, PLACED = { le: true, date: '2026:03:03 11:12:13', lat: 12.97194, lng: 77.59369 };
  await choose([jpg('k1.jpg', photo(plain, DATED)), jpg('k2.jpg', photo(plain, DATED)), jpg('k3.jpg', photo(plain, PLACED))]);
  await page.setInputFiles('#filesIn', [{ name: 'bill.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') }]); await idle();
  expect((await items()).map((i) => i.name).join() === 'k1.jpg,k2.jpg,k3.jpg' && (await page.textContent('#pickMsg')).includes(t('skipped', { n: 1 })), 'a wrong file takes no photo away: ' + (await items()).map((i) => i.name).join());
  await page.setInputFiles('#filesIn', [jpg('k1.jpg', photo(plain, PLACED)), jpg('k2.jpg', photo(plain, PLACED))]); await idle();
  L = await items();
  expect(L.length === 3 && L.every((i) => i.pos && i.pos.src === 'photo') && L.map((i) => i.name).sort().join() === 'k1.jpg,k2.jpg,k3.jpg', 'the same photos with their place stand in once, not twice: ' + L.map((i) => i.name + ':' + !!i.pos).join());
  /* Done without a date does not look as if nothing had happened */
  await clear(); await choose([jpg('n.jpg', plain)]);
  await page.click('#dateType'); await page.click('#dOk');
  expect(await app(() => !document.getElementById('dateEd').hidden && document.activeElement.id === 'dIn' && !document.getElementById('dIn').validity.valid) && !(await items())[0].date, 'Done without a date asks for the date');
  await page.click('#dNo');
  expect(await app(() => [['(28.61394, 77.20902)', 28.61394, 77.20902], ['[-33.8568, 151.2153]', -33.8568, 151.2153], ['28.61394\u00b0 N, 77.20902\u00b0 E', 28.61394, 77.20902], ['40.44062 N 79.99589 W', 40.44062, -79.99589]].every(([s, a, b]) => { const p = window.PhotoMeta.parseLL(s); return p && p.lat === a && p.lng === b; }) && ['', '91, 10', '10, 181', '(5)', '1, 2, 3, 4, 5, 6, 7'].every((s) => !window.PhotoMeta.parseLL(s))), 'a position is understood as other apps write it, and nonsense is not');
  /* the page stayed open all night */
  const night = (h) => app((h) => { const S = window.__appTest.S(), d = new Date(Date.now() - 86400000), p = (n) => String(n).padStart(2, '0'); S.place = 'Old site'; S.day = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); S.used = Date.now() - h * 3600000; }, h);
  await clear(); await night(9); await choose([jpg('m.jpg', photo(plain, DATED))]);
  expect(!(await text()).includes('Old site') && await page.inputValue('#placeIn') === '', 'a page left open overnight does not put the place of yesterday on the photos of today: ' + await text());
  await clear(); await night(1); await choose([jpg('m.jpg', photo(plain, DATED))]);
  expect((await text()).includes('Old site'), 'work that goes on past midnight keeps its place');
  await page.fill('#placeIn', '');
  /* saved while the date is still being read: it waits, a photo never leaves without its values */
  const later = []; const keepIt = (d) => later.push(d); page.on('download', keepIt);
  await clear();
  await app(() => { const P = window.PhotoMeta, r = P.read; P.__read = r; P.read = (f) => new Promise((z) => setTimeout(z, 900)).then(() => r(f)); });
  await page.setInputFiles('#fileIn', [jpg('slow.jpg', photo(plain, DATED))]);
  await page.waitForFunction(() => !document.getElementById('save').disabled); await app(() => document.getElementById('save').click()); await idle(); await page.waitForTimeout(400);
  await app(() => { window.PhotoMeta.read = window.PhotoMeta.__read; });
  o = later.length === 1 ? await read(fs.readFileSync(await later[0].path())) : null;
  expect(o && o.end[0] > 200 && o.end[1] > 170 && o.end[2] < 90, 'saving waits for the date of a photo that is still being read: ' + JSON.stringify(o));
  later.length = 0;
  /* the next photo is still being opened: its values do not stand on the photo before it */
  await clear(); await choose([jpg('one.jpg', photo(plain, DATED)), jpg('two.jpg', photo(plain, PLACED))]);
  const between = await app(async () => {
    const real = window.createImageBitmap, was = document.getElementById('prev').getAttribute('aria-label'); window.createImageBitmap = function () { const a = arguments; return new Promise((z) => setTimeout(z, 500)).then(() => real.apply(window, a)); };
    window.__appTest.go(1); await new Promise((z) => setTimeout(z, 150)); window.createImageBitmap = real;
    return { wait: document.getElementById('prevCard').dataset.wait, same: document.getElementById('prev').getAttribute('aria-label') === was };
  });
  await idle();
  expect(between.wait === '1' && between.same && await app(() => document.getElementById('prevCard').dataset.wait === '0') && (await page.getAttribute('#prev', 'aria-label')).includes('12.97194'), 'a stamp never stands on the wrong photo: ' + JSON.stringify(between));
  /* Done straight after the shutter: the photo is still being made */
  await clear();
  await app(() => { const C = HTMLCanvasElement.prototype, r = C.toBlob; C.__toBlob = r; C.toBlob = function (cb, a, b) { return r.call(this, (x) => setTimeout(() => cb(x), 700), a, b); }; });
  await page.click('#take'); await page.waitForFunction(() => document.getElementById('app').dataset.cam === 'on', null, { timeout: 20000 });
  await app(() => { document.getElementById('shutter').click(); document.getElementById('camDone').click(); });
  await page.waitForTimeout(1000); await idle();
  await app(() => { HTMLCanvasElement.prototype.toBlob = HTMLCanvasElement.prototype.__toBlob; });
  s = await ds();
  expect(s.sample === '0' && s.count === '1' && await app(() => !document.getElementById('save').disabled && !document.getElementById('unsaved').hidden && +document.getElementById('prev').dataset.w > 100), 'the last photo is there when Done is pressed at once: ' + JSON.stringify(s));
  /* a photo taken here exists nowhere else: on request it is saved without the stamp too */
  expect(await app(() => !document.getElementById('plainBox').hidden && !document.getElementById('plain').checked), 'a copy without the stamp is offered for photos taken here');
  await page.check('#plain'); await page.click('#save'); await idle(); await page.waitForTimeout(500);
  const pair = later.map((d) => d.suggestedFilename()).sort();
  expect(pair.length === 2 && /^photo_[\d_-]+\.jpg$/.test(pair[0]) && pair[1] === pair[0].replace('.jpg', '_stamped.jpg'), 'both copies are saved: ' + pair.join());
  if (later.length === 2) { const [a, b] = await Promise.all(later.map(async (d) => read(fs.readFileSync(await d.path())))); expect(a.w === b.w && a.h === b.h && !a.exif && !b.exif && a.end.join() !== b.end.join(), 'one with, one without the stamp: ' + JSON.stringify([a, b])); }
  await page.uncheck('#plain'); await clear(); await choose([jpg('own.jpg', plain)]);
  expect(await app(() => document.getElementById('plainBox').hidden), 'not for photos that are on the device anyway');
  page.off('download', keepIt);
  await clear();

  /* 10: a phone that can share: ten photos at a time; the share sheet itself is a stand-in */
  for (const [who, ua] of [['android', 'Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'], ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1']]) {
    const cx = await page.context().browser().newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, userAgent: ua }), q = await cx.newPage();
    await q.addInitScript((l) => {
      try { localStorage.setItem('edu.lang', l); } catch (e) { }
      window.__sent = []; window.__answer = '';
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
      Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { if (window.__answer) { const n = window.__answer; window.__answer = ''; return Promise.reject(new DOMException('x', n)); } window.__sent.push(d.files.map((f) => f.name + ':' + (f.size > 2000))); return Promise.resolve(); } });
    }, lang);
    const ready = () => q.waitForFunction(() => { const d = document.getElementById('app').dataset; return window.__appTest && d.busy === '0' && (d.reading || '0') === '0'; }), press = async () => { await q.evaluate(() => { window.EDU.pane.reveal('#share'); document.getElementById('share').click(); }); await q.waitForTimeout(80); await ready(); await q.waitForTimeout(80); };
    await q.goto(page.url()); await ready();
    const set = []; for (let i = 0; i < 12; i++) set.push(jpg('p' + i + '.jpg', i === 3 ? Buffer.from('broken') : plain));
    await q.setInputFiles('#fileIn', set); await ready();
    expect(await q.evaluate((w) => { const v = (id) => !document.getElementById(id).hidden; return v('share') && v('save') === (w === 'android'); }, who), who + ': sharing is offered' + (who === 'iphone' ? ', a row of downloads is not' : ' next to saving'));
    await q.evaluate(() => { window.__answer = 'NotAllowedError'; }); await press();
    expect(await q.evaluate(() => window.__sent.length) === 0 && await q.textContent('#share') === await q.evaluate(() => window.EDU.t('share_again')), who + ': the browser wants another press, and the photos are ready');
    await press(); await press();
    const out = await q.evaluate(() => window.__sent);
    expect(out.length === 2 && out.reduce((n, l) => n + l.length, 0) === 11 && new Set(out.flat()).size === 11 && out.flat().every((n) => /_stamped\.jpg:true$/.test(n)), who + ': every good photo is shared once: ' + JSON.stringify(out));
    expect(await q.evaluate(() => !document.getElementById('iosHint').hidden) === (who === 'iphone'), who + ': how the photos get into the gallery is said on an iPhone only');
    /* one share sheet takes 50 MB: with photos of 20 MB the third waits for the next press */
    await q.evaluate(() => { window.__sent = []; document.getElementById('delAll').click(); const C = HTMLCanvasElement.prototype, r = C.toBlob; C.toBlob = function (cb, a, b) { return r.call(this, (x) => cb(new Blob([x, new Uint8Array(20 * 1048576)], { type: 'image/jpeg' })), a, b); }; });
    await q.setInputFiles('#fileIn', [1, 2, 3].map((n) => jpg('big' + n + '.jpg', plain))); await ready();
    await press(); await press();
    const parts = await q.evaluate(() => window.__sent.map((l) => l.map((f) => f.split('_')[0]).join('+')));
    expect(parts.join() === 'big1+big2,big3', who + ': large photos go in parts of less than 50 MB: ' + parts.join());
    /* refused again right after a press: the way out is saving, not the same button for ever */
    await q.evaluate(() => { window.__answer = 'NotAllowedError'; }); await press(); await q.evaluate(() => { window.__answer = 'NotAllowedError'; }); await press();
    expect(await q.evaluate(() => document.getElementById('share').hidden && !document.getElementById('save').hidden && !document.getElementById('save').disabled), who + ': when sharing is refused twice the photos can be saved');
    await cx.close();
    if (lang !== 'en') break;
  }

  /* 11 */
  expect(!sent.length, 'nothing was sent: ' + sent.join());
};
module.exports.seconds = 300;
module.exports.make = { photo, heic };
