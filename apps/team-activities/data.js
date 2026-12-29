/* Team Building Activities: everything that is the same in every language. The words are in content.js, in the same order.
   k = main aim, k2 = second aim · p = people from, to · m = minutes from, to, usual · at = r one room, c video call, o outdoors · g = team size (0 = all together)
   need = indexes of content.things · t = seconds for each step at the usual length (0 = no timer) · alt = c call version, s version without standing or moving
   safe = indexes of content.safe · q = indexes of content.ask */
(function () {
  'use strict';
  const A = (id, icon, k, k2, p, m, at, g, need, t, alt, safe, q) => ({ id, icon, k, k2, p, m, at, g, need, t, alt, safe, q });
  window.TEAM_ACTS = [
    A('lineup', '🔢', 'energy', 'talk', [6, 40], [5, 10, 5], 'roc', 0, [], [0, 180, 60], 'cs', [0], [0, 11]),
    A('map', '🗺️', 'know', 'talk', [6, 60], [10, 20, 10], 'roc', 0, [], [0, 120, 180, 120], 'cs', [0], [8, 2]),
    A('common', '🧩', 'know', 'talk', [3, 100], [5, 15, 10], 'roc', 4, [], [0, 300, 120], 'c', [], [9, 2]),
    A('truths', '🎲', 'know', 'talk', [3, 12], [10, 30, 15], 'roc', 0, [0, 1], [120, 0, 60, 0], 'c', [6], [8, 2]),
    A('object', '🎒', 'know', 'talk', [3, 15], [10, 30, 15], 'rc', 0, [], [60, 60, 0], 'c', [6], [8, 5]),
    A('skills', '🎓', 'know', 'thank', [5, 40], [10, 30, 15], 'rc', 0, [0, 1], [180, 180, 240], 'c', [], [8, 14]),
    A('partner', '🎙️', 'know', 'talk', [4, 30], [10, 30, 15], 'roc', 2, [], [0, 240, 360], 'c', [6], [5, 8]),
    A('stand', '↔️', 'know', 'energy', [6, 60], [5, 15, 10], 'roc', 0, [], [0, 60, 60, 240], 'cs', [0], [2, 9]),
    A('back', '✏️', 'talk', 'solve', [2, 100], [10, 15, 10], 'rc', 2, [0, 1], [0, 180, 240], 'c', [], [6, 0]),
    A('count', '🔟', 'talk', 'energy', [5, 30], [5, 10, 5], 'roc', 0, [], [0, 0, 240], 'c', [3], [0, 12]),
    A('sayback', '👂', 'talk', 'thank', [2, 100], [5, 15, 10], 'roc', 2, [], [0, 90, 60, 150], 'c', [6], [5, 7]),
    A('story', '📖', 'talk', 'make', [3, 20], [5, 15, 10], 'roc', 0, [], [0, 360, 60], 'c', [], [15, 0]),
    A('copy', '🏗️', 'talk', 'solve', [4, 60], [15, 30, 20], 'rc', 4, [4, 0], [0, 0, 480, 120], 'cs', [4], [6, 1]),
    A('message', '📨', 'talk', 'solve', [5, 30], [5, 10, 10], 'roc', 0, [], [0, 180, 0, 180], 'c', [], [6, 7]),
    A('voice', '🧭', 'thank', 'talk', [4, 40], [10, 20, 15], 'roc', 2, [4], [0, 240, 240], 'cs', [0, 3], [13, 0]),
    A('spoon', '🥄', 'solve', 'energy', [2, 100], [5, 10, 5], 'roc', 4, [0, 1], [0, 180, 60], 'c', [], [15, 3]),
    A('picnic', '🧺', 'solve', 'talk', [3, 100], [15, 30, 15], 'roc', 4, [0, 1], [0, 480, 180], 'c', [], [4, 3]),
    A('rain', '🌧️', 'solve', 'talk', [3, 100], [15, 30, 20], 'roc', 4, [0, 1], [0, 0, 120, 420, 180], 'c', [], [4, 2]),
    A('river', '🌊', 'solve', 'thank', [6, 30], [15, 30, 20], 'ro', 6, [2], [0, 120, 600], 's', [0, 2], [11, 1]),
    A('nuisance', '🔧', 'solve', 'thank', [4, 40], [15, 45, 30], 'roc', 5, [0, 1], [180, 300, 480, 480], 'c', [], [4, 14]),
    A('worst', '🙃', 'solve', 'energy', [4, 100], [10, 30, 15], 'roc', 4, [0, 1], [0, 240, 300, 180], 'c', [], [15, 10]),
    A('square', '⬜', 'solve', 'thank', [4, 12], [10, 15, 15], 'ro', 0, [3], [0, 300, 0, 240], 's', [0, 3, 7], [11, 12]),
    A('strings', '🥤', 'solve', 'thank', [3, 40], [15, 30, 15], 'ro', 4, [4, 3, 5], [120, 0, 480, 120], 's', [], [13, 0]),
    A('tower', '🗼', 'make', 'solve', [2, 100], [10, 30, 20], 'roc', 4, [2], [0, 120, 600, 0], 'c', [1], [3, 1]),
    A('bridge', '🌉', 'make', 'solve', [2, 100], [10, 30, 15], 'rc', 4, [0, 6], [0, 540, 120], 'c', [], [1, 12]),
    A('poster', '🎨', 'make', 'know', [3, 40], [15, 45, 30], 'roc', 5, [0, 1], [120, 720, 180, 300], 'c', [], [8, 10]),
    A('line', '🖍️', 'make', 'energy', [2, 20], [5, 10, 5], 'roc', 0, [0, 1], [0, 180, 90], 'c', [], [2, 4]),
    A('headline', '📰', 'make', 'solve', [4, 100], [15, 45, 30], 'roc', 4, [0, 1], [0, 720, 300, 300], 'c', [], [10, 14]),
    A('thanks', '💛', 'thank', 'talk', [3, 20], [5, 15, 10], 'roc', 0, [], [60, 0, 360, 0], 'c', [], [5, 10]),
    A('notes', '💌', 'thank', 'know', [4, 15], [10, 20, 15], 'rc', 0, [0, 1], [0, 480, 120], 'c', [], [2, 10]),
    A('rules', '📜', 'thank', 'solve', [4, 30], [15, 45, 30], 'roc', 4, [0, 1], [180, 360, 600, 300], 'c', [], [4, 10]),
    A('offer', '🙋', 'thank', 'solve', [3, 20], [10, 30, 15], 'roc', 0, [], [60, 480, 120], 'c', [], [2, 14]),
    A('mirror', '🪞', 'energy', 'talk', [2, 100], [5, 10, 5], 'roc', 2, [], [0, 60, 60, 60], 'cs', [5], [13, 11]),
    A('orchestra', '☔', 'energy', 'make', [5, 100], [5, 10, 5], 'roc', 0, [], [0, 90, 60, 90], 'c', [], [0, 2]),
    A('hunt', '🔎', 'energy', 'know', [3, 50], [5, 10, 5], 'roc', 0, [], [60, 0, 180], 'cs', [4], [8, 2]),
    A('machine', '⚙️', 'energy', 'make', [5, 30], [5, 10, 10], 'roc', 0, [], [0, 180, 60, 240], 'cs', [5], [3, 12])
  ];
})();
