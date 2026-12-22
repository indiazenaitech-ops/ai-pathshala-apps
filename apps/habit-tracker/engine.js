/* Habit Tracker: day numbers, weeks and streaks. A log is { 'YYYY-MM-DD': 1 }. Days are counted as whole numbers (day 0 = Thu 1 Jan 1970), so clock changes never matter. */
(function () {
  'use strict';
  const num = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const monday = (n) => n - ((n + 3) % 7 + 7) % 7;
  const inWeek = (log, m) => { let c = 0; for (let i = 0; i < 7; i++) if (log[str(m + i)]) c++; return c; };
  /* goal 7 = every day: the streak is counted in days; less = in weeks that reached the goal.
     Today, or this week, does not break a streak while it can still be done. */
  function stats(log, goal, today) {
    const days = Object.keys(log).map(num).filter((n) => n <= today).sort((a, b) => a - b), week = inWeek(log, monday(today));
    let list, step, end;
    if (goal === 7) { list = days; step = 1; end = today; }
    else { step = 7; end = monday(today); const c = {}; days.forEach((n) => { const m = monday(n); c[m] = (c[m] || 0) + 1; }); list = Object.keys(c).map(Number).filter((m) => c[m] >= goal).sort((a, b) => a - b); }
    let run = 0, best = 0, last = null;
    list.forEach((n) => { run = last !== null && n - last === step ? run + 1 : 1; last = n; best = Math.max(best, run); });
    return { streak: last !== null && end - last <= step ? run : 0, best, total: days.length, week };
  }
  window.HabitEngine = { num, str, monday, inWeek, stats };
})();
