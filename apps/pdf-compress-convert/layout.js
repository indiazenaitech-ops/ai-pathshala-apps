/* Where photos stand on a page (no page of its own, no words): window.PDFLAY. Also used by the page "front and back of a card on one page" (tools/build_entries.js).
   All in PDF points (1/72 inch), y measured from the top. */
(function (root) {
  'use strict';
  var MM = 72 / 25.4;
  var PAGE = { a4: [595.28, 841.89], letter: [612, 792] };
  var MARGIN = { none: 0, small: 6 * MM, large: 15 * MM };
  var CARD = [85.6 * MM, 53.98 * MM];   /* ID-1 card size: Aadhaar PVC, PAN, voter ID, bank cards */
  /* a photo of the shape d in the middle of a box, never pulled out of shape; card = not larger than a real card */
  function fitBox(d, box, card) {
    var bw = box.w, bh = box.h;
    if (card) { var cw = CARD[0], ch = CARD[1]; if (d.h > d.w) { cw = CARD[1]; ch = CARD[0]; } bw = Math.min(bw, cw); bh = Math.min(bh, ch); }
    var s = Math.min(bw / d.w, bh / d.h), w = d.w * s, h = d.h * s;
    return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w: w, h: h };
  }
  /* one or two photos on one sheet: one above the other, or side by side on a sheet that lies */
  function two(dims, base, m, card, land) {
    var pw = land ? base[1] : base[0], ph = land ? base[0] : base[1], gap = Math.max(m, 5 * MM), cw = pw - 2 * m, ch = ph - 2 * m;
    return { w: pw, h: ph, slots: dims.map(function (d, j) {
      return fitBox(d, land ? { x: m + j * (cw + gap) / 2, y: m, w: (cw - gap) / 2, h: ch } : { x: m, y: m + j * (ch + gap) / 2, w: cw, h: (ch - gap) / 2 }, card);
    }) };
  }
  root.PDFLAY = { MM: MM, PAGE: PAGE, MARGIN: MARGIN, CARD: CARD, fitBox: fitBox, two: two };
})(typeof window === 'undefined' ? globalThis : window);
