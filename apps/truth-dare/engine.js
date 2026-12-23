/* Truth or Dare: the decks and whose turn it is. No page code here. */
(function () {
  'use strict';
  const COUNT = { t: 24, d: 24, h: 20, w: 16 };
  /* every card of a deck: built-in ones are 't1'..., the family's own are 'own:<text>' */
  const deck = (kind, own) => Array.from({ length: COUNT[kind] }, (_, i) => kind + (i + 1)).concat((own || []).filter((c) => c.k === kind).map((c) => 'own:' + c.x));
  /* the next card: none comes back until the whole deck has been seen. Returns [card, used] */
  function draw(cards, used, rnd) {
    const seen = used.filter((c) => cards.includes(c)), last = seen[seen.length - 1];
    let left = cards.filter((c) => !seen.includes(c)), keep = seen;
    if (!left.length) { keep = []; left = cards.length > 1 ? cards.filter((c) => c !== last) : cards; }
    const card = left[Math.floor(rnd() * left.length)];
    return [card, keep.concat(card)];
  }
  /* the next player: one after the other, or anyone but the same person again */
  function next(n, at, order, rnd) {
    if (n < 2) return 0;
    if (order !== 'rnd') return (at + 1) % n;
    const k = Math.floor(rnd() * (n - 1));
    return k >= at ? k + 1 : k;
  }
  window.TRUTH = { COUNT, deck, draw, next };
})();
