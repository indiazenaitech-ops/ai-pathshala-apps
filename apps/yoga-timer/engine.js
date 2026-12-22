/* Yoga & Breathing Timer: the plan of a practice (what comes when) and the moving figure, without the page.
   Order of the 12 steps, breath and legs: NIOS Yoga Level A ch. 4, Art of Living and Kerala Tourism agree on them. They differ on the breath in the
   plank (in / out / hold), so there the breath is left easy. Nothing here ever asks anyone to hold the breath. */
(function () {
  'use strict';
  const POSES = [1, 2, 3, 4, 5, 6, 7, 8, 4, 3, 2, 1], BREATH = ['free', 'in', 'out', 'in', 'free', 'out', 'in', 'out', 'in', 'out', 'in', 'out'], READY = 5;
  /* round 1 begins with the right leg, round 2 with the left, and so on. leg = what to say; back = which legs are behind: 'r', 'l', 'rl' or '' */
  function step(round, i) {
    const a = round % 2 ? 'r' : 'l', b = a === 'r' ? 'l' : 'r', leg = i === 3 ? a + 'b' : i === 4 ? b + 'b' : i === 8 ? a + 'f' : i === 9 ? b + 'f' : '';
    return { k: 'pose', round, step: i + 1, pose: POSES[i], breath: BREATH[i], leg, back: i === 3 ? a : i > 3 && i < 8 ? 'rl' : i === 8 ? b : '' };
  }
  const PATTERNS = { equal: [5, 5], long: [4, 6], alt: [4, 6] };
  /* cfg: {mode: 'sun', rounds, pace} | {mode: 'breath', pattern, minutes} | {mode: 'int', work, rest, sets} */
  function plan(cfg) {
    const out = [{ k: 'ready', d: READY }];
    if (cfg.mode === 'sun') for (let r = 1; r <= cfg.rounds; r++) for (let i = 0; i < 12; i++) out.push(Object.assign(step(r, i), { d: cfg.pace }));
    else if (cfg.mode === 'breath') { const [a, b] = PATTERNS[cfg.pattern], alt = cfg.pattern === 'alt'; let n = Math.max(1, Math.round(cfg.minutes * 60 / (a + b))); if (alt && n % 2) n++; for (let i = 0; i < n; i++) { const left = i % 2 === 0; out.push({ k: 'breath', breath: 'in', n: i + 1, of: n, d: a, side: alt ? (left ? 'l' : 'r') : '' }, { k: 'breath', breath: 'out', n: i + 1, of: n, d: b, side: alt ? (left ? 'r' : 'l') : '' }); } }
    else for (let s = 1; s <= cfg.sets; s++) { out.push({ k: 'work', set: s, d: cfg.work }); if (s < cfg.sets && cfg.rest) out.push({ k: 'rest', set: s, d: cfg.rest }); }
    let t = 0; out.forEach((s) => { s.t = t; t += s.d; }); return { segs: out, total: t };
  }
  /* which part is on at t seconds; -1 when it is over */
  function at(p, t) { if (t >= p.total) return -1; let a = 0, b = p.segs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (p.segs[m].t <= t) a = m; else b = m - 1; } return a; }
  /* what was really done by t seconds: whole rounds, and seconds without the get-ready time */
  const doneBy = (p, t) => ({ s: Math.max(0, Math.min(t, p.total) - READY), r: p.segs.filter((s) => s.k === 'pose' && s.step === 12 && s.t + s.d <= t + 1e-6).length });

  /* ---------- the figure: seen from its right side, looking to the right; floor at y = 110 ---------- */
  const F = {
    1: { hip: [100, 61.4], sh: [100, 22], hd: [101, 8], hand: [114, 31], a: [100, 110], b: [101, 110], e: 1 },
    2: { hip: [104, 61.5], sh: [95, 23], hd: [89, 10], hand: [80, -7], a: [100, 110], b: [101, 110], e: 1 },
    3: { hip: [94, 62], sh: [111, 98], hd: [102, 101], hand: [116, 110], a: [100, 110], b: [101, 110], e: -1 },
    4: { hip: [78, 96], sh: [111.5, 74.5], hd: [119, 62], hand: [112, 110], a: [31, 110], b: [100, 110], e: 1 },
    5: { hip: [75, 91], sh: [112, 76], hd: [125, 71], hand: [112, 110], a: [29.3, 110], b: [30, 110], e: 1 },
    6: { hip: [73, 88], sh: [110, 102], hd: [123, 102], hand: [112, 110], a: [36, 110], b: [37, 110], e: 1 },
    7: { hip: [70, 105], sh: [103, 83], hd: [110, 70], hand: [112, 110], a: [21, 109], b: [21.6, 109], e: 1 },
    8: { hip: [54, 66], sh: [85, 91], hd: [92, 102], hand: [112, 110], a: [34, 110], b: [35, 110], e: -1 }
  }, LEG = 24.2, ARM = 17.2;
  /* middle joint of a limb from p to q with two equal bones; side = which way it bends */
  function joint(p, q, len, side) { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1e-6, h = Math.sqrt(Math.max(0, len * len - d * d / 4)); return [(p[0] + q[0]) / 2 + side * h * dy / d, (p[1] + q[1]) / 2 - side * h * dx / d]; }
  /* targets of a step: r = right foot, l = left foot */
  function shape(pose, back) { const f = F[pose], rBehind = back !== 'l'; return { hip: f.hip, sh: f.sh, hd: f.hd, hand: f.hand, r: rBehind ? f.a : f.b, l: rBehind ? f.b : f.a, e: f.e }; }
  const mix = (a, b, t) => { const m = (k) => [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t], o = {}; ['hip', 'sh', 'hd', 'hand', 'r', 'l'].forEach((k) => { o[k] = m(k); }); o.e = a.e + (b.e - a.e) * t; return o; };
  /* lines to draw; knees bend forwards, that is to the right or down */
  function bones(s) { const knee = (f) => joint(s.hip, f, LEG, 1); return { torso: [s.hip, s.sh], neck: [s.sh, s.hd], arm: [s.sh, joint(s.sh, s.hand, ARM, -s.e), s.hand], r: [s.hip, knee(s.r), s.r], l: [s.hip, knee(s.l), s.l], head: s.hd }; }
  window.YogaEngine = { plan, at, doneBy, step, shape, mix, bones, PATTERNS, READY };
})();
