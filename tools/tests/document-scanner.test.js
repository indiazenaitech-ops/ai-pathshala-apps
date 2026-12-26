/* Interaction test for Document Scanner (run by tools/verify.js in en and hi).
   Sample photo -> edge finding -> keyboard nudge + straighten -> Original vs Black & white pixel checks
   (shadow removed, pure black/white) -> second page from a generated PNG -> a non-photo is skipped ->
   reorder -> PDF export (header, 2 pages, xref, size = estimate) -> "Under 200 KB" target -> JPG export. */
const fs = require('fs');

module.exports = async function ({ page, expect, log }) {
  const T = { timeout: 60000 };
  const ver = () => page.evaluate(() => Number(document.querySelector('#resultWrap').getAttribute('data-ver') || 0));
  const settled = (after) => page.waitForFunction((a) => {
    const r = document.querySelector('#resultWrap');
    return r.getAttribute('data-busy') === '0' && Number(r.getAttribute('data-ver') || 0) > a;
  }, after, T);
  const stats = () => page.evaluate(() => {
    const c = document.querySelector('#preview'), g = c.getContext('2d'), w = c.width, h = c.height;
    const d = g.getImageData(0, 0, w, h).data;
    let mid = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 7) { n++; if (d[i] > 40 && d[i] < 215) mid++; }
    let s = 0, k = 0;   /* blank left margin inside the shadow (lower left of the page) */
    for (let y = Math.round(h * 0.70); y < Math.round(h * 0.92); y += 2) for (let x = Math.round(w * 0.03); x < Math.round(w * 0.08); x++) { const j = (y * w + x) * 4; s += (d[j] + d[j + 1] + d[j + 2]) / 3; k++; }
    let top = 0, kt = 0;   /* blank paper near the top-left corner: must be paper, not the brown table */
    for (let y = Math.round(h * 0.01); y < Math.round(h * 0.04); y++) for (let x = Math.round(w * 0.02); x < Math.round(w * 0.08); x++) { const j = (y * w + x) * 4; top += d[j + 2]; kt++; }
    return { w, h, mid: mid / n, shadow: s / k, topBlue: top / kt };
  });
  const download = async () => {
    const [dl] = await Promise.all([page.waitForEvent('download', T), page.click('#saveBtn')]);
    return { name: dl.suggestedFilename(), buf: fs.readFileSync(await dl.path()) };
  };
  const estimateReady = () => page.waitForFunction(() => document.querySelector('#estimate').getAttribute('data-state') === 'ready', null, T);

  // 1) the built-in sample photo: edges found, page flattened to an A4-like shape
  expect((await page.$$('#pageList li')).length === 0, 'starts with no pages');
  await page.click('#sample');
  await page.waitForSelector('#pageList li', { ...T, state: 'attached' }); await page.evaluate(() => EDU.pane.reveal('#pageList')); await page.waitForSelector('#pageList li', T);
  await page.waitForFunction(() => !document.querySelector('#editCard').hidden && Number(document.querySelector('#resultWrap').getAttribute('data-ver')) > 0, null, T);
  expect(await page.getAttribute('#detectMsg', 'data-state') === 'found', 'edges of the sample are found');
  const w0 = Number(await page.getAttribute('#resultWrap', 'data-w')), h0 = Number(await page.getAttribute('#resultWrap', 'data-h'));
  expect(h0 / w0 > 1.3 && h0 / w0 < 1.52, 'flattened sample has an A4-like shape, got ' + w0 + ' × ' + h0);

  // 2) keyboard nudge of a corner, then "Straighten page" re-warps
  let v = await ver();
  await page.focus('.ds-handle[data-c="0"]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  expect(await page.getAttribute('#detectMsg', 'data-state') === 'manual', 'nudging a corner marks it as hand-placed');
  await page.click('#applyCrop');
  await settled(v);

  // 3) Original vs Black & white: the pixels really change, the shadow is gone, only black and white remain
  v = await ver();
  await page.click('[data-look="original"]');
  await settled(v);
  const orig = await stats();
  v = await ver();
  await page.click('[data-look="bw"]');
  await settled(v);
  const bw = await stats();
  log('original', JSON.stringify(orig), 'bw', JSON.stringify(bw));
  expect(orig.topBlue > 120, 'top-left of the flattened page is paper, not the table (blue ' + orig.topBlue.toFixed(0) + ')');
  expect(orig.shadow < 185, 'Original keeps the shadow, mean ' + orig.shadow.toFixed(0));
  expect(bw.shadow > 235, 'Black & white removes the shadow, mean ' + bw.shadow.toFixed(0));
  expect(orig.mid > 0.2 && bw.mid < 0.01, 'B&W has only black and white pixels: mid tones ' + orig.mid.toFixed(3) + ' -> ' + bw.mid.toFixed(4));
  expect(await page.getAttribute('#pageList li', 'data-look') === 'bw', 'page list knows the page is B&W');

  // 4) a second page from a generated photo (white sheet on a dark desk, rotated), and a non-photo that is skipped
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    const g = c.getContext('2d'); g.fillStyle = '#3b4148'; g.fillRect(0, 0, 900, 1200);
    g.save(); g.translate(450, 600); g.rotate(0.12); g.fillStyle = '#f4f1ea'; g.fillRect(-300, -420, 600, 840);
    g.fillStyle = '#222'; for (let i = 0; i < 18; i++) g.fillRect(-250, -360 + i * 40, 380 + (i * 37) % 120, 10); g.restore();
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.setInputFiles('#fileGallery', { name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
  await page.waitForFunction(() => document.querySelectorAll('#pageList li').length === 2, null, T);
  await page.setInputFiles('#fileGallery', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a photo') });
  await page.waitForFunction(() => document.querySelector('#addStatus').getAttribute('data-state') === 'warn', null, T);
  expect((await page.$$('#pageList li')).length === 2, 'a text file is skipped, still 2 pages');
  expect((await page.textContent('#addStatus')).includes('notes.txt'), 'the skipped file is named');

  // 5) reorder: move page 2 to the front and back again
  const ids = () => page.$$eval('#pageList li', (els) => els.map((e) => e.getAttribute('data-id')));
  const before = await ids();
  await page.click('#pageList li:nth-child(2) [data-act="up"]');
  const after = await ids();
  expect(after[0] === before[1] && after[1] === before[0], 'page moved earlier: ' + before + ' -> ' + after);
  await page.click('#pageList li:nth-child(1) [data-act="down"]');
  expect((await ids()).join() === before.join(), 'page moved back');

  // 6) PDF export: real PDF with 2 pages, an xref table, and the size that was promised
  await page.click('[data-fmt="pdf"]');
  await page.click('[data-size="a4"]');
  await estimateReady();
  const est = Number(await page.getAttribute('#estimate', 'data-bytes'));
  const pdf = await download();
  const txt = pdf.buf.toString('latin1');
  const pagesN = (txt.match(/\/Type \/Page(?![s\w])/g) || []).length;
  log('pdf', pdf.name, pdf.buf.length, 'bytes, estimate', est);
  expect(txt.startsWith('%PDF-1.4'), 'file starts with %PDF');
  expect(pagesN === 2 && /\/Count 2\b/.test(txt), 'PDF has 2 pages, got ' + pagesN);
  expect((txt.match(/\/Filter \/DCTDecode/g) || []).length === 2, 'both pages are embedded JPEGs');
  expect(/startxref\n\d+\n%%EOF\n$/.test(txt) && txt.includes('xref\n0 10\n'), 'xref table and trailer are present');
  const xrefAt = Number(txt.match(/startxref\n(\d+)/)[1]);
  expect(txt.slice(xrefAt, xrefAt + 4) === 'xref', 'startxref points at the xref table');
  expect(pdf.buf.length > 20000 && pdf.buf.length < 6000000, 'sane PDF size: ' + pdf.buf.length);
  expect(Math.abs(pdf.buf.length - est) < 64, 'estimate ' + est + ' matches the saved file ' + pdf.buf.length);
  expect(/\.pdf$/.test(pdf.name), 'file name ends in .pdf: ' + pdf.name);

  // 7) "Under 200 KB" quick target, then the PDF really is under 200 KB
  await page.click('[data-kb="200"]');
  await page.waitForFunction(() => ['ok', 'fail'].includes(document.querySelector('#fitMsg').getAttribute('data-state')), null, { timeout: 90000 });
  expect(await page.getAttribute('#fitMsg', 'data-state') === 'ok', 'two pages fit under 200 KB');
  await estimateReady();
  const small = await download();
  log('200 KB target ->', small.buf.length, 'bytes');
  expect(small.buf.length < 200000 && small.buf.toString('latin1', 0, 4) === '%PDF', 'PDF under 200 KB: ' + small.buf.length);

  // 8) JPG export: one picture per page, real JPEG files
  await page.fill('#fileName', 'marksheet');
  await page.click('[data-fmt="jpg"]');
  await estimateReady();
  const got = [], onDl = (d) => got.push(d);
  page.on('download', onDl);
  await page.click('#saveBtn');
  await page.waitForFunction(() => document.querySelector('#saveMsg').getAttribute('data-state') === 'done', null, T);
  for (let i = 0; i < 50 && got.length < 2; i++) await page.waitForTimeout(100);
  page.off('download', onDl);
  const names = got.map((d) => d.suggestedFilename()).sort();
  expect(names.join() === 'marksheet-1.jpg,marksheet-2.jpg', 'two JPGs named marksheet-1/-2.jpg, got ' + names.join());
  const j1 = fs.readFileSync(await got[0].path());
  expect(j1[0] === 0xFF && j1[1] === 0xD8, 'JPG file starts with the JPEG marker');
  expect((await page.textContent('#saveMsg')).includes('2'), 'save message counts 2 files');
  await page.click('[data-fmt="pdf"]');
};
